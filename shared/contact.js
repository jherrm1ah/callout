// Two cars as boxes on the ground: where they touch, and the push between them. No picture and no sound, so it can be tested.
(function (root, make) { const m = make(); if (typeof module === 'object' && module.exports) module.exports = m; else root.CONTACT = m; })(typeof window !== 'undefined' ? window : this, () => {
  const HL = 2.2, HS = .95, clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  // A body is {x, z, h, vx, vz, w, m}: middle, heading, speed over the ground, turning speed (left is +), kilograms.
  const A1 = [0, 0, 0, 0, 0, 0, 0, 0];
  /** Where two bodies overlap: the way out (from a to b), how deep, and the point they meet at. Null when they do not. */
  function touch(a, b, k = 1) {
    const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 26 * k * k) return null; const L = HL * k, W = HS * k;
    const as = Math.sin(a.h), ac = Math.cos(a.h), bs = Math.sin(b.h), bc = Math.cos(b.h); A1[0] = as; A1[1] = ac; A1[2] = ac; A1[3] = -as; A1[4] = bs; A1[5] = bc; A1[6] = bc; A1[7] = -bs;
    let pen = 1e9, nx = 0, nz = 0;
    for (let i = 0; i < 8; i += 2) {
      const ax = A1[i], az = A1[i + 1], s = dx * ax + dz * az, r = L * Math.abs(as * ax + ac * az) + W * Math.abs(ac * ax - as * az) + L * Math.abs(bs * ax + bc * az) + W * Math.abs(bc * ax - bs * az), o = r - Math.abs(s);
      if (o <= 0) return null; if (o < pen) { pen = o; const q = s < 0 ? -1 : 1; nx = ax * q; nz = az * q; }
    }
    let cx = 0, cz = 0, n = 0;                                               // the corners of each that are inside the other
    for (let t = 0; t < 2; t++) { const p = t ? b : a, q = t ? a : b, ps = Math.sin(p.h), pc = Math.cos(p.h), qs = Math.sin(q.h), qc = Math.cos(q.h); for (const f of [L, -L]) for (const s of [W, -W]) { const x0 = p.x + ps * f + pc * s, z0 = p.z + pc * f - ps * s, ux = x0 - q.x, uz = z0 - q.z; if (Math.abs(ux * qs + uz * qc) < L + .02 && Math.abs(ux * qc - uz * qs) < W + .02) { cx += x0; cz += z0; n++; } } }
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
  return { touch, solve };
});
