// Photographs the cars for the loading screens and the skin cards, with the game's own models and paint.
//   node build.js && node tools/shots.js cards|arms|heroes|events|try [out folder] [car,skin,...]
// Needs Playwright with Chromium on the machine; nothing the game itself depends on.
const fs = require('fs'), path = require('path'), http = require('http'); const { chromium } = require('playwright');
const root = path.join(__dirname, '../dist'), out = process.argv[3] || path.join(__dirname, '../game/assets'), what = process.argv[2] || 'try', arg = (process.argv[4] || '').split(',').filter(Boolean);
const MIME = { html: 'text/html', js: 'text/javascript', jpg: 'image/jpeg', webp: 'image/webp' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': MIME[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); }); });
const png = (d) => Buffer.from(d.split(',')[1], 'base64');
srv.listen(0, async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await br.newPage({ viewport: { width: 400, height: 220 } });
  pg.on('pageerror', (e) => console.log('page:', e.message)); await pg.addInitScript(() => { localStorage.setItem('apex-skip', '1'); localStorage.setItem('apex-show', '0'); localStorage.setItem('apex-gfx', '0'); });
  await pg.goto(`http://localhost:${srv.address().port}/?fx=0`); await pg.waitForFunction(() => !document.getElementById('ld'), null, { timeout: 60000 }); await pg.evaluate(() => { R.lazy = false; }); await pg.addScriptTag({ path: path.join(__dirname, 'studio.js') });
  const shot = async (o) => png(await pg.evaluate((q) => studio(q), o)); fs.mkdirSync(out, { recursive: true });
  try { await require('./' + what + '.js')({ pg, br, shot, out, arg }); } catch (e) { console.log('FAIL', e.message); process.exitCode = 1; }
  await br.close(); srv.close();
});
