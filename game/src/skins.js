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
  function buy(id) { const p = D.price(id, today()); if (!D.of(id) || own(id) || !D.of(id).price) return -1; if (credits < p) return p - credits; WALLET.take('coins', p, 'skin ' + id); add(id); return 0; }

  // ---- on the player's car. trying: a skin that is only being looked at; it never leaves the Vault or the Market
  let trying = null; const worn = () => any(cfg.Skin) && (D.of(cfg.Skin) || own(cfg.Skin)) && MY.fits(cfg.Skin, curCar) ? cfg.Skin : '', shown = () => trying == null ? worn() : trying;
  const redo = () => { for (const k of ['Paint', 'Finish', 'Livery']) apply(k); };
  function look(id) { if (trying === id) return; trying = id; redo(); }
  function wear(id) { trying = null; if (id) cfg.Skin = id; else delete cfg.Skin; seen(id); redo(); store(); }
  window.SKINS = { D, LIST: D.LIST, of: any, redo, ART, pen: { RED, WHITE, INK, rng, bg, grad, poly, line, both, decal, brush, spots, leaf }, own, add, buy, put, sheet, tex, seen, look, wear, worn, shown, today, st, get trying() { return trying; }, price: (id) => D.price(id, today()), deal: () => D.deal(today()) };
})();
