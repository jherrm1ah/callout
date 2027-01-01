const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const W = require('../shared/riftworld'), R = require('../shared/riftsim'), ARMS = require('../shared/arms'), src = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('nobody ever has less than no ammunition', () => {
  const ids = Object.keys(R.CARS), world = W.build(); let low = 0, shots = 0;
  for (const seed of [3, 4]) {
    const fast = ARMS.WEAPONS.map((w) => w.id || w.k || w).filter((k) => ARMS.weapon(k).cd < .11); assert.ok(fast.length, 'there are guns faster than one shot of a rival'); const M = R.create({ seed, squad: 1, world: { ...world }, cars: Array.from({ length: 60 }, (_, i) => ({ id: i, name: 'D' + i, car: ids[i % ids.length], team: i, human: false })) });
    while (!M.over && M.t < 200) { M.tick(.05); for (const e of M.drain()) if (e.t === 'shot') shots++; for (const c of M.cars) { if (c.state === 'live' && c.weapon !== fast[0]) { c.weapon = fast[0]; c.ammo = ARMS.weapon(fast[0]).use * 7; } } for (const c of M.cars) low = Math.min(low, c.ammo); }
  }
  assert.ok(shots > 500, `they did shoot: ${shots}`); assert.strictEqual(low, 0);
});

test('the game has a store even where the browser refuses one', () => {
  const text = src('game/src/loader.js'), shim = text.slice(0, text.indexOf('// Runs first')); assert.ok(shim.includes('localStorage'));
  const window = {}; Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } }); vm.runInNewContext(shim, { window, Object, String });
  const s = window.localStorage; assert.strictEqual(s.getItem('apex-a'), null); assert.strictEqual(s.getItem('getItem'), null); s.setItem('apex-a', 5); assert.strictEqual(s.getItem('apex-a'), '5'); assert.deepStrictEqual(Object.keys(s), ['apex-a']); s.removeItem('apex-a'); assert.strictEqual(s.getItem('apex-a'), null); assert.strictEqual(Object.keys(s).length, 0);
  const real = { getItem: () => 'kept' }, w2 = { localStorage: real }; vm.runInNewContext(shim, { window: w2, Object, String }); assert.strictEqual(w2.localStorage, real, 'a store that works is left alone');
});

test('a phone is not told which keys to press in Stadium Battle', () => {
  const line = src('game/src/stadium.js').split('\n').find((l) => l.includes("['up', 'gas']")); assert.ok(/window\.CONTROLS && !\(typeof touch !== 'undefined' && touch\)/.test(line));
});
