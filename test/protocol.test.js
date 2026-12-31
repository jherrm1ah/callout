const test = require('node:test'), assert = require('node:assert');
const W = require('../shared/riftworld'); require('../shared/harrow'); const R = require('../shared/riftsim'), P = require('../shared/protocol');
const first = W.build(); W.use('harrow'); const world = W.build();
const make = (seed, squad = 1, human = 1) => { const Z = P.size(squad), cars = []; for (let i = 0; i < squad; i++) cars.push({ id: i, name: 'S' + i, car: 'vanta', team: 0, human: i < human }); for (let i = 0; i < Z.posts + Z.wave; i++) cars.push({ id: squad + i, name: 'G' + i, car: 'razor', team: 1 }); return R.create({ seed, squad, route: seed % 4, cars, world, raid: true }); };
const run = (M, s) => { const L = []; for (let t = 0; t < s && !M.over; t += .05) { M.tick(.05); L.push(...M.drain()); } return L; };
const still = (M) => { for (const c of M.cars) if (c.sentry && c.state === 'live') c.state = 'wait'; };
const put = (c, q) => { c.x = q.x; c.z = q.z; c.y = q.y == null ? world.height(q.x, q.z) : q.y; c.v = 0; c.air = false; c.moved = null; };

test('the two islands stay apart: asking for one never changes the other', () => {
  assert.strictEqual(W.id, 'harrow'); assert.ok(W.FLOORS.depot && !W.FLOORS.city); W.use('island'); assert.strictEqual(W.world, first); assert.ok(W.FLOORS.city && !W.FLOORS.depot); assert.strictEqual(W.CITY, 384); assert.strictEqual(W.use('harrow'), 'harrow'); assert.strictEqual(W.world, world); assert.notStrictEqual(world, first);
});
test('every place and every way out can be reached by road', () => {
  assert.strictEqual(world.exits.length, 4); for (const p of [...world.places, ...world.exits]) { assert.ok(world.height(p.x, p.z) > 3, p.id || p.i); assert.ok(W.path(world, -20, -40, p.x, p.z), 'way to ' + (p.id || p.i)); }
  for (const c of world.crates) assert.ok(world.height(c.x, c.z) > 1.5); for (const r of world.roads) for (let i = 1; i < r.p.length; i++) assert.ok(Math.abs(r.p[i].y - r.p[i - 1].y) < 4.2, r.id);
});
test('three different tasks at three different places, the same for the same number', () => {
  for (let s = 1; s < 9; s++) { const T = make(s, 4).raid.tasks; assert.strictEqual(new Set(T.map((t) => t.k)).size, 3); assert.strictEqual(new Set(T.map((t) => t.p)).size, 3); assert.deepStrictEqual(T, make(s, 4).raid.tasks); for (const t of T) for (const q of t.spots) assert.ok(W.path(world, -20, -40, q.x, q.z)); }
});
test('no task lies inside a hangar, where only one end is open', () => {
  const H = world.buildings.filter((b) => b.kind === 'hangar'); assert.ok(H.length); for (let s = 1; s < 60; s++) for (const t of make(s, 4).raid.tasks) for (const q of t.spots) for (const b of H) assert.ok(Math.abs(q.x - b.x) > b.a || Math.abs(q.z - b.z) > b.b, s + ' ' + t.k);
});
test('the sentries wait at their posts, there is no zone and no hundred cars', () => {
  const M = make(3, 4), G = M.cars.filter((c) => c.sentry); assert.strictEqual(G.length, 24); assert.strictEqual(G.filter((c) => c.state === 'live').length, 18); run(M, 20); assert.strictEqual(M.zone.i, -1); assert.strictEqual(M.over, false); assert.ok(M.cars.slice(0, 4).every((c) => c.state === 'truck'));
});
test('the squad jumps right after the person', () => { const M = make(5, 4); run(M, 12); assert.ok(M.truck.open); assert.ok(M.cars[1].state === 'truck'); assert.ok(M.deploy(0)); run(M, 3.2); assert.ok(M.cars.slice(0, 4).every((c) => c.state === 'live')); });
test('tasks done, then the way out: fifteen seconds in the circle and the raid is won', () => {
  const M = make(4), me = M.cars[0]; run(M, 8); M.deploy(0); still(M); const seen = []; me.hp = me.max;
  for (const t of M.raid.tasks) { if (t.done) continue; for (const q of t.spots) { put(me, q); for (let i = 0; i < 30 && !q.done && !t.done; i++) { put(me, q); still(M); seen.push(...run(M, 1)); } } }
  assert.ok(M.raid.tasks.every((t) => t.done), JSON.stringify(M.raid.tasks.map((t) => [t.k, t.have]))); assert.strictEqual(M.raid.phase, 'exit'); assert.ok(seen.some((e) => e.t === 'raid' && e.k === 'exit')); assert.ok(M.cars.some((c) => c.post && c.post.p === 'exit'));
  const e = M.raid.exit; still(M); put(me, e); run(M, 10); assert.strictEqual(M.over, false); put(me, { x: e.x + 40, z: e.z }); run(M, 2); assert.ok(M.raid.hold < 10); put(me, e); still(M); const L = run(M, 20); assert.strictEqual(M.over, true); assert.strictEqual(M.raid.won, true); assert.strictEqual(M.winner, 0); assert.ok(L.some((q) => q.t === 'end'));
});
test('alone one comes back twice, then the raid is lost', () => {
  const M = make(6), me = M.cars[0]; run(M, 8); M.deploy(0); for (let k = 0; k < 2; k++) { still(M); run(M, 7); me.guard = 0; M.hurt(0, 999, null, 'crash'); assert.strictEqual(M.over, false); assert.ok(me.ret > 0); run(M, 16); assert.strictEqual(me.state, 'live'); } still(M); run(M, 8); me.guard = 0; M.hurt(0, 999, null, 'crash'); assert.strictEqual(M.over, true); assert.strictEqual(M.raid.won, false); assert.strictEqual(M.raid.why, 'lost');
});
test('after fifteen minutes it is over', () => { const M = make(7); run(M, 8); M.deploy(0); still(M); M.t = P.LIMIT - 1; run(M, 3); assert.strictEqual(M.raid.why, 'time'); assert.strictEqual(M.raid.won, false); });
test('a won raid pays more than a lost one', () => { const a = P.reward({ won: true, tasks: 3, kos: 5, squad: 4 }).coins, b = P.reward({ won: false, tasks: 1, kos: 5, squad: 4 }).coins; assert.ok(a > b && b > 0); });
test('Riftfall itself knows nothing of it', () => { W.use('island'); const M = R.create({ seed: 2, squad: 1, route: 0, cars: Array.from({ length: 20 }, (_, i) => ({ id: i, name: 'c' + i, car: 'vanta' })), world: first }); assert.strictEqual(M.raid, undefined); for (let t = 0; t < 30; t += .05) M.tick(.05); assert.ok(M.zone.i >= 0); W.use('harrow'); });
