'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const G = require('../shared/ghost.js'), RV = require('../shared/rivals.js');

// A believable lap: once round a circle as long as the track.
function lap(map, secs, extra) {
  const L = G.TRACKS[map].len, n = Math.round(secs * G.HZ), r = L / 2 / Math.PI, pts = [];
  for (let i = 0; i <= n; i++) { const a = i / n * 2 * Math.PI; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return Object.assign({ map, ms: Math.round(n / G.HZ * 1000), car: 'concept', name: 'ACE', pts }, extra);
}

test('a lap survives the trip through a link', () => {
  for (let m = 0; m < G.TRACKS.length; m++) {
    const g = lap(m, G.TRACKS[m].len / 50), text = G.encode(g), back = G.decode(text);
    assert.ok(back, G.TRACKS[m].n); assert.match(text, /^[\w.~-]+$/); assert.ok(text.length < 1500, 'short enough to send: ' + text.length);
    assert.equal(back.ms, g.ms); assert.equal(back.map, m); assert.equal(back.pts.length, g.pts.length);
    back.pts.forEach((p, i) => assert.ok(Math.hypot(p[0] - g.pts[i][0], p[1] - g.pts[i][1]) < .5, 'point ' + i));
  }
});

test('laps nobody drove are refused', () => {
  const ok = G.encode(lap(0, 78)), bits = ok.split('.');
  for (const bad of ['', 'x', null, undefined, 5, {}, ok.slice(0, -30), ok + 'AAAA', '9' + ok.slice(1), G.V + '.99.' + bits.slice(2).join('.'), [bits[0], bits[1], '9000', ...bits.slice(3)].join('.'), 'A'.repeat(1e5)]) assert.equal(G.decode(bad), null, String(bad).slice(0, 40));
  assert.equal(G.decode(G.encode(lap(0, 18))), null, 'faster than any car');
  const half = lap(0, 78); half.pts = half.pts.slice(0, 180); half.ms = 35800; assert.equal(G.decode(G.encode(half)), null, 'half a lap');
  const evil = G.decode(G.encode(lap(0, 78, { name: '<img src=x>', car: '"><b>' }))); assert.ok(!evil || !/[<>"]/.test(evil.name + evil.car));
});

test('laps from before the tracks changed are told apart from broken ones', () => {
  const ok = G.encode(lap(0, 78)), was = '1' + ok.slice(1);
  assert.equal(G.decode(was), null); assert.equal(G.old(was), true); assert.equal(G.old(ok), false); assert.equal(G.old('nonsense'), false); assert.equal(G.old(undefined), false);
});

test('the ghost code knows the same tracks as the game', () => {
  const src = fs.readFileSync(path.join(__dirname, '../game/src/index.html'), 'utf8');
  for (const t of G.TRACKS) assert.ok(src.includes(t.n) || fs.readdirSync(path.join(__dirname, '../game/src')).some((f) => f.endsWith('.js') && fs.readFileSync(path.join(__dirname, '../game/src', f), 'utf8').includes(t.n)), t.n);
  const now = Date.now(), w = G.week(now); assert.ok(G.weekEnds(w) > now && G.weekEnds(w) - now <= 7 * 864e5); assert.equal(G.week(G.weekEnds(w)), w + 1); assert.ok(G.TRACKS[G.weekMap(w)]);
});

test('every track is as long as the ghost code says', () => {
  const T = require('../game/vendor/three.min.js'), src = fs.readFileSync(path.join(__dirname, '../game/src/tracks.js'), 'utf8'), w = {}, maps = [{}, {}, {}, {}, {}];
  new Function('window', 'MAPS', src.replace(/\bTRACKS\b/g, (t, i) => (src[i - 1] === '.' ? t : 'window.TRACKS')))(w, maps); ['coast', 'mesa', 'alpine', 'tokyo', 'redwood', 'railyard', 'pyramid'].forEach((k, i) => {
    const c = new T.CatmullRomCurve3(w.TRACKS[k].map((p) => new T.Vector3(...p)), true, 'centripetal'); c.arcLengthDivisions = 1200;
    assert.ok(Math.abs(c.getLength() - G.TRACKS[i].len) < 2, `${k}: ${c.getLength()}`);
  });
});

test('rivals remember, without giving their bluff away', () => {
  const now = Date.now(), d = 864e5, h = (outcome, ago) => ({ rival: 'HARLOW', outcome, choice: 'bluff', at: now - ago * d });
  assert.equal(RV.heat('HARLOW', [], now), 0); assert.ok(!RV.memoryLine('HARLOW', [], now)); assert.ok(!RV.memoryLine('ROURKE', [h('busted', 1)], now));
  const one = RV.memoryLine('HARLOW', [h('busted', 1), h('busted', 1)], now); assert.ok(one); assert.ok(RV.heat('HARLOW', [h('busted', 1), h('busted', 1)], now) > 0);
  assert.ok(RV.heat('HARLOW', Array.from({ length: 40 }, () => h('busted', 1)), now) <= 3);
});
