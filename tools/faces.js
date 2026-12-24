// The portraits on the Drivers screen: game/assets/driver-faces.json.   node build.js && node tools/shots.js faces [out folder]
const fs = require('fs'), path = require('path');
module.exports = async ({ pg, out }) => {
  await pg.evaluate(async () => { await PEOPLE.get(); window.requestAnimationFrame = () => 0; for (const c of DRIVERS.CAST) DRIVERS.figure(c.id); }); await pg.waitForFunction(() => PEOPLE.ready, null, { timeout: 30000 });
  const o = await pg.evaluate(() => {
    const T = THREE, W = 176, H = 208, o = {}; R.setPixelRatio(1); R.setSize(W * 2, H * 2, false); R.setRenderTarget(null); R.toneMappingExposure = 1.05;
    for (const c of DRIVERS.CAST) {
      const s = new T.Scene(); s.background = new T.Color(0x2a2d33); s.environment = S.environment; const a = new T.DirectionalLight(0xfff2e0, 1.7), b = new T.DirectionalLight(0xdfe6f0, 1.5); a.position.set(1.6, 3, 3); b.position.set(-2.5, 2.5, -2.5); s.add(a, b);
      const f = DRIVERS.figure(c.id), e = f.J.eyeL.clone().add(f.J.eyeR).multiplyScalar(.5), C = new T.PerspectiveCamera(24, W / H, .02, 20); f.g.position.set(0, 0, 0); f.g.rotation.set(0, 0, 0); s.add(f.g); C.position.set(e.x + .28, e.y + .02, e.z + 1.02); C.lookAt(e.x, e.y - .045, e.z - .08); for (let i = 0; i < 2; i++) R.render(s, C);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(R.domElement, 0, 0, W, H); o[c.id] = cv.toDataURL('image/jpeg', .84);
    } return o;
  });
  fs.writeFileSync(path.join(out, 'driver-faces.json'), JSON.stringify(o)); console.log(Object.entries(o).map(([k, v]) => k + ' ' + v.length).join(', '));
};
