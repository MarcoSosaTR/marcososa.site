import { validateContent } from '../../shared/content-schema.mjs';
import type { ContentDocument } from '../types/content';

export type ContentSnapshot = { document: ContentDocument; revision: string };

export async function loadContent(): Promise<ContentDocument> {
  const response = await fetch('/api/content', { cache: 'no-store' });
  if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
    return validateContent((await response.json()).document);
  }
  if (!response.ok && ![404, 405].includes(response.status)) throw new Error('Could not load the published edition.');
  const fallback = await fetch('/content/default.json', { cache: 'no-store' });
  if (!fallback.ok) throw new Error('The default edition could not be loaded.');
  return validateContent(await fallback.json());
}

export class SessionExpired extends Error {}

async function editorRequest(path: string, options: RequestInit = {}) {
  const response = await fetch(path, { cache: 'no-store', ...options });
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The editor needs the Dev Gazette server. The static portfolio is read-only.');
  }
  const result = await response.json();
  if (response.status === 401) throw new SessionExpired(result.error);
  if (!response.ok) throw new Error(result.error || 'The editor could not reach the server.');
  return result;
}

export async function signIn(password: string) {
  await editorRequest('/api/admin/session', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }),
  });
}

export async function signOut() {
  await editorRequest('/api/admin/session', { method: 'DELETE' });
}

export async function loadEditor(): Promise<ContentSnapshot> {
  const result = await editorRequest('/api/admin/content');
  return { document: validateContent(result.document), revision: result.revision };
}

export async function saveContent(snapshot: ContentSnapshot, document: ContentDocument): Promise<ContentSnapshot> {
  validateContent(document);
  const serialized = JSON.stringify(document);
  if (new TextEncoder().encode(serialized).length > 2_000_000) throw new Error('Content must be smaller than 2 MB.');
  const result = await editorRequest('/api/content', {
    method: 'PUT', headers: { 'Content-Type': 'application/json', 'If-Match': snapshot.revision },
    body: serialized,
  });
  return { document, revision: result.revision };
}

export function exportContent(document: ContentDocument) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(document, null, 2) + '\n'], { type: 'application/json' }));
  const link = window.document.createElement('a');
  link.href = url; link.download = 'default.json'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
