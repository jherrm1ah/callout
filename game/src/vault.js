// The Vault (everything you own, and what is on your car) and the Market (the one place where things are sold). Both are
// laid out the same way: the kinds on the left, the real car in the middle, what you can choose beside it. What you tap
// goes on the car at once, to look at, and comes off again when you leave without it.
// Called by gDraw with its element helpers. Exposes window.VAULT.
(() => {
  if (!window.SKINS || !window.LOOKS || typeof gDraw !== 'function') return;
  const SK = window.SKINS, T = SK.D.TIERS, PIC = (window.PICS || {}).skins, OWNK = ['Paint', 'Finish', 'Livery', 'LiveryCol', 'hex'], A = 'pointer-events:auto;';
  const LOCK = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3.5 7h9v7h-9zM5.5 7V4.8a2.5 2.5 0 0 1 5 0V7" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  const CATS = [['Cars', 'CARS'], ['Skins', 'SKINS'], ['Wheels', 'WHEELS'], ['Body', 'BODY'], ['Weapons', 'WEAPONS'], ['Skills', 'SKILLS'], ['Drivers', 'DRIVERS']], SHOP = [['Offers', 'OFFERS'], ['Mythic', 'MYTHIC'], ['Skins', 'SKINS'], ['Weapons', 'WEAPONS'], ['Skills', 'SKILLS'], ['Upgrades', 'UPGRADES'], ['Drivers', 'DRIVERS']], MY = window.MYTHICDATA;
  let sel = '', msg = '', shop = 'Offers', tier = 'all', geared = false; const AR = window.ARMS, GUNS = AR.D.WEAPONS;
  const css = document.createElement('style'); css.textContent = `.vc{flex:1 1 0;min-height:0;max-height:46px;position:relative;border:0;border-left:4px solid #fff3;background:#121314c4;color:#fff;text-align:left;padding:0 10px;font:italic 800 12px Inter,system-ui,sans-serif;letter-spacing:.06em;border-radius:0 8px 8px 0}.vc.on{background:#fff;color:#121314;border-color:#d6201f}
.sk{position:relative;overflow:hidden;border-radius:9px;padding:0;border:2px solid #ffffff2a;background-color:#2b2d31;color:#fff;text-align:left;flex:0 0 132px;height:76px}.sk.on{border-color:#fff}.sk b{position:absolute;left:0;right:0;bottom:0;padding:12px 7px 4px;font-size:11.5px;font-weight:800;line-height:1.15;background:linear-gradient(#0000,#000c);white-space:nowrap}.sk i{position:absolute;left:0;top:0;bottom:0;width:3px}
.sk u{position:absolute;right:5px;top:5px;text-decoration:none;font:800 10px Inter,system-ui,sans-serif;background:#0d0e10d9;border-radius:5px;padding:3px 6px;display:flex;gap:4px;align-items:center}.sk.lk{filter:brightness(.82)}.sk.on{filter:none}.dot{position:absolute;right:7px;top:7px;width:8px;height:8px;border-radius:50%;background:#ff3b2f}
.vbuy{border:0;border-radius:8px;width:100%;min-height:42px;font:900 14px Inter,system-ui,sans-serif;letter-spacing:.02em;background:#fff;color:#121314}.vbuy.r{background:#d6201f;color:#fff}.vbuy.r .gm path:first-child,.sea .ok .gm path:first-child,.sea .r1 .gm path:first-child{fill:#fff}.vbuy.r .gm path:last-child,.sea .ok .gm path:last-child,.sea .r1 .gm path:last-child{stroke:#8f0d0c}.mlv{flex:1;min-width:0;height:34px;border-radius:7px;border:2px solid #ffffff2a;background:#2b2d31;color:#fff;font:900 14px Inter,system-ui,sans-serif;padding:0;position:relative}.mlv.has{background:#d6201f;border-color:#d6201f}.mlv.on{border-color:#fff}.vbuy:disabled{background:#3c3f45;color:#fff;opacity:1}`; document.head.appendChild(css);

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
  function tap(id) { sel = id; msg = ''; if (window.GARAGE && GARAGE.face) GARAGE.face(); SK.seen(id); if (MY.of(id)) MYTHIC.look(id, MYTHIC.lv(id) ? MYTHIC.shown(id) : MY.MAX); else if (id[0] === '-') SK.look(''); else SK.look(id === SK.worn() ? null : id); gDraw(); }
  /** After a jump from elsewhere: the open card comes into sight. */
  const reveal = () => queueMicrotask(() => { const c = GU.querySelector('.sk.on'); let p = c && c.parentElement; while (p && p !== GU.parentElement && p.scrollHeight <= p.clientHeight + 2 && p.scrollWidth <= p.clientWidth + 2) p = p.parentElement; if (!p || p === GU.parentElement) return; const a = c.getBoundingClientRect(), dy = c.offsetTop - p.clientHeight / 2 + c.offsetHeight / 2, dx = c.offsetLeft - p.clientWidth / 2 + c.offsetWidth / 2; if (a.width) { p.scrollTop = Math.max(0, dy); p.scrollLeft = Math.max(0, dx); } });
  function leave() { sel = ''; msg = ''; if (window.MYTHIC) MYTHIC.unpeek(); if (SK.trying != null) SK.look(null); AR.hide(); if (geared) { geared = false; if (!window.arena || !arena.on) { try { GEARKIT.remove(car); GUN.remove(car); } catch (e) {} } } }

  function buy(id) {
    const lack = SK.buy(id); if (lack < 0) return; if (lack) { msg = `You need ${lack.toLocaleString()} more. A race win pays up to 990.`; return gDraw(); }
    sel = id; SK.wear(id); clunk(); msg = `Yours, and on your ${CN[curCar]}. Your other cars can wear it too.`; gDraw();
  }

  const at = (id) => { const i = SK.LIST.findIndex((s) => s.id === id), rows = Math.ceil(SK.LIST.length / 6); return `url(${PIC}) ${(i % 6) * 20}% ${Math.floor(i / 6) / (rows - 1) * 100}% / 600% ${rows * 100}%`; };
  /** The picture of a skin, never stretched: as wide as the box it is laid in, `top` down from its upper edge. */
  const pic = (id, top) => `<div style="position:absolute;left:0;right:0;top:${top || 0};aspect-ratio:48/25;background:${at(id)}"></div>`;
  function card(E, id, on, box, style) {
    const my = MY.of(id), s = SK.of(id), has = !s || SK.own(id), b = E('button', A + (style || ''), null, box); b.className = 'sk' + (on ? ' on' : '') + (has ? '' : ' lk'); b.dataset.sk = id;
    if (s) { b.innerHTML = my ? myPic(id, has ? MYTHIC.shown(id) : MY.MAX) : pic(id); E('i', `background:${my ? '#ffcf5a' : T[s.tier][1]}`, null, b); } else b.style.background = `linear-gradient(135deg,${id === '-mine' ? hex(cfg.mine || cfg) : CARS.find((c) => c.id === curCar).col},#1a1b1e)`;
    E('b', '', s ? s.name : id === '-mine' ? 'My paint' : 'Factory paint', b); b.onclick = () => tap(id);
    const w = lscr === 'garage' && id === worn(); if (my && has) { E('u', w ? 'background:#fff;color:#121314' : '', w ? 'On car' : `Level ${MYTHIC.lv(id)}`, b); return b; } if (my) { E('u', '', null, b).innerHTML = lscr === 'market' ? gem(MY.COST[0]) : LOCK; return b; } if (w) E('u', 'background:#fff;color:#121314', 'On car', b); else if (s && lscr === 'market') { const u = E('u', '', null, b); if (has) u.textContent = 'Owned'; else { const p = SK.price(id); u.textContent = s.price ? p.toLocaleString() : 'Login'; if (s.price && p < s.price) u.style.background = '#d6201f'; } } else if (!has) E('u', '', null, b).innerHTML = LOCK;
    if (has && SK.st.fresh.includes(id)) E('span', w ? 'top:auto;bottom:8px' : '', null, b).className = 'dot'; return b;
  }
  const hex = (c) => { const p = c.Paint === LOOKS.CUSTOM ? (c.hex != null ? c.hex : 0x38f2c8) : (OPT.Paint[c.Paint] || [0, 0x8d9096])[1]; return '#' + p.toString(16).padStart(6, '0'); };
  const tag = (E, s, box) => E('div', `font:800 10px Inter,system-ui,sans-serif;letter-spacing:.14em;color:${s.tier ? T[s.tier][1] : '#ffcf5a'}`, s.tier ? T[s.tier][0].toUpperCase() : 'MYTHIC', box);
  const myPic = (id, l) => `<div style="position:absolute;left:0;right:0;top:0;aspect-ratio:48/25;background:url(${PICS.mythic}) ${(l - 1) * 25}% ${MY.LIST.findIndex((m) => m.id === id) * 50}% / 500% 300%"></div>`;
  const gem = (n) => `<span style="display:inline-flex;align-items:center;gap:5px;vertical-align:middle">${WALLET.GEM}${n.toLocaleString()}</span>`;

  /** The kinds, down the left side. */
  function rail(GU, E, L, on, go) {
    const C = E('div', A + 'position:absolute;left:var(--l);top:calc(58px + var(--t));bottom:calc(56px + var(--b));width:108px;display:flex;flex-direction:column;gap:5px', null, GU);
    for (const [k, n] of L) { const b = E('button', '', n, C); b.className = 'vc' + (k === on ? ' on' : ''); b.dataset.vc = k; if (L === CATS && k === 'Skins' && SK.st.fresh.length) E('span', '', null, b).className = 'dot'; b.onclick = () => { leave(); note = ''; go(k); }; }
  }
  const cats = (GU, E, on) => rail(GU, E, CATS, on, (k) => { if (k === 'Drivers') return go2('drivers'); gtab = k; if (lscr !== 'garage') go2('garage'); else gDraw(); });
  const LEFT = 'calc(122px + var(--l))';
  const strip = (GU, E) => E('div', A + `touch-action:pan-x;position:absolute;left:${LEFT};right:calc(12px + var(--r));bottom:calc(54px + var(--b));display:flex;gap:8px;overflow-x:auto`, null, GU);
  const side = (GU, E, low, w = 236) => E('div', A + `touch-action:pan-y;position:absolute;top:calc(56px + var(--t));${low ? `bottom:calc(${low}px + var(--b))` : 'max-height:calc(100% - 130px)'};right:calc(12px + var(--r));width:${w}px;box-sizing:border-box;overflow:auto;background:#121314d6;border:1px solid #fff2;border-radius:10px;padding:10px`, null, GU);

  // ---- weapons and skills: the same card and the same words in the Vault and in the Market
  const ICON = { concept: 'M6 20v-6l2-2h8l2 2v6M8 12V7l2-2h4l2 2v5M10 8.500h4M3.500 14v4M20.500 14v4', veyronis: 'M12 3v12M10 6h4M12 20l-1.600-3h3.200zM5.500 6v7M4 8.500h3M5.500 17l-1.200-2.500h2.400zM18.500 6v7M17 8.500h3M18.500 17l-1.200-2.500h2.400z', auron: 'M12 3c1 4.500 5.500 6 5.500 11a5.500 5.500 0 0 1-11 0c0-2.200 1-3.400 2.200-4.500.2 1.600 1 2.300 1.700 2.300C11.200 9.500 10.300 6.500 12 3z', b8v: 'M13.500 3 6 13.500h5L10 21l8-11h-5z', b8k: 'M12 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM4 12c0-3 4-5 8-5s6.500 2 6.500 4.500M20 12c0 3-4 5-8 5s-6.500-2-6.500-4.500', fiend: 'M3 8h18M12 8l-2 4 3 2-2 3 2 4M7 8l-1 4 2 3M17 8l1 4-2 3', vanta: 'M9 4l6 8-6 8-6-8zM15 4l6 8-6 8', razor: 'M3 12h17M16 7.500l4.500 4.500-4.500 4.500M3 8.500h7M3 15.500h7', mantis: 'M3.500 19l6-6M6 13h3.500v3.500M10 21l6-6M12.500 15H16v3.500M12.500 10.500l7-7M16 3.500h3.500V7', brute: 'M12 20C6 15.500 3.500 12.500 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 3.500-2.500 6.500-8.500 11zM12 9.500v5M9.500 12h5', kestrel: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM12 7v5l3.500 2', b8z: 'M12 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM7.500 7.500a6.300 6.300 0 0 0 0 9M16.500 7.500a6.300 6.300 0 0 1 0 9M4.500 4.500a10.600 10.600 0 0 0 0 15M19.500 4.500a10.600 10.600 0 0 1 0 15' };
  const icon = (id, n = 34) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" aria-hidden="true"><path d="${ICON[id] || ICON.concept}" fill="none" stroke="#fff" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  const gunPic = (id) => { const i = GUNS.findIndex((w) => w.id === id); return `url(${PICS.arms}) ${(i % 4) / 3 * 100}% ${Math.floor(i / 4) * 100}% / 400% 200%`; }, sks = () => arena.SK, pays = 'A race win pays up to 990.';
  const NM = (id) => AR.isGun(id) ? AR.weapon(id).name : sks()[id].n.toLowerCase().replace(/(^|\s)\w/g, (c) => c.toUpperCase()), on2 = (id) => id === (AR.isGun(id) ? AR.gun() : AR.skill());
  const price = (u, has, p) => { if (has) u.textContent = 'Owned'; else { u.textContent = p.toLocaleString(); } };
  function card2(E, id, on, box, style) {
    const gun = AR.isGun(id), has = AR.own(id), b = E('button', A + (style || ''), null, box); b.className = 'sk' + (on ? ' on' : '') + (has ? '' : ' lk'); b.dataset.arm = id;
    if (gun) b.innerHTML = `<div style="position:absolute;left:0;right:0;top:-3px;aspect-ratio:48/25;background:${gunPic(id)}"></div>`; else { b.style.background = 'linear-gradient(150deg,#4a4d54,#1f2024)'; b.innerHTML = `<div style="position:absolute;left:9px;top:8px">${icon(id)}</div>`; E('i', `background:${sks()[id].col}`, null, b); }
    E('b', '', NM(id), b); b.onclick = () => { sel = id; msg = ''; if (gun) AR.show(id); gDraw(); };
    const u = E('u', '', null, b); if (on2(id)) { u.textContent = 'On car'; u.style.cssText = 'background:#fff;color:#121314'; } else if (lscr === 'market') price(u, has, AR.price(id)); else if (has) u.remove(); else u.innerHTML = LOCK; return b;
  }
  /** What it is, what it does, and the button: buy, put on, or where to get it. */
  function detail(E, BT, id, R0) {
    const gun = AR.isGun(id), has = AR.own(id), w = gun && AR.weapon(id), l = Math.max(0, Math.min(3, UP.skill | 0)), home = !gun && CN[id];
    const top = E('div', 'display:flex;align-items:baseline;gap:2px 8px;flex-wrap:wrap', null, R0); E('div', 'font-size:19px;font-weight:900;font-style:italic;line-height:1.1', NM(id), top); E('div', 'font:800 10px Inter,system-ui,sans-serif;letter-spacing:.12em;opacity:.8', gun ? w.what.toUpperCase() : 'SPECIAL SKILL', top); E('div', 'font-size:12px;opacity:.9;line-height:1.3;margin:3px 0 5px', msg || (gun ? w.line : sks()[id].d), R0);
    const B = gun && E('div', 'display:flex;gap:10px', null, R0); if (gun) for (const [n, f] of Object.entries(AR.D.bars(w))) { const r = E('div', 'flex:1;font-size:10.5px;line-height:1.3;white-space:nowrap', n, B), b = E('div', 'height:4px;background:#fff3;border-radius:2px;margin-top:2px', null, r); E('div', `height:4px;border-radius:2px;background:#fff;width:${Math.round(f * 100)}%`, null, b); }
    else E('div', 'font-size:11.5px;line-height:1.3;opacity:.8', `On this car: ${arena.SKUP[id](l)}. ${home ? `Comes with the ${home}.` : ''}`, R0);
    const row = E('div', 'display:flex;gap:6px;margin-top:8px', null, R0), b = E('button', A, '', row); b.className = 'vbuy';
    if (on2(id)) { b.textContent = 'ON YOUR CAR'; b.disabled = true; } else if (has) { b.textContent = 'PUT IT ON'; b.onclick = () => { AR.use(id); if (gun) GUN.own('clamp', .5); else clunk(); msg = ''; gDraw(); }; }
    else if (lscr !== 'market') { b.className = 'vbuy r'; b.textContent = `IN THE MARKET  ${AR.price(id).toLocaleString()}`; b.onclick = () => VAULT.open(id, gun ? 'Weapons' : 'Skills'); }
    else { const p = AR.price(id); b.className = 'vbuy r'; b.textContent = `BUY  ${p.toLocaleString()} COINS`; if (credits < p) b.style.background = '#5b5c63'; b.onclick = () => { try { audio(); } catch (e) {} const lack = AR.buy(id); if (lack < 0) return; if (lack) msg = `You need ${lack.toLocaleString()} more. ${pays}`; else { msg = `Yours, and on your ${CN[curCar]}. Any of your cars can use it.`; if (gun) GUN.own('clamp', .5); else clunk(); } gDraw(); }; }
    if (gun) { const t = E('button', A + BT('min-width:92px;font-weight:800'), 'Test fire', row); t.dataset.test = 1; t.onclick = () => AR.test(); }
  }
  /** Which one is open: the one tapped, else what the car has, or in the Market the first one you do not own. */
  const pickOf = (gun) => sel && AR.isGun(sel) === gun && (gun || AR.D.isSkill(sel)) ? sel : lscr === 'market' && known(gun).find((q) => !AR.own(q)) || (gun ? AR.gun() : AR.skill());
  const known = (gun) => { const L = (gun ? GUNS.map((w) => w.id) : Object.keys(AR.SKILLS)).sort((a, b) => AR.price(a) - AR.price(b)); return lscr === 'market' ? L.slice().sort((a, b) => AR.own(a) - AR.own(b)) : L.slice().sort((a, b) => AR.own(b) - AR.own(a)); };

  // ---- the Vault
  function vault(GU, E, BT) {
    cats(GU, E, gtab); const AB = '#fff;color:#121314';
    if (gtab === 'Cars') {
      const R0 = side(GU, E, 142), cc = CARS.find((c) => c.id === curCar), cl = (x) => Math.max(0, Math.min(1, x)), tp = E('div', 'display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:4px', null, R0), nm = E('div', '', null, tp); E('div', 'font-size:20px;font-weight:900;font-style:italic;line-height:1.05', CN[curCar].toUpperCase(), nm); E('div', 'font-size:10px;opacity:.8;letter-spacing:1px', cc.cls.toUpperCase(), nm); E('button', BT('padding:7px 10px;background:#fff;color:#121314;font-weight:800'), 'Upgrade', tp).onclick = () => VAULT.open('', 'Upgrades');
      for (const [n, f, t] of [['Acceleration', (7 - SV.z) / 4, SV.z + ' s'], ['Top speed', (SV.top - 200) / 200, SV.top + ' km/h'], ['Braking', (60 - SV.bd) / 30, SV.bd + ' m'], ['Power', SV.hp / 900, Math.round(SV.hp) + ' hp']]) { const r = E('div', 'margin:4px 0', null, R0), t0 = E('div', 'display:flex;justify-content:space-between;font-size:11px', null, r); E('span', '', n, t0); E('span', '', t, t0); const b = E('div', 'height:4px;background:#fff3;border-radius:2px;margin-top:2px', null, r); E('div', 'height:4px;border-radius:2px;background:#fff;width:' + Math.round(cl(f) * 100) + '%', null, b); }
      const M = E('div', 'display:flex;gap:6px;margin-top:8px;flex-wrap:wrap', null, R0); E('button', BT('padding:6px 9px'), engineOn ? 'Stop engine' : 'Start engine', M).onclick = () => { audio(); engineOn = !engineOn; gDraw(); }; const rv = E('button', BT('padding:6px 9px'), 'Rev', M); rv.onpointerdown = () => revHeld = true; rv.onpointerup = rv.onpointerleave = rv.onpointercancel = () => revHeld = false; const vi = E('button', BT('padding:6px 9px'), VIEWS[view2], M); vi.setAttribute('aria-label', 'View'); vi.onclick = () => { vw.click(); vi.textContent = VIEWS[view2]; };
      const C = strip(GU, E); for (const c of CARS) { const on = c.id === curCar, b = E('button', 'flex:0 0 132px;height:76px;position:relative;border-radius:9px;overflow:hidden;text-align:left;padding:7px 9px;color:#fff;border:2px solid ' + (on ? '#fff' : '#ffffff2a') + ';background:' + (c.img ? 'linear-gradient(#0006,#000b),url(' + c.img + ') center/cover' : 'linear-gradient(135deg,' + c.col + '66,#121314)'), null, C); E('div', 'font-size:13px;font-weight:800;text-shadow:0 1px 4px #000', c.name, b); E('div', 'font-size:9px;letter-spacing:1px;opacity:.85', c.cls.toUpperCase(), b); E('div', 'position:absolute;right:8px;bottom:6px;font-size:11px;font-weight:800', topOf(c.id) + ' km/h', b); b.onclick = () => { note = ''; swapCar(c.id); }; }
      return;
    }
    if (gtab === 'Skins') {
      const id = open(), s = SK.of(id), has = !s || SK.own(id), R0 = side(GU, E, 0, 220); if (s) tag(E, s, R0); E('div', 'font-size:20px;font-weight:900;font-style:italic;line-height:1.1', s ? s.name : id === '-mine' ? 'My paint' : 'Factory paint', R0);
      E('div', 'font-size:12px;opacity:.85;line-height:1.35;margin:4px 0 10px', msg || (s ? s.line : id === '-mine' ? 'The colours you mixed yourself for this car.' : 'The way it left the factory.'), R0);
      if (MY.of(id) && has) { // which of its opened levels the car shows
        const l = MYTHIC.lv(id), at = MYTHIC.level(id), r = E('div', 'display:flex;gap:5px;margin-bottom:8px', null, R0); MY.STEPS.forEach((t, i) => { const q = E('button', A, String(i + 1), r); q.className = 'mlv' + (i < l ? ' has' : '') + (i + 1 === at ? ' on' : ''); q.setAttribute('aria-label', `Level ${i + 1}: ${t}`); q.dataset.mlv = i + 1; q.onclick = () => { if (i < l && id === worn()) MYTHIC.wear(id, i + 1); else MYTHIC.look(id, i + 1); msg = MY.of(id).what[i]; gDraw(); }; });
        const w = E('div', 'display:flex;gap:6px', null, R0), b = E('button', A, '', w); b.className = 'vbuy'; if (at <= l) { if (id === worn()) { b.textContent = 'ON CAR'; b.disabled = true; } else { b.textContent = 'PUT IT ON'; b.onclick = () => { MYTHIC.wear(id, at); clunk(); gDraw(); }; } } if (l < MY.MAX) { const n = at > l ? b : E('button', A, '', w); n.className = 'vbuy r'; n.textContent = at > l ? `OPEN LEVEL ${l + 1}` : `LEVEL ${l + 1}`; n.onclick = () => VAULT.open(id, 'Mythic'); } listOf(); return;
      }
      const b = E('button', A, '', R0); b.className = 'vbuy'; if (id === worn()) { b.textContent = 'ON YOUR CAR'; b.disabled = true; } else if (has) { b.textContent = 'PUT IT ON'; b.onclick = () => { wear(id); gDraw(); }; } else if (MY.of(id)) { b.className = 'vbuy r'; b.textContent = 'IN THE MARKET'; b.onclick = () => VAULT.open(id, 'Mythic'); } else if (s.price) { b.className = 'vbuy r'; b.textContent = `IN THE MARKET  ${SK.price(id).toLocaleString()}`; b.onclick = () => VAULT.open(id); } else { b.className = 'vbuy r'; b.textContent = 'DAILY REWARDS'; b.onclick = () => window.LOGIN && LOGIN.open(); }
      function listOf() { const C = strip(GU, E), M = MY.LIST.map((m) => m.id), list = ['-factory', ...(mine() ? ['-mine'] : []), ...M.filter(SK.own), ...SK.st.own.slice().reverse(), ...M.filter((q) => !SK.own(q)), ...SK.LIST.filter((q) => !SK.own(q.id)).map((q) => q.id)]; for (const q of list) card(E, q, q === id, C); }
      listOf(); return;
    }
    if (gtab === 'Weapons' || gtab === 'Skills') {
      const gun = gtab === 'Weapons', id = pickOf(gun); detail(E, BT, id, side(GU, E, 0, 236)); const C = strip(GU, E); for (const q of known(gun)) card2(E, q, q === id, C); if (gun) AR.show(id); return;
    }
    const R0 = side(GU, E, 56), lab = (x) => E('div', 'font-size:11px;font-weight:700;opacity:.85;margin:8px 0 5px', LOOKS.LABEL[x] || x, R0), on = (k) => LOOKS.on(k);
    const sw = (k) => { lab(k); const r = E('div', 'display:flex;gap:7px;flex-wrap:wrap', null, R0); OPT[k].forEach((o, i) => { const b = E('button', 'width:30px;height:30px;border-radius:50%;padding:0;border:3px solid ' + (on(k) === i ? '#fff' : '#fff3') + ';background:#' + o[1].toString(16).padStart(6, '0'), null, r); b.title = o[0]; b.setAttribute('aria-label', o[0]); b.onclick = () => pick(k, i); }); };
    const chip = (k) => { lab(k); const r = E('div', 'display:flex;gap:6px;flex-wrap:wrap', null, R0); OPT[k].forEach((o, i) => E('button', BT('padding:6px 9px;' + (on(k) === i ? 'background:' + AB + ';border-color:#fff' : '')), o[0], r).onclick = () => pick(k, i)); };
    E('div', 'font-size:18px;font-weight:900;font-style:italic', gtab, R0);
    if (gtab === 'Wheels') { chip('Wheels'); sw('Rims'); sw('Calipers'); }
    if (gtab === 'Body') { chip('Aero'); chip('Tint'); sw('Glow'); LOOKS.panel('Body', E, R0, BT, lab); }
  }

  // ---- the Market
  function market(GU, E, BT) {
    const goto = (k) => { shop = k; GU.at = ''; if (lscr !== 'market') go2('market'); else gDraw(); }; rail(GU, E, SHOP, shop, goto);
    const W = 'min(400px,48%)', d = SK.deal(), ds = SK.of(d.id), P0 = E('div', A + `position:absolute;right:calc(12px + var(--r));top:calc(56px + var(--t));bottom:calc(56px + var(--b));width:${W};box-sizing:border-box;display:flex;flex-direction:column;background:#121314e0;border:1px solid #fff2;border-radius:10px;overflow:hidden`, null, GU);
    const HD = E('div', 'padding:8px 8px 0', null, P0), P = E('div', 'touch-action:pan-y;flex:1 1 0;min-height:0;overflow-y:auto;padding:8px', null, P0), grid = (w) => E('div', `display:grid;grid-template-columns:repeat(auto-fill,minmax(${w}px,1fr));gap:7px`, null, P), foot = () => E('div', 'padding:8px 10px;border-top:1px solid #fff2;background:#1a1b1e', null, P0);
    const say = (t) => E('div', `position:absolute;left:${LEFT};top:calc(60px + var(--t));max-width:calc(52% - 150px);font-size:12px;line-height:1.35;text-shadow:0 1px 6px #000`, t, GU);
    P.dataset.keep = shop;
    if (shop === 'Offers') return window.OFFERS && OFFERS.shelf({ E, P, foot, say, gem, A, sel, msg, set: (id, m) => { sel = id; msg = m || ''; gDraw(); } });
    if (shop === 'Mythic') { // three skins across the top, the five levels under them: tap one to see it on the car
      const id = MY.of(sel) ? sel : MY.of(SK.worn()) ? SK.worn() : MY.LIST[0].id, m = MY.of(id), l = MYTHIC.lv(id), at = SK.trying === id || SK.trying == null && SK.worn() === id ? MYTHIC.level(id) : Math.min(MY.MAX, l || MY.MAX), top = E('div', 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px', null, HD);
      for (const q of MY.LIST) card(E, q.id, q.id === id, top, 'width:100%;height:66px;flex:none'); if (SK.shown() !== id) queueMicrotask(() => { if (lscr === 'market' && shop === 'Mythic' && garage) MYTHIC.look(id, at); });
      const r = E('div', 'display:grid;grid-template-columns:repeat(5,1fr);gap:6px', null, P);
      MY.STEPS.forEach((t, i) => { const has = i < l, q = E('button', A, null, r); q.className = 'mlv' + (has ? ' has' : '') + (i + 1 === at ? ' on' : ''); q.style.height = '46px'; q.dataset.lvl = i + 1; q.setAttribute('aria-label', `Level ${i + 1}: ${t}`); E('div', 'font-size:16px;line-height:1.1', String(i + 1), q); E('div', 'font-size:10.5px;font-weight:800;margin-top:2px', null, q).innerHTML = has ? 'Open' : gem(MY.COST[i]); q.onclick = () => { msg = ''; sel = id; MYTHIC.look(id, i + 1); if (window.GARAGE) GARAGE.face(i > 1 ? 2.45 : .82); if (i > 3) setTimeout(MYTHIC.enter, 60); gDraw(); }; });
      const B = foot(), cost = MY.next(l), h = E('div', 'display:flex;align-items:baseline;gap:8px;flex-wrap:wrap', null, B); E('div', 'font-size:18px;font-weight:900;font-style:italic;line-height:1.1', m.name, h); E('div', 'font:800 10px Inter,system-ui,sans-serif;letter-spacing:.12em;color:#ffcf5a', `LEVEL ${at}: ${MY.STEPS[at - 1].toUpperCase()}`, h); E('div', 'font-size:12px;line-height:1.3;margin:2px 0 7px;opacity:.9', msg || m.what[at - 1], B); const row = E('div', 'display:flex;gap:6px', null, B);
      const open1 = (core) => { try { audio(); } catch (e) {} const lack = MYTHIC.buy(id, core); if (lack < 0) return; if (lack) msg = `You need ${lack.toLocaleString()} more gems. You get gems for every new level and in the season.`; else { sel = id; MYTHIC.wear(id); MYTHIC.look(id, l + 1); clunk(); if (window.GARAGE) GARAGE.face(l > 1 ? 2.45 : .82); if (l + 1 === MY.MAX) setTimeout(MYTHIC.enter, 60); msg = `Level ${l + 1} is open, and on your ${CN[curCar]}. Your other cars can wear it too.`; } gDraw(); };
      if (cost) { const b = E('button', A, null, row); b.className = 'vbuy r'; b.dataset.mbuy = id; b.innerHTML = `LEVEL ${l + 1} &nbsp;${gem(cost).replace(/var\(--gem[^)]*\)/g, '#fff')}`; if (WALLET.gems < cost) b.style.background = '#5b5c63'; b.onclick = () => open1(false); if (MYTHIC.st.cores) { const c = E('button', A, `USE A CORE (${MYTHIC.st.cores})`, row); c.className = 'vbuy'; c.dataset.core = id; c.onclick = () => open1(true); } }
      if (l && at <= l && (SK.worn() !== id || MYTHIC.shown(id) !== at)) { const w = E('button', A, 'PUT IT ON', row); w.className = 'vbuy'; w.dataset.mwear = id; w.onclick = () => { MYTHIC.wear(id, at); clunk(); msg = `On your ${CN[curCar]} now.`; gDraw(); }; } else if (!cost) { const w = E('button', A, 'ON YOUR CAR', row); w.className = 'vbuy'; w.disabled = true; }
      say('Five levels, opened one after the other. Tap a level to see it on your car.'); return;
    }
    if (shop === 'Weapons' || shop === 'Skills') {
      const gun = shop === 'Weapons', id = pickOf(gun), g = grid(108); for (const q of known(gun)) card2(E, q, q === id, g, 'width:100%;height:' + (gun ? 72 : 66) + 'px'); detail(E, BT, id, foot()); if (gun) AR.show(id); say(gun ? 'For the arena and Gun Race. Buy it once, use it on any car.' : 'For the arena. Every car has its own; the others you buy once and use on any car.'); return;
    }
    if (shop === 'Upgrades') {
      const lv = (k) => Math.max(0, Math.min(3, k | 0)), head = (t, q) => { E('div', 'font-size:14px;font-weight:900;font-style:italic', t, P); E('div', 'font-size:11px;opacity:.8;margin-bottom:4px', q, P); };
      const row = (key, n, line, l, cost, fn) => { const r = E('div', 'display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid #fff2', null, P), t = E('div', 'flex:1;min-width:0', null, r), h = E('div', 'display:flex;align-items:center;gap:8px;font-size:13px;font-weight:800', n, t), p = E('div', 'display:flex;gap:3px', null, h); for (let i = 0; i < 3; i++) E('div', `width:18px;height:4px;border-radius:2px;background:${i < l ? '#fff' : '#fff3'}`, null, p); E('div', 'font-size:11.5px;line-height:1.3;opacity:.85;margin-top:2px', line, t);
        const b = E('button', BT('padding:8px 10px;min-height:36px;font-weight:800;min-width:72px;' + (l >= 3 ? 'opacity:.7' : credits >= cost ? 'background:#d6201f;border-color:#d6201f' : 'background:#3c3f45')), l >= 3 ? 'MAX' : cost.toLocaleString(), r); b.dataset.up = key; b.onclick = () => { if (l >= 3) return; try { audio(); } catch (e) {} fn(); }; };
      const C3 = [1500, 3000, 5000], WHAT = { engine: 'More power in every gear.', transmission: 'Changes gear faster.', brakes: 'Stops sooner.', suspension: 'Sits flatter in fast corners.', tyres: 'More grip everywhere.', aero: 'Pressed harder onto the road at speed.', weight: '45 kg lighter each time.', nitro: 'A stronger push.' };
      head('For racing', `Fitted to your ${CN[curCar]}`); for (const k in UP) if (k !== 'skill') row(k, k[0].toUpperCase() + k.slice(1), WHAT[k] || '', lv(UP[k]), C3[lv(UP[k])], () => buyPart(k));
      const GR = arena.GEAR, own = arena.gearOf(), l = lv(UP.skill), id = AR.skill(); E('div', 'height:12px', null, P); head('For the arena', 'Also on the Gear up screen before a battle');
      for (const k in GR) row(k, GR[k].n[0] + GR[k].n.slice(1).toLowerCase(), own[k] < 3 ? `${GR[k].fx(own[k])}. Next: ${GR[k].fx(own[k] + 1)}` : GR[k].fx(3), own[k], arena.GCOST[own[k]], () => { if (arena.buyGear(k)) { geared = true; note = `${GR[k].n[0] + GR[k].n.slice(1).toLowerCase()} fitted. ${GR[k].fx(own[k] + 1)}.`; arena.mountGear(k); } else note = 'Not enough coins. ' + pays; gDraw(); });
      row('skill', 'Skill power', l < 3 ? `Now: ${arena.SKUP[id](l)}. Next: ${arena.SKUP[id](l + 1)}` : arena.SKUP[id](3), l, C3[l], () => { if (arena.buyGear('skill')) { note = skillUp.note(l + 1); clunk(); } else note = 'Not enough coins. ' + pays; gDraw(); });
      if (note) { const F = foot(); E('div', 'font-size:12px;line-height:1.35', note[0].toUpperCase() + note.slice(1), F).setAttribute('role', 'status'); } return;
    }
    if (shop !== 'Skins') {
      const g = E('div', 'display:grid;grid-template-columns:repeat(2,1fr);gap:8px', null, P), Dv = window.DRIVERS; if (!Dv) return; const go = (k, v) => () => { go2('drivers'); LOCKER.show(k, v); };
      const h2 = (t) => E('div', 'grid-column:1/-1;font-size:14px;font-weight:900;font-style:italic;margin-top:4px', t, g); h2('Drivers'); for (const c of Dv.CAST) { const has = Dv.me.own.includes(c.id), f = LOCKER.FACES[c.id], b = E('button', `position:relative;overflow:hidden;height:96px;border-radius:9px;border:2px solid #ffffff2a;padding:8px;text-align:left;color:#fff;background:#2b2d31 ${f ? `url(${f}) right 20%/54% auto no-repeat` : ''}`, null, g); const t = E('div', 'position:absolute;left:8px;top:7px;width:50%', null, b); E('div', 'font-size:15px;font-weight:900;font-style:italic', c.name, t); E('div', 'font-size:11px;line-height:1.25;opacity:.9;margin-top:2px', c.perk, t); E('div', 'position:absolute;left:8px;bottom:7px;font-size:12px;font-weight:800;background:' + (has ? '#2c7a4b' : '#0d0e10d9') + ';border-radius:5px;padding:3px 7px', has ? 'Hired' : c.price.toLocaleString(), b); b.onclick = go('driver', c.id); }
      h2('Helmets'); Dv.HELM.forEach((h, i) => { const has = i <= Dv.me.lvl, b = E('button', 'position:relative;min-height:96px;border-radius:9px;border:2px solid #ffffff2a;padding:8px 8px 34px;text-align:left;color:#fff;background:#2b2d31', null, g); E('div', 'font-size:14px;font-weight:900;font-style:italic', h.n, b); E('div', 'font-size:11px;line-height:1.3;opacity:.9;margin-top:2px', h.d, b); E('div', 'position:absolute;left:8px;bottom:7px;font-size:12px;font-weight:800;background:' + (has ? '#2c7a4b' : '#0d0e10d9') + ';border-radius:5px;padding:3px 7px', has ? 'Owned' : h.price.toLocaleString(), b); b.onclick = go('helmet', i); });
      say('Every driver brings something of their own to the race. A better helmet shows you more while you drive.'); return;
    }
    const F = E('div', 'display:flex;gap:5px', null, HD); for (const [k, n] of [['all', 'All'], ...Object.entries(T).map(([k, v]) => [k, v[0]])]) E('button', BT('flex:1;padding:6px 2px;font-size:11.5px;font-weight:700;' + (tier === k ? 'background:#fff;color:#121314;border-color:#fff' : '')), n, F).onclick = () => { tier = k; GU.at = ''; gDraw(); };
    const g = grid(108), list = SK.LIST.filter((s) => tier === 'all' || s.tier === tier).sort((a, b) => (b.id === d.id) - (a.id === d.id) || SK.own(a.id) - SK.own(b.id)), id = sel && SK.of(sel) ? sel : SK.trying && SK.of(SK.trying) ? SK.trying : d.id, s = SK.of(id);
    for (const q of list) card(E, q.id, q.id === id, g, 'width:100%;height:72px'); if (SK.trying == null && id !== SK.worn()) queueMicrotask(() => { if (lscr === 'market' && shop === 'Skins' && garage) SK.look(id); });
    const has = SK.own(id), p = SK.price(id), B = foot(), top = E('div', 'display:flex;align-items:baseline;gap:8px;flex-wrap:wrap', null, B); E('div', 'font-size:18px;font-weight:900;font-style:italic;line-height:1.1', s.name, top); tag(E, s, top); E('div', 'font-size:12px;line-height:1.3;margin:2px 0 7px;opacity:.9', msg || s.line, B);
    const b = E('button', '', '', B); b.className = 'vbuy'; if (!has && s.price) { b.className = 'vbuy r'; b.innerHTML = `BUY  ${p < s.price ? `<s style="opacity:.7;font-weight:600">${s.price.toLocaleString()}</s> ` : ''}${p.toLocaleString()} COINS`; if (credits < p) b.style.background = '#5b5c63'; b.onclick = () => buy(id); } else if (!has) { b.textContent = 'DAILY REWARDS'; b.onclick = () => window.LOGIN && LOGIN.open(); } else if (SK.worn() === id) { b.textContent = 'ON YOUR CAR'; b.disabled = true; } else { b.textContent = 'PUT IT ON'; b.onclick = () => { wear(id); msg = `On your ${CN[curCar]} now.`; gDraw(); }; }
    const h = 23 - new Date().getHours(), m = 59 - new Date().getMinutes(); say(`Today: ${ds.name} 30% off, ${h ? h + ' h ' : ''}${m} min left`);
  }
  // The list in the Market keeps its place when it is drawn again (gDraw only looks after its own children).
  const g0 = gDraw; gDraw = function () { const o = GU.querySelector('[data-keep]'), at = o && [o.dataset.keep + tier, o.scrollTop], r = g0.apply(this, arguments); if (at && at[1]) { const n = GU.querySelector('[data-keep]'); if (n && n.dataset.keep + tier === at[0]) n.scrollTop = at[1]; } return r; };

  const u0 = ui; ui = function () { if (!(garage && (lscr === 'garage' || lscr === 'market'))) leave(); return u0.apply(this, arguments); };
  window.VAULT = { vault, market, cats, tap, buy, pic, gunPic, wear, icon, gem, clunk, name: NM,
    /** Which picture the camera should make. */
    get shot() { return lscr === 'garage' ? gtab : shop === 'Weapons' ? 'Guns' : shop === 'Upgrades' ? 'Parts' : shop === 'Mythic' || shop === 'Offers' ? 'Mythic' : 'Market'; },
    /** The Market, open at one thing or one kind of thing. */
    open(id, kind = 'Skins') { leave(); if (kind === 'Helmets') kind = 'Drivers'; if (kind === 'Skins' && MY.of(id)) kind = 'Mythic'; shop = kind; tier = 'all'; go2('market'); if (!id) return; if (kind === 'Skins' || kind === 'Mythic') tap(id); else { sel = id; gDraw(); } reveal(); }, get sel() { return sel; } };
})();
