// Old machines left standing about the maps: a giant tank on four pairs of tracks, a rocket carrier and a hover bus. In full paint, but nobody has touched them for years: a track
// thrown, a hatch open, panes gone, dust and rust. Where they stand and where they are solid, riftworld.js says (RELIC there has the same sizes as the shapes here).
// The nose is at +z, the ground at 0. Exposes window.RELICS {grow(T): puts all of a map into it, shape(kind): {body, signs}, skin(), signs()}.
(() => {
  if (!window.RIFTCARRIER || !window.VALLEY) return;
  const X = THREE, PI = Math.PI, TAU = PI * 2, K = VALLEY.kit, { plates, armour } = RIFTCARRIER.kit, M4 = () => new X.Matrix4();
  const IRON = '#2c2c2a', DK = '#171817', STEEL = '#8d9094', RUST = '#3d2a1e';
  /** A handful of parts, each in its own place. */
  const pile = () => { const L = []; return { add(f, m) { const g = f.geo ? f.geo() : f; if (m) g.applyMatrix4(m); L.push(g); return g; }, geo() { const g = X.BufferGeometryUtils.mergeBufferGeometries(L); L.forEach((q) => q.dispose()); return g; } }; };
  const spot = (x, y, z, rx = 0, ry = 0, rz = 0) => M4().makeRotationFromEuler(new X.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
  const box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => new X.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
  /** A plate with its corners and its edge cut off, lying in x and y, thick in z; it looks to +z. */
  const plate = (f, w, h, t, col, m, cut = .08) => { const a = w / 2, b = h / 2, c = Math.min(a, b) * .36, s = new X.Shape([[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]].map(([x, y]) => new X.Vector2(x, y))), g = new X.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: cut / 2, bevelSize: cut / 2, bevelSegments: 1 }); f.put(g.applyMatrix4(m), col); };
  /** A track round its wheels: C, the wheels [z, y] with radius r; links as wide as w. skip(k, n) leaves some out. */
  function belt(f, C, r, w, gap, skip) {
    const P = [], n = C.length; for (let k = 0; k < n; k++) { const a = C[(k + n - 1) % n], b = C[k], c = C[(k + 1) % n], t0 = Math.atan2(b[1] - a[1], b[0] - a[0]), t1 = Math.atan2(c[1] - b[1], c[0] - b[0]), t = Math.atan2(Math.sin(t1 - t0), Math.cos(t1 - t0)), m = Math.max(1, Math.ceil(Math.abs(t) * 5)); for (let i = 0; i <= m; i++) { const e = t0 + t * i / m - PI / 2; P.push([b[0] + Math.cos(e) * r, b[1] + Math.sin(e) * r]); } } P.push(P[0]);
    const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const all = S[S.length - 1], N = Math.round(all / gap), g = all / N; let i = 1;
    for (let k = 0; k < N; k++) { if (skip && skip(k, N)) continue; const at = k * g; while (i < S.length - 1 && S[i] < at) i++; const a = P[i - 1], b = P[i], t = (at - S[i - 1]) / (S[i] - S[i - 1] || 1); link(f, M4().makeRotationX(-Math.atan2(b[1] - a[1], b[0] - a[0])).setPosition(0, a[1] + (b[1] - a[1]) * t, a[0] + (b[0] - a[0]) * t), w, g); }
  }
  const link = (f, m, w, g) => { f.put(new X.BoxGeometry(w, .07, g * .84).applyMatrix4(m), IRON); f.put(new X.BoxGeometry(w * .94, .09, g * .26).translate(0, -.06, 0).applyMatrix4(m), '#3b3835'); };

  // ------------------------------------------------------------------ the giant: four pairs of tracks under sand-coloured armour, two long guns
  const SAND = '#a98e62', SAND2 = '#967b52', SAND3 = '#b79d72', OR = '#b85a1c';
  function giant() {
    const all = pile(), TURN = .2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const f = plates(), off = sx < 0 && sz < 0;      // this one threw its track
      belt(f, [[-1.12, .78], [1.12, .78], [.95, 1.08], [-.95, 1.08]], .7, 1.5, .27, off ? (k, n) => k / n > .28 && k / n < .62 : null);
      for (const z of [-1.12, 0, 1.12]) f.rod(.62, 1.1, 0, .8, z, DK, 'x', .62, 16);
      // the shell: over the top and down the outside, open in front and behind where the track runs
      const A = [[.84, 1.15], [1, 1.5], [.9, 1.86], [.62, 2]], B = [[.98, .5], [1.13, 1.3], [1, 2.12], [.66, 2.36]], cols = [SAND2, SAND, SAND3, SAND];
      f.loft(A, -1.72, B, -.95, cols).loft(B, -.95, B, .95, cols).loft(B, .95, A, 1.72, cols).cap(A, -1.72, SAND2, -1).cap(A, 1.72, SAND2, 1);
      for (const e of [-1, 1]) for (const z of [-1.12, 1.12]) { f.rod(.58, .14, e * 1.07, .8, z, SAND2, 'x', .58, 18).rod(.47, .1, e * 1.17, .8, z, SAND3, 'x', .4, 18).rod(.27, .09, e * 1.25, .8, z, SAND2, 'x', .22, 14).rod(.1, .1, e * 1.31, .8, z, IRON, 'x', .08, 8); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; f.put(box(.05, .09, .09, e * 1.215, .8 + Math.cos(a) * .35, z + Math.sin(a) * .35), IRON); } }
      for (const e of [-1, 1]) { plate(f, .8, .62, .05, SAND3, spot(e * 1.075, 1.62, 0, 0, e * PI / 2, 0)); f.put(box(.06, .1, .5, e * 1.16, 1.15, 0), IRON); }
      plate(f, .9, 1.1, .05, SAND2, spot(0, 2.34, 0, -PI / 2)); f.put(box(.12, .1, .3, -.25, 2.46, .2), IRON); f.put(box(.12, .1, .3, .25, 2.46, .2), IRON); f.put(box(1.15, .1, .5, 0, 2.06, 1.32, .44), SAND2); for (let k = 0; k < 4; k++) f.put(box(.9, .05, .07, 0, 2.17 - k * .055, 1.14 + k * .13, .44), DK);
      if (sz < 0) f.put(box(.06, .26, 1.3, sx * 1.11, 1.28, 0, 0, 0, sx * .02), OR);
      all.add(f, spot(sx * 2.32, off ? -.1 : 0, sz * 2.85, 0, 0, off ? .035 : 0));
      if (off) { const t = plates(); for (let k = 0; k < 11; k++) { const a = -.4 + k * .09; link(t, M4().makeRotationY(a).setPosition(-2.55 - Math.sin(k * .17) * .9, .07, -4.9 - k * .26), 1.5, .27); } all.add(t); }
    }
    { const f = plates(), A = [[1, .85], [1.34, 1.3], [1.3, 2], [1.1, 2.25]], B = [[.8, 1.05], [1.05, 1.4], [1, 1.8], [.84, 1.95]], c = [DK, SAND2, SAND, SAND2];      // the hull between them, axles, engine at the back, a rounded nose
      f.loft(B, -4.3, A, -3.2, c).loft(A, -3.2, A, 3.1, c).loft(A, 3.1, B, 4.1, c).cap(B, -4.3, DK, -1).cap(B, 4.1, SAND2, 1); for (const z of [-2.85, 2.85]) f.rod(.4, 3.6, 0, 1.15, z, IRON, 'x', .4, 12).put(box(3.3, .5, .9, 0, 1.55, z), SAND2);
      for (let k = 0; k < 6; k++) f.put(box(1.5, .06, .12, 0, 2.14 - k * .03, -3.36 - k * .15, .3), DK); for (const e of [-1, 1]) f.rod(.17, .9, e * .72, 2.02, -4.2, RUST, 'z', .17, 12).put(box(.3, .18, .12, e * .62, 1.55, 4.14), DK).put(box(.22, .1, .05, e * .62, 1.55, 4.21), '#6e6a5c'); plate(f, .9, .5, .06, SAND3, spot(0, 1.98, 3.55, -PI / 2 + .3)); f.rod(1.62, .3, 0, 2.2, -.2, DK, 'y', 1.62, 28); all.add(f); }
    { const t = plates(), P = [[.9, .3], [1.25, .6], [1.1, 1.15], [.7, 1.4]], Q = [[1.5, .1], [1.95, .55], [1.72, 1.3], [1.05, 1.66]], R = [[1.35, .12], [1.72, .5], [1.5, 1.2], [.95, 1.52]], V = [[.95, .25], [1.25, .52], [1.1, 1], [.8, 1.18]], c = [SAND2, SAND, SAND3, SAND];      // the turret
      t.loft(P, -3.1, Q, -1.9, c).loft(Q, -1.9, Q, .3, c).loft(Q, .3, R, 1.4, c).loft(R, 1.4, V, 2.7, c).cap(P, -3.1, SAND2, -1).cap(V, 2.7, DK, 1);
      for (const e of [-1, 1]) {
        plate(t, 1.5, .62, .1, SAND3, spot(e * 1.84, .95, -.8, -.28, e * PI / 2)); plate(t, .8, .5, .08, SAND2, spot(e * 1.64, .84, .85, -.26, e * 1.4)); for (let k = 0; k < 3; k++) t.put(box(.05, .09, .36, e * 1.97, .9, -1.3 + k * .5), IRON); t.put(box(.44, .07, 1.5, e * .72, 1.66, -.7, .0), SAND2).put(box(.3, .1, .9, e * .74, 1.72, -.7), SAND3);
        // the guns: a mantlet, a bright slide, a band, a dark muzzle. One has sunk a little.
        const g = plates(); g.put(box(.95, .8, .8, 0, 0, 2.5), SAND2); g.rod(.33, .9, 0, 0, 3.1, SAND, 'z', .3, 18).rod(.235, 3.2, 0, 0, 4.9, STEEL, 'z', .225, 18).rod(.315, .6, 0, 0, 4.6, SAND3, 'z', .315, 18).rod(.25, .12, 0, 0, 6.2, IRON, 'z', .25, 18).rod(.32, 1.1, 0, 0, 6.9, '#242322', 'z', .29, 18).rod(.2, .03, 0, 0, 7.47, '#030303', 'z', .2, 16); for (let k = 0; k < 2; k++) g.rod(.325, .05, 0, 0, 6.6 + k * .3, '#11100f', 'z', .325, 18); all.add(g, spot(0, 2.2, -.2, 0, TURN).multiply(spot(e * .58, .62, 0, e > 0 ? .012 : .05)));
      }
      // the racks at the sides: one still has its tubes, of the other only the broken arm is left
      t.put(box(1, .2, .34, 2.1, 1, -1.5), SAND2).put(box(.5, .16, .28, -2, 1, -1.5, 0, 0, -.25), SAND2).rod(.05, .7, -2.3, .78, -1.5, IRON, 'y', .03, 6); { const q = plates(); q.put(box(.86, .86, 1, 0, 0, 0), SAND).rod(.5, .7, 0, 0, -.72, '#3c4350', 'z', .36, 16); for (const a of [-.21, .21]) for (const b of [-.21, .21]) q.rod(.17, .5, a, b, .62, IRON, 'z', .17, 12).rod(.13, .02, a, b, .88, '#040404', 'z', .13, 12); plate(q, .8, 1, .05, SAND3, spot(.47, 0, 0, 0, PI / 2)); all.add(q, spot(0, 2.2, -.2, 0, TURN).multiply(spot(2.85, 1.1, -1.4, -.12, 0, 0))); }
      t.rod(.5, .16, .55, 1.7, -1.5, SAND2, 'y', .46, 20).rod(.36, .03, .55, 1.79, -1.5, '#050505', 'y', .36, 18).put(new X.CylinderGeometry(.44, .44, .09, 18).rotateX(1.25).translate(.55, 2.1, -2), SAND3); t.rod(.4, .2, -.5, 1.72, -1.2, SAND3, 'y', .32, 16).put(new X.SphereGeometry(.27, 12, 6, 0, TAU, 0, PI / 2).translate(-.5, 1.82, -1.2), '#26352c'); t.rod(.018, 2.6, -.95, 2.7, -2.5, IRON, 'y', .008, 5).put(box(.5, .3, .7, 0, 1.55, -2.5), SAND2); for (let k = 0; k < 4; k++) t.put(box(.9, .05, .08, 0, 1.68, .35 + k * .2, .08), DK); plate(t, 1.1, .8, .06, SAND3, spot(0, 1.42, 1.6, -PI / 2 + .22)); all.add(t, spot(0, 2.2, -.2, 0, TURN)); }
    return { body: all.geo(), signs: [[0, 1.3, .32, [2.32 + 1.2, 1.66, -2.25, 0, PI / 2]], [0, 1.3, .32, [-2.32 - 1.24, 1.56, -2.25, .035, -PI / 2]], [1, .5, .5, [3.52, 1.64, 2.85, 0, PI / 2]], [1, .5, .5, [-3.52, 1.64, 2.85, 0, -PI / 2]]], wide: [8.6, 11.6] };
  }

  // ------------------------------------------------------------------ the rocket carrier: an old green hull, two grey rockets on a raised arm
  const OL = '#59603a', OL2 = '#4b5231', OL3 = '#6a7048', GY = '#9a9fa3', GY2 = '#868b90', RD = '#97281d';
  function rocket() {
    const all = pile(), f = plates(), WH = [-2.55, -1.7, -.85, 0, .85, 1.7, 2.55];
    for (const sx of [-1, 1]) { const t = plates(); belt(t, [[-2.55, .5], [2.55, .5], [3.2, .92], [-3.2, .92]], .42, .52, .2); for (const z of WH) { t.rod(.4, .3, 0, .5, z, DK, 'x', .4, 18).rod(.3, .05, sx * .17, .5, z, OL2, 'x', .28, 16).rod(.12, .12, sx * .22, .5, z, OL3, 'x', .09, 10); } for (const z of [-3.2, 3.2]) { t.rod(.36, .34, 0, .92, z, OL2, 'x', .36, 14); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; t.put(box(.4, .1, .1, 0, .92 + Math.cos(a) * .37, z + Math.sin(a) * .37, a), IRON); } } all.add(t, spot(sx * 1.43, 0, 0)); }
    const A = [[1.1, .48], [1.14, 1.3], [1.74, 1.38], [1.74, 1.56], [1.5, 1.86]], N = [[1.1, .8], [1.14, 1.16], [1.74, 1.24], [1.74, 1.3], [1.62, 1.36]], c = [DK, OL2, OL, OL, OL3]; f.loft(A, -3.5, A, 2.2, c).loft(A, 2.2, N, 3.6, c).cap(A, -3.5, OL2, -1).cap(N, 3.6, OL2, 1).face([-1.1, .48, 2.2], [1.1, .48, 2.2], [1.1, .8, 3.6], [-1.1, .8, 3.6], OL2, [0, 3, 2]);
    f.put(box(2.3, .5, .1, 0, 1, 3.64), OL); for (let k = 0; k < 6; k++) f.rod(.13, .07, -.88 + k * .352, 1, 3.71, OL3, 'z', .11, 12).rod(.07, .02, -.88 + k * .352, 1, 3.75, DK, 'z', .07, 10); for (const e of [-1, 1]) { f.put(box(.68, .05, .6, e * 1.42, 1.24, 3.78, .5), OL).put(box(.68, .05, .5, e * 1.42, 1.36, -3.7, -.5), OL2); f.rod(.15, .2, e * 1.2, 1.64, 3.05, DK, 'z', .17, 12).rod(.12, .02, e * 1.2, 1.64, 3.16, '#77786c', 'z', .12, 12); for (let k = 0; k < 5; k++) plate(f, .84, .34, .04, k % 2 ? OL : OL3, spot(e * 1.755, 1.47, -2.6 + k * 1.02, 0, e * PI / 2), .04); f.put(box(.34, .28, 1.3, e * 1.5, 1.98, -2.5), OL2).put(box(.3, .22, .8, e * 1.52, 1.95, -.9), OL).rod(.06, 2.1, e * 1.58, 1.9, 1.1, '#6d5a3a', 'z', .06, 8); }
    for (let k = 0; k < 7; k++) f.put(box(1.5, .05, .1, 0, 1.9, -3.2 + k * .17), DK); f.rod(.3, .1, -.9, 1.84, 2.1, OL3, 'y', .28, 16).put(box(.6, .05, .5, .8, 1.86, 2.05, .12), OL2);
    // the turntable and what stands on it
    f.rod(1.35, .22, 0, 1.96, -.4, OL2, 'y', 1.3, 28).put(box(2.5, .5, 2.7, 0, 2.3, -.5), OL).put(box(1.5, .4, 1, 0, 2.26, 1.15), OL2); for (const e of [-1, 1]) { plate(f, 1.9, .36, .06, OL3, spot(e * 1.26, 2.3, -.5, 0, e * PI / 2), .05); f.put(box(.2, 1.1, .7, e * .48, 2.9, -1.35), OL2).put(box(.24, .5, .5, e * .9, 2.7, .55), OL).rod(.07, 2, e * .3, 3.15, -.15, STEEL, 'z', .07, 8); } f.rod(.16, 1.3, 0, 3.15, -1.35, IRON, 'x', .16, 12);
    for (const e of [-1, 1]) { f.put(box(.07, .07, 2.5, e * .8, 2.2, 2.5, .07, e * -.24), OL3).put(box(.07, .07, 2.3, e * .34, 2.28, 2.6, .06, e * .1), OL3); } for (let k = 0; k < 4; k++) f.put(box(1.4 - k * .16, .06, .06, 0, 2.28 - k * .05, 1.65 + k * .62), OL3); f.rod(.012, 2.4, 1.45, 3, 1.2, IRON, 'y', .006, 5); all.add(f);
    // the arm, and on both sides a rocket with its four boosters
    const tilt = .84, arm = spot(0, 3.15, -1.35, -tilt), a = plates(); a.put(box(.46, .42, 5, 0, 0, 1.7), OL).put(box(1.5, .34, .5, 0, .1, .2), OL2).put(box(1.9, .3, .55, 0, .1, 3.7), OL).put(box(.36, .34, .6, 0, .32, 3.75), OL2); for (const e of [-1, 1]) { a.rod(.1, .3, e * .14, .6, 3.75, OL3, 'y', .1, 8).put(box(.5, .1, .12, e * .95, .1, 3.7), IRON).put(box(.5, .1, .12, e * .95, .1, .2), IRON); for (let k = 0; k < 4; k++) a.put(box(.03, .3, .4, e * .245, 0, .8 + k * .75), OL2); } all.add(a, arm);
    const m = plates(), lathe = (pts) => new X.LatheGeometry(pts.map(([r, y]) => new X.Vector2(r, y)), 20).rotateX(PI / 2); m.put(lathe([[.2, -1.4], [.3, -1.38], [.42, -1.1], [.43, 2.9], [.47, 2.92], [.47, 3.05], [.4, 3.1]]), GY).put(lathe([[.4, 3.1], [.35, 3.3], [.24, 3.95], [.1, 4.65], [.001, 5]]), GY2).put(new X.CircleGeometry(.2, 14).rotateY(PI).translate(0, 0, -1.39), '#0a0a0a'); for (const z of [-.6, .7, 1.9]) m.rod(.436, .03, 0, 0, z, '#4a4d50', 'z', .436, 20);
    for (let k = 0; k < 4; k++) { const q = k * PI / 2 + PI / 4, R = (g) => g.rotateZ(q), wing = (r0, r1, z0, z1, z2, z3, t) => { const s = new X.Shape([new X.Vector2(r0, z0), new X.Vector2(r1, z1), new X.Vector2(r1, z2), new X.Vector2(r0, z3)]), g = new X.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); return g.translate(0, 0, -t / 2).rotateX(PI / 2); };
      m.put(R(wing(.4, 1, .9, 1.1, 1.65, 2.3, .04)), GY2).put(R(wing(.4, 1.12, -1.35, -1.55, -1, -.45, .04)), GY).put(R(box(.05, .06, .62, 1.02, 0, 1.4)), RD); const b = q + PI / 4, cx = Math.cos(b) * .62, cy = Math.sin(b) * .62; m.rod(.17, 2.5, cx, cy, -.1, k % 2 ? GY : GY2, 'z', .17, 12).rod(.17, .5, cx, cy, 1.4, GY2, 'z', .02, 12).rod(.1, .16, cx, cy, -1.42, IRON, 'z', .14, 10).rod(.175, .05, cx, cy, .9, RD, 'z', .175, 12); }
    const mg = m.geo(); for (const e of [-1, 1]) all.add(mg.clone(), arm.clone().multiply(spot(e * 1.12, .36, e > 0 ? 0 : -.25, 0, 0, e * .05))); mg.dispose();
    return { body: all.geo(), signs: [[2, .5, .5, [1.83, 1.47, -2.6 + 1.02, 0, PI / 2]], [2, .5, .5, [-1.83, 1.47, -2.6 + 1.02, 0, -PI / 2]]], wide: [5.4, 9.6] };
  }

  // ------------------------------------------------------------------ the hover bus: white and slate, a long amber window in front; it lies on its keel now
  const WT = '#b9b8b2', WT2 = '#a3a29c', SL = '#2f383f', SL2 = '#262d33', GL = '#3d2817';
  function bus() {
    const all = pile(), f = plates(), O = (w, y0, y1, k = .55) => [[w * .72, y0], [w, y0 + k], [w, y1 - k * 1.1], [w * .8, y1]], ends = { z: [-7.5, -6.7, -5.6, -4.9, -1.1, -.3, 1.5, 2.3, 6.9, 7.5], s: [O(1.3, 1.9, 3.4, .4), O(1.9, 1.35, 3.85), O(2.15, 1.1, 4), O(2.22, 1.05, 4.12), O(2.22, 1.05, 4.12), O(2.15, 1.05, 4.05), O(2.15, 1, 4.05), O(2.2, .95, 4.15), O(2.2, .95, 4.15), O(2, 1.2, 3.95)] };
    const C = [[WT2, WT, WT], [WT2, WT, WT], [WT, WT, WT], [SL2, SL, SL], [SL2, SL, SL], [WT2, WT, WT], [WT2, WT, WT], [SL2, SL2, SL2], [SL2, SL2, SL2]]; for (let k = 0; k < 9; k++) f.loft(ends.s[k], ends.z[k], ends.s[k + 1], ends.z[k + 1], [C[k][0], C[k][1], C[k][2], k < 3 || k > 6 ? WT : k > 4 ? WT2 : SL]); f.cap(ends.s[0], -7.5, SL2, -1).cap(ends.s[9], 7.5, SL2, 1);
    for (const e of [-1, 1]) {
      const wall = (z, y, w, h, t, col, x = 2.2, cut = .06) => plate(f, w, h, t, col, spot(e * x, y, z, 0, e * PI / 2), cut);
      // the long window in its frame: some panes are gone
      wall(4.6, 2.62, 4.5, 2.05, .1, SL2, 2.19); for (let k = 0; k < 4; k++) { const gone = e > 0 ? k === 2 : k === 0; wall(3.1 + k * 1, 2.66, .92, 1.66, .02, gone ? '#050505' : k % 2 ? GL : '#4a3220', 2.33, .02); if (gone) for (const [a, b, r] of [[-.3, -.62, .3], [.28, -.66, -.2], [.3, .6, .5]]) f.put(box(.02, .34, .26, e * 2.36, 2.66 + b, 3.1 + k + a, r), GL); } f.put(box(.06, .07, 4.2, e * 2.36, 1.94, 4.6), IRON);
      wall(-6.1, 2.75, .9, .9, .07, SL2, 2.02); wall(-6.1, 2.75, .7, .7, .03, GL, 2.1, .03); wall(.6, 2.8, 1, .95, .07, SL2, 2.13); wall(.6, 2.8, .78, .72, .03, e > 0 ? GL : '#060606', 2.21, .03);
      // the door, a step, seams and lights that are out
      wall(-3, 2.5, 1.5, 2.5, .07, SL2, 2.2); wall(-3.02, 2.48, 1.24, 2.2, .05, '#12161a', 2.27); wall(-3, 3.25, .9, .5, .02, GL, 2.33, .02); f.put(box(.5, .08, 1.5, e * 2.34, 1.16, -3), WT2).put(box(.05, .05, 1.2, e * 2.5, 1.04, -3), IRON); wall(-1.65, 2.35, .28, .2, .05, '#14181b', 2.22, .02); for (const z of [-4.5, -1.5]) f.put(box(.03, 2.3, .05, e * 2.235, 2.55, z), DK);
      // the white shoes under the sides, a strut to each, one torn off
      for (const z of [-4.6, -.6]) { if (e < 0 && z > -1) { f.put(box(1.9, .3, .9, e * 3.05, .2, .2, .05, .5, .1), WT2).put(box(1.3, .05, .5, e * 3, .37, .2, .05, .5, .1), SL2); continue; } const q = plates(), s0 = [[.16, .42], [.34, .62], [.3, 1], [.14, 1.1]], s1 = [[.3, .22], [.5, .55], [.44, 1.12], [.24, 1.3]], cw = [WT2, WT, WT2, WT]; q.loft(s0, -1.7, s1, -.9, cw).loft(s1, -.9, s1, .8, cw).loft(s1, .8, s0, 1.6, cw).cap(s0, -1.7, SL2, -1).cap(s0, 1.6, SL2, 1); q.put(box(.05, .05, .7, e * .49, .74, -.2), RD).put(box(.05, .05, .25, e * .49, .62, -.42), RD).put(box(.05, .22, .9, e * .48, .9, .7), SL2); all.add(q, spot(e * 1.9, 0, z)); f.rod(.09, 1, e * 1.62, 1.12, z - .55, STEEL, 'y', .09, 10).rod(.09, 1, e * 1.62, 1.12, z + .45, STEEL, 'y', .09, 10); }
      f.put(box(.12, .1, 1.6, e * .9, 4.16, 4.8), WT2);
    }
    for (const z of [-5.25, -.7]) f.put(box(4.3, .05, .05, 0, 4.14, z), DK); plate(f, 2.6, 1.1, .08, SL2, spot(0, 2.5, 7.43, 0, 0)); plate(f, 2.3, .8, .03, GL, spot(0, 2.55, 7.53, 0, 0), .03);
    // the keel it came down on: a bow that sweeps up in front, and earth it pushed along
    for (let k = 0; k < 9; k++) { const t = k / 9, z = 1.6 + t * 5.2; f.put(box(1.5 - t * .5, .34 - t * .1, .74, 0, .34 + t * t * .75, z, -t * .3), k % 2 ? SL2 : SL); } f.put(box(1.9, .7, 8.4, 0, .62, -2.3), SL2).put(box(1.5, .3, 5.2, 0, 1, 4), DK); for (let k = 0; k < 5; k++) f.put(box(1.7, .05, .2, 0, .24, -5.9 + k * 1.6), IRON);
    f.rod(.34, 1.5, 0, 4.45, -5.2, SL, 'z', .34, 16).rod(.46, .5, 0, 4.48, -6.1, WT, 'z', .46, 18).rod(.3, .03, 0, 4.48, -6.37, '#37474c', 'z', .3, 16).put(box(.3, .3, .9, 0, 4.12, -5.2), SL2).rod(.015, 1.6, .9, 4.9, -4.2, IRON, 'y', .008, 5); plate(f, 1.3, 1.5, .07, SL2, spot(0, 4.12, -2.6, -PI / 2)); for (let k = 0; k < 5; k++) f.put(box(1, .05, .1, 0, 4.24, -3.05 + k * .22), DK); plate(f, 1.2, .9, .05, WT2, spot(.1, 4.11, .6, -PI / 2, .1));
    all.add(f); return { body: all.geo().translate(0, -.5, 0), signs: [[3, .9, .9, [2.335, 1.8, -3.02, 0, PI / 2]], [3, .9, .9, [-2.335, 1.8, -3.02, 0, -PI / 2]], [4, 1.5, .37, [2.38, 1.16, 4.5, 0, PI / 2]], [4, 1.5, .37, [-2.38, 1.16, 4.5, 0, -PI / 2]]], wide: [7, 17.6] };
  }

  // ------------------------------------------------------------------ paint
  /** What is painted on them: 0 a name in white on the orange stripe, 1 a falcon's head, 2 a number in a ring, 3 the number of the bus, 4 its line. */
  const CELLS = [[0, 0, 512, 128], [0, 128, 256, 256], [256, 128, 256, 256], [512, 0, 256, 256], [512, 256, 512, 128]];
  const art = () => K.pic(1024, 384, (g) => {
    const F = (s, w) => `${w} ${s}px Barlow Condensed,Inter,system-ui,sans-serif`; g.clearRect(0, 0, 1024, 384); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#b85a1c'; g.fillRect(6, 20, 500, 88); g.fillStyle = '#e4ddcc'; g.font = F(84, 800); g.fillText('COLOSSUS', 196, 68); g.fillText('04', 440, 68); g.fillStyle = '#2b241a'; g.fillRect(372, 20, 10, 88);
    g.save(); g.translate(128, 256); g.fillStyle = '#2b251b'; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.fill(); g.fillStyle = '#d8ceb6'; g.beginPath(); g.moveTo(-70, 62); g.lineTo(-58, -20); g.lineTo(-10, -66); g.lineTo(48, -48); g.lineTo(84, -2); g.lineTo(40, -8); g.lineTo(20, 24); g.lineTo(34, 62); g.fill(); g.fillStyle = '#2b251b'; g.beginPath(); g.arc(10, -28, 9, 0, 7); g.fill(); g.fillRect(-60, 14, 70, 7); g.restore();
    g.strokeStyle = '#d5d2c2'; g.lineWidth = 12; g.beginPath(); g.arc(384, 256, 104, 0, 7); g.stroke(); g.fillStyle = '#d5d2c2'; g.font = F(150, 800); g.fillText('31', 384, 264); g.font = F(64, 700); g.fillText('UNIT', 640, 62); g.font = F(128, 800); g.fillText('208', 640, 158); g.fillStyle = '#d5d2c2cc'; g.font = F(58, 600); g.fillText('SKYWAY  ·  EAST LINE', 768, 304); g.fillRect(524, 346, 488, 5);
    g.globalCompositeOperation = 'destination-out'; let s = 9; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(0,0,0,${R() * .7})`; g.fillRect(R() * 1024, R() * 384, 1 + R() * 12, 1 + R() * 4); }
  });
  let done = {}, skin0 = null, sign0 = null, dark0 = null; const MADE = { giant, rocket, bus };
  /** All of one kind are the same shape, so there is one of each. */
  function shape(t) {
    if (done[t]) return done[t]; const q = MADE[t](), L = q.signs.map(([i, w, h, [x, y, z, rx, ry]]) => { const g = new X.PlaneGeometry(w, h), [a, b, c, d] = CELLS[i], u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, (a + u.getX(k) * c) / 1024, 1 - (b + (1 - u.getY(k)) * d) / 384); return g.applyMatrix4(spot(x, y, z, rx, ry)); }); q.signs = X.BufferGeometryUtils.mergeBufferGeometries(L); q.floor = new X.PlaneGeometry(...q.wide).rotateX(-PI / 2).translate(0, .09, 0); q.body.computeBoundingSphere(); return done[t] = q;
  }
  /** Worn paint: bleached on top, dust low down and on everything flat, rust in the seams and running down from them. */
  const old = (m) => { m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;vM=normal;');
    sh.fragmentShader = 'varying vec3 vL,vM;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float pane=step(vColor.b*4.2,vColor.r)*step(vColor.r,.1);      /* amber glass: no seams and no rust, a film of dirt */
      vec2 qa=abs(vM.y)>.7?vL.xz:vec2(abs(vM.x)>.7?vL.z:vL.x,vL.y);float n1=texture2D(map,qa*.043+.3).r,n2=texture2D(map,vec2(qa.x*.29,qa.y*.05)+.7).r,n3=texture2D(map,qa*.017).r;
      float low=smoothstep(1.7,.0,vL.y),up1=max(0.,vM.y),dust=clamp(low*(.45+.8*n1)+up1*(.26+.55*n3*n1),0.,.8);float rust=smoothstep(.66,.44,n2*.62+n1*.38)*(.35+.65*smoothstep(4.5,.8,vL.y));
      rust*=1.-pane;if(pane>.5)diffuseColor.rgb=vColor*(.34+.75*n1);diffuseColor.rgb*=.52+.62*n3;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.036,.018)*(.6+.9*n1),rust*.66);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.125,.085),dust*.72);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.16,pane),.97,clamp(dust+rust,0.,1.));').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-clamp(dust+rust,0.,1.);'); }; return m; };
  const skin = () => skin0 || (skin0 = old(new X.MeshStandardMaterial({ map: armour(), vertexColors: true, roughness: .74, metalness: .2 }))), signs = () => sign0 || (sign0 = new X.MeshStandardMaterial({ map: art(), transparent: true, roughness: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const shade = () => dark0 || (dark0 = new X.MeshBasicMaterial({ color: 0x0a0907, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, alphaMap: K.pic(64, 128, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.filter = 'blur(8px)'; c.fillStyle = '#dcdcdc'; c.fillRect(13, 15, w - 26, h - 30); }) }));
  let hazed = false;
  /** T: {w the world, G where it goes, hazy, near(mesh, x, z, far): drawn only from nearer than that}. */
  function grow(T) {
    if (!T.w.relics || !T.w.relics.length) return; if (!hazed) { hazed = true; T.hazy(skin(), 'relic'); T.hazy(signs(), 'relic-sign'); T.hazy(shade(), 'relic-shade'); }
    for (const r of T.w.relics) { const q = shape(r.t), M = M4().makeRotationFromEuler(new X.Euler(r.dip, r.ry, r.lean, 'YXZ')).setPosition(r.x, r.y - .05, r.z); for (const [g, m, far, o] of [[q.body, skin(), 760, 0], [q.signs, signs(), 170, 3], [q.floor, shade(), 260, 2]]) { const k = new X.Mesh(g, m); k.matrixAutoUpdate = false; k.matrix.copy(M); k.renderOrder = o; k.receiveShadow = !o; T.G.add(k); T.near(k, r.x, r.z, far); } }
  }
  window.RELICS = { grow, shape, skin, signs };
})();
