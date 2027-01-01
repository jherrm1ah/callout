// Finishing touches: the results screen, the pause menu and pause button, and the Settings groups.
// Uses the game's globals: run, done, garage, time, lapN, LAPS, prog, bots, names, len, N, credits, cam, car, reset, ui, show, pause.
// Exposes window.polish {frame(dt), results, open pause()}.
(() => {
  const $m = document.getElementById('m'), stage = document.getElementById('stage'); if (!$m || typeof pause === 'undefined') return;
  const el = (t, c, p, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (p) p.appendChild(e); return e; };
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const online = () => !!(window.privateMatch && (privateMatch.state.active || privateMatch.state.room)), battle = () => !!(window.arena && window.arena.on);
  const clock = (s) => { const m = Math.floor(s / 60), r = (s - m * 60).toFixed(2); return m ? m + ':' + r.padStart(5, '0') : r + ' s'; };
  const css = el('style', '', document.head); css.textContent = `
#rs{position:absolute;inset:0;z-index:21;display:none;color:#fff;background:linear-gradient(90deg,#0c0d0ef0 0,#0c0d0ed0 42%,#0c0d0e00 72%)}
#rs.on{display:block}#rs .in{position:absolute;left:calc(26px + var(--l));top:calc(14px + var(--t));bottom:calc(14px + var(--b));width:min(330px,48%);display:flex;flex-direction:column;gap:7px;justify-content:center}
#rs .hd{display:flex;align-items:center;gap:14px;animation:rsin .45s both}#rs .pl{font-size:58px;font-weight:900;font-style:italic;line-height:.9;color:#fff}#rs .pl small{font-size:22px;opacity:.7;margin:0}
#rs .tt{font-size:23px;font-weight:900;font-style:italic;line-height:1.1}#rs .st{font-size:12px;opacity:.8;margin-top:3px}
#rs .rw{display:flex;gap:10px;align-items:center;font-size:12.5px;padding:3px 10px;border-left:3px solid #fff3;background:#ffffff0d;margin-bottom:2px;animation:rsin .35s both}
#rs .rw b{width:16px}#rs .rw span{flex:1}#rs .rw i{font-style:normal;opacity:.7;font-variant-numeric:tabular-nums}#rs .rw.me{background:#fff;color:#121314;border-color:#fff;font-weight:800}#rs .rw.me i{opacity:1}
#rs .cr{display:flex;align-items:baseline;gap:10px;animation:rsin .4s .75s both}#rs .cr b{font-size:24px;color:#fff;font-variant-numeric:tabular-nums}#rs .cr span{font-size:12px;opacity:.8}
#rs .bt{display:flex;gap:8px;animation:rsin .4s .9s both}#rs .bt button{border:1px solid #fff4;background:#222325;color:#fff;border-radius:9px;padding:11px 20px;font-weight:800;font-size:14px}#rs .bt .go{background:#fff;color:#121314;border-color:#fff}
@keyframes rsin{from{opacity:0;transform:translateX(-22px)}}
@media (prefers-reduced-motion:reduce){#rs *{animation:none!important}}
body.res-on #stage>:not(.gl):not(#rs):not(#coCard):not(.keep){visibility:hidden}
#pz{position:absolute;left:calc(14px + var(--l));top:calc(var(--pzt,120px) + var(--t));width:44px;height:44px;border-radius:3px;padding:0;display:none;z-index:5;background:#16181b94;border:1px solid #ffffff38}
#hProg{background:rgba(var(--cr),var(--ca))!important;color:var(--ct)!important;border-radius:2px!important}#hProg:has(.rh){padding:0!important;border:1px solid var(--cl);border-radius:2px!important;background:rgba(var(--cr),var(--ca))!important;color:var(--ct)!important;overflow:hidden}#hProg .rh{display:flex}#hProg .rh>div{padding:4px 14px 3px;border-left:1px solid var(--cl)}#hProg .rh>div:first-child{border:0}#hProg .rh b{display:block;font:italic 900 18px/1.05 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums}#hProg .rh b i{font-size:11px;opacity:.6;margin-left:1px}#hProg .rh .t{min-width:58px}#hProg .rh small{display:block;position:static;margin:1px 0 0;max-width:none;font:700 8px/1.2 Inter,system-ui,sans-serif;letter-spacing:1.2px;opacity:.65}#hProg .rp{display:block;height:3px;background:var(--cl)}#hProg .rp i{display:block;height:100%;background:var(--ct)}
#hPos>div{display:flex;align-items:center;gap:7px;height:22px;padding:0 8px 0 0;margin-bottom:2px;background:rgba(var(--cr),var(--ca));color:var(--ct);border-radius:2px;overflow:hidden}#hPos b{width:20px;line-height:22px;text-align:center;font-weight:900;font-style:italic;background:var(--cl)}#hPos span{flex:1;font-weight:700;letter-spacing:.3px}#hPos i{font-style:normal;font-size:10px;opacity:.75;font-variant-numeric:tabular-nums}#hPos .me{background:var(--ac);color:#121314}#hPos .me b{background:#121314;color:var(--ac)}
#pz::before{content:"";display:block;margin:auto;width:5px;height:16px;border:solid #fff;border-width:0 5px}body.arena-on #pz{top:calc(14px + var(--t))}body.visor{--pzt:142px}body.arena-on{--pzt:14px}
#pz svg{display:none;margin:auto}body.rift-on #pz{background:#16181bd9;border-color:#fff8;border-radius:10px;z-index:6}body.rift-on #pz::before{display:none}body.rift-on #pz svg{display:block}
#m .pzx.lv{display:none!important}#m.set.pz.live>.pzx{grid-column:auto/span 2}#m.set.pz.live>.pzx.lv{display:flex!important}#m.set.pz.live>.pzx:not(.lv){background:#222325;color:#fff;border:1px solid #fff4}
#m .pzb,#m .gh,#m .sld{display:none}#m.set>.sld{display:flex;grid-column:1/-1;align-items:center;gap:16px;background:#222325;border:1px solid #fff2;border-radius:10px;padding:9px 14px;font-size:13px;text-align:left}#m .sld input{flex:1;height:26px;accent-color:#fff;touch-action:pan-y}#m .sld b{width:48px;text-align:right}#m.pz:not(.set){flex-direction:column!important;flex-wrap:nowrap;justify-content:center;gap:8px;background:#0c0d0ed0!important}
#m.pz.live:not(.set){background:#121314!important}#m.pz:not(.set)>*{display:none!important}#m.pz:not(.set)>h1,#m.pz:not(.set)>.pzs,#m.pz:not(.set)>#go,#m.pz:not(.set)>.pzb:not(.no):not(.pzx){display:block!important;width:min(270px,70%);box-sizing:border-box;margin:0!important;flex:none}
#m.pz:not(.set)>h1{font-size:28px;font-weight:900;font-style:italic;letter-spacing:1px}#m.pz:not(.set)>h1:empty,#m.pz:not(.set)>.pzs:empty{display:none!important}#m .pzs{display:none;font-size:12px;opacity:.8;margin-bottom:4px!important}
#m.pz:not(.set)>#go,#m.pz:not(.set)>.pzb{font-size:15px;font-weight:800;padding:11px;border-radius:9px}#m .pzb{background:#222325;border:1px solid #fff4}
#m.set{top:calc(92px + var(--t));bottom:calc(52px + var(--b));padding:2px calc(16px + var(--r)) 12px calc(16px + var(--l));box-shadow:0 0 0 200px #121314;background:#121314!important}
#m.set.peek{background:none!important;box-shadow:none}#m.set.peek>*{opacity:0}#m.set.peek>.sld:focus-within,#m.set.peek>.sld:active{opacity:1;background:none;border-color:transparent;text-shadow:0 0 5px #000}#m.set.pz{top:calc(10px + var(--t));bottom:calc(8px + var(--b))}#m.set>button{margin:0!important;display:flex;align-items:center;min-height:42px;font-size:12.5px;padding:8px 12px}#m.set>.pzb{display:none}#m.set.pz>.pzx{display:flex;grid-column:1/-1;background:#fff;color:#121314;border:0;font-weight:800;justify-content:center}
#m.set>.gh{display:block;grid-column:1/-1;text-align:left;font-size:11px;font-weight:800;letter-spacing:2px;color:#fff;margin-top:6px}#m.set>small{display:block;grid-column:1/-1;text-align:left;max-width:none}
.phi::before{content:"";display:inline-block;width:1em;height:1em;margin-right:.45em;vertical-align:-.12em;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z'/%3E%3C/svg%3E") center/contain no-repeat}`;

  R.domElement.classList.add('gl');

  // ---- results ------------------------------------------------------------------------------
  const rs = el('div', '', stage); rs.id = 'rs';
  const TITLES = ['Victory', 'So close', 'On the podium', 'Keep pushing', 'Tough race', 'Back of the pack'];
  let on = false, was = false, laps = [], lastLap = 1, mark = 0, lastT = 0, best0 = null, ang = 0, settled = 0;
  const bestOf = () => { try { return (JSON.parse(get('apex-best2') || '{}') || {})[+(get('apex-map') || 0)]; } catch (e) { return null; } };
  function watchLaps() {
    if (time < lastT || time === 0) { laps = []; lastLap = 1; mark = 0; best0 = bestOf(); } lastT = time;
    if (lapN > lastLap) { laps.push(time - mark); mark = time; lastLap = lapN; }
  }
  function count2(node, to, ms) { const t0 = performance.now(); (function f() { if (!on) return; const k = Math.min(1, Math.max(0, (performance.now() - t0 - 750) / ms)); node.textContent = '+' + Math.round(to * (1 - (1 - k) ** 3)).toLocaleString(); if (k < 1) requestAnimationFrame(f); })(); }
  function results() {
    const X = window.MODES && MODES.result ? MODES.result(rank(), laps) : null;
    on = true; settled = 0; const place = rank(), D = window.garageCall && garageCall.duel, two = bots.length === 1;
    rs.innerHTML = ''; rs.className = 'on' + (place === 1 ? ' win' : ''); if (window.MYTHIC && MYTHIC.star()) rs.animate([{ opacity: 0 }, { opacity: 0, offset: .8 }, { opacity: 1 }], 3000); /* a Mythic win is seen first */ document.body.classList.add('res-on');
    const box = el('div', 'in', rs), hd = el('div', 'hd', box); hd.style.cssText = `width:max-content;max-width:${Math.round(stage.clientWidth * .66)}px`; const pl = X && X.badge ? el('div', 'pl', hd, X.badge) : el('div', 'pl', hd, 'P' + place); if (!(X && X.badge)) el('small', '', pl, '/' + (bots.length + 1));
    const tx = el('div', '', hd); el('div', 'tt', tx, X ? X.title : two ? (place === 1 ? 'Duel won' : 'Duel lost') : TITLES[place - 1] || 'Finished');
    const record = !X && !two && time > 10 && best0 != null && time < best0;
    el('div', 'st', tx, X && X.sub ? X.sub : 'Time ' + clock(time) + (laps.length > 1 ? '  ·  Best lap ' + clock(Math.min(...laps)) : '') + (record ? '  ·  New personal best' : ''));
    const list = el('div', '', box);
    if (X && X.rows) X.rows.forEach((r, i) => { const w = el('div', 'rw' + (r[3] ? ' me' : ''), list); w.style.animationDelay = .2 + i * .07 + 's'; el('b', '', w, r[0]); el('span', '', w, r[1]); el('i', '', w, r[2]); });
    else bots.map((b, i) => ({ n: names[i], p: b.p })).concat([{ n: 'YOU', p: prog, me: 1 }]).sort((a, b) => b.p - a.p).forEach((r, i, all) => {
      // A big field: the podium, and whoever finished around you.
      const me = all.findIndex((q) => q.me); if (all.length > 7 && i > 2 && Math.abs(i - Math.max(4, Math.min(all.length - 2, me))) > 1) return;
      const w = el('div', 'rw' + (r.me ? ' me' : ''), list), d = Math.round((r.p - prog) * len / N); w.style.animationDelay = .2 + i * .07 + 's';
      el('b', '', w, i + 1); el('span', '', w, r.n); el('i', '', w, r.me ? clock(time) : Math.abs(d) + (d >= 0 ? ' m ahead' : ' m behind'));
    });
    const cr = el('div', 'cr', box), c = el('b', '', cr, '+0'), say = el('span', '', cr, 'coins' + (window.LEVEL && LEVEL.last && Date.now() - LEVEL.last.t < 9000 ? `  ·  +${LEVEL.last.got} XP` : '')); count2(c, window.lastWon || 0, 900); rs.pay = { c, say, D };
    const bt = el('div', 'bt', box); bt.style.cssText = `flex-wrap:wrap;width:max-content;max-width:${stage.clientWidth - 52}px`;
    if (!D) { const a = el('button', 'go', bt, 'Race again'); a.onclick = () => { shut(); if (X && X.again) return X.again(); document.getElementById('go').click(); }; }
    if (window.CAREER) for (const [t, f] of CAREER.after(() => { shut(); home(); })) el('button', 'go2', bt, t).onclick = f;
    if (X && X.buttons) for (const [t, f] of X.buttons) el('button', '', bt, t).onclick = f;
    if (window.REPLAY && REPLAY.ready) el('button', '', bt, 'Replay').onclick = () => REPLAY.play();
    if (window.SHARE) el('button', '', bt, 'Picture').onclick = () => SHARE.open(X, place, laps);
    const g = el('button', D ? 'go' : '', bt, D ? 'Continue' : 'Garage'); g.onclick = () => { shut(); home(); };
  }
  function shut() { on = false; rs.className = ''; document.body.classList.remove('res-on'); }
  function home() { lscr = 'home'; garage = true; run = false; tab = 'Studio'; note = ''; show(); ui(); }

  // ---- pause --------------------------------------------------------------------------------
  const h1 = $m.querySelector('h1'), sub = el('div', 'pzs'); h1.after(sub);
  const add = (t, f, c) => { const b = el('button', 'pzb ' + (c || ''), $m, t); b.onclick = f; return b; };
  const again = add('Restart race', () => { $m.classList.remove('pz'); reset(); document.getElementById('go').click(); });
  add('Settings', () => { $m.classList.add('set'); $m.scrollTop = 0; });
  const quit = add('Leave to garage', () => { $m.classList.remove('pz'); if (battle()) { if (online() && !window.arena.over) { privateMatch.send({ t: 'leave' }); privateMatch.state.room = null; } return window.arena.leave(); }      // out of the battle is out of the room, or the rivals would wait for a lead that is gone
    if (online()) privateMatch.send({ t: 'leave' }); garage = true; lscr = 'home'; ui(); });
  add('Back to the match', () => { document.getElementById('go').click(); }, 'pzx lv'); const toMenu = add('Back to pause menu', () => { $m.classList.remove('set'); }, 'pzx');
  const pz = el('button', '', stage); pz.id = 'pz'; pz.setAttribute('aria-label', 'Pause'); pz.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.200"/><path d="M19.400 15a1.650 1.650 0 0 0 .33 1.820l.06.06a2 2 0 1 1-2.830 2.830l-.06-.06a1.650 1.650 0 0 0-2.800 1.170V21a2 2 0 0 1-4 0v-.09a1.650 1.650 0 0 0-2.900-1.180l-.06.06a2 2 0 1 1-2.830-2.830l.06-.06A1.650 1.650 0 0 0 3.090 14H3a2 2 0 0 1 0-4h.09a1.650 1.650 0 0 0 1.180-2.900l-.06-.06a2 2 0 1 1 2.830-2.830l.06.06A1.650 1.650 0 0 0 10 3.090V3a2 2 0 0 1 4 0v.09a1.650 1.650 0 0 0 2.900 1.180l.06-.06a2 2 0 1 1 2.830 2.830l-.06.06A1.650 1.650 0 0 0 20.910 10H21a2 2 0 0 1 0 4h-.09a1.650 1.650 0 0 0-1.510 1z"/></svg>';
  // Riftfall cannot be paused, so there the button is a gear and goes straight to the settings while the match runs on.
  pz.onclick = (e) => { e.stopPropagation(); pz.blur(); if (!run) return; const r = rift(); pause(); if (r) { menu(); $m.classList.add('set'); $m.scrollTop = 0; } };
  const rift = () => !!(window.RIFTFALL && RIFTFALL.on), put = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function menu() {                                            // #m is showing over a race
    if (rift()) { const [a, b, c] = RIFTFALL.words; $m.classList.add('live'); if (!$m.classList.contains('pz')) $m.classList.remove('set'); $m.classList.add('pz'); again.classList.add('no'); put(h1, a); put(sub, b); put(quit, c); put(toMenu, 'Leave the match'); return; }      // nothing stands still behind this one
    if (!$m.classList.contains('pz')) {
      $m.classList.add('pz'); $m.classList.remove('set'); h1.textContent = 'PAUSED'; toMenu.textContent = 'Back to pause menu';
      again.classList.toggle('no', battle() || online()); quit.textContent = battle() ? 'Leave the arena' : 'Leave to garage';
      sub.textContent = online() ? '' : battle() ? 'Stadium Battle' : window.MODES && MODES.on ? MODES.sub() : `Lap ${Math.min(lapN, LAPS)} of ${LAPS}  ·  Position ${rank()} of ${bots.length + 1}`;
    }
  }

  // ---- Settings in groups -------------------------------------------------------------------
  const GROUPS = [['DRIVING', /^(Controls|Gearbox|Assists|Start cer)/], ['PICTURE', /^(Graphics|Frame rate|Effects|Car entrance)/], ['SOUND AND VOICES', /^(Sound:|Voice|Announcer|Coach|Subtitles)/], ['PHONE', /^Rival calls/], ['MORE', /./]];
  // Sliders: the group each stands in, its name, lowest, highest, step, how to read it (null: not there) and how to set it.
  const SLIDE = [
    ['DRIVING', 'Steering sensitivity', 50, 200, 5, () => window.CONTROLS && CONTROLS.cfg ? CONTROLS.cfg.sens : null, (n) => { CONTROLS.cfg.sens = n; CONTROLS.save(); }],
    ['SOUND AND VOICES', 'Lobby music', 0, 100, 5, () => window.TUNES ? TUNES.vol : null, (n) => TUNES.set(n)],
    ['PICTURE', 'Headlight brightness', 0, 200, 10, () => window.LAMPS ? LAMPS.value : null, (n) => { LAMPS.set(n); peek(true); }],
  ];
  let sorted = 0, peekT = 0; const slid = [];
  // Changing the headlights over a paused race: the page clears until the finger lifts, so the road can be seen.
  function peek(on) { clearTimeout(peekT); if (on) { if (!garage && !rift()) $m.classList.add('peek'); } else peekT = setTimeout(() => $m.classList.remove('peek'), 500); }
  function slider(k) {
    const [, name, lo, hi, by, get, set] = SLIDE[k], n = get(); if (n == null) return null; let s = slid[k];
    if (!s) {
      s = slid[k] = el('label', 'sld'); el('span', '', s, name); const i = s.i = el('input', '', s); s.o = el('b', '', s); i.type = 'range'; i.min = lo; i.max = hi; i.step = by;
      i.oninput = () => { set(+i.value); s.o.textContent = i.value + '%'; }; i.onchange = () => peek(false);
    }
    if (+s.i.value !== n || !s.o.textContent) { s.i.value = n; s.o.textContent = n + '%'; }
    return s;
  }
  function sort() {
    const bs = [...$m.children].filter((b) => b.tagName === 'BUTTON' && b.id !== 'go' && !/\b(gbk|pzb)\b/.test(b.className)); if (bs.length === sorted) return; sorted = bs.length;
    $m.querySelectorAll('.gh').forEach((e) => e.remove()); const left = new Set(bs);
    for (const [name, re] of GROUPS) { const L = [...left].filter((b) => re.test(b.textContent)); if (!L.length) continue; el('div', 'gh', $m, name); SLIDE.forEach((q, k) => { const s = q[0] === name && slider(k); if (s) $m.appendChild(s); }); for (const b of L) { left.delete(b); $m.appendChild(b); } }
    const s = $m.querySelector('small'); if (s) $m.appendChild(s);
  }

  // ---- every frame, just before drawing -----------------------------------------------------
  function frame(dt) {
    if (!garage && !battle()) watchLaps();
    if (done && !was && !garage && !battle() && (!online() || window.GUNGRID && GUNGRID.playing)) { $m.style.display = 'none'; results(); }
    was = done;
    if (on) {
      if (garage || run || !done) shut();
      else {
        $m.style.display = 'none'; ang += dt * .22; const a = car.rotation.y + .7 + ang, c = car.position;
        cam.position.set(c.x + Math.sin(a) * 6.4, c.y + 1.75, c.z + Math.cos(a) * 6.4); cam.lookAt(c.x, c.y + .75, c.z);
        cam.updateMatrixWorld(); const r = new THREE.Vector3(-2.2, 0, 0).applyQuaternion(cam.quaternion); cam.position.add(r);     // car sits right of the panel
        for (const b of bots) if (b.g.position.distanceToSquared(cam.position) < 40) b.g.visible = false;       // never park a rival in front of the lens
        const p = rs.pay; if (p && p.D && p.D.won && !settled) { settled = 1; p.say.textContent = `coins, and +${p.D.win.toLocaleString()} for the challenge`; }
      }
    }
    const show2 = run && !garage && (!done || rift()) && $m.style.display !== 'flex' ? 'block' : 'none'; if (pz.style.display !== show2) pz.style.display = show2;
    if (!garage && !on && $m.style.display === 'flex' && !done) menu(); else if ($m.classList.contains('pz') && (garage || $m.style.display === 'none')) { $m.classList.remove('pz', 'live'); if (!garage) $m.classList.remove('set'); }
    if (pz.dataset.r !== String(rift())) { pz.dataset.r = rift(); pz.setAttribute('aria-label', rift() ? 'Settings' : 'Pause'); }
    if ($m.classList.contains('set')) { sort(); slid.forEach((s, k) => slider(k)); }
  }
  // ---- the phone's back button: one step back, wherever the player is. False when there is nowhere left to go.
  const seen = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
  const WAY = /^(close|back|done|cancel|hide|not now|\u2715|\u00d7)$/i;
  function back() {
    const pages = [...stage.querySelectorAll('.mpage,#coSet,#ctl,#pm,#grPick,#coBook,#arintro,#rep,#entry')].filter(seen).sort((a, b) => (+getComputedStyle(b).zIndex || 0) - (+getComputedStyle(a).zIndex || 0));
    if (pages.length) { const p = pages[0], b = [...p.querySelectorAll('button')].find((q) => seen(q) && (WAY.test(q.textContent.trim()) || WAY.test(q.getAttribute('aria-label') || ''))); if (b) b.click(); else if (p.id === 'pm') { const l = [...p.querySelectorAll('button')].find((q) => /^Leave match$/.test(q.textContent)); if (l) l.click(); else privateMatch.close(); } else p.style.display = 'none'; return true; }
    if (on) { shut(); home(); return true; }
    if (garage) { if (lscr === 'home') return false; go2('home'); return true; }
    if ($m.style.display === 'flex') { if ($m.classList.contains('set')) $m.classList.remove('set'); else document.getElementById('go').click(); return true; }
    if (run) { pause(); return true; }
    return false;
  }
  window.polish = { frame, back, leave() { shut(); home(); }, get results() { return on; } };
})();
