// Drag Race: a quarter mile on the straight of the Mesa Speedway against one rival. The car steers itself; you hold the
// revs on the line and change gear yourself. The closer to the red line without hitting it, the better the pull.
// Rivals are timed against what your own car can do, so every car gets a fair race.
(() => {
  if (!window.MODES || !window.callout) return;
  const X = THREE, CO = window.callout, FOOT = 402.3, FROM = 2444, SIDE = 3.4, NAMES5 = window.CALLOUT_RIVALS.FIVE, PACE = { MERCER: 1.015, BRANDT: .985, COLE: .96, HARLOW: .943, ROURKE: .927 };
  const st = (() => { try { const s = JSON.parse(load('apex-drag') || '{}'); return { beat: Math.max(0, Math.min(5, s.beat | 0)), best: s.best && typeof s.best === 'object' ? s.best : {} }; } catch (e) { return { beat: 0, best: {} }; } })();
  const GREEN = [7050, 7900], HOLD = [4300, 6100]; let M = null, set = null, def = null, S0 = 0;      // the strip starts FROM metres after the line, which is sample S0

  /** What this car does over the quarter with its own gearbox: metres covered every hundredth of a second. */
  function bench() {
    const keep = [v, G, RPM, shiftT, ax, use, spinW, assist, manual, run, K.up, K.down, K.nitro, ab]; v = 0; G = 0; RPM = 1000; shiftT = 0; ax = 0; assist = manual = run = false; K.up = true; K.down = K.nitro = false;
    const out = [0]; let d = 0; while (d < FOOT && out.length < 4000) { drive(.01, false); d += v * .01; out.push(d); }
    [v, G, RPM, shiftT, ax, use, spinW, assist, manual, run, K.up, K.down, K.nitro, ab] = keep; return out;
  }
  const m1 = () => len / N, dist = () => { const i = wrap(idx); return (prog - S0) * m1() + (x - P[i].x) * D[i].x + (z - P[i].z) * D[i].z; };

  // ------------------------------------------------------------------ the strip: lines, lane divider, finish arch, start lights
  function dress() {
    S0 = Math.round(FROM / m1());
    set = new X.Group(); const at = (d) => wrap(L0 + S0 + d / m1()), put = (o, d, off, up) => { const i = at(d); o.position.set(P[i].x + D[i].z * off, P[i].y + up, P[i].z - D[i].x * off); o.rotation.y = Math.atan2(D[i].x, D[i].z); set.add(o); return o; };
    const white = new X.MeshBasicMaterial({ color: 0xe9edf2 }), steel = new X.MeshStandardMaterial({ color: 0x23272e, metalness: .6, roughness: .4 }), flat = (w, l, m) => { const q = new X.Mesh(new X.PlaneGeometry(w, l).rotateX(-Math.PI / 2), m); q.receiveShadow = true; const g = new X.Group(); g.add(q); return g; };
    put(flat(14, .35, white), 2.6, 0, .035); for (let d = 14; d < FOOT; d += 14) put(flat(.16, 7, white), d, 0, .034);
    const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d'); for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#eee'; g.fillRect(i * 8, j * 8, 8, 8); } put(flat(16, 2, new X.MeshBasicMaterial({ map: new X.CanvasTexture(c) })), FOOT, 0, .036);
    const s = document.createElement('canvas'); s.width = 1024; s.height = 96; const k = s.getContext('2d'); k.fillStyle = '#121314'; k.fillRect(0, 0, 1024, 96); k.fillStyle = '#fff'; k.font = 'italic 900 62px Inter,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('FINISH   402 m', 512, 50);
    const arch = new X.Group(), sign2 = new X.Mesh(new X.PlaneGeometry(19, 1.8), new X.MeshBasicMaterial({ map: new X.CanvasTexture(s) })); sign2.rotation.y = Math.PI; sign2.position.set(0, 7, -.32); arch.add(sign2); const beam2 = new X.Mesh(new X.BoxGeometry(23, 2, .6), steel); beam2.position.y = 7; arch.add(beam2); for (const e of [-1, 1]) { const p = new X.Mesh(new X.BoxGeometry(.5, 8, .5), steel); p.position.set(e * 11.4, 4, 0); arch.add(p); } put(arch, FOOT, 0, 0);
    const tree = new X.Group(), post = new X.Mesh(new X.BoxGeometry(.34, 2.3, .22), steel); post.position.y = 1.5; tree.add(post); set.lamps = [0xffb020, 0xffb020, 0xffb020, 0x35ff6a].map((col, i) => { const b = new X.Mesh(new X.SphereGeometry(.12, 12, 8), new X.MeshBasicMaterial({ color: 0x1a1a1a })); b.position.set(0, 2.45 - i * .42, -.12); b.userData.on = col; tree.add(b); return b; }); put(tree, 9, 0, 0);
  }

  // ------------------------------------------------------------------ rev bar and the shift button
  const css = document.createElement('style'); css.textContent = `#dgb{position:absolute;left:50%;top:calc(118px + var(--t));transform:translateX(-50%);width:min(340px,46%);height:20px;border-radius:7px;background:#121314d0;border:1px solid #fff3;display:none;pointer-events:none;z-index:5;overflow:hidden}#dgb i{position:absolute;top:0;bottom:0;background:#38d96b}#dgb u{position:absolute;top:0;bottom:0;right:0;width:2%;background:#ff3b30}#dgb b{position:absolute;top:-1px;bottom:-1px;left:0;width:4px;background:#fff;border-radius:2px;will-change:transform}
#dgs{position:absolute;left:calc(18px + var(--l));bottom:calc(16px + var(--b));width:132px;height:112px;border-radius:18px;border:2px solid #fff6;background:#121314b8;color:#fff;font-size:24px;font-weight:900;font-style:italic;display:none;z-index:6;padding:0;touch-action:none}#dgs small{display:block;font-size:11px;font-style:normal;font-weight:600;opacity:.8}#dgs.now{background:#38d96b;border-color:#fff;color:#062a12}
body.drag-on #dgb,body.drag-on #dgs{display:block}body.drag-on .tag{display:none!important}body.drag-on #mpop{top:calc(150px + var(--t))}body.drag-on [data-k]:not([data-k=up]),body.drag-on #gbox,body.drag-on #coCall,body.drag-on #cl,body.drag-on #slide{display:none!important}body.res-on #dgb,body.res-on #dgs{display:none!important}`; document.head.appendChild(css);
  const bar = document.createElement('div'); bar.id = 'dgb'; bar.innerHTML = '<i></i><u></u><b></b>'; const btnS = document.createElement('button'); btnS.id = 'dgs'; btnS.innerHTML = 'SHIFT<small></small>'; $('stage').append(bar, btnS); btnS.querySelector('small').textContent = touch ? 'in the green' : 'Space or E, in the green';
  const [zone, , needle] = bar.children; let shown = '';
  const up = () => { if (M && MODES.on === def && run && count <= 0 && !done) shift(1); }; btnS.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); up(); };
  addEventListener('keydown', (e) => { if (M && !e.repeat && (e.key === ' ' || e.key === 'ArrowUp' && e.shiftKey)) { up(); e.preventDefault(); } });
  function dial() {
    const w = bar.clientWidth || 300, on = count > 0 ? HOLD : GREEN, k = on.join(); if (shown !== k) { shown = k; zone.style.left = on[0] / 80 + '%'; zone.style.width = (on[1] - on[0]) / 80 + '%'; }
    needle.style.transform = `translateX(${Math.min(1, RPM / 8000) * w - 2}px)`; btnS.classList.toggle('now', count <= 0 && G < 5 && RPM > GREEN[0] && shiftT <= 0);
  }
  const shift0 = shift; shift = function (d) {
    const g = G, r = RPM; shift0.apply(this, arguments); if (!M || G <= g || !run || count > 0) return;
    M.shifts++; if (r >= GREEN[0] && r < GREEN[1]) { M.perfect++; shiftT = .03; v += 1.1; MODES.count('shift'); MODES.say('Perfect', '', '#6dff8a', 600); } else if (r < 6000) { shiftT = .34; MODES.say('Too early', '', '#ffb02e', 600); } else MODES.say(r >= GREEN[1] ? 'Late' : 'Good', '', '#fff', 500);
  };

  // ------------------------------------------------------------------ the run
  const pin = (off) => { const i = wrap(idx), j = wrap(idx + 1), t = ((x - P[i].x) * D[i].x + (z - P[i].z) * D[i].z) / m1(), a = t >= 0 ? i : wrap(i - 1), b = t >= 0 ? j : i, f = t >= 0 ? t : 1 + t; x = P[a].x + (P[b].x - P[a].x) * f + D[i].z * off; z = P[a].z + (P[b].z - P[a].z) * f - D[i].x * off; h = va = Math.atan2(D[i].x, D[i].z); };
  function launch() {
    const r = RPM; if (r >= HOLD[0] && r <= HOLD[1]) { v = 5; M.launch = 'Perfect launch'; MODES.say('Perfect launch', '', '#6dff8a', 900); } else if (r > HOLD[1]) { shiftT = .28; M.launch = 'Wheelspin'; MODES.say('Wheelspin', 'Too many revs', '#ffb02e', 900); } else { shiftT = .16; M.launch = 'Slow launch'; MODES.say('Slow launch', 'Hold the revs in the green', '#ffb02e', 900); }
  }
  const make = (rival) => ({
    id: 'drag', name: 'Drag Race', laps: 99, map: 1, quiet: true, callAt: 999, bots: [names.indexOf(rival)], rival,
    begin() { if (!set) dress(); S.add(set); document.body.classList.add('drag-on'); this.man = manual; manual = true; },
    reset() {
      const b = bots[0]; if (!M || !M.sim) M = { sim: bench() }; M = { sim: M.sim, shifts: 0, perfect: 0, launch: '', go: false, me: 0, you: 0, react: .12 + Math.random() * .14, pace: PACE[rival] * (.992 + Math.random() * .016), over: false, revs: 0, last: 0, lt: 0 };
      cer = null; prog = S0; idx = wrap(L0 + S0); x = P[idx].x; z = P[idx].z; pin(SIDE); v = 0; G = 0; RPM = 1000; count = 4.2; b.p = S0; b.v = 0; b.off = -SIDE; pose(b.g, L0 + S0, -SIDE); first = true; for (const l of set.lamps) l.material.color.setHex(0x1a1a1a);
    },
    tick(dt) {
      if (M.over) return; nitro = 0; if (!M.go) { M.go = true; launch(); set.lamps[3].material.color.setHex(set.lamps[3].userData.on); }
      const s = dist(), b = bots[0], t = Math.max(0, time - M.react) / M.pace * 100, a = M.sim, n = Math.min(a.length - 2, t | 0), d = t >= a.length - 1 ? a[a.length - 1] + (t - a.length + 1) * (a[a.length - 1] - a[a.length - 2]) : a[n] + (a[n + 1] - a[n]) * (t - n);
      b.v = Math.max(0, (d - (M.d || 0)) / Math.max(dt, .001)); M.d = d; b.p = S0 + d / m1(); b.off = -SIDE; pose(b.g, L0 + b.p, -SIDE); pin(SIDE);
      const hit2 = (a0, b0, t0) => t0 + (time - t0) * (FOOT - a0) / Math.max(.01, b0 - a0); if (!M.you && d >= FOOT) M.you = hit2(M.ld || 0, d, M.lt); if (!M.me && s >= FOOT) { M.me = hit2(M.last, s, M.lt); M.trap = v * 3.6; }
      M.last = s; M.ld = d; M.lt = time; const gap = s - d; MODES.strip([[time.toFixed(2), 'SECONDS'], [Math.max(0, FOOT - s).toFixed(0) + ' m', 'TO GO'], [(gap < 0 ? '−' : '+') + Math.abs(gap).toFixed(1) + ' m', gap < 0 ? 'BEHIND' : 'AHEAD', gap < 0 ? '#ff8a7a' : '#6dff8a']]);
      if (M.me || time > 40) { if (!M.you) M.you = (a.length - 1) / 100 * M.pace + M.react; if (!M.me) M.me = 99; M.win = M.me < M.you; b.p = prog + (M.win ? -1 : 1) * Math.max(.5, Math.abs(b.p - prog)); M.over = true; MODES.finish(); }
    },
    end() { document.body.classList.remove('drag-on'); manual = this.man; S.remove(set); const b = ALL.find((q) => q.g.visible); if (b && b.rc) b.rc.vy = 0; M = null; },
    hud: () => 'DRAG RACE', sub: () => `Quarter mile against ${rival}`, info: () => ({ won: M.win, perfect: M.perfect, clean: M.shifts > 2 && M.perfect === M.shifts, rival }),
    pay() {
      const old = +st.best[curCar] || 0; M.record = M.me < 99 && (!old || M.me < old); if (M.record) st.best[curCar] = +M.me.toFixed(3); let n = 100 + M.perfect * 30; if (M.win) { n += 300; if (st.beat < 5 && NAMES5[st.beat] === rival) { st.beat++; n += 300; } } save('apex-drag', JSON.stringify(st)); return n;
    },
    result() {
      const nx = NAMES5[st.beat]; return { badge: M.me < 99 ? M.me.toFixed(2) : '--', title: M.win ? `You beat ${rival}` : M.me >= 99 ? `${rival} wins` : `${rival} by ${(M.me - M.you).toFixed(2)} s`, sub: M.record ? 'Your best run in this car' : +st.best[curCar] ? 'Best in this car: ' + (+st.best[curCar]).toFixed(2) + ' s' : 'You did not reach the line', line: M.me < 99 ? `Quarter mile in ${M.me.toFixed(2)} s` : '',
        rows: [[M.win ? 1 : 2, 'YOU', M.me < 99 ? M.me.toFixed(2) + ' s' : 'Not finished', true], [M.win ? 2 : 1, rival, M.you.toFixed(2) + ' s']].sort((a, b) => a[0] - b[0]).concat([['·', 'Perfect shifts', `${M.perfect} of ${M.shifts}`], ['·', M.launch, Math.round(M.trap || 0) + ' km/h']]), buttons: M.win && nx && nx !== rival && !(window.CAREER && CAREER.live) ? [['Next: ' + nx, () => { window.polish && polish.leave(); setTimeout(() => start(nx), 120); }]] : [] };
    },
  });
  const start = (rival) => { const r = NAMES5.includes(rival) ? rival : NAMES5[Math.min(4, st.beat)]; def = make(r); return MODES.start(def); };
  (function frame() {
    if (M && MODES.on === def && !garage && !done) {
      if (run && count > 0) { if (window.CONTROLS && CONTROLS.cfg.auto) M.revs = Math.min(.62, M.revs + .012); else M.revs = Math.max(0, Math.min(1, M.revs + (K.up ? .95 : -1.3) * .0167)); RPM = 1000 + 6800 * M.revs - (M.revs >= 1 ? Math.random() * 500 : 0); if (!M.tip && count < 4) { M.tip = true; MODES.say('Hold the revs in the green', touch ? 'Press and let go of GAS' : 'Press and let go of W', '#fff', 2200); } set.lamps.forEach((l, i) => { if (i < 3) l.material.color.setHex(count < 3 - i ? l.userData.on : 0x1a1a1a); }); }
      dial();
    } requestAnimationFrame(frame);
  })();
  MODES.extra.push(() => ['Drag Race', st.beat < 5 ? `A quarter mile. Shift in the green. Next up: ${CO.full(NAMES5[st.beat])}.` : 'A quarter mile. You have beaten all five. Go for your best time.', '1 VS 1  |  402 METRES', () => !MODES.busy() && COVER.start('Drag Race', () => start())]);
  window.DRAG = { start, bench, get state() { return M; }, st, GREEN, HOLD };
})();
