const test = require('node:test'), assert = require('node:assert');
const C = require('../shared/carbody'), W = require('../shared/riftworld'), R = require('../shared/riftsim');
const world = W.build(), flat = [0, 0, 0, 0], still = { air: false, vy: 0, v: 30, acc: 0, lat: 0 };

test('springs: a landing dips the body, swings back and comes to rest, at any frame rate', () => {
  for (const hz of [20, 30, 60, 120]) { const b = C.body(); C.land(b, 9, flat); let low = 0, high = 0; for (let i = 0; i < hz * 2; i++) { C.ride(b, flat, still, 1 / hz); low = Math.min(low, b.hy); if (low < -.05) high = Math.max(high, b.hy); } assert.ok(low < -.07 && low >= -.15, `${hz}: down ${low}`); assert.ok(high > .003, `${hz}: and up ${high}`); assert.ok(Math.abs(b.hy) < .003 && Math.abs(b.px) < .003, `${hz}: at rest`); }
  const b = C.body(); for (let i = 0; i < 60; i++) C.ride(b, flat, { ...still, acc: -24 }, 1 / 60); assert.ok(b.px > .05, 'brakes push the nose down'); for (let i = 0; i < 60; i++) C.ride(b, [.3, -.3, .3, -.3], still, 1 / 60); assert.ok(b.rz > .3, 'a side slope leans it over');
  b.px = .7; assert.ok(C.land(b, 9, flat) > .5, 'on its nose'); b.px = .05; assert.strictEqual(C.land(b, 9, flat), 0, 'flat');
});
test('steering takes a moment, a bend holds, brakes take grip away, and in the air the wheel does next to nothing', () => {
  const run = (o, n = 60, b = C.body()) => { let h = 0, va = 0, v = o.v; for (let i = 0; i < n; i++) [h, va, v] = C.turn(b, { steer: 1, drift: false, air: false, lat: 17, use: 0, hold: 7, h, va, ...o, v }, 1 / 60); return { h, slip: h - va, v, b }; };
  const a = run({ v: 30 }); assert.ok(a.b.w > .5 && a.b.w < .62, `${a.b.w}`); assert.ok(a.slip > .03 && a.slip < .15); assert.ok(run({ v: 30 }, 2).b.w < .2, 'not at once'); assert.ok(run({ v: 30, use: 1 }).h < a.h * .85); assert.ok(run({ v: 30, drift: true, hold: 1.7 }).slip > a.slip * 2); assert.ok(run({ v: 30, air: true }).h < a.h * .4);
  const spun = C.body(); spun.w = 4; spun.loose = .7; const s = run({ v: 30, steer: 0 }, 150, spun); assert.ok(Math.abs(s.b.w) < .05 && Math.abs(s.slip) < .06, 'a spin ends'); assert.ok(s.v < 27, 'and costs speed');
});
test('walls: head on it stops, a scrape goes on, and a corner hit turns the car along the wall', () => {
  const p = { vx: 0, vz: 25, w: 0 }; assert.strictEqual(Math.round(C.wall(p, 0, -1, 0, 2.2)), 25); assert.ok(p.vz < 0 && p.vz > -7); assert.ok(Math.abs(p.w) < 1e-9);
  const q = { vx: 5, vz: 30, w: 0 }; C.wall(q, -1, 0, .95, 1.25); assert.ok(q.vz > 27, `${q.vz}`); assert.ok(q.vx < 2.5); assert.ok(q.w < -.2, 'away from it'); assert.strictEqual(C.wall({ vx: -3, vz: 0, w: 0 }, -1, 0, 1, 0), 0, 'already leaving');
});
test('two cars: what one loses the other gets, a hit on the corner spins, a heavy one goes on', () => {
  const car = (o) => ({ x: 0, z: 0, h: 0, vx: 0, vz: 0, w: 0, m: 1, ...o }), a = car({ vz: 30 }), b = car({ x: 1.2, z: 4.2, vz: 8 }), r = C.crash(a, b); assert.ok(r); assert.ok(r.close > 20); assert.ok(Math.abs(r.a[1] + r.b[1]) < 1e-9); assert.ok(r.b[1] > 8); assert.ok(Math.abs(r.b[2]) > .3, 'it spins');
  assert.strictEqual(C.crash(a, car({ x: 2.6 })), null, 'side by side with air between them'); const h = C.crash(car({ vz: 20, m: 3.2 }), car({ z: 4.2 })); assert.ok(Math.abs(h.a[1]) < Math.abs(h.b[1]) / 3);
});
test('posts and cactuses fall when a car drives into them fast, in that match only', () => {
  const s = world.solids.find((q) => q.loose === 'street'), mk = () => R.create({ seed: 2, cars: [0, 1].map((i) => ({ id: i, name: 'x', car: 'vanta', team: i, human: !i })), world }), m = mk(), n = mk(), c = m.cars[0]; Object.assign(c, { state: 'live', x: s.x, z: s.z - 1, y: s.y + 3 });
  let hits = 0; const p = W.push(m.w, s.x, s.z - .5, s.y + 3, 1, () => { hits++; }); assert.strictEqual(hits, 1); assert.ok(p[1] < s.z - .9); assert.ok(m.knock(0, s.i, 0)); assert.ok(!m.knock(0, s.i, 0), 'once'); hits = 0; W.push(m.w, s.x, s.z - .5, s.y + 3, 1, () => { hits++; }); W.push(n.w, s.x, s.z - .5, s.y + 3, 1, () => { hits += 10; }); assert.strictEqual(hits, 10);
  assert.ok(!m.knock(0, world.solids.find((q) => q.k === 'shed').i, 0), 'not a wall'); assert.ok(!m.knock(0, -1, 0)); assert.ok(m.drain().some((e) => e.t === 'knock' && e.i === s.i));
});
test('sand and snow hold less than grass, grass less than the road, and tyres help', () => {
  const m = R.create({ seed: 2, cars: [{ id: 0, name: 'x', car: 'vanta', team: 0, human: true }], world }), c = m.cars[0], at = (x, z, y) => { c.x = x; c.z = z; c.y = y == null ? world.height(x, z) : y; c.onRoad = false; return m.holds(c); };
  const grass = at(-640, 330), sand = at(-1150, 1130), snow = at(-1150, -1080, 120); assert.ok(snow < sand && sand < grass && grass < 1); c.up.tyres = 3; assert.ok(m.holds(c) > snow + .15); c.onRoad = true; assert.strictEqual(m.holds(c), 1);
});
test('a ram in a match: the struck car is thrown on and spins, the driver is told their own share, and a light touch does neither', () => {
  const go = (v, off, hz = 60) => {
    const m = R.create({ seed: 2, cars: [0, 1].map((i) => ({ id: i, name: 'x', car: 'vanta', team: i, human: !i })), world }), [a, b] = m.cars, y = (x, z) => W.floor(world, x, z, 60).y; m.zone.i = -1;
    Object.assign(a, { state: 'live', x: -640 + off, z: 330, y: y(-640 + off, 330), h: 0, v }); Object.assign(b, { state: 'live', x: -640, z: 338, y: y(-640, 338), h: 0, v: 0, gunT: 99 }); m.drain(); let spin = 0, fast = 0, out = [];
    for (let i = 0; i < hz * 1; i++) { b.ai.think = 9; b.ai.path = null; b.ai.goal = 'watch'; const z = a.z + v / hz; if (!out.some((e) => e.t === 'shove')) m.move(0, a.x, y(a.x, z), z, 0, v, false); m.tick(1 / hz); spin = Math.max(spin, Math.abs(b.w || 0)); fast = Math.max(fast, b.v); out.push(...m.drain()); } return { spin, fast, out, b, a };
  };
  for (const hz of [60, 20]) { const r = go(26, 1.1, hz), s = r.out.find((e) => e.t === 'shove' && e.id === 0); assert.ok(r.out.some((e) => e.t === 'bump' && e.n > 15), `${hz}: they met`); assert.ok(r.spin > .25, `${hz}: spin ${r.spin}`); assert.ok(r.fast > 8, `thrown on ${r.fast}`); assert.ok(s && s.z < -8 && Number.isFinite(s.w), 'and slowed'); assert.ok(r.b.hp < r.b.max); }
  for (const hz of [60, 30, 17, 8]) for (const off of [0, .5, .9, 1.3, 1.6]) assert.ok(go(27.3, off, hz).out.some((e) => e.t === 'bump' && e.n > 15), `${hz} a second, ${off} m to the side: a crash`);
  const t = go(3, 0); assert.ok(t.spin < .2); assert.strictEqual(t.b.hp, t.b.max); const near = go(26, 2.15); assert.ok(!near.out.some((e) => e.t === 'bump'), 'past it with air between');
});
