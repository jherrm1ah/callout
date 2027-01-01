const test = require('node:test'), assert = require('node:assert');
const W = require('../shared/riftworld'), R = require('../shared/riftsim'); const world = W.build(), ids = Object.keys(R.CARS).filter((k) => k !== 'tank');

test('rivals get out of their cars in Riftfall: to fight, to a box, to a tank; and they get back in', () => {
  const cars = Array.from({ length: 100 }, (_, i) => ({ id: i, name: 'c' + i, car: ids[i % ids.length], team: i })), M = R.create({ seed: 4, squad: 1, route: 0, cars, world }), n = {}, why = {}; let most = 0, wet = 0, far = 0;
  while (!M.over && M.t < 420) { M.tick(.05); for (const e of M.drain()) { const k = e.t === 'shot' && e.foot ? 'fire' : e.t; n[k] = (n[k] || 0) + 1; } for (const c of M.cars) { if (c.state !== 'live' || !(c.foot > 0)) continue; most = Math.max(most, R.FOOT - c.foot); if (c.ai.leg) why[c.ai.leg.why] = 1; if (c.y < -1) wet++; if (c.husk && Math.hypot(c.husk.x - c.x, c.husk.z - c.z) > 140) far++; } }
  assert.ok(n.exit > 20, 'out ' + n.exit); assert.ok(n.reclaim > n.exit * .6, 'back ' + n.reclaim); assert.ok(n.fire > 200); assert.ok(why.duel && why.box, JSON.stringify(why)); assert.ok(most <= R.FOOT + .1); assert.strictEqual(wet, 0); assert.strictEqual(far, 0);
});
test('a rival on foot walks round a car and not through it', () => {
  const cars = Array.from({ length: 12 }, (_, i) => ({ id: i, name: 'c' + i, car: 'vanta', team: i })), M = R.create({ seed: 9, squad: 1, route: 0, cars, world }); let seen = 0;
  while (!M.over && M.t < 300) { M.tick(.05); M.drain(); for (const c of M.cars) if (c.state === 'live' && c.foot > 0 && c.husk) { seen++; const H = c.husk, s = Math.sin(H.h), q = Math.cos(H.h), dx = c.x - H.x, dz = c.z - H.z; assert.ok(Math.abs(dx * q - dz * s) > .7 || Math.abs(dx * s + dz * q) > 2, 'in the car'); } } assert.ok(seen);
});
