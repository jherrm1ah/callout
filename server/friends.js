// Friends: a short ID to give away, a request the other one has to accept, who is on right now, and an invitation into a Riftfall squad.
// A player is a long random key made by their own game; the server keeps only a hash of it. Nobody is found by name, nothing personal is
// asked, and what friends see is the name, avatar, rank and whether somebody is on. Kept in the shared store (server/store.js), and
// forgotten when a player has not come back for a long time.
const crypto = require('crypto');
const { cleanName, CHARS } = require('./match');
const AV = require('../shared/avatars');

const TTL = 400 * 24 * 3600, MAX = 50, ASKS = 30, ON = 95e3, FRESH = 40e3, INVITE = 120e3, DOING = ['home', 'squad', 'match'];
const err = (status, msg) => Object.assign(new Error(msg), { status });
const sha = (s) => crypto.createHash('sha256').update(s).digest();
const goodKey = (k) => typeof k === 'string' && /^[a-z0-9]{24,64}$/.test(k);
/** The ID that belongs to a key: eight characters, always the same, and no way back. */
const idOf = (key) => [...sha('friend-id:' + key)].slice(0, 8).map((x) => CHARS[x % CHARS.length]).join('');
const cleanId = (s) => { const t = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return t.length === 8 ? t : ''; };

class Friends {
  constructor(store, now = Date.now) { this.store = store; this.now = now; }
  k(id) { return 'fr:' + id; }
  async many(ids) { return ids.length ? (await this.store.many(ids.map((id) => this.k(id)))).filter(Boolean) : []; }
  change(id, fn) { return this.store.update(this.k(id), TTL, (r) => { if (r) fn(r); return r; }); }
  /** The player behind a key says who they are and what they are doing. Returns their record. */
  async hello(key, me = {}) {
    if (!goodKey(key)) throw err(401, 'That did not work. Start the game again.'); const id = idOf(key), k = sha('friend-key:' + key).toString('base64url');
    const name = cleanName(me.name), av = AV.clean(me.av), rank = Math.max(0, Math.min(6, me.rank | 0)), on = me.doing !== 'bye', doing = DOING.includes(me.doing) ? me.doing : 'home';
    const o = await this.store.get(this.k(id)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);      // nothing new, and written a moment ago: reading is enough
    if (o && o.k === k && this.now() - o.at < FRESH && o.name === name && same(o.av, av) && o.rank === rank && o.on === on && o.doing === doing) { o.inv = o.inv.filter((i) => this.now() - i.at < INVITE); return o; }
    return this.store.upsert(this.k(id), TTL, (r) => {
      r = r || { id, k, f: [], asks: [], no: [], inv: [] }; if (r.k !== k) throw err(409, 'That did not work. Try again.');
      Object.assign(r, { name, av, rank, on, doing, at: this.now() });
      r.inv = r.inv.filter((i) => this.now() - i.at < INVITE); return r;
    });
  }
  isOn(r) { return !!r.on && this.now() - r.at < ON; }
  card(r) { return { id: r.id, name: r.name, av: r.av, rank: r.rank }; }
  /** Everything the friends list shows. Only those who also have me in their list count. */
  async view(me) {
    const [f, asks, from] = await Promise.all([this.many(me.f), this.many(me.asks), this.many(me.inv.map((i) => i.from))]);
    return { id: me.id, friends: f.filter((r) => r.f.includes(me.id)).map((r) => { const on = this.isOn(r); return { ...this.card(r), on: on || undefined, doing: on ? r.doing : undefined, ago: on ? undefined : Math.max(1, Math.round((this.now() - r.at) / 6e4)) }; }),
      asks: asks.map((r) => this.card(r)), invites: me.inv.map((i) => { const r = from.find((x) => x.id === i.from); return r && me.f.includes(r.id) && r.f.includes(me.id) ? { ...this.card(r), code: i.code, at: i.at } : null; }).filter(Boolean) };
  }
  async other(me, id) { id = cleanId(id); if (id === me.id) throw err(400, 'That is your own ID.'); const r = id && await this.store.get(this.k(id)); if (!r) throw err(404, 'No player has that ID. Check it and try again.'); return r; }
  async who(me, id) { return { who: this.card(await this.other(me, id)) }; }
  /** Asks somebody, or says yes when they have asked already. */
  async add(me, id) {
    const o = await this.other(me, id); if (me.f.includes(o.id) && o.f.includes(me.id)) return { said: `${o.name} is your friend already.` };
    if (me.f.length >= MAX && !me.f.includes(o.id)) throw err(409, 'Your friends list is full.'); if (o.f.length >= MAX && !o.f.includes(me.id)) throw err(409, 'Their friends list is full.');
    if (me.asks.includes(o.id)) { const put = (r, x) => { r.asks = r.asks.filter((q) => q !== x); r.no = r.no.filter((q) => q !== x); if (!r.f.includes(x)) r.f.push(x); }; await this.change(o.id, (r) => put(r, me.id)); await this.change(me.id, (r) => put(r, o.id)); return { said: `You and ${o.name} are friends now.` }; }
    await this.change(me.id, (r) => { r.no = r.no.filter((q) => q !== o.id); }); await this.change(o.id, (r) => { if (!r.asks.includes(me.id) && !r.no.includes(me.id) && r.asks.length < ASKS) r.asks.push(me.id); }); return { said: `Request sent to ${o.name}.` };
  }
  /** No to a request. The same player cannot ask again. */
  async no(me, id) { id = cleanId(id); await this.change(me.id, (r) => { if (!r.asks.includes(id)) return; r.asks = r.asks.filter((q) => q !== id); r.no = [...r.no, id].slice(-100); }); return {}; }
  async drop(me, id) { id = cleanId(id); await this.change(me.id, (r) => { r.f = r.f.filter((q) => q !== id); r.inv = r.inv.filter((i) => i.from !== id); }); if (id) await this.change(id, (r) => { r.f = r.f.filter((q) => q !== me.id); r.inv = r.inv.filter((i) => i.from !== me.id); }); return {}; }
  /** Into my squad, by the secret code of its room (server/match.js). Friends only. */
  async invite(me, id, code) {
    const o = await this.other(me, id); if (!me.f.includes(o.id) || !o.f.includes(me.id)) throw err(403, 'You are not friends yet.'); if (!/^[A-Z0-9]{10}$/.test(code || '')) throw err(400, 'That squad is closed.');
    if (!this.isOn(o)) throw err(409, `${o.name} just went offline.`); await this.change(o.id, (r) => { r.inv = [...r.inv.filter((i) => i.from !== me.id), { from: me.id, code, at: this.now() }].slice(-5); }); return { said: `Invite sent to ${o.name}.` };
  }
}
module.exports = { Friends, idOf, goodKey };
