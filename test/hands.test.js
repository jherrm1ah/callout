// What a driver carries on foot: fair against each other and against the cars, and what is saved stays sane.
const test = require('node:test'), assert = require('node:assert'), H = require('../shared/hands'), A = require('../shared/arms');
test('names, ids and prices are complete, and only one is free', () => {
  assert.equal(new Set(H.ITEMS.map((w) => w.id)).size, H.ITEMS.length); assert.deepEqual(H.ITEMS.filter((w) => !w.price).map((w) => w.id), [H.FREE]);
  for (const w of H.ITEMS) { assert.ok(w.name && w.what && w.line && !A.isWeapon(w.id)); if (w.price) assert.ok(w.cur === 'gems' ? w.price < 200 : w.price >= 1000, w.id); for (const v of Object.values(H.bars(w))) assert.ok(v > 0 && v <= 1); }
});
test('money buys another feel, not a stronger gun, and no gun on foot beats the one on a car', () => {
  const base = H.pace(H.of(H.FREE)), car = A.pace(A.weapon('rattler'));
  for (const w of H.ITEMS) { const p = H.pace(w); assert.ok(p < car, w.id); if (w.kind === 'blade') { assert.ok(p / base < 1.75 && w.reach < 5, w.id); continue; } assert.ok(p / base > .85 && p / base < 1.5, `${w.id} ${p / base}`); if (p / base > 1.2) assert.ok(w.reach < 40, w.id); const per = w.n * w.hit / w.use; assert.ok(per > .8 && per < 1.1, w.id); }
  for (const w of H.ITEMS) assert.ok(w.hit <= 40 && w.hit > 0);
});
test('one tap is three cuts, the last the hardest and the slowest; together a little better than one plain hit after another', () => {
  assert.equal(H.COMBO.length, 6); const [hit, time] = [0, 1].map((k) => H.COMBO.reduce((n, c) => n + c[k], 0)); assert.ok(hit / time > 1 && hit / time < 1.15, `${hit / time}`);
  for (const i of [0, 3]) for (const c of H.COMBO.slice(i, i + 2)) assert.ok(c[0] < H.COMBO[i + 2][0] && c[1] < H.COMBO[i + 2][1]);
  const base = H.pace(H.of(H.FREE)); for (const w of H.ITEMS) if (w.kind === 'blade') { assert.ok(H.pace(w) * hit / time / base < 1.76, w.id); assert.ok(w.hit * Math.max(...H.COMBO.map((c) => c[0])) <= 40); }
});
test('saved things are cleaned', () => {
  assert.deepEqual(H.clean(null), { got: ['sentry'], on: 'sentry' }); assert.deepEqual(H.clean({ got: ['redvow', 'redvow', 'nuke', 4], on: 'redvow' }), { got: ['sentry', 'redvow'], on: 'redvow', two: 'sentry' });
  assert.equal(H.clean({ got: ['redvow', 'wasp'], on: 'wasp', two: 'redvow' }).two, 'redvow'); for (const two of ['wasp', 'nuke', 'goldmane', 7]) assert.equal(H.clean({ got: ['redvow', 'wasp'], on: 'wasp', two }).two, 'redvow', 'never the same twice, never one that is not owned');
  assert.equal(H.clean({ got: ['slugger'], on: 'slugger', tint: { slugger: 3 } }).tint, undefined);   // no colours to pick any more
  assert.equal(H.clean({ got: [], on: 'redvow' }).on, 'sentry'); assert.equal(H.of('nuke').id, 'sentry');
});
test('a weapon taken out of the game cannot be owned or found', () => {
  const P = require('../shared/riftpool'), gone = H.ITEMS.filter((w) => w.off).map((w) => w.id), kinds = Object.values(P.KINDS).flat(); assert.deepEqual(gone, ['longwatch']);
  for (const id of gone) { assert.deepEqual(H.clean({ got: [id, 'wasp'], on: id, two: id }), { got: ['sentry', 'wasp'], on: 'sentry', two: 'wasp' }); assert.ok(!kinds.includes(id)); }
});
