// The realistic guns: modelled and painted outside the game (game/assets/guns/<id>.glb, made by tools/guns.py), about 1 MB each. A model is only
// fetched when somebody looks at it in the Market or takes it into Riftfall; until it is there, or when it does not arrive, a gun from the
// armory stands in. The files have the axes of hands.js: muzzle along +z, y up, metres, the pad of the trigger always at SPOT. Parts that
// move are nodes of their own: trigger, mag, handle, turn (a bolt turned by hand), pump, lever, hammer, cylinder, optic (its own sight), pane (the glass in it), legs.
// Exposes window.IRONS {has(id), get(id), ready(id), warm(id), make(id, dim, on), like(id)}. Tells GRIP and PARTS where hands and parts go.
(() => {
  if (typeof THREE === 'undefined' || !THREE.GLTFLoader || !window.PICS || !PICS.guns || !window.HANDS || !window.GUNWORK) return;
  const X = THREE, V3 = X.Vector3, PI = Math.PI, { clamp, smooth } = GUNWORK, SPOT = [3.6, -3.6], got = {}, ready = {}, lost = {}, used = [];
  /**
   * Each gun as it was drawn, in its own cm (ahead, up). T: the pad of the trigger, the same as in tools/guns.py. R: the middle of the grip. k: how far it leans
   * back. L: where the left hand holds, `least` the furthest back it may go, s how. muz, back: the ends. port: where cases fly out [ahead, up, out].
   * axis: the line of sight. cross: what lights up in the glass. rail: where another sight stands. brake, under: where a muzzle part and a grip go. slide: how far the handle runs back.
   * like: the gun that stands in. flat: its legs are folded in the file already.
   */
  const GUN = {
    mossback: { T: [-13.3, -6.8], R: [-18.4, -9.4], k: .5, L: [9, -7], least: 4, muz: [70.3, 0], back: -47.5, port: [-6, .8, 2.4], rail: [-3, 2.1], like: 'pinewood', knob: [-13.6, -4.6, 5.5], rest: [-.021, -.030, .052] },
    redliner: { T: [1.3, -6.3], R: [-4.6, -10.5], k: .35, L: [25, -6.5], least: 21, muz: [40.7, 2.4], back: -40.1, port: [4, 1, 3.6], axis: [-.5, 8.6], cross: 'doorway', rail: [7, 5.8], slide: 5, like: 'emberdrum' },
    timberline: { T: [-8.6, -7.6], R: [-13.2, -10.5], k: .3, L: [18.4, -10], s: 'post', a: .35, muz: [41, 0], back: -45.4, port: [2, 0, 2.4], rail: [0, 3.7], brake: [38, .95], slide: 6, like: 'goldmane' },
    wraith: { T: [0, 0], R: [-5, -3.1], k: .45, L: [22.7, -2.4], s: 'post', a: .4, muz: [43.6, 6.7], back: -34.9, port: [3.7, 7.6, 2.8], rail: [6.5, 11.7], brake: [42.6, 1.5], slide: 5, like: 'ghostline' },                     // from its blueprint: tools/wraith.py
    vulcan: { T: [-20.2, -6.5], R: [-24.8, -9.2], k: .4, L: [10, -8.5], least: 7, muz: [81.5, 0], back: -53.8, port: [-10, 1, 3], rail: [-2, 5.1], slide: 9, like: 'redkite', into: 1 },
    sandviper: { T: [-3.4, -5], R: [-9.4, -7.3], k: .6, L: [17, -9.5], least: 15, muz: [24.4, 0], back: -27.1, port: [6.6, 3.6, 2.6], axis: [8.8, 9.6], rail: [0, 5.6], slide: 6, like: 'badger' },
    kodiak: { T: [-6.3, -6.8], R: [-12.4, -10.5], k: .35, L: [19, -12], least: 14, muz: [45, 0], back: -44.7, port: [1, 0, 2.7], rail: [-1, 4.7], brake: [43, .9], slide: 11, like: 'dune' },
    cinder: { T: [-10, -8.3], R: [-14.8, -7.4], k: .45, s: 'cup', muz: [21.2, 1.4], back: -19.8, port: [-7, 0, 3], axis: [-5.3, 6.3], rail: [-5.3, 2.9], out: 1, like: 'thunderclap' },
    outlaw: { T: [-11.3, -5.9], R: [-19.6, -6.8], k: .9, L: [14, -6], least: 9, muz: [46.1, 0], back: -47.8, port: [-5, .5, 2.4], rail: [-4, 2.6], like: 'gatekeeper', loop: [-16, -10.5], into: 1 },
    hammerhead: { T: [-9.8, -6.8], R: [-15, -9.6], k: .3, L: [12, -9], least: 6, muz: [49.6, 0], back: -52, port: [0, 1, 3], rail: [-14, 4.6], brake: [47.6, 1.05], slide: 8, flat: 1, like: 'anvil' },
    bulwark: { T: [-14.6, -4.9], R: [-20.6, -8.6], k: .35, L: [12.3, -7], pump: 8, muz: [47.2, 0], back: -49.4, port: [1.2, .8, 2.4], axis: [-15, 5], rail: [-3, 3.3], like: 'doorman' },
    solstice: { T: [-8, -8.5], R: [-14.6, -12.4], k: .35, L: [20, -9.5], least: 12, muz: [45.4, 0], back: -45.6, port: [.4, 1.4, 2.4], axis: [-8, 5.6], rail: [0, 3.6], slide: 5, like: 'bluejay' },
  };
  const has = (id) => !!(GUN[id] && PICS.guns[id]), at = (o, p) => [p[1] - o.T[1] + SPOT[1], p[0] - o.T[0] + SPOT[0]], place = (o, p) => [0, ...at(o, p).map((v) => v / 100)];      // at: [up, ahead] in the game's cm
  for (const id in GUN) {
    const o = GUN[id], [ry, rz] = at(o, o.R); if (window.GRIP) GRIP.G[id] = { t: [SPOT[1], SPOT[0]], k: o.k, R: [ry, rz], s: o.s, a: o.a, into: o.into, rest: o.rest, L: o.least == null ? 0 : at(o, [o.least, 0])[1] };
    if (window.PARTS) { const F = { sight: [...at(o, o.rail), 0] }; if (o.axis) F.axis = at(o, o.axis); if (o.brake) F.muzzle = [...at(o, [o.brake[0], o.muz[1]]), o.brake[1]]; PARTS.FIT[id] = F; }
  }

  // ---------------------------------------------------------------- fetching
  const unzip = async (r) => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  /** Whole 16-bit steps in the file become metres, measured from the part's own pivot: the hands feel along the real surface. */
  function open(g) {
    const parts = {}; let mat = null; for (const n of g.scene.children) {
      const p = n.geometry.attributes.position, v = new Float32Array(p.count * 3), w = n.userData.pivot, s = n.scale.x, d = [n.position.x - w[0], n.position.y - w[1], n.position.z - w[2]]; for (let i = 0; i < p.count; i++) { v[i * 3] = p.getX(i) * s + d[0]; v[i * 3 + 1] = p.getY(i) * s + d[1]; v[i * 3 + 2] = p.getZ(i) * s + d[2]; }
      n.geometry.setAttribute('position', new X.BufferAttribute(v, 3)); n.geometry.boundingBox = n.geometry.boundingSphere = null; n.geometry.userData.painted = 1; parts[n.name] = { geo: n.geometry, at: w }; mat = n.material;
    }
    for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) if (mat[k]) mat[k].anisotropy = 4; return { parts, mat };
  }
  const load = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error('gun ' + r.status); const b = ASSETS.glb(await unzip(r)); return open(await new Promise((ok, no) => new X.GLTFLoader().parse(b, '', ok, no))); };
  /** Fetches a gun, once. Gives null when it does not arrive; the next one who asks tries again. */
  function get(id) {
    if (!has(id)) return Promise.resolve(null); return got[id] = got[id] || (async () => { return ready[id] = await load(PICS.guns[id]); })().catch((e) => { console.warn('gun', id, e); delete got[id]; lost[id] = Date.now(); return null; });
  }
  /** For the turntable: true when there is something to show, be it the stand-in. */
  function warm(id) { if (!has(id) || ready[id]) return true; if (lost[id] && Date.now() - lost[id] < 8000) return true; get(id); return false; }
  /** The pictures of a gun take 50 MB on the graphics chip. Those not touched for the longest leave it; they come back by themselves when drawn. */
  function touch(id) { const i = used.indexOf(id); if (i >= 0) used.splice(i, 1); used.push(id); while (used.length > 2) { const m = ready[used.shift()].mat; for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) if (m[k]) m[k].dispose(); } }

  // For the hands of other players: the same gun with pictures a quarter as wide. The big ones are let go at once, so that five guns on one street take less room than one of our own.
  const thin = {}, asked = {};
  const small = (t, n) => { const i = t.image, c = document.createElement('canvas'), k = Math.min(1, n / i.width); c.width = Math.max(1, i.width * k); c.height = Math.max(1, i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); const q = new X.CanvasTexture(c); q.flipY = t.flipY; q.encoding = t.encoding; q.wrapS = t.wrapS; q.wrapT = t.wrapT; q.anisotropy = 2; return q; };
  function slender(S, free) { const mat = S.mat.clone(), had = new Map(); for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) { const t = S.mat[k]; if (!t || !t.image) continue; if (!had.has(t)) had.set(t, small(t, k === 'map' || k === 'normalMap' ? 512 : 256)); mat[k] = had.get(t); } if (free) for (const t of had.keys()) { t.dispose(); if (t.image.close) t.image.close(); } return { parts: S.parts, mat }; }
  /** Fetches that one, once; slim(id): is it here? */
  function lean(id) { if (!has(id) || asked[id] || lost['-' + id] && Date.now() - lost['-' + id] < 8000) return; asked[id] = 1; (async () => { thin[id] = ready[id] ? slender(ready[id]) : slender(await load(PICS.guns[id]), true); })().catch((e) => { console.warn('gun', id, e); delete asked[id]; lost['-' + id] = Date.now(); }); }

  // ---------------------------------------------------------------- the model
  /** dim: outdoors, where the sky would wash it out. on: the parts fitted to it. */
  function make(id, dim, on, slim) {
    const o = GUN[id], S = slim ? thin[id] : ready[id], g = new X.Group(), mat = S.mat.clone(), N = {}; if (!slim) touch(id); mat.envMapIntensity = dim ? .9 : 1.15; mat.color.setScalar(dim ? .85 : 1); mat.userData.show = 1.6;
    let glass = null; if (S.parts.pane) { glass = mat.clone(); glass.transparent = true; glass.opacity = .22; glass.depthWrite = false; } for (const k in S.parts) { const p = S.parts[k], m = new X.Mesh(p.geo, k === 'pane' ? glass : mat), n = new X.Group(); n.name = k; n.position.fromArray(p.at); m.castShadow = k !== 'pane'; m.userData.raw = 1; n.add(m); g.add(n); N[k] = n; }
    if (on && on.sight) for (const k of ['optic', 'pane']) if (N[k]) g.remove(N[k]); if (N.legs && dim && !o.flat) N.legs.rotation.x = -PI / 2 + .06;                      // carried: the legs lie along the barrel
    const muz = place(o, o.muz), hold = { R: place(o, o.R), L: o.L ? place(o, o.L) : [.004, -.012 + place(o, o.R)[1], .03 + place(o, o.R)[2]], muz, len: [place(o, [o.back, 0])[2], muz[2]] }; if (o.pump) hold.pump = 1; if (o.out) hold.out = 1;
    if (N.mag) { const b = N.mag.children[0].geometry; b.computeBoundingBox(); const q = b.boundingBox; N.mag.userData.way = [0, N.mag.position.y + q.min.y * .55 + q.max.y * .45, N.mag.position.z + (q.min.z + q.max.z) / 2]; }
    g.userData = { hold, works: works(o, N, HANDS.D.of(id).cd) }; return g;
  }
  /** What moves with every shot. The same handles as GUNWORK.works gives, for HANDS.carry. */
  function works(o, N, cd) {
    const A = { t: 9, open: 0, pull: 0, port: null, turn: null, grab: 0, fire() { A.t = 0; if (N.cylinder) from = turned; }, tick }, home = {}; for (const k in N) home[k] = N[k].position.clone(); let turned = 0, from = 0; const y = place(o, o.port); A.port = [-o.port[2] / 100, y[1], y[2]];
    const stroke = clamp(cd * .75, .04, .11), T = Math.min(.62, cd * .55), loop = o.loop && N.lever && new V3().fromArray(place(o, o.loop)).sub(home.lever), knob = o.knob && N.turn && new V3().fromArray(place(o, o.knob)).setX(-o.knob[2] / 100).sub(home.turn), XX = new V3(1, 0, 0), ZZ = new V3(0, 0, 1);
    /** Where the right hand is while it works the bolt or the lever, for HANDS.carry. */
    if (knob) A.knob = (v) => v.copy(knob).applyAxisAngle(ZZ, N.turn.rotation.z).add(N.turn.position); else if (loop) A.knob = (v) => v.copy(loop).applyAxisAngle(XX, N.lever.rotation.x).sub(loop).add(R0); const R0 = new V3().fromArray(place(o, o.R)); if (knob || loop) A.turn = knob ? N.turn : N.lever;
    function tick(dt) {
      if (A.t > 3) return; A.t += dt; const t = A.t; if (N.trigger) N.trigger.rotation.x = .30 * (1 - smooth((t - .05) / .1));
      if (o.pump) { const u = (t - .2) / T, k = smooth(u / .42) * (1 - smooth((u - .52) / .48)); A.pull = k * o.pump / 100; N.pump.position.z = home.pump.z - A.pull; if (N.handle) N.handle.position.z = home.handle.z - k * .04; A.open = k; return; }
      if (knob) { const u = (t - .22) / Math.min(.8, cd * .68), up = smooth(u / .18) * (1 - smooth((u - .82) / .18)), k = smooth((u - .18) / .26) * (1 - smooth((u - .52) / .28)); N.turn.rotation.z = -up * .95; N.turn.position.z = home.turn.z - k * .07; A.open = k; A.grab = u > -1 && u < 1.12 ? smooth(u / .12 + 1) * (1 - smooth((u - .92) / .2)) : 0; return; }
      if (loop) { const u = (t - .14) / Math.min(.5, cd * .68), k = smooth(u / .42) * (1 - smooth((u - .5) / .42)); N.lever.rotation.x = -k * .85; A.open = k; A.grab = u > 0 && u < 1 ? 1 : 0; if (N.hammer) N.hammer.rotation.x = -.55 * (t < .02 ? 0 : t < .14 ? 0 : smooth((u - .2) / .3)) * (1 - smooth((t - 1.6) / .3)); return; }
      if (N.cylinder) { const k = smooth((t - .12) / .2); turned = from - k * PI / 3; N.cylinder.rotation.z = turned; if (N.hammer) N.hammer.rotation.x = -.6 * smooth((t - .1) / .2) * (1 - smooth((t - .9) / .3)); A.open = 0; return; }
      A.open = t < stroke * .25 ? 1 : 1 - smooth((t - stroke * .25) / (stroke * .75)); if (N.handle) N.handle.position.z = home.handle.z - A.open * (o.slide || 5) / 100; if (N.turn) N.turn.position.z = home.turn.z - A.open * .03;
    }
    return A;
  }
  window.IRONS = { load, GUN, has, get, ready: (id) => !!ready[id], slim: (id) => !!thin[id], lean, warm, make, like: (id) => GUN[id].like, cross: (id) => ready[id] && GUN[id].cross || '' };
})();
