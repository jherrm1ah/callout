// A car in the water, for the eye and the ear: what its nose throws up when it goes in, the two waves it pushes aside, the white trail behind it, what drips off when it is out again, and the rush
// of it. How the water slows it is in shared/wade.js. Two draw calls of its own, and none while nobody is in the water.
// Exposes window.WADING {tick(dt, match, me, speed, eye), burst(x, z, size, sx, sz), foam(...), spray(...), stop()}.
(() => {
  if (!window.THREE || !window.WADE || !window.RIFTWORLD) return;
  const R = Math.random, IN = new Map(), FAR = 190; let run = null, loud = 0;
  // ---- what it is drawn with: foam that lies on the water, and spray that flies up and falls back
  const X = window.THREE, NF = 420, NS = 520, foams = [], sprays = []; let kit = null;
  /** Torn white lace for the foam, a cloud of single drops for the spray. */
  function pic(n, f) { const e = document.createElement('canvas'); e.width = e.height = n; const g = e.getContext('2d'); f(g, n); const t = new X.CanvasTexture(e); t.generateMipmaps = true; return t; }
  const lace = () => pic(128, (g, n) => {
    const d = g.createImageData(n, n), P = Array.from({ length: 90 }, () => [R() * n, R() * n, .5 + R()]), W = RIFTWORLD.fbm, o = R() * 90; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const X1 = x + (W(x * .05 + o, y * .05, 3) - .5) * 34, Y1 = y + (W(x * .05, y * .05 + o + 40, 3) - .5) * 34; let a = 1e9, b = 1e9; for (const [u, v, w] of P) { const k = Math.hypot(X1 - u, Y1 - v) * w; if (k < a) { b = a; a = k; } else if (k < b) b = k; }
      const r = Math.hypot(x - n / 2, y - n / 2) / (n / 2), edge = Math.max(0, 1 - r * r), m = W(x * .07 + o, y * .07 + 9, 3), net = Math.max(0, 1 - (b - a) / (1.2 + 5 * m)), k = Math.min(1, net * (.15 + 1.1 * m) + Math.max(0, m - .42) * 2.1) * Math.min(1, edge * 1.7), i = (y * n + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = 255 * k;
    } g.putImageData(d, 0, 0);
  });
  const drops = () => pic(64, (g, n) => { for (let k = 0; k < 120; k++) { const a = R() * 6.283, r = Math.sqrt(R()) * n * .44, w = .5 + R() * R() * 2.3; g.fillStyle = `rgba(255,255,255,${(.35 + R() * .65) * (1 - r / n)})`; g.beginPath(); g.arc(n / 2 + Math.sin(a) * r, n / 2 + Math.cos(a) * r, w, 0, 7); g.fill(); } const f = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); f.addColorStop(0, '#ffffff66'); f.addColorStop(1, '#fff0'); g.fillStyle = f; g.fillRect(0, 0, n, n); });
  function sheet(n, map, flat) {
    const o = new X.PlaneGeometry(1, 1), q = new X.InstancedBufferGeometry(), a = new X.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(X.DynamicDrawUsage), b = new X.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(X.DynamicDrawUsage); q.setIndex(o.index); q.setAttribute('position', o.attributes.position); q.setAttribute('uv', o.attributes.uv); q.setAttribute('aP', a); q.setAttribute('aQ', b); q.instanceCount = 0;
    const m = new X.Mesh(q, new X.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { m: { value: map }, tint: { value: new X.Color(.74, .76, .73) } }, vertexShader: `attribute vec4 aP;attribute vec2 aQ;varying vec2 q;varying float k;void main(){q=uv;k=aQ.y;float s=sin(aQ.x),c=cos(aQ.x);vec2 o=mat2(c,s,-s,c)*position.xy*aP.w;${flat ? 'gl_Position=projectionMatrix*viewMatrix*vec4(aP.xyz+vec3(o.x,0.,o.y),1.);' : 'vec4 p=viewMatrix*vec4(aP.xyz,1.);p.xy+=o;gl_Position=projectionMatrix*p;'}}`, fragmentShader: 'uniform sampler2D m;uniform vec3 tint;varying vec2 q;varying float k;void main(){gl_FragColor=vec4(tint,texture2D(m,q).a*k);}', side: X.DoubleSide }));
    m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = flat ? 3 : 4; m.visible = false; S.add(m); return { m, q, a, b };
  }
  /** A patch of foam on the water: from a to b metres wide in `life` seconds, k how white. */
  function foam(x, z, a, b, life, vx = 0, vz = 0, k = .8) { if (foams.length >= NF) foams.shift(); foams.push({ x, z, a, b, d: life, t: 0, vx, vz, k, r: R() * 6.283 }); }
  function spray(x, y, z, vx, vy, vz, a, b, life, k = .8) { if (sprays.length >= NS) sprays.shift(); sprays.push({ x, y, z, vx, vy, vz, a, b, d: life, t: 0, k, r: R() * 6.283 }); }
  function draw(dt) {
    if (!kit) { if (!foams.length && !sprays.length) return; kit = { f: sheet(NF, lace(), true), s: sheet(NS, drops(), false) }; }
    const put = (L, o, step) => { let n = 0; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t >= p.d || step(p)) L.splice(i, 1); } for (const p of L) { const u = p.t / p.d; o.a.setXYZW(n, p.x, p.y, p.z, p.a + (p.b - p.a) * Math.sqrt(u)); o.b.setXY(n++, p.r, p.k * (1 - u) * Math.min(1, u * 9 + .25)); } o.q.instanceCount = n; o.m.visible = n > 0; if (n) o.a.needsUpdate = o.b.needsUpdate = true; };
    const f = Math.exp(-1.6 * dt); put(foams, kit.f, (p) => { p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= f; p.vz *= f; p.y = .045; return false; }); put(sprays, kit.s, (p) => { p.vy -= 9.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; return p.y < -.05 && p.vy < 0; });
  }
  /** A splash: a crown of drops, and the ring of foam it leaves. (sx, sz): which way it is thrown, m/s. */
  function burst(x, z, size, sx = 0, sz = 0) {
    for (let i = 0; i < 14 + size * 16; i++) { const a = R() * 6.283, e = (.6 + R() * 1.9) * size, w = .25 + R() * .55; spray(x + Math.sin(a) * size * .7, .05, z + Math.cos(a) * size * .7, Math.sin(a) * e + sx * w, (1.8 + R() * 3.2) * Math.sqrt(size), Math.cos(a) * e + sz * w, .25 * size, (.8 + R() * .8) * size, .6 + R() * .6, .75); }
    for (let i = 0; i < 7; i++) { const a = R() * 6.283; foam(x + Math.sin(a) * size, z + Math.cos(a) * size, size, size * (2.6 + R()), 1.6 + R(), Math.sin(a) * size + sx * .3, Math.cos(a) * size + sz * .3, .8); }
  }
  /** One car: d deep, as fast as v, nose towards h. */
  function wake(dt, c, h, v, d, near) {
    const q = IN.get(c.id) || { d: 0, t: 0, w: 0, drip: 0 }, s = Math.sin(h), k = Math.cos(h), sp = Math.abs(v), e = Math.sign(v) || 1; IN.set(c.id, q); const at = (u, f) => [c.x + k * u + s * f, c.z - s * u + k * f];
    if (d > .12 && q.d <= .12 && sp > 2) { const [x, z] = at(0, 2.1 * e), n = Math.min(2.2, .5 + sp * .09); burst(x, z, n, s * v * .5, k * v * .5); if (near && window.GUN) GUN.own('plop', Math.min(.9, .3 + sp * .03), .55); }
    if (d > .06) {
      q.drip = 2.5; const wide = Math.min(1, sp / 7) * Math.min(1, d / .5); q.t = Math.max(-.15, q.t - dt); q.w = Math.max(-.2, q.w - dt);
      // the bow wave leaves the two front corners to the side, and the spray with it
      for (let m = 0; q.t <= 0 && m < 4; m++) { q.t += .045; if (sp <= .7) continue; for (const o of [-1, 1]) { const [x, z] = at(o * (.8 + R() * .25), (1.6 + R() * .7) * e), a = .8 + sp * .22; foam(x, z, .5, 1.3 + wide * 1.5, 1.2 + R() * .9, k * o * a + s * v * .3, -s * o * a + k * v * .3, .45 + .45 * wide); for (let n = 0; n < 1 + wide * 3; n++) { const b = v * (.5 + R() * .3); spray(x, .03, z, k * o * a * (.7 + R()) + s * b, (.5 + R() * 1.1) * (.5 + sp * .2), -s * o * a * (.7 + R()) + k * b, .18, .45 + wide * .6, .5 + R() * .3, .35 + .45 * wide); } } }
      // and behind it the water closes
      for (let m = 0; q.w <= 0 && m < 3; m++) { q.w += .08; if (sp <= .5) continue; const [x, z] = at((R() - .5) * 1.5, -2.2 * e); foam(x, z, 1.1, 2.2 + R() * 1.2, 2 + R() * 1.4, (R() - .5) * .5, (R() - .5) * .5, .35 + .4 * wide); }
      if (sp <= .7 && R() < dt * 2) foam(c.x, c.z, 3.4, 5.2, 2.4, 0, 0, .22);      // standing in it: a ring now and then
    } else if (q.drip > 0 && !c.air) { q.drip -= dt; if (R() < dt * 26) { const [x, z] = at((R() - .5) * 1.7, (R() - .5) * 3.8); sprays.length < NS && sprays.push({ x, y: c.y + .36, z, vx: s * v * .6, vy: -.6, vz: k * v * .6, a: .12, b: .3, d: .26, t: 0, k: .5, r: R() * 6 }); } }
    q.d = d;
  }
  /** The rush of it past the doors: 0 to 1. */
  function sound(level, sp) {
    if (typeof snd === 'undefined' || !snd || typeof A === 'undefined' || !A) return; if (!run) { if (!(level > .01)) return; const n = A.sampleRate | 0, len = n * 3, b = A.createBuffer(1, len, n), d = b.getChannelData(0); let lo = 0, mi = 0, g = 0; for (let i = 0; i < len; i++) { const w = R() * 2 - 1; if (i % 700 === 0) g = .55 + R() * .45; lo += (w - lo) * .05; mi += ((w - lo) * g - mi) * .22; d[i] = lo * 1.5 + mi * .8; } for (let i = 0; i < 2000; i++) { const k = i / 2000; d[i] = d[i] * k + d[len - 2000 + i] * (1 - k); }
      const s = A.createBufferSource(), f = A.createBiquadFilter(), v = A.createGain(); s.buffer = b; s.loop = true; s.loopEnd = (len - 2000) / n; f.type = 'lowpass'; f.frequency.value = 700; v.gain.value = 0; s.connect(f); f.connect(v); v.connect(snd.out); s.start(); run = { s, f, v }; }
    run.v.gain.setTargetAtTime(Math.min(.42, level * .42), A.currentTime, .12); run.f.frequency.setTargetAtTime(420 + sp * 190, A.currentTime, .12); if (level <= 0) { const q = run; run = null; q.v.gain.setTargetAtTime(0, A.currentTime, .15); try { q.s.stop(A.currentTime + .9); } catch (e) {} }
  }
  function tick(dt, M, me, v, eye) {
    if (!dt) return; let to = 0; for (const c of M.cars) {
      const own = c === me; if (c.state !== 'live' && c.state !== 'down' || c.foot > 0 || c.inRig >= 0) { IN.delete(c.id); continue; } const q = IN.get(c.id); if (c.y > 1.2 && !(q && q.drip > 0)) continue; if (!own && Math.hypot(c.x - eye.x, c.z - eye.z) > FAR) continue;
      const d = WADE.depth(M.w.height(c.x, c.z), c.y), e = own ? v : c.v; wake(dt, c, c.h, e, d, own); if (own && d > .06) to = Math.min(1, d * 1.6) * Math.min(1, .12 + Math.abs(e) / 7);
    } draw(dt); loud += (to - loud) * Math.min(1, dt * 6); sound(M.over || loud < .004 ? 0 : loud, Math.abs(v));
  }
  window.WADING = { tick, burst, foam, spray, stop() { IN.clear(); foams.length = sprays.length = 0; if (kit) { for (const o of [kit.f, kit.s]) { S.remove(o.m); o.q.dispose(); o.m.material.uniforms.m.value.dispose(); o.m.material.dispose(); } kit = null; } loud = 0; sound(0, 0); } };
})();
