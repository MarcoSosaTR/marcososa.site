// Reserve space for revision metadata within the 2,000,000 byte D1 row limit.
export const maxContentBytes = 1_999_000;

export function publicEdition(document) {
  const profile = document.profiles.find(item => item.id === document.activeProfileId);
  const visible = { ...profile, sections: profile.sections.filter(item => item.enabled) };
  return { version: 1, activeProfileId: profile.id, courses: document.courses, profiles: [visible] };
}

// Shared by the editor and the API: imported JSON is always treated as untrusted data.
export function validateContent(value) {
  const fail = (path, message) => { throw new Error(`${path}: ${message}`); };
  const object = (v, p) => { if (!v || typeof v !== 'object' || Array.isArray(v)) fail(p, 'expected an object'); };
  const string = (v, p, required = false) => {
    if (typeof v !== 'string' || v.length > 50000 || (required && !v.trim())) fail(p, 'expected text' + (required ? ' (cannot be empty)' : ''));
  };
  const boolean = (v, p) => { if (typeof v !== 'boolean') fail(p, 'expected true or false'); };
  const array = (v, p, check, max = 200) => {
    if (!Array.isArray(v) || v.length > max) fail(p, `expected a list of at most ${max} items`);
    v.forEach((item, i) => check(item, `${p}[${i + 1}]`));
  };
  const strings = (v, p) => array(v, p, string);
  const translations = (value, path) => {
    if (value === undefined) return;
    object(value, path);
    for (const [source, translated] of Object.entries(value)) {
      string(source, path, true);
      string(translated, path);
    }
  };
  const id = (v, p) => { if (typeof v !== 'string' || !/^[a-z][a-z0-9-]{0,79}$/.test(v)) fail(p, 'use a lowercase ID starting with a letter'); };
  const unique = (v, p) => { if (new Set(v.map(item => item.id)).size !== v.length) fail(p, 'IDs must be unique'); };
  const url = (v, p) => {
    string(v, p);
    if (v && !/^https?:\/\/[^\s]+$/i.test(v) && !/^\/(?!\/)[^\s\\]*$/.test(v)) fail(p, 'use an http(s) URL or a path starting with /');
  };
  const article = (v, p) => {
    object(v, p);
    if (v.slug !== undefined) id(v.slug, p + '.slug');
    if (v.status !== undefined && !['Completed', 'In progress', 'Concept'].includes(v.status)) fail(p, 'unknown status');
    if (v.demoId !== undefined && !['todo-query', 'form-comparison'].includes(v.demoId)) fail(p, 'unknown interactive demo');
    if (v.chapters !== undefined) array(v.chapters, p + '.chapters', (chapter, path) => {
      object(chapter, path);
      string(chapter.title, path + '.title', true);
      strings(chapter.body, path + '.body');
      if (chapter.bullets !== undefined) strings(chapter.bullets, path + '.bullets');
      if (chapter.codeExamples !== undefined) array(chapter.codeExamples, path + '.codeExamples', (snippet, key) => {
        object(snippet, key);
        for (const field of ['label', 'language', 'code']) string(snippet[field], key + '.' + field, true);
        if (!['javascript', 'jsx', 'tsx', 'typescript', 'bash', 'text'].includes(snippet.language)) fail(key, 'unknown code language');
      });
    });
    for (const key of ['title', 'category', 'summary']) string(v[key], `${p}.${key}`, key === 'title');
    strings(v.tags, `${p}.tags`); strings(v.body, `${p}.body`);
    for (const key of ['byline', 'titleSize']) if (v[key] !== undefined) string(v[key], `${p}.${key}`);
    for (const key of ['demoUrl', 'githubUrl']) if (v[key] !== undefined) url(v[key], `${p}.${key}`);
    if (v.kind !== undefined && !['project', 'news'].includes(v.kind)) fail(p, 'unknown article kind');
    if (v.layout !== undefined && !['card', 'newspaper'].includes(v.layout)) fail(p, 'unknown article layout');
    if (v.image !== undefined) { object(v.image, `${p}.image`); url(v.image.src, `${p}.image.src`); string(v.image.alt, `${p}.image.alt`); }
  };
  const section = (v, p) => {
    translations(v?.es, p + '.es');
    object(v, p); id(v.id, `${p}.id`);
    if (['main', 'nav-links', 'article-title', 'admin'].includes(v.id)) fail(p, 'reserved section ID');
    string(v.title, `${p}.title`, true); string(v.subtitle, `${p}.subtitle`); boolean(v.enabled, `${p}.enabled`);
    switch (v.type) {
      case 'introduction':
        for (const key of ['headline', 'noteTitle', 'noteFooter', 'footnote']) string(v[key], `${p}.${key}`);
        strings(v.noteParagraphs, `${p}.noteParagraphs`); boolean(v.showDadJoke, `${p}.showDadJoke`);
        array(v.paragraphs, `${p}.paragraphs`, (paragraph, path) => {
          object(paragraph, path); string(paragraph.id, `${path}.id`, true);
          if (paragraph.dropCap !== undefined) boolean(paragraph.dropCap, `${path}.dropCap`);
          array(paragraph.content, `${path}.content`, (segment, sp) => {
            object(segment, sp); string(segment.text, `${sp}.text`);
            if (segment.bold !== undefined) boolean(segment.bold, `${sp}.bold`);
          });
        });
        unique(v.paragraphs, `${p}.paragraphs`);
        break;
      case 'experience':
        for (const field of ['resumeName', 'resumeTitle', 'resumePhone', 'training']) {
          if (v[field] !== undefined) string(v[field], p + '.' + field);
        }
        if (v.website !== undefined) url(v.website, p + '.website');
        if (v.skills !== undefined) strings(v.skills, p + '.skills');
        for (const field of ['summary', 'location', 'education']) string(v[field], p + '.' + field);
        array(v.roles, p + '.roles', (role, path) => {
          object(role, path);
          for (const field of ['period', 'organization', 'role', 'summary']) string(role[field], path + '.' + field, true);
          strings(role.tags, path + '.tags');
        });
        break;
      case 'projects': case 'reports': case 'notes': case 'gazette':
        string(v.indexLabel, `${p}.indexLabel`); string(v.disclosure, `${p}.disclosure`); array(v.items, `${p}.items`, article); break;
      case 'text': strings(v.paragraphs, `${p}.paragraphs`); break;
      case 'contact': string(v.buttonLabel, `${p}.buttonLabel`, true); article(v.article, `${p}.article`); break;
      default: fail(p, 'unknown section type');
    }
  };
  object(value, 'Content');
  if (value.version !== 1) fail('Content.version', 'unsupported format (expected 1)');
  if (value.courses !== undefined) array(value.courses, 'Courses', (course, path) => {
    object(course, path);
    for (const field of ['title', 'issuer', 'issued', 'url']) string(course[field], path + '.' + field, true);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(course.issued)) fail(path + '.issued', 'expected YYYY-MM');
    url(course.url, path + '.url');
    for (const field of ['logo', 'issuerUrl']) {
      if (course[field] !== undefined) url(course[field], path + '.' + field);
    }
    if (course.credentialId !== undefined) string(course.credentialId, path + '.credentialId');
  });
  array(value.profiles, 'Profiles', (profile, p) => {
    translations(profile?.es, p + '.es');
    object(profile, p); id(profile.id, `${p}.id`); string(profile.name, `${p}.name`, true); object(profile.identity, `${p}.identity`);
    for (const key of ['name', 'email', 'phone', 'edition', 'technologies', 'specialty', 'description', 'caption']) string(profile.identity[key], `${p}.identity.${key}`, key === 'name');
    array(profile.sections, `${p}.sections`, section, 50); unique(profile.sections, `${p}.sections`);
    const slugs = profile.sections.flatMap(s => ['projects', 'reports', 'notes', 'gazette'].includes(s.type) ? s.items.map(item => item.slug).filter(Boolean) : []);
    if (new Set(slugs).size !== slugs.length) fail(p, 'article slugs must be unique within a profile');
  }, 30);
  unique(value.profiles, 'Profiles');
  if (!value.profiles.some(profile => profile.id === value.activeProfileId)) fail('Active profile', 'select an existing profile');
  return value;
}
