import seed from '../public/content/default.json';
import { maxContentBytes, publicEdition, validateContent } from '../shared/content-schema.mjs';
import { digest, json, readJson } from './http.mjs';

const latest = 'FROM editions ORDER BY id DESC LIMIT 1';
const seedRevision = () => digest(JSON.stringify(seed));

export async function readEdition(db, admin) {
  const row = db && await db.prepare('SELECT document, revision ' + latest).first();
  const document = validateContent(row ? JSON.parse(row.document) : seed);
  return admin
    ? json(200, { document, revision: row?.revision ?? await seedRevision() })
    : json(200, { document: publicEdition(document) });
}

export async function publish(request, db) {
  const document = await readJson(request, maxContentBytes);
  try { validateContent(document); }
  catch (error) { return json(400, { error: error.message }); }
  const text = JSON.stringify(document);
  if (new TextEncoder().encode(text).length > maxContentBytes) return json(413, { error: 'Content must be smaller than 2 MB.' });
  const revision = crypto.randomUUID();
  // A single conditional insert guards both the first publish and subsequent edits.
  const result = await db.prepare(`INSERT INTO editions (revision, document)
    SELECT ?, ? WHERE COALESCE((SELECT revision ${latest}), ?) = ?`)
    .bind(revision, text, await seedRevision(), request.headers.get('if-match')).run();
  return result.meta.changes
    ? json(200, { revision })
    : json(409, { error: 'Content changed in another editor. Export your draft, then reload before saving.' });
}
