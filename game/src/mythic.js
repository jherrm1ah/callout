// Mythic skins: the paint of three skins, light that runs through it (level 2), rims and exhaust (3), a body kit that moves
// (4), and the full transformation with its entrance and its victory show (5). What a level costs is in shared/mythic.js;
// the paint's shader is in cars.js; the shelves are in vault.js. Exposes window.MYTHIC.
(() => {
  if (!window.MYTHICDATA || !window.SKINS || !window.GEARKIT || typeof load !== 'function') return;
  const D = window.MYTHICDATA, SK = window.SKINS, LAB = window.CARLAB, X = THREE, V3 = X.Vector3, PI = Math.PI, ART = SK.ART, { rng, bg, grad, poly, line, both, decal, brush, spots } = SK.pen;
  const cl = (x) => Math.max(0, Math.min(1, x)), ease = (a, b, t) => { const q = cl((t - a) / (b - a)); return q * q * (3 - 2 * q); }, rnd = (a, b) => a + Math.random() * (b - a);

  // ---- paint. Same sheet as every skin (skins.js): x -2.4 tail to 2.4 nose, |y| < 1 the top, |y| = 1.9 the sills.
  // The sheets whose name ends in ~ are the light: red = how bright, green / red = when the wave gets there, blue = glints.
  const lit = (g, on, at) => `rgb(${Math.round(255 * on)},${Math.round(255 * on * at)},0)`, black = (g) => { g.fillStyle = '#000'; g.fillRect(-2.5, -2, 5, 4); };
  const scale = (g, x, y, s) => { g.beginPath(); g.moveTo(x + .62 * s, y - .52 * s); g.lineTo(x + .62 * s, y + .52 * s); g.quadraticCurveTo(x - .1 * s, y + .64 * s, x - .78 * s, y); g.quadraticCurveTo(x - .1 * s, y - .64 * s, x + .62 * s, y - .52 * s); g.closePath(); };
  const scales = (f) => { const r = rng(77), s = .17; for (let i = 0, x = -2.55; x < 2.6; x += s * .74, i++) for (let y = -1.98 + (i % 2) * s * .48; y < 2.05; y += s * .96) f(x, y, s * (.95 + r() * .1), r(), r()); };
  const mix = (a, b, t) => '#' + new X.Color(a).lerp(new X.Color(b), cl(t)).getHexString();
  function hide(g, molten) {
    bg(g, molten ? '#d2440a' : '#080505');
    scales((x, y, s, a, b) => {
      const ay = Math.abs(y), ridge = Math.exp(-ay * ay * 26), belly = cl((ay - 1.25) / .6), t = .16 + .5 * belly + .5 * ridge + a * .16; scale(g, x, y, s * (molten ? .96 : 1));
      const q = g.createLinearGradient(x + s * .6, 0, x - s * .8, 0), d = molten ? '#0d0707' : '#160a09', e = molten ? mix('#1c0907', '#a8240a', t * .8) : mix('#2b100e', '#c0211a', t); q.addColorStop(0, d); q.addColorStop(.55, mix(d, e, .55)); q.addColorStop(1, e); g.fillStyle = q; g.fill();
      if (!molten) { g.lineWidth = .009; g.strokeStyle = '#050303'; g.stroke(); } g.beginPath(); g.moveTo(x + s * .35, y); g.lineTo(x - s * .7, y); g.lineWidth = .008; g.strokeStyle = molten ? '#e0561a' : mix('#4a1b16', '#ff7a5a', t * (.5 + b * .5)); g.globalAlpha = .7; g.stroke(); g.globalAlpha = 1;
    });
    both(g, () => { // claw marks behind the front wheel, and an eye over the lamp
      for (let i = 0; i < 4; i++) { const x = .55 - i * .17; poly(g, [[x + .30, 1.1 + i * .02], [x + .06, 1.44], [x - .16, 1.86], [x + .13, 1.48]], '#050303'); poly(g, [[x + .28, 1.13 + i * .02], [x + .06, 1.45], [x - .12, 1.8], [x + .105, 1.47]], molten ? '#fff0c4' : '#ff5a22'); }
      g.save(); g.translate(1.72, .56); g.rotate(-.42); g.beginPath(); g.moveTo(.3, 0); g.quadraticCurveTo(0, .19, -.3, 0); g.quadraticCurveTo(0, -.19, .3, 0); g.fillStyle = '#050303'; g.fill(); g.beginPath(); g.moveTo(.23, 0); g.quadraticCurveTo(0, .13, -.23, 0); g.quadraticCurveTo(0, -.13, .23, 0); const e = g.createRadialGradient(0, 0, .01, 0, 0, .2); e.addColorStop(0, '#fff2a8'); e.addColorStop(.5, '#ffa21a'); e.addColorStop(1, '#c02a08'); g.fillStyle = e; g.fill(); g.beginPath(); g.ellipse(0, 0, .018, .082, 0, 0, PI * 2); g.fillStyle = '#0a0404'; g.fill(); g.restore();
    });
    if (molten) both(g, () => { poly(g, [[2.5, 0], [2.5, 2], [2.2, 2], [2.25, 1.7], [2.1, 1.52], [2.24, 1.34], [2.06, 1.14], [2.22, .92], [2.0, .7], [2.18, .46], [1.96, .24], [2.1, 0]], '#cdb994'); poly(g, [[2.5, .3], [2.12, .36], [2.5, .44]], '#6a4a34'); });
  }
  const veins = (f) => { const r = rng(5); for (let i = 0; i < 9; i++) { const y0 = .1 + i * .21, a = .05 + r() * .05, b = r() * 6, w = .018 + r() * .022, p = []; for (let k = 0; k <= 46; k++) { const x = 2.45 - k * .107; p.push([x, y0 + a * Math.sin(x * 2.1 + b) + .025 * Math.sin(x * 7.3 + b * 2)]); } f(p, w); } };
  const run = (g, p, w, at) => { g.lineCap = 'round'; for (let k = 1; k < p.length; k++) line(g, [p[k - 1], p[k]], w, lit(g, 1, at(p[k], k / p.length))); };
  const nose = (p) => cl((2.45 - p[0]) / 4.95); // the wave starts at the nose
  function cloud(g, r, n, y0, y1, c0, c1) { for (let i = 0; i < n; i++) { const x = r() * 5.2 - 2.6, u = r(), y = y0 + (y1 - y0) * u, s = .16 + r() * .26; const q = g.createRadialGradient(x + s * .2, y - s * .35, s * .1, x, y, s); q.addColorStop(0, mix(c1, c0, u)); q.addColorStop(.75, mix(c1, c0, u * .8 + .2)); q.addColorStop(1, mix(c1, c0, u) + '00'); g.fillStyle = q; g.beginPath(); g.arc(x, y, s, 0, PI * 2); g.fill(); } }
  const bolts = (f) => { const r = rng(19); for (const [x, y, dx, dy, n, w] of [[2.35, .34, -.42, .12, 8, .05], [1.5, .82, -.3, .13, 7, .045], [.5, .2, -.34, .16, 8, .05], [-.2, .9, -.27, .12, 8, .05], [2.2, 1.24, -.4, .02, 9, .04], [-.9, .16, -.24, .1, 6, .04], [.7, 1.12, -.3, .09, 8, .055]]) {
    const at = r(), walk = (x, y, dx, dy, n, w, k0) => { const p = [[x, y]]; for (let i = 0; i < n; i++) { x += dx * (.6 + r() * .8); y += dy * (.5 + r()) + (i % 2 ? 1 : -1) * (.05 + r() * .08); p.push([x, y]); if (n > 3 && r() < .45) walk(x, y, dx * .55, (r() < .5 ? -1 : 1) * (.08 + r() * .1), 3, w * .55, k0 + i / 12); } f(p, w, at, k0); }; walk(x, y, dx, dy, n, w, 0); } };
  const taper = (g, p, w, c) => { for (let k = 1; k < p.length; k++) { const a = w * (1 - (k - 1) / p.length), b = w * (1 - k / p.length), dx = p[k][0] - p[k - 1][0], dy = p[k][1] - p[k - 1][1], l = Math.hypot(dx, dy) || 1, nx = -dy / l / 2, ny = dx / l / 2; poly(g, [[p[k - 1][0] + nx * a, p[k - 1][1] + ny * a], [p[k][0] + nx * b, p[k][1] + ny * b], [p[k][0] - nx * b, p[k][1] - ny * b], [p[k - 1][0] - nx * a, p[k - 1][1] - ny * a]], c); } };
  function storm(g, dark) {
    const r = rng(3); if (dark) { g.fillStyle = grad(g, -2.4, 2.4, [[0, '#05070a'], [.6, '#0c1016'], [1, '#1b222c']]); g.fillRect(-2.5, -2, 5, 4); } else bg(g, '#f0f2f4');
    both(g, () => { cloud(g, r, dark ? 150 : 90, dark ? .1 : 1.12, 1.95, dark ? '#07090d' : '#2a2f37', dark ? '#39434f' : '#c3c9d0'); if (!dark) { g.fillStyle = grad(g, -2.5, -.9, [[0, '#23272eff'], [1, '#23272e00']]); g.fillRect(-2.5, 0, 1.7, 2); } });
    both(g, () => { bolts((p, w) => { taper(g, p, w * 2.1, dark ? '#05070a' : '#14171c'); taper(g, p, w * (dark ? 1.3 : .8), dark ? '#eef5ff' : '#f8fbff'); }); });
    decal(g, -.12, .52, () => { g.beginPath(); g.arc(0, 0, .2, 0, PI * 2); g.fillStyle = dark ? '#eef3f8' : '#14171c'; g.fill(); poly(g, [[.03, -.15], [-.1, .03], [-.015, .03], [-.04, .15], [.1, -.03], [.015, -.03]], dark ? '#0b0e13' : '#f4f8fc'); });
    line(g, [[-2.5, 1.02], [2.5, 1.02]], .012, dark ? '#aebccb' : '#8d949d'); line(g, [[-2.5, -1.02], [2.5, -1.02]], .012, dark ? '#aebccb' : '#8d949d');
  }
  const ROWS = [1.06, 1.27, 1.48, 1.69], petals = (f) => { const r = rng(11); for (let i = 0; i < 46; i++) f(r() * 4.2 - 2.3, (r() < .5 ? -1 : 1) * (.08 + r() * .84), .035 + r() * .035, r() * 6.3, r()); };
  const petal = (g, x, y, s, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * 1.1, -s * .2, s * .18, s); g.lineTo(0, s * .72); g.lineTo(-s * .18, s); g.quadraticCurveTo(-s * 1.1, -s * .2, 0, -s); g.fillStyle = c; g.fill(); g.restore(); };
  function lacquer(g, war) {
    const P0 = war ? '#7c0c10' : '#efe9dc', P1 = war ? '#c4161a' : '#fffdf6', DK = war ? '#1a0506' : '#141416', CORD = war ? '#e8b04a' : '#c8161b'; bg(g, DK);
    both(g, () => {
      for (const y of ROWS) for (let x = -2.5; x < 2.5; x += .13) { const q = g.createLinearGradient(0, y, 0, y + .19); q.addColorStop(0, P1); q.addColorStop(.7, P0); q.addColorStop(1, mix(P0, '#000000', .45)); g.fillStyle = q; g.beginPath(); g.moveTo(x + .008, y); g.lineTo(x + .122, y); g.lineTo(x + .122, y + .15); g.quadraticCurveTo(x + .065, y + .205, x + .008, y + .15); g.fill(); line(g, [[x + .04, y + .02], [x + .04, y + .105]], .018, CORD); line(g, [[x + .09, y + .02], [x + .09, y + .105]], .018, CORD); }
      for (const y of ROWS) { line(g, [[-2.5, y - .015], [2.5, y - .015]], .03, CORD); line(g, [[-2.5, y + .125], [2.5, y + .125]], .014, CORD); }
      poly(g, [[2.5, 0], [2.5, .95], [1.0, .86], [-.2, .98], [-2.5, .92], [-2.5, .52], [-.6, .3], [.4, 0]], P1); poly(g, [[-2.5, 0], [.4, 0], [-.6, .3], [-2.5, .52]], DK);
      for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { const x = -2.35 + i * .2 + (j % 2) * .1, y = .06 + j * .13; for (const [k, w] of [[.1, .016], [.066, .012], [.034, .01]]) { g.beginPath(); g.arc(x, y, k, -PI * .5, PI * .5); g.lineWidth = w; g.strokeStyle = war ? '#e8b04a' : '#d9d4c8'; g.stroke(); } }
      line(g, [[2.5, .955], [1.0, .865], [-.2, .985], [-2.5, .925]], .022, CORD);
    });
    g.beginPath(); g.arc(1.42, 0, .46, 0, PI * 2); g.fillStyle = war ? '#e8b04a' : '#c8161b'; g.fill(); g.beginPath(); g.arc(1.42, 0, .53, 0, PI * 2); g.lineWidth = .018; g.strokeStyle = war ? '#ffe3a6' : '#141416'; g.stroke();
    { const r = rng(8); brush(g, r, .98, .2, 1.9, -.24, .1, war ? '#1a0506' : '#fffdf6', .03); brush(g, r, 1.1, -.28, 1.72, .3, .07, war ? '#1a0506' : '#fffdf6', -.03); }
    petals((x, y, s, a, b) => petal(g, x, y, s, a, b < .5 ? CORD : war ? '#ffd98a' : '#e2575a'));
  }
  Object.assign(ART, {
    wyrm: (g) => hide(g, false), wyrm5: (g) => hide(g, true), tempest: (g) => storm(g, false), tempest5: (g) => storm(g, true), ronin: (g) => lacquer(g, false), ronin5: (g) => lacquer(g, true),
    'wyrm~'(g) { black(g); both(g, () => veins((p, w) => run(g, p, w, nose))); g.globalCompositeOperation = 'lighter'; scales((x, y, s, a, b) => { if (a < .4) { scale(g, x, y, s * .86); g.fillStyle = `rgb(0,0,${20 + b * 230 | 0})`; g.fill(); } }); g.globalCompositeOperation = 'source-over'; },
    'wyrm5~'(g) { black(g); scales((x, y, s) => { scale(g, x, y, s); g.fillStyle = '#000'; g.fill(); g.lineWidth = .02; g.strokeStyle = lit(g, 1, nose([x])); g.stroke(); }); },
    'tempest~'(g) { black(g); both(g, () => bolts((p, w, at, k0) => run(g, p, w * .9, (q, k) => (at + (k0 + k) * .12) % .98))); g.globalCompositeOperation = 'lighter'; const r = rng(2); for (let i = 0; i < 260; i++) { const x = r() * 5 - 2.5, y = r() * 4 - 2; line(g, [[x, y], [x - .1, y + .012]], .012, `rgb(0,0,${20 + r() * 230 | 0})`); } g.globalCompositeOperation = 'source-over'; },
    'ronin~'(g) { black(g); both(g, () => { for (const y of ROWS) { const p = []; for (let x = 2.45; x > -2.5; x -= .1) p.push([x, y - .015]); run(g, p, .032, nose); } run(g, [[2.45, .953], [1.7, .908], [1, .865], [.4, .925], [-.2, .985], [-1, .964], [-1.7, .946], [-2.45, .926]], .024, nose); }); for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2; g.beginPath(); g.arc(1.42, 0, .53, a, a + PI / 19); g.lineWidth = .03; g.strokeStyle = lit(g, 1, i / 41); g.stroke(); } g.globalCompositeOperation = 'lighter'; petals((x, y, s, a, b) => petal(g, x, y, s * 1.05, a, `rgb(0,0,${20 + b * 230 | 0})`)); g.globalCompositeOperation = 'source-over'; },
  }); ART['tempest5~'] = ART['tempest~']; ART['ronin5~'] = ART['ronin~'];
  /** How the light moves on a level: strength, speed, how short the flash is, what is always lit. */
  const beat = (id, l) => ({ wyrm: [l > 4 ? 2.2 : 1.7, .42, 4.5, l > 4 ? .2 : .07], tempest: [l > 4 ? 3 : 2.4, .55, 10, .16], ronin: [l > 4 ? 2.2 : 1.7, .34, 8, .12] })[id];

  // ---- shapes
  const mats = {}; const std = (o) => new X.MeshStandardMaterial(o), glow = (r, g, b, k) => new X.MeshBasicMaterial({ color: new X.Color(r * k, g * k, b * k), toneMapped: false });
  /** shell and trim: the two solids; lit: the part that glows and beats. */
  const mat = (id) => mats[id] || (mats[id] = (() => { const h = D.of(id).hue, m = { wyrm: { shell: std({ color: 0x1c0d0b, metalness: .55, roughness: .42 }), trim: std({ color: 0xd8c7ab, metalness: .1, roughness: .5 }), web: std({ color: 0x240605, metalness: 0, roughness: .95, envMapIntensity: .35, side: X.DoubleSide, emissive: 0x160301 }) }, tempest: { shell: std({ color: 0xe6eaee, metalness: .6, roughness: .22 }), trim: std({ color: 0x1b1f26, metalness: .7, roughness: .35 }) }, ronin: { shell: std({ color: 0xa5121a, metalness: .3, roughness: .26 }), trim: std({ color: 0xc9983c, metalness: .95, roughness: .28 }), web: std({ color: 0xd6dade, metalness: 1, roughness: .16 }) } }[id]; m.lit = glow(...h, 2.1); m.lit.userData.base = m.lit.color.clone(); return m; })());
  function plate(pts, d, b = .006) { const s = new X.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); const g = new X.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -d / 2); return g; }
  /** A tube that thins out to a point: horns, claws, bones. */
  function horn(pts, r0, r1 = .004, n = 14, k = 8, pow = .8) {
    const c = new X.CatmullRomCurve3(pts.map((p) => new V3(...p))), f = c.computeFrenetFrames(n), pos = [], idx = []; for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPoint(t), r = r1 + (r0 - r1) * Math.pow(1 - t, pow); for (let j = 0; j < k; j++) { const a = j / k * PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r, N = f.normals[i], B = f.binormals[i]; pos.push(p.x + N.x * x + B.x * y, p.y + N.y * x + B.y * y, p.z + N.z * x + B.z * y); if (i < n) { const o = i * k + j, q = i * k + (j + 1) % k; idx.push(o, q, o + k, q, q + k, o + k); } } }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const put = (p, g, m, x = 0, y = 0, z = 0) => { const o = new X.Mesh(g, m); o.position.set(x, y, z); o.castShadow = m.type !== 'MeshBasicMaterial'; p.add(o); return o; };

  // Rims (level 3): made like the others in cars.js, outward along x, spokes laid round it.
  const spokes = (add, n, pts, m, w = .02, x = .085) => { for (let i = 0; i < n; i++) { const g = plate(pts, w).rotateY(PI / 2); g.translate(x, 0, 0); g.rotateX(i / n * PI * 2); add(g, m); } }, ring = (add, r, w, m, x) => { add(new X.TorusGeometry(r, w, 8, 44).rotateY(PI / 2), m).position.x = x; };
  Object.assign(LAB.WHEELS, {
    wyrm(add) { const M = mat('wyrm'); spokes(add, 7, [[-.032, .035], [.035, .035], [.085, .15], [.03, .266], [.012, .262], [.03, .16]], M.shell, .034); spokes(add, 7, [[.066, .12], [.085, .15], [.03, .266], [.05, .17]], M.trim, .012, .106); ring(add, .272, .006, M.lit, .121); ring(add, .052, .006, M.lit, .112); },
    tempest(add) { const M = mat('tempest'); spokes(add, 5, [[-.045, .035], [.035, .035], [.012, .125], [.066, .125], [-.012, .268], [.006, .168], [-.055, .168]], M.shell, .032); spokes(add, 5, [[-.13, .16], [-.07, .1], [-.09, .27], [-.16, .255]], M.trim, .02, .07); ring(add, .272, .007, M.lit, .121); },
    ronin(add) { const M = mat('ronin'); spokes(add, 4, [[-.02, .03], [.085, .11], [.012, .27], [-.05, .13]], M.trim, .03); spokes(add, 4, [[.0, .05], [.05, .115], [.01, .24], [-.02, .13]], M.shell, .012, .108); ring(add, .272, .006, M.lit, .121); ring(add, .05, .009, M.shell, .11); },
  });

  // ---- the body kit. K collects pivots: groups that move. go(o, q): q = {open 0..1 with speed, brake 0..1, t, dt}.
  function pivot(K, x, y, z, from, at, go, extra) { const o = new X.Group(); o.position.set(x, y, z); Object.assign(o.userData, { home: new V3(x, y, z), from: new V3(...from), at, go }, extra); K.add(o); K.userData.mv.push(o); return o; }
  const pipes = (id, S) => { const q = LAB.SPEC[id], k = q && q.pipes, L = k === 'quad' ? [[-.62, .36], [-.48, .36], [.48, .36], [.62, .36]] : k === 'chrome' ? [[-.58, .3], [-.44, .3], [.44, .3], [.58, .3]] : k === 'center' ? [[-.09, .44], [.09, .44]] : [[-.4, .42], [.4, .42]]; return L.map(([x, y]) => [x, y, S.face(-1, x, y).z]); };
  let soft = null; const dot = () => { if (soft) return soft; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 1, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.3, '#bbb'); q.addColorStop(.65, '#333'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return soft = new X.CanvasTexture(c); };
  const light = (h, k, o = {}) => new X.MeshBasicMaterial(Object.assign({ color: new X.Color(h[0] * k, h[1] * k, h[2] * k), blending: X.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: X.DoubleSide }, o));
  const flap = (w, c, t) => { const s = new X.Shape(); [[0, 0], [-c * .3, t], [-c * .75, t * .55], [-c, 0], [-c * .6, -t * .25]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); const g = new X.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(-PI / 2); return g; }; // hinged at its front edge, reaching back

  const BUILD = {
    wyrm(K, S, l, zR) {
      const M = mat('wyrm'), deck = (x, z) => S.top(x, z).y;
      for (const s of [-1, 1]) { // wings: bones, skin between them, a hot line along the edge
        const w = pivot(K, s * .66, deck(s * .66, -1.12) + .02, -1.12, [s * .8, .6, -.6], .1, (o, q) => { o.rotation.z = s * (.62 - .34 * q.open + .75 * q.brake + .03 * Math.sin(q.t * 3 + s)); o.rotation.y = s * (-.55 + .5 * q.open); o.rotation.x = .1 + .3 * q.brake; }), h = new X.Group(); h.scale.set(s * 1.2, 1.2, 1.2); w.add(h);
        const web = plate([[0, .16], [.36, .24], [.92, -.16], [.66, -.18], [.72, -.56], [.42, -.42], [.3, -.8], [.12, -.46], [0, -.34]], .008, 0).rotateX(-PI / 2); web.scale(1, 1, -1); put(h, web, M.web);
        for (const p of [[[0, .01, .16], [.18, .05, .23], [.36, .03, .24]], [[.34, .03, .24], [.66, .05, .07], [.95, 0, -.2]], [[.34, .03, .24], [.6, .04, -.14], [.74, 0, -.6]], [[.34, .03, .24], [.38, .04, -.3], [.31, 0, -.86]]]) put(h, horn(p, .03, .005, 10, 7, .7), M.shell); put(h, horn([[.36, .04, .24], [.4, .09, .33], [.46, .1, .42]], .024), M.trim);
        put(h, horn([[.36, .035, .22], [.66, .055, .05], [.93, .012, -.17]], .011, .004, 10, 5), M.lit); put(h, horn([[.36, .035, .22], [.6, .05, -.14], [.725, .012, -.56]], .009, .004, 10, 5), M.lit);
      }
      for (const [a, b, at] of [[-.62, -1.12, .3], [-1.34, zR + .22, .42]]) { const o = pivot(K, 0, 0, 0, [0, -.4, 0], at, (o, q) => { o.position.y = o.userData.home.y - .05 * (1 - q.open) + .008 * Math.sin(q.t * 4 + at * 20); }); for (let i = 0; i < 4; i++) { const z = a + (b - a) * i / 3, h = .1 + .07 * Math.sin((z + 2.3) * 1.5), g = plate([[.07, -.06], [-.09, -.06], [-.17, h], [-.02, h * .5]], .02).rotateY(-PI / 2); put(o, g, M.shell, 0, deck(0, z), z); put(o, horn([[0, h * .45, -.03], [0, h * .85, -.1], [0, h * 1.15, -.21]], .017), M.trim, 0, deck(0, z), z); } }
      const o = pivot(K, 0, 0, 0, [0, -.25, 0], .2, null); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = .78 - i * .42, p = S.side(s, z, .26); put(o, horn([[p.x - s * .02, .25, z], [p.x + s * .07, .19, z - .1], [p.x + s * .05, .15, z - .3]], .032), M.trim); }
      if (l < 5) return;
      const h = pivot(K, 0, 0, 0, [0, -.3, .3], .55, null, { front: true }); for (const s of [-1, 1]) { const a = S.top(s * .5, 1.42), y = a.y - .02; put(h, horn([[a.x, y, a.z], [a.x + s * .13, y + .13, a.z + .02], [a.x + s * .24, y + .25, a.z - .2], [a.x + s * .22, y + .33, a.z - .52]], .058, .004, 18, 9, .7), M.trim); put(h, horn([[a.x + s * .12, y - .02, a.z - .1], [a.x + s * .23, y + .06, a.z - .14], [a.x + s * .3, y + .11, a.z - .36]], .034), M.trim); }
      const j = pivot(K, 0, 0, 0, [0, -.2, .3], .7, (o, q) => { o.position.y = o.userData.home.y + .006 * Math.sin(q.t * 2.2); }, { front: true }); for (const x of [-.62, -.4, -.17, .17, .4, .62]) { const p = S.face(1, x, .3), b = Math.abs(x) > .5 ? 1.5 : 1; put(j, horn([[x, .34, p.z - .02], [x, .27, p.z + .07 * b], [x * .97, .2 - .04 * b, p.z + .05 * b]], .03 * b), M.trim); }
      for (const s of [-1, 1]) { const p = S.top(s * .55, 1.72), g = plate([[.15, .012], [0, .042], [-.15, -.014], [0, -.03]], .014, 0); g.rotateX(-PI / 2 + .35); g.rotateY(s * .38); put(j, g, M.lit, p.x, p.y + .03, p.z); }
      // The tail: three joints, each hanging on the one before.
      let up = pivot(K, 0, .6, zR + .02, [0, 0, -.6], .8, (o, q) => { o.rotation.y = .2 * Math.sin(q.t * 1.8); o.rotation.x = .1 + .05 * Math.sin(q.t * 1.1); }); const T = up;
      for (let i = 0; i < 3; i++) { const o = i ? new X.Group() : up, r = .075 - i * .018, e = new X.Group(); if (i) { o.position.z = -.3; up.add(o); } put(e, horn([[0, 0, .06], [0, .01, -.15], [0, 0, -.33]], r, r - .018, 6, 8, 1), M.shell); for (const z of [-.06, -.2]) put(e, horn([[0, r * .7, z + .04], [0, r + .05, z - .03], [0, r + .06, z - .12]], .02), M.trim); if (i === 2) { put(e, plate([[.05, 0], [-.12, .15], [-.42, 0], [-.12, -.15]], .014).rotateY(-PI / 2).rotateZ(PI / 2), M.trim, 0, 0, -.3); put(e, new X.SphereGeometry(.03, 10, 8), M.lit, 0, .02, -.36); } LAB.mergeParts(e); e.userData.keep = true; o.add(e); o.userData.bend = i; up = o; }
      const go0 = T.userData.go; T.userData.done = true; T.userData.go = (o, q) => { go0(o, q); o.traverse((c) => { if (c.userData.bend) c.rotation.y = .3 * Math.sin(q.t * 1.8 - c.userData.bend * .9); }); };
    },
    tempest(K, S, l, zR) {
      const M = mat('tempest'), y = Math.max(1.06, S.top(0, zR + .3).y + .24), z = zR + .16, o = pivot(K, 0, 0, 0, [0, .7, -.7], .15, null);
      put(o, flap(1.72, .3, .034), M.shell, 0, y, z + .12); for (const s of [-1, 1]) { const f = S.top(s * .46, zR + .36); put(o, plate([[f.z + .16, f.y - .05], [f.z - .04, f.y - .05], [z - .1, y - .004], [z + .06, y - .004]].map(([a, b]) => [-a, b]), .018).rotateY(PI / 2), M.trim, s * .46, 0, 0); put(o, plate([[-.2, -.12], [.2, -.04], [.08, .06], [.26, .1], [-.02, .3], [.04, .13], [-.16, .1]], .014).rotateY(PI / 2), M.trim, s * .87, y, z); put(o, plate([[.02, .02], [.2, .075], [.0, .24], [.055, .1]], .02, 0).rotateY(PI / 2), M.lit, s * .87, y, z); }
      const f = pivot(K, 0, y + .085, z - .06, [0, .9, -.9], .32, (o, q) => { o.rotation.x = -.42 * (1 - q.open) * (1 - q.brake) - 1.12 * q.brake; }); put(f, flap(1.66, .2, .024), M.shell); put(f, new X.BoxGeometry(1.6, .008, .012), M.lit, 0, .004, -.2);
      for (const s of [-1, 1]) { const p = S.side(s, .62, .42), b = pivot(K, p.x + s * .015, .42, .84, [s * .7, 0, .3], .25, (o, q) => { o.rotation.y = -s * (.12 + .3 * q.open + .3 * q.brake); }); put(b, plate([[0, -.17], [.42, -.2], [.54, .02], [.3, .06], [.5, .2], [.04, .13]].map(([a, c]) => [a, c]), .014).rotateY(PI / 2), M.shell); put(b, plate([[.06, -.02], [.44, -.02], [.3, .025], [.4, .1], [.1, .05]], .02, 0).rotateY(PI / 2), M.lit, s * .004, 0, 0);
        const c = S.face(1, s * .72, .3), d = pivot(K, 0, 0, 0, [s * .3, 0, .5], .35, null); put(d, plate([[0, 0], [s * .2, -.02], [s * .27, .1], [s * .02, .07]], .012).rotateX(.2), M.shell, c.x, .24, c.z - .06); }
      if (l < 5) return;
      const R0 = .64, w = pivot(K, 0, 1.0, zR + .74, [0, .8, 0], .55, (o, q) => { o.rotation.z += q.dt * (.7 + 2.6 * q.open); }); put(w, new X.TorusGeometry(R0, .02, 8, 56), M.shell); put(w, new X.TorusGeometry(R0 - .05, .006, 6, 56), M.lit);
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, d = new X.Group(); d.position.set(Math.cos(a) * R0, Math.sin(a) * R0, 0); d.rotation.z = a; w.add(d); put(d, new X.CylinderGeometry(.1, .1, .09, 22).rotateX(PI / 2), M.trim); put(d, new X.TorusGeometry(.1, .014, 8, 24), M.shell, 0, 0, .045); put(d, new X.TorusGeometry(.1, .014, 8, 24), M.shell, 0, 0, -.045); for (const e of [-1, 1]) put(d, plate([[.03, .06], [-.045, -.005], [.0, .0], [-.03, -.06], [.045, .005], [.0, .0]], .004, 0), M.lit, 0, 0, e * .05); }
      const arc = bolt(3, 9, D.of('tempest').hue); arc.position.set(0, 1.0, zR + .74); arc.userData.keep = true; K.add(arc); K.userData.arc = (q) => { if (q.t < (arc.userData.next || 0)) return; arc.userData.next = q.t + rnd(.05, .13); arc.visible = K.userData.on > .9 && Math.random() < .75; for (let i = 0; i < 3; i++) { const a = rnd(0, PI * 2), b = a + rnd(.8, 2.4); arc.userData.draw(i, [Math.cos(a) * R0, Math.max(-.2, Math.sin(a) * R0), 0], [Math.cos(b) * R0, Math.max(-.2, Math.sin(b) * R0), 0], .16, .02); } arc.userData.done(); };
    },
    ronin(K, S, l, zR) {
      const M = mat('ronin');
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { // shoulder plates: three to a side, each one lifting a little more than the one under it
        const p = S.top(s * .72, -1.22), o = pivot(K, p.x, p.y + .015 + i * .022, -1.22, [s * .7, .3, -.2], .1 + i * .1, (o, q) => { o.rotation.z = s * (-.42 + i * (.1 + .24 * q.open) + q.brake * .16 * (i + 1)); }), w = .34 - i * .035, d = .34 - i * .03, h = new X.Group(); h.scale.x = s; o.add(h);
        const pos = [], idx = [], n = 8; for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) { const u = a / n, v = b / n * 2 - 1; pos.push(u * w, .055 * Math.sin(u * PI) - .02 * v * v, v * d * (1 - .16 * u)); if (a < n && b < n) { const k = a * (n + 1) + b; idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } } const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); M.shell.side = X.DoubleSide; put(h, g, M.shell);
        put(h, new X.BoxGeometry(.014, .02, d * 1.72), M.trim, w, -.004, 0); for (const e of [.32, .66]) put(h, new X.BoxGeometry(.012, .008, d * 1.7 * (1 - .16 * e)), M.lit, w * e, .055 * Math.sin(e * PI) + .004, 0);
      }
      const y = Math.max(1.08, S.top(0, zR + .3).y + .25), z = zR + .12, st = pivot(K, 0, 0, 0, [0, .7, -.5], .2, null); for (const s of [-1, 1]) { const f = S.top(s * .5, zR + .36); put(st, plate([[-f.z - .08, f.y - .05], [-f.z + .1, f.y - .05], [-z + .05, y + .1], [-z - .03, y + .1]], .022).rotateY(PI / 2), M.trim, s * .5, 0, 0); }
      for (const s of [-1, 1]) { const o = pivot(K, 0, y + (s > 0 ? .075 : 0), z + (s > 0 ? -.05 : .04), [s * 2.2, 0, 0], .35 + (s > 0 ? .14 : 0), (o, q) => { o.rotation.z = s * (.02 + .16 * q.brake); o.rotation.x = -.12 - .7 * q.brake + .1 * q.open; }), h = new X.Group(); h.scale.x = s; o.add(h); // two swords, points to opposite sides
        const blade = plate([[-.62, .035], [.86, .05], [.99, .0], [.9, -.03], [-.62, -.045]], .008, .003).rotateX(-PI / 2); put(h, blade, M.web); put(h, new X.BoxGeometry(1.46, .012, .006), M.lit, .13, .003, -.012); put(h, new X.CylinderGeometry(.062, .062, .014, 20).rotateZ(PI / 2).scale(1, .7, 1), M.trim, -.63, 0, 0); put(h, new X.CylinderGeometry(.022, .024, .3, 10).rotateZ(PI / 2), M.shell, -.78, 0, 0); for (let i = 0; i < 4; i++) put(h, new X.TorusGeometry(.025, .005, 6, 10).rotateY(PI / 2 + .5), M.trim, -.68 - i * .065, 0, 0); }
      const lip = pivot(K, 0, 0, 0, [0, -.2, .4], .3, null); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const c = S.face(1, s * .74, .26 + i * .13); put(lip, plate([[0, 0], [s * .2, -.03], [s * .26, .05], [s * .05, .045]], .01).rotateX(.2), i ? M.trim : M.shell, c.x, .24 + i * .12, c.z - .05); }
      if (l < 5) return;
      const r = S.top(0, .12), cr = pivot(K, 0, r.y, r.z, [0, .9, .3], .6, (o, q) => { o.rotation.x = -.16 - .18 * q.open; }, { front: true }), A = []; for (let i = 0; i <= 18; i++) { const a = PI * (-.09 + 1.18 * i / 18); A.push([Math.cos(a) * .47, .5 - Math.sin(a) * .47]); } for (let i = 18; i >= 0; i--) { const a = PI * (-.09 + 1.18 * i / 18); A.push([Math.cos(a) * .4, .56 - Math.sin(a) * .47]); } put(cr, plate(A, .018), M.trim); put(cr, new X.CylinderGeometry(.09, .09, .03, 24).rotateX(PI / 2), M.shell, 0, .1, 0); put(cr, new X.TorusGeometry(.095, .01, 8, 28), M.lit, 0, .1, .012); put(cr, new X.TorusGeometry(.095, .01, 8, 28), M.lit, 0, .1, -.012);
      for (const s of [-1, 1]) { const p = S.top(s * .74, -1.62), o = pivot(K, p.x, p.y - .02, p.z, [0, -1, 0], .75, (o, q) => { o.rotation.x = -.1 - .32 * q.open; o.rotation.z = -s * .12; o.userData.wave(q); }); put(o, new X.CylinderGeometry(.011, .014, 1.16, 8), M.trim, 0, .58, 0); put(o, new X.CylinderGeometry(.008, .008, .3, 6).rotateX(PI / 2), M.trim, 0, 1.13, -.14); put(o, new X.SphereGeometry(.024, 10, 8), M.trim, 0, 1.18, 0); LAB.mergeParts(o); o.userData.done = true;
        const g = new X.PlaneGeometry(.27, .8, 6, 8).rotateY(PI / 2), P = g.attributes.position, b0 = P.array.slice(); g.translate(0, .72, -.15); const b1 = P.array.slice(), c = put(o, g, flag()); c.userData.keep = true; o.userData.wave = (q) => { for (let i = 0; i < P.count; i++) { const d = .135 - b0[i * 3 + 2], u = (.4 - b0[i * 3 + 1]) / .8; P.setX(i, b1[i * 3] + (d * .34 + u * .03) * Math.sin(q.t * (5 + 7 * q.open) - d * 13 - u * 4 + s)); } P.needsUpdate = true; }; }
    },
  };
  let flagM = null; function flag() { if (flagM) return flagM; const c = document.createElement('canvas'); c.width = 96; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#b3131a'; g.fillRect(0, 0, 96, 256); g.fillStyle = '#f6f1e6'; g.beginPath(); g.arc(48, 62, 32, 0, PI * 2); g.fill(); g.strokeStyle = '#b3131a'; g.lineWidth = 7; for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(34 + k * 13, 84); g.lineTo(62 + k * 13, 40); g.stroke(); } g.fillStyle = '#f6f1e6'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(14, 124 + i * 40); g.lineTo(48, 144 + i * 40); g.lineTo(82, 124 + i * 40); g.lineTo(82, 134 + i * 40); g.lineTo(48, 154 + i * 40); g.lineTo(14, 134 + i * 40); g.fill(); } const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; return flagM = std({ map: t, roughness: .8, side: X.DoubleSide, emissive: 0x1c0204 }); }

  /** n lightning bolts of k pieces each, drawn as two crossed ribbons so that they show from every side. */
  function bolt(n, k, h) {
    const g = new X.BufferGeometry(), P = new Float32Array(n * k * 24), I = []; for (let i = 0; i < n * k * 2; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); g.setAttribute('position', new X.BufferAttribute(P, 3)); g.setIndex(I); const o = new X.Mesh(g, light(h, 2.4)); o.frustumCulled = false; const a = new V3(), b = new V3(), d = new V3(), u = new V3(), w = new V3();
    o.userData.draw = (i, A0, B0, jit, wd) => { let q = i * k * 24; a.set(...A0); const e = new V3(...B0), s = a.clone(); for (let j = 1; j <= k; j++) { b.copy(s).lerp(e, j / k); if (j < k) b.x += rnd(-jit, jit), b.y += rnd(-jit, jit), b.z += rnd(-jit, jit); d.copy(b).sub(a).normalize(); u.set(-d.y, d.x, 0); if (u.lengthSq() < .01) u.set(1, 0, 0); u.normalize().multiplyScalar(wd); w.copy(d).cross(u).normalize().multiplyScalar(wd); for (const v of [u, w]) for (const [p, m] of [[a, 1], [a, -1], [b, 1], [b, -1]]) { P[q++] = p.x + v.x * m; P[q++] = p.y + v.y * m; P[q++] = p.z + v.z * m; } a.copy(b); } };
    o.userData.done = () => { g.attributes.position.needsUpdate = true; }; return o;
  }

  // Embers, sparks or petals round a level 5 car: one cloud of points.
  const bits = {}; function bit(id) { if (bits[id]) return bits[id]; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); if (id === 'ronin') { g.translate(16, 16); petal(g, 0, 0, 13, .5, '#fff'); } else { const q = g.createRadialGradient(16, 16, 0, 16, 16, 15); q.addColorStop(0, '#fff'); q.addColorStop(.35, '#ffffffc0'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; if (id === 'tempest') { g.beginPath(); g.moveTo(16, 0); g.lineTo(19, 13); g.lineTo(32, 16); g.lineTo(19, 19); g.lineTo(16, 32); g.lineTo(13, 19); g.lineTo(0, 16); g.lineTo(13, 13); g.fill(); } else g.fillRect(0, 0, 32, 32); } return bits[id] = new X.CanvasTexture(c); }
  function aura(id, n) {
    const g = new X.BufferGeometry(), P = new Float32Array(n * 3).fill(-50), V = new Float32Array(n * 4), h = D.of(id).hue, pet = id === 'ronin'; g.setAttribute('position', new X.BufferAttribute(P, 3)); const o = new X.Points(g, new X.PointsMaterial({ map: bit(id), color: pet ? new X.Color(.9, .12, .12) : new X.Color(h[0] * 2, h[1] * 2, h[2] * 2), size: pet ? .075 : .06, transparent: true, depthWrite: false, alphaTest: pet ? .3 : 0, blending: pet ? X.NormalBlending : X.AdditiveBlending, toneMapped: false, fog: false })); o.frustumCulled = false; o.userData.keep = true;
    o.userData.tick = (dt, q, boost) => { for (let i = 0; i < n; i++) { let t = V[i * 4 + 3] -= dt; if (t <= 0) { if (q.on < .5 || Math.random() > dt * (boost ? 30 : 5)) { P[i * 3 + 1] = -50; continue; } const s = Math.random() < .5 ? -1 : 1, r = boost ? 1.6 : 1; P[i * 3] = s * rnd(.5, 1.05) * r; P[i * 3 + 1] = rnd(.15, .9); P[i * 3 + 2] = rnd(-2.2, .8) * r; V[i * 4] = s * rnd(0, .35); V[i * 4 + 1] = pet ? rnd(-.05, .5) : rnd(.3, 1.1); V[i * 4 + 2] = rnd(-.3, .1); V[i * 4 + 3] = rnd(.7, 1.7); continue; } P[i * 3] += (V[i * 4] + (pet ? .5 * Math.sin(t * 5 + i) : .15 * Math.sin(t * 9 + i))) * dt; P[i * 3 + 1] += V[i * 4 + 1] * (boost ? 1.8 : 1) * dt; P[i * 3 + 2] += (V[i * 4 + 2] - Math.min(9, q.v * .3)) * dt; } g.attributes.position.needsUpdate = true; }; return o;
  }

  // ---- fitting it to a car
  const fitted = new Map(); // car group -> what it carries
  function drop(root) { const C = fitted.get(root); if (!C) return; fitted.delete(root); endShow(C); for (const o of C.all) { root.remove(o); o.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); for (const m of o.userData.own || []) m.dispose(); } }
  /** Puts level l of skin id on a car's group, or takes it off. */
  function fit(root, car0, id, l) {
    drop(root); if (!D.of(id) || !l) return null; const S = window.GEARKIT.probe(car0), zR = (LAB.SPEC[car0] || { zR: -2.2 }).zR, C = { root, car: car0, id, l, all: [], on: 1, p: root.position.clone(), v: 0, open: 0, brake: 0, t: Math.random() * 9 }; fitted.set(root, C);
    if (l > 2) C.ex = exhaust(C, S);
    if (l > 3) { const K = new X.Group(); K.name = 'mythkit'; K.userData = { keep: true, mv: [], on: 1 }; BUILD[id](K, S, l, zR); for (const o of K.userData.mv) { if (!o.userData.done) LAB.mergeParts(o); o.userData.keep = true; } root.add(K); C.K = K; C.all.push(K); }
    if (l > 4) { C.air = aura(id, 60); C.air.name = 'mythair'; root.add(C.air); C.all.push(C.air); C.air.userData.own = [C.air.material]; }
    return C;
  }
  function exhaust(C, S) {
    const h = D.of(C.id).hue, E = new X.Group(), L = pipes(C.car, S), z = Math.min(...L.map((p) => p[2])); E.name = 'mythpipes'; E.userData.keep = true; E.position.z = z - .035;
    const cone = (r, d) => { const G = new X.Group(); for (const [x, y] of L) { const g = new X.ConeGeometry(r, d, 12, 1, true); g.translate(0, d / 2, 0); g.rotateX(-PI / 2); put(G, g, C0, x, y, 0); } return G; }, C0 = light(h, 1.3, { opacity: .55 }), C1 = light([1, .9, .8], .9, { opacity: .5 }), GL = light(h, 1.5, { map: dot() }), RD = light(h, .5, { map: dot() });
    const a = LAB.mergeParts(cone(.06, .5)), b = cone(.032, .3); b.children.forEach((m) => { m.material = C1; }); LAB.mergeParts(b); const g = new X.Group(); for (const [x, y] of L) put(g, new X.PlaneGeometry(.34, .34).rotateY(PI), GL, x, y, -.01); LAB.mergeParts(g); // a glow in each pipe
    const r = put(E, new X.PlaneGeometry(1.7, 1.5).rotateX(-PI / 2), RD, 0, .03, -.55); r.renderOrder = 1; for (const o of [a, b, g]) { o.traverse((m) => { m.castShadow = false; }); E.add(o); } C.root.add(E); C.all.push(E); E.userData.own = [C0, C1, GL, RD];
    return (gas, dt) => { const k = .35 + .65 * gas, f = rnd(.8, 1.2); a.scale.z = k * f; b.scale.z = k * rnd(.75, 1.25); C0.opacity = .3 + .4 * gas; GL.color.setRGB(h[0], h[1], h[2]).multiplyScalar((.7 + 1.1 * gas) * f); RD.color.setRGB(h[0], h[1], h[2]).multiplyScalar(.08 + .2 * gas * f); };
  }

  // ---- shows: the entrance (the paint burns on from nose to tail while the kit flies in) and the victory
  let rampT = null; const ramp = () => { if (rampT) return rampT; const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'), q = g.createLinearGradient(0, 128, 0, 0); q.addColorStop(0, '#fff'); q.addColorStop(.25, '#777'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 4, 128); return rampT = new X.CanvasTexture(c); };
  function begin(C, kind, len) {
    endShow(C); const h = D.of(C.id).hue, w8 = C.id === 'tempest' ? .5 : 1, G = new X.Group(); G.name = 'mythshow'; G.userData.keep = true; const own = []; const add = (g, m) => { const o = new X.Mesh(g, m); o.frustumCulled = false; G.add(o); own.push(m); return o; };
    const s = C.show = { kind, t: 0, len, G, own, rings: [0, 1, 2].map(() => { const o = add(new X.RingGeometry(.93, 1, 72).rotateX(-PI / 2), light(h, 1.6 * w8)); o.position.y = .05; o.visible = false; return o; }), pillar: add(new X.CylinderGeometry(1.7, 1.9, 5, 40, 1, true).translate(0, 2.5, 0), light(h, .7 * w8, { map: ramp() })), hit: {} }; s.pillar.scale.set(1, .001, 1.35);
    if (kind === 'win') {
      if (C.id === 'wyrm') { const m = light(h, 1.5, { map: ramp() }); s.fire = [0, 1].map((k) => { const pos = [], uv = [], idx = [], n = 60; for (let i = 0; i <= n; i++) { const u = i / n, a = k * PI + u * PI * 3.2, r = 2.1 - .9 * u, y = .1 + u * 3.6, w = .42 * Math.sin(PI * Math.min(1, u * 1.05 + .04)); pos.push(Math.cos(a) * r, y - w, Math.sin(a) * r * 1.35, Math.cos(a) * r, y + w, Math.sin(a) * r * 1.35); uv.push(0, .15, 0, .75); if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return add(g, m); }); }
      if (C.id === 'tempest') { s.sky = bolt(5, 12, h); own.push(s.sky.material); G.add(s.sky); }
      if (C.id === 'ronin') { s.cut = [0, 1].map((k) => { const A = []; for (let i = 0; i <= 24; i++) { const a = -1.15 + 2.3 * i / 24; A.push([Math.sin(a) * 3, Math.cos(a) * 3 - 1.9]); } for (let i = 24; i >= 0; i--) { const a = -1.15 + 2.3 * i / 24; A.push([Math.sin(a) * 2.86, Math.cos(a) * 3 - 2 - .22 * Math.cos(a * 1.36)]); } const o = add(plate(A, .001, 0), light(h, 2.2)); o.position.set(0, 1.1, -.2); o.rotation.z = k ? .8 : -.8; o.visible = false; return o; }); }
    }
    C.root.add(G); sound(C, kind); return s;
  }
  function endShow(C) { const s = C.show; if (!s) return; C.show = null; C.root.remove(s.G); s.G.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); s.own.forEach((m) => m.dispose()); C.on = 1; wipe(C, -9); }
  const paintOf = (C) => { const m = C.root === car ? bodyM : (C.root.userData.P || {}).m || (([...(typeof ALL !== 'undefined' && ALL || []), ...bots].find((b) => b.g === C.root) || {}).P || {}).m; return m && m.userData.U; };
  const wipe = (C, w) => { const U = paintOf(C); if (U && U.myW) { U.myW.value = w; U.myC.value.setRGB(...D.of(C.id).hue); } };
  function perform(C, dt) {
    const s = C.show; s.t += dt; const t = s.t; if (t > s.len) return endShow(C); const pop = (i, at, r, len) => { const o = s.rings[i], u = (t - at) / len; o.visible = u > 0 && u < 1; if (!o.visible) return; const e = 1 - (1 - u) ** 3; o.scale.set(1 + r * e, 1, 1.2 + r * e); o.material.opacity = (1 - u) ** 1.5; };
    if (s.kind === 'enter') { wipe(C, t < 1.25 ? 2.5 - 5.1 * ease(.1, 1.25, t) : -9); C.on = ease(.45, 2.1, t); pop(0, .05, 2.4, .8); pop(1, 1.9, 4.5, .9); const p = ease(1.75, 2.0, t) * (1 - ease(2.05, 2.8, t)); s.pillar.scale.y = .001 + p; s.pillar.material.opacity = p; return; }
    C.on = 1; const T = t % 1.6; for (let i = 0; i < 3; i++) pop(i, Math.floor(t / 1.6) * 1.6 + i * .16, 6, 1.1); const a = Math.min(1, t * 3) * cl((s.len - t) / 1.2); s.pillar.scale.y = .001 + a * (.8 + .1 * Math.sin(t * 13)); s.pillar.material.opacity = a * .36;
    if (s.fire) s.fire.forEach((f) => { f.rotation.y = -t * 3.4; f.scale.set(1, .4 + .6 * a, 1); f.material.opacity = a; });
    if (s.sky && t > (s.next || 0)) { s.next = t + rnd(.06, .22); s.sky.visible = t < s.len - .8; for (let i = 0; i < 5; i++) { const b = rnd(0, PI * 2), r = rnd(1.6, 3.2), x = Math.cos(b) * r, z = Math.sin(b) * r * 1.3; if (Math.random() < .55) s.sky.userData.draw(i, [x + rnd(-1, 1), 7, z + rnd(-1, 1)], [x, 0, z], .3, .035); } s.sky.userData.done(); }
    if (s.cut) s.cut.forEach((o, i) => { const u = (T - .1 - i * .22) / .55; o.visible = u > 0 && u < 1; if (o.visible) { o.scale.setScalar(.7 + .5 * (1 - (1 - u) ** 3)); o.material.opacity = (1 - u) ** 1.2; } });
  }
  function sound(C, kind) {
    try { if (typeof A === 'undefined' || !A || A.state !== 'running' || !snd || C.root !== car && C.root.position.distanceTo(cam.position) > 30) return; const t = A.currentTime, len = kind === 'win' ? 2.6 : 2.3, f = { wyrm: 55, tempest: 82, ronin: 73.4 }[C.id], G = A.createGain(); G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(.32, t + (kind === 'win' ? .05 : 1.7)); G.gain.exponentialRampToValueAtTime(.001, t + len); G.connect(snd.out);
      const n = Math.ceil(A.sampleRate * len), b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < n; i++) { q += (Math.random() * 2 - 1 - q) * .2; d[i] = q; } const o = A.createBufferSource(), F = A.createBiquadFilter(); o.buffer = b; F.type = 'bandpass'; F.Q.value = .8; F.frequency.setValueAtTime(160, t); F.frequency.exponentialRampToValueAtTime(C.id === 'tempest' ? 3800 : 1500, t + (kind === 'win' ? .3 : 1.8)); F.frequency.exponentialRampToValueAtTime(120, t + len); o.connect(F); F.connect(G); o.start(t);
      for (const [m, a, w] of [[1, .5, 'sawtooth'], [1.5, .3, 'sawtooth'], [2, .3, 'triangle'], [C.id === 'ronin' ? 2.67 : 3, .22, 'triangle']]) { const v = A.createOscillator(), g = A.createGain(), l = A.createBiquadFilter(); v.type = w; v.frequency.setValueAtTime(f * m * (kind === 'win' ? 1 : .5), t); if (kind !== 'win') v.frequency.exponentialRampToValueAtTime(f * m, t + 1.8); g.gain.value = a * .5; l.type = 'lowpass'; l.frequency.value = 900; v.connect(l); l.connect(g); g.connect(G); v.start(t); v.stop(t + len); }
    } catch (e) {}
  }

  // ---- what the player owns
  const st = (() => { try { return D.clean(JSON.parse(load('apex-mythic') || '{}')); } catch (e) { return D.clean(null); } })(), keep = () => save('apex-mythic', JSON.stringify(st));
  let peek = 0; const lv = (id) => st.lv[id] || 0;
  /** The level that is worn: the highest owned, unless the player chose a lower one. */
  const shown = (id) => Math.max(1, Math.min(lv(id), D.level(cfg.My) || D.MAX)), level = (id) => peek || shown(id);
  /** [skin, level] on the player's car right now, looked at or worn, or null. */
  const now = () => { const id = SK.shown(); return D.of(id) ? [id, level(id)] : null; };
  /** Looks at a level without owning it. */
  function look(id, l) { peek = D.of(id) ? l || 0 : 0; SK.look(id); SK.redo(); }
  function wear(id, l) { peek = 0; if (l && l < lv(id)) cfg.My = l; else delete cfg.My; SK.wear(id); }
  /** Opens the next level. 0: done. More: that many gems short. -1: nothing left. */
  function buy(id, core) { const l = lv(id), p = D.next(l); if (!D.of(id) || !p) return -1; if (core) { if (!st.cores) return 1; st.cores--; } else { if (WALLET.gems < p) return p - WALLET.gems; WALLET.take('gems', p, `mythic ${id} ${l + 1}`); } st.lv[id] = l + 1; keep(); return 0; }
  const cores = (n) => { st.cores += Math.max(0, n | 0); keep(); };

  // ---- every frame
  let last = performance.now(), was = '', cnt = 0, arenaOn = false, played = false, home = true; const S0 = new V3();
  function mine() { const n = now(), k = n && bodyM && ORIG ? `${curCar} ${n} ${bodyM.uuid}` : ''; if (k === was) return; if (n && !(bodyM && applied)) return; was = k; if (n) fit(car, curCar, n[0], n[1]); else drop(car); apply('Wheels'); apply('Aero'); }
  const enter = (root) => { const C = fitted.get(root); if (C && C.l > 4) begin(C, 'enter', 2.9); }, win = (root) => { const C = fitted.get(root || car); if (C && C.l > 4) begin(C, 'win', 9); };
  const star = () => { const C = fitted.get(car); return !!(C && C.show && C.show.kind === 'win'); };
  function frame() {
    requestAnimationFrame(frame); const t = performance.now(), dt = Math.min(.05, (t - last) / 1000); last = t; try { mine(); } catch (e) { was = 'x'; }
    const c0 = typeof count === 'number' ? count : 0, on = !!(window.arena && arena.on); if (fitted.size) { if (!garage && c0 > 0 && cnt <= 0 || on && !arenaOn) for (const r of fitted.keys()) enter(r); const pl = !!(window.GARAGE && GARAGE.playing); if (played && !pl && garage) enter(car); played = pl; } cnt = c0; arenaOn = on; if (home !== garage) { home = garage; for (const C of fitted.values()) if (C.show && C.show.kind === 'win') endShow(C); }
    let top = 0; for (const C of fitted.values()) {
      if (!C.root.parent) { if (C.root !== car) drop(C.root); continue; } C.t += dt; if (dt > 0) { S0.copy(C.root.position).sub(C.p); const d = S0.length(); C.p.copy(C.root.position); if (d < 8) { const v = d / dt; C.a = (C.a || 0) * .8 + (v - C.v) / dt * .2; C.v += (v - C.v) * Math.min(1, dt * 8); } }
      const me = C.root === car, idle = garage && me, q = C.q || (C.q = {}); if (me) top = C.v; const open = idle ? .5 + .5 * Math.sin(C.t * .55) : cl((C.v - 12) / 38), brake = idle ? 0 : me ? (K.down && C.v > 6 ? 1 : 0) : cl((-(C.a || 0) - 6) / 10), win0 = C.show && C.show.kind === 'win';
      C.open += ((win0 ? 1 : open) - C.open) * Math.min(1, dt * 3); C.brake += (brake - C.brake) * Math.min(1, dt * 9); Object.assign(q, { open: C.open, brake: C.brake, t: C.t, dt, v: C.v, on: C.on });
      if (C.show) perform(C, dt); const far = !me && C.root.position.distanceToSquared(cam.position) > 3600;
      if (C.K) { C.K.visible = !far; if (!far) { C.K.userData.on = C.on; const hid = me && inside; for (const o of C.K.userData.mv) { const d = o.userData, u = C.on >= 1 ? 1 : ease(d.at * .75, d.at * .75 + .3, C.on); o.visible = u > .01 && !(hid && d.front); if (!o.visible) continue; o.position.copy(d.home).addScaledVector(d.from, 1 - u); o.scale.setScalar(Math.max(.05, u)); if (d.go) { const y = o.position.y; d.go(o, q); if (u < 1) o.position.y = y; } } if (C.K.userData.arc) C.K.userData.arc(q); } }
      if (C.ex) C.ex(idle ? .25 + .2 * Math.sin(C.t * 2) : me ? (K.up ? 1 : .2) : cl(.35 + (C.a || 0) * .1), dt); if (C.air) { C.air.visible = !far; if (!far) C.air.userData.tick(dt, q, !!C.show); }
    }
    LAB.MYT.value = (LAB.MYT.value + dt * (1 + Math.min(1.6, top / 45))) % 1000; for (const id in mats) { const m = mats[id].lit; m.color.copy(m.userData.base).multiplyScalar(id === 'tempest' ? .75 + (Math.sin(t / 90) * Math.sin(t / 37) > .55 ? .8 : 0) : .82 + .25 * Math.sin(t / 420)); }
  }
  requestAnimationFrame(frame);
  // Whoever wins with a level 5 skin gets the show, a friend on the other phone too.
  const hear = () => window.MODES ? MODES.ears.push((w, i) => { if (w === 'finish') end(i && i.won); }) : setTimeout(hear, 200); hear();
  function end(won) { if (won) return win(car); const b = bots.filter((q) => q.p > prog).sort((a, c) => c.p - a.p)[0]; if (b && fitted.has(b.g)) win(b.g); }

  window.MYTHIC = { D, LIST: D.LIST, st, lv, level, shown, now, look, wear, buy, cores, beat, fit, drop, enter: () => enter(car), win, end, star, fitted, get peek() { return peek; }, unpeek() { peek = 0; }, flame: () => { const n = now(); return n && n[1] > 2 ? n[0] : ''; } };
})();
