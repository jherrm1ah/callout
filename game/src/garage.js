/* The garage: a detailing studio at night. Hexagon ceiling lights, a matt concrete floor with a soft
   reflection, a glazed front onto the city, a workshop wall, a tyre wall and a car on the lift.
   Runs after index.html (uses S, R, cam, car, room, sun, hemi, sky, gfx, tm, lscr, gtab, view2, spin, idle, drag, glass)
   and before locker.js, which wraps garageCam again for the Drivers screen.
   Light on the walls and floor is painted into their textures, so the room costs almost nothing to light.
   While the garage is drawn, the track 200 m below is hidden and the garage has its own reflections: both are set
   and put back around each render, so nothing leaks into a race. */
(function () {
  if (typeof THREE === 'undefined' || typeof garageCam !== 'function' || typeof room === 'undefined') return;
  const X = THREE, Y = 200, W = 12, D = 10.5, H = 5.3, PI = Math.PI;
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; t.anisotropy = 8; return t; };
  const basic = (o) => new X.MeshBasicMaterial(o), std = (c, r, m, o) => new X.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const speck = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = rnd() < .5 ? `rgba(0,0,0,${a * rnd()})` : `rgba(255,255,255,${a * .6 * rnd()})`; const s = 1 + rnd() * 2.5; g.fillRect(rnd() * w, rnd() * h, s, s); } };
  const pool = (g, x, y, rx, ry, col, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(.55, `rgba(${col},${a * .42})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };

  // ---- merged geometry: one mesh per material ---------------------------------------------
  const MAT = {
    steel: std(0x8d9299, .32, .9), dark: std(0x17191d, .45, .6), red: std(0x8f0f14, .28, .35), rubber: std(0x0b0b0c, .85, 0), wood: std(0x6b4a2c, .55, 0), rim: std(0xb4b8be, .25, .9), yellow: std(0xc79a10, .4, .3), grey: std(0x3d4148, .5, .4),
    lamp: basic({ color: 0xffffff, toneMapped: false }), cool: basic({ color: 0xcfe4ff, toneMapped: false }), amber: basic({ color: 0xf1f5ff, toneMapped: false }), blue: basic({ color: 0x7fa6e0, toneMapped: false })
  };
  const HEX = Array.from({ length: 7 }, (_, i) => MAT['hex' + i] = basic({ color: 0xffffff, toneMapped: false })), dim = []; // dim: [material, own colour, group]
  const lamp = (m, group) => { dim.push([m, m.color.clone(), group || 'room']); return m; };
  const bins = {}, V = new X.Vector3(), N3 = new X.Matrix3();
  function put(k, g, x, y, z, ry, rz) {
    const m = new X.Matrix4().makeRotationFromEuler(new X.Euler(0, ry || 0, rz || 0, 'YXZ')).setPosition(x, Y + y, z), q = g.index ? g.toNonIndexed() : g, b = bins[k] = bins[k] || { p: [], n: [] }, P = q.attributes.position, N = q.attributes.normal; N3.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i).applyMatrix4(m); b.p.push(V.x, V.y, V.z); V.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); b.n.push(V.x, V.y, V.z); }
  }
  const box = (k, w, h, d, x, y, z, ry, rz) => put(k, new X.BoxGeometry(w, h, d), x, y, z, ry, rz), tube = (k, r, h, x, y, z, n) => put(k, new X.CylinderGeometry(r, r, h, n || 16), x, y, z);
  const panel = (mat, w, h, x, y, z, ry) => { const o = new X.Mesh(new X.PlaneGeometry(w, h), mat); o.position.set(x, Y + y, z); o.rotation.y = ry || 0; room.add(o); return o; };
  const blobs = []; // soft shadows painted on the floor: x, z, half width, half depth, strength

  // ---- ceiling: hexagon lights ------------------------------------------------------------
  function hexes(add) { // unique edges of a honeycomb above the car
    const s = .98, seen = new Set();
    for (let c = -3; c <= 3; c++) for (let r = -2; r <= 2; r++) {
      const cx = c * s * 1.5, cz = (r + (c & 1 ? .5 : 0)) * s * Math.sqrt(3);
      for (let i = 0; i < 6; i++) { const a = i * PI / 3, b = a + PI / 3, x0 = cx + s * Math.cos(a), z0 = cz + s * Math.sin(a), x1 = cx + s * Math.cos(b), z1 = cz + s * Math.sin(b), k = Math.round((x0 + x1) * 50) + ',' + Math.round((z0 + z1) * 50); if (seen.has(k)) continue; seen.add(k); add((x0 + x1) / 2, (z0 + z1) / 2, s, -Math.atan2(z1 - z0, x1 - x0)); }
    }
  }
  // ---- wheels and tyres for the racks -----------------------------------------------------
  const tyre = new X.TorusGeometry(.265, .095, 10, 28), hub = new X.CylinderGeometry(.19, .19, .10, 24).rotateX(PI / 2), spoke = new X.BoxGeometry(.035, .34, .13);
  const wheelAt = (x, y, z, ry) => { put('rubber', tyre, x, y, z, ry); put('dark', hub, x, y, z, ry); for (let i = 0; i < 5; i++) put('rim', spoke, x, y, z, ry, i * PI / 5); };

  function build() {
    for (const o of [...room.children]) room.remove(o);
    hexes((x, z, s, ry) => { box('hex' + Math.max(0, Math.min(6, Math.round(x / 1.47) + 3)), s * .93, .035, .05, x, H - .32, z, ry); box('dark', s, .05, .08, x, H - .28, z, ry); });
    for (const x of [-9.4, 9.4]) for (const z of [-6, 0, 6]) { box('cool', .09, .04, 3.6, x, H - .5, z); box('dark', .16, .07, 3.8, x, H - .45, z); }
    for (let z = -9; z <= 9; z += 3) { box('dark', W * 2, .26, .12, 0, H - .13, z); } for (const x of [-7.2, 7.2]) { box('grey', .5, .34, D * 2, x, H - .2, 0); } tube('steel', .05, .3, 0, H, 0);

    // ---- back wall (-z): dark panels, the sign, the tool line
    const back = canvas(2048, 460, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#1c212d'); q.addColorStop(.6, '#141823'); q.addColorStop(1, '#0b0e15'); g.fillStyle = q; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, .10);
      for (let x = 0; x <= w; x += 204.8) { g.fillStyle = '#090a0b'; g.fillRect(x - 2, 0, 4, h); g.fillStyle = '#ffffff10'; g.fillRect(x + 2, 0, 1.5, h); } g.fillStyle = '#090a0b'; g.fillRect(0, 232, w, 4);
      for (let x = 102; x < w; x += 204.8) pool(g, x, 0, 120, 330, '230,140,120', .16); pool(g, w / 2, 130, 620, 200, '217,74,56', .16); pool(g, w * .16, 250, 430, 330, '217,44,38', .30); pool(g, w * .9, 330, 380, 260, '255,122,44', .13);
    }); panel(lamp(basic({ map: back })), W * 2, H, 0, H / 2, -D);
    const sign = canvas(1024, 220, (g, w, h) => { g.font = 'italic 900 150px "Arial Black",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const [b, c, l] of [[46, '#ff3a2c', 6], [18, '#ffd9d2', 6], [0, '#ffffff', 5]]) { g.shadowBlur = b; g.shadowColor = '#ff5a48'; g.strokeStyle = c; g.lineWidth = l; g.strokeText('RIFT3', w / 2, h / 2, w - 90); } });
    panel(lamp(basic({ map: sign, transparent: true, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false }), 'sign'), 7.4, 1.6, 0, 3.55, -D + .08);
    for (const x of [-4.6, 4.6]) { box('amber', .05, 2.4, .05, x, 3.55, -D + .06); box('dark', .14, 2.6, .05, x, 3.55, -D + .03); }
    // tool chests and a wooden bench
    for (let i = 0; i < 6; i++) { const x = -4.4 + i * 1.76; box(i % 5 ? 'dark' : 'red', 1.7, .86, .7, x, .52, -D + .45); for (let k = 0; k < 4; k++) { box('grey', 1.6, .17, .02, x, .20 + k * .205, -D + .81); box('steel', 1.2, .022, .03, x, .265 + k * .205, -D + .835); } }
    box('wood', 10.6, .06, .8, 0, .98, -D + .45); blobs.push([0, -D + .55, 5.9, .95, .85]);
    box('dark', 10.4, .62, .03, 0, 1.5, -D + .03); for (let i = 0; i < 30; i++) { const x = -5 + i * .345, l = .22 + .2 * rnd(); box(rnd() < .25 ? 'red' : 'rim', .045, l, .03, x, 1.72 - l / 2, -D + .07); if (i % 3) box('rim', .09, .05, .03, x, 1.73, -D + .07); }
    box('red', .5, .32, .3, -3.6, 1.17, -D + .45); box('dark', .55, .36, .05, 2.4, 1.25, -D + .5); box('blue', .5, .30, .01, 2.4, 1.25, -D + .53); for (let i = 0; i < 6; i++) tube(['red', 'yellow', 'steel', 'dark'][i % 4], .045, .2, 3.4 + i * .13, 1.11, -D + .4, 12);

    // ---- front (+z): glass wall over the city
    const city = canvas(2048, 700, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#090a0b'); q.addColorStop(.55, '#212224'); q.addColorStop(.8, '#4a3d36'); q.addColorStop(1, '#8a5a3c'); g.fillStyle = q; g.fillRect(0, 0, w, h);
      for (let l = 0; l < 3; l++) for (let x = -20; x < w;) { const bw = 40 + rnd() * 80, bh = (200 + rnd() * 330) * (1 - l * .22), y = h - bh; g.fillStyle = ['#262729', '#191a1b', '#0f1011'][l]; g.fillRect(x, y, bw, bh); for (let yy = y + 8; yy < h - 6; yy += 11) for (let xx = x + 5; xx < x + bw - 6; xx += 9) if (rnd() < .28) { g.fillStyle = ['#ffd899', '#ffbe6e', '#e0e1e3', '#ffe9c4'][rnd() * 4 | 0]; g.globalAlpha = .25 + rnd() * .65; g.fillRect(xx, yy, 4, 5); } g.globalAlpha = 1; x += bw + rnd() * 26; }
      for (let i = 0; i < 90; i++) pool(g, rnd() * w, h - 10 - rnd() * 60, 9, 9, rnd() < .5 ? '255,170,80' : '255,80,60', .8);
    }); panel(basic({ map: city }), 52, 15, 0, 4.0, D + 13, PI);
    for (let x = -W; x <= W; x += 2.4) box('dark', .09, H, .16, x, H / 2, D); for (const y of [.08, 2.9, H - .1]) box('dark', W * 2, .12, .16, 0, y, D);
    panel(new X.MeshBasicMaterial({ color: 0x9fc4ff, transparent: true, opacity: .045, depthWrite: false }), W * 2, H, 0, H / 2, D - .02, PI);
    const ledge = basic({ color: 0x0a0c10 }); { const o = new X.Mesh(new X.PlaneGeometry(52, 13).rotateX(-PI / 2), ledge); o.position.set(0, Y - .3, D + 6.6); room.add(o); }

    // ---- left (-x): concrete, wheels on racks
    const conc = (f) => canvas(2048, 512, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#54464a'); q.addColorStop(.7, '#3b3134'); q.addColorStop(1, '#241c1e'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) pool(g, rnd() * w, rnd() * h, 80 + rnd() * 220, 40 + rnd() * 120, rnd() < .5 ? '0,0,0' : '255,226,216', .06); speck(g, w, h, 14000, .13);
      g.fillStyle = '#0005'; for (let x = 0; x <= w; x += 256) g.fillRect(x - 1, 0, 3, h); g.fillRect(0, 250, w, 3); for (let x = 32; x < w; x += 64) for (const y of [40, 210, 300, 470]) if (((x - 32) / 64) % 4 === 0 || ((x - 32) / 64) % 4 === 3) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
      for (let x = 170; x < w; x += 340) pool(g, x, 20, 190, 380, '236,120,98', .20); if (f) f(g, w, h);
    });
    panel(lamp(basic({ map: conc((g, w, h) => { g.font = 'italic 900 250px "Arial Black",Arial,sans-serif'; pool(g, 420, 330, 560, 260, '217,74,56', .24); g.fillStyle = '#c9d6ee'; g.globalAlpha = .5; g.fillText('01', 1560, 300); g.globalAlpha = 1; }) })), D * 2, H, -W, H / 2, 0, PI / 2);
    for (const y of [.75, 1.6, 2.45]) { for (const q of [-.18, .18]) box('steel', .05, .05, 7.2, -W + .42 + q, y - .33, -3.4); for (let i = 0; i < 9; i++) if (rnd() > .1) wheelAt(-W + .42, y, -6.6 + i * .8, PI / 2); } for (const z of [-7, -3.4, .2]) for (const q of [.12, .74]) box('dark', .06, 2.9, .06, -W + q, 1.45, z); blobs.push([-W + .5, -3.4, 1.0, 4.1, .8]);
    for (const [x, z, n] of [[-W + .9, 2.2, 4], [-W + .95, 3.1, 3]]) { for (let i = 0; i < n; i++) put('rubber', new X.TorusGeometry(.25, .11, 10, 28).rotateX(PI / 2), x, .11 + i * .21, z); blobs.push([x, z, .65, .65, .9]); }
    tube('red', .28, .9, -W + .8, .48, 4.6, 24); tube('steel', .285, .04, -W + .8, .78, 4.6, 24); blobs.push([-W + .8, 4.6, .5, .5, .8]);

    // ---- right (+x): shutters and the two-post lift
    panel(lamp(basic({ map: conc((g, w, h) => {
      const k = w / (D * 2); for (const [x0, n] of [[1.2, '02'], [13.4, '03']]) { const a = x0 * k, b = 5.6 * k, t = h * .20; const s = g.createLinearGradient(0, t, 0, h); s.addColorStop(0, '#2b303c'); s.addColorStop(1, '#141822'); g.fillStyle = s; g.fillRect(a, t, b, h - t); for (let y = t; y < h; y += 13) { g.fillStyle = '#0007'; g.fillRect(a, y, b, 3); g.fillStyle = '#ffffff12'; g.fillRect(a, y + 4, b, 2); } g.strokeStyle = '#0c0d0e'; g.lineWidth = 12; g.strokeRect(a, t, b, h); g.fillStyle = '#f2f4f8'; g.font = 'italic 900 150px "Arial Black",Arial,sans-serif'; g.textAlign = 'center'; g.globalAlpha = .8; g.fillText(n, a + b / 2, h * .66); g.globalAlpha = 1; pool(g, a + b / 2, t, b * .55, 200, '255,138,62', .17); }
      g.fillStyle = '#d6d2c8'; g.font = 'italic 800 34px Arial,sans-serif'; g.textAlign = 'center'; g.globalAlpha = .75; g.fillText('VIRT TECHNOLOGIES', w / 2, 60); g.globalAlpha = 1;
    }) })), D * 2, H, W, H / 2, 0, -PI / 2);
    for (const z of [-7.0, -3.6]) { box('red', .34, 3.7, .30, 8.6, 1.85, z); box('dark', .7, .05, .6, 8.6, .03, z); box('yellow', .36, .16, .32, 8.6, .5, z); for (const q of [-1, 1]) box('dark', 1.35, .09, .12, 8.6 + q * .6, 1.60, z + (z < -5 ? .55 : -.55), (z < -5 ? -1 : 1) * q * .7); blobs.push([8.6, z, .7, .6, .8]); } box('red', .3, .22, 3.7, 8.6, 3.75, -5.3);
    box('red', .75, .8, .5, W - .6, .55, .2, 0); for (let k = 0; k < 4; k++) box('steel', .02, .02, .4, W - .985, .28 + k * .19, .2); blobs.push([W - .6, .2, .75, .6, .8]); box('yellow', .5, .1, .5, W - 1.7, .2, 1.4, .5); tube('steel', .03, 1.0, W - 1.7, .6, 1.4, 10);
    for (let i = 0; i < 3; i++) box(['dark', 'grey', 'red'][i], .6, .45, .8, W - .6, .23 + i * .46, 8.4, i * .1); blobs.push([W - .6, 8.4, .7, .8, .8]);
    { const o = new X.Mesh(new X.PlaneGeometry(W * 2, D * 2).rotateX(PI / 2), lamp(basic({ color: 0x0b0c0e }))); o.position.y = Y + H; room.add(o); }

    // ---- turntable edge
    { const r = new X.Mesh(new X.RingGeometry(3.30, 3.335, 128).rotateX(-PI / 2), ringM = basic({ color: 0xaeb8c4 })); r.position.y = Y + .004; r.name = 'ring'; room.add(r); }
    for (const k in bins) { const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(bins[k].p, 3)); g.setAttribute('normal', new X.Float32BufferAttribute(bins[k].n, 3)); room.add(new X.Mesh(g, MAT[k])); delete bins[k]; }
    for (const [x, z, rot, up] of PARK) blobs.push(up ? [x, z, 1.7, 2.6, .5] : [x, z, 1.25, 2.55, .97, rot]);
    lamp(MAT.cool, 'strip'); lamp(MAT.amber, 'sign'); floor(); haze();
  }
  const PARK = [[-7.6, -6.6, .75, 0], [8.6, -5.3, 0, 1.68], [-7.4, 6.6, 2.35, 0]];

  // ---- floor: sealed matt concrete: painted light and shadow, and only a soft trace of what stands on it ---------------------------
  let fl = null, mir = null, under = null, beamsM = null; const mcam = new X.PerspectiveCamera(), U = { mr: { value: null }, mm: { value: new X.Matrix4() }, on: { value: 0 } };
  let ringM = null, glowM = null;
  // The light under the car, in the colour of what is chosen. A new choice dims it and the lamps for a moment, then they come up in the new colour.
  const ICE = '#D94A38', BLUE = '#D94A38', VIOLET = '#8a5cff', ORANGE = '#ff7a2c', mood = { now: new X.Color(BLUE), to: new X.Color(BLUE), css: '', dip: 0, tone: '', at: '' };
  const hue = (c, or) => { const q = new X.Color(c || '#fff').getHSL({}); return q.s < .25 || q.l > .93 ? or || BLUE : c; };
  const rank = (id) => { const p = window.MARKETDATA && MARKETDATA.CARS[id] || 0; return p >= 200 ? ORANGE : p >= 100 ? VIOLET : p ? BLUE : ICE; };
  const rgb = (c) => { const q = new X.Color(c); return [q.r, q.g, q.b].map((v) => Math.round(v * 255)).join(); };
  function light(dt) {
    const want = mood.at && mood.at === GU.at ? hue(mood.tone, rank(curCar)) : rank(curCar);
    if (want !== mood.css) { if (mood.css) mood.dip = 1; mood.css = want; mood.to.set(want); GU.style.setProperty('--mood', rgb(want)); }
    mood.dip = Math.max(0, mood.dip - dt * 1.7); mood.now.lerp(mood.to, 1 - Math.exp(-dt * 4.5)); if (!glowM) return;
    const a = (1 - .7 * Math.sin(mood.dip * PI)) * Math.max(.05, lit); glowM.color.copy(mood.now).multiplyScalar(.55 * a); ringM.color.copy(mood.now).lerp(WHITE, .45).multiplyScalar(.42 * ringOn * (1 - .5 * Math.sin(mood.dip * PI)));
    hazeM.color.setScalar(.56 * a); hazeO.rotation.y += dt * .012;
  }
  const WHITE = new X.Color(0xffffff);
  /** Drifting smoke, 0 to 1 for every point of a picture w by h that joins up left to right: slow clouds bent by other clouds, so that it has wisps and not blots. */
  function smoke(w, h, seed) {
    let s = seed; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647, L = []; for (let o = 0; o < 6; o++) { const n = 4 << o, g = new Float32Array(n * n); for (let i = 0; i < n * n; i++) g[i] = rn(); L.push([n, g]); }
    const at = (x, y, a, b) => { let v = 0, k = .5, t = 0; for (let o = a; o < b; o++) { const [n, g] = L[o], X1 = (x - Math.floor(x)) * n, Y1 = (y - Math.floor(y)) * n, i = X1 | 0, j = Y1 | 0, i1 = (i + 1) % n, j1 = (j + 1) % n; let p = X1 - i, q = Y1 - j; p = p * p * (3 - 2 * p); q = q * q * (3 - 2 * q); v += k * ((g[j * n + i] * (1 - p) + g[j * n + i1] * p) * (1 - q) + (g[j1 * n + i] * (1 - p) + g[j1 * n + i1] * p) * q); t += k; k *= .52; } return v / t; };
    const out = new Float32Array(w * h), r = h / w; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = y / h * Math.max(.5, r), a = at(u, v, 0, 3) - .5, b = at(u + .37, v + .71, 0, 3) - .5; out[y * w + x] = Math.max(0, Math.min(1, (at(u + a * .34, v + b * .34, 0, 6) - .27) * 2.1)); } return out;
  }
  // Lit haze that stands behind the car, whichever side one looks from: the dark stays dark, but the car, the racks and the walls come clear of each other.
  let hazeM = null, hazeO = null;
  function haze() {
    const w = 512, h = 128, f = smoke(w, h, 4711), TINT = [[217, 74, 56], [196, 48, 42], [226, 88, 58], [240, 112, 70], [206, 56, 46], [186, 40, 38]];
    const map = canvas(w, h, (g) => { const im = g.createImageData(w, h), d = im.data; for (let y = 0; y < h; y++) { const t = y / (h - 1), fade = Math.min(1, t / .45) * Math.min(1, (1 - t) / .10), low = .45 + .55 * t; for (let x = 0; x < w; x++) { const q = x / w * TINT.length, i = q | 0, p = q - i, A = TINT[i], B = TINT[(i + 1) % TINT.length], k = (.22 + .78 * f[y * w + x]) * fade * low; for (let c = 0; c < 3; c++) d[(y * w + x) * 4 + c] = (A[c] * (1 - p) + B[c] * p) * k; d[(y * w + x) * 4 + 3] = 255; } } g.putImageData(im, 0, 0); });
    hazeO = new X.Mesh(new X.CylinderGeometry(5.9, 5.9, 4.2, 64, 1, true), hazeM = basic({ map, transparent: true, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false, side: X.BackSide })); hazeO.position.y = Y + 2.1; hazeO.renderOrder = 2; room.add(hazeO);
  }
  function floor() {
    const map = canvas(2048, 1792, (g, w, h) => {
      const k = w / (W * 2), px = (x) => (x + W) * k, pz = (z) => (z + D) * k; g.fillStyle = '#342d2f'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) pool(g, rnd() * w, rnd() * h, 60 + rnd() * 260, 60 + rnd() * 200, rnd() < .55 ? '0,0,0' : '236,222,216', .08); speck(g, w, h, 30000, .11);
      g.strokeStyle = '#0d0e0f'; g.lineWidth = 2.5; for (let x = -W; x <= W; x += 4) { g.beginPath(); g.moveTo(px(x), 0); g.lineTo(px(x), h); g.stroke(); } for (let z = -D; z <= D; z += 3.5) { g.beginPath(); g.moveTo(0, pz(z)); g.lineTo(w, pz(z)); g.stroke(); }
      g.lineWidth = .1 * k; g.strokeStyle = '#d98a2b'; g.globalAlpha = .38; for (const [x, z, r] of PARK) { g.save(); g.translate(px(x), pz(z)); g.rotate(-r); g.strokeRect(-1.45 * k, -2.8 * k, 2.9 * k, 5.6 * k); g.restore(); } g.globalAlpha = 1;
      g.fillStyle = '#1d191b'; g.beginPath(); g.arc(px(0), pz(0), 3.3 * k, 0, 7); g.fill(); g.save(); g.clip(); for (let r = .2; r < 3.3; r += .035) { g.strokeStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${.05 * rnd()})`; g.lineWidth = 1.5; g.beginPath(); g.arc(px(0), pz(0), r * k, 0, 7); g.stroke(); } g.restore();
      pool(g, px(0), pz(0), 6.6 * k, 5.8 * k, '217,90,70', .15); for (const x of [-9.4, 9.4]) pool(g, px(x), pz(0), 2.6 * k, 8.5 * k, '232,96,74', .16); pool(g, px(-7), pz(-D), 6 * k, 3.6 * k, '200,40,34', .24); pool(g, px(9), pz(-6), 3.6 * k, 5 * k, '255,122,44', .11); pool(g, px(0), pz(D), 11 * k, 2.4 * k, '200,70,54', .16);
      for (const [x, z, a, b, s, r] of blobs) { g.save(); g.translate(px(x), pz(z)); g.rotate(-(r || 0)); pool(g, 0, 0, a * 1.5 * k, b * 1.35 * k, '0,0,0', s); g.restore(); }
      const e = 60; for (const [x, y, a, b] of [[0, 0, w, 0], [0, h, w, 0], [0, 0, 0, h], [w, 0, 0, h]]) { const c = b ? g.createLinearGradient(x, 0, x ? w - e : e, 0) : g.createLinearGradient(0, y, 0, y ? h - e : e); c.addColorStop(0, 'rgba(0,0,0,.6)'); c.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = c; g.fillRect(0, 0, w, h); }
    });
    const m = lamp(basic({ map }));
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = 'uniform mat4 mm;varying vec4 mp;varying vec3 wp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;mp=mm*vec4(wp,1.);');
      s.fragmentShader = 'uniform sampler2D mr;uniform float on;varying vec4 mp;varying vec3 wp;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        if(on>.5){vec2 q=mp.xy/mp.w;float d=distance(cameraPosition,wp),f=pow(1.-clamp((cameraPosition.y-wp.y)/d,0.,1.),3.);
        float grain=dot(diffuseColor.rgb,vec3(.33));vec2 b=vec2(.0045,.0110)*(1.+d*.06);vec3 r=texture2D(mr,q,SOFT).rgb*.22;
        r+=(texture2D(mr,q+b,SOFT).rgb+texture2D(mr,q-b,SOFT).rgb+texture2D(mr,q+vec2(b.x,-b.y),SOFT).rgb+texture2D(mr,q+vec2(-b.x,b.y),SOFT).rgb)*.13;r+=(texture2D(mr,q+vec2(0.,b.y*2.2),SOFT).rgb+texture2D(mr,q-vec2(0.,b.y*2.2),SOFT).rgb)*.13;
        r=pow(clamp(r,0.,1.),vec3(2.2));diffuseColor.rgb+=r*(.13+.30*f)*(.45+min(grain*4.,.8));}`).split('SOFT').join(R.capabilities.isWebGL2 ? '3.2' : '0.');
    };
    const sh = canvas(512, 896, (g, w, h) => { const k = w / 4, cx = w / 2, cy = h / 2; pool(g, cx, cy, 1.75 * k, 3.1 * k, '0,0,0', 1); g.save(); g.filter = 'blur(10px)'; g.fillStyle = 'rgba(0,0,0,.86)'; g.fillRect(cx - .86 * k, cy - 2.1 * k, 1.72 * k, 4.2 * k); g.restore(); for (const x of [-.84, .84]) for (const z of [-1.4, 1.38]) pool(g, cx + x * k, cy + z * k, .3 * k, .34 * k, '0,0,0', 1); });
    under = new X.Mesh(new X.PlaneGeometry(4, 7).rotateX(-PI / 2), basic({ map: sh, transparent: true, depthWrite: false })); under.position.y = Y + .006; under.renderOrder = 1; room.add(under);
    const gl = canvas(512, 640, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; pool(g, w / 2, h / 2, w * .5, h * .5, '255,255,255', .40); pool(g, w / 2, h / 2, w * .30, h * .34, '255,255,255', .75); });
    { const o = new X.Mesh(new X.PlaneGeometry(8.6, 10.6).rotateX(-PI / 2), glowM = basic({ map: gl, transparent: true, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false })); o.position.y = Y + .005; o.renderOrder = .5; room.add(o); under.userData.glow = o; }
    const hl = canvas(256, 384, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; for (const x of [.36, .64]) { pool(g, w * x, h * .60, w * .26, h * .40, '255,244,220', .75); pool(g, w * x, h * .80, w * .13, h * .20, '255,250,236', .8); } });
    beamsM = new X.Mesh(new X.PlaneGeometry(4.2, 6.4).rotateX(-PI / 2).rotateY(PI), basic({ map: hl, transparent: true, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false })); beamsM.position.y = Y + .008; beamsM.renderOrder = 2; beamsM.visible = false; room.add(beamsM);
    fl = new X.Mesh(new X.PlaneGeometry(W * 2, D * 2).rotateX(-PI / 2), m); fl.position.y = Y; room.add(fl);
  }
  const P0 = new X.Vector3(), L0 = new X.Vector3(), BIAS = new X.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  function mirror() {
    if (API.alt) return;
    if (gfx < 2 || view2 === 4) { U.on.value = 0; return; }
    const c = R.domElement, w = Math.min(960, c.width >> 1), h = Math.max(1, Math.round(w * c.height / c.width));
    if (!mir) mir = new X.WebGLRenderTarget(w, h, { minFilter: R.capabilities.isWebGL2 ? X.LinearMipmapLinearFilter : X.LinearFilter, magFilter: X.LinearFilter, generateMipmaps: !!R.capabilities.isWebGL2, encoding: X.sRGBEncoding }); else if (mir.width !== w || mir.height !== h) mir.setSize(w, h);
    cam.updateMatrixWorld(); P0.setFromMatrixPosition(cam.matrixWorld); L0.set(0, 0, -1).transformDirection(cam.matrixWorld).add(P0);
    mcam.position.set(P0.x, 2 * Y - P0.y, P0.z); mcam.up.set(0, 1, 0).applyQuaternion(cam.quaternion); mcam.up.y *= -1; mcam.lookAt(L0.x, 2 * Y - L0.y, L0.z);
    mcam.near = cam.near; mcam.far = 60; mcam.fov = cam.fov; mcam.aspect = cam.aspect; mcam.updateProjectionMatrix(); mcam.updateMatrixWorld();
    U.mm.value.copy(BIAS).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
    const old = R.getRenderTarget(), au = R.shadowMap.autoUpdate; fl.visible = false; U.on.value = 0; R.shadowMap.autoUpdate = false;
    R.setRenderTarget(mir); R.clear(); R.render(S, mcam); R.setRenderTarget(old); R.shadowMap.autoUpdate = au; fl.visible = true; U.mr.value = mir.texture; U.on.value = 1;
  }

  // ---- reflections in the paint: a small bright copy of the room -----------------------------
  let envT = null;
  function env() {
    if (envT) return envT;
    const s = new X.Scene(), mk = (c, k) => basic({ color: new X.Color(c).multiplyScalar(k), side: X.DoubleSide }), q = (m, w, h, d, x, y, z, ry) => { const o = new X.Mesh(new X.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry || 0; s.add(o); };
    const y0 = -.7; q(mk(0x24262b, 1), W * 2, .1, D * 2, 0, y0, 0); q(mk(0x101216, 1), W * 2, .1, D * 2, 0, y0 + H, 0); q(mk(0x2a2b2f, 1), W * 2, H, .1, 0, y0 + H / 2, -D); q(mk(0x262c38, 1), .1, H, D * 2, -W, y0 + H / 2, 0); q(mk(0x3a3c40, 1), .1, H, D * 2, W, y0 + H / 2, 0); q(mk(0x3a3c40, 1), W * 2, H, .1, 0, y0 + H / 2, D);
    const L = mk(0xf0eeea, 2.6), C = mk(0xffe2d8, 2.2);      // broad and soft, so that paint looks like paint and not like wet glass
    // long soft panels at the sides: blue on the left, violet at the back, a little orange on the right
    q(mk(0xd94a38, 2.3), .1, .9, 10, -W + .3, 1.7, 0); q(mk(0xc02a28, 1.9), 6, .9, .1, -7, 1.9, -D + .3); q(mk(0xff7426, 1.3), .1, .7, 7, W - .3, 1.3, -3); hexes((x, z, w, ry) => q(L, w * .95, .05, .24, x, y0 + H - .5, z, ry)); for (const x of [-9.4, 9.4]) q(C, .3, .06, 13, x, y0 + H - .6, 0); q(mk(0xf2f0ec, 1.3), 7, 1.1, .1, 0, 2.9, -D + .2);
    for (let i = 0; i < 16; i++) q(mk(i % 3 ? 0xffc27a : 0xcfe2ff, .7), .5, .3, .1, -11 + i * 1.45, .2 + (i * 7 % 5) * .45, D - .2);
    const p = new X.PMREMGenerator(R), t = p.fromScene(s, .04, .05, 60).texture; p.dispose(); s.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); return envT = t;
  }
  // real.js dims every material's reflections at dusk and night; indoors the light never changes.
  const shine = (on) => { for (const o of [car, room]) { const f = on ? Math.max(.03, lit) : tm === 2 ? o === car ? .27 : .16 : tm === 1 ? .7 : 1; o.traverse((q) => { if (q.isMesh) for (const m of Array.isArray(q.material) ? q.material : [q.material]) if (m.isMeshStandardMaterial) { if (m.userData.envBase == null) m.userData.envBase = m.envMapIntensity; m.envMapIntensity = m.userData.envBase * f; } }); } };
  // ---- the entrance show --------------------------------------------------------------------
  // First time you pick a car: lights out, headlights, the engine cranks and fires, the car rolls in while the ceiling
  // comes on row by row, then a rev. After that the same car gets a short light sweep. Tap the room to skip.
  const ROOMS = /^(home|garage|market)$/; let lit = 1, show = null; const seen = new Set(), API = { playing: false, fire: false, revs: 0 }, Z0 = -4.4, STOP = 2.7, END = 3.7;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let want = load('apex-show') !== '0';
  const ease = (a, b, t) => { const q = Math.max(0, Math.min(1, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
  const flick = (t) => t < 0 ? 0 : t < .05 ? .9 : t < .11 ? .12 : t < .16 ? .7 : t < .20 ? .3 : 1; // a tube striking
  const snap = (level, f, len) => { try { if (!A || A.state !== 'running' || !snd) return; const t = A.currentTime, o = A.createBufferSource(), n = Math.ceil(A.sampleRate * len), b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6); const q = A.createBiquadFilter(), g = A.createGain(); q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 1.4; g.gain.value = level; o.buffer = b; o.connect(q); q.connect(g); g.connect(snd.out); o.start(t); } catch (e) {} };
  function crank() { // starter motor: a whirr that labours on each compression, then the first bang
    try { if (!A || A.state !== 'running' || !snd) return; const t = A.currentTime, o = A.createOscillator(), g = A.createGain(), q = A.createBiquadFilter(); o.type = 'sawtooth'; q.type = 'lowpass'; q.frequency.value = 900; g.gain.setValueAtTime(0, t); for (let i = 0; i < 6; i++) { const a = t + i * .09; o.frequency.setValueAtTime(165, a); o.frequency.linearRampToValueAtTime(115, a + .085); g.gain.linearRampToValueAtTime(.16, a + .03); g.gain.linearRampToValueAtTime(.05, a + .085); } g.gain.linearRampToValueAtTime(0, t + .58); o.connect(q); q.connect(g); g.connect(snd.out); o.start(t); o.stop(t + .6); } catch (e) {}
  }
  function start(id, tap) {
    if (!want || calm || !built) return; const full = !seen.has(id); seen.add(id); if (tap) try { audio(); } catch (e) {}
    show = { t: 0, full, id, done: {}, way: full && window.FLAIR && (FLAIR.on('entry') || {}).way || '', body: bodyM, by: bodyM ? bodyM.position.y : 0 }; API.playing = full; API.fire = false; API.revs = 0; idle = 0;
    if (full && !view2 && (lscr !== 'garage' || gtab === 'Cars')) { aim = null; spin = .62; }
  }
  let ringOn = 1;
  /** Plays the entrance again, to see it. */
  function enter() { seen.delete(curCar); const w = want; want = true; start(curCar, true); want = w; }
  function stop() { if (show && show.ropes) { room.remove(show.ropes); show.ropes.geometry.dispose(); show.ropes.material.dispose(); } if (show && show.way && show.body === bodyM && bodyM) { bodyM.position.y = show.by; for (const w of wheels) w.rotation.y = 0; } show = null; lit = 1; API.playing = API.fire = false; API.revs = 0; GU.style.opacity = ''; if (beamsM) beamsM.visible = false; if (under) under.position.z = under.userData.glow.position.z = 0; paintLights(() => 1); }
  function paintLights(f) { HEX.forEach((m, i) => m.color.setScalar(f('hex', i))); ringOn = f('ring'); for (const [m, c, g] of dim) m.color.copy(c).multiplyScalar(f(g)); }
  function once(k, at, fn) { if (show.t >= at && !show.done[k]) { show.done[k] = 1; fn(); } }
  function play(dt) {
    if (!show) return; if (!ROOMS.test(lscr) || view2 === 4) return stop();
    show.t += dt; const t = show.t, full = show.full; if (t > (full ? END : 1.1)) return stop();
    const way = show.way, at = (i) => way === 'dark' ? 2.3 + Math.abs(i - 3) * .12 : way === 'drop' ? .5 + i * .1 : full ? 1.15 + i * .2 : .08 + i * .09, hex = (i) => flick(t - at(i)), base = full ? .035 : .30, sum = [0, 1, 2, 3, 4, 5, 6].reduce((a, i) => a + hex(i), 0) / 7; lit = base + (1 - base) * sum;
    const sign = full ? flick((t - 2.35) * .55) : 1, strip = full ? flick(t - 1.75) : lit, ring = full ? ease(STOP - .1, STOP + .25, t) : 1;
    paintLights((g, i) => g === 'hex' ? .02 + .98 * hex(i) : g === 'sign' ? .03 + .97 * sign : g === 'strip' ? .02 + .98 * strip : g === 'ring' ? .03 + .97 * ring : lit);
    for (let i = 0; i < 7; i++) once('h' + i, at(i), () => snap(full ? .5 : .18, 1500 + i * 130, .09));
    if (!full) return;
    GU.style.transition = 'opacity .35s'; GU.style.opacity = t < STOP - .3 ? .3 : 1;
    once('off', .01, () => snap(.7, 240, .25)); once('head', .35, () => snap(.45, 2400, .06)); if (way === 'drop') { once('hook', .7, () => snap(.6, 900, .2)); once('land', 2.06, () => { snap(1, 150, .4); snap(.5, 620, .2); }); } if (way === 'dark') { once('flash', 1.05, () => snap(.4, 2400, .06)); once('flash2', 1.45, () => snap(.4, 2400, .06)); } once('crank', .45, () => { if (show.id !== 'b8z') crank(); }); once('sign', 2.35, () => snap(.3, 3200, .12));
    API.fire = t > .95; API.revs = t < .95 ? 0 : t < 1.6 ? .5 * Math.sin((t - .95) / .65 * PI) : t < STOP + .15 ? .12 * (1 - ease(STOP - .5, STOP, t)) : .85 * Math.pow(Math.sin(Math.min(1, (t - STOP - .15) / .8) * PI), .8);
    // Three other ways in, from the seasons: sideways and caught at the last moment, down from the lift, or there all along with only its lamps to see.
    if (way === 'slide') { const a = ease(1.25, 1.75, t) * (1 - ease(2.1, STOP + .12, t)); car.rotation.y = .62 * a; car.position.x = -.55 * Math.sin(ease(1.2, STOP + .1, t) * PI); if (bodyM) bodyM.rotation.z = -.035 * a; for (const w of wheels) if (w.position.z > 0) w.rotation.y = -.5 * a; }
    if (way === 'drop') { const h = 1.9 * Math.pow(1 - ease(.7, 2.06, t) * .96, 1) * (t < 2.06), b = t - 2.06; car.position.y += h; if (!show.ropes) { const g = new X.BufferGeometry(), v = []; for (const x of [-.72, .72]) for (const z of [-1.1, 1.1]) v.push(x, .78, z, x * .25, 9, z * .25); g.setAttribute('position', new X.Float32BufferAttribute(v, 3)); show.ropes = new X.LineSegments(g, new X.LineBasicMaterial({ color: 0x15171a })); room.add(show.ropes); } show.ropes.position.y = car.position.y + Math.max(0, b) * 9; show.ropes.visible = b < .8; if (b > 0 && bodyM) bodyM.position.y = show.by - .055 * Math.exp(-5 * b) * Math.cos(b * 13); }
    const go = way === 'drop' || way === 'dark' ? 1 : ease(1.2, STOP, t), z = Z0 * (1 - go), dz = z - (show.z == null ? Z0 : show.z); show.z = z; car.position.z = z; under.position.z = under.userData.glow.position.z = z; for (const w of wheels) w.rotation.x += dz / (w.userData.r || .36);
    if (bodyM) { const a = t - STOP; bodyM.rotation.x = a < 0 ? -.008 * Math.sin(go * PI) : .016 * Math.exp(-5 * a) * Math.cos(a * 11); if (API.revs > .3) bodyM.rotation.z = .0035 * Math.sin(t * 60) * API.revs; }
    const q = window.CARLAB && CARLAB.SPEC[show.id], zf = q ? q.zF : 2.2, on = way === 'dark' && (t > 1.05 && t < 1.15 || t > 1.3 && t < 1.45) ? 0 : t < .35 ? 0 : t < .40 ? .8 : t < .45 ? .2 : 1; beamsM.visible = true; beamsM.position.z = z + zf + 3.0; beamsM.material.color.setScalar(on * (1 - .9 * lit) * (1 - ease(STOP, END, t)));
  }
  const swap0 = swapCar; swapCar = function (id) { const was = curCar, o = swap0.apply(this, arguments); if (garage && curCar !== was && ROOMS.test(lscr)) start(curCar, true); return o; };
  R.domElement.addEventListener('pointerdown', () => { if (show && show.full && show.t > .3) stop(); });
  { const lab = () => 'Car entrance: ' + (want ? 'On' : 'Off'), b = btn(lab(), $('m'), () => { want = !want; save('apex-show', want ? '1' : '0'); b.textContent = lab(); if (!want && show) stop(); }); }
  const keep = new Set([room, car, sky]); let back = null;
  /** The season's screen is showing a suit: the driver stands there, not the car. */
  const body = () => lscr === 'season' && !!window.SEASON && SEASON.shot === 'Suit';
  /** The car's own headlamp, which has nothing to do in here, lights the edge of the car from behind, whichever side one looks from. */
  function rim(k) {
    back.rim = { p: beam.position.clone(), t: beam.target.position.clone(), c: beam.color.clone(), a: beam.angle, n: beam.penumbra, d: beam.distance, k: beam.decay };
    const x = car.position.x - cam.position.x, z = car.position.z - cam.position.z, l = Math.hypot(x, z) || 1, a = x / l, b = z / l; beam.position.set(car.position.x + a * 4.6 - b * 2.6, Y + 3.6, car.position.z + b * 4.6 + a * 2.6); beam.target.position.set(car.position.x, Y + .6, car.position.z);
    beam.color.copy(mood.now).lerp(WHITE, .4); beam.intensity = k; beam.angle = .75; beam.penumbra = .9; beam.distance = 16; beam.decay = 1; beam.updateMatrixWorld(); beam.target.updateMatrixWorld();
  }
  S.onBeforeRender = function () {
    if (show && !garage) stop(); // left for a race halfway through
    if (!garage || !built || back) return; const hid = []; for (const o of S.children) if (o.visible && !o.isLight && !keep.has(o) && !o.userData.garage && !(o.children.length === 1 && o.children[0].isLight)) { let lit = false; o.traverse((q) => { if (q.isLight) lit = true; }); if (!lit) { o.visible = false; hid.push(o); } }
    const alt = API.alt || null; if (alt) { alt.visible = true; room.visible = false; if (API.altTick && !alt.userData.plain) { const t = performance.now(); API.altTick(Math.min(.05, (t - (API.altAt || t)) / 1000)); API.altAt = t; } } // the Mythic page brings a stage of its own
    back = { hid, alt, e: S.environment, s: sun.intensity, c: sun.color.getHex(), h: hemi.intensity, b: beam.intensity, sky: sky.visible }; S.environment = env(); shine(true); sky.visible = false; const dim = lit * (1 - .45 * Math.sin(mood.dip * PI));
    if (lscr === 'drivers' && !alt || body()) { back.own = true; sun.color.set(0xfff1e2); } else {                          // the Drivers screen (locker.js) sets lamps of its own
      sun.intensity = 1.6 * dim; sun.color.set(0xfff6f1); hemi.intensity = .72 * lit; if (alt || view2 === 4) beam.intensity = 0; else rim(2.4 * dim); } if (alt && !body()) { sun.intensity = 1.9; hemi.intensity = .75; }
  };
  S.onAfterRender = function () { if (!back) return; if (back.alt) { back.alt.visible = false; room.visible = true; } for (const o of back.hid) o.visible = true; S.environment = back.e; shine(false); sun.intensity = back.s; sun.color.setHex(back.c); hemi.intensity = back.h; beam.intensity = back.b; if (back.rim) { const q = back.rim; beam.position.copy(q.p); beam.target.position.copy(q.t); beam.color.copy(q.c); beam.angle = q.a; beam.penumbra = q.n; beam.distance = q.d; beam.decay = q.k; beam.target.updateMatrixWorld(); } sky.visible = back.sky; back = null; };

  // ---- camera: glides to what you are changing, zooms with the wheel or a pinch ---------------
  const SHOT = { // a: angle, r: distance, y: height, t: point looked at (car frame), fov
    home: { a: .288, r: 7.3, y: 1.0, t: [.55, .70, .2], fov: 38, dx: 0, dy: 0, wide: 1 }, Squad: { a: 0, r: 8.7, y: 1.3, t: [.15, .68, 0], fov: 36, dx: 0, dy: 0, wide: 1 }, Cars: { r: 7.2, y: 1.45, t: [0, .55, 0], fov: 41, dx: .85, dy: -.52 }, Skins: { r: 6.6, y: 1.5, t: [0, .55, 0], fov: 41, dx: .5, dy: -.26 }, Body: { a: 2.55, r: 6.2, y: 1.55, t: [0, .65, -.3], fov: 41, dx: .95, dy: -.36 },
    Wheels: { a: 1.12, r: 4.3, y: .80, t: [.75, .42, 1.1], fov: 40, dx: .72, dy: -.20 }, Weapons: { a: .62, r: 4.7, y: 2.25, t: [0, 1.05, 0], fov: 40, dx: .45, dy: -.40 }, Skills: { r: 6.8, y: 1.45, t: [0, .55, 0], fov: 41, dx: .5, dy: -.26 },
    Season: { a: .62, r: 8.9, y: 1.75, t: [0, .55, 0], fov: 38, dx: 0, dy: -.86 }, SeasonGun: { a: .62, r: 6.9, y: 2.35, t: [0, 1.0, 0], fov: 36, dx: 0, dy: -.66 },
    Offers: { a: .82, r: 8.8, y: 1.9, t: [0, .7, 0], fov: 43, dx: 1.7, dy: .14 }, Mythic: { a: .82, r: 8.6, y: 1.5, t: [0, .82, 0], fov: 43, dx: -1.15, dy: .52 }, Market: { r: 8.8, y: 1.6, t: [0, .55, 0], fov: 41, dx: 1.5, dy: .16 }, Guns: { a: .62, r: 8, y: 2.5, t: [0, 1.0, 0], fov: 40, dx: 1.18, dy: -.02 }, Parts: { a: .45, r: 8.2, y: 2.3, t: [0, .5, .3], fov: 41, dx: 1.5, dy: -.1 } };
  const cur = {}; let shot = '', aim = null, zoom = 1, wasDrag = null, pinch = 0, built = false; const touches = new Map(), RT = new X.Vector3(), UPV = new X.Vector3(), PP = new X.Vector3(), TT = new X.Vector3();
  const setZoom = (z) => { zoom = Math.max(.55, Math.min(1.18, z)); };
  R.domElement.addEventListener('wheel', (e) => { if (garage) { e.preventDefault(); setZoom(zoom * Math.exp(e.deltaY * .0012)); idle = 0; } }, { passive: false });
  R.domElement.addEventListener('pointerdown', (e) => { if (garage) touches.set(e.pointerId, [e.clientX, e.clientY]); });
  addEventListener('pointermove', (e) => { if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, [e.clientX, e.clientY]); if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) setZoom(zoom * pinch / Math.max(1, d)); pinch = d; drag = null; idle = 0; } });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { touches.delete(e.pointerId); pinch = 0; if (n === 'pointercancel') drag = null; });

  let cars = null;
  const gc = garageCam;
  garageCam = function (dt) {
    API.still = idle > 2 && !show && !drag && aim == null;      // nothing moves: half the pictures will do (smooth.js)
    const first = !built; if (first) { build(); paintLights(() => 1); built = true; for (const o of S.children) if (o === car.parent) keep.add(o); }
    if (!cars) { peers = []; const src = (ALL.length ? ALL : bots).filter((b) => b.g); cars = PARK.map(([x, z, r, up], i) => { const b = src[[0, 2, 3][i] % src.length]; if (!b) return null; const c = b.g.clone(true); c.visible = true; c.position.set(x, Y + up, z); c.rotation.set(0, r, 0); room.add(c); return c; }); }
    if (show && !garage) stop(); if (first && ROOMS.test(lscr)) start(curCar); const s0 = spin; gc(dt); play(dt); light(dt);
    if (lscr === 'drivers' || body() || view2 === 4) { shot = ''; mirror(); return; }
    const name = lscr === 'garage' || lscr === 'market' ? window.VAULT ? VAULT.shot : gtab : lscr === 'season' ? SEASON.shot : API.squad && lscr === 'home' ? 'Squad' : 'home', q = SHOT[name] || SHOT.home, k = shot ? 1 - Math.exp(-dt * 5) : 1;
    if (name !== shot) { idle = 0; if (shot && q.a != null) aim = q.a; else if (!shot && q.a != null) spin = q.a; zoom = 1; shot = name; if (view2 && q.a != null) aim = null; }
    if (drag && drag !== wasDrag) aim = null; wasDrag = drag;
    if (aim != null) { let d = (aim - s0) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; spin = s0 + d * k; if (Math.abs(d) < .004) aim = null; }
    if (name === 'Wheels' || name === 'Body') idle = Math.min(idle, 1); // hold still while you choose
    const st = view2 ? SHOT.Cars : q, small = lscr === 'garage' && Math.min(innerWidth, innerHeight) < 430 ? 1.3 : 1, tx = { r: Math.min(8.8, st.r * small) * zoom, y: st.y * (.55 + .45 * zoom), x: st.t[0], h: st.t[1], z: st.t[2], fov: st.wide ? 360 / PI * Math.atan(Math.tan(st.fov * PI / 360) * Math.max(1, 2.14 / cam.aspect) * (st === SHOT.Squad ? Math.max(1, Math.min(1.3, 860 / innerWidth)) : 1)) : st.fov, dx: ROOMS.test(lscr) || lscr === 'season' ? st.dx * zoom * (small > 1 ? .55 : 1) : 0, dy: st.dy * zoom };
    // A weapon is what this page is about: the camera keeps to the roof it stands on, whether the car is low or tall.
    if ((name === 'Guns' || name === 'Weapons') && !view2 && window.ARMS && ARMS.rig) { const top = ARMS.rig.y, pair = !!ARMS.rig.head2; tx.z = ARMS.rig.z * .8; tx.h = top + (pair ? .2 : .3); if (pair && name === 'Guns') tx.dx *= .55; tx.y = (top + 1.05) * (.55 + .45 * zoom); tx.r = (name === 'Guns' ? 3.9 : 3.7 * small) * (pair ? 1.15 : 1) * zoom; tx.dy = (name === 'Guns' ? .02 : -.3) * zoom; }
    if (show && show.full && !view2) { const o = 1 - ease(.9, STOP + .5, show.t); tx.r *= 1 - .10 * o; tx.y *= 1 - .45 * o; tx.z += show.z * .45 || 0; idle = 0; if (show.t < .2) for (const i in tx) cur[i] = tx[i]; }
    for (const i in tx) cur[i] = cur[i] == null ? tx[i] : cur[i] + (tx[i] - cur[i]) * k;
    const a = view2 ? [0, 0, PI / 2, PI][view2] : spin, side = Math.sin(a) < 0 && name === 'Wheels' ? -1 : 1; TT.set(cur.x * side, Y + cur.h, cur.z); PP.set(TT.x + Math.sin(a) * cur.r, Y + cur.y, TT.z + Math.cos(a) * cur.r);
    // Slide the picture so the car sits in the free space beside the panels.
    RT.set(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(cur.dx * Math.min(1.2, cam.aspect / 1.78)); UPV.set(0, cur.dy, 0); PP.add(RT); TT.add(RT); TT.add(UPV); PP.x = Math.max(-W + .4, Math.min(W - .4, PP.x)); PP.z = Math.max(-D + .4, Math.min(D - .4, PP.z));
    cam.position.copy(PP); cam.lookAt(TT); cam.fov = cur.fov; cam.near = .05; cam.updateProjectionMatrix();
    if (lscr === 'market' && name !== 'Mythic' && innerHeight <= 430 && !view2) { cam.projectionMatrix.elements[8] += name === 'Guns' ? .16 : .1; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }          // a low phone: the middle of what the panel leaves free
    sky.position.copy(cam.position); mirror();
  };
  window.GARAGE = Object.assign(API, { body, smoke, hue, rank, rgb, tone: (c) => { mood.tone = c; mood.at = GU.at; }, face: (a) => { aim = a == null ? .82 : a; idle = 0; }, SHOT, env, room, start, stop, enter, seen }); Object.defineProperty(API, 'cars', { get: () => cars }); Object.defineProperty(API, 'show', { get: () => show }); Object.defineProperty(API, 'mood', { get: () => mood.css });
})();
