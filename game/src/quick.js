// Find a match: strangers of about the same strength, put together by the server (server/match.js) with the sums in
// shared/fair.js. A setup that is far better than the player's level sometimes means drivers of higher levels, and the same
// goes for the rivals of a circuit race, a gun race and the arena (LEVEL.field in level.js). Nobody there? Race the rivals.
// Exposes window.QUICK {open, draw, room, next, stop, over, me, rate}.
(() => {
  const PM = window.privateMatch, F = window.FAIRDATA; if (!PM || !F) return;
  const M = PM.state, E = PM.E, KINDS = [['versus', 'Race', 'Circuit Race', 'First across the line'], ['gunrace', 'Gun race', 'Gun Race', 'Guns on every car'], ['battle', 'Battle', 'Stadium Battle', 'Most knockouts wins']], EVERY = 3000, LONG = 20;
  let modes = String(load('apex-quick') || 'versus').split(',').filter((m) => KINDS.some((k) => k[0] === m)), form = +(load('apex-form') || 0) || 0, looking = false, from = 0, told = 0, poll = 0, goT = 0, lan = false, line = null, extra = null, round = 0; if (!modes.length) modes = ['versus'];
  const css = document.createElement('style'); css.textContent = `#pm .qk{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}
#pm .qk button{position:relative;height:96px;padding:0;border:2px solid #ffffff2c;border-radius:10px;background:linear-gradient(160deg,#4a4c52,#1d1e20);background-size:cover;background-position:center;color:#fff;text-align:left;overflow:hidden}#pm .qk button.on{border-color:#fff}
#pm .qk span{position:absolute;left:0;right:0;bottom:0;padding:16px 9px 7px;background:linear-gradient(0deg,#0b0c0dee,#0b0c0d00);font-weight:800;font-size:14px;line-height:1.15}#pm .qk small{display:block;font-weight:500;font-size:10px;opacity:.8;letter-spacing:0;margin-top:2px}
#pm .qk i{position:absolute;right:7px;top:7px;width:20px;height:20px;line-height:19px;border-radius:5px;border:1.5px solid #ffffffb0;background:#0b0c0d99;text-align:center;font-style:normal;font-size:13px;box-sizing:border-box}#pm .qk .on i{background:#d6201f;border-color:#d6201f}`; document.head.appendChild(css);
  /** What the server is told about this player. */
  const me = () => ({ lvl: window.LEVEL ? LEVEL.n : 1, up: Object.assign({}, UP), car: curCar, arms: window.ARMS ? ARMS.st.w.length - 1 + ARMS.st.s.length : 0, myth: window.MYTHIC ? Math.max(0, ...Object.values(MYTHIC.st.lv)) : 0, form });
  const rate = (guns) => F.rate(me(), guns), secs = () => Math.floor((Date.now() - from) / 1000);
  const any = (n) => Math.random() * n | 0, ask = () => PM.send({ t: 'find', modes, map: any(MAPS.length), arena: any(window.ARENAS ? ARENAS.LIST.length : 1), v: GHOST.V, me: me() });

  function open() { if (M.room && !M.room.quick) return PM.open(); M.quick = true; M.err = ''; if (!M.room) M.screen = 'quick'; lan = PM.lan(); if (lan) PM.redial(false); PM.open(); }
  function look() {
    if (looking) return; looking = true; from = Date.now(); told = 0; M.err = ''; M.screen = 'quick'; PM.draw();
    PM.connect().then(() => { if (!looking) return; PM.hello(); ask(); clearInterval(poll); poll = setInterval(() => { if (looking && !(M.room && M.room.round)) ask(); }, EVERY); }).catch(() => { looking = false; PM.draw(); });
  }
  function halt() { looking = false; clearInterval(poll); clearInterval(goT); goT = 0; if (M.room && M.room.quick) PM.send({ t: 'leave' }); }
  /** Stop looking, or leave the match, and stay on this page. */
  function stop() { halt(); M.screen = 'quick'; M.err = ''; PM.draw(); }
  function close() { halt(); M.quick = false; M.screen = 'home'; M.err = ''; PM.close(); if (lan) { lan = false; PM.redial(true); } }
  function next() { halt(); setTimeout(look, 0); }
  /** The room has changed (match.js): somebody came or left, or the countdown moved. */
  function room(r) {
    if (!r || !r.quick) return; if (r.round) { looking = false; clearInterval(poll); clearInterval(goT); goT = 0; return; }
    if (r.quick.go && !goT) { shot && typeof shot === 'function' && snd && shot('gear', .5); goT = setInterval(tick, 200); } else if (!r.quick.go && goT) { clearInterval(goT); goT = 0; }
  }
  /** Anybody's game may say that the time is up; each waits a little longer than the one before, so one message is enough. */
  function tick() {
    const r = M.room, now = Date.now(); if (!r || !r.quick || r.round || !r.quick.go) { clearInterval(goT); goT = 0; return; }
    const at = r.quick.go - M.offset, i = Math.max(0, r.players.findIndex((p) => p.id === M.id)); if (now > at + i * 300 && now - told > 1200) { told = now; PM.send({ t: 'go' }); } say();
  }
  /** After a match: how it went moves this player a little up or down for the next one. */
  function over(place, of) { if (!M.room || !M.room.quick || round === M.room.code) return; round = M.room.code; form = F.after(form, place, of); save('apex-form', String(form)); }

  /** The rivals, when nobody is there: the same strength the search was for. */
  function rivals() {
    const m = modes[any(modes.length)]; close(); if (m === 'gunrace') return gunRace.pick(); if (m === 'battle') return arenaIntro();
    setMode(false); mb.textContent = 'Mode: Circuit Race'; const i = Math.random() * MAPS.length | 0; if (i !== MODES.mapNow()) loadMap(i); setTimeout(() => startRace(), 30);
  }
  function say() {
    if (!line || !line.isConnected) return; const r = M.room, left = r && r.quick && r.quick.go ? Math.max(0, Math.ceil((r.quick.go - M.offset - Date.now()) / 1000)) : 0;
    line.textContent = r && r.quick && r.quick.go ? left ? `Starts in ${left}` : 'Starting…' : looking ? `Looking for Riftborn… ${secs()} s` : ''; if (extra) extra.style.display = looking && !(r && r.quick && r.quick.go) && secs() >= LONG ? '' : 'none';
  }
  setInterval(say, 500);

  function draw(box, err) {
    const r = M.room && M.room.quick ? M.room : null, q = rate(!modes.includes('versus')), up = q.over >= 2, met = !!r && r.players.length > 1;
    line = E('div', { style: 'font-weight:800;font-size:20px;margin:2px 0 10px;font-variant-numeric:tabular-nums' });
    extra = E('div', { style: 'margin-top:12px;display:none' }, [E('p', { text: 'Nobody else is looking right now. You can keep waiting, or race the rivals.', style: 'margin:0 0 8px' }), E('button', { class: 'ghost', text: 'Play against the rivals', on: { click: rivals } })]);
    const name = E('input', { value: PM.name(), maxlength: 12, style: 'width:150px', 'aria-label': 'Your name' }); name.addEventListener('keydown', (e) => e.stopPropagation()); name.addEventListener('change', () => { save('apex-name', name.value.toUpperCase().slice(0, 12)); if (M.ws) PM.hello(); });
    const card = E('div', { class: 'card' }, [
      E('b', { text: 'YOUR STRENGTH' }), E('div', { style: 'display:flex;gap:18px;margin:8px 0 10px' }, [[q.lvl, 'YOUR LEVEL'], [Math.max(1, Math.round(q.power)), 'YOU RACE LIKE']].map(([n, t], k) => E('div', {}, [E('div', { text: String(n), style: 'font:900 34px Inter,system-ui,sans-serif;font-style:italic;line-height:1' + (k && up ? ';color:#ff5a4d' : '') }), E('div', { text: t, style: 'font-size:10px;letter-spacing:.08em;opacity:.7;margin-top:3px' })]))),
      E('p', { text: up ? 'Your setup is stronger than most at your level, so some of your matches are with higher levels. Not all of them.' : q.over <= -2 ? 'Your car has less on it than most at your level, so you meet Riftborn a little lower. Upgrades change that.' : 'You meet Riftborn of about your level. A stronger car means some matches with higher levels.', style: 'margin:0' })]);
    // Tick as many as you like: the one that fills first is the one you get.
    const tiles = E('div', { class: 'qk' }, KINDS.map(([v, t, pic, sub]) => { const on = modes.includes(v); return E('button', { class: on ? 'on' : '', 'aria-pressed': on, style: window.EVENTPIC ? EVENTPIC(pic) : null, on: { click: () => { modes = on ? modes.filter((m) => m !== v) : [...modes, v]; if (!modes.length) modes = [v]; save('apex-quick', modes.join()); PM.draw(); } } }, [E('i', { text: on ? '✓' : '' }), E('span', { html: `${t}<small>${sub}</small>` })]); }));
    const who = r ? r.players.map((p) => E('div', { class: 'pl', html: `<b style="margin:0">${PM.esc(p.name)}</b> <small>${PM.esc(PM.car(p.car))}</small>${PM.pill(p.rep)}${p.id === M.id ? ' <small>(you)</small>' : ''}<span class="tag2" style="white-space:nowrap">LEVEL ${p.lv | 0}${p.up ? ' ▲' : ''}</span>` })) : [];
    const right = E('div', { class: 'card', style: 'flex:2 1 380px' }, r || looking ? [line, ...who, met ? E('p', { text: `${KINDS.find((k) => k[0] === r.mode)[1]}, ${PM.place(r)}${r.players.some((p) => p.up) ? '. ▲ is a strong setup, playing above its level' : ''}.`, style: 'margin:8px 0 0' }) : null, extra, E('button', { class: 'ghost', text: met ? 'Leave' : 'Stop looking', style: 'margin-top:12px', on: { click: stop } })]
      : [E('b', { text: 'WHAT DO YOU WANT TO PLAY?' }), E('p', { text: 'Tick more than one and you get whichever fills first.', style: 'margin:0 0 10px' }), tiles, E('div', { class: 'row', style: 'align-items:center;margin-bottom:14px;gap:10px' }, [E('span', { text: 'Your name', style: 'opacity:.7;font-size:13px' }), name]), E('button', { text: 'Find a match', style: 'font-size:15px;padding:12px 22px', on: { click: look } }), M.err ? E('button', { class: 'ghost', text: 'Play against the rivals', style: 'margin-left:8px', on: { click: rivals } }) : null]);
    box.append(E('h2', { text: 'FIND A MATCH' }), E('div', { class: 'sub', text: 'Real Riftborn, about as strong as you. Two to four in a match, and it starts by itself.' }), E('div', { class: 'row' }, [card, right]), err, E('div', { style: 'margin-top:8px' }, [E('button', { class: 'ghost', text: 'Close', on: { click: close } })])); say();
  }
  if (window.MODES) { MODES.groups.Rivals.unshift('Find a Match'); MODES.extra.push(() => ['Find a Match', 'Real Riftborn, matched by level and by how strong your setup is.', '2 TO 4 RIFTBORN  |  ONLINE', open]); }
  window.QUICK = { open, draw, room, next, stop, over, me, rate, get form() { return form; }, get looking() { return looking; } };
})();
