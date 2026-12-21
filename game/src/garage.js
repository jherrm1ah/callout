/* The garage: a detailing studio at night. Hexagon ceiling lights, a polished floor with a true mirror
   reflection, a glazed front onto the city, a workshop wall, a tyre wall and a car on the lift.
   Runs after index.html (uses S, R, cam, car, room, sun, hemi, sky, gfx, tm, lscr, gtab, view2, spin, idle, drag, glass)
   and before locker.js, which wraps garageCam again for the Drivers screen.
   Light on the walls and floor is painted into their textures, so the room costs almost nothing to light.
   While the garage is drawn, the track 200 m below is hidden and the garage has its own reflections: both are set
   and put back around each render, so nothing leaks into a race. */
(function () {
  if (typeof THREE === 'undefined' || typeof garageCam !== 'function' || typeof room === 'undefined') return;
  const X = THREE, Y = 200, W = 12, D = 10.5, H = 5.3, PI = Math.PI;
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; t.anisotropy = 8; return t; };
  const basic = (o) => new X.MeshBasicMaterial(o), std = (c, r, m, o) => new X.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const speck = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = rnd() < .5 ? `rgba(0,0,0,${a * rnd()})` : `rgba(255,255,255,${a * .6 * rnd()})`; const s = 1 + rnd() * 2.5; g.fillRect(rnd() * w, rnd() * h, s, s); } };
  const pool = (g, x, y, rx, ry, col, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(.55, `rgba(${col},${a * .42})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };

  // ---- merged geometry: one mesh per material ---------------------------------------------
  const MAT = {
    steel: std(0x8d9299, .32, .9), dark: std(0x17191d, .45, .6), red: std(0x8f0f14, .28, .35), rubber: std(0x0b0b0c, .85, 0), wood: std(0x6b4a2c, .55, 0), rim: std(0xb4b8be, .25, .9), yellow: std(0xc79a10, .4, .3), grey: std(0x3d4148, .5, .4),
    lamp: basic({ color: 0xffffff, toneMapped: false }), cool: basic({ color: 0xcfe4ff, toneMapped: false }), amber: basic({ color: 0xff8a2a, toneMapped: false }), blue: basic({ color: 0x39c8ff, toneMapped: false })
  };
  const bins = {}, V = new X.Vector3(), N3 = new X.Matrix3();
  function put(k, g, x, y, z, ry, rz) {
    const m = new X.Matrix4().makeRotationFromEuler(new X.Euler(0, ry || 0, rz || 0, 'YXZ')).setPosition(x, Y + y, z), q = g.index ? g.toNonIndexed() : g, b = bins[k] = bins[k] || { p: [], n: [] }, P = q.attributes.position, N = q.attributes.normal; N3.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i).applyMatrix4(m); b.p.push(V.x, V.y, V.z); V.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); b.n.push(V.x, V.y, V.z); }
  }
  const box = (k, w, h, d, x, y, z, ry, rz) => put(k, new X.BoxGeometry(w, h, d), x, y, z, ry, rz), tube = (k, r, h, x, y, z, n) => put(k, new X.CylinderGeometry(r, r, h, n || 16), x, y, z);
  const panel = (mat, w, h, x, y, z, ry) => { const o = new X.Mesh(new X.PlaneGeometry(w, h), mat); o.position.set(x, Y + y, z); o.rotation.y = ry || 0; room.add(o); return o; };
  const blobs = []; // soft shadows painted on the floor: x, z, half width, half depth, strength

  // ---- ceiling: hexagon lights ------------------------------------------------------------
  function hexes(add) { // unique edges of a honeycomb above the car
    const s = .98, seen = new Set();
    for (let c = -3; c <= 3; c++) for (let r = -2; r <= 2; r++) {
      const cx = c * s * 1.5, cz = (r + (c & 1 ? .5 : 0)) * s * Math.sqrt(3);
      for (let i = 0; i < 6; i++) { const a = i * PI / 3, b = a + PI / 3, x0 = cx + s * Math.cos(a), z0 = cz + s * Math.sin(a), x1 = cx + s * Math.cos(b), z1 = cz + s * Math.sin(b), k = Math.round((x0 + x1) * 50) + ',' + Math.round((z0 + z1) * 50); if (seen.has(k)) continue; seen.add(k); add((x0 + x1) / 2, (z0 + z1) / 2, s, -Math.atan2(z1 - z0, x1 - x0)); }
    }
  }
  // ---- wheels and tyres for the racks -----------------------------------------------------
  const tyre = new X.TorusGeometry(.265, .095, 10, 28), hub = new X.CylinderGeometry(.19, .19, .10, 24).rotateX(PI / 2), spoke = new X.BoxGeometry(.035, .34, .13);
  const wheelAt = (x, y, z, ry) => { put('rubber', tyre, x, y, z, ry); put('dark', hub, x, y, z, ry); for (let i = 0; i < 5; i++) put('rim', spoke, x, y, z, ry, i * PI / 5); };

  function build() {
    for (const o of [...room.children]) room.remove(o);
    hexes((x, z, s, ry) => { box('lamp', s * .93, .035, .05, x, H - .32, z, ry); box('dark', s, .05, .08, x, H - .28, z, ry); });
    for (const x of [-9.4, 9.4]) for (const z of [-6, 0, 6]) { box('cool', .09, .04, 3.6, x, H - .5, z); box('dark', .16, .07, 3.8, x, H - .45, z); }
    for (let z = -9; z <= 9; z += 3) { box('dark', W * 2, .26, .12, 0, H - .13, z); } for (const x of [-7.2, 7.2]) { box('grey', .5, .34, D * 2, x, H - .2, 0); } tube('steel', .05, .3, 0, H, 0);

    // ---- back wall (-z): dark panels, the sign, the tool line
    const back = canvas(2048, 460, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2a2c31'); q.addColorStop(.6, '#1d1f23'); q.addColorStop(1, '#121316'); g.fillStyle = q; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, .10);
      for (let x = 0; x <= w; x += 204.8) { g.fillStyle = '#08090b'; g.fillRect(x - 2, 0, 4, h); g.fillStyle = '#ffffff10'; g.fillRect(x + 2, 0, 1.5, h); } g.fillStyle = '#08090b'; g.fillRect(0, 232, w, 4);
      for (let x = 102; x < w; x += 204.8) pool(g, x, 0, 120, 330, '255,240,215', .30); pool(g, w / 2, 130, 620, 200, '255,120,40', .30);
    }); panel(basic({ map: back }), W * 2, H, 0, H / 2, -D);
    const sign = canvas(1024, 220, (g, w, h) => { g.font = 'italic 900 150px "Arial Black",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const [b, c, l] of [[46, '#ff5a10', 6], [18, '#ff7a22', 6], [0, '#fff0dc', 5]]) { g.shadowBlur = b; g.shadowColor = '#ff6a14'; g.strokeStyle = c; g.lineWidth = l; g.strokeText('APEX RUN', w / 2, h / 2, w - 90); } });
    panel(basic({ map: sign, transparent: true, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false }), 7.4, 1.6, 0, 3.55, -D + .08);
    for (const x of [-4.6, 4.6]) { box('amber', .05, 2.4, .05, x, 3.55, -D + .06); box('dark', .14, 2.6, .05, x, 3.55, -D + .03); }
    // tool chests and a wooden bench
    for (let i = 0; i < 6; i++) { const x = -4.4 + i * 1.76; box(i % 5 ? 'dark' : 'red', 1.7, .86, .7, x, .52, -D + .45); for (let k = 0; k < 4; k++) { box('grey', 1.6, .17, .02, x, .20 + k * .205, -D + .81); box('steel', 1.2, .022, .03, x, .265 + k * .205, -D + .835); } }
    box('wood', 10.6, .06, .8, 0, .98, -D + .45); blobs.push([0, -D + .55, 5.9, .95, .85]);
    box('dark', 10.4, .62, .03, 0, 1.5, -D + .03); for (let i = 0; i < 30; i++) { const x = -5 + i * .345, l = .22 + .2 * rnd(); box(rnd() < .25 ? 'red' : 'rim', .045, l, .03, x, 1.72 - l / 2, -D + .07); if (i % 3) box('rim', .09, .05, .03, x, 1.73, -D + .07); }
    box('red', .5, .32, .3, -3.6, 1.17, -D + .45); box('dark', .55, .36, .05, 2.4, 1.25, -D + .5); box('blue', .5, .30, .01, 2.4, 1.25, -D + .53); for (let i = 0; i < 6; i++) tube(['red', 'yellow', 'steel', 'dark'][i % 4], .045, .2, 3.4 + i * .13, 1.11, -D + .4, 12);

    // ---- front (+z): glass wall over the city
    const city = canvas(2048, 700, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#060b18'); q.addColorStop(.55, '#16233f'); q.addColorStop(.8, '#4a3a4c'); q.addColorStop(1, '#8a5a3c'); g.fillStyle = q; g.fillRect(0, 0, w, h);
      for (let l = 0; l < 3; l++) for (let x = -20; x < w;) { const bw = 40 + rnd() * 80, bh = (200 + rnd() * 330) * (1 - l * .22), y = h - bh; g.fillStyle = ['#1a2740', '#101a2e', '#090f1c'][l]; g.fillRect(x, y, bw, bh); for (let yy = y + 8; yy < h - 6; yy += 11) for (let xx = x + 5; xx < x + bw - 6; xx += 9) if (rnd() < .28) { g.fillStyle = ['#ffd899', '#ffbe6e', '#cfe2ff', '#ffe9c4'][rnd() * 4 | 0]; g.globalAlpha = .25 + rnd() * .65; g.fillRect(xx, yy, 4, 5); } g.globalAlpha = 1; x += bw + rnd() * 26; }
      for (let i = 0; i < 90; i++) pool(g, rnd() * w, h - 10 - rnd() * 60, 9, 9, rnd() < .5 ? '255,170,80' : '255,80,60', .8);
    }); panel(basic({ map: city }), 52, 15, 0, 4.0, D + 13, PI);
    for (let x = -W; x <= W; x += 2.4) box('dark', .09, H, .16, x, H / 2, D); for (const y of [.08, 2.9, H - .1]) box('dark', W * 2, .12, .16, 0, y, D);
    panel(new X.MeshBasicMaterial({ color: 0x9fc4ff, transparent: true, opacity: .045, depthWrite: false }), W * 2, H, 0, H / 2, D - .02, PI);
    const ledge = basic({ color: 0x0a0c10 }); { const o = new X.Mesh(new X.PlaneGeometry(52, 13).rotateX(-PI / 2), ledge); o.position.set(0, Y - .3, D + 6.6); room.add(o); }

    // ---- left (-x): concrete, wheels on racks
    const conc = (f) => canvas(2048, 512, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#6d6a66'); q.addColorStop(.7, '#4b4946'); q.addColorStop(1, '#2b2a29'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) pool(g, rnd() * w, rnd() * h, 80 + rnd() * 220, 40 + rnd() * 120, rnd() < .5 ? '0,0,0' : '255,250,240', .07); speck(g, w, h, 14000, .13);
      g.fillStyle = '#0005'; for (let x = 0; x <= w; x += 256) g.fillRect(x - 1, 0, 3, h); g.fillRect(0, 250, w, 3); for (let x = 32; x < w; x += 64) for (const y of [40, 210, 300, 470]) if (((x - 32) / 64) % 4 === 0 || ((x - 32) / 64) % 4 === 3) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
      for (let x = 170; x < w; x += 340) pool(g, x, 20, 190, 380, '255,238,210', .26); if (f) f(g, w, h);
    });
    panel(basic({ map: conc((g, w, h) => { g.font = 'italic 900 250px "Arial Black",Arial,sans-serif'; g.fillStyle = '#e8761f'; g.globalAlpha = .85; g.fillText('01', 1560, 300); g.globalAlpha = 1; }) }), D * 2, H, -W, H / 2, 0, PI / 2);
    for (const y of [.75, 1.6, 2.45]) { for (const q of [-.18, .18]) box('steel', .05, .05, 7.2, -W + .42 + q, y - .33, -3.4); for (let i = 0; i < 9; i++) if (rnd() > .1) wheelAt(-W + .42, y, -6.6 + i * .8, PI / 2); } for (const z of [-7, -3.4, .2]) for (const q of [.12, .74]) box('dark', .06, 2.9, .06, -W + q, 1.45, z); blobs.push([-W + .5, -3.4, 1.0, 4.1, .8]);
    for (const [x, z, n] of [[-W + .9, 2.2, 4], [-W + .95, 3.1, 3]]) { for (let i = 0; i < n; i++) put('rubber', new X.TorusGeometry(.25, .11, 10, 28).rotateX(PI / 2), x, .11 + i * .21, z); blobs.push([x, z, .65, .65, .9]); }
    tube('red', .28, .9, -W + .8, .48, 4.6, 24); tube('steel', .285, .04, -W + .8, .78, 4.6, 24); blobs.push([-W + .8, 4.6, .5, .5, .8]);

    // ---- right (+x): shutters and the two-post lift
    panel(basic({ map: conc((g, w, h) => {
      const k = w / (D * 2); for (const [x0, n] of [[1.2, '02'], [13.4, '03']]) { const a = x0 * k, b = 5.6 * k, t = h * .20; const s = g.createLinearGradient(0, t, 0, h); s.addColorStop(0, '#3c4046'); s.addColorStop(1, '#1d1f23'); g.fillStyle = s; g.fillRect(a, t, b, h - t); for (let y = t; y < h; y += 13) { g.fillStyle = '#0007'; g.fillRect(a, y, b, 3); g.fillStyle = '#ffffff12'; g.fillRect(a, y + 4, b, 2); } g.strokeStyle = '#0b0c0e'; g.lineWidth = 12; g.strokeRect(a, t, b, h); g.fillStyle = '#e8761f'; g.font = 'italic 900 150px "Arial Black",Arial,sans-serif'; g.textAlign = 'center'; g.globalAlpha = .8; g.fillText(n, a + b / 2, h * .66); g.globalAlpha = 1; pool(g, a + b / 2, t, b * .55, 200, '255,236,205', .22); }
      g.fillStyle = '#d6d2c8'; g.font = 'italic 800 34px Arial,sans-serif'; g.textAlign = 'center'; g.globalAlpha = .75; g.fillText('VIRT TECHNOLOGIES', w / 2, 60); g.globalAlpha = 1;
    }) }), D * 2, H, W, H / 2, 0, -PI / 2);
    for (const z of [-7.0, -3.6]) { box('red', .34, 3.7, .30, 8.6, 1.85, z); box('dark', .7, .05, .6, 8.6, .03, z); box('yellow', .36, .16, .32, 8.6, .5, z); for (const q of [-1, 1]) box('dark', 1.35, .09, .12, 8.6 + q * .6, 1.60, z + (z < -5 ? .55 : -.55), (z < -5 ? -1 : 1) * q * .7); blobs.push([8.6, z, .7, .6, .8]); } box('red', .3, .22, 3.7, 8.6, 3.75, -5.3);
    box('red', .75, .8, .5, W - .6, .55, .2, 0); for (let k = 0; k < 4; k++) box('steel', .02, .02, .4, W - .985, .28 + k * .19, .2); blobs.push([W - .6, .2, .75, .6, .8]); box('yellow', .5, .1, .5, W - 1.7, .2, 1.4, .5); tube('steel', .03, 1.0, W - 1.7, .6, 1.4, 10);
    for (let i = 0; i < 3; i++) box(['dark', 'grey', 'red'][i], .6, .45, .8, W - .6, .23 + i * .46, 8.4, i * .1); blobs.push([W - .6, 8.4, .7, .8, .8]);
    { const o = new X.Mesh(new X.PlaneGeometry(W * 2, D * 2).rotateX(PI / 2), basic({ color: 0x0b0c0e })); o.position.y = Y + H; room.add(o); }

    // ---- turntable edge
    { const r = new X.Mesh(new X.RingGeometry(3.30, 3.335, 128).rotateX(-PI / 2), basic({ color: 0xaeb8c4 })); r.position.y = Y + .004; r.name = 'ring'; room.add(r); }
    for (const k in bins) { const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(bins[k].p, 3)); g.setAttribute('normal', new X.Float32BufferAttribute(bins[k].n, 3)); room.add(new X.Mesh(g, MAT[k])); delete bins[k]; }
    for (const [x, z, rot, up] of PARK) blobs.push(up ? [x, z, 1.7, 2.6, .5] : [x, z, 1.25, 2.55, .97, rot]);
    floor();
  }
  const PARK = [[-7.6, -6.6, .75, 0], [8.6, -5.3, 0, 1.68], [-7.4, 6.6, 2.35, 0]];

  // ---- floor: polished concrete, painted light and shadow, mirror ---------------------------
  let fl = null, mir = null; const mcam = new X.PerspectiveCamera(), U = { mr: { value: null }, mm: { value: new X.Matrix4() }, on: { value: 0 } };
  function floor() {
    const map = canvas(2048, 1792, (g, w, h) => {
      const k = w / (W * 2), px = (x) => (x + W) * k, pz = (z) => (z + D) * k; g.fillStyle = '#34363a'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) pool(g, rnd() * w, rnd() * h, 60 + rnd() * 260, 60 + rnd() * 200, rnd() < .55 ? '0,0,0' : '210,220,235', .08); speck(g, w, h, 30000, .11);
      g.strokeStyle = '#0c0d0f'; g.lineWidth = 2.5; for (let x = -W; x <= W; x += 4) { g.beginPath(); g.moveTo(px(x), 0); g.lineTo(px(x), h); g.stroke(); } for (let z = -D; z <= D; z += 3.5) { g.beginPath(); g.moveTo(0, pz(z)); g.lineTo(w, pz(z)); g.stroke(); }
      g.lineWidth = .1 * k; g.strokeStyle = '#d98a2b'; g.globalAlpha = .55; for (const [x, z, r] of PARK) { g.save(); g.translate(px(x), pz(z)); g.rotate(-r); g.strokeRect(-1.45 * k, -2.8 * k, 2.9 * k, 5.6 * k); g.restore(); } g.globalAlpha = 1;
      g.fillStyle = '#26282c'; g.beginPath(); g.arc(px(0), pz(0), 3.3 * k, 0, 7); g.fill(); g.save(); g.clip(); for (let r = .2; r < 3.3; r += .035) { g.strokeStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${.05 * rnd()})`; g.lineWidth = 1.5; g.beginPath(); g.arc(px(0), pz(0), r * k, 0, 7); g.stroke(); } g.restore();
      pool(g, px(0), pz(0), 7.5 * k, 6.5 * k, '235,242,255', .34); for (const x of [-9.4, 9.4]) pool(g, px(x), pz(0), 2.6 * k, 8.5 * k, '205,225,255', .18); pool(g, px(0), pz(-D), 6 * k, 3 * k, '255,120,40', .20); pool(g, px(0), pz(D), 11 * k, 2.4 * k, '90,130,210', .16);
      for (const [x, z, a, b, s, r] of blobs) { g.save(); g.translate(px(x), pz(z)); g.rotate(-(r || 0)); pool(g, 0, 0, a * 1.5 * k, b * 1.35 * k, '0,0,0', s); g.restore(); }
      // under your car: a wide soft shadow and four dark tyre contacts
      pool(g, px(0), pz(0), 1.75 * k, 3.1 * k, '0,0,0', 1); g.save(); g.filter = 'blur(12px)'; g.fillStyle = 'rgba(0,0,0,.86)'; g.fillRect(px(-.86), pz(-2.1), 1.72 * k, 4.2 * k); g.restore(); for (const x of [-.84, .84]) for (const z of [-1.4, 1.38]) pool(g, px(x), pz(z), .30 * k, .34 * k, '0,0,0', 1);
      const e = 60; for (const [x, y, a, b] of [[0, 0, w, 0], [0, h, w, 0], [0, 0, 0, h], [w, 0, 0, h]]) { const c = b ? g.createLinearGradient(x, 0, x ? w - e : e, 0) : g.createLinearGradient(0, y, 0, y ? h - e : e); c.addColorStop(0, 'rgba(0,0,0,.6)'); c.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = c; g.fillRect(0, 0, w, h); }
    });
    const m = basic({ map });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = 'uniform mat4 mm;varying vec4 mp;varying vec3 wp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;mp=mm*vec4(wp,1.);');
      s.fragmentShader = 'uniform sampler2D mr;uniform float on;varying vec4 mp;varying vec3 wp;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        if(on>.5){vec2 q=mp.xy/mp.w;float d=distance(cameraPosition,wp),f=pow(1.-clamp((cameraPosition.y-wp.y)/d,0.,1.),3.);
        float grain=dot(diffuseColor.rgb,vec3(.33));vec2 b=vec2(.0010,.0030)*(1.+d*.10);vec3 r=texture2D(mr,q).rgb*.28;
        r+=(texture2D(mr,q+b).rgb+texture2D(mr,q-b).rgb+texture2D(mr,q+vec2(b.x,-b.y)).rgb+texture2D(mr,q+vec2(-b.x,b.y)).rgb)*.13;r+=(texture2D(mr,q+vec2(0.,b.y*2.2)).rgb+texture2D(mr,q-vec2(0.,b.y*2.2)).rgb)*.10;
        r=pow(clamp(r,0.,1.),vec3(2.2));diffuseColor.rgb+=r*(.50+.75*f)*(.75+min(grain*3.,.5));}`);
    };
    fl = new X.Mesh(new X.PlaneGeometry(W * 2, D * 2).rotateX(-PI / 2), m); fl.position.y = Y; room.add(fl);
  }
  const P0 = new X.Vector3(), L0 = new X.Vector3(), BIAS = new X.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  function mirror() {
    if (gfx < 2 || view2 === 4) { U.on.value = 0; return; }
    const c = R.domElement, w = Math.min(960, c.width >> 1), h = Math.max(1, Math.round(w * c.height / c.width));
    if (!mir) mir = new X.WebGLRenderTarget(w, h, { minFilter: X.LinearFilter, magFilter: X.LinearFilter, encoding: X.sRGBEncoding }); else if (mir.width !== w || mir.height !== h) mir.setSize(w, h);
    cam.updateMatrixWorld(); P0.setFromMatrixPosition(cam.matrixWorld); L0.set(0, 0, -1).transformDirection(cam.matrixWorld).add(P0);
    mcam.position.set(P0.x, 2 * Y - P0.y, P0.z); mcam.up.set(0, 1, 0).applyQuaternion(cam.quaternion); mcam.up.y *= -1; mcam.lookAt(L0.x, 2 * Y - L0.y, L0.z);
    mcam.near = cam.near; mcam.far = 60; mcam.fov = cam.fov; mcam.aspect = cam.aspect; mcam.updateProjectionMatrix(); mcam.updateMatrixWorld();
    U.mm.value.copy(BIAS).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
    const old = R.getRenderTarget(), au = R.shadowMap.autoUpdate; fl.visible = false; U.on.value = 0; R.shadowMap.autoUpdate = false;
    R.setRenderTarget(mir); R.clear(); R.render(S, mcam); R.setRenderTarget(old); R.shadowMap.autoUpdate = au; fl.visible = true; U.mr.value = mir.texture; U.on.value = 1;
  }

  // ---- reflections in the paint: a small bright copy of the room -----------------------------
  let envT = null;
  function env() {
    if (envT) return envT;
    const s = new X.Scene(), mk = (c, k) => basic({ color: new X.Color(c).multiplyScalar(k), side: X.DoubleSide }), q = (m, w, h, d, x, y, z, ry) => { const o = new X.Mesh(new X.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry || 0; s.add(o); };
    const y0 = -.7; q(mk(0x24262b, 1), W * 2, .1, D * 2, 0, y0, 0); q(mk(0x101216, 1), W * 2, .1, D * 2, 0, y0 + H, 0); q(mk(0x2a2b2f, 1), W * 2, H, .1, 0, y0 + H / 2, -D); q(mk(0x44423f, 1), .1, H, D * 2, -W, y0 + H / 2, 0); q(mk(0x3a3c40, 1), .1, H, D * 2, W, y0 + H / 2, 0); q(mk(0x26365a, 1), W * 2, H, .1, 0, y0 + H / 2, D);
    const L = mk(0xffffff, 6.5), C = mk(0xcfe4ff, 5); hexes((x, z, w, ry) => q(L, w * .95, .05, .11, x, y0 + H - .5, z, ry)); for (const x of [-9.4, 9.4]) q(C, .3, .06, 13, x, y0 + H - .6, 0); q(mk(0xff7a22, 2.2), 7, .8, .1, 0, 2.9, -D + .2);
    for (let i = 0; i < 16; i++) q(mk(i % 3 ? 0xffc27a : 0xcfe2ff, 1.6), .5, .3, .1, -11 + i * 1.45, .2 + (i * 7 % 5) * .45, D - .2);
    const p = new X.PMREMGenerator(R), t = p.fromScene(s, 0, .05, 60).texture; p.dispose(); s.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); return envT = t;
  }
  // real.js dims every material's reflections at dusk and night; indoors the light never changes.
  const shine = (on) => { const f = on ? 1 : tm === 2 ? .16 : tm === 1 ? .7 : 1; for (const o of [car, room]) o.traverse((q) => { if (q.isMesh) for (const m of Array.isArray(q.material) ? q.material : [q.material]) if (m.isMeshStandardMaterial) { if (m.userData.envBase == null) m.userData.envBase = m.envMapIntensity; m.envMapIntensity = m.userData.envBase * f; } }); };
  const keep = new Set([room, car, sky]); let back = null;
  S.onBeforeRender = function () {
    if (!garage || !built || back) return; const hid = []; for (const o of S.children) if (o.visible && !o.isLight && !keep.has(o) && !o.userData.garage && !(o.children.length === 1 && o.children[0].isLight)) { let lit = false; o.traverse((q) => { if (q.isLight) lit = true; }); if (!lit) { o.visible = false; hid.push(o); } }
    back = { hid, e: S.environment, s: sun.intensity, c: sun.color.getHex(), h: hemi.intensity, b: beam.intensity, sky: sky.visible }; S.environment = env(); shine(true); sun.intensity = .8; sun.color.set(0xf4f7ff); hemi.intensity = .32; beam.intensity = 0; sky.visible = false;
  };
  S.onAfterRender = function () { if (!back) return; for (const o of back.hid) o.visible = true; S.environment = back.e; shine(false); sun.intensity = back.s; sun.color.setHex(back.c); hemi.intensity = back.h; beam.intensity = back.b; sky.visible = back.sky; back = null; };

  // ---- camera: glides to what you are changing, zooms with the wheel or a pinch ---------------
  const SHOT = { // a: angle, r: distance, y: height, t: point looked at (car frame), fov
    home: { r: 6.8, y: .95, t: [0, .62, 0], fov: 42, dx: -.5, dy: .48 }, Paint: { r: 6.9, y: 1.45, t: [0, .55, 0], fov: 41, dx: 1.0, dy: -.42 }, Body: { a: 2.55, r: 6.2, y: 1.55, t: [0, .65, -.3], fov: 41, dx: .95, dy: -.36 },
    Wheels: { a: 1.12, r: 4.3, y: .80, t: [.75, .42, 1.1], fov: 40, dx: .72, dy: -.20 }, Upgrades: { a: .35, r: 6.0, y: 2.3, t: [0, .5, .3], fov: 41, dx: .95, dy: -.36 } };
  const cur = {}; let shot = '', aim = null, zoom = 1, wasDrag = null, pinch = 0, built = false; const touches = new Map(), RT = new X.Vector3(), UPV = new X.Vector3(), PP = new X.Vector3(), TT = new X.Vector3();
  const setZoom = (z) => { zoom = Math.max(.55, Math.min(1.18, z)); };
  R.domElement.addEventListener('wheel', (e) => { if (garage) { e.preventDefault(); setZoom(zoom * Math.exp(e.deltaY * .0012)); idle = 0; } }, { passive: false });
  R.domElement.addEventListener('pointerdown', (e) => { if (garage) touches.set(e.pointerId, [e.clientX, e.clientY]); });
  addEventListener('pointermove', (e) => { if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, [e.clientX, e.clientY]); if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) setZoom(zoom * pinch / Math.max(1, d)); pinch = d; drag = null; idle = 0; } });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { touches.delete(e.pointerId); pinch = 0; if (n === 'pointercancel') drag = null; });

  let cars = null;
  const gc = garageCam;
  garageCam = function (dt) {
    if (!built) { build(); built = true; for (const o of S.children) if (o === car.parent) keep.add(o); }
    if (!cars) { peers = []; const src = (ALL.length ? ALL : bots).filter((b) => b.g); cars = PARK.map(([x, z, r, up], i) => { const b = src[[0, 2, 3][i] % src.length]; if (!b) return null; const c = b.g.clone(true); c.visible = true; c.position.set(x, Y + up, z); c.rotation.set(0, r, 0); room.add(c); return c; }); }
    const s0 = spin; gc(dt);
    if (lscr === 'drivers' || view2 === 4) { shot = ''; mirror(); return; }
    const name = lscr === 'garage' ? gtab : 'home', q = SHOT[name] || SHOT.home, k = shot ? 1 - Math.exp(-dt * 5) : 1;
    if (name !== shot) { if (shot && q.a != null) aim = q.a; else if (!shot && q.a != null) spin = q.a; zoom = 1; shot = name; if (view2 && q.a != null) aim = null; }
    if (drag && drag !== wasDrag) aim = null; wasDrag = drag;
    if (aim != null) { let d = (aim - s0) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; spin = s0 + d * k; if (Math.abs(d) < .004) aim = null; }
    if (name === 'Wheels' || name === 'Body') idle = Math.min(idle, 1); // hold still while you choose
    const st = view2 ? SHOT.Paint : q, small = lscr === 'garage' && Math.min(innerWidth, innerHeight) < 430 ? 1.3 : 1, tx = { r: Math.min(8.8, st.r * small) * zoom, y: st.y * (.55 + .45 * zoom), x: st.t[0], h: st.t[1], z: st.t[2], fov: st.fov, dx: lscr === 'garage' || lscr === 'home' ? st.dx * zoom * (small > 1 ? .55 : 1) : 0, dy: st.dy * zoom };
    for (const i in tx) cur[i] = cur[i] == null ? tx[i] : cur[i] + (tx[i] - cur[i]) * k;
    const a = view2 ? [0, 0, PI / 2, PI][view2] : spin, side = Math.sin(a) < 0 && name === 'Wheels' ? -1 : 1; TT.set(cur.x * side, Y + cur.h, cur.z); PP.set(TT.x + Math.sin(a) * cur.r, Y + cur.y, TT.z + Math.cos(a) * cur.r);
    // Slide the picture so the car sits in the free space beside the panels.
    RT.set(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(cur.dx * Math.min(1.2, cam.aspect / 1.78)); UPV.set(0, cur.dy, 0); PP.add(RT); TT.add(RT); TT.add(UPV); PP.x = Math.max(-W + .4, Math.min(W - .4, PP.x)); PP.z = Math.max(-D + .4, Math.min(D - .4, PP.z));
    cam.position.copy(PP); cam.lookAt(TT); cam.fov = cur.fov; cam.near = .05; cam.updateProjectionMatrix(); sky.position.copy(cam.position); mirror();
  };
  window.GARAGE = { SHOT, env, room };
})();
