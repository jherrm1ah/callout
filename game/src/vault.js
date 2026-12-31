// The Vault (everything you own, and what is on your car) and the Market (the one place where things are sold). Both are
// laid out the same way: the kinds on the left, the real car in the middle, what you can choose beside it. What you tap
// goes on the car at once, to look at, and comes off again when you leave without it.
// Called by gDraw with its element helpers. Exposes window.VAULT.
(() => {
  if (!window.SKINS || !window.LOOKS || typeof gDraw !== 'function') return;
  const SK = window.SKINS, T = SK.D.TIERS, PIC = (window.PICS || {}).skins, A = 'pointer-events:auto;';
  const LOCK = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3.5 7h9v7h-9zM5.5 7V4.8a2.5 2.5 0 0 1 5 0V7" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  const CATS = [['Cars', 'CARS'], ['Skins', 'SKINS'], ['Wheels', 'WHEELS'], ['Body', 'BODY'], ['Weapons', 'WEAPONS'], ['Skills', 'SKILLS'], ['Drivers', 'RIFTBORN'], ['Avatars', 'AVATARS']], SHOP = [['Offers', 'OFFERS'], ['Cars', 'CARS'], ['Mythic', 'MYTHIC'], ['Skins', 'SKINS'], ['Weapons', 'WEAPONS'], ['Hands', 'ON FOOT'], ['Skills', 'SKILLS'], ['Upgrades', 'UPGRADES'], ['Drivers', 'RIFTBORN'], ['Outfits', 'OUTFITS']], MY = window.MYTHICDATA;
  let sel = '', msg = '', shop = 'Offers', tier = 'all', geared = false; const CS = window.CARSHOP, AR = window.ARMS, GUNS = AR.D.WEAPONS;
  const css = document.createElement('style'); css.textContent = `.vc{flex:1 1 0;min-height:28px;max-height:36px;position:relative;border:0;border-left:4px solid #fff3;background:#121314c4;color:#fff;text-align:left;padding:0 10px;font:italic 800 12px Inter,system-ui,sans-serif;letter-spacing:.06em;border-radius:0 8px 8px 0}.vc.on{background:#fff;color:#121314;border-color:#d6201f}
.sk{position:relative;overflow:hidden;border-radius:9px;padding:0;border:2px solid #ffffff2a;background-color:#2b2d31;color:#fff;text-align:left;flex:0 0 118px;height:68px}.sk.on{border-color:#fff}.sk b{position:absolute;left:0;right:0;bottom:0;padding:12px 7px 4px;font-size:11.5px;font-weight:800;line-height:1.15;background:linear-gradient(#0000,#000c);white-space:nowrap}.sk i{position:absolute;left:0;top:0;bottom:0;width:3px}
.sk.gn{color:#121314}.sk.gn b{padding:6px 7px 4px;background:linear-gradient(#fff0,#ffffffd0 40%)}.sk.gn.on{border-color:#d6201f}.sk.gn u{color:#fff}.sk.gn.lk{filter:none}.sk u{position:absolute;right:5px;top:5px;text-decoration:none;font:800 10px Inter,system-ui,sans-serif;background:#0d0e10d9;border-radius:5px;padding:3px 6px;display:flex;gap:4px;align-items:center}.sk.lk{filter:brightness(.82)}.sk.on{filter:none}.dot{position:absolute;right:7px;top:7px;width:8px;height:8px;border-radius:50%;background:#ff3b2f}
.vbuy{border:0;border-radius:8px;width:100%;min-height:42px;font:900 14px Inter,system-ui,sans-serif;letter-spacing:.02em;background:#fff;color:#121314}.vbuy.r{background:#d6201f;color:#fff}.vbuy.r .gm path:first-child,.sea .ok .gm path:first-child,.sea .r1 .gm path:first-child{fill:#fff}.vbuy.r .gm path:last-child,.sea .ok .gm path:last-child,.sea .r1 .gm path:last-child{stroke:#8f0d0c}.mlv{flex:1;min-width:0;height:34px;border-radius:7px;border:2px solid #ffffff2a;background:#2b2d31;color:#fff;font:900 14px Inter,system-ui,sans-serif;padding:0;position:relative}.mlv.has{background:#d6201f;border-color:#d6201f}.mlv.on{border-color:#fff}.vbuy:disabled{background:#3c3f45;color:#fff;opacity:1}
@media (max-height:430px){.msay{font-size:11.5px!important}.mft{padding:6px 8px!important}.mft .vbuy{min-height:38px;font-size:13px}.mft [data-bench]{min-height:38px!important}.mft [data-bench] span+span,.mft .gap{display:none}.mft>div:first-child{margin-bottom:6px}.mbar{flex:1;min-width:124px;margin:0 0 0 auto!important;gap:7px!important;max-width:170px;align-self:center}.mbar>div{font-size:9.5px!important;line-height:1.1!important}.mpn>div:first-child:empty{padding:0!important}.mpn .sk{height:62px!important}.mpn [data-hand]{height:55px!important}.mpn [data-handtab]{height:26px!important}.mpn>div:first-child button{padding-top:4px!important;padding-bottom:4px!important}}`; document.head.appendChild(css);

  // ---- a car wears a skin, or the look it left the factory with
  const worn = () => SK.worn() || '-factory';
  const wear = (id) => { SK.wear(id === '-factory' ? '' : id); clunk(); };
  const clunk = () => { try { if (window.GEAR && GEAR.clunk) GEAR.clunk(); } catch (e) {} };
  /** Which card is open: the one tapped last, or what the car wears. */
  const open = () => sel || worn();
  function tap(id) { sel = id; msg = ''; if (window.GARAGE && GARAGE.face) GARAGE.face(); SK.seen(id); if (MY.of(id)) MYTHIC.look(id, MYTHIC.lv(id) ? MYTHIC.shown(id) : MY.MAX); else if (id[0] === '-') SK.look(''); else SK.look(id === SK.worn() ? null : id); gDraw(); }
  /** After a jump from elsewhere: the open card comes into sight. */
  const reveal = () => queueMicrotask(() => { const c = GU.querySelector('.sk.on'); let p = c && c.parentElement; while (p && p !== GU.parentElement && p.scrollHeight <= p.clientHeight + 2 && p.scrollWidth <= p.clientWidth + 2) p = p.parentElement; if (!p || p === GU.parentElement) return; const a = c.getBoundingClientRect(), dy = c.offsetTop - p.clientHeight / 2 + c.offsetHeight / 2, dx = c.offsetLeft - p.clientWidth / 2 + c.offsetWidth / 2; if (a.width) { p.scrollTop = Math.max(0, dy); p.scrollLeft = Math.max(0, dx); } });
  function leave() { closeBench(); sel = ''; msg = ''; if (window.MYTHPAGE) MYTHPAGE.leave(); if (SK.trying != null) SK.look(null); CS.home(); if (window.MYTHIC) MYTHIC.unpeek(); if (SK.trying != null) SK.look(null); AR.hide(); if (geared) { geared = false; if (!window.arena || !arena.on) { try { GEARKIT.remove(car); GUN.remove(car); } catch (e) {} } } }

  function buy(id) {
    const lack = SK.buy(id); if (lack < 0) return; if (lack) { msg = SK.of(id).cur === 'gems' ? `You need ${lack.toLocaleString()} more gems. New levels, the season and the daily spin give them.` : `You need ${lack.toLocaleString()} more. A race win pays up to 990.`; return gDraw(); }
    sel = id; SK.wear(id); clunk(); msg = `Yours, and on your ${CN[curCar]}.`; gDraw();
  }

  /** The button of a skin that is not for sale: it leads to where it can be won. */
  const gift = (b, id, cls) => { const login = id === 'firstlight', E3 = window.EVENTS, on = !login && E3 && E3.now.e.skin === id; b.className = cls; b.textContent = login ? 'DAILY REWARDS' : on ? 'TO THE EVENT' : 'EVENT ONLY'; if (!login && !on) { b.disabled = true; b.style.opacity = .7; } else b.onclick = () => login ? window.LOGIN && LOGIN.open() : E3.open(); };
  const at = (id) => { const i = SK.LIST.findIndex((s) => s.id === id), rows = Math.ceil(SK.LIST.length / 6); return `url(${PIC}) ${(i % 6) * 20}% ${Math.floor(i / 6) / (rows - 1) * 100}% / 600% ${rows * 100}%`; };
  /** The picture of a skin, never stretched: as wide as the box it is laid in, `top` down from its upper edge. */
  const pic = (id, top) => `<div style="position:absolute;left:0;right:0;top:${top || 0};aspect-ratio:48/25;background:${at(id)}"></div>`;
  function card(E, id, on, box, style) {
    const my = MY.of(id), s = SK.of(id), has = !s || SK.own(id), b = E('button', A + (style || ''), null, box); b.className = 'sk' + (on ? ' on' : '') + (has ? '' : ' lk'); b.dataset.sk = id;
    if (s) { b.innerHTML = my ? myPic(id, has ? MYTHIC.shown(id) : MY.MAX) : pic(id); E('i', `background:${my ? '#ffcf5a' : T[s.tier][1]}`, null, b); } else b.style.background = `linear-gradient(135deg,${CARS.find((c) => c.id === curCar).col},#1a1b1e)`;
    E('b', '', s ? s.name : 'Factory paint', b); b.onclick = () => tap(id);
    const w = lscr === 'garage' && id === worn(); if (my && has) { E('u', w ? 'background:#fff;color:#121314' : '', w ? 'Equipped' : `Level ${MYTHIC.lv(id)}`, b); return b; } if (my) { E('u', '', null, b).innerHTML = lscr === 'market' ? gem(MY.COST[0]) : LOCK; return b; } if (w) E('u', 'background:#fff;color:#121314', 'Equipped', b); else if (s && lscr === 'market') { const u = E('u', '', null, b); if (has) u.textContent = 'Owned'; else { const p = SK.price(id); if (s.price && s.cur === 'gems') u.innerHTML = gem(p); else u.textContent = s.price ? p.toLocaleString() : id === 'firstlight' ? 'Login' : 'Event'; if (s.price && p < s.price) u.style.background = '#d6201f'; } } else if (!has) E('u', '', null, b).innerHTML = LOCK;
    if (has && SK.st.fresh.includes(id)) E('span', w ? 'top:auto;bottom:8px' : '', null, b).className = 'dot'; return b;
  }
  const tag = (E, s, box) => E('div', `font:800 10px Inter,system-ui,sans-serif;letter-spacing:.14em;color:${s.tier ? T[s.tier][1] : '#ffcf5a'}`, s.tier ? T[s.tier][0].toUpperCase() : 'MYTHIC', box);
  const myPic = (id, l) => `<div style="position:absolute;left:0;right:0;top:0;aspect-ratio:48/25;background:url(${PICS.mythic}) ${(l - 1) * 25}% ${MY.LIST.findIndex((m) => m.id === id) * 100 / (MY.LIST.length - 1)}% / 500% ${MY.LIST.length * 100}%"></div>`;
  const gem = (n) => `<span style="display:inline-flex;align-items:center;gap:5px;vertical-align:middle">${WALLET.GEM}${n.toLocaleString()}</span>`;

  /** The kinds, down the left side. */
  function rail(GU, E, L, on, go) {
    const C = E('div', A + `position:absolute;left:var(--l);top:calc(58px + var(--t));bottom:calc(56px + var(--b));width:108px;display:flex;flex-direction:column;gap:${L.length > 8 ? 1 : L.length > 7 ? 3 : 5}px;overflow-y:auto;touch-action:pan-y`, null, GU);
    for (const [k, n] of L) { const b = E('button', '', n, C); b.className = 'vc' + (k === on ? ' on' : ''); b.dataset.vc = k; if (L.length > 8) { b.style.minHeight = '21px'; b.style.fontSize = '11.5px'; } if (L === CATS && k === 'Skins' && SK.st.fresh.length) E('span', '', null, b).className = 'dot'; b.onclick = () => { leave(); note = ''; go(k); }; }
  }
  const cats = (GU, E, on) => rail(GU, E, CATS, on, (k) => { if (k === 'Drivers') return go2('drivers'); gtab = k; if (lscr !== 'garage') go2('garage'); else gDraw(); });
  const LEFT = 'calc(122px + var(--l))';
  const strip = (GU, E) => E('div', A + `touch-action:pan-x;position:absolute;left:${LEFT};right:calc(12px + var(--r));bottom:calc(54px + var(--b));display:flex;gap:8px;overflow-x:auto`, null, GU);
  const side = (GU, E, low, w = 236) => E('div', A + `touch-action:pan-y;position:absolute;top:calc(56px + var(--t));${low ? `bottom:calc(${low}px + var(--b))` : 'max-height:calc(100% - 130px)'};right:calc(12px + var(--r));width:${w}px;box-sizing:border-box;overflow:auto;background:#121314d6;border:1px solid #fff2;border-radius:10px;padding:10px`, null, GU);

  // ---- weapons and skills: the same card and the same words in the Vault and in the Market
  const ICON = { grudge: 'M20 4l-6 6M20 4h-5M20 4v5M12 9l3 3-3 4M6.500 13a2.500 2.500 0 1 0 0 5 2.500 2.500 0 1 0 0-5zM9 14l3-3', anvil: 'M7 7h7v5H7zM14 9.500h7M10.500 12v3M10.500 15l-5 5M10.500 15l5 5M10.500 15v5', mastodon: 'M12 14c-1.800-1.500-2.500-3-2.500-5.500L12 4l2.500 4.500c0 2.500-.7 4-2.500 5.500zM4 19c2-2 5-2.500 8-2.500s6 .5 8 2.500M5 6v4M19 6v4', concept: 'M6 20v-6l2-2h8l2 2v6M8 12V7l2-2h4l2 2v5M10 8.500h4M3.500 14v4M20.500 14v4', veyronis: 'M12 3v12M10 6h4M12 20l-1.600-3h3.200zM5.500 6v7M4 8.500h3M5.500 17l-1.200-2.500h2.400zM18.500 6v7M17 8.500h3M18.500 17l-1.200-2.500h2.400z', auron: 'M12 3c1 4.500 5.500 6 5.500 11a5.500 5.500 0 0 1-11 0c0-2.200 1-3.400 2.200-4.500.2 1.600 1 2.300 1.700 2.300C11.200 9.500 10.300 6.500 12 3z', b8v: 'M13.500 3 6 13.500h5L10 21l8-11h-5z', b8k: 'M12 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM4 12c0-3 4-5 8-5s6.500 2 6.500 4.500M20 12c0 3-4 5-8 5s-6.500-2-6.500-4.500', fiend: 'M3 8h18M12 8l-2 4 3 2-2 3 2 4M7 8l-1 4 2 3M17 8l1 4-2 3', vanta: 'M9 4l6 8-6 8-6-8zM15 4l6 8-6 8', razor: 'M3 12h17M16 7.500l4.500 4.500-4.500 4.500M3 8.500h7M3 15.500h7', mantis: 'M3.500 19l6-6M6 13h3.500v3.500M10 21l6-6M12.500 15H16v3.500M12.500 10.500l7-7M16 3.500h3.500V7', brute: 'M12 20C6 15.500 3.500 12.500 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 3.500-2.500 6.500-8.500 11zM12 9.500v5M9.500 12h5', kestrel: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM12 7v5l3.500 2', b8z: 'M12 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM7.500 7.500a6.300 6.300 0 0 0 0 9M16.500 7.500a6.300 6.300 0 0 1 0 9M4.500 4.500a10.600 10.600 0 0 0 0 15M19.500 4.500a10.600 10.600 0 0 1 0 15' };
  const icon = (id, n = 34) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" aria-hidden="true"><path d="${ICON[id] || ICON.concept}" fill="none" stroke="#fff" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  const gunPic = (id) => { const i = GUNS.findIndex((w) => w.id === id); return `url(${PICS.arms}) ${(i % 4) / 3 * 100}% ${Math.floor(i / 4) * 100}% / 400% 200%,var(--lit)`; }, sks = () => arena.SK, pays = 'A race win pays up to 990.';
  const NM = (id) => AR.isGun(id) ? AR.weapon(id).name : sks()[id].n.toLowerCase().replace(/(^|\s)\w/g, (c) => c.toUpperCase()), on2 = (id) => id === (AR.isGun(id) ? AR.gun() : AR.skill());
  const price = (u, has, p, cur) => { if (has) u.textContent = 'Owned'; else if (cur === 'gems') u.innerHTML = gem(p); else u.textContent = p.toLocaleString(); };
  const big = (p, cur) => WALLET.cost(p, cur).replace(/var\(--gem[^)]*\)/g, '#fff'); // on a red button the gem is white
  function card2(E, id, on, box, style) {
    const gun = AR.isGun(id), has = AR.own(id), b = E('button', A + (style || ''), null, box); b.className = 'sk' + (gun ? ' gn' : '') + (on ? ' on' : '') + (has ? '' : ' lk'); b.dataset.arm = id;
    if (gun) b.innerHTML = `<div style="position:absolute;left:0;right:0;top:-3px;aspect-ratio:48/25;background:${gunPic(id)}"></div>`; else { b.style.background = 'linear-gradient(150deg,#4a4d54,#1f2024)'; b.innerHTML = `<div style="position:absolute;left:9px;top:8px">${icon(id)}</div>`; E('i', `background:${sks()[id].col}`, null, b); }
    E('b', '', NM(id), b); b.onclick = () => { sel = id; msg = ''; if (gun) AR.show(id); gDraw(); };
    const u = E('u', '', null, b); if (on2(id)) { u.textContent = 'Equipped'; u.style.cssText = 'background:#fff;color:#121314'; } else if (lscr === 'market') price(u, has, AR.price(id), AR.cur(id)); else if (has) u.remove(); else u.innerHTML = LOCK; return b;
  }
  /** What it is, what it does, and the button: buy, put on, or where to get it. */
  function detail(E, BT, id, R0) {
    const gun = AR.isGun(id), has = AR.own(id), w = gun && AR.weapon(id), l = Math.max(0, Math.min(3, UP.skill | 0)), home = !gun && CN[id];
    const top = E('div', 'display:flex;align-items:baseline;gap:2px 8px;flex-wrap:wrap', null, R0); E('div', 'font-size:19px;font-weight:900;font-style:italic;line-height:1.1', NM(id), top); E('div', 'font:800 10px Inter,system-ui,sans-serif;letter-spacing:.12em;opacity:.8', gun ? w.what.toUpperCase() : 'SPECIAL SKILL', top); E('div', 'font-size:12px;opacity:.9;line-height:1.3;margin:3px 0 5px', msg || (gun ? w.line : sks()[id].d), R0); { const e = R0.lastChild; e.className = 'mln'; e.setAttribute('role', msg ? 'status' : 'note'); }
    const B = gun && E('div', 'display:flex;gap:10px', null, R0); if (B) B.className = 'mbar'; if (gun) for (const [n, f] of Object.entries(AR.D.bars(w))) { const r = E('div', 'flex:1;font-size:10.5px;line-height:1.3;white-space:nowrap', n, B), b = E('div', 'height:4px;background:#fff3;border-radius:2px;margin-top:2px', null, r); E('div', `height:4px;border-radius:2px;background:#fff;width:${Math.round(f * 100)}%`, null, b); }
    else E('div', 'font-size:11.5px;line-height:1.3;opacity:.8', `On this car: ${arena.SKUP[id](l)}. ${home ? `Comes with the ${home}.` : ''}`, R0).className = 'mln';
    if (gun && lscr === 'market') { E('div', 'height:8px', null, R0).className = 'gap'; toBench(E, id, R0); }
    const row = E('div', `display:flex;gap:6px;margin-top:${gun && lscr === 'market' ? 0 : 8}px`, null, R0), b = E('button', A, '', row); b.className = 'vbuy';
    if (on2(id)) { b.textContent = 'EQUIPPED'; b.disabled = true; } else if (has) { b.textContent = 'EQUIP'; b.onclick = () => { AR.use(id); if (gun) GUN.own('clamp', .5); else clunk(); msg = ''; gDraw(); }; }
    else if (lscr !== 'market') { b.className = 'vbuy r'; b.innerHTML = `IN THE MARKET &nbsp;${AR.cur(id) === 'gems' ? big(AR.price(id), 'gems') : AR.price(id).toLocaleString()}`; b.onclick = () => VAULT.open(id, gun ? 'Weapons' : 'Skills'); }
    else { const p = AR.price(id), cur = AR.cur(id); b.className = 'vbuy r'; b.innerHTML = `BUY &nbsp;${big(p, cur)}`; if (WALLET.have(cur) < p) b.style.background = '#5b5c63'; b.onclick = () => { try { audio(); } catch (e) {} const lack = AR.buy(id); if (lack < 0) return; if (lack) msg = WALLET.short(lack, cur); else { msg = `Yours, and on your ${CN[curCar]}. Any of your cars can use it.`; if (gun) GUN.own('clamp', .5); else clunk(); } gDraw(); }; }
    if (gun) { const t = E('button', A + BT('min-width:92px;font-weight:800'), 'Test fire', row); t.dataset.test = 1; t.onclick = () => AR.test(); }
  }
  /** Which one is open: the one tapped, else what the car has, or in the Market the first one you do not own. */
  const pickOf = (gun) => sel && AR.isGun(sel) === gun && (gun || AR.D.isSkill(sel)) ? sel : lscr === 'market' && known(gun).find((q) => !AR.own(q)) || (gun ? AR.gun() : AR.skill());
  const dear = (id) => window.MARKETDATA.worth(AR.price(id), AR.cur(id));
  const known = (gun) => { const L = (gun ? GUNS.map((w) => w.id) : Object.keys(AR.SKILLS)).sort((a, b) => dear(a) - dear(b)); return lscr === 'market' ? L.slice().sort((a, b) => AR.own(a) - AR.own(b)) : L.slice().sort((a, b) => AR.own(b) - AR.own(a)); };

  // ---- complete cars, in gems
  function carCard(E, c, box, style) {
    const has = CS.own(c.id), b = E('button', A + (style || ''), null, box); b.className = 'sk' + (c.id === curCar ? ' on' : '') + (has ? '' : ' lk'); b.dataset.car = c.id;
    b.innerHTML = `<div style="position:absolute;left:0;right:0;top:-2px;aspect-ratio:48/25;background:url(${PICS.cars}) ${CARPIC.indexOf(c.id) % 5 * 25}% ${Math.floor(CARPIC.indexOf(c.id) / 5) * 50}% / 500% 300%"></div>`; E('b', '', c.name, b);
    const u = E('u', '', null, b); if (has) { if (lscr === 'market') u.textContent = 'Owned'; else u.remove(); } else u.innerHTML = gem(CS.price(c.id)); return b;
  }
  const CARPIC = Object.keys(window.MARKETDATA.CARS); let sure = '';
  /** The car shelf of the Market: tap a car and it stands in the garage, to walk round before you pay. */
  function cars(E, BT, { P, grid, foot, say }) {
    const L = CS.shelf(), known = (i) => CARS.some((c) => c.id === i), id = known(sel) ? sel : CS.looking ? curCar : (L.find((c) => !CS.own(c.id)) || L[0]).id, c = CARS.find((q) => q.id === id), has = CS.own(id), p = CS.price(id), g = grid(108);
    for (const q of L) { const b = carCard(E, q, g, 'width:100%;height:72px'); b.classList.toggle('on', q.id === id); b.onclick = () => { sel = q.id; msg = ''; sure = ''; CS.look(q.id); gDraw(); }; }
    if (id !== curCar) queueMicrotask(() => { if (garage && lscr === 'market' && shop === 'Cars' && id !== curCar) CS.look(id); });
    const B = foot(), t = E('div', 'display:flex;align-items:baseline;gap:8px;flex-wrap:wrap', null, B); E('div', 'font-size:18px;font-weight:900;font-style:italic;line-height:1.1', c.name, t); E('div', 'font:800 10px Inter,system-ui,sans-serif;letter-spacing:.12em;opacity:.8', c.cls.toUpperCase(), t);
    E('div', 'font-size:12px;line-height:1.3;margin:2px 0 7px;opacity:.92', msg || `${id === curCar ? `${SV.top} km/h, 0 to 100 in ${SV.z} s, ${Math.round(SV.hp)} hp. ` : `${topOf(id)} km/h. `}Comes with its own skill, ${NM(id)}.`, B).setAttribute('role', msg ? 'status' : 'note'); B.lastChild.className = 'mln';
    const b = E('button', A, '', B); b.className = 'vbuy'; b.dataset.cbuy = id;
    if (has) { const on = !CS.looking && id === curCar; b.textContent = on ? 'YOUR CAR' : 'DRIVE IT'; b.disabled = on; b.onclick = () => { CS.drive(id); clunk(); msg = `You drive the ${c.name} now.`; gDraw(); }; }
    else { b.className = 'vbuy r'; if (WALLET.gems < p) b.style.background = '#5b5c63'; b.innerHTML = `${sure === id ? 'TAP AGAIN' : 'BUY'} &nbsp;${big(p, 'gems')}`; b.onclick = () => { try { audio(); } catch (e) {} if (WALLET.gems >= p && sure !== id) { sure = id; return gDraw(); } sure = ''; const lack = CS.buy(id); if (lack < 0) return; if (lack) msg = WALLET.short(lack, 'gems'); else { msg = `The ${c.name} is yours, and you are in it.`; clunk(); } gDraw(); }; }
    
  }

  // ---- banners: the ones you have, and the ones for sale
  let face = '', ban = null;
  const ten = (GU, E) => { const q = E('div', `position:absolute;left:${LEFT};top:calc(60px + var(--t));font-size:12px;text-shadow:0 1px 6px #000`, null, GU); q.innerHTML = BADGE.line(); q.firstChild.style.marginLeft = 0; };
  function banners(P, P0, E, F) {
    const N = window.BANNER, up = N.now(), at = ban === null ? up : ban, mine = N.list(), has = mine.includes(at), nm = (k) => k === 'ten' ? 'Ten Star' : k < 20 ? `Banner ${k + 1}` : `Premium ${k - 19}`;
    for (const [t, L] of [['Your banners', mine], [`Premium, ${N.PRICE} gems each`, N.shop()]]) {
      if (!L.length) continue; E('div', `font:italic 900 12px ${F};margin:9px 0 5px${L === mine ? '' : ';color:#f0c264'}`, t, P); const g = E('div', 'display:grid;grid-template-columns:1fr 1fr;gap:6px', null, P);
      for (const k of L) { const b = E('button', A + `position:relative;isolation:isolate;height:38px;padding:0;overflow:hidden;border-radius:8px;border:2px solid ${k === at ? '#fff' : k === up ? '#d6201f' : L === mine ? '#ffffff26' : '#d9a441'}`, null, g); b.innerHTML = k === 'ten' ? BADGE.plate() : N.plate(k); b.dataset.ban = k; b.setAttribute('aria-label', nm(k) + (k === up ? ', yours now' : L === mine ? '' : ', for sale')); b.onclick = () => { ban = k; msg = ''; sure = ''; if (L === mine && k !== up) { N.wear(k); clunk(); } gDraw(); }; }
    }
    const B = E('div', 'padding:8px 10px;border-top:1px solid #fff2;background:#1a1b1e;display:flex;gap:9px;align-items:center', null, P0), t = E('div', 'flex:1;min-width:0', null, B);
    E('div', `font:italic 900 14px/1.15 ${F}`, nm(at), t); const m = msg || (at === up ? 'Your banner' : ''); if (m) E('div', 'font-size:11.5px;line-height:1.25;opacity:.92;margin-top:2px', m, t).setAttribute('role', 'status');
    if (!has) { const b = E('button', A + 'flex:none;width:auto;min-height:36px;padding:0 12px;font-size:13px', '', B), id = 'ban' + at; b.className = 'vbuy r'; b.dataset.bbuy = at; if (WALLET.gems < N.PRICE) b.style.background = '#5b5c63'; b.innerHTML = `${sure === id ? 'TAP AGAIN' : 'BUY'} &nbsp;${big(N.PRICE, 'gems')}`; b.onclick = () => { try { audio(); } catch (e) {} if (WALLET.gems >= N.PRICE && sure !== id) { sure = id; return gDraw(); } sure = ''; const lack = N.buy(at); if (lack < 0) return; if (lack) msg = WALLET.short(lack, 'gems'); else clunk(); gDraw(); }; }
  }

  // ---- avatars: one small panel in the Vault, to choose from and to buy in
  function avatars(GU, E) {
    const V = window.AVATAR, now = V.mine(), a = V.D.of(sel) || V.D.of(now), id = a.id, F = 'Inter,system-ui,sans-serif';
    const P0 = E('div', A + 'position:absolute;right:calc(12px + var(--r));top:calc(56px + var(--t));bottom:calc(56px + var(--b));width:min(312px,38%);box-sizing:border-box;display:flex;flex-direction:column;background:#121314e0;border:1px solid #fff2;border-radius:10px;overflow:hidden', null, GU);
    const P = E('div', 'touch-action:pan-y;flex:1 1 0;min-height:0;overflow-y:auto;padding:2px 10px 10px', null, P0); P.dataset.keep = 'Avatars';
    if (window.BANNER) {
      const g = E('div', 'display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:8px 10px 6px'); P0.insertBefore(g, P);
      for (const [k, n] of [['', 'AVATARS'], ['b', 'BANNERS']]) { const b = E('button', A + `height:28px;padding:0;border-radius:6px;font:italic 800 12px ${F};${k === face ? 'background:#fff;color:#121314' : 'background:#ffffff17;color:#fff'}`, n, g); b.dataset.face = k || 'a'; b.setAttribute('aria-pressed', k === face); b.onclick = () => { face = k; ban = null; msg = ''; sure = ''; gDraw(); }; }
      if (face) { P.dataset.keep = 'Banners'; banners(P, P0, E, F); if (!BADGE.has()) ten(GU, E); return; }
    }
    for (const [t, L] of V.groups()) {
      E('div', `font:italic 900 12px ${F};margin:9px 0 5px${t === 'Premium' ? ';color:#f0c264' : ''}`, t, P); const g = E('div', 'display:grid;grid-template-columns:repeat(auto-fill,minmax(46px,1fr));gap:6px', null, P);
      for (const q of L) { const has = V.own(q.id), b = E('button', A + `position:relative;width:100%;aspect-ratio:1;padding:0;overflow:hidden;border-radius:8px;border:2px solid ${q.id === id ? '#fff' : q.id === now ? '#d6201f' : V.premium(q.id) ? '#d9a441' : '#ffffff26'};${V.css(q.id)};${has || q.kind === 'shop' ? '' : 'filter:grayscale(.75) brightness(.6)'}`, null, g); b.dataset.av = q.id; b.setAttribute('aria-label', q.name + (q.id === now ? ', yours now' : has ? '' : ', locked')); if (q.id === now) b.setAttribute('aria-current', 'true'); b.onclick = () => { sel = q.id; msg = ''; sure = ''; if (has && q.id !== now) { V.wear(q.id); clunk(); } gDraw(); }; }
    }
    // Which one it is, how to get it, and the one button.
    const B = E('div', 'padding:8px 10px;border-top:1px solid #fff2;background:#1a1b1e;display:flex;gap:9px;align-items:center', null, P0), has = V.own(id), t = E('div', 'flex:1;min-width:0', null, B);
    E('div', `font:italic 900 14px/1.15 ${F}`, a.name, t); const m = msg || (id === now ? 'Your avatar' : has ? '' : a.kind === 'shop' ? '' : V.how(a)); if (m) E('div', 'font-size:11.5px;line-height:1.25;opacity:.92;margin-top:2px', m, t).setAttribute('role', 'status');
    if (!has && a.kind === 'shop') { const [p, cur] = V.price(id), b = E('button', A + 'flex:none;width:auto;min-height:36px;padding:0 12px;font-size:13px', '', B); b.className = 'vbuy r'; b.dataset.abuy = id; if (WALLET.have(cur) < p) b.style.background = '#5b5c63'; b.innerHTML = `${sure === id ? 'TAP AGAIN' : 'BUY'} &nbsp;${big(p, cur)}`; b.onclick = () => { try { audio(); } catch (e) {} if (cur === 'gems' && WALLET.gems >= p && sure !== id) { sure = id; return gDraw(); } sure = ''; const lack = V.buy(id); if (lack < 0) return; if (lack) msg = WALLET.short(lack, cur); else { V.wear(id); clunk(); } gDraw(); }; }
    if (window.BADGE && !BADGE.has()) ten(GU, E);
  }

  // ---- the Vault
  function vault(GU, E, BT) {
    cats(GU, E, gtab); if (gtab === 'Avatars') return window.AVATAR && avatars(GU, E); const AB = '#fff;color:#121314';
    if (gtab === 'Cars') {
      const R0 = side(GU, E, 130), cc = CARS.find((c) => c.id === curCar), cl = (x) => Math.max(0, Math.min(1, x)), tp = E('div', 'display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:4px', null, R0), nm = E('div', '', null, tp); E('div', 'font-size:20px;font-weight:900;font-style:italic;line-height:1.05', CN[curCar].toUpperCase(), nm); E('div', 'font-size:10px;opacity:.8;letter-spacing:1px', cc.cls.toUpperCase(), nm); if (CS.own(curCar)) E('button', BT('padding:7px 10px;background:#fff;color:#121314;font-weight:800'), 'Upgrade', tp).onclick = () => VAULT.open('', 'Upgrades');
      for (const [n, f, t] of [['Acceleration', (7 - SV.z) / 4, SV.z + ' s'], ['Top speed', (SV.top - 200) / 200, SV.top + ' km/h'], ['Braking', (60 - SV.bd) / 30, SV.bd + ' m'], ['Power', SV.hp / 900, Math.round(SV.hp) + ' hp']]) { const r = E('div', 'margin:4px 0', null, R0), t0 = E('div', 'display:flex;justify-content:space-between;font-size:11px', null, r); E('span', '', n, t0); E('span', '', t, t0); const b = E('div', 'height:4px;background:#fff3;border-radius:2px;margin-top:2px', null, r); E('div', 'height:4px;border-radius:2px;background:#fff;width:' + Math.round(cl(f) * 100) + '%', null, b); }
      if (!CS.own(curCar)) { const id = curCar, b = E('button', A, null, R0); b.className = 'vbuy r'; b.style.marginTop = '6px'; b.dataset.carm = id; b.innerHTML = `IN THE MARKET &nbsp;${big(CS.price(id), 'gems')}`; b.onclick = () => VAULT.open(id, 'Cars'); }
      const M = E('div', 'display:flex;gap:6px;margin-top:8px;flex-wrap:wrap', null, R0); E('button', BT('padding:6px 9px'), engineOn ? 'Stop engine' : 'Start engine', M).onclick = () => { audio(); engineOn = !engineOn; gDraw(); }; const rv = E('button', BT('padding:6px 9px'), 'Rev', M); rv.onpointerdown = () => revHeld = true; rv.onpointerup = rv.onpointerleave = rv.onpointercancel = () => revHeld = false; const vi = E('button', BT('padding:6px 9px'), VIEWS[view2], M); vi.setAttribute('aria-label', 'View'); vi.onclick = () => { vw.click(); vi.textContent = VIEWS[view2]; };
      const C = strip(GU, E); for (const c of CS.shelf()) carCard(E, c, C).onclick = () => { note = ''; if (CS.own(c.id)) CS.drive(c.id); else CS.look(c.id); };
      return;
    }
    if (gtab === 'Skins') {
      const id = open(), s = SK.of(id), has = !s || SK.own(id), R0 = side(GU, E, 0, 220); if (s) tag(E, s, R0); E('div', 'font-size:20px;font-weight:900;font-style:italic;line-height:1.1', s ? s.name : 'Factory paint', R0);
      E('div', 'font-size:12px;opacity:.85;line-height:1.35;margin:4px 0 10px', msg || (s ? s.line : 'The original paint.'), R0);
      if (MY.of(id) && has) { // which of its opened levels the car shows
        const l = MYTHIC.lv(id), at = MYTHIC.level(id), r = E('div', 'display:flex;gap:5px;margin-bottom:8px', null, R0); MY.STEPS.forEach((t, i) => { const q = E('button', A, String(i + 1), r); q.className = 'mlv' + (i < l ? ' has' : '') + (i + 1 === at ? ' on' : ''); q.setAttribute('aria-label', `Level ${i + 1}: ${t}`); q.dataset.mlv = i + 1; q.onclick = () => { if (i < l && id === worn()) MYTHIC.wear(id, i + 1); else MYTHIC.look(id, i + 1); msg = MY.of(id).what[i]; gDraw(); }; });
        const w = E('div', 'display:flex;gap:6px', null, R0), b = E('button', A, '', w); b.className = 'vbuy'; if (at <= l) { if (id === worn()) { b.textContent = 'ON CAR'; b.disabled = true; } else { b.textContent = 'EQUIP'; b.onclick = () => { MYTHIC.wear(id, at); clunk(); gDraw(); }; } } if (l < MY.MAX) { const n = at > l ? b : E('button', A, '', w); n.className = 'vbuy r'; n.textContent = at > l ? `OPEN LEVEL ${l + 1}` : `LEVEL ${l + 1}`; n.onclick = () => VAULT.open(id, 'Mythic'); } listOf(); return;
      }
      const b = E('button', A, '', R0); b.className = 'vbuy'; if (id === worn()) { b.textContent = 'EQUIPPED'; b.disabled = true; } else if (has) { b.textContent = 'EQUIP'; b.onclick = () => { wear(id); gDraw(); }; } else if (MY.of(id)) { b.className = 'vbuy r'; b.textContent = 'IN THE MARKET'; b.onclick = () => VAULT.open(id, 'Mythic'); } else if (s.price) { b.className = 'vbuy r'; b.innerHTML = `IN THE MARKET &nbsp;${s.cur === 'gems' ? gem(SK.price(id)) : SK.price(id).toLocaleString()}`; b.onclick = () => VAULT.open(id); } else gift(b, id, 'vbuy r');
      function listOf() { const C = strip(GU, E), M = MY.LIST.filter((m) => MY.fits(m.id, curCar)).map((m) => m.id), list = ['-factory', ...M.filter(SK.own), ...SK.st.own.slice().reverse(), ...M.filter((q) => !SK.own(q)), ...SK.LIST.filter((q) => !SK.own(q.id)).map((q) => q.id)]; for (const q of list) card(E, q, q === id, C); }
      listOf(); return;
    }
    if (gtab === 'Weapons' || gtab === 'Skills') {
      const gun = gtab === 'Weapons', id = pickOf(gun); detail(E, BT, id, side(GU, E, 0, 236)); const C = strip(GU, E); for (const q of known(gun)) card2(E, q, q === id, C); if (gun) AR.show(id); return;
    }
    const R0 = side(GU, E, 56), lab = (x) => E('div', 'font-size:11px;font-weight:700;opacity:.85;margin:8px 0 5px', LOOKS.LABEL[x] || x, R0), on = (k) => LOOKS.on(k);
    const chip = (k) => { lab(k); const r = E('div', 'display:flex;gap:6px;flex-wrap:wrap', null, R0); OPT[k].forEach((o, i) => E('button', BT('padding:6px 9px;' + (on(k) === i ? 'background:' + AB + ';border-color:#fff' : '')), o[0], r).onclick = () => pick(k, i)); };
    E('div', 'font-size:18px;font-weight:900;font-style:italic', gtab, R0);
    if (gtab === 'Wheels') { chip('Wheels'); }
    if (gtab === 'Body') { chip('Aero'); LOOKS.panel('Body', E, R0, BT, lab); }
  }

  /** The outfit shelf: whole costumes for the driver, dearest last. TRY IT ON shows it on them first. */
  function outfits(E, { grid, foot, say }) {
    const V = window.SUITS, L = V.D.OUTFITS, a = L.find((q) => q.id === sel) || L.find((q) => !V.own(q.id)) || L[0], id = a.id, g = grid(84), HUE = { Rare: '#5aa0ff', Epic: '#c07bff', Legendary: '#ffb52e' };
    for (const q of L) {
      const b = E('button', A + `position:relative;width:100%;aspect-ratio:2/3;height:auto;padding:0;overflow:hidden;border-radius:9px;border:2px solid ${q.id === id ? '#fff' : '#ffffff2a'};color:#fff;box-shadow:inset 0 3px ${HUE[q.rank]};${V.css(q.id)}`, null, g); b.dataset.fit = q.id; b.setAttribute('aria-label', q.name);
      E('b', 'position:absolute;left:0;right:0;bottom:0;padding:14px 3px 4px;font:800 11px/1.1 Inter,system-ui,sans-serif;background:linear-gradient(#0000,#000d);text-align:center', q.name, b); price(E('u', 'position:absolute;right:3px;top:5px;text-decoration:none;font:800 11px Inter,system-ui,sans-serif;background:#0d0e10d9;border-radius:5px;padding:2px 6px', '', b), V.own(q.id), q.price, q.cur); if (V.offer(q.id) || V.left(q.id)) { const u = b.querySelector('u'); u.textContent = V.offer(q.id) ? `Free ${V.D.TRIAL.hours} h` : V.spell(q.id); u.style.background = '#2c7a4b'; }
      b.onclick = () => { sel = q.id; msg = ''; sure = ''; gDraw(); };
    }
    const B = foot(), t = E('div', 'display:flex;align-items:baseline;gap:9px;margin-bottom:5px', null, B); E('div', 'flex:none;font-size:16px;font-weight:900;font-style:italic;line-height:1.1', a.name, t); const m = E('div', 'font-size:11.5px;line-height:1.25', msg || a.rank, t); if (!msg) m.style.cssText += `;color:${HUE[a.rank]};font-weight:800`; else m.setAttribute('role', 'status'); const row = E('div', 'display:flex;gap:7px;align-items:center', null, B);
    const look = E('button', A + 'flex:none;margin:0;width:auto;padding:0 10px;background:#2b2d31;color:#fff;border:1px solid #ffffff59', V.has(id) ? 'RIFTBORN' : 'TRY IT ON', row); look.className = 'vbuy'; look.dataset.fitlook = id; look.onclick = () => { go2('drivers'); LOCKER.show('suit', id); };
    if (V.offer(id) || V.left(id) > 0 && V.st.on !== id) { const f = E('button', A + 'flex:none;margin:0;width:auto;padding:0 10px;background:#2c7a4b;color:#fff', V.offer(id) ? `FREE ${V.D.TRIAL.hours} HOURS` : 'WEAR IT', row); f.className = 'vbuy'; f.dataset.fitfree = id; f.onclick = () => { if (V.offer(id)) V.borrow(id); else V.wear(id); clunk(); msg = `It’s on, and yours to try for ${V.spell(id)}.`; gDraw(); }; }
    const b = E('button', A + 'flex:1;margin:0;width:auto;min-width:104px;padding-left:10px;padding-right:10px', '', row); b.className = 'vbuy'; b.dataset.fitbuy = id;
    if (V.own(id)) { const on = V.st.on === id; b.textContent = on ? 'WEARING IT' : 'WEAR IT'; b.disabled = on; b.onclick = () => { V.wear(id); clunk(); msg = 'Outfit on.'; gDraw(); }; }
    else { b.className = 'vbuy r'; if (WALLET.have(a.cur) < a.price) b.style.background = '#5b5c63'; b.innerHTML = `${sure === id ? 'TAP AGAIN' : 'BUY'} &nbsp;${big(a.price, a.cur)}`; b.onclick = () => { try { audio(); } catch (e) {} if (a.cur === 'gems' && WALLET.gems >= a.price && sure !== id) { sure = id; return gDraw(); } sure = ''; const lack = V.buy(id); if (lack < 0) return; if (lack) msg = WALLET.short(lack, a.cur); else { V.wear(id); msg = 'It’s yours, and it’s on.'; clunk(); } gDraw(); }; }
    say('Rare costs coins. Epic and Legendary cost gems. Any Riftborn can wear them.');
  }

  /** What the driver carries on foot: guns and long katanas. The chosen one turns in the middle of the screen. */
  // ---- parts: what can be swapped on a weapon, seen on the weapon itself before it is paid for
  let slot = '', part = null; let PT = null; const look = (gun, on) => { PT.look = gun ? { gun, on } : null; if (AR.isGun(gun || benchOf)) AR.show(gun || benchOf, true); else if (window.HANDS) HANDS.redo(); }; let benchOf = '';
  const partPic = (id) => { const L = PT.D.LIST; return `url(${PICS.parts}) ${(L.findIndex((p) => p.id === id) % 4) / 3 * 100}% ${Math.floor(L.findIndex((p) => p.id === id) / 4) / (Math.ceil(L.length / 4) - 1) * 100}% / 400% auto #2b2d31`; };
  function closeBench() { if (!slot) return; const g = benchOf; slot = ''; part = null; if (PT.look) { PT.look = null; if (AR.isGun(g)) { if (AR.shown) AR.show(g, true); } else if (window.HANDS) HANDS.redo(); } benchOf = ''; }
  function openBench(id, s) { benchOf = id; slot = s || PT.D.slots(id)[0]; part = null; msg = ''; sure = ''; gDraw(); }
  /** The button that leads there, with what is on now. */
  function toBench(E, id, box) { if (!PT || !PT.D.slots(id).length) return; const n = Object.values(PT.on(id)).map((p) => PT.D.of(p).name), b = E('button', A + 'width:100%;min-height:36px;margin:0 0 7px;border-radius:8px;border:1px solid #fff5;background:#ffffff14;color:#fff;font:800 12.5px Inter,system-ui,sans-serif;text-align:left;padding:4px 11px;display:flex;justify-content:space-between;align-items:center;gap:10px', null, box); b.dataset.bench = id; E('span', 'flex:none', 'CUSTOMISE', b); E('span', 'font-weight:600;font-size:11px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', n.length ? n.join(' · ') : AR.isGun(id) ? 'Scopes 1x to 4x, mount' : PT.D.slots(id).map((s) => PT.D.SLOTS[s]).join(', '), b); b.onclick = () => openBench(id); }
  function bench(E, id, name, { grid, foot, say }) {
    const D = PT.D, S = D.slots(id); if (!S.includes(slot)) slot = S[0]; const saved = PT.st.on[id] || {}, now = saved[slot] || '', L = D.LIST.filter((p) => p.slot === slot && D.fits(id, p)), cur = part == null ? now : part, p = D.of(cur), g = grid(116); { const k = g.closest('[data-keep]'); if (k) k.dataset.keep += '-' + slot; }
    const T2 = E('div', 'display:flex;gap:6px;position:sticky;top:-9px;z-index:2;background:#17181b;padding:9px 0 6px;margin:-9px 0 6px', null); g.parentNode.insertBefore(T2, g); const tab = (n, sel, fn, w) => { const c = E('button', A + `${w ? `flex:0 0 ${w}px` : 'flex:1;min-width:0'};height:32px;border-radius:8px;border:0;padding:0 4px;font:800 11px/1.05 Inter,system-ui,sans-serif;${sel ? 'background:#fff;color:#121314' : 'background:#ffffff1f;color:#fff'}`, n, T2); c.setAttribute('aria-pressed', !!sel); c.onclick = fn; return c; };
    const back = tab('‹', false, () => { closeBench(); msg = ''; gDraw(); }, 38); back.style.fontSize = '20px'; back.setAttribute('aria-label', 'Back to the weapons'); back.dataset.benchback = 1; for (const s of S) tab(D.SLOTS[s], s === slot, () => { slot = s; part = null; msg = ''; look('', null); gDraw(); }).dataset.slot = s;
    for (const q of [null, ...L]) { const i = q ? q.id : '', b = E('button', A + `position:relative;width:100%;height:84px;padding:0;overflow:hidden;border-radius:9px;border:2px solid ${i === cur ? '#fff' : '#ffffff2a'};color:#fff;background:${q ? partPic(i) : 'linear-gradient(150deg,#4a4d54,#1f2024)'}`, null, g); b.dataset.part = i || 'own'; b.setAttribute('aria-label', q ? `${q.name}, ${q.what}` : 'Its own');
      const c = E('b', 'position:absolute;left:0;right:0;bottom:0;padding:12px 7px 4px;font:800 11.5px/1.15 Inter,system-ui,sans-serif;background:linear-gradient(#0000,#000c);text-align:left', q ? q.name : 'Standard', b); if (q) E('div', 'font-weight:600;font-size:10px;opacity:.85', q.zoom ? q.zoom + 'x' : q.what, c); else E('div', 'font-weight:600;font-size:10px;opacity:.85', stock(id), c);
      const u = E('u', 'position:absolute;right:3px;top:3px;text-decoration:none;font:800 11px Inter,system-ui,sans-serif;background:#0d0e10d9;border-radius:5px;padding:2px 6px', '', b); if (i === now) { u.textContent = 'Fitted'; u.style.cssText += ';background:#fff;color:#121314'; } else if (!q) u.remove(); else price(u, PT.own(i), q.price, 'coins');
      b.onclick = () => { part = i; msg = ''; const t = { ...saved }; if (i) t[slot] = i; else delete t[slot]; look(id, t); gDraw(); };
    }
    const B = foot(), t = E('div', 'display:flex;align-items:baseline;gap:2px 9px;flex-wrap:wrap', null, B); E('div', 'font-size:18px;font-weight:900;font-style:italic;line-height:1.1', p ? p.name : 'Standard', t); E('div', 'font:800 10px Inter,system-ui,sans-serif;letter-spacing:.12em;opacity:.8', `${p ? p.what : D.SLOTS[slot]} · ${name}`.toUpperCase(), t); E('div', 'font-size:12px;line-height:1.3;margin:2px 0 5px;opacity:.92', msg || (p ? p.line : stock(id, true)), B).setAttribute('role', msg ? 'status' : 'note'); B.lastChild.className = 'mln';
    const R = E('div', 'display:flex;gap:4px 6px;flex-wrap:wrap;margin-bottom:8px', null, B); if (p) for (const w of D.words(p)) E('span', 'font-size:10.5px;font-weight:700;background:#ffffff1c;border-radius:5px;padding:3px 7px', w, R);
    const b = E('button', A, '', B); b.className = 'vbuy'; b.dataset.partbuy = cur || 'own'; const put = (m) => { PT.set(id, slot, cur); part = null; look('', null); msg = m; if (window.GUN) GUN.own('clamp', .5, 1.3); gDraw(); };
    if (cur === now) { b.textContent = 'FITTED'; b.disabled = true; } else if (!cur || PT.own(cur)) { b.textContent = cur ? 'FIT IT' : 'TAKE THE PART OFF'; b.onclick = () => { try { audio(); } catch (e) {} put(cur ? `On your ${name}.` : 'Back to standard.'); }; }
    else { b.className = 'vbuy r'; if (WALLET.have('coins') < p.price) b.style.background = '#5b5c63'; b.innerHTML = `BUY AND FIT &nbsp;${big(p.price, 'coins')}`; b.onclick = () => { try { audio(); } catch (e) {} const lack = PT.buy(cur); if (lack < 0) return; if (lack) { msg = WALLET.short(lack, 'coins'); return gDraw(); } put(`Yours, and on your ${name}. It fits your other weapons too.`); }; }
    say('Buy a part once and use it on every weapon it fits.');
  }
  /** What a weapon has in this place when nothing was changed. */
  function stock(id, long) { const D = PT.D, g = D.GUNS[id], s = g && g.stock && g.stock[slot]; if (!g) return long ? 'Nothing fitted yet.' : 'Nothing on it'; if (slot === 'sight') { const n = `${g.zoom || 1}x`; return long ? `Its own sight, ${n}.` : `Its own, ${n}`; } if (slot === 'mag') return `${g.mag} rounds`; if (s && D.of(s)) return D.of(s).what; return long ? 'Nothing extra on it.' : 'Nothing extra'; }

  function hands(E, { grid, foot, say }) {
    const V = window.HANDS, L = V.D.ITEMS, a = L.find((q) => q.id === sel) || V.cur(), id = a.id; V.stage(id); if (slot && benchOf === id) return bench(E, id, a.name, { grid, foot, say }); closeBench(); const g = grid(innerHeight > 430 ? 150 : 104);
    const cuts = a.kind === 'blade', T2 = E('div', 'display:flex;gap:7px;margin:0 0 6px;position:sticky;top:-9px;z-index:2;background:#17181b;padding:9px 0 6px;margin-top:-9px', null); g.parentNode.insertBefore(T2, g); for (const [n, k] of [['GUNS', false], ['BLADES & BATS', true]]) { const c = E('button', A + `flex:1;height:30px;border-radius:8px;border:0;font:800 11.5px Inter,system-ui,sans-serif;letter-spacing:.06em;${cuts === k ? 'background:#fff;color:#121314' : 'background:#ffffff1f;color:#fff'}`, n, T2); c.dataset.handtab = k ? 'blades' : 'guns'; c.setAttribute('aria-pressed', cuts === k); c.onclick = () => { if (cuts === k) return; const on = V.cur(); sel = ((on.kind === 'blade') === k ? on : L.filter((q) => (q.kind === 'blade') === k).pop()).id; msg = ''; sure = ''; gDraw(); }; }
    for (const q of L.filter((q) => (q.kind === 'blade') === cuts).reverse()) {                    // the newest first
      const i = L.indexOf(q), b = E('button', A + `position:relative;width:100%;height:78px;padding:0;overflow:hidden;border-radius:9px;border:2px solid ${q.id === id ? '#d6201f' : '#ffffff2a'};color:#121314;background:url(${PICS.hands}) 0 ${i / (L.length - 1) * 100}%/100% ${L.length * 100}%,var(--lit)`, null, g); b.dataset.hand = q.id; b.setAttribute('aria-label', q.name);
      E('b', 'position:absolute;left:0;right:0;bottom:0;padding:5px 7px 3px;font:800 11px/1.1 Inter,system-ui,sans-serif;background:linear-gradient(#fff0,#ffffffd0 40%);text-align:left', q.name, b); const u = E('u', 'color:#fff;position:absolute;right:3px;top:3px;text-decoration:none;font:800 11px Inter,system-ui,sans-serif;background:#0d0e10d9;border-radius:5px;padding:2px 6px', '', b); if (V.st.on === q.id || V.st.two === q.id) { u.textContent = V.st.on === q.id ? 'Equipped' : 'Second'; u.style.cssText += ';background:#fff;color:#121314'; } else price(u, V.own(q.id), q.price, q.cur);
      b.onclick = () => { sel = q.id; msg = ''; sure = ''; V.stage(q.id); gDraw(); };
    }
    const B = foot(), t = E('div', 'display:flex;align-items:baseline;gap:2px 9px;flex-wrap:wrap', null, B); E('div', 'font-size:18px;font-weight:900;font-style:italic;line-height:1.1', a.name, t); E('div', 'font:800 10px Inter,system-ui,sans-serif;letter-spacing:.12em;opacity:.8', a.what.toUpperCase(), t); E('div', 'font-size:12px;line-height:1.3;margin:2px 0 5px;opacity:.92', msg || a.line, B).setAttribute('role', msg ? 'status' : 'note'); B.lastChild.className = 'mln';
    const R = E('div', 'display:flex;gap:10px;margin-bottom:8px', null, B); R.className = 'mbar'; for (const [n, f] of Object.entries(V.D.bars(a))) { const r = E('div', 'flex:1;font-size:10.5px;line-height:1.3', n, R), k = E('div', 'height:4px;background:#fff3;border-radius:2px;margin-top:2px', null, r); E('div', `height:4px;border-radius:2px;background:#fff;width:${Math.round(f * 100)}%`, null, k); }
    toBench(E, id, B); const b = E('button', A, '', B); b.className = 'vbuy'; b.dataset.handbuy = id;
    if (V.own(id)) { const on = V.st.on === id; b.textContent = on ? 'EQUIPPED' : V.st.two === id ? 'EQUIP' : 'EQUIP'; b.disabled = on; b.onclick = () => { V.use(id); clunk(); msg = V.two() ? `Equipped. ${V.two().name} is your second weapon.` : 'Equipped.'; gDraw(); }; }
    else { const cur = V.D.cur(id); b.className = 'vbuy r'; if (WALLET.have(cur) < a.price) b.style.background = '#5b5c63'; b.innerHTML = `${sure === id ? 'TAP AGAIN' : 'BUY'} &nbsp;${big(a.price, cur)}`; b.onclick = () => { try { audio(); } catch (e) {} if (cur === 'gems' && WALLET.gems >= a.price && sure !== id) { sure = id; return gDraw(); } sure = ''; const lack = V.buy(id); if (lack < 0) return; if (lack) msg = WALLET.short(lack, cur); else { msg = 'It’s yours! Get out of the car in Riftfall to use it.'; clunk(); } gDraw(); }; }
    
    setTimeout(() => { const c = g.querySelector(`[data-hand=${id}]`), p = c && c.closest('[data-keep]'); if (!p) return; const q = c.getBoundingClientRect(), o = p.getBoundingClientRect(), low = Math.min(o.bottom, B.getBoundingClientRect().top); if (q.top < o.top + 36 || q.top + 40 > low) p.scrollTop += q.top - o.top - 48; }, 0);        // the chosen one is in sight
  }

  // ---- the Market
  /** On a phone the panel is low. What a thing does is then told beside it, where there is room, and its buttons share a row, so that the cards can be seen. */
  function market(GU, E, BT) {
    shelves(GU, E, BT); if (innerHeight > 430) return; const F = GU.querySelector('.mft'), t = GU.querySelector('.msay'); if (!F) return;
    const L = [...F.querySelectorAll('.mln')]; if (L.length && t) { if (shop !== 'Skins') t.innerHTML = ''; for (const e of L) { e.style.cssText = e.getAttribute('role') === 'status' ? 'font-weight:800;color:#ffd23a' : ''; t.appendChild(e); } }
    const q = F.querySelector('.mbar'); if (q) { const h = F.firstChild; h.style.flexWrap = 'nowrap'; h.style.whiteSpace = 'nowrap'; h.appendChild(q); }
    const c = F.querySelector('[data-bench]'), b = c && F.querySelector('.vbuy'); if (!b) return; let r = b.parentNode; if (r === F) { r = E('div', 'display:flex;gap:6px', null, F); r.appendChild(b); } c.style.cssText += ';width:auto;flex:none;margin:0'; r.insertBefore(c, b);
  }
  function shelves(GU, E, BT) {
    PT = window.PARTS;                                                                   // it is loaded after this file
    const goto = (k) => { closeBench(); shop = k; GU.at = ''; if (lscr !== 'market') go2('market'); else gDraw(); }; rail(GU, E, SHOP, shop, goto);
    if (shop === 'Mythic' && window.HANDS) HANDS.stage(''); if (shop === 'Mythic' && window.MYTHPAGE) return MYTHPAGE.page({ GU, E, LEFT, gem, sel, msg, clunk, set: (id, m) => { sel = id; msg = m || ''; gDraw(); } });
    const W = 'min(400px,48%)', d = SK.deal(), ds = SK.of(d.id), P0 = E('div', A + `position:absolute;right:calc(12px + var(--r));top:calc(56px + var(--t));bottom:calc(56px + var(--b));width:${W};box-sizing:border-box;display:flex;flex-direction:column;background:#121314e0;border:1px solid #fff2;border-radius:10px;overflow:hidden`, null, GU);
    const HD = E('div', 'padding:8px 8px 0', null, P0), P = E('div', 'touch-action:pan-y;flex:1 1 0;min-height:0;overflow-y:auto;padding:8px', null, P0), grid = (w) => E('div', `display:grid;grid-template-columns:repeat(auto-fill,minmax(${w}px,1fr));gap:7px`, null, P), foot = () => { const f = E('div', 'padding:8px 10px;border-top:1px solid #fff2;background:#1a1b1e', null, P0); f.className = 'mft'; return f; }; P0.className = 'mpn';
    const say = (t) => E('div', `position:absolute;left:${LEFT};top:calc(60px + var(--t));max-width:calc(52% - 150px);font-size:12px;line-height:1.35;text-shadow:0 1px 6px #000`, t, GU).className = 'msay';
    P.dataset.keep = shop; if (window.HANDS && shop !== 'Hands') HANDS.stage('');
    if (shop === 'Hands') return window.HANDS && hands(E, { grid, foot, say });
    if (shop === 'Offers') return window.OFFERS && OFFERS.shelf({ E, P, foot, say, gem, A, sel, msg, set: (id, m) => { sel = id; msg = m || ''; gDraw(); } });
    if (shop === 'Cars') return cars(E, BT, { P, grid, foot, say });
    if (shop === 'Outfits') return window.SUITS && outfits(E, { grid, foot, say });
    if (shop === 'Weapons' || shop === 'Skills') {
      const gun = shop === 'Weapons', id = pickOf(gun); if (gun && slot && benchOf === id) { AR.show(id); return bench(E, id, NM(id), { grid, foot, say }); } closeBench(); const g = grid(108); for (const q of known(gun)) card2(E, q, q === id, g, 'width:100%;height:' + (gun ? 72 : 66) + 'px'); detail(E, BT, id, foot()); if (gun) AR.show(id); say(gun ? 'For the arena and Gun Race. Buy once, use on any car.' : 'For the arena. Every car comes with one. Buy more and use them on any car.'); return;
    }
    if (shop === 'Upgrades') {
      const lv = (k) => Math.max(0, Math.min(3, k | 0)), head = (t, q) => { E('div', 'font-size:14px;font-weight:900;font-style:italic', t, P); E('div', 'font-size:11px;opacity:.8;margin-bottom:4px', q, P); };
      const row = (key, n, line, l, cost, fn) => { const r = E('div', 'display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid #fff2', null, P), t = E('div', 'flex:1;min-width:0', null, r), h = E('div', 'display:flex;align-items:center;gap:8px;font-size:13px;font-weight:800', n, t), p = E('div', 'display:flex;gap:3px', null, h); for (let i = 0; i < 3; i++) E('div', `width:18px;height:4px;border-radius:2px;background:${i < l ? '#fff' : '#fff3'}`, null, p); E('div', 'font-size:11.5px;line-height:1.3;opacity:.85;margin-top:2px', line, t);
        const b = E('button', BT('padding:8px 10px;min-height:36px;font-weight:800;min-width:72px;' + (l >= 3 ? 'opacity:.7' : credits >= cost ? 'background:#d6201f;border-color:#d6201f' : 'background:#3c3f45')), l >= 3 ? 'MAX' : cost.toLocaleString(), r); b.dataset.up = key; b.onclick = () => { if (l >= 3) return; try { audio(); } catch (e) {} fn(); }; };
      const C3 = [1500, 3000, 5000], WHAT = { engine: 'More power in every gear.', transmission: 'Changes gear faster.', brakes: 'Stops sooner.', suspension: 'Steadier in fast corners.', tyres: 'More grip everywhere.', aero: 'Holds the road better at speed.', weight: '45 kg lighter each time.', nitro: 'A stronger push.' };
      head('For racing', `Fitted to your ${CN[curCar]}`); for (const k in UP) if (k !== 'skill') row(k, k[0].toUpperCase() + k.slice(1), WHAT[k] || '', lv(UP[k]), C3[lv(UP[k])], () => buyPart(k));
      const GR = arena.GEAR, own = arena.gearOf(), l = lv(UP.skill), id = AR.skill(); E('div', 'height:12px', null, P); head('For the arena', '');
      for (const k in GR) row(k, GR[k].n[0] + GR[k].n.slice(1).toLowerCase(), own[k] < 3 ? `${GR[k].fx(own[k])}. Next: ${GR[k].fx(own[k] + 1)}` : GR[k].fx(3), own[k], arena.GCOST[own[k]], () => { if (arena.buyGear(k)) { geared = true; note = `${GR[k].n[0] + GR[k].n.slice(1).toLowerCase()} fitted. ${GR[k].fx(own[k] + 1)}.`; arena.mountGear(k); } else note = 'Not enough coins. ' + pays; gDraw(); });
      row('skill', 'Skill power', l < 3 ? `Now: ${arena.SKUP[id](l)}. Next: ${arena.SKUP[id](l + 1)}` : arena.SKUP[id](3), l, C3[l], () => { if (arena.buyGear('skill')) { note = skillUp.note(l + 1); clunk(); } else note = 'Not enough coins. ' + pays; gDraw(); });
      if (note) { const F = foot(); E('div', 'font-size:12px;line-height:1.35', note[0].toUpperCase() + note.slice(1), F).setAttribute('role', 'status'); } return;
    }
    if (shop !== 'Skins') {
      const g = E('div', 'display:grid;grid-template-columns:repeat(2,1fr);gap:8px', null, P), Dv = window.DRIVERS; if (!Dv) return; const go = (k, v) => () => { go2('drivers'); LOCKER.show(k, v); };
      const h2 = (t) => E('div', 'grid-column:1/-1;font-size:14px;font-weight:900;font-style:italic;margin-top:4px', t, g); h2('Riftborn'); for (const c of Dv.CAST) { const has = Dv.me.own.includes(c.id), f = LOCKER.FACES[c.id], b = E('button', `position:relative;overflow:hidden;height:96px;border-radius:9px;border:2px solid #ffffff2a;padding:8px;text-align:left;color:#fff;background:#2b2d31 ${f ? `url(${f}) right 20%/54% auto no-repeat` : ''}`, null, g); const t = E('div', 'position:absolute;left:8px;top:7px;width:50%', null, b); E('div', 'font-size:15px;font-weight:900;font-style:italic', c.name, t); E('div', 'font-size:11px;line-height:1.25;opacity:.9;margin-top:2px', c.perk, t); E('div', 'position:absolute;left:8px;bottom:7px;font-size:12px;font-weight:800;background:' + (has ? '#2c7a4b' : '#0d0e10d9') + ';border-radius:5px;padding:3px 7px', '', b).innerHTML = has ? 'Hired' : c.cur === 'gems' ? gem(c.price) : c.price.toLocaleString(); b.onclick = go('driver', c.id); }
      h2('Helmets'); Dv.HELM.forEach((h, i) => { const has = i <= Dv.me.lvl, b = E('button', 'position:relative;min-height:96px;border-radius:9px;border:2px solid #ffffff2a;padding:8px 8px 34px;text-align:left;color:#fff;background:#2b2d31', null, g); E('div', 'font-size:14px;font-weight:900;font-style:italic', h.n, b); E('div', 'font-size:11px;line-height:1.3;opacity:.9;margin-top:2px', h.d, b); E('div', 'position:absolute;left:8px;bottom:7px;font-size:12px;font-weight:800;background:' + (has ? '#2c7a4b' : '#0d0e10d9') + ';border-radius:5px;padding:3px 7px', has ? 'Owned' : h.price.toLocaleString(), b); b.onclick = go('helmet', i); });
       return;
    }
    const F = E('div', 'display:flex;gap:5px', null, HD); for (const [k, n] of [['all', 'All'], ...Object.entries(T).map(([k, v]) => [k, v[0]])]) E('button', BT('flex:1;padding:6px 2px;font-size:11.5px;font-weight:700;' + (tier === k ? 'background:#fff;color:#121314;border-color:#fff' : '')), n, F).onclick = () => { tier = k; GU.at = ''; gDraw(); };
    const g = grid(108), list = SK.LIST.filter((s) => tier === 'all' || s.tier === tier).sort((a, b) => (b.id === d.id) - (a.id === d.id) || SK.own(a.id) - SK.own(b.id)), id = sel && SK.of(sel) ? sel : SK.trying && SK.of(SK.trying) ? SK.trying : d.id, s = SK.of(id);
    for (const q of list) card(E, q.id, q.id === id, g, 'width:100%;height:72px'); if (SK.trying == null && id !== SK.worn()) queueMicrotask(() => { if (lscr === 'market' && shop === 'Skins' && garage) SK.look(id); });
    const has = SK.own(id), p = SK.price(id), B = foot(), top = E('div', 'display:flex;align-items:baseline;gap:8px;flex-wrap:wrap', null, B); E('div', 'font-size:18px;font-weight:900;font-style:italic;line-height:1.1', s.name, top); tag(E, s, top); E('div', 'font-size:12px;line-height:1.3;margin:2px 0 7px;opacity:.9', msg || s.line, B); { const e = B.lastChild; e.className = 'mln'; e.setAttribute('role', msg ? 'status' : 'note'); }
    const b = E('button', '', '', B); b.className = 'vbuy'; if (!has && s.price) { b.className = 'vbuy r'; b.innerHTML = `BUY  ${p < s.price ? `<s style="opacity:.7;font-weight:600">${s.price.toLocaleString()}</s> ` : ''}${s.cur === 'gems' ? gem(p).replace(/var\(--gem[^)]*\)/g, '#fff') : p.toLocaleString() + ' COINS'}`; if (WALLET.have(s.cur) < p) b.style.background = '#5b5c63'; b.onclick = () => buy(id); } else if (!has) gift(b, id, 'vbuy'); else if (SK.worn() === id) { b.textContent = 'EQUIPPED'; b.disabled = true; } else { b.textContent = 'EQUIP'; b.onclick = () => { wear(id); msg = `On your ${CN[curCar]} now.`; gDraw(); }; }
    const h = 23 - new Date().getHours(), m = 59 - new Date().getMinutes(); say(`Today: ${ds.name} 30% off, ${h ? h + ' h ' : ''}${m} min left`);
  }
  // The list in the Market keeps its place when it is drawn again (gDraw only looks after its own children).
  const g0 = gDraw; gDraw = function () { const o = GU.querySelector('[data-keep]'), at = o && [o.dataset.keep + tier, o.scrollTop], r = g0.apply(this, arguments); if (at && at[1]) { const n = GU.querySelector('[data-keep]'); if (n && n.dataset.keep + tier === at[0]) n.scrollTop = at[1]; } return r; };

  const u0 = ui; ui = function () { if (!(garage && (lscr === 'garage' || lscr === 'market'))) leave(); return u0.apply(this, arguments); };
  window.VAULT = { avatars(id) { leave(); gtab = 'Avatars'; sel = id || ''; go2('garage'); reveal(); }, vault, market, cats, tap, buy, pic, gunPic, wear, icon, gem, clunk, name: NM,
    /** Which picture the camera should make. */
    get shot() { return lscr === 'garage' ? gtab : shop === 'Weapons' ? 'Guns' : shop === 'Upgrades' ? 'Parts' : shop === 'Mythic' ? 'Mythic' : shop === 'Offers' ? 'Offers' : 'Market'; },
    /** The Market, open at one thing or one kind of thing. */
    open(id, kind = 'Skins') { leave(); if (kind === 'Helmets') kind = 'Drivers'; if (kind === 'Skins' && MY.of(id)) kind = 'Mythic'; shop = kind; tier = 'all'; go2('market'); if (!id) return; if (kind === 'Mythic' || kind === 'Cars') { sel = id; gDraw(); } else if (kind === 'Skins') tap(id); else { sel = id; gDraw(); } reveal(); }, get sel() { return sel; } };
})();
