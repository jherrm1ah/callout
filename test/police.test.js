// The police of Police Chase try harder with every star (HEAT in game/src/police.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../game/src/police.js'), 'utf8'), HEAT = new Function('return ' + src.match(/const HEAT = (\[[\s\S]*?\]);/)[1])();

test('every star is harder than the one before, in every way there is', () => {
  assert.strictEqual(HEAT.length, 11); for (let s = 2; s <= 5; s++) { const a = HEAT[s - 1], b = HEAT[s]; for (const k of ['n', 'top', 'acc', 'last', 'sway', 'hit', 'grab']) assert.ok(b[k] > a[k], `${k} at ${s}`); for (const k of ['every', 'side', 'slot']) assert.ok(b[k] < a[k], `${k} at ${s}`); assert.ok(b.ahead >= a.ahead); assert.ok(b.last < b.every); }
  for (let s = 4; s <= 5; s++) assert.ok(HEAT[s].back < HEAT[s - 1].back && HEAT[s].sting > HEAT[s - 1].sting); assert.ok(HEAT[5].block < HEAT[4].block); assert.strictEqual(HEAT[1].n, 1); assert.strictEqual(HEAT[2].ahead, 0); assert.ok(HEAT[3].ahead > 0);
});

test('from five to ten it still gets harder, step by small step, and the checkpoints open fire at seven', () => {
  for (let s = 6; s <= 10; s++) { const a = HEAT[s - 1], b = HEAT[s]; for (const k of ['top', 'acc', 'last', 'sway', 'hit', 'grab', 'sting']) assert.ok(b[k] > a[k], `${k} at ${s}`); for (const k of ['every', 'side', 'slot', 'back', 'block']) assert.ok(b[k] < a[k], `${k} at ${s}`); assert.ok(b.n >= a.n && b.ahead >= a.ahead); assert.ok(b.last < b.every && b.back > 0); if (s > 7) assert.ok(b.fire > a.fire); }
  for (let s = 1; s <= 10; s++) assert.strictEqual(!!HEAT[s].fire, s >= 7);
});

test('there is a time for every one of the ten stars, and the friend who plays the police is shown all ten', () => {
  const nums = (file, re) => JSON.parse('[' + fs.readFileSync(path.join(__dirname, '../game/src', file), 'utf8').match(re)[1] + ']');
  for (const L of [nums('police.js', / STAR = \[([^\]]*)\]/), nums('duo.js', /WHEN = \[([^\]]*)\]/)]) { assert.strictEqual(L.length, 11); for (let s = 2; s <= 10; s++) assert.ok(L[s] > L[s - 1], `star ${s}`); }
  assert.strictEqual(nums('police.js', /TRAFFIC = \[([^\]]*)\]/).length, 11); assert.match(fs.readFileSync(path.join(__dirname, '../game/src/duo.js'), 'utf8'), /stars: num\(c\[0\], 1, 10\)/);
});
