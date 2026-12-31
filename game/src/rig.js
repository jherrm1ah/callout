// A skeleton for the drivers' bodies (DRIVERS.figure), shared by everyone who moves: the start marshal, the driver
// in the Car Concept, and the driver who jumps on the car. Bones: hips, chest, head, and for L and R: up (upper arm),
// lo (forearm), ha (hand), th (thigh), sh (shin), fo (foot).
// Exposes window.RIG {make(figure, parent), solve(rig, pose), bake(rig)}.
(() => {
  if (typeof THREE === 'undefined' || !window.DRIVERS) return;
  const X = THREE, V3 = X.Vector3, Q4 = X.Quaternion, sm = DRIVERS.sm, v = (x, y, z) => new V3(x, y, z);
  const UP = { chest: 'hips', head: 'chest', upL: 'chest', upR: 'chest', loL: 'upL', loR: 'upR', haL: 'loL', haR: 'loR', thL: 'hips', thR: 'hips', shL: 'thL', shR: 'thR', foL: 'shL', foR: 'shR' };

  /** Puts bones in a figure and hangs it in `parent`. Gives {g, B (bones), rest (joints at rest), names, body, J, F}. */
  function make(F, parent) {
    const g = parent || new X.Group(), J = F.J, suit = F.g.children.find((m) => m.geometry && m.geometry.attributes.bn), G = suit.geometry, P = G.attributes.position, S0 = G.attributes.bp, n = P.count;
    // `bp` is the same body in one shared pose, so limbs are told apart there and measured on the real pose.
    const along = (x, y) => (Math.abs(x) - 1.75) * .77 + (5.1 - y) * .64, arm = (x, y) => y > .5 ? sm(1.45, 2.1, Math.abs(x)) * sm(-2.1, -1.4, (Math.abs(x) - 1.75) * .64 + (y - 5.1) * .77) : 0;
    const mean = (f) => { const c = v(0, 0, 0); let k = 0; for (let i = 0; i < n; i++) if (f(S0.getX(i), S0.getY(i), i)) { c.x += P.getX(i); c.y += P.getY(i); c.z += P.getZ(i); k++; } return c.divideScalar(k || 1); };
    const near = v(0, 0, 0); let el = 0, ek = 0; for (let i = 0; i < n; i++) if (S0.getX(i) > 1.85 && S0.getY(i) > .5 && near.fromBufferAttribute(P, i).distanceTo(J.elbowL) < .07) { el += along(S0.getX(i), S0.getY(i)); ek++; } el = ek ? el / ek : 1.25;
    const R = { hips: v(0, J.hipL.y, J.hipL.z), chest: v(0, J.hipL.y + .16, 0), head: v(0, J.neck.y + .02, J.neck.z) };
    for (const [s, q] of [['L', 1], ['R', -1]]) {
      const side = (x) => x * q > 0; R['up' + s] = mean((x, y) => side(x) && arm(x, y) > .3 && Math.abs(along(x, y) - .15) < .25); R['lo' + s] = s === 'L' ? J.elbowL.clone() : mean((x, y) => side(x) && arm(x, y) > .9 && Math.abs(along(x, y) - el) < .2); R['ha' + s] = J['wrist' + s].clone();
      R['th' + s] = v(J.hipL.x * q, J.hipL.y - .02, J.hipL.z); R['sh' + s] = mean((x, y) => side(x) && Math.abs(y + 4.0) < .15); R['fo' + s] = J['foot' + s].clone();
    }
    const names = Object.keys(R), id = (k) => names.indexOf(k), B = {};
    names.forEach((k) => { B[k] = new X.Bone(); }); names.forEach((k) => { const p = UP[k]; B[k].position.copy(R[k]); if (p) { B[k].position.sub(R[p]); B[p].add(B[k]); } });
    const sk = new Uint16Array(n * 4), sw = new Float32Array(n * 4), w = {};
    for (let i = 0; i < n; i++) {
      const x = S0.getX(i), y = S0.getY(i), a = arm(x, y), s = x > 0 ? 'L' : 'R', f = sm(el - .4, el + .4, along(x, y)); for (const k in w) delete w[k];
      if (a > 0) { w['up' + s] = a * (1 - f); w['lo' + s] = a * f; }
      const b = 1 - a, c = sm(.7, 2.3, y), leg = sm(.5, -.7, y), l = sm(-.22, .22, x), kn = sm(-3.5, -4.5, y); w.chest = b * c; w.hips = b * (1 - c) * (1 - leg);
      if (leg) { const q = b * (1 - c) * leg; w.thL = q * l * (1 - kn); w.thR = q * (1 - l) * (1 - kn); w.shL = q * l * kn; w.shR = q * (1 - l) * kn; }
      const top = Object.keys(w).sort((p, q) => w[q] - w[p]).slice(0, 4); let t = 0; for (const k of top) t += w[k]; top.forEach((k, j) => { sk[i * 4 + j] = id(k); sw[i * 4 + j] = w[k] / t; });
    }
    G.setAttribute('skinIndex', new X.BufferAttribute(sk, 4)); G.setAttribute('skinWeight', new X.BufferAttribute(sw, 4)); suit.material.skinning = true;
    const body = new X.SkinnedMesh(G, suit.material); body.castShadow = body.receiveShadow = true; body.frustumCulled = false; body.add(B.hips); g.add(body); body.updateMatrixWorld(true); body.bind(new X.Skeleton(names.map((k) => B[k])));
    const fold = suit.material.cloth; if (fold) CLOTH.joints(body, fold, [['upL', 'loL', 'haL', .215], ['upR', 'loR', 'haR', .215], ['thL', 'shL', 'foL', .21], ['thR', 'shR', 'foR', .21], [null, 'thL', 'shL', .27], [null, 'thR', 'shR', .27]].map(([a, b, c, f]) => [a && B[a], B[b], B[c], f]));
    // Everything rigid rides on its bone.
    for (const o of F.g.children.slice()) { if (o === suit) continue; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const c = o.geometry.boundingBox.getCenter(v(0, 0, 0)).add(o.position), s = c.x > 0 ? 'L' : 'R', k = c.y > J.neck.y * .9 ? 'head' : c.y < .3 ? 'fo' + s : 'ha' + s; o.position.sub(R[k]); o.frustumCulled = false; B[k].add(o); }
    const len = {}; for (const s of ['L', 'R']) for (const [a, b, k] of [['up', 'lo', 'a'], ['lo', 'ha', 'b'], ['th', 'sh', 'c'], ['sh', 'fo', 'd']]) len[k + s] = R[a + s].distanceTo(R[b + s]);
    return { g, B, rest: R, names, body, J, F, len, fold };
  }

  const e = new X.Euler(), a1 = v(0, 0, 0), a2 = v(0, 0, 0), a3 = v(0, 0, 0), d1 = v(0, 0, 0), d2 = v(0, 0, 0), r1 = v(0, 0, 0), Qi = new Q4(), Qh = new Q4(), Qc = new Q4(), Qa = new Q4(), Qb = new Q4(), Qt = new Q4();
  const eul = (r, q) => q.setFromEuler(e.set(r[0] || 0, r[1] || 0, r[2] || 0, 'YXZ'));
  /**
   * Poses the rig. All in the rig's own space, in metres: x to its left, z ahead.
   * pose {hips [x,y,z], turn [x,y,z] of the hips, chest [x,y,z], head [x,y,z],
   *       haL, haR (wrists), foL, foR (ankles) : where they go, elL, elR, knL, knR : which way the joint points,
   *       fL, fR : turn of the foot [x,y,z] or nothing to leave it on the shin, hL, hR : turn of the hand likewise}
   */
  function solve(r, p) {
    const { B, rest: R, len } = r; B.hips.position.set(p.hips[0], p.hips[1], p.hips[2]); eul(p.turn || [0, 0, 0], Qh); B.hips.quaternion.copy(Qh); eul(p.chest || [0, 0, 0], B.chest.quaternion); Qc.copy(Qh).multiply(B.chest.quaternion); eul(p.head || [0, 0, 0], B.head.quaternion);
    const chestAt = a3.copy(R.chest).sub(R.hips).applyQuaternion(Qh).add(B.hips.position).clone();
    for (const s of ['L', 'R']) {
      const q = s === 'L' ? 1 : -1;
      limb(r, 'th' + s, 'sh' + s, 'fo' + s, a1.copy(R['th' + s]).sub(R.hips).applyQuaternion(Qh).add(B.hips.position), Qh, p['fo' + s], p['kn' + s] || [q * .15, .3, 1], len['c' + s], len['d' + s], p['f' + s], p.give);
      limb(r, 'up' + s, 'lo' + s, 'ha' + s, a1.copy(R['up' + s]).sub(R.chest).applyQuaternion(Qc).add(chestAt), Qc, p['ha' + s], p['el' + s] || [q * .6, -.8, -.5], len['a' + s], len['b' + s], p['h' + s]);
    }
  }
  /** How far a leg of length L goes for a point at d: near its full length it gives way bit by bit, so that a knee never snaps straight. g: how much of that. */
  const give = (d, L, g) => { const a = L * .93, m = L * .065; return g && d > a ? d + (a + m * (1 - Math.exp((a - d) / m)) - d) * g : d; };
  function limb(r, u, l, h, from, Q0, to, pole, A, C, turn, g) {
    const { B, rest: R } = r; d1.set(to[0], to[1], to[2]).sub(from); const d = Math.min(give(d1.length(), A + C, g), (A + C) * .999); d1.normalize();
    // The bend: along the line to the target, and out towards where the joint should point.
    d2.set(pole[0], pole[1], pole[2]); d2.addScaledVector(d1, -d2.dot(d1)); if (d2.lengthSq() < 1e-6) d2.set(0, 0, 1); d2.normalize(); const k = (A * A - C * C + d * d) / (2 * d), o = Math.sqrt(Math.max(0, A * A - k * k));
    a2.copy(d1).multiplyScalar(k).addScaledVector(d2, o); const end = d1.multiplyScalar(d).sub(a2).normalize(); a2.normalize();
    Qi.copy(Q0).invert(); B[u].quaternion.setFromUnitVectors(r1.copy(R[l]).sub(R[u]).normalize(), a2.applyQuaternion(Qi)); Qa.copy(Q0).multiply(B[u].quaternion);
    Qi.copy(Qa).invert(); B[l].quaternion.setFromUnitVectors(r1.copy(R[h]).sub(R[l]).normalize(), end.applyQuaternion(Qi)); Qb.copy(Qa).multiply(B[l].quaternion);
    if (turn) { eul(turn, Qt); B[h].quaternion.copy(Qb).invert().multiply(Qt); } else B[h].quaternion.identity();
    if (h[0] === 'f') ankle(r, h, Qb, to[1]);
  }

  /** An ankle turns as far as one can: the toes up to the shin by 27 degrees, down by 50, and little to the sides. What is over, the toes take up: they stay flat on the ground while the heel is up. */
  function ankle(r, h, Qs, y) {
    const { B, rest: R } = r, q = B[h].quaternion, s = h[2]; e.setFromQuaternion(q, 'YXZ'); e.x = soft(e.x, -.47, .87); e.y = soft(e.y, -.40, .40); e.z = soft(e.z, -.30, .30); q.setFromEuler(e); const to = B['to' + s]; if (!to) return;
    // How far the ball of the foot is above the ground, and which way the sole looks: bent only when the toes would go into the ground or stand on it.
    Qt.copy(Qs).multiply(q); r1.set(0, 0, 1).applyQuaternion(Qt); const down = -Math.asin(Math.max(-1, Math.min(1, r1.y))), T = r.toe[s]; r1.set(0, T.y, T.z).applyQuaternion(Qt); const over = y + r1.y - .012, on = 1 - sm(.0, .09, over); to.rotation.set(-Math.max(0, Math.min(1.0, down)) * on, 0, 0);
  }
  /** Within a and b, coming to rest there and not stopping dead. */
  const soft = (x, a, b) => { const m = .12; return x > b - m ? b - m + m * (1 - Math.exp((b - m - x) / m)) : x < a + m ? a + m - m * (1 - Math.exp((x - a - m) / m)) : x; };

  /** The pose as it stands, as plain meshes: no bones, nothing to work out while driving. `keep(mesh)` may leave parts out. */
  function bake(r, keep) {
    const out = new X.Group(), g = r.g, inv = new X.Matrix4(); g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert();
    const body = r.body, G = body.geometry, n = G.attributes.position.count, P = new Float32Array(n * 3), M = r.names.map((k, i) => new X.Matrix4().multiplyMatrices(inv, r.B[k].matrixWorld).multiply(body.skeleton.boneInverses[i]).multiply(body.bindMatrix)), a = v(0, 0, 0), b = v(0, 0, 0);
    for (let i = 0; i < n; i++) { b.set(0, 0, 0); for (let j = 0; j < 4; j++) { const w = G.attributes.skinWeight.array[i * 4 + j]; if (w) b.addScaledVector(a.fromBufferAttribute(G.attributes.position, i).applyMatrix4(M[G.attributes.skinIndex.array[i * 4 + j]]), w); } P[i * 3] = b.x; P[i * 3 + 1] = b.y; P[i * 3 + 2] = b.z; }
    const q = new X.BufferGeometry(); for (const k in G.attributes) if (!/^(position|normal|skin)/.test(k)) q.setAttribute(k, G.attributes[k]); q.setAttribute('position', new X.BufferAttribute(P, 3)); q.setIndex(G.index); q.computeVertexNormals(); body.material.skinning = false;
    const m0 = new X.Mesh(q, body.material); m0.castShadow = m0.receiveShadow = true; out.add(m0);
    r.B.hips.traverse((o) => { if (!o.isMesh || (keep && !keep(o))) return; const m = new X.Mesh(o.geometry, o.material); m.name = o.name; new X.Matrix4().multiplyMatrices(inv, o.matrixWorld).decompose(m.position, m.quaternion, m.scale); m.castShadow = o.castShadow; out.add(m); });
    return out;
  }
  /** Where hands that close (GRIP) come in place of the stiff ones: those go, and the ends of the sleeves narrow for a cuff. */
  function sleeves(r) {
    for (const s of ['L', 'R']) { const B = r.B['ha' + s]; for (const o of B.children.slice()) B.remove(o); const G = r.body.geometry, P = G.attributes.position, a = r.rest['lo' + s], b = r.rest['ha' + s], d = b.clone().sub(a), l = d.length(), q = new V3(), c = new V3(); d.divideScalar(l); for (let i = 0; i < P.count; i++) { if (G.attributes.bp && G.attributes.bp.getY(i) < .9) continue; q.fromBufferAttribute(P, i).sub(a); const t = q.dot(d); if (t < l - .095 || t > l + .1 || q.lengthSq() - t * t > .0064) continue; c.copy(a).addScaledVector(d, Math.min(t, l - .02)); q.add(a).sub(c).addScaledVector(d, -Math.max(0, t - l + .02)).multiplyScalar(1 - .34 * Math.min(1, (t - l + .095) / .03)).add(c); P.setXYZ(i, q.x, q.y, q.z); } }
  }
  window.RIG = { make, solve, bake, sleeves, give };
})();
