/* Callout: mid-race, the nearest rival phones you and makes a claim. Call their bluff or bring it.
   Runs after the main game script and uses its globals: bots, names, prog, time, run, done, count,
   nitro, credits, sign, VS, A, $.
   Phone modes:
     phone   - the server rings your real phone through Twilio (needs the Callout server with Twilio keys;
               with Verify on, the number is confirmed by text code first and calls carry a signed token)
     browser - an on-screen phone with speech synthesis; answer with keys 1 / 2 or the buttons
     off     - no calls */
(function () {
  const RV = window.CALLOUT_RIVALS;
  const TRIGGER_AT = 18;          // seconds into the race before the rival calls
  const SECOND_GAP = 35;          // a second, final-lap call comes at least this long after the first
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const S = {
    server: null,                 // 'twilio' | 'browser' | null (no server)
    mode: store.get('callout-mode') || 'browser',
    phone: store.get('callout-phone') || '',
    token: store.get('callout-token') || '',   // signed player token from phone verification
    verify: false, engine: 'scripted',
    hist: (() => { try { return JSON.parse(store.get('callout-hist') || '[]'); } catch (e) { return []; } })(),
    serverRecord: null,             // the record the server keeps for a verified number
    fired: false, fired2: false, called: false, first: null, active: null, fx: null, lastTime: 0, hideAt: 0
  };

  // ---- UI -----------------------------------------------------------------
  const el = (tag, css, parent, text) => {
    const e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  };
  const stage = $('stage');
  const style = el('style', null, document.head);
  style.textContent = `
    @keyframes coRing{0%,100%{transform:rotate(0)}20%{transform:rotate(-12deg)}40%{transform:rotate(12deg)}60%{transform:rotate(-8deg)}80%{transform:rotate(8deg)}}
    #coCard{position:absolute;top:calc(96px + var(--t));right:calc(12px + var(--r));width:250px;z-index:15;display:none;
      background:#121314e6;border:1px solid #ffffff2a;border-radius:14px;padding:10px 12px;box-shadow:0 6px 24px #0008}
    #coCard .who{display:flex;align-items:center;gap:8px;font-size:15px}
    #coCard .ico{display:inline-block;font-size:20px}
    #coCard.ring .ico{animation:coRing .9s infinite}
    #coCard .st{font-size:11px;opacity:.75;margin-top:2px}
    #coCard .ln{font-size:13px;font-weight:500;margin-top:8px;line-height:1.35}
    #coCard .ch{display:flex;gap:8px;margin-top:10px}
    #coCard .ch button{flex:1;padding:9px 6px;border-radius:9px;font-size:13px}
    #coCard .ttl{font-size:22px;font-weight:800;letter-spacing:.5px;margin-top:6px}
    #coCard .tx{font-size:12px;opacity:.85;margin-top:4px;line-height:1.35}
    #coCard.gar{left:50%;right:auto;top:calc(64px + var(--t));transform:translateX(-50%);width:min(330px,calc(100% - 24px));box-sizing:border-box;z-index:40;
      padding:14px 16px;border-radius:18px;background:#101112f2;box-shadow:0 14px 50px #000c;max-height:calc(100% - 76px);overflow:auto;pointer-events:auto}
    #coCard.gar .st{font-size:12px}
    @media (max-height:460px){#coCard.gar{top:calc(6px + var(--t));padding:9px 12px;max-height:calc(100% - 60px)}#coCard.gar .av{width:32px;height:32px;font-size:13px}
      #coCard.gar .ttl{font-size:18px;margin-top:3px}#coCard.gar .stake{margin-top:6px;padding:6px 9px;font-size:12px}#coCard.gar .rec{display:none}#coCard.gar .ch{margin-top:7px}}
    #coCard.gar .ln{font-size:14px}
    .av{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:13px;letter-spacing:.02em;font-weight:900;color:#fff;flex:none}#coCard .av{width:42px;height:42px;font-size:16px}
    #coCard.ring .av{animation:coRing .9s infinite}
    #coCard .ch .yes{background:#1f9d55;border-color:#1f9d55}
    #coCard .ch .no{background:#b3261e;border-color:#b3261e}
    #coCard .stake{margin-top:10px;padding:8px 10px;border-radius:10px;background:#ffffff12;font-size:13px;line-height:1.4}
    #coCard .stake b{color:#ffd27a}
    #coSet{position:absolute;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:#0a0b0ccc}
    #coSet .box{width:min(420px,90%);background:#191a1b;border:1px solid #ffffff22;border-radius:14px;padding:18px}
    #coSet h2{margin:0 0 6px;font-size:20px}
    #coSet p{font-weight:500;font-size:13px;opacity:.8;margin:6px 0 12px;line-height:1.4}
    #coSet input{width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #ffffff33;
      background:#111213;color:#fff;font:inherit;user-select:text;-webkit-user-select:text}
    #coSet .row{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
    #coSet .row button{flex:1;padding:10px;border-radius:8px}
    #coSet button.on{background:#fff;color:#121314;border-color:#fff}
    #coSet .err{color:#ff8a7a;font-size:12px;min-height:16px;margin-top:6px}
    #coSet .ok{color:#7be39a;font-size:12px;margin-top:6px}
    #coSet .small{font-size:11px;opacity:.65;margin-top:8px;line-height:1.4}
    #coCard .tr{margin-top:8px;max-height:120px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;gap:3px}
    #coCard .tr div{font-size:12px;line-height:1.3}
    #coCard .tr .me{color:#ffffff;text-align:right}
    #coCard .rec{font-size:11px;opacity:.7;margin-top:6px}
    /* In a race on a phone: a flat strip, words on the left and answers on the right. fit() finds it a place. */
    #coCard.slim{right:auto;transform:none!important;box-sizing:border-box;width:max-content;max-width:min(370px,46%);padding:6px 8px 6px 11px;border-radius:12px;grid-template-columns:minmax(0,1fr) auto;column-gap:10px;align-items:center}
    #coCard.slim>*{grid-column:1/-1;margin-top:0!important}#coCard.slim .who{font-size:13px;gap:6px}#coCard.slim .ico{font-size:14px}
    #coCard.slim .st{font-size:11px}#coCard.slim .ln{font-size:12px;line-height:1.25}#coCard.slim .tr div{font-size:12px}#coCard.slim .tr div:not(:nth-last-child(-n+2)){display:none}
    #coCard.slim.ask .who,#coCard.slim.ask .ln{grid-column:1}#coCard.slim.ask .st,#coCard.slim.ask .memo,#coCard.slim .rec{display:none}
    #coCard.slim .ch{grid-column:2;grid-row:1/span 2;gap:6px}#coCard.slim .ch button{flex:none;min-width:72px;min-height:48px;padding:4px 8px;font-size:13px;font-weight:700}
    body.arena-on.arena-tch #coCard.slim{width:max-content;right:auto;max-height:none;overflow:visible}
    #coCard.slim .ttl{font-size:16px}#coCard.slim .tx{font-size:11.5px;line-height:1.25}
    #coSet .recs{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:10px 0 2px}
    #coSet .recs div{background:#111213;border:1px solid #ffffff1a;border-radius:8px;padding:6px 4px;text-align:center;font-size:10px;letter-spacing:.3px}
    #coSet .recs b{display:block;font-size:15px;margin-top:2px}`;

  const card = el('div', null, stage); card.id = 'coCard';
  const menuBtn = el('button', null, $('m'));
  menuBtn.onclick = e => { e.stopPropagation(); openSetup(); };
  const panel = el('div', null, stage); panel.id = 'coSet';
  panel.innerHTML = `<div class="box"><h2>Rival calls</h2>
    <p>Mid-race, the rival nearest to you calls and makes a claim. Say <b>"bluff"</b> to call their bluff
    or <b>"bring it"</b> to take them on. Read them right and you get full nitro while they lose pace.
    Read them wrong and they surge past.</p>
    <input id="coPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+15551234567">
    <div id="coVer" style="display:none">
      <div class="row"><button id="coSend">Text me a code</button></div>
      <div id="coCodeRow" style="display:none"><div class="row" style="flex-wrap:nowrap">
        <input id="coCode" inputmode="numeric" autocomplete="one-time-code" placeholder="6-digit code" style="flex:2">
        <button id="coCheck" style="flex:1">Verify</button></div></div>
    </div>
    <div class="small" style="margin-top:12px">Your reads against each rival</div>
    <div class="recs" id="coRec" style="margin-top:4px"></div>
    <div class="ok" id="coOk"></div>
    <div class="err" id="coErr"></div>
    <div class="row"><button data-m="phone">Call my phone</button><button data-m="browser">On-screen phone</button><button data-m="off">Off</button></div>
    <div class="row" id="coNowRow" style="display:none"><button id="coNow">Call me now: get challenged about this car</button></div>
    <div class="row"><button id="coClose">Done</button></div>
    <div class="small" id="coLegal">We only call a number after it confirms a text code. Message and call rates may apply.
      <a href="#" id="coForget" style="color:#ffffff;display:none">Forget my number</a></div></div>`;
  const q = s => panel.querySelector(s);
  const phoneIn = q('#coPhone'), errEl = q('#coErr'), okEl = q('#coOk'), codeIn = q('#coCode');
  for (const inp of [phoneIn, codeIn]) for (const ev of ['keydown', 'keyup']) inp.addEventListener(ev, e => e.stopPropagation());
  const api = async (path, body, auth) => {
    const h = { 'Content-Type': 'application/json' };
    if (auth && S.token) h.Authorization = 'Bearer ' + S.token;
    const res = await fetch(path, { method: 'POST', headers: h, body: JSON.stringify(body || {}) });
    const j = res.status === 204 ? {} : await res.json().catch(() => ({}));
    if (!res.ok) { const e = new Error(j.error || 'Request failed (' + res.status + ')'); e.status = res.status; throw e; }
    return j;
  };
  const verified = () => !S.verify || (S.token && S.phone);
  function setToken(token, phone) {
    S.token = token || ''; store.set('callout-token', S.token);
    if (phone) { S.phone = phone; store.set('callout-phone', phone); }
    label();
  }
  q('#coSend').onclick = async () => {
    if (!savePhone()) return;
    okEl.textContent = ''; errEl.textContent = '';
    try { await api('api/verify/start', { phone: S.phone }); q('#coCodeRow').style.display = ''; okEl.textContent = 'Code sent. Check your texts.'; codeIn.focus(); }
    catch (e) { errEl.textContent = e.message; }
  };
  q('#coCheck').onclick = async () => {
    errEl.textContent = '';
    try {
      const j = await api('api/verify/check', { phone: S.phone, code: codeIn.value.trim() });
      setToken(j.token, j.phone); codeIn.value = ''; q('#coCodeRow').style.display = 'none';
      okEl.textContent = 'Verified. Your rivals can call you now.'; setMode('phone');
    } catch (e) { errEl.textContent = e.message; }
  };
  q('#coForget').onclick = async e => {
    e.preventDefault();
    try { await api('api/forget', {}, true); } catch (err) {}
    setToken(''); S.phone = ''; store.set('callout-phone', ''); phoneIn.value = '';
    okEl.textContent = 'Your number was removed. No more calls.'; setMode('browser');
  };
  panel.querySelectorAll('[data-m]').forEach(b => b.onclick = () => setMode(b.dataset.m));
  panel.querySelector('#coClose').onclick = () => { if (S.mode !== 'phone' || savePhone()) panel.style.display = 'none'; };

  q('#coNow').onclick = () => {
    if (S.mode === 'phone' && !savePhone()) return;
    panel.style.display = 'none'; window.garageCall.now();
  };
  const inGarage = () => typeof garage !== 'undefined' && !!garage;

  function savePhone() {
    const p = phoneIn.value.replace(/[\s()-]/g, '');
    if (!/^\+[1-9]\d{7,14}$/.test(p)) { errEl.textContent = 'Enter the number with country code, like +15551234567.'; return false; }
    S.phone = p; store.set('callout-phone', p); errEl.textContent = ''; label(); return true;
  }
  function setMode(m) {
    if (m === 'phone' && S.server !== 'twilio') {
      errEl.textContent = S.server ? 'This server has no Twilio keys, so it cannot ring a phone. Using the on-screen phone.'
                                   : 'Phone calls need the Callout server (npm start). Using the on-screen phone.';
      m = 'browser';
    } else errEl.textContent = '';
    if (m === 'phone' && !savePhone()) return;
    if (m === 'phone' && S.verify && !verified()) { errEl.textContent = 'Confirm your number with a text code first.'; refresh(); return; }
    S.mode = m; store.set('callout-mode', m); label();
  }
  function label() {
    const eff = effectiveMode();
    menuBtn.textContent = 'Rival calls: ' + (eff === 'phone' ? '•••• ' + S.phone.slice(-4)
      : eff === 'browser' ? 'On-screen phone' : 'Off');
    panel.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === S.mode));
    refresh();
  }
  function refresh() {
    const needCode = S.server === 'twilio' && S.verify && !verified();
    q('#coVer').style.display = needCode ? '' : 'none';
    q('#coForget').style.display = S.verify && S.token ? '' : 'none';
    q('#coLegal').style.display = S.server === 'twilio' ? '' : 'none';
  }
  function openSetup() {
    q('#coNowRow').style.display = inGarage() && S.mode !== 'off' && window.garageCall ? '' : 'none';
    phoneIn.value = S.phone; panel.style.display = 'flex'; label(); drawRecord();
    if (S.token && S.server === 'twilio')
      fetch('api/me', { headers: { Authorization: 'Bearer ' + S.token } }).then(r => r.ok ? r.json() : null)
        .then(j => { if (j) { S.serverRecord = j.record; drawRecord(); } }).catch(() => {});
  }
  // Your reads against each rival. Phone calls are counted by the server too; show whichever knows more.
  function recordFor() {
    const local = RV.record(S.hist), srv = S.serverRecord || {}, out = {};
    for (const n of names) {
      const a = local[n] || { calls: 0, right: 0 }, b = srv[n] || { calls: 0, right: 0 };
      out[n] = b.calls > a.calls ? b : a;
    }
    return out;
  }
  function drawRecord() {
    const rec = recordFor();
    q('#coRec').innerHTML = names.map(n => `<div>${esc(n)}<b>${rec[n].calls ? rec[n].right + '/' + rec[n].calls : '–'}</b></div>`).join('');
    q('#coRec').title = 'Calls you read right against each rival';
  }
  const effectiveMode = () => S.mode === 'phone' && (S.server !== 'twilio' || !S.phone || !verified()) ? 'browser' : S.mode;

  fetch('api/config').then(r => r.ok ? r.json() : null)
    .then(j => { S.server = j && j.mode; S.verify = !!(j && j.verify); S.engine = (j && j.engine) || 'scripted'; label(); })
    .catch(() => { S.server = null; label(); });
  label();

  // ---- card states ------------------------------------------------------------
  let demoOn = false; const spot = () => window.CONTROLS && CONTROLS.place.card;      // [x, y, size]: where the player put the card's middle, as shares of the screen
  /** A phone, also one that says it has a mouse, and a small window: the call is a strip that looks for a free place. */
  const small = () => touch || stage.clientHeight < 620 || stage.clientWidth < 1000;
  function showCard(cls, html, holdSec) {
    card.className = (cls || '') + (inGarage() ? ' gar' : ''); card.innerHTML = html; const slim = small() && !inGarage() && (demoOn || !!spot() || !document.body.classList.contains('arena-on'));
    card.classList.toggle('slim', slim); card.classList.toggle('ask', !!card.querySelector('.ch')); card.style.display = slim ? 'grid' : 'block'; card.style.left = card.style.top = card.style.scale = ''; if (slim) fit();
    S.hideAt = holdSec ? performance.now() + holdSec * 1000 : 0;
  }
  /** The adjuster shows a full-size sample to move about, unless a call is up already. */
  function demo(on) {
    if (on) { demoOn = card.style.display === 'none' || !card.style.display; if (demoOn) showCard('', `${who({ rival: 'ROURKE' }, '')}<div class="ln">“This is where your rivals talk to you. Put it wherever suits your hands.”</div><div class="ch"><button>1 · Bluff!</button><button>2 · Bring it</button></div>`); else if (small() && !inGarage()) { card.classList.add('slim'); card.style.display = 'grid'; } fit(); }
    else if (demoOn) { demoOn = false; card.style.display = 'none'; card.innerHTML = ''; }
  }
  /** The player's own place for the strip if they chose one. Otherwise put it where it covers no button or read-out: under the pause button if that is free, else the nearest place, never over the car. */
  function fit() {
    if (!card.classList.contains('slim') || card.style.display === 'none' || !window.CONTROLS) return;
    const W = stage.clientWidth, H = stage.clientHeight, w = card.offsetWidth, h = card.offsetHeight, my = spot();
    if (my) {
      const s = Math.min(my[2], (W - 8) / w, (H - 8) / h), at = (c, all, half) => Math.max(half + 4, Math.min(all - half - 4, c * all));
      card.style.scale = s === 1 ? '' : s; card.style.left = at(my[0], W, w * s / 2) - w / 2 + 'px'; card.style.setProperty('top', at(my[1], H, h * s / 2) - h / 2 + 'px', 'important'); return;
    }
    card.style.scale = ''; const bs = CONTROLS.boxes(); let best = null;
    for (let y = 6; y + h <= H * .5; y += 4) for (let x = 6; x + w <= W - 6; x += 8) {
      let n = Math.hypot(x + w / 2 - W * .74, (y + h / 2 - H * .27) * 1.5);
      for (const b of bs) n += 40 * Math.sqrt(Math.max(0, Math.min(b[0] + b[2] + 5, x + w) - Math.max(b[0] - 5, x)) * Math.max(0, Math.min(b[1] + b[3] + 5, y + h) - Math.max(b[1] - 5, y)));
      if (!best || n < best[0]) best = [n, x, y];
    }
    if (best) { card.style.left = best[1] + 'px'; card.style.setProperty('top', best[2] + 'px', 'important'); }
  }
  addEventListener('resize', () => setTimeout(fit, 60)); setInterval(fit, 400);      // the view, the map or the buttons may have moved
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const badge = (n, dim) => { const w = RV.who(n); return window.AVATAR ? `<div class="av" style="${AVATAR.css(AVATAR.who(n))};box-shadow:0 0 0 2px ${dim ? '#0000' : w.color}${dim ? ';filter:grayscale(.6) brightness(.8)' : ''}"></div>` : `<div class="av" style="background:${dim ? '#2f3033' : w.color}">${esc(w.short)}</div>`; };      // the round picture of a rival
  const who = (c, st) => c.garage ? `<div class="who">${badge(c.rival)}
    <div><b>${esc(RV.who(c.rival).name)}</b><div class="st">${esc(st)}</div></div></div>` : `<div class="who"><span class="ico phi"></span><b>${esc(RV.who(c.rival).name)}</b></div><div class="st">${esc(st)}</div>`;
  const COLORS = { busted: '#52d273', duel: '#ffffff', burned: '#ff5a4a', fooled: '#ffb02e', missed: '#a3a4a6' };

  // ---- trigger ----------------------------------------------------------------------
  function pickRival() {
    let best = 0, bd = 1e9;
    // Only drivers with a character ring; a big field has others in it.
    bots.forEach((b, i) => { const d = Math.abs(b.p - prog); if (d < bd && !b.extra) { bd = d; best = i; } });
    if (typeof duel !== 'undefined' && duel) best = 0;
    return { i: best, name: names[best], context: bots[best].p > prog ? 'ahead' : 'behind' };
  }

  function fire(round) {
    if (still || S.active || !run || done || !bots.length) return;
    const mode = effectiveMode();
    if (mode === 'off') return;
    round = round === 2 ? 2 : 1;
    if (round === 2) S.fired2 = true; else S.fired = true;
    const r = pickRival();
    // A rival you busted wants revenge on the final lap.
    if (round === 2 && S.first && S.first.key === 'busted') {
      const i = names.indexOf(S.first.rival);
      if (i >= 0 && bots[i]) Object.assign(r, { i, name: names[i], context: bots[i].p > prog ? 'ahead' : 'behind' });
    }
    const c = S.active = { botIndex: r.i, rival: r.name, context: r.context, status: 'dialing', t0: performance.now(),
      round, prev: round === 2 && S.first ? S.first.key : undefined };
    if (mode === 'phone') phoneCall(c); else browserCall(c);
  }

  /** The player rings the nearest rival mid-race: once per race, in place of the rival's own first call if that is still to come. */
  let still = false;                       // no calls from rivals for now (duo.js: only the police ring)
  let caller = null;                       // {can(), go()}: somebody else answers the call button (duo.js: a friend)
  const canCall = () => caller ? caller.can() : !still && run && !done && count <= 0 && !S.active && !S.called && !inGarage() && effectiveMode() !== 'off' &&
    !(window.arena && window.arena.on) && !(window.privateMatch && window.privateMatch.state.active) && !(window.MODES && MODES.on && MODES.on.noCalls) && bots.length > 0;
  function callRival() {
    if (!canCall()) return; if (caller) return caller.go();
    S.called = S.fired = true; const r = pickRival(), mode = effectiveMode();
    const c = S.active = { botIndex: r.i, rival: r.name, context: r.context, status: 'dialing', t0: performance.now(), round: 1, out: true };
    if (mode === 'phone') phoneCall(c); else browserCall(c);
  }
  const callBtn = el('button', 'position:absolute;top:calc(8px + var(--t));left:calc(116px + var(--l));padding:10px 14px;border-radius:8px;background:#1f9d55d9;border-color:#7be39a88;display:none;z-index:5', stage, 'Call rival');
  callBtn.className = 'phi'; { const s = document.createElement('style'); s.textContent = '@media(max-width:740px){#coCall{padding:9px 8px!important;font-size:12px!important}}@media(max-width:600px){#coCall{width:44px;height:36px;padding:0!important;font-size:0!important}#coCall::before{width:18px;height:18px;margin:0!important;vertical-align:middle!important}}'; document.head.appendChild(s); }      // a small phone: clear of the race read-out
  callBtn.id = 'coCall'; callBtn.onclick = e => { e.stopPropagation(); callRival(); callBtn.blur(); };

  // Stadium Battle: a rival rings right after a wreck. hooks.state() gives live battle telemetry,
  // hooks.outcome(o) applies the result to the fight.
  function arenaCall(rival, context, hooks) {
    if (S.active) return false;
    const mode = effectiveMode();
    if (mode === 'off') return false;
    const c = S.active = { rival, context, arena: true, hooks: hooks || {}, status: 'dialing', t0: performance.now(), round: 1 };
    if (mode === 'phone') phoneCall(c); else browserCall(c);
    return true;
  }

  // Garage: a rival saw the car you picked and challenges you to a duel. info: { car, grudge, sub }.
  // hooks.landed(outcome, card) runs once the outcome card is up and offers the duel.
  function garageCall(rival, info, hooks) {
    if (S.active) return false;
    const mode = effectiveMode();
    if (mode === 'off') return false;
    const c = S.active = Object.assign({ rival, context: 'garage', garage: true, hooks: hooks || {}, status: 'dialing', t0: performance.now(), round: 1 }, info);
    if (mode === 'phone') phoneCall(c); else browserCall(c);
    return true;
  }
  /** Drop whatever call is on screen without an outcome (the player left the garage, say). */
  function hangUp() {
    if (S.active) { S.active = null; try { speechSynthesis.cancel(); } catch (e) {} }
    card.style.display = 'none'; S.hideAt = 0;
  }

  // Real phone via the server and Twilio.
  async function phoneCall(c) {
    showCard('ring', who(c, c.out ? 'Connecting you. Your phone will ring…' : 'Calling your phone…'));
    let v;
    try {
      v = await api('api/callout', { phone: S.phone, rival: c.rival, context: c.context, round: c.round, prev: c.prev, car: c.car, grudge: c.grudge }, true);
      if (v.status === 'failed') throw new Error(v.error || 'the call did not go through');
    } catch (e) {
      if (e.status === 401) { setToken(''); }   // token expired or revoked: verify again from the menu
      showCard('', who(c, `Couldn't ring your phone: ${e.message}. Taking the call on screen.`));
      setTimeout(() => S.active === c && browserCall(c), 1800);
      return;
    }
    c.id = v.id; c.key = v.gameKey;
    const telemetry = () => {                      // the live rival talks about the real race
      if (S.active !== c) return;
      api('api/callout/' + c.id + '/race', { key: c.key, race: raceState(c) }).catch(() => {});
      setTimeout(telemetry, 1000);
    };
    if (!c.garage) telemetry();
    const poll = async () => {
      if (S.active !== c) return;
      try { const r = await fetch('api/callout/' + c.id); if (r.ok) v = await r.json(); } catch (e) {}
      if (v.status === 'resolved' || v.status === 'missed' || v.status === 'failed') return land(c, v.outcome, v);
      if (performance.now() - c.t0 > 75000) return land(c, RV.resolve(false, 'none', c.context), {});
      if (v.status === 'ringing') showCard('ring', who(c, 'Your phone is ringing. Pick up!'));
      else if (v.status === 'talking') showCard('', who(c, 'On the line. Say "bluff" or "bring it", or press 1 / 2.') + transcript(v));
      setTimeout(poll, 800);
    };
    poll();
  }

  function transcript(v) {
    const lines = (v.transcript && v.transcript.length ? v.transcript : [{ who: 'rival', text: v.line }]).slice(-5);
    return `<div class="tr">${lines.map(l => `<div class="${l.who === 'player' ? 'me' : ''}">${l.who === 'player' ? 'You: ' : ''}${esc(l.text)}</div>`).join('')}</div>`;
  }
  function raceState(c) {
    if (c.arena) return (c.hooks.state && c.hooks.state()) || {};
    const b = bots[c.botIndex], L = typeof len !== 'undefined' && typeof N !== 'undefined' ? len / N : 1;
    const rk = p => 1 + bots.filter(o => o.p > p).length + (prog > p ? 1 : 0);
    return { place: 1 + bots.filter(o => o.p > prog).length, rivalPlace: b ? rk(b.p) : undefined,
      gap: b ? Math.round((b.p - prog) * L) : undefined, lap: Math.max(1, Math.floor(prog / N) + 1),
      laps: typeof LAPS !== 'undefined' ? LAPS : 2, speed: typeof v !== 'undefined' ? Math.round(Math.abs(v) * 3.6) : undefined,
      nitro: typeof nitro !== 'undefined' ? nitro : undefined };
  }

  // Pausing a race or a battle puts an on-screen call on hold; on return the rival says the line again.
  // (A real phone call can't be held from here.)
  const onHold = (c) => !c.garage && !c.id && !run && !done;
  function hold(c) {
    const h = onHold(c); if (h === !!c.held) return h; c.held = h;
    if (h) { hush(); if (c.status === 'talking') try { speechSynthesis.cancel(); } catch (e) {} }
    else if (c.waiting) { const f = c.waiting; c.waiting = null; f(); }
    else if (c.status === 'talking' && c.say) c.say();
    return h;
  }

  // On-screen phone: ring, speak the claim, then wait for 1 / 2.
  function browserCall(c) {
    const m = RV.makeCallout(c.rival, c.context, Math.random, RV.bluffRate(S.hist), { car: c.car, grudge: c.grudge });
    if (c.round === 2) m.intro = c.prev === 'busted' ? `It's ${m.spoken}. Remember me? Final lap.` : `${m.spoken} again. Final lap.`;
    else if (c.out) m.intro = `${m.spoken} here. You're calling me?`;
    else if (!c.garage && !c.arena && RV.memoryLine) { c.memo = RV.memoryLine(c.rival, S.hist); if (c.memo) m.intro += ' ' + c.memo; }
    Object.assign(c, { bluff: m.bluff, line: m.line, status: 'ringing' });
    const talk = () => {
      if (S.active !== c || c.status !== 'ringing') return;
      if (onHold(c)) { c.waiting = talk; return; }          // paused: the rival waits for the player to come back
      c.status = 'talking'; hush();
      showCard('', who(c, 'On the line' + (c.sub ? ' · ' + c.sub : '')) + (c.memo ? `<div class="ln memo" style="opacity:.75">“${esc(c.memo)}”</div>` : '') + `<div class="ln">“${esc(m.line)}”</div>
        <div class="ch"><button data-c="bluff">1 · Bluff!</button><button data-c="accept">2 · Bring it</button></div>`);
      card.querySelectorAll('[data-c]').forEach(b => b.onpointerdown = e => { e.stopPropagation(); answer(c, b.dataset.c); });
      c.say = () => { speak(`${m.intro} ${m.line}`, m.rival); c.deadline = performance.now() + 9000 + (m.line.length + (c.memo || '').length) * 45; };
      c.say();
    };
    if (c.out) {                                 // the player dialled: let it ring, then the rival picks up
      showCard('ring', who(c, 'Calling…') + (c.garage ? '<div class="ch"><button class="no">Hang up</button></div>' : ''));
      const no = card.querySelector('.no'); if (no) no.onclick = e => { e.stopPropagation(); hush(); hangUp(); };
      c.pickUp = () => {}; c.decline = () => { hush(); hangUp(); };
      ring(); setTimeout(talk, 2600); return;
    }
    if (!c.garage) { showCard('ring', who(c, 'Incoming call…')); ring(); setTimeout(talk, 2200); return; }
    // In the garage there is time to let it ring: pick up, or let them stew.
    c.pickUp = talk;
    c.decline = () => { if (S.active === c && c.status === 'ringing') { hush(); land(c, RV.resolve(c.bluff, 'none', c.context), {}); } };
    showCard('ring', who(c, 'Incoming call' + (c.sub ? ' · ' + c.sub : '…')) +
      '<div class="ch"><button class="yes" data-r="1">1 · Answer</button><button class="no" data-r="0">2 · Decline</button></div>');
    card.querySelectorAll('[data-r]').forEach(b => b.onclick = e => { e.stopPropagation(); if (b.dataset.r === '1') talk(); else c.decline(); });
    let n = 0;
    (function again() {
      if (S.active !== c || c.status !== 'ringing') return;
      if (n++ >= 5) return c.decline();
      ring(); try { if (navigator.vibrate) navigator.vibrate([350, 200, 350]); } catch (e) {}
      setTimeout(again, 3000);
    })();
  }
  function answer(c, choice) {
    if (S.active !== c || c.status !== 'talking' || !('bluff' in c)) return;
    const o = RV.resolve(c.bluff, choice, c.context);
    speak(o.reply, c.rival);
    land(c, o, { bluff: c.bluff, choice });
  }
  addEventListener('keydown', e => {
    const c = S.active;
    if (c && c.garage && c.status === 'ringing' && c.pickUp && !e.repeat && (e.key === '1' || e.key === '2')) { if (e.key === '1') c.pickUp(); else c.decline(); }
    else if (e.key === '1' && c) answer(c, 'bluff');
    else if (e.key === '2' && c) answer(c, 'accept');
    else if ((e.key === 'p' || e.key === 'P') && !e.repeat && run && !done && !S.active && !(window.arena && window.arena.on)) fire(S.fired ? 2 : 1);
  });

  // ---- outcome ---------------------------------------------------------------------
  function land(c, o, v) {
    if (S.active !== c) return;
    S.active = null;
    if (c.arena) o = Object.assign({}, o, { text: (RV.ARENA_TEXT && RV.ARENA_TEXT[o.key]) || o.text, nitro: null });
    const b = c.arena || c.garage ? null : bots[c.botIndex];
    if (b) {
      if (S.fx) endFx();
      b.top0 = b.top; b.top = Math.max(20, b.top + o.rivalDelta);
      S.fx = { b, until: time + o.seconds };
    }
    if (!c.arena && !c.garage && (c.round !== 2 || !S.first)) S.first = { rival: c.rival, key: o.key, at: time };
    if (c.arena && c.hooks.outcome) try { c.hooks.outcome(o, v); } catch (e) {}
    if (o.key !== 'missed' || (v && v.bluff != null)) {
      S.hist = S.hist.concat([{ rival: c.rival, choice: v && v.choice || 'none', outcome: o.key, at: Date.now() }]).slice(-60);
      store.set('callout-hist', JSON.stringify(S.hist));
      if (S.serverRecord && S.serverRecord[c.rival] && o.key !== 'missed') {   // keep the server copy in step until refetched
        S.serverRecord[c.rival].calls++; if (o.key === 'busted' || o.key === 'duel') S.serverRecord[c.rival].right++;
      }
    }
    const rec = recordFor()[c.rival];
    if (o.nitro === 'full') nitro = 1; else if (o.nitro === 'empty') nitro = 0;
    if (o.credits && window.DRIVERS && window.DRIVERS.perk('nova')) o.credits += 100;
    if (o.credits) { WALLET.give('coins', o.credits, 'call'); }
    if (!c.arena && !c.garage) sign(o.title);
    const truth = v && v.bluff != null ? (v.bluff ? 'They were bluffing.' : 'They were telling the truth.') : '';
    const heard = v && v.heard ? `You said “${esc(v.heard)}”. ` : '';
    showCard('', `${c.garage ? who(c, 'Call ended') : `<div class="who"><span class="ico phi"></span><b>${esc(RV.who(c.rival).name)}</b></div>`}
      <div class="ttl" style="color:${COLORS[o.key]}">${esc(o.title)}</div>
      <div class="tx">${heard}${esc(truth)} ${esc(o.text)}${o.credits ? ` +${o.credits} coins.` : ''}</div>
      ${rec && rec.calls ? `<div class="rec">Your reads on ${esc(c.rival)}: ${rec.right} of ${rec.calls}</div>` : ''}`, 6);
    if (c.garage && c.hooks.landed) try { c.hooks.landed(o, card); } catch (e) { console.error(e); }
  }
  function endFx() { if (S.fx) { S.fx.b.top = S.fx.b.top0; S.fx = null; } }

  // ---- audio -----------------------------------------------------------------------
  let bells = [];
  const hush = () => { for (const o of bells) try { o.stop(); } catch (e) {} bells = []; };
  function ring() {
    if (typeof muted !== 'undefined' && muted) return;
    if (typeof A === 'undefined' || !A || A.state !== 'running') return;
    const t = A.currentTime;
    for (let k = 0; k < 2; k++) for (const f of [440, 480]) {
      const o = A.createOscillator(), g = A.createGain();
      o.frequency.value = f; g.gain.value = 0;
      g.gain.setValueAtTime(.06, t + k * 1.1); g.gain.setValueAtTime(0, t + k * 1.1 + .8);
      o.connect(g).connect(A.destination); o.start(t + k * 1.1); o.stop(t + k * 1.1 + .85); bells.push(o);
    }
  }
  const PITCH = { MERCER: 1.15, BRANDT: .9, COLE: 1.25, HARLOW: .8, ROURKE: 1, KANE: .6 };
  function speak(text, rival) {
    if (!window.speechSynthesis || (typeof muted !== 'undefined' && muted)) return;
    try {
      // keep the game's commentator and coach quiet while the rival talks
      if (typeof VS !== 'undefined' && !S.vs) { S.vs = { an: VS.an, co: VS.co }; VS.an = 0; VS.co = 0; }
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const en = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
      if (en.length) u.voice = en[Object.keys(PITCH).indexOf(rival) % en.length] || en[0];
      u.pitch = PITCH[rival] || 1; u.rate = 1.05;
      u.onend = u.onerror = () => { if (S.vs && !S.active) { VS.an = S.vs.an; VS.co = S.vs.co; S.vs = null; } };
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  // ---- per-frame bookkeeping ----------------------------------------------------------
  function tick() {
    if (time + .5 < S.lastTime) {           // a new race started
      endFx(); S.fired = S.fired2 = S.called = false; S.first = null; S.active = null; card.style.display = 'none';
    }
    S.lastTime = time;
    { const d = canCall() ? '' : 'none'; if (callBtn.style.display !== d) callBtn.style.display = d; }
    const inArena = window.arena && window.arena.on;
    if (inArena) { /* the arena places its own calls */ }
    else if (run && !done && count <= 0 && !S.fired && time >= (window.MODES && MODES.callAt || TRIGGER_AT)) fire(1);
    // Second call: final lap, once the first has settled and enough time has passed.
    else if (run && !done && LAPS > 1 && S.first && !S.fired2 && !S.active && typeof N !== 'undefined' &&
             Math.floor(prog / N) + 1 >= LAPS && time - S.first.at >= SECOND_GAP) fire(2);
    const c = S.active;
    if (c && !hold(c) && c.status === 'talking' && c.deadline && performance.now() > c.deadline) {
      const o = RV.resolve(c.bluff, 'none', c.context);
      land(c, o, { bluff: c.bluff });
      speak(o.reply, c.rival);
    }
    if (S.fx && (time >= S.fx.until || done)) endFx();
    if (S.active && S.active.garage && !inGarage()) { hush(); hangUp(); }
    if (done && S.active && !S.active.garage && !inArena) { S.active = null; card.style.display = 'none'; }
    if (S.active && S.active.arena && !inArena) { S.active = null; card.style.display = 'none'; }
    if (S.hideAt && performance.now() > S.hideAt) { card.style.display = 'none'; S.hideAt = 0; }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  window.callout = { fire, callRival, arenaCall, garageCall, hangUp, showCard, demo, fit, speak, card, who, badge, full: (n) => RV.who(n).name, esc, state: S, mode: effectiveMode, set caller(c) { caller = c; }, set still(b) { still = b; } };
})();
