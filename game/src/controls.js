// Controls: rebindable keys, gamepad support, steering sensitivity and touch steering styles, saved
// on this device. Driving keys go straight to the game's key state (K); the one-shot actions
// (view, gears, fire, skill, call) are replayed as the keys the game already listens for.
// Exposes window.CONTROLS {steer(), rate(), open(), label(action), cfg}.
(() => {
  if (typeof K === 'undefined') return;
  const ACT = {
    up: ['Accelerate', ['KeyW', 'ArrowUp']], down: ['Brake / reverse', ['KeyS', 'ArrowDown']], left: ['Steer left', ['KeyA', 'ArrowLeft']], right: ['Steer right', ['KeyD', 'ArrowRight']],
    drift: ['Handbrake', ['Space', '']], nitro: ['Nitro', ['ShiftLeft', 'ShiftRight']], view: ['Change view', ['KeyC', '']], gearUp: ['Gear up (manual)', ['KeyE', '']], gearDown: ['Gear down (manual)', ['KeyQ', '']],
    call: ['Call your rival', ['KeyP', '']], fire: ['Fire (hold for the gun)', ['KeyF', '']], skill: ['Arena: special skill', ['KeyE', '']], aim: ['Riftfall: aim through the sight', ['KeyX', '']], reload: ['Riftfall: new magazine. Gun Race 20: pick up', ['KeyT', '']], pause: ['Pause', ['Escape', '']],
  };
  const HOLD = ['up', 'down', 'left', 'right', 'drift', 'nitro'], KEYOF = { view: 'c', gearUp: 'e', gearDown: 'q', call: 'p', fire: 'f', skill: 'e', aim: 'x', reload: 't' };
  const OLD = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyC', 'KeyE', 'KeyQ', 'KeyP', 'KeyF']);
  const PADBTN = { nitro: 0, drift: 1, fire: 2, skill: 3, gearDown: 4, gearUp: 5, view: 8, pause: 9, call: 12, aim: 11, reload: 13 }; // standard layout: A B X Y LB RB View Menu, d-pad up, right stick pressed, d-pad down
  const def = () => ({ keys: Object.fromEntries(Object.entries(ACT).map(([k, v]) => [k, v[1].slice()])), sens: 100, smooth: 100, dead: 12, touch: 'buttons', size: 100, auto: false, tilt: 25, rumble: true, opacity: 100 });
  // `card`, the call card, is [x, y, size] of its middle instead, and missing while it finds its own place.
  const place = {};                               // button -> [dx, dy, size]: moved by that share of the screen's width and height
  try { const s = JSON.parse(load('apex-layout') || '{}'); for (const k in s) if (Array.isArray(s[k]) && s[k].length === 3 && s[k].every(Number.isFinite)) place[k] = s[k]; } catch (e) {}
  let C = def(); try { const s = JSON.parse(load('apex-controls') || '{}'), d = def(); for (const k in d) if (k !== 'keys' && typeof s[k] === typeof d[k]) C[k] = s[k]; for (const a in ACT) if (s.keys && Array.isArray(s.keys[a])) C.keys[a] = [0, 1].map((i) => String(s.keys[a][i] || '')); } catch (e) {}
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
  addEventListener('blur', () => { down.clear(); analog = null; K.fire = false; });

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
    set('up', b(7) > .15); set('down', b(6) > .15); set('left', b(14) > .5); set('right', b(15) > .5);
    for (const a in PADBTN) set(a, b(PADBTN[a]) > .4);
    const x0 = p.axes[0], d = C.dead / 100; if (Math.abs(x0) > d) { const u = (Math.abs(x0) - d) / (1 - d); analog = -Math.sign(x0) * Math.pow(Math.min(1, u), 1.4); held.stick = true; } else if (held.stick) { held.stick = false; analog = null; }
  }

  // ---- touch: buttons, a sliding pad, or tilting the phone
  const cl = $('cl'), cr = $('cr'), slide = document.createElement('div'); slide.id = 'slide'; slide.innerHTML = '<i></i>'; $('stage').appendChild(slide);
  const css = document.createElement('style'); css.textContent = `#slide{position:absolute;left:calc(14px + var(--l));bottom:calc(16px + var(--b));width:220px;height:88px;border-radius:44px;background:#12131488;border:2px solid #fff4;display:none;touch-action:none;z-index:5}
#slide i{position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px;border-radius:50%;background:#ffffffd0;border:2px solid #fff8}
#ctl{position:absolute;inset:0;z-index:60;display:none;overflow:auto;background:#08090ae8;color:#f2f3f5;font:13px/1.4 Inter,system-ui,sans-serif;text-align:left}
#ctl .w{max-width:760px;margin:0 auto;padding:calc(18px + var(--t)) 18px calc(24px + var(--b))}#ctl h2{margin:0;font-size:26px;font-style:italic;font-weight:900}#ctl h3{margin:20px 0 6px;font-size:12px;letter-spacing:2px;opacity:.65}
#ctl .r{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #fff1}#ctl .r span{flex:1}#ctl button{min-width:96px;padding:8px 10px;border-radius:8px;border:1px solid #fff3;background:#1a1b1c;color:#fff;font:600 12px Inter,system-ui,sans-serif;margin:0;cursor:pointer}
#ctl button.on{background:#fff;color:#121314;border-color:#fff}#ctl input[type=range]{width:180px;accent-color:#fff}#ctl .v{flex:0 0 52px!important;text-align:right}#ctl .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:0 26px}#stage.arr>#m,#stage.arr>#ctl,#stage.arr>#pm{visibility:hidden!important}#arrV{position:absolute;inset:0;z-index:70;background:#08090a40;touch-action:none}
#stage.arr #cl,#stage.arr #cr,#stage.arr .arrT{z-index:71!important}#stage.arr .arrT{outline:1.5px dashed #ffffffb0;outline-offset:2px}#stage.arr #pz,body:not(.arena-on) #stage.arr #coCall{display:block!important}#stage.arr>#arh{z-index:71!important}body.gun-race #stage.arr>#grh{display:block!important;z-index:71!important}#stage.arrG #arh .tb button:not(.arrS){filter:opacity(.6)}
body:not(.arena-on) #stage.arr #hPos,body:not(.arena-on) #stage.arr #hProg,body:not(.arena-on) #stage.arr #hMap,body:not(.arena-on) #stage.arr #gauge{display:block!important;z-index:70}#stage.arrG #arh{display:block!important;z-index:71!important}#stage.arrG #arh *{visibility:hidden}#stage.arrG #arh .tb{display:flex!important}#stage.arrG #arh .tb button{visibility:visible}#stage.arr #rfh{display:block!important;z-index:71!important}#stage.arr #rfh *{visibility:hidden}#stage.arr #rfh .am,#stage.arr #rfh .rl{display:block!important}#stage.arr #rfh .am,#stage.arr #rfh .rl,#stage.arr #rfh .am span,#stage.arr #rfh .rl span{visibility:visible}
#stage.arr .arrS{outline:3px solid #ffd23a!important;outline-offset:3px}#arrB{position:absolute;z-index:72;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:8px;padding:10px 14px;border-radius:14px;background:#191a1bf2;border:1px solid #fff3;font:600 13px system-ui,sans-serif}
#arrB .g{display:flex;gap:6px;align-items:center}#arrB i{font-style:normal;opacity:.8;min-width:44px;text-align:center}#arrB button{padding:8px 12px;border-radius:8px;min-width:40px;background:#222325}#arrB button.on{background:#fff;color:#121314;border-color:#fff}
#ctl .top{display:flex;justify-content:space-between;align-items:center;gap:10px}`; document.head.appendChild(css);
  const knob = slide.firstChild; const mv = (e) => { const r = slide.getBoundingClientRect(), rot = $('stage').classList.contains('rot'), u = rot ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width, k = Math.max(-1, Math.min(1, (u - .5) * 2.5)); analog = -k; knob.style.left = 50 + k * 36 + '%'; };
  slide.onpointerdown = (e) => { slide.setPointerCapture(e.pointerId); mv(e); }; slide.onpointermove = (e) => { if (slide.hasPointerCapture(e.pointerId)) mv(e); }; slide.onpointerup = slide.onpointercancel = () => { analog = null; knob.style.left = '50%'; };
  addEventListener('deviceorientation', (e) => {
    if (C.touch !== 'tilt' || !run || e.beta == null) return;
    // How far the phone is turned like a steering wheel, whichever way it is held.
    const a = (screen.orientation && screen.orientation.angle) || 0, rot = $('stage').classList.contains('rot'), t = a === 90 ? e.beta : a === 270 || a === -90 ? -e.beta : rot ? e.beta : e.gamma, k = Math.max(-1, Math.min(1, t / C.tilt)); analog = Math.abs(k) < .06 ? null : -k;
  });
  function layout() {
    const s = C.size / 100; cr.style.transform = cl.style.transform = s === 1 ? '' : `scale(${s})`; cl.style.transformOrigin = 'left bottom'; cr.style.transformOrigin = 'right bottom'; slide.style.transform = `scale(${s})`; slide.style.transformOrigin = 'left bottom';
    cl.style.display = C.touch === 'buttons' ? '' : 'none'; slide.style.display = touch && C.touch === 'slide' && (!garage || arranging) ? 'block' : 'none'; arrange();
  }
  // ---- where each touch button sits: drag it anywhere, make it bigger or smaller
  const NAMES = { left: 'Steer left', right: 'Steer right', slide: 'Slide pad', up: 'Gas', down: 'Brake', drift: 'Drift', nitro: 'Nitro', fire: 'Fire', skill: 'Skill', aim: 'Aim', reload: 'Reload', view: 'View', pause: 'Pause', call: 'Call rival', gear: 'Gear − / +', shift: 'Shift',
    map: 'Track map', info: 'Race info', order: 'Positions', dial: 'Speed dial', revs: 'Rev bar', card: 'Call card' };
  const CARD = { card: 'coCard', map: 'hMap', info: 'hProg', order: 'hPos', dial: 'gauge', revs: 'dgb', shift: 'dgs' };      // the last two are the drag race's
  const thing = (k) => CARD[k] ? $(CARD[k]) : k === 'slide' ? slide : k === 'call' ? $('coCall') : k === 'pause' ? $('pz') : k === 'gear' ? $('gbox') : k === 'view' ? (typeof vb === 'undefined' ? null : vb) : document.querySelector(k === 'fire' || k === 'skill' ? `#arh [data-a=${k}]` : `[data-k=${k}]`);
  const outer = (k) => /^(left|right|up|down|drift|nitro|slide)$/.test(k) ? C.size / 100 : 1;      // these already carry the overall size
  const SEE = ['left', 'right', 'slide', 'up', 'down', 'drift', 'nitro', 'fire', 'skill', 'aim', 'reload', 'shift'];
  function arrange() {
    const w = $('stage').clientWidth, h = $('stage').clientHeight;
    if (window.callout) callout.fit();
    for (const k in NAMES) {
      const e = thing(k); if (!e || k === 'card') continue; const [dx, dy, s] = k === 'map' && inside && !garage ? [0, 0, 1] : place[k] || [0, 0, 1], o = outer(k);
      e.style.translate = dx || dy ? `${(dx * w / o).toFixed(1)}px ${(dy * h / o).toFixed(1)}px` : ''; e.style.scale = s === 1 ? '' : s;
      if (SEE.includes(k)) e.style.opacity = C.opacity === 100 ? '' : C.opacity / 100;
      if (k === 'fire' && $('grFire')) for (const q of ['translate', 'scale', 'opacity']) $('grFire').style[q] = e.style[q];      // the gun race's copy
    }
  }
  addEventListener('resize', () => setTimeout(arrange, 0)); let wasIn = false; setInterval(() => { if (inside !== wasIn) { wasIn = inside; arrange(); } }, 250);      // the helmet view keeps the map in its own corner
  const seen = (k) => k === 'fire' && document.body.classList.contains('gun-race') && $('grFire') || thing(k);        // gun races show their own fire button, which copies this one
  let arranging = false, stopArranging = null;
  const at = (x, y) => $('stage').classList.contains('rot') ? [y, innerWidth - x] : [x, y];              // page to stage
  const box = (e) => { const b = e.getBoundingClientRect(), p = at(b.left, b.top), q = at(b.right, b.bottom); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])]; };
  /** [x, y, w, h] on the stage of every button and read-out that shows now. */
  const boxes = () => [...Object.keys(NAMES).filter((k) => k !== 'card').map(seen), document.querySelector('#grh .p'), $('mhud')].filter((e) => { if (!e || e.offsetWidth < 10 || !e.getClientRects().length) return false; const c = getComputedStyle(e); return c.visibility !== 'hidden' && +c.opacity > .05; }).map(box);
  // The buttons are moved over the real race screen: the paused race itself, or, from the garage, the car on the grid.
  let preview = false;
  const inMatch = () => !!(window.privateMatch && (privateMatch.state.active || privateMatch.state.battle));
  function startArranging() {
    if (arranging) return; preview = garage; if (preview) { garage = false; reset(); ui(); }
    const st = $('stage'), keep = JSON.stringify(place), bar = document.createElement('div'), veil = document.createElement('div');
    arranging = true; let sel = null, drag = null; veil.id = 'arrV'; bar.id = 'arrB'; st.append(veil, bar); st.classList.add('arr'); st.classList.toggle('arrG', preview); if (window.callout) callout.demo(true); for (const k in NAMES) { const e = seen(k); if (e && e.offsetWidth > 9) e.classList.add('arrT'); } pg.style.display = 'none'; layout();
    const start = (k) => { if (place[k]) return; const b = k === 'card' && box(seen(k)); place[k] = b ? [(b[0] + b[2] / 2) / st.clientWidth, (b[1] + b[3] / 2) / st.clientHeight, 1] : [0, 0, 1]; };
    const keepIn = (k) => {                                                                         // never lose a button off the screen
      const e = seen(k), b = box(e), w = st.clientWidth, h = st.clientHeight, t = place[k]; if (!b[2] || !t) return; if (k === 'card') { t[0] = (b[0] + b[2] / 2) / w; t[1] = (b[1] + b[3] / 2) / h; return; }
      t[0] += (Math.max(0, -b[0]) - Math.max(0, b[0] + b[2] - w)) / w; t[1] += (Math.max(0, -b[1]) - Math.max(0, b[1] + b[3] - h)) / h; arrange();
    };
    const put = () => { try { save('apex-layout', JSON.stringify(place)); } catch (e) {} };
    const keys = () => Object.keys(NAMES).filter((k) => { const e = seen(k); return e && e.offsetWidth > 9 && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; });
    const mark = () => { for (const k in NAMES) { const e = seen(k); if (e) e.classList.toggle('arrS', k === sel); } };
    const clear = () => {                                                                           // the box sits where it covers the fewest buttons
      const w = bar.offsetWidth, h = bar.offsetHeight, W = st.clientWidth, H = st.clientHeight, bs = keys().map((k) => box(seen(k))); let best = null;
      for (const fy of [.5, .24, .76]) for (const fx of [.5, .34, .66]) {
        const x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, fx * W)), y = Math.max(h / 2 + 4, Math.min(H - h / 2 - 4, fy * H));
        const over = bs.reduce((n, b) => n + Math.max(0, Math.min(b[0] + b[2], x + w / 2) - Math.max(b[0], x - w / 2)) * Math.max(0, Math.min(b[1] + b[3], y + h / 2) - Math.max(b[1], y - h / 2)), 0);
        if (!best || over < best[0] - 1) best = [over, x, y];
      }
      bar.style.left = best[1] + 'px'; bar.style.top = best[2] + 'px';
    };
    const show = () => {
      mark(); bar.innerHTML = `<b>${sel ? NAMES[sel] : 'Drag anything'}</b><span class="g">${sel ? `<button data-z="-1" aria-label="Smaller">−</button><i>${Math.round((place[sel] || [0, 0, 1])[2] * 100)}%</i><button data-z="1" aria-label="Bigger">+</button>` : '<i>Tap one to resize it</i>'}</span><span class="g"><button data-c="reset">Reset</button><button data-c="undo">Cancel</button><button data-c="ok" class="on">Save</button></span>`;
      bar.querySelectorAll('[data-z]').forEach((b) => { b.onclick = () => { start(sel); const t = place[sel]; t[2] = Math.max(.6, Math.min(2, Math.round((t[2] + b.dataset.z * .1) * 10) / 10)); arrange(); keepIn(sel); show(); }; });
      bar.querySelector('[data-c=reset]').onclick = () => { for (const k in place) delete place[k]; sel = null; arrange(); show(); };
      bar.querySelector('[data-c=undo]').onclick = () => { for (const k in place) delete place[k]; Object.assign(place, JSON.parse(keep)); end(); };
      bar.querySelector('[data-c=ok]').onclick = () => { put(); end(); };
      if (!drag) clear();
    };
    const eat = (e) => { if (!drag && bar.contains(e.target)) return false; e.preventDefault(); e.stopPropagation(); return true; };
    const dn = (e) => {
      if (!eat(e) || (drag && !e.isPrimary)) return; const [x, y] = at(e.clientX, e.clientY);
      const hit = keys().map((k) => { const b = box(seen(k)); return [k, Math.hypot(Math.max(b[0] - x, 0, x - b[0] - b[2]), Math.max(b[1] - y, 0, y - b[1] - b[3])), b[2] * b[3]]; }).filter((q) => q[1] < 14).sort((a, b) => a[1] - b[1] || a[2] - b[2])[0];
      sel = hit ? hit[0] : null; if (hit) { start(sel); drag = { id: e.pointerId, x, y, a: place[sel][0], b: place[sel][1] }; } show(); bar.style.opacity = drag ? .15 : '';
    };
    const mvd = (e) => { if (!eat(e) || !drag || e.pointerId !== drag.id) return; const [x, y] = at(e.clientX, e.clientY), t = place[sel]; t[0] = drag.a + (x - drag.x) / st.clientWidth; t[1] = drag.b + (y - drag.y) / st.clientHeight; arrange(); keepIn(sel); };
    const upd = (e) => { if (eat(e) && drag && e.pointerId === drag.id) { drag = null; bar.style.opacity = ''; clear(); } }, EV = [['pointerdown', dn], ['pointermove', mvd], ['pointerup', upd], ['pointercancel', upd], ['click', eat]];
    for (const [n, f] of EV) st.addEventListener(n, f, true);
    function end() { for (const [n, f] of EV) st.removeEventListener(n, f, true); sel = null; mark(); for (const k in NAMES) { const e = seen(k); if (e) e.classList.remove('arrT'); }
      arranging = false; stopArranging = null; if (window.callout) callout.demo(false); veil.remove(); bar.remove(); st.classList.remove('arr', 'arrG'); const begun = rolling() || inMatch() && preview;
      if (preview && !begun) { garage = true; ui(); } preview = false; layout(); if (!begun) open();
    }
    stopArranging = end; show();
  }
  let autoOn = false;
  function frame() {
    pad(); if (arranging && rolling()) stopArranging();               // a friend's match started meanwhile
    if (touch && C.auto) { const want = rolling() && !K.down; if (want !== autoOn) { autoOn = want; K.up = want; } }
    if (touch) slide.style.visibility = garage && !arranging ? 'hidden' : '';
    requestAnimationFrame(frame);
  }

  // ---- the Controls page
  const nice = (c) => !c ? '—' : ({ Space: 'Space', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Left Alt', AltRight: 'Right Alt', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Escape: 'Esc' }[c] || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num '));
  const label = (a) => C.keys[a].filter(Boolean).map(nice).join(' / ') || 'not set';
  const pg = document.createElement('div'); pg.id = 'ctl'; $('stage').appendChild(pg);
  function draw(msg) {
    const top0 = pg.scrollTop, sl = (k, n, a, b, step, u) => `<div class="r"><span>${n}</span><input type="range" data-s="${k}" min="${a}" max="${b}" step="${step}" value="${C[k]}" aria-label="${n}"><span class="v">${C[k]}${u}</span></div>`;
    const TOUCH = `<h3>TOUCH</h3><div class="r"><span>Steer with</span>${[['buttons', 'Buttons'], ['slide', 'Slide pad'], ['tilt', 'Tilt phone']].map(([k, n]) => `<button data-t="${k}" class="${C.touch === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="r"><span>Move and resize buttons and the call card</span><button data-arr class="on">Arrange buttons</button></div>${sl('size', 'All buttons size', 70, 150, 5, '%')}${sl('opacity', 'Button visibility', 20, 100, 5, '%')}${sl('tilt', 'Tilt for full lock', 10, 45, 1, '°')}<div class="r"><span>Auto accelerate</span><button data-auto class="${C.auto ? 'on' : ''}">${C.auto ? 'On' : 'Off'}</button></div>`;
    pg.innerHTML = `<div class="w"><div class="top"><h2>CONTROLS</h2><div><button data-reset>Reset</button> <button class="on" data-x>Done</button></div></div><div style="min-height:20px;color:#fff;margin-top:6px">${msg || (touch ? 'Set the game up the way you like to hold your phone.' : 'Click a key to change it. Each action can have two.')}</div>
${touch ? TOUCH + `<div class="r"><span>Vibration</span><button data-buzz class="${C.rumble ? 'on' : ''}">${C.rumble ? 'On' : 'Off'}</button></div>` : ''}<h3>STEERING</h3>${sl('sens', 'Steering sensitivity', 50, 200, 5, '%')}${sl('smooth', 'Steering speed (lower is smoother)', 40, 200, 10, '%')}${sl('dead', 'Gamepad stick dead zone', 0, 40, 1, '%')}
<h3>KEYS</h3><div class="g">${Object.entries(ACT).map(([a, v]) => `<div class="r"><span>${v[0]}</span>${[0, 1].map((i) => `<button data-a="${a}" data-i="${i}">${nice(C.keys[a][i])}</button>`).join('')}</div>`).join('')}</div>
${touch ? '' : TOUCH}<h3>GAMEPAD</h3><p style="margin:0;opacity:.8">${padOn ? 'Connected: ' + padName.replace(/[<>&]/g, '').slice(0, 60) : 'Plug one in and press a button.'}<br>Left stick steer · right trigger gas · left trigger brake · A nitro · B handbrake · X fire · Y skill · LB / RB gears · d-pad up call · View camera · Menu pause</p></div>`;
    pg.scrollTop = top0;
    pg.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { const a = b.dataset.a, i = +b.dataset.i; b.textContent = 'Press a key'; b.classList.add('on'); capture = (code) => { const m = bind(a, i, code); draw(m); }; }; });
    pg.querySelectorAll('[data-s]').forEach((r) => { r.oninput = () => { C[r.dataset.s] = +r.value; r.nextElementSibling.textContent = r.value + (r.dataset.s === 'tilt' ? '°' : '%'); layout(); store(); }; });
    pg.querySelectorAll('[data-t]').forEach((b) => { b.onclick = async () => { C.touch = b.dataset.t; analog = null; let m = ''; if (C.touch === 'tilt') try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') { C.touch = 'buttons'; m = 'The phone did not allow motion sensors.'; } } catch (e) { C.touch = 'buttons'; m = 'Motion sensors are not available here.'; } store(); layout(); draw(m); }; });
    pg.querySelector('[data-arr]').onclick = () => { if (!touch) { draw('Open the game on a phone or tablet to arrange its buttons.'); return; } startArranging(); };
    pg.querySelector('[data-auto]').onclick = () => { C.auto = !C.auto; if (!C.auto && autoOn) { autoOn = false; K.up = false; } store(); draw(); };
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
  window.CONTROLS = { save: store, steer: steerNow, rate, open, label, bind, boxes, cfg: C, place, arrange: startArranging, get pad() { return padOn; } };
  if (window.arenaMount) window.arenaMount();       // its touch buttons can be arranged too
setTimeout(arrange, 0);             // the pause button is made later
  layout(); requestAnimationFrame(frame);
})();
