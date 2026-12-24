const test = require('node:test'), assert = require('node:assert');
const W = require('../shared/riftworld'), R = require('../shared/riftsim');
const world = W.build(), ids = Object.keys(R.CARS);
const field = (n, squad = 1, human) => Array.from({ length: n }, (_, i) => ({ id: i, name: 'D' + i, car: ids[i % ids.length], team: Math.floor(i / squad), human: i === human }));
const play = (m, max = 760) => { const all = []; while (!m.over && m.t < max) { m.tick(1 / 30); all.push(...m.drain()); for (const c of m.cars) assert.ok([c.x, c.y, c.z, c.h, c.v, c.hp].every(Number.isFinite), 'numbers stay numbers'); } return all; };

test('the island is one piece of land: every place can be reached from every other', () => {
  for (const a of W.PLACES) for (const b of W.PLACES) if (a !== b) assert.ok(W.path(world, a.x, a.z, b.x, b.z), `${a.n} to ${b.n}`);
  for (const c of world.crates) assert.ok(c.y > 1 && world.height(c.x, c.z) > 1, 'no crate in the water');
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
  for (const seed of [11, 12]) { const m = R.create({ seed, cars: field(20), world }), e = play(m); assert.ok(m.over, 'it ends'); assert.ok(m.t > 180 && m.t < 560, `in good time: ${m.t}`); assert.deepStrictEqual(m.cars.map((c) => c.place).sort((a, b) => a - b), Array.from({ length: 20 }, (_, i) => i + 1)); assert.strictEqual(e.filter((x) => x.t === 'deploy').length, 20); assert.ok(e.filter((x) => x.t === 'loot').length > 20); assert.ok(e.some((x) => x.t === 'drop')); assert.strictEqual(e.filter((x) => x.t === 'end').length, 1); }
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
  const b = m.crates.find((q) => !q.open); c.x = b.x; c.y = b.y; c.z = b.z; c.v = 0; m.drain(); m.tick(1 / 30); assert.ok(b.open); assert.ok(m.drain().some((e) => e.t === 'loot' && e.id === 0 && e.got.length > 1));
  c.hp = 20; c.kits = 1; c.armour = 0; assert.ok(m.kit(0)); for (let i = 0; i < 110 && c.state === 'live'; i++) m.tick(1 / 30); assert.ok(c.hp > 40); assert.strictEqual(c.kits, 0);
  assert.ok(m.power(0) || c.cd > 0); m.zone.i = 3; m.zone.hurt = 7; m.zone.r = 10; m.zone.x = 1500; m.zone.still = true; m.zone.t = 99; const was = c.hp; c.x = 0; c.z = 500; for (let i = 0; i < 30; i++) m.tick(1 / 30); assert.ok(c.hp < was);
});
test('rewards stay under a thousand coins, and the ranks go up', () => {
  assert.ok(R.reward({ place: 1, teams: 20, kos: 19 }).coins <= 990); assert.ok(R.reward({ place: 1, teams: 20, kos: 2 }).coins > R.reward({ place: 9, teams: 20, kos: 2 }).coins); assert.ok(R.reward({ place: 20, teams: 20, kos: 0 }).points < 0); assert.ok(R.reward({ place: 1, teams: 5, kos: 0 }).points > 50);
  assert.strictEqual(R.tier(0).n, 'Drifter'); assert.strictEqual(R.tier(5000).n, 'Riftborn'); assert.strictEqual(R.tier(300).i, 2);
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
