const test = require('node:test'), assert = require('node:assert'), WebSocket = require('ws');
const { Rooms, QUICK } = require('../server/match'), { MemoryStore } = require('../server/store'), { createApp } = require('../server/app'), { load } = require('../server/config');
const quiet = { info() {}, warn() {}, error() {} };

/** A small world with its own clock: people who look for a match every three seconds, as the game does. */
function world() {
  const W = { t: 1e6 }, R = W.R = new Rooms({ store: new MemoryStore(), now: () => W.t }); let id = 0;
  W.who = (at, ...modes) => ({ id: 'p' + ++id, key: 'k', sid: 's' + id, inst: 'i', name: 'P' + id, car: 'concept', fair: { at, lvl: Math.round(at), modes: modes.length ? modes : ['versus'] }, code: null });
  W.look = async (p) => { const room = p.code ? await R.get(p.code) : null, got = await R.find(p, { map: 1, arena: 4, v: 2 }, room); if (got && got.code !== p.code) { if (p.code) await R.leave(p.code, p.id, p.sid); p.code = got.code; } return R.get(p.code); };
  W.wait = async (sec, ...L) => { for (let k = 0; k < sec; k += 3) { W.t += 3000; for (const p of L) await W.look(p); } };
  return W;
}

test('two players of the same strength meet at once, and the race counts down by itself', async () => {
  const w = world(), a = w.who(10), b = w.who(12); await w.look(a); w.t += 1000; const r = await w.look(b);
  assert.equal(a.code, b.code); assert.equal(r.players.length, 2); assert.equal(r.quick.go, w.t + 10000); assert.equal((await w.R.go(a.code)).out.on, undefined, 'too early');
  w.t += 10000; assert.equal((await w.R.go(b.code)).out.on, true); assert.equal((await w.R.go(a.code)).out.on, undefined, 'only once');
  const c = w.who(11); await w.look(c); assert.notEqual(c.code, a.code, 'nobody gets into a race that is on');
});
test('players far apart wait first, and only meet when nobody closer comes', async () => {
  const w = world(), a = w.who(5), b = w.who(40); await w.look(a); w.t += 1000; await w.look(b); assert.notEqual(a.code, b.code);
  await w.wait(15, a, b); assert.notEqual(a.code, b.code, 'still looking'); const c = w.who(8); await w.look(c); assert.equal(c.code, a.code, 'the closer one gets the place');
  const d = world(), x = d.who(5), y = d.who(40); await d.look(x); await d.look(y); await d.wait(33, x, y); assert.equal(x.code, y.code, 'better than nobody');
});
test('two people who look at the same moment do not pass each other', async () => {
  for (let k = 0; k < 20; k++) { const w = world(), L = [w.who(10), w.who(10), w.who(11), w.who(9)]; await Promise.all(L.map(w.look)); await w.wait(9, ...L); for (const p of L) assert.ok(L.some((q) => q !== p && q.code === p.code), 'somebody is left alone, round ' + k); }
});
test('modes and track versions stay apart, a fifth player gets a match of their own', async () => {
  const w = world(), L = [1, 2, 3, 4, 5].map(() => w.who(10)); for (const p of L) await w.look(p); assert.equal(new Set(L.slice(0, 4).map((p) => p.code)).size, 1); assert.notEqual(L[4].code, L[0].code);
  const g = w.who(10, 'gunrace'); await w.look(g); assert.ok(!L.some((p) => p.code === g.code)); const old = w.who(10); const r = await w.R.find(old, { v: 1 }, null); assert.notEqual(r.code, L[4].code); assert.deepEqual(QUICK, ['versus', 'gunrace', 'battle']);
});
test('somebody who gave up is not waited for, and the countdown stops when everybody else leaves', async () => {
  const w = world(), a = w.who(10); await w.look(a); w.t += 20000; const b = w.who(10); await w.look(b); assert.notEqual(a.code, b.code, 'a stopped asking long ago');
  const c = w.who(10); let r = await w.look(c); assert.equal(c.code, b.code); assert.ok(r.quick.go); await w.R.leave(b.code, c.id, c.sid); r = await w.R.get(b.code); assert.equal(r.quick.go, 0);
  const d = w.who(10); await w.wait(3, b); r = await w.look(d); assert.equal(r.players.length, 2); await w.R.away(b.code, [[d.id, d.sid]]); w.t += 11000; const g = await w.R.go(b.code); assert.equal(g.out.on, undefined); assert.deepEqual(g.out.left, [d.id]);
});
test('whoever would play several modes gets the one that fills first, on a map of that mode', async () => {
  const w = world(), a = w.who(10, 'versus', 'battle'), b = w.who(10, 'gunrace', 'battle'), c = w.who(10, 'versus'), d = w.who(10, 'battle'); await w.look(a); let r = await w.look(b); assert.equal(a.code, b.code); assert.equal(r.mode, 'battle'); assert.equal(r.map, 4);
  await w.look(c); assert.notEqual(c.code, a.code, 'it is a battle now'); await w.look(d); assert.equal(d.code, a.code);
  await w.R.leave(a.code, a.id, a.sid); await w.R.leave(a.code, d.id, d.sid); r = await w.R.get(b.code); assert.deepEqual(r.quick.modes, ['gunrace', 'battle'], 'alone again: open for both'); const e = w.who(10, 'gunrace'); await w.wait(3, b); r = await w.look(e); assert.equal(r.mode, 'gunrace'); assert.equal(r.map, 1);
});
test('over the wire: find, meet, start, and look again after the race', async () => {
  const app = createApp({ cfg: load({ SESSION_SECRET: 'x' }), store: new MemoryStore(), log: quiet }); await new Promise((ok) => app.server.listen(0, ok));
  app.matches && Object.assign(app.matches.rooms, { fillMs: 300, startDelayMs: 50 });
  const url = `ws://127.0.0.1:${app.server.address().port}/race`, mk = () => { const ws = new WebSocket(url), box = [], wait = []; ws.on('message', (d) => { const m = JSON.parse(d), i = wait.findIndex((q) => q.f(m)); if (i >= 0) wait.splice(i, 1)[0].ok(m); else box.push(m); });
    return { ws, send: (m) => ws.send(JSON.stringify(m)), open: () => new Promise((ok) => ws.on('open', ok)), next: (f) => { const i = box.findIndex(f); if (i >= 0) return Promise.resolve(box.splice(i, 1)[0]); return new Promise((ok, no) => { wait.push({ f, ok }); setTimeout(() => no(new Error('timeout ' + f)), 3000); }); } }; };
  const a = mk(), b = mk(); await Promise.all([a.open(), b.open()]); const me = { lvl: 10, up: { engine: 3 }, car: 'vanta' };
  a.send({ t: 'hello', name: 'A' }); b.send({ t: 'hello', name: 'B' }); a.send({ t: 'find', modes: ['versus'], map: 3, v: 2, me });
  const one = (await a.next((m) => m.t === 'room')).room; assert.equal(one.players.length, 1); assert.equal(one.quick.go, 0); assert.equal(one.players[0].lv, 10); assert.equal(one.map, 3);
  b.send({ t: 'find', modes: ['versus'], map: 5, v: 2, me }); const two = (await b.next((m) => m.t === 'room')).room; assert.equal(two.code, one.code); assert.ok(two.quick.go > 0); await a.next((m) => m.t === 'room' && m.room.players.length === 2);
  b.send({ t: 'set', map: 6 }); a.send({ t: 'set', map: 6 }); a.send({ t: 'start' }); assert.match((await a.next((m) => m.t === 'error')).error, /host/);
  await new Promise((ok) => setTimeout(ok, Math.max(0, two.quick.go - Date.now()) + 20)); a.send({ t: 'go' }); b.send({ t: 'go' }); const s = await a.next((m) => m.t === 'start'); await b.next((m) => m.t === 'start'); assert.equal(s.room.map, 3);
  a.send({ t: 'find', modes: ['versus'], map: 1, v: 2, me });                       // a late search must not pull anybody out of the race
  a.send({ t: 'fin', time: 60, place: 1 }); b.send({ t: 'fin', time: 61, place: 2 }); assert.equal((await b.next((m) => m.t === 'result')).result.order.length, 2);
  b.send({ t: 'find', modes: ['versus'], map: 2, v: 2, me }); const again = (await b.next((m) => m.t === 'room' && m.room && m.room.code !== one.code)).room; assert.equal(again.players.length, 1);
  a.ws.close(); b.ws.close(); app.server.close();
});
