const test = require('node:test'), assert = require('node:assert'), L = require('../shared/level.js');
test('levels start where the ones before them end', () => {
  for (let n = 1; n < L.TOP; n++) { assert.equal(L.from(n) + L.need(n), L.from(n + 1)); assert.equal(L.level(L.from(n)).n, n); assert.equal(L.level(L.from(n + 1) - 1).n, n); }
  assert.deepEqual([L.level(L.from(L.TOP)).n, L.level(1e12).n, L.level(1e12).max], [L.TOP, L.TOP, true]);
});
test('broken numbers are level one, never an error', () => { for (const v of [undefined, null, NaN, -5, 'x', {}]) assert.equal(L.level(v).n, 1); assert.equal(L.earn(null), 0); });
test('every event earns something, and doing better earns more', () => {
  const e = (place) => L.earn({ rivals: 5, place }); assert.ok(e(1) > e(2) && e(2) > e(3) && e(3) > e(4) && e(6) > 0);
  assert.ok(L.earn({ rivals: 0 }) > 0 && L.earn({ rivals: 0, escaped: true }) > L.earn({ rivals: 0 })); assert.ok(L.earn({ rivals: 5, place: 1, ko: 1e9 }) <= 120);
});
test('beating a rival for the first time is worth double, losing to one is not', () => {
  assert.equal(L.earn({ rivals: 1, place: 1, won: true, first: true }), 200); assert.equal(L.earn({ rivals: 1, place: 1, won: true }), 100); assert.equal(L.earn({ rivals: 1, place: 2, won: false, first: true }), L.earn({ rivals: 1, place: 2 }));
});
test('the rivals only ever get harder, a little at a time', () => {
  let a = L.hard(1); for (let n = 2; n <= L.TOP; n++) { const b = L.hard(n); assert.ok(b.pace >= a.pace && b.harm >= a.harm && b.think <= a.think); assert.ok(b.pace - a.pace < .008 && b.harm - a.harm < .04); a = b; }
});
test('level ten is the game as it was', () => { const h = L.hard(10); for (const k of ['pace', 'harm', 'think']) assert.ok(Math.abs(h[k] - L.EVEN[k]) < 1e-9); });
test('an old player starts higher, but not at the hard end', () => { assert.equal(L.level(L.start(0, 0)).n, 1); assert.ok(L.level(L.start(20, 10)).n > 5); assert.equal(L.level(L.start(9999, 9999)).n, 12); });
