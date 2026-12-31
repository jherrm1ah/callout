// What makes a gun look used and work like one. finish(): every model gets shade in its gaps, bare metal where edges rub, oil, dust and scratches, and
// its maker's marks. works(): the bolt that runs back with every shot, the pump, the bolt that is turned by hand, the fire at the muzzle.
// Exposes window.GUNWORK {finish(g, o), works(g, id), keep(from, to)}.
(() => {
  if (typeof THREE === 'undefined') return;
  const X = THREE, PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

  // ---------------------------------------------------------------- how far each spot stands out, seen from four sides
  const W = 384, H = 128, raw = new Float32Array(W * H), tmp = new Float32Array(W * H), maps = new Map();
  /** Draws triangles into a picture of heights: a goes across, b up, c is the height. */
  function heights(P, a, b, c, sg, A, B) {
    raw.fill(0); const n = P.length / 9, ka = (W - 1) / (A[1] - A[0]), kb = (H - 1) / (B[1] - B[0]);
    for (let t = 0; t < n; t++) {
      const i = t * 9, h0 = P[i + c] * sg, h1 = P[i + 3 + c] * sg, h2 = P[i + 6 + c] * sg; if (h0 <= 0 && h1 <= 0 && h2 <= 0) continue;
      const x0 = (P[i + a] - A[0]) * ka, y0 = (P[i + b] - B[0]) * kb, x1 = (P[i + 3 + a] - A[0]) * ka, y1 = (P[i + 3 + b] - B[0]) * kb, x2 = (P[i + 6 + a] - A[0]) * ka, y2 = (P[i + 6 + b] - B[0]) * kb, d = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
      if (Math.abs(d) < 1e-4) continue; const xa = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - .01)), xb = Math.min(W - 1, Math.floor(Math.max(x0, x1, x2) + .01)), ya = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - .01)), yb = Math.min(H - 1, Math.floor(Math.max(y0, y1, y2) + .01));
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) { const u = ((x - x0) * (y2 - y0) - (x2 - x0) * (y - y0)) / d, v = ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0)) / d; if (u < -.01 || v < -.01 || u + v > 1.01) continue; const h = h0 + (h1 - h0) * u + (h2 - h0) * v, q = y * W + x; if (h > raw[q]) raw[q] = h; }
    }
  }
  /** The mean height round each spot: ra across, rb up, twice over. */
  function spread(ra, rb) {
    for (let k = 0; k < 2; k++) {
      for (let y = 0; y < H; y++) { let s = 0; const o = y * W; for (let x = -ra; x < W; x++) { if (x + ra < W) s += raw[o + x + ra]; if (x - ra - 1 >= 0) s -= raw[o + x - ra - 1]; if (x >= 0) tmp[o + x] = s / (2 * ra + 1); } }
      for (let x = 0; x < W; x++) { let s = 0; for (let y = -rb; y < H; y++) { if (y + rb < H) s += tmp[(y + rb) * W + x]; if (y - rb - 1 >= 0) s -= tmp[(y - rb - 1) * W + x]; if (y >= 0) raw[y * W + x] = s / (2 * rb + 1); } }
    }
  }

  // ---------------------------------------------------------------- dirt: r blotches, g speckle, b scratches; it repeats without a seam
  let dirtT = null; function dirt() {
    if (dirtT) return dirtT; const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N); let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, oct = [4, 9, 21, 47].map((f) => ({ f, v: Float32Array.from({ length: f * f }, r) })), at = (o, x, y) => { x = x / N * o.f; y = y / N * o.f; const a = x | 0, b = y | 0, u = smooth(x - a), v = smooth(y - b), q = (i, j) => o.v[(j % o.f) * o.f + i % o.f]; return (q(a, b) * (1 - u) + q(a + 1, b) * u) * (1 - v) + (q(a, b + 1) * (1 - u) + q(a + 1, b + 1) * u) * v; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; d.data[i] = 255 * clamp((at(oct[0], x, y) * .4 + at(oct[1], x, y) * .3 + at(oct[2], x, y) * .2 + at(oct[3], x, y) * .1 - .5) * 2.1 + .5, 0, 1); d.data[i + 1] = 255 * r(); d.data[i + 3] = 255; }
    const L = new Float32Array(N * N); for (let k = 0; k < 170; k++) { let x = r() * N, y = r() * N; const a = (r() < .7 ? 0 : PI / 2) + (r() - .5) * 1.1, n = 8 + r() * r() * 90, p = .25 + r() * .75, w = (r() - .5) * .02; let q = a; for (let i = 0; i < n; i++) { x += Math.cos(q); y += Math.sin(q); q += w; const j = ((y | 0) % N + N) % N * N + ((x | 0) % N + N) % N; L[j] = Math.max(L[j], p * Math.sin(i / n * PI)); } }
    for (let i = 0; i < N * N; i++) d.data[i * 4 + 2] = 255 * L[i]; dirtT = new X.DataTexture(new Uint8Array(d.data.buffer), N, N, X.RGBAFormat); dirtT.wrapS = dirtT.wrapT = X.RepeatWrapping; dirtT.magFilter = X.LinearFilter; dirtT.minFilter = X.LinearMipmapLinearFilter; dirtT.generateMipmaps = true; dirtT.anisotropy = 4; dirtT.needsUpdate = true; return dirtT;
  }

  const HEADV = 'attribute vec3 gp;varying vec3 vGP;\n#include <common>', HEADF = `uniform sampler2D gwA,gwD;uniform vec4 gwB,gwC;uniform float gwT;uniform vec3 gwW;uniform vec4 gwK;varying vec3 vGP;float gwAO=1.;float gwE=0.;vec3 gwN;vec3 gwQ;
#include <common>`;
  // a: height map lookup. gwB: where z starts and how much of the map a metre is, the same for y; gwC: the same for x, how high white stands, how strong.
  const COL = `#include <color_fragment>
{vec3 p=vGP;gwN=normalize(cross(dFdx(p),dFdy(p)));vec3 a=abs(gwN);float u=(p.z-gwB.x)*gwB.y;vec4 S=texture2D(gwA,vec2(u,(p.y-gwB.z)*gwB.w)),V=texture2D(gwA,vec2(u,(p.x-gwC.x)*gwC.y));
float hs=(p.x<0.?S.r:S.g)*gwC.z-abs(p.x),ht=(gwN.y>0.?V.b:V.a)*gwT-abs(p.y);float ws=smoothstep(.25,.75,a.x),wt=smoothstep(.35,.85,a.y)*step(0.,p.y*gwN.y);
float oc=max(0.,hs)*ws+max(0.,ht)*wt*.8;gwAO=1./(1.+oc*gwC.w);float ed=smoothstep(.10,.34,max(0.,-hs)*ws*gwC.w*.022+max(0.,-ht)*wt*gwC.w*.012);
vec2 q=a.x>a.y&&a.x>a.z?p.zy:a.y>a.z?p.zx:p.xy;vec3 A=texture2D(gwD,q*gwK.w).rgb,B=texture2D(gwD,q.yx*gwK.w*3.7+.37).rgb;gwQ=vec3(A.r,B.g,max(A.b,B.b*.7));
#ifdef USE_COLOR
ed=max(ed,smoothstep(1.2,1.6,vColor.r));
#endif
gwE=clamp(smoothstep(.46,.70,A.r*.62+B.r*.38)*ed*1.25+gwQ.b*ed*.6,0.,1.)*gwK.x;
float dust=(1.-gwAO)*.5*gwK.z;diffuseColor.rgb*=(.80+.40*A.r)*(.95+.10*gwQ.g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.046,.036),dust*.5);diffuseColor.rgb=mix(diffuseColor.rgb,gwW,gwE);diffuseColor.rgb+=gwQ.b*gwK.y*(.02+diffuseColor.rgb*.5);}`;
  const AO = `#include <aomap_fragment>
{float o=mix(1.,gwAO,.92),up=.72+.28*smoothstep(-.9,.3,gwN.y);reflectedLight.indirectDiffuse*=o*up;reflectedLight.indirectSpecular*=o*o*up;reflectedLight.directDiffuse*=mix(1.,o,.65);reflectedLight.directSpecular*=o;float f=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);reflectedLight.indirectSpecular+=gwR*f*o;}`;
  /** Gives a material the shader above. */
  function work(m, U) {
    const am = !!m.userData.am, metal = m.metalness > .5, wood = m.map && !m.metalnessMap, lit = m.metalnessMap; m.extensions = { derivatives: true }; const u = { gwA: U.A, gwB: U.B, gwC: U.C, gwT: U.T, gwR: U.R, gwD: { value: dirt() }, gwW: { value: wood ? new X.Color(.34, .17, .075) : metal ? new X.Color(.42, .43, .45) : m.color.clone().multiplyScalar(1.5).addScalar(.03) }, gwK: { value: new X.Vector4(am ? .62 : wood ? .5 : lit ? .38 : metal ? .78 : .55, metal ? .5 : .22, metal ? .5 : 1, 5.2 / U.s) } };
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', HEADV).replace('#include <begin_vertex>', '#include <begin_vertex>\nvGP=gp;' + (am ? 'vAM=aM;' : '')); if (am) s.vertexShader = 'attribute vec2 aM;varying vec2 vAM;\n' + s.vertexShader; s.fragmentShader = s.fragmentShader.replace('#include <common>', HEADF + '\nuniform vec3 gwR;' + (am ? 'varying vec2 vAM;' : '')).replace('#include <color_fragment>', COL).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (am ? 'roughnessFactor=vAM.y;' : '') + 'roughnessFactor=clamp(roughnessFactor+(gwQ.r-.5)*.34+(1.-gwAO)*.2-gwE*.18-gwQ.b*.12,.08,1.);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (am ? 'metalnessFactor=vAM.x;' : '') + 'metalnessFactor=mix(metalnessFactor,' + (metal || lit ? '.95' : '.1') + ',gwE);').replace('#include <aomap_fragment>', AO); };
    m.customProgramCacheKey = () => 'gw' + (metal || lit ? 1 : 0) + (am ? 'a' : ''); m.needsUpdate = true;
  }
  /** A copied material keeps its shader. */
  function keep(a, b) { b.onBeforeCompile = a.onBeforeCompile; b.customProgramCacheKey = a.customProgramCacheKey; b.extensions = a.extensions; return b; }

  /** o: {key: models with the same key are alike, s: how many times larger than a hand weapon, rim: light from behind, marks: [[words, z, y, height, side]]}. */
  function finish(g, o = {}) {
    const s = o.s || 1, L = [], par = g.parent; let n = 0; g.updateMatrixWorld(true); const inv = new X.Matrix4().copy(g.matrixWorld).invert(), m4 = new X.Matrix4(), v = new X.Vector3();
    g.traverse((m) => { if (!m.isMesh || !m.material.isMeshStandardMaterial || m.name === 'ray' || m.userData.raw || m.material.transparent && !m.material.depthWrite) return; const p = m.geometry.attributes.position, a = new Float32Array(p.count * 3); m4.multiplyMatrices(inv, m.matrixWorld); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m4); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; } m.geometry.setAttribute('gp', new X.BufferAttribute(a, 3)); L.push([m, a]); n += m.geometry.index ? m.geometry.index.count : p.count; }); if (!L.length) return null;
    let E = o.key && maps.get(o.key); if (!E) {
      const P = new Float32Array(n * 3); let k = 0; for (const [m, a] of L) { const ix = m.geometry.index; if (!ix) { P.set(a, k); k += a.length; } else for (let i = 0; i < ix.count; i++) { const j = ix.getX(i) * 3; P[k++] = a[j]; P[k++] = a[j + 1]; P[k++] = a[j + 2]; } }
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const c = i % 3; if (P[i] < lo[c]) lo[c] = P[i]; if (P[i] > hi[c]) hi[c] = P[i]; } const pad = .02 * s, R = [0, 1, 2].map((c) => [lo[c] - pad, hi[c] + pad]), top = Math.max(-lo[0], hi[0]) * 1.02, tall = Math.max(-lo[1], hi[1]) * 1.02, T = new Uint8Array(W * H * 4), rad = .0085 * s, side = [];
      [[2, 1, 0, -1], [2, 1, 0, 1], [2, 0, 1, 1], [2, 0, 1, -1]].forEach(([a, b, c, sg], q) => { heights(P, a, b, c, sg, R[a], R[b]); if (q < 2) side.push(raw.slice()); spread(Math.max(1, Math.round(rad / (R[a][1] - R[a][0]) * W)), Math.max(1, Math.round(rad / (R[b][1] - R[b][0]) * H))); for (let i = 0; i < W * H; i++) T[i * 4 + q] = clamp(raw[i] / (q < 2 ? top : tall), 0, 1) * 255; });
      const t = new X.DataTexture(T, W, H, X.RGBAFormat); t.magFilter = t.minFilter = X.LinearFilter; t.needsUpdate = true; E = { t, R, top, tall, side }; if (o.key) { maps.set(o.key, E); if (maps.size > 14) { const f = maps.keys().next().value; maps.get(f).t.dispose(); maps.delete(f); } }
    }
    const { R, top, tall } = E, U = { s, T: { value: tall }, A: { value: E.t }, B: { value: new X.Vector4(R[2][0], 1 / (R[2][1] - R[2][0]), R[1][0], 1 / (R[1][1] - R[1][0])) }, C: { value: new X.Vector4(R[0][0], 1 / (R[0][1] - R[0][0]), top, 190 / s) }, R: { value: new X.Color(o.rim || 0) } }, had = new Set(); for (const [m] of L) if (!had.has(m.material)) { had.add(m.material); if (m.material.roughness > .1 && !m.material.transparent) work(m.material, U); }
    /** How far the side stands out at a spot. sd: -1 the driver's right, 1 the left. */
    g.userData.skin = (z, y, sd = -1, w = 0) => { const A = E.side[sd < 0 ? 0 : 1], f = (z, y) => { const a = Math.round((z - R[2][0]) / (R[2][1] - R[2][0]) * (W - 1)), b = Math.round((y - R[1][0]) / (R[1][1] - R[1][0]) * (H - 1)); return a < 0 || b < 0 || a >= W || b >= H ? 0 : A[b * W + a]; }; return Math.max(f(z, y), w ? f(z - w, y) : 0, w ? f(z + w, y) : 0); };
    for (const q of o.marks || []) { mark(g, ...q); if (q[4] !== 1) mark(g, q[0], q[1], q[2], q[3], 1, q[5]); } return E;
  }

  // ---------------------------------------------------------------- marks
  const inks = new Map(); function mark(g, words, z, y, h, sd = -1, col = '#cfd3d8') {
    const key = words + col; let t = inks.get(key); if (!t) { const c = document.createElement('canvas'), L = words.split('|'); c.width = 512; c.height = 64 * L.length; const q = c.getContext('2d'); q.fillStyle = col; q.textBaseline = 'middle'; L.forEach((s, i) => { q.font = `${i ? 600 : 800} ${i ? 34 : 50}px Inter,Arial,sans-serif`; q.fillText(s, 4, 34 + i * 64, 504); }); q.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 500; i++) { q.globalAlpha = .5; q.fillRect(i * 97 % 512, i * 61 % c.height, 1 + i % 3, 1 + i % 2); } t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; t.anisotropy = 8; t.userData = { r: 8 / L.length }; inks.set(key, t); }
    const w = h * t.userData.r, x = g.userData.skin(z + w / 2, y, sd, w * .45), m = new X.Mesh(new X.PlaneGeometry(w, h), new X.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, metalness: .3, roughness: .5, opacity: .72, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.rotation.y = sd < 0 ? -PI / 2 : PI / 2; m.position.set(sd * (x + .0003), y, z + w / 2); m.userData.raw = 1; m.renderOrder = 1; g.add(m);
  }

  // ---------------------------------------------------------------- what moves
  // port: the window the empty case leaves by: ahead, up, long, high (cm). knob: the handle that runs with the bolt: ahead, up, how far out it stands.
  const WORK = {
    sentry: { port: [3.7, 2.85, 9, 1.5], knob: [-3.4, 3.7, .9] }, wasp: { port: [6.1, 2.8, 5.6, 1.5], knob: [.2, 4.1, .8] }, gatekeeper: { port: [5.6, 2.3, 6.8, 2], pump: 8 }, longwatch: { port: [4, 2.9, 7, 1.4], turn: [-5.5, 2.8] },
    blackscale: { knob: [-3, .9, 1] }, frostfang: { knob: [-3, 0, 1] }, goldmane: { port: [-2, 1.2, 8, 1.2], knob: [-4.6, 2.4, 1] }, anvil: { port: [-1.5, 2.9, 8.6, 1.2], knob: [-4, .6, 1.4] }, dune: { port: [1.5, 3.4, 8.6, 1.4], knob: [9, 3.4, 1] }, emberdrum: { port: [2, 3.85, 7.6, 1.4], knob: [8, 3.8, 1] },
    bluejay: { port: [1, 3.1, 7.6, 1.2], knob: [-5, 3.1, 1] }, ghostline: { port: [3.5, .65, 6.6, 1.1], knob: [2, 2, 1] }, redkite: { port: [1.5, 1.75, 6.6, .95], knob: [12, 3.6, 1.2] }, pinewood: { port: [2, 3, 7.6, 1.1], turn: [-9, 2.8] }, thunderclap: {}, fourfold: { port: [1, 3.3, 5.6, 1.2], knob: [-3, 3.3, 1] }, doorman: { pump: 8 }, badger: { port: [.4, 4.2, 8, 1.5], knob: [4, 5.6, 1] }
  };
  /** How far out the side of a model is at a spot, before anything is drawn (metres). */
  function reach(g, z, y, sd) {
    let best = 0; const a = new X.Vector3(), b = new X.Vector3(), c = new X.Vector3(); g.updateMatrixWorld(true); const inv = new X.Matrix4().copy(g.matrixWorld).invert(), m4 = new X.Matrix4(); g.traverse((m) => { if (!m.isMesh || m.name === 'ray') return; const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count, at = (i, v) => v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m4); m4.multiplyMatrices(inv, m.matrixWorld); for (let i = 0; i < n; i += 3) { at(i, a); at(i + 1, b); at(i + 2, c); const d = (b.z - a.z) * (c.y - a.y) - (c.z - a.z) * (b.y - a.y); if (Math.abs(d) < 1e-12) continue; const u = ((z - a.z) * (c.y - a.y) - (c.z - a.z) * (y - a.y)) / d, v = ((b.z - a.z) * (y - a.y) - (z - a.z) * (b.y - a.y)) / d; if (u < 0 || v < 0 || u + v > 1) continue; best = Math.max(best, (a.x + (b.x - a.x) * u + (c.x - a.x) * v) * sd); } }); return best;
  }
  const std = (c, metal, rough, dim) => { const m = new X.MeshStandardMaterial({ color: c, metalness: metal, roughness: rough }); m.color.convertSRGBToLinear(); if (dim) m.color.multiplyScalar(.75); m.envMapIntensity = dim ? .7 : 1.1; return m; };
  /** Adds the moving parts to a model and returns what drives them. cd: seconds between two shots. */
  function works(g, id, cd, dim) {
    const w = WORK[id]; if (!w) return null; const steel = std(0x747a82, .95, .36, dim), dark = std(0x0a0a0c, .4, .8, dim), A = { t: 9, open: 0, pull: 0, hand: null, port: null, fire() { A.t = 0; }, tick }, add = (o, geo, m, x, y, z) => { const q = new X.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; o.add(q); return q; }; let bolt = null, len = 0, z0 = 0;
    if (w.port) { const [pz, py, l, h] = w.port.map((v) => v / 100), x = -Math.max(reach(g, pz - l / 2 - .004, py, -1), reach(g, pz + l / 2 + .004, py, -1), reach(g, pz, py, -1)); A.port = [x - .006, py, pz]; const o = new X.Group(); o.name = 'port'; add(o, new X.BoxGeometry(.0012, h, l), dark, x + .0002, py, pz); for (const s of [-1, 1]) { add(o, new X.BoxGeometry(.0022, .0011, l + .002), steel, x, py + s * (h / 2 + .0002), pz); add(o, new X.BoxGeometry(.0022, h + .002, .0011), steel, x, py, pz + s * (l / 2 + .0002)); } bolt = new X.Group(); bolt.name = 'bolt'; len = l - .001; z0 = pz - l / 2; bolt.position.set(x - .0003, py, z0); add(bolt, new X.BoxGeometry(.0016, h - .001, len), steel, 0, 0, len / 2); for (let i = 0; i < 4; i++) add(bolt, new X.BoxGeometry(.002, h * .8, .0009), dark, 0, 0, len * (.10 + i * .055)); add(bolt, new X.BoxGeometry(.0024, h * .16, len * .42), dark, 0, h * .22, len * .72); add(bolt, new X.CylinderGeometry(h * .13, h * .13, .0024, 10).rotateZ(PI / 2), dark, 0, -h * .2, len * .86); g.add(o, bolt); } else if (id === 'doorman') A.port = [-.024, .025, .06]; else { const z = .05, y = .01; A.port = [-reach(g, z, y, -1) - .006, y, z]; }
    if (w.turn) { const q = g.getObjectByName('turn'); if (q) q.position.y = w.turn[1] / 100; }
    let knob = null; if (w.knob) { const [kz, ky, out] = w.knob.map((v) => v / 100), x = -reach(g, kz, ky, -1); knob = new X.Group(); knob.name = 'knob'; knob.position.set(x, ky, kz); add(knob, new X.BoxGeometry(out, .0055, .010), steel, -out / 2 + .001, 0, 0); add(knob, new X.CylinderGeometry(.0042, .0042, .015, 12).rotateX(PI / 2), dark, -out, 0, .001); g.add(knob); }
    const pump = w.pump ? g.getObjectByName('pump') : null, turn = w.turn ? g.getObjectByName('turn') : null, T = Math.min(.62, cd * .55), stroke = Math.min(.085, cd * .75), kz = knob ? knob.position.z : 0;
    function tick(dt) {
      if (A.t > 3) return; A.t += dt; const t = A.t;
      if (pump) { const u = (t - .2) / T, k = smooth(u / .42) * (1 - smooth((u - .52) / .48)); A.pull = k * w.pump / 100; pump.position.z = -A.pull; A.open = k; }
      else if (turn) { const u = (t - .22) / Math.min(.8, cd * .68), up = smooth(u / .18) * (1 - smooth((u - .82) / .18)), k = smooth((u - .18) / .26) * (1 - smooth((u - .52) / .28)); turn.rotation.z = -up * .85; turn.position.z = -k * .065; A.open = k; const r = smooth(u / .12 + 1) * (1 - smooth((u - .92) / .2)); A.grab = u > -1 && u < 1.12 ? r : 0; }
      else A.open = t < stroke * .25 ? 1 : 1 - smooth((t - stroke * .25) / (stroke * .75));
      if (bolt) bolt.scale.z = Math.max(.06, 1 - A.open * .86); if (knob) knob.position.z = kz - A.open * .028;
    }
    A.turn = turn; return A;
  }
  // Words on the metal: the name, what it is, what it eats. [words, ahead, up, letter height, side, colour] in metres.
  const MARK = {
    sentry: [['SENTRY|RIFT ARMS CO.  CAL 5.8', .090, .0165, .0115], ['RA 004417', .016, .0065, .005, 1]], wasp: [['WASP|CAL 9 SHORT', -.07, .031, .013]], gatekeeper: [['GATEKEEPER|12 BORE  RIFT ARMS CO.', -.074, .033, .012, -1, '#26282c']], longwatch: [['LONGWATCH|CAL 8.6', .10, .034, .010]], anvil: [['ANVIL|BELT 7.6', -.095, -.012, .013]], dune: [['DUNE|CAL 5.8', .10, .036, .013, -1, '#3a2f1f']], emberdrum: [['EMBER DRUM|12 BORE', -.08, .008, .013]], ghostline: [['GHOSTLINE|CAL 5.8', .108, .012, .010]], redkite: [['RED KITE|CAL 12.7', .185, .013, .014, -1, '#f2e9ea']], pinewood: [['PINEWOOD|CAL 8.6', .195, .001, .010, -1, '#d5dcc4']], doorman: [['DOORMAN|12 BORE', -.085, .016, .014]], badger: [['BADGER|CAL 9', .150, .006, .013, -1, '#3a2f1f']], fourfold: [['FOURFOLD|4 x 40', -.075, .004, .012]], bluejay: [['BLUEJAY|CAL 7.6', -.30, .006, .015, -1, '#dfe8ff']]
  };
  /** The lamps of a photographer, for the turntable: a large one above, a warm and a cold one at the sides. */
  let lamps = null; function studio(R) {
    if (lamps) return lamps; const B = new X.Scene(); B.background = new X.Color(0x2a2d33); for (const [c, k, x, y, z, a, b] of [[0xffffff, 8, 0, 5, 1, 7, 1.6], [0xffd9b0, 5, -5, 2, 3, 1.4, 5], [0xa8c4ff, 5, 5, 1.5, 3, 1.4, 5], [0xffffff, 3, 0, 1.5, 6, 6, .5], [0xcfe0ff, 3, 0, -.5, 6, 7, .3]]) { const m = new X.Mesh(new X.PlaneGeometry(a, b), new X.MeshBasicMaterial({ color: new X.Color(c).multiplyScalar(k), side: X.DoubleSide, toneMapped: false })); m.position.set(x, y, z); m.lookAt(0, 0, 0); B.add(m); }
    const P = new X.PMREMGenerator(R); lamps = P.fromScene(B, .02).texture; P.dispose(); return lamps;
  }
  window.GUNWORK = { dirt, studio, finish, works, keep, MARK, clamp, smooth };
})();
