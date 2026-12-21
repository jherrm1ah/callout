// Realism pass. Runs after the game script and works on its globals:
// cockpit trim, road surface detail, sky motion, a clean desktop screen,
// and instruments that read like a real car: a tachometer in chase view and
// a projected windscreen display in cockpit view.
(() => {
  if (typeof S === 'undefined') return;
  const q = new URLSearchParams(location.search);
  const coarse = matchMedia('(pointer:coarse)').matches || q.get('touch') === '1';

  const css = document.createElement('style');
  css.textContent = `
#spd{opacity:0!important;pointer-events:none!important}
body.fine #cl,body.fine #cr{display:none!important}
#gauge{position:absolute;right:calc(16px + var(--r));bottom:calc(10px + var(--b));width:236px;height:236px;pointer-events:none;z-index:5}
body.touchui #gauge{right:auto;left:50%;transform:translateX(-50%);width:170px;height:170px;bottom:calc(2px + var(--b))}
#whud{position:absolute;left:50%;top:47%;transform:translateX(-50%) perspective(600px) rotateX(8deg);width:340px;height:120px;pointer-events:none;z-index:5;display:none;opacity:.9}
`;
  document.head.appendChild(css);
  document.body.classList.add(coarse ? 'touchui' : 'fine');
  if (!q.has('debug') && typeof fpsEl !== 'undefined') fpsEl.style.display = 'none';

  const stage = document.getElementById('stage');
  const mk = (id) => { const c = document.createElement('canvas'); c.id = id; stage.appendChild(c); return c; };
  const gauge = mk('gauge'), whud = mk('whud');
  const dpr = Math.min(2, devicePixelRatio || 1);
  gauge.width = gauge.height = 236 * dpr;
  whud.width = 340 * dpr; whud.height = 120 * dpr;
  const gx = gauge.getContext('2d'), hx = whud.getContext('2d');

  const g = (k, d) => { try { return eval(k); } catch (e) { return d; } }; // reads the game's top-level lets
  const MAXR = 8000, RED = 7000;
  let needle = 1000, shownGear = '', lastDraw = 0;

  function drawGauge(rpm, gear, kmh, nit, tyre) {
    const W = 236, c = gx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, W);
    const cx = W / 2, cy = W / 2, r = 100, a0 = Math.PI * .75, sweep = Math.PI * 1.5;
    const ang = (x) => a0 + sweep * Math.min(1, x / MAXR);
    // face: smoked glass
    const bg = c.createRadialGradient(cx, cy, 10, cx, cy, r + 14);
    bg.addColorStop(0, 'rgba(8,10,14,.78)'); bg.addColorStop(.8, 'rgba(8,10,14,.62)'); bg.addColorStop(1, 'rgba(8,10,14,0)');
    c.fillStyle = bg; c.beginPath(); c.arc(cx, cy, r + 14, 0, 7); c.fill();
    // redline band
    c.lineWidth = 7; c.strokeStyle = 'rgba(225,40,32,.9)';
    c.beginPath(); c.arc(cx, cy, r - 4, ang(RED), ang(MAXR)); c.stroke();
    // ticks and numerals
    c.font = '600 13px Inter,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let k = 0; k <= MAXR; k += 250) {
      const a = ang(k), big = k % 1000 === 0, inr = r - (big ? 14 : 8);
      c.strokeStyle = k >= RED ? '#ff5a4a' : 'rgba(235,238,242,' + (big ? .95 : .5) + ')'; c.lineWidth = big ? 2.4 : 1.2;
      c.beginPath(); c.moveTo(cx + Math.cos(a) * inr, cy + Math.sin(a) * inr); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.stroke();
      if (big) { c.fillStyle = k >= RED ? '#ff6a5a' : 'rgba(235,238,242,.92)'; c.fillText(k / 1000, cx + Math.cos(a) * (r - 27), cy + Math.sin(a) * (r - 27)); }
    }
    c.font = '500 9px Inter,system-ui,sans-serif'; c.fillStyle = 'rgba(235,238,242,.55)'; c.fillText('x1000 r/min', cx, cy - 46);
    // needle (with a lit trail like a real sweep)
    const na = ang(needle);
    c.lineWidth = 5; c.strokeStyle = needle > RED ? 'rgba(255,70,50,.35)' : 'rgba(255,160,60,.22)';
    c.beginPath(); c.arc(cx, cy, r - 4, a0, na); c.stroke();
    c.save(); c.translate(cx, cy); c.rotate(na);
    c.shadowColor = '#ff5a2a'; c.shadowBlur = 10; c.fillStyle = '#ff5a2a';
    c.beginPath(); c.moveTo(-14, -2.2); c.lineTo(r - 6, -.8); c.lineTo(r - 6, .8); c.lineTo(-14, 2.2); c.closePath(); c.fill();
    c.restore();
    c.fillStyle = '#16191f'; c.beginPath(); c.arc(cx, cy, 30, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1; c.stroke();
    // gear in the hub, speed under it
    c.fillStyle = needle > RED - 300 ? '#ff5a4a' : '#f2f4f7';
    c.font = '700 34px Inter,system-ui,sans-serif'; c.fillText(gear, cx, cy + 1);
    c.fillStyle = '#f2f4f7'; c.font = 'italic 700 30px Inter,system-ui,sans-serif'; c.fillText(String(kmh), cx, cy + 54);
    c.font = '600 10px Inter,system-ui,sans-serif'; c.fillStyle = 'rgba(235,238,242,.6)'; c.fillText('km/h', cx, cy + 76);
    // boost arc (nitro) and tyre temperature on the lower bezel
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.12)';
    c.beginPath(); c.arc(cx, cy, r + 12, Math.PI * .62, Math.PI * .38, true); c.stroke();
    c.strokeStyle = '#5fd0ff';
    if (nit > .01) { c.beginPath(); c.arc(cx, cy, r + 12, Math.PI * .62, Math.PI * .62 - Math.PI * .24 * Math.min(1, nit), true); c.stroke(); }
    if (tyre != null) {
      const col = tyre < 70 ? '#7fb7ff' : tyre > 110 ? '#ff7a5a' : '#9be59b';
      c.font = '600 10px Inter,system-ui,sans-serif'; c.fillStyle = col; c.fillText('TYRES ' + Math.round(tyre) + '°', cx, cy + 95);
    }
  }

  // Projected windscreen display: speed, gear, shift lights and the next bend.
  function drawHud(rpm, gear, kmh, turn) {
    const c = hx, W = 340, H = 120;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const col = 'rgba(210,255,236,'; c.shadowColor = 'rgba(120,255,200,.55)'; c.shadowBlur = 8;
    // shift lights
    const lit = Math.max(0, Math.min(10, Math.round((rpm - 4500) / 300)));
    for (let k = 0; k < 10; k++) {
      const on = k < lit, red = k >= 7;
      c.fillStyle = on ? (red ? 'rgba(255,80,60,.95)' : col + '.9)') : col + '.12)';
      c.fillRect(W / 2 - 95 + k * 19, 6, 14, 5);
    }
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = col + '.95)'; c.font = '600 54px Inter,system-ui,sans-serif'; c.fillText(String(kmh), W / 2, 72);
    c.font = '600 12px Inter,system-ui,sans-serif'; c.fillStyle = col + '.7)'; c.fillText('km/h', W / 2, 90);
    c.font = '700 30px Inter,system-ui,sans-serif'; c.fillStyle = col + '.9)'; c.fillText(gear, W / 2 - 110, 66);
    if (turn) {
      const x = W / 2 + 112, y = 52, s = turn.dir;
      c.strokeStyle = col + '.9)'; c.lineWidth = 3.5; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(x - s * 6, y + 22); c.lineTo(x - s * 6, y + 2);
      c.quadraticCurveTo(x - s * 6, y - 10, x + s * 10, y - 10 - (turn.sharp ? 6 : 0)); c.stroke();
      c.beginPath(); c.moveTo(x + s * 4, y - 17 - (turn.sharp ? 6 : 0)); c.lineTo(x + s * 12, y - 10 - (turn.sharp ? 6 : 0)); c.lineTo(x + s * 4, y - 3 - (turn.sharp ? 6 : 0)); c.stroke();
      c.font = '600 12px Inter,system-ui,sans-serif'; c.fillStyle = col + '.8)'; c.fillText(turn.m + ' m', x, y + 38);
    }
  }

  // Look ahead along the centre line for the next real bend.
  function nextTurn() {
    const P = g('P'), D = g('D'), N = g('N', 700), i0 = g('idx'), len = g('len', 1);
    if (!P || !D || i0 == null) return null;
    const step = len / N;
    for (let k = 6; k < 160; k += 2) {
      const a = D[(i0 + k) % N], b = D[(i0 + k + 14) % N];
      const cr = a.x * b.z - a.z * b.x, dot = a.x * b.x + a.z * b.z, ang = Math.atan2(cr, dot);
      if (Math.abs(ang) > .22) return { dir: ang > 0 ? -1 : 1, sharp: Math.abs(ang) > .6, m: Math.round(k * step / 10) * 10 };
    }
    return null;
  }

  // Cockpit trim: real dashboards are dark so they do not reflect in the glass.
  const dark = new Set();
  function trim() {
    const car = g('car'); if (!car) return;
    car.traverse((o) => {
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) {
        if (dark.has(m) || !m.name || !/^interior\b.*carmine/i.test(m.name)) continue;
        dark.add(m); m.color && m.color.set(0x160d0d); m.roughness = .9; m.envMapIntensity = .25;
        if (m.emissive) m.emissive.set(0); if (m.sheen) m.sheen = 0; m.needsUpdate = true;
      }
    });
  }

  // Road surface: reuse the asphalt texture as a bump map so the low sun
  // picks out the aggregate.
  let lastCurve = null;
  function road() {
    const cur = g('curve'); if (cur === lastCurve) return; lastCurve = cur;
    S.traverse((o) => {
      const m = o.isMesh && o.material, im = m && m.map && m.map.image;
      if (im && im.width === 512 && im.height === 1024 && !m.bumpMap) { m.bumpMap = m.map; m.bumpScale = .018; m.needsUpdate = true; }
    });
  }

  // The environment map is a daytime HDR. At dusk and night it must not light
  // the scene at full strength, or roads and paint glow as if it were noon.
  function envScale() {
    const tm = g('tm', 0), f = tm === 2 ? .16 : tm === 1 ? .7 : 1, rm = g('roadM');
    S.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      for (const m of [].concat(o.material)) {
        if (!m.isMeshStandardMaterial) continue;
        if (rm && m === rm.material) { m.envMapIntensity *= f; continue; } // reset by the weather code each time
        if (m.userData.envBase == null) m.userData.envBase = m.envMapIntensity;
        m.envMapIntensity = m.userData.envBase * f;
      }
    });
  }
  if (typeof setTime === 'function') { const st = setTime; setTime = function () { st.apply(this, arguments); envScale(); }; envScale(); }

  let t0 = performance.now(), acc = 0;
  function tick(now) {
    const dt = Math.min(.1, (now - t0) / 1000); t0 = now; acc += dt;
    const sky = g('sky'); if (sky && sky.material.uniforms.t) sky.material.uniforms.t.value += dt;
    if (acc > 1) { acc = 0; trim(); road(); if (!q.has('debug')) for (const e of stage.querySelectorAll('small')) if (/^\d+ fps$/.test(e.textContent)) e.style.display = 'none'; }
    const run = g('run', false), garage = g('garage', false), inside = g('inside', false);
    const v = g('v', 0), rpm = g('RPM', 1000), G = g('G', 0);
    needle += (rpm - needle) * Math.min(1, dt * 14);
    const gear = v < -.5 ? 'R' : Math.abs(v) < .3 && rpm < 1300 ? 'N' : String(G + 1);
    const kmh = Math.round(Math.abs(v) * 3.6);
    const showG = !garage && !inside && !(g('lscr') === 'menu' && !run);
    const menuOpen = (() => { const m = document.getElementById('m'); return m && getComputedStyle(m).display !== 'none'; })();
    gauge.style.display = showG && !menuOpen ? '' : 'none';
    whud.style.display = inside && !garage && !menuOpen ? 'block' : 'none';
    if (now - lastDraw > 33) {
      lastDraw = now;
      if (gauge.style.display !== 'none') drawGauge(rpm, gear, kmh, g('nitro', 0), g('temp', null));
      if (whud.style.display !== 'none') drawHud(rpm, gear, kmh, nextTurn());
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  window.realism = { trim, road, nextTurn };
})();
