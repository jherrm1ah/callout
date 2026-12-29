// Controls: rebindable keys, gamepad support, steering sensitivity and touch steering styles, saved
// on this device. Driving keys go straight to the game's key state (K); the one-shot actions
// (view, gears, fire, skill, call) are replayed as the keys the game already listens for.
// Exposes window.CONTROLS {steer(), rate(), open(), label(action), cfg}.
(() => {
  if (typeof K === 'undefined') return;
  const ACT = {
    up: ['Accelerate / walk ahead', ['KeyW', 'ArrowUp']], down: ['Brake / walk back', ['KeyS', 'ArrowDown']], left: ['Steer left / step left', ['KeyA', 'ArrowLeft']], right: ['Steer right / step right', ['KeyD', 'ArrowRight']],
    drift: ['Handbrake / jump', ['Space', '']], nitro: ['Nitro / sprint', ['ShiftLeft', 'ShiftRight']], view: ['Change view', ['KeyC', '']], gearUp: ['Gear up (manual)', ['KeyE', '']], gearDown: ['Gear down (manual). On foot: crouch, slide', ['KeyQ', '']],
    call: ['Call your rival', ['KeyP', '']], fire: ['Fire (hold for the gun)', ['KeyF', '']], skill: ['Arena: special skill', ['KeyE', '']], aim: ['Riftfall: aim through the sight', ['KeyX', '']], reload: ['Riftfall: new magazine. Gun Race 20: pick up', ['KeyT', '']], pause: ['Pause', ['Escape', '']],
  };
  const HOLD = ['up', 'down', 'left', 'right', 'drift', 'nitro'], KEYOF = { view: 'c', gearUp: 'e', gearDown: 'q', call: 'p', fire: 'f', skill: 'e', aim: 'x', reload: 't' };
  const OLD = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyC', 'KeyE', 'KeyQ', 'KeyP', 'KeyF']);
  const PADBTN = { nitro: 0, drift: 1, fire: 2, skill: 3, gearDown: 4, gearUp: 5, view: 8, pause: 9, call: 12, aim: 11, reload: 13 }; // standard layout: A B X Y LB RB View Menu, d-pad up, right stick pressed, d-pad down
  const def = () => ({ keys: Object.fromEntries(Object.entries(ACT).map(([k, v]) => [k, v[1].slice()])), sens: 100, smooth: 100, dead: 12, touch: 'buttons', size: 100, auto: false, tilt: 25, rumble: true, opacity: 100, drive: 'std', walk: 'fixed', look: 100, shoot: 'right', cardcol: 'glass', cardbg: 64, names: 100, cross: 100, fire2: false });
  // `card`, the call card, is [x, y, size] of its middle instead, and missing while it finds its own place.
  const place = {};                               // button -> [dx, dy, size, seen]: moved by that share of the screen's width and height; seen: 1 all of it, 0 hidden, missing is 1
  const fits = (t) => Array.isArray(t) && (t.length === 3 || t.length === 4) && t.every(Number.isFinite);
  try { const s = JSON.parse(load('apex-layout') || '{}'); for (const k in s) if (fits(s[k])) place[k] = s[k]; } catch (e) {}
  // Without the pause button (in Riftfall the gear) nobody gets to the settings. Layouts saved before it was kept safe get it back in its own place, once.
  if (load('apex-gear') !== '1') { save('apex-gear', '1'); if (place.pause || place['f.pause']) { delete place.pause; delete place['f.pause']; save('apex-layout', JSON.stringify(place)); } }
  let C = def(); try { const s = JSON.parse(load('apex-controls') || '{}'), d = def(); for (const k in d) if (k !== 'keys' && typeof s[k] === typeof d[k]) C[k] = s[k]; for (const a in ACT) if (s.keys && Array.isArray(s.keys[a])) C.keys[a] = [0, 1].map((i) => String(s.keys[a][i] || ''));
    if (!s.drive) { C.drive = C.touch === 'buttons' ? 'std' : C.touch; if (['left', 'right', 'slide', 'up', 'down', 'drift', 'nitro'].some((k) => place[k])) C.drive = 'own'; if (place.fire) C.shoot = 'own'; } if (C.walk !== 'follow') C.walk = 'fixed'; } catch (e) {}      // saved before there were ready-made layouts
  const store = () => { try { save('apex-controls', JSON.stringify(C)); } catch (e) {} };
  const typing = (t) => t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
  const actionsOf = (code) => Object.keys(ACT).filter((a) => C.keys[a].includes(code));
  const send = (a) => { if (a === 'fire') K.fire = true; if (a === 'pause') { if (run && !rolling()) $('go').click(); else if (run) pause(); return; }   // nothing pauses Riftfall: there the same key opens and shuts the menu
    if (run && !rolling()) return; dispatchEvent(new KeyboardEvent('keydown', { key: KEYOF[a] })); };

  // ---- keyboard
  let capture = null; const down = new Set();
  addEventListener('keydown', (e) => {
    if (!e.isTrusted) return;
    if (capture) { e.preventDefault(); e.stopImmediatePropagation(); const f = capture; capture = null; f(e.code); return; }
    if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    const acts = actionsOf(e.code); if (!acts.length && !OLD.has(e.code)) return;
    if (acts.length === 1 && acts[0] === 'pause' && !run) return;
    e.stopImmediatePropagation(); if (acts.length && (rolling() || !/^(BUTTON|A)$/.test(e.target.tagName || ''))) e.preventDefault();
    down.add(e.code); const sent = new Set(); for (const a of acts) { if (HOLD.includes(a)) K[a] = true; else if (!e.repeat && !sent.has(KEYOF[a] || a)) { sent.add(KEYOF[a] || a); send(a); } }
  }, true);
  addEventListener('keyup', (e) => { if (!e.isTrusted) return; down.delete(e.code); for (const a of actionsOf(e.code)) if ((HOLD.includes(a) || a === 'fire') && !C.keys[a].some((c) => down.has(c))) K[a] = false; }, true);
  addEventListener('blur', () => { down.clear(); letGo(); analog = null; K.fire = false; });

  // ---- steering value, -1 (right) to 1 (left) as the game expects
  let analog = null;
  const steerNow = () => (analog != null ? analog : (K.left ? 1 : 0) - (K.right ? 1 : 0)) * Math.min(2, C.sens / 100);
  const rate = () => C.smooth / 100;

  // ---- gamepad
  const held = {}; let padOn = false, padName = '';
  function pad() {
    let p = null; try { p = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find((q) => q && q.connected && q.axes.length >= 2); } catch (e) {}
    if (!p) { if (padOn) { padOn = false; analog = null; for (const k in held) { if (held[k] && HOLD.includes(k)) K[k] = false; held[k] = false; } } return; }
    if (!padOn) { padOn = true; padName = p.id; if (typeof toastPad === 'function') toastPad(); }
    const b = (i) => p.buttons[i] ? (p.buttons[i].pressed ? Math.max(p.buttons[i].value, .5) : p.buttons[i].value) : 0;
    const set = (a, on) => { if (!!held[a] === on) return; held[a] = on; if (HOLD.includes(a)) K[a] = on; else if (on) send(a); else if (a === 'fire') K.fire = false; };
    const feet = onFoot(); set('up', !feet && b(7) > .15); set('down', !feet && b(6) > .15); if (feet) { const u = b(6) > .4; if (u !== !!held.eye) { held.eye = u; send('aim'); } } set('left', b(14) > .5); set('right', b(15) > .5);
    for (const a in PADBTN) set(a, b(PADBTN[a]) > .4 || feet && a === 'fire' && b(7) > .3);
    const x0 = p.axes[0], d = C.dead / 100; if (Math.abs(x0) > d) { const u = (Math.abs(x0) - d) / (1 - d); analog = -Math.sign(x0) * Math.pow(Math.min(1, u), 1.4); held.stick = true; } else if (held.stick) { held.stick = false; analog = null; }
    padWalk = feet ? round(x0, p.axes[1] || 0, d) : null; const e = feet && p.axes.length > 3 ? round(p.axes[2], p.axes[3], d) : null, now = performance.now(), dt = Math.min(.05, (now - padT) / 1000); padT = now; if (e) turnLook(e[0] * Math.hypot(...e) * 3.4 * dt, e[1] * Math.hypot(...e) * 2.2 * dt);
  }

  let padWalk = null, padT = 0; const round = (x, y, d) => { const m = Math.hypot(x, y); if (m <= d) return null; const k = Math.min(1, (m - d) / (1 - d)) / m; return [x * k, y * k]; };

  // ---- on foot: the stick (or the keys) says which way to go, a finger on the rest of the screen (or the mouse) where to look
  const eyes = new Map(), turned = [0, 0], turnLook = (x, y) => { turned[0] += x * C.look / 100; turned[1] += y * C.look / 100; };
  /** {x: right, y: ahead, run}: how far and which way the driver wants to go. */
  function move() {
    if (hold && hold.walk) return { x: hold.u, y: -hold.w, run: hold.run }; if (padWalk) return { x: padWalk[0], y: -padWalk[1], run: !!(held.nitro || K.nitro) };
    return { x: (K.right ? 1 : 0) - (K.left ? 1 : 0), y: (K.up && !autoOn ? 1 : 0) - (K.down ? 1 : 0), run: !!K.nitro };
  }
  /** [right, down] in radians: how far the look went since the last time this was asked. */
  const looked = () => { const r = [turned[0], turned[1]]; turned[0] = turned[1] = 0; return r; };
  const glass = () => R.domElement, locked = () => document.pointerLockElement === glass(), menuUp = () => $('m').style.display === 'flex';
  addEventListener('pointerdown', (e) => {
    if (garage || arranging || !onFoot() || menuUp()) return; const t = e.target;
    if (e.pointerType === 'mouse') { if (!locked() && t === glass() && e.button === 0) try { const p = glass().requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (q) {} return; }
    if (t === glass() || t.closest && t.closest('#rfh .fi,#rfh .am,#fire2')) eyes.set(e.pointerId, stage2(e));                 // the thumb that fires can aim as well
  }, true);
  addEventListener('pointermove', (e) => { const p = eyes.get(e.pointerId); if (!p) return; const q = stage2(e); turnLook((q[0] - p[0]) * .0066, (q[1] - p[1]) * .0052); eyes.set(e.pointerId, q); }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { eyes.delete(e.pointerId); }, true);
  addEventListener('mousedown', (e) => { if (e.button === 0 && locked()) K.fire = true; }); addEventListener('mouseup', (e) => { if (e.button === 0 && locked()) K.fire = false; });
  addEventListener('mousemove', (e) => { if (locked() && Math.abs(e.movementX) < 400) turnLook(e.movementX * .0022, e.movementY * .0022); });

  let arranging = false;
  // ---- touch: buttons, a sliding pad, a stick, or tilting the phone
  const cl = $('cl'), cr = $('cr'), slide = document.createElement('div'); slide.id = 'slide'; slide.innerHTML = '<i></i>'; $('stage').appendChild(slide);
  const css = document.createElement('style'); css.textContent = `#slide{position:absolute;left:calc(14px + var(--l));bottom:calc(16px + var(--b));width:220px;height:88px;border-radius:44px;background:#12131488;border:2px solid #fff4;display:none;touch-action:none;z-index:5}
#slide i{position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px;border-radius:50%;background:#ffffffd0;border:2px solid #fff8}
#stk{position:absolute;left:calc(22px + var(--l));bottom:calc(20px + var(--b));width:124px;height:124px;border-radius:50%;background:#12131470;border:2px solid #fff5;display:none;touch-action:none;z-index:5;box-sizing:border-box}#stk i{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px;border-radius:50%;background:#ffffffd0;pointer-events:none}#stkz{position:absolute;left:0;bottom:0;width:38%;height:62%;display:none;touch-action:none}#stk::before{content:"";position:absolute;left:50%;top:-17px;width:13px;height:13px;margin-left:-8px;border:solid #fff;border-width:3px 0 0 3px;transform:rotate(45deg);opacity:0;transition:opacity .12s}#stk.walk::before{opacity:.45}#stk.run::before{opacity:1}#stk.run{border-color:#fff}body.rift-see #stk,body.rift-see #stkz,body.drag-on #stk{display:none!important}
#fire2{position:absolute;left:calc(158px + var(--l));bottom:calc(88px + var(--b));width:66px;height:66px;border-radius:50%;border:2px solid #fff6;background:#121314aa;color:#fff;padding:0;margin:0;display:none;z-index:7;touch-action:none;place-items:center}#fire2:active{background:#ffffff59}#fire2 svg{display:block;margin:auto;pointer-events:none}
#ctl{position:absolute;inset:0;z-index:60;display:none;overflow:auto;background:#0b0c0df7;color:#f2f3f5;font:13px/1.4 Inter,system-ui,sans-serif;text-align:left}
#ctl .w{max-width:760px;margin:0 auto;padding:calc(18px + var(--t)) 18px calc(24px + var(--b))}#ctl h2{margin:0;font-size:26px;font-style:italic;font-weight:900}#ctl h3{margin:20px 0 6px;font-size:12px;letter-spacing:2px;opacity:.65}
#ctl .r{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #fff1}#ctl .r span{flex:1}#ctl button{min-width:96px;padding:8px 10px;border-radius:8px;border:1px solid #fff3;background:#1a1b1c;color:#fff;font:600 12px Inter,system-ui,sans-serif;margin:0;cursor:pointer}
#ctl button.on{background:#fff;color:#121314;border-color:#fff}#ctl input[type=range]{width:180px;accent-color:#fff}#ctl .v{flex:0 0 52px!important;text-align:right}#ctl .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:0 26px}#stage.arr>#m,#stage.arr>#ctl,#stage.arr>#pm{visibility:hidden!important}#arrV{position:absolute;inset:0;z-index:70;background:#08090a40;touch-action:none}
#stage.arr #cl,#stage.arr #cr,#stage.arr .arrT{z-index:71!important}#stage.arr .arrT{outline:1.5px dashed #ffffffb0;outline-offset:2px;display:var(--ad,block)!important;visibility:visible!important;opacity:var(--ao,1)!important}#stage.arr .arrT *{visibility:visible!important}
#stage.arr>#arh,#stage.arr>#rfh,#stage.arr>#grh,#stage.arr>#hits{display:block!important;z-index:71!important}#stage.arr #hits *,#stage.arr #arh *,#stage.arr #rfh *,#stage.arr #grh *{visibility:hidden}#stage.arr #arh .tb{display:flex!important}#stage.arr #arh>canvas.arrT{background:#121314a0;border-radius:50%}#stage.arr #gbox.arrT button{display:inline-block!important}#stage.arr #gbox.arrT{width:max-content}#stage.arr .arrH,#stage.arr .arrH *{visibility:hidden!important}
#stage.arr .arrE{min-width:112px;min-height:30px;background:#121314d0!important;border-radius:8px}#stage.arr .arrE::after{content:attr(data-nm);display:block;position:absolute;inset:0;display:grid;place-items:center;font:700 11px/1.1 Inter,system-ui,sans-serif;color:#fff;text-align:center;white-space:nowrap}
#stage.arr>#hits{z-index:70!important}#stage.arr #hits .k.arrE::after{justify-content:start;padding-left:9px}#stage.arr .arrS{outline:3px solid #ffd23a!important;outline-offset:3px}#arrB{position:absolute;z-index:72;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:6px;padding:7px 9px;border-radius:12px;background:#191a1bf2;border:1px solid #fff3;font:600 13px system-ui,sans-serif}
#arrB .vw{display:flex;flex-wrap:wrap;justify-content:center;gap:3px;background:#0006;border-radius:9px;padding:3px}#arrB .vw button{min-width:0;padding:6px 8px;border:0;background:none;font:700 11px Inter,system-ui,sans-serif;white-space:nowrap}#arrB .g{display:flex;gap:5px;align-items:center}#arrB b{min-width:90px;font-size:12px;cursor:move;padding:9px 4px;white-space:nowrap}#arrB i{font-style:normal;font-size:12px;opacity:.85;min-width:36px;text-align:center}#arrB .g button{white-space:nowrap;margin:0;padding:8px 9px;border-radius:8px;min-width:36px;font-size:12px;background:#222325}#arrB button.on,#arrB .vw button.on{background:#fff;color:#121314;border-color:#fff}
#ctl .top{display:flex;justify-content:space-between;align-items:center;gap:10px}
#ctl .pc{display:grid;grid-template-columns:repeat(auto-fill,minmax(94px,1fr));gap:7px}#ctl .pc button{position:relative;min-width:0;padding:4px 4px 5px;border:2px solid #ffffff24;border-radius:9px;background:#17181a;text-align:center;font:700 10.5px/1.2 Inter,system-ui,sans-serif}#ctl .pc button svg{display:block;width:100%;height:auto;margin:0 0 4px;border-radius:5px}#ctl .pc button.on{background:#17181a;color:#fff;border-color:#fff}#ctl .pc button.on::after{content:"";position:absolute;left:28%;right:28%;bottom:-2px;height:3px;border-radius:2px;background:#d6201f}#ctl .sv{flex:1;display:flex;align-items:center;gap:6px}#ctl .sv button{min-width:0;padding:7px 10px}
@media (max-height:520px),(max-width:520px){#ctl .w{padding-top:calc(10px + var(--t))}#ctl h2{font-size:21px}#ctl h3{margin:13px 0 5px;font-size:11px}#ctl{font-size:12px}#ctl .r{padding:4px 0}#ctl button{padding:6px 9px;min-width:80px}}`; document.head.appendChild(css);
  const knob = slide.firstChild; const mv = (e) => { const r = slide.getBoundingClientRect(), rot = $('stage').classList.contains('rot'), u = rot ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width, k = Math.max(-1, Math.min(1, (u - .5) * 2.5)); analog = -k; knob.style.left = 50 + k * 36 + '%'; };
  slide.onpointerdown = (e) => { slide.setPointerCapture(e.pointerId); mv(e); }; slide.onpointermove = (e) => { if (slide.hasPointerCapture(e.pointerId)) mv(e); }; slide.onpointerup = slide.onpointercancel = () => { analog = null; knob.style.left = '50%'; };
  // ---- the stick: steers a car; on foot it also walks. It stays where it is, or comes up under the thumb.
  const stk = document.createElement('div'), zone = document.createElement('div'); stk.id = 'stk'; zone.id = 'stkz'; stk.innerHTML = '<i></i>'; $('stage').appendChild(stk); cl.before(zone);
  const uses = (k) => { const h = how(); return k === 'left' || k === 'right' ? h === 'buttons' : k === 'slide' ? h === 'slide' : k === 'stick' ? h === 'stick' : true; };
  const onFoot = () => (arranging ? view === 'foot' : document.body.classList.contains('on-foot')), how = () => onFoot() ? 'stick' : C.touch;
  let hold = null; const nub = stk.firstChild, stage2 = (e) => $('stage').classList.contains('rot') ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
  function letGo() { if (!hold) return; hold = null; analog = null; stk.classList.remove('run'); nub.style.translate = ''; stk.style.margin = ''; }
  const push = (e) => {
    const [x, y] = stage2(e), R0 = 46, dx = x - hold.x, dy = y - hold.y, d = Math.hypot(dx, dy), k = d > R0 ? R0 / d : 1, u = dx * k / R0, w = dy * k / R0; nub.style.translate = `${(dx * k).toFixed(1)}px ${(dy * k).toFixed(1)}px`;
    // On foot it goes any way, as fast as it is pushed; well past its edge and ahead, the driver sprints.
    if (hold.walk) { const m = Math.hypot(u, w), g = m < .16 ? 0 : (m - .16) / .84 / m; hold.u = u * g; hold.w = w * g; hold.run = d > R0 * (hold.run ? 1.2 : 1.45) && -w > .72; stk.classList.toggle('run', hold.run); return; }
    analog = Math.abs(u) < .14 ? null : -Math.sign(u) * Math.pow((Math.abs(u) - .14) / .86, 1.3);
  };
  const grabStick = (e, jump) => {
    if (hold || arranging) return; e.currentTarget.setPointerCapture(e.pointerId); const [x, y] = stage2(e), b = box(stk), c = [b[0] + b[2] / 2, b[1] + b[3] / 2]; hold = { id: e.pointerId, x: c[0], y: c[1], walk: onFoot() };
    if (jump) { stk.style.margin = `0 0 ${(c[1] - y).toFixed(1)}px ${(x - c[0]).toFixed(1)}px`; hold.x = x; hold.y = y; } push(e);
  };
  stk.onpointerdown = (e) => grabStick(e, onFoot() && C.walk === 'follow'); zone.onpointerdown = (e) => grabStick(e, true); for (const q of [stk, zone]) { q.onpointermove = (e) => { if (hold && hold.id === e.pointerId) push(e); }; q.onpointerup = q.onpointercancel = (e) => { if (hold && hold.id === e.pointerId) letGo(); }; }
  // ---- a second fire button, for the other thumb: it presses the one that shows
  const fire2 = document.createElement('button'); fire2.id = 'fire2'; fire2.setAttribute('aria-label', 'Second fire button'); $('stage').appendChild(fire2); let main = null;
  const shows = (e) => !!e && e.offsetWidth > 9 && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  fire2.onpointerdown = (e) => { e.preventDefault(); if (main && main.onpointerdown) main.onpointerdown(e); }; fire2.onpointerup = fire2.onpointercancel = fire2.onpointerleave = (e) => { if (main && main.onpointerup) main.onpointerup(e); };
  function second() {
    main = touch && C.fire2 && !garage && !arranging ? [document.querySelector('#rfh .fi'), $('grFire'), document.querySelector('#arh [data-a=fire]')].find(shows) || null : null; const v = main ? 'grid' : 'none'; if (fire2.style.display !== v) { if (v === 'none') K.fire = false; fire2.style.display = v; }
    const n = main && /slash/i.test(main.getAttribute('aria-label') || '') ? 'slash' : 'fire'; if (window.ICONS && fire2.dataset.n !== n) { fire2.dataset.n = n; fire2.innerHTML = ICONS(n, 42); }
  }
  addEventListener('deviceorientation', (e) => {
    if (C.touch !== 'tilt' || !run || e.beta == null) return;
    // How far the phone is turned like a steering wheel, whichever way it is held.
    const a = (screen.orientation && screen.orientation.angle) || 0, rot = $('stage').classList.contains('rot'), t = a === 90 ? e.beta : a === 270 || a === -90 ? -e.beta : rot ? e.beta : e.gamma, k = Math.max(-1, Math.min(1, t / C.tilt)); analog = Math.abs(k) < .06 ? null : -k;
  });
  // The colours of every card that shows something in a match: white, or dark for whoever plays at night. --lit is what a picture of a weapon stands on.
  function dye() { const w = C.cardcol === 'white', q = document.documentElement.style; for (const [k, v] of Object.entries({ cr: w ? '255,255,255' : '22,24,27', ca: (w ? Math.max(80, C.cardbg) : C.cardbg) / 100, ct: w ? '#121314' : '#fff', cl: w ? '#12131426' : '#ffffff38', cg: w ? '#12924a' : '#4dff88', cy: w ? '#a85f00' : '#f7e53b', cx: w ? '#c3241d' : '#ff8a7a', ac: w ? '#ffd21a' : '#f7e53b', gf: w ? 'none' : 'grayscale(1) contrast(.34) brightness(1.62)', nz: C.names / 100, xz: C.cross / 100, lit: 'radial-gradient(90% 120% at 50% 40%,#fff,#d3d7dd)' })) q.setProperty('--' + k, v); }
  function layout() {
    dye();
    const s = C.size / 100; cr.style.transform = cl.style.transform = s === 1 ? '' : `scale(${s})`; cl.style.transformOrigin = 'left bottom'; cr.style.transformOrigin = 'right bottom'; slide.style.transform = `scale(${s})`; slide.style.transformOrigin = 'left bottom';
    const h = how(), here = touch && (!garage || arranging); letGo(); eyes.clear(); stk.classList.toggle('walk', onFoot()); cl.style.display = h === 'buttons' ? '' : 'none'; slide.style.display = here && h === 'slide' ? 'block' : 'none'; stk.style.display = here && h === 'stick' ? 'block' : 'none'; zone.style.display = here && !arranging && onFoot() && C.walk === 'follow' ? 'block' : 'none';
    cr.style.display = onFoot() ? 'none' : ''; arrange();
  }
  // ---- where each touch button sits: drag it anywhere, make it bigger or smaller
  const NAMES = { left: 'Steer left', right: 'Steer right', slide: 'Slide pad', stick: 'Stick', up: 'Gas', down: 'Brake', drift: 'Drift', nitro: 'Nitro', fire: 'Fire', skill: 'Skill', aim: 'Aim', reload: 'Reload', jump: 'Jump', low: 'Crouch / slide', view: 'View', pause: 'Pause / settings', call: 'Call rival', gear: 'Gear − / +', shift: 'Shift',
    map: 'Track map', info: 'Race info', order: 'Positions', dial: 'Speed dial', revs: 'Rev bar', card: 'Call card' };
  const OLDEN = Object.keys(NAMES);               // what a call card keeps clear of
  Object.assign(NAMES, { fire2: 'Second fire', kit: 'Medkit', trunk: 'Trunkbox', door: 'Get in / out', ping: 'Ping', mic: 'Microphone', mini: 'Round map', count: 'Cars left', kills: 'Eliminations', squad: 'Squad', life: 'Health', guns: 'Weapons and swap', speed: 'Speed', alert: 'Warnings', news: 'Messages', streak: 'Knockout banner', drop: 'Drop', coach: 'Tips', watch: 'Watch bar', mates: 'Watch your squad', pings: 'Ping choices', tow: 'Slipstream', words: 'Announcer', tips: 'Race messages',
    radar: 'Radar', score: 'Scores', health: 'Health', clock: 'Clock', knocks: 'Knockouts', bars: 'Gun bars', pick: 'Pick up', mode: 'Mode info' });
  const CARD = { card: 'coCard', map: 'hMap', info: 'hProg', order: 'hPos', dial: 'gauge', revs: 'dgb', shift: 'dgs', stick: 'stk', fire2: 'fire2', slide: 'slide', call: 'coCall', pause: 'pz', gear: 'gbox', pick: 'ggc', mode: 'mhud', words: 'vsub', tips: 'mpop', tow: 'tow' };      // the revs and Shift are the drag race's
  const IN = { fire: '#arh [data-a=fire]', skill: '#arh [data-a=skill]', kit: '#rfh .ki', trunk: '#rfh .tb', door: '#rfh .gf', ping: '#rfh .pg', mic: '#rfh .vo', mini: '#rfh .mm', count: '#rfh .top', kills: '#rfh .feed', squad: '#rfh .sq', life: '#rfh .bx', guns: '#rfh .wc', speed: '#rfh .sv', alert: '#rfh .warn', news: '#rfh .m', streak: '#hits .k', drop: '#rfh .dp', coach: '#rfh .cg', watch: '#rfh .sp', mates: '#rfh .pk', pings: '#rfh .pm', radar: '#arh>canvas', score: '#arh .board', health: '#arh .me-box', clock: '#arh .top', knocks: '#arh .feed', bars: '#grh .p' };
  const thing = (k) => CARD[k] ? $(CARD[k]) : k === 'view' ? (typeof vb === 'undefined' ? null : vb) : document.querySelector(IN[k] || `[data-k=${k}]`);
  // What there is on the screen, one kind of match at a time. On foot has a layout of its own; until it is changed it follows the car's.
  const GO = ['left', 'right', 'slide', 'stick', 'up', 'down', 'drift', 'nitro', 'pause'], RIFT = ['fire', 'fire2', 'skill', 'door', 'ping', 'mic', 'mini', 'count', 'kills', 'squad', 'life', 'guns', 'alert', 'news', 'streak', 'coach', 'mates', 'pings'];
  const VIEWS = { race: ['Race', [...GO, 'view', 'call', 'gear', 'map', 'info', 'order', 'dial', 'tow', 'words', 'tips', 'card'], ''], gun: ['Gun race', [...GO, 'fire', 'fire2', 'bars', 'pick', 'view', 'map', 'info', 'order', 'dial', 'tow', 'words', 'tips', 'call'], 'gun-race'], arena: ['Stadium', [...GO, 'fire', 'fire2', 'skill', 'radar', 'score', 'health', 'clock', 'knocks'], 'arena-on arena-tch'], rift: ['Riftfall', [...GO, ...RIFT, 'speed', 'aim', 'kit', 'trunk'], 'arena-on arena-tch rift-on'], foot: ['On foot', ['stick', 'jump', 'low', 'pause', ...RIFT, 'aim', 'reload'], 'arena-on arena-tch rift-on on-foot'], drop: ['Dropping', ['pause', 'mini', 'count', 'kills', 'squad', 'ping', 'mic', 'news', 'drop', 'coach'], 'arena-on arena-tch rift-on'], watch: ['Watching', ['pause', 'mini', 'count', 'kills', 'squad', 'watch'], 'arena-on arena-tch rift-on'], drag: ['Drag race', ['up', 'pause', 'shift', 'revs'], 'drag-on'] };
  let view = 'race'; const key = (k) => onFoot() ? 'f.' + k : k, HANDY = new Set(['stick', 'jump', 'low', 'fire', 'fire2', 'skill', 'aim', 'reload', 'door']), spot = (k) => onFoot() ? place['f.' + k] || (HANDY.has(k) ? undefined : place[k]) : place[k];      // what the hands use on foot stands elsewhere, so it does not follow the car's
  const outer = (k) => /^(left|right|up|down|drift|nitro|slide|stick)$/.test(k) ? C.size / 100 : 1;      // these already carry the overall size
  const SEE = ['left', 'right', 'slide', 'up', 'down', 'drift', 'nitro', 'fire', 'skill', 'aim', 'reload', 'jump', 'low', 'shift', 'stick', 'fire2', 'guns', 'kit', 'trunk', 'door', 'ping', 'mic'];
  function arrange() {
    const w = $('stage').clientWidth, h = $('stage').clientHeight;
    if (window.callout) callout.fit();
    for (const k in NAMES) {
      const e = thing(k); if (!e || k === 'card') continue; const [dx, dy, s] = k === 'map' && inside && !garage ? [0, 0, 1] : spot(k) || [0, 0, 1], o = outer(k);
      e.style.translate = dx || dy ? `${(dx * w / o).toFixed(1)}px ${(dy * h / o).toFixed(1)}px` : ''; e.style.scale = s === 1 ? '' : s; { const t = spot(k), q = t && t[3] != null && !(k === 'map' && inside && !garage) ? t[3] : 1; e.style.filter = q >= 1 ? '' : `opacity(${arranging ? Math.max(.3, q) : q})`; }
      if (k === 'pause') { const t = spot(k); if (t && t[3] < .6) e.style.filter = 'opacity(.6)'; if (t && e.offsetWidth) { const b = box(e), X1 = Math.max(0, -b[0]) - Math.max(0, b[0] + b[2] - w), Y1 = Math.max(0, -b[1]) - Math.max(0, b[1] + b[3] - h); if (X1 || Y1) e.style.translate = `${(dx * w + X1).toFixed(1)}px ${(dy * h + Y1).toFixed(1)}px`; } }      // always in sight
      if (SEE.includes(k)) e.style.opacity = C.opacity === 100 ? '' : C.opacity / 100;
      if (k === 'fire' || k === 'skill') for (const c of [k === 'fire' && $('grFire'), touch && document.querySelector(k === 'fire' ? '#rfh .fi' : '#rfh .sk')]) if (c) for (const q of ['translate', 'scale', 'opacity', 'filter']) c.style[q] = e.style[q];      // the gun race and Riftfall have their own
      if (k === 'mini') { const n = document.querySelector('#rfh .pl'); if (n) n.style.translate = `${(dx * w).toFixed(1)}px ${(dy * h + 66 * (s - 1)).toFixed(1)}px`; }      // the name of the place hangs under the round map
    }
  }
  addEventListener('resize', () => setTimeout(arrange, 0)); let wasIn = false, wasFoot = false; setInterval(() => { const f = onFoot(); if (f !== wasFoot) { wasFoot = f; if (!f || touch) K.drift = false; if (touch) for (const k of ['up', 'down', 'left', 'right', 'nitro']) K[k] = false; layout(); } if (locked() && (!f || menuUp())) document.exitPointerLock(); if (inside !== wasIn) { wasIn = inside; arrange(); } second(); if (arranging && dress) dress(); }, 250);      // the helmet view keeps the map in its own corner
  const seen = (k) => { if (k === 'fire' || k === 'skill') { const c = document.body.classList; if (c.contains('rift-on')) return document.querySelector(k === 'fire' ? '#rfh .fi' : '#rfh .sk'); if (k === 'fire' && c.contains('gun-race') && $('grFire')) return $('grFire'); } return thing(k); };        // each kind of match shows its own fire button; they stand in one place
  let stopArranging = null, dress = null;
  const at = (x, y) => $('stage').classList.contains('rot') ? [y, innerWidth - x] : [x, y];              // page to stage
  const box = (e) => { const b = e.getBoundingClientRect(), p = at(b.left, b.top), q = at(b.right, b.bottom); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])]; };
  /** [x, y, w, h] on the stage of every button and read-out that shows now. */
  const boxes = () => [...OLDEN.filter((k) => k !== 'card').map(seen), document.querySelector('#grh .p'), $('mhud')].filter((e) => { if (!e || e.offsetWidth < 10 || !e.getClientRects().length) return false; const c = getComputedStyle(e); return c.visibility !== 'hidden' && +c.opacity > .05; }).map(box);
  // The buttons are moved over the real race screen: the paused race itself, or, from the garage, the car on the grid.
  let preview = false;
  const inMatch = () => !!(window.privateMatch && (privateMatch.state.active || privateMatch.state.battle));
  function startArranging() {
    if (arranging) return; preview = garage; if (preview) { garage = false; reset(); ui(); }
    const st = $('stage'), keep = JSON.stringify(place), bar = document.createElement('div'), veil = document.createElement('div');
    arranging = true; let sel = null, drag = null, moved = false; veil.id = 'arrV'; bar.id = 'arrB'; st.append(veil, bar); st.classList.add('arr'); pg.style.display = 'none'; const bc = document.body.classList, rf = $('rfh'), rfWas = rf && rf.className, had = {};
    view = preview ? 'race' : bc.contains('on-foot') ? 'foot' : bc.contains('rift-on') ? rf && rf.dataset.v || 'rift' : bc.contains('arena-on') ? 'arena' : bc.contains('gun-race') ? 'gun' : bc.contains('drag-on') ? 'drag' : 'race';
    const bare = () => { for (const k in NAMES) for (const e of [thing(k), seen(k)]) if (e) { e.classList.remove('arrT', 'arrH', 'arrE', 'arrS'); for (const q of ['--ad', '--ao']) e.style.removeProperty(q); } };
    /** Everything this kind of match has, shown at once; the rest out of the way. */
    dress = () => { const L = VIEWS[view][1]; for (const k in NAMES) { const e = seen(k); if (!e) continue; const on = L.includes(k) && (k !== 'fire2' || C.fire2) && k !== 'card' && uses(k) && !(k === 'pick' && !e.innerHTML); e.classList.toggle('arrT', on); e.classList.toggle('arrH', !L.includes(k)); e.classList.toggle('arrS', k === sel); if (!on) continue; e.style.setProperty('--ad', { count: 'flex', guns: 'flex', watch: 'flex', pings: 'flex', tow: 'flex', pick: 'flex', mode: 'flex', bars: 'flex', fire2: 'grid' }[k] || 'block'); if (SEE.includes(k)) e.style.setProperty('--ao', C.opacity / 100); if (!/^(CANVAS|BUTTON)$/.test(e.tagName) && /^(bars|info|order|kills|squad|score|knocks|clock|mode|alert|news|streak|words|tips|coach)$/.test(k)) { e.dataset.nm = NAMES[k]; e.classList.toggle('arrE', !e.textContent.trim()); } } };
    const undress = () => { bare(); if (window.callout) callout.demo(false); if (preview) { for (const c in had) if (!had[c]) bc.remove(c); for (const c in had) delete had[c]; if (rf) rf.className = rfWas; } };
    const turnTo = (v) => { undress(); view = v; if (preview) { for (const c of VIEWS[v][2].split(' ').filter(Boolean)) { had[c] = bc.contains(c); bc.add(c); } if (rf) rf.className = 'sqd net' + (v === 'foot' ? ' foot' : ''); } if (VIEWS[v][1].includes('card') && window.callout) callout.demo(true); layout(); dress(); };
    if (preview && window.ICONS && rf) for (const [q, n, z] of [['.fi span', 'fire', 42], ['.sk span', 'skill', 40], ['.ki span', 'med', 32], ['.gf span', 'exit', 40]]) { const e = rf.querySelector(q); if (e && !e.innerHTML) e.innerHTML = n === 'skill' ? 'SKILL' : ICONS(n, z); }
    if (preview && rf) for (const [q, t] of [['.hn', '100'], ['.sd', '0 km/h'], ['.wp', '<em>Weapon</em><small>120</small>'], ['.w2 em', 'Spare'], ['.dp', 'DROP'], ['.sp b', 'Your squad']]) { const e = rf.querySelector(q); if (e && !e.innerHTML) e.innerHTML = t; } if (preview && rf) rf.querySelector('.w2').classList.remove('no');
    turnTo(view); { const e = seen('pick'); if (preview && e && !e.innerHTML) e.innerHTML = '<i></i><span><b>Weapon</b><small>Tap to take it</small></span><em>TAKE</em>'; }
    const start = (k) => { if (place[key(k)]) return; const b = k === 'card' && box(seen(k)); place[key(k)] = spot(k) ? spot(k).slice() : b ? [(b[0] + b[2] / 2) / st.clientWidth, (b[1] + b[3] / 2) / st.clientHeight, 1] : [0, 0, 1]; };
    const keepIn = (k) => {                                                                         // never lose a button off the screen
      const e = seen(k), b = box(e), w = st.clientWidth, h = st.clientHeight, t = place[key(k)]; if (!b[2] || !t) return; if (k === 'card') { t[0] = (b[0] + b[2] / 2) / w; t[1] = (b[1] + b[3] / 2) / h; return; }
      t[0] += (Math.max(0, -b[0]) - Math.max(0, b[0] + b[2] - w)) / w; t[1] += (Math.max(0, -b[1]) - Math.max(0, b[1] + b[3] - h)) / h; arrange();
    };
    const put = () => { const was = JSON.parse(keep), diff = (L) => L.some((k) => JSON.stringify(was[k]) !== JSON.stringify(place[k]) || JSON.stringify(was['f.' + k]) !== JSON.stringify(place['f.' + k])); if (diff(['left', 'right', 'slide', 'stick', 'up', 'down', 'drift', 'nitro'])) C.drive = 'own'; if (diff(['fire', 'fire2'])) C.shoot = 'own'; store(); try { save('apex-layout', JSON.stringify(place)); } catch (e) {} };
    const keys = () => VIEWS[view][1].filter((k) => { const e = seen(k); return e && e.offsetWidth > 9 && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; });
    const mark = () => { for (const k in NAMES) { const e = seen(k); if (e) e.classList.toggle('arrS', k === sel); } };
    const clear = () => {                                                                           // the box sits where it covers the fewest buttons
      const w = bar.offsetWidth, h = bar.offsetHeight, W = st.clientWidth, H = st.clientHeight, bs = keys().map((k) => box(seen(k))); let best = null;
      for (const fy of [.5, .4, .6, .3, .7, .2, .8, .1, .9]) for (const fx of [.5, .4, .6, .3, .7]) {
        const x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, fx * W)), y = Math.max(h / 2 + 4, Math.min(H - h / 2 - 4, fy * H));
        const over = bs.reduce((n, b) => n + Math.max(0, Math.min(b[0] + b[2], x + w / 2) - Math.max(b[0], x - w / 2)) * Math.max(0, Math.min(b[1] + b[3], y + h / 2) - Math.max(b[1], y - h / 2)), 0);
        if (!best || over < best[0] - 1) best = [over, x, y];
      }
      bar.style.left = best[1] + 'px'; bar.style.top = best[2] + 'px';
    };
    const seenAt = (k) => { const t = spot(k); return t && t[3] != null ? t[3] : 1; }, EYE = '<svg width="17" height="11" viewBox="0 0 17 11" fill="none" stroke="currentColor" stroke-width="1.6" style="vertical-align:-1px;margin-right:3px"><path d="M1 5.500C3 2.500 5.500 1 8.500 1S14 2.500 16 5.500C14 8.500 11.500 10 8.500 10S3 8.500 1 5.500z"/><circle cx="8.500" cy="5.500" r="1.800"/></svg>';
    const show = () => {
      mark(); bar.innerHTML = `${preview ? `<span class="vw">${Object.keys(VIEWS).map((v) => `<button data-v="${v}" class="${v === view ? 'on' : ''}">${VIEWS[v][0]}</button>`).join('')}</span>` : ''}<span class="g"><b data-mv>${sel ? NAMES[sel] : 'Drag anything'}</b>${sel ? `<button data-z="-1" aria-label="Smaller">−</button><i>${Math.round((spot(sel) || [0, 0, 1])[2] * 100)}%</i><button data-z="1" aria-label="Bigger">+</button><button data-o="-1" aria-label="Fainter">${EYE}−</button><i>${seenAt(sel) ? Math.round(seenAt(sel) * 100) + '%' : 'Hidden'}</i><button data-o="1" aria-label="Clearer">${EYE}+</button>` : ''}<button data-c="reset">${sel ? 'Reset this' : 'Reset all'}</button><button data-c="undo">Cancel</button><button data-c="ok" class="on">Save</button></span>`;
      bar.querySelectorAll('[data-z]').forEach((b) => { b.onclick = () => { if (!sel || !arranging) return; start(sel); const t = place[key(sel)]; t[2] = Math.max(.5, Math.min(2.5, Math.round((t[2] + b.dataset.z * .1) * 10) / 10)); arrange(); keepIn(sel); show(); }; });
      bar.querySelectorAll('[data-o]').forEach((b) => { b.onclick = () => { if (!sel || !arranging) return; start(sel); const t = place[key(sel)], least = sel === 'pause' ? .6 : SEE.includes(sel) || sel === 'drop' || sel === 'watch' || sel === 'mates' || sel === 'pings' || sel === 'pick' ? .2 : 0; t[3] = Math.max(least, Math.min(1, Math.round((seenAt(sel) + b.dataset.o * .2) * 10) / 10)); arrange(); show(); }; });      // what has to be pressed never goes away altogether
      bar.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { if (!arranging) return; sel = null; moved = false; turnTo(b.dataset.v); show(); }; });
      bar.querySelector('[data-c=reset]').onclick = () => { for (const k of sel ? [sel] : VIEWS[view][1]) delete place[key(k)]; sel = null; arrange(); show(); };
      bar.querySelector('[data-c=undo]').onclick = () => { for (const k in place) delete place[k]; Object.assign(place, JSON.parse(keep)); end(); };
      bar.querySelector('[data-c=ok]').onclick = () => { put(); end(); };
      { const m = bar.querySelector('[data-mv]'); let g = null; m.onpointerdown = (e) => { const p = at(e.clientX, e.clientY); g = [p[0] - parseFloat(bar.style.left), p[1] - parseFloat(bar.style.top)]; m.setPointerCapture(e.pointerId); }; m.onpointermove = (e) => { if (!g) return; const p = at(e.clientX, e.clientY), w = bar.offsetWidth / 2, h = bar.offsetHeight / 2; moved = true; bar.style.left = Math.max(w, Math.min(st.clientWidth - w, p[0] - g[0])) + 'px'; bar.style.top = Math.max(h, Math.min(st.clientHeight - h, p[1] - g[1])) + 'px'; }; m.onpointerup = m.onpointercancel = () => { g = null; }; }      // its name is a handle
      if (!drag && !moved) clear();
    };
    const eat = (e) => { if (!drag && bar.contains(e.target)) return false; e.preventDefault(); e.stopPropagation(); return true; };
    const dn = (e) => {
      if (!eat(e) || (drag && !e.isPrimary)) return; const [x, y] = at(e.clientX, e.clientY);
      const at1 = keys().map((k) => { const b = box(seen(k)); return [k, Math.hypot(Math.max(b[0] - x, 0, x - b[0] - b[2]), Math.max(b[1] - y, 0, y - b[1] - b[3])), b[2] * b[3]]; }).filter((q) => q[1] < 14).sort((a, b) => a[1] - b[1] || a[2] - b[2]), had1 = at1.find((q) => q[0] === sel && q[1] === 0), hit = had1 || at1[0];
      // Where things lie on top of each other the one already chosen stays in hand; another tap on it takes the next one down.
      const under = had1 ? at1.filter((q) => q[1] === 0).map((q) => q[0]) : [];
      sel = hit ? hit[0] : null; if (hit) { start(sel); drag = { id: e.pointerId, x, y, a: place[key(sel)][0], b: place[key(sel)][1], next: under.length > 1 ? under[(under.indexOf(sel) + 1) % under.length] : null }; } show(); bar.style.opacity = drag ? .15 : '';
    };
    const mvd = (e) => { if (!eat(e) || !drag || e.pointerId !== drag.id) return; const [x, y] = at(e.clientX, e.clientY), t = place[key(sel)]; if (Math.hypot(x - drag.x, y - drag.y) > 6) drag.next = null; t[0] = drag.a + (x - drag.x) / st.clientWidth; t[1] = drag.b + (y - drag.y) / st.clientHeight; arrange(); keepIn(sel); };
    const upd = (e) => { if (eat(e) && drag && e.pointerId === drag.id) { if (drag.next && e.type === 'pointerup') sel = drag.next; drag = null; show(); bar.style.opacity = ''; if (!moved) clear(); } }, EV = [['pointerdown', dn], ['pointermove', mvd], ['pointerup', upd], ['pointercancel', upd], ['click', eat]];
    for (const [n, f] of EV) st.addEventListener(n, f, true);
    function end() { for (const [n, f] of EV) st.removeEventListener(n, f, true); sel = null; undress(); arranging = false; stopArranging = dress = null; veil.remove(); bar.remove(); st.classList.remove('arr'); const begun = rolling() || inMatch() && preview;
      if (preview && !begun) { garage = true; ui(); } preview = false; layout(); if (!begun) open();
    }
    stopArranging = end; show(); const p0 = pick0; pick0 = ''; if (preview && p0) { turnTo(p0); show(); }
  }
  // ---- ready-made layouts. A card moves the buttons for one job and leaves the rest where they are.
  let pick0 = '';
  const inset = () => { const p = document.createElement('div'); p.style.cssText = 'position:absolute;visibility:hidden;padding:0 var(--r) 0 var(--l)'; $('stage').appendChild(p); const c = getComputedStyle(p), v = [parseFloat(c.paddingLeft) || 0, parseFloat(c.paddingRight) || 0]; p.remove(); return v; };
  const DRIVE = ['left', 'right', 'slide', 'stick', 'up', 'down', 'drift', 'nitro'], wipe = (L) => { for (const k of L) { delete place[k]; delete place['f.' + k]; } };
  function setDrive(id) {
    const W = $('stage').clientWidth, H = $('stage').clientHeight, z = C.size / 100, [L, Rr] = inset(), at0 = (c) => 14 + (c - 14) * z; wipe(DRIVE); C.drive = id; C.touch = id === 'std' || id === 'swap' ? 'buttons' : id;
    // Middles in pixels from the near edges, as they stand when nothing was moved.
    const B = { left: [L + at0(51), at0(51)], right: [L + at0(135), at0(51)], up: [W - Rr - at0(45), at0(45)], down: [W - Rr - at0(117), at0(45)], drift: [W - Rr - at0(45), at0(117)], nitro: [W - Rr - at0(117), at0(117)] }, to = (k, x, y, s) => { place[k] = [(x - B[k][0]) / W, (B[k][1] - y) / H, s || 1]; };
    if (id === 'swap') { to('up', L + at0(45), at0(45)); to('down', L + at0(117), at0(45)); to('drift', L + at0(45), at0(117)); to('nitro', L + at0(117), at0(117)); to('right', W - Rr - at0(48), at0(48), .9); to('left', W - Rr - at0(124), at0(48), .9); }
    if (id === 'tilt') { to('up', W - Rr - at0(52), at0(52), 1.2); to('nitro', W - Rr - at0(52), at0(132)); to('down', L + at0(52), at0(52), 1.2); to('drift', L + at0(52), at0(132)); }
    if (C.shoot !== 'own') setShoot(C.shoot);
  }
  function setShoot(id) {
    const W = $('stage').clientWidth, H = $('stage').clientHeight, [L, Rr] = inset(); wipe(['fire', 'fire2']); C.shoot = id; C.fire2 = id === 'both';
    // The left thumb's fire button stands beside the steering, clear of the squad's list; the slide pad reaches further, so there it goes above.
    if (id === 'right') return; const side = C.drive === 'slide' ? 16 : 0, x = L + 191 - side, up2 = (C.drive === 'slide' ? 24 : 0) / H; if (id === 'left') { place.fire = [(x - (W - Rr - 191)) / W, -up2, 1]; place['f.fire'] = [(L + 191 - (W - Rr - 174)) / W, 8 / H, 1]; } else if (up2) place.fire2 = [-side / W, -up2, 1];
  }
  const DOT = (x, y, r, on) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${on ? '#d6201f' : '#ffffff24'}" stroke="#fff" stroke-width="1.200"/>`, ARW = (x, y, a) => `<path d="M-2.500 2.500 2 0-2.500-2.500" transform="translate(${x} ${y}) rotate(${a})" fill="none" stroke="#fff" stroke-width="1.600"/>`, scr = (t) => `<svg viewBox="0 0 120 56" aria-hidden="true"><rect width="120" height="56" fill="#2b2e33"/><path d="M0 34 60 22l60 12v22H0z" fill="#1c1e21"/>${t}</svg>`;
  const ST = (x) => DOT(x, 45, 7) + ARW(x, 45, 180) + DOT(x + 17, 45, 7) + ARW(x + 17, 45, 0), GB = (x, m) => DOT(m ? x : x + 14, 46, 6, 1) + ARW(m ? x : x + 14, 46, -90) + DOT(m ? x + 14 : x, 46, 6) + DOT(x, 32, 6) + DOT(x + 14, 32, 6), STK = (x, y) => DOT(x, y, 11) + `<circle cx="${x + 3}" cy="${y - 3}" r="4.500" fill="#fff"/>`, FR = (x, y) => DOT(x, y, 7, 1) + `<path d="M${x - 3} ${y}h6M${x} ${y - 3}v6" stroke="#fff" stroke-width="1.400"/>`;
  const SETS = {
    drive: [['std', 'Steer left, gas right', ST(12) + GB(94)], ['swap', 'Gas left, steer right', GB(11, 1) + ST(90)], ['stick', 'Stick', STK(19, 40) + GB(94)], ['slide', 'Slide pad', '<rect x="6" y="36" width="42" height="16" rx="8" fill="#ffffff24" stroke="#fff" stroke-width="1.200"/><circle cx="27" cy="44" r="5.500" fill="#fff"/>' + GB(94)], ['tilt', 'Tilt the phone', '<path d="M46 14a20 20 0 0 1 28 0M46 14l1-5M46 14l5 1M74 14l-1-5M74 14l-5 1" fill="none" stroke="#fff" stroke-width="1.600"/>' + DOT(14, 45, 8) + DOT(14, 30, 6) + DOT(106, 45, 8, 1) + ARW(106, 45, -90) + DOT(106, 30, 6)]],
    walk: [['fixed', 'Stick stays put', STK(19, 40)], ['follow', 'Stick follows your thumb', '<rect x="3" y="14" width="46" height="39" rx="5" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="3 3"/>' + STK(28, 34)]],
    shoot: [['right', 'Fire on the right', STK(19, 40) + FR(100, 40)], ['both', 'Fire on both sides', STK(19, 42) + FR(42, 28) + FR(100, 40)], ['left', 'Fire on the left', STK(19, 42) + FR(42, 28)]],
  };
  const cards = (g, t) => `<h3>${t}</h3><div class="pc">${SETS[g].map(([id, n, d]) => `<button data-set="${g}" data-id="${id}" class="${C[g] === id ? 'on' : ''}" aria-pressed="${C[g] === id}">${scr(d)}${n}</button>`).join('')}${g === 'walk' ? '' : `<button data-own="${g}" class="${C[g] === 'own' ? 'on' : ''}" aria-pressed="${C[g] === 'own'}">${scr('<path d="M60 14v24M48 26h24" stroke="#fff" stroke-width="3" stroke-linecap="round"/>')}Your own</button>`}</div>`;
  const keepPlace = () => { try { save('apex-layout', JSON.stringify(place)); } catch (e) {} };
  // Three layouts to keep and go back to.
  const PART = ['look', 'touch', 'size', 'opacity', 'auto', 'drive', 'walk', 'shoot', 'fire2', 'cardcol', 'cardbg', 'names', 'cross']; let slots = [0, 0, 0]; try { const q = JSON.parse(load('apex-layouts') || '[]'); slots = slots.map((_, i) => q[i] && q[i].p && q[i].c ? q[i] : 0); } catch (e) {}
  const keepSlot = (i) => { slots[i] = { p: JSON.parse(JSON.stringify(place)), c: Object.fromEntries(PART.map((k) => [k, C[k]])) }; try { save('apex-layouts', JSON.stringify(slots)); } catch (e) {} };
  function useSlot(i) { const q = slots[i], d = def(); if (!q) return; for (const k in place) delete place[k]; for (const k in q.p) if (fits(q.p[k])) place[k] = q.p[k].slice(); for (const k of PART) if (typeof q.c[k] === typeof d[k]) C[k] = q.c[k]; if (C.walk !== 'follow') C.walk = 'fixed'; }
  let autoOn = false;
  function frame() {
    pad(); if (arranging && rolling()) stopArranging();               // a friend's match started meanwhile
    if (touch && C.auto) { const want = rolling() && !K.down; if (want !== autoOn) { autoOn = want; K.up = want; } }
    if (touch) slide.style.visibility = stk.style.visibility = zone.style.visibility = garage && !arranging ? 'hidden' : '';
    requestAnimationFrame(frame);
  }

  // ---- the Controls page
  const nice = (c) => !c ? '—' : ({ Space: 'Space', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Left Alt', AltRight: 'Right Alt', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Escape: 'Esc' }[c] || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num '));
  const label = (a) => C.keys[a].filter(Boolean).map(nice).join(' / ') || 'not set';
  const pg = document.createElement('div'); pg.id = 'ctl'; $('stage').appendChild(pg);
  function draw(msg) {
    const top0 = pg.scrollTop, sl = (k, n, a, b, step, u) => `<div class="r"><span>${n}</span><input type="range" data-s="${k}" min="${a}" max="${b}" step="${step}" value="${C[k]}" aria-label="${n}"><span class="v">${C[k]}${u}</span></div>`;
    const TOUCH = `<div class="r"><span>Move, resize, fade or hide anything on the screen</span><button data-arr class="on">Arrange buttons</button></div>${cards('drive', 'DRIVING')}${cards('walk', 'ON FOOT')}${cards('shoot', 'FIRE BUTTON')}
<h3>YOUR SAVED LAYOUTS</h3><div class="r">${slots.map((q, i) => `<div class="sv">${i + 1}<button data-keep="${i}">Save</button>${q ? `<button data-use="${i}" class="on">Use</button>` : '<span style="opacity:.6">Empty</span>'}</div>`).join('')}</div><h3>SIZE AND FEEL</h3>${sl('size', 'All buttons size', 70, 150, 5, '%')}${sl('opacity', 'Button visibility', 20, 100, 5, '%')}${sl('tilt', 'Tilt for full lock', 10, 45, 1, '°')}<div class="r"><span>Auto accelerate</span><button data-auto class="${C.auto ? 'on' : ''}">${C.auto ? 'On' : 'Off'}</button></div>`;
    pg.innerHTML = `<div class="w"><div class="top"><h2>CONTROLS</h2><div><button data-reset>Reset</button> <button class="on" data-x>Done</button></div></div><div style="min-height:20px;color:#fff;margin-top:6px">${msg || (touch ? 'Set the game up the way you like to hold your phone.' : 'Click a key to change it. Each action can have two.')}</div>
${touch ? TOUCH + `<div class="r"><span>Vibration</span><button data-buzz class="${C.rumble ? 'on' : ''}">${C.rumble ? 'On' : 'Off'}</button></div>` : ''}<div class="r"><span>Riftfall tips</span><button data-coach class="${window.RIFTCOACH && RIFTCOACH.on ? 'on' : ''}">${window.RIFTCOACH && RIFTCOACH.on ? 'On' : 'Off'}</button></div>${touch ? '<p style="margin:8px 0 0;opacity:.8">On foot: the stick walks any way you push it, past its edge you sprint. Drag anywhere else to look and aim.</p>' : '<p style="margin:8px 0 0;opacity:.8">On foot: click the screen, then look and aim with the mouse. Left button fires, right button aims.</p>'}<h3>MATCH SCREEN</h3><div class="r"><span>Cards: weapons, squad, counter, scores</span><button data-cards="glass" class="${C.cardcol !== 'white' ? 'on' : ''}">Dark glass</button><button data-cards="white" class="${C.cardcol === 'white' ? 'on' : ''}">White</button></div>${sl('cardbg', 'Card background', 30, 100, 2, '%')}${sl('names', 'Size of names over cars', 60, 180, 5, '%')}${sl('cross', 'Size of the aiming cross', 60, 200, 5, '%')}<h3>LOOKING</h3>${sl('look', 'Look speed on foot', 30, 250, 5, '%')}<h3>STEERING</h3>${sl('sens', 'Steering sensitivity', 50, 200, 5, '%')}${sl('smooth', 'Steering speed (lower is smoother)', 40, 200, 10, '%')}${sl('dead', 'Gamepad stick dead zone', 0, 40, 1, '%')}
<h3>KEYS</h3><div class="g">${Object.entries(ACT).map(([a, v]) => `<div class="r"><span>${v[0]}</span>${[0, 1].map((i) => `<button data-a="${a}" data-i="${i}">${nice(C.keys[a][i])}</button>`).join('')}</div>`).join('')}</div>
${touch ? '' : TOUCH}<h3>GAMEPAD</h3><p style="margin:0;opacity:.8">${padOn ? 'Connected: ' + padName.replace(/[<>&]/g, '').slice(0, 60) : 'Plug one in and press a button.'}<br>Left stick steer · right trigger gas · left trigger brake · A nitro · B handbrake · X fire · Y skill · LB / RB gears · d-pad up call · View camera · Menu pause<br>On foot: left stick walk · right stick look · right trigger fire · left trigger aim · B jump · hold A to sprint · LB crouch or slide</p></div>`;
    pg.scrollTop = top0;
    pg.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { const a = b.dataset.a, i = +b.dataset.i; b.textContent = 'Press a key'; b.classList.add('on'); capture = (code) => { const m = bind(a, i, code); draw(m); }; }; });
    pg.querySelectorAll('[data-s]').forEach((r) => { r.oninput = () => { C[r.dataset.s] = +r.value; r.nextElementSibling.textContent = r.value + (r.dataset.s === 'tilt' ? '°' : '%'); layout(); store(); }; });
    pg.querySelectorAll('[data-set]').forEach((b) => { b.onclick = async () => {
      const g = b.dataset.set, id = b.dataset.id; analog = null; let m = '';
      if (g === 'drive') { setDrive(id); if (id === 'tilt') try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') { setDrive('std'); m = 'The phone did not allow motion sensors.'; } } catch (e) { setDrive('std'); m = 'Motion sensors are not available here.'; } }
      else if (g === 'walk') { C.walk = id; delete place['f.stick']; } else setShoot(id);
      store(); keepPlace(); layout(); draw(m);
    }; });
    const own = (v) => { if (!touch) { draw('Open the game on a phone or tablet to arrange its buttons.'); return; } pick0 = v; startArranging(); }; pg.querySelectorAll('[data-own]').forEach((b) => { b.onclick = () => own(b.dataset.own === 'shoot' ? 'rift' : ''); });
    pg.querySelectorAll('[data-keep]').forEach((b) => { b.onclick = () => { keepSlot(+b.dataset.keep); draw(`Saved as layout ${+b.dataset.keep + 1}.`); }; }); pg.querySelectorAll('[data-use]').forEach((b) => { b.onclick = () => { useSlot(+b.dataset.use); store(); keepPlace(); layout(); draw(`Layout ${+b.dataset.use + 1} is on.`); }; });
    pg.querySelector('[data-arr]').onclick = () => own('');
    pg.querySelectorAll('[data-cards]').forEach((b) => { b.onclick = () => { C.cardcol = b.dataset.cards; store(); layout(); draw(); }; });
    pg.querySelector('[data-auto]').onclick = () => { C.auto = !C.auto; if (!C.auto && autoOn) { autoOn = false; K.up = false; } store(); draw(); };
    { const b = pg.querySelector('[data-coach]'); if (b) b.onclick = () => { if (RIFTCOACH.on) RIFTCOACH.stop(); else RIFTCOACH.again(); draw(); }; }
    { const b = pg.querySelector('[data-buzz]'); if (b) b.onclick = () => { C.rumble = !C.rumble; store(); draw(); if (C.rumble) try { navigator.vibrate && navigator.vibrate(40); } catch (e) {} }; }
    pg.querySelector('[data-reset]').onclick = () => { C = def(); window.CONTROLS.cfg = C; for (const k in place) delete place[k]; try { save('apex-layout', '{}'); } catch (e) {} store(); layout(); draw('Controls are back to standard.'); };
    pg.querySelector('[data-x]').onclick = () => { capture = null; pg.style.display = 'none'; };
  }
  // Escape cancels, Backspace clears; a key already used for something else that matters at the same time moves here.
  const ARENA = ['fire', 'skill'], RACE = ['gearUp', 'gearDown', 'call'];
  function bind(a, i, code) {
    if (code === 'Escape' && a !== 'pause') return ''; if (code === 'Backspace') { if (HOLD.slice(0, 4).includes(a) && !C.keys[a][1 - i]) return 'Driving needs at least one key.'; C.keys[a][i] = ''; store(); return ''; }
    let msg = ''; for (const b in ACT) { if ((ARENA.includes(a) && RACE.includes(b)) || (RACE.includes(a) && ARENA.includes(b))) continue; C.keys[b].forEach((c, j) => { if (c === code && !(b === a && j === i)) { C.keys[b][j] = ''; if (b !== a) msg = `${nice(code)} was "${ACT[b][0]}". That now has: ${label(b)}.`; } }); }
    C.keys[a][i] = code; store(); return msg;
  }
  const open = () => { draw(); pg.style.display = 'block'; };
  try { btn('Controls', $('m'), open); } catch (e) {}
  window.CONTROLS = { move, looked, get locked() { return locked(); }, save: store, steer: steerNow, rate, open, label, bind, boxes, cfg: C, place, arrange: startArranging, get pad() { return padOn; } };
  if (window.arenaMount) window.arenaMount();       // its touch buttons can be arranged too
setTimeout(arrange, 0);             // the pause button is made later
  layout(); requestAnimationFrame(frame);
})();
