import i18n from '../i18n';
import type { ContentSection, Profile } from '../types/content';

type Source = Profile | ContentSection;
const textKeys = new Set([
  'title', 'subtitle', 'headline', 'text', 'noteTitle', 'noteParagraphs', 'noteFooter',
  'footnote', 'paragraphs', 'indexLabel', 'disclosure', 'buttonLabel', 'category',
  'summary', 'byline', 'tags', 'body', 'bullets', 'label', 'alt', 'edition',
  'technologies', 'specialty', 'description', 'caption', 'location', 'education', 'organization', 'role', 'period',
  'resumeTitle', 'skills', 'training',
]);

// The editor and the reader traverse exactly the same fields. Each section owns
// its own overrides. Literal source text keeps translations attached on reorder.
function mapText<T extends Source>(source: T, translate: (value: string) => string): T {
  function visit(value: unknown, key: string): unknown {
    if (typeof value === 'string') return value.trim() && textKeys.has(key) ? translate(value) : value;
    if (Array.isArray(value)) return value.map(item => visit(item, key));
    if (!value || typeof value !== 'object') return value;
    return Object.fromEntries(Object.entries(value).map(([field, item]) =>
      [field, field === 'es' || field === 'sections' ? item : visit(item, field)]));
  }
  const result = visit(source, '') as T;
  if ('sections' in result) result.name = translate(result.name);
  return result;
}

export function sourceTexts(source: Source) {
  const texts = new Set<string>();
  mapText(source, value => { texts.add(value); return value; });
  return [...texts];
}

export function spanishText(source: Source, value: string): string {
  if (source.es && Object.hasOwn(source.es, value)) return source.es[value];
  // Literal lookups leave embedded code, punctuation and braces untouched.
  const translation = i18n.getResource('es', 'content', value, { keySeparator: false });
  return typeof translation === 'string' ? translation : '';
}

export function localizedProfile(profile: Profile, language: string): Profile {
  if (language !== 'es') return profile;
  const localize = <T extends Source>(source: T) =>
    mapText(source, text => {
      const translation = spanishText(source, text);
      return translation.trim() ? translation : text;
    });
  return { ...localize(profile), sections: profile.sections.map(localize) };
}

export function pruneTranslations<T extends Source>(source: T): T {
  if (!source.es) return source;
  const keys = new Set(sourceTexts(source));
  const es = Object.fromEntries(Object.entries(source.es).filter(([key]) => keys.has(key)));
  return { ...source, es: Object.keys(es).length ? es : undefined };
}
