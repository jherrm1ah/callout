// Railyard: a dusk circuit through a freight yard, with a shortcut.
// The main loop runs out along a long arm to a hairpin and back. A service
// road cuts across between the arms and passes under the railway viaduct
// through two arches with a solid pier between them: pick the left or the
// right arch, or hit the pier. It saves road but has two tight corners, so it
// pays only if you thread it cleanly. A freight train crosses the viaduct on
// a timetable set by the race clock, so every driver in a private match sees
// the same train.
//
// How the shortcut drives: the game follows one centre line, P and D. While
// you are on the shortcut, the stretch of P and D it bypasses is swapped for
// the shortcut's own path for your car (walls, steering assist, height and
// lap progress all follow it), and swapped back while the rivals move. The
// rivals always take the main road.
(() => {
  if (typeof MAPS === 'undefined' || typeof strip !== 'function') return;
  const X = THREE;
  const g = (k, d) => { try { const r = eval(k); return r === undefined ? d : r; } catch (e) { return d; } };

  const PTS = [[0, 0, -200], [0, 0, 0], [0, 0, 180], [20, 0, 280], [90, 0, 335], [220, 0, 345], [380, 0, 340], [520, 0, 345], [620, 0, 365],
    [665, 0, 410], [640, 0, 455], [560, 0, 470], [420, 0, 465], [280, 0, 470], [150, 0, 480], [40, 0, 500], [-80, 0, 470], [-160, 0, 390],
    [-190, 0, 250], [-180, 0, 80], [-170, 0, -80], [-150, 0, -220], [-90, 0, -290], [-20, 0, -280]];
  const RAIL_Z = 405, RAIL_X0 = -400, RAIL_X1 = 850, DECK_Y = 8.6;
  const SE = 1.5;   // the shortcut is narrower than the circuit: 8.5 m either side

  const SC = { built: false, curve: null, a: 0, b: 0, P2: [], D2: [], samples: [], piers: [], onShort: false, swapped: false, keepP: [], keepD: [], train: null, def: null, cap: 31 };

  // ------------------------------------------------------------------ helpers
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tex = (w, h, f, rx, ry) => { const t = paint(w, h, f); t.wrapS = t.wrapT = X.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
  const nearestIdx = (arr, i0, i1, x, z) => { let bd = 1e18, bi = i0; for (let k = Math.max(0, i0); k <= Math.min(arr.length - 1, i1); k++) { const d = (arr[k].x - x) ** 2 + (arr[k].z - z) ** 2; if (d < bd) { bd = d; bi = k; } } return bi; };
  const perp = (p, d, x, z) => Math.abs((x - p.x) * d.z - (z - p.z) * d.x);
  function nearRoad(x, z, r, skipMain, skipShort) {
    const r2 = r * r;
    if (!skipMain) for (let k = 0; k < P.length; k += 2) if ((P[k].x - x) ** 2 + (P[k].z - z) ** 2 < r2) return true;
    if (!skipShort) for (const s of SC.samples) if ((s.x - x) ** 2 + (s.z - z) ** 2 < r2) return true;
    return false;
  }
  // Run fn with the global centre line replaced by another path (for strip()).
  function withPath(pts, tans, L, fn) {
    const keepP = P.slice(), keepD = D.slice(), keepL = len;
    const keepE = EDGE; EDGE = SE;
    P.length = 0; D.length = 0; P.push(...pts); D.push(...tans); len = L;
    try { fn(); } finally { EDGE = keepE; P.length = 0; D.length = 0; P.push(...keepP); D.push(...keepD); len = keepL; }
  }

  // ------------------------------------------------------------------ build
  function build() {
    seed = 11;
    SC.def = DEF; SC.cap = 31; SC.curve = g('curve'); SC.built = true; SC.onShort = false; SC.swapped = false;
    // Where the shortcut leaves and rejoins the main road.
    const a = nearestIdx(P, 0, N - 1, 470, 343), b = nearestIdx(P, 0, N - 1, 470, 467);
    SC.a = a; SC.b = b;
    const ctrl = [P[a].clone(), new X.Vector3(488, 0, 346), new X.Vector3(512, 0, 364), new X.Vector3(524, 0, 392), new X.Vector3(524, 0, 420),
      new X.Vector3(512, 0, 448), new X.Vector3(488, 0, 463), P[b].clone()];
    const sc = new X.CatmullRomCurve3(ctrl, false, 'centripetal'), scLen = sc.getLength();
    SC.P2 = []; SC.D2 = [];
    for (let k = 0; k <= b - a; k++) { const t = k / (b - a); SC.P2.push(sc.getPointAt(t)); SC.D2.push(sc.getTangentAt(t).setY(0).normalize()); }
    SC.samples = SC.P2.filter((_, k) => k % 2 === 0);
    SC.len = scLen;

    // Ground: yard gravel, verges, roads.
    const yard = tex(256, 256, (c) => { c.fillStyle = '#5d5b55'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { const v = 60 + rnd() * 70 | 0; c.fillStyle = `rgba(${v},${v - 3},${v - 8},.55)`; c.fillRect(rnd() * 256, rnd() * 256, 2, 2); } for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(30,26,20,.18)'; c.beginPath(); c.ellipse(rnd() * 256, rnd() * 256, 10 + rnd() * 30, 6 + rnd() * 16, rnd() * 3, 0, 7); c.fill(); } }, 160, 160);
    const ground = new X.Mesh(new X.PlaneGeometry(4000, 4000), M({ map: yard, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.3; ground.receiveShadow = true; S.add(ground);
    const verge = tex(128, 128, (c) => { c.fillStyle = '#4d5a3a'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 3000; i++) { const v = 50 + rnd() * 50 | 0; c.fillStyle = `rgba(${v},${v + 18},${v - 12},.6)`; c.fillRect(rnd() * 128, rnd() * 128, 1, 2); } }, 3, 1);
    const asp = M({ map: asphalt(), roughness: .7 });
    strip([-7, 7], (i) => P[i].y, asp, 14);
    for (const o of [-7.9, 7]) strip([o, o + .9], (i) => P[i].y + .03, M({ map: kt }), 5);
    strip([7.9, 13], (i) => P[i].y - .05, M({ map: verge }), 6); strip([-13, -7.9], (i) => P[i].y - .05, M({ map: verge }), 6);

    // The shortcut: a worn service road.
    const fullP = [], fullD = [];
    for (let i = 0; i <= N; i++) { const t = i / N; fullP.push(sc.getPointAt(t)); fullD.push(sc.getTangentAt(t).setY(0).normalize()); }
    withPath(fullP, fullD, scLen, () => {
      strip([-7, 7], (i) => P[i].y + .015, M({ map: asphalt(7 + SE), roughness: .8, color: 0xb9b2a6 }), 14);
      for (const o of [-7.9, 7]) strip([o, o + .9], (i) => P[i].y + .04, M({ map: kt }), 5);
    });

    // Concrete barriers along both roads, open where the roads meet.
    const bar = []; const put = (p, d, side, next, w) => { const ox = d.z * side * w, oz = -d.x * side * w, x = p.x + ox, z = p.z + oz; bar.push({ x, z, y: p.y, r: Math.atan2(d.x, d.z), l: Math.hypot(next.x - p.x, next.z - p.z) + .3 }); };
    for (let i = 0; i < N; i += 3) for (const s of [-1, 1]) { const w = 8.7 + EDGE, x = P[i].x + D[i].z * s * w, z = P[i].z - D[i].x * s * w; if (nearRoad(x, z, 8.2 + SE, true, false)) continue; put(P[i], D[i], s, P[(i + 3) % N], w); }
    for (let k = 0; k < SC.P2.length - 2; k += 2) for (const s of [-1, 1]) { const p = SC.P2[k], d = SC.D2[k], w = 8.7 + SE, x = p.x + d.z * s * w, z = p.z - d.x * s * w; if (nearRoad(x, z, 8.2 + EDGE, false, true)) continue; put(p, d, s, SC.P2[k + 2], w); }
    const bt = paint(64, 32, (c) => { c.fillStyle = '#cfccc4'; c.fillRect(0, 0, 64, 32); c.fillStyle = '#b8231c'; for (let x = 0; x < 64; x += 16) c.fillRect(x, 0, 8, 8); for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(rnd() * 64, rnd() * 32, 2, 2); } });
    const bm = new X.InstancedMesh(new X.BoxGeometry(.6, 1, 1), M({ map: bt, roughness: .85 }), bar.length), q = new X.Object3D();
    bar.forEach((o, k) => { q.position.set(o.x, o.y + .5, o.z); q.rotation.set(0, o.r, 0); q.scale.set(1, 1, o.l); q.updateMatrix(); bm.setMatrixAt(k, q.matrix); });
    bm.castShadow = bm.receiveShadow = true; S.add(bm);

    // Start: grandstands and the gantry, like the other circuits.
    for (const xx of [-9.5, 9.5]) box(.6, 9, .6, steel, ow(xx), 4.5, 0); box(20 + 2 * EDGE, .5, .8, steel, 0, 9.2, 0);
    stand(1, 6, 10, 100); stand(-1, 4, 30, 70);

    // The railway viaduct: brick piers, deck, rails.
    const brick = tex(128, 128, (c) => { c.fillStyle = '#7a4434'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#5c3127'; for (let y = 0; y < 128; y += 8) { c.fillRect(0, y, 128, 1); for (let x = (y / 8) % 2 ? 0 : 8; x < 128; x += 16) c.fillRect(x, y, 1, 8); } for (let i = 0; i < 600; i++) { c.fillStyle = `rgba(${rnd() < .5 ? 0 : 255},0,0,.06)`; c.fillRect(rnd() * 128, rnd() * 128, 3, 2); } }, 1, 2);
    const bmat = M({ map: brick, roughness: .9 });
    const deck = new X.Mesh(new X.BoxGeometry(RAIL_X1 - RAIL_X0, 1.2, 7.4), bmat); deck.position.set((RAIL_X0 + RAIL_X1) / 2, DECK_Y, RAIL_Z); deck.castShadow = deck.receiveShadow = true; S.add(deck);
    for (const dz of [-3.6, 3.6]) { const p = new X.Mesh(new X.BoxGeometry(RAIL_X1 - RAIL_X0, .9, .3), bmat); p.position.set(deck.position.x, DECK_Y + 1, RAIL_Z + dz); S.add(p); }
    for (const dz of [-.75, .75]) { const r = new X.Mesh(new X.BoxGeometry(RAIL_X1 - RAIL_X0, .15, .12), steel); r.position.set(deck.position.x, DECK_Y + .68, RAIL_Z + dz); S.add(r); }
    const piers = [];
    for (let x = RAIL_X0 + 10; x < RAIL_X1; x += 26) if (!nearRoad(x, RAIL_Z, 13 + EDGE)) piers.push(x);
    // Portals where roads pass under: piers either side of each road.
    const crossings = [];
    for (let i = 0; i < N; i++) { const z0 = P[i].z - RAIL_Z, z1 = P[(i + 1) % N].z - RAIL_Z; if (z0 * z1 <= 0 && P[i].x > RAIL_X0 && P[i].x < RAIL_X1) crossings.push({ p: P[i], d: D[i], main: true }); }
    let mid = null;
    for (let k = 0; k < SC.P2.length - 1; k++) { const z0 = SC.P2[k].z - RAIL_Z, z1 = SC.P2[k + 1].z - RAIL_Z; if (z0 * z1 <= 0) { mid = { p: SC.P2[k], d: SC.D2[k], main: false }; crossings.push(mid); break; } }
    for (const c of crossings) for (const s of [-1, 1]) { const ex = c.p.x + c.d.z * s * (10.5 + (c.main ? EDGE : SE)) * Math.sign(c.d.z || 1); piers.push(ex); }
    SC.piers = [];
    if (mid) { SC.piers.push({ x: mid.p.x, z: RAIL_Z, hx: 1.3, hz: 3.7 }); piers.push(mid.p.x); }
    const pg = new X.BoxGeometry(2.6, DECK_Y, 7.4), pm = new X.InstancedMesh(pg, bmat, piers.length);
    piers.forEach((x, k) => { q.position.set(x, DECK_Y / 2 - .3, RAIL_Z); q.rotation.set(0, 0, 0); q.scale.set(1, 1, 1); q.updateMatrix(); pm.setMatrixAt(k, q.matrix); });
    pm.castShadow = pm.receiveShadow = true; S.add(pm);

    // Shortcut signs: board at the turn-in and chevrons through the arches.
    if (mid) {
      const sign = paint(512, 128, (c) => { c.fillStyle = '#191a1b'; c.fillRect(0, 0, 512, 128); c.strokeStyle = '#fff'; c.lineWidth = 6; c.strokeRect(6, 6, 500, 116); c.fillStyle = '#fff'; c.font = '800 46px Inter,system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('RAILWAY SHORTCUT', 256, 62); c.font = '600 28px Inter,system-ui,sans-serif'; c.fillStyle = '#ffd23a'; c.fillText('CHOOSE AN ARCH  ◀ ▶', 256, 102); });
      const k = 10, p = SC.P2[k], d = SC.D2[k], side = -1, sx = p.x + d.z * side * (11 + SE), sz = p.z - d.x * side * (11 + SE);
      const s = new X.Mesh(new X.PlaneGeometry(8, 2), new X.MeshBasicMaterial({ map: sign, toneMapped: false, side: X.DoubleSide }));
      s.position.set(sx, 4.4, sz); s.rotation.y = Math.atan2(d.x, d.z) + Math.PI; S.add(s);
      for (const o of [-3.5, 3.5]) box(.25, 3.4, .25, steel, sx + d.z * o * .0 + Math.cos(s.rotation.y) * o, 1.7, sz - Math.sin(s.rotation.y) * o);
      const chev = paint(128, 128, (c) => { c.fillStyle = '#ffd23a'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#111'; c.beginPath(); c.moveTo(30, 20); c.lineTo(70, 64); c.lineTo(30, 108); c.lineTo(52, 108); c.lineTo(92, 64); c.lineTo(52, 20); c.fill(); });
      const cm = new X.MeshBasicMaterial({ map: chev, toneMapped: false });
      for (const s2 of [-1, 1]) { const c = new X.Mesh(new X.PlaneGeometry(1.25, 1.25), cm); c.position.set(mid.p.x + s2 * .64, 2.4, RAIL_Z - 3.75); c.rotation.y = Math.PI; c.scale.x = -s2; S.add(c); }
    }

    // Freight yard: container stacks and sheds.
    const ccol = [0xa33b2c, 0x2b5b8c, 0x3d6b3a, 0xc4862a, 0x6f747b, 0x7a3a2c, 0x1f3f5e, 0xb5b0a4];
    const ctex = tex(128, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 64); for (let x = 0; x < 128; x += 6) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x, 0, 2, 64); } c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 0, 128, 3); c.fillRect(0, 61, 128, 3); for (let i = 0; i < 200; i++) { c.fillStyle = 'rgba(90,50,20,.12)'; c.fillRect(rnd() * 128, rnd() * 64, 3, 2); } }, 1, 1);
    const spots = [];
    // Stacks hug the circuit: pick a road sample, step out 22-90 m to one side.
    for (let t = 0; t < 6000 && spots.length < 520; t++) {
      const i = (rnd() * N) | 0, side = rnd() < .5 ? -1 : 1, o = side * (22 + EDGE + rnd() * 70);
      const x = P[i].x + D[i].z * o + (rnd() - .5) * 10, z = P[i].z - D[i].x * o + (rnd() - .5) * 10;
      if (Math.abs(z - RAIL_Z) < 12 || (Math.abs(x) < 60 && z > -120 && z < 140) || nearRoad(x, z, 20 + EDGE)) continue;
      if (spots.some((s) => Math.abs(s.x - x) < 13 && Math.abs(s.z - z) < 13)) continue;
      const rot = rnd() < .5 ? 0 : Math.PI / 2, hgt = 1 + (rnd() * 3 | 0);
      for (let l = 0; l < hgt; l++) spots.push({ x, z, y: l * 2.6 + 1.3, rot, c: ccol[(rnd() * ccol.length) | 0] });
    }
    const cmesh = new X.InstancedMesh(new X.BoxGeometry(12.2, 2.6, 2.44), M({ map: ctex, roughness: .55, metalness: .35 }), spots.length);
    spots.forEach((s, k) => { q.position.set(s.x, s.y - .3, s.z); q.rotation.set(0, s.rot, 0); q.scale.set(1, 1, 1); q.updateMatrix(); cmesh.setMatrixAt(k, q.matrix); cmesh.setColorAt(k, new X.Color(s.c)); });
    cmesh.castShadow = cmesh.receiveShadow = true; S.add(cmesh);
    const shed = M({ color: 0x8b8f93, roughness: .7, metalness: .4 }), roof = M({ color: 0x3b4048, roughness: .6, metalness: .5 });
    for (let t = 0, n = 0; t < 900 && n < 16; t++) {
      const i = (rnd() * N) | 0, o = (rnd() < .5 ? -1 : 1) * (70 + rnd() * 90);
      const x = P[i].x + D[i].z * o, z = P[i].z - D[i].x * o;
      if (Math.abs(z - RAIL_Z) < 40 || (Math.abs(x) < 80 && Math.abs(z) < 140) || nearRoad(x, z, 45)) continue;
      const w = 40 + rnd() * 40, d = 24 + rnd() * 20, h = 10 + rnd() * 8;
      box(w, h, d, shed, x, h / 2 - .3, z); const r = box(w + 1, 1, d + 1, roof, x, h + .2, z); r.castShadow = true; n++;
    }

    // Yard light towers.
    const lt = M({ color: 0x9aa0a6, metalness: .7, roughness: .4 }), lampM = new X.MeshBasicMaterial({ color: 0xfff2cf, toneMapped: false });
    for (let i = 8; i < N; i += 55) for (const sd of [-1, 1]) {
      const o = sd * (16 + EDGE), x = P[i].x + D[i].z * o, z = P[i].z - D[i].x * o; if (nearRoad(x, z, 12 + EDGE) || Math.abs(z - RAIL_Z) < 8) continue;
      box(.5, 22, .5, lt, x, 10.7, z); const hd = box(3.2, 1.1, .5, lampM, x, 22, z); hd.rotation.y = Math.atan2(D[i].x, D[i].z) + Math.PI / 2;
    }
    // The train.
    const tr = new X.Group(), cars = [];
    const loco = new X.Mesh(new X.BoxGeometry(18, 4, 3.1), M({ color: 0xd8a326, roughness: .5, metalness: .3 }));
    const cab = new X.Mesh(new X.BoxGeometry(4, 1.2, 3.12), M({ color: 0x9e2a22, roughness: .5 })); cab.position.set(6, 1.1, 0); loco.add(cab);
    const lamp = new X.Mesh(new X.BoxGeometry(.2, .6, 1.8), new X.MeshBasicMaterial({ color: 0xfff1c8, toneMapped: false })); lamp.position.set(9.05, .6, 0); loco.add(lamp);
    loco.userData.off = 0; cars.push(loco);
    for (let k = 0; k < 7; k++) { const c = new X.Mesh(new X.BoxGeometry(19, 3.6, 3), M({ map: ctex, color: ccol[k % ccol.length], roughness: .6, metalness: .3 })); c.userData.off = 19.5 + k * 20; cars.push(c); }
    for (const c of cars) { c.castShadow = true; c.position.set(0, DECK_Y + .6 + 2, RAIL_Z); tr.add(c); }
    S.add(tr); SC.train = { group: tr, cars, pass: -1 };
  }

  const DEF = { n: 'Railyard', tm: 1, fog: [0xc9c2b4, 0xc08a6a, 0x121624], pts: PTS, build };
  MAPS.push(DEF);

  // Tokyo's back alley: off the side street, between the towers and out on the avenue. Short, narrow and not for the timid.
  const TOKYO = MAPS[3], tokyo0 = TOKYO.build;
  TOKYO.build = function () {
    const a = nearestIdx(P, 0, N - 1, 192.4, 262), b = nearestIdx(P, 0, N - 1, 460, 262), A = P[a], B = P[b], V = (x, z) => new X.Vector3(x, A.y + (B.y - A.y) * Math.max(0, Math.min(1, (x - A.x) / (B.x - A.x))), z);
    const sc = new X.CatmullRomCurve3([A.clone(), V(A.x + 3, 280), V(A.x + 20, 303), V(A.x + 50, 316), V(A.x + 90, 317), V((A.x + B.x) / 2, 309), V(B.x - 90, 317), V(B.x - 50, 316), V(B.x - 20, 303), V(B.x - 3, 280), B.clone()], false, 'centripetal');
    Object.assign(SC, { def: TOKYO, cap: 42, curve: g('curve'), built: true, onShort: false, swapped: false, a, b, P2: [], D2: [], piers: [], train: null, len: sc.getLength() });
    for (let k = 0; k <= b - a; k++) { const t = k / (b - a); SC.P2.push(sc.getPointAt(t)); SC.D2.push(sc.getTangentAt(t).setY(0).normalize()); } SC.samples = SC.P2.filter((_, k) => k % 2 === 0);
    tokyo0.apply(this, arguments);
    const fp = [], fd = []; for (let i = 0; i <= N; i++) { fp.push(sc.getPointAt(i / N)); fd.push(sc.getTangentAt(i / N).setY(0).normalize()); }
    const bar = [[], []], arch = []; for (let k = 0; k < SC.P2.length - 2; k += 2) { const p = SC.P2[k], d = SC.D2[k], n = SC.P2[k + 2]; for (const s of [-1, 1]) { const w = 8.7 + SE, x = p.x + d.z * s * w, z = p.z - d.x * s * w; if (!nearRoad(x, z, 8.2 + EDGE, false, true)) bar[s < 0 ? 0 : 1].push({ x, y: p.y, z, r: Math.atan2(d.x, d.z), l: Math.hypot(n.x - p.x, n.z - p.z) + .4 }); } if (k > 34 && k < SC.P2.length - 34 && k % 12 === 0) arch.push({ p, r: Math.atan2(d.x, d.z) }); }
    const q = new X.Object3D(), many = (geo, mat, L, f) => { const m = new X.InstancedMesh(geo, mat, L.length); L.forEach((o, k) => { q.rotation.set(0, 0, 0); q.scale.set(1, 1, 1); f(o); q.updateMatrix(); m.setMatrixAt(k, q.matrix); }); S.add(m); };
    const main = P.slice(), onMain = (x, z, r) => main.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < r * r), W2 = 8.7 + SE, R2 = 8.2 + EDGE;
    withPath(fp, fd, SC.len, () => { const n = SC.P2.length, lit = []; for (let k = 36; k < n - 34; k += 12) lit.push(k / (b - a)); NIGHTCITY.alley(W2, lit, (i, s) => onMain(P[i].x + D[i].z * s * W2, P[i].z - D[i].x * s * W2, R2), (i, o) => onMain(P[i].x + D[i].z * o, P[i].z - D[i].x * o, HW + 1.2)); });
    const con = M({ color: 0x3a3d49, roughness: .9 }), neon = [0xff3a2a, 0xfff1d6];
    bar.forEach((L, k) => { many(new X.BoxGeometry(.56, .16, 1), new X.MeshBasicMaterial({ color: neon[k], toneMapped: false }), L, (o) => { q.position.set(o.x, o.y + 2.2, o.z); q.rotation.y = o.r; q.scale.z = o.l; }); });
    many(new X.BoxGeometry(2 * (8.7 + SE), .3, .3), new X.MeshBasicMaterial({ color: 0xffc82f, toneMapped: false }), arch, (o) => { q.position.set(o.p.x, o.p.y + 6.4, o.p.z); q.rotation.y = o.r; });
    for (const s of [-1, 1]) many(new X.BoxGeometry(.35, 6.4, .35), con, arch, (o) => { q.position.set(o.p.x + Math.cos(o.r) * s * (8.7 + SE), o.p.y + 3.2, o.p.z - Math.sin(o.r) * s * (8.7 + SE)); });
    const t = paint(512, 128, (c) => { c.fillStyle = '#131415'; c.fillRect(0, 0, 512, 128); c.strokeStyle = '#ffc82f'; c.lineWidth = 6; c.strokeRect(6, 6, 500, 116); c.fillStyle = '#ffc82f'; c.font = '900 60px Inter,system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('BACK ALLEY', 256, 70); c.font = '600 28px Inter,system-ui,sans-serif'; c.fillStyle = '#fff'; c.fillText('SHORT AND NARROW', 256, 106); });
    const e = SC.P2[26], ed = SC.D2[26], sg = new X.Mesh(new X.PlaneGeometry(10, 2.5), new X.MeshBasicMaterial({ map: t, toneMapped: false, side: X.DoubleSide })); sg.position.set(e.x, e.y + 7.4, e.z); sg.rotation.y = Math.atan2(ed.x, ed.z) + Math.PI; S.add(sg);
  };

  // ------------------------------------------------------------------ the shortcut, while driving
  const active = () => window.MAPTH === SC.def && SC.built && SC.curve === g('curve') && !(window.arena && window.arena.on);
  function swapIn() {
    if (SC.swapped) return; const { a, b, P2, D2 } = SC;
    for (let i = a; i <= b; i++) { SC.keepP[i - a] = P[i]; SC.keepD[i - a] = D[i]; P[i] = P2[i - a]; D[i] = D2[i - a]; }
    SC.swapped = true;
  }
  function swapOut() {
    if (!SC.swapped) return; const { a, b } = SC;
    for (let i = a; i <= b; i++) { P[i] = SC.keepP[i - a]; D[i] = SC.keepD[i - a]; }
    SC.swapped = false;
  }
  function moveTo(ni) { prog += ni - idx; idx = ni; }

  // Decide each frame which road the player's car is on.
  function decide() {
    if (!active()) { SC.onShort = false; return; }
    const { a, b, P2, D2 } = SC, px = x, pz = z, i = idx;
    if (!SC.onShort) {
      if (i < a - 8 || i > a + 45) return;
      const k = nearestIdx(P2, 0, 70, px, pz); if (k < 2) return;
      const ds = perp(P2[k], D2[k], px, pz), dm = perp(P[i], D[i], px, pz);
      if (ds < dm - .5) { SC.onShort = true; moveTo(a + k); onEnter(); }
    } else {
      const k = i - a;
      if (k >= P2.length - 3) { SC.onShort = false; moveTo(nearestIdx(P, b - 5, b + 15, px, pz)); return; }
      // Back out of the entry the way you came in.
      if (k < 48) {
        const m = nearestIdx(P, a - 6, a + 45, px, pz);
        if (perp(P[m], D[m], px, pz) < perp(P2[k], D2[k], px, pz) - .5) { SC.onShort = false; moveTo(m); }
      }
    }
  }

  let lastCall = 0;
  function onEnter() {
    const now = performance.now(); if (now - lastCall < 8000) return; lastCall = now;
    try { vsay('ann', SC.def === DEF ? 'sc_me' : 'cut_me', 2); } catch (e) {}
  }

  // How far from the centre line the car may go: the wall, except where the two roads overlap and there is none.
  function limit(off) {
    if (!SC.onShort || !active()) return HW + .4;
    const w = 7.4 + SE; if (Math.abs(off) <= w || !SC.swapped) return w;
    const k = idx - SC.a, n = SC.P2.length; if (k > 60 && k < n - 60) return w;
    const j = k <= 60 ? nearestIdx(SC.keepP, 0, 50, x, z) : nearestIdx(SC.keepP, n - 51, n - 1, x, z);
    return perp(SC.keepP[j], SC.keepD[j], x, z) < HW + .4 ? 99 : w;
  }

  // Hitting the pier between the arches.
  let pierT = 0;
  function pierHit(dt) {
    if (!active() || !SC.onShort) return;
    // Broken service road: the car can't carry full speed through here.
    const cap = SC.cap; if (Math.abs(v) > cap) v -= Math.sign(v) * (Math.abs(v) - cap) * Math.min(1, 2.5 * dt);
    for (const p of SC.piers) {
      const dx = x - p.x, dz = z - p.z, ox = p.hx + 1.05 - Math.abs(dx), oz = p.hz + 1.05 - Math.abs(dz);
      if (ox <= 0 || oz <= 0) continue;
      if (ox < oz) x += Math.sign(dx || 1) * ox; else z += Math.sign(dz || 1) * oz;
      const now = performance.now();
      if (Math.abs(v) > 6 && now - pierT > 900) {
        pierT = now; wallT = now; shake = Math.max(shake, .35);
        try { if (snd) snd.thud(Math.min(1, Math.abs(v) / 25)); } catch (e) {}
        try { vsay('ann', 'sc_pier', 3); } catch (e) {}
      }
      v *= Math.max(0, 1 - 6 * dt);
    }
  }

  // Remote cars (private match) on the shortcut.
  function altPose(o, p, off) {
    const i = wrap(p);
    if (!active() || i < SC.a || i >= SC.b) return pose(o, p, off);
    const k = i - SC.a, f = p - Math.floor(p), A = SC.P2[k], B = SC.P2[k + 1], d = SC.D2[k];
    o.position.set(A.x + (B.x - A.x) * f + d.z * off, A.y + (B.y - A.y) * f + .02, A.z + (B.z - A.z) * f - d.x * off);
    o.rotation.set(0, Math.atan2(d.x, d.z), 0, 'YXZ');
  }

  // ------------------------------------------------------------------ the train
  const TRAIN_SPEED = 26, TRAIN_LOOP = 2600;
  let tsnd = null;
  function trainTick() {
    const t = SC.train; if (!t || !active()) { if (tsnd) tsnd.out.gain.value = 0; return; }
    const T = g('run', false) ? g('time', 0) + 20 : performance.now() / 1000;
    const head = RAIL_X0 - 300 + ((T * TRAIN_SPEED) % TRAIN_LOOP), pass = Math.floor(T * TRAIN_SPEED / TRAIN_LOOP);
    let any = false;
    for (const c of t.cars) { const cx = head - c.userData.off; c.position.x = cx; c.visible = cx > RAIL_X0 + 9 && cx < RAIL_X1 - 9; any = any || c.visible; }
    // Sound: rumble and clatter from the nearest point of the train, horn on approach.
    const A = g('A'), out = g('snd'), cam = g('cam');
    if (!A || A.state !== 'running' || !out || !cam) return;
    if (!tsnd) {
      const nb = A.createBuffer(1, A.sampleRate, A.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const pan = A.createPanner(); Object.assign(pan, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 18, rolloffFactor: 1.1, maxDistance: 2000 });
      const o = A.createGain(); o.gain.value = 0; o.connect(pan); pan.connect(out.out);
      const n = A.createBufferSource(); n.buffer = nb; n.loop = true;
      const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 200; n.connect(lp); const rg = A.createGain(); rg.gain.value = .9; lp.connect(rg); rg.connect(o);
      const bp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 3; n.connect(bp); const cg = A.createGain(); cg.gain.value = 0; bp.connect(cg); cg.connect(o);
      const lfo = A.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 2.6; const lg = A.createGain(); lg.gain.value = .25; lfo.connect(lg); lg.connect(cg.gain); lfo.start(); n.start();
      const hg = A.createGain(); hg.gain.value = 0; const hl = A.createBiquadFilter(); hl.type = 'lowpass'; hl.frequency.value = 1600; hl.connect(hg); hg.connect(pan);
      for (const f of [311, 392, 466]) { const h = A.createOscillator(); h.type = 'sawtooth'; h.frequency.value = f; const hh = A.createGain(); hh.gain.value = .12; h.connect(hh); hh.connect(hl); h.start(); }
      tsnd = { pan, out: o, hg };
    }
    const tail = head - t.cars[t.cars.length - 1].userData.off, nx = Math.max(Math.max(RAIL_X0, tail), Math.min(Math.min(RAIL_X1, head), cam.position.x));
    const at = A.currentTime;
    if (tsnd.pan.positionX) { tsnd.pan.positionX.setTargetAtTime(nx, at, .05); tsnd.pan.positionY.value = DECK_Y + 2; tsnd.pan.positionZ.value = RAIL_Z; } else tsnd.pan.setPosition(nx, DECK_Y + 2, RAIL_Z);
    const live = any && g('run', false) && !g('garage', false);
    tsnd.out.gain.setTargetAtTime(live ? .9 : 0, at, .2);
    const dist = Math.hypot(nx - cam.position.x, RAIL_Z - cam.position.z);
    if (live && t.pass !== pass && head > RAIL_X0 && dist < 380) {
      t.pass = pass;
      const hg = tsnd.hg.gain; hg.cancelScheduledValues(at); hg.setValueAtTime(0, at);
      for (const [s, e] of [[0, 1.1], [1.4, 2.8]]) { hg.linearRampToValueAtTime(.8, at + s + .05); hg.setValueAtTime(.8, at + e - .1); hg.linearRampToValueAtTime(0, at + e); }
      try { vsay('ann', 'train', 1); } catch (e) {}
    }
  }

  // ------------------------------------------------------------------ hooks
  const origLoop = loop;
  loop = function (now) {
    try { decide(); if (SC.onShort && active()) swapIn(); trainTick(); } catch (e) { if (!window.__ryErr) { window.__ryErr = e; console.warn('railyard', e); } }
    try { return origLoop.apply(this, arguments); } finally { swapOut(); }
  };
  const origRace = race;
  race = function (dt) {
    const was = SC.swapped; if (was) swapOut();
    try { return origRace.apply(this, arguments); } finally { if (was) swapIn(); pierHit(dt); }
  };
  // Minimap: draw the shortcut as a dashed line.
  setInterval(() => {
    try {
      if (!active() || typeof track === 'undefined' || !track || track._sc) return;
      const t = track.getContext('2d'); t.save(); t.setLineDash([6, 5]); t.strokeStyle = '#ffd23a'; t.lineWidth = 4; t.beginPath();
      SC.P2.forEach((p, i) => i ? t.lineTo(mx(p), mz(p)) : t.moveTo(mx(p), mz(p))); t.stroke(); t.restore(); track._sc = true;
    } catch (e) {}
  }, 500);

  // Announcer lines for the shortcut and the train.
  const LINES = {
    cut_me: ['Down the back alley! That is tight!', 'Between the towers! What a line!'],
    sc_me: ['You dive into the railway shortcut! Pick an arch!', 'Into the shortcut, under the railway!', 'The railway cut! Thread it cleanly.'],
    sc_rival: ['{a} takes the railway shortcut!', '{a} dives under the railway!'],
    sc_pier: ['Into the pier! That will cost time.', 'Straight into the arch pier!'],
    train: ['Here comes the freight train over the viaduct!', 'Train on the bridge!'],
  };
  try { for (const q in LN) if (LN[q].ann) Object.assign(LN[q].ann, LINES); Object.assign(CD, { sc_me: 10, sc_rival: 10, sc_pier: 4, train: 30 }); } catch (e) {}

  window.trackAlt = {
    get on() { return active(); }, get onShort() { return SC.onShort && active(); }, pose: altPose, limit,
    // For the map being built: is this spot in the mouth of the side road, or too near it for a building?
    gap: (i, o) => window.MAPTH !== DEF && SC.built && SC.curve === g('curve') && SC.def === TOKYO && SC.samples.some((s, k) => k > 3 && k < SC.samples.length - 4 && (s.x - P[i].x - D[i].z * o) ** 2 + (s.z - P[i].z + D[i].x * o) ** 2 < (8.6 + SE) ** 2),
    near: (x, z, d) => SC.def === TOKYO && SC.built && SC.curve === g('curve') && SC.samples.some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < d * d),
    samplesFor: (c) => (SC.built && SC.curve === c ? SC.samples : []), state: SC, def: DEF,
  };
})();
