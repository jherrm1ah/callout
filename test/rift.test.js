const test = require('node:test'), assert = require('node:assert');
const W = require('../shared/riftworld'), R = require('../shared/riftsim');
const world = W.build(), ids = Object.keys(R.CARS);
const field = (n, squad = 1, human) => Array.from({ length: n }, (_, i) => ({ id: i, name: 'D' + i, car: ids[i % ids.length], team: Math.floor(i / squad), human: i === human }));
const play = (m, max = 760) => { const all = []; while (!m.over && m.t < max) { m.tick(1 / 30); all.push(...m.drain()); for (const c of m.cars) assert.ok([c.x, c.y, c.z, c.h, c.v, c.hp].every(Number.isFinite), 'numbers stay numbers'); } return all; };

test('the island is one piece of land: every place can be reached from every other', () => {
  for (const a of W.PLACES) for (const b of W.PLACES) if (a !== b) assert.ok(W.path(world, a.x, a.z, b.x, b.z), `${a.n} to ${b.n}`);
  for (const c of world.crates) assert.ok(c.y > 1 && world.height(c.x, c.z) > 1, 'no crate in the water');
});
test('the best crates are few, there are more good ones and most are plain, and no two of the best stand together', () => {
  const of = (t) => world.crates.filter((c) => c.tier === t), best = of(3); assert.strictEqual(best.length, 30); assert.ok(of(2).length > 60 && of(1).length > of(2).length);
  for (const a of best) for (const b of best) assert.ok(a === b || Math.hypot(a.x - b.x, a.z - b.z) > 45); for (const [id, n] of [['city', 12], ['works', 8], ['airport', 7]]) assert.strictEqual(best.filter((c) => W.placeAt(c.x, c.z).id === id).length, n);
});
test('a red crate always holds a top weapon, a white one never does', () => {
  const TOP = ['hornets', 'needle', 'cutter']; for (let seed = 1; seed <= 25; seed++) { const m = R.create({ seed, cars: field(4, 1, 0), world }); for (const b of m.crates) { const g = b.hold.filter((o) => o.k === 'gun').map((o) => o.id); assert.ok(g.length < 2); if (b.tier === 3) assert.ok(TOP.includes(g[0])); if (b.tier === 1) assert.ok(!['hornets', 'needle'].includes(g[0])); } }
});
test('a normal match has six car weapons, two of them machine guns, and twenty weapons to find, the same for everybody in it, and never all there are', () => {
  const P = require('../shared/riftpool'), A = require('../shared/arms'), H = require('../shared/hands'), sets = new Set(); for (const k in P.KINDS) for (const id of P.KINDS[k]) assert.ok(H.is(id), id);
  for (let seed = 1; seed <= 40; seed++) { const mk = () => R.create({ seed, cars: field(4), world }).pool, q = mk(); assert.deepStrictEqual(q, mk()); assert.strictEqual(q.car.length, 6); assert.strictEqual(q.car.filter((id) => ['longhorn', 'tandem', 'warden', 'outlaws'].includes(id)).length, 2); assert.strictEqual(new Set(q.foot).size, 20); for (const k in P.NORMAL.foot) assert.strictEqual(q.foot.filter((id) => P.KINDS[k].includes(id)).length, P.NORMAL.foot[k], k); assert.ok(!q.foot.includes(H.FREE)); sets.add(q.foot.slice().sort().join()); } assert.ok(sets.size > 20, 'another match, other weapons');
  const m = R.create({ seed: 3, cars: field(4, 1, 0), world }), seen = new Set(), cars = new Set(); let reds = 0; for (const b of m.crates) for (const o of b.hold) { if (o.k === 'gun') cars.add(o.id); if (o.k !== 'hand') continue; seen.add(o.id); assert.ok(m.pool.foot.includes(o.id)); if (b.tier === 3) { reds++; assert.ok(m.pool.rare.includes(o.id)); } if (b.tier === 1) assert.ok(m.pool.plain.includes(o.id)); }
  assert.ok(seen.size > 14 && reds > 10, `${seen.size} kinds, ${reds} in red ones`); for (const id of cars) assert.ok(id === 'rattler' || m.pool.car.includes(id), id); assert.ok(A.isWeapon(m.pool.car[0]));
});
test('upgrade cards make a weapon stronger, drop with whoever goes out, and only come home with a survivor', () => {
  const C = require('../shared/riftcards'), m = R.create({ seed: 5, cars: field(4, 1, 0), world }), [c, o] = m.cars; for (const q of m.cars) Object.assign(q, { state: 'live', at: 0 });
  assert.ok(!m.upgrade(0, 'rattler'), 'nothing without cards'); assert.ok(m.bring(0, 99)); assert.strictEqual(c.cards, C.BRING); assert.ok(!m.bring(0, 2), 'only once'); c.cards = 9; assert.ok(!m.upgrade(0, 'hornets'), 'not one it does not carry'); assert.ok(!m.upgrade(0, 'constructor')); c.weapon = 'hornets';
  const harm = () => { o.hp = o.max = 100; o.armour = 0; o.x = c.x + 9; o.z = c.z; o.y = c.y; m.hit(0, 1, 5); return 100 - o.hp; }, h0 = harm(); for (const left of [8, 6, 3]) { assert.ok(m.upgrade(0, 'hornets')); assert.strictEqual(c.cards, left); } assert.ok(!m.upgrade(0, 'hornets'), 'three levels'); assert.ok(Math.abs(harm() / h0 - 1.45) < .02); assert.ok(m.upgrade(0, 'sentry')); assert.strictEqual(c.lv.sentry, 1); c.foot = 9; assert.ok(!m.upgrade(0, 'sentry'), 'the trunk is shut'); c.foot = 0;
  o.cards = 4; o.coins = 120; c.cards = 1; c.coins = 250; m.hurt(1, 999, 0, 'gun'); for (let i = 0; i < 40 && o.state !== 'out'; i++) m.hurt(1, 999, 0, 'gun'); assert.strictEqual(o.state, 'out'); assert.deepStrictEqual([o.cards, o.coins], [0, 0]); const b = m.crates[m.crates.length - 1]; assert.deepStrictEqual([b.own.cards, b.own.coins], [4, 120]); Object.assign(c, { x: b.x, y: b.y, z: b.z, v: 0 }); m.tick(1 / 30); assert.ok(!b.hold.some((e) => e.k === 'purse'), 'cards and coins go along by themselves'); assert.deepStrictEqual([c.cards, c.coins], [5, C.PURSE]);
  assert.deepStrictEqual(C.home(c, true), { cards: C.HOME, coins: C.PURSE }); assert.deepStrictEqual(C.home(c, false), { cards: 0, coins: 0 }); assert.deepStrictEqual(C.home({ cards: NaN, coins: 1e9 }, true), { cards: 0, coins: C.PURSE });
});
test('roads carry a car: over the bridges, through the tunnel and under the city', () => {
  for (const r of world.roads) for (const q of r.p) { if (r.id === 'gap') continue; const f = W.floor(world, q.x, q.z, q.y + .5); assert.ok(Math.abs(f.y - q.y) < .7, `${r.id} at ${q.x | 0}, ${q.z | 0}`); assert.ok(q.y > 1.5); }
  const y = W.floor(world, -176, 16, 5.2).y; assert.ok(Math.abs(y - 5) < .1, 'the underpass runs below'); assert.ok(Math.abs(W.floor(world, -176, 16, 14.2).y - 14) < .3, 'and the street above it');
  const d = world.decks.find((q) => q.id === 'coast bridge'); assert.ok(W.floor(world, 735, 16, 8).y > 6); assert.ok(W.floor(world, 735, 16, -4).y < 0, 'a boat passes below'); assert.ok(d);
});
test('things in the way stop a car, and walls stop bullets', () => {
  const b = world.buildings.find((q) => q.kind === 'tower'), o = W.push(world, b.x + b.a + .5, b.z, b.y, 1.5); assert.ok(o[0] >= b.x + b.a + 1.49);
  assert.ok(W.blocked(world, b.x - b.a - 20, b.y + 1.5, b.z, b.x + b.a + 20, b.y + 1.5, b.z)); assert.ok(W.ahead(world, b.x - b.a - 10, b.z, b.y, 1, 0, 30, 1.5));
});
test('a solo match runs from the carrier to one winner', () => {
  for (const seed of [11, 12]) { const m = R.create({ seed, cars: field(20), world }), e = play(m); assert.ok(m.over, 'it ends'); assert.ok(m.t > 180 && m.t < 560, `in good time: ${m.t}`); assert.deepStrictEqual(m.cars.map((c) => c.place).sort((a, b) => a - b), Array.from({ length: 20 }, (_, i) => i + 1)); assert.strictEqual(e.filter((x) => x.t === 'deploy').length, 20); assert.ok(e.filter((x) => x.t === 'loot').length > 15); assert.ok(e.some((x) => x.t === 'drop')); assert.strictEqual(e.filter((x) => x.t === 'end').length, 1); }
});
test('a full match of a hundred cars ends in good time, and everybody has a place', () => {
  const m = R.create({ seed: 21, cars: field(100), world }), e = play(m); assert.ok(m.over && m.t > 240 && m.t < 560, `in good time: ${m.t}`); assert.strictEqual(new Set(m.cars.map((c) => c.place)).size, 100); assert.strictEqual(e.filter((x) => x.t === 'deploy').length, 100);
});
test('on the carrier: ten rows on deck, nobody inside anybody else, and whoever looks stands next to the door', () => {
  for (const me of [-1, 0, 7, 58, 99]) { const L = Array.from({ length: 100 }, (_, i) => R.seatOf(i, 100, me)).filter((q) => q[2] < R.ROWS); assert.strictEqual(L.length, 40); assert.strictEqual(new Set(L.map((q) => q[0] + ' ' + q[1])).size, 40); if (me >= 0) { const q = R.seatOf(me, 100, me); assert.strictEqual(q[0], -3.7); assert.strictEqual(q[2], 2); } }
});
test('cars are a good deal slower than on a race track, and no challenge asks for more than they can do', () => { for (const k of ids) { const t = R.CARS[k].top * 3.6; assert.ok(t > 95 && t < 150, k); } assert.ok(R.CARS.vanta.top * 1.2 * 3.6 > R.FEATS.find((f) => f.k === 'fast').of); });
test('no person is left in peace: rivals come for them within a minute, a few and never a crowd', () => {
  for (const seed of [1, 6]) { const m = R.create({ seed, cars: field(100, 1, 0), world }), h = m.cars[0]; let at = 0, most = 0; while (m.t < 150 && h.state !== 'out') { m.tick(1 / 20); m.drain(); if (h.state === 'truck' && m.truck.open && m.truck.s > 900) m.deploy(0); if (h.state !== 'live') continue; const n = m.cars.filter((c) => c !== h && c.state === 'live' && c.ai.prey === h && Math.hypot(c.x - h.x, c.z - h.z) < 900).length; if (n && !at) at = m.t - h.at; most = Math.max(most, n); }
    assert.ok(at > 0 && at < 60, `after ${at} s`); assert.ok(most >= 2 && most <= 5, `${most} at once`); }
});
test('the same seed is the same match', () => { const run = () => { const m = R.create({ seed: 5, cars: field(20), world }); for (let i = 0; i < 3600; i++) m.tick(1 / 30); return JSON.stringify(m.snapshot()); }; assert.strictEqual(run(), run()); });
test('squads: a driver who falls can be brought back by a mate, and a squad places as one', () => {
  const m = R.create({ seed: 3, squad: 4, cars: field(20, 4, 0), world }); while (!m.truck.open) m.tick(1 / 30); assert.ok(m.deploy(0)); for (let i = 0; i < 200; i++) m.tick(1 / 30); const me = m.by.get(0), mate = m.by.get(1); if (mate.state === 'truck') m.deploy(1);
  assert.strictEqual(m.hurt(0, 50, 1, 'gun'), 0, 'mates cannot hurt each other'); me.armour = 0; m.hurt(0, 500, 9, 'gun'); assert.strictEqual(me.state, 'down'); mate.x = me.x + 4; mate.z = me.z; mate.y = me.y;
  mate.human = true; for (let i = 0; i < 160 && me.state === 'down'; i++) { mate.x = me.x + 4; mate.z = me.z; mate.v = 0; m.tick(1 / 30); } assert.strictEqual(me.state, 'live'); assert.ok(me.hp > 20);
  mate.human = false; me.human = false; play(m); const t = new Map(); for (const c of m.cars) { if (!t.has(c.team)) t.set(c.team, c.place); assert.strictEqual(t.get(c.team), c.place); } assert.deepStrictEqual([...t.values()].sort(), [1, 2, 3, 4, 5]);
});
test('a person: moves are checked, crates are opened, kits repair, the zone burns', () => {
  const m = R.create({ seed: 8, cars: field(20, 1, 0), world }); assert.strictEqual(m.deploy(0), false, 'not before the doors open'); while (!m.truck.open) m.tick(1 / 30); assert.ok(m.deploy(0)); assert.strictEqual(m.deploy(0), false); m.tick(1 / 30); const c = m.by.get(0);
  assert.ok(m.move(0, c.x + 1, c.y, c.z, 0, 40)); assert.strictEqual(m.move(0, c.x + 900, c.y, c.z, 0, 40), false); assert.strictEqual(m.move(0, NaN, 0, 0, 0, 0), false);
  const b = m.crates.find((q) => !q.open); c.x = b.x; c.y = b.y; c.z = b.z; c.v = 0; m.drain(); m.tick(1 / 30); assert.ok(!b.open, 'the rest waits to be chosen'); assert.ok(m.drain().some((e) => e.t === 'stash' && e.id === 0 && e.k === 'small')); for (const o of b.hold.slice()) for (let k = 0; k < 5 && !m.may(0, b.i, o.n); k++) m.take(0, b.i, o.n, 'sentry'); c.armour = 0;
  c.hp = 20; c.kits = 1; c.armour = 0; assert.ok(m.kit(0)); for (let i = 0; i < 110 && c.state === 'live'; i++) m.tick(1 / 30); assert.ok(c.hp > 40); assert.strictEqual(c.kits, 0);
  assert.ok(m.power(0) || c.cd > 0); m.zone.i = 3; m.zone.hurt = 7; m.zone.r = 10; m.zone.x = 1500; m.zone.still = true; m.zone.t = 99; const was = c.hp; c.x = 0; c.z = 500; for (let i = 0; i < 30; i++) m.tick(1 / 30); assert.ok(c.hp < was);
});
test('rewards stay under a thousand coins, and the ranks go up', () => {
  assert.ok(R.reward({ place: 1, teams: 20, kos: 19 }).coins <= 990); assert.ok(R.reward({ place: 1, teams: 20, kos: 2 }).coins > R.reward({ place: 9, teams: 20, kos: 2 }).coins); 
  const P = (o, at = 0) => R.points(Object.assign({ place: 20, teams: 40, squad: 1, sec: 300, kos: 0 }, o), at).total; assert.ok(P({ place: 40, sec: 60 }, 600) < 0); assert.ok(P({ place: 1, kos: 3 }) > 40); assert.strictEqual(P({ place: 40, sec: 10 }, 0), 0, 'nobody falls below nothing');
  for (const k of ['kos', 'assists', 'revives', 'objectives', 'challenges', 'sec']) assert.ok(P({ [k]: k === 'sec' ? 440 : 2 }) > P({ sec: k === 'sec' ? 0 : 300 }), `${k} earns points`); assert.ok(P({ place: 1, teams: 10, squad: 4 }) > P({ place: 1, teams: 10 }), 'a squad victory'); assert.ok(P({ kos: 3 }, 12000) < P({ kos: 3 }, 100), 'harder at the top'); assert.ok(P({ quit: true, kos: 8 }, 900) < -20);
  const F = R.FROM; assert.deepStrictEqual(R.RANKS, ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Rift Master']); assert.strictEqual(R.tier(0).n, 'Bronze V'); assert.strictEqual(R.tier(F[1] - 1).n, 'Bronze I'); assert.strictEqual(R.tier(F[1]).n, 'Silver V'); assert.strictEqual(R.tier(F[4] - 1).n, 'Platinum I'); assert.strictEqual(R.tier(F[4]).n, 'Diamond V'); assert.strictEqual(R.tier(F[5] - 1).n, 'Diamond I'); assert.strictEqual(R.tier(F[5]).n, 'Rift Master'); assert.strictEqual(R.tier(F[5] * 9).n, 'Rift Master'); assert.strictEqual(R.tier(350).at, 150);
  for (let s = 0; s < 50; s++) assert.strictEqual(new Set(R.feats(s).map((f) => f.k)).size, 3); assert.deepStrictEqual(R.feats(9), R.feats(9));
});
test('Rift Master takes two to three months of good matches, and nobody is there sooner', () => {
  const climb = (r, perDay) => { let p = 0, d = 0; for (; d < 2000 && R.tier(p).n !== 'Rift Master'; d++) for (let k = 0, got = 0; k < perDay; k++) { const t = R.points(Object.assign({ teams: 100, squad: 1 }, r), p, Math.max(0, R.DAY - got)).total; p += t; got += t; assert.ok(got <= R.DAY); } return d; };
  const good = { place: 5, sec: 380, kos: 4, challenges: 2 }, best = { place: 1, sec: 400, kos: 8, challenges: 3, objectives: 2 }, fair = { place: 40, sec: 250, kos: 1, challenges: 1 };
  const d = climb(good, 8); assert.ok(d >= 60 && d <= 95, `${d} days`); assert.ok(climb(best, 40) >= 60, 'winning all day long does not get round it'); assert.strictEqual(climb(fair, 8), 2000, 'the middle of the field does not arrive by playing on');
});
test('ranks from before the long climb and from before the six ranks are brought along, once', () => {
  let b = -1; for (let p = 0; p < 7000; p += 7) { const n = R.longer(p); assert.ok(n >= b); b = n; }
  for (const pts of [0, 700, 5200, 16000, 40000]) { const k = R.renew({ v: 2, pts, top: pts, had: 0 }); assert.strictEqual(k.pts, pts, 'nobody loses points'); assert.strictEqual(k.had, R.tier(pts).i); assert.strictEqual(k.v, 3); assert.strictEqual(k.stop, pts); assert.strictEqual(k.sg, 0); k.sg = 4; assert.deepStrictEqual(R.renew(Object.assign({}, k)), k, 'a second time changes nothing'); }
  for (let had = 0; had <= 6; had++) assert.ok(R.renew({ v: 2, pts: 0, top: 0, had }).had <= 5); assert.ok(R.renew({ pts: 1200, top: 3000 }).had >= 4);
});
test('a snapshot is small enough to send ten times a second', () => { const m = R.create({ seed: 2, cars: field(20), world }); for (let i = 0; i < 2000; i++) m.tick(1 / 30); assert.ok(JSON.stringify(m.snapshot()).length < 2600); });

test('a player spends ammunition, is put back on land, and can leave', () => {
  const m = R.create({ seed: 5, cars: field(20, 1, 0), world }); while (!m.truck.open) m.tick(1 / 30); assert.ok(m.deploy(0)); m.tick(1 / 30); const me = m.by.get(0), had = me.ammo;
  assert.ok(m.spend(0, 5)); assert.strictEqual(me.ammo, had - 5); assert.strictEqual(m.spend(0, 1e6), false); assert.strictEqual(me.ammo, had - 5);
  const hp = me.hp + me.armour; me.x = 1990; me.z = 1990; me.y = -4; const at = m.rescue(0); assert.ok(at && at.y > 0, 'back on land'); assert.ok(me.hp + me.armour < hp, 'and it cost something');
  m.leave(0); assert.strictEqual(me.state, 'out'); assert.ok(me.place > 1); assert.strictEqual(m.spend(0, 1), false);
});
test('what matters in a match is never dropped from the news, however long nobody listens', () => {
  const m = R.create({ seed: 9, cars: field(20), world }); while (!m.over && m.t < 760) m.tick(1 / 30); const L = m.drain(); assert.ok(m.over); assert.strictEqual(L.filter((e) => e.t === 'end').length, 1); assert.strictEqual(L.filter((e) => e.t === 'ko').length, 19);
});
test('a Recall Station: a car stops under it, the time runs, and everybody of the squad who is out comes back', () => {
  assert.ok(world.recalls.length >= 9); for (const q of world.recalls) { assert.ok(!W.push(world, q.x, q.z, q.y, 1.5).hit); const p = W.push(world, q.x, q.z, q.y, 1.5); assert.ok(Math.hypot(p[0] - q.x, p[1] - q.z) < .01, 'a car fits under it'); assert.ok(W.path(world, 16, 16, q.x, q.z)); }
  for (const lost of [[1], [1, 2], [1, 2, 3]]) {
    const m = R.create({ seed: 4, squad: 4, cars: field(40, 4, 0), world }); while (!m.truck.open) m.tick(1 / 30); for (let i = 0; i < 8; i++) m.deploy(i); m.tick(1 / 30); const me = m.by.get(0), q = m.recalls[0], stand = (n, f) => { for (let i = 0; i < n * 30; i++) { Object.assign(me, { x: q.x, y: q.y, z: q.z, v: 0, air: false, hp: me.max }); if (f) f(); m.tick(1 / 30); } };
    for (const c of m.cars) if (c.team && c.i > 7) c.x = c.x; for (const i of lost) { m.hurt(i, 1000, 5, 'gun'); m.hurt(i, 1000, 5, 'gun'); assert.strictEqual(m.by.get(i).state, 'out'); } m.drain(); for (const i of [1, 2, 3]) if (!lost.includes(i)) Object.assign(m.by.get(i), { human: true });
    stand(4); assert.ok(q.t > 3.5); assert.strictEqual(m.fallen(0).length, lost.length); const foe = m.by.get(4); foe.human = true; stand(3, () => Object.assign(foe, { x: q.x + 4, y: q.y, z: q.z, v: 0, air: false, hp: foe.max, state: 'live' })); assert.ok(q.held && q.t < 4.5, 'a rival under it holds it up'); foe.x = 900; foe.z = 900; foe.y = W.floor(world, 900, 900, 99).y; stand(5);
    const e = m.drain(); assert.strictEqual(m.fallen(0).length, 0, 'all of them'); assert.strictEqual(e.find((x) => x.t === 'recall').at.length, lost.length); for (const i of lost) { const c = m.by.get(i); assert.strictEqual(c.state, 'live'); assert.strictEqual(c.place, 0); assert.strictEqual(c.weapon, 'rattler'); } assert.strictEqual(me.revives, lost.length); assert.strictEqual(me.objectives, 1); assert.ok(q.cool > 60); assert.ok(!m.over);
  }
});
test('assists, boxes with a name on them, and mates who go where a player points', () => {
  const m = R.create({ seed: 7, squad: 4, cars: field(40, 4, 0), world }); while (!m.truck.open) m.tick(1 / 30); for (let i = 0; i < 8; i++) m.deploy(i); for (let i = 0; i < 240; i++) m.tick(1 / 30); const [me, a, , , x] = m.cars; x.hp = x.max; x.armour = 0; x.hits = {}; m.hurt(x.id, 20, 1, 'gun'); m.hurt(x.id, 900, 0, 'gun'); assert.strictEqual(me.kos, 1); assert.strictEqual(a.assists, 1); assert.strictEqual(me.assists, 0);
  m.hurt(x.id, 900, 0, 'gun'); const b = m.crates[m.crates.length - 1]; assert.strictEqual(b.own.who, 4); m.drain(); Object.assign(me, { x: b.x, y: b.y, z: b.z, v: 0 }); m.tick(1 / 30); assert.ok(m.drain().some((e) => e.t === 'stash' && e.id === 0 && e.i === b.i)); assert.ok(b.hold.length > 0 && !b.open, 'nobody of the squad takes the rest while a player stands there');
  assert.ok(!m.order(0, 'constructor', 0, 0)); assert.ok(!m.order(0, 'go', 1e9, 0)); const to = world.recalls.slice().sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0]; for (const c of m.cars) if (c.team) { c.state = 'out'; } m.cars[8].state = 'live'; m.cars[8].human = true; const d0 = Math.hypot(a.x - to.x, a.z - to.z); Object.assign(me, { x: to.x + 30, z: to.z, moved: m.t }); Object.assign(m.zone, { i: -1, t: 999, r: R.WIDEST, nr: R.WIDEST }); assert.ok(m.order(0, 'go', to.x, to.z)); assert.ok(!m.order(0, 'go', to.x, to.z), 'not twice at once'); let near = d0; for (let i = 0; i < 400; i++) { m.tick(1 / 30); near = Math.min(near, Math.hypot(a.x - to.x, a.z - to.z)); } assert.ok(near < d0 * .75 || d0 < 40, 'on the way');
});
test('the empty warehouses: nothing in the way, a jump clears the gap, the roof stops a car from below and holds one from above', () => {
  const W = require('../shared/riftworld'); assert.strictEqual(world.sheds.length, 3);
  for (const q of world.sheds) {
    const at = (u, v) => [q.x + u * q.c + v * q.s, q.z - u * q.s + v * q.c]; assert.ok(!world.solids.some((s) => s.k !== 'shed' && s.k !== 'lip' && W.shed(world, s.x, s.z)), 'clear inside');
    for (let v = -60; v <= 60; v += 4) assert.ok(Math.abs(world.height(...at(0, v)) - q.y) < .35, 'flat from door to door');
    const c = { y: q.y, vy: 0, air: false }; let bumps = 0, high = 0; for (let v = -58; v < 58; v += .5) { const [x, z] = at(0, v); c.x = x; c.z = z; W.push(world, x, z, c.y, 1.4, () => bumps++); R.settle(c, W.floor(world, x, z, c.y).y, 1 / 60); W.lid(world, c); high = Math.max(high, c.y - q.y); }
    assert.strictEqual(bumps, 0); assert.ok(high > 3.5 && high < q.top - q.y - 2.5, `it flies: ${high}`);
    const up = { x: q.x, z: q.z, y: q.top - 2, vy: 9, air: true }; W.lid(world, up); assert.ok(up.vy === 0 && up.y < q.top - 2.5); assert.strictEqual(W.floor(world, q.x, q.z, q.top + 5).y, q.top);
  }
});
test('every tank stands in the open, one in each of its six places', () => {
  for (let seed = 1; seed <= 20; seed++) { const m = R.create({ seed, cars: field(2), world }); assert.strictEqual(m.rigs.length, 6); for (const r of m.rigs) assert.ok(!world.solids.some((s) => W.dist(s, r.x, r.z) < 4.9), `seed ${seed}, tank ${r.i}`); }
});
test('Rift Gates: three pairs; in at one end, out at the other as fast, then a rest, and shut for good outside the zone', () => {
  assert.strictEqual(world.gates.length, 6); for (const g of world.gates) { assert.strictEqual(world.gates[g.to].to, g.i); const o = world.gates[g.to]; assert.ok(Math.hypot(g.x - o.x, g.z - o.z) > 1000, 'worth the trip'); assert.ok(!world.solids.some((s) => { const dx = s.x - g.x, dz = s.z - g.z, d = dx * g.s + dz * g.c; return d > 1 && d < 50 && Math.abs(dx * g.c - dz * g.s) - s.r < 2.5 && !s.a; }), 'a clear run out'); }
  for (const back of [1, -1]) for (const g of world.gates) {
    const m = R.create({ seed: 4, cars: field(4, 1, 0), world }), c = m.cars[0], o = world.gates[g.to]; Object.assign(c, { state: 'live', x: g.x + g.s * 2 * back, z: g.z + g.c * 2 * back, y: g.y, h: g.ry + (back > 0 ? Math.PI : 0), v: 40 }); const [x, z] = [g.x - g.s * back, g.z - g.c * back];
    assert.strictEqual(m.through(c.x, c.z, x, z, c.y), g.i); assert.strictEqual(m.through(c.x + g.c * 8, c.z - g.s * 8, x + g.c * 8, z - g.s * 8, c.y), -1, 'past it is not through it'); assert.ok(m.gate(0, g.i)); assert.ok(Math.hypot(c.x - o.x, c.z - o.z) < 5); assert.strictEqual(c.v, 40); assert.ok(Math.abs(Math.sin(c.h - o.ry)) < .01 && Math.cos(c.h - o.ry) > .99, 'facing out'); assert.strictEqual(m.rift(g.i), 'open'); assert.strictEqual(m.rift(g.to), 'open'); assert.strictEqual(m.rift((g.i + 2) % 6), 'ready');
    for (let i = 0; i < 160; i++) m.machines(1 / 30); assert.strictEqual(m.rift(g.to), 'rest'); assert.ok(!m.gate(0, g.to)); for (let i = 0; i < 30 * 31; i++) m.machines(1 / 30); assert.strictEqual(m.rift(g.i), 'ready'); assert.ok(!m.gate(0, g.i), 'not from across the island'); Object.assign(m.zone, { i: 2, x: g.x, z: g.z, r: 300 }); assert.strictEqual(m.rift(g.i), 'shut'); assert.ok(!m.gate(0, g.to));
  }
});
test('lifts: drive on, go up, drive onto the roof; it comes back down, and one match does not move the lifts of another', () => {
  assert.strictEqual(world.lifts.length, 7); const other = R.create({ seed: 1, cars: field(2), world });
  world.lifts.forEach((q0, i) => {
    const m = R.create({ seed: 4, cars: field(2, 1, 0), world }), c = m.cars[0], w = m.w, q = w.lifts[i], go = (n, v, f) => { for (let k = 0; k < n * 60; k++) { const p = W.push(w, c.x + q.s * v / 60, c.z + q.c * v / 60, c.y, 1.4); c.x = p[0]; c.z = p[1]; R.settle(c, W.floor(w, c.x, c.z, c.y).y, 1 / 60); W.lid(w, c); m.machines(1 / 60); if (f && f()) return; } };
    Object.assign(c, { state: 'live', x: q.x - q.s * 12, z: q.z - q.c * 12, y: q.base, h: q.ry, vy: 0, air: false }); go(4, 7, () => (c.x - q.x) * q.s + (c.z - q.z) * q.c > -.5); go(9, 0, () => q.up === 1 && !q.go); assert.ok(Math.abs(c.y - q.top) < .1, `up there: ${c.y - q.top}`); go(2, 7); assert.ok(Math.abs(c.y - q.top) < 1 && !c.air, 'on the roof'); go(11, 0); assert.strictEqual(q.up, 0, 'back down'); assert.strictEqual(q0.y, q0.base); assert.strictEqual(other.w.lifts[i].up, 0);
  });
});
test('nobody sees the island half built, and there is only one of it', () => {
  const f = require.resolve('../shared/riftworld'), was = require.cache[f]; delete require.cache[f]; const N = require(f); require.cache[f] = was; const a = N.make(), b = N.make(); let q; while (!(q = a.next()).done) { assert.strictEqual(N.ready, false); assert.strictEqual(N.world, null); } assert.strictEqual(N.world, q.value); assert.ok(q.value.crates.length > 100 && q.value.gates.length === 6 && q.value.lifts.length === 7); let r; while (!(r = b.next()).done); assert.strictEqual(r.value, q.value);
});
test('a player whose phone was put aside for a moment is worn down to a third at most, and is fair game again after', () => {
  const m = R.create({ seed: 3, cars: field(6, 1, 0), world }), c = m.cars[0]; Object.assign(c, { state: 'live', armour: 0, away: true }); for (const how of ['gun', 'zone', 'gun']) m.hurt(0, 999, how === 'gun' ? 3 : null, how);
  assert.strictEqual(c.state, 'live'); assert.ok(Math.abs(c.hp - c.max * .3) < 1e-6, `${c.hp} of ${c.max}`); c.hp = 5; m.hurt(0, 50, 3, 'gun'); assert.strictEqual(c.hp, 5, 'and one who was lower than that gains nothing'); c.away = false; m.hurt(0, 50, 3, 'gun'); assert.strictEqual(c.state, 'out');
});
test('a Skydrop comes down where a player can see it, and nobody can open it in the air', () => {
  let near = 0, all = 0; for (let seed = 1; seed <= 8; seed++) {
    const m = R.create({ seed, cars: field(6, 1, 0), world }), c = m.cars[0]; while (m.zone.i < 0) m.tick(1 / 20); m.drain(); const Z = m.zone, A = world.crates.filter((q) => Math.hypot(q.x - Z.nx, q.z - Z.nz) < Z.nr * .6), a = A[seed * 9 % A.length]; for (const q of m.cars) q.state = 'live'; for (const q of m.cars.slice(1)) Object.assign(q, { hp: 1e6, max: 1e6 });
    const stay = () => Object.assign(c, { x: a.x, z: a.z, y: world.height(a.x, a.z), hp: c.max, state: 'live', v: 0, foot: 0 }); stay(); let drops = 0; while (m.t < R.DROPS[1] - 1 && !m.over) { stay(); m.tick(1 / 20); for (const e of m.drain()) if (e.t === 'drop') { drops++; const b = m.crates[e.i]; assert.strictEqual(b.fall > R.SKY.free, true, 'the plane comes first'); assert.ok(world.height(b.x, b.z) > 3); all++; const d = Math.hypot(b.x - a.x, b.z - a.z); if (d >= R.SKY.near[0] - 1 && d <= R.SKY.near[1] + 1) near++; Object.assign(c, { x: b.x, y: b.y, z: b.z }); m.tick(1 / 20); assert.ok(!b.open, 'not in the air'); } } assert.strictEqual(drops, 1);
  } assert.strictEqual(all, 8); assert.strictEqual(near, all, 'always within sight of the player');
});
test('out of a Skydrop a player takes only what they pick, five medkits at most, and the trunk can be emptied again', () => {
  const m = R.create({ seed: 4, cars: field(4, 1, 0), world }), c = m.cars[0]; for (const q of m.cars) q.state = 'live'; while (!m.crates.some((b) => b.tier > 3)) { Object.assign(c, { x: 0, z: 0, y: world.height(0, 0), hp: c.max, state: 'live' }); for (const q of m.cars.slice(1)) Object.assign(q, { hp: q.max, state: 'live' }); m.tick(1 / 20); }
  for (const q of m.cars.slice(1)) q.state = 'out'; const b = m.crates.find((q) => q.tier > 3), at = () => Object.assign(c, { x: b.x + 3, y: b.y, z: b.z, v: 0, hp: c.max, state: 'live', foot: 0 }), it = (k) => b.hold.find((q) => q.k === k); at(); const n = it('kit').n; assert.ok(!m.take(0, b.i, n), 'not in the air'); b.fall = 0; c.kits = 0; c.weapon = 'rattler'; c.spare = null; const had = JSON.stringify([c.weapon, c.spare, c.kits, c.up]); m.tick(1 / 20); assert.ok(!b.open); assert.strictEqual(JSON.stringify([c.weapon, c.spare, c.kits, c.up]), had, 'nothing by itself');
  c.x += 30; assert.ok(!m.take(0, b.i, n), 'too far'); at(); const [g1, g2] = b.hold.filter((q) => q.k === 'gun'); assert.notStrictEqual(g1.id, g2.id); assert.ok(m.take(0, b.i, g1.n)); assert.deepStrictEqual([c.weapon, c.spare], ['rattler', g1.id]); assert.ok(!m.take(0, b.i, g1.n), 'only once'); assert.ok(m.take(0, b.i, g2.n)); assert.strictEqual(c.spare, g2.id); assert.ok(b.hold.some((q) => q.id === g1.id), 'the one it replaced lies in the box');
  for (let k = 0; k < 3; k++) assert.ok(m.take(0, b.i, n)); assert.ok(!m.take(0, b.i, n)); c.kits = R.KITS; assert.strictEqual(R.KITS, 5); assert.ok(m.toss(0, 'kit')); assert.strictEqual(c.kits, 4); assert.strictEqual(it('kit').q, 1); c.kits = 5; assert.strictEqual(m.may(0, b.i, it('kit').n), 'full'); assert.ok(!m.take(0, b.i, it('kit').n), 'five and no more');
  c.x += 60; c.y = world.height(c.x, c.z); const L = m.crates.length; assert.ok(m.toss(0, 'gun', 'rattler')); assert.deepStrictEqual([c.weapon, c.spare], [g2.id, null]); assert.ok(!m.toss(0, 'gun', g2.id), 'the last one stays on'); assert.ok(!m.toss(0, 'gun', 'constructor')); assert.ok(!m.toss(0, 'hand', 'nonsense')); const d = m.crates[L]; assert.ok(d && !d.open && d.hold[0].id === 'rattler'); m.tick(1 / 20); assert.ok(!d.open, 'it is not picked up by itself'); assert.ok(m.take(0, d.i, d.hold[0].n)); assert.ok(d.open); assert.strictEqual(c.spare, 'rattler');
  c.foot = 9; assert.ok(!m.toss(0, 'kit'), 'the trunk is shut on foot'); c.foot = 0; const r = m.cars[1]; Object.assign(r, { x: b.x, y: b.y, z: b.z, state: 'live', at: 0 }); m.tick(1 / 30); assert.ok(b.open, 'a rival takes the rest');
});
test('alone: who goes out while fifty others are still in comes back every time, on a lift of a station inside the ring, and nobody else does', () => {
  const start = (squad = 1, n = 100) => { const m = R.create({ seed: 9, squad, cars: field(n, squad, 0), world }); m.zone.i = 0; Object.assign(m.zone, { t: 900, still: true, x: 0, z: 0, r: 1300, nx: 0, nz: 0, nr: 760, hurt: 1 }); m.truck.open = m.truck.gone = true; for (const c of m.cars) Object.assign(c, { state: 'live', x: -1700 + (c.i % 10) * 9, z: 1500 + (c.i / 10 | 0) * 9, y: 40, human: true }); for (const c of m.cars) if (c.i > 1) c.human = false; m.drain(); return m; };
  const only = (m, n) => { for (const c of m.cars) if (c.i >= n) c.state = 'out'; }, run = (m, s) => { for (let i = 0; i < s * 30; i++) { for (const c of m.cars) if (c.state === 'live') { c.hp = Math.max(c.hp, 60); if (c.i) { c.x = -1700 + (c.i % 10) * 9; c.z = 1500 + (c.i / 10 | 0) * 9; } } m.tick(1 / 30); } };
  const m = start(), c = m.cars[0]; Object.assign(c, { weapon: 'hammer', spare: 'cutter', kits: 4, cards: 3, coins: 50 }); m.hurt(0, 9999, 5, 'gun'); assert.strictEqual(c.state, 'out'); assert.strictEqual(c.ret, 8); const ko = m.drain().find((e) => e.t === 'ko'); assert.strictEqual(ko.ret, 8); assert.strictEqual(ko.left, 99); assert.strictEqual(m.cars[5].kos, 1); const box = m.crates[m.crates.length - 1]; assert.deepStrictEqual([box.own.weapon, box.own.kits, box.own.cards], ['hammer', 4, 3]);
  const q = m.recalls[ko.q]; assert.ok(q && Math.hypot(q.x, q.z) < 1300); run(m, 7.5); assert.strictEqual(c.state, 'out'); assert.ok(q.back > 0, 'the station shows it'); run(m, .6); assert.strictEqual(c.state, 'live'); assert.strictEqual(q.back, 0); assert.ok(Math.abs(Math.hypot(c.x - q.x, c.z - q.z) - R.PAD.far) < .01, 'on one of the four lifts'); assert.ok(c.y < W.floor(world, c.x, c.z, q.y + 4).y - 3, 'under the ground'); assert.ok(!c.air); { const clear = (x, z, y, r) => { const p = W.push(world, x, z, y, r); return Math.hypot(p[0] - x, p[1] - z) < .01; }; for (const s of m.recalls) for (let k = 0; k < 4; k++) { const a = s.ry + k * Math.PI / 2, S = Math.sin(a), C = Math.cos(a), px = s.x + S * R.PAD.far, pz = s.z + C * R.PAD.far, y = W.floor(world, px, pz, s.y + 4).y; assert.ok(clear(px, pz, y, R.PAD.r + .3), `station ${s.i}, side ${k}: room for the lift`); for (let d = 2; d <= 8; d += .5) assert.ok(clear(px - S * d, pz - C * d, y + .5, .8), `station ${s.i}, side ${k}: nothing before the camera`); } } assert.deepStrictEqual([c.hp, c.weapon, c.spare, c.kits, c.cards, c.place], [c.max, 'rattler', null, 1, 0, 0]); assert.strictEqual(m.drain().find((e) => e.t === 'recall').at[0][0], 0);
  assert.strictEqual(m.hurt(0, 50, 5, 'gun'), 0, 'nothing hurts them yet'); const px = c.x, pz = c.z; m.move(0, c.x + 3, c.y, c.z, 0, 9); assert.ok(!m.exit(0) && !m.power(0)); run(m, 1.5); assert.ok(c.rise > 0 && c.x === px && c.z === pz, 'the lift holds the car'); run(m, 1.5); assert.ok(!c.rise && Math.abs(c.y - W.floor(world, c.x, c.z, q.y + 4).y) < .01, 'on the ground'); run(m, 2.8); assert.ok(m.hurt(0, 5, 5, 'gun') > 0); for (let n = 2; n < 5; n++) { m.hurt(0, 9999, 6, 'gun'); assert.strictEqual(c.ret, 8, 'time ' + n); run(m, 14.5); assert.strictEqual(c.state, 'live'); assert.strictEqual(c.backs, n); } only(m, 50); const k6 = m.cars[6].kos; m.hurt(0, 9999, 6, 'gun'); assert.strictEqual(c.state, 'out'); assert.ok(!(c.ret > 0), 'too few are left'); assert.strictEqual(m.cars[6].kos, k6 + 1); assert.strictEqual(c.place, m.left() + 1); run(m, 10); assert.strictEqual(c.state, 'out');
  { const m = start(), c = m.cars[0]; m.hurt(0, 9999, 5, 'gun'); run(m, 8.2); assert.ok(c.guard > m.t); m.cars[5].x = c.x + 9; m.cars[5].z = c.z; assert.ok(m.hurt(5, 2, 0, 'gun') > 0); assert.ok(m.hurt(0, 5, 5, 'gun') > 0, 'who shoots can be shot'); }
  { const m = start(); only(m, 51); m.hurt(0, 9999, 5, 'gun'); assert.strictEqual(m.cars[0].ret, 8, 'fifty others'); } { const m = start(); only(m, 50); m.hurt(0, 9999, 5, 'gun'); assert.ok(!m.cars[0].ret, 'forty-nine others'); assert.strictEqual(m.cars[0].place, 50); }
  { const m = start(); m.hurt(9, 9999, 5, 'gun'); assert.ok(!m.cars[9].ret, 'not a rival'); m.leave(0); assert.ok(!m.cars[0].ret, 'nor who left'); m.hurt(1, 9999, 5, 'gun'); assert.ok(m.cars[1].ret > 0); m.leave(1); run(m, 9); assert.strictEqual(m.cars[1].state, 'out', 'left while waiting'); }
  { const m = start(4); for (const c of m.cars) if (c.i < 4) { c.human = true; } for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) m.hurt(i, 9999, 5, 'gun'); assert.ok(m.cars.slice(0, 4).every((c) => c.state === 'out' && !c.ret), 'squads have their own way'); }
  { const m = start(); Object.assign(m.zone, { r: 60, x: m.recalls[0].x + 500, z: m.recalls[0].z, nx: 16, nz: 16, nr: 60 }); m.hurt(0, 9999, 5, 'gun'); assert.strictEqual(m.cars[0].retAt, -1); run(m, 8.2); assert.strictEqual(m.cars[0].state, 'live'); assert.ok(Math.hypot(m.cars[0].x - 16, m.cars[0].z - 16) < 61, 'no station left inside: into the next ring'); }
});

test('every Repair Bay stands on level ground, with its posts where the picture has them', () => {
  const w = W.build(); assert.ok(w.stations.length > 8); for (const s of w.stations) { const c = Math.cos(s.ry), n = Math.sin(s.ry); for (let u = -7.5; u <= 7.5; u += 1.5) for (let v = -6; v <= 6; v += 1.5) assert.ok(Math.abs(w.height(s.x + u * c + v * n, s.z - u * n + v * c) - s.y) < .2, `${s.x},${s.z}`); for (const e of [-1, 1]) for (const f of [-1, 1]) { const x = s.x + e * 6.2 * c + f * 4.4 * n, z = s.z - e * 6.2 * n + f * 4.4 * c; assert.ok(w.solids.some((q) => q.k === 'post' && Math.hypot(q.x - x, q.z - z) < .01 && q.top > s.y + 4)); } }
});

test('a pyramid is solid only where its stone is, and nobody who comes down on one stays in it', () => {
  for (const b of world.buildings.filter((q) => q.kind === 'pyramid')) {
    const g = world.height(b.x, b.z), e = b.a * .8, up = b.h * .7;
    assert.ok(W.blocked(world, b.x - 2 * b.a, g + 3, b.z, b.x + 2 * b.a, g + 3, b.z), 'no shot goes through it');
    assert.ok(!W.blocked(world, b.x - e, g + up, b.z - 2 * b.a, b.x - e, g + up, b.z + 2 * b.a), 'a shot passes above its slope');
    for (let i = 0; i < 40; i++) {
      const a = i * 2.4, r = b.a * .95 * Math.sqrt(i / 40); let x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r, y = g + b.h + 20; for (let k = 0; k < 600; k++) { y = Math.max(y - .4, W.floor(world, x, z, y).y); [x, z] = W.push(world, x, z, y, 1.45); }
      assert.ok(y - world.height(x, z) < .1, 'comes down to the sand'); for (const s of world.solids) if (s.k === 'pyramid') assert.ok(W.dist(s, x, z) > 1.3 || y > s.top - .3, 'stands clear of the stone');
    }
  }
});

test('the wrecked airliners stop a car at the body and at the wing that is still on, and no crate is inside one', () => {
  const w = world, planes = w.buildings.filter((b) => b.kind === 'plane'); assert.equal(planes.length, 3); assert.equal(w.solids.filter((s) => s.k === 'plane').length, 9);
  for (const b of planes) {
    const at = (x, z) => [b.x + x * Math.cos(b.ry) + z * Math.sin(b.ry), b.z - x * Math.sin(b.ry) + z * Math.cos(b.ry)], shot = (p, q) => W.blocked(w, p[0], b.y + 1.2, p[1], q[0], b.y + 1.2, q[1]);
    assert.ok(shot(at(8, 12), at(-8, 12)), 'through the nose'); assert.ok(shot(at(-6, 8), at(-6, -8)), 'through the wing'); assert.ok(!shot(at(6, 12), at(6, -12)), 'the side where the wing is gone is free');
  }
  for (const c of w.crates) for (const s of w.solids) if (s.k === 'plane') { const x = c.x - s.x, z = c.z - s.z; assert.ok(Math.abs(x * s.c - z * s.s) > s.a || Math.abs(x * s.s + z * s.c) > s.b, 'a crate inside a plane'); }
});

test('the ground throws a car up only as far as its own speed: crawling over an edge it stays down, fast over a ramp it flies further', () => {
  const r = world.ramps[0], run = (v) => { const c = { x: r.x - r.s * (r.l / 2 + 4), z: r.z - r.c * (r.l / 2 + 4), v, vy: 0, air: false, fly: 0 }; c.y = W.floor(world, c.x, c.z, 400).y; let air = 0, top = 0; for (let i = 0; i < 60 * 12; i++) { c.x += r.s * v / 60; c.z += r.c * v / 60; const f = W.floor(world, c.x, c.z, c.y).y; R.settle(c, f, 1 / 60); if (c.air) { air += 1 / 60; top = Math.max(top, c.vy); } else if (air) break; } return { air, top }; };
  const a = run(4), b = run(20), d = run(40); assert.ok(a.top <= 2, 'slow: ' + a.top); assert.ok(b.top > a.top && d.top > b.top, [a.top, b.top, d.top].join(' ')); assert.ok(d.air > b.air);
  const c = { x: 0, y: 0, z: 0, v: 2, vy: 0, air: false }; R.settle(c, .4, 1 / 60); R.settle(c, .4, 1 / 60); assert.ok(c.vy < 1); });
