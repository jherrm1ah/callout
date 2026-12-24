// The pictures on the event page (shared/event.js): game/assets/event-drop|iron|night.jpg, taken in the game itself with the
// controls hidden. node build.js && node tools/shots.js events [out folder] [drop,iron,night]
const fs = require('fs'), path = require('path');
module.exports = async ({ br, pg, out, arg }) => {
  for (const id of arg.length ? arg : ['drop', 'iron', 'night']) {
    const p = await br.newPage({ viewport: { width: 1000, height: 360 } }); await p.addInitScript(() => { localStorage.setItem('callout-mode', 'off'); localStorage.setItem('apex-skip', '1'); localStorage.setItem('apex-show', '0'); localStorage.setItem('apex-gfx', '2'); });
    await p.goto(pg.url()); await p.waitForFunction(() => !document.getElementById('ld'), null, { timeout: 60000 });
    await p.evaluate(() => { smooth.judge = () => {}; GARAGE.stop(); LOGIN.st.d = SKINS.today(); const e = window.EVENTDATA.EVENTS; window.__skin = Object.fromEntries(e.map((q) => [q.id, q.skin])); });
    await p.evaluate((id) => { SKINS.add(__skin[id]); SKINS.wear(__skin[id]); }, id); await p.waitForTimeout(600);
    if (id === 'drop') {
      await p.evaluate(() => { RIFTFALL.open(); document.querySelector('#rfl .go .a').click(); }); await p.waitForFunction(() => RIFTFALL.on && !RIFTFALL.state.hold, null, { timeout: 110000 });
      await p.evaluate(() => { const M = RIFTFALL.state.sim; while (!M.truck.open) M.tick(.05); for (let i = 0; i < 60; i++) M.tick(.05); RIFTFALL.press('deploy'); }); await p.waitForTimeout(900);
      // Side by side for the picture: the car out in front, the carrier filling the sky behind it.
      await p.evaluate(() => { const G = RIFTFALL.state, T = G.sim.truck, m = G.me, h2 = T.h == null ? G.ship.rotation.y : T.h, s = Math.sin(h2), k = Math.cos(h2); m.state = 'live'; m.air = false; m.x = x = T.x + s * 38 + k * 9; m.z = z = T.z + k * 38 - s * 9; m.y = RIFTWORLD.floor(G.sim.w, m.x, m.z, 200).y; h = va = h2 - .12; v = 0; G.sim.tick = () => {}; car.position.set(m.x, m.y, m.z); car.rotation.set(0, h, 0); window.__h = h; window.__y = m.y; });
    } else if (id === 'iron') {
      await p.evaluate(() => arena.enter({ team: false, count: 0 })); await p.waitForTimeout(2500); await p.evaluate(() => { const F = arena.F, m = F[0], s = Math.sin(m.h), k = Math.cos(m.h); arena.tick = () => {}; [[-5.4, -4.5, .25], [-9, -9.5, -.2], [3.6, -8, .1]].forEach(([o, d, t], i) => { const f = F[i + 1]; f.x = m.x + s * d + k * o; f.z = m.z + k * d - s * o; f.h = m.h + t; f.v = 0; f.g.position.set(f.x, 0, f.z); f.g.rotation.y = f.h; }); }); await p.waitForTimeout(300);
    } else { await p.evaluate(() => { MODES.go('Grand Prix'); }); await p.waitForTimeout(3500); await p.evaluate(() => { tm = 2; setTime(); }); await p.waitForTimeout(1500); }
    // The camera of the picture: low and close, looking past the car. Everything else stays as the game draws it.
    await p.evaluate((id) => {
      document.querySelectorAll('#stage > *').forEach((e) => { if (!e.contains(R.domElement) && e !== R.domElement) e.style.visibility = 'hidden'; }); window.step = () => {}; const c = car, q = { drop: [-5.2, 1.1, 7.4, 52], iron: [-4.4, 1.1, 6.4, 46], night: [-4.6, 1.3, 6.2, 44] }[id], a = id === 'drop' ? window.__h : c.rotation.y, s = Math.sin(a), k = Math.cos(a), r0 = R.render.bind(R);
      R.render = (S1, C1) => { if (id === 'drop') { c.position.set(x, window.__y, z); c.rotation.set(0, a, 0); } cam.fov = q[3]; cam.updateProjectionMatrix(); cam.position.set(c.position.x + k * q[0] + s * q[2], c.position.y + q[1], c.position.z - s * q[0] + k * q[2]); const l = q[0] < 0 ? 2.3 : -3.2; cam.lookAt(c.position.x - k * l, c.position.y + 1.1, c.position.z + s * l); cam.updateMatrixWorld(); r0(S1, C1); };
    }, id);
    await p.waitForTimeout(900); const f = path.join(out, `event-${id}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 74 }); console.log(id, (fs.statSync(f).size / 1e3 | 0) + ' KB'); await p.close();
  }
};
