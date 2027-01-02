'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const K = require('../shared/skins.js'), day = (n) => new Date(Date.UTC(2026, 11, 1 + n)).toISOString().slice(0, 10);

test('every skin is complete, has artwork, and its price fits its tier', () => {
  const art = fs.readFileSync(path.join(__dirname, '../game/src/skins.js'), 'utf8') + fs.readFileSync(path.join(__dirname, '../game/src/passskins.js'), 'utf8'), ids = new Set();
  for (const s of K.LIST) {
    assert.ok(!ids.has(s.id), s.id); ids.add(s.id); assert.ok(s.name && s.line && K.TIERS[s.tier], s.id); assert.equal(s.fin.length, 3); assert.equal(s.fx.length, 3);
    assert.ok(new RegExp(`\\b${s.id}\\b`).test(art), s.id + ' is drawn');
  }
  const top = (t) => Math.max(...K.SALE.filter((s) => s.tier === t).map((s) => s.price)), low = (t) => Math.min(...K.SALE.filter((s) => s.tier === t).map((s) => s.price));
  assert.ok(top('common') < low('rare') && top('rare') < low('epic') && K.SALE.every((s) => (s.cur === 'gems') === (s.tier === 'ultra')) && low('ultra') >= 100 && top('ultra') < require('../shared/mythic.js').COST[0]);
});

test('one offer a day, the same for everybody, and every skin gets its turn', () => {
  const seen = new Set(); let prev = '';
  for (let n = 0; n < K.SALE.length; n++) {
    const d = K.deal(day(n)), s = K.of(d.id); assert.deepEqual(d, K.deal(day(n))); assert.notEqual(d.id, prev); prev = d.id; seen.add(d.id);
    assert.ok(d.price < s.price && Math.abs(d.price / s.price - .7) < .05, `${d.id} ${d.price}`); assert.equal(K.price(d.id, day(n)), d.price); assert.equal(K.price(d.id), s.price);
  }
  assert.equal(seen.size, K.SALE.length); assert.ok(!seen.has('firstlight'), 'the login skin is never sold');
});

test('login rewards: one a day, a missed day costs nothing, and the week starts over', () => {
  let st = { d: '', n: 0 }; const avs = [], own = [], got = [];
  for (const n of [0, 1, 4, 5, 6, 20, 21, 22, 23, 24]) {
    const w = K.waiting(st, day(n)), p = K.pays(w.i, own, avs); assert.equal(w.i, got.length % 7); if (p.skin) own.push(p.skin); if (p.av) avs.push(p.av); got.push(p.skin || p.av || p.cr); st = { d: day(n), n: w.n + 1 };
    assert.equal(K.waiting(st, day(n)), null, 'only once a day');
  }
  assert.deepEqual(got, [300, 400, 'chequer', 500, 'halo', 800, 'firstlight', 300, 400, 500], 'a skin already owned pays coins instead');
  assert.ok(K.waiting(null, day(0)).i === 0 && K.waiting({}, day(0)).i === 0);
});
