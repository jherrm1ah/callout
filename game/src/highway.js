// Highway Battle: alone against traffic on the desert speedway, 75 seconds. Squeeze past cars for points; quick ones
// in a row are worth more. Each rival has left a score to beat, and the next one waits behind it.
(() => {
  if (!window.MODES || !window.callout) return;
  const X = THREE, CO = window.callout, TIME = 75, COUNT = 30, MAX = 46, ROW = [-7.6, -2.55, 2.55, 7.6], LANES = ROW.slice(), MAP = 1, AHEAD = 430, BACK = 60;
  const TARGETS = [['ROURKE', 4000], ['COLE', 8000], ['HARLOW', 12000], ['BRANDT', 17000], ['MERCER', 23000]];
  const LINES = { ROURKE: 'That is my score up there. Try and touch it.', COLE: 'You think you can thread it better than me? Show me.', HARLOW: 'I have watched you drive in traffic. My score is safe.', BRANDT: 'My run was clean from start to end. Yours will not be.', MERCER: 'Nobody has beaten my highway run. You will not be the first.' };
  const st = (() => { try { const s = JSON.parse(load('apex-highway') || '{}'); return { best: +s.best || 0, beat: Math.max(0, Math.min(5, s.beat | 0)) }; } catch (e) { return { best: 0, beat: 0 }; } })();

  // ------------------------------------------------------------------ everyday cars (their bodies and paint are in street.js). l, w, h: metres; r: wheels; wz: axles
  const KINDS = [
    { n: 'saloon', l: 4.68, w: 1.86, h: 1.46, r: .335, wz: [-1.42, 1.44] },
    { n: 'hatchback', l: 4.12, w: 1.8, h: 1.52, r: .32, wz: [-1.28, 1.3] },
    { n: 'SUV', l: 4.78, w: 1.95, h: 1.78, r: .385, wz: [-1.44, 1.46] },
    { n: 'van', l: 5.24, w: 1.99, h: 2.24, r: .36, wz: [-1.7, 1.72] },
    { n: 'lorry', l: 8.6, w: 2.4, h: 3.3, r: .5, wz: [-3.1, -1.95, 3.1], nose: true, slow: true },
    { n: 'taxi', l: 4.68, w: 1.86, h: 1.46, r: .335, wz: [-1.42, 1.44], taxi: true },
    { n: 'bus', l: 11.4, w: 2.52, h: 3.1, r: .48, wz: [-3.4, 3.5], bus: true, slow: true }];
  const PAINT = [0xd7dade, 0xf1f2f2, 0x2b2f36, 0x8d949c, 0x14161a, 0x243b63, 0x7d1b1b, 0x3c5a48, 0xb59b6a, 0x4d6f94];
  let fleet = null, cars = [], q = null, city = false, M = null, meP = 0, hold = false, shut = -1, wall = null;       // shut: a lane kept clear (the getaway truck's); wall: a checkpoint nobody drives through
  const NIGHT = { value: 0 }, BLINK = { value: 0 };
  const PI = Math.PI, soft = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return new X.CanvasTexture(c); };
  function build() {
    const mat = STREET.paint(NIGHT, BLINK, KINDS), many = (k, i, far) => { const o = new X.InstancedMesh(STREET.shape(k, i, MAX, far), mat, MAX); o.frustumCulled = false; o.count = 0; o.castShadow = true; o.instanceColor = new X.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); return o; };
    const root = new X.Group(); fleet = { root, kinds: KINDS.map((k, i) => many(k, i, false)), far: KINDS.map((k, i) => many(k, i, true)) }; root.add(...fleet.kinds, ...fleet.far);      // those further off have fewer points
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
    if (!fleet || !fleet.root.visible) return; const n = KINDS.map(() => 0), n2 = KINDS.map(() => 0), night = tm === 2, G = fleet.glow.geometry.attributes, cp = cam.position; const blob = night || !sun.castShadow; let gn = 0, pn = 0, un = 0; NIGHT.value = night ? 1 : tm === 1 ? .5 : 0; BLINK.value = performance.now() % 700 < 370 ? 1 : 0;
    const A = alley(); for (const c of list) if (c.on) { const p = L0 + c.p, i = wrap(p), j = wrap(p + 1), f = p - Math.floor(p), Pi = roadP(A, i), Pj = roadP(A, j), dx = roadD(A, i).x, dz = roadD(A, i).z, off = (Pi.x + dz * c.off - cp.x) ** 2 + (Pi.z - dx * c.off - cp.z) ** 2 > 2500, o = (off ? fleet.far : fleet.kinds)[c.k], U = off ? n2 : n, id = U[c.k]; if (!o || id >= MAX || Math.abs(c.p - me) * m1() > AHEAD) continue; U[c.k]++;
      const ry = Math.atan2(dx, dz) + Math.atan2(c.vy, Math.max(8, c.v)) + (c.rot || 0), rx = -Math.atan((Pj.y - Pi.y) * N / len), k = KINDS[c.k], L = k.l / 2;
      q.scale.set(1, 1, 1); q.position.set(Pi.x + (Pj.x - Pi.x) * f + dz * c.off, Pi.y + (Pj.y - Pi.y) * f, Pi.z + (Pj.z - Pi.z) * f - dx * c.off); q.rotation.set(rx + (c.br || 0) * .008, ry, (c.rv || 0) * .03); q.updateMatrix(); o.setMatrixAt(id, q.matrix); o.setColorAt(id, col.setHex(c.col).convertSRGBToLinear()); o.geometry.attributes.iL.setXYZ(id, c.br || 0, c.haz > 0 ? 2 : c.blink > 0 ? Math.sign(c.to - c.lane) || 1 : 0, (c.p * m1() / k.r) % (2 * PI));
      if (blob && un < MAX) { q.position.y += .03; q.rotation.set(rx, ry, 0); q.scale.set(k.w * 1.32, 1, k.l * 1.12); q.updateMatrix(); fleet.under.setMatrixAt(un++, q.matrix); q.position.y -= .03; }
      if (!night) continue; const sx = Math.cos(ry), sz = -Math.sin(ry), fx = Math.sin(ry), fz = Math.cos(ry), x0 = q.position.x, y0 = q.position.y, z0 = q.position.z, ax = cp.x - x0, az = cp.z - z0, dist = Math.hypot(ax, az) || 1, see = (ax * fx + az * fz) / dist;      // see: 1 in front of the car, -1 behind it
      if (gn < MAX * 2 - 1) { const front = see > 0, u = Math.min(1, Math.max(0, Math.abs(see) * 1.5 - .3)) * (front ? 1.25 : .38 + (c.br || 0) * .9) * Math.min(1, .25 + dist / 45), a = (front ? L + .1 : -L - .14), y = y0 + (k.nose || k.bus ? .9 : front ? .7 : .85), w = k.w * .39, H = front ? HEAD : TAIL; for (const s of [-1, 1]) { G.position.setXYZ(gn, x0 + sx * s * w + fx * a, y, z0 + sz * s * w + fz * a); G.color.setXYZ(gn++, H[0] * u, H[1] * u, H[2] * u); } }
      if (dist < 170 && pn < MAX * 2 - 1) { q.position.set(x0 + fx * (L + 6.2), y0 + .035, z0 + fz * (L + 6.2)); q.rotation.set(rx, ry, 0); q.scale.set(4.6, 1, 13); q.updateMatrix(); fleet.pool.setMatrixAt(pn, q.matrix); fleet.pool.setColorAt(pn++, col.setRGB(.34, .29, .2)); q.position.set(x0 - fx * (L + 1.5), y0 + .035, z0 - fz * (L + 1.5)); q.rotation.y = ry + PI; q.scale.set(3.2, 1, 4.6); q.updateMatrix(); fleet.pool.setMatrixAt(pn, q.matrix); const b = .1 + (c.br || 0) * .32; fleet.pool.setColorAt(pn++, col.setRGB(b, b * .05, b * .03)); }
    }
    fleet.under.count = un; fleet.under.visible = un > 0; if (un) fleet.under.instanceMatrix.needsUpdate = true;
    for (const [M2, U] of [[fleet.kinds, n], [fleet.far, n2]]) M2.forEach((o, k) => { o.castShadow = !blob; o.count = U[k]; o.visible = U[k] > 0; if (U[k]) o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = o.geometry.attributes.iL.needsUpdate = true; });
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
      if (!road.told && time > .4) { road.told = true; MODES.say('OPEN ROAD', '', '#fff', 2600); }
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
  MODES.extra.push(() => ['Highway Battle', TARGETS[st.beat] ? `Beat ${CO.full(TARGETS[st.beat][0])}: ${TARGETS[st.beat][1].toLocaleString()} points.` : `Your best: ${st.best.toLocaleString()}.`, '75 SECONDS  |  TRAFFIC', () => !MODES.busy() && COVER.start('Highway Battle', () => MODES.start(DEF))]);
  window.highway = { kit, road, start: () => MODES.start(DEF), get state() { return M; }, get cars() { return cars; }, st, TARGETS };
})();
