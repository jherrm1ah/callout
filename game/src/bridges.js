// The steel and the lamps of the bridges on the Riftfall island: towers with cables at the coast, an arch in the north, a frame of girders at the mill, and
// torn iron where the broken one ends. riftmap.js lays the deck and the parapets and puts these on; riftworld.js knows the rails a car runs along.
// Exposes window.BRIDGES {steel(deck, WD) and guides(list, WD) -> [[shape, colour], ...] for riftmap's model()}.
(() => {
  if (!window.THREE) return;
  const X = THREE, IRON = '#4e565c', PALE = '#8d959a', RUST = '#6e4a35', RED = '#8c3a2b', GREEN = '#46594f', DARK = '#2b2e31', CONC = '#9a948a', LAMP = '#fff0cf';
  const V0 = new X.Vector3(), V1 = new X.Vector3(), Z1 = new X.Vector3(0, 0, 1), M4 = new X.Matrix4(), UP = new X.Vector3(0, 1, 0);
  /** A straight bar from a to b, w wide and h high. */
  function bar(a, b, w, h = w) { V0.set(...a); V1.set(...b); const l = V0.distanceTo(V1), g = new X.BoxGeometry(w, h, l); M4.lookAt(V1, V0, Math.abs((V1.y - V0.y) / (l || 1)) > .9 ? Z1 : UP).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g.applyMatrix4(M4); }

  function steel(d, WD) {
    const L = [], X0 = d.ax === 'x', len = X0 ? d.x1 - d.x0 : d.z1 - d.z0, cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2, h = (m) => WD.deckY(d, X0 ? d.x0 + m : cx, X0 ? cz : d.z0 + m), at = (m, o, up) => { const y = h(Math.max(0, Math.min(len, m))) + up; return X0 ? [d.x0 + m, y, cz + o] : [cx + o, y, d.z0 + m]; }, put = (a, b, w, k, c) => { const up = Math.abs(b[1] - a[1]) > .9 * Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); L.push([up && X0 ? bar(a, b, k, w) : bar(a, b, w, k), c]); };      // w across the bridge, k along it or up
    const kind = d.gap ? 'broken' : d.id === 'coast bridge' ? 'cables' : d.id === 'north bridge' ? 'arch' : 'girders', paint = { broken: RUST, cables: PALE, arch: GREEN, girders: RED }[kind], step = 8, n = Math.round(len / step);
    for (const e of [-1, 1]) {
      // A handrail on the parapet, girders under the slab
      for (let k = 0; k < n; k++) { const a = k * step, b = a + step; if (d.gap && WD.hash(k, e + 5) < .3) continue; put(at(a, e * 8.22, 1.52), at(b, e * 8.22, 1.52), .09, .09, paint); put(at(a, e * 8.22, 1.28), at(b, e * 8.22, 1.28), .05, .05, paint); }
      for (let m = 0; m <= len + .1; m += step / 2) put(at(m, e * 8.22, 1.02), at(m, e * 8.22, 1.54), .07, .07, paint);
      for (const o of [2.6, 7]) for (let k = 0; k < n; k += 2) put(at(k * step, e * o, -2.15), at(Math.min(len, (k + 2) * step), e * o, -2.15), .5, 1.1, kind === 'broken' ? RUST : IRON);
      // Lamps, left and right in turn
      for (let m = e > 0 ? 14 : 30; m < len - 6; m += 32) { if (d.gap && WD.hash(m, 3) < .4) { put(at(m, e * 8.24, 1), at(m + 1, e * 8.6, 2.6), .1, .1, DARK); continue; } put(at(m, e * 8.24, 1), at(m, e * 8.24, 7.4), .16, .16, DARK); put(at(m, e * 8.24, 7.35), at(m, e * 6.3, 7.75), .1, .1, DARK); put(at(m, e * 6.9, 7.6), at(m, e * 6, 7.78), .34, .12, DARK); if (!d.gap) put(at(m, e * 6.8, 7.52), at(m, e * 6.1, 7.68), .24, .05, LAMP); }
    }
    for (let m = 20; m < len - 4; m += 40) { put(at(m, -7.9, .055), at(m, 7.9, .055), .34, .03, DARK); put(at(m, -8, -2), at(m, 8, -2), .5, .8, kind === 'broken' ? RUST : IRON); }
    // A block of stone at each end of the parapet, with stripes for whoever comes along the edge
    for (const [m, e2] of [[0, -1], [len, 1]]) { if (d.gap === e2) continue; for (const e of [-1, 1]) { put(at(m - e2 * 1.9, e * 8.35, .7), at(m - e2 * .1, e * 8.35, .7), .66, 2.6, CONC); for (let k = 0; k < 3; k++) put(at(m - e2 * .1, e * 8.35 - .24, 1.1 + k * .3), at(m - e2 * .1, e * 8.35 + .24, 1.26 + k * .3), .05, .13, k % 2 ? '#e8e2d2' : '#a62c20'); } }

    if (kind === 'cables') for (const t of [.27, .73]) {
      const m = t * len, H = 27; for (const e of [-1, 1]) {
        put(at(m, e * 9.7, -16), at(m, e * 9.5, 9), 1.7, 2.3, CONC); put(at(m, e * 9.5, 9), at(m, e * 8.6, H), 1.35, 1.8, '#a7a198'); put(at(m, e * 8.6, H), at(m, e * 8.6, H + 1.2), .8, .8, '#a62c20');
        for (const s of [-1, 1]) for (let k = 1; k <= 6; k++) { const q = m + s * k * 8.6; if (q < 0 || q > len) continue; put(at(m, e * 8.75, H - 1 - (6 - k) * 1.5), [...at(q, e * 8.5, 1.05)], .11, .11, '#c9cdd0'); }
      }
      for (const y of [9, H - 3]) put(at(m, -9.2, y), at(m, 9.2, y), 1.1, 1.3, '#a7a198'); put(at(m, -9.6, -2.7), at(m, 9.6, -2.7), 1.6, 1.5, CONC);
    }
    if (kind === 'arch') { const a0 = 30, a1 = len - 30, N = 16, y = (k) => { const t = k / N * 2 - 1; return 1 + 17.5 * (1 - t * t); }, m = (k) => a0 + (a1 - a0) * k / N;
      for (const e of [-1, 1]) for (let k = 0; k < N; k++) { put(at(m(k), e * 8.9, y(k)), at(m(k + 1), e * 8.9, y(k + 1)), .62, .85, GREEN); if (k) put(at(m(k), e * 8.9, y(k)), at(m(k), e * 8.55, .4), .16, .16, GREEN); if (k > 0 && k < N - 1) put(at(m(k), e * 8.75, 1.1), at(m(k + 1), e * 8.9, y(k + 1)), .07, .07, '#6d7d74'); }
      for (let k = 3; k <= N - 3; k++) { put(at(m(k), -8.9, y(k)), at(m(k), 8.9, y(k)), .34, .4, GREEN); if (k < N - 3) for (const e of [-1, 1]) put(at(m(k), e * 8.8, y(k)), at(m(k + 1), -e * 8.8, y(k + 1)), .16, .16, GREEN); } for (const e of [-1, 1]) for (const q of [a0, a1]) put(at(q, e * 8.9, -3), at(q, e * 8.9, 1.6), 1.3, 1.6, CONC); }
    if (kind === 'girders') { const N = 20, a0 = 24, a1 = len - 24, m = (k) => a0 + (a1 - a0) * k / N, H = 6.6; for (const e of [-1, 1]) { const o = e * 8.95; put(at(m(1), o, H), at(m(N - 1), o, H), .42, .5, RED); put(at(m(0), o, -.6), at(m(N), o, -.6), .42, .6, RED); put(at(m(0), o, -.4), at(m(1), o, H), .4, .46, RED); put(at(m(N), o, -.4), at(m(N - 1), o, H), .4, .46, RED); for (let k = 1; k < N; k++) { put(at(m(k), o, -.4), at(m(k), o, H), .24, .3, RED); if (k < N - 1) put(at(m(k + k % 2), o, -.4), at(m(k + 1 - k % 2), o, H), .2, .26, RED); } }
      for (let k = 1; k < N; k += 2) { put(at(m(k), -8.95, H + .1), at(m(k), 8.95, H + .1), .26, .4, RED); } }
    if (kind === 'broken') { // iron sticks out of the torn slab; a board that came too late
      const m = d.gap > 0 ? len : 0, s = d.gap; for (let k = 0; k < 22; k++) { const o = -7.8 + k * .74, l = .5 + 1.5 * WD.hash(k, 7), a = at(m, o, -.35 - (k % 2) * .9), b = [...a]; b[X0 ? 0 : 2] += s * l; b[1] += -.7 * WD.hash(k, 9) * l; b[X0 ? 2 : 0] += (WD.hash(k, 4) - .5) * .5; put(a, b, .06, .06, RUST); }
      for (let k = 0; k < 9; k++) { const o = -7 + k * 1.75, l = .3 + .9 * WD.hash(k, 21), a = at(m, o, -.9), b = [...a]; b[X0 ? 0 : 2] += s * l; put(a, b, 1.1 + WD.hash(k, 2) * .6, .5 + .7 * WD.hash(k, 5), '#77716a'); } }
    return L;
  }

  /** The guard rails that lead onto the bridges: a steel band on posts, its end turned down into the ground. */
  function guides(list) {
    const L = []; for (const g of list) { const a = [g.ax, g.ay, g.az], b = [g.bx, g.by, g.bz], y = (p, u) => [p[0], p[1] + u, p[2]], e = g.last ? .3 : .74; L.push([bar(y(a, .82), y(b, e + .08), .06, .13), '#a9afb3'], [bar(y(a, .62), y(b, e - .12), .06, .13), '#a9afb3'], [bar(y(a, .72), y(b, e - .02), .03, .1), '#6f767b']);
      for (const t of g.last ? [0, .45, .9] : [0, .33, .66]) { const p = [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t), u = .84 + (e - .74) * t; L.push([bar(y(p, -.5), y(p, u), .11, .16), '#5d6468'], [bar(y(p, u), y(p, u + .1), .1, .1), '#d8452c']); } }
    return L;
  }
  window.BRIDGES = { steel, guides };
})();
