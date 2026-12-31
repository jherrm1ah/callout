const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../game/src/banner.js'), 'utf8');
/** The banners of a player whose phone holds this. */
function player(box, w = {}) { w.PICS = { banners: 'b.webp' }; const c = { window: w, PICS: w.PICS, get WALLET() { return w.WALLET; }, get BADGE() { return w.BADGE; }, load: (k) => box[k] === undefined ? null : box[k], save: (k, v) => { box[k] = v; }, gDraw() {}, document: { getElementById: () => null }, Math, JSON }; vm.runInNewContext(src, c); return w.BANNER; }
test('every player gets three different ones of the twenty at random, and keeps them', () => {
  const seen = new Set(), hands = new Set(); for (let i = 0; i < 600; i++) { const box = {}, got = [...player(box).st.got]; assert.equal(new Set(got).size, 3); assert.ok(got.every((n) => Number.isInteger(n) && n >= 0 && n < 20)); assert.deepEqual([...player(box).st.got], got); got.forEach((n) => seen.add(n)); hands.add([...got].sort().join()); }
  assert.equal(seen.size, 20); assert.ok(hands.size > 380, 'few players have the same three: ' + hands.size);
  for (const bad of ['6', 'x', '', 'null', '{"got":[3,3,99,-1,"a",1.5],"sel":99}', null]) { const b = player({ 'apex-banner': bad }); assert.equal(new Set(b.st.got).size, 3); assert.ok(b.st.got.includes(b.now())); }
});
test('only your own can be put up, and Ten Star goes up by itself once', () => {
  const box = {}, w = {}, b = player(box, w), g = [...b.st.got], other = [...Array(20).keys()].find((n) => !g.includes(n)); assert.equal(b.wear(other), false, 'not drawn'); assert.equal(b.wear('ten'), false); assert.equal(b.wear(g[2]), true); assert.equal(player(box).now(), g[2]);
  w.BADGE = { has: () => true }; assert.equal(b.now(), 'ten'); assert.equal(b.list().length, 4); assert.equal(b.wear(g[1]), true); assert.equal(b.now(), g[1]); assert.equal(player(box, w).now(), g[1]); assert.equal(b.wear('ten'), true); assert.equal(b.now(), 'ten');
});
test('premium ones are only bought, never drawn, and stay', () => {
  const box = {}, w = { WALLET: { n: 90, have() { return this.n; }, take(c, p) { assert.equal(c, 'gems'); if (this.n < p) return false; this.n -= p; return true; } } }, b = player(box, w); assert.equal(b.shop().length, 65); assert.equal(b.wear(60), false);
  assert.equal(b.buy(60), 0); assert.equal(w.WALLET.n, 50); assert.equal(b.now(), 60); assert.equal(b.buy(60), -1); assert.equal(b.buy(b.st.got[0]), -1); assert.equal(b.buy(500), -1); assert.equal(b.buy(22), 0); assert.equal(b.buy(23), 30); assert.equal(w.WALLET.n, 10);
  const again = player(box, w); assert.deepEqual([...again.st.own], [60, 22]); assert.equal(again.now(), 22); assert.equal(again.shop().length, 63); for (const n of [21, 37, 44, 45, 47, 69, 40, 42, 52, 56, 57, 58, 59, 63, 67]) { assert.ok(!again.shop().includes(n)); assert.equal(again.buy(n), -1); }
});
test('every banner has a name of its own', () => {
  const b = player({}), all = [...b.FREE, ...b.shop()], n = all.map(b.name); assert.equal(n.length, 85); assert.ok(n.every(Boolean)); assert.equal(new Set(n).size, 85); assert.equal(b.name(39), 'Silver Scope'); assert.equal(b.name(65), 'Blue Streak'); assert.equal(b.name(99), 'Jade Arc'); assert.equal(b.name(40), '');
});
