// Callout records in the shared store. Any instance can read or finish any call.
const crypto = require('crypto');
const R = require('../shared/rivals');

const TTL = 15 * 60;
const DONE = new Set(['resolved', 'missed', 'failed']);
const key = id => 'co:' + id;

class Callouts {
  constructor(store) { this.store = store; }

  async create({ phone, rival, context, engine }) {
    const c = Object.assign(R.makeCallout(rival, context), {
      id: crypto.randomBytes(12).toString('base64url'),
      // secret the game uses to send race telemetry for this call
      gameKey: crypto.randomBytes(12).toString('base64url'),
      phone, engine, status: 'dialing', created: Date.now(), transcript: []
    });
    await this.store.set(key(c.id), c, TTL);
    return c;
  }
  get(id) { return id ? this.store.get(key(id)) : Promise.resolve(null); }
  update(id, fn) { return this.store.update(key(id), TTL, c => { fn(c); return c; }); }

  /** Settle the call once. Later calls (a hang-up after a decision, say) change nothing. */
  finish(id, choice, heard, status) {
    return this.update(id, c => {
      if (DONE.has(c.status)) return;
      c.choice = choice; c.heard = heard || '';
      c.outcome = R.resolve(c.bluff, choice);
      c.status = status || (choice === 'none' ? 'missed' : 'resolved');
      c.ended = Date.now();
    });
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
