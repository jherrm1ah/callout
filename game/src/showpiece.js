// The piece on display in the lobby (the DISPLAY page of the Drivers screen): Meridian, made and painted by tools/meridian.py, game/assets/show/meridian.glb.
// Only something to look at. It is no weapon of HANDDATA: it cannot be bought, carried or fired. It hangs free and turns with the finger.
// Exposes window.SHOWPIECE {ready(), get(), make(), stand(), rest()}.
(() => {
  if (typeof THREE === 'undefined' || !window.PICS || !PICS.show || !window.IRONS || !window.GRIP || !window.GUNWORK) return;
  const X = THREE, ID = 'meridian', URL_ = PICS.show[ID]; let kit = null, asked = null, base = null;
  /** The lamps the piece mirrors: a long one above, two thin ones at the sides, one behind, and a wall in front that darkens towards the floor. Between them it is dark: that is what makes metal look like metal. */
  let lamps = null; function light() {
    if (lamps) return lamps; const B = new X.Scene(); B.background = new X.Color(.018, .020, .024);
    for (const [c, k, x, y, z, a, b] of [[0xffffff, 9, 0, 4, 1.4, 6, .7], [0xffd2a0, 9, -4.4, 1.2, 1.8, .7, 4.5], [0x9cc4ff, 9, 4.4, 1.2, 1.2, .7, 4.5], [0xd8e8ff, 7, 0, 1.9, -4.5, 7, .5], [0xffffff, 1.5, -.8, 2.2, 5, 5, .8], [0xffffff, .62, -.8, 1.0, 5.4, 5, 1.2], [0xe8eeff, .22, 0, -.4, 5.4, 8, 1.4], [0xc8d4e8, .07, 0, -3, 1, 9, 6]]) { const m = new X.Mesh(new X.PlaneGeometry(a, b), new X.MeshBasicMaterial({ color: new X.Color(c).multiplyScalar(k), side: X.DoubleSide, toneMapped: false })); m.position.set(x, y, z); m.lookAt(0, 0, 0); B.add(m); }
    const P = new X.PMREMGenerator(R); lamps = P.fromScene(B, .012).texture; P.dispose(); return lamps;
  }
  function get() { return asked = asked || IRONS.load(URL_).then((k) => (kit = k)).catch((e) => { console.warn('display', e); asked = null; return null; }); }
  function make() {
    const g = new X.Group(), mat = kit.mat; mat.envMap = light(); mat.envMapIntensity = .85;
    for (const k in kit.parts) { let m = mat; if (k === 'pane') { m = mat.clone(); m.transparent = true; m.opacity = .24; m.depthWrite = false; } const o = new X.Mesh(kit.parts[k].geo, m); o.castShadow = k !== 'pane'; o.receiveShadow = k !== 'pane'; o.frustumCulled = false; g.add(o); }
    g.userData = { id: ID }; return g;
  }
  /** The piece as the page shows it: free in the air, nothing under it. */
  function stand() { if (!base) { base = new X.Group(); const P = make(); P.position.set(0, .225, -.045); base.add(P); } return base; }
  /** Nobody looks any more: its pictures leave the graphics chip and come back by themselves. */
  const rest = () => { if (kit) for (const k of ['map', 'normalMap', 'roughnessMap']) if (kit.mat[k]) kit.mat[k].dispose(); };
  window.SHOWPIECE = { ready: () => !!kit, get, make, stand, rest };
})();
