'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const E = require('../shared/event.js'), K = require('../shared/skins.js'), Q = require('../shared/daily.js'), day = (n) => new Date(Date.UTC(2026, 11, 21 + n)).toISOString().slice(0, 10);

test('there is always one event, two weeks long, and they take turns', () => {
  assert.equal(E.at(day(0)).e.id, 'drop'); assert.equal(E.at(day(0)).left, 14); assert.equal(E.at(day(13)).left, 1); assert.equal(E.at(day(14)).e.id, 'iron'); assert.equal(E.at(day(28)).e.id, 'night'); assert.equal(E.at(day(42)).e.id, 'drop');
  assert.equal(E.at('2020-01-01').n, 0); assert.ok(E.at('rubbish').e);
});
test('three tasks a day, never the same three two days running, and all six come up', () => {
  for (let n = 0; n < 42; n++) { const a = E.tasks(day(n)).map((t) => t[0]), b = E.tasks(day(n + 1)).map((t) => t[0]); assert.equal(a.length, 3); assert.notDeepEqual(a, b); }
  for (const e of E.EVENTS) { assert.equal(e.tasks.length, 6); assert.equal(new Set(e.tasks.map((t) => t[0])).size, 6); for (const k of [0, 1]) assert.equal(e.tasks.filter((_, i) => i % 2 === k).reduce((a, t) => a + t[3], 0), 90, e.id + ': every day is worth the same'); }
});
test('the last reward can be reached with days to spare, and it is a skin nobody sells', () => {
  const top = E.TRACK[E.TRACK.length - 1][0], perDay = 90 + E.ALLBONUS; assert.ok(top / perDay < 9, 'under nine full days'); E.TRACK.forEach((t, i) => assert.ok(!i || t[0] > E.TRACK[i - 1][0]));
  assert.equal(new Set(E.EVENTS.map((e) => e.skin)).size, 3); for (const e of E.EVENTS) { const s = K.of(e.skin); assert.ok(s && s.price === 0, e.skin); assert.ok(!K.SALE.includes(s)); }
  assert.deepEqual(E.reward(1, 7), { skin: E.EVENTS[1].skin }); assert.equal(E.reward(0, 99), null); assert.ok(E.TRACK.reduce((a, t) => a + (t[1].gems || 0), 0) <= 50, 'gems keep their worth');
});
test('tasks count, pay once, and all three pay a little more', () => {
  const s = E.mine(null, day(0)); assert.deepEqual(E.tasks(day(0)).map((t) => t[0]), ['rift1', 'wreck2', 'rift5']); assert.equal(E.hear(s, 'near').moved, false);
  E.hear(s, 'wreck'); assert.deepEqual(s.p, [0, 1, 0]); let r = E.hear(s, 'wreck'); assert.equal(r.done[0][0], 'wreck2'); assert.equal(s.tok, 30); E.hear(s, 'wreck'); assert.equal(s.tok, 30);
  r = E.hear(s, 'finish', { id: 'riftfall', place: 9 }); assert.equal(s.tok, 55); assert.equal(r.all, false); r = E.hear(s, 'finish', { id: 'riftfall', place: 2 }); assert.equal(r.all, true); assert.equal(s.tok, 100);
  assert.deepEqual(E.ready(s), [0, 1]); s.got.push(0); assert.deepEqual(E.ready(s), [1]);
});
test('a new day empties the tasks, a new event empties everything, rubbish does no harm', () => {
  const s = { n: 0, tok: 200, got: [0, 0, 77], d: day(3), p: [1, 1, 1], all: true }; assert.deepEqual(E.mine(s, day(3)), { n: 0, tok: 200, got: [0], d: day(3), p: [1, 1, 1], all: true });
  assert.deepEqual(E.mine(s, day(4)), { n: 0, tok: 200, got: [0], d: day(4), p: [0, 0, 0], all: false }); assert.deepEqual(E.mine(s, day(14)), { n: 1, tok: 0, got: [], d: day(14), p: [0, 0, 0], all: false });
  assert.deepEqual(E.mine('junk', day(1)).p, [0, 0, 0]); assert.equal(E.mine({ n: 0, tok: -5, d: day(0), p: ['x', 99, null] }, day(0)).tok, 0);
});
test('every GO button leads to an event that exists', () => {
  const src = ['modes', 'quick', 'trial', 'highway', 'police', 'drag', 'career', 'grandprix', 'riftfall'].map((f) => fs.readFileSync(path.join(__dirname, `../game/src/${f}.js`), 'utf8')).join('\n');
  for (const [id, go] of [...E.EVENTS.flatMap((e) => e.tasks.map((t) => [t[0], t[4]])), ...Q.ALL.map((m) => [m[0], m[5]])]) assert.ok(go && (src.includes(`['${go}', `) || src.includes(`'${go}': () =>`)), `${id} leads to ${go}`);
});
