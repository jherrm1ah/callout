// The artwork of the eighteen skins that come with the seasons besides the last one of each pass: three a season, drawn like the others (skins.js,
// where the measures are explained), from things that belong to it: radio, ice, railways, sand, what came from above, and aircraft.
(() => {
  if (!window.SKINS) return; const { blob, pixels, camo, rng, bg, grad, poly, line, both, decal, brush, spots } = SKINS.pen, ART = SKINS.ART, PI2 = Math.PI * 2;
  const sill = (g, c, y = 1.82) => poly(g, [[-2.5, y], [2.5, y + .05], [2.5, 2], [-2.5, 2]], c), wash = (g, s) => { g.fillStyle = grad(g, -2.4, 2.4, s); g.fillRect(-2.5, -2, 5, 4); };
  const word = (g, x, y, t, size, ink, font = '900') => decal(g, x, y, () => { g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.scale(.01, .01); g.font = `${font} ${size * 100}px Inter,system-ui,sans-serif`; g.fillText(t, 0, 0); });
  /** Wear: fine scratches from the front, where stones hit. */
  const worn = (g, r, n, c) => { for (let i = 0; i < n; i++) { const x = 2.5 - Math.pow(r(), 1.7) * 5, y = r() * 4 - 2; line(g, [[x, y], [x - .03 - r() * .16, y + (r() - .5) * .01]], .002 + r() * .005, c); } };
  Object.assign(ART, {
    // ---- Open Line
    static(g, r) {
      bg(g, '#131417'); for (let y = -2; y < 2; y += .018) { const e = .5 + .5 * Math.sin(y * 7 + 1.3 * Math.sin(y * 3)); for (let x = -2.5; x < 2.5;) { const l = .02 + r() * r() * .7, on = r() < .12 + .5 * e * (.3 + .7 * (x + 2.5) / 5); if (on) { g.fillStyle = ['#3a3d43', '#55595f', '#8a8e94', '#c9ccd0'][Math.floor(r() * r() * 4)]; g.fillRect(x, y, l, .011); } x += l + r() * .2; } }
      both(g, () => { for (const [y, h] of [[1.18, .05], [1.27, .014], [.44, .02]]) { for (let x = -2.5; x < 2.5;) { const l = .1 + r() * .9; g.fillStyle = '#c2271f'; g.fillRect(x, y + (r() - .5) * .01, l, h); x += l + r() * .12; } } sill(g, '#0a0b0c'); });
    },
    broadcast(g, r) {
      wash(g, [[0, '#2c0706'], [.5, '#6d110d'], [1, '#9c1b14']]); both(g, () => {
        for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(-1.36, 1.54, .46 + i * .165, 0, PI2); g.lineWidth = .03 + .045 * (1 - i / 26); g.strokeStyle = i % 2 ? '#1d0605b0' : '#d8443433'; g.stroke(); }
        // A lattice mast lying along the flank.
        for (let i = 0; i < 17; i++) { const x = 2.3 - i * .24, h = .035 + i * .006, x2 = x - .24, h2 = h + .006; line(g, [[x, 1.2 - h], [x2, 1.2 + h2]], .009, '#f0e4dc'); line(g, [[x, 1.2 + h], [x2, 1.2 - h2]], .009, '#f0e4dc'); line(g, [[x, 1.2 - h], [x, 1.2 + h]], .007, '#f0e4dc'); }
        line(g, [[2.42, 1.17], [-2.5, 1.06]], .016, '#f0e4dc'); line(g, [[2.42, 1.23], [-2.5, 1.34]], .016, '#f0e4dc'); sill(g, '#140403'); });
      worn(g, r, 120, '#f0e4dc22');
    },
    frequency(g, r) {
      wash(g, [[0, '#0b0c0f'], [.55, '#1b1d22'], [1, '#31343b']]); both(g, () => {
        for (let k = 0; k < 15; k++) { const y0 = .22 + k * .105, p = []; for (let x = -2.5; x <= 2.51; x += .02) { const e = Math.exp(-Math.pow((x - .25 + .25 * Math.sin(k)) / 1.05, 2)), a = e * (.15 + .1 * Math.sin(k * 2.3)) * Math.abs(Math.sin(x * 9 + k * 1.7) * Math.sin(x * 23 + k) + .5 * Math.sin(x * 41 + k * 3)); p.push([x, y0 - a]); } poly(g, [...p, [2.5, y0 + .2], [-2.5, y0 + .2]], k < 8 ? '#101115' : '#0c0d10'); line(g, p, .0075, k === 9 ? '#ff6a3c' : k > 6 && k < 12 ? '#e9482f' : '#c9ccd2'); } sill(g, '#08090b'); });
    },
    // ---- Cold Front
    blackice(g, r) {
      wash(g, [[0, '#060a0f'], [.6, '#0e1a25'], [1, '#1c3345']]); for (let i = 0; i < 70; i++) blob(g, r, r() * 5 - 2.5, r() * 4 - 2, .3 + r() * .5, .15 + r() * .3, r() < .5 ? '#2a4a6018' : '#00000028');
      const crack = (x, y, a, n, w, d) => { const p = [[x, y]]; for (let i = 0; i < n; i++) { a += (r() - .5) * .5; x += Math.cos(a) * .12; y += Math.sin(a) * .12; p.push([x, y]); if (d < 3 && r() < .22) crack(x, y, a + (r() < .5 ? .8 : -.8), n * .6 | 0, w * .55, d + 1); } line(g, p.map(([u, v]) => [u + .012, v + .014]), w * 3.2, '#6fb0d41f'); line(g, p, w, d ? '#b9dcec' : '#eef8fd'); };
      g.lineJoin = 'round'; both(g, () => { crack(2.3, 1.1, 3.05, 30, .011, 0); crack(1.2, .2, 2.7, 18, .008, 0); crack(.2, 1.8, 3.9, 14, .008, 1); crack(-.6, .7, 3.3, 14, .007, 1); sill(g, '#05080c'); }); spots(g, r, 160, 0, 0, 2.5, 2, .012, '#cfe6f280');
    },
    icebreaker(g, r) {
      bg(g, '#14283c'); for (let i = 0; i < 40; i++) blob(g, r, r() * 5 - 2.5, r() * 4 - 2, .2 + r() * .4, .1 + r() * .2, '#1d374f55'); both(g, () => {
        const p = [[-2.5, 1.5]]; for (let x = -2.4; x < 2.5; x += .07 + r() * .16) p.push([x, 1.34 - .1 * (x + 2.4) / 4.8 + (r() - .5) * .16]); p.push([2.5, 1.16]); poly(g, [...p, [2.5, 2], [-2.5, 2]], '#e6eef3'); for (let i = 0; i < 60; i++) { const x = r() * 5 - 2.5, y = 1.42 + r() * .5, s = .04 + r() * .15; poly(g, [[x, y], [x + s, y - s * .4], [x + s * 1.5, y + s * .3], [x + s * .4, y + s * .6]], ['#c4d6e1', '#ffffff', '#aac4d3'][i % 3]); }
        line(g, [[-2.5, 1.06], [2.5, .9]], .05, '#b8271f'); line(g, [[-2.5, 1.115], [2.5, .955]], .012, '#e6eef3'); for (const x of [-2.2, -1.5, -.7, .2, 1, 1.8]) { line(g, [[x, 0], [x, 1]], .006, '#0c1a29'); line(g, [[x + .01, 0], [x + .01, 1]], .003, '#33526f'); } sill(g, '#0c1926', 1.86); });
      for (let i = 0; i < 6; i++) word(g, 2.05 - i * .1, 1.1 - i * .085, String(9 - i), .07, '#dbe6ee', '800'); word(g, -.1, .97, 'NORTHBOUND', .15, '#dbe6ee', '800'); worn(g, r, 200, '#dbe6ee30');
    },
    northwind(g, r) {
      wash(g, [[0, '#070a18'], [.5, '#0c1a2e'], [1, '#12334a']]); g.globalCompositeOperation = 'lighter'; both(g, () => {
        // Northern light: curtains that hang from a folded line, brightest at their lower edge.
        for (const [y0, h, c, q] of [[1.32, .95, [40, 200, 150], 1], [.72, .6, [70, 120, 220], 2.1], [1.6, .55, [120, 70, 190], 3.4]]) for (let x = -2.5; x < 2.5; x += .012) { const y = y0 + .16 * Math.sin(x * 1.5 + q) + .06 * Math.sin(x * 4.3 + q * 2), l = h * (.45 + .55 * Math.abs(Math.sin(x * 2.2 + q) * Math.cos(x * 7.7 + q))), k = .16 + .2 * Math.abs(Math.sin(x * 13 + q)), w = g.createLinearGradient(0, y - l, 0, y); w.addColorStop(0, `rgba(${c},0)`); w.addColorStop(.8, `rgba(${c},${k})`); w.addColorStop(1, `rgba(${c.map((v) => Math.min(255, v + 90))},${k * 1.5})`); g.fillStyle = w; g.fillRect(x, y - l, .0125, l); } });
      g.globalCompositeOperation = 'source-over'; spots(g, r, 260, 0, 0, 2.6, 2, .009, '#ffffff'); both(g, () => { const p = [[-2.5, 1.74]]; for (let x = -2.4; x < 2.5; x += .1) p.push([x, 1.72 - .1 * Math.abs(Math.sin(x * 2.1) * Math.sin(x * 5.3))]); poly(g, [...p, [2.5, 1.74], [2.5, 2], [-2.5, 2]], '#04070d'); });
    },
    // ---- Deep Station
    platform(g, r) {
      bg(g, '#cfc8b6'); const tw = .17, th = .085; for (let j = -24; j < 24; j++) for (let i = -16; i < 16; i++) { const x = i * tw + (j & 1) * tw / 2, y = j * th, k = r(); g.fillStyle = k < .06 ? '#a39b87' : k < .3 ? '#d9d3c3' : k < .5 ? '#c6bea9' : '#d2cbb9'; g.fillRect(x + .004, y + .004, tw - .008, th - .008); g.fillStyle = '#ffffff40'; g.fillRect(x + .01, y + .009, tw - .03, .006); }
      both(g, () => { g.fillStyle = '#1f3a34'; g.fillRect(-2.5, 1.02, 5, .24); g.fillStyle = '#b98a2c'; g.fillRect(-2.5, .985, 5, .018); g.fillRect(-2.5, 1.277, 5, .018); for (let i = 0; i < 26; i++) { const x = r() * 5 - 2.5; const q = g.createLinearGradient(0, 1.2, 0, 2); q.addColorStop(0, '#2b251a00'); q.addColorStop(1, '#2b251a70'); g.fillStyle = q; g.fillRect(x, 1.3, .03 + r() * .2, .7); } sill(g, '#23211c', 1.78); });
      word(g, .05, .76, 'PLATFORM 2', .17, '#efe9da', '800'); worn(g, r, 140, '#3a342855');
    },
    thirdrail(g, r) {
      wash(g, [[0, '#101113'], [.6, '#1e2023'], [1, '#2c2f33']]); for (let i = 0; i < 300; i++) { const y = r() * 4 - 2, x = r() * 5 - 2.5; line(g, [[x, y], [x + .4 + r(), y]], .002 + r() * .004, r() < .5 ? '#ffffff0c' : '#00000030'); }
      both(g, () => { g.save(); poly(g, [[-2.5, 1.46], [2.5, 1.62], [2.5, 2], [-2.5, 2]]); g.clip(); g.fillStyle = '#d79a12'; g.fillRect(-2.5, 1.4, 5, .6); for (let i = -4; i < 30; i++) poly(g, [[-2.5 + i * .24, 2], [-2.38 + i * .24, 2], [-2.03 + i * .24, 1.4], [-2.15 + i * .24, 1.4]], '#121316'); g.restore(); line(g, [[-2.5, 1.445], [2.5, 1.605]], .02, '#d79a12'); line(g, [[-2.5, .36], [2.5, .3]], .03, '#8d9298'); line(g, [[-2.5, .375], [2.5, .315]], .008, '#e4e8ec'); for (let x = -2.4; x < 2.5; x += .3) { g.fillStyle = '#5a5e64'; g.fillRect(x, .28, .07, .12); } });
      spots(g, r, 200, -1.4, 0, 1.2, 1.9, .012, '#d79a1270'); word(g, .05, .93, 'DANGER 750 V', .12, '#d79a12', '800'); worn(g, r, 260, '#9a9ea530');
    },
    nightline(g, r) {
      wash(g, [[0, '#070b18'], [1, '#14203c']]); both(g, () => {
        // The map of a railway: lines that only run level or at forty-five degrees, and stations where they meet.
        const L = [['#d33a2c', [[-2.5, 1.5], [-1.9, 1.5], [-1.5, 1.1], [-.2, 1.1], [.2, .7], [2.5, .7]]], ['#e0ac2b', [[-2.5, .9], [-1.3, .9], [-.7, 1.5], [1, 1.5], [1.4, 1.1], [2.5, 1.1]]], ['#3f9fd0', [[-2.5, .3], [-.9, .3], [-.1, 1.1], [1.2, 1.1], [1.9, .4], [2.5, .4]]], ['#4fae78', [[-2.5, 1.22], [-1.1, 1.22], [-.1, .22], [2.5, .22]]], ['#c9ccd6', [[-2.5, .6], [.1, .6], [.9, 1.4], [2.5, 1.4]]]];
        g.lineJoin = 'round'; for (const [c, p] of L) { line(g, p, .07, '#05080f'); line(g, p, .042, c); } for (const [c, p] of L) for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], n = Math.max(1, Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / .36)); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; g.beginPath(); g.arc(x, y, .024, 0, PI2); g.fillStyle = '#fff'; g.fill(); g.lineWidth = .01; g.strokeStyle = '#05080f'; g.stroke(); } }
        for (const [x, y] of [[-.1, 1.1], [1.2, 1.1], [-1.22, .98], [.5, 1]]) { g.beginPath(); g.arc(x, y, .05, 0, PI2); g.fillStyle = '#fff'; g.fill(); g.lineWidth = .018; g.strokeStyle = '#05080f'; g.stroke(); } sill(g, '#04060c', 1.8); });
    },
    // ---- Dead Desert
    dustrunner(g, r) {
      bg(g, '#a98b5f'); camo(g, r, 70, .5, ['#9b7d52', '#b6996c', '#8c7048']); both(g, () => { poly(g, [[2.5, .55], [-.4, .55], [-1.5, 1.25], [-2.5, 1.25], [-2.5, 1.02], [-1.6, 1.02], [-.5, .33], [2.5, .33]], '#3a2c1c'); poly(g, [[2.5, .64], [-.35, .64], [-1.45, 1.34], [-2.5, 1.34], [-2.5, 1.29], [-1.48, 1.29], [-.38, .59], [2.5, .59]], '#b5451f');
        const q = g.createLinearGradient(0, 1.1, 0, 2); q.addColorStop(0, '#d3b98800'); q.addColorStop(.7, '#d3b988c0'); q.addColorStop(1, '#d9c296'); g.fillStyle = q; g.fillRect(-2.5, 1.1, 5, .9); for (const x of [-1.36, 1.36]) for (let i = 0; i < 90; i++) { const a = -Math.PI * r(), d = .45 + r() * r() * .5; g.beginPath(); g.arc(x - .1 + Math.cos(a) * d * 1.3, 1.56 + Math.sin(a) * d, .008 + r() * .03, 0, PI2); g.fillStyle = r() < .5 ? '#e0cb9f90' : '#6b523460'; g.fill(); } });
      word(g, .12, .6, '41', .34, '#efe3c8', 'italic 900'); worn(g, r, 420, '#3a2c1c50');
    },
    saltflat(g, r) {
      wash(g, [[0, '#b9ab97'], [.5, '#ddd5c8'], [1, '#f3efe8']]); const P = []; for (let n = 0; n < 2200 && P.length < 210; n++) { const x = r() * 5.6 - 2.8, y = r() * 4.6 - 2.3; if (P.every(([a, b]) => Math.hypot(a - x, b - y) > .24)) P.push([x, y]); }
      // Plates of dried salt with raised, paler edges.
      for (const [x, y] of P) { const N = P.map(([a, b]) => [a - x, b - y]).filter(([a, b]) => (a || b) && Math.hypot(a, b) < .9), ring = (k) => Array.from({ length: 26 }, (_, i) => { const a = i / 26 * PI2, c = Math.cos(a), s = Math.sin(a); let m = .5; for (const [u, v] of N) { const d = c * u + s * v; if (d > .01) m = Math.min(m, (u * u + v * v) / 2 / d); } return [x + c * m * k, y + s * m * k]; }), t = (x + 2.5) / 5; poly(g, ring(.985), '#8f7f69'); poly(g, ring(.95), t > .5 ? '#fbf8f3' : '#e9e1d4'); poly(g, ring(.84), ['#ddd4c6', '#d6ccbc', '#e3dbce'][P.indexOf(P.find((q) => q[0] === x)) % 3]); }
      both(g, () => { line(g, [[-2.5, 1.2], [2.5, 1.05]], .035, '#9a3f1e'); line(g, [[-2.5, 1.25], [2.5, 1.1]], .01, '#9a3f1e'); sill(g, '#4b3a2c', 1.76); }); worn(g, r, 160, '#6b574040');
    },
    sundown(g, r) {
      both(g, () => { const q = g.createLinearGradient(0, 0, 0, 1.9); [[0, '#1c1530'], [.28, '#4a2345'], [.52, '#a33e3a'], [.68, '#dd7a33'], [.8, '#f4bd62'], [1, '#f4bd62']].forEach(([a, c]) => q.addColorStop(a, c)); g.fillStyle = q; g.fillRect(-2.5, 0, 5, 2); for (let i = 0; i < 60; i++) { const x = r() * 5 - 2.5, y = .4 + r() * .9, l = .2 + r() * 1.1; g.beginPath(); g.ellipse(x, y, l, .008 + r() * .02, 0, 0, PI2); g.fillStyle = r() < .5 ? '#f9d08a30' : '#3a1b3838'; g.fill(); }
        g.beginPath(); g.arc(.15, 1.44, .25, 0, PI2); g.fillStyle = '#ffe9b0'; g.fill(); const M = (y0, h, c, s) => { const p = [[-2.5, y0]]; let x = -2.5; while (x < 2.5) { const w = .2 + r() * .5, a = h * (.3 + r() * .7); p.push([x + .05 * s, y0 - a], [x + w, y0 - a + .01], [x + w + .06, y0 - .03]); x += w + .12 + r() * .35; } poly(g, [...p, [2.6, y0], [2.6, 2], [-2.5, 2]], c); }; M(1.56, .2, '#8a3a2c', 1); M(1.66, .16, '#4a1f22', 1); M(1.78, .1, '#1d0f16', 1); });
    },
    // ---- Invasion
    firstcontact(g, r) {
      wash(g, [[0, '#0a0d0b'], [1, '#1a221c']]); both(g, () => { const ring = (x, y, d, w, c) => { g.beginPath(); g.arc(x, y, d, 0, PI2); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }, dot = (x, y, d, c) => { g.beginPath(); g.arc(x, y, d, 0, PI2); g.fillStyle = c; g.fill(); }, G = '#8fdc6a', D = '#48693c';
        // A sign pressed into a field: circles on a spiral, shrinking as they go out.
        const sign = (x, y, k) => { ring(x, y, .52 * k, .012, D); ring(x, y, .46 * k, .03 * k, G); dot(x, y, .13 * k, G); for (let a = 0; a < 3; a++) for (let i = 0; i < 9; i++) { const t = a / 3 * PI2 + i * .31, d = (.2 + i * .062) * k; dot(x + Math.cos(t) * d, y + Math.sin(t) * d, (.045 - i * .0038) * k, i % 2 ? D : G); } }; sign(.1, 1.18, .82); sign(-1.7, .55, .62); sign(1.55, .42, .5); line(g, [[2.5, 1.18], [.6, 1.18]], .012, D); line(g, [[-.35, 1.18], [-2.5, 1.18]], .012, D); for (let i = 0; i < 20; i++) dot(-2.4 + i * .25, 1.62, .012, D); sill(g, '#050705'); });
    },
    hivemind(g, r) {
      wash(g, [[0, '#14180a'], [.5, '#333c12'], [1, '#7b8a24']]); const s = .125; for (let j = -19; j < 19; j++) for (let i = -14; i < 14; i++) { const x = i * s * 1.732 + (j & 1) * s * .866, y = j * s * 1.5, t = (x + 2.5) / 5, k = .93 - .16 * r(), p = (q, o = 0) => Array.from({ length: 6 }, (_, n) => [x + o + Math.cos(n / 6 * PI2 + .5236) * s * q, y - o + Math.sin(n / 6 * PI2 + .5236) * s * q]); poly(g, p(k), '#12150a'); const lit = r() < .06 + .24 * t; poly(g, p(k * .84), lit ? '#a8b83a' : '#20260f'); poly(g, p(k * .6, .006), lit ? '#e4ef8a' : '#2f3817'); if (!lit) poly(g, p(k * .32, .01), '#465322'); }
      both(g, () => sill(g, '#0a0c05'));
    },
    resistance(g, r) {
      bg(g, '#4c5040'); camo(g, r, 60, .6, ['#43473a', '#565b49', '#3b3f33']); both(g, () => { brush(g, r, 2.3, .95, -1.6, 1.28, .34, '#d8d6cb', .05); brush(g, r, 1.1, .1, -2.2, .5, .22, '#1a1b17', -.05); for (const x of [-2.1, -1.95, -1.8, -1.65]) line(g, [[x, .78], [x - .03, .98]], .022, '#d8d6cb'); line(g, [[-2.2, .96], [-1.55, .8]], .022, '#d8d6cb'); for (let i = 0; i < 15; i++) { const x = r() * 3 - 1.8, y = 1.2 + r() * .1; line(g, [[x, y], [x + .004, y + .05 + r() * .25]], .006 + r() * .008, '#d8d6cb'); } sill(g, '#24261f'); });
      word(g, .1, .72, 'STILL HERE', .27, '#a3281d', '900'); spots(g, r, 150, .4, 0, 1.9, 1.8, .018, '#a3281d90'); worn(g, r, 420, '#8f927f70');
    },
    // ---- Iron Sky
    recon(g, r) {
      bg(g, '#7d858d'); both(g, () => { for (let i = 0; i < 20; i++) blob(g, r, r() * 5 - 2.5, r() * 1.25, .3 + r() * .5, .15 + r() * .26, '#59616a'); const q = g.createLinearGradient(0, 1.15, 0, 1.5); q.addColorStop(0, '#aab3bb00'); q.addColorStop(1, '#aab3bb'); g.fillStyle = q; g.fillRect(-2.5, 1.15, 5, .9);
        for (const x of [-1.9, -1, -.2, .7, 1.7]) { line(g, [[x, 0], [x - .05, 2]], .007, '#4a5159'); line(g, [[x + .009, 0], [x - .041, 2]], .003, '#b9c1c8'); } line(g, [[-2.5, .8], [2.5, .7]], .006, '#4a5159'); for (const x of [-1.45, .25]) { g.lineWidth = .008; g.strokeStyle = '#4a5159'; g.strokeRect(x, .25, .34, .22); } poly(g, [[2.5, .78], [2.05, .84], [2.5, .92]], '#3c424a'); sill(g, '#3a4047'); });
      word(g, .12, .84, 'RC 207', .15, '#4a5159', '800'); word(g, -1.75, .98, 'NO STEP', .05, '#3c424a', '700'); worn(g, r, 320, '#cdd4da45');
    },
    squadron(g, r) {
      wash(g, [[0, '#8b939b'], [.5, '#b5bcc3'], [1, '#cdd3d8']]); for (let i = 0; i < 500; i++) { const x = r() * 5 - 2.5, y = r() * 4 - 2; line(g, [[x, y], [x + .1 + r() * .7, y]], .002 + r() * .004, r() < .5 ? '#ffffff2e' : '#5b646d2e'); }
      both(g, () => { const seam = (a, b) => { line(g, [a, b], .008, '#5b646d'); const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .05); for (let i = 0; i <= n; i++) { g.beginPath(); g.arc(a[0] + (b[0] - a[0]) * i / n + .022, a[1] + (b[1] - a[1]) * i / n + .022, .0052, 0, PI2); g.fillStyle = '#727b84'; g.fill(); } }; for (const x of [-2, -1.2, -.4, .5, 1.3]) seam([x, 0], [x, 2]); seam([-2.5, .55], [1.7, .55]); seam([-2.5, 1.35], [1.7, 1.35]);
        for (let i = 0; i < 6; i++) for (let j = 0; j < 14; j++) { g.fillStyle = (i + j) % 2 ? '#15171a' : '#d8a21c'; g.fillRect(1.72 + i * .14, j * .145, .142, .147); } g.fillStyle = '#15171a'; g.fillRect(1.68, 0, .04, 2); poly(g, [[-2.5, .9], [-1.75, .9], [-1.95, 1.3], [-2.5, 1.3]], '#a3281d'); sill(g, '#4d555d', 1.84); });
      decal(g, .1, .84, () => { g.fillStyle = '#1b2c47'; g.beginPath(); g.arc(0, 0, .17, 0, PI2); g.fill(); g.fillRect(-.36, -.05, .72, .1); g.fillStyle = '#eef1f4'; g.beginPath(); g.arc(0, 0, .135, 0, PI2); g.fill(); g.fillStyle = '#d8a21c'; poly(g, [[0, .1], [-.095, -.06], [.095, -.06]], '#1b2c47'); }); worn(g, r, 160, '#5b646d60');
    },
    airspace(g, r) {
      pixels(g, r, .1, ['#1e2f45', '#2f4863', '#54718d', '#84a0b8', '#b6c9d8'], .55); both(g, () => { g.globalAlpha = .5; for (const [x, y, n] of [[-.9, .6, 7], [1.1, 1.2, 6]]) for (let k = 1; k <= n; k++) { const p = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * PI2, d = k * .13 * (1 + .16 * Math.sin(a * 3 + x) + .09 * Math.sin(a * 5 + k * .4)); p.push([x + Math.cos(a) * d * 1.4, y + Math.sin(a) * d]); } line(g, p, k % 3 ? .005 : .01, '#e8f0f6'); } g.globalAlpha = 1; line(g, [[-2.5, 1.05], [.4, 1.05], [.9, .6], [2.5, .6]], .018, '#d8552c'); for (let i = 0; i < 9; i++) line(g, [[-2.3 + i * .3, 1.02], [-2.3 + i * .3, 1.08]], .012, '#d8552c'); sill(g, '#14202f'); });
      word(g, .1, .58, 'FL 350', .12, '#e8f0f6', '800');
    },
  });
})();
