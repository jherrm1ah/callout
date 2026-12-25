// The Drivers screen: pick or buy a driver, choose what they wear, upgrade the helmet, choose its colours.
// Uses the garage's stage (at y = 200) and the menu's credits. Exposes window.LOCKER {draw, close}.
(() => {
  if (typeof THREE === 'undefined' || typeof garageCam !== 'function' || !window.DRIVERS) return;
  const X = THREE, D = DRIVERS, me = D.me, AT = new X.Vector3(1.0, 200, 3.75), HAT = new X.Vector3(-.15, 201.02, 4.35);
  const FACES = window.DRV.faces;
  let tab = 'driver', pv = null, lvl = null, shown = null, rot = 0, ls = 0, t = 0, msg = '', k = 0;
  const stage = new X.Group(); stage.visible = false; stage.userData.garage = 1; S.add(stage);
  // A lit plinth for the helmet and a soft contact shadow for the driver.
  const plinth = new X.Group(), pm = new X.MeshStandardMaterial({ color: 0x0c0d10, roughness: .35, metalness: .5 }), gm = new X.MeshStandardMaterial({ color: 0, emissive: 0x5fe9ff, emissiveIntensity: 1.6 });
  { const a = new X.Mesh(new X.CylinderGeometry(.17, .21, .84, 48), pm); a.position.y = .42; a.castShadow = a.receiveShadow = true; plinth.add(a); const b = new X.Mesh(new X.TorusGeometry(.172, .005, 8, 64).rotateX(Math.PI / 2), gm); b.position.y = .842; plinth.add(b); plinth.position.set(HAT.x, 200, HAT.z); stage.add(plinth); }
  let hel = null, hk = '', rel = null, real = null, asked = '', bad = ''; const W = () => window.SUITS, standing = () => tab !== 'helmet';
  const drop = (o) => { if (!o) return; if (o.parent) o.parent.remove(o); o.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); };
  /** The outfit as it is on foot in Riftfall, in place of the figure and the picture; false while its model is on the way. */
  function armour(o, id) {
    const key = o && window.ARMOUR && ARMOUR.has(o) ? [o, id, !!(window.PEOPLE && PEOPLE.on)].join() : '';
    if (real && (real.userData.key !== key || !real.userData.mine())) { real.parent.remove(real); const h = real.getObjectByName('driver-head'); if (h) h.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); real = null; }
    if (!key) { asked = ''; return false; } if (asked !== o) { asked = o; ARMOUR.get(o); }                     // asks once: without a connection the picture stays
    if (!real) { if (bad === key) return false; try { real = ARMOUR.make(o, id, null); } catch (e) { bad = key; console.warn('armour', e); } if (!real) return false; real.userData.key = key; real.position.copy(AT); stage.add(real); } return true;
  }
  function pose() {
    const id = pv || me.sel, L = lvl == null ? me.lvl : lvl, q = W() ? W().cur() : null, want = [id, tab, L, me.shell, me.glow, q ? q.id : ''].join();
    if (shown && (shown.id !== id || !shown.real && window.PEOPLE && PEOPLE.on)) { if (shown.id !== id && window.PEOPLE) PEOPLE.rest(shown.id); stage.remove(shown.g); shown = null; }
    if (!shown) { shown = D.figure(id); stage.add(shown.g); rot = 0; }
    shown.g.position.copy(AT); shown.dress(q);
    // An outfit stands around the driver's own head; the plain body waits behind it until the picture is there.
    const o = q && q.kind === 'outfit' ? q.id : ''; if (rel && (rel.userData.relief !== o || rel.parent !== shown.g)) { rel.parent.remove(rel); rel = null; } if (o && !rel) { rel = W().relief(q, shown); shown.g.add(rel); }
    shown.g.visible = !armour(o, id); const full = !!rel && rel.children.length > 0; for (const p of shown.parts) p.visible = !full;
    if (want !== hk) {
      hk = want; drop(hel); hel = D.buildHelmet(D.of(id), L, D.shell, D.glow); gm.emissive.set(D.glow);
      if (standing()) { hel.visible = !o; const w = shown.J.wristL; hel.position.set(w.x - .075, w.y + .045, w.z + .02); hel.rotation.set(.1, .5, 0); shown.g.add(hel); }
      else { hel.visible = true; hel.position.set(HAT.x, HAT.y, HAT.z); stage.add(hel); }
    }
    plinth.visible = tab === 'helmet';
  }
  /** Behind the loading screen: the driver in use, so the first visit opens at once. */
  const prep = () => { const P = window.PEOPLE; if (P && !P.on) return void P.get().then(() => { if (!shown) prep(); }); try { pose(); } catch (e) { console.warn('driver', e); } };
  const on = () => garage && lscr === 'drivers', gc = garageCam;
  garageCam = function (dt) {
    gc(dt); const a = on(); if (stage.visible !== a) { stage.visible = a; if (!a) { pv = null; lvl = null; msg = ''; if (W()) W().try(null); } }
    if (!a) return;
    pose(); t += dt; if (drag) rot += ls - spin; ls = spin; for (const o of glass) o.visible = true;
    const h = tab === 'helmet'; k += ((h ? 1 : 0) - k) * Math.min(1, dt * 6);
    if (rel && !real) rot = Math.max(-.62, Math.min(.8, rot)); if (real) real.userData.tick(Math.min(dt, .05), 0); (real || shown.g).rotation.y = -.12 + (h ? 0 : rot) + Math.sin(t * .6) * .025; if (h && hel) { if (!drag) rot += dt * .35; hel.rotation.set(0, rot, 0); }
    // The panel covers the left of the screen, so the subject sits right of centre.
    const as = innerWidth > innerHeight ? innerWidth / innerHeight : innerHeight / innerWidth, y = shown.y, A = new X.Vector3(AT.x - .25, 200 + y * .60, AT.z + 4.3), B = new X.Vector3(AT.x - .22 * as / 1.8, 200 + y * .425, AT.z), C = new X.Vector3(HAT.x - .08, HAT.y + .10, HAT.z + 1.15), E = new X.Vector3(HAT.x - .08, HAT.y - .02, HAT.z);
    cam.position.lerpVectors(A, C, k); cam.lookAt(B.lerp(E, k)); cam.fov = 32 - k; cam.near = .05; cam.updateProjectionMatrix(); sky.position.copy(cam.position);
  };
  const spend = (n, cur = 'coins') => { if (WALLET.have(cur) < n) { msg = WALLET.short(n - WALLET.have(cur), cur); return false; } WALLET.take(cur, n, 'driver'); msg = ''; try { if (window.GEAR && GEAR.clunk) GEAR.clunk(); } catch (e) {} return true; };
  const redraw = () => gDraw();
  /** What they wear: the team's suit, the player's own five race suits, and outfits from the Market. */
  function suits(GU, E, A, ACC, pan, act) {
    const S1 = W(), M = window.MARKETDATA, q = S1.cur(), id = q ? q.id : '', has = !id || S1.own(id), five = S1.mine(), tier = (k) => { for (let t = 1; t <= M.SEASON.tiers; t++) if ((M.reward(t) || {}).suit === five.indexOf(k) + 1) return t; return 0; };
    E('div', 'font-size:11px;letter-spacing:2px;opacity:.85', !q ? 'TEAM SUIT' : q.kind === 'race' ? 'RACE SUIT' : `${q.rank.toUpperCase()} OUTFIT`, pan); E('div', 'font-size:28px;font-weight:900;font-style:italic;line-height:1.05', q ? q.name : 'Team colours', pan);
    E('div', 'font-size:12px;margin:6px 0 0;line-height:1.35', !q ? 'The suit your Riftborn came with.' : q.kind === 'race' ? has ? 'Yours. Every Riftborn has five of the 25 race suits, and yours differ from most others.' : `Free on the season’s row, at tier ${tier(id)}. You have five of your own out of 25.` : has ? 'Yours.' : 'From the Market.', pan);
    if (has) S1.st.on === id ? act('WEARING IT', '#2c7a4b', null, 'suit') : act('WEAR IT', '#fff;color:#121314', () => { S1.wear(id); if (window.VAULT) VAULT.clunk(); redraw(); }, 'suit'); else if (q.kind === 'race') act('SEE THE SEASON', '#d6201f', () => { S1.try(null); if (window.SEASON) SEASON.open(); }, 'suit');
    else act('', WALLET.have(q.cur) >= q.price ? '#d6201f' : '#5b5c63', () => { const lack = S1.buy(id); if (lack > 0) msg = WALLET.short(lack, q.cur); else if (!lack) { S1.wear(id); msg = ''; if (window.VAULT) VAULT.clunk(); } redraw(); }, 'suit').innerHTML = `BUY &nbsp;${WALLET.cost(q.price, q.cur).replace(/var\(--gem[^)]*\)/g, '#fff')}`;
    const row = E('div', A + 'touch-action:pan-x;position:absolute;left:calc(124px + var(--l));right:calc(14px + var(--r));bottom:calc(54px + var(--b));height:82px;display:flex;gap:7px;overflow-x:auto', null, GU), L = [null, ...five.map(S1.D.of), ...S1.D.OUTFITS.filter((o) => S1.own(o.id) || o.id === id)];
    for (const o of L) {
      const k = o ? o.id : '', mine = !k || S1.own(k), b = E('button', A + `flex:0 0 76px;position:relative;overflow:hidden;border-radius:10px;padding:0;color:#fff;border:2px solid ${k === id ? ACC : '#fff3'};${o ? S1.css(k).replace('500% 500%', '500% auto') : 'background:#2b2d31'}`, null, row); b.dataset.lk = 'su-' + k; b.setAttribute('aria-label', o ? o.name : 'Team colours');
      if (!o) { const d = D.of(pv || me.sel).suit, h = (c) => '#' + new X.Color(c).getHexString(); E('span', `position:absolute;left:50%;top:9px;width:30px;height:34px;margin-left:-15px;border-radius:5px;background:linear-gradient(90deg,${h(d.b)} 24%,${h(d.a)} 24% 76%,${h(d.b)} 76%);box-shadow:inset 0 -5px ${h(d.c)}`, null, b); }
      if (!mine) E('span', 'position:absolute;inset:0;background:#0d0e1080', null, b);
      E('b', 'position:absolute;left:0;right:0;bottom:0;padding:12px 3px 4px;font:800 11px/1.1 Inter,system-ui,sans-serif;background:linear-gradient(#0000,#000d)', '', b).innerHTML = `${o ? o.name : 'Team'}${S1.st.on === k ? '<br><span style="color:#7be3a2">Wearing</span>' : !mine && o.kind === 'race' ? `<br>Tier ${tier(k)}` : ''}`; b.onclick = () => { S1.try(k); msg = ''; redraw(); };
    }
    const more = E('button', A + 'flex:0 0 92px;border-radius:10px;border:2px solid #fff3;background:#d6201f;color:#fff;font:800 12px/1.2 Inter,system-ui,sans-serif;padding:6px', '25 outfits in the Market', row); more.dataset.lk = 'su-more'; more.onclick = () => { S1.try(null); VAULT.open('', 'Outfits'); }; const on = row.querySelector(`[data-lk="su-${id}"]`); if (on) row.scrollLeft = on.offsetLeft - row.clientWidth / 2;
  }
  function draw(GU, E, BT, ACC) {
    const A = 'pointer-events:auto;', id = pv || me.sel, d = D.of(id), own = me.own.includes(id), L0 = lvl == null ? me.lvl : lvl;
    const pan = E('div', A + 'touch-action:pan-y;position:absolute;left:calc(124px + var(--l));top:calc(56px + var(--t));bottom:calc(' + (standing() ? 142 : 56) + 'px + var(--b));width:min(280px,36%);overflow-y:auto;text-shadow:0 1px 6px #000', null, GU);
    if (window.VAULT) VAULT.cats(GU, E, 'Drivers');
    const tabs = E('div', 'display:flex;gap:6px;margin-bottom:8px', null, pan);
    for (const [q, n] of [['driver', 'RIFTBORN'], ...(W() ? [['suit', 'SUIT']] : []), ['helmet', 'HELMET']]) { const b = E('button', A + BT('font-weight:800;' + (tab === q ? `background:#fff;color:#121314;border-color:#fff` : '')), n, tabs); b.dataset.lk = 'tab-' + q; b.onclick = () => { tab = q; if (W()) W().try(null); lvl = null; rot = 0; msg = ''; redraw(); }; }
    const act = (txt, bg, fn, key) => { const b = E('button', A + `border:0;border-radius:8px;padding:10px 18px;margin-top:8px;font-weight:900;font-size:13px;letter-spacing:.5px;color:#fff;${standing() ? 'position:absolute;right:calc(14px + var(--r));bottom:calc(146px + var(--b));' : ''}background:${bg}`, txt, standing() ? GU : pan); b.dataset.lk = key; if (fn) b.onclick = fn; else b.disabled = true; return b; };
    if (tab === 'driver') {
      E('div', 'font-size:11px;letter-spacing:2px;opacity:.85', d.tag.toUpperCase(), pan); E('div', 'font-size:28px;font-weight:900;font-style:italic;line-height:1.05', d.full, pan);
      E('div', 'font-size:12px;opacity:.85;margin:4px 0 8px', d.line, pan);
      const p = E('div', 'background:#121314d0;border-radius:8px;padding:8px 10px', null, pan); E('div', 'font-size:12px;font-weight:800;color:#fff', d.perk, p); E('div', 'font-size:12px', d.does, p);
      if (me.sel === id) act('DRIVING FOR YOU', '#2c7a4b', null, 'sel'); else if (own) act('SELECT', '#fff;color:#121314', () => { me.sel = id; D.save(); redraw(); }, 'sel');
      else act('', WALLET.have(d.cur || 'coins') >= d.price ? '#d6201f' : '#5b5c63', () => { if (spend(d.price, d.cur)) { me.own.push(id); me.sel = id; D.save(); redraw(); if (window.HOP) HOP.play(id, null, true); return; } redraw(); }, 'buy').innerHTML = `HIRE FOR &nbsp;${WALLET.cost(d.price, d.cur).replace(/var\(--gem[^)]*\)/g, '#fff')}`;
      if (own && window.HOP) { const b = E('button', A + 'position:absolute;right:calc(14px + var(--r));bottom:calc(196px + var(--b));border-radius:8px;padding:10px 18px;font-weight:900;font-size:13px;letter-spacing:.5px;color:#fff;background:#1b1c1fd9;border:1px solid #ffffff59', 'ON THE CAR', GU); b.dataset.lk = 'hop'; b.onclick = () => HOP.play(id); }
      const row = E('div', A + 'touch-action:pan-x;position:absolute;left:calc(124px + var(--l));right:calc(14px + var(--r));bottom:calc(54px + var(--b));height:82px;display:flex;gap:8px;overflow-x:auto', null, GU);
      for (const c of D.CAST) {
        const has = me.own.includes(c.id), b = E('button', A + `flex:1 0 96px;max-width:170px;position:relative;overflow:hidden;border-radius:10px;padding:0;text-align:left;color:#fff;border:2px solid ${c.id === id ? ACC : '#fff3'};background:#252628 ${FACES[c.id] ? `url(${FACES[c.id]}) right 22%/62% auto no-repeat` : ''}`, null, row); b.dataset.lk = 'd-' + c.id;
        const f = E('div', 'position:absolute;inset:0;background:linear-gradient(90deg,#121314ee 30%,#12131400 75%);padding:8px;display:flex;flex-direction:column;justify-content:space-between', null, b); E('div', 'font-weight:900;font-style:italic;font-size:15px', c.name, f);
        E('div', `font-size:11px;font-weight:800;color:${me.sel === c.id ? '#7be3a2' : '#fff'}`, '', f).innerHTML = me.sel === c.id ? 'Driving' : has ? 'Hired' : c.cur === 'gems' ? WALLET.cost(c.price, 'gems') : c.price.toLocaleString(); b.onclick = () => { pv = c.id; msg = ''; redraw(); };
      }
    } else if (tab === 'suit') suits(GU, E, A, ACC, pan, act);
    else {
      D.HELM.forEach((h, i) => {
        const b = E('button', A + `display:block;width:100%;text-align:left;color:#fff;border-radius:8px;padding:7px 10px;margin-bottom:6px;border:2px solid ${i === L0 ? ACC : '#fff2'};background:#121314d0`, null, pan); b.dataset.lk = 'h-' + i; const r = E('div', 'display:flex;justify-content:space-between;font-size:13px;font-weight:800', null, b); E('span', '', h.n, r); E('span', `font-size:11px;color:${i <= me.lvl ? '#7be3a2' : '#fff'}`, i === me.lvl ? 'Wearing' : i < me.lvl ? 'Owned' : h.price.toLocaleString(), r); E('div', 'font-size:11px;opacity:.85;margin-top:2px', h.d, b); b.onclick = () => { lvl = i; msg = ''; redraw(); };
      });
      const n = me.lvl + 1; if (n < D.HELM.length) { const h = D.HELM[n]; act(`UPGRADE TO ${h.n.toUpperCase()}: ${h.price.toLocaleString()}`, credits >= h.price ? '#fff;color:#121314' : '#5b5c63', () => { if (spend(h.price)) { me.lvl = n; lvl = null; D.save(); } redraw(); }, 'up'); } else act('TOP HELMET', '#2c7a4b', null, 'up');
      const R0 = E('div', 'position:absolute;right:calc(14px + var(--r));top:calc(60px + var(--t));width:142px;text-shadow:0 1px 6px #000', null, GU);
      const sw = (title, list, cur, set, key) => { E('div', 'font-size:11px;font-weight:800;margin:0 0 6px', title, R0); const g = E('div', 'display:grid;grid-template-columns:repeat(4,30px);gap:6px;margin-bottom:14px', null, R0); list.forEach(([nm, c], i) => { const b = E('button', A + `width:30px;height:30px;border-radius:50%;padding:0;border:3px solid ${i === cur ? '#fff' : '#fff3'};background:${c == null ? `linear-gradient(135deg,#${new X.Color(d.suit.a).getHexString()} 50%,#${new X.Color(d.suit.b).getHexString()} 50%)` : typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c}`, null, g); b.title = nm; b.setAttribute('aria-label', nm); b.dataset.lk = key + i; b.onclick = () => { set(i); D.save(); redraw(); }; }); };
      sw('Display colour', D.GLOW, me.glow, (i) => me.glow = i, 'g-'); sw('Helmet colour', D.SHELL, me.shell, (i) => me.shell = i, 's-');
    }
    if (msg) { const m = E('div', 'margin-top:8px;font-size:12px;color:#fff', msg, pan); m.setAttribute('role', 'status'); }
  }
  window.LOCKER = { prep, draw, FACES, stage, show(k, v) { tab = k; msg = ''; if (W()) W().try(k === 'suit' && v ? v : null); pv = k === 'driver' ? v : null; lvl = k === 'helmet' ? v : null; rot = 0; gDraw(); }, get tab() { return tab; } };
})();
