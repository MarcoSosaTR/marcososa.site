import { useTranslation } from 'react-i18next';
import { useId } from 'react';
import type { Article, Chapter, CodeExample } from '../../types/article';
import type { ContentSection, IntroParagraph } from '../../types/content';
import { newArticle, newId } from '../../content/templates';

export function Field({ label, value, onChange, multiline = false, type = 'text', hint }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean; type?: string; hint?: string }) {
  const id = useId();
  return <div className="admin-field"><label htmlFor={id}>{label}</label>
    {multiline ? <textarea id={id} rows={3} value={value} onChange={event => onChange(event.target.value)} /> : <input id={id} type={type} value={value} onChange={event => onChange(event.target.value)} autoComplete={type === 'password' ? 'current-password' : 'off'} />}
    {hint && <small>{hint}</small>}
  </div>;
}

export function StringList({ label, values, onChange }: { label: string; values: string[]; onChange: (values: string[]) => void }) {
  const { t } = useTranslation();
  return <fieldset className="admin-list"><legend>{label}</legend>
    {values.map((value, index) => <div className="admin-list-row" key={index}>
      <Field label={`${label} ${index + 1}`} value={value} multiline onChange={text => onChange(values.map((old, i) => i === index ? text : old))} />
      <button type="button" aria-label={t('Remove {{item}} {{number}}', { item: label.toLowerCase(), number: index + 1 })} onClick={() => onChange(values.filter((_, i) => i !== index))}>×</button>
    </div>)}
    <button type="button" className="admin-small" onClick={() => onChange([...values, ''])}>{t('+ Add {{item}}', { item: label.toLowerCase() })}</button>
  </fieldset>;
}

function ArticleFields({ article, onChange, collection = false }: { collection?: boolean; article: Article; onChange: (article: Article) => void }) {
  const { t } = useTranslation();
  const field = (key: 'title' | 'category' | 'summary' | 'byline' | 'demoUrl' | 'githubUrl' | 'titleSize', label: string, multiline = false) => <Field label={label} value={article[key] || ''} multiline={multiline} onChange={value => onChange({ ...article, [key]: value })} />;
  return <div className="admin-fields">
    {field('title', t("Article title"))}{field('category', t("Category"))}{field('summary', t("Summary"), true)}
    <StringList label={t("Tags")} values={article.tags} onChange={tags => onChange({ ...article, tags })} />
    <StringList label={t("Body paragraphs")} values={article.body} onChange={body => onChange({ ...article, body })} />
    {collection && <>
      <Field label={t("Article slug")} value={article.slug || ''} hint={t("Use lowercase letters, numbers and hyphens. Changing the slug breaks existing links.")} onChange={slug => onChange({ ...article, slug: slug || undefined })} />
      <label>{t("Project status")}<select value={article.status || ''} onChange={event => onChange({ ...article, status: (event.target.value || undefined) as Article['status'] })}>
        <option value="">{t("Default")}</option><option value="Completed">{t("Completed")}</option><option value="In progress">{t("In progress")}</option><option value="Concept">{t("Concept")}</option>
      </select></label>
      <label>{t("Interactive demo")}<select value={article.demoId || ''} onChange={event => onChange({ ...article, demoId: (event.target.value || undefined) as Article['demoId'] })}>
        <option value="">{t("None")}</option><option value="todo-query">{t("Todo list · TanStack Query")}</option>
        <option value="form-comparison">{t("Form comparison")}</option>
      </select></label>
      <ChapterFields chapters={article.chapters || []} onChange={chapters => onChange({ ...article, chapters })} />
    </>}
    <details className="admin-options"><summary>{t("Layout, image & links")}</summary><div className="admin-fields">
      <label>{t("Article kind")}<select value={article.kind || 'project'} onChange={event => onChange({ ...article, kind: event.target.value as Article['kind'] })}><option value="project">{t("Project / standard")}</option><option value="news">{t("News / satire")}</option></select></label>
      <label>{t("Article layout")}<select value={article.layout || 'card'} onChange={event => onChange({ ...article, layout: event.target.value as Article['layout'] })}><option value="card">{t("Card")}</option><option value="newspaper">{t("Newspaper story")}</option></select></label>
      {field('byline', t("Byline"))}{field('titleSize', t("Headline size"))}
      <Field label={t("Image URL")} value={article.image?.src || ''} hint={t("Use an https:// URL or /content/your-image.png. Keep local images in public/content.")} onChange={src => onChange({ ...article, image: src ? { src, alt: article.image?.alt || '' } : undefined })} />
      {article.image && <Field label={t("Image description")} value={article.image.alt} onChange={alt => onChange({ ...article, image: { ...article.image!, alt } })} />}
      {field('demoUrl', t("Demo URL"))}{field('githubUrl', t("Repository URL"))}
    </div></details>
  </div>;
}

function ParagraphFields({ paragraph, index, onChange }: { paragraph: IntroParagraph; index: number; onChange: (paragraph: IntroParagraph) => void }) {
  const { t } = useTranslation();
  return <>
    <label className="admin-check"><input type="checkbox" checked={!!paragraph.dropCap} onChange={event => onChange({ ...paragraph, dropCap: event.target.checked })} />{t("Drop cap")}</label>
    {paragraph.content.map((segment, i) => <div className="admin-segment" key={i}>
      <Field label={`${t("Text")} ${index + 1}.${i + 1}`} value={segment.text} multiline onChange={text => onChange({ ...paragraph, content: paragraph.content.map((part, j) => j === i ? { ...part, text } : part) })} />
      <label className="admin-check"><input type="checkbox" checked={!!segment.bold} onChange={event => onChange({ ...paragraph, content: paragraph.content.map((part, j) => j === i ? { ...part, bold: event.target.checked } : part) })} />{t("Bold")}</label>
      <button type="button" className="admin-small" onClick={() => onChange({ ...paragraph, content: paragraph.content.filter((_, j) => j !== i) })}>{t("Remove text")}</button>
    </div>)}
    <button type="button" className="admin-small" onClick={() => onChange({ ...paragraph, content: [...paragraph.content, { text: '' }] })}>{t("+ Add text")}</button>
  </>;
}

export function SectionFields({ section, onChange }: { section: ContentSection; onChange: (section: ContentSection) => void }) {
  const { t } = useTranslation();
  return <div className="admin-fields">
    <div className="admin-field-pair">
      <Field label={t("Section title")} value={section.title} onChange={title => onChange({ ...section, title })} />
      <Field label={t("Subtitle")} value={section.subtitle} onChange={subtitle => onChange({ ...section, subtitle })} />
    </div>
    {section.type === 'introduction' && <>
      <Field label={t("Headline")} value={section.headline} multiline onChange={headline => onChange({ ...section, headline })} />
      <fieldset className="admin-list"><legend>{t("Introduction paragraphs")}</legend>
        {section.paragraphs.map((paragraph, index) => <div className="admin-paragraph" key={paragraph.id}>
          <div className="admin-row"><strong>{t("Paragraph")} {index + 1}</strong><button type="button" className="admin-small" onClick={() => onChange({ ...section, paragraphs: section.paragraphs.filter((_, i) => i !== index) })}>{t("Remove paragraph")}</button></div>
          <ParagraphFields paragraph={paragraph} index={index} onChange={value => onChange({ ...section, paragraphs: section.paragraphs.map((old, i) => i === index ? value : old) })} />
        </div>)}
        <button type="button" className="admin-small" onClick={() => onChange({ ...section, paragraphs: [...section.paragraphs, { id: newId('paragraph'), content: [{ text: '' }] }] })}>{t("+ Add paragraph")}</button>
      </fieldset>
      <Field label={t("Footnote")} value={section.footnote} onChange={footnote => onChange({ ...section, footnote })} />
      <Field label={t("Developer note heading")} value={section.noteTitle} multiline onChange={noteTitle => onChange({ ...section, noteTitle })} />
      <StringList label={t("Developer note paragraphs")} values={section.noteParagraphs} onChange={noteParagraphs => onChange({ ...section, noteParagraphs })} />
      <Field label={t("Developer note footer")} value={section.noteFooter} onChange={noteFooter => onChange({ ...section, noteFooter })} />
      <label className="admin-check"><input type="checkbox" checked={section.showDadJoke} onChange={event => onChange({ ...section, showDadJoke: event.target.checked })} />{t("Show Dad Joke of today")}</label>
    </>}
    {section.type === 'experience' && <>
      <div className="admin-field-pair">
        <Field label={t('Name on résumé')} value={section.resumeName ?? ''} onChange={resumeName => onChange({ ...section, resumeName })} />
        <Field label={t('Résumé headline')} value={section.resumeTitle ?? ''} onChange={resumeTitle => onChange({ ...section, resumeTitle })} />
        <Field label={t('Résumé phone')} value={section.resumePhone ?? ''} onChange={resumePhone => onChange({ ...section, resumePhone })} />
        <Field label={t('Portfolio URL')} value={section.website ?? ''} onChange={website => onChange({ ...section, website })} />
      </div>
      <Field label={t('Résumé summary')} multiline value={section.summary} onChange={summary => onChange({ ...section, summary })} />
      <Field label={t('Location and languages')} value={section.location} onChange={location => onChange({ ...section, location })} />
      <StringList label={t('Technical skills')} values={section.skills ?? []} onChange={skills => onChange({ ...section, skills })} />
      <Field label={t('Ongoing training')} multiline value={section.training ?? ''} onChange={training => onChange({ ...section, training })} />
      <Field label={t('Education')} value={section.education} onChange={education => onChange({ ...section, education })} />
      {section.roles.map((job, index) => {
        function update(patch: Partial<typeof job>) {
          if (section.type === 'experience') onChange({ ...section, roles: section.roles.map((old, i) => i === index ? { ...old, ...patch } : old) });
        }
        return <details key={index} className="admin-article">
          <summary>{job.organization || t('New position')} · {job.period}</summary>
          <div className="admin-article-body admin-fields">
            <Field label={t('Organization')} value={job.organization} onChange={organization => update({ organization })} />
            <Field label={t('Position')} value={job.role} onChange={role => update({ role })} />
            <Field label={t('Dates')} value={job.period} onChange={period => update({ period })} />
            <Field label={t('Summary')} multiline value={job.summary} onChange={summary => update({ summary })} />
            <StringList label={t('Tags')} values={job.tags} onChange={tags => update({ tags })} />
            <div className="admin-actions">
              {[-1, 1].map(step => <button type="button" key={step} disabled={!section.roles[index + step]} onClick={() => {
                const roles = [...section.roles];
                roles.splice(index + step, 0, ...roles.splice(index, 1));
                onChange({ ...section, roles });
              }}>{t(step < 0 ? 'Move up' : 'Move down')}</button>)}
              <button type="button" className="admin-danger" onClick={() => {
                if (window.confirm(t('Remove this position?'))) onChange({ ...section, roles: section.roles.filter((_, i) => i !== index) });
              }}>{t('Remove position')}</button>
            </div>
          </div>
        </details>;
      })}
      <button type="button" className="admin-small" onClick={() => onChange({ ...section, roles: [{ organization: '', period: '', role: '', summary: '', tags: [] }, ...section.roles] })}>{t('+ Add position')}</button>
    </>}
    {'items' in section && <>
      <Field label={t("Index button label")} value={section.indexLabel} onChange={indexLabel => onChange({ ...section, indexLabel })} />
      <Field label={t("Editor's note")} value={section.disclosure} multiline onChange={disclosure => onChange({ ...section, disclosure })} />
      <div className="admin-row"><h3>{t("Articles")} <span className="admin-count">{section.items.length}</span></h3><button type="button" className="admin-small" onClick={() => onChange({ ...section, items: [...section.items, section.type === 'gazette' ? { ...newArticle(), kind: 'news', layout: 'newspaper' } : newArticle()] })}>{t("+ Add article")}</button></div>
      {section.items.length === 0 && <p className="admin-empty">{t("No articles yet. Add your first project, report, or note.")}</p>}
      {section.items.map((article, index) => <details className="admin-article" key={index}>
        <summary>{String(index + 1).padStart(2, '0')} / {article.title || t('Untitled article')}</summary>
        <div className="admin-article-body"><div className="admin-row">
          <div className="admin-actions"><button type="button" disabled={index === 0} onClick={() => { const items = [...section.items]; [items[index - 1], items[index]] = [items[index], items[index - 1]]; onChange({ ...section, items }); }}>{t("Move up")}</button><button type="button" disabled={index === section.items.length - 1} onClick={() => { const items = [...section.items]; [items[index], items[index + 1]] = [items[index + 1], items[index]]; onChange({ ...section, items }); }}>{t("Move down")}</button></div>
          <button type="button" className="admin-danger" onClick={() => { if (window.confirm(t('Remove “{{title}}” from this section?', { title: article.title }))) onChange({ ...section, items: section.items.filter((_, i) => i !== index) }); }}>{t("Remove article")}</button>
        </div><ArticleFields collection article={article} onChange={value => onChange({ ...section, items: section.items.map((old, i) => i === index ? value : old) })} /></div>
      </details>)}
    </>}
    {section.type === 'text' && <StringList label={t("Paragraphs")} values={section.paragraphs} onChange={paragraphs => onChange({ ...section, paragraphs })} />}
    {section.type === 'contact' && <><Field label={t("Button label")} value={section.buttonLabel} onChange={buttonLabel => onChange({ ...section, buttonLabel })} /><ArticleFields article={section.article} onChange={article => onChange({ ...section, article })} /></>}
  </div>;
}

type Props = { chapters: Chapter[]; onChange: (chapters: Chapter[]) => void };

function ChapterFields({ chapters, onChange }: Props) {
  const { t } = useTranslation();
  function update(index: number, patch: Partial<Chapter>) {
    onChange(chapters.map((chapter, i) => i === index ? { ...chapter, ...patch } : chapter));
  }

  return <div className="admin-fields">
    <div className="admin-row"><h3>{t("Article sections")}</h3>
      <button type="button" className="admin-small" onClick={() => onChange([...chapters, { title: 'New heading', body: [] }])}>{t("+ Add heading")}</button>
    </div>
    {chapters.map((chapter, index) => {
      const examples = chapter.codeExamples || [];
      function changeCode(position: number, patch: Partial<CodeExample>) {
        update(index, { codeExamples: examples.map((example, i) => i === position ? { ...example, ...patch } : example) });
      }
      return <details className="admin-article" key={index}>
        <summary>{chapter.title || t('Untitled heading')}</summary>
        <div className="admin-article-body admin-fields">
          <Field label={t("Heading")} value={chapter.title} onChange={title => update(index, { title })} />
          <StringList label={t("Section paragraphs")} values={chapter.body} onChange={body => update(index, { body })} />
          <StringList label={t("Bullet points")} values={chapter.bullets || []} onChange={bullets => update(index, { bullets })} />
          {examples.map((example, i) => <fieldset key={i} className="admin-list admin-fields">
            <legend>{t("Code example")} {i + 1}</legend>
            <Field label={t("Code label")} value={example.label} onChange={label => changeCode(i, { label })} />
            <label>{t("Language")}<select value={example.language} onChange={event => changeCode(i, { language: event.target.value })}>
              {['javascript', 'jsx', 'tsx', 'typescript', 'bash', 'text'].map(language => <option key={language}>{language}</option>)}
            </select></label>
            <label>{t("Code")}<textarea spellCheck={false} rows={10} value={example.code} onChange={event => changeCode(i, { code: event.target.value })} /></label>
            <button type="button" className="admin-danger" onClick={() => update(index, { codeExamples: examples.filter((_, j) => i !== j) })}>{t("Remove code example")}</button>
          </fieldset>)}
          <button type="button" className="admin-small" onClick={() => update(index, { codeExamples: [...examples, { label: 'Example', language: 'tsx', code: '' }] })}>{t("+ Add code example")}</button>
          <button type="button" className="admin-danger" onClick={() => {
            if (window.confirm(t("Remove this heading and its contents?"))) onChange(chapters.filter((_, i) => i !== index));
          }}>{t("Remove heading")}</button>
        </div>
      </details>;
    })}
  </div>;
}
