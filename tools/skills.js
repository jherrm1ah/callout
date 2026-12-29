// The drivers' own skills in a real match of Riftfall, used with the real button and photographed. Run it alone.
//   node build.js && node tools/shots.js skills [out folder] [ace,nova,...]      skill-ace-0.png and on
const path = require('path');
module.exports = async ({ br, pg, out, arg }) => {
  const want = (arg[0] || 'ace,nova,blaze,yuki,bear,zuri').split(','), u = pg.url().split('?')[0]; await pg.close();
  const p = await (await br.newContext({ viewport: { width: 240, height: 111 }, hasTouch: true })).newPage(); p.on('pageerror', (e) => console.log('page:', e.message)); p.on('console', (m) => { if (/warn|error/.test(m.type()) && !/GPU stall|GL Driver|Failed to load/.test(m.text())) console.log(m.type(), m.text().slice(0, 300)); });
  await p.addInitScript(() => { localStorage.setItem('apex-skip', '1'); localStorage.setItem('apex-show', '0'); localStorage.setItem('apex-gfx', '1'); }); await p.goto(u + '?sky=clear'); await p.waitForFunction(() => !document.getElementById('ld'), null, { timeout: 60000 });
  await p.evaluate(() => { RIFTFALL.open(); document.querySelector('#rfl .go .a').click(); });
  await p.waitForFunction(() => { const b = document.querySelector('#rfb .ai'); if (b) b.click(); return !!(RIFTFALL.on && RIFTFALL.state && !RIFTFALL.state.hold && !(RIFTFALL.state.late > 0)); }, null, { timeout: 40000, polling: 250 });
  // On foot on open ground, two rivals held in sight, nobody else near.
  console.log(await p.evaluate(() => {
    const G = RIFTFALL.state, M = G.sim, w = M.w, me = G.me; for (let i = 0; i < 2000 && me.state !== 'live'; i++) { M.tick(.05); if (M.truck.open) M.deploy(G.id); }
    let at = null; for (let X = -900; X < 900 && !at; X += 40) for (let Z = -900; Z < 900 && !at; Z += 40) { const h0 = w.height(X, Z); if (h0 < 4) continue; let ok = true; for (let a = 0; a < 6.3 && ok; a += .5) for (const d of [8, 20, 40]) if (Math.abs(w.height(X + Math.sin(a) * d, Z + Math.cos(a) * d) - h0) > .8) ok = false; if (ok && !w.solids.some((s) => RIFTWORLD.dist(s, X, Z) < 45)) at = [X, Z]; }
    const T = window.TT = { at, foes: M.cars.filter((c) => c !== me).slice(0, 2), spots: [[-3, 7], [5, 20]], hold: true }, first = me.skill && me.skill.k; const put = (c, X, Z, a) => { c.x = X; c.z = Z; c.y = RIFTWORLD.floor(w, X, Z, 200).y; c.h = a; c.v = 0; c.air = false; c.state = 'live'; c.aim = null; c.path = null; c.moved = M.t; };
    put(me, at[0], at[1], 0); x = me.x; z = me.z; y = me.y; h = va = 0; v = 0; me.hp = me.max; for (const c of M.cars) if (c !== me && !T.foes.includes(c)) { c.state = 'out'; c.out = -99; } M.exit(G.id); me.husk.x -= 25; me.husk.z -= 25; me.husk.y = w.height(me.husk.x, me.husk.z);
    setInterval(() => { M.over = false; me.foot = Math.max(me.foot, 15); me.hp = me.max; me.state = 'live'; if (T.hold) T.foes.forEach((c, i) => { put(c, at[0] + T.spots[i][0], at[1] + T.spots[i][1], Math.PI - .5); c.hp = Math.max(c.hp, 60); }); }, 30); return `driver ${first}, at ${at}`;
  }));
  await p.setViewportSize({ width: 800, height: 370 }); await p.waitForTimeout(3500);
  for (const id of want) {
    await p.evaluate((id) => { const G = RIFTFALL.state, me = G.me, F = G.fw, T = TT; T.hold = true; me.skill = RIFTSIM.SKILLS[id]; me.sk = me.skT = me.rush = 0; G.sim.fields.length = 0; me.x = x = T.at[0]; me.z = z = T.at[1]; me.y = y = RIFTWORLD.floor(G.sim.w, x, z, 200).y; if (F) { F.vx = F.vz = 0; F.yaw = 0; F.pitch = 0; F.air = false; } T.spots = id === 'yuki' || id === 'nova' ? [[-3, 24], [5, 34]] : [[-3, 7], [5, 20]]; }, id);
    await p.waitForTimeout(600);
    if (id === 'ace') await p.evaluate(() => { window.__m = CONTROLS.move; CONTROLS.move = () => ({ x: .5, y: .8, run: false }); });
    const was = await p.evaluate((id) => { const G = RIFTFALL.state; if (id === 'bear') TT.hold = false; const a = [G.me.x, G.me.z, G.me.sk, TT.foes[0].hp, TT.foes[0].x, TT.foes[0].z]; document.querySelector('#rfh .sk').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 5 })); return a; }, id);
    for (const [k, ms] of [[1, 0], [2, 60], [3, 900]]) { await p.waitForTimeout(ms); if (k === 3 && (id === 'yuki' || id === 'blaze')) { await p.evaluate(() => { const G = RIFTFALL.state, r0 = R.render; window.__r = r0; R.render = (s, c) => { if (c === cam) { const m = G.me; cam.position.set(m.x + 7, m.y + 3.4, m.z + 17); cam.lookAt(m.x, m.y + 1.4, m.z); cam.updateMatrixWorld(true); } r0.call(R, s, c); }; }); await p.waitForTimeout(500); } await p.screenshot({ path: path.join(out, `skill-${id}-${k}.png`) }); if (k === 3 && (id === 'yuki' || id === 'blaze')) await p.evaluate(() => { R.render = window.__r; }); if (k === 1 && id === 'ace') await p.evaluate(() => { CONTROLS.move = window.__m; }); }
    console.log(id, await p.evaluate((a) => { const G = RIFTFALL.state, r = (n) => Math.round(n * 10) / 10; return `moved ${r(Math.hypot(G.me.x - a[0], G.me.z - a[1]))} m, wait ${r(G.me.sk)}, on ${r(G.me.skT)}, fields ${G.sim.fields.length}, rival hp ${r(a[3])} to ${r(TT.foes[0].hp)}, rival moved ${r(Math.hypot(TT.foes[0].x - a[4], TT.foes[0].z - a[5]))} m, rush ${r(G.me.rush)}`; }, was));
  }
};
