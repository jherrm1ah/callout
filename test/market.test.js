const test = require('node:test'), assert = require('node:assert'), M = require('../shared/market.js'), K = require('../shared/skins.js'), A = require('../shared/arms.js');
const real = (r) => { if (r.car) assert.ok(r.car in M.CARS, r.car); if (r.skin && r.skin !== 1) assert.ok(K.of(r.skin), r.skin); if (r.gun) assert.ok(A.isWeapon(r.gun), r.gun); if (r.skill) assert.ok(A.isSkill(r.skill), r.skill); };
test('every season tier gives something that exists, on both rows', () => { for (let n = 1; n <= 8; n++) for (let t = 1; t <= M.SEASON.tiers; t++) for (const p of [false, true]) { const r = M.reward(t, p, n); assert.ok(r && Object.keys(r).length === 1); real(r); } assert.equal(M.reward(0), null); assert.equal(M.reward(31, true), null); });
test('the pass never pays for itself in gems, so gems keep their worth', () => { for (let n = 1; n <= 7; n++) { let g = 0; for (let t = 1; t <= M.SEASON.tiers; t++) for (const p of [false, true]) g += M.reward(t, p, n).gems || 0; assert.ok(g > 100 && g < M.SEASON.price, String(g)); } });
test('season by season: each has its own name, avatars, skins and weapon, and ends with a skin that nobody sells', () => {
  const L = M.SEASONS; assert.equal(L.length, 6); for (const k of ['name', 'line', 'gun', 'skin', 'top', 'sa']) assert.equal(new Set(L.map((q) => q[k])).size, L.length, k); const cars = L.flatMap((q) => [q.sa, q.sb, q.skin, q.top]); assert.equal(new Set(cars).size, cars.length, 'no skin in two seasons'); const avs = L.flatMap((q) => [q.fa, q.fb]); assert.equal(new Set(avs).size, avs.length);
  L.forEach((q, i) => { assert.deepEqual(M.reward(30, true, i + 1), { skin: q.top }); assert.deepEqual(M.reward(8, false, i + 1), { av: q.fa }); if (i) { const s = K.of(q.top); assert.equal(s.price, 0, q.top); assert.ok(s.line.includes(q.name)); } });
  // Nobody who is in the middle of the first season sees anything move.
  assert.deepEqual([2, 8, 10, 18, 20, 22].map((t) => M.reward(t)), [{ suit: 1 }, { av: 'lionheart' }, { skin: 'nightcamo' }, { av: 'redshield' }, { skin: 'ink' }, { suit: 5 }]); assert.deepEqual([10, 20, 30].map((t) => M.reward(t, true)), [{ gun: 'hornets' }, { skin: 'shatter' }, { skin: 'openline' }]);
  for (let n = 1; n < 9; n++) { const b = M.begins(n); assert.equal(M.season(b).n, n); assert.equal(M.season(b).from, b); } assert.equal(M.begins(2), '2027-02-01'); assert.equal(M.theme(7), L[0]); assert.ok(M.theme('junk').name);
});
test('seasons follow each other without a gap', () => { const a = M.season('2026-12-23'), b = M.season(a.to); assert.deepEqual([a.n, a.from, a.left], [1, '2026-12-21', 40]); assert.deepEqual([b.n, b.from, b.left], [2, a.to, 42]); assert.equal(M.season('2020-01-01').n, 1); assert.equal(M.season('nonsense').n, 1); });
test('the wheel lands as often as its printed odds say', () => { const n = M.SPIN.map(() => 0), T = 100000; for (let i = 0; i < T; i++) n[M.land((i + .5) / T)]++; n.forEach((c, i) => assert.ok(Math.abs(c / T - M.odds(i)) < .001)); assert.ok(Math.abs(M.SPIN.reduce((a, s, i) => a + M.odds(i), 0) - 1) < 1e-9); for (const r of [-1, 0, 1, 2, NaN]) assert.ok(M.SPIN[M.land(r)]); });
test('the racer of the week changes on Mondays', () => { const mon = M.racer('2026-12-21'), sun = M.racer('2026-12-27'), next = M.racer('2026-12-28'); assert.equal(mon.id, sun.id); assert.notEqual(sun.id, next.id); assert.deepEqual([mon.left, sun.left], [7, 1]); });
test('bundles hold real things and have their own names', () => { for (const b of M.BUNDLES) { assert.ok(b.price > 0 && b.has.length > 1); b.has.forEach(real); } assert.equal(new Set(M.BUNDLES.map((b) => b.id)).size, M.BUNDLES.length); });
test('nothing can be bought with real money yet', () => { assert.equal(M.PACKS.on, false); assert.throws(() => { 'use strict'; M.PACKS.on = true; }); });
test('a season remembers what was taken, and a new one starts empty', () => {
  const s = M.mine({ n: 1, pts: 460, pass: true, f: [1, 1, 99, 'x'], p: [] }, '2026-12-23'); assert.deepEqual(s, { n: 1, pts: 460, pass: true, f: [1], p: [] });
  assert.deepEqual(M.ready(s), [[1, true], [2, false], [2, true], [3, false], [3, true]]); assert.equal(M.ready({ ...s, pass: false }).length, 2);
  assert.deepEqual(M.mine(s, '2027-02-05'), { n: 2, pts: 0, pass: false, f: [], p: [] }); assert.deepEqual(M.ready(M.mine('junk', '2026-12-23')), []);
});
test('a bundle only charges for what is missing', () => {
  const b = M.bundle('gold'), v = (r) => r.coins || 1000; assert.equal(M.bundlePrice(b, v, () => false), b.price); assert.equal(M.bundlePrice(b, v, () => true), 0);
  const part = M.bundlePrice(b, v, (r) => !!r.skin); assert.ok(part > 0 && part < b.price); const s = M.bundle('starter'); assert.equal(M.bundlePrice(s, v, (r) => !r.coins), 0);
});
test('adverts are off, and an owned prize still pays something', () => { assert.equal(M.ADS.on, false); for (const k of ['skin', 'gun', 'skill', 'racer']) assert.ok(M.INSTEAD[k] > 0); });
test('cars are paid with gems, a few are there from the start, and nobody loses a car', () => {
  const ids = Object.keys(M.CARS), free = ids.filter((id) => !M.CARS[id]); assert.equal(ids.length, 16); assert.deepEqual(ids.slice().sort(), Object.keys(require('../shared/riftsim.js').CARS).sort());
  assert.ok(free.length === 3 && free.includes('concept')); for (const id of ids) assert.ok(!M.CARS[id] || M.CARS[id] >= 50 && M.CARS[id] <= 300);
  assert.deepEqual(M.cars(null, false), free); assert.deepEqual(M.cars(null, true), ids.filter((id) => !M.WON[id])); assert.deepEqual(M.cars([], true), free); assert.deepEqual(M.cars(['razor', 'nope', 7, 'razor'], false), [...free, 'razor']);
});
test('the strong weapons and skills cost gems, the rest coins', () => {
  const gems = (L) => L.filter((id) => A.cur(id) === 'gems').sort(); assert.deepEqual(gems(A.WEAPONS.map((w) => w.id)), ['cutter', 'hornets', 'needle']); assert.deepEqual(gems(Object.keys(A.SKILLS)), ['b8k', 'b8v', 'b8z', 'concept', 'veyronis']);
  for (const id of [...A.WEAPONS.map((w) => w.id), ...Object.keys(A.SKILLS)]) { const p = A.isWeapon(id) ? A.weapon(id).price : A.SKILLS[id]; if (p) assert.ok(A.cur(id) === 'gems' ? p < 200 : p >= 1000, id); }
  assert.equal(M.cut(130, .3, 'gems'), 90); assert.equal(M.cut(9000, .3), 6300); assert.equal(M.bundle('gold').cur, 'gems');
});

test('the Outrider is won in Cold Front, by everybody who finishes it, and no gems can buy it', () => {
  const at = []; for (let n = 1; n <= 12; n++) for (let t = 1; t <= M.SEASON.tiers; t++) for (const p of [false, true]) { const r = M.reward(t, p, n); if (r.car) at.push([n, t, p, r.car]); }
  assert.deepEqual(at, [[2, 30, false, 'outrider'], [8, 30, false, 'outrider']]); for (const [n, , , car] of at) assert.equal(M.theme(n), M.theme(M.WON[car]));
  const gems = (n) => { let s = 0; for (let t = 1; t <= 30; t++) s += M.reward(t, false, n).gems || 0; return s; }; for (let n = 1; n <= 6; n++) assert.equal(gems(n), 80, 'the same gems on the free row of every season');
  assert.ok(!M.cars(null, true).includes('outrider'), 'not handed out to those who played before'); assert.ok(!M.cars([], false).includes('outrider')); assert.ok(M.cars(['outrider'], false).includes('outrider'), 'and kept once it is won');
});
