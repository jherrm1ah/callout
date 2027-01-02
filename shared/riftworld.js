// The island of Riftfall, as plain numbers: 4 km by 4 km of land with a city, a desert, mountains, a forest, an industrial
// harbour, an airport, a building site, villages, plains, a river with bridges, and roads that go underground. No pictures and
// no three.js in here: the game draws it (riftmap.js), the match runs on it (riftsim.js), and a server can do the same.
// x runs to the east, z to the south, y is up and the sea lies at 0. Everything is worked out from fixed seeds, so every phone
// and every server gets the same island.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.RIFTWORLD = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // Paved places are drawn as floors of their own: x0, x1, z0, z1 and how high.
  let FLOORS = { city: [-416, 448, -416, 448, 14], airport: [512, 1536, -1248, -864, 11], works: [928, 1568, -128, 448, 10] };
  const HALF = 2048, CELL = 8, NV = HALF * 2 / CELL + 1, HC = 32, HN = HALF * 2 / HC;      // the height grid, and the squares things are looked up in
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n)), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  const hash = (a, b) => { let n = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  function vn(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; }
  const fbm = (x, y, n) => { let s = 0, a = .5, t = 0; for (let k = 0; k < n; k++) { s += a * vn(x, y); t += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s / t; };
  const ridge = (x, y, n) => { let s = 0, a = .5, t = 0, w = 1; for (let k = 0; k < n; k++) { let r = 1 - Math.abs(2 * vn(x, y) - 1); r *= r; s += a * r * w; t += a; w = clamp(r * 1.6, 0, 1); x = x * 2.07 + 31.3; y = y * 2.07 + 11.9; a *= .5; } return s / t; };
  /** A row of numbers from 0 to 1 that is the same every time for the same seed. */
  const dice = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  // ------------------------------------------------------------------ the places
  // flat: [half width, half depth, height, how softly it runs out]. tier: how good the crates are.
  let PLACES = [
    { id: 'city', n: 'Old City', x: 16, z: 16, r: 430, tier: 3, flat: [444, 444, 14, 76] },
    { id: 'airport', n: 'Skyline Airport', x: 1024, z: -1056, r: 540, tier: 3, flat: [540, 218, 11, 90] },
    { id: 'works', n: 'Ironworks', x: 1250, z: 170, r: 380, tier: 3, flat: [350, 300, 10, 90] },
    { id: 'site', n: 'Tower Site', x: 548, z: 1250, r: 200, tier: 2, flat: [160, 160, 12, 70] },
    { id: 'desert', n: 'Dry Sea', x: -1150, z: 1130, r: 520, tier: 2 },
    { id: 'peaks', n: 'White Peaks', x: -1150, z: -1080, r: 560, tier: 2 },
    { id: 'radar', n: 'Radar Station', x: -860, z: -860, r: 90, tier: 3 },
    { id: 'forest', n: 'Blackpine Forest', x: 60, z: -1240, r: 480, tier: 1 },
    { id: 'west', n: 'Westhollow', x: -1330, z: 60, r: 190, tier: 1 },
    { id: 'south', n: 'Millbrook', x: 1250, z: 1330, r: 190, tier: 1 },
    { id: 'plains', n: 'The Plains', x: -640, z: 330, r: 360, tier: 1 },
  ];
  /** How many of the best crates each place has. */
  let BEST = { city: 12, works: 8, airport: 7, peaks: 2, plains: 1 };
  const at = (id) => PLACES.find((p) => p.id === id);
  // The river runs from the lake to the sea, everywhere as low as the sea.
  let RIVER = [[-620, -690], [-380, -620], [-150, -555], [100, -545], [400, -515], [620, -450], [715, -230], [735, 20], [770, 260], [850, 620], [815, 1100], [800, 1456], [840, 1700], [900, 2050]], LAKE = [-640, -700, 105]; const WIDE = 25;
  // Roads: w is half the width. The transport truck drives along the ones with a name.
  let ROADS = [
    { id: 'main', w: 8, route: 'the coast road', pts: [[-1850, 70], [-1560, 80], [-1330, 60], [-1050, 30], [-760, 16], [-430, 16], [-200, 16], [16, 16], [230, 16], [460, 16], [630, 16], [735, 16], [840, 16], [960, 24], [1090, 60], [1250, 120], [1500, 150], [1690, 130], [1850, 120]] },
    { id: 'north', w: 8, route: 'the north road', pts: [[16, -1850], [36, -1620], [16, -1400], [-10, -1150], [16, -900], [16, -700], [16, -545], [16, -420], [16, -200], [16, 16], [16, 230], [16, 440], [30, 640], [130, 860], [290, 1060], [365, 1220], [380, 1350], [370, 1456], [330, 1640], [300, 1850]] },
    { id: 'ring', w: 6, pts: [[-1330, 60], [-1390, -160], [-1424, -400], [-1424, -580], [-1424, -740], [-1424, -1080], [-1424, -1420], [-1420, -1520], [-1310, -1640], [-1040, -1690], [-700, -1640], [-380, -1500], [16, -1400], [300, -1390], [450, -1290], [490, -1080], [560, -860], [740, -750], [1100, -745], [1480, -735], [1640, -560], [1660, -270], [1590, -40], [1500, 150], [1540, 420], [1650, 700], [1600, 1000], [1450, 1210], [1250, 1330], [1060, 1450], [940, 1456], [800, 1456], [660, 1456], [370, 1456], [80, 1500], [-250, 1470], [-600, 1330], [-880, 1190], [-1150, 1130], [-1390, 960], [-1480, 660], [-1410, 340], [-1330, 60]] },
    { id: 'gap', w: 7, pts: [[400, -368], [400, -430], [400, -515], [400, -600], [410, -700], [460, -800], [560, -860]] },
    { id: 'radar', w: 5, dirt: 1, pts: [[-368, -176], [-480, -260], [-700, -370], [-860, -470], [-960, -600], [-930, -730], [-860, -850]] },
    { id: 'dunes', w: 6, dirt: 1, pts: [[-1150, 1130], [-960, 900], [-640, 640], [-368, 400]] },
    { id: 'plain', w: 5, dirt: 1, pts: [[-1050, 30], [-880, 240], [-640, 330], [-600, 500], [-640, 640]] },
  ];
  // Where a car does not stand on the ground itself. ax: the way it runs; y0, y1: its height at the two ends.
  // bridge: over the water. tube: a tunnel with rock over it. cut: an open ramp down into one. The heights marked null follow the land.
  let DECKS = [
    { k: 'bridge', id: 'coast bridge', x0: 632, x1: 840, z0: 8, z1: 24, ax: 'x' }, { k: 'bridge', id: 'north bridge', x0: 8, x1: 24, z0: -648, z1: -440, ax: 'z' }, { k: 'bridge', id: 'mill bridge', x0: 696, x1: 904, z0: 1448, z1: 1464, ax: 'x' },
    { k: 'bridge', id: 'broken bridge', x0: 392, x1: 408, z0: -616, z1: -523, ax: 'z', gap: 1 }, { k: 'bridge', id: 'broken bridge', x0: 392, x1: 408, z0: -507, z1: -416, ax: 'z', gap: -1 },
    { k: 'cut', id: 'underpass', x0: -184, x1: -168, z0: -360, z1: -280, ax: 'z', y0: 14, y1: 5 }, { k: 'tube', id: 'underpass', x0: -184, x1: -168, z0: -280, z1: 312, ax: 'z', y0: 5, y1: 5 }, { k: 'cut', id: 'underpass', x0: -184, x1: -168, z0: 312, z1: 392, ax: 'z', y0: 5, y1: 14 },
    { k: 'tube', id: 'mountain tunnel', x0: -1432, x1: -1416, z0: -1424, z1: -736, ax: 'z' },
  ];
  const STREET = (k) => 16 + 96 * k; let CITY = 384;                                                 // the city is a grid of nine streets by nine

  // ------------------------------------------------------------------ the land without roads and river
  function dune(x, z) { const w = Math.sin(x * .0061 + z * .0043) * 1.1 + Math.sin(z * .011 - x * .004) * .5, t = (x * .83 + z * .55) / 190 + w * .8, s = t - Math.floor(t); return (s < .7 ? sm(s / .7) : 1 - sm((s - .7) / .3)) * (.45 + .55 * vn(x * .004 + 3, z * .004)); }
  let RAD = at('radar'); const PEAK = at('peaks'), DES = at('desert'), FOR = at('forest');
  function land(x, z) {
    if (L.land) return L.land(x, z, flats); const e = Math.pow(x * x * x * x + z * z * z * z, .25), coast = 1890 + (fbm(x * .0023 + 5, z * .0023 + 9, 3) - .5) * 210, in1 = sm((coast - e) / 170);
    let h = 11 + (fbm(x * .0026, z * .0026, 4) - .5) * 26;
    const f = sm((620 - Math.hypot(x - FOR.x, z - FOR.z)) / 300); if (f) h += f * fbm(x * .0052 + 7, z * .0052, 3) * 34;
    const d = sm((820 - Math.hypot(x - DES.x, z - DES.z)) / 260); if (d) h = mix(h, 8 + dune(x, z) * 17 + vn(x * .003, z * .003) * 6, d);
    const m = sm((800 - Math.hypot(x - PEAK.x, z - PEAK.z)) / 640); if (m) h += Math.pow(m, 1.2) * (52 + 260 * ridge(x * .0021 + 3, z * .0021 + 1, 5));
    return mix(-15, flats(x, z, h), in1);
  }
  /** Where something stands the land is flat: the places, the warehouses, the radar station on its hill. */
  function flats(x, z, h) {
    for (const p of PLACES) if (p.flat) { const [a, b, y, s] = p.flat, q = Math.hypot(Math.max(0, Math.abs(x - p.x) - a), Math.max(0, Math.abs(z - p.z) - b)); if (q < s) h = mix(y, h, sm(q / s)); }
    for (const [X, Z, r, y] of SHEDS) { const dx = Math.abs(x - X), dz = Math.abs(z - Z); if (dx > 100 || dz > 100) continue; const q = Math.hypot(Math.max(0, dx - (r ? 64 : 28)), Math.max(0, dz - (r ? 28 : 64))); if (q < 34) h = mix(y, h, sm(q / 34)); }
    { const q = Math.hypot(x - RAD.x, z - RAD.z); if (q < 190) h = mix(RADY, h, sm((q - 62) / 128)); }
    return h;
  }
  let RADY = 0; RADY = 96;
  /** The empty warehouses: middle, the way they lie, the height of their floor. Long doors at both ends, a hole in each side, jumps inside. */
  let SHEDS = [[96, 490, 0, 14], [604, -1000, Math.PI / 2, 11], [-1060, 200, 0, 11.7]]; const SHED = { a: 21, b: 46, h: 14, door: 9 };
  function river(x, z) { let b = 1e12; for (let k = 0; k < RIVER.length - 1; k++) { const [ax, az] = RIVER[k], [bx, bz] = RIVER[k + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), q = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2; if (q < b) b = q; } return Math.min(Math.sqrt(b), Math.max(0, Math.hypot(x - LAKE[0], z - LAKE[1]) - LAKE[2])); }
  const sink = (h, d) => d > WIDE + 62 ? h : mix(-6.5, h, sm((d - WIDE + 9) / 62));

  // ------------------------------------------------------------------ roads: a point every 8 m
  function trace(road) {
    const p = road.pts, out = []; const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let k = 0; k < p.length - 1; k++) { const a = p[Math.max(0, k - 1)], b = p[k], c = p[k + 1], d = p[Math.min(p.length - 1, k + 2)], L = Math.hypot(c[0] - b[0], c[1] - b[1]), n = Math.max(1, Math.round(L / 8)), dot = (b[0] === c[0] || b[1] === c[1]); for (let j = 0; j < n; j++) { const t = j / n; out.push(dot ? { x: mix(b[0], c[0], t), z: mix(b[1], c[1], t) } : { x: cr(a[0], b[0], c[0], d[0], t), z: cr(a[1], b[1], c[1], d[1], t) }); } }
    out.push({ x: p[p.length - 1][0], z: p[p.length - 1][1] }); let s = 0; out.forEach((q, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; q.dx = (b.x - a.x) / l; q.dz = (b.z - a.z) / l; if (i) s += Math.hypot(q.x - a.x, q.z - a.z); q.s = s; }); return out;
  }
  const inDeck = (d, x, z, m = 0) => x >= d.x0 - m && x <= d.x1 + m && z >= d.z0 - m && z <= d.z1 + m;
  const deckY = (d, x, z) => { const t = d.ax === 'x' ? (x - d.x0) / (d.x1 - d.x0) : (z - d.z0) / (d.z1 - d.z0); if (d.gap) { const u = d.gap > 0 ? t : 1 - t; return d.y0 + (d.y1 - d.y0) * t + sm((u - .55) / .45) * 3.4; } return d.y0 + (d.y1 - d.y0) * t; };

  const paved = (x, z) => { for (const k in FLOORS) { const f = FLOORS[k]; if (x >= f[0] && x <= f[1] && z >= f[2] && z <= f[3]) return f; } return null; };
  // Another island takes the place of the first with use(id): its own places, roads, land and buildings on the same rules. Each is worked out once and kept.
  const made = {}, first = { id: 'island', PLACES, BEST, RIVER, LAKE, ROADS, DECKS, FLOORS, SHEDS, CITY, RAD, RADY }, maps = { island: first }; let L = first, W = null;
  function add(id, l) { maps[id] = Object.assign({ id }, l); }
  function use(id) { const to = maps[id] || first; if (to === L) return L.id; L = to; ({ PLACES, BEST, RIVER, LAKE, ROADS, DECKS, FLOORS, SHEDS, CITY, RAD, RADY } = L); W = made[L.id] || null; return L.id; }
  /** Works the island out, a slice at a time (it takes a phone about a second). Yields how far it is, 0 to 1. */
  function* make() {
    if (W) return W; const id0 = L.id, g = work();      // another island may be asked for in between: each step works on its own
    for (;;) { const was = L.id; use(id0); let q; try { q = g.next(); } finally { use(was); } if (q.done) return made[id0]; yield q.value; }
  }
  function* work() {
    const id0 = L.id, T = DECKS.map((d) => Object.assign({}, d)), roads = ROADS.map((r) => Object.assign({}, r, { p: trace(r) }));
    // How high every road lies: the land under it, evened out. Tunnels run straight from mouth to mouth, seventeen metres under the hill there.
    for (const d of T) if (d.k === 'tube' && d.y0 == null) { const c = (d.x0 + d.x1) / 2; d.y0 = land(c, d.z0) - 17; d.y1 = land(c, d.z1) - 17; }
    const tube = (q) => T.find((d) => d.k === 'tube' && d.id === 'mountain tunnel' && inDeck(d, q.x, q.z));
    for (const r of roads) {
      let y = r.p.map((q) => { const t = tube(q); return t ? deckY(t, q.x, q.z) : Math.max(5, land(q.x, q.z)); }); const pin = r.p.map((q) => !!tube(q)); r.p.forEach((q, i) => { const f = paved(q.x, q.z) || L.even && L.even(q.x, q.z); if (f && !pin[i]) { y[i] = f[4]; pin[i] = true; } });
      for (let pass = 0; pass < 4; pass++) { const s = [0]; for (const v of y) s.push(s[s.length - 1] + v); y = y.map((v, i) => { if (pin[i]) return v; const a = Math.max(0, i - 7), b = Math.min(y.length - 1, i + 7), k = Math.min(i - a, b - i); return (s[i + k + 1] - s[i - k]) / (2 * k + 1); }); }
      for (let pass = 0; pass < 2; pass++) { const top = .95; for (let i = 1; i < y.length; i++) if (!pin[i]) y[i] = clamp(y[i], y[i - 1] - top, y[i - 1] + top); for (let i = y.length - 2; i >= 0; i--) if (!pin[i]) y[i] = clamp(y[i], y[i + 1] - top, y[i + 1] + top); }
      r.p.forEach((q, i) => { q.y = y[i]; q.in = !!tube(q); q.flat = !!(paved(q.x, q.z) || L.even && L.even(q.x, q.z)); }); yield .05;
    }
    // Where two roads meet they have to agree.
    const near = new Map(), key = (x, z) => (Math.floor((x + HALF) / 64) << 8) | Math.floor((z + HALF) / 64);
    const meet = L.meet || [[-1330, 60], [16, 16], [16, -1400], [1500, 150], [370, 1456], [560, -860], [-1050, 30], [-1150, 1130], [-640, 640]];
    for (const [mx, mz] of meet) { const S = roads.map((r) => { let b = 1e9, bi = 0; r.p.forEach((q, i) => { const d = Math.hypot(q.x - mx, q.z - mz); if (d < b) { b = d; bi = i; } }); return b < 9 ? [r, bi] : null; }).filter(Boolean); if (S.length < 2) continue; const h = S.reduce((s, [r, i]) => s + r.p[i].y, 0) / S.length; for (const [r, i] of S) r.p.forEach((q, j) => { const k = 1 - sm(Math.abs(j - i) / 26); if (k > 0 && !q.in && !q.flat) q.y = mix(q.y, h, k); }); }
    roads.forEach((r, ri) => r.p.forEach((q, i) => { q.r = ri; q.w = r.w; const k = key(q.x, q.z); (near.get(k) || near.set(k, []).get(k)).push(q); q.i = i; }));
    /** The nearest bit of road within about 50 m: {d, y, q}. */
    const NR = { d: 1e9, y: 0, q: null }; const roadAt = (x, z) => { let b = 1e12, q0 = null; const cx = Math.floor((x + HALF) / 64), cz = Math.floor((z + HALF) / 64); for (let a = cx - 1; a <= cx + 1; a++) for (let c = cz - 1; c <= cz + 1; c++) for (const q of near.get((a << 8) | c) || []) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < b) { b = d; q0 = q; } } if (!q0) { NR.d = 1e9; NR.q = null; return NR; }
      const t = (x - q0.x) * q0.dx + (z - q0.z) * q0.dz, P = roads[q0.r].p, n = P[clamp(q0.i + (t > 0 ? 1 : -1), 0, P.length - 1)]; NR.d = Math.abs((x - q0.x) * q0.dz - (z - q0.z) * q0.dx); if (Math.abs(t) > 9) NR.d = Math.sqrt(b); NR.y = mix(q0.y, n.y, clamp(Math.abs(t) / 8, 0, 1)); NR.q = q0; return NR; };
    const Y = new Float32Array(NV * NV), wet = new Float32Array(NV * NV), mt = T.find((d) => d.id === 'mountain tunnel'); let off = 0;
    for (let j = 0, p = 0; j < NV; j++) { const z = j * CELL - HALF; for (let i = 0; i < NV; i++, p++) {
      const x = i * CELL - HALF, rd = river(x, z); let h = land(x, z); wet[p] = rd;
      const n = roadAt(x, z); if (n.q && !(n.q.in && !(z >= mt.z1 || z <= mt.z0))) { const e = n.d - n.q.w - 2.5; if (e < 34) h = mix(n.y - .02, h, sm(e / 34)); }
      const f = paved(x, z); Y[p] = f ? f[4] : sink(h, rd); if (f && Math.abs(sink(h, rd) - f[4]) > off) off = Math.abs(sink(h, rd) - f[4]);
    } if (j % 16 === 0) yield .08 + .6 * j / NV; }
    // Two squares stay open at each mouth of a tunnel, and all along the open ramps: there the drawn land has a hole.
    const hole = new Set(), cellOf = (x, z) => Math.floor((z + HALF) / CELL) * (NV - 1) + Math.floor((x + HALF) / CELL);
    for (const d of T) { if (d.k === 'cut') for (let z = d.z0 + 4; z < d.z1; z += 8) for (let x = d.x0 + 4; x < d.x1; x += 8) hole.add(cellOf(x, z)); if (d === mt) for (const z of [d.z0 + 4, d.z1 - 4]) for (let x = d.x0 + 4; x < d.x1; x += 8) hole.add(cellOf(x, z)); }
    const fx = (x) => clamp((x + HALF) / CELL, 0, NV - 1.001), height = (x, z) => { const a = fx(x), b = fx(z), i = a | 0, j = b | 0, u = a - i, w = b - j, p = j * NV + i; return u + w < 1 ? Y[p] + (Y[p + 1] - Y[p]) * u + (Y[p + NV] - Y[p]) * w : Y[p + NV + 1] + (Y[p + NV] - Y[p + NV + 1]) * (1 - u) + (Y[p + 1] - Y[p + NV + 1]) * (1 - w); };
    for (const d of T) if (d.y0 == null) { const c = [(d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2]; const R = roads.find((r) => r.id === (d.road ? d.road : d.id === 'coast bridge' ? 'main' : d.id === 'north bridge' ? 'north' : d.id === 'mill bridge' ? 'ring' : 'gap')), yAt = (x, z) => { let b = 1e9, y = 0; for (const q of R.p) { const e = Math.hypot(q.x - x, q.z - z); if (e < b) { b = e; y = q.y; } } return y; }; d.y0 = d.ax === 'x' ? yAt(d.x0, c[1]) : yAt(c[0], d.z0); d.y1 = d.ax === 'x' ? yAt(d.x1, c[1]) : yAt(c[0], d.z1); }
    for (const r of roads) for (const q of r.p) for (const d of T) if (d.k === 'bridge' && inDeck(d, q.x, q.z)) { q.y = deckY(d, q.x, q.z); q.on = true; }
    for (const r of roads) for (const q of r.p) if (!q.on && !q.in) q.y = height(q.x, q.z);       // from here on a road lies exactly on the ground
    const Q = { id: L.id, off, HALF, CELL, NV, Y, wet, roads, decks: T, hole, height, roadAt, places: PLACES, river, solids: [], props: {}, buildings: [], crates: [], stations: [], recalls: [], ramps: [], sheds: [], vaults: [], pads: [], halls: [], tankers: [], lifts: [], gates: [], guides: [], routes: [] };
    const hs = {}; for (const id of ['main', 'north', 'ring']) hs[id] = roads.find((r) => r.id === id).p; Q.routes = [hs.main, hs.main.slice().reverse(), hs.north, hs.north.slice().reverse()];
    yield .72; yield* fill(Q); level(Q); yield .92; nav(Q); yield 1; made[id0] = made[id0] || Q; if (L.id === id0) W = made[id0]; return made[id0];           // nobody gets to see it before it is finished, and there is only ever one
  }
  function build() { const g = make(); let r = g.next(); while (!r.done) r = g.next(); return r.value; }

  // ------------------------------------------------------------------ what stands on it
  function* fill(w) {
    const rnd = dice(20261224), vary = (a, b) => a + rnd() * (b - a), pick = (a) => a[rnd() * a.length | 0], cells = w.cells = Array.from({ length: HN * HN }, () => []);
    const cellsOf = (x, z, r, f) => { const a = clamp(Math.floor((x - r + HALF) / HC), 0, HN - 1), b = clamp(Math.floor((x + r + HALF) / HC), 0, HN - 1), c = clamp(Math.floor((z - r + HALF) / HC), 0, HN - 1), d = clamp(Math.floor((z + r + HALF) / HC), 0, HN - 1); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) f(j * HN + i); };
    /** Something a car cannot drive through: a box (half sizes a, b, turned by ry) or, with a = 0, a round thing of radius r. From y up to top. */
    const solid = (k, x, z, a, b, ry, h, r = 0, y0) => { const y = y0 == null ? w.height(x, z) : y0, s = { k, x, z, a, b, c: Math.cos(ry), s: Math.sin(ry), ry, r, y: y0 == null ? y - 3 : y, top: y + h }; s.i = w.solids.push(s) - 1; cellsOf(x, z, Math.hypot(a, b) + r, (q) => cells[q].push(s)); return s; };
    /** Is there room for something of radius r? It keeps off roads and water too. */
    const free = (x, z, r, road = 3) => { if (L.keep && L.keep(x, z, r)) return false; const n = w.roadAt(x, z); if (n.q && n.d < n.q.w + r + road && !(n.q.in)) return false; if (w.height(x, z) < 2.2) return false; let ok = true; cellsOf(x, z, r + 2, (q) => { for (const s of cells[q]) if (ok && dist(s, x, z) < r) ok = false; }); for (const d of w.decks) if (d.k !== 'tube' && d.k !== 'room' && inDeck(d, x, z, r + 4)) return false; return ok; };
    const prop = (t, x, z, ry = 0, s = 1, y, v = 0) => { (w.props[t] || (w.props[t] = [])).push({ x, y: y == null ? w.height(x, z) : y, z, ry, s, v }); };
    const bld = (kind, x, z, a, b, ry, h, v = 0) => { const s = solid(kind, x, z, a, b, ry, h); w.buildings.push({ kind, x, z, a, b, ry, h, v, y: w.height(x, z) }); return s; };
    const crate = (x, z, tier, y) => { w.crates.push({ x, z, y: y == null ? w.height(x, z) : y, tier }); };
    const lot = (x, z, r, tier, n, spread) => { for (let k = 0, t = 0; k < n && t < 60; t++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * spread, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (free(px, pz, r, 0) && !w.crates.some((c) => Math.hypot(c.x - px, c.z - pz) < 14)) { crate(px, pz, tier); k++; } } };
    const station = (x, z, ry = 0) => { w.stations.push({ x, z, ry, y: w.height(x, z), r: 8 }); for (const s of [-1, 1]) for (const e of [-1, 1]) { const px = x + Math.cos(ry) * s * 6.2 + Math.sin(ry) * e * 4.4, pz = z - Math.sin(ry) * s * 6.2 + Math.cos(ry) * e * 4.4; solid('post', px, pz, 0, 0, 0, 5, .28); } };

    if (L.fill) L.fill({ w, rnd, vary, pick, solid, free, prop, bld, crate, lot, station, at, RAD, dist, hash }); else {
    // The city: blocks between the streets, some of them empty, one with an open square and a workshop.
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const x = STREET(i - 4) + 48, z = STREET(j - 4) + 48, mid = 1 - Math.min(1, Math.hypot(x - 16, z - 16) / 460), kind = (i === 4 && j === 3) || (i === 2 && j === 5) || (i === 6 && j === 1) ? 'open' : rnd() < .1 ? 'open' : rnd() < .28 ? 'slab' : rnd() < .22 ? 'court' : 'four';
      const tall = () => 14 + Math.pow(rnd(), 1.5) * 34 + Math.pow(mid, 1.6) * 62 * rnd();
      if (kind === 'open') { for (let k = 0; k < 7; k++) { const px = x + vary(-32, 32), pz = z + vary(-32, 32); if (free(px, pz, 2.5, 0)) { prop('broad', px, pz, rnd() * 6, vary(7, 11)); solid('tree', px, pz, 0, 0, 0, 8, .4); } } lot(x, z, 3, 3, 2, 26); }
      else if (kind === 'slab') { const t = rnd() < .5, h = tall(); bld('tower', x, z, t ? 36 : 17, t ? 17 : 36, 0, h, rnd() * 4 | 0); lot(x, z, 3, 3, 1, 37); }
      else if (kind === 'court') { for (const [a, b, c, d] of [[0, -29, 37, 8], [-29, 6, 8, 25], [29, 6, 8, 25]]) bld('tower', x + a, z + b, c, d, 0, 13 + rnd() * 16, rnd() * 4 | 0); crate(x, z + 4, 3); }
      else { for (const a of [-1, 1]) for (const b of [-1, 1]) { if (rnd() < .13) { prop('rubble', x + a * 20, z + b * 20, rnd() * 6, vary(9, 12)); solid('rubble', x + a * 20, z + b * 20, 0, 0, 0, 3, 8); continue; } bld('tower', x + a * 20, z + b * 20, vary(12, 15.5), vary(12, 15.5), 0, tall(), rnd() * 4 | 0); } if (rnd() < .55) crate(x, z, 3); }
    }
    for (let k = 0; k < 150; k++) { const s = rnd() < .5, q = STREET((rnd() * 9 | 0) - 4), o = vary(-CITY + 20, CITY - 20) + 16, off = pick([-4.6, 4.6, 5.2, -5.2]), x = s ? q + off : o, z = s ? o : q + off, n = w.roadAt(x, z); if ((n.q && n.d < 9) || w.decks.some((d) => inDeck(d, x, z, 9)) || w.solids.some((t) => t.k === 'wreck' && Math.hypot(t.x - x, t.z - z) < 13)) continue; const ry = (s ? 0 : Math.PI / 2) + vary(-.35, .35); prop('wreck', x, z, ry, 1, null, rnd() * 5 | 0); solid('wreck', x, z, 1, 2.1, ry, 1.4); }
    station(x4(4) + 30, x4(3) + 48); function x4(k) { return STREET(k - 4); }
    for (const [x, z] of [[-176, -120], [-176, 60], [-176, 200]]) crate(x, z, 3, 5);
    // Rails on the bridges, walls in the tunnels and along the ramps down.
    // A bridge has its rail in pieces of eight metres that go up and down with it. tip: the end of the first and the last piece leads back onto the road (push).
    for (const d of w.decks) { const X0 = d.ax === 'x', L = X0 ? d.x1 - d.x0 : d.z1 - d.z0, span = d.k === 'bridge', n = d.k === 'tube' ? Math.ceil(L / 32) : span ? Math.round(L / 8) : 1, cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2;
      for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const m = (k + .5) / n * L, x = X0 ? d.x0 + m : cx + s * 8.35, z = X0 ? cz + s * 8.35 : d.z0 + m, f = deckY(d, X0 ? x : cx, X0 ? cz : z), l = L / n / 2, e = (q) => deckY(d, X0 ? x + q : cx, X0 ? cz : z + q), lo = span ? Math.min(e(-l), e(l)) - 1 : d.k === 'cut' ? 4 : f - 2.5, hi = span ? Math.max(e(-l), e(l)) + 1.1 : d.k === 'cut' ? 15.1 : f + 7.5; const o = solid(d.k === 'tube' ? 'wall' : 'rail', x, z, X0 ? l : .35, X0 ? .35 : l, 0, hi - lo, 0, lo); if (k === 0 || k === n - 1) { o.tip = X0 ? 1 : 2; o.in = -s; } }
      if (d.k === 'cut') solid('rail', cx, d.y0 > d.y1 ? d.z1 : d.z0, 8, .3, 0, 1.6, 0, 13.6); }
    yield .76;

    // The airport: a runway, hangars you can drive into, the terminal, the tower and what is left of three planes.
    for (const [x, half] of [[960, 120]]) bld('terminal', x, -905, half, 17, 0, 15); bld('control', 1140, -900, 4.5, 4.5, 0, 36);
    for (let k = 0; k < 4; k++) { const x = 1235 + k * 85, z = -905; w.buildings.push({ kind: 'hangar', x, z, a: 34, b: 27, ry: 0, h: 17, v: k, y: w.height(x, z) }); solid('hangar', x - 34, z, .6, 27, 0, 4.5); solid('hangar', x + 34, z, .6, 27, 0, 4.5); solid('hangar', x, z + 27, 34, .6, 0, 12); w.vaults.push({ x, z, a: 34, b: 27.3, h: 17, y: w.height(x, z) }); crate(x - 12, z + 10, 3); if (k % 2) crate(x + 14, z + 4, 3); }
    for (const [x, z, ry] of [[840, -1010, .35], [1180, -1020, -.5], [1430, -1045, 1.2]]) { w.buildings.push({ kind: 'plane', x, z, a: 3, b: 21, ry, h: 8, v: 0, y: w.height(x, z) }); solid('plane', x, z, 2.1, 19, ry, 6); { const at = (a, b) => [x + a * Math.cos(ry) + b * Math.sin(ry), z - a * Math.sin(ry) + b * Math.cos(ry)]; solid('plane', ...at(-5.4, .4), 3.6, 1.9, ry - .3, 2.2); solid('plane', ...at(-11.6, -2.9), 3.8, 1.1, ry - .48, 2.8); }  // and the wing that is still on it
      crate(x + Math.cos(ry) * 11, z - Math.sin(ry) * 11, 3); }
    for (const [x, z] of [[600, -1190], [900, -1200], [1250, -1190], [1490, -1200], [760, -930], [1180, -960]]) crate(x, z, 3); station(800, -905 + 60, 0);

    // The ironworks: halls, tanks, chimneys and rows of containers on a loose grid.
    for (let j = 0; j < 6; j++) for (let i = 0; i < 7; i++) {
      const x = 945 + i * 100 + vary(-6, 6), z = -85 + j * 100 + vary(-6, 6), n = w.roadAt(x, z), u = rnd(); if (n.q && n.d < 48) { if (n.d > 24) lot(x, z, 3, 3, 1, 14); continue; }
      if (u < .36) { const t = rnd() < .5; bld('hall', x, z, t ? 32 : 18, t ? 18 : 32, 0, vary(11, 16), rnd() * 3 | 0); lot(x, z, 3, 3, 1, 44); }
      else if (u < .56) { for (const [a, b] of [[-15, -14], [15, -14], [-15, 16], [15, 16]]) if (rnd() < .85) { const r = vary(8, 11), h = vary(9, 15); w.buildings.push({ kind: 'tank', x: x + a, z: z + b, a: r, b: r, ry: 0, h, v: rnd() * 2 | 0, y: w.height(x, z) }); solid('tank', x + a, z + b, 0, 0, 0, h, r); } }
      else if (u < .68) { const r = 19; w.buildings.push({ kind: 'cooling', x, z, a: r, b: r, ry: 0, h: 46, v: 0, y: w.height(x, z) }); solid('tank', x, z, 0, 0, 0, 46, r); }
      else { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { if (rnd() < .22) continue; const px = x + b * 14.5, pz = z + a * 8.5, n1 = 1 + (rnd() * 3 | 0); for (let s = 0; s < n1; s++) prop('box', px, pz, 0, 1, w.height(px, pz) + s * 2.6, rnd() * 10 | 0); solid('box', px, pz, 6.1, 1.25, 0, n1 * 2.6); } if (rnd() < .8) lot(x, z, 2.6, 3, 1, 40); }
    }
    for (const [x, z] of [[1010, 330], [1330, -60], [1530, 260]]) { w.buildings.push({ kind: 'chimney', x, z, a: 3, b: 3, ry: 0, h: 62, v: 0, y: w.height(x, z) }); if (free(x, z, 3, 0)) solid('tank', x, z, 0, 0, 0, 62, 3); else w.buildings.pop(); } station(1180, 60);
    yield .8;

    // The building site: concrete frames to drive through, two cranes, heaps of earth.
    for (const [x, z, nx, nz, f] of [[470, 1170, 5, 4, 5], [600, 1190, 4, 5, 3], [510, 1330, 6, 3, 2], [640, 1340, 3, 4, 6]]) { w.buildings.push({ kind: 'frame', x, z, a: nx, b: nz, ry: 0, h: f * 4.2, v: f, y: w.height(x, z) }); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) solid('post', x + (i - (nx - 1) / 2) * 9, z + (j - (nz - 1) / 2) * 9, 0, 0, 0, f * 4.2, .55); crate(x + 4.5 * (nx % 2 ? 1 : 0), z + 4.5 * (nz % 2 ? 1 : 0), 2); }
    for (const [x, z] of [[545, 1240], [690, 1270]]) { w.buildings.push({ kind: 'crane', x, z, a: 1.4, b: 1.4, ry: rnd() * 6, h: 58, v: 0, y: w.height(x, z) }); solid('post', x, z, 0, 0, 0, 58, 1.5); } lot(555, 1270, 3, 2, 5, 130); station(440, 1255);

    // Two villages along their roads.
    for (const id of ['west', 'south']) { const p = at(id); let n = 0; for (let t = 0; t < 700 && n < 26; t++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 165, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, q = w.roadAt(x, z), A = vary(4.4, 6.2), B = vary(3.8, 4.8); if (!q.q || q.d > 60 || !free(x, z, 10, 3)) continue; const ry = Math.atan2(q.q.dx, q.q.dz) + Math.PI / 2 + vary(-.12, .12); bld('house', x, z, A, B, ry, vary(3.4, 5.8), rnd() * 4 | 0); n++; } lot(p.x, p.z, 3, 1, 8, 150); }
    { const x = -1262, z = 128; bld('church', x, z, 6, 11, 0, 9); } station(-1400, 84, 0); station(1310, 1290, .4);

    // The radar station, the desert ruins, the plains.
    { const p = RAD; for (const [a, b] of [[-26, 14], [24, 22]]) bld('house', p.x + a, p.z + b, 7, 4.5, .4, 4, 3); w.buildings.push({ kind: 'dish', x: p.x + 4, z: p.z - 26, a: 7, b: 7, ry: 2.4, h: 18, v: 0, y: w.height(p.x + 4, p.z - 26) }); solid('tank', p.x + 4, p.z - 26, 0, 0, 0, 14, 4); for (const [a, b] of [[-14, -14], [0, 26], [34, -4], [-34, 30]]) crate(p.x + a, p.z + b, 3); station(p.x - 38, p.z - 12); }
    /** A pyramid is solid only where its stone is: steps that follow its slope, so that a shot or a falling driver passes beside it. deep: how far its foot lies under the sand. */
    const tomb = (x, z, a, h, ry, deep) => { const n = Math.round(h / 5), y = w.height(x, z) - deep; for (let k = 0; k < n; k++) { const e = a * (1 - (k + .35) / n); solid('pyramid', x, z, e, e, ry, h * (k + 1) / n, 0, y); } };
    { const x = -1010, z = 1330, y = w.height(x, z); w.buildings.push({ kind: 'pyramid', x, z, a: 52, b: 52, ry: .3, h: 58, v: 0, y: y - 4 }); tomb(x, z, 52, 58, .3, 4); w.buildings.push({ kind: 'pyramid', x: -1260, z: 1390, a: 27, b: 27, ry: .1, h: 30, v: 0, y: w.height(-1260, 1390) - 3 }); tomb(-1260, 1390, 27, 30, .1, 3);
      for (let k = 0; k < 46; k++) { const row = k % 2 ? 1 : -1, t = (k >> 1) * 11 - 120, px = -1240 + t * .8 + row * 9, pz = 1010 - t * .35 + row * 14; if (!free(px, pz, 2, 1)) continue; const h = rnd() < .5 ? vary(8, 11) : vary(2, 6); prop('column', px, pz, rnd() * 6, h, w.height(px, pz)); solid('post', px, pz, 0, 0, 0, h, 1.1); }
      lot(-1240, 1020, 3, 2, 6, 150); lot(x, z, 3, 2, 3, 95); lot(DES.x, DES.z, 3, 2, 7, 420); station(-1080, 1080); }
    lot(at('plains').x, at('plains').z, 3, 1, 8, 330); lot(FOR.x, FOR.z, 3, 1, 12, 430); lot(PEAK.x, PEAK.z, 3, 2, 8, 500); station(62, -1180); lot(1250, 760, 3, 1, 7, 300); lot(300, 760, 3, 1, 5, 230); lot(-420, -1000, 3, 1, 5, 260); lot(-900, -300, 3, 1, 5, 250);
    for (const [x, z] of [[-1424, -1240], [-1424, -1080], [-1424, -920]]) { const d = w.decks.find((q) => q.id === 'mountain tunnel'); crate(x, z, 2, deckY(d, x, z)); }
    }
    // The best crates are few: in each of the good places only the spots furthest from one another keep one, the first of them in the middle.
    // The others go down to good and plain ones in turn. No dice here, so the rest of the map stays as it is.
    { const by = {}; for (const c of w.crates) if (c.tier === 3) { const p = placeAt(c.x, c.z), k = p ? p.id : ''; (by[k] = by[k] || []).push(c); } let odd = 0; for (const k in by) { const L = by[k], p = at(k) || L[0], keep = []; for (let n = Math.min(L.length, BEST[k] || 1); n > 0; n--) { let to = null, far = -1; for (const c of L) { if (keep.includes(c)) continue; const d = keep.length ? Math.min(...keep.map((q) => Math.hypot(q.x - c.x, q.z - c.z))) : 1e5 - Math.hypot(p.x - c.x, p.z - c.z); if (d > far) { far = d; to = c; } } keep.push(to); } for (const c of L) if (!keep.includes(c)) c.tier = odd++ % 2 ? 1 : 2; } }
    yield .84;

    // Kickers beside the roads and out in the open: x, z, the way they point, length, height.
    for (const [x, z, ry, l, h] of L.kick || [[-700, 60, 1.57, 14, 3], [-980, -40, -1.4, 13, 2.6], [-520, 420, .7, 15, 3.4], [930, -1110, 1.57, 18, 4], [1320, -1110, -1.57, 18, 4], [620, 1290, 2.5, 13, 3.2], [-1330, 1160, .5, 16, 4], [-940, 1040, -2.2, 16, 4], [1420, 700, .2, 14, 3], [1250, 880, 2.8, 14, 3], [250, 720, -.6, 14, 3], [1120, 300, 1.57, 13, 3], [230, -1500, 1.2, 14, 3], [-560, -1240, 2, 14, 3]]) {
      const n = w.roadAt(x, z); if (n.q && n.d < n.q.w + 4 || w.halls.some((q) => Math.hypot(q.x - x, q.z - z) < 40)) continue; const y = w.height(x, z), r = { x, z, ry, l, h, y, w: 3.6, c: Math.cos(ry), s: Math.sin(ry), base: w.height(x - Math.sin(ry) * l / 2, z - Math.cos(ry) * l / 2) }; w.ramps.push(r); }
    // Trees, rocks and bushes: what grows depends on where.
    const kinds = L.soil || ((x, z, y) => { const m = Math.hypot(x - PEAK.x, z - PEAK.z), d = Math.hypot(x - DES.x, z - DES.z), f = Math.hypot(x - FOR.x, z - FOR.z); return d < 640 ? 'dry' : m < 640 ? y > 95 ? 'snow' : 'peak' : f < 520 ? 'wood' : 'open'; });
    const land = (x, z, r) => !!w.exits && ((w.quay ? w.exits.concat(w.quay) : w.exits).some((e) => Math.hypot(e.x - x, e.z - z) < r) || !!w.strip && w.strip(x, z));      // where the transport comes down
    const WD = L.wide || 1880; let n = 0; for (let t = 0; t < 16000 && n < (L.trees || 4300); t++) {
      const x = vary(-WD, WD), z = vary(-WD, WD), y = w.height(x, z); if (y < 3.2) continue; const k = kinds(x, z, y), dens = vn(x * .006 + 40, z * .006), u = rnd(); if (k === 'open' && (dens < .56 || u < .25) || k === 'peak' && dens < .42 || k === 'snow' && u < .55 || k === 'dry' && u < .72 || k === 'wood' && dens < .22) continue;
      if (PLACES.some((p) => p.flat && Math.abs(x - p.x) < p.flat[0] + 16 && Math.abs(z - p.z) < p.flat[1] + 16) || Math.hypot(x - RAD.x, z - RAD.z) < 70) continue; if (land(x, z, 40) || !free(x, z, 2.6, k === 'wood' ? 4 : 6) || w.ramps.some((r) => Math.hypot(r.x - x, r.z - z) < 34) || w.crates.some((c) => Math.hypot(c.x - x, c.z - z) < 6)) continue;
      const e = 4, sl = Math.hypot(w.height(x + e, z) - w.height(x - e, z), w.height(x, z + e) - w.height(x, z - e)) / (2 * e); if (sl > .85) continue;
      if (k === 'dry') { prop('cactus', x, z, rnd() * 6, vary(3, 6)); solid('tree', x, z, 0, 0, 0, 4, .35); } else { const s = k === 'open' ? vary(8, 14) : vary(11, 21); prop(k === 'snow' ? 'snowy' : k === 'open' ? (u < .8 ? 'broad' : 'pine') : u < .72 ? 'spruce' : 'pine', x, z, rnd() * 6, s, y - .3); solid('tree', x, z, 0, 0, 0, s, .42); } n++; if (t % 2500 === 0) yield .85 + t / 16000 * .05;
    }
    for (let t = 0, c = 0; t < 4000 && c < (L.rocks || 620); t++) { const x = vary(-WD, WD), z = vary(-WD, WD), y = w.height(x, z); if (y < 1.5) continue; const k = kinds(x, z, y); if (k === 'open' && rnd() < .7 || k === 'wood' && rnd() < .5) continue; const s = Math.pow(rnd(), 2.2) * 4.2 + .9; if (PLACES.some((p) => p.flat && Math.abs(x - p.x) < p.flat[0] + 10 && Math.abs(z - p.z) < p.flat[1] + 10) || land(x, z, 38) || !free(x, z, s + 1, 5) || w.ramps.some((r) => Math.hypot(r.x - x, r.z - z) < 34)) continue; prop('rock', x, z, rnd() * 6, s, y, k === 'dry' ? 1 : k === 'snow' ? 2 : 0); if (s > 1.3) solid('rock', x, z, 0, 0, 0, s * .8, s * .82); c++; }
    for (let t = 0, c = 0; t < 9000 && c < (L.bushes == null ? 2600 : L.bushes); t++) { const x = vary(-WD, WD), z = vary(-WD, WD), y = w.height(x, z); if (y < 2.4) continue; const k = kinds(x, z, y); if (k === 'snow') continue; const q = w.roadAt(x, z); if (land(x, z, 24) || q.q && q.d < q.q.w + 2.2 || w.halls.some((p) => Math.hypot(x - p.x, z - p.z) < p.b + 5) || PLACES.some((p) => p.flat && Math.abs(x - p.x) < p.flat[0] && Math.abs(z - p.z) < p.flat[1])) continue; prop('bush', x, z, rnd() * 6, vary(.8, k === 'dry' ? 1.5 : 2.2), y - .1, k === 'dry' ? 1 : 0); c++; }
    // Lamp posts (dark for years) along the two big roads.
    for (const id of ['main', 'north']) { const P = w.roads.find((r) => r.id === id).p; for (let i = 6; i < P.length - 6; i += 7) { const q = P[i], s = i % 2 ? 1 : -1, x = q.x + q.dz * s * (q.w + 2.2), z = q.z - q.dx * s * (q.w + 2.2); if (w.decks.some((d) => inDeck(d, x, z, 6)) || Math.abs(x - 16) < CITY + 10 && Math.abs(z - 16) < CITY + 10 || rnd() < .25) continue; if (L.id === 'harrow' && w.roads.some((r) => r.id !== id && r.p.some((o) => Math.hypot(o.x - x, o.z - z) < o.w + 4))) continue; prop('lamp', x, z, Math.atan2(q.dx, q.dz) + (s > 0 ? -Math.PI / 2 : Math.PI / 2), 1); solid('post', x, z, 0, 0, 0, 8, .16); } }
    // Recall Stations: machines on four legs, high enough to drive under. Each goes to the flattest clear spot around where it should be.
    for (const [ax, az, ry] of L.recalls || [[-560, 250, .4], [330, 640, 1.1], [1180, 720, -.3], [-400, -920, .8], [-900, -240, 0], [640, -520, .5], [1420, -470, 1.3], [-330, 1080, -.6], [-1250, 560, .2], [430, -1330, .9], [860, 1180, 0]]) {
      let b = null, bd = 1e9; for (let r = 0; r < 300; r += 12) for (let k = 0, m = Math.max(1, Math.round(r / 5)); k < m; k++) {
        const a = k / m * 6.283, x = ax + Math.sin(a) * r, z = az + Math.cos(a) * r, y = w.height(x, z); if (y < 5) continue; let e = 0; for (let q = 0; q < 8; q++) e = Math.max(e, Math.abs(w.height(x + Math.sin(q * .785) * 9, z + Math.cos(q * .785) * 9) - y)); const cost = r + e * 90; if (e > 1.1 || cost > bd || land(x, z, 62)) continue; const n = w.roadAt(x, z); if (n.q && n.d < n.q.w + 12) continue;
        if (w.decks.some((d) => inDeck(d, x, z, 12)) || w.ramps.some((q) => Math.hypot(q.x - x, q.z - z) < 30) || w.crates.some((q) => Math.hypot(q.x - x, q.z - z) < 13) || w.stations.some((q) => Math.hypot(q.x - x, q.z - z) < 70)) continue; let near = 0; cellsOf(x, z, 13, (p) => { for (const s of cells[p]) if (dist(s, x, z) < 12) near++; }); if (near) continue; b = [x, z, y]; bd = cost; }
      if (!b) continue; const [x, z, y] = b; w.recalls.push({ x, z, y, ry, r: 6.5 }); for (const s of [-1, 1]) for (const e of [-1, 1]) solid('post', x + (Math.cos(ry) * s + Math.sin(ry) * e) * 6.1, z + (Math.cos(ry) * e - Math.sin(ry) * s) * 6.1, 0, 0, 0, 5.5, .6);
    }
    // The old city's own posts: street lamps on the kerbs (v: still burning) and traffic lights at the crossings. Last, and without dice, so nothing else moves.
    if (CITY) { const post = (t, x, z, ry, v) => { const n = w.roadAt(x, z); if (n.q && !n.q.in && n.d < n.q.w + 1.6 || w.decks.some((d) => inDeck(d, x, z, 4)) || Math.abs(w.height(x, z) - FLOORS.city[4]) > .3 || w.crates.some((c) => Math.hypot(c.x - x, c.z - z) < 4) || w.stations.some((c) => Math.hypot(c.x - x, c.z - z) < 11)) return; let ok = true; cellsOf(x, z, 3, (q) => { for (const s of cells[q]) if (ok && dist(s, x, z) < 1.2) ok = false; }); if (!ok) return; prop(t, x, z, ry, 1, null, v); solid('post', x, z, 0, 0, 0, 7, .16); };
      for (let k = 0; k < 9; k++) for (let i = 0; i < 16; i++) for (const ax of [0, 1]) { const s = (i + k) % 2 ? 1 : -1, q = STREET(k - 4) + s * 11.8, t = STREET(-4) + 24 + i * 48, on = hash(k * 31 + i, ax * 7 + 3) < .72 ? 1 : 0; if (Math.abs(q - 16) > CITY) continue; ax ? post('street', t, q, s > 0 ? Math.PI : 0, on) : post('street', q, t, s > 0 ? -Math.PI / 2 : Math.PI / 2, on); }
      for (let i = 1; i < 8; i++) for (let j = 1; j < 8; j++) for (const s of [-1, 1]) post('signal', STREET(i - 4) + s * 12.3, STREET(j - 4) + s * 12.3, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0); }
    // The empty warehouses, last and without dice too.
    for (const [X, Z, ry, y] of SHEDS) {
      const { a, b, h, door } = SHED, c = Math.cos(ry), s = Math.sin(ry), at2 = (u, v) => [X + u * c + v * s, Z - u * s + v * c], wall = (u, v, p, q, t = h) => { const [x, z] = at2(u, v); solid('shed', x, z, p, q, ry, t); };
      for (const e of [-1, 1]) { const m = (a + door) / 2; for (const o of [-1, 1]) wall(o * m, e * b, (a - door) / 2, .35); wall(e * a, e * -14, .35, b - 14); wall(e * a, e * 40, .35, 6); }      // each side is open from 28 to 34 along it
      const jump = (u, v, turn, l, t, w1) => { const [x, z] = at2(u, v), r = ry + (turn ? Math.PI : 0), f = turn ? -1 : 1; w.ramps.push({ x, z, ry: r, l, h: t, y, w: w1, c: Math.cos(r), s: Math.sin(r), base: y, steel: true }); const [p, q] = at2(u, v + f * (l / 2 - .2)); solid('lip', p, q, w1 - .2, .15, ry, t * .75); };
      jump(0, -17, false, 13, 2.3, 4.6); jump(0, 17, true, 13, 2.3, 4.6); jump(14, 4, false, 11, 1.8, 3.2); jump(-14, -4, true, 11, 1.8, 3.2);
      w.sheds.push({ x: X, z: Z, y, a, b, c, s, ry, top: y + h }); w.buildings.push({ kind: 'shed', x: X, z: Z, a, b, ry, h, v: w.sheds.length - 1, y });
      for (const k in w.props) w.props[k] = w.props[k].filter((q) => { const dx = q.x - X, dz = q.z - Z; return Math.abs(dx * c - dz * s) > a + 2 || Math.abs(dx * s + dz * c) > b + 14; });
    }
    // Lifts to the roofs: one on the side of each warehouse, one behind each hangar. ry: the way onto the roof.
    { const lift = (x, z, ry, y, top) => { const c = Math.cos(ry), s = Math.sin(ry), { a, b } = LIFT; w.lifts.push({ x, z, ry, c, s, base: y + .14, y: y + .14, top }); for (const e of [-1, 1]) solid('post', x + e * (a + .35) * c + (b - .5) * s, z - e * (a + .35) * s + (b - .5) * c, 0, 0, 0, top - y + 2.2, .28);
        for (const k of ['bush', 'rock']) if (w.props[k]) w.props[k] = w.props[k].filter((q) => Math.hypot(q.x - x, q.z - z) > 9); };
      for (const q of w.sheds) { const u = q.a + LIFT.b - .3, v = -9; lift(q.x + u * q.c + v * q.s, q.z - u * q.s + v * q.c, Math.atan2(-q.c, q.s), q.y, q.top); }
      for (const q of w.vaults) lift(q.x + (q.open ? 17 : 0), q.z + q.b + LIFT.b - .3, Math.PI, q.y, q.y + q.h * (q.open ? .92 : 1)); }      // beside the doors where a hangar is open at both ends
    // What a car can knock over: street lamps, traffic lights and cactuses.
    { const at = new Map(), key = (x, z) => `${Math.round(x * 20)},${Math.round(z * 20)}`; for (const k of ['lamp', 'street', 'signal', 'cactus']) for (const q of w.props[k] || []) at.set(key(q.x, q.z), k); for (const s of w.solids) if ((s.k === 'post' || s.k === 'tree') && !s.a && !s.b && s.r < .4) { const k = at.get(key(s.x, s.z)); if (k) s.loose = k; } }
    // Rift Gates, in pairs (0-1, 2-3, 4-5): each goes to the best spot near where it should be, with a clear run in front of it.
    for (const [ax, az] of L.gates || [[760, -760], [-800, 860], [1020, 640], [-700, -420], [300, -900], [330, 1000]]) {
      let b = null, bd = 1e9; for (let r = 0; r < 330; r += 15) for (let k = 0, m = Math.max(1, Math.round(r / 12)); k < m; k++) {
        const t = k / m * 6.283, x = ax + Math.sin(t) * r, z = az + Math.cos(t) * r, y = w.height(x, z); if (r > bd || y < 4 || !free(x, z, 8, 3) || w.crates.some((c) => Math.hypot(c.x - x, c.z - z) < 14) || w.stations.concat(w.recalls).some((c) => Math.hypot(c.x - x, c.z - z) < 45) || w.gates.some((c) => Math.hypot(c.x - x, c.z - z) < 200) || shed(w, x, z, 40)) continue;
        for (let j = 0; j < 8; j++) { const ry = j * .7854, s = Math.sin(ry), c = Math.cos(ry); let e = 0, ok = true; for (let d = -24; d <= 60 && ok; d += 6) { const px = x + s * d, pz = z + c * d, h = w.height(px, pz); e = Math.max(e, Math.abs(h - y) / (3 + Math.abs(d) * .12)); if (h < 3 || e > 1) ok = false; else cellsOf(px, pz, 6, (q) => { for (const o of cells[q]) if (ok && dist(o, px, pz) < 4.6) ok = false; }); } const cost = r + e * 60 + j * .1; if (ok && cost < bd) { bd = cost; b = [x, z, ry, y]; } }
      }
      if (!b) continue; const [x, z, ry, y] = b, c = Math.cos(ry), s = Math.sin(ry), i = w.gates.length; w.gates.push({ i, x, z, ry, y, c, s, to: i ^ 1 }); for (const e of [-1, 1]) solid('post', x + e * 6.1 * c, z - e * 6.1 * s, 0, 0, 0, 5, .7);
      if (w.props.bush) w.props.bush = w.props.bush.filter((q) => Math.hypot(q.x - x, q.z - z) > 9);
    }
    // Guard rails lead onto every bridge: they stand wide of the road at first and close in on it, so that who comes in too far out is led back and does not go down the bank.
    for (const d of w.decks) { if (d.k !== 'bridge') continue; const X0 = d.ax === 'x', cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2, OUT = [8.35, 8.9, 10.2, 12.4]; for (const e of [-1, 1]) { if (d.gap === e) continue; const at = X0 ? (e < 0 ? d.x0 : d.x1) : e < 0 ? d.z0 : d.z1; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const P = [k, k + 1].map((q) => X0 ? [at + e * q * 8, cz + s * OUT[q]] : [cx + s * OUT[q], at + e * q * 8]), [[ax, az], [bx, bz]] = P, x = (ax + bx) / 2, z = (az + bz) / 2, l = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax); let ok = P.every(([px, pz]) => { const n = w.roadAt(px, pz); return !n.q || n.d > n.q.w + .2; });
      cellsOf(x, z, 6, (q) => { for (const o of cells[q]) if (ok && o.k !== 'rail' && dist(o, x, z) < l / 2 + .6) ok = false; }); if (!ok) break; const ya = w.height(ax, az), yb = w.height(bx, bz), lo = Math.min(ya, yb) - 1, o = solid('rail', x, z, l / 2, .16, ry, Math.max(ya, yb) + .95 - lo, 0, lo), side = X0 ? -s * o.c : -s * o.s; o.tip = 1; o.in = Math.sign(side); w.guides.push({ ax, az, ay: ya, bx, bz, by: yb, last: k === 2, d: d.id }); } } }
    // Old machines nobody came back for: a giant tank, a rocket carrier, a hover bus. Each goes to the best even, empty spot near where it should be. No dice, and nothing else moves.
    w.relics = []; for (const [t, ax, az, ry] of L.relics || [['giant', -900, -420, .6], ['giant', -800, 530, 2.3], ['giant', 1180, 640, -1.9], ['rocket', -930, -800, -.5], ['rocket', 720, -900, 2.7], ['rocket', -1040, 950, 1.1], ['bus', -600, 420, .9], ['bus', 90, -1040, 2.2], ['bus', 960, 1380, -1.2], ['bus', -1330, 760, .3]]) {
      const { a, b, nose, walls } = RELIC[t], c = Math.cos(ry), s = Math.sin(ry), P = (x, z, u, v) => [x + u * c + v * s, z - u * s + v * c], far = (q, x, z, r) => !q || q.every((e) => Math.hypot((e.x == null ? e[0] : e.x) - x, (e.z == null ? e[1] : e.z) - z) > r); let best = null, bd = 1e9;
      for (let r = 0; r < 260 && r < bd; r += 9) for (let k = 0, m = Math.max(1, Math.round(r / 5)); k < m; k++) {
        const g = k / m * 6.283, x = ax + Math.sin(g) * r, z = az + Math.cos(g) * r, y = w.height(x, z); if (y < 4 || PLACES.some((p) => p.id === 'city' && Math.hypot(p.x - x, p.z - z) < 480) || land(x, z, 70) || !far(w.crates, x, z, b + 5) || !far(w.stations, x, z, 36) || !far(w.recalls, x, z, 26) || !far(w.gates, x, z, 48) || !far(w.ramps, x, z, 42) || !far(w.halls, x, z, 34) || !far(w.lifts, x, z, 20) || !far(w.relics, x, z, 90) || w.quay && Math.hypot(w.quay.x - x, w.quay.z - z) < 90) continue;
        const Y = [[-a, -b], [a, -b], [-a, b], [a, b]].map(([u, v]) => w.height(...P(x, z, u, v))), e = Math.max(...Y, y) - Math.min(...Y, y); if (e > 1.5 || r + e * 60 >= bd) continue; let ok = true; for (let v = -b; ok && v <= b + nose; v += 2.5) if (!free(...P(x, z, 0, v), a + 2.6, 3)) ok = false;
        if (ok) { bd = r + e * 60; best = { t, x, z, ry, y: (Y[0] + Y[1] + Y[2] + Y[3]) / 4, lean: Math.atan2((Y[1] + Y[3] - Y[0] - Y[2]) / 2, 2 * a), dip: -Math.atan2((Y[2] + Y[3] - Y[0] - Y[1]) / 2, 2 * b) }; }
      }
      if (!best) continue; w.relics.push(best); for (const [u, v, p, q, y0, y1, turn = 0] of walls) solid('relic', ...P(best.x, best.z, u, v), p, q, ry + turn, y1 - y0, 0, best.y + y0);
      for (const k of ['bush', 'rock']) if (w.props[k]) w.props[k] = w.props[k].filter((q) => Math.abs((q.x - best.x) * c - (q.z - best.z) * s) > a + 1 || Math.abs((q.x - best.x) * s + (q.z - best.z) * c) > b + 1);
    }
    if (L.last) L.last({ w, solid, crate });
  }
  const LIFT = { a: 3.9, b: 4.4 };
  // What an old machine takes up: half its width and length, how far its guns stand out, and its walls: middle (u, v), half sizes, from how high to how high, turned by. Nothing drives, shoots or looks through them.
  const TURN = .2, RELIC = {
    giant: { a: 3.6, b: 4.85, nose: 5, walls: [[0, 0, 3.55, 4.8, -3, 2.5], [0, -.3, 2.05, 3.1, 0, 4.5, TURN], [Math.sin(TURN) * 5, Math.cos(TURN) * 5, 1, 2.9, 2.5, 3.6, TURN]] },
    rocket: { a: 1.85, b: 3.9, nose: 1, walls: [[0, 0, 1.8, 3.85, -3, 2.3], [0, 0, 1.7, 2.3, 1.9, 7.4]] },
    bus: { a: 2.4, b: 7.7, nose: 0, walls: [[0, 0, 2.35, 7.6, -3, 3.8]] },
  };
  /** The warehouse a point is in, or null. */
  function shed(w, x, z, m = 0) { for (const q of w.sheds) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.c - dz * q.s) < q.a + m && Math.abs(dx * q.s + dz * q.c) < q.b + m) return q; } return null; }
  /** A roof stops what jumps up against it from below. */
  function lid(w, c) { if (!c.air) return; for (const d of w.decks) if (d.roof && c.y < d.cap && inDeck(d, c.x, c.z)) { const t = deckY(d, c.x, c.z) + d.roof - 2.2; if (c.y > t) { c.y = t; if (c.vy > 0) c.vy = 0; } return; } const q = shed(w, c.x, c.z); if (q && c.y < q.top - 1 && c.y > q.top - 2.8) { c.y = q.top - 2.8; if (c.vy > 0) c.vy = 0; } }
  /** How far a point is from the skin of a solid (below 0: inside). */
  function dist(s, x, z) { const dx = x - s.x, dz = z - s.z; if (!s.a && !s.b) return Math.hypot(dx, dz) - s.r; const u = Math.abs(dx * s.c - dz * s.s) - s.a, v = Math.abs(dx * s.s + dz * s.c) - s.b; return u > 0 || v > 0 ? Math.hypot(Math.max(u, 0), Math.max(v, 0)) : Math.max(u, v); }

  // ------------------------------------------------------------------ finding a way: squares of 32 m
  /** A Repair Bay on a hill gets a flat piece of ground to stand on, with a slope round it. A road that comes close stays as it is; what stands there goes up or down with the ground. */
  function level(w) {
    const { Y } = w, A = 7.8 + CELL, B = 6.2 + CELL, R = 18; for (const s of w.stations) {
      const c = Math.cos(s.ry), n = Math.sin(s.ry), at = (x, z) => { const dx = x - s.x, dz = z - s.z; return [dx * c - dz * n, dx * n + dz * c]; }; let lo = 1e9, hi = -1e9; for (const u of [-7.7, 0, 7.7]) for (const v of [-6.1, 0, 6.1]) { const y = w.height(s.x + u * c + v * n, s.z - u * n + v * c); lo = Math.min(lo, y); hi = Math.max(hi, y); } if (hi - lo < .06) continue; s.y = (lo + hi) / 2;
      const near = [...w.solids, ...w.crates, ...Object.values(w.props).flat()].filter((q) => q.k !== 'house' && Math.hypot(q.x - s.x, q.z - s.z) < 48), was = near.map((q) => w.height(q.x, q.z)), i0 = Math.round((s.x + HALF) / CELL), j0 = Math.round((s.z + HALF) / CELL);
      for (let j = j0 - 6; j <= j0 + 6; j++) for (let i = i0 - 6; i <= i0 + 6; i++) { if (i < 0 || j < 0 || i >= NV || j >= NV) continue; const x = i * CELL - HALF, z = j * CELL - HALF, [u, v] = at(x, z), e = Math.hypot(Math.max(0, Math.abs(u) - A), Math.max(0, Math.abs(v) - B)), r = w.roadAt(x, z), k = (1 - sm(e / R)) * (r.q ? sm((r.d - r.q.w - 3) / 5) : 1), p = j * NV + i; if (k > 0) Y[p] = mix(Y[p], s.y, k); }
      near.forEach((q, i) => { const d = w.height(q.x, q.z) - was[i]; q.y += d; if (q.top != null) q.top += d; });
    }
  }
  function nav(w) {
    const C = w.cost = new Float32Array(HN * HN), PX = w.wayX = new Float32Array(HN * HN), PZ = w.wayZ = new Float32Array(HN * HN), axis = w.axis = new Uint8Array(HN * HN), seal = w.seal = new Uint8Array(HN * HN);
    for (let j = 0, p = 0; j < HN; j++) for (let i = 0; i < HN; i++, p++) {
      const x = i * HC - HALF + HC / 2, z = j * HC - HALF + HC / 2, y = w.height(x, z); PX[p] = x; PZ[p] = z; let c = 1.7; const n = w.roadAt(x, z); if (n.q && !n.q.in && n.d < 22) { c = 1; if (n.d > 3) { PX[p] = n.q.x; PZ[p] = n.q.z; } } if (Math.abs(x - 16) < CITY && Math.abs(z - 16) < CITY && ((i % 3 === 0) || (j % 3 === 0) || true)) { const a = Math.abs(((x - 16) % 96 + 96) % 96), b = Math.abs(((z - 16) % 96 + 96) % 96); c = a < 1 || b < 1 ? 1 : 5; }
      const s = Math.max(Math.abs(w.height(x + 14, z) - w.height(x - 14, z)), Math.abs(w.height(x, z + 14) - w.height(x, z - 14))) / 28; if (s > .42) c += (s - .42) * 16; if (s > .85) c = 0;
      if (y < 1.6 || w.height(PX[p], PZ[p]) < 1.6) c = 0; if (c) for (const q of w.cells[p]) if (dist(q, PX[p], PZ[p]) < 2.6) { c = c === 1 ? 2.5 : 9; break; } if (shed(w, x, z, 10)) c = 0; C[p] = c;
    }
    // A bridge and a tunnel can only be crossed along their length, from the square before to the square after.
    for (const d of w.decks) { if (d.k === 'room') { for (let z = d.z0 + HC / 2; z < d.z1; z += HC) for (let x = d.x0 + HC / 2; x < d.x1; x += HC) { const p = Math.floor((z + HALF) / HC) * HN + Math.floor((x + HALF) / HC); C[p] = 1.1; PX[p] = x; PZ[p] = z; seal[p] = 1; } continue; } if (d.gap || d.id === 'underpass') { if (d.k === 'cut') { const i = Math.floor(((d.x0 + d.x1) / 2 + HALF) / HC); for (let z = d.z0; z < d.z1; z += 16) C[Math.floor((z + HALF) / HC) * HN + i] = 0; } continue; }
      const cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2; for (let t = (d.ax === 'x' ? d.x0 : d.z0) - 40; t <= (d.ax === 'x' ? d.x1 : d.z1) + 40; t += 8) { const x = d.ax === 'x' ? t : cx, z = d.ax === 'x' ? cz : t, i = Math.floor((x + HALF) / HC), j = Math.floor((z + HALF) / HC), p = j * HN + i, on = inDeck(d, x, z); C[p] = d.k === 'tube' ? 1.1 : 1; if (d.ax === 'x') PZ[p] = cz; else PX[p] = cx; if (on) axis[p] = d.ax === 'x' ? 1 : 2; } }
    // The way into Deep Station is straight down its ramp: nobody finds one along the outside of its walls.
    if (w.deep) for (const d of w.decks) if (d.k === 'cut') { const X0 = d.ax === 'x'; for (let t = (X0 ? d.x0 : d.z0) - 16; t <= (X0 ? d.x1 : d.z1) + 16; t += HC) for (const e of [-1, 1]) { const x = X0 ? t : (d.x0 + d.x1) / 2 + e * HC, z = X0 ? (d.z0 + d.z1) / 2 + e * HC : t, p = Math.floor((z + HALF) / HC) * HN + Math.floor((x + HALF) / HC); if (!seal[p] && !axis[p]) C[p] = 0; } }
  }
  const G = { g: null, from: null, seen: null, run: 0 };
  /** A way from a to b as a list of [x, z], or null. Costs a few milliseconds at most. */
  function path(w, ax, az, bx, bz) {
    const n = HN * HN, C = w.cost, cell = (x, z) => clamp(Math.floor((z + HALF) / HC), 0, HN - 1) * HN + clamp(Math.floor((x + HALF) / HC), 0, HN - 1); if (!G.g) { G.g = new Float32Array(n); G.from = new Int32Array(n); G.seen = new Uint32Array(n); }
    const open = (c) => { if (C[c]) return c; const i = c % HN, j = c / HN | 0; for (let r = 1; r < 5; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const q = (j + b) * HN + i + a; if (i + a >= 0 && i + a < HN && j + b >= 0 && j + b < HN && C[q]) return q; } return -1; }, S = open(cell(ax, az)), E = open(cell(bx, bz)); if (S < 0 || E < 0) return null; if (S === E) return [[bx, bz]];
    const run = ++G.run, heap = [], ex = E % HN, ez = E / HN | 0, est = (c) => 1.25 * Math.hypot(c % HN - ex, (c / HN | 0) - ez), push = (c, f) => { let i = heap.length; heap.push([f, c]); while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } }, pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let i = 0; for (;;) { let a = i * 2 + 1; if (a >= heap.length) break; if (a + 1 < heap.length && heap[a + 1][0] < heap[a][0]) a++; if (heap[a][0] >= heap[i][0]) break; [heap[a], heap[i]] = [heap[i], heap[a]]; i = a; } } return top[1]; };
    G.seen[S] = run; G.g[S] = 0; G.from[S] = -1; push(S, est(S)); let found = false, left = 40000;
    while (heap.length && left--) { const c = pop(); if (c === E) { found = true; break; } const i = c % HN, j = c / HN | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b || i + a < 0 || i + a >= HN || j + b < 0 || j + b >= HN) continue; const q = (j + b) * HN + i + a; if (!C[q]) continue; const A = w.axis[q] || w.axis[c]; if (A && (a && b || A === 1 && b || A === 2 && a) || !A && w.seal[q] !== w.seal[c]) continue; if (a && b && (!C[j * HN + i + a] || !C[(j + b) * HN + i])) continue; const g = Math.fround(G.g[c] + (a && b ? 1.414 : 1) * (C[c] + C[q]) / 2); if (G.seen[q] === run && g >= G.g[q]) continue; G.seen[q] = run; G.g[q] = g; G.from[q] = c; push(q, g + est(q)); } }
    if (!found) return null; const out = [[bx, bz]]; for (let c = G.from[E]; c !== S && c >= 0; c = G.from[c]) out.push([w.wayX[c], w.wayZ[c]]); return out.reverse();
  }

  // ------------------------------------------------------------------ what a car stands on and runs into
  const U = { y: 0, d: null }, onLift = (q, x, z) => { const dx = x - q.x, dz = z - q.z; return Math.abs(dx * q.c - dz * q.s) < LIFT.a && Math.abs(dx * q.s + dz * q.c) < LIFT.b; };
  /** The ground under a car that is at height y just now: {y, d}. d is the bridge or tunnel it is on, if any. */
  function floor(w, x, z, y) {
    let h = w.height(x, z), d0 = null; for (const d of w.decks) { if (x < d.x0 || x > d.x1 || z < d.z0 || z > d.z1) continue; const f = deckY(d, x, z); if (d.k === 'bridge') { if (y > f - 2.6 && f > h - .6) { h = Math.max(h, f); d0 = d; } } else if (d.k === 'cut' || y < (d.cap || f + 7)) { h = f; d0 = d; } }
    if (!d0) for (const r of w.ramps) { const dx = x - r.x, dz = z - r.z; if (dx * dx + dz * dz > 200) continue; const u = dx * r.s + dz * r.c, o = dx * r.c - dz * r.s; if (Math.abs(o) < r.w && Math.abs(u) < r.l / 2) { const t = u / r.l + .5, f = r.base + t * t * r.h; if (f > h && y > f - 1.3) { h = f; d0 = r; } } }
    { const q = shed(w, x, z); if (q && y > q.top - 1) h = q.top; }                              // the roof of a warehouse holds a car
    for (const q of w.vaults) { const u = (x - q.x) / q.a; if (u > -.99 && u < .99 && Math.abs(z - q.z) < q.b) { const f = q.y + q.h * Math.sqrt(1 - u * u); if (y > f - 1 && f > h) h = f; } }      // so does the round one of a hangar
    for (const q of w.lifts) if (y > q.y - 1.3 && q.y > h && onLift(q, x, z)) h = q.y;
    for (const q of w.pads) { const dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz > q.far) continue; const v = dx * q.s + dz * q.c; if (Math.abs(dx * q.c - dz * q.s) > q.a || Math.abs(v) > q.b) continue; const f = q.y0 + (q.y1 - q.y0) * (v / q.b + 1) / 2; if (y > f - 1.3 && f > h) h = f; }      // the floor of a wagon, and the ramp up to it
    U.y = h; U.d = d0; return U;
  }
  // Head on against the end of a rail nobody stands still: from there it goes to the side, onto the road.
  /** Pushes a round thing of radius r at height y out of whatever it is in. Calls hit(nx, nz, depth, solid) for each. Returns [x, z]. */
  const O = [0, 0], TIP = .3, TIPS = Math.sqrt(1 - TIP * TIP);
  function push(w, x, z, y, r, hit) {
    const c = w.cells[clamp(Math.floor((z + HALF) / HC), 0, HN - 1) * HN + clamp(Math.floor((x + HALF) / HC), 0, HN - 1)], i0 = Math.floor((x + HALF) / HC), j0 = Math.floor((z + HALF) / HC);
    const one = (s) => { if (s.wide && r < .7 || y > s.top - .3 || y + 1.4 < s.y || s.loose && w.fallen && w.fallen.has(s.i)) return; const dx = x - s.x, dz = z - s.z; let nx, nz, e; if (!s.a && !s.b) { const q = Math.hypot(dx, dz) || .001; e = q - s.r - r; if (e >= 0) return; nx = dx / q; nz = dz / q; } else { const u = dx * s.c - dz * s.s, v = dx * s.s + dz * s.c, cu = clamp(u, -s.a, s.a), cv = clamp(v, -s.b, s.b); let mu = u - cu, mv = v - cv, q = Math.hypot(mu, mv); if (q > 1e-6) { e = q - r; if (e >= 0) return; mu /= q; mv /= q; if (s.tip) { const A = s.tip === 1 ? mu : mv, B = s.tip === 1 ? mv : mu; if (Math.abs(A) > TIP && (B * s.in >= 0 || Math.abs(B) < .5)) { if (s.tip === 1) { mu = TIP * Math.sign(A); mv = TIPS * s.in; } else { mv = TIP * Math.sign(A); mu = TIPS * s.in; } } } } else { const pu = s.a - Math.abs(u), pv = s.b - Math.abs(v); if (pu < pv) { mu = Math.sign(u) || 1; mv = 0; e = -pu - r; } else { mu = 0; mv = Math.sign(v) || 1; e = -pv - r; } } nx = mu * s.c + mv * s.s; nz = -mu * s.s + mv * s.c; } if (hit && hit(nx, nz, -e, s) === true) return; x -= nx * e; z -= nz * e; };
    if (c) for (const s of c) one(s); const ux = (x + HALF) / HC - i0, uz = (z + HALF) / HC - j0; if (ux < .1 || ux > .9 || uz < .1 || uz > .9) { const a = ux < .1 ? -1 : ux > .9 ? 1 : 0, b = uz < .1 ? -1 : uz > .9 ? 1 : 0; for (const [p, q] of [[a, 0], [0, b], [a, b]]) if (p || q) { const e = w.cells[(j0 + q) * HN + i0 + p]; if (e) for (const s of e) if (!c.includes(s)) one(s); } } O[0] = x; O[1] = z; return O;
  }
  /** The rail of a bridge is up on the bridge: whoever is under it sees and shoots through below. */
  const over = (s, y) => s.k === 'rail' && y < s.y - .2;
  /** Is something in the way between two points? Buildings and hills; a tree or a wreck does not count. */
  function blocked(w, ax, ay, az, bx, by, bz) {
    for (const d of w.decks) if (d.cap && inDeck(d, ax, az) && inDeck(d, bx, bz) && ay < d.cap !== by < d.cap) return true;      // the ground lies between them
    const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dz) || 1, n = Math.ceil(l / 14); for (let k = 1; k < n; k++) { const t = k / n; if (w.height(ax + dx * t, az + dz * t) > ay + dy * t + .4 && !w.decks.some((d) => d.k !== 'bridge' && inDeck(d, ax + dx * t, az + dz * t) && !(d.cap && ay + dy * t > deckY(d, ax + dx * t, az + dz * t) + d.roof))) return true; }
    let last = -1; for (let k = 0, m = Math.ceil(l / 12); k <= m; k++) { const t = k / m, c = clamp(Math.floor((az + dz * t + HALF) / HC), 0, HN - 1) * HN + clamp(Math.floor((ax + dx * t + HALF) / HC), 0, HN - 1); if (c === last) continue; last = c; for (const s of w.cells[c]) { if (s.wide || s.top - s.y < 4.4 || s.k === 'tree' || s.k === 'post') continue; const u = cut(s, ax, az, dx, dz); if (u !== null && ay + dy * u < s.top && !over(s, ay + dy * u)) return true; } } return false;
  }
  /** The first wall a shot from a to b meets: {t, nx, nz, s}, t along the way from 0 to 1, or null. The same walls stop it as in blocked(). */
  function strike(w, ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, m = Math.ceil((Math.hypot(dx, dz) || 1) / 12); let best = null, bt = 2, last = -1;
    for (let k = 0; k <= m; k++) { const f = k / m, c = clamp(Math.floor((az + dz * f + HALF) / HC), 0, HN - 1) * HN + clamp(Math.floor((ax + dx * f + HALF) / HC), 0, HN - 1); if (c === last) continue; last = c; for (const s of w.cells[c]) { if (s.wide || s.top - s.y < 4.4 || s.k === 'tree' || s.k === 'post') continue; const u = cut(s, ax, az, dx, dz); if (u !== null && u < bt && ay + dy * u < s.top && !over(s, ay + dy * u)) { bt = u; best = s; } } }
    if (!best) return null; const s = best, x = ax + dx * bt - s.x, z = az + dz * bt - s.z; let nx, nz;
    if (!s.a && !s.b) { const l = Math.hypot(x, z) || 1; nx = x / l; nz = z / l; } else { const u = x * s.c - z * s.s, v = x * s.s + z * s.c, side = s.a - Math.abs(u) < s.b - Math.abs(v), mu = side ? Math.sign(u) || 1 : 0, mv = side ? 0 : Math.sign(v) || 1; nx = mu * s.c + mv * s.s; nz = -mu * s.s + mv * s.c; }
    return { t: bt, nx, nz, s };
  }
  /** Where a straight line first meets a solid, 0 to 1, or null. */
  function cut(s, ax, az, dx, dz) {
    const px = ax - s.x, pz = az - s.z; if (!s.a && !s.b) { const a = dx * dx + dz * dz, b = px * dx + pz * dz, c = px * px + pz * pz - s.r * s.r, q = b * b - a * c; if (q < 0 || a === 0) return null; const t = (-b - Math.sqrt(q)) / a; return t >= 0 && t <= 1 ? t : c < 0 ? 0 : null; }
    const u = px * s.c - pz * s.s, v = px * s.s + pz * s.c, du = dx * s.c - dz * s.s, dv = dx * s.s + dz * s.c; let t0 = 0, t1 = 1; for (const [p, d, e] of [[u, du, s.a], [v, dv, s.b]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(p) > e) return null; continue; } let a = (-e - p) / d, b = (e - p) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return null; } return t0;
  }
  /** What a car runs into within len metres, straight on: {t, s, side}. side is where the thing's middle lies: 1 left, -1 right. */
  const AH = { t: 0, s: null, side: 0 }, FAT = { a: 0, b: 0, r: 0, x: 0, z: 0, c: 1, s: 0 };
  function ahead(w, x, z, y, dx, dz, len, r) {
    AH.s = null; AH.t = 1; let last = -1; for (let k = 0; k <= 3; k++) { const c = clamp(Math.floor((z + dz * len * k / 3 + HALF) / HC), 0, HN - 1) * HN + clamp(Math.floor((x + dx * len * k / 3 + HALF) / HC), 0, HN - 1); if (c === last) continue; last = c;
      for (const s of w.cells[c]) { if (s.wide || y > s.top - .3 || y + 1.4 < s.y || s.loose && w.fallen && w.fallen.has(s.i)) continue; const box = s.a || s.b; FAT.x = s.x; FAT.z = s.z; FAT.c = s.c; FAT.s = s.s; FAT.a = box ? s.a + r : 0; FAT.b = box ? s.b + r : 0; FAT.r = box ? 0 : s.r + r; const t = cut(FAT, x, z, dx * len, dz * len); if (t !== null && t < AH.t) { AH.t = t; AH.s = s; AH.side = (s.x - x) * dz - (s.z - z) * dx > 0 ? 1 : -1; } } }
    return AH.s ? AH : null;
  }
  /** lock: the lockers with weapons and gear along both walls before the ramp, on the way in (middle and half sizes). */
  /** The transport helicopter as something to drive into. In metres, seen from its middle, nose ahead: half the width and half the length of the hold, its floor and height, how long and how wide (half) the ramp behind it is, the nose; and the four places in the hold. */
  const SHIP = { a: 3.5, b: 10, f: 1.35, h: 4.2, ramp: 6.8, side: 3, nose: 7.2, top: 6.6, seats: [[-1.65, 5.4], [1.65, 5.4], [-1.65, -1.6], [1.65, -1.6]], lock: { u: 3.3, v: -6.4, a: .22, b: 1.9 } };
  /** Where (u to its left, v ahead) is on the ground, and the other way round. */
  const aboard = (q, u, v) => [q.x + u * q.c + v * q.s, q.z - u * q.s + v * q.c], within = (q, x, z) => { const dx = x - q.x, dz = z - q.z; return [dx * q.c - dz * q.s, dx * q.s + dz * q.c]; };
  /** Finds how it stands best at (x, z): level enough, and the ramp towards ground one can drive on. */
  function berth(w, x, z) {
    let b = null, bd = 1e9; for (let k = 0; k < 8; k++) { const ry = k * Math.PI / 4, s = Math.sin(ry), c = Math.cos(ry), q = { x: x + s * 1.5, z: z + c * 1.5, ry, s, c, y: -1e9 }; let lo = 1e9; for (let v = -SHIP.b; v <= SHIP.b + 5; v += 2.5) for (const u of [-4, 0, 4]) { const h = w.height(...aboard(q, u, v)); lo = Math.min(lo, h); q.y = Math.max(q.y, h); }
      let bad = q.y - lo; for (const v of [0, 6, 14, 24]) { const d = Math.abs(w.height(...aboard(q, 0, -SHIP.b - SHIP.ramp - v)) - q.y); bad += d * (v ? .5 : 2); const [X, Z] = aboard(q, 0, -SHIP.b - SHIP.ramp - v); for (const e of w.cells[clamp(Math.floor((Z + HALF) / HC), 0, HN - 1) * HN + clamp(Math.floor((X + HALF) / HC), 0, HN - 1)]) if (!e.ship && dist(e, X, Z) < 3.4) bad += 6; } if (bad < bd) { bd = bad; b = q; } }
    b.foot = w.height(...aboard(b, 0, -SHIP.b - SHIP.ramp)); return b;
  }
  // q.tall, q.nose, q.wide: a ship on the water has lower sides and more behind the hold. shut: true only the shut ramp, 'sealed' all of it with the ramp up.
  /** Puts its walls and its floor into the world, or only the shut ramp. Everything that came with key goes again with undock(). */
  function dock(w, q, key, shut) {
    const put = (u, v, a, b, y0 = -3) => { const [x, z] = aboard(q, u, v), s = { k: 'ship', x, z, a, b, c: q.c, s: q.s, ry: q.ry, r: 0, y: q.y + y0, top: q.y + (q.tall || SHIP.top), i: -1, ship: key }, r = Math.hypot(a, b), g = (n) => clamp(Math.floor((n + HALF) / HC), 0, HN - 1); for (let j = g(z - r); j <= g(z + r); j++) for (let i = g(x - r); i <= g(x + r); i++) w.cells[j * HN + i].push(s); };
    const nose = q.nose || SHIP.nose; if (shut) put(0, -SHIP.b - .4, SHIP.a, .3); if (shut === true) return; for (const e of [-1, 1]) put(e * (SHIP.a + .85), 0, .85, SHIP.b); put(0, SHIP.b + nose / 2, q.wide || 3.4, nose / 2);
    const pad = (v, b, a, y0, y1) => { const [x, z] = aboard(q, 0, v); w.pads.push({ x, z, a, b, c: q.c, s: q.s, y0, y1, far: a * a + b * b + 1, ship: key }); }; pad(0, SHIP.b + .1, SHIP.a, q.y + SHIP.f, q.y + SHIP.f); if (!shut) pad(-SHIP.b - SHIP.ramp / 2, SHIP.ramp / 2, SHIP.side, q.foot, q.y + SHIP.f);
  }
  function undock(w, key) { if (!w.pads.some((p) => p.ship === key)) return; for (const c of w.cells) for (let i = c.length - 1; i >= 0; i--) if (c[i].ship === key) c.splice(i, 1); for (let i = w.pads.length - 1; i >= 0; i--) if (w.pads[i].ship === key) w.pads.splice(i, 1); }      // in place: a match only borrows these lists
  /** What the ground is made of away from the roads: 'open', 'wood', 'peak', 'dry' (sand) or 'snow'. */
  const soil = (x, z, y) => { if (L.soil) return L.soil(x, z, y); const m = Math.hypot(x - PEAK.x, z - PEAK.z); return Math.hypot(x - DES.x, z - DES.z) < 640 ? 'dry' : m < 640 ? y > 95 ? 'snow' : 'peak' : Math.hypot(x - FOR.x, z - FOR.z) < 520 ? 'wood' : 'open'; };
  /** The name of the place somebody is in, or the nearest road. */
  const placeAt = (x, z) => { let b = null, bd = 1e9; for (const p of PLACES) { const d = Math.hypot(x - p.x, z - p.z) - p.r; if (d < bd && d < 60) { bd = d; b = p; } } return b; };
  return { SHIP, aboard, within, berth, dock, undock, soil, shed, lid, onLift, LIFT, HALF, CELL, NV, HC, HN, WIDE, STREET, add, use, get id() { return L.id; }, get map() { return L; }, get PLACES() { return PLACES; }, get RIVER() { return RIVER; }, get DECKS() { return DECKS; }, get CITY() { return CITY; }, get FLOORS() { return FLOORS; }, paved, clamp, sm, mix, hash, vn, fbm, dice, make, build, floor, push, blocked, strike, ahead, cut, dist, path, deckY, inDeck, placeAt, get ready() { return !!W; }, get world() { return W; } };
});
