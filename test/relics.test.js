// The old machines on both maps: where they stand, and that nothing goes through them.
const test = require('node:test'), assert = require('node:assert'), W = require('../shared/riftworld.js'); require('../shared/harrow.js');
for (const [id, n] of [['island', 10], ['harrow', 5]]) test('old machines: ' + id, () => {
  const w = id === 'harrow' ? (W.use('harrow'), W.build()) : W.build(); assert.strictEqual(w.relics.length, n); const S = w.solids.filter((s) => s.k === 'relic');
  for (const r of w.relics) {
    const c = Math.cos(r.ry), s = Math.sin(r.ry), P = (u, v) => [r.x + u * c + v * s, r.z - u * s + v * c], mine = S.filter((q) => Math.hypot(q.x - r.x, q.z - r.z) < 8); assert.ok(mine.length >= 1, r.t);
    const road = w.roadAt(r.x, r.z); assert.ok(!road.q || road.d > road.q.w + 3, r.t + ' stands on a road');
    for (const k of ['crates', 'stations', 'recalls', 'gates', 'halls']) for (const q of w[k]) assert.ok(Math.hypot(q.x - r.x, q.z - r.z) > 11, r.t + ' stands on one of the ' + k);
    for (const [u, v] of [[0, 0], [1, 3], [-1, -3]]) { let [x, z] = P(u, v); const y = w.height(x, z); for (let k = 0; k < 8; k++) [x, z] = W.push(w, x, z, y, 1.1); assert.ok(mine.every((q) => q.y > y + 1.4 || W.dist(q, x, z) > .9), 'a car stays inside ' + r.t); }
    const [ax, az] = P(-9, 0), [bx, bz] = P(9, 0), y = r.y + 1.2; assert.ok(W.blocked(w, ax, y, az, bx, y, bz), 'one sees through ' + r.t); const hit = W.strike(w, ax, y, az, bx, y, bz); assert.ok(hit && hit.t < .5, 'a shot goes through ' + r.t);
    for (const s1 of [-1, 1]) for (const v of [-3, 3]) assert.ok(Math.abs(w.height(...P(s1 * 2, v)) - r.y) < 1.1, r.t + ' hangs in the air');
  }
});
