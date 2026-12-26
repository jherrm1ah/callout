// Private match: race a friend with a code.
// Create a match, send the code (or the link), your friend joins, the host
// picks the circuit and starts, and both games count down to the same GO.
//   Versus: you against your friend (and anyone else in the room).
//   Police Chase: one runs, the others drive the police cars (duo.js).
//   Team:   you and your friend against the rivals. If either of you
//           takes the win, the team wins. If a rival wins, the team loses.
// Each game drives its own car and shows the others from live positions. In
// Team mode the host's game drives the rivals and streams them, so everyone
// races the same field.
(() => {
  if (typeof startRace !== 'function' || typeof ALL === 'undefined') return;
  const $$ = (id) => document.getElementById(id);
  const stage = $$('stage');
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

  // ---------------------------------------------------------------- styles and shell
  const css = document.createElement('style');
  css.textContent = `
#pm{position:absolute;inset:0;z-index:46;display:none;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 30%,#202123cc,#08090af2);color:#f2f3f5;font-family:Inter,system-ui,sans-serif}
#pm .box{width:min(860px,94%);max-height:94%;overflow:auto;padding:22px 24px;border-radius:16px;background:#121314e6;border:1px solid #ffffff1c;box-shadow:0 20px 60px #0009}
#pm h2{margin:0 0 4px;font:800 26px Inter,system-ui,sans-serif;letter-spacing:.04em}
#pm .box{position:relative}#pm .shut{position:absolute;right:20px;top:18px}
#pm .sub{opacity:.7;font-size:13px;margin-bottom:16px}
#pm .row{display:flex;gap:14px;flex-wrap:wrap}
#pm .card{flex:1 1 240px;padding:16px;border-radius:12px;background:#ffffff0a;border:1px solid #ffffff18}
#pm .card b{display:block;font-size:18px;margin-bottom:4px;letter-spacing:.06em}
#pm .card p{margin:0 0 12px;font-size:13px;opacity:.75;line-height:1.45}
#pm button{padding:10px 16px;border-radius:9px;border:1px solid #ffffff30;background:#fff;color:#121314;font:700 13px Inter,system-ui,sans-serif;letter-spacing:.05em;cursor:pointer}
#pm button.ghost{background:#ffffff14;color:#fff}
#pm button:disabled{opacity:.4;cursor:default}
#pm input{padding:10px 12px;border-radius:9px;border:1px solid #ffffff30;background:#00000055;color:#fff;font:700 15px Inter,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;width:140px}
#pm .code{font:800 46px ui-monospace,Menlo,monospace;letter-spacing:.28em;padding:8px 16px;border-radius:12px;background:#000a;border:1px solid #ffffff22;display:inline-block}
#pm .pl{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:9px;background:#ffffff0a;margin:6px 0}
#pm .pl small{opacity:.65}
#pm .tag2{font-size:10px;padding:2px 6px;border-radius:5px;background:#fff;color:#121314;font-weight:800;margin-left:auto}
#pm .err{color:#ff8a7a;font-size:13px;min-height:18px;margin-top:10px}
#pm .seg{display:inline-flex;flex-wrap:wrap;border-radius:9px;overflow:hidden;border:1px solid #ffffff30}
#pm .seg button{border:0;border-radius:0;background:#ffffff08;color:#fff}
#pm .seg button.on{background:#fff;color:#121314}
#pm .big{font:900 54px Inter,system-ui,sans-serif;letter-spacing:.06em;margin:4px 0 8px}
#pmx{position:absolute;top:calc(10px + var(--t));left:50%;transform:translateX(-50%);z-index:12;padding:6px 12px;border-radius:8px;background:#121314c8;font:600 12px Inter,system-ui,sans-serif;color:#f2f3f5;pointer-events:none;display:none;margin-top:52px}
`;
  document.head.appendChild(css);
  const pm = document.createElement('div'); pm.id = 'pm'; stage.appendChild(pm);
  const bar = document.createElement('div'); bar.id = 'pmx'; stage.appendChild(bar);
  const E = (tag, attrs, kids) => { const e = document.createElement(tag); for (const k in attrs || {}) { if (attrs[k] == null) continue; if (k === 'on') for (const ev in attrs.on) e.addEventListener(ev, attrs.on[ev]); else if (k === 'text') e.textContent = attrs.text; else if (k === 'html') e.innerHTML = attrs.html; else e.setAttribute(k, attrs[k]); } for (const c of kids || []) if (c) e.appendChild(c); return e; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // ---------------------------------------------------------------- state
  const M = { ws: null, id: null, key: null, back: null, unsent: [], room: null, offset: 0, rtt: 1e9, screen: 'home', err: '', active: false, starting: false,
    members: [], meIdx: 0, net: new Map(), ai: [], fins: new Map(), ko: new Map(), result: null, saved: null, runner: null, runs: new Map(), said: 0, sendT: 0, wasDone: false, outcome: null };
  const who = (id) => ((M.room && M.room.players.find((p) => p.id === id)) || {}).name || 'Your friend';
  const carName = (id) => (typeof CN !== 'undefined' && CN[id]) || id;
  const mapName = (i) => (typeof MAPS !== 'undefined' && MAPS[i] && MAPS[i].n) || 'Coastline';
  const myName = () => store.get('apex-name') || 'RIFTBORN', face = () => window.AVATAR ? AVATAR.mine() : undefined, wears = () => window.SUITS && window.DRIVERS ? SUITS.D.look(`${DRIVERS.me.sel}.${SUITS.st.on}`) : undefined;      // lk: what the others see on foot
  const currentMap = () => +(store.get('apex-map') || 0);
  const arenas = () => (window.ARENAS && window.ARENAS.LIST) || [{ n: 'Apex Arena', d: '' }], arenaOf = (i) => arenas()[(i | 0) % arenas().length];
  const isBattle = (m) => m === 'battle' || m === 'teambattle';
  const MODE = { versus: 'VERSUS', team: 'TEAM', battle: 'BATTLE', teambattle: 'TEAM BATTLE', gunrace: 'GUN RACE', cashrun: 'CASH RUN', chase: 'POLICE CHASE' }, PICT = { gunrace: 'Gun Race', chase: 'Police Chase' }, isCash = () => !!M.room && M.room.mode === 'cashrun', isGun = () => !!M.room && M.room.mode === 'gunrace', isChase = () => !!M.room && M.room.mode === 'chase', placeName = (r) => isBattle(r.mode) ? arenaOf(r.map).n : r.mode === 'chase' ? 'Night City' : mapName(r.map), modeName = (m) => MODE[m] || 'VERSUS';

  // ---------------------------------------------------------------- connection
  // The server may ask us to move to a new connection (hosts limit how long one lives), and phones drop
  // signal. Either way we take our seat back with the key from hello; the race carries on meanwhile.
  const RETRY = () => (window.RIFTLINE && RIFTLINE.crew ? 600000 : window.RIFTLINE && RIFTLINE.playing ? 8000 : window.GUNGRID && GUNGRID.playing ? 12000 : M.active || M.battle ? 15000 : 90000);
  const wsUrl = () => location.origin.replace(/^http/, 'ws') + '/race';
  // Inside the Android app a match can also run between phones on one WiFi, with no internet (android/web/app.js).
  const APP = window.APEXAPP, LAN = () => !!(APP && APP.lan), dial = () => APP ? APP.socket() : new WebSocket(wsUrl()), HOME = APP ? APP.site : location.origin + location.pathname;
  /** Start over on another line: this phone's own table, a friend's phone, or the internet. */
  function redial(lan, target) { if (!APP) return; APP.lan = lan; APP.target = target || null; const ws = M.ws; M.ws = null; if (ws) { ws.onclose = ws.onmessage = null; ws.close(); } M.rtt = 1e9; nearL = []; }
  const write = (ws, m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
  function connect() {
    if (M.back) return M.back;
    if (M.ws && M.ws.readyState <= 1) return Promise.resolve();
    return new Promise((ok, no) => {
      const ws = dial(); M.ws = ws; listen(ws);
      ws.onopen = () => { write(ws, { t: 'hello', name: myName(), car: g('curCar', 'concept'), rep: REP.v, av: face(), lk: wears() }); sync(ws); look(); ok(); };
      ws.onerror = () => { M.err = 'Could not reach the match server.'; draw(); no(); };
    });
  }
  const sync = (ws) => { for (let k = 0; k < 5; k++) setTimeout(() => write(ws, { t: 'ping', c: Date.now() }), k * 150); };
  function listen(ws) {
    ws.onclose = () => { if (M.ws !== ws) return; M.ws = null; if (M.room) resume(); };
    ws.onmessage = (ev) => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (M.ws === ws || m.t !== 'left') onMsg(m); };
  }
  function lost() {
    M.back = null; M.unsent = []; if (window.RIFTLINE && RIFTLINE.lost()) return; if (window.GUNGRID && GUNGRID.lost()) return; if (!M.room) return;
    const mid = M.active || M.battle; REP.drop(); M.err = 'Connection lost.'; M.room = null;
    if (M.battle && window.arena) { try { window.arena.leave(true); } catch (e) {} M.battle = false; }
    endMatch(); M.screen = 'home'; if (mid && window.polish) { polish.leave(); open(); } draw(); if (LAN()) { APP.room(null); redial(true); connect().catch(() => {}); }
  }
  function resume() {
    if (M.back) return M.back;
    const until = Date.now() + RETRY(), code = M.room.code; let wait = 250;
    const gone = !M.ws; if (gone) { M.err = 'Reconnecting…'; draw(); }
    return M.back = new Promise((ok) => {
      const again = () => { if (!M.room || M.room.code !== code) { M.back = null; return ok(); } if (Date.now() > until) { lost(); return ok(); } setTimeout(attempt, wait); wait = Math.min(3000, wait * 1.7); };
      const attempt = () => {
        if (!M.room) { M.back = null; return ok(); }
        const ws = dial(); let settled = false;
        const fail = () => { if (settled) return; settled = true; ws.onclose = ws.onerror = ws.onmessage = null; try { ws.close(); } catch (e) {} again(); };
        const slow = setTimeout(fail, 6000);
        ws.onopen = () => write(ws, { t: 'resume', id: M.id, key: M.key, code, round: M.room ? M.room.round : 0, open: M.active });
        ws.onerror = ws.onclose = fail;
        ws.onmessage = (ev) => {
          let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
          if (m.t !== 'resumed') return;
          clearTimeout(slow); if (settled) return; settled = true;
          if (!m.ok) { try { ws.close(); } catch (e) {} lost(); return ok(); }
          const old = M.ws; M.ws = ws; M.back = null; M.err = ''; ws.onerror = null; listen(ws); sync(ws);
          for (const x of M.unsent.splice(0)) write(ws, x);
          if (old && old.readyState <= 1) { old.onclose = old.onmessage = null; old.close(); }
          ok();
        };
      };
      attempt();
    });
  }
  // Positions are worthless late, so only the rest waits for the connection to come back.
  function send(m) {
    if (M.ws && M.ws.readyState === 1) return write(M.ws, m);
    if (M.room && !/^(s|r|q|quiet|find|go|ping)$/.test(m.t) && !(m.t === 'e' && m.d && m.d.k === 'st') && M.unsent.length < 60) M.unsent.push(m);
  }
  setInterval(() => { if (M.room) send({ t: 'ping', c: Date.now() }); }, 15000);   // keeps quiet lobbies open through proxies
  const g = (k, d) => { try { const r = eval(k); return r === undefined ? d : r; } catch (e) { return d; } };

  // Matches on the same WiFi or hotspot, joined with one tap. The list is looked up while the first page is open.
  const nearE = E('div', { class: 'card', style: 'margin-bottom:14px;border-color:#ffffff55' }); let nearL = [];
  function drawNear() {
    nearE.innerHTML = ''; nearE.append(E('b', { text: 'ON YOUR WIFI' }),
      ...(nearL.length ? nearL.map((r) => E('div', { class: 'pl' }, [E('b', { text: r.name, style: 'margin:0' }), E('small', { text: `${modeName(r.mode)}, ${placeName(r)}, ${r.n}/4` }), E('button', { text: 'Join', style: 'margin-left:auto', on: { click: () => { M.err = r.ip ? 'Connecting…' : ''; if (r.ip) { redial(true, r); draw(); } connect().then(() => { send({ t: 'hello', name: myName(), car: g('curCar', 'concept'), rep: REP.v, av: face(), lk: wears() }); send({ t: 'join', code: r.code, v: GHOST.V }); }).catch(() => { if (r.ip) { redial(true); M.err = 'Could not reach that phone. Check that you are both on the same WiFi or hotspot.'; draw(); connect().catch(() => {}); } }); } } })]))
        : [E('p', { text: 'Nobody yet. Be on the same WiFi or hotspot as your friend. ' + (LAN() ? 'One of you creates a match and it shows up here by itself. No internet needed.' : 'One of you creates a match and turns on Same WiFi, and it shows up here.'), style: 'margin:0' })]));
  }
  const look = () => { if (pm.style.display !== 'none' && !M.room) { if (LAN()) APP.scan(); else if (M.ws && M.ws.readyState === 1) send({ t: 'nearby' }); } };
  setInterval(look, 3000); if (APP) APP.onList = (l) => { if (!M.room && LAN()) onMsg({ t: 'nearby', list: l }); };

  function onMsg(m) {
    if (window.RIFTLINE && RIFTLINE.heard(m)) return;                      // Riftfall looks after its own matches (riftline.js)
    if (window.GUNGRID && GUNGRID.heard(m)) return;                         // and so does Gun Race 20 (gungrid.js)
    switch (m.t) {
      case 'nearby': if (JSON.stringify(m.list) !== JSON.stringify(nearL)) { nearL = m.list || []; drawNear(); } break;
      case 'hello': M.id = m.id; M.key = m.key; break;
      case 'move': if (M.room) resume(); else if (M.ws) { const ws = M.ws; M.ws = null; ws.close(); } break;
      case 'pong': { const now = Date.now(), rtt = now - m.c; if (rtt < M.rtt) { M.rtt = rtt; M.offset = m.s - (m.c + rtt / 2); } break; }
      case 'error': M.err = m.error; draw(); break;
      case 'room':
        // A phone with an older game does not know that the tracks have changed, so whoever is newer steps out.
        if (m.room && (m.room.v || (LAN() ? 1 : GHOST.V)) !== GHOST.V) { send({ t: 'leave' }); M.room = null; M.err = 'Your friend has an older version of the game, and the tracks have changed since. Update both games to the newest one.'; M.screen = 'home'; draw(); break; }
        M.room = m.room; M.err = ''; if (APP) { APP.room(m.room); if (!m.room && APP.target) { redial(true); connect().catch(() => {}); } }
        if (!m.room) { M.screen = M.quick ? 'quick' : 'home'; M.runs.clear(); endMatch(); }
        else if (M.screen !== 'race' && M.screen !== 'result') M.screen = 'lobby';
        if (isChase() && window.duo && !run) duo.warm();
        if (M.quick && window.QUICK) QUICK.room(m.room); draw(); break;
      case 'start': COVER.drop(); COVER.start(isBattle(m.room.mode) ? 'Stadium Battle' : PICT[m.room.mode] || 'Find a Match', () => begin(m), { live: true, sub: modeName(m.room.mode) }); break;
      case 's': onState(m); break;
      case 'e': if (m.d && m.d.k === 'look') { gotLook(m.id, m.d); break; } if (m.d && m.d.k === 'hit') { if (M.active && window.CRASH) CRASH.heard(m.id, m.d); break; } if (m.d && isGun()) { if (M.active && window.gunRace) gunRace.heard(m.id, m.d); break; } if (m.d && isCash()) { if (M.active) cashRun.heard(m.id, m.d); break; } if (m.d && isChase()) { if (M.active) duo.heard(m.id, m.d); break; } if (window.arena && window.arena.onNet) window.arena.onNet(m.d); break;
      case 'fin': if (isChase()) { if (m.id !== M.runner) break; duo.over(+m.score > 0); } M.fins.set(m.id, { time: m.time, place: m.place, score: +m.score || 0 }); if (window.MYTHIC && !M.battle && !isChase() && M.fins.size === 1) { const n = M.net.get(m.id); if (n) MYTHIC.win(n.b.g); } if (!(M.battle && M.room && M.room.mode === 'teambattle')) checkOutcome(); break;
      case 'result': if (APP && M.room) { M.room.racing = false; APP.room(M.room); } M.result = m.result; if (isChase()) duo.over(!!m.result.free); if (!M.battle) checkOutcome(true); break;
      case 'left': { if (M.battle && window.arena) window.arena.onNet({ k: 'gone', key: m.id }); const n = M.net.get(m.id); if (n) n.gone = true; if (n && n.b) { n.b.g.visible = false; n.b.p = -1e9; n.b.g.position.set(1e5, -500, 1e5); } if (M.active) { toast(`${(n && n.name) || 'Your friend'} left the match.`); if (isChase()) duo.left(m.id); } break; }
    }
  }

  // ---------------------------------------------------------------- screens
  function open(code) { pm.style.display = 'flex'; if (code) { M.pendingJoin = code; if (LAN()) redial(false); } draw(); connect().then(() => { if (M.pendingJoin) { send({ t: 'join', code: M.pendingJoin, v: GHOST.V }); M.pendingJoin = null; } }).catch(() => {}); }
  function close() { pm.style.display = 'none'; }
  function draw() {
    if (pm.style.display === 'none') return;
    pm.innerHTML = '';
    const box = E('div', { class: 'box' }); pm.appendChild(box);
    const err = E('div', { class: 'err', text: M.err || '' });
    if (window.QUICK && (M.screen === 'quick' || (M.room && M.room.quick && M.screen !== 'result'))) return QUICK.draw(box, err);
    if (M.screen === 'home' || !M.room) {
      drawNear();
      const name = E('input', { value: myName(), maxlength: 12, style: 'width:180px', 'aria-label': 'Your name' });
      name.addEventListener('change', () => { store.set('apex-name', name.value.toUpperCase().slice(0, 12)); send({ t: 'hello', name: name.value, car: g('curCar', 'concept'), rep: REP.v, av: face(), lk: wears() }); });
      const mk = (mode) => () => { store.set('apex-name', name.value.toUpperCase().slice(0, 12)); connect().then(() => { send({ t: 'hello', name: name.value, car: g('curCar', 'concept'), rep: REP.v, av: face(), lk: wears() }); send({ t: 'create', v: GHOST.V, mode, map: isBattle(mode) ? Math.max(0, arenas().findIndex((m) => m.id === store.get('apex-arena'))) : currentMap() }); }).catch(() => {}); };
      const code = E('input', { placeholder: 'CODE', maxlength: 6, 'aria-label': 'Match code' });
      const join = () => { const c = code.value.trim(); if (c.length < 6) { M.err = 'Codes are six characters.'; draw(); return; } store.set('apex-name', name.value.toUpperCase().slice(0, 12)); connect().then(() => { send({ t: 'hello', name: name.value, car: g('curCar', 'concept'), rep: REP.v, av: face(), lk: wears() }); send({ t: 'join', code: c, v: GHOST.V }); }).catch(() => {}); };
      code.addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); e.stopPropagation(); });
      name.addEventListener('keydown', (e) => e.stopPropagation());
      box.append(
        E('h2', { text: 'PRIVATE MATCH' }), E('button', { class: 'ghost shut', text: 'Close', on: { click: close } }),
        E('div', { class: 'sub', text: LAN() ? 'Race a friend next to you. Create a match, and start when they join.' : 'Race a friend. Create a match, send them the code, and start when they join.' }),
        E('div', { class: 'row', style: 'align-items:center;margin-bottom:14px' }, [E('span', { text: 'Your name', style: 'opacity:.7;font-size:13px' }), name]),
        APP ? E('div', { class: 'row', style: 'align-items:center;margin-bottom:14px' }, [E('div', { class: 'seg' }, [[true, 'WiFi or hotspot'], [false, 'Online']].map(([v, t]) => E('button', { text: t, class: LAN() === v ? 'on' : '', on: { click: () => { if (LAN() === v) return; M.err = ''; redial(v); draw(); connect().catch(() => {}); } } }))), E('span', { text: LAN() ? 'No internet needed' : 'Play anyone with a code', style: 'opacity:.7;font-size:13px' })]) : '',
        nearE,
        E('div', { class: 'row' }, [
          E('div', { class: 'card' }, [E('b', { text: 'VERSUS' }), E('p', { text: 'You against your friend. First across the line takes it.' }), E('button', { text: 'Create versus match', on: { click: mk('versus') } })]),
          E('div', { class: 'card' }, [E('b', { text: 'GUN RACE' }), E('p', { text: 'A race with guns on the cars. Shoot your friend to slow them down, and grab the boxes for bullets and armour. First across the line takes it.' }), E('button', { text: 'Create gun race', on: { click: mk('gunrace') } })]),
          E('div', { class: 'card' }, [E('b', { text: 'CASH RUN' }), E('p', { text: 'Grab the cash on the road and bank it in the green lanes. Slow down there to bank it all, and watch your back: a friend who hits you from behind takes half. Most money banked wins.' }), E('button', { text: 'Create cash run', on: { click: mk('cashrun') } })]),
          E('div', { class: 'card' }, [E('b', { text: 'POLICE CHASE' }), E('p', { text: 'One of you runs, the other drives the police car. The runner has to stay free until the truck shows up, then drive up its ramp. The police ram, block and ring about spike strips, true or not. Then you swap.' }), E('button', { text: 'Create police chase', on: { click: mk('chase') } })]),
          E('div', { class: 'card' }, [E('b', { text: 'TEAM' }), E('p', { text: 'You and your friend against the rivals. If either of you wins, you both win. If a rival wins, you both lose.' }), E('button', { text: 'Create team match', on: { click: mk('team') } })]),
          E('div', { class: 'card' }, [E('b', { text: 'BATTLE', style: 'color:#fff' }), E('p', { text: 'Stadium Battle with your friends: weapons, special skills, three minutes, most knockouts wins. Rivals fill the arena to six cars.' }), E('button', { text: 'Create battle', on: { click: mk('battle') } })]),
          E('div', { class: 'card' }, [E('b', { text: 'TEAM BATTLE', style: 'color:#fff' }), E('p', { text: 'You and your friends on one team in the arena, with bots filling your team up to three, against the rivals. No friendly fire. Most team knockouts wins.' }), E('button', { text: 'Create team battle', on: { click: mk('teambattle') } })]),
        ]),
        LAN() ? '' : E('div', { class: 'card', style: 'margin-top:14px' }, [E('b', { text: 'HAVE A CODE?' }), E('div', { class: 'row', style: 'align-items:center' }, [code, E('button', { text: 'Join match', on: { click: join } })])]),
        repCard(), err,
      );
      return;
    }
    const r = M.room, host = r.host === M.id;
    if (M.screen === 'result') return drawResult(box);
    const link = HOME + '?join=' + r.code;
    const copy = (txt, label) => (e) => { const b = e.target; (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { b.textContent = 'Copied'; setTimeout(() => b.textContent = label, 1200); }).catch(() => { prompt('Copy this:', txt); }); };
    const share = () => { if (navigator.share) navigator.share({ title: 'RIFT3', text: `Race me in RIFT3. Code ${r.code}`, url: link }).catch(() => {}); else copy(link, 'Share link')({ target: shareB }); };
    const shareB = E('button', { class: 'ghost', text: 'Share link', on: { click: share } });
    const seg = (on, items, pickF) => E('div', { class: 'seg' }, items.map(([v, label]) => E('button', { text: label, class: v === on ? 'on' : '', on: { click: () => pickF(v) } })));
    const players = r.players.map((p) => E('div', { class: 'pl', html: `${window.AVATAR ? AVATAR.img(AVATAR.who(p.name, p.av), 26) + ' ' : ''}<b>${esc(p.name)}</b> <small>${esc(carName(p.car))}</small>${REP.pill(p.rep)}${p.id === M.id ? ' <small>(you)</small>' : ''}${p.off ? ' <small>reconnecting…</small>' : ''}${p.id === r.host || r.mode === 'chase' ? `<span class="tag2">${r.mode === 'chase' ? p.id === r.runner ? 'RUNS' : 'POLICE' : 'HOST'}</span>` : ''}` }));
    const nMaps = isBattle(r.mode) ? arenas().length : (typeof MAPS !== 'undefined' && MAPS.length) || 1;
    box.append(
      E('h2', { text: r.mode === 'teambattle' ? 'TEAM BATTLE' : isBattle(r.mode) ? 'STADIUM BATTLE' : r.mode === 'team' ? 'TEAM MATCH' : r.mode === 'gunrace' ? 'GUN RACE' : r.mode === 'cashrun' ? 'CASH RUN' : r.mode === 'chase' ? 'POLICE CHASE' : 'VERSUS MATCH' }),
      E('div', { class: 'sub', text: r.mode === 'teambattle' ? `Your team: ${r.players.length} of you${r.players.length < 3 ? ` and ${3 - r.players.length} bot${3 - r.players.length > 1 ? 's' : ''}` : ''}, against ${6 - Math.max(3, r.players.length)} rivals. No friendly fire, most team knockouts wins.` : isBattle(r.mode) ? `You and your friends in the arena with ${Math.max(0, 6 - r.players.length)} rivals. Three minutes, most knockouts wins. Each of you brings your car's special skill.` : r.mode === 'team' ? `You and your friends against ${Math.max(1, 6 - r.players.length)} rivals. Any of you wins, the team wins. A rival wins, the team loses.` : r.mode === 'gunrace' ? 'Guns on every car. Empty armour costs three seconds. First across the line wins.' : r.mode === 'cashrun' ? 'Most money banked wins, not the fastest car. Money still in your car at the finish is lost.' : r.mode === 'chase' ? `${r.runner === M.id ? 'You run' : esc(who(r.runner)) + ' runs'}, ${r.runner === M.id ? r.players.length > 2 ? 'your friends drive the police cars' : 'your friend drives the police car' : 'you drive the police car'}. The runner wins by driving up the ramp of the truck, the police by stopping them first. You swap after every chase.` : 'Head to head. First across the line wins.' }),
      LAN() ? E('div', { class: 'card', style: 'margin-bottom:14px;border-color:#ffffff55' }, [E('b', { text: host ? 'YOUR MATCH IS OPEN' : 'CONNECTED' }), E('p', { text: host ? 'Your friend joins your WiFi or hotspot, opens Play with a Friend and taps Join next to your name. No code, no internet.' : 'You are connected over WiFi. The host starts the race.', style: 'margin:0' })]) : E('div', { class: 'row', style: 'align-items:center;margin-bottom:14px' }, [
        E('div', { class: 'code', text: r.code }),
        E('div', {}, [E('div', { text: 'Send this code to your friend', style: 'font-size:13px;opacity:.75;margin-bottom:8px' }),
          E('div', { class: 'row', style: 'gap:8px' }, [E('button', { class: 'ghost', text: 'Copy code', on: { click: copy(r.code, 'Copy code') } }), shareB])]),
        host ? E('div', { class: 'nr', style: 'flex:1 1 200px' }, [E('div', { text: r.near ? 'Phones on your WiFi or hotspot can see this match and join' : 'Friend on the same WiFi or hotspot? No code needed', style: 'font-size:13px;opacity:.75;margin-bottom:8px' }), E('button', { class: r.near ? '' : 'ghost', text: r.near ? 'Same WiFi: On' : 'Same WiFi: Off', on: { click: () => send({ t: 'near', on: !r.near }) } })]) : null,
      ]),
      E('div', { class: 'row' }, [
        E('div', { class: 'card' }, [E('b', { text: `RIFTBORN ${r.players.length}/4` }), ...players, r.players.length < 2 ? E('div', { text: 'Waiting for your friend to join…', style: 'opacity:.6;font-size:13px;margin-top:8px' }) : null]),
        E('div', { class: 'card' }, [
          E('b', { text: 'RACE' }),
          E('div', { style: 'margin:8px 0' }, [host ? seg(r.mode, [['versus', 'Versus'], ['gunrace', 'Gun race'], ['cashrun', 'Cash run'], ['chase', 'Police chase'], ['team', 'Team'], ['battle', 'Battle'], ['teambattle', 'Team battle']], (v) => send({ t: 'set', mode: v, map: isBattle(v) === isBattle(r.mode) ? r.map : 0 })) : E('span', { text: modeName(r.mode) })]),
          r.mode === 'chase' ? E('div', { class: 'row', style: 'align-items:center;gap:8px;margin:10px 0' }, [E('span', { text: 'Night City', style: 'font-weight:700' }), host && r.players.length > 1 ? E('button', { class: 'ghost', text: 'Swap who runs', on: { click: () => send({ t: 'set', runner: r.players[(r.players.findIndex((p) => p.id === r.runner) + 1) % r.players.length].id }) } }) : null]) : E('div', { class: 'row', style: 'align-items:center;gap:8px;margin:10px 0' }, [
            host ? E('button', { class: 'ghost', text: '‹', on: { click: () => send({ t: 'set', map: (r.map + nMaps - 1) % nMaps }) } }) : null,
            E('span', { text: placeName(r), style: 'font-weight:700;min-width:140px;text-align:center' }),
            host ? E('button', { class: 'ghost', text: '›', on: { click: () => send({ t: 'set', map: (r.map + 1) % nMaps }) } }) : null,
          ]),
          isBattle(r.mode) ? E('div', {}, [E('p', { text: arenaOf(r.map).d + ' Three minutes. Choose your weapon and skill under Gear up.' }), E('button', { class: 'ghost', text: 'Gear up your car', on: { click: () => window.arena.gearUp({ lobby: true }) } })]) : E('p', { text: r.mode === 'chase' ? 'Night, traffic, and more patrol cars with every star. A police car that falls back catches up.' : `${g('LAPS', 3)} laps, clear weather. Each Riftborn brings their own car and upgrades.` }),
          host ? E('button', { text: isBattle(r.mode) ? 'Start battle' : r.mode === 'chase' ? 'Start chase' : 'Start race', disabled: r.players.length < 2 ? 'disabled' : null, on: { click: () => send({ t: 'start' }) } }) : E('div', { text: 'Waiting for the host to start…', style: 'opacity:.7;font-size:13px' }),
        ]),
      ]),
      err,
      E('div', { style: 'margin-top:12px' }, [E('button', { class: 'ghost', text: 'Leave match', on: { click: () => { send({ t: 'leave' }); } } }), E('button', { class: 'ghost', text: 'Hide', style: 'margin-left:8px', on: { click: close } })]),
    );
  }

  function repCard() {
    const t = REP.tier(REP.v);
    return E('div', { class: 'card', style: 'margin-top:14px' }, [
      E('div', { style: 'display:flex;align-items:center;gap:12px' }, [E('b', { text: 'TRACK REP', style: 'margin:0' }), E('b', { text: `${REP.v}`, style: `margin:0;color:${t[2]}` }), E('span', { text: t[1], style: `font-size:13px;color:${t[2]}` })]),
      E('div', { style: 'height:6px;border-radius:3px;background:#ffffff18;margin:10px 0;overflow:hidden' }, [E('div', { style: `height:100%;width:${REP.v}%;background:${t[2]}` })]),
      E('p', { text: REP.note || 'Finish online or Riftfall matches to raise it. Leaving early lowers it. Friends can see it in the lobby.', style: 'margin:0' }),
    ]);
  }

  function drawResult(box) {
    const o = M.outcome || {}, r = M.room;
    const rows = (o.rows || []).map((x) => E('div', { class: 'pl', html: `<b>${x.role || (x.place ? 'P' + x.place : '—')}</b> ${esc(x.name)}${x.me ? ' <small>(you)</small>' : ''}${x.ko != null ? ` <small>${x.ko} knockout${x.ko === 1 ? '' : 's'}</small>` : ''}<small style="margin-left:auto">${x.note != null ? esc(x.note) : x.score != null && x.time ? cashRun.cash(x.score) + ' banked' : x.time ? x.time.toFixed(2) + ' s' : 'did not finish'}</small>` }));
    box.append(...[
      E('div', { class: 'sub', text: r.mode === 'teambattle' ? `Your team: ${r.players.length} of you${r.players.length < 3 ? ` and ${3 - r.players.length} bot${3 - r.players.length > 1 ? 's' : ''}` : ''}, against ${6 - Math.max(3, r.players.length)} rivals. No friendly fire, most team knockouts wins.` : isBattle(r.mode) ? `You and your friends in the arena with ${Math.max(0, 6 - r.players.length)} rivals. Three minutes, most knockouts wins. Each of you brings your car's special skill.` : r.mode === 'team' ? 'TEAM RESULT' : r.mode === 'gunrace' ? 'GUN RACE RESULT' : r.mode === 'cashrun' ? 'CASH RUN RESULT' : r.mode === 'chase' ? 'POLICE CHASE' : 'VERSUS RESULT' }),
      E('div', { class: 'big', text: o.title || 'RACE OVER', style: `color:${o.good ? '#7fe3a0' : o.good === false ? '#ff8a7a' : '#f2f3f5'}` }),
      E('div', { class: 'sub', text: o.line || '' }),
      ...rows, REP.note ? E('div', { class: 'sub', text: REP.note, style: 'margin:10px 0 0' }) : null,
      E('div', { class: 'row', style: 'margin-top:14px;gap:8px' }, [
        r.quick ? E('button', { text: 'Next match', on: { click: () => QUICK.next() } }) : r.host === M.id ? E('button', { text: r.mode === 'chase' ? 'Swap and go again' : 'Rematch', on: { click: () => { M.screen = 'lobby'; send({ t: 'start' }); } } }) : E('span', { text: r.mode === 'chase' ? 'Next time you swap. The host starts it.' : 'The host can start a rematch.', style: 'opacity:.7;font-size:13px;align-self:center' }),
        r.quick ? null : E('button', { class: 'ghost', text: 'Back to lobby', on: { click: () => { M.screen = 'lobby'; draw(); } } }),
        E('button', { class: 'ghost', text: 'Leave match', on: { click: () => { if (r.quick) QUICK.stop(); else send({ t: 'leave' }); } } }),
      ]),
    ].filter(Boolean));
  }

  // ---------------------------------------------------------------- the race
  function setupField(room) {
    const bots = g('bots'), names = g('names');
    if (!M.saved) M.saved = { names: names.slice(), duel: g('duel', false), wx: g('wx', 0) };
    const members = room.players, me = members.findIndex((p) => p.id === M.id), others = members.filter((p) => p.id !== M.id);
    M.members = members; M.meIdx = Math.max(0, me); M.net.clear(); M.fins.clear(); M.ko.clear(); M.result = null; M.outcome = null; M.ai = [];
    const n = room.mode === 'team' || isBattle(room.mode) ? ALL.length : Math.min(ALL.length, others.length);
    try { duel = false; } catch (e) {}
    bots.splice(0, bots.length, ...ALL.slice(0, n));
    ALL.forEach((b) => { b.g.visible = bots.includes(b); delete b.net; delete b.hostAI; delete b.car; delete b.look; });
    for (let i = 0; i < names.length; i++) names[i] = M.saved.names[i];
    others.forEach((p, k) => {
      const b = ALL[k]; b.net = p.id; b.car = p.car; names[k] = p.name;
      M.net.set(p.id, { b, name: p.name, st: null, grid: members.indexOf(p) }); if (window.CARLAB) window.CARLAB.skinBot(b, p.car || 'concept');
    });
    shareLook();
    // In team mode the host drives the rivals and the others follow its stream.
    const hostIsMe = room.host === M.id;
    if (room.mode === 'team') for (let k = others.length; k < ALL.length; k++) { if (!hostIsMe) ALL[k].hostAI = true; M.ai.push(ALL[k]); }
    try { tags.forEach((e, i) => { if (i >= bots.length) e.style.display = 'none'; }); } catch (e) {}
  }

  // Each player's car look (paint, wheels, livery, gear) goes to the others when a match starts.
  let lookT = [];
  function shareLook() { lookT.forEach(clearTimeout); lookT = [0, 1500, 5000].map((t) => setTimeout(() => { if (M.room && window.LOOKS) send({ t: 'e', d: Object.assign({ k: 'look' }, window.LOOKS.look()) }); }, t)); }
  function gotLook(id, d) {
    const n = M.net.get(id); if (!n || !window.LOOKS || (isChase() && id !== M.runner)) return; const L = window.LOOKS.clean(d), key = JSON.stringify(L); if (n.look === key) return; n.look = key;
    n.b.look = L; window.LOOKS.dress(n.b, L.car || n.b.car || 'concept', L); if (window.arena && window.arena.on) window.arena.regear(n.b); if (window.gunRace && isGun()) gunRace.regear(n.b);
  }
  // Grid: the humans line up behind the rivals in the painted boxes.
  const gridSlot = (j) => { if (isChase()) return duo.slot((M.members[j] || {}).id, M.members.map((p) => p.id), M.runner); const row = M.ai.length + j; return { p: -Math.round((6 + row * 7) * N / len), off: row % 2 ? -GRID : GRID }; };
  function placeMe() {
    const s = gridSlot(M.meIdx), i = wrap(L0 + s.p);
    prog = s.p; idx = i; x = P[i].x + D[i].z * s.off; z = P[i].z - D[i].x * s.off; h = va = Math.atan2(D[i].x, D[i].z); v = 0; first = true;
    for (const [, n] of M.net) { const t = gridSlot(n.grid); n.b.p = t.p; n.b.off = t.off; n.b.v = 0; pose(n.b.g, L0 + t.p, t.off); }
  }

  function begin(m) {
    if (m.room && isBattle(m.room.mode)) return beginBattle(m);
    M.room = m.room; M.screen = 'race'; close(); M.runner = m.runner || null;
    // The chase has a city of its own, which stays loaded from one chase to the next.
    const city = isChase() ? window.CHASEKIT.TRACK : null; if (window.MODES) MODES.lend(null, true);
    if (city) { if (window.MAPTH !== city) loadMap(city); } else if (currentMap() !== M.room.map || (window.CHASEKIT && window.MAPTH === CHASEKIT.TRACK)) loadMap(M.room.map);
    try { wx = 0; setTime(); } catch (e) {}
    setupField(M.room);
    try { reset(); } catch (e) {}
    placeMe();
    M.active = true; M.wasDone = false; M.starting = true;
    // Both games press start at the same server time, three seconds before GO.
    const localGo = m.at - M.offset, wait = Math.max(0, localGo - 3000 - Date.now());
    bar.style.display = ''; bar.textContent = `${modeName(M.room.mode)} · ${M.room.code} · get ready`;
    clearTimeout(M.goT); M.goT = setTimeout(() => { if (!M.room || !M.active) return; M.starting = false; if (isChase()) duo.start([...M.net].map(([id, n]) => [n.b, n.name, id]), M); try { reset(); } catch (e) {} placeMe(); startRace(); hud(); REP.start(); if (isGun() && window.gunRace) gunRace.friends([...M.net].map(([id, n]) => [n.b, n.name, id]), M); if (isCash()) cashRun.start([...M.net].map(([id, n]) => [n.b, n.name, id]), M); }, wait);
  }

  // Stadium Battle: the arena runs the fight, this hands it the network.
  function beginBattle(m) {
    M.room = m.room; M.screen = 'race'; close(); if (window.MODES) MODES.lend(null); M.battle = true; M.active = false;
    try { if (window.arena && window.arena.on) window.arena.leave(true); } catch (e) {}
    setupField(M.room);
    const net = {
      myKey: M.id, team: M.room.mode === 'teambattle',
      members: M.room.players.map((p) => p.id),
      isHost: () => !!M.room && M.room.host === M.id,
      raw: (d) => send({ t: 'e', d }),
      result: (st, place, tm) => {
        send({ t: 'fin', time: place, place }); REP.finish(); repSync(); if (M.room && M.room.quick) { QUICK.over(place, st.length); M.outcome = { title: place === 1 ? 'YOU WIN' : `YOU ARE P${place}`, good: place === 1, line: 'Three minutes, most knockouts.', rows: st.map((x, i) => ({ place: i + 1, name: x.name, me: x.me, ko: x.ko, note: '' })) }; }
        const w = st[0];
        if (tm) { toast(tm.res > 0 ? `TEAM VICTORY · ${tm.h} to ${tm.r}` + (tm.h === tm.r ? ' · fewer wrecks' : '') : tm.res < 0 ? `RIVALS WIN · ${tm.r} to ${tm.h}` + (tm.h === tm.r ? ' · fewer wrecks' : '') : `DRAW · ${tm.h} all`); return; }
        try { if (typeof vspeak === 'function' && g('VS', {}).an) vspeak('ann', w.me ? 'You win the battle!' : `${w.name} wins the battle!`, 3); } catch (e) {}
      },
      left: () => { M.battle = false; endMatch(); if (M.room) { M.screen = M.room.quick ? 'result' : 'lobby'; repSync(); open(); } },
    };
    const localGo = m.at - M.offset, secs = Math.max(.5, (localGo - Date.now()) / 1000);
    window.arena.enter({ net, count: secs, map: M.room.map }); REP.start();
  }

  function hud() {
    if (!M.active) { bar.style.display = 'none'; return; }
    const parts = [modeName(M.room.mode)];
    for (const [, n] of M.net) { if (n.gone) continue; const gap = (n.b.p - g('prog', 0)) * g('len', 1) / g('N', 700); parts.push(`${n.name} ${gap >= 0 ? '+' : ''}${Math.round(gap)} m`); }
    bar.textContent = parts.join('  ·  ');
  }

  function onState(m) {
    const n = M.net.get(m.id);
    if (n && m.d) n.st = { p: +m.d.p || 0, o: +m.d.o || 0, v: +m.d.v || 0, k: m.d.k ? 1 : 0, t: performance.now() }; if (n && m.d && isGun() && window.gunRace) gunRace.state2(m.id, m.d); if (n && m.d && isCash()) cashRun.theirs(m.id, m.d); if (n && m.d && isChase()) duo.theirs(m.id, m.d);
    if (m.ai && M.room && M.room.mode === 'team' && M.room.host === m.id) {
      const now = performance.now();
      M.ai.forEach((b, k) => { const a = m.ai[k]; if (a) b.st = { p: +a[0] || 0, o: +a[1] || 0, v: +a[2] || 0, t: now }; });
    }
  }

  // Cars driven by the network leave the AI loop and follow their stream.
  function follow(b, st, dt) {
    if (!st) return;
    const step = g('len', 1) / g('N', 700), age = Math.min(.5, (performance.now() - st.t) / 1000 + Math.min(.15, M.rtt / 1000));      // the way here takes about as long as a ping
    const tp = st.p + st.v * age / step;
    if (Math.abs(tp - b.p) > 25) b.p = tp; else { b.p += st.v * dt / step; b.p += (tp - b.p) * Math.min(1, dt * 10); }
    b.off += (st.o - b.off) * Math.min(1, dt * 8); b.v = st.v;
    if (st.k && window.trackAlt) window.trackAlt.pose(b.g, L0 + b.p, b.off); else pose(b.g, L0 + b.p, b.off);
    for (const w of b.ws || []) w.rotation.x += b.v * dt / (w.userData.r || .36);
    if (isChase()) return;                       // duo.js: here the cars are solid
    // Same contact push the rivals use.
    const dx = x - b.g.position.x, dz = z - b.g.position.z, d = Math.hypot(dx, dz);
    if (d < 2.8 && d > .01) { x += dx / d * (2.8 - d); z += dz / d * (2.8 - d); v *= 1 - .8 * dt; }
  }

  const origRace = race;
  race = function (dt) {
    if (!M.active) return origRace.apply(this, arguments);
    const B = g('bots'), held = B.filter((b) => b.net || b.hostAI);
    for (const b of held) B.splice(B.indexOf(b), 1);
    try { origRace.apply(this, arguments); } finally { for (const b of held) B.push(b); B.sort((a, b) => ALL.indexOf(a) - ALL.indexOf(b)); }
    if (g('count', 0) > 0) return;
    for (const b of held) { if (b.net) { const n = M.net.get(b.net); if (n && !n.gone) follow(b, n.st, dt); } else follow(b, b.st, dt); }
  };

  // Send our car (and, as team host, the rivals) about 15 times a second.
  function pump(now) {
    requestAnimationFrame(pump);
    if (!M.active || M.starting) return;
    if (now - M.sendT > 66) {
      M.sendT = now;
      // On the Railyard shortcut, the lateral offset is measured from the shortcut's own line.
      const alt = window.trackAlt && window.trackAlt.onShort, i = g('idx', 0);
      const C = alt ? window.trackAlt.state.P2[i - window.trackAlt.state.a] : P[i], Dd = alt ? window.trackAlt.state.D2[i - window.trackAlt.state.a] : D[i];
      const off = C && Dd ? (g('x', 0) - C.x) * Dd.z - (g('z', 0) - C.z) * Dd.x : 0;
      const part = alt || !C || !Dd ? 0 : ((g('x', 0) - C.x) * Dd.x + (g('z', 0) - C.z) * Dd.z) * g('N', 700) / g('len', 1);      // how far past the last point of the track
      const msg = { t: 's', d: { p: +(g('prog', 0) + part).toFixed(3), o: +off.toFixed(2), v: +(g('v', 0) * (window.STUNT ? STUNT.pace() : 1)).toFixed(2), l: g('lapN', 1) } };
      if (alt) msg.d.k = 1; if (isGun() && window.gunRace) gunRace.mine(msg.d); if (isCash()) cashRun.mine(msg.d); if (isChase()) duo.mine(msg.d);
      if (M.room && M.room.mode === 'team' && M.room.host === M.id) msg.ai = M.ai.map((b) => [+b.p.toFixed(3), +b.off.toFixed(2), +b.v.toFixed(2)]);
      send(msg);
      hud();
    }
    const done = g('done', false);
    if (done && !M.wasDone) {
      M.wasDone = true; REP.finish(); repSync();
      const place = typeof rank === 'function' ? rank() : 0, time = g('time', 0), score = isCash() ? cashRun.score : isChase() ? +duo.free : undefined;
      if (!isChase() || M.runner === M.id) { M.fins.set(M.id, { time, place: isChase() ? duo.stars : place, score }); send({ t: 'fin', time, place: isChase() ? duo.stars : place, score }); }
      checkOutcome();
    }
  }
  requestAnimationFrame(pump);

  // ---------------------------------------------------------------- results
  const alone = () => M.net.size > 0 && [...M.net.values()].every((n) => n.gone);
  const repSync = () => send({ t: 'hello', name: myName(), car: g('curCar', 'concept'), rep: REP.v, av: face(), lk: wears() });
  function checkOutcome(final) {
    if (!M.room) return; if (isChase()) return chased(final);
    const team = M.room.mode === 'team';
    const rows = M.members.map((p) => { const f = M.fins.get(p.id) || {}; return { name: p.name, me: p.id === M.id, time: f.time, place: f.place, ko: isGun() ? M.ko.get(p.id) || 0 : null, score: isCash() ? f.score || 0 : null }; })
      .sort((a, b) => isCash() ? !!b.time - !!a.time || b.score - a.score || a.time - b.time : (a.time || 1e9) - (b.time || 1e9));
    const finished = rows.filter((r) => r.time);
    if (!team) finished.forEach((r, i) => { r.place = i + 1; });      // in a versus race the clock decides
    if (!finished.length) return;
    let o;
    if (team) {
      // The first of us across the line settles it: P1 means a team win.
      const first = finished[0];
      o = first.place === 1
        ? { title: 'TEAM WIN', good: true, line: `${first.me ? 'You' : first.name} took the win for the team.` }
        : { title: 'TEAM LOSS', good: false, line: `A rival won. Best of the team: ${first.me ? 'you' : first.name} in P${first.place}.` };
    } else if (isCash()) {                                                  // nobody has won until everybody has banked
      const w = finished[0], open2 = !final && rows.some((r) => { const n = M.net.get(M.members[M.members.findIndex((p) => p.name === r.name && (p.id === M.id) === r.me)].id); return !r.time && !(n && n.gone); }), me = finished.find((r) => r.me);
      if (open2) o = { title: me ? `${cashRun.cash(me.score)} BANKED` : `${w.name} IS HOME`, line: me ? 'Waiting for the others to finish…' : `with ${cashRun.cash(w.score)} banked` };
      else o = { title: w.me ? 'YOU WIN' : `${w.name} WINS`, good: w.me, line: finished[1] ? finished[1].score === w.score ? 'Same money, better time.' : `by ${cashRun.cash(w.score - finished[1].score)}` : 'Everyone else left the match.' };
    } else {
      const w = finished[0];
      o = { title: w.me ? 'YOU WIN' : `${w.name} WINS`, good: w.me, line: rows.length > 1 && rows[1].time ? `by ${(rows[1].time - w.time).toFixed(2)} s` : final || alone() ? 'Everyone else left the match.' : 'Waiting for the others to finish…' };
    }
    o.rows = rows;
    const announce = !M.outcome || M.outcome.title !== o.title;
    M.outcome = o;
    if (announce) {
      toast(`${o.title} · ${o.line}`);
      try { if (typeof vspeak === 'function' && g('VS', {}).an) vspeak('ann', team ? (o.good ? 'Team win! ' + o.line : 'A rival takes it. Team loss.') : (o.good == null ? o.title.toLowerCase() : o.good ? 'You win the match!' : o.title.toLowerCase().replace(/^./, (c) => c.toUpperCase()) + '!'), 3); } catch (e) {}
    }
    if (final && M.room.quick) QUICK.over(rows.findIndex((r) => r.me) + 1, rows.length);
    // Show the result once we have finished, or when the server settles it.
    const here = M.room.code; if (M.wasDone || final) setTimeout(() => { if (M.room && M.room.code === here) { M.screen = 'result'; open(); } }, window.MYTHIC && MYTHIC.star() ? 3600 : final ? 600 : 2500);
    if (final) { REP.drop(); M.active = false; bar.style.display = 'none'; }
  }

  /** A chase has one winner: the runner, or the police. */
  function chased(final) {
    const f = M.fins.get(M.runner), me = M.runner === M.id, name = (M.members.find((p) => p.id === M.runner) || {}).name || 'The runner'; if (!f && !final) return;
    const free = !!f && f.score > 0, clock = f ? police.clock(f.time) : '', o = M.outcome = { good: me === free, title: f ? free ? me ? 'YOU GOT AWAY' : `${name} GOT AWAY` : me ? 'BUSTED' : `YOU STOPPED ${name}` : `${name} GAVE UP`, line: f ? `${clock} on the run, ${f.place} star${f.place === 1 ? '' : 's'}` : 'They left the match.' };
    if (f) { const b = M.runs.get(M.runner); if (!b || free > b.free || (free === b.free && f.time > b.time)) M.runs.set(M.runner, { free, time: f.time }); }
    o.rows = M.members.map((p) => { const b = M.runs.get(p.id); return { name: p.name, me: p.id === M.id, role: p.id === M.runner ? 'RAN' : 'POLICE', note: b ? `best run: ${b.free ? 'got away in' : 'caught after'} ${police.clock(b.time)}` : 'has not run yet' }; });
    if (M.said !== M.room.round) { M.said = M.room.round; try { if (typeof vspeak === 'function' && g('VS', {}).an) vspeak('ann', f ? free ? me ? 'You got away!' : `${name} got away!` : me ? 'They got you.' : `You stopped ${name}!` : `${name} gave up.`, 3); } catch (e) {} }
    if (M.wasDone || final) { clearTimeout(M.resT); M.resT = setTimeout(() => { if (M.room && M.screen === 'race') { M.screen = 'result'; open(); } }, 2600); }
    if (final) { REP.finish(); REP.drop(); M.active = false; bar.style.display = 'none'; }
  }

  function endMatch() {
    REP.leave(alone()); if (!M.saved) return; if (window.MODES) { const city = window.CHASEKIT && window.MAPTH === CHASEKIT.TRACK, on = MODES.on; MODES.lend(null); if (city && !(on && on.id === 'duo')) loadMap(currentMap()); }

    M.active = false; bar.style.display = 'none';
    const names = g('names');
    for (let i = 0; i < names.length; i++) names[i] = M.saved.names[i];
    const had = ALL.some((b) => b.net); ALL.forEach((b) => { delete b.net; delete b.hostAI; delete b.car; delete b.st; delete b.look; }); lookT.forEach(clearTimeout); if (had && window.CARLAB) setTimeout(() => { if (!M.battle && !M.active) window.reskinBots(); }, 0);
    try { setMode(M.saved.duel); } catch (e) {}
    M.saved = null; M.net.clear();
  }

  let toastT = 0;
  function toast(t) { bar.style.display = ''; bar.textContent = t; clearTimeout(toastT); toastT = setTimeout(() => { if (M.active) hud(); else bar.style.display = 'none'; }, 4000); }

  // ---------------------------------------------------------------- entry points
  try { const b = btn('Private match', $$('m'), () => open()); b.classList.add('gbk'); } catch (e) {}
  const q = new URLSearchParams(location.search).get('join');
  if (q) { const go = () => open(q.toUpperCase()); if (document.readyState === 'complete') setTimeout(go, 300); else addEventListener('load', () => setTimeout(go, 300)); }

  window.privateMatch = { open, close, state: M, send, connect, draw, E, esc, name: myName, car: carName, place: placeName, lan: LAN, redial,
    me: () => ({ name: myName(), car: g('curCar', 'concept'), rep: REP.v, av: face(), lk: wears() }), site: HOME, hello: () => send({ t: 'hello', name: myName(), car: g('curCar', 'concept'), rep: REP.v, av: face(), lk: wears() }), pill: (n) => REP.pill(n) };
})();
