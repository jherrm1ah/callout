// The weapons on the roof of a car, used in the arena and in the Gun Race: a turret that turns by itself and what it
// fires. Bullets, shells, pellets and rockets fly and can miss; a laser and a railgun get there at once; flames burn on.
// The numbers of each weapon are in shared/arms.js, the models of those from the Market in arms.js.
// The sounds are worked out once into short recordings, so a firefight costs a phone almost nothing.
// Exposes window.GUN {fit, remove, aim, system, play, buffer, lead, MODELS, build}.
(() => {
  if (typeof THREE === 'undefined') return;
  const X = THREE, PI = Math.PI, V3 = X.Vector3, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  // ------------------------------------------------------------------ model
  // Worn field colours, and how each takes the light: [colour, how much it is metal, how rough].
  const LOOKS = { gun: [0x33373b, .82, .5], dark: [0x141517, .3, .66], steel: [0x868b91, 1, .36], white: [0x494c3e, .25, .6], brass: [0xb4853a, 1, .3], copper: [0x8f5434, 1, .36], lens: [0x24406e, .9, .07], red: [0x5c1712, .3, .5], blue: [0x25292e, .92, .4], black: [0x050506, 0, .95], hot: [0xff3a1e, 0, 1], pale: [0xfff1e6, 0, 1], amber: [0xffa23a, 0, 1], tan: [0x83775c, .14, .72] };
  const HUE = Object.fromEntries(Object.entries(LOOKS).map(([k, v]) => [k, v[0]]));
  function fuse(list) {                                                    // [geometry, colour] -> one mesh, colours and finish in the vertices
    const P = [], N = [], C = [], M = [], col = new X.Color();
    for (const e of list) { if (!e || !e[0]) continue; const [g0, hue] = e, g = g0.index ? g0.toNonIndexed() : g0, L = LOOKS[hue]; col.setHex(L[0]).convertSRGBToLinear(); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(col.r, col.g, col.b); M.push(L[1], L[2]); } }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new X.Float32BufferAttribute(N, 3)); g.setAttribute('color', new X.Float32BufferAttribute(C, 3)); g.setAttribute('aM', new X.Float32BufferAttribute(M, 2)); return g;
  }
  // The pieces a weapon is made of. Nothing milled or cast has knife edges, so every block and every tube has its edges broken. far: the same weapon
  // on a rival's car in a big match, with fewer sides and without the small things nobody can see from there.
  let far = false;
  const put = (P, N) => { const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new X.Float32BufferAttribute(N, 3)); else g.computeVertexNormals(); return g; };
  function box(w, h, d, x = 0, y = 0, z = 0, rx = 0, c0) {
    const c = Math.min(c0 == null ? .009 : c0, Math.min(w, h, d) * .3); if (far || c < .0015) return new X.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z).toNonIndexed(); const H = [w / 2, h / 2, d / 2], P = [], v = (o, s) => H.map((e, i) => s[i] * (i === o ? e : e - c)), quad = (a, b, q, r, n) => { const u = b.map((e, i) => e - a[i]), t = q.map((e, i) => e - a[i]), m = (u[1] * t[2] - u[2] * t[1]) * n[0] + (u[2] * t[0] - u[0] * t[2]) * n[1] + (u[0] * t[1] - u[1] * t[0]) * n[2]; if (m > 0) P.push(...a, ...b, ...q, ...(r ? [...a, ...q, ...r] : [])); else P.push(...a, ...q, ...b, ...(r ? [...a, ...r, ...q] : [])); };
    for (let o = 0; o < 3; o++) for (const s of [-1, 1]) { const j = (o + 1) % 3, k = (o + 2) % 3, at = (a, b) => { const e = [0, 0, 0]; e[o] = s; e[j] = a; e[k] = b; return v(o, e); }, n = [0, 0, 0]; n[o] = s; quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), n); for (const t of [-1, 1]) { const e = (axis, q) => { const r = [0, 0, 0]; r[o] = s; r[j] = t; r[k] = q; return v(axis, r); }, m = [0, 0, 0]; m[o] = s; m[j] = t; quad(e(o, -1), e(j, -1), e(j, 1), e(o, 1), m); } }
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const e of [-1, 1]) { const s = [a, b, e]; quad(v(0, s), v(1, s), v(2, s), null, s); }
    return put(P).rotateX(rx).translate(x, y, z);
  }
  /** Turned on a lathe along the barrels: [[how far along, radius], ...] from the back to the front, every edge crisp. */
  function turn(prof, x = 0, y = 0, z = 0, n = 24) {
    if (far) n = Math.max(6, Math.round(n * .5)); const P = [], N = [], at = (i) => { const a = i / n * 2 * PI; return [Math.sin(a), Math.cos(a)]; };
    for (let k = 0; k < prof.length - 1; k++) { const [z0, r0] = prof[k], [z1, r1] = prof[k + 1], l = Math.hypot(z1 - z0, r1 - r0); if (l < 1e-6) continue; const nr = (z1 - z0) / l, nz = -(r1 - r0) / l; for (let i = 0; i < n; i++) { const [s0, c0] = at(i), [s1, c1] = at(i + 1), a = [s0 * r0, c0 * r0, z0], b = [s1 * r0, c1 * r0, z0], c = [s1 * r1, c1 * r1, z1], d = [s0 * r1, c0 * r1, z1], A = [s0 * nr, c0 * nr, nz], B = [s1 * nr, c1 * nr, nz]; if (r0 > 1e-6) { P.push(...a, ...c, ...b); N.push(...A, ...B, ...B); } if (r1 > 1e-6) { P.push(...a, ...d, ...c); N.push(...A, ...A, ...B); } } }
    return put(P, N).translate(x, y, z);
  }
  /** a: radius ahead, b: radius behind, as a cylinder that points forward has them. */
  const tubeOf = (a, b, l, n) => { const c = Math.min(.007, a * .22, b * .22, l * .3); return turn(far || Math.max(a, b) < .012 ? [[-l / 2, 0], [-l / 2, b], [l / 2, a], [l / 2, 0]] : [[-l / 2, 0], [-l / 2, b - c], [-l / 2 + c, b], [l / 2 - c, a], [l / 2, a - c], [l / 2, 0]], 0, 0, 0, n); };
  const cyl = (a, b, l, x = 0, y = 0, z = 0, n = 16) => tubeOf(a, b, l, n).translate(x, y, z);       // along the barrels
  const drum = (r, l, x, y, z, n = 20) => tubeOf(r, r, l, n).rotateY(PI / 2).translate(x, y, z);                       // across them
  const puck = (a, b, h, x, y, z, n = 24) => tubeOf(a, b, h, n).rotateX(-PI / 2).translate(x, y, z);
  const rod = (ax, ay, az, bx, by, bz, r) => { const a = new V3(ax, ay, az), d = new V3(bx, by, bz).sub(a), l = d.length(); const g = new X.CylinderGeometry(r, r, l, far ? 6 : 10).translate(0, l / 2, 0); g.applyMatrix4(new X.Matrix4().makeRotationFromQuaternion(new X.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()))); return g.translate(ax, ay, az); };
  /** A plate cut to a shape: seen from the side [[ahead, up], ...] and w wide, or from the front [[to the side, up], ...] and w deep. holes: the same way. */
  function cut(way, pts, w, at = 0, holes = [], c = .006) {
    const S = new X.Shape(), draw = (o, L) => { L.forEach(([a, b], i) => o[i ? 'lineTo' : 'moveTo'](a, b)); o.closePath(); return o; }; draw(S, pts); for (const h of holes) S.holes.push(Array.isArray(h[0]) ? draw(new X.Path(), h) : new X.Path().absarc(h[0], h[1], h[2], 0, 2 * PI, true)); c = far ? 0 : Math.min(c, w * .3);
    const g = new X.ExtrudeGeometry(S, { depth: w - 2 * c, bevelEnabled: c > 0, bevelThickness: c, bevelSize: c, bevelOffset: -c, bevelSegments: 1, steps: 1, curveSegments: far ? 3 : 7 }).translate(0, 0, c - w / 2); if (way === 'side') g.rotateY(-PI / 2).translate(at, 0, 0); else g.translate(0, 0, at); return g;
  }
  /** A bolt head with its socket, on a face that looks along axis: 'x', '-x', 'y', 'z' or '-z'. */
  const bolt = (x, y, z, axis = 'x', r = .012) => { if (far) return []; const T = { x: (g) => g.rotateY(PI / 2), '-x': (g) => g.rotateY(-PI / 2), y: (g) => g.rotateX(-PI / 2), z: (g) => g, '-z': (g) => g.rotateY(PI) }[axis], one = (p, n) => T(turn(p, 0, 0, 0, n)).translate(x, y, z); return [[one([[0, r * 1.45], [r * .22, r * 1.45], [r * .22, r]], 14), 'steel'], [one([[r * .2, r], [r * .85, r], [r, r * .86], [r, r * .52]], 6), 'steel'], [one([[r * .55, r * .5], [r * .55, 0]], 6), 'black']]; };
  /** One round: rim, groove, case, shoulder, neck and bullet, l long and r thick, its middle at 0. */
  const round = (l, r) => { const z = (k) => (k - .5) * l; return far ? [[turn([[z(0), 0], [z(0), r], [z(.62), r], [z(.7), r * .6]], 0, 0, 0, 10), 'brass'], [turn([[z(.7), r * .58], [z(1), 0]], 0, 0, 0, 10), 'copper']] : [[turn([[z(0), 0], [z(0), r * .9], [z(.012), r], [z(.035), r], [z(.045), r * .82], [z(.07), r * .82], [z(.085), r], [z(.56), r * .94], [z(.63), r * .62], [z(.71), r * .6]], 0, 0, 0, 10), 'brass'], [turn([[z(.71), r * .56], [z(.82), r * .5], [z(.93), r * .28], [z(1), r * .04], [z(1), 0]], 0, 0, 0, 10), 'copper']]; };
  /** A belt of rounds along a line of [x, y, z]: every one in its steel link, all pointing ahead. */
  function belt(line, l = .17, r = .013) {
    const C = new X.CatmullRomCurve3(line.map((p) => new V3(...p))), n = Math.max(2, Math.round(C.getLength() / (r * 2.35))), L = [], t = new V3(), p = new V3(); for (let k = 0; k < n; k++) { C.getPointAt((k + .5) / n, p); C.getTangentAt((k + .5) / n, t); const a = Math.atan2(t.y, t.x), set = (g) => g.rotateZ(a).translate(p.x, p.y, p.z); for (const [g, h] of round(l, r)) L.push([set(g), h]); if (!far) for (const z of [-.2, .08]) L.push([set(turn([[-.011, r * .9], [-.011, r * 1.16], [.011, r * 1.16], [.011, r * .9]], 0, 0, z * l, 10)), 'dark'], [set(box(r * 1.3, r * .5, .018, r * 1.15, -r * .55, z * l, 0, .001)), 'dark']); } return L;
  }
  /** A cable or a hose through these points; ribs: with a steel collar at both ends. */
  const hose = (line, r, hue = 'dark') => { const C = new X.CatmullRomCurve3(line.map((p) => new V3(...p))), L = [[new X.TubeGeometry(C, far ? 5 : 16, r, far ? 5 : 9), hue]]; if (!far) for (const k of [0, 1]) { const p = C.getPointAt(k), t = C.getTangentAt(k), q = new X.Quaternion().setFromUnitVectors(Z, t); L.push([turn([[-r, r], [-r, r * 1.5], [r, r * 1.5], [r, r]], 0, 0, 0, 8).applyMatrix4(new X.Matrix4().makeRotationFromQuaternion(q)).translate(p.x, p.y, p.z), 'steel']); } return L; };
  /** An ammunition can: pressed ribs, a lid with its latch and a wire handle. x: its middle; out: the side that looks away from the weapon. */
  function can(x, y, z, w, h, d, out) {
    const L = [[box(w, h, d, x, y, z, 0, .012), 'white'], [box(w + .012, .028, d + .012, x, y + h / 2 + .002, z, 0, .006), 'white'], [box(w * .5, .012, d * .8, x, y + h / 2 + .02, z, 0, .004), 'white']], s = x + out * w / 2; if (far) return L;
    for (const k of [-.28, 0, .28]) L.push([box(.008, h * .66, d * .13, s + out * .002, y - h * .06, z + k * d, 0, .003), 'white']); for (const k of [-1, 1]) L.push([box(w * .62, h * .6, .008, x, y - h * .05, z + k * d / 2, 0, .003), 'white']);
    L.push([box(w * .3, .07, .014, x, y + h / 2 - .02, z - d / 2 - .012, 0, .003), 'steel'], [drum(.007, w * .34, x, y + h / 2 + .012, z - d / 2 - .012, 8), 'steel'], ...hose([[x, y + h / 2 + .026, z - d * .24], [x, y + h / 2 + .055, z - d * .17], [x, y + h / 2 + .055, z + d * .17], [x, y + h / 2 + .026, z + d * .24]], .006, 'steel'), [box(.004, .016, d * .5, s + out * .0075, y + h * .33, z, 0, .001), 'brass']); return L;
  }
  /** What every roof weapon stands in: the turning plate, two cut arms with their bearings, the rams that lift it and the cables. */
  function fork() {
    const L = [[turn([[0, 0], [0, .172], [.012, .18], [.036, .18], [.046, .17], [.046, .1], [.046, 0]], 0, 0, 0, 40).rotateX(-PI / 2).translate(0, .16, 0), 'gun']], arm = [[-.17, .19], [.13, .19], [.15, .215], [.075, .4], [.045, .43], [-.045, .43], [-.075, .4], [-.18, .235]];
    for (const s of [-1, 1]) {
      L.push([cut('side', arm, .036, s * .165, far ? [] : [[-.075, .255, .026], [.06, .26, .03]]), 'gun'], [box(.05, .03, .3, s * .165, .2, -.01), 'gun'], [drum(.06, .02, s * .192, .37, 0, 28), 'steel'], [drum(.04, .03, s * .2, .37, 0, 6), 'dark'], [rod(s * .118, .205, -.19, s * .108, .33, .1, .013), 'steel'], [rod(s * .118, .2, -.2, s * .112, .27, -.035, .024), 'dark'], [drum(.022, .05, s * .118, .205, -.19, 12), 'steel']);
      if (!far) for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI; L.push([drum(.0055, .008, s * .204, .37 + Math.sin(a) * .049, Math.cos(a) * .049, 6), 'dark']); }
      L.push(...bolt(s * .19, .2, .1, s > 0 ? 'x' : '-x', .009), ...bolt(s * .19, .2, -.12, s > 0 ? 'x' : '-x', .009));
    }
    if (!far) L.push(...hose([[.09, .2, -.13], [.1, .24, -.24], [.07, .31, -.27], [.05, .36, -.22]], .011), ...hose([[.06, .2, -.14], [.05, .24, -.27], [.02, .3, -.28], [0, .33, -.24]], .008)); return L;
  }
  /** The open sight that comes with a weapon: a cast foot and a hood round clear glass. It stands on y; what is looked through is .1 above that. */
  function optic(y, z = .02) {
    const W1 = .062, L = [[cut('side', [[z - .075, y - .004], [z + .075, y - .004], [z + .068, y + .03], [z + .03, y + .042], [z - .06, y + .042], [z - .075, y + .02]], .07), 'dark'], [cut('front', [[-W1, y + .035], [W1, y + .035], [W1 + .006, y + .05], [W1 + .006, y + .135], [W1 - .012, y + .156], [-W1 + .012, y + .156], [-W1 - .006, y + .135], [-W1 - .006, y + .05]], .05, z + .02, [[[-W1 + .012, y + .058], [-W1 + .012, y + .128], [-W1 + .022, y + .14], [W1 - .022, y + .14], [W1 - .012, y + .128], [W1 - .012, y + .058]]], .004), 'dark']];
    if (!far) L.push([drum(.013, .02, W1 + .014, y + .075, z + .02, 12), 'steel'], [puck(.012, .012, .014, 0, y + .162, z + .02, 12), 'steel'], [box(.018, .014, .05, 0, y + .046, z - .035, 0, .003), 'gun'], ...bolt(.036, y + .015, z - .04, 'x', .006), ...bolt(.036, y + .015, z + .04, 'x', .006), ...bolt(-.036, y + .015, z, '-x', .009)); return L;
  }
  let kit = null;
  /** Steel, paint, rubber and brass in one draw: how each piece takes the light is in its vertices, and grime and rubbed spots lie over all of it. */
  function metal() {
    const m = new X.MeshStandardMaterial({ vertexColors: true, metalness: .7, roughness: .45 }); m.userData.am = 1; m.extensions = { derivatives: true };
    m.onBeforeCompile = (s) => { s.uniforms.gwD = { value: window.GUNWORK ? GUNWORK.dirt() : null }; s.vertexShader = s.vertexShader.replace('#include <common>', 'attribute vec2 aM;varying vec2 vAM;varying vec3 vGP;\n#include <common>').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAM=aM;vGP=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', 'uniform sampler2D gwD;varying vec2 vAM;varying vec3 vGP;vec3 gwQ;\n#include <common>').replace('#include <color_fragment>', '#include <color_fragment>\n{vec3 a=abs(cross(dFdx(vGP),dFdy(vGP)));vec2 q=a.x>a.y&&a.x>a.z?vGP.zy:a.y>a.z?vGP.zx:vGP.xy;vec3 A=texture2D(gwD,q*2.1).rgb,B=texture2D(gwD,q.yx*7.3+.37).rgb;gwQ=vec3(A.r,B.g,max(A.b,B.b*.7));float worn=smoothstep(.70,.86,A.r*.55+B.r*.45)*.4+gwQ.b*.5;diffuseColor.rgb*=.84+.28*A.r;diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.30,.31,.32),diffuseColor.rgb*1.5,vAM.x*.4),worn*(.35+.4*(1.-vAM.x)));}').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vAM.y+(gwQ.r-.5)*.36+gwQ.g*.06-gwQ.b*.12,.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vAM.x;'); };
    m.customProgramCacheKey = () => 'roofsteel'; return m;
  }
  function parts() {
    if (kit) return kit;
    // The foot on the roof: a flange with its bolts, the bearing and the ring gear that turns the rest.
    const foot = () => { const L = [[turn([[0, 0], [0, .315], [.014, .325], [.03, .325], [.044, .3], [.05, .262], [.05, .24]], 0, 0, 0, 48).rotateX(-PI / 2), 'gun'], [turn([[.05, .25], [.086, .25], [.094, .242], [.094, .2]], 0, 0, 0, 48).rotateX(-PI / 2), 'steel'], [turn([[.094, .21], [.106, .21], [.106, .178], [.16, .165], [.165, .15], [.165, 0]], 0, 0, 0, 40).rotateX(-PI / 2), 'dark']]; if (far) return L; for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * PI + .13; L.push(...bolt(Math.sin(a) * .283, .046, Math.cos(a) * .283, 'y', .014)); } for (let k = 0; k < 48; k++) { const a = k / 48 * 2 * PI; L.push([box(.012, .026, .014, 0, .068, .254, 0, .002).rotateY(a), 'steel']); } return L; };
    const head = () => {
      const h = fork(), side = [[-.26, .3], [-.22, .275], [.2, .275], [.23, .3], [.23, .435], [.2, .47], [-.02, .47], [-.05, .485], [-.24, .485], [-.26, .46]];
      h.push([cut('side', side, .21, 0, [], .012), 'gun'], [cut('side', [[-.235, .482], [-.04, .482], [-.055, .502], [-.22, .502]], .16), 'dark'], [box(.09, .016, .26, 0, .478, .08, 0, .004), 'dark']); if (!far) for (let k = 0; k < 9; k++) h.push([box(.094, .012, .013, 0, .492, -.03 + k * .027, 0, .003), 'dark']);
      // the motor and gears behind, the clutch and the bearing the barrels turn in ahead
      h.push([turn([[-.4, 0], [-.4, .05], [-.392, .062], [-.38, .062], [-.38, .083], [-.372, .09], [-.27, .09], [-.262, .1], [-.24, .1]], .0, .372, 0, 32), 'dark'], [turn([[-.408, 0], [-.408, .03], [-.4, .034]], 0, .372, 0, 16), 'steel'], [turn([[.2, .118], [.232, .118], [.24, .11], [.262, .11], [.262, .122], [.29, .122], [.3, .113], [.3, .06]], 0, .37, 0, 36), 'gun'], [turn([[.3, .1], [.33, .096], [.336, .088], [.336, 0]], 0, .37, 0, 32), 'steel']);
      if (!far) { for (let k = 0; k < 9; k++) h.push([turn([[0, .088], [0, .099], [.005, .099], [.005, .088]], 0, .372, -.362 + k * .0105, 28), 'gun']); for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI; h.push(...bolt(Math.sin(a) * .073, .372 + Math.cos(a) * .073, -.38, '-z', .006)); } for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI + .2; h.push(...bolt(Math.sin(a) * .1, .37 + Math.cos(a) * .1, .3, 'z', .006)); } h.push(...hose([[.05, .43, -.36], [.09, .47, -.36], [.1, .45, -.25], [.095, .42, -.18]], .012)); }
      // armour on stand-offs, cut away where the hand goes to the cover
      const shell = [[-.17, .29], [.2, .29], [.27, .33], [.27, .44], [.22, .475], [.02, .475], [-.02, .45], [-.13, .45], [-.17, .42]]; for (const s of [-1, 1]) { if (s < 0) { h.push([cut('side', [[.02, .29], [.2, .29], [.27, .33], [.27, .44], [.22, .475], [.05, .475], [.02, .45]], .016, s * .216), 'white']); } else h.push([cut('side', shell, .016, s * .216, far ? [] : [[[-.08, .365], [-.08, .385], [.06, .385], [.06, .365]], [[-.08, .325], [-.08, .345], [.06, .345], [.06, .325]]]), 'white']); for (const [z, y] of s < 0 ? [[.23, .43], [.23, .345], [.05, .31]] : [[.23, .43], [.23, .345], [-.14, .315], [-.14, .425]]) h.push(...bolt(s * .224, y, z, s > 0 ? 'x' : '-x', .011), [drum(.012, .07, s * .18, y, z, 8), 'dark']); }
      // ammunition: a can on a bracket, its belt over the top into the feeder, and the chute the empty cases leave by
      h.push(...can(-.345, .3, -.1, .15, .22, .3, -1), [box(.14, .02, .2, -.24, .2, -.1), 'gun'], [box(.03, .05, .22, -.265, .4, -.1, 0, .004), 'dark'], [cut('side', [[-.21, .38], [.02, .38], [.02, .475], [0, .49], [-.19, .49], [-.21, .475]], .06, -.125), 'gun'], ...belt([[-.36, .425, -.1], [-.335, .478, -.1], [-.275, .5, -.1], [-.21, .47, -.1], [-.15, .43, -.1]], .185, .0135), [cut('side', [[-.12, .22], [-.02, .22], [.0, .3], [-.13, .3]], .09, -.14, [], .004), 'dark']);
      return h;
    };
    const bar = () => {
      const b = [], P1 = [[0, .02], [.05, .027], [.16, .027], [.18, .0225], [.46, .0215], [.47, .0195], [.76, .0185], [.765, .0235], [.835, .0235], [.842, .021], [.842, .0125], [.8, .012]]; for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI, x = Math.sin(a) * .058, y = Math.cos(a) * .058; b.push([turn(P1, x, y, 0, 14), 'blue'], [cyl(.0122, .0122, .004, x, y, .8, 10), 'black']); if (!far) for (const z of [.785, .803, .821]) b.push([turn([[0, .0232], [0, .0252], [.007, .0252], [.007, .0232]], x, y, z, 12), 'dark']); }
      const disc = (z, w, r, hue) => { b.push([turn([[z, 0], [z, r - .006], [z + .006, r], [z + w - .006, r], [z + w, r - .006], [z + w, 0]], 0, 0, 0, 36), hue]); if (!far) for (let k = 0; k < 6; k++) { const a = (k + .5) / 6 * 2 * PI; b.push(...bolt(Math.sin(a) * (r - .018), Math.cos(a) * (r - .018), z + w, 'z', .006)); } }; disc(.02, .05, .098, 'gun'); disc(.44, .022, .087, 'steel'); disc(.7, .034, .092, 'gun'); b.push([cyl(.018, .018, .72, 0, 0, .36, 10), 'dark']); return b;
    };
    const mat = metal();
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.translate(32, 32); const r = g.createRadialGradient(0, 0, 0, 0, 0, 30); r.addColorStop(0, '#fffdf0'); r.addColorStop(.25, 'rgba(255,214,130,.9)'); r.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = r;
    for (let k = 0; k < 5; k++) { g.save(); g.rotate(k * 1.257 + .2); g.beginPath(); g.moveTo(-6, 0); g.lineTo(0, -31); g.lineTo(6, 0); g.fill(); g.restore(); } g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill();
    const at = (f, L) => { const was = far; far = f; try { return fuse(L()); } finally { far = was; } }, two = (L) => [at(false, L), at(true, L)]; MODELS.rattler = () => ({ head: head(), bars: [[bar(), 0, UP, .32]], muz: MUZ, spin: true, top: .478 });
    return kit = { base: two(foot), mat, flash: new X.CanvasTexture(c) };
  }
  const MUZ = 1.2, UP = .37;                                                // muzzle ahead of the turret's middle, and its height
  // What each weapon looks like (arms.js adds the ones from the Market): head and lit are [part, colour] lists, bars the
  // pieces that kick back: [parts, x, y, z]. muz: how far ahead the muzzle is; mx: how far to the side when there are two.
  const MODELS = {}, shapes = {}, DATA = window.ARMDATA;
  function shape(id, plain) {
    const key = id + (plain ? '-' : ''); if (shapes[key]) return shapes[key]; parts(); far = !!plain; try { const m = (MODELS[id] || MODELS.rattler)(); return shapes[key] = Object.assign(m, { head: fuse(m.head), head2: m.head2 ? fuse(m.head2) : null, bars: m.bars.map(([l, ...at]) => [fuse(l), ...at]), lit: m.lit ? fuse(m.lit) : null, eye: fuse(optic(m.top)) }); } finally { far = false; }
  }
  function remove(root) { const o = root.children.find((c) => c.name === 'cargun'); if (o) { root.remove(o); (o.userData.own || []).forEach((m) => m.dispose()); } }
  // The same weapon in the colours of a Mythic: from its second level on, whatever is on the roof belongs to the car. Numbers over
  // 1 in the last column make a part shine. Shapes stay the same, only the colours in the vertices are swapped (once per theme).
  const THEME = {
    wyrm: { gun: 0x35100c, dark: 0x120807, steel: 0x6b5248, white: 0x8c1a10, blue: 0x241512, brass: [0xff5a14, 2.4], red: [0xff3c0c, 2.6], lens: [0xff8a2a, 2.6], hot: 0xff5210, pale: 0xffe0a8, amber: 0xff8a2a },
    tempest: { gun: 0x66727f, dark: 0x20262d, steel: 0xc4d2e2, white: 0xf4f8ff, blue: 0x39434f, brass: [0x9ad2ff, 2.2], red: [0x7cc4ff, 2.6], lens: [0xc4e6ff, 2.6], hot: 0x9ad2ff, pale: 0xffffff, amber: 0xb8dcff },
    ronin: { gun: 0xf1ece2, dark: 0x1a1416, steel: 0xc79a3c, white: 0xb0101a, blue: 0x2c2a2e, brass: 0xd8a83c, red: [0xe0141c, 2], lens: [0xff2a24, 2.6], hot: 0xff2018, pale: 0xffe4dc, amber: 0xff4a30 },
    sunder: { gun: 0x101014, dark: 0x060607, steel: 0x3c3c46, white: 0x1d1d24, blue: 0x0c0c10, brass: [0xff6418, 2.8], red: [0xff5210, 3], lens: [0xff7a20, 3], hot: 0xff6214, pale: 0xffdca0, amber: 0xff8a2a },
    warhound: { gun: 0x3c412a, dark: 0x141610, steel: 0x7d8288, white: 0x5a5f3e, blue: 0x24271a, brass: [0xffa01e, 2], red: [0xff8a14, 2.4], lens: [0xffb03a, 2.6], hot: 0xffa028, pale: 0xfff0c0, amber: 0xffb03a },
    blackout: { gun: 0x15181b, dark: 0x07080a, steel: 0x3a4146, white: 0x23282c, blue: 0x0e1012, brass: [0x37d858, 1.8], red: [0x2ee85a, 2.4], lens: [0x7dff9a, 2.6], hot: 0x4dff78, pale: 0xe0ffe6, amber: 0x7dff9a },
    hellmaw: { gun: 0x1a1210, dark: 0x0a0605, steel: 0x7a6858, white: 0xdccfb4, blue: 0x2a1c18, brass: [0xc22a18, 1.8], red: [0xd81a10, 2.4], lens: [0xff2814, 3], hot: 0xff2814, pale: 0xffd0c0, amber: 0xff4a24 },
    dawnwing: { gun: 0xf6f2ea, dark: 0x6a5020, steel: 0xdcab3c, white: 0xffffff, blue: 0xcf9c30, brass: [0xffcf5c, 1.8], red: [0xffbe3a, 2], lens: [0xffe08a, 2.6], hot: 0xffc850, pale: 0xfff6dc, amber: 0xffd060 },
  }, tinted = new WeakMap(), lin = (n) => { const [x, k] = Array.isArray(n) ? n : [n, 1]; return new X.Color(x).convertSRGBToLinear().multiplyScalar(k); };
  function tint(geo, id) {
    let m = tinted.get(geo); if (!m) tinted.set(geo, m = {}); if (m[id]) return m[id]; const from = Object.keys(HUE).map((k) => [lin(HUE[k]), THEME[id][k === 'tan' ? 'white' : k] == null ? lin(HUE[k]) : lin(THEME[id][k === 'tan' ? 'white' : k])]), a = geo.attributes.color, C = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) { let b = null, d = 9; for (const q of from) { const e = Math.abs(q[0].r - a.getX(i)) + Math.abs(q[0].g - a.getY(i)) + Math.abs(q[0].b - a.getZ(i)); if (e < d) { d = e; b = q[1]; } } C[i * 3] = b.r; C[i * 3 + 1] = b.g; C[i * 3 + 2] = b.b; }
    const g = new X.BufferGeometry(); for (const k of ['position', 'normal', 'aM']) if (geo.attributes[k]) g.setAttribute(k, geo.attributes[k]); g.setAttribute('color', new X.BufferAttribute(C, 3)); return m[id] = g;
  }
  /** Gives the weapon on a car the colours of the Mythic it wears, or its own ones back. */
  function dress(root) {
    const o = root.children.find((c) => c.name === 'cargun'); if (!o) return; const C = window.MYTHIC && MYTHIC.fitted.get(root), id = C && C.l > 1 && THEME[C.id] ? C.id : ''; if ((o.userData.theme || '') === id) return; o.userData.theme = id;
    const h = id ? lin(THEME[id].hot) : null; o.traverse((m) => { if (m.isSprite) { m.material.color.set(0xffffff); if (h) m.material.color.lerp(h, .7).multiplyScalar(1.3); return; } if (!m.isMesh) return; if (m.material.vertexColors) { const g = m.userData.geo || (m.userData.geo = m.geometry); m.geometry = id ? tint(g, id) : g; } else if (m.userData.live) { if (m.userData.c0 == null) m.userData.c0 = m.material.color.getHex(); m.material.color.setHex(m.userData.c0); if (h && m.userData.c0 !== 0xffffff) m.material.color.copy(h); } });
  }
  /** Bolts a weapon to the roof of a car. The rig remembers where it points (yaw is relative to the car). */
  function fit(root, id, gear, arm, plain) {
    remove(root); const K = parts(), w = DATA.weapon(arm), M = shape(w.id, plain), g = new X.Group(), head = new X.Group(); let z = gear && gear.rack > 1 ? .12 : -.28; g.name = 'cargun'; g.userData.keep = true;
    let y = 1.25; try { y = window.GEARKIT.probe(id).top(0, z).y; } catch (e) {}
    // Two guns on the bonnet instead of one on the roof: where they stand on this car, and how far their posts must come up to fire back over the roof.
    let ox = 0, lift = 0; if (M.head2) { const roof = y; z = 1; ox = .6; y = roof - .35; try { const P = window.GEARKIT.probe(id); if (P.top(.6, z).y < P.top(.46, z).y - .1) ox = .46; y = P.top(ox, z).y; } catch (e) {} lift = Math.max(0, roof - y); y -= .09; }
    g.position.set(0, y - .01, z);
    const all = new X.Group(), a = new X.Mesh(K.base[plain ? 1 : 0], K.mat), b = new X.Mesh(M.head, K.mat), bars = M.bars.map(([geo, bx, by, bz]) => { const m = new X.Mesh(geo, K.mat); m.position.set(bx, by, bz); m.rotation.order = 'ZXY'; m.userData.z = bz; m.userData.k = 0; return m; }); b.castShadow = true;
    const fl = new X.Sprite(new X.SpriteMaterial({ map: K.flash, blending: X.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); fl.position.set(0, UP, M.muz + .12); fl.visible = false; g.userData.own = [fl.material];
    head.rotation.order = 'YXZ'; if (M.head2) { const h2 = new X.Group(), b2 = new X.Mesh(M.head2, K.mat); h2.rotation.order = 'YXZ'; b2.castShadow = true; head.add(b, bars[0], fl); h2.add(b2, bars[1]); head.position.x = ox; h2.position.x = -ox; all.add(head, h2); all.userData.h2 = h2; } else { head.add(b, ...bars, fl); all.add(a, head); } g.add(all); root.add(g);
    const r = { g, all, up: 1, head, bars, fl, y: y - .01, z, yaw: 0, pitch: 0, spin: 0, kick: 0, ft: 0, lock: null, lost: 0, cd: 0, arm: w, muz: M.muz, mx: M.mx || 0, turns: !!M.spin, side: 0, heat: 0, on: 0, ox, lift, post: 0, head2: all.userData.h2 || null };
    if (M.lit) { const m = new X.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), l = new X.Mesh(M.lit, m); l.userData.live = 1; r.lit = m; g.userData.own.push(m); head.add(l); }
    if (w.kind === 'beam') { r.ray = new X.Group(); r.ray.position.set(0, UP, M.muz); r.ray.visible = false; for (const [q, c, o] of [[.022, 0xffffff, 1], [.06, 0xff3020, .75], [.17, 0xff1a10, .2]]) { const m = new X.MeshBasicMaterial({ color: c, opacity: o, transparent: true, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), t = new X.Mesh(tube(), m); t.scale.set(q, q, 1); t.frustumCulled = false; t.userData.live = 1; g.userData.own.push(m); r.ray.add(t); } head.add(r.ray); }
    if (window.PARTS && typeof car !== 'undefined' && root === car) { PARTS.roof(r, w.id, M.head); if (!r.see) { r.see = M.top + .1; head.add(new X.Mesh(M.eye, K.mat)); } if (window.GUNWORK) { const mt = K.mat.clone(); g.userData.own.push(mt); g.traverse((q) => { if (q.isMesh && q.material === K.mat) q.material = mt; }); GUNWORK.finish(all, { s: 2.6, key: 'roof ' + w.id + JSON.stringify(PARTS.all(w.id)) }); } } else if (!plain) head.add(new X.Mesh(M.eye, K.mat)); voice(w); dress(root); return r;
  }
  let tubeG = null; const tube = () => tubeG || (tubeG = new X.CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(PI / 2).translate(0, 0, .5));
  /** Turns the turret toward `yaw` (relative to the car) and keeps the moving parts moving. */
  function aim(r, yaw, pitch, dt, firing) {
    const step = 7.5 * dt, w = r.arm; r.yaw += clamp(ang(yaw - r.yaw), -step, step); r.pitch += clamp(pitch - r.pitch, -4 * dt, 4 * dt);
    if (r.turns) { r.spin += ((firing ? 42 : 0) - r.spin) * Math.min(1, dt * (firing ? 14 : 2.2)); r.bars[0].rotation.z += r.spin * dt; }
    const back = Math.exp((w.cd > .5 ? -7 : -22) * dt), far = r.turns ? .07 : w.cd > .5 ? .2 : .13; r.kick *= back; for (const b of r.bars) { b.userData.k *= back; b.position.z = b.userData.z - b.userData.k * far; }
    r.head.rotation.set(-r.pitch, r.yaw, 0); if (r.head2) { const q = clamp((Math.abs(r.yaw) - .7) / .7, 0, 1); r.post = r.lift * q * q * (3 - 2 * q); r.head2.rotation.copy(r.head.rotation); r.head.position.y = r.head2.position.y = r.post; } r.ft -= dt; r.fl.visible = r.ft > 0; r.on = Math.max(0, r.on - dt);
    // What glows: the railgun fills up again after a shot, the others warm up while they fire.
    if (r.lit) { r.heat = w.kind === 'rail' ? 1 - clamp(r.cd / w.cd, 0, 1) : r.heat + ((r.on > 0 ? 1 : 0) - r.heat) * Math.min(1, dt * 9); const k = w.kind === 'rail' ? .06 + 1.5 * r.heat ** 3 : .5 + r.heat * (.9 + .3 * Math.random()); r.lit.color.setScalar(k); }
    if (r.ray) { r.ray.visible = r.on > 0; if (r.ray.visible) { const k = .8 + Math.random() * .4; r.ray.scale.set(k, k, r.len || w.reach); } }
    if (r.up < 1) { r.up = Math.min(1, r.up + dt / 1.5); const k = 1 - r.up; r.all.position.y = -.72 * k * k; if (!r.head2) r.all.rotation.y = k * 2.4; }          // rising out of the roof
  }
  /** Where to point to hit something moving: the target's place when the bullet gets there. */
  function lead(px, pz, tx, tz, tvx, tvz, speed) { const t = Math.hypot(tx - px, tz - pz) / speed; return [tx + tvx * t, tz + tvz * t]; }

  // ------------------------------------------------------------------ bullets, brass and sparks
  function system(parent) {
    const NB = 140, NC = 36, NF = 14, NP = 170, NR = 16, NT = 8, K = parts(), root = new X.Group(); root.name = 'bullets'; parent.add(root);
    const glow = (pts, seg) => { const P = [], C = [], I = []; pts.forEach(([z, r, c]) => { for (let i = 0; i < seg; i++) { const a = i / seg * 2 * PI; P.push(Math.sin(a) * r, Math.cos(a) * r, z); C.push(...c); } }); for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg); } const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(P, 3)); g.setAttribute('color', new X.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; };
    // A hot nose with a tail that fades out behind it.
    const bg = glow([[.3, .002, [1, 1, .9]], [.18, .06, [1, .97, .8]], [0, .078, [1, .86, .5]], [-.7, .055, [.85, .42, .1]], [-2.8, .006, [0, 0, 0]]], 7);
    const bm = new X.InstancedMesh(bg, new X.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false, side: X.DoubleSide, fog: false }), NB);
    const cm = new X.InstancedMesh(turn([[-.05, 0], [-.05, .0115], [-.044, .0125], [-.04, .0105], [-.036, .0125], [.026, .0118], [.035, .0078], [.05, .0076], [.05, .0058], [.03, .0058]], 0, 0, 0, 10), new X.MeshStandardMaterial({ color: 0xa87a34, metalness: 1, roughness: .34 }), NC);
    bm.frustumCulled = cm.frustumCulled = false; bm.count = cm.count = 0; root.add(bm, cm);
    const B = [], C = [], F = [], Q = [], U = [], T = [], q = new X.Object3D(), dir = new V3(), hue = new X.Color();
    // Fire and smoke: soft puffs that always face the camera, all in one draw. Fire adds light, smoke takes it away.
    const pa = new X.InstancedBufferAttribute(new Float32Array(NP * 4), 4).setUsage(X.DynamicDrawUsage), pc = new X.InstancedBufferAttribute(new Float32Array(NP * 4), 4).setUsage(X.DynamicDrawUsage), pr = new X.InstancedBufferAttribute(new Float32Array(NP), 1).setUsage(X.DynamicDrawUsage);
    const pg = new X.InstancedBufferGeometry(); { const o = new X.PlaneGeometry(1, 1); pg.setIndex(o.index); pg.setAttribute('position', o.attributes.position); pg.setAttribute('uv', o.attributes.uv); pg.setAttribute('aP', pa); pg.setAttribute('aC', pc); pg.setAttribute('aR', pr); pg.instanceCount = 0; }
    const pm = new X.Mesh(pg, new X.ShaderMaterial({ transparent: true, depthWrite: false, blending: X.CustomBlending, blendSrc: X.OneFactor, blendDst: X.OneMinusSrcAlphaFactor, uniforms: { m: { value: soft2() } }, vertexShader: 'attribute vec4 aP;attribute vec4 aC;attribute float aR;varying vec2 q;varying vec4 c;void main(){float f=floor((aR+20.)*.0099471839);q=(uv*.97+.015+vec2(mod(f,2.),floor(f*.5)))*.5;c=aC;vec4 p=modelViewMatrix*vec4(aP.xyz,1.);float s=sin(aR),k=cos(aR);p.xy+=mat2(k,s,-s,k)*position.xy*aP.w;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform sampler2D m;varying vec2 q;varying vec4 c;void main(){vec4 t=texture2D(m,q);gl_FragColor=vec4(c.rgb*(.25+1.5*t.r),c.a)*t.a;}' }));
    const rm = new X.InstancedMesh(fuse([[turn([[-.21, 0], [-.21, .03], [-.18, .04], [-.17, .05], [.16, .05], [.17, .044], [.26, .036], [.33, .016], [.345, 0]], 0, 0, 0, 14), 'white'], [turn([[.17, .0455], [.17, .049], [.19, .048], [.19, .043]], 0, 0, 0, 14), 'brass'], [box(.18, .006, .09, 0, 0, -.16), 'gun'], [box(.006, .18, .09, 0, 0, -.16), 'gun']]), K.mat.clone(), NR);
    const tm2 = new X.InstancedMesh(tube(), new X.MeshBasicMaterial({ transparent: true, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: X.DoubleSide }), NT * 2); for (let i = 0; i < NT * 2; i++) tm2.setColorAt(i, hue.setRGB(1, 1, 1));
    for (const m of [pm, rm, tm2]) { m.frustumCulled = false; m.raycast = () => {}; root.add(m); } rm.count = tm2.count = 0; pm.renderOrder = 5;
    /** kind: 'fire' burns out from white to dark red, 'smoke' thins, 'dust' is smoke the colour of dry ground, 'blast' is a short bright ball. */
    function puff(kind, x, y, z, vx, vy, vz, a, b, life) { if (U.length >= NP) U.shift(); U.push({ k: kind, x, y, z, vx, vy, vz, a, b, t: 0, d: life, f: (Math.random() * 4 | 0) * 100.5309649, r: kind === 'fire' || kind === 'blast' ? Math.random() * 6 : (Math.random() - .5) * 1.1, w: (Math.random() - .5) * (kind === 'fire' ? 3 : .8) }); }
    /** What a rocket leaves: a flash, fire and smoke. */
    function burst(x, y, z, s = 1) { puff('blast', x, y, z, 0, 0, 0, 1.6 * s, 4.6 * s, .16); for (let i = 0; i < 6; i++) { const a = Math.random() * 6.3, e = (2 + Math.random() * 4) * s; puff('fire', x, y, z, Math.sin(a) * e, 1.5 + Math.random() * 3, Math.cos(a) * e, .7 * s, 2.3 * s, .3 + Math.random() * .25); } for (let i = 0; i < 3; i++) puff('smoke', x + (Math.random() - .5) * s, y + .3, z + (Math.random() - .5) * s, (Math.random() - .5) * 2, 1.6, (Math.random() - .5) * 2, 1 * s, 3.4 * s, .9 + Math.random() * .5); spark(x, y, z, 3 * s); }
    for (let i = 0; i < NF; i++) { const s = new X.Sprite(new X.SpriteMaterial({ map: K.flash, blending: X.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.visible = false; root.add(s); F.push({ s, t: 0 }); }
    function spark(x, y, z, size = 1) { const f = F.find((o) => !o.s.visible) || F[0]; f.t = .07; f.s.position.set(x, y, z); f.s.scale.setScalar(size); f.s.material.rotation = Math.random() * 6; f.s.visible = true; }
    /** One shot of whatever is on the roof of a car at {x, y, z, h, vx, vz}. o: {speed, spread} of the machine gun here, `at`: who a rocket follows, `far`: how much further it reaches here. */
    function shoot(r, at, owner, o = {}) {
      const w = r.arm, sp = (o.speed || 150) * w.speed, run = w.reach * (o.far || 1) / sp, base = at.y + r.y + UP + r.post, side = at.h + r.yaw - PI / 2, two = !r.head2 && (r.bars.length > 1 || r.mx); r.side = 1 - r.side; if (!r.mx && r.bars.length) r.bars[r.side % r.bars.length].userData.k = 1; r.kick = 1; r.on = w.cd + .05;
      const px = r.head2 ? (r.side ? -1 : 1) * r.ox : 0, sx = r.mx ? (r.side ? 1 : -1) * r.mx : two ? r.bars[r.side].position.x : 0, bx = at.x + Math.sin(at.h) * r.z + Math.cos(at.h) * px, bz = at.z + Math.cos(at.h) * r.z - Math.sin(at.h) * px, mx = bx - Math.sin(side) * sx, mz = bz - Math.cos(side) * sx, avx = at.vx || 0, avz = at.vz || 0;
      for (let k = 0; k < w.n; k++) {
        const sd = o.spread || 0, u = Math.random() + Math.random() - 1, yaw = at.h + r.yaw + (Math.random() - .5) * 2 * sd + (w.n > 1 ? u * w.fan * 1.5 : (Math.random() - .5) * 2 * w.fan), pit = r.pitch + (Math.random() - .5) * (sd + w.fan * 1.4), cp = Math.cos(pit), ux = Math.sin(yaw) * cp, uy = Math.sin(pit), uz = Math.cos(yaw) * cp;
        const b = { x: mx + ux * r.muz, y: base + uy * r.muz, z: mz + uz * r.muz, vx: ux * sp + avx, vy: uy * sp, vz: uz * sp + avz, o: owner, life: run, n: 1, k: w.kind, d: w.hit, arm: w, r };
        if (w.kind === 'beam' || w.kind === 'rail') { b.ux = ux; b.uy = uy; b.uz = uz; b.hits = []; Q.push(b); continue; }
        if (w.kind === 'rocket') { b.at = o.at || null; b.sp = Math.hypot(b.vx, b.vy, b.vz); b.st = 0; for (let i = 0; i < 3; i++) puff('smoke', mx - ux * .5, base, mz - uz * .5, avx * .7 - ux * 5 + Math.random() - .5, .6, avz * .7 - uz * 5 + Math.random() - .5, .4, 1.5, .5); }
        if (w.kind === 'flame') { const e = .75 + Math.random() * .4; for (let i = 0; i < 2; i++) puff('fire', b.x + ux * i * .5, b.y, b.z + uz * i * .5, avx + ux * sp * e + Math.random() - .5, uy * sp * e + .5 + Math.random(), avz + uz * sp * e + Math.random() - .5, .22, 1.9 + Math.random() * .9, run * (.8 + Math.random() * .3)); }
        if (B.length >= NB) B.shift(); B.push(b);
      }
      if (!o.later && w.kind !== 'beam' && w.kind !== 'flame') { const f = (w.cd > .3 ? 1.5 : .9) * (o.dim ? .3 : 1), yaw = at.h + r.yaw, cp = Math.cos(r.pitch) * (r.muz + .2); puff('blast', mx + Math.sin(yaw) * cp, base + Math.sin(r.pitch) * r.muz, mz + Math.cos(yaw) * cp, avx, 0, avz, .9 * f, 2.1 * f, .06); }
      if (w.brass && !o.later) { if (C.length >= NC) C.shift();                                                                                          // the brass goes out to the right
        C.push({ x: bx + Math.sin(side) * .2, y: base - .14, z: bz + Math.cos(side) * .2, vx: Math.sin(side) * (1.9 + Math.random()) + avx * .9, vy: 1.1 + Math.random() * .9, vz: Math.cos(side) * (2.2 + Math.random()) + avz * .9, a: Math.random() * 6, w: 14 + Math.random() * 14, t: 0, g: at.y + .04, s: w.casing || (w.id === 'rattler' ? 1 : 1.9) }); }
      const big = { shell: 1.3, pellet: 2.1, rail: 2.6, rocket: .9, beam: .35, flame: 0 }[w.kind]; r.fl.position.x = sx; if (r.head2) (r.side ? r.head2 : r.head).add(r.fl); if (big !== 0) { r.ft = w.cd > .3 ? .06 : .035; r.fl.scale.setScalar((big || 1) * (.55 + Math.random() * .5) * (o.dim ? .4 : 1)); r.fl.material.rotation = Math.random() * 6; }
    }
    /** An empty case from a weapon in the hand: h is where that points. */
    function eject(x, y, z, h, vx, vz, s, g) { if (C.length >= NC) C.shift(); const a = h - PI / 2 - .35 + Math.random() * .3, e = 1.7 + Math.random() * .9; C.push({ x, y, z, vx: Math.sin(a) * e + vx, vy: 1.5 + Math.random() * .8, vz: Math.cos(a) * e + vz, a: Math.random() * 6, w: 16 + Math.random() * 16, t: 0, g: g + .015, s: s * 1.3 }); }
    /** test(bullet, x0, z0, x1, z1) says whether the bullet hit something on this bit of its way (and how far along, in bullet.u). blast(rocket, x, y, z): it went off. */
    function tick(dt, test, blast) {
      for (const b of Q.splice(0)) { b.fast = true;                                                    // light and slugs get there at once
        const far = b.arm.reach; let s = 0, hit = false; while (s < far && !hit) { const n = Math.min(3, far - s), x0 = b.x + b.ux * s, z0 = b.z + b.uz * s, y0 = b.y; b.py = y0; b.y += b.uy * n; b.u = 1; hit = test(b, x0, z0, x0 + b.ux * n, z0 + b.uz * n); if (hit) b.y = y0 + b.uy * n * b.u; s += hit ? n * b.u : n; }
        if (b.k === 'beam') { b.r.len = Math.max(.5, s); if (!hit) continue; if (Math.random() < .5) puff('smoke', b.x + b.ux * s, b.y, b.z + b.uz * s, 0, 1.4, 0, .15, .7, .4); } else { if (T.length >= NT) T.shift(); T.push({ x: b.x, y: b.y - b.uy * s, z: b.z, ux: b.ux, uy: b.uy, uz: b.uz, l: s, t: 0 }); for (let i = 1; i < 9; i++) puff('smoke', b.x + b.ux * s * i / 9, b.y - b.uy * s * (1 - i / 9), b.z + b.uz * s * i / 9, Math.random() - .5, .5, Math.random() - .5, .1, .8, .5); }
      }
      for (let i = B.length - 1; i >= 0; i--) {
        const b = B[i], x0 = b.x, z0 = b.z; b.life -= dt;
        if (b.k === 'rocket') {
          if (b.at) { const o = b.at, tx = o.x - b.x, ty = (o.y || o.lift || 0) + .7 - b.y, tz = o.z - b.z, l = Math.hypot(tx, ty, tz) || 1, k = Math.min(1, dt * 3.2); if (tx * b.vx + tz * b.vz > 0) { b.vx += (tx / l * b.sp - b.vx) * k; b.vy += (ty / l * b.sp - b.vy) * k; b.vz += (tz / l * b.sp - b.vz) * k; } else b.at = null; }
          b.st -= dt; if (b.st <= 0) { b.st = .022; puff('smoke', b.x, b.y, b.z, 0, .4, 0, .16, .85, .45); puff('fire', b.x, b.y, b.z, b.vx * .8, b.vy * .8, b.vz * .8, .3, .1, .07); }
        }
        b.py = b.y; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.k === 'flame') b.vy += .6 * dt; else if (b.k !== 'rocket') b.vy -= 3 * dt;
        if (test(b, x0, z0, b.x, b.z) || b.life <= 0) { B.splice(i, 1); if (b.k === 'rocket') { burst(b.x, Math.max(.4, b.y), b.z, 1); if (blast) blast(b, b.x, b.y, b.z); } }
      }
      for (let i = C.length - 1; i >= 0; i--) { const c = C[i]; c.t += dt; if (c.t > 1.1) { C.splice(i, 1); continue; } c.vy -= 13 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.w * dt; if (c.y < c.g) { c.y = c.g; c.vy *= -.38; c.vx *= .6; c.vz *= .6; c.w *= .5; } }
      // A bullet is a thin thread of light: near the eye and through a scope it is drawn as thin as it looks far away.
      const eye = typeof cam !== 'undefined' ? cam : null; let nb = 0, nr = 0; q.scale.setScalar(1);
      for (const b of B) { if (b.k === 'flame') continue; const m = b.k === 'rocket' ? rm : bm, n = b.k === 'rocket' ? nr++ : nb++; if (n >= (m === rm ? NR : NB)) continue; q.position.set(b.x, b.y, b.z); dir.set(b.vx, b.vy, b.vz).normalize(); q.quaternion.setFromUnitVectors(Z, dir); const big = b.k === 'shell' ? 1.75 : b.k === 'pellet' ? .6 : 1, slim = b.k === 'rocket' || !eye ? 1 : clamp(Math.hypot(b.x - eye.position.x, b.y - eye.position.y, b.z - eye.position.z) * Math.tan(eye.fov * PI / 360) / 32, .07, 1); q.scale.set(big * slim, big * slim, big); q.updateMatrix(); m.setMatrixAt(n, q.matrix); } bm.count = Math.min(NB, nb); rm.count = Math.min(NR, nr); bm.instanceMatrix.needsUpdate = rm.instanceMatrix.needsUpdate = true; q.scale.setScalar(1);
      C.forEach((c, i) => { q.position.set(c.x, c.y, c.z); q.rotation.set(c.a, c.a * .7, 0); q.scale.setScalar(c.s || 1); q.updateMatrix(); cm.setMatrixAt(i, q.matrix); }); cm.count = C.length; cm.instanceMatrix.needsUpdate = true; q.scale.setScalar(1);
      // The railgun's line: a white thread in a wide red glow, spreading as it fades.
      for (let i = T.length - 1; i >= 0; i--) if ((T[i].t += dt / .42) >= 1) T.splice(i, 1);
      T.forEach((t, i) => { const f = 1 - t.t; dir.set(t.ux, t.uy, t.uz); q.quaternion.setFromUnitVectors(Z, dir); q.position.set(t.x, t.y, t.z); q.scale.set(.03 + .03 * f, .03 + .03 * f, t.l); q.updateMatrix(); tm2.setMatrixAt(i * 2, q.matrix); tm2.setColorAt(i * 2, hue.setRGB(f, f * .95, f * .9)); const g = .1 + .28 * t.t; q.scale.set(g, g, t.l); q.updateMatrix(); tm2.setMatrixAt(i * 2 + 1, q.matrix); tm2.setColorAt(i * 2 + 1, hue.setRGB(.5 * f * f, .09 * f * f, .05 * f * f)); }); tm2.count = T.length * 2; if (T.length) { tm2.instanceMatrix.needsUpdate = true; tm2.instanceColor.needsUpdate = true; } q.scale.setScalar(1);
      for (let i = U.length - 1; i >= 0; i--) { const p = U[i]; if (!p.seen) { p.seen = true; continue; } p.t += dt; if (p.t >= p.d) { U.splice(i, 1); continue; } const e = p.k === 'green' || p.k === 'red' ? Math.exp(-.16 * dt) : p.k === 'fire' ? Math.exp(-1.5 * dt) : Math.exp(-2.4 * dt); p.vx *= e; p.vy *= e; p.vz *= e; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt; }
      U.forEach((p, i) => { const u = p.t / p.d, s = p.a + (p.b - p.a) * (p.k !== 'fire' && p.k !== 'blast' ? Math.sqrt(u) : u); pa.setXYZW(i, p.x, p.y, p.z, s); pr.setX(i, p.f + p.r); let r, g, b, a;
        if (p.k === 'fire') { const f = Math.min(1, (1 - u) * 1.7) * Math.min(1, u * 14 + .3); r = 1.05 * f; g = (.82 * (1 - u) ** 1.5 + .06) * f; b = .5 * Math.max(0, 1 - u * 2.6) ** 2 * f; a = .3 * u * f; } else if (p.k === 'smoke') { a = .34 * (1 - u); r = g = b = a * .3; } else if (p.k === 'stone') { a = .8 * (1 - u); r = a * .74; g = a * .68; b = a * .6; } else if (p.k === 'green') { a = .2 * (1 - u) * Math.min(1, u * 8 + .3); r = a * .16; g = a * .62; b = a * .27; } else if (p.k === 'red') { a = .2 * (1 - u) * Math.min(1, u * 8 + .3); r = a * .78; g = a * .13; b = a * .08; } else if (p.k === 'white') { a = .5 * (1 - u); r = a * .8; g = a * .87; b = a * .9; } else if (p.k === 'dust') { a = .3 * (1 - u); r = a * .56; g = a * .4; b = a * .26; } else { const f = 1 - u; r = 1.5 * f; g = 1.15 * f; b = .8 * f; a = 0; } pc.setXYZW(i, r, g, b, a); }); pg.instanceCount = U.length; pm.visible = U.length > 0; if (U.length) pa.needsUpdate = pc.needsUpdate = pr.needsUpdate = true;
      for (const f of F) if (f.s.visible && (f.t -= dt) <= 0) f.s.visible = false;
    }
    return { shoot, tick, eject, spark, puff, burst, root, bullets: B, clear() { B.length = C.length = Q.length = U.length = T.length = 0; bm.count = cm.count = rm.count = tm2.count = pg.instanceCount = 0; F.forEach((f) => { f.s.visible = false; }); } };
  }
  const Z = new V3(0, 0, 1);
// Four clouds side by side, two by two: how thick (alpha) and how light (red). Made of round lumps, each lit from above, torn at the edge.
  let softT = null; function soft2() {
    if (softT) return softT; const N = 128, c = document.createElement('canvas'); c.width = c.height = N * 2; const g = c.getContext('2d'), im = g.createImageData(N * 2, N * 2); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let q = 0; q < 4; q++) {
      const L = []; for (let i = 0; i < 34; i++) { const a = i * 2.4 + q, d = .62 * Math.sqrt(i / 34) * (.75 + .5 * r()); L.push([Math.sin(a) * d, Math.cos(a) * d, .17 + .2 * r() * (1 - d * .7), r()]); }
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * 2 - 1, v = y / N * 2 - 1; let h = 0, l = .5, t = 0; for (const [a, b, e, k] of L) { const dx = (u - a) / e, dy = (v - b) / e, d = dx * dx + dy * dy; if (d >= 1) continue; const z = Math.sqrt(1 - d) * e + k * .1; t += (1 - d) ** 1.5 * .62; if (z > h) { h = z; l = .5 - dy * .34 + Math.sqrt(1 - d) * .16 + (k - .5) * .16; } } const f = Math.max(0, 1 - Math.hypot(u, v) ** 3 * 1.05), a1 = Math.min(1, t) ** .9 * f, o = ((y + (q >> 1) * N) * N * 2 + x + (q & 1) * N) * 4, w = Math.max(0, Math.min(255, l * 255)) | 0; im.data[o] = im.data[o + 1] = im.data[o + 2] = w; im.data[o + 3] = Math.max(2, a1 * 255); }
    }
    g.putImageData(im, 0, 0); softT = new X.CanvasTexture(c); softT.premultiplyAlpha = false; softT.generateMipmaps = false; softT.minFilter = X.LinearFilter; return softT;
  }

  // ------------------------------------------------------------------ sound: worked out as numbers, once
  /** Everything that makes the sounds, on its own: it is sent as text to another thread (soundwork.js), so it may use nothing from outside. */
  function workshop() {
  const PI = Math.PI;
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
    // What tells you that you hit: a dry tick. The last of somebody's armour: a plate that bursts. Somebody out by your hand: a blow, and two notes that climb.
    tick: [.09, (d, sr) => { let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; ph += 2 * PI * (1500 + 1700 * Math.exp(-t * 120)) / sr; d[i] = (Math.sin(ph) * Math.exp(-t * 75) * .8 + rnd() * Math.exp(-t * 420) * .5) * Math.min(1, (d.length - i) / 200); } }],
    shatter: [.55, (d, sr) => { metal(d, sr, 0, 620, .5, .07); for (let k = 0; k < 12; k++) { const s = Math.floor(Math.random() * .2 * sr), w = 2 * PI * (2300 + Math.random() * 4200) / sr, a = .1 + Math.random() * .12; for (let i = s, m = Math.min(d.length, s + sr * .2); i < m; i++) d[i] += Math.sin((i - s) * w) * a * Math.exp(-(i - s) / sr * 30); } for (let i = 0; i < d.length; i++) d[i] = soft(d[i] + rnd() * Math.exp(-i / sr * 60) * .6) * .8 * Math.min(1, (d.length - i) / 900); }],
    kill: [1, (d, sr) => { let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; ph += 2 * PI * (46 + 130 * Math.exp(-t * 26)) / sr; let v = Math.sin(ph) * Math.exp(-t * 9) * 1.3 + rnd() * Math.exp(-t * 120) * .5; for (const [at, hz] of [[.05, 523.250], [.15, 783.990]]) if (t > at) { const u = t - at, w = 2 * PI * hz * u; v += (Math.sin(w) + .45 * Math.sin(2.01 * w) + .2 * Math.sin(3.02 * w)) * Math.exp(-u * 6.5) * Math.min(1, u * 400) * .42; } d[i] = soft(v * 1.2) * .8 * Math.min(1, (d.length - i) / 2000); } }],
    // A boot on the ground: the heel, then the grit under the sole.
    step: [.16, (d, sr) => { let lo = 0, bp = 0, w = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = rnd(); lo += (n - lo) * .045; bp += (n - bp) * .32; w += (bp - w) * .06; d[i] = (Math.sin(2 * PI * 74 * t) * Math.exp(-t * 58) * .7 + lo * Math.exp(-t * 46) * 3 + (bp - w) * (Math.exp(-t * 60) * .35 + .3 * Math.exp(-Math.pow((t - .055) / .022, 2)))) * Math.min(1, t * 900) * Math.min(1, (d.length - i) / (sr * .02)); } }],
    // A shot in a wall: the crack of the plaster, then crumbs coming down.
    chip: [.3, (d, sr) => { let lo = 0, bp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = rnd(); lo += (n - lo) * .12; bp += (n - bp) * .5; d[i] = soft(((n - bp) * Math.exp(-t * 95) * 1.3 + lo * Math.exp(-t * 48) * 3.2 + Math.sin(2 * PI * 210 * t) * Math.exp(-t * 70) * .6) * 1.7) * .8; } for (let k = 0; k < 9; k++) { const s = Math.floor((.04 + Math.random() * .2) * sr), a = .06 + Math.random() * .1; for (let i = s, m = Math.min(d.length, s + sr * .012); i < m; i++) d[i] += rnd() * a * Math.exp(-(i - s) / sr * 420); } for (let i = 0; i < d.length; i++) d[i] *= Math.min(1, (d.length - i) / 300); }],
    plop: [.3, (d, sr) => { let ph = 0, bp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = rnd(); bp += (n - bp) * .3; ph += 2 * PI * (260 + 900 * t) / sr; d[i] = (Math.sin(ph) * Math.exp(-t * 26) * .5 + bp * Math.exp(-t * 17) * .9) * Math.min(1, t * 300) * Math.min(1, (d.length - i) / 300); } }],
    // What a shot of ours does to whoever it hits: short, low and hard.
    whack: [.2, (d, sr) => { let lo = 0, ph = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = rnd(); lo += (n - lo) * .2; ph += 2 * PI * (72 + 210 * Math.exp(-t * 60)) / sr; d[i] = soft(2.2 * (Math.sin(ph) * Math.exp(-t * 26) * 1.1 + lo * Math.exp(-t * 60) * 2.2 + rnd() * Math.exp(-t * 330) * .7)) * .8 * Math.min(1, (d.length - i) / 400); } }],
    // A bullet going past the ear: a snap, then the air behind it falling in pitch.
    zip: [.26, (d, sr) => { let a = 0, b = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, f = .5 * Math.exp(-t * 9) + .06, n = rnd(); a += f * (n - a - b * .5); b += f * a; d[i] = soft(rnd() * Math.exp(-t * 480) * 1.1 + a * Math.exp(-t * 17) * 1.5) * .8 * Math.min(1, (d.length - i) / 300); } }],
    // The last shot coming back from the walls of the town.
    echo: [1.3, (d, sr) => { let lo = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; lo += (rnd() - lo) * (.035 + .1 * Math.exp(-t * 5)); let e = 0; for (const [at, v] of [[0, .5], [.11, 1], [.27, .6], [.46, .34], [.7, .2]]) if (t > at) e += v * Math.min(1, (t - at) * 60) * Math.exp(-(t - at) * 9); d[i] = soft(lo * e * 4.5) * .7 * Math.min(1, (d.length - i) / (sr * .2)); } }],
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
    // A long blade through the air: a breath that rises and falls in pitch.
    swish: [.34, (d, sr) => { let a = 0, b = 0; for (let i = 0; i < d.length; i++) { const t = i / sr / .34, e = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 2.2), f = .06 + .30 * e, n = rnd(); a += f * (n - a - b * .9); b += f * a; d[i] = a * e * 1.5; } }],
    // Twin autocannon: deeper and rounder than the machine gun, with a long breech.
    cannon: [.85, (d, sr) => { let lo = 0, lo2 = 0, bp = 0, ph = 0; const tune = .92 + Math.random() * .14; for (let i = 0; i < d.length; i++) { const t = i / sr, n = rnd(); lo += (n - lo) * .1; lo2 += (n - lo2) * .022; bp += (n - bp) * .4; ph += 2 * PI * (33 + 120 * Math.exp(-t * 30)) * tune / sr; d[i] = soft(2.5 * ((n - bp) * Math.exp(-t * 150) * 1.2 + lo * Math.exp(-t * 20) * 3 + Math.sin(ph) * Math.exp(-t * 11) * 1.5 + lo2 * Math.exp(-t * 5) * 1.5) * Math.max(0, 1 - i / d.length)) * .76; } metal(d, sr, .05, 620 * tune, .22, .08); metal(d, sr, .12, 430 * tune, .16, .07); }],
    // Scatter gun: four barrels let go together, then the drum turns over.
    scatter: [1.05, (d, sr) => { let lo = 0, bp = 0, ph = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = rnd(); lo += (n - lo) * .13; bp += (n - bp) * .5; ph += 2 * PI * (36 + 150 * Math.exp(-t * 38)) / sr; const e = Math.exp(-t * 13) + .8 * Math.exp(-Math.max(0, t - .014) * 16) * (t > .014 ? 1 : 0); d[i] = soft(3 * (lo * e * 2.2 + (n - bp) * Math.exp(-t * 60) * 1.1 + Math.sin(ph) * Math.exp(-t * 10) * 1.3) * Math.max(0, 1 - i / d.length)) * .9; } metal(d, sr, .38, 700, .3, .06); metal(d, sr, .5, 980, .34, .05); }],
    // Flamethrower: a breath of burning fuel. Each piece fades in and out so that one runs into the next.
    flame: [.42, (d, sr) => { let a = 0, b = 0, fl = 0; for (let i = 0; i < d.length; i++) { const u = i / d.length, n = rnd(); a += (n - a) * .22; b += (n - b) * .03; if (i % 90 === 0) fl = .65 + Math.random() * .5; d[i] = soft((a * .75 + b * 2.6) * fl * 1.5) * Math.sin(PI * u) ** 2 * .62; } }],
    // Laser: a mains hum with an edge, cut so that shots 92 ms apart join into one steady tone.
    beam: [.184, (d, sr) => { const f = 1 / .092; for (let i = 0; i < d.length; i++) { const t = i / sr, u = i / d.length, w = 2 * PI * t * f; let v = 0; for (const [k, a] of [[9, .5], [18, .42], [27, .3], [45, .2], [90, .16], [135, .1], [181, .06]]) v += Math.sin(w * k + k) * a; d[i] = soft(v * 1.3 + rnd() * .05) * Math.sin(PI * u) ** 2 * .5; } }],
    // A small rocket leaving its tube.
    rocket: [.95, (d, sr) => { let a = 0, b = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = rnd(); a += (n - a) * (.5 * Math.exp(-t * 3) + .06); b += (n - b) * .04; d[i] = soft(2.2 * (a * Math.min(1, t * 90) * Math.exp(-t * 4.2) * 1.5 + b * Math.exp(-t * 9) * 3 + rnd() * Math.exp(-t * 90) * .8)) * .68 * Math.min(1, (d.length - i) / (sr * .1)); } metal(d, sr, 0, 520, .25, .08); }],
    blast: [1.5, (d, sr) => { let lo = 0, lo2 = 0, ph = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = rnd(); lo += (n - lo) * (.03 + .22 * Math.exp(-t * 9)); lo2 += (n - lo2) * .015; ph += 2 * PI * (28 + 90 * Math.exp(-t * 14)) / sr; d[i] = soft(3 * (lo * Math.exp(-t * 4.6) * 2.2 + lo2 * Math.exp(-t * 2.6) * 2.4 + Math.sin(ph) * Math.exp(-t * 6) * 1.2 + n * Math.exp(-t * 120) * .7)) * .85 * Math.min(1, (d.length - i) / (sr * .2)); } }],
    // Railgun: a crack like a whip, the bang of the air closing again, then the rails singing down.
    rail: [1.5, (d, sr) => { let lo = 0, p = 0, q = 0, ph = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = rnd(); lo += (n - lo) * .08; p += (420 + 3400 * Math.exp(-t * 26)) / sr; q += (190 + 520 * Math.exp(-t * 3.4)) / sr; ph += 2 * PI * (30 + 140 * Math.exp(-t * 22)) / sr; d[i] = soft(2.4 * (n * Math.exp(-t * 130) * 1.3 + lo * Math.exp(-t * 9) * 2.4 + Math.sin(ph) * Math.exp(-t * 7) * 1.3 + (((p % 1) * 2 - 1) * Math.exp(-t * 20) * .5 + Math.sin(2 * PI * q + Math.sin(2 * PI * q * 2.01) * 1.2) * .16 * Math.exp(-t * 3.2)))) * .85 * Math.min(1, (d.length - i) / (sr * .2)); } }],
    hiss: [.7, (d, sr) => { let b = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = rnd(); b += (n - b) * .35; d[i] = (n - b) * Math.min(1, t * 60) * Math.exp(-t * 6.5) * .4; } }],
    hall: [1.5, (d, sr) => { let b = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; b += (rnd() - b) * (.5 * Math.exp(-t * 2.2) + .05); d[i] = b * Math.exp(-t * 3.6) * (t < .012 ? 0 : 1); } }],
  };
  MAKE.heavy = [.5, MAKE.cannon[1]];
  return { MAKE, make(k, sr) { const d = new Float32Array(Math.ceil(MAKE[k][0] * sr)); MAKE[k][1](d, sr); return d; } };
  }
  const { MAKE } = workshop(); SOUNDWORK.add('gun', workshop);
  // The sounds of the weapons from the Market are only worked out when a car with that weapon turns up.
  /** The crash is long and thick, so it is made at half the detail: half the wait, and little to hear of the difference. */
  const rate = (A, k) => k === 'crunch' ? Math.max(16000, A.sampleRate / 2) : A.sampleRate;
  const EXTRA = { swish: 2, cannon: 3, heavy: 4, scatter: 2, flame: 3, beam: 1, rocket: 2, rail: 2, blast: 2 }, made = {}, VAR = Object.assign({ shot: 5, step: 4, ping: 3, crunch: 3, chip: 3, whack: 2, zip: 2 }, EXTRA), wants = [];
  /** Gets the sounds of a weapon ready, one after another, a moment apart. */
  function voice(w) { const L = [w.snd, ...(w.blast ? ['blast'] : [])].filter((k) => EXTRA[k] && !wants.includes(k)); if (!L.length) return; const go = wants.length; wants.push(...L); if (go) return; const next = () => { const k = wants[0]; if (!k) return; if (!A) return setTimeout(next, 700); if ((made[k] || []).filter(Boolean).length >= VAR[k]) wants.shift(); else { for (let i = 0; i < VAR[k]; i++) order(k); wants.shift(); } setTimeout(next, 45); }; setTimeout(next, 250); }
  const asked = {};
  /** Has the next missing version of a sound made on the other thread. */
  function order(k) {
    if (!A || REAL[k] || !MAKE[k]) return; const n = VAR[k] || 1, M = made[k] = made[k] || [], Q = asked[k] = asked[k] || []; for (let i = 0; i < n; i++) if (!M[i] && !Q[i]) { const sr = rate(A, k); Q[i] = true; SOUNDWORK.ask('gun', k, sr, (d) => { Q[i] = !d; if (!d || !A) return; const b = A.createBuffer(1, d.length, sr); b.copyToChannel(d, 0); M[i] = b; const w = late[k]; delete late[k]; if (w) for (const f of w) f(b); }); return; }
  }
  const late = {};
  // Most of it is real by now (tools/sounds.py): sounds.bin, recordings under the names of the made ones. Whatever is in there is not made any more.
  const REAL = {}; let fetched = null;
  function reals() {
    if (fetched === A || !A) return; const C = fetched = A; for (const k in REAL) delete REAL[k];
    ASSETS.get('sounds').then((b) => { const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); for (const k in H) for (const [at, len] of H[k]) C.decodeAudioData(b.slice(4 + n + at, 4 + n + at + len), (q) => { const d = q.getChannelData(0); let i = 0; while (i < d.length - 1 && Math.abs(d[i]) < .008) i++; i = Math.max(0, i - 30); const c = C.createBuffer(1, d.length - i, q.sampleRate); c.copyToChannel(d.subarray(i), 0); (REAL[k] = REAL[k] || []).push(c); }, () => {}); }).catch(() => { fetched = null; });
  }
  /** One of the versions there are, or null while the first is still being made; `then` gets it when it is. */
  function buffer(A, kind, then) { reals(); const Q = REAL[kind]; if (Q) return Q[Math.random() * Q.length | 0]; if (!MAKE[kind]) return null; const L = (made[kind] || []).filter(Boolean), n = VAR[kind] || 1; if (L.length < n) order(kind); if (L.length) return L[Math.random() * L.length | 0]; if (then) (late[kind] = late[kind] || []).push(then); return null; }
  // The guns in the hand are real ones, recorded (tools/gunsounds.py): shots.bin, fetched on the way into Riftfall. Until it is there the made ones stand in.
  const TAPE = {}, STAND = { magout: ['clamp', 1.5], magin: ['clamp', 1.15], bolt: ['ratchet', 1.4], rack: ['clamp', 1.5], turn: ['clamp', 1.4], dry: ['empty', 1] }; let taping = false, bus = null, last = null;
  function tapes() {
    if (taping || !A) return; taping = true;
    ASSETS.get('shots').then(async (b) => { const C = A, n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), on = window.HANDS ? HANDS.st : {}, soon = (k) => k === on.on || k === on.two || STAND[k] ? 0 : 1; // what is carried first, then the rest one after the other, so that no frame has to wait for all thirty
      for (const k of Object.keys(H).sort((p, q) => soon(p) - soon(q))) await Promise.all(H[k].map(([at, len]) => new Promise((ok) => C.decodeAudioData(b.slice(4 + n + at, 4 + n + at + len), (q) => {
        // An mp3 begins with a little silence, and a shot must not come late.
        const d = q.getChannelData(0); let i = 0; while (i < d.length - 1 && Math.abs(d[i]) < .012) i++; i = Math.max(0, i - 30); const c = C.createBuffer(1, d.length - i, q.sampleRate); c.copyToChannel(d.subarray(i), 0); (TAPE[k] = TAPE[k] || []).push(c); ok();
      }, () => ok())))); }).catch(() => { taping = false; });
  }
  /** A recording, with no place in the world. muffled: through a silencer. Returns its own loudness, to turn it down later. */
  function tape(kind, vol, rate, muffled) {
    if (!bus || bus.c !== A) { const k = A.createDynamicsCompressor(); k.threshold.value = -14; k.knee.value = 8; k.ratio.value = 4; k.attack.value = .002; k.release.value = .09; k.connect(snd.out); bus = { c: A, k }; }
    const L = TAPE[kind], s = A.createBufferSource(), g = A.createGain(); s.buffer = L[Math.random() * L.length | 0]; s.playbackRate.value = rate * (.98 + Math.random() * .04); g.gain.value = vol; s.connect(g); if (muffled) { const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1300; g.connect(f); f.connect(bus.k); } else g.connect(bus.k); s.start(); return g;
  }
  /** A gun in the hand goes off. The roar of the shot before gives way, so that a burst stays a row of shots and the last one rings out. */
  function hand(w, vol, rate, muffled) {
    try { if (!A || !snd || A.state !== 'running') return; tapes(); if (!w.rec || !TAPE[w.rec]) return own(w.snd, vol, (w.pitch || 1.1) * (muffled ? .82 : 1)); if (last) { const t = A.currentTime, p = last.gain; p.cancelScheduledValues(t); p.setTargetAtTime(p.value * .22, t, .03); } last = tape(w.rec, vol * 1.5, rate, muffled); } catch (e) {}
  }
  /** Magazines, bolts and pumps. */
  function part(kind, vol = 1, rate = 1) { try { if (!A || !snd || A.state !== 'running') return; if (TAPE[kind]) tape(kind, vol, rate); else own(STAND[kind][0], vol, STAND[kind][1] * rate); } catch (e) {} }
  /** Plays one of the recordings into `out` at time `t`. */
  function play(A, out, kind, vol = 1, t = 0, rate = 1) { const s = A.createBufferSource(), g = A.createGain(); const asked1 = performance.now(), b0 = buffer(A, kind, (b) => { if (performance.now() - asked1 < 150) try { s.buffer = b; } catch (e) {} }); if (b0) s.buffer = b0; s.playbackRate.value = rate * (.97 + Math.random() * .06); g.gain.value = vol; s.connect(g); g.connect(out); s.start(t || A.currentTime); return s; }
  /** The same with no place in the world: the player's own gun. */
  function own(kind, vol = 1, rate = 1) { try { if (A && snd && A.state === 'running') play(A, snd.out, kind, vol, 0, rate); } catch (e) {} }
  /** Recordings that go on and on (the helicopter, the far battle), seconds of the part that repeats. Starts one at no loudness: {s, g}, or null while it is not there yet. */
  const LOOP = { heli: 9, war: 20, tank: 8, tracks: 4, ship: 9 };
  function endless(kind) { try { if (!A || !snd || A.state !== 'running') return null; reals(); const b = REAL[kind] && REAL[kind][0]; if (!b) return null; const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.loop = true; s.loopStart = .15; s.loopEnd = Math.min(b.duration, .15 + LOOP[kind]); g.gain.value = 0; s.connect(g); g.connect(snd.out); s.start(0, .15); return { s, g }; } catch (e) { return null; } }
  /** The gun rising out of the roof and locking itself down. */
  function deploy(n = 0) { try { if (!A || !snd || A.state !== 'running') return; if (n < 8 && ['hall', 'servo', 'ratchet', 'clamp', 'load', 'slam'].some((k) => !REAL[k] && (!made[k] || !made[k][0]))) { ready(); setTimeout(() => deploy(n + 1), 150); return; } const t = A.currentTime + .02, o = room(A); play(A, o, 'servo', .8, t, .8); play(A, o, 'ratchet', .7, t + .35); play(A, o, 'clamp', .6, t + .95, .8); play(A, o, 'load', .7, t + 1.2); play(A, o, 'slam', .75, t + 1.62, 1.15); } catch (e) {} }
  /** A way out through a big steel hall. */
  let rm = null; function room(A) { if (rm && rm.c === A) return rm.i; const i = A.createGain(), cv = A.createConvolver(), w = A.createGain(), k = A.createDynamicsCompressor(); k.threshold.value = -12; k.ratio.value = 5; { const b = buffer(A, 'hall', (q) => { cv.buffer = q; }); if (b) cv.buffer = b; } w.gain.value = .55; i.connect(k); i.connect(cv); cv.connect(w); w.connect(k); k.connect(snd.out); rm = { c: A, i }; return i; }
  // Brackets round whoever the gun is holding on to.
  const css = document.createElement('style'); css.textContent = `.gunlk{position:absolute;transform:translate(-50%,-50%);color:#fff;pointer-events:none}.gunlk.on{color:#ff4a3a}.gunlk i{position:absolute;width:26%;height:34%;border:2px solid currentColor;filter:drop-shadow(0 0 2px #000)}.gunlk i:nth-child(1){left:0;top:0;border-right:0;border-bottom:0}.gunlk i:nth-child(2){right:0;top:0;border-left:0;border-bottom:0}.gunlk i:nth-child(3){left:0;bottom:0;border-right:0;border-top:0}.gunlk i:nth-child(4){right:0;bottom:0;border-left:0;border-top:0}`; document.head.appendChild(css);
  const mark = (l, t, d, on) => { const w = clamp(1300 / Math.max(6, d), 26, 100); return `<div class="gunlk${on ? ' on' : ''}" style="left:${l.toFixed(1)}px;top:${t.toFixed(1)}px;width:${w.toFixed(0)}px;height:${(w * .72).toFixed(0)}px"><i></i><i></i><i></i><i></i></div>`; };
  /** Every recording there is, each as often as it has versions; `make` prepares the next missing one of a kind. */
  const recordings = () => Object.keys(MAKE).filter((k) => !EXTRA[k]).flatMap((k) => Array(VAR[k] || 1).fill(k));
  const make = order;
  let readied = false; const ready = () => { try { if (readied || !A) return; readied = true; reals(); const L = recordings(), next = () => { for (const k of L) order(k); }; next(); } catch (e) {} };

  window.GUN = { endless, dress, MODELS, build: { fuse, metal, box, cyl, drum, puck, rod, turn, cut, bolt, round, belt, hose, can, fork, UP, get far() { return far; } }, voice, fit, shape, remove, aim, lead, system, play, own, ready, recordings, make, deploy, room, mark, buffer, MUZ, MAKE, hand, part, tapes, TAPE, REAL };
})();
