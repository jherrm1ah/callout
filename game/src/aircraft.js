// Aircraft: the cargo plane that brings a Skydrop, and the airliner whose wrecks lie at Riftfall's airport. Smooth skins, wings with a real
// section, and a painted skin each. The nose is at +z.
// Exposes window.AIRCRAFT {cargo(): {body, skin, props, blades(k, angle, matrix)}, wreck(kind): geometry, livery(): its picture}.
(() => {
  if (typeof THREE === 'undefined' || !window.VALLEY) return;
  const X = THREE, PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const dice = (q) => () => (q = (q * 16807) % 2147483647) / 2147483647, WHITE = [.5, .39];

  // ------------------------------------------------------------------ shapes
  // Every picture has three parts: the body (v .4 to 1: once round, from the belly up the right side, over the top and down the left), the wings
  // (u 0 to .72 along the span, v 0 to .18 the lower face, .2 to .38 the upper one) and the fin (u .74 to 1). At WHITE it is plain, for painted parts.
  function kit() {
    const L = [], tone = new X.Color();
    /** A sheet of points, smooth over its whole face. at(i, j) gives [x, y, z, u, v]; out: a point inside, or a function that gives one for (i, j). */
    const sheet = (n, m, at, inside, col, wrap) => {
      const P = [], U = [], C = [], I = []; tone.set(col || '#ffffff'); if (col) tone.convertSRGBToLinear(); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const q = at(i, j), k = q[5] == null ? 1 : q[5]; P.push(q[0], q[1], q[2]); U.push(q[3], q[4]); C.push(tone.r * k, tone.g * k, tone.b * k); }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(U, 2)); g.setAttribute('color', new X.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
      let s = 0; const N = g.attributes.normal; for (let k = 0; k < N.count; k += 3) { const c = typeof inside === 'function' ? inside(k / (m + 1) | 0) : inside; s += N.getX(k) * (P[k * 3] - c[0]) + N.getY(k) * (P[k * 3 + 1] - c[1]) + N.getZ(k) * (P[k * 3 + 2] - c[2]); }
      if (s < 0) { for (let k = 0; k < I.length; k += 3) { const t = I[k]; I[k] = I[k + 1]; I[k + 1] = t; } g.setIndex(I); g.computeVertexNormals(); }
      if (wrap) { const A = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (m + 1), b = a + m, v = [0, 1, 2].map((k) => A.array[a * 3 + k] + A.array[b * 3 + k]), l = Math.hypot(...v) || 1; for (const q of [a, b]) A.setXYZ(q, v[0] / l, v[1] / l, v[2] / l); } }
      L.push(g); return g;
    };
    /** A body through stations [z, half width, top, bottom], from the nose back. o: z0 and z1 cut a piece out of it, jag(j) tears its ends, span the z that the picture covers, dark: the inside of it. */
    const hull = (S, o = {}) => {
      const M = o.round || 24, long = S[0][0] - S[S.length - 1][0], z0 = o.z0 == null ? S[0][0] : o.z0, z1 = o.z1 == null ? S[S.length - 1][0] : o.z1, rows = []; const add = (z) => { if (z <= z0 + 1e-6 && z >= z1 - 1e-6) rows.push(z); };
      rows.push(z0); for (let k = 0; k < S.length - 1; k++) { const d = S[k][0] - S[k + 1][0], n = d > 6 ? 3 : d > 1.5 ? 4 : 3; for (let i = 0; i < n; i++) { const z = S[k][0] - d * i / n; if (z < z0 - .05 && z > z1 + .05) add(z); } } rows.push(z1);
      const cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), ring = (z) => { let k = 0; while (k < S.length - 2 && z < S[k + 1][0]) k++; const a = S[Math.max(0, k - 1)], b = S[k], c = S[k + 1], d = S[Math.min(S.length - 1, k + 2)], t = clamp((b[0] - z) / (b[0] - c[0]), 0, 1); return [1, 2, 3].map((q) => { const v = cat(a[q], b[q], c[q], d[q], t), lo = Math.min(b[q], c[q]), hi = Math.max(b[q], c[q]); return clamp(v, lo - .03, hi + .03); }); };
      const pose = o.pose || ((x, y, z) => [x, y, z]), k1 = o.dark ? .955 : 1, mid = (i) => { const r = ring(rows[i]); return pose(0, (r[1] + r[2]) / 2, rows[i]); };
      const g = sheet(rows.length - 1, M, (i, j) => { let z = rows[i]; const r = ring(z), t = j / M, a = t * TAU, h = (r[1] - r[2]) / 2, y = (r[1] + r[2]) / 2 - Math.cos(a) * h * k1, x = Math.sin(a) * r[0] * k1 * (1 + .05 * Math.sin(a * 2) ** 2); if (o.jag && i === 0 && o.z0 != null) z += o.jag(j % M); if (o.jag && i === rows.length - 1 && o.z1 != null) z += o.jag((j + 7) % M); const q = pose(x, y, z); return o.plain || o.dark ? [...q, ...WHITE] : [...q, o.u ? o.u((S[0][0] - z) / long) : (S[0][0] - z) / long, .4 + .6 * t]; }, mid, o.dark || o.plain, true);
      if (o.dark) { const I = g.index.array; for (let k = 0; k < I.length; k += 3) { const t = I[k]; I[k] = I[k + 1]; I[k + 1] = t; } const N = g.attributes.normal; for (let k = 0; k < N.array.length; k++) N.array[k] *= -1; } return g;
    };
    /** A wing through sections {p: the front edge, c: how deep, t: how thick}. side: which face is up: [0, 1, 0] for a wing, [1, 0, 0] for a fin. */
    const CH = [1, .72, .45, .22, .08, .015, 0], foil = (x) => 1.05 * (1.48 * Math.sqrt(x) - .63 * x - 1.758 * x * x + 1.42 * x ** 3 - .507 * x ** 4) + .012 * x;
    const wing = (S, up = [0, 1, 0], o = {}) => {
      const m = CH.length * 2 - 2, len = S.map((s, i) => i ? Math.hypot(...s.p.map((v, k) => v - S[i - 1].p[k])) : 0), tot = len.reduce((a, b) => a + b, 0), at = len.map((_, i) => len.slice(0, i + 1).reduce((a, b) => a + b, 0) / tot);
      sheet(S.length - 1, m, (i, j) => { const top = j < CH.length, x = CH[top ? j : m - j], s = S[i], f = foil(x) * s.c * s.t * (top ? 1 : -.7), jag = o.jag && i === S.length - 1 ? o.jag(j) : 0, q = [s.p[0] + up[0] * f + (up[1] ? jag * Math.sign(s.p[0]) : 0), s.p[1] + up[1] * f + (up[0] ? jag : 0), s.p[2] - x * s.c]; if (o.plain) return [...q, ...WHITE]; if (up[0]) return [...q, .75 + .24 * (top ? x : 1 - x), .01 + .36 * at[i]]; const u = (o.u0 || 0) + at[i] * ((o.u1 || 1) - (o.u0 || 0)); return [...q, .005 + .71 * u, top ? .205 + .17 * x : .005 + .17 * x]; }, (i) => { const s = S[i]; return [s.p[0], s.p[1], s.p[2] - s.c * .4]; }, o.plain);
      if (!o.open) { const s = S[S.length - 1], mid = [s.p[0], s.p[1], s.p[2] - s.c * .5], q = S[S.length - 2]; sheet(1, m, (i, j) => { const top = j < CH.length, x = CH[top ? j : m - j], f = foil(x) * s.c * s.t * (top ? 1 : -.7) * (i ? 0 : 1); return [s.p[0] + up[0] * f, s.p[1] + up[1] * f, s.p[2] - x * s.c, ...WHITE, .8]; }, () => q.p.map((v, k) => k === 2 ? mid[2] : v), o.tip || '#8d9091'); }
    };
    const solid = (g, col, k = 1) => { if (!g.index) { const n = g.attributes.position.count; g.setIndex(Array.from({ length: n }, (_, i) => i)); } const n = g.attributes.position.count; tone.set(col).convertSRGBToLinear(); const C = new Float32Array(n * 3), U = new Float32Array(n * 2); for (let i = 0; i < n; i++) { C.set([tone.r * k, tone.g * k, tone.b * k], i * 3); U.set(WHITE, i * 2); } g.setAttribute('color', new X.BufferAttribute(C, 3)); g.setAttribute('uv', new X.BufferAttribute(U, 2)); L.push(g); return g; };
    return { sheet, hull, wing, solid, done() { const g = X.BufferGeometryUtils.mergeBufferGeometries(L.map((q) => { const e = new X.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) e.setAttribute(k, q.attributes[k]); e.setIndex(Array.from(q.index.array)); return e; })); return g; } };
  }

  // ------------------------------------------------------------------ the skins
  const W = 1024, TOP = 307, LOW = 614;                    // the body in the picture: its back at TOP, its belly at LOW and at 0
  /** Draws f twice: on the right side as it stands, and turned round for the left. f gets a place along the body for u. */
  const both = (g, f) => { f((u) => u * W); g.save(); g.translate(W, LOW); g.rotate(PI); f((u) => (1 - u) * W, true); g.restore(); };
  function base(g, d, body, seam, wing) {
    g.fillStyle = body; g.fillRect(0, 0, W, W); g.fillStyle = wing; g.fillRect(0, 634, W, W); 
    g.strokeStyle = seam; g.lineWidth = 1; for (let x = 18; x < W; x += 34 + d() * 10) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, LOW); g.stroke(); } for (const y of [38, 88, 150, 206, 262, 352, 408, 464, 526, 576]) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = seam; for (let x = 18; x < W; x += 38) for (let y = 4; y < LOW; y += 7) g.fillRect(x + 3, y, 1, 1);
    for (const y0 of [640, 834]) { for (let x = 0; x < 738; x += 30) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + 184); g.stroke(); } for (const y of [34, 70, 116, 150]) { g.beginPath(); g.moveTo(0, y0 + y); g.lineTo(738, y0 + y); g.stroke(); } g.lineWidth = 2.4; g.strokeRect(60, y0 + 2, 300, 40); g.strokeRect(390, y0 + 2, 300, 38); g.lineWidth = 1; }
  }
  /** Years of weather: streaks that run down from every seam, soot behind the engines, patches in a slightly different paint. */
  function worn(g, d, k) {
    for (let i = 0; i < 46; i++) { const x = d() * W, y = d() * LOW, w = 14 + d() * 60, h = 10 + d() * 46; g.fillStyle = d() < .5 ? `rgba(255,255,255,${.05 * k * d()})` : `rgba(10,12,14,${.09 * k * d()})`; g.fillRect(x, y, w, h); }
    both(g, (at) => { for (let i = 0; i < 90; i++) { const x = d() * W, y = 330 + d() * 220, h = 14 + d() * 60, q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, `rgba(34,28,20,${.26 * k * d()})`); q.addColorStop(1, 'rgba(34,28,20,0)'); g.fillStyle = q; g.fillRect(x, y, 1 + d() * 3, h); } });
    for (let i = 0; i < 70; i++) { const x = d() * 738, y = 640 + d() * 360, w = 4 + d() * 16, h = 20 + d() * 70; g.fillStyle = `rgba(20,18,15,${.12 * k * d()})`; g.fillRect(x, y, w, h); }
  }
  const glass = (g, x, y, w, h) => { const q = g.createLinearGradient(x, y - h / 2, x + w * .3, y + h / 2); q.addColorStop(0, '#4a6072'); q.addColorStop(.35, '#141b21'); q.addColorStop(1, '#0a0d10'); g.fillStyle = q; g.fillRect(x - w / 2, y - h / 2, w, h); };
  const plain = (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 616, W, 18); };

  let pics = {};
  /** The cargo plane: grey over lighter grey, dark glass round the flight deck, the ramp open at the back. */
  const greys = () => pics.cargo || (pics.cargo = VALLEY.kit.pic(W, W, (g) => {
    const d = dice(77); base(g, d, '#5d6360', 'rgba(16,19,19,.45)', '#5a605d'); { const q = g.createLinearGradient(0, 0, 0, LOW), B = '#7f8581', T = '#4a504d'; q.addColorStop(0, B); q.addColorStop(.2, B); q.addColorStop(.31, T); q.addColorStop(.69, T); q.addColorStop(.8, B); q.addColorStop(1, B); g.globalAlpha = .75; g.fillStyle = q; g.fillRect(0, 0, W, LOW); g.globalAlpha = 1; } g.fillStyle = 'rgba(140,146,142,.5)'; g.fillRect(0, 834, 738, 190);
    { const q = g.createLinearGradient(0, 0, 34, 0); q.addColorStop(0, '#1b1d1e'); q.addColorStop(.8, '#1b1d1e'); q.addColorStop(1, 'rgba(27,29,30,0)'); g.fillStyle = q; g.fillRect(0, 0, 34, LOW); }                          // the radar nose
    both(g, (at, left) => {
      const s = left ? -1 : 1; for (const [u, y, w, h] of [[.070, 340, 15, 50], [.0885, 366, 17, 46], [.109, 368, 19, 40], [.130, 370, 17, 34], [.0885, 410, 17, 24], [.109, 410, 19, 24]]) { g.fillStyle = '#2b3032'; g.fillRect(at(u) - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4); glass(g, at(u), y, w, h); }
      for (const u of [.24, .36, .52, .62]) { g.fillStyle = '#2b3032'; g.beginPath(); g.arc(at(u), 420, 7.5, 0, 7); g.fill(); g.fillStyle = '#0f1417'; g.beginPath(); g.arc(at(u), 420, 5.5, 0, 7); g.fill(); g.fillStyle = 'rgba(150,180,200,.6)'; g.fillRect(at(u) - 3, 416, 3, 2); }
      g.strokeStyle = 'rgba(20,22,22,.75)'; g.lineWidth = 2; g.strokeRect(at(.175) - 15, 410, 30, 76); g.strokeRect(at(.66) - 17, 402, 34, 78); g.fillStyle = 'rgba(200,168,60,.85)'; g.fillRect(at(.175) - 15, 488, 30, 3);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(222,226,222,.85)'; g.font = 'italic 900 50px Inter,Arial,sans-serif'; g.fillText('RIFT3', at(.43), 468); g.font = '700 15px Inter,Arial,sans-serif'; g.fillText('AIRLIFT 07', at(.43), 502); g.fillText('RESCUE', at(.175), 398);
      g.strokeStyle = 'rgba(150,42,30,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(at(.33), 330); g.lineTo(at(.33), 600); g.stroke(); g.fillStyle = 'rgba(14,15,15,.94)'; g.fillRect(Math.min(at(.70), at(.86)), 556, .16 * W, 60);
    });
    worn(g, d, 1.2); for (const x of [200, 392]) { const q = g.createLinearGradient(0, 640, 0, 1010); q.addColorStop(0, 'rgba(12,12,12,.55)'); q.addColorStop(1, 'rgba(12,12,12,0)'); g.fillStyle = q; g.fillRect(x - 13, 640, 26, 184); g.fillRect(x - 13, 834, 26, 184); }
    g.fillStyle = '#4e5451'; g.fillRect(752, 634, 272, 390); g.strokeStyle = 'rgba(24,28,28,.5)'; g.lineWidth = 2; for (const y of [700, 770, 850, 930]) { g.beginPath(); g.moveTo(752, y); g.lineTo(1024, y); g.stroke(); } g.fillStyle = '#e6e8e6'; g.font = 'italic 900 96px Inter,Arial,sans-serif'; g.textAlign = 'center'; g.fillText('R', 886, 790); g.font = '800 26px Inter,Arial,sans-serif'; g.fillText('07', 886, 880); plain(g);
  }, false));
  /** The airliner: white gone yellow, two bands along the windows, doors, and black where it burned. */
  const livery = () => pics.liner || (pics.liner = VALLEY.kit.pic(W, W, (g) => {
    const d = dice(31), at0 = (z) => (19 - z) / 38; base(g, d, '#d5d4cb', 'rgba(70,70,64,.34)', '#a9aca9');
    both(g, (at, left) => {
      g.fillStyle = '#1f4a5c'; g.beginPath(); const y = (u) => 470 - 60 * clamp((u - .62) / .38, 0, 1) ** 1.5; g.moveTo(at(0), 500); for (let k = 0; k <= 20; k++) g.lineTo(at(k / 20), y(k / 20)); for (let k = 20; k >= 0; k--) g.lineTo(at(k / 20), y(k / 20) + 40 + 40 * (k / 20) ** 3); g.fill(); g.strokeStyle = '#b3762b'; g.lineWidth = 7; g.beginPath(); for (let k = 0; k <= 20; k++) g[k ? 'lineTo' : 'moveTo'](at(k / 20), y(k / 20) - 7); g.stroke();
      for (let k = 0; k < 52; k++) { const u = .135 + k * .0138; if (Math.abs(u - .30) < .013 || Math.abs(u - .57) < .013) continue; g.fillStyle = 'rgba(90,92,88,.8)'; g.beginPath(); g.ellipse(at(u), 432, 4.8, 8, 0, 0, 7); g.fill(); g.fillStyle = d() < .16 ? '#c9c6b8' : d() < .3 ? '#050505' : '#151b20'; g.beginPath(); g.ellipse(at(u), 432, 3.3, 6.2, 0, 0, 7); g.fill(); }
      for (const [u, w] of [[.115, 26], [.30, 18], [.57, 18], [.80, 24]]) { g.strokeStyle = 'rgba(60,62,60,.8)'; g.lineWidth = 2; g.strokeRect(at(u) - w / 2, 398, w, 84); g.fillStyle = '#20262a'; g.fillRect(at(u) - 3, 420, 6, 9); }
      for (const [u, yy, w, h] of [[.0735, 344, 12, 50], [.0885, 372, 14, 30], [.1045, 374, 14, 26]]) { g.fillStyle = '#3a3d3c'; g.fillRect(at(u) - w / 2 - 2, yy - h / 2 - 2, w + 4, h + 4); glass(g, at(u), yy, w, h); }
      g.fillStyle = '#1f4a5c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 900 44px Inter,Arial,sans-serif'; g.fillText('VIRT AIR', at(.225), 372); g.font = '700 13px Inter,Arial,sans-serif'; g.fillText('RV-316', at(.76), 382);
    });
    g.fillStyle = '#1f4a5c'; g.fillRect(752, 634, 272, 390); g.fillStyle = '#b3762b'; g.beginPath(); g.moveTo(752, 940); g.lineTo(1024, 860); g.lineTo(1024, 890); g.lineTo(752, 976); g.fill(); g.fillStyle = '#e2e0d6'; g.font = 'italic 900 120px Inter,Arial,sans-serif'; g.textAlign = 'center'; g.fillText('V', 886, 770); worn(g, d, 2.4);
    // burned where it broke, and rust and moss that came after
    const scorch = (x, y, r, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(12,10,9,${a})`); q.addColorStop(.55, `rgba(16,13,11,${a * .7})`); q.addColorStop(1, 'rgba(20,16,12,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }; for (let k = 0; k < 34; k++) scorch(at0(2.4) * W + (d() - .5) * 150, d() * LOW, 26 + d() * 50, .3 + d() * .4); for (const y of [650, 846]) for (let k = 0; k < 10; k++) scorch(d() * 160, y + d() * 170, 30 + d() * 50, .5);
    for (let k = 0; k < 220; k++) { const x = d() * W, y = d() < .5 ? d() * 110 : LOW - d() * 110; g.fillStyle = `rgba(${d() < .6 ? '104,62,30' : '70,72,44'},${.1 + d() * .3})`; g.beginPath(); g.ellipse(x, y, 3 + d() * 16, 2 + d() * 7, 0, 0, 7); g.fill(); } plain(g);
  }, false));

  // ------------------------------------------------------------------ the cargo plane
  const PODS = [-10.6, -5.4, 5.4, 10.6], HUB = [1.95, 6.75];
  let car1 = null;
  function cargo() {
    if (car1) return car1; const K = kit(), { hull, wing, solid } = K;
    const S = [[14.9, .06, -.5, -.62], [14.6, .52, -.06, -1.02], [13.9, 1.05, .38, -1.5], [13.1, 1.42, .82, -1.76], [12.3, 1.7, 1.62, -1.9], [11.4, 1.92, 2.12, -1.99], [9.6, 2.12, 2.3, -2.05], [6, 2.16, 2.32, -2.07], [-5, 2.16, 2.32, -2.07], [-7.5, 2.08, 2.32, -1.6], [-11, 1.6, 2.28, -.3], [-14.5, .92, 2.16, .72], [-17, .4, 2, 1.25], [-17.8, .08, 1.8, 1.55]]; hull(S, { round: 28 });
    for (const s of [-1, 1]) {
      wing([{ p: [0, 2.28, 4.6], c: 5, t: .17 }, { p: [s * 2.2, 2.3, 4.6], c: 5, t: .17 }, { p: [s * 8, 2.4, 4.5], c: 4.9, t: .16 }, { p: [s * 19.1, 2.62, 3.1], c: 2.6, t: .13 }, { p: [s * 19.7, 2.64, 2.6], c: 1.8, t: .09 }]);
      wing([{ p: [0, 2.0, -13.2], c: 3.7, t: .12 }, { p: [s * 7.4, 2.2, -14.6], c: 1.9, t: .1 }, { p: [s * 7.7, 2.2, -14.9], c: 1.3, t: .08 }], [0, 1, 0], { u1: .5 });
      hull([[4.2, .1, -1.1, -1.4], [3.6, .5, -.75, -1.9], [2, .78, -.62, -2.2], [-2.4, .78, -.62, -2.2], [-3.8, .45, -.8, -1.9], [-4.6, .08, -1.1, -1.4]], { round: 14, plain: '#666c69', pose: (x, y, z) => [x + s * 2.25, y, z] });              // where the wheels go
    }
    wing([{ p: [0, 2.1, -6.2], c: 10.6, t: .035 }, { p: [0, 3.1, -11], c: 6.6, t: .08 }, { p: [0, 8.5, -14.2], c: 3.2, t: .1 }, { p: [0, 8.9, -14.8], c: 2.4, t: .08 }], [1, 0, 0]);
    for (const x of PODS) { const p = (a, y, z) => [a + x, y, z]; hull([[6.55, .4, 2.36, 1.55], [6.1, .5, 2.48, 1.32], [5.2, .56, 2.52, 1.2], [3.4, .55, 2.46, 1.24], [1.6, .4, 2.34, 1.5], [.4, .14, 2.24, 1.9]], { round: 14, plain: '#575d5a', pose: p }); solid(new X.SphereGeometry(.4, 12, 8).scale(1, 1, 1.5).translate(x, HUB[0], 6.6), '#2a2d2d'); solid(new X.CylinderGeometry(.24, .2, .12, 10).rotateX(PI / 2).translate(x, 1.42, 6.42), '#0b0c0c'); solid(new X.CylinderGeometry(.17, .2, .9, 10).rotateX(PI / 2).translate(x + .42, 1.62, 1.8), '#1c1c1b'); }
    solid(new X.BoxGeometry(2.7, .14, 4.6).rotateX(-.42).translate(0, -2.75, -8.9), '#3f4442'); for (const s of [-1, 1]) solid(new X.BoxGeometry(.1, .1, 3.2).rotateX(.7).translate(s * 1.3, -1.7, -9.2), '#1f2221'); for (const [y, z] of [[2.6, 8], [2.55, -2]]) solid(new X.BoxGeometry(.06, .5, .5).translate(0, y, z), '#2a2d2d'); for (const s of [-1, 1]) solid(new X.CylinderGeometry(.42, .3, 5.4, 12).rotateX(PI / 2).scale(1, 1.15, 1).translate(s * 14.2, 1.7, 2.2), '#565c59');
    // One propeller: six blades, broad in the middle, each turned along its length.
    const B = kit(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; B.sheet(6, 2, (i, j) => { const r = .35 + 1.7 * i / 6, w = (.1 + .16 * Math.sin(Math.min(1, i / 5) * PI * .8)) * (j - 1), tw = .95 - .6 * i / 6, x = w * Math.cos(tw), z = w * Math.sin(tw); return [x * Math.cos(a) - r * Math.sin(a), x * Math.sin(a) + r * Math.cos(a), z, ...WHITE, i === 6 ? 9 : 1]; }, [0, 0, -4], '#191b1b'); }
    const m0 = new X.Matrix4(), t0 = new X.Matrix4(); return car1 = { body: K.done(), blade: B.done(), skin: greys(), pods: PODS, blades(k, a, m) { return m.copy(m0.makeTranslation(PODS[k], ...HUB)).multiply(t0.makeRotationZ(a + k)); } };
  }

  // ------------------------------------------------------------------ the wrecks
  /** It came down on its belly and broke behind the wings: the nose lies a little turned, the left wing rests on its engine, the right one is torn off. */
  function wreck(kind = 0) {
    const K = kit(), { hull, wing, solid } = K, d = dice(kind * 71 + 9), tear = Array.from({ length: 30 }, () => (d() - .5) * 1.7), S = [[19, .05, 1.6, 1.46], [18.85, .55, 2.08, .82], [18.3, 1.05, 2.56, .4], [17.3, 1.45, 3.0, .12], [16.1, 1.72, 3.62, 0], [14.6, 1.88, 3.94, -.06], [12.6, 1.98, 4.02, -.08], [9, 2, 4.02, -.08], [-7.5, 2, 4.02, -.08], [-11, 1.82, 4.02, .4], [-14.5, 1.28, 3.96, 1.5], [-17.6, .62, 3.8, 2.5], [-19, .16, 3.5, 2.95]];
    const yaw = [.07, -.06, .05][kind % 3], c = Math.cos(yaw), s = Math.sin(yaw), nose = (x, y, z) => { const a = z - 2.4; return [x * c + a * s, y - .012 * a, 2.4 + a * c - x * s]; }, jag = (j) => tear[j], back = (x, y, z) => [x, y, z];
    for (const [o, col] of [[{}, 0], [{ dark: '#2a2622' }, 1]]) { hull(S, { round: 28, z1: 3.5, jag, pose: nose, ...o }); hull(S, { round: 28, z0: 1.2, jag, pose: back, ...o }); }
    // ribs and torn skin at the break, and a floor with what is left of the seats
    for (const [z, p] of [[4.6, nose], [5.8, nose], [.2, back], [-1.1, back]]) K.sheet(20, 1, (i, j) => { const a = i / 20 * TAU, r = 1.9 - j * .13; return [...p(Math.sin(a) * r, 1.97 - Math.cos(a) * r, z), ...WHITE]; }, [0, 1.97, z - 5], '#7a6f58');
    for (const [z0, z1, p] of [[3.1, 9, nose], [1.4, -7, back]]) { const q = p(0, 1.15, (z0 + z1) / 2); solid(new X.BoxGeometry(3.5, .1, Math.abs(z1 - z0)).rotateY(p === nose ? yaw : 0).translate(...q), '#3d3832'); for (let k = 0; k < 5; k++) for (const e of [-1, 1]) { if (d() < .25) continue; const w = p(e * 1.05, 0, z0 + (z1 - z0) * (k + .8) / 6); solid(new X.BoxGeometry(1.2, .16, .5).translate(w[0], 1.5, w[2]), '#2f4854'); solid(new X.BoxGeometry(1.2, .85, .14).rotateX((d() - .4) * .5).translate(w[0], 1.95, w[2] - .28), '#35525f'); } }
    for (let k = 0; k < 7; k++) { const a = d() * TAU, r = 2.02; solid(new X.BoxGeometry(.5 + d() * .7, .03, .5 + d() * 1).rotateX((d() - .5) * 1.4).rotateZ(-a + (d() - .5)).translate(Math.sin(a) * r, 1.97 - Math.cos(a) * r * .98, 2.35 + (d() - .5) * 1.5), d() < .5 ? '#b9b7ad' : '#4a453d'); }
    wing([{ p: [-1.2, .9, 4.4], c: 7, t: .13 }, { p: [-6, 1.75, 1.7], c: 4.5, t: .12 }, { p: [-15.2, 2.7, -3.1], c: 1.9, t: .11 }, { p: [-15.6, 2.75, -3.5], c: 1.2, t: .08 }]); wing([{ p: [1.2, .9, 4.4], c: 7, t: .13 }, { p: [3.6, 1.05, 3], c: 5.8, t: .12 }, { p: [4.5, 1.05, 2.5], c: 5.4, t: .1 }], [0, 1, 0], { u1: .22, open: 1, jag: (j) => (d() - .5) * 1.3 });
    const pod = (x, y, z) => { K.sheet(8, 20, (i, j) => { const t = i / 8, a = j / 20 * TAU, r = [.8, .93, .99, 1, .99, .94, .84, .72, .6][i]; return [x + Math.sin(a) * r, y - Math.cos(a) * r, z - t * 3.6, ...WHITE, i === 0 ? 1.15 : 1]; }, () => [x, y, z - 1.8], '#b9b8af', true); K.sheet(1, 20, (i, j) => { const a = j / 20 * TAU, r = i ? .12 : .8; return [x + Math.sin(a) * r, y - Math.cos(a) * r, z - i * .5, ...WHITE, i ? .4 : 1]; }, [x, y, z - 8], '#1b1c1c'); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; K.sheet(1, 1, (i, j) => { const r = .15 + i * .6, b = a + (j - .5) * .26; return [x + Math.sin(b) * r, y - Math.cos(b) * r, z - .3 - j * .14, ...WHITE]; }, [x, y, z - 8], '#5b5c59'); } solid(new X.SphereGeometry(.18, 10, 8).scale(1, 1, 1.6).translate(x, y, z - .22), '#8f8d85'); }; pod(-6, .88, 3.4); solid(new X.BoxGeometry(.3, .8, 2.6).translate(-6, 1.6, 1.2), '#8f908a');
    for (const e of [-1, 1]) wing([{ p: [0, 3.3, -13.6], c: 3.8, t: .1 }, { p: [e * 5.9, 3.7, -16.4], c: 1.7, t: .09 }, { p: [e * 6.2, 3.72, -16.7], c: 1.1, t: .07 }], [0, 1, 0], { u0: .3, u1: .8 });
    wing([{ p: [0, 3.8, -9.6], c: 8, t: .03 }, { p: [0, 4.6, -12.4], c: 5.6, t: .08 }, { p: [0, 9.6, -16.6], c: 2.5, t: .09 }, { p: [0, 9.9, -17], c: 1.8, t: .06 }], [1, 0, 0]); return K.done();
  }
  window.AIRCRAFT = { cargo, wreck, livery };
})();
