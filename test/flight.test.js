const test = require('node:test'), assert = require('node:assert'), F = require('../shared/flight');
const SLOPE = 1.5 * 1.7 / 15, H = 1.7, time = (v) => F.airTime(H, F.launch(SLOPE, v));

test('more speed is more time in the air and a longer jump, all the way up', () => {
  let t = 0, far = 0; for (let v = 10; v <= 100; v += 5) { const T = time(v); assert.ok(T > t, `${v} m/s: ${T}`); assert.ok(T * v > far); t = T; far = T * v; }
  assert.ok(time(20) < .95 && time(40) > 1.2 && time(80) > 1.85, [20, 40, 80].map((v) => time(v).toFixed(2)).join(' ')); assert.ok(time(100) < 2.3);
});

test('a twisted ramp turns the car not at all, once or twice, and always ends the right way up', () => {
  assert.deepEqual([.5, 1.3, 2].map(F.turns), [0, 1, 2]);
  for (const T of [.5, 1.3, 2]) for (const side of [-1, 1]) { const r = F.spinAt(.2 * side, side, T, T) / (Math.PI * 2); assert.ok(Math.abs(r - Math.round(r)) < 1e-9); assert.equal(Math.abs(Math.round(r)), F.turns(T)); assert.equal(F.spinAt(.2 * side, side, 0, T), .2 * side); }
});

test('landing: soft and straight costs nothing, hard hops, crooked costs speed, suspension helps', () => {
  const a = F.land({ hard: 7 }); assert.equal(a.keep, 1); assert.equal(a.kind, 'clean');
  const b = F.land({ hard: 13 }); assert.equal(b.kind, 'hard'); assert.ok(b.keep < 1 && b.keep > .9); assert.ok(b.hop > a.hop);
  const c = F.land({ hard: 13, yaw: -.4 }); assert.equal(c.kind, 'crooked'); assert.ok(c.keep < b.keep - .1);
  const d = F.land({ hard: 13, susp: 5 }); assert.ok(d.keep > b.keep && d.hop < b.hop); assert.equal(d.kind, 'clean');
  for (const hard of [0, 8, 40]) for (const yaw of [0, 3]) { const q = F.land({ hard, yaw }); assert.ok(q.keep >= .6 && q.keep <= 1 && q.hop >= 0 && q.hop <= 3.4); }
});

const HOLD = { rise: 1.05, ramp: 6, stop: 6.9, wall: 10.7, roof: 1.5 }, climb = (u, gas = 0) => { const q = { z: -8, u, y: 0, vy: 0, air: false }, r = { high: 0, hit: 0 }; for (let i = 0; i < 60 * 8; i++) { if (q.z < .8) q.u += gas / 60; const e = F.board(q, 1 / 60, HOLD); if (e === 'out') return { ...r, out: true, t: i / 60 }; r.hit = Math.max(r.hit, e); r.high = Math.max(r.high, q.y); if (r.in == null && q.z > .8) r.in = i / 60; } return { ...r, q }; };
test('the ramp of the truck: too slow rolls back down, and only the speed of the car takes it up', () => {
  for (const u of [1, 2, 3, 4]) { const r = climb(u); assert.ok(r.out, 'rolled back at ' + u); assert.ok(r.high < 1.05); } assert.ok(climb(2).high < climb(4).high); for (const u of [6, 10, 20, 40]) { const r = climb(u); assert.ok(!r.out && r.q.z >= 6 && !r.q.air && r.q.y === 1.05, 'in at ' + u); } assert.ok(climb(1, 4).q, 'with the gas open it gets up'); assert.ok(climb(6).in > climb(12).in && climb(12).in > climb(25).in);
});
test('faster off the top of the ramp is higher, never through the roof, and too fast meets the front wall', () => {
  let was = 0; for (const u of [8, 14, 20, 30]) { const r = climb(u); assert.ok(r.high >= was, u + ': ' + r.high); assert.ok(r.high <= 2.55 + 1e-9); was = r.high; } assert.ok(climb(8).high < 1.3); assert.ok(was > 1.5); assert.strictEqual(climb(8).hit, 0); assert.ok(climb(35).hit > 5);
});
test('a landing gives no second jump', () => { for (const hard of [5, 9, 14, 30]) { const q = F.land({ hard }); assert.ok(q.hop * q.hop / (2 * F.G) < .06, hard + ''); } });
