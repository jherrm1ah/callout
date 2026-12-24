// Saving online: one tap opens an account, and its save code brings the game back on any phone. No name, email or phone
// number. The server (server/accounts.js) counts the coins and gems; this file tells it what happened, sends the progress
// along, and gets the game back. Without internet everything goes on as usual and is sent later. Exposes window.CLOUD.
(() => {
  if (!window.WALLET || !window.MODES || !window.LEVEL || typeof gDraw !== 'function') return;
  const APP = window.APEXAPP, BASE = APP ? APP.site : '', pg = MODES.page(), esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), $m = document.getElementById('m');
  const read = (k, d) => { try { return JSON.parse(load(k)) || d; } catch (e) { return d; } }, drop = (k) => { try { localStorage.removeItem(k); } catch (e) {} };
  // What belongs to this phone and not to the player: how it draws, what it was sent, laps too big to carry.
  const STAY = /^apex-(ghosts|gfx|rate|half|smooth|show|sent|id|load|muted|skip|week|map|credits|wallet|fx|lamps)$/;
  let code = load('rift-code') || '', sy = read('rift-sync', { rev: 0, sum: '', at: 0 }), on = null, busy = false, tried = 0, wait = 0, why = '', clash = null, sure = '';
  const keys = () => Object.keys(localStorage).filter((k) => k.startsWith('apex-') && !STAY.test(k)).sort();
  /** Everything the player has done. The gifts already taken go along, the balances do not: the server has those. */
  function pack() { const s = {}; for (const k of keys()) s[k] = localStorage.getItem(k); s['apex-wallet'] = JSON.stringify({ once: WALLET.st.once }); return s; }
  const sum = (s) => { const t = JSON.stringify(s); let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 + c) >>> 0; } return a.toString(36) + b.toString(36) + t.length; };
  // What a new day changes without anybody playing (today's tasks, the free spin, a new season). Anything won also shows somewhere else.
  const DAY = /^apex-(event|daily|spin|season|chal|login|rep-open|wallet)$/, core = (s) => { const o = {}; for (const k in s) if (!DAY.test(k)) o[k] = s[k]; return sum(o); };
  const note = (rev, sm, co) => { sy = { rev, sum: sm, core: co, at: Date.now() }; save('rift-sync', JSON.stringify(sy)); };
  async function call(path, body, c) {
    const text = body === undefined ? '' : JSON.stringify(body); let r; try { r = await fetch(`${BASE}api/account${path}`, body === undefined ? {} : { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, c ? { Authorization: 'Bearer ' + c } : {}), body: text, keepalive: document.hidden && text.length < 20000 }); } catch (e) { throw Object.assign(new Error('No internet right now'), { net: true }); }
    const j = await r.json().catch(() => null); if (!r.ok || !j) throw Object.assign(new Error((j && j.error) || 'The server is not answering'), { s: r.status }); return j;
  }
  /** Is saving online switched on at the server? */
  const ask = () => call('').then((j) => { on = !!j.on; label(); return on; }, () => null);

  // ---- there and back
  /** Puts a save in place of what is on this phone and starts the game again with it. */
  function put(s, r) {
    const old = read('apex-wallet', {}), w = (() => { try { return JSON.parse(s['apex-wallet']) || {}; } catch (e) { return {}; } })();
    for (const k of keys()) if (!(k in s)) drop(k); for (const k in s) if (/^apex-[a-z0-9-]+$/.test(k) && !STAY.test(k)) save(k, s[k]);
    const once = [...new Set([...(Array.isArray(w.once) ? w.once : []), ...(code === r.code ? WALLET.st.once : [])])]; save('apex-wallet', JSON.stringify({ g: r.gems, once, log: old.log || [], p: r.left || [] })); save('apex-credits', r.coins); const now = pack0(once); note(r.rev, sum(now), core(now)); location.reload();
  }
  const pack0 = (once) => { const s = {}; for (const k of keys()) s[k] = localStorage.getItem(k); s['apex-wallet'] = JSON.stringify({ once }); return s; };
  /** Sends what is new and takes over the server's count. force: 'mine' keeps this phone's progress, 'theirs' the other. */
  async function sync(force) {
    if (!code || busy || clash && !force) return; busy = true; why = ''; tried = Date.now(); const mine = pack(), sm = sum(mine), fresh = sm !== sy.sum, moves = (WALLET.st.p || []).slice(0, 300), base = force === 'mine' && clash ? clash.rev : sy.rev;
    try {
      const r = await call('/sync', { base, moves, save: fresh && force !== 'theirs' ? mine : undefined }, code); WALLET.settle(new Set(moves.map((m) => m[0])), r.coins, r.gems); wait = 0; clash = null;
      if (r.refused && r.refused.length) console.warn('cloud: not counted', r.refused.join(' '));
      if (r.save) { if (fresh && force !== 'theirs' && core(mine) !== sy.core) { clash = { rev: r.rev, save: r.save, coins: r.coins, gems: r.gems }; busy = false; label(); choose(); return; } busy = false; return put(r.save, { ...r, code, left: WALLET.st.p }); }
      if (fresh) note(r.rev, sm, core(mine)); else note(r.rev, sy.sum, sy.core); if (garage && !run) gDraw();
    } catch (e) { why = e.message; wait = Math.min(600e3, (wait || 15e3) * 2); if (e.s === 401) { why = 'This save code no longer works.'; wait = 600e3; } }
    busy = false; label(); if (pg.el.style.display === 'flex' && pg.el.dataset.p === 'main') open();
  }
  const begin = (c) => { code = c; save('rift-code', c); };
  async function start() { WALLET.track(true); const s = pack(), sm = sum(s), n = WALLET.st.p.length; try { const r = await call('/open', { coins: WALLET.coins, gems: WALLET.gems, once: WALLET.st.once, save: s }); begin(r.code); WALLET.settle(new Set(WALLET.st.p.slice(0, n).map((m) => m[0])), r.coins, r.gems); note(r.rev, sm, core(s)); } catch (e) { if (!code) WALLET.track(false); throw e; } label(); gDraw(); }
  async function enter(c) { const r = await call('/sync', { base: 0, moves: [] }, c); if (!r.save) throw new Error('Nothing is saved there yet'); return r; }
  function forget() { code = ''; drop('rift-code'); drop('rift-sync'); sy = { rev: 0, sum: '', at: 0 }; WALLET.track(false); clash = null; label(); }

  // ---- the page
  const css = document.createElement('style'); css.textContent = `.cl>div{width:min(600px,calc(100% - 20px));background:#17181a}.cl h2{margin:0;font:italic 900 22px/1 Inter,system-ui,sans-serif}.cl button{min-height:42px}.cl .bg{background:#d6201f;border-color:#d6201f;color:#fff;font-weight:900}.cl .cd{font:800 clamp(17px,3.1vw,24px)/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em;background:#0f1011;border:1px solid #fff3;border-radius:10px;padding:13px;text-align:center;margin:8px 0;user-select:text;-webkit-user-select:text}.cl .rw{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.cl .rw button{flex:1 1 130px}.cl .mpq,.cl input.cin{width:100%;font:700 18px ui-monospace,Menlo,Consolas,monospace;text-align:center;text-transform:uppercase}.cl .two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}.cl .two div{background:#25272b;border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.5}.cl .two b{display:block;font-size:14px}`; document.head.appendChild(css); pg.el.classList.add('cl');
  const show = (p, h) => { pg.el.dataset.p = p; pg.open(h); }, head = (t) => `<div class="top"><h2>${t}</h2><button data-x>Close</button></div>`, on1 = (k, f) => { const b = pg.el.querySelector(`[data-${k}]`); if (b) b.onclick = () => f(b); return b; }, say = (t) => { const e = pg.el.querySelector('[data-say]'); if (e) e.textContent = t; };
  const ago = (t) => { const m = Math.floor((Date.now() - t) / 6e4); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} days ago`; };
  const twice = (b, k, f) => { if (sure === k) { sure = ''; return f(); } const t = b.textContent; sure = k; b.textContent = 'Tap again to be sure'; setTimeout(() => { if (sure === k) sure = ''; if (b.isConnected) b.textContent = t; }, 4000); };
  const sums = (s, coins, gems) => { const j = (k) => { try { return JSON.parse(s[k]) || {}; } catch (e) { return {}; } }, l = LEVEL.D.level(j('apex-level').xp || 0); return `Level ${l.n}, ${j('apex-prof').races || 0} races<br>${Number(coins).toLocaleString()} coins, ${Number(gems).toLocaleString()} gems`; };
  function open(msg) {
    if (code) {
      show('main', `${head('SAVED ONLINE')}<p>Your save code. With it you get this game back on any phone. Write it down or send it to yourself, and show it to nobody: whoever has it has your game.</p><div class="cd">${esc(code)}</div><div data-say role="status" style="font-size:12px;min-height:16px;font-weight:700">${esc(msg || why || (busy ? 'Saving' : `Last saved ${ago(sy.at)}`))}</div><div class="rw"><button data-copy>Copy</button><button data-send>Send to myself</button><button data-now>Save now</button></div><div class="rw"><button data-new>New code</button><button data-out>Leave on this phone</button><button data-del>Delete online save</button></div>`);
      on1('copy', async () => { try { await navigator.clipboard.writeText(code); say('Copied.'); } catch (e) { say('Hold the code to copy it.'); } }); on1('send', () => { if (navigator.share) navigator.share({ title: 'RIFT3', text: `My RIFT3 save code: ${code}` }).catch(() => {}); else say('Use Copy on this phone.'); }); on1('now', () => { say('Saving'); sync().then(() => { if (pg.el.dataset.p === 'main') open(why || 'Saved.'); }); });
      on1('new', (b) => twice(b, 'new', () => call('/code', {}, code).then((r) => { begin(r.code); open('This is your new code. The old one no longer works.'); }, (e) => say(e.message)))); on1('out', (b) => twice(b, 'out', () => { const c = code; sync().then(() => { forget(); open(`This phone no longer saves online. Your code stays ${c}.`); }); })); on1('del', (b) => twice(b, 'del', () => call('/close', {}, code).then(() => { forget(); open('The online save is deleted. Your game stays on this phone.'); }, (e) => say(e.message)))); return;
    }
    show('off', `${head('SAVE ONLINE')}<p>Keep your cars, skins, coins and gems safe, and get them back on any phone. You get a save code. No email, no phone number.</p><div data-say role="status" style="font-size:13px;min-height:18px;font-weight:700">${esc(msg || (on === false ? 'Saving online is not switched on yet. Your game is safe on this phone.' : ''))}</div><div class="rw"><button class="bg" data-go ${on === false ? 'disabled style="opacity:.5"' : ''}>Save my game online</button><button data-have ${on === false ? 'disabled style="opacity:.5"' : ''}>I have a code</button></div>`);
    on1('go', (b) => { b.disabled = true; say('One moment'); start().then(() => open('Saved.'), (e) => { b.disabled = false; say(e.message); }); }); on1('have', ask4); if (on == null) ask().then((v) => { if (v === false && pg.el.dataset.p === 'off') open(); });
  }
  function ask4() {
    show('code', `${head('ENTER YOUR SAVE CODE')}<p>16 letters and digits. Capitals and dashes do not matter.</p><input class="cin" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Save code" placeholder="XXXX-XXXX-XXXX-XXXX"><div data-say role="status" style="font-size:13px;min-height:18px;font-weight:700;margin-top:6px"></div><div class="rw"><button class="bg" data-ok>Find my game</button></div>`);
    const i = pg.el.querySelector('input'); for (const ev of ['keydown', 'keyup']) i.addEventListener(ev, (e) => e.stopPropagation()); on1('ok', (b) => { const c = i.value.trim(); b.disabled = true; say('Looking'); enter(c).then((r) => found(c, r), (e) => { b.disabled = false; say(e.message); }); });
  }
  function found(c, r) {
    show('found', `${head('IS THIS YOUR GAME?')}<div class="two"><div><b>Saved online</b>${sums(r.save, r.coins, r.gems)}</div><div><b>On this phone now</b>${sums(pack(), WALLET.coins, WALLET.gems)}</div></div><p>Loading it takes the place of what is on this phone.</p><div class="rw"><button class="bg" data-ok>Load my game</button><button data-x>Not now</button></div>`);
    on1('ok', () => { begin(c.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1').replace(/(.{4})(?=.)/g, '$1-')); put(r.save, r); });
  }
  /** Both this phone and another one have played since the last save. Coins and gems of both already count. */
  function choose() {
    if (!clash || !garage || run) return;
    show('clash', `${head('PLAYED ON TWO PHONES')}<p>Coins and gems from both are added up already. Which progress do you want to go on with?</p><div class="two"><div><b>The other phone</b>${sums(clash.save, WALLET.coins, WALLET.gems)}</div><div><b>This phone</b>${sums(pack(), WALLET.coins, WALLET.gems)}</div></div><div class="rw"><button data-th>Use the other phone's</button><button class="bg" data-me>Keep this phone's</button></div>`);
    on1('th', () => sync('theirs')); on1('me', () => sync('mine').then(() => open('Saved.')));
  }

  // ---- by itself: when the garage is quiet and something changed, when the game goes to the background, and once at the start
  const calm = () => garage && !run && !(window.MODES.on) && !document.getElementById('ld') && !(window.privateMatch && (privateMatch.state.active || privateMatch.state.battle));
  let last = ''; setInterval(() => { if (!code || busy || clash || document.hidden || !calm() || Date.now() - tried < Math.max(20e3, wait)) return; const s = sum(pack()); if (s !== last) { last = s; return; } if (s !== sy.sum || (WALLET.st.p || []).length) sync(); }, 3000); // the same twice in a row: nobody is in the middle of something
  document.addEventListener('visibilitychange', () => { if (document.hidden && code && !clash && calm() && (sum(pack()) !== sy.sum || (WALLET.st.p || []).length)) sync(); });
  { const t = setInterval(() => { if (document.getElementById('ld')) return; clearInterval(t); if (code) { if (!WALLET.st.p) WALLET.track(true); sync(); } else ask(); }, 500); }
  const row = document.createElement('button'), label = () => { row.textContent = !code ? 'Save online' : clash ? 'Saved online: choose a save' : why ? 'Saved online: waiting for internet' : 'Saved online'; }; row.onclick = () => clash ? choose() : open(); label(); $m.appendChild(row);
  if (window.LOGIN && LOGIN.news) LOGIN.news.push(() => on && !code && prof.races >= 3 && { k: 'KEEP IT SAFE', t: 'Save online', s: 'No email, no phone number', go: () => open() });
  window.CLOUD = { open, sync, start, enter, forget, pack, get code() { return code; }, get on() { return on; }, get clash() { return clash; }, get why() { return why; }, st: () => sy };
})();
