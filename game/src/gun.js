// The car gun, used in the arena and in the Gun Race: a six-barrel cannon on a turret that turns by itself,
// real bullets that fly and can miss, falling brass, muzzle flashes, and every gun and metal sound.
// The sounds are worked out once into short recordings, so a firefight costs a phone almost nothing.
// Exposes window.GUN {fit, remove, aim, system, play, buffer, lead}.
(() => {
  if (typeof THREE === 'undefined') return;
  const X = THREE, PI = Math.PI, V3 = X.Vector3, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  // ------------------------------------------------------------------ model
  const HUE = { gun: 0x3b4149, dark: 0x15171a, steel: 0xa3abb5, white: 0xe8ecf2, brass: 0xc7953a, lens: 0xff5a3a, red: 0xb3261e, blue: 0x4a525c };
  function fuse(list) {                                                    // [geometry, colour] -> one mesh, colours in the vertices
    const P = [], N = [], C = [], col = new X.Color();
    for (const [g0, hue] of list) { const g = g0.index ? g0.toNonIndexed() : g0; col.setHex(HUE[hue]).convertSRGBToLinear(); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(col.r, col.g, col.b); } }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new X.Float32BufferAttribute(N, 3)); g.setAttribute('color', new X.Float32BufferAttribute(C, 3)); return g;
  }
  const box = (w, h, d, x = 0, y = 0, z = 0, rx = 0) => new X.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z);
  const cyl = (a, b, l, x = 0, y = 0, z = 0, n = 16) => new X.CylinderGeometry(a, b, l, n).rotateX(PI / 2).translate(x, y, z);       // along the barrels
  const drum = (r, l, x, y, z, n = 20) => new X.CylinderGeometry(r, r, l, n).rotateZ(PI / 2).translate(x, y, z);                       // across them
  const puck = (a, b, h, x, y, z, n = 24) => new X.CylinderGeometry(a, b, h, n).translate(x, y, z);
  const rod = (ax, ay, az, bx, by, bz, r) => { const a = new V3(ax, ay, az), d = new V3(bx, by, bz).sub(a), l = d.length(); const g = new X.CylinderGeometry(r, r, l, 8).translate(0, l / 2, 0); g.applyMatrix4(new X.Matrix4().makeRotationFromQuaternion(new X.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()))); return g.translate(ax, ay, az); };
  let kit = null;
  function parts() {
    if (kit) return kit;
    const base = [[puck(.27, .32, .05, 0, .025, 0), 'dark'], [puck(.24, .24, .05, 0, .07, 0), 'steel'], [puck(.15, .19, .08, 0, .13, 0), 'gun']];
    for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI; base.push([puck(.018, .018, .03, Math.sin(a) * .28, .055, Math.cos(a) * .28, 6), 'steel']); }
    // The head: yoke, receiver, armoured cheeks, motor, sight, ammunition drum and its feed chute.
    const head = [[puck(.17, .17, .05, 0, .185, 0), 'dark']];
    for (const s of [-1, 1]) {
      head.push([box(.035, .24, .26, s * .165, .3, -.02), 'gun'], [drum(.055, .03, s * .19, .36, 0), 'steel'], [box(.025, .2, .44, s * .2, .4, .1, -.06), 'white'], [box(.027, .03, .42, s * .2, .33, .1), 'dark']);
      for (const z of [-.06, .26]) head.push([drum(.013, .035, s * .212, .45, z, 6), 'steel']);
      head.push([rod(s * .12, .2, -.2, s * .1, .33, .12, .016), 'steel'], [rod(s * .12, .2, -.2, s * .11, .265, -.04, .027), 'dark']);
    }
    head.push([box(.23, .19, .46, 0, .37, -.02), 'gun'], [box(.19, .05, .4, 0, .485, -.02), 'dark'], [cyl(.1, .1, .16, 0, .37, -.32), 'dark'], [cyl(.075, .09, .06, 0, .37, -.42), 'steel'], [cyl(.115, .115, .07, 0, .37, .24, 24), 'steel'], [cyl(.095, .115, .06, 0, .37, .3, 24), 'dark']);
    for (let k = 0; k < 5; k++) head.push([box(.235, .012, .02, 0, .43, -.17 + k * .05), 'dark']);
    head.push([cyl(.045, .045, .2, .055, .56, .04), 'dark'], [cyl(.05, .05, .03, .055, .56, .15), 'steel'], [cyl(.036, .036, .012, .055, .56, .168), 'lens'], [box(.05, .05, .1, -.06, .54, .06), 'gun'], [cyl(.012, .012, .02, -.06, .545, .118), 'red']);
    head.push([drum(.165, .19, -.34, .32, -.12, 24), 'gun'], [drum(.17, .02, -.255, .32, -.12, 24), 'steel'], [drum(.17, .02, -.425, .32, -.12, 24), 'steel'], [drum(.05, .215, -.34, .32, -.12), 'dark']);
    for (let k = 0; k < 7; k++) { const u = k / 6, a = u * PI * .55; head.push([box(.075, .02, .085, -.3 + Math.sin(a) * .2, .49 + Math.sin(u * PI) * .035 - u * .05, -.1 + u * .05), k % 2 ? 'brass' : 'dark']); }
    const bar = []; for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI, x = Math.sin(a) * .058, y = Math.cos(a) * .058; bar.push([cyl(.02, .023, .82, x, y, .41, 10), 'blue'], [cyl(.026, .026, .06, x, y, .81, 10), 'dark'], [cyl(.012, .012, .004, x, y, .842, 8), 'dark']); }
    bar.push([cyl(.09, .09, .035, 0, 0, .14, 24), 'gun'], [cyl(.088, .088, .03, 0, 0, .45, 24), 'dark'], [cyl(.088, .088, .035, 0, 0, .72, 24), 'gun'], [cyl(.02, .02, .7, 0, 0, .35, 8), 'dark']);
    const mat = new X.MeshStandardMaterial({ vertexColors: true, metalness: .68, roughness: .42 });
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.translate(32, 32); const r = g.createRadialGradient(0, 0, 0, 0, 0, 30); r.addColorStop(0, '#fffdf0'); r.addColorStop(.25, 'rgba(255,214,130,.9)'); r.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = r;
    for (let k = 0; k < 5; k++) { g.save(); g.rotate(k * 1.257 + .2); g.beginPath(); g.moveTo(-6, 0); g.lineTo(0, -31); g.lineTo(6, 0); g.fill(); g.restore(); } g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill();
    return kit = { base: fuse(base), head: fuse(head), bar: fuse(bar), mat, flash: new X.CanvasTexture(c) };
  }
  const MUZ = 1.2, UP = .37;                                                // muzzle ahead of the turret's middle, and its height
  function remove(root) { const o = root.children.find((c) => c.name === 'cargun'); if (o) root.remove(o); }
  /** Bolts a gun to the roof of a car. The rig remembers where it points (yaw is relative to the car). */
  function fit(root, id, gear) {
    remove(root); const K = parts(), g = new X.Group(), head = new X.Group(), bar = new X.Mesh(K.bar, K.mat), z = gear && gear.rack > 1 ? .12 : -.28; g.name = 'cargun'; g.userData.keep = true;
    let y = 1.25; try { y = window.GEARKIT.probe(id).top(0, z).y; } catch (e) {} g.position.set(0, y - .01, z);
    const all = new X.Group(), a = new X.Mesh(K.base, K.mat), b = new X.Mesh(K.head, K.mat); bar.position.set(0, UP, .32); bar.rotation.order = 'ZXY'; b.castShadow = true;
    const fl = new X.Sprite(new X.SpriteMaterial({ map: K.flash, blending: X.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); fl.position.set(0, UP, MUZ + .12); fl.visible = false;
    head.rotation.order = 'YXZ'; head.add(b, bar, fl); all.add(a, head); g.add(all); root.add(g);
    return { g, all, up: 1, head, bar, fl, y: y - .01, z, yaw: 0, pitch: 0, spin: 0, kick: 0, ft: 0, lock: null, lost: 0, cd: 0 };
  }
  /** Turns the turret toward `yaw` (relative to the car) and keeps the moving parts moving. */
  function aim(r, yaw, pitch, dt, firing) {
    const step = 7.5 * dt; r.yaw += clamp(ang(yaw - r.yaw), -step, step); r.pitch += clamp(pitch - r.pitch, -4 * dt, 4 * dt);
    r.spin += ((firing ? 42 : 0) - r.spin) * Math.min(1, dt * (firing ? 14 : 2.2)); r.bar.rotation.z += r.spin * dt; r.kick *= Math.exp(-22 * dt);
    r.head.rotation.set(-r.pitch, r.yaw, 0); r.bar.position.z = .32 - r.kick * .07; r.ft -= dt; r.fl.visible = r.ft > 0;
    if (r.up < 1) { r.up = Math.min(1, r.up + dt / 1.5); const k = 1 - r.up; r.all.position.y = -.72 * k * k; r.all.rotation.y = k * 2.4; }          // rising out of the roof
  }
  /** Where to point to hit something moving: the target's place when the bullet gets there. */
  function lead(px, pz, tx, tz, tvx, tvz, speed) { const t = Math.hypot(tx - px, tz - pz) / speed; return [tx + tvx * t, tz + tvz * t]; }

  // ------------------------------------------------------------------ bullets, brass and sparks
  function system(parent) {
    const NB = 90, NC = 36, NF = 14, K = parts(), root = new X.Group(); root.name = 'bullets'; parent.add(root);
    const glow = (pts, seg) => { const P = [], C = [], I = []; pts.forEach(([z, r, c]) => { for (let i = 0; i < seg; i++) { const a = i / seg * 2 * PI; P.push(Math.sin(a) * r, Math.cos(a) * r, z); C.push(...c); } }); for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg); } const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(P, 3)); g.setAttribute('color', new X.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; };
    // A hot nose with a tail that fades out behind it.
    const bg = glow([[.3, .002, [1, 1, .9]], [.18, .06, [1, .97, .8]], [0, .078, [1, .86, .5]], [-.7, .055, [.85, .42, .1]], [-2.8, .006, [0, 0, 0]]], 7);
    const bm = new X.InstancedMesh(bg, new X.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false, side: X.DoubleSide, fog: false }), NB);
    const cm = new X.InstancedMesh(new X.CylinderGeometry(.022, .026, .13, 7), new X.MeshStandardMaterial({ color: 0xd8a546, metalness: .9, roughness: .28 }), NC);
    bm.frustumCulled = cm.frustumCulled = false; bm.count = cm.count = 0; root.add(bm, cm);
    const B = [], C = [], F = [], q = new X.Object3D(), dir = new V3();
    for (let i = 0; i < NF; i++) { const s = new X.Sprite(new X.SpriteMaterial({ map: K.flash, blending: X.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.visible = false; root.add(s); F.push({ s, t: 0 }); }
    function spark(x, y, z, size = 1) { const f = F.find((o) => !o.s.visible) || F[0]; f.t = .07; f.s.position.set(x, y, z); f.s.scale.setScalar(size); f.s.material.rotation = Math.random() * 6; f.s.visible = true; }
    /** One round from a rig on a car at {x, y, z, h, vx, vz}. */
    function shoot(r, at, owner, o = {}) {
      const sp = o.speed || 150, spread = o.spread || 0, yaw = at.h + r.yaw + (Math.random() - .5) * 2 * spread, pit = r.pitch + (Math.random() - .5) * spread, base = at.y + r.y + UP, cp = Math.cos(pit), bx = at.x + Math.sin(at.h) * r.z, bz = at.z + Math.cos(at.h) * r.z;
      if (B.length >= NB) B.shift();
      B.push({ x: bx + Math.sin(yaw) * MUZ, y: base + Math.sin(pit) * MUZ, z: bz + Math.cos(yaw) * MUZ, vx: Math.sin(yaw) * cp * sp + (at.vx || 0), vy: Math.sin(pit) * sp, vz: Math.cos(yaw) * cp * sp + (at.vz || 0), o: owner, life: (o.range || 80) / sp, n: 1 });
      if (C.length >= NC) C.shift(); const side = at.h + r.yaw - PI / 2;                 // the brass goes out to the right
      C.push({ x: bx, y: base + .05, z: bz, vx: Math.sin(side) * (2.2 + Math.random()) + (at.vx || 0) * .9, vy: 2.4 + Math.random() * 1.2, vz: Math.cos(side) * (2.2 + Math.random()) + (at.vz || 0) * .9, a: Math.random() * 6, w: 14 + Math.random() * 14, t: 0, g: at.y + .04 });
      r.kick = 1; r.ft = .035; r.fl.scale.setScalar(.55 + Math.random() * .5); r.fl.material.rotation = Math.random() * 6;
    }
    /** test(bullet, x0, z0, x1, z1) says whether the bullet hit something on this bit of its way. */
    function tick(dt, test) {
      for (let i = B.length - 1; i >= 0; i--) { const b = B[i], x0 = b.x, z0 = b.z; b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vy -= 3 * dt; if (test(b, x0, z0, b.x, b.z) || b.life <= 0) B.splice(i, 1); }
      for (let i = C.length - 1; i >= 0; i--) { const c = C[i]; c.t += dt; if (c.t > 1.1) { C.splice(i, 1); continue; } c.vy -= 13 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.w * dt; if (c.y < c.g) { c.y = c.g; c.vy *= -.38; c.vx *= .6; c.vz *= .6; c.w *= .5; } }
      B.forEach((b, i) => { q.position.set(b.x, b.y, b.z); q.rotation.set(0, 0, 0); dir.set(b.vx, b.vy, b.vz).normalize(); q.quaternion.setFromUnitVectors(Z, dir); q.updateMatrix(); bm.setMatrixAt(i, q.matrix); }); bm.count = B.length; bm.instanceMatrix.needsUpdate = true;
      C.forEach((c, i) => { q.position.set(c.x, c.y, c.z); q.rotation.set(c.a, c.a * .7, 0); q.updateMatrix(); cm.setMatrixAt(i, q.matrix); }); cm.count = C.length; cm.instanceMatrix.needsUpdate = true;
      for (const f of F) if (f.s.visible && (f.t -= dt) <= 0) f.s.visible = false;
    }
    return { shoot, tick, spark, root, bullets: B, clear() { B.length = C.length = 0; bm.count = cm.count = 0; F.forEach((f) => { f.s.visible = false; }); } };
  }
  const Z = new V3(0, 0, 1);

  // ------------------------------------------------------------------ sound: worked out as numbers, once
  const soft = (v) => Math.tanh(v), rnd = () => Math.random() * 2 - 1;
  /** Steel being struck: many partials that are not in tune with each other, the high ones dying first. */
  function metal(d, sr, at, f0, vol, ring, bright = 1) {
    const L = Math.min(d.length, Math.floor((at + ring * 1.6) * sr)), s0 = Math.floor(at * sr); if (s0 >= d.length) return;
    const M = []; for (let k = 0; k < 22; k++) { const f = f0 * (1 + k * .83 + (k % 3) * .37 + Math.random() * .22) * (1 + k * .035); if (f < sr * .42) M.push([2 * PI * f / sr, Math.random() * 6, Math.pow(.86, k) * (k > 6 ? bright : 1), 5 / (ring / (1 + k * .16)) / sr]); }
    for (let i = s0; i < L; i++) { const n = i - s0, t = n / sr; let v = 0; for (const [w, p, a, dk] of M) v += Math.sin(w * n + p) * a * Math.exp(-n * dk); d[i] += vol * (v * .17 + rnd() * Math.exp(-t * 170) * .9 * bright + Math.sin(2 * PI * (46 * t + 30 * (1 - Math.exp(-t * 26)) / 26 * 3)) * Math.exp(-t * 13) * .75) * Math.min(1, n / 24); }
  }
  const MAKE = {
    // A heavy automatic: supersonic crack, punch of the powder, thump of the breech, bolt clatter, then the echo.
    shot: [.62, (d, sr) => { let lo = 0, lo2 = 0, bp = 0, ph = 0; const tune = .93 + Math.random() * .14; for (let i = 0; i < d.length; i++) { const t = i / sr, n = rnd(); lo += (n - lo) * .16; lo2 += (n - lo2) * .035; bp += (n - bp) * .45; ph += 2 * PI * (44 + 170 * Math.exp(-t * 46)) * tune / sr; const e = Math.max(0, 1 - i / d.length);
      d[i] = soft(2.6 * ((n - bp) * Math.exp(-t * 210) * 1.5 + lo * Math.exp(-t * 34) * 2.5 + Math.sin(ph) * Math.exp(-t * 21) * 1.15 + lo2 * Math.exp(-t * 7.5) * .85) * e) * .85; }
      metal(d, sr, .018, 1450 * tune, .16, .05); metal(d, sr, .046, 1010 * tune, .1, .05); }],
    empty: [.16, (d, sr) => { metal(d, sr, 0, 1900, .5, .045); metal(d, sr, .055, 1300, .3, .04); }],
    load: [.8, (d, sr) => { metal(d, sr, .02, 760, .5, .12); for (let k = 0; k < 7; k++) metal(d, sr, .16 + k * .045, 1700 + k * 40, .22, .03); metal(d, sr, .56, 420, .9, .22); }],
    ping: [.4, (d, sr) => { let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; ph += 2 * PI * (3300 - 3600 * t) / sr; d[i] = Math.sin(ph + Math.sin(ph * .31) * .7) * Math.exp(-t * 11) * .3 + rnd() * Math.exp(-t * 260) * .6; } }],
    thud: [.3, (d, sr) => { metal(d, sr, 0, 310, .75, .1, .6); }],
    slam: [1.7, (d, sr) => { metal(d, sr, 0, 92, 1, 1.25, .7); metal(d, sr, .012, 217, .6, .7); for (let i = 0; i < d.length; i++) d[i] = soft(d[i] * 1.7) * .9; }],
    clamp: [.7, (d, sr) => { metal(d, sr, 0, 380, .8, .28); metal(d, sr, .07, 540, .6, .2); for (let i = 0; i < d.length; i++) d[i] = soft(d[i] * 1.5) * .8; }],
    // Plates sliding over each other and locking tooth by tooth, quicker and quicker.
    ratchet: [.62, (d, sr) => { let t = .01, g = .085; while (t < .56) { metal(d, sr, t, 900 + t * 1500, .34, .035); t += g; g = Math.max(.02, g * .82); } let b = 0; for (let i = 0; i < d.length; i++) { const u = i / d.length, n = rnd(); b += (n - b) * .3; d[i] += (n - b) * .1 * Math.sin(PI * u) * (.6 + .4 * Math.sin(i / sr * 260)); } }],
    // A strong motor taking the weight: a growl that climbs, with its gears singing on top.
    servo: [.75, (d, sr) => { let p = 0, p2 = 0; for (let i = 0; i < d.length; i++) { const u = i / d.length, f = 62 + 150 * u * u + 40 * Math.sin(PI * u); p += f / sr; p2 += f * 11.3 / sr; const saw = (p % 1) * 2 - 1, e = Math.min(1, u * 9) * Math.min(1, (1 - u) * 14); d[i] = soft((saw * .8 + Math.sin(2 * PI * p2) * .28 * (.5 + u) + Math.sin(2 * PI * p2 * 1.51) * .13 + rnd() * .05) * 1.6) * e * .42; } }],
    // A diesel's horn: five notes at once.
    horn: [2.1, (d, sr) => { const F = [311, 370, 415, 494, 622]; for (let i = 0; i < d.length; i++) { const t = i / sr, e = Math.min(1, t * 14) * Math.min(1, (2.1 - t) * 5); let v = 0; for (const f of F) { const w = 2 * PI * f * t; v += Math.sin(w) + .5 * Math.sin(2 * w) + .35 * Math.sin(3 * w); } d[i] = soft(v * .3) * e * .5; } }],
    // A crash: the blow, panels folding (a crackle that thins out), steel ringing at three moments, and glass coming down.
    crunch: [1.25, (d, sr) => {
      let lo = 0, bp = 0, ph = 0, amp = 0, at = 0; const tune = .88 + Math.random() * .24;
      for (let i = 0; i < d.length; i++) {
        const t = i / sr, n = rnd(); lo += (n - lo) * .06; bp += (n - bp) * .38; ph += 2 * PI * (38 + 95 * Math.exp(-t * 24)) * tune / sr;
        if (i >= at) { amp = Math.random() * Math.random() * 2.2; at = i + sr * (.002 + Math.random() * .012 * (1 + t * 7)); } amp *= 1 - 90 / sr;
        d[i] = Math.sin(ph) * Math.exp(-t * 11) * 1.5 + lo * Math.exp(-t * 13) * 3.6 + (n - bp) * amp * Math.exp(-t * 5.2) * 1.25 + rnd() * Math.exp(-t * 230);
      }
      metal(d, sr, .004, 205 * tune, 1, .34, .6); metal(d, sr, .055 + Math.random() * .03, 340 * tune, .7, .2, .7); metal(d, sr, .15 + Math.random() * .07, 520 * tune, .4, .16, .6);
      for (let k = 0; k < 9; k++) { const s = Math.floor((.09 + Math.random() * .62) * sr), f = 2 * PI * (3100 + Math.random() * 4600) / sr, a = .05 + Math.random() * .09; for (let i = s, m = Math.min(d.length, s + sr * .13); i < m; i++) d[i] += Math.sin((i - s) * f) * a * Math.exp(-(i - s) / sr * 42); }
      for (let i = 0; i < d.length; i++) d[i] = soft(d[i] * 1.35) * .85 * Math.min(1, (d.length - i) / (sr * .1));
    }],
    hiss: [.7, (d, sr) => { let b = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = rnd(); b += (n - b) * .35; d[i] = (n - b) * Math.min(1, t * 60) * Math.exp(-t * 6.5) * .4; } }],
    hall: [1.5, (d, sr) => { let b = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; b += (rnd() - b) * (.5 * Math.exp(-t * 2.2) + .05); d[i] = b * Math.exp(-t * 3.6) * (t < .012 ? 0 : 1); } }],
  };
  const made = {}, VAR = { shot: 5, ping: 3, crunch: 3 };
  function buffer(A, kind) {
    const n = VAR[kind] || 1, L = made[kind] = made[kind] || [], k = Math.random() * n | 0; if (L[k]) return L[k];
    const [sec, f] = MAKE[kind], b = A.createBuffer(1, Math.ceil(sec * A.sampleRate), A.sampleRate); f(b.getChannelData(0), A.sampleRate); return L[k] = b;
  }
  /** Plays one of the recordings into `out` at time `t`. */
  function play(A, out, kind, vol = 1, t = 0, rate = 1) { const s = A.createBufferSource(), g = A.createGain(); s.buffer = buffer(A, kind); s.playbackRate.value = rate * (.97 + Math.random() * .06); g.gain.value = vol; s.connect(g); g.connect(out); s.start(t || A.currentTime); return s; }
  /** The same with no place in the world: the player's own gun. */
  function own(kind, vol = 1, rate = 1) { try { if (A && snd && A.state === 'running') play(A, snd.out, kind, vol, 0, rate); } catch (e) {} }
  /** The gun rising out of the roof and locking itself down. */
  function deploy(n = 0) { try { if (!A || !snd || A.state !== 'running') return; if (n < 8 && ['hall', 'servo', 'ratchet', 'clamp', 'load', 'slam'].some((k) => !made[k] || !made[k][0])) { ready(); setTimeout(() => deploy(n + 1), 150); return; } const t = A.currentTime + .02, o = room(A); play(A, o, 'servo', .8, t, .8); play(A, o, 'ratchet', .7, t + .35); play(A, o, 'clamp', .6, t + .95, .8); play(A, o, 'load', .7, t + 1.2); play(A, o, 'slam', .75, t + 1.62, 1.15); } catch (e) {} }
  /** A way out through a big steel hall. */
  let rm = null; function room(A) { if (rm && rm.c === A) return rm.i; const i = A.createGain(), cv = A.createConvolver(), w = A.createGain(), k = A.createDynamicsCompressor(); k.threshold.value = -12; k.ratio.value = 5; cv.buffer = buffer(A, 'hall'); w.gain.value = .55; i.connect(k); i.connect(cv); cv.connect(w); w.connect(k); k.connect(snd.out); rm = { c: A, i }; return i; }
  // Brackets round whoever the gun is holding on to.
  const css = document.createElement('style'); css.textContent = `.gunlk{position:absolute;transform:translate(-50%,-50%);color:#fff;pointer-events:none}.gunlk.on{color:#ff4a3a}.gunlk i{position:absolute;width:26%;height:34%;border:2px solid currentColor;filter:drop-shadow(0 0 2px #000)}.gunlk i:nth-child(1){left:0;top:0;border-right:0;border-bottom:0}.gunlk i:nth-child(2){right:0;top:0;border-left:0;border-bottom:0}.gunlk i:nth-child(3){left:0;bottom:0;border-right:0;border-top:0}.gunlk i:nth-child(4){right:0;bottom:0;border-left:0;border-top:0}`; document.head.appendChild(css);
  const mark = (l, t, d, on) => { const w = clamp(1300 / Math.max(6, d), 26, 100); return `<div class="gunlk${on ? ' on' : ''}" style="left:${l.toFixed(1)}px;top:${t.toFixed(1)}px;width:${w.toFixed(0)}px;height:${(w * .72).toFixed(0)}px"><i></i><i></i><i></i><i></i></div>`; };
  /** Every recording there is, each as often as it has versions; `make` prepares the next missing one of a kind. */
  const recordings = () => Object.keys(MAKE).flatMap((k) => Array(VAR[k] || 1).fill(k));
  function make(k) { if (!A) return; const n = VAR[k] || 1, M = made[k] = made[k] || []; for (let i = 0; i < n; i++) if (!M[i]) { const [sec, f] = MAKE[k], b = A.createBuffer(1, Math.ceil(sec * A.sampleRate), A.sampleRate); f(b.getChannelData(0), A.sampleRate); M[i] = b; return; } }
  let readied = false; const ready = () => { try { if (readied || !A) return; readied = true; const L = recordings(), next = () => { const k = L.shift(); if (!k) return; make(k); setTimeout(next, 30); }; next(); } catch (e) {} };

  window.GUN = { fit, remove, aim, lead, system, play, own, ready, recordings, make, deploy, room, mark, buffer, MUZ, MAKE };
})();
