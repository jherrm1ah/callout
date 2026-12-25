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
    M.lens = new X.MeshStandardMaterial({ map: coat(), metalness: .85, roughness: .06 }); M.lens.envMapIntensity = dim ? .9 : 1.7; M.body.userData.show = 1.5; M.dark.userData.show = 1.5; return M;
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
    q.lens = (r, y, z, f = 1) => { const e = new X.SphereGeometry(r * 2.6 * c, 28, 8, 0, 2 * PI, 0, Math.asin(1 / 2.6)).rotateX(f * PI / 2), p = e.attributes.position, uv = e.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / (r * c) * .5, .5 + p.getY(i) / (r * c) * .5); const o = new X.Mesh(e, M.lens); o.position.set(0, y * c, (z - f * r * 2.6 * .92) * c); g.add(o); };
    /** The foot every sight stands on: jaws round the rail, two cross bolts and a lever. Its top is at y h. */
    q.foot = (l, h, w = 2.5) => { q.cut(M.body, w, [-l / 2, 0, -l / 2, h - .15, -l / 2 + .15, h, l / 2 - .15, h, l / 2, h - .15, l / 2, 0]); for (const s of [-1, 1]) q.box(M.body, .5, .75, l * .94, s * (w / 2 - .05), -.18, 0); for (const z of [-l * .3, l * .3]) { q.pin(M.steel, .27, w + .5, .28, z, 0, 6); q.pin(M.dark, .16, w + .56, .28, z, 0, 6); } q.box(M.steel, .28, .5, l * .42, w / 2 + .32, .3, -l * .02); q.pin(M.steel, .36, .5, .3, l * .16, w / 2 + .25); };
    /** A riser with windows in it, from 0 up to h. */
    q.rise = (l, h, w = 2.1) => { const n = Math.max(1, Math.round(l / 3.4)), H = []; for (let i = 0; i < n && h > 1.4; i++) { const a = -l / 2 + .7 + i * (l - .8) / n, b = a + (l - .8) / n - .6; H.push([a, .5, b, .5, b - .3, h - .5, a + .3, h - .5]); } q.cut(M.body, w, [-l / 2, 0, -l / 2 + .35, h, l / 2 - .35, h, l / 2, 0], 0, .1, H); };
    q.ticks = (r, x, y, z, n = 12) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; k.add(M.white, new X.BoxGeometry(.0003, (i % 3 ? .0009 : .0016), .0003), (x + Math.sin(a) * r) * c, y * c, (z + Math.cos(a) * r) * c); } }; q.done = () => k.done(g); return q;
  }
  const oct = (w, h, e, y = 0) => [[-w / 2 + e, y], [w / 2 - e, y], [w / 2, y + e], [w / 2, y + h - e], [w / 2 - e, y + h], [-w / 2 + e, y + h], [-w / 2, y + h - e], [-w / 2, y + e]], circle = (r, y, n = 36) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 2 * PI) * r, y + Math.sin(i / n * 2 * PI) * r]);

  // ---------------------------------------------------------------- sights. Each gives the height of its axis over the rail.
  const SIGHT = {
    firefly(q, up) {
      const { M } = q, h = 1 + up, a = h + 1.75; q.foot(4.2, 1); if (up > .3) { q.rise(4, h); } const r = 1.42;
      q.frame(M.body, [[-1.2, -1.8], [1.2, -1.8], ...Array.from({ length: 29 }, (_, i) => { const u = -.42 + i / 28 * (PI + .84); return [Math.cos(u) * 1.78, Math.sin(u) * 1.78]; })], circle(r, 0).reverse(), 4.1, a, -2.0); q.ring(M.dark, r + .06, .1, a, 2.1); q.ring(M.dark, r + .06, .1, a, -2.0);
      q.k.add(M.clear, new X.CircleGeometry(r * .01, 30), 0, a * .01, .0188); q.k.add(M.amber, new X.CircleGeometry(r * .01, 30).rotateY(PI), 0, a * .01, -.017);
      q.knob(M.body, .62, .55, 14, 0, a + 1.72, .1); q.box(M.white, .1, .04, .5, 0, a + 2.31, .1); q.knob(M.body, .62, .55, 14, -1.72, a, .1, '-x'); q.knob(M.body, .85, .95, 18, 1.7, a - .1, -.2, 'x'); q.box(M.hot, .16, .16, .1, 0, a - r + .1, -1.2); for (const s of [-1, 1]) for (const z of [-1.4, 1.5]) q.pin(M.steel, .16, .1, a - 1.25, z, s * 1.52, 6);
      return a;
    },
    doorway(q, up) {
      const { M } = q, h = 1 + up, a = h + 3.15; q.foot(7.4, 1); if (up > .3) q.rise(7, h);
      q.cut(M.body, 3.0, [-4.1, h, -4.1, h + 1.05, -3.7, h + 1.45, 3.5, h + 1.45, 3.9, h + 1.1, 3.9, h]); q.cut(M.dark, 3.1, [-3.5, h + .3, -3.5, h + 1.0, -1.2, h + 1.0, -1.2, h + .3], 0, .06); for (const [i, z] of [-3.0, -2.35, -1.7].entries()) { q.box(M.rubber, .5, .16, .46, .8 - i * .8, h + 1.5, -3.7 + .2); q.pin(M.rubber, .2, 3.3, h + .65, z); }
      q.frame(M.body, oct(3.9, 3.9, .55, -1.95), oct(2.95, 2.75, .34, -1.25).reverse(), 4.3, a, -.6); q.frame(M.dark, oct(4.2, 4.15, .6, -2.0), oct(3.3, 3.2, .45, -1.45).reverse(), .7, a, 3.2); q.box(M.body, 1.2, .3, 3.6, 0, a + 2.05, 1.5); for (let i = 0; i < 4; i++) q.box(M.dark, 1.3, .1, .3, 0, a + 2.21, .3 + i * .8);
      q.k.add(M.clear, new X.PlaneGeometry(.0295, .0275), 0, (a + .13) * .01, .030); q.k.add(M.amber, new X.PlaneGeometry(.0295, .0275).rotateY(PI), 0, (a + .13) * .01, -.0035);
      for (const s of [-1, 1]) { q.cut(M.body, .3, [-.2, a - 1.9, .3, a - .2, 1.6, a + 1.1, 3.0, a + 1.1, 3.4, a - 1.9], s * 2.02, .06); for (const [z, y] of [[.7, -1.2], [2.6, -1.2], [2.6, .6]]) q.pin(M.steel, .19, .12, a + y, z, s * 2.2, 6); } q.box(M.hot, .3, .1, .16, 0, h + 1.5, -.9); q.box(M.white, .04, .16, .9, 1.53, h + 1.15, 1.8); q.box(M.white, .04, .1, .6, 1.53, h + .85, 1.65); return a + .13;
    },
    halfway(q, up) {
      const { M } = q, h = 1 + up, a = h + 2.1; q.foot(6.4, 1); if (up > .3) q.rise(6, h);
      q.cut(M.body, 3.1, [-3.6, a - 1.5, -3.2, a - 2.1, 2.9, a - 2.1, 3.7, a - 1.5, 3.7, a + 1.2, 2.6, a + 1.75, -2.4, a + 1.75, -3.6, a + 1.2], 0, .22); q.cut(M.dark, 3.24, [-2.2, a - 1.1, -2.2, a + .9, 1.9, a + .9, 2.4, a + .4, 2.4, a - 1.1], 0, .08);
      q.lathe(M.body, [[1.5, 0], [1.95, .3], [2.0, 1.4], [2.12, 1.7], [2.12, 2.4], [1.98, 2.55], [1.72, 2.55], [1.66, 1.6]], a, 3.2); q.lens(1.66, a, 5.2); q.ring(M.dark, 2.08, .07, a, 5.05);
      q.lathe(M.body, [[1.45, 2.4], [1.62, 1.9], [1.62, 1.2]], a, -5.4); q.knob(M.dark, 1.8, .85, 26, 0, a, -5.2, 'z'); q.lathe(M.rubber, [[1.2, 0], [1.55, 0], [1.72, .25], [1.66, 1.5], [1.4, 1.5]], a, -6.5); q.lens(1.2, a, -6.2, -1); q.box(M.white, .1, .04, .3, 0, a + 1.76, -4.6);
      q.box(M.body, .9, .5, 4.4, 0, a + 1.95, .2); q.rod(M.hot, .13, 3.8, 0, a + 2.22, .2); for (const z of [-1.7, 2.1]) q.box(M.body, .6, .3, .3, 0, a + 2.25, z);
      q.knob(M.body, .8, .7, 18, -1.6, a - .1, .3, '-x'); q.knob(M.body, .95, .9, 20, 1.6, a - .1, .3, 'x'); q.post(M.body, .72, .5, .0, a + 2.0, 0); for (const s of [-1, 1]) for (const [z, y] of [[-2.8, -1.5], [3, -1.5], [-2.8, .9]]) q.pin(M.steel, .2, .14, a + y, z, s * 1.55, 6); q.box(M.white, .04, .22, 1.2, 1.64, a + .55, -.9); return a;
    },
    ridgeline(q, up) { return tube(q, up, { r: 1.27, l: 15.4, bell: 1.85, bl: 4.2, eye: 1.75, el: 4.0, z: -7.6, knob: 1.12, lever: 1 }); },
    farnorth(q, up) { return tube(q, up + .5, { r: 1.5, l: 24, bell: 2.65, bl: 6.6, eye: 1.98, el: 5.2, z: -12, knob: 1.42, lever: 1, caps: 1, side: 1, hood: 1 }); },
  };
  /** A scope with a tube: eyepiece, zoom ring, three knobs, rings with bolts, front bell. */
  function tube(q, up, o) {
    const { M } = q, r = o.r, a = 1 + up + o.bell + .55, z = o.z, e = z + o.l, c = z + o.l * .47, m = 1 + up;
    q.lathe(M.body, [[o.eye * .84, .2], [o.eye * .93, 0], [o.eye, .2], [o.eye, o.el * .72], [o.eye * .94, o.el * .8], [r * 1.05, o.el], [r, o.el + .3], [r, o.l - o.bl - o.bell * .9], [r * 1.06, o.l - o.bl - o.bell * .75], [o.bell * .97, o.l - o.bl], [o.bell, o.l - o.bl + .5], [o.bell, o.l - .75], [o.bell * 1.05, o.l - .6], [o.bell * 1.05, o.l - .1], [o.bell * 1.0, o.l], [o.bell * .9, o.l], [o.bell * .87, o.l - 1.4]], a, z);
    q.lens(o.bell * .87, a, e - .55); q.lens(o.eye * .82, a, z + .32, -1); q.lathe(M.rubber, [[o.eye * .86, -.1], [o.eye * 1.02, -.1], [o.eye * 1.06, .1], [o.eye * 1.06, 1.1], [o.eye * 1.0, 1.2]], a, z); for (const d of [.35, .65, .95]) q.ring(M.rubber, o.eye * 1.06, .06, a, z + d); q.knob(M.dark, o.eye * 1.05, 1.15, 34, 0, a, z + o.el * .56, 'z', M.body); if (o.lever) { q.box(M.dark, .5, 1.3, .7, 0, a + o.eye * 1.05 + .4, z + o.el * .56 + .55); } for (const [i, w] of [.5, .3, .3, .5].entries()) q.box(M.white, .07, .05, w, (i - 1.5) * .42, a + o.eye * .985, z + o.el * .5 - .3);
    q.ring(M.steel, r * 1.02, .07, a, z + o.el + .5); q.ring(M.red, o.bell * 1.01, .06, a, e - .95); if (o.hood) { q.lathe(M.dark, [[o.bell * .97, 0], [o.bell * 1.06, .1], [o.bell * 1.06, 3.1], [o.bell * .97, 3.2], [o.bell * .92, 3.1], [o.bell * .9, -.4]], a, e - .1); for (let i = 0; i < 3; i++) q.ring(M.body, o.bell * 1.06, .07, a, e + .6 + i * .9); }
    q.k.add(M.body, new X.CylinderGeometry(r * .0108, r * .0108, .026, 8).rotateX(PI / 2), 0, a * .01, c * .01, 0, 0, PI / 8); q.lathe(M.body, [[r, -.4], [r * 1.24, 0], [r * 1.24, 2.4], [r, 2.8]], a, c - 1.2); const K = o.knob;
    q.post(M.body, K * .8, .5, 0, a + r * 1.15, c); q.knob(M.dark, K, 1.15, 26, 0, a + r * 1.15 + .3, c); q.ticks(K * .82, 0, a + r * 1.15 + .3, c); q.box(M.white, .1, .05, .5, 0, a + r * 1.15 + 1.52, c + .3); q.pin(M.body, K * .8, .5, a, c, -r * 1.15); q.knob(M.dark, K, 1.0, 26, -r * 1.15 - .2, a, c, '-x'); if (o.side) { q.pin(M.body, K * .8, .5, a, c, r * 1.15); q.knob(M.body, K * 1.12, 1.05, 30, r * 1.15 + .2, a, c, 'x'); q.pin(M.red, .1, .04, a + K * .55, c, r * 1.15 + 1.28); }
    // The mount: a foot, a bridge, two split rings with four bolts each.
    const A = z + o.el + 1.6, B = e - o.bl - o.bell - .6, f = B - A + 1.8, mid = (A + B) / 2; { for (const jaw of [-1, 1]) q.box(M.body, .5, .75, f * .9, jaw * 1.2, -.18, mid); q.cut(M.body, 2.5, [mid - f / 2, 0, mid - f / 2 + .2, .9, mid + f / 2 - .2, .9, mid + f / 2, 0]); for (const d of [-f * .3, 0, f * .3]) { q.pin(M.steel, .27, 3.0, .3, mid + d, 0, 6); q.pin(M.dark, .16, 3.08, .3, mid + d, 0, 6); } q.box(M.steel, .28, .5, f * .3, 1.62, .3, mid + f * .1); }
    for (const w of [A, B]) { q.cut(M.body, 2.3, [w - .9, .7, w - .75, a - r * .5, w + .75, a - r * .5, w + .9, .7]); q.lathe(M.body, [[r, -.8], [r * 1.17, -.75], [r * 1.17, .75], [r, .8]], a, w); for (const s of [-1, 1]) { q.box(M.body, .55, .9, 1.5, s * r * 1.22, a, w); for (const d of [-.42, .42]) { q.post(M.steel, .19, .12, s * r * 1.24, a + .5, w + d, 6); } } }
    if (o.caps) { const R = o.bell * 1.07, T = (rr, zz, t) => { q.k.add(M.dark, new X.CylinderGeometry(rr * .01, rr * .01, .0022, 32), 0, (a + rr * 2.05) * .01, zz * .01, PI / 2 + t); q.k.add(M.body, new X.TorusGeometry(rr * .0096, .0013, 8, 32), 0, (a + rr * 2.05) * .01, zz * .01, t); q.box(M.dark, 1, .6, .7, 0, a + rr * 1.02, zz); }; T(R, e + 2.9, .16); T(o.eye * 1.08, z + .2, -.16); q.lathe(M.steel, [[r, -.3], [r * 1.12, -.25], [r * 1.12, .25], [r, .3]], a, A - 1.4); q.pin(M.lamp, .16, .9, a + r * 1.16, A - 1.4, 0); }
    return a;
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
    blackscale: { sight: [6.0, -5, 3.6], muzzle: [2.6, 57, .82], mag: { z: 11, y: -1.4, w: 6.4, t: 1.15, L: 17, lean: .12, curve: .017 }, grip: [-3.2, 27], axis: [12.6, -4] }, frostfang: { sight: [6.1, -5, 3.6], muzzle: [2.6, 57, .82], mag: { z: 11, y: -1.4, w: 6.4, t: 1.15, L: 17, lean: .12, curve: .017 }, grip: [-3.2, 27], axis: [12.8, -4] }, goldmane: { sight: [5.9, -5, 3.6], muzzle: [2.6, 57, .82], mag: { z: 11, y: -1.4, w: 6.4, t: 1.1, L: 17, lean: .12, curve: .017 }, grip: [-3.2, 28], axis: [12.4, -4] },
    anvil: { sight: [8.35, -3, 2.2], muzzle: [1.6, 60.6, 1.05], axis: [13.6, -6] }, dune: { sight: [7.95, -3, 0], muzzle: [3.4, 45, .92], mag: { z: 10.7, y: -4, w: 7, t: 1.15, L: 13, lean: .2, curve: .004 }, grip: [.2, 30] }, emberdrum: { sight: [8.55, 2, 0], grip: [-3.7, 36], axis: [10.8, -4] },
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
  window.PARTS = { D, st, own, on, set, buy, all, plain, dress, roof, make, FIT, stats: (gun, sel) => D.stats(gun, sel || on(gun)), get look() { return look; }, set look(v) { look = v; }, get now() { return now; }, set now(v) { now = v; } };
})();
