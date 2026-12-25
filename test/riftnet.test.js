const test = require('node:test'), assert = require('node:assert'), WebSocket = require('ws');
const W = require('../shared/riftworld'), R = require('../shared/riftsim'), NET = require('../shared/riftnet'), F = require('../shared/fair');
const { Rooms } = require('../server/match'), { MemoryStore } = require('../server/store'), { createApp } = require('../server/app'), { load } = require('../server/config');
const world = W.build(), ids = Object.keys(R.CARS), quiet = { info() {}, warn() {}, error() {} };

/** n real players in a match of 100, every message through JSON, `lag` pictures late. */
function table(n, squad = 1) {
  const cars = () => Array.from({ length: 100 }, (_, i) => ({ id: i, name: 'D' + i, car: ids[i % ids.length], team: Math.floor(i / squad), human: i < n })), P = []; let line = [], now = 0, leader = 0, most = 0;
  for (let i = 0; i < n; i++) { const sim = R.create({ seed: 7, route: 0, squad, cars: cars(), world: { ...world } }); const p = { i, sim, me: sim.by.get(i), news: [], here: true }; p.net = NET.join(sim, { me: i, host: i === 0, send: (d) => { const s = JSON.stringify(d); most = Math.max(most, s.length); line.push([now + 3, i, s]); } }); P.push(p); }
  const T = { P, get leader() { return leader; }, get most() { return most; }, lead(i) { leader = i; for (const p of P) if (p.here) { if (p.i === i) p.net.lead(); else p.net.follow(); } },
    run(sec, each) { for (let k = 0; k < sec * 30; k++) { now++; const due = line.filter((m) => m[0] <= now); line = line.filter((m) => m[0] > now); for (const [, from, s] of due) for (const p of P) if (p.here && p.i !== from && (from === leader || p.i === leader)) p.net.hear(from, JSON.parse(s), from === leader); for (const p of P) if (p.here) { if (each) each(p, 1 / 30); p.sim.tick(1 / 30); p.news.push(...p.sim.drain()); } } } };
  return T;
}
const cruise = (p, dt) => { const c = p.me; if (c.state !== 'live') return; const v = 22, h = c.h + .15 * dt; p.sim.move(c.id, c.x + Math.sin(h) * v * dt, W.floor(world, c.x, c.z, c.y + 1).y, c.z + Math.cos(h) * v * dt, h, v, false); };

test('everybody sees the same match: cars, zone, crates and who is out', () => {
  const T = table(3); T.run(6); assert.ok(T.P[1].sim.truck.open, 'the doors open on every phone'); for (const p of T.P) assert.ok(p.sim.deploy(p.i)); T.run(1); for (const p of T.P) for (const q of T.P) assert.strictEqual(p.sim.by.get(q.i).state, 'live');
  T.run(70, cruise); const A = T.P[0].sim; for (const p of T.P.slice(1)) {
    const S = p.sim; assert.ok(Math.abs(S.t - A.t) < .5); assert.strictEqual(S.zone.i, A.zone.i); assert.ok(Math.abs(S.zone.nx - A.zone.nx) < .2); let far = 0; for (const c of A.cars) { const o = S.by.get(c.id); assert.strictEqual(o.state, c.state, `car ${c.id}`); if (c.state === 'live' && Math.hypot(o.x - c.x, o.z - c.z) > 12) far++; } assert.ok(far <= 2, `${far} cars far from where they are`);
    const op = (m) => m.crates.filter((b) => b.open).length; assert.ok(Math.abs(op(S) - op(A)) <= 3); assert.ok(A.cars.every((c) => c.state !== 'out' || S.by.get(c.id).place === c.place));
  }
  assert.ok(T.most < 9000, `the biggest message: ${T.most}`);
});
test('a shot, an ability and a repair of somebody who does not lead count, and only for themselves', () => {
  const T = table(3); T.run(6); for (const p of T.P) p.sim.deploy(p.i); T.run(20, cruise); const L = T.P[0].sim, b = T.P[1], x = L.by.get(1), y = L.by.get(2); for (const c of [x, y]) { c.hp = c.max; c.armour = 0; } const at = L.by.get(1); b.sim.hit(1, 2, 10, 'gun');
  L.by.get(2).x = at.x + 20; L.by.get(2).z = at.z; T.run(.5); assert.ok(y.hp < y.max, 'the leader took it off'); assert.ok(T.P[2].news.some((e) => e.t === 'hurt' && e.id === 2 && e.by === 1), 'the one who was hit hears it'); assert.ok(b.news.some((e) => e.t === 'hurt' && e.by === 1));
  T.P[0].net.hear(1, { a: [['hurt', 50, 'crash'], ['constructor'], ['hit', 2, 1e9], ['spend', -9]] }); assert.ok(x.hp < x.max); assert.ok(x.ammo <= 240); x.hp = 30; x.kits = 1; T.run(1.5); assert.ok(b.sim.kit(1)); T.run(3.6); assert.ok(x.hp > 60, `repaired: ${x.hp}`); assert.strictEqual(b.me.kitT, 0); assert.ok(b.sim.spend(1, 3)); assert.strictEqual(b.sim.hurt(2, 50, null, 'crash') > 0, false, 'nobody hurts anybody else from here');
});
test('who does not lead changes the weapon at once, and the leader and the others see it', () => {
  const T = table(3); T.run(6); for (const p of T.P) p.sim.deploy(p.i); T.run(3, cruise); const c = T.P[0].sim.by.get(1), b = T.P[1]; c.weapon = 'cutter'; c.spare = 'hammer'; T.run(2, cruise); assert.deepStrictEqual([b.me.weapon, b.me.spare], ['cutter', 'hammer']);
  assert.ok(b.sim.swap(1)); assert.strictEqual(b.me.weapon, 'hammer', 'no waiting'); T.run(2, (p, dt) => { cruise(p, dt); if (p.i === 1) assert.strictEqual(p.me.weapon, 'hammer', 'and no flicker'); }); for (const p of T.P) assert.deepStrictEqual([p.sim.by.get(1).weapon, p.sim.by.get(1).spare], ['hammer', 'cutter']);
});
test('who does not lead brings cards, upgrades a weapon, and everybody agrees on it', () => {
  const T = table(3); T.run(6); for (const p of T.P) p.sim.deploy(p.i); T.run(1, cruise); const b = T.P[1], L = T.P[0].sim.by.get(1); assert.ok(b.sim.bring(1, 2)); T.run(2, cruise); assert.strictEqual(L.cards, b.me.cards); assert.ok(b.me.cards >= 2);
  L.cards = 3; L.coins = 77; T.run(2, cruise); const w = b.me.weapon; b.sim.upgrade(1, w); b.sim.upgrade(2, w); T.run(2, cruise); assert.ok(b.news.some((e) => e.t === 'upgrade' && e.w === w && e.n === 1)); for (const p of T.P) assert.strictEqual(p.sim.by.get(1).lv[w], 1); assert.ok(b.me.coins >= 77); assert.strictEqual(b.me.cards, L.cards);
});
test('the lead changes hands and the match goes on; a player who is gone is out, one who only went quiet rolls on', () => {
  const T = table(3); T.run(6); for (const p of T.P) p.sim.deploy(p.i); T.run(30, cruise); const t = T.P[1].sim.t, alive = T.P[1].sim.left(); T.P[0].here = false; T.P[1].net.gone(0); T.P[2].net.gone(0); T.lead(1); T.run(12, cruise);
  const A = T.P[1].sim, B = T.P[2].sim; assert.ok(A.t > t + 11); assert.strictEqual(A.by.get(0).state, 'out'); assert.strictEqual(B.by.get(0).state, 'out'); assert.ok(alive - A.left() < 12, 'nobody falls over because the lead changed'); assert.ok(A.cars.filter((c) => c.state === 'live' && !c.human && Math.abs(c.v) > 3).length > 8, 'the rivals drive on');
  const c = A.by.get(2), v = c.v; assert.ok(v > 5); T.run(5, (p, dt) => { if (p.i !== 2) cruise(p, dt); else p.me.moved = p.sim.t; }); T.P[2].here = false; T.run(14, cruise); assert.ok(c.state === 'out' || Math.abs(c.v) < v, 'rolling out');
  const n = A.left(); T.P[1].net.alone(); T.run(300, cruise); assert.ok(A.over || A.left() < n, 'and with no line at all it still ends');
});
test('the lobby leaves after 30 to 60 seconds, sooner the more real players are in it', () => {
  const s = 1000; assert.strictEqual(F.leaves(1, 0, 0), 60 * s); assert.strictEqual(F.leaves(4, 0, 20 * s), 60 * s); assert.strictEqual(F.leaves(6, 0, 20 * s), 45 * s); assert.strictEqual(F.leaves(12, 0, 20 * s), 30 * s); assert.strictEqual(F.leaves(12, 0, 40 * s), 44 * s, 'more keep coming'); assert.strictEqual(F.leaves(25, 0, 58 * s), 60 * s, 'never longer than a minute'); assert.strictEqual(F.leaves(100, 0, 10 * s), 13 * s, 'full');
  for (let n = 1; n <= 100; n++) for (let l = 0; l <= 60; l += 5) { const t = F.leaves(n, 0, l * s); assert.ok(t <= 60 * s && (n >= 100 || t >= 30 * s)); }
});
test('strangers of any level fill one lobby up to 100; the next one gets a new lobby; alone it leaves after a minute', async () => {
  let t = 1e6, id = 0; const M = new Rooms({ store: new MemoryStore(), now: () => t }), who = (mode = 'riftfall') => ({ id: 'p' + ++id, key: 'k', sid: 's' + id, inst: 'i', name: 'P' + id, car: 'vanta', fair: { at: 1 + id * 3 % 60, lvl: 1, modes: [mode] } }), L = [];
  for (let i = 0; i < 101; i++) { const p = who(), r = await M.find(p, { v: 2 }, null); L.push(r.code); t += 90; } assert.strictEqual(new Set(L.slice(0, 100)).size, 1); assert.notStrictEqual(L[100], L[0]);
  const s = await M.find(who('riftsquad'), { v: 2 }, null), v = await M.find(who('versus'), { v: 2 }, null); assert.ok(!L.includes(s.code) && !L.includes(v.code)); assert.strictEqual((await M.go(s.code)).out.on, undefined, 'too early'); t += 60000; const g = await M.go(s.code); assert.ok(g.out.on, 'one real player and 99 rivals'); assert.strictEqual(g.room.race.seats.length, 1); assert.ok(g.room.race.seed >= 0);
  assert.strictEqual((await M.create(who(), { mode: 'riftfall', map: 0, v: 2 })).mode, 'versus', 'not to be had with a code');
});
test('over the wire: the leader is heard by all, the others only by the leader, and a silent leader is replaced', async () => {
  const app = createApp({ cfg: load({ SESSION_SECRET: 'x' }), store: new MemoryStore(), log: quiet }); await new Promise((ok) => app.server.listen(0, ok)); Object.assign(app.matches.rooms, { startDelayMs: 0, leaves: (() => { const at = Date.now() + 1900; return () => at; })() });
  const url = `ws://127.0.0.1:${app.server.address().port}/race`, mk = () => { const ws = new WebSocket(url), all = []; ws.on('message', (d) => all.push(JSON.parse(d))); return { ws, all, send: (m) => ws.send(JSON.stringify(m)), open: new Promise((ok) => ws.on('open', ok)), async next(f) { for (let k = 0; k < 300; k++) { const m = all.find(f); if (m) return m; await new Promise((ok) => setTimeout(ok, 15)); } throw new Error('nothing came'); } }; };
  const L = [mk(), mk(), mk(), mk(), mk()]; for (const [i, a] of L.entries()) { await a.open; a.send({ t: 'hello', name: 'P' + i, car: 'razor' }); a.send({ t: 'find', modes: ['riftsquad'], v: 2, me: { lvl: 1 + i * 9 } }); await a.next((m) => m.t === 'room' && m.room.players.length === i + 1); }
  await new Promise((ok) => setTimeout(ok, Math.max(0, L[4].all.filter((m) => m.t === 'room').pop().room.quick.go - Date.now()) + 60)); for (const a of L) a.send({ t: 'go' }); const st = await Promise.all(L.map((a) => a.next((m) => m.t === 'start'))); assert.deepStrictEqual(st[4].seats, st[0].seats); assert.strictEqual(st[0].seats.length, 5); assert.strictEqual(st[2].seed, st[0].seed); assert.strictEqual(st[0].cars[1][0], 'P1'); assert.strictEqual(st[0].room.host, st[0].seats[0]);
  L[0].send({ t: 'r', d: { p: 1 } }); for (const a of L.slice(1)) assert.ok((await a.next((m) => m.t === 'r')).lead); L[2].send({ t: 'r', d: { a: 5 } }); assert.strictEqual((await L[0].next((m) => m.t === 'r')).d.a, 5); L[1].send({ t: 'q', d: { ping: 1 } }); await L[3].next((m) => m.t === 'q'); L[3].send({ t: 'ping', c: 1 }); await L[3].next((m) => m.t === 'pong'); assert.ok(!L[1].all.some((m) => m.t === 'r' && m.d.a)); assert.ok(!L[4].all.some((m) => m.t === 'q'), 'another squad hears nothing');
  L[1].send({ t: 'quiet' }); await new Promise((ok) => setTimeout(ok, 100)); assert.ok(!L[1].all.some((m) => m.t === 'room' && m.room.host === st[0].seats[1]), 'the leader spoke just now'); await new Promise((ok) => setTimeout(ok, 2600)); L[2].send({ t: 'quiet' }); await L[4].next((m) => m.t === 'room' && m.room.host === st[0].seats[2]);
  L[2].send({ t: 'pass' }); await L[4].next((m) => m.t === 'room' && m.room.host === st[0].seats[0] && m.room.round); L[0].ws.terminate(); await L[4].next((m) => m.t === 'room' && m.room.host === st[0].seats[1]); for (const a of L) a.ws.terminate(); app.server.close();
});
test('a squad: a mate who does not lead is brought back at a Recall Station and sees it at once', () => {
  const T = table(3, 4); T.run(6); for (const p of T.P) p.sim.deploy(p.i); T.run(3); const L = T.P[0].sim, q0 = L.recalls[2]; for (let k = 0; k < 2; k++) { L.hurt(2, 900, 9, 'gun'); L.hurt(2, 900, 9, 'gun'); } T.run(1); for (const p of T.P) assert.strictEqual(p.sim.by.get(2).state, 'out');
  const stay = (p) => { if (p.i === 2) return; Object.assign(p.me, { hp: 95 }); if (p.i === 1) { Object.assign(p.me, { x: q0.x, y: q0.y, z: q0.z, v: 0, air: false }); L.by.get(1).aim = null; } }; Object.assign(L.by.get(1), { x: q0.x, y: q0.y, z: q0.z, v: 0, air: false, aim: null }); T.run(3, stay); assert.ok(T.P[2].sim.recalls[2].t > 1, 'the count shows on the phone of the one who waits'); T.run(9, stay);
  for (const p of T.P) { const c = p.sim.by.get(2); assert.strictEqual(c.state, 'live', `phone ${p.i}`); } assert.ok(T.P[2].news.some((e) => e.t === 'recall' && e.at[0][0] === 2)); assert.strictEqual(T.P[1].sim.by.get(1).revives, 1); assert.ok(T.P[2].sim.order(2, 'go', 100, 100)); T.run(.6); assert.ok(T.P[1].news.some((e) => e.t === 'ping' && e.id === 2)); assert.strictEqual(L.orders[0].id, 2);
});
test('who shoots hears how it went: on armour, the last of the armour, and a car that is down already', () => {
  const T = table(8, 4); T.run(6); for (const p of T.P) p.sim.deploy(p.i); T.run(8); const L = T.P[0].sim, b = T.P[1], x = L.by.get(5); Object.assign(x, { hp: x.max, armour: 6, x: L.by.get(1).x + 15, z: L.by.get(1).z, on: 0 }); b.news.length = 0;
  L.hurt(5, 4, 1, 'gun'); L.hurt(5, 5, 1, 'gun'); L.hurt(5, 900, 1, 'gun'); assert.strictEqual(x.state, 'down'); const bleed = x.bleed; L.hurt(5, 5, 1, 'gun'); assert.ok(Math.abs(bleed - x.bleed - 2) < .01); T.run(.5);
  const N = b.news.filter((e) => e.t === 'hurt' && e.id === 5 && e.by === 1); assert.deepStrictEqual(N.map((e) => [!!e.armour, !!e.broke, !!e.down]), [[true, false, false], [false, true, false], [false, false, false], [false, false, true]]);
});
test('the server finds Redis under the name Vercel gave it', () => {
  const at = (env) => load(env).redisUrl, u = 'rediss://x:y@h:1'; assert.strictEqual(at({ REDIS_URL: u }), u); assert.strictEqual(at({ KV_URL: u }), u); assert.strictEqual(at({ Rift3_REDIS_URL: u }), u); assert.strictEqual(at({ STORAGE_KV_URL: u }), u);
  assert.strictEqual(at({ STORAGE_KV_REST_API_URL: 'https://h', OLD_REDIS_URL: 'https://h' }), ''); assert.strictEqual(at({}), '');
});
