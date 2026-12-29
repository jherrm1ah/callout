// The Car Concept, finished: the scan came with an empty cabin and a rear end that was one bare panel.
// Here it gets a driver at the wheel in the middle seat (whoever drives for the player, helmet on), and a tail with real
// depth: an opening cut into the panel with mesh behind it, a light blade, two centre pipes, gills, a lip and a diffuser.
// All numbers are metres in the car's own space: x to its left, y up, z ahead; the tail is at z = -2.2.
// Exposes window.CONCEPT {fit(body), rival(body), man(body, who), tick()}.
(() => {
  if (typeof THREE === 'undefined' || !window.RIG) return;
  const X = THREE, V3 = X.Vector3, PI = Math.PI, D = DRIVERS, sm = D.sm;
  const std = (o) => new X.MeshStandardMaterial(o);
  let M = null;

  // ------------------------------------------------------------------ geometry by hand: one bag of corners per material
  class Bag {
    constructor() { this.p = []; this.c = []; this.u = []; this.i = []; }
    v(x, y, z, c = [1, 1, 1], u = 0, w = 0) { this.p.push(x, y, z); this.c.push(...c); this.u.push(u, w); return this.p.length / 3 - 1; }
    /** Rows of equal length, each [x, y, z, u, v], as a sheet. */
    sheet(rows, c, flip, shut) { const n = rows[0].length, a = rows.map((r) => r.map((q) => this.v(q[0], q[1], q[2], q[5] || c, q[3] || 0, q[4] || 0))); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - (shut ? 0 : 1); i++) { const k = (i + 1) % n, A = a[j][i], B = a[j][k], C = a[j + 1][i], E = a[j + 1][k]; if (flip) this.i.push(A, C, B, B, C, E); else this.i.push(A, B, C, B, E, C); } }
    add(g, c = [1, 1, 1], m) { const n = this.p.length / 3, q = g.attributes.position, w = new V3(); for (let i = 0; i < q.count; i++) { w.fromBufferAttribute(q, i); if (m) w.applyMatrix4(m); this.v(w.x, w.y, w.z, c); } const I = g.index; for (let i = 0; i < (I ? I.count : q.count); i++) this.i.push(n + (I ? I.getX(i) : i)); g.dispose(); }
    /** Flat faces with hard edges, for machined parts. */
    mesh(mat, hard) { let g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new X.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); if (hard) g = g.toNonIndexed(); g.computeVertexNormals(); const o = new X.Mesh(g, mat); o.castShadow = true; return o; }
  }
  const box = (x, y, z) => new X.BoxGeometry(x, y, z), at = (x, y, z, rx = 0, ry = 0, rz = 0) => new X.Matrix4().compose(new V3(x, y, z), new X.Quaternion().setFromEuler(new X.Euler(rx, ry, rz)), new V3(1, 1, 1));

  function mats() {
    if (M) return M; const hex = document.createElement('canvas'); hex.width = 96; hex.height = 166; const c = hex.getContext('2d'); c.clearRect(0, 0, 96, 166); c.lineWidth = 15;
    for (const [w, s] of [[15, '#17181b'], [9, '#34363b'], [3, '#62656c']]) { c.lineWidth = w; c.strokeStyle = s; for (const [x, y] of [[48, 0], [48, 166], [0, 83], [96, 83]]) { c.beginPath(); for (let k = 0; k < 6; k++) { const a = PI / 6 + k * PI / 3, r = 55; c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.stroke(); } }
    const t = new X.CanvasTexture(hex); t.wrapS = t.wrapT = X.RepeatWrapping; t.encoding = X.sRGBEncoding; t.anisotropy = 4;
    return M = {
      dark: std({ vertexColors: true, roughness: .42, metalness: .25, side: X.DoubleSide, envMapIntensity: .8 }), metal: std({ vertexColors: true, roughness: .24, metalness: .95, side: X.DoubleSide, envMapIntensity: 1.25 }),
      mesh: std({ map: t, alphaTest: .4, roughness: .5, metalness: .5, side: X.DoubleSide }), led: Object.assign(std({ color: 0x3a0604, emissive: 0xff1005, emissiveIntensity: 1, roughness: .3, side: X.DoubleSide }), { name: 'Brakelight' }),
      plate: std({ map: CARLAB.plateTex('RIFT3', 'CONCEPT'), roughness: .4, side: X.DoubleSide }),
    };
  }

  // ------------------------------------------------------------------ cutting the opening
  /** Takes what lies inside a convex outline (seen from behind) out of a mesh. `rel` brings the mesh into car space. */
  function cut(o, rel, poly) {
    const G = o.geometry, names = Object.keys(G.attributes), src = names.map((k) => G.attributes[k]), N = src[0].count, idx = G.index, vals = src.map((a) => { const r = new Array(N * a.itemSize); for (let i = 0; i < N; i++) for (let k = 0; k < a.itemSize; k++) r[i * a.itemSize + k] = k === 0 ? a.getX(i) : k === 1 ? a.getY(i) : k === 2 ? a.getZ(i) : a.getW(i); return r; });
    const V = [], w = new V3(), pos = names.indexOf('position'); for (let i = 0; i < N; i++) { w.fromBufferAttribute(src[pos], i).applyMatrix4(rel); V.push([w.x, w.y, w.z]); }
    const x0 = Math.min(...poly.map((q) => q[0])), x1 = Math.max(...poly.map((q) => q[0])), y0 = Math.min(...poly.map((q) => q[1])), y1 = Math.max(...poly.map((q) => q[1])), out = []; let hit = 0;
    const mid = (a, b, t) => { const n = V.length; V.push([0, 1, 2].map((k) => V[a][k] + (V[b][k] - V[a][k]) * t)); vals.forEach((r, j) => { const s = src[j].itemSize; for (let k = 0; k < s; k++) r.push(r[a * s + k] + (r[b * s + k] - r[a * s + k]) * t); }); return n; };
    const fan = (p) => { for (let i = 1; i < p.length - 1; i++) out.push(p[0], p[i], p[i + 1]); };
    for (let i = 0; i < idx.count; i += 3) {
      const t = [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)], q = t.map((k) => V[k]);
      if (q[0][2] + q[1][2] + q[2][2] > -5.1 || Math.max(q[0][0], q[1][0], q[2][0]) < x0 || Math.min(q[0][0], q[1][0], q[2][0]) > x1 || Math.max(q[0][1], q[1][1], q[2][1]) < y0 || Math.min(q[0][1], q[1][1], q[2][1]) > y1) { out.push(...t); continue; }
      let ins = t; for (let e = 0; e < poly.length && ins.length > 2; e++) {                       // off each edge in turn: what is outside stays
        const A = poly[e], B = poly[(e + 1) % poly.length], side = (k) => (B[0] - A[0]) * (V[k][1] - A[1]) - (B[1] - A[1]) * (V[k][0] - A[0]), I = [], O = [];
        for (let k = 0; k < ins.length; k++) { const a = ins[k], b = ins[(k + 1) % ins.length], da = side(a), db = side(b); (da >= 0 ? I : O).push(a); if (da * db < 0) { const m = mid(a, b, da / (da - db)); I.push(m); O.push(m); } } if (O.length > 2) fan(O); ins = I;
      } hit++;
    }
    if (!hit) return; const g = new X.BufferGeometry(); names.forEach((k, j) => { const a = src[j], T = (a.array || a.data.array).constructor; g.setAttribute(k, new X.BufferAttribute(new T(vals[j]), a.itemSize, a.normalized)); }); g.setIndex(out); o.geometry = g;
  }

  // ------------------------------------------------------------------ the tail
  const UPPER = [[-.70, .625], [.70, .625], [.83, .785], [.75, .865], [-.75, .865], [-.83, .785]], LOWER = [[-.72, .09], [.72, .09], [.79, .23], [.73, .325], [-.73, .325], [-.79, .23]];   // both counter-clockwise
  const K = { black: [.012, .013, .015], carbon: [.028, .030, .034], satin: [.055, .058, .064], red: [.55, .012, .010] };
  function tail(m, inv) {
    const T = [], ms = [], v = new V3(), rel = (o) => new X.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    m.traverse((o) => { if (o.isMesh && o.visible && /^(BodyRearPanels|BodyPanelsColor2|BodyUnderside|mesh_86|InteriorFloor|InteriorPillar)/.test(o.name)) ms.push(o); });
    // The outside as seen from behind: the rearmost z at any x and y, taken from the triangles that face there.
    for (const o of ms) { if (!/^Body(Rear|Panels)/.test(o.name)) continue; const R = rel(o), G = o.geometry, I = G.index, P = []; for (let i = 0; i < G.attributes.position.count; i++) P.push(v.fromBufferAttribute(G.attributes.position, i).applyMatrix4(R).toArray()); for (let i = 0; i < I.count; i += 3) { const a = P[I.getX(i)], b = P[I.getX(i + 1)], c = P[I.getX(i + 2)]; if (a[2] + b[2] + c[2] < -4.8) T.push([a, b, c]); } }
    const memo = new Map(), Z = (x, y) => { x = Math.max(-1.02, Math.min(1.02, x)); y = Math.max(.16, Math.min(1, y)); const k = Math.round(x * 500) + ',' + Math.round(y * 500); if (memo.has(k)) return memo.get(k); let z = 0; for (const [a, b, c] of T) { const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) continue; const s = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, t = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; if (s < -.002 || t < -.002 || s + t > 1.002) continue; z = Math.min(z, s * a[2] + t * b[2] + (1 - s - t) * c[2]); } if (z > -1.7) z = -2.19 + .12 * x * x; memo.set(k, z); return z; };
    const rim = (poly) => { const L = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .06)); for (let k = 0; k < n; k++) { const t = k / n; L.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return L; };
    const span = (poly, x) => { let lo = 9, hi = -9; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if ((a[0] - x) * (b[0] - x) > 0 || a[0] === b[0]) return; const y = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); lo = Math.min(lo, y); hi = Math.max(hi, y); }); return [lo, hi]; };
    const dark = new Bag(), metal = new Bag(), mesh = new Bag(), led = new Bag(), plate = new Bag(), hard = new Bag();
    // An opening: a rounded frame on the cut, walls going in, and a sheet across at a depth.
    const grow = (poly, d) => { const cy = (Math.max(...poly.map((q) => q[1])) + Math.min(...poly.map((q) => q[1]))) / 2; return poly.map(([x, y]) => [x + Math.sign(x) * d, y + Math.sign(y - cy) * d]); };
    const frame = (poly, deep) => { const base = rim(poly), ring = (d, dz) => { const g = rim(grow(poly, d)); return base.map((_, i) => { const q = g[Math.min(i, g.length - 1)] || base[i]; return [q[0], q[1], Z(base[i][0], base[i][1]) + dz]; }); }; dark.sheet([ring(.016, .004), ring(.012, -.007), ring(.003, -.010), ring(-.006, -.004), ring(-.010, .012), ring(-.016, deep)], K.satin, false, true); };
    const across = (bag, poly, dz, c, n = 26, rows = 4, uv = 0) => { const x1 = Math.max(...poly.map((q) => q[0])) - .003, L = []; for (let j = 0; j <= rows; j++) L.push([]); for (let i = 0; i <= n; i++) { const x = -x1 + 2 * x1 * i / n, [lo, hi] = span(poly, x); for (let j = 0; j <= rows; j++) { const y = lo + (hi - lo) * j / rows; L[j].push([x, y, Z(x, y) + dz, x * uv, y * uv * .58]); } } bag.sheet(L, c); };
    const U1 = grow(UPPER, -.014); frame(UPPER, .13); across(dark, U1, .13, K.black); across(mesh, U1, .075, [1, 1, 1], 26, 4, 26);
    // A blade along a line on the tail: [x, y] points, how tall, how far out it stands and how deep it goes.
    const blade = (bag, L, h, out, deep, c) => { const f = (dy, dz) => L.map(([x, y]) => [x, y + dy, Z(x, y) + dz]); bag.sheet([f(-h / 2, deep), f(-h / 2, out), f(h / 2, out), f(h / 2, deep)], c); };
    const line = (a, b, y, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, typeof y === 'function' ? y(x) : y]; });
    blade(led, line(-.72, .72, .838, 28), .013, .012, .05); for (const s of [-1, 1]) { const L = [[s * .722, .838], [s * .783, .785], [s * .742, .733], [s * .700, .684]]; if (s < 0) L.reverse(); const f = (d, dz) => L.map(([x, y]) => [x - s * d, y, Z(x, y) + dz]); led.sheet([f(-.007, .05), f(-.007, .012), f(.007, .012), f(.007, .05)]); } blade(dark, line(-.72, .72, .8535, 28), .012, .004, .09, K.satin);
    // Slim ribs left and right of the pipes.
    for (const s of [-1, 1]) for (const y of [.685, .745]) { const L = line(.30, y < .7 ? .655 : .70, y).map(([x, q]) => [x * s, q]); if (s < 0) L.reverse(); blade(dark, L, .010, .030, .075, K.carbon); }
    // The pipes: a rolled lip, a throat, and the colours heat leaves behind.
    for (const s of [-1, 1]) { const x = s * .128, y = .722, z = Z(x, y), prof = [[.050, .20], [.057, .19], [.0585, .02], [.0600, -.022], [.0635, -.030], [.0675, -.027], [.0685, -.015], [.0675, .10]], heat = [[.02, .02, .022], [.03, .03, .03], [.10, .09, .08], [.45, .34, .22], [.62, .46, .30], [.55, .42, .46], [.36, .40, .58], [.50, .50, .52]], n = 32; metal.sheet(prof.map(([r, d], j) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z + d, 0, 0, heat[j]]; })), null, true, true); dark.add(new X.CircleGeometry(.056, 24).rotateY(PI), K.black, at(x, y, z + .15)); }
    hard.add(box(.118, .020, .05), K.carbon, at(0, .722, Z(0, .722) + .055)); hard.add(box(.40, .012, .05), K.carbon, at(0, .642, Z(0, .642) + .045));
    // The plate on the carbon.
    { const y = .405, z = Z(0, y) - .016; plate.sheet([0, 1].map((j) => [0, 1].map((i) => [-.135 + .27 * i, y - .044 + .088 * j, z + (j ? -.004 : 0), 1 - i, j]))); hard.add(box(.29, .106, .012), K.black, at(0, y, z + .009, .05)); }
    // Gills behind the rear wheels.
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = .56 + i * .066, L = line(.865 + i * .006, .985 - i * .012, (x) => y + (x - .92) * .16, 6).map(([x, q]) => [x * s, q]); if (s < 0) L.reverse(); const f = (dy, dz) => L.map(([x, q]) => [x, q + dy, Z(x, q) + dz]); dark.sheet([f(-.020, .006), f(-.017, -.004), f(.012, -.012), f(.020, .004)], K.black); }
    // The lip under the lamps.
    { const L = line(-.90, .90, .938, 32), h = (x) => 1 - Math.pow(Math.abs(x) / .9, 5), f = (dy, dz, k) => L.map(([x, y]) => [x, y + dy * (k ? h(x) : 1), Z(x, y) + dz * h(x)]); dark.sheet([f(-.012, .006), f(.004, -.020, 1), f(.030, -.056, 1), f(.036, -.054, 1), f(.022, .004, 1)], K.carbon); }
    // The diffuser: the floor rises to the opening, fins stand in it, a rain light hangs in the middle.
    const roof = (x, k) => { const [, hi] = span(grow(LOWER, -.012), Math.max(-.77, Math.min(.77, x))); return [.135 + (hi - .135) * k * (.35 + .65 * k), -1.58 + (Z(x, Math.max(.2, hi)) + .004 + 1.58) * k]; };
    { const rows = []; for (let j = 0; j <= 7; j++) rows.push(line(-.77, .77, 0, 22).map(([x]) => { const [y, z] = roof(x, j / 7); return [x, y, z]; })); dark.sheet(rows, K.carbon); }
    { const L = line(-.775, .775, 0, 26).map(([x]) => [x, Math.min(.325, span(LOWER, Math.max(-.785, Math.min(.785, x)))[1])]), f = (dy, dz) => L.map(([x, y]) => [x, y + dy, Z(x, y) + dz]); dark.sheet([f(.010, .004), f(.006, -.022), f(-.006, -.026), f(-.012, .010)], K.satin); }
    for (const x of [-.70, -.52, -.34, -.16, .16, .34, .52, .70]) { const p = []; for (let j = 0; j <= 7; j++) { const [y, z] = roof(x, j / 7); p.push([z, y]); } const ze = Z(x, .25), low = Math.abs(x) > .6 ? .115 : .092, sh = new X.Shape(); sh.moveTo(p[0][0], .105); p.forEach((q) => sh.lineTo(q[0], q[1] + .004)); sh.lineTo(ze - .022, .235); sh.lineTo(ze - .012, low + .012); sh.lineTo(ze + .06, low); sh.lineTo(-1.66, .098); hard.add(new X.ExtrudeGeometry(sh, { depth: .011, bevelEnabled: false }).rotateY(-PI / 2).scale(-1, 1, 1), K.carbon, at(x - .0055, 0, 0)); if (Math.abs(x) < .3) hard.add(box(.013, .060, .004), K.red, at(x, .165, ze - .017)); }
    { const z = Z(0, .22); hard.add(box(.15, .10, .05), K.black, at(0, .205, z + .035)); for (let i = 0; i < 3; i++) led.add(box(.112 - i * .018, .014, .012), undefined, at(0, .235 - i * .028, z + .008)); hard.add(box(.05, .10, .30), K.black, at(0, .27, z + .19)); }
    for (const o of ms) { const R = rel(o); cut(o, R, UPPER); cut(o, R, LOWER); }
    const g = new X.Group(), Q = mats(); g.name = 'tail'; g.add(dark.mesh(Q.dark), hard.mesh(Q.dark, true), metal.mesh(Q.metal), mesh.mesh(Q.mesh), led.mesh(Q.led, true), plate.mesh(Q.plate)); return g;
  }

  // ------------------------------------------------------------------ the driver
  const SCALE = .885, H = (x, y, z) => [x / SCALE, y / SCALE, z / SCALE];
  const SEAT = { hips: H(0, .325, .255), turn: [-.36, 0, 0], chest: [.18, 0, 0], head: [.18, 0, 0], foL: H(.115, .215, .985), foR: H(-.105, .235, 1.0), knL: [.25, 1, .1], knR: [-.25, 1, .1], haL: H(.176, .735, .585), haR: H(-.168, .735, .585), elL: [.75, -.75, -.1], elR: [-.75, -.75, -.1] };
  const RIVAL = { suit: { a: 0x17181b, b: 0x0c0d0f, c: 0xe7e9ec, d: 0xb00d0d, no: '3' }, glove: { full: true, c: 0x15171b, c2: 0xb00d0d } };
  let rivalMan = null;
  /** Someone at the wheel, in car space: {id, look} of the cast, helmet level, shell colour and glow. */
  function sit(who) {
    const F = D.figure(who.id, Object.assign({ helm: 1 }, who.look)), r = RIG.make(F), d = F.d, helm = D.buildHelmet(d, who.lvl | 0, who.shell, who.glow, 1), J = r.J;
    helm.position.set(0, J.head.y + .045 - r.rest.head.y, J.head.z + .008 - r.rest.head.z); r.B.head.add(helm); const neck = new X.Mesh(new X.CylinderGeometry(.056, .070, .16, 14), std({ color: 0x0c0d0f, roughness: .9 })); neck.position.set(0, -.02, .012); r.B.head.add(neck);
    RIG.solve(r, SEAT); const g = RIG.bake(r); g.scale.setScalar(SCALE); g.name = 'man'; g.userData.roof = 1; g.userData.man = 1;
    // The wheel in their hands.
    const w = new X.Group(), mt = mats(), q = new Bag(); q.add(new X.TorusGeometry(.150, .0135, 10, 34), K.black); q.add(box(.25, .034, .014), K.carbon); q.add(box(.034, .13, .014), K.carbon, at(0, -.07, 0)); q.add(new X.CylinderGeometry(.036, .036, .026, 20).rotateX(PI / 2), K.black); q.add(box(.016, .032, .030), K.red, at(0, .150, 0)); q.add(new X.CylinderGeometry(.018, .022, .42, 10).rotateX(PI / 2), K.black, at(0, 0, .22)); w.add(q.mesh(mt.dark)); w.position.set(0, .715, .667).divideScalar(SCALE); w.scale.setScalar(1 / SCALE); w.rotation.x = .38; g.add(w);
    g.traverse((o) => { if (o.isMesh) o.castShadow = false; }); return g;
  }
  const scrap = (g) => g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  /** Puts a driver into a body; the one who sat there leaves. */
  function man(m, g) { for (const o of m.children.slice()) if (o.userData.man) m.remove(o); m.updateMatrix(); g.applyMatrix4(m.matrix.clone().invert()); g.visible = !m.userData.rin; m.add(g); }
  const who = () => ({ id: D.me.sel, lvl: D.me.lvl, shell: D.shell, glow: D.glow }), key = () => [D.dressed, D.me.lvl, D.me.shell, D.me.glow].join(); let had = '', mine = null;

  /** Once, when the scan has just been read: `m` hangs in the car, which stands at the origin. */
  function fit(m) { try { CARLAB.slitLamps(m); } catch (e) { console.warn('lamps', e); }
    try { m.updateMatrixWorld(true); const inv = m.parent.matrixWorld.clone().invert(), g = tail(m, inv); g.applyMatrix4(m.matrix.clone().invert()); m.add(g); if (typeof brakeM !== 'undefined') brakeM.push(M.led); } catch (e) { console.warn('tail', e); }
    try { mine = sit(who()); man(m, mine); had = key(); } catch (e) { console.warn('driver', e); }
  }
  /** A rival's copy of the car gets a driver of its own. */
  function rival(m) { try { if (!rivalMan) rivalMan = sit({ id: 'blaze', look: RIVAL, lvl: 1, shell: 0xe7e9ec }); const g = rivalMan.clone(true); g.position.set(0, 0, 0); g.quaternion.identity(); g.scale.setScalar(SCALE); man(m, g); } catch (e) { console.warn('driver', e); } }
  /** Another driver chosen, or another helmet: they take the seat. */
  function tick() { if (curCar !== 'concept' || !bodyM || had === key() || !mine) return; had = key(); const old = mine; mine = sit(who()); man(bodyM, mine); scrap(old); }
  window.CONCEPT = { fit, rival, tick, man, sit, SEAT };
})();
