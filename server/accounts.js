// Accounts: the lasting record of a player, in Supabase (Postgres). The plan of the tables is in supabase/migrations.
// An account belongs to whoever holds its save code: no name, no email, no phone number. The game sends what happened
// (coins won and spent, gifts taken) and its progress; this file decides what of that can be true, the database adds it up.
const crypto = require('crypto');
const M = require('../shared/market'), E = require('../shared/event');

/** Talks to the database through Supabase's web address. The key stays on the server: it may do everything. */
class Rest {
  constructor(url, key, { timeoutMs = 8000 } = {}) { this.url = url.replace(/\/+$/, '') + '/rest/v1/rpc/'; this.key = key; this.timeoutMs = timeoutMs; }
  async rpc(name, args) {
    // New keys (sb_secret_...) go in `apikey` alone; the older ones are signed tokens and are expected in both places.
    const h = { 'Content-Type': 'application/json', apikey: this.key }; if (!this.key.startsWith('sb_')) h.Authorization = 'Bearer ' + this.key;
    const r = await fetch(this.url + name, { method: 'POST', headers: h, body: JSON.stringify(args), signal: AbortSignal.timeout(this.timeoutMs) }), t = await r.text();
    if (!r.ok) throw new Error(`database ${name}: ${r.status} ${t.slice(0, 200)}`);
    return t ? JSON.parse(t) : null;
  }
}

// ---- the save code: 80 random bits, without letters that look alike
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', SIZE = 16;
const newCode = () => [...crypto.randomBytes(SIZE)].map((b) => ABC[b & 31]).join('').replace(/(.{4})(?=.)/g, '$1-');
const cleanCode = (s) => { const c = String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); return c.length === SIZE && [...c].every((x) => ABC.includes(x)) ? c : null; };
const hash = (code) => crypto.createHash('sha256').update('rift3:' + code).digest('hex');

// ---- what can be true
const int = (n) => Number.isSafeInteger(n) ? n : null, DAY = 864e5, iso = (t) => new Date(t).toISOString().slice(0, 10);
const TOP_COINS = 2000, OPEN_COINS = 250000;
/** The gems that a gift with this name holds, or 0. Every gem in the game comes from a gift that can be taken once. */
function gift(ref, n, now = Date.now()) {
  if (ref === 'welcome') return n === 30 ? n : 0; let r;
  if ((r = /^level-(\d{1,2})$/.exec(ref))) return +r[1] <= 60 && M.levelGems(+r[1]) === n ? n : 0;
  if ((r = /^season-(\d{1,3})-([fp])(\d{1,3})$/.exec(ref))) { const s = M.season(iso(now + DAY)).n, w = M.reward(+r[3], r[2] === 'p', +r[1]); return +r[1] >= 1 && +r[1] <= s && (w && w.gems === n || +r[1] === 1 && M.before(+r[3], r[2] === 'p') === n) ? n : 0; }
  if ((r = /^spin-(\d{4}-\d\d-\d\d)$/.exec(ref))) { const t = Date.parse(r[1] + 'T00:00:00Z'); return t <= now + DAY && t >= Date.parse(M.SEASON.first) && M.SPIN.some((s) => s.gems === n) ? n : 0; }
  if ((r = /^event-(\d{1,4})-(\d{1,2})$/.exec(ref))) { const w = +r[1] <= E.at(iso(now + DAY)).n && E.reward(+r[1], +r[2]); return w && w.gems === n ? n : 0; }
  return 0;
}
/** Sorts what the game says happened into moves to book and names of those that cannot be. */
function check(list, now) {
  const ok = [], no = [];
  for (const m of Array.isArray(list) ? list.slice(0, 400) : []) {
    if (!Array.isArray(m) || typeof m[0] !== 'string' || !/^[\w:-]{3,60}$/.test(m[0]) || /^(open|paid):/.test(m[0])) continue;
    const [ref, cur, raw, why] = m, n = int(raw), fine = n && (cur === 'coins' ? n <= TOP_COINS && n >= -1e6 : cur === 'gems' ? n < 0 && n >= -1e6 || gift(ref, n, now) === n : false);
    if (fine) ok.push([ref, cur, n, String(why || 'play').slice(0, 60)]); else no.push(ref);
  }
  return { ok, no };
}
/** The save itself: the game's own keys, as text, within reason. Null when there is none. */
function progress(s) {
  if (s == null) return null; if (typeof s !== 'object' || Array.isArray(s)) throw Object.assign(new Error('bad save'), { status: 400 });
  const out = {}; let size = 0; for (const [k, v] of Object.entries(s)) if (/^apex-[a-z0-9-]{1,30}$/.test(k) && typeof v === 'string' && v.length <= 40000) { out[k] = v; size += v.length; }
  if (size > 150000) throw Object.assign(new Error('That save is too big'), { status: 413 }); return out;
}

class Accounts {
  constructor(db, { log = console, now = Date.now } = {}) { this.db = db; this.log = log; this.now = now; }
  async open(b) {
    const marks = {}; for (const ref of Array.isArray(b.once) ? b.once.slice(0, 2000) : []) if (typeof ref === 'string') { const n = this.worth(ref); if (n) marks[ref] = n; }
    const most = Object.values(marks).reduce((a, n) => a + n, 0), code = newCode(), whole = (n) => Math.max(0, int(n) || 0);
    const r = await this.db.rpc('account_open', { c: hash(cleanCode(code)), c0: Math.min(OPEN_COINS, whole(b.coins)), g0: Math.min(most, whole(b.gems)), marks: Object.keys(marks), d: progress(b.save) || {} });
    return Object.assign({ code }, r);
  }
  /** The most gems a gift with this name can have held. */
  worth(ref) { const now = this.now(), all = [...new Set([30, 8, 25, 50, 10, 15, 20, 40, ...M.SPIN.map((s) => s.gems || 0), ...E.TRACK.map((t) => t[1].gems || 0)])]; return Math.max(0, ...all.filter((n) => n && gift(ref, n, now) === n)); }
  async sync(code, b) {
    const { ok, no } = check(b.moves, this.now()), base = Math.max(0, int(b.base) || 0), r = await this.db.rpc('account_sync', { c: hash(code), moves: ok, base, d: progress(b.save) });
    if (r && (r.refused = no.concat(r.refused || [])).length) this.log.warn('[accounts] refused', r.refused.length, r.refused.slice(0, 5).join(' '));
    return r;
  }
  async renew(code) { const fresh = newCode(); return await this.db.rpc('account_code', { c: hash(code), fresh: hash(cleanCode(fresh)) }) ? { code: fresh } : null; }
  async close(code) { return await this.db.rpc('account_close', { c: hash(code) }) ? { ok: true } : null; }
}
module.exports = { Accounts, Rest, cleanCode, newCode, hash, gift, check, progress };
