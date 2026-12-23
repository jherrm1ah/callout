// Draws the middle line of a track from a list of straights {s: metres} and bends {a: degrees, r: radius}; a < 0 turns left (+x at the
// start). Two straights are marked u: their length is worked out so that the lap closes. Used by track-layouts.js.
const THREE = require('../game/vendor/three.min.js');

/** Walk the list from (x, z), looking along h. */
function run(spec, x, z, h, step = 40) {
  const pts = [[x, z]], marks = []; let d = 0; const go = (dir, l) => { x += Math.sin(dir) * l; z += Math.cos(dir) * l; d += l; pts.push([x, z]); };
  for (const g of spec) {
    marks.push(d);
    if (g.s != null) { const n = Math.max(1, Math.round(g.s / step)); for (let k = 0; k < n; k++) go(h, g.s / n); continue; }
    const A = g.a * Math.PI / 180, l = Math.abs(A) * g.r, n = Math.max(3, Math.round(l / 12)); for (let k = 1; k <= n; k++) go(h - A / n * (k - .5), l / n); h -= A;
  }
  return { pts, x, z, h, d, marks };
}
/** Give the two straights marked u the lengths that end the lap at (ex, ez). */
function close(spec, x, z, h, ex, ez) {
  const u = spec.map((g, i) => g.u ? i : -1).filter((i) => i >= 0); if (u.length !== 2) throw new Error('two straights must be marked u');
  spec = spec.map((g) => ({ ...g })); const r = run(spec, x, z, h), H = []; for (const g of spec) { H.push(h); if (g.a != null) h -= g.a * Math.PI / 180; }
  const gx = ex - r.x, gz = ez - r.z, a = [Math.sin(H[u[0]]), Math.cos(H[u[0]])], b = [Math.sin(H[u[1]]), Math.cos(H[u[1]])], det = a[0] * b[1] - a[1] * b[0];
  spec[u[0]].s += (gx * b[1] - gz * b[0]) / det; spec[u[1]].s += (a[0] * gz - a[1] * gx) / det; return spec;
}
/** A smooth line through [part of the lap, height] pairs that ends as it begins. */
function height(X, Y, u) {
  const n = X.length, y = (j) => Y[(j + n) % n]; let i = 0; while (i < n - 1 && X[i + 1] <= u) i++;
  const x1 = X[i], x2 = X[(i + 1) % n] + (i === n - 1 ? 1 : 0), x0 = X[(i - 1 + n) % n] - (i === 0 ? 1 : 0), x3 = X[(i + 2) % n] + (i >= n - 2 ? 1 : 0), t = (u - x1) / (x2 - x1);
  const m1 = (y(i + 1) - y(i - 1)) / (x2 - x0) * (x2 - x1), m2 = (y(i + 2) - y(i)) / (x3 - x1) * (x2 - x1);
  return y(i) * (1 + 2 * t) * (1 - t) ** 2 + m1 * t * (1 - t) ** 2 + y(i + 1) * t * t * (3 - 2 * t) + m2 * t * t * (t - 1);
}
/** The points of a whole lap: [x, y, z]. `before` is how far the first point lies before the start line. */
function lap(spec, before, heights) {
  const r = run(close(spec, 0, -before, 0, 0, -before), 0, -before, 0), P = r.pts.slice(0, -1), X = heights.map((e) => e[0]), Y = heights.map((e) => e[1]); let d = 0;
  return P.map((p, i) => { if (i) d += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); return [+p[0].toFixed(1), +height(X, Y, d / r.d).toFixed(2), +p[1].toFixed(1)]; });
}
/** What matters for driving: length, tightest bend, how close two parts of the road come, steepest slope. */
function check(pts) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true); c.arcLengthDivisions = 1200;
  const len = c.getLength(), N = Math.max(700, Math.round(len / 4.3)), S = [], D = [], m = len / N; for (let k = 0; k < N; k++) { S.push(c.getPointAt(k / N)); D.push(c.getTangentAt(k / N).setY(0).normalize()); }
  let radius = 1e9, slope = 0, apart = 1e9;
  for (let k = 0; k < N; k++) { const b = D[(k + 3) % N]; radius = Math.min(radius, 3 * m / Math.max(1e-5, Math.acos(Math.min(1, D[k].x * b.x + D[k].z * b.z)))); slope = Math.max(slope, Math.abs(S[(k + 3) % N].y - S[k].y) / (3 * m)); }
  for (let i = 0; i < N; i += 2) for (let j = i + 2; j < N; j += 2) if (Math.min(j - i, N - j + i) * m >= 190) apart = Math.min(apart, Math.hypot(S[i].x - S[j].x, S[i].z - S[j].z));
  return { length: +len.toFixed(1), samples: N, radius: Math.round(radius), apart: Math.round(apart), slope: +(slope * 100).toFixed(1) };
}
module.exports = { run, close, lap, check };
