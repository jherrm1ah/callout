// Real suits of armour for the driver on foot in Riftfall: a modelled and rigged body per outfit (game/assets/armour/<outfit id>.glb, made by tools/armour.py),
// with the driver's own head standing in the collar, as on the Drivers screen. An outfit without a model of its own keeps the body
// from DRIVERS.figure. The files are heavy, so one is only fetched when its outfit is worn and Riftfall is opened.
// The models: 1 unit tall, feet at y -.5, looking along +x, 40 bones (bone_0..39) at rest without turns, clips idle, walk and run, no head.
// Exposes window.ARMOUR {has(id), get(id), make(id, driver, rifle)}.
(() => {
  if (typeof THREE === 'undefined' || !THREE.GLTFLoader || !window.DRIVERS || !window.PICS || !PICS.armour) return;
  const X = THREE, V3 = X.Vector3, Q4 = X.Quaternion, PI = Math.PI, got = {}, ready = {}, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  // hips, spine, chest, neck, head; then for L and R: collar bone, upper arm, forearm, hand, thigh, shin, foot
  const BONE = { hips: 0, sp1: 1, sp2: 2, chest: 3, neck: 4, head: 5, clL: 6, upL: 7, loL: 8, haL: 9, clR: 19, upR: 20, loR: 21, haR: 22 }, CURL = { L: [13, 14, 15, 16, 17, 18], R: [26, 27, 28, 29, 30, 31] };
  const HIPX = .084, FLOOR = -.5, NECK = .386, STRIDE = { walk: 2.2, run: 4.2 };                 // where the hips stand, the soles, the collar; metres per turn of a clip
  // The inside of a cape or a skirt is lining: dark and dull (onBeforeCompile).
  // A cape has two bones of its own (cape_0 at the shoulders, cape_1 halfway): it hangs, sways, and streams behind a runner.
  const has = (id) => !!(id && PICS.armour[id]);
  /** Fetches the model of an outfit, once. Gives null when there is none, or when it does not arrive. */
  function get(id) {
    if (!has(id)) return Promise.resolve(null);
    return got[id] = got[id] || fetch(PICS.armour[id]).then((r) => { if (!r.ok) throw new Error('armour ' + r.status); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => new X.GLTFLoader().parse(b, '', ok, no)))
      .then((g) => { g.scene.traverse((o) => { if (!o.isMesh) return; const m = o.material; o.frustumCulled = false; const glow = m.userData.glow; if (glow == null) { m.color.setRGB(.74, .62, .56); m.metalness = .3; m.roughness = .9; m.normalScale.multiplyScalar(.6); } else { m.color.setScalar(.8); m.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb *= .3;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n if (!gl_FrontFacing) { metalnessFactor = 0.; roughnessFactor = 1.; }').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (!gl_FrontFacing) totalEmissiveRadiance *= .2;').replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'if (!gl_FrontFacing) outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;\n gl_FragColor = vec4( outgoingLight, diffuseColor.a );'); }; } m.emissive.setScalar(1); m.emissiveMap = m.map; m.emissiveIntensity = glow == null ? .2 : glow; m.envMapIntensity = .55; m.side = X.DoubleSide; m.map.anisotropy = 4; }); return ready[id] = g; })
      .catch((e) => { console.warn('armour', e); delete got[id]; return null; });
  }

  /** The head's mesh runs down to the shoulders, which would show through the collar: only the neck stays. */
  function trim(head, J) {
    for (const o of head.children) {
      const G = o.geometry, I = G && G.index, P = G && G.attributes.position; if (!I || o.name === 'eye') continue; const out = [], a = I.array, low = (i) => { const y = P.getY(i) + o.position.y; return y < J.y - .1 || y < J.y + .035 && (Math.abs(P.getX(i) + o.position.x - J.x) > .07 || P.getZ(i) + o.position.z < J.z - .05); };
      for (let i = 0; i < a.length; i += 3) if (!(low(a[i]) || low(a[i + 1]) || low(a[i + 2]))) out.push(a[i], a[i + 1], a[i + 2]); if (out.length < a.length) G.setIndex(out);
    }
  }

  /** The driver `sel` in the armour, holding `rifle`; null while the model is not there. Gives a group: soles at y 0, looking along +z. userData.tick(dt, v) moves it. */
  function make(id, sel, rifle) {
    const src = ready[id]; if (!src) return null;
    // One of them is out at a time, so the model itself is used, not a copy.
    const g = new X.Group(), F = DRIVERS.figure(sel, {}), J = F.J.neck, k = J.y / (NECK - FLOOR), body = src.scene, B = {}, mix = new X.AnimationMixer(body), act = {}; if (body.parent) body.parent.remove(body);
    const skin = []; body.traverse((o) => { if (o.isSkinnedMesh) skin.push(o); }); for (const o of skin) o.skeleton.pose(); const bone = (i) => skin[0].skeleton.bones.find((b) => b.name === 'bone_' + i); for (const n in BONE) B[n] = bone(BONE[n]); const cape = [0, 1].map((i) => body.getObjectByName('cape_' + i)).filter(Boolean); const old = B.head.getObjectByName('driver-head'); if (old) B.head.remove(old); const oldGun = B.chest.getObjectByName('driver-gun'); if (oldGun) B.chest.remove(oldGun);
    const turn = new X.Group(); turn.rotation.y = -PI / 2; turn.scale.setScalar(k); turn.position.set(0, -FLOOR * k, -HIPX * k); turn.add(body); g.add(turn); g.updateMatrixWorld(true);
    const rest = {}; for (const n in B) rest[n] = B[n].position.clone();
    // The driver's own head, set in the collar.
    const head = new X.Group(); head.name = 'driver-head'; for (const o of F.g.children.slice()) if (!F.parts.includes(o)) head.add(o); for (const p of F.parts) p.geometry.dispose(); trim(head, J);
    const at = B.neck.getWorldPosition(new V3()); head.position.set(at.x - J.x, -.05, at.z - J.z + .015); g.add(head); head.updateMatrixWorld(true); B.head.attach(head);
    // The carbine hangs on the chest; both hands reach for it.
    const gun = new X.Group(); gun.name = 'driver-gun'; gun.add(rifle); rifle.position.set(0, 0, 0); rifle.rotation.set(0, 0, 0); gun.position.set(-.11, B.chest.getWorldPosition(new V3()).y - .06, .3); gun.rotation.set(.2, .5, .08, 'YXZ'); g.add(gun); gun.updateMatrixWorld(true); B.chest.attach(gun);
    const holdR = new V3(0, -.05, -.03), holdL = new V3(0, .03, .2), PALM = .05;       // on the carbine; from the wrist to the palm
    for (const n of ['idle', 'walk', 'run']) { act[n] = mix.clipAction(src.animations.find((a) => a.name === n)); act[n].play(); act[n].setEffectiveWeight(n === 'idle' ? 1 : 0); }
    const len = {}; for (const s of ['L', 'R']) { len['a' + s] = rest['lo' + s].length(); len['b' + s] = rest['ha' + s].length(); }

    // An arm that reaches a point: `to` and `pole` in the model's own space, Q the turn of the collar bone there.
    const Q = new Q4(), Qi = new Q4(), a = new V3(), b = new V3(), c = new V3(), d = new V3(), inv = new X.Matrix4();
    function reach(s, to, pole) {
      const A = len['a' + s], C = len['b' + s]; Q.identity(); for (const n of ['hips', 'sp1', 'sp2', 'chest', 'cl' + s]) Q.multiply(B[n].quaternion);
      a.setFromMatrixPosition(B['up' + s].matrixWorld).applyMatrix4(inv); b.copy(pole).normalize().multiplyScalar(PALM * .75).add(to).sub(a); b.addScaledVector(c.copy(b).normalize(), -PALM * .4); const l = Math.min(b.length(), (A + C) * .995); b.normalize(); c.copy(pole).addScaledVector(b, -pole.dot(b)).normalize();
      const x = (A * A - C * C + l * l) / (2 * l), h = Math.sqrt(Math.max(0, A * A - x * x)); d.copy(b).multiplyScalar(x).addScaledVector(c, h); b.multiplyScalar(l).sub(d).normalize(); d.normalize();
      B['up' + s].quaternion.setFromUnitVectors(a.copy(rest['lo' + s]).normalize(), d.applyQuaternion(Qi.copy(Q).invert())); Q.multiply(B['up' + s].quaternion);
      B['lo' + s].quaternion.setFromUnitVectors(a.copy(rest['ha' + s]).normalize(), b.applyQuaternion(Qi.copy(Q).invert())); B['ha' + s].quaternion.identity();
    }
    const poleL = new V3(-.35, -1, -.55), poleR = new V3(-.55, -1, .5), t0 = new V3(), curl = { L: CURL.L.map(bone), R: CURL.R.map(bone) }; let feet = [34, 35, 38, 39].map((i) => ({ b: bone(i), y: 0 })), sp = 0, T = 0, side = 0, push = 0; const lean = { hips: B.hips.quaternion.clone(), sp2: B.sp2.quaternion.clone(), head: B.head.quaternion.clone() }, E = new X.Euler(), more = (n, x, y, z) => B[n].quaternion.multiply(Q.setFromEuler(E.set(x, y, z)));
    for (const f of feet) f.y = a.setFromMatrixPosition(f.b.matrixWorld).applyMatrix4(inv.copy(body.matrixWorld).invert()).y;            // how high they are when standing
    /** dt seconds on, at v metres a second (below 0: backwards), turning to the left (1) or the right (-1). */
    function tick(dt, v, turnTo) {
      const was = sp; sp += (v - sp) * Math.min(1, dt * 10); side += ((turnTo || 0) - side) * Math.min(1, dt * 7); if (dt > 0) push += (clamp((sp - was) / dt / 30, -1, 1) - push) * Math.min(1, dt * 9); const n = Math.abs(sp), go = clamp(n / 1.1, 0, 1), run = clamp((n - 2.4) / 2.2, 0, 1) * (sp > 0 ? 1 : 0);
      act.idle.setEffectiveWeight(1 - go); act.walk.setEffectiveWeight(go * (1 - run)); act.run.setEffectiveWeight(go * run); for (const q of ['walk', 'run']) act[q].timeScale = sp * act[q].getClip().duration / STRIDE[q];
      for (const n in lean) B[n].quaternion.copy(lean[n]); mix.update(dt); for (const n in lean) lean[n].copy(B[n].quaternion);            // the mixer writes a bone only when its clip moves it: what is added below goes off first
      { const f = Math.min(1, n / 5), still = 1 - go, look = still * (Math.sin(T * .43) * Math.max(0, Math.sin(T * .19)) * .45); more('hips', side * f * -.16, 0, -.10 * push); more('sp2', side * f * .05, side * .08, -.05 * push - .06 * run + Math.sin(T * 1.9) * .012 * still); more('head', 0, side * .32 + look, .05 * push); }      // leans into a turn and into the start of a run, looks where it turns, looks about when standing
      B.hips.position.x = HIPX; B.hips.position.z = 0; B.hips.position.y = Math.min(B.hips.position.y, rest.hips.y + (B.hips.position.y - rest.hips.y) * .4); g.updateMatrixWorld(true); inv.copy(body.matrixWorld).invert();
      // The lower foot is on the ground, but for a hop of a hand's breadth between two strides.
      let low = 9; for (const f of feet) low = Math.min(low, a.setFromMatrixPosition(f.b.matrixWorld).applyMatrix4(inv).y - f.y); if (low > .018 || low < 0) { B.hips.position.y -= low > 0 ? low - .018 : low; B.hips.updateMatrixWorld(true); }
      reach('R', t0.copy(holdR).applyMatrix4(rifle.matrixWorld).applyMatrix4(inv), poleR); reach('L', t0.copy(holdL).applyMatrix4(rifle.matrixWorld).applyMatrix4(inv), poleL);
      T += dt; if (cape.length) { const w = clamp(sp / 6.6, -.3, 1), beat = Math.sin(T * (3 + 8 * Math.abs(w))) * (.02 + .07 * Math.abs(w)); cape[0].rotation.set(Math.sin(T * 1.3) * .02, 0, -.03 - .42 * w - beat); cape[1].rotation.set(Math.sin(T * 1.7 + 1) * .03, 0, -.02 - .38 * w + beat * 1.4); }
      for (const s of ['L', 'R']) for (const f of curl[s]) f.quaternion.setFromAxisAngle(a.set(1, 0, 0), s === 'L' ? -.8 : .8);
    }
    g.traverse((o) => { o.frustumCulled = false; if (o.isMesh) o.castShadow = false; }); g.rotation.order = 'YXZ'; g.userData = { tick, rifle, armour: id }; tick(0, 0); return g;
  }
  window.ARMOUR = { has, get, make };
})();
