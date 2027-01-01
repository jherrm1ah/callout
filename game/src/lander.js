// The landing ship of Last Protocol, the way out over the lake: an open hold for four cars, a ramp for a bow, the bridge and the engines at the stern. 31 m long.
// How big its hold is and what one runs into is in shared/riftworld.js (SHIP; the ship on the water has lower sides). The middle of the hold stands at the origin,
// the stern looks along +z, the water is at y .3. Exposes window.LANDER {grow(tools), make() -> {g, ramp(0 up .. 1 down, dy), lit(t, on), dispose()}, sound(level)}.
(() => {
  if (!window.THREE || !window.RIFTWORLD) return;
  const X = THREE, PI = Math.PI, WD = RIFTWORLD, SH = WD.SHIP, F = SH.f, B = SH.b, IN = SH.a, OUT = 4.35, END = 21, hash = WD.hash; let T0 = null, shape = null;
  const box = (a, h, b, x = 0, y = 0, z = 0) => new X.BoxGeometry(a, h, b).translate(x, y + h / 2, z);
  const bar = (r, a, b, n = 6) => { const p = new X.Vector3(...a), q = new X.Vector3(...b), d = q.clone().sub(p), g = new X.CylinderGeometry(r, r, d.length(), n, 1); g.applyMatrix4(new X.Matrix4().makeRotationFromQuaternion(new X.Quaternion().setFromUnitVectors(new X.Vector3(0, 1, 0), d.normalize()))); return g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); };
  /** An outline [z, y] with a thickness along x. */
  const pull = (pts, l, x = 0) => { const s = new X.Shape(); pts.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); return new X.ExtrudeGeometry(s, { depth: l, bevelEnabled: false }).rotateY(-PI / 2).translate(l / 2 + x, 0, 0); };
  /** An outline [x, z] with a height. */
  const slab = (pts, h, y) => { const s = new X.Shape(); pts.forEach(([a, b], i) => i ? s.lineTo(a, -b) : s.moveTo(a, -b)); return new X.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-PI / 2).translate(0, y, 0); };
  const HULL = ['#59615f', 5], LIGHT = ['#68706d', 5], DECK = '#33383a', LOW = ['#5e3429', 5], DARK = '#24292a', LINE = '#3d4443', GLASS = '#0c1417', RUST = '#5a3b2a', BRASS = '#8a7440';

  function body() {
    const L = [], rim = [[-B, 5.1], [-B + 1.6, 5.1], [-5.4, 3.7], [B, 3.7]], th = OUT - IN, mid = (OUT + IN) / 2;
    for (const s of [-1, 1]) {
      // a side: the red part under the water, the grey one over it, the rim on top; towards the bow it rises
      L.push([pull([[-B + .9, -.5], [-6, -1.5], [B + .2, -1.5], [B + .2, .55], [-B, .55], [-B, .1]], th, s * mid), LOW], [pull([[-B, .55], [B + .2, .55], [B + .2, 3.7], ...rim.slice().reverse().slice(1)], th, s * mid), HULL]);
      for (let i = 0; i < rim.length - 1; i++) L.push([bar(.1, [s * (OUT + .02), rim[i][1], rim[i][0]], [s * (OUT + .02), rim[i + 1][1], rim[i + 1][0]], 8), LIGHT], [bar(.07, [s * IN, rim[i][1] + .02, rim[i][0]], [s * IN, rim[i + 1][1] + .02, rim[i + 1][0]], 6), LIGHT]);
      L.push([box(.16, .2, 2 * B + 9.6, s * (OUT + .06), 1.75, 4.6), LINE], [box(.1, .1, 2 * B + .2, s * (OUT + .03), .5, .1), DARK]);
      for (let k = 0; k < 13; k++) { const z = -B + .5 + k * 1.58, h = z < -5.4 ? 2.9 : 2.25; if (Math.abs(z - SH.lock.v) > SH.lock.b + .1) L.push([box(.12, h, .16, s * (IN - .03), F, z), LINE]); if (k % 2) L.push([box(.05, 2, .05, s * (OUT + .02), .6, z), LINE]); }
      for (const y of [2.15, 3.05]) L.push([box(.07, .1, 2 * B - .4, s * (IN - .02), y, 0), LINE]);
      // what hangs outside: old tyres on ropes, a ladder, streaks below the scuppers
      for (const z of [-6.2, -2.4, 1.4, 5.2, 9, 14.5, 18.2]) L.push([new X.TorusGeometry(.43, .16, 8, 18).rotateY(PI / 2).translate(s * (OUT + .2), 1.35, z), '#141514'], [bar(.018, [s * (OUT + .16), 1.8, z], [s * (OUT + .05), 3.68, z], 3), '#6b6250']);
      for (let k = 0; k < 22; k++) { const z = -9 + hash(k, s + 2) * 28, l = .3 + hash(k, s + 5) * 1.3; L.push([box(.012, l, .05 + hash(k, s + 7) * .14, s * (OUT + .006), 3.5 - l - hash(k, s + 9) * .4, z), k % 3 ? RUST : '#3b4240']); }
      for (let k = 0; k < 7; k++) L.push([box(.05, .04, .5, s * (OUT + .1), .7 + k * .42, 12.1), LINE]); for (const e of [-.25, .25]) L.push([box(.04, 2.9, .04, s * (OUT + .1), .6, 12.1 + e), LINE]);
      // posts that carry the ramp, its winch and chains
      L.push([box(.62, 1, .7, s * mid, 4.9, -B + .7), LIGHT], [new X.CylinderGeometry(.24, .24, .2, 14).rotateZ(PI / 2).translate(s * (IN - .1), 5.45, -B + .7), DARK]);
    }
    // the bottom, the deck of the hold: plates, strips that grip, rings to tie a car down
    L.push([box(2 * IN + .1, .5, 2 * B - .8, 0, -1.5, .6), LOW], [box(2 * IN, .25, 2 * B + .1, 0, F - .25, 0), DECK], [box(2 * IN, 2.5, .3, 0, -1.35, -B + .6), LOW]);
    for (let k = 0; k < 24; k++) L.push([box(2 * IN - .5, .022, .07, 0, F, -B + .6 + k * .83), k % 6 ? '#454b4c' : '#565d5c']); for (const u of [-2.9, 0, 2.9]) for (let k = 0; k < 6; k++) L.push([new X.TorusGeometry(.1, .022, 5, 12).rotateX(PI / 2).translate(u, F + .03, -8 + k * 3.2), BRASS]);
    for (let k = 0; k < 16; k++) { const w = .4 + hash(k, 1) * 1.1; L.push([box(w, .006, .25 + hash(k, 2) * .9, (hash(k, 3) - .5) * 5.6, F + .002, (hash(k, 4) - .5) * 18), k % 2 ? '#2a2d2d' : '#4a3a2e']); }
    // the stern: rounded at the back, its own deck 3.3 m up
    const plan = (o, e) => [[-o, B], [-o, e - 2.2], [-o + .7, e - .7], [-o + 2, e], [o - 2, e], [o - .7, e - .7], [o, e - 2.2], [o, B]]; L.push([slab(plan(OUT - .25, END - .8), 2.05, -1.5), LOW], [slab(plan(OUT, END), 2.75, .55), HULL], [slab(plan(OUT + .06, END + .06), .16, 3.3), LIGHT], [slab(plan(OUT - .25, END - .3), .03, 3.46), DECK], [box(2 * IN, 2.4, .12, 0, F, B - .02), HULL]);
    for (const u of [-2.3, 2.3]) L.push([box(1.1, 1.9, .08, u, F + .1, B - .1), LINE], [box(.09, .09, .12, u + .38, F + .95, B - .15), BRASS]); for (let k = 0; k < 6; k++) L.push([box(.6, .05, .1, 0, F + .35 + k * .36, B - .14), LIGHT]);
    // the bridge: a wheelhouse whose windows lean out, a deck over it, doors, a searchlight
    L.push([box(5.4, 1.15, 4.4, 0, 3.48, 13.1), HULL], [pull([[10.9, 4.6], [10.55, 5.75], [15.3, 5.75], [15.3, 4.6]], 5.4), HULL], [pull([[10.86, 4.72], [10.6, 5.58], [10.57, 5.57], [10.83, 4.71]], 4.9), GLASS], [box(6.1, .14, 5.5, 0, 5.75, 12.95), LIGHT], [box(6.1, .05, 5.5, 0, 5.9, 12.95), DECK]);
    for (let k = 0; k < 6; k++) L.push([bar(.045, [-2.45 + k * .98, 4.68, 10.84], [-2.45 + k * .98, 5.62, 10.54], 4), LIGHT]); for (const s of [-1, 1]) { for (const z of [11.6, 12.7]) L.push([box(.05, .68, .85, s * 2.7, 4.8, z), GLASS]); L.push([box(.07, 1.95, .8, s * 2.7, 3.5, 14.4), LINE], [box(.1, .34, .34, s * 2.71, 4.75, 14.4), GLASS], [new X.CylinderGeometry(.24, .24, .34, 14).rotateX(PI / 2).translate(s * 2.4, 6.35, 10.7), DARK], [new X.CylinderGeometry(.2, .2, .02, 14).rotateX(PI / 2).translate(s * 2.4, 6.35, 10.52), '#cfc8a8'], [bar(.04, [s * 2.4, 5.9, 10.7], [s * 2.4, 6.2, 10.7]), DARK],
      [new X.TorusGeometry(.34, .09, 8, 18).rotateY(PI / 2).translate(s * 2.8, 4.25, 13.55), '#9a5a34']); }
    // mast with its aerials and the radar, two funnels, boats and drums, rails all round
    L.push([bar(.11, [0, 5.9, 14.3], [0, 11, 14.3], 8), LIGHT], [bar(.06, [-1.2, 5.9, 15.1], [0, 9, 14.3], 5), LIGHT], [bar(.06, [1.2, 5.9, 15.1], [0, 9, 14.3], 5), LIGHT], [box(2.8, .09, .09, 0, 9.3, 14.3), LIGHT], [box(1.9, .24, .14, 0, 8.25, 13.85), '#8b918c'], [box(.3, .2, .6, 0, 8.05, 14.05), DARK]); for (const u of [-1.3, -.7, 1.3]) L.push([bar(.014, [u, 9.3, 14.3], [u, 11.4 - Math.abs(u), 14.3], 3), DARK]);
    for (const s of [-1, 1]) { L.push([new X.CylinderGeometry(.34, .4, 2.3, 14).translate(s * 1.5, 4.6, 16.9), LIGHT], [new X.CylinderGeometry(.36, .36, .4, 14).translate(s * 1.5, 5.6, 16.9), DARK], [new X.CylinderGeometry(.24, .24, .5, 10).rotateX(.5).translate(s * 1.5, 5.95, 17.05), '#151616']); for (let k = 0; k < 3; k++) L.push([new X.CylinderGeometry(.27, .27, .85, 14).translate(s * 3.4, 3.92, 17.1 - k * .62), k % 2 ? '#4b5a45' : '#43484a']); }
    L.push([new X.CylinderGeometry(.36, .48, 1.9, 4, 1).rotateY(PI / 4).rotateZ(PI / 2).translate(0, 4.05, 19), '#3c4145'], [box(1.5, .55, .8, 0, 3.48, 17.9), LIGHT]);
    const P = [[-OUT + .12, 10.5], [-OUT + .12, 18.9], [-OUT + .8, 20.2], [-2.4, 20.85], [2.4, 20.85], [OUT - .8, 20.2], [OUT - .12, 18.9], [OUT - .12, 10.5]]; for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [c, d] = P[i + 1], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 1.5)); for (const y of [3.95, 4.4]) L.push([bar(.025, [a, y, b], [c, y, d], 4), LIGHT]); for (let k = 0; k < n; k++) L.push([bar(.03, [a + (c - a) * k / n, 3.45, b + (d - b) * k / n], [a + (c - a) * k / n, 4.42, b + (d - b) * k / n], 4), LIGHT]); }
    for (let i = 0; i < 4; i++) { const [a, b, c, d] = [[-2.95, 10.3, 2.95, 10.3], [2.95, 10.3, 2.95, 15.6], [2.95, 15.6, -2.95, 15.6], [-2.95, 15.6, -2.95, 10.3]][i]; L.push([bar(.025, [a, 6.8, b], [c, 6.8, d], 4), LIGHT], [bar(.03, [a, 5.9, b], [a, 6.82, b], 4), LIGHT], [bar(.03, [(a + c) / 2, 5.9, (b + d) / 2], [(a + c) / 2, 6.82, (b + d) / 2], 4), LIGHT]); }
    return L;
  }
  /** The ramp, lying out along -z from its hinge: ribs, strips that grip, the worn lip. Its outer face is the bow. */
  function ramp() { const l = Math.hypot(SH.ramp, .4) + .15, w = IN - .06, L = [[box(2 * w, .2, l, 0, -.2, -l / 2), HULL], [box(2 * w, .1, .6, 0, -.2, -l - .1), LINE]]; for (let k = 0; k < 15; k++) L.push([box(2 * w - .7, .045, .1, 0, 0, -.4 - k * (l - .7) / 14), '#6d7472']); for (const s of [-1, 1]) { L.push([box(.18, .28, l, s * (w - .09), -.18, -l / 2), LIGHT]); L.push([box(.16, .24, l - .5, s * 1.2, -.42, -l / 2), LINE]); } for (let k = 0; k < 5; k++) L.push([box(2 * w - .2, .22, .14, 0, -.4, -.8 - k * 1.4), LINE]); return L; }
  function glow() { const e = document.createElement('canvas'); e.width = e.height = 64; const g = e.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.18, '#ffffffb0'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new X.CanvasTexture(e); }
  /** Its number, white and rubbed off. */
  function word() { const e = document.createElement('canvas'); e.width = 256; e.height = 96; const g = e.getContext('2d'); g.font = '800 84px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c9ccc4'; g.fillText('L 417', 128, 52); g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 420; k++) { g.fillStyle = `rgba(0,0,0,${.2 + hash(k, 3) * .6})`; g.fillRect(hash(k, 1) * 256, hash(k, 2) * 96, 1 + hash(k, 4) * 4, 1 + hash(k, 5) * 7); } const t = new X.CanvasTexture(e); t.encoding = X.sRGBEncoding; return t; }

  function grow(T) { T0 = T; shape = null; }
  function make() {
    if (!T0) return null; const T = T0, S = shape || (shape = { body: T.model(body()), ramp: T.model(ramp()), m: Object.assign(T.mason(), { side: X.DoubleSide }), w: T.hazy(new X.MeshLambertMaterial({ map: word(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 'plain'), glow: glow() }), g = new X.Group();
    const hull = new X.Mesh(S.body, S.m), hinge = new X.Group(), plate = new X.Mesh(S.ramp, S.m); for (const o of [hull, plate]) o.castShadow = o.receiveShadow = true; hinge.add(plate); hinge.position.set(0, F, -B + .06); g.add(hull, hinge);
    for (const s of [-1, 1]) { const w = new X.Mesh(new X.PlaneGeometry(3, 1.12), S.w); w.position.set(s * (OUT + .03), 2.85, -7.2); w.rotation.y = s * PI / 2; g.add(w); }
    const lamp = (c, x, y, z, k) => { const o = new X.Sprite(new X.SpriteMaterial({ map: S.glow, color: c, transparent: true, depthWrite: false, blending: X.AdditiveBlending, fog: false })); o.scale.setScalar(k); o.position.set(x, y, z); g.add(o); return o; }, N = [lamp(0xff2a18, 3.1, 6.2, 12, 1.1), lamp(0x22ff66, -3.1, 6.2, 12, 1.1), lamp(0xffffff, 0, 11.1, 14.3, 1.5)], beam = [-1, 1].map((s) => lamp(0xffe2b0, s * 2.4, 6.35, 10.4, 2.6)), warm = [-6, 0, 6].flatMap((z) => [-1, 1].map((s) => lamp(0xffc27a, s * 3.35, 3.2, z, 1.5)));
    const up = -1.42; return { g, /** k: 0 up, 1 down; dy: where its foot is, over the keel line. */ ramp(k, dy = 0) { const to = Math.atan2(F - dy, SH.ramp); hinge.rotation.x = -(up + (to - up) * (k * k * (3 - 2 * k))); },
      lit(t, on) { N[2].material.opacity = t % 2 < 1 ? .9 : .25; for (const l of beam) l.material.opacity = on ? .85 : 0; for (const l of warm) l.material.opacity = on ? .5 : .12; },
      dispose() { g.traverse((q) => { if (q.isSprite) q.material.dispose(); else if (q.isMesh && q.material === S.w) q.geometry.dispose(); }); } };
  }
  /** Two slow diesels and the water at the hull: level 0..1, nothing when it is 0. */
  let run = null; function sound(level) {
    if (typeof snd === 'undefined' || !snd || typeof A === 'undefined' || !A) return; if (!run && level > .01 && window.GUN && GUN.endless) { const q = GUN.endless('ship'); if (q) { run = q; run.real = true; } } if (!run) { if (!(level > .01)) return; const n = A.sampleRate | 0, len = n * 2, b = A.createBuffer(1, len, n), d = b.getChannelData(0); let lo = 0, mi = 0; for (let i = 0; i < len; i++) { const t = i / n, w = Math.random() * 2 - 1; lo += (w - lo) * .03; mi += (w - mi) * .16; const p = (t * 13) % 1, q = (t * 13.5 + .4) % 1; d[i] = lo * 3.4 * (Math.exp(-p * 5) + .8 * Math.exp(-q * 5)) + Math.sin(2 * PI * 39 * t) * .16 * Math.exp(-p * 3) + mi * .1 * (1 + .5 * Math.sin(2 * PI * .5 * t)); } for (let i = 0; i < 900; i++) { const k = i / 900; d[i] = d[i] * k + d[len - 900 + i] * (1 - k); } const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.loop = true; s.loopEnd = (len - 900) / n; g.gain.value = 0; s.connect(g); g.connect(snd.out); s.start(); run = { s, g }; }
    run.g.gain.setTargetAtTime(Math.min(.6, level * (run.real ? .6 : .5)), A.currentTime, .25); if (level <= 0) { const q = run; run = null; q.g.gain.setTargetAtTime(0, A.currentTime, .1); try { q.s.stop(A.currentTime + .6); } catch (e) {} }
  }
  window.LANDER = { grow, make, sound };
})();
