// The lobby: your driver stands beside the car in the garage, with slim buttons at the edge of the picture. When friends come in it becomes the
// squad: everybody in a row in front of your car, their names over them, their own cars parked behind, and the modes along the bottom.
// Nothing turns by itself. Exposes window.LOBBY {squad, redraw()}.
(() => {
  if (typeof THREE === 'undefined' || !window.HERO || !window.GARAGE || !window.MODES || typeof garageCam !== 'function' || typeof gDraw !== 'function') return;
  const X = THREE, PI = Math.PI, Y = 200, D = DRIVERS, MT = window.MATES, GA = window.GARAGE, stageEl = document.getElementById('stage');
  // Places on the floor: x, z and which way they look. The first friend stands at your side, the others further out.
  const ALONE = [1.75, 1.9, .42], ME = [-.42, 3.0, .05], ROW = [[.7, 2.75, -.1], [-1.55, 2.5, .18], [1.85, 2.35, -.22]], LIKES = { 'mate-daniel': [1, 0, 2], 'mate-sarah': [0, 1, 2], 'mate-michael': [2, 0, 1] };
  const CARS = [[3.9, -4.0, -.55], [-4.0, -4.0, .55], [-7.6, -6.6, .75]];

  const css = document.createElement('style'); css.textContent = `
#hmc{position:absolute;left:calc(16px + var(--l));bottom:calc(62px + var(--b0,0px));pointer-events:none;color:#fff;text-shadow:0 2px 10px #000a}#hmc div{font:italic 900 min(42px,10vh)/1 Inter,system-ui,sans-serif;letter-spacing:-.01em}#hmc small{position:static;display:block;margin:4px 0 0;max-width:320px;opacity:1;font:600 12px/1.3 Inter,system-ui,sans-serif}
#lbr{position:absolute;left:calc(12px + var(--l));top:calc(66px + var(--t));bottom:calc(66px + min(42px,10vh) + 6px + var(--b0,0px));display:flex;gap:10px;align-items:flex-start;pointer-events:none}#lbr .in{height:100%;display:flex;flex-flow:column wrap;align-content:flex-start;gap:3px}
.lbt{position:relative;width:46px;height:44px;margin:0;padding:3px 4px;border:0;background:none;color:#e3e7ea;pointer-events:auto}.lbt span{display:grid;place-items:center;width:38px;height:38px;background:#0c0f12b8;clip-path:polygon(0 0,100% 0,100% 76%,76% 100%,0 100%)}.lbt u{right:6px;top:5px}
#gu.sq #hmc{display:none}#gu.sq [data-nav]{top:0;bottom:0;height:auto;padding:0;background:linear-gradient(0deg,#08090bf2,#08090bb8 18%,#0000 38%);pointer-events:none}#gu.sq .nvt{position:absolute;left:50%;top:0;transform:translateX(-50%);margin:0;gap:0}#gu.sq .nvb{height:calc(44px + var(--t));padding:var(--t) min(15px,1.35vw) 0;font-size:min(11.5px,1.72vw);letter-spacing:.09em;pointer-events:auto}#gu.sq .nvb::after{left:0;right:0;bottom:0}#gu.sq .nvon{background:linear-gradient(0deg,#d94a3830,#0000)}#gu.sq .nvb i{right:2px;top:8px}
#gu.sq .cta{position:absolute;right:calc(16px + var(--r));bottom:calc(14px + var(--b0,0px));width:min(196px,22vw);height:clamp(50px,14.7vh,62px);pointer-events:auto;font-size:min(28px,3.2vw);clip-path:polygon(14px 0,100% 0,100% 100%,0 100%,0 14px)}#gu.sq #mds{z-index:1}#gu.sq #nmp .np{display:none}
#gu.sq #lbr{left:auto;right:calc(8px + var(--r));top:calc(92px + var(--t));bottom:calc(84px + var(--b0,0px));flex-direction:row-reverse}#gu.sq #lbr .in{flex-wrap:wrap-reverse}#gu.sq #frs{right:calc(7px + var(--r));top:calc(50px + var(--t))}#gu.sq #frs .ad i{width:38px;height:38px}#gu.sq #frs button{padding:0 5px}
.lbn{position:absolute;left:0;top:0;z-index:1;display:none;pointer-events:none;color:#fff;font:800 min(12px,1.7vw)/1 Inter,system-ui,sans-serif;letter-spacing:.07em;text-align:center;text-shadow:0 1px 4px #000,0 0 2px #000;white-space:nowrap}.lbn span{display:block;transform:translate(-50%,-100%)}.lbn i{display:block;width:34px;height:3px;margin:5px auto 0;background:var(--c)}
#lbv{position:absolute;inset:0;z-index:2;pointer-events:none;background:#0b0c0e;opacity:0;transition:opacity .2s}#lbv.on{opacity:1}`; document.head.appendChild(css);

  // ---- the people
  const all = new X.Group(), put = (o, p) => { o.position.set(p[0], Y, p[1]); o.rotation.y = p[2]; }, far = new Map(), was = new Map(), V = new X.Vector3(); all.userData.garage = true;
  let me = null, squad = false, seats = new Map(), veil = 0, asked = false;
  const free = (o) => { all.remove(o); o.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); };
  const tag = (name, hue) => { const e = document.createElement('div'); e.className = 'lbn'; e.innerHTML = '<span><b></b><i></i></span>'; e.querySelector('b').textContent = name; e.style.setProperty('--c', hue); stageEl.appendChild(e); return e; };
  /** Yourself as you are dressed now: the driver in use in a suit, or the whole outfit from the Market. False while its model is on the way. */
  function dress() {
    const S1 = window.SUITS, id = D.me.sel, worn = S1 ? S1.D.of(S1.st.on) : null, q = worn && S1.has(worn.id) ? worn : null, o = q && q.kind === 'outfit' && window.ARMOUR && ARMOUR.has(q.id) ? q.id : '', real = !!(window.PEOPLE && PEOPLE.on), key = [id, q ? q.id : '', real].join();
    if (me && me.key === key) return; if (o && !ARMOUR.ready(o)) { if (asked !== o) { asked = o; ARMOUR.get(o); } if (me) return; }
    let g = null; if (o && ARMOUR.ready(o)) try { g = ARMOUR.make(o, id, null, true); } catch (e) { console.warn('lobby', e); }
    if (!g) { if (me && me.id === id + real && me.plain) g = me.g; else g = HERO.make(id); g.userData.dress(o ? null : q); }
    if (me && me.g !== g) free(me.g); const t = me ? me.tag : tag('', '#e8edf0'); me = { key: o && !ARMOUR.ready(o) ? '' : key, id: id + real, plain: !o || !ARMOUR.ready(o), g, tag: t }; put(g, squad ? ME : ALONE); all.add(g);
  }
  const shade = (() => { let t; return () => { if (t) return t; const e = document.createElement('canvas'); e.width = 64; e.height = 128; const g = e.getContext('2d'); g.filter = 'blur(7px)'; g.fillStyle = '#000'; g.fillRect(13, 14, 38, 100); return t = new X.CanvasTexture(e); }; })();
  /** A friend, and their car behind the row: in its skin for whoever has that skin too, in plain paint for everybody else. */
  function come(c, n) {
    const o = was.get(c.id); if (o) { o.n = n; put(o.m, ROW[n]); put(o.g, CARS[n]); all.add(o.m, o.g); far.set(c.id, o); return; }      // been here before
    const m = HERO.make(c.drv); m.userData.dress(null); put(m, ROW[n]); all.add(m); try { if (window.smooth && smooth.person) smooth.person(m, .011)(true); } catch (e) { console.warn('lobby', e); }      // four whole people are too much for a phone; nobody can tell from here
    const [b] = GRANDPRIX.body([c.name, c.car, c.hex]), g = b.g; LOOKS.dress(b, c.car, MT.look(c)); put(g, CARS[n]); g.traverse((o) => { o.castShadow = false; });
    const p = new X.Mesh(new X.PlaneGeometry(2.9, 6.3).rotateX(-PI / 2), new X.MeshBasicMaterial({ map: shade(), transparent: true, opacity: .8, depthWrite: false })); p.position.y = .012; p.name = 'shade'; p.renderOrder = 1; g.add(p); all.add(g);
    far.set(c.id, { c, n, m, g, b, skin: MT.has(c), tag: tag(c.name, c.hue) });
  }
  function leave(id) { const f = far.get(id); far.delete(id); was.set(id, f); all.remove(f.m, f.g); f.tag.style.display = 'none'; }
  /** Who should be there and where. A place is kept until its friend goes. */
  function plan() {
    const H = MT ? MT.here() : []; for (const id of [...seats.keys()]) if (!H.some((c) => c.id === id)) seats.delete(id);
    for (const c of H) if (!seats.has(c.id)) { const taken = [...seats.values()], L = taken.length ? LIKES[c.id] : LIKES[c.id].filter((n) => n < 2); seats.set(c.id, L.find((n) => !taken.includes(n))); } return H;
  }
  /** One step towards what the lobby should show; true while there is more to do. */
  function step(H) {
    for (const [id, f] of far) if (seats.get(id) !== f.n) { leave(id); return true; }
    for (const c of H) if (!far.has(c.id)) { try { come(c, seats.get(c.id)); } catch (e) { console.warn('mate', e); MT.send(c.id); } return true; }
    if (squad !== !!H.length) { squad = GA.squad = !!H.length; if (me) put(me.g, squad ? ME : ALONE); if (lscr === 'home' && garage) gDraw(); return true; } return false;
  }
  const cover = document.createElement('div'); cover.id = 'lbv'; stageEl.appendChild(cover); const shut = (on) => { cover.className = on ? 'on' : ''; };
  const same = (H) => H.length === far.size && squad === !!H.length && H.every((c) => far.has(c.id) && far.get(c.id).n === seats.get(c.id));

  const gc = garageCam; garageCam = function (dt) {
    const home = lscr === 'home', H = plan(); if (squad) { const xs = [ME[0], ...[...seats.values()].map((n) => ROW[n][0])]; GA.SHOT.Squad.t[0] = (Math.min(...xs) + Math.max(...xs)) / 2; }
    gc.apply(this, arguments); cam.updateMatrixWorld();      // the mirror in the floor left it upside down
    if (all.parent !== GA.room) GA.room.add(all); all.visible = home; try { dress(); } catch (e) { console.warn('lobby', e); }
    // The change happens in the dark: the picture goes down, everybody takes their place, one a frame, and it comes up again.
    if (same(H)) { if (veil) { veil = 0; shut(false); } } else if (!home || document.getElementById('ld')) step(H); else { if (!veil) { shut(true); veil = performance.now(); } if (performance.now() - veil > 230) step(H); }
    if (!home) return; const d = Math.min(dt, .05); if (me) me.g.userData.tick(d, 0); for (const f of far.values()) { f.m.userData.tick(d); const s = MT.has(f.c); if (f.skin !== s) { f.skin = s; LOOKS.dress(f.b, f.c.car, MT.look(f.c)); } }
    if (me) { const b = me.tag.querySelector('b'), n = load('apex-name') || D.cur.name.toUpperCase(); if (b.textContent !== n) b.textContent = n; over(me.g, me.tag); } for (const f of far.values()) over(f.m, f.tag);
    const P = GA.cars; if (P && P[0]) P[0].visible = ![...seats.values()].includes(2);      // the third friend's car takes the place of one that only stands there
  };
  /** The name over somebody's head, only in the row. */
  function over(g, e) { V.set(0, (g.userData.y || 1.8) + .13, 0).applyMatrix4(g.matrixWorld).project(cam); const on = squad && V.z < 1 && Math.abs(V.x) < .98 && Math.abs(V.y) < .97; e.style.display = on ? 'block' : 'none'; if (on) e.style.transform = `translate(${((V.x + 1) / 2 * R.domElement.clientWidth).toFixed(1)}px,${((1 - V.y) / 2 * R.domElement.clientHeight).toFixed(1)}px)`; }
  setInterval(() => { if (garage && lscr === 'home') return; if (me) me.tag.style.display = 'none'; for (const f of far.values()) f.tag.style.display = 'none'; if (veil && !garage) { veil = 0; shut(false); } }, 200);

  // ---- the slim buttons
  const svg = (d) => `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
  const ICON = [
    ['Daily reward', '<path d="M3 10h18v11H3zM2 6h20v4H2zM12 6v15M12 6c-2-4-7-4-6-1 .5 1 3 1 6 1zm0 0c2-4 7-4 6-1-.5 1-3 1-6 1z"/>', () => LOGIN.open(), () => true, () => !!(window.LOGIN && LOGIN.wait())],
    ['Challenges', '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>', () => CHALLENGES.open('chal'), () => false, () => !!window.CHALLENGES],
    ['Today’s missions', '<path d="M5 3h14v18H5zM9 8h6M9 12h6M9 16h3"/>', () => CHALLENGES.open('today'), () => MISSIONS.done < 3, () => !!(window.CHALLENGES && window.MISSIONS)],
    ['Daily spin', 0, () => OFFERS.spinPage(), () => OFFERS.free(), () => !!window.OFFERS],
  ];
  const g0 = gDraw; gDraw = function () {
    const r = g0.apply(this, arguments), home = lscr === 'home' && garage; GU.classList.toggle('sq', home && squad && !MODES.fresh()); if (!home || MODES.fresh()) return r;
    const B = document.createElement('div'), L = document.createElement('div'); B.id = 'lbr'; L.className = 'in';
    for (const [n, d, go, dot, has] of ICON) { if (!has()) continue; const b = document.createElement('button'), hot = dot(); b.className = 'lbt'; b.title = n; b.setAttribute('aria-label', n + (hot ? ', something is waiting' : '')); b.innerHTML = `<span>${d ? svg(d) : `<img src="${PICS.spin[0]}" alt="" width="25" height="25" style="display:block">`}</span>${hot ? '<u></u>' : ''}`; b.onclick = go; L.appendChild(b); }
    B.append(L, PLATES.badges()); GU.appendChild(B); return r;
  };
  window.LOBBY = { get squad() { return squad; }, get me() { return me && me.g; }, get crew() { return [...far.values()]; } };
})();
