// Crashes. Every car is a box with a weight and a turning weight, moving over the ground. When two boxes touch, the
// push between them goes through the point where they meet: a hit behind the middle spins a car, a square one shoves it,
// a heavy car moves a light one. Whoever drives into somebody keeps control; the car that was hit slides, spins, hops or
// rolls over, and after a full hit it stands there wrecked for a while and is slower and smoking for the rest of the race. Bodywork gives way where it was hit, pieces fly off, and the noise is worked out from steel and glass.
// The boxes and the push are in shared/contact.js. The arena (stadium.js) uses the same ones for its fighters.
// Exposes window.CRASH {touch, solve, fx, kick, dent, repair, mass, loose}.
(() => {
  if (typeof race !== 'function' || typeof bots === 'undefined' || typeof THREE === 'undefined') return;
  const X = THREE, HS = .95, PI = Math.PI, clamp = (n, a, b) => Math.max(a, Math.min(b, n)), ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), now = () => performance.now();
  const fewer = matchMedia('(pointer:coarse)').matches;

  const { touch, solve, struck, ram, harm, WRECK } = window.CONTACT;
  const kg = new Map(); const mass = (id) => (BASE[id] || { m: 1550 }).m;
  function weigh(b) { if (b.car) return mass(b.car); if (!kg.has(b)) { let id = ''; try { id = CALLOUT_RIVALS.who((names[ALL.indexOf(b)] || '').toUpperCase()).car; } catch (e) {} kg.set(b, mass(id)); } return kg.get(b); }

  // ------------------------------------------------------------------ pieces, sparks, smoke, noise
  const NP = fewer ? 26 : 48, bits = [], q0 = new X.Object3D(), col = new X.Color();
  const shard = new X.InstancedMesh(new X.TetrahedronGeometry(.11, 0).scale(1, .35, 1.5), new X.MeshStandardMaterial({ roughness: .4, metalness: .35, side: X.DoubleSide }), NP);
  shard.instanceColor = new X.InstancedBufferAttribute(new Float32Array(NP * 3).fill(1), 3); shard.frustumCulled = false; shard.count = 0; shard.visible = false; shard.name = 'debris'; S.add(shard);
  function piece(x0, y0, z0, vx, vy, vz, hue, g) { if (bits.length >= NP) bits.shift(); bits.push({ x: x0, y: y0, z: z0, vx, vy, vz, a: Math.random() * 6, b: Math.random() * 6, w: 8 + Math.random() * 16, s: .5 + Math.random() * 1.2, t: 1.3 + Math.random() * .9, hue, g }); }
  function fly(dt) {
    if (!bits.length) { if (shard.visible) { shard.visible = false; shard.count = 0; } return; }
    for (let i = bits.length - 1; i >= 0; i--) { const p = bits[i]; p.t -= dt; if (p.t <= 0) { bits.splice(i, 1); continue; } p.vy -= 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.w * dt; if (p.y < p.g) { p.y = p.g; p.vy *= -.36; p.vx *= .62; p.vz *= .62; p.w *= .5; } }
    bits.forEach((p, i) => { q0.position.set(p.x, p.y, p.z); q0.rotation.set(p.a, p.b, p.a * .6); q0.scale.setScalar(p.s * Math.min(1, p.t * 3)); q0.updateMatrix(); shard.setMatrixAt(i, q0.matrix); shard.setColorAt(i, col.setHex(p.hue)); });
    shard.count = bits.length; shard.visible = true; shard.instanceMatrix.needsUpdate = shard.instanceColor.needsUpdate = true;
  }
  const puff = (x0, y0, z0, s, dark) => { try { const p = puffs[pi++ % puffs.length]; p.position.set(x0, y0, z0); p.scale.setScalar(s); p.material.opacity = .7; p.material.color.setScalar(dark ? .12 : tm === 2 ? .4 : 1); } catch (e) {} };
  let loudT = 0;
  function noise1(k, x0, z0) {                                              // k: 0 a touch, 1 as bad as it gets
    const T = now(); if (T - loudT < 70) return; loudT = T; const far = Math.hypot(x0 - x, z0 - z), near = clamp(1.15 - far / 90, 0, 1); if (!near) return;
    try { if (k < .22) { if (snd) snd.thud(clamp(k * 2.4, .12, .6) * near); return; } GUN.own('crunch', clamp(.3 + k * .75, 0, 1) * near, 1.18 - k * .38); if (k > .55) GUN.own('slam', k * .5 * near, .8); } catch (e) {}
  }
  /** What a hit looks and sounds like: at (x, y, z), pushing along (nx, nz), `k` from 0 to 1, with the speed both cars share. */
  function fx(x0, y0, z0, nx, nz, k, vx = 0, vz = 0, hue = 0x8d9096) {
    noise1(k, x0, z0); if (k < .1) return; const n = Math.round((fewer ? 5 : 8) + k * (fewer ? 9 : 18)), g = y0 - .55;
    for (let i = 0; i < n; i++) { const p = sparks[si++ % sparks.length], a = Math.random() * 2 * PI, r = 2 + Math.random() * 7 * (.4 + k); p.position.set(x0 + (Math.random() - .5) * .5, y0 + (Math.random() - .5) * .4, z0 + (Math.random() - .5) * .5); p.userData = { x: Math.cos(a) * r + vx * .7, y: 1.5 + Math.random() * 4.5 * (.5 + k), z: Math.sin(a) * r + vz * .7, t: .25 + Math.random() * .4 }; }
    if (k < .3) return; const m = Math.round((k - .2) * NP * .55); for (let i = 0; i < m; i++) { const s = Math.random() < .5 ? -1 : 1, r = 1 + Math.random() * 5; piece(x0, y0 + Math.random() * .3, z0, vx * .8 - nz * s * r + (Math.random() - .5) * 4, 2 + Math.random() * 4 * (.6 + k), vz * .8 + nx * s * r + (Math.random() - .5) * 4, [hue, hue, 0x17191c, 0x17191c, 0xdfe9f2][Math.random() * 5 | 0], g); }
    for (let i = 0; i < 2 + k * 4; i++) puff(x0 + (Math.random() - .5) * 1.4, y0 - .2, z0 + (Math.random() - .5) * 1.4, .8 + Math.random() * 1.2, false);
  }

  // ------------------------------------------------------------------ bodywork that gives way
  // The car keeps its own bent copy of each panel that was hit, until the next race.
  const bent = new Map(), V = new X.Vector3(), W3 = new X.Vector3(), Mi = new X.Matrix4(), M1 = new X.Matrix4(), LIM = fewer ? 3 : 5;
  const inRoot = (o, root) => { M1.identity(); for (let q = o; q && q !== root; q = q.parent) { q.updateMatrix(); M1.premultiply(q.matrix); } return M1; };
  const skip = (o, root, ws) => { for (let q = o; q && q !== root; q = q.parent) if (/^(gearkit|cargun|myth.*)$/.test(q.name) || ws.includes(q) || !q.visible) return true; return false; };
  // Metal folds rather than flows: ridges with a sharp top, running across each other.
  const fold = (u) => 1 - Math.abs(Math.sin(u)), crease = (a, b, c) => .5 + .42 * fold(a * 6.3 + b * 2.7 + c * 1.9) + .3 * fold(b * 7.1 - c * 5.2 - a * 2.3) + .14 * fold(c * 13 + a * 9);
  /** A panel's points as plain numbers: the car's own file packs some of them tightly. */
  function plain(t) { const n = t.count, k = t.itemSize, o = new Float32Array(n * k), q = t.normalized ? { Int16Array: 32767, Int8Array: 127, Uint16Array: 65535, Uint8Array: 255 }[(t.array || t.data.array).constructor.name] || 1 : 1; for (let i = 0; i < n; i++) { o[i * k] = t.getX(i) / q; o[i * k + 1] = t.getY(i) / q; if (k > 2) o[i * k + 2] = t.getZ(i) / q; } return new X.BufferAttribute(o, k); }
  function press(g, px, py, pz, dx, dy, dz, depth, R0) {
    const p = g.attributes.position, n = g.attributes.normal, P0 = p.array, N0 = n && n.array, R2 = R0 * R0, e = R0 * .025;
    // What lies behind a panel moves almost as far as the panel, so nothing inside comes through it: the depth depends on
    // how far a point is from the line of the blow, and only slowly on how far in it is.
    const deep = (a, b, c) => { const ux = a - px, uy = b - py, uz = c - pz, t = ux * dx + uy * dy + uz * dz, r = (ux * ux + uy * uy + uz * uz - t * t) / R2; if (r >= 1) return 0; const u = 1 - r, q = 1 - Math.max(0, t / R0 + .15) * .62; if (q <= 0) return 0; return depth * u * u * (1.5 - .5 * u) * Math.min(1, q) * crease((a - dx * t) / R0, (b - dy * t) / R0, (c - dz * t) / R0); };
    let any = false;
    for (let i = 0; i < p.count; i++) {
      const j = i * 3, a = P0[j], b = P0[j + 1], c = P0[j + 2], s = deep(a, b, c); if (!s) continue; any = true;
      if (N0) { const gx = (deep(a + e, b, c) - s) / e, gy = (deep(a, b + e, c) - s) / e, gz = (deep(a, b, c + e) - s) / e, k = (dx * N0[j] + dy * N0[j + 1] + dz * N0[j + 2]) / Math.max(.35, 1 + dx * gx + dy * gy + dz * gz), nx = N0[j] - gx * k, ny = N0[j + 1] - gy * k, nz = N0[j + 2] - gz * k, l = Math.hypot(nx, ny, nz) || 1; N0[j] = nx / l; N0[j + 1] = ny / l; N0[j + 2] = nz / l; }
      P0[j] = a + dx * s; P0[j + 1] = b + dy * s; P0[j + 2] = c + dz * s;
    }
    if (any) { p.needsUpdate = true; if (n) n.needsUpdate = true; }
  }
  /** Pushes a car's body in at (px, pz) in its own space, toward (dx, dz), `depth` metres deep. A panel at a time, a few thousandths of a second a frame. */
  const todo = [];
  function dent(root, ws, px, pz, dx, dz, depth) {
    const B = bent.get(root) || { n: 0, L: [] }; if (B.n >= LIM) return; B.n++; bent.set(root, B); if (B.key == null) B.key = window.smooth && smooth.joined ? smooth.joined(root) : '';
    root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.userData.far && !o.userData.live && !Array.isArray(o.material) && o.geometry.attributes.position && !/^(Interior|Dash|Floor)/.test(o.material.name || '')) todo.push([o, root, ws, px, pz, dx, dz, depth, B]); });
  }
  function dent1([o, root, ws, px, pz, dx, dz, depth, B]) {
    if (bent.get(root) !== B || !o.parent || skip(o.parent, root, ws)) return; const J = o.userData.joined, g = J ? o.geometry : o.userData.full || o.geometry, M = inRoot(o, root), sc = M.getMaxScaleOnAxis(), R0 = 1.05; if (!g.boundingSphere) g.computeBoundingSphere();
    V.copy(g.boundingSphere.center).applyMatrix4(M); if (Math.hypot(V.x - px, V.y - .55, V.z - pz) > g.boundingSphere.radius * sc + R0) return;
    Mi.copy(M).invert(); V.set(px, .55, pz).applyMatrix4(Mi); W3.set(dx, .05, dz).transformDirection(Mi); let own = g;
    if (!J && !g.userData.dent) {
      own = new X.BufferGeometry(); for (const k in g.attributes) own.setAttribute(k, k === 'position' || k === 'normal' ? plain(g.attributes[k]) : g.attributes[k]); if (g.index) own.setIndex(g.index); own.boundingSphere = g.boundingSphere; own.userData = { dent: 1, of: g.id };
      B.L.push({ o, was: o.geometry, full: o.userData.full, own }); if (window.smooth && smooth.swap) smooth.swap(g, own); if (o.userData.full) o.userData.full = own; o.geometry = own;
    }
    press(own, V.x, V.y, V.z, W3.x, W3.y, W3.z, depth / sc, R0 / sc);
  }
  function work() { const t0 = now(); while (todo.length && now() - t0 < 3) dent1(todo.shift()); if (!todo.length) for (const [r, B] of bent) if (B.key != null) { if (window.smooth && smooth.dented) smooth.dented(r, B.key); B.key = null; } }
  /** Straight again. The shared parts of a panel's data are not thrown away with the bent copy. */
  function repair(root) {
    for (const [r, B] of bent) { if (root && r !== root) continue; bent.delete(r); for (const e of B.L) { if (e.o.geometry === e.own || e.o.userData.full === e.own) { e.o.geometry = e.full || e.was; e.o.userData.full = e.full; } for (const k in e.own.attributes) if (k !== 'position' && k !== 'normal') e.own.deleteAttribute(k); e.own.setIndex(null); e.own.dispose(); if (window.smooth && smooth.forget) smooth.forget(e.own); } if (window.smooth && smooth.rejoin) smooth.rejoin(r); }
  }
  /** A dent from a hit in the world: the car's middle, heading, where it was hit and which way it was pushed. */
  function dentAt(root, ws, bx, bz, bh, c, sx, sz, k) { if (k < .26) return; const s = Math.sin(bh), o = Math.cos(bh), rx = c.x - bx, rz = c.z - bz; dent(root, ws, clamp(rx * o - rz * s, -HS, HS), clamp(rx * s + rz * o, -2.25, 2.25), sx * o - sz * s, sx * s + sz * o, .07 + .22 * k); }

  // ------------------------------------------------------------------ the underside, seen only when a car goes over
  let underG = null; const floors = [];
  function under() {
    if (underG) return underG; const P0 = [], N0 = [], C0 = [], add = (g, c) => { g = g.toNonIndexed(); const n = g.attributes.position.count; P0.push(...g.attributes.position.array); N0.push(...g.attributes.normal.array); for (let i = 0; i < n; i++) C0.push(...c); }, box = (w, t, l, x0, y0, z0, c) => add(new X.BoxGeometry(w, t, l).translate(x0, y0, z0), c), D0 = [.028, .03, .034], M0 = [.12, .125, .13], S0 = [.42, .43, .45];
    box(1.62, .05, 2.5, 0, .19, 0, D0); box(1.0, .05, 1.0, 0, .2, 1.7, D0); box(1.0, .05, .95, 0, .22, -1.7, D0); box(.34, .06, 2.7, 0, .16, -.1, M0); for (const s of [-1, 1]) { box(.09, .05, 2.4, s * .74, .16, 0, M0); add(new X.CylinderGeometry(.05, .05, 2.3, 8).rotateX(PI / 2).translate(s * .1, .13, -.9), S0); box(.62, .05, .09, s * .45, .2, 1.38, M0); box(.62, .05, .09, s * .45, .2, -1.36, M0); }
    add(new X.CylinderGeometry(.15, .15, .5, 12).rotateX(PI / 2).translate(0, .16, .1), S0); add(new X.CylinderGeometry(.19, .19, .8, 12).rotateZ(PI / 2).translate(0, .2, -1.75), S0); for (let k = -3; k <= 3; k++) box(.03, .1, .5, k * .15, .17, -2.0, M0);
    underG = new X.BufferGeometry(); underG.setAttribute('position', new X.Float32BufferAttribute(P0, 3)); underG.setAttribute('normal', new X.Float32BufferAttribute(N0, 3)); underG.setAttribute('color', new X.Float32BufferAttribute(C0, 3)); return underG;
  }
  function floor(b, on) {
    let m = floors.find((q) => q.parent === b.g); if (!on) { if (m) b.g.remove(m); return; } if (m) return; m = floors.find((q) => !q.parent);
    if (!m) { if (floors.length > 5) return; m = new X.Mesh(under(), new X.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .5, side: X.DoubleSide })); m.name = 'underside'; m.userData.live = true; floors.push(m); } b.g.add(m);
  }

  // ------------------------------------------------------------------ a rival that has been hit
  const ME = { w: 0, loose: 0 }, pair = new Map(), st = (b) => b.crash || (b.crash = { w: 0, yaw: 0, lv: 0, t: 0, cap: 0, y: 0, vy: 0, rl: 0, rr: 0, pt: 0, pr: 0, flip: 0, dir: 1, smoke: 0, on: false });
  const clean = (b) => { b.crash = null; b.harm = 0; floor(b, false); };
  const OUT = 2.2, SLOW = .17;                                              // about how many seconds a wreck stands still, and how much speed a ruined car has lost
  const hue = (b) => { if (b.hueAt !== b.g.children.length) { b.hueAt = b.g.children.length; b.hue = 0x8d9096; b.g.traverse((o) => { if (o.isMesh && o.material && o.material.color && /^Paint/.test(o.material.name || '')) b.hue = o.material.color.getHex(); }); } return b.hue; };
  /** Moves one rival through its slide and lays the lean, spin and hop over where the road loop put it. */
  function slide1(b, dt) {
    const c = b.crash, i = wrap(L0 + b.p), wall = HW - .95; if (!c || !c.on) return; const T = b.net ? 0 : 1, wreck = c.out > 0;
    c.t -= dt; if (wreck) { c.fly -= dt; c.out -= b.v > 3 ? dt * .12 : dt; c.t = Math.max(c.t, .1); c.smoke = Math.max(c.smoke, .3); } const s = Math.cos(c.yaw) < 0 ? 1 : Math.abs(Math.sin(c.yaw)), sp = clamp(b.v / 18, .15, 1);
    if (T) {
      if (c.t > 0) { c.cap = Math.max(0, c.cap + (c.flip ? -9 : wreck ? c.fly > 0 ? -3 : -15 - 6 * s : 6.5 - 13 * s) * dt); b.v = Math.min(b.v, c.cap); if (b.rc) b.rc.vy *= Math.exp(-4 * dt); }
      b.off += c.lv * dt; const g = Math.min(Math.abs(c.lv), (6 + 4 * s) * dt); c.lv -= Math.sign(c.lv) * g; c.lv *= Math.exp(-.7 * dt);
      if (Math.abs(b.off) > wall && !(b.g.userData.high > .5)) {              // into the barrier
        const q = Math.sign(b.off), hit = Math.max(0, c.lv * q); b.off = q * wall; if (hit > 1.5) { const k = clamp(hit / 14, .1, .9), n = [D[i].z * q, -D[i].x * q]; fx(b.g.position.x + n[0], b.g.position.y + .6, b.g.position.z + n[1], -n[0], -n[1], k, D[i].x * b.v * .5, D[i].z * b.v * .5, hue(b)); c.w += -q * (Math.random() < .5 ? .6 : 1) * hit * .16; c.rr += -q * hit * .1; c.cap = b.v = b.v * (1 - .3 * k); c.t = Math.max(c.t, 1); }
        c.lv *= -.3;
      }
    } else c.lv = 0;
    c.yaw += c.w * dt; c.w += ((wreck ? 0 : -(s === 1 ? Math.sign(Math.sin(c.yaw)) || 1 : Math.sin(c.yaw)) * 13 * Math.max(sp, c.back ? .4 : 0)) - c.w * (wreck && b.v < 4 ? 5 : 1.1 + 1.5 * sp)) * dt; if (wreck) c.back = true;
    if (c.vy || c.y > 0) { c.vy -= 9.8 * dt; c.y += c.vy * dt; if (c.y <= 0) { if (c.vy < -2.5) { noise1(clamp(-c.vy / 9, .2, .7), b.g.position.x, b.g.position.z); for (let k = 0; k < 3; k++) puff(b.g.position.x + (Math.random() - .5) * 2, b.g.position.y + .1, b.g.position.z + (Math.random() - .5) * 2, 1.2, false); c.pr += c.vy * .06; } c.y = 0; c.vy = c.vy < -4 ? -c.vy * .22 : 0; } }
    c.rl += c.rr * dt; c.rr += (-c.rl * 95 - c.rr * 9) * dt; c.pt += c.pr * dt; c.pr += (-c.pt * 95 - c.pr * 9) * dt; let roll1 = clamp(c.rl, -.5, .5), up = c.y, over = 0;
    if (c.flip) { c.flip += dt / 1.05; const u = Math.min(1, c.flip), a = u * u * (3 - 2 * u) * 2 * PI * c.dir; roll1 += a; up += .7 - .7 * Math.cos(a); over = .7 * Math.sin(a); if (u >= 1) c.flip = 0; } floor(b, !!c.flip || c.y > .35);
    if (c.smoke > 0) { c.smoke -= dt; if (Math.random() < dt * 16) puff(b.g.position.x + Math.sin(b.g.rotation.y) * 1.5, b.g.position.y + 1, b.g.position.z + Math.cos(b.g.rotation.y) * 1.5, .8, true); }
    if (s > .15 && b.v > 6 && !c.y && Math.random() < dt * 40) puff(b.g.position.x - Math.sin(b.g.rotation.y + c.yaw) * 1.5, b.g.position.y + .1, b.g.position.z - Math.cos(b.g.rotation.y + c.yaw) * 1.5, .9, false);
    if (T) { const o = b.off - (c.was == null ? b.off : c.was); b.g.position.x += D[i].z * o; b.g.position.z -= D[i].x * o; }
    const h1 = b.g.rotation.y, r = b.g.rotation; b.g.position.x += Math.cos(h1) * over; b.g.position.z -= Math.sin(h1) * over; b.g.position.y += up; r.set(r.x + c.pt, h1 + c.yaw, r.z + roll1, 'YXZ');
    if (c.t <= 0 && !c.flip && c.y <= 0 && c.smoke <= 0 && Math.abs(c.lv) < .2 && Math.abs(Math.sin(c.yaw)) + Math.abs(c.w) < .02 && Math.abs(c.rl) + Math.abs(c.rr) < .02) { floor(b, false); c.on = c.back = false; c.yaw = c.w = c.lv = c.rl = c.rr = c.pt = c.pr = 0; }
  }
  /** Gives a rival the speeds it came out of a hit with. dv: how much its speed changed. */
  function throwIt(b, o, dv, k) {
    const i = wrap(L0 + b.p), c = st(b), lat = o.vx * D[i].z - o.vz * D[i].x, was = c.lv + (b.rc ? b.rc.vy : 0), along = o.vx * D[i].x + o.vz * D[i].z; c.on = true; c.w = clamp(o.w, -7, 7); const side = lat - was, fwd = along - b.v;
    c.rr += clamp(side * .16, -2.4, 2.4); c.pr -= clamp(fwd * .1, -1.6, 1.6); if (b.net) return; c.lv = clamp(c.lv + side, -13, 13); b.v = Math.max(-2, along); c.cap = b.v; c.t = Math.max(c.t, clamp(dv * .19, .15, 2.4));
    if (dv > 7) c.vy = Math.max(c.vy, Math.min(3, (dv - 5) * .35)); if (dv > 9) c.smoke = 3.5; if (dv > 13.5 && !c.flip) { c.flip = .001; c.dir = -Math.sign(side) || 1; c.vy = 5; c.t = 3; }
  }

  /** What stays: a car that was driven into carries it to the end of the race. True when this hit wrecked it. */
  function ruin(b, close, side) {
    const n = harm(close); if (n < .1) return false; const was = b.harm || 0, bad = n >= WRECK || was < 1 && was + n >= 1, c = st(b); b.harm = Math.min(1, was + n); if (b.net || !bad) return false; if (c.out > 0) return false;
    c.out = OUT; c.fly = .6; c.smoke = 6; c.w = clamp(c.w + (Math.sign(c.w) || side) * 1.6, -7, 7); if (Math.abs(c.w) < 2.6) c.w = (Math.sign(c.w) || side) * 2.6; if (close > 9) c.vy = Math.max(c.vy, Math.min(3.4, close * .17)); if (close > 21 && !c.flip) { c.flip = .001; c.dir = -side; c.vy = 5; } return true;
  }
  /** Damaged cars: slower on the straights, with smoke that gets darker. */
  function hurt1(b, dt) {
    if (!(b.harm > .1) || b.net) return; const lim = (b.top * (window.LEVEL ? LEVEL.hard().pace : 1) + (b.gr || 0)) * (1 - SLOW * b.harm); if (b.v > lim && !(b.crash && b.crash.out > 0)) b.v = Math.max(lim, b.v - 26 * dt); if (b.harm < .4 || b.crash && b.crash.smoke > 0) return;
    const g = b.g.position; if (Math.random() < dt * (3 + 6 * b.harm) && Math.hypot(g.x - x, g.z - z) < 90) puff(g.x + Math.sin(b.g.rotation.y) * 1.5, g.y + .95, g.z + Math.cos(b.g.rotation.y) * 1.5, .5 + .5 * b.harm, b.harm > .55);
  }
  const nameOf = (b) => { const n = names[ALL.indexOf(b)]; return n ? String(n).toUpperCase() : 'RIVAL'; };

  // ------------------------------------------------------------------ you
  /** A push on your own car: change of speed over the ground, and of turning. firm: you drove into somebody, and the tyres hold. */
  function kick(dvx, dvz, dw, firm) {
    const s = Math.sin(h), o = Math.cos(h), dv = Math.hypot(dvx, dvz), vx = Math.sin(va) * v + dvx, vz = Math.cos(va) * v + dvz, f = vx * s + vz * o, sp = Math.hypot(vx, vz);
    if (f < -1 || sp < 3) { v = f; va = h; } else { v = sp; va = Math.atan2(vx, vz); }
    ME.w = clamp(ME.w + dw, -3.4, 3.4); if (dv > 1.6 && !firm) ME.loose = Math.max(ME.loose, clamp(dv / 9, 0, 1)); rv += clamp((dvx * o - dvz * s) * .1, -1.1, 1.1); pv -= clamp((dvx * s + dvz * o) * .07, -.8, .8);
    shake = Math.max(shake, clamp(dv * .075, 0, .95)); carT = now(); if (dv > 5 && !(window.CONTROLS && CONTROLS.cfg.rumble === false)) try { navigator.vibrate && navigator.vibrate(Math.min(120, dv * 9)); } catch (e) {}
  }
  function me1(dt) {
    ME.loose = Math.max(0, ME.loose - dt / 1.15); if (!ME.w) return; h += ME.w * dt; const i = wrap(idx), e = ang(h - Math.atan2(D[i].x, D[i].z));
    ME.w *= Math.exp(-(assist && Math.abs(e) > .7 && e * ME.w > 0 ? 9 : 1.9) * dt); if (Math.abs(ME.w) < .02) ME.w = 0;      // with the assists on the car is caught before it faces the wrong way
  }
  const once = (key, gap) => { const T = now(); if (T - (pair.get(key) || -1e9) < gap) return false; pair.set(key, T); return true; };
  const force = (close) => clamp((close - 1.5) / 22, 0, 1);

  // ------------------------------------------------------------------ the race
  const live = () => run && !garage && !done && count <= 0 && !(window.arena && arena.on) && P.length > N;
  let ramAt = -1e9; const BO = [], rammed = new Map(); let P1 = null;
  function body(b) { const i = wrap(L0 + b.p), c = b.crash, lat = (b.rc ? b.rc.vy : 0) + (c && c.on ? c.lv : 0); return { b, x: b.g.position.x, z: b.g.position.z, y: b.g.position.y, h: b.g.rotation.y, vx: D[i].x * b.v + D[i].z * lat, vz: D[i].z * b.v - D[i].x * lat, w: c && c.on ? c.w : 0, m: weigh(b) }; }
  function shove(o, px, pz) { const b = o.b; o.x += px; o.z += pz; b.g.position.x += px; b.g.position.z += pz; if (b.net) return; const i = wrap(L0 + b.p); b.p += (px * D[i].x + pz * D[i].z) * N / len; b.off = clamp(b.off + px * D[i].z - pz * D[i].x, -HW + .95, HW - .95); }
  function meet(dt) {
    const up = window.STUNT ? STUNT.me.H : 0; BO.length = 0; for (const b of bots) if (b.g.visible && !(b.g.userData.high > 1.2) && b.p > -1e8) BO.push(body(b));
    P1 = { x, z, y: y + up, h, vx: Math.sin(va) * v, vz: Math.cos(va) * v, w: ME.w, m: CAR.mass };
    if (!(window.STUNT && (STUNT.me.loop || STUNT.me.sky))) for (const o of BO) {
      if (Math.abs(o.y - P1.y) > 1.5) continue; const c = touch(P1, o); if (!c) continue; carT = now(); const net = !!o.b.net, a0 = [P1.vx, P1.vz, P1.w], b0 = [o.vx, o.vz], mine = struck(P1, o, c), theirs = net && struck(o, P1, { nx: -c.nx, nz: -c.nz }), share = net ? 1 : mine ? .2 : o.m / (o.m + P1.m), out = Math.min(c.pen, .6);
      x -= c.nx * out * share; z -= c.nz * out * share; P1.x = x; P1.z = z; if (!net) shove(o, c.nx * out * (1 - share), c.nz * out * (1 - share));
      const close = solve(P1, o, c); if (!close) continue; let side = 1; if (mine && close > 2.5) { side = Math.sign((o.x - P1.x) * -c.nz + (o.z - P1.z) * c.nx) || 1; { const j = wrap(L0 + o.b.p), lat = -c.nz * D[j].z - c.nx * D[j].x; if (Math.abs(o.b.off) > HW - 3 && Math.sign(lat * side) === Math.sign(o.b.off) && Math.abs(lat) > .5) side = -side; } ram(P1, o, c, { vx: a0[0], vz: a0[1], w: a0[2] }, close, side); const T = now(), again = T - (rammed.get(o.b) || -1e9) < 900; rammed.set(o.b, T); if (close > 4) ramAt = T; if (again) { P1.vx = a0[0] + (P1.vx - a0[0]) * .15; P1.vz = a0[1] + (P1.vz - a0[1]) * .15; } }
      kick(P1.vx - a0[0], P1.vz - a0[1], P1.w - a0[2], mine); if (mine) shake = Math.max(shake, clamp(close * .035, 0, .8)); const dv = Math.hypot(o.vx - b0[0], o.vz - b0[1]), k = force(close);
      if (dv > .8) { throwIt(o.b, o, dv, k); if (o.b.crash && dv > 1.4) o.b.crash.by = now(); if (mine && ruin(o.b, close, side) && window.MODES && MODES.say) MODES.say('WRECKED', nameOf(o.b), '#fff', 1300); } else if (!net) { const i = wrap(L0 + o.b.p); o.b.v = o.vx * D[i].x + o.vz * D[i].z; }
      if (close > 2 && once(o.b, 220)) {
        fx(c.x, P1.y + .6, c.z, c.nx, c.nz, k, (P1.vx + o.vx) / 2, (P1.vz + o.vz) / 2, hue(o.b)); dentAt(o.b.g, o.b.ws || [], o.x, o.z, o.h, c, c.nx, c.nz, mine ? Math.min(1.25, k * 1.35 + .2) : k); dentAt(car, wheels, x, z, h, c, -c.nx, -c.nz, mine ? k * .55 : k);
        if (net && close > 4 && window.privateMatch) { const q = theirs ? .38 : Math.min(1, 28 / dv); privateMatch.send({ t: 'e', d: { k: 'hit', to: o.b.net, x: +((o.vx - b0[0]) * q).toFixed(1), z: +((o.vz - b0[1]) * q).toFixed(1), w: theirs ? 0 : +o.w.toFixed(2), r: theirs ? 1 : 0 } }); }   // the other phone takes nothing over 30; r: it was the one that drove in, and keeps control
      }
      P1.vx = Math.sin(va) * v; P1.vz = Math.cos(va) * v; P1.w = ME.w;
    }
    for (let i = 0; i < BO.length; i++) for (let j = i + 1; j < BO.length; j++) {      // each other
      const a = BO[i], b = BO[j]; if (a.b.net && b.b.net || Math.abs(a.x - b.x) > 5 || Math.abs(a.y - b.y) > 1.5) continue; const c = touch(a, b); if (!c) continue; const u = a.b.net ? 0 : b.b.net ? 1 : b.m / (a.m + b.m), a0 = [a.vx, a.vz], b0 = [b.vx, b.vz], out = Math.min(c.pen, .4);
      if (u) shove(a, -c.nx * out * u, -c.nz * out * u); if (u < 1) shove(b, c.nx * out * (1 - u), c.nz * out * (1 - u)); const close = solve(a, b, c); if (!close) continue; const k = force(close);
      for (const [o, w] of [[a, a0], [b, b0]]) { const dv = Math.hypot(o.vx - w[0], o.vz - w[1]); if (dv > 1.2) throwIt(o.b, o, dv, k); else if (!o.b.net) { const q = wrap(L0 + o.b.p); o.b.v = o.vx * D[q].x + o.vz * D[q].z; } }
      if (close > 3 && Math.hypot(c.x - x, c.z - z) < 120 && once(a.b, 260)) { fx(c.x, a.y + .6, c.z, c.nx, c.nz, k, (a.vx + b.vx) / 2, (a.vz + b.vz) / 2, hue(b.b)); if (Math.hypot(c.x - x, c.z - z) < 45) { dentAt(b.b.g, b.b.ws || [], b.x, b.z, b.h, c, c.nx, c.nz, k); dentAt(a.b.g, a.b.ws || [], a.x, a.z, a.h, c, -c.nx, -c.nz, k); } }
    }
  }
  /** A friend's phone felt the hit and tells this one. If this one felt it too, nothing more happens. */
  function heard(id, d) { if (!live() || d.to !== privateMatch.state.id) return; const b = bots.find((q) => q.net === id); if (!b || !once(b, 700) || ![d.x, d.z, d.w].every(Number.isFinite)) return; const q = Math.hypot(d.x, d.z); if (q > 30) return; const g = b.g.position, k = clamp(q / (d.r ? 6 : 13), 0, 1), nx = d.x / (q || 1), nz = d.z / (q || 1), at = { x: (x + g.x) / 2, z: (z + g.z) / 2 };
    kick(d.x, d.z, clamp(d.w, -3, 3), !!d.r); if (d.r) shake = Math.max(shake, .8 * k); fx(at.x, y + .6, at.z, nx, nz, k, Math.sin(va) * v, Math.cos(va) * v, hue(b)); dentAt(car, wheels, x, z, h, at, nx, nz, d.r ? k * .55 : k); dentAt(b.g, b.ws || [], g.x, g.z, b.g.rotation.y, at, -nx, -nz, d.r ? k : k * .55);
  }

  let made = 0; const ready = () => { if (made++) return; [0, 260, 520].forEach((t) => setTimeout(() => { try { GUN.make('crunch'); } catch (e) {} }, t)); };
  const race0 = race;
  race = function (dt) {
    const on = live(); if (on) for (const b of bots) if (b.crash) b.crash.was = b.off; const r = race0.apply(this, arguments);
    try { if (count > 0) { ready(); ME.w = ME.loose = 0; } if (on && live()) { me1(dt); for (const b of bots) { if (b.crash) { b.crash.was = b.off; slide1(b, dt); } hurt1(b, dt); } meet(dt); } } catch (e) { if (!window.__crErr) { window.__crErr = e; console.warn('crash', e); } } return r;
  };
  const reset0 = reset; reset = function () { ME.w = ME.loose = 0; bits.length = 0; pair.clear(); rammed.clear(); bots.forEach(clean); ALL.forEach(clean); repair(); return reset0.apply(this, arguments); };
  const loop0 = loop; let lt = 0; loop = function () { const r = loop0.apply(this, arguments), T = now(), dt = Math.min(.05, (T - lt) / 1000); lt = T; if (garage && bent.size && !(window.GARAGE && GARAGE.playing)) repair(); if (todo.length) work(); if (bits.length || shard.visible) fly(dt); return r; };

  /** A hit on your own car by something at (dl metres ahead, dw metres to the side) of it on the road: what it looks and sounds like, and the dent. */
  function at(dl, dw, k, c = 0x8d9096) {
    const i = wrap(idx), rear = Math.abs(dl) > Math.abs(dw) * 1.6, f = rear ? Math.sign(dl) * 2.2 : clamp(dl / 2, -1.6, 1.6), o = rear ? clamp(dw / 2, -.8, .8) : Math.sign(dw) * .95, X0 = x + D[i].x * f + D[i].z * o, Z0 = z + D[i].z * f - D[i].x * o, n = rear ? [D[i].x * Math.sign(f), D[i].z * Math.sign(f)] : [D[i].z * Math.sign(o), -D[i].x * Math.sign(o)];
    fx(X0, y + .6, Z0, n[0], n[1], k, D[i].x * v * .7, D[i].z * v * .7, c); dentAt(car, wheels, x, z, h, { x: X0, z: Z0 }, -n[0], -n[1], k);
  }
  window.CRASH = { at, touch, solve, fx, kick, dent, dentAt, repair, mass, force, once, heard, hue, puff, state: st, clean, still: () => { ME.w = ME.loose = 0; }, get ramAt() { return ramAt; }, get mine() { return CAR.mass; }, get loose() { return ME.loose; }, get spin() { return ME.w; }, get bent() { return bent; }, get todo() { return todo.length; }, bits };
})();
