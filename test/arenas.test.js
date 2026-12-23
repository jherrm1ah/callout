// Every arena must be playable: nothing starts inside a wall or a pool, and a rival can drive anywhere.
const test = require('node:test');
const assert = require('node:assert');
const A = require('../game/src/arenas.js');

const K = A.RW / 70; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const spot = (m) => { for (;;) { const a = rnd() * 7, r = Math.sqrt(rnd()) * (A.RW - 6), x = Math.sin(a) * r, z = Math.cos(a) * r; if (!A.inside(m, x, z, 2) && !A.pool(m, x, z, 1)) return [x, z]; } };

test('crates, boost pads and starting places are clear of walls and pools', () => {
  assert.equal(A.LIST.length, 5);
  for (const m of A.LIST) {
    assert.equal(m.spawns.length, 6, m.id);
    for (const p of [...m.crates.map(([x, z]) => ({ x, z })), ...m.pads, ...m.spawns]) {
      assert.ok(!A.inside(m, p.x, p.z, 3) && !A.pool(m, p.x, p.z, 2) && Math.hypot(p.x, p.z) < A.RW - 4, `${m.id} at ${p.x.toFixed()}, ${p.z.toFixed()}`);
    }
  }
});

test('a rival finds a way between any two places without touching a wall or a pool', () => {
  for (const m of A.LIST) for (let n = 0; n < 250; n++) {
    let [x, z] = spot(m), there = false; const [a, b] = spot(m);
    for (let k = 0; k < 220 && !there; k++) {
      const [u, w] = A.way(m, x, z, a, b), d = Math.hypot(u - x, w - z) || 1, s = Math.min(3, d); x += (u - x) / d * s; z += (w - z) / d * s;
      assert.ok(!A.inside(m, x, z, 1.2) && !A.pool(m, x, z), `${m.id}: hit something at ${x.toFixed()}, ${z.toFixed()}`);
      there = Math.hypot(a - x, b - z) < 2;
    }
    assert.ok(there, `${m.id}: never arrived`);
  }
});

test('walls stop shots and pools do not', () => {
  const ring = A.LIST.find((m) => m.id === 'ring'), foundry = A.LIST.find((m) => m.id === 'foundry');
  assert.ok(A.blocked(ring, 0, 36 * K, 0, 60 * K)); assert.ok(!A.blocked(ring, 26 * K, 26 * K, 45 * K, 45 * K));
  assert.ok(!A.blocked(foundry, -10 * K, 27 * K, 10 * K, 27 * K));
  const [x, z] = A.clear(ring, 0, 47 * K, 2.6); assert.ok(!A.inside(ring, x, z, 2.5));
});
