// The missions of Last Protocol: each has its own tasks and rules, and the way out is always far from where the last one was done.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const W = require('../shared/riftworld'); require('../shared/harrow'); const R = require('../shared/riftsim'), P = require('../shared/protocol');
W.build(); W.use('harrow'); const world = W.build(), read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const make = (seed, squad, mission) => { const Z = P.size(squad, mission), cars = []; for (let i = 0; i < squad + Z.all; i++) cars.push({ id: i, name: 'S' + i, car: 'vanta', team: i < squad ? 0 : 1, human: !i }); return R.create({ seed, squad, route: 0, cars, world, raid: mission, drop: 'truck' }); };
const run = (M, s) => { const L = []; for (let t = 0; t < s && !M.over; t += .05) { M.tick(.05); L.push(...M.drain()); } return L; };
const still = (M) => { for (const c of M.cars) if (c.sentry && c.state === 'live') c.state = 'wait'; };
const put = (c, q) => { c.x = q.x; c.z = q.z; c.y = q.y == null ? world.height(q.x, q.z) : q.y; c.v = 0; c.air = false; c.moved = null; };
const land = (M) => { run(M, 8); M.deploy(0); run(M, 4); const me = M.cars[0]; me.air = false; me.hp = me.max = 1e6; return me; };
/** Does every task of the match the way a player does. */
function play(M) {
  const Q = M.raid, me = M.cars[0]; for (let i = 0; i < 80 && Q.phase === 'map'; i++) { still(M); if (Q.map) put(me, Q.map); run(M, .05); } assert.strictEqual(Q.phase, 'tasks');
  for (let n = 0; n < 9 && Q.phase === 'tasks'; n++) { const t = Q.current(); if (t.k === 'boss') { put(me, { x: t.x + 30, z: t.z }); t.foe.state = 'live'; M.hurt(t.foe.id, 1e5, 0, 'gun'); run(M, .1); assert.ok(t.done); continue; }
    if (t.k === 'nest') { for (const q of t.spots) { put(me, { x: q.x + 12, z: q.z }); q.egg.state = 'live'; M.hurt(q.egg.id, 1e5, 0, 'gun'); run(M, .1); } assert.ok(t.done); continue; }
    if (t.k === 'clear') { for (const c of M.cars) if (c.post && c.post.p === t.p && c.alien !== 'egg') { c.state = 'live'; M.hurt(c.id, 1e5, 0, 'gun'); } run(M, .1); assert.ok(t.done); continue; }
    for (const q of t.spots) { if (q.gate && !(me.foot > 0)) { put(me, q.gate); assert.ok(M.exit(0)); } for (let i = 0; i < 4000 && !q.done && !t.done; i++) { if (me.foot > 0) me.foot = 20; put(me, q); still(M); run(M, .05); } } assert.ok(t.done, t.k); }
  assert.strictEqual(Q.phase, 'exit');
}
test('nine missions, every one with rules of its own, and each can be done from start to finish', () => {
  assert.strictEqual(P.MISSIONS.length, 9); assert.strictEqual(new Set(P.MISSIONS.map((m) => m.rules.join())).size, 9); assert.strictEqual(P.missionOf('nonsense').id, 'full'); assert.strictEqual(P.missionOf(null).id, 'full');
  for (const m of P.MISSIONS) { assert.strictEqual(m.rules.length, 3, m.id); const M = make(11, 1, m.id), Q = M.raid; assert.strictEqual(Q.job, m.id); assert.strictEqual(Q.limit, m.limit); if (m.kinds) assert.deepStrictEqual(Q.tasks.map((t) => t.files ? 'files' : t.k), m.kinds); assert.strictEqual(new Set(Q.tasks.map((t) => t.p)).size, m.at ? 1 : Q.tasks.length); assert.strictEqual(Q.phase, m.map ? 'map' : 'tasks'); assert.strictEqual(Q.stepOf(Q.plan[0]), m.map ? 2 : 1); assert.strictEqual(Q.steps, Q.tasks.length + (m.map ? 2 : 1)); land(M); play(M); }
});
test('the way out is far from where the mission was done, clear, by road, and there is time to get there', () => {
  const kinds = {}; for (let seed = 1; seed < 41; seed++) { const M = make(seed, 1, 'boss'), me = land(M), Q = M.raid, t = Q.current(); Q.t0 = M.t - Q.limit + 20; put(me, { x: t.x + 25, z: t.z }); M.hurt(t.foe.id, 1e5, 0, 'gun'); run(M, .1); assert.strictEqual(Q.phase, 'exit'); assert.ok(Q.left > 140);
    for (const H of Q.ways) { const d = Math.hypot(H.x - me.x, H.z - me.z); assert.ok(d >= P.AWAY[0] - 15 && d < 2000, seed + ': ' + d); } const H = Q.ways[0]; kinds[H.kind] = (kinds[H.kind] || 0) + 1; if (H.kind !== 'heli') continue;
    const [x, z] = W.aboard(H, 0, -W.SHIP.b - W.SHIP.ramp - 8); assert.ok(W.path(world, me.x, me.z, x, z)); for (const s of world.solids) if (Math.abs(s.x - H.x) < 60 && Math.abs(s.z - H.z) < 60) assert.ok(W.dist(s, H.x, H.z) > 15, s.k); }
  assert.ok(kinds.heli > 15 && Object.keys(kinds).length === 3, JSON.stringify(kinds));
});
test('a pack comes after the squad on its way out, out of its sight, and keeps up with a car', () => {
  const M = make(5, 1, 'boss'), me = land(M), t = M.raid.current(); still(M); put(me, { x: t.x + 25, z: t.z }); t.foe.state = 'live'; M.hurt(t.foe.id, 1e5, 0, 'gun'); run(M, .1); const pack = () => M.cars.filter((c) => c.state === 'live' && c.post && c.post.p === 'hunt'); assert.ok(pack().length >= 3); for (const c of pack()) { const d = Math.hypot(c.x - me.x, c.z - me.z); assert.ok(d > 55 && d < 125, 'metres ' + d); }
  const d0 = pack().map((c) => Math.hypot(c.x - me.x, c.z - me.z)); run(M, 5); assert.ok(Math.min(...pack().map((c) => Math.hypot(c.x - me.x, c.z - me.z))) < Math.min(...d0) - 15, 'they come'); const far = M.raid.ways[0]; put(me, { x: (me.x + far.x) / 2, z: (me.z + far.z) / 2 }); run(M, 8); assert.ok(pack().some((c) => Math.hypot(c.x - me.x, c.z - me.z) < 130), 'and keep up');
});
test('holding a place: they come in packs, and the clock stops while nobody is there', () => {
  const M = make(3, 1, 'hold'), me = land(M), t = M.raid.tasks[0]; still(M); put(me, t.spots[0]); let most = 0; for (let i = 0; i < 30; i++) { put(me, t.spots[0]); run(M, 1); most = Math.max(most, M.cars.filter((c) => c.state === 'live' && c.post && c.post.p === 'hunt').length); } assert.ok(most >= 2); const was = t.have; assert.ok(was > 25); put(me, { x: t.x + 200, z: t.z }); still(M); run(M, 3); assert.ok(t.have - was < .2);
});
test('every body on foot has a model of its own: a second weapon never leaves the first body empty', () => {
  const s = read('game/src/armour.js'); assert.match(s, /body = twin\(pure\[id\]\)/); assert.doesNotMatch(s, /src\.scene/);
});
test('nobody chooses the mission: DEPLOY in the lobby goes straight in, and the rules stand on the loading picture', () => { const s = read('game/src/rifthud.js'), f = read('game/src/riftfall.js'); assert.doesNotMatch(s, /data-m=/); assert.match(s, /className = 'mb'/); assert.match(f, /function protocol\(\) \{[^\n]*Math\.random\(\)[^\n]*join\(\)/); });
test('no page stands before a match: solo, squad and ranked are chosen in the lobby, and friends wait there', () => {
  const h = read('game/src/rifthud.js'), f = read('game/src/riftfall.js'), d = read('game/src/deploy.js'), p = read('game/src/friends.js');
  assert.doesNotMatch(h, /#rfl\b|data-k="again"/); assert.match(d, /b\('1', !S, 'Solo'\)[^\n]*'Squad'[^\n]*'Ranked'/); assert.match(d, /'Riftfall': \(\) => RIFTFALL\.open\(\)/); assert.match(f, /function open\(\) \{[^\n]*if \(pt\.host\) LN\.begin\(\)[^\n]*join\(\)/);
  for (const k of ['data-sl', 'data-kick', 'data-lv']) assert.ok(p.includes(k), k); assert.match(read('server/match.js'), /lk: r\.party === 1 \? x\.lk/);
  // Two functions of one name in one file: the second would silently take the place of the first.
  for (const [n, s] of [['riftfall', f], ['rifthud', h], ['deploy', d], ['friends', p]]) { const L = [...s.matchAll(/^ {2}(?:async )?function (\w+)/gm)].map((m) => m[1]); assert.deepStrictEqual(L.filter((x, i) => L.indexOf(x) !== i), [], n); }
});
test('the game brings its own letters, with their licence, and the Arena selects Riftfall without leaving the squad', () => {
  const fs = require('fs'), path = require('path'), d = path.join(__dirname, '../game/assets/type'), L = fs.readdirSync(d).filter((f) => f.endsWith('.woff2')); assert.equal(L.length, 5); assert.ok(L.reduce((n, f) => n + fs.statSync(path.join(d, f)).size, 0) < 130e3); assert.match(read('game/assets/type/OFL.txt'), /SIL Open Font License/);
  assert.match(read('build.js'), /@font-face\{font-family:Inter/); assert.match(read('game/src/plates.js'), /!MODES\.fresh\(\), word = f \? far \? 'Select'/);
});
