// What greets you on Home: the daily login reward (shared/skins.js says what each day pays). Exposes window.LOGIN.
(() => {
  if (!window.SKINS || !window.MODES || !window.VAULT || typeof gDraw !== 'function') return;
  const SK = window.SKINS, D = SK.D, pg = MODES.page(), stage = document.getElementById('stage');
  const st = (() => { try { const s = JSON.parse(load('apex-login') || '{}'); return { d: String(s.d || ''), n: s.n | 0 }; } catch (e) { return { d: '', n: 0 }; } })();
  const wait = () => MODES.fresh() ? null : D.waiting(st, SK.today());                 // a brand new player drives first
  const css = document.createElement('style'); css.textContent = `.lg>div{width:min(780px,calc(100% - 20px));background:#17181a}.lg h2{margin:0;font:italic 900 24px/1 Inter,system-ui,sans-serif}.lg .g{display:grid;grid-template-columns:repeat(3,1fr) 1.7fr;grid-template-rows:1fr 1fr;gap:7px;margin:10px 0;height:min(212px,52vh)}
.lg .d{position:relative;border-radius:9px;background:#2a2c30;overflow:hidden;padding:7px 9px;display:flex;flex-direction:column;justify-content:space-between;border:2px solid #0000;box-sizing:border-box;min-height:0}.lg .d small{font:700 11px Inter,system-ui,sans-serif;opacity:.85}.lg .d b{font:900 17px/1.1 Inter,system-ui,sans-serif}.lg .d b i{font:700 10px Inter,system-ui,sans-serif}
.lg .now{border-color:#fff;background-color:#d6201f}.lg .got{opacity:.5}.lg .got:after{content:"";position:absolute;right:9px;top:8px;width:7px;height:13px;border:solid #7fe3a0;border-width:0 3px 3px 0;transform:rotate(42deg)}.lg .big{grid-column:4;grid-row:1/3}.lg .big b{font-size:22px;font-style:italic;text-shadow:0 2px 8px #000}.lg .pic>*{position:relative}.lg .pic>div{position:absolute;-webkit-mask-image:linear-gradient(#0000,#000 14%,#000 62%,#0000);mask-image:linear-gradient(#0000,#000 14%,#000 62%,#0000)}.lg .pic b{font-size:14px}.lg .big b{font-size:22px!important}.lg .pic small,.lg .pic b{text-shadow:0 1px 5px #000,0 0 2px #000}.lg .go{min-height:44px;padding:0 26px;border:0;border-radius:9px;font:900 15px Inter,system-ui,sans-serif;background:#fff;color:#121314}`; document.head.appendChild(css); pg.el.classList.add('lg');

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
  const quiet = () => garage && lscr === 'home' && !(window.COVER && COVER.on) && !document.getElementById('ld') && !document.hidden && !(window.GARAGE && GARAGE.playing) && !(window.callout && callout.state.active) && ![...stage.querySelectorAll('.mpage,#entry,#pm,#arintro,#rep,#ctl,#coSet,#coBook,#grPick')].some((e) => e.style.display && e.style.display !== 'none');
  let asked = '', calm = 0; setInterval(() => { if (!garage && pg.el.style.display === 'flex') pg.shut(); calm = quiet() && !(window.RIFTHUD && RIFTHUD.up) && !(window.FRIENDS && FRIENDS.up) ? calm + 1 : 0; const t = SK.today(); if (calm > 3 && asked !== t && wait()) { asked = t; open(); } }, 400);

  // Settings, More: the repair. The same button shows up on the loading screen when loading takes long.
  { const m = document.getElementById('m'), b = document.createElement('button'); let sure = 0; b.textContent = 'Fix game'; b.onclick = () => { if (b.disabled) return; if (Date.now() - sure > 4000) { sure = Date.now(); b.textContent = 'Tap again: gets the game files afresh'; setTimeout(() => { if (!b.disabled) b.textContent = 'Fix game'; }, 4000); return; } b.disabled = true; ASSETS.fix((p) => { b.textContent = `Fixing ${Math.round(p * 100)}%`; }); }; m.appendChild(b); }
  window.LOGIN = { open, take, wait, st, quiet };
})();
