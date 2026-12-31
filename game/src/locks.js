// Hair grown in locks: a few hundred ribbons of strands with their root in the scalp, each with a bend of its own, combed by a
// style. What is cut short stands as single strands (PEOPLE.beard). PEOPLE.head asks here first; who has no style keeps the hair
// of the MakeHuman set. Exposes window.LOCKS {STYLES, grow, ms}.
(() => {
  if (typeof THREE === 'undefined') return;
  const X = THREE, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, ms = {};
  const rnd = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // In a style x, y, z is the root on the neutral head, in tenths of a metre: x to the driver's left, y up (eyes 7.3, crown 8.5), z ahead
  // (forehead 1). h: height above the hairline. `lock` gives null or { d: where it is combed to, up: how much it stands off, l: length and
  // w: width in metres, g: how much it falls, c: how much it curls, hug: height above the skin, grey }. `fuzz`: how full the short hair is.
  const STYLES = {
    // Short, faded sides; the top long, messy and thrown over to one side.
    ace: { n: 1500, fuzzL: .0075, fuzzN: 15000, gloss: 1, tint: .5,
      fuzz: (x, y, z, h) => sm(-.02, .22, h) * sm(8.22, 7.98, y),
      area: (x, y, z, h) => sm(-.03, .05, h) * sm(7.78, 7.98, y + .10 * sm(.3, .9, z)),
      lock(x, y, z, h, R) {
        const f = sm(.1, .85, z), t = sm(7.8, 8.2, y), b = sm(-.1, -.7, z), j = () => (R() - .5) * .34;
        return { d: [.55 + x * .55 + j(), .15 - .5 * b, .10 + .10 * f - 1.0 * b + j()], up: .10 + .62 * f * t + .16 * R(), l: (.024 + .026 * f * t + .006 * t) * (.75 + .4 * R()), w: .0044 + .0034 * R(), stick: .10, g: .34 + .2 * R(), c: (R() - .5) * .8, hug: .0025 + .010 * R() * (.4 + .6 * t) };
      } },
    // Combed straight back, heavy, grey at the temples.
    bear: { n: 1500, fuzzL: .010, fuzzN: 12000, gloss: .8, tint: .7,
      fuzz: (x, y, z, h) => Math.max(sm(-.03, .16, h) * sm(8.0, 7.7, y), sm(-.07, .03, h) * sm(.16, .08, h) * sm(7.4, 7.6, y)),
      area: (x, y, z, h) => sm(-.05, .05, h) * sm(7.30, 7.46, y) * (Math.abs(x) > .765 && y < 7.7 ? 0 : 1),
      lock(x, y, z, h, R) {
        const t = sm(7.75, 8.15, y), f = sm(.35, .95, z) * t, b = sm(-.2, -.8, z);
        return { d: [x * .22 + (R() - .5) * .14, -.30 * (1 - t) - .8 * b, -1], up: -.05 + .16 * f + .05 * R(), l: (.034 + .044 * t - .012 * b) * (.75 + .4 * R()), w: .0048 + .0034 * R(), stick: .34, g: .14 + .10 * R(), c: (R() - .5) * .4, hug: .0030 + .0085 * R() * (.35 + .65 * t), grey: (1 - t) * .55 * R() + .10 * R() };
      } },
    // A close crop that fades out over the ears.
    blaze: { n: 0, fuzzL: .0036, fuzzN: 26000, gloss: 0, fuzz: (x, y, z, h) => sm(-.03, .20, h) * (.45 + .55 * sm(7.5, 8.1, y)) },
    // A sleek bob, parted on the left, that hides one eye.
    yuki: { n: 1600, K: 13, tuck: 1, fuzzL: .006, fuzzN: 5000, gloss: 1.7,
      fuzz: (x, y, z, h) => sm(-.05, .05, h) * sm(7.2, 7.5, y) * sm(8.2, 7.9, y),
      area: (x, y, z, h) => sm(-.05, .04, h) * sm(7.05, 7.35, y) * (Math.abs(x) > .765 && y < 7.7 || z > .02 && y < 7.72 ? 0 : 1),
      lock(x, y, z, h, R) {
        const a = x - .20 + (R() - .5) * .05, sd = a < 0 ? -1 : 1, t = sm(7.5, 8.2, y), k = sm(.1, -.5, z), f = sm(.35, .75, z) * (sd < 0 ? 1 : 0), j = (R() - .5) * .07, end = 6.18 + .30 * f + .16 * k + .07 * R();
        return { d: [sd * (1 - .15 * f) * (1 - k) + x * .35 * k + j, -.30 - 1.2 * (1 - t), .42 * f - .22 * sm(.3, .8, z) * (1 - f) - .75 * k + j], up: .02 + .05 * t, l: Math.max(.04, (y - end) * .098 + Math.max(0, .72 - Math.abs(x)) * .062 * (1 - .4 * f)), w: .0058 + .0040 * R(), stick: .50, back: .003, g: .80 + .12 * R(), c: j * .5, hug: .0035 + .0090 * R() * (.5 + .5 * sm(.02, .30, Math.abs(a))) };
      } },
    // Short twists with a mind of their own, thrown to one side.
    zuri: { n: 900, fuzzL: .005, fuzzN: 12000, gloss: .8,
      fuzz: (x, y, z, h) => sm(-.03, .14, h),
      area: (x, y, z, h) => sm(-.03, .06, h) * sm(7.62, 7.80, y),
      lock(x, y, z, h, R) {
        const f = sm(.1, .9, z), j = () => (R() - .5) * .6;
        return { d: [-.75 + x * .6 + j(), .15 + j() * .4, .35 * f - .7 * sm(.1, -.6, z) + j()], up: .22 + .26 * R(), l: (.036 + .024 * f) * (.7 + .45 * R()), w: .0050 + .0014 * R(), twist: 1, stick: .14, g: .66 + .3 * R(), c: (R() - .5) * 2.2, hug: .004 + .013 * R() };
      } },
  };

  /** Four locks side by side: strands that run from the root (bottom) and end one by one towards the tip. */
  let pic = null;
  function picture() {
    if (pic) return pic; const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), R = rnd(11); x.lineCap = 'round';
    for (let k = 0; k < 4; k++) { const x0 = k * 256 + 128; x.save(); x.beginPath(); x.rect(k * 256 + 1, 0, 254, H); x.clip();
      for (let i = 0; i < 90; i++) {
        const a = (R() * 2 - 1), e = H * (.03 + .55 * Math.pow(R(), 1.5) * (.35 + .65 * Math.abs(a)) + .04 * R()), bx = x0 + a * 116, tx = x0 + a * (40 + 56 * R()) + (R() - .5) * 40, v = 40 + 215 * Math.pow(R(), 1.3) * (.5 + .5 * i / 90) | 0, thick = .55 + .6 * R();
        x.strokeStyle = `rgb(${v},${v},${v})`; let px = bx, py = H + 4; const n = 9; for (let j = 1; j <= n; j++) { const t = j / n, m = t * t * (3 - 2 * t), qx = bx + (tx - bx) * m, qy = H + (e - H) * t; x.lineWidth = (9 - 6.6 * t) * thick; x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); px = qx; py = qy; }
      } x.restore(); }
    pic = new X.CanvasTexture(c); pic.anisotropy = 4; pic.encoding = X.LinearEncoding; return pic;
  }

  const PAINT = `vec4 t=texture2D(uMap,v_luv);float a=t.a*1.25;if(uSoft>.5?(a<.05||a>=.55):a<.55)discard;float g=t.r/max(t.a,.2);
diffuseColor.rgb=mix(uHairC,uGrey,v_lt.y)*v_lt.x*(.10+1.25*g)*mix(.45,1.1,smoothstep(0.,.45,v_luv.y));diffuseColor.a=uSoft>.5?a/.55:1.;rg=.95;bh=0.;`;
  // Light runs along a strand and not round it: two bright bands across the locks, one of the lamp and one of the hair.
  // What stands in the shade still gets the sky from above and a little through its edge: hair is never a black hole.
  const SHINE = `{vec3 T0=normalize(v_ht),V0=normalize(vViewPosition);float j=(diffuseColor.r/max(uHairC.r,.002)-.8)*.12,sky=.55+.45*dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)),rim=pow(1.-abs(dot(normal,V0)),3.);outgoingLight+=(diffuseColor.rgb+vec3(.010))*(.36*sky+.45*rim)+vec3(.030,.032,.036)*uGloss*sky*g*g*pow(max(0.,1.-dot(T0,V0)*dot(T0,V0)),6.);
#if NUM_DIR_LIGHTS>0
{vec3 L=directionalLights[0].direction,Hh=normalize(L+V0);float n=clamp(dot(normal,L)*.7+.3,0.,1.),p=dot(normalize(T0+normal*(j-.06)),Hh),q=dot(normalize(T0+normal*(j+.16)),Hh);outgoingLight+=directionalLights[0].color*n*(vec3(.016)*pow(max(0.,1.-p*p),55.)+(uHairC*.9+.004)*pow(max(0.,1.-q*q),14.)*.5)*uGloss*(.15+1.5*g*g);}
#endif
#if NUM_DIR_LIGHTS>1
{vec3 L=directionalLights[1].direction,Hh=normalize(L+V0);float n=clamp(dot(normal,L)*.7+.3,0.,1.),p=dot(normalize(T0+normal*j),Hh);outgoingLight+=directionalLights[1].color*n*vec3(.013)*pow(max(0.,1.-p*p),40.)*uGloss*(.15+1.5*g*g);}
#endif
}`;

  /** What has grown once: the same head gets the same again at once. */
  const grown = new Map();
  /**
   * Grows the hair of driver `id`. r: the head as PEOPLE.head knows it {P, N, bp, T}; hc: the colour, linear; h: what DRIVERS lends;
   * lite: fewer and coarser locks. Returns the meshes, or null when this driver has no style.
   */
  function grow(id, r, hc, h, lite) {
    const S = STYLES[id]; if (!S) return null; const short = () => S.fuzz && PEOPLE.beard(r, (x, y, z) => y < 6.6 ? 0 : S.fuzz(x, y, z, h.hairLine(x, y, z)), S.fuzzL, Math.round(S.fuzzN * (lite ? .12 : 1)), hc, h.shade, h.u); if (!S.n) { const o = short(); o.castShadow = false; return [o]; } const t0 = performance.now(), { bp, T } = r, I = T.I, R = rnd(23), { shade, u, hairLine } = h, V = (a, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];
    let raw = grown.get(id + lite); if (!raw) { let { P, N } = r;
    // The scalp, in cells of 12 mm, to keep every lock out of the head.
    // Long hair falls past the ears: under it the head goes straight down there, a little wider than the skull.
    const S0 = P, N0 = N; if (S.tuck) { let W = 0; for (let i = 0; i < P.length / 3; i++) if (bp[i * 3 + 1] > 7.8 && bp[i * 3 + 1] < 7.95) W = Math.max(W, Math.abs(P[i * 3])); P = P.slice(); N = N.slice(); for (let i = 0; i < P.length / 3; i++) { const x = bp[i * 3], y = bp[i * 3 + 1], z = bp[i * 3 + 2]; if (Math.abs(x) > .66 && y > 6.7 && y < 7.85 && z > -.55 && z < .35) { P[i * 3] = Math.sign(x) * (W + .0005); N[i * 3] = Math.sign(x); N[i * 3 + 1] = N[i * 3 + 2] = 0; } } }
    const cell = .012, M = new Map(), key = (x, y, z) => (Math.floor(x / cell) + 512) * 1048576 + (Math.floor(y / cell) + 512) * 1024 + Math.floor(z / cell) + 512;
    for (let i = 0; i < P.length / 3; i++) if (bp[i * 3 + 1] > 6.5) { const k = key(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), q = M.get(k); if (q) q.push(i); else M.set(k, [i]); }
    const near = (p, far) => { let b = -1, bd = 1e9; for (let e = 1; e < far && b < 0; e++) for (let x = -e; x <= e; x++) for (let y = -e; y <= e; y++) for (let z = -e; z <= e; z++) { const q = M.get(key(p[0] + x * cell, p[1] + y * cell, p[2] + z * cell)); if (q) for (const i of q) { const d = (P[i * 3] - p[0]) ** 2 + (P[i * 3 + 1] - p[1]) ** 2 + (P[i * 3 + 2] - p[2]) ** 2; if (d < bd) { bd = d; b = i; } } } return b; };
    const sum = [], tri = []; let A = 0;
    for (let i = 0; i < I.length; i += 3) { const c = [0, 1, 2].map((k) => (bp[I[i] * 3 + k] + bp[I[i + 1] * 3 + k] + bp[I[i + 2] * 3 + k]) / 3); if (c[1] < 6.6) continue; const m = S.area(c[0], c[1], c[2], hairLine(...c)); if (m < .02) continue; const p = V(P, I[i]), q = V(P, I[i + 1]), s = V(P, I[i + 2]), e = q.map((x, k) => x - p[k]), f = s.map((x, k) => x - p[k]); A += m * Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]); sum.push(A); tri.push(i); }
    const many = Math.round(S.n * (lite ? .6 : 1)), K = Math.round((S.K || 8) * (lite ? .75 : 1)), vn = many * (K + 1) * 3, pos = new Float32Array(vn * 3), nor = new Float32Array(vn * 3), tan = new Float32Array(vn * 3), uv = new Float32Array(vn * 2), lt = new Float32Array(vn * 2), idx = []; let v = 0;
    const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    for (let n = 0; n < many; n++) {
      const w = (n + R()) / many * A; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (sum[m] < w) lo = m + 1; else hi = m; } const i = tri[lo]; let a = R(), b = R(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const g = 1 - a - b, at = (B) => [0, 1, 2].map((k) => B[I[i] * 3 + k] * g + B[I[i + 1] * 3 + k] * a + B[I[i + 2] * 3 + k] * b);
      let p = at(S0), nn = unit(at(N0)); const B = at(bp), L = S.lock(B[0], B[1], B[2], hairLine(...B), R); if (!L) continue;
      const wide = L.w * (lite ? 1.3 : 1), D = unit(L.d), step = L.l / K, col = Math.floor(R() * 4), flip = R() < .5, tone = .62 + .62 * R(), roll = (R() - .5) * .7, s0 = v; let d = dot(D, nn); d = unit(D.map((x, k) => x - nn[k] * d)); d = unit(d.map((x, k) => x + nn[k] * L.up)); p = p.map((x, k) => x - nn[k] * .0015 - d[k] * (L.back || 0));
      for (let j = 0; j <= K; j++) {
        const t = j / K; let sd = unit(cross(d, nn)); const up = unit(cross(sd, d)), cr = Math.cos(roll), sr = Math.sin(roll), s2 = sd.map((x, k) => x * cr + up[k] * sr), o2 = up.map((x, k) => x * cr - sd[k] * sr), hw = wide * .5 * (.75 + .45 * Math.sin(Math.PI * Math.min(1, t * 1.25 + .1))) * (L.twist ? 1 - .35 * t ** 6 : 1 - .72 * t * t);
        for (const e of [-1, 0, 1]) { for (let k = 0; k < 3; k++) { pos[v * 3 + k] = p[k] + s2[k] * e * hw + o2[k] * (e ? -.32 : L.twist ? .75 : .12) * hw; tan[v * 3 + k] = d[k]; } const q = unit(o2.map((x, k) => x * .75 + nn[k] * .55 + s2[k] * e * .55)); nor.set(q, v * 3); uv[v * 2] = (col + (flip ? .5 - e * .49 : .5 + e * .49)) / 4; uv[v * 2 + 1] = t; lt[v * 2] = tone * (.55 + .45 * clamp((L.hug || 0) / .008 + t * .5, 0, 1)); lt[v * 2 + 1] = L.grey || 0; v++; }
        if (j === K) break;
        for (let k = 0; k < 3; k++) p[k] += d[k] * step;
        const q = near(p, L.stick ? 5 : 3); if (q >= 0) { const m = V(N, q), c = V(P, q), out = dot(p.map((x, k) => x - c[k]), m), want = L.hug * sm(0, .35, t + 1 / K) + .0012; if (out < want) { const e = want - out; p = p.map((x, k) => x + m[k] * e); const into = dot(d, m); if (into < 0) d = d.map((x, k) => x - m[k] * into * .9); } else if (L.stick && out > want + .002) d = d.map((x, k) => x - m[k] * L.stick * Math.min(1, (out - want) / .008) * 8 / K); nn = unit(nn.map((x, k) => x * .4 + m[k] * .6)); }
        d[1] -= L.g * (.35 + t) * 2.2 / K; const tw = L.c / K; d = unit(d.map((x, k) => x + sd[k] * tw));
      }
      for (let j = 0; j < K; j++) for (const e of [0, 1]) { const q = s0 + j * 3 + e; idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
    }
    grown.set(id + lite, raw = { pos, nor, tan, uv, lt, idx }); }
    const G = new X.BufferGeometry(), at = (n, a, k) => G.setAttribute(n, new X.BufferAttribute(a, k)); at('position', raw.pos.slice(), 3); at('normal', raw.nor.slice(), 3); at('ht', raw.tan, 3); at('luv', raw.uv, 2); at('lt', raw.lt, 2); G.setIndex(raw.idx); const out = [];
    for (const soft of lite ? [0] : [0, 1]) { const o = new X.Mesh(G, shade({ key: 'lock' + soft, face: 1, m: { side: X.DoubleSide, envMapIntensity: .05, transparent: !!soft, depthWrite: !soft }, vs: 'v_ht=normalMatrix*ht;', post: SHINE }, { ht: 'vec3', luv: 'vec2', lt: 'vec2' }, { uMap: { t: 'sampler2D', value: picture() }, uSoft: u('float', soft), uHairC: u('vec3', hc), uGrey: u('vec3', new X.Color(.20, .195, .19)), uGloss: u('float', S.gloss) }, PAINT)); o.castShadow = !soft; o.receiveShadow = true; o.renderOrder = soft * 3; o.name = 'locks'; out.push(o); }
    const fz = short(); if (fz) { fz.castShadow = false; out.push(fz); }
    ms[id] = Math.round(performance.now() - t0); return out;
  }
  window.LOCKS = { STYLES, grow, ms };
})();
