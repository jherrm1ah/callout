const test = require('node:test'), assert = require('node:assert');
const W = require('../shared/riftworld'), R = require('../shared/riftsim');
const world = W.build();

/** A match with one human (car 0) already deployed and standing still on the ground. */
function ready(seed = 7) {
  const cars = [{ id: 0, name: 'YOU', car: 'vanta', team: 0, human: true }, { id: 1, name: 'AI', car: 'brute', team: 1, human: false }];
  const m = R.create({ seed, squad: 1, route: 0, cars, world });
  const me = m.by.get(0); let t = 0;
  while (t < 40 && me.state === 'truck') { m.tick(.05); t += .05; if (m.truck.open) m.deploy(0); }
  const gy = () => W.floor(world, me.x, me.z, me.y + 2).y;
  me.air = false; me.vy = 0; me.y = gy();
  for (let i = 0; i < 12; i++) { me.y = gy(); m.move(0, me.x, me.y, me.z, me.h, 0, false); m.tick(.05); }
  return { m, me, gy };
}

test('every rig sits on land, owned by nobody at the start', () => {
  const { m } = ready();
  assert.strictEqual(m.rigs.length, R.RIGS);
  for (const r of m.rigs) { assert.ok(world.height(r.x, r.z) > 1, 'a rig on dry land'); assert.strictEqual(r.who, null, 'free at the start'); }
});

test('a driver steps out on foot, and the window and the bleeding start', () => {
  const { m, me } = ready(); assert.strictEqual(me.state, 'live'); assert.strictEqual(me.foot, 0);
  assert.ok(m.exit(0), 'exit works when stopped on the ground');
  assert.ok(me.foot > R.FOOT - .5 && me.foot <= R.FOOT, 'the full window opens');
  assert.ok(me.husk && me.husk.car === 'vanta', 'the car waits as a husk');
  const hp0 = me.hp; for (let i = 0; i < 40; i++) { m.move(0, me.x, me.y, me.z, me.h, 1, false); m.tick(.05); }
  assert.ok(hp0 - me.hp > 1.9 * R.FOOTBLEED, 'blood drains while on foot');
  assert.ok(me.foot < R.FOOT - 1.9, 'and the clock runs down');
});

test('you cannot step out at speed or in the air', () => {
  const { m, me } = ready(); me.v = 30; assert.strictEqual(m.exit(0), false, 'too fast'); me.v = 0; me.air = true; assert.strictEqual(m.exit(0), false, 'in the air'); me.air = false; assert.ok(m.exit(0));
});

test('a driver on foot climbs aboard a rig and becomes the tank', () => {
  const { m, me } = ready(); m.exit(0); const r = m.rigs[0]; me.x = r.x + 2; me.z = r.z + 2; me.y = r.y;
  assert.ok(m.enter(0), 'boards the nearby rig');
  assert.strictEqual(me.car, 'tank'); assert.strictEqual(me.inRig, r.i); assert.strictEqual(r.who, 0, 'the rig is taken');
  assert.strictEqual(me.max, R.RIG.hp, 'tank health'); assert.ok(me.husk, 'the old car still waits');
  const hp = me.hp; assert.ok(hp > R.CARS.vanta.hp, 'its plates are worth something');
  // step off: the rig is free again, the old car still there
  assert.ok(m.exit(0)); assert.strictEqual(r.who, null, 'the rig is free again'); assert.ok(me.foot > R.FOOT - .5);
  me.x = r.x + 2; me.z = r.z + 2; me.y = r.y; me.hp = 50; assert.ok(m.enter(0)); assert.strictEqual(me.hp, 50, 'getting out and in again repairs nothing');
});

test('on foot, you can climb back into your own car', () => {
  const { m, me } = ready(); const was = me.car; m.exit(0); const h = me.husk; me.x = h.x; me.z = h.z; me.y = h.y;
  assert.ok(m.enter(0), 'reclaims the car'); assert.strictEqual(me.car, was); assert.strictEqual(me.foot, 0); assert.strictEqual(me.husk, null); assert.strictEqual(me.inRig, -1);
});

test('when the window closes you scramble back into the car, hurt', () => {
  const { m, me } = ready(); m.exit(0); const hp0 = me.hp; me.x += 60; // walk away from the husk
  for (let i = 0; i < R.FOOT * 20 + 60 && me.state === 'live' && me.foot > 0; i++) { m.move(0, me.x, me.y, me.z, me.h, 1, false); m.tick(.05); }
  assert.strictEqual(me.foot, 0, 'the window is over'); assert.strictEqual(me.car, 'vanta', 'back in the car'); assert.strictEqual(me.inRig, -1);
  assert.ok(hp0 - me.hp > R.FOOT * R.FOOTBLEED, 'the full drain plus a scramble cost'); assert.ok(me.state === 'live' || me.state === 'out');
});

test('going down or out clears the foot state and frees the rig', () => {
  const { m, me } = ready(); m.exit(0); const r = m.rigs[0]; me.x = r.x; me.z = r.z; me.y = r.y; m.enter(0);
  assert.strictEqual(r.who, 0); m.hurt(0, 9999, null, 'gun');
  assert.ok(me.state === 'down' || me.state === 'out'); assert.strictEqual(me.foot, 0, 'no longer on foot'); assert.strictEqual(r.who, null, 'the rig is released'); assert.strictEqual(me.inRig, -1);
});

test('the snapshot carries the rigs and the on-foot flag', () => {
  const { m, me } = ready(); m.exit(0); const s = m.snapshot();
  assert.ok(Array.isArray(s.g) && s.g.length === R.RIGS, 'rig occupancy is sent');
  const row = s.c.find((c) => c[0] === 0); assert.strictEqual(row[row.length - 2], 1, 'on-foot flag set');
});

test('AI never go on foot: a full match still ends', () => {
  const field = Array.from({ length: 30 }, (_, i) => ({ id: i, name: 'D' + i, car: Object.keys(R.CARS)[i % 2 ? 1 : 3], team: i, human: false }));
  const m = R.create({ seed: 5, cars: field, world }); let t = 0;
  while (!m.over && m.t < 760) { m.tick(1 / 30); for (const c of m.cars) assert.ok([c.x, c.y, c.z, c.hp].every(Number.isFinite)); }
  assert.ok(m.over, 'the match still reaches a winner'); for (const c of m.cars) assert.strictEqual(c.foot, 0, 'no AI ever on foot');
});

test('online: a guest asking to step out reaches the host', () => {
  const NET = require('../shared/riftnet');
  const cars = [{ id: 0, name: 'A', car: 'vanta', team: 0, human: true }, { id: 1, name: 'B', car: 'razor', team: 1, human: true }];
  const host = R.create({ seed: 3, cars: cars.map((c) => ({ ...c })), world });
  const guest = R.create({ seed: 3, cars: cars.map((c) => ({ ...c })), world });
  let toHost = [], toGuest = [];
  const hnet = NET.join(host, { me: 0, host: true, send: (d) => toGuest.push(d) });
  const gnet = NET.join(guest, { me: 1, host: false, send: (d) => toHost.push(d) });
  // put car 1 live on the ground in both copies (skipping the deploy handshake, which this test isn't about)
  for (const m of [host, guest]) { const c = m.by.get(1); const gy = W.floor(world, 120, 120, 6).y; Object.assign(c, { state: 'live', x: 120, z: 120, y: gy, air: false, v: 0, at: m.t, moved: m.t }); }
  assert.ok(guest.exit(1), 'the guest steps out locally');
  // flush the guest -> host
  for (let i = 0; i < 6; i++) { guest.tick(.05); host.tick(.05); for (const d of toHost.splice(0)) hnet.hear(1, d, false); for (const d of toGuest.splice(0)) gnet.hear(0, d, true); }
  assert.ok(host.by.get(1).foot > 0, 'the host now has that driver on foot');
});

/** How deep somebody stands inside a vehicle, as seen from the vehicle: [sideways, lengthways] from its middle. */
const inside = (o, c) => { const s = Math.sin(o.h), q = Math.cos(o.h), dx = c.x - o.x, dz = c.z - o.z; return [Math.abs(dx * q - dz * s), Math.abs(dx * s + dz * q)]; };
test('a driver steps out next to the car, not in it, on free ground', () => {
  for (let seed = 1; seed < 9; seed++) for (const h of [0, 1.2, 2.9, -2]) {
    const { m, me } = ready(seed); me.h = h; assert.ok(m.exit(0)); const [u, v] = inside(me.husk, me); assert.ok(u > 1.3 || v > 2.6, `${seed} ${h}: ${u} ${v}`); assert.ok(Math.hypot(me.x - me.husk.x, me.z - me.husk.z) < R.ENTER - 1, 'the car is still within reach');
    const p = W.push(world, me.x, me.z, me.y, .45, () => {}); assert.ok(Math.hypot(p[0] - me.x, p[1] - me.z) < .06, 'not in a wall'); assert.ok(Math.abs(W.floor(world, me.x, me.z, me.y + 1).y - me.y) < .1, 'feet on the ground');
    const c = { x: me.husk.x, z: me.husk.z }; assert.ok(m.enter(0)); assert.ok(Math.hypot(me.x - c.x, me.z - c.z) < .01, 'and climbs back in where it stands');
  }
});
test('nobody walks through their own car or a rig, and stepping off a rig is next to it too', () => {
  const { m, me } = ready(); m.exit(0); const H = me.husk; for (let a = 0; a < 6.28; a += .5) { const [x, z] = m.beside(me, H.x + Math.sin(a) * .8, H.z + Math.cos(a) * .8), [u, v] = inside(H, { x, z }); assert.ok(u > 1.45 || v > 2.75, `${a}: ${u} ${v}`); }
  assert.deepStrictEqual(m.beside(me, H.x + 9, H.z), [H.x + 9, H.z], 'free ground is free');
  const r = m.rigs[0]; me.x = r.x + 3; me.z = r.z; me.y = r.y; assert.ok(m.enter(0)); me.v = 0; assert.ok(m.exit(0)); const [u, v] = inside(r, me); assert.ok(u > 1.9 || v > 5.2, `${u} ${v}`);
});
test('a rig stays where it was left', () => {
  const { m, me } = ready(); m.exit(0); const r = m.rigs[0]; me.x = r.x + 3; me.z = r.z; me.y = r.y; assert.ok(m.enter(0)); const x = me.x + 6, z = me.z + 5; m.move(0, x, W.floor(world, x, z, me.y + 1).y, z, 1, 3, false); assert.ok(m.exit(0));
  assert.deepStrictEqual([r.x, r.z, r.h], [x, z, 1]); assert.ok(m.enter(0), 'and can be taken again'); assert.strictEqual(me.inRig, 0);
});

test('a car carries two weapons and no more, and the trunk is shut while the driver is out', () => {
  const { m, me } = ready(), box = (weapon) => { me.y = m.w.height(me.x, me.z); m.crates.push({ i: m.crates.length, x: me.x, y: me.y, z: me.z, tier: 0, open: false, own: null, hold: [{ n: 9000 + m.crates.length, k: 'gun', id: weapon, q: 1, v: 0 }] }); const i = m.crates.length - 1; for (let k = 0; k < 10; k++) { m.move(0, me.x, me.y, me.z, me.h, 0, false); m.tick(.05); } assert.ok(!m.crates[i].open, 'nothing big goes along by itself'); assert.ok(m.take(0, i, 9000 + i)); };
  me.weapon = 'rattler'; me.spare = null; assert.strictEqual(m.swap(0), false, 'nothing to swap yet');
  box('breaker'); assert.deepStrictEqual([me.weapon, me.spare], ['rattler', 'breaker'], 'into the trunk'); assert.ok(m.swap(0)); assert.deepStrictEqual([me.weapon, me.spare], ['breaker', 'rattler']);
  box('needle'); assert.deepStrictEqual([me.weapon, me.spare], ['breaker', 'needle'], 'the stowed one stays in the box'); assert.deepStrictEqual(m.crates[m.crates.length - 1].hold.map((o) => o.id), ['rattler']); me.hp = 40; me.kits = 1; assert.ok(m.exit(0)); assert.strictEqual(m.swap(0), false, 'out of the car'); assert.strictEqual(m.kit(0), false, 'and no medkit from the trunk');
  assert.ok(m.enter(0)); assert.ok(m.swap(0)); assert.ok(m.kit(0));
});

/** A hundred rivals with nobody else, landed. */
const crowd = (seed) => { const ids = Object.keys(R.CARS); return R.create({ seed, cars: Array.from({ length: 100 }, (_, i) => ({ id: i, name: 'D' + i, car: ids[i % ids.length], team: i, human: false })), world }); };
test('rivals take the tanks too: never more than three at once, and the tank goes where they go', () => {
  let boards = 0, shells = 0, kos = 0; for (const seed of [2, 6, 7]) { const m = crowd(seed); while (!m.over && m.t < 760) { m.tick(1 / 30); const T = m.cars.filter((c) => c.inRig >= 0); assert.ok(T.length <= 3); for (const c of T) { assert.strictEqual(m.rigs[c.inRig].who, c.id); assert.strictEqual(c.car, 'tank'); assert.strictEqual(c.state, 'live'); } for (const r of m.rigs) if (r.who != null) assert.strictEqual(m.by.get(r.who).inRig, r.i); for (const e of m.drain()) { if (e.t === 'board') boards++; if (e.t === 'shell') shells++; if (e.t === 'ko' && e.by != null && m.by.get(e.by).inRig >= 0) kos++; } } assert.ok(m.over); }
  assert.ok(boards >= 3, `${boards} boarded`); assert.ok(shells > 20, `${shells} shells`); assert.ok(kos > 2, `${kos} knocked out`);
});
test('a tank next to a person on foot is left to them; otherwise a rival takes it, fires, and is a car again when it is over', () => {
  const set = () => { const { m, me } = ready(), c = m.by.get(1), r = m.rigs[0]; m.zone.i = -1; m.zone.t = 900; const spot = [30, 26, 22, 18].flatMap((d) => Array.from({ length: 16 }, (_, k) => [r.x + Math.sin(k * .39) * d, r.z + Math.cos(k * .39) * d])).find(([x, z]) => !W.blocked(world, x, r.y + 1.5, z, r.x, r.y + 1.5, r.z) && Math.abs(world.height(x, z) - r.y) < 1.5); Object.assign(c, { state: 'live', x: spot[0], z: spot[1], y: world.height(...spot), h: Math.atan2(r.x - spot[0], r.z - spot[1]), v: 0, air: false, at: -60, hp: c.max }); Object.assign(c.ai, { path: null, goal: '', been: true, think: 0 }); return { m, me, c, r }; };
  { const { m, me, c, r } = set(); Object.assign(me, { x: r.x + 5, z: r.z, y: r.y }); me.foot = 15; me.husk = { x: r.x + 40, y: r.y, z: r.z, h: 0, car: 'vanta' }; me.at = m.t; me.guard = 1e9; for (let i = 0; i < 100; i++) { m.move(0, me.x, me.y, me.z, 0, 0, false); m.tick(.05); assert.strictEqual(c.inRig, -1); } }
  const { m, me, c, r } = set(); const was = c.base; Object.assign(me, { x: r.x + 700, z: r.z }); me.at = m.t + 999; for (let i = 0; i < 400 && c.inRig < 0; i++) { Object.assign(me, { hp: me.max, v: 0 }); m.tick(.05); } assert.strictEqual(c.inRig, 0, 'in it'); assert.strictEqual(c.max, R.RIG.hp);
  m.drain(); me.at = -99; me.guard = 0; let lost = 0, shells = 0; for (let i = 0; i < 900 && !lost; i++) { const s = Math.sin(c.h), q = Math.cos(c.h); Object.assign(me, { x: c.x + s * 12, z: c.z + q * 12, y: c.y, v: 0, air: false, foot: 0, aim: null, hp: me.max, armour: 0, state: 'live' }); m.tick(.05); for (const e of m.drain()) { if (e.t === 'shell') { shells++; assert.ok([e.x, e.y, e.z].every(Number.isFinite)); assert.strictEqual(e.to, 0); } if (e.t === 'hurt' && e.id === 0 && e.by === 1 && e.how === 'gun') lost += e.n; } }
  assert.ok(shells > 0 && lost > 0 && lost < me.max, `${shells} shells, ${lost}`); m.hurt(1, 9999, 0, 'gun'); assert.strictEqual(c.inRig, -1); assert.strictEqual(r.who, null, 'free for the next one');
});

test('nothing drives into a tank: not into an empty one, not into one with somebody in it, at any speed or angle', () => {
  const { touch } = require('../shared/contact'); let far = 0, met = 0;
  for (let k = 0; k < 48; k++) {
    const { m, me } = ready(3), c = m.by.get(1), r = m.rigs[0], a = k / 48 * 6.283, v = 12 + k % 6 * 9; m.zone.t = 900; me.x = r.x + 120;
    let foe = r; if (k % 2) { m.exit(0); me.x = r.x + 3; me.z = r.z; me.y = r.y; assert.ok(m.enter(0)); foe = me; } const d = 5.5 + v * .1;
    Object.assign(c, { state: 'live', x: r.x - Math.sin(a) * d, z: r.z - Math.cos(a) * d, y: r.y, h: a, v, air: false, vy: 0, foot: 0, lx: null, hp: c.max }); if (Math.abs(W.floor(world, c.x, c.z, r.y + 1).y - r.y) > .8) continue;
    const from = Math.hypot(c.x - r.x, c.z - r.z); for (let i = 0; i < 12; i++) { if (i < 4) { c.h = a; c.v = Math.max(c.v, 8); } if (foe === me) m.move(0, r.x, r.y, r.z, r.h, 0, false); m.tick(1 / 30); const q = touch({ x: c.x, z: c.z, h: c.h, vx: 0, vz: 0, w: 0, m: 1, ...m.box(c.car) }, { x: foe.x, z: foe.z, h: foe.h, vx: 0, vz: 0, w: 0, m: 1, ...m.box('tank') }); if (q) far = Math.max(far, q.pen); if (Math.hypot(c.x - foe.x, c.z - foe.z) < 6.6) met++; }
    assert.ok((c.x - r.x) * Math.sin(a) + (c.z - r.z) * Math.cos(a) < 3 || Math.abs((c.x - r.x) * Math.cos(a) - (c.z - r.z) * Math.sin(a)) > 1.7, `through it, from ${from.toFixed(1)} m at ${v} m/s`);
  }
  assert.ok(met > 60, `they do meet (${met})`); assert.ok(far < .45, `${far.toFixed(2)} m inside`);
});
