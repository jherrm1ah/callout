// The emblems of the six Riftfall ranks (names in shared/riftsim.js), drawn as cut metal and stone: every shape is a few
// flat facets, the left half is the right half mirrored and lit a little brighter. Exposes window.RIFTRANK.
(() => {
  // Each colour family runs from the darkest facet to the brightest.
  const C = {
    bronze: ['#2f1608', '#5a2f12', '#8a4e20', '#b87434', '#e3a860'], ember: ['#7a2404', '#c44a06', '#f5820f', '#ffb347', '#fff0c4'],
    silver: ['#2b323b', '#566272', '#8a98a8', '#bfcad6', '#f4f8fc'], ice: ['#3f6a8c', '#6fa3c8', '#a9d2ee', '#d9f0ff', '#ffffff'],
    gold: ['#4d2f06', '#8a5a10', '#c68f22', '#efc452', '#fff0b0'], teal: ['#04262e', '#0a4d5a', '#138697', '#35c6d6', '#b4f6fb'],
    violet: ['#4a1f86', '#7a3fc4', '#ad78ec', '#dcc0ff', '#ffffff'], rose: ['#6a0f8a', '#a824c4', '#e050f0', '#f7a8ff', '#ffffff'],
    indigo: ['#160f4a', '#2c1f94', '#4a35d8', '#7f6cff', '#cfc8ff'], night: ['#0f0720', '#241041', '#42206f', '#6b3aa8', '#a873ea'],
  };
  const f = (n) => +n.toFixed(1), pt = (p) => p.map(([x, y]) => f(x) + ' ' + f(y)).join('L');
  const Q = (c, tone, ...p) => [p, c, tone];
  /** A feather or blade from (x0,y0) to its tip, w wide at the root, with a ridge along the middle. */
  const blade = (c, x0, y0, x1, y1, w, t = 2) => { const d = Math.hypot(x1 - x0, y1 - y0), nx = (y1 - y0) / d * w, ny = -(x1 - x0) / d * w, mx = x0 + (x1 - x0) * .42, my = y0 + (y1 - y0) * .42; return [Q(c, t + 1, [x0 + nx, y0 + ny], [mx + nx * .95, my + ny * .95], [x1, y1], [x0, y0]), Q(c, t - 1, [x0 - nx, y0 - ny], [mx - nx * .8, my - ny * .8], [x1, y1], [x0, y0])]; };
  /** A cut stone: w and h are half its size. */
  const gem = (c, y, w, h, k = .45) => [Q(c, 2, [0, y - h], [w, y], [w * k, y], [0, y - h * k]), Q(c, 1, [0, y + h], [w, y], [w * k, y], [0, y + h * k]), Q(c, 3, [0, y - h * k], [w * k, y], [0, y + h * k])];
  /** A plate given by its right-hand outline from top to bottom: a bright rim and a darker field inside it. */
  const plate = (rim, field, o, k, cy, t = 2) => { const I = o.map(([x, y]) => [x * k, cy + (y - cy) * k]), out = []; for (let i = 0; i + 1 < o.length; i++) out.push(Q(rim, Math.max(0, t + 1 - Math.round(i * 2.4 / (o.length - 1))), o[i], o[i + 1], I[i + 1], I[i])); out.push(Q(field, 1, ...I)); return out; };
  const star = (c, y, r, s) => { const o = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 8, q = i % 2 ? r * s : i % 4 ? r * .72 : r; o.push([Math.max(0, Math.cos(a) * q), y + Math.sin(a) * q]); } const out = []; for (let i = 0; i < 8; i++) out.push(Q(c, i % 2 ? 2 : 4, o[i], o[i + 1], [0, y])); return out; };
  const ART = [
    () => [...blade('bronze', 12, 4, 47, -30, 7), ...blade('bronze', 12, 11, 42, -12, 6, 1), ...blade('bronze', 11, 18, 33, 4, 5), ...plate('bronze', 'bronze', [[0, -27], [20, -16], [22, 8], [13, 24], [0, 40]], .74, 2), ...plate('bronze', 'bronze', [[0, -15], [11, -8], [11, 9], [0, 17]], .8, 1, 1), ...gem('ember', 1, 7, 12.5)],
    () => [...blade('silver', 17, 18, 38, -36, 6), ...blade('silver', 17, 24, 43, -12, 5, 1), ...blade('silver', 14, 31, 37, 8, 4.5), ...plate('silver', 'silver', [[0, -28], [23, -21], [22, 8], [13, 27], [0, 42]], .78, 3), ...plate('silver', 'ice', [[0, -48], [6, -37], [4, -28], [0, -24]], .4, -36, 3), ...gem('ice', 3, 13, 23, .4)],
    () => [...blade('gold', 13, 2, 49, -28, 8), ...blade('gold', 13, 13, 44, -6, 6, 1), ...blade('gold', 11, 24, 35, 13, 5), ...plate('gold', 'gold', [[0, -44], [27, -2], [0, 44]], .78, -1, 2), ...gem('ember', -1, 17, 28, .28), Q('gold', 4, [0, -29], [5, -8], [0, -1])],
    () => [...blade('teal', 30, 0, 50, 0, 3.4, 3), ...plate('teal', 'teal', [[0, -48], [8, -37], [30, -13], [41, 0], [30, 13], [8, 37], [0, 48]], .8, 0, 3), Q('teal', 0, [0, -31], [28, 0], [0, 31]), Q('teal', 4, [0, -20], [5, -13], [0, -7]), Q('teal', 4, [0, -7], [14, 13], [8, 13], [0, 2]), Q('teal', 3, [9, -7], [23, 9], [19, 13], [16, 13]), Q('teal', 2, [0, 5], [5, 13], [0, 13])],
    () => [...blade('violet', 8, -8, 20, -47, 6, 2), ...blade('violet', 13, 0, 50, -31, 10, 3), ...blade('violet', 13, 12, 44, -4, 7, 2), ...blade('violet', 11, 20, 34, 27, 6, 1), ...plate('violet', 'violet', [[0, -38], [13, -20], [27, 0], [13, 22], [0, 44]], .74, 1, 3), ...plate('violet', 'rose', [[0, -22], [15, 0], [0, 24]], .78, 1, 3), ...gem('rose', 1, 9, 16, .42)],
    () => [...blade('indigo', 15, 14, 39, -45, 6, 3), ...blade('indigo', 16, 20, 49, -29, 6, 2), ...blade('indigo', 15, 26, 49, -10, 5.5, 3), ...blade('indigo', 13, 32, 42, 9, 5, 2), ...blade('gold', 13, 30, 33, -10, 5, 2), Q('indigo', 2, [0, -34], [9, -40], [23, -33], [23, -6], [0, -6]), Q('indigo', 3, [0, -34], [9, -40], [23, -33], [12, -31]), ...plate('gold', 'indigo', [[0, -26], [15, -20], [22, -2], [16, 20], [0, 46]], .8, 0, 3), Q('indigo', 0, [0, -21], [12, -16], [17, -2], [13, 14], [0, 28]), ...star('violet', -1, 17, .36), ...gem('gold', 36, 4.500, 7)],
    () => [...blade('night', 8, 6, 36, -34, 9, 2), ...blade('night', 12, 12, 49, -11, 9, 3), ...blade('night', 14, 18, 47, 11, 7, 1), ...plate('night', 'night', [[0, -48], [11, -17], [27, -4], [25, 17], [0, 45]], .8, 2, 3), Q('night', 3, [0, -40], [7, -14], [0, -2]), Q('gold', 3, [0, 11], [21, -7], [19, 2], [0, 21]), Q('gold', 4, [0, -14], [4, -3], [0, 7]), Q('gold', 2, [0, 21], [19, 2], [15, 9], [0, 25]), Q('night', 4, [0, 28], [9, 20], [0, 38])],
  ];
  ART.splice(5, 1);      // six ranks
  const memo = [];
  /** The emblem of rank i as a picture, `px` high (any CSS length). */
  function emblem(i, px = 28) {
    i = Math.max(0, Math.min(ART.length - 1, i | 0)); if (!memo[i]) { const side = (up) => ART[i]().map(([p, c, t]) => { const q = C[c][Math.max(0, Math.min(4, t + up))]; return `<path d="M${pt(p.map(([x, y]) => [up ? -x : x, y]))}Z" fill="${q}" stroke="${q}" stroke-width=".5"/>`; }); const a = side(0), b = side(1); memo[i] = a.map((s, k) => s + b[k]).join(''); }
    const s = typeof px === 'number' ? px + 'px' : px; return `<svg viewBox="-51 -51 102 102" style="width:${s};height:${s};flex:none;display:inline-block;vertical-align:middle;filter:drop-shadow(0 1px 1.5px #000a)" aria-hidden="true">${memo[i]}</svg>`;
  }
  window.RIFTRANK = { emblem, N: ART.length };
})();
