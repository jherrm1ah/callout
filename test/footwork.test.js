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
  for (const v of [1.5, 3, F.JOG, F.SPRINT]) { const w = F.wave(v), d = F.duty(v), a = F.foot(v, d * .1), b = F.foot(v, d * .8); assert.ok(Math.abs((a[0] - b[0]) - w * d * .7) < 1e-9, 'it goes back as fast as the body goes ahead'); assert.ok(F.reach(v) < .40); let was = F.foot(v, 0); for (let p = 0; p <= 1.001; p += .01) { const q = F.foot(v, p); assert.ok(q[1] >= 0 && Math.hypot(q[0] - was[0], q[1] - was[1]) < .06 && Math.abs(q[2] - was[2]) < .2, `${v} ${p}`); was = q; } }
});
test('the legs never open into a split', () => {
  for (const [v, n, most] of [[1.9, 1, .86], [F.JOG, 1, .80], [F.SPRINT, 1, .80], [F.SPRINT * 1.35, 1, .80], [21, 1, .80], [4.9, .82, .72], [4, .8, .72]]) { let far = 0, ahead = 0; for (let p = 0; p < 1; p += .005) { const a = F.foot(v, p, n), b = F.foot(v, p + .5, n); far = Math.max(far, Math.abs(a[0] - b[0])); ahead = Math.max(ahead, a[0]); } assert.ok(far < most, `${v}: ${far}`); assert.ok(ahead < .36, `${v} ahead ${ahead}`); }
});
test('sideways and backwards the steps are shorter, and the foot on the ground still stays there', () => {
  for (const [x, y] of [[0, 1], [1, 0], [0, -1], [.7, .7], [.7, -.7]]) { const s = F.start(0); go(s, { x, y }, 2); const v = Math.hypot(s.vx, s.vz), d = F.duty(v); s.ph = d * .15; const at = () => F.foot(v, s.ph, s.trim)[0]; let go1 = 0, was = at(); while (s.ph < d * .8) { F.step(s, { x, y }, 1 / 120); go1 += v / 120; } assert.ok(Math.abs(was - at() - go1) < .02, `${x},${y}`); if (y < .5) assert.ok(s.trim < .92); else if (!x) assert.ok(s.trim > .99); }
});
test('another player\'s legs keep up with their body', () => {
  const s = F.start(0); let far = 0; for (let k = 0; k < 120; k++) { s.vx = 0; s.vz = 5.4; F.step(s, { x: 0, y: 0, free: true }, 1 / 60); assert.equal(s.vz, 5.4); far += 5.4 / 60; } assert.ok(Math.abs(s.ph * F.wave(5.4) - far) < .1, `${s.ph * F.wave(5.4)} for ${far}`);
});
test('the hips follow the way it goes and never fold over', () => { for (let a = 0; a < 6.3; a += .2) { const s = F.start(.4); go(s, { x: Math.sin(a), y: Math.cos(a) }, 1); assert.ok(Math.abs(s.hip) <= 1.16); if (Math.cos(a) < -.5) assert.ok(s.back); if (Math.cos(a) > .1) assert.ok(!s.back); } });
test('crouch is a slow walk; the button, a sprint or a jump gets up again', () => {
  const s = F.start(0), tap = (i = {}) => { F.step(s, { x: 0, y: 0, ...i, low: true }, 1 / 60); F.step(s, { x: 0, y: 0, ...i }, 1 / 60); }; tap(); assert.ok(s.low); go(s, { y: 1 }, 1); assert.ok(Math.abs(Math.hypot(s.vx, s.vz) - F.LOW) < .05 && s.duck > .95); tap(); assert.ok(!s.low);
  tap(); go(s, { y: 1, run: 1 }, .1); assert.ok(!s.low); go(s, {}, 1); tap(); F.step(s, { x: 0, y: 0, jump: true }, 1 / 60); assert.ok(!s.low && !s.air, 'a jump only stands up');
});
test('crouch in a sprint is a slide: fast, short, the same at any frame rate, not again at once, and a jump comes out of it', () => {
  const slide = (n, slope = 0) => { const s = F.start(0); go(s, { y: 1, run: 1 }, 1.5, 1 / n); let d = 0, t = 0; F.step(s, { x: 0, y: 1, low: true }, 1 / n, slope); assert.ok(s.slid && s.low); while (s.slide > 0) { F.step(s, { x: 0, y: 1 }, 1 / n, slope); d += s.vz / n; t += 1 / n; } return [d, t, s]; };
  const a = [30, 60, 120].map((n) => slide(n)); for (const [d, t] of a) assert.ok(d > 4 && d < 7 && t < 1.2, `${d} ${t}`); assert.ok(Math.abs(a[0][0] - a[2][0]) < .35); assert.ok(slide(60, .4)[0] < a[1][0] && slide(60, -.4)[0] > a[1][0], 'up a hill it is short, down a hill long');
  const s = a[1][2]; assert.ok(s.low, 'it ends in a crouch'); go(s, { y: 1, run: 1 }, .3); F.step(s, { x: 0, y: 1, low: true }, 1 / 60); assert.ok(!(s.slide > 0));
  const j = F.start(0); go(j, { y: 1, run: 1 }, 1.5); F.step(j, { x: 0, y: 1, low: true }, 1 / 60); F.step(j, { x: 0, y: 1, jump: true }, 1 / 60); assert.ok(j.hop && !j.low && j.vz > F.SPRINT);
});
test('a sprint has weight: longer to reach, longer to stop, and a hard landing slows', () => {
  const s = F.start(0); go(s, { y: 1, run: 1 }, .35); assert.ok(s.vz < 6.8); go(s, { y: 1, run: 1 }, 1.2); assert.ok(s.vz > 7.4); const b = go(s, {}, .8)[1]; assert.ok(b > .55 && b < 1.2, String(b));
  const f = F.start(0); go(f, { y: 1, run: 1 }, 1.5); f.air = true; f.vy = -11; F.grounded(f, .05, 0, 1 / 60); assert.ok(f.heavy > .7 && f.vz < 5); go(f, { y: 1, run: 1 }, 2); assert.ok(f.vz > 7.2, 'and it passes');
});
test('a jump a moment early or just past the edge still counts, a late one does not', () => {
  const e = F.start(0); e.air = true; e.off = 1; e.vy = -3; F.step(e, { x: 0, y: 0, jump: true }, 1 / 60); assert.ok(!e.hop); F.grounded(e, .01, 0, 1 / 60); F.step(e, { x: 0, y: 0, jump: true }, 1 / 60); assert.ok(e.hop);
  const c = F.start(0); F.grounded(c, 5, 0, 1 / 60); go(c, {}, .08); F.step(c, { x: 0, y: 0, jump: true }, 1 / 60); assert.ok(c.hop); const l = F.start(0); F.grounded(l, 5, 0, 1 / 60); go(l, {}, .3); F.step(l, { x: 0, y: 0, jump: true }, 1 / 60); assert.ok(!l.hop);
});
test('over a car, but not over a wall, a wide thing or into the sea', () => {
  const box = (h, a, b) => (x, z) => z > a && z < b ? h : 0, flat = () => 0, H = (at, g = flat) => F.hurdle(0, 0, 0, 1, at, g);
  assert.ok(H(box(1.25, .8, 3.8))); for (const q of [H(box(3, .8, 1)), H(box(1, .8, 9)), H(box(.2, .5, 1)), H(box(1, 3, 4)), H(box(1, .8, 2), () => -9)]) assert.equal(q, null);
  const s = F.start(0), q = H(box(1.25, .8, 3)); go(s, { y: 1 }, 1); F.vault(s, 0, 2, 0, 0, 1, q); let p, n = 0, hi = 0, z = 0; while (s.over && n++ < 200) { p = F.vaulting(s, 1 / 60); assert.ok(p[2] >= z); z = p[2]; hi = Math.max(hi, p[1]); } assert.ok(n < 60 && hi > 2.9 && p[2] > 3 && Math.abs(p[1] - 2) < .01 && s.vz > 3);
});
test('a slide asked for in the air takes a hard landing; out of a wall at once, off a rock not in one leap', () => {
  const f = F.start(0); go(f, { y: 1, run: 1 }, 1.5); f.air = true; f.vy = -9; f.off = 1; F.step(f, { x: 0, y: 1, low: true }, 1 / 60); F.grounded(f, .05, 0, 1 / 60); assert.equal(f.heavy, 0); F.step(f, { x: 0, y: 1 }, 1 / 60); assert.ok(f.slide > 0 && f.vz > 9);
  assert.equal(F.off(7.6 / 60, 7.6, 1 / 60), 1); assert.ok(2 * F.off(2, 5, 1 / 60) < .2); assert.equal(F.off(0, 0, 0), 1);
});
test('the legs go into a jump and come back out of it without a snap', () => {
  const s = F.start(0); let y = 0, was = 0, top = 0, step = 0; for (let k = 0; k < 120; k++) { F.step(s, { x: 0, y: 1, jump: k > 30 && k < 34 }, 1 / 60); y = F.grounded(s, y, 0, 1 / 60); step = Math.max(step, Math.abs(s.fly - was)); was = s.fly; top = Math.max(top, s.fly); }
  assert.ok(top > .95, 'all of the body jumps'); assert.ok(step < .35, String(step)); assert.ok(s.fly < .01, 'and it is running again');
});
test('they come to rest on both feet and only then at ease; a step, a crouch or a shot ends that at once', () => {
  const s = F.start(0); go(s, { y: 1 }, 1); assert.ok(s.still < .01 && s.idle < .01); go(s, {}, .8); assert.ok(s.still > .9 && s.idle < .6); go(s, {}, 4); assert.ok(s.idle > .98);
  for (const i of [{ y: 1 }, { fire: true }, { low: true }]) { const e = F.start(0); go(e, {}, 5); assert.ok(e.idle > .98); go(e, i, .3); assert.ok(e.idle < .1, JSON.stringify(i)); }
});
test('the legs keep reaching for the ground until they stand on it, and the knees give over a few frames', () => {
  const s = F.start(0); let y = 0, up = 0, bend = 0, a = 0, b = 0; for (let k = 0; k < 120; k++) { F.step(s, { x: 0, y: 0, jump: k > 30 && k < 34 }, 1 / 60); y = F.grounded(s, y, 0, 1 / 60); if (k > 36) a = Math.max(a, Math.abs(s.up - up)); b = Math.max(b, Math.abs(s.bend - bend)); up = s.up; bend = s.bend; }
  assert.ok(a < 1.2, String(a)); assert.ok(b > .005 && b < .05, String(b)); assert.ok(s.bend < .01);
});
test('a shot rocks the body and lets go of it again, the same at any frame rate, and never moves the driver or the look', () => {
  const run = (n, k = .7) => { const s = F.start(0); go(s, { y: 1 }, 1, 1 / n); F.struck(s, 0, -1, k); let top = 0; for (let i = 0; i < n; i++) { F.step(s, { x: 0, y: 1 }, 1 / n); if (s.jolt) top = Math.max(top, -s.jolt.z); } return [top, s]; };
  const [a, s] = run(120), [b] = run(30); assert.ok(a > .2 && a < .8, String(a)); assert.ok(Math.abs(a - b) < .12, `${a} ${b}`); assert.equal(s.jolt, null); assert.equal(s.yaw, 0); assert.equal(s.pitch, 0); assert.ok(Math.abs(s.vz - F.JOG) < .05);
  const m = F.start(0); for (let i = 0; i < 40; i++) F.struck(m, 1, 0, 1); assert.ok(Math.hypot(m.jolt.vx, m.jolt.vz) <= 24.01, 'a burst does not fold them'); F.struck(m, 0, 0, 1); F.struck(m, NaN, 1, 1); assert.ok(Number.isFinite(m.jolt.vx));
});
test('knocked out they go down away from the shot, on the back or the side, land once and stay down', () => {
  for (const by of [0, 2.5]) for (const a of [0, 1, PI, -2]) for (const n of [20, 60, 120]) {
    const s = F.start(by); let hits = 0, last = 0; F.fell(s, a); for (let i = 0; i < 2 * n; i++) { const o = F.falling(s, 1 / n); if (o.down) hits++; last = o.over; assert.ok(o.over >= 0 && o.over <= PI / 2 + 1e-6); }
    assert.equal(hits, 1); assert.ok(last > 1.55); assert.ok(Math.abs(F.ang(a - s.by)) > 1.85, 'never flat on the face');
  }
  const h = F.start(0); F.fell(h, 0); for (let i = 0; i < 120; i++) F.falling(h, 1 / 60, 1.2); assert.ok(h.dead.over < 1.21, 'a slope holds them sooner');
});

test('running, the legs stay close together at every speed', () => {
  for (const v of [2, 2.7, 4, F.JOG, F.SPRINT, F.SPRINT * 1.35]) { let far = 0; for (let p = 0; p < 1; p += .005) far = Math.max(far, Math.abs(F.foot(v, p)[0] - F.foot(v, p + .5)[0])); assert.ok(far < .58, `${v}: ${far}`); }
});

test('running, the heel comes up behind and the foot comes back a little before it lands', () => {
  for (const v of [F.JOG, F.SPRINT]) {
    let hi = [0, 0], front = -9; for (let p = F.duty(v); p < 1; p += .005) { const f = F.foot(v, p); if (f[1] > hi[1]) hi = f; front = Math.max(front, f[0]); }
    assert.ok(hi[1] > .28 && hi[1] < .42 && hi[0] < 0, `${v}: ${hi}`); assert.ok(front > F.foot(v, 0)[0] + .01, `${v}: ${front}`);
  }
  let back = 0; for (let p = 0; p < 1; p += .005) back = Math.max(back, F.foot(4, p, .8, 1)[1]); assert.ok(back < .2, 'backwards the feet stay low');
  for (const b of [0, 1]) for (const v of [1.5, 2.6, 4, F.JOG, F.SPRINT]) for (const p of [F.duty(v), 1]) { const x = F.foot(v, p - 1e-6, 1, b), y = F.foot(v, p + 1e-6, 1, b); for (let k = 0; k < 3; k++) assert.ok(Math.abs(x[k] - y[k]) < .02, `a jump at ${p}, ${v}, ${b}: ${x} ${y}`); }
});
test('a jump goes by the recordings: on the spot with both feet, out of a run one knee up and the other leg behind, and the run goes on from the foot that lands', () => {
  for (const f of [true, false]) { const a = F.leap(0, 0, f), b = F.leap(1, 0, f); assert.ok(Math.abs(a[0]) < .1 && Math.abs(b[0]) < .1); assert.ok(b[1] > .05, 'the toes point down, so the ankle stays above the ground'); }
  let open = 0; for (let u = 0; u <= 1; u += .02) for (const r of [0, .5, 1]) { const a = F.leap(u, r, true), b = F.leap(u, r, false); assert.ok([...a, ...b].every(Number.isFinite)); assert.ok(a[1] >= 0 && b[1] >= 0); open = Math.max(open, a[0] - b[0]); }
  assert.ok(open > .5 && open < .78, `legs open ${open}`); const top = F.leap(.4, 1, true), end = F.leap(1, 1, true); assert.ok(top[0] > .3 && top[1] > .3); assert.ok(end[0] > .05 && end[1] < .1, 'it reaches for the ground'); assert.equal(F.through(F.JUMP), 0); assert.equal(F.through(-20), 1);
  for (let n = 20; n < 44; n += 3) {
    const s = F.start(0); let y = 0, bend = 0, lead = 0; for (let k = 0; k < 130; k++) { const was = s.air, ph = s.ph; F.step(s, { x: 0, y: 1, run: 1, jump: k > n && k < n + 4 }, 1 / 60); y = F.grounded(s, y, 0, 1 / 60); if (s.air && s.fly > .5) lead = s.lead; if (was && !s.air) { const p = s.ph % 1; assert.ok(Math.abs(p - (lead > 0 ? 0 : .5)) < .1, `lands on the other foot: ${p} ${lead}`); assert.ok(s.ph >= ph - 1); } bend = Math.max(bend, k > n + 30 ? s.bend : 0); }
    assert.ok(bend > .04 && bend < .12, String(bend));
  }
  const s = F.start(0); let y = 0, bend = 0; for (let k = 0; k < 160; k++) { F.step(s, { x: 0, y: 0, jump: k > 5 && k < 9 }, 1 / 60); y = F.grounded(s, y, 0, 1 / 60); bend = Math.max(bend, s.bend); } assert.ok(bend > .10 && bend < .18, `on the spot the knees give more: ${bend}`); assert.ok(s.bend < .005);
});
test('over something: both legs fold, go ahead together and come down almost at once; the body comes out of it on its way down', () => {
  for (const f of [true, false]) { let was = F.across(0, f); for (let u = 0; u <= 1; u += .01) { const q = F.across(u, f); assert.ok(q.every(Number.isFinite)); assert.ok(q[1] > .5 && q[1] < 1.1); for (let k = 0; k < 2; k++) assert.ok(Math.abs(q[k] - was[k]) < .04); was = q; } }
  assert.ok(F.across(0, true)[0] - F.across(0, false)[0] > .4); assert.ok(Math.abs(F.across(.95, true)[0] - F.across(.95, false)[0]) < .1); assert.ok(F.bow(.5) > F.bow(0) && F.bow(.5) > F.bow(1));
  const s = F.start(0); go(s, { y: 1, run: 1 }, 1.5); F.vault(s, 0, 0, 0, 0, 1, { d: 1.6, h: 1, y: 0 }); while (s.over) F.vaulting(s, 1 / 60); assert.ok(F.through(s.up) > .9, 'reaching for the ground, not at the top of a jump');
});
test('a slide lies on the leg that was behind, whichever that is, and the run goes on from the one ahead', () => {
  const seen = new Set(); for (let n = 0; n < 24; n++) {
    const s = F.start(0); go(s, { y: 1, run: 1 }, 1.5 + n / 60); const p = s.ph % 1; F.step(s, { x: 0, y: 1, run: 1, low: true }, 1 / 60); assert.ok(s.slide > 0 && s.slt > 0); seen.add(s.ahead); assert.equal(s.ahead, p < .25 || p > .62 ? 1 : -1, String(p)); const a = s.ahead;
    let k = 0; while (s.slide > 0 && k++ < 200) { F.step(s, { x: 0, y: 1 }, 1 / 60); assert.equal(s.ahead, a, 'the legs do not change in the middle of it'); } assert.ok(k > 30 && k < 140); const q = s.ph % 1; assert.ok(Math.abs(q - (a > 0 ? .08 : .58)) < .1, String(q)); F.step(s, { x: 0, y: 1 }, 1 / 60); assert.equal(s.slt, 0);
  } assert.equal(seen.size, 2);
});
