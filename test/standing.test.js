const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
global.window = global; (0, eval)(fs.readFileSync(path.join(__dirname, '../game/src/standing.js'), 'utf8'));
const KEYS = ['x', 'z', 'Hy', 'Hr', 'Cy', 'Cp', 'Cr', 'Ny', 'Np', 'Nr'];

test('standing: the loop closes and nothing in it jumps', () => {
  let a = STANDING.at(-1 / 60, {}); assert.deepEqual(Object.keys(a).sort(), KEYS.slice().sort());
  for (let t = 0; t < STANDING.LONG * 2 + 1; t += 1 / 60) { const b = STANDING.at(t, {}); for (const k of KEYS) { assert.ok(Number.isFinite(b[k])); assert.ok(Math.abs(b[k] - a[k]) < (k[0] === 'N' ? .12 : .05), `${k} at ${t.toFixed(2)}: ${a[k]} to ${b[k]}`); } a = b; }
});
test('standing: the weight goes over both feet and the hips stay over them; the four places to put a foot down lie inside the loop', () => {
  let lo = 0, hi = 0; for (let t = 0; t < STANDING.LONG; t += .05) { const m = STANDING.at(t, {}); lo = Math.min(lo, m.x); hi = Math.max(hi, m.x); assert.ok(Math.abs(m.z) < .08); }
  assert.ok(lo < -.05 && lo > -.2 && hi > .05 && hi < .2, `${lo} ${hi}`); assert.equal(STANDING.JOINS.length, 4); STANDING.JOINS.forEach((j, i, J) => assert.ok(j >= 0 && j < STANDING.LONG && (!i || j > J[i - 1] + 1)));
});
