// How the sports cars stand: on tall, thick all-terrain tyres, a hand's breadth higher than a road car, with springs and arms to be seen in
// the arches, guards under the nose, steel steps along the sills and lamps for the night. Each car has a kit of its own (KIT), so that one can
// tell them apart by their outline. The armoured cars (warcars.js) have bodies of their own and are left alone.
// Loaded before cars.js, which asks for it while it builds. Exposes window.STANCE {KIT, fit(SPEC), wheel(q, front, kind...), dress(c), concept(...)}.
(() => {
  const X = THREE, V3 = X.Vector3, PI = Math.PI, both = [-1, 1];
  // R: how tall a tyre is (half of it), W: how wide in front and at the back, lift: how much higher the body sits, arch: the opening round the wheel.
  const R = .47, W = [.315, .355], LIFT = .16, ARCH = .512;
  // nose: the guard below the bumper (plate: folded steel, hoop: bent tube, rally: a low bar with lamps on it), roof: what sits above the windscreen,
  // body: the arches are painted like the car (else black), flaps: mud flaps behind the wheels.
  const KIT = {
    b8v: { nose: 'plate', roof: 'bar' }, b8k: { nose: 'hoop', spots: 2, flaps: 1 }, b8z: { nose: 'plate', line: 1 }, veyronis: { nose: 'hoop', roof: 'pods', body: 1 },
    auron: { nose: 'rally', spots: 4, flaps: 1, body: 1 }, fiend: { nose: 'hoop', spots: 2, body: 1 }, vanta: { nose: 'plate', body: 1 }, razor: { nose: 'plate', roof: 'pods', body: 1 },
    mantis: { nose: 'hoop', roof: 'bar' }, brute: { nose: 'hoop', winch: 1, flaps: 1 }, kestrel: { nose: 'rally', spots: 2, roof: 'bar', flaps: 1 },
  };
  /** Gives the sports cars their new measures. Done once, before anything is built. */
  function fit(SPEC) { for (const id in KIT) { const q = SPEC[id]; if (!q || q.war) continue; Object.assign(q, { kit: KIT[id], R, lift: LIFT, up: LIFT, archR: ARCH, tyreW: W, flare: true, xf: (q.xf || .85) + .04, xr: (q.xr || .875) + .04 }); } }

  let MT = null, MF = null;
  const M = () => far ? MF || (MF = Object.assign({}, M1(), { steel: M1().guard, glass: M1().guard, spring: M1().guard, side: M1().rubber })) : M1();      // a rival's car makes do with fewer things to draw
  const M1 = () => { if (MT) return MT; const s = CARLAB_STD; MT = {
    rubber: s({ color: 0x0c0c0c, roughness: .93, metalness: 0 }), side: s({ color: 0x0a0a0a, roughness: .8, metalness: 0, map: null }), guard: s({ color: 0x0d0e10, roughness: .72, metalness: .45 }), steel: s({ color: 0x3a3d41, roughness: .5, metalness: .85 }),
    spring: s({ color: 0x4a0d0a, roughness: .45, metalness: .4 }), flap: s({ color: 0x070707, roughness: .95, side: X.DoubleSide }), glass: s({ color: 0x12161b, roughness: .1, metalness: .3 }), lamp: s({ color: 0x2c3036, emissive: 0xeaf3ff, emissiveIntensity: .55, roughness: .2 }),
  }; return MT; };
  let CARLAB_STD = (o) => new X.MeshStandardMaterial(o);

  // ------------------------------------------------------------------ tyres
  const tyreGeo = new Map(); let far = false;      // far: a rival's car, which is never looked at from so near
  /** An all-terrain tyre, `w` wide and lying along x: carcass, tread blocks in two staggered rows, and shoulder blocks that reach down the side. */
  function tyre(w, rim) {
    const key = w + ':' + rim + ':' + far; if (tyreGeo.has(key)) return tyreGeo.get(key); const h = w / 2, pos = [], V = (x, r, a) => [x, Math.cos(a) * r, Math.sin(a) * r];
    const tri = (a, b, c) => pos.push(...a, ...b, ...c), quad = (a, b, c, d, out) => { const u = new V3().subVectors(new V3(...b), new V3(...a)), v = new V3().subVectors(new V3(...c), new V3(...a)); if (u.cross(v).dot(out) < 0) [b, d] = [d, b]; tri(a, b, c); tri(a, c, d); };
    /** A block: its outline as [x, radius] along the surface, `deep` metres thick, from angle a0 to a1, slanted by `sl`. */
    const block = (L, a0, a1, deep, sl = 0) => { const c = new V3(), n = L.length, at = (i, a, d) => { const [x, r, nx, nr] = L[i], k = a + sl * (i / (n - 1) - .5); return V(x - nx * d, r - nr * d, k); }, t = .012;
      for (let i = 0; i + 1 < n; i++) { const A = at(i, a0 + t, 0), B = at(i + 1, a0 + t, 0), C = at(i + 1, a1 - t, 0), D = at(i, a1 - t, 0), m = (a0 + a1) / 2, nx = (L[i][2] + L[i + 1][2]) / 2, nr = (L[i][3] + L[i + 1][3]) / 2; quad(A, B, C, D, c.set(nx, nr * Math.cos(m), nr * Math.sin(m)).clone()); for (const [a, b, e] of [[a0 + t, a0, -1], [a1 - t, a1, 1]]) quad(at(i, a, 0), at(i + 1, a, 0), at(i + 1, b, deep), at(i, b, deep), new V3(0, -Math.sin(m) * e, Math.cos(m) * e)); }
      if (!far) for (const [i, e] of [[0, -1], [n - 1, 1]]) { const l = L[i], o = L[i ? n - 2 : 1], m = (a0 + a1) / 2, dx = l[0] - o[0], dr = l[1] - o[1]; quad(at(i, a0 + t, 0), at(i, a1 - t, 0), at(i, a1, deep), at(i, a0, deep), new V3(dx, dr * Math.cos(m), dr * Math.sin(m))); } };
    const N = far ? 18 : 26, st = 2 * PI / N; for (let i = 0; i < N; i++) for (const s of both) { const a = i * st + (s > 0 ? st / 2 : 0), long = i % 2;
      block([[s * .012, R, 0, 1], [s * h * .30, R, 0, 1]], a + .02, a + st * .80, .017, s * .09); block([[s * h * .36, R, 0, 1], [s * h * .62, R * .998, 0, 1]], a + st * .30, a + st * 1.12, .017, s * -.07);
      block([[s * h * .68, R * .996, 0, 1], [s * h * .93, R * .982, s * .35, .94], [s * h * 1.03, R * .925, s * .95, .3], [s * h * 1.04, R * (long ? .845 : .885), s, 0]], a, a + st * .74, .018, 0); }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const P = [[-h * .74, rim], [-h * .93, rim + .012], [-h * 1.01, rim + (R - rim) * .42], [-h * 1.0, R * .87], [-h * .9, R * .945], [-h * .6, R * .966], [h * .6, R * .966], [h * .9, R * .945], [h * 1.0, R * .87], [h * 1.01, rim + (R - rim) * .42], [h * .93, rim + .012], [h * .74, rim]];
    const c = new X.LatheGeometry(P.map(([x, r]) => new X.Vector2(r, x)), far ? 26 : 40).rotateZ(-PI / 2); { const n = c.attributes.normal, p = c.attributes.position; let sum = 0; for (let i = 0; i < p.count; i++) sum += n.getY(i) * p.getY(i) + n.getZ(i) * p.getZ(i); if (sum < 0) { for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; const I = c.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } } }
    const r = { tread: g, body: c }; tyreGeo.set(key, r); return r;
  }
  /** The writing on the side of a tyre: a ring seen from the side, letters raised in pale rubber. */
  let ringMap = null;
  function letters(w, rim) {
    if (!ringMap) { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), n = 1024, k = n / 2 / R; g.translate(n / 2, n / 2); g.textAlign = 'center'; g.textBaseline = 'middle';
      const mid = (rim + R * .845) / 2; for (const a0 of [0, PI]) [...'RIFT3'].forEach((ch, i) => { g.save(); g.rotate(a0 + (i - 2) * .155); g.font = '900 italic 58px Inter,system-ui,sans-serif'; g.fillStyle = '#85827a'; g.fillText(ch, 0, -mid * k); g.restore(); }); for (const a0 of [PI / 2, -PI / 2]) [...'ALL TERRAIN'].forEach((ch, i) => { g.save(); g.rotate(a0 + (i - 5) * .072); g.font = '700 36px Inter,system-ui,sans-serif'; g.fillStyle = '#3a3936'; g.fillText(ch, 0, -mid * k); g.restore(); });
      g.strokeStyle = '#1f1f1e'; g.lineWidth = 3; for (const r of [rim + .024, R * .825]) { g.beginPath(); g.arc(0, 0, r * k, 0, 7); g.stroke(); } const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; t.anisotropy = 4; ringMap = CARLAB_STD({ map: t, transparent: true, depthWrite: false, roughness: .85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); }
    const g = new X.RingGeometry(rim + .014, R * .84, far ? 26 : 40, far ? 1 : 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)), t = (r - rim) / (R - rim); u.setXY(i, .5 + p.getX(i) / R / 2, .5 + p.getY(i) / R / 2); p.setZ(i, w / 2 * (1.012 - .32 * Math.pow(Math.abs(t - .42) / .6, 3)) + .002); } g.rotateY(PI / 2); g.computeVertexNormals(); return new X.Mesh(g, ringMap);
  }
  /** Puts our tyre on a wheel in place of the scanned one. p: the wheel, sx: its side, front: which axle, rim: how far out the metal reaches. */
  function shoe(p, sx, front, rim = .318, w = W[front ? 0 : 1]) { const m = M(), t = tyre(w, rim), a = new X.Mesh(t.tread, m.rubber), b = new X.Mesh(t.body, m.rubber), l = letters(w, rim); a.castShadow = b.castShadow = true; for (const o of [a, b, l]) o.userData.shoe = true; if (sx < 0) l.rotation.y = PI; p.add(a, b, l); p.userData.r = R; }

  // ------------------------------------------------------------------ what is bolted to a car
  const box = (w, h, d) => new X.BoxGeometry(w, h, d), up = new V3(0, 1, 0);
  function parts(c) {
    const m = M(), me = { into: null }, add = (g, k, x, y, z, p) => c.add(g, k, x, y, z, p || me.into || c.root), rod = (a, b, r, k, n = 8) => { const p = new V3(...a), t = new V3(...b), d = t.clone().sub(p), l = d.length(), o = add(new X.CylinderGeometry(r, r, l, n), k, (p.x + t.x) / 2, (p.y + t.y) / 2, (p.z + t.z) / 2); o.quaternion.setFromUnitVectors(up, d.multiplyScalar(1 / l)); return o; };
    const tube = (pts, r, k, n = 7) => add(new X.TubeGeometry(new X.CatmullRomCurve3(pts.map((p) => new V3(...p)), false, 'catmullrom', .25), pts.length * (far ? 3 : 5), r, far ? 5 : n), k);
    const ball = (p, r, k) => add(new X.SphereGeometry(r, 8, 6), k, ...p);
    /** A folded sheet: rows of points [x, y, z] from left to right. */
    const sheet = (rows, k) => { const pos = [], idx = [], n = rows[0].length; rows.forEach((w, j) => w.forEach((p, i) => { pos.push(...p); if (j + 1 < rows.length && i + 1 < n) { const o = j * n + i; idx.push(o, o + n, o + 1, o + 1, o + n, o + n + 1); } })); const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); return add(f, k); };
    /** A round lamp in a deep bowl, with a guard across it. */
    const spot = (x, y, z, r, roof) => { const L = [add(new X.CylinderGeometry(r, r * .78, .07, 18).rotateX(PI / 2), m.guard, x, y, z), add(new X.TorusGeometry(r * .97, r * .09, 6, 20), m.steel, x, y, z + .036), add(new X.CircleGeometry(r * .9, 18), m.glass, x, y, z + .0365), add(new X.CircleGeometry(r * .42, 14), m.lamp, x, y, z + .038), add(box(r * 1.8, r * .09, .008), m.guard, x, y, z + .046), add(box(r * .09, r * 1.8, .008), m.guard, x, y, z + .046)]; if (roof) for (const o of L) o.userData.roof = true; };
    return Object.assign(me, { m, rod, tube, ball, sheet, spot, bolt: (x, y, z, ax = 'z') => { const g = new X.CylinderGeometry(.011, .011, .014, 6); if (ax === 'z') g.rotateX(PI / 2); if (ax === 'x') g.rotateZ(PI / 2); add(g, m.steel, x, y, z); } });
  }
  // ------------------------------------------------------------------ what moves with a wheel
  // Way is -1 where the wheel is behind that line. A group named 'flex' holds parts drawn in the place they have on the car at rest. kind 'arm': it swings about a line across the car at [y, z];
  // 'link': about a line along the car at [x, y]; 'coil': it is squeezed towards its upper end [y], `len` long; 'axle': both wheels of a pair carry it.
  const flexed = new WeakMap();
  function flexer(root, d) { const g = new X.Group(); g.name = 'flex'; g.userData = { flex: d }; root.add(g); return g; }
  /** The wheel at side sx (front or not) stands `e` metres higher in its arch than at rest. */
  function flex(root, sx, front, e) {
    let L = flexed.get(root); if (!L) { L = root.children.filter((o) => o.name === 'flex'); for (const g of L) { g.userData.y0 = g.position.y; g.userData.e = [0, 0]; } flexed.set(root, L); }
    for (const g of L) { const d = g.userData.flex, y0 = g.userData.y0; if (d.front !== front || d.sx && d.sx !== sx) continue;
      if (d.kind === 'arm') { const a = -(d.way || 1) * Math.asin(Math.max(-.6, Math.min(.6, e / d.len))), c = Math.cos(a), s = Math.sin(a); g.rotation.x = a; g.position.y = y0 + d.y - (d.y * c - d.z * s); g.position.z = d.z - (d.y * s + d.z * c); }
      else if (d.kind === 'link') { const a = sx * Math.asin(Math.max(-.6, Math.min(.6, e / d.len))), c = Math.cos(a), s = Math.sin(a); g.rotation.z = a; g.position.x = d.x - (d.x * c - d.y * s); g.position.y = y0 + d.y - (d.x * s + d.y * c); }
      else if (d.kind === 'coil') { const k = Math.max(.45, Math.min(1.5, 1 - e / d.len)); g.scale.y = k; g.position.y = y0 + d.y * (1 - k); }
      else { const q = g.userData.e; q[sx > 0 ? 0 : 1] = e; const a = Math.atan2(q[0] - q[1], 2 * d.x), c = Math.cos(a), s = Math.sin(a); g.rotation.z = a; g.position.x = d.y * s; g.position.y = y0 + (q[0] + q[1]) / 2 + d.y * (1 - c); } }
  }
  /** Where only the body leans and the wheels stay on the road: how far each wheel is from its place in it. */
  function lean(root, ws, pitch, roll) { for (const w of ws) flex(root, Math.sign(w.position.x), w.position.z > 0, Math.max(-.14, Math.min(.14, Math.sin(pitch) * w.position.z - Math.sin(roll) * w.position.x))); }

  /** Springs, arms and hubs at all four corners. y: the height of the axles, x: how far out the wheels stand. */
  function corners(P, wheels, y, top) {
    for (const [wz, xo] of wheels) for (const s of both) { const xi = xo - .22, a = Math.sign(wz), root = P.c.root, front = wz > 0;
      if (!far) P.into = flexer(root, { kind: 'link', sx: s, front, x: s * .38, y, len: xo - .38 });
      for (const e of [-.19, .17]) { P.rod([s * .34, y - .12, wz + e], [s * xi, y - .10, wz], .021, P.m.steel); P.rod([s * .46, y + .12, wz + e * .8], [s * xi, y + .11, wz], .015, P.m.guard, 6); } P.rod([s * xi, y - .12, wz], [s * xi, y + .13, wz], .034, P.m.steel); P.rod([s * .2, y, wz], [s * xi, y, wz], .024, P.m.guard);
      if (!far) P.into = flexer(root, { kind: 'coil', sx: s, front, y: top, len: top - y + .09 }); const z = wz - a * .10, lo = [s * (xi - .05), y - .09, z], hi = [s * (xi - .15), top, z]; P.rod(lo, hi, .022, P.m.steel); const pts = []; for (let k = 0; k <= 48; k++) { const t = k / 48, q = t * 6 * 2 * PI, f = .2 + .72 * t; pts.push([lo[0] + (hi[0] - lo[0]) * f + Math.cos(q) * .047, lo[1] + (hi[1] - lo[1]) * f, z + Math.sin(q) * .047]); } P.c.add(new X.TubeGeometry(new X.CatmullRomCurve3(pts.map((p) => new V3(...p))), far ? 30 : 72, .0095, far ? 3 : 5), P.m.spring, 0, 0, 0, P.into || root); P.into = null; }
  }
  /** Everything a kit says, laid on a body that is still drawn low. c: what cars.js hands to a car's own dressing. */
  function dress(c) {
    const { q, top, side, face, add } = c, k = q.kit, P = Object.assign(parts(c), { c }), m = P.m, yc = c.HY, low = .12; corners(P, [[q.wf, q.xf], [q.wr, q.xr]], yc, yc + .34);
    const nose = (x, y) => face(1, x, y).z, tail = (x, y) => face(-1, x, y).z, wide = .80;
    // Under the nose: a skid plate that runs back and down, and the guard in front of it.
    const X0 = [-.78, -.5, -.2, .2, .5, .78], lip = X0.map((x) => nose(Math.min(.74, Math.abs(x)), .2)), zf = (x) => nose(Math.min(.76, Math.abs(x)), .24);
    P.sheet([X0.map((x, i) => [x, .225, lip[i] + .035]), X0.map((x, i) => [x * .97, .115, lip[i] + .005]), X0.map((x) => [x * .82, .055, q.wf + .30]), X0.map((x) => [x * .74, .06, q.wf - .15])], m.skid || (m.skid = CARLAB_STD({ color: 0x141517, roughness: .68, metalness: .6, side: X.DoubleSide })));
    for (const x of [-.34, 0, .34]) add(box(.035, .012, .5), m.guard, x, .082, q.wf + .43).rotation.x = .11;
    if (k.nose === 'plate') { // one folded bar from wheel to wheel, its ends turned up
      const xs = [-.97, -.80, -.56, -.2, .2, .56, .80, .97], z = xs.map((x) => zf(x) + (Math.abs(x) > .9 ? -.16 : .055)), h = xs.map((x) => Math.abs(x) > .75 ? .145 : .10), y0 = xs.map((x) => .165 + (Math.abs(x) > .75 ? .035 : 0)); P.sheet([xs.map((x, i) => [x, y0[i] + h[i], z[i] - .07]), xs.map((x, i) => [x, y0[i] + h[i] * .82, z[i] + .01]), xs.map((x, i) => [x, y0[i] + h[i] * .2, z[i] + .016]), xs.map((x, i) => [x, y0[i] - .01, z[i] - .06])], m.plate || (m.plate = CARLAB_STD({ color: 0x101113, roughness: .66, metalness: .5, side: X.DoubleSide })));
      for (const s of both) for (const x of [.28, .48, .70]) P.bolt(s * x, .225, zf(x) + .074);
    } else { // bent tube: a low bar and, for a hoop, a second one that guards the grille
      const r = k.nose === 'hoop' ? .030 : .026, L = (y, w, d) => [[-w, y + .03, zf(w) - .10], [-w * .84, y, zf(w * .84) + d], [-w * .4, y, zf(w * .4) + d], [0, y, zf(0) + d], [w * .4, y, zf(w * .4) + d], [w * .84, y, zf(w * .84) + d], [w, y + .03, zf(w) - .10]]; P.tube(L(.185, .90, .075), r, m.guard);
      if (k.nose === 'hoop') { const y1 = .40, d = Math.max(.07, nose(.3, y1) - zf(.3) + .06), zt = zf(.3) + d; P.tube([[-.52, .185, zf(.52) + .07], [-.49, .33, zt - .01], [-.42, y1, zt], [0, y1 + .012, Math.max(zt, nose(0, y1) + .05)], [.42, y1, zt], [.49, .33, zt - .01], [.52, .185, zf(.52) + .07]], r * .92, m.guard); for (const s of both) P.rod([s * .2, .185, zf(.2) + .075], [s * .2, y1 + .005, zt + .004], r * .7, m.guard); }
    }
    for (const s of both) { const z = zf(.58) + .09, o = add(new X.TorusGeometry(.029, .0105, 6, 16).rotateY(PI / 2), m.spring, s * .60, .165, z - .012); o.rotation.y = s * .2; add(box(.03, .05, .06), m.steel, s * .60, .175, z - .05); }      // hooks to pull it out with
    if (k.winch) { const z = zf(0) + .10; add(new X.CylinderGeometry(.04, .04, .3, 14).rotateZ(PI / 2), m.steel, 0, .25, z - .02); add(box(.34, .11, .02), m.guard, 0, .245, z + .03); for (const s of both) add(box(.05, .12, .09), m.guard, s * .18, .245, z - .01); }
    if (k.spots) { const g = k.nose === 'rally', n = k.spots, y = g ? .30 : .30, r = n > 2 ? .068 : .078, xs = n > 2 ? [-.42, -.15, .15, .42] : g ? [-.34, .34] : [-.36, .36]; for (const x of xs) { const z = Math.max(nose(x, y), nose(x, y - .07), nose(x, y + .07)) + .07; P.spot(x, y, z, r); P.rod([x, .19, z - .02], [x, y - r * .7, z - .02], .012, m.steel, 6); } }
    if (k.line) { const xs = [-.6, -.3, 0, .3, .6]; P.tube(xs.map((x) => [x, .275, zf(x) + .05]), .007, c.W, 5); }
    // Sills: a square steel step on brackets. Behind the front wheels rubber flaps; the back tyres stay in sight, for that is where one looks at the car from.
    const za = q.wf - ARCH - .05, zb = q.wr + ARCH + .05; for (const s of both) { const x = s * (Math.abs(side(s, 0, .25).x) + .015); add(box(.10, .055, za - zb - .04), m.guard, x, low + .01, (za + zb) / 2); add(box(.072, .008, za - zb - .22), m.steel, x + s * .004, low + .042, (za + zb) / 2); P.rod([x, low + .01, za - .02], [x - s * .12, low + .03, za + .07], .022, m.guard); P.rod([x, low + .01, zb + .02], [x - s * .12, low + .03, zb - .07], .022, m.guard); for (const e of [.25, .75]) add(box(.16, .03, .05), m.steel, x - s * .08, low + .01, za + (zb - za) * e);
      if (k.flaps) for (const [wz, xo] of [[q.wf, q.xf]]) { const f = add(box(.26, .24, .010), m.flap, s * (xo + .01), .105, wz - ARCH - .012); f.rotation.x = .12; } }
    // The tail: a plate under it, a hook, and a bar that keeps others off.
    const zt = (x) => tail(x, .42), ye = q.yb[q.yb.length - 1][1]; P.sheet([X0.map((x) => [x * .95, ye + .03, tail(Math.min(.7, Math.abs(x)), ye + .07) - .01]), X0.map((x) => [x * .9, ye - .07, q.zR + .18]), X0.map((x) => [x * .8, .07, q.wr - .30])], m.skid); P.tube([[-.80, ye + .03, zt(.8) + .05], [-.66, ye, zt(.66) - .045], [0, ye, zt(0) - .055], [.66, ye, zt(.66) - .045], [.80, ye + .03, zt(.8) + .05]], .026, m.guard); add(new X.TorusGeometry(.029, .0105, 6, 16).rotateY(PI / 2), m.spring, .42, ye - .02, zt(.42) - .085);
    // Above the windscreen.
    const yr = CARLAB.curve1(q.cab.yr), at = q.cab.yr.reduce((a, b) => b[1] > a[1] ? b : a)[0] + .26, keep = (o) => { o.userData.roof = true; return o; }; if (k.roof === 'bar') { const y = yr(at) + .045; keep(add(box(.94, .052, .06), m.guard, 0, y, at)); for (let i = -4; i <= 4; i++) { keep(add(box(.088, .036, .006), m.glass, i * .1, y, at + .031)); keep(add(box(.035, .018, .006), m.lamp, i * .1, y, at + .034)); } for (const s of both) keep(add(box(.03, .07, .05), m.steel, s * .40, y - .045, at - .01)); }
    if (k.roof === 'pods') for (const x of [-.34, -.115, .115, .34]) P.spot(x, yr(at) + .035 - Math.abs(x) * .06, at, .052, true);
  }
  /** The Car Concept is a scan: the whole body is raised, its own rims grow with our tyres, and it gets springs, arms and a guard. o: {m, w, s} as the game keeps its cars. */
  function concept(o, eye) {
    const up1 = LIFT * .78, m = o.m, k = 1 / (m.scale.y || 1); m.updateMatrixWorld(true); for (const c of m.children) c.position.y += up1 * k; if (o.s) o.s.position.y += up1; if (eye) eye.y += up1;
    for (const p of o.w) { const sx = Math.sign(p.position.x), front = p.position.z > 0, kill = []; p.traverse((q) => { if (q.isMesh && /^Tire/.test(q.material.name)) kill.push(q); }); for (const q of kill) q.visible = false; p.position.y = R; p.position.x += sx * .03; shoe(p, sx, front, .318, W[front ? 0 : 1] - .02); }
  }
  window.STANCE = { flexer, flex, lean, KIT, R, W, LIFT, ARCH, fit, shoe, dress, concept, get far() { return far; }, set far(v) { far = v; }, use: (std) => { CARLAB_STD = std; } };
})();
