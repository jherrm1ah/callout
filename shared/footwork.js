// How a driver moves on foot: which way the body goes for the thumb (or the keys), how it gets up to speed and stops, sprints and jumps, and where
// the feet go for that. Plain numbers and no picture, so the tests can read them. A heading grows to the left; ahead is (sin, cos), as everywhere.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.FOOTWORK = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ang = (a) => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; };
  // Metres a second: at a jog, sprinting, backwards, sideways, and the share that is left with the eye at the sight.
  const JOG = 5.4, SPRINT = 7.6, BACK = 4, SIDE = 4.9, SIGHT = .5, JUMP = 4.7, FALL = 13, UP = 1.15, DOWN = -1.05;
  // Crouched, and a slide: how fast it starts, what the ground takes off it a second, how long before the next one is worth it. EARLY, LATE: a jump pressed
  // a moment before the ground, or a moment after the edge, still counts. HARD: a landing that knocks the wind out.
  const LOW = 2.6, SLIDE = 9.4, DRAG = 7, REST = 1.7, EARLY = .14, LATE = .12, HARD = 7.5;
  /** Somebody who stands and looks along `yaw`. */
  const start = (yaw) => ({ yaw, pitch: 0, by: yaw, vx: 0, vz: 0, vy: 0, air: false, run: 0, ph: 0, land: 0, back: false, hip: 0, dir: 0, turn: 0, rec: 0, held: false, foot: 0, low: false, lowHeld: false, duck: 0, slide: 0, sl: 0, rest: 0, buf: 0, off: 9, fly: 0, still: 1, idle: 0, up: 0, bend: 0, heavy: 0, ax: 0, ay: 0, trim: 1, over: null, down: 9, hard: 0, lead: 1, flew: false, slt: 0, ahead: 1 });
  /** Turns the look by dx to the right and dy down (radians). */
  function look(s, dx, dy) { s.yaw = ang(s.yaw - dx); s.pitch = clamp(s.pitch - dy, DOWN, UP); }
  const top = (x, y) => { const m = Math.hypot(x, y) || 1, f = y / m, a = x / m; return Math.hypot(a * SIDE, f * (f < 0 ? BACK : JOG)); };
  /**
   * One step on. i: {x: right, y: ahead, both -1 to 1, run, jump (held), low (held), aim, fire}; slope: how steeply it goes up that way. Works out the speed
   * (vx, vz, vy) and the body (free: the speed is what it is, somebody else decides it); whoever calls moves it and says where the ground is (`grounded`).
   */
  function step(s, i, dt, slope = 0) {
    let m = Math.hypot(i.x, i.y); const x = m > 1 ? i.x / m : i.x, y = m > 1 ? i.y / m : i.y; m = Math.min(1, m);
    const busy = !!(i.aim || i.fire), v0 = Math.hypot(s.vx, s.vz), px = s.vx, pz = s.vz, press = !!i.jump && !s.held, duck = !!i.low && !s.lowHeld; s.held = !!i.jump; s.lowHeld = !!i.low; s.hop = s.slid = false;
    s.rest = Math.max(0, s.rest - dt); s.buf = Math.max(0, s.buf - dt); s.heavy *= Math.exp(-dt * 3.2); s.off = s.air ? s.off + dt : 0;
    // Down: out of a sprint it is a slide, otherwise a crouch. The same button, a sprint or a jump gets the driver up again.
    if (duck) { if (s.slide) s.slide = 0; else if (!s.low && v0 > 6 && !s.rest && !s.over) s.slide = s.air ? -1 : 1; s.low = s.slide ? true : !s.low; }
    if (s.slide < 0 && !s.air) s.slide = 1; if (s.slide > 0 && !s.sl && v0 > .5) { const n = Math.max(SLIDE, v0) / v0; s.vx *= n; s.vz *= n; s.sl = 1e-3; s.slid = true; s.rest = REST; }
    if (s.low && !s.slide && i.run && !busy && m > .6 && y > m * .6 && !duck) s.low = false;
    const sprint = !!i.run && !busy && !s.low && m > .6 && y > m * .6, want = m < .05 ? 0 : (sprint ? SPRINT : s.low ? Math.min(LOW, top(x, y)) * m : top(x, y) * m) * (i.aim ? s.low ? .75 : SIGHT : 1) * (i.fast || 1) * clamp(1.25 - Math.max(0, slope) * .75, .3, 1) * (1 - .6 * s.heavy);
    s.run += ((sprint ? 1 : 0) - s.run) * Math.min(1, dt * 7); const f = m ? y / m : 0, r = m ? x / m : 0, S = Math.sin(s.yaw), C = Math.cos(s.yaw), wx = (S * f - C * r) * want, wz = (C * f + S * r) * want, // A body has weight: the first steps are quick, the last bit up to a sprint takes longer, and out of a sprint it takes a step more to stop or turn round.
      k = i.free ? 0 : 1 - Math.exp(-dt * (s.air ? 1.8 : m ? sprint && v0 > JOG - .6 ? 4.5 : 11 - 3.5 * s.run : 15 - 6 * s.run));
    if (s.slide > 0) {
      // Sliding: the legs do nothing, the ground slows it, a hill helps or stops it, and it can only be bent a little.
      const v1 = Math.hypot(s.vx, s.vz), a = Math.atan2(s.vx, s.vz) + (m ? clamp(ang(Math.atan2(wx, wz) - Math.atan2(s.vx, s.vz)), -1, 1) * dt * .9 : 0), n = s.air ? v1 : clamp(v1 - (DRAG + 9 * slope) * dt, 0, 13); s.sl += dt; s.vx = Math.sin(a) * n; s.vz = Math.cos(a) * n;
      if (n < LOW + .5 || s.sl > 2.2) s.slide = 0;
    } else { s.vx += (wx - s.vx) * k; s.vz += (wz - s.vz) * k; } if (!(s.slide > 0)) s.sl = 0; if (!m && !s.air && Math.hypot(s.vx, s.vz) < .12) s.vx = s.vz = 0;
    if (s.burst) { const b = s.burst; s.vx = b.vx; s.vz = b.vz; s.slide = 0; if ((b.t -= dt) <= 0) { s.burst = null; const n = Math.min(1, SPRINT / (Math.hypot(b.vx, b.vz) || 1)); s.vx *= n; s.vz *= n; } }
    if (press && s.air && s.off > LATE) s.buf = EARLY;
    if ((press || s.buf > 0 && !s.air) && (!s.air || s.off <= LATE && s.vy <= 0)) { s.buf = 0; if (s.low && !s.slide) s.low = false; else { s.vy = JUMP; s.air = s.hop = true; s.off = 9; s.slide = 0; s.low = false; } } if (s.air) s.vy -= FALL * dt; s.land *= Math.exp(-dt * 7);
    if (s.air) s.up = (s.up || 0) + (s.vy - (s.up || 0)) * (1 - Math.exp(-dt * 20)); leaping(s, dt); { const g = .27 * s.hard * curve(GIVES, s.down / .75) * (1 - .45 * clamp(v0 / JOG, 0, 1)) + .12 * s.heavy; s.bend = (s.bend || 0) + (g - (s.bend || 0)) * (1 - Math.exp(-dt * 24)); }      // up or down as the legs show it, kept through the landing; and how far the knees give (m)
    s.fly = (s.fly || 0) + ((s.air ? 1 : 0) - (s.fly || 0)) * (1 - Math.exp(-dt * (s.air ? 16 : 20)));      // how much of the body is in the jump: the legs leave their stride and come back to it
    s.duck += ((s.low ? 1 : 0) - s.duck) * (1 - Math.exp(-dt * 12)); s.lie = (s.lie || 0) + ((s.slide > 0 ? 1 : 0) - (s.lie || 0)) * (1 - Math.exp(-dt * (s.slide > 0 ? 11 : 9))); lying(s, dt);
    // What the speed does shows in the body: ahead of the feet when it picks up, behind them when it stops, into the bend when it turns.
    if (dt > 0) { const e = 1 - Math.exp(-dt * 9), ax = clamp((s.vx - px) / dt, -30, 30), az = clamp((s.vz - pz) / dt, -30, 30), q = s.air || s.slide > 0 ? 0 : 1; s.ax += ((ax * S + az * C) * q - s.ax) * e; s.ay += ((ax * C - az * S) * q - s.ay) * e; }
    // The body: it faces what the driver looks at. Standing still it comes round a little later, with small steps.
    const v = Math.hypot(s.vx, s.vz), was = s.by, d = ang(s.yaw - s.by); s.by = ang(s.by + d * (1 - Math.exp(-dt * (busy ? 24 : v > .5 ? 16 : 6)))); s.turn += (ang(s.by - was) / Math.max(dt, 1e-4) - s.turn) * Math.min(1, dt * 12);
    // The hips turn the way it goes; going backwards they turn the other way round and the legs step back.
    if (v > .4) { const a = ang(Math.atan2(s.vx, s.vz) - s.by); s.dir = a; if (Math.abs(a) > 1.95) s.back = true; else if (Math.abs(a) < 1.7) s.back = false; const t = s.back ? ang(a - PI) : a; s.hip += (clamp(t, -.85, .85) - s.hip) * Math.min(1, dt * 11); } else { s.back = false; s.hip += -s.hip * Math.min(1, dt * 9); }
    if (s.jolt) jolted(s, dt);
    // Sideways and backwards the steps are shorter and quicker: a leg does not reach far that way.
    { const q = v > .4 ? 1 - .18 * Math.sin(s.dir) ** 2 - (s.back ? .2 * Math.cos(s.dir) ** 2 : 0) : 1; s.trim += (q - s.trim) * (1 - Math.exp(-dt * 10)); s.bk = (s.bk || 0) + ((s.back ? 1 : 0) - (s.bk || 0)) * (1 - Math.exp(-dt * 12)); }
    // How much of the body has come to rest on both feet, and after a while at ease on them.
    const rest = v < .35 && !s.air && !(s.slide > 0), calm = rest && !s.low && !busy && Math.abs(s.turn) < .5; s.still = (s.still || 0) + ((rest ? 1 : 0) - (s.still || 0)) * (1 - Math.exp(-dt * (rest ? 9 : 16))); s.idle = (s.idle || 0) + ((calm ? 1 : 0) - (s.idle || 0)) * (1 - Math.exp(-dt * (calm ? 1.4 : 11)));
    const p = s.ph; s.foot = 0; if (!s.air && !(s.slide > 0)) { s.ph += v > .3 ? v * dt / wave(v, s.trim) : Math.abs(s.turn) > .5 ? dt * clamp(Math.abs(s.turn) * .45, .7, 1.7) : 0; if (Math.floor(p * 2) !== Math.floor(s.ph * 2)) s.foot = v > .8 ? 1 : 0; } if (s.ph > 1e4) s.ph -= 1e4;
    if (s.rec) { const q = s.rec * (1 - Math.exp(-dt * 7)); s.rec -= q; s.pitch = clamp(s.pitch - q, DOWN, UP); if (Math.abs(s.rec) < 1e-4) s.rec = 0; }
    return s;
  }
  /** A dash of d metres along the heading a, over in a moment. */
  function dash(s, a, d) { const v = Math.max(0, d) / .26; s.burst = { t: .26, vx: Math.sin(a) * v, vz: Math.cos(a) * v }; s.slide = 0; s.low = false; }
  /** The ground is at `f`, the body at `y`: gives the new height, and s.hit how hard it came down (0: it did not). */
  function grounded(s, y, f, dt) {
    s.hit = 0; if (s.air) { const n = y + s.vy * dt; if (s.vy <= 0 && n <= f) { s.hit = -s.vy; s.air = false; s.vy = 0; s.land = clamp(s.hit / 9, .25, 1); s.off = 0; if (s.hit > HARD && s.slide >= 0) {   // whoever asked for a slide in the air takes the landing with it
      s.heavy = clamp((s.hit - HARD) / 6 + .4, 0, 1); s.vx *= 1 - .5 * s.heavy; s.vz *= 1 - .5 * s.heavy; } return f; } return n < f && s.vy > 0 ? f : n; }
    if (y - f > .5) { s.air = true; s.vy = 0; s.off = 0; return y; } return f;
  }
  /**
   * What stands in the way of somebody who jumps along (dx, dz), and is it low and thin enough to go over? at(x, z): how high the thing is that stands
   * there (0: nothing), measured from the feet; ground(x, z): the ground there, from the feet too. Gives {d: how far over, h: how high, y: the ground there} or null.
   */
  const REACH = 1.25, HIGH = 1.95, WIDE = 3.4;
  function hurdle(x, z, dx, dz, at, ground) {
    let from = 0, h = 0; for (let d = .15; d <= REACH && !from; d += .1) if ((h = at(x + dx * d, z + dz * d)) > .45) from = d; if (!from) return null;
    for (let d = from; d <= from + WIDE; d += .15) { const t = at(x + dx * d, z + dz * d); if (t > HIGH) return null; if (t > 0) { h = Math.max(h, t); continue; } const y = ground(x + dx * (d + .1), z + dz * (d + .1)); return at(x + dx * (d + .15), z + dz * (d + .15)) > 0 || y > 1 || y < -3 ? null : { d: d + .1, h, y }; } return null;
  }
  /** Over it, from (x, y, z). */
  function vault(s, x, y, z, dx, dz, q) { s.lead = s.ph - Math.floor(s.ph) < .5 ? -1 : 1; s.over = { x, y, z, dx, dz, d: q.d, h: Math.max(q.h - .25, .35), to: Math.min(q.y, .9), t: 0, T: clamp(.34 + q.d * .075 + q.h * .06, .42, .8), v: clamp(Math.hypot(s.vx, s.vz), 3, JOG) }; s.slide = 0; s.low = false; s.air = true; s.vy = 0; s.off = 9; s.buf = 0; }
  // Shot: the body gives way to the blow and springs back (x, z: how far, in the world; a push of 1 is about a hand's breadth at the shoulders).
  const SPRING = 21, LOSS = 20, MOST = 24;
  /** A blow along (dx, dz), k: how hard, 0 to 1. It never takes the aim or the way they go from the driver: only the body shows it. */
  function struck(s, dx, dz, k) { const l = Math.hypot(dx, dz); if (!(l > 0) || !(k > 0)) return; const j = s.jolt || (s.jolt = { x: 0, z: 0, vx: 0, vz: 0, w: 1 }), p = 8 + 14 * clamp(k, 0, 1); j.vx += dx / l * p; j.vz += dz / l * p; const n = Math.hypot(j.vx, j.vz); if (n > MOST) { j.vx *= MOST / n; j.vz *= MOST / n; } j.w = -j.w; }
  function jolted(s, dt) { const j = s.jolt; for (let t = Math.min(dt, .25); t > 1e-6; t -= 1 / 240) { const h = Math.min(t, 1 / 240); j.vx -= (j.x * SPRING * SPRING + j.vx * LOSS) * h; j.vz -= (j.z * SPRING * SPRING + j.vz * LOSS) * h; j.x += j.vx * h; j.z += j.vz * h; } if (Math.hypot(j.x, j.z) < 1e-3 && Math.hypot(j.vx, j.vz) < .02) s.jolt = null; }
  // Knocked out: the knees give, then the body goes over like a felled tree, turning so that it comes down on its back or side, and settles.
  const GIVE = .10, FELL = .56, soft = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  /** They go down along the heading a (world). */
  function fell(s, a) { const d = ang(a - s.by), n = Math.abs(d) < 1.9 ? d - (d < 0 ? -1 : 1) * 1.9 : 0; s.dead = { t: 0, a, from: s.by, turn: n, over: 0, give: 0, rest: 0 }; s.over = null; s.slide = 0; s.low = false; return s.dead; }
  /** One step on; flat: how far over the ground lets them go (a quarter turn where it is level). Gives how far over they are, true in .down when they land. */
  function falling(s, dt, flat = PI / 2) {
    const o = s.dead; o.t += dt; const t = o.t - GIVE, q = t - FELL, e = 1 - Math.exp(-dt * 10); o.over = t <= 0 ? 0 : q < 0 ? flat * (t / FELL) * (t / FELL) : flat - .13 * Math.abs(Math.sin(q * 11)) * Math.exp(-7 * q); o.down = q >= 0 && !o.hit; if (o.down) o.hit = true;
    o.give = soft(o.t / .16) * (1 - soft((o.t - .34) / .3)); o.rest = soft((o.t - .2) / .45); s.by = ang(o.from + o.turn * soft(o.t / .55)); s.vx *= Math.exp(-dt * 5); s.vz *= Math.exp(-dt * 5); s.duck += -s.duck * e; s.lie = (s.lie || 0) * (1 - e); s.idle = 0; s.still = (s.still || 0) + (1 - (s.still || 0)) * e; s.fly = (s.fly || 0) * (1 - e); s.turn = 0; if (s.jolt) jolted(s, dt); return o;
  }
  /** One step on over it: where the body is now. */
  function vaulting(s, dt) {
    const o = s.over; o.t = Math.min(o.T, o.t + dt); s.fly = 1 - (1 - (s.fly || 0)) * Math.exp(-dt * 16); s.still = (s.still || 0) * Math.exp(-dt * 16); s.idle = 0; s.up = (s.up || 0) + ((s.over.t > s.over.T * .5 ? -JUMP : 0) - (s.up || 0)) * (1 - Math.exp(-dt * 14)); s.lie = (s.lie || 0) * Math.exp(-dt * 14); const u = o.t / o.T, e = u + .35 * Math.sin(2 * PI * u) / (2 * PI), y = o.y + (o.to > 0 ? o.to * u : 0) + o.h * Math.pow(Math.sin(PI * u), .7), p = [o.x + o.dx * o.d * e, y, o.z + o.dz * o.d * e];
    s.vx = o.dx * o.v; s.vz = o.dz * o.v; s.vy = 0; if (u >= 1) { s.over = null; s.vy = -2; s.air = true; } return p;
  }
  /** Out of something the body is in, by (dx, dz): a wall at once, off the top of a rock or a car at a run and not in one leap. Gives how much of it to do now. */
  const off = (d, v, dt) => d < 1e-6 ? 1 : Math.min(1, Math.max(v * dt * 1.3 + .06, 7 * dt) / d);
  /** Somebody else, whose speed is only read off their places: (vx, vz) is what it is now. The body leans by that. */
  function shown(s, vx, vz, dt) { if (dt > 0) { const S = Math.sin(s.yaw), C = Math.cos(s.yaw), e = 1 - Math.exp(-dt * 5), ax = clamp((vx - s.ox || 0) / dt, -30, 30), az = clamp((vz - s.oz || 0) / dt, -30, 30), q = s.air || s.slide > 0 ? 0 : 1; s.ax = s.ex = (s.ex || 0) + ((ax * S + az * C) * q - (s.ex || 0)) * e; s.ay = s.ey = (s.ey || 0) + ((ax * C - az * S) * q - (s.ey || 0)) * e; } s.ox = vx; s.oz = vz; }
  /** The gun pushes the look up; most of it comes back by itself. */
  function kick(s, n) { s.pitch = clamp(s.pitch + n, DOWN, UP); s.yaw = ang(s.yaw + n * (Math.random() - .5) * .7); s.rec += n * .7; }
  /** How far one whole stride (both feet) carries at v, the part of it a foot is on the ground, and half the way that foot then goes. n: how long the steps are, 1 straight ahead. */
  const wave = (v, n = 1) => (.83 + .265 * v) * n, duty = (v) => Math.min(clamp(.63 - .058 * v, .2, .58), (.50 + .012 * v) / wave(v)), reach = (v, n) => wave(v, n) * duty(v) / 2;
  /**
   * What a foot does over one step, the middle of 123 steps of real people (Carnegie Mellon motion capture, by tools/mocap-legs.py): walking, running
   * and going backwards. e: how far it swings, -1 where it left the ground and 1 where it comes down: past that and back again, so it meets the
   * ground going its way. y: how high the ankle is, on a leg of one. t: how far the toes point down. sy, st: the same two while it stands.
   */
  const LEGS = {
    walk: { e: [-1, -.93, -.80, -.59, -.29, .06, .43, .80, 1.09, 1.14, 1], y: [.11, .16, .19, .20, .17, .12, .06, .04, .02, .015, 0], t: [.73, 1.11, 1.16, .97, .68, .38, .09, -.16, -.38, -.40, -.20], sy: [0, 0, .01, .01, .03, .11], st: [-.20, -.04, -.01, .06, .17, .73] },
    run: { e: [-1, -1.20, -1.22, -1.00, -.64, -.24, .14, .61, 1.09, 1.26, 1], y: [.155, .235, .33, .405, .415, .355, .245, .145, .075, .05, .005], t: [.93, 1.24, 1.44, 1.64, 1.62, 1.30, .81, .34, -.07, -.21, -.15], sy: [.005, 0, .005, .035, .095, .155], st: [-.15, -.10, -.03, .14, .47, .93] },
    back: { e: [-1, -1.09, -1.02, -.80, -.42, -.03, .36, .68, .95, 1.10, 1], y: [.005, .01, .02, .04, .07, .10, .13, .14, .13, .095, .05], t: [-.09, -.14, -.14, -.05, .08, .22, .33, .44, .52, .50, .31], sy: [.05, .01, .01, 0, 0, .005], st: [.31, .06, .03, 0, -.01, -.09] } };
  /**
   * A jump, from recordings too (tools/mocap-jump.py): eleven pictures from the last touch of the ground to the first. spot: both feet, the middle of eight
   * jumps. free, push: a leap out of a run, the leg that goes ahead with its knee up and reaches for the ground, and the one that pushed off and trails.
   * z: how far ahead of the hips, y: how high the ankle is above a straight leg, on a leg of one; t: how far the toes point down.
   */
  const LEAP = {
    spot: { z: [-.05, -.08, -.08, -.07, -.05, -.03, -.02, -.02, -.01, -.02, -.03], y: [.10, .09, .10, .11, .10, .10, .10, .10, .09, .10, .11], t: [.50, .53, .73, .69, .61, .55, .49, .45, .41, .43, .50] },
    free: { z: [.52, .65, .75, .80, .80, .77, .72, .62, .50, .35, .19], y: [.44, .48, .50, .50, .46, .38, .28, .19, .10, .05, .05], t: [-.12, -.28, -.36, -.39, -.33, -.24, -.14, -.02, .07, .08, .05] },
    push: { z: [-.25, -.39, -.54, -.68, -.79, -.83, -.82, -.78, -.72, -.66, -.61], y: [.10, .12, .18, .28, .42, .56, .67, .77, .83, .86, .87], t: [.55, .77, 1.08, 1.49, 1.76, 2.04, 2.27, 2.46, 2.57, 2.57, 2.45] } };
  // How the knees give after the touch, over three quarters of a second: down fast, up again slowly.
  const GIVES = [.35, .85, 1, 1, .9, .75, .6, .46, .36, .28, .2, .15, .1, .06, .03, 0];
  // The leap of the recordings is wider than a driver with a gun should open the legs: OPEN of the way ahead and back is left, HEEL of the height behind, KNEE of the one ahead.
  const OPEN = .45, HEEL = .52, KNEE = .72;
  /** How far through a jump the body is, by its speed up or down: 0 off the ground, .5 at the top, 1 on the way to the ground and until it is there. */
  const through = (up) => clamp((1 - up / JUMP) / 2, 0, 1);
  /** Where a foot is in the air, [ahead, up, tilt] on a leg of one. u: through(), run: 0 a jump on the spot, 1 a leap; free: the leg that goes ahead. */
  function leap(u, run, free) {
    const a = LEAP.spot, b = free ? LEAP.free : LEAP.push, k = free ? KNEE : HEEL, tuck = .10 * Math.sin(PI * u) * (free ? 1.25 : 1), at = (q) => curve(q, u);
    return [at(a.z) * (1 - run) + at(b.z) * OPEN * run, Math.max(0, (at(a.y) + tuck) * (1 - run) + at(b.y) * k * run), at(a.t) * (1 - run) + at(b.t) * (free ? 1 : .52) * run];
  }
  /** Which foot pushed off, so the other goes ahead; that one comes down first and the run goes on from it. And how long ago the ground was touched, how hard. */
  function leaping(s, dt) {
    if (s.air && !s.flew) { const p = s.ph - Math.floor(s.ph); s.lead = p < .5 ? -1 : 1; } else if (!s.air && s.flew) { s.down = 0; s.hard = clamp(-(s.up || 0) / 9, .2, 1); } else s.down = Math.min(9, s.down + dt);
    if (s.air && s.fly > .97) { const n = Math.floor(s.ph); s.ph = n + (s.lead > 0 ? .02 : .52); } s.flew = s.air;
  }
  /** A slide: how long it lasts by now, and which leg lies ahead: the one that is in front when it begins. Out of it the run goes on from that foot. */
  function lying(s, dt) {
    if (s.slide > 0) { if (!s.slt) { const p = s.ph - Math.floor(s.ph); s.ahead = p < .25 || p > .62 ? 1 : -1; } s.slt += dt; if (s.slt > .3) s.ph = Math.floor(s.ph) + (s.ahead > 0 ? .08 : .58); } else s.slt = 0;
  }
  /**
   * Over something, from four recordings of a run that jumps over a thing in the way (tools/mocap-vault.py): the push-off leg folds and comes through beside
   * the free one, both go ahead together and come down almost at once. z: ahead of the hips, down: the ankle below them, on a leg of one; t: toes down. chest: how far it bows.
   */
  const OVER = {
    push: { z: [-.16, -.20, -.18, -.08, .05, .19, .32, .40, .42, .37, .27], down: [1.07, 1.02, .88, .75, .70, .73, .80, .88, .95, .99, 1.01], t: [.63, .93, 1.08, .99, .75, .43, .10, -.01, .03, .15, .25] },
    free: { z: [.30, .43, .51, .55, .54, .53, .50, .48, .44, .39, .30], down: [.56, .63, .70, .77, .81, .85, .88, .91, .94, .97, 1], t: [.28, .02, -.16, -.27, -.27, -.26, -.24, -.19, -.05, .12, .18] }, chest: [.24, .28, .35, .40, .45, .48, .48, .45, .37, .29, .20] };
  /** A leg on the way over, u from 0 to 1: [ahead, below the hips, tilt] on a leg of one. */
  const across = (u, free) => { const q = free ? OVER.free : OVER.push; return [curve(q.z, u), curve(q.down, u), curve(q.t, u)]; }, bow = (u) => curve(OVER.chest, u);
  /** A smooth line through the points of q, evenly spread over u from 0 to 1. */
  function curve(q, u) { const n = q.length - 1, x = clamp(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, a = q[Math.max(0, i - 1)], b = q[i], c = q[i + 1], d = q[Math.min(n, i + 2)]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }
  /**
   * The steps of the game are longer than those of the recordings, for the same legs: with the whole swing they would open too far. So the foot does not
   * go on back once it has left the ground, it comes forward a little sooner (SOON), and of what it goes too far ahead only the part PAST is left.
   */
  const SOON = .4, PAST = .5, swing = (e, u, v) => Math.min(1, Math.max(-1, e) + SOON * Math.sin(PI * Math.min(1, u / .7))) + Math.max(0, e - 1) * PAST * clamp((14 - v) / 4, 0, 1);
  /**
   * Where a foot is at phase p of its stride: [how far ahead of the hips, how high, its tilt (toes down is more)]. It comes down close under the body
   * and pushes off behind it. b: how much of it goes backwards, 0 to 1.
   */
  function foot(v, p, n = 1, b = 0) {
    p -= Math.floor(p); const A = reach(v, n), d = duty(v), q = clamp((v - 1.4) / 2, 0, 1), B = A * .10 * clamp((v - 2) / 4, 0, 1) * clamp((n - .76) / .2, 0, 1), kick = .86 * (.82 + .18 * clamp((v - JOG) / (SPRINT - JOG), 0, 1)), on = p < d, u = on ? p / d : (p - d) / (1 - d);
    const at = (k) => { const w = curve(LEGS.walk[k], u) * (1 - q) + curve(LEGS.run[k], u) * q; return b > 0 ? w * (1 - b) + curve(LEGS.back[k], u) * b : w; }, tilt = at(on ? 'st' : 't');
    return [(on ? A * (1 - 2 * u) : A * swing(at('e'), u, v)) - B, Math.max(0, on ? .86 * at('sy') : at('y') * (kick + (.86 - kick) * Math.max(0, 1 - u * 6, u * 6 - 5))), tilt];
  }
  return { across, bow, leap, through, struck, fell, falling, JOG, SPRINT, BACK, SIDE, JUMP, FALL, LOW, SLIDE, HIGH, hurdle, vault, vaulting, dash, off, shown, start, look, step, grounded, kick, foot, wave, duty, reach, ang };
});
