// The start marshal for duels: a real human body on a small skeleton, and a flag of simulated cloth.
// Uses DRIVERS.figure (the body), and the game's MS group, which the start sequence shows and places on the line.
// Exposes window.marshal {build(), pose(t)}: t is the time since the start sequence began; the flag drops at 3.1 s.
(() => {
  if (typeof MS === 'undefined' || !window.DRIVERS) return;
  const X = THREE, V3 = X.Vector3, Q4 = X.Quaternion, sm = DRIVERS.sm, v = (x, y, z) => new V3(x, y, z);
  const LOOK = { hair: { kind: 'tail', c: 0x2a1a12, top: .006, side: .004 }, browC: 0x2a1a12, skin: 0xc98f6c, iris: 0x4a3018, suit: { a: 0xf2f3f5, b: 0x14161b, c: 0xd01c24, d: 0x14161b, no: 'GO' }, glove: { full: true, c: 0x17181c, c2: 0xf2f3f5 } };
  let B = null, rest = null, cloth = null;

  function build() {
    if (B) return; const F = DRIVERS.figure('nova', LOOK), J = F.J, suit = F.g.children.find((m) => m.geometry && m.geometry.attributes.bn), G = suit.geometry, P = G.attributes.position, S0 = G.attributes.bp, n = P.count;
    // `bp` is the same body in one shared pose, so limbs are told apart there and measured on the real pose.
    const along = (x, y) => (Math.abs(x) - 1.75) * .77 + (5.1 - y) * .64, arm = (x, y) => y > .5 ? sm(1.45, 2.1, Math.abs(x)) : 0;
    const mean = (f) => { const c = v(0, 0, 0); let k = 0; for (let i = 0; i < n; i++) if (f(S0.getX(i), S0.getY(i), i)) { c.x += P.getX(i); c.y += P.getY(i); c.z += P.getZ(i); k++; } return c.divideScalar(k || 1); };
    const near = v(0, 0, 0); let el = 0, ek = 0; for (let i = 0; i < n; i++) if (S0.getX(i) > 1.85 && S0.getY(i) > .5 && near.fromBufferAttribute(P, i).distanceTo(J.elbowL) < .07) { el += along(S0.getX(i), S0.getY(i)); ek++; } el /= ek || 1;
    const R = { hips: v(0, J.hipL.y, J.hipL.z), chest: v(0, J.hipL.y + .16, 0), head: v(0, J.neck.y + .02, J.neck.z) };
    for (const [s, q] of [['L', 1], ['R', -1]]) {
      const side = (x) => x * q > 0; R['up' + s] = mean((x, y) => side(x) && arm(x, y) > .3 && Math.abs(along(x, y) - .15) < .25); R['lo' + s] = s === 'L' ? J.elbowL.clone() : mean((x, y) => side(x) && arm(x, y) > .9 && Math.abs(along(x, y) - el) < .2); R['ha' + s] = J['wrist' + s].clone();
      R['th' + s] = v(J.hipL.x * q, J.hipL.y - .02, J.hipL.z); R['sh' + s] = mean((x, y) => side(x) && Math.abs(y + 4.0) < .15); R['fo' + s] = J['foot' + s].clone();
    }
    const UP = { chest: 'hips', head: 'chest', upL: 'chest', upR: 'chest', loL: 'upL', loR: 'upR', haL: 'loL', haR: 'loR', thL: 'hips', thR: 'hips', shL: 'thL', shR: 'thR', foL: 'shL', foR: 'shR' }, names = Object.keys(R), id = (k) => names.indexOf(k);
    B = {}; rest = R; names.forEach((k) => { B[k] = new X.Bone(); }); names.forEach((k) => { const p = UP[k]; B[k].position.copy(R[k]); if (p) { B[k].position.sub(R[p]); B[p].add(B[k]); } });
    const sk = new Uint16Array(n * 4), sw = new Float32Array(n * 4), w = {};
    for (let i = 0; i < n; i++) {
      const x = S0.getX(i), y = S0.getY(i), a = arm(x, y), s = x > 0 ? 'L' : 'R', f = sm(el - .4, el + .4, along(x, y)); for (const k in w) delete w[k];
      if (a > 0) { w['up' + s] = a * (1 - f); w['lo' + s] = a * f; }
      const b = 1 - a, c = sm(.7, 2.3, y), leg = sm(.5, -.7, y), l = sm(-.22, .22, x), kn = sm(-3.5, -4.5, y); w.chest = b * c; w.hips = b * (1 - c) * (1 - leg);
      if (leg) { const g = b * (1 - c) * leg; w.thL = g * l * (1 - kn); w.thR = g * (1 - l) * (1 - kn); w.shL = g * l * kn; w.shR = g * (1 - l) * kn; }
      const top = Object.keys(w).sort((p, q) => w[q] - w[p]).slice(0, 4); let t = 0; for (const k of top) t += w[k]; top.forEach((k, j) => { sk[i * 4 + j] = id(k); sw[i * 4 + j] = w[k] / t; });
    }
    G.setAttribute('skinIndex', new X.BufferAttribute(sk, 4)); G.setAttribute('skinWeight', new X.BufferAttribute(sw, 4)); suit.material.skinning = true;
    const body = new X.SkinnedMesh(G, suit.material); body.castShadow = body.receiveShadow = true; body.frustumCulled = false; body.add(B.hips); MS.add(body); body.updateMatrixWorld(true); body.bind(new X.Skeleton(names.map((k) => B[k])));
    // Everything rigid rides on its bone.
    for (const o of F.g.children.slice()) { if (o === suit) continue; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const c = o.geometry.boundingBox.getCenter(v(0, 0, 0)).add(o.position), s = c.x > 0 ? 'L' : 'R', k = c.y > 1.45 ? 'head' : c.y < .3 ? 'fo' + s : 'ha' + s; o.position.sub(R[k]); o.frustumCulled = false; B[k].add(o); }
    // The flag: a tapered pole through the right fist, and the cloth.
    const pole = new X.Mesh(new X.CylinderGeometry(.009, .014, 1.35, 12).translate(0, .42, 0), new X.MeshStandardMaterial({ color: 0x9a7a52, roughness: .55 })), cap = new X.Mesh(new X.SphereGeometry(.017, 12, 10), new X.MeshStandardMaterial({ color: 0xdadde2, roughness: .25, metalness: .9 })); cap.position.y = 1.1; pole.add(cap); pole.castShadow = true;
    const grip = B.grip = new X.Group(); grip.add(pole); grip.position.copy(J.fingR).sub(R.haR).multiplyScalar(.85); B.haR.add(grip);
    makeCloth();
  }

  // ---- cloth: points on springs, pinned along the pole ---------------------------------------
  const NX = 15, NY = 10, W = .92, H = .62;
  function makeCloth() {
    const cv = document.createElement('canvas'); cv.width = 768; cv.height = 512; const c = cv.getContext('2d');
    c.fillStyle = '#f1f1ee'; c.fillRect(0, 0, 768, 512); c.fillStyle = '#101114'; for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) c.fillRect(i * 85.33, j * 85.33, 85.6, 85.6);
    c.globalAlpha = .07; for (let i = 0; i < 768; i += 3) { c.fillStyle = i % 2 ? '#fff' : '#000'; c.fillRect(i, 0, 1, 512); } for (let i = 0; i < 512; i += 3) { c.fillStyle = i % 2 ? '#fff' : '#000'; c.fillRect(0, i, 768, 1); }
    c.globalAlpha = .35; c.strokeStyle = '#555'; c.setLineDash([6, 4]); c.strokeRect(9, 9, 750, 494); c.globalAlpha = 1; c.setLineDash([]); c.fillStyle = '#e9e9e6'; c.fillRect(0, 0, 20, 512);
    const map = new X.CanvasTexture(cv); map.encoding = X.sRGBEncoding; map.anisotropy = 4;
    const g = new X.PlaneGeometry(W, H, NX - 1, NY - 1), m = new X.Mesh(g, new X.MeshStandardMaterial({ map, side: X.DoubleSide, roughness: .85 })); m.frustumCulled = false; m.castShadow = true; S.add(m); m.visible = false;
    cloth = { m, p: new Float32Array(NX * NY * 3), o: new Float32Array(NX * NY * 3), on: false, at: 0 };
  }
  const T = v(0, 0, 0), U = v(0, 0, 0);
  function flap(now) {
    const C = cloth, p = C.p, o = C.o, dx = W / (NX - 1), dy = H / (NY - 1); B.grip.updateWorldMatrix(true, false);
    const pin = (j, out) => out.set(0, 1.07 - j * dy, 0).applyMatrix4(B.grip.matrixWorld);
    if (!C.on || now - C.at > 400) { C.on = true; C.last = now; const wx0 = v(1, 0, 0).applyQuaternion(MS.quaternion); for (let j = 0; j < NY; j++) { pin(j, T); for (let i = 0; i < NX; i++) { const k = (j * NX + i) * 3; p[k] = o[k] = T.x - wx0.x * i * dx * .8; p[k + 1] = o[k + 1] = T.y - i * dx * .45; p[k + 2] = o[k + 2] = T.z - wx0.z * i * dx * .8 + Math.sin(i) * .01; } } }
    C.at = now; const n = Math.min(4, Math.max(1, Math.round((now - C.last) / 1000 * 90))), h = 1 / 90, tt = now / 1000; C.last = now;
    const a = MS.rotation.y, wx = -Math.cos(a), wz = Math.sin(a);                                  // a steady breeze across the track
    for (let s = 0; s < n; s++) {
      for (let j = 0; j < NY; j++) for (let i = 1; i < NX; i++) { const k = (j * NX + i) * 3, gu = 3.4 + 2.2 * Math.sin(tt * 2.1 + i * .3) + 1.6 * Math.sin(tt * 5.7 + j * .7 - i * .55), sw = 3.2 * Math.sin(tt * 8.3 - i * .62 + j * .25); for (let c = 0; c < 3; c++) { const q = p[k + c], vel = (q - o[k + c]) * .982; o[k + c] = q; p[k + c] = q + vel + h * h * (c === 1 ? -7.5 + sw * .3 : c === 0 ? wx * gu + wz * sw : wz * gu - wx * sw); } }
      for (let it = 0; it < 5; it++) {
        for (let j = 0; j < NY; j++) { pin(j, T); const k = j * NX * 3; p[k] = T.x; p[k + 1] = T.y; p[k + 2] = T.z; }
        const link = (a1, b1, L, st) => { const ax = p[b1] - p[a1], ay = p[b1 + 1] - p[a1 + 1], az = p[b1 + 2] - p[a1 + 2], d = Math.sqrt(ax * ax + ay * ay + az * az) || 1e-6, fa = (a1 / 3) % NX === 0 ? 0 : 1, fb = (b1 / 3) % NX === 0 ? 0 : 1, e = (d - L) / d * st / (fa + fb || 1); p[a1] += ax * e * fa; p[a1 + 1] += ay * e * fa; p[a1 + 2] += az * e * fa; p[b1] -= ax * e * fb; p[b1 + 1] -= ay * e * fb; p[b1 + 2] -= az * e * fb; };
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = (j * NX + i) * 3; if (i < NX - 1) link(k, k + 3, dx, 1); if (j < NY - 1) link(k, k + NX * 3, dy, 1); if (i < NX - 1 && j < NY - 1) link(k, k + NX * 3 + 3, Math.hypot(dx, dy), .35); if (i < NX - 2) link(k, k + 6, dx * 2, .12); if (j < NY - 2) link(k, k + NX * 6, dy * 2, .12); }
      }
      const fl = MS.position.y + .03; for (let k = 1; k < p.length; k += 3) if (p[k] < fl) p[k] = fl;
    }
    // Cloth works in world space; the mesh sits at the marshal's feet to keep the numbers small.
    const b = MS.position, q = C.m.geometry.attributes.position; C.m.position.copy(b); for (let k = 0; k < p.length; k += 3) q.setXYZ(k / 3, p[k] - b.x, p[k + 1] - b.y, p[k + 2] - b.z); q.needsUpdate = true; C.m.geometry.computeVertexNormals();
  }

  // ---- the performance -----------------------------------------------------------------------
  // Directions are in her own space: +x is her left, +z is ahead of her, towards the cars.
  const KEY = {
    upR: [[0, -.35, -.9, .25], [.55, -.35, -.75, .55], [1, -.42, .72, .34], [2.95, -.34, .86, .26], [3.22, -.22, -.55, .8], [3.6, -.3, -.85, .35], [5, -.28, -.95, .1]],
    loR: [[0, .1, -.25, .95], [.55, .05, .1, 1], [1, -.12, .98, .1], [2.95, -.06, 1, -.02], [3.22, .1, -.6, .75], [3.6, .05, -.75, .6], [5, .02, -.6, .8]],
    upL: [[0, .35, -.92, .1], [.95, .35, -.9, .2], [1.15, .5, -.12, .85], [1.65, .5, -.1, .85], [1.9, -.1, -.1, .98], [2.35, -.12, -.08, .98], [2.65, .42, .82, .3], [3, .42, .85, .25], [3.25, .5, -.6, .55], [3.9, .32, -.93, .05]],
    loL: [[0, .1, -.95, .3], [.95, .1, -.7, .7], [1.15, .42, -.1, .9], [1.65, .42, -.08, .9], [1.9, -.55, -.08, .82], [2.35, -.55, -.06, .82], [2.65, .1, .97, .15], [3, .06, 1, .1], [3.25, .3, -.5, .8], [3.9, .1, -.97, .2]],
    pole: [[0, -.25, .8, .45], [.55, -.2, .95, .2], [1, -.14, .97, .1], [2.95, -.1, 1, -.12], [3.22, .15, -.25, .95], [3.6, .1, -.12, .98], [5, .05, .25, .95]],
  };
  const at = (list, t, out) => { let i = 0; while (i < list.length - 2 && t > list[i + 1][0]) i++; const a = list[i], b = list[i + 1], k = sm(a[0], b[0], t); return out.set(a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k).normalize(); };
  const q1 = new Q4(), q2 = new Q4(), q3 = new Q4(), dir = v(0, 0, 0), rd = v(0, 0, 0), eu = new X.Euler();
  function limb(s, t, chest) {
    // Aim each bone from where it lay in the rest pose to where it should point.
    at(KEY['up' + s], t, dir); q1.setFromUnitVectors(rd.copy(rest['lo' + s]).sub(rest['up' + s]).normalize(), dir); B['up' + s].quaternion.copy(q3.copy(chest).invert()).multiply(q1);
    at(KEY['lo' + s], t, dir); q2.setFromUnitVectors(rd.copy(rest['ha' + s]).sub(rest['lo' + s]).normalize(), dir); B['lo' + s].quaternion.copy(q3.copy(q1).invert()).multiply(q2); return q2;
  }
  function pose(t) {
    if (!B) build(); const now = performance.now(), s = now / 1000, drop = sm(3.0, 3.22, t) * (1 - sm(3.5, 4.4, t)), up = sm(.6, 1, t) * (1 - sm(3, 3.2, t));
    const look = sm(1, 1.2, t) * (1 - sm(1.7, 1.95, t)) - sm(1.75, 1.95, t) * (1 - sm(2.4, 2.7, t)), sway = Math.sin(s * 1.5) * .02, br = Math.sin(s * 2.4) * .008;
    B.hips.position.set(rest.hips.x + .02 + sway * .5, rest.hips.y - .17 * drop - .004, rest.hips.z - .06 * drop); B.hips.rotation.set(.12 * drop, look * .1, .035 + sway * .4);
    B.chest.rotation.set(-.05 * up + .5 * drop + br, look * .16, -.05 - sway * .5); B.hips.updateMatrix(); const chest = q1.clone().setFromEuler(eu.copy(B.hips.rotation)).multiply(new Q4().setFromEuler(B.chest.rotation));
    B.head.rotation.set(-.4 * drop + .03, look * .42, .02);
    // Legs: the feet stay planted while the hips move.
    for (const [k, q] of [['L', 1], ['R', -1]]) {
      const hx = B.hips.position.x - rest.hips.x, a = Math.acos(Math.min(1, 1 - .17 * drop / .82)) * (q > 0 ? 1 : .95), roll = Math.asin(Math.max(-.3, Math.min(.3, hx / .85)));
      B['th' + k].rotation.set(-a - B.hips.rotation.x, 0, -B.hips.rotation.z - roll); B['sh' + k].rotation.set(a * 2 * .98, 0, 0); B['fo' + k].rotation.set(-a * .96, 0, roll);
    }
    limb('L', t, chest); const f = limb('R', t, chest);
    // The pole points where the performance says, whatever the wrist does.
    at(KEY.pole, t, dir); q3.setFromUnitVectors(rd.set(0, 1, 0), dir); B.grip.quaternion.copy(q2.copy(f).invert()).multiply(q3);
    MS.updateMatrixWorld(true); flap(now); cloth.m.visible = true;
  }
  (function watch() { if (cloth && cloth.m.visible && !MS.visible) { cloth.m.visible = false; cloth.on = false; } requestAnimationFrame(watch); })();
  window.marshal = { build, pose, get bones() { return B; } };
})();
