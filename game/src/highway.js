// Highway Battle: alone against traffic on the desert speedway, 75 seconds. Squeeze past cars for points; quick ones
// in a row are worth more. Each rival has left a score to beat, and the next one waits behind it.
(() => {
  if (!window.MODES || !window.callout) return;
  const X = THREE, CO = window.callout, TIME = 75, COUNT = 30, MAX = 46, ROW = [-7.6, -2.55, 2.55, 7.6], LANES = ROW.slice(), MAP = 1, AHEAD = 430, BACK = 60;
  const TARGETS = [['ROURKE', 4000], ['COLE', 8000], ['HARLOW', 12000], ['BRANDT', 17000], ['MERCER', 23000]];
  const LINES = { ROURKE: 'That is my score up there. Try and touch it.', COLE: 'You think you can thread it better than me? Show me.', HARLOW: 'I have watched you drive in traffic. My score is safe.', BRANDT: 'My run was clean from start to end. Yours will not be.', MERCER: 'Nobody has beaten my highway run. You will not be the first.' };
  const st = (() => { try { const s = JSON.parse(load('apex-highway') || '{}'); return { best: +s.best || 0, beat: Math.max(0, Math.min(5, s.beat | 0)) }; } catch (e) { return { best: 0, beat: 0 }; } })();

  // ------------------------------------------------------------------ everyday cars. Each kind is one mesh: paint, glass, trim, wheels and lamps in one draw
  // body: outline from the rear bumper over the top to the front bumper (z, y); cab: rear glass, roof, windscreen; wz: axles
  const CAR = [[-2.3, .3], [-2.34, .62], [-2.28, .92], [-2.1, 1.0], [-1.55, 1.03], [.95, .99], [1.7, .88], [2.14, .74], [2.3, .56], [2.3, .28]];
  const KINDS = [
    { n: 'saloon', l: 4.68, w: 1.86, h: 1.46, r: .33, wz: [-1.42, 1.44], body: CAR, cab: [[-1.75, 1.0], [-1.02, 1.42], [.12, 1.46], [1.12, .97]] },
    { n: 'hatchback', l: 4.14, w: 1.8, h: 1.52, r: .32, wz: [-1.28, 1.3], body: [[-2.03, .3], [-2.07, .66], [-1.98, 1.02], [-1.7, 1.06], [.9, 1.0], [1.52, .9], [1.9, .76], [2.05, .56], [2.05, .28]], cab: [[-1.92, 1.02], [-1.46, 1.46], [.1, 1.52], [1.04, .98]] },
    { n: 'SUV', l: 4.78, w: 1.96, h: 1.8, r: .39, wz: [-1.44, 1.46], body: [[-2.34, .4], [-2.39, .8], [-2.33, 1.16], [-2.0, 1.2], [1.0, 1.16], [1.78, 1.08], [2.2, .96], [2.38, .72], [2.38, .38]], cab: [[-2.24, 1.16], [-1.94, 1.72], [.16, 1.8], [1.1, 1.14]] },
    { n: 'van', l: 5.24, w: 2.0, h: 2.24, r: .36, wz: [-1.7, 1.72], body: [[-2.6, .34], [-2.62, 1.1], [-2.58, 2.06], [-2.44, 2.2], [.86, 2.24], [1.24, 2.12], [1.96, 1.26], [2.5, 1.06], [2.62, .8], [2.62, .34]], pane: [[1.3, 2.05], [1.94, 1.3]], win: [[.5, 1.28, 1.94, 1.28, 1.3, 2.0, .5, 2.0]] },
    { n: 'lorry', l: 8.6, w: 2.45, h: 3.3, r: .5, wz: [-3.1, -1.95, 3.1], body: [[-4.3, .95], [-4.3, 3.3], [2.0, 3.3], [2.0, .95]], nose: [[2.2, .5], [2.2, 2.66], [3.64, 2.66], [4.2, 1.56], [4.3, 1.4], [4.3, .5]], pane: [[3.7, 2.56], [4.2, 1.6]], win: [[2.8, 1.62, 4.02, 1.62, 3.62, 2.44, 2.8, 2.44]], slow: true },
    { n: 'taxi', l: 4.68, w: 1.86, h: 1.46, r: .33, wz: [-1.42, 1.44], body: CAR, cab: [[-1.75, 1.0], [-1.02, 1.42], [.12, 1.46], [1.12, .97]], taxi: true },
    { n: 'bus', l: 11.4, w: 2.52, h: 3.1, r: .48, wz: [-3.4, 3.5], body: [[-5.7, .4], [-5.7, 2.96], [-5.5, 3.1], [5.4, 3.1], [5.62, 2.9], [5.7, 1.2], [5.7, .4]], pane: [[5.63, 2.72], [5.7, 1.24]], bus: true, slow: true }];
  const PAINT = [0xd7dade, 0xf1f2f2, 0x2b2f36, 0x8d949c, 0x14161a, 0x243b63, 0x7d1b1b, 0x3c5a48, 0xb59b6a, 0x4d6f94];
  let fleet = null, cars = [], q = null, city = false, M = null, meP = 0, hold = false, shut = -1, wall = null;       // shut: a lane kept clear (the getaway truck's); wall: a checkpoint nobody drives through
  const NIGHT = { value: 0 }, BLINK = { value: 0 };
  /** One kind of car. aK says what a corner belongs to: 0 paint, 1 glass, 2 trim, 3 headlamp, 4 tail lamp, 5 indicator, 6 a lit window. */
  function shape(k) {
    const V = [], C = [], K = [], W = k.w / 2, L = k.l / 2, tint = new X.Color(), belt = k.cab ? k.cab[0][1] : 9, top = k.h;
    const add = (g, part, hex = 0xffffff) => { const n = g.index ? g.toNonIndexed() : g, p = n.attributes.position; tint.setHex(hex).convertSRGBToLinear(); for (let i = 0; i < p.count; i++) { V.push(p.getX(i), p.getY(i), p.getZ(i)); C.push(tint.r, tint.g, tint.b); K.push(part); } };
    const slab = (pts, w, bv, holes) => { const mk = (S2, l) => { l.forEach(([a, b], i) => i ? S2.lineTo(a, b) : S2.moveTo(a, b)); return S2; }, sh = mk(new X.Shape(), pts); for (const h of holes || []) sh.holes.push(mk(new X.Path(), h)); return new X.ExtrudeGeometry(sh, { depth: w - 2 * bv, bevelEnabled: bv > 0, bevelSize: bv * .55, bevelThickness: bv, bevelSegments: 3, steps: 1 }).translate(0, 0, -(w - 2 * bv) / 2).rotateY(-PI / 2); };
    const box = (w, h, l, x0, y0, z0) => new X.BoxGeometry(w, h, l).translate(x0, y0, z0);
    const quad = (a, b, c, d) => { const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); return g; };
    /** The outline closed along the bottom, with a round arch over every wheel. */
    const arched = (pts, axles) => { const yb = pts[pts.length - 1][1], ra = k.r + .07, out = pts.slice(); for (const z of axles.slice().sort((a, b) => b - a)) { const a0 = Math.asin(Math.max(-1, Math.min(1, (yb - k.r) / ra))); for (let i = 0; i <= 9; i++) { const a = a0 + (PI - 2 * a0) * i / 9; out.push([z + Math.cos(a) * ra, k.r + Math.sin(a) * ra]); } } return out; };
    const glassX = 0x0b0f14, trim = 0x101216;
    add(slab(k.nose ? k.body : arched(k.body, k.wz), k.w, .1), 0); if (k.nose) add(slab(arched(k.nose, [3.1]), k.w * .97, .08), 0);
    if (k.cab) {                                                             // glass house: dark inside, painted roof and pillars round it
      const [rb, rt, ft, fb] = k.cab, lerp = (a, b, y) => a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), y0 = rb[1] + .07, y1 = Math.min(rt[1], ft[1]) - .07, zr = (y) => lerp(rb, rt, y), zf = (y) => lerp(fb, ft, y), mid = (rt[0] + ft[0]) / 2 - .05, cw = k.w * .84;
      add(slab([rb, rt, ft, fb], cw, .04), 1, glassX); add(slab([[rb[0] - .03, rb[1] - .05], [rt[0] - .02, rt[1] + .025], [ft[0] + .02, ft[1] + .03], [fb[0] + .05, fb[1] - .05]], cw + .035, .05, [[[mid + .05, y0], [zf(y0) - .2, y0], [zf(y1) - .12, y1], [mid + .05, y1]], [[zr(y0) + .3, y0], [mid - .05, y0], [mid - .05, y1], [zr(y1) + .14, y1]]]), 0);
      const pane = (a, b, d) => { const h = cw / 2 * .9, n = [b[1] - a[1], a[0] - b[0]], l = Math.hypot(...n) * d, oz = n[0] / l * .04, oy = -n[1] / l * .04; const A = (q, s) => [s * h, q[1] + Math.abs(oy) + .012, q[0] + oz * 1.4]; return d > 0 ? quad(A(a, 1), A(b, 1), A(b, -1), A(a, -1)) : quad(A(a, -1), A(b, -1), A(b, 1), A(a, 1)); };
      const cut = (a, b, u, w) => [[a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w]]; const f = cut(fb, ft, .1, .9), g = cut(rb, rt, .16, .88);
      add(quad([W * .74, f[0][1] + .1, f[0][0] + .08], [W * .72, f[1][1] + .1, f[1][0] + .08], [-W * .72, f[1][1] + .1, f[1][0] + .08], [-W * .74, f[0][1] + .1, f[0][0] + .08]), 1, glassX); add(quad([-W * .74, g[0][1] + .06, g[0][0] - .07], [-W * .7, g[1][1] + .06, g[1][0] - .07], [W * .7, g[1][1] + .06, g[1][0] - .07], [W * .74, g[0][1] + .06, g[0][0] - .07]), 1, glassX);
      for (const s of [-1, 1]) { add(box(.2, .13, .11, s * (W * .97), belt + .09, fb[0] - .32), 0); add(box(.02, .025, .2, s * (W + .006), belt - .16, .1), 2, 0x555a62); add(box(.02, .025, .2, s * (W + .006), belt - .16, -.85), 2, 0x555a62); const md = (rt[0] + ft[0]) / 2 - .05; for (const z of [fb[0] - .12, md, md - 1.02]) add(box(.012, belt - .5, .014, s * (W + .001), (belt + .42) / 2, z), 2, 0x08090a); add(box(.05, .13, k.wz[1] - k.wz[0] - 2 * k.r - .2, s * (W - .015), k.r * .95, (k.wz[0] + k.wz[1]) / 2), 2, 0x0c0d0f); if (k.n === 'SUV') add(box(.05, .05, 1.7, s * W * .68, top + .05, -.75), 2, 0x2a2d32); }
    }
    if (k.pane) { const [t, b] = k.pane, h = W * .88; add(quad([h, b[1], b[0] + .1], [h * .96, t[1], t[0] + .1], [-h * .96, t[1], t[0] + .1], [-h, b[1], b[0] + .1]), 1, glassX); for (const o of [-.45, .3]) add(box(.5, .025, .03, o * h, b[1] + .05, b[0] + .12), 2, 0x050607); }
    for (const w of k.win || []) for (const s of [-1, 1]) { const o = s * (W * (k.nose ? .97 : 1) + .006), q = [0, 1, 2, 3].map((i) => [o, w[i * 2 + 1], w[i * 2]]); add(s > 0 ? quad(q[3], q[2], q[1], q[0]) : quad(...q), 1, glassX); }
    if (k.n === 'van') for (const s of [-1, 1]) add(box(k.w * .36, .5, .02, s * k.w * .21, 1.62, -L - .06), 1, glassX);
    if (k.bus) { for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const z0 = -5.3 + i * 1.33, z1 = z0 + 1.22, o = s * (W + .006), q = [[o, 1.3, z0], [o, 1.3, z1], [o, 2.62, z1], [o, 2.62, z0]]; add(s > 0 ? quad(q[3], q[2], q[1], q[0]) : quad(...q), 6, i % 3 ? 0xffe2b0 : 0xffedcc); for (const [a, u] of [[.3, i * 7 % 5], [.85, i * 3 % 4]]) if (u > (s > 0 ? 1 : 2)) { const zz = z0 + a; add(box(.014, .3, .42, o + s * .004, 1.46, zz), 2, 0x1c1a1c); add(box(.014, .24, .2, o + s * .004, 1.72, zz), 2, 0x241c18); } } add(quad([-W * .8, 1.5, -L - .006], [-W * .8, 2.5, -L - .006], [W * .8, 2.5, -L - .006], [W * .8, 1.5, -L - .006]), 6, 0xe8dcc0); add(box(1.7, .28, .04, 0, 2.86, L - .02), 3, 0xffa63a); }
    if (k.taxi) { add(box(.62, .17, .24, 0, k.h + .1, -.42), 3, 0xffd86a); for (const s of [-1, 1]) for (let i = 0; i < 10; i++) add(box(.012, .08, .13, s * (W + .004), .74 + (i % 2) * .08, -1.0 + i * .19), 2, 0x101010); }
    if (k.n === 'lorry') { for (const s of [-1, 1]) add(box(.03, 3.05 - .95, .05, s * .02, 2.1, -4.36), 2, 0x40444c); add(box(k.w * .96, .1, .05, 0, 1.02, -4.36), 2, 0xd22a1e); add(box(1.0, .18, 6.6, 0, .78, -.9), 2, trim); for (const s of [-1, 1]) add(box(.06, .34, 3.2, s * W * .92, .62, .1), 2, 0x70757d); }
    // underneath, bumpers, grille, plates
    const low = k.bus ? .3 : .2, z0 = k.nose ? 3.2 : 0; if (!k.nose) add(box(k.w * .7, .4, k.l * .92, 0, low + .22, 0), 2, 0x060708); add(box(k.w * .92, .17, .12, 0, k.nose ? .56 : .37, -L + .01), 2, trim); add(box(k.w * .9, .17, .12, 0, k.nose ? .6 : .36, L - .02), 2, trim); add(box(k.w * .5, k.h > 2 ? .24 : .13, .06, 0, k.nose ? 1.1 : k.h > 2 ? .72 : k.h > 1.7 ? .74 : .58, L - (k.cab ? .02 : -.06)), 2, 0x08090b); add(box(.5, .12, .02, 0, k.nose ? .8 : k.bus ? .8 : k.h > 1.7 ? .82 : .68, -L - .03), 2, 0xdfe2e4);
    for (const z of k.wz) for (const s of [-1, 1]) { const x0 = s * (W - .13); add(new X.CylinderGeometry(k.r, k.r, .25, 16).rotateZ(PI / 2).translate(x0, k.r, z), 2, 0x0a0b0d); add(new X.CylinderGeometry(k.r * .64, k.r * .66, .27, 10).rotateZ(PI / 2).translate(x0, k.r, z), 2, 0x8d949d); for (let i = 0; i < 5; i++) add(box(.275, k.r * .3, k.r * .13, 0, k.r * .42, 0).rotateX(i * PI * .4 + .2).translate(x0, k.r, z), 2, 0x1a1c20); }
    const yt = k.nose ? .84 : k.bus ? 1.0 : k.h > 2 ? 1.02 : k.h > 1.7 ? 1.0 : .8, yf = k.nose ? .92 : k.bus ? .74 : k.h > 2 ? .86 : k.h > 1.7 ? .84 : .68, wide = k.nose || k.bus ? .3 : .42;
    for (const s of [-1, 1]) { add(box(wide, k.h > 2 ? .22 : .13, .1, s * (W * .78), yt, -L - .005), 4, 0x7a0d08); add(box(.13, .1, .1, s * (W * .78 + wide / 2 - .05), yt - (k.h > 2 ? .18 : .12), -L - .004), 5, 0x8a4a08); add(box(wide * .95, .12, .1, s * (W * .74), yf, L - (k.cab ? .07 : -.05)), 3, 0xf4f2ea); add(box(.1, .08, .1, s * (W * .74 + wide / 2), yf - .1, L - (k.cab ? .08 : -.05)), 5, 0x8a4a08); }
    if (k.cab) add(box(k.w * .5, .035, .05, 0, k.cab[1][1] - .03, k.cab[1][0] - .1), 4, 0x7a0d08);
    // narrower towards the nose, the tail and the roof, as real cars are
    for (let i = 0; i < V.length; i += 3) { const e = Math.max(0, Math.abs(V[i + 2]) / L - .62) / .38, up = Math.max(0, (V[i + 1] - belt) / (top - belt)); if (k.cab) V[i] *= (1 - .1 * e * e) * (1 - .17 * up); else if (!k.nose && !k.bus) V[i] *= 1 - .05 * e * e; }
    // soft shading across gentle edges, hard across sharp ones
    const n = V.length / 9, Fn = [], at = new Map(), key = (i) => `${Math.round(V[i * 3] * 400)},${Math.round(V[i * 3 + 1] * 400)},${Math.round(V[i * 3 + 2] * 400)}`, a = new X.Vector3(), b = new X.Vector3(), c = new X.Vector3();
    for (let t = 0; t < n; t++) { a.fromArray(V, t * 9); b.fromArray(V, t * 9 + 3).sub(a); c.fromArray(V, t * 9 + 6).sub(a); Fn.push(b.clone().cross(c)); for (let j = 0; j < 3; j++) { const q0 = key(t * 3 + j); if (!at.has(q0)) at.set(q0, []); at.get(q0).push(t); } }
    const Nn = []; for (let t = 0; t < n; t++) { const f = Fn[t].clone().normalize(); for (let j = 0; j < 3; j++) { a.set(0, 0, 0); for (const o of at.get(key(t * 3 + j))) if (K[o * 3] === K[t * 3] && f.dot(b.copy(Fn[o]).normalize()) > .72) a.add(Fn[o]); if (a.lengthSq() < 1e-12) a.copy(f); a.normalize(); Nn.push(a.x, a.y, a.z); } }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new X.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new X.Float32BufferAttribute(C, 3)); g.setAttribute('aK', new X.Float32BufferAttribute(K, 1)); g.setAttribute('iL', new X.InstancedBufferAttribute(new Float32Array(MAX * 2), 2)); return g;
  }
  const PI = Math.PI, soft = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return new X.CanvasTexture(c); };
  function build() {
    const mat = new X.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .25, side: X.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uNight = NIGHT; sh.uniforms.uBlink = BLINK; sh.vertexShader = 'attribute float aK;attribute vec2 iL;varying float vK;varying vec2 vL;varying float vSide;\n' + sh.vertexShader.replace('#include <color_vertex>', '#ifdef USE_INSTANCING_COLOR\nvColor=aK<.5?instanceColor:color;\n#else\nvColor=color;\n#endif\nvK=aK;vL=iL;vSide=position.x;');
      sh.fragmentShader = 'uniform float uNight,uBlink;varying float vK;varying vec2 vL;varying float vSide;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vK<.5?.3:vK<1.5?.07:.7;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vK<.5?.3:0.;').replace('#include <emissivemap_fragment>', `
if(vK<.5)diffuseColor.rgb*=1.-.38*uNight;
if(vK>5.5){totalEmissiveRadiance+=diffuseColor.rgb*uNight*.34;diffuseColor.rgb*=.12;}
else if(vK>4.5){float on=vL.y>1.5?1.:step(.5,vL.y*sign(vSide));totalEmissiveRadiance+=vec3(1.,.42,.04)*1.9*on*uBlink;}
else if(vK>3.5)totalEmissiveRadiance+=vec3(1.,.035,.02)*(uNight*.6+vL.x*1.9);
else if(vK>2.5)totalEmissiveRadiance+=diffuseColor.rgb*(.12+uNight*1.7);`).replace('#include <tonemapping_fragment>', 'if(vK>.5&&vK<1.5)gl_FragColor.rgb*=1.-.62*uNight;\n#include <tonemapping_fragment>');
    };
    const root = new X.Group(); fleet = { root, kinds: KINDS.map((k) => { const o = new X.InstancedMesh(shape(k), mat, MAX); o.frustumCulled = false; o.count = 0; o.castShadow = true; o.instanceColor = new X.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); root.add(o); return o; }) };
    // at night: a glow on every lamp that faces the camera, and light on the road before and behind each car
    const dot = soft(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.18, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }), g = new X.BufferGeometry(); g.setAttribute('position', new X.BufferAttribute(new Float32Array(MAX * 6), 3)); g.setAttribute('color', new X.BufferAttribute(new Float32Array(MAX * 6), 3));
    fleet.glow = new X.Points(g, new X.PointsMaterial({ map: dot, size: 1.9, vertexColors: true, transparent: true, depthWrite: false, blending: X.AdditiveBlending })); fleet.glow.frustumCulled = false; root.add(fleet.glow);
    const pool = soft(64, 128, (c) => { for (const q of [18, 46]) { const r = c.createRadialGradient(q, 84, 0, q, 84, 52); r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(.35, 'rgba(255,255,255,.3)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 128); } const f = c.getImageData(0, 0, 64, 128); for (let i = 0; i < 64 * 128; i++) { const u = (i % 64) / 63, w = (i / 64 | 0) / 127; f.data[i * 4 + 3] *= Math.min(1, u * 5, (1 - u) * 5) * Math.min(1, w * 3, (1 - w) * 6); } c.putImageData(f, 0, 0); });
    fleet.pool = new X.InstancedMesh(new X.PlaneGeometry(1, 1).rotateX(-PI / 2).rotateY(PI), new X.MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false, blending: X.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), MAX * 2); fleet.pool.instanceColor = new X.InstancedBufferAttribute(new Float32Array(MAX * 6), 3); fleet.pool.frustumCulled = false; fleet.pool.count = 0; root.add(fleet.pool);
    const under = soft(32, 64, (c) => { const im = c.createImageData(32, 64); for (let i = 0; i < 2048; i++) { const u = Math.abs(i % 32 - 15.5) / 16, w = Math.abs((i / 32 | 0) - 31.5) / 32, a = Math.max(0, Math.min(1, (1 - Math.pow(Math.pow(u, 4) + Math.pow(w, 6), .22)) / .34)); im.data[i * 4 + 3] = 215 * a * a * (3 - 2 * a); } c.putImageData(im, 0, 0); });
    fleet.under = new X.InstancedMesh(new X.PlaneGeometry(1, 1).rotateX(-PI / 2), new X.MeshBasicMaterial({ map: under, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), MAX); fleet.under.frustumCulled = false; fleet.under.count = 0; fleet.under.renderOrder = -1; root.add(fleet.under);
    q = new X.Object3D(); q.rotation.order = 'YXZ';
  }

  // ------------------------------------------------------------------ traffic
  const m1 = () => len / N, fr = () => { const i = wrap(idx); return prog + ((x - P[i].x) * D[i].x + (z - P[i].z) * D[i].z) / m1(); }, side = () => { const i = wrap(idx); return (x - P[i].x) * D[i].z - (z - P[i].z) * D[i].x; };
  // how often each kind turns up: on the desert road, and in the city
  const ROAD = [.36, .16, .2, .16, .12], MIX = [.31, .16, .18, .12, .06, .13, .04], BUS = [0xb3261e, 0x1f5fa8, 0xe8e6de], WORK = [0xe4e5e7, 0xe4e5e7, 0xc9ccd1, 0xe8e2d2, 0x2f5f9e, 0xa83a2a];
  // Some lanes end for a while: the skyway's ramp fills the left of the road. bars: [first metre, last metre, lanes left of this offset], measured from the start line.
  let bars = [], lap = 1; const barred = (o, p, early) => bars.some(([a, b, lo]) => { if (o < lo) return false; const d = (((p * m1() - a) % lap) + lap * 1.5) % lap - lap / 2; return d > -early && d < b - a; });
  // While the player is in a back alley, P and D hold that alley: the road the traffic is on is kept by railyard.js.
  const alley = () => window.trackAlt && trackAlt.state.swapped ? trackAlt.state : null, roadP = (A, i) => A && i >= A.a && i <= A.b ? A.keepP[i - A.a] : P[i], roadD = (A, i) => A && i >= A.a && i <= A.b ? A.keepD[i - A.a] : D[i];
  function put(c, d, first) {           // drop a car d metres from the player, in a lane with room; never build a wall across the road
    const p = fr() + d / m1(); for (let t = 0; t < 12; t++) {
      const l = Math.random() * LANES.length | 0, pp = p + (t * 9 + Math.random() * 8) / m1() * (first ? 1 : 1);
      const near = cars.filter((o) => o !== c && o.on && Math.abs(o.p - pp) * m1() < 26); if (l === shut || barred(LANES[l], pp, 160) || near.some((o) => o.lane === l) || new Set(near.map((o) => o.lane)).size > LANES.length - 2) continue;
      let r = Math.random(), k = 0; const mixed = city ? MIX : ROAD; while (k < mixed.length - 1 && (r -= mixed[k]) > 0) k++;
      Object.assign(c, { on: true, p: pp, lane: l, to: l, off: LANES[l] + (Math.random() - .5) * (LANES.length > 4 ? .4 : .7), v: 0, k, col: k === 5 ? 0xf0b414 : k === 6 ? BUS[Math.random() * BUS.length | 0] : k > 2 && k < 5 ? WORK[Math.random() * WORK.length | 0] : PAINT[Math.random() * PAINT.length | 0], seen: false, hit: 0, turn: 4 + Math.random() * 14, vy: 0, br: 0, haz: 0, rot: 0, rv: 0 });
      c.kv = c.back = 0; c.cruise = (KINDS[k].slow ? 20 : 23) + l * 4.8 / (LANES.length - 1) + Math.random() * 3; c.v = c.cruise; return true;
    } c.on = false; return false;
  }
  // The other phone runs the traffic (duo.js): here the cars only follow what it last said, and are smoothed in between.
  let feed = false;
  function hear(L) {
    feed = true; const m = m1(); while (cars.length < L.length) cars.push({ on: false, dl: 0 }); cars.length = L.length;
    L.forEach((a, i) => { const c = cars[i]; if (!Array.isArray(a) || a.length < 6 || !a.every(Number.isFinite) || !KINDS[a[3]]) { c.on = false; return; } const [p, o, w, k, hue, s] = a; if (!c.on || c.k !== k || Math.abs(p - c.p) * m > 30) Object.assign(c, { on: true, p, off: o, k, vy: 0, hit: 0, haz: 0, rot: 0, rv: 0, dl: 0 }); Object.assign(c, { sp: p, so: o, age: 0, v: w, col: hue & 0xffffff, br: s & 1, lane: 1, to: s & 4 ? 0 : s & 8 ? 2 : 1, blink: s & 12 ? .5 : 0 }); if (s & 2) c.haz = .5; });
  }
  const report = () => cars.map((c) => c.on ? [+c.p.toFixed(2), +c.off.toFixed(1), +c.v.toFixed(1), c.k, c.col, (c.br ? 1 : 0) + (c.haz > 0 ? 2 : 0) + (c.blink > 0 ? c.to < c.lane ? 4 : 8 : 0)] : 0);
  const K_W = (c) => KINDS[c.k].w / 2 + .1;
  function traffic(dt, me, off) {
    const m = m1(), L = cars.filter((c) => c.on);
    if (feed) { for (const c of L) { c.age += dt; c.p += c.v * dt / m; const e = c.sp + c.v * Math.min(1, c.age) / m - c.p; c.p += Math.abs(e) * m > 14 ? e : e * Math.min(1, dt * 4); c.off += (c.so - c.off) * Math.min(1, dt * 5); if (c.hit > 0) c.hit -= dt; if (c.haz > 0) c.haz -= dt; if (c.rot || c.rv) { c.rv += (-c.rot * 16 - c.rv * 3.4) * dt; c.rot += c.rv * dt; } } return; }
    for (const c of cars) {
      if (!c.on || (c.p - me) * m < -BACK || (c.p - me) * m > AHEAD + 160) { put(c, AHEAD * (.75 + Math.random() * .3)); continue; }
      if (wall != null && c.p < wall && (wall - c.p) * m < 26) { put(c, AHEAD * (.9 + Math.random() * .3)); continue; }
      let lead = null; for (const o of L) if (o !== c && (o.lane === c.lane || o.to === c.lane || o.to === c.to || Math.abs(o.off - c.off) < 1.9) && o.p > c.p && (o.p - c.p) * m < 24 && (!lead || o.p < lead.p)) lead = o;
      const want = lead ? Math.min(c.cruise, lead.v - 1) : c.cruise * (c.haz > 0 ? .72 : 1); c.br = want < c.v - .6 ? 1 : Math.max(0, c.br - dt * 3); c.v += Math.max(-9, Math.min(2.5, want - c.v)) * dt; c.p += c.v * dt / m; c.turn -= dt;
      if (c.lane === shut && c.to === shut) { c.to = shut ? shut - 1 : 1; c.blink = .5; }
      if (bars.length && c.to === c.lane && c.lane && barred(LANES[c.lane], c.p, 210)) {                        // this lane ends: move over while there is time
        if ((c.p - me) * m > 220 || (c.p - me) * m < -40) { let l = c.lane; while (l && barred(LANES[l], c.p, 210)) l--; if (!L.some((o) => o !== c && o.lane === l && Math.abs(o.p - c.p) * m < 14)) { c.lane = c.to = l; c.off = LANES[l]; } else c.on = false; continue; }
        if (!L.some((o) => o !== c && (o.lane === c.lane - 1 || o.to === c.lane - 1) && Math.abs(o.p - c.p) * m < 11)) { c.to = c.lane - 1; c.blink = .4; } else c.v = Math.max(9, c.v - 6 * dt);
      }
      if (c.turn < 0 && c.to === c.lane) { c.turn = 9 + Math.random() * 14; const n = c.lane + (Math.random() < .5 ? -1 : 1), gap = (me - c.p) * m; if (n >= 0 && n < LANES.length && n !== shut && !barred(LANES[n], c.p, 260) && !(gap > -22 && gap < 6) && !L.some((o) => o !== c && (o.lane === n || o.to === n) && Math.abs(o.p - c.p) * m < 20)) { c.to = n; c.blink = 1.1; } }
      if (c.blink > 0) c.blink -= dt; else if (c.to !== c.lane) { const d = LANES[c.to] - c.off; c.vy += Math.max(-4 * dt, Math.min(4 * dt, Math.sign(d) * Math.min(1.9, Math.abs(d) * 1.4) - c.vy)); c.off += c.vy * dt; if (Math.abs(d) < .15) { c.lane = c.to; c.vy = 0; } }
      if (c.hit > 0) c.hit -= dt; if (c.haz > 0) c.haz -= dt; if (c.rot || c.rv) { c.rv += (-c.rot * 16 - c.rv * 3.4) * dt; c.rot += c.rv * dt; if (Math.abs(c.rot) + Math.abs(c.rv) < .002) c.rot = c.rv = 0; }
      // Pushed out of its lane: it slides, then steers back.
      if (c.kv) { c.off = clamp1(c.off + c.kv * dt, HW - K_W(c)); c.kv *= Math.exp(-2.4 * dt); if (Math.abs(c.kv) < .15) { c.kv = 0; c.back = 1; } } else if (c.back && c.to === c.lane) { const d = LANES[c.lane] - c.off; c.off += clamp1(d, 1.4 * dt); if (Math.abs(d) < .1) c.back = 0; }
    }
  }
  const col = new X.Color(), HEAD = [1, .9, .7], TAIL = [1, .05, .03];
  function paintCars(list = cars, me = meP) {
    if (!fleet || !fleet.root.visible) return; const n = KINDS.map(() => 0), night = tm === 2, G = fleet.glow.geometry.attributes, cp = cam.position; const blob = night || !sun.castShadow; let gn = 0, pn = 0, un = 0; NIGHT.value = night ? 1 : tm === 1 ? .5 : 0; BLINK.value = performance.now() % 700 < 370 ? 1 : 0;
    const A = alley(); for (const c of list) if (c.on) { const p = L0 + c.p, i = wrap(p), j = wrap(p + 1), f = p - Math.floor(p), Pi = roadP(A, i), Pj = roadP(A, j), dx = roadD(A, i).x, dz = roadD(A, i).z, o = fleet.kinds[c.k], id = n[c.k]; if (!o || id >= MAX || Math.abs(c.p - me) * m1() > AHEAD) continue; n[c.k]++;
      const ry = Math.atan2(dx, dz) + Math.atan2(c.vy, Math.max(8, c.v)) + (c.rot || 0), rx = -Math.atan((Pj.y - Pi.y) * N / len), k = KINDS[c.k], L = k.l / 2;
      q.scale.set(1, 1, 1); q.position.set(Pi.x + (Pj.x - Pi.x) * f + dz * c.off, Pi.y + (Pj.y - Pi.y) * f, Pi.z + (Pj.z - Pi.z) * f - dx * c.off); q.rotation.set(rx + (c.br || 0) * .008, ry, (c.rv || 0) * .03); q.updateMatrix(); o.setMatrixAt(id, q.matrix); o.setColorAt(id, col.setHex(c.col).convertSRGBToLinear()); o.geometry.attributes.iL.setXY(id, c.br || 0, c.haz > 0 ? 2 : c.blink > 0 ? Math.sign(c.to - c.lane) || 1 : 0);
      if (blob && un < MAX) { q.position.y += .03; q.rotation.set(rx, ry, 0); q.scale.set(k.w * 1.32, 1, k.l * 1.12); q.updateMatrix(); fleet.under.setMatrixAt(un++, q.matrix); q.position.y -= .03; }
      if (!night) continue; const sx = Math.cos(ry), sz = -Math.sin(ry), fx = Math.sin(ry), fz = Math.cos(ry), x0 = q.position.x, y0 = q.position.y, z0 = q.position.z, ax = cp.x - x0, az = cp.z - z0, dist = Math.hypot(ax, az) || 1, see = (ax * fx + az * fz) / dist;      // see: 1 in front of the car, -1 behind it
      if (gn < MAX * 2 - 1) { const front = see > 0, u = Math.min(1, Math.max(0, Math.abs(see) * 1.5 - .3)) * (front ? 1.25 : .38 + (c.br || 0) * .9) * Math.min(1, .25 + dist / 45), a = (front ? L + .1 : -L - .14), y = y0 + (k.nose || k.bus ? .9 : front ? .7 : .85), w = k.w * .39, H = front ? HEAD : TAIL; for (const s of [-1, 1]) { G.position.setXYZ(gn, x0 + sx * s * w + fx * a, y, z0 + sz * s * w + fz * a); G.color.setXYZ(gn++, H[0] * u, H[1] * u, H[2] * u); } }
      if (dist < 170 && pn < MAX * 2 - 1) { q.position.set(x0 + fx * (L + 6.2), y0 + .035, z0 + fz * (L + 6.2)); q.rotation.set(rx, ry, 0); q.scale.set(4.6, 1, 13); q.updateMatrix(); fleet.pool.setMatrixAt(pn, q.matrix); fleet.pool.setColorAt(pn++, col.setRGB(.34, .29, .2)); q.position.set(x0 - fx * (L + 1.5), y0 + .035, z0 - fz * (L + 1.5)); q.rotation.y = ry + PI; q.scale.set(3.2, 1, 4.6); q.updateMatrix(); fleet.pool.setMatrixAt(pn, q.matrix); const b = .1 + (c.br || 0) * .32; fleet.pool.setColorAt(pn++, col.setRGB(b, b * .05, b * .03)); }
    }
    fleet.under.count = un; fleet.under.visible = un > 0; if (un) fleet.under.instanceMatrix.needsUpdate = true;
    fleet.kinds.forEach((o, k) => { o.castShadow = !blob; o.count = n[k]; o.visible = n[k] > 0; if (n[k]) o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = o.geometry.attributes.iL.needsUpdate = true; });
    fleet.glow.visible = gn > 0; fleet.glow.geometry.setDrawRange(0, gn); if (gn) G.position.needsUpdate = G.color.needsUpdate = true; fleet.pool.count = pn; fleet.pool.visible = pn > 0; if (pn) fleet.pool.instanceMatrix.needsUpdate = fleet.pool.instanceColor.needsUpdate = true;
  }

  // ------------------------------------------------------------------ points and crashes
  const clamp1 = (n, m) => Math.max(-m, Math.min(m, n));
  // The weights decide who gives way: a hatchback is thrown forward, a bus hardly notices.
  function crash(c, dl, dw, on) {
    const K2 = KINDS[c.k], rear = Math.abs(dl) - (K2.l + 4.5) / 2 > Math.abs(dw) - (K2.w + 1.95) / 2, now = performance.now(), CR = window.CRASH, i = wrap(idx), kg = K2.l * K2.w * K2.h * 118, share = kg / (kg + (CR ? CR.mine : 1500)), s = Math.sign(-dw) || 1, fresh1 = c.hit <= 0;
    let close = 0; const push = (a, b, w, firm) => { if (CR) CR.kick(D[i].x * a + D[i].z * b, D[i].z * a - D[i].x * b, w, firm); else v += a; };      // firm: you drove into it, so you keep control
    if (rear) { close = dl > 0 ? v - c.v : c.v - v; const u = Math.max(0, close) * 1.2, q = dl > 0 ? 1 : -1; if (u) { push(-q * u * share, 0, -q * dw * u * .035 * share * (dl > 0 ? .12 : 1), dl > 0); c.v = Math.max(0, c.v + q * u * (1 - share)); } c.p += q * .8 / m1(); }
    else { close = Math.max(0, -s * (Math.sin(va - Math.atan2(D[i].x, D[i].z)) * v - (c.vy || 0))); const u = (close + 1.5) * 1.2; x += D[i].z * s * .35; z -= D[i].x * s * .35; if (fresh1) { v *= .95; push(0, s * u * share, 0, true); c.kv = -s * u * (1 - share) * 1.6; } c.off -= s * .12; }
    if (Math.abs(c.rv || 0) < 1) c.rv = (rear ? (Math.abs(dw) > .3 ? Math.sign(dw) : Math.random() < .5 ? -1 : 1) * (.8 + close * .17) : Math.sign(dw) * (.8 + close * .3)) * Math.min(1, (1 - share) * 2); c.haz = 7; if (!fresh1) return; if (rear && dl > 0 && close > 11 && share < .75) { c.cruise = Math.min(c.cruise, 7); c.haz = 60; }      // a hard hit: it limps on with its hazard lights going
    c.hit = 1.6; carT = now; shake = Math.max(shake, rear ? .6 : .3);
    if (CR) CR.at(dl, dw, Math.max(rear ? .25 : .15, CR.force(close)), c.col); else try { if (snd) snd.thud(rear ? 1 : .5); } catch (e) {}
    on.crash(rear && dl > 0);
  }
  /** One step of traffic round the player. on.near(tight) for a close pass, on.crash(head on) for a hit. */
  function roll(dt, on) {
    const me = meP = fr(), off = side(), m = m1(), high = window.STUNT ? STUNT.me.H : 0, away = done || !!alley(); traffic(dt, me, off);
    for (const c of cars) if (c.on) {
      const K2 = KINDS[c.k], dl = (c.p - me) * m, dw = c.off - off, was = c.dl; c.dl = dl; if (away || high > K2.h * .8) continue;
      if (Math.abs(dl) < (K2.l + 4.4) / 2 && Math.abs(dw) < (K2.w + 1.9) / 2) { crash(c, dl, dw, on); continue; }
      if (was > 0 && dl <= 0 && was < 20 && c.hit <= 0 && v - c.v > 9) {
        const gap = Math.abs(dw) - (K2.w + 1.95) / 2; if (gap > 1.25) continue; MODES.count('near'); on.near(gap < .55);
      }
    }
  }
  // Traffic for other events (police.js) and for the replay.
  const kit = { LANES, KINDS, fr, side, m1, roll, get cars() { return cars; },
    open() { if (!fleet) build(); S.add(fleet.root); fleet.root.visible = true; return fleet; }, close() { if (fleet) { fleet.root.visible = false; S.remove(fleet.root); } cars = []; feed = false; }, hear, report,
    /** Up to n cars on the road; new ones join far ahead. */
    more(n) { while (cars.length < n) cars.push({ on: false, dl: 0 }); }, keep(lane) { shut = lane; }, stop(p) { wall = p; }, clear(lane, a, b) { for (const c of cars) if (c.on && (c.lane === lane || c.to === lane) && c.p > a && c.p < b) c.on = false; },
    /** n cars, in four lanes, or in the lanes given (a city street, with taxis and buses). */
    fill(n, row, from = 70) { feed = false; shut = -1; wall = null; bars = []; lap = len; city = !!row; if (from !== 70 && window.STUNT) for (const s of STUNT.list) if (s.k === 'sky') { const a = ((s.i - L0) % N + N) % N * m1(); bars.push([a, a + 62, 1]); } LANES.splice(0, LANES.length, ...(row || ROW.map((o) => o * HW / 10.5))); cars = Array.from({ length: n }, () => ({ on: false, dl: 0 })); meP = prog; cars.forEach((c, i) => put(c, from + i * (AHEAD - from + 30) / Math.max(1, n), true)); paintCars(); },
    snap: () => cars.filter((c) => c.on).map((c) => ({ on: true, p: c.p, off: c.off, v: c.v, vy: c.vy, k: c.k, col: c.col, blink: c.blink, br: c.br, haz: c.haz, rot: c.rot, lane: c.lane, to: c.to })), show(list, me) { hold = !!list; if (list) paintCars(list, me); } };

  /** An open road under any race: a mode with traffic: [cars, in a city?] gets this (modes.js). Rivals go round the cars too (racecraft.js). */
  const road = { on: false, hits: 0,
    open() { kit.open(); road.on = true; }, close() { if (road.on) kit.close(); road.on = false; },
    reset([n, town]) { road.hits = 0; road.told = false; kit.fill(n, town ? ROW.map((o) => o * HW / 10.5) : null, 130); },
    tick(dt) {
      if (!road.told && time > .4) { road.told = true; MODES.say('OPEN ROAD', city ? 'Mind the taxis and the buses' : 'You are not the only ones up here', '#fff', 2600); }
      roll(dt, { crash(head) { road.hits++; MODES.count('bump'); if (head) MODES.say('CRASH', '', '#ff7a6a', 900); }, near(tight) { nitro = Math.min(1, nitro + (tight ? .07 : .04)); MODES.say(tight ? 'So close' : 'Near miss', '+ nitro', '#ffd23a', 800); try { if (snd) shot('wind', .5); } catch (e) {} } });
      const m = m1(); for (const b of bots) if (!b.net && !((b.g.userData.high || 0) > 1.4)) for (const c of cars) if (c.on) {       // a rival that did not get round in time
        const K2 = KINDS[c.k], dl = (c.p - b.p) * m, dw = c.off - b.off; if (Math.abs(dl) > (K2.l + 4.4) / 2 || Math.abs(dw) > (K2.w + 1.9) / 2) continue;
        if (dl > 0 && Math.abs(dw) < 1.5) { b.v = Math.min(b.v, c.v * .9); c.haz = 5; if (Math.abs(c.rv || 0) < 1) c.rv = (Math.sign(dw) || 1) * 1.2; } b.off = Math.max(1.9 - HW, Math.min(HW - 1.9, b.off - (Math.sign(dw) || 1) * 3 * dt));
      }
    } };
  function tick(dt) {
    if (M.over) return; M.left = TIME - time; M.comboT -= dt; if (M.comboT < 0) M.combo = 0;
    if (v > 55) M.score += (v - 55) * 3.2 * dt;                                  // holding real speed counts too
    roll(dt, { crash(head) { M.combo = 0; M.hits++; if (head) MODES.say('CRASH', 'Combo lost', '#ff7a6a', 1100); }, near(tight) {
        M.combo = Math.min(10, M.combo + 1); M.comboT = 4; M.near++; M.top = Math.max(M.top, M.combo);
        const pts = Math.round((tight ? 160 : 100) * (1 + (M.combo - 1) * .25)); M.score += pts; nitro = Math.min(1, nitro + .05); MODES.say(`+${pts}`, (tight ? 'So close' : 'Near miss') + (M.combo > 1 ? `  x${M.combo}` : ''), tight ? '#ffd23a' : '#fff', 900); try { if (snd) shot('wind', .5); } catch (e) {}
      } });
    if (M.goal && !M.passed && M.score >= M.goal[1]) { M.passed = true; MODES.say(`You passed ${M.goal[0]}`, 'Keep going', '#6dff8a', 2200); }
    MODES.strip([[Math.max(0, M.left).toFixed(1), 'SECONDS', M.left < 10 ? '#ff7a6a' : ''], [Math.floor(M.score).toLocaleString(), 'SCORE', M.passed ? '#6dff8a' : ''], M.goal ? [M.goal[1].toLocaleString(), M.goal[0]] : [st.best.toLocaleString(), 'YOUR BEST'], ['x' + Math.max(1, M.combo), 'COMBO', M.combo > 1 ? '#ffd23a' : '']]);
    if (M.left <= 0) { M.over = true; MODES.finish(); }
  }
  const DEF = {
    id: 'highway', name: 'Highway Battle', laps: 99, map: MAP, bots: [], quiet: true,
    begin() { kit.open(); },
    reset() {
      M = { score: 0, combo: 0, comboT: 0, near: 0, hits: 0, top: 0, left: TIME, goal: TARGETS[st.beat] || null, passed: false, over: false, spoke: false }; kit.fill(COUNT);
    },
    tick(dt) { if (!M.spoke && time > .5) { M.spoke = true; if (M.goal) { MODES.say(`Beat ${M.goal[0]}`, M.goal[1].toLocaleString() + ' points. Squeeze past the traffic', '#fff', 3000); if (CO.mode() !== 'off') CO.speak(LINES[M.goal[0]], M.goal[0]); } } tick(dt); },
    end() { kit.close(); M = null; }, info: () => ({ score: Math.floor(M.score), won: M.won }),
    hud: () => 'HIGHWAY BATTLE', sub: () => M ? `${Math.ceil(M.left)} seconds left  ·  ${Math.floor(M.score).toLocaleString()} points` : '',
    pay() {
      const s = Math.floor(M.score); let n = Math.min(600, Math.round(s / 25)); M.record = s > st.best; if (M.record) st.best = s; M.won = false;
      if (M.goal && s >= M.goal[1]) { M.won = true; while (TARGETS[st.beat] && s >= TARGETS[st.beat][1]) { st.beat++; n = Math.min(950, n + 300); } } save('apex-highway', JSON.stringify(st)); return n;
    },
    result() {
      const s = Math.floor(M.score).toLocaleString(), g = M.goal, nx = TARGETS[st.beat];
      return { badge: s, title: M.won ? `You beat ${g[0]}` : M.record ? 'New best score' : g ? `${g[0]} keeps the top spot` : 'Highway run', sub: M.won && nx ? `Next: ${nx[0]} with ${nx[1].toLocaleString()}` : 'Your best: ' + st.best.toLocaleString(),
        rows: [['·', 'Near misses', M.near], ['·', 'Best combo', 'x' + Math.max(1, M.top)], ['·', 'Crashes', M.hits]].concat(g ? [['·', g[0] + ' to beat', g[1].toLocaleString()]] : []), line: `${s} points, ${M.near} near misses` };
    },
  };
  (function frame() { if (!garage && !hold) paintCars(); requestAnimationFrame(frame); })();
  MODES.extra.push(() => ['Highway Battle', TARGETS[st.beat] ? `Weave through traffic. Beat ${CO.full(TARGETS[st.beat][0])}: ${TARGETS[st.beat][1].toLocaleString()} points.` : `Weave through traffic. Your best: ${st.best.toLocaleString()}.`, '75 SECONDS  |  TRAFFIC', () => !MODES.busy() && COVER.start('Highway Battle', () => MODES.start(DEF))]);
  window.highway = { kit, road, start: () => MODES.start(DEF), get state() { return M; }, get cars() { return cars; }, st, TARGETS };
})();
