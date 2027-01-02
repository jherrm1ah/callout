// The view from inside the helmet: a moulded cabin with live screens, a race wheel held by real gloved hands,
// the helmet's own opening, and a glowing visor display whose modules come with the helmet's level.
// Replaces window.handsUpdate and adds window.headCam (called by the game's loop) and window.COCKPIT.
(() => {
  if (!window.DRIVERS || typeof wheel === 'undefined') return;
  const X = THREE, V3 = X.Vector3, PI = Math.PI, D3 = window.DRIVERS, { shade, u, lin, sm, NOISE } = D3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const Q = (n, d) => { try { const v = (0, eval)(n); return v === undefined ? d : v; } catch (e) { return d; } };
  const ST = {
    b8v: { lea: 0x141517, two: 0x1c1d20, tr: 0xf2c200, seat: 0x1a1b1e, wh: 'gt', scr: '#ffb52e' },
    b8k: { lea: 0x1d1410, two: 0x3a1d16, tr: 0xb01818, seat: 0x33201a, wh: 'round', scr: '#ff5a3a' },
    b8z: { lea: 0x17181b, two: 0xb9bab8, tr: 0xa4aab2, seat: 0xd9d9d6, wh: 'flat', scr: '#7fd8ff' },
    veyronis: { lea: 0x120f0c, two: 0x3a2a1e, tr: 0xb98a3c, seat: 0x1f1712, wh: 'gt', scr: '#ffcf8a' },
    auron: { lea: 0x15100d, two: 0x2b1b12, tr: 0xff6a00, seat: 0x2b1b12, wh: 'flat', scr: '#ff8a2a' },
    fiend: { lea: 0x101113, two: 0x1a1b1d, tr: 0xc3140f, seat: 0x151617, wh: 'round', scr: '#ff3b2a' },
    vanta: { lea: 0x101114, two: 0x26282c, tr: 0xff6a00, seat: 0x1a1b1e, wh: 'flat', scr: '#ff9a3a' },
    razor: { lea: 0x100c0d, two: 0x2a0c0f, tr: 0xe0101c, seat: 0x1f1012, wh: 'gt', scr: '#ff4a4a' },
    mantis: { lea: 0x121316, two: 0x1c1e22, tr: 0xf2c200, seat: 0x17181b, wh: 'flat', scr: '#ffd23a' },
    brute: { lea: 0x131416, two: 0x222327, tr: 0xc4101a, seat: 0x3a1114, wh: 'round', scr: '#ff5a4a' },
    kestrel: { lea: 0x14161a, two: 0x20242b, tr: 0x3a8fe8, seat: 0x1b2028, wh: 'round', scr: '#6fb8ff' },
    grudge: { lea: 0x12130f, two: 0x23261a, tr: 0x8a7440, seat: 0x1c1e15, wh: 'round', scr: '#e8c070' },
    anvil: { lea: 0x101213, two: 0x1c2022, tr: 0xc9a227, seat: 0x16191a, wh: 'flat', scr: '#ffd06a' },
    mastodon: { lea: 0x11130e, two: 0x1f2416, tr: 0x6d7a48, seat: 0x181b12, wh: 'round', scr: '#b8d878' },
    outrider: { lea: 0x12110d, two: 0x2b2416, tr: 0xb59a6e, seat: 0x1d1911, wh: 'flat', scr: '#ffc66a' },
    concept: { lea: 0x141518, two: 0x1c1d20, tr: 0x9fb4c8, seat: 0x1a1b1e, wh: 'gt', scr: '#ffa040' },
  };
  const seatUp = (id) => (window.CARLAB && CARLAB.SPEC[id] || {}).up || 0; // tall cars: the whole cabin sits higher
  const EYE = [.3, .97, -.06], WH = [.3, .745, .375], R0 = .165;

  // ------------------------------------------------------------------ materials
  // Leather grain, stitched seams and carbon weave are drawn in the cabin's own space.
  const leather = (c, k = 1) => shade({ key: 'lea', m: { side: X.DoubleSide, envMapIntensity: .14 } }, {}, { uB: u('vec3', lin(c)), uK: u('float', k) }, 'vec3 b=vLp*uK;float g=vn(b*420.)*.6+vn(b*900.)*.4;float w=fbm(b*14.);diffuseColor.rgb=uB*(.90+.16*w);rg=.60+.10*g;bh=g*.00011+w*.0004;', 1);
  const suede = (c) => shade({ key: 'sue', m: { side: X.DoubleSide, envMapIntensity: .12 } }, {}, { uB: u('vec3', lin(c)) }, 'vec3 b=vLp;float g=vn(b*1100.),w=fbm(b*22.);diffuseColor.rgb=uB*(.7+.5*w+.25*g);rg=.97;bh=g*.0002;', 1);
  const carbon = () => shade({ key: 'carb', cc: .5, m: { side: X.DoubleSide, envMapIntensity: .16 } }, {}, {}, 'vec3 fn=abs(normalize(cross(dFdx(vLp),dFdy(vLp))));vec2 p=(fn.y>.6?vLp.xz:fn.x>.6?vLp.zy:vLp.xy)*170.;vec2 f=fract(p),c=floor(p);float k=mod(c.x+c.y,2.);float s=k>.5?sin(f.y*3.1416):sin(f.x*3.1416);float th=.6+.4*sin((k>.5?f.x:f.y)*18.85);diffuseColor.rgb=vec3(.006,.0065,.008)+vec3(.030,.032,.037)*s*th*(k>.5?1.:.62);rg=.34;mt=.35;', 1);
  const std = (o) => new X.MeshStandardMaterial(o);
  const CARB = carbon(), BLK = std({ color: 0x08090a, roughness: .55, metalness: .2, envMapIntensity: .4 }), MET = std({ color: 0xb4b9c0, metalness: 1, roughness: .32, envMapIntensity: .9 }), GUN = std({ color: 0x33373d, metalness: .9, roughness: .38, envMapIntensity: .8 }), ALC = suede(0x121316);
  const put = (p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new X.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; };
  // A sheet through f(s, t) -> [x, y, z]
  function sheet(p, m, nu, nv, f) { const a = new Float32Array((nu + 1) * (nv + 1) * 3), id = []; let o = 0; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); a[o++] = q[0]; a[o++] = q[1]; a[o++] = q[2]; if (i < nu && j < nv) { const k = j * (nu + 1) + i; id.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); } } const g = new X.BufferGeometry(); g.setAttribute('position', new X.BufferAttribute(a, 3)); g.setIndex(id); g.computeVertexNormals(); return put(p, g, m); }
  const curve = (pts) => new X.CatmullRomCurve3(pts.map((q) => new V3(...q)), false, 'centripetal');
  const tube = (p, m, pts, r, n = 40, k = 14) => put(p, new X.TubeGeometry(curve(pts), n, r, k), m);
  const rbox = (w, h, d, r = .006) => { const s = new X.Shape(), a = w / 2 - r, b = h / 2 - r, c = r; s.moveTo(-a, -b - c); s.lineTo(a, -b - c); s.absarc(a, -b, c, -PI / 2, 0); s.lineTo(a + c, b); s.absarc(a, b, c, 0, PI / 2); s.lineTo(-a, b + c); s.absarc(-a, b, c, PI / 2, PI); s.lineTo(-a - c, -b); s.absarc(-a, -b, c, PI, 1.5 * PI); const g = new X.ExtrudeGeometry(s, { depth: Math.max(.001, d - r), bevelEnabled: true, bevelSize: r * .5, bevelThickness: r * .5, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -d / 2 + r * .5); return g; };
  const screen = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; t.anisotropy = 4; return { c, x: c.getContext('2d'), t, m: new X.MeshBasicMaterial({ map: t, toneMapped: false }) }; };

  // ------------------------------------------------------------------ screens shared by every cabin
  const CL = screen(640, 240), MAP = screen(420, 300), WS = screen(256, 128);
  const F = (w, s, it) => `${it ? 'italic ' : ''}${w} ${s}px Inter,system-ui,sans-serif`;
  const tele = () => { const v0 = Q('v', 0), rpm = Q('RPM', 1000), gear = v0 < -.5 ? 'R' : Math.abs(v0) < .3 && rpm < 1300 ? 'N' : String(Q('G', 0) + 1); return { v: v0, kmh: Math.round(Math.abs(v0) * 3.6), rpm, f: clamp(rpm / 8000, 0, 1), gear, nit: clamp(Q('nitro', 0), 0, 1), tmp: Math.round(Q('temp', 60)), wear: Q('wear', 0) }; };
  function drawCluster(d, ac) {
    const x = CL.x, W = 640, H = 240; x.fillStyle = '#040506'; x.fillRect(0, 0, W, H); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, ac + '2e'); g.addColorStop(.6, ac + '08'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const n = 44, red = 38; for (let i = 0; i < n; i++) { const on = i / n < d.f, h = 26 + 22 * Math.pow(i / n, 2); x.fillStyle = i >= red ? (on ? '#ff2a1c' : '#4a0f0c') : on ? ac : '#262729'; x.fillRect(24 + i * 13.5, 70 - h, 9, h); }
    x.fillStyle = '#939496'; x.font = F(600, 15); x.textAlign = 'center'; for (let k = 0; k <= 8; k++) x.fillText(k, 28 + k * 74, 90);
    x.fillStyle = '#fff'; x.font = F(800, 112, 1); x.fillText(d.gear, W / 2, 204); x.textAlign = 'right'; x.font = F(700, 78, 1); x.fillText(d.kmh, 216, 180); x.font = F(600, 18); x.fillStyle = ac; x.fillText('km/h', 214, 208);
    x.textAlign = 'left'; x.font = F(600, 17); x.fillStyle = '#939496'; x.fillText('TYRE', 430, 128); x.fillText('N2O', 430, 164); x.fillText('WEAR', 430, 200); x.fillStyle = d.tmp > 110 ? '#ff5a3a' : d.tmp < 70 ? '#7fb7ff' : '#e9ecf0'; x.font = F(700, 22); x.fillText(d.tmp + '°', 494, 130);
    for (const [y, f, c] of [[150, d.nit, '#36c6ff'], [186, 1 - d.wear, '#7ee08a']]) { x.fillStyle = '#262729'; x.fillRect(494, y, 118, 15); x.fillStyle = c; x.fillRect(494, y, 118 * clamp(f, 0, 1), 15); } CL.t.needsUpdate = true;
  }
  let path = null; // the lap as a fitted outline, rebuilt when the track changes
  function lapPath() { const P = Q('P'), N = Q('N', 0); if (!P || !N) return null; const c = Q('curve'); if (path && path.c === c && path.n === N) return path; let a = 1e9, b = -1e9, e = 1e9, f = -1e9; for (let i = 0; i < N; i += 4) { a = Math.min(a, P[i].x); b = Math.max(b, P[i].x); e = Math.min(e, P[i].z); f = Math.max(f, P[i].z); } const pts = []; for (let i = 0; i < N; i += Math.max(1, N / 160 | 0)) pts.push([P[i].x, P[i].z]); return path = { c, n: N, pts, cx: (a + b) / 2, cz: (e + f) / 2, w: b - a, h: f - e }; }
  function drawLap(x, W, H, line, lw, me, foe) {
    const L = lapPath(), rot = L && (L.h > L.w) !== (H > W); if (!L) return; const s = Math.min(W / (rot ? L.h : L.w), H / (rot ? L.w : L.h)), T0 = (px, pz) => { const a = -(px - L.cx) * s, b = -(pz - L.cz) * s; return rot ? [b, -a] : [a, b]; };
    x.lineJoin = 'round'; x.beginPath(); L.pts.forEach((q, i) => { const p = T0(q[0], q[1]); i ? x.lineTo(...p) : x.moveTo(...p); }); x.closePath(); for (const [c, w] of line) { x.strokeStyle = c; x.lineWidth = w * lw; x.stroke(); }
    for (const b of Q('bots', [])) { if (b.g && b.g.position.y < -50) continue; const p = T0(b.g.position.x, b.g.position.z); x.fillStyle = foe; x.beginPath(); x.arc(p[0], p[1], lw * 1.25, 0, 7); x.fill(); }
    const p = T0(Q('x', 0), Q('z', 0)); x.fillStyle = me; x.beginPath(); x.arc(p[0], p[1], lw * 1.9, 0, 7); x.fill();
  }
  function drawMapScreen(ac) {
    const x = MAP.x, W = 420, H = 300; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#050403'; x.fillRect(0, 0, W, H); const g = x.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 260); g.addColorStop(0, ac + '40'); g.addColorStop(1, ac + '08'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = ac + '1c'; x.lineWidth = 1; for (let i = 0; i < W; i += 30) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); } for (let i = 0; i < H; i += 30) { x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
    const AR = window.arena; x.save(); x.translate(W / 2, H / 2 + 6);
    if (AR && AR.on) { const s = 118 / 72; x.strokeStyle = ac; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 118, 0, 7); x.stroke(); for (const f of AR.F) if (f.alive) { x.fillStyle = f.me ? '#fff' : f.side && f.side === AR.F[0].side ? '#ffffff' : '#ff4a3a'; x.beginPath(); x.arc(-f.x * s, -(f.z + 6000) * s, f.me ? 8 : 6, 0, 7); x.fill(); } }
    else drawLap(x, W - 90, H - 96, [[ac + '55', 2.6], [ac, 1], ['#fff2dc', .35]], 7, '#fff', '#ff3b2a');
    x.restore(); x.fillStyle = ac; x.font = F(700, 17); x.textAlign = 'left'; x.fillText(AR && AR.on ? 'ARENA' : 'TRACK', 16, 26); x.textAlign = 'right'; x.fillText(AR && AR.on || Q('LAPS', 2) > 90 ? '' : `LAP ${lapNow()}/${Q('LAPS', 2)}`, W - 16, 26); if (Q('LAPS', 2) < 91) x.fillText(`P${Q('rank()', 1)}`, W - 16, H - 16); x.textAlign = 'left'; x.fillText(clock(Q('time', 0)), 16, H - 16); MAP.t.needsUpdate = true;
  }
  const lapNow = () => clamp(Math.floor(Q('prog', 0) / Q('N', 700)) + 1, 1, Q('LAPS', 2)), clock = (t) => `${t / 60 | 0}:${(t % 60).toFixed(1).padStart(4, '0')}`;
  function drawWheelScreen(d, ac) { const x = WS.x; x.fillStyle = '#050607'; x.fillRect(0, 0, 256, 128); x.fillStyle = d.f > .9 ? '#ff2a1c' : ac; x.fillRect(0, 0, 256 * d.f, 12); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = F(800, 84, 1); x.fillText(d.gear, 128, 100); x.font = F(700, 26); x.textAlign = 'left'; x.fillText(d.kmh, 14, 70); x.textAlign = 'right'; x.fillText(d.tmp + '°', 244, 70); x.font = F(600, 13); x.fillStyle = '#939496'; x.fillText('TYRE', 244, 92); x.textAlign = 'left'; x.fillText('KM/H', 14, 92); WS.t.needsUpdate = true; }

  // ------------------------------------------------------------------ the wheel (frame: x left, y up the rim, z away from the driver)
  const axisF = () => { const F0 = new X.Group(), bx = new V3(1, 0, 0), bz = axis.clone().normalize(), by = bz.clone().cross(bx).normalize(); F0.quaternion.setFromRotationMatrix(new X.Matrix4().makeBasis(bx, by, bz)); return F0; };
  function buildWheel(s) {
    const F0 = axisF(), kind = s.wh, tr = std({ color: s.tr, roughness: .45 }), rimM = kind === 'round' ? leather(s.lea, 1.4) : ALC, r = .0172, A = PI / 180, ring = (a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * A; return [Math.cos(t) * R0, Math.sin(t) * R0, 0]; });
    if (kind === 'round') { put(F0, new X.TorusGeometry(R0, r, 18, 90), rimM); }
    else { const top = kind === 'gt' ? 52 : 180, bot = -52; for (const sx of [1, -1]) { const pts = ring(bot, Math.min(top, 90), 24).map((p) => [p[0] * sx, p[1], p[2]]); const y = -.132, bx0 = Math.cos(bot * A) * R0; pts.unshift([0, y - .004, 0], [sx * bx0 * .45, y - .004, 0], [sx * bx0 * .8, y - .001, 0]); if (kind === 'gt') { const e = pts[pts.length - 1]; pts.push([e[0] - sx * .022, e[1] + .006, .004]); } tube(F0, rimM, pts, r, 70, 16); if (kind === 'gt') { const e = pts[pts.length - 1]; put(F0, new X.SphereGeometry(r, 16, 12), rimM, ...e); } } }
    // spine stitching on the inside of the rim
    { const st = std({ color: s.tr, roughness: .8 }), g = new X.BoxGeometry(.0012, .0045, .0012), n = 46, im = new X.InstancedMesh(g, st, n * 2), o = new X.Object3D(); let k = 0; for (const sx of [1, -1]) for (let i = 0; i < n; i++) { const a = (-46 + 92 * i / n) * A; o.position.set(sx * Math.cos(a) * (R0 - r * .96), Math.sin(a) * (R0 - r * .96), -r * .30); o.rotation.set(0, 0, sx * a + .5 * sx); o.updateMatrix(); im.setMatrixAt(k++, o.matrix); } F0.add(im); }
    if (kind !== 'gt') put(F0, new X.TorusGeometry(R0, r * 1.03, 14, 10, .07), tr, 0, 0, 0, 0, 0, PI / 2 - .035);
    const LED = [];
    if (kind === 'round') {
      const hub = put(F0, new X.SphereGeometry(.062, 36, 20, 0, 2 * PI, 0, PI / 2), leather(s.lea), 0, -.004, .002, -PI / 2); hub.scale.set(1.12, .55, .86); put(F0, new X.TorusGeometry(.0165, .0018, 10, 40), MET, 0, -.004, -.0325); put(F0, new X.CylinderGeometry(.0155, .0155, .003, 32), tr, 0, -.004, -.0325, PI / 2);
      for (const a of [8, 172, 270]) { const g = new X.Group(); g.rotation.z = a * A; F0.add(g); for (const o of a === 270 ? [-.011, .011] : [0]) { put(g, rbox(.105, a === 270 ? .013 : .030, .006, .004), GUN, .102, o, .004); if (a !== 270) for (let i = 0; i < 3; i++) put(g, new X.CylinderGeometry(.0065 - i * .001, .0065 - i * .001, .0075, 20), BLK, .084 + i * .018, 0, .004, PI / 2); } }
      for (const sx of [-1, 1]) { put(F0, rbox(.040, .026, .010, .005), BLK, sx * .092, .013, -.006); for (const k of [-1, 0, 1]) put(F0, new X.CylinderGeometry(.0042, .0042, .004, 16), k ? GUN : tr, sx * .092 + k * .012, .013, -.0125, PI / 2); }
    } else {
      // carbon faceplate
      const sh = new X.Shape(), hp = kind === 'gt' ? [[-.142, .052], [-.100, .078], [.100, .078], [.142, .052], [.146, .010], [.128, -.020], [.096, -.044], [.080, -.100], [-.080, -.100], [-.096, -.044], [-.128, -.020], [-.146, .010]] : [[-.146, .026], [-.090, .050], [.090, .050], [.146, .026], [.146, -.012], [.090, -.034], [.052, -.060], [.042, -.118], [-.042, -.118], [-.052, -.060], [-.090, -.034], [-.146, -.012]];
      hp.forEach((p, i) => { const q = hp[(i + 1) % hp.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; i ? 0 : sh.moveTo((p[0] + hp[hp.length - 1][0]) / 2, (p[1] + hp[hp.length - 1][1]) / 2); sh.quadraticCurveTo(p[0], p[1], m[0], m[1]); });
      put(F0, new X.ExtrudeGeometry(sh, { depth: .010, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 3, curveSegments: 8 }), CARB, 0, 0, -.012);
      const top = kind === 'gt'; put(F0, rbox(.112, .060, .008, .005), BLK, 0, top ? .036 : .010, -.017); const sc = put(F0, new X.PlaneGeometry(.100, .050), WS.m, 0, top ? .036 : .010, -.0222, 0, PI); void sc;
      for (let i = 0; i < 9; i++) { const c = i < 4 ? 0x2bff6a : i < 7 ? 0xffb020 : 0xff2a1c, m = std({ color: 0x101114, emissive: c, emissiveIntensity: 0 }); LED.push(m); put(F0, new X.CylinderGeometry(.0036, .0036, .004, 14), m, (4 - i) * .0125, top ? .0745 : .0465, -.0165, PI / 2); }
      const BC = [0xd8261c, 0x1f9a4a, 0xf0b400, 0x2a72d8, 0xe9ebee, 0xff7a1a], yb = top ? .036 : .012;
      let k = 0; for (const sx of [1, -1]) for (const [bx, by] of [[.082, yb + .020], [.086, yb - .006], [.110, yb + .008]]) { put(F0, new X.CylinderGeometry(.0088, .0095, .005, 22), GUN, sx * bx, by, -.0165, PI / 2); put(F0, new X.CylinderGeometry(.0062, .0066, .006, 20), std({ color: BC[k], roughness: .38, emissive: BC[k++], emissiveIntensity: .12 }), sx * bx, by, -.0195, PI / 2); }
      for (const [kx, ky, c] of top ? [[.052, -.030, 0xf0b400], [-.052, -.030, 0x2a72d8], [0, -.064, 0xd8261c]] : [[.024, -.052, 0xf0b400], [-.024, -.052, 0x2a72d8], [0, -.086, 0xd8261c]]) { put(F0, new X.CylinderGeometry(.0125, .0140, .012, 14), GUN, kx, ky, -.021, PI / 2); put(F0, new X.BoxGeometry(.0024, .012, .002), std({ color: c, emissive: c, emissiveIntensity: .35 }), kx, ky + .004, -.0275); for (let i = 0; i < 7; i++) { const a = PI * (.15 + .7 * i / 6); put(F0, new X.BoxGeometry(.0012, .0035, .001), MET, kx + Math.cos(a) * .0185, ky + Math.sin(a) * .0185, -.0155, 0, 0, a - PI / 2); } }
      if (!top) put(F0, rbox(.03, .010, .005, .003), tr, 0, -.024, -.017);
      for (const sx of [-1, 1]) for (const by of [.030, -.012]) put(F0, new X.CylinderGeometry(.0036, .0036, .003, 6), MET, sx * .134, by, -.0155, PI / 2);
    }
    for (const sx of [-1, 1]) { const p = put(F0, rbox(.052, .066, .003, .008), CARB, sx * .112, .012, .030); p.rotation.y = sx * .12; } // paddles
    put(F0, new X.CylinderGeometry(.028, .034, .10, 28), BLK, 0, 0, .062, PI / 2);
    F0.userData.leds = LED; return F0;
  }

  // ------------------------------------------------------------------ hands and sleeves
  const SLEEVE = `
vec3 b=vLp;float y=b.y;vec3 c=uB;c=mix(c,uC,smoothstep(.004,.0,abs(y-.16)-.020));c=mix(c,uA,smoothstep(.004,.0,abs(y-.235)-.022));c=mix(c,uC,smoothstep(.004,.0,abs(y-.30)-.010));c=mix(c,uA,smoothstep(.42,.424,y));
float a=atan(b.x,b.z);float seam=smoothstep(.05,.015,abs(a-1.9))+smoothstep(.0022,.0008,abs(y-.115))+smoothstep(.0022,.0008,abs(y-.420));float wv=sin(a*300.)*sin(y*900.);
c*=(.86+.28*fbm(b*vec3(30.,9.,30.)))*(1.-.45*min(seam,1.));diffuseColor.rgb=c;rg=.86;bh=wv*.000016+fbm(vec3(b.x*34.,y*22.+b.x*16.,b.z*34.))*.0040+vn(b*260.)*.0002-seam*.0008;`;
  function sleeveGeo() { // unit length up +y; folds deepen toward the elbow and bunch at the cuff
    const nu = 56, nv = 90, pos = [], id = []; for (let j = 0; j <= nv; j++) { const t = j / nv, R1 = .0265 + .0075 * sm(0, .10, t) + .019 * sm(.08, .6, t) + .008 * t; for (let i = 0; i <= nu; i++) { const a = i / nu * 2 * PI, ph = Math.sin(a * 2 + 1) * 1.2 + Math.sin(a * 3 + 2) * .6, f = Math.sin(t * 46 + ph) * .5 + Math.sin(t * 27 + ph * 1.7 + 2) * .7, k = (.0010 + .0022 * sm(.55, 1, t) + .0016 * sm(.16, .02, t)) * (1 - Math.abs(f) * .8) * 1.7, r = R1 + k * 1.2 - .001; pos.push(Math.cos(a) * r * 1.06, t, Math.sin(a) * r * .94); if (i < nu && j < nv) { const o = j * (nu + 1) + i; id.push(o, o + nu + 1, o + 1, o + 1, o + nu + 1, o + nu + 2); } } }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.setIndex(id); g.computeVertexNormals(); return g;
  }
  const SG = sleeveGeo(), grips = {};
  function rig(id) {
    const gk = D3.dressed; if (grips[gk]) return grips[gk]; const h = D3.gripHand(id), s = h.d.suit, G0 = new X.Group(), m = shade({ key: 'slv', m: { side: X.DoubleSide, envMapIntensity: .22 }, vh: 'uniform float uLen;' }, {}, { uA: u('vec3', lin(s.a)), uB: u('vec3', lin(s.b)), uC: u('vec3', lin(s.c)) }, SLEEVE, 1);
    const hands = [1, -1].map((sx) => { const g = new X.Group(), k = new X.Mesh(h.geo, h.mat), a = 9 * PI / 180; k.scale.x = sx; k.frustumCulled = false; g.add(k); const W = new X.Object3D(); W.position.set(h.wrist.x * sx, h.wrist.y, h.wrist.z); g.add(W); g.position.set(-sx * Math.cos(a) * R0, Math.sin(a) * R0, 0); g.rotation.z = -sx * a; g.userData = { W, sx }; G0.add(g); return g; });
    const slv = [0, 1].map(() => { const o = new X.Mesh(SG, m); o.frustumCulled = false; return o; }); return grips[gk] = { G: G0, hands, slv };
  }

  // ------------------------------------------------------------------ the cabin
  function buildCabin(s, id) {
    const g = new X.Group(), ex = EYE[0], L = leather(s.lea), L2 = leather(s.two), TR = std({ color: s.tr, roughness: .5, metalness: .1 }), SEAT = leather(s.seat, .7), bez = std({ color: 0x050506, roughness: .25, metalness: .4, envMapIntensity: .5 });
    // Dash: one moulded skin from the windscreen, over the driver's hood, down to the knees.
    const prof = [[1.02, .700], [.90, .742], [.78, .768], [.68, .772], [.615, .760], [.590, .728], [.592, .690], [.606, .655], [.612, .600], [.640, .520], [.70, .43]], C = new X.CatmullRomCurve3(prof.map(([z, y]) => new V3(0, y, z)), false, 'centripetal'), q = new V3();
    const hood = (x) => Math.exp(-Math.pow((x - ex) / .155, 4)), mid = (x) => Math.exp(-Math.pow(x / .11, 4));
    const dash = (x, t) => { C.getPoint(t, q); const h = hood(x), up = sm(.10, .34, t) * (1 - sm(.44, .56, t)), front = sm(.36, .5, t) * (1 - sm(.62, .75, t)); return [x, q.y + .070 * h * up - .016 * front * h - .010 * Math.pow(Math.abs(x) / .76, 3), q.z - .030 * h * up + .062 * h * front - .020 * mid(x) * sm(.4, .7, t) + .10 * Math.pow(Math.abs(x) / .76, 4)]; };
    sheet(g, L, 120, 60, (a, t) => dash(lerp(-.77, .77, a), t * .60));
    sheet(g, L2, 90, 18, (a, t) => { const p = dash(lerp(-.77, .77, a), .60 + t * .40); return p; });
    sheet(g, CARB, 90, 6, (a, t) => { const p = dash(lerp(-.77, .77, a), .585 + t * .115); p[2] -= .0035 + .004 * Math.sin(t * PI); return p; });
    sheet(g, TR, 90, 2, (a, t) => { const p = dash(lerp(-.77, .77, a), .576 + t * .010); p[2] -= .0045; return p; });
    // twin stitch lines over the dash top
    { const st = new X.InstancedMesh(new X.BoxGeometry(.0062, .0012, .0014), TR, 420), o = new X.Object3D(); let k = 0; for (const t of [.355, .368]) for (let i = 0; i < 210; i++) { const x = lerp(-.74, .74, i / 209), p = dash(x, t), p2 = dash(x + .006, t); o.position.set(p[0], p[1] + .0010, p[2]); o.lookAt(p2[0], p2[1] + .0010, p2[2]); o.rotateY(PI / 2); o.updateMatrix(); st.setMatrixAt(k++, o.matrix); } g.add(st); }
    // Driver's display, sunk under the hood
    const cl = put(g, new X.PlaneGeometry(.245, .092), CL.m, ex, .792, .574); cl.lookAt(ex, EYE[1], EYE[2]); const cb = put(g, rbox(.262, .108, .014, .010), bez, ex, .7905, .583); cb.lookAt(ex, EYE[1], EYE[2]);
    // Centre touchscreen, turned to the driver
    const ms = new X.Group(); ms.position.set(.012, .800, .600); g.add(ms); ms.lookAt(ex * .75, EYE[1], EYE[2]); put(ms, rbox(.196, .144, .012, .009), bez, 0, 0, -.007); put(ms, new X.PlaneGeometry(.180, .1285), MAP.m, 0, 0, .0035); put(ms, new X.BoxGeometry(.05, .05, .03), BLK, 0, -.07, -.02);
    for (let i = 0; i < 5; i++) { const p = dash(-.075 + i * .036, .72); put(g, rbox(.028, .013, .010, .003), GUN, p[0], p[1] - .004, p[2] - .006, .1); put(g, new X.BoxGeometry(.012, .0015, .001), std({ color: 0, emissive: i === 2 ? 0xff3a20 : 0xffffff, emissiveIntensity: .7 }), p[0], p[1] - .004, p[2] - .0125); }
    // Vents
    for (const x of [-.60, -.24, .60]) { const p = dash(x, .50), v0 = new X.Group(); v0.position.set(p[0], p[1] - .014, p[2] - .004); v0.rotation.x = -.12; g.add(v0); put(v0, new X.TorusGeometry(.036, .0045, 12, 44), GUN); put(v0, new X.CylinderGeometry(.035, .035, .004, 36), BLK, 0, 0, .012, PI / 2); for (let i = -2; i <= 2; i++) put(v0, new X.BoxGeometry(2 * Math.sqrt(.034 * .034 - Math.pow(i * .0125, 2)), .0022, .012), BLK, 0, i * .0125, .003, .35); put(v0, new X.SphereGeometry(.006, 14, 10), TR, 0, 0, -.003); }
    // Console, shifter and switches
    sheet(g, L2, 24, 40, (a, t) => { const z = lerp(.66, -.95, t), w = .115, k = (a - .5) * 2, e = Math.pow(Math.abs(k), 5), y = lerp(.615, .575, sm(0, .35, t)); return [k * w, y - .20 * e - .01 * k * k, z]; }); sheet(g, CARB, 12, 30, (a, t) => [(a - .5) * .15, lerp(.619, .5785, sm(0, .5, t)) + .001, lerp(.56, -.30, t)]);
    put(g, new X.ConeGeometry(.034, .07, 24, 1, true), L, .012, .612, .10); tube(g, MET, [[.012, .62, .10], [.012, .68, .095], [.012, .715, .085]], .006, 12, 12); put(g, new X.SphereGeometry(.021, 24, 18), std({ color: s.tr, roughness: .25 }), .012, .728, .082).scale.set(1, 1.12, 1);
    for (let i = 0; i < 4; i++) { const x = -.045 + i * .03; put(g, new X.CylinderGeometry(.005, .006, .008, 12), MET, x, .592, .30); tube(g, i ? MET : TR, [[x, .592, .30], [x, .612, .304]], .0024, 4, 8); }
    // Doors, pillars, roof. The roof parts stretch upward on the road, where the driver sits higher.
    const up = new X.Group(), upIn = new X.Group(); upIn.position.y = -.725; up.position.y = .725; up.add(upIn); g.add(up); g.userData.up = up;
    for (const sx of [-1, 1]) {
      sheet(g, L, 50, 26, (a, t) => { const z = lerp(1.0, -.95, a), y = lerp(.800 - .05 * sm(.55, 1, z), .30, t), b = .030 * sm(.02, .16, t) * (1 - sm(.30, .42, t)) + .055 * Math.exp(-Math.pow((t - .46) / .09, 2)) * sm(.62, .40, z); return [sx * (.768 - b), y, z]; }); sheet(g, L2, 40, 10, (a, t) => [sx * (.7365 - .004 * Math.sin(t * PI)), lerp(.755, .690, t), lerp(.62, -.8, a)]); sheet(g, TR, 40, 1, (a, t) => [sx * .7345, lerp(.688, .684, t), lerp(.62, -.8, a)]);
      tube(g, MET, [[sx * .715, .640, .42], [sx * .690, .655, .39], [sx * .690, .655, .22], [sx * .715, .640, .19]], .0075, 30, 12); put(g, new X.CylinderGeometry(.045, .045, .006, 32), BLK, sx * .744, .52, .55, 0, 0, PI / 2); put(g, new X.TorusGeometry(.046, .003, 8, 36), GUN, sx * .741, .52, .55, 0, PI / 2);
      const pil = tube(upIn, ALC, [[sx * .800, .725, .985], [sx * .775, .88, .66], [sx * .715, 1.045, .34], [sx * .625, 1.110, .06], [sx * .585, 1.12, -.4], [sx * .60, 1.08, -.95]], .0165, 60, 12); void pil;
      tube(g, GUN, [[sx * .70, .34, -.62], [sx * .69, .90, -.66], [sx * .55, 1.085, -.68], [0, 1.10, -.68]], .020, 40, 14);
    }
    sheet(upIn, ALC, 30, 16, (a, t) => { const x = lerp(-.62, .62, a), z = lerp(.075, -1.0, t); return [x, 1.128 - .045 * Math.pow(Math.abs(x) / .62, 3) - .012 * sm(.05, 0, t), z]; }); tube(upIn, ALC, [[-.61, 1.092, .07], [-.3, 1.118, .095], [0, 1.124, .10], [.3, 1.118, .095], [.61, 1.092, .07]], .017, 40, 12);
    // Scuttle: closes the body where it is cut away ahead of the dash, following that car's own bonnet line.
    { const gc = window.CARLAB && CARLAB.geoCache[id]; if (gc) { const pr = new X.Mesh(gc.body, new X.MeshBasicMaterial({ side: X.DoubleSide })), rc = new X.Raycaster(), top = []; for (let i = 0; i <= 48; i++) { const x = lerp(-1.02, 1.02, i / 48); rc.set(new V3(x, 3, .992), new V3(0, -1, 0)); const h = rc.intersectObject(pr)[0]; if (h) top.push([x, h.point.y - .003 - seatUp(id)]); } const pos = [], idx = []; top.forEach(([x, y], i) => { pos.push(x, y, .988, x, .30, .988); if (i) { const o = i * 2; idx.push(o - 2, o - 1, o, o, o - 1, o + 1); } }); const q1 = new X.BufferGeometry(); q1.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); q1.setIndex(idx); q1.computeVertexNormals(); put(g, q1, new X.MeshStandardMaterial({ color: 0x1b1c20, roughness: .85, envMapIntensity: .45, side: X.DoubleSide })); } }
    // Floor, bulkhead, pedals, column
    put(g, new X.BoxGeometry(1.72, .05, 2.2), ALC, 0, .285, -.05); put(g, new X.BoxGeometry(1.5, .85, .03), ALC, 0, .70, -1.06); for (const [dx, w] of [[.10, .055], [0, .07], [-.09, .05]]) put(g, rbox(w, .10, .008, .004), MET, ex + dx, .40, .86, -.5); put(g, new X.CylinderGeometry(.04, .055, .20, 24), BLK, ex, .690, .52, PI / 2 - .36);
    for (const sx of [-1, 1]) tube(g, BLK, [[ex + sx * .03, .722, .452], [ex + sx * .10, .728, .445], [ex + sx * .135, .736, .440]], .0055, 14, 10);
    // Seats
    for (const x of [ex, -ex]) { sheet(g, SEAT, 26, 40, (a, t) => { const k = (a - .5) * 2, b = Math.pow(Math.abs(k), 3), z = t < .5 ? lerp(-.22, -.70, t * 2) : lerp(-.70, -.93, (t - .5) * 2), y = t < .5 ? lerp(.43, .39, t * 2) : lerp(.39, 1.02, (t - .5) * 2); return [x + k * (.24 - .05 * sm(.8, 1, t)), y + (t < .5 ? .075 * b : 0), z + (t >= .5 ? .11 * b * (1 - sm(.85, 1, t)) : 0)]; }); for (const k of [-.055, .055]) sheet(g, TR, 2, 16, (a, t) => [x + k + (a - .5) * .045, lerp(.55, 1.0, t), lerp(-.755, -.915, t)]); }
    g.traverse((o) => { o.castShadow = false; o.receiveShadow = false; if (o.isMesh) o.frustumCulled = false; }); g.visible = false; g.position.y = seatUp(id); car.add(g); return g;
  }
  // The scanned car has its own cabin and the others hide their roof; both need the shell cut away inside.
  // Trim outside the doors (the arm of a door mirror) would hang in the air once the door skin is gone, so it goes too,
  // on this car only and only while the driver looks out from inside.
  const armless = (m) => { const c = m.clone(); c.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCq;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCq=position;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCq;').replace('void main() {', 'void main() {\nif(abs(vCq.x)>.7&&vCq.y>.62&&vCq.z<1.05&&vCq.z>-1.3)discard;'); }; c.customProgramCacheKey = () => 'armless'; return c; };
  function arms(b, on) { b.traverse((o) => { if (!o.isMesh || !o.material || Array.isArray(o.material) || o.userData.roof) return; if (on) { if (o.material.name || o.material.transparent || o.userData.m0 || o.material.onBeforeCompile !== X.Material.prototype.onBeforeCompile) return; o.userData.m0 = o.material; o.material = o.userData.m1 && o.userData.m1.from === o.material ? o.userData.m1.mat : (o.userData.m1 = { from: o.material, mat: armless(o.material) }).mat; } else if (o.userData.m0) { o.material = o.userData.m0; o.userData.m0 = null; } }); }
  function cutaway(m) { if (m.userData.cp) return; m.userData.cp = 1; m.onBeforeCompile = (sh) => { sh.uniforms.uCp = { value: 0 }; m.userData.u = sh.uniforms.uCp; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCz=position.z;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCp;varying float vCz;').replace('void main() {', 'void main() {\nif(uCp>.5&&vCz<.984&&vCz>-1.3)discard;'); }; m.needsUpdate = true; }

  // ------------------------------------------------------------------ every frame
  const INT = {}; let lastW = null, WF = null, held = null, cur = null, fr = 0; const tp = new V3(), te = new V3(), td = new V3(), UP1 = new V3(0, 1, 0);
  window.handsUpdate = () => {
    const ins = !!Q('inside', false), gar = !!Q('garage', false), on = ins || (gar && Q('view2', 0) === 4), id = curCar, s = ST[id] || ST.auron, scan = id === 'concept';
    if (bodyM && bodyM.userData.rin !== on) { bodyM.userData.rin = on; if (!scan) arms(bodyM, on); bodyM.children.forEach((o) => { if (o.userData && o.userData.roof) o.visible = !on; }); }
    nitroFx(); mirrorFx(ins && !gar); if (!wheel) return;
    if (!scan && !INT[id] && on) INT[id] = buildCabin(s, id); for (const k in INT) { INT[k].visible = on && k === id; INT[k].userData.up.scale.y = gar ? 1 : 1.5; }
    if (bodyM && !scan) bodyM.traverse((o) => { if (o.isMesh && o.material && o.material.name === 'Paint 1') { cutaway(o.material); if (o.material.userData.u) o.material.userData.u.value = on ? 1 : 0; } });
    if (wheel !== lastW) { lastW = wheel; while (wheel.children.length) wheel.remove(wheel.children[0]); if (scan) { eye.set(0, 1.066, .16); wheel.position.set(0, .845, .60); } else { eye.set(...EYE); wheel.position.set(...WH); eye.y += seatUp(id); wheel.position.y += seatUp(id); } WF = buildWheel(s); wheel.add(WF); held = null; }
    WF.visible = on || (!Q('run', false) && gar === false); if (held !== D3.dressed || !cur) { if (cur) { if (cur.G.parent) cur.G.parent.remove(cur.G); cur.slv.forEach((o) => car.remove(o)); } held = D3.dressed; cur = rig(D3.me.sel); }
    if (cur.G.parent !== WF) WF.add(cur.G); cur.slv.forEach((o) => { if (o.parent !== car) car.add(o); o.visible = on; }); cur.G.visible = on; if (!on) return;
    car.updateMatrixWorld(true);
    cur.hands.forEach((h, i) => { h.userData.W.getWorldPosition(tp); car.worldToLocal(tp); const sx = h.userData.sx; te.set(eye.x - sx * (scan ? .25 : .36), eye.y - .43, eye.z - .02); td.subVectors(tp, te); const len = td.length(); td.divideScalar(len); tp.addScaledVector(td, .022); const o = cur.slv[i]; o.position.copy(tp); o.quaternion.setFromUnitVectors(UP1, td.negate()); o.scale.set(sx, len + .05, 1); });
    const d = tele(), fl = d.f > .93 && (performance.now() / 70 | 0) % 2; WF.userData.leds.forEach((m, i) => { m.emissiveIntensity = !fl && (i + 1) / 9 <= (d.f - .45) / .5 ? 2.2 : 0; });
    fr++; if (fr % 3 === 0) { drawCluster(d, s.scr); if (s.wh !== 'round') drawWheelScreen(d, s.scr); } if (fr % 9 === 1) drawMapScreen(s.scr);
  };

  // The driver's head: eyes lead the car into a bend, the neck loads up in corners and under braking.
  const HD = { yaw: 0, roll: 0, pit: 0, sx: 0, sy: 0, nx: 0 }; let tl = performance.now(); const fovL = [73, 75, 77, 79], aim = new V3();
  window.headCam = () => {
    const now = performance.now(), dt = Math.min(.1, (now - tl) / 1000); tl = now; const k = 1 - Math.exp(-5 * dt), st = Q('steer', 0), v0 = Math.abs(Q('v', 0)), lat = clamp(Q('latA', 0) / 14, -1, 1), a = clamp(Q('ax', 0) / 12, -1, 1);
    // On the road the driver sits up: the dash drops out of the way and the road just ahead of the bonnet comes into view.
    const LIFT = curCar === 'concept' ? .135 : .15; cam.position.set(eye.x, eye.y + LIFT, eye.z + .05).applyMatrix4(car.matrixWorld); aim.set(eye.x * .5, eye.y + LIFT - 1.2, eye.z + 12).applyMatrix4(car.matrixWorld); cam.lookAt(aim);
    HD.yaw += (clamp(st, -1, 1) * .30 * Math.min(1, v0 / 14) - HD.yaw) * k; HD.roll += (st * Math.min(1, v0 / 40) * .075 - HD.roll) * k; HD.pit += (a * .028 - HD.pit) * k; HD.sx += (-st * Math.min(1, v0 / 30) * 26 + lat * 0 - HD.sx) * k * .8; HD.sy += (a * 12 - HD.sy) * k * .8;
    const t = now / 1000, b = Math.min(1, v0 / 70), bump = Q('shake', 0) + Math.max(0, b - .45) * .10; cam.rotateY(HD.yaw); cam.rotateX(HD.pit + (Math.sin(t * 41) + Math.sin(t * 27.3)) * .0007 * b + bump * .02 * Math.sin(t * 60)); cam.rotateZ(HD.roll + Math.sin(t * 33) * .0008 * b);
    cam.fov = Math.min(97, fovL[D3.me.lvl] + v0 * .24); cam.updateProjectionMatrix();
  };

  // ------------------------------------------------------------------ helmet opening and visor display
  const stage = $('stage'), css = document.createElement('style'); css.textContent = `
#hrim,#hvis{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none}
body.visor #hrim,body.visor #hvis{display:block}
body.visor #coCard{background:linear-gradient(180deg,rgba(6,26,38,.62),rgba(4,14,24,.74));border:1px solid var(--vis);box-shadow:0 0 22px -4px var(--vis),inset 0 0 26px -12px var(--vis);transform:perspective(700px) rotateY(-11deg);top:18%;right:calc(9% + var(--r))}
body.visor #coCard button{border-color:var(--vis)}
body.visor .vhide{display:none!important}
#vbtn{position:absolute;top:calc(var(--pzt,120px) + var(--t));left:calc(118px + var(--l));height:44px;padding:0 14px;border-radius:10px;display:none}body.visor.touchui #vbtn{display:block}`; document.head.appendChild(css);
  const mk = (id) => { const c = document.createElement('canvas'); c.id = id; stage.insertBefore(c, $('cl')); return c; }, rimC = mk('hrim'), visC = mk('hvis'), rx = rimC.getContext('2d'), vx = visC.getContext('2d');
  let size = '', W = 0, H = 0, dpr = 1, mode = 0, on = false, t0 = 0, lastD = 0; try { mode = +(localStorage.getItem('apex-visor') || 0) % 3 || 0; } catch (e) {}
  const MODES = ['Full', 'Speed only', 'Off'];
  const setMode = (m) => { mode = m % 3; t0 = performance.now(); try { localStorage.setItem('apex-visor', mode); } catch (e) {} };
  const vb = document.createElement('button'); vb.id = 'vbtn'; vb.textContent = 'Visor'; vb.onclick = () => setMode(mode + 1); stage.appendChild(vb);
  addEventListener('keydown', (e) => { if ((e.key === 'h' || e.key === 'H') && on && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName || '')) setMode(mode + 1); });

  // The opening: padded lining, rubber seal, and the curve of the nose piece at the bottom.
  function drawRim() {
    const x = rx; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); const m = Math.min(W, H * 2), sx = Math.max(10, W * .5 - m * .485), top = H * .055, bot = H * .965, l = sx, r = W - sx, cx = W / 2;
    const hole = (g, keep) => { if (!keep) x.beginPath(); x.moveTo(l + g + W * .055, top + g + H * .02); x.bezierCurveTo(cx - W * .22, top + g - H * .022, cx + W * .22, top + g - H * .022, r - g - W * .055, top + g + H * .02); x.bezierCurveTo(r - g - W * .008, top + g + H * .06, r - g, H * .30, r - g, H * .46); x.bezierCurveTo(r - g, H * .74, r - g - W * .035, bot - g - H * .05, r - g - W * .12, bot - g); x.bezierCurveTo(cx + W * .24, bot - g + H * .055, cx + W * .13, bot - g + H * .03, cx + W * .075, bot - g - H * .015); x.bezierCurveTo(cx + W * .035, bot - g - H * .062, cx - W * .035, bot - g - H * .062, cx - W * .075, bot - g - H * .015); x.bezierCurveTo(cx - W * .13, bot - g + H * .03, cx - W * .24, bot - g + H * .055, l + g + W * .12, bot - g); x.bezierCurveTo(l + g + W * .035, bot - g - H * .05, l + g, H * .74, l + g, H * .46); x.bezierCurveTo(l + g, H * .30, l + g + W * .008, top + g + H * .06, l + g + W * .055, top + g + H * .02); x.closePath(); };
    const ring = () => { x.fillStyle = '#070809'; x.beginPath(); x.rect(-20, -20, W + 40, H + 40); }; x.save();
    // soft shadow onto the visor, then the solid lining
    x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = H * .05 * dpr; ring(); hole(0, 1); x.fill('evenodd'); x.shadowBlur = 0; ring(); hole(0, 1); x.fill('evenodd'); x.clip('evenodd');
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#171819'); g.addColorStop(.12, '#0c0d0e'); g.addColorStop(.6, '#090a0b'); g.addColorStop(1, '#191a1b'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.globalAlpha = .10; x.strokeStyle = '#b1b2b4'; x.lineWidth = 1; for (let i = -H; i < W; i += 5) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H, H); x.stroke(); x.beginPath(); x.moveTo(i + H, 0); x.lineTo(i, H); x.stroke(); } x.globalAlpha = 1; x.restore();
    for (const [gr, w, c] of [[-5, 11, '#030303'], [-2.5, 2, 'rgba(150,162,176,.30)'], [-9, 1.2, 'rgba(255,255,255,.10)']]) { hole(gr); x.strokeStyle = c; x.lineWidth = w; x.stroke(); }
    // tint band and a faint curved reflection
    hole(0); x.save(); x.clip(); const b = x.createLinearGradient(0, top, 0, top + H * .15); b.addColorStop(0, 'rgba(8,20,34,.66)'); b.addColorStop(1, 'rgba(8,20,34,0)'); x.fillStyle = b; x.fillRect(0, 0, W, H * .3); const f = x.createLinearGradient(l, 0, l + W * .2, H * .25); f.addColorStop(0, 'rgba(170,215,255,.10)'); f.addColorStop(1, 'rgba(170,215,255,0)'); x.fillStyle = f; x.beginPath(); x.ellipse(l + W * .07, H * .42, W * .035, H * .34, .12, 0, 7); x.fill(); x.restore();
  }

  const nextTurn = () => (window.realism ? window.realism.nextTurn() : null);
  // Distance to the next bend against the distance needed to slow for it.
  const brakeFor = (t, v0) => { if (!t) return 0; const vt = t.sharp ? 24 : 40, need = Math.max(0, (v0 * v0 - vt * vt) / 24); return need > 0 ? clamp(1.35 - t.m / need, 0, 1) : 0; };
  let turn = null, turnT = 0; const pj = new V3();
  function drawVisor(now) {
    const x = vx, L = D3.me.lvl, c = D3.glow, d = tele(), AR = window.arena, ar = AR && AR.on, me = ar && AR.F[0]; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); if (mode === 2) return;
    const s = Math.min(W / 1180, H / 620) * (W < 760 ? 1.12 : 1), boot = clamp((now - t0) / 1100, 0, 1), show = (k) => { const a = clamp(boot * 2.6 - k, 0, 1); return a >= 1 ? 1 : a * (.45 + .55 * Math.abs(Math.sin(now / 23 + k * 9))); };
    const ink = (a = 1) => { x.globalAlpha = a; x.fillStyle = x.strokeStyle = c; }, txt = (t, px, py, sz, w = 700, al = 'left', a = 1, col0) => { x.globalAlpha = a; x.fillStyle = col0 || c; x.textAlign = al; x.font = F(w, sz, 1); x.fillText(t, px, py); };
    const at = (px, py, sk, k, f) => { x.save(); x.translate(px + HD.sx * s, py + HD.sy * s); x.transform(1, sk, 0, 1, 0, 0); x.scale(s, s); x.shadowColor = c; x.shadowBlur = 10 * dpr; const a = show(k); if (a > 0) { x.filter = 'none'; x.globalAlpha = a; f(a); } x.restore(); };
    const edge = Math.max(10, W * .5 - Math.min(W, H * 2) * .485), lx = edge + W * .055, rx0 = W - edge - W * .055, hot = d.f > .9, blink = (now / 90 | 0) % 2;
    const glass = (px, py, w, h) => { x.save(); x.globalAlpha = .62 * show(0); x.translate(px + HD.sx * s, py + HD.sy * s); x.scale(w * s, h * s); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(2,10,18,.95)'); g.addColorStop(.55, 'rgba(2,10,18,.72)'); g.addColorStop(1, 'rgba(2,10,18,0)'); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); };
    glass(lx + 140 * s, H * .155 + 118 * s, 225, L >= 1 ? 178 : 125); glass(W / 2, H * .088 + 24 * s, 230, 62); if (mode === 0 && (L >= 2 || ar)) glass(rx0 - 92 * s, H * .165 + 88 * s, 175, 145);
    // left: gear, speed and the rev arc
    at(lx, H * .155, .085, 0, (a) => {
      x.lineCap = 'butt'; const cx = 74, cy = 82, r = 66, a0 = PI * .72, sw = PI * 1.3; ink(a * .22); x.lineWidth = 9; x.beginPath(); x.arc(cx, cy, r, a0, a0 + sw); x.stroke(); ink(a); if (hot) x.strokeStyle = blink ? '#ff4a3a' : '#ffb0a0'; x.setLineDash([5, 2.4]); x.beginPath(); x.arc(cx, cy, r, a0, a0 + sw * d.f); x.stroke(); x.setLineDash([]); x.strokeStyle = '#ff4a3a'; x.globalAlpha = a * .9; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, r + 8, a0 + sw * .88, a0 + sw); x.stroke();
      txt(d.gear, cx, cy + 27, 78, 800, 'center', a, hot ? '#ff6a58' : null); txt(d.kmh, 162, 84, 62, 800, 'left', a); txt('KM/H', 164, 106, 15, 700, 'left', a * .8); ink(a * .75); x.lineWidth = 1.5; x.beginPath(); x.moveTo(20, 158); x.lineTo(160, 158); x.lineTo(178, 140); x.lineTo(282, 140); x.stroke(); txt((d.rpm / 1000).toFixed(1) + ' x1000', 164, 130, 13, 600, 'left', a * .8);
      if (L >= 1) { for (const [i, n, f, w] of [[0, 'NITRO', d.nit, d.nit < .08], [1, 'TYRES', clamp((d.tmp - 30) / 100, 0, 1), d.tmp > 112]]) { const y = 178 + i * 24; txt(n, 20, y + 8, 12, 700, 'left', a * .85); ink(a * .2); x.fillRect(76, y - 2, 150, 9); ink(a); if (w) x.fillStyle = '#ff5a48'; x.fillRect(76, y - 2, 150 * f, 9); txt(i ? d.tmp + '°' : Math.round(d.nit * 100) + '%', 234, y + 8, 12, 700, 'left', a * .85); } }
    });
    // top: shift lights over position, lap and time
    at(W / 2, H * .088, 0, .3, (a) => { const n = 15; for (let i = 0; i < n; i++) { const q = i / n, lit = q < (d.f - .5) / .44 && !(d.f > .95 && blink), k = i - (n - 1) / 2; x.globalAlpha = a * (lit ? 1 : .18); x.fillStyle = x.shadowColor = lit ? (q > .8 ? '#ff4030' : q > .55 ? '#ffb52e' : c) : c; x.beginPath(); const px = k * 21, py = k * k * .16; x.moveTo(px - 8, py); x.lineTo(px + 6, py); x.lineTo(px + 8, py + 8); x.lineTo(px - 6, py + 8); x.fill(); } x.shadowColor = c; if (mode === 0 && !ar && (Q('LAPS', 2) > 90 || !Q('LAPS', 2))) txt(clock(Q('time', 0)), 0, 46, 24, 700, 'center', a); else if (mode === 0 && !ar) { txt(`P${Q('rank()', 1)}`, -118, 48, 34, 800, 'center', a); txt(`/${Q('bots', []).length + 1}`, -92, 48, 15, 700, 'left', a * .7); txt(`LAP ${lapNow()}/${Q('LAPS', 2)}`, 0, 38, 17, 700, 'center', a); ink(a * .25); x.fillRect(-46, 46, 92, 4); ink(a); x.fillRect(-46, 46, 92 * clamp((Q('prog', 0) / Q('N', 700)) % 1, 0, 1), 4); txt(clock(Q('time', 0)), 118, 46, 22, 700, 'center', a); } });
    if (mode === 1) return;
    if (now - turnT > 250) { turnT = now; turn = ar ? null : nextTurn(); }
    // next corner, and the brake marker on the best visor
    if (L >= 1 && turn && !ar) { const near = clamp(1.2 - turn.m / 320, .35, 1), q = turn.dir, hotB = L >= 3 ? brakeFor(turn, Math.abs(d.v)) : 0; at(W / 2 + q * W * .165, H * .265, q * .03, .5, (a) => { const n = turn.sharp ? 3 : 2; for (let i = 0; i < n; i++) { ink(a * near * (.35 + .65 * Math.max(0, Math.sin(now / 130 - i * .9)))); if (hotB > .4) x.strokeStyle = '#ff5a48'; x.lineWidth = 6; x.lineJoin = 'miter'; x.beginPath(); const px = q * i * 20; x.moveTo(px - q * 7, -16); x.lineTo(px + q * 7, 0); x.lineTo(px - q * 7, 16); x.stroke(); } txt(turn.m + ' m', q * 14, 42, 18, 700, 'center', a * near); if (hotB > .4) txt('BRAKE', q * 14, 66, 21, 800, 'center', a * (blink ? 1 : .55), '#ff5a48'); }); }
    // right: live map with every rival, and the gaps
    if (L >= 2 && !ar) at(rx0, H * .165, -.085, .7, (a) => { x.save(); x.translate(-92, 66); drawLap(x, 160, 118, [[c + '30', 3], [c, .55]], 4.6, '#fff', '#ff5a48'); x.restore(); const all = Q('bots', []).map((b, i) => ({ p: b.p, n: (Q('names', [])[i] || b.name || 'RIVAL') })).sort((m, n) => n.p - m.p), my = Q('prog', 0), v1 = Math.max(12, Math.abs(d.v)), st = Q('len', 1) / Q('N', 700), up = all.filter((o) => o.p > my).pop(), dn = all.find((o) => o.p <= my); [[up, '▲', '+'], [dn, '▼', '-']].forEach(([o, ic, sg], i) => { if (o) { const y = 160 + i * 24; txt(ic, -182, y, 13, 700, 'left', a * .85); txt(String(o.n).toUpperCase().slice(0, 11), -164, y, 14, 700, 'left', a); txt(sg + Math.min(99, Math.abs(o.p - my) * st / v1).toFixed(1), 0, y, 15, 700, 'right', a, i && Math.abs(o.p - my) * st / v1 < .8 ? '#ff7a68' : null); } }); });
    if (ar && me) at(rx0, H * .20, -.085, .7, (a) => { txt('ARMOUR', -180, 0, 13, 700, 'left', a * .8); ink(a * .2); x.fillRect(-180, 8, 180, 12); ink(a); if (me.hp < 35) x.fillStyle = '#ff5a48'; x.fillRect(-180, 8, 180 * clamp(me.hp / 100, 0, 1), 12); txt('SKILL', -180, 44, 13, 700, 'left', a * .8); ink(a * .2); x.fillRect(-180, 52, 180, 8); ink(a * (me.sk >= 1 && blink ? .5 : 1)); x.fillRect(-180, 52, 180 * clamp(me.sk, 0, 1), 8); txt(me.w ? `${String(me.w).toUpperCase()}${me.ammo > 1 ? ' x' + me.ammo : ''}` : 'NO WEAPON', -180, 88, 18, 800, 'left', a * (me.w ? 1 : .5)); });
    // the oracle: brackets on the car ahead (or your arena target) and warnings beside you
    if (L >= 3) {
      const cars = ar ? AR.F.filter((f) => !f.me && f.alive && !(f.side && f.side === me.side)).map((f) => ({ g: f.g, n: f.name, hp: f.hp })) : Q('bots', []).map((b, i) => ({ g: b.g, n: Q('names', [])[i] || b.name || 'RIVAL' })), hx = Q('h', 0), px = Q('x', 0), pz = Q('z', 0); let best = null, side = [0, 0];
      for (const o of cars) { const dx = o.g.position.x - px, dz = o.g.position.z - pz, f = dx * Math.sin(hx) + dz * Math.cos(hx), l = dx * Math.cos(hx) - dz * Math.sin(hx), q = Math.hypot(dx, dz); if (q < 9 && Math.abs(f) < 6.5 && Math.abs(l) > 1) side[l > 0 ? 0 : 1] = 1; if (f > 4 && q < 160 && Math.abs(l) < f * .7 && (!best || q < best.q)) best = { o, q }; }
      if (best) { pj.copy(best.o.g.position); pj.y += .7; const e = pj.clone().project(cam); if (e.z < 1 && Math.abs(e.x) < .9 && Math.abs(e.y) < .9) { const bx = (e.x + 1) / 2 * W, by = (1 - e.y) / 2 * H, r = clamp(H * 1.35 / best.q, 16, H * .2), k = r * .35; x.save(); x.shadowColor = c; x.shadowBlur = 8 * dpr; ink(show(.9)); if (ar) x.strokeStyle = '#ff5a48'; x.lineWidth = 2.2 * s; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { x.beginPath(); x.moveTo(bx + i * r, by + j * (r * .62 - k)); x.lineTo(bx + i * r, by + j * r * .62); x.lineTo(bx + i * (r - k), by + j * r * .62); x.stroke(); } txt(`${best.q | 0} m`, bx, by + r * .62 + 17 * s, 13 * s, 700, 'center', show(.9)); if (best.o.hp != null) { x.fillStyle = '#ff5a48'; x.fillRect(bx - r, by - r * .62 - 9 * s, 2 * r * clamp(best.o.hp / 100, 0, 1), 4 * s); } x.restore(); } }
      side.forEach((q, i) => { if (!q) return; const sg = i ? 1 : -1, ex = W / 2 + sg * (Math.min(W, H * 2) * .5 - W * .045); x.save(); x.shadowColor = '#ff5a48'; x.shadowBlur = 16 * dpr; x.globalAlpha = .6 + .4 * Math.sin(now / 60); x.strokeStyle = '#ff5a48'; x.lineWidth = 6 * s; x.lineCap = 'round'; x.beginPath(); x.ellipse(ex - sg * W * .05, H * .47, W * .05, H * .22, 0, sg > 0 ? -.8 : PI - .8, sg > 0 ? .8 : PI + .8); x.stroke(); x.restore(); });
    }
  }
  const HIDE = []; // the outside view's own read-outs, switched off while the visor shows the same thing
  function tick(now) {
    requestAnimationFrame(tick); const m = $('m'), menu = m && m.style.display !== 'none' && getComputedStyle(m).display !== 'none', want = !!Q('inside', false) && !Q('garage', false) && !menu;
    if (want !== on) { on = want; t0 = now; document.body.classList.toggle('visor', on); if (on) document.body.style.setProperty('--vis', D3.glow); if (!HIDE.length && typeof hud !== 'undefined') HIDE.push(hud); } if (!on) return;
    for (const e of HIDE) e.classList.toggle('vhide', mode === 0); if (typeof map2 !== 'undefined') map2.classList.toggle('vhide', mode === 0 && D3.me.lvl >= 2); 
    const q = stage.clientWidth + 'x' + stage.clientHeight; if (q !== size) { size = q; W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(1.5, devicePixelRatio || 1); for (const c of [rimC, visC]) { c.width = W * dpr; c.height = H * dpr; } drawRim(); }
    rimC.style.transform = `translate(${(HD.sx * -.25).toFixed(1)}px,${(HD.sy * -.25).toFixed(1)}px) scale(1.03)`; if (now - lastD > 30) { lastD = now; drawVisor(now); }
  }
  requestAnimationFrame(tick);
  // The mirrors show the car from outside: put the roof and skin back and take the cabin away for that one picture.
  const whole = (w) => {
    if (!bodyM) return; const id = curCar; bodyM.children.forEach((o) => { if (o.userData && o.userData.roof) o.visible = w; }); if (INT[id]) INT[id].visible = !w; if (WF) WF.visible = !w; if (cur) cur.slv.forEach((o) => { o.visible = !w; });
    if (id !== 'concept') { if (!whole.l || whole.b !== bodyM) { whole.b = bodyM; whole.l = []; bodyM.traverse((o) => { if (o.isMesh && o.material && o.material.name === 'Paint 1') whole.l.push(o); }); } whole.l.forEach((o) => { const q = o.material.userData.u; if (q) q.value = w ? 0 : 1; }); }
  };
  window.COCKPIT = { whole, ST, setMode, MODES, get mode() { return mode; } };
})();
