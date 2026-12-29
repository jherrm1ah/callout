// The Skydrop: a cargo plane crosses the island, a steel case leaves its ramp under a parachute, and red smoke on the ground
// shows where it comes down. The match (riftsim.js) says where and when; everything here is worked out from the time that is left,
// so every phone in a match sees the same. Built from plates like the carrier, no files to load.
// Exposes window.SKYDROP {build(root, base), tick(dt, sim, view, t), high(b): metres above the ground, end()}. base: how many crates the island has of its own.
(() => {
  if (typeof THREE === 'undefined' || !window.RIFTCARRIER || !window.RIFTSIM) return; const X = THREE, PI = Math.PI, TAU = PI * 2, { plates, armour, mark } = RIFTCARRIER.kit, SKY = RIFTSIM.SKY, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const SPEED = 80, UP = SKY.free * SKY.sink + 14, GORES = 20, RAD = 7.4;
  const high = (b) => b.fall > 0 ? Math.min(b.fall, SKY.free) * SKY.sink : 0, way = (b) => (b.x * .013 + b.z * .017) % TAU;
  /** Metres above the ground of the top of all there is to see, for somebody d metres away. */
  const size = (d, y) => 1 + clamp((d - 140) / 330, 0, 2.2) * sm(y / 40), top = (b, d) => { const y = high(b); return b.fall > 0 ? y + 19 * size(d, y) : 3; };
  let made = null, D = null;

  /** Cloth sewn from strips: each bulges between its seams, there is a hole at the top and the hem is drawn in where the lines hold it. */
  function canopy(heap) {
    const N = GORES * 4, M = 9, P = [], C = [], I = [], [o, a, b] = ['#a8481c', '#5b5a42', '#757058'].map((c) => new X.Color(c).convertSRGBToLinear());
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const u = i / N * TAU, v = .07 + .93 * j / M, seam = Math.abs(Math.sin(u * GORES / 2)), r = RAD * Math.sin(v * 1.42) * (.955 + .06 * seam * v), y = RAD * .72 * Math.cos(v * 1.5) + (j === M ? .42 * (1 - seam) - .2 : 0); n = Math.floor((i % N) / 4), c = n % 5 === 0 ? o : n % 2 ? a : b; let k = (.62 + .38 * seam) * (j === M ? .7 : 1);
      if (heap) { const f = Math.sin(u * 3 + 1) * .5 + Math.sin(u * 5 + v * 4) * .3, e = r * (.56 + .16 * f), w = Math.abs(Math.sin(u * 10 + v * 3.1)) * .6 + Math.abs(Math.sin(v * 13 + u * 4)) * .55 + .35 * Math.sin(u * 2 + v * 5); k *= .55 + .45 * Math.min(1, w); P.push(Math.sin(u + v * .5) * e * 1.35, Math.max(.04, (.35 + w * .75) * (1 - v ** 4)), Math.cos(u + v * .5) * e * .8); } else P.push(Math.sin(u) * r, y, Math.cos(u) * r); C.push(c.r * k, c.g * k, c.b * k); }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = i * (M + 1) + j, q = p + M + 1; I.push(p, p + 1, q, q, p + 1, q + 1); }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(P, 3)); g.setAttribute('color', new X.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  const TOP = 11.5;                                        // how high the hem hangs over the ground the case stands on
  function lines() { const L = []; for (let k = 0; k < GORES; k++) { const u = k / GORES * TAU, x = Math.sin(u), z = Math.cos(u), s = [Math.sign(x + .001) * .16, 4.1, Math.sign(z + .001) * .16]; L.push(x * RAD * .945, TOP + .55, z * RAD * .945, ...s); } for (const x of [-1, 1]) for (const z of [-1, 1]) L.push(x * .16, 4.1, z * .16, x * 1.15, 2.2, z * 1.15); const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(L, 3)); return g; }
  /** A dented steel case on a pallet: corner posts, straps, latches, lifting eyes. */
  function caseGeo() {
    const F = plates(), OL = '#4a4d3a', DK = '#1d1e1b', ST = '#77746a', YL = '#8a6a1c'; F.box(2.9, .14, 2.9, 0, .33, 0, '#4b3f2c'); for (const x of [-1.15, 0, 1.15]) F.box(.24, .26, 2.9, x, .13, 0, '#3d3323'); F.box(2.4, 1.6, 2.4, 0, 1.24, 0, OL).box(2.5, .12, 2.5, 0, 2.08, 0, DK).box(2.5, .1, 2.5, 0, .46, 0, DK);
    for (const s of [-1, 1]) { for (const e of [-1, 1]) F.box(.2, 1.7, .2, s * 1.18, 1.26, e * 1.18, DK).rod(.07, .2, s * 1.1, 2.22, e * 1.1, ST); for (const y of [.86, 1.58]) F.box(2.06, .1, .06, 0, y, s * 1.22, '#3b3e2e').box(.06, .1, 2.06, s * 1.22, y, 0, '#3b3e2e'); for (const x of [-.62, .62]) { F.box(.13, 1.74, .05, x, 1.24, s * 1.25, '#5d5847').box(.05, 1.74, .13, s * 1.25, 1.24, x, '#5d5847').box(.2, .16, .08, x, 1.36, s * 1.28, ST).box(.13, .05, 2.52, x, 2.16, 0, '#5d5847'); } for (let k = 0; k < 6; k++) F.box(.2, .1, .02, -1 + k * .4, 2.08, s * 1.26, YL); }
    return F.geo();
  }
  /** Four engines, a high wing, a tail swept up over an open ramp. Its nose is at +z. */
  function planeGeo() {
    const F = plates(), GR = '#50544f', DK = '#262826', LO = '#6a6e69', ring = (r, y, sq = 1) => Array.from({ length: 7 }, (_, k) => { const a = k / 6 * PI; return [Math.sin(a) * r, y - Math.cos(a) * r * sq]; });
    const S = [[-17, .5, 2.6], [-13, 1.1, 1.9], [-8, 1.95, .6], [-5, 2.15, .1], [8, 2.15, 0], [11, 1.9, -.05], [13, 1.3, -.35], [14.2, .35, -.7]]; for (let k = 0; k < S.length - 1; k++) { const [z0, r0, y0] = S[k], [z1, r1, y1] = S[k + 1]; F.loft(ring(r0, y0), z0, ring(r1, y1), z1, [LO, LO, GR, GR, GR, GR, GR]); } F.cap(ring(.35, -.7), 14.2, DK, 1);
    F.box(1.9, .7, .5, 0, .75, 12, '#0a0d10', 0).box(2.6, .12, 3.6, 0, -1.5, -8.8, DK);
    const slab = (x0, x1, y0, y1, z0, c0, z1, c1, t, col) => { for (const s of [-1, 1]) { const p = (x, y, z) => [s * x, y, z], m = [s * (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]; F.face(p(x0, y0 + t, z0 - c0 * .1), p(x1, y1 + t * .5, z1 - c1 * .1), p(x1, y1, z1 - c1 / 2), p(x0, y0, z0 - c0 / 2), col, m).face(p(x0, y0 + t, z0 - c0 * .1), p(x1, y1 + t * .5, z1 - c1 * .1), p(x1, y1, z1 + c1 / 2), p(x0, y0, z0 + c0 / 2), col, m).face(p(x0, y0, z0 + c0 / 2), p(x1, y1, z1 + c1 / 2), p(x1, y1, z1 - c1 / 2), p(x0, y0, z0 - c0 / 2), LO, [m[0], m[1] + 1, m[2]]); } };
    slab(0, 19.5, 2.1, 2.5, 2.2, 5, 1.6, 2.4, .55, GR); slab(0, 7.6, 3.1, 3.4, -15.6, 3.6, -16.2, 1.9, .3, GR);
    for (const e of [-1, 1]) F.face([0, 2.6, -11.6], [0, 8.6, -15.4], [0, 8.6, -17.6], [0, 2.6, -17.4], GR, [-e, 5, -15]); for (const e of [-1, 1]) F.box(1.1, 1.2, 7, e * 2.2, -1.4, .6, LO);
    for (const x of [-10.6, -5.4, 5.4, 10.6]) F.rod(.55, 4.6, x, 1.95, 3.6, GR, 'z', .5, 10).rod(.42, .7, x, 1.95, 6.2, DK, 'z', .12, 8); return F.geo();
  }
  // Smoke from a flare: puffs that climb, spread and lean with the wind, all worked out on the graphics chip.
  const smoke = () => { const N = 34, g = new X.InstancedBufferGeometry(), q = new X.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const s = new Float32Array(N); for (let i = 0; i < N; i++) s[i] = i / N; g.setAttribute('aS', new X.InstancedBufferAttribute(s, 1)); g.instanceCount = N;
    const m = new X.Mesh(g, new X.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uA: { value: 0 }, uL: { value: 1 } }, vertexShader: 'attribute float aS;uniform float uT;varying vec2 vU;varying float vK,vR,vWy;void main(){float k=fract(uT*.085+aS),r=fract(sin(aS*91.7)*437.5);vK=k;vR=r;float a=r*6.28+k*1.5,c=cos(a),s=sin(a);vU=mat2(c,s,-s,c)*(uv-.5);vec3 p=vec3((r-.5)*2.+k*k*17.+sin(uT*.6+k*7.)*k*1.6,.4+34.*pow(k,.8),(fract(r*7.3)-.5)*2.+k*k*8.);vWy=position.y;vec4 m=modelViewMatrix*vec4(p,1.);m.xy+=position.xy*(1.4+12.*pow(k,.75));gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform float uA,uL;varying vec2 vU;varying float vK,vR,vWy;void main(){float d=length(vU)*2.,w=sin(vU.x*13.+vR*9.)*sin(vU.y*11.+vR*5.)*.16,a=smoothstep(1.,.15,d+w)*smoothstep(0.,.05,vK)*pow(1.-vK,1.2)*.8*uA;if(a<.004)discard;float n=sin(vU.x*9.+vR*20.)*sin(vU.y*8.-vR*13.)+.5*sin(vU.x*21.+vU.y*17.+vR*7.);vec3 c=mix(vec3(.3,.014,.01),vec3(.2,.05,.043),vK)*(.72+.75*vWy+.24*n+.35*(vR-.5));gl_FragColor=vec4(c*uL,a);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 6; return m; };

  function kit() {
    if (made) return made; const cloth = new X.MeshLambertMaterial({ vertexColors: true, side: X.DoubleSide, fog: false }), steel = new X.MeshStandardMaterial({ map: armour(), vertexColors: true, roughness: .78, metalness: .2 }), prop = new X.CircleGeometry(1.95, 20), L = [];
    const discs = new X.InstancedMesh(prop, new X.MeshBasicMaterial({ color: 0x15171a, transparent: true, opacity: .3, side: X.DoubleSide, depthWrite: false }), 4), m = new X.Matrix4(); [-10.6, -5.4, 5.4, 10.6].forEach((x, i) => discs.setMatrixAt(i, m.makeTranslation(x, 1.95, 6.25))); discs.frustumCulled = false;
    const lamps = new X.InstancedMesh(new X.SphereGeometry(.28, 6, 5), new X.MeshBasicMaterial({ color: 0xff4a35 }), 3); [[19.6, 2.6, 1.6], [-19.6, 2.6, 1.6], [0, 8.8, -16.4]].forEach((p, i) => lamps.setMatrixAt(i, m.makeTranslation(...p))); lamps.frustumCulled = false;
    return made = { cloth, steel, can: canopy(), heap: canopy(true), lines: lines(), rope: new X.LineBasicMaterial({ color: 0x8b8878, fog: false }), box: caseGeo(), sign: new X.MeshBasicMaterial({ map: mark(), transparent: true, opacity: .8, color: 0x9a978c, depthWrite: false }), plane: planeGeo(), bulb: new X.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), halo: new X.SpriteMaterial({ map: VALLEY.kit.pic(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#ffffff'); q.addColorStop(.12, '#d9b8ff'); q.addColorStop(.4, '#5a2a94'); q.addColorStop(1, '#000000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), blending: X.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }), discs, lamps };
  }
  /** One case with its parachute. */
  function unit() {
    const k = kit(), g = new X.Group(), can = new X.Mesh(k.can, k.cloth), rope = new X.LineSegments(k.lines, k.rope), box = new X.Mesh(k.box, k.steel); can.position.y = TOP; box.castShadow = true; g.add(can, rope, box);
    for (const s of [0, 1]) { const q = new X.Mesh(D.sign, k.sign); q.position.set(0, 1.24, s ? -1.3 : 1.3); q.rotation.y = s * PI; g.add(q); } const fume = smoke(), glow = new X.Sprite(k.halo); glow.position.set(0, 2.6, 0); g.add(glow); const lamp = new X.Mesh(D.bulb, k.bulb); for (const x of [-1, 1]) { const q = lamp.clone(); q.position.set(x * 1.1, 2.42, x * 1.1); g.add(q); } g.traverse((o) => { o.frustumCulled = false; }); g.visible = fume.visible = false; D.root.add(g, fume); return { g, can, rope, fume, glow, b: null, down: 9 };
  }
  function build(root, base) {
    end(); D = { root, base, sign: new X.PlaneGeometry(.95, .95), bulb: new X.SphereGeometry(.13, 8, 6), U: [], snd: null }; for (let i = 0; i < 2; i++) D.U.push(unit()); const k = kit(), p = D.plane = new X.Group(), body = new X.Mesh(k.plane, k.steel); body.frustumCulled = false; p.add(body, k.discs, k.lamps); p.rotation.order = 'YXZ'; p.visible = false; root.add(p);
  }

  // ------------------------------------------------------------------ what it sounds like: four engines far off, cloth that catches, the thud
  const SR = 22050; let bufs = null;
  function sounds() {
    if (bufs) return bufs; const mk = (sec, f) => { const b = A.createBuffer(1, sec * SR, SR), d = b.getChannelData(0); f(d); let m = 1e-6; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] /= m; return b; };
    return bufs = { hum: mk(3, (d) => { let l = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; let v = 0; for (const [f, a] of [[68, 1], [69, .9], [136, .7], [138, .6], [204, .4], [272, .28], [345, .14]]) v += a * Math.sin(TAU * f * t + a * 9); l += ((Math.random() * 2 - 1) - l) * .09; const e = Math.min(1, i / 1500, (d.length - i) / 1500); d[i] = v * (.8 + .2 * Math.sin(TAU * t)) + l * 2.6 * e; } }),
      thud: mk(.9, (d) => { let l = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; l += ((Math.random() * 2 - 1) - l) * .2; d[i] = Math.sin(TAU * (58 - 24 * t) * t) * Math.exp(-t * 7) + l * 1.4 * Math.exp(-t * 11) + Math.sin(TAU * 410 * t) * .12 * Math.exp(-t * 16); } }), snap: mk(.7, (d) => { let l = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; l += ((Math.random() * 2 - 1) - l) * .35; d[i] = l * (Math.exp(-(((t - .06) / .035) ** 2)) + .45 * Math.exp(-(((t - .22) / .07) ** 2)) * (.6 + .4 * Math.sin(t * 160))); } }) };
  }
  const can = () => typeof A !== 'undefined' && A && A.state === 'running' && typeof snd !== 'undefined' && snd && snd.out;
  const side = (x, z) => { const e = cam.matrixWorld.elements, dx = x - e[12], dz = z - e[14]; return clamp((dx * e[0] + dz * e[2]) / (Math.hypot(dx, dz) + 20), -1, 1) * .7; };
  function once(name, x, z, vol, reach) { if (!can()) return; const e = cam.matrixWorld.elements, d = Math.hypot(x - e[12], z - e[14]); if (d > reach) return; try { const s = A.createBufferSource(), g = A.createGain(), p = A.createStereoPanner ? A.createStereoPanner() : null; s.buffer = sounds()[name]; g.gain.value = vol * (1 - d / reach) ** 1.6; s.connect(g); if (p) { p.pan.value = side(x, z); g.connect(p); p.connect(snd.out); } else g.connect(snd.out); s.start(); s.onended = () => { s.disconnect(); g.disconnect(); if (p) p.disconnect(); }; } catch (e) {} }
  function hum(vol, rate, pan) {
    if (!D.snd) { if (vol < .004 || !can()) return; try { const s = A.createBufferSource(), g = A.createGain(), p = A.createStereoPanner ? A.createStereoPanner() : null; s.buffer = sounds().hum; s.loop = true; g.gain.value = 0; s.connect(g); if (p) { g.connect(p); p.connect(snd.out); } else g.connect(snd.out); s.start(); D.snd = { s, g, p }; } catch (e) { return; } }
    const t = A.currentTime; D.snd.g.gain.setTargetAtTime(vol, t, .15); D.snd.s.playbackRate.setTargetAtTime(rate, t, .15); if (D.snd.p) D.snd.p.pan.setTargetAtTime(pan, t, .15);
  }
  function hush() { const q = D && D.snd; if (!q) return; D.snd = null; try { q.g.gain.setTargetAtTime(0, A.currentTime, .2); q.s.stop(A.currentTime + 1); q.s.onended = () => { q.s.disconnect(); q.g.disconnect(); if (q.p) q.p.disconnect(); }; } catch (e) {} }

  // ------------------------------------------------------------------ every picture
  function tick(dt, sim, t) {
    if (!D) return; const L = sim.crates, ex = cam.position.x, ez = cam.position.z, shown = []; let air = null; for (let i = D.base; i < L.length; i++) { const b = L[i]; if (b.tier < 4 || b.open || b.own) continue; if (b.fall > 0) air = b; const d = Math.hypot(b.x - ex, b.z - ez); if (b.fall > 0 || d < 700) shown.push([b, d]); }
    shown.sort((a, b) => (b[0].fall > 0) - (a[0].fall > 0) || a[1] - b[1]); shown.length = Math.min(shown.length, D.U.length); for (const u of D.U) if (!shown.some((q) => q[0] === u.b)) { u.b = null; u.g.visible = u.fume.visible = false; }
    for (const [b, d] of shown) {
      let u = D.U.find((q) => q.b === b); if (!u) { u = D.U.find((q) => !q.b); if (!u) continue; u.b = b; u.down = b.fall > 0 ? 0 : 9; u.was = b.fall; u.fume.position.set(b.x + 3, b.y, b.z + 2); }
      if (b.fall > 0) u.down = 0; const f = b.fall, free = f > 0 && f <= SKY.free, y = high(b), a = way(b), wide = size(d, y); if (u.was > SKY.free && free) once('snap', b.x, b.z, .5, 700); if (u.was > 0 && !(f > 0)) once('thud', b.x, b.z, .9, 520); u.was = f; if (!(f > 0)) u.down += dt;
      u.g.visible = f <= SKY.free; const w = sm(y / 30), drift = Math.min(f, SKY.free); u.g.position.set(b.x + Math.sin(drift * .45) * 3.2 * w, b.y + y, b.z + Math.cos(drift * .37) * 2.6 * w); u.g.rotation.set(Math.sin(t * 1.15) * .1 * w, a + drift * .07 * w, Math.cos(t * .93) * .1 * w); u.g.scale.setScalar(wide);
      const open = free ? sm((SKY.free - f) / 1.3) : 1, k = sm(u.down / 2.4), flat = u.down > 2; u.can.geometry = flat ? made.heap : made.can; u.rope.visible = f > 0 || k < .3;      // it fills when it leaves the plane, and sinks beside the case when that stands
      u.can.scale.set((.22 + .78 * open) * (1 - .18 * k), (1.5 - .5 * open) * (1 - .93 * k), (.22 + .78 * open) * (1 - .3 * k)); if (flat) u.can.scale.set(1, clamp(1.5 - (u.down - 2) * .9, .55, 1.5), 1); u.can.position.set(k * 6.4, TOP * (1 - k) + (flat ? 0 : .28 * k + 4.3 * k * (1 - k)), k * 3.2); u.can.rotation.set(0, 0, flat ? 0 : -k * .03 - Math.sin(k * PI) * .5);
      { const e = Math.max(0, Math.sin(t * 4.2)) ** 3; u.glow.scale.setScalar((5 + 6 * e) * (1 + clamp(d / 260, 0, 2.4)) / wide); }
      const v = u.fume; v.visible = d < 1700; const q = v.material.uniforms; q.uT.value = t; q.uA.value = f > 0 ? sm((SKY.fall - f) / 5) : .8; q.uL.value = clamp(.45 + sun.intensity * .4, .5, 1.5); v.scale.setScalar(1 + clamp((d - 200) / 500, 0, 1.2));
    }
    const p = D.plane; let on = false; if (air) {
      const s = (SKY.free - air.fall) * SPEED, a = way(air), life = sm((SKY.fall - air.fall) / 1.6) * sm((air.fall - 6) / 2); if (life > 0) {
        on = true; const px = air.x + Math.sin(a) * s, pz = air.z + Math.cos(a) * s, w = sim.w; let g = air.y; for (let k = -4; k <= 4; k++) { const e = 1 - Math.abs(k) / 5; g = Math.max(g, w.height(px + Math.sin(a) * k * 60, pz + Math.cos(a) * k * 60) * e + air.y * (1 - e) - UP + 60); } p.position.set(px, g + UP + Math.max(0, s) * .03, pz); p.rotation.set(-.03 * sm(s / 200), a, Math.sin(t * .5) * .025); p.scale.setScalar(life); made.lamps.visible = t % 1.2 < .7;
        const dx = px - cam.position.x, dy = p.position.y - cam.position.y, dz = pz - cam.position.z, d = Math.hypot(dx, dy, dz), away = (dx * Math.sin(a) + dz * Math.cos(a)) * SPEED / Math.max(d, 1); hum(.42 * life * Math.min(1, 210 / Math.max(d, 60)) ** 1.25, clamp(343 / (343 + away), .8, 1.3), side(px, pz));
      }
    } p.visible = on; if (!on) hush();
  }
  function end() { if (!D) return; hush(); for (const u of D.U) { u.fume.geometry.dispose(); u.fume.material.dispose(); } D.sign.dispose(); D.bulb.dispose(); D = null; }
  window.SKYDROP = { build, tick, high, top, end, get plane() { return D && D.plane; } };
})();
