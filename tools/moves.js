// Contact sheets of how a driver moves on foot in Riftfall: every move, with the game's own bodies and FOOTWORK. For looking at while working on them.
//   node build.js && node tools/shots.js moves /tmp/x ace,ace.dragonborn      (driver, driver.outfit, or driver.outfit.weapon)
const fs = require('fs'), path = require('path');
module.exports = async ({ pg, out, arg }) => {
  await pg.setViewportSize({ width: 300, height: 150 });
  for (const who of arg.length ? arg : ['ace']) {
    const d = await pg.evaluate(async (who) => {
      window.requestAnimationFrame = () => 0; const X = THREE, W = 210, H = 260, FW = FOOTWORK, PI = Math.PI, [id, suit, arm] = who.split('.'), cuts = arm && HANDDATA.of(arm).kind === 'blade'; if (suit && ARMOUR.has(suit) && !await ARMOUR.get(suit)) throw new Error('no model ' + suit);
      if (window.PEOPLE && PEOPLE.load) await PEOPLE.load(); if (window.IRONS && IRONS.has('sentry')) await IRONS.get('sentry');
      const Q = window.__Q || (window.__Q = new X.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })); Q.outputEncoding = X.sRGBEncoding; Q.toneMapping = X.ACESFilmicToneMapping; Q.setSize(W, H); Q.setClearColor(0x7d858d, 1);
      const s = new X.Scene(), sun = new X.DirectionalLight(0xfff2e4, 2.6); sun.position.set(-3, 5, 4); s.add(sun, new X.HemisphereLight(0xdfe8ff, 0x55504a, 1.1)); s.environment = GUNWORK.studio(Q); const grid = new X.GridHelper(20, 40, 0x333333, 0x5b626a); s.add(grid); const box = new X.Mesh(new X.BoxGeometry(2.4, 1, .5), new X.MeshStandardMaterial({ color: 0x59636d }));
      let own = null; if (arm) { DRIVERS.me.sel = id; HANDS.lend({ on: arm }); if (window.IRONS && IRONS.has(arm)) await IRONS.get(arm); own = SUITS.as(suit, () => RIFTFALL.body.make()); HANDS.lend(null); }
      const body = own || RIFTFALL.body.make(id + '.' + (suit || '')), ud = body.userData; s.add(body); const run = { x: 0, y: 1, run: true }, jog = { x: 0, y: 1 }, no = { x: 0, y: 0 };
      // name, what is pressed at time t, when the pictures are taken
      const L = cuts ? [1, 2, 3, 4, 5, 6].map((n) => [`cut ${n}`, () => no, [0, .07, .13, .18, .23, .29, .38, .52].map((q) => 1 + q), null, 0, n]).concat([['cut on the run', () => jog, [0, .07, .13, .18, .23, .29, .38, .52].map((q) => 1 + q), null, 0, 1]]) : [['stand', () => no, [1, 3, 5, 7, 9, 11]], ['jog', () => jog, [1, 1.1, 1.2, 1.3, 1.4, 1.5]], ['sprint', () => run, [1.5, 1.58, 1.66, 1.74, 1.82, 1.9]], ['side', () => ({ x: 1, y: 0 }), [1, 1.1, 1.2, 1.3, 1.4, 1.5]], ['back', () => ({ x: 0, y: -1 }), [1, 1.1, 1.2, 1.3, 1.4, 1.5]],
        ['crouch', (t) => ({ ...(t > 1.6 ? jog : no), low: t > .3 && t < .4 }), [.3, .4, .6, 1.5, 2, 2.2]], ['slide', (t) => ({ ...run, low: t > 1.2 && t < 1.3 }), [1.2, 1.28, 1.4, 1.7, 2, 2.3]], ['jump', (t) => ({ ...jog, jump: t > 1 && t < 1.1 }), [1, 1.1, 1.25, 1.45, 1.65, 1.8]], ['vault', () => run, [1.02, 1.12, 1.22, 1.34, 1.5, 1.65]], ['stop', (t) => t < 1.5 ? run : no, [1.45, 1.55, 1.65, 1.8, 2, 2.4]],
        ['hit front', () => no, [1, 1.05, 1.1, 1.16, 1.25, 1.4], PI], ['hit side', () => jog, [1, 1.05, 1.1, 1.16, 1.25, 1.4], PI / 2], ['out, front', () => no, [1.08, 1.25, 1.42, 1.55, 1.7, 3], PI, 1], ['out, behind', () => run, [1.08, 1.25, 1.42, 1.55, 1.7, 3], 0, 1], ['out, side', () => jog, [1.08, 1.25, 1.42, 1.55, 1.7, 3], PI / 2, 1]];      // cuts: 'ace.dragonborn.nightfall' with a blade shows its swings; the last ones: which way the blow goes, and whether it is the last
      const c = document.createElement('canvas'), g = c.getContext('2d'), cam = new X.PerspectiveCamera(24, W / H, .1, 60); const N = cuts ? 8 : 6; c.width = W * N; c.height = H * L.length; g.font = '700 15px sans-serif';
      L.forEach(([name, keys, at, blow, last, nth], row) => { let hit = false;
        const F = FW.start(0); F.t0 = 0; s.remove(box); const dt = 1 / 60; let x = 0, y = 0, z = 0, n = 0, done = false; for (let t = 0; n < at.length && t < 12; t += dt) {
          if (name === 'vault' && t > 1 && !done) { FW.vault(F, x, y, z, 0, 1, { d: 1.6, h: 1, y: 0 }); box.position.set(x, .5, z + .8); s.add(box); done = true; }
          if (blow != null && t > 1 && !done) { if (last) FW.fell(F, blow); else FW.struck(F, Math.sin(blow), Math.cos(blow), .7); done = true; }
          if (nth && t > 1 && !hit) { hit = true; ud.arms.n = nth - 1; ud.arms.t = .3; ud.arms.slash(); }
          if (F.dead) { x += F.vx * dt; z += F.vz * dt; FW.falling(F, dt); } else if (F.over) [x, y, z] = FW.vaulting(F, dt); else { FW.step(F, keys(t), dt); x += F.vx * dt; z += F.vz * dt; y = FW.grounded(F, y, 0, dt); }
          const v = Math.hypot(F.vx, F.vz); body.position.set(x, y, z); body.rotation.set(0, F.by, 0); if (F.dead) RIFTFALL.body.topple(body, F, x, y, z); if (ud.tick) ud.tick(dt, v, 0, FW.ang(F.yaw - F.by), 0, F); else RIFTFALL.body.stance(ud, dt, 0, t, v > 1, FW.ang(F.yaw - F.by), 0, F); RIFTFALL.body.whirl(body);
          if (t + 1e-6 < at[n]) continue; const a = F.dead ? 1.15 : name === 'side' || name === 'stand' ? .35 : 1.15; cam.position.set(x + Math.sin(a) * 5.6, y * .8 + 1.5, z + Math.cos(a) * 5.6); cam.lookAt(x, y * .8 + .95, z); if (F.dead) { const o = F.dead, u = .8 * Math.sin(o.over), p = x + Math.sin(o.a) * u, q = z + Math.cos(o.a) * u; cam.position.set(p + 5, 2.6, q + 2.3); cam.lookAt(p, .95 - .55 * Math.sin(o.over), q); } grid.position.set(Math.round(x), 0, Math.round(z)); Q.render(s, cam);
          g.drawImage(Q.domElement, n * W, row * H, W, H); g.fillStyle = '#fff'; g.fillText(`${name} ${at[n].toFixed(2)}s  ${v.toFixed(1)} m/s`, n * W + 8, row * H + 18); n++;
        }
      });
      return c.toDataURL('image/jpeg', .85);
    }, who);
    fs.writeFileSync(path.join(out, `moves-${who}.jpg`), Buffer.from(d.split(',')[1], 'base64')); console.log(who);
  }
};
