const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../game/src/banner.js'), 'utf8');
/** The banner of a player whose phone holds this. */
function player(box, won) { const w = { PICS: { banners: 'b.webp' } }; if (won) w.BADGE = { has: () => true }; const c = { window: w, PICS: w.PICS, load: (k) => box[k] === undefined ? null : box[k], save: (k, v) => { box[k] = v; }, gDraw() {}, document: { getElementById: () => null }, Math }; vm.runInNewContext(src, c); return w.BANNER; }
test('every player gets one of the twenty at random and keeps it', () => {
  const seen = new Set(); for (let i = 0; i < 600; i++) { const box = {}, n = player(box).mine(); assert.ok(Number.isInteger(n) && n >= 0 && n < 20); assert.equal(player(box).mine(), n); seen.add(n); } assert.equal(seen.size, 20);
  for (const bad of ['20', '-1', 'x', '', '1.5', null]) { const box = { 'apex-banner': bad }, n = player(box).mine(); assert.ok(n >= 0 && n < 20); assert.equal(box['apex-banner'], String(n)); }
});
