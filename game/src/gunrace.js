// Gun Race: pick a rival, bolt a gun on both cars and race three laps against each other. The gun aims by
// itself at a car in front of you. Every hit knocks speed off the rival and makes them swerve; the more damage, the
// slower they drive and the more they smoke. A car whose armour runs out loses its engine for a few seconds and then
// carries on. Bullets and armour run out: at every stop on the road one box holds bullets and the other armour.
// Exposes window.gunRace {pick(), go(rival), state}.
(() => {
  if (!window.GUN || !window.garageCall || !window.CALLOUT_RIVALS || typeof race !== 'function') return;
  const X = THREE, GU = window.GUN, RV = window.CALLOUT_RIVALS, $e = (t, css, p, h) => { const e = document.createElement(t); if (css) e.style.cssText = css; if (h != null) e.innerHTML = h; if (p) p.appendChild(e); return e; };
  const START = 80, MAXR = 150, BOX = 40, PLATE = 50, HIT = 4, TAKEN = 2.4, DEAD = 3, SAFE = 2.5, SPEED = 160, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let G = null, wanted = null;

  // ------------------------------------------------------------------ what is on the screen
  const st = $('stage'), css = $e('style'); css.textContent = `#grh{position:absolute;inset:0;z-index:4;pointer-events:none;display:none;font-family:Inter,system-ui,sans-serif;color:#fff}
#grh .p{position:absolute;left:calc(50% - 22px);top:calc(74px + var(--t));transform:translateX(-50%);display:flex;gap:10px;align-items:center;background:#0b1220aa;border-radius:9px;padding:5px 11px;font-size:11px;font-weight:800;white-space:nowrap}
#grh .b{width:60px;height:7px;border-radius:4px;background:#ffffff26;overflow:hidden;margin-top:3px}#grh .b i{display:block;height:100%;background:#fff}#grh .r{text-align:right}#grh .r .b i{background:#ff5a4a;margin-left:auto}
body.gun-race.touchui #gauge{right:calc(236px + var(--r));width:112px;height:112px}#grh .n{font-size:17px;font-weight:900;min-width:54px;text-align:center;line-height:1}#grh .n small{display:block;font-size:8px;letter-spacing:1px;opacity:.75;margin-top:2px}
#grh .hx{position:absolute;width:26px;height:26px;margin:-13px;background:linear-gradient(45deg,#0000 46%,#fff 46% 54%,#0000 54%),linear-gradient(-45deg,#0000 46%,#fff 46% 54%,#0000 54%);filter:drop-shadow(0 0 3px #ff3b30)}#grh.hot .r .b{outline:2px solid #fff}#grh .m{position:absolute;left:0;right:0;top:30%;text-align:center;font-size:26px;font-weight:900;font-style:italic;text-shadow:0 2px 10px #000;opacity:0;transition:opacity .25s}#grh .m small{display:block;position:static;max-width:none;margin:2px 0 0;text-align:center;font-size:13px;font-style:normal;font-weight:700}
#grh button{position:absolute;right:calc(158px + var(--r));bottom:calc(88px + var(--b));width:66px;height:66px;border-radius:50%;border:2px solid #fff6;background:#0b1220aa;color:#fff;font-weight:800;font-size:13px;pointer-events:auto;touch-action:none;padding:0;margin:0}#grh button:active{background:#c8321e}`; document.head.appendChild(css);
  const hudE = $e('div', '', st, `<div class="lk"></div><div class="p"><div>YOU<div class="b"><i></i></div></div><div class="n"><b></b><small>BULLETS</small></div><div class="r"><span></span><div class="b"><i></i></div></div></div><div class="m"></div><button>FIRE</button>`); hudE.id = 'grh';
  const q = (s) => hudE.querySelector(s), bars = hudE.querySelectorAll('.b i'), fb = q('button'); fb.id = 'grFire';
  fb.onpointerdown = (e) => { e.preventDefault(); K.fire = true; tap(); }; fb.onpointerup = fb.onpointercancel = fb.onpointerleave = () => { K.fire = false; };
  let msgT = 0; const msg = (t, sub, col) => { const m = q('.m'); m.innerHTML = `${t}<small>${sub || ''}</small>`; m.style.color = col || '#fff'; m.style.opacity = 1; msgT = performance.now() + 1700; };

  // ------------------------------------------------------------------ getting ready
  const carOf = (rival) => ({ NEONDAY: 'b8k', FRACTAL: 'auron', KADA: 'b8v', ORBIT: 'veyronis', VOLT: 'b8z' })[rival] || 'concept';
  function boxes() {
    const grp = new X.Group(), list = [], crate = new X.BoxGeometry(.95, .6, .62), lid = new X.BoxGeometry(1, .08, .67), halo = new X.TorusGeometry(.95, .05, 8, 28).rotateX(Math.PI / 2);
    const c = document.createElement('canvas'); c.width = 128; c.height = 80; const g = c.getContext('2d'); g.fillStyle = '#3d4738'; g.fillRect(0, 0, 128, 80); g.fillStyle = '#e8ecf2'; g.font = '900 25px sans-serif'; g.textAlign = 'center'; g.fillText('BULLETS', 64, 34, 116); for (let k = 0; k < 7; k++) { g.fillStyle = '#d8a546'; g.fillRect(20 + k * 13, 50, 7, 20); g.fillStyle = '#b06a35'; g.fillRect(20 + k * 13, 44, 7, 7); }
    const c2 = document.createElement('canvas'); c2.width = 128; c2.height = 80; const g2 = c2.getContext('2d'); g2.fillStyle = '#1f9a4d'; g2.fillRect(0, 0, 128, 80); g2.fillStyle = '#fff'; g2.font = '900 25px sans-serif'; g2.textAlign = 'center'; g2.fillText('ARMOUR', 64, 30, 116); g2.fillRect(58, 38, 12, 36); g2.fillRect(46, 50, 36, 12);
    const m2 = new X.MeshStandardMaterial({ map: new X.CanvasTexture(c2), roughness: .6, metalness: .3 }), w2 = new X.MeshBasicMaterial({ color: 0x4dff88, transparent: true, opacity: .9 });
    const m = new X.MeshStandardMaterial({ map: new X.CanvasTexture(c), roughness: .6, metalness: .3 }), d = new X.MeshStandardMaterial({ color: 0x23291f, roughness: .5, metalness: .6 }), w = new X.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 });
    [.12, .34, .56, .78].forEach((u, k) => { for (const o of [-4.5, 4.5]) {   // the armour changes sides from stop to stop
      const arm = (o > 0) === (k % 2 === 0);
      const i = wrap(L0 + u * N), b = new X.Group(), h = new X.Mesh(halo, arm ? w2 : w), up = new X.Group(); up.add(new X.Mesh(crate, arm ? m2 : m)); const l = new X.Mesh(lid, d); l.position.y = .33; up.add(l); up.position.y = .75; h.position.y = .12; b.add(up, h);
      b.position.set(P[i].x + D[i].z * o, P[i].y, P[i].z - D[i].x * o); b.rotation.y = Math.atan2(D[i].x, D[i].z); grp.add(b); list.push({ b, up, t: 0, arm, p: ((i - L0) % N + N) % N, o });
    } });
    S.add(grp); return { grp, list };
  }
  function begin() {
    const name = wanted; wanted = null; const b = bots[0], id = b.car || carOf(name), root = new X.Group(); S.add(root); smokes(root);
    const side = (g, car) => ({ g, rig: GU.fit(g, car), hp: 100, rds: START, dead: 0, safe: 0, t: 0, rest: 1 + Math.random(), x: 0, y: 0, z: 0, h: 0, v: 0 });
    G = { name, root, sys: GU.system(root), box: boxes(), me: side(car, curCar), it: side(b.g, id), b, car: curCar, late: false, wrecks: [0, 0], hit: -1e9, last: -9, run: 0, side: 1, sting: 0, gr: b.gr || 0 };
    G.me.rig.up = G.it.rig.up = -.3; q('.r span').textContent = name; hudE.style.display = 'block'; document.body.classList.add('gun-race'); K.fire = false; GU.ready(); setTimeout(() => G && GU.deploy(), 600);
    fb.style.display = typeof touch !== 'undefined' && touch ? '' : 'none'; const a = document.querySelector('#arh [data-a=fire]'); if (a) for (const k of ['translate', 'scale', 'opacity']) fb.style[k] = a.style[k];
    msg('GUN RACE', fb.style.display ? `Hold ${window.CONTROLS ? window.CONTROLS.label('fire') : 'F'} to shoot whoever is ahead` : 'Hold FIRE to shoot whoever is ahead');
  }
  function end() {
    if (!G) return; GU.remove(G.me.g); GU.remove(G.it.g); S.remove(G.root); S.remove(G.box.grp); G.box.grp.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    G.b.want = null; G.b.gr = 0; G = null; K.fire = false; hudE.style.display = 'none'; document.body.classList.remove('gun-race');
  }

  // ------------------------------------------------------------------ smoke from a damaged car
  let cloud = null, next = 0;
  function smokes(root) {
    if (!cloud) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, '#fff'); k.addColorStop(.45, '#ffffffb0'); k.addColorStop(1, '#fff0'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); const m = new X.CanvasTexture(c); cloud = [...Array(28)].map(() => new X.Sprite(new X.SpriteMaterial({ map: m, transparent: true, depthWrite: false, opacity: 0 }))); }
    cloud.forEach((q) => { q.visible = false; root.add(q); });
  }
  function smoke(f, col) { const q = cloud[next++ % cloud.length]; q.visible = true; q.position.set(f.x - Math.sin(f.h) * 1.2 + Math.random() - .5, f.y + 1.1, f.z - Math.cos(f.h) * 1.2 + Math.random() - .5); q.scale.setScalar(.9 + Math.random() * .6); q.material.opacity = .8; q.material.color.setHex(col); }
  const fade = (dt) => { for (const q of cloud) if (q.visible) { q.material.opacity -= dt * .75; q.position.y += dt * 1.5; q.scale.addScalar(dt * 2.4); if (q.material.opacity <= 0) q.visible = false; } };

  // ------------------------------------------------------------------ the fight
  const tap = () => { if (!G || count > 0 || done) return; if (G.me.rds <= 0) GU.own('empty', .7); else G.me.t = Math.max(G.me.t, .34); };
  addEventListener('keydown', (e) => { if (G && run && (e.key === 'f' || e.key === 'F')) tap(); });
  const sees = (a, b, cone, far) => { const d = Math.hypot(b.x - a.x, b.z - a.z); return !b.dead && d < far && Math.abs(b.y - a.y) < 9 && Math.abs(ang(Math.atan2(b.x - a.x, b.z - a.z) - a.h)) < cone; };
  function hurt(f, mine) {
    if (f.dead || f.safe > 0 || done) return; f.hp -= mine ? HIT : TAKEN; if (!mine) shake = Math.max(shake, .06);
    else { const b = G.b; G.sting = Math.min(1, G.sting + .14); G.hit = performance.now(); if (time - G.last > 1.2) { G.run = 0; G.side = b.off > 0 ? -1 : 1; } G.last = time; G.run++; if (G.run % 9 === 0) G.side = -G.side; }
    if (f.hp > 0) return; f.hp = 0; f.dead = DEAD; f.cap = Math.abs(f.v); G.wrecks[mine ? 0 : 1]++;
    if (mine) { credits += 100; save('apex-credits', credits); GU.own('slam', .5); msg(`${G.name} IS OUT OF ACTION`, '+100 credits. Go!', '#fff'); } else { GU.own('slam', .8); shake = .6; msg('ENGINE HIT', 'Repairing. Green boxes give armour', '#ff5a4a'); }
  }
  function gun(f, o, dt, mine) {
    const r = f.rig, live = !f.dead && f.rds > 0; r.lock = live && sees(f, o, r.lock ? .8 : .62, mine ? 75 : 55) ? o : null;
    if (mine) { if (K.fire && live) f.t = Math.max(f.t, .1); } else if (r.lock && o.safe <= 0) { f.rest -= dt; if (f.rest <= 0) { f.t = .7 + Math.random() * .5; f.rest = f.t + 1.4 + Math.random() * 1.8; } }
    const firing = live && f.t > 0 && r.up >= 1; let yaw = 0, pit = 0; const vx = Math.sin(f.h) * f.v, vz = Math.cos(f.h) * f.v;
    if (r.lock) { const p = GU.lead(f.x, f.z, o.x, o.z, Math.sin(o.h) * o.v - vx, Math.cos(o.h) * o.v - vz, SPEED); yaw = ang(Math.atan2(p[0] - f.x, p[1] - f.z) - f.h); pit = Math.atan2(o.y + .75 - f.y - r.y - .37, Math.max(4, Math.hypot(o.x - f.x, o.z - f.z) - 1)); }
    GU.aim(r, yaw, pit, dt, firing); f.t = Math.max(0, f.t - dt); r.cd -= dt; if (!firing || r.cd > 0) return;
    r.cd = .092; f.rds--; G.sys.shoot(r, { x: f.x, y: f.y, z: f.z, h: f.h, vx, vz }, f, { speed: SPEED, range: 95, spread: mine ? .009 : .035 });
    if (mine) { GU.own('shot', .5); shake = Math.max(shake, .04); if (!f.rds) { GU.own('empty', .8); msg('OUT OF BULLETS', 'Drive through a bullet box', '#ff6a5a'); } }
    else GU.own('shot', Math.min(.45, 6 / Math.max(8, Math.hypot(o.x - f.x, o.z - f.z))), .94);
  }
  function tick(dt) {
    const me = G.me, it = G.it, b = G.b, i = wrap(idx); me.x = x; me.z = z; me.y = P[i].y; me.h = h; me.v = v; it.x = b.g.position.x; it.y = b.g.position.y; it.z = b.g.position.z; it.h = b.g.rotation.y; it.v = b.v;
    const go = count <= 0 && !done;
    for (const f of [me, it]) {
      f.safe = Math.max(0, f.safe - dt);
      if (f.dead > 0) {                                                // no engine: roll to a crawl, smoking, until it is fixed
        f.dead = Math.max(0, f.dead - dt); f.cap += (4 - f.cap) * Math.min(1, dt * 1.5); if (f === me) v = Math.min(v, f.cap); else b.v = Math.min(b.v, f.cap);
        if (Math.random() < dt * 24) smoke(f, 0x101113);
        if (!f.dead) { f.hp = 100; f.safe = SAFE; if (f === me) { GU.own('clamp', .7); msg('REPAIRED', 'Back in it'); } }
      }
    }
    // The rival steers for the box it needs: armour when hurt, bullets otherwise.
    b.want = null; if (go && !it.dead) for (const c of G.box.list) {
      const ahead = ((c.p - b.p) % N + N) % N * len / N; if (c.t > 0 || ahead > 70) continue;
      if (c.arm ? it.hp <= 60 : it.rds < MAXR - BOX && (b.want == null || it.hp > 60)) b.want = c.o;
    }
    // Damage shows: a hurt car cannot reach its top speed, it swerves while it is being hit, smokes, and spins when the engine goes.
    G.sting = Math.max(0, G.sting - dt * .5); b.gr = G.gr - b.top * (.2 * (1 - it.hp / 100) + .22 * G.sting) * (it.dead ? 0 : 1);
    if (go && !it.dead) { if (time - G.last < .7) b.want = G.side * 5; }
    if (go && it.dead > DEAD - 1.1) b.g.rotation.y += Math.sin((DEAD - it.dead) / 1.1 * Math.PI) * .9 * G.side;
    if (go) for (const f of [me, it]) if (!f.dead && f.hp < 70 && Math.random() < dt * (6 + (70 - f.hp) * .3)) smoke(f, f.hp < 30 ? 0x17181a : 0x6d7176);
    fade(dt);
    if (go) { gun(me, it, dt, true); gun(it, me, dt, false); } else for (const f of [me, it]) GU.aim(f.rig, 0, 0, dt, false);
    G.sys.tick(dt, (s, x0, z0, x1, z1) => {
      const o = s.o === me ? it : me, dx = x1 - x0, dz = z1 - z0, L = dx * dx + dz * dz || 1e-6, u = Math.max(0, Math.min(1, ((o.x - x0) * dx + (o.z - z0) * dz) / L)), d = Math.hypot(o.x - x0 - dx * u, o.z - z0 - dz * u);
      if (d > 1.35 || Math.abs(s.y - o.y - .8) > 1.6) return false;
      G.sys.spark(x0 + dx * u, s.y, z0 + dz * u, o === it ? 1.7 : .9); if (Math.random() < .4) GU.own(Math.random() < .5 ? 'ping' : 'thud', o === me ? .5 : .25); hurt(o, o === it); return true;
    });
    for (const c of G.box.list) {
      if (c.t > 0) { c.t -= dt; c.b.visible = c.t <= 0; continue; } c.up.rotation.y += dt * 1.6;
      for (const f of [me, it]) if (Math.hypot(f.x - c.b.position.x, f.z - c.b.position.z) < 2.6) {
        if (c.arm && (f.dead || f.hp >= 100)) continue;              // nothing to mend: it stays for later
        c.t = 6; c.b.visible = false;
        if (c.arm) { const was = f.hp; f.hp = Math.min(100, f.hp + PLATE); if (f === me) { GU.own('clamp', .7); msg(`+${Math.round(f.hp - was)} ARMOUR`, f.hp >= 100 ? 'Fully armoured' : `${Math.round(f.hp)}%`, '#6dff8a'); } break; }
        f.rds = Math.min(MAXR, f.rds + BOX); if (f === me) { GU.own('load', .7); msg(`+${BOX} BULLETS`, ''); } break; }
    }
  }
  const race0 = race;
  race = function (dt) { const r = race0.apply(this, arguments); if (G) try { tick(dt); } catch (e) { if (!window.__grErr) { window.__grErr = e; console.warn('gun race', e); } } return r; };
  // Picture and clean-up run every frame, also after the finish.
  const v3 = new X.Vector3();
  (function frame() {
    if (wanted && run && !garage && garageCall.duel) begin();
    if (G) {
      if (garage || !garageCall.duel) end();
      else {
        const m = G.me, W = st.clientWidth, H = st.clientHeight, show = run && !done; hudE.style.display = show ? 'block' : 'none'; m.rig.g.visible = !inside;
        bars[0].style.width = m.hp + '%'; bars[1].style.width = G.it.hp + '%'; q('.n b').textContent = m.rds; q('.n').style.color = m.rds <= 15 ? '#ff6a5a' : '#fff'; if (performance.now() > msgT) q('.m').style.opacity = 0;
        let l = ''; if (show && m.rig.lock) { v3.set(G.it.x, G.it.y + .8, G.it.z).project(cam); if (v3.z < 1) l = GU.mark((v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, Math.hypot(G.it.x - m.x, G.it.z - m.z), m.t > 0); }
        const hot = show && performance.now() - G.hit < 160; if (hot && !G.it.dead) { v3.set(G.it.x, G.it.y + .8, G.it.z).project(cam); if (v3.z < 1) l += `<div class="hx" style="left:${((v3.x + 1) / 2 * W).toFixed(1)}px;top:${((1 - v3.y) / 2 * H).toFixed(1)}px"></div>`; } hudE.classList.toggle('hot', hot); q('.lk').innerHTML = l;
      }
    }
    requestAnimationFrame(frame);
  })();

  // ------------------------------------------------------------------ choosing who to race
  function go(rival) { if (!garage || run || garageCall.duel) return false; wanted = rival; if (!garageCall.race(rival, { win: 1500, pace: 0, label: 'Mode: Gun Race' })) { wanted = null; return false; } return true; }
  const FACE = { NEONDAY: '#d6249f', FRACTAL: '#2a7de1', KADA: '#e8761f', ORBIT: '#6b4de6', VOLT: '#1fa37a' };
  const pg = $e('div', 'position:absolute;inset:0;z-index:38;display:none;align-items:center;justify-content:center;background:#050a14d9;pointer-events:auto', st); pg.id = 'grPick'; pg.onclick = (e) => { if (e.target === pg) pg.style.display = 'none'; };
  function pick() {
    if (!garage || run || garageCall.duel) return;
    pg.innerHTML = `<div style="width:min(560px,calc(100% - 28px));max-height:calc(100% - 20px);overflow:auto;touch-action:pan-y;box-sizing:border-box;background:#0f1a2c;border:1px solid #ffffff22;border-radius:16px;padding:12px 14px">
      <div style="display:flex;align-items:center;justify-content:space-between"><b style="font-size:18px">Gun Race: pick your rival</b><button data-x style="padding:6px 14px;border-radius:8px">Close</button></div>
      <div style="font-size:12px;opacity:.8;margin:2px 0 8px">Three laps, a gun on both cars. It aims by itself at the car ahead. Every hit slows them down, and empty armour spins them out. ${START} bullets each, more in the boxes on the road. Green boxes give armour back. Win for 1500 credits.</div>
      ${Object.keys(RV.RIVALS).filter((n) => names.includes(n)).map((n) => `<div style="display:flex;align-items:center;gap:10px;padding:6px 0;border-top:1px solid #ffffff14"><span style="width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-weight:900;background:${FACE[n] || '#555'}">${n[0]}</span><span style="flex:1;line-height:1.25"><b>${n}</b><br><span style="font-size:11px;opacity:.7">${RV.GARAGE[n].car}</span></span><button data-r="${n}" style="padding:9px 18px;border-radius:9px;background:#fff;color:#0b1220;font-weight:800">Race</button></div>`).join('')}</div>`;
    pg.style.display = 'flex'; pg.querySelector('[data-x]').onclick = () => { pg.style.display = 'none'; };
    pg.querySelectorAll('[data-r]').forEach((b) => { b.onclick = () => { pg.style.display = 'none'; go(b.dataset.r); }; });
  }
  window.gunRace = { pick, go, get state() { return G; } };
})();
