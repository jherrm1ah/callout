// The Drivers screen: pick or buy a driver, choose what they wear, upgrade the helmet.
// Laid out as a hero page: the pages down the left, a grid of cards, the driver large in the middle, who they are on the right.
// Uses the garage's stage (at y = 200) and the menu's credits. Exposes window.LOCKER {draw, close}.
(() => {
  if (typeof THREE === 'undefined' || typeof garageCam !== 'function' || !window.DRIVERS) return;
  const X = THREE, D = DRIVERS, me = D.me, AT = new X.Vector3(1.0, 200, 3.75), HAT = new X.Vector3(-.15, 201.02, 4.35);
  const FACES = window.DRV.faces;
  let tab = 'driver', pv = null, lvl = null, shown = null, rot = 0, ls = 0, t = 0, msg = '', k = 0, z = 1, lit = false;
  const stage = new X.Group(); stage.visible = false; stage.userData.garage = 1; S.add(stage);
  // A lit plinth for the helmet and a soft contact shadow for the driver.
  const plinth = new X.Group(), pm = new X.MeshStandardMaterial({ color: 0x0c0d10, roughness: .35, metalness: .5 }), gm = new X.MeshStandardMaterial({ color: 0, emissive: 0x5fe9ff, emissiveIntensity: 1.6 });
  { const a = new X.Mesh(new X.CylinderGeometry(.17, .21, .84, 48), pm); a.position.y = .42; a.castShadow = a.receiveShadow = true; plinth.add(a); const b = new X.Mesh(new X.TorusGeometry(.172, .005, 8, 64).rotateX(Math.PI / 2), gm); b.position.y = .842; plinth.add(b); plinth.position.set(HAT.x, 200, HAT.z); stage.add(plinth); }
  // A plain wall behind the driver, lit in the colour of their suit, so that nothing in the garage competes with them.
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const wt = new X.CanvasTexture(cv); wt.encoding = X.sRGBEncoding; const wall = new X.Mesh(new X.PlaneGeometry(16, 8), new X.MeshBasicMaterial({ map: wt, fog: false, toneMapped: false })); wall.position.set(AT.x, 201.2, AT.z - 1.05); stage.add(wall); let wk = '';
  function paint(d) {
    if (wk === d.id) return; wk = d.id; const c = cv.getContext('2d'), q = new X.Color(d.suit.c), h = `${q.r * 255 | 0},${q.g * 255 | 0},${q.b * 255 | 0}`; let g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#15171d'); g.addColorStop(.62, '#0d0e12'); g.addColorStop(1, '#08090b'); c.fillStyle = g; c.fillRect(0, 0, 256, 128);
    g = c.createRadialGradient(128, 56, 2, 128, 56, 44); g.addColorStop(0, `rgba(${h},.42)`); g.addColorStop(1, `rgba(${h},0)`); c.fillStyle = g; c.fillRect(0, 0, 256, 128); c.lineCap = 'butt'; for (let i = 0; i < 16; i++) { const r = (k) => { const q = Math.sin(i * 9.7 + k * 41.3) * 43758.5; return q - Math.floor(q); }, x = 78 + r(1) * 100, y = 26 + r(2) * 60, l = 10 + r(3) * 34; c.strokeStyle = `rgba(${h},${.05 + .13 * r(4)})`; c.lineWidth = .5 + r(5) * 3.2; c.beginPath(); c.moveTo(x - l * .5, y + l * .32); c.lineTo(x + l * .5, y - l * .32); c.stroke(); } wt.needsUpdate = true;
  }
  let hel = null, hk = '', rel = null, real = null, asked = '', bad = ''; const W = () => window.SUITS; let held = false, yaw = -2.5, tilt = .10, vy = 0, vt = 0, at = null; const onStand = () => tab === 'piece' && !held, standing = () => tab !== 'helmet' && !onStand();
  const drop = (o) => { if (!o) return; if (o.parent) o.parent.remove(o); o.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); };
  /** The outfit as it is on foot in Riftfall, in place of the figure and the picture; false while its model is on the way. */
  function armour(o, id) {
    const key = o && window.ARMOUR && ARMOUR.has(o) ? [o, id, !!(window.PEOPLE && PEOPLE.on)].join() : '';
    if (real && (real.userData.key !== key || !real.userData.mine())) { real.parent.remove(real); const h = real.getObjectByName('driver-head'); if (h) h.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); real = null; }
    if (!key) { asked = ''; return false; } if (asked !== o) { asked = o; ARMOUR.get(o); }                     // asks once: without a connection the picture stays
    if (!real) { if (bad === key) return false; try { real = ARMOUR.make(o, id, null, true); } catch (e) { bad = key; console.warn('armour', e); } if (!real) return false; real.userData.key = key; real.position.copy(AT); stage.add(real); } return true;
  }
  let hero = null, desk = null; const crew = {}, lone = () => real && real.visible ? real : hero && hero.visible ? hero : null;
  /** The driver in their own stance, weapon in hand (HERO); an outfit is the business of armour() below. */
  function stand(id, q) {
    const on = !!(window.PEOPLE && PEOPLE.on), show = tab === 'piece', key = id + on + (show ? '+' : ''); if (hero && hero.userData.key !== key) { if (window.PEOPLE && hero.userData.id !== id) PEOPLE.rest(hero.userData.id); stage.remove(hero); hero = null; }
    if (!hero) { for (const k in crew) if (k.startsWith(id) && k.replace('+', '') !== id + on) { drop(crew[k]); delete crew[k]; } hero = crew[key] || (crew[key] = HERO.make(id, show)); hero.userData.key = key; hero.userData.hold.again(); hero.position.copy(AT); stage.add(hero); rot = 0; } hero.userData.dress(q); hero.visible = standing();
  }
  function pose() {
    const id = pv || me.sel, L = lvl == null ? me.lvl : lvl, q0 = W() ? W().cur() : null, q = tab === 'piece' && q0 && q0.kind === 'outfit' ? null : q0, want = [id, tab, onStand(), L, me.shell, me.glow, q ? q.id : ''].join();
    const o = q && q.kind === 'outfit' ? q.id : '', alone = window.HERO && !o; if (hero) hero.visible = false; if (alone) { armour('', id); stand(id, q); }
    if (alone) { if (shown) shown.g.visible = false; } else { if (shown && (shown.id !== id || !shown.real && window.PEOPLE && PEOPLE.on)) { if (shown.id !== id && window.PEOPLE) PEOPLE.rest(shown.id); stage.remove(shown.g); shown = null; }
    if (!shown) { shown = D.figure(id); stage.add(shown.g); rot = 0; }
    shown.g.position.copy(AT); shown.dress(q);
    // An outfit stands around the driver's own head; the plain body waits behind it until the picture is there.
    if (rel && (rel.userData.relief !== o || rel.parent !== shown.g)) { rel.parent.remove(rel); rel = null; } if (o && !rel) { rel = W().relief(q, shown); shown.g.add(rel); }
    shown.g.visible = !armour(o, id) && standing(); if (real) real.visible = standing(); const full = !!rel && rel.children.length > 0; for (const p of shown.parts) p.visible = !full; }
    if (want !== hk) {
      hk = want; drop(hel); hel = D.buildHelmet(D.of(id), L, D.shell, D.glow); gm.emissive.set(D.glow);
      if (onStand() || standing() && (alone || !shown)) hel.visible = false; else if (standing()) { hel.visible = !o && !shown.real; const w = shown.J.wristL; hel.position.set(w.x - .075, w.y + .045, w.z + .02); hel.rotation.set(.1, .5, 0); shown.g.add(hel); }
      else { hel.visible = true; hel.position.set(HAT.x, HAT.y, HAT.z); stage.add(hel); }
    }
    plinth.visible = tab === 'helmet'; if (window.SHOWPIECE && SHOWPIECE.ready()) { const b = onStand() || desk ? desk = SHOWPIECE.stand() : null; if (b) { if (!b.parent) { b.position.set(AT.x, 200.88, AT.z); stage.add(b); } b.visible = onStand(); } } paint(D.of(id));
  }
  // A hard light from behind in the driver's colour (the car's own headlamp, which is dark in the garage) and sparks that rise around them.
  const id0 = () => pv || me.sel, sp = (() => { const n = 46, p = new Float32Array(n * 3), c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ffffff90'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); const G = new X.BufferGeometry(); G.setAttribute('position', new X.BufferAttribute(p, 3)); const o = new X.Points(G, new X.PointsMaterial({ map: new X.CanvasTexture(c), size: .022, transparent: true, depthWrite: false, blending: X.AdditiveBlending, toneMapped: false, fog: false })); o.frustumCulled = false; o.position.copy(AT); stage.add(o); return o; })(); let lamp = null, was = null, sun = null, dome = null, cut = null, ck = 9;
  function aura(on, id, dt) {
    if (!lamp) { lamp = S.children.find((o) => o.isSpotLight); sun = S.children.find((o) => o.isDirectionalLight); dome = S.children.find((o) => o.isHemisphereLight); if (!lamp || !sun || !dome) { lamp = null; return; } }
    if (!on) { if (was) { lamp.intensity = was.i; lamp.color.copy(was.c); lamp.position.copy(was.p); lamp.angle = was.a; lamp.penumbra = was.n; lamp.distance = was.d; lamp.target.position.copy(was.t); if (garage) { sun.position.copy(was.sp); sun.intensity = was.si; dome.intensity = was.di; } was = null; } return; }
    if (!was) was = { i: lamp.intensity, c: lamp.color.clone(), p: lamp.position.clone(), a: lamp.angle, n: lamp.penumbra, d: lamp.distance, t: lamp.target.position.clone(), sp: sun.position.clone(), si: sun.intensity, di: dome.intensity };
    // The key comes low from the side, so that a face has a light and a dark half.
    const st = standing() || onStand(); sun.position.set(st ? 4.6 : was.sp.x, st ? 203.4 : was.sp.y, st ? 5.2 : was.sp.z).sub(sun.target.position).normalize().multiplyScalar(9).add(sun.target.position); if (!st) sun.position.copy(was.sp); sun.intensity = st ? 2.9 : was.si; dome.intensity = st ? .22 : was.di;
    lamp.color.set(D.of(id).suit.c).lerp(WHITE, .35); lamp.intensity = 9; lamp.distance = 9; lamp.angle = .7; lamp.penumbra = .6; lamp.position.set(AT.x + 1.5, 202.5, AT.z - .95); lamp.target.position.set(AT.x, 201.25, AT.z); lamp.target.updateMatrixWorld();
    sp.visible = standing(); sp.material.color.set(D.of(id).suit.c).lerp(WHITE, .25); const p = sp.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const r = (k) => { const q = Math.sin(i * 12.9 + k * 78.2) * 43758.5; return q - Math.floor(q); }, y = (r(1) * 2.3 + t * (.06 + .16 * r(2))) % 2.3; p.setXYZ(i, (r(3) - .5) * 2.6 + Math.sin(t * (.4 + r(4)) + i) * .06, y, (r(5) - .72) * 1.1); } p.needsUpdate = true;
  }
  const WHITE = new X.Color(0xffffff);
  /** The stroke of light that follows a weapon when it is raised: a crescent that runs across behind the driver and is gone. */
  function stroke(dt) {
    if (!cut) { const n = 40, p = [], c = []; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const at = (q, s) => { const u = q / n, a = 2.6 - 2.5 * u, w = Math.sin(u * Math.PI) * .13, R = 1.0 + (s ? w : -w * .25); return [Math.cos(a) * R * 1.15, Math.sin(a) * R * .85, 0, u, s]; }; for (const [q, s] of j ? [[i, 0], [i + 1, 1], [i, 1]] : [[i, 0], [i + 1, 0], [i + 1, 1]]) { const v = at(q, s); p.push(v[0], v[1], v[2]); c.push(v[3], v[4]); } }
      const G = new X.BufferGeometry(); G.setAttribute('position', new X.Float32BufferAttribute(p, 3)); G.setAttribute('uv', new X.Float32BufferAttribute(c, 2)); cut = new X.Mesh(G, new X.ShaderMaterial({ uniforms: { k: { value: 9 }, c: { value: new X.Color() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float k;uniform vec3 c;void main(){float h=k*1.6,a=smoothstep(h-.8,h-.12,u.x)*(1.-smoothstep(h-.12,h,u.x))*smoothstep(0.,.12,1.-u.x)*(1.-smoothstep(.35,1.1,k));a*=mix(1.,.25,u.y);gl_FragColor=vec4(mix(c,vec3(1.),(1.-u.y)*.55)*a,a);}', transparent: true, depthWrite: false, blending: X.AdditiveBlending, side: X.DoubleSide })); cut.position.set(AT.x, 201.15, AT.z - .55); cut.rotation.z = -.35; cut.frustumCulled = false; stage.add(cut); }
    const w = lone(), h = w && (typeof w.userData.hold === 'function' ? w.userData.hold() : w.userData.hold), k = h && h.ready ? h.k : 0; if (k < .25) ck = 0; else if (ck < 1.2) { ck += dt * 1.9; } cut.visible = !!w && k >= .25 && ck < 1.15; cut.material.uniforms.k.value = ck; cut.material.uniforms.c.value.set(D.of(id0()).suit.c);
  }
  /** Behind the loading screen: the driver in use, so the first visit opens at once. */
  const prep = () => { const P = window.PEOPLE; if (P && !P.on) return void P.get().then(() => { if (!shown && !hero) prep(); }); try { pose(); } catch (e) { console.warn('driver', e); } };
  const on = () => garage && lscr === 'drivers', gc = garageCam;
  // The piece on display goes with the finger: sideways it turns, up and down the eye goes over and under it, and it runs on a little when let go. A tap puts it in the driver's hands and back.
  const lies = () => document.getElementById('stage').classList.contains('rot'), xy = (e) => lies() ? [e.clientY, -e.clientX] : [e.clientX, e.clientY];
  R.domElement.addEventListener('pointerdown', (e) => { if (!on() || tab !== 'piece' || at) return; const [x, y] = xy(e); at = { id: e.pointerId, x, y, t: performance.now(), far: 0, last: performance.now() }; vy = vt = 0; });
  addEventListener('pointermove', (e) => { if (!at || e.pointerId !== at.id) return; const [x, y] = xy(e), dx = x - at.x, dy = y - at.y, n = performance.now(), dt = Math.max(.004, (n - at.last) / 1000); at.x = x; at.y = y; at.last = n; at.far += Math.hypot(dx, dy); if (!onStand()) return; yaw += dx * .0095; tilt += dy * .006; vy += (dx * .0095 / dt - vy) * .5; vt += (dy * .006 / dt - vt) * .5; });
  const up = (e) => { if (!at || e.pointerId !== at.id) return; const a = at, n = performance.now(); at = null; if (n - a.last > 90) vy = vt = 0; vy = Math.max(-9, Math.min(9, vy)); vt = Math.max(-4, Math.min(4, vt)); if (e.type === 'pointerup' && a.far < 9 && n - a.t < 350 && on() && tab === 'piece' && SHOWPIECE.ready()) { held = !held; rot = 0; vy = vt = 0; redraw(); } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  function swing(dt, as) {
    if (!onStand()) return; if (!at) { yaw += vy * dt; tilt += vt * dt; const f = Math.exp(-3.2 * dt); vy *= f; vt *= f; } tilt = Math.max(-.10, Math.min(1.15, tilt));
    if (desk) desk.rotation.y = yaw; const far = 1.03 + .21 * Math.abs(Math.sin(yaw)), x = AT.x + .035 * far * as, y = 201.035; cam.position.set(x, y + Math.sin(tilt) * far, AT.z + Math.cos(tilt) * far); cam.lookAt(x, y, AT.z);
  }
  garageCam = function (dt) {
    gc(dt); const a = on(), l = a && !(window.HOP && HOP.on); if (garage && (l || lit)) R.toneMappingExposure = l ? 1.15 : .65; lit = l; if (stage.visible !== a) { stage.visible = a; if (!a) { if (tab === 'piece') { tab = 'driver'; SHOWPIECE.rest(); } pv = null; lvl = null; msg = ''; if (W()) W().try(null); aura(false); } }
    if (!a) return;
    pose(); const wx = window.HERO ? (HERO.of(id0()).x || 0) * z : 0; for (const o of [hero, real]) if (o) o.position.x = AT.x + wx; t += dt; if (drag) rot += ls - spin; ls = spin; for (const o of glass) o.visible = true;
    const h = tab === 'helmet'; k += ((h ? 1 : 0) - k) * Math.min(1, dt * 6);
    const who = lone(); if (rel && !real) rot = Math.max(-.62, Math.min(.8, rot)); if (who) who.userData.tick(Math.min(dt, .05), 0); aura(a, id0(), dt); stroke(dt); (who || real || hero || shown.g).rotation.y = -.12 + (h ? 0 : rot) + Math.sin(t * .6) * .025; if (h && hel) { if (!drag) rot += dt * .35; hel.rotation.set(0, rot, 0); }
    // Up close on the first page, head to foot for the suits; a little right of centre, between the cards and the words.
    z += ((tab === 'suit' ? 0 : tab === 'piece' ? .82 : 1) - z) * Math.min(1, dt * 6); const as = innerWidth > innerHeight ? innerWidth / innerHeight : innerHeight / innerWidth, y = (lone() || real || hero || {}).userData ? (lone() || real || hero).userData.y : shown.y, far = 4.2 - 2.25 * z, side = (tab === 'piece' ? .045 : -.026) * far * as, look = y * .455 * (1 - z) + (y - .375) * z - (tab === 'piece' ? .11 : 0);
    const A = new X.Vector3(AT.x + side, 200 + look + .06 * y, AT.z + far), B = new X.Vector3(AT.x + side, 200 + look, AT.z), C = new X.Vector3(HAT.x - .22, HAT.y + .10, HAT.z + 1.15), E = new X.Vector3(HAT.x - .22, HAT.y - .02, HAT.z);
    cam.position.lerpVectors(A, C, k); cam.lookAt(B.lerp(E, k)); if (tab === 'piece') swing(dt, as); cam.fov = 32 - k; cam.near = .05; cam.updateProjectionMatrix(); sky.position.copy(cam.position);
  };
  const spend = (n, cur = 'coins') => { if (WALLET.have(cur) < n) { msg = WALLET.short(n - WALLET.have(cur), cur); return false; } WALLET.take(cur, n, 'driver'); msg = ''; try { if (window.GEAR && GEAR.clunk) GEAR.clunk(); } catch (e) {} return true; };
  const redraw = () => gDraw();
  const RAIL = 'left:calc(118px + var(--l));top:calc(58px + var(--t));bottom:calc(54px + var(--b));width:min(212px,25%);', SKEW = 'clip-path:polygon(9% 0,100% 0,91% 100%,0 100%);';
  /** The cards: two abreast, beside the pages. */
  const grid = (GU, E) => E('div', `pointer-events:auto;touch-action:pan-y;position:absolute;${RAIL}overflow-y:auto;display:grid;grid-template-columns:1fr 1fr;gap:6px;align-content:start;align-items:start`, null, GU);
  const PERK = { ace: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.700 19.400l1.200-6L3.400 9.300l6-.7z', nova: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9.200a2.800 2.800 0 100 5.600 2.800 2.800 0 000-5.600z', blaze: 'M12 3l8 3v6c0 4.500-3.300 7.700-8 9-4.700-1.300-8-4.500-8-9V6zM8.500 12l2.500 2.500 4.500-5', yuki: 'M4 20c0-7 3-9 8-9s6-2 6-7M14.500 7L18 3.500 21.500 7M10 20c0-3 1.500-4 4-4', bear: 'M3 12h9M8 7.500L12.500 12 8 16.500M15.500 4v16M19.500 7v10', zuri: 'M13 2.500L5 13.500h6l-1 8 8-11h-6z' };
  const ARMS_ = { stormglass: 'M20 4L9.500 14.500M20 4l-1 4.500L11 16M20 4l-4.500 1L8 13M6 12l6 6M8.500 15.500L4 20', fourleaf: 'M20.500 3.500C17 9 13 12.500 9 15M7.500 13l3 3.500M9 15l-5 5.500', bloodmoon: 'M7 21L9 6M9 6C14 2.500 19.500 5 21 11.500 17 7.500 13 7 9 9z', sunbreaker: 'M12 21V4M12 6C8 3 5 4.500 3.500 9 6 9.500 9 10.500 12 13M12 6c4-3 7-1.500 8.500 3-2.500.5-5.500 1.500-8.500 4', hammer: 'M12 21v-9M5 5h14v7H5zM8 5v7M16 5v7', deadlock: 'M7 20l3-10C6 10 3.500 7.500 3 4c3.500 1 6.500 3 7 6M17 20l-3-10c4 0 6.500-2.500 7-6-3.500 1-6.500 3-7 6' };
  const sign = (d, n = 24) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" aria-hidden="true"><path d="${d}" fill="none" stroke="#fff" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  /** What they wear: the team's suit, the player's own five race suits, and outfits from the Market. */
  function suits(GU, E, A, ACC, pan, act) {
    const S1 = W(), M = window.MARKETDATA, q = S1.cur(), id = q ? q.id : '', has = !id || S1.has(id), lent = id && S1.left(id) > 0, five = S1.mine(), tier = (k) => { for (let t = 1; t <= M.SEASON.tiers; t++) if ((M.reward(t) || {}).suit === five.indexOf(k) + 1) return t; return 0; };
    E('div', 'font-size:11px;letter-spacing:2px;opacity:.85', !q ? 'TEAM SUIT' : q.kind === 'race' ? 'RACE SUIT' : `${q.rank.toUpperCase()} OUTFIT`, pan); E('div', 'font-size:28px;font-weight:900;font-style:italic;line-height:1.05', q ? q.name : 'Team colours', pan);
    E('div', 'font-size:12px;margin:6px 0 0;line-height:1.35', !q ? 'Your Riftborn’s own suit.' : q.kind === 'race' ? has ? 'It’s yours. Every Riftborn gets 5 of the 25 race suits.' : `Free on the season’s row, at tier ${tier(id)}. You have five of your own out of 25.` : lent ? `Yours to try for ${S1.spell(id)} more.` : has ? 'Yours.' : S1.offer(id) ? `Try it free for ${S1.D.TRIAL.hours} hours, in every match.` : 'From the Market.', pan);
    if (!has && S1.offer(id)) act(`FREE FOR ${S1.D.TRIAL.hours} HOURS`, '#2c7a4b', () => { S1.borrow(id); msg = ''; if (window.VAULT) VAULT.clunk(); redraw(); }, 'suit-free');
    if (has) S1.st.on === id ? act('EQUIPPED', '#2c7a4b', null, 'suit') : act('EQUIP', '#fff;color:#121314', () => { S1.wear(id); if (window.VAULT) VAULT.clunk(); redraw(); }, 'suit'); else if (q.kind === 'race') act('SEE THE SEASON', '#d6201f', () => { S1.try(null); if (window.SEASON) SEASON.open(); }, 'suit');
    else act('', WALLET.have(q.cur) >= q.price ? '#d6201f' : '#5b5c63', () => { const lack = S1.buy(id); if (lack > 0) msg = WALLET.short(lack, q.cur); else if (!lack) { S1.wear(id); msg = ''; if (window.VAULT) VAULT.clunk(); } redraw(); }, 'suit').innerHTML = `BUY &nbsp;${WALLET.cost(q.price, q.cur).replace(/var\(--gem[^)]*\)/g, '#fff')}`;
    const row = grid(GU, E), L = [null, ...five.map(S1.D.of), ...S1.D.OUTFITS.filter((o) => S1.has(o.id) || S1.offer(o.id) || o.id === id)];
    for (const o of L) {
      const k = o ? o.id : '', mine = !k || S1.has(k), b = E('button', A + `box-sizing:border-box;width:100%;height:0;position:relative;overflow:hidden;border-radius:10px;padding:0 0 108%;color:#fff;border:2px solid ${k === id ? ACC : '#fff3'};${o ? S1.css(k).replace('500% 500%', '500% auto') : 'background:#2b2d31'}`, null, row); b.dataset.lk = 'su-' + k; b.setAttribute('aria-label', o ? o.name : 'Team colours');
      if (!o) { const d = D.of(pv || me.sel).suit, h = (c) => '#' + new X.Color(c).getHexString(); E('span', `position:absolute;left:50%;top:9px;width:30px;height:34px;margin-left:-15px;border-radius:5px;background:linear-gradient(90deg,${h(d.b)} 24%,${h(d.a)} 24% 76%,${h(d.b)} 76%);box-shadow:inset 0 -5px ${h(d.c)}`, null, b); }
      if (!mine) E('span', 'position:absolute;inset:0;background:#0d0e1080', null, b);
      E('b', 'position:absolute;left:0;right:0;bottom:0;padding:12px 3px 4px;font:800 11px/1.1 Inter,system-ui,sans-serif;background:linear-gradient(#0000,#000d)', '', b).innerHTML = `${o ? o.name : 'Team'}${S1.st.on === k ? '<br><span style="color:#7be3a2">Wearing</span>' : !mine && o.kind === 'race' ? `<br>Tier ${tier(k)}` : S1.offer(k) ? '<br><span style="color:#7be3a2">Free to try</span>' : ''}`; b.onclick = () => { S1.try(k); msg = ''; redraw(); };
    }
    const more = E('button', A + 'grid-column:1/-1;min-height:44px;border-radius:10px;border:0;background:#d6201f;color:#fff;font:800 12px/1.2 Inter,system-ui,sans-serif;padding:6px', '25 outfits in the Market', row); more.dataset.lk = 'su-more'; more.onclick = () => { S1.try(null); VAULT.open('', 'Outfits'); }; const on = row.querySelector(`[data-lk="su-${id}"]`); if (on) row.scrollTop = on.offsetTop - row.clientHeight / 2 + on.offsetHeight / 2;
  }
  function draw(GU, E, BT, ACC) {
    const A = 'pointer-events:auto;', id = pv || me.sel, d = D.of(id), own = me.own.includes(id), L0 = lvl == null ? me.lvl : lvl;
    const to = (q) => () => { tab = q; if (q === 'piece') { held = false; yaw = -2.5; vy = 3; tilt = .10; vt = 0; } if (W()) W().try(null); lvl = null; rot = 0; msg = ''; redraw(); }, h = tab === 'helmet';
    const side = E('div', A + 'position:absolute;left:var(--l);top:calc(58px + var(--t));bottom:calc(54px + var(--b));width:108px;display:flex;flex-direction:column;gap:5px', null, GU);
    for (const [q, n, go] of [['driver', 'OVERVIEW'], ...(W() ? [['suit', 'SUIT']] : []), ['helmet', 'HELMET'], ...(window.SHOWPIECE && window.HERO ? [['piece', 'DISPLAY']] : []), ['vault', '‹ VAULT', () => go2('garage')]]) { const b = E('button', q === 'vault' ? 'margin-top:auto' : '', n, side); b.className = 'vc' + (tab === q ? ' on' : ''); b.dataset.lk = 'tab-' + q; if (tab === q) b.setAttribute('aria-current', 'page'); b.onclick = go || to(q); }
    const pan = E('div', A + 'touch-action:pan-y;position:absolute;' + (h ? RAIL.replace('212px,25%', '270px,34%') : 'right:calc(14px + var(--r));top:calc(58px + var(--t));bottom:calc(106px + var(--b));width:min(238px,29%);') + 'overflow-y:auto;text-shadow:0 1px 6px #000', null, GU);
    // The buttons stand together, bottom right; the main one last.
    const foot = E('div', 'position:absolute;right:calc(14px + var(--r));bottom:calc(56px + var(--b));display:flex;gap:8px;height:42px', null, GU), FB = 'border:0;border-radius:8px;padding:0 20px;min-width:104px;font:900 13px Inter,system-ui,sans-serif;letter-spacing:.5px;white-space:nowrap;color:#fff;';
    const act = (txt, bg, fn, key) => { const b = E('button', A + FB + `background:${bg}`, txt, foot); b.dataset.lk = key; if (fn) b.onclick = fn; else b.disabled = true; return b; };
    if (tab === 'piece') {
      E('div', 'font-size:11px;font-weight:800;letter-spacing:2px', 'ON DISPLAY', pan); E('div', 'font-size:min(10vh,36px);font-weight:900;font-style:italic;line-height:1;letter-spacing:-.01em', 'MERIDIAN', pan); E('div', 'font-size:12.5px;line-height:1.35;margin-top:6px', 'Dark steel, bronze and rubber.', pan);
      if (!SHOWPIECE.ready()) SHOWPIECE.get().then((k) => { if (on() && tab === 'piece') { msg = k ? '' : 'It did not arrive. Check your connection.'; redraw(); } });
E('div', 'font-size:12px;line-height:1.35;margin-top:10px;opacity:.8', held ? 'Slide to turn. Tap to put it back.' : 'Slide to turn. Tap to hold it.', pan);
    } else if (tab === 'driver') {
      E('div', 'font-size:11px;font-weight:800;letter-spacing:2px', d.tag.toUpperCase(), pan); E('div', 'font-size:min(11vh,44px);font-weight:900;font-style:italic;line-height:1;letter-spacing:-.01em', d.name.toUpperCase(), pan);
      E('div', 'font-size:12px;font-weight:700;margin-top:3px', d.full, pan); const said = E('div', 'font-size:12px;font-style:italic;line-height:1.35;margin:2px 0 10px', `“${d.line}”`, pan);
      // What they can do on foot in Riftfall comes first: that is what sets them apart.
      const K = window.RIFTSIM && RIFTSIM.SKILLS[id]; if (K && window.ICONS) { const p = E('div', 'display:flex;gap:10px;border-top:1px solid #ffffff2e;padding:9px 0', null, pan); E('span', 'flex:none;width:44px;height:44px;border-radius:50%;background:#d6201f;border:1px solid #ffffff59;display:grid;place-items:center', '', p).innerHTML = ICONS(K.k, 26); const w = E('div', 'min-width:0;flex:1', null, p); E('div', 'font-size:14px;font-weight:800;line-height:1.2', K.n[0] + K.n.slice(1).toLowerCase() + ' ', w).append(E('span', 'display:inline-block;vertical-align:1px;font-size:10px;font-weight:800;letter-spacing:.04em;background:#fff;color:#121314;text-shadow:none;border-radius:3px;padding:1px 6px;margin-left:4px', 'Riftfall')); E('div', 'font-size:12.5px;line-height:1.35;margin-top:3px', K.d, w); }
      const p = E('div', 'display:flex;gap:10px;border-top:1px solid #ffffff2e;padding:10px 0', null, pan); E('span', 'flex:none;width:44px;height:44px;border-radius:50%;background:#1b1c1f;border:1px solid #ffffff40;display:grid;place-items:center', '', p).innerHTML = sign(PERK[id] || PERK.ace);
      const w = E('div', 'min-width:0;flex:1', null, p); E('div', 'font-size:14px;font-weight:800;line-height:1.2', d.perk + ' ', w).append(E('span', 'display:inline-block;vertical-align:1px;font-size:10px;font-weight:800;letter-spacing:.04em;background:#d6201f;border-radius:3px;padding:1px 6px;margin-left:4px', 'Perk')); E('div', 'font-size:12.5px;line-height:1.35;margin-top:4px', d.does, w);
      if (window.HERO) { const h = HERO.of(id), q = E('div', 'display:flex;gap:10px;align-items:center;border-top:1px solid #ffffff2e;padding:7px 0 0', null, pan); E('span', 'flex:none;width:38px;height:38px;margin:0 3px;border-radius:50%;background:#1b1c1f;border:1px solid #ffffff40;display:grid;place-items:center', '', q).innerHTML = sign(ARMS_[h.w] || ARMS_.stormglass); const x = E('div', 'min-width:0', null, q); E('div', 'font-size:14px;font-weight:800;line-height:1.2', h.name, x); E('div', 'font-size:12.5px;line-height:1.35;margin-top:2px', h.what, x); if (pan.scrollHeight > pan.clientHeight + 1) said.style.display = 'none'; if (pan.scrollHeight > pan.clientHeight + 1) { x.lastChild.style.display = 'none'; q.style.padding = '4px 0 0'; q.firstChild.style.height = q.firstChild.style.width = '28px'; } }
      if (own && window.HOP) { const b = act('', '#1b1c1f', () => HOP.play(id), 'hop'); b.style.cssText += ';min-width:44px;padding:0;border:1px solid #ffffff59;display:grid;place-items:center'; b.innerHTML = sign('M8 5.500v13l11-6.500z', 22); b.setAttribute('aria-label', 'See them on the car'); }
      if (W()) act('SUIT', '#34363a', to('suit'), 'suit-go');
      if (me.sel === id) act('SELECTED', '#2c7a4b', null, 'sel'); else if (own) act('SELECT', '#fff;color:#121314', () => { me.sel = id; D.save(); redraw(); }, 'sel');
      else act('', WALLET.have(d.cur || 'coins') >= d.price ? '#d6201f' : '#5b5c63', () => { if (spend(d.price, d.cur)) { me.own.push(id); me.sel = id; D.save(); redraw(); if (window.HOP) HOP.play(id, null, true); return; } redraw(); }, 'buy').innerHTML = `HIRE FOR &nbsp;${WALLET.cost(d.price, d.cur).replace(/var\(--gem[^)]*\)/g, '#fff')}`;
      const row = grid(GU, E); row.style.gridTemplateRows = `repeat(${Math.ceil(D.CAST.length / 2)},minmax(68px,1fr))`; row.style.alignContent = row.style.alignItems = 'stretch';
      for (const c of D.CAST) {
        const has = me.own.includes(c.id), on = c.id === id, b = E('button', A + SKEW + `position:relative;border:0;padding:0;color:#fff;background:${on ? '#fff' : '#ffffff40'}`, null, row); b.dataset.lk = 'd-' + c.id; b.setAttribute('aria-pressed', on);
        const f = E('span', SKEW + `position:absolute;inset:2px;background:radial-gradient(circle at 50% 40%,#3a3d46,#15161a)`, null, b); if (FACES[c.id]) E('span', `position:absolute;inset:0;background:url(${FACES[c.id]}) center 30%/104% auto no-repeat`, null, f);
        E('b', `position:absolute;left:0;right:0;bottom:0;padding:3px 4px;font:italic 900 13px/1.25 Inter,system-ui,sans-serif;letter-spacing:.04em;background:${on ? '#d6201f' : '#121314e6'}`, c.name.toUpperCase(), f);
        E('i', `position:absolute;right:12%;top:4px;font:800 11px/1.3 Inter,system-ui,sans-serif;border-radius:3px;padding:1px 5px;background:${me.sel === c.id ? '#2c7a4b' : '#121314e6'}`, '', f).innerHTML = me.sel === c.id ? 'Selected' : has ? 'Hired' : c.cur === 'gems' ? WALLET.cost(c.price, 'gems') : c.price.toLocaleString(); b.onclick = () => { pv = c.id; msg = ''; redraw(); };
      }
    } else if (tab === 'suit') suits(GU, E, A, ACC, pan, act);
    else {
      D.HELM.forEach((h, i) => {
        const b = E('button', A + `display:block;width:100%;text-align:left;color:#fff;border-radius:8px;padding:5px 10px;margin-bottom:5px;border:2px solid ${i === L0 ? ACC : '#fff2'};background:#121314d0`, null, pan); b.dataset.lk = 'h-' + i; const r = E('div', 'display:flex;justify-content:space-between;font-size:13px;font-weight:800', null, b); E('span', '', h.n, r); E('span', `font-size:11px;color:${i <= me.lvl ? '#7be3a2' : '#fff'}`, i === me.lvl ? 'Wearing' : i < me.lvl ? 'Owned' : h.price.toLocaleString(), r); E('div', 'font-size:11px;opacity:.85;margin-top:2px', h.d, b); b.onclick = () => { lvl = i; msg = ''; redraw(); };
      });
      const n = me.lvl + 1; if (n < D.HELM.length) { const h = D.HELM[n]; act(`UPGRADE TO ${h.n.toUpperCase()}: ${h.price.toLocaleString()}`, credits >= h.price ? '#fff;color:#121314' : '#5b5c63', () => { if (spend(h.price)) { me.lvl = n; lvl = null; D.save(); } redraw(); }, 'up'); } else act('TOP HELMET', '#2c7a4b', null, 'up');
    }
    if (msg) { const m = E('div', 'margin-top:8px;font-size:12px;color:#fff', msg, pan); m.setAttribute('role', 'status'); }
  }
  window.LOCKER = { prep, draw, FACES, stage, get piece() { return { held, yaw, tilt }; }, show(k, v) { tab = k; msg = ''; if (W()) W().try(k === 'suit' && v ? v : null); pv = k === 'driver' ? v : null; lvl = k === 'helmet' ? v : null; rot = 0; gDraw(); }, get tab() { return tab; } };
})();
