// What each driver can do on foot in Riftfall: once in the match itself, and once between phones.
const test = require('node:test'), assert = require('node:assert');
const W = require('../shared/riftworld'), R = require('../shared/riftsim'), NET = require('../shared/riftnet'), FW = require('../shared/footwork'), SUITS = require('../shared/suits');
const world = W.build();
/** A flat open place, far from walls, so that only the skill decides. */
const flat = (() => { for (let x = -900; x < 900; x += 40) for (let z = -900; z < 900; z += 40) { const h = world.height(x, z); if (h < 4) continue; let ok = true; for (let a = 0; a < 6.3 && ok; a += .5) for (const d of [8, 20, 40]) if (Math.abs(world.height(x + Math.sin(a) * d, z + Math.cos(a) * d) - h) > .8) { ok = false; break; } if (ok && !world.solids.some((s) => W.dist(s, x, z) < 60)) return [x, z]; } throw new Error('no flat place'); })();
const put = (c, m, dx, dz, h = 0) => Object.assign(c, { state: 'live', x: flat[0] + dx, z: flat[1] + dz, y: W.floor(world, flat[0] + dx, flat[1] + dz, 200).y, h, v: 0, vy: 0, air: false, at: m.t - 200, moved: m.t, aim: null, armour: 0 });
/** One player as `drv` on foot, a squad mate, and a rival. */
function ready(drv, opts = {}) {
  const m = R.create({ seed: 7, squad: 2, route: 0, world, cars: [{ id: 0, name: 'YOU', car: 'vanta', team: 0, human: true, drv }, { id: 1, name: 'M', car: 'razor', team: 0, human: !!opts.mate, drv: 'ace' }, { id: 2, name: 'R', car: 'brute', team: 1, human: !!opts.rival, drv: 'ace' }, { id: 3, name: 'S', car: 'brute', team: 1, human: false }] });
  const [me, mate, foe, far] = m.cars; put(me, m, 0, 0); put(mate, m, -12, 0); put(foe, m, 0, 6); put(far, m, 300, 300); m.tick(.01); assert.ok(m.exit(0)); me.x = flat[0]; me.z = flat[1]; me.h = 0; m.drain(); return { m, me, mate, foe };
}
const wait = (m, s) => { for (let t = 0; t < s; t += .05) m.machines(.05); };

test('every driver has a skill, and it only works on foot, for a player, once until it is back', () => {
  assert.deepStrictEqual(Object.keys(R.SKILLS).sort(), SUITS.DRIVERS.slice().sort()); assert.strictEqual(new Set(Object.values(R.SKILLS).map((s) => s.k)).size, 6);
  for (const drv of SUITS.DRIVERS) {
    const { m, me } = ready(drv), P = R.SKILLS[drv]; assert.ok(P.cd < R.FOOT, 'back before the time on foot is up'); assert.ok(m.skill(0)); assert.strictEqual(m.skill(0), false, 'not twice'); assert.ok(m.drain().some((e) => e.t === 'skill' && e.k === P.k && e.id === 0));
    wait(m, P.cd - .3); assert.strictEqual(m.skill(0), false); wait(m, .5); assert.ok(m.skill(0), `${drv} again`); wait(m, P.cd + 1); assert.ok(m.enter(0)); assert.strictEqual(m.skill(0), false, 'not in the car'); assert.strictEqual(m.fields.length, 0);
  }
  const { m, me } = ready('bear'); me.emp = 3; assert.strictEqual(m.skill(0), false, 'an EMP stops it'); me.emp = 0; me.state = 'down'; assert.strictEqual(m.skill(0), false); assert.strictEqual(m.skill(2), false, 'a rival the game drives has none'); assert.strictEqual(m.skill(99), false); assert.strictEqual(m.skill('x'), false);
});
test('the power of the car stays in the car', () => { const { m, me } = ready('ace'); me.cd = 0; assert.strictEqual(m.power(0), false); assert.ok(m.enter(0)); assert.ok(m.power(0)); });
test('slam: hurts and throws back rivals close by, never the squad', () => {
  const { m, me, mate, foe } = ready('bear', { mate: true, rival: true }); mate.x = me.x - 3; mate.z = me.z; const a = foe.hp, b = mate.hp, c = me.hp; assert.ok(m.skill(0)); assert.ok(foe.hp < a - 10 && foe.hp > a - 40, `${a - foe.hp}`); assert.strictEqual(mate.hp, b); assert.strictEqual(me.hp, c);
  const e = m.drain().find((q) => q.t === 'shove'); assert.strictEqual(e.id, 2); assert.ok(e.z > 4 && Math.abs(e.x) < .5, 'away from Bear'); const o = ready('bear'); o.foe.z = o.me.z + 14; const h = o.foe.hp; o.m.skill(0); assert.strictEqual(o.foe.hp, h, 'too far away');
});
test('shield wall: stops the shots of rivals from either side, not those of the squad, not over or beside it, and goes away', () => {
  const { m, me } = ready('blaze'); assert.ok(m.skill(0)); const f = m.fields[0], at = (team, x0, y0, z0, x1, y1, z1) => m.shielded(team, f.x + x0, f.y + y0, f.z + z0, f.x + x1, f.y + y1, f.z + z1); assert.ok(Math.abs(f.z - me.z - 2.4) < .01 && Math.abs(f.x - me.x) < .01, 'ahead of him');
  assert.ok(Math.abs(at(1, 0, 1, 10, 0, 1, -10) - .5) < 1e-6); assert.ok(at(1, 0, 1, -10, 0, 1, 10) > 0); assert.strictEqual(at(0, 0, 1, -10, 0, 1, 10), -1, 'ours go through'); assert.strictEqual(at(1, 3.2, 1, 10, 3.2, 1, -10), -1, 'beside it'); assert.strictEqual(at(1, 0, 3, 10, 0, 3, -10), -1, 'over it'); assert.strictEqual(at(1, 0, 1, 10, 0, 1, 3), -1, 'not that far');
  wait(m, R.SKILLS.blaze.last + .1); assert.strictEqual(m.fields.length, 0); assert.strictEqual(at(1, 0, 1, 10, 0, 1, -10), -1);
});
/** How often a rival's shots find the player within a few seconds. */
function fire(drv, use) { const { m, me, mate, foe } = ready(drv); mate.state = 'out'; foe.weapon = 'cutter'; let shots = 0, hits = 0, lost = 0; if (use) assert.ok(m.skill(0)); for (let t = 0; t < 6; t += .05) { put(foe, m, 0, 18, Math.PI); foe.ammo = 120; foe.cd = 9; foe.ai.foe = me; foe.ai.think = 9; me.foot = 15; me.x = flat[0]; me.z = flat[1]; me.moved = m.t; const h = me.hp = 150; m.tick(.05); for (const e of m.drain()) { if (e.t === 'shot' && e.id === 2) { shots++; if (e.hit) hits++; } if (e.t === 'hurt' && e.id === 0 && e.how === 'gun') lost += e.n; } } return { shots, hits, lost }; }
test('a rival the game drives cannot shoot through the wall, and does not see through the smoke', () => {
  const open = fire('blaze', false), wall = fire('blaze', true), fog = fire('yuki', true); assert.ok(open.shots > 10 && open.lost > 0, 'it does shoot'); assert.ok(wall.shots > 5, 'still shoots'); assert.strictEqual(wall.hits, 0); assert.strictEqual(wall.lost, 0); assert.strictEqual(fog.shots, 0); assert.strictEqual(fog.lost, 0);
});
test('smoke: hides from rivals but not from the squad, and not from whoever stands right there', () => {
  const { m, me, mate, foe } = ready('yuki'); foe.z = me.z + 30; assert.strictEqual(m.veiled(foe, me), false); m.skill(0); assert.ok(m.veiled(foe, me)); assert.strictEqual(m.veiled(me, foe), false); assert.strictEqual(m.veiled(mate, foe), false); foe.z = me.z + 4; assert.strictEqual(m.veiled(foe, me), false); foe.x = me.x + 40; foe.z = me.z + 30; mate.x = me.x + 40; mate.z = me.z - 30; assert.strictEqual(m.veiled(foe, mate), false, 'past it');
});
test('pulse: finds rivals near by for the whole squad, for a while', () => { const { m, me, foe } = ready('nova'); foe.z = me.z + 90; assert.strictEqual(m.found(0, foe), false); m.skill(0); assert.ok(m.found(0, foe)); assert.strictEqual(m.found(1, me), false); foe.z = me.z + 140; assert.strictEqual(m.found(0, foe), false); foe.z = me.z + 20; wait(m, 6.1); assert.strictEqual(m.found(0, foe), false); });
test('rush: the squad close by is faster, on foot and at the wheel, and only for five seconds', () => {
  const { m, me, mate, foe } = ready('zuri', { mate: true }), v = m.speedOf(mate), u = m.speedOf(foe); m.skill(0); assert.ok(me.rush > 0 && mate.rush > 0 && !foe.rush); assert.ok(m.speedOf(mate) > v * 1.1); assert.strictEqual(m.speedOf(foe), u); wait(m, 5.1); assert.strictEqual(m.speedOf(mate), v);
  const run = (fast) => { const s = FW.start(0); for (let i = 0; i < 90; i++) FW.step(s, { x: 0, y: 1, run: true, fast }, 1 / 60); return s.vz; }; assert.ok(Math.abs(run(1.35) / run() - 1.35) < .02); assert.strictEqual(run(1), run());
});
test('dash: a few metres in a moment the way it is asked, then a run again', () => {
  for (const hz of [20, 30, 60]) { const s = FW.start(0); let x = 0, z = 0; FW.dash(s, Math.PI / 2, 5.6); for (let t = 0; t < .3; t += 1 / hz) { FW.step(s, { x: 0, y: 0 }, 1 / hz); x += s.vx / hz; z += s.vz / hz; } assert.ok(x > 4.8 && x < 7.4, `${hz}: ${x}`); assert.ok(Math.abs(z) < .01); assert.strictEqual(s.burst, null); assert.ok(Math.hypot(s.vx, s.vz) <= FW.SPRINT + .01); }
  const { m } = ready('ace'); m.skill(0, 1.2); assert.ok(Math.abs(m.drain().find((e) => e.t === 'skill').way - 1.2) < 1e-9);
});

/** Three phones: 0 leads, 0 and 1 are a squad, 2 is a rival. Every message goes through JSON. */
function phones(drv) {
  const cars = () => [{ id: 0, name: 'A', car: 'vanta', team: 0, human: true, drv: 'ace' }, { id: 1, name: 'B', car: 'razor', team: 0, human: true, drv }, { id: 2, name: 'C', car: 'razor', team: 1, human: true, drv: 'bear' }, { id: 3, name: 'D', car: 'brute', team: 2, human: false }], P = []; let line = []; const on = [true, true, true];
  for (let i = 0; i < 3; i++) { const sim = R.create({ seed: 3, squad: 2, route: 0, cars: cars(), world }); const p = { sim, me: sim.by.get(i), news: [] }; p.net = NET.join(sim, { me: i, host: i === 0, send: (d) => line.push([i, JSON.stringify(d)]) }); P.push(p); }
  for (const p of P) { put(p.sim.by.get(0), p.sim, 0, 0); put(p.sim.by.get(1), p.sim, 9, 0); put(p.sim.by.get(2), p.sim, 9, 7); put(p.sim.by.get(3), p.sim, 400, 400); p.sim.truck.gone = true; }
  const run = (s) => { for (let t = 0; t < s; t += .05) { for (const [k, p] of P.entries()) { const c = p.me; p.sim.move(k, c.x, c.y, c.z, c.h, 0, false); if (c.foot > 0) c.foot = 15; p.sim.tick(.05); p.news.push(...p.sim.drain()); } const L = line; line = []; for (const [from, d] of L) P.forEach((p, k) => { if (k !== from && on[k] && (from === 0 || k === 0)) p.net.hear(from, JSON.parse(d), from === 0); }); } };
  run(.5); assert.ok(P[1].sim.exit(1)); run(.5); return { P, run, on };
}
test('online: a skill of somebody who does not lead happens on every phone, once', () => {
  for (const drv of SUITS.DRIVERS) {
    const { P, run } = phones(drv), S = R.SKILLS[drv]; assert.ok(P[1].sim.skill(1, .5), drv); assert.ok(P[1].me.sk > 0, 'the button at once'); assert.strictEqual(P[1].sim.skill(1), false); run(.5);
    for (const p of P) { assert.strictEqual(p.news.filter((e) => e.t === 'skill').length, 1, `${drv} once`); const c = p.sim.by.get(1); assert.ok(Math.abs(c.sk - P[0].sim.by.get(1).sk) < .7, `${c.sk}`); assert.strictEqual(p.sim.fields.length, S.k === 'wall' || S.k === 'smoke' ? 1 : 0); if (S.k === 'rush') { assert.ok(p.sim.by.get(0).rush > 0 && p.sim.by.get(1).rush > 0); assert.ok(!(p.sim.by.get(2).rush > 0)); } }
    if (S.k === 'slam') { assert.ok(P[2].me.hp < P[2].me.max); assert.ok(P[2].news.some((e) => e.t === 'shove' && e.id === 2)); assert.strictEqual(P[0].sim.by.get(0).hp, P[0].sim.by.get(0).max); }
    run(S.last + .6); for (const p of P) assert.strictEqual(p.sim.fields.length, 0, 'gone everywhere');
  }
});
test('online: a phone that missed it still gets the wall, a refused skill comes back, and nobody uses another driver’s', () => {
  const a = phones('blaze'); a.on[2] = false; a.P[1].sim.skill(1); a.run(.4); assert.strictEqual(a.P[2].sim.fields.length, 0); a.on[2] = true; a.run(1.5); const f = a.P[2].sim.fields[0], g = a.P[0].sim.fields[0]; assert.ok(f && Math.hypot(f.x - g.x, f.z - g.z) < .1 && Math.abs(f.t - g.t) < .6 && f.team === 0);
  const b = phones('bear'); b.P[0].sim.by.get(1).emp = 1.5; b.P[1].me.emp = 0; const ok = b.P[1].sim.skill(1); assert.ok(ok); b.run(3); assert.strictEqual(b.P[1].me.sk, 0, 'the leader said no: it is ready again');
  b.P[0].net.hear(2, { a: [['skill', 'x'], ['skill', null, 1]] }, false); assert.strictEqual(b.P[0].sim.by.get(2).sk, 0, 'not from the car'); assert.strictEqual(b.P[0].sim.by.get(1).sk, 0);
});
test('a wall goes where its owner goes: it moves and turns with them, in the car and on foot, until its time is over or they are down', () => {
  const { m, me } = ready('blaze'), ahead = (d) => { const f = m.fields[0]; assert.ok(f && Math.abs(f.x - me.x - Math.sin(me.h) * d) < .01 && Math.abs(f.z - me.z - Math.cos(me.h) * d) < .01 && Math.abs(f.h - me.h) < 1e-6, JSON.stringify([f && f.x, f && f.z, me.x, me.z, me.h])); };
  assert.ok(m.skill(0)); for (const [dx, a] of [[1, .8], [2, -1.5], [0, 3]]) { me.x += dx; me.h = a; m.tick(.05); ahead(2.4); } const s = Math.sin(me.h), q = Math.cos(me.h), shot = (k) => m.shielded(1, me.x + s * 20 * k, me.y + 1, me.z + q * 20 * k, me.x, me.y + 1, me.z); assert.ok(shot(1) >= 0, 'from the front'); assert.strictEqual(shot(-1), -1, 'not from behind');
  assert.ok(m.enter(0)); me.h = 1; m.tick(.05); ahead(4.6); me.state = 'down'; m.tick(.05); assert.strictEqual(m.fields.length, 0);
});
