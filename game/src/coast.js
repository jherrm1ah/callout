// Coastline: an island with the road all the way round it. The sea is always on the right: a wide beach at the start, cliffs
// where the road climbs, a stone bridge over a cove, a headland with a tunnel and a lighthouse, and white villages on the
// slopes inside. Land and rocks are made with the kit in valley.js; the water knows how deep it is from the same picture.
(() => {
  if (typeof MAPS === 'undefined' || !window.VALLEY || !window.MAPKIT) return;
  const X = THREE, K = VALLEY.kit, { rnd, vary, clamp, sm, mix, vn, fbm, ridge, hash, pic, many, cross, tuft, rows, beam, road, near: q0, uOf } = K, TAU = Math.PI * 2;
  const SEA = -4.6, BRIDGE = [1432, 1618], U = { uTime: { value: 0 }, uZen: { value: new X.Vector3(.25, .43, .72) } };       // metres from the first point of the road
  let skin = null, again = null, lamp = null;

  // ------------------------------------------------------------------ paint
  const LAND = `
    float big=texture2D(uT,W.xz*.0021).a,mid=texture2D(uT,W.xz*.013+.31).a,g2=texture2D(uT,W.xz*.031).r,f=texture2D(uT,W.xz*.0165).g;
    ${K.SIDE('r', .011)}${K.SIDE('s', .052)}
    vec3 dry=mix(vec3(.17,.145,.062),vec3(.33,.275,.13),mid*.7+g2*.35),green=mix(vec3(.05,.075,.02),vec3(.15,.165,.055),mid*.6+g2*.4);
    c=mix(dry,green,smoothstep(.38,.6,big+(g2-.5)*.3));
    c=mix(c,mix(vec3(.014,.027,.011),vec3(.07,.098,.032),f),smoothstep(.5,.59,big*.45+mid*.55+(1.-n.y)*.4));
    vec3 rock=mix(vec3(.2,.155,.11),vec3(.66,.59,.48),smoothstep(.15,.85,r*.62+s*.5));
    c=mix(c,rock,1.-smoothstep(.7,.85,n.y+(mid-.5)*.2));
    float sand=(1.-smoothstep(${(SEA + 2.4).toFixed(1)},${(SEA + 3.8).toFixed(1)},W.y+(mid-.5)*1.4))*smoothstep(.8,.93,n.y);
    c=mix(c,mix(vec3(.56,.44,.28),vec3(.8,.68,.48),g2),sand);
    c=mix(c,mix(vec3(.05,.065,.028),vec3(.2,.17,.1),r)*(.7+.7*f),smoothstep(1.,1.25,max(abs(W.x-uL.x),abs(W.z-uL.y))/uL.z)*.85);
    c*=1.+.7*max(0.,-dot(n,vec3(-.68,.39,.62)));
    A=clamp((${SEA.toFixed(1)}-W.y)/24.,0.,1.);`;
  const WALL = 'c=mix(c,mix(vec3(.14,.105,.075),vec3(.7,.62,.5),e.b*e.b*1.5),k*(1.-smoothstep(.42,.66,n.y)));';
  // Gravel at the edge of the road; wet sand, and a line of foam that runs up the beach and back.
  const EDGE1 = `c=mix(c,mix(vec3(.2,.165,.12),vec3(.4,.34,.26),e.r),smoothstep(.3,.95,vV+(e.a-.5)*.5));
    float wy=vW.y-(${SEA.toFixed(1)}),run=.2+.16*sin(uTime*.7+e.a*6.+vW.x*.03+vW.z*.021);c*=mix(.52,1.,smoothstep(.12,.75,wy-run*.6));
    c=mix(c,vec3(.8,.83,.82),smoothstep(run+.1,run,wy)*smoothstep(run-.42,run-.04,wy)*(.35+.9*e.r));`;
  const STONE = `float r=texture2D(uT,vec2(W.x+W.z,W.y)*.09).b,g=texture2D(uT,W.xz*.07).a;c=mix(vec3(.2,.16,.115),vec3(.62,.55,.44),r);
    c=mix(c,vec3(.1,.12,.045),smoothstep(.6,.9,n.y)*smoothstep(.45,.62,g)*.7);c*=mix(.42,1.,smoothstep(${(SEA - .2).toFixed(1)},${(SEA + 1.6).toFixed(1)},W.y));`;
  // The bridge: cut blocks in rows, a little darker where the sea reaches.
  const BLOCKS = `float r=texture2D(uT,vec2(W.x+W.z,W.y)*.07).b,row=floor(W.y/.9),j=fract((W.x+W.z)*.3+row*.5),l=min(smoothstep(0.,.06,fract(W.y/.9)),smoothstep(0.,.025,j));
    c=mix(vec3(.27,.225,.17),vec3(.62,.55,.44),r*.75+.25*fract(sin(row*12.9+floor((W.x+W.z)*.3+row*.5)*78.2)*437.5))*mix(.6,1.,l);c*=mix(.4,1.,smoothstep(${(SEA - .1).toFixed(1)},${(SEA + 2.2).toFixed(1)},W.y));`;
  /** Four trees side by side: a palm, a cypress, an umbrella pine and an olive tree. */
  const trees = () => pic(1024, 512, (g) => {
    { g.lineCap = 'round'; for (let k = 0; k < 60; k++) { const t = k / 59, x = 128 + 16 * Math.sin(t * 2.2), y = 510 - t * 350, w = 15 - t * 5; g.fillStyle = `hsl(28,${18 + rnd() * 8}%,${20 + (k % 2) * 7 + rnd() * 5}%)`; g.fillRect(x - w / 2, y, w, 7); }
      const cx = 128 + 16 * Math.sin(2.2), cy = 158; for (let a = 0; a < 21; a++) { const q = a / 21 * TAU + rnd() * .2, far = 78 + rnd() * 34, ex = cx + Math.cos(q) * far, ey = cy + Math.sin(q) * far * .5 + 26 + rnd() * 18, up = Math.sin(q) < .1; for (let k = 1; k <= 30; k++) { const t = k / 30, px = cx + (ex - cx) * t, py = cy + (ey - cy) * t - Math.sin(t * 2.7) * 46, l = 34 * Math.sin(Math.PI * Math.min(1, .16 + t * .8)); g.strokeStyle = `hsl(${74 + rnd() * 22},${28 + rnd() * 16}%,${(up ? 24 : 15) + rnd() * 12}%)`; g.lineWidth = 2.1; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + s * l * .42 + (ex - cx) * .08, py + l * (.55 + rnd() * .3)); g.stroke(); } } }
      for (let k = 0; k < 9; k++) { g.fillStyle = '#5b3d1c'; g.beginPath(); g.arc(cx - 12 + rnd() * 24, cy + 6 + rnd() * 12, 4.5, 0, 7); g.fill(); } }
    for (let k = 0; k < 5200; k++) { const t = Math.pow(rnd(), .8), y = 14 + t * 480, w = 44 * Math.pow(Math.sin(Math.PI * Math.min(.97, .03 + t * .78)), .72) + 2, a = rnd() * 2 - 1, x = 384 + a * w; g.strokeStyle = `hsl(${92 + rnd() * 18},${20 + rnd() * 14}%,${6 + (a < 0 ? 7 : 1) + rnd() * 9}%)`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 9); g.lineTo(x + a * 4, y - 7 - rnd() * 6); g.stroke(); }
    { g.strokeStyle = '#5a3f2b'; g.lineWidth = 12; g.beginPath(); g.moveTo(640, 512); g.quadraticCurveTo(650, 380, 636, 240); g.stroke(); g.lineWidth = 6; for (const a of [-70, -36, 34, 74]) { g.beginPath(); g.moveTo(638, 300); g.quadraticCurveTo(638 + a * .4, 250, 638 + a, 196); g.stroke(); }
      for (let k = 0; k < 40; k++) { const a = rnd() * TAU, r = Math.sqrt(rnd()), cx = 640 + Math.cos(a) * r * 88, cy = 172 + Math.sin(a) * r * 44 * (Math.sin(a) > 0 ? .7 : 1.25); for (let j = 0; j < 130; j++) { const b = rnd() * TAU, q = Math.sqrt(rnd()), dy = Math.sin(b) * q; g.fillStyle = `hsl(${78 + rnd() * 20},${24 + rnd() * 14}%,${11 + (212 - cy) * .11 - dy * 6 + rnd() * 8}%)`; g.fillRect(cx + Math.cos(b) * q * 27, cy + dy * 17, 5, 3); } } }
    { g.strokeStyle = '#4c4036'; g.lineWidth = 17; g.beginPath(); g.moveTo(896, 512); g.quadraticCurveTo(880, 440, 900, 390); g.stroke(); for (let k = 0; k < 44; k++) { const a = rnd() * TAU, r = Math.sqrt(rnd()), cx = 896 + Math.cos(a) * r * 88, cy = 300 + Math.sin(a) * r * 105; for (let j = 0; j < 120; j++) { const b = rnd() * TAU, q = Math.sqrt(rnd()), dy = Math.sin(b) * q; g.fillStyle = `hsl(${74 + rnd() * 24},${13 + rnd() * 10}%,${18 + (400 - cy) * .07 - dy * 6 + rnd() * 11}%)`; g.fillRect(cx + Math.cos(b) * q * 27, cy + dy * 23, 5, 2.4); } } }
  });
  /** One wall of a house: two rows of windows with shutters and a door. With `lit` only the windows, for the evening. */
  const wall = (lit) => pic(256, 256, (g) => {
    K.reseed(77); g.fillStyle = lit ? '#000' : '#fff'; g.fillRect(0, 0, 256, 256);
    if (!lit) { for (let k = 0; k < 1500; k++) { g.fillStyle = `rgba(${rnd() < .5 ? '120,105,85' : '255,255,255'},${rnd() * .12})`; g.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 5, 2 + rnd() * 5); } g.fillStyle = 'rgba(120,100,76,.35)'; g.fillRect(0, 238, 256, 18); }
    for (const y of [36, 146]) [28, 108, 188].forEach((x, k) => { const door = y > 100 && k === 1, h = door ? 92 : 58; if (lit) { if ((k + (y > 100 ? 1 : 0)) % 3 !== 2) { g.fillStyle = '#ffce86'; g.fillRect(x + 3, y + 3, 34, h - 6); } return; } g.fillStyle = door ? '#6a4024' : '#26323c'; g.fillRect(x, y, 40, h); if (door) return; g.fillStyle = '#e9e4d8'; g.fillRect(x + 18, y, 4, h); g.fillRect(x, y + h / 2 - 2, 40, 3); g.fillStyle = '#3f6f86'; g.fillRect(x - 15, y, 14, h); g.fillRect(x + 41, y, 14, h); g.fillStyle = 'rgba(0,0,0,.2)'; for (let j = 4; j < h; j += 7) { g.fillRect(x - 15, y + j, 14, 2); g.fillRect(x + 41, y + j, 14, 2); } });
  });
  const tiles = () => pic(128, 128, (g) => { g.fillStyle = '#b4562f'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 8) { g.fillStyle = `hsl(${13 + rnd() * 9},${48 + rnd() * 16}%,${36 + rnd() * 17}%)`; g.fillRect(x, y, 7, 15); g.fillStyle = 'rgba(40,14,6,.4)'; g.fillRect(x + 6, y, 2, 16); g.fillRect(x, y + 14, 8, 2); } }, true);
  /** Many small shapes, each in its colour, as one thing. */
  const model = (parts) => X.BufferGeometryUtils.mergeBufferGeometries(parts.map(([g, col]) => { g = g.index ? g.toNonIndexed() : g; const c = new X.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let k = 0; k < n; k++) a.set([c.r, c.g, c.b], k * 3); g.setAttribute('color', new X.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }));
  function hull(l, w, h, sheer) { const g = new X.BoxGeometry(w, h, l, 1, 1, 10), a = g.attributes.position; for (let k = 0; k < a.count; k++) { const t = a.getZ(k) / l + .5, f = t < .55 ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow((t - .55) / .45, 2))), low = a.getY(k) < 0 ? .62 : 1; a.setX(k, a.getX(k) * f * low); if (a.getY(k) > 0) a.setY(k, h / 2 + sheer * t * t); } g.computeVertexNormals(); return g; }

  /** Water at height y. `map` holds the depth (see A in the paint); shallow, middle and deep colours; how much foam, shine and haze far off; outside `rim` of the map (.5 is its edge) it is open sea. */
  function water(map, L, y, cx, cz, each, cols = ['.13,.55,.5', '.012,.2,.29', '.004,.055,.13'], foam = 1, shine = .42, haze = .5, rim = .492) {
    const wt = new X.TextureLoader().load(PICS.water); wt.wrapS = wt.wrapT = X.RepeatWrapping; const m = new X.MeshStandardMaterial({ color: 0xffffff, roughness: .22, metalness: 0, normalMap: wt, envMapIntensity: shine });
    m.customProgramCacheKey = () => 'water' + cols + foam + haze + rim; m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U, { uM: { value: map }, uL: { value: L } }); sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = K.PLACE + 'uniform sampler2D uM;uniform float uTime;uniform vec3 uZen;varying vec3 vW;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        vec2 at=vec2(pl(vW.x-uL.x),pl(vW.z-uL.y)),ed=abs(at-.5);float dep=mix(texture2D(uM,at).a*24.,24.,smoothstep(${rim},${rim + .005},max(ed.x,ed.y)));vec2 rp=texture2D(normalMap,vW.xz*.05+uTime*.01).xy;
        vec3 wc=mix(vec3(${cols[0]}),vec3(${cols[1]}),smoothstep(.1,5.,dep));wc=mix(wc,vec3(${cols[2]}),smoothstep(4.,15.,dep));
        float br=sin(dep*2.6+uTime*.8+rp.x*5.),fo=smoothstep(.72,1.,br)*(1.-smoothstep(.5,2.4,dep))+(1.-smoothstep(.0,.35,dep));fo*=smoothstep(.42,.62,rp.y+.08)*${foam.toFixed(2)};
        diffuseColor.rgb=mix(wc,vec3(.82,.86,.86),clamp(fo,0.,1.)*.85)*diffuse;`).replace('#include <normal_fragment_maps>', `
        vec2 w1=texture2D(normalMap,vW.xz*.043+uTime*vec2(.012,.007)).xy+texture2D(normalMap,vW.zx*.0117-uTime*vec2(.004,.006)).xy-1.;w1*=.62*(1.-.65*smoothstep(120.,900.,length(vViewPosition)));
        normal=normalize((viewMatrix*vec4(w1.x,1.,w1.y,0.)).xyz);`).replace('#include <fog_fragment>', (rim < .492 && gfx ? 'vec3 vE=normalize(cameraPosition-vW),vN2=normalize(vec3(w1.x,1.,w1.y)),vR2=reflect(-vE,vN2);gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,uZen,sqrt(clamp(vR2.y,0.,1.))),(.03+.8*pow(1.-clamp(dot(vE,vN2),0.,1.),4.)));\n' : '') + K.HAZE.replace('.9:1.', haze + ':1.').replace('fogFar*2.5', rim < .492 ? 'fogFar*1.6' : 'fogFar*2.5'));
    };
    const o = new X.Mesh(new X.PlaneGeometry(5200, 5200).rotateX(-Math.PI / 2), m); o.position.set(cx, y, cz); o.renderOrder = 1; o.raycast = () => {}; S.add(o);
    o.onBeforeRender = () => { U.uTime.value = performance.now() / 1000 % 3600; m.color.setScalar(tm === 2 ? .3 : tm === 1 ? .62 : 1); if (each) each(); }; return o;
  }

  // ------------------------------------------------------------------ the island
  function island() {
    K.reseed(31); const tex = K.alpTex(), m1 = K.metre(), tun = STUNT.sites[0].find((s) => s.k === 'tunnel'), inTun = (u) => u >= tun.u - .0005 && u <= tun.u2 + .0005, dOf = (i) => i * m1;
    const span = (d, a, b, e) => sm((d - a) / e) * sm((b - d) / e), at = (d, o) => { const i = ((Math.round(d / m1) % N) + N) % N; return { i, x: P[i].x + D[i].z * o, z: P[i].z - D[i].x * o, y: P[i].y, r: Math.atan2(D[i].x, D[i].z) }; };
    K.roadIn((i) => (P[i].y - SEA + 7) * span(dOf(i), BRIDGE[0], BRIDGE[1], 26)); const low = K.low();
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, half = Math.max(x1 - x0, z1 - z0) / 2 + 125, L = new X.Vector4(cx, cz, half, half + 1300);
    // How far it is from the road to the water, and whether the way down is a beach or a cliff.
    const shore = new Float32Array(N), steep = new Float32Array(N); for (let i = 0; i < N; i++) { const d = dOf(i); steep[i] = sm((P[i].y - 3.2) / 5); shore[i] = mix(60, 25, steep[i]) + 74 * span(d, tun.u * len + 150, tun.u2 * len + 190, 110); }
    /** The sea floor and the islands on the horizon. */
    const deep = (x, z, d) => { const f = sm((d - 480) / 300), r = ridge(x * .0017 + 5.3, z * .0017 + 2.2, 4); return SEA - 15 + f * Math.max(0, r - .52) * 400; };
    const H = (x, z) => {
      const q = road(x, z), d = q.d, i = q.i, u = uOf(i), T = inTun(u), rough = (fbm(x * .035, z * .035, 3) - .42), away = clamp((d - 14) / 24, 0, 1); let h;
      if (q.o < 0) {
        const s = shore[i] * (.86 + .5 * fbm(x * .017 + 3, z * .017, 3)), t = (d - 14) / (s - 14), c = steep[i], sea = SEA - Math.max(0, t - 1) * (s - 14) * .11;
        const beach = t < 1 ? mix(q.y - .1, SEA, sm(t) * .35 + t * .65) + rough * 1.1 * away * (1 - t) : sea, cut = q.y - .1 - Math.max(0, d - 14) * .16 + away * (rough * 7 + (vn(x * .17, z * .17) - .5) * 1.6), cliff = mix(cut, SEA - 3.5, sm((t - .62) / .42));
        h = mix(beach, t > 1.1 ? Math.min(cliff, sea) : cliff, c); if (low[i] > 1) h = Math.min(h, mix(h, SEA - 7, clamp(low[i] / 9, 0, 1)));
        const D1 = deep(x, z, d); h = t > 1 ? mix(Math.max(h, D1), D1, sm((d - s) / 130)) : h;
      } else {
        const G = 15 + 105 * sm((d - 18) / 250) * (.42 + .95 * fbm(x * .0055 + 1.7, z * .0055 + 4.1, 4)) + (fbm(x * .02, z * .02, 3) - .5) * 20;
        h = mix(q.y - .08 + away * (rough * 8 + (vn(x * .16, z * .16) - .5) * 1.2), G, sm((d - 15) / 135)); if (low[i] > 1) h = mix(h, Math.min(h, q.y), clamp(low[i] / 9, 0, 1) * (1 - sm((d - 26) / 60)));
        h = mix(h, -.45, sm((80 - x) / 28) * sm((170 - Math.abs(z - 8)) / 45));                                                 // level ground for the grandstands
      }
      if (T) h = Math.max(h, mix(P[i].y + 12.6 + (vn(x * .09, z * .09) - .3) * 3, h, sm((d - 17) / 34))); return h;
    };
    const wide = (i, s) => s < 0 ? Math.max(62, shore[i] * 1.5) : 62;
    const land = K.sheetFar(H, null, [128, 168, 208][gfx] || 168, half, half + 1300, cx, cz, (q) => inTun(uOf(q.i)) && q.d < 21 ? 26 : 9 * (1 - sm((q.d - wide(q.i, q.o) + 17) / 11)));
    const map = K.bake(land.geometry, tex, LAND, [1024, 1536, 2048][gfx] || 1024, L); again = () => K.ground('coast', tex, map, L, EDGE1, WALL, null, U); skin = again(); land.finish(skin);
    const IN = [16, 20.5, 26, 33, 42, 52, 62];
    for (const s of [-1, 1]) rows(0, N, s, (i) => {
      const t = inTun(uOf(i)), b = low[i], w = wide(i, s), cols = s > 0 ? IN : [16, ...[.42, .55, .64, .72, .8, .88, .97, 1.08, 1.24].map((k) => Math.max(17, shore[i] * k)), w].sort((a, c) => a - c); const out = [[10.4, -.04 - b, b > 1 ? 0 : 1], [12.35, -.07 - b, b > 1 ? 0 : 1], [12.55, t ? 12.2 : -.1 - b, t || b > 1 ? 0 : .8]];
      for (const o of cols) { const x = P[i].x + D[i].z * o * s, z = P[i].z - D[i].x * o * s, h = H(x, z); out.push([o, h - P[i].y, 0, (o >= w ? 3 : 0) + clamp((o - q0.d - .5) * .4, 0, 5)]); } return out;
    }, skin);
    const i0 = Math.round(BRIDGE[0] / m1), i1 = Math.round(BRIDGE[1] / m1); rows(i0 - 2, i1 + 2, 1, (i) => [-10.4, -5, 0, 5, 10.4].map((o) => [o, -low[i % N] - .12, 0]), skin);

    // ---- the sea: its colour from how deep it is, two sets of ripples, and foam where it is shallow
    water(map, L, SEA, cx, cz, () => { if (lamp) lamp(U.uTime.value); });

    // ---- the bridge
    const cm = K.stone('coastblock', tex, BLOCKS); beam(i0 - 1, i1 + 1, [[-11.2, .01], [-12.6, .01], [-12.6, .5], [-13.1, .5], [-13.1, -1], [-11.4, -1.5], [-11.4, -2.6]], cm); beam(i0 - 1, i1 + 1, [[11.4, -2.6], [11.4, -1.5], [13.1, -1], [13.1, .5], [12.6, .5], [12.6, .01], [11.2, .01]], cm);
    { const Lb = (i1 - i0 + 2) * m1, side = new X.Shape(), n = 5, wa = 27, gap = (Lb - n * wa) / (n + 1); side.moveTo(0, -1.4); side.lineTo(Lb, -1.4); side.lineTo(Lb, -40); side.lineTo(0, -40); for (let k = 0; k < n; k++) { const a = gap + k * (wa + gap), h = new X.Path(); h.moveTo(a, -39); h.lineTo(a, -5 - wa / 2); h.absarc(a + wa / 2, -5 - wa / 2, wa / 2, Math.PI, 0, true); h.lineTo(a + wa, -39); side.holes.push(h); }
      const g = new X.ExtrudeGeometry(side, { depth: 22.8, bevelEnabled: false, curveSegments: 12 }), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const f = i0 - 1 + p.getX(k) / m1, i = Math.floor(f), t = f - i, a = P[i], b = P[i + 1], o = p.getZ(k) - 11.4; p.setXYZ(k, mix(a.x, b.x, t) + D[i].z * o, mix(a.y, b.y, t) + p.getY(k), mix(a.z, b.z, t) - D[i].x * o); } g.computeVertexNormals(); const m = new X.Mesh(g, cm); m.receiveShadow = true; S.add(m); }

    // ---- trees: cypresses and pines on the slopes, olives in the open, palms by the beach
    const V = [[], [], [], []], flat = (x, z) => Math.abs(x) < 46 && Math.abs(z - 8) < 135, slope = (x, z, h) => Math.hypot(H(x + 4, z) - h, H(x, z + 4) - h) / 4, want = gfx < 1 ? 1300 : 3000;
    for (let k = 0, n = 0; n < want && k < want * 8; k++) {
      let x, z; if (k % 5 < 3) { const i = rnd() * N | 0, o = (rnd() < .3 ? -1 : 1) * (14.5 + 70 * Math.pow(rnd(), 1.3)); x = P[i].x + D[i].z * o; z = P[i].z - D[i].x * o; } else { x = mix(x0, x1, rnd()); z = mix(z0, z1, rnd()); }
      const h = H(x, z), d = q0.d, i = q0.i, out = q0.o < 0; if (d < 15.5 || h < SEA + 2.4 || flat(x, z) || low[i] > 1 && d < 24 || inTun(uOf(i)) && d < 20) continue; const e = slope(x, z, h); if (e > .75) continue;
      const w = fbm(x * .011 + 9, z * .011, 3); if (w < .47 && rnd() > .16) continue; const kind = out && steep[i] < .5 ? 0 : rnd() < .3 ? 1 : w > .56 ? 2 : 3; if (!kind && rnd() < .5) continue; V[kind].push([x, h, z, [vary(7, 11), vary(9, 16), vary(8, 13), vary(4.2, 6.4)][kind]]); n++;
    }
    // A row of palms along the promenade, on both sides of the road.
    for (let d = 3330; d < len + 420; d += 15) for (const s of [-1, 1]) { const a = at(d, s * (15.6 + rnd() * .8)); if (Math.abs(a.x) < 46 && Math.abs(a.z - 8) < 132 || a.y > 4) continue; V[0].push([a.x, H(a.x, a.z), a.z, vary(8.5, 11)]); }
    const lf = K.leaves(trees()); V.forEach((l, k) => many(cross(k / 4, (k + 1) / 4), lf, l, (d, [x, y, z, h], j, c) => { d.position.set(x, y - .3, z); d.rotation.y = j * 2.4; const w = h * [.62, .5, .66, .92][k]; d.scale.set(w, h, w); const v = .8 + .45 * rnd(); c.setRGB(v * (.96 + rnd() * .14), v, v * .92); }));
    // Bushes and dry grass close to the road, rocks at the foot of the cliffs and out in the water.
    const B = [[], []], R1 = []; for (let k = 0, n = 0; n < (gfx < 1 ? 700 : 2300) && k < 14000; k++) { const i = rnd() * N | 0, o = (rnd() < .45 ? -1 : 1) * (13.8 + 56 * Math.pow(rnd(), 1.5)), x = P[i].x + D[i].z * o, z = P[i].z - D[i].x * o, h = H(x, z); if (q0.d < 13.8 || h < SEA + 2.6 || flat(x, z) || low[q0.i] > 1 && q0.d < 20 || inTun(uOf(q0.i)) && q0.d < 20 || slope(x, z, h) > .9) continue; B[rnd() < .55 ? 0 : 1].push([x, h, z, vary(.6, 1.7)]); n++; }
    const sf = K.leaves(K.scrub()); B.forEach((l, k) => many(tuft(k / 3, (k + 1) / 3), sf, l, (d, [x, y, z, h], j, c) => { d.position.set(x, y - .08, z); d.rotation.y = j * 2.4; d.scale.set(h * 1.3, h, h * 1.3); const v = .8 + .5 * rnd(); k ? c.setRGB(v * 1.05, v, v * .8) : c.setRGB(v * .8, v * .98, v * .72); }));
    for (let k = 0; k < 420; k++) { const i = rnd() * N | 0; if (steep[i] < .4 || low[i] > 1) continue; const far = rnd() < .13, o = -shore[i] * (far ? vary(1.25, 2.1) : vary(.93, 1.16)), x = P[i].x + D[i].z * o, z = P[i].z - D[i].x * o; road(x, z); if (q0.d < shore[q0.i] * .8 || q0.o > 0) continue; R1.push([x, SEA - .4, z, far ? vary(3, 7) : vary(.8, 2.8), far ? vary(1.2, 2.6) : vary(.5, .9)]); }
    many(new X.DodecahedronGeometry(1, 0), K.stone('coastrock', tex, STONE), R1, (d, [x, y, z, s, h]) => { d.position.set(x, y, z); d.rotation.set(rnd() * .6, rnd() * 6, rnd() * .6); d.scale.set(s * vary(.8, 1.3), s * h, s); });

    // ---- white villages on the slopes
    const HS = [], TW = []; for (const [d, o, n, r] of [[640, 78, 34, 74], [1010, 84, 26, 62], [1310, 80, 30, 70], [2390, 86, 34, 72], [2790, 78, 28, 60], [3120, 74, 34, 66], [3400, 78, 30, 70]]) {
      const c = at(d, o), mine = []; for (let k = 0; mine.length < n && k < n * 30; k++) { const a = rnd() * TAU, q = Math.sqrt(rnd()) * r, x = c.x + Math.cos(a) * q, z = c.z + Math.sin(a) * q, w = vary(7, 11), l = vary(7, 12), h = H(x, z); if (q0.d < 27 || q0.o < 0 || flat(x, z) || x < 90 && Math.abs(z - 8) < 175) continue; if (slope(x, z, h) > .62 || HS.some((b) => (b[0] - x) ** 2 + (b[2] - z) ** 2 < 210)) continue; let y = 1e9; for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) y = Math.min(y, H(x + e * w / 2, z + f * l / 2)); const b = [x, Math.max(y, h - 3), z, w, l, rnd() < .3 ? 4 : 6.4, c.r + (rnd() < .5 ? 0 : Math.PI / 2) + vary(-.12, .12)]; HS.push(b); mine.push(b); }
      if (mine.length) TW.push(mine[mine.length >> 1]);
    }
    const wm = new X.MeshLambertMaterial({ map: wall(), emissive: 0xffffff, emissiveMap: wall(true), emissiveIntensity: 0 }), tilesT = tiles(); tilesT.repeat.set(3, 2); const rm = new X.MeshLambertMaterial({ map: tilesT }), TINT = [[1, .98, .94], [1, .95, .85], [.98, .86, .7], [.95, .9, .84], [1, 1, 1]];
    const walls = many(new X.BoxGeometry(1, 1, 1).translate(0, .5, 0), wm, HS, (d, [x, y, z, w, l, h, r], k, c) => { d.position.set(x, y - 1, z); d.rotation.y = r; d.scale.set(w, h + 1, l); c.setRGB(...TINT[k % 5]); }); walls.onBeforeRender = () => { wm.emissiveIntensity = tm === 2 ? .9 : tm === 1 ? .4 : 0; };
    many(new X.BoxGeometry(1, 6, 1).translate(0, -3, 0), cm, HS, (d, [x, y, z, w, l, h, r]) => { d.position.set(x, y - .7, z); d.rotation.y = r; d.scale.set(w * 1.02, 1, l * 1.02); });
    many(new X.ConeGeometry(.7071, 1, 4).rotateY(Math.PI / 4).translate(0, .5, 0).toNonIndexed(), rm, HS, (d, [x, y, z, w, l, h, r], k, c) => { d.position.set(x, y + h - .02, z); d.rotation.y = r; d.scale.set(w * 1.12, 2.1, l * 1.12); const v = .8 + .4 * hash(k, 3); c.setRGB(v, v, v); });
    const bell = model([[new X.BoxGeometry(3.6, 15, 3.6).translate(0, 7.5, 0), 0xf6f1e6], [new X.BoxGeometry(4.2, .5, 4.2).translate(0, 11, 0), 0xe4dccb], [new X.BoxGeometry(4.2, .5, 4.2).translate(0, 15, 0), 0xe4dccb], [new X.SphereGeometry(1.9, 12, 6, 0, TAU, 0, Math.PI / 2).translate(0, 15.2, 0), 0x2f6d9a], [new X.BoxGeometry(1.5, 2.4, 3.7).translate(0, 13, 0), 0x2a2620], [new X.BoxGeometry(3.7, 2.4, 1.5).translate(0, 13, 0), 0x2a2620], [new X.BoxGeometry(.14, 1.5, .14).translate(0, 17.8, 0), 0x39342c]]), vm = new X.MeshLambertMaterial({ vertexColors: true });
    many(bell, vm, TW, (d, [x, y, z, w, l, h, r]) => { d.position.set(x + Math.cos(r) * (w / 2 + 2.2), y - .6, z - Math.sin(r) * (w / 2 + 2.2)); d.rotation.y = r; });

    // ---- boats, a pier, parasols on the beach, a lighthouse
    const sail = new X.Shape(); sail.moveTo(.2, 1.7); sail.lineTo(4.4, 1.7); sail.lineTo(.2, 13); const jib = new X.Shape(); jib.moveTo(-.2, 1.7); jib.lineTo(-4.6, 1.4); jib.lineTo(-.2, 12.2); const cloth = (s) => new X.ShapeGeometry(s).rotateY(Math.PI / 2);
    const yacht = model([[hull(11, 3.4, 1.7, .5).translate(0, .4, 0), 0xf4f5f6], [new X.BoxGeometry(2, .6, 4).translate(0, 1.5, -.6), 0xd9c7a4], [new X.CylinderGeometry(.07, .1, 13.4, 6).translate(0, 7.4, 0), 0xd8dade], [cloth(sail), 0xfaf7ee], [cloth(sail).scale(-1, 1, 1), 0xfaf7ee], [cloth(jib), 0xf3efe2], [new X.BoxGeometry(3.5, .22, 11).translate(0, -.1, -.3).scale(1, 1, .96), 0x8e1a1c]]);
    const motor = model([[hull(17, 4.6, 2.4, .8).translate(0, .7, 0), 0xf6f7f8], [new X.BoxGeometry(3.6, 1.5, 8).translate(0, 2.5, -1.4), 0xffffff], [new X.BoxGeometry(3.66, .6, 7).translate(0, 2.7, -1), 0x1d2a36], [new X.BoxGeometry(2.9, 1.1, 4.6).translate(0, 3.8, -2), 0xffffff], [new X.BoxGeometry(2.96, .45, 3.8).translate(0, 3.9, -1.7), 0x1d2a36], [new X.BoxGeometry(.2, 1.7, .3).translate(0, 5.1, -2.8), 0xdadde0]]);
    const Y = [[], []], pier = at(3425, -(shore[Math.round(3425 / m1)] - 6)), out = [Math.sin(pier.r + Math.PI / 2 * 1), Math.cos(pier.r + Math.PI / 2)].map((v) => -v);
    for (let k = 0; k < 30; k++) { const i = rnd() * N | 0, o = -shore[i] * 1.2 - vary(35, 260), x = P[i].x + D[i].z * o, z = P[i].z - D[i].x * o; road(x, z); if (q0.o > 0 || q0.d < shore[q0.i] + 30) continue; Y[rnd() < .62 ? 0 : 1].push([x, z, rnd() * TAU]); }
    for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const f = 24 + k * 11, w = s * 8.4; Y[rnd() < .5 ? 0 : 1].push([pier.x + out[0] * f + out[1] * w, pier.z + out[1] * f - out[0] * w, pier.r + (s > 0 ? 0 : Math.PI)]); }
    [yacht, motor].forEach((g, k) => { const im = many(g, vm, Y[k], (d, [x, z, r]) => { d.position.set(x, SEA + .15, z); d.rotation.y = r; }); im.material.side = X.DoubleSide; });
    { const g = new X.BoxGeometry(5.4, 3.4, 104), m = new X.Mesh(g, cm); m.position.set(pier.x + out[0] * 48, SEA + .1, pier.z + out[1] * 48); m.rotation.y = pier.r + Math.PI / 2; S.add(m); }
    const PS = []; for (let k = 0; k < 900 && PS.length < 130; k++) { const d = rnd() < .62 ? vary(3440, len) : vary(0, 480), i = Math.round(d / m1) % N, o = -vary(27, shore[i] - 5), x = P[i].x + D[i].z * o, z = P[i].z - D[i].x * o, h = H(x, z); if (steep[i] > .35 || h < SEA + .8 || q0.d < 24 || flat(x, z) || PS.some((b) => (b[0] - x) ** 2 + (b[2] - z) ** 2 < 14)) continue; PS.push([x, h, z]); }
    many(new X.ConeGeometry(1.55, .62, 8, 1, true).translate(0, 2.25, 0), new X.MeshLambertMaterial({ side: X.DoubleSide }), PS, (d, [x, y, z], k, c) => { d.position.set(x, y, z); d.rotation.set(vary(-.12, .12), rnd() * 6, vary(-.12, .12)); c.set([0xd8261f, 0xffffff, 0x1f6f9c, 0xf2c14b, 0xffffff][k % 5]); });
    many(model([[new X.CylinderGeometry(.04, .04, 2.4, 5).translate(0, 1.2, 0), 0xdedad0], [new X.BoxGeometry(.7, .12, 1.9).translate(1.1, .4, 0), 0xffffff], [new X.BoxGeometry(.7, .6, .12).translate(1.1, .7, -.9), 0xffffff], [new X.BoxGeometry(.7, .03, 1.9).translate(-1.2, .06, .1), 0xe2574c]]), vm, PS, (d, [x, y, z]) => { d.position.set(x, y, z); d.rotation.y = rnd() * 6; });
    { const a = at((tun.u + tun.u2) / 2 * len + L0 * m1, -66), y = H(a.x, a.z) - 1.5, band = pic(8, 128, (g) => { for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? '#c4231d' : '#f4f1ea'; g.fillRect(0, k * 25.6, 8, 26); } }), g = new X.Group(); g.position.set(a.x, y, a.z);
      g.add(new X.Mesh(new X.CylinderGeometry(2.5, 4, 25, 18, 1, true).translate(0, 12.5, 0), new X.MeshLambertMaterial({ map: band })), new X.Mesh(model([[new X.CylinderGeometry(3.7, 3.4, .7, 18).translate(0, 25.2, 0), 0x2c2f33], [new X.CylinderGeometry(1.9, 1.9, 3.2, 12).translate(0, 27.1, 0), 0xcfdfe6], [new X.ConeGeometry(2.7, 2.2, 14).translate(0, 29.8, 0), 0xb0201a], [new X.BoxGeometry(12, 5, 8).translate(8, 2.6, 0), 0xf6f1e6], [new X.ConeGeometry(7.6, 2.6, 4).rotateY(Math.PI / 4).scale(1.2, 1, .8).translate(8, 6.4, 0), 0xb4562f]]), vm));
      const glow = pic(64, 64, (c) => { const r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,246,214,1)'); r.addColorStop(.25, 'rgba(255,226,160,.5)'); r.addColorStop(1, 'rgba(255,214,140,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }), s = new X.Sprite(new X.SpriteMaterial({ map: glow, blending: X.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.position.y = 27; g.add(s);
      const ray = new X.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: .1, blending: X.AdditiveBlending, depthWrite: false, side: X.DoubleSide, fog: false }), turn = new X.Group(); for (const e of [1, -1]) { const c = new X.Mesh(new X.CylinderGeometry(.7, 9, 190, 10, 1, true).rotateX(-Math.PI / 2 * e).translate(0, 0, 95 * e), ray); turn.add(c); } turn.position.y = 27; g.add(turn); S.add(g);
      lamp = (t) => { turn.visible = tm > 0; turn.rotation.y = t * .7; ray.opacity = tm === 2 ? .1 : .05; s.scale.setScalar(tm === 2 ? 26 : tm === 1 ? 16 : 5); }; lamp(0); }
    // Boards along the start.
    const ad = pic(1024, 64, (g) => { g.fillStyle = '#121316'; g.fillRect(0, 0, 1024, 64); g.fillStyle = '#c8102e'; g.fillRect(512, 0, 512, 64); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'italic 800 36px sans-serif'; g.fillText('VIRT TECHNOLOGIES', 256, 45); g.fillText('RIFT3', 768, 45); }, true), am = new X.MeshBasicMaterial({ map: ad, side: X.DoubleSide }); ad.repeat.x = 6;
    for (const [sd, zc, l] of [[1, 10, 240], [-1, 30, 150]]) { const o = new X.Mesh(new X.PlaneGeometry(l, 1.2), am); o.position.set(sd * ow(11.8), .8, zc); o.rotation.y = -sd * Math.PI / 2; S.add(o); }
  }
  MAPS[0].build = function () { MAPKIT.common({ ground: island, stands() { stand(1, 16, 10, 240); stand(-1, 7, 30, 150); } }); };
  window.COAST = { /** The island's own colour, for the piece of it over the tunnel (stunts.js). */ skin: () => again && again(), water, model, time: U };
})();
