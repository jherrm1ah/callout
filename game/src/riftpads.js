// The four round lifts of every Recall Station in Riftfall: a concrete ring in the ground, two doors that sink and slide apart, a shaft with lamps, and a
// platform that brings a car up. Where they stand and how fast they go is in shared/riftsim.js (PAD, padOf, hoist); here is only what one sees.
// The ground has no hole: the inside of the shaft is drawn over it, cut to the round opening, and whatever is in the shaft is drawn after that.
(() => {
  const X = THREE, PI = Math.PI, CON = '#7d7a73', DK = '#24262a', GY = '#565b61', PL = '#8b8f92', YL = '#b08418', BK = '#17181a', LAMPS = 8, NEAR = 320;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  let G = null, shapes = null; const EYE = { value: new X.Vector3() };

  const flat = (r0, r1, y, a = 0, b = PI * 2, n = 48) => (r0 ? new X.RingGeometry(r0, r1, n, 1, a, b) : new X.CircleGeometry(r1, n, a, b)).rotateX(-PI / 2).translate(0, y, 0);
  /** Pieces to one shape; the picture of worn steel lies flat on whatever looks up. */
  const done = (f) => { const g = f.geo(), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let k = 0; k < p.count; k++) if (n.getY(k) > .7) u.setXY(k, p.getX(k) / 9 + .37, p.getZ(k) / 9 + .21); return g; };
  /** Turned round the upright axis. */
  const box = (f, w, h, d, r, y, a, col) => f.put(new X.BoxGeometry(w, h, d).translate(0, y, r).rotateY(a), col);
  function make() {
    if (shapes) return shapes; const kit = RIFTCARRIER.kit.plates, R = RIFTSIM.PAD.r, D = RIFTSIM.PAD.deep;
    const ring = kit(); ring.put(flat(R + .3, R + .95, .1), CON); ring.put(new X.CylinderGeometry(R + .95, R + 1.15, 1.2, 48, 1, true).translate(0, -.5, 0), CON); ring.put(flat(R, R + .32, .15), PL); ring.put(new X.CylinderGeometry(R + .32, R + .32, .1, 48, 1, true).translate(0, .1, 0), GY); for (let k = 0; k < 40; k++) ring.put(flat(R + .36, R + .62, .112, k / 40 * PI * 2, PI / 20, 2), k % 2 ? YL : BK);
    for (let k = 0; k < LAMPS; k++) { const a = (k + .5) / LAMPS * PI * 2; box(ring, .34, .1, .2, R + .78, .14, a, DK); } for (let k = 0; k < 24; k++) box(ring, .07, .035, .07, R + .16, .165, k / 24 * PI * 2, DK);
    const lamp = kit(); for (let k = 0; k < LAMPS; k++) box(lamp, .24, .05, .11, R + .78, .2, (k + .5) / LAMPS * PI * 2, '#ffffff');
    // one door: half a disc, its straight edge along z, the round side towards +x
    const door = kit(); door.put(flat(0, R, .06, -PI / 2, PI, 28), GY); door.put(new X.CylinderGeometry(R, R, .22, 28, 1, true, 0, PI).translate(0, -.05, 0), DK); door.box(.03, .22, R * 2, 0, -.05, 0, DK);
    for (let k = 0; k < 16; k++) { const z = -R + .3 + k * (R * 2 - .6) / 15; door.box(.2, .016, .24, .13, .066, z, k % 2 ? YL : BK); } for (const x of [.95, 1.75, 2.5]) { const l = Math.sqrt(R * R - x * x) * 2 - .5; door.box(.14, .05, l, x, .075, 0, PL); for (const e of [-1, 1]) door.box(.22, .06, .12, x, .08, e * l / 2, DK); } for (const e of [-1, 1]) { door.box(.5, .03, .7, .55, .07, e * 1.1, DK); door.box(.34, .05, .06, .55, .085, e * 1.1, '#a4a7aa'); }
    // the platform: tread bars, a painted edge, the ram under it
    const r = R - .08, plate = kit(); plate.put(flat(0, r - .3, -.015), '#3a3d42'); for (let k = 0; k < 36; k++) plate.put(flat(r - .3, r, -.012, k / 36 * PI * 2, PI / 18, 2), k % 2 ? YL : BK); plate.put(new X.CylinderGeometry(r, r, .3, 48, 1, true).translate(0, -.165, 0), GY); plate.put(new X.CylinderGeometry(.62, .62, D + 1, 18, 1, true).translate(0, -.3 - (D + 1) / 2, 0), '#a4a7aa');
    for (let k = -8; k <= 8; k++) { const x = k * .36, l = Math.sqrt(Math.max(0, (r - .4) ** 2 - x * x)) * 2; plate.box(.09, .02, l, x, -.008, 0, '#565b61'); }
    const glim = kit(); for (let k = 0; k < 12; k++) box(glim, .5, .06, .03, r + .005, -.17, k / 12 * PI * 2, '#ffffff');
    // the shaft, seen from inside: panels that get darker with the depth, four rails, three rows of lamps
    const N = 48, H = D + .9, P = [], C = [], c = new X.Color(), quad = (a0, a1, y0, y1, c0, c1) => { const A = [Math.sin(a0) * R, Math.cos(a0) * R], B = [Math.sin(a1) * R, Math.cos(a1) * R]; for (const [q, y, k] of [[A, y1, c1], [A, y0, c0], [B, y0, c0], [A, y1, c1], [B, y0, c0], [B, y1, c1]]) { P.push(q[0], y, q[1]); C.push(k.r, k.g, k.b); } };
    const rows = [.19, 0, -.75, -.87, -1.75, -1.87, -2.75, -2.87, -H]; for (let k = 0; k < N; k++) for (let j = 0; j < rows.length - 1; j++) { const lit = (j === 2 || j === 4 || j === 6) && k % 6 > 1 && k % 6 < 5, rail = k % 12 === 0, dim = (y) => 1 - .62 * clamp(-y / H, 0, 1), col = (y) => lit ? c.set('#ffe2b0').clone().multiplyScalar(.9) : c.set(j === 0 ? '#8b8f92' : rail ? '#6d7278' : k % 6 === 0 ? '#1b1d20' : j % 2 ? '#4a4e53' : '#2a2c30').clone().convertSRGBToLinear().multiplyScalar(dim(y)); quad(k / N * PI * 2, (k + 1) / N * PI * 2, rows[j + 1], rows[j], col(rows[j + 1]), col(rows[j])); }
    for (let k = 0; k < N; k++) { const a = k / N * PI * 2, b = (k + 1) / N * PI * 2; c.set('#050506'); P.push(0, -H, 0, Math.sin(a) * R, -H, Math.cos(a) * R, Math.sin(b) * R, -H, Math.cos(b) * R); for (let i = 0; i < 3; i++) C.push(c.r, c.g, c.b); }
    const well = new X.BufferGeometry(); well.setAttribute('position', new X.Float32BufferAttribute(P, 3)); well.setAttribute('color', new X.Float32BufferAttribute(C, 3)); return shapes = { ring: done(ring).translate(0, .06, 0), lamp: done(lamp).translate(0, .06, 0), door: done(door).translate(0, .11, 0), plate: done(plate), glim: done(glim), well };
  }
  const steel = () => { const m = new X.MeshStandardMaterial({ map: RIFTCARRIER.kit.armour(), vertexColors: true, roughness: .72, metalness: .25 }); m.customProgramCacheKey = () => 'riftpad'; m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', VALLEY.kit.HAZE || '#include <fog_fragment>'); }; return m; };
  /** Drawn over the ground, whatever its depth, but only where the eye looks in through the round opening. */
  function inside() {
    const m = new X.MeshBasicMaterial({ vertexColors: true, side: X.DoubleSide, depthFunc: X.AlwaysDepth, fog: false }); m.customProgramCacheKey = () => 'riftwell';
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uPe = EYE; sh.vertexShader = 'uniform vec3 uPe;varying vec3 vPd,vEe;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPd=position;{vec3 e=uPe-modelMatrix[3].xyz;vEe=vec3(dot(modelMatrix[0].xyz,e),dot(modelMatrix[1].xyz,e),dot(modelMatrix[2].xyz,e));}');
      sh.fragmentShader = 'varying vec3 vPd,vEe;\n' + sh.fragmentShader.replace('void main() {', `void main() {vec3 dd=vPd-vEe;if(vEe.y<.22||dd.y>-.0001)discard;vec2 hh=vEe.xz+dd.xz*((.2-vEe.y)/dd.y);if(dot(hh,hh)>${(RIFTSIM.PAD.r ** 2).toFixed(3)})discard;`);
    }; return m;
  }

  /** Everything for one match. */
  function build(root, sim) {
    const s = make(), w = sim.w, P = RIFTSIM.PAD, list = [], up = new X.Vector3(), Y = new X.Vector3(0, 1, 0), q = new X.Quaternion(), t = new X.Quaternion(), one = new X.Vector3(1, 1, 1);
    w.recalls.forEach((o, i) => { for (let k = 0; k < 4; k++) { const [x, z, a] = RIFTSIM.padOf(o, k), y = w.height(x, z), e = P.r * .8; up.set(w.height(x - e, z) - w.height(x + e, z), 2 * e, w.height(x, z - e) - w.height(x, z + e)).normalize(); q.setFromUnitVectors(Y, up).multiply(t.setFromAxisAngle(Y, a)); const m = new X.Matrix4().compose(new X.Vector3(x, y, z), q, one); list.push({ i, k, x, y, z, m, t: -1, off: 0, set: null }); } });
    const mat = steel(), many = (g, m, n) => { const o = new X.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.instanceMatrix.setUsage(X.DynamicDrawUsage); root.add(o); return o; }, max = 16, ring = many(s.ring, mat, max), door = many(s.door, mat, max * 2), lamp = many(s.lamp, new X.MeshBasicMaterial({ color: 0xffffff }), max); ring.receiveShadow = door.receiveShadow = true; for (let k = 0; k < max; k++) lamp.setColorAt(k, new X.Color(1, 1, 1));
    const well = inside(), glim = new X.MeshBasicMaterial({ color: 0xffe2b0 }), sets = [0, 1, 2, 3].map(() => { const g = new X.Group(), a = new X.Mesh(s.well, well), p = new X.Group(); a.renderOrder = -2; a.onBeforeRender = (r, sc, c) => { EYE.value.setFromMatrixPosition(c.matrixWorld); }; p.add(new X.Mesh(s.plate, mat), new X.Mesh(s.glim, glim)); p.children[0].receiveShadow = true; g.add(a, p); g.matrixAutoUpdate = false; g.visible = false; root.add(g); return { g, a, p, of: null }; });
    G = { sim, root, list, ring, door, lamp, sets, low: [], m: new X.Matrix4(), m2: new X.Matrix4(), c: new X.Color() };
  }
  /** Does a hill stand between the eye and a lift? The shaft would show through it. */
  const hidden = (eye, p) => { const w = G.sim.w; for (let k = 1; k < 9; k++) { const u = k / 10; if (w.height(eye.x + (p.x - eye.x) * u, eye.z + (p.z - eye.z) * u) > eye.y + (p.y - eye.y) * u + .1) return true; } return false; };
  /** The squares of ground under the open lifts are drawn before everything else, so that the shaft comes after them. */
  function first(on) { for (const m of G.low) m.renderOrder = 0; G.low = []; if (!on.length || !window.RIFTMAP) return; for (const m of RIFTMAP.tiles) if (on.some((p) => Math.abs(p.x - m.cx) < 140 && Math.abs(p.z - m.cz) < 140)) { m.renderOrder = -3; G.low.push(m); } }
  /** Every picture. colour(i): what the lamps of station i show. */
  function tick(dt, eye, sys, colour) {
    if (!G) return; const S = G.sim, P = RIFTSIM.PAD; for (const c of S.cars) if (c.rise > 0 && c.pad && c.state === 'live') { const p = G.list.find((q) => Math.abs(q.x - c.pad[0]) < 1 && Math.abs(q.z - c.pad[2]) < 1); if (p) { p.t = P.time - c.rise; p.out = p.shut = 0; p.who = c; } }
    let n = 0, m = 0; const on = [];
    for (const p of G.list) {
      const d = Math.hypot(p.x - eye.x, p.z - eye.z); if (p.t >= 0) {
        const c = p.who; if (c && !(c.rise > 0)) p.who = null; if (!p.who) p.t += dt; if (!p.who) { const busy = S.cars.some((o) => o.state === 'live' && Math.hypot(o.x - p.x, o.z - p.z) < P.r + 2.4); p.out = busy && !p.shut ? 0 : p.out + dt; if (p.out > .8) p.shut += dt; if (p.shut > 1.5) p.t = -1; }
      }
      if (p.t < 0) { p.open = 0; } else { p.open = p.shut ? 1 - soft((p.shut - .35) / 1.1) : soft(p.t / P.lid); p.sink = p.shut ? 1 : 0; on.push(p); if (sys && d < 130) { if (p.t < P.lid + .3 && Math.random() < dt * 46) { const a = Math.random() * PI * 2; sys.puff('smoke', p.x + Math.sin(a) * P.r, p.y + .1, p.z + Math.cos(a) * P.r, Math.sin(a) * 2.2, .7, Math.cos(a) * 2.2, .35, 2.1, .8); } if (p.who && p.who.deep < .5 && p.who.rise > .1 && !p.blew) { p.blew = true; for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; sys.puff('dust', p.x + Math.sin(a) * (P.r + .3), p.y + .2, p.z + Math.cos(a) * (P.r + .3), Math.sin(a) * 4, .8, Math.cos(a) * 4, .4, 2.4, .9); } } if (p.who && p.who.rise > 1.5) p.blew = false; } }
      if (d > NEAR || n >= G.ring.instanceMatrix.count) continue; G.ring.setMatrixAt(n, p.m); G.lamp.setMatrixAt(n, p.m); G.lamp.setColorAt(n, G.c.copy(p.who ? G.c.set(Math.sin(S.t * 14) > 0 ? '#ffb03a' : '#5a3a10') : colour(p.i))); n++;
      // the doors sink a little first, then slide apart under the ring
      const o = p.open, fall = -.5 * clamp(o * 4, 0, 1), go = clamp((o - .2) / .8, 0, 1) * (P.r + .12); if (o < .995) for (const e of [1, -1]) { G.m2.makeRotationY(e > 0 ? 0 : PI).setPosition(e * go, fall, 0); G.door.setMatrixAt(m++, G.m.multiplyMatrices(p.m, G.m2)); }
    }
    G.ring.count = G.lamp.count = n; G.door.count = m; for (const o of [G.ring, G.lamp, G.door]) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; } G.lamp.instanceColor.needsUpdate = true;
    const near = on.filter((p) => Math.hypot(p.x - eye.x, p.z - eye.z) < 170 && !hidden(eye, p)).slice(0, G.sets.length); G.sets.forEach((s, k) => { const p = near[k]; if (!(s.g.visible = !!p)) return; s.g.matrix.copy(p.m); s.g.matrixWorldNeedsUpdate = true; const c = p.who; s.p.position.y = c && c.pad ? -c.deep : p.shut ? -.75 * soft(p.shut / .35) : 0; }); if (near.length || G.low.length) first(near);
  }
  window.RIFTPADS = { build, tick, get list() { return G ? G.list : []; }, drop() { if (G) first([]); G = null; } };
})();
