import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const digest = text => createHash('sha256').update(text).digest();
const lifetime = 8 * 60 * 60;
const limitWindow = 60_000;

export function createAdminGuard(password, now = Date.now) {
  const sessions = new Map();
  const attempts = new Map();
  const expected = password ? digest(password) : null;

  return async function authorize(req, res, path, send) {
    const sessionRoute = path === '/api/admin/session';
    const host = req.headers.host || '';
    const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
    const secure = !local || req.socket.encrypted;
    const cookieName = secure ? '__Host-gazette' : 'gazette-local';
    const cookie = req.headers.cookie?.split(/;\s*/).find(entry => entry.startsWith(cookieName + '='));
    const token = cookie?.slice(cookieName.length + 1);
    function setCookie(value, seconds) {
      res.setHeader('Set-Cookie', cookieName + '=' + value + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + seconds + (secure ? '; Secure' : ''));
    }
    if (!expected) return send(403, { error: 'The editor is locked. Configure ADMIN_PASSWORD and restart the server.' });
    if (req.method !== 'GET') {
      const origin = req.headers.origin;
      const allowed = local && !secure ? 'http://' + host : 'https://' + host;
      if ((origin && origin !== allowed) || (req.headers['sec-fetch-site'] && !['same-origin', 'none'].includes(req.headers['sec-fetch-site']))) {
        return send(403, { error: 'Use the editor on this site.' });
      }
    }
    const time = now();
    for (const [key, expiry] of sessions) if (expiry <= time) sessions.delete(key);
    if (!sessionRoute) {
      if (!sessions.has(token)) return send(401, { error: 'Sign in to edit this edition.' });
      return true;
    }
    if (req.method === 'DELETE') {
      sessions.delete(token);
      setCookie('', 0);
      return send(200, { signedIn: false });
    }
    if (req.method !== 'POST') return send(405, { error: 'Method not allowed' });
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return send(415, { error: 'Expected JSON.' });
    for (const [key, entry] of attempts) if (entry.until <= time) attempts.delete(key);
    const client = req.socket.remoteAddress;
    const counter = attempts.get(client) || { count: 0, until: time + limitWindow };
    if (counter.count >= 5) {
      res.setHeader('Retry-After', Math.ceil((counter.until - time) / 1000));
      return send(429, { error: 'Too many attempts. Try again in a minute.' });
    }
    counter.count++;
    attempts.set(client, counter);
    let raw = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 4096) return send(413, { error: 'Password is too long.' });
    }
    let supplied;
    try { supplied = JSON.parse(raw)?.password; } catch { /* invalid sign-in */ }
    if (typeof supplied !== 'string' || !timingSafeEqual(expected, digest(supplied))) {
      return send(401, { error: 'Incorrect password. Please try again.' });
    }
    attempts.delete(client);
    sessions.delete(token);
    const key = randomBytes(32).toString('hex');
    sessions.set(key, time + lifetime * 1000);
    setCookie(key, lifetime);
    return send(200, { signedIn: true });
  };
}
