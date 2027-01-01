// The sounds the game is played with: every one that is asked for is in the file, what a button is for is told from what stands on it, and the zone warns in time.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), bin = fs.readFileSync(path.join(ROOT, 'game/assets/sounds.bin')), n = bin.readUInt32LE(0), head = JSON.parse(bin.subarray(4, 4 + n)), src = (f) => fs.readFileSync(path.join(ROOT, 'game/src', f), 'utf8');
function tunes() {
  const heard = [], g = { heard, setTimeout: () => 0, AudioContext: function () {}, ASSETS: { get: async () => null }, localStorage: { getItem: () => null, setItem() {} }, document: { hidden: false, addEventListener() {}, getElementById: () => null }, addEventListener() {}, setInterval() {}, performance, Math, GUN: { own: (k) => heard.push(k) }, console }; g.window = g; vm.runInNewContext(src('tunes.js'), g); return g;
}
test('the file is whole, and holds every sound by name that the aliens, the boots, the clicks and the zone ask for', () => {
  let end = 0; for (const L of Object.values(head)) for (const [at, len] of L) { assert.ok(len > 300); end = Math.max(end, at + len); } assert.strictEqual(4 + n + end, bin.length); assert.ok(bin.length < 1500e3);
  for (const k of ['tap', 'page', 'back', 'pick', 'deny', 'go', 'win', 'won', 'blast', 'siren', 'wall', 'pulse', 'slide', 'land', 'rustle', 'step', 'stepgrass', 'stepsnow', 'gravel', 'shot', 'cannon', 'scatter', 'rail', 'rasp', 'roar', 'gurgle', 'wail', 'shriek', 'groan', 'spat', 'bolt', 'splash', 'stomp', 'claw', 'sizzle', 'tick', 'whack', 'shatter', 'kill', 'chip', 'plink', 'zip', 'rocket', 'flame', 'beam', 'crunch', 'slam', 'empty', 'heli', 'war', 'tank', 'tracks', 'ship', 'load', 'shell']) assert.ok(head[k] && head[k].length, k);
});
test('no name is asked for that neither was recorded nor can be made', () => {
  const made = new Set([...src('gun.js').matchAll(/^\s{4}([a-z0-9]+)[:(]/gim)].map((m) => m[1])), asked = new Set(); for (const f of ['riftfall.js', 'beasts.js', 'launcher.js', 'raidview.js', 'tunes.js']) for (const m of src(f).matchAll(/(?:GU|GUN)\.own\('([a-z0-9]+)'/g)) asked.add(m[1]);
  const text = src('gun.js'); for (const k of asked) assert.ok(head[k] || made.has(k) || new RegExp(`\\b${k}\\s*[:(]`).test(text), k);
});
test('what a button is for', () => {
  const { TUNES } = tunes(), b = (t, o = {}) => TUNES.kind({ textContent: t, disabled: !!o.off, getAttribute: () => o.l || null, closest: () => o.nav || null });
  assert.strictEqual(b('DEPLOY', { nav: 1 }), 'go'); assert.strictEqual(b('VAULT', { nav: 1 }), 'page'); assert.strictEqual(b('×'), 'back'); assert.strictEqual(b('Close'), 'back'); assert.strictEqual(b('', { l: 'Close' }), 'back'); assert.strictEqual(b('Equip'), 'pick'); assert.strictEqual(b('Buy', { off: 1 }), 'deny'); assert.strictEqual(b('Ranked'), 'tap');
});
test('the zone: a siren as it closes, a beat each second for the last ten before, and one for whoever stands outside', () => {
  const { ALARM, heard } = tunes(), c = { state: 'live', hp: 100, max: 100 }; let out = false; const M = { zone: { i: 1, still: true, t: 14 }, outside: () => out };
  for (; M.zone.t > 0; M.zone.t -= .1) ALARM.tick(M, c, .1); assert.strictEqual(heard.length, 10); assert.ok(heard.every((k) => k === 'pulse')); heard.length = 0; ALARM.zone({ k: 'close', i: 1 }, M, c); assert.ok(heard.includes('siren')); heard.length = 0; M.zone = { i: 1, still: false, t: 30 };
  for (let i = 0; i < 50; i++) ALARM.tick(M, c, .1); assert.strictEqual(heard.length, 0); out = true; for (let i = 0; i < 50; i++) ALARM.tick(M, c, .1); assert.ok(heard.length >= 5 && heard.length <= 7); heard.length = 0; c.hp = 20; for (let i = 0; i < 50; i++) ALARM.tick(M, c, .1); assert.ok(heard.length >= 7); c.state = 'out'; heard.length = 0; ALARM.tick(M, c, 5); assert.strictEqual(heard.length, 0);
});
test('what came down on the valley stands clear of the roads, the ways out and the landing places', () => {
  const W = require('../shared/riftworld.js'); require('../shared/harrow.js'); const was = W.id; W.use('harrow'); const w = W.build(), P = w.props; for (const [k, least] of [['pod', 8], ['hive', 25], ['downed', 2], ['tower', 10], ['drop', 8], ['net', 6]]) assert.ok((P[k] || []).length >= least, `${k} ${(P[k] || []).length}`);
  for (const k of ['pod', 'hive', 'downed', 'tower', 'drop', 'net']) for (const q of P[k]) { const r = w.roadAt(q.x, q.z); assert.ok(!r.q || r.q.in || r.d > r.q.w + 1.5, k + ' on a road'); assert.ok(w.exits.every((e) => Math.hypot(e.x - q.x, e.z - q.z) > 45), k + ' at a way out'); assert.ok(w.fields.every(([a, b]) => Math.hypot(a - q.x, b - q.z) > 40), k + ' where we land'); assert.ok(w.height(q.x, q.z) > 2, k + ' in the water'); } if (was) W.use(was);
});
test('whoever wins hears it, in every mode, and nobody else does', () => {
  const t = src('tunes.js'), r = src('riftfall.js'); assert.ok(/what === 'finish' && o && o\.won\) win\(\)/.test(t)); assert.ok(r.includes("H.msg('RIFTBORN!'")); assert.ok(r.includes('TUNES.win(false)'), 'the radio speaks over the brass, not over the shout');
  assert.ok(head.win.length === 1 && head.won.length === 1 && head.blast.length === 2);
});
test('every gun on foot has a sound of its own, and every sound is there in more than one version', () => {
  const H = require('../shared/hands'), b = fs.readFileSync(path.join(ROOT, 'game/assets/shots.bin')), n = b.readUInt32LE(0), h = JSON.parse(b.subarray(4, 4 + n).toString()), seen = new Set(), guns = H.ITEMS.filter((w) => w.kind !== 'blade'); let end = 0;
  for (const w of guns) { assert.ok(h[w.rec] && h[w.rec].length > 1, w.id); for (const [at, len] of h[w.rec]) { const s = b.subarray(4 + n + at, 4 + n + at + len).toString('latin1'); assert.ok(!seen.has(s), w.id + ' sounds like another'); seen.add(s); } }
  assert.strictEqual(new Set(guns.map((w) => w.rec)).size, guns.length); for (const k of ['magout', 'magin', 'bolt', 'dry', 'rack', 'turn']) assert.strictEqual(h[k].length, 1);
  for (const L of Object.values(h)) for (const [at, len] of L) end = Math.max(end, at + len); assert.strictEqual(4 + n + end, b.length); assert.ok(b.length < 1.3e6);
});
test('the lobby shuffles its music: the favourites oftenest, none left out, and what is not in the build is never asked for', () => {
  const g = tunes(), T = g.TUNES; g.ASSETS.has = (k) => k !== 'theme3'; const n = {}; let run = 0, was = ''; for (let i = 0; i < 300; i++) { const k = T.draw(); n[k] = (n[k] || 0) + 1; run = k === was ? run + 1 : 1; was = k; assert.ok(run < 3); } assert.deepEqual(n, { theme: 100, theme2: 200 });
  const h = tunes(), U = h.TUNES; h.ASSETS.has = () => true; const m = {}; for (let i = 0; i < 500; i++) { const k = U.draw(); m[k] = (m[k] || 0) + 1; } assert.deepEqual(m, { theme: 100, theme2: 200, theme3: 200 });
  for (const k of ['theme', 'theme2', 'theme3', 'theme4']) assert.ok(fs.existsSync(path.join(ROOT, 'game/assets', k + '.bin')), k);
});
test('music from the Market is heard only by who bought it, and can play alone', () => {
  const D = require('../shared/market'), g = tunes(), T = g.TUNES; g.ASSETS.has = () => true; for (const q of D.SONGS) { assert.ok(q.price > 0 && T.SONGS[q.file].buy && q.name); assert.ok(!T.songs().includes(q.file)); T.only(q.file); assert.strictEqual(T.alone, ''); T.give(q.file); assert.ok(T.songs().includes(q.file)); T.only(q.file); assert.deepEqual([...T.songs()], [q.file]); T.only(''); assert.ok(T.songs().length > 1); }
  const h = tunes(); h.ASSETS.has = (k) => k !== D.SONGS[0].file; h.TUNES.give(D.SONGS[0].file); h.TUNES.only(D.SONGS[0].file); assert.ok(!h.TUNES.songs().includes(D.SONGS[0].file) && h.TUNES.songs().length);
});
test('the music ends when the countdown is over, and comes back with the lobby', () => {
  const text = src('tunes.js'), fall = src('riftfall.js'); assert.match(text, /lobby\(\) && !held/); assert.ok(fall.indexOf('count: s }') > 0 && fall.indexOf('count: s }') < fall.indexOf('TUNES.hush()')); assert.match(src('rifthud.js'), /MATCH STARTS IN/);
});
