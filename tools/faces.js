// The portraits on the Drivers screen: game/assets/driver-faces.json.   node build.js && node tools/shots.js faces [out folder]
const fs = require('fs'), path = require('path');
module.exports = async ({ pg, out }) => {
  await pg.evaluate(async () => { await PEOPLE.get(); window.requestAnimationFrame = () => 0; for (const c of DRIVERS.CAST) HERO.make(c.id); }); await pg.waitForFunction(() => PEOPLE.ready, null, { timeout: 30000 });
  const o = await pg.evaluate(() => {
    const T = THREE, W = 264, H = 312, o = {}; R.setPixelRatio(1); R.setSize(W * 2, H * 2, false); R.setRenderTarget(null); R.toneMappingExposure = 1.05;
    for (const c of DRIVERS.CAST) {
      // In their stance, chin down, the weapon at the edge of the picture, before a wall in their colour.
      const s = new T.Scene(), q = document.createElement('canvas'), k = '#' + new T.Color(c.suit.c).getHexString(); q.width = q.height = 128; const x = q.getContext('2d'), g = x.createRadialGradient(64, 46, 4, 64, 60, 92); g.addColorStop(0, k); g.addColorStop(1, '#0a0b0e'); x.fillStyle = '#0a0b0e'; x.fillRect(0, 0, 128, 128); x.globalAlpha = .62; x.fillStyle = g; x.fillRect(0, 0, 128, 128); s.background = new T.CanvasTexture(q); s.background.encoding = T.sRGBEncoding;
      s.environment = S.environment; const a = new T.DirectionalLight(0xfff2e0, 1.75 - .8 * Math.max(0, new T.Color(c.skin).getHSL({}).l - .4)), b = new T.DirectionalLight(new T.Color(c.suit.c).lerp(new T.Color(0xffffff), .4), 2.6), m = new T.HemisphereLight(0xbcd4ff, 0x4a3a28, .25); a.position.set(3, 2.6, 3.4); b.position.set(-2.4, 2.2, -2.2); s.add(a, b, m);
      const f = HERO.make(c.id); s.add(f); for (let i = 0; i < 60; i++) f.userData.tick(i ? .05 : 0); s.updateMatrixWorld(true); const E = []; f.traverse((o) => { if (o.name === 'eye') E.push(o.getWorldPosition(new T.Vector3())); }); const e = E[0].add(E[1]).multiplyScalar(.5), C = new T.PerspectiveCamera(24, W / H, .02, 20); C.position.set(e.x, e.y + .03, e.z + 1.02); C.lookAt(e.x, e.y - .055, e.z); for (let i = 0; i < 2; i++) R.render(s, C);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(R.domElement, 0, 0, W, H); o[c.id] = cv.toDataURL('image/jpeg', .84);
    } return o;
  });
  fs.writeFileSync(path.join(out, 'driver-faces.json'), JSON.stringify(o)); console.log(Object.entries(o).map(([k, v]) => k + ' ' + v.length).join(', '));
};
