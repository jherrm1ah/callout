// The Drivers screen: pick or buy a driver, upgrade the helmet, choose its colours.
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
  let hel = null, hk = '';
  const drop = (o) => { if (!o) return; if (o.parent) o.parent.remove(o); o.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); };
  function pose() {
    const id = pv || me.sel, L = lvl == null ? me.lvl : lvl, want = [id, tab, L, me.shell, me.glow].join();
    if (shown && shown.id !== id) { stage.remove(shown.g); shown = null; }
    if (!shown) { shown = D.figure(id); stage.add(shown.g); rot = 0; }
    shown.g.position.copy(AT);
    if (want !== hk) {
      hk = want; drop(hel); hel = D.buildHelmet(D.of(id), L, D.shell, D.glow); gm.emissive.set(D.glow);
      if (tab === 'driver') { const w = shown.J.wristL; hel.position.set(w.x - .075, w.y + .045, w.z + .02); hel.rotation.set(.1, .5, 0); shown.g.add(hel); }
      else { hel.position.set(HAT.x, HAT.y, HAT.z); stage.add(hel); }
    }
    plinth.visible = tab === 'helmet';
  }
  /** Behind the loading screen: the driver in use, so the first visit opens at once. */
  const prep = () => { try { pose(); } catch (e) { console.warn('driver', e); } };
  const on = () => garage && lscr === 'drivers', gc = garageCam;
  garageCam = function (dt) {
    gc(dt); const a = on(); if (stage.visible !== a) { stage.visible = a; if (!a) { pv = null; lvl = null; msg = ''; } }
    if (!a) return;
    pose(); t += dt; if (drag) rot += ls - spin; ls = spin; for (const o of glass) o.visible = true;
    const h = tab === 'helmet'; k += ((h ? 1 : 0) - k) * Math.min(1, dt * 6);
    shown.g.rotation.y = -.12 + (h ? 0 : rot) + Math.sin(t * .6) * .025; if (h && hel) { if (!drag) rot += dt * .35; hel.rotation.set(0, rot, 0); }
    // The panel covers the left of the screen, so the subject sits right of centre.
    const as = innerWidth > innerHeight ? innerWidth / innerHeight : innerHeight / innerWidth, y = shown.y, A = new X.Vector3(AT.x - .25, 200 + y * .60, AT.z + 4.3), B = new X.Vector3(AT.x - .22 * as / 1.8, 200 + y * .425, AT.z), C = new X.Vector3(HAT.x - .02, HAT.y + .10, HAT.z + 1.15), E = new X.Vector3(HAT.x - .02, HAT.y - .02, HAT.z);
    cam.position.lerpVectors(A, C, k); cam.lookAt(B.lerp(E, k)); cam.fov = 32 - k; cam.near = .05; cam.updateProjectionMatrix(); sky.position.copy(cam.position);
  };
  const spend = (n) => { if (credits < n) { msg = `You need ${(n - credits).toLocaleString()} more credits. Races and battles pay them.`; return false; } credits -= n; save('apex-credits', credits); msg = ''; try { if (window.GEAR && GEAR.clunk) GEAR.clunk(); } catch (e) {} return true; };
  const redraw = () => gDraw();
  function draw(GU, E, BT, ACC) {
    const A = 'pointer-events:auto;', id = pv || me.sel, d = D.of(id), own = me.own.includes(id), L0 = lvl == null ? me.lvl : lvl;
    const pan = E('div', A + 'touch-action:pan-y;position:absolute;left:calc(14px + var(--l));top:calc(56px + var(--t));bottom:calc(' + (tab === 'driver' ? 142 : 56) + 'px + var(--b));width:min(300px,42%);overflow-y:auto;text-shadow:0 1px 6px #000', null, GU);
    const tabs = E('div', 'display:flex;gap:6px;margin-bottom:8px', null, pan);
    for (const [q, n] of [['driver', 'DRIVER'], ['helmet', 'HELMET']]) { const b = E('button', A + BT('font-weight:800;' + (tab === q ? `background:#fff;color:#0b1220;border-color:#fff` : '')), n, tabs); b.dataset.lk = 'tab-' + q; b.onclick = () => { tab = q; lvl = null; rot = 0; msg = ''; redraw(); }; }
    const act = (txt, bg, fn, key) => { const b = E('button', A + `border:0;border-radius:8px;padding:10px 18px;margin-top:8px;font-weight:900;font-size:13px;letter-spacing:.5px;color:#fff;${tab === 'driver' ? 'position:absolute;right:calc(14px + var(--r));bottom:calc(146px + var(--b));' : ''}background:${bg}`, txt, tab === 'driver' ? GU : pan); b.dataset.lk = key; if (fn) b.onclick = fn; else b.disabled = true; return b; };
    if (tab === 'driver') {
      E('div', 'font-size:11px;letter-spacing:2px;opacity:.85', d.tag.toUpperCase(), pan); E('div', 'font-size:28px;font-weight:900;font-style:italic;line-height:1.05', d.full, pan);
      E('div', 'font-size:12px;opacity:.85;margin:4px 0 8px', d.line, pan);
      const p = E('div', 'background:#0b1220d0;border-radius:8px;padding:8px 10px', null, pan); E('div', 'font-size:12px;font-weight:800;color:#fff', d.perk, p); E('div', 'font-size:12px', d.does, p);
      if (me.sel === id) act('DRIVING FOR YOU', '#2c7a4b', null, 'sel'); else if (own) act('SELECT', '#fff;color:#0b1220', () => { me.sel = id; D.save(); redraw(); }, 'sel');
      else act(`HIRE FOR ${d.price.toLocaleString()}`, credits >= d.price ? '#fff;color:#0b1220' : '#555b66', () => { if (spend(d.price)) { me.own.push(id); me.sel = id; D.save(); } redraw(); }, 'buy');
      const row = E('div', A + 'touch-action:pan-x;position:absolute;left:calc(14px + var(--l));right:calc(14px + var(--r));bottom:calc(54px + var(--b));height:82px;display:flex;gap:8px;overflow-x:auto', null, GU);
      for (const c of D.CAST) {
        const has = me.own.includes(c.id), b = E('button', A + `flex:1 0 96px;max-width:170px;position:relative;overflow:hidden;border-radius:10px;padding:0;text-align:left;color:#fff;border:2px solid ${c.id === id ? ACC : '#fff3'};background:#18263c ${FACES[c.id] ? `url(${FACES[c.id]}) right 22%/62% auto no-repeat` : ''}`, null, row); b.dataset.lk = 'd-' + c.id;
        const f = E('div', 'position:absolute;inset:0;background:linear-gradient(90deg,#0b1220ee 30%,#0b122000 75%);padding:8px;display:flex;flex-direction:column;justify-content:space-between', null, b); E('div', 'font-weight:900;font-style:italic;font-size:15px', c.name, f);
        E('div', `font-size:11px;font-weight:800;color:${me.sel === c.id ? '#7be3a2' : has ? '#fff' : '#fff'}`, me.sel === c.id ? 'Driving' : has ? 'Hired' : c.price.toLocaleString(), f); b.onclick = () => { pv = c.id; msg = ''; redraw(); };
      }
    } else {
      D.HELM.forEach((h, i) => {
        const b = E('button', A + `display:block;width:100%;text-align:left;color:#fff;border-radius:8px;padding:7px 10px;margin-bottom:6px;border:2px solid ${i === L0 ? ACC : '#fff2'};background:#0b1220d0`, null, pan); b.dataset.lk = 'h-' + i; const r = E('div', 'display:flex;justify-content:space-between;font-size:13px;font-weight:800', null, b); E('span', '', h.n, r); E('span', `font-size:11px;color:${i <= me.lvl ? '#7be3a2' : '#fff'}`, i === me.lvl ? 'Wearing' : i < me.lvl ? 'Owned' : h.price.toLocaleString(), r); E('div', 'font-size:11px;opacity:.85;margin-top:2px', h.d, b); b.onclick = () => { lvl = i; msg = ''; redraw(); };
      });
      const n = me.lvl + 1; if (n < D.HELM.length) { const h = D.HELM[n]; act(`UPGRADE TO ${h.n.toUpperCase()}: ${h.price.toLocaleString()}`, credits >= h.price ? '#fff;color:#0b1220' : '#555b66', () => { if (spend(h.price)) { me.lvl = n; lvl = null; D.save(); } redraw(); }, 'up'); } else act('TOP HELMET', '#2c7a4b', null, 'up');
      const R0 = E('div', 'position:absolute;right:calc(14px + var(--r));top:calc(60px + var(--t));width:142px;text-shadow:0 1px 6px #000', null, GU);
      const sw = (title, list, cur, set, key) => { E('div', 'font-size:11px;font-weight:800;margin:0 0 6px', title, R0); const g = E('div', 'display:grid;grid-template-columns:repeat(4,30px);gap:6px;margin-bottom:14px', null, R0); list.forEach(([nm, c], i) => { const b = E('button', A + `width:30px;height:30px;border-radius:50%;padding:0;border:3px solid ${i === cur ? '#fff' : '#fff3'};background:${c == null ? `linear-gradient(135deg,#${new X.Color(d.suit.a).getHexString()} 50%,#${new X.Color(d.suit.b).getHexString()} 50%)` : typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c}`, null, g); b.title = nm; b.setAttribute('aria-label', nm); b.dataset.lk = key + i; b.onclick = () => { set(i); D.save(); redraw(); }; }); };
      sw('Display colour', D.GLOW, me.glow, (i) => me.glow = i, 'g-'); sw('Helmet colour', D.SHELL, me.shell, (i) => me.shell = i, 's-');
    }
    if (msg) { const m = E('div', 'margin-top:8px;font-size:12px;color:#fff', msg, pan); m.setAttribute('role', 'status'); }
  }
  /** Store cards for what is still to buy: the next helmet, then the drivers not hired yet. Each opens its own page here. */
  function shop(W, E, A, ACC) {
    const card = (kind, name, line, price, face, go) => {
      const c = E('button', A + `flex:0 0 200px;border-radius:12px;padding:12px;display:flex;flex-direction:column;justify-content:space-between;text-align:left;color:#fff;border:1px solid #fff2;background:${face ? `linear-gradient(90deg,#12203af0 35%,#12203a30),url(${face}) right 20%/72% auto no-repeat,` : 'linear-gradient(160deg,#26456e,#12203a),'}#1b2f4d`, null, W), top = E('div', '', null, c);
      E('div', 'font-size:10px;letter-spacing:1.5px;opacity:.8', kind, top); E('div', 'font-size:16px;font-weight:900;font-style:italic', name.toUpperCase(), top); E('div', `font-size:11px;font-weight:400;opacity:.85;margin-top:4px;${face ? 'width:62%' : ''}`, line, top);
      E('div', `align-self:stretch;text-align:center;border-radius:8px;padding:9px;font-size:13px;font-weight:800;background:${credits >= price ? '#fff;color:#0b1220' : '#3a4659'}`, price.toLocaleString() + ' CR', c); c.onclick = go;
    };
    const h = D.HELM[me.lvl + 1]; if (h) card('HELMET', h.n, h.d, h.price, '', () => { tab = 'helmet'; lvl = me.lvl + 1; msg = ''; go2('drivers'); });
    for (const d of D.CAST) if (!me.own.includes(d.id)) card('DRIVER', d.name, d.does, d.price, FACES[d.id], () => { tab = 'driver'; pv = d.id; msg = ''; go2('drivers'); });
  }
  window.LOCKER = { prep, draw, shop, FACES, get tab() { return tab; } };
})();
