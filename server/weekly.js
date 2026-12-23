// The weekly board: one track a week, everyone's fastest lap. Kept in the shared store, so it needs Redis
// to be the same board for everybody when the server runs on several machines.
const crypto = require('crypto');
const G = require('../shared/ghost');

const KEEP = 100, SHOW = 20, WITH_GHOST = 5, TTL = 21 * 24 * 3600;

class Weekly {
  constructor(store, secret = '', now = Date.now) { this.store = store; this.secret = secret; this.now = now; }
  // The player's own random id never leaves the server: the board stores a hash of it.
  who(id) { return typeof id === 'string' && /^[\w-]{16,64}$/.test(id) ? crypto.createHmac('sha256', this.secret).update('wk:' + id).digest('base64url').slice(0, 16) : null; }
  key(w) { return `week:${G.V}:${w}`; }
  async view(id) {
    const w = G.week(this.now()), rows = (await this.store.get(this.key(w))) || [], me = this.who(id), at = me ? rows.findIndex((r) => r.id === me) : -1;
    const show = (r, i) => ({ place: i + 1, name: r.name, car: r.car, ms: r.ms, me: r.id === me || undefined });
    return { week: w, map: G.weekMap(w), ends: G.weekEnds(w), drivers: rows.length, top: rows.slice(0, SHOW).map(show), you: at >= SHOW ? show(rows[at], at) : undefined, ghost: rows[0] && rows[0].ghost };
  }
  /** Returns 'ok', 'slower' (their earlier lap stays) or an error to show. */
  async submit(id, text) {
    const me = this.who(id), g = G.decode(text), w = G.week(this.now());
    if (!me) return { error: 'No player id' };
    if (!g) return { error: 'That lap could not be checked' };
    if (g.map !== G.weekMap(w)) return { error: 'That lap is not on this week\'s track' };
    let kept = 'ok';
    await this.store.upsert(this.key(w), TTL, (list) => {
      const rows = list || [], old = rows.find((r) => r.id === me); kept = 'ok';
      if (old && old.ms <= g.ms) { kept = 'slower'; old.name = g.name; return rows; }
      const next = rows.filter((r) => r.id !== me).concat([{ id: me, name: g.name, car: g.car, ms: g.ms, at: this.now(), ghost: text }]).sort((a, b) => a.ms - b.ms || a.at - b.at).slice(0, KEEP);
      next.forEach((r, i) => { if (i >= WITH_GHOST) delete r.ghost; });
      return next;
    });
    return { kept };
  }
}
module.exports = { Weekly };
