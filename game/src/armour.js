// Real suits of armour for the driver on foot in Riftfall: a modelled and rigged body per outfit (game/assets/armour/<outfit id>.glb, made by tools/armour.py),
// with the driver's own head standing in the collar, as on the Drivers screen. An outfit without a model of its own keeps the body
// from DRIVERS.figure. The files are heavy, so one is only fetched when its outfit is looked at, or worn when Riftfall is opened.
// The models: 1 unit tall, feet at y -.5, looking along +x, 40 bones (bone_0..39) at rest without turns, clips idle, walk and run, no head.
// Without a rifle the driver stands at ease: that is how the Drivers screen shows them (locker.js).
// Exposes window.ARMOUR {has(id), get(id), make(id, driver, rifle)}.
(() => {
  if (typeof THREE === 'undefined' || !THREE.GLTFLoader || !window.DRIVERS || !window.PICS || !PICS.armour) return;
  const X = THREE, V3 = X.Vector3, Q4 = X.Quaternion, PI = Math.PI, got = {}, ready = {}, pure = {}, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  // hips, spine, chest, neck, head; then for L and R: collar bone, upper arm, forearm, hand, thigh, shin, foot
  const BONE = { hips: 0, sp1: 1, sp2: 2, chest: 3, neck: 4, head: 5, clL: 6, upL: 7, loL: 8, haL: 9, clR: 19, upR: 20, loR: 21, haR: 22, thL: 32, shL: 33, foL: 34, toL: 35, thR: 36, shR: 37, foR: 38, toR: 39 };
  const HIPX = .084, NECK = .386, STRIDE = { walk: 2.2, run: 4.2 };                 // where the hips stand, the collar; metres per turn of a clip
  // The inside of a cape or a skirt is lining: dark and dull (onBeforeCompile). Up close every surface has a grain of its own: a weave
  // where it is cloth, hammering and scratches where it is metal. One small tile holds both: slopes of the weave in r and g, of the metal in b and a.
  let tile = null; const grain = () => {
    if (tile) return tile; const N = 128, d = new Uint8Array(N * N * 4), h1 = new Float32Array(N * N), h2 = new Float32Array(N * N), at = (h, i, j) => h[(j + N) % N * N + (i + N) % N]; let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = i >> 3, b = j >> 3, over = (a + b) % 2, u = (i % 8 + .5) / 8, v = (j % 8 + .5) / 8; h1[j * N + i] = Math.sin((over ? v : u) * PI) * (.6 + .4 * Math.sin((over ? u : v) * PI)) + r() * .12; }
    for (let k = 0; k < 90; k++) { const x = r() * N, y = r() * N, q = 5 + r() * 9, f = .25 + r() * .5; for (let j = -q | 0; j <= q; j++) for (let i = -q | 0; i <= q; i++) { const e = 1 - (i * i + j * j) / (q * q); if (e > 0) h2[((y | 0) + j + N) % N * N + ((x | 0) + i + N) % N] -= e * e * f; } }
    for (let k = 0; k < 34; k++) { let x = r() * N, y = r() * N; const a = r() * 6.3, l = 10 + r() * 40, f = .3 + r() * .5; for (let q = 0; q < l; q++) { h2[((y | 0) + N * 4) % N * N + ((x | 0) + N * 4) % N] -= f; x += Math.cos(a); y += Math.sin(a); } }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (j * N + i) * 4, e = (h, m) => [clamp(127.5 + (at(h, i - 1, j) - at(h, i + 1, j)) * m, 0, 255), clamp(127.5 + (at(h, i, j - 1) - at(h, i, j + 1)) * m, 0, 255)]; const [a, b] = e(h1, 95), [c, q] = e(h2, 120); d[k] = a; d[k + 1] = b; d[k + 2] = c; d[k + 3] = q; }
    tile = new X.DataTexture(d, N, N, X.RGBAFormat); tile.wrapS = tile.wrapT = X.RepeatWrapping; tile.generateMipmaps = true; tile.minFilter = X.LinearMipmapLinearFilter; tile.magFilter = X.LinearFilter; tile.anisotropy = 4; tile.needsUpdate = true; return tile;
  };
  const FINE = `vec3 mapN = texture2D( normalMap, vUv ).xyz * 2.0 - 1.0; mapN.xy *= normalScale; { vec4 q1 = texture2D( uGrain, vUv * 34. ), q2 = texture2D( uGrain, vUv * 13. ); float mk = smoothstep( .15, .5, metalnessFactor ); vec2 w = mix( ( q1.xy - .5 ) * .55, ( q2.zw - .5 ) * .75, mk ); mapN.xy += w * uFine; roughnessFactor = clamp( roughnessFactor + ( .5 - abs( q2.z - .5 ) * 3. ) * .10 * mk, .05, 1. ); }
    normal = perturbNormal2Arb( -vViewPosition, normal, mapN, faceDirection );
    { float soft = 1. - smoothstep( .12, .45, metalnessFactor ); vec2 fo = clothFold( vFo, vRp ) * soft; vec3 vp = -vViewPosition, sx = dFdx( vp ), sy = dFdy( vp ), ca = cross( sy, normal ), cb = cross( normal, sx ); float det = dot( sx, ca ) * faceDirection; vec3 gr = sign( det ) * ( dFdx( fo.x ) * ca + dFdy( fo.x ) * cb ) * .8; normal = normalize( abs( det ) * normal - gr ); diffuseColor.rgb *= 1. - .38 * fo.y; }`;
  const fine = (q, k, m) => { Object.assign(q.uniforms, m.cloth); CLOTH.bend(q); q.uniforms.uGrain = { value: grain() }; q.uniforms.uFine = { value: k || 1 };      /* k: less of it on a suit that is drawn finely itself */ q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uGrain; uniform float uFine;' + CLOTH.VARY + CLOTH.FOLD).replace('#include <normal_fragment_maps>', FINE); };
  // A cape has two bones of its own (cape_0 at the shoulders, cape_1 halfway): it hangs, sways, and streams behind a runner.
  const has = (id) => !!(id && PICS.armour[id]);
  // How a surface is drawn; every body has its own, since its joints fold its own cloth.
  const wire = (m) => { const bare = m.userData.glow == null; m.cloth = CLOTH.uniforms(); m.cloth.uPuff.value = .5; m.customProgramCacheKey = () => 'armour' + bare; m.onBeforeCompile = bare ? (q) => fine(q, 1, m) : (q) => { fine(q, m.userData.grain, m); q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb *= .3;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n if (!gl_FrontFacing) { metalnessFactor = 0.; roughnessFactor = 1.; }').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (!gl_FrontFacing) totalEmissiveRadiance *= .2;').replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'if (!gl_FrontFacing) outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;\n gl_FragColor = vec4( outgoingLight, diffuseColor.a );'); }; return m; };
  const FOLDS = [['upL', 'loL', 'haL', .23], ['upR', 'loR', 'haR', .23], ['thL', 'shL', 'foL', .20], ['thR', 'shR', 'foR', .20], [null, 'thL', 'shL', .25], [null, 'thR', 'shR', .25]];
  /** Fetches the model of an outfit, once. Gives null when there is none, or when it does not arrive. */
  function get(id) {
    if (!has(id)) return Promise.resolve(null);
    return got[id] = got[id] || fetch(PICS.armour[id]).then((r) => { if (!r.ok) throw new Error('armour ' + r.status); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => new X.GLTFLoader().parse(b, '', ok, no)))
      .then((g) => { g.scene.traverse((o) => { if (!o.isMesh) return; const m = o.material; o.frustumCulled = false; const glow = m.userData.glow; if (glow == null) { m.color.setRGB(.74, .62, .56); m.metalness = .3; m.roughness = .9; m.normalScale.multiplyScalar(.6); } else { m.color.setScalar(.8); } wire(m); m.emissive.setScalar(1); m.emissiveMap = m.map; m.emissiveIntensity = glow == null ? .2 : glow; m.envMapIntensity = .55; m.side = X.DoubleSide; m.map.anisotropy = 4; }); return (pure[id] = twin(g.scene), ready[id] = g); })
      .catch((e) => { console.warn('armour', e); delete got[id]; return null; });
  }

  /** Another body like it, with bones of its own; shapes and surfaces are shared. */
  function twin(o) { const c = o.clone(true), of = new Map(), A = [], B = []; o.traverse((q) => A.push(q)); c.traverse((q) => B.push(q)); A.forEach((q, i) => of.set(q, B[i])); A.forEach((q, i) => { if (q.isSkinnedMesh) { const m = q.material.clone(); m.skinning = true; B[i].material = wire(m); } if (q.isSkinnedMesh) B[i].bind(new X.Skeleton(q.skeleton.bones.map((b) => of.get(b)), q.skeleton.boneInverses), q.bindMatrix); }); return c; }

  /** The head's mesh runs down to the shoulders, which would show through the collar: only the neck stays. */
  function trim(head, J) {
    for (const o of head.children) {
      const G = o.geometry, I = G && G.index, P = G && G.attributes.position; if (!I || o.name === 'eye') continue; const out = [], a = I.array, low = (i) => { const y = P.getY(i) + o.position.y; return y < J.y - .1 || y < J.y + .035 && (Math.abs(P.getX(i) + o.position.x - J.x) > .07 || P.getZ(i) + o.position.z < J.z - .05); };
      for (let i = 0; i < a.length; i += 3) if (!(low(a[i]) || low(a[i + 1]) || low(a[i + 2]))) out.push(a[i], a[i + 1], a[i + 2]); if (out.length < a.length) G.setIndex(out);
    }
  }

  /** The model's own stiff hands go: GRIP's hands, which close on things, come in their place. */
  function gloves(skin) {
    for (const o of skin) { const G = o.geometry; if (G.userData.cut || !G.index) continue; G.userData.cut = 1; const n = o.skeleton.bones.map((b) => { const m = /^bone_(\d+)$/.exec(b.name), i = m ? +m[1] : -1; return i >= 9 && i <= 18 || i >= 22 && i <= 31; }), I = G.index.array, J = G.attributes.skinIndex, W = G.attributes.skinWeight, hand = (i) => { let t = 0; for (const c of ['X', 'Y', 'Z', 'W']) if (n[J['get' + c](i)]) t += W['get' + c](i); return t / (W.normalized && W.array instanceof Uint8Array && W.getX(i) > 1 ? 255 : 1); }, out = []; const all = new Float32Array(J.count); let top = 0; for (let i = 0; i < J.count; i++) top = Math.max(top, all[i] = hand(i)); for (let i = 0; i < I.length; i += 3) if (all[I[i]] + all[I[i + 1]] + all[I[i + 2]] < top * 1.8) out.push(I[i], I[i + 1], I[i + 2]); G.setIndex(out); }
  }

  /** The driver `sel` in the armour, holding `rifle`, or nothing; null while the model is not there. hero: in the stance and with the weapon of HERO, for the Drivers screen. Gives a group: soles at y 0, looking along +z. userData.tick(dt, v) moves it; */
  function make(id, sel, rifle, hero, other) {
    const src = ready[id]; if (!src) return null;
    // Every body is a copy with bones of its own. The player has up to three at once (one for each weapon, one in the lobby): sharing one model left the others empty.
    const face = (SUITDATA.of(id) || {}).head; if (face === 2) sel = 'yuki';      // an outfit that is somebody: always the same face, whoever drives
    let FLOOR = -.5; pure[id].traverse((o) => { if (o.isMesh && o.material.userData.floor) FLOOR = o.material.userData.floor; });      // where the soles are: some have longer legs
    const g = new X.Group(), F = DRIVERS.figure(sel, {}), J = F.J.neck, k = J.y / (NECK - FLOOR), body = twin(pure[id]), B = {}, mix = new X.AnimationMixer(body), act = {};
    const skin = []; body.traverse((o) => { if (!o.isSkinnedMesh) return; skin.push(o); const m = o.material, w = m.userData.day = m.userData.day || [m.envMapIntensity, m.emissiveIntensity]; m.envMapIntensity = w[0] * (rifle ? 1 : 2.6); m.emissiveIntensity = w[1] + (rifle ? 0 : .10); /* the garage is dark: more of its light there */ }); for (const o of skin) o.skeleton.pose(); const bone = (i) => skin[0].skeleton.bones.find((b) => b.name === 'bone_' + i); for (const n in BONE) B[n] = bone(BONE[n]); for (const o of skin) if (o.material.cloth) CLOTH.joints(o, o.material.cloth, FOLDS.map(([p, q, r, f]) => [p && B[p], B[q], B[r], f])); const cape = [0, 1].map((i) => body.getObjectByName('cape_' + i)).filter(Boolean); for (const o of cape.length ? skin : []) { const S = o.skeleton, i = S.bones.indexOf(cape[0]); if (i >= 0) o.material.cloth.uWave.value.set(0, 0, new V3().setFromMatrixPosition(S.boneInverses[i].clone().invert()).y, i); } const old = B.head.getObjectByName('driver-head'); if (old) B.head.remove(old); for (const s of ['L', 'R']) { const o = B['lo' + s].getObjectByName('driver-cuff'); if (o) B['lo' + s].remove(o); }
    if (hero && window.HERO) HERO.stern(F.g, F.J, HERO.STERN[id]); const turn = new X.Group(); turn.rotation.y = -PI / 2; turn.scale.setScalar(k); turn.position.set(0, -FLOOR * k, -HIPX * k); turn.add(body); g.add(turn); g.updateMatrixWorld(true);
    const rest = {}; for (const n in B) rest[n] = B[n].position.clone();
    // The driver's own head, set in the collar.
    const head = new X.Group(); head.name = 'driver-head'; for (const o of F.g.children.slice()) if (!F.parts.includes(o)) head.add(o); for (const p of F.parts) p.geometry.dispose(); trim(head, J); if (face === 1) head.visible = false; if (face === 2) for (const o of head.children) if (o.name === 'locks') o.visible = false;      // a helmet of its own; or hair of its own
    const at = B.neck.getWorldPosition(new V3()); const hs = face ? 1 : .94; head.scale.setScalar(hs); head.position.set(at.x - J.x * hs, J.y * (1 - hs) - .05, at.z - J.z * hs + .015); g.add(head); head.updateMatrixWorld(true); B.head.attach(head);
    // What they carry hangs between the shoulders (HANDS.carry moves it); both hands reach for it.
    const gun = new X.Group(), size = F.J.wristR.distanceTo(F.J.fingR) / DRIVERS.palm(sel, 'R').size, pair = () => GRIP.pair(g, rifle, { id: sel, size, scale: 1, span: .29 * size, bare: !!other }); let grip = rifle ? pair() : null, arms = rifle ? HANDS.carry(rifle) : { blade: true, up: 0, hot: 0, yaw: 0, twist: 0, tick() {} }; const bare = rifle ? null : { R: GRIP.slack(GRIP.hand('R', sel, { scale: size })), L: GRIP.slack(GRIP.hand('L', sel, { scale: size })) }; gun.name = 'driver-gun'; if (rifle) gun.add(rifle); else g.add(bare.R.g, bare.L.g); gun.position.set(0, B.chest.getWorldPosition(new V3()).y, 0); g.add(gun); gun.updateMatrixWorld(true); const gunY = gun.position.y, chestY = gunY, mt = new X.Matrix4(), sh = { R: { at: new V3(), l: 0 }, L: { at: new V3(), l: 0 } }, gi = new X.Matrix4(); gloves(skin);
    for (const n of ['idle', 'walk', 'run']) { act[n] = mix.clipAction(src.animations.find((a) => a.name === n)); act[n].play(); act[n].setEffectiveWeight(n === 'idle' ? 1 : 0); }
    const len = {}; for (const s of ['L', 'R']) { len['a' + s] = rest['lo' + s].length(); len['b' + s] = rest['ha' + s].length(); }

    // An arm that reaches a point: `to` and `pole` in the model's own space, Q the turn of the collar bone there.
    const Q = new Q4(), Qi = new Q4(), a = new V3(), b = new V3(), c = new V3(), d = new V3(), inv = new X.Matrix4();
    function reach(s, to, pole) {
      const A = len['a' + s], C = len['b' + s]; Q.identity(); for (const n of ['hips', 'sp1', 'sp2', 'chest', 'cl' + s]) Q.multiply(B[n].quaternion);
      a.setFromMatrixPosition(B['up' + s].matrixWorld).applyMatrix4(inv); b.copy(to).sub(a); const l = Math.min(b.length(), (A + C) * .995); b.normalize(); c.copy(pole).addScaledVector(b, -pole.dot(b)).normalize();
      const x = (A * A - C * C + l * l) / (2 * l), h = Math.sqrt(Math.max(0, A * A - x * x)); d.copy(b).multiplyScalar(x).addScaledVector(c, h); b.multiplyScalar(l).sub(d).normalize(); d.normalize();
      B['up' + s].quaternion.setFromUnitVectors(a.copy(rest['lo' + s]).normalize(), d.applyQuaternion(Qi.copy(Q).invert())); Q.multiply(B['up' + s].quaternion);
      B['lo' + s].quaternion.setFromUnitVectors(a.copy(rest['ha' + s]).normalize(), b.applyQuaternion(Qi.copy(Q).invert())); B['ha' + s].quaternion.identity();
    }
    // The driver's own stance, as HERO has it for the bare body: x to their left there is -z here, ahead is x.
    let own = null, eyes = []; const W = hero && !rifle && window.HERO ? HERO.of(sel) : null, polW = {}, upAt = (s, o) => o.setFromMatrixPosition(B['up' + s].matrixWorld).applyMatrix4(gi2);
    function stand(dt) {
      gi2.copy(g.matrixWorld).invert(); if (!own) { own = HERO.hold(g, sel, { size, len: (len.aL + len.bL) * k, wide: .035 }); for (const s of ['R', 'L']) { polW[s] = new V3(); g.remove(bare[s].g); } head.traverse((o) => { if (o.name === 'eye') eyes.push(o); }); }
      const h = own.step(dt, upAt); for (const s of ['R', 'L']) { const e = h.el[s]; polW[s].set(e[2], e[1], -e[0]); } for (const s of ['R', 'L']) reach(s, t0.copy(h[s]).applyMatrix4(g.matrixWorld).applyMatrix4(inv), polW[s]); for (const e of eyes) e.rotation.set(-W.head[0] * h.k * .9, 0, 0);
    }
    // At ease: the arms hang clear of the plates on the hips, the palms to the body.
    const px = new V3(), py = new V3(), pz = new V3(), pm = new X.Matrix4(), gi2 = new X.Matrix4(), pole = new V3(-1, -.1, 0);
    function ease() {
      gi2.copy(g.matrixWorld).invert(); for (const s of ['R', 'L']) {
        const w = s === 'L' ? 1 : -1, l = (len['a' + s] + len['b' + s]) * k, h = bare[s].g, b1 = Math.sin(T * 1.9) * .003; t0.setFromMatrixPosition(B['up' + s].matrixWorld).applyMatrix4(gi2); t0.x += w * (l * .30 + b1); t0.y -= l * .90 - b1; t0.z += l * .13;
        h.position.copy(t0); px.set(w * .10, -1, .16).normalize(); pz.set(-w, -.08, -.30); pz.addScaledVector(px, -pz.dot(px)).normalize(); py.crossVectors(pz, px); h.quaternion.setFromRotationMatrix(pm.makeBasis(px, py, pz));
        reach(s, t0.applyMatrix4(g.matrixWorld).applyMatrix4(inv), pole);
      }
    }
    const poleL = new V3(-.35, -1, -.55), poleR = new V3(-.55, -1, .5), t0 = new V3(); let feet = [34, 35, 38, 39].map((i) => ({ b: bone(i), y: 0 })), sp = 0, T = 0, wave = 0, side = 0, push = 0; const lean = { hips: B.hips.quaternion.clone(), sp1: B.sp1.quaternion.clone(), sp2: B.sp2.quaternion.clone(), head: B.head.quaternion.clone(), ...(FLOOR < -.5 ? { thL: B.thL.quaternion.clone(), thR: B.thR.quaternion.clone(), shL: B.shL.quaternion.clone(), shR: B.shR.quaternion.clone(), foL: B.foL.quaternion.clone(), foR: B.foR.quaternion.clone() } : {}) }, E = new X.Euler(), more = (n, x, y, z) => B[n].quaternion.multiply(Q.setFromEuler(E.set(x, y, z)));
    for (const f of feet) f.y = a.setFromMatrixPosition(f.b.matrixWorld).applyMatrix4(inv.copy(body.matrixWorld).invert()).y;            // how high they are when standing
    // On foot in Riftfall the body does what a driver in a race suit does (RIFTFALL.body.moves): run, crouch, slide, jump and climb over things. Those poses
    // are in the figure's own space (x to its left, z ahead, metres); the bones look along +x and are 1 / k as large.
    const size3 = (n) => a.setFromMatrixPosition(B[n].matrixWorld).applyMatrix4(gi2.copy(g.matrixWorld).invert()), legs = { rest: { hips: { y: size3('hips').y }, foL: { y: size3('foL').y }, thL: { x: Math.abs(size3('thL').x) } }, who: sel };
    for (const s of ['L', 'R']) { len['c' + s] = rest['sh' + s].length(); len['d' + s] = rest['fo' + s].length(); } legs.len = { cL: len.cL * k, dL: len.dL * k, cR: len.cR * k, dR: len.dR * k }; const Tq = turn.quaternion.clone(), Ti = Tq.clone().invert(), qt = new Q4(), HALF = new Q4(), way = (p, o) => o.set(p[2], p[1], -p[0]), swing = (r, o) => o.setFromEuler(E.set(r[0] || 0, r[1] || 0, r[2] || 0, 'YXZ')).premultiply(Ti).multiply(Tq);
    function leg(s, to, knee, tilt) {
      const A = len['c' + s], C = len['d' + s], q = s === 'L' ? 1 : -1; Q.copy(B.hips.quaternion); a.copy(rest['th' + s]).applyQuaternion(Q).add(B.hips.position); way(to, b).multiplyScalar(1 / k); b.x += HIPX; b.y += FLOOR; b.sub(a);
      const l = Math.min(RIG.give(b.length(), A + C, po.give), (A + C) * .998); b.normalize(); way(knee || [q * .15, .3, 1], c); c.addScaledVector(b, -c.dot(b)).normalize(); const x = (A * A - C * C + l * l) / (2 * l), h = Math.sqrt(Math.max(0, A * A - x * x)); d.copy(b).multiplyScalar(x).addScaledVector(c, h); b.multiplyScalar(l).sub(d).normalize(); d.normalize();
      B['th' + s].quaternion.setFromUnitVectors(a.copy(rest['sh' + s]).normalize(), d.applyQuaternion(Qi.copy(Q).invert())); Q.multiply(B['th' + s].quaternion); B['sh' + s].quaternion.setFromUnitVectors(a.copy(rest['fo' + s]).normalize(), b.applyQuaternion(Qi.copy(Q).invert())); Q.multiply(B['sh' + s].quaternion);
      B['fo' + s].quaternion.copy(Q).invert().multiply(swing(tilt || [0, 0, 0], qt)); B['to' + s].quaternion.setFromEuler(E.set(0, 0, clamp(((tilt || [0])[0] - .25) * .8, 0, .6) * clamp(1.6 - (to[1] - legs.rest.foL.y) / .08, 0, 1), 'XYZ'));      // the toes stay on the ground while the heel comes up, and straighten in the air
    }
    const capeX = cape.length ? cape[0].userData.x = cape[0].userData.x == null ? cape[0].position.x : cape[0].userData.x : 0; let po = null; function follow(F) {
      po = window.RIFTFALL.body.moves(legs, F, T, arms); way(po.hips, B.hips.position).multiplyScalar(1 / k); B.hips.position.x += HIPX; B.hips.position.y += FLOOR; swing(po.turn, B.hips.quaternion); swing(po.chest, qt); HALF.identity().slerp(qt, .5); B.sp1.quaternion.multiply(HALF); B.sp2.quaternion.multiply(HALF); B.head.quaternion.multiply(swing(po.head, qt));
      for (const s of ['L', 'R']) leg(s, po['fo' + s], po['kn' + s], po['f' + s]);
    }
    /** dt seconds on, at v metres a second (below 0: backwards), turning to the left (1) or the right (-1); yaw and pitch: where the target is. */
    function tick(dt, v, turnTo, yaw, pitch, F) {
      arms.tick(dt, yaw, pitch); const own2 = !!(F && rifle && window.RIFTFALL && RIFTFALL.body), hip = F ? F.hip : 0; if (F && F.back) v = -v;                       // F: how FOOTWORK has them move; the legs turn to it, the chest stays on the target
      const was = sp; sp += (v - sp) * Math.min(1, dt * 10); side += ((turnTo || 0) - side) * Math.min(1, dt * 7); if (dt > 0) push += (clamp((sp - was) / dt / 30, -1, 1) - push) * Math.min(1, dt * 9); const n = Math.abs(sp), go = clamp(n / 1.1, 0, 1), run = clamp((n - 2.4) / 2.2, 0, 1) * (sp > 0 ? 1 : 0), gone = own2 ? 0 : go; po = null;
      act.idle.setEffectiveWeight(1 - gone); act.walk.setEffectiveWeight(gone * (1 - run)); act.run.setEffectiveWeight(gone * run); for (const q of ['walk', 'run']) act[q].timeScale = sp * act[q].getClip().duration / STRIDE[q];
      for (const n in lean) B[n].quaternion.copy(lean[n]); mix.update(dt); for (const n in lean) lean[n].copy(B[n].quaternion);            // the mixer writes a bone only when its clip moves it: what is added below goes off first
      if (own2) follow(F); else { const f = Math.min(1, n / 5), still = 1 - go, sq = arms.blade ? 0 : .30 + .46 * arms.up, look = still * (Math.sin(T * .43) * Math.max(0, Math.sin(T * .19)) * .45); more('hips', side * f * -.16, hip - sq * .45, -.10 * push); more('sp2', side * f * .05, side * .08 + arms.twist - hip - sq * .55, -.05 * push - .06 * run + Math.sin(T * 1.9) * .012 * still); more('head', arms.blade ? 0 : .10 * arms.up, sq * .95 + side * .32 + look * (arms.hot > 0 ? 0 : 1) + (arms.yaw - arms.twist) * .8, .05 * push); }      // leans into a turn and into the start of a run, looks where it turns, looks about when standing
      if (W && own) { const q = own.k, e = own.turn; more('sp2', (W.turn[2] + W.chest[2]) * q, (W.turn[1] + W.chest[1]) * .8 * q + e[1] * .18, -W.chest[0] * q); more('head', W.head[2] * q + e[2], W.head[1] * .85 * q + e[1] - Math.sin(T * .43) * Math.max(0, Math.sin(T * .19)) * .45 * !own.acts, -W.head[0] * q - e[0]); }
      if (!own2 && FLOOR < -.5) for (const [s, q] of [['L', 1], ['R', -1]]) { const a1 = q * .055 * (1 - go); b1 = .15 * (1 - go); more('th' + s, -a1, 0, -b1); more('sh' + s, 0, 0, b1 * 1.9); more('fo' + s, a1, 0, -b1 * .9); }      // long legs: the feet under the hips and the knees nearly straight when standing
      if (!own2) { B.hips.position.x = HIPX; B.hips.position.z = 0; B.hips.position.y = Math.min(B.hips.position.y, rest.hips.y + (B.hips.position.y - rest.hips.y) * .4); } g.updateMatrixWorld(true); inv.copy(body.matrixWorld).invert();
      // The lower foot is on the ground, but for a hop of a hand's breadth between two strides.
      let low = 9; for (const f of feet) low = Math.min(low, a.setFromMatrixPosition(f.b.matrixWorld).applyMatrix4(inv).y - f.y); if (low > .018 && !own2 || low < 0) { B.hips.position.y -= low > 0 ? low - .018 : low; B.hips.updateMatrixWorld(true); }
      if (W) stand(dt); else if (!rifle) ease(); else {
      // What they carry rides at the height of the chest and points where they aim; the arms go where the hands are.
      gi.copy(g.matrixWorld).invert(); gun.position.y = gunY + (a.setFromMatrixPosition(B.chest.matrixWorld).applyMatrix4(gi).y - chestY) * .8; { const c1 = po && !arms.blade ? (po.carry || 0) * (1 - arms.up) : 0; gun.rotation.set(.30 * c1, arms.twist - .35 * c1, 0); gun.position.x = po && !arms.blade ? po.swing || 0 : 0; gun.position.z = 0; } gun.updateMatrix(); rifle.updateMatrix(); mt.multiplyMatrices(gun.matrix, rifle.matrix); gun.updateMatrixWorld(true);
      grip.tick(dt, arms, (s, o) => { o.setFromMatrixPosition(B['up' + s].matrixWorld).applyMatrix4(gi); o.x *= 1.3; o.y -= .24; o.z -= .05; }, mt);
      for (const s of ['R', 'L']) { sh[s].at.setFromMatrixPosition(B['up' + s].matrixWorld).applyMatrix4(gi); sh[s].l = (len['a' + s] + len['b' + s]) * k; } gun.position.add(GRIP.near(grip, sh)); gun.updateMatrixWorld(true); const hw = po ? RIFTFALL.body.lean(grip, po, arms, sh.L) : 0; poleL.set(-.35 - .35 * hw, -1 + .9 * hw, -.55);
      for (const s of ['R', 'L']) reach(s, t0.copy(grip[s].p).applyMatrix4(g.matrixWorld).applyMatrix4(inv), s === 'R' ? poleR : poleL);
      }
      T += dt; if (cape.length) { const over = W && W.rest === 'back' && own ? own.k : 0; const w = clamp(sp / 6.6, -.3, 1), beat = Math.sin(T * (3 + 8 * Math.abs(w))) * (.02 + .07 * Math.abs(w)); const dn = po ? Math.min(1.1, .26 * (F.duck || 0) * (1 - (F.lie || 0)) + .9 * (F.lie || 0)) : 0; cape[0].position.x = capeX - .022 * over; cape[0].rotation.set(Math.sin(T * 1.3) * .02, 0, -.03 - .30 * w - beat - dn - over * .30); wave += dt * (1.6 + 9 * Math.abs(w)); for (const o of skin) { const u = o.material.cloth.uWave.value; u.x = wave; u.y = .0025 + .013 * Math.abs(w); }      // close to the ground it trails behind
        cape[1].rotation.set(Math.sin(T * 1.7 + 1) * .03, 0, -.02 - .24 * w + beat * 1.4 + dn * .5 + over * .34); }
    }
    g.traverse((o) => { o.frustumCulled = false; if (o.isMesh) { o.castShadow = true; o.receiveShadow = !!o.isSkinnedMesh; } }); g.rotation.order = 'YXZ'; g.userData = { tick, rifle, arms, grip, act: (k) => !!own && own.act(k), armour: id, y: F.y, hold: () => own };
    /** Another weapon in the same hands. Gives back what was there. */
    if (rifle) g.userData.rearm = (now) => { const old = [rifle, grip.hands.R.g, grip.hands.L.g]; gun.remove(rifle); g.remove(old[1], old[2]); rifle = now; gun.add(rifle); grip = pair(); arms = HANDS.carry(rifle); Object.assign(g.userData, { rifle, grip, arms }); return old; };
    tick(0, 0); return g;
  }
  window.ARMOUR = { trim, has, get, make, ready: (id) => !!ready[id] };
})();
