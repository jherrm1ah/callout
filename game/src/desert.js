// Pyramid Run: a desert circuit at sunset. The long straight goes right through a giant pyramid, with the sun behind it; the way
// back passes an old temple and an oasis. Glowing kickers stand at the edge of the road. Everything here is drawn by this file.
(() => {
  if (typeof MAPS === 'undefined' || typeof strip !== 'function' || !window.MAPKIT) return;
  const X = THREE, TAU = Math.PI * 2, clamp = (n, a, b) => Math.max(a, Math.min(b, n)), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, vary = (a, b) => a + rnd() * (b - a);
  const PTS = [[0,2,-130],[0,2.06,-90],[0,2.1,-50],[0,2.13,-10],[0,2.21,30],[0,2.36,70],[-0.4,2.43,81.9],[-1.7,2.5,93.7],[-3.7,2.59,105.4],[-6.6,2.69,116.9],[-10.3,2.81,128.2],[-14.7,2.94,139.2],[-19.9,3.08,149.8],[-25.8,3.23,160.1],[-32.5,3.39,169.9],[-39.8,3.55,179.3],[-47.7,3.71,188.1],[-56.3,3.87,196.4],[-86,4.39,223.1],[-115.7,4.82,249.9],[-145.4,5.07,276.7],[-175.2,5.17,303.4],[-204.9,5.18,330.2],[-234.6,5.12,357],[-264.3,5.05,383.7],[-294.1,5,410.5],[-323.8,5,437.2],[-353.5,5.02,464],[-383.2,5.05,490.8],[-413,5.08,517.5],[-442.7,5.12,544.3],[-472.4,5.16,571.1],[-502.1,5.19,597.8],[-531.9,5.23,624.6],[-561.6,5.26,651.4],[-591.3,5.28,678.1],[-621,5.3,704.9],[-630.2,5.3,712.3],[-640.1,5.3,718.8],[-650.6,5.29,724.2],[-661.6,5.29,728.5],[-673,5.29,731.7],[-684.6,5.28,733.7],[-696.4,5.28,734.4],[-708.2,5.27,734],[-719.9,5.26,732.4],[-731.3,5.24,729.5],[-742.4,5.23,725.5],[-753.1,5.21,720.4],[-763.1,5.2,714.2],[-772.5,5.18,707.1],[-781.1,5.16,699],[-788.8,5.13,690],[-795.6,5.11,680.4],[-816.8,5,646.4],[-838,4.41,612.5],[-859.2,3.5,578.6],[-866.4,3.18,568.2],[-874.5,2.86,558.6],[-883.6,2.54,549.9],[-893.4,2.23,542],[-904,1.95,535.1],[-915.2,1.68,529.3],[-926.9,1.45,524.6],[-939,1.26,521.1],[-951.4,1.12,518.7],[-995.9,1.05,512.5],[-1040.5,1.44,506.2],[-1051.8,1.59,504],[-1062.9,1.76,500.5],[-1073.5,1.95,495.8],[-1083.5,2.15,490.1],[-1092.8,2.36,483.2],[-1101.3,2.59,475.4],[-1108.8,2.82,466.6],[-1115.4,3.06,457.1],[-1120.9,3.31,447],[-1125.3,3.56,436.2],[-1128.4,3.81,425.1],[-1130.3,4.06,413.7],[-1130.9,4.31,402.2],[-1130.9,5.13,363.1],[-1130.9,5.84,324],[-1130.9,6.36,284.9],[-1130.9,6.88,245.8],[-1130.9,7.42,206.7],[-1130.9,7.96,167.6],[-1130.9,8.48,128.5],[-1130.9,8.96,89.4],[-1130.9,9.37,50.4],[-1130.9,9.69,11.3],[-1130.9,9.91,-27.8],[-1130.3,9.96,-39.8],[-1128.4,9.99,-51.7],[-1125.3,10.01,-63.4],[-1121,10.01,-74.6],[-1115.5,10,-85.3],[-1109,9.96,-95.4],[-1101.4,9.92,-104.8],[-1092.9,9.85,-113.3],[-1083.5,9.77,-120.9],[-1073.4,9.68,-127.5],[-1034.4,9.24,-150],[-995.5,8.68,-172.5],[-985.8,8.53,-178.6],[-976.6,8.37,-185.4],[-967.9,8.21,-192.9],[-959.9,8.04,-201],[-952.5,7.88,-209.8],[-945.7,7.71,-219],[-939.7,7.55,-228.8],[-934.5,7.39,-239],[-919.7,6.9,-270.7],[-904.9,6.31,-302.4],[-899.4,6.07,-312.9],[-892.8,5.83,-322.8],[-885.2,5.57,-331.9],[-876.7,5.3,-340.2],[-867.4,5.03,-347.5],[-857.4,4.76,-353.9],[-846.8,4.49,-359.2],[-835.7,4.22,-363.4],[-824.2,3.95,-366.4],[-812.5,3.69,-368.2],[-800.7,3.44,-368.9],[-760.7,2.7,-368.9],[-720.7,2.18,-368.9],[-680.7,1.99,-368.9],[-668.7,2.02,-368.4],[-656.8,2.09,-367],[-645.1,2.2,-364.6],[-633.6,2.36,-361.3],[-622.4,2.55,-357.1],[-611.5,2.78,-352],[-601.1,3.04,-346.1],[-575.7,3.79,-330.2],[-550.3,4.63,-314.3],[-539.6,4.99,-308.3],[-528.4,5.34,-303.5],[-516.8,5.69,-299.9],[-504.9,6.03,-297.4],[-492.7,6.36,-296.2],[-480.6,6.67,-296.2],[-468.4,6.96,-297.4],[-456.5,7.22,-299.9],[-444.9,7.46,-303.5],[-433.7,7.65,-308.3],[-423,7.81,-314.3],[-397.6,8.01,-330.2],[-372.1,7.87,-346.1],[-361.7,7.73,-352],[-350.9,7.53,-357.1],[-339.7,7.3,-361.3],[-328.2,7.04,-364.6],[-316.5,6.75,-367],[-304.6,6.44,-368.4],[-292.6,6.11,-368.9],[-249.5,4.9,-368.9],[-206.3,3.86,-368.9],[-163.2,3.12,-368.9],[-120,2.51,-368.9],[-108.3,2.36,-368.3],[-96.6,2.23,-366.6],[-85.2,2.11,-363.7],[-74.1,1.99,-359.7],[-63.5,1.89,-354.7],[-53.4,1.79,-348.6],[-43.9,1.71,-341.6],[-35.2,1.63,-333.7],[-27.2,1.57,-325],[-20.2,1.51,-315.5],[-14.2,1.47,-305.4],[-9.1,1.45,-294.8],[-5.2,1.44,-283.7],[-2.3,1.45,-272.2],[-0.6,1.47,-260.6],[0,1.5,-248.8],[0,1.66,-209.2],[0,1.85,-169.6]];
  const HALF = 122, TALL = 168, LAYERS = 56, GATE = 10;                       // the pyramid: half its base, its height, its courses of stone, and how far the gatehouse stands out
  const PYR = 732 + GATE, TUN = 2 * (HALF + GATE);                           // metres from the first point of the road to its middle

  // ------------------------------------------------------------------ pictures
  const pic = (w, h, f, rep = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; if (rep) t.wrapS = t.wrapT = X.RepeatWrapping; t.anisotropy = 8; return t; };
  const grit = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { const v = rnd() < .5 ? '60,38,16' : '255,232,190'; g.fillStyle = `rgba(${v},${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } };
  /** Courses of weathered sandstone. */
  const blocks = (rows, cols) => pic(512, 512, (g, w, h) => {
    const rh = h / rows, cw = w / cols; g.fillStyle = '#5d4426'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) { const shift = r % 2 ? cw / 2 : 0; for (let c = -1; c <= cols; c++) {
      const x0 = c * cw + shift + 1.5, y0 = r * rh + 1.5, l = 50 + ((r * 7 + ((c + cols) % cols) * 13) % 9) * 1.7, q = g.createLinearGradient(0, y0, 0, y0 + rh); q.addColorStop(0, `hsl(36,42%,${l + 9}%)`); q.addColorStop(.15, `hsl(35,40%,${l}%)`); q.addColorStop(1, `hsl(32,40%,${l - 9}%)`);
      g.fillStyle = q; g.beginPath(); const e = 4; g.moveTo(x0 + e, y0); g.lineTo(x0 + cw - 3 - e, y0); g.quadraticCurveTo(x0 + cw - 3, y0, x0 + cw - 3, y0 + e); g.lineTo(x0 + cw - 3, y0 + rh - 3 - e); g.quadraticCurveTo(x0 + cw - 3, y0 + rh - 3, x0 + cw - 3 - e, y0 + rh - 3); g.lineTo(x0 + e, y0 + rh - 3); g.quadraticCurveTo(x0, y0 + rh - 3, x0, y0 + rh - 3 - e); g.lineTo(x0, y0 + e); g.quadraticCurveTo(x0, y0, x0 + e, y0); g.fill(); } }
    for (let k = 0; k < 40; k++) { const x0 = rnd() * w, y0 = rnd() * h, q = g.createLinearGradient(0, y0, 0, y0 + 70); q.addColorStop(0, 'rgba(70,45,20,.22)'); q.addColorStop(1, 'rgba(70,45,20,0)'); g.fillStyle = q; g.fillRect(x0, y0, 3 + rnd() * 16, 70); }
    grit(g, w, h, 9000, .2);
  });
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
  function palm() {
    const V = [], T = [], I = [], R = 7, tall = 8.4, at = (t) => [1.5 * t * t, tall * t], put = (x, y, z, u, v) => { V.push(x, y, z); T.push(u, v); return V.length / 3 - 1; };
    for (let k = 0; k <= 6; k++) { const [cx, cy] = at(k / 6), r = .3 - .13 * k / 6 + (k === 0 ? .12 : 0); for (let j = 0; j <= R; j++) { const a = j / R * TAU; put(cx + Math.cos(a) * r, cy, Math.sin(a) * r, j / R, .02 + (k % 2) * .19); } }
    for (let k = 0; k < 6; k++) for (let j = 0; j < R; j++) { const a = k * (R + 1) + j, b = a + R + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const [tx, ty] = at(1); for (let f = 0; f < 13; f++) { const a = f / 13 * TAU + (f % 2) * .13, up = f % 3 === 0 ? 2.6 : f % 3 === 1 ? 1.4 : .3, L = 3.9 + (f % 4) * .3, ca = Math.cos(a), sa = Math.sin(a), base = V.length / 3;
      for (let k = 0; k <= 6; k++) { const s = k / 6, o = L * s * (1 - .13 * s), y = ty + up * s - 3.5 * s * s, w = .95 * (1 - .35 * s); for (const e of [-1, 0, 1]) put(tx + ca * o - sa * e * w, y - Math.abs(e) * .26, sa * o + ca * e * w, .5 + e * .5, .25 + .73 * s); }
      for (let k = 0; k < 6; k++) for (const e of [0, 1]) { const p = base + k * 3 + e; I.push(p, p + 3, p + 1, p + 1, p + 3, p + 4); } }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  /** Far things fade into the haze, but only half as fast as the road does: something this big is seen from everywhere. */
  const giant = (m, k = .42) => { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG\nfloat fogFactor=smoothstep(fogNear,fogFar*2.2,fogDepth)*${k.toFixed(2)}+${(1 - k).toFixed(2)}*smoothstep(fogFar*.9,fogFar*3.,fogDepth);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);\n#endif`); }; return m; };
  /** Courses of stone, each a little smaller, worn at the edges. gate: [half width, height] left open on the sides the road goes through. */
  function pyramid(half, tall, layers, gate, segs) {
    const V = [], T = [], C = [], quad = (a, b, c, d, u0, u1, v0, v1, k) => { V.push(...a, ...b, ...c, ...a, ...c, ...d); T.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); for (let i = 0; i < 6; i++) C.push(k, k * .985, k * .96); };
    const h1 = tall / layers, skin = Math.round(layers * .8);
    for (let L = 0; L < skin; L++) { const y0 = L * h1, y1 = y0 + h1, a = half * (1 - L / layers), b = half * (1 - (L + 1) / layers), n = Math.max(3, Math.round(segs * (1 - L / layers))), v0 = (L % 4) / 4;
      for (let s = 0; s < 4; s++) { let w0 = null; const turn = (o, f) => s === 0 ? [o, f] : s === 1 ? [f, -o] : s === 2 ? [-o, -f] : [-f, o]; for (let k = 0; k < n; k++) {
        const o0 = -a + 2 * a * k / n, o1 = -a + 2 * a * (k + 1) / n, worn = k && k < n - 1 ? vary(0, .5) + (rnd() < .07 ? 1.1 : 0) : 0, dn = rnd() < .08 ? h1 * .45 : rnd() * .16, f0 = a - worn, t0 = clamp(o0, -b, b), t1 = clamp(o1, -b, b), shade = .84 + rnd() * .26;
        const open = gate && s % 2 === 0 && y0 < gate[1], cut = (p, q) => { if (q - p < .01) return; const P1 = turn(p, f0), P2 = turn(q, f0), Q1 = turn(clamp(p, -b, b), b), Q2 = turn(clamp(q, -b, b), b); quad([P1[0], y0, P1[1]], [P2[0], y0, P2[1]], [P2[0], y1 - dn, P2[1]], [P1[0], y1 - dn, P1[1]], p / 11, q / 11, v0, v0 + .25, shade); quad([P1[0], y1 - dn, P1[1]], [P2[0], y1 - dn, P2[1]], [Q2[0], y1, Q2[1]], [Q1[0], y1, Q1[1]], p / 11, q / 11, v0 + .02, v0 + .22, shade * 1.06); };
        if (!open) cut(o0, o1); else { if (o0 < -gate[0]) cut(o0, Math.min(o1, -gate[0])); if (o1 > gate[0]) cut(Math.max(o0, gate[0]), o1); } } } }
    // The old smooth casing still holds at the top.
    const y0 = skin * h1, a = half * (1 - skin / layers) + 1.1, drop = y0 - 1.2; for (let s = 0; s < 4; s++) { const e = 8; for (let k = 0; k < e; k++) for (let j = 0; j < 8; j++) { const p = (o, r) => { const w = a * (1 - r), v = [o * w, w], q = s === 0 ? v : s === 1 ? [v[1], -v[0]] : s === 2 ? [-v[0], -v[1]] : [-v[1], v[0]]; return [q[0], drop + (tall - drop + .8) * r, q[1]]; }, q0 = -1 + 2 * k / e, q1 = -1 + 2 * (k + 1) / e, r0 = j / 8, r1 = (j + 1) / 8; if (j === 0 && rnd() < .5) continue; quad(p(q0, r0), p(q1, r0), p(q1, r1), p(q0, r1), k / 4, (k + 1) / 4, j / 4, (j + 1) / 4, 1.2 + rnd() * .12); } }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(T, 2)); g.setAttribute('color', new X.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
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
    for (const [o, h, t] of [[second, 78, 104], [third, 56, 74]]) { const m = new X.Mesh(pyramid(h, t, 30, null, 12), big); m.position.set(o.x, C.y - 2, o.z); m.rotation.y = C.r; S.add(m); }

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
    const palms = [], stick = (x, z, s) => { const [h1, d] = land(x, z); if (d > HW + 4) palms.push({ x, z, y: h1 - .15, r: rnd() * 6, s: s || vary(.8, 1.35), b: vary(-.06, .06) }); }; for (let k = 0; k < 58; k++) { const a = rnd() * TAU, r = vary(37, 62); stick(pool.x + Math.cos(a) * r, pool.z + Math.sin(a) * r); } for (let k = 0; k < 46; k++) { const m = [vary(20, 330), vary(2600, 3650), vary(1080, 1850)][k % 3], p = spot(m, (rnd() < .5 ? -1 : 1) * vary(HW + 5.5, HW + 22)); for (let j = 0; j < 1 + rnd() * 2.4; j++) stick(p.x + vary(-3, 3), p.z + vary(-3, 3)); }
    many(palm(), M({ map: frond(), alphaTest: .42, roughness: .85 }), palms);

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
  const LEN = 3731, at = (m) => (m - 130) / LEN, W = 2.8, O = 8.7;
  const DEF = { n: 'Pyramid Run', tm: 1, hw: 12, fog: [0xe6cba0, 0xd99a68, 0x1a1a2a], walls: true, pts: PTS, build,
    sites: [{ k: 'jump', u: at(505), o: O, w: W }, { k: 'jump', u: at(505), o: -O, w: W }, { k: 'tunnel', u: at(PYR - TUN / 2), u2: at(PYR + TUN / 2), look: 'tomb' }, { k: 'jump', u: at(1790), o: -O, w: W }, { k: 'jump', u: at(2700), o: O, w: W }] };
  MAPS.push(DEF);
  window.DESERT = { inside, DEF, spot, land };
})();
