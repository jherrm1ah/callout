// Two cars as boxes on the ground: where they touch, and the push between them. No picture and no sound, so it can be tested.
(function (root, make) { const m = make(); if (typeof module === 'object' && module.exports) module.exports = m; else root.CONTACT = m; })(typeof window !== 'undefined' ? window : this, () => {
  const HL = 2.2, HS = .95, clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  // A body is {x, z, h, vx, vz, w, m}: middle, heading, speed over the ground, turning speed (left is +), kilograms. hl and hw: half its length and
  // width, for what is not the size of a car.
  const A1 = [0, 0, 0, 0, 0, 0, 0, 0];
  /** Where two bodies overlap: the way out (from a to b), how deep, and the point they meet at. Null when they do not. */
  function touch(a, b, k = 1) {
    const dx = b.x - a.x, dz = b.z - a.z, L = (a.hl || HL) * k, W = (a.hw || HS) * k, M = (b.hl || HL) * k, V = (b.hw || HS) * k, far = Math.sqrt(L * L + W * W) + Math.sqrt(M * M + V * V) + .3; if (dx * dx + dz * dz > far * far) return null;
    const as = Math.sin(a.h), ac = Math.cos(a.h), bs = Math.sin(b.h), bc = Math.cos(b.h); A1[0] = as; A1[1] = ac; A1[2] = ac; A1[3] = -as; A1[4] = bs; A1[5] = bc; A1[6] = bc; A1[7] = -bs;
    let pen = 1e9, nx = 0, nz = 0;
    for (let i = 0; i < 8; i += 2) {
      const ax = A1[i], az = A1[i + 1], s = dx * ax + dz * az, r = L * Math.abs(as * ax + ac * az) + W * Math.abs(ac * ax - as * az) + M * Math.abs(bs * ax + bc * az) + V * Math.abs(bc * ax - bs * az), o = r - Math.abs(s);
      if (o <= 0) return null; if (o < pen) { pen = o; const q = s < 0 ? -1 : 1; nx = ax * q; nz = az * q; }
    }
    let cx = 0, cz = 0, n = 0;                                               // the corners of each that are inside the other
    for (let t = 0; t < 2; t++) { const p = t ? b : a, q = t ? a : b, pl = t ? M : L, pw = t ? V : W, ql = t ? L : M, qw = t ? W : V, ps = Math.sin(p.h), pc = Math.cos(p.h), qs = Math.sin(q.h), qc = Math.cos(q.h); for (const f of [pl, -pl]) for (const s of [pw, -pw]) { const x0 = p.x + ps * f + pc * s, z0 = p.z + pc * f - ps * s, ux = x0 - q.x, uz = z0 - q.z; if (Math.abs(ux * qs + uz * qc) < ql + .02 && Math.abs(ux * qc - uz * qs) < qw + .02) { cx += x0; cz += z0; n++; } } }
    return { nx, nz, pen, x: n ? cx / n : (a.x + b.x) / 2, z: n ? cz / n : (a.z + b.z) / 2 };
  }
  /** The push. Changes both bodies' speeds and turning, and returns how fast they came together (0: already parting). */
  function solve(a, b, c) {
    const ax = c.x - a.x, az = c.z - a.z, bx = c.x - b.x, bz = c.z - b.z, Ia = a.m * 2.1, Ib = b.m * 2.1;
    const rx = b.vx + b.w * bz - a.vx - a.w * az, rz = b.vz - b.w * bx - a.vz + a.w * ax, vn = rx * c.nx + rz * c.nz; if (vn >= 0) return 0;
    const ca = az * c.nx - ax * c.nz, cb = bz * c.nx - bx * c.nz, e = -vn < 2 ? 0 : clamp(.42 + vn * .008, .16, .4), j = -(1 + e) * vn / (1 / a.m + 1 / b.m + ca * ca / Ia + cb * cb / Ib);
    const tx = -c.nz, tz = c.nx, vt = rx * tx + rz * tz, ta = az * tx - ax * tz, tb = bz * tx - bx * tz, jt = clamp(-vt / (1 / a.m + 1 / b.m + ta * ta / Ia + tb * tb / Ib), -.3 * j, .3 * j);
    const Jx = j * c.nx + jt * tx, Jz = j * c.nz + jt * tz;
    a.vx -= Jx / a.m; a.vz -= Jz / a.m; a.w -= (az * Jx - ax * Jz) / Ia; b.vx += Jx / b.m; b.vz += Jz / b.m; b.w += (bz * Jx - bx * Jz) / Ib; return -vn;
  }
  /** Did a drive into b, rather than the other way round? Whoever brought more of the speed did. Ask before solve(). */
  function struck(a, b, c) { const p = a.vx * c.nx + a.vz * c.nz, q = -(b.vx * c.nx + b.vz * c.nz); return p > 1 && p > q; }
  /**
   * A game's idea of a ram, after solve(): a, who drove in, keeps most of the speed and all of the car's balance; b is thrown
   * on ahead of it and out of its way. a0: the speeds {vx, vz, w} a came with. side: which way b goes, 1 or -1 along (-nz, nx).
   */
  function ram(a, b, c, a0, close, side) {
    const s = Math.sin(a.h), o = Math.cos(a.h), dx = a.vx - a0.vx, dz = a.vz - a0.vz, f = dx * s + dz * o, l = dx * o - dz * s; a.vx = a0.vx + s * f * .38 + o * l * .2; a.vz = a0.vz + o * f * .38 - s * l * .2; a.w = a0.w + clamp((a.w - a0.w) * .06, -.12, .12);
    const need = a.vx * c.nx + a.vz * c.nz + 1.5 + close * .12 - (b.vx * c.nx + b.vz * c.nz); if (need > 0) { b.vx += c.nx * need; b.vz += c.nz * need; }
    const out = side * Math.min(7, close * .36); b.vx -= c.nz * out; b.vz += c.nx * out; b.w = clamp(b.w * 1.5 + (Math.abs(b.w) > .5 ? Math.sign(b.w) : side) * Math.min(4, close * .2), -7, 7);   // it spins the way it was struck
  }
  /** What a hit does to the bodywork of the car that was driven into: 1 is a car's whole life. */
  const harm = (close) => clamp((close - 2.5) / 16, 0, 1);
  return { touch, solve, struck, ram, harm, WRECK: .5 };
});
