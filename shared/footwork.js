// How a driver moves on foot: which way the body goes for the thumb (or the keys), how it gets up to speed and stops, sprints and jumps, and where
// the feet go for that. Plain numbers and no picture, so the tests can read them. A heading grows to the left; ahead is (sin, cos), as everywhere.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.FOOTWORK = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ang = (a) => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; };
  // Metres a second: at a jog, sprinting, backwards, sideways, and the share that is left with the eye at the sight.
  const JOG = 5.4, SPRINT = 7.6, BACK = 4, SIDE = 4.9, SIGHT = .5, JUMP = 4.7, FALL = 13, UP = 1.15, DOWN = -1.05;
  /** Somebody who stands and looks along `yaw`. */
  const start = (yaw) => ({ yaw, pitch: 0, by: yaw, vx: 0, vz: 0, vy: 0, air: false, run: 0, ph: 0, land: 0, back: false, hip: 0, dir: 0, turn: 0, rec: 0, held: false, foot: 0 });
  /** Turns the look by dx to the right and dy down (radians). */
  function look(s, dx, dy) { s.yaw = ang(s.yaw - dx); s.pitch = clamp(s.pitch - dy, DOWN, UP); }
  const top = (x, y) => { const m = Math.hypot(x, y) || 1, f = y / m, a = x / m; return Math.hypot(a * SIDE, f * (f < 0 ? BACK : JOG)); };
  /**
   * One step on. i: {x: right, y: ahead, both -1 to 1, run, jump (held), aim, fire}; slope: how steeply it goes up that way. Works out the speed
   * (vx, vz, vy) and the body; whoever calls moves it and says where the ground is (`grounded`).
   */
  function step(s, i, dt, slope = 0) {
    let m = Math.hypot(i.x, i.y); const x = m > 1 ? i.x / m : i.x, y = m > 1 ? i.y / m : i.y; m = Math.min(1, m);
    const busy = !!(i.aim || i.fire), sprint = !!i.run && !busy && m > .6 && y > m * .6, want = m < .05 ? 0 : (sprint ? SPRINT : top(x, y) * m) * (i.aim ? SIGHT : 1) * clamp(1.25 - Math.max(0, slope) * .75, .3, 1);
    s.run += ((sprint ? 1 : 0) - s.run) * Math.min(1, dt * 7); const f = m ? y / m : 0, r = m ? x / m : 0, S = Math.sin(s.yaw), C = Math.cos(s.yaw), wx = (S * f - C * r) * want, wz = (C * f + S * r) * want, k = 1 - Math.exp(-dt * (s.air ? 1.8 : m ? 11 : 15));
    s.vx += (wx - s.vx) * k; s.vz += (wz - s.vz) * k; if (!m && !s.air && Math.hypot(s.vx, s.vz) < .12) s.vx = s.vz = 0;
    const press = !!i.jump && !s.held; s.held = !!i.jump; s.hop = false; if (press && !s.air) { s.vy = JUMP; s.air = true; s.hop = true; } if (s.air) s.vy -= FALL * dt; s.land *= Math.exp(-dt * 7);
    // The body: it faces what the driver looks at. Standing still it comes round a little later, with small steps.
    const v = Math.hypot(s.vx, s.vz), was = s.by, d = ang(s.yaw - s.by); s.by = ang(s.by + d * (1 - Math.exp(-dt * (busy ? 24 : v > .5 ? 16 : 6)))); s.turn += (ang(s.by - was) / Math.max(dt, 1e-4) - s.turn) * Math.min(1, dt * 12);
    // The hips turn the way it goes; going backwards they turn the other way round and the legs step back.
    if (v > .4) { const a = ang(Math.atan2(s.vx, s.vz) - s.by); s.dir = a; if (Math.abs(a) > 1.95) s.back = true; else if (Math.abs(a) < 1.7) s.back = false; const t = s.back ? ang(a - PI) : a; s.hip += (clamp(t, -1.15, 1.15) - s.hip) * Math.min(1, dt * 11); } else { s.back = false; s.hip += -s.hip * Math.min(1, dt * 9); }
    const p = s.ph; s.foot = 0; if (!s.air) { s.ph += v > .3 ? v * dt / wave(v) : Math.abs(s.turn) > .5 ? dt * clamp(Math.abs(s.turn) * .45, .7, 1.7) : 0; if (Math.floor(p * 2) !== Math.floor(s.ph * 2)) s.foot = v > .8 ? 1 : 0; } if (s.ph > 1e4) s.ph -= 1e4;
    if (s.rec) { const q = s.rec * (1 - Math.exp(-dt * 7)); s.rec -= q; s.pitch = clamp(s.pitch - q, DOWN, UP); if (Math.abs(s.rec) < 1e-4) s.rec = 0; }
    return s;
  }
  /** The ground is at `f`, the body at `y`: gives the new height, and s.hit how hard it came down (0: it did not). */
  function grounded(s, y, f, dt) {
    s.hit = 0; if (s.air) { const n = y + s.vy * dt; if (s.vy <= 0 && n <= f) { s.hit = -s.vy; s.air = false; s.vy = 0; s.land = clamp(s.hit / 9, .25, 1); return f; } return n < f && s.vy > 0 ? f : n; }
    if (y - f > .5) { s.air = true; s.vy = 0; return y; } return f;
  }
  /** The gun pushes the look up; most of it comes back by itself. */
  function kick(s, n) { s.pitch = clamp(s.pitch + n, DOWN, UP); s.yaw = ang(s.yaw + n * (Math.random() - .5) * .7); s.rec += n * .7; }
  /** How far one whole stride (both feet) carries at v, the part of it a foot is on the ground, and how far that foot then goes from ahead to behind. */
  const wave = (v) => 1 + .29 * v, duty = (v) => clamp(.62 - .045 * v, .3, .6), reach = (v) => wave(v) * duty(v) / 2;
  /** Where a foot is at phase p of its stride: [how far ahead of the hips, how high, its tilt (toes down is more)]. */
  function foot(v, p) {
    p -= Math.floor(p); const A = reach(v), d = duty(v), q = clamp((v - 2) / 4, 0, 1); if (p < d) { const u = p / d; return [A * (1 - 2 * u), .11 * u * u * u * u, u < .2 ? -.28 * (1 - u / .2) : u > .55 ? .75 * (u - .55) / .45 : 0]; }
    const u = (p - d) / (1 - d), e = u * u * (3 - 2 * u); return [-A + 2 * A * e, .11 * (1 - u) + (.12 + .24 * q) * Math.pow(Math.sin(PI * Math.pow(u, .8)), 1.2), .75 + .35 * q * Math.sin(PI * u) - (1.03 + .1 * q) * e];
  }
  return { JOG, SPRINT, BACK, SIDE, JUMP, FALL, start, look, step, grounded, kick, foot, wave, duty, reach, ang };
});
