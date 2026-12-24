// What greets you on Home: the daily login reward (shared/skins.js says what each day pays) and the banner that shows
// what is on right now, with a GO button. Exposes window.LOGIN.
(() => {
  if (!window.SKINS || !window.MODES || !window.VAULT || typeof gDraw !== 'function') return;
  const SK = window.SKINS, D = SK.D, pg = MODES.page(), stage = document.getElementById('stage');
  const st = (() => { try { const s = JSON.parse(load('apex-login') || '{}'); return { d: String(s.d || ''), n: s.n | 0 }; } catch (e) { return { d: '', n: 0 }; } })();
  const wait = () => MODES.fresh() ? null : D.waiting(st, SK.today());                 // a brand new player drives first
  const css = document.createElement('style'); css.textContent = `.lg>div{width:min(780px,calc(100% - 20px));background:#17181a}.lg h2{margin:0;font:italic 900 24px/1 Inter,system-ui,sans-serif}.lg .g{display:grid;grid-template-columns:repeat(3,1fr) 1.7fr;grid-template-rows:1fr 1fr;gap:7px;margin:10px 0;height:min(212px,52vh)}
.lg .d{position:relative;border-radius:9px;background:#2a2c30;overflow:hidden;padding:7px 9px;display:flex;flex-direction:column;justify-content:space-between;border:2px solid #0000;box-sizing:border-box;min-height:0}.lg .d small{font:700 11px Inter,system-ui,sans-serif;opacity:.85}.lg .d b{font:900 17px/1.1 Inter,system-ui,sans-serif}.lg .d b i{font:700 10px Inter,system-ui,sans-serif}
.lg .now{border-color:#fff;background-color:#d6201f}.lg .got{opacity:.5}.lg .got:after{content:"";position:absolute;right:9px;top:8px;width:7px;height:13px;border:solid #7fe3a0;border-width:0 3px 3px 0;transform:rotate(42deg)}.lg .big{grid-column:4;grid-row:1/3}.lg .big b{font-size:22px;font-style:italic;text-shadow:0 2px 8px #000}.lg .pic>*{position:relative}.lg .pic>div{position:absolute;-webkit-mask-image:linear-gradient(#0000,#000 14%,#000 62%,#0000);mask-image:linear-gradient(#0000,#000 14%,#000 62%,#0000)}.lg .pic b{font-size:14px}.lg .big b{font-size:22px!important}.lg .pic small,.lg .pic b{text-shadow:0 1px 5px #000,0 0 2px #000}.lg .go{min-height:44px;padding:0 26px;border:0;border-radius:9px;font:900 15px Inter,system-ui,sans-serif;background:#fff;color:#121314}
#bn{position:absolute;right:calc(14px + var(--r));top:calc(60px + var(--t));width:min(270px,34%);height:84px;border:0;border-radius:10px;overflow:hidden;padding:0;color:#fff;text-align:left;background:#1c1d20;pointer-events:auto;box-shadow:0 4px 18px #0007}#bn .p{position:absolute;inset:0;background:linear-gradient(105deg,#d6201f 34%,#8f0d0c)}#bn .p:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0b0b0de0 20%,#0b0b0d00 78%)}#bn .p.c:after{background:repeating-linear-gradient(115deg,#0000 0 16px,#0002 16px 32px)}
#bn .t{position:absolute;left:12px;top:9px;right:70px;line-height:1.15}#bn .t small{font:800 9.5px Inter,system-ui,sans-serif;letter-spacing:.13em;display:block;opacity:.92}#bn .t b{font:italic 900 18px/1.05 Inter,system-ui,sans-serif;display:block;margin:3px 0 4px}#bn .t span{font:600 11px Inter,system-ui,sans-serif;opacity:.95}#bn .go{position:absolute;right:10px;bottom:10px;background:#fff;color:#121314;font:italic 900 14px Inter,system-ui,sans-serif;padding:7px 14px;border-radius:6px}#bn .o{position:absolute;right:12px;top:9px;display:flex;gap:4px}#bn .o i{width:5px;height:5px;border-radius:50%;background:#fff6}#bn .o i.on{background:#fff}`; document.head.appendChild(css); pg.el.classList.add('lg');

  // ---- the seven days
  const avs = () => window.AVATAR ? AVATAR.st.got : [], what = (i) => D.pays(i, SK.st.own, avs());
  function open(got) {
    const w = wait(), done = w ? w.i : (st.n % 7 || (st.n ? 7 : 0)), cells = D.WEEK.map((q, i) => { const p = i < done && q.skin && SK.own(q.skin) ? { skin: q.skin } : i < done && q.av && avs().includes(q.av) ? { av: q.av } : what(i), a = p.av && AVATARDATA.of(p.av), s = p.skin && SK.of(p.skin), c = (i < done ? ' got' : w && i === w.i ? ' now' : '') + (i === 6 ? ' big' : '') + (s ? ' pic' : ''); return `<div class="d${c}">${s ? VAULT.pic(p.skin, i === 6 ? '15%' : '-4%') : a ? `<span style="position:absolute;right:5px;top:5px;width:min(42px,42%);aspect-ratio:1;max-height:44%;border-radius:8px;${AVATAR.css(p.av)}"></span>` : ''}<small>${w && i === w.i ? 'TODAY' : 'DAY ' + (i + 1)}</small><b>${a ? `${a.name}<br><i>avatar card</i>` : s ? `${s.name}<br><i>${D.TIERS[s.tier][0]} skin</i>` : `${p.cr.toLocaleString()}<br><i>coins</i>`}</b></div>`; });
    pg.open(`<div class="top"><h2>DAILY REWARDS</h2><button data-x>Close</button></div><p style="margin:4px 0 0;opacity:.85">Come back on seven days for the First Light skin. A day you miss costs nothing: your next reward waits.</p><div class="g">${cells.join('')}</div><div style="display:flex;justify-content:flex-end;align-items:center;gap:12px"><span style="font-size:12px;opacity:.85">${typeof got === 'string' ? `<b>${got}</b> ` : ''}${w ? '' : 'Come back tomorrow for the next one.'}</span>${w ? '<button class="go" data-take>TAKE TODAY\'S REWARD</button>' : ''}</div>`);
    const b = pg.el.querySelector('[data-take]'); if (b) b.onclick = take;
  }
  function take() {
    const w = wait(); if (!w) return; const p = what(w.i); st.d = SK.today(); st.n = w.n + 1; save('apex-login', JSON.stringify(st));
    if (p.skin) SK.add(p.skin); else if (p.av) AVATAR.give(p.av); else MODES.money(p.cr); try { if (window.GEAR && GEAR.clunk) GEAR.clunk(); } catch (e) {} gDraw(); open(p.av ? `The ${AVATARDATA.of(p.av).name} avatar is yours. Tap your picture on Home to show it.` : p.skin ? `${SK.of(p.skin).name} is in your Vault.` : `+${p.cr.toLocaleString()} coins.`);
  }

  // ---- by itself once a day, when Home is quiet
  const quiet = () => garage && lscr === 'home' && !document.getElementById('ld') && !document.hidden && !(window.GARAGE && GARAGE.playing) && !(window.callout && callout.state.active) && ![...stage.querySelectorAll('.mpage,#entry,#pm,#arintro,#rep,#ctl,#coSet,#coBook,#grPick')].some((e) => e.style.display && e.style.display !== 'none');
  let asked = '', calm = 0; setInterval(() => { if (!garage && pg.el.style.display === 'flex') pg.shut(); calm = quiet() ? calm + 1 : 0; const t = SK.today(); if (calm > 3 && asked !== t && wait()) { asked = t; open(); } }, 400);

  // ---- the banner
  const G = window.GHOST, left = (ms) => { const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5); return d ? `${d} day${d > 1 ? 's' : ''} ${h} h left` : `${h} h ${Math.floor(ms % 36e5 / 6e4)} min left`; }, night = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n; };
  const NEWS = [
    () => wait() && { k: 'TODAY', t: 'Daily reward', s: 'Waiting for you', go: () => open() },
    () => { const d = SK.deal(), s = SK.of(d.id); return SK.own(d.id) ? null : { k: 'IN THE MARKET', t: s.name, s: `30% off, ${left(night())}`, pic: VAULT.pic(d.id, '-30%'), go: () => VAULT.open(d.id) }; },
    () => G && window.trial && { k: 'RACE OF THE WEEK', t: G.TRACKS[G.weekMap(G.week())].n, s: left(G.weekEnds(G.week()) - Date.now()), go: () => trial.openWeek() },
    () => { const C = window.CHALLENGES; if (!C) return null; const n = C.LIST.filter((c) => C.st[c.id]).length; return n < C.LIST.length ? { k: 'CHALLENGES', t: `${n} of ${C.LIST.length} done`, s: '900 coins for each new one', go: () => CAREER.open(false, 'chal') } : null; },
  ];
  let now = 0; const list = () => NEWS.map((f) => { try { return f(); } catch (e) { return null; } }).filter(Boolean);
  function fill(b) { const L = list(); if (!L.length) { b.style.display = 'none'; return; } now %= L.length; const q = L[now]; b.innerHTML = `<div class="p${q.pic ? '' : ' c'}">${q.pic || ''}</div><div class="t"><small>${q.k}</small><b>${q.t}</b><span>${q.s}</span></div><div class="go">GO</div><div class="o">${L.map((_, i) => `<i class="${i === now ? 'on' : ''}"></i>`).join('')}</div>`; b.onclick = q.go; }
  const g0 = gDraw; gDraw = function () { const r = g0.apply(this, arguments); if (lscr !== 'home' || MODES.fresh()) return r; const b = document.createElement('button'); b.id = 'bn'; fill(b); GU.appendChild(b); return r; };
  setInterval(() => { const b = document.getElementById('bn'); if (!b || !garage || lscr !== 'home' || document.hidden) return; now++; fill(b); }, 6000);
  // Settings, More: the repair. The same button shows up on the loading screen when loading takes long.
  { const m = document.getElementById('m'), b = document.createElement('button'); let sure = 0; b.textContent = 'Fix game'; b.onclick = () => { if (b.disabled) return; if (Date.now() - sure > 4000) { sure = Date.now(); b.textContent = 'Tap again: gets the game files afresh'; setTimeout(() => { if (!b.disabled) b.textContent = 'Fix game'; }, 4000); return; } b.disabled = true; ASSETS.fix((p) => { b.textContent = `Fixing ${Math.round(p * 100)}%`; }); }; m.appendChild(b); }
  window.LOGIN = { open, take, wait, st, news: NEWS, quiet };
})();
