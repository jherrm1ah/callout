// The weather of a Riftfall match: everybody with the same match number gets the same, and clear sky stays the most common.
// And the sounds of the place: every one of them must stay finite and within bounds, a filter gone wild is a blast in the ear.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = (f) => fs.readFileSync(path.join(__dirname, '../game/src', f), 'utf8'), WD = require('../shared/riftworld.js');

test('the sky comes from the number of the match alone', () => {
  const line = src('riftmap.js').split('\n').find((l) => l.includes('const skyOf =')), skyOf = new Function('hash', line + ';return skyOf;')(WD.hash), n = {};
  for (let k = 0; k < 6000; k++) { const s = skyOf(k * 7919); n[s] = (n[s] || 0) + 1; assert.equal(s, skyOf(k * 7919)); }
  assert.deepEqual(Object.keys(n).sort(), ['clear', 'mist', 'rain', 'sunset']);
  assert.ok(n.clear > 2300 && n.clear < 3300, 'clear ' + n.clear); for (const k in n) assert.ok(n[k] > 500, k + ' ' + n[k]);
  assert.ok(skyOf(undefined) && skyOf(-5) && skyOf(4294967295));
});

test('no sound of the place runs wild', () => {
  const window = { RIFTWORLD: WD }; vm.runInNewContext(src('rifthear.js'), { window, RIFTWORLD: WD, audio() {}, Math, Float32Array, Map, Object });
  const H = window.RIFTHEAR; assert.ok(H);
  for (const k of [...H.kinds.loops, ...H.kinds.calls, ...H.kinds.steps]) { const d = H.make(k); let top = 0; for (const v of d) { if (!Number.isFinite(v)) assert.fail(k + ' is not a number'); top = Math.max(top, Math.abs(v)); } assert.ok(top > .05 && top < 12, k + ' peak ' + top); }
});

// The sounds are made on another thread, which gets the text of a function and nothing else: it must not lean on anything outside.
test('the sound workshops stand on their own', () => {
  for (const [file, end, rate, kinds] of [['gun.js', '  const { MAKE } = workshop();', 24000, (w) => Object.keys(w.MAKE)], ['rifthear.js', '  const { raw, LOOPS, CALLS, STEPS } = workshop();', 22050, (w) => [...Object.keys(w.LOOPS), ...Object.keys(w.CALLS), ...Object.keys(w.STEPS)].map((k) => k in w.LOOPS ? k : k + '1')]]) {
    const t = src(file), a = t.indexOf('  function workshop() {'), b = t.indexOf(end); assert.ok(a > 0 && b > a, file);
    const w = vm.runInNewContext('(' + t.slice(a, b).trim() + ')()', {}); assert.ok(kinds(w).length > 10);
    for (const k of kinds(w)) { const d = w.make(k, rate); let top = 0; for (const v of d) { if (!Number.isFinite(v)) assert.fail(file + ' ' + k + ' is not a number'); top = Math.max(top, Math.abs(v)); } assert.ok(top > .01 && top < 4, `${file} ${k} peak ${top}`); }
  }
});
