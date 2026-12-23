// The streets of the Police Chase: a six-lane road between real street fronts, wet from the rain, lit by its lamps.
// Everything stands on the track the game has loaded (P, D, len). Offsets are metres from the middle, + is left.
(() => {
  if (typeof MAPS === 'undefined' || typeof strip !== 'function') return;
  const X = THREE, PI = Math.PI, HALF = 14, WALK = 20.9, FRONT = 21.2, COL = 3.2, FLOOR = 3.5, SHOP = 4.9, TALL = 64;
  let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, any = (a) => a[rnd() * a.length | 0], mix = (a, b, t) => a + (b - a) * t;
  const pic = (w, h, draw, wrap = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; if (wrap) t.wrapS = t.wrapT = X.RepeatWrapping; t.anisotropy = 8; return t; };
  /** A point s metres along the road. */
  const at = (s, o, y = 0) => { const f = ((s / len % 1) + 1) % 1 * N, i = Math.floor(f) % N, t = f - Math.floor(f), a = P[i], b = P[i + 1], c = D[i], d = D[i + 1], dx = mix(c.x, d.x, t), dz = mix(c.z, d.z, t), l = Math.hypot(dx, dz) || 1; return new X.Vector3(mix(a.x, b.x, t) + dz / l * o, mix(a.y, b.y, t) + y, mix(a.z, b.z, t) - dx / l * o); };
  const head = (s) => { const i = Math.floor(((s / len % 1) + 1) % 1 * N) % N; return Math.atan2(D[i].x, D[i].z); };

  // ------------------------------------------------------------------ surfaces
  const speck = (g, w, h, n, lo, hi, a) => { for (let i = 0; i < n; i++) { const v = lo + rnd() * (hi - lo) | 0; g.fillStyle = `rgba(${v},${v},${v + 3},${a * (.4 + rnd() * .6)})`; g.fillRect(rnd() * w, rnd() * h, rnd() < .9 ? 1 : 2, rnd() < .9 ? 1 : 2); } };
  const blot = (g, x, y, r, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  // 28 x 28 m of road: six lanes of 3.9 m, hard shoulders, gutters
  const roadTex = () => pic(1024, 1024, (g, w, h) => {
    const m = w / (2 * HALF), X0 = (o) => w / 2 + o * m; g.fillStyle = '#303135'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) { const v = rnd() < .6 ? 0 : 255; blot(g, rnd() * w, rnd() * h, 25 + rnd() * 90, `rgba(${v},${v},${v},${.03 + rnd() * .04})`); }
    for (let k = 0; k < 6; k++) { const c = (k - 2.5) * 3.9; for (const s of [-.82, .82]) { const x = X0(c + s), q = g.createLinearGradient(x - 16, 0, x + 16, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.5, 'rgba(8,8,11,.3)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - 16, 0, 32, h); } }
    for (let k = 0; k < 7; k++) { const x = X0((rnd() * 6 | 0) * 3.9 - 11.7 + .15), y = rnd() * h * .8, a = 60 + rnd() * 160; g.fillStyle = `rgba(${rnd() < .5 ? '18,18,21' : '66,66,70'},.34)`; g.fillRect(x, y, 3.6 * m, a); g.strokeStyle = 'rgba(8,8,10,.6)'; g.lineWidth = 2; g.strokeRect(x, y, 3.6 * m, a); }
    speck(g, w, h, 60000, 18, 92, .5); speck(g, w, h, 900, 140, 200, .45);
    g.strokeStyle = 'rgba(10,10,12,.7)'; g.lineWidth = 1.7; for (let k = 0; k < 7; k++) { let x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 22; j++) { x += (rnd() - .5) * 15; y += 7 + rnd() * 9; g.lineTo(x, y); } g.stroke(); }
    for (const [o, y] of [[-5.1, 210], [2.6, 730], [9.1, 470]]) { const x = X0(o); g.fillStyle = '#1c1d20'; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.strokeStyle = '#4b4c50'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#3f4044'; for (let k = 0; k < 9; k++) g.fillRect(x - 7 + (k % 3) * 6, y - 7 + (k / 3 | 0) * 6, 3, 3); }
    for (const s of [-1, 1]) { g.fillStyle = '#55555a'; const a = X0(s * 12.9), b = X0(s * HALF); g.fillRect(Math.min(a, b), 0, Math.abs(a - b), h); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(a - 1, 0, 2, h); for (let y = 0; y < h; y += h / 7) g.fillRect(Math.min(a, b), y, Math.abs(a - b), 1.5); for (const y of [150, 662]) { g.fillStyle = '#111214'; g.fillRect(X0(s * 13.4) - 9, y, 18, 32); g.fillStyle = '#3c3d42'; for (let k = 0; k < 5; k++) g.fillRect(X0(s * 13.4) - 8, y + 3 + k * 6, 16, 2.4); } speck(g, w, h, 0, 0, 0, 0); }
    // paint, worn where tyres cross it
    const line = (o, y, l, wd) => { g.fillStyle = '#d9d7cd'; g.fillRect(X0(o) - wd * m / 2, y, wd * m, l); g.fillStyle = 'rgba(40,40,44,.55)'; for (let k = 0; k < l * .7; k++) g.fillRect(X0(o) - wd * m / 2 + rnd() * wd * m, y + rnd() * l, 1 + rnd() * 2, 1 + rnd() * 3); };
    for (const s of [-1, 1]) line(s * 11.75, 0, h, .16); for (let k = -2; k <= 2; k++) for (let j = 0; j < 3; j++) line(k * 3.9, j * h / 3 + 20, 3.4 * m, .14);
  });
  const walkTex = () => pic(512, 512, (g, w, h) => { g.fillStyle = '#6b6a6a'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 92 + rnd() * 26 | 0; g.fillStyle = `rgb(${v},${v - 1},${v - 2})`; g.fillRect(x * 64 + 1.5, y * 64 + 1.5, 61, 61); } speck(g, w, h, 14000, 50, 130, .35); for (let k = 0; k < 26; k++) blot(g, rnd() * w, rnd() * h, 5 + rnd() * 26, 'rgba(20,20,24,.28)'); g.fillStyle = '#8d8a84'; g.fillRect(0, 0, 26, h); });
  const wallTex = () => pic(512, 256, (g, w, h) => { g.fillStyle = '#85847f'; g.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) blot(g, rnd() * w, rnd() * h, 15 + rnd() * 60, `rgba(${rnd() < .6 ? '20,20,22' : '180,178,170'},.12)`); speck(g, w, h, 9000, 60, 160, .3); g.fillStyle = 'rgba(15,15,18,.75)'; g.fillRect(0, 0, 4, h); g.fillRect(256, 0, 3, h); for (let k = 0; k < 26; k++) { g.fillStyle = 'rgba(24,24,28,.16)'; g.fillRect(rnd() * w, h * .1, 2 + rnd() * 5, h * (.2 + rnd() * .6)); } });

  // ------------------------------------------------------------------ house fronts: 16 windows by 24 floors, a third of them lit
  const warm = ['255,205,140', '255,222,176', '247,186,118', '255,238,212'], cool = ['222,234,244', '244,236,214', '206,224,240'];
  const facade = (kind) => pic(512, 1024, (g, w, h) => {
    const fw = w / 16, fh = h / 24; g.fillStyle = ['#161c26', '#3a312c', '#45464a', '#12151c'][kind]; g.fillRect(0, 0, w, h); if (kind === 1 || kind === 2) { speck(g, w, h, 20000, 30, 100, .16); }
    const pane = (x, y, a, b, c, k) => { const q = g.createLinearGradient(0, y, 0, y + b); q.addColorStop(0, `rgba(${c},${Math.min(1, k * 1.15)})`); q.addColorStop(1, `rgba(${c},${k * .62})`); g.fillStyle = '#0a0d13'; g.fillRect(x, y, a, b); g.fillStyle = q; g.fillRect(x, y, a, b); };
    const dark = (x, y, a, b) => { const v = rnd(); g.fillStyle = `rgb(${10 + v * 9 | 0},${15 + v * 11 | 0},${24 + v * 15 | 0})`; g.fillRect(x, y, a, b); };
    for (let f = 0; f < 24; f++) {
      const y = f * fh; let left = 0, tone = any(cool), k0 = .5;
      for (let c = 0; c < 16; c++) {
        const x = c * fw; if (kind === 0 || kind === 3) {
          if (left <= 0 && rnd() < (kind ? .035 : .11)) { left = kind ? 1 + rnd() * 3 | 0 : 2 + rnd() * 9 | 0; tone = any(cool); k0 = .32 + rnd() * .5; } const on = left-- > 0;
          if (on) { pane(x + 1, y + 9, fw - 2, fh - 10, tone, k0 * (.85 + rnd() * .2)); g.fillStyle = `rgba(255,255,255,${k0 * .55})`; g.fillRect(x + 5, y + 11, fw - 10, 2); g.fillStyle = 'rgba(8,10,16,.55)'; if (rnd() < .6) g.fillRect(x + 3 + rnd() * 14, y + fh - 9, 6 + rnd() * 10, 8); } else dark(x + 1, y + 9, fw - 2, fh - 10);
        } else {
          const a = kind === 1 ? 17 : 21, b = kind === 1 ? 25 : 27, px = x + (fw - a) / 2, py = y + (fh - b) / 2; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(px - 2, py - 2, a + 4, b + 4);
          if (rnd() < (kind === 1 ? .3 : .24)) { const tv = rnd() < .07; pane(px, py, a, b, tv ? '120,160,225' : any(warm), .3 + rnd() * .55); if (rnd() < .45) { g.fillStyle = 'rgba(30,20,14,.5)'; const s = rnd() < .5; g.fillRect(s ? px : px + a * .55, py, a * .45, b); } } else dark(px, py, a, b);
          g.fillStyle = 'rgba(10,10,12,.8)'; g.fillRect(px + a / 2 - .8, py, 1.6, b); g.fillStyle = 'rgba(190,186,178,.22)'; g.fillRect(px - 2, py + b + 1, a + 4, 2.5);
          if (kind === 1 && (c % 4 === 1 || c % 4 === 2)) { g.fillStyle = 'rgba(120,116,110,.55)'; g.fillRect(x, y + fh - 4, fw, 4); g.fillStyle = 'rgba(16,16,20,.75)'; g.fillRect(x, y + fh - 14, fw, 1.5); for (let q = 0; q < fw; q += 4) g.fillRect(x + q, y + fh - 14, 1, 11); }
        }
      }
      g.fillStyle = kind === 0 ? '#232b37' : kind === 3 ? '#0d1016' : 'rgba(0,0,0,.16)'; g.fillRect(0, y, w, kind === 0 ? 7 : kind === 3 ? 3 : 2);
    }
    if (kind === 0) { g.fillStyle = '#2c3543'; for (let c = 0; c < 16; c++) g.fillRect(c * fw - .8, 0, 1.6, h); } if (kind === 3) for (let c = 0; c < 32; c++) { g.fillStyle = c % 2 ? '#1a202b' : '#262e3c'; g.fillRect(c * fw / 2 - 1, 0, 2.4, h); }
    if (kind === 1 || kind === 2) for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 40 + rnd() * 160); }
  });
  // eight shops, 6.4 m each
  const SHOPS = [['KOI RAMEN', '#c4301f', '#ffdf9a', 1], ['24 MART', '#0f7a4a', '#ffffff', 2], ['LUMEN', '#14161c', '#ffe6b8', 3], ['BYTE BAR', '#1b1030', '#5fe0ff', 1], ['', '', '', 0], ['NOVA CAFE', '#4a2c1a', '#ffe2b0', 1], ['ORBIT RECORDS', '#20242c', '#ff8a5c', 3], ['CITY BANK 24H', '#123a6e', '#e8f2ff', 4]];
  const shopTex = () => pic(2048, 256, (g, w, h) => SHOPS.forEach(([name, bg, fg, kind], k) => {
    const x = k * 256; g.fillStyle = '#26262a'; g.fillRect(x, 0, 256, h); g.fillStyle = '#3a3a40'; g.fillRect(x, 0, 6, h); g.fillRect(x + 250, 0, 6, h);
    if (!kind) { g.fillStyle = '#4c4e54'; g.fillRect(x + 14, 62, 228, 194); for (let y = 62; y < 256; y += 9) { g.fillStyle = y % 18 ? '#3d3f45' : '#595b62'; g.fillRect(x + 14, y, 228, 4); } g.fillStyle = '#1d1e22'; g.fillRect(x + 14, 14, 228, 36); return; }
    const q = g.createLinearGradient(0, 66, 0, 256); q.addColorStop(0, kind === 2 || kind === 4 ? '#f4f8fb' : '#ffdfa6'); q.addColorStop(1, kind === 2 || kind === 4 ? '#9fb0bb' : '#8a5a2c'); g.fillStyle = q; g.fillRect(x + 14, 66, 228, 190);
    g.fillStyle = kind === 2 || kind === 4 ? 'rgba(255,255,255,.8)' : 'rgba(255,240,205,.75)'; for (let c = 0; c < 5; c++) g.fillRect(x + 26 + c * 44, 73, 26, 3.5);
    for (let r = 0; r < 3; r++) { const y = 138 + r * 40; g.fillStyle = 'rgba(16,13,12,.45)'; g.fillRect(x + 18, y, 220, 2); let c = x + 20; while (c < x + 232) { const w0 = 3 + rnd() * 7, b0 = 8 + rnd() * 18, l = 24 + rnd() * 34 | 0; g.fillStyle = kind === 2 ? `hsla(${rnd() * 360 | 0},${20 + rnd() * 26 | 0}%,${l + 12}%,.85)` : `hsla(${18 + rnd() * 24 | 0},${22 + rnd() * 20 | 0}%,${l * .7 | 0}%,.72)`; if (rnd() < .82) g.fillRect(c, y - b0, w0, b0); c += w0 + 1 + rnd() * 3; } }
    for (let k2 = 0; k2 < 2; k2++) { const u = x + 40 + rnd() * 170; g.fillStyle = 'rgba(12,10,12,.7)'; g.beginPath(); g.arc(u, 150, 8, 0, 7); g.fill(); g.fillRect(u - 11, 158, 22, 60); g.fillRect(u - 9, 214, 7, 42); g.fillRect(u + 2, 214, 7, 42); }
    { const q2 = g.createLinearGradient(x, 66, x + 228, 256); q2.addColorStop(0, 'rgba(10,14,22,.05)'); q2.addColorStop(.5, 'rgba(180,200,220,.10)'); q2.addColorStop(.52, 'rgba(10,14,22,.16)'); q2.addColorStop(1, 'rgba(10,14,22,.42)'); g.fillStyle = q2; g.fillRect(x + 14, 66, 228, 190); }
    g.fillStyle = '#17181c'; for (const a of [14, 86, 158, 238]) g.fillRect(x + a, 62, 5, 194); g.fillRect(x + 14, 62, 228, 5); g.fillStyle = 'rgba(225,235,245,.16)'; g.fillRect(x + 92, 70, 64, 186); g.fillStyle = '#d5d9de'; g.fillRect(x + 150, 160, 3, 34);
    g.fillStyle = bg; g.fillRect(x + 8, 10, 240, 46); g.fillStyle = fg; g.shadowColor = fg; g.shadowBlur = 9; g.font = `800 ${name.length > 10 ? 25 : 33}px Inter,Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, x + 128, 34); g.shadowBlur = 0;
    if (kind === 1) for (let c = 0; c < 12; c++) { g.fillStyle = c % 2 ? '#e9e4d8' : bg; g.beginPath(); g.moveTo(x + 12 + c * 19.4, 58); g.lineTo(x + 31.4 + c * 19.4, 58); g.lineTo(x + 31.4 + c * 19.4, 82); g.lineTo(x + 12 + c * 19.4, 82); g.fill(); }
  }));
  const BLADES = [['HOTEL', '#ff3a5c'], ['BAR', '#4dd8ff'], ['RAMEN', '#ffb02e'], ['KARAOKE', '#ff5ad0'], ['CINEMA', '#ffe27a'], ['GYM', '#7dff9a'], ['PARKING', '#5a9bff'], ['SUSHI', '#ff6a3a']];
  const bladeTex = () => pic(1024, 512, (g, w, h) => BLADES.forEach(([t, c], k) => { const x = k * 128, n = t.length, st = Math.min(74, 470 / n); g.fillStyle = '#0c0d12'; g.fillRect(x, 0, 128, h); g.strokeStyle = c; g.lineWidth = 6; g.shadowColor = c; g.shadowBlur = 14; g.strokeRect(x + 12, 12, 104, h - 24); g.fillStyle = k % 2 ? c : '#fff'; g.font = `800 ${st * .84}px Inter,Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; [...t].forEach((q, j) => g.fillText(q, x + 64, h / 2 + (j - (n - 1) / 2) * st)); g.shadowBlur = 0; }), false);
  const adTex = () => pic(1024, 512, (g) => { const ad = (x, y, a, b, t, u, c) => { const q = g.createLinearGradient(x, y, x + 512, y + 256); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x, y, 512, 256); g.fillStyle = '#ffffff18'; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x + 260 + k * 60, y); g.lineTo(x + 300 + k * 60, y); g.lineTo(x + 180 + k * 60, y + 256); g.lineTo(x + 140 + k * 60, y + 256); g.fill(); } g.fillStyle = c; g.textBaseline = 'middle'; g.font = 'italic 900 88px Inter,Arial,sans-serif'; g.fillText(t, x + 34, y + 112); g.fillStyle = '#fff'; g.font = '600 30px Inter,Arial,sans-serif'; g.fillText(u, x + 38, y + 186); g.fillStyle = '#05060a'; g.fillRect(x, y, 512, 6); g.fillRect(x, y + 250, 512, 6); g.fillRect(x, y, 6, 256); g.fillRect(x + 506, y, 6, 256); };
    ad(0, 0, '#0b1f4a', '#1c6bff', 'RIFT3', 'ANSWER THE CALL', '#fff'); ad(512, 0, '#3a0b2a', '#ff2f7a', 'NEONDAY', 'LIVE TONIGHT', '#ffe3f0'); ad(0, 256, '#101215', '#2f8f6a', 'KADA', 'TYRES THAT HOLD', '#d8ffe9'); ad(512, 256, '#2a1503', '#ff8a1c', 'VOLT', 'ENERGY. NO SLEEP.', '#fff3c4'); }, false);
  const signTex = () => pic(1024, 512, (g) => [['CENTRAL', 'HARBOUR', '↑'], ['BRIDGE', 'AIRPORT', '↑'], ['OLD TOWN', 'STATION', '↗'], ['RING ROAD', 'WEST DOCKS', '↑']].forEach(([a, b, c], k) => { const x = (k % 2) * 512, y = (k >> 1) * 256; g.fillStyle = '#0b5a3c'; g.fillRect(x, y, 512, 256); g.strokeStyle = '#eef6f0'; g.lineWidth = 7; g.strokeRect(x + 13, y + 13, 486, 230); g.fillStyle = '#f4faf6'; g.textBaseline = 'middle'; g.font = '700 62px Inter,Arial,sans-serif'; g.fillText(a, x + 42, y + 88); g.fillText(b, x + 42, y + 172); g.font = '800 104px Inter,Arial,sans-serif'; g.fillText(c, x + 416, y + 130); }), false);
  const treeTex = () => pic(256, 256, (g) => { for (let k = 0; k < 420; k++) { const a = rnd() * 7, d = Math.sqrt(rnd()), px = 128 + Math.cos(a) * d * 84, py = 92 + Math.sin(a) * d * 62, low = py / 180; g.fillStyle = `hsl(${80 + rnd() * 24 | 0},${16 + rnd() * 12 | 0}%,${5 + low * 11 + rnd() * 4 | 0}%)`; for (let q = 0; q < 5; q++) { g.beginPath(); g.ellipse(px + (rnd() - .5) * 16, py + (rnd() - .5) * 14, 2 + rnd() * 4, 1.5 + rnd() * 2.6, rnd() * 3, 0, 7); g.fill(); } } g.strokeStyle = '#2b231d'; g.lineCap = 'round'; const limb = (x, y, a, l, t) => { if (l < 9) return; const u = x + Math.cos(a) * l, v = y + Math.sin(a) * l; g.lineWidth = t; g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke(); for (let k = 0; k < 3; k++) limb(u, v, a + (rnd() - .5) * 1.5, l * (.6 + rnd() * .2), t * .62); if (l < 30) for (let k = 0; k < 9; k++) { let px = u + (rnd() - .5) * 46, py = v + (rnd() - .5) * 40; const ex = (px - 128) / 100, ey = (py - 100) / 82, er = Math.hypot(ex, ey), cut = .8 + rnd() * .16; if (er > cut) { px = 128 + ex / er * cut * 100; py = 100 + ey / er * cut * 82; } const low = Math.min(1, Math.max(0, (py - 20) / 170)); g.fillStyle = `hsl(${78 + rnd() * 30 | 0},${18 + rnd() * 14 | 0}%,${8 + low * 17 + rnd() * 6 | 0}%)`; for (let q = 0; q < 7; q++) { g.beginPath(); g.ellipse(px + (rnd() - .5) * 20, py + (rnd() - .5) * 18, 1.5 + rnd() * 3.4, 1.2 + rnd() * 2.2, rnd() * 3, 0, 7); g.fill(); } } }; limb(128, 256, -PI / 2, 78, 9); }, false);
  const folkTex = () => pic(512, 128, (g) => { for (let k = 0; k < 8; k++) { const x = k * 64 + 32, c = ['#2c3340', '#5a2f2a', '#3b4a3a', '#6b6458', '#23252b', '#7a6a4a', '#39405a', '#4a3548'][k], s = k % 3 - 1; g.fillStyle = '#17181d'; g.fillRect(x - 9 - s * 2, 74, 8, 50); g.fillRect(x + 2 + s * 3, 74, 8, 50); g.fillStyle = c; g.beginPath(); g.ellipse(x, 56, 14, 25, 0, 0, 7); g.fill(); g.fillRect(x - 13, 54, 26, 26 + (k % 2) * 12); g.fillRect(x - 18, 40, 6, 34); g.fillRect(x + 12, 40, 6, 34); g.fillStyle = ['#c99b7a', '#8a5a3c', '#e0b594', '#5c3a28'][k % 4]; g.beginPath(); g.arc(x, 22, 9, 0, 7); g.fill(); g.fillStyle = k % 2 ? '#1a1512' : '#4a3322'; g.beginPath(); g.arc(x, 19, 9.5, PI, 0); g.fill(); } }, false);
  const glow = () => pic(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.12, 'rgba(255,255,255,.75)'); r.addColorStop(.4, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }, false);
  // the city beyond the city, as far as anyone can see
  const farTex = () => pic(2048, 256, (g, w, h) => { const row = (n, lo, hi, c, lit) => { for (let k = 0; k < n; k++) { const a = 14 + rnd() * 44, b = lo + Math.pow(rnd(), 2.2) * (hi - lo), x = rnd() * w; for (const q of [x, x - w]) { g.fillStyle = c; g.fillRect(q, h - b, a, b); if (rnd() < .2) g.fillRect(q + a / 2 - 1, h - b - 14, 2, 14); } for (let i = 0; i < a * b * lit; i++) { g.fillStyle = `rgba(${rnd() < .75 ? '255,214,150' : '190,220,255'},${.18 + rnd() * .55})`; g.fillRect((x + 2 + (rnd() * (a - 4) / 3 | 0) * 3) % w, h - b + 4 + (rnd() * (b - 6) / 4 | 0) * 4, 1.6, 1.8); } } }; row(150, 26, 190, '#141826', .012); row(150, 14, 110, '#0d101a', .016); });

  // ------------------------------------------------------------------ light: lamps along the kerb, shop windows, the mirror in the wet road, and police lamps
  const U = { uRef: { value: null }, uLen: { value: 1 }, uLs: { value: 42 }, uWet: { value: .6 }, uCop: { value: new X.Vector3(0, -99, 0) }, uCopC: { value: new X.Color(0, 0, 0) }, uSky: { value: new X.Color(.030, .032, .052) } };
  const LIT = `vec3 cd=vW-uCop;float cop=1./(1.+dot(cd,cd)*.022);`;
  function street(m, wet) {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U); sh.vertexShader = 'attribute vec4 st;varying vec4 vS;varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=st;vW=(modelMatrix*vec4(position,1.)).xyz;');
      sh.fragmentShader = 'varying vec4 vS;varying vec3 vW;uniform sampler2D uRef;uniform float uLen,uLs,uWet;uniform vec3 uCop,uCopC,uSky;\nvec3 lin(vec3 c){return c*c;}\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `
{float of=vS.x,al=vS.y,sg=of>0.?0.:.5;${LIT}
float a=(fract(al/uLs+.5)-.5)*uLs,b=abs(of)-11.6,pool=exp(-a*a/95.-b*b/52.);
vec3 shop=lin(texture2D(uRef,vec2(al/uLen,sg+.012)).rgb)*exp(-max(0.,${FRONT}-abs(of))/3.4);
float turned=abs(of)<14.27&&abs(of)>13.9?.25:1.;
totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.70,.40)*3.1*pool+shop*2.2*turned+uCopC*cop*5.);
${wet ? `if(uWet>0.){vec3 V=normalize(vW-cameraPosition);float g=diffuseColor.g;
vec3 nm=normalize(vec3((g-.03)*.5*(fract(al*3.7)-.5),1.,(g-.03)*.5*(fract(of*4.3)-.5)));vec3 r=reflect(V,nm);
float ra=dot(r.xz,vec2(vS.w,-vS.z)),rl=dot(r.xz,vS.zw),t=(${FRONT}-of*sign(ra))/max(abs(ra),.03),hh=max(r.y,0.)*t;
float F=pow(1.-clamp(-V.y,0.,1.),4.2)*uWet*smoothstep(.3,-.25,sin(of*.9+sin(al*.21)*1.7)*sin(al*.13+of*.17)*.5)*.75+.25*uWet*pow(1.-clamp(-V.y,0.,1.),5.);
vec3 c=lin(texture2D(uRef,vec2((al+rl*t)/uLen,(ra>0.?0.:.5)+clamp(hh/${TALL}.,.01,.985)*.5)).rgb)*exp(-t/420.)*step(hh,${TALL}.);
totalEmissiveRadiance+=(c*1.5+uSky)*F;diffuseColor.rgb*=1.-.35*F;}` : ''}}`);
    }; m.customProgramCacheKey = () => 'street' + wet; return m;
  }
  /** House fronts only need the police lamps: everything else is painted on. */
  const front = (m) => { m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;'); sh.fragmentShader = 'varying vec3 vW;uniform vec3 uCop,uCopC;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n{${LIT}diffuseColor.rgb+=uCopC*cop*(diffuseColor.rgb+.05)*4.;}`); }; m.customProgramCacheKey = () => 'front'; return m; };

  // ------------------------------------------------------------------ building the whole thing once; later chases only put it back
  /** A band along the road between the offsets, at the heights hf(i, k). Skips stretches where skip(i) is true. */
  function band(offs, hf, mat, uw, ul, skip) {
    const V = [], T = [], St = [], ix = [], n = offs.length, w0 = offs[0], wn = offs[n - 1]; for (let i = 0; i <= N; i++) { const s = i * len / N, dx = D[i].x, dz = D[i].z; for (let k = 0; k < n; k++) { const o = offs[k]; V.push(P[i].x + dz * o, P[i].y + hf(i, k), P[i].z - dx * o); T.push(uw ? (o - w0) / uw : k / (n - 1), s / ul); St.push(o, s, dx, dz); } }
    for (let i = 0; i < N; i++) if (!skip || !(skip(i) || skip(i + 1))) for (let k = 0; k < n - 1; k++) { const a = i * n + k; if (wn > w0) ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); else ix.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(T, 2)); g.setAttribute('st', new X.Float32BufferAttribute(St, 4)); g.setIndex(ix); g.computeVertexNormals(); const m = new X.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; return m;
  }
  /** Loose rectangles in one mesh. */
  function sheet() { const V = [], T = [], C = [], ix = []; return { n: () => V.length / 3, quad(a, b, c, d, u0, v0, u1, v1, lo = [1, 1, 1], hi = lo) { const k = V.length / 3; for (const p of [a, b, c, d]) V.push(p[0], p[1], p[2]); T.push(u0, v0, u1, v0, u1, v1, u0, v1); C.push(...lo, ...lo, ...hi, ...hi); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }, mesh(mat) { const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(T, 2)); g.setAttribute('color', new X.Float32BufferAttribute(C, 3)); g.setIndex(ix); const m = new X.Mesh(g, mat); m.frustumCulled = false; return m; } }; }
  const copies = (geo, mat, n, put) => { const m = new X.InstancedMesh(geo, mat, n), q = new X.Object3D(); q.rotation.order = 'YXZ'; for (let k = 0; k < n; k++) { q.position.set(0, 0, 0); q.rotation.set(0, 0, 0); q.scale.set(1, 1, 1); put(q, k); q.updateMatrix(); m.setMatrixAt(k, q.matrix); } m.frustumCulled = false; return m; };

  /** over(i): how much of a bridge the road is at i. cross: places (0..1) where something passes over the road. */
  function make(over, cross) {
    Object.keys(DRAW).forEach(art); seed = 20261; const G = new X.Group(), onBridge = (i) => over(i) > 0, br = (s) => onBridge(Math.round(s / len * N)), ls = len / Math.round(len / 42), lamps = Math.round(len / ls), aniso = Math.min(8, R.capabilities.getMaxAnisotropy()), basic = (o) => new X.MeshBasicMaterial(o);
    const road = art('road'); road.anisotropy = Math.min(16, R.capabilities.getMaxAnisotropy()); const F = [0, 1, 2, 3].map((k) => { const t = art('f' + k); t.anisotropy = aniso; return t; });
    // the road surface, the concrete barriers, the pavements, the ground behind the houses
    G.add(band([-HALF, HALF], () => 0, street(new X.MeshStandardMaterial({ map: road, bumpMap: road, bumpScale: .012, roughness: .82, metalness: 0 }), true), 2 * HALF, 2 * HALF));
    const conc = street(new X.MeshStandardMaterial({ map: art('wall'), roughness: .9, side: X.DoubleSide }), false), pave = street(new X.MeshStandardMaterial({ map: art('walk'), roughness: .85, side: X.DoubleSide }), false), dirt = new X.MeshStandardMaterial({ color: 0x1b1d24, roughness: 1, side: X.DoubleSide });
    for (const s of [-1, 1]) {
      const H = [0, .07, .34, .95, .95, 0]; G.add(band([13.95, 14.0, 14.16, 14.26, 14.46, 14.6].map((o) => o * s), (i, k) => H[k], conc, 0, 6)); G.add(band([14.6 * s, WALK * s, 23 * s], () => .16, pave, 4.2, 4.2, onBridge));
      G.add(band([22 * s, 70 * s, 112 * s], (i, k) => k === 2 ? -.12 - P[i].y : -.04, dirt, 9, 9, onBridge));
    }
    const plane = new X.Mesh(new X.PlaneGeometry(6000, 6000).rotateX(-PI / 2), new X.MeshStandardMaterial({ color: 0x0c0d13, roughness: 1 })); plane.position.y = -.42; G.add(plane);

    // houses. Each is a box with its shop floor; fronts sit on a grid of windows so none is cut in half
    const wall = F.map(() => sheet()), shop = sheet(), plain = sheet(), blade = sheet(), ads = sheet(), side = sheet(), folk = sheet(), dots = [], red = [], mirror = document.createElement('canvas'); mirror.width = 2048; mirror.height = 128; const mg = mirror.getContext('2d'); mg.fillStyle = '#040508'; mg.fillRect(0, 0, 2048, 128);
    const mx = 2048 / len, my = 64 / TALL, paint = (s0, s1, sg, y0, y1, c) => { mg.fillStyle = c; const a = ((s0 % len) + len) % len; mg.fillRect(a * mx, (sg > 0 ? 128 : 64) - Math.min(TALL, y1) * my, Math.max(1.4, (s1 - s0) * mx), (Math.min(TALL, y1) - y0) * my); };   // the picture the wet road mirrors; row 0 of the texture is the bottom
    const box = (c, ry, w, d, y0, h, k, u, dim = 1) => {
      const sx = Math.cos(ry), sz = -Math.sin(ry), nx = Math.sin(ry), nz = Math.cos(ry), pt = (a, b, y) => [c.x + sx * a + nx * b, y, c.z + sz * a + nz * b], cs = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]], v0 = (u * 7 | 0) / 24;
      for (let e = 0; e < 4; e++) { const a = cs[e], b = cs[(e + 1) % 4], l = e % 2 ? d : w, q = (e === 0 ? 1 : e === 2 ? .7 : .82) * dim, lo = y0 < 8 ? [1.28 * q, 1.2 * q, 1.1 * q] : [q, q, q], top = Math.max(.72, 1 - (y0 + h) / 260) * q; const u0 = ((u + e * 5) | 0) / 16; if (k < 0) plain.quad(pt(...a, y0), pt(...b, y0), pt(...b, y0 + h), pt(...a, y0 + h), 0, 0, 1, 1, [.055 * dim, .055 * dim, .065 * dim], [.035, .036, .046]); else wall[k].quad(pt(...a, y0), pt(...b, y0), pt(...b, y0 + h), pt(...a, y0 + h), u0, v0, u0 + l / COL / 16, v0 + h / FLOOR / 24, lo, [top, top, top]); }
      const y = y0 + h; plain.quad(pt(...cs[0], y), pt(...cs[1], y), pt(...cs[2], y), pt(...cs[3], y), 0, 0, 1, 1, [.03, .031, .04]);
    };
    const avg = ['58,66,80', '84,62,40', '72,64,52', '20,24,34'], free = (s) => cross.some((u) => Math.abs(((s / len - u + 1.5) % 1) - .5) * len < 15);
    for (const sg of [-1, 1]) {
      let s = sg > 0 ? 9 : 0, left = 4 + rnd() * 3 | 0; while (s < len - 12) {
        const w = COL * (6 + rnd() * 7 | 0), mid = s + w / 2; if (br(s) || br(s + w)) { s += 10; continue; }
        if (left-- <= 0 || free(s) || free(s + w)) {                      // a side street, with somebody waiting in it
          const g0 = s + 8, a = at(g0, sg * FRONT), ry = head(g0), c = Math.cos(ry) * sg, q = -Math.sin(ry) * sg, fx = Math.sin(ry), fz = Math.cos(ry), pt = (l, o) => [a.x + c * o + fx * l, a.y + .02, a.z + q * o + fz * l]; const e = 88; const quad = [pt(-7, 0), pt(7, 0), pt(7, e), pt(-7, e)]; if (sg < 0) quad.reverse(); side.quad(...quad, 0, 0, 1, 1, [1, 1, 1]);
          for (let o = 14; o < e; o += 24) for (const l of [-7.6, 7.6]) { const p = pt(l, o); dots.push([p[0], p[1] + 7, p[2], 1, .72, .42]); } for (let k = 0; k < 3; k++) { const o = 12 + rnd() * 62, l = rnd() < .5 ? -3 : 3, p = l < 0 ? [1, .95, .82] : [1, .08, .05]; for (const d of [-.7, .7]) { const r = pt(l + d, o); dots.push([r[0], r[1] + .7, r[2], ...p]); } }
          paint(g0 - 7, g0 + 7, sg, 0, 5, '#33291c'); left = 5 + rnd() * 4 | 0; s += free(s) || free(s + w) ? 24 : 16.5; continue;
        }
        const d = COL * (6 + rnd() * 4 | 0), k = any([0, 0, 1, 1, 1, 2, 2, 3]), tower = rnd() < .3, h = FLOOR * (tower ? 14 + rnd() * 16 | 0 : 4 + rnd() * 9 | 0), ry0 = head(mid), ry = ry0 + (sg > 0 ? -PI / 2 : PI / 2), c = at(mid, sg * (FRONT + d / 2)), y = c.y - .1, u = rnd() * 16 | 0;
        box(c, ry, w - .1, d, y, SHOP + .1, -1, 0); box(c, ry, w, d, y + SHOP + .1, h, k, u);
        if (tower && rnd() < .6) { box(c, ry, w - 2 * COL, d - 2 * COL, y + SHOP + h, FLOOR * (4 + rnd() * 8 | 0), k, u + 3); red.push([c.x, y + SHOP + h + 44, c.z]); } else box(c, ry, w * .4, d * .4, y + SHOP + h, 2.6, -1, 0, 1.3);
        const sx = Math.cos(ry), sz = -Math.sin(ry), nx = Math.sin(ry), nz = Math.cos(ry), fp = (a, b, yy) => [c.x + sx * a + nx * (d / 2 + b), y + yy, c.z + sz * a + nz * (d / 2 + b)], u0 = (rnd() * 8 | 0) / 8, n = Math.round(w / 6.4);
        shop.quad(fp(-w / 2, .06, .2), fp(w / 2, .06, .2), fp(w / 2, .06, SHOP), fp(-w / 2, .06, SHOP), u0, 0, u0 + n / 8, 1);
        for (let j = 0; j < n; j++) { const q = SHOPS[(Math.round(u0 * 8) + (sg > 0 ? n - 1 - j : j)) % 8]; paint(s + j * w / n, s + (j + .85) * w / n, sg, 0, 3.6, q[3] === 0 ? '#15161a' : q[3] === 2 || q[3] === 4 ? '#b9c6cf' : '#c08a4c'); if (q[1]) paint(s + j * w / n, s + (j + .8) * w / n, sg, 3.6, 4.8, q[2]); }
        paint(s, s + w, sg, SHOP, h + SHOP, `rgb(${avg[k]})`); for (let j = 0; j < w * h / 60; j++) { const q = s + rnd() * w, yy = 6 + rnd() * Math.min(52, h - 2); paint(q, q + 2.4, sg, yy, yy + 1.6, `rgba(${rnd() < .6 ? '255,206,140' : '214,228,242'},.75)`); }
        if (rnd() < .5) { const e = (rnd() < .5 ? -1 : 1) * (w / 2 - 1), z = 5 + rnd() * 3.5, t = z + 5 + rnd() * 2.5, b = rnd() * 8 | 0; blade.quad(fp(e, 1.75, z), fp(e, .3, z), fp(e, .3, t), fp(e, 1.75, t), b / 8, 0, (b + 1) / 8, 1); blade.quad(fp(e + .02, .3, z), fp(e + .02, 1.75, z), fp(e + .02, 1.75, t), fp(e + .02, .3, t), b / 8, 0, (b + 1) / 8, 1); const at1 = s + w / 2 + (sg > 0 ? -e : e); paint(at1 - 1.3, at1 + 1.3, sg, z, t, BLADES[b][1]); }
        if (!tower && h < 32 && rnd() < .34) { const a = (sg > 0 ? 1 : -1) * .75, q = ry + a, cx = Math.cos(q), cz = -Math.sin(q), b = rnd() * 4 | 0, f = fp(0, -4, SHOP + h), pt = (l, yy) => [f[0] + cx * l, f[1] + yy, f[2] + cz * l]; ads.quad(pt(-7, 1.2), pt(7, 1.2), pt(7, 8.2), pt(-7, 8.2), (b % 2) / 2, .5 - (b >> 1) / 2, (b % 2) / 2 + .5, 1 - (b >> 1) / 2); const bk = (l, yy) => { const p = pt(l, yy); return [p[0] - Math.sin(q) * .3, p[1], p[2] - Math.cos(q) * .3]; }; plain.quad(bk(7, 0), bk(-7, 0), bk(-7, 8.3), bk(7, 8.3), 0, 0, 1, 1, [.03, .03, .035]); }
        if (rnd() < .75) for (let j = 0, m = 1 + rnd() * 4 | 0; j < m; j++) { const q = s + rnd() * w, o = sg * (16.2 + rnd() * 3.6), p = at(q, o, .16), r = head(q), a = Math.cos(r) * .42, b = -Math.sin(r) * .42, v = rnd() * 8 | 0, hh = 1.62 + rnd() * .22; folk.quad([p.x + a, p.y, p.z + b], [p.x - a, p.y, p.z - b], [p.x - a, p.y + hh, p.z - b], [p.x + a, p.y + hh, p.z + b], v / 8, 0, (v + 1) / 8, 1); }
        s += w + (rnd() < .2 ? 3.2 : .15);
      }
      // taller ones behind, seen over the roofs and down the side streets
      for (let q = 20; q < len; q += 40 + rnd() * 34) { if (br(q - 40) || br(q + 40)) continue; const w = COL * (7 + rnd() * 6 | 0), d = COL * (7 + rnd() * 5 | 0), o = sg * (72 + rnd() * 20), c = at(q, o), h = FLOOR * (18 + rnd() * 26 | 0), k = any([0, 0, 2, 3, 3, 1]); if (free(q)) continue; box(c, head(q) + (rnd() - .5) * .3, w, d, c.y - .4, h, k, rnd() * 16 | 0, .8); if (h > 95) red.push([c.x, c.y + h + 2, c.z]); }
    }
    // the bridge: open sky and water, only its cables and lamps in the wet road
    for (let k = 0; k < lamps; k++) for (const sg of [-1, 1]) { paint(k * ls - 1, k * ls + 1, sg, 0, 12, 'rgba(255,190,110,.55)'); paint(k * ls - 1.2, k * ls + 1.2, sg, 8, 10.5, '#ffe2b4'); }
    const ref = new X.CanvasTexture(mirror); ref.wrapS = X.RepeatWrapping; ref.generateMipmaps = false; ref.minFilter = X.LinearFilter; U.uRef.value = ref; U.uLen.value = len; U.uLs.value = ls;
    wall.forEach((w, k) => G.add(w.mesh(front(basic({ map: F[k], vertexColors: true }))))); const st = art('shop'); st.anisotropy = aniso; G.add(shop.mesh(front(basic({ map: st, color: 0xe8e8e8 }))), plain.mesh(front(basic({ vertexColors: true, side: X.DoubleSide }))), blade.mesh(basic({ map: art('blade'), color: 0xffffff })), ads.mesh(basic({ map: art('ads'), color: 0xdddddd })), folk.mesh(basic({ map: art('folk'), alphaTest: .5, side: X.DoubleSide, color: 0xb8a48c })));
    G.add(side.mesh(basic({ side: X.DoubleSide, map: pic(128, 512, (g, w, h) => { g.fillStyle = '#17181c'; g.fillRect(0, 0, w, h); for (let y = 90; y < h; y += 140) { blot(g, 0, y, 70, 'rgba(255,190,110,.32)'); blot(g, w, y, 70, 'rgba(255,190,110,.32)'); } g.fillStyle = '#8d8b84'; for (let k = 0; k < 7; k++) g.fillRect(6 + k * 17.5, h - 40, 10, 32); for (let y = 0; y < h - 60; y += 40) g.fillRect(w / 2 - 1.2, y, 2.4, 20); }, false) })));

    // lamps, their light in the air, trees, reflectors on the barriers
    const list = []; for (let k = 0; k < lamps; k++) for (const sg of [-1, 1]) list.push([k * ls, sg]);
    const post = X.BufferGeometryUtils.mergeBufferGeometries([new X.CylinderGeometry(.07, .13, 9.6, 7).translate(0, 4.8, 0), new X.CylinderGeometry(.05, .06, 3.1, 6).rotateX(PI / 2).rotateX(-.09).translate(0, 9.72, 1.5), new X.BoxGeometry(.42, .13, .95).translate(0, 9.84, 3.1), new X.CylinderGeometry(.2, .24, .8, 8).translate(0, .4, 0)].map((g) => g.index ? g.toNonIndexed() : g));
    const stand = (y) => (q, k) => { const [s, sg] = list[k]; q.position.copy(at(s, sg * 15, .1)); q.position.y += y; q.rotation.y = head(s) + (sg > 0 ? -PI / 2 : PI / 2); };
    G.add(copies(post, new X.MeshStandardMaterial({ color: 0x3a3e46, roughness: .5, metalness: .6 }), list.length, stand(0)), copies(new X.BoxGeometry(.34, .05, .8).translate(0, 9.76, 3.1), basic({ color: 0xffe9c4, toneMapped: false }), list.length, stand(0)));
    for (const [s, sg] of list) { const p = at(s, sg * 11.9, 9.75); dots.push([p.x, p.y, p.z, 1, .74, .44]); }
    const spots = []; for (let s = 11; s < len; s += 14) for (const sg of [-1, 1]) if (!br(s) && !free(s) && rnd() < .72) spots.push([s + rnd() * 4, sg, 5.4 + rnd() * 2.6, rnd() * PI]);
    const leaf = X.BufferGeometryUtils.mergeBufferGeometries([0, PI / 3, 2 * PI / 3].map((a) => new X.PlaneGeometry(1, 1).translate(0, .5, 0).rotateY(a))); G.add(copies(leaf, new X.MeshBasicMaterial({ map: art('tree'), alphaTest: .45, side: X.DoubleSide, color: 0xd8c8a8 }), spots.length, (q, k) => { const [s, sg, h, a] = spots[k]; q.position.copy(at(s, sg * 15.9, .1)); q.rotation.y = a; q.scale.set(h * .82, h, h * .82); }));
    const nub = Math.floor(len / 14) * 2; G.add(copies(new X.PlaneGeometry(.16, .1), basic({ color: 0xffa630, toneMapped: false }), nub, (q, k) => { const s = (k >> 1) * 14 + 5, sg = k % 2 ? 1 : -1; q.position.copy(at(s, sg * 14.15, .72)); q.rotation.y = head(s) + PI; }));
    const points = (l, size, map) => { const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(l.flatMap((d) => d.slice(0, 3)), 3)); g.setAttribute('color', new X.Float32BufferAttribute(l.flatMap((d) => d.length > 3 ? d.slice(3) : [1, .12, .08]), 3)); const m = new X.Points(g, new X.PointsMaterial({ map, size, vertexColors: true, transparent: true, depthWrite: false, blending: X.AdditiveBlending })); m.frustumCulled = false; return m; }, gt = art('glow'); G.add(points(dots, 5.2, gt), points(red, 6, gt));

    // signs over the road
    const sm = basic({ map: art('sign'), color: 0xc8c8c8 }), metal = new X.MeshStandardMaterial({ color: 0x4a5058, roughness: .5, metalness: .6 }), beams = [], boards = sheet();
    [.03, .33, .5, .655].forEach((u, k) => { const s = u * len, ry = head(s), p = at(s, 0), c = Math.cos(ry), z = -Math.sin(ry); beams.push([p, ry, 30.4, .34, .34, 0, 7.6], [p, ry, 30.4, .34, .34, 0, 9.5], [p, ry, .4, 9.7, .4, -15, 4.8], [p, ry, .4, 9.7, .4, 15, 4.8]); for (let j = -14; j < 15; j += 3.5) beams.push([p, ry, .14, 1.9, .14, j, 8.55]); [[-6.2, k], [6.2, (k + 1) % 4]].forEach(([o, b]) => { const f = (a, y) => [p.x + c * a - Math.sin(ry) * .3, p.y + y, p.z + z * a - Math.cos(ry) * .3], u0 = (b % 2) / 2, v0 = .5 - (b >> 1) / 2; boards.quad(f(o + 3.6, 6.9), f(o - 3.6, 6.9), f(o - 3.6, 10.5), f(o + 3.6, 10.5), u0, v0, u0 + .5, v0 + .5); }); });
    G.add(copies(new X.BoxGeometry(1, 1, 1), metal, beams.length, (q, k) => { const [p, ry, w, h, d, o, y] = beams[k]; q.position.set(p.x + Math.cos(ry) * o, p.y + y, p.z - Math.sin(ry) * o); q.rotation.y = ry; q.scale.set(w, h, d); }), boards.mesh(sm));

    // the horizon goes wherever the camera goes
    const follow = (o) => { o.frustumCulled = false; o.onBeforeRender = (r, s, c) => { const e = o.matrixWorld.elements, w = c.matrixWorld.elements; e[12] = w[12]; e[14] = w[14]; }; G.add(o); return o; }, ft = art('far'); ft.repeat.set(3, 1);
    follow(new X.Mesh(new X.CylinderGeometry(1500, 1500, 250, 48, 1, true).translate(0, 118, 0), basic({ map: ft, alphaTest: .5, side: X.BackSide, fog: false, color: 0xb9b4c4 })));
    follow(new X.Mesh(new X.CylinderGeometry(1700, 1700, 620, 32, 1, true).translate(0, 300, 0), basic({ map: pic(4, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#000'); q.addColorStop(.55, '#0d0b16'); q.addColorStop(.85, '#33232c'); q.addColorStop(1, '#5c3a30'); g.fillStyle = q; g.fillRect(0, 0, w, h); }, false), side: X.BackSide, fog: false, transparent: true, depthWrite: false, blending: X.AdditiveBlending }))).renderOrder = -1;
    return G;
  }
  // Every picture is drawn once and kept. Drawn one at a time while the police get ready, they never hold up the game.
  const DRAW = { road: roadTex, walk: walkTex, wall: wallTex, f0: () => facade(0), f1: () => facade(1), f2: () => facade(2), f3: () => facade(3), shop: shopTex, blade: bladeTex, ads: adTex, sign: signTex, tree: treeTex, folk: folkTex, glow, far: farTex }, drawn = {};
  const art = (k) => { if (!drawn[k]) { seed = 7919 + Object.keys(DRAW).indexOf(k) * 104729; drawn[k] = DRAW[k](); } return drawn[k]; };
  let kept = null, slab = null;
  window.NIGHTCITY = { LANES: [-9.75, -5.85, -1.95, 1.95, 5.85, 9.75], U, at, band, jobs: () => Object.keys(DRAW).filter((k) => !drawn[k]).map((k) => () => art(k)), concrete: () => slab = slab || front(new X.MeshStandardMaterial({ map: art('wall'), color: 0x77777c, roughness: .92 })), build(over, cross) { line.visible = scr.visible = false; if (!kept) kept = make(over, cross); this.wet(); S.add(kept); return kept; },
    wet() { U.uWet.value = gfx < 1 ? 0 : wx === 1 ? .95 : .62; } };                 // the mirror in the road is the first thing a slow phone does without
})();
