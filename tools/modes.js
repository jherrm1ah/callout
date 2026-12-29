// The picture of every mode on the home screen and the Arena page (game/src/deploy.js): game/assets/mode-*.jpg, taken in the game
// itself with the controls hidden. node build.js && node tools/shots.js modes [out folder] [circuit,drag,...]
// cars: [who, along the road in metres, to the side in metres, turned by]; who: 'me' or the number of a rival. cam: [to the side, up, ahead] of the
// first car, at: what it looks at, the same way. Words and buttons go over the left and the bottom, so whatever counts is on the right.
const fs = require('fs'), path = require('path');
const race = (map, tm, bots, more = {}) => async (p) => { await p.evaluate(([map, bots, more]) => MODES.start({ id: 'shot', name: 'shot', laps: 2, map, bots, quiet: true, ...more }), [map, bots, more]); await p.waitForTimeout(1200); if (tm != null) await p.evaluate((t) => { tm = t; setTime(); }, tm); };
const go = (code) => async (p) => { await p.evaluate(code); await p.waitForTimeout(3000); };
const FLASH = () => { for (const f of gunRace.state.F) { if (!f.rig.shown) { f.rig.shown = f.rig.up = .01; GUN.aim(f.rig, 0, 0, 2, false); } f.rig.fl.visible = f === gunRace.state.me; f.rig.fl.scale.setScalar(2.4); } };
const SCENES = {
  riftfall: { car: 'razor', rift: true },
  gun: { car: 'grudge', rivals: ['fiend', 'brute', 'razor', 'mantis', 'vanta'], run: go(() => gunRace.brawl()), map: 6, p: 44, cars: [['me', 0, 1.2, 0], [0, 11, -1.6, .22], [1, 19, 2.4, -.1], [2, 30, -2, 0]], after: FLASH, cam: [-3.2, 2.7, -7.2], at: [1.2, 1.1, 8], fov: 42 },
  gungrid: { car: 'fiend', run: async (p) => { await p.evaluate(() => GUNGRID.field(() => {})); await p.evaluate(() => { GUNGRID.start(null, null, 0); window.__p = L0 + GUNGRID.SPOTS[1].p - 9 / (len / N); }); await p.waitForTimeout(3000); }, wait: 1500, cars: [['me', 0, 9.5, 0], [0, -7, 5.6, 0], [4, -9, 1.6, .05], [1, -15, 8.6, 0], [2, -17, 4, 0], [3, -20, -1.2, 0], [5, -26, 7, 0], [6, -29, 2, 0], [7, -34, -3, 0], [8, -38, 5.4, 0]], after: FLASH, cam: [-0.6, 2.1, 10.5], at: [2.6, 1.3, -8], fov: 36 },
  stadium: { car: 'auron', arena: true },
  police: { light: 1.5, car: 'razor', run: async (p) => { await p.evaluate(() => police.start()); await p.waitForFunction(() => police.state, null, { timeout: 60000 }); }, wait: 1500, p: 60, cops: 3, cars: [['me', 0, 1, .05], ['c0', -8, -2.4, 0], ['c1', -11, 3.4, -.04], ['c2', -17, .4, 0]], cam: [2.7, 1.2, 8.4], at: [-1.2, 1.1, -5], fov: 38 },
  highway: { car: 'mantis', run: go(() => highway.start()), wait: 2500, traffic: [[9, 0], [15, 1], [26, 0], [22, 2], [38, 1], [50, 2], [56, 0]], cars: [['me', 0, .4, .07]], cam: [-3.4, 2.3, -7.8], at: [1.3, .9, 8], fov: 42 },
  circuit: { car: 'razor', rivals: ['mantis', 'vanta', 'kestrel', 'brute'], run: race(0, 0, [0, 1, 2, 3]), p: 60, cars: [['me', 0, 1.5, .05], [0, -7, -2.6, 0], [1, -15, 2.4, .04], [2, -22, -2, 0], [3, -31, 2, 0]], cam: [2.6, 1.3, 9], at: [-1.9, 1.1, -6], fov: 32 },
  grandprix: { car: 'veyronis', rivals: ['razor', 'kestrel', 'mantis', 'brute', 'vanta', 'auron', 'fiend'], run: go(() => MODES.go('Grand Prix')), p: 24, grid: true, cam: [2.2, 2.9, 11], at: [-1.6, .5, -8], fov: 38 },
  trial: { car: 'mantis', run: race(2, 0, []), ghost: true, p: 150, cars: [['me', 0, 1.2, .08], ['ghost', -2.5, -3.6, .05]], cam: [2.6, 1.1, 8.6], at: [-1.9, 1, -3], fov: 36 },
  quick: { car: 'kestrel', rivals: ['razor'], run: race(4, 0, [0]), p: 150, cars: [['me', 0, 1.8, 0], [0, 1.4, -1.8, 0]], cam: [1.2, 1, 10], at: [-1.2, 1, 0], fov: 33 },
  career: { car: 'concept', rivals: ['razor', 'mantis', 'brute', 'kestrel', 'fiend'], run: race(1, 1, [0, 1, 2, 3, 4]), p: 30, cars: [['me', 0, 0, 0], [0, -3.4, 3.2, 0], [1, -3.4, -3.2, 0], [2, -6.8, 6.4, 0], [3, -6.8, -6.4, 0], [4, -8.5, 0, 0]], cam: [.6, 1.7, 13], at: [-2.2, 1, -3], fov: 34 },
  match: { car: 'veyronis', rivals: ['kestrel', 'fiend', 'mantis'], run: race(3, 1, [0, 1, 2]), p: 230, cars: [['me', 0, 0, 0], [0, -2.5, 2.9, 0], [1, -4.5, -2.9, 0], [2, -7.5, 5.8, 0]], cam: [-1.6, 1.3, 9.5], at: [.6, 1.2, -4], fov: 40 },
  call: { light: 1.5, car: 'auron', rivals: ['razor'], run: race(3, 2, [0]), p: 90, cars: [['me', 0, 1, 0], [0, 6.6, .4, Math.PI]], cam: [-9.2, 1.3, 5.6], at: [0, 1, 4.9], fov: 44 },
  drag: { car: 'fiend', run: go(() => DRAG.start()), here: true, cars: [['me', 0, -2.6, 0], [0, -.8, 2.6, 0]], cam: [2.9, 1, 7.4], at: [1.3, 1, 0], fov: 50 },
  kane: { light: 1.5, car: 'concept', run: go(() => MODES.start(Object.assign({}, boss.DEF, { map: 3 }))), night: true, p: 210, cars: [[0, 0, 0, -.12], ['me', -60, 0, 0]], cam: [1.9, .75, 6.6], at: [-1.5, .95, 0], fov: 34 },
};
module.exports = async ({ br, pg, out, arg }) => {
  const url = pg.url(); await pg.goto('about:blank');
  for (const id of arg.length ? arg : Object.keys(SCENES)) {
    try { const q = { ...SCENES[id] }, p = await br.newPage({ viewport: { width: 960, height: 432 } }); p.on('pageerror', (e) => console.log(id, 'page:', e.message.slice(0, 200)));
    await p.addInitScript(() => { for (const [k, v] of Object.entries({ 'callout-mode': 'off', 'apex-skip': '1', 'apex-show': '0', 'apex-gfx': '2' })) localStorage.setItem(k, v); });
    p.setDefaultTimeout(90000); await p.goto(url, { waitUntil: 'commit' }); await p.waitForFunction(() => window.MODES && window.RIFTFALL && !document.getElementById('ld'));
    await p.evaluate((car) => { smooth.judge = () => {}; GARAGE.stop(); LOGIN.st.d = SKINS.today(); prof.races = 6; if (car) swapCar(car); }, q.car); await p.waitForTimeout(500); if (q.run) await q.run(p); await p.waitForTimeout(q.wait || 800);
    // A moment for the new bodies: the old car's joined parts (smooth.js) are only cleared on its next round.
    if (q.rivals) { await p.evaluate((rivals) => {
      rivals.forEach((c, i) => { if (bots[i]) { bots[i].car = c; LOOKS.dress(bots[i], c, LOOKS.clean({ car: c, Paint: [1, 5, 3, 2, 6, 0, 4][i], Finish: 0, Rims: i % 3, Tint: 1, Glow: 0, plate: names[i] })); } });
    }, q.rivals); await p.waitForTimeout(4500); }
    if (q.rift) {
      await p.evaluate(() => { RIFTFALL.open(); document.querySelector('#rfl .go .a').click(); }); await p.waitForFunction(() => { const b = document.querySelector('#rfl .go .ai'); if (b && b.offsetParent) b.click(); return RIFTFALL.on && !RIFTFALL.state.hold; }, null, { timeout: 70000 });
      await p.evaluate(() => { const M = RIFTFALL.state.sim; while (!M.truck.open) M.tick(.05); for (let i = 0; i < 60; i++) M.tick(.05); RIFTFALL.press('deploy'); }); await p.waitForTimeout(900);
      await p.evaluate(() => { const G = RIFTFALL.state, T = G.sim.truck, m = G.me, h2 = T.h == null ? G.ship.rotation.y : T.h, s = Math.sin(h2), k = Math.cos(h2); m.state = 'live'; m.air = false; m.x = x = T.x + s * 34 + k * 5; m.z = z = T.z + k * 34 - s * 5; m.y = RIFTWORLD.floor(G.sim.w, m.x, m.z, 200).y; h = va = h2 - .1; v = 0; G.sim.tick = () => {}; window.__at = [m.x, m.y, m.z, h2 - .1]; });
      Object.assign(q, { cam: [2.6, 1, 8.4], at: [-1.8, 2.2, -6], fov: 42 });
    } else if (q.arena) {
      await p.evaluate(() => arena.enter({ team: false, count: 0 })); await p.waitForTimeout(2500); await p.evaluate(() => { const F = arena.F, m = F[0], s = Math.sin(m.h), k = Math.cos(m.h); arena.tick = () => {}; [[-6.2, 1.5, 1.9], [4.8, -7, .2], [-6, -11, -.2]].forEach(([o, d, t], i) => { const f = F[i + 1]; f.x = m.x + s * d - k * o; f.z = m.z + k * d + s * o; f.h = m.h + t; f.v = 0; f.g.position.set(f.x, 0, f.z); f.g.rotation.y = f.h; f.inv = 0; for (const o of f.g.children.filter((c) => c.userData.arShield)) f.g.remove(o); }); window.__at = [car.position.x, car.position.y, car.position.z, car.rotation.y]; });
      Object.assign(q, { cam: [5.2, 2, 10.5], at: [-2, 1.2, -4], fov: 40 });
    }
    await p.evaluate((q) => {
      const { cars, cam: C, at, fov } = q; let p0 = q.p != null ? q.p : window.__p; if (q.traffic) prog += 60; if (q.traffic || q.here) p0 = L0 + prog; if (q.cops) window.__after = () => highway.kit.show([], prog); if (q.night) { tm = 2; setTime(); }
      window.step = () => {}; const m1 = len / N, put = (g, d, off, turn) => { const i = ((p0 + d / m1) % N + N) % N, a = i | 0, f = i - a, A = P[a], B = P[(a + 1) % N], D0 = D[a]; return [g, A.x + (B.x - A.x) * f - D0.z * off, A.y + (B.y - A.y) * f, A.z + (B.z - A.z) * f + D0.x * off, Math.atan2(D0.x, D0.z) + (turn || 0)]; };
      if (q.traffic) { const V = highway.kit, side = V.LANES, L = q.traffic.map(([d, l], i) => ({ on: true, p: prog + d / m1, off: -side[l + 1 < side.length ? l + (l && 1) : l], v: 20, vy: 0, k: [0, 3, 1, 5, 2, 0, 4][i] % V.KINDS.length, col: [0xf2c230, 0xffffff, 0x2f6fd0, 0xd8dde2, 0xc02a2a, 0x3a3f45, 0x5f9a5a][i], blink: 0, br: 0, haz: 0, rot: 0, lane: l, to: l })); window.__after = () => V.show(L, prog); }
      if (q.cops) { while (police.cops.length < q.cops) police.star(police.cops.length + 2); }
      let gh = null; if (q.ghost) { const b = { g: new THREE.Group(), ws: [], skin: null }; CARLAB.skinBot(b, 'mantis'); b.g.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: 0x3fc8ff, transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); o.castShadow = o.receiveShadow = false; } else if (o.isLight || o.isSprite) o.visible = false; }); S.add(gh = b.g); }
      const L = window.__at ? [[car, ...__at]] : (q.grid ? [['me', 0, 3.2, 0], ...bots.map((b, i) => [i, -5.5 * (i + 1), i % 2 ? 3.2 : -3.2, 0])] : cars).map(([w, d, off, t]) => put(w === 'me' ? car : w === 'ghost' ? gh : w[0] === 'c' ? police.cops[w[1]].g : bots[w].g, d, off, t));
      const [, X0, Y0, Z0, H0] = L[0], a = L.length > 1 || q.traffic ? Math.atan2(D[(p0 | 0) % N].x, D[(p0 | 0) % N].z) : H0, s = Math.sin(a), k = Math.cos(a), pt = ([o, u, f]) => [X0 - k * o + s * f, Y0 + u, Z0 + s * o + k * f];
      document.querySelectorAll('#stage > *').forEach((e) => { if (!e.contains(R.domElement) && e !== R.domElement) e.style.visibility = 'hidden'; }); const shown = new Set(L.map((l) => l[0])), r0 = R.render.bind(R);
      R.render = (S1, C1) => { if (!window.__at) for (const b of bots) b.g.visible = shown.has(b.g); for (const [g, X, Y, Z, H] of L) { g.position.set(X, Y, Z); g.rotation.set(0, H, 0); g.visible = true; } if (window.__after) __after(); cam.up.set(0, 1, 0); cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(...pt(C)); cam.lookAt(...pt(at)); cam.updateMatrixWorld(); sky.position.copy(cam.position); sun.position.set(X0 - 21, Y0 + 12, Z0 + 19); sun.target.position.set(X0, Y0, Z0); r0(S1, C1); };
    }, { ...q, run: undefined, after: undefined });
    if (q.after) await p.evaluate(`window.__after = ${q.after}`);
    await p.waitForTimeout(q.settle || 2500); const f = path.join(out, `mode-${id}.jpg`), big = (await p.screenshot()).toString('base64'); await p.close();
    // Small, the way a tile shows it: a phone fetches these on the home screen.
    fs.writeFileSync(f, Buffer.from(await pg.evaluate(async ([b, light]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = 640; c.height = 288; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.filter = `brightness(${light})`; g.drawImage(i, 0, 0, 640, 288); return c.toDataURL('image/jpeg', .78).split(',')[1]; }, [big, q.light || 1]), 'base64')); console.log(id, (fs.statSync(f).size / 1e3 | 0) + ' KB'); } catch (e) { console.log(id, 'FAIL', e.message.slice(0, 260)); }
  }
};
