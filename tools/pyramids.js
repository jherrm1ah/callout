// Pictures of the pyramids: the two in Riftfall's Dry Sea from far, near, the foot and above, or the great one of Pyramid Run.
//   node build.js && node tools/shots.js pyramids [out folder] [rift or race]
const path = require('path');
module.exports = async ({ br, pg, out, arg }) => {
  const race = arg[0] === 'race', u = pg.url().split('?')[0]; await pg.close(); const p = await (await br.newContext({ viewport: { width: 1000, height: 462 }, hasTouch: true })).newPage(); p.on('pageerror', (e) => console.log('page:', e.message));
  await p.addInitScript(() => { localStorage.setItem('apex-skip', '1'); localStorage.setItem('apex-show', '0'); localStorage.setItem('apex-gfx', '1'); }); await p.goto(u + '?sky=clear'); await p.waitForFunction(() => !document.getElementById('ld'), null, { timeout: 60000 });
  if (race) { await p.evaluate(() => { Element.prototype.requestFullscreen = () => Promise.resolve(); loadMap(6); tm = 1; setTime(); startRace(); }); }
  else { await p.evaluate(() => { RIFTFALL.open(); document.querySelector('#rfl .go .a').click(); }); await p.waitForFunction(() => { const b = document.querySelector('#rfb .ai'); if (b) b.click(); return !!(RIFTFALL.on && RIFTFALL.state && !RIFTFALL.state.hold && !(RIFTFALL.state.late > 0)); }, null, { timeout: 40000, polling: 250 });
    await p.evaluate(() => { const G = RIFTFALL.state, M = G.sim, me = G.me; for (let i = 0; i < 2000 && me.state !== 'live'; i++) { M.tick(.05); if (M.truck.open) M.deploy(G.id); } M.cars.forEach((c) => { if (c !== me) c.hp = 1e6; }); x = me.x = -1080; z = me.z = 1230; y = me.y = M.w.height(-1080, 1230); v = me.v = 0; }); }
  await p.waitForTimeout(2500); const V = await p.evaluate((race) => {
    window.PV = null; const r1 = R.render; R.render = (sc, c) => { if (c === cam && PV) { cam.position.set(...PV[0]); cam.lookAt(...PV[1]); cam.updateMatrixWorld(true); } r1.call(R, sc, c); };
    if (race) { const f = (m, o, y) => { const q = DESERT.spot(m, o, y); return [q.x, q.y, q.z]; }, C = f(742, 0, 0); return [[f(380, 0, 3), f(742, 0, 50)], [f(560, 14, 3), f(640, 0, 22)], [f(590, 45, 4), f(620, 30, 12)], [f(420, 190, 90), f(742, 0, 50)]]; }
    const w = RIFTFALL.state.sim.w, X = -1010, Z = 1330, g = w.height(X, Z), f = (a, b, up) => [X + a, w.height(X + a, Z + b) + up, Z + b]; return [[f(130, -190, 6), [X - 40, g + 18, Z]], [f(48, -100, 3), [X, g + 22, Z]], [f(14, -72, 1.8), [X - 16, g + 8, Z - 40]], [f(-90, -100, 60), [X, g + 20, Z]]];
  }, race);
  for (let k = 0; k < 4; k++) { await p.evaluate((q) => { PV = q; }, V[k]); await p.waitForTimeout(1300); await p.screenshot({ path: path.join(out, `pyr-${k}.png`) }); }
  console.log(await p.evaluate(() => JSON.stringify(R.info.render)));
};
