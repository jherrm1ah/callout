// Last Protocol, what stands in the field: the field station with the data, the hard cases, the charges on the fuel lorries, the hostages in a wreck and the papers left in others, the ring on the ground at
// the way out, green smoke, and the helicopter that comes for the squad. shared/protocol.js decides; this only draws. Exposes window.RAIDVIEW.
(() => {
  if (!window.THREE || !window.PROTOCOL || !window.RIFTWORLD) return;
  const X = THREE, WD = RIFTWORLD, PI = Math.PI; const V1 = new X.Vector3(); let root = null, all = null, set = [], exit = null, bird = null, ferry = null, sea = null, jet = null, gate = null, air = null, rift = null, glow = null, lost = [];
  // Colours are given as one sees them; the light works with straight numbers, so they are bent down for it, not quite all the way: the front is dark enough.
  const std = (color, roughness, metalness, more) => { const c = new X.Color(color); if (!(more && more.map)) c.setRGB(c.r ** 1.75, c.g ** 1.75, c.b ** 1.75); return new X.MeshStandardMaterial(Object.assign({ color: c, roughness, metalness }, more)); };
  let M0 = null; const mats = () => M0 || (M0 = { olive: std(0x4a5140, .62, .35), dark: std(0x1d2125, .55, .5), steel: std(0x8b9298, .38, .8), cover: std(0x6b6f5c, .9, .05), orange: std(0xc25a1c, .55, .2), burnt: std(0x14110f, .95, .1), sack: std(0x5d5140, .97, 0), screen: std(0x0a1418, .3, .1, { emissive: 0x3fd0ff, emissiveIntensity: .9 }), lamp: std(0x200808, .4, .1, { emissive: 0xff3a22, emissiveIntensity: 1.6 }) });
  const box = (g, m, w, h, d, x, y, z, ry = 0, rz = 0) => { const o = new X.Mesh(new X.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(0, ry, rz); g.add(o); return o; }, tube = (g, m, r, h, x, y, z, rx = 0, rz = 0, r2 = r) => { const o = new X.Mesh(new X.CylinderGeometry(r2, r, h, 12), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; };
  const shine = () => { if (glow) return glow; const e = document.createElement('canvas'); e.width = e.height = 64; const q = e.getContext('2d'), f = q.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, '#fff'); f.addColorStop(.25, '#ffffff90'); f.addColorStop(1, '#fff0'); q.fillStyle = f; q.fillRect(0, 0, 64, 64); return glow = new X.CanvasTexture(e); };
  const lamp = (g, c, s, x, y, z) => { const o = new X.Sprite(new X.SpriteMaterial({ map: shine(), color: c, blending: X.AdditiveBlending, depthWrite: false, transparent: true })); o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); return o; };
  /** A thin line on the ground that follows it. */
  function ring(x, z, r, c, wide = .35, top = 400) {
    const soft = !WD.paved(x, z);
    const n = 72, P = [], I = []; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2; for (const d of [r - wide, r]) { const px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; P.push(px, WD.floor(WD.world, px, pz, top).y + (soft ? .24 : .09), pz); } if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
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
  /** A charge on the side of a fuel lorry: three sticks in tape, a clock and a lamp that hurries. */
  function bomb() {
    const m = mats(), g = new X.Group(), c = new X.Group(); g.add(c); for (const y of [-.1, 0, .1]) tube(c, m.orange, .055, .5, 0, y, .06, 0, PI / 2); for (const x of [-.15, .15]) box(c, m.dark, .05, .34, .14, x, 0, .06); box(c, m.dark, .2, .15, .06, 0, 0, .14); box(c, m.screen, .13, .06, .012, -.015, .01, .172); const l = lamp(c, 0xff3a22, 1.1, .07, .06, .2); let t0 = null;
    return { g, boom() { g.visible = false; }, tick(n, q, task, go) { c.visible = !q.blown && (q.done || q.on); if (go && t0 == null) t0 = n; const left = go ? Math.max(0, 9 - (n - t0)) : 99; l.material.opacity = Math.sin(n * (left > 9 ? 2.6 : left > 4 ? 6.3 : left > 2 ? 12.6 : 25)) > 0 ? 1 : .08; } };
  }
  /** A sample: a glass canister with something in it that gives light, in a steel cage on feet, and a growth round it. */
  function sample() {
    const m = mats(), g = new X.Group(), k = new X.Group(); g.add(k); tube(k, m.dark, .34, .12, 0, .1, 0); tube(k, m.steel, .3, .07, 0, .19, 0); tube(k, m.steel, .28, .1, 0, 1.06, 0); tube(k, m.dark, .2, .1, 0, 1.15, 0); const live = std(0x143008, .3, 0, { emissive: 0x8dff2a, emissiveIntensity: .8 }), glass = std(0xbfe0d8, .06, .1, { transparent: true, opacity: .22, depthWrite: false }); const core = new X.Mesh(new X.SphereGeometry(.15, 14, 10), live); core.position.y = .62; k.add(core); tube(k, glass, .25, .82, 0, .62, 0);
    for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + .4; tube(k, m.steel, .022, .9, Math.sin(a) * .29, .62, Math.cos(a) * .29); box(k, m.dark, .09, .2, .09, Math.sin(a) * .36, .08, Math.cos(a) * .36, a); } box(k, m.orange, .2, .12, .03, 0, .19, .31); const h = tube(k, m.dark, .018, .26, 0, 1.24, 0, 0, PI / 2); h.position.y = 1.25; const l = lamp(k, 0x8dff2a, 1.7, 0, .62, 0);
    for (let i = 0; i < 7; i++) { const a = i * .93, d = .55 + (i * 5 % 4) * .16, o = new X.Mesh(new X.SphereGeometry(.13 + (i % 3) * .06, 9, 7), i % 2 ? m.burnt : live); o.scale.y = .6; o.position.set(Math.sin(a) * d, .03, Math.cos(a) * d); g.add(o); }
    return { g, tick(t, q) { k.visible = !q.done; const u = Math.sin(t * 2.2); l.material.opacity = .5 + .2 * u; core.scale.set(1 + .07 * u, 1.35 - .1 * u, 1 + .07 * u); core.rotation.y = t * .5; } };
  }
  /** A full sandbag: flat where it lies, round at the seams, the cloth drawn in at both ends. Three of them, each with other dents. */
  const sacks = []; function sack(k) {
    if (sacks[k]) return sacks[k]; const e = new X.BoxGeometry(2, 2, 2, 12, 6, 8), P = e.attributes.position; for (let i = 0; i < P.count; i++) {
      let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const l = (Math.abs(x) ** 5 + Math.abs(y) ** 5 + Math.abs(z) ** 5) ** .2; x /= l; y /= l; z /= l; const end = Math.abs(x) ** 6, n = Math.sin(x * 5 + k * 2.1) * Math.sin(z * 4 + k) * .09 + Math.sin(x * 11 + z * 7 + k) * .03; P.setXYZ(i, x * .33, (y * (1 - end * .4) + n * (y > 0 ? 1 : .3)) * .115, z * .2 * (1 - end * .22) + Math.sin(x * 3 + k) * .012);
    } const M = X.BufferGeometryUtils ? X.BufferGeometryUtils.mergeVertices((e.deleteAttribute('uv'), e.deleteAttribute('normal'), e), 1e-4) : e; M.computeVertexNormals(); return sacks[k] = M;
  }
  /** The field post with the mission map: a folding table under a lamp, the map spread on it, a radio with its mast, ammunition, sandbags in front. */
  let chart0 = null;
  function post() {
    const m = mats(), g = new X.Group(), k = new X.Group(); g.add(k); box(g, m.olive, 1.9, .05, 1.15, 0, .86, 0); for (const x of [-.85, .85]) for (const z of [-.45, .45]) tube(g, m.steel, .025, .86, x, .43, z); for (const x of [-.85, .85]) tube(g, m.steel, .018, .92, x, .3, 0, PI / 2);
    if (!chart0 && window.RIFTMAP && RIFTMAP.chart) { const src = RIFTMAP.chart(['none'], []), e = document.createElement('canvas'); e.width = 512; e.height = 320; const q = e.getContext('2d'), W = src.width || 1024; q.fillStyle = '#d8cfae'; q.fillRect(0, 0, 512, 320); q.globalAlpha = .82; q.drawImage(src, W * .2, W * .3, W * .6, W * .375, 12, 12, 488, 296); q.globalAlpha = 1; q.strokeStyle = '#6f684e80'; q.lineWidth = 2; for (const x of [128, 256, 384]) { q.beginPath(); q.moveTo(x, 0); q.lineTo(x + 2, 320); q.stroke(); } q.beginPath(); q.moveTo(0, 160); q.lineTo(512, 161); q.stroke(); q.strokeStyle = '#c22b1a'; q.lineWidth = 5; for (const [x, y] of [[150, 90], [322, 128], [226, 226], [404, 236]]) { q.beginPath(); q.arc(x, y, 20, 0, 6.3); q.stroke(); } q.beginPath(); q.moveTo(150, 90); q.lineTo(322, 128); q.lineTo(404, 236); q.stroke(); chart0 = new X.CanvasTexture(e); chart0.encoding = X.sRGBEncoding; }
    const paper = new X.Mesh(new X.PlaneGeometry(1.42, .9, 8, 1).rotateX(-PI / 2), std(chart0 ? 0xffffff : 0xd8cfae, .95, 0, chart0 ? { map: chart0 } : {})), P = paper.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, .004 + .012 * Math.abs(Math.sin(i * 1.7))); paper.geometry.computeVertexNormals(); paper.position.set(-.12, .9, .02); paper.rotation.y = .07; k.add(paper); box(k, m.dark, .05, .03, .2, -.7, .91, .3, .4); box(k, m.orange, .03, .03, .22, .3, .91, .28, -.7);
    box(g, m.olive, .42, .34, .3, .68, 1.06, -.3); box(g, m.dark, .36, .2, .02, .68, 1.08, -.14); tube(g, m.steel, .03, .03, .58, 1.1, -.12, PI / 2); tube(g, m.steel, .012, 2.3, .84, 2.3, -.4); const red = lamp(g, 0xff3a22, .6, .84, 3.46, -.4); tube(g, m.dark, .02, .5, -.82, 1.13, -.44); const sh = tube(g, m.dark, .14, .12, -.72, 1.42, -.36, .5, 0, .05); sh.rotation.z = -.4; const l = lamp(g, 0xffd9a0, 1.5, -.68, 1.36, -.3);
    for (const [x, z, r] of [[-1.4, .2, .3], [-1.45, -.5, -.1]]) { box(g, m.olive, .6, .3, .34, x, .15, z, r); box(g, m.dark, .62, .04, .36, x, .29, z, r); } box(g, m.olive, .6, .3, .34, -1.4, .46, -.1, .5); for (const [row, n] of [[0, 6], [1, 5], [2, 3]]) for (let i = 0; i < n; i++) { const o = new X.Mesh(sack((i + row * 2) % 3), m.sack), a = (i - (n - 1) / 2) * .33; o.position.set(Math.sin(a) * 1.9, .12 + row * .205, -.62 + Math.cos(a) * 1.9); o.rotation.set((i * 7 % 5 - 2) * .025, a + (i * 5 % 3 - 1) * .07, (i * 3 % 5 - 2) * .03); g.add(o); }
    g.traverse((e) => { if (e.isMesh) e.castShadow = e.receiveShadow = true; }); return { g, tick(t, q, eye) { k.visible = !q.done; red.material.opacity = Math.sin(t * 4) > .2 ? 1 : .1; l.material.opacity = .55; } };
  }
  let plan = null, planT = 0;
  /** The map lies somewhere ahead once the squad is down: its post stands there, and red smoke shows from afar where. */
  function planning(dt, Q, sys, t, p, w) {
    const q = Q.map; if (!q) return; if (!plan) { plan = post(); plan.g.position.set(q.x, q.y, q.z); plan.g.rotation.y = q.ry; all.add(plan.g); } const d = Math.hypot(q.x - p.x, q.z - p.z); plan.g.visible = d < 420; plan.tick(t, q); if (q.done || !sys || !dt || d > 620 || (planT -= dt) > 0) return; planT = .12; const R = Math.random, s = Math.sin(q.ry), c = Math.cos(q.ry), x = q.x + c * 2.6 - s * 1.2, z = q.z - s * 2.6 - c * 1.2; sys.puff('red', x + R() * .4, q.y + .2, z + R() * .4, 1.5 + R(), 2.4 + R() * 1.5, .5 + R() * .9, .3 + R() * .2, 2.6 + R() * 2, 4.5 + R() * 2);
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
  /** The generator of Deep Station: a beacon on its board, amber until it runs. */
  function engine() { const g = new X.Group(), l = lamp(g, 0xffa030, 1.6, 4.6, 2.5, 2.9); tube(g, mats().dark, .1, .3, 4.6, 2.4, 2.9); return { g, tick(t, q, k) { l.material.color.setHex(k.done ? 0x4dff88 : 0xffa030); l.material.opacity = k.done ? .8 : Math.sin(t * (q.on ? 14 : 4)) > 0 ? 1 : .15; } }; }
  /** The fuse box on the counter of the store: open, a red lever and a lamp that goes out when it is cut. */
  function fusebox() {
    const m = mats(), g = new X.Group(); box(g, m.steel, .62, .78, .2, 0, .39, .12); box(g, m.dark, .54, .7, .03, 0, .39, .01); const d = box(g, m.steel, .6, .76, .03, -.56, .39, -.14, .95); for (let k = 0; k < 4; k++) box(g, m.cover, .07, .2, .06, -.18 + k * .12, .5, -.02); const e = box(g, m.orange, .05, .26, .05, .12, .2, -.05), l = lamp(g, 0xffb030, .7, .2, .66, -.03);
    return { g, tick(t, q) { e.rotation.x = q.done ? 1.1 : -.35 * (q.t / q.long); l.material.opacity = q.done ? 0 : Math.sin(t * (q.on ? 16 : 3.4)) > -.2 ? .9 : .2; } };
  }
  const MAKE = { power: engine, search: papers, data: station, cases: hard, charges: bomb, samples: sample, hold: () => ({ g: new X.Group(), tick() {} }) };
  function build(r, sim) {
    drop(); root = r; all = new X.Group(); all.name = 'raid'; root.add(all); if (window.DEEPSTATION) DEEPSTATION.begin(); const w = sim.w, N = WD.HN;
    for (const t of sim.raid.tasks) if (MAKE[t.k]) for (const q of t.spots) { const o = MAKE[t.k](); o.g.position.set(q.x, q.y + (t.k === 'search' ? .85 : 0), q.z); if (t.k === 'power') o.g.position.set(STATION.GEN.x - .8, q.y, STATION.GEN.z - 1.9); o.g.rotation.y = t.k === 'search' ? w.halls[q.hall].ry : t.k === 'power' ? 0 : WD.hash(q.x, q.z) * 6.28; o.q = q; o.t = t; o.g.traverse((e) => { if (e.isMesh) e.castShadow = e.receiveShadow = true; }); all.add(o.g); set.push(o); if (q.bx != null) { o.g.position.set(q.bx, q.by, q.bz); o.g.rotation.y = q.br; } if (t.k === 'data') { o.ring = ring(q.x, q.z, 13, 0x5ad4ff, .35, t.p === 'deep' ? q.y + 1 : 400); all.add(o.ring); } if (t.k === 'power') { o.ring = ring(q.x, q.z, 6.5, 0xffa030, .3, q.y + 1); all.add(o.ring); } if (t.k === 'hold') { o.ring = ring(q.x, q.z, PROTOCOL.STAND.r, 0xffd23a); all.add(o.ring); }
      // A car cannot drive through a station. What was put there is taken away again when the raid is over.
      if (t.k === 'data') { const e = { k: 'crate', x: q.x, z: q.z, a: 1.05, b: .5, c: Math.cos(o.g.rotation.y), s: Math.sin(o.g.rotation.y), ry: o.g.rotation.y, r: .1, y: q.y - 1, top: q.y + 1.8, i: -1 }, i0 = Math.floor((q.x + WD.HALF) / WD.HC), j0 = Math.floor((q.z + WD.HALF) / WD.HC), c = w.cells[j0 * N + i0]; if (c) { c.push(e); lost.push([c, e]); } } }
    if (sim.raid.fuse) { const q = sim.raid.fuse, o = fusebox(); o.q = q; o.t = {}; o.g.position.set(q.x, q.y + .86, q.z); o.g.rotation.y = q.ry; all.add(o.g); set.push(o); }
    held(r, sim); if (window.TANKERS) TANKERS.reset(); if (sim.raid.boat && window.LANDER) { ferry = LANDER.make(); if (ferry) { all.add(ferry.g); sea = { down: 0, o: 0, s: 0, f: 0 }; float(0, sim.raid, null, 0, cam.position, sim); } }
    for (const H of sim.raid.parked) { if (!H) continue; const o = H.kind === 'plane' ? window.SKYLIFTER && SKYLIFTER.plane() : window.RIFTGATE && RIFTGATE.portal(); if (!o) continue; all.add(o.g); o.g.position.set(H.x, H.y, H.z); o.g.rotation.y = H.ry; if (H.kind === 'plane') { jet = o; air = { H, down: 0, o: 0, s: 0, d: 0 }; } else { gate = o; rift = { H, k: 0, s: 0, n: 0 }; } }
  }
  // ---- the way in: what brings the squad. Its place comes from shared/protocol.js (raid.ride).
  let inn = null, off1 = null, kit1 = null; const QY = new X.Quaternion().setFromAxisAngle(new X.Vector3(0, 1, 0), PI);
  /** Puts it where it is now, before the cars in its hold are drawn. */
  function lead(M, dt) {
    const r = M.raid.ride, ship = r.kind === 'ship'; if (!all) return; if (!inn) { inn = ship ? ferry : window.SKYLIFTER && SKYLIFTER.make(); if (!inn) return; if (!ship) all.add(inn.g); if (window.LOADOUT && M.cars.some((c) => c.human && c.place0)) { kit1 = LOADOUT.lockers(LOADOUT.wall()); if (kit1) inn.g.add(kit1); } off1 = { f: 0, s: 0, d: 0 }; } if (r.phase === 'gone') { if (!ship && inn.g.visible) { inn.g.visible = false; SKYLIFTER.sound(0); } return; }
    if (kit1 && r.phase === 'leave' && r.t > 12) { kit1.parent.remove(kit1); kit1.userData.dispose(); kit1 = null; }
    const g = inn.g; g.rotation.order = 'YXZ'; g.rotation.set(r.tip, r.ry, r.roll); g.position.set(r.x, r.y, r.z); g.updateMatrixWorld(true); inn.ramp(r.ramp, r.H.foot - r.H.y);
  }
  /** A car in the hold, before it is free to drive. */
  function sit(c, g) { const [u, v] = c.place0; if (!inn) { g.position.set(c.x, c.y, c.z); return; } g.position.set(u, WD.SHIP.f + .02, v).applyMatrix4(inn.g.matrixWorld); g.quaternion.copy(inn.g.quaternion).multiply(QY); }
  /** What it stirs up, and what one hears of it. */
  function stir(dt, M, sys, t, eye) {
    const r = M.raid.ride, o = off1, g = inn && inn.g; if (!g || r.phase === 'gone') return; const D = Math.hypot(r.x - eye.x, r.y - eye.y, r.z - eye.z), R = Math.random; if (r.kind === 'heli') {
      inn.spin(dt, r.phase === 'open' ? .55 : 1); inn.lit(t); SKYLIFTER.sound(Math.min(1, 46 / Math.max(46, D)) * (r.phase === 'open' ? .5 : .9)); const h = r.y - r.H.y; if (sys && dt && h < 30 && r.phase !== 'open' && D < 260 && (o.d -= dt) <= 0) { o.d = .035; const a = R() * 6.283, e = 6 + R() * 6, x = r.x + Math.sin(a) * e, z = r.z + Math.cos(a) * e; sys.puff('dust', x, WD.world.height(x, z) + .5, z, Math.sin(a) * 11, 1 + R(), Math.cos(a) * 11, 1.2, 4.6, 1.3 + R() * .7); } return;
    }
    inn.lit(t, true); g.visible = D < 900; if (window.LANDER) LANDER.sound(D > 260 ? 0 : Math.min(1, 26 / Math.max(26, D)) * (r.phase === 'open' ? .5 : 1)); if (!sys || !dt || D > 420) return; const s = Math.sin(r.ry), c = Math.cos(r.ry), P = (u, v) => WD.aboard({ x: r.x, z: r.z, s, c }, u, v), go = r.phase === 'come' ? -1 : 1, sp = Math.min(1, r.v / 7);
    if ((o.f -= dt) <= 0) { o.f = .09; const [x, z] = P(R() < .5 ? -1.5 : 1.5, 17.2); sys.puff('smoke', x, 6, z, .4 + R() * .5, 1.8 + R(), .3, .22, 2.2, 1.6); }
    // white water along the bow and at the screws
    const W1 = window.WADING; if (!W1) return; if (r.phase !== 'open' && sp > .06 && (o.s -= dt) <= 0) { o.s = .05; for (const e of [-1, 1]) { const [x, z] = P(e * (4.5 + R() * .5), go < 0 ? -9.8 + R() * 2 : 9 + R() * 3), a = (1.6 + R() * 1.6) * sp; W1.foam(x, z, 1.2, 4 + R() * 2, 2.6 + R() * 1.4, c * e * a, -s * e * a, .4 + .5 * sp); for (let n = 0; n < 4; n++) W1.spray(x, .05, z, c * e * a * (1 + R()), (1 + R() * 2.6) * sp, -s * e * a * (1 + R()), .4, 1.2 + R() * .8, .7 + R() * .4, .7 * sp); } const [x, z] = P((R() - .5) * 6, 20.5 + R() * 2); W1.foam(x, z, 2.4, 5 + R() * 3, 3.4 + R() * 2, -s * go * 1.5, -c * go * 1.5, .5 + .3 * sp); }
    // the foot of the ramp drops into the water
    if (r.phase === 'open' && r.ramp > .93 && !o.hit) { o.hit = true; for (const u of [-2, 0, 2]) { const [x, z] = P(u, -WD.SHIP.b - 5.2); W1.burst(x, z, 1.7, -s * 3, -c * 3); } if (window.GUN) { GUN.own('slam', .5, .7); GUN.own('plop', .9, .45); } }
  }
  let M1 = null; const ease = (k) => k * k * (3 - 2 * k);
  /** Whoever is aboard goes along with it, each in their own place. */
  function carry(o, g, H, Q, M) { o.held = o.held || Q.aboard.map((id) => { const c = M.cars.find((q) => q.id === id), [a, b] = WD.within(H, c.x, c.z); return { c, p: new X.Vector3(a, c.y - H.y, b), h: c.h }; }); for (const e of o.held) { V1.copy(e.p).applyMatrix4(g.matrixWorld); e.c.x = V1.x; e.c.y = V1.y; e.c.z = V1.z; } }
  /** The landing ship lies on the beach, drops its ramp when the tasks are done, and backs out into the lake with the squad in its hold. */
  function float(dt, Q, sys, t, eye, M) {
    const H = Q.boat, o = sea, off = Q.won && Q.ship === H; let v = 0; if (off) { o.o += dt; const u = Math.max(0, o.o - .5); v = u < 7 ? .62 * u * u : 30.4 + (u - 7) * 8.7; }
    o.down = H.down ? Math.min(1, o.down + dt / 2.6) : 0; const g = ferry.g, swell = Math.min(1, v / 8); g.rotation.order = 'YXZ'; g.rotation.set(Math.sin(t * .8) * .012 * swell - .012 * swell, H.ry, Math.sin(t * .63) * .018 * swell); g.position.set(H.x + H.s * v, H.y + Math.sin(t * .9) * .05 * swell, H.z + H.c * v); g.updateMatrixWorld(true); ferry.ramp(o.down * (1 - (off ? 1 : H.shut)), H.foot - H.y); ferry.lit(t, H.t > 0);
    if (Q.aboard && off) carry(o, g, H, Q, M); const D = Math.hypot(g.position.x - eye.x, g.position.z - eye.z); g.visible = D < 900; if (window.LANDER) LANDER.sound(D > 260 ? 0 : Math.min(1, 26 / Math.max(26, D)) * (off ? 1 : H.t > 0 ? .6 : .25)); if (!sys || !dt || D > 420) return;
    // the breath of the engines, green smoke at the ramp, white water at the stern
    const R = Math.random, P = (u, w) => { const [x, z] = WD.aboard(H, u, w + v); return [x, z]; }; if ((o.f -= dt) <= 0) { o.f = H.t > 0 ? .09 : .3; const [x, z] = P(R() < .5 ? -1.5 : 1.5, 17.2); sys.puff('smoke', x, 6, z, .4 + R() * .5, 1.8 + R(), .3, .22, 2.2, 1.6); }
    if (H.t > 0 && !off && (o.s -= dt) <= 0) { o.s = .12; const [x, z] = P(9, -19); sys.puff('green', x + R() * .5, WD.world.height(x, z) + .3, z + R() * .5, 1.5 + R(), 2.1 + R() * 1.5, .5 + R() * .9, .35 + R() * .2, 2.6 + R() * 2, 4.5 + R() * 2); }
    if (off && (o.w = (o.w || 0) - dt) <= 0) { o.w = .03; for (const e of [-1, 1]) { const [x, z] = P(e * (3.4 + R()), R() < .6 ? 20 + R() * 2 : -6 + R() * 24), a = P(e * 9, 0), b = P(0, 0); sys.puff('dust', x, .25, z, (a[0] - b[0]) * .3, .9 + R(), (a[1] - b[1]) * .3, .5, 2.4, 1.1 + R() * .6); } }
  }
  /** Green smoke beside whatever is open. */
  function signal(o, H, u, v, dt, sys) { if ((o.s -= dt) > 0) return; o.s = .12; const [x, z] = WD.aboard(H, u, v), R = Math.random; sys.puff('green', x + R() * .5, WD.world.height(x, z) + .3, z + R() * .5, 1.5 + R(), 2.1 + R() * 1.5, .5 + R() * .9, .35 + R() * .2, 2.6 + R() * 2, 4.5 + R() * 2); }
  /** The plane stands on its field, starts its engines when the tasks are done, and takes off with the squad in its hold. */
  function roll(dt, Q, sys, t, eye, M) {
    const H = air.H, o = air, on = Q.ways.includes(H), off = Q.won && Q.ship === H; let v = 0, y = 0, tip = 0; if (off) { o.o += dt; const u = Math.max(0, o.o - .6), k = Math.max(0, o.o - 5.3); v = 2.4 * u * u; y = 1.7 * k * k; tip = -.13 * ease(Math.min(1, Math.max(0, o.o - 4.9) / 1.3)); }
    const g = jet.g, D = Math.hypot(H.x + H.s * v - eye.x, H.z + H.c * v - eye.z); g.visible = D < 900; o.down = on && H.down ? Math.min(1, o.down + dt / 2.4) : 0; g.rotation.order = 'YXZ'; g.rotation.set(tip, H.ry, off ? Math.sin(t * 9) * .003 : 0); g.position.set(H.x + H.s * v, H.y + y, H.z + H.c * v); g.updateMatrixWorld(true); jet.ramp(o.down * (1 - (off ? 1 : H.shut)), H.foot - H.y); jet.spin(dt, off ? 1 : on ? .6 : 0); jet.lit(t, on); if (Q.aboard && off) carry(o, g, H, Q, M); if (off && o.o > .5) for (const e of o.held || []) e.c.flown = true;
    if (window.SKYLIFTER && on) SKYLIFTER.sound(Math.min(1, 46 / Math.max(46, D)) * (off ? 1 : .5), 2.3); if (!on || !sys || !dt || D > 420) return; if (!off) signal(o, H, 11, -18, dt, sys);
    if ((o.d -= dt) <= 0) { o.d = off ? .03 : .12; const R = Math.random, e = R() < .5 ? -1 : 1, [x, z] = WD.aboard(H, e * (5 + R() * 7), v - 2 - R() * 8), f = WD.world.height(x, z); if (y < 8) sys.puff('dust', x, f + .4, z, -H.s * (off ? 14 : 7), .8 + R(), -H.c * (off ? 14 : 7), 1, off ? 4.4 : 2.6, 1 + R() * .7); }
  }
  /** The portal: dark steel until the tasks are done, then the storm tears open in it; behind the last of the squad it falls shut. */
  function tear1(dt, Q, sys, eye) { const H = rift.H, o = rift, on = Q.ways.includes(H) && H.down, off = Q.won && Q.ship === H, D = Math.hypot(H.x - eye.x, H.z - eye.z); gate.g.visible = D < 1100; if (on && !o.on) { o.on = true; gate.hit(1); } const n = M1.cars.filter((c) => c.through).length; if (n > o.n) { o.n = n; gate.hit(1); } if (off) o.o = (o.o || 0) + dt; const to = on && !(o.o > 2.2) ? 1 : 0; o.k += (to - o.k) * Math.min(1, dt * (to ? 1.3 : 3)); gate.open(o.k, dt); if (on && !off && sys && dt && D < 500) signal(o, H, 10, -3, dt, sys); }
  /** The transport comes in low from behind, sets down, drops its ramp and waits; when the squad is in the hold it lifts them off. */
  function fly(dt, Q, sys, t, eye, M) {
    const H = Q.ways[0], mine = Q.ship === H, won = Q.won && mine, o = exit, k = Math.min(1, H.t / H.come), far = (1 - k) ** 1.7, y0 = 105 * ease(Math.min(1, (1 - k) * 1.35)) * (1 - k * .25), flare = k > .55 && k < 1 ? Math.sin((k - .55) / .45 * PI) : 0; let v = -470 * far, y = y0, tip = .1 * Math.min(1, (1 - k) * 2.2) - .13 * flare, roll = .05 * Math.sin(k * 7) * (1 - k);
    if (won) { o.o = (o.o || 0) + dt; const u = Math.max(0, o.o - .7), g = Math.max(0, o.o - 2.6); y = u < 5 ? .85 * u * u : 21 + (u - 5) * 8.5; v = 1.5 * g * g; tip = .16 * ease(Math.min(1, g / 2)); roll = -.05 * ease(Math.min(1, g / 3)); }
    const g = bird.g; g.rotation.order = 'YXZ'; g.rotation.set(tip, H.ry, roll); g.position.set(H.x + H.s * v, H.y + y + (y > 2 ? Math.sin(t * 1.3) * .25 : 0), H.z + H.c * v); g.updateMatrixWorld(true); o.down = H.down ? Math.min(1, (o.down || 0) + dt / 2.2) : 0; bird.ramp(o.down * (1 - (won ? 1 : H.shut)), H.foot - H.y); bird.spin(dt, H.down && !won && !(Q.in && mine) ? .55 : 1); bird.lit(t);
    if (Q.aboard && won) carry(o, g, H, Q, M);
    if (o.held && o.o > .3) for (const e of o.held) e.c.flown = true;      // behind a shut ramp: nobody draws them any more
    const D = Math.hypot(g.position.x - eye.x, g.position.y - eye.y, g.position.z - eye.z); if (window.SKYLIFTER) SKYLIFTER.sound(Math.min(1, 46 / Math.max(46, D)) * (H.down && !won ? .55 : 1)); exit.ring.visible = !H.down;
    // what the rotors blow off the ground
    if (y < 34 && !(H.down && !won) && D < 260) { o.dust = (o.dust || 0) - dt; if (o.dust <= 0) { o.dust = .035; const a = Math.random() * 6.283, r = 6 + Math.random() * 6, s = Math.sin(a), c = Math.cos(a), x = g.position.x + s * r, z = g.position.z + c * r; sys.puff('dust', x, WD.world.height(x, z) + .5, z, s * 11, 1 + Math.random(), c * 11, 1.2, 4.6, 1.3 + Math.random() * .7); } }
  }
  /** dt: seconds, M: the match, sys: smoke and fire, t: the time of the pictures. */
  function tick(dt, M, sys, t, me, scorch) {
    if (!all || !M.raid) return 0; let shook = 0; if (window.FRONTLINE) FRONTLINE.tick(dt, sys, cam.position); if (window.HALLS) HALLS.tick(cam.position, t); if (window.DEEPSTATION) shook = DEEPSTATION.tick(dt, M, cam.position, sys, me); if (window.TANKERS) TANKERS.tick(dt, cam.position, sys); crowd(dt, M, me);
    if (window.WARZONE && me) { const e = cam.matrixWorld.elements; shook = Math.max(shook, WARZONE.tick(dt, { eye: cam.position, yaw: Math.atan2(-e[8], -e[10]), me, sys, scorch, sound: window.RIFTHEAR && RIFTHEAR.war, calm: me.state === 'truck' || M.over || !!M.w.deep && M.w.deep.within(me.x, me.y, me.z) })); } const Q = M.raid, p = cam.position; for (const o of set) { const near = Math.hypot(o.q.x - p.x, o.q.z - p.z) < 420; o.g.visible = near; if (near) o.tick(t, o.q, o.t, Q.phase === 'exit'); if (o.ring) { o.ring.visible = near && !o.t.done; o.ring.material.opacity = o.t.on ? .75 + .25 * Math.sin(t * 6) : .5; } }
    planning(dt, Q, sys, t, p); M1 = M; if (Q.ride) stir(dt, M, sys, t, p); if (ferry && !(Q.boat && Q.boat.away)) float(dt, Q, sys, t, p, M); if (jet) roll(dt, Q, sys, t, p, M); if (gate) tear1(dt, Q, sys, p);
    if (Q.phase !== 'exit' || !Q.exit || Q.ways[0].kind !== 'heli') return shook; const e = Q.ways[0].exit;
    if (!exit) { exit = { ring: ring(e.x, e.z, e.r, 0x4dff88, .55), t: 0, s: 0 }; { const H = Q.ways[0], [x, z] = H ? WD.aboard(H, 15, -14) : [e.x + 9, e.z - 9]; exit.gx = x - e.x; exit.gz = z - e.z; } all.add(exit.ring); bird = window.SKYLIFTER ? SKYLIFTER.make() : null; if (bird) { all.add(bird.g); bird.ramp(0); } }
    exit.t += dt; exit.ring.material.opacity = Q.in && Q.ship === Q.ways[0] ? .7 + .3 * Math.sin(t * 7) : .7; exit.s -= dt; if (exit.s <= 0 && Math.hypot(e.x - p.x, e.z - p.z) < 700) { exit.s = .11; const r = Math.random; sys.puff('green', e.x + exit.gx + r() * .5, e.y + .3, e.z + exit.gz + r() * .5, 1.7 + r() * 1.3, 2.1 + r() * 1.5, .5 + r() * .9, .35 + r() * .2, 2.6 + r() * 2.2, 4.5 + r() * 2); }
    if (bird && Q.ship) fly(dt, Q, sys, t, p, M);
    return shook;
  }
  /** Lorry number i goes up. */
  function boom(i, sys) { for (const o of set) if (o.boom && o.q.tank === i) o.boom(); if (window.TANKERS) TANKERS.blow(i, sys); }
  function drop() { if (window.DEEPSTATION) DEEPSTATION.end(); for (const [c, e] of lost) { const i = c.indexOf(e); if (i >= 0) c.splice(i, 1); } lost = []; for (const h of people) h.g.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.dispose(); if (o.isMesh) o.geometry.dispose(); }); people = []; if (all && root) root.remove(all); if (bird) bird.dispose(); if (jet) jet.dispose(); if (inn && inn !== ferry) inn.dispose(); if (kit1) kit1.userData.dispose(); inn = off1 = kit1 = null; if (window.WADING) WADING.stop(); if (gate) gate.dispose(); if (window.SKYLIFTER) SKYLIFTER.sound(0); if (ferry) { ferry.dispose(); LANDER.sound(0); } all = root = exit = bird = ferry = sea = jet = gate = air = rift = M1 = plan = null; set = []; }
  window.RAIDVIEW = { lead, sit, get inn() { return inn && inn.g; }, get bird() { return bird; }, get ferry() { return ferry; }, /** What the squad leaves in, or through. */ ride(Q) { return !Q || !Q.ship ? null : { boat: ferry, plane: jet, gate, heli: bird }[Q.ship.kind]; }, build, tick, boom, drop, get people() { return people; } };
})();
