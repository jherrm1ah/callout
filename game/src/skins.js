// Car skins: the artwork, what the player owns, and putting a skin on a car. The catalogue and prices are in
// shared/skins.js. A skin is one picture, drawn here once when it is first needed, wrapped round the car by the paint's
// shader (cars.js): the sheet is as long as a car (4.8 m, tail to nose) and 3.8 m wide: one side, the top, the other side.
// Exposes window.SKINS.
(() => {
  if (!window.SKINDATA || !window.CARLAB || !window.LOOKS || typeof load !== 'function') return;
  const D = window.SKINDATA, MY = window.MYTHICDATA, any = (id) => D.of(id) || MY.of(id), X = THREE, LAB = window.CARLAB, RED = '#d6201f', DEEP = '#8f0d0c', WHITE = '#f1f2f3', INK = '#0b0b0d', GRAPH = '#26282c', STEEL = '#8d9096', PI2 = Math.PI * 2;

  // ---- artwork, in metres: x -2.4 (tail) to 2.4 (nose), y -1.9 to 1.9. The top is |y| < 1, the sides hang from |y| = 1
  // down to the sills at 1.9; wheels sit at x = +-1.36, |y| = 1.54.
  const rng = (s) => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const bg = (g, c) => { g.fillStyle = c; g.fillRect(-2.5, -2, 5, 4); };
  const grad = (g, x0, x1, stops) => { const q = g.createLinearGradient(x0, 0, x1, 0); stops.forEach(([a, c]) => q.addColorStop(a, c)); return q; };
  const poly = (g, p, c) => { g.beginPath(); p.forEach((v, i) => i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } };
  const line = (g, p, w, c) => { g.beginPath(); p.forEach((v, i) => i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  /** The same drawing on both halves of the car. */
  const both = (g, f) => { for (const s of [1, -1]) { g.save(); g.scale(1, s); f(s); g.restore(); } };
  /** Something to read on a door: upright and the right way round on each side. y: height over the road. */
  const decal = (g, x, y, f) => { for (const s of [1, -1]) { g.save(); g.translate(x, s * (1.9 - y)); g.scale(s > 0 ? -1 : 1, s > 0 ? 1 : -1); f(); g.restore(); } };
  const number = (g, x, y, n, size, ink, disc, ring) => decal(g, x, y, () => { if (disc) { g.beginPath(); g.arc(0, 0, size * .72, 0, PI2); g.fillStyle = disc; g.fill(); if (ring) { g.lineWidth = size * .07; g.strokeStyle = ring; g.stroke(); } } g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.scale(.01, .01); g.font = `italic 900 ${size * 100}px Inter,system-ui,sans-serif`; g.fillText(n, 0, size * 4); });
  /** A brush stroke that starts thick and runs dry. */
  function brush(g, r, x0, y0, x1, y1, w, c, bend = 0) {
    const n = 34, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l; g.strokeStyle = c; g.lineCap = 'round';
    for (let i = 0; i < n; i++) { const o = (i / (n - 1) - .5) * w, end = .72 + r() * .34 - Math.abs(o / w) * .16, a = r() * .05; g.lineWidth = w / n * (1.1 + r() * 1.2); g.globalAlpha = .75 + r() * .25; g.beginPath(); g.moveTo(x0 + dx * a + nx * o, y0 + dy * a + ny * o); g.quadraticCurveTo(x0 + dx * .5 + nx * (o + bend), y0 + dy * .5 + ny * (o + bend), x0 + dx * end + nx * o * 1.15, y0 + dy * end + ny * o * 1.15); g.stroke(); }
    g.globalAlpha = 1;
  }
  const spots = (g, r, n, x, y, sx, sy, max, c) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = r() * PI2, d = Math.sqrt(r()); g.beginPath(); g.arc(x + Math.cos(a) * d * sx, y + Math.sin(a) * d * sy, max * Math.pow(r(), 3) + .004, 0, PI2); g.fill(); } };
  const camo = (g, r, n, size, cols) => { for (let i = 0; i < n; i++) { const x = r() * 5 - 2.5, y = r() * 4 - 2, a = r() * PI2, k = 4 + (r() * 3 | 0), p = []; for (let j = 0; j < k; j++) { const b = a + j / k * PI2, q = size * (.45 + r() * .8); p.push([x + Math.cos(b) * q * 1.5, y + Math.sin(b) * q * .7]); } poly(g, p, cols[i % cols.length]); } };
  /** Cracks: walks that split. f(points, how thick 0..1). */
  /** A soft-edged patch of camouflage: a ring of points at uneven distances, joined by curves. */
  function blob(g, r, x, y, sx, sy, c) { const n = 9, a0 = r() * PI2, t = (r() - .5) * 1.1, p = Array.from({ length: n }, (_, i) => { const a = a0 + i / n * PI2, k = .55 + r() * .75, u = Math.cos(a) * sx * k, v = Math.sin(a) * sy * k; return [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)]; }), m = (i) => [(p[i % n][0] + p[(i + 1) % n][0]) / 2, (p[i % n][1] + p[(i + 1) % n][1]) / 2]; g.beginPath(); g.moveTo(...m(0)); for (let i = 1; i <= n; i++) g.quadraticCurveTo(...p[i % n], ...m(i)); g.closePath(); g.fillStyle = c; g.fill(); }
  /** Camouflage in squares of size s. f: how many patches there are to a unit; cols from the lowest to the highest. */
  function pixels(g, r, s, cols, f) { const W = 16, L = Array.from({ length: 3 }, () => Array.from({ length: W * W }, r)), at = (l, x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, q = (a, b) => l[((b % W) + W) % W * W + ((a % W) + W) % W], e = (t) => t * t * (3 - 2 * t); return (q(i, j) * (1 - e(u)) + q(i + 1, j) * e(u)) * (1 - e(v)) + (q(i, j + 1) * (1 - e(u)) + q(i + 1, j + 1) * e(u)) * e(v); };
    for (let x = -2.5; x < 2.5; x += s) for (let y = -2; y < 2; y += s) { const k = at(L[0], x * f, y * f * 1.5) * .55 + at(L[1], x * f * 2.3, y * f * 3) * .3 + r() * .15; g.fillStyle = cols[Math.max(0, Math.min(cols.length - 1, Math.floor((k - .24) / .52 * cols.length)))]; g.fillRect(x, y, s + .006, s + .006); } }
  function cracks(r, n, f) {
    const walk = (x, y, a, len, k, deep) => { const p = [[x, y]]; for (let i = 0; i < len; i++) { a += (r() - .5) * 1.1; x += Math.cos(a) * .11; y += Math.sin(a) * .09; p.push([x, y]); if (deep < 3 && r() < .2) walk(x, y, a + (r() < .5 ? 1 : -1) * (.6 + r() * .6), len * .55 | 0, k * .6, deep + 1); } f(p, k); };
    for (let i = 0; i < n; i++) walk(-2.4 + i / n * 4.8 + r() * .3, i % 3 === 0 ? (r() - .5) * 1.2 : (i % 3 === 1 ? 1 : -1) * (.95 + r() * .75), r() * PI2, 9 + r() * 9 | 0, .6 + r() * .4, 0);
  }
  const leaf = (g, x, y, s, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.beginPath(); const L = [[0, 1], [.16, .62], [.42, .74], [.38, .46], [.92, .5], [.72, .2], [1, 0], [.5, -.2], [.56, -.44], [.1, -.4], [.05, -1], [-.05, -1], [-.1, -.4], [-.56, -.44], [-.5, -.2], [-1, 0], [-.72, .2], [-.92, .5], [-.38, .46], [-.42, .74], [-.16, .62]]; L.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = c; g.fill(); g.restore(); };
  const wave = (x, seed) => { const e = Math.pow(Math.max(0, Math.sin((x + 2.3) * 1.36)), .6) * (.35 + .65 * Math.abs(Math.sin(x * 2.9 + seed))); return e * (.35 + .65 * Math.abs(Math.sin(x * 17.3 + seed * 3) * Math.cos(x * 7.1))); };

  const ART = {
    trackday(g) {
      bg(g, WHITE); both(g, () => { g.fillStyle = RED; g.fillRect(-2.5, .1, 5, .19); g.fillStyle = INK; g.fillRect(-2.5, .315, 5, .025); poly(g, [[-2.5, 1.66], [2.5, 1.73], [2.5, 2], [-2.5, 2]], GRAPH); poly(g, [[-2.5, 1.60], [2.5, 1.70], [2.5, 1.73], [-2.5, 1.66]], RED); poly(g, [[-2.5, 1], [-1.75, 1], [-2.12, 1.63], [-2.5, 1.62]], RED); });
      number(g, .12, .56, '3', .42, INK, '#fff', INK);
    },
    stealth(g) {
      bg(g, GRAPH); both(g, () => { poly(g, [[-2.5, .5], [-.9, .92], [.7, .62], [2.5, .9], [2.5, 1.25], [.5, 1.1], [-1, 1.36], [-2.5, 1.12]], '#34373d'); poly(g, [[-2.5, 1.5], [-.6, 1.38], [1.2, 1.56], [2.5, 1.42], [2.5, 2], [-2.5, 2]], '#15161a'); poly(g, [[2.5, 0], [.8, 0], [1.4, .36], [2.5, .46]], '#1b1d21'); poly(g, [[-2.5, 0], [-1, 0], [-1.5, .4], [-2.5, .34]], '#1b1d21');
        line(g, [[-2.5, 1.12], [-1, 1.36], [.5, 1.1], [2.5, 1.25]], .014, RED); });
    },
    redline(g) {
      bg(g, RED); both(g, () => { poly(g, [[-2.5, 1.08], [-1.2, 1.2], [.9, 1.52], [2.5, 1.62], [2.5, 2], [-2.5, 2]], WHITE); line(g, [[-2.5, 1.045], [-1.2, 1.165], [.9, 1.485], [2.5, 1.585]], .022, INK); poly(g, [[-2.5, 1.42], [-.7, 1.55], [.6, 1.72], [-2.5, 1.68]], GRAPH); });
      g.fillStyle = WHITE; g.fillRect(-2.5, -.06, 5, .12); g.fillStyle = INK; for (const s of [-1, 1]) g.fillRect(-2.5, s * .09 - .009, 5, .018);
    },
    chequer(g, r) {
      bg(g, WHITE); const q = .1; for (let i = -24; i < 24; i++) for (let j = -20; j < 20; j++) { const x = i * q, y = j * q, f = Math.max(0, Math.min(1, (.95 - x) / 2.6)); if ((i + j) % 2 === 0 && r() < f * 1.35) g.fillRect(x, y, q + .003, q + .003), g.fillStyle = INK; else g.fillStyle = INK; }
      poly(g, [[1.75, -2], [2.5, -2], [2.5, 2], [1.75, 2], [1.95, 0]], RED); poly(g, [[1.66, -2], [1.71, -2], [1.91, 0], [1.71, 2], [1.66, 2], [1.86, 0]], INK);
    },
    dazzle(g, r) {
      bg(g, WHITE); both(g, () => {
        const cell = (p, a, w) => { g.save(); poly(g, p); g.clip(); g.translate(p[0][0], p[0][1]); g.rotate(a); g.fillStyle = INK; for (let i = -40; i < 40; i++) g.fillRect(-6, i * w * 2, 12, w); g.restore(); };
        cell([[-2.5, 0], [-1.1, 0], [-1.6, 1], [-2.5, .7]], .5, .085); cell([[-1.1, 0], [.3, 0], [-.3, .92], [-1.6, 1]], -.95, .06); cell([[.3, 0], [2.5, 0], [2.5, .32], [1, .78], [-.3, .92]], .22, .1); cell([[2.5, .32], [1, .78], [1.5, 1.35], [2.5, 1.2]], -.75, .07);
        cell([[-2.5, .7], [-1.6, 1], [-1.2, 1.5], [-2.5, 2]], -1.1, .07); cell([[-1.6, 1], [-.3, .92], [.35, 1.4], [-1.2, 1.5]], .95, .1); cell([[-.3, .92], [1, .78], [1.5, 1.35], [.35, 1.4]], -.3, .055); cell([[-1.2, 1.5], [.35, 1.4], [.9, 2], [-2.5, 2]], .1, .06); cell([[.35, 1.4], [1.5, 1.35], [2.5, 1.2], [2.5, 2], [.9, 2]], 1.05, .085);
      });
      both(g, () => { poly(g, [[.2, .84], [.62, .81], [.98, 1.38], [.56, 1.4]], RED); });
    },
    tiger(g, r) {
      bg(g, WHITE); both(g, () => { for (let i = 0; i < 26; i++) { const x = -2.4 + i * .19 + (r() - .5) * .07, y0 = r() < .5 ? -.02 : .1 + r() * .25, l = .5 + r() * .55, sw = -.16 - r() * .3, w = .05 + r() * .055, s = (a, b, k) => { g.beginPath(); g.moveTo(a, b); g.bezierCurveTo(a - .1 * k, b + l * .35 * k, a + sw * k - .05, b + l * .6 * k, a + sw * k, b + l * k); g.bezierCurveTo(a + sw * k + w * 1.7, b + l * .55 * k, a + w * 1.5, b + l * .3 * k, a + w * 1.25, b); g.closePath(); g.fillStyle = INK; g.fill(); };
        s(x, y0, 1); if (r() < .85) s(x - .05, 1.98 - .02 * r(), -.62 - r() * .3); if (r() < .7) s(x + .08, .95 + r() * .12, .52); } });
      g.fillStyle = grad(g, 1.6, 2.4, [[0, '#d6201f00'], [1, RED]]); g.fillRect(1.6, -2, 1, 4);
    },
    nightcamo(g, r) { bg(g, '#3b3f45'); camo(g, r, 90, .42, ['#24272b', '#565b63', '#16181b', '#2f3338']); camo(g, r, 40, .2, ['#0d0e10', '#6d737c', '#24272b']); camo(g, r, 26, .1, [RED, '#a51514']); },
    hotrod(g, r) {
      bg(g, INK); const tongue = (y, l, w, c, o) => { g.beginPath(); g.moveTo(2.5, y - w); g.bezierCurveTo(1.6, y - w * 1.1, 1.3, y - w * .2, 1.1, y + w * .35); g.bezierCurveTo(.85, y + w * .9, .5, y - w * .5, 2.1 - l, y + o); g.bezierCurveTo(.7, y + w * .5, .95, y + w * 1.55, 1.35, y + w * .8); g.bezierCurveTo(1.6, y + w * .35, 1.9, y + w, 2.5, y + w); g.closePath(); g.fillStyle = c; g.fill(); };
      both(g, () => { const T = [[.12, 2.9, .17], [.42, 2.3, .16], [.74, 3.3, .18], [1.08, 2.7, .17], [1.38, 3.7, .17], [1.72, 2.6, .16]]; for (const [k, c0, c1, c2] of [[1.32, '#b3100c', '#7c0806', 0], [1, '#f0460f', '#d6201f', 1], [.62, '#ffb21a', '#f0460f', 2], [.3, '#fff0b0', '#ffc21f', 3]]) for (const [y, l, w] of T) tongue(y, l * (.62 + k * .3), w * k, grad(g, 2.4, .2, [[0, c0], [1, c1]]), (y < .9 ? .1 : -.08) * k); });
      g.fillStyle = grad(g, 1.9, 2.4, [[0, '#ffc21f00'], [1, '#ffd45a']]); g.fillRect(1.9, -2, 1, 4);
    },
    maple(g, r) {
      bg(g, WHITE); g.fillStyle = grad(g, -2.4, .4, [[0, DEEP], [.4, RED], [1, '#d6201f00']]); g.fillRect(-2.5, -2, 3, 4);
      for (let i = 0; i < 230; i++) { const x = -2.4 + Math.pow(r(), 1.25) * 4.7, y = (r() - .5) * 3.8, s = .05 + r() * .13 * (1 - (x + 2.4) / 7); leaf(g, x, y, s, r() * PI2, x < -1.2 ? [WHITE, '#f3b6a8', '#4d0605', '#ff5a3c'][i % 4] : [RED, '#b31312', '#e8482f', DEEP][i % 4]); }
    },
    shatter(g, r) {
      bg(g, INK); const nx = 24, ny = 18, P = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push([-2.5 + i / nx * 5 + (r() - .5) * .17, -2 + j / ny * 4 + (r() - .5) * .17]);
      const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), css = (c, k) => `rgb(${c.map((v) => Math.max(0, Math.min(255, v * k)) | 0).join()})`;
      const tri = (a, b, c) => { const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, t = Math.max(0, Math.min(1, (x + 1.5) / 3.1 + (r() - .5) * .42 - Math.abs(y) * .06)), col = mix([30, 32, 36], [214, 32, 31], t), hot = r() < .035 + t * .04; const k = .55 + r() * .85, gap = .93; poly(g, [a, b, c].map((p) => [x + (p[0] - x) * gap, y + (p[1] - y) * gap]), hot ? '#f4f1ee' : css(col, k)); };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = P[j * (nx + 1) + i], b = P[j * (nx + 1) + i + 1], c = P[(j + 1) * (nx + 1) + i], d = P[(j + 1) * (nx + 1) + i + 1]; if (r() < .5) { tri(a, b, c); tri(b, d, c); } else { tri(a, b, d); tri(a, d, c); } }
    },
    ink(g, r) {
      bg(g, '#ecebe6'); both(g, () => { brush(g, r, 1.9, 1.42, -2.5, 1.18, .5, INK, .16); spots(g, r, 60, -1.5, 1.3, 1, .42, .055, INK); spots(g, r, 18, 1.75, 1.35, .4, .3, .04, INK); });
      brush(g, r, -2.3, -.35, 2.1, .3, .46, INK, -.5); spots(g, r, 70, 1.5, .1, .8, .7, .06, INK); g.lineWidth = .06; g.strokeStyle = RED; g.beginPath(); g.arc(-.35, 0, .42, .5, 5.6); g.stroke(); decal(g, -1.92, .66, () => { g.fillStyle = RED; g.fillRect(-.1, -.1, .2, .2); g.fillStyle = '#ecebe6'; g.fillRect(-.055, -.06, .11, .024); g.fillRect(-.055, -.012, .11, .024); g.fillRect(-.055, .036, .11, .024); });
    },
    kintsugi(g, r) {
      bg(g, '#0d0d10'); camo(g, r, 24, .5, ['#131317', '#0a0a0c', '#17171c']); const all = []; cracks(r, 24, (p, k) => all.push([p, k]));
      g.lineJoin = g.lineCap = 'round'; for (const [p, k] of all) line(g, p, .036 * k + .006, '#6b4410'); for (const [p, k] of all) line(g, p, .024 * k + .004, '#d99a2b'); for (const [p, k] of all) line(g, p.map(([x, y]) => [x - .004, y - .005]), .008 * k, '#ffe7a3');
      for (const [p, k] of all) if (k > .75) { const q = p[p.length >> 1]; spots(g, r, 5, q[0], q[1], .07, .06, .045, '#e2a838'); }
    },
    carbon(g, r) {
      bg(g, '#141518'); const s = .092, dx = s * 1.5, dy = s * Math.sqrt(3); for (let i = -20; i < 20; i++) for (let j = -14; j < 14; j++) { const x = i * dx, y = (j + (i & 1) * .5) * dy, t = (x + 1.7) / 3.4 + (r() - .5) * .75, on = t > .5, k = r(), p = []; for (let a = 0; a < 6; a++) p.push([x + Math.cos(a * Math.PI / 3) * s * .93, y + Math.sin(a * Math.PI / 3) * s * .93]); poly(g, p, on ? (k < .08 ? WHITE : k < .5 ? RED : k < .8 ? '#ad1513' : '#ec4a37') : k < .5 ? '#1f2126' : k < .85 ? '#26292e' : '#30343a'); }
    },
    mercury(g) { bg(g, '#dfe2e6'); both(g, () => { for (let i = 0; i < 16; i++) { const y = .04 + i * .125; g.beginPath(); for (let x = -2.5; x <= 2.5; x += .1) { const v = y + .07 * Math.sin(x * 1.7 + i * .55) + .03 * Math.sin(x * 4.1 + i); x < -2.45 ? g.moveTo(x, v) : g.lineTo(x, v); } g.lineWidth = i % 4 === 1 ? .034 : .01; g.strokeStyle = i % 4 === 1 ? '#7e848c' : '#aeb3ba'; g.stroke(); } }); },
    mantle(g, r) {
      bg(g, '#0b0a0a'); camo(g, r, 110, .2, ['#131010', '#0a0808', '#1a1514', '#0e0c0c']); const all = []; cracks(r, 30, (p, k) => all.push([p, k])); g.lineJoin = g.lineCap = 'round';
      g.save(); g.shadowColor = '#ff3a08'; g.shadowBlur = 16; for (const [p, k] of all) line(g, p, .05 * k + .01, '#b01c05'); g.restore(); for (const [p, k] of all) line(g, p, .032 * k + .005, '#ff5a12'); for (const [p, k] of all) line(g, p, .013 * k, '#ffd884');
    },
    openline(g) {
      bg(g, '#121317'); both(g, () => { poly(g, [[-2.5, 1.62], [2.5, 1.72], [2.5, 2], [-2.5, 2]], '#08080a'); poly(g, [[-2.5, 0], [2.5, 0], [2.5, .05], [-2.5, .05]], RED);
        for (let i = 0; i < 128; i++) { const x = -2.38 + i * .0375, h = .022 + .3 * wave(x, 1.3), c = x > .85 ? '#ffffff' : x > .1 ? '#ffb9ae' : '#ff3b2c'; g.fillStyle = c; g.beginPath(); g.rect(x, 1.36 - h * .9, .021, h * 1.8); g.fill(); }
        for (let i = 0; i < 60; i++) { const x = .55 + i * .0325, h = .01 + .11 * wave(x - 1.2, 4.1); g.fillStyle = '#ff3b2c'; g.fillRect(x, .42 - h, .017, h * 2); } });
    },
    shift(g) { g.fillStyle = grad(g, -2.4, 2.4, [[0, '#0c5a3c'], [.5, '#0f8a58'], [1, '#17b070']]); g.fillRect(-2.5, -2, 5, 4); both(g, () => { for (let i = 0; i < 9; i++) poly(g, [[-2.5 + i * .2, 1.98], [-2.36 + i * .2, 1.98], [-1.5 + i * .2, 1.12], [-1.6 + i * .2, 1.12]], '#06301f'); poly(g, [[2.5, .1], [.8, .16], [2.5, .3]], '#06301f'); }); },
    firstlight(g, r) {
      g.fillStyle = grad(g, -2.4, 2.4, [[0, '#0a0a10'], [.42, '#1b1116'], [.68, '#5f0f10'], [.88, '#c92c16'], [1, '#f07a24']]); g.fillRect(-2.5, -2, 5, 4); both(g, () => { for (let i = 0; i < 9; i++) { const a = .06 + i * .17; g.save(); g.translate(2.55, 0); g.rotate(Math.PI - a); poly(g, [[.5, 0], [4.4, -.05], [4.4, .05]], grad(g, .5, 4.4, [[0, '#ffe2a0'], [.45, '#ff6a2acc'], [1, '#ff3a1a00']])); g.restore(); } spots(g, r, 70, -1.4, .95, 1.1, .95, .013, '#ffe9c4'); });
      g.beginPath(); g.arc(2.5, 0, .34, 0, PI2); g.fillStyle = '#ffd98a'; g.fill(); g.lineWidth = .025; g.strokeStyle = '#fff3d0'; g.beginPath(); g.arc(2.5, 0, .46, 0, PI2); g.stroke();
    },
    // ---- military
    fieldissue(g, r) {
      bg(g, '#59603a'); for (const [c, n, s] of [['#8a8158', 26, .3], ['#4a3b28', 34, .34], ['#2f3a22', 40, .34], ['#15170f', 30, .2]]) for (let i = 0; i < n; i++) blob(g, r, r() * 5 - 2.5, r() * 4 - 2, s * (.7 + r() * 1.1), s * (.35 + r() * .4), c);
      number(g, -.42, 1.4, '41', .44, '#d8d2b4'); both(g, () => { poly(g, [[-1.5, 1.28], [-1.42, 1.28], [-1.42, 1.52], [-1.5, 1.52]], '#d8d2b4'); poly(g, [[-1.36, 1.28], [-1.28, 1.28], [-1.28, 1.52], [-1.36, 1.52]], '#d8d2b4'); poly(g, [[-2.5, 1.84], [2.5, 1.9], [2.5, 2], [-2.5, 2]], '#15170f'); });
    },
    sandstorm(g, r) {
      pixels(g, r, .072, ['#5f4a30', '#8c6f49', '#ad8f63', '#c9b083'], 2.6); both(g, () => { // bare metal and dust where the wind hits
        for (let i = 0; i < 150; i++) { const x = 2.5 - r() * r() * 2.4, y = r() * 2, l = .1 + r() * .5; line(g, [[x, y], [x - l, y + (r() - .5) * .03]], .006 + r() * .014, r() < .55 ? '#efe2c499' : '#5a4a3466'); }
        poly(g, [[-.92, 1.02], [-.74, 1.02], [-1.12, 2], [-1.3, 2]], '#3a2f22'); poly(g, [[-.66, 1.02], [-.6, 1.02], [-.98, 2], [-1.04, 2]], '#3a2f22'); });
      number(g, .3, 1.42, '09', .42, '#3a2f22'); poly(g, [[1.0, -.2], [1.42, 0], [1.0, .2], [1.1, 0]], '#b81a17');
    },
    arctic(g, r) {
      bg(g, '#e9ecee'); camo(g, r, 60, .62, ['#c4cbd1', '#98a2ab', '#dde2e5', '#f7f8f9', '#6b757f']); camo(g, r, 22, .3, ['#363d45', '#4d565f']);
      both(g, () => { for (let i = 0; i < 3; i++) poly(g, [[1.75 - i * .2, .34], [1.63 - i * .2, .34], [1.47 - i * .2, .55], [1.63 - i * .2, .76], [1.75 - i * .2, .76], [1.59 - i * .2, .55]], '#c8161b'); poly(g, [[-2.5, 1.78], [2.5, 1.86], [2.5, 2], [-2.5, 2]], '#23282d'); poly(g, [[-1.86, 0], [-1.6, 0], [-1.6, 2], [-1.86, 2]], '#c8161b'); }); number(g, -.3, 1.38, '17', .42, '#c8161b');
    },
    warpaint(g, r) {
      bg(g, '#4b5233'); camo(g, r, 26, .9, ['#464d2f', '#525a39', '#4e5536']); both(g, () => {
        for (const x of [-1.95, -1.2, -.45, .3, 1.05]) { line(g, [[x, 0], [x, 2]], .014, '#22261a'); line(g, [[x + .013, 0], [x + .013, 2]], .006, '#7c8560'); for (let y = .08; y < 2; y += .13) for (const d of [-.05, .06]) { g.beginPath(); g.arc(x + d, y, .012, 0, PI2); g.fillStyle = '#2b3020'; g.fill(); } } for (const y of [.5, 1.04, 1.7]) line(g, [[-2.5, y], [2.5, y]], .012, '#22261a');
        // The mouth: red inside, white teeth, and a small mean eye above it.
        poly(g, [[2.5, .98], [1.9, 1.02], [1.2, 1.18], [.62, 1.5], [1.1, 1.62], [1.8, 1.72], [2.5, 1.76]], '#101109'); poly(g, [[2.5, 1.04], [1.92, 1.08], [1.24, 1.23], [.76, 1.49], [1.14, 1.56], [1.8, 1.66], [2.5, 1.7]], '#a5120f');
        const up = [[2.5, 1.04], [1.92, 1.08], [1.24, 1.23], [.8, 1.47]], lo = [[2.5, 1.7], [1.8, 1.66], [1.14, 1.56], [.8, 1.5]], on = (L, t) => { const k = Math.min(2, Math.floor(t * 3)), f = t * 3 - k; return [L[k][0] + (L[k + 1][0] - L[k][0]) * f, L[k][1] + (L[k + 1][1] - L[k][1]) * f]; };
        for (let i = 0; i < 9; i++) { const a = on(up, i / 9), b = on(up, (i + 1) / 9), c = on(lo, i / 9), d = on(lo, (i + 1) / 9), h = .3 * (1 - i / 11); poly(g, [a, b, [(a[0] + b[0]) / 2 - .02, (a[1] + b[1]) / 2 + h]], '#f1eee2'); poly(g, [c, d, [(c[0] + d[0]) / 2 - .02, (c[1] + d[1]) / 2 - h * .85]], '#f1eee2'); }
        g.save(); g.translate(1.62, .74); g.rotate(.16); poly(g, [[.3, .06], [.02, -.13], [-.3, -.1], [-.12, .1]], '#101109'); poly(g, [[.23, .045], [.02, -.09], [-.2, -.07], [-.09, .07]], '#f1eee2'); g.beginPath(); g.arc(.03, -.005, .05, 0, PI2); g.fillStyle = '#a5120f'; g.fill(); g.restore();
        for (let i = 0; i < 9; i++) line(g, [[-.62 - (i % 5) * .07, 1.2 + (i > 4 ? .16 : 0)], [-.62 - (i % 5) * .07, 1.31 + (i > 4 ? .16 : 0)]], .024, '#f1eee2');
        for (let i = 0; i < 5; i++) poly(g, [[-1.42 - i * .15, 0], [-1.57 - i * .15, 0], [-1.57 - i * .15, 2], [-1.42 - i * .15, 2]], i % 2 ? '#101109' : '#f1eee2');
        for (let i = 0; i < 50; i++) { const x = r() * 5 - 2.5, y = r() * 2; poly(g, [[x, y], [x + .03 + r() * .06, y + .01], [x + .01, y + .02 + r() * .04]], '#a9ada6'); } });
    },
    nightraid(g, r) {
      bg(g, '#0f1012'); const s = .17, dx = s * 1.5, dy = s * Math.sqrt(3); for (let i = -11; i < 11; i++) for (let j = -8; j < 8; j++) { const x = i * dx, y = (j + (i & 1) * .5) * dy, k = r(), p = []; for (let a = 0; a < 6; a++) p.push([x + Math.cos(a * Math.PI / 3) * s * .94, y + Math.sin(a * Math.PI / 3) * s * .94]); poly(g, p, k < .5 ? '#1b1d20' : k < .85 ? '#212428' : '#292d32'); line(g, [p[3], p[4], p[5]], .007, '#3a3f45'); }
      both(g, () => { poly(g, [[2.5, .62], [1.5, .5], [.5, .78], [-2.5, .7], [-2.5, .74], [.5, .82], [1.5, .54], [2.5, .67]], '#ff2a1c'); for (const [x, y] of [[.9, 1.24], [-.2, 1.24], [-1.3, 1.24]]) { poly(g, [[x, y], [x - .3, y], [x - .3, y + .05], [x, y + .05]], '#ff2a1c'); poly(g, [[x - .34, y], [x - .38, y], [x - .38, y + .05], [x - .34, y + .05]], '#ff2a1c'); } poly(g, [[-2.5, 1.76], [2.5, 1.86], [2.5, 2], [-2.5, 2]], '#060607'); });
      number(g, .28, 1.5, 'X3', .2, '#8a9097'); for (const w of [.34, .2]) { g.beginPath(); g.arc(1.35, 0, w, 0, PI2); g.lineWidth = .018; g.strokeStyle = '#8a9097'; g.stroke(); } for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; line(g, [[1.35 + Math.cos(a) * .24, Math.sin(a) * .24], [1.35 + Math.cos(a) * .44, Math.sin(a) * .44]], .018, '#8a9097'); }
    },
    tracer(g, r) {
      g.fillStyle = grad(g, -2.4, 2.4, [[0, '#1b1d20'], [.55, '#33373c'], [1, '#4b5056']]); g.fillRect(-2.5, -2, 5, 4); camo(g, r, 34, .7, ['#2a2d31', '#3a3e43', '#24272b']); g.lineCap = 'round'; both(g, () => {
        for (let i = 0; i < 26; i++) { const x = r() * 4.6 - 2.3, y = .12 + r() * 1.7, q = .025 + r() * .03; g.beginPath(); g.arc(x, y, q * 2, 0, PI2); g.fillStyle = '#8f969d'; g.fill(); g.beginPath(); g.arc(x, y, q, 0, PI2); g.fillStyle = '#050506'; g.fill(); for (let k = 0; k < 4; k++) { const a = r() * PI2; line(g, [[x + Math.cos(a) * q * 1.6, y + Math.sin(a) * q * 1.6], [x + Math.cos(a) * q * 4, y + Math.sin(a) * q * 4]], .006, '#a8aeb4'); } }
        for (let i = 0; i < 24; i++) { const x = 2.3 - r() * 3.4, y = .1 + r() * 1.7, L = .5 + r() * 1.1, d = -.16 * L; for (const [w, c] of [[.06, '#ff5a1430'], [.03, '#ff5a14'], [.011, '#ffe9a8']]) line(g, [[x, y], [x - L * (w < .02 ? .55 : 1), y + d * (w < .02 ? .55 : 1)]], w, c); } });
    },
    // The three event skins (shared/event.js): a map with the zone on it, armour plate, and a long exposure at night.
    dropzone(g, r) {
      bg(g, '#22252a'); camo(g, r, 26, .8, ['#1d2024', '#282c32', '#24282d']); g.lineJoin = g.lineCap = 'round';
      const hill = (cx, cy, R, n, s) => { for (let k = 1; k <= n; k++) { const p = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * PI2, q = R * k / n * (1 + .2 * Math.sin(a * 2 + s) + .1 * Math.sin(a * 5 + s * 2 + k * .16)); p.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q * .8]); } line(g, p, k % 4 ? .009 : .02, k % 4 ? '#8d949e' : '#e4e7ea'); } };
      hill(-1.75, .95, .95, 11, 1.2); hill(-1.9, -1.1, .9, 10, 4); hill(1.55, 1.25, 1, 12, 2.6); hill(1.75, -1, .95, 11, .4); hill(.05, 1.75, .6, 7, 3.3); hill(.1, -1.75, .6, 7, 5.1);
      for (const [q, w, c] of [[.98, .05, '#ff2a1c'], [.86, .016, '#ffb3aa'], [.5, .03, '#ff2a1c']]) { g.beginPath(); g.arc(-.1, 0, q, 0, PI2); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; line(g, [[-.1 + Math.cos(a) * 1.02, Math.sin(a) * 1.02], [-.1 + Math.cos(a) * 1.24, Math.sin(a) * 1.24]], .035, '#ff2a1c'); }
      both(g, () => { poly(g, [[-2.5, 1.74], [2.5, 1.84], [2.5, 2], [-2.5, 2]], '#0f1114'); for (let i = 0; i < 5; i++) poly(g, [[1.02 - i * .13, 1.3], [.95 - i * .13, 1.3], [.87 - i * .13, 1.42], [.95 - i * .13, 1.54], [1.02 - i * .13, 1.54], [.94 - i * .13, 1.42]], i < 2 ? '#ff2a1c' : WHITE); });
      poly(g, [[2.5, -.32], [1.5, -.05], [1.5, .05], [2.5, .32]], '#d6201f');
    },
    ironclad(g, r) {
      g.fillStyle = grad(g, -2.4, 2.4, [[0, '#4a4e54'], [.5, '#7b8087'], [1, '#5b6067']]); g.fillRect(-2.5, -2, 5, 4); both(g, () => {
        const xs = [-2.5, -1.72, -1.0, -.2, .62, 1.34, 2.0, 2.5], ys = [0, .52, 1.12, 1.62, 2];
        for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const sh = (j % 2) * .22, x0 = xs[i] + sh, x1 = xs[i + 1] + sh, y0 = ys[j], y1 = ys[j + 1], c = r(); poly(g, [[x0, y0], [x1, y0], [x1 - .06, y1], [x0 - .06, y1]], c < .3 ? '#565b62' : c < .62 ? '#686d74' : c < .86 ? '#7d838a' : '#454a50'); line(g, [[x0, y0], [x1, y0], [x1 - .06, y1]], .03, '#202327'); line(g, [[x0 + .025, y0 + .03], [x1 - .03, y0 + .03]], .01, '#b9bec4'); for (const [a, b] of [[.07, .075], [x1 - x0 - .09, .075], [.03, y1 - y0 - .07], [x1 - x0 - .13, y1 - y0 - .07]]) { g.beginPath(); g.arc(x0 + a, y0 + b, .022, 0, PI2); g.fillStyle = '#2a2d31'; g.fill(); g.beginPath(); g.arc(x0 + a - .005, y0 + b - .006, .014, 0, PI2); g.fillStyle = '#c9ced3'; g.fill(); } }
        poly(g, [[1.38, 0], [1.98, 0], [1.76, 2], [1.16, 2]], '#b81a17'); for (let i = 0; i < 34; i++) { const x = 1.2 + r() * .72, y = r() * 1.95; poly(g, [[x, y], [x + .03 + r() * .16, y + .015], [x + .02 + r() * .1, y + .03 + r() * .05]], r() < .5 ? '#7b8087' : '#565b62'); }
        for (let i = 0; i < 90; i++) { const x = r() * 5 - 2.5, y = r() * 2, l = .06 + r() * .4; line(g, [[x, y], [x - l, y + (r() - .5) * .05]], .004 + r() * .006, r() < .6 ? '#d7dbdf66' : '#17191c77'); }
      });
      number(g, -.55, 1.02, '03', .46, WHITE); poly(g, [[-2.5, -.09], [1.36, -.09], [1.36, .09], [-2.5, .09]], '#b81a17');
    },
    nightshift(g, r) {
      g.fillStyle = grad(g, -2.4, 2.4, [[0, '#120c0d'], [.45, '#0c0d10'], [1, '#17181c']]); g.fillRect(-2.5, -2, 5, 4); g.lineCap = 'round'; both(g, () => {
        // Headlamps come one way, tail lamps go the other: a street with the shutter left open.
        for (let i = 0; i < 46; i++) { const red = i % 2, y0 = red ? 1.05 + r() * .55 : .3 + r() * .5, sw = red ? -.32 : .3, w = .004 + Math.pow(r(), 3) * .03, p = [], a = -2.5 + r() * 1.2, b = 2.5 - r() * .9; for (let x = a; x <= b; x += .08) { const t = (x + 2.5) / 5; p.push([x, y0 + sw * Math.sin(t * 3.2) + (y0 - (red ? 1.3 : .55)) * (t - .5) * -.9]); }
          line(g, p, w * 3.2, red ? '#ff1e1218' : '#ffd9a018'); line(g, p, w, red ? (r() < .7 ? '#ff2a1a' : '#ff7a5c') : (r() < .65 ? '#fff1d8' : '#ffc36a')); }
        for (let i = 0; i < 70; i++) { g.fillStyle = r() < .75 ? '#ffd58a' : '#ffffff'; const x = Math.floor(r() * 60) * .083 - 2.48, y = 1.76 + Math.floor(r() * 4) * .055; g.fillRect(x, y, .034, .026); } });
      poly(g, [[-2.5, -.035], [2.5, -.035], [2.5, .035], [-2.5, .035]], '#ff2a1a');
    },
    // ---- one for the end of each season (shared/market.js). Ice that grew from the nose, a lit train in the dark, dunes, something grown, and a jet.
    whiteout(g, r) {
      g.fillStyle = grad(g, -2.4, 2.4, [[0, '#0d1822'], [.34, '#1d3446'], [.62, '#5d8099'], [.82, '#c3d5e0'], [1, '#f2f7fa']]); g.fillRect(-2.5, -2, 5, 4);
      // Broken ice: flat plates, each lit from its own side, thinning out toward the tail.
      for (let i = 0; i < 210; i++) { const x = 2.5 - Math.pow(r(), 1.5) * 4.6, y = (r() - .5) * 4, t = (x + 2.5) / 5, s = .08 + r() * .34 * t, a = r() * PI2, p = Array.from({ length: 3 + (r() * 3 | 0) }, (_, k, n = 5) => [x + Math.cos(a + k / n * 7) * s * (.6 + r() * .8), y + Math.sin(a + k / n * 7) * s * (.4 + r() * .5)]); g.globalAlpha = .16 + r() * .3; poly(g, p, ['#ffffff', '#9fc0d4', '#4f7690', '#dfeaf1'][i % 4]); line(g, [p[0], p[1]], .008, '#ffffff'); } g.globalAlpha = 1;
      // Frost that grows the way it does on a window: a stem, branches at sixty degrees, and branches on those.
      g.lineCap = 'round'; const fern = (x, y, a, l, w, d) => { const X1 = x + Math.cos(a) * l, Y1 = y + Math.sin(a) * l; line(g, [[x, y], [X1, Y1]], w, d ? '#e9f3f9d0' : '#ffffff'); if (d > 2 || l < .05) return; const n = d ? 5 : 9; for (let i = 1; i < n; i++) { const t = i / n, q = l * (.46 - .1 * d) * (1 - t * .72) * (.8 + r() * .4); for (const s of [1, -1]) fern(x + Math.cos(a) * l * t, y + Math.sin(a) * l * t, a + s * 1.047, q, w * .62, d + 1); } };
      both(g, () => { for (const [x, y, a, l] of [[2.4, 1.28, 3.02, 1.9], [2.3, .42, 3.25, 1.5], [1.2, 1.95, 3.9, 1], [-.1, 1.98, 3.75, 1.05], [-1.5, 1.98, 3.95, .8], [.5, .5, 3.1, 1.3]]) fern(x, y, a + (r() - .5) * .1, l, .016, 0); poly(g, [[-2.5, 1.8], [2.5, 1.88], [2.5, 2], [-2.5, 2]], '#0b141c'); });
      spots(g, r, 120, .6, 0, 2, 1.9, .016, '#ffffff');
    },
    lasttrain(g, r) {
      bg(g, '#15171a'); both(g, () => {
        // Glazed station tiles, half of them gone dull.
        for (let j = 0; j < 9; j++) for (let i = -1; i < 24; i++) { const x = -2.5 + i * .22 + (j % 2) * .11, y = .1 + j * .1, k = r(); poly(g, [[x, y], [x + .208, y], [x + .208, y + .088], [x, y + .088]], k < .1 ? '#0c0d0f' : k < .5 ? '#22262a' : k < .86 ? '#2a2f34' : '#39404a'); }
        poly(g, [[-2.5, 0], [2.5, 0], [2.5, .07], [-2.5, .07]], '#f2c14a');
        // The train goes by: lit windows and doors, warm at the top.
        poly(g, [[-2.5, 1.06], [2.5, 1.06], [2.5, 1.66], [-2.5, 1.66]], '#0b0c0e'); for (let i = 0; i < 13; i++) { const x = -2.42 + i * .385, w = i % 4 === 2 ? .15 : .32; const q = g.createLinearGradient(0, 1.14, 0, 1.46); q.addColorStop(0, '#fff0c4'); q.addColorStop(.55, '#f6c765'); q.addColorStop(1, '#c07a24'); g.fillStyle = q; g.fillRect(x, 1.14, w, .32); g.fillStyle = '#0b0c0e'; g.fillRect(x + w * .48, 1.14, .012, .32); }
        g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = r() * 4.6 - 2.3, l = .5 + r() * 1.6; line(g, [[x, 1.5 + r() * .15], [x - l, 1.5 + r() * .15]], .004 + r() * .008, r() < .7 ? '#f6c76555' : '#ffffff44'); }
        for (let i = 0; i < 12; i++) poly(g, [[-2.5 + i * .44, 1.74], [-2.28 + i * .44, 1.74], [-2.4 + i * .44, 2], [-2.62 + i * .44, 2]], '#f2c14a');
        // The line map, with one stop left.
        line(g, [[2.3, .62], [1.5, .62], [1.2, .36], [-.4, .36], [-.75, .68], [-2.3, .68]], .05, '#f2c14a'); for (const [x, y] of [[1.9, .62], [1.05, .36], [.55, .36], [0, .36], [-1.1, .68], [-1.7, .68]]) { g.beginPath(); g.arc(x, y, .055, 0, PI2); g.fillStyle = '#0b0c0e'; g.fill(); g.lineWidth = .022; g.strokeStyle = '#f4f1e6'; g.stroke(); } });
    },
    mirage(g, r) {
      g.fillStyle = grad(g, -2.4, 2.4, [[0, '#2a1712'], [.3, '#6d3a20'], [.62, '#b9743a'], [.86, '#e6b673'], [1, '#f6dca6']]); g.fillRect(-2.5, -2, 5, 4); both(g, () => {
        // One dune behind the other. Each has a sharp crest: light on the side of the wind, dark on the other, and ripples in the light.
        for (let k = 0; k < 7; k++) { const y0 = .1 + k * .27, f = (x) => y0 + .15 * Math.sin(x * 1.15 + k * 2.1) + .06 * Math.sin(x * 2.7 + k * 4.4), top = [], low = []; for (let x = -2.5; x <= 2.51; x += .1) { top.push([x, f(x)]); low.unshift([x, f(x) + .07 + .16 * (.5 + .5 * Math.sin(x * 1.9 + k * 1.3))]); }
          poly(g, [...top, [2.5, 2], [-2.5, 2]], grad(g, -2.4, 2.4, [[0, ['#331c14', '#3d2217'][k % 2]], [.45, ['#8c4f28', '#9c5b2e'][k % 2]], [1, ['#d99f5b', '#e7b473'][k % 2]]])); poly(g, [...top, ...low], grad(g, -2.4, 2.4, [[0, '#1a0e0b'], [.5, '#55301b'], [1, '#9b6334']])); line(g, top, .012, '#ffe9c0aa');
          for (let i = 1; i < 5; i++) line(g, top.map(([x, y]) => [x, y + .2 + i * .022 + .012 * Math.sin(x * 9 + i)]), .005, '#4a2a1766'); }
        poly(g, [[-2.5, 1.82], [2.5, 1.88], [2.5, 2], [-2.5, 2]], '#1a0e0b'); });
      // The sun, cut in strips by the heat.
      for (let i = 0; i < 9; i++) { const y = -.4 + i * .1, h = Math.sqrt(Math.max(0, .18 - Math.pow(y + .04, 2))); g.fillStyle = '#fff3d2'; g.fillRect(1.25 - h + (i % 2) * .03, y, h * 2, .09 - i * .006); }
      for (let i = 0; i < 240; i++) { const x = r() * 5 - 2.5, y = r() * 4 - 2; line(g, [[x, y], [x - .05 - r() * .3, y]], .003 + r() * .005, r() < .6 ? '#ffe9c055' : '#2a171255'); }
    },
    xenoform(g, r) {
      g.fillStyle = grad(g, -2.4, 2.4, [[0, '#0d2a12'], [.4, '#1f6a22'], [.75, '#57c832'], [1, '#c9f77a']]); g.fillRect(-2.5, -2, 5, 4); const P = []; for (let n = 0; n < 2600 && P.length < 330; n++) { const x = r() * 5.6 - 2.8, y = r() * 4.6 - 2.3, t = (x + 2.5) / 5, d = .36 - .2 * t + .09 * Math.sin(x * 3.1 + Math.abs(y) * 4); if (P.every(([a, b]) => Math.hypot(a - x, b - y) > d)) P.push([x, y]); }
      // Cells pressed against each other: every one is cut back to the half way line to each neighbour, and the light comes through between.
      for (const [x, y] of P) { const N = P.map(([a, b]) => [a - x, b - y]).filter(([a, b]) => (a || b) && Math.hypot(a, b) < 1.1), ring = (k) => Array.from({ length: 22 }, (_, i) => { const a = i / 22 * PI2, c = Math.cos(a), s = Math.sin(a); let m = .6; for (const [u, v] of N) { const d = c * u + s * v; if (d > .01) m = Math.min(m, (u * u + v * v) / 2 / d); } return [x + c * m * k, y + s * m * k]; }), soft = (p, c) => { const n = p.length, h = (i) => [(p[i % n][0] + p[(i + 1) % n][0]) / 2, (p[i % n][1] + p[(i + 1) % n][1]) / 2]; g.beginPath(); g.moveTo(...h(0)); for (let i = 1; i <= n; i++) g.quadraticCurveTo(...p[i % n], ...h(i)); g.fillStyle = c; g.fill(); };
        const t = (x + 2.5) / 5, k = .97 - .1 * t + r() * .03, dim = r() < .5; soft(ring(k), '#0f2416'); soft(ring(k * .95), dim ? '#0a1312' : '#0e1a18'); for (let q = 0; q < 5; q++) soft(ring(k * (.8 - q * .15)).map(([a, b]) => [a + .008 * q, b - .006 * q]), ['#0e1917', '#121f1d', '#172826', '#1f3431', '#31504a'][q]); if (!dim) { g.beginPath(); g.ellipse(x + .05, y - .03, .022, .01, .6, 0, PI2); g.fillStyle = '#a9c9bd'; g.fill(); } }
      // A spine down the middle and three slits that could be eyes.
      for (let i = 0; i < 15; i++) { const x = -2.3 + i * .32; poly(g, [[x + .2, 0], [x, -.13], [x - .12, 0], [x, .13]], '#070d0c'); poly(g, [[x + .12, 0], [x, -.05], [x - .05, 0], [x, .05]], '#274039'); }
      both(g, () => { for (let i = 0; i < 3; i++) { const x = 1.95 - i * .3, y = .62 + i * .1; g.save(); g.translate(x, y); g.rotate(.5); g.beginPath(); g.ellipse(0, 0, .17, .06, 0, 0, PI2); g.fillStyle = '#050908'; g.fill(); g.beginPath(); g.ellipse(0, 0, .12, .028, 0, 0, PI2); g.fillStyle = '#d6ff8a'; g.fill(); g.restore(); } poly(g, [[-2.5, 1.86], [2.5, 1.9], [2.5, 2], [-2.5, 2]], '#070d0c'); });
    },
    afterburner(g, r) {
      bg(g, '#6d7782'); both(g, () => {
        poly(g, [[2.5, 0], [-.4, 0], [-1.2, .6], [-.2, 1.05], [2.5, .9]], '#59636e'); for (let i = 0; i < 46; i++) blob(g, r, r() * 5 - 2.5, r() * 2, .2 + r() * .4, .1 + r() * .2, r() < .5 ? '#7a848f22' : '#4b545e22');
        const seam = (p) => { line(g, p, .012, '#3a424b'); line(g, p.map(([x, y]) => [x + .008, y + .01]), .005, '#9aa5b0'); }; for (const x of [1.9, 1.1, .25, -.55, -1.15]) seam([[x, 0], [x - .1, .7], [x + .06, 1.3], [x, 2]]); for (const y of [.38, .92, 1.5]) seam([[2.5, y + .05], [.4, y], [-1.3, y + .04]]);
        for (let i = 0; i < 12; i++) { const x = -1.1 + r() * 3.3, y = .1 + r() * 1.6, w = .08 + r() * .16, h = .05 + r() * .09; g.lineWidth = .007; g.strokeStyle = '#3a424b'; g.strokeRect(x, y, w, h); for (const [a, b] of [[.012, .012], [w - .012, .012], [.012, h - .012], [w - .012, h - .012]]) { g.beginPath(); g.arc(x + a, y + b, .006, 0, PI2); g.fillStyle = '#b6c0ca'; g.fill(); } }
        poly(g, [[2.5, .62], [1.1, .7], [-.2, 1.14], [-1.05, 1.14], [-1.05, 1.24], [-.15, 1.24], [1.15, .8], [2.5, .74]], '#2b3138'); poly(g, [[2.5, 0], [1.75, 0], [1.9, .5], [2.5, .56]], '#20252b'); for (let i = 0; i < 4; i++) poly(g, [[.95 - i * .17, 1.56], [.87 - i * .17, 1.56], [.78 - i * .17, 1.72], [.86 - i * .17, 1.72]], '#dbe2e9');
        // The tail is bare metal that has been hot: straw, purple, blue, and then the flame itself.
        g.fillStyle = grad(g, -2.5, -1.05, [[0, '#2a2430'], [.3, '#3a4a78'], [.55, '#6b4a6e'], [.78, '#a5793f'], [1, '#a5793f00']]); g.fillRect(-2.5, 0, 1.5, 2); for (let i = 0; i < 7; i++) line(g, [[-1.28 - i * .17, 0], [-1.28 - i * .17, 2]], .01, '#1d1a22aa');
        g.lineCap = 'round'; for (const [n, l0, h, w, c] of [[90, 1.35, .21, .022, '#ff5a1430'], [80, 1.1, .15, .018, '#ff8a2a66'], [60, .85, .09, .014, '#ffc26a99'], [40, .55, .05, .012, '#fff2cfdd']]) for (let i = 0; i < n; i++) { const o = (r() + r() - 1) * h, l = l0 * (1 - Math.abs(o / h) * .7) * (.6 + r() * .4); line(g, [[-2.5, 1.3 + o], [-2.5 + l, 1.3 + o * .35]], w, c); }
        for (let i = 0; i < 60; i++) { const x = r() * 4.6 - 2, y = r() * 2, l = .1 + r() * .5; line(g, [[x, y], [x - l, y + .01]], .004 + r() * .005, '#323a4355'); }
        poly(g, [[-2.5, 1.84], [2.5, 1.9], [2.5, 2], [-2.5, 2]], '#2b3138'); poly(g, [[1.5, 1.2], [1.3, 1.1], [1.3, 1.3]], '#c8352c'); });
      for (const [q, w] of [[.27, .02], [.13, .05]]) { g.beginPath(); g.arc(1.3, 0, q, 0, PI2); g.lineWidth = w; g.strokeStyle = '#c3ccd6'; g.stroke(); }
    },
  };
  function sheet(id, size) { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.setTransform(size / 4.8, 0, 0, size / 3.8, size / 2, size / 2); let n = 7; for (const q of id) n = n * 31 + q.charCodeAt(0) | 0; ART[id](g, rng(n)); return c; }
  const made = new Map(), aniso = () => { try { return Math.min(8, R.capabilities.getMaxAnisotropy()); } catch (e) { return 1; } };
  /** The picture of a skin: full size for the player's own car, half for everybody else's. Drawn once, then kept. */
  function tex(id, full) { const k = id + (full ? 'F' : ''); let t = made.get(k); if (t) { made.delete(k); made.set(k, t); return t; }
    t = new X.CanvasTexture(sheet(id, full ? 1024 : 512)); t.flipY = false; t.anisotropy = aniso(); made.set(k, t);
    // Looking through the whole Market must not fill a phone's memory: the oldest ones go, and are drawn again if needed.
    const like = [...made.keys()].filter((q) => q.endsWith('F') === !!full), max = full ? 3 : 6; for (const q of like.slice(0, Math.max(0, like.length - max))) { made.get(q).dispose(); made.delete(q); }
    return t; }

  /** Skin on (or, with no id, off) for one car. U: its paint's switches; paints(f): calls f with each paint material. */
  function put(U, id, full, paints, lvl) {
    if (!U || !U.sk) return; U.my.value.set(0, 0, 0, 0); if (!MY.of(id)) U.myC.value.setRGB(0, 0, 0); const s = id && ART[id] && any(id); if (!s) { U.sk.value.set(0, 0, 0); return; }
    if (MY.of(id)) { lvl = lvl || MYTHIC.level(id); s.fx = [lvl > 4 ? .35 : 0, 0, 0]; if (lvl > 1) { const q = id + (lvl > 4 ? '5' : '') + '~'; U.myM.value = tex(q, full); U.my.value.set(...MYTHIC.beat(id, lvl)); } U.myC.value.setRGB(...s.hue); if (lvl > 4) id += '5'; }
    U.skM.value = tex(id, full); U.sk.value.set(1, s.fx[0], s.fx[1]); U.skS.value.set(s.fx[2] || 0); if (U.liv) U.liv.value = 0;
    if (paints) paints((m) => { [m.roughness, m.metalness, m.clearcoat] = s.fin; if (m.roughnessMap || m.metalnessMap) { m.roughnessMap = m.metalnessMap = null; } m.needsUpdate = true; });
  }
  // The lava skin and its like breathe: one shared number, moved a little each frame while such a skin is about.
  const beat = () => { LAB.SKT.value = .78 + .22 * Math.sin(performance.now() / 620); requestAnimationFrame(beat); }; beat();

  // ---- what the player owns
  const st = (() => { try { const s = JSON.parse(load('apex-skins') || '{}'); return { own: Array.isArray(s.own) ? s.own.filter((i) => D.of(i)) : [], fresh: Array.isArray(s.fresh) ? s.fresh.filter((i) => D.of(i)) : [] }; } catch (e) { return { own: [], fresh: [] }; } })();
  const keep = () => save('apex-skins', JSON.stringify(st)), own = (id) => MY.of(id) ? MYTHIC.lv(id) > 0 : st.own.includes(id), today = () => window.DAILY ? DAILY.dayOf(new Date()) : '';
  function add(id) { if (!D.of(id) || own(id)) return false; st.own.push(id); st.fresh.push(id); keep(); return true; }
  const seen = (id) => { if (!st.fresh.includes(id)) return; st.fresh = st.fresh.filter((i) => i !== id); keep(); };
  /** Pays for a skin. Says how many coins are missing, 0 when it is bought. */
  function buy(id) { const p = D.price(id, today()); if (!D.of(id) || own(id) || !D.of(id).price) return -1; const cur = D.of(id).cur; if (WALLET.have(cur) < p) return p - WALLET.have(cur); WALLET.take(cur, p, 'skin ' + id); add(id); return 0; }

  // ---- on the player's car. trying: a skin that is only being looked at; it never leaves the Vault or the Market
  let trying = null; const worn = () => any(cfg.Skin) && (D.of(cfg.Skin) || own(cfg.Skin)) && MY.fits(cfg.Skin, curCar) ? cfg.Skin : '', shown = () => trying == null ? worn() : trying;
  const redo = () => { for (const k of ['Paint', 'Finish', 'Livery']) apply(k); };
  function look(id) { if (trying === id) return; trying = id; redo(); }
  function wear(id) { trying = null; if (id) cfg.Skin = id; else delete cfg.Skin; seen(id); redo(); store(); }
  window.SKINS = { D, LIST: D.LIST, of: any, redo, ART, pen: { blob, pixels, camo, number, RED, WHITE, INK, rng, bg, grad, poly, line, both, decal, brush, spots, leaf }, own, add, buy, put, sheet, tex, seen, look, wear, worn, shown, today, st, get trying() { return trying; }, price: (id) => D.price(id, today()), deal: () => D.deal(today()) };
})();
