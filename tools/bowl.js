// The stadium, in a real battle: from the car, over the wall at the seats, from high up, and close to the crowd, and one of the gates.
//   node build.js && node tools/shots.js bowl [out folder] [arena number]
const path = require('path');
module.exports = async ({ br, pg, out, arg }) => {
  const u = pg.url().split('?')[0]; await pg.close(); const p = await (await br.newContext({ viewport: { width: 1000, height: 462 }, hasTouch: true })).newPage(); p.on('pageerror', (e) => console.log('page:', e.message));
  await p.addInitScript(() => { localStorage.setItem('apex-skip', '1'); localStorage.setItem('apex-show', '0'); localStorage.setItem('apex-gfx', '1'); }); await p.goto(u); await p.waitForFunction(() => !document.getElementById('ld'), null, { timeout: 60000 });
  await p.evaluate((m) => { Element.prototype.requestFullscreen = () => Promise.resolve(); arena.enter({ map: m }); }, +(arg[0] || 0)); await p.waitForTimeout(6000); await p.screenshot({ path: path.join(out, 'bowl-0.png') });
  const q = await p.evaluate(() => { const r0 = R.render; window.PV = null; R.render = (sc, c) => { if (c === cam && PV) { cam.position.set(...PV[0]); cam.lookAt(...PV[1]); cam.updateMatrixWorld(true); } r0.call(R, sc, c); }; const c = arena.floor.position; return [c.x, c.z, arena.floor.geometry.parameters.radius - 1]; });
  const [X, Z, W] = q, V = [[[X, 3, Z - W * .3], [X + 25, 12, Z + W]], [[X + W * .5, 22, Z - W * .8], [X - 20, 8, Z + W]], [[X, 6, Z + W - 9], [X + 13, 9, Z + W + 14]], [[X + Math.sin(.915) * (W - 14) + 6, 4, Z + Math.cos(.915) * (W - 14)], [X + Math.sin(.915) * (W + 6), 5, Z + Math.cos(.915) * (W + 6)]]];
  await p.addStyleTag({ content: 'body *{visibility:hidden!important}#PVc{visibility:visible!important}' }); await p.evaluate(() => { R.domElement.id = 'PVc'; }); for (let k = 0; k < V.length; k++) { await p.evaluate((v) => { PV = v; }, V[k]); await p.waitForTimeout(1200); await p.screenshot({ path: path.join(out, `bowl-${k + 1}.png`) }); } console.log(q, await p.evaluate(() => JSON.stringify(R.info.render)));
};
