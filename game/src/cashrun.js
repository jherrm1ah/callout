// Cash Run: two to four friends, two laps, and the money decides. Cash lies on the road.
// It only counts once it is in the bank: two marked lanes on every lap that empty the car while you are
// in them, so slowing down banks more. Hit a friend from behind and you take half of what they carry. Whatever is still
// in the car at the finish is lost. Once somebody is home, the others have 30 seconds.
// Each phone looks after its own money; the one who is hit says how much changed hands, so no money is ever made twice.
// Exposes window.cashRun {start(list, match), mine(d), theirs(id, d), heard(id, d), score, state}. match.js calls it.
(() => {
  if (typeof S === 'undefined' || typeof race !== 'function' || !window.privateMatch) return;
  const X = THREE, RATE = 1000, LATE = 30, ZONE = 45, WIDE = 2.4, BACK = 8;   // $/s, s, m, m, s
  const BANKS = [[.46, 1], [.93, -1]];                                      // where on the lap, and which side (+ is left)
  const $e = (t, h) => { const e = document.createElement(t); if (h) e.innerHTML = h; return e; }, esc = (s) => String(s).replace(/[&<>"]/g, ''), cash = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const css = $e('style'); css.textContent = `#csh{position:absolute;inset:0;z-index:4;pointer-events:none;display:none;font-family:Inter,system-ui,sans-serif;color:#fff}
#csh .p{position:absolute;left:calc(50% - 22px);top:calc(74px + var(--t));transform:translateX(-50%);display:flex;gap:14px;align-items:center;background:rgba(var(--cr),var(--ca));color:var(--ct);border:1px solid var(--cl);border-radius:2px;padding:4px 12px;white-space:nowrap}
#csh .n{font-size:16px;font-weight:900;line-height:1;text-align:center;font-variant-numeric:tabular-nums;min-width:52px}#csh .n small{display:block;position:static;margin:3px 0 0;font-size:8px;letter-spacing:1px;opacity:.75;font-weight:800}
#csh .on{color:var(--cg)}#csh .m{position:absolute;left:0;right:0;top:30%;text-align:center;font-size:26px;font-weight:900;font-style:italic;text-shadow:0 2px 10px #000;opacity:0;transition:opacity .25s}#csh .m small{display:block;position:static;max-width:none;margin:2px 0 0;font-size:13px;font-style:normal;font-weight:700}
body.cash-run #pmx{display:none!important}`; document.head.appendChild(css);
  const ui = $e('div', '<div class="p"><div class="n xc"><span></span><small>IN THE CAR</small></div><div class="n xb"><span></span><small>BANKED</small></div><div class="n xf"><span></span><small></small></div><div class="n xk"><span></span><small></small></div></div><div class="m"></div>'); ui.id = 'csh'; document.getElementById('stage').appendChild(ui);
  const q = (s) => ui.querySelector(s), was = {}, put = (s, t) => { if (was[s] !== t) { was[s] = t; q(s).textContent = t; } };
  let msgT = 0; function msg(a, b, col) { const e = q('.m'); e.innerHTML = `${a}<small>${b || ''}</small>`; e.style.color = col || '#fff'; e.style.opacity = 1; clearTimeout(msgT); msgT = setTimeout(() => { e.style.opacity = 0; }, 1900); }
  const sound = (n, w) => { try { if (window.GUN) GUN.own(n, w); } catch (e) {} };

  let G = null, M = null, last = 0;
  const lapAt = (p) => ((p % N) + N) % N, playing = () => !!G && M.active && !!M.room && M.room.mode === 'cashrun';

  // ------------------------------------------------------------------ what lies on the road
  function sign(text, bg, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `900 ${h * .62 | 0}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h * .54, w - 12); return new X.CanvasTexture(c); }
  function world() {
    const root = new X.Group(), list = [], box = new X.BoxGeometry(1, .55, .65), m1 = new X.MeshBasicMaterial({ map: sign('$100', '#1c8a47', 128, 72) }), m3 = new X.MeshBasicMaterial({ map: sign('$300', '#c0901c', 128, 72) });
    const at = (i, o, y) => new X.Vector3(P[i].x + D[i].z * o, P[i].y + y, P[i].z - D[i].x * o);
    for (let r = 0; r < 10; r++) for (const [o, n] of [[[-7.5, 300], [1.5, 100]], [[-3, 100], [3, 100]], [[7.5, 300], [-1.5, 100]]][r % 3]) {
      const i = wrap(L0 + Math.round((window.STUNT ? STUNT.free((r + .6) / 10) : (r + .6) / 10) * N)), b = new X.Mesh(box, n > 100 ? m3 : m1); b.position.copy(at(i, o, .75)); if (n > 100) b.scale.setScalar(1.35); b.rotation.y = Math.atan2(D[i].x, D[i].z); root.add(b); list.push({ b, n, t: 0 });
    }
    const green = new X.MeshBasicMaterial({ color: 0x22e07a, transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: X.DoubleSide }), board = new X.MeshBasicMaterial({ map: sign('BANK', '#0f7a3c', 256, 72), side: X.DoubleSide }), post = new X.MeshBasicMaterial({ color: 0xdfe6ee });
    const banks = BANKS.map(([u0, s]) => { const u = window.STUNT ? STUNT.free(u0, ZONE) : u0;
      const a = Math.round(u * N), k = Math.max(2, Math.round(ZONE * N / len)), o = s * (HW - WIDE - .6), pos = [], ix = [];
      for (let j = 0; j <= k; j++) { const i = wrap(L0 + a + j); for (const e of [-WIDE, WIDE]) pos.push(...at(i, o + e, .05).toArray()); if (j) { const n = j * 2; ix.push(n - 2, n - 1, n, n, n - 1, n + 1); } }
      const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.setIndex(ix); root.add(new X.Mesh(g, green));
      const i = wrap(L0 + a), gate = new X.Group(), top = new X.Mesh(new X.PlaneGeometry(WIDE * 2, 1.35), board); top.position.y = 4.6; top.rotation.y = Math.PI; gate.add(top);
      for (const e of [-WIDE, WIDE]) { const p = new X.Mesh(new X.BoxGeometry(.14, 5.2, .14), post); p.position.set(e, 2.6, 0); gate.add(p); }
      gate.position.copy(at(i, o, 0)); gate.rotation.y = Math.atan2(D[i].x, D[i].z); root.add(gate); return { a, k, o, s };
    });
    S.add(root); return { root, list, banks };
  }
  function start(list, match) {
    end(); M = match; G = Object.assign(world(), { c: 0, b: 0, foes: list.map(([b, name, id]) => ({ b, name, id, c: 0, bank: 0 })), safe: 0, cool: 0, late: 0, was: false, into: 0 });
    for (const k in was) delete was[k]; ui.style.display = 'block'; document.body.classList.add('cash-run'); msg('CASH RUN', 'Grab it, bank it in the green lanes. Most banked wins');
  }
  function end() { if (!G) return; S.remove(G.root); G.root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); G = null; ui.style.display = 'none'; document.body.classList.remove('cash-run'); }

  // ------------------------------------------------------------------ over the match
  const foe = (id) => G && G.foes.find((f) => f.id === id), num = (n) => Math.max(0, Math.min(1e5, Math.round(+n || 0))), say = (d) => privateMatch.send({ t: 'e', d });
  function mine(d) { if (G) { d.c = Math.round(G.c); d.b = Math.round(G.b); } }
  function theirs(id, d) { const f = foe(id); if (f) { f.c = num(d.c); f.bank = num(d.b); } }
  function heard(id, d) {
    const f = foe(id); if (!f) return;
    if (d.k === 'cp') { const o = G.list[d.i | 0]; if (o) o.t = BACK; }
    else if (d.k === 'cs' && d.to === M.id) {                                // hit from behind: hand over half
      if (done || G.safe > 0 || G.c < 100) return; const n = Math.ceil(G.c / 200) * 100; if (n > G.c) return; G.c -= n; G.safe = 3; say({ k: 'cg', to: id, n }); shake = Math.max(shake, .3); sound('slam', .6); msg(`${esc(f.name)} TOOK ${cash(n)}`, 'Get it back', '#ff5a4a');
    } else if (d.k === 'cg' && d.to === M.id) { const n = Math.min(1e4, num(d.n)); if (!done && n) { G.c += n; sound('ping', .7); msg(`YOU TOOK ${cash(n)}`, `from ${esc(f.name)}`, '#4dff88'); } }
  }

  // ------------------------------------------------------------------ the race
  const race0 = race;
  race = function (dt) {
    if (!playing()) return race0.apply(this, arguments);
    if (G.late > 0 && !done && time >= G.late) { lapN = LAPS; prog = N * LAPS; }         // time is up
    race0.apply(this, arguments); if (count > 0) return;
    for (const o of G.list) if (o.t > 0) o.t -= dt;
    if (done) { if (!G.was) { G.was = true; if (G.c >= 1) msg(`${cash(G.c)} LOST`, 'It never made it to the bank', '#ff5a4a'); G.c = 0; } return; }
    G.safe = Math.max(0, G.safe - dt); G.cool = Math.max(0, G.cool - dt);
    if (!G.late && M.fins.size) { G.late = time + LATE; const [id] = M.fins.keys(), f = foe(id); msg(`${f ? esc(f.name) : 'SOMEBODY'} IS HOME`, `${LATE} seconds left to bank your money`); }
    G.list.forEach((o, i) => { if (o.t > 0 || Math.abs(x - o.b.position.x) > 3 || Math.hypot(x - o.b.position.x, z - o.b.position.z) > (o.n > 100 ? 2.3 : 2.5)) return; o.t = BACK; G.c += o.n; say({ k: 'cp', i }); sound('ping', .45); });
    const short = window.trackAlt && trackAlt.onShort, i = wrap(idx), off = (x - P[i].x) * D[i].z - (z - P[i].z) * D[i].x, u = lapAt(prog); let on = false;
    if (!short) for (const k of G.banks) if (u >= k.a && u <= k.a + k.k && Math.abs(off - k.o) < WIDE + .7) on = true;
    if (on && G.c > 0) { const n = Math.min(G.c, RATE * dt); G.c -= n; G.b += n; G.into += n; } else if (G.into) { sound('thud', .5); msg(`${cash(G.into)} BANKED`, G.c >= 50 ? `${cash(G.c)} still in the car. Go slower to bank more` : '', '#4dff88'); G.into = 0; }
    G.on = on; if (G.c < .5) G.c = 0;
    if (!G.cool) for (const f of G.foes) { const n = M.net.get(f.id), p = f.b.g.position; if (!n || n.gone || M.fins.has(f.id) || f.c < 100 || Math.hypot(x - p.x, z - p.z) > 4.4 || f.b.p < prog || v < f.b.v - 1) continue; G.cool = 1.2; say({ k: 'cs', to: f.id }); break; }
  };
  (function frame(now) {
    requestAnimationFrame(frame); if (!G) return; if (!playing()) return end();
    for (const o of G.list) { o.b.visible = o.t <= 0; if (o.b.visible) o.b.rotation.y += .025; }
    if (now - last < 120) return; last = now;
    put('.xc span', cash(G.c)); put('.xb span', cash(G.b));
    const top = G.foes.filter((f) => { const n = M.net.get(f.id); return n && !n.gone; }).sort((a, b) => b.bank - a.bank)[0]; q('.xf').style.display = top ? '' : 'none'; if (top) { put('.xf span', cash(top.bank)); put('.xf small', top.name + ' BANKED'); }
    const u = lapAt(prog), left = G.late && !done ? Math.max(0, Math.ceil(G.late - time)) : 0; let best = null; for (const k of G.banks) { const d = (((k.a - u) % N) + N) % N; if (!best || d < best.d) best = { d, k }; }
    q('.xk').classList.toggle('on', !!G.on || best.d * len / N < 150); put('.xk span', left ? left + ' s' : G.on ? 'BANKING' : Math.round(best.d * len / N / 10) * 10 + ' m'); put('.xk small', left ? 'TIME LEFT' : G.on ? 'SLOW DOWN' : best.k.s > 0 ? 'BANK ON THE LEFT' : 'BANK ON THE RIGHT');
  })(0);
  window.cashRun = { start, mine, theirs, heard, cash, get score() { return G ? Math.round(G.b) : 0; }, get state() { return G; } };
})();
