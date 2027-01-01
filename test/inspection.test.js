// What the big inspection found, so that it stays fixed.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const W = require('../shared/riftworld'), R = require('../shared/riftsim'), PARTS = require('../shared/parts'), dir = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');

test('nobody on foot is pushed through a railing of the coast bridge and left standing in the air', () => {
  const world = W.build(), cars = [], KIND = ['vanta', 'razor', 'pulse', 'titan', 'b8v', 'b8k', 'ghost', 'sting']; for (let i = 0; i < 100; i++) cars.push({ id: i, name: 'P' + i, car: KIND[i % KIND.length], team: i / 4 | 0, human: false });
  const M = R.create({ seed: 9, squad: 4, route: 9 % world.routes.length, cars, world }), high = new Map(); let n = 0, longest = 0;
  while (M.t < 60) { M.tick(.05); M.drain(); if (++n % 4) continue; for (const c of M.cars) { const up = c.state === 'live' && c.foot > 0 && !c.air && c.y - W.floor(world, c.x, c.z, c.y + .5).y > 1.1, t = up ? (high.get(c.id) || 0) + .2 : 0; high.set(c.id, t); longest = Math.max(longest, t); } }
  assert.ok(longest < .9, 'somebody stood in the air for ' + longest.toFixed(1) + ' s');
});
test('leaving Riftfall gives the buttons of the next race back', () => {
  const s = read('game/src/riftfall.js'); assert.match(read('game/src/rifthud.js'), /body\.rift-see \.c/); assert.match(s, /classList\.remove\('arena-on', 'arena-tch', 'on-foot', 'rift-see'\)/);
});
test('no comment swallows the code behind it on a long line', () => {
  const bad = []; for (const d of ['game/src', 'shared', 'server']) for (const f of fs.readdirSync(path.join(dir, d))) if (f.endsWith('.js')) read(d + '/' + f).split('\n').forEach((l, i) => { const m = /[;{}]\s+\/\/ (.*)$/.exec(l); if (m && /[;}]\s*(for \(|if \(|const |let |[\w.]+\()|\bfor \(const/.test(m[1])) bad.push(f + ':' + (i + 1)); }); assert.deepStrictEqual(bad, []);
});
test('every gun that can aim has glass to look through: no iron sights', () => {
  for (const g of ['gatekeeper', 'blackscale', 'frostfang', 'goldmane', 'anvil', 'emberdrum', 'doorman', 'bulwark']) assert.match(read('shared/parts.js'), new RegExp(g + "[^\\n]*stock: \\{ sight: 'firefly' \\}"), g); assert.doesNotMatch(read('game/src/parts.js'), /AIM\.irons/); assert.ok(PARTS);
});
test('far off a body is drawn with a shorter list of the very same corners', () => {
  const s = read('game/src/smooth.js'); assert.match(s, /function person\(grp/); assert.match(s, /r\.setAttribute\(n, g\.attributes\[n\]\)/); assert.match(read('game/src/riftfall.js'), /w\.far\.end\(\)/);
});
