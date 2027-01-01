// The small launcher at the back of the car in Riftfall, on the right behind the wheel arch,, and the grenades and smoke grenades that come out of it (or are thrown by hand on foot).
// The match (riftsim.js, `lob`) decides where one comes down and whom it hurts; here are the launcher, the one button for all three (which of them it has is chosen in the trunk box), the flight, the blast and the
// ring on the ground that shows where it will land while the button is held. Exposes window.LAUNCHER.
(() => {
  if (!window.GUN || !GUN.build || !window.RIFTSIM || !window.RIFTHUD) return;
  const X = THREE, B = GUN.build, PI = Math.PI, L = RIFTSIM.LOOT, LOB = L.LOB, H = RIFTHUD, KIND = { nade: 'Grenade', fog: 'Smoke grenade', dome: 'Portable shield' }, TILT = -.42, UPON = .235;
  const css = document.createElement('style'); css.textContent = `
#rfh .nd{display:none;width:58px;height:58px;right:calc(222px + var(--r));bottom:calc(166px + var(--b))}#rfh .nd.got{display:block}#rfh .nd em{position:absolute;z-index:2;right:5px;bottom:4px;min-width:15px;border-radius:8px;background:#fff;color:#121314;font:900 11px/15px Inter,system-ui,sans-serif}#rfh .nd span{position:static}
#rfh.foot:not(.keys) .nd{right:calc(264px + var(--r));bottom:calc(62px + var(--b))}#rfh.keys .nd,#rfh.foot.keys .nd{right:calc(164px + var(--r));bottom:calc(14px + var(--b))}#rfh.ride .nd,#rfh.see .nd,#rfh.out .nd,#rfh.card .nd{display:none!important}`; document.head.appendChild(css);
  const SIGN = { nade: '<path d="M19 4h12v5h7l4 7-3 2-4-5h-3v3a14 14 0 1 1-14 0V9h-3V5ZM25 21a9 9 0 0 0-9 9h4a5 5 0 0 1 5-5Z" fill-rule="evenodd"/>', fog: '<path d="M12 40a9 9 0 0 1-1-17.900A11 11 0 0 1 31 16a9.500 9.500 0 0 1 9.500 9A7.600 7.600 0 0 1 39 40ZM20 4h8v5h-8Z"/>', dome: '<path d="M24 3 42 9.500V23c0 11-7.500 18-18 22C13.500 41 6 34 6 23V9.500ZM24 8.300 11 13v10c0 8 5 13.200 13 16.600Z" fill-rule="evenodd"/>' }, sign = (k, n) => `<svg width="${n}" height="${n}" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true" style="display:block;margin:0 auto">${SIGN[k]}</svg>`;
  const but = document.createElement('button'); but.className = 'bt nd'; but.innerHTML = '<i></i><span></span>'; H.el.appendChild(but);
  // What the button throws: the player's own choice, and the next best thing once that has run out.
  const KINDS = ['nade', 'fog', 'dome']; let pick = 'nade'; try { const k = localStorage.getItem('apex-throw'); if (KINDS.includes(k)) pick = k; } catch (e) {}
  const has = (c, k) => c.bag[k] > 0 && !(k === 'dome' && c.foot > 0), ready = (c) => has(c, pick) ? pick : KINDS.find((k) => has(c, k)) || null;
  function choose(k) { if (!KINDS.includes(k)) return; pick = k; try { localStorage.setItem('apex-throw', k); } catch (e) {} hud(); }
  let G = null, unit = null, mat = null, fly = [], held = null, mark = null, shells = null, was = {}, trail = 0;

  /** Six short tubes in a cast block on a turning foot: it stands on the tail of the car, looks ahead over the roof and up. */
  function model() {
    const out = [], add = (...e) => out.push(...e), R = .041, W = .1;
    add([B.turn([[-.06, 0], [-.06, .135], [.012, .135], [.02, .125], [.02, 0]], 0, 0, 0, 22).rotateX(-PI / 2), 'gun'], [B.turn([[.02, 0], [.02, .092], [.045, .092], [.05, .084], [.05, 0]], 0, 0, 0, 22).rotateX(-PI / 2), 'steel'], [B.box(.12, .07, .12, 0, .075, 0, 0, .012), 'dark']); for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2 + .3; add(...B.bolt(Math.sin(a) * .112, .018, Math.cos(a) * .112, 'y', .011)); }
    for (const s of [-1, 1]) add([B.box(.022, .2, .11, s * .125, .175, 0, 0, .008), 'gun'], [B.box(.13, .03, .1, s * .07, .085, 0, 0, .006), 'gun'], ...B.bolt(s * .137, UPON, 0, 'x', .02));
    const T = [], put = (...e) => T.push(...e); for (const row of [0, 1]) for (const i of [0, 1, 2]) { const x = (row - .5) * W, y = (i - 1) * W; put([B.turn([[-.13, 0], [-.13, R * .8], [-.12, R + .008], [-.09, R + .012], [-.02, R + .012], [-.02, R + .003], [.13, R + .003], [.135, R + .009], [.158, R + .009], [.162, R + .003], [.162, R - .005], [.02, R - .007], [.02, 0]], x, y, 0, 20), i === 1 ? 'gun' : 'white'], [B.turn([[-.142, 0], [-.142, .014], [-.128, .018]], x, y, 0, 10), 'brass']); }
    put([B.box(W * 2 + .02, .032, .06, 0, W / 2, -.02, 0, .006), 'gun'], [B.box(W * 2 + .02, .032, .06, 0, -W / 2, -.02, 0, .006), 'gun'], [B.box(.03, W * 3 + .02, .1, 0, 0, -.02, 0, .008), 'gun'], [B.box(W * 2 + .03, .02, .13, 0, W * 1.5 + .012, -.02, 0, .006), 'dark'], [B.box(W * 2 + .03, .02, .13, 0, -W * 1.5 - .012, -.02, 0, .006), 'dark'], ...B.hose([[-.05, -.1, -.14], [-.06, -.16, -.2], [-.03, -.22, -.12], [0, -.2, -.04]], .009), ...B.hose([[.05, .1, -.14], [.05, .06, -.25], [.05, -.14, -.22], [.03, -.2, -.05]], .009));
    const head = B.fuse(T).rotateX(TILT).translate(0, UPON, 0); return { foot: B.fuse(out), head };
  }
  /** One round: nade olive with a brass foot, fog grey. Along z, the nose ahead. */
  const round = (k) => B.fuse([[B.turn([[-.07, 0], [-.07, .032], [-.06, .036], [-.045, .036], [-.045, .033], [-.01, .033]], 0, 0, 0, 16), 'brass'], [B.turn([[-.01, .036], [.03, .036], [.05, .033], [.075, .022], [.088, .008], [.09, 0]], 0, 0, 0, 16), k === 'nade' ? 'white' : 'steel'], [B.turn([[.012, .0365], [.012, .0385], [.02, .0385], [.02, .0365]], 0, 0, 0, 16), k === 'nade' ? 'red' : 'pale']]);
  /** Where it stands: on the right of the tail, on the flattest piece of bodywork there is, clear of the wing and of the rear window. Car space: x to the left, z ahead. */
  const spots = {};
  function spot(id) {
    if (spots[id]) return spots[id]; let best = [-.6, .95, -1.5, 0], bs = 1e9;
    try {
      const P = GEARKIT.probe(id), N = .12; for (let x = -.52; x >= -.8; x -= .04) for (let z = -1.05; z >= -1.95; z -= .05) {
        const q = [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N], [N, N], [-N, -N], [N, -N], [-N, N]].map(([a, b]) => P.top(x + a, z + b)); if (q.some((k) => !k || !(k.y > .5))) continue; const ys = q.map((k) => k.y), m = Math.max(...ys), rough = m - Math.min(...ys), tilt = (ys[4] - ys[3]) / (2 * N);
        const ahead = Math.max(0, ...[.3, .5, .7, .9, 1.2].map((d) => { const k = P.top(x, z + d); return k ? k.y - (m + UPON - .1 + d * Math.tan(-TILT)) : 0; })), score = rough * 5 + ahead * 6 + Math.abs(x + .72) * .9 + Math.abs(z + 1.5) * .5; if (score < bs) { bs = score; best = [x, m - .012, z, clamp(Math.atan(tilt), -.12, .12)]; }
      }
    } catch (e) {} return spots[id] = best;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function fit(root, id) {
    off(); if (!mat) mat = B.metal(); if (!shells) shells = { nade: round('nade'), fog: round('fog') }; const m = unit0 || (unit0 = model()), g = new X.Group(); g.name = 'launcher'; g.userData.keep = true; const [x, y, z, tip] = spot(id); g.position.set(x, y, z); g.rotation.set(tip, 0, 0);
    const foot = new X.Mesh(m.foot, mat), head = new X.Mesh(m.head, mat); foot.castShadow = head.castShadow = true; g.add(foot, head); const cap = Array.from({ length: 6 }, (_, i) => { const o = new X.Mesh(shells.nade, mat), p = new X.Vector3((i % 2 - .5) * .1, (1 - (i >> 1)) * .1, .07).applyEuler(new X.Euler(TILT, 0, 0)); o.position.set(p.x, p.y + UPON, p.z); o.rotation.set(TILT, 0, 0); o.scale.setScalar(.98); o.visible = false; g.add(o); return o; }); root.add(g); unit = { g, head, cap, kick: 0, root };
  }
  /** The model, its steel and the place it stands on this car, one after the other, while the match is being found. */
  function* warm(id) { if (!mat) mat = B.metal(); yield; if (!shells) shells = { nade: round('nade'), fog: round('fog') }; yield; if (!unit0) unit0 = model(); yield; spot(id); }
  let unit0 = null; const off = () => { if (unit) unit.root.remove(unit.g); unit = null; };

  // ---- where it goes: at whoever the gun has, otherwise ahead, the further the longer the button is held
  function aim() {
    const c = G.me, o = G.lock, foot = c.foot > 0, far = foot ? LOB.hand : LOB.far; if (o && o.state !== 'out') { const d = Math.hypot(o.x - c.x, o.z - c.z), T = .45 + d / 44; if (d < far) return [o.x + Math.sin(o.h) * (o.v || 0) * T * .9, o.z + Math.cos(o.h) * (o.v || 0) * T * .9]; }
    const a = foot && G.fw ? G.fw.yaw : c.h, d = Math.min(far, 28 + Math.max(0, held ? held.t - .25 : 0) * 38); return [c.x + Math.sin(a) * d, c.z + Math.cos(a) * d];
  }
  const can = (k) => G && G.me.state === 'live' && !G.over && G.view === G.me && G.me.bag[k] > 0;
  function down(k) { if (!can(k)) return; held = { k, t: 0 }; }
  function up(k) { if (!held || held.k !== k) return; const [x, z] = aim(); held = null; if (mark) mark.visible = false; if (can(k) && !G.sim.lob(G.id, k, x, z)) GUN.own('empty', .4); }
  /** The portable shield goes up at a tap. A second tap right after the first does not cost a second one. */
  let domeT = 0; function wall() { const now = performance.now(); if (!can('dome') || now - domeT < 1500) return; if (G.sim.use(G.id, 'dome')) domeT = now; else GUN.own('empty', .4); }
  but.addEventListener('pointerdown', (e) => { e.preventDefault(); const k = G && ready(G.me); if (!k) return; if (k === 'dome') return wall(); try { but.setPointerCapture(e.pointerId); } catch (q) {} down(k); }); but.addEventListener('pointerup', (e) => { e.preventDefault(); if (held) up(held.k); }); but.addEventListener('pointercancel', () => { held = null; if (mark) mark.visible = false; });
  const KEY = { h: 'nade', j: 'fog' }, typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName); addEventListener('keydown', (e) => { const k = KEY[e.key.toLowerCase()]; if (G && k && !e.repeat && !typing(e)) down(k); else if (G && e.key.toLowerCase() === 'k' && !e.repeat && !typing(e)) wall(); }); addEventListener('keyup', (e) => { const k = KEY[e.key.toLowerCase()]; if (G && k) up(k); }); addEventListener('blur', () => { held = null; if (mark) mark.visible = false; });

  const at = (e, t, p) => p.set(e.a[0] + (e.b[0] - e.a[0]) * t, e.a[1] + (e.b[1] - e.a[1]) * t + 4 * e.H * t * (1 - t), e.a[2] + (e.b[2] - e.a[2]) * t), P = new X.Vector3(), Q = new X.Vector3(), far = (x, z) => Math.hypot(G.view.x - x, G.view.z - z);
  /** One left the tube. */
  function shot(e) {
    if (!G || far(e.a[0], e.a[2]) > 260) return; if (!mat) mat = B.metal(); if (!shells) shells = { nade: round('nade'), fog: round('fog') }; const m = new X.Mesh(shells[e.k] || shells.nade, mat); m.scale.setScalar(1.7); G.root.add(m); fly.push({ e, m, t: 0 }); const [x, y, z] = e.a, s = Math.hypot(e.b[0] - x, e.b[2] - z) || 1, dx = (e.b[0] - x) / s, dz = (e.b[2] - z) / s, q = Math.min(1, 10 / Math.max(10, far(x, z)));
    const c = G.sim.by.get(e.id); if (c && c.foot > 0) { GUN.own('swish', .6 * q, .7); return; } for (let i = 0; i < 6; i++) G.sys.puff('smoke', x + dx * .3, y + .25, z + dz * .3, dx * (3 + i) + Math.random() - .5, 1.6 + Math.random(), dz * (3 + i) + Math.random() - .5, .18, 1.1, .6 + Math.random() * .3); G.sys.puff('blast', x + dx * .3, y + .2, z + dz * .3, 0, 0, 0, .5, 1.1, .06); GUN.own('thud', .9 * q, 1.5); GUN.own('cannon', .35 * q, 1.7); if (e.id === G.id && unit) unit.kick = 1;
  }
  /** One burst. shake: how much the picture shakes, for whoever draws it. */
  function burst(e) {
    if (!G) return 0; for (let i = fly.length - 1; i >= 0; i--) if (fly[i].e.id === e.id && fly[i].e.k === e.k) { G.root.remove(fly[i].m); fly.splice(i, 1); break; } const d = far(e.x, e.z), q = Math.min(1, 16 / Math.max(16, d)); if (d > 300) return 0; const f = RIFTWORLD.floor(G.sim.w, e.x, e.z, e.y + .5).y;
    if (e.k === 'fog') { GUN.own('thud', .5 * q, 1.2); GUN.own('swish', .6 * q, .5); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; G.sys.puff('smoke', e.x, f + .5, e.z, Math.sin(a) * 8, .8, Math.cos(a) * 8, .7, 4, .9); } return 0; }
    G.sys.burst(e.x, Math.max(f + .7, e.y), e.z, 1.7); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, v = 5 + Math.random() * 5; G.sys.puff(i % 2 ? 'stone' : 'dust', e.x + Math.sin(a) * .6, f + .4, e.z + Math.cos(a) * .6, Math.sin(a) * v, 3.5 + Math.random() * 6, Math.cos(a) * v, i % 2 ? .5 : 1, i % 2 ? 2.4 : 4, .8 + Math.random() * .5); } for (let i = 0; i < 6; i++) G.sys.puff('smoke', e.x, f + 1 + Math.random(), e.z, Math.random() * 3 - 1.5, 2 + Math.random() * 2, Math.random() * 3 - 1.5, 1.2, 4.4, 1.6 + Math.random()); for (let i = 0; i < 9; i++) G.sys.spark(e.x + Math.random() * 3 - 1.5, f + .3 + Math.random() * 1.6, e.z + Math.random() * 3 - 1.5, 1.6);
    if (e.y - f < 2.5 && f > .02) G.imp.scorch(e.x, f, e.z, 3.4); G.imp.lit(e.x, f, e.z, 24); GUN.own('blast', .9 * q, 1.15); if (d < 60) GUN.own('hall', .3 * q, .8); return d < 26 ? .34 * (1 - d / 26) : 0;
  }
  function tick(dt) {
    if (!G) return; for (const q of fly.slice()) { q.t += dt; const t = Math.min(q.e.e, q.t / q.e.T); at(q.e, t, P); q.m.position.copy(P); at(q.e, t + .02, Q); q.m.lookAt(Q); q.m.rotateZ(q.t * 14); if ((trail += dt) > .03) { trail = 0; if (far(P.x, P.z) < 130) G.sys.puff('smoke', P.x, P.y, P.z, 0, .3, 0, .1, .5, .5); } if (q.t > q.e.T * q.e.e + 1) { G.root.remove(q.m); fly.splice(fly.indexOf(q), 1); } }
    if (unit) { unit.kick = Math.max(0, unit.kick - dt * 5); unit.head.position.set(0, -.03 * unit.kick, -.06 * unit.kick); const n = G.me.bag.nade, f = G.me.bag.fog; if (was.n !== n || was.f !== f) { was = { n, f }; unit.cap.forEach((o, i) => { o.visible = i < Math.min(6, n + f); o.geometry = i < n ? shells.nade : shells.fog; }); } }
    if (held) {
      held.t += dt; if (!can(held.k)) { held = null; if (mark) mark.visible = false; return; } if (held.t < .16) return; if (!mark) { mark = new X.Group(); const m = new X.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85, depthTest: false, depthWrite: false, toneMapped: false, side: X.DoubleSide, fog: false }); mark.add(new X.Mesh(new X.RingGeometry(.93, 1, 48).rotateX(-PI / 2), m), new X.Mesh(new X.RingGeometry(0, .05, 20).rotateX(-PI / 2), m)); mark.renderOrder = 9; mark.children.forEach((o) => { o.renderOrder = 9; }); }
      if (mark.parent !== G.root) G.root.add(mark); const [x, z] = aim(); mark.position.set(x, RIFTWORLD.floor(G.sim.w, x, z, G.me.y + 6).y + .12, z); mark.scale.setScalar(held.k === 'fog' ? LOB.wide : LOB.r * .7); mark.children[0].material.color.setHex(held.k === 'fog' ? 0xffffff : 0xff5a3a); mark.visible = true;
    }
  }
  /** Ten times a second: the button is only there while there is something to throw. */
  function hud() {
    if (!G) return; const c = G.me, k = held ? held.k : ready(c), wait = Math.max(0, Math.min(1, (G.sim.t - c.lobT) / LOB.wait)); but.classList.toggle('got', !!k && c.state === 'live'); if (!k) return;
    const t = `${sign(k, 32)}<em>${c.bag[k]}</em>${H.el.classList.contains('keys') ? `<kbd>${k === 'nade' ? 'H' : k === 'fog' ? 'J' : 'K'}</kbd>` : ''}`; if (but.__t !== t) { but.__t = t; but.lastChild.innerHTML = t; but.setAttribute('aria-label', KIND[k]); } but.firstChild.style.height = wait < 1 && k !== 'dome' ? Math.round(wait * 100) + '%' : 0;
  }
  window.LAUNCHER = { warm, KINDS, choose, ready, get pick() { return pick; }, sign, fit, off, start(g) { G = g; fly = []; was = {}; held = null; }, end() { off(); for (const q of fly) if (q.m.parent) q.m.parent.remove(q.m); fly = []; G = null; held = null; if (mark && mark.parent) mark.parent.remove(mark); but.classList.remove('got'); }, shot, burst, tick, hud, spot, get unit() { return unit; }, get flying() { return fly.length; } };
})();
