// Bodies made of curves: a row of cross-sections with a smooth skin over them, for the city's traffic (street.js) and the police
// helicopter (chopper.js). Every piece ends up in one mesh, and every face takes its picture from the side it looks at.
// Exposes window.LOFT {curve, round, half, make}.
(() => {
  if (typeof THREE === 'undefined') return;
  const X = THREE;
  /** A smooth line through [place, value] points that never swings past them. */
  function curve(k) {
    k = k.slice().sort((a, b) => a[0] - b[0]); const n = k.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((k[i + 1][1] - k[i][1]) / (k[i + 1][0] - k[i][0]));
    m.push(d[0]); for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); m.push(d[n - 2]);
    return (z) => { if (z <= k[0][0]) return k[0][1]; if (z >= k[n - 1][0]) return k[n - 1][1]; let i = 0; while (z > k[i + 1][0]) i++; const h = k[i + 1][0] - k[i][0], t = (z - k[i][0]) / h, u = t * t, w = u * t; return (2 * w - 3 * u + 1) * k[i][1] + (w - 2 * u + t) * h * m[i] + (3 * u - 2 * w) * k[i + 1][1] + (w - u) * h * m[i + 1]; };
  }
  /** Points of the right half of a cross-section, from the middle of the floor to the middle of the roof, rounded: per points a span. */
  function round(p, per) {
    if (per < 2) return p.slice(); const out = [], n = p.length, at = (i) => i < 0 ? [-p[-i][0], p[-i][1]] : i >= n ? [-p[2 * n - 2 - i][0], p[2 * n - 2 - i][1]] : p[i];
    for (let i = 0; i < n - 1; i++) for (let s = 0; s < per; s++) { const t = s / per, a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2); out.push([0, 1].map((q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + e[q]) * t * t * t))); } out.push(p[n - 1].slice()); return out;
  }
  /** The other half as well: a whole ring. */
  const half = (p) => p.concat(p.slice(1, -1).reverse().map((v) => [-v[0], v[1]]));
  /** Collects pieces. extra(v, tag) gives three more numbers for a corner (street.js: where the wheel is). */
  function make(extra) {
    const V = [], N = [], U = [], E = [], a = new X.Vector3(), b = new X.Vector3(), c = new X.Vector3(), mid = new X.Vector3();
    const put = (p, n, uv, tag) => { V.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); U.push(uv[0], uv[1]); if (extra) E.push(...extra(p, tag)); };
    const pic = (map, f, c) => { const r = map(f, c); return typeof r === 'function' ? r : () => r; };      // a map may also name one spot for the whole piece
    const K = {
      /** rings: rows of [x, y, z], all as long. map(n, centre) tells which picture a face takes: a function from a point to its place in it. crisp: folded, not smooth. */
      skin(rings, map, tag, crisp) {
        const R = rings.length, M = rings[0].length, F = [], Q = rings.map((r) => r.map(() => [0, 0, 0])); let top = [0, 0], turn = 1; rings.forEach((r, i) => r.forEach((v, j) => { if (v[1] > rings[top[0]][top[1]][1]) top = [i, j]; }));
        for (let i = 0; i < R - 1; i++) for (let j = 0; j < M; j++) { const j1 = (j + 1) % M; for (const t of [[[i, j], [i, j1], [i + 1, j]], [[i, j1], [i + 1, j1], [i + 1, j]]]) { const [p, q, r] = t.map(([u, w]) => rings[u][w]); a.fromArray(p); b.fromArray(q).sub(a); c.fromArray(r).sub(a); b.cross(c); if (b.lengthSq() < 1e-14) continue; const n = [b.x, b.y, b.z]; F.push([t, n]); for (const [u, w] of t) for (let k = 0; k < 3; k++) Q[u][w][k] += n[k]; } }
        if (Q[top[0]][top[1]][1] < 0) turn = -1; for (const r of Q) for (const n of r) { const l = Math.hypot(...n) * turn || 1; for (let k = 0; k < 3; k++) n[k] /= l; }
        for (const [t, n] of F) { const l = Math.hypot(...n) * turn, f = n.map((q) => q / l), P = t.map(([u, w]) => rings[u][w]); mid.set(0, 0, 0); for (const p of P) mid.add(a.fromArray(p)); mid.multiplyScalar(1 / 3); const uv = pic(map, f, mid); (turn < 0 ? [0, 2, 1] : [0, 1, 2]).forEach((q) => put(P[q], crisp ? f : Q[t[q][0]][t[q][1]], uv(P[q]), tag)); }
        return K;
      },
      /** A ready shape (a box, a tube), with the picture as above. */
      add(geo, map, tag) { const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i += 3) { const f = [0, 1, 2].map((k) => (n.array[i * 3 + k] + n.array[i * 3 + 3 + k] + n.array[i * 3 + 6 + k]) / 3), P = [0, 1, 2].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]); mid.set(0, 0, 0); for (const q of P) mid.add(a.fromArray(q)); mid.multiplyScalar(1 / 3); const uv = pic(map, f, mid); P.forEach((q, k) => put(q, [n.getX(i + k), n.getY(i + k), n.getZ(i + k)], uv(q), tag)); } g.dispose(); return K; },
      done() { const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new X.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(U, 2)); if (extra) g.setAttribute('aA', new X.Float32BufferAttribute(E, 3)); return g; },
    }; return K;
  }
  window.LOFT = { curve, round, half, make };
})();
