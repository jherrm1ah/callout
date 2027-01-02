// What a driver wears on foot over the team suit: a plate carrier with pouches, a radio and a pack, a belt with a holster, knee pads,
// combat boots and a headset. The soft parts are cut out of the body's own surface and lifted off it, so they fit everyone and bend
// with them; the hard ones sit on that surface. Everything but the boots and the headset is one mesh on the same bones.
// Exposes window.KIT {wear(rig, look)}.
(() => {
  if (typeof THREE === 'undefined' || !window.DRIVERS || !window.RIG) return;
  const X = THREE, V3 = X.Vector3, D = DRIVERS, sm = D.sm, PI = Math.PI, u = D.u, v = (x, y, z) => new V3(x, y, z);
  // Kinds of stuff, in the attribute `mt`: 0 heavy nylon, 1 nylon with rows of webbing, 2 moulded plastic, 3 rubber, 4 the driver's own colour, 5 leather.
  const STUFF = `
float k=v_mt;vec3 b=v_bp;vec3 c=k<1.5?uK:k<2.5?vec3(.022,.023,.026):k<3.5?vec3(.012):k<4.5?uC:vec3(.020,.018,.017);float px=length(fwidth(b)),near=1.-smoothstep(.004,.010,px),wv=sin(b.x*330.)*sin(b.y*330.+b.z*200.)*near,n=fbm(b*3.);rg=.86;
if(k<1.5||k>3.5&&k<4.5){bh=wv*.00006+fbm(b*7.)*.0012;c*=.80+.4*n;}
if(k>.5&&k<1.5){float v=fract(b.y*2.05)-.5,e=.03+px*2.,w=smoothstep(.27+e,.27-e,abs(v)),u=fract(b.x*2.6+b.z*.9)-.5,tk=smoothstep(.055+px*2.,.02,abs(u))*w,puff=cos(u*6.2832)*-.5+.5;puff=(1.-puff)*w;float rib=sin(b.y*150.)*near*w;c*=mix(.80,1.16,w)*(1.+.05*rib)*(1.-.22*tk)*(1.-.45*smoothstep(-.44,-.28,v)*(1.-w)*step(v,0.)*(1.-tk));bh+=w*(.0007+.0008*puff)-tk*.0004+rib*.00005;}
if(k>1.5&&k<2.5){rg=.52+.2*n;bh=vn(b*160.)*.00006;c*=.8+.5*n;}
if(k>2.5&&k<3.5){rg=.92;bh=vn(b*60.)*.0004;}
if(k>4.5){rg=.50+.22*n;bh=fbm(b*22.)*.0009;c*=.75+.6*n;}
c+=vec3(.050,.045,.038)*smoothstep(.52,.72,fbm(b*5.+2.))*.35;c*=v_sh;diffuseColor.rgb=c;`;

  /** The body one step coarser: a quarter of its faces, whose corners are the first of the four finer ones. Smoothed, so that folds in the suit do not show through. */
  function skin(r) {
    const G = r.body.geometry, I = G.index.array, P = G.attributes.position.array, bp = G.attributes.bp.array, bn = G.attributes.bn.array, si = G.attributes.skinIndex.array, sw = G.attributes.skinWeight.array, map = new Map(), at = [], Q = [];
    const id = (i) => { let k = map.get(i); if (k === undefined) { k = at.length; map.set(i, k); at.push(i); } return k; }; for (let f = 0; f < I.length / 24; f++) Q.push([0, 1, 2, 3].map((k) => id(I[(f * 4 + k) * 6])));
    const n = at.length, near = Array.from({ length: n }, () => []); for (const q of Q) for (let k = 0; k < 4; k++) near[q[k]].push(q[(k + 1) % 4], q[(k + 3) % 4]);
    let p = at.map((i) => v(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); for (let t = 0; t < 3; t++) p = p.map((a, i) => { const m = v(0, 0, 0); for (const j of near[i]) m.add(p[j]); return m.divideScalar(near[i].length || 1).lerp(a, .45); });
    const N = p.map(() => v(0, 0, 0)), e = v(0, 0, 0), g = v(0, 0, 0); for (const q of Q) { e.subVectors(p[q[2]], p[q[0]]); g.subVectors(p[q[3]], p[q[1]]); e.cross(g); for (const k of q) N[k].add(e); } N.forEach((q) => q.normalize());
    const nn = G.attributes.normal.array, V = at.map((i, k) => ({ p: p[k], n: N[k], rp: v(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), rn: v(nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2]), b: v(bp[i * 3], bp[i * 3 + 1], bp[i * 3 + 2]), m: v(bn[i * 3], bn[i * 3 + 1], bn[i * 3 + 2]), w: [0, 1, 2, 3].map((j) => [si[i * 4 + j], sw[i * 4 + j]]).filter((q) => q[1] > 0) })), T = []; for (const q of Q) T.push([V[q[0]], V[q[1]], V[q[2]]], [V[q[0]], V[q[2]], V[q[3]]]);
    return { V, T };
  }
  const mix = (a, b, t) => { const w = new Map(); for (const [i, k] of a.w) w.set(i, k * (1 - t)); for (const [i, k] of b.w) w.set(i, (w.get(i) || 0) + k * t); return { p: a.p.clone().lerp(b.p, t), n: a.n.clone().lerp(b.n, t).normalize(), rp: a.rp.clone().lerp(b.rp, t), rn: a.rn.clone().lerp(b.rn, t).normalize(), b: a.b.clone().lerp(b.b, t), m: a.m, w: [...w].sort((x, y) => y[1] - x[1]).slice(0, 4) }; };

  function sewing() {
    const pos = [], nor = [], bp = [], mt = [], sh = [], si = [], sw = [], idx = [];
    const put = (p, n, b, w, m, s) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); bp.push(b.x, b.y, b.z); mt.push(m); sh.push(s); let t = 0; for (const q of w) t += q[1]; for (let i = 0; i < 4; i++) { si.push(w[i] ? w[i][0] : 0); sw.push(w[i] ? w[i][1] / t : 0); } return mt.length - 1; };
    /** The part of the body where f > 0, lifted off it by `lift` metres, with an edge all round. f sees a corner {b, m}: place and direction on the shared body. */
    function cloth(S, f, lift, m, edge = m, P = 'p', N = 'n') {
      const seen = new Map(), cut = new Map(), top = (q) => { let i = seen.get(q); if (i === undefined) { const a = q.d < 0 ? 0 : q.d, l = lift * (.80 + .20 * sm(0, .16, a)); i = put(q[P].clone().addScaledVector(q[N], l), q[N], q.b, q.w, m, .62 + .38 * sm(0, .14, a)); seen.set(q, i); } return i; };
      for (const q of S.V) q.d = f(q); const mid = (a, b) => { const k = a.i < b.i ? a.i * 1e5 + b.i : b.i * 1e5 + a.i; let q = cut.get(k); if (!q) { const [c, d] = a.i < b.i ? [a, b] : [b, a]; q = mix(c, d, c.d / (c.d - d.d)); q.d = 0; cut.set(k, q); } return q; }; S.V.forEach((q, i) => { q.i = i; });
      for (const t of S.T) {
        const inn = t.filter((q) => q.d > 0).length; if (!inn) continue; if (inn === 3) { idx.push(...t.map(top)); continue; } const L = [], E = []; for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3]; if (a.d > 0) L.push(a); if (a.d > 0 !== b.d > 0) { const q = mid(a, b); L.push(q); E.push([q, a.d > 0]); } }
        for (let k = 1; k + 1 < L.length; k++) idx.push(top(L[0]), top(L[k]), top(L[k + 1])); if (E.length !== 2) continue;
        const [a, b] = E[0][1] ? [E[0][0], E[1][0]] : [E[1][0], E[0][0]], o = b[P].clone().sub(a[P]).cross(a[N]).normalize(), h = (q, l) => q[P].clone().addScaledVector(q[N], l), i = [put(h(a, lift * .8), o, a.b, a.w, edge, .7), put(h(b, lift * .8), o, b.b, b.w, edge, .7), put(h(a, -.012), o, a.b, a.w, edge, .3), put(h(b, -.012), o, b.b, b.w, edge, .3)]; idx.push(i[0], i[2], i[1], i[1], i[2], i[3]);
      }
    }
    /** A box with round edges of w x h x d metres, standing on the frame M (z out), all of it on the bones `w`. */
    function box(M, size, w, m, o = {}) {
      const [W, H, Z] = size, R = Math.min(o.r || .008, W / 2, H / 2, Z / 2), n = 4, a = v(0, 0, 0), c = v(0, 0, 0), q = v(0, 0, 0), N3 = new X.Matrix3().setFromMatrix4(M), z0 = o.z || 0, off = o.b || v(0, 0, 0), taper = o.taper || 0;
      for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const base = mt.length, at = [-1, -1 + 2e-3, 1 - 2e-3, 1], g = [0, 1, 2, 3, 4, 5].map((i) => i < 3 ? [-1, i / 2] : [1, (i - 3) / 2]); for (const [si1, ti] of g) for (const [sj, tj] of g) {
          const E = [W / 2, H / 2, Z / 2], i = (ax + 1) % 3, j = (ax + 2) % 3, A = [0, 0, 0], C = [0, 0, 0]; const ang = (sg, t) => sg < 0 ? 1 - t : t; A[ax] = s; A[i] = si1 * ang(si1, ti); A[j] = sj * ang(sj, tj);
          C[ax] = s * (E[ax] - R); C[i] = si1 * (E[i] - R); C[j] = sj * (E[j] - R); a.set(...A).normalize(); c.set(...C); q.copy(c).addScaledVector(a, R); if (taper) { const t = 1 - taper * (.5 - q.y / H); q.x *= t; q.z = (q.z + Z / 2) * t - Z / 2; } q.z += Z / 2 + z0; const b = v(q.x * 10, q.y * 10, q.z * 10).add(off), low = .62 + .38 * sm(z0, z0 + Z * .7, q.z); put(q.clone().applyMatrix4(M), a.clone().applyMatrix3(N3).normalize(), b, w, m, low * (o.sh || 1)); }
        for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const k = base + i * 6 + j; if (s > 0) idx.push(k, k + 6, k + 1, k + 1, k + 6, k + 7); else idx.push(k, k + 1, k + 6, k + 1, k + 7, k + 6); } }
    }
    function done(r, mat, known) { const G = known || new X.BufferGeometry(); if (!known) { for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['bp', bp, 3], ['mt', mt, 1], ['sh', sh, 1], ['skinWeight', sw, 4]]) G.setAttribute(k, new X.Float32BufferAttribute(a, s)); G.setAttribute('skinIndex', new X.Uint16BufferAttribute(si, 4)); G.setIndex(idx); } mat.skinning = true; const m = new X.SkinnedMesh(G, mat); m.name = 'kit'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.bind(r.body.skeleton, r.body.bindMatrix); m.onBeforeRender = r.body.onBeforeRender; return m; }
    return { cloth, box, done, get size() { return mt.length; } };
  }

  /** Where something sits: on the body nearest to (x, y) of the shared one, on the side that faces `dir`. up stays up. */
  function spot(S, x, y, dir) {
    let q = null, best = 1e9; for (const p of S.V) { const f = p.m.dot(dir); if (f < .35) continue; const d = (p.b.x - x) ** 2 + (p.b.y - y) ** 2 + (1 - f) * .25; if (d < best) { best = d; q = p; } } return q;
  }
  const frame = (q, dir, out, dx = 0, dy = 0) => { const z = q.n.clone().multiplyScalar(.35).addScaledVector(dir, .65); z.y *= .4; z.normalize(); const a = v(0, 1, 0).cross(z).normalize(), y = z.clone().cross(a); return new X.Matrix4().makeBasis(a, y, z).setPosition(q.p.clone().addScaledVector(z, out).addScaledVector(a, dx).addScaledVector(y, dy)); };

  /** A combat boot round the ankle joint: k its size, s 1 left, -1 right. */
  function boot(k, s) {
    // height, toe, heel, half the width, how dark; the first rows are the sole
    const K = [[0, .186, -.074, .042, 3], [.004, .200, -.084, .049, 3], [.026, .203, -.086, .0505, 3], [.032, .198, -.082, .049, 3], [.032, .192, -.078, .0465, 5], [.052, .180, -.077, .0465, 5], [.068, .150, -.075, .0455, 5], [.084, .116, -.073, .0445, 5], [.094, .100, -.072, .0442, 5], [.104, .088, -.071, .0440, 5], [.116, .080, -.070, .0442, 5], [.130, .074, -.070, .0445, 5], [.147, .071, -.071, .0460, 5], [.165, .069, -.073, .0475, 5], [.182, .069, -.076, .0495, 5], [.200, .070, -.079, .0515, 5], [.212, .071, -.081, .0535, 5], [.212, .073, -.083, .0555, 0], [.224, .075, -.085, .0565, 0], [.236, .071, -.081, .0540, 0], [.238, .062, -.072, .0460, 0], [.226, .050, -.058, .0340, 0]], n = 40, pos = [], bp = [], mt = [], sh = [], idx = [];
    K.forEach(([y, f, b, w, m]) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, c = Math.cos(a), q = Math.sin(a), z = c > 0 ? Math.pow(c, .74) * f : Math.pow(-c, .9) * b, t = Math.min(1, Math.max(0, (z - b) / (f - b))), low = sm(.10, .03, y), tread = y < .001 ? 1 : 1, wd = w * (1 + low * (.10 * Math.sin(t * PI * 1.25 - .5) - .10 * sm(.8, 1, t))) * tread, x = Math.sign(q) * Math.pow(Math.abs(q), .82) * wd + s * low * .012 * Math.sin(t * PI); pos.push(x * k, y * k, z * k); bp.push(x * 10, y * 10, z * 10); mt.push(m); sh.push(y < .032 ? .8 : .7 + .3 * sm(.03, .07, y)); } });
    for (let j = 0; j < K.length - 1; j++) if (K[j][0] !== K[j + 1][0]) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
    // Laces: short dark bars up the front.
    const bar = (y, z, w, h) => { const o = mt.length, N = 8; for (let i = 0; i <= 6; i++) for (let j = 0; j < N; j++) { const t = i / 3 - 1, a = j / N * 2 * PI; pos.push(t * w * k, (y + Math.cos(a) * h) * k, (z - t * t * .010 + Math.sin(a) * h) * k); bp.push(t, y * 10, z * 10); mt.push(3); sh.push(2.6); } for (let i = 0; i < 6; i++) for (let j = 0; j < N; j++) { const a = o + i * N + j, b = o + i * N + (j + 1) % N; idx.push(a, b, a + N, b, b + N, a + N); } };
    { const o = mt.length; pos.push(0, .001, .05 * k); bp.push(0, 0, .5); mt.push(3); sh.push(.8); for (let i = 0; i < n; i++) idx.push(o, (i + 1) % n, i); }                       // the sole is closed
    for (const [y, z] of [[.073, .140], [.088, .110], [.105, .088], [.123, .078], [.142, .073], [.161, .070], [.180, .070]]) bar(y, z, .024, .0032);
    const G = new X.BufferGeometry(); G.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); G.setAttribute('bp', new X.Float32BufferAttribute(bp, 3)); G.setAttribute('mt', new X.Float32BufferAttribute(mt, 1)); G.setAttribute('sh', new X.Float32BufferAttribute(sh, 1)); G.setIndex(idx); G.computeVertexNormals(); return G;
  }

  /**
   * The boot on the leg: its shaft goes with the shin, its foot with the ankle, its toes bend. Three bones of its own hold it (the shin, the foot, and the toes: B.toL, B.toR,
   * which RIG.solve turns), and the leather between them gives as the cloth does, so that it never comes off the leg.
   */
  function laced(r, s, G, k, old, mat) {
    const B = r.B, R = r.rest, sh = B['sh' + s], fo = B['fo' + s], to = B['to' + s] = new X.Bone(), P = G.attributes.position, n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), at = new X.Matrix4().compose(old.position, old.quaternion, v(1, 1, 1)), p = v(0, 0, 0);
    at.premultiply(new X.Matrix4().makeTranslation(R['fo' + s].x, R['fo' + s].y, R['fo' + s].z)); const ball = v(0, .012 * k, .105 * k).applyMatrix4(at); to.position.copy(ball).sub(R['fo' + s]); fo.add(to); r.toe = r.toe || {}; r.toe[s] = { y: ball.y - R['fo' + s].y, z: ball.z - R['fo' + s].z };
    // Leans with the shin at rest: the shaft is set round the line from the ankle to the knee.
    const up = v(0, 1, 0), leg = R['sh' + s].clone().sub(R['fo' + s]).normalize(), q = new X.Quaternion().setFromUnitVectors(up.transformDirection(at), leg), id = new X.Quaternion(), qa = new X.Quaternion(), ank = R['fo' + s];
    for (let i = 0; i < n; i++) { const y = P.getY(i) / k, z = P.getZ(i) / k, up1 = sm(.076, .150, y), t = sm(.090, .124, z) * (1 - sm(.07, .10, y)); p.fromBufferAttribute(P, i).applyMatrix4(at).sub(ank).applyQuaternion(qa.copy(id).slerp(q, up1)).add(ank); P.setXYZ(i, p.x, p.y, p.z); const w = [[0, up1], [1, (1 - up1) * (1 - t)], [2, (1 - up1) * t]].sort((a, b) => b[1] - a[1]); w.forEach(([b, f], j) => { si[i * 4 + j] = b; sw[i * 4 + j] = f; }); }
    G.setAttribute('skinIndex', new X.BufferAttribute(si, 4)); G.setAttribute('skinWeight', new X.BufferAttribute(sw, 4)); G.computeVertexNormals(); mat.skinning = true; const m = new X.SkinnedMesh(G, mat), inv = [R['sh' + s], ank, ball].map((q) => new X.Matrix4().makeTranslation(-q.x, -q.y, -q.z));
    m.frustumCulled = false; r.g.add(m); m.bind(new X.Skeleton([sh, fo, to], inv), r.body.bindMatrix); m.onBeforeRender = r.body.onBeforeRender; return m;
  }

  const shape = (h, w, r) => (x, y) => { const a = Math.abs(x) - w + r, b = Math.abs(y) - h + r; return r - Math.hypot(Math.max(a, 0), Math.max(b, 0)) - Math.min(Math.max(a, b), 0); }, any = Math.max, both = Math.min;
  /** What was sewn before: the same driver gets the same again at once. */
  const cut = new Map();
  /** rig: from RIG.make, before anything else is hung on it. o.vest: with the plate carrier and the pack. o.only: nothing but those two and the boots, over the driving suit in the lobby. */
  function wear(r, o = {}) {
    const d = r.F.d, key = r.F.id + (o.vest ? '+' : '') + (o.only ? '!' : ''), known = cut.get(key), S = known ? null : skin(r), K = sewing(), mats = (kind) => D.shade({ key: kind, cloth: r.fold, m: { side: X.DoubleSide, envMapIntensity: .35 } }, { bp: 'vec3', mt: 'float', sh: 'float' }, { uK: u('vec3', D.lin(o.cloth || 0x25282b)), uC: u('vec3', D.lin(d.suit.c)) }, STUFF);
    const F = v(0, 0, 1), B = v(0, 0, -1), size = r.J.hipL.y / .95, arm = (q) => Math.abs(q.b.x) > 1.72 && q.b.y > 2;
    const front = shape(1.42, 1.16, .34), back = shape(1.50, 1.22, .34), hang = (q) => q.w;
    if (!known) { if (o.vest) {
      const strap = (q) => both(.30 - Math.abs(Math.abs(q.b.x) - .92), q.b.y - 4.0), cape = (q) => arm(q) ? -1 : any(q.m.z > 0 ? front(q.b.x, q.b.y - 3.15) : back(q.b.x, q.b.y - 3.25), strap(q), .52 - Math.abs(q.b.y - 2.45));
      K.cloth(S, cape, .024, 1, 0);
      const at = (x, y, dir, dx) => { const q = spot(S, x, y, dir); return [frame(q, dir, .021, dx || 0), q.w]; };
      const deep = o.only ? .020 : .034;                                         // folded arms lie over flat pouches
      for (const x of [-.082, 0, .082]) { const [M, w] = at(0, 2.35, F, x * size); K.box(M, [.072, .135, deep], w, 0, { r: .009 }); K.box(M.clone().multiply(new X.Matrix4().makeTranslation(0, .046, 0)), [.077, .052, deep + .007], w, 0, { r: .008, sh: 1.25 }); K.box(M.clone().multiply(new X.Matrix4().makeTranslation(0, .012, deep + .001)), [.022, .030, .007], w, 2, { r: .003 }); }
      { const [M, w] = at(-.42, 3.75, F); K.box(M, [.098, .066, .020], w, 0, { r: .007 }); K.box(M.clone().multiply(new X.Matrix4().makeTranslation(0, .012, .0195)), [.078, .020, .003], w, 4, { r: .0014 }); }
      { const [M, w] = at(.78, 3.72, F), t = (x, y, z) => M.clone().multiply(new X.Matrix4().makeTranslation(x, y, z)); K.box(M, [.056, .098, .032], w, 0, { r: .008 }); K.box(t(0, .040, .003), [.048, .060, .026], w, 2, { r: .006 }); K.box(t(.014, .125, .010), [.009, .130, .009], w, 3, { r: .004 }); K.box(t(-.012, .076, .010), [.012, .018, .012], w, 2, { r: .004 }); }
      { const [M, w] = at(0, 3.45, B), t = (x, y, z) => M.clone().multiply(new X.Matrix4().makeTranslation(x, y, z)); K.box(M, [.235, .315, .090], w, 1, { r: .030, z: -.004 }); K.box(t(0, -.050, .080), [.185, .165, .036], w, 0, { r: .016 }); K.box(t(0, .020, .100), [.176, .010, .020], w, 2, { r: .004 }); for (const x of [-.072, .072]) { K.box(t(x, .02, .083), [.020, .300, .008], w, 0, { r: .003, sh: 1.3 }); K.box(t(x, .070, .088), [.028, .022, .010], w, 2, { r: .004 }); } K.box(t(0, .095, .084), [.110, .034, .006], w, 4, { r: .002 }); }
    }
    if (!o.only) { K.cloth(S, (q) => arm(q) ? -1 : .24 - Math.abs(q.b.y - 1.02), .016, 0, 2);
    { const q = spot(S, 0, 1.02, F), M = frame(q, F, .015); K.box(M, [.052, .040, .010], q.w, 2, { r: .005 }); }
    for (const [x, y, w] of [[.95, 1.0, [.075, .090, .042]], [-.62, 1.0, [.060, .080, .034]]]) { const dir = v(x, 0, x > 0 ? -.75 : -1).normalize(), q = spot(S, x, y, dir), M = frame(q, dir, .012, 0, -.012); K.box(M, w, q.w, 0, { r: .010 }); K.box(M.clone().multiply(new X.Matrix4().makeTranslation(0, w[1] * .30, .001)), [w[0] + .005, w[1] * .42, w[2] + .005], q.w, 0, { r: .008, sh: 1.25 }); }
    // A pistol on the right thigh, hung from the belt.
    const right = (q) => q.b.x < 0 && !arm(q); for (const y of [-1.25, -1.95]) K.cloth(S, (q) => right(q) && Math.abs(q.b.y - y) < .8 ? .11 - Math.abs(q.b.y - y) : -1, .009, 0, 0, 'rp', 'rn');
    { const dir = v(-1, 0, .15).normalize(), q = spot(S, -1.35, -1.45, dir), M = frame(q, dir, .008), t = (x, y, z) => M.clone().multiply(new X.Matrix4().makeTranslation(x, y, z)), w = q.w; K.box(t(0, .010, 0), [.085, .190, .012], w, 0, { r: .005 }); K.box(t(0, -.010, .010), [.056, .165, .036], w, 2, { r: .010, taper: .22 }); const g = t(-.016, .090, .016).multiply(new X.Matrix4().makeRotationZ(.32)); K.box(g, [.034, .085, .024], w, 3, { r: .008, sh: 1.6 }); K.box(t(.012, .076, .014), [.036, .030, .026], w, 2, { r: .005, sh: 1.3 }); K.box(t(0, .130, 0), [.040, .110, .008], w, 0, { r: .003 }); }
    // Knees: a strap round, a pad, and a hard cap on it.
    const leg = (q) => q.b.y < 0 && !arm(q); for (const y of [-3.72, -4.62]) K.cloth(S, (q) => leg(q) && Math.abs(q.b.y - y) < .8 ? .10 - Math.abs(q.b.y - y) : -1, .009, 0, 0, 'rp', 'rn');
    const cap = (h, w) => { const f = shape(h, w, .28); return (q) => leg(q) && q.m.z > -.2 && Math.abs(q.b.y + 4.17) < 1.2 ? f(Math.atan2(q.m.x, q.m.z) * .62, q.b.y + 4.17) : -1; }; K.cloth(S, cap(.72, .56), .016, 0, 0, 'rp', 'rn'); K.cloth(S, cap(.52, .40), .033, 2); } }
    const m = K.done(r, mats('kit'), known); cut.set(key, m.geometry); r.g.add(m); 
    // Boots in place of the driving shoes, and the headset.
    const hard = mats('kit'), feet = r.F.parts.slice(1, 3); for (const [i, s] of [[0, 'L'], [1, 'R']]) { const old = feet[i], k = (r.F.y - .2) / 1.62; if (!old || !old.parent) continue; const b = laced(r, s, boot(k, s === 'L' ? 1 : -1), k, old, hard); b.castShadow = b.receiveShadow = true; b.name = 'boot'; old.parent.remove(old); old.geometry.dispose(); }
    return m;
  }
  window.KIT = { wear };
})();
