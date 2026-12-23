// Jumps, loops, tunnels and the train on the road. The road itself stays what it was, a line with a width; this adds
// height on top of it. A ramp lifts the car and throws it off the end, a loop carries it round a ring that starts in
// the left lane and ends in the middle, a tunnel goes over the road, and a freight train can stand across it, so that
// the ramp in front of it is the only way on (career races ask for that with `train: true`).
// The skyway is a split: the left lane climbs onto a deck, crosses over the road and drops off its end; the right lane stays below.
// The rest of the game asks: STUNT.pace(dt) how much of the speed goes forward, STUNT.lift() how high the car is,
// STUNT.pose() to turn it, STUNT.eye() to put the camera behind it in a loop.
(() => {
  if (typeof MAPS === 'undefined' || typeof loadMap !== 'function' || typeof step !== 'function') return;
  const X = THREE, TAU = Math.PI * 2, GR = 12, clamp = (n, a, b) => Math.max(a, Math.min(b, n)), sm = (t) => t * t * (3 - 2 * t);
  const LR = 8, LZ = 30, LO = 6, LW = 3.1;                                  // the loop: radius, how far forward it goes, the lane it starts in, half its width
  // Where on the lap (0 to 1 from the start line). Lanes: + is left. A `train` site is a plain jump until a career race puts the train there.
  const SITES = {
    0: [{ k: 'tunnel', u: .456, u2: .534, look: 'coast' }, { k: 'jump', u: .643, o: 7.4, w: 2.8 }, { k: 'jump', u: .878, o: -7.4, w: 2.8 }],
    1: [{ k: 'loop', u: .334 }, { k: 'jump', u: .635, o: -7.4, w: 2.8 }, { k: 'jump', u: .785, o: 7.4, w: 2.8 }],
    2: [{ k: 'jump', u: .403, o: -7.4, w: 2.8 }, { k: 'tunnel', u: .5425, u2: .614, look: 'alp' }],
    3: [{ k: 'sky', u: .294 }, { k: 'jump', u: .511, o: 7.4, w: 2.8 }, { k: 'tunnel', u: .7546, u2: .832, look: 'neon' }],
    4: [{ k: 'tunnel', u: .176, u2: .1915, look: 'log' }, { k: 'jump', u: .474, o: 7.4, w: 2.8, train: 1 }, { k: 'jump', u: .801, o: -7.4, w: 2.8 }],
    5: [{ k: 'jump', u: .336, o: 7.4, w: 2.8 }, { k: 'train', u: .5218 }],
  };
  const sites = () => window.MAPTH ? MAPTH.sites || SITES[map()] || [] : [];
  const trainOn = () => !!(window.MODES && MODES.on && MODES.on.train), map = () => Math.max(0, MAPS.indexOf(window.MAPTH));
  const off = () => garage || (window.arena && arena.on) || (window.MODES && MODES.on && /^(drag|highway|police)$/.test(MODES.on.id));

  let W = null, key = '';                                                  // what is built: {root, list, cars}
  const me = { roll: 0, spin: null, up: 0, from: null, H: 0, vy: 0, air: false, t: 0, pitch: 0, loop: null, sky: null, rel: 0, u: 0, skip: null, told: new Set(), lap: 0, on: null, dark: 1 };
  const metre = () => len / N, dist = (p, i) => { const d = (((p - i) % N) + N * 1.5) % N - N / 2; return d * metre(); };
  const at = (p) => { const i = wrap(p), f = p - Math.floor(p), j = i + 1; return { x: P[i].x + (P[j].x - P[i].x) * f, y: P[i].y + (P[j].y - P[i].y) * f, z: P[i].z + (P[j].z - P[i].z) * f, dx: D[i].x, dz: D[i].z }; };
  const spot = (p, o, y) => { const a = at(p); return new X.Vector3(a.x + a.dz * o, a.y + (y || 0), a.z - a.dx * o); };

  // ------------------------------------------------------------------ building
  const pic = (w, h, f, rx, ry) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; if (rx) { t.wrapS = t.wrapT = X.RepeatWrapping; t.repeat.set(rx, ry); } return t; };
  const std = (o) => new X.MeshStandardMaterial(Object.assign({ side: X.DoubleSide, roughness: .85 }, o)), glow = (c) => new X.MeshBasicMaterial({ color: c, side: X.DoubleSide, toneMapped: false });
  function board(root, p, o, text, sub, bg, y) {
    const t = pic(512, 160, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 512, 160); g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(7, 7, 498, 146); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 66px sans-serif'; g.fillText(text, 256, 78, 480); g.font = '700 36px sans-serif'; g.fillText(sub, 256, 130, 480); });
    const a = at(p), m = new X.Mesh(new X.PlaneGeometry(7, 2.2), new X.MeshBasicMaterial({ map: t, side: X.DoubleSide, toneMapped: false })); m.position.copy(spot(p, o, y || 5)); m.rotation.y = Math.atan2(a.dx, a.dz) + Math.PI; root.add(m);
    for (const e of [-3, 3]) { const q = new X.Mesh(new X.BoxGeometry(.2, y || 5, .2), W.steel); q.position.copy(spot(p, o + e, (y || 5) / 2)); root.add(q); }
  }
  /** A surface along the road: `rows` rows, each from fn(k) => [[offset, height, forward], ...]. */
  function sheet(p0, rows, fn, mat, uv) {
    const v = [], t = [], ix = []; let n = 0;
    for (let k = 0; k <= rows; k++) { const r = fn(k); n = r.length; r.forEach(([o, y, f], j) => { v.push(...spot(p0 + f / metre(), o, y).toArray()); const q = uv ? uv(k, j, n) : [j / (n - 1), k]; t.push(q[0], q[1]); }); }
    for (let k = 0; k < rows; k++) for (let j = 0; j < n - 1; j++) { const a = k * n + j; ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals(); return new X.Mesh(g, mat);
  }
  const ramp = (s, d) => d < -s.L || d > 0 ? 0 : s.h * Math.pow((d + s.L) / s.L, 1.5);          // d: metres past the lip
  // A jump is twisted: its outer edge is the high one, and that throws the car into a barrel roll.
  const rise = (s, d, o) => ramp(s, d) * (1 + (s.tw || 0) * s.side * clamp((o - s.o) / s.w, -1, 1)), lean = (s, d) => s.side * Math.atan(ramp(s, d) * (s.tw || 0) / s.w);
  const airTime = (y, vy) => (vy + Math.sqrt(vy * vy + 2 * GR * Math.max(0, y))) / GR, spinAt = (r0, side, t, T) => { const u = clamp(t / T, 0, 1); return T > .95 ? r0 + (side * TAU - r0) * sm(u) : r0 * (1 - sm(u)); };
  /** Roll a car about its middle, not about the road under it. + lifts the left side. Returns how much higher that puts it. */
  function rollBy(o, r) { o.rotation.z = r; if (!r) return 0; const a = .6 * Math.sin(r), up = .6 * (1 - Math.cos(r)), y = o.rotation.y; o.position.x += Math.cos(y) * a; o.position.z -= Math.sin(y) * a; o.position.y += up; return up; }
  function addJump(root, s, train) {
    s.i = L0 + s.u * N; s.L = train ? 22 : 15; s.h = train ? 2.9 : 1.7; s.o = train ? 0 : s.o || 0; s.w = train ? HW - .3 : s.w || 3.4; s.slope = 1.5 * s.h / s.L; s.gap = train ? 18 : 0;
    s.tw = train ? 0 : .75; s.side = Math.sign(s.o) || 1; const n = 14, C = train ? 12 : 6, f = (k) => -s.L + s.L * k / n, Y = (k, e) => ramp(s, f(k)) * (1 + s.tw * e * s.side) + .06, across = (fn) => Array.from({ length: C + 1 }, (_, j) => fn(j / C * 2 - 1));
    // A light box: panels of glass in a white frame, brighter ones running up it. The picture only ever moves by whole panels.
    const rows = 7, cols = 5, tex = pic(320, 448, (g) => { g.fillStyle = '#1b1c1f'; g.fillRect(0, 0, 320, 448); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const hot = [.45, 1, .7, .34, .5, .9, .34][r], x0 = c * 64 + 4, y0 = r * 64 + 4, q = g.createLinearGradient(0, y0, 0, y0 + 56), mixc = (t) => `rgb(${70 + 185 * t | 0},${70 + 185 * t | 0},${72 + 183 * t | 0})`; q.addColorStop(0, mixc(hot)); q.addColorStop(1, mixc(hot * .55)); g.fillStyle = q; g.fillRect(x0, y0, 56, 56); } }, train ? 4 : 1, 1); tex.anisotropy = 4;
    root.add(sheet(s.i, n, (k) => across((e) => [s.o + e * s.w, Y(k, e), f(k)]), new X.MeshBasicMaterial({ map: tex, side: X.DoubleSide, toneMapped: false }), (k, j) => [j / C, k / n])); W.glow.push([tex, rows]);
    const side = std({ color: 0xe9e9ea, metalness: .3, roughness: .4, emissive: 0x8a1512, emissiveIntensity: .35 }), rim = std({ color: 0xffffff, metalness: .2, roughness: .35, emissive: 0xffffff, emissiveIntensity: .25 });
    for (const e of [-1, 1]) { root.add(sheet(s.i, n, (k) => [[s.o + e * s.w, 0, f(k)], [s.o + e * s.w, Y(k, e), f(k)]], side)); root.add(sheet(s.i, n, (k) => [[s.o + e * (s.w - .16), Y(k, e) + .03, f(k)], [s.o + e * (s.w + .12), Y(k, e) + .03, f(k)]], rim)); }
    root.add(sheet(s.i, 1, (k) => across((e) => [s.o + e * s.w, k * Y(n, e), 0]), side)); root.add(sheet(s.i, 1, (k) => across((e) => [s.o + e * s.w, Y(n, e) + .04, k * .22 - .2]), rim));
    // Its light on the road around it.
    const pool = pic(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 6, 32, 32, 32); r.addColorStop(0, 'rgba(255,236,214,.32)'); r.addColorStop(1, 'rgba(255,236,214,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }); const pw = Math.min(s.w + 3.4, HW);
    root.add(sheet(s.i, 6, (k) => [[s.o - pw, .045, -s.L - 5 + (s.L + 10) * k / 6], [s.o + pw, .045, -s.L - 5 + (s.L + 10) * k / 6]], new X.MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false, blending: X.AdditiveBlending, side: X.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), (k, j) => [j, k / 6]));
    if (!train) board(root, s.i - 70 / metre(), s.o > 0 ? HW + 4 : -HW - 4, 'JUMP', s.o > 0 ? 'KEEP LEFT' : 'KEEP RIGHT', '#b3151b');
  }
  function addTrain(root, s) {
    addJump(root, s, true); const a = at(s.i + s.gap / metre()), yaw = Math.atan2(a.dx, a.dz), rail = new X.Group(); rail.position.set(a.x, a.y, a.z); rail.rotation.y = yaw; root.add(rail);
    // The line crosses the road at a right angle and runs off into the land on both sides.
    const bed = new X.Mesh(new X.BoxGeometry(260, .5, 4.6), std({ color: 0x5b544b, roughness: 1 })); bed.position.y = -.2; rail.add(bed); for (const z0 of [-.75, .75]) { const r = new X.Mesh(new X.BoxGeometry(260, .14, .1), W.steel); r.position.set(0, .12, z0); rail.add(r); }
    const wag = pic(256, 64, (g) => { g.fillStyle = '#8c2f24'; g.fillRect(0, 0, 256, 64); for (let k = 0; k < 256; k += 8) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(k, 0, 3, 64); } g.fillStyle = '#fff'; g.font = '900 30px sans-serif'; g.textAlign = 'center'; g.fillText('RIFT3 FREIGHT', 128, 43); });
    const bm = std({ map: wag, metalness: .3, roughness: .6 }), under = std({ color: 0x17181b, roughness: .7 }), cars = [];
    for (let k = 0; k < 16; k++) { const c = new X.Group(), b = new X.Mesh(new X.BoxGeometry(14.6, 1.6, 2.9), bm), u = new X.Mesh(new X.BoxGeometry(13, .65, 2), under); b.position.y = 1.55; u.position.y = .5; c.add(b, u); c.userData.k = k; rail.add(c); cars.push(c); }
    for (const e of [-1, 1]) { const q = spot(s.i - 12 / metre(), e * (HW + 1.6), 0), post = new X.Mesh(new X.BoxGeometry(.2, 4, .2), W.steel); post.position.copy(q).y += 2; root.add(post); const l = new X.Mesh(new X.SphereGeometry(.42, 12, 8), glow(0xff2a1a)); l.position.copy(q).y += 4.2; root.add(l); W.blink.push([l, e]); }
    board(root, s.i - 190 / metre(), HW + 4, 'TRAIN AHEAD', 'JUMP IT AT 90 km/h OR MORE', '#a3201a'); board(root, s.i - 95 / metre(), -HW - 4, 'TRAIN ON THE ROAD', 'TAKE THE RAMP FAST', '#a3201a'); W.cars.push({ cars, L: 16 * 15.4 });
  }
  const ring = (u) => { const a = TAU * u; return { f: LZ * u + LR * Math.sin(a), y: LR * (1 - Math.cos(a)), o: LO * (1 - sm(clamp(u, 0, 1))), tilt: Math.atan2(TAU * LR * Math.sin(a), LZ + TAU * LR * Math.cos(a)), pace: LZ / Math.hypot(LZ + TAU * LR * Math.cos(a), TAU * LR * Math.sin(a)) }; };
  function addLoop(root, s) {
    s.i = L0 + s.u * N; const n = 72, road = std({ map: pic(256, 128, (g) => { g.fillStyle = '#33373f'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#e0262b'; g.fillRect(0, 0, 16, 128); g.fillRect(240, 0, 16, 128); g.fillStyle = '#ffffffcc'; g.beginPath(); g.moveTo(88, 30); g.lineTo(128, 78); g.lineTo(168, 30); g.lineTo(168, 56); g.lineTo(128, 104); g.lineTo(88, 56); g.fill(); }, 1, 1), roughness: .6, metalness: .2 });
    root.add(sheet(s.i, n, (k) => { const r = ring(k / n); return [[r.o - LW, r.y + .07, r.f], [r.o + LW, r.y + .07, r.f]]; }, road, (k, j) => [j, k / n * 18]));
    for (const e of [-1, 1]) root.add(sheet(s.i, n, (k) => { const r = ring(k / n), c = Math.cos(r.tilt), q = Math.sin(r.tilt); return [[r.o + e * LW, r.y + .07, r.f], [r.o + e * (LW + .12), r.y + .07 + .7 * c, r.f - .7 * q]]; }, W.steel));
    for (const [u, e] of [[.27, 1], [.73, -1]]) { const r = ring(u), q = new X.Mesh(new X.BoxGeometry(.45, r.y + 5, .45), W.steel), a = spot(s.i + r.f / metre(), r.o + e * (LW + 1), 0); q.position.set(a.x, a.y + (r.y + 5) / 2, a.z); root.add(q); }
    board(root, s.i - 150 / metre(), HW + 4, 'THE LOOP', 'KEEP LEFT, 110 km/h OR MORE', '#b3151b'); board(root, s.i - 60 / metre(), HW + 4, 'LOOP', 'LEFT LANE', '#b3151b');
    const arrow = new X.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: X.DoubleSide }); for (let k = 0; k < 4; k++) root.add(sheet(s.i - (16 + k * 12) / metre(), 1, (j) => j ? [[LO - .1, .05, 4], [LO + .1, .05, 4]] : [[LO - 1.6, .05, 0], [LO + 1.6, .05, 0]], arrow));
  }
  // The skyway: d metres after its start, how high, and where its middle is.
  const SK = { L: 230, up: 75, h: 7, w: 3.9 }, skyY = (d) => SK.h * sm(clamp(d / SK.up, 0, 1)) + (d > SK.L - 14 ? .9 * Math.pow((d - SK.L + 14) / 14, 1.6) : 0), skyO = (d) => 6 - 12 * sm(clamp((d - 85) / 105, 0, 1)), LOWH = 4.2;
  function addSky(root, s) {
    s.i = L0 + s.u * N; const n = 66, f = (k) => SK.L * k / n, road = std({ map: pic(256, 256, (g) => { g.fillStyle = '#2b2d36'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#e0262b'; g.fillRect(0, 0, 12, 256); g.fillStyle = '#f2f2ee'; g.fillRect(244, 0, 12, 256); g.fillStyle = '#ffffffaa'; g.fillRect(125, 30, 6, 110); }, 1, 1), roughness: .5, metalness: .2 }), under = std({ color: 0x23252f });
    root.add(sheet(s.i, n, (k) => { const d = f(k); return [[skyO(d) - SK.w, skyY(d) + .06, d], [skyO(d) + SK.w, skyY(d) + .06, d]]; }, road, (k, j) => [j, f(k) / 9]));
    root.add(sheet(s.i, n, (k) => { const d = f(k), y = skyY(d) + .03, t = Math.min(.8, y); return [[skyO(d) - SK.w - .2, y, d], [skyO(d) - SK.w - .2, y - t, d], [skyO(d) + SK.w + .2, y - t, d], [skyO(d) + SK.w + .2, y, d]]; }, under));
    for (const [e, c] of [[-1, 0xff3a2a], [1, 0xfff1d6]]) { root.add(sheet(s.i, n, (k) => { const d = f(k), y = skyY(d), o = skyO(d) + e * (SK.w + .15); return [[o, y - .1, d], [o, y + .75, d]]; }, W.steel)); root.add(sheet(s.i, n, (k) => { const d = f(k), y = skyY(d) + .78, o = skyO(d) + e * (SK.w + .1); return [[o - .1, y, d], [o + .1, y, d]]; }, glow(c)));
      // While the ramp is still low its side is a wall, so nobody drives in underneath.
      root.add(sheet(s.i, 24, (k) => { const d = 52 * k / 24; return [[skyO(d) + e * SK.w, 0, d], [skyO(d) + e * SK.w, skyY(d), d]]; }, under)); }
    for (let d = 62; d < SK.L - 4; d += 27) { const y = skyY(d) - .8; for (const e of [-1, 1]) { const q = new X.Mesh(new X.BoxGeometry(.6, y, .6), under), p = s.i + d / metre(), o = e * (HW + 1); q.position.copy(spot(p, o, y / 2)); root.add(q); } const b = new X.Mesh(new X.BoxGeometry(2 * HW + 2.6, .6, .7), under), a = at(s.i + d / metre()); b.position.set(a.x, a.y + y - .3, a.z); b.rotation.y = Math.atan2(a.dx, a.dz); root.add(b); }
    const pad = new X.MeshBasicMaterial({ color: 0x4dff88, transparent: true, opacity: .85, side: X.DoubleSide, toneMapped: false }); s.pads = [112, 165]; for (const d of s.pads) for (let k = 0; k < 3; k++) root.add(sheet(s.i, 1, (j) => { const q = d + k * 2.6 + j * 1.6; return j ? [[skyO(q) - .15, skyY(q) + .1, q], [skyO(q) + .15, skyY(q) + .1, q]] : [[skyO(q) - 1.7, skyY(q) + .1, q], [skyO(q) + 1.7, skyY(q) + .1, q]]; }, pad));
    board(root, s.i - 130 / metre(), HW + 4, 'SPLIT', 'LEFT: SKYWAY    RIGHT: STREET', '#b3151b'); board(root, s.i - 45 / metre(), HW + 4, 'SKYWAY', 'BOOST UP HIGH, BIG DROP', '#b3151b', 5.6);
  }
  const LOOK = { coast: [0x9a8d7a, 0xffe2b0, 0xffe2b0, 'CLIFF TUNNEL'], alp: [0x7d838b, 0xffd9a0, 0xffd9a0, 'ALPINE TUNNEL'], neon: [0x23252f, 0xff3a2a, 0xfff1d6, 'NEON TUNNEL'], tomb: [0xffffff, 0xffe2b0, 0xffb347, ''] };
  function addTunnel(root, s) {
    s.i = L0 + s.u * N; s.j = L0 + s.u2 * N; if (s.look === 'log') return void root.add(...REDWOOD.log(s.i, (s.j - s.i) * metre(), sheet)); const L = (s.j - s.i) * metre(), n = Math.ceil(L / 6), [wall, c1, c2, name] = LOOK[s.look], w = HW + 1.6, prof = [[-w, -.3], [-w, 3.4]]; for (let a = 1; a < 10; a++) { const q = Math.PI * a / 10; prof.push([-w * Math.cos(q), 3.4 + 4.6 * Math.sin(q)]); } prof.push([w, 3.4], [w, -.3]);
    const tomb = s.look === 'tomb', tex = tomb ? DESERT.inside() : pic(256, 256, (g) => { g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, 256, 256); for (let k = 0; k < 2600; k++) { const v = 150 + Math.random() * 80 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 2); } g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, 256, 7); g.fillRect(0, 128, 256, 4); }, 1, 1);
    const inner = std(tomb ? { map: tex, emissive: 0xffffff, emissiveMap: DESERT.inside(true), emissiveIntensity: .95 } : { map: tex, color: wall, emissive: wall, emissiveIntensity: .16 }); root.add(sheet(s.i, n, (k) => prof.map(([o, y]) => [o, y, L * k / n]), inner, (k, j, m) => [j / (m - 1) * 4, k]));
    // Two lines of light along the ceiling, one along each wall, and a lit frame at both ends.
    for (const [o, y, h, c] of [[-3, 7.62, .35, c1], [3, 7.62, .35, c2], [-w + .12, 1.5, 0, c1], [w - .12, 1.5, 0, c2]]) { const m = glow(c); root.add(sheet(s.i, n * 2, (k) => { const f = L * k / n / 2 - (k % 2 ? 1.4 : 0); return h ? [[o - h, y, f], [o + h, y, f]] : [[o, y, f], [o, y + (s.look === 'neon' ? .22 : .09), f]]; }, m)); }
    const face = new X.Shape(), hole = new X.Path(); face.moveTo(-w - 2.6, -1); face.lineTo(-w - 2.6, 10); face.lineTo(w + 2.6, 10); face.lineTo(w + 2.6, -1); hole.moveTo(-w, -1); prof.slice(1, -1).forEach(([o, y]) => hole.lineTo(o, y)); hole.lineTo(w, -1); face.holes.push(hole);
    const fg = new X.ExtrudeGeometry(face, { depth: 1.2, bevelEnabled: false }), fm = tomb ? DESERT.stone : std({ color: s.look === 'neon' ? 0x2b2d3a : 0xb5ad9e }); if (tomb) { const u = fg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 7, u.getY(i) / 7); }
    for (const [p, turn] of [[s.i, 0], [s.j, Math.PI]]) { const a = at(p), m = new X.Mesh(fg, fm); m.position.set(a.x, a.y, a.z); m.rotation.y = Math.atan2(a.dx, a.dz) + turn; root.add(m); }
    if (tomb) return;                                                      // a whole pyramid stands on it: desert.js
    const nm = pic(512, 64, (g) => { g.fillStyle = '#11141c'; g.fillRect(0, 0, 512, 64); g.fillStyle = s.look === 'neon' ? '#ffb08a' : '#fff'; g.font = '900 44px sans-serif'; g.textAlign = 'center'; g.fillText(name, 256, 48, 490); }), a = at(s.i), t = new X.Mesh(new X.PlaneGeometry(10, 1.25), new X.MeshBasicMaterial({ map: nm, toneMapped: false })); t.position.copy(spot(s.i - .15 / metre(), 0, 9.1)); t.rotation.y = Math.atan2(a.dx, a.dz) + Math.PI; root.add(t);
    // Out in the open the mountain, or the city, goes over the top.
    const hill = s.look === 'alp' ? window.VALLEY : s.look === 'coast' ? window.COAST : null, ov = hill ? [[-22, 11.6], [-16, 12.4], [-12.5, 12.3], [0, 13], [12.5, 12.3], [16, 12.4], [22, 11.6]] : [[-w - 2.4, -.3], [-w - 2.4, 9.8], [0, 9.9], [w + 2.4, 9.8], [w + 2.4, -.3]];
    root.add(sheet(s.i, n, (k) => ov.map(([o, y], j) => [o, y + (s.look === 'neon' ? 0 : Math.sin(k * 2.3 + j * 1.7) * .5), .6 + (L - 1.2) * k / n]), hill ? hill.skin() : std({ color: 0x2a2c38, flatShading: true }), hill ? () => [0, 0] : null));
  }
  function build() {
    if (W) { S.remove(W.root); const seen = new Set(); W.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); if (!seen.has(o.material)) { seen.add(o.material); for (const t of [o.material.map, o.material.emissiveMap]) if (t) t.dispose(); o.material.dispose(); } }); }
    W = { root: new X.Group(), list: [], cars: [], blink: [], glow: [], steel: std({ color: 0xc8ccd0, metalness: .8, roughness: .4 }) }; const t = trainOn();
    for (const q of sites()) { const s = Object.assign({}, q); if (s.k === 'train' || s.train && t) { if (!t) continue; s.k = 'train'; } W.list.push(s); (s.k === 'jump' ? addJump : s.k === 'train' ? addTrain : s.k === 'loop' ? addLoop : s.k === 'sky' ? addSky : addTunnel)(W.root, s); }
    // Posts and rails standing where a road crosses would show through; everything here is one group, so a map change takes it all.
    S.add(W.root); if (window.envScale) envScale(W.root); if (typeof track !== 'undefined') track = null;
  }
  const want = () => (window.MAPTH && MAPTH.sites ? MAPTH.n : map()) + (trainOn() ? 't' : '') + len.toFixed(1);
  const lm0 = loadMap; window.loadMap = function (i) { const r = lm0.apply(this, arguments); key = want(); build(); return r; };
  const clear = () => { Object.assign(me, { H: 0, vy: 0, air: false, t: 0, pitch: 0, loop: null, sky: null, skip: null, on: null, from: null, spin: null, roll: 0, up: 0, lap: 0 }); me.told.clear(); cam.up.set(0, 1, 0); };
  const reset0 = reset; reset = function () { const r = reset0.apply(this, arguments); clear(); if (key !== want()) { key = want(); build(); } return r; };

  // ------------------------------------------------------------------ driving
  const here = () => idx + ((x - P[idx].x) * D[idx].x + (z - P[idx].z) * D[idx].z) / metre(), side = () => (x - P[idx].x) * D[idx].z - (z - P[idx].z) * D[idx].x;
  const push = (o) => { x += D[idx].z * o; z -= D[idx].x * o; }, say = (a, b, c) => { if (window.MODES) MODES.say(a, b, c || '#fff', 2000); }, sound = (n, w) => { try { if (window.GUN) GUN.own(n, w); else if (snd) snd.thud(w); } catch (e) {} };
  const playing = () => W && run && !done && count <= 0 && !off() && !(window.trackAlt && trackAlt.onShort);
  const WARN = { jump: (s) => ['JUMP AHEAD', s.o > 0 ? 'Keep left' : 'Keep right'], loop: () => ['LOOP AHEAD', 'Left lane, 110 km/h or more'], sky: () => ['THE ROAD SPLITS', 'Left: skyway. Right: street'], train: () => ['TRAIN ON THE ROAD', 'Hit the ramp at 90 km/h or more'] };
  function lose(s, y, keep) { me.loop = null; me.skip = s; me.H = y; me.vy = 0; me.air = true; me.t = 0; v *= keep; say('TOO SLOW', 'Take more speed into the loop', '#ff5a4a'); }
  function drive(dt) {
    const p = here(), o = side(), sp = Math.max(0, v), m = metre();
    // ---- in the loop: the ring steers, you only move across it a little
    if (me.loop) {
      const s = me.loop, u = dist(p, s.i) / LZ; if (u >= 1 || u < -.1) { me.loop = null; me.skip = s; me.H = 0; me.vy = 0; cam.up.set(0, 1, 0); if (u >= 1) { nitro = 1; say('LOOP!', 'Nitro full', '#4dff88'); sound('ping', .6); if (window.MODES) MODES.count('loop'); } return; }
      const r = ring(clamp(u, 0, 1)); me.u = clamp(u, 0, 1); me.rel = clamp(me.rel + ((K.left ? 1 : 0) - (K.right ? 1 : 0)) * 3 * dt, -1.7, 1.7); if (Math.abs(me.rel) > 1.7) me.rel *= .95;
      push(r.o + me.rel * Math.min(1, 1) - o); h = va = Math.atan2(D[idx].x, D[idx].z); v -= 9.8 * Math.sin(r.tilt) * dt * .9; if (v < 9 && u > .12 && u < .8) lose(s, r.y, .6); return;
    }
    // ---- up on the skyway: it carries you across, the edges hold you in
    if (me.sky) {
      const s = me.sky, d = dist(p, s.i); if (d < 0) { me.sky = null; me.H = 0; return; }
      if (d >= SK.L) { me.sky = null; me.air = true; me.t = 0; me.vy = Math.min(6, .1 * sp); me.from = s; say('BIG DROP', '', '#ffffff'); return; }
      const c = skyO(d), y1 = skyY(d), lim = SK.w - 1.05; push(c - (me.so == null ? c : me.so)); me.so = c; const r = side() - c; if (Math.abs(r) > lim) { push(Math.sign(r) * lim - r); v *= 1 - .5 * dt; const rd = Math.atan2(D[idx].x, D[idx].z); h += Math.atan2(Math.sin(rd - h), Math.cos(rd - h)) * Math.min(1, 6 * dt); va = h; }
      me.vy = (y1 - me.H) / Math.max(dt, .001); me.H = y1; for (const q of s.pads) if (d > q && d < q + 8) { if (me.pad !== q) { me.pad = q; nitro = Math.min(1, nitro + .5); sound('ping', .6); } v = Math.min(95, v + 9 * dt); } return;
    }
    let g0 = 0, on = null;
    for (const s of W.list) {
      if (s.k === 'tunnel') continue; const d = dist(p, s.i);
      if (d > -230 && d < -120 && sp > 5 && !me.told.has(s.i + ':' + lapN) && (lapN < 2 || s.k === 'train')) { me.told.add(s.i + ':' + lapN); say(...WARN[s.k](s)); if (s.k === 'train') sound('horn', .8); }
      if (s.k === 'sky') {
        if (me.air || d < 0 || d > 52) { if (d < -20 || d > 60) me.pad = 0; continue; } const c = skyO(d), r = o - c;
        if (d < 9 && Math.abs(r) < SK.w - .2) { me.sky = s; me.so = c; me.H = skyY(d); if (window.MODES) MODES.count('sky'); return; }
        if (Math.abs(r) < SK.w + 1.1 && skyY(d) < LOWH) { push(Math.sign(r || -1) * (SK.w + 1.1) - r); v *= 1 - .6 * dt; if (Math.abs(v) > 8) shake = Math.max(shake, .1); } continue;
      }
      if (s.k === 'loop') {
        if (d < -40) { if (me.skip === s) me.skip = null; continue; } if (d > LZ + 10) continue;
        if (d >= 0 && d < 6 && me.skip !== s && o > 1.4 && !me.air) { if (v < 15) { me.skip = s; say('TOO SLOW', 'Take more speed into the loop', '#ff5a4a'); } else { me.loop = s; me.rel = clamp(o - LO, -1.7, 1.7); me.u = 0; sound('thud', .3); return; } }
        if (d > -4 && !me.air && o > -4.6) push(-Math.min(o + 4.6, 9 * dt)); continue;                           // past it on the right
      }
      if (d >= -s.L - 1 && d <= 0 && Math.abs(o - s.o) <= s.w + .7) { const g = rise(s, d, o); if (g - me.H > .55 && !me.air) { push(Math.sign(o - s.o || 1) * 6 * dt); v *= 1 - 1.5 * dt; } else { g0 = Math.max(g0, g); on = s; } }
      if (s.k === 'train' && Math.abs(d - s.gap) < 3.4 && me.H < 2.05) {                                        // into the side of the train
        sound('slam', 1); shake = 1; wallT = performance.now(); say('INTO THE TRAIN', 'Back up. You need more speed', '#ff5a4a'); const q = at(s.i - (s.L + 75) / m), i = wrap(s.i - (s.L + 75) / m); prog -= Math.round(((p - (s.i - (s.L + 75) / m)) % N + N) % N); idx = i; x = q.x; z = q.z; h = va = Math.atan2(D[i].x, D[i].z); v = 12; first = true; me.H = me.vy = 0; me.air = false; me.on = null; return;
      }
    }
    // ---- up the ramp, off the end, down again
    if (!me.air) {
      if (on) { me.H = g0; me.vy = Math.min(8, on.slope * 1 * sp * Math.sqrt(clamp((dist(p, on.i) + on.L) / on.L, 0, 1))); me.on = on; }
      else if (me.H > .15) { me.air = true; me.t = 0; me.from = me.on; me.on = null; if (me.from && me.from.tw) me.spin = [me.roll, me.from.side, airTime(me.H, me.vy)]; } else { me.H = 0; me.vy = 0; me.on = null; }
    }
    if (me.air) {
      me.t += dt; me.vy -= GR * dt; me.H += me.vy * dt; if (me.H > g0) return; const hard = -me.vy, rolled = me.spin && me.spin[2] > .95; me.spin = null; me.roll = 0; me.air = false; me.H = g0; me.vy = 0; shake = Math.max(shake, Math.min(.7, hard * .07)); sound('thud', Math.min(1, hard / 9)); pv += hard * .02;
      if (me.t > .45) { const tr = me.from && me.from.k === 'train'; nitro = Math.min(1, nitro + (tr ? .6 : .35)); say(tr ? 'OVER THE TRAIN!' : rolled ? 'BARREL ROLL!' : `${me.t.toFixed(1)} s OF AIR`, rolled ? `${me.t.toFixed(1)} s of air. Nitro up` : 'Nitro up', '#4dff88'); if (window.MODES) { MODES.count('jump'); if (tr) MODES.count('train'); } } me.from = null;
    }
  }
  const step0 = step; step = function (dt) { step0.apply(this, arguments); if (playing()) drive(dt); else if (me.loop || me.sky || me.H) { me.loop = me.sky = me.spin = null; me.H = me.roll = 0; me.air = false; } };
  const pace = () => me.loop ? ring(me.u).pace : 1;
  let lifted = 0; const lift = () => { lifted = me.loop ? 0 : me.H; return lifted; }, fw = new X.Vector3(), upv = new X.Vector3();
  function pose1() {                                                       // after the game has put the car on the road
    car.userData.lift = me.air ? me.H : 0;
    if (me.loop) { const r = ring(me.u), a = LR * Math.sin(TAU * me.u); car.position.x += Math.sin(h) * a; car.position.z += Math.cos(h) * a; car.position.y += r.y; car.rotation.x = -r.tilt; me.pitch = 0; return; }
    const t = me.on || me.sky ? -Math.atan(me.vy / Math.max(6, Math.abs(v))) : me.air ? -Math.atan(me.vy / Math.max(12, Math.abs(v))) * .7 : 0; me.pitch += (t - me.pitch) * .3; car.rotation.x += me.pitch;
    me.roll = me.spin ? spinAt(me.spin[0], me.spin[1], me.t, me.spin[2]) : me.on && me.on.tw ? lean(me.on, Math.min(0, dist(here(), me.on.i))) : 0; const up = rollBy(car, me.roll); if (me.air) car.userData.lift += up;
  }
  function eye2(in1) {
    if (!me.loop && !(in1 && me.spin)) { if (cam.up.y !== 1) cam.up.set(0, 1, 0); return; }
    upv.set(0, 1, 0).applyQuaternion(car.quaternion); fw.set(0, 0, 1).applyQuaternion(car.quaternion); cam.up.copy(upv);
    if (in1) { cam.lookAt(look); return; } cam.position.copy(car.position).addScaledVector(fw, -6).addScaledVector(upv, 2.2); look.copy(car.position).addScaledVector(fw, 6).addScaledVector(upv, .9); cam.lookAt(look);
  }

  // ------------------------------------------------------------------ rivals and friends: worked out from where they are
  const who = new WeakMap(), pose0 = pose;
  pose = function (o, p, w) {
    pose0.apply(this, arguments); if (!W || !W.list.length || off()) return; const b = ALL.find((q) => q.g === o); if (!b) return; let q = who.get(o); if (!q) who.set(o, q = {}); o.userData.lift = 0; o.userData.high = 0;
    for (const s of W.list) {
      if (s.k === 'tunnel') continue; const d = dist(p, s.i);
      if (s.k === 'loop') { if (d < -2 || d > LZ + 2) { if (q.loop === s) q.loop = null; if (q.no === s) q.no = null; continue; } if (!q.loop && q.no !== s) { if (d < 9 && w > 1.4 && b.net) q.loop = s; else q.no = s; } if (q.loop !== s) continue; const r = ring(clamp(d / LZ, 0, 1)), a = LR * Math.sin(TAU * clamp(d / LZ, 0, 1)); o.position.x += D[wrap(p)].x * a; o.position.z += D[wrap(p)].z * a; o.position.y += r.y; o.rotation.x = -r.tilt; continue; }
      if (s.k === 'sky') {
        if (d < 0 || d > SK.L + 130) { q.sky = null; continue; } if (d < 10 && q.sky == null) q.sky = Math.abs(w - skyO(d)) < SK.w; if (!q.sky) continue;
        if (d <= SK.L) { const y = skyY(d); if (!b.net) { const c = skyO(d) + clamp(w - skyO(d), -2.4, 2.4) - w; o.position.x += D[wrap(p)].z * c; o.position.z -= D[wrap(p)].x * c; } o.position.y += y; o.userData.high = y; o.rotation.x -= Math.atan((skyY(d + 1) - skyY(d - 1)) / 2); q.v = Math.max(12, b.v); continue; }
        const t = (d - SK.L) / (q.v || 40), vy = Math.min(6, .1 * (q.v || 40)), y = skyY(SK.L) + vy * t - GR / 2 * t * t; if (y <= 0) { q.sky = false; continue; } o.position.y += y; o.userData.lift = o.userData.high = y; continue;
      }
      if (d < -s.L || d > 140) { if (q.jump === s) q.jump = null; continue; }
      if (d <= 0) { if (Math.abs(w - s.o) > s.w + .6) continue; q.jump = s; q.v = Math.max(8, b.v); o.position.y += rise(s, d, w); rollBy(o, q.r = lean(s, d)); o.rotation.x -= Math.atan(s.slope * Math.sqrt((d + s.L) / s.L)); continue; }
      if (q.jump !== s) { if (s.k !== 'train' || d > s.gap + 6) continue; q.jump = s; q.r = 0; q.v = Math.max(28, b.v); } const sp = s.k === 'train' ? Math.max(28, q.v) : q.v, t = d / sp, vy = Math.min(8, s.slope * sp), y0 = rise(s, 0, w), y = y0 + vy * t - GR / 2 * t * t; if (y <= 0) { q.jump = null; continue; } o.position.y += y; o.userData.high = y; o.userData.lift = y + (s.tw ? rollBy(o, spinAt(q.r || 0, s.side, t, airTime(y0, vy))) : 0); o.rotation.x -= Math.atan((vy - GR * t) / sp) * .7;
    }
  };
  // Rivals go round the loop on the right. At the split each of them picks a road, a different one from lap to lap.
  const race1 = race; race = function (dt) { const r = race1.apply(this, arguments); if (W && !off()) for (const s of W.list) if (s.k === 'sky') bots.forEach((b, i) => { if (b.net) return; const p = L0 + b.p, d = dist(p, s.i); if (d < -100 || d > SK.L) return; const up = (i + Math.floor(b.p / N)) % 2 === 0, to = d < 0 ? (up ? 6 : -4.5) : up ? skyO(d) : d < 55 ? Math.min(b.off, -.4) : b.off; b.off += clamp(to - b.off, -11 * dt, 11 * dt); pose(b.g, p, b.off); }); return r; };
  const race0 = race; race = function (dt) { const r = race0.apply(this, arguments); if (W && !off()) for (const s of W.list) if (s.k === 'loop') for (const b of bots) if (!b.net) { const d = dist(L0 + b.p, s.i); if (d > -90 && d < LZ + 8 && b.off > -5.4) { b.off -= Math.min(b.off + 5.4, 9 * dt); pose(b.g, L0 + b.p, b.off); } } return r; };

  // ------------------------------------------------------------------ every frame
  let sunSet = 0, sunWas = 0, hemSet = 0, hemWas = 0;
  function shade(k) {                                                      // it is darker in a tunnel, whatever the hour
    if (sun.intensity !== sunSet) sunWas = sun.intensity; if (hemi.intensity !== hemSet) hemWas = hemi.intensity; me.dark += (k - me.dark) * .12; if (Math.abs(k - me.dark) < .01) me.dark = k; sunSet = sun.intensity = sunWas * me.dark; hemSet = hemi.intensity = hemWas * (.4 + .6 * me.dark);
  }
  (function frame(now) {
    requestAnimationFrame(frame); if (!W) { if (typeof ALL !== 'undefined' && ALL.length && typeof curve !== 'undefined') { key = want(); build(); } return; }
    const no = !!off(); W.root.visible = !no; let k = 1; if (!no) { const p = idx; for (const s of W.list) if (s.k === 'tunnel' && dist(p, s.i) > -2 && dist(p, s.j) < 2) { k = .22; if (run) { nitro = Math.min(1, nitro + .0012); if (me.tun !== s) { me.tun = s; if (window.MODES) MODES.count('tunnel'); } } } if (k === 1) me.tun = null; } shade(k); if (no) return;
    for (const t of W.cars) for (const c of t.cars) { const q = ((run ? time : now / 1000) * 15 + c.userData.k * 15.4) % t.L; c.position.x = q - t.L / 2; }
    for (const [t, r] of W.glow) t.offset.y = -(Math.floor(now / 90) % r) / r;
    me.up += ((me.air && me.from ? 1 : 0) - me.up) * .08;
    for (const [l, e] of W.blink) l.visible = (Math.floor(now / 450) % 2 ? 1 : -1) === e;
    if (track && !track._st) { const t = track.getContext('2d'); track._st = true; const dot = (p, c, r) => { const q = P[wrap(p)]; t.fillStyle = c; t.beginPath(); t.arc(mx(q), mz(q), r, 0, 7); t.fill(); }; for (const s of W.list) if (s.k === 'tunnel') { t.strokeStyle = '#7d8797'; t.lineWidth = 9; t.beginPath(); for (let i = Math.floor(s.i); i <= s.j; i += 3) t.lineTo(mx(P[wrap(i)]), mz(P[wrap(i)])); t.stroke(); } else dot(s.i, s.k === 'sky' ? '#ffffff' : s.k === 'train' ? '#ff3b30' : s.k === 'loop' ? '#ffd23a' : '#52d273', 9); }
  })(0);
  /** Where to put something on the road: the first place from u on with no ramp, loop or deck over the next `long` metres. */
  const LONG = { jump: [25, 12], train: [28, 40], loop: [12, 42], sky: [15, 245] };
  function free(u, long) { for (let n = 0; n < 40; n++, u += .01) { const a = (((u % 1) + 1) % 1) * len; if (!sites().some((s) => { if (!LONG[s.k]) return false; const d = ((s.u * len - a + len * 1.5) % len) - len / 2; return d - LONG[s.k][0] < (long || 3) && d + LONG[s.k][1] > -3; })) break; } return ((u % 1) + 1) % 1; }
  /** Where the steering help should take the car: the middle of the road, or the ramp the driver is already heading for. */
  function aim() {
    if (!playing()) return 0; if (me.sky) return side(); if (me.air) return clamp(side(), -7.6, 7.6); const p = here(), o = side();
    for (const s of W.list) { const d = dist(p, s.i); if (s.k === 'tunnel' || s.k === 'train') continue; if (s.k === 'loop' ? d > 0 && d < 40 : d > 0 && d < 55 && s.k === 'sky') return clamp(o, -6, 6); if (d < -170 || d > 0) continue; const lane = s.k === 'jump' ? s.o : 6; if (Math.sign(o) === Math.sign(lane) && Math.abs(o) > (s.k === 'jump' ? 3.6 : 2.2)) return lane; }
    return 0;
  }
  /** Flames out of the back: when the car leaves a ramp. */
  const flame = () => me.air && !!me.from && me.t < .9;
  window.STUNT = { flame, root: () => W.root, free, aim, pace, lift, pose: pose1, eye: eye2, build, sites: SITES, me, ring, off, get list() { return W ? W.list : []; } };
})();
