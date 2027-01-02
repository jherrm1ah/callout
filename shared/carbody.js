// What makes a car in Riftfall feel like one: a body that sits on four springs, tyres that need a moment to turn it, a nose that
// keeps turning in the air, and walls and other cars that hit it where they touch it. Plain numbers and no picture, so the tests
// can drive it. A heading grows to the left; ahead is (sin, cos), left is (cos, -sin), as everywhere.
(function (root, factory) { const api = factory(typeof module === 'object' && module.exports ? require('./contact') : root.CONTACT); if (typeof module === 'object' && module.exports) module.exports = api; else root.CARBODY = api; })(typeof self !== 'undefined' ? self : this, function (CONTACT) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // Half the wheelbase and the track, how far a wheel can go up and down, how hard a car turns into a hit (metres squared), how much a wall gives back.
  const AXLE = 1.35, TRACK = .8, TRAVEL = .17, I = 2.1, RUB = .3, ENDS = 1.25, WIDE = .98;
  // What each ground holds on to and how much it slows. The road is in the hands of the caller: it always holds.
  const SOIL = { road: [1, 0], open: [.9, 0], wood: [.86, .3], peak: [.88, 0], dry: [.76, .9], snow: [.6, .2] };
  const body = () => ({ w: 0, loose: 0, hy: 0, vy: 0, px: 0, vp: 0, rz: 0, vr: 0, sq: 0, off: [0, 0, 0, 0], land: 0 });

  /**
   * One step of steering. o: {v, steer (-1 to 1, left is +), drift, air, lat (what the tyres hold, m/s2), use (0 to 1: how much of it the brakes or the
   * engine take), hold (how fast the car stops sliding), h, va (where it points and where it goes)}. Returns [h, va, v].
   */
  const T = [0, 0, 0];
  function turn(b, o, dt) {
    const sp = Math.abs(o.v), lat = o.lat * Math.sqrt(1 - .45 * Math.min(1, o.use * o.use)), cap = (o.drift ? o.lat * 1.5 : lat) / Math.max(sp, 1), want = clamp(o.steer * Math.min(sp / 5, 1) * (o.drift ? 2.3 : 1.9), -cap, cap) * (o.v < 0 ? -1 : 1);
    b.loose = Math.max(0, b.loose - dt);
    if (o.air) b.w += (want * .3 - b.w) * (1 - Math.exp(-.9 * dt));                                // nothing to push against: it keeps turning as it left the ground
    else b.w += (want - b.w) * (1 - Math.exp(-(b.loose > 0 ? 2.6 : o.drift ? 8 : 13) * dt));
    b.w = clamp(b.w, -6, 6); const h = o.h + b.w * dt; let slip = ang(h - o.va), v = o.v; const most = b.loose > 0 ? 1.45 : Math.max(.7, Math.abs(slip) - 3 * dt);
    slip -= slip * Math.min(1, (o.air ? 0 : o.hold * (b.loose > 0 ? .35 : 1) * (1 - .3 * o.use)) * dt); slip = clamp(slip, -most, most);
    if (!o.air) v -= v * Math.min(1, Math.abs(slip) * (o.drift ? .2 : .45) * dt); T[0] = h; T[1] = h - slip; T[2] = v; return T;
  }

  /**
   * The body on its springs. g: the ground under the wheels, against the height of the car: [front left, front right, back left, back right].
   * o: {air, vy, v, acc (speeding up, m/s2), lat (pushed to the side in a bend, m/s2), soft (how much more than others it leans, 1), nod (-1 brakes, 1 gas: tips it a little in the air)}.
   */
  function ride(b, g, o, dt) {
    dt = Math.min(dt, .05); const n = dt > .02 ? 3 : dt > .009 ? 2 : 1, q = dt / n; b.land *= Math.exp(-6 * dt);
    const f = (g[0] + g[1]) / 2, r = (g[2] + g[3]) / 2, l = (g[0] + g[2]) / 2, t = (g[1] + g[3]) / 2, tp = -Math.atan2(clamp(f - r, -2.4, 2.4), 2 * AXLE), tr = Math.atan2(clamp(l - t, -1.3, 1.3), 2 * TRACK);
    for (let k = 0; k < n; k++) {
      if (o.air) {
        if (!b.up) { b.up = true; b.vp = clamp(b.vp, -.5, .5); b.vr = clamp(b.vr, -.6, .6); }
        const a = clamp(-Math.atan2(o.vy, Math.max(12, Math.abs(o.v))) * .8, -.6, .6) - (o.nod || 0) * .1; b.vp += ((a - b.px) * 7 - b.vp * 3) * q; b.vr += (-b.rz * 7 - b.vr * 1.6) * q; b.vy += (.05 - b.hy) * 60 * q - b.vy * 7 * q;
      } else {
        b.up = false; const f1 = o.soft || 1, a = tp - clamp(o.acc, -24, 18) * .0048 * f1, s = tr + clamp(o.lat, -20, 20) * .0052 * f1; b.vp += ((a - b.px) * 210 - b.vp * 15) * q; b.vr += ((s - b.rz) * 210 - b.vr * 15) * q; b.vy += (clamp((f + r) / 2, -.06, .22) - b.hy) * 190 * q - b.vy * 11 * q;
      }
      { const m = o.air ? .75 : 1.1; b.px = clamp(b.px + b.vp * q, -m, m); if (Math.abs(b.px) === m) b.vp = 0; } b.rz = clamp(b.rz + b.vr * q, -.9, .9); b.hy += b.vy * q; if (b.hy < -.19) { b.hy = -.19; if (b.vy < 0) b.vy *= -.25; } if (b.hy > .3) { b.hy = .3; b.vy = Math.min(0, b.vy); }
    }
  }
  /** It comes down at `hit` metres a second: the springs give, and swing back. Returns how badly it landed, 0 (flat) to 1 (on its nose). */
  function land(b, hit, g) {
    const tp = -Math.atan2(clamp((g[0] + g[1] - g[2] - g[3]) / 2, -2.4, 2.4), 2 * AXLE), e = b.px - tp; b.vy -= Math.min(3.4, hit * .3); b.vp += clamp(-e * 2.2, -1.5, 1.5) + hit * .05; b.land = Math.min(1, hit / 14); return clamp((Math.abs(e) - .18) / .6, 0, 1);
  }
  /** How far a wheel at (x to the left, z ahead) of the middle sits above or below its place in the body. k is where its last answer is kept, most how far it can go down, up how far up. */
  function wheel(b, g, x, z, air, k, dt, most = TRAVEL, up = most) {
    const s = x / TRACK, e = z / AXLE, y = ((g[0] * (1 + s) + g[1] * (1 - s)) * (1 + e) + (g[2] * (1 + s) + g[3] * (1 - s)) * (1 - e)) / 4, w = air ? -most * .85 : clamp(y - (b.hy - Math.sin(b.px) * z + Math.sin(b.rz) * x), -most, up);
    return b.off[k] += (w - b.off[k]) * (1 - Math.exp(-(air ? 9 : 34) * dt));
  }

  /**
   * Into something that does not move. p: {vx, vz, w}: over the ground, and turning. (nx, nz) points out of the wall, (rx, rz) from the middle of the car to
   * where it touches. Changes p, and returns how fast it went in (0: it was on its way out). A light touch, as along the rail of a bridge, hardly rubs:
   * nose and tail touch in turn there, many times a second, and with the full share each time the car came to a stand with the gas open.
   */
  function wall(p, nx, nz, rx, rz) {
    const vn = (p.vx + p.w * rz) * nx + (p.vz - p.w * rx) * nz; if (vn >= 0) return 0; const c = rz * nx - rx * nz, k = clamp((-vn - 1.5) / 4, .04, 1), j = -(1 + (vn < -5 ? .24 : .02)) * vn / (1 + c * c / I);
    const tx = -nz, tz = nx, vt = (p.vx + p.w * rz) * tx + (p.vz - p.w * rx) * tz, ct = rz * tx - rx * tz, jt = clamp(-vt / (1 + ct * ct / I), -RUB * k * j, RUB * k * j), X = j * nx + jt * tx, Z = j * nz + jt * tz;
    p.vx += X; p.vz += Z; p.w = clamp(p.w + (rz * X - rx * Z) / I * .6, -4, 4); return -vn;
  }
  /**
   * Nose against a wall with the gas open: a car that has come to a stand there cannot steer, so it works its nose round, the way the wheel is turned or else
   * the way it already leans. Returns how far it turns in dt.
   */
  function pivot(h, nx, nz, steer, v, dt) {
    const s = Math.sin(h), c = Math.cos(h), into = -(s * nx + c * nz), sp = Math.abs(v); if (into < .12 || sp > 7) return 0; const lean = c * nx - s * nz, way = Math.abs(steer) > .2 ? Math.sign(steer) : lean < 0 ? -1 : 1;
    return way * (Math.abs(steer) > .2 ? 1.7 : .9) * Math.min(1, into * 2.5) * (1 - sp / 7) * dt;
  }
  /** Speed over the ground back into how fast, which way it goes and what is left to the side: [v, va, kx, kz]. */
  const F = [0, 0, 0, 0];
  function along(vx, vz, h) {
    const s = Math.sin(h), c = Math.cos(h), f = vx * s + vz * c, l = vx * c - vz * s; F[2] = F[3] = 0; if (f > 1 && Math.abs(l) < f * 2.5) { F[0] = Math.hypot(vx, vz); F[1] = Math.atan2(vx, vz); } else { F[0] = f; F[1] = h; F[2] = c * l; F[3] = -s * l; } return F;
  }
  /**
   * Two cars, {x, z, h, vx, vz, w, m}. (mx, mz): how far b came, seen from a, since they were last looked at. In a long step a nose is deep inside before
   * anybody notices, and from there the nearest way out is sideways; or it is through and out again. So it goes back to where they first met. Null when they
   * did not touch, else {c (where), close (how fast they met), a and b: [dvx, dvz, dw]}.
   */
  function crash(a, b, mx = 0, mz = 0) {
    let c = CONTACT.touch(a, b); const far = Math.hypot(mx, mz);
    if (far > .25) { const N = Math.min(12, Math.ceil(far / .3)); for (let n = 0; n < N; n++) { const t = 1 - n / N, q = CONTACT.touch(a, { ...b, x: b.x - mx * t, z: b.z - mz * t }); if (!q) continue; if (n) { q.pen += Math.max(0, -(mx * q.nx + mz * q.nz)) * t; c = q; } break; } }
    if (!c) return null; const p = { ...a }, q = { ...b }, close = CONTACT.solve(p, q, c); return { c, close, a: [p.vx - a.vx, p.vz - a.vz, p.w - a.w], b: [q.vx - b.vx, q.vz - b.vz, q.w - b.w] };
  }
  return { AXLE, TRACK, TRAVEL, ENDS, WIDE, SOIL, body, turn, ride, land, wheel, wall, pivot, along, crash };
});
