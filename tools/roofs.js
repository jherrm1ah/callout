// The roof weapons as the player sees them in Riftfall: through the aim view while firing, and close up from behind.
//   node build.js && node tools/shots.js roofs [out folder] [weapon,weapon...]
const path = require('path');
module.exports = async ({ br, pg, out, arg }) => {
  const ids = arg.length ? arg : ['rattler'], u = pg.url().split('?')[0]; await pg.close(); const p = await (await br.newContext({ viewport: { width: 1000, height: 462 }, hasTouch: true })).newPage(); p.on('pageerror', (e) => console.log('page:', e.message));
  await p.addInitScript(() => { localStorage.setItem('apex-skip', '1'); localStorage.setItem('apex-show', '0'); localStorage.setItem('apex-gfx', '1'); }); await p.goto(u + '?sky=clear'); await p.waitForFunction(() => !document.getElementById('ld'), null, { timeout: 60000 });
  await p.evaluate(() => { RIFTFALL.open(); document.querySelector('#rfl .go .a').click(); }); await p.waitForFunction(() => { const b = document.querySelector('#rfb .ai'); if (b) b.click(); return !!(RIFTFALL.on && RIFTFALL.state && !RIFTFALL.state.hold && !(RIFTFALL.state.late > 0)); }, null, { timeout: 40000, polling: 250 });
  await p.addStyleTag({ content: 'body>*:not(#spotcv){visibility:hidden!important}' });
  await p.evaluate(() => {
    R.domElement.id = 'spotcv'; R.domElement.style.visibility = 'visible'; const G = RIFTFALL.state, M = G.sim, me = G.me, w = M.w; for (let i = 0; i < 2000 && me.state !== 'live'; i++) { M.tick(.05); if (M.truck.open) M.deploy(G.id); }
    const s = M.stations[0], X = s.x + Math.sin(s.ry) * 60, Z = s.z + Math.cos(s.ry) * 60, foe = M.cars.find((c) => c.team !== me.team); M.cars.forEach((c) => { if (c !== me && c !== foe) { c.state = 'out'; c.out = -99; } });
    const t = M.tick; M.tick = (dt) => { x = me.x = X; z = me.z = Z; y = me.y = w.height(X, Z); h = me.h = s.ry; v = me.v = 0; me.hp = me.max; me.ammo = 200; me.safe = 0; foe.hp = foe.max; foe.state = 'live'; foe.emp = 9; Object.assign(foe, { x: X + Math.sin(s.ry + .25) * 42, z: Z + Math.cos(s.ry + .25) * 42, v: 0 }); foe.y = w.height(foe.x, foe.z); t(dt); };
    window.EYE = null; const r1 = R.render; R.render = (sc, c) => { if (c === cam && EYE) { const g = G.rig.g, q = new THREE.Vector3(...EYE[0]).applyMatrix4(g.matrixWorld), e = new THREE.Vector3(...EYE[1]).applyMatrix4(g.matrixWorld); cam.position.copy(q); cam.lookAt(e); cam.fov = 38; cam.near = .05; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); } r1.call(R, sc, c); };
  });
  for (const id of ids) {
    await p.evaluate((id) => { const G = RIFTFALL.state; G.me.weapon = id; G.me.spare = null; EYE = null; K.fire = false; window.EYEON = setInterval(() => { RIFTFALL.state.eye = !EYE; }, 30); }, id); await p.waitForTimeout(3500); await p.evaluate(() => { K.fire = true; }); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(out, `roof-${id}-aim.png`) });
    await p.evaluate(() => { K.fire = false; EYE = [[-1.1, 1.05, -1.25], [0, .38, .25]]; }); await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, `roof-${id}-back.png`) }); await p.evaluate(() => { EYE = [[1.5, .75, 1.3], [0, .36, .25]]; }); await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, `roof-${id}-front.png`) });
  }
};
