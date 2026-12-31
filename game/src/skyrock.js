// What hangs over the middle of the Old City in Riftfall: a piece of it that the rift tore out of the ground. Layers of rock below, broken off steeply,
// with roots of steel and pipe hanging out; the old street and the stumps of its houses on top; round it smaller pieces of rock, road and wall that
// turn slowly. In the deep cracks the light of the rift. riftmap.js puts it there. Exposes window.SKYROCK {make(ctx)}.
(() => {
  if (!window.THREE || !window.RIFTWORLD) return;
  const X = THREE, WD = RIFTWORLD, PI = Math.PI, TAU = PI * 2, mix = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  const lin = (c) => { const q = new X.Color(c).convertSRGBToLinear(); return [q.r, q.g, q.b]; };
  const BEDS = ['#6e6353', '#54493d', '#7b6d59', '#4a4038', '#665a4b', '#3f3833', '#5c5145'].map(lin), TOP = { road: lin('#4b4b4c'), pave: lin('#8b867b'), soil: lin('#5a4c39'), grass: lin('#4f5a34') };
  /** Smooth noise round a circle, so that a piece closes on itself. */
  const round = (a, f, s) => WD.vn(Math.cos(a) * f + s * 7.3 + 50, Math.sin(a) * f + s * 3.1 + 50);
  /** A piece torn out of the ground, r wide and deep high, its top at 0. n: how fine. One list of triangles: places and colours. */
  function piece(out, r, deep, s, n, at = [0, 0, 0], tilt = [0, 0, 0], street) {
    const rows = [], up = Math.max(2, n >> 3), down = Math.max(5, n >> 1), M = new X.Matrix4().makeRotationFromEuler(new X.Euler(...tilt)).setPosition(...at), v = new X.Vector3();
    const edge = (a) => r * (.62 + .42 * round(a, 1.3, s) + .2 * (round(a, 4, s + 2) - .5) + .1 * (round(a, 11, s + 5) - .5));
    // where the rock is still deep below the top, and how far in it goes there: hard beds stand out, soft ones have broken back
    const beds = Math.max(4, Math.round(deep / Math.max(2.2, r * .09)));
    for (let j = 0; j <= up; j++) { const k = j / up, row = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, e = edge(a) * k; row.push([Math.cos(a) * e, (WD.vn(Math.cos(a) * e * .12 + s, Math.sin(a) * e * .12) - .5) * r * .05 - (k > .9 ? r * .012 : 0), Math.sin(a) * e]); } rows.push(row); }
    for (let j = 1; j <= down; j++) {
      const k = j / down, row = []; for (let i = 0; i < n; i++) {
        const a = i / n * TAU, spur = .55 + .8 * round(a, 2.2, s + 9), low = deep * (.45 + .75 * spur) * (1 - .25 * round(a, 7, s + 3)), y = k * low, bed = y / deep * beds + (round(a, 1.6, s + 4) - .5) * 1.4, hard = WD.hash(Math.floor(bed) + 40, s * 13 + 1), step = sm(.55, 1, bed - Math.floor(bed));
        const fall = Math.pow(1 - k, r > 60 ? .56 : .4) * (1 - .22 * k), e = edge(a) * Math.max(.02, fall) * (.86 + .2 * mix(hard, WD.hash(Math.floor(bed) + 41, s * 13 + 1), step)) * (1 + .22 * (round(a, 6, s + j * .16) - .5) + .16 * (round(a, 17, s + 20 + j * .4) - .5)); row.push([Math.cos(a) * e, -y - r * .012 + (round(a, 13, s + j) - .5) * deep * .035, Math.sin(a) * e]);
      } rows.push(row);
    }
    const col = (p, top) => { if (!top) { const b = Math.floor(-p[1] / deep * beds + (WD.vn(p[0] * .05 + 9, p[2] * .05 + 9) - .5) * 1.4), q = BEDS[Math.abs(b * 3 + (s | 0)) % BEDS.length], d = .72 + .42 * WD.hash(Math.round(p[0] * 3), Math.round(p[1] * 3 + p[2] * 5)); return q.map((c) => c * d); } if (street && Math.abs(p[0]) < 6.5) return TOP.road; if (street && Math.abs(p[0]) < 10) return TOP.pave; const g = WD.vn(p[0] * .09 + 3, p[2] * .09 + 3); return g > .52 ? TOP.grass : g > .4 ? TOP.soil : TOP.pave; };
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const i2 = (i + 1) % n, a = rows[j][i], b = rows[j][i2], c = rows[j + 1][i2], d = rows[j + 1][i], flip = WD.hash(i + j * 7, s) < .5; for (const t of flip ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) { const m = [0, 1, 2].map((q) => (t[0][q] + t[1][q] + t[2][q]) / 3), C = col(m, j < up); for (const p of t) { v.set(...p).applyMatrix4(M); out.P.push(v.x, v.y, v.z); out.C.push(...C); } } }
    return (x, z) => rows[0][0][1] + (WD.vn(x * .12 + s, z * .12) - .5) * r * .05;
  }
  /** Anything made of three.js shapes, into the same list. */
  function add(out, g, c, d = 1) { if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, q = lin(c); for (let i = 0; i < p.count; i++) { out.P.push(p.getX(i), p.getY(i), p.getZ(i)); out.C.push(q[0] * d, q[1] * d, q[2] * d); } }
  /** A slab broken out of a road or a wall: a ragged outline, thick as it was. */
  function slab(R, w, h, thick) { const n = 9 + (R() * 5 | 0), S = new X.Shape(); for (let i = 0; i < n; i++) { const a = i / n * TAU, k = .62 + R() * .42, c = Math.cos(a), s = Math.sin(a), q = Math.min(1 / Math.max(.01, Math.abs(c)), 1 / Math.max(.01, Math.abs(s))); S[i ? 'lineTo' : 'moveTo'](c * q * w / 2 * k, s * q * h / 2 * k); } return new X.ExtrudeGeometry(S, { depth: thick, bevelEnabled: false, steps: 1 }).translate(0, 0, -thick / 2); }
  /** The stump of a house: floors on columns, what is left of its walls, the bars sticking out where it broke. */
  function stump(out, R, x, z, y, a, b, floors, brick, ry) {
    const put = (g, c, d) => add(out, g.rotateY(ry).translate(x, y, z), c, d), box = (w, h, l, X0, Y0, Z0) => new X.BoxGeometry(w, h, l).translate(X0, Y0 + h / 2, Z0), wall = brick ? '#7a4a38' : '#8f887a';
    for (let f = 0; f <= floors; f++) { const k = f === floors ? .55 + R() * .3 : 1, H = f * 3.3; put(slab(R, a * 2 * (.9 + .2 * k), b * 2 * k, .34).rotateX(PI / 2).translate(0, H, (k - 1) * b * .7), '#77726a', .9); if (f === floors) break; for (const p of [-1, 0, 1]) for (const q of [-1, 1]) if (f < floors - 1 || R() < .6) put(box(.5, f < floors - 1 ? 3.3 : 1.2 + R() * 2, .5, p * a * .82, H, q * b * .82), '#6d685f');
      // the outer walls: piers between the windows, some of them gone
      for (const q of [-1, 1]) for (let i = 0; i < 6; i++) { if (R() < .2 + .35 * f / floors) continue; const u = (i - 2.5) / 3 * a; put(box(a / 6.4, 3.3 * (f === floors - 1 ? .35 + R() * .6 : 1), .3, u, H, q * b * .97), wall, .8 + R() * .3); put(box(a / 3, .9, .28, u, H, q * b * .97), wall, .75); } for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { if (R() < .25 + .35 * f / floors) continue; const u = (i - 1.5) / 2 * b; put(box(.3, 3.3 * (f === floors - 1 ? .4 + R() * .5 : 1), b / 4.4, q * a * .97, H, u), wall, .8 + R() * .3); put(box(.28, .9, b / 2, q * a * .97, H, u), wall, .75); } }
    for (let k = 0; k < 14; k++) { const l = .8 + R() * 1.8; put(new X.CylinderGeometry(.045, .045, l, 4).rotateX((R() - .5) * .9).rotateZ((R() - .5) * .9).translate((R() - .5) * a * 1.7, floors * 3.3 + l * .4, (R() - .5) * b * 1.2), '#4a3226'); }
  }
  const geo = (o) => { const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(o.P, 3)); g.setAttribute('color', new X.Float32BufferAttribute(o.C, 3)); g.computeVertexNormals(); return g; };
  /** ctx: {hazy, haze: the fog line for the shader, tile: the ground picture (its blue is bare rock) or null, plain: another picture for its blue, U: {uTime}, fine: 0 to 2}. */
  function make({ hazy, haze, tile, plain, U, fine }) {
    const R = WD.dice(4), v = (a, b) => a + R() * (b - a), main = { P: [], C: [] }, far = { P: [], C: [] }, near = { P: [], C: [] }, N = [56, 84, 120][fine] || 84, tone = new X.Group();
    const on = piece(main, 84, 58, 3, N, [0, 74, 0], [.05, 0, -.04], true); for (const [r, d, x, y, z, s] of [[30, 30, 96, 66, -34, 5], [24, 27, -92, 84, 40, 8], [19, 22, 40, 52, 96, 11], [15, 19, -58, 58, -88, 14]]) piece(main, r, d, s, N >> 1, [x, y, z], [v(-.2, .2), v(0, 6), v(-.2, .2)], r > 23);
    // On top: two rows of house stumps along the street, lamp posts that lean.
    for (const [x, z, a, b, f, k, ry] of [[-22, -20, 9, 9, 4, 1, .03], [-24, 12, 10, 8, 2, 0, -.05], [22, -10, 9, 10, 5, 0, .02], [23, 18, 8, 8, 3, 1, .08], [-20, 34, 7, 7, 1, 1, .1], [18, -36, 8, 6, 2, 1, -.06]]) stump(main, R, x, z, 73.4 + on(x, z), a, b, f, k, ry);
    for (let k = 0; k < 6; k++) { const z = -44 + k * 16, x = k % 2 ? 8 : -8, h = 7; add(main, new X.CylinderGeometry(.1, .15, h, 6).translate(0, h / 2, 0).rotateX(v(-.3, .3)).rotateZ(v(-.3, .3)).translate(x, 73.6 + on(x, z), z), '#3c3f41'); }
    // Out of the broken sides: water mains, girders, cables that hang down.
    for (let k = 0; k < 16; k++) { const a = v(0, TAU), d = v(48, 64), l = v(7, 17), y = v(56, 68); add(main, new X.CylinderGeometry(k % 3 ? .7 : 1.3, k % 3 ? .7 : 1.3, l, 9, 1, true).rotateZ(PI / 2 + v(-.35, .1)).rotateY(-a).translate(Math.cos(a) * d, y, Math.sin(a) * d), k % 3 ? '#5b3d2c' : '#6b6a66'); }
    for (let k = 0; k < 22; k++) { const a = v(0, TAU), d = v(42, 66), l = v(10, 30), p = new X.Vector3(Math.cos(a) * d, v(48, 66), Math.sin(a) * d), c = new X.CatmullRomCurve3([p, p.clone().add(new X.Vector3(Math.cos(a) * 5, -l * .25, Math.sin(a) * 5)), p.clone().add(new X.Vector3(Math.cos(a) * 6 + v(-2, 2), -l, Math.sin(a) * 6 + v(-2, 2)))]); add(main, new X.TubeGeometry(c, 7, .16, 4), '#1f1d1c'); }
    // Smaller pieces round it: rock, road with its white line, brick and concrete wall.
    const loose = (out, d0, d1, y0, y1, n, big) => { for (let k = 0; k < n; k++) { const a = v(0, TAU), d = v(d0, d1), r = big * (.35 + Math.pow(R(), 2)), at = [Math.cos(a) * d, v(y0, y1), Math.sin(a) * d], t = [v(0, 6), v(0, 6), v(0, 6)], q = k % 4; if (q < 2) { piece(out, r, r * v(.8, 1.4), 20 + k, 14 + (fine ? 6 : 0), at, t); continue; } const w = r * 1.7, h = r * v(1, 1.6), M = new X.Matrix4().makeRotationFromEuler(new X.Euler(...t)).setPosition(...at), T = q === 2 ? .7 : .45; add(out, slab(R, w, h, T).applyMatrix4(M), q === 2 ? '#454546' : k % 8 < 4 ? '#7a4a38' : '#8b857a'); if (q === 2) { add(out, new X.BoxGeometry(.24, h * .6, .04).translate(0, 0, T / 2 + .02).applyMatrix4(M), '#c9c6ba'); add(out, slab(R, w * .9, h * .9, 1.1).translate(0, 0, -.8).applyMatrix4(M), '#5a4c39'); } else for (let j = 0; j < 5; j++) add(out, new X.CylinderGeometry(.05, .05, v(1, 2.4), 4).translate(v(-w, w) * .3, h * .5, 0).applyMatrix4(M), '#4a3226'); } };
    loose(near, 34, 88, 6, 34, 26, 5); loose(far, 92, 176, 14, 104, 34, 8);
    const tex = tile || plain, mat = hazy(new X.MeshLambertMaterial({ vertexColors: true, side: X.DoubleSide }), 'skyrock'); mat.onBeforeCompile = (sh) => {
      sh.uniforms.uT = { value: tex }; sh.uniforms.uTime = U.uTime; sh.vertexShader = 'varying vec3 vR,vM;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvR=position;vM=normal;');
      // Rock at two sizes on all three sides; shade in the broken-back beds; and the light of the rift in the cracks of the underside.
      sh.fragmentShader = 'uniform sampler2D uT;uniform float uTime;varying vec3 vR,vM;float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}\n' + sh.fragmentShader.replace('#include <map_fragment>', `{vec3 n=abs(normalize(vM));n=n*n*n;n/=n.x+n.y+n.z;float a=texture2D(uT,vR.zy*.031).b*n.x+texture2D(uT,vR.xz*.031).b*n.y+texture2D(uT,vR.xy*.031).b*n.z,b=texture2D(uT,vR.zy*.17+.3).b*n.x+texture2D(uT,vR.xz*.17+.3).b*n.y+texture2D(uT,vR.xy*.17+.3).b*n.z;diffuseColor.rgb*=(.32+1.25*a)*(.45+1.05*b);}`)
        .replace('#include <emissivemap_fragment>', `{float d=length(vR.xz),u=smoothstep(66.,14.,vR.y)*smoothstep(74.,26.,d)*step(vM.y,.35);float w=abs(ns(vR*vec3(.075,.05,.075))-.5),q=abs(ns(vR*vec3(.17,.11,.17)+9.)-.5),c=max(1.-smoothstep(.0,.035,w),.55*(1.-smoothstep(.0,.03,q)));totalEmissiveRadiance+=vec3(.5,.2,1.)*(c*c*1.9+.35*(1.-smoothstep(.0,.16,w))*c+.035)*u*(.8+.2*sin(uTime*1.3+vR.y*.12));}`).replace('#include <fog_fragment>', haze);
    };
    const mesh = (o) => { const m = new X.Mesh(geo(o), mat); m.frustumCulled = false; m.castShadow = false; tone.add(m); return m; }, A = mesh(main), B = mesh(near), C = mesh(far);
    tone.tick = (t) => { A.rotation.y = t * .004; A.position.y = Math.sin(t * .25) * 1.2; B.rotation.y = -t * .03; B.position.y = Math.sin(t * .4 + 1) * 2.2; C.rotation.y = t * .014; C.position.y = Math.sin(t * .3 + 2) * 1.6; }; tone.tick(0); return tone;
  }
  window.SKYROCK = { make };
})();
