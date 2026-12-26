const test = require('node:test'), assert = require('node:assert/strict');
const W = require('../shared/riftworld'), w = W.build();
let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;

test('a shot stops at the same walls that hide somebody, at the nearest one, and the wall faces the shot', () => {
  const tall = w.solids.filter((q) => q.top - q.y >= 4.4 && q.k !== 'tree' && q.k !== 'post'); let met = 0, free = 0;
  for (let i = 0; i < 6000; i++) {
    const q = tall[rnd() * tall.length | 0], a = rnd() * 6.283, d = (q.r || Math.hypot(q.a, q.b)) + 1 + rnd() * 6, x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d, y = q.y + 1 + rnd() * 2, b = a + Math.PI + (rnd() - .5) * 1.6, l = 2 + rnd() * 10;
    const X = x + Math.sin(b) * l, Z = z + Math.cos(b) * l, h = W.strike(w, x, y, z, X, y, Z); assert.equal(!!h, W.blocked(w, x, y, z, X, y, Z));
    if (!h) { free++; continue; } met++; assert.ok(h.t >= 0 && h.t <= 1); assert.ok(Math.abs(Math.hypot(h.nx, h.nz) - 1) < 1e-6); if (h.t > 0) { assert.ok(h.nx * (X - x) + h.nz * (Z - z) < 1e-6); assert.equal(W.strike(w, x, y, z, x + (X - x) * h.t * .98, y, z + (Z - z) * h.t * .98), null); }
  }
  assert.ok(met > 1000 && free > 300, `${met} ${free}`);
});

test('under a bridge its rail is not in the way, on the bridge it is', () => {
  const r = w.solids.filter((q) => q.k === 'rail' && q.y - w.height(q.x, q.z) > 5); assert.ok(r.length);
  for (const q of r) { const nx = q.a < q.b ? 1 : 0, nz = 1 - nx, go = (y) => [w, q.x - nx * 2, y, q.z - nz * 2, q.x + nx * 2, y, q.z + nz * 2]; assert.equal(W.strike(...go(q.y - 3)), null); assert.equal(W.blocked(...go(q.y - 3)), false); if (q.top - q.y >= 4.4) assert.ok(W.strike(...go(q.top - .5))); }
});
