// Last Protocol, what stands in the field: the field station with the data, the hard cases, the generators the charges go on, the hostages in a wreck and the papers left in others, the ring on the ground at
// the way out, green smoke, and the helicopter that comes for the squad. shared/protocol.js decides; this only draws. Exposes window.RAIDVIEW.
(() => {
  if (!window.THREE || !window.PROTOCOL || !window.RIFTWORLD) return;
  const X = THREE, WD = RIFTWORLD, PI = Math.PI; let root = null, all = null, set = [], exit = null, bird = null, glow = null, lost = [];
  const std = (color, roughness, metalness, more) => new X.MeshStandardMaterial(Object.assign({ color, roughness, metalness }, more));
  let M0 = null; const mats = () => M0 || (M0 = { olive: std(0x4a5140, .62, .35), dark: std(0x1d2125, .55, .5), steel: std(0x8b9298, .38, .8), cover: std(0x6b6f5c, .9, .05), orange: std(0xc25a1c, .55, .2), burnt: std(0x14110f, .95, .1), screen: std(0x0a1418, .3, .1, { emissive: 0x3fd0ff, emissiveIntensity: .9 }), lamp: std(0x200808, .4, .1, { emissive: 0xff3a22, emissiveIntensity: 1.6 }) });
  const box = (g, m, w, h, d, x, y, z, ry = 0, rz = 0) => { const o = new X.Mesh(new X.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(0, ry, rz); g.add(o); return o; }, tube = (g, m, r, h, x, y, z, rx = 0, rz = 0, r2 = r) => { const o = new X.Mesh(new X.CylinderGeometry(r2, r, h, 12), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; };
  const shine = () => { if (glow) return glow; const e = document.createElement('canvas'); e.width = e.height = 64; const q = e.getContext('2d'), f = q.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, '#fff'); f.addColorStop(.25, '#ffffff90'); f.addColorStop(1, '#fff0'); q.fillStyle = f; q.fillRect(0, 0, 64, 64); return glow = new X.CanvasTexture(e); };
  const lamp = (g, c, s, x, y, z) => { const o = new X.Sprite(new X.SpriteMaterial({ map: shine(), color: c, blending: X.AdditiveBlending, depthWrite: false, transparent: true })); o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); return o; };
  /** A thin line on the ground that follows it. */
  function ring(x, z, r, c, wide = .35) {
    const soft = !WD.paved(x, z);
    const n = 72, P = [], I = []; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2; for (const d of [r - wide, r]) { const px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; P.push(px, WD.floor(WD.world, px, pz, 400).y + (soft ? .24 : .09), pz); } if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new X.Mesh(g, new X.MeshBasicMaterial({ color: c, transparent: true, opacity: .8, side: X.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.renderOrder = 2; return m;
  }
  /** Two racks under a field cover with a screen and a mast. */
  function station() {
    const m = mats(), g = new X.Group(); box(g, m.dark, 2.3, .16, 1.3, 0, .08, 0); for (const x of [-.56, .56]) { box(g, m.olive, 1.02, 1.5, .95, x, .9, 0); box(g, m.dark, .86, 1.3, .04, x, .92, .49); for (let k = 0; k < 5; k++) box(g, k % 2 ? m.steel : m.olive, .76, .14, .03, x, .44 + k * .23, .52); } box(g, m.dark, 2.24, .07, 1.2, 0, 1.69, .03, 0); box(g, m.cover, 2.2, .07, 1.05, 0, 1.75, -.04);
    const s = box(g, m.screen, .62, .38, .03, -.56, 1.28, .55); s.name = 'screen'; box(g, m.dark, .74, .5, .05, -.56, 1.28, .525); box(g, m.steel, .7, .05, .34, .56, .78, .68); tube(g, m.steel, .045, 4.6, 1.3, 2.3, -.4, 0, 0, .025); for (const y of [3.1, 3.7, 4.2]) box(g, m.steel, .9 - (y - 3) * .3, .03, .03, 1.3, y, -.4); tube(g, m.dark, .3, .1, 1.3, 2.7, -.18, 1.2, 0, .1); for (const a of [.6, 2.7, 4.8]) { const o = tube(g, m.steel, .02, 2.6, 1.3 + Math.sin(a) * .6, 1.1, -.4 + Math.cos(a) * .6); o.rotation.set(-Math.cos(a) * .5, 0, Math.sin(a) * .5); }
    const l = lamp(g, 0xff3a22, .9, 1.3, 4.66, -.4); return { g, tick(t, q, k) { l.material.opacity = Math.sin(t * 4) > .2 ? 1 : .1; l.material.color.setHex(k.done ? 0x4dff88 : 0xff3a22); s.material.emissiveIntensity = .75 + .25 * Math.sin(t * 13) * (k.on ? 1 : .2); } };
  }
  /** A hard case with latches and a strap. */
  function hard() { const m = mats(), g = new X.Group(); box(g, m.olive, 1.35, .3, .85, 0, .2, 0); box(g, m.olive, 1.35, .24, .85, 0, .49, 0); box(g, m.dark, 1.37, .035, .87, 0, .36, 0); for (const x of [-.4, .4]) { box(g, m.orange, .1, .57, .88, x, .33, 0); box(g, m.steel, .13, .12, .04, x, .36, .45); } for (const x of [-.65, .65]) for (const z of [-.4, .4]) box(g, m.dark, .1, .6, .1, x, .32, z); box(g, m.dark, .34, .05, .05, 0, .42, .47); box(g, m.cover, 1.1, .03, .6, 0, .625, -.06); return { g, tick(t, q) { g.visible = !q.done; } }; }
  /** A generator with its tank: the charge sits on its side once it is there, then nothing much is left of it. */
  function engine() {
    const m = mats(), g = new X.Group(), b = new X.Group(); g.add(b); box(b, m.dark, 2.5, .16, 1.25, 0, .12, 0); box(b, m.olive, 1.5, 1.15, 1.08, -.4, .78, 0); for (let k = 0; k < 6; k++) box(b, m.dark, .95, .06, .02, -.4, .5 + k * .12, .55); const t = tube(b, m.orange, .42, 1.05, .82, .68, 0, PI / 2); t.scale.set(1, 1, 1); for (const z of [-.3, .3]) tube(b, m.steel, .435, .05, .82, .68, z, PI / 2); tube(b, m.steel, .07, .75, -.85, 1.7, -.3); tube(b, m.dark, .09, .16, -.85, 2.1, -.3); box(b, m.cover, 1.4, .06, 1, -.4, 1.38, 0); box(b, m.steel, .3, .36, .04, .12, 1, .56);
    const c = new X.Group(); box(c, m.dark, .34, .24, .12, 0, 0, 0); box(c, m.lamp, .06, .04, .02, .1, .06, .07); const l = lamp(c, 0xff3a22, .7, .1, .06, .12); c.position.set(-.4, .95, .62); c.visible = false; g.add(c); let gone = false;
    return { g, boom() { gone = true; c.visible = false; b.traverse((o) => { if (o.isMesh) o.material = m.burnt; }); b.scale.set(1, .55, 1); b.rotation.set(.06, 0, -.09); }, tick(n, q) { if (gone) return; c.visible = q.done || q.on; l.material.opacity = Math.sin(n * (q.done ? 16 : 7)) > 0 ? 1 : .08; } };
  }
  /** What was left on the locker inside: a field computer, open, and folders beside it. */
  function papers() {
    const m = mats(), g = new X.Group(), k = new X.Group(); g.add(k); box(k, m.dark, .46, .05, .34, 0, .03, 0); const s = box(k, m.dark, .46, .32, .03, 0, .2, .18); s.rotation.x = .25; const e = box(k, m.screen, .4, .26, .012, 0, .2, .158); e.rotation.x = .25; box(k, m.steel, .36, .008, .16, 0, .059, .02); for (const [x, y, r] of [[-.4, .02, .2], [-.39, .045, -.1]]) box(k, m.cover, .22, .022, .31, x, y, 0, r); box(k, m.orange, .05, .026, .32, -.39, .047, 0, -.1); const l = lamp(k, 0x5ad4ff, .8, 0, .24, .1);
    return { g, tick(t, q) { k.visible = !q.done; l.material.opacity = .45 + .25 * Math.sin(t * 3); } };
  }

  // ------------------------------------------------------------------ the people held in a wreck: on their knees with their hands behind them, then out of the door and into the car
  const CLOTH = [{ a: 0x59605c, b: 0x2b2e2f, c: 0x44493f, d: 0x44493f, no: '' }, { a: 0x6b6352, b: 0x2f2b25, c: 0x4c463a, d: 0x4c463a, no: '' }, { a: 0x3c4a59, b: 0x24282d, c: 0x343d47, d: 0x343d47, no: '' }];
  const mixA = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), soft = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
  function captive(id, n) {
    const g = new X.Group(), F = DRIVERS.figure(id, { hero: 1, suit: CLOTH[n % 3] }), r = RIG.make(F, g), R = r.rest, size = r.J.wristR.distanceTo(r.J.fingR) / DRIVERS.palm(id, 'R').size, fy = R.foL.y, H = R.hips.y, hx = Math.abs(R.thL.x), c = r.len.cL, leg = c + r.len.dL, inv = new X.Matrix4(), m4 = new X.Matrix4(), a = new X.Vector3(), b = new X.Vector3(), q = new X.Vector3(); if (window.ARMOUR) ARMOUR.trim(r.B.head, r.J.neck.clone().sub(R.head));
    RIG.sleeves(r); for (const s of ['L', 'R']) r.B['lo' + s].add(GRIP.cuff(id, R['ha' + s].clone().sub(R['lo' + s]), size)); const had = new Set(g.children), h = HERO.hold(g, id, { size, len: r.len.aL + r.len.bL, rest: 'back' }), bound = g.children.filter((e) => !had.has(e)), free = {}; for (const s of ['L', 'R']) { free[s] = GRIP.slack(GRIP.hand(s, id, { scale: size }), .8); free[s].g.visible = false; g.add(free[s].g); }
    const up = (s, o) => o.setFromMatrixPosition(r.B['up' + s].matrixWorld).applyMatrix4(inv), kn = fy * .8 + .02, D = r.len.dL; let T = n * 2.3, ph = n;
    /** up1: 0 on the knees, 1 standing; v: how fast it runs; look: the head comes up. */
    function pose(dt, up1, v, look) {
      T += dt; const br = Math.sin(T * 2.1), run = Math.min(1, v / 3), k = soft(up1); ph += dt * (1.1 + v * .32) * run * 6.283 * 1.05; const s1 = Math.sin(ph), leg1 = (p) => [.34 * run * Math.cos(p), fy + Math.max(0, -Math.sin(p)) * .30 * run], A = leg1(ph), B = leg1(ph + PI), hipK = [0, kn + c * .74, c * -.02], z0 = c * .64;
      const po = { hips: mixA(hipK, [0, H - .02 - .035 * run + Math.abs(Math.cos(ph)) * .05 * run, 0], k), turn: mixA([.10, 0, 0], [.13 * run, s1 * .12 * run, 0], k), chest: mixA([.30 - .14 * look + br * .02, Math.sin(T * .7 + n) * .05, 0], [.12 * run + br * .012, -s1 * .22 * run, 0], k), head: mixA([.42 - .62 * look, Math.sin(T * .43 + n * 2) * .16 * (1 - look), 0], [-.10 * run, s1 * .1 * run, 0], k),
        foL: mixA([hx * 1.15, fy + .02, z0 - D * .98], [hx * .85, A[1], A[0]], k), foR: mixA([-hx * 1.15, fy + .02, z0 - D * .98], [-hx * .85, B[1], B[0]], k), knL: [.25 * (1 - k) + .08, .1 + .2 * k, 1], knR: [-.25 * (1 - k) - .08, .1 + .2 * k, 1], fL: [(1 - k) * 1.25 + k * Math.max(-.3, Math.min(.8, -A[0] * 1.6)), 0, 0], fR: [(1 - k) * 1.25 + k * Math.max(-.3, Math.min(.8, -B[0] * 1.6)), 0, 0] };
      const loose = up1 > .02; for (const e of bound) e.visible = !loose; for (const s of ['L', 'R']) free[s].g.visible = loose;
      if (!loose) { RIG.solve(r, Object.assign(po, { haL: h.L.toArray(), haR: h.R.toArray(), elL: h.el.L, elR: h.el.R })); g.updateWorldMatrix(true, true); inv.copy(g.matrixWorld).invert(); h.step(dt, up); po.haL = h.L.toArray(); po.haR = h.R.toArray(); }
      else { inv.copy(g.matrixWorld).invert(); for (const s of ['L', 'R']) { const e = s === 'L' ? 1 : -1, w = (s === 'L' ? -1 : 1) * Math.cos(ph) * run; up(s, q); const p = [q.x + e * (.05 - .03 * run), q.y - (r.len.aL + r.len.bL) * (.93 - .30 * run) + w * .10, q.z + .04 + .16 * run + w * .24]; po['ha' + s] = p; po['el' + s] = [e * .35, -.4, -1]; a.set(-e * .12, run * (.1 + w * .3) - (1 - run) * 1, run + .08).normalize(); b.set(-e, 0, 0); b.addScaledVector(a, -b.dot(a)).normalize(); q.crossVectors(b, a); free[s].g.position.set(...p); free[s].g.quaternion.setFromRotationMatrix(m4.makeBasis(a, q, b)); } }
      RIG.solve(r, po);
    }
    g.traverse((o) => { o.frustumCulled = false; if (o.isMesh) o.castShadow = true; }); g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert(); for (let i = 0; i < 3; i++) pose(.01, 0, 0, 0); return { g, pose };
  }
  let people = [];
  /** Everybody held in the wreck of the rescue task. */
  function held(r, sim) {
    const t = sim.raid.tasks.find((q) => q.k === 'rescue'); if (!t || !window.HERO || !window.GRIP) return; const used = [DRIVERS.me.sel].concat(sim.cars.filter((c) => c.mate && c.look).map((c) => c.look.split('.')[0])), L = DRIVERS.CAST.map((c) => c.id), cast = L.filter((i) => !used.includes(i)).concat(L.filter((i) => used.includes(i) && i !== DRIVERS.me.sel));
    t.spots.forEach((q, n) => { try { const p = captive(cast[n], n), hl = sim.w.halls[q.hall], o = hl.seats[n]; p.g.position.set(q.x, q.y, q.z); p.ry = hl.ry - Math.sign(o.u) * PI / 2 + PI * 0; p.g.rotation.y = p.ry; p.g.visible = false; all.add(p.g); people.push(Object.assign(p, { q, hl, o, n, up: 0, v: 0, at: 0, look: 0, x: q.x, z: q.z, y: q.y, way: null })); } catch (e) { console.warn('raid hostage', e); } });
  }
  /** Which car they make for: the nearest one of the squad, where it stands empty or waits. */
  function lift(M, x, z) { let b = null, bd = 75; for (const c of M.cars) { if (c.team !== 0 || c.state !== 'live') continue; const o = c.foot > 0 ? c.husk : c.car === 'tank' ? null : c; if (!o) continue; const d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; b = o; } } return b; }
  function crowd(dt, M, me) {
    const p = cam.position; for (const h of people) {
      if (h.gone) continue; const near = Math.hypot(h.x - p.x, h.z - p.z), g = h.g, hl = h.hl; g.visible = near < 130; if (!h.q.done) { if (!g.visible) continue; const d = me ? Math.hypot(me.x - h.x, me.z - h.z) : 99; h.look += ((d < 6 ? 1 : 0) - h.look) * Math.min(1, dt * 3); h.pose(dt, 0, 0, h.look); continue; }
      if (near > 170) { h.gone = true; g.visible = false; continue; } h.at += dt; h.up = Math.min(1, h.up + dt * 1.5); if (h.up < .55) { h.pose(dt, h.up, 0, 1); continue; }
      const P = (u, v) => [hl.x + u * Math.cos(hl.ry) + v * Math.sin(hl.ry), hl.z - u * Math.sin(hl.ry) + v * Math.cos(hl.ry)]; if (!h.way) h.way = [P(0, h.o.v - .5), P(0, -hl.b - .4), P(0, -hl.b - hl.ramp - .4)];
      let to = h.way[0], end = false; if (!to) { const c = lift(M, h.x, h.z); if (c) { to = [c.x, c.z]; end = true; const u = (c.x - hl.x) * Math.cos(hl.ry) - (c.z - hl.z) * Math.sin(hl.ry), v = (c.x - hl.x) * Math.sin(hl.ry) + (c.z - hl.z) * Math.cos(hl.ry), v0 = (h.x - hl.x) * Math.sin(hl.ry) + (h.z - hl.z) * Math.cos(hl.ry); if (!h.round && v > -hl.b && v0 < -hl.b) { h.round = true; h.way.push(P((u < 0 ? -1 : 1) * (hl.a + 2.6), -hl.b - 1.5)); to = h.way[0]; end = false; } } }
      let want = 0; if (to) { const dx = to[0] - h.x, dz = to[1] - h.z, d = Math.hypot(dx, dz); if (end ? d < 2.3 : d < .35) { if (end) { h.gone = true; g.visible = false; continue; } h.way.shift(); } else { want = 4.7 - h.n * .25; const a = Math.atan2(dx, dz) - h.ry, e = Math.atan2(Math.sin(a), Math.cos(a)); h.ry += e * Math.min(1, dt * 9); if (Math.abs(e) > 1.2) want = 1.2; const s = Math.min(d, h.v * dt); h.x += dx / d * s; h.z += dz / d * s; } }
      h.v += (want - h.v) * Math.min(1, dt * 5); h.y += (WD.floor(M.w, h.x, h.z, h.y + 1).y - h.y) * Math.min(1, dt * 14); g.position.set(h.x, h.y, h.z); g.rotation.y = h.ry; if (g.visible) h.pose(dt, h.up, h.v, 1);
    }
  }
  const MAKE = { search: papers, data: station, cases: hard, charges: engine };
  function build(r, sim) {
    drop(); root = r; all = new X.Group(); all.name = 'raid'; root.add(all); const w = sim.w, N = WD.HN;
    for (const t of sim.raid.tasks) if (MAKE[t.k]) for (const q of t.spots) { const o = MAKE[t.k](); o.g.position.set(q.x, q.y + (t.k === 'search' ? .85 : 0), q.z); o.g.rotation.y = t.k === 'search' ? w.halls[q.hall].ry : WD.hash(q.x, q.z) * 6.28; o.q = q; o.t = t; o.g.traverse((e) => { if (e.isMesh) e.castShadow = e.receiveShadow = true; }); all.add(o.g); set.push(o); if (t.k === 'data') { o.ring = ring(q.x, q.z, 13, 0x5ad4ff); all.add(o.ring); }
      // A car cannot drive through a station or a generator. What was put there is taken away again when the raid is over.
      if (t.k !== 'cases' && t.k !== 'search') { const e = { k: 'crate', x: q.x, z: q.z, a: 1.05, b: .5, c: Math.cos(o.g.rotation.y), s: Math.sin(o.g.rotation.y), ry: o.g.rotation.y, r: .1, y: q.y - 1, top: q.y + 1.8, i: -1 }, i0 = Math.floor((q.x + WD.HALF) / WD.HC), j0 = Math.floor((q.z + WD.HALF) / WD.HC), c = w.cells[j0 * N + i0]; if (c) { c.push(e); lost.push([c, e]); } } }
    held(r, sim);
  }
  const ease = (k) => k * k * (3 - 2 * k);
  /** dt: seconds, M: the match, sys: smoke and fire, t: the time of the pictures. */
  function tick(dt, M, sys, t, me, scorch) {
    if (!all || !M.raid) return 0; let shook = 0; if (window.FRONTLINE) FRONTLINE.tick(dt, sys, cam.position); if (window.HALLS) HALLS.tick(cam.position, t); crowd(dt, M, me);
    if (window.WARZONE && me) { const e = cam.matrixWorld.elements; shook = WARZONE.tick(dt, { eye: cam.position, yaw: Math.atan2(-e[8], -e[10]), me, sys, scorch, sound: window.RIFTHEAR && RIFTHEAR.war, calm: me.state === 'truck' || M.over }); } const Q = M.raid, p = cam.position; for (const o of set) { const near = Math.hypot(o.q.x - p.x, o.q.z - p.z) < 420; o.g.visible = near; if (near) o.tick(t, o.q, o.t); if (o.ring) { o.ring.visible = near && !o.t.done; o.ring.material.opacity = o.t.on ? .75 + .25 * Math.sin(t * 6) : .5; } }
    if (Q.phase !== 'exit' || !Q.exit) return shook; const e = Q.exit;
    if (!exit) { exit = { ring: ring(e.x, e.z, e.r, 0x4dff88, .55), t: 0, s: 0 }; all.add(exit.ring); exit.lamps = []; for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2 + .3, x = e.x + Math.sin(a) * e.r, z = e.z + Math.cos(a) * e.r, g = new X.Group(), m = mats(); tube(g, m.dark, .16, .5, 0, .25, 0); tube(g, m.steel, .19, .06, 0, .52, 0); exit.lamps.push(lamp(g, 0x4dff88, 1.9, 0, .66, 0)); g.position.set(x, WD.floor(WD.world, x, z, 400).y, z); all.add(g); } if (window.CHASEKIT) { bird = CHASEKIT.heli('field'); bird.guns && (bird.guns.visible = false); bird.g.scale.multiplyScalar(1.5); all.add(bird.g, bird.pool); for (const k of ['blue', 'red', 'flash']) bird[k].visible = false; } }
    exit.t += dt; exit.ring.material.opacity = Q.in ? .7 + .3 * Math.sin(t * 7) : .7; exit.lamps.forEach((l, i) => { l.material.opacity = Math.max(.15, Math.sin(t * 5 - i * 1.05)); }); exit.s -= dt; if (exit.s <= 0 && Math.hypot(e.x - p.x, e.z - p.z) < 700) { exit.s = .11; const r = Math.random; sys.puff('green', e.x + 9 + r() * .5, e.y + .3, e.z - 9 + r() * .5, 1.7 + r() * 1.3, 2.1 + r() * 1.5, .5 + r() * .9, .35 + r() * .2, 2.6 + r() * 2.2, 4.5 + r() * 2); }
    if (bird) { const c = Q.won ? 0 : ease(Math.min(1, exit.t / 14)), up = Q.won ? 24 + (exit.o = (exit.o || 0) + dt) ** 2 * 5 : 150 - 135 * c, R1 = 250 * (1 - c) + 24, a = exit.t * .22; const x = e.x + Math.sin(a) * R1, z = e.z + Math.cos(a) * R1, y = e.y + up + Math.sin(t * .9) * .5; bird.g.position.set(x, y, z); bird.g.rotation.set(.05 + .1 * (1 - c), a + PI / 2, -.08 - .1 * (1 - c)); if (bird.rotor) bird.rotor.rotation.y += dt * 34; if (bird.fan) bird.fan.rotation.x += dt * 50; bird.pool.position.set(e.x, e.y + .14, e.z); bird.pool.scale.setScalar(26); bird.pool.material.opacity = .13 * c; }
    return shook;
  }
  /** Something of it blows up at x, z. */
  function boom(x, z) { for (const o of set) if (o.boom && Math.hypot(o.q.x - x, o.q.z - z) < 1) o.boom(); }
  function drop() { for (const [c, e] of lost) { const i = c.indexOf(e); if (i >= 0) c.splice(i, 1); } lost = []; for (const h of people) h.g.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.dispose(); if (o.isMesh) o.geometry.dispose(); }); people = []; if (all && root) root.remove(all); if (bird) bird.g.traverse((o) => { if (o.isSprite) o.material.dispose(); }); all = root = exit = bird = null; set = []; }
  window.RAIDVIEW = { build, tick, boom, drop, get people() { return people; } };
})();
