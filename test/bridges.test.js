// Nobody gets stuck on a bridge: a car (or a tank) is driven at every end of every one, beside it, across it and along its rails, with the gas open all the time.
const test = require('node:test'), assert = require('node:assert');
const W = require('../shared/riftworld'), C = require('../shared/carbody'), R = require('../shared/riftsim');
const w = W.build(), ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), g = (x, z, y) => W.floor(w, x, z, y).y;

/** The driving of game/src/riftfall.js without the picture. big: 1 a car, 2 a tank. Returns the longest it stood still, and where it was at the end. */
function drive(x, z, h, sec, big = 1, v = 20) {
  const K = big > 1 ? R.RIG : R.CARS.vanta, B = C.body(), c = { x, z, y: g(x, z, Math.max(w.height(x, z) + 3, 19)), vy: 0, air: false }, dt = 1 / 60; let va = h, kx = 0, kz = 0, stop = 0, most = 0;
  for (let t = 0; t < sec; t += dt) {
    if (!c.air) { const s = Math.sin(h) * 2, q = Math.cos(h) * 2, rise = (g(c.x + s, c.z + q, c.y + .4) - g(c.x - s, c.z - q, c.y + .4)) / 4; if (v < K.top) v += K.acc * Math.max(.12, 1 - .8 * Math.max(0, v) / (K.top + 8)) * clamp(1.25 - Math.abs(rise) * 1.15, 0, 1) * dt; v -= 7.8 * rise / Math.sqrt(1 + rise * rise) * dt; }
    [h, va, v] = C.turn(B, { v, steer: 0, drift: 0, air: c.air, lat: 17 * K.grip, use: .25, hold: 7 * K.grip, h, va }, dt); const f = Math.exp(-3 * dt); kx *= f; kz *= f; let nx = c.x + (Math.sin(va) * v + kx) * dt, nz = c.z + (Math.cos(va) * v + kz) * dt, px = 0, pz = 0; const sh = Math.sin(h), qh = Math.cos(h);
    for (const at of [1, -1, 0]) {
      const off = at * C.ENDS * big, x2 = nx + sh * off, z2 = nz + qh * off, p = W.push(w, x2, z2, at ? Math.max(c.y, c.air ? c.y : Math.min(c.y + 1.3, g(x2, z2, c.y + .8))) : c.y, C.WIDE * (big > 1 ? 1.35 : 1), (ax, az, e, o) => {
        if (o.loose) return true; if (at === 1) { px = ax; pz = az; } const P = { vx: Math.sin(va) * v + kx, vz: Math.cos(va) * v + kz, w: B.w }, into = C.wall(P, ax, az, sh * off - ax * .95, qh * off - az * .95); if (into < .4) return; [v, va, kx, kz] = C.along(P.vx, P.vz, h); B.w = P.w; if (into > 3) B.loose = Math.max(B.loose, Math.min(.7, into * .035));
      }); nx += p[0] - x2; nz += p[1] - z2;
    }
    if ((px || pz) && !c.air) { const k = C.pivot(h, px, pz, 0, v, dt); h = ang(h + k); va = ang(va + k); } R.settle(c, g(nx, nz, c.y), dt); stop = t > 1 && Math.hypot(nx - c.x, nz - c.z) / dt < 1.5 ? stop + dt : 0; most = Math.max(most, stop); c.x = nx; c.z = nz; if (c.y < -1.3) break;
  }
  return { most, x: c.x, z: c.z, y: c.y, v };
}
const bridges = w.decks.filter((d) => d.k === 'bridge').map((d) => { const X = d.ax === 'x'; return { d, X, mid: X ? (d.z0 + d.z1) / 2 : (d.x0 + d.x1) / 2, ends: d.gap ? [d.gap] : [1, -1] }; });
/** q metres on from the end where side s begins, o metres to the side of the middle, a: how far it points away from straight on. */
const from = ({ d, X, mid }, s, q, o, a, sec, big, v) => { const p = (s > 0 ? X ? d.x0 : d.z0 : X ? d.x1 : d.z1) + s * q, h = X ? s * Math.PI / 2 : s > 0 ? 0 : Math.PI; return drive(X ? p : mid + o, X ? mid + o : p, h + a, sec, big, v); };

test('a car and a tank come free by themselves at every end and along every rail', () => {
  assert.ok(bridges.length >= 3); let n = 0; for (const b of bridges) for (const s of b.ends) for (const big of [1, 2]) for (const [q, side] of [[-40, 9], [-12, 9], [15, 6], [60, 6]]) for (let o = -side; o <= side; o += 1.5) for (const a of [-.4, -.1, 0, .1, .4]) { const r = from(b, s, q, o, a, 5, big); n++; assert.ok(r.most < 1.3, `${b.d.id} end ${s}, ${q} m, ${o} beside, turned ${a}, size ${big}: stood ${r.most.toFixed(1)} s`); }
  assert.ok(n > 1000);
});
test('along the rail it goes on: a light touch does not take the speed away', () => {
  for (const b of bridges.filter((q) => !q.d.gap)) for (const s of [1, -1]) for (const a of [-.06, .06]) { const r = from(b, s, 20, Math.sign(a) * (b.X ? -s : s) * 5.8, a, 4, 1, 26); assert.ok(r.v > 20, `${b.d.id}: ${r.v.toFixed(1)} m/s left`); }
});
test('the guard rails lead on to the bridge: whoever comes a little beside it is not in the river', () => {
  for (const b of bridges) for (const s of b.ends) for (const o of [-8, 8]) { const r = from(b, s, -20, o, 0, 3, 1); assert.ok(r.y > 1, `${b.d.id} ${s} ${o}: ${r.y.toFixed(1)}`); } assert.ok(w.guides.length >= 24);
});
