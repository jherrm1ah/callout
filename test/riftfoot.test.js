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
  assert.ok(me.foot > 9.5 && me.foot <= R.FOOT, 'the full window opens');
  assert.ok(me.husk && me.husk.car === 'vanta', 'the car waits as a husk');
  const hp0 = me.hp; for (let i = 0; i < 40; i++) { m.move(0, me.x, me.y, me.z, me.h, 1, false); m.tick(.05); }
  assert.ok(hp0 - me.hp > 5, 'blood drains while on foot');
  assert.ok(me.foot < 8, 'and the clock runs down');
});

test('you cannot step out at speed or in the air', () => {
  const { m, me } = ready(); me.v = 30; assert.strictEqual(m.exit(0), false, 'too fast'); me.v = 0; me.air = true; assert.strictEqual(m.exit(0), false, 'in the air'); me.air = false; assert.ok(m.exit(0));
});

test('a driver on foot climbs aboard a rig and becomes the tanker', () => {
  const { m, me } = ready(); m.exit(0); const r = m.rigs[0]; me.x = r.x + 2; me.z = r.z + 2; me.y = r.y;
  assert.ok(m.enter(0), 'boards the nearby rig');
  assert.strictEqual(me.car, 'tanker'); assert.strictEqual(me.inRig, r.i); assert.strictEqual(r.who, 0, 'the rig is taken');
  assert.strictEqual(me.max, R.RIG.hp, 'tanker health'); assert.ok(me.husk, 'the old car still waits');
  // step off: the rig is free again, the old car still there
  assert.ok(m.exit(0)); assert.strictEqual(r.who, null, 'the rig is free again'); assert.ok(me.foot > 9.5);
});

test('on foot, you can climb back into your own car', () => {
  const { m, me } = ready(); const was = me.car; m.exit(0); const h = me.husk; me.x = h.x; me.z = h.z; me.y = h.y;
  assert.ok(m.enter(0), 'reclaims the car'); assert.strictEqual(me.car, was); assert.strictEqual(me.foot, 0); assert.strictEqual(me.husk, null); assert.strictEqual(me.inRig, -1);
});

test('when the window closes you scramble back into the car, hurt', () => {
  const { m, me } = ready(); m.exit(0); const hp0 = me.hp; me.x += 60; // walk away from the husk
  for (let i = 0; i < 260 && me.state === 'live' && me.foot > 0; i++) { m.move(0, me.x, me.y, me.z, me.h, 1, false); m.tick(.05); }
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
