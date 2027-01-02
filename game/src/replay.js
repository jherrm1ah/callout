// Replay: the last 15 seconds of the race, seen from trackside cameras. Places are noted 20 times a second while you
// drive; afterwards the cars are put back along those places and everything returns to where it was when you stop.
(() => {
  if (typeof polish === 'undefined' || !window.MODES) return;
  const X = THREE, HZ = 20, KEEP = 15, T = window.highway && highway.kit; let buf = [], due = 0, last = 0, on = null;
  const others = () => bots.map((b) => b.g).concat(MODES.on && MODES.on.extras ? MODES.on.extras() : []), battle = () => (window.arena && arena.on) || (window.privateMatch && privateMatch.state.active);
  const css = document.createElement('style'); css.textContent = `body.rep-on #rs{visibility:hidden}#rep{position:absolute;inset:0;z-index:40;display:none;pointer-events:none}body.rep-on #rep{display:block}#rep b{position:absolute;left:calc(16px + var(--l));top:calc(14px + var(--t));font-size:18px;font-weight:900;font-style:italic;letter-spacing:2px;text-shadow:0 1px 6px #000}#rep b::before{content:"";display:inline-block;width:11px;height:11px;border-radius:50%;background:#ff3b30;margin-right:8px}#rep button{position:absolute;right:calc(14px + var(--r));top:calc(10px + var(--t));pointer-events:auto;padding:9px 16px;border-radius:9px;background:#121314c8;border:1px solid #fff4;margin:0}#rep i{position:absolute;left:0;bottom:0;height:4px;width:100%;background:#fff;transform-origin:left}`; document.head.appendChild(css);
  const ui2 = document.createElement('div'); ui2.id = 'rep'; ui2.className = 'keep'; ui2.innerHTML = '<b>REPLAY</b><button>Close</button><i></i>'; $('stage').appendChild(ui2); ui2.querySelector('button').onclick = (e) => { e.stopPropagation(); stop(); };
  const line = ui2.querySelector('i');

  function note() {
    if (time < last || time === 0) { buf = []; due = 0; } last = time; if (time < due || count > 0) return; due = Math.max(due + 1 / HZ, time - .02);
    const o = others(), t = T && T.cars.length ? T.snap() : null; buf.push({ t: time, i: idx, pr: prog, p: car.position.clone(), q: car.quaternion.clone(), r: roll, k: pitch, s: steer, o: o.map((g) => [g, g.position.x, g.position.y, g.position.z, g.quaternion.clone(), g.visible]), c: t }); while (time - buf[0].t > KEEP) buf.shift();
  }

  // ------------------------------------------------------------------ cameras: kerbside, low; from above; beside the car
  const mix = (a, b, f) => a + (b - a) * f, at = new X.Vector3();
  function cut(f, t) {
    const kinds = MODES.on && MODES.on.shots || ['side', 'side', 'air', 'side', 'nose', 'side'], kerb = HW > 11 ? HW + .6 : 9.4; const kind = kinds[on.cuts++ % kinds.length]; on.kind = kind; on.until = t + (kind === 'side' ? 6 : 2.8);
    if (kind === 'side') { let k = on.n; while (k < buf.length - 1 && buf[k].t < t + 1.5 && buf[k].p.distanceTo(f.p) < 60) k++; const i = buf[k].i; on.mark = buf[k].t; const s = on.cuts % 2 ? 1 : -1; on.eye = new X.Vector3(P[i].x + D[i].z * s * kerb, P[i].y + (on.cuts % 3 ? 1.1 : 3), P[i].z - D[i].x * s * kerb); }
  }
  function play() {
    if (!REPLAY.ready || !done) return; if (inside) view(); const o = new Map(); for (const f of buf) for (const g of f.o) if (!o.has(g[0])) o.set(g[0], [g[0].position.clone(), g[0].quaternion.clone(), g[0].visible]);
    on = { t: buf[0].t, n: 0, cuts: 0, until: 0, kind: '', eye: null, o, fov: cam.fov, steer }; document.body.classList.add('rep-on');
  }
  function stop() {
    if (!on) return; for (const [g, [p, q, w]] of on.o) { g.position.copy(p); g.quaternion.copy(q); g.visible = w; } steer = on.steer; cam.fov = on.fov; cam.updateProjectionMatrix(); if (T) T.show(null); on = null; document.body.classList.remove('rep-on');
  }
  function frame(dt) {
    if (!on) { if (run && !garage && !done && !battle()) note(); return; } if (garage || run || !done) return stop();
    const end = buf[buf.length - 1].t, left = end - on.t; on.t += dt * (left < 1.4 ? .35 : 1); if (on.t >= end) return stop();       // the finish in slow motion
    while (on.n < buf.length - 2 && buf[on.n + 1].t <= on.t) on.n++; const a = buf[on.n], b = buf[on.n + 1], f = Math.max(0, Math.min(1, (on.t - a.t) / Math.max(.001, b.t - a.t)));
    car.position.lerpVectors(a.p, b.p, f); car.quaternion.copy(a.q).slerp(b.q, f); if (bodyM) { bodyM.rotation.z = mix(a.r, b.r, f); bodyM.rotation.x = mix(a.k, b.k, f); } const go = a.p.distanceTo(b.p) * (left < 1.4 ? .35 : 1) * HZ * dt; steer = mix(a.s, b.s, f); for (const w of wheels) w.rotation.x += go / (w.userData.r || .36);
    a.o.forEach((g, k) => { const h2 = b.o[k]; if (!h2 || h2[0] !== g[0]) return; const far = Math.hypot(h2[1] - g[1], h2[3] - g[3]) > 20; g[0].position.set(far ? g[1] : mix(g[1], h2[1], f), far ? g[2] : mix(g[2], h2[2], f), far ? g[3] : mix(g[3], h2[3], f)); g[0].quaternion.copy(g[4]).slerp(h2[4], f); g[0].visible = g[5]; });
    if (T && a.c) { const n = b.c; T.show(a.c.map((c, k) => { const e = n[k]; return e && e.k === c.k && Math.abs(e.p - c.p) < 5 ? Object.assign({}, c, { p: mix(c.p, e.p, f), off: mix(c.off, e.off, f) }) : c; }), mix(a.pr, b.pr, f)); }
    const c = car.position; if (on.t >= on.until || on.kind === 'side' && on.t > on.mark && on.eye.distanceTo(c) > 38 && left > 1.2) cut(a, on.t); at.set(c.x, c.y + .7, c.z); let fov = 50;
    if (on.kind === 'side') { cam.position.copy(on.eye); const d = cam.position.distanceTo(at); fov = Math.max(9, Math.min(56, 2 * Math.atan(3.3 / Math.max(d, 1)) * 57.3)); }
    else { const y0 = new X.Euler().setFromQuaternion(car.quaternion, 'YXZ').y; if (on.kind === 'air') { cam.position.set(c.x - Math.sin(y0 + .5) * 15, c.y + 9, c.z - Math.cos(y0 + .5) * 15); fov = 42; } else { cam.position.set(c.x + Math.sin(y0 + .38) * 7.2, c.y + 1.1, c.z + Math.cos(y0 + .38) * 7.2); fov = 48; } }
    cam.lookAt(at); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position); sun.position.set(c.x - 21, c.y + 12, c.z + 19); sun.target.position.copy(c); line.style.transform = `scaleX(${(on.t - buf[0].t) / (end - buf[0].t)})`;
  }
  window.REPLAY = { frame, play, stop, get ready() { return buf.length > 20 && buf[buf.length - 1].t - buf[0].t > 3 && !battle(); }, get on() { return on; }, get buf() { return buf; } };
})();
