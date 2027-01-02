// The small pictures of the outfits for the menus: game/assets/suits-outfit.webp, five across, each at its `place` of shared/suits.js.
// Photographs of the models that are worn (game/assets/armour), at ease, without a head. Run it again when a model has changed.
// node build.js && node tools/outfits.js [out.webp]   (needs playwright)
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright'), root = path.join(__dirname, '../dist'), W = 192, H = 288;
const srv = http.createServer((q, r) => fs.readFile(path.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html')), (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': q.url.includes('.js') ? 'text/javascript' : q.url.includes('/a/') ? 'application/octet-stream' : 'text/html' }); r.end(b); }));
srv.listen(0, async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await br.newPage({ viewport: { width: 300, height: 150 } }); pg.on('pageerror', (e) => console.log(e.message));
  await pg.addInitScript(() => { localStorage.setItem('apex-skip', '1'); localStorage.setItem('apex-show', '0'); localStorage.setItem('apex-gfx', '0'); }); await pg.goto(`http://localhost:${srv.address().port}/?fx=0`); await pg.waitForFunction(() => window.ARMOUR && window.SUITS && !document.getElementById('ld'), null, { timeout: 60000 });
  const d = await pg.evaluate(async ([W, H]) => {
    window.requestAnimationFrame = () => 0; const X = THREE, L = SUITS.D.OUTFITS, Q = new X.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); Q.outputEncoding = X.sRGBEncoding; Q.toneMapping = X.ACESFilmicToneMapping; Q.toneMappingExposure = 1.2; Q.setPixelRatio(2); Q.setSize(W, H); Q.setClearColor(0, 0);
    const c = document.createElement('canvas'), g = c.getContext('2d'), s = new X.Scene(), light = (col, k, x, y, z) => { const o = new X.DirectionalLight(col, k); o.position.set(x, y, z); s.add(o); }; c.width = W * 5; c.height = H * SUITS.D.ROWS.outfit; g.imageSmoothingQuality = 'high'; s.environment = GUNWORK.studio(Q); light(0xfff2e4, 2.5, -3, 4, 4); light(0xa8c4ff, 1.8, 4, 3, -4); light(0xffffff, .8, -4, 3, -4);
    const f = new X.PerspectiveCamera(16, W / H, .05, 50), a = .42; f.position.set(Math.sin(a) * 7.2, 1.35, Math.cos(a) * 7.2);
    for (const q of L) {
      if (!await ARMOUR.get(q.id)) throw new Error('no model: ' + q.id); SUITS.try(q.id); const m = ARMOUR.make(q.id, 'ace', null); m.getObjectByName('driver-head').visible = false; m.traverse((o) => { if (o.isMesh && o.material.userData.day) { o.material.envMapIntensity *= .42; o.material.emissiveIntensity -= .08; } }); for (let t = 0; t < 30; t++) m.userData.tick(.05, 0); s.add(m);
      const hood = q.id === 'reaper', top = m.position.y + (hood ? 1.86 : q.head ? 1.96 : 1.70), mid = top / 2 - .01; f.fov = 2 * Math.atan((top / 2 + .07) / 7.3) * 180 / Math.PI; f.lookAt(0, mid, 0); f.updateProjectionMatrix(); 
      // The Dragonborn's model has a head of its own, which the driver's hides in the game: here what hangs on the bones of the head and the neck goes.
      if (q.id === 'dragonborn') m.traverse((o) => { if (!o.isSkinnedMesh || !o.material.userData.day) return; const G = o.geometry, J = G.attributes.skinIndex, w = G.attributes.skinWeight, I = G.index.array, n = o.skeleton.bones.map((b) => b.name === 'bone_5' ? 1 : b.name === 'bone_4' ? .8 : 0), v = (i) => { let t = 0, a = 0; for (const c of ['X', 'Y', 'Z', 'W']) { const k = w['get' + c](i); a += k; t += k * n[J['get' + c](i)]; } return t / a; }, out = []; for (let i = 0; i < I.length; i += 3) if (v(I[i]) + v(I[i + 1]) + v(I[i + 2]) < 1.2) out.push(I[i], I[i + 1], I[i + 2]); G.setIndex(out); });
      Q.render(s, f); s.remove(m);
      const x = q.place[0] * W, y = q.place[1] * H, z = g.createRadialGradient(x + W / 2, y + H * .42, 6, x + W / 2, y + H * .45, H * .62); z.addColorStop(0, '#75797f'); z.addColorStop(1, '#1b1c1f'); g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.fillStyle = z; g.fillRect(x, y, W, H);
      g.save(); g.translate(x + W / 2, y + H * .955); g.scale(1, .13); const e = g.createRadialGradient(0, 0, 4, 0, 0, W * .42); e.addColorStop(0, '#000c'); e.addColorStop(1, '#0000'); g.fillStyle = e; g.fillRect(-W / 2, -W / 2, W, W); g.restore(); g.filter = 'contrast(1.18) brightness(.95) saturate(1.08)'; g.drawImage(Q.domElement, x, y, W, H); g.restore();
    }
    return c.toDataURL('image/webp', .86); }, [W, H]);
  const f = process.argv[2] || path.join(__dirname, '../game/assets/suits-outfit.webp'); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); console.log('outfits', fs.statSync(f).size >> 10, 'KB'); await br.close(); srv.close();
});
