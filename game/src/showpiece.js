// The piece on display in the lobby (the DISPLAY page of the Drivers screen): Meridian, made and painted by tools/meridian.py, game/assets/show/meridian.glb.
// Only something to look at. It is no weapon of HANDDATA: it cannot be bought, carried or fired. It lies on a stand that turns, or in the driver's hands (HERO.make(id, true)).
// Exposes window.SHOWPIECE {ready(), get(), make(), stand(), rest(), WAY}.
(() => {
  if (typeof THREE === 'undefined' || !window.PICS || !PICS.show || !window.IRONS || !window.GRIP || !window.GUNWORK) return;
  const X = THREE, ID = 'meridian', URL_ = PICS.show[ID]; let kit = null, asked = null, base = null;
  // In the game's cm, as in GRIP: the trigger, the middle of the grip, where the left hand lies under the shroud.
  GRIP.G[ID] = { t: [-3.6, 3.6], k: .38, R: [-5.6, -4.2], L: 23.2, M: 25, th: 'ahead', ref: .082, roll: 1.15, tw: -.95, rr: .090, up: -.008, tr: 'lay', rest: [-.0255, -.0125, .076] };
  const HOLD = () => ({ R: [0, -.056, -.042], L: [0, .004, .232], muz: [0, .011, .455], len: [-.365, .455] });
  /** Carried ready: the stock up by the right shoulder, the muzzle steeply down to the driver's left, close to the chest, elbows out. The same words as WAY in hero.js. */
  const WAY = { name: 'Meridian', at: ['s', -.135, -.225, .205], to: [.62, -.70, .32], edge: [-.50, -.58, .30], elR: [-1, -.62, -.18], elL: [1, -.22, -.34], turn: [0, -.16, 0], chest: [.02, -.05, 0], head: [.02, .20, -.02], hip: .02 };
  /** The lamps the piece mirrors: a long one above, two thin ones at the sides, one behind, and a wall in front that darkens towards the floor. Between them it is dark: that is what makes metal look like metal. */
  let lamps = null; function light() {
    if (lamps) return lamps; const B = new X.Scene(); B.background = new X.Color(.018, .020, .024);
    for (const [c, k, x, y, z, a, b] of [[0xffffff, 9, 0, 4, 1.4, 6, .7], [0xffd2a0, 9, -4.4, 1.2, 1.8, .7, 4.5], [0x9cc4ff, 9, 4.4, 1.2, 1.2, .7, 4.5], [0xd8e8ff, 7, 0, 1.9, -4.5, 7, .5], [0xffffff, 1.5, -.8, 2.2, 5, 5, .8], [0xffffff, .62, -.8, 1.0, 5.4, 5, 1.2], [0xe8eeff, .22, 0, -.4, 5.4, 8, 1.4], [0xc8d4e8, .07, 0, -3, 1, 9, 6]]) { const m = new X.Mesh(new X.PlaneGeometry(a, b), new X.MeshBasicMaterial({ color: new X.Color(c).multiplyScalar(k), side: X.DoubleSide, toneMapped: false })); m.position.set(x, y, z); m.lookAt(0, 0, 0); B.add(m); }
    const P = new X.PMREMGenerator(R); lamps = P.fromScene(B, .012).texture; P.dispose(); return lamps;
  }
  function get() { return asked = asked || IRONS.load(URL_).then((k) => (kit = k)).catch((e) => { console.warn('display', e); asked = null; return null; }); }
  /** soft: in the hands it lies aslant and would mirror the lamp above all over. */
  function make(soft) {
    const g = new X.Group(), mat = soft ? kit.mat.clone() : kit.mat; mat.envMap = light(); mat.envMapIntensity = soft ? .5 : .85;
    for (const k in kit.parts) { let m = mat; if (k === 'pane') { m = mat.clone(); m.transparent = true; m.opacity = .24; m.depthWrite = false; } const o = new X.Mesh(kit.parts[k].geo, m); o.castShadow = k !== 'pane'; o.receiveShadow = k !== 'pane'; o.frustumCulled = false; g.add(o); }
    const none = new X.MeshBasicMaterial({ visible: false }); for (const [w, h] of [[.0445, .028], [.030, .046], [.016, .050], [.004, .050]]) { const o = new X.Mesh(new X.BoxGeometry(w, h, .175), none); o.position.set(0, .0125, .272); g.add(o); }      // never drawn: to the fingers the shroud is solid, so that none slips into a slot
    g.userData = { id: ID, hold: HOLD() }; return g;
  }
  /** The stand: a slab and two padded forks. The shade under the piece is painted on it, so that the piece has weight in any light. */
  function stand() {
    if (base) return base; base = new X.Group(); const env = light(), M = (c, r, m) => new X.MeshStandardMaterial({ color: new X.Color(c).convertSRGBToLinear(), roughness: r, metalness: m, envMap: env, envMapIntensity: .16 }), dark = M(0x1c1e22, .55, .6), pad = M(0x101114, .92, 0), put = (g, m, x, y, z) => { const o = new X.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; base.add(o); return o; };
    const P = make(); P.position.set(0, .225, -.045); base.add(P);
    const slab = new X.Shape(), a = .115, b = .40, r = .03; slab.moveTo(-a + r, -b); slab.lineTo(a - r, -b); slab.quadraticCurveTo(a, -b, a, -b + r); slab.lineTo(a, b - r); slab.quadraticCurveTo(a, b, a - r, b); slab.lineTo(-a + r, b); slab.quadraticCurveTo(-a, b, -a, b - r); slab.lineTo(-a, -b + r); slab.quadraticCurveTo(-a, -b, -a + r, -b);
    put(new X.ExtrudeGeometry(slab, { depth: .022, bevelThickness: .003, bevelSize: .003, bevelSegments: 2, curveSegments: 8 }).rotateX(Math.PI / 2), dark, 0, 0, 0);
    // [ahead, how high its cup is]: under the shroud and under the comb of the stock.
    for (const [z, top, w] of [[.285, .2110, .0205], [-.238, .2215, .0168]]) { put(new X.BoxGeometry(.020, top - .010, .013), dark, 0, (top - .010) / 2, z); put(new X.BoxGeometry(w * 2 + .012, .007, .018), dark, 0, top - .0095, z); put(new X.BoxGeometry(w * 2 + .002, .006, .018), pad, 0, top - .003, z); for (const s of [-1, 1]) put(new X.BoxGeometry(.005, .021, .018), pad, s * (w + .0035), top + .0045, z); }
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const q = c.getContext('2d'); q.filter = 'blur(7px)'; q.fillStyle = '#000'; q.globalAlpha = .8; q.fillRect(23, 14, 18, 228); q.fillRect(19, 84, 26, 60); const t = new X.CanvasTexture(c), sh = new X.Mesh(new X.PlaneGeometry(.23, .80).rotateX(-Math.PI / 2), new X.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); sh.position.y = .0035; base.add(sh); return base;
  }
  /** Nobody looks any more: its pictures leave the graphics chip and come back by themselves. */
  const rest = () => { if (kit) for (const k of ['map', 'normalMap', 'roughnessMap']) if (kit.mat[k]) kit.mat[k].dispose(); };
  window.SHOWPIECE = { ready: () => !!kit, get, make, stand, rest, WAY };
})();
