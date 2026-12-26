// Racecraft: what a wide road is for. Rivals pick a line through the bends, move out to pass, keep clear of the
// car beside them and sometimes cover the inside when you are right behind. Following closely gives a slipstream
// (less drag, for you and for them). Also paints the starting boxes and puts up the corner boards.
(() => {
  if (typeof bots === 'undefined' || typeof strip !== 'function') return;
  const X = THREE, EDGE_IN = 1.9, clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const at = (i) => wrap(i), turn = (i, n) => { const a = D[at(i)], b = D[at(i + n)]; return Math.atan2(b.x * a.z - b.z * a.x, a.x * b.x + a.z * b.z); };   // + bends left
  const mate = () => run && !done && count <= 0;
  let myOff = 0, tow = 0, offAt = -1;
  function mine() { if (offAt === time) return myOff; offAt = time; const i = at(idx); return myOff = window.trackAlt && trackAlt.onShort ? 99 : (x - P[i].x) * D[i].z - (z - P[i].z) * D[i].x; }

  // ------------------------------------------------------------------ rivals
  // Called by the race loop once a rival has moved along the road: choose where across it the car should be.
  function drive(b, dt) {
    const m = len / N, i = at(L0 + b.p), k = Math.max(0, ALL.indexOf(b)), max = HW - EDGE_IN, s = Math.max(b.v, 1);
    const r = b.rc || (b.rc = { vy: 0, cover: 0, next: 4 + k, side: 0 });
    if (b.v < 6) { r.vy = 0; pose(b.g, L0 + b.p, b.off); return; }
    // The line: wide on the way in, tight at the corner, each driver a little different.
    const near = Math.round(26 / m), here = turn(i, near), next = turn(i + near, Math.round(45 / m));
    let to = (k % 5 - 2) * HW / 7 + clamp(here * 11, -max, max) - (Math.abs(here) < .12 ? clamp(next * 5, -4, 4) : 0);
    // Cover the inside for a moment when you are right behind on a straight.
    const you = mine(), gapYou = (b.p - prog) * m;
    r.next -= dt; r.cover -= dt;
    if (you < 50 && gapYou > 5 && gapYou < 16 && Math.abs(here) < .1 && r.next < 0) { r.next = 7 + k * 1.5; r.cover = 1.6; }
    if (r.cover > 0 && you < 50) to = b.off + clamp(you - b.off, -2.2, 2.2);
    if (b.want != null) to = b.want;
    const G = window.STUNT && STUNT.guide ? STUNT.guide(b) : null; if (G) to = G[0];      // one ramp for everybody: over the train
    to = clamp(to, -max, max);
    // Other cars, you included: go round the one ahead, leave room for the one alongside.
    const cars = []; if (you < 50) cars.push([gapYou * -1, you, Math.abs(v)]);
    for (const o of ALL) if (o !== b && bots.includes(o)) cars.push([(o.p - b.p) * m, o.off, o.v]);
    if (window.highway && highway.road.on && !((b.g.userData.high || 0) > 1.4)) for (const c of highway.cars) if (c.on) { const d = (c.p - b.p) * m, e = (highway.kit.KINDS[c.k].l - 4.5) / 2; if (d > -16 && d < 80) cars.push([Math.sign(d) * Math.max(.1, Math.abs(d) - e), c.off, c.v]); }
    let block = null, best = 1e9;
    for (const c of cars) if (c[0] > 0 && c[0] < 9 + Math.max(0, b.v - c[2]) * 1.8 && Math.abs(c[1] - b.off) < 2.5 && c[0] < best) { best = c[0]; block = c; }
    if (block) {
      const l = block[1] + 3.1, q = block[1] - 3.1, free = (o) => Math.abs(o) <= max && (!G || o >= G[1] && o <= G[2]) && !cars.some((c) => c !== block && Math.abs(c[1] - o) < 2.3 && c[0] > -7 && c[0] < best + 8);
      const pick = [l, q].filter(free).sort((a, c) => Math.abs(a - b.off) - Math.abs(c - b.off) + (r.side ? Math.sign(c - a) * r.side * 2 : 0));
      if (pick.length) { to = pick[0]; r.side = Math.sign(to - block[1]); } else { to = b.off; if (best < 7) b.v = Math.min(b.v, Math.max(block[2], 8)); }
    } else r.side = 0;
    for (const c of cars) if (Math.abs(c[0]) < 6.5) { const d = c[1] - b.off; if (d > 0 && d < 5) to = Math.min(to, Math.max(-max, c[1] - 2.7)); else if (d <= 0 && d > -5) to = Math.max(to, Math.min(max, c[1] + 2.7)); }
    if (G) to = clamp(to, G[1], G[2]);
    // Slipstream for them too.
    if (cars.some((c) => c[0] > 5 && c[0] < 24 && Math.abs(c[1] - b.off) < 1.7)) b.v = Math.min(b.v + 1.2 * dt, b.top * 1.04);
    // Steer there like a car does: sideways speed builds up and the nose points where it goes.
    const want = clamp((to - b.off) * 1.3, -1, 1) * Math.min(4.2, s * .13); r.vy += clamp(want - r.vy, -7 * dt, 7 * dt);
    b.off = clamp(b.off + r.vy * dt, -max, max); pose(b.g, L0 + b.p, b.off); b.g.rotation.y += Math.atan2(r.vy, s);
  }

  // ------------------------------------------------------------------ your slipstream
  const css = document.createElement('style'); css.textContent = `#tow{position:absolute;left:50%;bottom:calc(16px + var(--b));transform:translateX(-50%);display:flex;align-items:center;gap:7px;background:#121314aa;border-radius:8px;padding:4px 10px;font-size:11px;font-weight:800;color:#fff;opacity:0;transition:opacity .2s;pointer-events:none;z-index:6}#tow i{display:block;width:54px;height:5px;border-radius:3px;background:#ffffff33;overflow:hidden}#tow i b{display:block;height:100%;width:0;background:#fff}`; document.head.appendChild(css);
  const pill = document.createElement('div'); pill.id = 'tow'; pill.innerHTML = 'SLIPSTREAM<i><b></b></i>'; $('stage').appendChild(pill); const fill = pill.querySelector('b');
  function slip(dt) {
    if (!mate() || time < .5) { tow = 0; window.TOW = 1; return; }
    let pull = 0; const m = len / N, off = mine();
    if (off < 50 && v > 24 && !(window.arena && arena.on)) for (const b of bots) { const g = (b.p - prog) * m; if (g > 4 && g < 30 && b.v > 15) pull = Math.max(pull, clamp(1 - (Math.abs(b.off - off) - 1) / 1.4, 0, 1) * clamp((34 - g) / 16, 0, 1)); }
    tow += (pull - tow) * Math.min(1, dt * (pull > tow ? 2.2 : 1.1)); window.TOW = 1 - .22 * tow;
  }
  const race0 = race; race = function (dt) { slip(dt); return race0.apply(this, arguments); };

  // ------------------------------------------------------------------ boxes on the grid, boards at the corners
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; t.anisotropy = 4; return t; };
  const chevT = cv(256, 96, (g) => { g.fillStyle = '#f3f4f6'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#c4161c'; for (let k = 0; k < 3; k++) { const a = 18 + k * 80; g.beginPath(); g.moveTo(a, 10); g.lineTo(a + 34, 10); g.lineTo(a + 64, 48); g.lineTo(a + 34, 86); g.lineTo(a, 86); g.lineTo(a + 30, 48); g.fill(); } });
  const num = (n) => cv(96, 128, (g) => { g.fillStyle = '#f3f4f6'; g.fillRect(0, 0, 96, 128); g.fillStyle = '#111'; g.fillRect(0, 0, 96, 6); g.fillRect(0, 122, 96, 6); g.font = '900 50px sans-serif'; g.textAlign = 'center'; g.fillText(n, 48, 82); });
  const lit = (t) => new X.MeshStandardMaterial({ map: t, roughness: .6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12, side: X.DoubleSide });
  const inst = (geo, mat, n) => { const o = new X.InstancedMesh(geo, mat, n); o.frustumCulled = false; o.count = 0; o.userData.circuit = 1; S.add(o); return o; };
  const chev = inst(new X.PlaneGeometry(3.4, 1.27), lit(chevT), 160), b100 = inst(new X.PlaneGeometry(1.3, 1.75), lit(num('100')), 24), b50 = inst(new X.PlaneGeometry(1.3, 1.75), lit(num('50')), 24);
  const legs = inst(new X.BoxGeometry(.12, 1, .12), new X.MeshStandardMaterial({ color: 0x555b63, metalness: .6, roughness: .5 }), 240);
  const paintM = new X.MeshStandardMaterial({ color: 0xe9e7e0, roughness: .8, side: X.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), marks = inst(new X.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), paintM, 60);
  const q = new X.Object3D(); let laid = null;
  const put = (o, i, off, up, yaw, sx, sy, sz, f) => { const p = P[at(i)], d = D[at(i)]; q.position.set(p.x + d.z * off + d.x * (f || 0), p.y + up, p.z - d.x * off + d.z * (f || 0)); q.rotation.set(0, Math.atan2(d.x, d.z) + yaw, 0); q.scale.set(sx, sy, sz); q.updateMatrix(); if (o.count < o.instanceMatrix.count) o.setMatrixAt(o.count++, q.matrix); };
  function layout() {
    laid = curve; const m = len / N, all = [chev, b100, b50, legs, marks]; for (const o of all) o.count = 0;
    const alt = window.trackAlt ? trackAlt.samplesFor(curve) : [], out = HW + 2.5;
    // Clear of every other stretch of road, the shortcut included.
    const clear = (i, off) => { const px = P[at(i)].x + D[at(i)].z * off, pz = P[at(i)].z - D[at(i)].x * off, r = (HW + 1.6) ** 2; for (let k = 0; k < N; k += 2) if ((P[k].x - px) ** 2 + (P[k].z - pz) ** 2 < r) return false; return !alt.some((s) => (s.x - px) ** 2 + (s.z - pz) ** 2 < 130); };
    const boxes = window.MAPTH && MAPTH.grid ? MAPTH.cars || 16 : 8;
    for (let k = 0; k < boxes; k++) { const [back, c] = slot(k), f = -back + 2.6, i = L0; put(marks, i, c, .035, 0, 2.7, 1, .16, f); for (const s of [-1, 1]) put(marks, i, c + s * 1.35, .035, 0, .16, 1, 1.6, f - .8); }
    const w = Math.round(30 / m), gap = Math.max(2, Math.round(9 / m)); let inside = false, last = -1e9;
    for (let i = 0; i < N; i++) {
      const t = turn(i, w), hard = Math.abs(t) > .5; if (!hard) { inside = false; continue; }
      const side = t > 0 ? -1 : 1, mid = i + (w >> 1);
      if (!inside && (i - last) * m > 130) for (const [o, back] of [[b100, 100], [b50, 50]]) { const j = i - Math.round(back / m); if (clear(j, side * out)) { put(o, j, side * out, 1.75, Math.PI, 1, 1, 1); put(legs, j, side * out, .45, 0, 1, .9, 1, .08); } }
      inside = true; last = i;
      if (mid % gap === 0 && clear(mid, side * out)) { put(chev, mid, side * out, 1.75, Math.PI + side * .75, t > 0 ? -1 : 1, 1, 1); put(legs, mid, side * out, .6, 0, 1, 1.2, 1, .1); }
    }
    for (const o of all) o.instanceMatrix.needsUpdate = true;
  }
  setInterval(() => { try { if (curve !== laid && P.length > N) layout(); const on = !(window.arena && arena.on); for (const o of [chev, b100, b50, legs, marks]) o.visible = on; if (duel) marks.visible = false; pill.style.opacity = mate() && !garage && tow > .25 ? 1 : 0; fill.style.width = Math.round(tow * 100) + '%'; } catch (e) { if (!window.__rcErr) { window.__rcErr = e; console.warn('racecraft', e); } } }, 150);
  window.racecraft = { drive, layout, get tow() { return tow; } };
})();
