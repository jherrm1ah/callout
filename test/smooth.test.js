// The automatic quality control, driven by a pretend phone.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');

// ms(level, sharpness, effects) is how long this phone takes to draw a frame.
function phone(ms, secs) {
  let T = 1000, ratio = 1.5, kept = {};
  const w = {
    gfx: 2, cap: 1.5, res: 1.5, garage: null, run: true, count: 0, bots: [], cam: { position: {} }, THREE: { Vector3: class {} }, performance: { now: () => T },
    R: { capabilities: { isWebGL2: true }, getPixelRatio: () => ratio, setPixelRatio: (q) => { ratio = q; } }, fx: { user: true, forced: false, slow: false },
    localStorage: { getItem: (k) => kept[k] || null, setItem: (k, q) => { kept[k] = q; } }, document: { hidden: false, getElementById: () => null }, Math, WeakMap, Map, Set,
  };
  w.window = w; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../game/src/smooth.js'), 'utf8'), w);
  const seen = []; let prev = -1;
  while (T < 1000 + secs * 1000) { T += ms(ratio, !w.fx.slow); w.smooth.frame(); if (w.smooth.level !== prev) { prev = w.smooth.level; seen.push(prev); } }
  return { seen, level: prev, ratio, effects: !w.fx.slow, last: ms(ratio, !w.fx.slow) };
}
const screen = (hz, draw) => (q, f) => Math.ceil(draw(q, f) / (1000 / hz) - 1e-6) * 1000 / hz;    // a frame waits for the screen

test('a fast phone keeps the full picture', () => {
  const p = phone(screen(60, () => 9), 60); assert.deepEqual(p.seen, [0]); assert.ok(p.effects && p.ratio === 1.5);
});
test('a slower phone settles at a smooth level and stays there', () => {
  const p = phone(screen(60, (q, f) => 3 + q * q * 8 + (f ? 9 : 0)), 150);
  assert.ok(p.last < 17, `still ${p.last} ms`); assert.ok(p.seen.length <= p.level + 1, 'went back and forth: ' + p.seen);
});
test('a phone held at 30 frames a second by its battery saver keeps its picture', () => {
  const p = phone(() => 33.3, 40); assert.equal(p.level, 0); assert.ok(p.effects);
});
