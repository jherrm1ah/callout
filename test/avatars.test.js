const test = require('node:test'), assert = require('node:assert/strict'), A = require('../shared/avatars'), R = require('../shared/riftsim'), M = require('../shared/market'), E = require('../shared/event'), S = require('../shared/skins'), V = require('../shared/rivals'), L = require('../shared/level');
const me = (o) => Object.assign({ got: [], level: 1, career: 0, rank: 0 }, o), kind = (k) => A.LIST.filter((a) => a.kind === k);

test('every reward card can really be got, and says where', () => {
  for (const q of M.SEASONS.slice(1)) for (const id of [q.fa, q.fb]) { const a = A.of(id), p = M.AVATARS[id]; assert.ok(a && a.kind === 'shop' && p[1] === 'coins', id + ': also in the Market, and never a premium one'); }
  const given = new Set(); for (let t = 1; t <= M.SEASON.tiers; t++) for (const p of [false, true]) { const r = M.reward(t, p); if (r.av && p) assert.equal(A.of(r.av).kind, 'shop', 'what the pass gives can be had without it too'); else if (r.av) { given.add(r.av); assert.ok(A.of(r.av).from.endsWith(`tier ${t}`), r.av); } }
  E.EVENTS.forEach((e, n) => { const r = E.TRACK.map((_, i) => E.reward(n, i)).filter((q) => q.av); assert.equal(r.length, 1); assert.equal(r[0].av, e.av); assert.ok(A.of(e.av).from.includes(e.name)); given.add(e.av); }); S.WEEK.forEach((w) => w.av && given.add(w.av));
  assert.deepEqual([...given].sort(), kind('gift').map((a) => a.id).sort());
});
test('levels, the career and the ranks each hand out theirs, one at a time', () => {
  const from = (k) => kind(k).map((a) => a.from).sort((a, b) => a - b);
  assert.deepEqual(from('rank'), [2, 5]); assert.deepEqual(from('career'), [1, 2, 5, 6], 'the others are premium now, or gone');
  const lv = from('level'); assert.equal(new Set(lv).size, lv.length); assert.ok(lv[0] === 2 && lv[lv.length - 1] <= L.TOP); assert.ok(lv.every((n, i) => !i || n - lv[i - 1] <= 10), 'never long without a new one');
});
test('the Market: every avatar has a price, forty-nine of them in coins, the plain rest 10 or 15 gems, the thirty premium ones 30 to 50', () => {
  assert.deepEqual(kind('shop').map((a) => a.id).sort(), Object.keys(M.AVATARS).sort()); const P = Object.values(M.AVATARS); assert.equal(P.filter((p) => p[1] === 'coins').length, 49); for (const k of ['hornedone', 'hornedlord']) assert.deepEqual(M.AVATARS[k], [15, 'gems']); assert.equal(M.AVATARS.crimsonhood[0], M.worth(15, 'gems'));
  for (const [n, cur] of P) assert.ok(cur === 'coins' ? n >= 500 && n <= 2000 : cur === 'gems' && [10, 15, 30, 40, 50].includes(n)); const pre = Object.values(M.PREMIUM).flatMap((l) => l.split(' ')); assert.equal(new Set(pre).size, 30); for (const k of Object.keys(M.AVATARS)) assert.equal(pre.includes(k), M.AVATARS[k][1] === 'gems' && M.AVATARS[k][0] >= 30, k);
});
test('no name twice, and every card on its sheet', () => {
  assert.equal(new Set(A.LIST.map((a) => a.id)).size, A.LIST.length); assert.equal(new Set(A.LIST.map((a) => a.name)).size, A.LIST.length); assert.ok(kind('free').length >= 5);
  for (const a of A.LIST) { assert.ok(a.i < A.ACROSS[a.sheet] * A.ROWS[a.sheet], a.id); assert.match(A.place(a), /^[\d.]+% [\d.]+%\/\d+% \d+% no-repeat$/); }
});
test('who may use what', () => {
  assert.ok(A.has('coder', me())); assert.ok(!A.has('ghost', me())); assert.ok(A.has('ghost', me({ got: ['ghost'] }))); assert.ok(!A.has('icefang', me({ rank: 1 }))); assert.ok(A.has('icefang', me({ rank: 2 })));
  assert.ok(!A.has('cybereye', me({ level: 19 }))); assert.ok(A.has('cybereye', me({ level: 20 }))); assert.ok(!A.has('shadowwolf', me({ career: 5 }))); assert.ok(A.has('shadowwolf', me({ career: 6 }))); assert.ok(!A.has('foxfire', me({ level: 60, career: 6, rank: 6 }))); assert.ok(A.has('foxfire', me({ got: ['foxfire'] }))); assert.ok(!A.has('viking', me({ level: 60 })));
  assert.ok(!A.has('kane', me({ got: ['kane'], rank: 6 }))); assert.ok(!A.has('nobody', me()));
});
test('a face for every name, and only known ones travel', () => {
  for (const n of Object.keys(V.RIVALS)) assert.ok(A.of(A.RIVAL[n.toLowerCase()]) && A.face(n) === A.RIVAL[n.toLowerCase()], n); assert.equal(A.face('OKORO'), A.face('okoro')); assert.ok(new Set(['OKORO', 'REYES', 'STRAND', 'IBARRA', 'HOLT', 'MARLOW', 'FINCH', 'ASHBY', 'QUADE', 'SLOANE'].map(A.face)).size > 6); for (const n of ['', null, undefined, 'constructor']) assert.ok(A.of(A.face(n)));
  assert.equal(A.clean('bluereaper'), 'bluereaper'); for (const x of ['kane', '<img>', null, 7, {}, ['ace'], 'constructor', undefined]) assert.equal(A.clean(x), undefined);
});
test('nobody loses a card that is gone: another one stands in for it', () => {
  const cost = (k) => M.worth(...M.AVATARS[k]); assert.equal(Object.keys(A.OLD).length, 78); for (const [a, b] of Object.entries(A.OLD)) { assert.equal(A.of(a), null, a); assert.ok(A.of(b), b); assert.equal(A.clean(a), b); assert.equal(A.clean(b), b); }
  const sold = Object.keys(A.OLD).filter((k) => A.of(A.OLD[k]).kind === 'shop'), all = A.renew(sold, cost); assert.equal(all.length, sold.length, 'as many as before'); assert.deepEqual(A.renew(all, cost), all, 'and once only');
  for (const k of sold) assert.ok(M.AVATARS[A.OLD[k]][1] === 'coins' || M.AVATARS[A.OLD[k]][0] < 30 || A.EARNED[A.OLD[k]], k + ' stands for no premium card'); for (const k of Object.keys(A.EARNED)) assert.ok(M.AVATARS[k][0] >= 30);
  const two = A.renew(['amethystdragon', 'crimsondragon', 'halo', 'pearl', 'amethystdragon', 7, 'nonsense'], cost); assert.deepEqual(two.slice(0, 2), ['amethystdragon', 'halo']); assert.equal(two.length, 3); assert.ok(cost(two[2]) >= 1500);
  assert.equal(A.SHEETS.legends.length, 50); assert.equal(A.SHEETS.shadows.length, 50); assert.equal(A.LIST.length, 111);
});
