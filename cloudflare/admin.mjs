import { digest, json, readJson } from './http.mjs';

const lifetime = 8 * 60 * 60;

export async function authorize(request, { DB, ADMIN_PASSWORD }, sessionRoute) {
  if (!DB || !ADMIN_PASSWORD) return json(403, { error: 'The editor is locked. Configure DB and ADMIN_PASSWORD.' });
  const url = new URL(request.url);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && url.protocol === 'http:';
  if (!local && url.protocol !== 'https:') return json(403, { error: 'Use HTTPS to edit.' });
  if (request.method !== 'GET') {
    const site = request.headers.get('sec-fetch-site');
    if (request.headers.get('origin') !== url.origin || (site && !['same-origin', 'none'].includes(site))) {
      return json(403, { error: 'Use the editor on this site.' });
    }
  }

  const name = local ? 'gazette-local' : '__Host-gazette';
  const cookie = (value, age) => ({
    'Set-Cookie': name + '=' + value + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + age + (local ? '' : '; Secure'),
  });
  const entry = request.headers.get('cookie')?.split(/;\s*/).find(part => part.startsWith(name + '='));
  // Rotating the secret invalidates existing sessions without storing the password in D1.
  const sessionId = token => digest(JSON.stringify([url.origin, token, ADMIN_PASSWORD]));
  const current = entry && await sessionId(entry.slice(name.length + 1));
  const now = Math.floor(Date.now() / 1000);

  if (!sessionRoute) {
    const valid = current && await DB.prepare('SELECT 1 FROM sessions WHERE digest = ? AND expires > ?')
      .bind(current, now).first();
    return valid ? null : json(401, { error: 'Sign in to edit this edition.' });
  }
  if (request.method === 'DELETE') {
    if (current) await DB.prepare('DELETE FROM sessions WHERE digest = ?').bind(current).run();
    return json(200, { signedIn: false }, cookie('', 0));
  }
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed' });

  const supplied = (await readJson(request, 4096))?.password;
  const client = await digest(request.headers.get('cf-connecting-ip') || 'local');
  // Count the attempt before comparing the password, including simultaneous requests.
  const [, , attempt] = await DB.batch([
    DB.prepare('DELETE FROM sessions WHERE expires <= ?').bind(now),
    DB.prepare('DELETE FROM login_attempts WHERE expires <= ?').bind(now),
    DB.prepare(`INSERT INTO login_attempts (client, attempts, expires) VALUES (?, 1, ?)
      ON CONFLICT(client) DO UPDATE SET attempts = attempts + 1 WHERE attempts < 5`)
      .bind(client, now + 60),
  ]);
  if (!attempt.meta.changes) {
    return json(429, { error: 'Too many attempts. Try again in a minute.' }, { 'Retry-After': '60' });
  }

  const encoder = new TextEncoder();
  if (typeof supplied !== 'string' || !crypto.subtle.timingSafeEqual(
    encoder.encode(await digest(supplied)), encoder.encode(await digest(ADMIN_PASSWORD)),
  )) return json(401, { error: 'Incorrect password. Please try again.' });

  const token = crypto.randomUUID() + crypto.randomUUID();
  await DB.batch([
    DB.prepare('DELETE FROM login_attempts WHERE client = ?').bind(client),
    DB.prepare('DELETE FROM sessions WHERE digest = ?').bind(current || ''),
    DB.prepare('INSERT INTO sessions (digest, expires) VALUES (?, ?)').bind(await sessionId(token), now + lifetime),
  ]);
  return json(200, { signedIn: true }, cookie(token, lifetime));
}
