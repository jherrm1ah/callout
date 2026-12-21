// Shared state. Memory for one process; Redis (REDIS_URL) when the server runs on several machines.
// Everything is a JSON value with a time to live, or a counter in a fixed window.

class MemoryStore {
  constructor() {
    this.m = new Map();
    this.timer = setInterval(() => { const t = Date.now(); for (const [k, v] of this.m) if (v.exp <= t) this.m.delete(k); }, 30000);
    this.timer.unref();
  }
  _get(k) { const v = this.m.get(k); if (!v) return null; if (v.exp <= Date.now()) { this.m.delete(k); return null; } return v; }
  async get(k) { const v = this._get(k); return v ? JSON.parse(v.val) : null; }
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
    this.m.set(k, { val: JSON.stringify(next), exp: Date.now() + ttlSec * 1000 });
    return next;
  }
  upsert(k, ttlSec, fn) { return this.update(k, ttlSec, fn, true); }
  async close() { clearInterval(this.timer); }
}

class RedisStore {
  constructor(url) {
    const { createClientPool, WatchError } = require('redis');
    this.WatchError = WatchError;
    this.pool = createClientPool({ url }, { minimum: 1, maximum: 20 });
    this.pool.on('error', e => console.error('[redis]', e.message));
    this.ready = this.pool.connect();
  }
  async run(fn) { await this.ready; return this.pool.execute(fn); }
  async get(k) { const s = await this.run(c => c.get(k)); return s == null ? null : JSON.parse(s); }
  async set(k, val, ttlSec) { await this.run(c => c.set(k, JSON.stringify(val), { EX: Math.ceil(ttlSec) })); }
  async del(k) { await this.run(c => c.del(k)); }
  async incr(k, ttlSec) {
    const [n] = await this.run(c => c.multi().incr(k).expire(k, Math.ceil(ttlSec), 'NX').exec());
    return Number(n);
  }
  // Optimistic locking: retry if another instance changed the key between read and write.
  async update(k, ttlSec, fn, upsert = false) {
    for (let i = 0; i < 40; i++) {
      if (i) await new Promise(r => setTimeout(r, Math.random() * Math.min(50, 2 * i)));
      try {
        return await this.run(async c => {
          await c.watch(k);
          const s = await c.get(k);
          if (s == null && !upsert) { await c.unwatch(); return null; }
          const next = fn(s == null ? null : JSON.parse(s));
          await c.multi().set(k, JSON.stringify(next), { EX: Math.ceil(ttlSec) }).exec();
          return next;
        });
      } catch (e) { if (!(e instanceof this.WatchError)) throw e; }
    }
    throw new Error('store update conflict: ' + k);
  }
  /** update() that also creates the key: fn receives null when it does not exist yet. */
  upsert(k, ttlSec, fn) { return this.update(k, ttlSec, fn, true); }
  async close() { await this.ready.catch(() => {}); await this.pool.close().catch(() => {}); }
}

const create = url => url ? new RedisStore(url) : new MemoryStore();
module.exports = { create, MemoryStore, RedisStore };
