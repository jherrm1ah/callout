// Close pictures of how the clothes sit while the driver moves on foot: standing, jogging, sprinting, crouched, turning, sliding; from the front, the side and behind.
//   node build.js && node tools/shots.js fit /tmp/x ace,bear.redline,ace.dragonborn      (driver, or driver.suit; '+lobby' at the end: the Drivers screen instead)
const fs = require('fs'), path = require('path');
module.exports = async ({ pg, out, arg }) => {
  pg.on('console', (m) => /error|warning/.test(m.type()) && /THREE|drv|shader|armour|kit/i.test(m.text()) && console.log(m.text().slice(0, 1500))); await pg.setViewportSize({ width: 300, height: 150 });
  for (const who of arg.length ? arg : ['ace']) {
    const d = await pg.evaluate(async (who) => {
      window.requestAnimationFrame = () => 0; const X = THREE, W = 330, H = 440, FW = FOOTWORK, lobby = /\+lobby$/.test(who), [id, suit] = who.replace('+lobby', '').split('.'), q = suit && SUITS.D.of(suit); if (suit && ARMOUR.has(suit) && !await ARMOUR.get(suit)) throw new Error('no model ' + suit);
      await PEOPLE.get(); if (window.IRONS && IRONS.has('sentry')) await IRONS.get('sentry'); if (q && !ARMOUR.has(suit)) { const e = SUITS.pic(q); await new Promise((r) => SUITS.when(e, r)); }
      const Q = window.__Q || (window.__Q = new X.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })); Q.outputEncoding = X.sRGBEncoding; Q.toneMapping = X.ACESFilmicToneMapping; Q.setSize(W, H); Q.setClearColor(0x6d757d, 1); Q.shadowMap.enabled = true; Q.shadowMap.type = X.PCFSoftShadowMap;
      const s = new X.Scene(), sun = new X.DirectionalLight(0xfff2e4, 2.8), hemi = new X.HemisphereLight(0xdfe8ff, 0x55504a, .8); s.add(sun, sun.target, hemi); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.3, right: 1.3, top: 1.3, bottom: -1.3, near: .1, far: 12 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .02; s.environment = GUNWORK.studio(Q);
      const c = document.createElement('canvas'), g = c.getContext('2d'), cam = new X.PerspectiveCamera(22, W / H, .1, 60), jog = { x: 0, y: 1 }, run = { ...jog, run: true }, no = { x: 0, y: 0 };
      const at = (b, y, h, a) => { const p = b.position; sun.position.set(p.x + Math.sin(a - .7) * 4, p.y + 5, p.z + Math.cos(a - .7) * 4); sun.target.position.set(p.x, p.y + .9, p.z); cam.position.set(p.x + Math.sin(a) * h * 2.75, p.y + y + .15, p.z + Math.cos(a) * h * 2.75); cam.lookAt(p.x, p.y + y, p.z); Q.render(s, cam); };
      if (lobby) { const f = q && ARMOUR.has(suit) ? ARMOUR.make(suit, id, null, true) : HERO.make(id); if (f.userData.dress) f.userData.dress(q || null); s.add(f); const V = [[1.0, 1.95, 0], [1.0, 1.95, 1], [1.0, 1.95, -1], [1.0, 1.95, Math.PI], [1.32, .85, .25], [.62, .95, .35]]; c.width = W * V.length; c.height = H; for (let i = 0; i < 30; i++) f.userData.tick(i ? .05 : 0, 0); V.forEach(([y, h, a], i) => { at(f, y, h, a); at(f, y, h, a); g.drawImage(Q.domElement, i * W, 0); }); return c.toDataURL('image/jpeg', .9); }
      const body = SUITS.as(suit || '', () => RIFTFALL.body.make(id + '.' + (suit || ''))), ud = body.userData; s.add(body);
      const L = [['stand', () => no, 3], ['jog', () => jog, 1.12], ['jog', () => jog, 1.36], ['sprint', () => run, 1.64], ['crouch', (t) => ({ ...no, low: t > .3 && t < .4 }), 1.5], ['crouch walk', (t) => ({ ...(t > 1.2 ? jog : no), low: t > .3 && t < .4 }), 2.1], ['turn', () => no, 1.4, 3], ['slide', (t) => ({ ...run, low: t > 1.2 && t < 1.3 }), 1.45]], A = [.45, 1.57, Math.PI - .5]; c.width = W * L.length; c.height = H * A.length; g.font = '700 16px sans-serif';
      L.forEach(([name, keys, end, spin], n) => { const F = FW.start(0); F.t0 = 0; const dt = 1 / 60; let x = 0, y = 0, z = 0; for (let t = 0; t < end; t += dt) { if (spin) F.yaw += spin * dt; FW.step(F, keys(t), dt); x += F.vx * dt; z += F.vz * dt; y = FW.grounded(F, y, 0, dt); const v = Math.hypot(F.vx, F.vz); body.position.set(x, y, z); body.rotation.set(0, F.by, 0); if (ud.tick) ud.tick(dt, v, 0, FW.ang(F.yaw - F.by), 0, F); else RIFTFALL.body.stance(ud, dt, 0, t, v > 1, FW.ang(F.yaw - F.by), 0, F); RIFTFALL.body.whirl(body); }
        const low = /crouch|slide/.test(name) ? .72 : .95; A.forEach((a, r) => { at(body, low, 1.85, a + F.by); if (!n && !r) at(body, low, 1.85, a + F.by); g.drawImage(Q.domElement, n * W, r * H); g.fillStyle = '#fff'; g.fillText(name, n * W + 8, r * H + 20); }); });
      return c.toDataURL('image/jpeg', .9);
    }, who);
    fs.writeFileSync(path.join(out, `fit-${who}.jpg`), Buffer.from(d.split(',')[1], 'base64')); console.log(who);
  }
};
