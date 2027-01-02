const test = require('node:test'), assert = require('node:assert');
const W = require('../shared/riftworld'); require('../shared/harrow'); const R = require('../shared/riftsim'), P = require('../shared/protocol'), S = require('../shared/swarm');
const first = W.build(); W.use('harrow'); const world = W.build();
const make = (seed, squad = 1, human = 1) => { const Z = P.size(squad), cars = []; for (let i = 0; i < squad; i++) cars.push({ id: i, name: 'S' + i, car: 'vanta', team: 0, human: i < human }); for (let i = 0; i < Z.all; i++) cars.push({ id: squad + i, name: 'G' + i, car: 'razor', team: 1 }); return R.create({ seed, squad, route: seed % 4, cars, world, raid: true, drop: 'truck' }); };
const run = (M, s) => { const L = []; for (let t = 0; t < s && !M.over; t += .05) { M.tick(.05); L.push(...M.drain()); } return L; };
/** No aliens in the way, and the map has been found. */
const still = (M) => { if (M.raid.phase === 'map') M.raid.phase = 'tasks'; for (const c of M.cars) if (c.sentry && c.state === 'live') c.state = 'wait'; };
const put = (c, q) => { c.x = q.x; c.z = q.z; c.y = q.y == null ? world.height(q.x, q.z) : q.y; c.v = 0; c.air = false; c.moved = null; };

test('the two islands stay apart: asking for one never changes the other', () => {
  assert.strictEqual(W.id, 'harrow'); assert.ok(W.FLOORS.depot && !W.FLOORS.city); W.use('island'); assert.strictEqual(W.world, first); assert.ok(W.FLOORS.city && !W.FLOORS.depot); assert.strictEqual(W.CITY, 384); assert.strictEqual(W.use('harrow'), 'harrow'); assert.strictEqual(W.world, world); assert.notStrictEqual(world, first);
});
test('every place and every way out can be reached by road', () => {
  assert.strictEqual(world.exits.length, 4); for (const p of [...world.places, ...world.exits]) { assert.ok(world.height(p.x, p.z) > 3, p.id || p.i); assert.ok(W.path(world, -20, -40, p.x, p.z), 'way to ' + (p.id || p.i)); }
  for (const c of world.crates) assert.ok(world.height(c.x, c.z) > 1.5); for (const r of world.roads) for (let i = 1; i < r.p.length; i++) assert.ok(Math.abs(r.p[i].y - r.p[i - 1].y) < 4.2, r.id);
});
test('four different tasks at four different places, the same for the same number', () => {
  for (let s = 1; s < 9; s++) { const T = make(s, 4).raid.tasks; assert.strictEqual(new Set(T.map((t) => t.k)).size, 4); assert.strictEqual(new Set(T.map((t) => t.p)).size, 4); const U = make(s, 4).raid.tasks, bare = (L) => L.map((t) => ({ ...t, spots: t.spots.map(({ egg, ...q }) => q) })); assert.deepStrictEqual(bare(T), bare(U)); for (const t of T) for (const q of t.spots) assert.ok(W.path(world, -20, -40, (q.gate || q).x, (q.gate || q).z)); assert.ok(T.some((t) => t.k === 'rescue' && t.need === 3) && T.some((t) => t.k === 'charges' && t.need === 3 && t.p === 'refinery')); }
});
test('no task lies inside a hangar, where only one end is open', () => {
  const H = world.buildings.filter((b) => b.kind === 'hangar'); assert.ok(H.length); for (let s = 1; s < 60; s++) for (const t of make(s, 4).raid.tasks) for (const q of t.spots) if (!q.gate) for (const b of H) assert.ok(Math.abs(q.x - b.x) > b.a || Math.abs(q.z - b.z) > b.b, s + ' ' + t.k);
});
test('the aliens wait at their posts, there is no zone and no hundred cars', () => {
  const M = make(3, 4), G = M.cars.filter((c) => c.sentry); assert.strictEqual(G.length, P.size(4).all); assert.ok(G.every((c) => S.KIND[c.alien])); assert.strictEqual(G.filter((c) => c.state === 'live' && c.alien !== 'egg').length, P.size(4).posts); assert.strictEqual(G.filter((c) => c.alien === 'overlord').length, 1); run(M, 20); assert.strictEqual(M.zone.i, -1); assert.strictEqual(M.over, false); assert.ok(M.cars.slice(0, 4).every((c) => c.state === 'truck'));
});
test('the squad jumps right after the person', () => { const M = make(5, 4); run(M, 12); assert.ok(M.truck.open); assert.ok(M.cars[1].state === 'truck'); assert.ok(M.deploy(0)); run(M, 3.2); assert.ok(M.cars.slice(0, 4).every((c) => c.state === 'live')); });
test('tasks done, then the way out: into the hold of the transport and the raid is won', () => {
  const M = make(4), me = M.cars[0]; run(M, 8); M.deploy(0); still(M); const seen = []; me.hp = me.max;
  for (const t of M.raid.tasks) { if (t.done) continue; for (const q of t.spots) { if (q.gate && !(me.foot > 0)) { put(me, q.gate); assert.ok(M.exit(0)); } put(me, q); for (let i = 0; i < 30 && !q.done && !t.done; i++) { put(me, q); still(M); seen.push(...run(M, 1)); } } }
  assert.ok(M.raid.tasks.every((t) => t.done), JSON.stringify(M.raid.tasks.map((t) => [t.k, t.have]))); assert.strictEqual(M.raid.phase, 'exit'); assert.ok(seen.some((e) => e.t === 'raid' && e.k === 'exit')); assert.ok(M.cars.some((c) => c.post && c.post.p === 'exit'));
  const H = M.raid.ship, at = (u, v) => { const [x, z] = W.aboard(H, u, v); return { x, z }; }; still(M); put(me, at(0, 3)); run(M, 17); assert.ok(H.down); assert.strictEqual(M.over, false); assert.strictEqual(M.raid.in, false);      // it comes down, and whoever stood there stands beside it now
  const in1 = () => { put(me, at(-1.65, 5.4)); me.y = H.y + W.SHIP.f; }; in1(); run(M, 2); assert.ok(M.raid.in); put(me, at(0, -34)); run(M, 1); assert.strictEqual(M.raid.in, false); in1(); still(M); const L = run(M, 20); assert.deepStrictEqual([...M.raid.aboard], [0]); assert.strictEqual(M.over, true); assert.strictEqual(M.raid.won, true); assert.strictEqual(M.winner, 0); assert.ok(L.some((q) => q.t === 'end'));
});
/** Walks in a straight line the way a person on foot does, and says where they get to. */
const walk = (p, q, y) => { let [x, z] = p, n = 0; while (Math.hypot(q[0] - x, q[1] - z) > .25 && n++ < 900) { const d = Math.hypot(q[0] - x, q[1] - z); [x, z] = W.push(world, x + (q[0] - x) / d * .08, z + (q[1] - z) / d * .08, y, .45, () => {}); const f = W.floor(world, x, z, y + 1).y; if (f - y > 1.05) return null; y = f; } return n < 900 ? [x, z, y] : null; };
test('a train, a plane and a truck: one walks up the ramp, through the door and to everything inside, and no car gets in', () => {
  assert.strictEqual(new Set(world.halls.filter((h) => h.t !== 'room').map((h) => h.t)).size, 3); for (const p of world.places) assert.ok(world.halls.filter((h) => h.p === p.id).length > 1, p.id);
  for (const h of world.halls) {
    const y0 = h.t === 'room' ? h.y : world.height(h.gate.x, h.gate.z); assert.ok(W.path(world, -20, -40, h.gate.x, h.gate.z), h.p); const s = Math.sin(h.ry), c = Math.cos(h.ry), g = [h.gate.x, h.gate.z];
    for (const o of [...h.seats, h.end]) { const A = walk(g, [h.x - s * (h.b - 1), h.z - c * (h.b - 1)], y0); assert.ok(A, 'the door of ' + h.t + ' at ' + h.p); const v = o === h.end ? o.v - 1.2 : o.v, B0 = walk(A, [h.x + s * v, h.z + c * v], A[2]), B = B0 && h.t === 'room' && o !== h.end ? walk(B0, [o.x - Math.sign(o.u) * c * 1.2, o.z + Math.sign(o.u) * s * 1.2], B0[2]) : B0; assert.ok(B, h.t + ' inside'); assert.ok(Math.abs(B[2] - o.y) < .1 && Math.hypot(B[0] - o.x, B[1] - o.z) < 2.3, 'reach'); }
let x = h.gate.x, z = h.gate.z; for (let k = 0; k < 200; k++) { [x, z] = W.push(world, x + s * .15, z + c * .15, W.floor(world, x, z, h.y + 1).y, 1.45, () => {}); } assert.ok((x - h.x) * s + (z - h.z) * c < -h.b - 1 || Math.abs((x - h.x) * c - (z - h.z) * s) > h.a, 'a car stays out');
  }
});
test('the hostages are free within seconds of going in, only on foot, and nobody bleeds on the way', () => {
  for (let s = 1; s < 7; s++) { const M = make(s), me = M.cars[0]; run(M, 8); M.deploy(0); still(M); const t = M.raid.tasks.find((q) => q.k === 'rescue'); me.air = false; put(me, t.spots[0]); run(M, 3); assert.strictEqual(t.have, 0); put(me, t.spots[0].gate); assert.ok(M.exit(0)); me.hp = me.max; run(M, 25); assert.ok(me.foot > 0); assert.strictEqual(me.hp, me.max); let n = 0; for (const q of t.spots) { while (!q.done && n++ < 200) { put(me, q); run(M, .05); } } assert.ok(t.done); assert.ok(n * .05 < 6, 'seconds ' + n * .05); }
});
test('with nobody of flesh and blood left the others get the people out from the door', () => { const M = make(2, 2, 0), t = M.raid.tasks.find((q) => q.k === 'rescue'); run(M, 60); still(M); for (const c of M.cars.slice(0, 2)) if (c.state === 'live') { put(c, t.spots[0].gate); c.hp = c.max; } for (let i = 0; i < 600 && !t.done; i++) { still(M); for (const c of M.cars.slice(0, 2)) if (c.state === 'live') put(c, t.spots[0].gate); run(M, .05); } assert.ok(t.done); });
test('the bombs go on the fuel lorries of the refinery: they wait for the way out, then whoever is still beside one is hurt', () => {
  let n = 0; for (let s = 1; s < 25; s++) { const M = make(s), t = M.raid.tasks.find((q) => q.k === 'charges'); assert.ok(t); n++; assert.strictEqual(t.p, 'refinery'); assert.strictEqual(t.need, 3); assert.strictEqual(new Set(t.spots.map((q) => q.tank)).size, 3); if (n > 3) continue;
    run(M, 8); M.deploy(0); const me = M.cars[0], q = t.spots[0], g = M.cars.find((c) => c.sentry && c.state === 'live'); still(M); me.air = false; const seen = []; for (let i = 0; i < 80 && !q.done; i++) { put(me, q); still(M); seen.push(...run(M, .05)); } assert.ok(q.done); put(me, { x: -20, z: -40 }); still(M); run(M, 20); assert.ok(!q.blown, 'not before the squad leaves'); for (const o of M.raid.tasks) if (o !== t) { o.done = true; o.have = o.need; } for (const o of t.spots) if (!o.done) for (let i = 0; i < 80 && !o.done; i++) { put(me, o); still(M); run(M, .05); } assert.strictEqual(M.raid.phase, 'exit'); put(me, { x: -20, z: -40 }); g.hp = g.max; const hp = g.hp, mine = me.hp + me.armour; for (let i = 0; i < 300 && !q.blown; i++) { still(M); g.state = 'live'; put(g, q); seen.push(...run(M, .05)); }
    assert.ok(q.blown); assert.ok(g.hp < hp || g.state !== 'live'); assert.ok(me.hp + me.armour >= mine); }
  assert.strictEqual(n, 24);
});
test('no building hangs off a hillside', () => { for (const b of world.buildings) { const c = Math.cos(b.ry || 0), s = Math.sin(b.ry || 0), h = []; for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) h.push(world.height(b.x + c * b.a * u + s * b.b * v, b.z - s * b.a * u + c * b.b * v)); assert.ok(Math.max(...h) - Math.min(...h) < 2.6, b.kind + ' at ' + (b.x | 0) + ',' + (b.z | 0)); } });
test('alone one comes back twice, then the raid is lost', () => {
  const M = make(6), me = M.cars[0]; run(M, 8); M.deploy(0); for (let k = 0; k < 2; k++) { still(M); run(M, 7); me.guard = 0; M.hurt(0, 999, null, 'crash'); assert.strictEqual(M.over, false); assert.ok(me.ret > 0); run(M, 16); assert.strictEqual(me.state, 'live'); } still(M); run(M, 8); me.guard = 0; M.hurt(0, 999, null, 'crash'); assert.strictEqual(M.over, true); assert.strictEqual(M.raid.won, false); assert.strictEqual(M.raid.why, 'lost');
});
test('after eighteen minutes it is over', () => { const M = make(7); run(M, 8); M.deploy(0); still(M); M.t = P.LIMIT - 1; run(M, 3); assert.strictEqual(M.raid.why, 'time'); assert.strictEqual(M.raid.won, false); });
test('a won raid pays more than a lost one', () => { const a = P.reward({ won: true, tasks: 3, kos: 5, squad: 4 }).coins, b = P.reward({ won: false, tasks: 1, kos: 5, squad: 4 }).coins; assert.ok(a > b && b > 0); });
test('Riftfall itself knows nothing of it', () => { W.use('island'); const M = R.create({ seed: 2, squad: 1, route: 0, cars: Array.from({ length: 20 }, (_, i) => ({ id: i, name: 'c' + i, car: 'vanta' })), world: first }); assert.strictEqual(M.raid, undefined); for (let t = 0; t < 30; t += .05) M.tick(.05); assert.ok(M.zone.i >= 0); W.use('harrow'); });

test('the army places have what makes them so, and every road through a gate is open', () => {
  const RW = require('../shared/riftworld'); require('../shared/harrow'); const was = RW.map.id; RW.use('harrow'); const w = RW.build(), p = w.props;
  assert.strictEqual(p.gate.length, 3); assert.strictEqual(p.radome.length, 1); assert.strictEqual(p.pad.length, 1); assert.ok(p.apc.length > 12 && p.twall.length > 50 && p.bunker.length > 5 && p.mast.length > 2 && p.fence.length > 50);
  for (const g of p.gate) for (let v = -14; v <= 14; v += 1) for (const u of [-5, 0, 5]) { const x = g.x + u * Math.cos(g.ry) + v * Math.sin(g.ry), z = g.z - u * Math.sin(g.ry) + v * Math.cos(g.ry); for (const s of w.solids) if (Math.abs(s.x - x) < 12 && Math.abs(s.z - z) < 12) assert.ok(RW.dist(s, x, z) > 1.3, g.n + ' ' + s.k); }
  for (const m of p.mast) for (const a of [0, 2, 4]) assert.ok(Math.abs(w.height(m.x + Math.sin(a) * 13, m.z + Math.cos(a) * 13) - m.y) < 3.5); if (was) RW.use(was);
});
test('the transport holds four cars, the friends drive in by themselves, and nothing of it stays in the world', () => {
  const M = make(9, 4), ours = M.cars.slice(0, 4), me = ours[0]; run(M, 8); M.deploy(0); run(M, 3); still(M); for (const t of M.raid.tasks) { t.done = true; t.have = t.need; } const t = M.raid.tasks[0]; Object.assign(t, { k: 'data', done: false, need: .01, have: 0, spots: [{ x: me.x, z: me.z, y: me.y }] }); for (const c of ours) { c.air = false; put(c, { x: t.spots[0].x + c.i * 3, z: t.spots[0].z }); } run(M, .3); const H = M.raid.ship, at = (u, v) => { const [x, z] = W.aboard(H, u, v); return { x, z }; }; assert.ok(H);
  still(M); for (const c of ours) put(c, at((c.i - 1.5) * 6, -34)); run(M, 17); assert.ok(H.down); still(M); put(me, at(-1.65, 5.4)); me.y = H.y + W.SHIP.f; for (let i = 0; i < 30 && !M.over; i++) { still(M); run(M, 1); }
  assert.strictEqual(M.raid.won, true); assert.strictEqual(M.raid.aboard.length, 4); for (const a of ours) for (const b of ours) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2.5, a.id + ' ' + b.id);
  for (const e of world.exits) for (const q of world.solids) assert.ok(q.k === 'post' || q.k === 'ship' || Math.hypot(q.x - e.x, q.z - e.z) > 26 || q.a || q.b, 'nothing grows where it lands: ' + q.k + ' ' + e.i);
  make(10); assert.ok(!world.pads.some((p) => p.ship === 'raid')); assert.ok(!world.cells.some((c) => c.some((q) => q.ship === 'raid'))); assert.ok(world.pads.some((p) => p.ship === 'fort'));
});
test('the land between the places is not empty, and nothing of it stands in the way', () => {
  const P = world.props; for (const [k, n] of [['pylon', 18], ['tele', 40], ['lorry', 15], ['char', 8], ['gun', 12], ['ward', 6], ['boat', 4], ['stone', 15]]) assert.ok((P[k] || []).length >= n, k + ' ' + (P[k] || []).length); assert.ok(world.signs.length >= 10); assert.strictEqual(W.id, 'harrow');
  for (const [i, j] of world.wires.pylon) assert.ok(P.pylon[i] && P.pylon[j] && Math.hypot(P.pylon[i].x - P.pylon[j].x, P.pylon[i].z - P.pylon[j].z) < 200);
  // down the middle of every road a car gets through
  for (const r of world.roads) for (const q of r.p) { if (Math.hypot(q.x, q.z) > 1150) continue; for (const s of world.solids) if (Math.hypot(s.x - q.x, s.z - q.z) < 45 && !s.wide && s.top > q.y + .4 && s.y < q.y + 1.4) assert.ok(W.dist(s, q.x, q.z) > 2.1, `${r.id} ${q.x | 0},${q.z | 0} ${s.k}`); }
  // and through the hangars of the fort, in at one end and out at the other
  for (const [x, z] of [[110, 610], [205, 610], [400, 610]]) for (let v = z - 34; v < z + 50; v += 2) { const y = world.height(x, v); for (const s of world.solids) if (s.y < y + 1.4 && s.top > y + .4 && Math.hypot(s.x - x, s.z - v) < 50) assert.ok(W.dist(s, x, v) > 1.6, `hangar ${x} ${v} ${s.k}`); }
});
test('the landing ship at the lake is a way out too: shut until the tasks are done, then whoever goes there leaves with it', () => {
  const M = make(9, 4), ours = M.cars.slice(0, 4), me = ours[0], H = M.raid.boat; assert.ok(H && world.quay && W.path(world, -20, -40, ...W.aboard(H, 0, -28)));
  /** How far a car gets that drives straight at the bow. */
  const drive = () => { let [x, z] = W.aboard(H, 0, -45), y = world.height(x, z); for (let v = -45; v < 5; v += .15) { [x, z] = W.aboard(H, 0, v); let hit = false; const p = W.push(world, x, z, y, 1.45, () => { hit = true; }), f = W.floor(world, p[0], p[1], y + .6).y; if (hit || f - y > .5) return v; y = f; } return 5; };
  assert.ok(drive() < -9, 'the ramp is up ' + drive()); run(M, 8); M.deploy(0); run(M, 3); still(M);
  for (const t of M.raid.tasks) { t.done = true; t.have = t.need; } const t = M.raid.tasks[0]; Object.assign(t, { k: 'data', done: false, need: .01, have: 0, spots: [{ x: me.x, z: me.z, y: me.y }] }); for (const c of ours) { c.air = false; put(c, { x: t.spots[0].x + c.i * 3, z: t.spots[0].z }); } run(M, .3); assert.strictEqual(M.raid.ways.length, 2);
  const at = (u, v) => { const [x, z] = W.aboard(H, u, v); return { x, z }; }; still(M); for (const c of ours) put(c, at((c.i - 1.5) * 6, -34)); run(M, 8); assert.ok(H.down); assert.strictEqual(M.raid.ship, H); assert.ok(drive() > 4, 'the ramp is down ' + drive());
  // off to the helicopter after all, and back again
  const sky = M.raid.ways[0], far = W.aboard(sky, 0, -30); put(me, { x: far[0], z: far[1] }); still(M); run(M, .2); assert.strictEqual(M.raid.ship, sky); still(M); for (const c of ours) put(c, at((c.i - 1.5) * 6, -34)); run(M, .2); assert.strictEqual(M.raid.ship, H);
  put(me, at(-1.65, 5.4)); me.y = H.y + W.SHIP.f; for (let i = 0; i < 40 && !M.over; i++) { still(M); run(M, 1); } assert.strictEqual(M.raid.won, true); assert.strictEqual(M.raid.aboard.length, 4); for (const a of ours) for (const b of ours) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2.5);
  make(10); assert.ok(drive() < -9); assert.strictEqual(world.pads.filter((p) => p.ship === 'boat').length, 1);
});
/** A match whose tasks are done, with the way out of one kind: every kind comes up. */
const leaving = (kind, squad) => { for (let seed = 1; seed < 60; seed++) { const M = make(seed, squad), ours = M.cars.slice(0, squad), me = ours[0]; run(M, 8); M.deploy(0); run(M, 3); still(M); for (const t of M.raid.tasks) { t.done = true; t.have = t.need; } const t = M.raid.tasks[0]; Object.assign(t, { k: 'data', done: false, need: .01, have: 0, spots: [{ x: me.x, z: me.z, y: me.y }] }); for (const c of ours) { c.air = false; put(c, { x: t.spots[0].x + c.i * 3, z: t.spots[0].z }); } run(M, .3); if (M.raid.ways[0] && M.raid.ways[0].kind === kind) { still(M); return M; } } assert.fail('never a ' + kind); };
test('the plane on the field of the fort takes four cars aboard, and the field before it is clear', () => {
  const M = leaving('plane', 4), H = M.raid.ways[0], ours = M.cars.slice(0, 4), at = (u, v) => { const [x, z] = W.aboard(H, u, v); return { x, z }; }; for (const c of ours) put(c, at((c.i - 1.5) * 6, -34)); run(M, 8); assert.ok(H.down); assert.strictEqual(M.raid.ship, H);
  put(ours[0], at(-1.65, 5.4)); ours[0].y = H.y + W.SHIP.f; for (let i = 0; i < 40 && !M.over; i++) { still(M); run(M, 1); } assert.strictEqual(M.raid.won, true); assert.strictEqual(M.raid.aboard.length, 4);
  for (let v = 20; v < 150; v += 3) { const [x, z] = W.aboard(H, 0, v); assert.ok(Math.abs(world.height(x, z) - H.y) < 1.5); for (const s of world.solids) if (Math.hypot(s.x - x, s.z - z) < 40) assert.ok(W.dist(s, x, z) > 9, s.k + ' on the field'); }
});
test('the portal is shut until the tasks are done; who drives through is out, and the others follow', () => {
  const M = leaving('gate', 4), H = M.raid.ways[0], ours = M.cars.slice(0, 4), me = ours[0], at = (u, v) => { const [x, z] = W.aboard(H, u, v); return { x, z }; }; const cross = () => { for (const v of [-5, -2, 1]) { put(me, at(0, v)); run(M, .05); } };
  for (const c of ours) put(c, at((c.i - 1.5) * 5, -14)); run(M, .1); assert.strictEqual(M.raid.ship, H); cross(); assert.ok(!me.through, 'not yet open'); put(me, at(0, -14)); run(M, 6); assert.ok(H.down); still(M);
  for (const v of [-5, 5]) { put(me, at(9, v)); run(M, .05); } assert.ok(!me.through, 'past it is not through it'); put(me, at(0, -9)); run(M, .05); cross(); assert.ok(me.through); const hp = me.hp; M.hurt(0, 500, null, 'crash'); assert.strictEqual(me.hp, hp);
  for (let i = 0; i < 30 && !M.over; i++) { still(M); run(M, 1); } assert.strictEqual(M.raid.won, true); assert.strictEqual(M.raid.aboard.length, 4);
});
test('each of the ways out has its own vehicle, and alone one leaves through the portal at once', () => {
  assert.deepStrictEqual(world.exits.map((e) => e.by).sort(), ['gate', 'heli', 'heli', 'plane']); const M = leaving('gate', 1), H = M.raid.ways[0], me = M.cars[0]; for (const v of [-20, -14]) { const [x, z] = W.aboard(H, 0, v); put(me, { x, z }); run(M, 3); } for (const v of [-5, 1]) { const [x, z] = W.aboard(H, 0, v); put(me, { x, z }); run(M, .05); } still(M); run(M, 3); assert.strictEqual(M.raid.won, true);
});
test('the yards are in use: jets, lamps and stores on the concrete, all clear of the roads, the runway and the way through the hangars', () => {
  const P = world.props; for (const [k, n] of [['jet', 9], ['flood', 12], ['drums', 25], ['pallet', 30], ['spool', 12], ['pipes', 12], ['gen', 12], ['platform', 5], ['gantry', 2]]) assert.ok((P[k] || []).length >= n, k + ' ' + (P[k] || []).length);
  for (const k of ['jet', 'flood', 'drums', 'pallet', 'spool', 'pipes', 'lift', 'gen', 'heap', 'platform']) for (const q of P[k]) { if (world.exits.concat(world.quay).some((e) => Math.hypot(e.x - q.x, e.z - q.z) < 60)) continue; assert.ok(W.paved(q.x, q.z), k + ' off the concrete'); const n = world.roadAt(q.x, q.z); assert.ok(!n.q || n.d > n.q.w + 1, `${k} ${q.x | 0},${q.z | 0} on a road`); assert.ok(!world.strip(q.x, q.z, 1), k + ' on the runway'); }
  for (const m of world.marks) assert.ok(m.length === 6 && m.every((v, i) => !i || Number.isFinite(v)) && W.paved(m[1], m[2])); for (const [x, z] of world.scars) assert.ok(!world.vaults.some((h) => Math.abs(h.x - x) < h.a && Math.abs(h.z - z) < h.b));
});
test('every way out is plain: two lamps and the vehicle, nothing laid on the ground before it, its run is clear, and nothing stands where the helicopter comes down', () => {
  const P = world.props, by = (k, q, r) => P[k].filter((o) => Math.hypot(o.x - q.x, o.z - q.z) < r).length, all = [...world.exits.map((e) => [e, e.ship || W.berth(world, e.x, e.z)]), [world.quay, world.quay]];
  for (const [e, q] of all) { const n = e.by || 'quay'; if (n === 'heli') assert.ok(Math.abs(q.ry - e.pad) < 1e-6, 'it lands the way its field lies'); assert.ok(by('flood', e, 50) >= 2, n + ' lamps'); for (const k of ['cargo', 'cabin', 'bladder', 'coil', 'edge']) assert.ok(!P[k], k + ' is gone'); const on = world.mats.filter((m) => Math.hypot(m[1] - e.x, m[2] - e.z) < 70); assert.deepStrictEqual(on.map((m) => m[0]), n === 'heli' ? ['pad'] : [], n + ' ground');
    for (const c of world.recalls) assert.ok(Math.hypot(c.x - e.x, c.z - e.z) > 55, n + ' under a revival point'); for (let v = -18; v > -46; v -= 2) for (const u of [-3.5, 0, 3.5]) { const [x, z] = W.aboard(q, u, v); for (const s of world.solids) assert.ok(W.dist(s, x, z) > 1.2, `${n}: ${s.k} in the run at ${u},${v}`); } }
  for (const e of world.exits) if (e.by === 'heli') for (const s of world.solids) assert.ok(s.top < e.y + 1.5 + 3 || W.dist(s, e.x, e.z) > 18, s.k + ' under the rotor'); });
test('the refinery has its chimneys, cooling towers, pumps and pipes, and one can still drive through it', () => {
  const P = world.props, F = W.FLOORS.works; for (const [k, n] of [['stack', 2], ['cooler', 2], ['pumps', 5], ['valves', 3], ['exch', 3], ['lines', 8], ['loop', 2]]) { assert.ok((P[k] || []).length >= n, k + ' ' + (P[k] || []).length); for (const q of P[k]) assert.ok(W.paved(q.x, q.z) === F, k + ' off the concrete'); }
  for (const t of world.tankers) assert.ok(W.path(world, 226, 130, t.x + 5, t.z), 'a way to the lorry at ' + t.x); });
test('a car that comes to a way out from behind its freight drives round it and gets aboard', () => {
  for (const kind of ['plane', 'heli']) for (const [u, v] of [[-25, -28], [25, -30], [-22, -12]]) { const M = leaving(kind, 2), H = M.raid.ways[0], c = M.cars[1], [x, z] = W.aboard(H, u, v); put(c, { x, z }); const [X, Z] = W.aboard(H, 12, -40); put(M.cars[0], { x: X, z: Z }); for (let i = 0; i < 45 && !c.seated; i++) { c.hp = c.max; M.cars[0].hp = M.cars[0].max; run(M, 1); } assert.ok(c.seated, `${kind} from ${u},${v}: ${c.x | 0},${c.z | 0} ${c.state}`); } });
// ---- on the way in: out of the car, about the hold, and what goes along
const trip = (drop, squad = 4, car = 'vanta') => { const Z = P.size(squad), cars = []; for (let i = 0; i < squad; i++) cars.push({ id: i, name: 'S' + i, car, team: 0, human: i < 1 }); for (let i = 0; i < Z.all; i++) cars.push({ id: squad + i, name: 'G' + i, car: 'razor', team: 1 }); return R.create({ seed: 3, squad, route: 0, cars, world, raid: true, drop }); };
const until = (M, f, max) => { const L = []; for (let t = 0; t < max && !f(); t += .05) { M.tick(.05); L.push(...M.drain()); } return L; };
test('on the way in one walks about the hold: never through a wall, a locker or a car, and rides along', () => {
  for (const drop of ['ship', 'heli']) for (const car of ['vanta', 'rhino', 'tank']) {
    const M = trip(drop, 4, car), c = M.cars[0], Q = M.raid, B = M.cars.slice(0, 4).map((o) => [...o.place0, ...M.sizeOf(o.car)]), S = W.SHIP; M.tick(.05); assert.ok(M.exit(0), drop + car); assert.ok(!M.exit(0)); assert.strictEqual(c.state, 'truck'); let a = 1;
    for (let n = 0; n < 1500; n++) { a += Math.sin(n * .37) * .5; const D = c.deck; Q.walk(c, D.u + Math.sin(a) * .25, D.v + Math.cos(a) * .25, 0, a, 5); if (n % 20 === 0) M.tick(.05); assert.ok(Math.abs(D.u) <= S.a - .29 && Math.abs(D.v) <= S.b - .44); if (car !== 'tank') for (const [u, v, p, q] of B) assert.ok(Math.abs(D.u - u) > p || Math.abs(D.v - v) > q, 'in a car'); assert.ok(Math.abs(D.u) < S.lock.u - S.lock.a || Math.abs(D.v - S.lock.v) > S.lock.b, 'in a locker'); }
    M.tick(.05); const [u, v] = W.within({ x: Q.ride.x, z: Q.ride.z, s: Math.sin(Q.ride.ry), c: Math.cos(Q.ride.ry) }, c.x, c.z); assert.ok(Math.hypot(u - c.deck.u, v - c.deck.v) < .01); assert.strictEqual(Q.walk(c, NaN, 0, 0, 0, 0), null);
    c.deck.u = 0; c.deck.v = -9; assert.ok(!M.enter(0), 'too far from the car'); [c.deck.u, c.deck.v] = [c.place0[0] + B[0][2] + .4, c.place0[1]]; assert.ok(M.enter(0)); assert.ok(!c.deck); M.tick(.05); assert.ok(!M.move(0, 0, 0, 0, 0, 0));
  }
});
test('the drop point is called in time, the clock waits for the landing, and whoever is ready gets there sooner', () => {
  const M = trip('ship'), c = M.cars[0]; let L = until(M, () => M.raid.ride.phase === 'open', 60); const at = M.t; assert.ok(Math.abs(at - P.TRIP) < 1); assert.strictEqual(L.filter((e) => e.t === 'raid' && e.k === 'point').length, 1); assert.ok(M.raid.left > P.LIMIT - .2); M.tick(.05); until(M, () => false, 10); assert.ok(Math.abs(M.raid.left - (P.LIMIT - 10)) < .5);
  const F = trip('heli'); F.tick(.05); assert.ok(F.raid.hurry(F.cars[0])); assert.ok(!F.raid.hurry(F.cars[0])); L = until(F, () => F.raid.ride.phase === 'open', 60); assert.ok(F.t < P.TRIP / 2.8); assert.ok(L.some((e) => e.k === 'point')); assert.ok(c.state);
});
test('still on foot when the ramp is down: one walks or drives ashore, and the transport waits for the car', () => {
  for (const drop of ['ship', 'heli']) {
    const M = trip(drop), c = M.cars[0], Q = M.raid; M.tick(.05); assert.ok(M.exit(0)); Q.walk(c, 0, -8, 0, 0, 0); until(M, () => c.state === 'live', 60); still(M); assert.ok(c.foot > 0 && c.husk && !c.deck); const H = Q.ride.H, [u, v] = W.within(H, c.husk.x, c.husk.z); assert.ok(Math.hypot(u - c.place0[0], v - c.place0[1]) < .01); assert.ok(Math.abs(c.y - H.y - W.SHIP.f) < .3);
    until(M, () => false, 20); assert.strictEqual(Q.ride.phase, 'open', 'it waits'); const [x, z] = W.aboard(H, c.place0[0] + 1.6, c.place0[1]); put(c, { x, z, y: H.y + W.SHIP.f }); assert.ok(M.enter(0)); assert.ok(!(c.foot > 0)); 
    const N = trip(drop), d = N.cars[0]; N.tick(.05); N.exit(0); until(N, () => d.state === 'live', 60); still(N); const [X, Zz] = W.aboard(N.raid.ride.H, 9, -45); put(d, { x: X, z: Zz }); d.hp = 1e6; until(N, () => N.raid.ride.phase !== 'open', 110); assert.notStrictEqual(N.raid.ride.phase, 'open', 'not for ever'); assert.ok(W.within(N.raid.ride.H, d.husk.x, d.husk.z)[1] < -W.SHIP.b - W.SHIP.ramp - 6, 'and the car stands ashore');
  }
});
test('what goes along: as much as one may carry, only on the way in, and nothing odd', () => {
  const M = trip('ship'), c = M.cars[0], LT = R.LOOT; M.tick(.05); assert.ok(M.gear(0, 'all')); for (const k of LT.BAG) assert.strictEqual(c.bag[k], k === 'beacon' ? 0 : LT.CARRY[k]); assert.strictEqual(c.kits, R.KITS); assert.strictEqual(c.ammo, R.DRUM * 2); assert.strictEqual(c.armour, 100); assert.ok(LT.MODS.every((k) => c.mods[k]));
  M.gear(0, 'nade', 99); assert.strictEqual(c.bag.nade, LT.CARRY.nade); M.gear(0, 'nade', -3); assert.strictEqual(c.bag.nade, 0); M.gear(0, 'vest', false); assert.strictEqual(c.armour, 75); for (const q of [['beacon', 1], ['toString', 1], ['nade', NaN], ['gun', [0, 'nothing']], ['gun', [2, 'hammer']], ['gun', 'hammer'], [null, 1]]) assert.strictEqual(M.gear(0, ...q), false, String(q));
  assert.ok(M.gear(0, 'gun', [1, 'hammer'])); assert.deepStrictEqual([c.weapon, c.spare], ['rattler', 'hammer']); assert.ok(M.gear(0, 'gun', [0, 'hammer'])); assert.deepStrictEqual([c.weapon, c.spare], ['hammer', 'rattler']); assert.ok(!M.gear(0, 'gun', [0, 'hammer'])); assert.ok(!M.gear(1, 'all'), 'only people'); until(M, () => c.state === 'live', 60); assert.ok(!M.gear(0, 'nade', 2), 'not any more');
  const solo = trip('heli', 1); solo.tick(.05); solo.gear(0, 'all'); assert.strictEqual(solo.cars[0].bag.call, 0); const old = make(3, 4); old.tick(.05); assert.strictEqual(old.gear(0, 'all'), false); assert.ok(!old.exit(0));
});

test('first the map: until somebody has it nothing counts, then the tasks are known', () => {
  for (let seed = 1; seed < 7; seed++) {
    const M = make(seed), me = M.cars[0], Q = M.raid; run(M, 8); M.deploy(0); run(M, 3); me.air = false; const L = run(M, 1), m = Q.map; assert.ok(m, 'it lies somewhere'); assert.strictEqual(Q.phase, 'map'); assert.ok(L.some((e) => e.k === 'search')); const d = Math.hypot(m.x - me.x, m.z - me.z); assert.ok(d > 60 && d < 620, 'metres ' + d); assert.ok(W.path(world, me.x, me.z, m.x, m.z)); assert.ok(M.cars.some((c) => c.post && c.post.p === 'map'));
    for (const c of M.cars) if (c.sentry && c.state === 'live') c.state = 'wait'; const t = Q.tasks.find((q) => q.k === 'charges'); for (let i = 0; i < 90; i++) { put(me, t.spots[0]); run(M, .05); } assert.strictEqual(t.have, 0); let E = []; for (let i = 0; i < 60 && Q.phase === 'map'; i++) { put(me, m); E.push(...run(M, .05)); } assert.strictEqual(Q.phase, 'tasks'); assert.ok(m.done && E.some((e) => e.k === 'map' && e.id === 0));
  }
});
test('the nests: all three have to be shot, and that is all it takes', () => {
  let n = 0; for (let seed = 1; seed < 30 && n < 3; seed++) { const M = make(seed), t = M.raid.tasks.find((q) => q.k === 'nest'); if (!t) continue; n++; run(M, 8); M.deploy(0); run(M, 4); still(M); for (const q of t.spots) { assert.strictEqual(q.egg.alien, 'egg'); assert.ok(!t.done); q.egg.state = 'live'; M.hurt(q.egg.id, 999, 0, 'gun'); run(M, .1); } assert.ok(t.done); } assert.ok(n);
});
test('the aliens come: each kind reaches or hits somebody who stands still, and is out at once when it has had enough', () => {
  for (const k of Object.keys(S.KIND)) { if (k === 'egg') continue;
    const M = make(3), me = M.cars[0]; run(M, 8); M.deploy(0); run(M, 4); still(M); const p = world.places.find((q) => q.id === 'fort') || world.places[0], g = M.cars.find((c) => c.alien === k); put(me, { x: -20, z: -40 }); let at = null; for (let a = 0; a < 6.2 && !at; a += .3) { const x = -20 + Math.sin(a) * 45, z = -40 + Math.cos(a) * 45; if (!W.blocked(world, x, world.height(x, z) + 2, z, -20, world.height(-20, -40) + 1, -40)) at = { x, z }; } assert.ok(at); put(g, at); g.state = 'live'; g.at = 0; g.post = { ...at, p: 'x' }; me.at = -99; me.hp = me.max = 1e5; me.armour = 0; me.guard = 0;
    let hit = 0; for (let i = 0; i < 400 && !hit; i++) { put(me, { x: -20, z: -40 }); me.human = true; for (const e of run(M, .05)) if (e.t === 'hurt' && e.by === g.id) hit = e.n; } assert.ok(hit > 0, k + ' hits'); M.hurt(g.id, 9999, 0, 'gun'); assert.strictEqual(g.state, 'out', k); }
});
test('a car runs a small one down, and a big one stops the car', () => {
  const go = (k) => { const M = make(3), me = M.cars[0]; run(M, 8); M.deploy(0); run(M, 4); still(M); const g = M.cars.find((c) => c.alien === k); put(me, { x: -20, z: -40 }); me.h = 0; me.v = 25; put(g, { x: -20, z: -37.5 }); g.state = 'live'; const hp = g.hp; let L = []; for (let i = 0; i < 3; i++) { me.v = 25; me.h = 0; L.push(...run(M, .05)); } return { lost: hp - g.hp, back: L.find((e) => e.t === 'shove' && e.id === 0), out: g.state === 'out' }; };
  const a = go('breacher'), b = go('crusher'); assert.ok(a.out || a.lost > 30, 'breacher'); assert.ok(!b.out && b.lost > 15, 'crusher'); assert.ok(b.back && Math.abs(b.back.z) > 10 && Math.abs(a.back.z) < 6, 'the big one is a wall');
});
test('the squad is set down together in one place, by helicopter or ship, never jumping where they like', () => {
  const Z = P.size(4), kinds = new Set(); for (let seed = 1; seed < 13; seed++) { const cars = []; for (let i = 0; i < 4 + Z.all; i++) cars.push({ id: i, name: 'S' + i, car: 'vanta', team: i < 4 ? 0 : 1, human: !i }); const M = R.create({ seed, squad: 4, route: 0, cars, world, raid: true }), Y = M.raid.ride; assert.ok(Y, 'seed ' + seed); kinds.add(Y.kind); assert.ok(!M.deploy(0)); M.raid.hurry(M.cars[0]); run(M, 20); const L = M.cars.slice(0, 4); assert.ok(L.every((c) => c.state === 'live' && Math.hypot(c.x - Y.H.x, c.z - Y.H.z) < 75), Y.kind + seed); }
  assert.deepStrictEqual([...kinds].sort(), ['heli', 'ship']);
});
test('the plan is one step after the other: the map, every task once, the nearest next, then the way out', () => {
  const M = make(7), Q = M.raid, me = M.cars[0]; run(M, 8); M.deploy(0); run(M, 4); for (const c of M.cars) if (c.sentry) c.state = 'wait'; me.air = false; for (let i = 0; i < 60 && Q.phase === 'map'; i++) { if (Q.map) put(me, Q.map); M.tick(.05); } assert.strictEqual(Q.phase, 'tasks'); assert.ok(Q.mapAt > 0);
  assert.strictEqual(Q.steps, Q.tasks.length + 2); assert.strictEqual(new Set(Q.plan).size, Q.tasks.length); assert.deepStrictEqual(Q.plan.map(Q.stepOf), Q.tasks.map((_, i) => i + 2)); const d = (t) => Math.hypot(t.x - Q.map.x, t.z - Q.map.z); assert.ok(Q.tasks.every((t) => t.k === 'clear' || d(t) >= d(Q.plan[0]) - 1)); assert.strictEqual(Q.current(), Q.plan[0]); Q.plan[0].done = true; assert.strictEqual(Q.current(), Q.plan[1]);
});
