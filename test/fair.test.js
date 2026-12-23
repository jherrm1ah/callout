const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const F = require('../shared/fair'), L = require('../shared/level');
const all = (n) => Object.fromEntries(Object.keys(F.PARTS).map((k) => [k, n]));

test('a normal setup plays like its own level, all the way up', () => {
  for (let n = 1; n <= L.TOP; n++) {
    let up = {}, left = F.normal(n) - 3, k = 0; const P = Object.keys(F.PARTS);      // spend what is normal, one step at a time
    while (left > .5 && k < 27) { const q = P[k % 9]; if (left >= F.PARTS[q]) { up[q] = (up[q] || 0) + 1; left -= F.PARTS[q]; } k++; }
    const r = F.rate({ lvl: n, car: 'auron', up }); assert.ok(Math.abs(r.power - n) < 1.2, `level ${n} plays like ${r.power}`); assert.equal(F.chance(r.over), 0);
  }
});
test('level 10 with everything is sometimes sent up to much higher levels, and not every time', () => {
  const r = F.rate({ lvl: 10, car: 'vanta', up: all(3), myth: 5 }); assert.ok(r.power >= 24 && r.power <= 30, 'plays like ' + r.power);
  let up = 0; for (let k = 0; k < 1000; k++) { const s = F.seek(r, k / 1000); if (s.up) { up++; assert.equal(s.at, r.power); } else assert.equal(s.at, 10); }
  assert.ok(up >= 600 && up <= 800, up + ' of 1000');
  const half = F.rate({ lvl: 10, car: 'auron', up: all(1) }); assert.ok(half.over < r.over / 3 && half.power > 10 && half.power < 15);
});
test('a Mythic alone moves nobody far, and weapons only count with guns', () => {
  const a = F.rate({ lvl: 10, car: 'auron' }), b = F.rate({ lvl: 10, car: 'auron', myth: 5 }); assert.ok(b.power > a.power && b.power - a.power <= 3);
  assert.equal(F.rate({ lvl: 10, arms: 6 }).power, F.rate({ lvl: 10 }).power); assert.ok(F.rate({ lvl: 10, arms: 6 }, true).power > F.rate({ lvl: 10 }, true).power);
});
test('winning lifts somebody, losing lowers them, and it never runs away', () => {
  let f = 0; for (let k = 0; k < 50; k++) f = F.after(f, 1, 2); assert.ok(f > 3 && f <= 5); for (let k = 0; k < 50; k++) f = F.after(f, 4, 4); assert.ok(f < -3 && f >= -5); assert.equal(F.after(0, 1, 1), 0);
  assert.ok(F.rate({ lvl: 20, form: 5 }).power > F.rate({ lvl: 20, form: -5 }).power);
});
test('the search gets wider while somebody waits, and takes anybody in the end', () => {
  let was = 0; for (let s = 0; s <= 40; s++) { assert.ok(F.reach(s) >= was); was = F.reach(s); } assert.ok(F.reach(0) <= 6 && F.reach(30) > L.TOP + 10);
});
test('nonsense from a stranger is harmless', () => {
  for (const s of [null, 7, {}, { lvl: 'x', up: 'y', car: 'constructor', form: NaN }, { lvl: 1e9, up: { engine: 1e9, foo: 3 }, arms: -4, myth: 99, form: 1e9 }]) { const r = F.rate(s, true); assert.ok(r.power >= 1 && r.power <= L.TOP + 10 && Number.isFinite(r.over), JSON.stringify(r)); }
  assert.deepEqual(F.clean({ up: { foo: 3, engine: 9 } }).up, { engine: 3 });
});
test('every car in the game has its place, and the ones that pull harder never rank lower', () => {
  const src = fs.readFileSync(path.join(__dirname, '../game/src/index.html'), 'utf8'), B = eval('(' + src.match(/BASE=(\{concept:.*?\}\})/)[1] + ')'), pull = (k) => B[k].t * (B[k].f || 3.9) / B[k].m;
  assert.deepEqual(Object.keys(F.CARS).sort(), Object.keys(B).sort()); const by = Object.keys(B).sort((a, b) => pull(a) - pull(b));
  for (let k = 1; k < by.length; k++) assert.ok(F.CARS[by[k]] >= F.CARS[by[k - 1]], by[k - 1] + ' and ' + by[k]);
});
