import type { Article } from '../types/article';
import type { ContentSection } from '../types/content';

export const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
export const newArticle = (): Article => ({ title: 'Untitled article', category: '', summary: '', tags: [], body: [] });
export const sectionTypes: { type: ContentSection['type']; label: string }[] = [
  { type: 'introduction', label: 'Introduction' }, { type: 'projects', label: 'Projects' },
  { type: 'reports', label: 'Reports' }, { type: 'notes', label: 'Code notes' },
  { type: 'experience', label: 'Experience' }, { type: 'gazette', label: 'Gazette' },
  { type: 'text', label: 'Text section' }, { type: 'contact', label: 'Contact' },
];
export function newSection(type: ContentSection['type']): ContentSection {
  const base = { id: newId(type), title: sectionTypes.find(item => item.type === type)!.label, subtitle: '', enabled: true };
  switch (type) {
    case 'introduction': return { ...base, type, headline: 'A new introduction', paragraphs: [], noteTitle: 'A note from the developer', noteParagraphs: [], noteFooter: '', footnote: '', showDadJoke: true };
    case 'contact': return { ...base, type, buttonLabel: 'Let’s talk', article: { ...newArticle(), title: 'Get in touch' } };
    case 'experience': return { ...base, type, summary: '', location: '', education: '', roles: [] };
    case 'text': return { ...base, type, paragraphs: [] };
    default: return { ...base, type, indexLabel: type === 'notes' ? 'All notes' : 'View index', disclosure: '', items: [] };
  }
}
