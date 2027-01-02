// What goes on its own legs without a person behind it: the aliens of Last Protocol, and in Riftfall the rivals who get out of their cars.
// riftsim.js makes one of these for a match and asks it to move them; whom an alien goes for is decided in protocol.js (think). No pictures in here.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.SWARM = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // hp; top: metres a second; r: how wide, tall: how high, mid: where one aims; mass against a car (a car is 1); turn: how fast it comes round.
  // near: what it does at arm's length: hit, reach, every so many seconds, wind: seconds before it lands, push. leap: from how far it jumps at somebody.
  // far: what it throws: hit, reach, every, wind, speed of it, blast: metres round where it comes down, keep: how far off it likes to stand. fly: how high it hangs.
  const KIND = {
    stalker: { n: 'Stalker', hp: 46, top: 16, acc: 26, r: .95, tall: 2, mid: 1.3, mass: .35, turn: 5.5, near: { hit: 9, reach: 2.6, every: 1.3, wind: .28, push: 2 }, leap: 13 },
    crusher: { n: 'Crusher', hp: 210, top: 9, acc: 10, r: 1.9, tall: 3.7, mid: 2, mass: 2.4, turn: 2.6, near: { hit: 24, reach: 4, every: 2.4, wind: .55, push: 11, wide: 7 } },
    spitter: { n: 'Spitter', hp: 62, top: 9, acc: 14, r: 1.5, tall: 3.6, mid: 2.2, mass: .5, turn: 3.6, far: { hit: 13, reach: 62, every: 2.5, wind: .45, speed: 40, blast: 3.4, keep: 34 }, near: { hit: 7, reach: 2.6, every: 1.6, wind: .3, push: 1 } },
    wraith: { n: 'Wraith', hp: 54, top: 14, acc: 13, r: 1.3, tall: 4, mid: 2.7, mass: .3, turn: 4, fly: 1.1, far: { hit: 8, reach: 52, every: 1.7, wind: .3, speed: 62, blast: 2.1, keep: 22 } },
    overlord: { n: 'Overlord', hp: 480, top: 8, acc: 9, r: 1.4, tall: 5.4, mid: 3.3, mass: 2.6, turn: 2.8, far: { hit: 17, reach: 78, every: 2.1, wind: .5, speed: 52, blast: 4.6, keep: 26 }, near: { hit: 22, reach: 3.6, every: 1.9, wind: .4, push: 9, wide: 4 } },
    egg: { n: 'Nest', hp: 90, top: 0, acc: 0, r: 1.5, tall: 2.6, mid: 1.3, mass: 9, turn: 0 },
  };
  const stats = (k) => { const B = KIND[k]; return { top: B.top, acc: B.acc, hp: B.hp, grip: 1, rough: 1, mass: B.mass, kind: 'none' }; };
  /** Does a shot that is at height y, off metres beside the middle, go into it? */
  const inside = (c, off, y) => { const B = KIND[c.alien]; return !!B && off < B.r + .35 && y > c.y - .3 && y < c.y + B.tall + .4; };
  const midOf = (c) => c.alien ? KIND[c.alien].mid : c.foot > 0 ? c.low ? .5 : 1.1 : .8;
  // A rival out of the car: how fast, how near a tank, a box or somebody they stop to get out, how long they stay out for a fight, and what they shoot with.
  const MAN = { run: 6.4, walk: 3, r: .45, rig: 17, box: 15, duel: 38, last: 13, hit: 3.1, every: .17, reach: 62 }, GUNS = ['sentry', 'sentry', 'dune', 'gatekeeper'];

  /** h: {W (riftworld), rnd, say, hurt, shove, goal, by, blocked by smoke: veiled, shut, think (of the raid), hard, sizeOf, exit, board, reclaim, ENTER}. */
  function begin(S, h) {
    const { W, say, hurt, shove, rnd } = h, w = S.w, cars = S.cars;
    /** One of them: what it can take, and always on foot. */
    function cast(c, k) { c.alien = k; c.K = stats(k); c.max = c.hp = c.K.hp; c.armour = 0; c.kits = 0; c.foot = 1e9; c.husk = null; c.sentry = true; c.wait = 1 + rnd(); c.act = null; c.name = KIND[k].n; c.car = c.base = 'vanta'; return c; }
    const sight = (c, o) => !W.blocked(w, c.x, c.y + midOf(c), c.z, o.x, o.y + midOf(o), o.z), wet = (x, z, y) => W.floor(w, x, z, y + .6).y < -.7, sinks = (c, x, z) => wet(x, z, c.y) && W.floor(w, x, z, c.y + .6).y <= c.y; // whoever is in the water already may climb out of it
    /** One step on legs: towards (tx, tz) at the speed it wants, round what is in the way, never into deep water. face: where it looks, when that is not where it goes. */
    function stride(c, dt, tx, tz, want, B, face) {
      const A = c.ai; if (c.emp > 0) want = 0; A.see -= dt; let to = Math.atan2(tx - c.x, tz - c.z); const g = c.gait == null ? c.gait = c.h : c.gait;
      if (A.see <= 0) { A.see = .12; const a = want > .5 && !c.air && W.ahead(w, c.x, c.z, c.y, Math.sin(to), Math.cos(to), 3 + B.r + Math.abs(c.v) * .4, B.r); A.turn = a ? -a.side * (.5 + (1 - a.t) * 1.1) : Math.abs(A.turn) < .05 ? 0 : A.turn * .45; }
      to += A.turn; const e = ang(to - g); if (want > .3) c.gait = ang(g + clamp(e, -B.turn * dt, B.turn * dt)); const go = want * clamp(1.15 - Math.abs(e) * .75, .12, 1); if (!c.air) c.v += clamp(go - c.v, -B.acc * 1.6 * dt, B.acc * dt);
      const f = face == null ? c.gait : face; c.h = ang(c.h + clamp(ang(f - c.h), -B.turn * 1.3 * dt, B.turn * 1.3 * dt)); const s = Math.sin(c.gait), q = Math.cos(c.gait), k = Math.max(0, 1 - 3.2 * dt); let x = c.x + (s * c.v + (c.sx || 0)) * dt, z = c.z + (q * c.v + (c.sz || 0)) * dt; c.sx = (c.sx || 0) * k; c.sz = (c.sz || 0) * k;
      if (!B.fly && sinks(c, x, z)) { x = c.x; z = c.z; c.v = 0; A.path = null; } let p = W.push(w, x, z, c.y, B.r, () => {}); if (!B.fly && sinks(c, p[0], p[1])) { p = [c.x, c.z]; c.v = 0; A.path = null; } c.dist += hyp(p[0] - c.x, p[1] - c.z); c.x = p[0]; c.z = p[1]; const y = Math.max(W.floor(w, c.x, c.z, c.y + .5).y, B.fly ? 0 : -9) ;
      if (c.air) { c.vy -= 16 * dt; c.y += c.vy * dt; if (c.y <= y && c.vy <= 0) { c.y = y; c.vy = 0; c.air = false; } } else if (c.y - y > .7) { c.air = true; c.vy = 0; } else c.y += (y - c.y) * Math.min(1, dt * 18);
      // standing still where it wants to go on: another way, and in the end a new place, unless somebody is there to see it
      if (S.t - A.pt > 1.2) { const m = hyp(c.x - A.px, c.z - A.pz); if (want > 2 && m < .8 && !(c.emp > 0)) { A.stuck++; A.path = null; A.goal = ''; A.think = 0; A.turn = (rnd() < .5 ? -1 : 1) * 1.5; A.see = .8; if (A.stuck > 1 && !c.alien && A.leg && c.husk) { A.stuck = 0; A.leg.back = true; } if (A.stuck > 4) { A.stuck = 0; if (c.alien && !cars.some((o) => o.human && hyp(o.x - c.x, o.z - c.z) < 130)) h.free(c); } } else if (m > 3) A.stuck = 0; A.px = c.x; A.pz = c.z; A.pt = S.t; }
    }
    /** The next point of the way it has found, or null. */
    function along(c, near = 7) { const A = c.ai, P = A.path; if (!P || !P.length) return null; while (A.k < P.length - 1 && (hyp(P[A.k][0] - c.x, P[A.k][1] - c.z) < near || hyp(P[A.k + 1][0] - c.x, P[A.k + 1][1] - c.z) < hyp(P[A.k + 1][0] - P[A.k][0], P[A.k + 1][1] - P[A.k][1]))) A.k++; const p = P[A.k]; if (A.k >= P.length - 1 && hyp(p[0] - c.x, p[1] - c.z) < 2.2) { A.path = null; A.think = Math.min(A.think, .2); return null; } return p; }
    /** They do not stand in one another, nor in a car. */
    function apart(c, B) {
      for (const o of cars) { if (o === c || o.state !== 'live' && o.state !== 'down' || Math.abs(o.x - c.x) > 7 || Math.abs(o.z - c.z) > 7 || Math.abs(o.y - c.y) > 3.5) continue; if (o.foot > 0) { const r = o.alien ? (B.r + KIND[o.alien].r) * (B.leap && KIND[o.alien].leap ? 1.35 : 1.1) : B.r + .4, dx = c.x - o.x, dz = c.z - o.z, d = hyp(dx, dz) || .01; if (d < r) { const k = (r - d) * (o.human ? 1 : .5) / d; c.x += dx * k; c.z += dz * k; } } else if (!B.fly) keep(c, o, o.car, B.r); }
      if (!B.fly) for (const o of cars) if (o.husk && o.foot > 0 && !o.alien && Math.abs(o.husk.x - c.x) < 6 && Math.abs(o.husk.z - c.z) < 6) keep(c, o.husk, o.husk.car, B.r);
    }
    function keep(c, o, car, r) { const [a, b] = h.sizeOf(car), s = Math.sin(o.h), q = Math.cos(o.h), dx = c.x - o.x, dz = c.z - o.z, u = dx * q - dz * s, v = dx * s + dz * q, eu = a + r * .7 - Math.abs(u), ev = b + r * .7 - Math.abs(v); if (eu <= 0 || ev <= 0) return; const nu = eu < ev ? u + (u < 0 ? -eu : eu) : u, nv = eu < ev ? v : v + (v < 0 ? -ev : ev); c.x = o.x + nu * q + nv * s; c.z = o.z - nu * s + nv * q; }
    /** How hard it hits: alone one gets less of it, and somebody without a person behind them too. */
    const harm = (o) => (S.squad > 1 ? 1.5 : .42) * (o.human ? h.hard.harm : .5) * (o.foot > 0 ? .8 : 1);
    const wide = (o) => o.foot > 0 ? .4 : o.inRig >= 0 ? 2.4 : 1.5;
    /** What it began lands now: on whoever is still there. */
    function strike(c, B, o) {
      const N = B.near, s = Math.sin(c.h), q = Math.cos(c.h), L = N.wide ? cars.filter((e) => e.team !== c.team) : [o]; for (const e of L) { if (!e || e.state !== 'live') continue; const dx = e.x - c.x, dz = e.z - c.z, d = hyp(dx, dz) || .01; if (d - B.r - wide(e) > (N.wide ? Math.max(N.reach, N.wide * .6) : N.reach * 1.25) || (dx * s + dz * q) / d < (N.wide ? -.1 : .35) || Math.abs(e.y - c.y) > 3.4) continue; hurt(e, N.hit * harm(e), c.id, 'claw'); if (e.state === 'live') shove(e, dx / d * N.push, dz / d * N.push, N.push > 8 ? 2.2 : 0, N.push > 8 ? (rnd() - .5) * 1.6 : 0); }
    }
    /** What it throws is on its way to where they will be; whoever turns or brakes is not there any more. */
    function spit(c, B, o) {
      const F = B.far, d = hyp(o.x - c.x, o.z - c.z), T = Math.max(.12, d / F.speed), off = (.5 + d * .03) * Math.sqrt(rnd()), a = rnd() * 6.283, vx = Math.sin(o.h) * o.v, vz = Math.cos(o.h) * o.v, x = o.x + vx * T * .85 + Math.sin(a) * off, z = o.z + vz * T * .85 + Math.cos(a) * off, y = o.air ? o.y + .6 : W.floor(w, x, z, o.y + 1).y + .5, s = Math.sin(c.h), q = Math.cos(c.h), from = [c.x + s * B.r, c.y + B.mid + .5, c.z + q * B.r];
      if (W.blocked(w, ...from, x, y + .4, z)) { c.wait = .5; return; } say('spit', { id: c.id, k: c.alien, a: from, b: [x, y, z], T });
      S.later.push([S.t + T, () => { say('splat', { k: c.alien, x, y, z }); for (const e of cars) { if (e.team === c.team || e.state !== 'live' && e.state !== 'down' || Math.abs(e.y - y) > 3.5) continue; const r = Math.max(0, hyp(e.x - x, e.z - z) - wide(e)); if (r > F.blast || h.shut(c, e)) continue; hurt(e, F.hit * (1 - .6 * r / F.blast) * harm(e), c.id, 'acid'); } }]);
    }
    /** An alien, one step. */
    function move(c, dt) {
      const B = KIND[c.alien], A = c.ai; c.wait -= dt; A.think -= dt; if (!B.top) { c.v = 0; return; } if (A.think <= 0) { A.think = .4 + rnd() * .4; h.think(c); }
      const o = A.foe && A.foe.state === 'live' && !A.foe.through ? A.foe : null, d = o ? hyp(o.x - c.x, o.z - c.z) : 1e9, gap = o ? d - B.r - wide(o) : 1e9, N = B.near, F = B.far, to = o ? Math.atan2(o.x - c.x, o.z - c.z) : 0, seen = o && d < 90 && sight(c, o);
      if (c.act) { const q = c.act; q.t += dt; if (!q.done && q.t >= q.at) { q.done = true; if (c.emp > 0) c.act = null; else if (q.far) spit(c, B, q.o); else strike(c, B, q.o); } if (q.t > q.at + .25) c.act = null; }
      if (o && !c.act && c.wait <= 0 && !(c.emp > 0) && Math.abs(ang(to - c.h)) < .7 && !h.veiled(c, o)) {
        if (N && gap < N.reach && Math.abs(o.y - c.y) < 3) { c.act = { t: 0, at: N.wind, o }; c.wait = N.every * (.85 + rnd() * .4); say('beast', { id: c.id, k: 'bite', to: o.id }); }
        else if (F && d < F.reach && seen) { c.act = { t: 0, at: F.wind, o, far: true }; c.wait = F.every * (.8 + rnd() * .5) * (o.human ? h.hard.think : 1); say('beast', { id: c.id, k: 'throw', to: o.id }); }
        else if (B.leap && gap > 4 && gap < B.leap && seen && !c.air && rnd() < dt * 1.6) { c.air = true; c.vy = 5.4; c.v = Math.min(21, B.top + 3 + Math.abs(o.v) * .25); c.gait = to; c.wait = .25; say('beast', { id: c.id, k: 'leap', to: o.id }); }
      }
      if (c.air) { stride(c, dt, c.x + Math.sin(c.gait) * 9, c.z + Math.cos(c.gait) * 9, c.v, B); apart(c, B); return; }
      if (o && seen && d < 60) {
        const s = c.i % 2 ? 1 : -1; if (F && (d > F.keep * .55 || !N)) { const r = d > F.keep + 8 ? 0 : d < F.keep - 8 ? 2.4 : 1.35, a = to + s * r * (Math.sin(S.t * .5 + c.i) > -.5 ? 1 : -1); stride(c, dt, c.x + Math.sin(a) * 20, c.z + Math.cos(a) * 20, c.act ? B.top * .25 : r === 1.35 ? B.top * .55 : B.top, B, to); }
        else {
          // A pack does not come in a heap: each has its own side of them to come from, and close by they spread round.
          const R = B.leap ? wide(o) + B.r + N.reach * .45 : 0, ring = to + Math.PI + clamp(ang(c.i * 2.399 - to - Math.PI), -1.25, 1.25) * clamp(1.6 - d / 22, 0, 1), lead = Math.min(.8, d / 40), x = o.x + Math.sin(o.h) * o.v * lead + Math.sin(ring) * R, z = o.z + Math.cos(o.h) * o.v * lead + Math.cos(ring) * R, side = B.leap && d > 16 ? s * Math.min(9, d * .3) * Math.sin(S.t * .8 + c.i * 2) : 0; stride(c, dt, x + Math.cos(to) * side, z - Math.sin(to) * side, gap < (N ? N.reach * .5 : 2) ? Math.min(B.top, Math.abs(o.v)) : B.top, B, d < 9 ? to : null); }
      } else { const p = along(c), run = A.goal === 'foe' || A.goal === 'home'; if (p) stride(c, dt, p[0], p[1], run ? B.top : B.top * .32, B); else if (o && d < 200) stride(c, dt, o.x, o.z, B.top, B); else stride(c, dt, c.x + Math.sin(c.h) * 5, c.z + Math.cos(c.h) * 5, 0, B); }
      apart(c, B);
    }
    /** A car runs into one: a small one is thrown aside, a big one stops the car. Every one of them only once in a while. */
    function trample() {
      for (const a of cars) {
        if (a.state !== 'live' || a.foot > 0 || a.alien || a.through || Math.abs(a.v) < 5) continue; const [hw, hl] = h.sizeOf(a.car), s = Math.sin(a.h), q = Math.cos(a.h); for (const o of cars) {
          if (!o.alien || o.state !== 'live' || o.team === a.team || S.t - (o.rammed || -9) < .5 || Math.abs(o.x - a.x) > 8 || Math.abs(o.z - a.z) > 8) continue; const B = KIND[o.alien]; if (o.y + (B.fly ? 1.2 : 0) > a.y + 1.8 || a.y > o.y + B.tall) continue; const dx = o.x - a.x, dz = o.z - a.z, u = dx * q - dz * s, v = dx * s + dz * q, reach = Math.abs(a.v) * .05; if (Math.abs(u) > hw + B.r * .7 || Math.abs(v) > hl + B.r * .7 + reach || v * a.v < 0) continue;
          o.rammed = S.t; const V = Math.abs(a.v), m = a.K.mass, big = B.mass / m, e = Math.sign(a.v); say('bump', { a: a.id, b: o.id, x: (a.x + o.x) / 2, z: (a.z + o.z) / 2, n: V * Math.min(1, .35 + big * .4), nx: s * e, nz: q * e }); hurt(o, (V - 3) * (big > 1 ? 2.1 : 2.9) * m, a.id, 'ram'); const k = Math.min(.8, big * .34); shove(a, -s * a.v * k, -q * a.v * k, 0, (u > 0 ? -1 : 1) * Math.min(1.2, big * .5)); if (big > .8 && V > 12) hurt(a, (V - 10) * .35 * Math.min(1.5, big) * (a.human ? h.hard.harm : 1), o.id, 'ram');
          if (o.state === 'live' && B.top) { const f = Math.min(20, V * .7 / Math.max(.6, big * 1.4)); o.sx = s * e * f + q * Math.sign(u || 1) * f * .4; o.sz = q * e * f - s * Math.sign(u || 1) * f * .4; if (big < .8) { o.air = true; o.vy = 3 + V * .09; } o.act = null; o.wait = Math.max(o.wait, .7); }
        }
      }
    }

    // ---------------------------------------------------------------- rivals out of their cars
    const WALK = { r: MAN.r, acc: 24, turn: 7 }, calm = (c) => S.t - c.hurtT > 3, other = (c) => !S.raid && !c.human && !c.sentry && c.inRig < 0 && c.state === 'live' && !(c.rise > 0) && !(c.emp > 0);
    /** Is this a moment to get out? Asked while they drive. Returns how fast they should go for it at most, or null. */
    function halt(c, foe) {
      if (!other(c) || S.t - (c.outT || -99) < 9) return null; const A = c.ai; let want = null, near = 0, why = '';
      if (A.goal === 'rig' && A.rig && A.rig.who == null) { near = hyp(A.rig.x - c.x, A.rig.z - c.z); if (near < 60) { want = Math.max(0, (near - MAN.rig * .6) * .5); why = 'rig'; } }
      else if (A.goal === 'loot' && A.box && !A.box.open && !foe && calm(c) && (A.box.tier > 1 || (A.box.i * 7 + c.i * 3) % 5 < 2)) { near = hyp(A.box.x - c.x, A.box.z - c.z); if (near < 50) { want = Math.max(0, (near - MAN.box * .55) * .5); why = 'box'; } }
      else if (foe && A.goal === 'close' && c.hp > c.max * .35) { if (A.duel !== foe) { A.duel = foe; A.brave = rnd() < (foe.foot > 0 ? .6 : foe.human ? .34 : .13); } near = hyp(foe.x - c.x, foe.z - c.z); if (A.brave && near < MAN.duel && Math.abs(foe.v) < 20) { want = 0; why = 'duel'; } }
      if (!why) return null; if (Math.abs(c.v) < 3 && !c.air && !wet(c.x, c.z, c.y) && near < (why === 'rig' ? MAN.rig + 3 : why === 'box' ? MAN.box + 3 : MAN.duel) && h.exit(c.id)) { c.gait = c.h; c.outT = S.t; c.hand = GUNS[c.i % GUNS.length]; say('hand', { id: c.id, w: c.hand }); A.leg = { why, t: 0, back: false, o: why === 'rig' ? A.rig : why === 'box' ? A.box : foe }; A.path = null; A.see = 0; A.turn = 0; A.stuck = 0; if (why === 'duel') A.brave = false; } return want;
    }
    /** On foot, one step: to the tank, to the box, or a fight; then back to the car before the time is up. */
    function afoot(c, dt) {
      const A = c.ai, L = A.leg || (A.leg = { why: '', t: 0, back: true }), H = c.husk; c.outT = S.t; L.t += dt; A.think -= dt; c.low = false;
      if (A.think <= 0) { A.think = .35; let b = null, bd = 75; for (const o of cars) { if (o.team === c.team || o.state !== 'live' || h.veiled(c, o)) continue; const d = hyp(o.x - c.x, o.z - c.z); if (d < bd && (d < 12 || sight(c, o))) { b = o; bd = d; } } A.foe = b; }
      const foe = A.foe && A.foe.state === 'live' ? A.foe : null, home = H ? hyp(H.x - c.x, H.z - c.z) : 0; if (!L.back && (c.foot < 3.5 + home / MAN.run || c.hp < c.max * .22 || L.why === 'duel' && (L.t > MAN.last || !foe && L.t > 2.5) || L.why === 'rig' && L.o.who != null || L.why === 'box' && (L.o.open || L.t > 9))) { L.back = true; A.path = null; }
      let tx = c.x, tz = c.z, want = 0; if (L.back) {
        if (!H) { h.reclaim(c); return; } tx = H.x; tz = H.z; want = MAN.run; if (home < h.ENTER * .5) { h.reclaim(c); A.leg = null; A.path = null; A.goal = ''; A.think = .2; A.px = c.x; A.pz = c.z; A.pt = S.t; return; }
      } else if (L.why === 'rig') { const q = L.o; tx = q.x; tz = q.z; want = MAN.run; if (hyp(q.x - c.x, q.z - c.z) < 4.4) { h.board(c, q); A.leg = null; A.goal = ''; A.path = null; A.think = .2; A.lock = 0; c.load = 1.5; A.px = c.x; A.pz = c.z; A.pt = S.t; return; } }
      else if (L.why === 'box') { tx = L.o.x; tz = L.o.z; want = MAN.run; if (hyp(tx - c.x, tz - c.z) < 2.2) want = 0; }
      else if (foe) { const d = hyp(foe.x - c.x, foe.z - c.z), to = Math.atan2(foe.x - c.x, foe.z - c.z), s = Math.sin(L.t * .9 + c.i) > 0 ? 1 : -1, a = to + s * (d > 28 ? .5 : d < 10 ? 2.5 : 1.5); tx = c.x + Math.sin(a) * 9; tz = c.z + Math.cos(a) * 9; want = d > 28 || d < 10 ? MAN.run : MAN.walk + 1.2; c.low = foe.foot > 0 && d > 16 && Math.sin(L.t * 1.7 + c.i * 2) > .55; if (c.low) want = 1.4; }
      const aims = foe && hyp(foe.x - c.x, foe.z - c.z) < MAN.reach; stride(c, dt, tx, tz, want, WALK, aims ? Math.atan2(foe.x - c.x, foe.z - c.z) : null); const X = c.x, Z = c.z; for (const o of h.parked(c)) { if (L.why === 'rig' && !L.back && o === L.o) continue; keep(c, o, o.car, .6); }
      // Squeezed between a car and a railing it is the car that gives way: nobody is pushed through the railing and left standing in the air.
      if ((c.x !== X || c.z !== Z) && !c.air && (W.floor(w, c.x, c.z, c.y + .5).y < c.y - 1.1 || sinks(c, c.x, c.z))) { c.x = X; c.z = Z; } if (aims) fire(c, foe, dt);
    }
    /** Out of the hand: shorter bursts than from the roof, and the same luck as everybody. */
    function fire(c, foe, dt) {
      const A = c.ai; c.gunT -= dt; if (c.safe > S.t || Math.abs(ang(Math.atan2(foe.x - c.x, foe.z - c.z) - c.h)) > .35) { A.lock = 0; return; } A.lock = (A.lock || 0) + dt; if (A.lock < .55 * (foe.human ? h.hard.think : 1)) return; if (c.burst <= 0) { A.rest = (A.rest || 0) - dt; if (A.rest > 0) return; c.burst = .5 + rnd() * .7; } c.burst -= dt; if (c.burst <= 0) A.rest = (.5 + rnd() * .7) * (foe.human ? h.hard.think : 1); if (c.gunT > 0) return;
      const pump = c.hand === 'gatekeeper'; c.gunT = pump ? .9 : MAN.every; const d = hyp(foe.x - c.x, foe.z - c.z), aim = clamp(.72 - .5 * d / MAN.reach - Math.min(.28, Math.abs(foe.v) * .0082) - (foe.foot > 0 && foe.low ? .1 : 0), .08, .7), yes = rnd() < aim && !h.shut(c, foe) && sight(c, foe); say('shot', { id: c.id, to: foe.id, w: c.hand, hit: yes, foot: 1 }); if (yes) hurt(foe, (pump ? 10 * clamp(1.3 - d / 30, .1, 1) : MAN.hit) * (foe.human ? h.hard.harm * .7 : foe.inRig >= 0 ? .6 : .5), c.id, 'gun');
    }
    return { cast, move, trample, halt, afoot, sight };
  }
  return { KIND, MAN, begin, stats, inside, midOf };
});
