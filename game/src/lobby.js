// The lobby: your driver stands beside the car in the garage, and when friends come in it becomes the
// squad: everybody in a row in front of your car, their names over them, their own cars parked behind.
// Nothing turns by itself. Exposes window.LOBBY {squad, me, crew}.
(() => {
  if (typeof THREE === 'undefined' || !window.HERO || !window.GARAGE || !window.MODES || typeof garageCam !== 'function' || typeof gDraw !== 'function') return;
  const X = THREE, PI = Math.PI, Y = 200, D = DRIVERS, MT = window.MATES, GA = window.GARAGE, stageEl = document.getElementById('stage');
  // Places on the floor: x, z and which way they look. The first friend stands at your side, the others further out.
  const ALONE = [1.75, 1.9, .42], ME = [-.42, 3.0, .05], ROW = [[.7, 2.75, -.1], [-1.55, 2.5, .18], [1.85, 2.35, -.22]], LIKES = { 'mate-daniel': [1, 0, 2], 'mate-sarah': [0, 1, 2], 'mate-michael': [2, 0, 1] };
  const CARS = [[3.9, -4.0, -.55], [-4.0, -4.0, .55], [-7.6, -6.6, .75]];

  const css = document.createElement('style'); css.textContent = `
.lbn{position:absolute;left:0;top:0;z-index:1;display:none;pointer-events:none;color:#fff;font:800 min(12px,1.7vw)/1 Inter,system-ui,sans-serif;letter-spacing:.07em;text-align:center;text-shadow:0 1px 4px #000,0 0 2px #000;white-space:nowrap}.lbn span{display:block;padding:3px 9px 0;background:radial-gradient(closest-side,#0009,#0000);transform:translate(-50%,-100%)}.lbn i{display:block;width:34px;height:3px;margin:5px auto 0;background:var(--c)}
#lbv{position:absolute;inset:0;z-index:2;pointer-events:none;background:#0b0c0e;opacity:0;transition:opacity .2s}#lbv.on{opacity:1}`; document.head.appendChild(css);

  // ---- the people
  const all = new X.Group(), put = (o, p) => { o.position.set(p[0], Y, p[1]); o.rotation.y = p[2]; }, far = new Map(), was = new Map(), V = new X.Vector3(); all.userData.garage = true;
  let me = null, squad = false, seats = new Map(), veil = 0, asked = false;
  const free = (o) => { all.remove(o); o.traverse((m) => { if (m.isMesh) m.geometry.dispose(); if (m.isSkinnedMesh) m.skeleton.dispose(); }); };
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
  /** Real friends who wait for the match first, then the three from the list. */
  const bad = new Set(), here = () => [...(window.RIFTFALL ? RIFTFALL.friends() : []), ...(MT ? MT.here() : [])].filter((c) => !bad.has(c.id)).slice(0, 3);
  /** Who should be there and where. A place is kept until its friend goes. */
  function plan() {
    const H = here(); for (const id of [...seats.keys()]) if (!H.some((c) => c.id === id)) seats.delete(id);
    for (const c of H) if (!seats.has(c.id)) { const taken = [...seats.values()], W = LIKES[c.id] || [0, 1, 2], L = taken.length ? W : W.filter((n) => n < 2); seats.set(c.id, L.find((n) => !taken.includes(n))); } return H;
  }
  /** One step towards what the lobby should show; true while there is more to do. */
  function step(H) {
    for (const [id, f] of far) if (seats.get(id) !== f.n) { leave(id); return true; }
    for (const c of H) if (!far.has(c.id)) { try { come(c, seats.get(c.id)); } catch (e) { console.warn('mate', e); bad.add(c.id); MT.send(c.id); } return true; }
    if (squad !== !!H.length) { squad = GA.squad = !!H.length; if (me) put(me.g, squad ? ME : ALONE); return true; } return false;
  }
  const cover = document.createElement('div'); cover.id = 'lbv'; stageEl.appendChild(cover); const shut = (on) => { cover.className = on ? 'on' : ''; };
  const same = (H) => H.length === far.size && squad === !!H.length && H.every((c) => far.has(c.id) && far.get(c.id).n === seats.get(c.id));

  const gc = garageCam; garageCam = function (dt) {
    const home = lscr === 'home', H = plan(); if (squad) { const xs = [ME[0], ...[...seats.values()].map((n) => ROW[n][0])]; GA.SHOT.Squad.t[0] = (Math.min(...xs) + Math.max(...xs)) / 2 - (innerWidth < 760 ? .5 : .22); }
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

  window.LOBBY = { get squad() { return squad; }, get me() { return me && me.g; }, get crew() { return [...far.values()]; } };
})();
