const test = require('node:test'), assert = require('node:assert'); const WADE = require('../shared/wade'), W = require('../shared/riftworld'); require('../shared/harrow'); const SM = require('../shared/riftsim'), P = require('../shared/protocol');
W.use('harrow'); const w = W.build(), L = w.landing;
const make = (drop, seed = 3, human = 1, squad = 4) => { const Z = P.size(squad), cars = []; for (let i = 0; i < squad; i++) cars.push({ id: i, name: 'S' + i, car: 'vanta', team: 0, human: i < human }); for (let i = 0; i < Z.all; i++) cars.push({ id: squad + i, name: 'G' + i, car: 'vanta', team: 1 }); return SM.create({ seed, squad, route: 0, cars, world: w, raid: true, drop }); };
const until = (M, f, max = 90) => { const end = M.t + max; while (M.t < end && !f()) M.tick(.05); return f(); }, at = (M, c) => W.within(M.raid.ride.H, c.x, c.z), ours = (M) => M.cars.filter((c) => c.team === 0);

test('water: the faster one comes in and the deeper it is, the harder it brakes; it never turns a car round', () => {
  const lost = (v, d) => v - WADE.slow(v, d, .1); assert.ok(lost(20, .8) > 3 * lost(10, .8)); assert.ok(lost(10, 1) > lost(10, .3)); assert.strictEqual(WADE.slow(20, 0, .1), 20);
  assert.ok(WADE.slow(-9, 1, .1) < 0 && WADE.slow(-9, 1, .1) > -9); for (const v of [5, 40, 90]) assert.ok(WADE.slow(v, 1.3, 1) > 0);
  const a = (n) => { let v = 20; for (let i = 0; i < n; i++) v = WADE.slow(v, .8, 1 / n); return v; }; assert.ok(Math.abs(a(30) - a(120)) < .25, 'the same on a slow phone and a fast one');
});
test('water: it carries some of the weight, so the tyres hold less; on a bridge there is none', () => {
  assert.strictEqual(WADE.hold(.2), 1); let was = 1; for (const d of [.5, .8, 1.1, 1.3]) { assert.ok(WADE.hold(d) < was); was = WADE.hold(d); } assert.ok(was >= .25); assert.strictEqual(WADE.depth(-6, 9), 0); assert.strictEqual(WADE.depth(4, -2), 0); assert.ok(WADE.top(8, .9) < 5.5 && WADE.top(8, .9) > 2.5);
});
test('the landing: the ramp ends in the water, a shelf one can drive along leads to dry land, and the ship has water all the way', () => {
  const foot = -W.SHIP.b - W.SHIP.ramp, h = (u, v) => w.height(...W.aboard(L, u, v)); assert.ok(L.foot < -.6 && L.foot > -1.2, 'foot ' + L.foot);
  for (const u of [-10, -4, 0, 4, 10]) for (let v = foot; v > foot - 40; v -= 2) { assert.ok(h(u, v) < 0, `wet at ${v}`); assert.ok(h(u, v) > -WADE.AFLOAT + .05, `no car drowns at ${u},${v}: ${h(u, v)}`); }
  for (let v = foot - 52; v > foot - 110; v -= 3) { assert.ok(h(0, v) > 0); assert.ok(Math.abs(h(0, v) - h(0, v - 3)) < 1.7, 'not too steep to climb at ' + v); } for (let v = 0; v < 165; v += 5) for (const u of [-6, 0, 6]) assert.ok(h(u, v) < -2, `deep at ${u},${v}`);
  for (const s of w.solids) { if (s.ship) continue; const [u, v] = W.within(L, s.x, s.z); assert.ok(!(Math.abs(u) < 12 && v < 0 && v > foot - 75), 'in the way: ' + s.k); }
});
test('the ship: it stops off the beach, everybody drives out through the water by themselves, and it goes round to wait', () => {
  const M = make('ship'), R = M.raid.ride, me = ours(M)[0]; assert.ok(M.raid.boat.away); M.tick(.05); assert.strictEqual(me.state, 'truck'); assert.ok(at(M, me)[1] > 120); assert.ok(until(M, () => me.state === 'live', P.TRIP + 6)); assert.ok(Math.abs(at(M, me)[1] + 1.6) < .1); assert.ok(me.y > 1);
  const mates = ours(M).slice(1), low = mates.map(() => 9), slowest = mates.map(() => 99); let close = 99; until(M, () => { mates.forEach((c, i) => { low[i] = Math.min(low[i], c.y); if (c.off && c.y < -.5) slowest[i] = Math.min(slowest[i], c.v); for (const o of ours(M)) if (o !== c && c.off) close = Math.min(close, Math.hypot(o.x - c.x, o.z - c.z)); }); return mates.every((c) => !c.off); }, 40);
  assert.ok(mates.every((c) => !c.off && c.hp === c.max), 'over and unhurt'); assert.ok(low.every((y) => y < -.6)); assert.ok(slowest.every((v) => v < 4)); assert.ok(close > 2.4, 'not through each other ' + close);
  assert.strictEqual(R.phase, 'open', 'it waits for the one who is still aboard'); const [x, z] = W.aboard(R.H, 0, -90); M.cars[0].x = x; M.cars[0].z = z; M.cars[0].y = w.height(x, z); assert.ok(until(M, () => R.phase === 'leave', 9)); assert.ok(until(M, () => !M.raid.boat.away, 60)); assert.ok(Math.hypot(R.x - M.raid.boat.x, R.z - M.raid.boat.z) < 2); assert.ok(!w.pads.some((p) => p.ship === 'drop') && w.pads.some((p) => p.ship === 'boat'));
});
test('the helicopter: it sets down on an open field and is gone again when the hold is empty', () => {
  for (const seed of [1, 2, 5, 9]) { const M = make('heli', seed, 0), R = M.raid.ride, H = R.H; for (let v = W.SHIP.b + 8; v > -48; v -= 4) for (const u of [-5, 0, 5]) { const [x, z] = W.aboard(H, u, v); assert.ok(Math.abs(w.height(x, z) - H.y) < 2.5, `level at ${u},${v} ` + w.height(x, z)); assert.ok(!w.solids.some((s) => !s.ship && W.dist(s, x, z) < 1.5), 'clear'); } assert.ok(until(M, () => ours(M).every((c) => c.state === 'live' && !c.off), 40)); assert.ok(until(M, () => R.phase === 'gone', 40)); }
});
test('the ways in: helicopter and ship come up, the carrier only when asked for, the same for the same number, and the tasks do not change with them', () => {
  const seen = {}; for (let s = 1; s < 40; s++) { const M = make(null, s, 1, 1), k = M.raid.ride ? M.raid.ride.kind : 'truck'; seen[k] = (seen[k] || 0) + 1; if (s < 5) for (const d of ['truck', 'heli', 'ship']) assert.deepStrictEqual(make(d, s, 1, 1).raid.tasks.map((t) => t.n), M.raid.tasks.map((t) => t.n)); } assert.ok(!seen.truck && seen.heli > 5 && seen.ship > 5, JSON.stringify(seen));
});
