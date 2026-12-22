// Callout records in the shared store. Any instance can read or finish any call.
const crypto = require('crypto');
const R = require('../shared/rivals');

const TTL = 15 * 60;
const HIST_TTL = 60 * 24 * 3600;   // rivals remember a player for 60 days of inactivity
const HIST_MAX = 30;
const PREV = new Set(['busted', 'burned', 'duel', 'fooled', 'missed']);
const DONE = new Set(['resolved', 'missed', 'failed']);
const key = id => 'co:' + id;

class Callouts {
  constructor(store, secret = '') { this.store = store; this.secret = secret; }

  // History is keyed by an HMAC of the number, so the store never holds who played what in the clear.
  histKey(phone) { return 'hist:' + crypto.createHmac('sha256', this.secret).update(phone).digest('base64url').slice(0, 22); }
  async history(phone) { return phone ? (await this.store.get(this.histKey(phone))) || [] : []; }
  forgetHistory(phone) { return this.store.del(this.histKey(phone)); }

  async create({ phone, rival, context, engine, round, prev, car, grudge }) {
    const past = await this.history(phone);
    const c = Object.assign(R.makeCallout(rival, context, Math.random, R.bluffRate(past), { car, grudge }), {
      id: crypto.randomBytes(12).toString('base64url'),
      // secret the game uses to send race telemetry for this call
      gameKey: crypto.randomBytes(12).toString('base64url'),
      phone, engine, status: 'dialing', created: Date.now(), transcript: [],
      round: round === 2 ? 2 : 1, prev: PREV.has(prev) ? prev : undefined,
      past: past.slice(-8)
    });
    if (c.round === 2 && !c.garage) c.intro = c.prev === 'busted' ? `It's ${c.spoken}. Remember me? Final lap.` : `${c.spoken} again. Final lap.`;
    else if (!c.garage && !c.arena) { const memo = R.memoryLine(c.rival, past); if (memo) c.intro += ' ' + memo; }
    await this.store.set(key(c.id), c, TTL);
    return c;
  }
  get(id) { return id ? this.store.get(key(id)) : Promise.resolve(null); }
  update(id, fn) { return this.store.update(key(id), TTL, c => { fn(c); return c; }); }

  /** Settle the call once. Later calls (a hang-up after a decision, say) change nothing. */
  async finish(id, choice, heard, status) {
    let settled = null;
    const res = await this.update(id, c => {
      settled = null;
      if (DONE.has(c.status)) return;
      c.choice = choice; c.heard = heard || '';
      c.outcome = R.resolve(c.bluff, choice, c.context);
      c.status = status || (choice === 'none' ? 'missed' : 'resolved');
      c.ended = Date.now();
      settled = c;
    });
    if (settled && settled.phone && settled.status !== 'failed') {
      const h = { rival: settled.rival, bluff: settled.bluff, choice: settled.choice, outcome: settled.outcome.key, at: settled.ended };
      await this.store.upsert(this.histKey(settled.phone), HIST_TTL, list => (list || []).concat([h]).slice(-HIST_MAX))
        .catch(() => {});
    }
    return res;
  }

  setStatus(id, status, extra) {
    return this.update(id, c => { if (!DONE.has(c.status)) { c.status = status; Object.assign(c, extra || {}); } });
  }
  addLine(id, who, text) {
    return this.update(id, c => { if (c.transcript.length < 60) c.transcript.push({ who, text: String(text).slice(0, 300) }); });
  }
  setRace(id, race) { return this.update(id, c => { c.race = race; }); }

  static isDone(c) { return DONE.has(c.status); }
  static publicView(c) {
    const talking = !['dialing', 'ringing'].includes(c.status);
    return { id: c.id, rival: c.rival, spoken: c.spoken, engine: c.engine, status: c.status, error: c.error,
      line: talking ? c.line : undefined, transcript: talking ? c.transcript : [],
      choice: c.choice, heard: c.heard, outcome: c.outcome,
      bluff: DONE.has(c.status) ? c.bluff : undefined };
  }
}

module.exports = { Callouts };
