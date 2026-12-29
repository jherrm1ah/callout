// The Riftfall loading picture: cars twisting off the carrier with their guns up, taken in a real match.
// Run it alone: two photo runs at once give black pictures.
//   node build.js && node tools/shots.js drop [out folder]      drop-0.jpg and on; the best one is game/assets/load-riftfall.webp
const fs = require('fs'), path = require('path'), W = 1280, H = 592, SS = 2, N = 3;
module.exports = async ({ br, pg, out, arg }) => {
  const u = pg.url().split('?')[0]; await pg.close(); const p = await (await br.newContext({ viewport: { width: 240, height: 111 } })).newPage(); p.on('pageerror', (e) => console.log('page:', e.message));
  await p.addInitScript(() => { localStorage.setItem('apex-skip', '1'); localStorage.setItem('apex-show', '0'); localStorage.setItem('apex-gfx', '2'); }); await p.goto(u + '?sky=' + (arg[0] || 'sunset')); await p.waitForFunction(() => !document.getElementById('ld'), null, { timeout: 60000 });
  await p.evaluate(() => { window.__r0 = R.render; R.render = (s, c) => { if (R.getRenderTarget() && c !== cam) __r0.call(R, s, c); }; RIFTFALL.open(); document.querySelector('#rfl .go .a').click(); });
  await p.waitForFunction(() => { const b = document.querySelector('#rfb .ai'); if (b) b.click(); return !!(RIFTFALL.on && RIFTFALL.state && !RIFTFALL.state.hold && !(RIFTFALL.state.late > 0)); }, null, { timeout: 40000, polling: 250 });
  await p.evaluate(() => { const g = RIFTFALL.state; for (let i = 0; i < 900 && !g.sim.truck.open; i++) g.sim.tick(.05); for (let i = 0; i < 8; i++) g.sim.tick(.05); });
  await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(800);
  await p.evaluate(([W, H, SS, N]) => {
    window.got = []; let t0 = 0, gone = 0; const G = RIFTFALL.state, M = G.sim, cars = M.cars.filter((c) => c !== G.me && c.state === 'truck' && c.car !== G.me.car && !/mastodon|anvil|grudge/.test(c.car)), jump = [.27, .55, 1.3], KS = ['roll', 'twist', 'flip'];
    R.render = (s, c) => {
      if (R.getRenderTarget() && c !== cam) return __r0.call(R, s, c); if (c !== cam || s !== S || G.me.state !== 'live' || got.length >= N) return;
      if (!t0) { t0 = G.t; G.tk.k = 'twist'; } const t = G.t - t0; for (const q of [G.rig, ...G.slots.map((o) => o.rig)]) if (q) { q.up = 1; q.all.position.y = 0; q.all.rotation.y = 0; } while (gone < jump.length && t >= jump[gone]) { const k = cars.findIndex((c, i) => i >= gone && c.state === 'truck'), q = cars[k]; cars[k] = cars[gone]; cars[gone] = q; M.deploy(q.id); q.want = KS[gone]; gone++; } for (const q of cars.slice(0, 3)) if (q.tk && q.want) q.tk.k = q.want;
      if (t < .95 + got.length * .02) return; const mine = cars.slice(0, 3), tilt = [[-.35, .75, .35], [-.22, .7, .15], [-.28, .72, .45]]; mine.forEach((q, i) => { const o = G.slots.find((e) => e.c === q); if (o) o.b.g.rotation.set(tilt[i][0], q.h + tilt[i][2], tilt[i][1]); }); extra = G.slots.filter((o) => o.c && o.c.state === 'live' && !mine.includes(o.c) && o.b.g.visible); for (const o of extra) o.b.g.visible = false; const T = M.truck, a = Math.sin(T.h), b = Math.cos(T.h), P = car.position, sv = [cam.position.clone(), cam.quaternion.clone(), cam.fov, cam.aspect], ex = R.toneMappingExposure; R.toneMappingExposure = ex * 1.4;
      const X1 = P.x - b * 9.6 + a * 5.8, Z1 = P.z + a * 9.6 + b * 5.8; cam.position.set(X1, Math.max(P.y - 1.4, M.w.height(X1, Z1) + .9), Z1); cam.lookAt(P.x + a * 5.2, P.y + .1, P.z + b * 5.2); cam.fov = 44; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      const specks = []; S.traverse((q) => { if (q.isPoints && q.visible) { q.visible = false; specks.push(q); } }); const was = R.getRenderTarget(), o = document.createElement('canvas'); o.width = W * SS; o.height = H * SS; const g = o.getContext('2d'); for (let y = 0; y < SS; y++) for (let x = 0; x < SS; x++) { cam.setViewOffset(W * SS, H * SS, x * W, y * H, W, H); R.setRenderTarget(null); __r0.call(R, s, cam); g.drawImage(R.domElement, x * W, y * H, W, H); } cam.clearViewOffset();
      got.push([o.toDataURL('image/jpeg', .95), t.toFixed(2), M.cars.filter((q) => q.air && q.state === 'live').length]); for (const o of extra) o.b.g.visible = true; specks.forEach((q) => { q.visible = true; }); R.setRenderTarget(was); R.toneMappingExposure = ex; cam.position.copy(sv[0]); cam.quaternion.copy(sv[1]); cam.fov = sv[2]; cam.aspect = sv[3]; cam.updateProjectionMatrix();
    }; RIFTFALL.press('deploy');
  }, [W, H, SS, N]);
  await p.waitForFunction((n) => got.length >= n, N, { timeout: 70000, polling: 500 }).catch(() => {}); const g = await p.evaluate(() => got); g.forEach((x, i) => { fs.writeFileSync(path.join(out, `drop-${i}.jpg`), Buffer.from(x[0].split(',')[1], 'base64')); console.log(i, x[1], 'in the air', x[2]); });
};
