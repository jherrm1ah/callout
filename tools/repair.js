// The Repair Bays of Riftfall, photographed in a real match with a damaged car in one of them. Run it alone.
//   node build.js && node tools/shots.js repair [out folder] [station number],[sky],[bare: no buttons]      repair-0.png and on
const path = require('path');
module.exports = async ({ br, pg, out, arg }) => {
  const u = pg.url().split('?')[0]; await pg.close(); const p = await (await br.newContext({ viewport: { width: 240, height: 111 }, hasTouch: true })).newPage(); p.on('pageerror', (e) => console.log('page:', e.message)); p.on('console', (m) => { if (/warn|error/.test(m.type()) && !/GPU stall|GL Driver|Failed to load|WebSocket/.test(m.text())) console.log(m.type(), m.text().slice(0, 600)); });
  await p.addInitScript(() => { localStorage.setItem('apex-skip', '1'); localStorage.setItem('apex-show', '0'); localStorage.setItem('apex-gfx', '1'); }); await p.goto(u + '?sky=' + (arg[1] || 'clear')); await p.waitForFunction(() => !document.getElementById('ld'), null, { timeout: 60000 });
  await p.evaluate(() => { RIFTFALL.open(); document.querySelector('#rfl .go .a').click(); });
  await p.waitForFunction(() => { const b = document.querySelector('#rfb .ai'); if (b) b.click(); return !!(RIFTFALL.on && RIFTFALL.state && !RIFTFALL.state.hold && !(RIFTFALL.state.late > 0)); }, null, { timeout: 40000, polling: 250 });
  await p.evaluate((n) => {
    const G = RIFTFALL.state, M = G.sim, w = M.w, me = G.me; for (let i = 0; i < 2000 && me.state !== 'live'; i++) { M.tick(.05); if (M.truck.open) M.deploy(G.id); } for (const c of M.cars) if (c !== me) { c.state = 'out'; c.out = -99; }
    const s = M.stations[n], P = window.RP = { s, on: true, at: [0, -26], eye: null }; const sp = (a, b) => [s.x + a * Math.cos(s.ry) + b * Math.sin(s.ry), s.z - a * Math.sin(s.ry) + b * Math.cos(s.ry)]; P.sp = sp;
    setInterval(() => { M.over = false; me.state = 'live'; M.zone.x = M.zone.nx = s.x; M.zone.z = M.zone.nz = s.z; if (P.on) { const [X, Z] = sp(...P.at); me.x = x = X; me.z = z = Z; me.y = y = RIFTWORLD.floor(w, X, Z, 200).y; me.h = h = va = s.ry; me.v = v = 0; } }, 15);
    const r0 = R.render; R.render = (sc, c) => { if (c === cam && P.eye) { const [a, b, up, ta, tb, tu] = P.eye, [X, Z] = sp(a, b), [X1, Z1] = sp(ta, tb); cam.position.set(X, s.y + up, Z); cam.lookAt(X1, s.y + tu, Z1); cam.updateMatrixWorld(true); } r0.call(R, sc, c); };
  }, +(arg[0] || 0));
  await p.setViewportSize({ width: 800, height: 370 }); await p.waitForTimeout(2500); const shot = async (k, q, ms = 900) => { await p.evaluate((q) => Object.assign(RP, q), q); await p.waitForTimeout(ms); await p.screenshot({ path: path.join(out, `repair-${k}.png`) }); };
  if (arg[2] === 'bare') await p.addStyleTag({ content: '#rfh,#rff,.rfh{visibility:hidden!important}' });
  const hurt = () => p.evaluate(() => { const m = RIFTFALL.state.me; clearInterval(window.__h); window.__h = setInterval(() => { m.hp = Math.min(m.hp, 40); }, 200); });
  await shot(0, { at: [0, -60], eye: [-9, -24, 3.2, 0, 0, 4] }, 1500); await hurt(); await shot(1, { at: [0, 0], eye: [-7.5, -9, 3, 0, .3, 1.7] }, 5000); await shot(2, { eye: [4.6, -5.4, 1.9, -.2, .2, 1.3] }, 900);
  await shot(3, { eye: null }, 1500); await shot(4, { at: [3.8, -1], eye: [-1, -9, 2.4, 2.4, 0, 1.6] }, 3500); console.log(await p.evaluate(() => { const m = RIFTFALL.state.me; return `left ${Math.round(RP.s.left)}`; })); await p.evaluate(() => { clearInterval(window.__h); RP.s.left = 5; }); await shot(5, { at: [0, -60], eye: [10, -20, 6, 1, 0, 4.6] }, 2500);
};
