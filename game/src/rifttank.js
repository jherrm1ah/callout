// The tank on the Riftfall island: hull, turret, cannon, two tracks that really run. Six of them stand about the map; whoever gets out of the car can
// take one (riftsim.js), and riftfall.js drives it and fires it. Built with the carrier's plates (riftcarrier.js); all six share one set of shapes.
// Exposes window.RIFTTANK {make() -> a group whose userData has: roll(metres, turned, lean, somebody in it), aim(yaw, pitch, dt), point(yaw, pitch), fire(), muzzle(v), yaw, pitch}, CANNON.
(() => {
  if (!window.RIFTCARRIER || !window.VALLEY) return;
  const X = THREE, PI = Math.PI, TAU = PI * 2, K = VALLEY.kit, { plates, armour, mark } = RIFTCARRIER.kit, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const OL = '#5a6046', OD = '#444a36', DK = '#1c1e1b', MID = '#6d7359', RED = '#5e231b', WH = '#d9dade', IRON = '#2b2d2c';
  /** Its gun: one heavy shell, then a wait. A shell bursts, so near is nearly as good. It has shells enough, and leaves the bullets of the car alone. */
  const CANNON = { id: 'cannon', name: 'Cannon', what: 'Tank gun', kind: 'rocket', cd: 2.2, n: 1, hit: 30, use: 0, speed: .95, reach: 125, fan: 0, near: 80, push: 6, blast: 7.5, unit: 'shells', snd: 'cannon' };
  // The way of a track: round the front wheel, the road wheels and the rear one, all as thick as R.
  const R = .47, SIDE = 1.4, C = [[-2.3, .53], [2.3, .53], [3.02, .92], [-3.02, .92]], TOP = 1.76, FWD = 1.15;
  const PATH = (() => { const L = [], n = C.length; for (let k = 0; k < n; k++) { const a = C[(k + n - 1) % n], b = C[k], c = C[(k + 1) % n], t0 = Math.atan2(b[1] - a[1], b[0] - a[0]), t1 = Math.atan2(c[1] - b[1], c[0] - b[0]), t = ang(t1 - t0), m = Math.max(1, Math.ceil(Math.abs(t) * 6)); for (let i = 0; i <= m; i++) { const e = t0 + t * i / m - PI / 2; L.push([b[0] + Math.cos(e) * R, b[1] + Math.sin(e) * R]); } } L.push(L[0]); const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return { L, S, all: S[S.length - 1] }; })(), LINKS = Math.round(PATH.all / .235), GAP = PATH.all / LINKS;
  const WHEELS = [...[-2.3, -1.38, -.46, .46, 1.38, 2.3].map((z) => [z, .53, .43]), [3.02, .92, .4], [-3.02, .92, .4]];
  let kit = null;
  function parts() {
    const H = plates(), T = plates(), G = plates(), E = plates(), W = plates(), L = plates(), box = (w, h, d, x, y, z, rx = 0, ry = 0) => new X.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).translate(x, y, z);
    // ---- the hull: a tub between the tracks, shelves over them, a long slope in front
    const A = [[1, .5], [1.03, 1.3], [1.74, 1.38], [1.74, 1.6], [1.5, TOP]], B = [[1, .78], [1.03, 1.16], [1.74, 1.24], [1.74, 1.3], [1.6, 1.33]], cols = [DK, DK, OL, OL, OL];
    H.loft(A, -3.4, A, 1.75, cols).loft(A, 1.75, B, 3.5, cols).cap(A, -3.4, OD, -1).cap(B, 3.5, OD, 1).face([-1, .5, 1.75], [1, .5, 1.75], [1, .78, 3.5], [-1, .78, 3.5], DK, [0, 3, 2.5]);
    for (const e of [-1, 1]) {      // skirts in six plates, a red one in front; mudguards
      for (let k = 0; k < 6; k++) { H.box(.06, .52, .93, e * 1.77, 1.16, -2.42 + k * .97, k === 5 ? RED : k % 2 ? OL : OD); H.box(.03, .06, .06, e * 1.81, 1.34, -2.72 + k * .97, DK).box(.03, .06, .06, e * 1.81, 1.34, -2.12 + k * .97, DK); }
      H.put(box(.7, .05, .62, e * 1.4, 1.24, 3.68, .42), OL).put(box(.7, .05, .5, e * 1.4, 1.42, -3.6, -.4), OL).box(.46, .24, .8, e * 1.5, 1.8, -1.9, OD).box(.3, .2, 1.1, e * 1.58, 1.76, -.5, MID);
      H.rod(.055, 2, e * 1.62, 1.72, .9, IRON, 'z').box(.3, .2, .16, e * 1.32, 1.5, 3.2, DK).box(.2, .16, .14, e * .72, .98, 3.58, IRON).put(new X.TorusGeometry(.1, .032, 6, 12).translate(e * .72, .98, 3.68), RED); E.box(.2, .12, .03, e * 1.32, 1.51, 3.3, '#fff1cf').box(.2, .1, .03, e * 1.5, 1.42, -3.42, '#ff2a1a'); H.rod(.13, .5, e * 1.05, 1.52, -3.6, IRON, 'z', .15); }
    for (let k = 0; k < 7; k++) H.put(box(2, .045, .1, 0, TOP + .03, -3.2 + k * .2), DK); H.box(2.2, .05, 1.5, 0, TOP + .01, -2.6, OD); H.put(box(2.1, .09, .12, 0, 1.53, 2.68, .24), RED); H.put(box(.62, .06, .5, .45, 1.62, 2.18, .24), OD).put(box(.4, .1, .07, .45, 1.68, 2.42, .24), DK); for (const x of [-.95, -.6, -.25]) H.put(box(.3, .1, .16, x, 1.46, 3.02, .24), IRON);
    // ---- the turret: low, wedge-shaped, a rack behind
    const t0 = [[.8, .1], [1.02, .34], [.86, .72]], t1 = [[1.2, .02], [1.44, .3], [1.12, .84]], t2 = [[1.15, .02], [1.4, .28], [1.02, .82]], t3 = [[.62, .1], [.78, .3], [.52, .56]], tc = [OD, OL, OL];
    T.loft(t0, -1.85, t1, -1.0, tc).loft(t1, -1.0, t2, .45, tc).loft(t2, .45, t3, 1.5, tc).cap(t0, -1.85, OD, -1).cap(t3, 1.5, OD, 1).rod(1.12, .12, 0, .02, -.1, DK, 'y', 1.12, 26);
    for (const e of [-1, 1]) { T.put(box(.09, .42, 1.05, e * 1.32, .56, -.25, 0, e * -.02).applyMatrix4(new X.Matrix4()), e > 0 ? OD : OD); for (let k = 0; k < 3; k++) T.put(new X.CylinderGeometry(.075, .075, .34, 10).rotateX(1.05).rotateY(e * .5).translate(e * (1.24 - k * .06), .72 - k * .02, .52 + k * .19), IRON); T.box(.04, .3, .75, e * .95, .5, -2.2, IRON); }
    for (const y of [.36, .5, .64]) T.box(1.94, .035, .035, 0, y, -2.56, IRON); T.box(1.9, .04, .74, 0, .34, -2.2, IRON).box(.8, .3, .46, -.42, .52, -2.2, MID).box(.52, .24, .44, .4, .49, -2.2, OD).rod(.1, .8, .5, .72, -2.14, '#7a6a4a', 'x');
    T.rod(.4, .16, .46, .9, -.5, OD, 'y', .38, 18).rod(.31, .06, .46, 1, -.5, DK, 'y', .31, 18).rod(.3, .08, -.5, .86, -.45, OD, 'y', .28, 16); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; T.box(.12, .08, .12, .46 + Math.sin(a) * .36, .96, -.5 + Math.cos(a) * .36, '#16222c'); } T.box(.26, .3, .3, -.62, .95, .28, OD); E.box(.18, .16, .02, -.62, .98, .44, '#ff5a3a');
    T.box(.07, .3, .07, .46, 1.15, -.14, IRON).box(.1, .14, .62, .46, 1.33, -.02, IRON).rod(.026, .75, .46, 1.35, .62, IRON, 'z', .026, 8).box(.14, .16, .2, .62, 1.3, -.04, OD).rod(.012, 1.9, -.95, 1.7, -1.6, IRON, 'y', .005, 5).rod(.035, .14, -.95, .82, -1.6, DK);
    // ---- the cannon, its hinge at z 0
    G.box(.72, .46, .5, 0, 0, .12, OD).box(.52, .34, .3, 0, 0, .46, IRON).rod(.155, .9, 0, 0, .95, OL, 'z', .14, 16).rod(.115, 3, 0, 0, 2.3, OL, 'z', .1, 16).rod(.165, .62, 0, 0, 2.15, OD, 'z', .165, 16).rod(.17, .46, 0, 0, 3.86, IRON, 'z', .15, 14).rod(.075, .02, 0, 0, 4.1, '#050505', 'z', .075, 12).rod(.17, .1, 0, 0, 3.2, RED, 'z', .17, 16); for (const e of [-1, 1]) G.box(.06, .16, .2, e * .16, 0, 3.88, '#050505'); G.rod(.03, .5, .26, .08, .5, IRON, 'z', .03, 8);
    // ---- one wheel (one metre across its radius, scaled where it goes), one link of the track
    for (const e of [-1, 1]) { W.put(new X.CylinderGeometry(1, 1, .2, 20).rotateZ(PI / 2).translate(e * .17, 0, 0), DK).put(new X.CylinderGeometry(.8, .8, .03, 18).rotateZ(PI / 2).translate(e * .285, 0, 0), OD).put(new X.CylinderGeometry(.28, .22, .1, 10).rotateZ(-e * PI / 2).translate(e * .33, 0, 0), MID); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; W.put(new X.BoxGeometry(.03, .17, .17).translate(e * .3, Math.cos(a) * .55, Math.sin(a) * .55), DK); } }
    L.box(.62, .05, GAP * .86, 0, 0, 0, IRON).box(.56, .045, .06, 0, -.04, 0, '#474a48').box(.07, .1, .09, 0, .06, 0, IRON); for (const e of [-1, 1]) L.box(.05, .07, GAP * .9, e * .3, 0, 0, '#474a48');
    const lit = K.pic(64, 64, (c, w) => { const q = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,240,205,1)'); q.addColorStop(.25, 'rgba(255,225,170,.35)'); q.addColorStop(1, 'rgba(255,210,150,0)'); c.clearRect(0, 0, w, w); c.fillStyle = q; c.fillRect(0, 0, w, w); }), shade = K.pic(64, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.filter = 'blur(7px)'; c.fillStyle = 'rgba(255,255,255,.62)'; c.fillRect(12, 12, w - 24, h - 24); });
    // The mark on both cheeks of the turret, flat on the slope of the plate.
    const badge = (e) => { const g = new X.PlaneGeometry(.46, .46), v = [e * 1.3, .57, -.72], out = new X.Vector3(e * .54, .32, 0).normalize(), up = new X.Vector3(e * -.32, .54, 0).normalize(), right = new X.Vector3().crossVectors(up, out); return g.applyMatrix4(new X.Matrix4().makeBasis(right, up, out).setPosition(v[0] + out.x * .06, v[1] + out.y * .06, v[2])); };
    return { hull: H.geo(), turret: T.geo(), gun: G.geo(), light: E, lit: E.geo(), wheel: W.geo(), link: L.geo(), badge: [badge(-1), badge(1)], shadow: new X.PlaneGeometry(4.9, 9.2).rotateX(-PI / 2).translate(0, .1, 0), steel: new X.MeshStandardMaterial({ map: armour(), vertexColors: true, roughness: .72, metalness: .25 }), dull: new X.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .4 }), glow: new X.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), sign: new X.MeshStandardMaterial({ map: mark(), transparent: true, roughness: .6, side: X.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), halo: new X.SpriteMaterial({ map: lit, blending: X.AdditiveBlending, depthWrite: false, transparent: true, opacity: .5 }), dark: new X.MeshBasicMaterial({ map: shade, color: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -8 }) };
  }
  function make() {
    const Q = kit = kit || parts(), g = new X.Group(), body = new X.Group(), tur = new X.Group(), gun = new X.Group(), add = (p, geo, m) => { const q = new X.Mesh(geo, m); q.frustumCulled = false; p.add(q); return q; }, u = g.userData; g.rotation.order = body.rotation.order = 'YXZ';
    add(body, Q.hull, Q.steel); tur.position.set(0, TOP, -.15); add(tur, Q.turret, Q.steel); for (const b of Q.badge) add(tur, b, Q.sign); gun.position.set(0, .36, FWD); const tube = add(gun, Q.gun, Q.steel); tur.add(gun); body.add(tur); add(body, Q.lit, Q.glow); add(g, Q.shadow, Q.dark).renderOrder = 2; g.add(body);
    // The two lamps on the turret belong to it, but they are as good as still; the halos show that somebody is in.
    const hs = [-1, 1].map((e) => { const s = new X.Sprite(Q.halo); s.position.set(e * 1.32, 1.51, 3.42); s.scale.set(1.2, .9, 1); body.add(s); return s; }), wh = new X.InstancedMesh(Q.wheel, Q.dull, WHEELS.length * 2), li = new X.InstancedMesh(Q.link, Q.dull, LINKS * 2), o = new X.Object3D(), run = [0, 0]; for (const m of [wh, li]) { m.frustumCulled = false; g.add(m); }
    function tracks() {
      let n = 0; for (const s of [0, 1]) { const x = s ? SIDE : -SIDE; WHEELS.forEach(([z, y, r], k) => { o.position.set(x, y, z); o.rotation.set(run[s] / r, 0, 0); o.scale.set(1, r, r); o.updateMatrix(); wh.setMatrixAt(k * 2 + s, o.matrix); }); o.scale.set(1, 1, 1);
        let at = ((-run[s] % GAP) + GAP) % GAP, i = 1; for (let k = 0; k < LINKS; k++, at += GAP) { while (i < PATH.S.length - 1 && PATH.S[i] < at) i++; const a = PATH.L[i - 1], b = PATH.L[i], f = (at - PATH.S[i - 1]) / (PATH.S[i] - PATH.S[i - 1] || 1); o.position.set(x, a[1] + (b[1] - a[1]) * f, a[0] + (b[0] - a[0]) * f); o.rotation.set(-Math.atan2(b[1] - a[1], b[0] - a[0]), 0, 0); o.updateMatrix(); li.setMatrixAt(n++, o.matrix); } }
      wh.instanceMatrix.needsUpdate = li.instanceMatrix.needsUpdate = true;
    }
    let kick = 0, rock = 0, rv = 0; u.yaw = u.pitch = 0;
    /** m: metres on; w: how far it turned (to the left is more): one track goes further than the other, or they go against each other. */
    u.roll = (m, w, lean, on) => { if (m || w) { run[0] += m + w * SIDE; run[1] += m - w * SIDE; tracks(); } body.rotation.z = lean; for (const s of hs) s.visible = on; };
    /** Turns the turret to yaw (from straight ahead) and lifts the gun, at the pace of something this heavy. */
    u.aim = (yaw, pitch, dt) => { u.yaw = ang(u.yaw + clamp(ang(yaw - u.yaw), -2.1 * dt, 2.1 * dt)); u.pitch += clamp(clamp(pitch, -.16, .5) - u.pitch, -1.2 * dt, 1.2 * dt); tur.rotation.y = u.yaw; gun.rotation.x = -u.pitch; kick *= Math.exp(-4.5 * dt); tube.position.z = -.6 * kick; const n = Math.min(4, Math.ceil(dt / .016)); for (let i = 0; i < n; i++) { rv += (-rock * 60 - rv * 7) * dt / n; rock += rv * dt / n; } body.rotation.x = rock * Math.cos(u.yaw) * -1; };
    /** At once, for a shot we hear of only when it is out. */
    u.point = (yaw, pitch) => { tur.rotation.y = u.yaw = ang(yaw); u.pitch = clamp(pitch, -.16, .5); gun.rotation.x = -u.pitch; };
    u.fire = () => { kick = 1; rv += .42; };
    u.muzzle = (v) => { gun.updateWorldMatrix(true, false); return v.set(0, 0, 4.15).applyMatrix4(gun.matrixWorld); };
    tracks(); u.roll(0, 0, 0, false); return g;
  }
  /** The one tank that is heard best, diesel and tracks. level: 0..1, nothing when it is 0; v: metres a second; work: somebody has a foot on it. Revs rise with the work, the tracks run as fast as it rolls. */
  let voice = null; function sound(level, v = 0, work = false) {
    if (typeof A === 'undefined' || !A || typeof snd === 'undefined' || !snd) return; if (!(level > .01)) { if (voice) { const q = voice; voice = null; for (const o of [q.e, q.t]) { o.g.gain.setTargetAtTime(0, A.currentTime, .15); try { o.s.stop(A.currentTime + .9); } catch (e) {} } } return; }
    if (!voice) { const e = window.GUN && GUN.endless && GUN.endless('tank'), t = e && GUN.endless('tracks'); if (!t) { if (e) e.s.stop(); return; } voice = { e, t }; }
    const n = A.currentTime, s = Math.min(1, Math.abs(v) / 16), r = Math.min(1, s * .75 + (work ? .25 : 0)); voice.e.s.playbackRate.setTargetAtTime(.82 + r * .5, n, .3); voice.e.g.gain.setTargetAtTime(level * (.42 + .3 * r), n, .15); voice.t.s.playbackRate.setTargetAtTime(.7 + s * .6, n, .2); voice.t.g.gain.setTargetAtTime(level * .5 * Math.min(1, s * 2.4), n, .15);
  }
  window.RIFTTANK = { make, sound, get voice() { return voice; }, CANNON };
})();
