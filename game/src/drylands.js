// What grows in the deserts: tall ribbed cactuses with arms, flat-topped thorn trees and dead ones, all from numbers. Used by the Dry Sea on the Riftfall
// island (riftmap.js) and by the rock road (valley.js). Every plant is one metre tall and stands on (0, 0, 0): whoever plants it says how big it gets.
// Exposes window.DRYLANDS {saguaro(which, near), thorn(which), dead() -> shapes, art() -> the picture they share, shadow() -> their outlines, kind(x, z)}.
(() => {
  if (!window.THREE) return;
  const X = THREE, TAU = Math.PI * 2, hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, lin = (c) => new X.Color(c).convertSRGBToLinear(), mix = (a, b, t) => a + (b - a) * t;
  const RIDGE = lin('#7b875a'), GROOVE = lin('#3b4a2c'), OLD = lin('#80704f'), YOUNG = lin('#94a062'), BARK = lin('#6f5a44'), LIMB = lin('#8a7355'), BONE = lin('#a3937c'), WEAK = lin('#7d6c57'), tone = new X.Color();

  /** Collects round limbs and flat bunches of leaves into one shape. */
  function maker() {
    const V = [], N = [], U = [], C = [], I = [];
    const api = {
      /** A limb along the points [x, y, z, r]. sides: how round; ribs: every other point round it lies deeper (0: none); paint(t, deep) sets tone. */
      limb(path, sides, ribs, u, paint, v0 = 0, v1 = 1) {
        const P = path.map((p) => new X.Vector3(p[0], p[1], p[2])), T = P.map((p, i) => P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize()), a = new X.Vector3(1, 0, 0); if (Math.abs(T[0].x) > .9) a.set(0, 0, 1); a.addScaledVector(T[0], -a.dot(T[0])).normalize();
        const n = ribs ? ribs * 2 : sides, base = V.length / 3, b = new X.Vector3(), o = new X.Vector3(); let len = 0; const S = P.map((p, i) => len += i ? p.distanceTo(P[i - 1]) : 0);
        P.forEach((p, i) => { a.addScaledVector(T[i], -a.dot(T[i])).normalize(); b.crossVectors(T[i], a); const r = path[i][3], lean = i ? (path[i - 1][3] - path[Math.min(P.length - 1, i + 1)][3]) / Math.max(.001, S[Math.min(P.length - 1, i + 1)] - S[i - 1]) : 0;
          for (let j = 0; j <= n; j++) { const q = j / n * TAU, deep = ribs && j % 2 ? 1 : 0, k = r * (deep ? .8 : 1); o.set(0, 0, 0).addScaledVector(a, Math.cos(q)).addScaledVector(b, Math.sin(q)); V.push(p.x + o.x * k, p.y + o.y * k, p.z + o.z * k); o.addScaledVector(T[i], Math.max(-1, Math.min(2.5, lean))).normalize(); N.push(o.x, o.y, o.z); U.push(ribs ? deep ? u[1] : u[0] : mix(u[0], u[1], j % 2), mix(v0, v1, S[i] / len)); paint(S[i] / len, deep, p.y); C.push(tone.r, tone.g, tone.b); } });
        for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const c = base + i * (n + 1) + j, d = c + n + 1; I.push(c, c + 1, d, c + 1, d + 1, d); } return api;
      },
      /** A flat bunch: middle, two half edges, the part of the picture [u0, v0, u1, v1], light at its foot and its top. */
      leaf(m, e, f, r, lo, hi) { const k = V.length / 3; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = m[0] + e[0] * s + f[0] * t, y = m[1] + e[1] * s + f[1] * t, z = m[2] + e[2] * s + f[2] * t; V.push(x, y, z); const l = Math.hypot(x, .9, z); N.push(x / l, .9 / l, z / l); U.push(s < 0 ? r[0] : r[2], t < 0 ? r[1] : r[3]); const c = t < 0 ? lo : hi; C.push(c * .98, c, c * .82); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); return api; },
      geo() { const g = new X.BufferGeometry(); for (const [n, a, s] of [['position', V, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(n, new X.Float32BufferAttribute(a, s)); g.setIndex(I); return g; },
    }; return api;
  }

  /** The round end of an arm or a trunk: a few more points, ever narrower. */
  const dome = (p, d, r, n) => Array.from({ length: n }, (_, k) => { const a = (k + 1) / n * Math.PI / 2, s = Math.sin(a) * r * 1.15; return [p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s, Math.max(.002, Math.cos(a) * r)]; });
  // The arms of the three kinds: which way, how high they leave, how far out, how high they end, how thick.
  const ARMS = [[[.3, .4, .2, .82, .046], [3.5, .5, .17, .78, .042]], [[1, .33, .19, .7, .044], [2.9, .46, .18, .95, .05], [4.9, .55, .15, .8, .036]], [[2.2, .52, .15, .74, .038]]];
  function saguaro(which = 0, near = true) {
    const m = maker(), skin = (t, deep, y) => { tone.copy(deep ? GROOVE : RIDGE); if (!near) tone.lerp(GROOVE, .4); tone.lerp(OLD, Math.max(0, .55 - y * 4)).lerp(YOUNG, Math.max(0, y - .72) * .9); }, u = [.004, .12], ends = near ? 4 : 2;
    const trunk = [[0, -.05, 0, .064], [0, .12, 0, .067], [.004, .34, .002, .076], [.006, .58, 0, .078], [.004, .8, .003, .07], [0, .92, 0, .062]]; m.limb(trunk.concat(dome([0, .92, 0], [0, 1, 0], .062, ends)), 6, near ? 11 : 0, u, skin);
    for (const [a, y, out, top, r] of ARMS[which % ARMS.length]) { const s = Math.sin(a), c = Math.cos(a), k = near ? [[.03, 0, .7], [.55, -.012, .95], [.86, .012, 1.02], [1, .06, 1.05], [1.02, .14, 1.05]] : [[.03, 0, .8], [.8, 0, 1], [1, .08, 1]], P = k.map(([o, h, w]) => [s * out * o, y + h, c * out * o, r * w]); P.push([s * out * 1.03, mix(y + .14, top, .6), c * out * 1.03, r * 1.04], [s * out * 1.02, top - r, c * out * 1.02, r * .9]); m.limb(P.concat(dome([s * out * 1.02, top - r, c * out * 1.02], [0, 1, 0], r * .9, ends - 1)), 5, near ? 7 : 0, u, skin, 0, .6); }
    return m.geo();
  }
  const wood = (lo, hi) => (t) => { tone.copy(lo).lerp(hi, t); }, WOOD = [.14, .24], SIDE = [.26, .76, .99, .99], TOP = [.26, .27, .74, .74];
  /** A thorn tree: a leaning trunk that forks low, and a wide flat crown in layers. */
  function thorn(which = 0) {
    const m = maker(), R = (k) => hash(k + which * 31, 7 + which), F = [(R(1) - .5) * .12, .34, (R(2) - .5) * .12]; m.limb([[0, -.05, 0, .045], [F[0] * .3, .15, F[2] * .3, .033], [...F, .028]], 6, 0, WOOD, wood(BARK, BARK));
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + R(k + 5) * 1.1, d = .24 + .1 * R(k + 9), B = [F[0] + Math.sin(a) * d * .55, .56 + .06 * R(k + 12), F[2] + Math.cos(a) * d * .55]; m.limb([[...F, .025], B.concat(.016)], 5, 0, WOOD, wood(BARK, LIMB));
      for (let j = 0; j < 2; j++) { const b = a + (j ? .55 : -.6) + (R(k * 2 + j + 20) - .5) * .4, o = d * (1.25 + .5 * R(k * 3 + j + 30)), E = [F[0] + Math.sin(b) * o, .8 + .11 * R(k * 5 + j + 40), F[2] + Math.cos(b) * o]; m.limb([B.concat(.014), E.concat(.005)], 4, 0, WOOD, wood(BARK, LIMB)); crown(E, .25 + .06 * R(k + j * 7 + 50), b); } }
    crown([F[0], .95, F[2]], .3, which); return m.geo();
    function crown(E, w, a) { for (let j = 0; j < 3; j++) { const q = a + j * Math.PI / 3, s = Math.sin(q) * w, c = Math.cos(q) * w; m.leaf([E[0], E[1] + .02, E[2]], [s, 0, c], [0, .075, 0], j % 2 ? SIDE : [SIDE[2], SIDE[1], SIDE[0], SIDE[3]], .5, 1.05); } const s = Math.sin(a) * w * .95, c = Math.cos(a) * w * .95; m.leaf([E[0], E[1] + .03, E[2]], [s, .012, c], [c, -.012, -s], TOP, .95, 1.05); }
  }
  /** A tree that died long ago: bleached wood, bare twigs. */
  function dead() {
    const m = maker(), R = (k) => hash(k, 91); const grow = (p, d, l, r, n, k) => { const b = [p[0] + d[0] * l * .5 + (R(k) - .5) * l * .22, p[1] + d[1] * l * .5, p[2] + d[2] * l * .5 + (R(k + 1) - .5) * l * .22], e = [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l]; m.limb([p.concat(r), b.concat(r * .8), e.concat(n ? r * .6 : .002)], n > 1 ? 6 : n ? 4 : 3, 0, WOOD, wood(n > 1 ? WEAK : BONE, BONE)); if (!n) return; const c = n > 1 ? 4 : 3; for (let j = 0; j < c; j++) { const a = j / c * TAU + R(k + j + 3) * 1.4, up = .5 + .6 * R(k + j + 9), s = 1 / Math.hypot(1, up), at = j % 2 ? b : e; grow(at, [d[0] * .4 + Math.sin(a) * s * .9, up * s, d[2] * .4 + Math.cos(a) * s * .9], l * (.5 + .22 * R(k + j + 14)), r * .5, n - 1, k * 5 + j * 11 + 1); } };
    grow([0, -.04, 0], [.08, 1, .03], .5, .05, 2, 3); return m.geo();
  }

  let pic = null, dark = null;
  /** One picture for all of them: the skin of a cactus with its thorns, bark, and two bunches of small leaves with gaps between. */
  function art() {
    if (pic) return pic; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = (k) => hash(k, 17), W = 512;
    { const q = g.createLinearGradient(0, 0, 64, 0); q.addColorStop(0, '#ffffff'); q.addColorStop(.5, '#e2e2e2'); q.addColorStop(1, '#a4a4a4'); g.fillStyle = q; g.fillRect(0, 0, 66, W); for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(${r(k) < .5 ? '40,40,30' : '255,250,225'},.10)`; g.fillRect(r(k + 300) * 60, r(k + 600) * W, 3 + r(k) * 8, 2 + r(k + 9) * 12); } for (let k = 0; k < 40; k++) { const y = (k + .5) * W / 40; g.fillStyle = 'rgba(70,55,35,.75)'; g.beginPath(); g.arc(0, y, 6, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,246,214,.95)'; g.lineWidth = 1.3; for (let j = 0; j < 7; j++) { const a = -1.3 + j * .43; g.beginPath(); g.moveTo(0, y); g.lineTo(Math.cos(a) * 17, y + Math.sin(a) * 9); g.stroke(); } } }
    { g.fillStyle = '#d9d9d9'; g.fillRect(66, 0, 64, W); for (let k = 0; k < 420; k++) { g.fillStyle = r(k + 50) < .6 ? `rgba(30,22,14,${.12 + .25 * r(k)})` : 'rgba(255,248,232,.28)'; g.fillRect(66 + r(k + 11) * 62, r(k + 700) * W, 1 + r(k) * 2.4, 12 + r(k + 5) * 46); } }
    // The bunches: thin twigs, then many small leaves, darker below and inside.
    g.save(); g.beginPath(); g.rect(131, 0, 381, W); g.clip(); g.clearRect(131, 0, 381, W); const leaf = (x, y, s, l) => { g.fillStyle = `hsl(${58 + r(x * 3 + y) * 26},${13 + r(y) * 13}%,${l}%)`; g.beginPath(); g.ellipse(x, y, s, s * .5, r(x + y * 7) * 3, 0, TAU); g.fill(); };
    const cx = 320, cy = 64; g.strokeStyle = '#5d4c39'; g.lineWidth = 2.4; for (let k = 0; k < 16; k++) { const a = -Math.PI * (k + .5) / 16; g.beginPath(); g.moveTo(cx, 118); g.quadraticCurveTo(cx + Math.cos(a) * 70, 96, cx + Math.cos(a) * 172, 84 + Math.sin(a) * 52); g.stroke(); }
    for (let k = 0; k < 1900; k++) { const u = r(k) * 2 - 1, top = cy - 46 * Math.sqrt(1 - u * u) - 4 * Math.sin(u * 19), low = cy + 34 - 16 * u * u + 7 * Math.sin(u * 13 + 1), t = Math.pow(r(k + 40), .8), y = mix(low, top, t), hole = Math.sin(u * 23 + t * 4) * Math.sin(t * 7 + u * 9); if (hole > .62) continue; leaf(cx + u * 176, y, 2 + r(k + 2) * 2.2, 20 + 26 * t + r(k + 77) * 10); }
    const ex = 256, ey = 253; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + r(k); g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + Math.cos(a) * 100, ey + Math.sin(a) * 100); g.stroke(); } for (let k = 0; k < 1500; k++) { const a = r(k + 5) * TAU, d = Math.sqrt(r(k + 90)) * (104 + 12 * Math.sin(a * 7) + 8 * Math.sin(a * 13)); if (Math.sin(a * 5 + d * .09) * Math.sin(d * .13 + a * 3) > .55) continue; leaf(ex + Math.cos(a) * d, ey + Math.sin(a) * d, 2.4 + r(k) * 2.4, 32 + r(k + 77) * 18); } g.restore();
    pic = new X.CanvasTexture(c); pic.encoding = X.sRGBEncoding; pic.anisotropy = 4; return pic;
  }
  /** Outlines side by side for the shadow on the sand: a cactus, a thorn tree, a dead one, each a quarter of the width. */
  function shadow() {
    if (dark) return dark; const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.filter = 'blur(1.2px)'; g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; const line = (w, ...p) => { g.lineWidth = w; g.beginPath(); p.forEach(([a, b], k) => k ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke(); };
    line(18, [64, 128], [64, 14]); line(11, [64, 78], [89, 76], [90, 30]); line(10, [64, 66], [42, 64], [41, 34]); line(7, [192, 128], [195, 84], [170, 40]); line(5, [195, 84], [222, 42]); line(4, [195, 84], [196, 34]); for (const [a, b, w, h] of [[192, 20, 44, 11], [166, 36, 32, 9], [222, 36, 32, 9]]) { g.beginPath(); g.ellipse(a, b, w, h, 0, 0, TAU); g.fill(); }
    line(8, [320, 128], [322, 66], [340, 30], [344, 8]); line(4, [322, 80], [296, 46], [286, 20]); line(3, [296, 46], [306, 22]); line(4, [322, 66], [354, 50], [370, 34]); line(3, [340, 30], [326, 8]);
    dark = new X.CanvasTexture(c); return dark;
  }
  /** What stands at a place: 0 to 2 a cactus, 3 and 4 a thorn tree, 5 a dead one. */
  const kind = (x, z) => { const r = hash(Math.round(x), Math.round(z)); return r < .5 ? r * 6 | 0 : r < .84 ? 3 + (r > .67 ? 1 : 0) : 5; };
  window.DRYLANDS = { saguaro, thorn, dead, art, shadow, kind };
})();
