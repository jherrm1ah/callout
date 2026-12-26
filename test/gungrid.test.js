// Gun Race 20 on the server: one grid for twenty, rivals in the empty places, positions in bundles, hits only to whom they concern.
const test = require('node:test'), assert = require('node:assert'), WebSocket = require('ws');
const { Rooms } = require('../server/match'), FAIR = require('../shared/fair'), { MemoryStore } = require('../server/store'), { createApp } = require('../server/app'), { load } = require('../server/config');
const quiet = { info() {}, warn() {}, error() {} };

function world() {
  const W = { t: 1e6 }, R = W.R = new Rooms({ store: new MemoryStore(), now: () => W.t }); let id = 0;
  W.who = (at = 10, mode = 'gungrid') => ({ id: 'p' + ++id, key: 'k', sid: 's' + id, inst: 'i', name: 'P' + id, car: 'razor', fair: { at, lvl: at, modes: [mode] }, code: null });
  W.look = async (p) => { const room = p.code ? await R.get(p.code) : null, got = await R.find(p, { v: 601 }, room); if (got && got.code !== p.code) { if (p.code) await R.leave(p.code, p.id, p.sid); p.code = got.code; } return R.get(p.code); };
  return W;
}

test('twenty players of any level share one grid, and the next one gets another', async () => {
  const w = world(), L = Array.from({ length: 21 }, (_, i) => w.who(1 + i * 3)); let r; for (const p of L.slice(0, 20)) r = await w.look(p);
  assert.equal(new Set(L.slice(0, 20).map((p) => p.code)).size, 1); assert.equal(r.players.length, 20); assert.equal(r.quick.go, w.t + 3000, 'full: off in three seconds');
  await w.look(L[20]); assert.notEqual(L[20].code, L[0].code); const a = w.who(10, 'versus'), b = w.who(10, 'riftfall'); await w.look(a); await w.look(b); assert.equal((await w.R.get(a.code)).players.length, 1); assert.equal((await w.R.get(b.code)).mode, 'riftfall');
});
test('nobody waits longer than half a minute, not even alone', async () => {
  const w = world(), p = w.who(); await w.look(p); w.t += 25000; assert.equal((await w.R.go(p.code)).out.on, undefined); w.t += 5000; const c = await w.R.go(p.code); assert.equal(c.out.on, true);
  assert.deepEqual(c.room.race.seats, [p.id]); assert.deepEqual(c.room.race.cars, [['P1', 'razor']]); assert.equal(c.room.race.at, w.t + w.R.startDelayMs + w.R.gridMs, 'time to build the track');
  const late = w.who(); await w.look(late); assert.notEqual(late.code, p.code);
  assert.equal(FAIR.lines(12, 0, 5000), 20000); assert.equal(FAIR.lines(12, 0, 28000), 30000); assert.equal(FAIR.lines(3, 0, 1000), 30000);
});
test('the rivals go to somebody who is still on the road', async () => {
  const w = world(), [a, b, c] = [w.who(), w.who(), w.who()]; for (const p of [a, b, c]) await w.look(p); w.t += 30000; await w.R.go(a.code); assert.equal((await w.R.get(a.code)).host, a.id);
  await w.R.finish(a.code, b.id, 90); await w.R.handOver(a.code, a.id); assert.equal((await w.R.get(a.code)).host, c.id);
  await w.R.leave(a.code, c.id, c.sid); await w.R.finish(a.code, a.id, 100); const r = await w.R.get(a.code); assert.equal(r.race.over, true);
});
test('over the wire: positions come together, a hit goes to one phone, a hit on a rival to the host', async () => {
  const app = createApp({ cfg: load({ SESSION_SECRET: 'x' }), store: new MemoryStore(), log: quiet }); await new Promise((ok) => app.server.listen(0, ok)); Object.assign(app.matches.rooms, { gridMs: 0, startDelayMs: 30 }); const lines = FAIR.lines; FAIR.lines = (n, since) => n < 3 ? since + 30000 : Date.now() + 300;
  const url = `ws://127.0.0.1:${app.server.address().port}/race`, mk = () => { const ws = new WebSocket(url), all = [], wait = []; ws.on('message', (d) => { const m = JSON.parse(d); all.push(m); for (const q of wait.slice()) if (q.f(m)) { wait.splice(wait.indexOf(q), 1); q.ok(m); } }); return { ws, all, send: (m) => ws.send(JSON.stringify(m)), open: () => new Promise((ok) => ws.on('open', ok)), next: (f) => { const had = all.find(f); return had ? Promise.resolve(had) : new Promise((ok, no) => { wait.push({ f, ok }); setTimeout(() => no(new Error('timeout ' + f)), 3000); }); } }; };
  const L = [mk(), mk(), mk()]; try {
    await Promise.all(L.map((p) => p.open())); for (const [i, p] of L.entries()) { p.send({ t: 'hello', name: 'P' + i, car: 'razor' }); p.id = (await p.next((m) => m.t === 'hello')).id; p.send({ t: 'find', modes: ['gungrid'], v: 601 }); await p.next((m) => m.t === 'room' && m.room.players.length === i + 1); }
    L[1].send({ t: 'go' }); const s = await L[2].next((m) => m.t === 'start'); assert.deepEqual(s.seats, L.map((p) => p.id)); assert.equal(s.room.host, L[0].id);
    L[0].send({ t: 's', d: [1, 2, 3], ai: [[4, 5, 6]] }); L[1].send({ t: 's', d: [7, 8, 9], ai: [[0]] }); L[2].send({ t: 's', d: ['x'] }); const cars = () => Object.fromEntries(L[2].all.filter((m) => m.t === 'S').flatMap((m) => m.l)); await L[2].next(() => Object.keys(cars()).length === 2); assert.deepEqual(cars(), { [L[0].id]: [1, 2, 3], [L[1].id]: [7, 8, 9] }); assert.deepEqual(L[2].all.filter((m) => m.ai).map((m) => m.ai), [[[4, 5, 6]]], 'only the host speaks for the rivals');
    L[2].send({ t: 'e', d: { k: 'gh', to: L[1].id, l: [['', 3]] } }); L[2].send({ t: 'e', d: { k: 'gh', to: 'b4', l: [['', 2]] } }); await L[1].next((m) => m.t === 'e' && m.d.l[0][1] === 3); await L[0].next((m) => m.t === 'e' && m.d.to === 'b4');
    for (const to of [{ toString: 1, valueOf: 1 }, {}, [], 7, true]) L[2].send({ t: 'e', d: { k: 'gh', to } }); L[2].send({ t: 'ping', c: 5 }); await L[2].next((m) => m.t === 'pong' && m.c === 5);      // nonsense is dropped, and the server lives
    assert.equal(L[0].all.filter((m) => m.t === 'e').length, 1); assert.equal(L[1].all.filter((m) => m.t === 'e').length, 1);
  } finally { FAIR.lines = lines; for (const p of L) p.ws.close(); app.server.close(); }
});
