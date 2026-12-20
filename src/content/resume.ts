import { PDFDocument, PDFString, StandardFonts, rgb, type PDFFont } from 'pdf-lib';
import type { Course, ExperienceSection, Profile } from '../types/content';
import { socialProfiles } from '../data/contact';
import i18n from '../i18n';

export async function downloadResume(profile: Profile, section: ExperienceSection, courses: Course[], language: string) {
  const t = i18n.getFixedT(language);
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const display = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const ink = rgb(.11, .17, .19);
  const accent = rgb(.08, .32, .33);
  const muted = rgb(.25, .32, .34);
  const { identity } = profile;
  const name = section.resumeName?.trim() || identity.name;
  const title = section.resumeTitle?.trim() || profile.name;
  pdf.setTitle(name + ' — ' + title);
  pdf.setAuthor(name);
  pdf.setLanguage(language);

  const margin = 38;
  const pageSize: [number, number] = [612, 792];
  const width = pageSize[0] - margin * 2;
  let page = pdf.addPage(pageSize);
  let y = page.getHeight() - 34;
  const characters = new Set(regular.getCharacterSet());
  function clean(text: string) {
    return Array.from(text.normalize('NFC'), c => characters.has(c.codePointAt(0)!) ? c : ' ').join('').trim();
  }
  function reserve(height: number) {
    if (y - height < 28 && y < page.getHeight() - 34) {
      page = pdf.addPage(pageSize);
      y = page.getHeight() - 34;
    }
  }
  function wrap(text: string, font: PDFFont, size: number, limit = width) {
    const lines: string[] = [];
    let row = '';
    for (const word of clean(text).split(/\s+/)) {
      const next = row ? row + ' ' + word : word;
      if (font.widthOfTextAtSize(next, size) <= limit) { row = next; continue; }
      if (row) lines.push(row);
      row = '';
      for (const c of word) {
        if (font.widthOfTextAtSize(row + c, size) > limit) { lines.push(row); row = ''; }
        row += c;
      }
    }
    if (row) lines.push(row);
    return lines;
  }
  function draw(text: string, x: number, font: PDFFont, size: number, color = ink, href?: string) {
    page.drawText(text, { x, y: y - size, size, font, color });
    if (!href || !/^(https?:\/\/|mailto:|tel:)/i.test(href)) return;
    const right = x + font.widthOfTextAtSize(text, size);
    const link = pdf.context.obj({
      Type: 'Annot', Subtype: 'Link', Rect: [x, y - size - 2, right, y + 1], Border: [0, 0, 0],
      A: { S: 'URI', URI: PDFString.of(href.replace(/[()\\]/g, '\\$&')) },
    });
    page.node.addAnnot(pdf.context.register(link));
  }
  function paragraph(text: string, size = 10.4, font = regular, color = ink, spacing = 3) {
    for (const line of wrap(text, font, size)) {
      reserve(size + spacing);
      draw(line, margin, font, size, color);
      y -= size + spacing;
    }
  }
  function heading(label: string, firstBlock: number) {
    reserve(36 + firstBlock);
    y -= 10;
    page.drawLine({ start: { x: margin, y }, end: { x: margin + width, y }, thickness: .8, color: accent });
    y -= 6;
    paragraph(label.toUpperCase(), 10, bold, accent, 7);
  }
  function contactRow(parts: { text: string; href?: string }[]) {
    let x = margin;
    for (const { text, href } of parts) {
      for (const line of wrap(text, regular, 10)) {
        const length = regular.widthOfTextAtSize(line, 10);
        if (x + 18 + length > margin + width && x > margin) { x = margin; y -= 14; }
        reserve(14);
        if (x > margin) { draw('·', x + 7, bold, 10, muted); x += 18; }
        draw(line, x, regular, 10, href ? accent : muted, href);
        x += length;
      }
    }
    if (x > margin) y -= 14;
  }
  function datedLine(text: string, date: string, href?: string) {
    const dateWidth = regular.widthOfTextAtSize(clean(date), 9.5);
    const size = href ? 10.2 : 10.8;
    const font = href ? regular : bold;
    const label = clean(text);
    const stacked = dateWidth + 14 + font.widthOfTextAtSize(label, size) > width;
    for (const line of wrap(label, font, size)) {
      reserve(15);
      draw(line, margin, font, size, href ? accent : ink, href);
      if (!stacked) draw(clean(date), margin + width - dateWidth, regular, 9.5, muted);
      y -= 15;
    }
    if (stacked) paragraph(date, 9.5, regular, muted);
  }

  paragraph(name, 28, display, ink, 5);
  paragraph(title, 14, bold, accent, 8);
  contactRow([
    { text: section.location },
    { text: section.resumePhone || '', href: 'tel:' + (section.resumePhone || '').replace(/[^+0-9]/g, '') },
    { text: identity.email, href: 'mailto:' + identity.email },
  ]);
  const links = socialProfiles.map(item => item.url);
  if (section.website) links.unshift(section.website);
  contactRow(links.map(href => ({ href, text: href.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') })));
  y -= 9;
  paragraph(section.summary, 10.3);

  if (section.skills?.length) {
    heading(t('Technical skills'), 28);
    for (const skill of section.skills) paragraph(skill, 10, regular, ink, 5);
  }
  if (section.roles.length) heading(section.title, 52);
  for (const job of section.roles) {
    reserve(20 + wrap(job.summary, regular, 10.5).length * 13.5);
    datedLine(job.organization + ' — ' + job.role, job.period);
    paragraph(job.summary, 10.5);
    if (!section.skills?.length) paragraph(job.tags.join('  /  '), 9, regular, muted);
    y -= 5;
  }
  if (courses.length || section.training) {
    heading(t('Courses and professional development'), courses.length * 15 + 16);
    for (const course of courses) {
      const issued = new Intl.DateTimeFormat(language, { month: 'short', year: 'numeric', timeZone: 'UTC' })
        .format(new Date(course.issued + '-01T00:00:00Z'));
      datedLine(course.issuer + ' — ' + course.title + '  ›', issued, course.url);
    }
    if (section.training) paragraph(section.training, 10);
  }
  if (section.education) { heading(t('Education'), 28); paragraph(section.education, 10); }

  const blob = new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = [name.replaceAll('.', '').replace(/\s+/g, '-'), profile.id, language].join('-') + '.pdf';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
