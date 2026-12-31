// Three friends the game plays itself: they stand in the friends list, come to the lobby when they are invited, park their car next to yours and sit
// on it, and drive with you in Last Protocol. Their skin is only shown to somebody who has it too; everybody else sees the car in its plain paint.
// Exposes window.MATES {list(), of(id), call(id), send(id), here(), state(id)}.
(() => {
  if (typeof THREE === 'undefined' || !window.HERO || !window.GRANDPRIX || !window.GARAGE || !window.LOOKS || typeof garageCam !== 'function') return;
  const X = THREE, PI = Math.PI, Y = 200;
  // drv: which driver, sit: what they do with their hands, hex: the plain paint, at: x, z and the way the car looks.
  const CREW = [
    { id: 'mate-daniel', name: 'DANIEL', av: 'gizmo', rank: 2, drv: 'bear', car: 'b8k', skin: 'tiger', hex: 0x3d4650, sit: 'lap', at: [-5.9, .9, 1.16] },
    { id: 'mate-sarah', name: 'SARAH', av: 'spark', rank: 1, drv: 'zuri', car: 'razor', skin: 'hotrod', hex: 0xd9dde2, sit: 'prop', at: [.9, -5.9, .42] },
    { id: 'mate-michael', name: 'MICHAEL', av: 'goggles', rank: 3, drv: 'blaze', car: 'grudge', skin: 'nightcamo', hex: 0x8c1f1a, sit: 'fold', at: [-6.9, -6.5, .80] },
  ];
  const st = new Map(), of = (id) => CREW.find((c) => c.id === id) || null, has = (c) => !!(window.SKINS && SKINS.own(c.skin));
  const look = (c) => LOOKS.clean(Object.assign({ car: c.car, Paint: LOOKS.CUSTOM, hex: c.hex, plate: c.name }, has(c) ? { Skin: c.skin } : {}));

  // ---- a car with its driver on the bonnet
  const shade = (() => { let t; return () => { if (t) return t; const e = document.createElement('canvas'); e.width = 64; e.height = 128; const g = e.getContext('2d'); g.filter = 'blur(7px)'; g.fillStyle = '#000'; g.fillRect(13, 14, 38, 100); return t = new X.CanvasTexture(e); }; })();
  const ray = new X.Raycaster(), D = new X.Vector3(0, -1, 0), O = new X.Vector3();
  /** Where on the bonnet somebody can sit: far enough forward that the feet reach the floor. */
  function seat(g, u) {
    const at = (x, z) => { ray.set(O.set(x, 3, z), D); const h = ray.intersectObject(g, true).filter((q) => q.object.visible && q.object.name !== 'shade'); return h.length ? h[0].point.y : 0; }; let nose = 0; for (let z = 2.9; z > 1; z -= .04) if (at(0, z) > .25 || at(.3, z) > .25) { nose = z; break; }
    let b = null; for (let z = nose - .12; z > nose - 1; z -= .04) { const y = Math.max(at(0, z), at(.16, z), at(-.16, z)), hip = y + .105, out = nose - z + .10; if (y < .4) continue; if (Math.hypot(hip - .07, out) > u.leg * .985) break; b = { y: hip, z, out }; if (nose - z > .3) break; } return b || { y: .78, z: nose - .25, out: .35 };
  }
  function build(c) {
    const s = st.get(c.id), [b] = GRANDPRIX.body([c.name, c.car, c.hex]), g = b.g; LOOKS.dress(b, c.car, look(c)); s.skin = has(c); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
    const m = HERO.make(c.drv, c.sit), q = seat(g, m.userData); m.userData.dress(null); m.userData.seat(q.y, q.out); m.position.set(0, 0, q.z); m.rotation.y = c.turn || 0;
    const p = new X.Mesh(new X.PlaneGeometry(2.9, 6.3).rotateX(-PI / 2), new X.MeshBasicMaterial({ map: shade(), transparent: true, opacity: .8, depthWrite: false })); p.position.y = .012; p.name = 'shade'; p.renderOrder = 1; g.add(p);
    const all = new X.Group(); all.add(g, m); all.position.set(c.at[0], Y, c.at[1]); all.rotation.y = c.at[2]; all.traverse((o) => { o.castShadow = false; }); GARAGE.room.add(all); m.visible = false; Object.assign(s, { b, g: all, m, t: 0 });
  }
  function drop(s) { if (!s.g) return; GARAGE.room.remove(s.g); s.g = null; }

  // ---- coming and going
  const note = () => { if (window.FRIENDS && FRIENDS.redraw) FRIENDS.redraw(); };
  /** Invited: a moment to answer, then they drive in. */
  function call(id) { const c = of(id); if (!c || st.has(id)) return false; const s = { c, k: 'asked' }; st.set(id, s); note(); setTimeout(() => { if (st.get(id) !== s) return; s.k = 'here'; s.new = true; note(); if (garage && typeof gDraw === 'function' && lscr === 'home') gDraw(); }, 900 + Math.random() * 900); return true; }
  function send(id) { const s = st.get(id); if (!s) return; drop(s); if (s.tag) s.tag.remove(); st.delete(id); note(); if (garage && lscr === 'home') gDraw(); }

  // ---- in the lobby
  const css = document.createElement('style'); css.textContent = `.mtn{position:absolute;left:0;top:0;z-index:1;pointer-events:none;color:#fff;font:italic 800 11px/1 Inter,system-ui,sans-serif;letter-spacing:.3px;text-shadow:0 1px 5px #000,0 0 2px #000;white-space:nowrap}.mtn>span{display:block;transform:translate(-50%,-100%)}`; document.head.appendChild(css);
  let swing = 0; const V = new X.Vector3(), stage = document.getElementById('stage');
  const cam0 = garageCam; garageCam = function (dt) {
    // With friends in the room the camera does not go all the way round behind their cars: left alone, it sways in front of everybody.
    const s0 = spin; cam0.apply(this, arguments); const home = lscr === 'home'; let built = false; if (!st.size) return;
    if (home && !drag && idle > 2.5) { swing += dt; const to = .62 + .36 * Math.sin(swing * .16); let d = (to - s0) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; spin = s0 + d * Math.min(1, dt * .9); } cam.updateMatrixWorld();      // the mirror in the floor left it upside down
   
    for (const s of st.values()) {
      if (s.k !== 'here') continue; if (!s.g) { if (built || !home) continue; built = true; try { build(s.c); } catch (e) { console.warn('mate', e); st.delete(s.c.id); return; } } if (s.skin !== has(s.c)) { s.skin = has(s.c); LOOKS.dress(s.b, s.c.car, look(s.c)); }
      s.g.visible = home; if (!s.tag) { s.tag = document.createElement('div'); s.tag.className = 'mtn'; s.tag.innerHTML = '<span></span>'; s.tag.firstChild.textContent = s.c.name; stage.appendChild(s.tag); }
      if (!home) { s.tag.style.display = 'none'; continue; } s.t += Math.min(dt, .05); const k = Math.min(1, s.t / 1.3), back = 2.2 * (1 - k) ** 3, a = s.c.at; s.g.position.set(a[0] - Math.sin(a[2]) * back, Y, a[1] - Math.cos(a[2]) * back); for (const w of s.b.ws) w.rotation.x = -back / .34;
      s.m.visible = k > .97; if (s.m.visible) s.m.userData.tick(Math.min(dt, .05));
      V.set(0, 1.66, s.m.position.z - .1).applyMatrix4(s.g.matrixWorld).project(cam); const on = s.m.visible && V.z < 1 && Math.abs(V.x) < .98 && Math.abs(V.y) < .9; s.tag.style.display = on ? 'block' : 'none'; if (on) s.tag.style.transform = `translate(${((V.x + 1) / 2 * R.domElement.clientWidth).toFixed(1)}px,${((1 - V.y) / 2 * R.domElement.clientHeight).toFixed(1)}px)`;
    }
    const P = GARAGE.cars; if (P && P[0]) P[0].visible = !(home && st.has('mate-michael') && st.get('mate-michael').g);      // his place in the corner is taken by a car that only stands there
  };
  setInterval(() => { if (!garage) for (const s of st.values()) if (s.tag) s.tag.style.display = 'none'; }, 300);
  const list = () => CREW.map((c) => ({ id: c.id, name: c.name, av: c.av, rank: c.rank, on: true, mate: true, doing: st.has(c.id) && st.get(c.id).k === 'here' ? 'squad' : 'home' }));
  window.MATES = { CREW, list, of, call, send, look, has, state: (id) => (st.get(id) || {}).k || '', here: () => CREW.filter((c) => (st.get(c.id) || {}).k === 'here') };
})();
