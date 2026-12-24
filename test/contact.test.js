// Two cars meeting: the numbers behind every crash.
const test = require('node:test');
const assert = require('node:assert');
const { touch, solve } = require('../shared/contact');
const car = (o) => Object.assign({ x: 0, z: 0, h: 0, vx: 0, vz: 0, w: 0, m: 1500 }, o);
const hit = (a, b) => { const c = touch(a, b); assert.ok(c, 'they touch'); return solve(a, b, c); };
const push = (a, b) => [a.m * a.vx + b.m * b.vx, a.m * a.vz + b.m * b.vz];
const energy = (...L) => L.reduce((e, q) => e + .5 * q.m * (q.vx ** 2 + q.vz ** 2) + .5 * q.m * 2.1 * q.w ** 2, 0);

test('cars next to each other do not touch, cars overlapping do', () => {
  assert.equal(touch(car(), car({ x: 2 })), null); assert.equal(touch(car(), car({ z: 4.5 })), null);
  const c = touch(car(), car({ z: 4.2 })); assert.ok(c && c.nz > .99 && Math.abs(c.pen - .2) < 1e-6);
  assert.ok(touch(car(), car({ x: 2.6, h: Math.PI / 2 })), 'a car standing across reaches further');
});
test('driving into the back of a car hands it speed', () => {
  const a = car({ vz: 50 }), b = car({ z: 4.3, vz: 20 }), before = push(a, b), e = energy(a, b); const close = hit(a, b);
  assert.equal(close, 30); assert.ok(a.vz < 36 && b.vz > 34 && b.vz > a.vz, `${a.vz} and ${b.vz}`); const after = push(a, b); assert.ok(Math.abs(after[1] - before[1]) < 1e-6); assert.ok(energy(a, b) < e);
});
test('a heavy car gives way less than a light one', () => {
  const big = car({ vz: 20, m: 2100 }), small = car({ z: 4.3, vz: -20, h: Math.PI, m: 1350 }); hit(big, small);
  assert.ok(Math.abs(big.vz - 20) < Math.abs(small.vz + 20));
});
test('a hit behind the middle spins the car, the other way round from one in front', () => {
  const one = (z) => { const a = car({ x: -2.9, z, h: Math.PI / 2, vx: 20 }), b = car(); hit(a, b); return b.w; };
  assert.ok(Math.abs(one(-1.4)) > 1); assert.ok(Math.sign(one(-1.4)) === -Math.sign(one(1.4)));
});
test('any two cars, any angle: nothing gains energy, and both keep the same push together', () => {
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, sp = () => (rnd() - .5) * 120; let n = 0;
  for (let k = 0; k < 4000; k++) {
    const a = car({ h: rnd() * 6.3, vx: sp(), vz: sp(), w: (rnd() - .5) * 6, m: 1300 + rnd() * 900 }), b = car({ x: (rnd() - .5) * 8, z: (rnd() - .5) * 8, h: rnd() * 6.3, vx: sp(), vz: sp(), w: (rnd() - .5) * 6 }); const c = touch(a, b); if (!c) continue; n++;
    const p = push(a, b), e = energy(a, b), close = solve(a, b, c), q = push(a, b); assert.ok(close >= 0 && Number.isFinite(a.w + b.w + a.vx + b.vz)); assert.ok(energy(a, b) <= e * 1.0001 + 1, 'gained energy'); assert.ok(Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 1e-3);
  }
  assert.ok(n > 1000);
});
test('whoever drives in keeps control, and the car that was hit is thrown out of the way', () => {
  const { struck, ram, harm, WRECK } = require('../shared/contact');
  for (const [v, w, x] of [[60, 45, 0], [60, 45, .7], [65, 30, -.8], [55, 0, .4]]) for (const side of [1, -1]) {
    const a = car({ x, vz: v }), b = car({ z: 4.2, vz: w }), c = touch(a, b); assert.ok(struck(a, b, c) && !struck(b, a, { nx: -c.nx, nz: -c.nz })); const a0 = { ...a }, close = solve(a, b, c); ram(a, b, c, a0, close, side);
    assert.ok(a.vz > v - close * .3, `keeps speed: ${v} to ${a.vz}`); assert.ok(Math.abs(a.w) <= .12 && Math.abs(a.vx) < 1.5, 'keeps straight'); assert.ok(b.vz > a.vz + 1, 'the other one is faster away'); assert.ok(Math.abs(b.vx) > 2 && Math.abs(b.w) > 1);
  }
  assert.ok(harm(2) === 0 && harm(6) < WRECK && harm(12) >= WRECK);
});
