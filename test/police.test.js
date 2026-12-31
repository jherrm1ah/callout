// The police of Police Chase try harder with every star (HEAT in game/src/police.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../game/src/police.js'), 'utf8'), HEAT = new Function('return ' + src.match(/const HEAT = (\[[\s\S]*?\]);/)[1])();

test('every star is harder than the one before, in every way there is', () => {
  assert.strictEqual(HEAT.length, 6); for (let s = 2; s <= 5; s++) { const a = HEAT[s - 1], b = HEAT[s]; for (const k of ['n', 'top', 'acc', 'last', 'sway', 'hit', 'grab']) assert.ok(b[k] > a[k], `${k} at ${s}`); for (const k of ['every', 'side', 'slot']) assert.ok(b[k] < a[k], `${k} at ${s}`); assert.ok(b.ahead >= a.ahead); assert.ok(b.last < b.every); }
  for (let s = 4; s <= 5; s++) assert.ok(HEAT[s].back < HEAT[s - 1].back && HEAT[s].sting > HEAT[s - 1].sting); assert.ok(HEAT[5].block < HEAT[4].block); assert.strictEqual(HEAT[1].n, 1); assert.strictEqual(HEAT[2].ahead, 0); assert.ok(HEAT[3].ahead > 0);
});
