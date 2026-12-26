// Moving on foot: right is right, sprint and stop feel the same at any frame rate, and the feet do not slide.
const test = require('node:test'), assert = require('node:assert'), F = require('../shared/footwork'), PI = Math.PI;
const go = (s, i, t, dt = 1 / 60) => { let x = 0, z = 0; for (let k = 0; k < Math.round(t / dt); k++) { F.step(s, { x: 0, y: 0, ...i }, dt); x += s.vx * dt; z += s.vz * dt; } return [x, z]; };
test('the thumb moves the driver where it points, whatever they look at', () => {
  for (const yaw of [0, 1, -2.5, 3]) for (const [x, y] of [[0, 1], [1, 0], [-1, 0], [0, -1], [.7, .7]]) {
    const s = F.start(yaw), d = go(s, { x, y }, 1), ahead = d[0] * Math.sin(yaw) + d[1] * Math.cos(yaw), right = -d[0] * Math.cos(yaw) + d[1] * Math.sin(yaw);
    assert.ok(Math.abs(F.ang(Math.atan2(right, ahead) - Math.atan2(x, y))) < .13, `${yaw} ${x} ${y}`); assert.equal(s.yaw, yaw, 'moving never turns the look');
  }
});
test('looking to the right turns to the right, and up and down has an end', () => {
  const s = F.start(0); F.look(s, .5, 0); const d = go(s, { y: 1 }, 1); assert.ok(d[0] < -1, 'right of ahead is -x'); F.look(s, 0, -9); assert.ok(s.pitch > 1 && s.pitch < PI / 2); F.look(s, 0, 99); assert.ok(s.pitch < -1 && s.pitch > -PI / 2);
});
test('sprint only ahead, never while aiming or firing; back and sideways are slower', () => {
  const v = (i) => { const s = F.start(0); go(s, i, 1.5); return Math.hypot(s.vx, s.vz); }, near = (a, b) => assert.ok(Math.abs(a - b) < .05, `${a} ${b}`);
  near(v({ y: 1 }), F.JOG); near(v({ y: 1, run: 1 }), F.SPRINT); near(v({ y: -1, run: 1 }), F.BACK); near(v({ x: 1, run: 1 }), F.SIDE); near(v({ y: 1, run: 1, fire: 1 }), F.JOG); assert.ok(v({ y: 1, run: 1, aim: 1 }) < 3); near(v({ x: 1, y: 1 }), Math.hypot(F.SIDE, F.JOG) / Math.SQRT2); assert.ok(v({ y: .4 }) < 2.4, 'a small push is a walk');
});
test('starting and stopping is quick, and the same at 30, 60 and 120 pictures a second', () => {
  const ends = [30, 60, 120].map((n) => { const s = F.start(0), a = go(s, { y: 1 }, 1, 1 / n)[1], b = go(s, {}, .5, 1 / n)[1]; assert.equal(Math.hypot(s.vx, s.vz), 0); assert.ok(b < .6, 'stops within a step'); return a; }); assert.ok(Math.max(...ends) - Math.min(...ends) < .12, String(ends));
});
test('one press is one jump, and it comes down again', () => {
  const s = F.start(0); let y = 0, hi = 0, n = 0, hits = 0; for (let k = 0; k < 180; k++) { F.step(s, { x: 0, y: 1, jump: true }, 1 / 60); if (s.hop) n++; y = F.grounded(s, y, 0, 1 / 60); hi = Math.max(hi, y); if (s.hit) hits++; } assert.equal(n, 1); assert.equal(hits, 1); assert.equal(y, 0); assert.ok(hi > .6 && hi < 1.1, String(hi));
  const e = F.start(0); y = F.grounded(e, 5, 0, .016); assert.ok(e.air && y === 5, 'over an edge: it falls, it does not snap down'); assert.equal(F.grounded(F.start(0), .3, 0, .016), 0, 'a kerb is only a step');
});
test('a foot on the ground stays where it is', () => {
  for (const v of [1.5, 3, F.JOG, F.SPRINT]) { const w = F.wave(v), d = F.duty(v), a = F.foot(v, d * .1), b = F.foot(v, d * .8); assert.ok(Math.abs((a[0] - b[0]) - w * d * .7) < 1e-9, 'it goes back as fast as the body goes ahead'); assert.ok(F.reach(v) < .56); let was = F.foot(v, 0); for (let p = 0; p <= 1.001; p += .01) { const q = F.foot(v, p); assert.ok(q[1] >= 0 && Math.hypot(q[0] - was[0], q[1] - was[1]) < .06 && Math.abs(q[2] - was[2]) < .2, `${v} ${p}`); was = q; } }
});
test('the hips follow the way it goes and never fold over', () => { for (let a = 0; a < 6.3; a += .2) { const s = F.start(.4); go(s, { x: Math.sin(a), y: Math.cos(a) }, 1); assert.ok(Math.abs(s.hip) <= 1.16); if (Math.cos(a) < -.5) assert.ok(s.back); if (Math.cos(a) > .1) assert.ok(!s.back); } });
