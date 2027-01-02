// Hands that hold things. One hand with finger bones (tools/drivers/grips.py) in the glove of whoever carries. For each weapon the palm is
// pushed against the real surface, then every finger closes until it touches; the index finger lies along the frame and goes to the
// trigger to shoot. On blades and hafts both hands are fists that turn round the haft with the arms.
// A hand's own axes: x from the wrist to the fingers, z out of the palm, y to the thumb's side for the left hand (the other way for the right).
// Exposes window.GRIP {hand(side, id, o), slack(hand), pair(root, gun, o)}.
(() => {
  if (typeof THREE === 'undefined' || !window.DRIVERS || !DRIVERS.palm) return;
  const X = THREE, V3 = X.Vector3, Q4 = X.Quaternion, PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), v = (x, y, z) => new V3(x, y, z), ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  // Per gun, in cm: t the trigger [y, z], k how far the grip leans back, R where the middle of the grip is if `hold.R` is not it, L the furthest back the left hand may go,
  // th: 'ahead' lays the left thumb forward along it, roll: how far that palm goes round from below to the left side, tr: 'lay' lays the right thumb along the left side, up, rr: how high and how far from the wrist the grip lies in the right palm, rest: where the pad of the right index finger lies while it does not shoot [out, up, ahead in metres], tw: how far the right palm goes round behind the grip (-.50), ref: how far from the wrist that palm is laid under it (.106), s how the left hand holds ('under' the barrel, 'post' round an upright grip, 'cup' round the right hand).
  const G = {
    sentry: { t: [-3.6, 3.6], k: .36, L: 22, M: 23 }, wasp: { t: [-2.4, 8.8], k: .16, L: 16.8, s: 'post' }, gatekeeper: { t: [-3, -2.8], k: 1.0, R: [-3.2, -12] }, longwatch: { t: [-4.4, -12.2], k: .24, R: [-6.8, -18.6], L: 15 },
    blackscale: { t: [-3.5, 2.9], k: .34, L: 25 }, frostfang: { t: [-3.5, 2.9], k: .34, L: 25 }, goldmane: { t: [-3.5, 2.9], k: .34, L: 25 }, anvil: { t: [-3.9, 1.5], k: .34, L: 24 }, dune: { t: [-3.5, 1.5], k: .36, L: 23 }, emberdrum: { t: [-3.7, -4.2], k: .34, L: 24 },
    bluejay: { t: [-3.7, -4.4], k: .5, L: 24 }, ghostline: { t: [-3.7, 0], k: .5, L: 25, s: 'post', a: -.5 }, redkite: { t: [-3.9, -.2], k: .5, L: 20 }, pinewood: { t: [-4.1, -2], k: .62, R: [-8.6, -11.8], L: 17 }, thunderclap: { t: [-4.3, 2.4], k: .32, R: [-6.4, -7.4], s: 'cup' },
    fourfold: { t: [-3.5, 1.5], k: .36, s: 'post' }, doorman: { t: [-4.1, -.5], k: .36, P: 33 }, badger: { t: [-1.6, -6.3], k: .3, R: [-7, -14.2], L: 17 },
  };
  const RATE = { fist: [1, 1.05, .7], flat: [1, .16, .1] }, TOP = [1.55, 1.8, 1.2], RAD = [.0098, .0088, .0080];
  // Where the three bones of the thumb point when it is closed (to the fingers, to the index side, out of the palm).
  const THUMB = { wrap: [[.42, .40, .82], [.80, .08, .60], [.92, -.16, .36]], side: [[.12, .66, .74], [.20, .78, .60], [.30, .86, .40]], lay: [[.02, .46, .89], [.12, .04, .99], [.34, -.12, .93]] };
  const AHEAD = [[.45, .30, .84], [.06, .16, .98], [-.22, .06, .97]];                  // the left thumb forward along the side, in the weapon's own axes

  // ---------------------------------------------------------------- the hand itself
  /** o: {scale}. Gives {g, bones, J (joints of the five fingers), s, set(quaternions)}. */
  function hand(side, id, o = {}) {
    const P = DRIVERS.palm(id, side), s = side === 'L' ? 1 : -1, bones = [], g = new X.Group(), mat = P.mat, J = P.J.map((f) => f.map((p) => v(p[0], p[1] * s, p[2])));
    for (let i = 0; i < 16; i++) bones.push(new X.Bone()); J.forEach((f, i) => { for (let j = 0; j < 3; j++) { const b = bones[1 + i * 3 + j]; b.position.copy(f[j]); if (j) { b.position.sub(f[j - 1]); bones[i * 3 + j].add(b); } else bones[0].add(b); } });
    const m = new X.SkinnedMesh(P.geo, mat); m.add(bones[0]); m.updateMatrixWorld(true); m.bind(new X.Skeleton(bones)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); g.scale.setScalar(o.scale || 1); g.name = 'hand' + side;
    return { g, m, bones, J, s, side, palm: P.palm, size: P.size, set(q) { for (let i = 0; i < 15; i++) bones[i + 1].quaternion.copy(q[i]); } };
  }

  // ---------------------------------------------------------------- what is there to touch
  const CELL = .004, N = 72, fa = v(0, 0, 0), fb = v(0, 0, 0), FAR = (p, a, b) => { fa.subVectors(b, a); fb.subVectors(p, a); return fb.addScaledVector(fa, -clamp(fb.dot(fa) / (fa.lengthSq() || 1), 0, 1)).lengthSq(); };
  /** The surface of a weapon near a point, as small cubes. */
  function field(gun, at, more) {
    const b = new Uint8Array(N * N * N), o = at.clone().addScalar(-N * CELL / 2), inv = new X.Matrix4(), M = new X.Matrix4(), a = v(0, 0, 0), c = v(0, 0, 0), d = v(0, 0, 0), S = N * CELL; gun.updateMatrixWorld(true); inv.copy(gun.matrixWorld).invert();
    gun.traverse((m) => {
      if (!m.isMesh || m.userData.fx || m.isSkinnedMesh || !m.visible) return; const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count, get = (i, t) => t.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(M).sub(o); M.multiplyMatrices(inv, m.matrixWorld);
      for (let i = 0; i < n; i += 3) {
        get(i, a); get(i + 1, c); get(i + 2, d); if (Math.max(a.x, c.x, d.x) < 0 || Math.max(a.y, c.y, d.y) < 0 || Math.max(a.z, c.z, d.z) < 0 || Math.min(a.x, c.x, d.x) > S || Math.min(a.y, c.y, d.y) > S || Math.min(a.z, c.z, d.z) > S) continue;
        const k = Math.max(1, Math.ceil(Math.max(a.distanceTo(c), a.distanceTo(d), c.distanceTo(d)) / .0036)); for (let p = 0; p <= k; p++) for (let q = 0; q <= k - p; q++) { const u = p / k, w = q / k, t = 1 - u - w, x = (a.x * t + c.x * u + d.x * w) / CELL | 0, y = (a.y * t + c.y * u + d.y * w) / CELL | 0, z = (a.z * t + c.z * u + d.z * w) / CELL | 0; if (x >= 0 && y >= 0 && z >= 0 && x < N && y < N && z < N) b[(z * N + y) * N + x] = 1; }
      }
    });
    /** Is anything within r of p? */
    return (p, r) => { if (more) for (const [a, b] of more) if (Math.sqrt(FAR(p, a, b)) < r + .0085) return true; const x = (p.x - o.x) / CELL - .5, y = (p.y - o.y) / CELL - .5, z = (p.z - o.z) / CELL - .5, e = r / CELL, e2 = e * e; for (let k = Math.max(0, Math.ceil(z - e)); k <= Math.min(N - 1, z + e); k++) for (let j = Math.max(0, Math.ceil(y - e)); j <= Math.min(N - 1, y + e); j++) for (let i = Math.max(0, Math.ceil(x - e)); i <= Math.min(N - 1, x + e); i++) if (b[(k * N + j) * N + i] && (i - x) ** 2 + (j - y) ** 2 + (k - z) ** 2 < e2) return true; return false; };
  }

  // ---------------------------------------------------------------- closing the hand
  const AX = v(0, 0, 1), t1 = v(0, 0, 0), t2 = v(0, 0, 0);
  /** The bones of one finger, bent: gives its four points in the hand's axes and writes the three turns to `out`. */
  function bend(f, splay, a, out, pts) {
    const G0 = new Q4(), q = new Q4(); pts[0].copy(f[0]);
    for (let j = 0; j < 3; j++) { t1.subVectors(f[j + 1], f[j]); t2.crossVectors(t1, AX).normalize().negate(); q.setFromAxisAngle(t2.negate(), a[j]); if (j === 0) { const s = new Q4().setFromAxisAngle(AX, splay); q.premultiply(s); } out[j].copy(q); G0.multiply(q); pts[j + 1].copy(t1.applyQuaternion(G0).add(pts[j])); }
  }
  /** The thumb: how far (0..1) each bone has gone from open to closed. */
  function thumb(f, s, dirs, t, out, pts) { const was = new Q4(), q = new Q4(); pts[0].copy(f[0]); for (let j = 0; j < 3; j++) { t1.subVectors(f[j + 1], f[j]); const l = t1.length(); t1.divideScalar(l); t2.set(dirs[j][0], dirs[j][1] * s, dirs[j][2]).normalize().lerp(t1, 1 - t[j]).normalize(); q.setFromUnitVectors(t1, t2); out[j].copy(was).invert().multiply(q); was.copy(q); pts[j + 1].copy(t2).multiplyScalar(l).add(pts[j]); } }
  /**
   * A thumb that lies on the weapon: of all the ways it can go, the one that points along `want` (in the hand's axes), has its pad on the surface, on the outside of the weapon, and none of its
   * outer bones in anything. near2(p, r): is anything of the weapon within r of a point in the hand's axes? side: the way the pad should be from the middle of the hold.
   */
  const MID = v(.30, .50, .70).normalize(), FLEX = [.75, -.5, -.1];
  function lay(f, s, want, near2, side, out, pts) {
    const d = [v(0, 0, 0), v(0, 0, 0), v(0, 0, 0)], ax = v(0, 0, 0), u = v(0, 0, 0), e1 = v(0, 0, 0), e2 = v(0, 0, 0), c = MID.clone().setY(MID.y * s), c0 = v(0, 0, 0), L = [0, 1, 2].map((j) => f[j].distanceTo(f[j + 1])); e1.set(1, 0, 0).cross(c).normalize(); e2.crossVectors(c, e1); let best = 1e9, B = null;
    for (let a = 0; a <= 1.16; a += .145) for (let n = a ? Math.round(6 + a * 12) : 1, i = 0; i < n; i++) {
      const t = i / n * PI * 2; d[0].copy(c).multiplyScalar(Math.cos(a)).addScaledVector(e1, Math.sin(a) * Math.cos(t)).addScaledVector(e2, Math.sin(a) * Math.sin(t)); ax.crossVectors(d[0], u.set(FLEX[0], FLEX[1] * s, FLEX[2])).normalize(); pts[1].copy(d[0]).multiplyScalar(L[0]).add(f[0]); if (near2(pts[1], .0062) || near2(u.lerpVectors(f[0], pts[1], .72), .0055) || near2(u.lerpVectors(f[0], pts[1], .45), .0035)) continue;
      for (let p = -.1; p < 1; p += .18) {
        d[1].copy(d[0]).applyAxisAngle(ax, p); pts[2].copy(d[1]).multiplyScalar(L[1]).add(pts[1]); if (near2(u.lerpVectors(pts[1], pts[2], .33), .0072) || near2(u.lerpVectors(pts[1], pts[2], .68), .0075) || near2(pts[2], .0075)) continue;
        for (let q = -.3; q < 1.1; q += .2) {
          d[2].copy(d[1]).applyAxisAngle(ax, q); pts[3].copy(d[2]).multiplyScalar(L[2]).add(pts[2]); u.lerpVectors(pts[2], pts[3], .62); const off = side.n ? u.clone().sub(side.at).dot(side.n) : 1; if (off < .006) continue; let e = .030 * (1 - d[1].dot(want)) + .022 * (1 - d[2].dot(want)) + .004 * a + .002 * (Math.abs(p) + Math.abs(q)) + Math.max(0, .014 - off) * 2; if (e > best || near2(u, .0072) || near2(pts[3], .0060) || near2(c0.lerpVectors(pts[2], pts[3], .3), .0072)) continue;
          for (const g of [.0095, .012, .016, .022, .030]) { if (near2(u, g)) break; e += .006; } if (e < best && !(side.n && [.009, .014, .020, .026, .032, .040, .048].some((g) => near2(c0.copy(u).addScaledVector(side.n, g), .0045)))) { best = e; B = d.map((w) => w.clone()); }
        }
      }
    }
    if (B) thumb(f, s, B.map((w) => [w.x, w.y * s, w.z]), [1, 1, 1], out, pts); return !!B;
  }
  // Ways for the right palm to sit on a grip, the best first [turned further, further in, lower], and which one each weapon took the last time.
  const SEATS = [[0, 0, 0], [0, .007, 0], [-.15, .010, 0], [-.25, .010, 0], [0, .007, .010], [-.25, .010, .008], [-.25, .010, .016], [0, .007, .024], [-.25, .010, .028]], FOUND = {};
  const KNOWN = new Map();                                                           // holds worked out before: the same weapon in the same hand
  const four = () => [0, 1, 2, 3].map(() => v(0, 0, 0)), set = () => Array.from({ length: 15 }, () => new Q4());

  /**
   * Puts a hand on a weapon. Q: how it is turned, `at`: the point it closes round, both in the weapon's space; size: the hand's size there.
   * Gives {p, q (the wrist), shut, open, trig (bones: closed, let go, on the trigger)}.
   */
  function take(H, gun, c, at, Q, size, o) {
    let n = 0; gun.traverse((m) => { if (m.isMesh && m.visible) n += m.geometry.attributes.position.count; });
    const key = [H.side, n, size, ...H.J[2][0].toArray(), ...at.toArray(), ...Q.toArray(), o.ref, o.up, o.thumb, o.fist, ...(o.lie ? o.lie.toArray() : []), o.over, o.into, ...(o.trig ? o.trig.toArray() : []), ...(o.rest ? o.rest.toArray() : [])].map((q) => typeof q === 'number' ? q.toFixed(4) : q).join(); let R = KNOWN.get(key);
    if (!R) { R = fit(H, o.near ? o.near() : field(gun, c, o.more), at, Q, size, o); if (KNOWN.size > 60) KNOWN.delete(KNOWN.keys().next().value); KNOWN.set(key, R); } return Object.assign({}, R, { p: R.p.clone(), q: R.q.clone() });
  }
  function fit(H, near, at, Q, size, o) {
    // How high a palm sits behind a grip: as high as it can without the frame above keeping it off the grip (small hands sit lower).
    if (o.seat) { const P = v(0, 0, 1).applyQuaternion(Q), w = v(0, 0, 0), deep = []; for (let u = o.up; u < .0245; u += .003) { const ref = v(o.ref, u * H.s, 0).multiplyScalar(size).applyQuaternion(Q); let k = -.12; for (; k < .05; k += .002) { let hit = 0; for (const c of H.palm) if (near(w.set(c[0], c[1] * H.s, c[2]).multiplyScalar(size).applyQuaternion(Q).add(at).sub(ref).addScaledVector(P, k), .0035) && ++hit > 4) break; if (hit > 4) break; } deep.push([u, k]); } const far = Math.max(...deep.map((q) => q[1])); o = Object.assign({}, o, { up: deep.find((q) => q[1] >= far - .0045)[0] }); }
    const p = v(0, 0, 0), P = v(0, 0, 1).applyQuaternion(Q), w = v(0, 0, 0), ref = v(o.ref || .080, (o.up || 0) * H.s, 0).multiplyScalar(size).applyQuaternion(Q), pal = H.palm.map((c) => v(c[0], c[1] * H.s, c[2]).multiplyScalar(size).applyQuaternion(Q)); let k = -.12, hit = 0, most = 0, mk = -.03;
    for (; k < .05; k += .002) { p.copy(at).sub(ref).addScaledVector(P, k); hit = 0; for (const c of pal) if (near(w.copy(c).add(p), .0035) && ++hit > 4) break; if (hit > most) { most = hit; mk = k; } if (hit > 4) break; } if (hit <= 4) k = mk; p.copy(at).sub(ref).addScaledVector(P, k + .003);
    const shut = set(), open = set(), pts = four(), touch = (j, r) => { for (let e = j ? .3 : .45; e <= 1; e += .23) { w.lerpVectors(pts[j], pts[j + 1], e).multiplyScalar(size).applyQuaternion(Q).add(p); if (near(w, r * size)) return true; } return false; };
    const close = (i, rate, out, from) => { const a = from ? from.slice() : [-.12, .02, .02], n = i * 3; let free = 0; for (let step = 0; step < 80 && free < 3; step++) { for (let j = free; j < 3; j++) a[j] = Math.min(TOP[j], a[j] + rate[j] * .045); bend(H.J[i], i === 1 ? -(o.fan || 0) * H.s : 0, a, out.slice(n, n + 3), pts); for (let j = 2; j >= free; j--) if (touch(j, RAD[j])) { free = j + 1; break; } } return a; };
    const into = (i, out) => { let B = null; for (const c of [[.15, .5, .25], [.25, .9, .45], [.45, 1.1, .6], [.7, 1.2, .7]]) { const n = i * 3; bend(H.J[i], 0, c, out.slice(n, n + 3), pts); if (!touch(1, .006) && !touch(2, .006)) B = c; } return B; };
    const as = []; for (let i = 1; i < 5; i++) { as[i - 1] = close(i, i === 1 && o.trig ? RATE.flat : RATE.fist, shut, o.into && i > 1 ? into(i, shut) : null); bend(H.J[i], (2.5 - i) * -.05 * H.s, [.12, .22, .14], open.slice(i * 3, i * 3 + 3), pts); }
    // Round the grip of a gun the middle finger often meets the trigger guard first: it follows the ring finger instead of standing out.
    if (o.trig && as[1][0] + as[1][1] < (as[2][0] + as[2][1]) * .8) { as[1] = as[2].slice(); bend(H.J[2], 0, as[1], shut.slice(6, 9), pts); }
    // The first finger of the other hand does not point past a bar that the rest close on.
    if (!o.trig && !o.fist && as[0][0] + as[0][1] < (as[1][0] + as[1][1]) * .6) { as[0] = as[1].map((a) => a * .9); bend(H.J[1], -(o.fan || 0) * H.s, as[0], shut.slice(3, 6), pts); }
    // A thorn or a ribbon in the way of one finger does not leave it standing out from the fist.
    if (o.fist) { const mid = as.map((a) => a[0] + a[1]).sort((x, y) => x - y)[2]; as.forEach((a, n) => { if (a[0] + a[1] < mid * .75) { const b = as.find((q) => q[0] + q[1] === mid); bend(H.J[n + 1], 0, b, shut.slice(n * 3 + 3, n * 3 + 6), pts); } }); }
    const back = Q.clone().invert(), laid = o.lie && lay(H.J[0], H.s, o.lie.clone().applyQuaternion(back).normalize(), (c, r) => near(w.copy(c).multiplyScalar(size).applyQuaternion(Q).add(p), r * size), { at: at.clone().sub(p).applyQuaternion(back).divideScalar(size), n: o.over && v(1, 0, 0).applyQuaternion(back) }, shut.slice(0, 3), pts); if (o.over && !laid) return { laid, p, q: Q.clone() };
    if (laid) thumb(H.J[0], H.s, THUMB.side, [0, 0, 0], open.slice(0, 3), pts);
    else if (o.thumb === 'lay' || o.thumb === 'ahead') {
      // Laid along the side: from fully closed back to open, the first way in which neither of its two outer bones is in anything; then the tip comes down onto the surface.
      const d = THUMB[o.thumb] || AHEAD.map((q) => { t1.fromArray(q).applyQuaternion(Q.clone().invert()); return [t1.x, t1.y * H.s, t1.z]; }), back = v(-1, 0, 0).applyQuaternion(Q.clone().invert()), out = shut.slice(0, 3), t = [1, 1, 1], hits = (r) => touch(1, r) || touch(2, r); thumb(H.J[0], H.s, d, t, out, pts); while (t[0] > 0 && hits(.0088)) { t[0] = Math.max(0, t[0] - .04); t[1] = Math.max(0, t[1] - .04); t[2] = t[1]; thumb(H.J[0], H.s, d, t, out, pts); }
      const e = d.map((q) => q.slice()); for (let n = 0; n < 24 && !hits(.0100); n++) { for (const j of [1, 2]) { if (o.thumb === 'lay') e[j][0] += .05 * j; else { e[j][0] += back.x * .05 * j; e[j][1] += back.y * H.s * .05 * j; e[j][2] += back.z * .05 * j; } } thumb(H.J[0], H.s, e, t, out, pts); } thumb(H.J[0], H.s, d, [0, 0, 0], open.slice(0, 3), pts);
    } else { const t = [0, 0, 0], d = THUMB[o.thumb || 'wrap']; let free = 0; for (let step = 0; step < 34 && free < 3; step++) { for (let j = free; j < 3; j++) t[j] = Math.min(1, t[j] + .03); thumb(H.J[0], H.s, d, t, shut.slice(0, 3), pts); for (let j = 2; j >= free; j--) if (touch(j, .0092)) { free = j + 1; break; } } thumb(H.J[0], H.s, d, [0, 0, 0], open.slice(0, 3), pts); }
    // The index finger laid straight along the frame, its pad on a given spot.
    if (o.rest) { const want = o.rest.clone().sub(p).applyQuaternion(Q.clone().invert()).divideScalar(size), a = [0, 0, 0]; let best = 9, B = null; for (let s = -.7; s <= .71; s += .07) for (let i = -.5; i < 1.2; i += .06) for (let j = 0; j < .9; j += .08) { a[0] = i; a[1] = j; a[2] = j * .5; bend(H.J[1], s, a, open.slice(3, 6), pts); t1.lerpVectors(pts[2], pts[3], .8); const e = t1.distanceTo(want) + .006 * j; if (e < best) { best = e; B = [s, a.slice()]; } } bend(H.J[1], B[0], B[1], shut.slice(3, 6), pts); bend(H.J[1], 1.5 * -.05 * H.s, [.12, .22, .14], open.slice(3, 6), pts); }
    let trig = null, miss = 0;
    if (o.trig) {
      // The pad of the index finger goes to the front of the trigger, past the guard on the driver's right.
      trig = shut.map((q) => q.clone()); const want = o.trig.clone().sub(p).applyQuaternion(Q.clone().invert()).divideScalar(size), out = trig.slice(3, 6), a = [0, 0, 0]; let best = 9, B = null;
      for (let s = -.4; s <= .41; s += .08) for (let i = -.4; i < 1.3; i += .07) for (let j = 0; j < 1.7; j += .08) { a[0] = i; a[1] = j; a[2] = j * .55 + .05; bend(H.J[1], s, a, out, pts); t1.lerpVectors(pts[2], pts[3], .72); let e = t1.distanceTo(want); if (e < best + .004) { e += .0015 * Math.abs(s) + (touch(0, .006) ? .006 : 0); if (e < best) { best = e; B = [s, a.slice()]; } } }
      bend(H.J[1], B[0], B[1], out, pts); miss = best;
    }
    // Round something else (a magazine, the handle of the bolt).
    const hold = set(); for (let i = 1; i < 5; i++) bend(H.J[i], 0, [.62, .95, .55], hold.slice(i * 3, i * 3 + 3), pts); thumb(H.J[0], H.s, THUMB.wrap, [.6, .6, .6], hold.slice(0, 3), pts);
    return { laid, p, q: Q.clone(), shut, open, hold, trig, miss, hit };
  }

  // ---------------------------------------------------------------- both hands on a weapon
  /** The bones of a hand that holds something, as lines in the weapon's space: the other hand closes over them. */
  function limbs(H, F, size) {
    const out = [], q = new Q4(); H.J.forEach((f, i) => { q.set(0, 0, 0, 1); let a = f[0].clone(); for (let j = 0; j < 3; j++) { q.multiply(F.shut[i * 3 + j]); const b = f[j + 1].clone().sub(f[j]).applyQuaternion(q).add(a); out.push([a, b]); a = b; } }); return out.map((l) => l.map((c) => c.clone().multiplyScalar(size).applyQuaternion(F.q).add(F.p)));
  }
  const M4 = new X.Matrix4(), axes = (s, m, a) => { m.normalize(); a.addScaledVector(m, -a.dot(m)).normalize(); const y = a.clone().multiplyScalar(s); return new Q4().setFromRotationMatrix(M4.makeBasis(m, y, m.clone().cross(y))); };
  const turn = (x, y, z, ax, an) => v(x, y, z).applyAxisAngle(ax, an), XX = v(1, 0, 0), YY = v(0, 1, 0);
  const lead = .30;                                                                 // on a haft the hand lies aslant: the wrist nearer to the pommel
  /**
   * Hangs two hands in `root` for `gun` (a model of HANDS). o: {id, size (of the hands), scale (of the gun in root), span: how far apart the hands may be}.
   * tick(dt, arms, elbow, mat): mat is where the gun is in root; elbow(side, out) says where that arm comes from. Then R and L hold {p, q} for the wrists.
   */
  function pair(root, gun, o) {
    const U = gun.userData, H = U.hold, id = U.id, c = G[U.shape || id] || {}, blade = window.HANDDATA.of(id).kind === 'blade', big = gun.scale.x, size = (o.size || 1) / (o.scale || 1) / big, hands = { R: hand('R', o.id, { scale: o.size || 1 }), L: hand('L', o.id, { scale: o.size || 1 }) }, T = {}, out = { hands, R: { p: v(0, 0, 0), q: new Q4() }, L: { p: v(0, 0, 0), q: new Q4() }, tick, fit: T, blade }; root.add(hands.R.g, hands.L.g);
    const post = !o.bare && window.PARTS && PARTS.now !== undefined && PARTS.all(id).grip === 'upright', style = post ? 'post' : c.s || 'under';
    if (!blade) {
      const R = v().fromArray(c.R ? [0, c.R[0] / 100, c.R[1] / 100] : H.R), k = c.k || .35, tr = v(0, c.t[0] / 100, c.t[1] / 100 + .008); if (c.R) H.R = R.toArray();
      // Fingers go forward along the driver's right side and round the front of the grip.
      const a = v(0, Math.cos(k * .62), Math.sin(k * .62)), up = clamp(tr.clone().sub(R).dot(a) / size - .036, -.03, .022); let F = null; const near = () => F = F || field(gun, R);
      const seat = (tw, rr, low, over) => take(hands.R, gun, R, R, axes(-1, v(0, -Math.sin(k * .62), Math.cos(k * .62)).applyAxisAngle(a, tw), a), size, { trig: tr, up: -(c.up == null ? up : c.up) + low, ref: rr, thumb: c.tr, lie: over && v(-.10, -.10 - .25 * k, 1), over, near, into: c.into, seat: c.up != null, rest: c.rest && v().fromArray(c.rest) });
      // The thumb goes over to the other side of the grip: the palm further in, further round or a little lower, until there is a way for it.
      const tw = c.tw || (k > .8 ? -.50 : -.75), rr = c.rr || .070; const n0 = FOUND[U.shape || id] || 0; for (let n = -1; n < SEATS.length; n++) { const [t, d, low] = SEATS[n < 0 ? n0 : n]; if ((T.R = seat(tw + t, rr - d, low, 1)).laid) { if (n >= 0) FOUND[U.shape || id] = n; break; } }
      if (!T.R.laid) T.R = seat(c.tw || (k > .8 ? -.30 : -.50), c.rr || .078, 0);
      if (c.P) H.L[2] = c.P / 100; if (style !== 'cup' && !H.pump && !post && c.L) H.L[2] = Math.max(c.L / 100, Math.min(H.L[2], c.M / 100 || 9, H.R[2] + (o.span || .29) / big));
      const L = v().fromArray(H.L), nl = L.clone(); let QL, e = {};
      if (style === 'post') { const r = c.a || 0, al = v(0, Math.cos(r), Math.sin(r)); e = { lie: v(-.35, .05, .94) }; QL = axes(1, v(0, -Math.sin(r), Math.cos(r)).applyAxisAngle(al, .62), al); }
      else if (style === 'cup') { QL = axes(1, v(-.68, -.22, .70), v(0, .97, .24)); L.set(.004, H.R[1] - .012, H.R[2] + .030); e = { ref: .088, lie: v(.02, .12, .98), more: limbs(hands.R, T.R, size) }; }
      else { QL = axes(1, v(-.87, .30, .38), v(.38, .12, .92)); e = { ref: c.ref || .082, thumb: c.th || 'ahead', fan: .05, lie: v(-.15, .28, .95) }; QL.premultiply(new Q4().setFromAxisAngle(v(0, 0, 1), c.roll == null ? .5 : c.roll)); }
      T.L = take(hands.L, gun, nl, L, QL, size, e);
      // Taking a magazine: the palm from the left, the thumb up.
      const q = axes(1, v(-.42, -.10, .90), v(0, 1, .1)); T.L.grab = { q, p: v().fromArray(H.L).sub(v(.080, 0, .030).multiplyScalar(size).applyQuaternion(q)) };
    } else {
      // Round the haft: made for one turn round it, used for all.
      for (const s of ['R', 'L']) { const S = s === 'L' ? 1 : -1, tw = s === 'L' && H.twin, at = v().fromArray(H[s]), m = v(0, -Math.cos(lead), Math.sin(lead)), Q = axes(S, m, v(0, 0, 1)); T[s] = take(hands[s], tw ? H.twin.off : gun, tw ? v(0, 0, 0) : at, tw ? v(0, 0, 0) : at, Q, size, { ref: .078, fist: true }); T[s].at = tw ? v(0, 0, 0) : at.clone(); T[s].roll = null; }
    }
    const L0 = H.L.slice(), R0 = H.R.slice(), g0 = v(0, 0, 0), g1 = v(0, 0, 0), g2 = v(0, 0, 0), qg = new Q4(), qr = new Q4(), sc = v(1, 1, 1), mix = set(); let trig = 0; const slack = { R: 0, L: 0 }, last = { R: R0.slice(), L: L0.slice() };
    function tick(dt, arms, elbow, mat) {
      mat.decompose(g0, qg, sc); const on = blade ? 0 : arms.hot > 0 ? 1 : 0; trig += (on - trig) * Math.min(1, dt * (on ? 26 : 5));
      for (const s of ['R', 'L']) {
        const F = T[s], W = out[s], cur = s === 'L' ? H.L : H.R, was = s === 'L' ? L0 : R0; g1.copy(F.p); W.q.copy(F.q); let M = mat;
        if (blade) {
          if (s === 'L' && H.twin) { M = M4.multiplyMatrices(mat, H.twin.off.matrix); M.decompose(g2, qg, sc); }
          // The turn round the haft that brings the wrist nearest to its arm.
          elbow(s, g2); g2.applyMatrix4(new X.Matrix4().copy(M).invert()).sub(F.at); const far = Math.hypot(g2.x, g2.y) / (g2.length() || 1), now = -Math.atan2(g2.x, g2.y); if (F.roll == null) F.roll = now; let d = now - F.roll; d = Math.atan2(Math.sin(d), Math.cos(d)); F.roll += d * Math.min(1, (dt || 1) * 16 * clamp(far * 2.2 - .25, 0, 1));
          qr.setFromAxisAngle(AX, F.roll); g1.sub(F.at).applyQuaternion(qr).add(F.at); W.q.premultiply(qr);
        } else { if (F.grab) { const k = ease(Math.hypot(cur[0] - was[0], cur[1] - was[1], H.pump ? 0 : cur[2] - was[2]) / .07); if (k) { g1.lerp(F.grab.p, k); W.q.slerp(F.grab.q, k); } } g1.x += cur[0] - was[0]; g1.y += cur[1] - was[1]; g1.z += cur[2] - was[2]; }
        W.p.copy(g1).applyMatrix4(M); W.q.premultiply(qg); if (blade && s === 'L' && H.twin) mat.decompose(g0, qg, sc);
        // Off its place (a new magazine, the bolt) the hand opens on the way and closes on what it takes.
        const off = blade ? 0 : ease(Math.hypot(cur[0] - was[0], cur[1] - was[1], H.pump ? 0 : cur[2] - was[2]) / .04), fast = blade || !dt ? 0 : Math.hypot(...cur.map((q, i) => q - last[s][i])) / dt, go = arms.open != null ? arms.open : off * ease(fast / .8) * .7; for (let i = 0; i < 3; i++) last[s][i] = cur[i]; slack[s] += (go - slack[s]) * Math.min(1, (dt || 1) * 16);
        const h = hands[s], pull = s === 'R' && F.trig ? ease(trig) * (1 - off) : 0; for (let i = 0; i < 15; i++) { mix[i].copy(F.shut[i]); if (off) mix[i].slerp(F.hold[i], off); if (pull && i > 2 && i < 6) mix[i].slerp(F.trig[i], pull); if (slack[s] > .01) mix[i].slerp(F.open[i], slack[s]); } if (pull && arms.kick > .3) mix[4].multiply(qr.setFromAxisAngle(t1.set(0, -1, 0), .12 * arms.kick)); h.set(mix);
        h.g.position.copy(W.p); h.g.quaternion.copy(W.q);
      }
    }
    return out;
  }
  /** The cuff over the end of a sleeve: `along` is the forearm, from the elbow to the wrist, in its bone's space. */
  let cg = null; const cm = {}; function cuff(id, along, k = 1) {
    const d = DRIVERS.palm(id, 'L').d, key = d.glove.c + '/' + d.glove.c2; if (!cg) { const P = [[.032, -.108], [.0392, -.107], [.0406, -.101], [.0376, -.052], [.0386, -.050], [.0384, -.040], [.0366, -.038], [.0352, -.016], [.0350, .000], [.0332, .006], [.029, .004]].map(([r, y]) => new X.Vector2(r, y)); cg = new X.LatheGeometry(P, 28); const y = cg.attributes.position, c = []; for (let i = 0; i < y.count; i++) c.push(y.getY(i) < -.0385 && y.getY(i) > -.0515 ? 1 : 0); cg.setAttribute('band', new X.Float32BufferAttribute(c, 1)); }
    const m = cm[key] = cm[key] || DRIVERS.shade({ key: 'cuff', m: { side: X.DoubleSide, envMapIntensity: .4 } }, { band: 'float' }, { uB: DRIVERS.u('vec3', DRIVERS.lin(d.glove.c)), uC: DRIVERS.u('vec3', DRIVERS.lin(d.glove.c2)) }, 'float w=sin(vVp.x*3000.)*sin(vVp.y*3000.);diffuseColor.rgb=mix(uB*.8+.006,uC*.22+.006,step(.5,v_band))*(.85+.3*fbm(vVp*40.));rg=.88;bh=w*.00002+fbm(vVp*90.)*.0008;'); const o = new X.Mesh(cg, m); o.position.copy(along); o.quaternion.setFromUnitVectors(YY, t1.copy(along).normalize()); o.scale.set(k, 1, k * 1.0); o.castShadow = o.receiveShadow = true; return o;
  }
  /**
   * Arms that are too short pull the weapon in. A: {R, L: {at (the shoulder), l (how long the arm is)}}, G: what pair() gave. Moves both hands and gives
   * how far the weapon has to come along. A hand that still cannot get there stays on its arm.
   */
  const by = v(0, 0, 0); function near(G, A) {
    by.set(0, 0, 0); for (let n = 0; n < 6; n++) for (const s of ['L', 'R']) { t1.subVectors(A[s].at, G[s].p).sub(by); const d = t1.length(), over = d - A[s].l * .985; if (over > 0) by.addScaledVector(t1, over / d); }
    for (const s of ['L', 'R']) { const p = G[s].p.add(by), d = p.distanceTo(A[s].at), l = A[s].l * .995; if (d > l) p.sub(A[s].at).multiplyScalar(l / d).add(A[s].at); G.hands[s].g.position.copy(p); } return by;
  }
  /** A hand that holds nothing and hangs at a side: the fingers a little bent, more so to the little one. c: how far it closes, 1 is a loose fist. */
  function slack(H, c = 0) { const q = set(), pts = four(); for (let i = 1; i < 5; i++) bend(H.J[i], (2.5 - i) * -.03 * H.s, [.20 + i * .06 + c * .85, .34 + i * .06 + c * 1.0, .22 + c * .55], q.slice(i * 3, i * 3 + 3), pts); thumb(H.J[0], H.s, THUMB[c > .5 ? 'wrap' : 'side'], [.25 + c * .4, .3 + c * .4, .3 + c * .3], q.slice(0, 3), pts); H.set(q); return H; }
  window.GRIP = { near, cuff, hand, slack, pair, G };
})();
