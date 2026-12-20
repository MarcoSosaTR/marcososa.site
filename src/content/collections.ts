import i18n from '../i18n';
import type { Article } from '../types/article';

export function createCollection(title: string, category: string, items: Article[]): Article {
  return { title, category, summary: items.length === 1 ? i18n.t('One entry in this edition.') : i18n.t('{{count}} entries in this edition.', { count: items.length }), tags: [], body: items.map(item => `${item.title} — ${item.summary}`) };
}
