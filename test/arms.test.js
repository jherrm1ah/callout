// Weapons and skills in the Market: fair against each other, and what is saved stays sane.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const A = require('../shared/arms');

test('every weapon does about the harm of the free one, for the same drum', () => {
  const base = A.pace(A.weapon('rattler'));
  for (const w of A.WEAPONS) { const p = A.pace(w) / base, per = w.n * w.hit / w.use; assert.ok(p > .8 && p < 1.45, `${w.id} pace ${p.toFixed(2)}`); assert.ok(per > .8 && per < 1.35, `${w.id} per bullet ${per.toFixed(2)}`); }
  for (const w of A.WEAPONS) if (A.pace(w) / base > 1.2) assert.ok(w.reach < 45, `${w.id} is stronger but not short`);
});
test('names, prices and ids are complete and different', () => {
  assert.equal(new Set(A.WEAPONS.map((w) => w.id)).size, A.WEAPONS.length); assert.equal(A.WEAPONS.filter((w) => !w.price).length, 1);
  for (const w of A.WEAPONS) { assert.ok(w.name && w.what && w.line && w.unit && w.snd); for (const v of Object.values(A.bars(w))) assert.ok(v > 0 && v <= 1); }
});
test('every skill for sale is one the arena knows, and every car skill is for sale', () => {
  const s = fs.readFileSync(path.join(__dirname, '../game/src/stadium.js'), 'utf8'), at = s.indexOf('const SK = {'), known = [...s.slice(at, s.indexOf('};', at)).matchAll(/^\s+(\w+): \{ n:/gm)].map((m) => m[1]).sort();
  assert.deepEqual(Object.keys(A.SKILLS).sort(), known); assert.equal(known.length, 12);
});
test('saved things are cleaned: nothing unknown, nothing twice, always the machine gun', () => {
  assert.deepEqual(A.clean(null), { w: ['rattler'], s: [], fresh: [] });
  assert.deepEqual(A.clean({ w: ['needle', 'needle', 'nuke', 5], s: ['razor', 'toString', 'razor'], fresh: ['razor', 'x'] }), { w: ['rattler', 'needle'], s: ['razor'], fresh: ['razor'] });
  assert.equal(A.weapon('nuke').id, 'rattler'); assert.equal(A.shots(A.weapon('needle'), 40), 2); assert.equal(A.shots(A.weapon('rattler'), 40), 40);
});
