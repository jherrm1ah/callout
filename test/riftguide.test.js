const test = require('node:test'), assert = require('node:assert/strict');
const D = require('../shared/riftguide');
const S = (o) => Object.assign({ live: true, ride: false, open: false, go: false, foot: 0, hp: 1, kits: 1, heal: false, out: 0, lock: false, ammo: true, fire: false, ready: false, foe: 999, crates: 0, box: 120, two: false, swapped: false, slow: false, husk: 1e9, reach: 7, time: 20 }, o);
const run = (g, s, sec = .1, key) => { let r = null; for (let t = 0; t < sec - 1e-9; t += .1) r = g.tick(.1, s, key); return r; };

test('the guide leads through a first match and says nothing twice', () => {
  const g = D.create(null, 0); let r = run(g, S({ live: false, ride: true })); assert.equal(r.id, 'drop'); assert.equal(r.glow, ''); r = run(g, S({ live: false, ride: true, open: true })); assert.equal(r.glow, 'drop');
  r = run(g, S({})); assert.ok(r.nice); r = run(g, S({}), 2); assert.equal(r.id, 'crate'); assert.match(r.text, /120 m/); r = run(g, S({ crates: 1, two: true })); assert.ok(r.nice);
  r = run(g, S({ crates: 1, two: true }), 2); assert.equal(r.id, 'swap'); r = run(g, S({ crates: 1, two: true, lock: true })); assert.equal(r.id, 'fire'); run(g, S({ crates: 1, two: true, lock: true, fire: true })); r = run(g, S({ crates: 1, two: true }), 2); assert.equal(r.id, 'swap');
  run(g, S({ crates: 2, two: true, swapped: true })); assert.equal(run(g, S({ crates: 2, two: true, swapped: true }), 2), null); for (const id of ['drop', 'crate', 'fire', 'swap']) assert.ok(g.known.includes(id));
  const h = D.create(g.known, 1); assert.equal(run(h, S({ live: false, ride: true, open: true })), null);
});
test('what is pressing comes first and stays: the ring, then the way back to the car', () => {
  const g = D.create(null, 0); assert.equal(run(g, S({})).id, 'crate'); assert.equal(run(g, S({ out: 90 }), D.LONG + 5).id, 'zone'); assert.ok(run(g, S({ out: 0 })).nice);
  assert.equal(run(g, S({ foot: 19, husk: 30 }), 2), null); let r = run(g, S({ foot: 9, husk: 30 })); assert.equal(r.aim, 'husk'); assert.equal(r.glow, ''); r = run(g, S({ foot: 8, husk: 3 })); assert.equal(r.glow, 'door'); assert.equal(run(g, S({ foot: 8, husk: 3 }), .1, (k) => k === 'door' ? 'C' : '').text, 'Press C to get in'); assert.ok(run(g, S({ foot: 0 })).nice);
});
test('a tip that is ignored goes away, comes back a few times, and then never again', () => {
  const g = D.create(null, 0); let shown = 0, on = false; for (let i = 0; i < 3000; i++) { const r = g.tick(.1, S({})); if (r && !on) shown++; on = !!r; } assert.equal(shown, D.TIMES); assert.ok(g.known.includes('crate'));
});
test('whoever has played before there was a guide gets none, and it can be turned off', () => {
  assert.ok(D.create(null, D.KNOWS).over); assert.ok(!D.create([], 50).over); assert.deepEqual(D.create(['drop', 'nonsense', 7], 0).known, ['drop']); const g = D.create(null, 0); run(g, S({})); g.stop(); assert.equal(run(g, S({ out: 50 })), null); assert.ok(g.over);
});
