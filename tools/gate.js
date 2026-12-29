// A picture of armed cars coming out of a Rift Gate, posed on the real island. Run it alone: two photo runs at once give black pictures.
//   node build.js && node tools/shots.js gate [out folder] [gate number],[sky]      gate-0.jpg and on
const fs = require('fs'), path = require('path'), W = 1280, H = 592, SS = 2;
const VIEWS = [[.3, 15, 3.4, 46], [-.3, 15, 3.4, 46], [.12, 16, 2.4, 44]];                 // round from straight ahead, how far, how high, lens
const POSE = [[6.4, -.2, .7, .3, .1, -.14], [2.6, -4.3, 2.5, -.3, .2, .3], [1.6, 4.1, 2.9, .34, .22, -.3]];      // out of the gate, to the side, up, yaw, pitch, roll
module.exports = async ({ br, pg, out, arg }) => {
  const u = pg.url().split('?')[0]; await pg.close(); const p = await (await br.newContext({ viewport: { width: 240, height: 111 } })).newPage(); p.on('pageerror', (e) => console.log('page:', e.message));
  await p.addInitScript(() => { localStorage.setItem('apex-skip', '1'); localStorage.setItem('apex-show', '0'); localStorage.setItem('apex-gfx', '2'); }); await p.goto(u + '?sky=' + (arg[1] || 'sunset')); await p.waitForFunction(() => !document.getElementById('ld'), null, { timeout: 60000 });
  await p.evaluate(() => { window.__r0 = R.render; R.render = (s, c) => { if (R.getRenderTarget() && c !== cam) __r0.call(R, s, c); }; RIFTFALL.open(); document.querySelector('#rfl .go .a').click(); });
  await p.waitForFunction(() => { const b = document.querySelector('#rfb .ai'); if (b) b.click(); return !!(RIFTFALL.on && RIFTFALL.state && !RIFTFALL.state.hold && !(RIFTFALL.state.late > 0)); }, null, { timeout: 40000, polling: 250 });
  await p.evaluate(([n, POSE]) => {
    const G = RIFTFALL.state, M = G.sim, w = M.w, g = w.gates[n], me = G.me; for (let i = 0; i < 2000 && me.state !== 'live'; i++) { M.tick(.05); if (M.truck.open) M.deploy(G.id); }
    const pals = ['fiend', 'auron', 'razor', 'mantis', 'vanta'].map((k) => M.cars.find((c) => c !== me && c.car === k)).filter(Boolean).slice(0, 2); window.PH = { g, pals, side: 1 }; for (const c of pals) c.state = 'live';
    setInterval(() => { const s = Math.sin(g.ry), q = Math.cos(g.ry); [me, ...pals].forEach((c, i) => { const [f, o] = POSE[i], X = g.x + (s * f + q * o) * PH.side, Z = g.z + (q * f - s * o) * PH.side; c.x = X; c.z = Z; c.y = w.height(X, Z); c.h = g.ry; c.v = 0; c.hp = c.max; c.moved = M.t; if (c === me) { x = X; z = Z; y = c.y; h = va = g.ry; v = 0; } }); }, 15);
  }, [+(arg[0] || 3), POSE]);
  await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(3000);
  const got = await p.evaluate(([W, H, SS, VIEWS, POSE]) => new Promise((done) => {
    const A = [], G = RIFTFALL.state, w = G.sim.w, { g, pals } = PH, f0 = R.render; R.render = (s, c) => {
      if (R.getRenderTarget() && c !== cam) return __r0.call(R, s, c); if (c !== cam || s !== S) return; R.toneMappingExposure *= 1.25; S.traverse((q) => { if (q.isPoints) q.visible = false; }); for (const o of G.slots) o.b.g.visible = false;
      for (const back of [0, 1]) {
        const ry = g.ry + back * Math.PI, sn = Math.sin(ry), cs = Math.cos(ry);
        [car, ...pals.map((q) => (G.slots.find((o) => o.c === q) || { b: {} }).b.g)].forEach((m, i) => { if (!m) return A.push(null); const [fw, o, up, yw, pt, rl] = POSE[i], X = g.x + sn * fw + cs * o, Z = g.z + cs * fw - sn * o; m.visible = true; m.position.set(X, w.height(X, Z) + up, Z); m.rotation.order = 'YXZ'; m.rotation.set(pt, ry + yw, rl); });
        for (const q of [G.rig, ...G.slots.map((o) => o.rig)]) if (q) { q.up = 1; q.all.position.y = 0; q.all.rotation.y = 0; }
        for (const [a, r, up, fv] of VIEWS) {
          const X = g.x + Math.sin(ry + a) * r, Z = g.z + Math.cos(ry + a) * r; cam.position.set(X, w.height(X, Z) + up, Z); cam.lookAt(g.x + sn * 2, g.y + 3.1, g.z + cs * 2); cam.fov = fv; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
          const o = document.createElement('canvas'); o.width = W * SS; o.height = H * SS; const t = o.getContext('2d'); R.setRenderTarget(null); for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { cam.setViewOffset(W * SS, H * SS, i * W, j * H, W, H); __r0.call(R, s, cam); t.drawImage(R.domElement, i * W, j * H, W, H); } cam.clearViewOffset(); A.push(o.toDataURL('image/jpeg', .95));
        }
      } R.render = f0; done(A);
    };
  }), [W, H, SS, VIEWS, POSE]);
  got.forEach((q, i) => q ? fs.writeFileSync(path.join(out, `gate-${i}.jpg`), Buffer.from(q.split(',')[1], 'base64')) : console.log('a car is missing'));
};
