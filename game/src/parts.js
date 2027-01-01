// Parts for weapons (shared/parts.js): the models of the sights, magazines, muzzles and grips, where each one sits on each gun, and what the player
// owns and has fitted. A part is built around its own zero in centimetres (x to the left, y up, z ahead) and then set on the gun's mount.
// Exposes window.PARTS {D, st, own, buy, set, on, stats, show, dress(model, id), roof(rig, id), make(partId), axis(id)}.
(() => {
  if (typeof THREE === 'undefined' || !window.PARTDATA || !window.HANDS || !window.FORGE) return;
  const X = THREE, D = window.PARTDATA, PI = Math.PI, V3 = X.Vector3, KEY = 'apex-parts', { std } = FORGE.tools, { kit, surfaces } = HANDS.tools;
  const st = D.clean((() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })()), save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const own = (id) => st.got.includes(id), on = (gun) => look && look.gun === gun ? look.on : st.on[gun] || {}; let look = null;       // look: something tried on in the shop, not yet bought
  /** Fits a part that is owned; '' puts the gun's own back. */
  function set(gun, slot, id) { if (id && (!own(id) || !D.fits(gun, id) || D.of(id).slot !== slot)) return false; const q = { ...st.on[gun] }; if (id) q[slot] = id; else delete q[slot]; if (Object.keys(q).length) st.on[gun] = q; else delete st.on[gun]; save(); return true; }
  /** 0: bought. More: that much short. -1: nothing to buy. */
  function buy(id) { const p = D.of(id); if (!p || own(id)) return -1; const lack = p.price - WALLET.have('coins'); if (lack > 0) return lack; if (!WALLET.take('coins', p.price, 'part-' + id)) return -1; st.got.push(id); save(); return 0; }

  // ---------------------------------------------------------------- what they are made of
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; return t; };
  let coats = null;
  /** The coating on a front lens: violet in the middle, blue and green to the rim, a pale window in it. */
  const coat = () => coats || (coats = canvas(256, 256, (c) => { const g = c.createRadialGradient(118, 108, 6, 128, 128, 128); g.addColorStop(0, '#6a4aa8'); g.addColorStop(.3, '#3a3a94'); g.addColorStop(.62, '#14406e'); g.addColorStop(.85, '#0d3a38'); g.addColorStop(1, '#050a0c'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#6a6a90'; c.beginPath(); c.ellipse(88, 74, 34, 16, -.7, 0, 7); c.fill(); c.fillStyle = '#5a2a3c'; c.beginPath(); c.ellipse(168, 186, 26, 10, -.7, 0, 7); c.fill(); }));
  function metals(dim) {
    const S = surfaces(), g = { roughnessMap: S.grain, bumpMap: S.grain, bumpScale: .0002 }, M = {
      body: std(dim, { color: 0x24262a, metalness: .72, roughness: .62, ...g }), dark: std(dim, { color: 0x141518, metalness: .55, roughness: .7, ...g }), steel: std(dim, { color: 0x888d95, metalness: .95, roughness: .42, ...g }), rubber: std(dim, { color: 0x121315, metalness: 0, roughness: .86, bumpMap: S.stipple, bumpScale: .0004 }), poly: std(dim, { color: 0x1c1d20, metalness: 0, roughness: .72, bumpMap: S.stipple, bumpScale: .0004 }),
      white: std(dim, { color: 0xb9bcc0, metalness: 0, roughness: .6 }), red: std(dim, { color: 0xa01418, metalness: 0, roughness: .5 }), brass: std(dim, { color: 0xc7964a, metalness: .95, roughness: .34 }), copper: std(dim, { color: 0xa8583a, metalness: .9, roughness: .36 }), hole: std(dim, { color: 0x030304, metalness: 0, roughness: 1 }),
      clear: std(dim, { color: 0x7fb0c8, metalness: .2, roughness: .04, transparent: true, opacity: .16, depthWrite: false, env: 1.5 }), amber: std(dim, { color: 0xd06a2a, metalness: .3, roughness: .04, transparent: true, opacity: .20, depthWrite: false, env: 1.5 }), hot: std(dim, { color: 0xd01810, metalness: 0, roughness: .4, emissive: 0xff1808, emissiveIntensity: .8 }), lamp: std(dim, { color: 0x40d8ff, metalness: 0, roughness: .3, emissive: 0x20c0f0, emissiveIntensity: 1.6 }) };
    M.lens = new X.MeshStandardMaterial({ map: coat(), metalness: .85, roughness: .06 }); M.lens.envMapIntensity = dim ? .9 : 1.7; M.body.userData.show = 1.5; M.dark.userData.show = 1.5; for (const k in M) M[k].name = 'sight-' + k; return M;
  }
  /** The bench: round, knurled, bolted and cut things in centimetres. */
  function bench(g, dim) {
    const k = kit(), M = metals(dim), c = .01, q = { M, k };
    q.box = (m, w, h, l, x, y, z, rx = 0) => k.box(m, w * c, h * c, l * c, x * c, y * c, z * c, rx); q.lathe = (m, p, y, z, x = 0) => k.add(m, new X.LatheGeometry(p.map(([a, b]) => new X.Vector2(a * c, b * c)), 36).rotateX(PI / 2), x * c, y * c, z * c);
    q.cut = (m, w, p, x = 0, b = .12, holes = []) => k.cut(m, w * c, p.map((v) => v * c), x * c, b * c, holes.map((h) => h.map((v) => v * c)));
    q.pin = (m, r, w, y, z, x = 0, n = 14) => k.add(m, new X.CylinderGeometry(r * c, r * c, w * c, n).rotateZ(PI / 2), x * c, y * c, z * c); q.post = (m, r, h, x, y, z, n = 14) => k.add(m, new X.CylinderGeometry(r * c, r * c, h * c, n), x * c, y * c, z * c); q.rod = (m, r, l, x, y, z, n = 14) => k.add(m, new X.CylinderGeometry(r * c, r * c, l * c, n).rotateX(PI / 2), x * c, y * c, z * c);
    q.ring = (m, r, t, y, z, x = 0) => k.add(m, new X.TorusGeometry(r * c, t * c, 8, 36), x * c, y * c, z * c);
    /** A plate seen from the front with a hole in it, l deep from z on. */
    q.frame = (m, out, inn, l, y, z, b = .08) => { const S = new X.Shape(), draw = (o, p) => { p.forEach(([a, e], i) => o[i ? 'lineTo' : 'moveTo'](a * c, e * c)); return o; }; draw(S, out); if (inn) S.holes.push(draw(new X.Path(), inn)); const e = new X.ExtrudeGeometry(S, { depth: (l - 2 * b) * c, bevelThickness: b * c, bevelSize: b * c, bevelOffset: -b * c, bevelSegments: 1, steps: 1, curveSegments: 8 }); e.translate(0, 0, b * c); e.userData.wear = 1; k.add(m, e, 0, y * c, z * c); };
    /** A knob with n teeth, l high, standing on (x, y, z) and pointing along `a`. */
    q.knob = (m, r, l, n, x, y, z, a = 'y', cap = M.dark) => { const S = new X.Shape(), t = PI / n; for (let i = 0; i < n * 4; i++) { const u = i / (n * 4) * 2 * PI, s = (i & 3) < 2 ? 1 : .925; S[i ? 'lineTo' : 'moveTo'](Math.cos(u + (i & 1 ? t * .3 : 0)) * r * s * c, Math.sin(u + (i & 1 ? t * .3 : 0)) * r * s * c); } const b = Math.min(.05, l * .2), e = new X.ExtrudeGeometry(S, { depth: (l - 2 * b) * c, bevelThickness: b * c, bevelSize: b * c, bevelOffset: -b * c, bevelSegments: 1, steps: 1 }); e.translate(0, 0, b * c); e.userData.wear = 1; const d = new X.CylinderGeometry(r * .8 * c, r * .84 * c, .06 * c, 24).rotateX(PI / 2).translate(0, 0, (l + .03) * c); for (const [G, mm] of [[e, m], [d, cap]]) { if (a === 'y') G.rotateX(-PI / 2); else if (a === 'x') G.rotateY(PI / 2); else if (a === '-x') G.rotateY(-PI / 2); k.add(mm, G, x * c, y * c, z * c); } };
    /** A coated lens that bulges a little; f 1 looks ahead, -1 back. */
    q.lens = (r, y, z, f = 1) => { const e = new X.SphereGeometry(r * 2.6 * c, 28, 8, 0, 2 * PI, 0, Math.asin(1 / 2.6)).rotateX(f * PI / 2), p = e.attributes.position, uv = e.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / (r * c) * .5, .5 + p.getY(i) / (r * c) * .5); const o = new X.Mesh(e, M.lens); o.position.set(0, y * c, (z - f * r * 2.6 * .92) * c); o.name = 'lens'; g.add(o); }; q.put = (o) => g.add(o);
    /** The foot every sight stands on: jaws round the rail, two cross bolts and a lever. Its top is at y h. */
    q.foot = (l, h, w = 2.5) => { q.cut(M.body, w, [-l / 2, 0, -l / 2, h - .15, -l / 2 + .15, h, l / 2 - .15, h, l / 2, h - .15, l / 2, 0]); for (const s of [-1, 1]) q.box(M.body, .5, .75, l * .94, s * (w / 2 - .05), -.18, 0); for (const z of [-l * .3, l * .3]) { q.pin(M.steel, .27, w + .5, .28, z, 0, 6); q.pin(M.dark, .16, w + .56, .28, z, 0, 6); } q.box(M.steel, .28, .5, l * .42, w / 2 + .32, .3, -l * .02); q.pin(M.steel, .36, .5, .3, l * .16, w / 2 + .25); };
    /** A riser with windows in it, from 0 up to h. */
    q.rise = (l, h, w = 2.1) => { const n = Math.max(1, Math.round(l / 3.4)), H = []; for (let i = 0; i < n && h > 1.4; i++) { const a = -l / 2 + .7 + i * (l - .8) / n, b = a + (l - .8) / n - .6; H.push([a, .5, b, .5, b - .3, h - .5, a + .3, h - .5]); } q.cut(M.body, w, [-l / 2, 0, -l / 2 + .35, h, l / 2 - .35, h, l / 2, 0], 0, .1, H); };
    q.ticks = (r, x, y, z, n = 12) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; k.add(M.white, new X.BoxGeometry(.0003, (i % 3 ? .0009 : .0016), .0003), (x + Math.sin(a) * r) * c, y * c, (z + Math.cos(a) * r) * c); } }; q.done = () => k.done(g); return q;
  }
  const oct = (w, h, e, y = 0) => [[-w / 2 + e, y], [w / 2 - e, y], [w / 2, y + e], [w / 2, y + h - e], [w / 2 - e, y + h], [-w / 2 + e, y + h], [-w / 2, y + h - e], [-w / 2, y + e]], circle = (r, y, n = 36) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 2 * PI) * r, y + Math.sin(i / n * 2 * PI) * r]);

  // ---------------------------------------------------------------- sights: one family, black with a little red. Each gives the height of its axis over the rail.
  // AIM: how far behind the middle of the sight the eye stands, in metres. GLASS: the radius of the glass of each scope, in centimetres; its rear face is always REAR ahead of the middle.
  const AIM = { firefly: .078, doorway: .078, halfway: .106, ridgeline: .106, farnorth: .106, highpoint: .106, irons: .125 }, GLASS = { halfway: 1.59, ridgeline: 1.77, farnorth: 2.03, highpoint: 2.58 }, REAR = -3;
  /** A rectangle with round corners, its middle at (0, y). */
  const soft = (w, h, r, y = 0, n = 7) => { const P = []; for (const [cx, cy, a] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]]) for (let i = 0; i <= n; i++) { const u = (a + i / n) * PI / 2; P.push([cx + Math.cos(u) * r, cy + y + Math.sin(u) * r]); } return P; };
  /** The housing under a window: a wide lower step, a lid with cut corners, two bolts, a battery cap. */
  function housing(q, h, w, H, z0, z1) {
    const { M } = q, l = z1 - z0, lid = [[-w / 2, h], [-w / 2, h + H * .55], [-w / 2 + .42, h + H], [w / 2 - .42, h + H], [w / 2, h + H * .55], [w / 2, h]]; q.frame(M.body, lid, null, l, 0, z0, .2); q.frame(M.dark, lid.map(([x, y]) => [x * 1.05, h + (y - h) * .5]), null, l * .8, 0, z0 + l * .12, .06);
    q.cut(M.body, w * .52, [z0 + l * .2, h + H - .05, z0 + l * .32, h + H + .14, z1 - l * .2, h + H + .14, z1 - l * .1, h + H - .05], 0, .05); q.box(M.dark, w * .30, .06, l * .28, 0, h + H + .15, z0 + l * .52); for (const s of [-1, 1]) { q.rod(M.steel, .15, .12, s * (w / 2 - .5), h + H * .42, z0 - .02, 6); q.box(M.hole, .5, .1, .08, s * w * .2, h + H * .34, z0 - .01); }
    q.pin(M.body, .55, .35, h + H * .45, z0 + l * .55, w / 2 + .1, 20); q.pin(M.steel, .36, .1, h + H * .45, z0 + l * .55, w / 2 + .32, 20); q.pin(M.red, .58, .07, h + H * .45, z0 + l * .55, w / 2 + .02, 20);
  }
  const SIGHT = {
    // The red dot: a low window with round corners on a small housing.
    firefly(q, up) {
      const { M } = q, h = 1 + up, a = h + 2.85, W = 2.9, H = 2.2; q.foot(4.6, 1); if (up > .3) q.rise(4.4, h); housing(q, h, 3.1, 1.25, -1.2, 1.7); q.box(M.body, 3.4, .5, 2.2, 0, h + .2, .5);
      q.frame(M.body, soft(W + .64, H + .62, .62, 0), soft(W, H, .40, 0).reverse(), .85, a, 1.1, .1); q.frame(M.dark, soft(W + .16, H + .16, .46, 0), soft(W - .08, H - .08, .38, 0).reverse(), .5, a, 1.25, .05);
      for (const s of [-1, 1]) { q.cut(M.body, .30, [-.2, h + .2, .5, a - .5, 1.3, a + .2, 1.8, a + .2, 1.9, h + .2], s * 1.72, .06); q.pin(M.steel, .17, .1, h + .9, 1.1, s * 1.9, 6); } q.box(M.red, .7, .06, .5, 0, a + H / 2 + .32, 1.5);
      q.k.add(M.clear, new X.PlaneGeometry(W * .01, H * .01), 0, a * .01, .0155); return a;
    },
    // The holographic one: a large window under a hood with thick walls.
    doorway(q, up) {
      const { M } = q, h = 1 + up, a = h + 3.15, W = 3.0, H = 2.45; q.foot(6.4, 1); if (up > .3) q.rise(6.2, h); housing(q, h, 3.5, 1.35, -1.5, 2.4); q.box(M.body, 4.0, .6, 3.0, 0, h + .2, .9);
      q.frame(M.body, soft(W + .5, H + .5, .5, 0), soft(W, H, .36, 0).reverse(), 1.0, a, 1.1, .09); q.frame(M.dark, soft(W + .14, H + .14, .42, 0), soft(W - .08, H - .08, .34, 0).reverse(), .5, a, 1.3, .05);
      q.frame(M.body, [[-2.38, h - .1], [-2.38, a + .7], [-1.85, a + 1.78], [1.85, a + 1.78], [2.38, a + .7], [2.38, h - .1]], [[-1.78, h - .1], [-1.78, a + .75], [-1.5, a + 1.36], [1.5, a + 1.36], [1.78, a + .75], [1.78, h - .1]].reverse(), 2.3, 0, 1.0, .12);
      for (const s of [-1, 1]) { for (const [y, z] of [[h + .7, 1.5], [h + .7, 2.8], [a + .5, 2.2]]) { q.pin(M.steel, .2, .12, y, z, s * 2.4, 6); q.pin(M.dark, .11, .16, y, z, s * 2.4, 6); } q.box(M.red, .06, .9, .12, s * 2.4, a - .6, 1.5); } for (let i = 0; i < 3; i++) q.box(M.dark, 2.6, .08, .26, 0, a + 1.80, 1.5 + i * .55);
      q.k.add(M.clear, new X.PlaneGeometry(W * .01, H * .01), 0, a * .01, .0155); return a;
    },
    halfway: (q, up) => prism(q, up, 'halfway', 2, 7), ridgeline: (q, up) => prism(q, up, 'ridgeline', 3, 9.5), farnorth: (q, up) => prism(q, up, 'farnorth', 4, 12), highpoint: (q, up) => prism(q, up, 'highpoint', 6, 16),
  };
  const nums = {}; const number = (n) => nums[n] || (nums[n] = canvas(128, 64, (c) => { c.fillStyle = '#e4e7ea'; c.font = '700 46px Inter,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n + 'x', 64, 34); }));
  /** A scope: a thick round eyepiece with a plate for its number under it, a knob on top and one on each side with a red band, a body, a bell in front. n: how many times nearer, l: how long. */
  function prism(q, up, id, n, l) {
    const { M } = q, r = GLASS[id], R = r * 1.34 + .18, h = 1 + up, a = h + R + .62, z = REAR, w = r * .9, bell = r * 1.12;
    // The eyepiece: a soft round edge, a groove, the bare lip at the glass.
    const arc = (c0, r0, k, a0, a1, m = 8) => Array.from({ length: m + 1 }, (_, i) => { const u = a0 + (a1 - a0) * i / m; return [c0 + Math.sin(u) * r0, .5 - Math.cos(u) * k]; }), mid = (r * 1.12 + R) / 2, half = (R - r * 1.12) / 2;
    q.lathe(M.body, [...arc(mid, half, .5, -PI / 2, PI / 2, 14), [R, 1.5], [R - .12, 1.62], [R - .12, 1.8], [R * .99, 1.9], [R * .99, 2.9], [R * .9, 3.1], [w * 1.3, 3.5], [w * 1.25, l - 2.2], [bell, l - 1.6], [bell * 1.1, l - 1.5], [bell * 1.1, l - .1], [bell * 1.04, l], [bell * .95, l - .05], [bell * .93, l - .8]], a, z);
    q.lathe(M.dark, [[r * 1.14, .55], [r * 1.10, .30], [r * 1.05, .34], [r * 1.0, .62], [r * .995, 1.2]].reverse(), a, z); q.ring(M.steel, r * 1.115, .035, a, z + .36); q.ring(M.dark, mid, .035, a, z + .02); for (let i = 0; i < 44; i++) { const u = i / 44 * 2 * PI; q.k.add(M.dark, new X.BoxGeometry(.0016, .0012, .0075).rotateZ(-u), Math.sin(u) * R * .01, (a + Math.cos(u) * R) * .01, (z + 2.4) * .01); }
    q.lens(bell * .92, a, z + l - .25); q.lens(r, a, z + .9, -1);
    // The knob on top, on shoulders that grow out of the body.
    const K = r * .48, zk = z + 2.5; q.frame(M.body, [[-K * 1.9, a + R * .78], [-K * 1.25, a + R + .22], [K * 1.25, a + R + .22], [K * 1.9, a + R * .78]], null, 1.9, 0, zk - .95, .12); q.post(M.dark, K * 1.02, .2, 0, a + R + .28, zk, 28); q.knob(M.body, K * 1.12, .62, 22, 0, a + R + .34, zk, 'y', M.body); q.box(M.white, .08, .05, .34, 0, a + R + 1.04, zk - .2); 
    for (const s of [-1, 1]) { const B = r * .62; q.cut(M.body, .9, [zk - 1.1, a - B * 1.15, zk - 1.1, a + B * 1.15, zk + 1.1, a + B * 1.15, zk + 1.1, a - B * 1.15], s * (R + .02), .2); q.pin(M.red, B * .98, .20, a, zk, s * (R + .50), 30); q.knob(M.body, B * 1.04, .55, 20, s * (R + .58), a, zk, s > 0 ? 'x' : '-x', M.body); q.pin(M.red, B * .5, .05, a, zk, s * (R + 1.2), 24); for (const u of [-1, 1]) { const x = s * R * .74, y = a + u * R * .74; q.rod(M.body, .34, 1.9, x * 1.02, y + u * .02, zk, 16); q.rod(M.steel, .17, 1.98, x * 1.02, y + u * .02, zk, 6); } q.box(M.red, .5, .1, 1.1, s * (R * .80), a + R * .67, zk); }
    // The plate with the number, and the mount: two steps, clamps with bolts at the sides.
    const pw = 1.05 + r * .22, py = a - R; q.frame(M.body, [[-pw * 1.25, py + .32], [-pw * .92, py - .74], [pw * .92, py - .74], [pw * 1.25, py + .32]], null, 1.3, 0, z + .02, .16); { const t = new X.MeshStandardMaterial({ map: number(n), metalness: 0, roughness: .6, transparent: true }); t.name = 'sight-number'; const e = new X.Mesh(new X.PlaneGeometry(.0132, .0066).rotateY(PI), t); e.position.set(0, (py - .22) * .01, (z + .01) * .01); q.put(e); }
    const m = Math.min(l - 3, 8) , c = z + .9 + m / 2; q.cut(M.body, 2.5, [c - m / 2, 0, c - m / 2, h - .2, c - m / 2 + .5, a - w, c + m / 2 - .5, a - w, c + m / 2, h - .2, c + m / 2, 0], 0, .12); q.box(M.body, 3.2, .8, m * .9, 0, .3, c); for (const s of [-1, 1]) { q.box(M.body, .55, 1.2, m * .8, s * 1.55, .1, c); q.cut(M.body, .5, [c - m * .36, .5, c - m * .28, h + .35, c + m * .28, h + .35, c + m * .36, .5], s * 1.42, .08); for (const d of [-.26, .26]) { q.pin(M.steel, .3, .3, .25, c + d * m, s * 1.85, 6); q.pin(M.dark, .17, .36, .25, c + d * m, s * 1.85, 6); } }
    return a;
  }
  /** Plain sights, for a gun without any other: a block with two ears that bend toward each other and a small ring between them, and far ahead a post with a lit dot. y, z: the line of sight, f: where the post stands, b: how high the barrel is there. */
  function irons(g, y, z, f, b, dim) {
    const o = group(g, 'sight', 0, 0, 0), q = bench(o, dim), { M } = q, ear = (s) => [[1.02, -1.3], [1.5, -1.3], [1.62, -.5], [1.56, .2], [1.22, .74], [.82, .98], [.74, .82], [1.02, .5], [1.16, 0], [1.14, -.6]].map(([x, v]) => [x * s, y + v]); for (const s of [-1, 1]) q.frame(M.body, s > 0 ? ear(1) : ear(-1).reverse(), null, .9, 0, z - .2, .08);
    q.frame(M.body, [[-1.62, y - 2.3], [-1.62, y - 1.5], [-1.3, y - 1.18], [1.3, y - 1.18], [1.62, y - 1.5], [1.62, y - 2.3]], null, 1.7, 0, z - .5, .1); q.ring(M.body, .74, .10, y, z + .2); q.box(M.body, .34, .6, .24, 0, y - 1.02, z + .2); for (const s of [-1, 1]) { q.pin(M.body, .42, .4, y - 1.75, z + .3, s * 1.75, 18); q.pin(M.steel, .24, .1, y - 1.75, z + .3, s * 1.97, 6); }
    q.box(M.dark, .34, 1.6, .3, 0, y - .86, f); q.k.add(M.hot, new X.SphereGeometry(.0024, 14, 10), 0, y * .01, (f - .2) * .01); q.ring(M.body, 2.0, .15, y, f); const t = y - 1.9, d = Math.max(.5, t - b); q.box(M.body, .8, d, 1.1, 0, t - d / 2, f); q.done(); tidy(o);
  }

  // ---------------------------------------------------------------- magazines: z the middle of the well, y its mouth, w along the gun, t half as thick, L long, lean and curve ahead
  function magazine(q, o, kind) {
    const { M } = q, L = o.L * (kind === 'longmag' ? 1.42 : 1), mid = (v) => (o.lean || 0) * v + (o.curve || 0) * v * v, T = o.t * 2, w = o.w;
    const strip = (m, a, b, v0, v1, th, x = 0, bev = .08) => { const P = [], n = 9; for (let i = 0; i <= n; i++) { const v = v0 + (v1 - v0) * i / n; P.push(mid(v) + w * a, -v); } for (let i = n; i >= 0; i--) { const v = v0 + (v1 - v0) * i / n; P.push(mid(v) + w * b, -v); } q.cut(m, th, P, x, bev); };
    const one = (x) => {
      strip(M.poly, -.5, .5, -1.6, L - .6, T, x, .22); strip(M.poly, -.5, -.36, .3, L - .6, T + .22, x); strip(M.poly, .36, .5, .3, L - .6, T + .22, x); strip(M.dark, -.08, .08, .3, L - 1, T + .16, x); const n = Math.max(3, Math.round(L / 1.5)); for (let i = 1; i < n; i++) { const v = i * (L - 1) / n; for (const [a, b] of [[-.32, -.12], [.12, .32]]) strip(M.dark, a, b, v, v + .32, T + .16, x, .05); }
      { const v = L - .8, z = mid(v); q.cut(M.rubber, T + .7, [z - w * .56, -v, z + w * .56, -v, z + w * .6 + .3, -v - 1.0, z + w * .5, -v - 1.35, z - w * .5, -v - 1.35, z - w * .58, -v - 1.0], x, .2); for (let i = 0; i < 3; i++) q.box(M.dark, T + .76, .16, w * .5, x, -v - .35 - i * .28, z); }
      for (let i = 0; i < 4; i++) { const v = L * (.26 + i * .17), z = mid(v) - w * .22; q.pin(M.hole, .36, T + .3, -v, z, x, 14); q.pin(M.brass, .26, T + .34, -v, z, x, 12); }
      for (const s of [-1, 1]) q.box(M.steel, .16, .8, w * .7, x + s * (T / 2 - .12), 1.75, 0); for (let i = 0; i < 2; i++) { const y = 1.75 + i * .5 - .35, e = (i ? .2 : -.2) * o.t; q.rod(M.brass, Math.min(.5, o.t * .42), w * .56, x + e, y, -w * .12); q.k.add(M.copper, new X.ConeGeometry(Math.min(.0042, o.t * .0036), w * .0028, 12).rotateX(PI / 2), (x + e) * .01, y * .01, w * .003); }
    };
    if (kind === 'twinmag') { const d = T + .75; one(0); one(-d); const v = L * .52, z = mid(v); q.cut(M.body, T * 2 + 1.7, [z - w * .56, -v + 1, z + w * .56, -v + 1, z + w * .62, -v - 1.4, z - w * .5, -v - 1.4], -d / 2, .18); for (const e of [-.25, .3]) q.pin(M.steel, .3, T * 2 + 1.95, -v - .2, z + w * e, -d / 2, 6); return L; }
    if (kind === 'roundhouse') {
      const R = 5.4, y = -(3.4 + R), z = mid(4); strip(M.poly, -.5, .5, -1.6, 4.4, T, 0, .2); strip(M.dark, -.54, .54, 2.2, 5, T + .6, 0, .2); const disc = (m, r, th, b = .3, h = []) => { const P = []; for (let i = 0; i < 44; i++) P.push(z + Math.sin(i / 22 * PI) * r, y + Math.cos(i / 22 * PI) * r); q.cut(m, th, P, 0, b, h); };
      disc(M.poly, R, 5.0, .5); disc(M.dark, R + .14, 3.4, .2); disc(M.poly, R + .22, 1.0, .1); disc(M.dark, R * .84, 5.3, .12); disc(M.poly, R * .74, 5.5, .12); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, b = a + .2, P = []; for (const [rr, an] of [[1.7, a - .16], [R * .7, a - .05], [R * .7, b - .04], [1.7, b + .06]]) P.push(z + Math.sin(an) * rr, y + Math.cos(an) * rr); q.cut(M.dark, 5.7, P, 0, .06); }
      q.pin(M.steel, 1.25, 5.9, y, z, 0, 28); q.pin(M.dark, .8, 6.0, y, z, 0, 6); for (let i = 0; i < 22; i++) { const a = i / 22 * 2 * PI; q.k.add(M.dark, new X.BoxGeometry(.034, .0035, .006), 0, (y + Math.cos(a) * (R + .16)) * .01, (z + Math.sin(a) * (R + .16)) * .01, a); } for (let i = 0; i < 5; i++) { const a = 2.2 + i * .3; q.pin(M.hole, .42, 5.35, y + Math.cos(a) * R * .9, z + Math.sin(a) * R * .9); q.pin(M.brass, .3, 5.45, y + Math.cos(a) * R * .9, z + Math.sin(a) * R * .9); }
      return 3.4 + R * 2;
    }
    one(0); return L;
  }
  // ---------------------------------------------------------------- muzzles, from z 0 ahead; r: the barrel. Each gives its length.
  const MUZZLE = {
    anchor(q, r) { const { M } = q, R = r + .72; q.lathe(M.steel, [[r, 0], [r + .3, .1], [r + .3, .9], [r, 1]], 0, 0); q.knob(M.dark, R * .94, .7, 20, 0, 0, .9, 'z', M.steel); q.lathe(M.body, [[r, 0], [R, .25], [R, 5.2], [R * .9, 5.6], [.55, 5.6], [.5, 4.6]], 0, 1.5); for (let i = 0; i < 3; i++) { const z = 2.5 + i * 1.45; q.cut(M.hole, R * 2.02, [z, -R * .42, z + .3, R * .42, z + 1.05, R * .42, z + .75, -R * .42], 0, .01); q.box(M.steel, R * 2.1, .1, .8, 0, R * .5, z + .55); for (const s of [-1, 1]) q.rod(M.hole, .17, .02, 0, 0, 7.1); } q.rod(M.hole, .5, .04, 0, 0, 7.1, 20); return 7.1; },
    hush(q, r) { const { M } = q, R = Math.max(1.85, r + .85); q.lathe(M.steel, [[r, 0], [r + .3, .1], [r + .3, 1], [r, 1]], 0, 0); q.knob(M.dark, R * .97, 2.0, 30, 0, 0, .8, 'z', M.body); q.lathe(M.body, [[r, 0], [R, .2], [R, 13.2], [R * .94, 13.6], [R * .94, 14.6], [R * .86, 15], [.62, 15], [.55, 14]], 0, 2.8); for (const z of [3.4, 4.0, 15.6]) q.ring(M.dark, R, .09, 0, z); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; q.k.add(M.dark, new X.BoxGeometry(.0042, .0012, .092), Math.sin(a) * R * .0099, Math.cos(a) * R * .0099, .098, 0, 0, -a); } for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; q.rod(M.hole, .17, .06, Math.sin(a) * R * .62, Math.cos(a) * R * .62, 17.79); } q.rod(M.hole, .56, .06, 0, 0, 17.8, 20); q.box(M.white, .05, .05, 1.6, 0, R + .02, 13.2); return 17.8; },
    longbore(q, r) { const { M } = q, R = r + .28; q.knob(M.steel, r + .62, 1.0, 22, 0, 0, 0, 'z', M.dark); q.lathe(M.body, [[r, 0], [R, .2], [R, 10.6], [r + .1, 11]], 0, .9); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; q.k.add(M.dark, new X.CylinderGeometry(.0017, .0017, .084, 8).rotateX(PI / 2), Math.sin(a) * R * .01, Math.cos(a) * R * .01, .064); } q.lathe(M.steel, [[r, 0], [r + .5, .15], [r + .5, .8], [r + .42, 1.0], [r + .42, 1.1]], 0, 11.2); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; q.k.add(M.steel, new X.BoxGeometry(.0042, .0026, .026), Math.sin(a) * (r + .28) * .01, Math.cos(a) * (r + .28) * .01, .135, 0, 0, -a); } q.ring(M.steel, r + .26, .15, 0, 14.8); q.rod(M.hole, r * .75, 2.6, 0, 0, 13.4, 18); return 14.9; },
  };
  // ---------------------------------------------------------------- under the barrel, hanging from y 0. Each gives where the hand is: [down, ahead].
  const claw = (q, l) => { const { M } = q; q.cut(M.body, 2.5, [-l / 2, 0, l / 2, 0, l / 2 - .3, -1.0, -l / 2 + .3, -1.0]); for (const s of [-1, 1]) q.box(M.body, .5, .7, l * .92, s * 1.2, .1, 0); q.pin(M.steel, .28, 3.1, -.35, 0, 0, 6); };
  const GRIP = {
    upright(q) { const { M } = q, c = .01; claw(q, 4.4); const P = [[0, -10.6], [1.2, -10.5], [1.62, -10.1], [1.66, -9.2], [1.42, -8.6], [1.34, -6.4], [1.48, -4], [1.42, -2.2], [1.72, -1.2], [1.72, -.9], [0, -.9]]; q.k.add(M.poly, new X.LatheGeometry(P.map(([a, b]) => new X.Vector2(a * c, b * c)), 30)); for (let i = 0; i < 9; i++) q.k.add(M.rubber, new X.TorusGeometry((1.38 + .06 * Math.cos(i * .8)) * c, .13 * c, 8, 30).rotateX(PI / 2), 0, (-3 - i * .66) * c, 0); q.k.add(M.dark, new X.TorusGeometry(1.66 * c, .1 * c, 8, 30).rotateX(PI / 2), 0, -9.6 * c, 0); q.pin(M.steel, .4, 3.5, -1.5, 0, 0, 16); return [-5.6, 0]; },
    slant(q) { const { M } = q; claw(q, 9); q.cut(M.poly, 2.6, [-4.4, -.9, 4.6, -.9, 5.0, -1.8, 4.3, -2.9, -1.6, -5.0, -3.6, -4.6, -4.8, -2.6], 0, .5, [[-2.6, -1.7, 2.4, -1.7, -1.4, -3.4, -2.8, -3.2]]); for (let i = 0; i < 6; i++) { const z = 3.4 - i * 1.0, y = -3.22 - i * .36; q.box(M.dark, 2.3, .22, .34, 0, y, z, .35); } return [-3.2, .8]; },
    redline(q) { const { M } = q; claw(q, 6.6); q.cut(M.poly, 3.2, [-3.6, -.8, 3.4, -.8, 4.0, -1.4, 4.0, -3.0, 3.2, -3.6, -3.0, -3.6, -3.6, -3.0], 0, .3); q.cut(M.dark, 3.36, [-2.6, -1.4, 1.6, -1.4, 1.6, -3.0, -2.6, -3.0], 0, .06); q.lathe(M.body, [[.3, 0], [.86, 0], [.86, 1.0], [.66, 1.1], [.6, .7]], -2.2, 3.7, .75); q.lathe(M.body, [[.3, 0], [.72, 0], [.72, .8], [.55, .9]], -2.2, 3.7, -.85); q.rod(M.hot, .58, .1, .75, -2.2, 4.5, 20); q.rod(M.steel, .5, .1, -.85, -2.2, 4.4, 20); q.box(M.red, .06, .5, .9, 1.7, -2.2, -.6); q.box(M.white, .05, .14, 1.4, 1.7, -1.75, -.8); q.pin(M.rubber, .5, 3.6, -2.3, .9); q.knob(M.steel, .7, .5, 16, 0, -2.2, -4.0, 'z'); return [-3.6, -.4]; },
  };

  // ---------------------------------------------------------------- where they go on each gun, in the gun's own centimetres.
  // sight [rail y, z, riser]; axis: where the eye looks along when the gun has a sight of its own; hand: how far the left hand is over a grip.
  const FIT = {
    sentry: { sight: [6.15, 2.4, 0], muzzle: [2.6, 55.4, .88], mag: { z: 10.9, y: -1.4, w: 5.2, t: 1.15, L: 13, lean: .1, curve: .014 }, grip: [-.7, 31.4] }, wasp: { sight: [6.45, 1.6, 0], muzzle: [2.2, 24.2, .82], mag: { z: 2.0, y: -8.6, w: 3.3, t: 1.02, L: 12.4, lean: -.06 }, grip: [-.9, 17] },
    gatekeeper: { sight: [5.6, 1.4, 0], rail: [4.85, -7, 10], axis: [7.2, -9] }, longwatch: { sight: [5.75, 2, 0], muzzle: [2.8, 63.6, 1.0], mag: { z: 6.1, y: -3.2, w: 6, t: 1.15, L: 7, lean: .09 }, grip: [-2.4, 29] },
    blackscale: { sight: [6.0, -5, 4.7], muzzle: [2.6, 57, .82], mag: { z: 11, y: -1.4, w: 6.4, t: 1.15, L: 17, lean: .12, curve: .017 }, grip: [-3.2, 27], axis: [12.6, -4] }, frostfang: { sight: [6.1, -5, 4.7], muzzle: [2.6, 57, .82], mag: { z: 11, y: -1.4, w: 6.4, t: 1.15, L: 17, lean: .12, curve: .017 }, grip: [-3.2, 27], axis: [12.8, -4] }, goldmane: { sight: [5.9, -5, 4.7], muzzle: [2.6, 57, .82], mag: { z: 11, y: -1.4, w: 6.4, t: 1.1, L: 17, lean: .12, curve: .017 }, grip: [-3.2, 28], axis: [12.4, -4] },
    anvil: { sight: [8.35, -3, 2.9], muzzle: [1.6, 60.6, 1.05], axis: [13.6, -6] }, dune: { sight: [7.95, -3, 0], muzzle: [3.4, 45, .92], mag: { z: 10.7, y: -4, w: 7, t: 1.15, L: 13, lean: .2, curve: .004 }, grip: [.2, 30] }, emberdrum: { sight: [8.55, 2, 0], grip: [-3.7, 36], axis: [10.8, -4] },
    bluejay: { sight: [5.65, -1, 3.4], muzzle: [4.4, 72.7, 1.35], mag: { z: 13.6, y: -1.8, w: 8.6, t: 1.4, L: 10, lean: -.07 }, grip: [-4.8, 43] }, ghostline: { sight: [7.15, -1, 0], muzzle: [2.2, 46.4, 1.05], mag: { z: 10.5, y: -2.8, w: 8, t: 1.2, L: 9.6, lean: .12 } },
    redkite: { sight: [6.75, -2, 0], muzzle: [2, 70, 1.25], mag: { z: 12.7, y: -3, w: 9.4, t: 1.35, L: 8.6, lean: .05 }, grip: [-2.7, 27] }, pinewood: { sight: [5.65, 1, 0], muzzle: [2.8, 69.4, 1.0], mag: { z: 6.9, y: -2, w: 7.6, t: 1.2, L: 6.4, lean: .08 }, grip: [-1.9, 25] },
    thunderclap: { sight: [7.65, 3, 0], axis: [10.4, 1] }, fourfold: { sight: [7.15, 0, 0] }, doorman: { sight: [7.55, 0, 0], axis: [9.6, -7] }, badger: { sight: [7.95, 2, 0], muzzle: [2, 32.6, .95], mag: { z: 10.3, y: -9.8, w: 6.4, t: 1.2, L: 15.4 }, axis: [13.4, 5] },
  };
  /** What a gun has on, with what it comes with filled in. */
  const all = (id, sel) => ({ ...((D.GUNS[id] || {}).stock || {}), ...(sel || on(id)) });
  let now = null;
  /** For the gun models: is this slot still the one drawn into the gun? */
  const plain = (slot) => !now || !now[slot];
  const group = (g, name, x, y, z) => { const o = new X.Group(); o.name = name; o.position.set(x / 100, y / 100, z / 100); g.add(o); return o; }, tidy = (o, k) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.userData.part = 1; } }); return o; };
  /** Puts the parts on a model that HANDS or the forge has just built. */
  function dress(g, id, dim, sel) {
    const F = FIT[id], A = all(id, sel), H = g.userData.hold; if (!F) return; const at = (name, x, y, z, f) => { const o = group(g, name, x, y, z), q = bench(o, dim), r = f(q); q.done(); tidy(o); return r; };
    if (A.sight && F.sight) { const [y, z, up] = F.sight; if (F.rail) { const [ry, a, b] = F.rail; at('rail', 0, 0, 0, (q) => { q.box(q.M.body, 1.6, .5, b - a, 0, ry + .1, (a + b) / 2); for (let i = a + .5; i < b - .3; i += 1.02) q.box(q.M.body, 2.1, .45, .55, 0, ry + .5, i); }); } const h = at('sight', 0, y, z, (q) => SIGHT[A.sight](q, up)); H.axis = [0, (y + h) / 100, z / 100]; } else if (F.axis) H.axis = [0, F.axis[0] / 100, F.axis[1] / 100];
    if (A.mag && F.mag) at('mag', 0, F.mag.y, F.mag.z, (q) => magazine(q, F.mag, A.mag)); const mg = g.getObjectByName('mag'); if (mg) { g.userData.mag = mg; mg.userData.p = mg.position.clone(); mg.userData.way = mg.userData.way || (F.mag ? [0, (F.mag.y - 5) / 100, (F.mag.z + 1) / 100] : [0, -.08, .08]); }
    if (A.muzzle && F.muzzle) { const [y, z, r] = F.muzzle, l = at('muzzle', 0, y, z, (q) => MUZZLE[A.muzzle](q, r)); H.muz = [0, y / 100, (z + l) / 100]; if (H.box) H.box = null; H.len = [H.len[0], Math.max((z + l) / 100, H.tipz ? H.tipz / 100 : 0)]; }
    if (A.grip && F.grip) { const [y, z] = F.grip, r = at('grip', 0, y, z, (q) => GRIP[A.grip](q)); H.L = [0, (y + r[0]) / 100, (z + r[1]) / 100]; if (A.grip === 'redline' && dim) ray(g, .0075, (y - 2.2) / 100, (z + 4.5) / 100); }
  }
  /** The laser: a thread of light that thins out ahead. */
  let rayG = null, rayM = null; function ray(g, x, y, z) { if (!rayG) { rayG = new X.CylinderGeometry(.0022, .0022, 16, 6, 1, true).rotateX(PI / 2).translate(0, 0, 8); const p = rayG.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c[i * 3] = p.getZ(i) < 8 ? .9 : 0; rayG.setAttribute('color', new X.BufferAttribute(c, 3)); rayM = new X.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }); } const m = new X.Mesh(rayG, rayM); m.position.set(x, y, z); m.name = 'ray'; m.raycast = () => {}; g.add(m); }

  // ---------------------------------------------------------------- on the roof: the same sights, three times as large, and the two wheels of the stabiliser
  const tops = new WeakMap(), BIG = 2.7;
  /** How high a turret is where the sight will stand. */
  function top(geo) { let y = tops.get(geo); if (y == null) { const p = geo.attributes.position; y = .3; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < .07 && p.getZ(i) > -.24 && p.getZ(i) < .16) y = Math.max(y, p.getY(i)); tops.set(geo, y); } return y; }
  function roof(r, id, geo, sel) {
    const A = sel || on(id), mine = []; r.see = null; r.kit = 1; r.still = 1; const h = top(geo); if (A.sight) { const o = group(r.head, 'sight', 0, h * 100, -4), q = bench(o, true), a = SIGHT[A.sight](q, 0); o.scale.setScalar(BIG); q.done(); tidy(o); mine.push(o); r.see = h + a * BIG / 100; }
    if (A.brace) { const o = group(r.head, 'brace', 0, 37, -40), q = bench(o, true), { M } = q; q.box(M.body, 16, 9, 12, 0, 0, 3); q.box(M.dark, 12, 3, 13, 0, 5, 3); for (const s of [-1, 1]) { q.pin(M.body, 8.4, 6, 0, 2, s * 13, 40); q.pin(M.dark, 7.0, 7, 0, 2, s * 13, 40); q.pin(M.steel, 5.4, 7.6, 0, 2, s * 13, 40); q.pin(M.body, 2.2, 8.6, 0, 2, s * 13, 6); q.pin(M.lamp, 7.7, .5, 0, 2, s * 16.1, 40); q.pin(M.dark, 7.2, .7, 0, 2, s * 16.1, 40); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; q.pin(M.hole, .9, 7.8, Math.cos(a) * 3.8, 2 + Math.sin(a) * 3.8, s * 13); } } q.done(); tidy(o); mine.push(o); const s = D.stats(id, A); r.still = s.walk; r.kit = s.kick; }
    for (const o of mine) o.traverse((m) => { if (m.isMesh) { m.userData.live = 1; r.g.userData.own.push(m.geometry, m.material); } }); return r;
  }
  /** One part by itself, for the pictures in the Market. */
  function make(id, dim) {
    const p = D.of(id), g = new X.Group(), q = bench(g, dim); if (p.slot === 'sight') SIGHT[id](q, 0); else if (p.slot === 'mag') magazine(q, FIT.sentry.mag, id); else if (p.slot === 'muzzle') MUZZLE[id](q, .9); else if (p.slot === 'grip') GRIP[id](q); q.done(); tidy(g); if (p.slot === 'brace') { const r = { head: g, g: { userData: { own: [] } } }; roof(r, 'rattler', new X.BoxGeometry(.1, .1, .1), { brace: id }); } return g;
  }
    /** The opening of a window sight: half as wide, half as high, in centimetres, and how far ahead of the middle it stands. */
  const PANE = { firefly: [1.5, 1.15, 1.45], doorway: [1.55, 1.27, 1.5] };
  window.PARTS = { D, PANE, st, own, on, set, buy, all, plain, dress, roof, make, irons, AIM, GLASS, REAR, FIT, stats: (gun, sel) => D.stats(gun, sel || on(gun)), get look() { return look; }, set look(v) { look = v; }, get now() { return now; }, set now(v) { now = v; } };
})();
