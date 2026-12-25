// Shared state. Memory for one process; Redis (REDIS_URL) when the server runs on several machines.
// Everything is a JSON value with a time to live, a counter in a fixed window, or a message on a channel.
// An update function may return null to delete the key, or throw to leave it untouched.

class MemoryStore {
  constructor() {
    this.m = new Map(); this.subs = new Map();
    this.timer = setInterval(() => { const t = Date.now(); for (const [k, v] of this.m) if (v.exp <= t) this.m.delete(k); }, 30000);
    if (this.timer.unref) this.timer.unref();
  }
  _get(k) { const v = this.m.get(k); if (!v) return null; if (v.exp <= Date.now()) { this.m.delete(k); return null; } return v; }
  async get(k) { const v = this._get(k); return v ? JSON.parse(v.val) : null; }
  /** Several keys at once, in their order; null where there is nothing. */
  async many(ks) { return Promise.all(ks.map((k) => this.get(k))); }
  async set(k, val, ttlSec) { this.m.set(k, { val: JSON.stringify(val), exp: Date.now() + ttlSec * 1000 }); }
  async del(k) { this.m.delete(k); }
  /** Increment a counter that lives ttlSec from its first increment. Returns the new count. */
  async incr(k, ttlSec) {
    const v = this._get(k);
    if (!v) { this.m.set(k, { val: '1', exp: Date.now() + ttlSec * 1000 }); return 1; }
    v.val = String(Number(v.val) + 1); return Number(v.val);
  }
  /** Read-modify-write with no await in between, so it is atomic in one Node process. */
  async update(k, ttlSec, fn, upsert = false) {
    const v = this._get(k); if (!v && !upsert) return null;
    const next = fn(v ? JSON.parse(v.val) : null);
    if (next == null) { this.m.delete(k); return null; }
    this.m.set(k, { val: JSON.stringify(next), exp: Date.now() + ttlSec * 1000 });
    return next;
  }
  upsert(k, ttlSec, fn) { return this.update(k, ttlSec, fn, true); }
  /** A notice board: many hands put up and take down their own notes without waiting for each other. put: {name: note}, drop: names. Resolves to all notes, {name: note}. */
  async board(k, ttlSec, { put = {}, drop = [] } = {}) {
    const v = this._get(k), b = v ? JSON.parse(v.val) : {}; for (const f of drop) delete b[f]; Object.assign(b, JSON.parse(JSON.stringify(put)));
    if (Object.keys(b).length) this.m.set(k, { val: JSON.stringify(b), exp: Date.now() + ttlSec * 1000 }); else this.m.delete(k); return b;
  }
  /** Channels. subscribe() resolves to a function that ends the subscription. */
  async subscribe(ch, fn) {
    if (!this.subs.has(ch)) this.subs.set(ch, new Set());
    this.subs.get(ch).add(fn);
    return async () => { const s = this.subs.get(ch); if (s && s.delete(fn) && !s.size) this.subs.delete(ch); };
  }
  async publish(ch, msg) { const s = JSON.stringify(msg); for (const fn of [...(this.subs.get(ch) || [])]) fn(JSON.parse(s)); }
  async close() { clearInterval(this.timer); }
}

class RedisStore {
  constructor(url) {
    const { createClient, createClientPool, WatchError } = require('redis');
    this.WatchError = WatchError; this.createClient = () => createClient({ url });
    // Small pools on serverless: many instances share one Redis, and small plans cap connections.
    this.pool = createClientPool({ url }, { minimum: 1, maximum: process.env.VERCEL ? 5 : 20 });
    this.line = new Map();      // key -> the last update() of it that this process has begun
    this.pool.on('error', e => console.error('[redis]', e.message));
    this.ready = this.pool.connect();
  }
  async run(fn) {
    await this.ready;
    try { return await this.pool.execute(fn); }
    catch (e) {                                          // an instance woken from a pause finds its sockets gone: once more
      if (!/socket|closed|offline|disconnect/i.test(`${e && e.name} ${e && e.message}`)) throw e;
      return this.pool.execute(fn);
    }
  }
  async get(k) { const s = await this.run(c => c.get(k)); return s == null ? null : JSON.parse(s); }
  async many(ks) { return (await this.run(c => c.mGet(ks))).map(s => s == null ? null : JSON.parse(s)); }
  async set(k, val, ttlSec) { await this.run(c => c.set(k, JSON.stringify(val), { EX: Math.ceil(ttlSec) })); }
  async del(k) { await this.run(c => c.del(k)); }
  async incr(k, ttlSec) {
    const n = Number(await this.run(c => c.incr(k)));
    if (n === 1 || n % 20 === 0) await this.run(c => c.expire(k, Math.ceil(ttlSec), 'NX'));      // now and then again, in case the first one never arrived
    return n;
  }
  // Updates of one key from this process go one after the other, so only other instances can get in between.
  update(k, ttlSec, fn, upsert = false) {
    const mine = (this.line.get(k) || Promise.resolve()).then(() => this._update(k, ttlSec, fn, upsert)), done = mine.catch(() => {});
    this.line.set(k, done); done.then(() => { if (this.line.get(k) === done) this.line.delete(k); }); return mine;
  }
  // Optimistic locking: retry if another instance changed the key between read and write.
  async _update(k, ttlSec, fn, upsert) {
    for (let i = 0; i < 40; i++) {
      if (i) await new Promise(r => setTimeout(r, Math.random() * Math.min(50, 2 * i)));
      try {
        return await this.run(async c => {
          await c.watch(k);
          const s = await c.get(k);
          if (s == null && !upsert) { await c.unwatch(); return null; }
          let next;
          try { next = fn(s == null ? null : JSON.parse(s)); }
          catch (e) { await c.unwatch(); throw e; }       // never hand a watching client back to the pool
          if (next == null) { await c.multi().del(k).exec(); return null; }
          await c.multi().set(k, JSON.stringify(next), { EX: Math.ceil(ttlSec) }).exec();
          return next;
        });
      } catch (e) { if (!(e instanceof this.WatchError)) throw e; }
    }
    throw new Error('store update conflict: ' + k);
  }
  /** update() that also creates the key: fn receives null when it does not exist yet. */
  upsert(k, ttlSec, fn) { return this.update(k, ttlSec, fn, true); }
  /** See MemoryStore.board. One trip, all at once. */
  async board(k, ttlSec, { put = {}, drop = [] } = {}) {
    const add = Object.entries(put).map(([f, v]) => [f, JSON.stringify(v)]);
    const all = await this.run(c => { const t = c.multi(); if (drop.length) t.hDel(k, drop); if (add.length) t.hSet(k, Object.fromEntries(add)).expire(k, Math.ceil(ttlSec)); return t.hGetAll(k).exec(); });
    return Object.fromEntries(Object.entries(all[all.length - 1]).map(([f, s]) => [f, JSON.parse(s)]));
  }
  // Subscriptions need a connection of their own; it opens with the first one and resubscribes by itself.
  async subscribe(ch, fn) {
    if (!this.sub) {
      const c = this.createClient(); c.on('error', e => console.error('[redis sub]', e.message));
      this.sub = c.connect().then(() => c, e => { this.sub = null; throw e; });
    }
    const c = await this.sub, on = s => { let m; try { m = JSON.parse(s); } catch { return; } fn(m); };
    await c.subscribe(ch, on);
    return () => c.unsubscribe(ch, on);
  }
  async publish(ch, msg) { await this.ready; await this.pool.publish(ch, JSON.stringify(msg)); }
  async close() {
    if (this.sub) await this.sub.then(c => c.destroy()).catch(() => {});
    await this.ready.catch(() => {});
    await this.pool.close().catch(() => {});
  }
}

const create = url => url ? new RedisStore(url) : new MemoryStore();
module.exports = { create, MemoryStore, RedisStore };
