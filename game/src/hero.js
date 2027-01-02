// How a driver stands in the menus: a stance and a rifle of their own across the chest, eyes on whoever looks. The body moves on
// RIG's bones, GRIP's hands close round the weapon. The same stance works on the outfits' own models (game/src/armour.js).
// Exposes window.HERO {of(id), make(id), hold(root, id, size)}.
(() => {
  if (typeof THREE === 'undefined' || !window.RIG || !window.GRIP) return;
  const X = THREE, V3 = X.Vector3, Q4 = X.Quaternion, D = DRIVERS, v = (x, y, z) => new V3(x, y, z), clamp = (a, b, c) => Math.min(c, Math.max(b, a));
  // turn, chest, head: how the body stands, hip: which leg bears it. rest: what the hands do (REST). over: the arm that lies on top.
  const WAY = {
    ace: { rest: 'fold', over: 'L', turn: [0, -.22, -.03], chest: [-.05, -.04, 0], head: [.13, .22, -.05], hip: .03 },
    nova: { rest: 'pocket', over: 'R', turn: [0, .24, .04], chest: [-.04, .05, -.03], head: [.12, -.27, .06], hip: -.035 },
    blaze: { rest: 'back', over: 'L', turn: [0, .16, 0], chest: [-.08, .06, 0], head: [.16, -.20, .03], hip: 0 },
    yuki: { rest: 'hips', over: 'R', turn: [0, -.24, .03], chest: [.02, -.08, .02], head: [.13, .30, -.05], hip: .035 },
    bear: { rest: 'fist', over: 'L', turn: [0, .12, 0], chest: [-.06, .04, 0], head: [.17, -.15, -.05], hip: -.02 },
    zuri: { rest: 'fold', over: 'R', turn: [0, -.10, 0], chest: [-.05, 0, 0], head: [.15, .10, .04], hip: .025 },
  };
  const of = (id) => WAY[id] || WAY.ace;
  // What each of them holds, the muzzle always to the ground and the stock up at the shoulder. at: where the right hand has it, in lengths of an arm from the middle between the shoulders; to: where the muzzle points; down: where
  // the magazine points (x to their left, y up, z ahead); el*: the elbows.
  const ARM = {
    ace: { w: 'kodiak', at: [-.24, -.48, .46], to: [.66, -.72, .26], down: [-.3, -1, .25] },
    nova: { w: 'wraith', at: [-.22, -.44, .46], to: [.58, -.84, .24], down: [-.45, -1, .25] },
    blaze: { w: 'redliner', at: [-.25, -.48, .46], to: [.62, -.76, .3], down: [-.35, -1, .3] },
    yuki: { w: 'sandviper', at: [-.2, -.46, .47], to: [.66, -.7, .24], down: [-.35, -1, .25] },
    bear: { w: 'hammerhead', at: [-.28, -.52, .46], to: [.62, -.66, .42], down: [-.2, -1, .25] },
    zuri: { w: 'solstice', at: [-.22, -.46, .46], to: [.6, -.8, .24], down: [-.4, -1, .25] },
  };
  for (const k in ARM) Object.assign(ARM[k], { elR: [-.75, -1, -.35], elL: [.75, -1, -.1] });

  const M = new X.Matrix4(), a = v(0, 0, 0), b = v(0, 0, 0), c0 = v(0, 0, 0), sL = v(0, 0, 0), sR = v(0, 0, 0), mid = v(0, 0, 0), left = v(0, 0, 0), fore = v(0, 0, 0);
  // Where the hands are, in lengths of an arm from the middle between the shoulders: x out to the arm's own side, below 0 across to the other one, y up, z ahead of the chest.
  // way: where the fingers point, palm: where the palm looks, el: where the elbow points, shut: how far the hand closes. Folded arms and hands behind the back have one on top (`over`).
  const REST = {
    fold: { over: { at: [-.20, -.35, .54], way: [-.78, .34, -.54], palm: [.55, -.35, -.75], el: [.45, -1, -.25] }, under: { at: [-.12, -.44, .47], way: [-.90, .34, -.28], palm: [.25, -.1, -.95], el: [.45, -1, -.25] } },
    pocket: { both: { at: [.36, -.88, .12], way: [-.22, -.96, .18], palm: [-.95, .2, -.2], el: [.8, 0, -.8] } },
    back: { over: { at: [.05, -.83, -.43], way: [-.80, -.60, .05], palm: [.1, 0, 1], el: [1, 0, -.5], shut: .62 }, under: { at: [.00, -.90, -.33], way: [-.72, -.68, 0], palm: [0, .1, -1], el: [1, 0, -.5], shut: .5 } },
    hips: { both: { at: [.50, -.72, .08], way: [-.45, -.40, .80], palm: [-.85, -.2, -.5], el: [1, 0, -.45] } },
    fist: { both: { at: [.52, -.93, .10], way: [-.06, -1, .14], palm: [-1, 0, -.1], el: [.5, 0, -1], shut: 1 } },
    lap: { both: { at: [.33, -.70, .50], way: [-.25, -.30, .92], palm: [0, -1, -.3], el: [.9, 0, -.6] } },      // sitting: on the thighs, just above the knees
    prop: { both: { at: [.62, -.90, -.30], way: [.55, -.15, -.80], palm: [0, -1, 0], el: [.4, 0, -1] } },       // sitting: leaning back on both hands
  };
  /**
   * Both hands, in `root`. o: {size of the hands, len: of an arm, wide: further out on a bulky outfit}.
   * step(dt, up) moves them on and gives {R, L}: where the wrists are; up(side, out) says where that arm begins. el: where the elbows point.
   * Without o.rest they take their weapon as soon as it is there; until then the hands rest.
   */
  function hold(root, id, o) {
    const c = of(id), H = REST[o.rest || c.rest], as = (s) => H.both || (s === c.over ? H.over : H.under), hand = {}, out = { R: v(0, 0, 0), L: v(0, 0, 0), k: 1, el: {}, dress, again() {} }, arm = o.rest ? null : ARM[id] || ARM.ace; let T = 0, gun = null, grip = null, real = false;
    for (const s of ['R', 'L']) { hand[s] = GRIP.slack(GRIP.hand(s, id, { scale: o.size }), as(s).shut); root.add(hand[s].g); const e = as(s).el; out.el[s] = [e[0] * (s === 'L' ? 1 : -1), e[1], e[2]]; }
    function dress() { for (const s of ['R', 'L']) { const m = D.palm(id, s).mat; hand[s].m.material = m; if (grip) grip.hands[s].m.material = m; } }
    /** The rifle, once its model has come. Without a connection something like it from the armory, until the real one is there. */
    function take() {
      const I = window.IRONS, here = !I || !I.has(arm.w) || !!I.slim(arm.w); if (!here) I.lean(arm.w); if (!window.HANDS || gun && (real || !here) || !here && T < 4) return;
      if (gun) { root.remove(gun, grip.hands.R.g, grip.hands.L.g); } real = here; gun = HANDS.make(arm.w, null, true, {}, true); gun.name = 'driver-gun'; gun.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); root.add(gun);
      grip = GRIP.pair(root, gun, { id, size: o.size, scale: 1, span: .29 * o.size, bare: true }); out.gun = gun; for (const s of ['R', 'L']) { hand[s].g.visible = false; out.el[s] = arm['el' + s]; grip.hands[s].g.traverse((m) => { m.frustumCulled = false; }); }
    }
    const A = { R: { at: sR, l: o.len }, L: { at: sL, l: o.len } }, gm = new X.Matrix4();
    out.step = (dt, up) => {
      T += dt; const br = Math.sin(T * 1.7), w = o.wide || 0; up('L', sL); up('R', sR); mid.addVectors(sL, sR).multiplyScalar(.5); left.subVectors(sL, sR).setY(0).normalize(); fore.set(-left.z, 0, left.x);
      const way = (out, q, p) => out.set(0, p[1], 0).addScaledVector(left, q * p[0]).addScaledVector(fore, p[2]);
      if (arm) take();
      if (gun) {
        // Held still, it moves with the breath and with the shoulders; arms that are too short pull it in.
        way(a, 1, arm.to).normalize(); way(b, 1, arm.down).negate(); b.addScaledVector(a, -b.dot(a)).normalize(); c0.crossVectors(b, a); gun.quaternion.setFromRotationMatrix(M.makeBasis(c0, b, a)); way(gun.position, 1, arm.at).multiplyScalar(o.len).add(mid).addScaledVector(fore, w + br * .003); gun.position.y += br * .003;
        gun.position.sub(b.fromArray(gun.userData.hold.R).applyQuaternion(gun.quaternion)); gun.updateMatrix(); gm.copy(gun.matrix); grip.tick(dt || 1, { hot: 0, open: 0 }, up, gm); gun.position.add(GRIP.near(grip, A)); for (const s of ['R', 'L']) out[s].copy(grip[s].p); return out;
      }
      for (const s of ['R', 'L']) {
        const f = as(s), q = s === 'L' ? 1 : -1, p = out[s]; way(p, q, f.at).multiplyScalar(o.len).add(mid).addScaledVector(fore, (f.at[2] < 0 ? -w : w * (f.at[2] > .3)) + br * .002); p.y += br * .003;
        way(a, q, f.way).normalize(); way(b, q, f.palm); b.addScaledVector(a, -b.dot(a)).normalize(); c0.crossVectors(b, a); hand[s].g.position.copy(p); hand[s].g.quaternion.setFromRotationMatrix(M.makeBasis(a, c0, b));
      }
      return out;
    };
    return out;
  }

  /** How much each of them moves while they stand in the menu (1: as recorded, for a big calm picture). */
  const STILL = { ace: 1, nova: .55, blaze: .75, yuki: 1.2, bear: .7, zuri: .9 };
  const STERN = { ace: .72, yuki: .3, bear: .8 };
  /** A hard look: the lids come down over the eyes, the brows go down and together, the corners of the mouth with them. `head` holds the parts of the head, J the joints of the same figure. */
  function stern(head, J, k = 1) {
    const E = [J.eyeL, J.eyeR], g = (x, m, s) => Math.exp(-(((x - m) / s) ** 2)), up = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }; let r = .0125; head.traverse((o) => { if (o.name === 'eye') { r = o.geometry.parameters.radius; } });
    head.traverse((o) => {
      const P = o.isMesh && o.name !== 'eye' && o.geometry.attributes.position; if (!P || o.geometry.userData.stern) return; o.geometry.userData.stern = 1; const a = P.array;
      for (let i = 0; i < a.length; i += 3) for (const e of E) {
        const q = e.x > 0 ? 1 : -1, x = (a[i] - e.x) * q, y = a[i + 1] - e.y, z = a[i + 2] - e.z; if (x < -.032 || x > .034 || y > .045 || y < -.09 || z < -.012) continue;      // x: out towards the temple
        let dy = 0, dz = 0; if (y > -.03) {
          const lid = up(-.002, .0035, y) * (1 - up(.006, .017, y)) * g(x, 0, .015); dy -= lid * .0030; dy += up(-.0125, -.0045, y) * (1 - up(-.0035, .001, y)) * g(x, 0, .014) * .0011;
          const brow = up(.009, .017, y) * (1 - up(.026, .044, y)), inn = 1 - up(-.022, .012, x); dy -= brow * (.0016 + .0040 * inn - .0016 * up(.008, .026, x)); dz += brow * inn * .0012; a[i] -= brow * inn * .0012 * q;
        } dy *= k; a[i + 1] += dy; a[i + 2] += dz * k; if (dy && Math.abs(x) < r && Math.abs(y) < r) { const Y = y + dy, d = Math.hypot(x, Y, z), m = r + .0006; if (z > 0 && d < m) a[i + 2] = e.z + Math.sqrt(Math.max(0, m * m - x * x - Y * Y)); }
      }
      P.needsUpdate = true;
    });
  }
  /** The driver in a race suit or the team's colours. Gives a group: soles at y 0, looking along +z. userData {tick(dt), dress(q), y, F, seat(h, z)}.
   *  sit: what the hands do ('lap', 'prop', 'fold') for somebody who sits. seat() then says how high the seat is and how far in front of it the feet stand. */
  function make(id, sit) {
    const g = new X.Group(), F = D.figure(id, { hero: 1, suit: D.of(id).suit }), r = (stern(F.g, F.J, STERN[id]), RIG.make(F, g)), c = of(id), R = r.rest, H = R.hips.y, size = r.J.wristR.distanceTo(r.J.fingR) / D.palm(id, 'R').size, cuffs = {}, eyes = []; if (window.ARMOUR) ARMOUR.trim(r.B.head, r.J.neck.clone().sub(R.head)); r.B.head.traverse((o) => { if (o.name === 'eye') eyes.push(o); });
    if (window.KIT) KIT.wear(r, { vest: true, only: true }); RIG.sleeves(r); const sleeve = () => { for (const s of ['L', 'R']) { if (cuffs[s]) r.B['lo' + s].remove(cuffs[s]); r.B['lo' + s].add(cuffs[s] = GRIP.cuff(id, R['ha' + s].clone().sub(R['lo' + s]), size)); } }; sleeve();
    const h = hold(g, id, { size, len: r.len.aL + r.len.bL, rest: sit }), hx = Math.abs(R.thL.x), fy = R.foL.y, inv = new X.Matrix4(), t0 = (DRIVERS.CAST.findIndex((e) => e.id === id) + 1) * 3.7, sd = {}, leg = r.len.cL + r.len.dL; let T = 0, wears, sat = [H * .62, .5]; const up = (s, o) => { o.setFromMatrixPosition(r.B['up' + s].matrixWorld).applyMatrix4(inv); };
    /** Sitting: weight on the seat, knees up and a little apart, one foot further out than the other, the back not quite straight. */
    function perch() {
      const m = STANDING.at(T + t0, sd), br = Math.sin(T * 1.7), back = sit === 'prop' ? -.26 : sit === 'lap' ? .20 : .06, [hy, out] = sat, w = id === 'zuri' || id === 'nova' || id === 'yuki' ? .75 : 1, ny = clamp(m.Ny * .5, -.4, .4);
      return { hips: [0, hy, 0], turn: [back * .55, 0, 0], chest: [back * .6 + br * .012, clamp(m.Cy * .3, -.08, .08), 0], head: [-back * .8 + clamp(m.Np * .2, -.05, .07), ny, clamp(m.Nr * .2, -.06, .06)], foL: [hx * 1.35 * w, fy, out + .05], foR: [-hx * 1.55 * w, fy, out - .07], knL: [.22 * w, .5, 1], knR: [-.26 * w, .5, 1], fL: [0, .22, 0], fR: [0, -.26, 0], elL: h.el.L, elR: h.el.R, haL: h.L.toArray(), haR: h.R.toArray() };
    }
    function pose(k) {
      if (sit) return perch();
      const br = Math.sin(T * 1.7), m = STANDING.at(T + t0, sd), q = k * (STILL[id] || .8), sw = m.x * .55 * q, n = (p, e = 1) => p.map((x) => x * k * e); const turn = n(c.turn), chest = n(c.chest), head = n(c.head); const Hy = clamp(m.Hy * .35 * q, -.08, .08), Cy = clamp(m.Cy * .4 * q, -.12, .12); turn[1] += Hy; turn[2] += clamp(m.Hr * .7 * q, -.07, .07); chest[0] += br * .012 + clamp(m.Cp * .15 * q, -.03, .04); chest[1] += Cy - Hy; chest[2] = (chest[2] || 0) + clamp((m.Cr - m.Hr) * .4 * q, -.05, .05); head[0] += clamp(m.Np * .2 * q, -.05, .07) - br * .008; head[1] += clamp(m.Ny * .38 * q, -.30, .30) - Cy * .8; head[2] = (head[2] || 0) + clamp(m.Nr * .2 * q, -.06, .06);
      return { hips: [c.hip * k + sw, H - .014 * k, m.z * .3 * q], turn, chest, head, foL: [hx * (1 + .40 * k), fy, .05 * k], foR: [-hx * (1 + .40 * k), fy, -.05 * k], knL: [.25, .3, 1], knR: [-.25, .3, 1], fL: [0, .30, 0], fR: [0, -.34, 0], elL: h.el.L, elR: h.el.R, haL: h.L.toArray(), haR: h.R.toArray() };
    }
    function tick(dt) { T += dt; inv.copy(g.matrixWorld).invert(); h.step(dt, up); RIG.solve(r, pose(h.k)); g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert(); for (const e of eyes) e.rotation.set(-c.head[0] * h.k * .9, 0, 0); }
    const dress = (q) => { const k = q ? q.id : ''; if (wears === k) return; wears = k; F.dress(q); h.dress(); sleeve(); };
    g.traverse((o) => { o.frustumCulled = false; }); g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert(); h.R.set(R.haR.x, R.haR.y, R.haR.z); h.L.set(R.haL.x, R.haL.y, R.haL.z); RIG.solve(r, pose(0)); g.updateMatrixWorld(true); g.userData = { tick, dress, y: F.y, F, hold: h, id, leg, hip: H, seat(y, z) { sat = [y, z]; } }; tick(0.0001); return g;
  }
  window.HERO = { REST, WAY, ARM, STERN, stern, of, make, hold };
})();
