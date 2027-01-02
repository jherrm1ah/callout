// Runs in the game's page (tools/shots.js puts it there): photographs one car in a photo studio, on nothing, so a
// picture can be laid behind it. Same models, paint and skins as in the game. studio({car, skin, a, h, d, fov, aim, w, ht})
// With `gun` it photographs that roof weapon by itself; the camera's height and aim then count from the roof.
window.studio = (() => {
  const X = THREE; let R2 = null, env = null, S2 = null, floor = null, key = null;
  function open(w, h) {
    if (!R2) {
      const c = document.createElement('canvas'); R2 = new X.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }); R2.setClearColor(0, 0); R2.outputEncoding = X.sRGBEncoding; R2.toneMapping = X.ACESFilmicToneMapping; R2.toneMappingExposure = 1.02; R2.shadowMap.enabled = true; R2.shadowMap.type = X.PCFSoftShadowMap;
      // Softboxes: a long one overhead, tall ones at the sides, a red one behind, and a dark floor.
      const B = new X.Scene(), box = (col, k, sx, sy, x, y, z) => { const m = new X.Mesh(new X.PlaneGeometry(sx, sy), new X.MeshBasicMaterial({ color: new X.Color(col).multiplyScalar(k), side: X.DoubleSide, toneMapped: false })); m.position.set(x, y, z); m.lookAt(0, .6, 0); B.add(m); };
      B.background = new X.Color(0x0d0e10); box(0xffffff, 3.4, 2.2, 12, .4, 6.5, 0); box(0xffffff, 1.7, 9, 2.4, -8, 3.2, 3); box(0xfff4ec, 2.2, 7, 2, 8, 3, 4); box(0xffffff, 1.1, 8, 1.1, 0, 1.4, 11); box(0xff2a1c, 2.6, 8, 2.6, 3, 2.4, -10); box(0x090909, 1, 60, 60, 0, -1.2, 0);
      const pm = new X.PMREMGenerator(R2); env = pm.fromScene(B, .02).texture;
      S2 = new X.Scene(); S2.environment = env; S2.add(new X.HemisphereLight(0xffffff, 0x222428, .28)); key = new X.DirectionalLight(0xffffff, 1.25); key.position.set(-3.5, 7, 4.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 9; key.shadow.bias = -.0006; key.shadow.normalBias = .03; Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 }); S2.add(key);
      const top = new X.DirectionalLight(0xffffff, .35); top.position.set(0, 9, -.5); top.castShadow = true; top.shadow.mapSize.set(1024, 1024); top.shadow.radius = 14; top.shadow.bias = -.0006; top.shadow.normalBias = .03; Object.assign(top.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 14 }); S2.add(top);
      const rim = new X.DirectionalLight(0xff4a38, .9); rim.position.set(4, 3, -7); S2.add(rim);
      floor = new X.Mesh(new X.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), new X.ShadowMaterial({ opacity: .62 })); floor.receiveShadow = true; S2.add(floor);
    }
    R2.setPixelRatio(1); R2.setSize(w, h, false);
  }
  let was = null;
  return async function ({ car: id, skin, lvl, a = .7, h = .95, d = 7.2, fov = 26, aim = [0, .58, 0], w = 1600, ht = 900, roll = 0, turn = .28, shadow = .62, type = 'image/png', q, gun, bg }) {
    if (curCar !== id) swapCar(id); if (window.GARAGE) GARAGE.stop(); if (lvl) MYTHIC.look(skin, lvl); else if (skin != null) SKINS.look(skin); else SKINS.look('');
    for (let i = 0; i < 200 && !applied; i++) await new Promise((r) => setTimeout(r, 40)); for (const k in OPT) apply(k); if (skin != null) apply('Skin'); if (lvl) { for (let i = 0; i < 100 && !(MYTHIC.fitted.get(window.car || car) || {}).all; i++) await new Promise((r) => setTimeout(r, 40)); await new Promise((r) => setTimeout(r, 500)); CARLAB.MYT.value = 1.35; }
    open(w, ht); if (bg != null) R2.setClearColor(bg, 1); else R2.setClearColor(0, 0); if (was) S2.remove(was); const g = was = new X.Group(); if (gun) { const r = GUN.fit(g, id, null, gun); r.g.position.set(0, .01, 0); r.fl.visible = false; r.head.rotation.x = .02; if (r.head2) { r.g.position.y = -.09; r.head.position.x = .3; r.head2.position.x = -.3; const lid = new X.Mesh(new X.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new X.MeshBasicMaterial({ colorWrite: false })); lid.renderOrder = -1; g.add(lid); } if (r.lit) r.lit.color.setScalar(1.25); } else g.add(bodyM.clone(true)); if (!gun) wheels.forEach((o, i) => { const c = o.clone(true); if (c.position.z > 0) c.rotation.y += turn; g.add(c); }); if (lvl) for (const o of car.children) if (/^myth(kit|pipes)/.test(o.name)) { const c = o.clone(true), flat = []; c.traverse((q) => { if (bg == null && q.isMesh && (q.material.blending === X.AdditiveBlending && q.material.map || q.userData.fx)) flat.push(q); }); flat.forEach((q) => q.parent.remove(q)); g.add(c); }
    g.traverse((o) => { if (!o.isMesh) return; o.castShadow = !(o.material.transparent && o.material.opacity < .5); o.receiveShadow = true; o.layers.mask = 1; o.frustumCulled = false; if (o.name === 'uglow') o.visible = false; }); S2.add(g); floor.material.opacity = shadow;
    const cam2 = new X.PerspectiveCamera(fov, w / ht, .05, 60); cam2.position.set(Math.sin(a) * d, h, Math.cos(a) * d); cam2.up.set(Math.sin(roll), Math.cos(roll), 0); cam2.lookAt(...aim); CARLAB.SKT.value = 1;
    key.position.set(Math.sin(a - 1.1) * 5.5, 7, Math.cos(a - 1.1) * 5.5);
    for (let i = 0; i < 3; i++) R2.render(S2, cam2); return R2.domElement.toDataURL(type, q);
  };
})();
