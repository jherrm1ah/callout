'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const Q = require('../shared/daily.js');

test('three missions a day, one of each kind, and they change', () => {
  const seen = new Set(); let same = 0, prev = '';
  for (let k = 0; k < 120; k++) {
    const day = Q.dayOf(new Date(2026, 11, 1 + k, 12)), a = Q.pick(day), ids = a.map((m) => m[0]);
    assert.equal(a.length, 3); a.forEach((m, g) => assert.ok(Q.GROUPS[g].includes(m))); assert.deepEqual(Q.pick(day).map((m) => m[0]), ids);
    if (ids.join() === prev) same++; prev = ids.join(); ids.forEach((i) => seen.add(i));
  }
  assert.equal(same, 0, 'never the same three two days running'); assert.equal(seen.size, Q.ALL.length, 'every mission comes up: ' + Q.ALL.filter((m) => !seen.has(m[0])).map((m) => m[0]));
  assert.ok(Q.pick('rubbish').length === 3);
});

test('missions count the right things', () => {
  const by = Object.fromEntries(Q.ALL.map((m) => [m[0], m[4]]));
  assert.equal(by.win1('finish', { won: true }), 1); assert.equal(by.win1('finish', { won: false }), 0); assert.equal(by.win1('near', {}), 0);
  assert.equal(by.duel1('finish', { won: true, rivals: 5 }), 0); assert.equal(by.duel1('finish', { won: true, rivals: 1 }), 1);
  assert.equal(by.nitro20('nitro', { s: 1.5 }), 1.5); assert.equal(by.chase1('finish', { id: 'police', escaped: false }), 0); assert.equal(by.clean1('finish', { id: 'drag', clean: true }), 0);
});

test('the dispatcher only shows care when lying', () => {
  const src = fs.readFileSync(path.join(__dirname, '../game/src/police.js'), 'utf8'), get = (n) => eval(new RegExp(`const ${n} = (\\[[^\\]]*\\])`).exec(src)[1]);
  for (const l of get('TRUE_')) { assert.doesNotMatch(l, /safety/i); assert.match(l, /\{s\}/); assert.match(l, /\{o\}/); }
  for (const l of get('LIE')) { assert.match(l, /for your own safety/i); assert.match(l, /\{s\}/); assert.match(l, /\{o\}/); }
});

test('the chase city is one closed loop with room to turn', () => {
  const src = fs.readFileSync(path.join(__dirname, '../game/src/chasekit.js'), 'utf8'), P = eval(/const PTS = (\[[\s\S]*?\n {2}\]);/.exec(src)[1]);
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), all = P.map((p, i) => gap(p, P[(i + 1) % P.length])), len = all.reduce((a, b) => a + b, 0);
  assert.ok(len > 4800 && len < 5400, `length ${len}`); assert.ok(Math.max(...all) < 60, 'no jump between points');
  for (let i = 0; i < P.length; i++) for (let j = i + 12; j < P.length && i + P.length - j > 12; j++) assert.ok(gap(P[i], P[j]) > 60, `points ${i} and ${j} are too close`);
});
