// The aliens of Last Protocol, drawn: bodies out of aliens.bin (tools/aliens.js) on bones that are moved here, step by step, from what the rules
// (shared/swarm.js) say: where each one is, where it goes and what it is doing. Also what they throw, what sprays when they are hit, and the nests.
// window.BEASTS: load(), start(root, sim, {ground(x, z, y), sys, sound(kind, vol, rate), best}), tick(dt, cam, view), told(e, view), die(c, by), hit(c, n), end().
(() => {
  if (!window.THREE || !window.SWARM) return;
  const X = THREE, PI = Math.PI, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const HUE = { stalker: 0x4fd0ff, crusher: 0xff7a30, spitter: 0xa8ff30, wraith: 0x9a62ff, overlord: 0xff3018, egg: 0xa8ff30 };
  // How each one walks. st: how far a foot reaches before and behind its place, slow / fast: the part of a step a foot is down, lift: how high it comes up,
  // ph: when each foot goes, as a part of the step (slow, fast), bob: how much the body goes up and down, r: how thick it is lying down.
  const GAIT = {
    stalker: { st: .72, slow: .66, fast: .42, lift: .34, ph: [[.0, .0], [.5, .12], [.5, .52], [.0, .64]], bob: .09, r: .42 },
    crusher: { st: .8, slow: .68, fast: .48, lift: .36, ph: [[.0, .0], [.5, .16], [.5, .5], [.0, .66]], bob: .11, r: 1 },
    spitter: { st: .78, slow: .68, fast: .5, lift: .5, ph: [[.0, .0], [.5, .5], [.5, .5], [.0, .0]], bob: .07, r: .7 },
    overlord: { st: .95, slow: .62, fast: .5, lift: .42, ph: [[.0, .0], [.5, .5]], bob: .1, r: .5 }, wraith: { st: 0, bob: 0, r: .45 },
  };
  let kinds = null, asked = null, G = null;
  const V = () => new X.Vector3(), Q = () => new X.Quaternion();

  // ------------------------------------------------------------------ the hide
  let skin = null;
  /** One picture that repeats, four things in it: cells like scales, long streaks, soft patches, fine grain. */
  function relief() {
    if (skin) return skin; const N = 256, D = new Uint8Array(N * N * 4); let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
    const grid = (n) => Float32Array.from({ length: n * n }, R), at = (g, n, x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => g[((b % n) + n) % n * n + ((a % n) + n) % n]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
    const g8 = grid(8), g16 = grid(16), g64 = grid(64), C = 15, P = Array.from({ length: C * C }, () => [R(), R()]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, cx = u * C, cy = v * C, i0 = Math.floor(cx), j0 = Math.floor(cy); let a = 9, b = 9; for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { const p = P[((j + C) % C) * C + (i + C) % C], dx = i + p[0] - cx, dy = j + p[1] - cy, d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
      const k = (y * N + x) * 4; D[k] = 255 * ease((b - a) * 2.6); D[k + 1] = 255 * (at(g64, 64, u * 64, v * 8) * .6 + at(g16, 16, u * 16, v * 16) * .4); D[k + 2] = 255 * (at(g8, 8, u * 8, v * 8) * .6 + at(g16, 16, u * 16, v * 16) * .4); D[k + 3] = 255 * at(g64, 64, u * 64, v * 64);
    }
    skin = new X.DataTexture(D, N, N, X.RGBAFormat); skin.wrapS = skin.wrapT = X.RepeatWrapping; skin.generateMipmaps = true; skin.minFilter = X.LinearMipmapLinearFilter; skin.magFilter = X.LinearFilter; skin.anisotropy = 2; skin.needsUpdate = true; return skin;
  }
  /** Hide, shell and bone with the relief of that picture, wet where it is smooth, and light from inside. glow: 1 alive, 0 dead. */
  function hide(k, glow, boned) {
    const m = new X.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: 0, envMapIntensity: .75 }); m.skinning = boned; m.extensions = { derivatives: true }; const rim = new X.Color(HUE[k]).convertSRGBToLinear();
    m.onBeforeCompile = (s) => {
      s.uniforms.tSkin = { value: relief() }; s.uniforms.uGlow = { value: glow }; s.uniforms.uRim = { value: rim }; s.vertexShader = 'attribute vec4 ext;varying vec4 vE;varying vec3 vO,vN0;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=ext;vE.z*=3.;vO=position;vN0=normal;');
      s.fragmentShader = 'varying vec4 vE;varying vec3 vO,vN0;uniform sampler2D tSkin;uniform float uGlow;uniform vec3 uRim;vec4 tA,tB;float gH;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 {vec3 w=pow(abs(normalize(vN0)),vec3(4.));w/=w.x+w.y+w.z;tA=texture2D(tSkin,vO.zy*1.35)*w.x+texture2D(tSkin,vO.xz*1.35)*w.y+texture2D(tSkin,vO.xy*1.35)*w.z;tB=w.y>.5?texture2D(tSkin,vO.xz*.37):w.x>.5?texture2D(tSkin,vO.zy*.37):texture2D(tSkin,vO.xy*.37);
 float k=vE.z,hi=1.-smoothstep(0.,1.,k),sh=1.-smoothstep(0.,1.,abs(k-1.)),bo=1.-smoothstep(0.,1.,abs(k-2.));vec3 b=diffuseColor.rgb;b*=.55+1.05*tB.b;b=mix(b,b*mix(.38,1.25,tA.r)*mix(.7,1.1,tB.r),hi);b=mix(b,b*(.55+.9*tA.g)+vec3(.016,.015,.014)*smoothstep(.6,.85,tA.a),sh);b=mix(b,b*(.4+.95*tA.g),bo);b*=mix(.32,1.,vE.w);diffuseColor.rgb=b*1.25;gH=hi*(tA.r*.011+tB.r*.012)+sh*(tA.g*.007+tA.a*.004)+bo*tA.g*.006;}`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vE.x+(tB.b-.5)*.3-tA.r*.08,.16,1.);')
        .replace('#include <normal_fragment_maps>', '{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 qa=cross(sy,normal),qb=cross(normal,sx);float de=dot(sx,qa);vec3 gr=sign(de)*(dFdx(gH)*qa+dFdy(gH)*qb);normal=normalize(abs(de)*normal-gr);}')
        .replace('#include <aomap_fragment>', '{float ao=vE.w;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(.35,1.,ao);reflectedLight.directSpecular*=mix(.15,1.,ao);}')
        .replace('#include <emissivemap_fragment>', '{float g=vE.y,fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);vec3 e=vColor;totalEmissiveRadiance+=uGlow*(g>.6?e*smoothstep(.45,1.,g)*(1.5+2.4*(1.-fr)):e*g*(.7*smoothstep(.3,.9,tB.b)+.06+.5*fr)+uRim*fr*fr*.05*vE.w);}');
    };
    return m;
  }
  /** The file: a list of five in front (bones, where everything stands), then the numbers. */
  function read(buf) {
    const n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = 4 + n, out = {};
    for (const k of H) {
      const pos = k.bones.map((b) => new X.Vector3(...b[2])), inv = pos.map((p) => new X.Matrix4().makeTranslation(-p.x, -p.y, -p.z)), box = new X.Sphere(new X.Vector3(0, k.size[1] * .45, 0), Math.max(...k.size) * .95);
      const lod = k.lod.map((L) => { const g = new X.BufferGeometry(), A = (T, at, size, norm) => new X.BufferAttribute(new T(buf, o + at, L.v * size), size, norm), P = new Int16Array(buf, o + L.p, L.v * 3), F = new Float32Array(L.v * 3), C = new Uint8Array(buf, o + L.c, L.v * 4), K = new Float32Array(L.v * 3); for (let i = 0; i < F.length; i++) F[i] = P[i] / 4000; for (let i = 0; i < L.v; i++) for (let j = 0; j < 3; j++) { const q = C[i * 4 + j] / 255; K[i * 3 + j] = q * q; } const N4 = new Int8Array(buf, o + L.n, L.v * 4), N = new Int8Array(L.v * 3); for (let i = 0; i < L.v; i++) for (let j = 0; j < 3; j++) N[i * 3 + j] = N4[i * 4 + j];
        g.setAttribute('position', new X.BufferAttribute(F, 3)); g.setAttribute('normal', new X.BufferAttribute(N, 3, true)); g.setAttribute('color', new X.BufferAttribute(K, 3)); g.setAttribute('ext', A(Uint8Array, L.e, 4, true)); g.setAttribute('skinIndex', A(Uint8Array, L.bi, 4, false)); g.setAttribute('skinWeight', A(Uint8Array, L.bw, 4, true)); g.setIndex(new X.BufferAttribute(new Uint16Array(buf, o + L.ix, L.i), 1)); g.boundingSphere = box; g.boundingBox = new X.Box3(new X.Vector3(-4, 0, -4), new X.Vector3(4, 6, 4)); return g; });
      const B = k.bones.map(([name, up, a, b]) => ({ name, up, a: new X.Vector3(...a), b: new X.Vector3(...b), d: new X.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l: 0 })), at = {}; B.forEach((b, i) => { b.l = b.d.length(); b.d.normalize(); b.off = b.up < 0 ? b.a.clone() : b.a.clone().sub(B[b.up].a); at[b.name] = i; });
      const legs = k.legs.map((i) => { const u = B[i], l = B[i + 1], foot = l.b, mid = u.a.clone().lerp(foot, clamp(l.a.clone().sub(u.a).dot(foot.clone().sub(u.a)) / foot.distanceToSquared(u.a), 0, 1)); return { i, hip: u.a, foot, l1: u.a.distanceTo(l.a), l2: l.a.distanceTo(foot), d1: l.a.clone().sub(u.a).normalize(), d2: foot.clone().sub(l.a).normalize(), pole: l.a.clone().sub(mid).normalize(), x: foot.x, z: foot.z }; });
      out[k.k] = { k: k.k, B, at, legs, inv, lod, size: k.size, live: hide(k.k, 1, true), dead: hide(k.k, .07, true) };
    }
    return out;
  }
  const load = () => asked || (asked = ASSETS.get('aliens').then((b) => { kinds = read(b); return kinds; }).catch((e) => { asked = null; console.warn('aliens', e); }));

  // ------------------------------------------------------------------ the nests
  /** One egg as tall as a person, small ones leaning on it, roots on the ground. open: after it has burst. */
  function nest(open) {
    const P = [], N = [], C = [], E = [], I = [], sn = (x, y, z) => Math.sin(x * 5.1 + y * 2.3) * Math.sin(y * 4.7 + z * 3.1) * .5 + Math.sin(x * 11 + z * 9.3) * Math.sin(y * 10.3) * .25;
    const egg = (x, z, h, r, tx, tz, burst) => { const s0 = P.length / 3, nu = 26, nv = 18, top = burst ? .56 : 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * PI * 2, e = j / nv * top * (burst ? 1 + .16 * Math.sin(a * 5 + x * 9) * Math.sin(a * 2.3 + 1) * (j / nv) : 1), p = e * PI, w = Math.sin(p) * (1 + .18 * Math.cos(p)), vein = Math.pow(Math.abs(Math.sin(a * 3.5 + Math.sin(e * 7 + a) * .9)), 7), q = r * w * (1 + .07 * sn(Math.cos(a) * 2, e * 4, Math.sin(a) * 2) + .07 * vein + (burst ? .22 * Math.pow(j / nv, 4) : 0)), y = h * (1 - Math.cos(p)) / 2; P.push(x + Math.cos(a) * q + tx * y, y - .12, z + Math.sin(a) * q + tz * y); const in1 = Math.pow(Math.sin(Math.min(1, e * 1.15) * PI), 2), g = vein > .45 ? 0 : in1 * .5; C.push(vein > .45 ? .035 : .1 + .25 * in1, vein > .45 ? .04 : .16 + .5 * in1, vein > .45 ? .025 : .03 + .07 * in1); E.push(.26 + vein * .4, burst ? g * .9 : g + (vein > .45 ? 0 : .12), vein > .45 ? .34 : 0, .35 + .65 * Math.min(1, e * 3)); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = s0 + j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, b, b + 1, a + 1); if (burst) I.push(a, a + 1, b, b, a + 1, b + 1); } };
    const root1 = (a, l, w) => { const s0 = P.length / 3, n = 11, m = 6; for (let i = 0; i <= n; i++) { const u = i / n, b = a + Math.sin(u * 4 + a * 3) * .35, r = .45 + u * l, t = w * (1 - u) * (1 + .3 * Math.sin(u * 17 + a)); for (let j = 0; j <= m; j++) { const q = j / m * PI, o = Math.cos(q) * t; P.push(Math.cos(b) * r - Math.sin(b) * o, Math.sin(q) * t * 1.1 - .05 + (1 - u) * .1, Math.sin(b) * r + Math.cos(b) * o); C.push(.05, .055, .04); E.push(.5, 0, .33, .45 + .5 * Math.sin(q)); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = s0 + i * (m + 1) + j, q = p + m + 1; I.push(p, p + 1, q, q, p + 1, q + 1); } };
    egg(0, 0, 2.5, .95, .03, .02, open); egg(1.05, .35, 1.35, .52, .2, .08, open); egg(-.85, .7, 1.1, .46, -.18, .14, open); egg(-.3, -1.05, 1.5, .56, -.05, -.16, open); egg(.9, -.75, .8, .36, .2, -.2, false); for (let i = 0; i < 9; i++) root1(i / 9 * PI * 2 + (i % 3) * .17, 1.3 + (i * 7 % 5) * .28, .16 + (i % 3) * .04);
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(P, 3)); g.setAttribute('color', new X.Float32BufferAttribute(C, 3)); g.setAttribute('ext', new X.Float32BufferAttribute(E, 4)); g.setIndex(I); g.computeVertexNormals(); return g;
  }

  // ------------------------------------------------------------------ drops, sparks and what flies: one draw for all of it
  const MANY = 420, DOT = { v: 'attribute float size;attribute vec4 tone;varying vec4 vT;uniform float uH;void main(){vT=tone;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(size*uH/max(.5,-p.z),1.,150.);}', f: 'varying vec4 vT;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;if(d>1.)discard;float k=1.-d,w=vT.a;float a=w>1.?k*k*(2.-w+1.):smoothstep(0.,.35,k)*w;vec3 c=w>1.?vT.rgb*k*k+vec3(.7)*pow(k,6.):vT.rgb*(.55+.75*smoothstep(.2,1.,dot(normalize(vec3(q*2.,sqrt(max(0.,1.-d*d)))),vec3(-.4,-.6,.7))));gl_FragColor=vec4(w>1.?c*clamp(w-1.,0.,1.):c*a,w>1.?0.:a);}' };
  function dots(root) {
    const g = new X.BufferGeometry(), P = new Float32Array(MANY * 3), S = new Float32Array(MANY), T = new Float32Array(MANY * 4), L = []; for (const [n, a, s] of [['position', P, 3], ['size', S, 1], ['tone', T, 4]]) { const q = new X.BufferAttribute(a, s); q.setUsage(X.DynamicDrawUsage); g.setAttribute(n, q); } const m = new X.ShaderMaterial({ vertexShader: DOT.v, fragmentShader: DOT.f, uniforms: { uH: { value: 500 } }, transparent: true, depthWrite: false, blending: X.CustomBlending, blendSrc: X.OneFactor, blendDst: X.OneMinusSrcAlphaFactor, toneMapped: false }), p = new X.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; root.add(p);
    /** glow: light, no glow: a wet drop that falls. */
    const add = (x, y, z, vx, vy, vz, size, life, c, glow, drag = 0, fall = glow ? 0 : 13) => { if (L.length >= MANY) L.shift(); L.push({ x, y, z, vx, vy, vz, s: size, d: life, t: 0, c, glow, drag, fall }); };
    const tick = (dt, cam, floor) => { let n = 0; for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t += dt; if (q.t >= q.d) { L.splice(i, 1); continue; } const k = Math.exp(-q.drag * dt); q.vx *= k; q.vz *= k; q.vy = q.vy * k - q.fall * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.fall && q.y < (q.f == null ? q.f = floor(q.x, q.z, q.y + 1) + .03 : q.f)) { q.y = q.f; q.vx = q.vy = q.vz = q.fall = 0; } } for (const q of L) { const u = q.t / q.d; P[n * 3] = q.x; P[n * 3 + 1] = q.y; P[n * 3 + 2] = q.z; S[n] = q.s * (q.glow ? 1 - u * .5 : 1); T[n * 4] = q.c.r; T[n * 4 + 1] = q.c.g; T[n * 4 + 2] = q.c.b; T[n * 4 + 3] = q.glow ? 1.001 + (1 - u) * .99 : Math.min(1, (1 - u) * 3); n++; }
      p.visible = n > 0; g.setDrawRange(0, n); if (n) { for (const k of ['position', 'size', 'tone']) { const a = g.attributes[k]; a.updateRange.count = n * a.itemSize; a.needsUpdate = true; } const h = typeof R !== 'undefined' ? R.domElement.height : 800; m.uniforms.uH.value = h / (2 * Math.tan(cam.fov * PI / 360)); } };
    return { add, tick, n: () => L.length };
  }

  // ------------------------------------------------------------------ one body
  const E0 = new X.Euler(0, 0, 0, 'YXZ'), q0 = Q(), q1 = Q(), q2 = Q(), v0 = V(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), UP = new X.Vector3(0, 1, 0);
  function make(k) {
    const M = kinds[k], bones = M.B.map((b) => { const o = new X.Bone(); o.position.copy(b.off); return o; }), g = new X.Group(), mesh = new X.SkinnedMesh(M.lod[1], M.live); M.B.forEach((b, i) => (b.up < 0 ? g : bones[b.up]).add(bones[i])); mesh.bind(new X.Skeleton(bones, M.inv), new X.Matrix4()); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); g.rotation.order = 'YXZ';
    return { k, M, g, mesh, bones, q: M.B.map(Q), p: M.B.map(V), r: M.B.map(Q), c: null, near: 0 };
  }
  const wake = (b, c) => { Object.assign(b, { c, x: c.x, y: c.y, z: c.z, h: c.h, v: 0, dir: 0, ph: c.i * .37 % 1, t: c.i * 1.7, act: null, hit: 0, hx: 0, turn: 0, gx: 0, gz: 0, gt: 0, air: 0, dead: -1, step: 0 }); b.mesh.material = b.M.live; b.g.visible = true; b.g.scale.setScalar(1 + (c.i * 7 % 5 - 2) * .025); };
  const rot = (b, n, x, y, z) => { const i = b.M.at[n]; if (i != null) b.r[i].setFromEuler(E0.set(x, y, z)); };
  const swing = (t, a) => { const w = a.wind; return t < w ? { up: ease(t / (w * .62)), go: ease((t - w * .62) / (w * .38)) } : { up: 1 - ease((t - w) / .12), go: 1 - ease((t - w - .06) / .34) }; };
  /** How it holds itself this moment: turns of the single bones, and how far the whole body is off its place. */
  function pose(b, dt, out) {
    const k = b.k, t = b.t, v = b.v, top = SWARM.KIND[k].top, run = clamp(v / top, 0, 1), w = b.ph * PI * 2, A = b.act, s = A ? swing(A.t, A) : { up: 0, go: 0 }, near = A && A.k === 'bite', far = A && A.k === 'throw', up = s.up * (1 - s.go), go = s.go, br = Math.sin(t * 1.9), lean = b.turn, hx = b.hit * Math.sin(t * 31) * .5, air = b.air, look = clamp(b.look, -.9, .9); out.x = out.y = out.z = 0;
    for (const q of b.r) q.identity();
    if (k === 'stalker') {
      const c = Math.sin(w) * run, d = Math.cos(w) * run; out.y = d * .07 * run - run * .1 - up * .16 * (near ? 1 : 0); out.z = near ? go * .75 - up * .25 : 0;
      rot(b, 'hips', c * .15 + (near ? up * .12 : 0) + air * .18, lean * -.1, lean * -.22 + hx * .2); rot(b, 'chest', -c * .24 + br * .012 + (near ? up * .2 - go * .32 : 0) - air * .3, lean * .2, hx * .25); rot(b, 'neck', c * .12 + br * .03 + run * .12 - (near ? up * .5 - go * .35 : 0), look * .45 + lean * .2, 0); rot(b, 'head', -run * .1 + Math.sin(t * .9) * .05 * (1 - run) + (near ? -up * .5 + go * .55 : 0), look * .45 + Math.sin(t * .63) * .16 * (1 - run), near ? go * .35 * (b.side) : 0);
      rot(b, 'tail', -c * .2 - .1 * run + air * .35, -lean * .5 + Math.sin(t * 1.3 + w * .5) * .16, 0); rot(b, 'tip', .25 * run + Math.sin(t * 1.7) * .1 - (near ? up * .3 : 0), -lean * .6 + Math.sin(t * 1.3 - .9) * .3, 0);
    } else if (k === 'crusher') {
      const c = Math.sin(w) * run, d = Math.sin(w * 2) * run; out.y = d * .07 - run * .08 + br * .015 + (near ? up * .25 - go * .3 : 0); out.z = near ? go * .5 - up * .3 : 0;
      rot(b, 'hips', (near ? -up * .42 + go * .2 : 0) + c * .05, 0, Math.sin(w) * .05 * run - lean * .08); rot(b, 'chest', (near ? -up * .3 + go * .34 : 0) + d * .05 + br * .018 + run * .06, lean * .14, -Math.sin(w) * .09 * run + hx * .12); rot(b, 'neck', (near ? up * .35 + go * .05 : 0) - d * .05, look * .3 + lean * .15, 0); rot(b, 'head', (near ? -up * .5 + go * .3 : 0) + br * .03 - run * .1, look * .4 + Math.sin(t * .5) * .14 * (1 - run), 0);
    } else if (k === 'spitter') {
      const d = Math.sin(w * 2) * run, c = Math.sin(w) * run; out.y = d * .06 + br * .03 - run * .12 - (far ? up * .25 - go * .1 : 0); out.z = far ? go * .2 - up * .3 : near ? go * .5 : 0;
      rot(b, 'hips', .05 * run + (far ? -up * .2 + go * .22 : 0), lean * .1, c * .05 + hx * .1); rot(b, 'sac', -d * .09 + br * .05 + (far ? up * .25 - go * .3 : 0), -lean * .25, -c * .08); rot(b, 'neck', (far || near ? -up * .6 + go * .55 : 0) + d * .05 + Math.sin(t * .8) * .05, look * .5 + Math.sin(t * .5) * .2 * (1 - run), 0); rot(b, 'head', (far || near ? up * .25 - go * .3 : 0) - d * .05, look * .5, Math.sin(t * .7) * .1 * (1 - run)); b.swell = 1 + br * .025 + (far ? up * .16 - go * .1 : 0);
    } else if (k === 'wraith') {
      const f = Math.sin(t * (3.2 + run * 2.6)), g = Math.sin(t * (3.2 + run * 2.6) - .9); out.y = Math.sin(t * 1.4) * .22 - f * .1; out.z = far ? -up * .3 + go * .25 : 0;
      rot(b, 'hips', .12 + run * .38 * Math.cos(b.dir) + (far ? -up * .35 + go * .2 : 0), 0, -run * .4 * Math.sin(b.dir) - lean * .35 + hx * .2); rot(b, 'head', -run * .3 * Math.cos(b.dir) + (far ? up * .2 : 0), look * .6 + Math.sin(t * .8) * .15, 0); for (const [n, e] of [['wa', 1], ['wc', -1]]) rot(b, n, 0, e * (run * .25 + (far ? up * .4 - go * .3 : 0)), e * (f * .42 - .05 + (far ? up * .3 : 0))); for (const [n, e] of [['wb', 1], ['wd', -1]]) rot(b, n, 0, e * run * .2, e * (g * .5 - .1));
      rot(b, 'tail', -run * .35 + Math.sin(t * 1.5) * .12, Math.sin(t * 1.1) * .2 - lean * .4, 0); rot(b, 'tip', Math.sin(t * 1.5 - 1) * .25, Math.sin(t * 1.1 - 1) * .4 - lean * .5, 0); for (const [n, e] of [['aa', 1], ['ab', -1]]) rot(b, n, (far ? -up * 1.5 - go * .9 : 0) + Math.sin(t * 1.2 + e) * .1 + run * .3, 0, e * (.05 + (far ? up * .3 : 0))); for (const [n, e] of [['ta', 1], ['tc', -1]]) rot(b, n, run * .6 + Math.sin(t * 1.8 + e) * .16, 0, Math.sin(t * 1.4 + e * 2) * .14); for (const [n, e] of [['tb', 1], ['td', -1]]) rot(b, n, run * .4 + Math.sin(t * 1.8 + e - 1) * .25, 0, Math.sin(t * 1.4 + e * 2 - 1) * .2);
    } else if (k === 'overlord') {
      const c = Math.sin(w), cr = c * run, d = Math.sin(w * 2 + .6) * run; out.y = d * .07 - run * .08 + br * .012; out.x = Math.cos(w) * .07 * run; out.z = near ? go * .5 - up * .2 : far ? go * .15 : 0;
      rot(b, 'hips', run * .06, cr * .14, Math.cos(w) * .05 * run - lean * .06); rot(b, 'chest', br * .012 + run * .05 + (near ? go * .28 - up * .1 : far ? -up * .12 + go * .12 : 0), -cr * .24 + (near ? up * -.55 + go * .6 : far ? up * .35 - go * .3 : 0), hx * .1); rot(b, 'neck', 0, look * .4 - (near ? go * .3 : 0), 0); rot(b, 'head', -run * .06 + Math.sin(t * .6) * .04 + (far ? -up * .15 : 0), look * .5 + Math.sin(t * .43) * .18 * (1 - run), 0); rot(b, 'cloak', -run * .35 - d * .06 - br * .03 + (near ? -go * .25 : 0), cr * .1 - lean * .3, Math.sin(t * 1.2) * .04); rot(b, 'tail', 0, -cr * .2 + Math.sin(t * .9) * .15 - lean * .4, 0);
      rot(b, 'ua', cr * .42 - .05 + (near ? -up * 1.7 + go * -.4 : 0), 0, .04 + br * .015 + (near ? up * .5 : 0)); rot(b, 'fa', -.12 * run + Math.min(0, cr) * .3 + (near ? -up * .5 + go * .1 : 0), 0, 0); rot(b, 'ub', -cr * .2 + br * .02 + (far ? -up * .9 - go * .75 : 0), far ? up * .2 : 0, far ? up * -.25 : 0); rot(b, 'fb', Math.sin(t * 1.1) * .05 + (far ? up * .3 + go * .5 : 0), 0, 0);
    }
  }
  const O = { x: 0, y: 0, z: 0 }, pick = (a, u) => a[0] + (a[1] - a[0]) * u;
  /** The bones one after the other from the hips out, the legs so that their feet stand where they belong. */
  function bend(b, dt) {
    const M = b.M, B = M.B, W = GAIT[b.k], run = clamp(b.v / SWARM.KIND[b.k].top, 0, 1), D = b.dead >= 0 ? b.dead : -1; pose(b, dt, O);
    let fall = 0; if (D >= 0) { fall = ease(D / (b.k === 'crusher' || b.k === 'overlord' ? .95 : .6)); const e = b.side, low = B[0].a.y - W.r; for (const q of b.r) q.slerp(q0.identity(), fall * .8); O.x *= 1 - fall; O.z *= 1 - fall; O.y = O.y * (1 - fall) - low * fall * fall + Math.sin(Math.min(1, Math.max(0, D - .6) * 4) * PI) * .05; const roll = { stalker: 1.25, crusher: .42, spitter: .5, wraith: .55, overlord: .35 }[b.k] * e * fall, tip = (b.k === 'overlord' ? 1.28 : b.k === 'wraith' ? .25 : .1) * fall; b.r[0].premultiply(q0.setFromEuler(E0.set(tip, 0, roll))); rot(b, 'head', .35 * fall, e * .4 * fall, e * .3 * fall); if (b.k === 'wraith') for (const [n, s] of [['wa', 1], ['wc', -1], ['wb', 1], ['wd', -1]]) rot(b, n, 0, s * .5 * fall, -s * .28 * fall); }
    const tilt = D >= 0 ? .9 : b.k === 'overlord' ? .12 : .75; if (M.legs.length) b.r[0].premultiply(q0.setFromEuler(E0.set(-Math.atan(b.gz) * tilt, 0, Math.atan(b.gx) * tilt)));
    for (let i = 0; i < B.length; i++) { const q = B[i]; if (q.up < 0) { b.p[i].set(q.a.x + O.x, q.a.y + O.y, q.a.z + O.z); b.q[i].copy(b.r[i]); } else { b.p[i].copy(q.off).applyQuaternion(b.q[q.up]).add(b.p[q.up]); b.q[i].copy(b.q[q.up]).multiply(b.r[i]); } }
    const half = W.st * clamp(.28 + run * .72, 0, 1) * clamp(b.v / 1.2, 0, 1), duty = pick([W.slow, W.fast], run), sd = Math.sin(b.dir), cd = Math.cos(b.dir); M.legs.forEach((L, n) => {
      const p = (b.ph + pick(W.ph[n], ease(run * 1.6 - .5))) % 1; let u, y = 0; if (p < duty) u = 1 - 2 * p / duty; else { const e = (p - duty) / (1 - duty); u = -1 + 2 * ease(e); y = Math.sin(e * PI) * W.lift * clamp(b.v / 1.5 + Math.abs(b.turn) * .6, 0, 1) * (.55 + .45 * run); }
      const at = b.p[L.i]; v0.set(L.x + sd * half * u, 0, L.z + cd * half * u); v0.y = L.foot.y + y + v0.x * b.gx + v0.z * b.gz; if (b.air > .01) { const f = L.z > 0 ? 1 : -1; v1.set(L.x * .8, b.M.B[0].a.y * .42, L.z + f * .55); v0.lerp(v1, b.air); }
      if (b.act && b.act.k === 'bite' && (b.k === 'crusher' || b.k === 'stalker') && L.z > 0 && (b.k === 'crusher' || n % 2 === (b.side > 0 ? 0 : 1))) { const s = swing(b.act.t, b.act), h = s.up * (1 - s.go); v0.y += h * (b.k === 'crusher' ? 1.5 : .9); v0.z += s.go * .5; }
      if (fall) { v1.copy(L.foot).sub(L.hip).multiplyScalar(.8).applyQuaternion(b.q[L.i]).add(at); v1.y = Math.max(v1.y, .12 + v1.x * b.gx + v1.z * b.gz); v0.lerp(v1, fall); }
      v1.copy(v0).sub(at); let d = v1.length(); const most = (L.l1 + L.l2) * .995, least = Math.abs(L.l1 - L.l2) + .06; v1.divideScalar(d || 1); d = clamp(d, least, most); const a = (L.l1 * L.l1 - L.l2 * L.l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L.l1 * L.l1 - a * a)); v2.copy(L.pole); if (B[L.i].up > 0 || fall) v2.applyQuaternion(q1.identity().slerp(b.q[B[L.i].up], fall ? 1 : .5)); v2.addScaledVector(v1, -v2.dot(v1)).normalize(); v3.copy(at).addScaledVector(v1, a).addScaledVector(v2, hh); v4.copy(at).addScaledVector(v1, d);
      b.q[L.i].setFromUnitVectors(L.d1, v2.copy(v3).sub(at).normalize()); b.q[L.i + 1].setFromUnitVectors(L.d2, v4.sub(v3).normalize());
    });
    for (let i = 0; i < B.length; i++) { const o = b.bones[i], u = B[i].up; if (u < 0) { o.position.copy(b.p[i]); o.quaternion.copy(b.q[i]); } else o.quaternion.copy(q2.copy(b.q[u]).invert()).multiply(b.q[i]); } if (b.k === 'spitter') b.bones[M.at.sac].scale.setScalar(D >= 0 ? 1 - .25 * fall : b.swell);
  }

  // ------------------------------------------------------------------ a mission
  const FAR = 300, rnd = (a) => (Math.random() * 2 - 1) * a, hue = {};
  for (const k in HUE) hue[k] = new X.Color(HUE[k]); const wet = {}; for (const k in hue) wet[k] = hue[k].clone().multiplyScalar(.32).lerp(new X.Color(.05, .05, .045), .35);
  function start(root, sim, o) {
    end(); load(); const shade = new X.InstancedMesh(new X.CircleGeometry(1, 18).rotateX(-PI / 2), new X.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 48); shade.count = 0; shade.frustumCulled = false; shade.renderOrder = 1; root.add(shade);
    G = Object.assign({ root, sim, bodies: [], free: {}, shade, fx: dots(root), shots: [], nests: null, t: 0 }, o);
  }
  function end() { if (!G) return; for (const b of G.bodies.concat(...Object.values(G.free))) { b.mesh.skeleton.dispose(); G.root.remove(b.g); } G = null; }
  function body(c) { let b = (G.free[c.alien] || []).pop(); if (!b) { b = make(c.alien); G.root.add(b.g); } wake(b, c); G.bodies.push(b); return b; }
  function lay(b) { b.g.visible = false; b.c = null; G.bodies.splice(G.bodies.indexOf(b), 1); (G.free[b.k] = G.free[b.k] || []).push(b); }
  const of = (c) => G && G.bodies.find((b) => b.c === c);
  /** Drops of it fly: n of them, out of (x, y, z), mostly along (dx, dz). */
  function spray(k, x, y, z, n, dx = 0, dz = 0, big = 1) { for (let i = 0; i < n; i++) G.fx.add(x + rnd(.3 * big), y + rnd(.3 * big), z + rnd(.3 * big), dx * (2 + Math.random() * 5) + rnd(3.2 * big), 1.5 + Math.random() * 4.5 * big, dz * (2 + Math.random() * 5) + rnd(3.2 * big), (.05 + Math.random() * .13) * big, .9 + Math.random() * 1.6, i % 4 ? wet[k] : hue[k], false, .4); for (let i = 0; i < n / 3; i++) G.fx.add(x, y, z, dx * 3 + rnd(4 * big), 1 + Math.random() * 4, dz * 3 + rnd(4 * big), .28 * big, .22 + Math.random() * .2, hue[k], true, 2); }
  const LOUD = .42, loud = (k, x, z, vol, rate) => { const d = hyp(G.at.x - x, G.at.z - z); if (d < 120 && G.sound) G.sound(k, vol * LOUD * Math.min(1, 9 / Math.max(9, d)), rate); };
  function told(e, view) {
    if (!G) return; G.at = view; const c = e.id != null ? G.sim.by.get(e.id) : null;
    if (e.t === 'beast' && c) { const b = of(c), K = SWARM.KIND[c.alien]; if (b) { b.act = { k: e.k, t: 0, wind: (e.k === 'throw' ? K.far : K.near || K.far).wind }; b.side = Math.random() < .5 ? -1 : 1; if (e.k === 'leap') b.act = null; } loud({ stalker: 'rasp', crusher: 'roar', spitter: 'gurgle', wraith: 'wail', overlord: 'roar' }[c.alien], c.x, c.z, e.k === 'leap' ? .5 : .38, c.alien === 'overlord' ? .72 : .92 + Math.random() * .2); }
    else if (e.t === 'spit') { G.shots.push({ k: e.k, a: e.a, b: e.b, T: e.T, t: 0, l: 0 }); loud(e.k === 'spitter' ? 'spat' : 'bolt', e.a[0], e.a[2], .5, e.k === 'overlord' ? .7 : 1); }
    else if (e.t === 'splat') { const big = e.k === 'overlord' ? 1.7 : e.k === 'spitter' ? 1.25 : .8, f = G.ground(e.x, e.z, e.y + 1); spray(e.k, e.x, e.y + .1, e.z, 14 * big | 0, 0, 0, big); for (let i = 0; i < 5; i++) G.fx.add(e.x + rnd(.6), f + .2, e.z + rnd(.6), rnd(1), .6 + Math.random(), rnd(1), 1.5 * big, .3 + Math.random() * .25, hue[e.k], true, 2); if (G.sys) for (let i = 0; i < 2; i++) G.sys.puff('dust', e.x + rnd(1), f + .3, e.z + rnd(1), rnd(1.6), 1.6, rnd(1.6), .5, 2.4 * big, .8); loud('splash', e.x, e.z, .55 * big, e.k === 'wraith' ? 1.35 : e.k === 'overlord' ? .7 : 1); }
  }
  /** One of them was hit. */
  function hit(c, n, by, view) { if (!G || !c.alien) return; G.at = view || G.at; const b = of(c), K = SWARM.KIND[c.alien], dx = by ? c.x - by.x : 0, dz = by ? c.z - by.z : 0, d = hyp(dx, dz) || 1; if (b) b.hit = Math.min(1, b.hit + .25 + n * .02); if (hyp(G.at.x - c.x, G.at.z - c.z) < 90) spray(c.alien, c.x - dx / d * K.r * .6, c.y + K.mid + rnd(.3), c.z - dz / d * K.r * .6, clamp(2 + n * .3, 3, 9) | 0, dx / d * .3, dz / d * .3, .8); }
  /** It is dead: the body falls where it stood, and is gone a little later. */
  function die(c, by, view) {
    if (!G || !c.alien) return false; G.at = view || G.at; const K = SWARM.KIND[c.alien], b = of(c); if (c.alien === 'egg') { spray('egg', c.x, c.y + 1.2, c.z, 46, 0, 0, 1.9); loud('splash', c.x, c.z, 1, .62); return true; }
    if (b) { b.dead = 0; b.act = null; b.c0 = c; b.side = Math.random() < .5 ? -1 : 1; b.mesh.material = b.M.dead; const dx = by ? c.x - by.x : 0, dz = by ? c.z - by.z : 0, d = hyp(dx, dz) || 1; b.vx = dx / d * Math.min(9, 2 + (by ? Math.abs(by.v) * .25 : 0)) * (K.mass < 1 ? 1 : .3); b.vz = dz / d * Math.min(9, 2 + (by ? Math.abs(by.v) * .25 : 0)) * (K.mass < 1 ? 1 : .3); spray(c.alien, c.x, c.y + K.mid, c.z, 20, dx / d * .5, dz / d * .5, 1 + K.r * .25); }
    loud({ stalker: 'shriek', crusher: 'groan', spitter: 'shriek', wraith: 'wail', overlord: 'groan' }[c.alien], c.x, c.z, .75, { spitter: .74, overlord: .74, wraith: .7 }[c.alien] || 1); return true;
  }
  const mt = new X.Matrix4();
  function tick(dt, cam, view) {
    if (!G) return; G.at = view; G.t += dt; if (kinds) {
      const P = cam.position, best = G.best ? G.best() : 1, big = [18, 30, 46][best] || 30; let n = 0, close = 0; for (const c of G.sim.cars) { if (!c.alien || c.alien === 'egg' || c.state !== 'live' || of(c)) continue; if (hyp(c.x - P.x, c.z - P.z) < FAR && !(G.made > 1)) { if (!(G.free[c.alien] || []).length) G.made = (G.made || 0) + 1; body(c); } } G.made = 0;
      for (const b of G.bodies.slice()) {
        const c = b.c, d = hyp(b.x - P.x, b.z - P.z); if (b.dead < 0 && (c.state !== 'live' || d > FAR + 25)) { if (c.state === 'out' && d < FAR) die(c, null, view); else { lay(b); continue; } } b.t += dt; if (b.act && (b.act.t += dt) > b.act.wind + .45) b.act = null; b.hit = Math.max(0, b.hit - dt * 3.2);
        if (b.dead >= 0) { b.dead += dt; const k = Math.exp(-3.5 * dt); b.vx *= k; b.vz *= k; b.x += b.vx * dt; b.z += b.vz * dt; const y = G.ground(b.x, b.z, b.y + 1); b.y = Math.max(y, b.y - 9 * dt); if (b.k === 'wraith') b.y = y; b.v *= Math.exp(-6 * dt); const sink = ease((b.dead - 5) / 1.8); if (b.dead > 6.9) { lay(b); continue; } b.g.position.set(b.x, b.y - sink * (b.M.size[1] * .32 + .5), b.z); if (b.dead < 1.6 || b.mesh.geometry !== b.M.lod[1] && b.dead < 2) bend(b, dt); }
        else {
          const mx = c.x - b.x, mz = c.z - b.z, m = hyp(mx, mz), e = Math.min(1, dt * 9), dh = ang(c.h - b.h); if (dt > 0) { if (m < 6) { b.v += (m / dt - b.v) * e; if (m > .004) b.dir += ang(Math.atan2(mx, mz) - c.h - b.dir) * Math.min(1, dt * 7); } b.turn += (clamp(dh / dt * .35, -1, 1) - b.turn) * Math.min(1, dt * 6); } const W = GAIT[b.k], run = clamp(b.v / SWARM.KIND[b.k].top, 0, 1); b.x = c.x; b.z = c.z; b.h = c.h; b.y += (c.y - b.y) * (c.air ? 1 : Math.min(1, dt * 14)); if (Math.abs(c.y - b.y) > 2) b.y = c.y; b.air += ((c.air && b.k !== 'wraith' ? 1 : 0) - b.air) * Math.min(1, dt * 9);
          if (W.st) { const half = W.st * clamp(.28 + run * .72, 0, 1) * clamp(b.v / 1.2, .25, 1), was = b.ph; b.ph = (b.ph + (Math.min(m, 3) + Math.abs(dh) * .5) / (2 * half / pick([W.slow, W.fast], run))) % 1; if (b.k === 'crusher' || b.k === 'overlord') { if (Math.floor(was * 2) !== Math.floor(b.ph * 2) && b.v > 1.5 && d < 70) { loud('stomp', b.x, b.z, .3 + run * .35, b.k === 'overlord' ? .85 : 1); if (G.sys && d < 45) G.sys.puff('dust', b.x + rnd(.8), b.y + .2, b.z + rnd(.8), rnd(1), .9, rnd(1), .4, 1.6, .7); } } }
          if ((b.gt -= dt) <= 0) { b.gt = d < 60 ? .07 : .4; const s = Math.sin(c.h), q = Math.cos(c.h), g = (u, v) => G.ground(c.x + q * u + s * v, c.z - s * u + q * v, c.y + 1.2), lz = b.M.legs.length ? 1.1 : 0; if (lz && d < 160 && !c.air) { b.sx = clamp((g(1, 0) - g(-1, 0)) / 2, -.8, .8); b.sz = clamp((g(0, lz) - g(0, -lz)) / (2 * lz), -.8, .8); } else b.sx = b.sz = 0; } b.gx += (b.sx - b.gx) * Math.min(1, dt * 10); b.gz += (b.sz - b.gz) * Math.min(1, dt * 10); const o = c.ai && c.ai.foe; b.look = (b.look || 0) + ((o && o.state === 'live' ? clamp(ang(Math.atan2(o.x - c.x, o.z - c.z) - c.h), -.9, .9) : 0) - (b.look || 0)) * Math.min(1, dt * 5);
          b.g.position.set(b.x, b.y + (b.k === 'wraith' ? SWARM.KIND.wraith.fly - .55 : 0), b.z); b.g.rotation.y = b.h; if (b.act && b.act.k === 'throw' && d < 80 && Math.random() < dt * 40) { const a = b.g.rotation.y, K = SWARM.KIND[b.k]; G.fx.add(b.x + Math.sin(a) * K.r * 1.2, b.y + K.mid + .9, b.z + Math.cos(a) * K.r * 1.2, rnd(.6), rnd(.6), rnd(.6), .5, .25, hue[b.k], true); }
          const fine = d < big && close < (best ? 7 : 4); if (fine) close++; const g1 = b.M.lod[fine ? 0 : 1]; if (b.mesh.geometry !== g1) b.mesh.geometry = g1; b.skip = (b.skip || 0) + 1; if (d < 70 || b.skip % (d < 150 ? 2 : 4) === 0) bend(b, dt);
        }
        if (d < 130 && n < 48) { const r = b.M.size[0] * (b.k === 'wraith' ? .22 : .32) * (b.dead > 5 ? 1 - ease((b.dead - 5) / 1.6) : 1); mt.makeRotationY(b.h); mt.scale(v0.set(r * .7, 1, r)); mt.setPosition(b.x, G.ground(b.x, b.z, b.y + 1) + .05, b.z); G.shade.setMatrixAt(n++, mt); }
      }
      G.shade.count = n; if (n) G.shade.instanceMatrix.needsUpdate = true; eggs();
    }
    for (let i = G.shots.length - 1; i >= 0; i--) { const q = G.shots[i]; q.t += dt; const u = Math.min(1, q.t / q.T), up = q.k === 'wraith' ? 0 : hyp(q.b[0] - q.a[0], q.b[2] - q.a[2]) * (q.k === 'spitter' ? .09 : .03) * 4, at = (w) => [q.a[0] + (q.b[0] - q.a[0]) * w, q.a[1] + (q.b[1] - q.a[1]) * w + up * w * (1 - w), q.a[2] + (q.b[2] - q.a[2]) * w], s = q.k === 'overlord' ? 1.5 : q.k === 'spitter' ? 1 : .8; const n = Math.max(1, Math.round((u - q.l) * q.T / .012)); for (let j = 1; j <= Math.min(n, 9); j++) { const p = at(q.l + (u - q.l) * j / Math.min(n, 9)); G.fx.add(...p, rnd(.3), rnd(.3), rnd(.3), .62 * s, .13, hue[q.k], true); if (q.k === 'spitter' && Math.random() < .25) G.fx.add(...p, rnd(1), 0, rnd(1), .1, .7, wet.spitter, false); } G.fx.add(...at(u), 0, 0, 0, 1.15 * s, .05, hue[q.k], true); q.l = u; if (u >= 1) G.shots.splice(i, 1); }
    G.fx.tick(dt, cam, G.ground);
  }
  /** The nests stand where the rules put them; whoever is near sees them breathe. */
  function eggs() {
    if (!G.nests) { const L = G.sim.cars.filter((c) => c.alien === 'egg' && c.state !== 'wait'); if (!L.length) return; const a = nest(false), m = hide('egg', 1, false), d = hide('egg', .05, false); G.nests = L.map((c, i) => { const o = new X.Mesh(a, m); o.position.set(c.x, c.y, c.z); o.rotation.y = i * 2.1; o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = true; G.root.add(o); return { c, o, d, gone: false }; }); }
    for (const q of G.nests) { if (q.c.state === 'out') { if (!q.gone) { q.gone = true; q.o.geometry = G.shell = G.shell || nest(true); q.o.material = q.d; q.o.scale.setScalar(1); } } else { const s = Math.sin(G.t * 1.7 + q.c.i) * .5 + Math.sin(G.t * 3.4 + q.c.i) * .2; q.o.scale.set(1 + s * .02, 1 - s * .022, 1 + s * .02); } }
  }
  window.BEASTS = { load, start, tick, told, die, hit, end, get kinds() { return kinds; }, get state() { return G; }, nest, hide, make, wake, bend, HUE };
})();
