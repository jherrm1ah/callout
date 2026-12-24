const test = require('node:test'), assert = require('node:assert/strict'), A = require('../shared/avatars'), R = require('../shared/riftsim'), M = require('../shared/market'), E = require('../shared/event'), S = require('../shared/skins'), V = require('../shared/rivals');
const me = (o) => Object.assign({ drivers: ['ace'], got: [], rank: 0 }, o);

test('every reward card can really be got, and says where', () => {
  const given = new Set(); for (let t = 1; t <= M.SEASON.tiers; t++) for (const p of [false, true]) { const r = M.reward(t, p); if (r.av) { given.add(r.av); assert.equal(p, false, 'never behind the pass'); assert.ok(A.of(r.av).from.endsWith(`tier ${t}`), r.av); } }
  E.EVENTS.forEach((e, n) => { const r = E.TRACK.map((_, i) => E.reward(n, i)).filter((q) => q.av); assert.equal(r.length, 1); assert.equal(r[0].av, e.av); assert.ok(A.of(e.av).from.includes(e.name)); given.add(e.av); }); S.WEEK.forEach((w) => w.av && given.add(w.av));
  assert.deepEqual([...given].sort(), A.LIST.filter((a) => a.kind === 'gift').map((a) => a.id).sort()); assert.deepEqual(A.LIST.filter((a) => a.kind === 'rank').map((a) => a.from), R.RANKS.slice(1).map((_, i) => i + 1), 'one for every rank after the first');
});
test('who may use what', () => {
  assert.ok(A.has('rookie', me())); assert.ok(A.has('ace', me())); assert.ok(!A.has('nova', me())); assert.ok(A.has('nova', me({ drivers: ['ace', 'nova'] }))); assert.ok(!A.has('dawn', me())); assert.ok(A.has('dawn', me({ got: ['dawn'] }))); assert.ok(!A.has('hunter', me({ rank: 1 }))); assert.ok(A.has('hunter', me({ rank: 2 }))); assert.ok(!A.has('kane', me({ got: ['kane'], rank: 6 }))); assert.ok(!A.has('nobody', me()));
});
test('a face for every name, and only known ones travel', () => {
  for (const n of Object.keys(V.RIVALS)) assert.equal(A.of(A.face(n)).kind, 'rival', n); assert.equal(A.face('OKORO'), A.face('okoro')); assert.ok(new Set(['OKORO', 'REYES', 'STRAND', 'IBARRA', 'HOLT', 'MARLOW', 'FINCH', 'ASHBY', 'QUADE', 'SLOANE'].map(A.face)).size > 4); for (const n of ['', null, undefined, 'constructor']) assert.ok(A.of(A.face(n)));
  assert.equal(A.clean('phantom'), 'phantom'); for (const x of ['kane', '<img>', null, 7, {}, ['ace'], 'constructor', undefined]) assert.equal(A.clean(x), undefined);
});
