// Shows the guide of the first Riftfall matches (shared/riftguide.js): a small card under the map, a glow round the button it talks about, and a
// yellow mark with the distance on what it means in the world. Exposes window.RIFTCOACH.
(() => {
  if (!window.RIFTGUIDE || !window.RIFTHUD || !window.RIFTSIM) return;
  const H = window.RIFTHUD, SM = window.RIFTSIM, WD = window.RIFTWORLD, KEY = 'apex-rift-guide', hud = H.el, V = new THREE.Vector3(), hyp = Math.hypot;
  const css = document.createElement('style'); css.textContent = `
#rfh .cg{position:absolute;left:calc(14px + var(--l));top:calc(168px + var(--t));width:206px;box-sizing:border-box;display:none;padding:6px 10px 7px;background:rgba(var(--cr),var(--ca));color:var(--ct);border:1px solid var(--cl);border-left:3px solid var(--ac);border-radius:2px;font:600 11px/1.3 Inter,system-ui,sans-serif}#rfh .cg.on{display:block}#rfh.sqd .cg{left:calc(172px + var(--l))}
#rfh .cg b{display:block;padding-right:22px;font-size:14px;line-height:1.2;font-weight:900;font-style:italic}#rfh .cg.nice{border-left-color:#4dff88}#rfh .cg button{position:absolute;right:-6px;top:-7px;width:40px;height:40px;margin:0;padding:0;border:0;background:none;color:inherit;font:700 15px/40px Inter,system-ui,sans-serif;opacity:.7;pointer-events:auto}#rfh .cg button::after{content:'✕'}#rfh .cg.nice button,#rfh .cg.arrE button{display:none}
#rfh [data-gd]{outline:3px solid #ffd23a!important;outline-offset:3px;animation:gd 1s ease-in-out infinite}@keyframes gd{50%{outline-offset:8px;outline-color:#ffd23a70}}
#rfh .ca{position:absolute;left:0;top:0;display:none;color:#ffd23a;font:800 11px/1 Inter,system-ui,sans-serif;text-shadow:0 1px 3px #000;white-space:nowrap}#rfh .ca.on{display:block}#rfh .ca>div{transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:3px}#rfh .ca svg{display:block;filter:drop-shadow(0 1px 2px #000a)}
#rfh.card .cg,#rfh.card .ca,#rfh.out .cg,#rfh.out .ca,#rfh.see .cg,#rfh.see .ca{display:none!important}
@media (max-width:640px) and (min-aspect-ratio:1/1){#rfh .cg,#rfh.sqd .cg{left:calc(12px + var(--l));top:calc(162px + var(--t));width:186px;padding:4px 8px 5px;font-size:10px}#rfh.foot:not(.keys) .cg,#rfh.sqd.foot:not(.keys) .cg{left:calc(206px + var(--l));top:calc(108px + var(--t));width:172px}#rfh .cg b{font-size:12.5px}}
@media (prefers-reduced-motion:reduce){#rfh [data-gd]{animation:none}}`; document.head.appendChild(css);
  const add = (c, h) => { const e = document.createElement('div'); e.className = c; e.innerHTML = h; hud.appendChild(e); return e; };
  const box = add('cg', '<b></b><span></span><button aria-label="Turn tips off"></button>'), mark = add('ca', '<div><span></span><svg width="22" height="16" viewBox="0 0 22 16"><path d="M1 1h20L11 15z" fill="#ffd23a" stroke="#121314" stroke-width="1.5"/></svg></div>'); box.setAttribute('role', 'status');
  const T = box.firstChild, S2 = T.nextSibling, far = mark.querySelector('span'), arrow = mark.querySelector('svg');
  const BUT = { drop: '.dp', kit: '.ki', fire: '.fi', skill: '.sk', door: '.gf', guns: '.w2' }, DESK = { door: 'C', drop: 'F', swap: 'Z', kit: 'R' };
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : null; } catch (e) { return null; } }, keep = () => { try { localStorage.setItem(KEY, JSON.stringify(P.known)); } catch (e) {} };
  const asked = () => { try { return localStorage.getItem('apex-tips') === '1'; } catch (e) { return false; } };      // players find out for themselves; the tips come only to somebody who switched them on
  let P = null, match = null, was = 0, sig = '', kept = 0, lit = null, tip = null, aim = null, crate = null, crates = 0, swapped = false, spare = null, up = null;
  const key = (k) => !hud.classList.contains('keys') ? '' : k === 'fire' || k === 'skill' ? window.CONTROLS && CONTROLS.label(k) || { fire: 'F', skill: 'E' }[k] : DESK[k] || '';
  const glow = (e) => { if (e === lit) return; if (lit) delete lit.dataset.gd; lit = e; if (e) e.dataset.gd = 1; };      // not a class: the get-in button's classes are written anew all the time
  function off() { tip = aim = null; glow(null); box.classList.remove('on'); mark.classList.remove('on'); sig = ''; }
  function begin(G) { match = G; off(); crates = 0; swapped = false; spare = null; crate = null; up = null; was = performance.now(); P = asked() ? RIFTGUIDE.create(read(), G.games) : null; kept = P ? P.known.length : 0; if (P && P.over) P = null; }
  /** The crate to send somebody to: the nearest one that stands on open ground inside the ring that is coming. It is kept until it is gone. */
  function nearest(G, me) {
    if (crate && !crate.open && hyp(crate.x - me.x, crate.z - me.z) < 500) return crate; const Z = G.sim.zone, w = G.sim.w; let bd = 1e9; crate = null;
    for (const b of G.sim.crates) { if (b.open || b.own || b.fall > 0) continue; const d = hyp(b.x - me.x, b.z - me.z); if (d >= bd || Z.i >= 0 && hyp(b.x - Z.nx, b.z - Z.nz) > Z.nr || Math.abs(b.y - w.height(b.x, b.z)) > 1.5) continue; bd = d; crate = b; } return crate;
  }
  function facts(G) {
    const S = G.sim, me = G.me, Z = S.zone, live = me.state === 'live', b = live ? nearest(G, me) : null, hk = me.husk; let foe = 1e9; for (const o of S.cars) if (o !== me && o.team !== me.team && o.state === 'live') foe = Math.min(foe, hyp(o.x - me.x, o.z - me.z));
    if (live && !(me.foot > 0)) { if (up && spare && me.weapon === spare && me.spare === up) swapped = true; up = me.weapon; spare = me.spare; }
    return { live, ride: me.state === 'truck', open: S.truck.open, go: !!G.go, foot: me.foot > 0 ? me.foot : 0, hp: me.hp / me.max, kits: me.kits, heal: me.kitT > 0, out: live && Z.i >= 0 && S.outside(me) ? Math.max(1, hyp(me.x - Z.x, me.z - Z.z) - Z.r) : 0, lock: !!G.lock, ammo: me.ammo > 0, fire: !!K.fire, ready: me.cd <= 0, foe, crates, box: b ? hyp(b.x - me.x, b.z - me.z) : 1e9, two: !!me.spare, swapped, slow: Math.abs(me.v) < 11 && !me.air, husk: hk ? hyp(hk.x - me.x, hk.z - me.z) : 1e9, reach: SM.ENTER, time: SM.FOOT };
  }
  /** Ten times a second. */
  function tick(G) {
    if (match !== G) begin(G); if (!P) return; const n = performance.now(), dt = Math.min(.5, (n - was) / 1000); was = n;
    if (G.over || G.hold || G.me.state === 'out' || G.me.state === 'down' || G.view !== G.me || H.mapOn || window.TRUNKBOX && TRUNKBOX.on || $('m').style.display === 'flex') { off(); return; }
    tip = P.tick(dt, facts(G), key); if (P.known.length !== kept) { kept = P.known.length; keep(); } if (!tip) { off(); if (P.over) P = null; return; }
    const s = `${tip.title}|${tip.text}|${tip.nice || ''}`; if (s !== sig) { sig = s; T.textContent = tip.title; S2.textContent = tip.text; box.className = 'cg on' + (tip.nice ? ' nice' : ''); if (tip.nice && window.GUN) GUN.own('tick', .4, .8); }
    glow(tip.glow ? hud.querySelector(BUT[tip.glow]) : null); aim = tip.aim === 'box' ? crate : tip.aim === 'husk' ? G.me.husk : tip.aim === 'zone' ? G.sim.zone : null;
  }
  /** Every picture: the mark stands over the thing, or at the side of the screen that is the short way round to it. */
  function frame(G) {
    if (!tip || !aim || match !== G) { mark.classList.remove('on'); return; } const W = hud.clientWidth, Hh = hud.clientHeight, me = G.me, zone = tip.aim === 'zone', d = hyp(aim.x - me.x, aim.z - me.z); if (!zone && d < 5) { mark.classList.remove('on'); return; }
    // to the ring: its nearest edge, not its middle
    const k = zone ? Math.min(1, Math.max(0, d - aim.r + 25) / (d || 1)) : 1, X = me.x + (aim.x - me.x) * k, Z = me.z + (aim.z - me.z) * k, Y = zone ? WD.floor(G.sim.w, X, Z, 400).y + 3 : aim.y + 2.6; V.set(X, Y, Z).applyMatrix4(cam.matrixWorldInverse); const side = V.x, front = V.z < -1; V.applyMatrix4(cam.projectionMatrix);
    const small = W <= 640, on = front && Math.abs(V.x) < .62 && Math.abs(V.y) < .8, px = on ? (V.x + 1) / 2 * W : W * (side < 0 ? small ? .4 : .38 : small ? .58 : .62), py = on ? Math.max(Hh * .2, (1 - V.y) / 2 * Hh) : Hh * (small ? .59 : .47); mark.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`; arrow.style.transform = on ? '' : `rotate(${side < 0 ? 90 : -90}deg)`;
    const m = Math.max(0, zone ? d - aim.r : d), t = m > 20 ? `${Math.round(m / 10) * 10} m` : `${Math.ceil(m)} m`; if (far.textContent !== t) far.textContent = t; mark.classList.add('on');
  }
  box.lastChild.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); if (P) { P.stop(); keep(); P = null; try { localStorage.removeItem('apex-tips'); } catch (q) {} } off(); });
  window.RIFTCOACH = { get on() { return asked(); }, stop() { try { localStorage.removeItem('apex-tips'); } catch (e) {} P = null; off(); }, tick, frame, end() { off(); match = null; }, crate() { crates++; }, again() { try { localStorage.setItem('apex-tips', '1'); localStorage.setItem(KEY, '[]'); } catch (e) {} match = null; }, get tip() { return tip; } };
})();
