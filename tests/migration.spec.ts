import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { PDFDocument } from 'pdf-lib';

const seed = JSON.parse(await readFile('public/content/default.json', 'utf8'));

test('the default portfolio uses one web development profile in both languages', async ({ page }) => {
  expect(seed.profiles.map((item: { id: string }) => item.id)).toEqual(['web-developer']);
  expect(seed.activeProfileId).toBe('web-developer');
  await page.goto('/');
  await expect(page.locator('.photo-role')).toHaveText('Senior Web Application Developer');
  await expect(page.locator('.intro-story')).toContainText('React, TypeScript, JavaScript, HTML5 and CSS3');
  await expect(page.locator('.intro-story')).toContainText('PHP, Symfony, REST APIs and relational databases');
  await expect(page.locator('#about h2')).toHaveText('The Greeks knew it. The Carthaginians knew it. Never deploy on Friday.');
  await expect(page.locator('#about')).not.toContainText('Thomson Reuters');
  await expect(page.locator('.intro-story')).toContainText('large language models (LLMs), Python, LangChain and AI agent development');
  await expect(page.locator('.editor-note')).toContainText('explain a return policy');
  await page.getByRole('button', { name: 'Español' }).click();
  await expect(page.locator('.photo-role')).toHaveText('Desarrollador sénior de aplicaciones web');
  await expect(page.locator('.intro-story')).toContainText('PHP, Symfony, APIs REST y bases de datos relacionales');
  await expect(page.locator('#about h2')).toHaveText('Lo sabían los griegos. Lo sabían los cartagineses. Nunca despliegues en viernes.');
  await expect(page.locator('#about')).not.toContainText('Thomson Reuters');
  await expect(page.locator('.intro-story')).toContainText('modelos de lenguaje de gran escala (LLM), Python, LangChain y desarrollo de agentes de IA');
  await expect(page.locator('.editor-note')).toContainText('explicar una política de devoluciones');
});

test('the timeline, localized downloads and contact links follow the current edition', async ({ page }) => {
  let profile = seed.profiles[0];
  await page.route('**/api/content', route => route.fulfill({ json: {
    document: { ...seed, activeProfileId: profile.id, profiles: [profile] },
  } }));
  for (profile of seed.profiles) {
    await page.goto('/#experience');
    await page.reload();
    const experience = page.locator('#experience');
    await expect(experience.locator('ol > li')).toHaveCount(3);
    for (const language of ['English', 'Español']) {
      await page.getByRole('button', { name: language }).click();
      const es = language === 'Español';
      const download = page.waitForEvent('download');
      await experience.getByRole('button', { name: /PDF/ }).click();
      const file = await download;
      expect(file.suggestedFilename()).toContain(profile.id + (es ? '-es.pdf' : '-en.pdf'));
      const pdf = await PDFDocument.load(await readFile((await file.path())!));
      expect(pdf.getPageCount()).toBe(1);
      expect(pdf.getTitle()).toBe('Marco A. Sosa — ' + (es ? 'Desarrollador sénior de aplicaciones web' : 'Senior Web Application Developer'));
      expect(pdf.getPage(0).node.Annots()?.size()).toBe(7);
    }
    await experience.getByRole('button', { name: 'Experiencia anterior' }).click();
    await expect(experience.locator('ol > li')).toHaveCount(7);
    await expect(experience).toContainText('Banco Nacional de México');
    await expect(experience).toContainText('Qatar University');
    await page.locator('.contact-strip button').click();
    const dialog = page.getByRole('dialog');
    await Promise.all([
      page.waitForResponse('**/api/content'),
      page.evaluate(() => window.dispatchEvent(new Event('focus'))),
    ]);
    await expect(dialog.locator('[href^="mailto:"]')).toHaveAttribute('href', 'mailto:' + profile.identity.email);
    await expect(dialog.locator('[href^="tel:"]')).toHaveAttribute('href', 'tel:' + profile.identity.phone.replace(/[^+0-9]/g, ''));
    await expect(dialog.getByRole('link', { name: /LinkedIn/ })).toBeVisible();
    await page.keyboard.press('Escape');
  }
});

test('both forms validate and show local previews, including repeated and conditional fields', async ({ page }) => {
  const posts: string[] = [];
  page.on('request', request => { if (request.method() === 'POST') posts.push(request.url()); });
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/#article/react-forms-with-zod');
  const dialog = page.getByRole('dialog');
  const submit = dialog.getByRole('button', { name: 'Validate and preview' });
  await submit.click();
  await expect(dialog.getByText('Use at least 20 characters.')).toBeVisible();
  await dialog.getByLabel('Role', { exact: true }).fill('Designer');
  await dialog.getByLabel('Message', { exact: true }).fill('We are redesigning our checkout.');
  await submit.click();
  await expect(dialog.getByRole('status')).toContainText('Valid data');
  await dialog.locator('.form-switch').getByRole('button', { name: 'TanStack Form' }).click();
  await dialog.getByLabel('Company name').fill('Example');
  await dialog.getByLabel('Contact name').fill('Alex');
  await dialog.getByLabel('Contact email').fill('alex@example.org');
  await dialog.getByLabel('Project name').fill('Website');
  await dialog.getByRole('button', { name: 'Add project' }).click();
  await dialog.getByLabel('Accessibility review').check();
  await submit.click();
  await expect(dialog.getByText('Choose an accessibility target.')).toBeVisible();
  await expect(dialog.getByText('This field is required.')).toBeVisible();
  await dialog.getByRole('button', { name: 'Remove project' }).last().click();
  await dialog.getByLabel('Accessibility target').selectOption('WCAG 2.2 AA');
  await submit.click();
  await expect(dialog.getByRole('status')).toContainText('Valid data');
  await expect(dialog.locator('.form-result:visible')).toContainText('Website');
  await dialog.getByRole('button', { name: 'Español' }).click();
  await expect(dialog.getByLabel('Nombre del proyecto')).toHaveValue('Website');
  await expect(dialog.getByRole('status')).toContainText('No se envió nada');
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await dialog.getByRole('button', { name: 'Restablecer' }).click();
  await expect(dialog.getByLabel('Nombre del proyecto')).toHaveValue('');
  await dialog.locator('.form-switch').getByRole('button', { name: 'React Hook Form' }).click();
  await expect(dialog.getByLabel('Mensaje')).toHaveValue('We are redesigning our checkout.');
  expect(posts).toEqual([]);
});
