/* Race Entry: pick an event from cards showing the real track outline, laps, field size, length and your
   best time. Opens from Quick Play and the Map button. Records your best finishing time per track.
   Uses the game's globals: MAPS, P (Coastline points), loadMap, startRace, LAPS, bots, duel, run, done, time, tm, wx. */
(function () {
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, val) => { try { localStorage.setItem(k, val); } catch (e) {} }
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // Coastline's points live in the game's P until another map is loaded; keep a copy now.
  const coast = typeof P !== 'undefined' && P.length ? P.map(p => [p.x, p.z]) : [];

  // Card art per track: sky gradient, accent, class tag, a line of character.
  const ART = [
    { sky: ['#f7b267', '#3a6f8f', '#0b2236'], acc: '#ffd18a', cls: 'GT · CIRCUIT', sub: 'Coastal Paradise', tag: 'Fast sweepers by the sea' },
    { sky: ['#ffcf8a', '#c4622d', '#2a1208'], acc: '#ffb35c', cls: 'SPEEDWAY', sub: 'Mesa Desert Oval', tag: 'Flat out, banked, unforgiving' },
    { sky: ['#e8f3ff', '#6d93c4', '#14233b'], acc: '#cfe6ff', cls: 'MOUNTAIN', sub: 'Alpine Pass', tag: 'Hairpins, drops and thin air' },
    { sky: ['#ff4fd8', '#3b1a6b', '#07040f'], acc: '#ff7be5', cls: 'STREET', sub: 'Tokyo Night Circuit', tag: 'Walls close, lights brighter' },
    { sky: ['#b7e08a', '#2f6a3a', '#08170d'], acc: '#a8f08a', cls: 'RALLY', sub: 'Redwood Forest Stage', tag: 'Gravel, roots and tall trees' },
    { sky: ['#c9b9a6', '#6b5a57', '#15161f'], acc: '#ffd9a0', cls: 'INDUSTRIAL', sub: 'Freight Yard Circuit', tag: 'A shortcut over the trains' },
    { sky: ['#ff9a5a', '#a4502f', '#1f0f18'], acc: '#ffd27a', cls: 'DESERT', sub: 'Sunset Desert Circuit', tag: 'Straight through a giant pyramid' }
  ];
  const TIMES = ['Day', 'Dusk', 'Night'];

  const points = i => MAPS[i] && MAPS[i].pts ? MAPS[i].pts.map(p => [p[0], p[2]]) : coast;
  function lengthKm(pts) {
    let s = 0;
    for (let k = 0; k < pts.length; k++) { const a = pts[k], b = pts[(k + 1) % pts.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); }
    return s / 1000;
  }
  function outline(pts, W, H, pad) {
    if (!pts.length) return '';
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const k = Math.min((W - 2 * pad) / (x1 - x0 || 1), (H - 2 * pad) / (z1 - z0 || 1));
    const ox = (W - (x1 - x0) * k) / 2, oz = (H - (z1 - z0) * k) / 2;
    const step = Math.max(1, Math.floor(pts.length / 240));
    let d = '';
    for (let n = 0; n < pts.length; n += step) {
      const [x, z] = pts[n];
      d += (n ? 'L' : 'M') + ((x - x0) * k + ox).toFixed(1) + ' ' + ((z - z0) * k + oz).toFixed(1);
    }
    const [sx, sz] = pts[0];
    return { d: d + 'Z', start: [((sx - x0) * k + ox).toFixed(1), ((sz - z0) * k + oz).toFixed(1)] };
  }
  const fmt = s => s == null ? '--' : `${Math.floor(s / 60)}:${(s % 60).toFixed(3).padStart(6, '0')}`;
  const bests = () => { try { return JSON.parse(store.get('apex-best') || '{}'); } catch (e) { return {}; } };
  const current = () => +(store.get('apex-map') || 0);

  // ---- styles -----------------------------------------------------------------------------
  const st = document.createElement('style');
  st.textContent = `
    #entry{position:absolute;inset:0;z-index:70;display:none;flex-direction:column;color:#fff;
      background:radial-gradient(120% 90% at 70% 0%,#2a2f3a 0%,#0c0f14 55%,#07090c 100%);font-family:inherit}
    #entry .hd{display:flex;align-items:center;gap:12px;padding:calc(14px + var(--t)) calc(22px + var(--r)) 6px calc(22px + var(--l))}
    #entry .hd .ic{width:34px;height:34px;border-radius:50%;background:#fff;color:#0b1220;display:grid;place-items:center;font-size:17px}
    #entry .hd h2{margin:0;font-size:17px;font-weight:600;letter-spacing:.3px}
    #entry .hd .x{margin-left:auto;padding:8px 16px;border-radius:8px}
    #entry .row{flex:1;display:flex;gap:16px;overflow-x:auto;padding:14px calc(22px + var(--r)) 18px calc(22px + var(--l));align-items:center;scroll-snap-type:x mandatory}
    #entry .card{flex:0 0 min(300px,78vw);height:min(470px,82%);display:flex;flex-direction:column;border-radius:6px;overflow:hidden;cursor:pointer;
      background:#15181e;outline:2px solid transparent;transition:transform .15s,outline-color .15s;scroll-snap-align:center;box-shadow:0 12px 40px #0009}
    #entry .card:hover,#entry .card.sel{outline-color:#fff;transform:translateY(-3px)}
    #entry .art{position:relative;flex:1.35;min-height:0;overflow:hidden}
    #entry .art svg{position:absolute;inset:0;width:100%;height:100%}
    #entry .cls{position:absolute;right:12px;top:10px;font-weight:900;font-style:italic;font-size:14px;letter-spacing:.5px}
    #entry .big{position:absolute;left:14px;bottom:30px;font-size:34px;font-weight:900;font-style:italic;letter-spacing:-.5px;line-height:1;text-shadow:0 2px 14px #0008}
    #entry .sub{position:absolute;left:15px;bottom:12px;font-size:12px;opacity:.9}
    #entry .mid{display:flex;justify-content:space-between;align-items:flex-end;padding:10px 14px;border-bottom:1px solid #ffffff14}
    #entry .mid small{display:block;font-size:10px;opacity:.6}
    #entry .mid b{font-size:13px;font-weight:600}
    #entry .mid .go{font-size:24px;font-weight:300;letter-spacing:.5px}
    #entry .stats{display:grid;grid-template-columns:repeat(4,1fr)}
    #entry .stats div{padding:9px 10px 11px;border-right:1px solid #ffffff14}
    #entry .stats div:last-child{border-right:0;background:#ffffff08}
    #entry .stats small{display:block;font-size:10px;opacity:.6;white-space:nowrap}
    #entry .stats b{display:block;font-size:15px;font-weight:600;margin-top:3px;white-space:nowrap}
    #entry .stats .best b{color:#7cc6ff}
    #entry .ft{padding:8px calc(22px + var(--r)) calc(10px + var(--b)) calc(22px + var(--l));font-size:12px;opacity:.75;border-top:1px solid #ffffff12;
      white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    /* A phone on its side: the card takes the whole height, so the track picture keeps its room. */
    #entry{container-type:size}
    @container (max-height:460px){
      #entry .hd{padding-top:calc(8px + var(--t));padding-bottom:0}
      #entry .row{padding-top:8px;padding-bottom:calc(12px + var(--b))}
      #entry .card{height:100%}
      #entry .ft{display:none}
      #entry .big{font-size:26px;bottom:26px}
      #entry .sub{bottom:9px;font-size:11px}
      #entry .mid{padding:6px 14px}
      #entry .mid .go{font-size:20px}
      #entry .stats div{padding:5px 10px 7px}
      #entry .stats b{font-size:13px;margin-top:1px}
    }`;
  document.head.appendChild(st);

  const root = document.createElement('div'); root.id = 'entry';
  document.getElementById('stage').appendChild(root);

  function card(i) {
    const m = MAPS[i], a = ART[i] || ART[0], pts = points(i);
    const o = outline(pts, 300, 230, 34), id = 'g' + i;
    const tod = m.tm != null ? TIMES[m.tm] : TIMES[typeof tm === 'number' ? tm : 0];
    const best = bests()[i];
    const cars = (typeof duel !== 'undefined' && duel) ? 2 : 6;
    const big = m.n.split(' ')[0].toUpperCase();
    return `<div class="card" data-i="${i}" tabindex="0">
      <div class="art">
        <svg viewBox="0 0 300 230" preserveAspectRatio="xMidYMid slice">
          <defs><linearGradient id="${id}" x1="0" y1="0" x2=".35" y2="1">
            <stop offset="0" stop-color="${a.sky[0]}"/><stop offset=".55" stop-color="${a.sky[1]}"/><stop offset="1" stop-color="${a.sky[2]}"/></linearGradient>
            <filter id="${id}f"><feGaussianBlur stdDeviation="3"/></filter></defs>
          <rect width="300" height="230" fill="url(#${id})"/>
          <path d="M-20 200 L320 150 L320 240 L-20 240Z" fill="#000" opacity=".28"/>
          <path d="M-20 222 L320 182" stroke="${a.acc}" stroke-width="1" opacity=".35"/>
          ${o ? `<path d="${o.d}" fill="none" stroke="${a.acc}" stroke-width="7" opacity=".55" filter="url(#${id}f)"/>
          <path d="${o.d}" fill="none" stroke="#fff" stroke-width="3.2" stroke-linejoin="round"/>
          <circle cx="${o.start[0]}" cy="${o.start[1]}" r="4.5" fill="${a.acc}" stroke="#000" stroke-width="1.5"/>` : ''}
        </svg>
        <div class="cls">▚ ${esc(a.cls)}</div>
        <div class="big">${esc(big)}</div>
        <div class="sub">${esc(m.n)} · ${esc(a.sub)}</div>
      </div>
      <div class="mid"><div><small>${esc(tod)} · ${esc(a.tag)}</small><b>Grid of ${cars}, rolling rivals</b></div><div class="go">START ›</div></div>
      <div class="stats">
        <div><small>Laps</small><b>${typeof LAPS === 'number' ? LAPS : 3}</b></div>
        <div><small>Cars</small><b>${cars}</b></div>
        <div><small>Length</small><b>${pts.length ? lengthKm(pts).toFixed(2) + ' km' : '--'}</b></div>
        <div class="best"><small>Your best</small><b>${fmt(best)}</b></div>
      </div></div>`;
  }

  function open() {
    const calls = window.callout && window.callout.state;
    const callTxt = calls ? (calls.mode === 'off' ? 'Rival calls are off.' : 'Rival calls are on: the driver nearest you may phone mid-race. Call their bluff, or bring it.') : '';
    root.innerHTML = `<div class="hd"><div class="ic">🏆</div><h2>Race Entry</h2><button class="x">Back</button></div>
      <div class="row">${MAPS.map((m, i) => card(i)).join('')}</div>
      <div class="ft">${esc(callTxt)} &nbsp; Best times are your fastest finish in Circuit Race on this device.</div>`;
    root.style.display = 'flex';
    root.querySelector('.x').onclick = close;
    const cur = current();
    root.querySelectorAll('.card').forEach(c => {
      const i = +c.dataset.i;
      if (i === cur) { c.classList.add('sel'); setTimeout(() => c.scrollIntoView({ inline: 'center', block: 'nearest' }), 0); }
      c.onclick = () => enter(i);
      c.onkeydown = e => { if (e.key === 'Enter') enter(i); };
    });
  }
  function close() { root.style.display = 'none'; }
  function enter(i) {
    close();
    if (i !== current()) loadMap(i);
    setTimeout(() => startRace(), 30);
  }
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.style.display === 'flex') { e.stopPropagation(); close(); } }, true);

  // Quick Play and the Map button open Race Entry instead of starting straight away.
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button');
    if (!b || root.contains(b)) return;
    const t = b.textContent.trim();
    if (t === 'QUICK PLAY' || /^Map: /.test(t)) { e.stopPropagation(); e.preventDefault(); open(); }
  }, true);

  // ---- best times ----------------------------------------------------------------------------
  let wasDone = true;
  (function watch() {
    if (typeof done !== 'undefined') {
      if (done && !wasDone && !(window.MODES && MODES.on) && typeof time === 'number' && time > 10 && !(typeof duel !== 'undefined' && duel)) {
        const b = bests(), i = current();
        if (b[i] == null || time < b[i]) { b[i] = +time.toFixed(3); store.set('apex-best', JSON.stringify(b)); }
      }
      wasDone = !!done;
    }
    requestAnimationFrame(watch);
  })();

  window.raceEntry = { open, close };
})();
