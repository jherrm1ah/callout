// How a driver stands on the Drivers screen: a stance and a weapon of their own, eyes on whoever looks. The body moves on RIG's bones,
// GRIP's hands close round the weapon. The same hold works on the outfits' own models (game/src/armour.js).
// Exposes window.HERO {of(id), make(id), hold(root, id, size), warm(id, ms)}.
(() => {
  if (typeof THREE === 'undefined' || !window.RIG || !window.GRIP || !window.HANDS) return;
  const X = THREE, V3 = X.Vector3, Q4 = X.Quaternion, D = DRIVERS, v = (x, y, z) => new V3(x, y, z), clamp = (a, b, c) => Math.min(c, Math.max(b, a)), ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  // Everything is seen from the driver: x to their left, y up, z ahead. s: heights from the shoulders, f: heights from the floor.
  // w: the weapon, at: where the right hand holds it, to: where it points, edge: where its cutting side looks; R, L: how far along the haft the hands are;
  // free: the wrist of a hand that holds nothing, off: the other one of a pair {at, to, edge}; el*: where the elbows point.
  const WAY = {
    ace: { w: 'stormglass', name: 'Stormglass', what: 'Storm sword', at: ['s', -.30, -.20, .25], to: [.36, .66, -.62], edge: [-.6, .7, .2], free: ['h', .255, .05, .05], elR: [-.8, -.8, .1], elL: [1, .1, -.75], turn: [0, -.30, -.03], chest: [-.05, -.06, 0], head: [.13, .32, -.05], hip: .03 },
    nova: { w: 'bloodmoon', name: 'Blood Moon', what: 'War scythe', at: ['f', -.33, 1.10, .06], to: [.02, 1, -.16], edge: [1, 0, -.12], R: .36, free: ['h', .25, .06, .04], elR: [-1, -.5, -.5], elL: [1, .1, -.75], turn: [0, .26, .05], chest: [-.04, .08, -.03], head: [.12, -.32, .06], hip: -.035 },
    blaze: { w: 'sunbreaker', name: 'Sunbreaker', what: 'Great axe', at: ['s', -.30, -.27, .25], to: [.10, .82, -.56], edge: [-1, .1, 0], free: ['h', .31, -.06, .08], fist: 1, elR: [-.9, -.8, .1], elL: [1, 0, -.5], turn: [0, .22, 0], chest: [-.09, .10, 0], head: [.17, -.29, .03], hip: 0 },
    yuki: { w: 'fourleaf', name: 'Four Leaf', what: 'Long katana', at: ['s', -.23, .03, .27], to: [.66, -.44, .46], edge: [0, -1, 0], free: ['h', .25, .05, .03], elR: [-1, .15, -.3], elL: [1, .1, -.75], turn: [0, -.30, .03], chest: [.02, -.12, .02], head: [.13, .40, -.05], hip: .035 },
    bear: { w: 'hammer', name: 'Old Thunder', what: 'War hammer', at: ['h', -.19, .12, .27], to: [.62, .77, -.02], edge: [1, -.6, 0], R: -.04, L: .30, elR: [-1, -.5, -.4], elL: [1, -.6, -.1], turn: [0, .16, 0], chest: [-.03, .06, 0], head: [.17, -.20, -.05], hip: -.02, x: -.10 },
    zuri: { w: 'deadlock', name: 'Deadlock', what: 'Chained sickles', at: ['s', -.20, -.26, .29], to: [-.32, .93, .05], edge: [1, .2, .5], off: { at: ['s', .20, -.27, .24], to: [.32, .93, .05], edge: [-1, .2, .5] }, elR: [-.8, -1, -.2], elL: [.8, -1, -.2], turn: [0, -.10, 0], chest: [-.05, 0, 0], head: [.15, .10, .04], hip: .025 },
  };
  const of = (id) => WAY[id] || WAY.ace;

  // ---------------------------------------------------------------- Bear's hammer
  function hammer() {
    const g = new X.Group(), S = HANDS.tools.surfaces(), m = (c, me, ro, o) => new X.MeshStandardMaterial(Object.assign({ color: new X.Color(c).convertSRGBToLinear(), metalness: me, roughness: ro, roughnessMap: S.grain || null, envMapIntensity: 1.5 }, o)), iron = m(0x6c7076, .9, .62), dark = m(0x23262b, .85, .6), brass = m(0xe0982c, .95, .36), hide = m(0x6a2a18, 0, .8);
    const put = (geo, mat, y = 0, z = 0) => { const o = new X.Mesh(geo, mat); o.position.set(0, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; }, rod = (a, b, z0, z1, mat, n = 18) => put(new X.CylinderGeometry(b, a, z1 - z0, n).rotateX(Math.PI / 2), mat, 0, (z0 + z1) / 2);
    rod(.0165, .0165, -.40, .66, dark); rod(.0205, .0200, -.36, -.10, hide); rod(.0205, .0200, .06, .34, hide); for (let i = 0; i < 13; i++) for (const z0 of [-.355, .065]) put(new X.TorusGeometry(.0205, .0022, 6, 20), hide, 0, z0 + i * .0205); for (const z of [-.37, -.09, .05, .35, .47, .585]) rod(.024, .024, z - .009, z + .009, brass); rod(.018, .030, -.455, -.40, iron, 8); rod(.006, .018, -.49, -.455, iron, 8);
    // The head lies across the haft: black stone with fire in its cracks, held in bands of gold, a steel face at either end.
    const F = window.EMBER, Z = .735, shaft = g.children.length, gold = m(0xe0982c, .95, .32, { envMapIntensity: 1.9 }), steel = m(0xb4b9c0, .95, .30, { envMapIntensity: 1.9 }), stone = F ? F.rock(new X.Color(0x4a4442).convertSRGBToLinear(), [1.5, .30, .03], 1.7, { metalness: .3, roughness: .62, envMapIntensity: .8 }) : dark;
    /** An eight-sided block from y = a to b, r wide, q high; its two ends cut in to k. */
    const block = (r, a, b, k, mat, q = r, cut = .012) => { if (a > b) [a, b] = [b, a]; const p = [], P = [], U = [], n = new X.Vector3(), A = new X.Vector3(), B = new X.Vector3(); for (let i = 0; i < 8; i++) { const an = Math.PI / 8 + i * Math.PI / 4; p.push([Math.cos(an) * r * 1.082, Math.sin(an) * q * 1.082]); }
      const ring = [[a, k], [a + cut, 1], [b - cut, 1], [b, k]], at = (j, i) => [p[i % 8][0] * ring[j][1], ring[j][0], p[i % 8][1] * ring[j][1]], tri = (a, b, c) => { n.crossVectors(A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]), B.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])); const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z); for (const v of [a, b, c]) { P.push(...v); U.push((x >= z ? v[2] : v[0]) * 5.2 + .3, (y > x && y > z ? v[2] : v[1]) * 5.2 + .1); } };
      for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) { const c = at(j, i), d = at(j, i + 1), e = at(j + 1, i + 1), f = at(j + 1, i); tri(c, e, d); tri(c, f, e); } for (let i = 1; i < 7; i++) { tri(at(0, 0), at(0, i), at(0, i + 1)); tri(at(3, 0), at(3, i + 1), at(3, i)); }
      const G = new X.BufferGeometry(); G.setAttribute('position', new X.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new X.Float32BufferAttribute(U, 2)); G.computeVertexNormals(); return put(G, mat, 0, Z); };
    block(.060, -.075, .075, .95, stone);
    for (const e of [-1, 1]) { block(.069, e * .056, e * .070, .94, gold, .069, .004); block(.074, e * .066, e * .158, .90, stone, .080); block(.080, e * .146, e * .160, .95, gold, .086, .004); block(.077, e * .156, e * .186, .84, steel, .083, .014); }
    // Straps of gold from band to band, and a burning eye in the middle of either side.
    for (const sx of [-1, 1]) { for (const e of [-1, 1]) { const o = put(new X.BoxGeometry(.006, .094, .012), gold, e * .108, Z); o.position.x = sx * .0745; for (const y of [.078, .138]) { const b = put(new X.SphereGeometry(.0075, 10, 8), steel, e * y, Z); b.position.x = sx * .0775; } }
      const r1 = put(new X.TorusGeometry(.040, .0085, 10, 28).rotateY(Math.PI / 2), gold, 0, Z); r1.position.x = sx * .060; if (F) { const c = F.core(.032, 'fire'); c.position.set(sx * .056, 0, Z); g.add(c); } }
    // The beak on top and two horns that sweep back from it.
    const horn = (pts, r, mat) => put(F ? F.horn(pts, r, .002, 14, 7, .8) : new X.BufferGeometry(), mat);
    rod(.030, .040, .60, .682, gold, 8); rod(.044, .028, .790, .812, gold, 8); horn([[0, 0, .80], [0, .010, .86], [0, .034, .925]], .024, steel); for (const e of [-1, 1]) horn([[0, e * .10, Z + .070], [0, e * .125, Z + .115], [0, e * .165, Z + .140]], .015, gold);
    if (F) { const c = F.core(.019, 'fire'); c.position.set(0, 0, -.470); g.add(c); const L = [], q = (k) => { const v = Math.sin(k * 78.233 + 4.1) * 43758.5453; return v - Math.floor(v); }; for (let i = 0; i < 16; i++) { const y = -.15 + .30 * (i + q(i)) / 16, x = (q(i + 40) - .5) * .11, h = .05 + .09 * q(i + 80) * q(i + 81); L.push([x, y, Z + .055, h * .15, y * .25, h, .030 + .024 * q(i + 9)]); } g.add(F.flames(L, 'fire')); }
    // The clock of the fire is wound by a Mythic car; with none about, the hammer winds it itself.
    if (F) { let t = 0, at = -1; g.children[shaft].onBeforeRender = () => { const n = performance.now(); if (F.T.value === at) F.tick(Math.min(.05, (n - t) / 1000), 0); at = F.T.value; t = n; }; }
    const H = new X.Group(), k = .86; for (const o of g.children.slice(shaft)) H.add(o); H.scale.setScalar(k); H.position.z = Z * (1 - k); g.add(H);
    g.userData = { id: 'sunbreaker', hold: { R: [0, 0, -.24], L: [0, 0, .20], base: [0, 0, .4], muz: [0, 0, .8], len: [-.49, .93] } }; g.traverse((o) => { o.frustumCulled = false; }); return g;
  }
  /** Works on the weapon's picture for `ms`; true once it can be made without a pause. */
  const warm = (id, ms = 7) => { const w = of(id).w; return w === 'hammer' || !window.FORGE || FORGE.warm(w, ms); };
  const model = (id) => { const c = of(id), g = c.w === 'hammer' ? hammer() : HANDS.make(c.w, null, true, {}), H = g.userData.hold; if (c.R != null) H.R = [0, 0, c.R]; if (c.L != null) H.L = [0, 0, c.L]; if (H.twin) { H.L = [0, 0, 0]; } return g; };

  const M = new X.Matrix4(), m1 = new X.Matrix4(), q1 = new Q4(), q2 = new Q4(), a = v(0, 0, 0), b = v(0, 0, 0), c0 = v(0, 0, 0), ONE = v(1, 1, 1);
  /** A turn from where it points and where its cutting side (-y) looks. */
  function aim(to, edge, out) { a.fromArray(to).normalize(); b.fromArray(edge).negate(); b.addScaledVector(a, -b.dot(a)).normalize(); c0.crossVectors(b, a); return out.setFromRotationMatrix(M.makeBasis(c0, b, a)); }
  /**
   * The weapon and both hands, in `root`. o: {size of the hands, H (hips), S (shoulders): heights above the floor, len: of an arm, wide: further out on a bulky outfit}.
   * step(dt, up) moves them on and gives {R, L}: where the wrists are; up(side, out) says where that arm begins.
   */
  function hold(root, id, o) {
    const c = o.show ? SHOWPIECE.WAY : of(id), y0 = { s: o.S, h: o.H, f: 0 }, w = o.wide || 0, spot = (p, out) => out.set(p[1] + Math.sign(p[1]) * w * .55, y0[p[0]] + p[2] * (p[0] === 'f' ? o.S / 1.45 : 1) + (p[0] === 's' ? w * .8 : 0), p[3] + w), P = v(0, 0, 0), Q = new Q4(), pB = v(0, 0, 0), qB = new Q4(), low = new Q4(); let t = 0; const out = { R: v(0, 0, 0), L: v(0, 0, 0), ready: false, k: 0, dress, again() { t = 0; } }, free = {};
    for (const s of ['R', 'L']) { free[s] = GRIP.slack(GRIP.hand(s, id, { scale: o.size })); root.add(free[s].g); } let gun = null, grip = null, T = 0;
    function dress() { for (const s of ['R', 'L']) { const m = D.palm(id, s).mat; free[s].m.material = m; if (grip) grip.hands[s].m.material = m; } }
    /** A hand by the side or on the hip: where the fingers and the palm look. */
    function rest(s, p, on) { const q = s === 'L' ? 1 : -1, g = free[s].g; g.position.copy(p); a.set(q * .10, -1, .16).lerp(c0.set(-q * .62, -.45, .66), on).normalize(); b.set(-q, -.08, -.30).lerp(M4b.set(-q * .55, -.15, -.80), on); b.addScaledVector(a, -b.dot(a)).normalize(); c0.crossVectors(b, a); g.quaternion.setFromRotationMatrix(M.makeBasis(a, c0, b)); }
    const M4b = v(0, 0, 0), side = v(0, 0, 0);
    out.step = (dt, up) => {
      T += dt; if (!gun && (o.show ? SHOWPIECE.ready() : warm(id, dt ? 7 : 1e9))) { gun = o.show ? SHOWPIECE.make(true) : model(id); root.add(gun); grip = GRIP.pair(root, gun, { id, size: o.size, scale: 1, span: .3 }); out.ready = true; out.gun = gun; } if (gun) t += dt; const k = out.k = ease(t / .62), br = Math.sin(T * 1.7);
      if (gun) {
        // It comes up from below, the point last, and then moves with the breath.
        spot(c.at, P); P.x += (out.sway || 0) * .8; P.y += br * .0035 - (1 - k) * .30; P.z += (1 - k) * .10; aim(c.to, c.edge, Q); low.setFromAxisAngle(a.set(1, 0, 0), (1 - k) * 1.3 + br * .006); Q.premultiply(low); gun.position.copy(P); gun.quaternion.copy(Q); const H = gun.userData.hold; b.fromArray(H.R).applyQuaternion(Q); gun.position.sub(b); gun.updateMatrix(); m1.copy(gun.matrix);
        if (H.twin && c.off) { spot(c.off.at, pB); pB.x += (out.sway || 0) * .8; pB.y += br * .0035 - (1 - k) * .30; pB.z += (1 - k) * .10; aim(c.off.to, c.off.edge, qB).premultiply(low); const inv = new X.Matrix4().copy(m1).invert(), f = H.twin.off; f.position.copy(pB).applyMatrix4(inv); f.quaternion.copy(q2.copy(gun.quaternion).invert().multiply(qB)); f.updateMatrix(); H.twin.hang(inv, gun.position, gun.quaternion, pB, qB, br * .02); }
        gun.updateMatrixWorld(true); grip.tick(dt || 1, { hot: 0, open: 0 }, (s, e) => { up(s, e); e.x *= 1.35; e.y -= .26; e.z -= .04; }, m1); out.R.copy(grip.R.p); out.L.copy(grip.L.p);
      }
      const both = gun && (!c.free); for (const s of ['R', 'L']) {
        const idle = !gun || s === 'L' && !both, q = s === 'L' ? 1 : -1; free[s].g.visible = !!idle; if (grip) grip.hands[s].g.visible = !idle; if (!idle) continue;
        up(s, side); side.x += q * (o.len * .24 + w * .5); side.y -= o.len * .93; side.z += o.len * .10; let on = 0; if (s === 'L' && c.free) { on = c.fist ? 0 : k; side.lerp(spot(c.free, a), k); } rest(s, side, on); out[s].copy(side);
      }
      return out;
    };
    return out;
  }

  /** How much each of them moves while they stand in the menu (1: as recorded, for a big calm picture). */
  const STILL = { ace: 1, nova: .55, blaze: .75, yuki: 1.2, bear: .7, zuri: .9 };
  const STERN = { ace: .72, yuki: .3, bear: .8 };
  /** A hard look: the lids come down over the eyes, the brows go down and together, the corners of the mouth with them. `head` holds the parts of the head, J the joints of the same figure. */
  function stern(head, J, k = 1) {
    const E = [J.eyeL, J.eyeR], g = (x, m, s) => Math.exp(-(((x - m) / s) ** 2)), up = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }; let r = .0125; head.traverse((o) => { if (o.name === 'eye') { r = o.geometry.parameters.radius; } });
    head.traverse((o) => {
      const P = o.isMesh && o.name !== 'eye' && o.geometry.attributes.position; if (!P || o.geometry.userData.stern) return; o.geometry.userData.stern = 1; const a = P.array;
      for (let i = 0; i < a.length; i += 3) for (const e of E) {
        const q = e.x > 0 ? 1 : -1, x = (a[i] - e.x) * q, y = a[i + 1] - e.y, z = a[i + 2] - e.z; if (x < -.032 || x > .034 || y > .045 || y < -.09 || z < -.012) continue;      // x: out towards the temple
        let dy = 0, dz = 0; if (y > -.03) {
          const lid = up(-.002, .0035, y) * (1 - up(.006, .017, y)) * g(x, 0, .015); dy -= lid * .0030; dy += up(-.0125, -.0045, y) * (1 - up(-.0035, .001, y)) * g(x, 0, .014) * .0011;
          const brow = up(.009, .017, y) * (1 - up(.026, .044, y)), inn = 1 - up(-.022, .012, x); dy -= brow * (.0016 + .0040 * inn - .0016 * up(.008, .026, x)); dz += brow * inn * .0012; a[i] -= brow * inn * .0012 * q;
        } dy *= k; a[i + 1] += dy; a[i + 2] += dz * k; if (dy && Math.abs(x) < r && Math.abs(y) < r) { const Y = y + dy, d = Math.hypot(x, Y, z), m = r + .0006; if (z > 0 && d < m) a[i + 2] = e.z + Math.sqrt(Math.max(0, m * m - x * x - Y * Y)); }
      }
      P.needsUpdate = true;
    });
  }
  /** The driver in a race suit or the team's colours, with their own weapon, or `show`: with the piece on display. Gives a group: soles at y 0, looking along +z. userData {tick(dt), dress(q), y, F}. */
  function make(id, show) {
    const g = new X.Group(), F = D.figure(id, { hero: 1, suit: D.of(id).suit }), r = (stern(F.g, F.J, STERN[id]), RIG.make(F, g)), c = show ? SHOWPIECE.WAY : of(id), R = r.rest, H = R.hips.y, size = r.J.wristR.distanceTo(r.J.fingR) / D.palm(id, 'R').size, cuffs = {}, eyes = []; if (window.ARMOUR) ARMOUR.trim(r.B.head, r.J.neck.clone().sub(R.head)); r.B.head.traverse((o) => { if (o.name === 'eye') eyes.push(o); });
    if (window.KIT) KIT.wear(r, { vest: true, only: true }); RIG.sleeves(r); const sleeve = () => { for (const s of ['L', 'R']) { if (cuffs[s]) r.B['lo' + s].remove(cuffs[s]); r.B['lo' + s].add(cuffs[s] = GRIP.cuff(id, R['ha' + s].clone().sub(R['lo' + s]), size)); } }; sleeve();
    const h = hold(g, id, { size, H, S: R.upL.y, len: r.len.aL + r.len.bL, show }), hx = Math.abs(R.thL.x), fy = R.foL.y, inv = new X.Matrix4(), t0 = (DRIVERS.CAST.findIndex((e) => e.id === id) + 1) * 3.7, sd = {}; let T = 0, wears; const up = (s, o) => { o.setFromMatrixPosition(r.B['up' + s].matrixWorld).applyMatrix4(inv); };
    function pose(k) {
      const br = Math.sin(T * 1.7), m = STANDING.at(T + t0, sd), q = k * (STILL[id] || .8), sw = m.x * .55 * q, n = (p, e = 1) => p.map((x) => x * k * e); const turn = n(c.turn), chest = n(c.chest), head = n(c.head); const Hy = clamp(m.Hy * .35 * q, -.08, .08), Cy = clamp(m.Cy * .4 * q, -.12, .12); turn[1] += Hy; turn[2] += clamp(m.Hr * .7 * q, -.07, .07); chest[0] += br * .012 + clamp(m.Cp * .15 * q, -.03, .04); chest[1] += Cy - Hy; chest[2] = (chest[2] || 0) + clamp((m.Cr - m.Hr) * .4 * q, -.05, .05); head[0] += clamp(m.Np * .2 * q, -.05, .07) - br * .008; head[1] += clamp(m.Ny * .38 * q, -.30, .30) - Cy * .8; head[2] = (head[2] || 0) + clamp(m.Nr * .2 * q, -.06, .06); h.sway = sw;
      return { hips: [c.hip * k + sw, H - .014 * k, m.z * .3 * q], turn, chest, head, foL: [hx * (1 + .75 * k), fy, .05 * k], foR: [-hx * (1 + .75 * k), fy, -.05 * k], knL: [.25, .3, 1], knR: [-.25, .3, 1], fL: [0, .30, 0], fR: [0, -.34, 0], elL: c.elL, elR: c.elR, haL: h.L.toArray(), haR: h.R.toArray() };
    }
    function tick(dt) { T += dt; inv.copy(g.matrixWorld).invert(); h.step(dt, up); RIG.solve(r, pose(h.k)); g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert(); for (const e of eyes) e.rotation.set(-c.head[0] * h.k * .9, 0, 0); }
    const dress = (q) => { const k = q ? q.id : ''; if (wears === k) return; wears = k; F.dress(q); h.dress(); sleeve(); };
    g.traverse((o) => { o.frustumCulled = false; }); g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert(); h.R.set(R.haR.x, R.haR.y, R.haR.z); h.L.set(R.haL.x, R.haL.y, R.haL.z); RIG.solve(r, pose(0)); g.updateMatrixWorld(true); g.userData = { tick, dress, y: F.y, F, hold: h, id }; tick(0.0001); return g;
  }
  window.HERO = { WAY, STERN, stern, of, make, hold, warm };
})();
