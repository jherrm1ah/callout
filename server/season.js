// The ranked board of a season: everybody's points, kept in the shared store. The points come from the phones, so they are only believed as far as
// they can be true: nobody gains more in a day than the game allows, nor starts a season with more than the reset leaves.
const crypto = require('crypto');
const M = require('../shared/market'), P = require('../shared/pass'), R = require('../shared/riftsim'), AV = require('../shared/avatars'); const { cleanName } = require('./match');

const KEEP = 500, SHOW = 20, TTL = 150 * 24 * 3600, DAY = 864e5, OLD = 14000;       // OLD: the most anybody could have when the first season's board began
const iso = (t) => new Date(t).toISOString().slice(0, 10);

/** The most points there can be on a day of season n. */
function most(n, day) { let p = OLD; for (let k = 1; k < n && k < 400; k++) p = P.reset(p + M.SEASON.days * R.DAY); return p + (day + 2) * R.DAY; }

class Season {
  constructor(store, secret = '', now = Date.now) { this.store = store; this.secret = secret; this.now = now; }
  who(id) { return typeof id === 'string' && /^[\w-]{16,64}$/.test(id) ? crypto.createHmac('sha256', this.secret).update('sn:' + id).digest('base64url').slice(0, 16) : null; }
  key(n) { return `ranked:${n}`; }
  async view(id) {
    const s = M.season(iso(this.now())), rows = (await this.store.get(this.key(s.n))) || [], me = this.who(id), at = me ? rows.findIndex((r) => r.id === me) : -1, show = (r, i) => ({ place: i + 1, name: r.name, av: r.av, pts: r.pts, me: r.id === me || undefined });
    return { n: s.n, left: s.left, players: rows.length, full: rows.length >= KEEP || undefined, top: rows.slice(0, SHOW).map(show), you: at >= SHOW ? show(rows[at], at) : undefined };
  }
  /** b: {n, pts, games, name, av}. Only for the season that is on, and only after enough ranked matches. */
  async submit(id, b) {
    const me = this.who(id), s = M.season(iso(this.now())), pts = Math.floor(Number(b && b.pts)), t = this.now(); if (!me) return { error: 'No player id' }; if (!b || b.n !== s.n) return { error: 'That season is over' };
    if (!(pts >= 0) || pts > most(s.n, s.day)) return { error: 'Those points cannot be right' }; if (!(Math.floor(Number(b.games)) >= P.RANKMIN)) return { error: `Play ${P.RANKMIN} ranked matches first` };
    await this.store.upsert(this.key(s.n), TTL, (list) => {
      const rows = list || [], old = rows.find((r) => r.id === me), can = old ? old.pts + Math.ceil((t - old.at) / DAY + 1) * R.DAY : pts, now = Math.min(pts, can);
      return rows.filter((r) => r.id !== me).concat([{ id: me, name: cleanName(b.name) || 'RIFTBORN', av: AV.clean(b.av) || undefined, pts: now, at: old && now <= old.pts ? old.at : t }]).sort((x, y) => y.pts - x.pts || x.at - y.at).slice(0, KEEP);
    });
    return { kept: 'ok' };
  }
}
module.exports = { Season, most };
