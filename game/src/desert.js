// Pyramid Run: a desert circuit at sunset. The long straight goes right through a giant pyramid, with the sun behind it; the way
// back passes an old temple and an oasis. Glowing kickers stand at the edge of the road. Everything here is drawn by this file.
(() => {
  if (typeof MAPS === 'undefined' || typeof strip !== 'function' || !window.MAPKIT) return;
  const X = THREE, TAU = Math.PI * 2, clamp = (n, a, b) => Math.max(a, Math.min(b, n)), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, vary = (a, b) => a + rnd() * (b - a);
  const HALF = 122, TALL = 168, LAYERS = 80, GATE = 10;                       // the pyramid: half its base, its height, its courses of stone, and how far the gatehouse stands out
  const PYR = 732 + GATE, TUN = 2 * (HALF + GATE);                           // metres from the first point of the road to its middle

  // ------------------------------------------------------------------ pictures
  const pic = (w, h, f, rep = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; if (rep) t.wrapS = t.wrapT = X.RepeatWrapping; t.anisotropy = 8; return t; };
  const grit = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { const v = rnd() < .5 ? '60,38,16' : '255,232,190'; g.fillStyle = `rgba(${v},${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } };
  /** A dice of its own for the stone, so that a course is laid the same way every time. */
  const dice = (q) => () => (q = (q * 16807) % 2147483647) / 2147483647;
  /** Smooth noise that closes on itself: n waves over the picture. */
  const cloud = (n, q) => { const d = dice(q), L = Float32Array.from({ length: n * n }, d); return (u, v) => { u *= n; v *= n; const i = Math.floor(u), j = Math.floor(v), a = sm(u - i), b = sm(v - j), at = (x, y) => L[((y % n + n) % n) * n + (x % n + n) % n]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
  /** The same noise for every point of a picture of w by w at once, which is many times quicker than asking for each. */
  function sheet(n, q, w) {
    const d = dice(q), L = Float32Array.from({ length: n * n }, d), I = new Int32Array(w), J = new Int32Array(w), A = new Float32Array(w), F = new Float32Array(w * w); for (let x = 0; x < w; x++) { const u = x / w * n; I[x] = u | 0; J[x] = (I[x] + 1) % n; A[x] = sm(u - I[x]); }
    for (let y = 0; y < w; y++) { const p = I[y] * n, e = J[y] * n, b = A[y], o = y * w; for (let x = 0; x < w; x++) { const i = I[x], j = J[x], a = A[x], s = L[p + i] + (L[p + j] - L[p + i]) * a; F[o + x] = s + (L[e + i] + (L[e + j] - L[e + i]) * a - s) * b; } } return F;
  }
  /** Courses of old limestone: blocks of uneven width with thin worn joints, chipped corners, pits and layers, lit a little from above. */
  const laid = {};
  function limestone(rows, cols) {
    const key = rows + 'x' + cols; if (laid[key]) return laid[key]; const n = 512, d = dice(rows * 97 + cols * 13 + 5), rh = n / rows, cw = n / cols, H = new Float32Array(n * n), B = new Float32Array(n * n);
    const cuts = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => ((c + (r % 2) * .5 + (d() - .5) * .42) * cw + n) % n).sort((x, y) => x - y)), tone = Array.from({ length: rows * cols }, () => d() - .5), deep = Array.from({ length: rows * cols }, () => d());
    const c4 = sheet(5, 11, n), c9 = sheet(14, 23, n), c30 = sheet(46, 37, n), c90 = sheet(150, 41, n), lay = sheet(3, 59, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const at = y * n + x, v = y / n, big = c4[at], mid = c9[at], small = c30[at], fine = c90[at], X1 = (x + (mid - .5) * 9 + (small - .5) * 4 + n) % n, Y1 = (y + (c9[x * n + (y + 154) % n] - .5) * 7 + (small - .5) * 3 + n) % n, r = Math.min(rows - 1, Math.floor(Y1 / rh)), L = cuts[r];
      let k = cols - 1; for (let i = 0; i < cols; i++) if (X1 >= L[i]) k = i; if (X1 < L[0]) k = cols - 1; const l = (X1 - L[k] + n) % n, q = (L[(k + 1) % cols] - X1 + n) % n, dx = Math.min(l, q), fy = Y1 - r * rh, dy = Math.min(fy, rh - fy), R0 = 9, e = dx < R0 && dy < R0 ? R0 - Math.sqrt((R0 - dx) * (R0 - dx) + (R0 - dy) * (R0 - dy)) : Math.min(dx, dy), id = r * cols + k;
      const edge = sm((e - 1 + (small - .5) * 3) / 4.5), pit = fine > .8 && small > .5 ? (fine - .8) * 4 : 0, strata = Math.sin((v * 21 + lay[at] * 1.6 + mid * .5) * TAU) * .5;
      H[y * n + x] = edge * (2.6 + deep[id] * .8) + (mid - .5) * 2.4 + (small - .5) * 1.6 + strata * .35 - pit * 2.2; B[y * n + x] = (.52 + .48 * edge) * (1 + tone[id] * .15 + (big - .5) * .2 + (mid - .5) * .12 + (small - .5) * .12 + (fine - .5) * .1 + strata * .025 - pit * .25);
    }
    const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, up = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x], si = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], t = B[i] * clamp(1 + up * .075 + si * .03, .5, 1.4), w = 1 - .1 * clamp(1 - t, 0, 1); im.data[i * 4] = 212 * t; im.data[i * 4 + 1] = 180 * t * w; im.data[i * 4 + 2] = 130 * t * w * w; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); return laid[key] = c;
  }
  const blocks = (rows, cols) => pic(512, 512, (g) => g.drawImage(limestone(rows, cols), 0, 0));
  /** One made-up sign, cut into the stone: a dark edge and a lit one. */
  function sign1(g, k, x, y, s, col) {
    const cut = () => { g.beginPath(); switch (k % 9) {
      case 0: g.arc(x, y, s * .36, 0, TAU); g.moveTo(x + s * .1, y); g.arc(x, y, s * .1, 0, TAU); break;
      case 1: for (let i = 0; i < 3; i++) { const v = y - s * .25 + i * s * .25; g.moveTo(x - s * .4, v); for (let j = 1; j <= 6; j++) g.lineTo(x - s * .4 + j * s * .133, v + (j % 2 ? -s * .1 : 0)); } break;
      case 2: g.moveTo(x - s * .42, y); g.quadraticCurveTo(x, y - s * .36, x + s * .42, y); g.quadraticCurveTo(x, y + s * .3, x - s * .42, y); g.moveTo(x + s * .12, y); g.arc(x, y, s * .12, 0, TAU); g.moveTo(x - s * .05, y + s * .16); g.lineTo(x - s * .12, y + s * .42); break;
      case 3: g.moveTo(x - s * .34, y + s * .36); g.lineTo(x, y - s * .36); g.lineTo(x + s * .34, y + s * .36); g.closePath(); g.moveTo(x - s * .17, y + s * .1); g.lineTo(x + s * .17, y + s * .1); break;
      case 4: g.moveTo(x, y + s * .4); g.lineTo(x, y - s * .4); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { g.moveTo(x, y - s * .05 - i * s * .13); g.lineTo(x + e * s * .26, y - s * .22 - i * s * .13); } break;
      case 5: g.rect(x - s * .34, y - s * .2, s * .68, s * .4); g.moveTo(x - s * .1, y + s * .2); g.lineTo(x - s * .1, y - s * .02); g.lineTo(x + s * .1, y - s * .02); g.lineTo(x + s * .1, y + s * .2); break;
      case 6: g.moveTo(x - s * .4, y - s * .1); g.quadraticCurveTo(x - s * .1, y - s * .4, x, y); g.quadraticCurveTo(x + s * .1, y - s * .4, x + s * .4, y - s * .1); g.moveTo(x, y); g.lineTo(x, y + s * .36); break;
      case 7: g.moveTo(x - s * .4, y + s * .2); g.bezierCurveTo(x - s * .2, y - s * .5, x, y + s * .6, x + s * .16, y - s * .1); g.quadraticCurveTo(x + s * .24, y - s * .4, x + s * .4, y - s * .28); break;
      default: g.moveTo(x - s * .3, y + s * .36); g.lineTo(x - s * .3, y - s * .3); g.lineTo(x + s * .3, y - s * .3); g.lineTo(x + s * .3, y + s * .36); g.moveTo(x - s * .1, y - s * .06); g.arc(x, y - s * .06, s * .1, Math.PI, 0); } g.stroke(); };
    g.lineWidth = s * .09; g.lineCap = 'round'; if (col) { g.strokeStyle = col; cut(); return; } g.save(); g.translate(1.5, 1.8); g.strokeStyle = 'rgba(255,232,185,.5)'; cut(); g.restore(); g.strokeStyle = 'rgba(66,40,16,.85)'; cut();
  }
  /** The skin of a column: flutes, and bands of signs. */
  const pillar = () => pic(512, 512, (g, w, h) => {
    g.fillStyle = '#c19a63'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { const q = g.createLinearGradient(x, 0, x + 32, 0); q.addColorStop(0, 'rgba(60,36,12,.34)'); q.addColorStop(.35, 'rgba(255,230,185,.2)'); q.addColorStop(1, 'rgba(60,36,12,.3)'); g.fillStyle = q; g.fillRect(x, 0, 32, h); }
    for (const [y, b] of [[40, 90], [210, 120], [410, 70]]) { g.fillStyle = '#c9a36c'; g.fillRect(0, y, w, b); g.fillStyle = 'rgba(60,36,12,.6)'; g.fillRect(0, y - 3, w, 4); g.fillRect(0, y + b, w, 4); const s = b * .62; for (let k = 0; k * s * 1.2 < w - s; k++) sign1(g, k * 5 + y, s * .7 + k * w / Math.floor(w / (s * 1.2)), y + b / 2, s); }
    for (let k = 0; k < 14; k++) { g.strokeStyle = 'rgba(50,30,10,.35)'; g.lineWidth = 1.5; g.beginPath(); let a = rnd() * w, b = rnd() * h; g.moveTo(a, b); for (let j = 0; j < 6; j++) g.lineTo(a += vary(-12, 12), b += vary(6, 26)); g.stroke(); } grit(g, w, h, 8000, .22);
  });
  /** One great piece of rock: layers, cracks, no joints. */
  const rock = () => pic(512, 512, (g, w, h) => { g.fillStyle = '#c69d66'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4 + rnd() * 12) { g.fillStyle = rnd() < .5 ? `rgba(92,58,24,${.05 + rnd() * .14})` : `rgba(255,228,180,${.05 + rnd() * .12})`; g.beginPath(); const a = rnd() * 6; g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * TAU + a) * 5); for (let x = w; x >= 0; x -= 32) g.lineTo(x, y + 3 + rnd() * 6 + Math.sin(x / w * TAU + a) * 5); g.fill(); } for (let k = 0; k < 9; k++) { g.strokeStyle = 'rgba(56,34,12,.4)'; g.lineWidth = 1.6; g.beginPath(); let a = rnd() * w, b = rnd() * h; g.moveTo(a, b); for (let j = 0; j < 8; j++) g.lineTo(a += vary(-16, 16), b += vary(4, 24)); g.stroke(); } grit(g, w, h, 12000, .2); });
  /** The walls inside: stone, and one row of signs that glows. */
  const inside = (lit) => pic(512, 512, (g, w, h) => {
    if (lit) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); } else { const b = blocks(6, 4).image; g.drawImage(b, 0, 0); g.fillStyle = 'rgba(60,40,20,.2)'; g.fillRect(0, 0, w, h); }
    for (const x of [w * .125, w * .875]) for (let k = 0; k < 6; k++) { g.save(); g.translate(x, (k + .5) * h / 6); g.rotate(x < w / 2 ? Math.PI / 2 : -Math.PI / 2); sign1(g, k * 4 + (x < w / 2 ? 0 : 2), 0, 0, 58, lit ? '#ffc46a' : null); g.restore(); }
  });
  /** Sand: small ripples across the wind, seamless. */
  const sand = () => pic(512, 512, (g, w, h) => {
    const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w * TAU, v = y / h * TAU, warp = 1.5 * Math.sin(u * 2 + Math.sin(v * 2) * 1.2) + .8 * Math.sin(u * 5 + v * 3) + .35 * Math.sin(u * 11 - v * 4), a = v * 17 + warp, r = Math.sin(a) * .62 + Math.sin(a * 2 + .7) * .3, amp = .55 + .45 * Math.sin(u + Math.sin(v) * 1.5), n = (Math.random() - .5) * 17, s = r * 15 * amp + n, i = (y * w + x) * 4;
      im.data[i] = 214 + s; im.data[i + 1] = 172 + s; im.data[i + 2] = 116 + s * .85; im.data[i + 3] = 255; } g.putImageData(im, 0, 0);
  });
  /** Sand blown over the edge of the road: thick at one side, gone at the other. */
  const drift = () => pic(256, 512, (g, w, h) => {
    const im = g.createImageData(w, h); for (let y = 0; y < h; y++) { const v = y / h * TAU, e = .42 + .2 * Math.sin(v * 2 + 1) + .14 * Math.sin(v * 5) + .07 * Math.sin(v * 13 + 2); for (let x = 0; x < w; x++) { const u = x / w, n = Math.random(), a = clamp((e - u) / .34 + (n - .5) * .5, 0, 1), i = (y * w + x) * 4, s = (Math.random() - .5) * 20; im.data[i] = 206 + s; im.data[i + 1] = 164 + s; im.data[i + 2] = 110 + s; im.data[i + 3] = 225 * a * a; } } g.putImageData(im, 0, 0);
  });
  const wisps = () => pic(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); for (let k = 0; k < 90; k++) { const y = rnd() * h, x = rnd() * w, l = 60 + rnd() * 200, t = 3 + rnd() * 12; for (const ox of [0, -w]) { const q = g.createLinearGradient(x + ox, 0, x + ox + l, 0); q.addColorStop(0, 'rgba(236,200,150,0)'); q.addColorStop(.6, `rgba(236,200,150,${.05 + rnd() * .16})`); q.addColorStop(1, 'rgba(236,200,150,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(x + ox + l / 2, y, l / 2, t, 0, 0, TAU); g.fill(); } } });
  const frond = () => pic(256, 512, (g, w, h) => {                            // the lower part is bark, the rest one leaf
    g.clearRect(0, 0, w, h); const y1 = h * .76; g.lineCap = 'round'; for (let k = 0; k < 34; k++) { const y = y1 - 8 - k * (y1 - 16) / 34, r = Math.sin(Math.PI * clamp(k / 34 * .86 + .12, 0, 1)); for (const s of [-1, 1]) { g.strokeStyle = `hsl(${74 + rnd() * 26},${38 + rnd() * 18}%,${20 + rnd() * 17}%)`; g.lineWidth = 5.2; g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * r * 66, y - 12, w / 2 + s * r * 122, y - 40); g.stroke(); } } g.strokeStyle = '#8b8a4c'; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, y1); g.lineTo(w / 2, 14); g.stroke();
    for (let y = y1 + 6; y < h; y += 13) { g.fillStyle = `hsl(28,${20 + rnd() * 10}%,${26 + rnd() * 12}%)`; g.fillRect(0, y, w, 13); g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(0, y, w, 3); }
  });

  // ------------------------------------------------------------------ shapes
  /** Several shapes in one, with stone laid over all of it at the same size (sc metres to a picture). */
  function join(list, sc = 7) {
    const V = [], Q = [], T = [], a = new X.Vector3(), b = new X.Vector3(), c = new X.Vector3();
    for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), nx = Math.abs(n.x), ny = Math.abs(n.y), nz = Math.abs(n.z); for (const v of [a, b, c]) { V.push(v.x, v.y, v.z); Q.push(n.x, n.y, n.z); if (ny > nx && ny > nz) T.push(v.x / sc, v.z / sc); else if (nx > nz) T.push(v.z / sc, v.y / sc); else T.push(v.x / sc, v.y / sc); } } }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new X.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(T, 2)); return g;
  }
  const slab = (w, h, d, x0, y0, z0, top = 1, topD = top) => { const g = new X.BoxGeometry(w, h, d), p = g.attributes.position; if (top !== 1 || topD !== 1) for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * top); p.setZ(i, p.getZ(i) * topD); } return g.translate(x0, y0 + h / 2, z0); };
  /** Someone great on a throne, 15 metres tall. Weather has taken the face. */
  const colossus = () => join([slab(8.6, 1.4, 10.4, 0, 0, 0), slab(6.6, 4.8, 5.4, 0, 1.4, -1.8), slab(6.2, 8.2, 1, 0, 1.4, -4.3, .92), ...[-1, 1].flatMap((s) => [slab(2, 4.9, 2, s * 1.35, 1.4, 2.4, .92), slab(2.1, 1.9, 5.2, s * 1.35, 5.2, .7), slab(1.9, .8, 3, s * 1.35, 1.4, 3.2), slab(1.25, 3.4, 1.35, s * 2.75, 7.2, -1.5, .95), slab(1.15, 1.05, 4, s * 1.8, 7.0, .1)]),
    slab(3.9, 4.4, 2.5, 0, 6.8, -1.7, 1.24, 1), slab(5.5, .9, 2.3, 0, 10.8, -1.7, .72, .9), slab(1.3, .8, 1.2, 0, 11.4, -1.6), new X.SphereGeometry(1.2, 18, 14).scale(.84, 1.16, .95).translate(0, 13, -1.3), slab(.3, .55, .4, 0, 12.75, -.32, .6, .5), slab(4.3, 3.1, 1.1, 0, 10.9, -2, .6, .8), ...[-1, 1].map((s) => slab(.85, 2.5, .8, s * 1.32, 10.4, -.95, 1.05, .9)), new X.SphereGeometry(1.45, 18, 10, 0, TAU, 0, 1.45).scale(1.04, 1.02, 1.05).translate(0, 13.3, -1.62), slab(2.75, .34, 2.4, 0, 13.35, -1.5, .97, .97), slab(.46, 1.5, .5, 0, 10.7, -.5, 1.25, 1.2)], 9);
  const obelisk = () => join([slab(3.6, 1.6, 3.6, 0, 0, 0), slab(2.3, 17, 2.3, 0, 1.6, 0, .66), new X.ConeGeometry(1.08, 2, 4, 1).rotateY(Math.PI / 4).translate(0, 19.6, 0)], 5);
  /** A date palm: a bent trunk with the stubs of old leaves in rings, a skirt of dead ones, and a full crown that arches and hangs. far: with less to it, for those that never stand close. */
  function palm(far) {
    const V = [], T = [], C = [], I = [], R = far ? 5 : 7, N1 = far ? 3 : 9, tall = 8.4, n = (k) => { const s = Math.sin(k * 91.7) * 4375.5; return s - Math.floor(s); }, at = (t) => [1.5 * t * t, tall * t], put = (x, y, z, u, v, c) => { V.push(x, y, z); T.push(u, v); C.push(...c); return V.length / 3 - 1; };
    for (let k = 0; k <= N1; k++) for (const lip of [0, 1]) { const t = Math.min(1, (k + lip * .86) / N1), [cx, cy] = at(t), r = (.29 - .1 * t + (k === 0 ? .13 * (1 - lip) : 0) + (t > .86 ? .09 * (t - .86) / .14 : 0)) * (lip ? 1.13 : .95), c = lip ? [1.12, 1.05, .95] : [.62, .56, .5]; for (let j = 0; j <= R; j++) { const a = j / R * TAU + k * .4; put(cx + Math.cos(a) * r, cy, Math.sin(a) * r, j / R, .02 + lip * .19, c); } }
    for (let k = 0; k < N1 * 2 + 1; k++) for (let j = 0; j < R; j++) { const a = k * (R + 1) + j, b = a + R + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const [tx, ty] = at(1), leaf = (a, up, L, drop, wide, c, from = 0) => { const ca = Math.cos(a), sa = Math.sin(a), base = V.length / 3, M1 = far ? 3 : 5; for (let k = 0; k <= M1; k++) { const s = k / M1, o = L * (s - .16 * s * s * (drop > 4 ? 2.4 : 1)), y = ty + from + up * s - drop * s * s, w = wide * (.55 + 1.1 * s - 1.15 * s * s), q = 1 - .25 * (1 - s); for (const e of [-1, 0, 1]) put(tx + ca * o - sa * e * w, y - Math.abs(e) * (.24 + .2 * s), sa * o + ca * e * w, .5 + e * .5, .25 + .73 * s, c.map((m) => m * q * (e ? 1 : 1.12))); }
      for (let k = 0; k < M1; k++) for (const e of [0, 1]) { const p = base + k * 3 + e; I.push(p, p + 3, p + 1, p + 1, p + 3, p + 4); } };
    const dry = far ? 3 : 6; for (let f = 0; f < dry; f++) leaf(f / dry * TAU + n(f) * .5, -.5, 1.7 + n(f + 9) * .5, 2 + n(f + 20) * .9, .62, [1.75, 1.05, .62], -.12);
    for (const [m, up, L, drop, c] of [[far ? 5 : 7, .75, 4.1, 3.5, [.86, .84, .72]], [far ? 5 : 7, 1.9, 4.2, 3.4, [1, 1, .92]], [far ? 3 : 5, 3.1, 3.5, 2.7, [1.12, 1.16, .92]]]) for (let f = 0; f < m; f++) leaf((f + m * .13 + n(f + m) * .35) / m * TAU, up + (n(f * 3 + m) - .5) * .5, L * (.92 + .16 * n(f + 40)), drop * (.9 + .25 * n(f + 60)), .84, c);
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(T, 2)); g.setAttribute('color', new X.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  /** Far things fade into the haze, but only half as fast as the road does: something this big is seen from everywhere. */
  const giant = (m, k = .42) => { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG\nfloat fogFactor=smoothstep(fogNear,fogFar*2.2,fogDepth)*${k.toFixed(2)}+${(1 - k).toFixed(2)}*smoothstep(fogFar*.9,fogFar*3.,fogDepth);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);\n#endif`); }; return m; };
  /** Courses of stone, each a little smaller: blocks of uneven width, some worn back, some gone, and the smooth old casing still holding at the
   *  top. gate: [half width, height] left open on the sides the road goes through. door: a way in, high on the side s. */
  function pyramid(half, tall, layers, gate, segs, door) {
    const d = dice(Math.round(half * 7 + tall)), vary = (a, b) => a + d() * (b - a), V = [], T = [], C = [], tri = (P3, U3, k) => { V.push(...P3[0], ...P3[1], ...P3[2]); T.push(...U3[0], ...U3[1], ...U3[2]); for (let i = 0; i < 3; i++) C.push(k, k * .99, k * .975); };
    const quad = (a, b, c, e, u0, u1, v0, v1, k) => { tri([a, b, c], [[u0, v0], [u1, v0], [u1, v1]], k); tri([a, c, e], [[u0, v0], [u1, v1], [u0, v1]], k); };
    const h1 = tall / layers, skin = Math.round(layers * .8), W2 = h1 * 4, stain = cloud(9, 71), wx = (s, o, y) => .8 + .3 * stain(s * .31 + o / half * .16 + .2, y / tall * .5) + .1 * stain(s * .17 + o / half * .7, y / tall * 2);
    const slope = (y) => half * (1 - y / tall), turn = (s, o, f) => s === 0 ? [o, f] : s === 1 ? [f, -o] : s === 2 ? [-o, -f] : [-f, o];
    for (let L = 0; L < skin; L++) {
      const y0 = L * h1, y1 = y0 + h1, a = half * (1 - L / layers) - vary(0, .16) * h1, a1 = half * (1 - (L + 1) / layers), b = a1 - 1.2 * h1, near = a1 - .25 * h1, sunk = L ? .13 * h1 : 0, n = Math.max(3, Math.round(segs * (1 - L / layers))), v0 = (L % 4) / 4, corner = [0, 1, 2, 3].map(() => d() < .3 ? vary(.2, .75) * h1 : vary(0, .16) * h1);
      for (let s = 0; s < 4; s++) {
        const cl = corner[s], cr = corner[(s + 3) % 4], at = [-a + cl]; for (let k = 1; k < n; k++) at.push(-a + 2 * a * (k + vary(-.27, .27)) / n); at.push(a - cr); const put = (o, y, f) => { const q = turn(s, o, f); return [q[0], y, q[1]]; };
        const S1 = []; for (let k = 0; k < n; k++) { const end = !k || k === n - 1, luck = d(); S1.push({ o0: at[k], o1: at[k + 1], f: a - (end ? 0 : luck < .035 ? h1 * .95 : luck < .16 ? vary(.25, .6) * h1 : vary(0, .16) * h1), y: y1 - (luck > .955 && !end ? h1 * vary(.35, .6) : vary(0, .07) * h1), k: wx(s, (at[k] + at[k + 1]) / 2, y0) * vary(.95, 1.05) * (L < 3 ? 1.06 : 1) }); }
        const open = gate && s % 2 === 0 && y0 < gate[1]; S1.forEach((q, k) => {
          const cut = (p, e) => { if (e - p < .01) return; const low = y1 - q.y > .12 * h1, B = low ? near : b, t0 = clamp(p, -B, B), t1 = clamp(e, -B, B), u0 = p / W2, u1 = e / W2; quad(put(p, y0 - sunk, q.f), put(e, y0 - sunk, q.f), put(e, q.y, q.f), put(p, q.y, q.f), u0, u1, v0 - sunk / W2, v0 + .25, q.k); quad(put(p, q.y, q.f), put(e, q.y, q.f), put(t1, q.y, B), put(t0, q.y, B), u0, u1, v0 + .03, v0 + .2, q.k * 1.04); if (low) quad(put(t0, q.y, B), put(t1, q.y, B), put(t1, y1, B), put(t0, y1, B), u0, u1, v0 + .1, v0 + .24, q.k * .8); };
          if (!open) cut(q.o0, q.o1); else { if (q.o0 < -gate[0]) cut(q.o0, Math.min(q.o1, -gate[0])); if (q.o1 > gate[0]) cut(Math.max(q.o0, gate[0]), q.o1); }
          // the side of a block that stands proud of the next one
          for (const e of [-1, 1]) { const m = S1[k + e], o = e < 0 ? q.o0 : q.o1; if (!m || (open && Math.abs(o) < gate[0]) || (q.f < m.f + .12 * h1 && q.y < m.y + .12 * h1)) continue; const g0 = put(o, y0, b), g1 = put(o, y0, q.f), g2 = put(o, q.y, q.f), g3 = put(o, q.y, b), w = (q.f - b) / W2; e > 0 ? quad(g1, g0, g3, g2, 0, w, v0, v0 + .25, q.k * .9) : quad(g0, g1, g2, g3, 0, w, v0, v0 + .25, q.k * .9); }
        });
        // where a corner has worn away, the next side shows
        if (cl > .01) { const q = S1[0]; quad(put(-a, y0 - sunk, a - cl), put(-a + cl, y0 - sunk, a), put(-a + cl, q.y, a), put(-a, q.y, a - cl), 0, cl * 1.4 / W2, v0, v0 + .25, q.k * .94); tri([put(-a, q.y, a - cl), put(-a + cl, q.y, a), put(-b, q.y, b)], [[0, v0], [cl / W2, v0], [0, v0 + .2]], q.k); }
      }
    }
    // The old smooth casing still holds at the top, with a torn edge.
    const y0 = skin * h1, a = slope(y0) + h1 * .38, drop = y0 - h1 * .45, up = tall - drop + .5; for (let s = 0; s < 4; s++) { const e = 10, rows = 9, torn = Array.from({ length: e }, () => d() < .55 ? 1 + (d() < .35) + (d() < .15) : 0); for (let k = 0; k < e; k++) for (let j = torn[k]; j < rows; j++) { const p = (o, r) => { const w = a * (1 - r), q = turn(s, o * w, w); return [q[0], drop + up * r, q[1]]; }, q0 = -1 + 2 * k / e, q1 = -1 + 2 * (k + 1) / e, r0 = j / rows, r1 = (j + 1) / rows; quad(p(q0, r0), p(q1, r0), p(q1, r1), p(q0, r1), q0 * a * (1 - r0) / W2, q1 * a * (1 - r0) / W2, j / 4, (j + 1) / 4, 1.13 + d() * .07);
      if (j === torn[k]) { const m0 = p(q0, r0), m1 = p(q1, r0), i0 = turn(s, q0 * (a - h1), a * (1 - r0) - h1 * .6), i1 = turn(s, q1 * (a - h1), a * (1 - r0) - h1 * .6); quad([i0[0], m0[1], i0[1]], [i1[0], m0[1], i1[1]], m1, m0, 0, .3, 0, .1, .4); } } }
    // The way in: a dark passage in a facing of great stones, under two slabs that lean on each other.
    if (door != null) { const s = door, y = tall * .16, h = tall * .062, w = h * .42, f = slope(y) + h * .1, bk = slope(y + h * 3) - 1, D = (o, yy, ff) => { const q = turn(s, o, ff); return [q[0], yy, q[1]]; };
      const block = (P4, f0, f1, k) => { const n = P4.length; for (let i = 0; i < n; i++) { const [a0, b0] = P4[i], [a1, b1] = P4[(i + 1) % n]; quad(D(a0, b0, f0), D(a1, b1, f0), D(a1, b1, f1), D(a0, b0, f1), 0, .3, 0, .22, k * .9); } quad(D(...P4[0], f1), D(...P4[1], f1), D(...P4[2], f1), D(...P4[3], f1), 0, .3, .02, .23, k); };
      for (const e of [-1, 1]) { block(e < 0 ? [[-w * 3.4, y - h * .5], [-w, y - h * .5], [-w, y + h], [-w * 3.4, y + h]] : [[w, y - h * .5], [w * 3.4, y - h * .5], [w * 3.4, y + h], [w, y + h]], bk, f, 1.02); const t = h * .34, x0 = e * w * 2.5, m = [[x0, y + h], [x0 + e * t * .9, y + h + t * .2], [0, y + h * 1.95 + t], [0, y + h * 1.95]]; block(e > 0 ? m : m.slice().reverse(), bk, f + h * .16, 1.12); }
      block([[-w, y - h * .5], [w, y - h * .5], [w, y], [-w, y]], bk, f, .98); const fd = f - h * .6, dk = [D(-w * 1.2, y, fd), D(w * 1.2, y, fd), D(w * 2.6, y + h, fd), D(0, y + h * 2, fd), D(-w * 2.6, y + h, fd)], U0 = [[0, 0], [.1, 0], [.1, .1]]; for (let i = 1; i < 4; i++) tri([dk[0], dk[i], dk[i + 1]], U0, .05); }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(T, 2)); g.setAttribute('color', new X.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
  }
  /** Blocks that came down and lie half in the sand along the foot of a pyramid: laid against the stone, where no car can drive. r: half its base there. */
  function fallen(r, n, size) {
    const d = dice(Math.round(r * 31)), L = []; for (let k = 0; k < n; k++) { const s = k % 4, o = (d() * 2 - 1) * r * .96, z = size * (.45 + d() * .75), q = [[o, r], [r, -o], [-o, -r], [-r, o]][s], g = new X.BoxGeometry(z * (1 + d() * .7), z * (.6 + d() * .35), z).toNonIndexed(), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .22 + .03 + (k % 4) * .25, u.getY(i) * .19 + .03 + (k % 3) * .25); g.rotateX((d() - .5) * .8).rotateZ((d() - .5) * .8).rotateY(d() * 6).translate(q[0], z * (.02 + d() * .2), q[1]); g.computeVertexNormals(); g.setAttribute('color', new X.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(.9 + d() * .2), 3)); L.push(g); }
    return L;
  }

  // ------------------------------------------------------------------ the land
  let flats = [], live = null;
  const spot = (m, o, y = 0) => { const p = ((m / len * N) % N + N) % N, i = Math.floor(p), f = p - i, j = (i + 1) % N, a = P[i], b = P[j], d = D[i]; return { x: a.x + (b.x - a.x) * f + d.z * o, y: a.y + (b.y - a.y) * f + y, z: a.z + (b.z - a.z) * f - d.x * o, r: Math.atan2(d.x, d.z) }; };   // m: metres from the first point
  /** Dunes: a long climb on the windward side, a steep slope behind the crest. */
  function dune(x, z) { const w = Math.sin(x * .0061 + z * .0043) * 1.1 + Math.sin(z * .011 - x * .004) * .5, t = (x * .83 + z * .55) / 210 + w * .8, s = t - Math.floor(t), a = .55 + .45 * Math.sin(x * .0052 - z * .0083 + 1), p = s < .66 ? sm(s / .66) : 1 - sm((s - .66) / .34); return 3 + p * 17 * a + Math.sin(x * .031 + z * .017) * .7; }
  function road(x, z) { let d2 = 1e12, w = 0, y = 0; for (let k = 0; k < N; k += 2) { const dx = P[k].x - x, dz = P[k].z - z, q = dx * dx + dz * dz; if (q < d2) d2 = q; const a = 1 / (q * q + 1); w += a; y += a * P[k].y; } return [Math.sqrt(d2), y / w]; }
  function land(x, z) { let [d, y] = road(x, z), k = sm((d - HW - 6) / 78) * (1 + .7 * sm((d - 160) / 400)); for (const f of flats) { const t = 1 - sm((Math.hypot(x - f.x, z - f.z) - f.r) / f.soft); if (t) { k *= 1 - t; y += (f.y - y) * t; } } return [y + k * dune(x, z) - .06, d, k]; }
  function ground() {
    const map = sand(), mat = M({ map, vertexColors: true, roughness: 1, side: X.FrontSide }), near = [7, 9, 12, 19, 30, 45, 64], c = new X.Color();
    const tint = (k, x, z, wet) => { const n = .93 + .1 * Math.sin(x * .021 + z * .013) + .05 * Math.sin(x * .07 - z * .05), g = wet || 0; c.setRGB(n * (1 - .35 * g), n * (.97 - .1 * g) - k * .03, n * (.93 - .3 * g) - k * .05); return [c.r, c.g, c.b]; };
    const oasis = flats.find((f) => f.wet), damp = (x, z) => oasis ? 1 - sm((Math.hypot(x - oasis.x, z - oasis.z) - oasis.wet) / 16) : 0;
    const V = [], T = [], C = [], I = []; for (const s of [-1, 1]) { const b0 = V.length / 3; for (let i = 0; i <= N; i++) for (const o of near) { const w = ow(o * s), x = P[i].x + D[i].z * w, z = P[i].z - D[i].x * w, [h1, , k] = land(x, z), t = sm((o - 8) / 26); V.push(x, (P[i].y - .06) * (1 - t) + h1 * t, z); T.push(x / 9, z / 9); C.push(...tint(k, x, z, damp(x, z))); } const n = near.length; for (let i = 0; i < N; i++) for (let j = 0; j < n - 1; j++) { const a = b0 + i * n + j, b = a + n; s > 0 ? I.push(a, a + 1, b, a + 1, b + 1, b) : I.push(a, b, a + 1, a + 1, b, b + 1); } }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); } const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, half = Math.max(x1 - x0, z1 - z0) / 2 + 520, G = 124, b0 = V.length / 3;
    for (let a = 0; a <= G; a++) for (let b = 0; b <= G; b++) { const x = cx - half + 2 * half * b / G, z = cz - half + 2 * half * a / G, [h1, d, k] = land(x, z), e = Math.max(Math.abs(b / G - .5), Math.abs(a / G - .5)) * 2; V.push(x, h1 - 1.6 * (1 - sm((d - 46) / 22)) - 26 * sm((e - .86) / .14), z); T.push(x / 9, z / 9); C.push(...tint(k, x, z, damp(x, z))); }
    for (let a = 0; a < G; a++) for (let b = 0; b < G; b++) { const p = b0 + a * (G + 1) + b, q = p + G + 1; I.push(p, q, p + 1, p + 1, q, q + 1); }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(T, 2)); g.setAttribute('color', new X.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new X.Mesh(g, mat); m.receiveShadow = true; S.add(m);
    const far = new X.Mesh(new X.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), M({ color: 0xc9995c, roughness: 1 })); far.position.set(cx, -7, cz); S.add(far);
  }

  // ------------------------------------------------------------------ the map
  const q3 = new X.Object3D();
  function many(geo, mat, list) { if (!list.length) return null; const m = new X.InstancedMesh(geo, mat, list.length); list.forEach((o, k) => { q3.position.set(o.x, o.y, o.z); q3.rotation.set(o.a || 0, o.r || 0, o.b || 0); q3.scale.set(o.sx || o.s || 1, o.sy || o.s || 1, o.sz || o.s || 1); q3.updateMatrix(); m.setMatrixAt(k, q3.matrix); }); m.receiveShadow = true; S.add(m); return m; }
  function build() {
    seed = 5; const C = spot(PYR, 0), T1 = 1950, T2 = 2290, side = (o, f) => { const a = Math.sin(C.r), b = Math.cos(C.r); return { x: C.x + a * f + b * o, z: C.z + b * f - a * o }; };
    const second = side(330, 210), third = side(560, 430), pool = spot(3060, 118);
    flats = [{ x: C.x, z: C.z, r: HALF * 1.32, soft: 80, y: C.y }, { ...second, r: 96, soft: 60, y: C.y }, { ...third, r: 70, soft: 60, y: C.y }, { x: pool.x, z: pool.z, r: 44, soft: 95, y: pool.y - .5, wet: 30 }]; for (let m = T1 - 30; m < T2 + 40; m += 45) { const a = spot(m, 0); flats.push({ x: a.x, z: a.z, r: 44, soft: 40, y: a.y }); }
    MAPKIT.common({ rough: .86, dust: 0xe9d9c2, ground, walls: true });
    const stoneT = blocks(4, 4), stone = M({ map: stoneT, roughness: .95 }), big = giant(M({ map: stoneT, vertexColors: true, roughness: .95 }));
    window.DESERT.stone = stone;
    // Low walls instead of steel rails, half buried here and there, and sand across the edge of the road.
    for (const s of [-1, 1]) strip([8.3, 8.32, 8.95, 8.97].map((o) => o * s), (i, o) => { const a = Math.abs(o); return P[i].y + (a > 8.31 && a < 8.96 ? .92 + Math.sin(i * 1.7) * .03 : -.3); }, stone, 7);
    const dr = drift(); for (const s of [-1, 1]) { const m = strip([7.3 * s, 4.6 * s], (i) => P[i].y + .035, M({ map: dr, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 34); m.renderOrder = 1; }
    const wt = wisps(), wm = new X.MeshBasicMaterial({ map: wt, transparent: true, depthWrite: false, side: X.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), wv = strip([-7.4, 7.4], (i) => P[i].y + .06, wm, 40); wv.renderOrder = 2; wv.receiveShadow = false;

    // The pyramid, and the gatehouses where the road goes in and comes out.
    const g = new X.Group(); g.position.set(C.x, C.y - .3, C.z); g.rotation.y = C.r; const gateW = HW + 1.6;
    g.add(new X.Mesh(pyramid(HALF, TALL, LAYERS, [gateW + 2, 13], 26), big));
    const house = join([-1, 1].flatMap((e) => [...[-1, 1].map((s) => slab(7.5, 17, 24, s * (gateW + 4), 0, e * (HALF + GATE - 11.6), .82, .94)), slab(2 * gateW + 9, 5.6, 22, 0, 9.4, e * (HALF + GATE - 11.6)), slab(2 * gateW + 21, 1.5, 25, 0, 17, e * (HALF + GATE - 11.6), 1.03, 1.03)]), 8); g.add(new X.Mesh(house, stone));
    const sunM = new X.MeshBasicMaterial({ color: 0xffb347, side: X.DoubleSide, toneMapped: false }), goldM = M({ color: 0xd8871c, metalness: .5, roughness: .35, emissive: 0xc06a10, emissiveIntensity: .3 }); for (const e of [-1, 1]) { const f = e * (HALF + GATE + .75); const disc = new X.Mesh(new X.CircleGeometry(1.35, 28), goldM); disc.position.set(0, 12.4, f); const halo = new X.Mesh(new X.RingGeometry(1.55, 1.75, 36), sunM); halo.position.copy(disc.position); g.add(disc, halo); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const w = new X.Mesh(new X.PlaneGeometry(6.6 - k * 1.3, .34), k % 2 ? goldM : sunM); w.position.set(s * (2 + (6.6 - k * 1.3) / 2), 13.1 - k * .5, f); g.add(w); } }
    const tip = new X.Mesh(new X.ConeGeometry(4.6, 5.4, 4, 1).rotateY(Math.PI / 4), giant(M({ color: 0xffd27a, metalness: .5, roughness: .25, emissive: 0xffa040, emissiveIntensity: .8 }))); tip.position.y = TALL - .9; g.add(tip); S.add(g);
    for (const [o, h, t] of [[second, 78, 104], [third, 56, 74]]) { const m = new X.Mesh(pyramid(h, t, 50, null, 18), big); m.position.set(o.x, C.y - 2, o.z); m.rotation.y = C.r; S.add(m); }

    // Two great figures and two needles at the gate, and fires.
    const fires = [], figs = [], needles = []; for (const s of [-1, 1]) { const a = spot(PYR - TUN / 2 - 26, s * (HW + 15)); figs.push({ ...a, y: a.y - .3, r: a.r + Math.PI }); const b = spot(PYR - TUN / 2 - 58, s * (HW + 9)); needles.push({ ...b, y: b.y - .2 }); for (const m of [PYR - TUN / 2 - 8, PYR - TUN / 2 - 42, PYR + TUN / 2 + 10]) fires.push(spot(m, s * (HW + 4.2))); }

    // The temple: a gate over the road, then two rows of columns, some of them down.
    const shaft = [], caps = [], beams = [], drums = [], rubble = [], wide = HW + 6.2; for (const s of [-1, 1]) for (let k = 0, m = T1; m < T2; m += 15, k++) { const a = spot(m, s * wide), luck = rnd(), tall = luck < .68 ? 1 : luck < .9 ? vary(.25, .75) : .12; a.y -= .3; a.r += rnd() * 6; shaft.push({ ...a, sy: 10.5 * tall }); if (tall === 1) { caps.push({ ...a, y: a.y + 10.5 }); a.full = true; } else for (let j = 0; j < 2 + rnd() * 3; j++) { const p = spot(m + vary(-6, 6), s * (wide + vary(3, 12))); drums.push({ ...p, y: p.y + .7, a: Math.PI / 2, b: rnd() * 6, sy: vary(1.3, 2.6) }); }
      if (k && a.full && shaft[shaft.length - 2].tall1 && rnd() < .8) { const p = spot(m - 7.5, s * wide); beams.push({ ...p, y: p.y + 12.0 }); } shaft[shaft.length - 1].tall1 = a.full; for (let j = 0; j < 3; j++) { const p = spot(m + vary(-8, 8), s * (wide + vary(3, 30))), z1 = vary(.4, 1.6); rubble.push({ ...p, y: p.y + z1 * .2, r: rnd() * 6, a: vary(-.3, .3), sx: z1 * vary(1, 1.8), sy: z1 * vary(.6, 1), sz: z1 }); } }
    const pt = pillar(), pm = M({ map: pt, roughness: .95 }), cyl = new X.CylinderGeometry(1.25, 1.45, 1, 18, 1).translate(0, .5, 0); many(cyl, pm, shaft);
    many(new X.LatheGeometry([[1.25, 0], [1.42, .25], [1.32, .5], [1.75, 1.05], [2.15, 1.5], [2.15, 1.62], [0, 1.62]].map(([a, b]) => new X.Vector2(a, b)), 18), pm, caps); many(join([slab(2.7, 1.5, 16.6, 0, 0, 0), slab(3.1, .45, 16.6, 0, 1.5, 0)], 6), stone, beams); many(new X.CylinderGeometry(1.35, 1.35, 1, 16).translate(0, 0, 0), pm, drums);
    const pylon = join([-1, 1].flatMap((s) => [slab(13, 19, 6.4, s * (HW + 9.6), 0, 0, .84, .74), slab(12.4, 1.5, 5.8, s * (HW + 9.6), 19, 0, 1.08, 1.2)]).concat([slab(2 * HW + 9, 3.4, 5, 0, 9.4, 0), slab(2 * HW + 10, 1, 5.8, 0, 12.8, 0, 1.03, 1.1)]), 7), gates = [spot(T1 - 24, 0), spot(T2 + 12, 0)].map((a) => ({ ...a, y: a.y - .4 })); many(pylon, stone, gates);
    for (const [a, e] of [[gates[0], -1], [gates[1], -1]]) { const d = new X.Mesh(new X.CircleGeometry(1.1, 26), goldM), h1 = new X.Mesh(new X.RingGeometry(1.25, 1.42, 32), sunM), f = e * 2.62; for (const o of [d, h1]) { o.position.set(a.x + Math.sin(a.r) * f, a.y + 11.1, a.z + Math.cos(a.r) * f); o.rotation.y = a.r + Math.PI; S.add(o); } }
    for (const m of [T1 - 34, T2 + 24]) for (const s of [-1, 1]) { fires.push(spot(m, s * (HW + 4.2))); } for (const s of [-1, 1]) { const a = spot(T2 + 40, s * (HW + 9)); needles.push({ ...a, y: a.y - .2 }); }
    const one = M({ map: rock(), roughness: .95 }); many(colossus(), one, figs); many(obelisk(), one, needles);
    // Rocks and pieces of wall half under the sand, all the way round.
    for (let k = 0; k < 150; k++) { const m = rnd() * len, o = (rnd() < .5 ? -1 : 1) * vary(HW + 7, 95), p = spot(m, o), [h1, d] = land(p.x, p.z); if (d < HW + 6 || Math.hypot(p.x - C.x, p.z - C.z) < HALF * 1.45 || Math.hypot(p.x - pool.x, p.z - pool.z) < 44) continue; const z1 = vary(.5, 2.4); rubble.push({ ...p, y: h1 + z1 * .15, r: rnd() * 6, a: vary(-.3, .3), sx: z1 * vary(1, 1.9), sy: z1 * vary(.5, 1), sz: z1 }); }
    const chip = new X.BoxGeometry(1, 1, 1, 2, 2, 2), cp = chip.attributes.position; for (let i = 0; i < cp.count; i++) { const a = cp.getX(i), b = cp.getY(i), c = cp.getZ(i), t = 1 - .1 * Math.abs(Math.sin(a * 9 + b * 17 + c * 5)) - (Math.abs(a) + Math.abs(b) + Math.abs(c) > 1.4 ? .12 : 0); cp.setXYZ(i, a * t, b * t, c * t); } many(join([chip], 3), stone, rubble);

    // The oasis: water, reeds of palm all round it, and a few more along the road.
    const water = new X.Mesh(new X.CircleGeometry(31, 40).rotateX(-Math.PI / 2), M({ color: 0x1d5a63, roughness: .06, metalness: .55 })); { const v = water.geometry.attributes.position; for (let i = 1; i < v.count; i++) { const a = Math.atan2(v.getZ(i), v.getX(i)), k = 1 + .16 * Math.sin(a * 3 + 1) + .08 * Math.sin(a * 5); v.setXYZ(i, v.getX(i) * k, 0, v.getZ(i) * k); } } water.position.set(pool.x, pool.y - .42, pool.z); S.add(water);
    const palms = [], stick = (x, z, s) => { const [h1, d] = land(x, z); if (d > HW + 4) palms.push({ d, x, z, y: h1 - .15, r: rnd() * 6, s: s || vary(.8, 1.35), b: vary(-.06, .06) }); }; for (let k = 0; k < 58; k++) { const a = rnd() * TAU, r = vary(37, 62); stick(pool.x + Math.cos(a) * r, pool.z + Math.sin(a) * r); } for (let k = 0; k < 46; k++) { const m = [vary(20, 330), vary(2600, 3650), vary(1080, 1850)][k % 3], p = spot(m, (rnd() < .5 ? -1 : 1) * vary(HW + 5.5, HW + 22)); for (let j = 0; j < 1 + rnd() * 2.4; j++) stick(p.x + vary(-3, 3), p.z + vary(-3, 3)); }
    { const pm1 = M({ map: frond(), alphaTest: .42, roughness: .85, vertexColors: true }), by = (q) => q.d < HW + 26 && gfx > 0; many(palm(), pm1, palms.filter(by)); many(palm(true), pm1, palms.filter((q) => !by(q))); }

    // Fires in stone bowls.
    many(join([slab(1.1, 1.5, 1.1, 0, 0, 0, .7), new X.CylinderGeometry(.95, .5, .6, 10).translate(0, 1.8, 0)], 3), stone, fires);
    const flame = pic(64, 128, (c) => { for (let k = 0; k < 26; k++) { const t = k / 26, y = 118 - t * 104, r = 24 * Math.pow(1 - t, .7) * (t < .16 ? .55 + t * 2.8 : 1) + 1, q = c.createRadialGradient(32, y, 0, 32, y, r); q.addColorStop(0, `rgba(255,${230 - 110 * t | 0},${150 - 130 * t | 0},.34)`); q.addColorStop(1, 'rgba(255,90,10,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 128); } }, false), fm = new X.SpriteMaterial({ map: flame, blending: X.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }), glow = new X.SpriteMaterial({ map: pic(64, 64, (c) => { const r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,170,80,.55)'); r.addColorStop(1, 'rgba(255,140,50,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }, false), blending: X.AdditiveBlending, depthWrite: false, transparent: true });
    const burn = fires.map((a) => { const s = new X.Sprite(fm), h1 = new X.Sprite(glow); s.center.set(.5, .06); s.position.set(a.x, a.y + 1.95, a.z); h1.position.set(a.x, a.y + 2.9, a.z); h1.scale.setScalar(7); S.add(s, h1); return s; });
    live = { root: g, wt, burn };
  }
  let was = performance.now(); (function frame() {
    const now = performance.now(), dt = Math.min(.05, (now - was) / 1000); was = now; requestAnimationFrame(frame); if (!live || garage || window.MAPTH !== DEF) return;
    live.wt.offset.x -= dt * .34; live.wt.offset.y += dt * .05; live.burn.forEach((s, k) => { const f = 1 + .13 * Math.sin(now * .013 + k * 2.1) + .08 * Math.sin(now * .031 + k); s.scale.set(1.5 * (2 - f), 3.1 * f, 1); });
  })();

  // The kickers stand at the edge of the road, two of them before the pyramid. u: laps from the start line, 130 m on from the first point.
  const LEN = 4433.7, at = (m) => (m - 130) / LEN, W = 2.8, O = 8.7;
  const DEF = { n: 'Pyramid Run', tm: 1, hw: 12, fog: [0xe6cba0, 0xd99a68, 0x1a1a2a], walls: true, pts: TRACKS.pyramid, build,
    sites: [{ k: 'jump', u: at(505), o: O, w: W, cap: 62 }, { k: 'jump', u: at(505), o: -O, w: W, cap: 62 }, { k: 'tunnel', u: at(PYR - TUN / 2), u2: at(PYR + TUN / 2), look: 'tomb' }, { k: 'jump', u: at(1790), o: -O, w: W }, { k: 'jump', u: at(2700), o: O, w: W }, { k: 'jump', u: at(3690), o: -O, w: W }] };
  MAPS.push(DEF);
  window.DESERT = { inside, DEF, spot, land, pyramid, fallen, blocks };
})();
