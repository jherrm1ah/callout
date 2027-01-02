// The armour a car wears in Riftfall: a tactical vest strapped over the bonnet and one on each door, and the rest of the car left as it is.
// Three of them: a light one in olive, a thicker one in dark green-grey with belts and buckles, and a heavy black one with pouches. Each is cut to the car it
// lies on: the bodywork is measured from above and from the side, and the cloth is laid over what was found. One mesh and one material a car.
// Exposes window.CARVEST {fit(root, car, level), level(c), COLOUR}.
(() => {
  if (typeof THREE === 'undefined' || !window.CARLAB || !window.GEARKIT || !window.DRIVERS || !window.GUN) return;
  const X = THREE, V3 = X.Vector3, LAB = CARLAB, D = DRIVERS, B = GUN.build, u = D.u, v = (x, y, z) => new V3(x, y, z), clamp = (q, a, b) => Math.max(a, Math.min(b, q)), sm = (a, b, q) => { const t = clamp((q - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  const COLOUR = ['', '#cfe4ff', '#4db4ff', '#ff8a2a'];
  // cloth, webbing, thickness, metal of the buckles
  const LOOK = [null, { c: 0x625d44, s: 0x2e2e26, t: .016, m: 0x202224 }, { c: 0x434a40, s: 0x2b302a, t: .026, m: 0x5b6064 }, { c: 0x24262a, s: 0x15161a, t: .036, m: 0x8b9197 }];

  // ---- the bodywork as a map of heights: seen from above (a = x, b = z) or from the left side (a = z, b = y)
  // Cars whose headlights lie beside the bonnet: how far from the middle the front corners may reach there.
  const LAMPS = { kestrel: .54, vanta: .62, razor: .60, auron: .60, mantis: .62, veyronis: .62 };
  const STEP = .02, maps = {};
  function chart(list, pick, a0, a1, b0, b1) {
    const W = Math.round((a1 - a0) / STEP) + 1, H = Math.round((b1 - b0) / STEP) + 1; let F = new Float32Array(W * H).fill(-9); const p = v(0, 0, 0), T = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (const m of list) {
      const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) {
        for (let k = 0; k < 3; k++) { p.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(m.matrixWorld); pick(p, T[k]); T[k][0] = (T[k][0] - a0) / STEP; T[k][1] = (T[k][1] - b0) / STEP; }
        const [A, Q, C] = T, d = (Q[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (Q[1] - A[1]); if (Math.abs(d) < 1e-9) continue; const x0 = Math.max(0, Math.ceil(Math.min(A[0], Q[0], C[0]))), x1 = Math.min(W - 1, Math.floor(Math.max(A[0], Q[0], C[0]))), y0 = Math.max(0, Math.ceil(Math.min(A[1], Q[1], C[1]))), y1 = Math.min(H - 1, Math.floor(Math.max(A[1], Q[1], C[1])));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const s = ((x - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y - A[1])) / d, t = ((Q[0] - A[0]) * (y - A[1]) - (x - A[0]) * (Q[1] - A[1])) / d; if (s < -.001 || t < -.001 || s + t > 1.001) continue; const h = A[2] + (Q[2] - A[2]) * s + (C[2] - A[2]) * t; if (h > F[y * W + x]) F[y * W + x] = h; }
      }
    }
    const raw = F, at = (G, a, b) => { const x = clamp((a - a0) / STEP, 0, W - 1.001), y = clamp((b - b0) / STEP, 0, H - 1.001), i = x | 0, j = y | 0, s = x - i, t = y - j, o = j * W + i; return (G[o] * (1 - s) + G[o + 1] * s) * (1 - t) + (G[o + W] * (1 - s) + G[o + W + 1] * s) * t; };
    // The cloth: it bridges what is narrow and lies on what stands out.
    const pass = (G, r, max) => { for (const [n, m, sx, sy] of [[W, H, 1, W], [H, W, W, 1]]) { const O = new Float32Array(G.length); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { let q = max ? -9 : 0, k = 0; for (let d = -r; d <= r; d++) { const e = i + d; if (e < 0 || e >= n) continue; const h = G[j * sy + e * sx]; if (h < -5) continue; if (max) q = Math.max(q, h); else { q += h; k++; } } O[j * sy + i * sx] = max ? q : k ? q / k : -9; } G = O; } return G; };
    const soft = pass(pass(pass(raw, 2, true), 3), 2); for (let i = 0; i < soft.length; i++) if (raw[i] > -5) soft[i] = Math.max(soft[i], raw[i]); const done = pass(soft, 1);
    return { raw: (a, b) => at(raw, a, b), h: (a, b) => at(done, a, b) };
  }
  function measure(id) {
    if (maps[id]) return maps[id]; const list = GEARKIT.shell(id), q = LAB.SPEC[id] || { zF: 2.18, zR: -2.2, wf: 1.36, wr: -1.36 }, body = LAB.SPEC[id] ? [list[0]] : list, top = chart(body, (p, o) => { o[0] = p.x; o[1] = p.z; o[2] = p.y; }, -1.05, 1.05, .2, 2.7), all = chart(list, (p, o) => { o[0] = p.x; o[1] = p.z; o[2] = p.y; }, -1.05, 1.05, .2, 2.7);
    const side = chart(list, (p, o) => { o[0] = p.z; o[1] = p.y; o[2] = p.x; }, -1.6, 1.6, .1, 1.8), R = q.R || .36;
    // The bonnet runs from the foot of the windscreen to where the nose falls away, and is as wide as it is flat.
    let z1 = q.cab ? q.cab.yr[0][0] + .05 : 0; if (!z1) { z1 = 1.5; while (z1 > .6 && all.raw(0, z1 - .06) - all.raw(0, z1) < .032) z1 -= .02; } let z0 = z1 + .3; while (z0 < q.zF - .10 && top.raw(0, z0 + .04) > -5 && top.raw(0, z0) - top.raw(0, z0 + .04) < .044 && top.raw(.36, z0) - top.raw(.36, z0 + .04) < .058) z0 += .02;
    let half = .88; for (let z = z1 + .08; z < z0 - .12; z += .06) { const m = top.h(0, z); for (let x = .3; x < half; x += .02) if (Math.abs(top.h(x, z) - m) > .24 || Math.abs(top.h(x + .04, z) - top.h(x, z)) > .042) { half = Math.max(.58, x); break; } }
    // The door: between the wheel arches, from the sill to below the windows.
    const own = id === 'outrider', d1 = own ? .64 : Math.min(q.wf - R - .10, .93), d0 = own ? -.94 : Math.max(q.wr + R + .16, d1 - 1.42), zm = (d0 + d1) / 2; let out = 0, wide = .6; for (let y = .3; y < 1.2; y += .02) { const w = side.raw(zm, y); if (w > out) { out = w; wide = y; } }
    let y0 = wide, y1 = wide; while (y0 > .16 && side.raw(zm, y0 - .02) > out - .20 && side.raw(d1 - .05, y0 - .02) > out - .36 && side.raw(zm, y0 - .02) - side.raw(zm, y0 - .06) < .06) y0 -= .02; while (y1 < 1.6 && side.raw(zm, y1 + .02) > out - .17 && side.raw(zm, y1) - side.raw(zm, y1 + .04) < .05) y1 += .02;
    if (id === 'concept') { z1 = 1.54; z0 = 2.22; half = .72; y0 = .24; y1 = .78; }      // the starter car is one piece, glass and all: measured by hand
    if (id === 'outrider') { z1 = .82; z0 = 1.98; half = .40; y0 = .84; y1 = 1.26; } // its doors sit behind the arms, its nose is narrow
    return maps[id] = { proud: id === 'mastodon' ? .055 : 0, top, side, z0, z1, half, d0, d1, y0: y0 + .02, y1 };
  }

  // ---- sewing
  function sew(look) {
    const pos = [], nor = [], bp = [], mt = [], sh = [], idx = [], N0 = v(0, 0, 0);
    const put = (p, n, b, k, s) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); bp.push(b[0], b[1], b[2] || 0); mt.push(k); sh.push(s); return mt.length - 1; };
    /** Work on one face of the car. S(a, b): the point and which way is out; turned: the other way round. */
    function face(S, turned) {
      const tri = (a, b, c) => turned ? idx.push(a, c, b) : idx.push(a, b, c), up = (a, b, h) => { const q = S(a, b); return q.p.clone().addScaledVector(q.n, h); };
      /** A sheet of nu x nv squares: at(i, j) gives [a, b, height, kind, dark]. Its normals are its own. */
      function sheet(nu, nv, at, puff) {
        const P = [], K = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = at(i, j); K.push(q); P.push(up(q[0], q[1], q[2])); }
        const N = P.map(() => v(0, 0, 0)), W = nu + 1, e = v(0, 0, 0), f = v(0, 0, 0), T = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = j * W + i; for (const t of [[o, o + 1, o + W], [o + 1, o + W + 1, o + W]]) { e.subVectors(P[t[1]], P[t[0]]); f.subVectors(P[t[2]], P[t[0]]); e.cross(f); T.push(t); for (const k of t) N[k].add(e); } }
        const mid = (nv >> 1) * W + (nu >> 1), s = N[mid].dot(S(K[mid][0], K[mid][1]).n) < 0 ? -1 : 1, base = mt.length; P.forEach((p, k) => put(p, N[k].lengthSq() < 1e-14 ? S(K[k][0], K[k][1]).n : N[k].multiplyScalar(s).normalize(), [K[k][0], K[k][1], K[k][2]], K[k][3], K[k][4])); for (const t of T) idx.push(base + t[0], base + (s < 0 ? t[2] : t[1]), base + (s < 0 ? t[1] : t[2]));
      }
      /** A padded panel: place(s, t) for s in -1..1 and t in 0..1 gives [a, b]; it is t thick, bound round the edge. */
      function panel(nu, nv, place, thick, kind = 0, base = .004) {
        const U = [-1, -1, -.985, -.95], V = [0, 0, .012, .04], us = [...U, ...Array.from({ length: nu - 1 }, (_, i) => -.95 + 1.9 * (i + 1) / nu), ...U.map((q) => -q).reverse()], vs = [...V, ...Array.from({ length: nv - 1 }, (_, i) => .04 + .92 * (i + 1) / nv), ...V.map((q) => 1 - q).reverse()], n = us.length, m = vs.length, rim = (i, k) => Math.min(i, k - 1 - i);
        sheet(n - 1, m - 1, (i, j) => { const r = Math.min(rim(i, n), rim(j, m)), [a, b] = place(us[i], vs[j]); return [a, b, r === 0 ? -.03 : base + thick * (r === 1 ? .55 : r === 2 ? .92 : 1), r < 4 ? -1 : kind, r === 0 ? .3 : r === 1 ? .6 : 1]; });
      }
      /** Webbing along the points L [a, b], `w` wide, standing `h` off the car. */
      function web(L, w, h, kind = 3, th = .005) {
        const C = []; let run = 0; for (let k = 0; k + 1 < L.length; k++) { const [a, b] = L[k], [c, d] = L[k + 1], l = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(l / .045)); for (let i = k ? 1 : 0; i <= n; i++) C.push([mix(a, c, i / n), mix(b, d, i / n)]); } if (C.length < 2) return; const X5 = [[-1, -.012], [-1, 0], [-.86, 1], [.86, 1], [1, 0], [1, -.012]], n0 = mt.length;
        sheet(5, C.length - 1, (i, j) => { const a = C[Math.max(0, j - 1)], b = C[Math.min(C.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = X5[i][0] * w / 2, q = X5[i][1]; return [C[j][0] - (b[1] - a[1]) / l * x, C[j][1] + (b[0] - a[0]) / l * x, h + (q < 0 ? q : q * th), kind, q < 0 ? .45 : q ? 1 : .8]; });
        // its own pattern: across and along, so that the stitches follow it
        for (let j = 0; j < C.length; j++) { if (j) run += Math.hypot(C[j][0] - C[j - 1][0], C[j][1] - C[j - 1][1]); for (let i = 0; i < 6; i++) { const o = (n0 + j * 6 + i) * 3; bp[o] = X5[i][0] * w / 2; bp[o + 1] = run; bp[o + 2] = w; } }
      }
      /** Something hard or stuffed on the cloth at (a, b): a geometry standing on the ground plane (y out), turned by `rot`. */
      function thing(G, a, b, h, rot, kind, s = 1) {
        const q = S(a, b), e = .02, ta = S(a, b + e).p.clone().sub(S(a, b - e).p).normalize(), x = v(0, 0, 0).crossVectors(q.n, ta).normalize(), z = v(0, 0, 0).crossVectors(x, q.n), M = new X.Matrix4().makeBasis(x, q.n, z).multiply(new X.Matrix4().makeRotationY(rot)).setPosition(q.p.clone().addScaledVector(q.n, h)), P = G.attributes.position, Q = G.attributes.normal, I = G.index, base = mt.length, p = v(0, 0, 0), n = v(0, 0, 0);
        for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const b0 = [p.x, p.z, p.y]; n.fromBufferAttribute(Q, i); put(p.applyMatrix4(M), n.transformDirection(M), b0, kind, s * mix(.6, 1, sm(0, .02, b0[2]))); } if (I) for (let i = 0; i < I.count; i++) idx.push(base + I.getX(i)); else for (let i = 0; i < P.count; i++) idx.push(base + i);
      }
      return { panel, web, thing, S };
    }
    function done() { const G = new X.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['bp', bp, 3], ['mt', mt, 1], ['sh', sh, 1]]) G.setAttribute(k, new X.Float32BufferAttribute(a, n)); G.setIndex(idx); G.computeBoundingSphere(); return G; }
    return { face, done };
  }

  // ---- hard parts, made once
  let HARD = null;
  const hard = () => HARD || (HARD = {
    // a side-release buckle: the body, the tongue and the two arms that are pressed
    clip: [[B.box(.052, .014, .040, 0, .007, .014, 0, .004), 2], [B.box(.044, .011, .030, 0, .006, -.022, 0, .003), 2], [B.box(.007, .012, .026, .0285, .006, .004, 0, .003), 2], [B.box(.007, .012, .026, -.0285, .006, .004, 0, .003), 2], [B.box(.020, .003, .012, 0, .0145, .016, 0, .001), 4]],
    // a ladder lock: a frame with two bars, the webbing goes through
    lock: [[B.box(.056, .009, .008, 0, .008, -.018, 0, .003), 4], [B.box(.056, .009, .008, 0, .008, .018, 0, .003), 4], [B.box(.056, .008, .006, 0, .009, 0, 0, .002), 4], [B.box(.008, .009, .044, .026, .008, 0, 0, .003), 4], [B.box(.008, .009, .044, -.026, .008, 0, 0, .003), 4]],
    eye: [[new X.TorusGeometry(.010, .0032, 6, 14).rotateX(Math.PI / 2).translate(0, .002, 0), 4], [new X.CylinderGeometry(.008, .008, .003, 12), 2]],
    pouch: [[B.box(.120, .044, .150, 0, .022, 0, 0, .014), 0], [B.box(.126, .012, .066, 0, .046, .044, 0, .005), 0], [B.box(.022, .006, .082, 0, .053, .030, 0, .002), 3], [B.box(.030, .008, .020, 0, .055, -.004, 0, .003), 2]],
    slim: [[B.box(.070, .040, .150, 0, .020, 0, 0, .013), 0], [B.box(.075, .011, .056, 0, .041, .048, 0, .005), 0], [B.box(.018, .005, .072, 0, .047, .036, 0, .002), 3]],
  });

  // ---- the three vests on one car
  function cut(id, l) {
    const M = measure(id), K = LOOK[l], Z = sew(K), H = hard(), T = K.t;
    const lay = (C, make) => { const e = .03, memo = new Map(); return (a, b) => { const k = Math.round(a * 4000) * 40000 + Math.round(b * 4000); let q = memo.get(k); if (!q) { const h = C.h(a, b), da = (C.h(a + e, b) - C.h(a - e, b)) / (2 * e), db = (C.h(a, b + e) - C.h(a, b - e)) / (2 * e); memo.set(k, q = make(a, b, h, da, db)); } return q; }; };

    // On the bonnet: the waist to the front, the shoulder straps up to the windscreen. s: across, -1..1; t: 0 the waist, 1 the windscreen.
    {
      const F = Z.face(lay(M.top, (x, z, y, dx, dz) => ({ p: v(x, y, z), n: v(-dx, 1, -dz).normalize() }))), len = M.z0 - M.z1, z = (t) => mix(M.z0 - [0, .02, .01, 0][l], M.z1 + [0, .025, .015, .01][l], t), A = Math.min(M.half, [0, .67, .73, .82][l]) - .01, nip = Math.min(1, (LAMPS[id] || 9) / A), hw = (t) => A * mix(nip, 1, sm(.10, .46, t)) * (1 - .10 * sm(0, .36, t) - .30 * sm(.34, .60, t)) * (1 - .10 * Math.pow(1 - clamp(t / .09, 0, 1), 2)), neck = (s) => mix(.60, .50, 1 - sm(.12, .52, Math.abs(s))), put = (s, t) => { const q = t * neck(s); return [s * hw(q), z(q)]; };
      F.panel(26, 18, put, T); const sx = [mix(.44, .44, 0) * A, .52 * A], sw = [0, .115, .125, .145][l] * A;
      for (const s of [-1, 1]) {
        F.panel(4, 12, (a, t) => { const q = mix(.52, 1, t), x = s * mix(sx[0], sx[1], sm(.2, 1, t)); return [x + a * sw * (1 - .12 * t), z(q)]; }, T * .85, 0, .006);
        const line = (t) => [s * mix(sx[0], sx[1], sm(.2, 1, (t - .52) / .48)), z(t)], from = l === 1 ? .34 : .015, L = []; for (let t = from; t <= .985; t += .04) L.push(line(t)); L.push(line(.99)); if (l > 1) L.unshift([s * sx[0], z(-.03)]); F.web(L, [0, .030, .036, .042][l], .004 + T + .001);
        for (const [t, k] of l === 1 ? [[.44, 'lock'], [.80, 'clip']] : l === 2 ? [[.30, 'clip'], [.62, 'lock'], [.86, 'lock']] : [[.30, 'clip'], [.60, 'clip'], [.74, 'lock'], [.88, 'lock']]) for (const [G, m] of H[k]) F.thing(G, ...line(t), .004 + T + .003, 0, m);
        if (l === 1) { for (const t of [.05, .30]) for (const [G, m] of H.eye) F.thing(G, s * hw(t) * .90, z(t), .004 + T, 0, m); F.web([[s * hw(.12) * .97, z(.14)], [s * hw(.12) * .52, z(.14)]], .026, .004 + T); for (const [G, m] of H.lock) F.thing(G, s * hw(.12) * .74, z(.14), .006 + T, Math.PI / 2, m); }
      }
      // rows of webbing across, and the belts
      const row = (t, w, k = 3, r = .93, th) => { const L = [], e = hw(t) * r; for (let i = 0; i <= 16; i++) L.push([mix(-e, e, i / 16), z(t)]); F.web(L, w, .004 + T, k, th); }, n = Math.max(2, Math.floor(len * .44 / .052));
      if (l === 1) for (let i = 0; i < Math.min(4, n); i++) row(.20 + i * .052 / len * 1.05, .024, 1, .62, .003);
      else { for (let i = 0; i < n; i++) row(.045 + (i + .5) * .43 / n, .028, 1, .92, .0045); for (const t of l === 2 ? [.16] : [.12, .33]) { row(t, .044, 3, .97, .009); for (const s of l === 2 ? [0] : [-.62, 0, .62]) for (const [G, m] of H.clip) F.thing(G, s * hw(t), z(t), .012 + T, Math.PI / 2, m); } }
      if (l === 3) { const y = mix(.12, .33, .5), room = (.21 * len) - .05; if (room > .07) for (const s of [-.80, -.27, .27, .80]) for (const [G, m] of H.slim) F.thing(room < .15 ? G.clone().scale(1, 1, Math.max(.5, room / .15)) : G, s * hw(y) * .92, z(y), .004 + T, Math.PI, m); }
      // the driver's tab, in the colour of the level
      for (const [G, m] of [[B.box(.13, .007, .040, 0, .004, 0, 0, .002), 5]]) F.thing(G, 0, z(.45), .006 + T, 0, m);
    }

    // On the doors. a: along the car, forwards; b: up. t: 0 the sill, 1 below the window; s: 1 to the front.
    for (const side of [1, -1]) {
      const F = Z.face(lay(M.side, (a, b, h, da, db) => ({ p: v(side * (h + M.proud), b, a), n: v(side, -db, -da).normalize() })), side < 0), g = [0, .03, 0, -.02][l], a0 = M.d0 + g + .02, a1 = M.d1 - g, len = a1 - a0, y0 = M.y0 + [0, .025, .015, .005][l], y1 = M.y1 + [0, .01, .02, .025][l], hgt = y1 - y0, mid = (a0 + a1) / 2;
      const rise = l > 1 ? .15 : 0, top = (s) => 1 + (l === 1 ? 0 : rise / hgt * sm(-.36, -.52, s) * (1 - .55 * sm(-.80, -1, s)) - .05 * sm(.45, 1, s)), hl = (t) => len / 2 * (1 - .10 * Math.pow(1 - clamp(t / .10, 0, 1), 2) - (l === 1 ? .10 * Math.pow(clamp((t - .90) / .10, 0, 1), 2) : .07 * sm(.55, 1, t))), put = (s, t) => [mid + s * hl(t), y0 + hgt * t * top(s)];
      F.panel(26, 16, put, T); const row = (t, w, k, r, th) => { const L = []; for (let i = 0; i <= 16; i++) L.push(put(mix(-r, r, i / 16), t)); F.web(L, w, .004 + T, k, th); }, n = Math.max(3, Math.floor(hgt * .80 / .056));
      if (l === 1) for (let i = 0; i < n; i++) row(.16 + (i + .5) * .70 / n, .026, 1, .90, .003); else for (let i = 0; i < n; i++) row(.07 + (i + .5) * .88 / n, .030, 1, .95, .0045);
      const posts = l === 1 ? [-.52, .52] : [-.66, .48]; for (const s of posts) { const L = [], hi = l > 1 ? .97 : 1.02; for (let i = 0; i <= 10; i++) L.push(put(s, mix(-.05, hi, i / 10))); F.web(L, [0, .040, .042, .046][l], .009 + T, 3, .006); for (const [t, k] of l === 1 ? [[.24, 'clip'], [.74, 'lock']] : l === 2 ? [[.34, 'clip'], [.80, 'lock']] : [[.42, 'clip'], [.86, 'lock']]) for (const [G, m] of H[k]) F.thing(G, ...put(s, t), .015 + T, 0, m); }
      if (l === 1) for (const s of [-.90, .90]) for (const t of [.10, .90]) for (const [G, m] of H.eye) F.thing(G, ...put(s, t), .004 + T, 0, m);
      if (l > 1) for (const t of l === 2 ? [.20] : [.16, .60]) { row(t, .048, 3, .985, .010); for (const s of l === 2 ? [-.10] : [-.92, .84]) for (const [G, m] of H.clip) F.thing(G, ...put(s, t), .015 + T, Math.PI / 2, m); }
      if (l === 3 && hgt > .30) for (const s of [-.38, -.10, .18]) for (const [G, m] of H.pouch) F.thing(G, ...put(s, .37), .004 + T, 0, m);
      F.thing(B.box(.15, .007, .042, 0, .004, 0, 0, .002), ...put(l === 1 ? 0 : -.10, l === 1 ? .55 : .82), .010 + T, 0, 5);
    }
    return Z.done();
  }

  const CLOTH = `
float k=v_mt;vec3 b=v_bp;vec3 c=uK;float wv=sin(b.x*2600.)*sin(b.y*2600.),n=fbm(b*9.+3.),gr=fbm(b*2.3+7.);rg=.90;float hardy=0.;
if(k<-.5){bh=wv*.00012;c=uS*(.85+.45*n);}
else if(k<.5){bh=wv*.00010+fbm(b*26.)*.0030;c*=.72+.56*n;}
else if(k<1.5){float e=smoothstep(b.z*.5,b.z*.5-.003,abs(b.x)),st=smoothstep(.0030,.0012,abs(fract(b.y/.038)-.5)*.038);bh=sin(b.x*3600.)*.00008-st*.0016;c=mix(uS,uK,uMix)*(.80+.40*n);c*=mix(.62,1.,e)*(1.-.42*st);}
else if(k<2.5){c=vec3(.020,.021,.023)*(.8+.5*n);rg=.48+.2*n;bh=vn(b*700.)*.00006;}
else if(k<3.5){float e=abs(b.x)/max(.001,b.z*.5),l=smoothstep(.10,.0,abs(e-.74))*step(.35,fract(b.y*110.));bh=sin(b.y*2400.)*.00010+sin(b.x*2600.)*.00006;c=uS*(.80+.45*n);c=mix(c,c*2.1+.012,l*.55);}
else if(k<4.5){c=uM*(.75+.5*n);rg=.36+.25*n;hardy=1.;}
else{float e=smoothstep(.061,.058,abs(b.x))*smoothstep(.017,.014,abs(b.y));c=mix(uS,uL,e*.85);bh=wv*.0001;}
float dust=smoothstep(.46,.74,gr)*(1.-hardy);c=mix(c,vec3(.135,.115,.088),dust*.22);c*=v_sh;diffuseColor.rgb=c;`;
  const mats = [], cuts = {};
  const mat = (l) => mats[l] || (mats[l] = D.shade({ key: 'carvest', m: { envMapIntensity: .45, side: X.DoubleSide } }, { bp: 'vec3', mt: 'float', sh: 'float' }, { uK: u('vec3', D.lin(LOOK[l].c)), uS: u('vec3', D.lin(LOOK[l].s)), uM: u('vec3', D.lin(LOOK[l].m)), uL: u('vec3', D.lin(parseInt(COLOUR[l].slice(1), 16))), uMix: u('float', l === 1 ? .82 : .62) }, CLOTH));

  /** Puts the vest of this level on a car, or takes it off (level 0). The same again costs nothing. */
  function fit(root, id, l) {
    l = clamp(l | 0, 0, 3); let m = root.children.find((c) => c.name === 'carvest'), key = l ? id + l : ''; if (m && m.userData.key === key) return m; if (m) root.remove(m); if (!l) return null;
    m = new X.Mesh(cuts[key] || (cuts[key] = cut(id, l)), mat(l)); m.name = 'carvest'; m.userData.keep = true; m.userData.key = key; m.castShadow = m.receiveShadow = true; root.add(m); return m;
  }
  /** What a car in the match wears: nothing without armour, otherwise as heavy as its plating. */
  const level = (c) => c.armour > 0 && c.state !== 'out' ? Math.max(1, Math.min(3, c.up ? c.up.armour | 0 : 0)) : 0;
  window.CARVEST = { fit, level, COLOUR, measure };
})();
