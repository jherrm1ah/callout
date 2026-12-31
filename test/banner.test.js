const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../game/src/banner.js'), 'utf8');
/** The banners of a player whose phone holds this. */
function player(box, w = {}) { w.PICS = { banners: 'b.webp' }; const c = { window: w, PICS: w.PICS, get BADGE() { return w.BADGE; }, load: (k) => box[k] === undefined ? null : box[k], save: (k, v) => { box[k] = v; }, gDraw() {}, document: { getElementById: () => null }, Math, JSON }; vm.runInNewContext(src, c); return w.BANNER; }
test('every player gets three different ones of the twenty at random, and keeps them', () => {
  const seen = new Set(), hands = new Set(); for (let i = 0; i < 600; i++) { const box = {}, got = [...player(box).st.got]; assert.equal(new Set(got).size, 3); assert.ok(got.every((n) => Number.isInteger(n) && n >= 0 && n < 20)); assert.deepEqual([...player(box).st.got], got); got.forEach((n) => seen.add(n)); hands.add([...got].sort().join()); }
  assert.equal(seen.size, 20); assert.ok(hands.size > 380, 'few players have the same three: ' + hands.size);
  for (const bad of ['6', 'x', '', 'null', '{"got":[3,3,99,-1,"a",1.5],"sel":99}', null]) { const b = player({ 'apex-banner': bad }); assert.equal(new Set(b.st.got).size, 3); assert.ok(b.st.got.includes(b.now())); }
});
test('only your own can be put up, and Ten Star goes up by itself once', () => {
  const box = {}, w = {}, b = player(box, w), g = [...b.st.got], other = [...Array(20).keys()].find((n) => !g.includes(n)); assert.equal(b.wear(other), false); assert.equal(b.wear('ten'), false); assert.equal(b.wear(g[2]), true); assert.equal(player(box).now(), g[2]);
  w.BADGE = { has: () => true }; assert.equal(b.now(), 'ten'); assert.equal(b.list().length, 4); assert.equal(b.wear(g[1]), true); assert.equal(b.now(), g[1]); assert.equal(player(box, w).now(), g[1]); assert.equal(b.wear('ten'), true); assert.equal(b.now(), 'ten');
});
