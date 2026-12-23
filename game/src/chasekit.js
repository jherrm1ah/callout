// What the Police Chase is made of: its own big night city (5 km, with a long bridge and flyovers), the getaway truck
// with its open back, the police helicopter, and the barriers of a checkpoint. police.js decides what they do.
(() => {
  if (typeof MAPS === 'undefined' || typeof strip !== 'function') return;
  const X = THREE, PI = Math.PI, sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  // Laid out with tools/track-generator.js: no bend tighter than 78 m.
  const PTS = [
    [0,0,-210],[0,0.02,-170],[0,0.04,-130],[0,0.07,-90],[0,0.1,-50],[0,0.14,-10],[0,0.19,30],[0,0.23,70],[0,0.28,110],[0,0.33,150],[0,0.38,190],[0,0.42,230],[0,0.47,270],[0,0.51,310],[0,0.54,350],[0,0.58,390],[0,0.62,430],
    [0.9,0.63,442.1],[3.4,0.65,454],[7.7,0.66,465.3],[13.5,0.67,476],[20.8,0.69,485.7],[29.4,0.7,494.3],[39.1,0.71,501.6],[49.7,0.73,507.4],[61.1,0.74,511.6],[73,0.75,514.2],[85.1,0.77,515.1],[122.9,0.81,515.1],[160.6,0.84,515.1],
    [198.4,0.88,515.1],[236.2,0.91,515.1],[274,0.94,515.1],[311.7,0.96,515.1],[349.5,0.98,515.1],[387.3,0.99,515.1],[425.1,1,515.1],[437.6,1,516.1],[449.8,1,519],[461.4,1,523.8],[472.1,1,530.4],[481.7,0.99,538.5],[489.9,0.99,548.1],
    [496.4,0.98,558.8],[501.2,0.98,570.4],[504.2,0.97,582.6],[505.2,0.96,595.2],[505.2,0.94,635.2],[505.2,0.9,675.2],[505.2,0.86,715.2],[505.2,0.82,755.2],[505.2,0.78,795.2],[505.2,0.74,835.2],[506,0.72,847.3],[508.6,0.71,859.1],
    [512.8,0.69,870.5],[518.7,0.68,881.1],[525.9,0.67,890.9],[534.5,0.66,899.4],[544.2,0.64,906.7],[554.9,0.63,912.5],[566.3,0.62,916.8],[578.1,0.61,919.4],[590.2,0.59,920.2],[628.9,0.56,920.2],[667.6,0.53,920.2],[706.2,0.51,920.2],
    [744.9,0.48,920.2],[783.6,0.46,920.2],[822.2,0.44,920.2],[860.9,0.42,920.2],[899.6,0.41,920.2],[938.2,0.39,920.2],[976.9,0.38,920.2],[1015.6,0.36,920.2],[1054.2,0.36,920.2],[1092.9,0.35,920.2],[1131.6,0.35,920.2],
    [1170.2,0.36,920.2],[1182.6,0.36,919.4],[1194.8,0.36,917],[1206.6,0.37,913],[1217.8,0.37,907.5],[1228.1,0.38,900.6],[1237.4,0.38,892.4],[1245.6,0.39,883],[1252.6,0.39,872.7],[1258.1,0.4,861.5],[1262.1,0.41,849.8],
    [1264.5,0.42,837.6],[1265.3,0.43,825.2],[1265.3,0.46,788],[1265.3,0.49,750.9],[1265.3,0.52,713.7],[1265.3,0.56,676.6],[1265.3,0.61,639.4],[1265.3,0.66,602.3],[1265.3,0.72,565.2],[1265.9,0.74,552.6],[1267.7,0.76,540.1],
    [1270.8,0.78,527.9],[1275,0.81,516],[1280.3,0.83,504.5],[1286.7,0.86,493.7],[1294.1,0.88,483.5],[1302.5,0.91,474.1],[1311.8,0.94,465.5],[1339.8,1.03,442],[1367.9,1.13,418.4],[1396,1.26,394.8],[1405.3,1.32,386.3],
    [1413.6,1.4,376.9],[1421.1,1.48,366.7],[1427.5,1.57,355.8],[1432.8,1.66,344.4],[1437,1.76,332.5],[1440,1.86,320.3],[1441.9,1.96,307.8],[1442.5,2.07,295.2],[1442.5,2.41,254.8],[1442.5,2.75,214.5],[1442.5,3.05,174.1],
    [1442.5,3.29,133.7],[1442.5,3.45,93.3],[1442.5,3.5,53],[1442.5,3.4,12.6],[1442.5,3.18,-27.8],[1442.5,2.87,-68.1],[1442.5,2.51,-108.5],[1442.5,2.15,-148.9],[1442.5,1.82,-189.3],[1442.5,1.57,-229.6],[1442.5,1.33,-270],
    [1441.7,1.26,-282.4],[1439.2,1.19,-294.6],[1435.2,1.13,-306.4],[1429.7,1.08,-317.5],[1422.8,1.04,-327.9],[1414.6,1,-337.2],[1405.3,0.97,-345.4],[1394.9,0.96,-352.3],[1383.8,0.95,-357.8],[1372,0.95,-361.8],[1359.8,0.96,-364.3],
    [1347.4,0.99,-365.1],[1307,1.06,-365.1],[1266.6,1.52,-365.1],[1226.2,2.86,-365.1],[1185.8,4.15,-365.1],[1145.4,5.76,-365.1],[1105,7.53,-365.1],[1064.6,9.28,-365.1],[1024.2,10.84,-365.1],[983.8,12.06,-365.1],[943.4,13.22,-365.1],
    [903,13.99,-365.1],[862.6,14.5,-365.1],[822.2,14.87,-365.1],[781.8,15.16,-365.1],[741.4,15.33,-365.1],[701,15.37,-365.1],[660.6,15.31,-365.1],[620.2,15.12,-365.1],[579.8,14.78,-365.1],[539.4,14.29,-365.1],[499,13.54,-365.1],
    [458.6,12.38,-365.1],[418.3,10.93,-365.1],[377.9,9.07,-365.1],[337.5,7,-365.1],[297.1,5.01,-365.1],[256.7,3.39,-365.1],[216.3,1.87,-365.1],[175.9,1.16,-365.1],[135.5,0.74,-365.1],[95.1,0.45,-365.1],[82.7,0.39,-364.3],
    [70.5,0.35,-361.8],[58.7,0.31,-357.8],[47.5,0.28,-352.3],[37.2,0.25,-345.4],[27.8,0.22,-337.2],[19.6,0.18,-327.9],[12.7,0.14,-317.5],[7.2,0.11,-306.4],[3.2,0.08,-294.6],[0.8,0.05,-282.4],[0,0.02,-270],[0,-0.01,-240],
  ];

  // ------------------------------------------------------------------ the city
  const B0 = .745, B1 = .925, HWC = 12.5, over = (i) => { const u = (((i % N) + N) % N) / N; return sm((u - B0) / .02) * sm((B1 - u) / .02); };
  const CROSS = [.065, .235, .4, .61, .69];
  const TRACK = { n: 'Night City', tm: 2, fog: [0x6a7390, 0x4a3b32, 0x14121e], pts: PTS, hw: HWC, street: true, build() { NIGHTCITY.build(over, CROSS); bridge(); CROSS.forEach(flyover); } };
  const at = (i, o, y) => { i = ((Math.round(i) % N) + N) % N; return new X.Vector3(P[i].x + D[i].z * o, P[i].y + (y || 0), P[i].z - D[i].x * o); };
  const std = (o) => new X.MeshStandardMaterial(Object.assign({ roughness: .8 }, o)), lit = (c) => new X.MeshBasicMaterial({ color: c, toneMapped: false });
  /** Many copies of one shape in one draw. put(helper, k) places copy k. */
  function many(geo, mat, n, put) { const m = new X.InstancedMesh(geo, mat, n), q = new X.Object3D(); for (let k = 0; k < n; k++) { q.position.set(0, 0, 0); q.rotation.set(0, 0, 0); q.scale.set(1, 1, 1); put(q, k); q.updateMatrix(); m.setMatrixAt(k, q.matrix); } m.frustumCulled = false; S.add(m); return m; }
  const between = (q, a, b, t) => { q.position.addVectors(a, b).multiplyScalar(.5); q.lookAt(b); q.scale.set(t, t, a.distanceTo(b)); };
  function bridge() {
    const conc = std({ color: 0x4a4f5a, side: X.DoubleSide }), red = std({ color: 0xa8352a, metalness: .3, roughness: .55 }), i0 = Math.round(N * B0), i1 = Math.round(N * B1), E = HWC + 2.3;
    for (const s of [-1, 1]) { const y = (i) => over(i) > .02 ? 0 : -3; strip(s < 0 ? [-9.3, -6.95] : [6.95, 9.3], (i) => P[i].y - .01 + y(i), conc); strip([s * 9.3, s * 9.301], (i, o) => P[i].y + y(i) - (Math.abs(o) > 9.3005 ? 1.7 : 0), conc); }
    // the water it crosses
    const a = at(i0, 0), b = at(i1, 0), w = new X.Mesh(new X.PlaneGeometry(Math.abs(a.x - b.x) + 500, 760), std({ color: 0x0c2036, roughness: .16, metalness: .65 })); w.rotation.x = -PI / 2; w.position.set((a.x + b.x) / 2, -.22, a.z - 760 / 2 + 105); S.add(w);
    const T1 = Math.round(N * .795), T2 = Math.round(N * .875), H = 46, list = [];
    for (const t of [T1, T2]) { for (const s of [-1, 1]) list.push([at(t, s * E, -P[t].y / 2 + H / 2 - 1), [2.2, H + P[t].y, 2.8]]); for (const y of [12.5, 27, 42]) list.push([at(t, 0, y), [E * 2, 2, 1.8]]); }
    many(new X.BoxGeometry(1, 1, 1), red, list.length, (q, k) => { q.position.copy(list[k][0]); q.rotation.y = Math.atan2(D[T1].x, D[T1].z); q.scale.set(...list[k][1]); });
    // the main cables hang between the towers, the thin ones carry the road
    const hang = (i) => { const f = i < T1 ? (i - i0 - 6) / (T1 - i0 - 6) : i > T2 ? (i1 - 6 - i) / (i1 - 6 - T2) : null, top = H - 2; if (f != null) return .8 + (top - .8) * Math.pow(Math.max(0, f), 1.6); const m = (i - (T1 + T2) / 2) / ((T2 - T1) / 2); return 5 + (top - 5) * m * m; };
    const main = [], thin = [], lamps = []; for (const s of [-1, 1]) for (let i = i0 + 6; i < i1 - 6; i += 3) { const p = at(i, s * E, hang(i)), n = Math.min(i1 - 6, i + 3); main.push([p, at(n, s * E, hang(n))]); lamps.push(p); if (hang(i) > 2) thin.push([at(i, s * E, 0), p]); }
    many(new X.BoxGeometry(1, 1, 1), red, main.length, (q, k) => between(q, main[k][0], main[k][1], .5)); many(new X.BoxGeometry(1, 1, 1), std({ color: 0x8b93a0 }), thin.length, (q, k) => between(q, thin[k][0], thin[k][1], .11)); many(new X.SphereGeometry(.42, 6, 5), lit(0xffe2b0), lamps.length, (q, k) => q.position.copy(lamps[k]));
  }
  let sign1 = null;
  function flyover(u) {
    const i = Math.round(u * N), ry = Math.atan2(D[i].x, D[i].z) + (u * 97 % 1 - .5) * .5, g = new X.Group(), G = []; g.position.copy(at(i, 0)); g.rotation.y = ry;
    const box = (w, h, d, x, y, z) => { const b = new X.BoxGeometry(w, h, d).translate(x, y, z), p = b.attributes.position, n = b.attributes.normal, t = b.attributes.uv; for (let k = 0; k < p.count; k++) { const side = Math.abs(n.getX(k)) > .5; t.setXY(k, (side ? p.getZ(k) : p.getX(k)) / 7, (Math.abs(n.getY(k)) > .5 ? p.getZ(k) : p.getY(k)) / 5); } G.push(b); };      // concrete at its real size on every face
    box(150, 1.4, 12, 0, 11.2, 0); for (const z of [-5.9, 5.9]) { box(150, .9, .3, 0, 12.3, z); box(150, .5, 1.1, 0, 10.4, z * .72); const l = new X.Mesh(new X.BoxGeometry(150, .1, .08), lit(z < 0 ? 0xb8a888 : 0xa8342a)); l.position.set(0, 11.1, z * 1.03); g.add(l); }
    for (const s of [-1, 1]) for (const d of [HWC + 5, HWC + 32]) { box(2, 9.6, 3.4, s * d, 4.6, 0); box(3.4, 1.2, 9.4, s * d, 9.9, 0); box(3, .9, 4.4, s * d, .3, 0); }
    g.add(new X.Mesh(X.BufferGeometryUtils.mergeBufferGeometries(G), NIGHTCITY.concrete()));
    if (!sign1) { const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#0a5c3a'; q.fillRect(0, 0, 1024, 128); q.strokeStyle = '#fff'; q.lineWidth = 6; q.strokeRect(8, 8, 1008, 112); q.fillStyle = '#fff'; q.font = '800 60px Inter,sans-serif'; q.textBaseline = 'middle'; q.fillText('NIGHT CITY', 40, 68); q.textAlign = 'right'; q.fillText('BRIDGE  ↑', 984, 68); sign1 = new X.CanvasTexture(c); }
    const p = new X.Mesh(new X.PlaneGeometry(16, 2), new X.MeshBasicMaterial({ map: sign1, color: 0xb8b8b8 })); p.position.set(0, 9.4, -6.2); p.rotation.y = PI; g.add(p); S.add(g);
  }

  // ------------------------------------------------------------------ building blocks: many coloured parts, one mesh
  const col = new X.Color();
  function fuse(list) {
    const V = [], Nn = [], C = []; for (const [g0, hex] of list) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal; col.setHex(hex).convertSRGBToLinear(); for (let i = 0; i < p.count; i++) { V.push(p.getX(i), p.getY(i), p.getZ(i)); Nn.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(col.r, col.g, col.b); } g.dispose(); }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new X.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new X.Float32BufferAttribute(C, 3)); return g;
  }
  const box = (w, h, d, x = 0, y = 0, z = 0) => new X.BoxGeometry(w, h, d).translate(x, y, z), tyre = (r, w, x, y, z) => new X.CylinderGeometry(r, r, w, 18).rotateZ(PI / 2).translate(x, y, z);
  const label = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; t.anisotropy = 4; return t; };
  const glowTex = () => label(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.3, '#ffffff80'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });

  // ------------------------------------------------------------------ the truck. z = 0 is the sill of the trailer, the road ahead is +z
  const FL = 1.05, IN = 1.62, TALL = 3.0, LONG = 13, RAMP = 6;
  function truck() {
    const g = new X.Group(), mat = std({ vertexColors: true, roughness: .5, metalness: .3 }), body = 0x15345c, dark = 0x0e1116, grey = 0x5a616c, W = IN + .12;
    const L = [[box(W * 2, .22, LONG, 0, FL - .11, LONG / 2), grey], [box(.12, TALL, LONG, W, FL + TALL / 2, LONG / 2), body], [box(.12, TALL, LONG, -W, FL + TALL / 2, LONG / 2), body], [box(W * 2 + .12, .12, LONG, 0, FL + TALL, LONG / 2), body], [box(W * 2, TALL, .15, 0, FL + TALL / 2, LONG), body], [box(.9, .3, LONG + 4, 0, .72, LONG / 2 + 2), dark]];
    for (let z = 1; z < LONG; z += 1.5) for (const s of [-1, 1]) L.push([box(.04, TALL - .1, .1, s * (IN + .03), FL + TALL / 2, z), 0x8d96a3]);                     // ribs inside
    for (const z of [2.2, 3.5]) for (const s of [-1, 1]) L.push([tyre(.52, .62, s * 1.34, .52, z), dark], [tyre(.27, .64, s * 1.34, .52, z), 0xb9c0c9]);
    // the tractor: cab, bonnet, bumper, tanks, stacks, wheels
    const c = LONG + 1.1; L.push([box(2.5, 2.35, 2.3, 0, 2.35, c + 1.2), body], [box(2.46, .55, 2.0, 0, 3.75, c + 1.0), body], [box(2.1, 1.35, 1.9, 0, 1.75, c + 3.2), body], [box(2.5, .42, .35, 0, .72, c + 4.2), 0xc3cad3], [box(1.5, 1.05, .08, 0, 1.75, c + 4.17), 0xc3cad3], [box(2.3, .85, .06, 0, 2.85, c + 2.36), dark], [box(2.54, .7, 1.1, 0, 2.85, c + 1.45), dark]);
    for (const s of [-1, 1]) { L.push([box(.55, .6, 1.5, s * 1.15, .85, c + .9), 0xc3cad3], [new X.CylinderGeometry(.09, .09, 3, 10).translate(s * 1.33, 3.1, c - .15), 0xc3cad3], [box(.5, .55, 1.1, s * 1.05, 1.25, c + 3.4), body], [box(.1, .5, .25, s * 1.5, 2.9, c + 2.4), dark]); for (const z of [c - .4, c + .9]) L.push([tyre(.52, .6, s * 1.05, .52, z), dark]); L.push([tyre(.52, .36, s * 1.12, .52, c + 3.4), dark], [tyre(.27, .38, s * 1.12, .52, c + 3.4), 0xb9c0c9]); }
    const main = new X.Mesh(fuse(L), mat); main.castShadow = true; g.add(main);
    // light: white strips inside, a green frame round the way in, tail lamps, a tall beam to find it by
    const G = [], green = lit(0x39ff88), tail = lit(0xff2a1c), white = lit(0xeaf4ff); for (const s of [-1, 1]) { const o = new X.Mesh(box(.06, .06, LONG - .6, s * (IN - .1), FL + TALL - .12, LONG / 2), white); g.add(o); G.push(o); g.add(new X.Mesh(box(.1, TALL + .1, .1, s * W, FL + TALL / 2, -.06), green)); g.add(new X.Mesh(box(.34, .16, .06, s * 1.35, .72, -.05), tail)); }
    g.add(new X.Mesh(box(W * 2 + .1, .1, .1, 0, FL + TALL + .02, -.06), green)); const front = new X.Mesh(fuse([[box(.4, .2, .05, .85, 1.0, c + 4.4), 0xffffff], [box(.4, .2, .05, -.85, 1.0, c + 4.4), 0xffffff]]), white); g.add(front);
    const inner = new X.Mesh(new X.PlaneGeometry(LONG - .4, TALL - .1), new X.MeshBasicMaterial({ color: 0x9fb2c8 })); for (const s of [-1, 1]) { const o = inner.clone(); o.position.set(s * (IN - .005), FL + TALL / 2, LONG / 2); o.rotation.y = -s * PI / 2; g.add(o); } const end = new X.Mesh(new X.PlaneGeometry(IN * 2, TALL), new X.MeshBasicMaterial({ color: 0xc6d4e4 })); end.position.set(0, FL + TALL / 2, LONG - .1); end.rotation.y = PI; g.add(end);
    const deck = new X.Mesh(new X.PlaneGeometry(IN * 2, LONG), new X.MeshBasicMaterial({ map: label(128, 512, (q) => { q.fillStyle = '#6d7885'; q.fillRect(0, 0, 128, 512); q.fillStyle = '#39ff88'; for (let k = 0; k < 6; k++) { const y = 40 + k * 82; q.beginPath(); q.moveTo(64, y); q.lineTo(100, y + 36); q.lineTo(82, y + 36); q.lineTo(64, y + 18); q.lineTo(46, y + 36); q.lineTo(28, y + 36); q.fill(); } }) })); deck.rotation.x = -PI / 2; deck.rotation.z = PI; deck.position.set(0, FL + .01, LONG / 2); g.add(deck);
    const side = new X.MeshStandardMaterial({ map: label(1024, 230, (q) => { q.clearRect(0, 0, 1024, 230); q.fillStyle = '#fff'; q.font = 'italic 900 150px Inter,sans-serif'; q.textBaseline = 'middle'; q.fillText('RIFT3', 40, 118); q.fillStyle = '#e0262b'; q.fillRect(500, 96, 484, 12); q.fillRect(540, 124, 444, 12); }), transparent: true, roughness: .5, emissive: 0x333333, polygonOffset: true, polygonOffsetFactor: -2 }); for (const s of [-1, 1]) { const o = new X.Mesh(new X.PlaneGeometry(9.5, 2.1), side); o.position.set(s * (W + .075), FL + 1.6, LONG / 2 + .4); o.rotation.y = s * PI / 2; g.add(o); }
    const ramp = new X.Group(), rl = Math.hypot(RAMP, FL), rm = new X.Mesh(new X.BoxGeometry(IN * 2, .1, rl).translate(0, -.05, -rl / 2), new X.MeshBasicMaterial({ map: label(128, 256, (q) => { q.fillStyle = '#39424e'; q.fillRect(0, 0, 128, 256); q.fillStyle = '#39ff88'; q.fillRect(0, 0, 7, 256); q.fillRect(121, 0, 7, 256); for (let k = 0; k < 3; k++) { const y = 26 + k * 80; q.beginPath(); q.moveTo(64, y); q.lineTo(104, y + 40); q.lineTo(84, y + 40); q.lineTo(64, y + 20); q.lineTo(44, y + 40); q.lineTo(24, y + 40); q.fill(); } }) })); ramp.add(rm); ramp.position.set(0, FL, 0); ramp.rotation.x = -Math.atan(FL / RAMP); g.add(ramp);
    const doors = [-1, 1].map((s) => { const d = new X.Group(), m = new X.Mesh(fuse([[box(IN, TALL - .06, .09, -s * IN / 2, TALL / 2, 0), body], [box(.05, TALL - .3, .07, -s * (IN - .18), TALL / 2, -.07), 0xc3cad3], [box(IN - .3, .08, .05, -s * IN / 2, .5, -.06), 0xe8ecf2], [box(IN - .3, .08, .05, -s * IN / 2, .7, -.06), 0xb3261e]]), mat); d.add(m); d.position.set(s * (W + .01), FL + .02, -.02); g.add(d); return [d, s]; });
    const beam = new X.Mesh(new X.CylinderGeometry(.9, .9, 90, 12, 1, true), new X.MeshBasicMaterial({ color: 0x39ff88, transparent: true, opacity: .16, blending: X.AdditiveBlending, depthWrite: false, side: X.DoubleSide, fog: false })); beam.position.set(0, 50, LONG / 2); g.add(beam); g.rotation.order = 'YXZ';
    return { g, beam, /** 1 = ramp down and doors folded back, 0 = shut */ set(k) { const r = sm(k * 2 - 1), d = sm(k * 2); ramp.position.z = (1 - r) * (RAMP + .4); ramp.position.y = FL - (1 - r) * .34; ramp.rotation.x = -Math.atan(FL / RAMP) * r; ramp.visible = k > .02; doors.forEach(([o, s]) => { o.rotation.y = -s * d * PI * 1.48; }); } };
  }

  // ------------------------------------------------------------------ the helicopter, nose towards +z
  function heli() {
    const g = new X.Group(), navy = 0x10203c, white = 0xe9edf2, dark = 0x0b0e13, ball = (r, sx, sy, sz, x, y, z) => new X.SphereGeometry(r, 20, 14).scale(sx, sy, sz).translate(x, y, z), tube = (a, b, l, x, y, z) => new X.CylinderGeometry(a, b, l, 12).rotateX(PI / 2).translate(x, y, z);
    const L = [[ball(1.35, 1, .98, 1.75, 0, 0, .2), white], [ball(1.36, 1.005, .72, 1.6, 0, -.34, .1), navy], [ball(1.1, .97, .85, 1.0, 0, .24, 1.62), dark], [box(1.05, .62, 2.2, 0, 1.25, -.3), navy], [tube(.18, .5, 5.4, 0, .34, -4.4), white], [box(.12, 1.7, .9, 0, .95, -7.1), navy], [box(2.3, .08, .55, 0, .5, -6.2), navy], [new X.CylinderGeometry(.1, .14, .8, 8).translate(0, 1.85, -.1), dark]];
    for (const s of [-1, 1]) { L.push([new X.CylinderGeometry(.06, .06, 4, 8).rotateX(PI / 2).translate(s * 1.15, -1.85, .2), dark], [box(.08, .9, .08, s * 1.0, -1.45, 1.1), dark], [box(.08, .9, .08, s * 1.0, -1.45, -.8), dark], [box(.03, .75, 1.0, s * 1.33, .25, .1), dark]); }
    L.push([tube(.09, .09, 1.6, .95, -1.05, 1.5), dark], [box(.4, .35, .8, .95, -1.05, .7), dark], [ball(.3, 1, 1, 1, 0, -1.35, 1.4), dark]);
    const hull = new X.Mesh(fuse(L), std({ vertexColors: true, roughness: .35, metalness: .35 })); g.add(hull);
    const tx = new X.MeshBasicMaterial({ map: label(256, 64, (q) => { q.fillStyle = '#fff'; q.font = '900 54px Inter,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('POLICE', 128, 35); }), transparent: true }); for (const s of [-1, 1]) { const o = new X.Mesh(new X.PlaneGeometry(2.5, .62), tx); o.position.set(s * 1.4, -.52, -.1); o.rotation.y = s * PI / 2; g.add(o); }
    const rotor = new X.Group(); rotor.position.set(0, 2.2, -.1); const blade = std({ color: 0x20242b }); for (let k = 0; k < 4; k++) { const b = new X.Mesh(box(.26, .04, 5.2, 0, 0, 2.7), blade); b.rotation.y = k * PI / 2; rotor.add(b); } const disc = new X.Mesh(new X.CircleGeometry(5.3, 32), new X.MeshBasicMaterial({ color: 0x9fb0c4, transparent: true, opacity: .13, depthWrite: false, side: X.DoubleSide })); disc.rotation.x = -PI / 2; rotor.add(disc); g.add(rotor);
    const tr = new X.Mesh(new X.CircleGeometry(.85, 18), disc.material); tr.position.set(.16, .95, -7.1); tr.rotation.y = PI / 2; g.add(tr);
    const tex = glowTex(), lamp = (c, x, y, z, s) => { const o = new X.Sprite(new X.SpriteMaterial({ map: tex, color: c, blending: X.AdditiveBlending, depthWrite: false, transparent: true })); o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); return o; }; const blue = lamp(0x2a5cff, -.75, -1.25, .3, 4), red = lamp(0xff2a1c, .75, -1.25, .3, 4), eye = lamp(0xf4f8ff, 0, -1.4, 1.6, 3), flash = lamp(0xffd68a, .95, -1.05, 2.5, 2.4); flash.visible = false;
    // the searchlight: a cone from the nose to a pool of light on the road, both placed by hand every frame
    const cone = new X.Mesh(new X.CylinderGeometry(.18, 1, 1, 20, 1, true).translate(0, -.5, 0).rotateX(-PI / 2), new X.ShaderMaterial({ transparent: true, depthWrite: false, blending: X.AdditiveBlending, side: X.DoubleSide, vertexShader: 'varying float k;void main(){k=clamp(position.z,0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float k;void main(){gl_FragColor=vec4(vec3(.85,.92,1.)*.22*(1.-k)*(1.-k),1.);}' }));
    const flat = (o) => new X.MeshBasicMaterial(Object.assign({ map: tex, transparent: true, blending: X.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, fog: false }, o)), pool = new X.Mesh(new X.PlaneGeometry(1, 1).rotateX(-PI / 2), flat({ color: 0xbcd4ff, opacity: .55 })); pool.scale.set(13, 1, 13);
    const ring = new X.Mesh(new X.RingGeometry(1.25, 1.6, 36).rotateX(-PI / 2), flat({ map: null, color: 0xff3b2a, opacity: .95 })), dot = new X.Mesh(new X.PlaneGeometry(1, 1).rotateX(-PI / 2), flat({ color: 0xff3b2a, opacity: .8 })); dot.scale.set(2.6, 1, 2.6); ring.add(dot);
    g.rotation.order = 'YXZ'; g.scale.setScalar(1.25); return { g, rotor, blue, red, eye, flash, cone, pool, ring, gun: new X.Vector3(1.19, -1.3, 3) };
  }

  // ------------------------------------------------------------------ a striped barrier that flies apart
  let bar = null;
  function barrier() {
    if (!bar) { const t = label(256, 48, (q) => { q.fillStyle = '#f4f6f8'; q.fillRect(0, 0, 256, 48); q.fillStyle = '#d8261c'; for (let k = -1; k < 8; k++) { q.beginPath(); q.moveTo(k * 44, 48); q.lineTo(k * 44 + 24, 48); q.lineTo(k * 44 + 48, 0); q.lineTo(k * 44 + 24, 0); q.fill(); } }); bar = { plank: new X.MeshStandardMaterial({ map: t, roughness: .6, emissive: 0x553333, emissiveMap: t }), leg: std({ color: 0x2a2e36 }), g1: new X.BoxGeometry(4.3, .34, .07), g2: fuse([[box(.09, 1.15, .09, -1.7, .57, 0), 0x2a2e36], [box(.09, 1.15, .09, 1.7, .57, 0), 0x2a2e36], [box(.09, .08, .9, -1.7, .05, 0), 0x2a2e36], [box(.09, .08, .9, 1.7, .05, 0), 0x2a2e36]]), lamp: new X.SpriteMaterial({ map: glowTex(), color: 0xffa21c, blending: X.AdditiveBlending, depthWrite: false, transparent: true }) }; }
    const g = new X.Group(); for (const y of [.55, 1.02]) { const m = new X.Mesh(bar.g1, bar.plank); m.position.y = y; g.add(m); } g.add(new X.Mesh(bar.g2, bar.leg)); for (const s of [-1, 1]) { const l = new X.Sprite(bar.lamp); l.position.set(s * 1.7, 1.35, 0); l.scale.setScalar(.9); g.add(l); } return g;
  }
  window.CHASEKIT = { TRACK, truck, heli, barrier, DIM: { FL, IN, TALL, LONG, RAMP } };
})();
