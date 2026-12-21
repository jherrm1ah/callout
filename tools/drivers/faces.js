// Renders the driver portraits for the menu into game/assets/driver-faces.json.
// Usage: node tools/drivers/faces.js <folder holding three@0.128.0's package files>   (needs playwright and a build)
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.join(__dirname, '../..'), three = process.argv[2];
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await br.newPage();
  await pg.route('https://cdn.jsdelivr.net/npm/three@0.128.0/**', (r) => r.fulfill({ path: path.join(three, r.request().url().split('three@0.128.0/')[1]) }));
  await pg.goto('file://' + path.join(root, 'dist/index.html') + '?fx=0'); await pg.waitForFunction(() => window.DRIVERS && !document.getElementById('go').disabled, null, { timeout: 150000 });
  const out = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; const T = THREE, W = 176, H = 208, o = {}; R.setPixelRatio(1); R.setSize(W * 2, H * 2, false); R.setRenderTarget(null); R.toneMappingExposure = 1;
    for (const c of DRIVERS.CAST) {
      const s = new T.Scene(); s.background = new T.Color(0x22334d); s.environment = S.environment; const a = new T.DirectionalLight(0xfff2e0, 1.6), b = new T.DirectionalLight(0x9fc4ff, 1.6); a.position.set(1.6, 3.4, 3); b.position.set(-2.5, 2.5, -2.5); s.add(a, b);
      const f = DRIVERS.figure(c.id), e = f.J.eyeL.clone().add(f.J.eyeR).multiplyScalar(.5), C = new T.PerspectiveCamera(24, W / H, .02, 20); s.add(f.g); C.position.set(e.x + .28, e.y + .02, e.z + 1.02); C.lookAt(e.x, e.y - .045, e.z - .08); R.render(s, C);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(R.domElement, 0, 0, W, H); o[c.id] = cv.toDataURL('image/jpeg', .84);
    } return o;
  });
  fs.writeFileSync(path.join(root, 'game/assets/driver-faces.json'), JSON.stringify(out)); console.log(Object.entries(out).map(([k, v]) => k + ' ' + v.length).join(', ')); await br.close();
})();
