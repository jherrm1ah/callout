/* Callout: mid-race, the nearest rival phones you and makes a claim. Call their bluff or bring it.
   Runs after the main game script and uses its globals: bots, names, prog, time, run, done, count,
   nitro, credits, sign, VS, A, $.
   Phone modes:
     phone   - the server rings your real phone through Twilio (needs the Callout server with Twilio keys)
     browser - an on-screen phone with speech synthesis; answer with keys 1 / 2 or the buttons
     off     - no calls */
(function () {
  const RV = window.CALLOUT_RIVALS;
  const TRIGGER_AT = 18;          // seconds into the race before the rival calls
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const S = {
    server: null,                 // 'twilio' | 'browser' | null (no server)
    mode: store.get('callout-mode') || 'browser',
    phone: store.get('callout-phone') || '',
    fired: false, active: null, fx: null, lastTime: 0, hideAt: 0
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
      background:#0b1220e6;border:1px solid #ffffff2a;border-radius:14px;padding:10px 12px;box-shadow:0 6px 24px #0008}
    #coCard .who{display:flex;align-items:center;gap:8px;font-size:15px}
    #coCard .ico{display:inline-block;font-size:20px}
    #coCard.ring .ico{animation:coRing .9s infinite}
    #coCard .st{font-size:11px;opacity:.75;margin-top:2px}
    #coCard .ln{font-size:13px;font-weight:500;margin-top:8px;line-height:1.35}
    #coCard .ch{display:flex;gap:8px;margin-top:10px}
    #coCard .ch button{flex:1;padding:9px 6px;border-radius:9px;font-size:13px}
    #coCard .ttl{font-size:22px;font-weight:800;letter-spacing:.5px;margin-top:6px}
    #coCard .tx{font-size:12px;opacity:.85;margin-top:4px;line-height:1.35}
    #coSet{position:absolute;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:#050a14cc}
    #coSet .box{width:min(420px,90%);background:#0f1a2c;border:1px solid #ffffff22;border-radius:14px;padding:18px}
    #coSet h2{margin:0 0 6px;font-size:20px}
    #coSet p{font-weight:500;font-size:13px;opacity:.8;margin:6px 0 12px;line-height:1.4}
    #coSet input{width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #ffffff33;
      background:#0a1220;color:#fff;font:inherit;user-select:text;-webkit-user-select:text}
    #coSet .row{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
    #coSet .row button{flex:1;padding:10px;border-radius:8px}
    #coSet button.on{background:#e8761f;border-color:#e8761f}
    #coSet .err{color:#ff8a7a;font-size:12px;min-height:16px;margin-top:6px}`;

  const card = el('div', null, stage); card.id = 'coCard';
  const menuBtn = el('button', null, $('m'));
  menuBtn.onclick = e => { e.stopPropagation(); openSetup(); };
  const panel = el('div', null, stage); panel.id = 'coSet';
  panel.innerHTML = `<div class="box"><h2>Rival calls</h2>
    <p>Mid-race, the rival nearest to you calls and makes a claim. Say <b>"bluff"</b> to call their bluff
    or <b>"bring it"</b> to take them on. Read them right and you get full nitro while they lose pace.
    Read them wrong and they surge past.</p>
    <input id="coPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+15551234567">
    <div class="err" id="coErr"></div>
    <div class="row"><button data-m="phone">Call my phone</button><button data-m="browser">On-screen phone</button><button data-m="off">Off</button></div>
    <div class="row"><button id="coClose">Done</button></div></div>`;
  const phoneIn = panel.querySelector('#coPhone'), errEl = panel.querySelector('#coErr');
  for (const ev of ['keydown', 'keyup']) phoneIn.addEventListener(ev, e => e.stopPropagation());
  panel.querySelectorAll('[data-m]').forEach(b => b.onclick = () => setMode(b.dataset.m));
  panel.querySelector('#coClose').onclick = () => { if (S.mode !== 'phone' || savePhone()) panel.style.display = 'none'; };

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
    S.mode = m; store.set('callout-mode', m); label();
  }
  function label() {
    const eff = effectiveMode();
    menuBtn.textContent = 'Rival calls: ' + (eff === 'phone' ? '•••• ' + S.phone.slice(-4)
      : eff === 'browser' ? 'On-screen phone' : 'Off');
    panel.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === S.mode));
  }
  function openSetup() { phoneIn.value = S.phone; panel.style.display = 'flex'; label(); }
  const effectiveMode = () => S.mode === 'phone' && (S.server !== 'twilio' || !S.phone) ? 'browser' : S.mode;

  fetch('api/config').then(r => r.ok ? r.json() : null).then(j => { S.server = j && j.mode; label(); })
    .catch(() => { S.server = null; label(); });
  label();

  // ---- card states ------------------------------------------------------------
  function showCard(cls, html, holdSec) {
    card.className = cls || ''; card.innerHTML = html; card.style.display = 'block';
    S.hideAt = holdSec ? performance.now() + holdSec * 1000 : 0;
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const who = (c, st) => `<div class="who"><span class="ico">📞</span><b>${esc(c.rival)}</b></div><div class="st">${esc(st)}</div>`;
  const COLORS = { busted: '#52d273', duel: '#3aa0ff', burned: '#ff5a4a', fooled: '#ffb02e', missed: '#9aa4b2' };

  // ---- trigger ----------------------------------------------------------------------
  function pickRival() {
    let best = 0, bd = 1e9;
    bots.forEach((b, i) => { const d = Math.abs(b.p - prog); if (d < bd) { bd = d; best = i; } });
    if (typeof duel !== 'undefined' && duel) best = 0;
    return { i: best, name: names[best], context: bots[best].p > prog ? 'ahead' : 'behind' };
  }

  function fire() {
    if (S.active || !run || done || !bots.length) return;
    const mode = effectiveMode();
    if (mode === 'off') return;
    S.fired = true;
    const r = pickRival();
    const c = S.active = { botIndex: r.i, rival: r.name, context: r.context, status: 'dialing', t0: performance.now() };
    if (mode === 'phone') phoneCall(c); else browserCall(c);
  }

  // Real phone via the server and Twilio.
  async function phoneCall(c) {
    showCard('ring', who(c, 'Calling your phone…'));
    let v;
    try {
      const res = await fetch('api/callout', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: S.phone, rival: c.rival, context: c.context }) });
      v = await res.json();
      if (!res.ok) throw new Error(v.error || 'call failed');
    } catch (e) {
      showCard('', who(c, `Couldn't ring your phone: ${e.message}. Taking the call on screen.`));
      setTimeout(() => S.active === c && browserCall(c), 1800);
      return;
    }
    c.id = v.id;
    const poll = async () => {
      if (S.active !== c) return;
      try { v = await (await fetch('api/callout/' + c.id)).json(); } catch (e) {}
      if (v.status === 'resolved' || v.status === 'missed' || v.status === 'failed') return land(c, v.outcome, v);
      if (performance.now() - c.t0 > 75000) return land(c, RV.resolve(false, 'none'), {});
      if (v.status === 'ringing') showCard('ring', who(c, 'Your phone is ringing. Pick up!'));
      else if (v.status === 'talking') showCard('', who(c, 'On the line. Say "bluff" or "bring it".') + `<div class="ln">“${esc(v.line)}”</div>`);
      setTimeout(poll, 800);
    };
    poll();
  }

  // On-screen phone: ring, speak the claim, then wait for 1 / 2.
  function browserCall(c) {
    const m = RV.makeCallout(c.rival, c.context);
    Object.assign(c, { bluff: m.bluff, line: m.line, status: 'ringing' });
    showCard('ring', who(c, 'Incoming call…'));
    ring();
    setTimeout(() => {
      if (S.active !== c) return;
      c.status = 'talking';
      showCard('', who(c, 'On the line') + `<div class="ln">“${esc(m.line)}”</div>
        <div class="ch"><button data-c="bluff">1 · Bluff!</button><button data-c="accept">2 · Bring it</button></div>`);
      card.querySelectorAll('[data-c]').forEach(b => b.onpointerdown = e => { e.stopPropagation(); answer(c, b.dataset.c); });
      speak(`${m.intro} ${m.line}`, m.rival);
      c.deadline = performance.now() + 9000 + m.line.length * 45;
    }, 2200);
  }
  function answer(c, choice) {
    if (S.active !== c || c.status !== 'talking' || !('bluff' in c)) return;
    const o = RV.resolve(c.bluff, choice);
    speak(o.reply, c.rival);
    land(c, o, { bluff: c.bluff, choice });
  }
  addEventListener('keydown', e => {
    const c = S.active;
    if (e.key === '1' && c) answer(c, 'bluff');
    else if (e.key === '2' && c) answer(c, 'accept');
    else if ((e.key === 'p' || e.key === 'P') && !e.repeat && run && !done && !S.active) fire();
  });

  // ---- outcome ---------------------------------------------------------------------
  function land(c, o, v) {
    if (S.active !== c) return;
    S.active = null;
    const b = bots[c.botIndex];
    if (b) {
      if (S.fx) endFx();
      b.top0 = b.top; b.top = Math.max(20, b.top + o.rivalDelta);
      S.fx = { b, until: time + o.seconds };
    }
    if (o.nitro === 'full') nitro = 1; else if (o.nitro === 'empty') nitro = 0;
    if (o.credits) { credits += o.credits; store.set('apex-credits', credits); }
    sign(o.title);
    const truth = v && v.bluff != null ? (v.bluff ? 'They were bluffing.' : 'They were telling the truth.') : '';
    const heard = v && v.heard ? `You said “${esc(v.heard)}”. ` : '';
    showCard('', `<div class="who"><span class="ico">📞</span><b>${esc(c.rival)}</b></div>
      <div class="ttl" style="color:${COLORS[o.key]}">${esc(o.title)}</div>
      <div class="tx">${heard}${esc(truth)} ${esc(o.text)}${o.credits ? ` +${o.credits} credits.` : ''}</div>`, 6);
  }
  function endFx() { if (S.fx) { S.fx.b.top = S.fx.b.top0; S.fx = null; } }

  // ---- audio -----------------------------------------------------------------------
  function ring() {
    if (typeof A === 'undefined' || !A || A.state !== 'running') return;
    const t = A.currentTime;
    for (let k = 0; k < 2; k++) for (const f of [440, 480]) {
      const o = A.createOscillator(), g = A.createGain();
      o.frequency.value = f; g.gain.value = 0;
      g.gain.setValueAtTime(.06, t + k * 1.1); g.gain.setValueAtTime(0, t + k * 1.1 + .8);
      o.connect(g).connect(A.destination); o.start(t + k * 1.1); o.stop(t + k * 1.1 + .85);
    }
  }
  const PITCH = { NEONDAY: 1.15, FRACTAL: .9, KADA: 1.25, ORBIT: .8, VOLT: 1 };
  function speak(text, rival) {
    if (!window.speechSynthesis) return;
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
      endFx(); S.fired = false; S.active = null; card.style.display = 'none';
    }
    S.lastTime = time;
    if (run && !done && count <= 0 && !S.fired && time >= TRIGGER_AT) fire();
    const c = S.active;
    if (c && c.status === 'talking' && c.deadline && performance.now() > c.deadline) {
      land(c, RV.resolve(c.bluff, 'none'), { bluff: c.bluff });
      speak(RV.OUTCOMES.missed.reply, c.rival);
    }
    if (S.fx && (time >= S.fx.until || done)) endFx();
    if (done && S.active) { S.active = null; card.style.display = 'none'; }
    if (S.hideAt && performance.now() > S.hideAt) { card.style.display = 'none'; S.hideAt = 0; }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  window.callout = { fire, state: S };
})();
