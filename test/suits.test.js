const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), D = require('../shared/suits.js'), M = require('../shared/market.js'), A = path.join(__dirname, '../game/assets');
test('25 race suits and 28 outfits, each with its own name and picture', () => {
  assert.equal(D.RACE.length, 25); assert.equal(D.OUTFITS.length, 28); assert.equal(new Set(D.LIST.map((q) => q.id)).size, 53); assert.equal(new Set(D.LIST.map((q) => q.name)).size, 53); assert.equal(new Set(D.OUTFITS.map((q) => q.i)).size, 28);
  for (const q of D.LIST) assert.ok(fs.existsSync(path.join(A, 'suits', `${q.kind}-${String(q.i).padStart(2, '0')}.webp`)), q.id);
});
test('every player has five race suits of their own: always the same, never all, and different from others', () => {
  const seen = new Set(), all = new Set(); for (let s = 0; s < 400; s++) { const f = D.five(s * 7919); assert.equal(new Set(f).size, 5); assert.deepEqual(f, D.five(s * 7919)); f.forEach((id) => { assert.equal(D.of(id).kind, 'race'); all.add(id); }); seen.add(f.slice().sort().join()); }
  assert.equal(all.size, 25, 'every suit reaches somebody'); assert.ok(seen.size > 390, 'two players seldom share the same five');
});
test('the season hands out the five, on the free row', () => { const got = []; for (let t = 1; t <= M.SEASON.tiers; t++) { if (M.reward(t).suit) got.push(M.reward(t).suit); assert.ok(!M.reward(t, true).suit); } assert.deepEqual(got, [1, 2, 3, 4, 5]); assert.ok(M.INSTEAD.suit > 0); });
test('five seasons give all twenty-five race suits, five in each, and then they come round again', () => {
  for (const seed of [0, 7, 991, 4294967295]) { const all = D.order(seed); assert.equal(new Set(all).size, 25); const got = []; for (let n = 1; n <= 5; n++) { const s = []; for (let t = 1; t <= M.SEASON.tiers; t++) { const r = M.reward(t, false, n); if (r.suit) s.push(all[r.suit - 1]); } assert.deepEqual(s, D.five(seed, n)); got.push(...s); } assert.deepEqual(got, all); assert.deepEqual(D.five(seed, 6), D.five(seed)); }
  // What players were promised before there were seasons of their own has not changed.
  assert.deepEqual([D.five(7), D.five(991)], [['redline', 'nightsteel', 'firestarter', 'mintrun', 'cloudblue'], ['nightsteel', 'firestarter', 'redoak', 'cloudblue', 'viper']]);
});
test('outfit prices climb with their rank', () => {
  const worth = (q) => q.cur === 'gems' ? M.worth(q.price, 'gems') : q.price, order = ['Rare', 'Epic', 'Legendary'];
  const coins = D.OUTFITS.filter((q) => q.cur === 'coins'), gems = D.OUTFITS.filter((q) => q.cur === 'gems'); for (const L of [coins, gems]) for (let i = 1; i < L.length; i++) assert.ok(L[i].price >= L[i - 1].price && order.indexOf(L[i].rank) >= order.indexOf(L[i - 1].rank), L[i].id); assert.ok(worth(gems.at(-1)) > worth(coins.at(-1)));
});
test('a damaged save is made safe', () => {
  const r = () => .5; for (const s of [null, 3, 'x', [], {}, { seed: -1 }, { seed: 'a', got: 5, on: {} }, { seed: 7, got: [null, 'nope', 'prism', 'prism', {}], on: 'sunking' }]) { const c = D.clean(s, r); assert.ok(Number.isInteger(c.seed) && c.seed >= 0); assert.equal(D.five(c.seed).length, 5); assert.equal(c.on, ''); assert.ok(c.got.every((id) => D.of(id))); }
  assert.deepEqual(D.clean({ seed: 7, got: ['prism', 'prism'], on: 'prism' }, r), { seed: 7, got: ['prism'], on: 'prism' }); const other = D.five(7, 3)[0]; assert.deepEqual(D.clean({ seed: 7, got: [other], on: other }, r), { seed: 7, got: [other], on: other }, 'a suit from a later season is kept');
});
test('every outfit has gloves of its own, and the race suits keep theirs', () => {
  const seen = new Set(); for (const q of D.OUTFITS) { const g = q.glove; assert.ok(g && ['plate', 'shell', 'pad', 'neon', 'open'].includes(g.k), q.id); for (const c of [g.c, g.p, g.t]) assert.ok(Number.isInteger(c) && c >= 0 && c <= 0xffffff, q.id); seen.add([g.c, g.p, g.t].join()); }
  assert.equal(seen.size, 28); assert.ok(D.RACE.every((q) => !q.glove));
});

test('what the others see on foot: a real driver and a real suit, or nothing', () => {
  const S = require('../shared/suits'), src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../game/src/drivers.js'), 'utf8'); const cast = [...src.slice(0, src.indexOf('const HELM')).matchAll(/\{ id: '(\w+)', name:/g)].map((m) => m[1]); assert.deepEqual(S.DRIVERS, cast);
  assert.equal(S.look('nova.sunking'), 'nova.sunking'); assert.equal(S.look('bear.'), 'bear'); assert.equal(S.look('bear.nonsense'), 'bear'); assert.equal(S.look('yuki.redline'), 'yuki.redline'); for (const q of [null, undefined, 7, {}, '', 'x.sunking', 'ace.sunking.<b>', 'ace.'.padEnd(99, 'a')]) assert.equal(S.look(q), undefined);
});

test('one outfit can be tried for nothing, once, and only for its hours', () => {
  const r = () => .5, T = D.TRIAL, now = 1e12, c = (s) => D.clean({ seed: 7, ...s }, r, now); assert.equal(D.of(T.id).kind, 'outfit'); assert.equal(T.ms, T.hours * 3600e3);
  assert.deepEqual(c({ on: T.id }), { seed: 7, got: [], on: '' }, 'not begun'); assert.deepEqual(c({ on: T.id, free: now + 1e6 }), { seed: 7, got: [], on: T.id, free: now + 1e6 });
  assert.deepEqual(c({ on: T.id, free: now - 1 }), { seed: 7, got: [], on: '', free: now - 1 }, 'over, and remembered'); assert.equal(c({ on: 'sunking', free: now + 1e6 }).on, '', 'no other outfit'); assert.deepEqual(c({ on: T.id, free: now + T.ms * 2 }), { seed: 7, got: [], on: '', free: 0 }, 'a longer one than there is'); assert.equal(c({ on: T.id, got: [T.id], free: 0 }).on, T.id, 'bought');
});
