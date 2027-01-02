// Deep Station, the base under the hill: both roads into it, its walls, and the mission Blackout from the generator to the way out.
const test = require('node:test'), assert = require('node:assert');
const W = require('../shared/riftworld'); require('../shared/harrow'); const R = require('../shared/riftsim'), P = require('../shared/protocol'), D = require('../shared/station');
W.build(); W.use('harrow'); const world = W.build(), H = D.HALL;
const make = (seed, squad, human = true) => { const Z = P.size(squad, 'blackout'), cars = []; for (let i = 0; i < squad + Z.all; i++) cars.push({ id: i, name: 'S' + i, car: 'vanta', team: i < squad ? 0 : 1, human: human && !i }); return R.create({ seed, squad, route: 0, cars, world, raid: 'blackout', drop: 'truck' }); };
const run = (M, s) => { const L = []; for (let t = 0; t < s && !M.over; t += .05) { M.tick(.05); L.push(...M.drain()); } return L; };
const still = (M) => { for (const c of M.cars) if (c.sentry && c.state === 'live') c.state = 'wait'; };
const put = (c, x, z, y = D.F) => { c.x = x; c.z = z; c.y = y; c.v = 0; c.air = false; c.moved = null; };
const land = (M) => { run(M, 8); M.deploy(0); run(M, 4); const me = M.cars[0]; me.air = false; me.hp = me.max = 1e6; return me; };
const start = (M, me) => { for (let i = 0; i < 400 && !M.raid.tasks[0].done; i++) { put(me, ...D.GEN.at); still(M); run(M, .05); } };
const files = (M, me) => { const q = M.raid.tasks[1].spots[0], L = []; put(me, q.gate.x, q.gate.z); assert.ok(M.exit(0)); for (let i = 0; i < 400 && !q.done; i++) { me.foot = 20; put(me, q.x, q.z, q.y); still(M); L.push(...run(M, .05)); } return L; };
/** Rolls along a line like the widest car and gives back where it ends and the steepest step on the way. */
const roll = (pts, y = world.height(...pts[0]), r = 1.9) => { let [x, z] = pts[0], step = 0; for (const q of pts.slice(1)) for (let n = 0; n < 4000 && Math.hypot(q[0] - x, q[1] - z) > .4; n++) { const d = Math.hypot(q[0] - x, q[1] - z); [x, z] = W.push(world, x + (q[0] - x) / d * .3, z + (q[1] - z) / d * .3, y, r, () => {}); const f = W.floor(world, x, z, y + 1).y; step = Math.max(step, Math.abs(f - y)); y = f; } return { x, z, y, step }; };
test('a car drives in by the south tunnel, through the hall, and out by the east one', () => {
  for (const o of [-5, 0, 5]) { const a = roll([[16, -600], [16 + o, -668], [16 + o, -836], [16 + o, -848]]); assert.ok(Math.abs(a.z + 848) < .5 && Math.abs(a.y - D.F) < .1, JSON.stringify(a)); assert.ok(a.step < .2, 'step ' + a.step); }
  const b = roll([[48, -848], [80, -848], [80, -880], [150, -880], [236, -880]], D.F); assert.ok(Math.abs(b.x - 236) < .5 && b.y > 19, JSON.stringify(b)); assert.ok(b.step < .2, 'step ' + b.step);
});
test('those who know the way go by the tunnels, from anywhere and back', () => {
  for (const s of [[-20, -40], [-560, -560], [420, -380], [210, -520]]) for (const e of [[-16, -880], [80, -912], D.GEN.at]) for (const [a, b] of [[s, e], [e, s]]) { const L = W.path(world, ...a, ...b); assert.ok(L && L.length, a + ' ' + b); assert.ok(L.some((p) => Math.hypot(p[0] - 16, p[1] + 720) < 20 || Math.hypot(p[0] - 176, p[1] + 880) < 20), 'through a gate'); }
});
test('the ground is between the hill and the hall: nobody sees, shoots or falls through it', () => {
  for (const [x, z] of [[32, -880], [-20, -920], [90, -840], [16, -790], [130, -880]]) { const y = world.height(x, z); assert.ok(y > D.G - 2); assert.ok(W.blocked(world, x, y + 1, z, x + 4, D.F + 1, z + 3)); assert.ok(W.floor(world, x, z, y).y > D.G - 2, 'stands on the hill'); assert.ok(W.floor(world, x, z, D.F + 2).y < D.MID, 'stands in the hall'); }
  assert.ok(!W.blocked(world, 16, D.F + 1.4, -846, 48, D.F + 1.4, -846)); for (const [x, z] of [[H.x0 + 2, -860], [H.x1 - 2, -895], [-10, H.z0 + 9]]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let p = [x, z]; for (let k = 0; k < 900; k++) p = W.push(world, p[0] + a * .3, p[1] + b * .3, D.F, 1.45, () => {}); assert.ok(D.under(...p), 'stays inside ' + p); }
});
test('the eye behind a player has a ceiling everywhere in there, and none outside', () => {
  for (const r of D.ROOMS) assert.ok(Math.abs(D.ceiling(r.x, D.F + .3, r.z) - D.F - D.TALL - .3) < .01); assert.ok(D.ceiling(40, D.F, -880) < D.F + D.ROOF); for (const [x, z] of [[16, -740], [16, -830], [100, -880], [158, -880], [23, -790]]) { const f = W.floor(world, x, z, 8).y, h = D.ceiling(x, f, z) - f; assert.ok(h > 5 && h <= D.LOW + .01, x + ',' + z + ': ' + h); } assert.strictEqual(D.ceiling(32, world.height(32, -880), -880), Infinity);
});
test('nothing stands where people or cars have to go, and the crates can be reached', () => {
  const clear = (x, z, r) => world.solids.every((s) => s.y > D.F + 2 || s.top < D.F + .3 || W.dist(s, x, z) > r); for (let x = H.x0 + 16; x < H.x1; x += 32) for (let z = H.z0 + 16; z < H.z1; z += 32) assert.ok(clear(x, z, 2), x + ',' + z); assert.ok(clear(...D.GEN.at, 2.2)); for (const [x, z] of D.BOXES) assert.ok(clear(x, z, .6), 'crate ' + x + ',' + z);
});
test('Blackout: power first, then the files, then the countdown, and whoever stays is buried', () => {
  const M = make(4, 1), me = land(M), Q = M.raid; files(M, me); assert.ok(!Q.tasks[1].done, 'not before the power is on'); me.foot = 0; start(M, me); assert.ok(Q.tasks[0].done && Q.power > 0); assert.ok(M.cars.some((c) => c.post && c.post.p === 'hunt' && c.state === 'live'), 'they heard it'); const L = files(M, me); assert.strictEqual(Q.phase, 'exit'); assert.ok(L.some((e) => e.t === 'raid' && e.k === 'siren')); assert.ok(Math.abs(Q.blast - M.t - P.FLEE[0]) < 2);
  for (const w of Q.ways) assert.ok(Math.hypot(w.x - 32, w.z + 880) > 400, 'far away'); me.foot = 0; put(me, 32, -850); me.hp = me.max = 100; for (let i = 0; i < 1400 && !Q.caved; i++) { still(M); run(M, .05); } assert.ok(Q.caved); assert.notStrictEqual(me.state, 'live'); assert.ok(!D.within(me.x, me.y, me.z), 'not left down there');
  for (const g of D.GATES) { const a = W.push(world, g.x + g.s * 1, g.z + g.c * 1, D.MID, 1.45, () => {}); let p = [g.x - g.s * 8, g.z - g.c * 8]; for (let k = 0; k < 300; k++) p = W.push(world, p[0] + g.s * .3, p[1] + g.c * .3, D.MID, 1.45, () => {}); assert.ok(!D.under(...p, -3), 'the gate is shut ' + p + a); } for (let i = 0; i < 400 && me.state !== 'live'; i++) { still(M); run(M, .1); } assert.strictEqual(me.state, 'live'); assert.ok(me.y > 1 && !D.within(me.x, me.y, me.z));
  make(5, 1); const again = roll([[16, -640], [16, -836]]); assert.ok(Math.abs(again.z + 836) < .5, 'open again in the next match');
});
test('whoever is out in time is unharmed, and the markers lead through the gates', () => {
  const M = make(6, 1), me = land(M), Q = M.raid; assert.ok(Q.via(me, { x: 0, y: D.F, z: -880 })); start(M, me); files(M, me); me.foot = 0; put(me, 32, -850); const g = Q.via(me, Q.ways[0]); assert.ok(D.GATES.some((q) => q.x === g.x && q.z === g.z)); put(me, 16, -640, world.height(16, -640)); assert.strictEqual(Q.via(me, Q.ways[0]), null); const hp = me.hp; for (let i = 0; i < 1400 && !Q.caved; i++) { still(M); run(M, .05); } assert.ok(Q.caved); assert.strictEqual(me.state, 'live'); assert.strictEqual(me.hp, hp);
});
test('a squad without a person gets in, does both tasks and is out before it blows', () => { let n = 0; for (const seed of [3, 8]) { const M = make(seed, 4, false); run(M, 700); if (M.raid.tasks.every((t) => t.done)) n++; } assert.ok(n > 0); });
test('alone there are fewer of them, more time, and the fuse in the store gives thirty seconds on top', () => {
  const deep = (M) => M.cars.filter((c) => c.sentry && c.state === 'live' && D.within(c.x, c.y, c.z)); const A = make(4, 1), B = make(4, 4); assert.ok(deep(A).length < deep(B).length * .7); assert.ok(deep(A).every((c) => c.alien !== 'crusher')); assert.ok(P.FLEE[0] > P.FLEE[1]);
  const M = make(4, 1), me = land(M), Q = M.raid, f = Q.fuse; start(M, me); put(me, f.gate.x, f.gate.z); assert.ok(M.exit(0)); for (let i = 0; i < 400 && !f.done; i++) { me.foot = 20; put(me, f.x, f.z, f.y); still(M); run(M, .05); } assert.ok(f.done, 'one can reach it'); M.enter(0); me.foot = 0; files(M, me); assert.ok(Math.abs(Q.blast - M.t - P.FLEE[0] - P.FUSE1.more) < 2);
});
test('in the dark they miss whoever goes slowly, and no longer with the power on', () => {
  const M = make(4, 1), me = land(M); still(M); run(M, 7); const Q = M.raid, a = M.cars.find((c) => c.sentry && c.alien === 'breacher' && !c.sleep); a.state = 'live'; const sees = (d, set) => { Object.assign(me, { foot: 0, low: false, v: 0 }, set); me.x = 40; me.z = -880; me.y = a.y = D.F; a.x = 40 + d; a.z = -880; a.ai.know = -99; a.hurtT = -99; Q.think(a); return a.ai.foe === me; };
  assert.ok(!sees(35, {})); assert.ok(sees(35, { v: 20 })); assert.ok(!sees(14, { foot: 20, low: true })); assert.ok(sees(14, { foot: 20 })); assert.ok(!sees(23.5, { foot: 20 })); Q.power = 1; assert.ok(sees(35, {}));
});
test('fuel drums go up once, take aliens with them, leave the floor free, and stand there again next time', () => {
  const M = make(4, 1), me = land(M), Q = M.raid, q = Q.drums[2], a = M.cars.find((c) => c.sentry && c.state === 'live'); put(me, 0, -880); a.x = q.x + 3; a.z = q.z; a.y = D.F; a.hp = 60; assert.strictEqual(Q.drums.length, 3);
  assert.strictEqual(Q.drumOn(q.x - 20, D.F + .8, q.z, q.x + 2, D.F + .8, q.z), 2); assert.strictEqual(Q.drumOn(q.x - 20, D.F + 2.5, q.z, q.x + 2, D.F + 2.5, q.z), -1); const n = () => world.cells.filter((L) => L.some((s) => s.k === 'drums' && s.x === q.x && s.z === q.z)).length, was = n(); assert.ok(was > 0);
  assert.ok(Q.ignite(2, 0)); assert.ok(!Q.ignite(2, 0)); assert.notStrictEqual(a.state, 'live'); assert.strictEqual(n(), 0); make(5, 1); assert.strictEqual(n(), was);
});
test('alone, those who come after one never come by the way one came in', () => {
  for (const g of [0, 1]) for (const seed of [4, 9]) { const M = make(seed, 1), me = land(M), Q = M.raid, G = D.GATES[g]; put(me, G.x + G.s * 3, G.z + G.c * 3, D.MID); run(M, .1); assert.strictEqual(Q.door, g); start(M, me); const L = M.cars.filter((c) => c.post && c.post.p === 'hunt'); assert.strictEqual(L.length, 2); for (const c of L) assert.ok(!(g ? c.x > 100 : c.z > -826), g + ': ' + c.x + ',' + c.z); }
});
