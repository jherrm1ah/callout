// The Vault (everything you own: cars, skins, parts, drivers) and the Market (everything for sale). Both show the real
// car in the room: a skin you tap goes on the car at once, to look at, and comes off again when you leave without it.
// Called by gDraw with its element helpers. Exposes window.VAULT.
(() => {
  if (!window.SKINS || !window.LOOKS || typeof gDraw !== 'function') return;
  const SK = window.SKINS, T = SK.D.TIERS, PIC = (window.PICS || {}).skins, OWNK = ['Paint', 'Finish', 'Livery', 'LiveryCol', 'hex'], A = 'pointer-events:auto;';
  const LOCK = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3.5 7h9v7h-9zM5.5 7V4.8a2.5 2.5 0 0 1 5 0V7" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  const CATS = [['Cars', 'CARS'], ['Skins', 'SKINS'], ['Wheels', 'WHEELS'], ['Body', 'BODY'], ['Upgrades', 'UPGRADES'], ['Drivers', 'DRIVERS']];
  let sel = '', msg = '', shop = 'skins', tier = 'all';
  const css = document.createElement('style'); css.textContent = `.vc{flex:1 1 0;min-height:0;max-height:46px;position:relative;border:0;border-left:4px solid #fff3;background:#121314c4;color:#fff;text-align:left;padding:0 10px;font:italic 800 12px Inter,system-ui,sans-serif;letter-spacing:.06em;border-radius:0 8px 8px 0}.vc.on{background:#fff;color:#121314;border-color:#d6201f}
.sk{position:relative;overflow:hidden;border-radius:9px;padding:0;border:2px solid #ffffff2a;background-color:#2b2d31;color:#fff;text-align:left;flex:0 0 132px;height:76px}.sk.on{border-color:#fff}.sk b{position:absolute;left:0;right:0;bottom:0;padding:12px 7px 4px;font-size:11.5px;font-weight:800;line-height:1.15;background:linear-gradient(#0000,#000c);white-space:nowrap}.sk i{position:absolute;left:0;top:0;bottom:0;width:3px}
.sk u{position:absolute;right:5px;top:5px;text-decoration:none;font:800 10px Inter,system-ui,sans-serif;background:#0d0e10d9;border-radius:5px;padding:3px 6px;display:flex;gap:4px;align-items:center}.sk.lk{filter:brightness(.82)}.sk.on{filter:none}.dot{position:absolute;right:7px;top:7px;width:8px;height:8px;border-radius:50%;background:#ff3b2f}
.vbuy{border:0;border-radius:8px;width:100%;min-height:42px;font:900 14px Inter,system-ui,sans-serif;letter-spacing:.02em;background:#fff;color:#121314}.vbuy.r{background:#d6201f;color:#fff}.vbuy:disabled{background:#3c3f45;color:#fff;opacity:1}`; document.head.appendChild(css);

  // ---- the paint a player mixed before there were skins stays theirs, on the card "My paint"
  const FAC = { veyronis: { Paint: 4, Finish: 1 }, auron: { Paint: 5, Finish: 0 } }, own1 = () => OWNK.some((k) => k !== 'hex' && cfg[k] != null && cfg[k] !== (FAC[curCar] || {})[k]);
  const mine = () => !!cfg.mine || own1();
  function factory() { if (own1()) { cfg.mine = {}; for (const k of OWNK) if (cfg[k] != null) cfg.mine[k] = cfg[k]; } for (const k of OWNK) delete cfg[k]; Object.assign(cfg, FAC[curCar] || {}); SK.wear(''); }
  function myPaint() { if (cfg.mine) { for (const k of OWNK) delete cfg[k]; Object.assign(cfg, cfg.mine); delete cfg.mine; } SK.wear(''); }
  const worn = () => SK.worn() || (own1() ? '-mine' : '-factory');
  const wear = (id) => { if (id === '-factory') factory(); else if (id === '-mine') myPaint(); else SK.wear(id); clunk(); };
  const clunk = () => { try { if (window.GEAR && GEAR.clunk) GEAR.clunk(); } catch (e) {} };
  /** Which card is open: the one tapped last, or what the car wears. */
  const open = () => sel || worn();
  function tap(id) { sel = id; msg = ''; if (window.GARAGE && GARAGE.face) GARAGE.face(); SK.seen(id); if (id[0] === '-') SK.look(''); else SK.look(id === SK.worn() ? null : id); gDraw(); }
  /** After a jump from elsewhere: the open card comes into sight. */
  const reveal = () => queueMicrotask(() => { const c = GU.querySelector('.sk.on'); let p = c && c.parentElement; while (p && p !== GU.parentElement && p.scrollHeight <= p.clientHeight + 2 && p.scrollWidth <= p.clientWidth + 2) p = p.parentElement; if (!p || p === GU.parentElement) return; const a = c.getBoundingClientRect(), dy = c.offsetTop - p.clientHeight / 2 + c.offsetHeight / 2, dx = c.offsetLeft - p.clientWidth / 2 + c.offsetWidth / 2; if (a.width) { p.scrollTop = Math.max(0, dy); p.scrollLeft = Math.max(0, dx); } });
  function leave() { sel = ''; msg = ''; if (SK.trying != null) SK.look(null); }

  function buy(id) {
    const lack = SK.buy(id); if (lack < 0) return; if (lack) { msg = `You need ${lack.toLocaleString()} more. A race win pays up to 990.`; return gDraw(); }
    sel = id; SK.wear(id); clunk(); msg = `Yours, and on your ${CN[curCar]}. Your other cars can wear it too.`; gDraw();
  }

  const at = (id) => { const i = SK.LIST.findIndex((s) => s.id === id), rows = Math.ceil(SK.LIST.length / 6); return `url(${PIC}) ${(i % 6) * 20}% ${Math.floor(i / 6) / (rows - 1) * 100}% / 600% ${rows * 100}%`; };
  /** The picture of a skin, never stretched: as wide as the box it is laid in, `top` down from its upper edge. */
  const pic = (id, top) => `<div style="position:absolute;left:0;right:0;top:${top || 0};aspect-ratio:48/25;background:${at(id)}"></div>`;
  function card(E, id, on, box, style) {
    const s = SK.of(id), has = !s || SK.own(id), b = E('button', A + (style || ''), null, box); b.className = 'sk' + (on ? ' on' : '') + (has ? '' : ' lk'); b.dataset.sk = id;
    if (s) { b.innerHTML = pic(id); E('i', `background:${T[s.tier][1]}`, null, b); } else b.style.background = `linear-gradient(135deg,${id === '-mine' ? hex(cfg.mine || cfg) : CARS.find((c) => c.id === curCar).col},#1a1b1e)`;
    E('b', '', s ? s.name : id === '-mine' ? 'My paint' : 'Factory paint', b); b.onclick = () => tap(id);
    const w = lscr === 'garage' && id === worn(); if (w) E('u', 'background:#fff;color:#121314', 'On car', b); else if (s && lscr === 'market') { const u = E('u', '', null, b); if (has) u.textContent = 'Owned'; else { const p = SK.price(id); u.textContent = s.price ? p.toLocaleString() : 'Login'; if (s.price && p < s.price) u.style.background = '#d6201f'; } } else if (!has) E('u', '', null, b).innerHTML = LOCK;
    if (has && SK.st.fresh.includes(id)) E('span', w ? 'top:auto;bottom:8px' : '', null, b).className = 'dot'; return b;
  }
  const hex = (c) => { const p = c.Paint === LOOKS.CUSTOM ? (c.hex != null ? c.hex : 0x38f2c8) : (OPT.Paint[c.Paint] || [0, 0x8d9096])[1]; return '#' + p.toString(16).padStart(6, '0'); };
  const tag = (E, s, box) => E('div', `font:800 10px Inter,system-ui,sans-serif;letter-spacing:.14em;color:${T[s.tier][1]}`, T[s.tier][0].toUpperCase(), box);

  function cats(GU, E, on) {
    const C = E('div', A + 'position:absolute;left:var(--l);top:calc(58px + var(--t));bottom:calc(56px + var(--b));width:108px;display:flex;flex-direction:column;gap:5px', null, GU);
    for (const [k, n] of CATS) { const b = E('button', '', n, C); b.className = 'vc' + (k === on ? ' on' : ''); b.dataset.vc = k; if (k === 'Skins' && SK.st.fresh.length) E('span', '', null, b).className = 'dot'; b.onclick = () => { leave(); note = ''; if (k === 'Drivers') return go2('drivers'); gtab = k; if (lscr !== 'garage') go2('garage'); else gDraw(); }; }
  }
  const LEFT = 'calc(122px + var(--l))';
  const strip = (GU, E) => E('div', A + `touch-action:pan-x;position:absolute;left:${LEFT};right:calc(12px + var(--r));bottom:calc(54px + var(--b));display:flex;gap:8px;overflow-x:auto`, null, GU);
  const side = (GU, E, low, w = 236) => E('div', A + `touch-action:pan-y;position:absolute;top:calc(56px + var(--t));${low ? `bottom:calc(${low}px + var(--b))` : 'max-height:calc(100% - 130px)'};right:calc(12px + var(--r));width:${w}px;box-sizing:border-box;overflow:auto;background:#121314d6;border:1px solid #fff2;border-radius:10px;padding:10px`, null, GU);

  // ---- the Vault
  function vault(GU, E, BT) {
    cats(GU, E, gtab); const AB = '#fff;color:#121314';
    if (gtab === 'Cars') {
      const R0 = side(GU, E, 142), cc = CARS.find((c) => c.id === curCar), cl = (x) => Math.max(0, Math.min(1, x)); E('div', 'font-size:22px;font-weight:900;font-style:italic;line-height:1.05', CN[curCar].toUpperCase(), R0); E('div', 'font-size:10px;opacity:.8;letter-spacing:1px;margin-bottom:5px', cc.cls.toUpperCase(), R0);
      for (const [n, f, t] of [['Acceleration', (7 - SV.z) / 4, SV.z + ' s'], ['Top speed', (SV.top - 200) / 200, SV.top + ' km/h'], ['Braking', (60 - SV.bd) / 30, SV.bd + ' m'], ['Power', SV.hp / 900, Math.round(SV.hp) + ' hp']]) { const r = E('div', 'margin:4px 0', null, R0), t0 = E('div', 'display:flex;justify-content:space-between;font-size:11px', null, r); E('span', '', n, t0); E('span', '', t, t0); const b = E('div', 'height:4px;background:#fff3;border-radius:2px;margin-top:2px', null, r); E('div', 'height:4px;border-radius:2px;background:#fff;width:' + Math.round(cl(f) * 100) + '%', null, b); }
      const M = E('div', 'display:flex;gap:6px;margin-top:8px;flex-wrap:wrap', null, R0); E('button', BT('padding:6px 9px'), engineOn ? 'Stop engine' : 'Start engine', M).onclick = () => { audio(); engineOn = !engineOn; gDraw(); }; const rv = E('button', BT('padding:6px 9px'), 'Rev', M); rv.onpointerdown = () => revHeld = true; rv.onpointerup = rv.onpointerleave = rv.onpointercancel = () => revHeld = false; const vi = E('button', BT('padding:6px 9px'), VIEWS[view2], M); vi.setAttribute('aria-label', 'View'); vi.onclick = () => { vw.click(); vi.textContent = VIEWS[view2]; };
      const C = strip(GU, E); for (const c of CARS) { const on = c.id === curCar, b = E('button', 'flex:0 0 132px;height:76px;position:relative;border-radius:9px;overflow:hidden;text-align:left;padding:7px 9px;color:#fff;border:2px solid ' + (on ? '#fff' : '#ffffff2a') + ';background:' + (c.img ? 'linear-gradient(#0006,#000b),url(' + c.img + ') center/cover' : 'linear-gradient(135deg,' + c.col + '66,#121314)'), null, C); E('div', 'font-size:13px;font-weight:800;text-shadow:0 1px 4px #000', c.name, b); E('div', 'font-size:9px;letter-spacing:1px;opacity:.85', c.cls.toUpperCase(), b); E('div', 'position:absolute;right:8px;bottom:6px;font-size:11px;font-weight:800', topOf(c.id) + ' km/h', b); b.onclick = () => { note = ''; swapCar(c.id); }; }
      return;
    }
    if (gtab === 'Skins') {
      const id = open(), s = SK.of(id), has = !s || SK.own(id), R0 = side(GU, E, 0, 220); if (s) tag(E, s, R0); E('div', 'font-size:20px;font-weight:900;font-style:italic;line-height:1.1', s ? s.name : id === '-mine' ? 'My paint' : 'Factory paint', R0);
      E('div', 'font-size:12px;opacity:.85;line-height:1.35;margin:4px 0 10px', msg || (s ? s.line : id === '-mine' ? 'The colours you mixed yourself for this car.' : 'The way it left the factory.'), R0);
      const b = E('button', A, '', R0); b.className = 'vbuy'; if (id === worn()) { b.textContent = 'ON YOUR CAR'; b.disabled = true; } else if (has) { b.textContent = 'PUT IT ON'; b.onclick = () => { wear(id); gDraw(); }; } else if (s.price) { b.className = 'vbuy r'; b.textContent = `IN THE MARKET  ${SK.price(id).toLocaleString()}`; b.onclick = () => VAULT.open(id); } else { b.className = 'vbuy r'; b.textContent = 'DAILY REWARDS'; b.onclick = () => window.LOGIN && LOGIN.open(); }
      const C = strip(GU, E), list = ['-factory', ...(mine() ? ['-mine'] : []), ...SK.st.own.slice().reverse(), ...SK.LIST.filter((q) => !SK.own(q.id)).map((q) => q.id)]; for (const q of list) card(E, q, q === id, C);
      return;
    }
    const R0 = side(GU, E, 56), lab = (x) => E('div', 'font-size:11px;font-weight:700;opacity:.85;margin:8px 0 5px', LOOKS.LABEL[x] || x, R0), on = (k) => LOOKS.on(k);
    const sw = (k) => { lab(k); const r = E('div', 'display:flex;gap:7px;flex-wrap:wrap', null, R0); OPT[k].forEach((o, i) => { const b = E('button', 'width:30px;height:30px;border-radius:50%;padding:0;border:3px solid ' + (on(k) === i ? '#fff' : '#fff3') + ';background:#' + o[1].toString(16).padStart(6, '0'), null, r); b.title = o[0]; b.setAttribute('aria-label', o[0]); b.onclick = () => pick(k, i); }); };
    const chip = (k) => { lab(k); const r = E('div', 'display:flex;gap:6px;flex-wrap:wrap', null, R0); OPT[k].forEach((o, i) => E('button', BT('padding:6px 9px;' + (on(k) === i ? 'background:' + AB + ';border-color:#fff' : '')), o[0], r).onclick = () => pick(k, i)); };
    E('div', 'font-size:18px;font-weight:900;font-style:italic', gtab, R0);
    if (gtab === 'Wheels') { chip('Wheels'); sw('Rims'); sw('Calipers'); }
    if (gtab === 'Body') { chip('Aero'); chip('Tint'); sw('Glow'); LOOKS.panel('Body', E, R0, BT, lab); }
    if (gtab === 'Upgrades') {
      for (const k in UP) { const Lv = UP[k], r = E('div', 'display:flex;align-items:center;gap:8px;margin:8px 0', null, R0), n = E('div', 'flex:1', null, r); E('div', 'font-size:12.5px;font-weight:700', k === 'skill' && window.skillUp ? 'Skill: ' + skillUp.name() : k[0].toUpperCase() + k.slice(1), n); const d = E('div', 'display:flex;gap:3px;margin-top:4px', null, n); for (let i = 0; i < 3; i++) E('div', `width:22px;height:4px;border-radius:2px;background:${i < Lv ? '#fff' : '#fff3'}`, null, d); const c = [1500, 3000, 5000][Lv]; E('button', BT('padding:7px 10px;font-weight:800;min-width:64px;' + (Lv < 3 && credits >= c ? 'background:' + AB : '')), Lv >= 3 ? 'MAX' : c.toLocaleString(), r).onclick = () => window.buyPart(k); }
      if (note) E('div', 'font-size:11.5px;line-height:1.4;margin-top:6px', note, R0);
    }
  }

  // ---- the Market
  function market(GU, E, BT) {
    const W = 'min(430px,54%)', H = E('div', 'position:absolute;left:calc(18px + var(--l));top:calc(56px + var(--t));text-shadow:0 2px 8px #000', null, GU), d = SK.deal(), ds = SK.of(d.id); E('div', 'font-size:26px;font-weight:900;font-style:italic;line-height:1', 'MARKET', H);
    const P = E('div', A + `touch-action:pan-y;position:absolute;right:calc(12px + var(--r));top:calc(96px + var(--t));bottom:calc(56px + var(--b));width:${W};box-sizing:border-box;overflow-y:auto;background:#121314e0;border:1px solid #fff2;border-radius:10px;padding:8px`, null, GU);
    const tabs = E('div', A + `position:absolute;right:calc(12px + var(--r));top:calc(56px + var(--t));width:${W};display:flex;gap:6px`, null, GU);
    for (const [k, n] of [['skins', 'Skins'], ['drivers', 'Drivers'], ['helmets', 'Helmets']]) E('button', BT('flex:1;min-height:34px;font-weight:800;font-size:13px;' + (shop === k ? 'background:#fff;color:#121314;border-color:#fff' : '')), n, tabs).onclick = () => { shop = k; leave(); GU.at = ''; gDraw(); };
    if (shop !== 'skins') {
      const g = E('div', 'display:grid;grid-template-columns:repeat(2,1fr);gap:8px', null, P), Dv = window.DRIVERS; if (!Dv) return; const go = (k, v) => () => { go2('drivers'); LOCKER.show(k, v); };
      if (shop === 'drivers') for (const c of Dv.CAST) { const has = Dv.me.own.includes(c.id), f = LOCKER.FACES[c.id], b = E('button', `position:relative;overflow:hidden;height:96px;border-radius:9px;border:2px solid #ffffff2a;padding:8px;text-align:left;color:#fff;background:#2b2d31 ${f ? `url(${f}) right 20%/54% auto no-repeat` : ''}`, null, g); const t = E('div', 'position:absolute;left:8px;top:7px;width:50%', null, b); E('div', 'font-size:15px;font-weight:900;font-style:italic', c.name, t); E('div', 'font-size:11px;line-height:1.25;opacity:.9;margin-top:2px', c.perk, t); E('div', 'position:absolute;left:8px;bottom:7px;font-size:12px;font-weight:800;background:' + (has ? '#2c7a4b' : '#0d0e10d9') + ';border-radius:5px;padding:3px 7px', has ? 'Hired' : c.price.toLocaleString(), b); b.onclick = go('driver', c.id); }
      else Dv.HELM.forEach((h, i) => { const has = i <= Dv.me.lvl, b = E('button', 'position:relative;min-height:96px;border-radius:9px;border:2px solid #ffffff2a;padding:8px 8px 34px;text-align:left;color:#fff;background:#2b2d31', null, g); E('div', 'font-size:14px;font-weight:900;font-style:italic', h.n, b); E('div', 'font-size:11px;line-height:1.3;opacity:.9;margin-top:2px', h.d, b); E('div', 'position:absolute;left:8px;bottom:7px;font-size:12px;font-weight:800;background:' + (has ? '#2c7a4b' : '#0d0e10d9') + ';border-radius:5px;padding:3px 7px', has ? 'Owned' : h.price.toLocaleString(), b); b.onclick = go('helmet', i); });
      E('div', 'font-size:12px;opacity:.85;margin-top:4px;max-width:270px', shop === 'drivers' ? 'Every driver brings something of their own to the race.' : 'A better helmet shows you more while you drive.', H); return;
    }
    const F = E('div', 'display:flex;gap:5px;margin-bottom:8px', null, P); for (const [k, n] of [['all', 'All'], ...Object.entries(T).map(([k, v]) => [k, v[0]])]) E('button', BT('flex:1;padding:6px 2px;font-size:11.5px;font-weight:700;' + (tier === k ? 'background:#fff;color:#121314;border-color:#fff' : '')), n, F).onclick = () => { tier = k; GU.at = ''; gDraw(); };
    const g = E('div', 'display:grid;grid-template-columns:repeat(auto-fill,minmax(116px,1fr));gap:7px', null, P), list = SK.LIST.filter((s) => tier === 'all' || s.tier === tier).sort((a, b) => (b.id === d.id) - (a.id === d.id) || SK.own(a.id) - SK.own(b.id)), id = sel && SK.of(sel) ? sel : SK.trying && SK.of(SK.trying) ? SK.trying : d.id, s = SK.of(id);
    for (const q of list) card(E, q.id, q.id === id, g, 'width:100%;height:72px'); if (SK.trying == null && id !== SK.worn()) queueMicrotask(() => { if (lscr === 'market' && shop === 'skins' && garage) SK.look(id); });
    const has = SK.own(id), p = SK.price(id), B = E('div', A + 'position:absolute;left:calc(18px + var(--l));bottom:calc(58px + var(--b));width:min(250px,36%);text-shadow:0 1px 6px #000', null, GU); tag(E, s, B); E('div', 'font-size:24px;font-weight:900;font-style:italic;line-height:1.05', s.name.toUpperCase(), B); E('div', 'font-size:12px;line-height:1.35;margin:3px 0 8px', msg || s.line, B);
    const b = E('button', 'text-shadow:none', '', B); b.className = 'vbuy'; if (!has && s.price) { b.className = 'vbuy r'; b.innerHTML = `BUY  ${p < s.price ? `<s style="opacity:.7;font-weight:600">${s.price.toLocaleString()}</s> ` : ''}${p.toLocaleString()} CR`; if (credits < p) b.style.background = '#5b5c63'; b.onclick = () => buy(id); } else if (!has) { b.textContent = 'DAILY REWARDS'; b.onclick = () => window.LOGIN && LOGIN.open(); } else if (SK.worn() === id) { b.textContent = 'ON YOUR CAR'; b.disabled = true; } else { b.textContent = 'PUT IT ON'; b.onclick = () => { wear(id); msg = `On your ${CN[curCar]} now.`; gDraw(); }; }
    const h = 23 - new Date().getHours(), m = 59 - new Date().getMinutes(); E('div', 'font-size:12px;margin-top:4px', `Today: ${ds.name} 30% off, ${h ? h + ' h ' : ''}${m} min left`, H);
  }

  const u0 = ui; ui = function () { if (!(garage && (lscr === 'garage' || lscr === 'market'))) leave(); return u0.apply(this, arguments); };
  window.VAULT = { vault, market, cats, tap, buy, pic, wear, open(id) { shop = 'skins'; tier = 'all'; go2('market'); if (id) { tap(id); reveal(); } }, get sel() { return sel; } };
})();
