// The Rift Gates, the Recall Stations and the lifts of Riftfall, as they look: a storm held in a frame of armour steel, one
// colour for each pair; a field gantry with folded arms that brings a squad back; and platforms that climb a mast up to a roof.
// What they do is in shared/riftsim.js. Built with the carrier's plates (riftcarrier.js), no files to load.
(() => {
  const X = THREE, HUE = ['#2fa8ff', '#ff8a1f', '#ff3f9e'], PI = Math.PI;
  const VS = 'varying vec2 vU;varying vec3 vP,vE;\n#include <common>\n#include <logdepthbuf_pars_vertex>\nvoid main(){vU=uv;vP=position;vec3 e=cameraPosition-modelMatrix[3].xyz;vE=vec3(dot(modelMatrix[0].xyz,e),dot(modelMatrix[1].xyz,e),dot(modelMatrix[2].xyz,e));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}';
  // The rift: three banks of cloud at real distances behind the frame, so it has depth as you drive past, a light far inside, and lightning that crawls along the steel.
  const FS = `uniform sampler2D uN;uniform float uT,uA,uB;uniform vec3 uC;varying vec3 vP,vE;
    #include <common>
    #include <logdepthbuf_pars_fragment>
    vec2 turn(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
    float bank(vec2 p,float z,float t){vec2 q=turn(p,t*.05+z)*z;vec2 w=texture2D(uN,q*.6+vec2(t*.011,-t*.007)).rg-.5;return texture2D(uN,q+w*.34+vec2(-t*.014,t*.009)).r;}
    float bolt(vec2 p,float t){vec2 w=texture2D(uN,p*.05+t*.013).rg-.5;float n=texture2D(uN,p*.032+w*.3+vec2(t*.021,-t*.017)).g;return 1.-smoothstep(0.,.022,abs(n-.5));}
    void main(){vec2 p=vP.xy-vec2(0.,4.4);vec3 d=vP-vE;vec2 sl=clamp(d.xy/max(abs(d.z),.001),-1.6,1.6);
      vec2 f=vec2(abs(vP.x),vP.y);float sd=max(max(f.x-5.3,f.y-8.9),dot(f-vec2(5.3,5.6),vec2(.8321,.5547)));
      vec2 p1=p+sl*1.6,p2=p+sl*6.,p3=p+sl*15.;float c1=bank(p1,.055,uT*1.5),c2=bank(p2,.038,uT),c3=bank(p3,.024,uT*.7);
      vec3 pale=mix(uC,vec3(1.),.55);float core=exp(-dot(p3,p3)*.011)*(.9+uB),far=exp(-dot(p3,p3)*.05);
      vec3 c=uC*uC*.04+uC*(.12*c3+.3*core)+pale*core*smoothstep(.2,.75,c3)*1.25+vec3(1.)*far*.55;
      float a2=smoothstep(.42,.66,c2);c=mix(c,uC*(.06+.3*core)+vec3(.012,.014,.02),a2*.72);c+=uC*core*.55*a2*(1.-a2)*2.;
      float a1=smoothstep(.5,.74,c1);c=mix(c,uC*.055+vec3(.014,.016,.022),a1*.55);
      float fl=pow(max(0.,sin(uT*2.3+c3*9.)*sin(uT*3.7+1.)),6.);c+=pale*bolt(p2,uT*2.)*fl*.9*(1.-a1);c+=uC*fl*.12*c2;
      float edge=exp(sd*1.15),arc=bolt(p*1.7+7.,uT*5.)*exp(sd*.75);c+=uC*edge*(.22+.5*c1*c1)+pale*arc*(.9+.8*uB)+pale*exp(sd*7.)*.5*(.5+c1);c+=pale*uB*.3*core;
      float full=smoothstep(.3,.95,uA),thin=clamp(edge*c1*.5+arc,0.,1.)*uA*2.;float al=mix(thin,.985,full)*(1.-smoothstep(-.05,.12,sd));
      gl_FragColor=vec4(c*mix(.8,1.,full),al);
      #include <logdepthbuf_fragment>
    }`;
  let cloud = null;
  /** Clouds that repeat without a seam, two different ones in red and green. */
  function clouds() {
    if (cloud) return cloud; const W = 256, D = new Uint8Array(W * W * 4), V = [new Float32Array(W * W), new Float32Array(W * W)]; let s = 4711; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (const v of V) { let amp = .5; for (let n = 4; n <= 128; n *= 2, amp *= .53) { const L = Float32Array.from({ length: n * n }, R), st = W / n; for (let y = 0, i = 0; y < W; y++) { const gy = y / st | 0, fy = y / st - gy, ky = fy * fy * (3 - 2 * fy), a = gy * n, b = (gy + 1) % n * n; for (let x = 0; x < W; x++, i++) { const gx = x / st | 0, fx = x / st - gx, k = fx * fx * (3 - 2 * fx), h = (gx + 1) % n, p = L[a + gx] + (L[a + h] - L[a + gx]) * k, q = L[b + gx] + (L[b + h] - L[b + gx]) * k; v[i] += (p + (q - p) * ky) * amp; } } } }
    for (let i = 0; i < W * W; i++) { D[i * 4] = Math.max(0, Math.min(255, (V[0][i] - .22) * 400)); D[i * 4 + 1] = Math.max(0, Math.min(255, (V[1][i] - .22) * 400)); D[i * 4 + 3] = 255; }
    cloud = new X.DataTexture(D, W, W, X.RGBAFormat); cloud.wrapS = cloud.wrapT = X.RepeatWrapping; cloud.magFilter = X.LinearFilter; cloud.minFilter = X.LinearMipmapLinearFilter; cloud.generateMipmaps = true; cloud.needsUpdate = true; return cloud;
  }
  let set = null;
  const box = (a, h, b, x = 0, y = 0, z = 0) => new X.BoxGeometry(a, h, b).translate(x, y + h / 2, z);
  /** Many pieces of one colour as one mesh. */
  function join(list, mat) { let n = 0; const P = [], N = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; P.push(g.attributes.position.array); N.push(g.attributes.normal.array); n += g.attributes.position.array.length; } const p = new Float32Array(n), q = new Float32Array(n); let o = 0; P.forEach((a, i) => { p.set(a, o); q.set(N[i], o); o += a.length; }); const g = new X.BufferGeometry(); g.setAttribute('position', new X.BufferAttribute(p, 3)); g.setAttribute('normal', new X.BufferAttribute(q, 3)); const m = new X.Mesh(g, mat); m.receiveShadow = true; return m; }
  const paint = (c) => new X.MeshLambertMaterial({ color: c }), glow = (c) => new X.MeshBasicMaterial({ color: c });

  // Steel that the rift (or the lamps of a station) really lights: light falls on what faces it and fades with distance.
  let plate = null; function steel(u, down) {
    plate = plate || RIFTCARRIER.kit.armour(); const m = new X.MeshStandardMaterial({ map: plate, vertexColors: true, roughness: .68, metalness: .3 }); m.customProgramCacheKey = () => 'riftsteel' + (down ? 1 : 0);
    m.onBeforeCompile = (sh) => { sh.uniforms.uC = u.uC; sh.uniforms.uA = u.uA; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;vM=normal;');
      sh.fragmentShader = 'varying vec3 vL,vM;uniform vec3 uC;uniform float uA;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `{vec3 to=${down ? 'vec3(clamp(vL.x,-3.6,3.6),6.2,clamp(vL.z,-3.6,3.6))' : 'vec3(clamp(vL.x,-3.4,3.4),clamp(vL.y,1.,7.4),0.)'}-vL;float r=length(to);totalEmissiveRadiance+=diffuseColor.rgb*uC*uA*max(0.,dot(normalize(vM),to/r))*${down ? '5./(4.+r*r)' : '14./(5.+r*r)'};}`).replace('#include <fog_fragment>', VALLEY.kit.HAZE || '#include <fog_fragment>'); }; return m;
  }
  const GY = '#565b61', DK = '#24262a', PL = '#9a9c9b', RED = '#8e2a20', YL = '#a37a1a', CON = '#7d7a73', CU = '#7a4a2a';
  const kit = () => { const f = RIFTCARRIER.kit.plates(); f.bar = (x0, y0, x1, y1, t, d, z, col) => f.box(Math.hypot(x1 - x0, y1 - y0), t, d, (x0 + x1) / 2, (y0 + y1) / 2, z, col, Math.atan2(y1 - y0, x1 - x0));
    // a rod between any two points; a cable that hangs; a square beam between any two points
    f.pipe = (a, b, r, col, n = 8) => { const A = new X.Vector3(...a), B = new X.Vector3(...b), l = A.distanceTo(B), g = new X.CylinderGeometry(r, r, l, n).applyMatrix4(new X.Matrix4().makeRotationFromQuaternion(new X.Quaternion().setFromUnitVectors(new X.Vector3(0, 1, 0), B.clone().sub(A).normalize()))).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return f.put(g, col); };
    f.cable = (a, m, b, r = .07, col = '#121315') => f.put(new X.TubeGeometry(new X.QuadraticBezierCurve3(new X.Vector3(...a), new X.Vector3(...m), new X.Vector3(...b)), 12, r, 6), col); return f; };
  let gateG = null, stopG = null;
  /** A gate: two armoured columns, a cut-off arch of steel, coils that feed it, and teeth that hold the storm in place. */
  function frame(u, hue) {
    if (!gateG) {
      const f = kit(), L = kit(), W = kit(); f.box(16.4, 1.7, 7, 0, -.79, 0, CON); f.box(10.4, .05, 5.6, 0, .075, 0, DK); for (let k = 0; k < 9; k++) f.box(10.2, .03, .16, 0, .11, -2.4 + k * .6, '#35383c');
      for (const e of [-1, 1]) for (let k = 0; k < 12; k++) f.box(.84, .03, .34, -4.7 + k * .855, .105, e * 3.1, k % 2 ? YL : '#17181a');
      const run = [[5.95, .2, 5.95, 5.8], [5.95, 5.8, 3.45, 9.55], [3.6, 9.55, 0, 9.55]];
      for (const s of [-1, 1]) {
        // column: a dark spine, plates bolted on, a foot, a brace behind
        f.box(1.1, 6.2, 1.5, s * 6.05, 3.1, 0, DK); f.box(1.9, 1.1, 3.3, s * 6.25, .6, 0, GY); f.box(1.6, .5, 2.7, s * 6.2, 1.4, 0, DK); for (const e of [-1, 1]) { f.box(1.34, 1.5, .28, s * 6.1, 2.55, e * .86, PL); f.box(1.34, 1.75, .28, s * 6.1, 4.5, e * .86, GY); f.box(1.36, .16, .3, s * 6.1, 3.44, e * .87, RED); for (let k = 0; k < 5; k++) f.box(.27, .34, .04, s * (5.6 + k * .32), .62, e * 1.67, k % 2 ? '#17181a' : YL); f.pipe([s * 6.62, .9, e * 1.45], [s * 6.62, 5.2, e * 1.22], .09, '#8d9093'); f.pipe([s * 6.62, .9, e * 1.45], [s * 6.62, 3, e * 1.34], .15, DK); f.box(.4, .34, .5, s * 6.62, 5.2, e * 1.14, DK); for (let k = 0; k < 7; k++) f.box(.36, .05, .09, s * 6.1, 1.95 + k * .5, e * 1.06, '#17181a'); }
        f.bar(s * 7.55, .3, s * 6.6, 5.6, .5, 1, 0, GY);
        // the coils: copper round a core, on brackets, with cables down to the foot
        for (const e of [-1, 1]) { f.rod(.2, 2.3, s * 7, 6.1, e * .55, DK); for (let k = 0; k < 7; k++) f.put(new X.TorusGeometry(.29, .085, 5, 12).rotateX(PI / 2).translate(s * 7, 5.25 + k * .27, e * .55), CU); f.rod(.3, .22, s * 7, 7.3, e * .55, PL); f.cable([s * 7, 7.4, e * .55], [s * 6.9, 8.9, e * .8], [s * 5, 8.2, e * .5]); f.cable([s * 7, 4.95, e * .55], [s * 8.1, 2.6, e * 1.3], [s * 7.1, .5, e * 1.5]); }
        // the arch: a dark core with separate plates over it
        for (const [i, [x0, y0, x1, y1]] of run.entries()) { if (!i) continue; f.bar(s * x0, y0, s * x1, y1, 1, 1.3, 0, DK); const n = 2; for (let k = 0; k < n; k++) { const a = (k + .06) / n, b = (k + .94) / n; f.bar(s * (x0 + (x1 - x0) * a), y0 + (y1 - y0) * a, s * (x0 + (x1 - x0) * b), y0 + (y1 - y0) * b, 1.24, 1.62, 0, (k + i) % 2 ? GY : PL); } }
        f.box(1.5, 1.3, 1.9, s * 5.95, 5.85, 0, DK, s * .5); f.box(1.3, 1.2, 1.85, s * 3.5, 9.5, 0, DK, s * .5);
        // teeth and the hot tips on them
        for (const [x, y, t] of [[5.3, 1.6, 0], [5.3, 3.1, 0], [5.3, 4.6, 0], [4.75, 6.45, .59], [3.85, 7.8, .59], [2.1, 8.92, PI / 2], [.7, 8.92, PI / 2]]) { const c = Math.cos(t), n = Math.sin(t); f.box(.5, .42, .7, s * (x + .16 * c), y + .16 * n, 0, '#17181a', s * t); L.box(.07, .2, .42, s * (x - .11 * c), y - .11 * n, 0, '#ffffff', s * t); }
        for (const e of [-1, 1]) { f.box(.5, .34, .4, s * 4.8, 9, e * 1.05, DK); W.box(.38, .24, .04, s * 4.8, 9, e * 1.27, '#fff1d2'); } f.pipe([s * 1.5, 10, 0], [s * 1.5, 12.2, 0], .035, '#3a3d42', 5); W.box(.14, .14, .14, s * 1.5, 12.25, 0, '#ff2a18');
      } f.box(2.1, .9, 1.5, 0, 10.4, 0, GY); for (const e of [-1, 1]) for (let k = 0; k < 5; k++) f.box(1.6, .06, .06, 0, 10.15 + k * .13, e * .77, '#17181a'); gateG = [f, L, W].map((q) => q.geo());
    }
    const lamp = glow(hue), g = new X.Group(); gateG.forEach((q, k) => { const o = new X.Mesh(q, k ? k > 1 ? white() : lamp : steel(u)); o.receiveShadow = !k; g.add(o); }); return [g, lamp];
  }
  let wm = null; const white = () => wm || (wm = new X.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  let word = null; const sign = () => word || (word = new X.MeshStandardMaterial({ transparent: true, roughness: .75, metalness: .1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, map: VALLEY.kit.pic(512, 96, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = '#e4e2da'; g.font = '900 74px Inter,system-ui,sans-serif'; g.textBaseline = 'middle'; g.fillText('RECALL', 14, 50, 330); g.font = '800 30px Inter,system-ui,sans-serif'; g.fillText('RIFT', 372, 34); g.fillText('UNIT', 372, 66); g.globalCompositeOperation = 'destination-out'; let s = 9; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 520; k++) { g.fillStyle = `rgba(0,0,0,${R() * .7})`; g.fillRect(R() * W, R() * H, 1 + R() * 14, 1 + R() * 2.5); } }) }));
  /** A Recall Station: four columns on a concrete pad, a truss over it, a machine in the middle with its arms folded, a mast with a dish. */
  function station(u) {
    if (!stopG) {
      const f = kit(), L = kit(), W = kit(); f.put(new X.CylinderGeometry(9.3, 9.6, 1.6, 8).rotateY(PI / 8).translate(0, -.66, 0), CON); f.box(8.6, .05, 8.6, 0, .165, 0, DK); for (let k = 0; k < 13; k++) f.box(8.3, .025, .12, 0, .19, -3.9 + k * .65, '#35383c');
      for (let q = 0; q < 4; q++) { const c = [1, 0, -1, 0][q], n = [0, 1, 0, -1][q], P = (x, z) => [x * c - z * n, x * n + z * c], B = (w, h, d, x, y, z, col) => { const [a, b] = P(x, z); return f.box(q % 2 ? d : w, h, q % 2 ? w : d, a, y, b, col); };
        for (let k = 0; k < 10; k++) B(.8, .03, .3, -3.65 + k * .81, .19, 4.6, k % 2 ? YL : '#17181a');
        // a column: H-shaped steel on a concrete foot, a ram on the outside
        B(1.7, .8, 1.7, 6.1, .4, 6.1, CON); B(1.2, .22, 1.2, 6.1, .9, 6.1, DK); B(.22, 5.2, .8, 6.1, 3.5, 6.1, DK); for (const e of [-1, 1]) B(.86, 5.2, .16, 6.1, 3.5, 6.1 + e * .42, GY); for (let k = 0; k < 4; k++) B(.88, .3, .9, 6.1, 1.25 + k * .3, 6.1, k % 2 ? '#17181a' : YL); B(1.1, 1, 1.1, 6.1, 6.4, 6.1, GY); B(1.14, .14, 1.14, 6.1, 6.1, 6.1, RED);
        { const [a, b] = P(7, 7), [a1, b1] = P(6.45, 6.45); f.pipe([a, .5, b], [a1, 5.9, b1], .1, '#a4a7aa'); f.pipe([a, .5, b], [(a + a1) / 2, 3.1, (b + b1) / 2], .18, DK); }
        // one side of the truss: two chords, posts and diagonals
        B(11.2, .26, .42, 0, 6.86, 6.1, GY); B(11.2, .26, .42, 0, 5.94, 6.1, GY); for (let k = 0; k < 8; k++) { const x = -5.6 + k * 1.4, [a, b] = P(x, 6.1), [a1, b1] = P(x + 1.4, 6.1); f.pipe([a, k % 2 ? 6.8 : 6, b], [a1, k % 2 ? 6 : 6.8, b1], .07, '#6d7278', 5); }
        B(3.7, .8, .14, 0, 6.4, 6.36, '#2b2e33'); for (const e of [-1, 1]) { const [a, b] = P(e * 4.4, 6.34); (q % 2 ? L.box(.05, .12, 1.7, a, 5.94, b, '#ffffff') : L.box(1.7, .12, .05, a, 5.94, b, '#ffffff')); }
        // flood lamps under it
        for (const e of [-1, 1]) { const [a, b] = P(e * 3.1, 5.75); B(.62, .3, .5, e * 3.1, 5.7, 5.75, DK); W.box(.42, .04, .36, a, 5.53, b, '#fff1d2'); }
        // girders to the middle, and an arm folded up against them
        B(.34, .5, 4.6, 0, 6.42, 3.7, DK); { const p = (x, y, z) => { const [a, b] = P(x, z); return [a, y, b]; }; f.pipe(p(-.55, 5.95, 1.7), p(.55, 5.95, 1.7), .3, PL, 12); f.pipe(p(0, 5.95, 1.7), p(0, 5.25, 3.9), .17, GY); f.pipe(p(.24, 6, 2), p(.24, 5.4, 3.7), .055, '#a4a7aa', 6); f.pipe(p(-.34, 5.25, 3.9), p(.34, 5.25, 3.9), .24, DK, 12); f.pipe(p(0, 5.25, 3.9), p(0, 4.15, 2.5), .12, PL); f.pipe(p(0, 4.15, 2.5), p(0, 3.85, 2.15), .06, '#17181a', 6); f.cable(p(-.3, 6.2, 1.4), p(-.5, 4.7, 3), p(-.2, 5.2, 3.9), .045); }
      }
      f.box(3, .9, 3, 0, 6.35, 0, GY); f.box(2.3, .5, 2.3, 0, 5.7, 0, DK); f.box(1.9, .5, 1.9, 0, 7, 0, DK); f.rod(.75, .3, 0, 5.36, 0, PL, 'y', .95, 20); L.put(new X.CylinderGeometry(.6, .6, .05, 20).translate(0, 5.2, 0), '#ffffff'); for (const e of [-1, 1]) for (let k = 0; k < 5; k++) f.box(2.2, .06, .06, 0, 6.1 + k * .13, e * 1.52, '#17181a');
      // the cabinet by one foot, the mast and the dish on the other corner
      f.box(.9, 1.7, .7, 6.1, 1.75, 5.2, PL); f.box(.94, .1, .74, 6.1, 2.62, 5.2, DK); L.box(.5, .32, .02, 6.1, 2.15, 4.84, '#ffffff'); f.cable([6.1, 2.6, 5.4], [6.5, 4.5, 5.6], [6.1, 6, 5.8]);
      for (const [a, b] of [[-.28, -.28], [.28, -.28], [0, .32]]) f.pipe([-6.1 + a, 6.8, -6.1 + b], [-6.1 + a * .5, 12.4, -6.1 + b * .5], .055, '#83878b', 5); for (let k = 0; k < 9; k++) { const y = 7 + k * .6, t = 1 - k / 18; f.pipe([-6.1 - .28 * t, y, -6.1 - .28 * t], [-6.1 + .28 * t, y + .6, -6.1 - .28 * t], .03, '#83878b', 4); f.pipe([-6.1 + .28 * t, y, -6.1 - .28 * t], [-6.1, y + .6, -6.1 + .32 * t], .03, '#83878b', 4); }
      { const dish = new X.SphereGeometry(1.5, 18, 5, 0, PI * 2, 0, .72), back = dish.clone().scale(.98, .98, .98); { const i = back.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } back.computeVertexNormals(); } for (const g of [dish, back]) f.put(g.translate(0, -1.5, 0).rotateX(-2.2).rotateY(.8).translate(-6.1, 10.2, -5.6), '#b9bab6'); f.pipe([-6.1, 10.2, -6.1], [-6.1, 10.2, -5.6], .12, DK); }
      f.pipe([-5.6, 6.9, -6.1], [-5.6, 11, -6.1], .03, '#3a3d42', 4); W.box(.16, .16, .16, -6.1, 12.5, -6.1, '#ff2a18'); stopG = [f, L, W].map((q) => q.geo());
      const S = [0, 1, 2, 3].map((k) => new X.PlaneGeometry(3.5, .66).translate(0, 6.4, 6.45).rotateY(k * PI / 2).toNonIndexed()), P = [], N = [], U = []; for (const g of S) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); } const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new X.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(U, 2)); stopG.push(g);
    }
    const lamp = glow('#2fe07a'), g = new X.Group(); [steel(u, true), lamp, white(), sign()].forEach((m, k) => { const o = new X.Mesh(stopG[k], m); o.receiveShadow = !k; g.add(o); }); return [g, lamp];
  }
  function platform(q) {
    const g = new X.Group(), a = 3.8, b = 4.4, yl = [], dk = [], pl = [], wh = []; pl.push(box(2 * a, .16, 2 * b, 0, -.18, 0)); dk.push(box(2 * a - .8, .5, 2 * b - .8, 0, -.68, 0)); for (const s of [-1, 1]) yl.push(box(.22, .22, 2 * b, s * (a - .1), -.14, 0));
    for (let k = 0; k < 8; k++) (k % 2 ? dk : yl).push(box(2 * a / 8, .02, .5, -a + (k + .5) * a / 4, 0, -b + .3)); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) wh.push(new X.BoxGeometry(1.7, .02, .32).rotateY(s * .65).translate(s * .66, .01, -1.6 + k * 1.3));
    const lamp = glow(0x4dff88); g.add(join(pl, paint(0x2a2d31)), join(dk, paint(0x0d0e10)), join(yl, paint(0xa87a10)), join(wh, paint(0x9a958a)), join([box(.3, .3, .3, a - .1, .1, -b + .2), box(.3, .3, .3, -a + .1, .1, -b + .2)], lamp));
    const m = new X.Group(), h = q.top - q.base + 2.2, st = [], ye = []; for (const s of [-1, 1]) { for (const e of [-.22, .22]) st.push(box(.14, h, .14, s * (a + .35), -.2, b - .5 + e)); for (let y = .6; y < h; y += 1.2) st.push(new X.BoxGeometry(.08, .1, .6).rotateX(y % 2.4 < 1.2 ? .7 : -.7).translate(s * (a + .35), y, b - .5)); ye.push(box(.6, .5, .8, s * (a + .35), h - .3, b - .5)); } st.push(box(2 * a + .8, .3, .3, 0, h - .2, b - .5));
    m.add(join(st, paint(0x24272b)), join(ye, paint(0xa87a10))); return { g, m, lamp };
  }

  function build(root, sim) {
    const w = sim.w; set = { root, sim, gates: [], lifts: [], stops: [], flash: 0 };
    for (const g of w.gates) {
      const hue = HUE[g.i >> 1], u = { uN: { value: clouds() }, uT: { value: g.i * 7 }, uA: { value: 1 }, uB: { value: 0 }, uF: { value: 1 }, uC: { value: new X.Color(hue) } }, [f, lamp] = frame(u, hue);
      const tear = new X.Mesh(new X.PlaneGeometry(10.9, 9.1).translate(0, 4.55, 0), new X.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: X.DoubleSide })); tear.renderOrder = 6;
      const beam = new X.Mesh(new X.CylinderGeometry(.4, 1.5, 130, 10, 1, true).translate(0, 74, 0), new X.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform vec3 uC;uniform float uA,uB,uT,uF;varying vec2 vU;void main(){gl_FragColor=vec4(uC*(.2+.7*uB)*uA*uF*pow(1.-vU.y,2.)*(.85+.15*sin(vU.y*60.-uT*6.)),1.);\n#include <logdepthbuf_fragment>\n}', transparent: true, depthWrite: false, side: X.DoubleSide, blending: X.AdditiveBlending }));
      const pool = new X.Mesh(new X.CircleGeometry(9, 28).rotateX(-PI / 2), new X.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform vec3 uC;uniform float uA,uB;varying vec2 vU;void main(){float r=length(vU-.5)*2.;gl_FragColor=vec4(uC*uA*(.2+.4*uB)*pow(max(0.,1.-r),1.7),1.);\n#include <logdepthbuf_fragment>\n}', transparent: true, depthWrite: false, blending: X.AdditiveBlending })); pool.position.y = .13; pool.renderOrder = 4;
      const G = new X.Group(); G.position.set(g.x, g.y, g.z); G.rotation.y = g.ry; G.add(f, tear, pool, beam); root.add(G); set.gates.push({ g, G, near: [f, tear, pool], beam, u, lamp, hue: new X.Color(hue) });
    }
    for (const q of w.recalls) { const u = { uA: { value: 1 }, uC: { value: new X.Color('#2fe07a') } }, [G, lamp] = station(u); G.position.set(q.x, q.y, q.z); G.rotation.y = q.ry; root.add(G); set.stops.push({ q, G, u, lamp }); }
    for (const q of w.lifts) { const p = platform(q); for (const o of [p.g, p.m]) { o.position.set(q.x, q.base, q.z); o.rotation.y = q.ry; root.add(o); } set.lifts.push({ q, p }); }
  }
  /** Every picture. eye: where the camera is. */
  function tick(dt, eye) {
    if (!set) return; const S = set.sim, mix = (a, b, k) => a + (b - a) * k; for (const o of set.gates) {
      const s = S.rift(o.g.i), d = Math.hypot(o.g.x - eye.x, o.g.z - eye.z), to = s === 'shut' ? 0 : s === 'rest' ? .16 : 1, k = 1 - Math.exp(-5 * dt); o.u.uT.value += dt; o.u.uA.value = mix(o.u.uA.value, to, k); o.u.uB.value = mix(o.u.uB.value, s === 'open' ? 1 : 0, k); o.lamp.color.copy(o.hue).multiplyScalar(s === 'shut' ? .08 : s === 'rest' ? .3 + .2 * Math.sin(S.t * 5) : 1);
      const n = d < 620; for (const m of o.near) m.visible = n; o.near[1].visible = n && o.u.uA.value > .03; o.u.uF.value = Math.min(1, Math.max(0, (d - 110) / 200)); o.beam.visible = s !== 'shut' && s !== 'rest' && d < 1500 && d > 110;
    }
    const off = S.zone.i >= RIFTSIM.RECALL.shut; set.stops.forEach((o, i) => { const d = Math.hypot(o.q.x - eye.x, o.q.z - eye.z), s = S.recalls[i]; if (!(o.G.visible = d < 620)) return; o.lamp.color.set(s.back > 0 ? '#ff3a2a' : off ? '#151617' : s.held ? '#ff3a2a' : s.cool > 0 ? '#c97a1a' : s.t > 0 ? '#ffffff' : '#2fe07a').multiplyScalar(s.back > 0 || s.t > 0 && !off ? .7 + .3 * Math.sin(S.t * 9) : 1); o.u.uC.value.set('#fff1d2').lerp(o.lamp.color, off || s.back > 0 ? 1 : .45); });
    for (const { q, p } of set.lifts) { const d = Math.hypot(q.x - eye.x, q.z - eye.z); p.g.visible = p.m.visible = d < 520; p.g.position.y = q.y; p.lamp.color.set(q.go ? '#ffb03a' : '#4dff88'); }
  }
  let sheet = null;
  /** The world tears for a moment: the colour of the gate over the whole screen. */
  function flash(i) {
    if (!sheet) { sheet = document.createElement('div'); sheet.style.cssText = 'position:absolute;inset:0;z-index:30;pointer-events:none;opacity:0'; document.getElementById('stage').append(sheet); }
    sheet.style.background = `radial-gradient(circle,#fff 0,#ffffffe0 14%,${HUE[i >> 1]}d8 46%,${HUE[i >> 1]}a0 100%)`; sheet.style.transition = 'none'; sheet.style.opacity = '1'; void sheet.offsetWidth; sheet.style.transition = 'opacity .55s ease-out'; sheet.style.opacity = '0';
  }
  /** Where gate i leads to: the nearest place to the other end. */
  function leads(i) { const g = set.sim.w.gates[i ^ 1]; let b = '', bd = 1e9; for (const p of RIFTWORLD.PLACES) { const d = Math.hypot(p.x - g.x, p.z - g.z) - p.r; if (d < bd) { bd = d; b = p.n; } } return b; }
  window.RIFTGATE = { HUE, build, tick, flash, leads, drop() { set = null; if (sheet) { sheet.style.transition = 'none'; sheet.style.opacity = '0'; } } };
})();
