// The armoured cars: Grudge (a muscle car on block tyres), Anvil (a truck folded out of steel plate) and Mastodon (eight
// wheels under a boat hull). Grudge is lofted by cars.js like the rest and dressed here; the other two have flat-sided hulls
// of their own. Own designs. Adds to CARLAB.SPEC and CARLAB.OWN, so skins, dents, wheels and the cockpit treat them alike.
(() => {
  const LAB = window.CARLAB; if (!LAB) return;
  const X = THREE, V3 = X.Vector3, PI = Math.PI, { SPEC, OWN, std, curve1 } = LAB, both = [-1, 1];
  let MT = null;
  const M = () => MT || (MT = Object.assign(LAB.mats(), {
    steel: std({ color: 0x0b0c0d, metalness: .55, roughness: .62 }), raw: std({ color: 0x24282b, metalness: .8, roughness: .5 }), black: std({ color: 0x070808, metalness: .3, roughness: .75, side: X.DoubleSide }),
    khaki: std({ color: 0x1b170c, roughness: .95 }), canvas: std({ color: 0x0b0e07, roughness: 1 }), spring: std({ color: 0x5a0a08, metalness: .4, roughness: .5 }), glassy: std({ color: 0x05080a, metalness: .5, roughness: .08 }),
  }));
  const box = (w, h, d) => new X.BoxGeometry(w, h, d), rod = (r, l, n = 10) => new X.CylinderGeometry(r, r, l, n);
  const roofed = (o) => { o.userData.roof = true; return o; };
  /** A tube through points. */
  const tube = (c, m, pts, r = .03, closed = false) => c.add(new X.TubeGeometry(new X.CatmullRomCurve3(pts.map((p) => new V3(...p)), closed, 'catmullrom', .06), pts.length * 7, r, 7, closed), m);
  /** A flat steel plate cut to an outline, `t` thick, with its corner points bolted down. f(a, b) puts the drawing on the car. */
  const bolt = (c, m, x, y, z, ax = 'x', r = .014) => { const g = rod(r, .02, 6); if (ax === 'x') g.rotateZ(PI / 2); if (ax === 'z') g.rotateX(PI / 2); return c.add(g, m, x, y, z); };
  /** The wheel arch of a plate-steel car: straight pieces bolted round the wheel, standing off the body. */
  function flare(c, s, wz, wy, R, x0, o = {}) {
    const m = M(), n = o.n || 6, a0 = o.a0 == null ? -.12 : o.a0, a1 = PI - a0, wide = o.wide || .15, d = o.d || .16, P = (a, r) => [wz + Math.cos(a) * r, wy + Math.sin(a) * r], k = 1 / Math.cos((a1 - a0) / n / 2);
    for (let i = 0; i < n; i++) {
      const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, A = P(a, R * k), B = P(b, R * k), C = P(b, (R + wide) * k), D = P(a, (R + wide) * k), xo = x0 + d, pos = [], quad = (...q) => { const [p, q1, r, t] = q; pos.push(...p, ...q1, ...r, ...p, ...r, ...t); }, V = (p, x) => [s * x, p[1], p[0]], xi = x0 - .05;
      quad(V(A, xo), V(B, xo), V(C, xo - .05), V(D, xo - .05)); quad(V(D, xo - .05), V(C, xo - .05), V(C, xi), V(D, xi)); quad(V(A, xi), V(B, xi), V(B, xo), V(A, xo));
      if (!i) quad(V(A, xo), V(D, xo - .05), V(D, xi), V(A, xi)); if (i === n - 1) quad(V(B, xo), V(C, xo - .05), V(C, xi), V(B, xi));
      const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); c.add(g, o.mat || (m.flat || (m.flat = std({ color: 0x060707, metalness: .35, roughness: .62, side: X.DoubleSide, flatShading: true }))));
      for (const u of [.22, .78]) { const q = P(a + (b - a) * u, R + wide * .62); bolt(c, m.raw, s * (xo - .026), q[1], q[0]); }
    }
  }
  /** A square lamp in a steel box, looking along dir (1 forward, -1 back). */
  function lamp(c, x, y, z, r, mat, dir = 1, roof = false) { const m = M(), L = [c.add(rod(r * 1.16, .07, 6).rotateX(PI / 2), m.black, x, y, z)], e = new X.Group(); e.position.set(x, y, z + dir * .036); if (dir < 0) e.rotation.y = PI; c.root.add(e); CARLAB.lens(c.add, e, r * .92, 0); e.children.forEach((o) => L.push(o)); if (roof) L.forEach(roofed); }
  function whip(c, x, y, z, l = 1.0) { const m = M(), g = rod(.007, l, 5).translate(0, l / 2, 0); c.add(g, m.black, x, y, z).rotation.set(-.16, 0, 0); c.add(rod(.022, .07, 8), m.raw, x, y + .03, z); }
  function can(c, x, y, z, ry = 0) { const m = M(), g = new X.Group(); g.position.set(x, y, z); g.rotation.y = ry; c.root.add(g); c.add(box(.16, .40, .30), m.khaki, 0, .2, 0, g); c.add(box(.166, .02, .24), m.canvas, 0, .30, 0, g); c.add(box(.166, .02, .24), m.canvas, 0, .12, 0, g); c.add(box(.03, .03, .2), m.black, 0, .43, .02, g); }

  // ------------------------------------------------------------------ Grudge
  SPEC.grudge = {
    c: 0x0f120a, met: .15, rou: .62, cc: .12, cal: 0x5a0a08, zF: 2.20, zR: -2.22, wf: 1.42, wr: -1.38, xs: .82, nose: { bow: .10, lean: -.03 }, rear: { bow: .06, lean: .05 },
    hw: [[2.2, .93], [1.95, .97], [1.42, 1.0], [.85, .95], [.2, .94], [-.4, .955], [-.95, 1.0], [-1.38, 1.03], [-1.8, .99], [-2.22, .93]],
    yS: [[2.2, .80], [1.95, .86], [1.42, .93], [.85, .905], [.3, .88], [-.35, .885], [-.95, .96], [-1.38, 1.0], [-1.8, .97], [-2.22, .92]],
    yC: [[2.2, .79], [1.95, .83], [1.42, .87], [.95, .89], [.2, .89], [-1, .925], [-1.6, .94], [-2.22, .92]],
    yb: [[2.2, .30], [1.8, .20], [-1.7, .20], [-2.22, .34]], tk: [[2.2, .0], [1.42, .0], [.75, .035], [0, .045], [-.6, .03], [-1.38, 0], [-2.22, .0]],
    cab: { yr: [[.88, .87], [.46, 1.07], [.08, 1.245], [-.3, 1.31], [-.75, 1.30], [-1.30, 1.15], [-1.90, .935]], wb: [[.88, .75], [.3, .80], [-.4, .81], [-1.2, .72], [-1.90, .58]] },
    roof: 'body', lamps: 'quad', grille: 'band', plateY: .485, intake: 'none', hood: true, splitter: 0, wheel: 'bead', pipes: 'none', badge: 'GR', plate: 'GRUDGE', rim: 0x0c0d0e,
    war: true, R: .5, lift: .27, up: .27, tall: .22, archR: .555, lug: .36, xf: .93, xr: .95,
    dress(c) {
      const { q, HY, side, top, face } = c, m = M(), add = c.add;
      // What holds it up: rails, axles, springs.
      for (const s of both) { add(box(.09, .12, 3.7), m.black, s * .42, .13, 0); for (const z of [q.wf, q.wr]) { for (let i = 0; i < 6; i++) add(new X.TorusGeometry(.055, .011, 6, 14).rotateX(PI / 2), m.spring, s * .56, .20 + i * .055, z - .16); add(rod(.022, .40, 8), m.raw, s * .56, .33, z - .16); const l = add(box(.05, .05, .95), m.steel, s * .50, .13, z - Math.sign(z) * .52); l.rotation.x = Math.sign(z) * -.12; } }
      for (const z of [q.wf, q.wr]) { add(rod(.055, 1.75, 10).rotateZ(PI / 2), m.steel, 0, HY, z); add(new X.SphereGeometry(.15, 12, 8), m.steel, .06, HY, z); for (const s of both) { const w = add(new X.CylinderGeometry(q.archR + .01, q.archR + .01, .34, 24, 1, true, -PI / 2 - .2, PI + .4).rotateZ(PI / 2).rotateX(0), m.well, s * .82, HY, z); w.castShadow = false; add(new X.CircleGeometry(q.archR + .01, 24).rotateY(PI / 2), m.well, s * .655, HY, z).castShadow = false; } }
      add(box(1.2, .03, 2.6), m.black, 0, .19, 0);
      for (const s of both) for (const z of [q.wf, q.wr]) flare(c, s, z, HY, q.archR, .93 + (z < 0 ? .03 : 0), { d: .17, wide: .12, n: 7 });
      // Front: a folded steel bumper, a hoop, a winch, skid plate.
      const zf = face(1, 0, .4).z, sh = new X.Shape(); [[-.98, zf - .22], [-.62, zf + .16], [.62, zf + .16], [.98, zf - .22], [.94, zf - .36], [-.94, zf - .36]].forEach(([a, b], i) => i ? sh.lineTo(a, -b) : sh.moveTo(a, -b));
      add(new X.ExtrudeGeometry(sh, { depth: .20, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1 }).rotateX(-PI / 2), m.steel, 0, .19, 0); add(box(.62, .10, .02), m.black, 0, .29, zf + .185); add(rod(.045, .40, 12).rotateZ(PI / 2), m.raw, 0, .29, zf + .19); for (const s of both) { add(new X.TorusGeometry(.05, .016, 6, 14).rotateY(PI / 2), m.spring, s * .47, .24, zf + .20); lamp(c, s * .72, .30, zf + .085, .055, c.A2); for (const u of [.42, .56]) bolt(c, m.raw, s * u, .36, zf + .18, 'z'); }
      tube(c, m.steel, [[-.60, .38, zf + .10], [-.55, .68, zf + .12], [-.44, .78, zf + .10], [.44, .78, zf + .10], [.55, .68, zf + .12], [.60, .38, zf + .10]], .032); for (const s of both) tube(c, m.steel, [[s * .22, .38, zf + .12], [s * .22, .78, zf + .11]], .022);
      const sk = add(box(1.05, .03, .62), m.raw, 0, .13, zf - .10); sk.rotation.x = .42;
      // Doors under plate, held on with bolts; step tubes and pipes along the sill.
      for (const s of both) {
        const y0 = .33, y1 = .73, z0 = .62, z1 = -.72, n = 8, pos = [], P = (z, y) => { const p = side(s, z, y); return [p.x + s * .028, y, z]; }; for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n, cut = (z, y) => y > .6 && z < -.5 ? y - (-.5 - z) * .5 : y, r = [[y0, .52], [.52, y1]]; for (const [u, v] of r) { const A = P(a, cut(a, u)), B = P(b, cut(b, u)), C = P(b, cut(b, v)), D = P(a, cut(a, v)); pos.push(...A, ...B, ...C, ...A, ...C, ...D); } }
        const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); add(g, m.plate || (m.plate = std({ color: 0x090b06, metalness: .35, roughness: .6, side: X.DoubleSide }))); for (const z of [.56, .24, -.08, -.40, -.62]) for (const y of [.37, .62]) { const p = P(z, y); bolt(c, m.raw, p[0], y, z); }
        for (const [y, r] of [[.20, .050], [.09, .050]]) tube(c, m.alu, [[s * .92, y + .03, .80], [s * 1.0, y, .66], [s * 1.0, y, -.60], [s * 1.06, y, -.78]], r); add(box(.02, .10, 1.0), m.black, s * 1.055, .15, 0); for (const z of [-.45, 0, .45]) add(box(.12, .02, .05), m.raw, s * .98, .265, z);
      }
      // Back: slats over the glass, bumper, tow bar, whip aerial; on the roof a bar of lamps.
      const yr = curve1(q.cab.yr); for (let i = 0; i < 6; i++) { const z = -.98 - i * .135, o = roofed(add(box(1.04 - i * .055, .016, .15), m.steel, 0, yr(z) + .055, z)); o.rotation.x = -.02; } for (const s of both) { const o = roofed(tube(c, m.steel, [[s * .50, yr(-.92) + .03, -.92], [s * .44, yr(-1.3) + .035, -1.3], [s * .38, yr(-1.76) + .035, -1.76]], .016)); o.castShadow = false; }
      const zb = face(-1, 0, .5).z; add(box(1.72, .17, .12), m.steel, 0, .32, zb - .06); for (const s of both) { const o = add(box(.34, .17, .10), m.steel, s * .92, .32, zb + .05); o.rotation.y = s * .75; add(new X.TorusGeometry(.05, .016, 6, 14).rotateY(PI / 2), m.spring, s * .42, .30, zb - .14); } add(box(.12, .07, .22), m.raw, 0, .27, zb - .14);
      whip(c, -.72, top(-.72, -1.75).y, -1.75, 1.05);
      roofed(add(box(1.16, .035, .06), m.steel, 0, 1.325, .06)); for (let i = 0; i < 5; i++) lamp(c, (i - 2) * .235, 1.395, .07, .062, c.A2, 1, true); for (const s of both) roofed(tube(c, m.steel, [[s * .58, 1.12, .05], [s * .60, 1.30, .06], [s * .55, 1.36, .06]], .018));
      // Tail lamps: three short bars a side in the dark panel.
      for (const s of both) for (let i = 0; i < 3; i++) { const x = s * (.44 + i * .16), p = face(-1, x, .76); add(box(.12, .10, .02), m.black, x, .76, p.z - .002); add(box(.085, .05, .012), c.tail, x, .76, p.z - .016).castShadow = false; }
    },
  };

  // ------------------------------------------------------------------ hulls: flat panels between stations
  /** rows: [z, [x, y] ...] from the bottom centre to the top centre. Panels are cut up a little, so that a hit can bend them. */
  function hull(rows, step = .24) {
    const R = rows.map(([z, ...p]) => ({ z, p })), rings = [], fine = (p) => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .22)); a.n = n; for (let k = 0; k < 3; k++) o.push([a[0] + (b[0] - a[0]) * k / 3, a[1] + (b[1] - a[1]) * k / 3]); } o.push(p[p.length - 1]); return o; }, full = (h, z) => h.concat(h.slice(1, -1).reverse().map((v) => [-v[0], v[1]])).map((v) => [v[0], v[1], z]);
    for (let i = 0; i < R.length; i++) { const a = R[i], b = R[i + 1]; if (!b) { rings.push(full(fine(a.p), a.z)); break; } const n = Math.max(1, Math.round(Math.abs(b.z - a.z) / step)); for (let k = 0; k < n; k++) { const t = k / n; rings.push(full(fine(a.p.map((v, j) => [v[0] + (b.p[j][0] - v[0]) * t, v[1] + (b.p[j][1] - v[1]) * t])), a.z + (b.z - a.z) * t)); } }
    const cap = (r) => { const ys = r.map((v) => v[1]), y = (Math.min(...ys) + Math.max(...ys)) / 2; return r.map((v) => [v[0] * .001, y + (v[1] - y) * .001, v[2]]); }; rings.unshift(cap(rings[0])); rings.push(cap(rings[rings.length - 1]));
    const g = LAB.skin(rings).toNonIndexed(); g.computeVertexNormals(); return g;
  }
  /** Builds a car from its two hulls: paint, then what `dress` puts on, then wheels. */
  function assemble(id) {
    const q = Object.assign({ id }, SPEC[id]), m = M(), U = { cp: { value: 0 }, liv: { value: 0 }, livC: { value: new X.Color(0x0b0b0d) }, tint: { value: 1 }, ...LAB.skinU() }, G = LAB.geoCache[id] || (LAB.geoCache[id] = { body: hull(q.body), cab: hull(q.cabin, .5) }), root = new X.Group();
    // Zones are drawn in heights over the road; the paint works in heights over the raised floor.
    const low = (z) => { const f = (l) => (l || []).map((p) => p.v === 'top' ? p : Object.assign({}, p, { p: p.p.map(([a, b]) => [a, b - q.lift]) })); return Object.assign({}, z, { polys: f(z.polys), lines: f(z.lines) }); };
    const paint = LAB.zoneMat(q, low(q.zones), U), body = new X.Mesh(G.body, paint); body.castShadow = body.receiveShadow = true; root.add(body);
    const cab = new X.Mesh(G.cab, LAB.zoneMat(q, Object.assign({ cab: true }, low(q.cabZones)), U)); cab.castShadow = true; root.add(cab);
    const add = (g, mt, x = 0, y = 0, z = 0, p = root) => { const o = new X.Mesh(g, mt); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
    const ray = G.ray || (G.ray = LAB.axisRays(G.body)), top = (x, z) => { const h = ray(new V3(x, 4, z), new V3(0, -1, 0)); return h ? h.point : new V3(x, 1, z); }, side = (s, z, y) => { const h = ray(new V3(3 * s, y, z), new V3(-s, 0, 0)); return h ? h.point : new V3(s, y, z); }, face = (s, x, y) => { const h = ray(new V3(x, y, 4 * s), new V3(0, 0, -s)); return h ? h.point : new V3(x, y, s * 2.4); };
    const tail = std({ name: 'Brakelight', color: 0x300000, emissive: 0xff1005, emissiveIntensity: 1, roughness: .3 }); tail.userData = { mine: true };
    const pm = std({ map: LAB.plateTex(q.badge, q.plate), roughness: .4, side: X.DoubleSide }); root.userData.plate = (t) => { pm.map = LAB.plateTex(t || q.badge, q.plate); pm.needsUpdate = true; };
    const plate = (x, y, z, back) => add(new X.PlaneGeometry(.27, .118).rotateY(back ? PI : 0), pm, x, y, z);
    LAB.addAero(root, top, q); q.dress({ q, id, root, add, top, side, face, paint, W: LAB.led(0xeaf3ff, 2.6), A2: LAB.led(0xeaf3ff, 1.2), tail, plate });
    const w = LAB.wheelSet(q.wheel, q), st = ORIG.s.clone(true); st.position.set(.3, .66 + q.up, .3); st.userData = {}; const aero = root.children.find((c) => c.name === 'aero');
    LAB.mergeParts(root, (o) => { if (o === body || o === cab) return true; for (let p = o; p; p = p.parent) if (p === aero) return true; return false; }); root.userData.U = U; root.userData.spec = q;
    return { m: root, w, g: [cab], b: [tail], s: st, e: new V3(.3, .96 + q.up, -.02) };
  }

  // ------------------------------------------------------------------ Anvil
  const sect = (z, b, wb, yw, ww, ys, ws, yd, wd) => [z, [0, b], [wb, b], [ww, yw], [ws, ys], [wd, yd], [0, yd]];
  SPEC.anvil = {
    c: 0x0c0e0f, c2: 0x040505, met: .5, rou: .56, cc: .15, cal: 0xc9a227, zF: 2.44, zR: -2.46, wf: 1.55, wr: -1.50, R: .5, archR: .57, oct: true, lug: .36, xf: .93, xr: .93, lift: .34, up: .47, tall: .34, aeroY: .42,
    body: [sect(2.44, .70, .56, .88, .74, 1.0, .70, 1.03, .52), sect(2.16, .50, .70, .86, .92, 1.10, .86, 1.15, .58), sect(1.55, .44, .76, .88, 1.02, 1.20, .93, 1.25, .62), sect(.95, .44, .80, .90, 1.04, 1.25, .95, 1.29, .66), sect(-.96, .44, .80, .92, 1.05, 1.28, .95, 1.30, .70), sect(-1.02, .44, .80, .92, 1.05, 1.40, .95, 1.42, .88), sect(-2.20, .54, .76, .94, 1.02, 1.36, .92, 1.38, .85), sect(-2.46, .66, .66, .96, .95, 1.27, .88, 1.29, .80)],
    cabin: [[1.02, [0, 1.20], [.80, 1.20], [.80, 1.26], [.70, 1.275], [0, 1.28]], [.34, [0, 1.20], [.92, 1.20], [.80, 1.64], [.66, 1.74], [0, 1.76]], [-.72, [0, 1.20], [.93, 1.20], [.80, 1.65], [.66, 1.74], [0, 1.76]], [-1.0, [0, 1.20], [.92, 1.20], [.80, 1.56], [.66, 1.62], [0, 1.64]]],
    cab: { yr: [[1.02, 1.28], [.34, 1.75], [-.2, 1.76], [-.72, 1.76], [-1.0, 1.64]] }, wheel: 'bead', badge: 'AN', plate: 'ANVIL', rim: 0x0a0b0c, pipes: 'none',
    zones: {
      arch: [[1.55, .57], [-1.50, .57]],
      polys: [{ v: 'front', to: 'hol', if: 'vP.z>1.9', p: [[-.01, .955], [.50, .955], [.60, .90], [.50, .76], [-.01, .76]] }, { v: 'side', to: 'two', if: 'ax>.5', p: [[-3, .905], [3, .87], [3, .3], [-3, .3]] }, { v: 'top', to: 'hol', if: 'vP.y>.6&&vP.z>1.', p: [[.20, 1.96], [.42, 1.90], [.42, 1.62], [.20, 1.70]] }],
      lines: [{ v: 'side', if: 'ax>.55', p: [[.86, 1.5], [.86, .92], [.74, .5]] }, { v: 'side', if: 'ax>.55', p: [[-.10, 1.5], [-.10, .5]] }, { v: 'side', if: 'ax>.55', p: [[-.90, 1.5], [-.86, .5]] }, { v: 'top', if: 'vP.y>.6&&vP.z>.9', p: [[.66, 1.0], [.60, 1.55], [.55, 2.2], [0, 2.24]] }, { v: 'top', if: 'vP.y>.6&&vP.z<-1.1', p: [[.76, -1.12], [.74, -2.3], [0, -2.3]] }, { v: 'top', if: 'vP.y>.6&&vP.z<-1.1', p: [[0, -1.12], [.76, -1.12]] }, { v: 'top', if: 'vP.y>.6&&vP.z<-1.1', p: [[0, -1.7], [.75, -1.7]] }],
    },
    cabZones: {
      polys: [{ v: 'side', to: 'gls', if: 'ax>.60', p: [[.60, 1.35], [.28, 1.59], [-.06, 1.60], [-.06, 1.34]] }, { v: 'side', to: 'gls', if: 'ax>.60', p: [[-.16, 1.34], [-.16, 1.60], [-.62, 1.60], [-.74, 1.50], [-.74, 1.34]] }, { v: 'top', to: 'gls', if: 'vP.y>.9', p: [[.035, .92], [.66, .92], [.60, .42], [.035, .42]] }],
      lines: [{ v: 'top', p: [[.25, .15], [.50, .05], [.50, -.45], [.25, -.55]] }],
    },
    dress(c) {
      const { q, side, top, face, add } = c, m = M(), HY = q.R + .01;
      for (const z of [q.wf, q.wr]) { add(rod(.06, 1.75, 10).rotateZ(PI / 2), m.steel, 0, HY, z); add(new X.SphereGeometry(.16, 12, 8), m.steel, -.05, HY, z); for (const s of both) { add(new X.CylinderGeometry(q.archR * 1.07, q.archR * 1.07, .36, 8, 1, true).rotateY(PI / 8).rotateZ(PI / 2), m.well, s * .80, HY, z).castShadow = false; add(new X.CircleGeometry(q.archR * 1.07, 8).rotateY(PI / 2), m.well, s * .63, HY, z).castShadow = false; flare(c, s, z, HY, q.archR, .97, { d: .17, wide: .14, n: 6, a0: -PI / 8 * .5 }); } }
      for (const s of both) { add(box(.10, .13, 4.1), m.black, s * .45, .42, 0); for (const z of [q.wf, q.wr]) for (let i = 0; i < 6; i++) add(new X.TorusGeometry(.06, .012, 6, 14).rotateX(PI / 2), m.spring, s * .56, .46 + i * .06, z - .18); }
      // Nose: ram of plate steel with a cutting edge, slats, lamps in slots, bonnet vents.
      const zf = q.zF, sh = new X.Shape(); [[-1.0, zf - .42], [-.56, zf + .13], [.56, zf + .13], [1.0, zf - .42], [.92, zf - .60], [-.92, zf - .60]].forEach(([a, b], i) => i ? sh.lineTo(a, -b) : sh.moveTo(a, -b)); add(new X.ExtrudeGeometry(sh, { depth: .20, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 1 }).rotateX(-PI / 2), m.steel, 0, .50, 0); add(box(.90, .05, .05), m.raw, 0, .60, zf + .155); for (const s of both) { const e = add(box(.62, .05, .05), m.raw, s * .79, .60, zf - .125); e.rotation.y = s * .895; for (const u of [.18, .42]) bolt(c, m.raw, s * u, .67, zf + .155, 'z'); add(new X.TorusGeometry(.055, .018, 6, 14).rotateY(PI / 2), m.spring, s * .30, .53, zf + .17); }
      for (let i = 0; i < 5; i++) { const x = (i - 2) * .20; add(box(.035, .20, .05), m.steel, x, .86, face(1, x, .86).z + .012); }
      for (const s of both) { const p = face(1, s * .66, .93); const g = new X.Group(); g.position.set(s * .69, .965, p.z - .06); g.rotation.y = s * .42; c.root.add(g); add(box(.30, .13, .12), m.black, 0, 0, 0, g); for (const x of [-.09, 0, .09]) { const e = new X.Group(); e.position.set(x, -.012, .064); g.add(e); LAB.lens(add, e, .044, 1); } add(box(.27, .008, .008), c.W, 0, .044, .063, g).castShadow = false; LAB.glow(add, g, [new X.Vector3(-.135, .044, .066), new X.Vector3(0, .044, .066), new X.Vector3(.135, .044, .066)], .022, new X.Vector3(0, 0, 1)); add(box(.32, .025, .16), m.steel, 0, .078, .01, g); }
      for (const s of both) for (let i = 0; i < 4; i++) { const z = 1.86 - i * .065, y = top(s * .31, z).y, o = add(box(.21, .012, .05), m.steel, s * .31, y + .012, z); o.rotation.x = .5; }
      c.plate(0, .78, zf + .10);
      // Windscreen frame, armour over the side glass, steps.
      const F = [[.98, 1.31], [.36, 1.745]]; for (const x of [-.71, 0, .71]) { const k = x ? .06 : .05, o = roofed(add(box(k, .03, .78), m.steel, x * .965, (F[0][1] + F[1][1]) / 2 + .012, (F[0][0] + F[1][0]) / 2)); o.rotation.x = Math.atan2(F[1][1] - F[0][1], F[0][0] - F[1][0]); } roofed(add(box(1.42, .05, .07), m.steel, 0, 1.765, .35)); roofed(add(box(1.48, .05, .06), m.steel, 0, 1.315, .96));
      for (const s of both) {
        const t = (1.64 - 1.2) / .125, X1 = (y) => s * (.925 - (y - 1.20) / t + .012), P = (z0, z1, y0, y1, mat, d = .02) => { const o = roofed(add(box(d, Math.hypot(y1 - y0, X1(y1) - X1(y0)), Math.abs(z1 - z0)), mat, (X1(y0) + X1(y1)) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); o.rotation.z = s * Math.atan(1 / t); return o; };
        P(.02, -.76, 1.30, 1.335, m.steel, .035); P(.60, -.76, 1.605, 1.635, m.steel, .035); P(-.075, -.145, 1.33, 1.61, m.steel, .035); P(-.76, -.82, 1.30, 1.63, m.steel, .035); for (const z of [-.30, -.50]) P(z, z - .02, 1.34, 1.60, m.steel, .03);
        for (const z of [.70, .42, .08]) for (const y of [1.0, 1.20]) { const p = side(s, z, y); bolt(c, m.raw, p.x + s * .004, y, z); } for (const z of [-.22, -.52, -.80]) for (const y of [1.0, 1.20]) { const p = side(s, z, y); bolt(c, m.raw, p.x + s * .004, y, z); }
        for (const z of [.02, -.78]) add(box(.03, .03, .16), m.raw, s * (Math.abs(side(s, z, 1.10).x) + .02), 1.10, z); // handles
        const st = add(box(.16, .04, 1.62), m.steel, s * 1.03, .50, .02); st.castShadow = true; for (const z of [-.6, 0, .6]) { const b = add(box(.22, .03, .05), m.black, s * .93, .47, z); b.rotation.z = s * .3; }
        const mz = .80, mir = add(box(.06, .24, .17), m.black, s * 1.17, 1.38, mz); mir.rotation.y = s * .15; add(box(.05, .20, .006), m.lens, s * 1.17, 1.38, mz - .088); tube(c, m.steel, [[s * .93, 1.28, mz + .02], [s * 1.06, 1.30, mz + .02], [s * 1.15, 1.34, mz]], .016);
      }
      // On the roof: a rack with lamps in front. Behind the cab: a roll frame, a spare wheel, cans.
      for (const s of both) roofed(tube(c, m.steel, [[s * .62, 1.80, .30], [s * .62, 1.86, .22], [s * .62, 1.86, -.70], [s * .62, 1.77, -.78]], .022)); for (const z of [.20, -.25, -.68]) roofed(add(box(1.24, .03, .035), m.steel, 0, 1.86, z)); for (let i = 0; i < 4; i++) lamp(c, (i - 1.5) * .30, 1.90, .30, .072, c.A2, 1, true);
      tube(c, m.steel, [[-.80, 1.38, -1.12], [-.72, 1.72, -1.12], [-.60, 1.80, -1.12], [.60, 1.80, -1.12], [.72, 1.72, -1.12], [.80, 1.38, -1.12]], .032); for (const s of both) tube(c, m.steel, [[s * .66, 1.76, -1.14], [s * .78, 1.60, -1.62], [s * .84, 1.40, -2.08]], .028);
      { const y = 1.52; add(new X.TorusGeometry(.33, .115, 8, 20).rotateX(PI / 2), m.tyre || (m.tyre = std({ color: 0x050505, roughness: .95, side: X.DoubleSide })), -.18, y - .02, -1.60); add(rod(.23, .10, 12), m.steel, -.18, y - .01, -1.60); add(rod(.06, .16, 8), m.raw, -.18, y + .02, -1.60); }
      for (const z of [-1.42, -1.76]) can(c, .48, 1.40, z); add(box(.62, .20, .24), m.canvas, .0, 1.50, -2.10); for (const x of [-.18, .18]) add(box(.03, .21, .25), m.khaki, x, 1.50, -2.10);
      // Tail: bumper, tow bar, lamps in slots, whip aerials.
      const zr = q.zR; add(box(1.76, .20, .16), m.steel, 0, .60, zr - .05); for (const s of both) { const o = add(box(.36, .20, .14), m.steel, s * .95, .60, zr + .09); o.rotation.y = s * .8; add(box(.30, .13, .05), m.black, s * .66, 1.08, zr - .01); for (const y of [1.045, 1.115]) add(box(.25, .03, .012), c.tail, s * .66, y, zr - .038).castShadow = false; add(new X.TorusGeometry(.055, .018, 6, 14).rotateY(PI / 2), m.spring, s * .46, .56, zr - .16); add(new X.CylinderGeometry(.055, .055, .2, 14, 1, true).rotateX(PI / 2), m.alu, s * .70, .44, zr + .02); } add(box(.13, .08, .26), m.raw, 0, .52, zr - .14); c.plate(0, 1.02, zr - .02, true);
      whip(c, -.80, 1.36, -2.12, 1.1); whip(c, .80, 1.36, -2.12, .85);
    },
  };

  // ------------------------------------------------------------------ Mastodon
  const boat = (z, b, wb, yu, yw, ww, ys, ws, yd, wd) => [z, [0, b], [wb, b], [wb + .02, yu], [ww, yw], [ws, ys], [wd, yd], [0, yd]];
  const AX = [2.02, .74, -.62, -1.90];
  SPEC.mastodon = {
    c: 0x0e130a, c2: 0x050604, met: .1, rou: .74, cc: .05, cal: 0x2a2c31, zF: 2.78, zR: -2.80, wf: 2.02, wr: -1.90, axles: AX.map((z) => [z, .90]), R: .45, lug: .33, xf: .90, xr: .90, lift: .40, up: .56, tall: .52, aeroY: .60,
    body: [boat(2.78, .82, .44, .95, 1.0, .70, 1.05, .66, 1.08, .44), boat(2.40, .50, .56, .97, 1.02, .98, 1.13, .92, 1.17, .60), boat(1.40, .40, .62, .99, 1.04, 1.09, 1.36, .90, 1.41, .66), boat(.95, .40, .62, .99, 1.04, 1.10, 1.42, .90, 1.46, .68), boat(-2.36, .42, .62, .99, 1.04, 1.10, 1.46, .90, 1.50, .72), boat(-2.80, .72, .56, .97, 1.02, 1.0, 1.38, .84, 1.42, .66)],
    cabin: [[1.22, [0, 1.36], [.60, 1.36], [.58, 1.42], [.52, 1.44], [0, 1.45]], [.72, [0, 1.36], [.70, 1.36], [.62, 1.72], [.50, 1.79], [0, 1.81]], [-.80, [0, 1.36], [.72, 1.36], [.62, 1.74], [.50, 1.81], [0, 1.83]], [-1.24, [0, 1.36], [.68, 1.36], [.60, 1.52], [.50, 1.55], [0, 1.56]]],
    cab: { yr: [[1.22, 1.45], [.72, 1.80], [-.1, 1.82], [-.80, 1.83], [-1.24, 1.56]] }, wheel: 'bead', badge: 'M8', plate: 'MASTODON', rim: 0x0a0d07, pipes: 'none',
    zones: {
      polys: [{ v: 'side', to: 'blk', if: 'ax<.70', p: [[-3, .985], [3, .985], [3, .2], [-3, .2]] }, { v: 'top', to: 'hol', if: 'vP.y>.6&&vP.z<-1.3', p: [[.16, -1.52], [.52, -1.52], [.52, -2.02], [.16, -2.02]] }],
      lines: [{ v: 'side', if: 'ax>.72', p: [[1.40, 1.6], [1.40, 1.0]] }, { v: 'side', if: 'ax>.72', p: [[.40, 1.6], [.40, 1.0]] }, { v: 'side', if: 'ax>.72', p: [[-.55, 1.6], [-.55, 1.0]] }, { v: 'side', if: 'ax>.72', p: [[-1.50, 1.6], [-1.50, 1.0]] }, { v: 'top', if: 'vP.y>.6&&vP.z>1.2', p: [[.60, 1.46], [.52, 2.2], [0, 2.24]] }],
    },
    cabZones: {
      polys: [{ v: 'top', to: 'gls', if: 'vP.y>.9', p: [[.06, 1.08], [.52, 1.08], [.48, .84], [.06, .84]] }, ...[[.60, .34], [.18, -.08], [-.24, -.50]].map(([a, b]) => ({ v: 'side', to: 'gls', if: 'ax>.52', p: [[a, 1.70], [b, 1.70], [b, 1.58], [a, 1.58]] }))],
      lines: [{ v: 'side', if: 'ax>.52', p: [[-.70, 1.9], [-.70, 1.3]] }],
    },
    dress(c) {
      const { q, side, top, face, add } = c, m = M(), AY = q.R;
      // Under the sponsons: axles, swing arms, dampers; a dark belly.
      for (const z of AX) { add(rod(.055, 1.7, 8).rotateZ(PI / 2), m.steel, 0, AY, z); for (const s of both) { const a = add(box(.08, .09, .48), m.black, s * .70, AY + .09, z - .22); a.rotation.x = .42; add(rod(.04, .40, 8), m.raw, s * .69, .74, z + .10); } }
      // Skirts: plates hung over the wheels, one for each gap, with bolts; reactive blocks above them.
      for (const s of both) {
        for (let i = 0; i < 3; i++) { const z = (AX[i] + AX[i + 1]) / 2, sh = new X.Shape(); [[-.34, 0], [.34, 0], [.14, -.24], [-.14, -.24]].forEach(([a, b], k) => k ? sh.lineTo(a, b) : sh.moveTo(a, b)); add(new X.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: false }).rotateY(PI / 2), m.steel, s * 1.085 - .015, 1.03, z); for (const u of [-.22, .22]) bolt(c, m.raw, s * 1.105, .985, z + u); }
        const lean = Math.atan2(.20, .42), row = [1.12, .70, .10, -.32, -.95, -1.37].concat([-1.95]); for (const z of row) { const p = side(s, z, 1.23), b = add(box(.075, .26, .36), c.paint, p.x + s * .025, 1.23, z); b.rotation.z = s * lean; for (const u of [-.14, .14]) bolt(c, m.raw, p.x + s * .066, 1.23, z + u); }
        add(box(.05, .035, 4.3), m.raw, s * 1.115, 1.045, -.25); // rub rail
        // Tools along the edge of the deck.
        const Y = (z) => top(s * .82, z).y; if (s > 0) { add(rod(.018, 1.15, 8).rotateX(PI / 2), m.khaki, s * .83, Y(-1.5) + .03, -1.55); add(box(.14, .03, .20), m.black, s * .83, Y(-1) + .035, -.92); } else { add(rod(.026, 1.4, 8).rotateX(PI / 2), m.raw, s * .83, Y(-1.5) + .035, -1.5); } for (const z of [-1.1, -1.9]) add(box(.07, .06, .04), m.black, s * .83, Y(z) + .03, z);
        lamp(c, s * .64, 1.24, 2.30, .075, c.W); lamp(c, s * .82, 1.23, 2.24, .055, c.A2); tube(c, m.steel, [[s * .52, 1.16, 2.36], [s * .52, 1.36, 2.40], [s * .92, 1.34, 2.32], [s * .92, 1.14, 2.28]], .014);
        add(new X.TorusGeometry(.055, .018, 6, 14).rotateY(PI / 2), m.spring, s * .38, .93, 2.84);
        const mir = add(box(.05, .20, .14), m.black, s * 1.02, 1.62, 1.30); mir.rotation.y = s * .2; tube(c, m.steel, [[s * .86, 1.40, 1.34], [s * .95, 1.52, 1.32], [s * 1.0, 1.58, 1.31]], .014);
      }
      // The bow: a trim vane folded against the glacis, tow cable across it.
      { const a = face(1, 0, 1.12), tl = Math.atan2(.24, 1.0), v = add(box(1.10, .035, .62), m.steel, 0, 1.285, 1.92); v.rotation.x = tl; for (const x of [-.42, 0, .42]) { const r = add(box(.05, .06, .60), m.black, x, 1.30, 1.92); r.rotation.x = tl; } c.plate(0, .99, a.z + .42 > 2.8 ? a.z + .03 : 2.805); }
      tube(c, m.raw, [[-.44, .95, 2.86], [-.62, 1.16, 2.50], [-.30, 1.24, 2.36], [.30, 1.24, 2.36], [.62, 1.16, 2.50], [.44, .95, 2.86]], .016);
      add(box(1.20, .05, .24), m.steel, 0, .80, 2.76).rotation.x = -.8;
      // Cabin: steel lids over the glass, hatches, a periscope row, lamps.
      const tilt = Math.atan2(.36, .50); for (const s of both) { const l = roofed(add(box(.50, .025, .16), m.steel, s * .29, 1.80, .79)); l.rotation.x = .12; const b = roofed(add(box(.56, .03, .05), m.steel, s * .29, 1.555, 1.10)); b.rotation.x = tilt; } roofed(add(box(.05, .035, .34), m.steel, 0, 1.68, .94)).rotation.x = tilt;
      for (const s of both) for (const z of [.47, .05, -.37]) { const o = roofed(add(box(.05, .025, .30), m.steel, s * .68, 1.725, z)); o.rotation.z = s * .25; }
      roofed(add(rod(.23, .05, 10), m.steel, .24, 1.845, .36)); roofed(add(box(.07, .03, .12), m.raw, .24, 1.875, .28)); for (let i = 0; i < 5; i++) { const a = -.9 + i * .45; const o = roofed(add(box(.08, .07, .05), m.black, .24 + Math.sin(a) * .28, 1.86, .36 + Math.cos(a) * .28)); o.rotation.y = a; }
      for (let i = 0; i < 2; i++) lamp(c, -.36 + i * .18, 1.88, .66, .062, c.A2, 1, true);
      // Smoke tubes on the cabin's shoulders, exhaust, cans, rolled canvas, a net over the stern.
      for (const s of both) for (let i = 0; i < 3; i++) { const o = roofed(add(rod(.042, .20, 10), m.black, s * (.66 + i * .012), 1.60 + (i % 2) * .02, -.92 - i * .10)); o.rotation.set(.75, 0, s * -.55); }
      add(rod(.075, 1.0, 12).rotateX(PI / 2), m.alu, 0, 1.585, -1.85); add(box(.20, .02, .92), m.raw, 0, 1.68, -1.85); for (let i = 0; i < 7; i++) for (const s of both) add(box(.34, .02, .035), m.steel, s * .34, 1.515, -1.56 - i * .07).rotation.x = .6;
      can(c, .62, 1.44, -2.42, PI / 2); can(c, .24, 1.44, -2.42, PI / 2); add(rod(.11, .72, 10).rotateZ(PI / 2), m.canvas, -.42, 1.58, -2.42); for (const x of [-.62, -.22]) add(rod(.115, .03, 10).rotateZ(PI / 2), m.khaki, x, 1.58, -2.42);
      net(c, top, side);
      const zr = q.zR; add(box(1.24, .62, .05), c.paint, 0, 1.06, zr - .02); for (const s of both) { add(box(.05, .60, .07), m.steel, s * .50, 1.06, zr - .04); add(box(.17, .15, .06), m.black, s * .82, 1.12, zr - .01); for (const y of [1.09, 1.155]) add(box(.12, .035, .012), c.tail, s * .82, y, zr - .045).castShadow = false; add(new X.TorusGeometry(.055, .018, 6, 14).rotateY(PI / 2), m.spring, s * .36, .72, zr - .06); for (const y of [.86, 1.26]) add(rod(.03, .14, 8).rotateZ(PI / 2), m.raw, s * .58, y, zr - .055); } c.plate(0, 1.10, zr - .05, true); add(box(.13, .08, .22), m.raw, 0, .74, zr - .10);
      whip(c, -.70, 1.49, -2.20, 1.25); whip(c, .74, 1.49, -1.30, 1.0);
    },
  };
  /** Camouflage netting: a sagging sheet over the deck's edge, with leaves cut out of its picture. */
  let netM = null;
  function net(c, top, side) {
    if (!netM) { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); let s0 = 7; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647; g.clearRect(0, 0, 256, 256); g.strokeStyle = '#1d2114'; g.lineWidth = 3; for (let i = -256; i < 512; i += 26) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke(); } const L = ['#39422a', '#4a4f30', '#2a301d', '#5a5638', '#333b22']; for (let i = 0; i < 330; i++) { g.fillStyle = L[rnd() * 5 | 0]; const x = rnd() * 256, y = rnd() * 256, a = rnd() * 6.3, r = 7 + rnd() * 11; for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { g.save(); g.translate(x + dx, y + dy); g.rotate(a); g.beginPath(); g.moveTo(-r, 0); g.lineTo(-r * .2, -r * .5); g.lineTo(r, -r * .15); g.lineTo(r * .4, r * .5); g.fill(); g.restore(); } } const t = new X.CanvasTexture(cv); t.encoding = X.sRGBEncoding; t.wrapS = t.wrapT = X.RepeatWrapping; netM = std({ map: t, alphaTest: .4, roughness: 1, side: X.DoubleSide }); }
    for (const s of both) { const nu = 14, nv = 7, z0 = -.98, z1 = -2.52, pos = [], uv = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, z = z0 + (z1 - z0) * u, w = .025 * Math.sin(u * 23 + v * 5) + .02 * Math.sin(u * 9 - v * 11); let p; if (v < .36) { const x = s * (.62 + .30 * v / .36), q0 = top(Math.sign(x) * Math.min(.88, Math.abs(x)), z); p = [x, q0.y + .05 + w, z]; } else { const y = 1.44 - (v - .36) / .64 * (.46 + .07 * Math.sin(u * 14)), q0 = side(s, Math.max(-2.40, z), Math.max(1.06, y)); p = [q0.x + s * (.10 + w), y, z]; } pos.push(...p); uv.push(u * 2.2, v * 1.15); if (i < nu && j < nv) { const o = j * (nu + 1) + i; idx.push(o, o + 1, o + nu + 1, o + 1, o + nu + 2, o + nu + 1); } } const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); c.add(g, netM).castShadow = false; }
  }

  for (const id of ['anvil', 'mastodon']) OWN[id] = assemble;
  // Where the driver's mirrors look from: outside the flares and the netting.
  const MIR = { grudge: [1.12, 1.16, .30], anvil: [1.20, 1.38, .40], mastodon: [1.34, 1.62, .40] };
  for (const id in MIR) B8[id] = () => { const P = LAB.build(id), [x, y, z] = MIR[id]; P.m.userData.mir = [new V3(x, y, z), new V3(-x, y, z)]; return P; };
})();
