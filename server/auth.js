// Signed tokens. Stateless, so any server instance can check them.
//   player token: proves the holder verified a phone number by SMS code.
//   relay key:    proves a ConversationRelay WebSocket was opened from TwiML this server issued.
const crypto = require('crypto');

const b64 = b => Buffer.from(b).toString('base64url');
const mac = (secret, s) => crypto.createHmac('sha256', secret).update(s).digest('base64url');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

const PLAYER_TTL = 90 * 24 * 3600; // seconds

function issuePlayer(secret, phone, now = Date.now()) {
  // iat in milliseconds, so a token issued right after a revocation is newer than it
  const body = b64(JSON.stringify({ sub: phone, iat: now, exp: now + PLAYER_TTL * 1000 }));
  return `${body}.${mac(secret, 'player.' + body)}`;
}

/** Returns { phone, iat } or null. */
function readPlayer(secret, token, now = Date.now()) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig || !same(sig, mac(secret, 'player.' + body))) return null;
  let p; try { p = JSON.parse(Buffer.from(body, 'base64url').toString()); } catch { return null; }
  if (!p.sub || p.exp < now) return null;
  return { phone: p.sub, iat: p.iat };
}

const relayKey = (secret, id) => mac(secret, 'relay.' + id);
const validRelay = (secret, id, key) => !!id && !!key && same(key, relayKey(secret, id));

module.exports = { issuePlayer, readPlayer, relayKey, validRelay };
