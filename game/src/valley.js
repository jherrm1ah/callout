// Two landscapes. Alpine Switchbacks: a green valley, dark forest on the slopes, rock walls with snow up high, and a concrete
// bridge that carries the road out of the tunnel and over the trees. Mesa Speedway: a canyon of layered rock close to the road,
// with drops to a road far below and flat-topped hills in a golden haze. The ground is one surface, coloured by the shader from
// its own height and slope, so it costs one picture and a few draw calls however far you can see.
(() => {
  if (typeof MAPS === 'undefined' || typeof strip !== 'function' || !window.MAPKIT) return;
  const X = THREE, TAU = Math.PI * 2, clamp = (n, a, b) => Math.max(a, Math.min(b, n)), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, vary = (a, b) => a + rnd() * (b - a);

  // ------------------------------------------------------------------ noise
  const hash = (a, b) => { let n = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  /** Smooth noise, 0 to 1. With `p` it repeats after p steps, for pictures without a seam. */
  function vn(x, y, p) {
    const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g), m = p ? (k) => ((k % p) + p) % p : (k) => k, i0 = m(i), i1 = m(i + 1), j0 = m(j), j1 = m(j + 1);
    const a = hash(i0, j0), b = hash(i1, j0), c = hash(i0, j1), d = hash(i1, j1); return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  }
  const fbm = (x, y, n = 4) => { let s = 0, a = .5, t = 0; for (let k = 0; k < n; k++) { s += a * vn(x, y); t += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s / t; };
  const ridge = (x, y, n = 5) => { let s = 0, a = .5, t = 0, w = 1; for (let k = 0; k < n; k++) { let r = 1 - Math.abs(2 * vn(x, y) - 1); r *= r; s += a * r * w; t += a; w = clamp(r * 1.6, 0, 1); x = x * 2.07 + 31.3; y = y * 2.07 + 11.9; a *= .5; } return s / t; };

  // ------------------------------------------------------------------ pictures
  const pic = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; if (rep) t.wrapS = t.wrapT = X.RepeatWrapping; t.anisotropy = 4; return t; };
  /** Four grey pictures in one: a, b, c and d each give a value from 0 to 1 for a point (u, v). */
  function four(S0, a, b, c, d) {
    const px = new Uint8Array(S0 * S0 * 4); for (let y = 0, i = 0; y < S0; y++) for (let x = 0; x < S0; x++, i += 4) { const u = x / S0, v = y / S0; px[i] = 255 * clamp(a(u, v, x, y), 0, 1); px[i + 1] = 255 * clamp(b(u, v, x, y), 0, 1); px[i + 2] = 255 * clamp(c(u, v, x, y), 0, 1); px[i + 3] = 255 * clamp(d(u, v, x, y), 0, 1); }
    const t = new X.DataTexture(px, S0, S0, X.RGBAFormat); t.wrapS = t.wrapT = X.RepeatWrapping; t.minFilter = X.LinearMipmapLinearFilter; t.magFilter = X.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
  }
  const cloudy = (u, v) => .5 * vn(u * 5, v * 5, 5) + .28 * vn(u * 11 + 3, v * 11, 11) + .22 * vn(u * 29, v * 29 + 7, 29);
  /** Tree tops from above: many small crowns, each lit from one side. */
  function crowns(S0) {
    const A = new Float32Array(S0 * S0).fill(.04), n = 23, c = S0 / n; for (let k = 0; k < n * n * 1.5; k++) { const cx = rnd() * S0, cy = rnd() * S0, r = c * vary(.5, .95), l = vary(.55, 1);
      for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const dx = (x - cx) / r, dy = (y - cy) / r, d = Math.hypot(dx, dy); if (d > 1) continue; const q = ((y + S0) % S0) * S0 + (x + S0) % S0, h = (1 - d) * l * (.72 - .5 * dx + .3 * dy) + .06; if (h > A[q]) A[q] = h; } }
    return A;
  }
  let alpT = null, mesT = null;
  function alpTex() {
    if (alpT) return alpT; const S0 = 256, C = crowns(S0);
    return alpT = four(S0, (u, v) => .35 * vn(u * 64, v * 64, 64) + .4 * vn(u * 128, v * 128, 128) + .25 * vn(u * 17, v * 17, 17), (u, v, x, y) => C[y * S0 + x],
      // Rock: broken into blocks and leaning layers, with thin dark cracks.
      (u, v) => { const w = vn(u * 5, v * 5, 5), e = (vn(u * 9, v * 26 + w, 26) + vn(u * 9 + 3, v * 26 + w, 26)) * .5, k1 = Math.abs(2 * vn(u * 13, v * 9, 26) - 1), k2 = Math.abs(2 * vn(u * 31, v * 23, 31) - 1); return .1 + .32 * vn(u * 7, v * 7, 7) + .3 * e + .28 * vn(u * 47, v * 63, 126) + .1 * hash(u * 256, v * 256) - (k1 < .07 ? .2 : 0) - (k2 < .08 ? .1 : 0); }, cloudy);
  }
  /** Trees for a crossed pair of flat pictures: spruce, pine, a broad tree, and a spruce with snow on it. */
  const trees = () => pic(1024, 512, (g) => {
    const needle = (ox, top, wide, snow, hue) => {
      g.fillStyle = '#2a1f16'; g.fillRect(ox + 122, 430, 12, 82); const rows = 34;
      for (let k = 0; k < rows; k++) { const t = k / (rows - 1), y = top + t * (468 - top), w = (wide * Math.pow(t, .86) + 4) * (.84 + .3 * hash(k, hue));
        for (const pass of [0, 1, 2]) for (let j = 0, n = (pass ? 20 : 12) + t * 46; j < n; j++) { const a = rnd() * 2 - 1, e = Math.abs(a), sun = a < 0 ? 1 : 0; if (pass === 2 && rnd() < (sun ? .5 : .82)) continue; const l = [5 + rnd() * 4, 9 + rnd() * 7 + sun * 4, 17 + rnd() * 8 + sun * 7][pass], x0 = ox + 128 + a * w, y1 = y + (8 + 17 * e + rnd() * 9) * [1, .8, .55][pass];
          g.strokeStyle = snow && pass === 2 ? `rgba(${222 + rnd() * 25},${229 + rnd() * 20},243,.95)` : `hsl(${hue + rnd() * 16},${15 + rnd() * 13}%,${l}%)`; g.lineWidth = [6, 2.4, 1.7][pass]; g.beginPath(); g.moveTo(ox + 128 + a * w * (pass ? .55 * rnd() + .2 : .2), y - 4); g.quadraticCurveTo(x0 - a * 7, y - 1, x0, y1); g.stroke(); } }
      g.lineWidth = 3; g.strokeStyle = `hsl(${hue},18%,14%)`; g.beginPath(); g.moveTo(ox + 128, top - 16); g.lineTo(ox + 128, top + 30); g.stroke();
    };
    needle(0, 26, 92, false, 92); needle(768, 26, 88, true, 108);
    // A pine: bare stem, a loose crown high up.
    { const ox = 256; g.strokeStyle = '#4a3222'; g.lineWidth = 11; g.beginPath(); g.moveTo(ox + 128, 512); g.quadraticCurveTo(ox + 134, 330, ox + 126, 120); g.stroke(); for (let k = 0; k < 26; k++) { const t = k / 25, y = 330 - t * 270, w = 78 * Math.sin(Math.PI * clamp(.22 + t * .74, 0, 1)) + 8, cx = ox + 128 + (rnd() - .5) * w * 1.5; for (let j = 0; j < 90; j++) { const a = rnd() * TAU, r = Math.sqrt(rnd()), x0 = cx + Math.cos(a) * r * 36, y0 = y + Math.sin(a) * r * 17, up = -Math.sin(a) * r; g.fillStyle = `hsl(${84 + rnd() * 18},${20 + rnd() * 12}%,${11 + 8 * up + rnd() * 8}%)`; g.fillRect(x0, y0, 5, 3); } } }
    // A broad tree: clumps of leaves, light on top and to the left.
    { const ox = 512; g.strokeStyle = '#3d2c20'; g.lineWidth = 15; g.beginPath(); g.moveTo(ox + 128, 512); g.lineTo(ox + 128, 330); g.stroke(); const C = []; for (let k = 0; k < 34; k++) { const a = rnd() * TAU, r = Math.sqrt(rnd()); C.push([ox + 128 + Math.cos(a) * r * 84, 230 + Math.sin(a) * r * 145, 24 + rnd() * 20]); } C.sort((p, q) => q[1] - p[1]);
      for (const [cx, cy, r] of C) { const lift = (375 - cy) / 290; for (let j = 0; j < 150; j++) { const a = rnd() * TAU, q = Math.sqrt(rnd()), dx = Math.cos(a) * q, dy = Math.sin(a) * q; g.fillStyle = `hsl(${70 + rnd() * 20},${28 + rnd() * 14}%,${10 + 13 * lift + 9 * (-dy * .7 - dx * .5) + rnd() * 7}%)`; g.fillRect(cx + dx * r - 2, cy + dy * r - 2, 4 + rnd() * 3, 4 + rnd() * 2); } } }
  });
  const concrete = () => pic(256, 256, (g, w, h) => { g.fillStyle = '#a9a7a1'; g.fillRect(0, 0, w, h); for (let k = 0; k < 2600; k++) { const v = rnd() < .5 ? 30 : 235; g.fillStyle = `rgba(${v},${v},${v},${rnd() * .09})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); }
    for (let k = 0; k < 26; k++) { const x = rnd() * w, y = rnd() * h * .3, q = g.createLinearGradient(0, y, 0, y + 150); q.addColorStop(0, 'rgba(50,48,42,.22)'); q.addColorStop(1, 'rgba(50,48,42,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + rnd() * 8, 150); } g.fillStyle = 'rgba(20,20,20,.32)'; g.fillRect(0, 0, 3, h); g.fillRect(0, 0, w, 2); }, true);

  // ------------------------------------------------------------------ the ground's own paint
  /** Where a place lies on the big sheet, 0 to 1: even squares in the middle, wider ones towards the horizon (the same sum as `sheetFar`). */
  const PLACE = 'uniform vec4 uL;float pl(float d){float a=abs(d);return sign(d)*(a<uL.z?a/uL.z*.62:.62+.38*pow((a-uL.z)/(uL.w-uL.z),.588235))*.5+.5;}';
  const LIT = (f) => f.replace('( gl_FrontFacing ) ? vLightFront : vLightBack', 'vLightFront').replace('( gl_FrontFacing ) ? vIndirectFront : vIndirectBack', 'vIndirectFront');      // the same light on both sides, so a sliver seen edge-on never flickers dark
  const HAZE = '#ifdef USE_FOG\nfloat far2=fogFar>500.?fogFar*2.5:fogFar;gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear*.6,far2,fogDepth)*(fogFar>500.?.9:1.));\n#endif';
  /**
   * Work the paint out once and keep it as a picture laid over the whole land. `paint` is GLSL that sets `vec3 c` from W (the place) and
   * n (which way it faces), and may put a number of its own in A. While racing the ground only looks its colour up, and adds a little grain close by.
   */
  function bake(geo, tex, paint, size, L) {
    const rt = new X.WebGLRenderTarget(size, size, { minFilter: X.LinearMipmapLinearFilter, magFilter: X.LinearFilter, generateMipmaps: true, depthBuffer: false, stencilBuffer: false }); rt.texture.anisotropy = 4;
    const m = new X.ShaderMaterial({ side: X.DoubleSide, depthTest: false, depthWrite: false, uniforms: { uT: { value: tex }, uL: { value: L } },
      vertexShader: PLACE + 'varying vec3 vW,vG;varying vec2 vU;void main(){vW=position;vG=normal;vU=uv;gl_Position=vec4(pl(position.x-uL.x)*2.-1.,pl(position.z-uL.y)*2.-1.,0.,1.);}',
      fragmentShader: 'uniform sampler2D uT;uniform vec4 uL;varying vec3 vW,vG;varying vec2 vU;void main(){float A=1.;vec3 W=vW,n=normalize(vG),c;\n' + paint + '\ngl_FragColor=vec4(sqrt(clamp(c,0.,1.)),A);}' });
    const sc = new X.Scene(), q = new X.Mesh(geo, m); q.frustumCulled = false; sc.add(q);
    const draw = () => { const w = R.getRenderTarget(); R.setRenderTarget(rt); R.render(sc, flat); R.setRenderTarget(w); }; const lost = () => setTimeout(draw, 0); R.domElement.addEventListener('webglcontextrestored', lost);
    draw(); geo.addEventListener('dispose', () => { rt.dispose(); m.dispose(); R.domElement.removeEventListener('webglcontextrestored', lost); }); return rt.texture;
  }
  const flat = new X.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /** The land while racing: the picture from `bake`, grain close by, and gravel where uv.x says the edge of the road is. */
  function ground(name, tex, map, L, gravel, wall, o, uni) {
    const m = new X.MeshLambertMaterial(Object.assign({ side: X.DoubleSide }, o)); m.customProgramCacheKey = () => 'valley-' + name;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uT = { value: tex }; sh.uniforms.uM = { value: map }; sh.uniforms.uL = { value: L }; Object.assign(sh.uniforms, uni);
      sh.vertexShader = PLACE + 'varying vec3 vW;varying float vV;varying vec2 vP;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vV=uv.x;vP=vec2(pl(vW.x-uL.x),pl(vW.z-uL.y));');
      sh.fragmentShader = Object.keys(uni || {}).map((k) => `uniform float ${k};`).join('') + 'uniform sampler2D uT;uniform sampler2D uM;varying vec3 vW;varying float vV;varying vec2 vP;\n' + LIT(sh.fragmentShader).replace('#include <map_fragment>', `{vec3 c=texture2D(uM,vP).rgb;c*=c;vec3 n=abs(normalize(cross(dFdx(vW),dFdy(vW))));vec4 e=texture2D(uT,(n.y>.62?vW.xz:n.x>n.z?vW.zy:vW.xy)*.13);float l=dot(c,vec3(.4)),k=1.-smoothstep(30.,170.,fogDepth);
        c*=mix(1.,n.y>.62?.42+1.16*e.r:${name==='mesa'?'1.':'.3+1.6*e.b'},k*(1.-min(.8,l)));${wall}${gravel}diffuseColor.rgb=c*diffuse;}`).replace('#include <fog_fragment>', HAZE);
    }; return m;
  }
  /** Loose rocks and small things: their own paint, worked out from where they stand. */
  function stone(name, tex, paint) {
    const m = new X.MeshLambertMaterial({ side: X.DoubleSide }); m.customProgramCacheKey = () => 'valley-' + name;
    m.onBeforeCompile = (sh) => { sh.uniforms.uT = { value: tex }; sh.vertexShader = 'varying vec3 vW;varying vec3 vG;varying float vV;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_INSTANCING\nmat4 gm=modelMatrix*instanceMatrix;\n#else\nmat4 gm=modelMatrix;\n#endif\nvW=(gm*vec4(transformed,1.)).xyz;vG=normalize(mat3(gm)*normal);vV=uv.x;');
      sh.fragmentShader = 'uniform sampler2D uT;varying vec3 vW;varying vec3 vG;varying float vV;\n' + LIT(sh.fragmentShader).replace('#include <map_fragment>', `{vec3 W=vW,n=normalize(vG),c;float V=vV;\n${paint}\ndiffuseColor.rgb=c*diffuse;}`).replace('#include <fog_fragment>', HAZE); }; return m;
  }
  // Steep faces are painted from the side, so the picture is never pulled out of shape.
  const SIDE = (name, k) => `vec3 ${name}w=abs(n);${name}w=${name}w*${name}w;float ${name}=texture2D(uT,W.zy*${k}).b*${name}w.x/(${name}w.x+${name}w.z+.001)+texture2D(uT,W.xy*${k}).b*${name}w.z/(${name}w.x+${name}w.z+.001);`;
  const ALP = `
    float big=texture2D(uT,W.xz*.0021).a,mid=texture2D(uT,W.xz*.013+.31).a,g2=texture2D(uT,W.xz*.031).r;
    float f=texture2D(uT,W.xz*.0165).g;
    ${SIDE('r', .011)}${SIDE('s', .052)}
    vec3 grass=mix(vec3(.05,.082,.018),vec3(.135,.142,.045),mid*.7+g2*.35);
    vec3 wood=mix(vec3(.01,.024,.012),vec3(.05,.085,.03),f)*(.8+.6*mid);
    float fm=smoothstep(.385,.46,big+(mid-.5)*.32+(1.-n.y)*.35);
    c=mix(grass,wood,fm);
    float t=r*.62+s*.5;vec3 rock=mix(vec3(.1,.1,.105),vec3(.47,.455,.43),smoothstep(.2,.85,t));
    c=mix(c,rock,1.-smoothstep(.7,.82,n.y+(mid-.5)*.2+(t-.5)*.18));
    float line=46.+(mid-.5)*36.+(s-.5)*10.;float sn=smoothstep(line-3.,line+6.,W.y)*smoothstep(.64,.8,n.y+(t-.5)*.4+smoothstep(120.,300.,W.y)*.07);
    c=mix(c,vec3(.7,.75,.82)*(.86+.2*g2),sn);
    float sh=texture2D(uT,W.xz*.0037+vec2(.17,.43)).a;c*=mix(.5,1.12,smoothstep(.4,.55,sh));
    c*=1.+1.1*max(0.,-dot(n,vec3(-.68,.39,.62)));`;                      // the side away from the sun gets light back from the snow around it
  // A face too steep to be seen from above, like the cut beside the tunnel: bare rock.
  const ALPW = 'c=mix(c,mix(vec3(.06,.06,.065),vec3(.5,.48,.45),e.b*e.b*1.5),k*(1.-smoothstep(.42,.62,n.y)));';
  const ALPG = 'c=mix(c,mix(vec3(.15,.14,.125),vec3(.29,.275,.245),e.r)*(1.+2.*max(0.,l-.2)),smoothstep(.3,.95,vV+(e.a-.5)*.5));';

  // ------------------------------------------------------------------ the shape of the land
  let rx, ry, rz, low;                                                      // the road, and how far the ground drops away under it
  function roadIn(lower) { rx = new Float32Array(N); ry = new Float32Array(N); rz = new Float32Array(N); low = new Float32Array(N); for (let i = 0; i < N; i++) { rx[i] = P[i].x; rz[i] = P[i].z; low[i] = lower ? lower(i) : 0; ry[i] = P[i].y - low[i]; } }
  const q0 = { d: 0, i: 0, y: 0, o: 0 };
  /** The nearest bit of road: how far, which sample, which side, and the height the land has between all the roads around. */
  function road(x, z) {
    let b = 1e12, bi = 0; for (let k = 0; k < N; k += 6) { const a = rx[k] - x, c = rz[k] - z, d = a * a + c * c; if (d < b) { b = d; bi = k; } }
    for (let j = -5; j <= 5; j++) { const k = (bi + j + N) % N, a = rx[k] - x, c = rz[k] - z, d = a * a + c * c; if (d < b) { b = d; bi = k; } }
    q0.d = Math.sqrt(b); q0.i = bi; q0.y = ry[bi]; q0.o = (x - rx[bi]) * D[bi].z - (z - rz[bi]) * D[bi].x;
    if (b < 32400) { let s = 0, w = 0; for (let k = bi % 2; k < N; k += 2) { const a = rx[k] - x, c = rz[k] - z, d = a * a + c * c + 4; const e = 1 / (d * d); s += e * ry[k]; w += e; } q0.y = s / w; }
    return q0;
  }
  const uOf = (i) => ((i - L0) / N % 1 + 1) % 1, metre = () => len / N;
  /** The far land, all in one sheet: small squares in the middle, larger ones towards the horizon. It sinks a little under the road. */
  function sheetFar(H, mat, n, half, reach, cx, cz, sink) {
    const V = new Float32Array((n + 1) * (n + 1) * 3), Y = new Float32Array((n + 1) * (n + 1)), at = (k) => { const s = k / n * 2 - 1, a = Math.abs(s); return Math.sign(s) * (a < .62 ? a / .62 * half : half + (reach - half) * Math.pow((a - .62) / .38, 1.7)); };
    for (let j = 0, p = 0; j <= n; j++) for (let i = 0; i <= n; i++, p += 3) { const x = cx + at(i), z = cz + at(j), h = H(x, z); V[p] = x; Y[p / 3] = sink(q0); V[p + 1] = h; V[p + 2] = z; }
    const I = new Uint32Array(n * n * 6); for (let j = 0, p = 0; j < n; j++) for (let i = 0; i < n; i++, p += 6) { const a = j * (n + 1) + i, b = a + n + 1; if ((i + j) & 1) { I[p] = a; I[p + 1] = b; I[p + 2] = a + 1; I[p + 3] = a + 1; I[p + 4] = b; I[p + 5] = b + 1; } else { I[p] = a; I[p + 1] = b; I[p + 2] = b + 1; I[p + 3] = a; I[p + 4] = b + 1; I[p + 5] = a + 1; } }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.BufferAttribute(V, 3)); g.setAttribute('uv', new X.BufferAttribute(new Float32Array((n + 1) * (n + 1) * 2), 2)); g.setIndex(new X.BufferAttribute(I, 1)); g.computeVertexNormals(); const m = new X.Mesh(g, mat || undefined); S.add(m);
    // Painted and lit as the land really is; only then pushed down where the finer land beside the road covers it.
    // Then it is cut into tiles, so what lies behind you or off to the side is not drawn, and it is drawn after everything that may hide it.
    m.finish = (mat) => { for (let k = 0; k < Y.length; k++) V[k * 3 + 1] -= Y[k]; g.attributes.position.needsUpdate = true; S.remove(m); const T1 = 6, w = Math.ceil(n / T1), box = new X.Box3(), v3 = new X.Vector3();
      for (let tj = 0; tj < T1; tj++) for (let ti = 0; ti < T1; ti++) { const out = []; box.makeEmpty(); for (let j = tj * w; j < Math.min(n, (tj + 1) * w); j++) for (let i = ti * w; i < Math.min(n, (ti + 1) * w); i++) { const p = (j * n + i) * 6; for (let q = 0; q < 6; q++) { const a = I[p + q]; out.push(a); box.expandByPoint(v3.set(V[a * 3], V[a * 3 + 1], V[a * 3 + 2])); } }
        const t = new X.BufferGeometry(); for (const k in g.attributes) t.setAttribute(k, g.attributes[k]); t.setIndex(new X.BufferAttribute(new Uint32Array(out), 1)); t.boundingSphere = box.getBoundingSphere(new X.Sphere()); const o = dim(new X.Mesh(t, mat)); o.renderOrder = 2; if (!ti && !tj) t.addEventListener('dispose', () => g.dispose()); S.add(o); } }; return m;
  }
  /** Rows across the road, from fn(i, side) => [[offset, height above the road, edge 0..1, pushed down by], ...]. `crisp` keeps the corners between the columns sharp. */
  function rows(i0, i1, side, fn, mat, crisp) {
    const V = [], U = [], I = [], Z = []; let c = 0; const R = i1 - i0;
    for (let k = 0; k <= R; k++) { const i = ((i0 + k) % N + N) % N, r = fn(i, side), d = D[i], p = P[i]; const put = ([o, y, e, z]) => { const w = o * side; Z.push(z || 0); V.push(p.x + d.z * w, p.y + y, p.z - d.x * w); U.push(e || 0, 0); }; c = r.length; if (crisp) for (let j = 0; j < c - 1; j++) { put(r[j]); put(r[j + 1]); } else r.forEach(put); }
    const add = (a, b, w) => (side > 0 ? I.push(a, a + w, b, b, a + w, b + w) : I.push(a, b, a + w, b, b + w, a + w)); if (crisp) { const w = (c - 1) * 2; for (let k = 0; k < R; k++) for (let j = 0; j < c - 1; j++) add(k * w + j * 2, k * w + j * 2 + 1, w); } else for (let k = 0; k < R; k++) for (let j = 0; j < c - 1; j++) add(k * c + j, k * c + j + 1, c);
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const a = g.attributes.position; Z.forEach((z, k) => z && a.setY(k, a.getY(k) - z)); const m = dim(new X.Mesh(g, mat)); m.receiveShadow = true; S.add(m); return m;
  }
  /** Land, rock and leaves go darker at night, so the headlights have something to do. */
  const dim = (m) => { if (m.material && m.material.customProgramCacheKey && String(m.material.customProgramCacheKey()).startsWith('valley')) m.onBeforeRender = () => { m.material.color.setScalar(tm === 2 ? .5 : 1); }; return m; };
  /** A shape pulled along the road from sample i0 to i1: prof is a list of corners [offset, height]. */
  function beam(i0, i1, prof, mat, tile = 5) {
    const V = [], U = [], I = [], n = prof.length, along = metre(), L = [0]; for (let j = 1; j < n; j++) L.push(L[j - 1] + Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]));
    for (let k = 0; k <= i1 - i0; k++) { const i = ((i0 + k) % N + N) % N, d = D[i], p = P[i]; for (let j = 0; j < n - 1; j++) for (const e of [j, j + 1]) { V.push(p.x + d.z * prof[e][0], p.y + prof[e][1], p.z - d.x * prof[e][0]); U.push(k * along / tile, L[e] / tile); } }
    const w = (n - 1) * 2; for (let k = 0; k < i1 - i0; k++) for (let j = 0; j < n - 1; j++) { const a = k * w + j * 2; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new X.Mesh(g, mat); m.receiveShadow = true; S.add(m); return m;
  }
  function many(geo, mat, list, fn) { const im = new X.InstancedMesh(geo, mat, Math.max(1, list.length)), d = new X.Object3D(), c = new X.Color(); im.count = list.length; dim(im); list.forEach((a, k) => { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); c.setRGB(1, 1, 1); fn(d, a, k, c); d.updateMatrix(); im.setMatrixAt(k, d.matrix); im.setColorAt(k, c); }); im.raycast = () => {}; im.frustumCulled = false; S.add(im); return im; }
  /** Two flat pictures crossed, lit as if the whole thing faced the sky, so neither side goes black. u0..u1: which part of the picture. */
  function cross(u0, u1) { const V = [], U = [], Q = [], I = []; for (const [a, b] of [[1, 0], [0, 1]]) { const k = V.length / 3; for (const [s, y] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { V.push(s * a, y, s * b); U.push(s < 0 ? u0 : u1, y); Q.push(0, 1, 0); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new X.Float32BufferAttribute(Q, 3)); g.setIndex(I); return g; }
  /** Three pictures around a middle, each leaning outwards, so a bush looks full from above too. */
  function tuft(u0, u1) { const V = [], U = [], Q = [], I = []; for (let j = 0; j < 3; j++) { const a = j * TAU / 3, c = Math.cos(a), s = Math.sin(a), k = V.length / 3; for (const [w, y] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { const o = -.12 + y * .46; V.push(w * c - o * s, y * .9, w * s + o * c); U.push(w < 0 ? u0 : u1, y); Q.push(0, 1, 0); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new X.Float32BufferAttribute(Q, 3)); g.setIndex(I); return g; }
  /** Leaves: lit from both sides alike, and fading into the haze as slowly as the hills behind them. */
  function leaves(map) { const m = new X.MeshLambertMaterial({ map, alphaTest: .42, side: X.DoubleSide }); m.customProgramCacheKey = () => 'valley-leaves'; m.onBeforeCompile = (sh) => { sh.fragmentShader = LIT(sh.fragmentShader).replace('#include <fog_fragment>', HAZE); }; return m; }

  // ------------------------------------------------------------------ Alpine Switchbacks
  const TUN = [.5425, .614], BR = [.7223, .854], DROP = 30;                      // the tunnel (stunts.js), the bridge, and how high it stands
  const inTun = (u) => u >= TUN[0] - .0005 && u <= TUN[1] + .0005;
  let skin = null, again = null;
  function alpine() {
    seed = 11; const cx = -170, cz = -8, tex = alpTex(), L = new X.Vector4(cx, cz, 550, 1650);
    const m1 = metre(), end = 26 / len; roadIn((i) => { const u = uOf(i); return DROP * sm((u - BR[0]) / end) * sm((BR[1] - u) / end); });
    const far = (x, z, d) => {
      const north = sm((z - 280) / 180), east = sm((x + 60) / 120), flat = mix(mix(-36, -11, east), 12 + clamp((-46 - x) / 185, 0, 1) * 48, north) + (fbm(x * .011, z * .011, 3) - .5) * 16;
      const up = sm((d - mix(150, 26, north)) / mix(520, 380, north)); return flat + up * (70 + 370 * ridge(x * .0021 + 3.1, z * .0021 + 8.4)) + sm((d - 60) / 200) * (ridge(x * .009, z * .009, 3) - .4) * 34;
    };
    const H = (x, z) => {
      const q = road(x, z), d = q.d, G = far(x, z, d); if (d > 178) return G; const u = uOf(q.i), away = clamp((d - 13) / 26, 0, 1);
      let h = mix(q.y - .08 + away * ((fbm(x * .035, z * .035, 3) - .42) * 13 + (vn(x * .16, z * .16) - .5) * 1.8), G, sm((d - 15) / 150));
      if (inTun(u)) h = Math.max(h, mix(P[q.i].y + 12.6 + (vn(x * .09, z * .09) - .3) * 3, h, sm((d - 17) / 40)));
      return h;
    };
    const land = sheetFar(H, null, [128, 168, 208][gfx] || 168, 550, 1650, cx, cz, (q) => inTun(uOf(q.i)) && q.d < 21 ? 26 : 9 * (1 - sm((q.d - 45) / 11)));
    const map = bake(land.geometry, tex, ALP, [1024, 1536, 2048][gfx] || 1024, L); again = () => ground('alp', tex, map, L, ALPG, ALPW); skin = again(); land.finish(skin);
    // Next to the road the land follows it exactly; further out it is the same land as the big sheet, which lies just under it there.
    const cols = [16, 20.5, 26, 33, 42, 52, 62];
    for (const s of [-1, 1]) rows(0, N, s, (i) => { const u = uOf(i), t = inTun(u), b = low[i]; const out = [[10.4, -.04 - b, b > 1 ? 0 : 1], [12.35, -.07 - b, b > 1 ? 0 : 1], [12.55, t ? 12.2 : -.1 - b, t || b > 1 ? 0 : .8]]; for (const o of cols) { const w = o * s, x = P[i].x + D[i].z * w, z = P[i].z - D[i].x * w; const h = H(x, z); out.push([o, h - P[i].y, 0, (o > 60 ? 3 : 0) + clamp((o - q0.d - .5) * .4, 0, 5)]); } return out; }, skin);   // past the middle between two stretches of road it dives under the other one's land
    rows(Math.round(L0 + BR[0] * N) - 2, Math.round(L0 + BR[1] * N) + 2, 1, (i) => [-10.4, -5, 0, 5, 10.4].map((o) => [o, -low[i] - .12, 0]), skin);          // the ground under the bridge

    // The bridge.
    const cm = new X.MeshStandardMaterial({ map: concrete(), roughness: .92, side: X.DoubleSide }), i0 = Math.round(L0 + BR[0] * N), i1 = Math.round(L0 + BR[1] * N), at = (k) => ((k % N) + N) % N;
    beam(i0, i1, [[-11.2, .01], [-12.6, .01], [-12.6, .42], [-13.05, .42], [-13.05, -1.1], [-6.6, -3.3], [6.6, -3.3], [13.05, -1.1], [13.05, .42], [12.6, .42], [12.6, .01], [11.2, .01]], cm);
    const steel2 = new X.MeshStandardMaterial({ color: 0xb9c0c6, metalness: .8, roughness: .35, side: X.DoubleSide }); for (const s of [-1, 1]) for (const y of [.74, 1.05]) beam(i0, i1, [[s * 12.8, y], [s * 12.8, y + .07], [s * 12.88, y + .07]], steel2);
    const posts = [], legs = [], lamps = []; for (let k = i0; k <= i1; k += Math.max(1, Math.round(5 / m1))) for (const s of [-1, 1]) posts.push([at(k), s]);
    for (let k = i0 + Math.round(17 / m1); k < i1 - 12 / m1; k += Math.round(34 / m1)) { legs.push(at(k)); lamps.push([at(k), k % 2 ? 1 : -1]); }
    const turn = (i) => Math.atan2(D[i].x, D[i].z), put = (d, i, o, y) => d.position.set(P[i].x + D[i].z * o, P[i].y + y, P[i].z - D[i].x * o);
    many(new X.BoxGeometry(.09, .68, .09), steel2, posts, (d, [i, s]) => put(d, i, s * 12.84, .74));
    const pier = new X.CylinderGeometry(1, 1.16, 1, 4, 1).rotateY(Math.PI / 4); many(pier, cm, legs.flatMap((i) => [[i, -1], [i, 1]]), (d, [i, s]) => { const o = s * 4.2, y = H(P[i].x + D[i].z * o, P[i].z - D[i].x * o), t = P[i].y - 3.2, h = Math.max(1, t - y + 3); put(d, i, o, 0); d.position.y = t - h / 2; d.rotation.y = turn(i); d.scale.set(1.9, h, 1.5); });
    many(new X.BoxGeometry(13.5, 1.5, 3), cm, legs, (d, i) => { put(d, i, 0, -3.6); d.rotation.y = turn(i); });
    many(new X.BoxGeometry(27, 9, 2.4), cm, [at(i0 - 1), at(i1 + 1)], (d, i) => { put(d, i, 0, -4.65); d.rotation.y = turn(i); });
    const lm = new X.MeshBasicMaterial({ toneMapped: false }), L1 = many(new X.BoxGeometry(1.5, .12, .5), lm, lamps, (d, [i, s]) => { put(d, i, s * 11.6, 8.1); d.rotation.y = turn(i); }); L1.onBeforeRender = () => lm.color.setScalar(tm === 2 ? 3 : tm === 1 ? 1.5 : .62);
    many(new X.CylinderGeometry(.07, .12, 8, 6), steel2, lamps, (d, [i, s]) => put(d, i, s * 12.8, 4.2));

    // The forest: thick on the slopes, open on the meadows, snow on the trees up high.
    const T = [[], [], [], []], px = alpTex().image, big = (x, z) => { const S0 = px.width, a = ((Math.floor(x * S0) % S0) + S0) % S0, b = ((Math.floor(z * S0) % S0) + S0) % S0; return px.data[(b * S0 + a) * 4 + 3] / 255; };
    const want = gfx < 1 ? 2000 : 4600; for (let k = 0, n = 0; n < want && k < want * 7; k++) {
      let x, z; if (k % 5 < 3) { const i = rnd() * N | 0, o = (rnd() < .5 ? -1 : 1) * (13.6 + 62 * Math.pow(rnd(), 1.3)); x = P[i].x + D[i].z * o; z = P[i].z - D[i].x * o; } else { x = cx + vary(-1, 1) * 480; z = cz + vary(-1, 1) * 700; }
      const h = H(x, z), i = q0.i, d = q0.d, u = uOf(i), on = low[i] > 2; if (d < (on ? 3 : 15.2) || inTun(u) && d < 21 || Math.abs(x) < 36 && Math.abs(z) < 120) continue; if (h > (d > 70 ? 66 : 128)) continue;
      const slope = Math.hypot(H(x + 4, z) - h, H(x, z + 4) - h) / 4; if (slope > .95) continue; const dens = big(x * .0021, z * .0021) + (big(x * .013 + .31, z * .013 + .31) - .5) * .3 + slope * .16; if (dens < .415 && rnd() > .1) continue;
      const tall = vary(8.5, 17) * (h > 60 ? .8 : 1), snow = h > 47 + (rnd() - .5) * 14, kind = snow ? 3 : h < 12 && rnd() < .42 ? 2 : rnd() < .2 ? 1 : 0; if (on && P[i].y - h < tall + 2 && d < 19) continue; T[kind].push([x, h, z, kind === 2 ? tall * .82 : tall]); n++;
    }
    const lf = leaves(trees()); [[0, .25, .5], [.25, .5, .5], [.5, .75, .56], [.75, 1, .5]].forEach(([a, b, w], k) => many(cross(a, b), lf, T[k], (d, [x, y, z, h], j, c) => { d.position.set(x, y - .4, z); d.rotation.y = j * 2.4; d.scale.set(h * w, h, h * w); const v = .72 + .5 * rnd(); c.setRGB(v * (.95 + rnd() * .16), v, v * (.86 + rnd() * .2)); }));
    // Boulders.
    const B = []; for (let k = 0; B.length < 230 && k < 2300; k++) { const i = rnd() * N | 0, o = (rnd() < .5 ? -1 : 1) * vary(14.5, 60), x = P[i].x + D[i].z * o, z = P[i].z - D[i].x * o, h = H(x, z); if (q0.d < 14.4 || inTun(uOf(q0.i)) && q0.d < 24 || Math.abs(x) < 36 && Math.abs(z) < 120) continue; if (Math.hypot(H(x + 3, z) - h, H(x, z + 3) - h) > 2.4) continue; B.push([x, h, z]); }
    many(new X.DodecahedronGeometry(1, 0), stone('alprock', tex, 'float r=texture2D(uT,vec2(W.x+W.z,W.y)*.09).b,g=texture2D(uT,W.xz*.07).a;c=mix(vec3(.08,.085,.09),vec3(.34,.34,.33),r);c=mix(c,vec3(.09,.13,.035),smoothstep(.5,.85,n.y)*smoothstep(.4,.6,g)*.8);c=mix(c,vec3(.74,.79,.86),smoothstep(40.,52.,W.y)*smoothstep(.35,.7,n.y));'), B, (d, [x, y, z]) => { const s = vary(.5, 1.5) * (rnd() < .16 ? 2.4 : 1); d.position.set(x, y + s * .1, z); d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); d.scale.set(s * vary(.9, 1.5), s * .8, s); });
  }
  // ------------------------------------------------------------------ Mesa Speedway (and the Grand Prix, which runs on a wider, longer version of it)
  function mesTex() {
    if (mesT) return mesT; const S0 = 256, bands = []; for (let k = 0; k < 256;) { const w = 3 + (hash(k, 5) * 15 | 0), v = .16 + .8 * hash(k, 9); for (let j = 0; j < w && k < 256; j++, k++) bands.push(v); }
    return mesT = four(S0, (u, v) => .5 + .2 * Math.sin((v * 22 + 1.3 * vn(u * 6, v * 6, 6)) * TAU) * vn(u * 7, v * 7, 7) + (vn(u * 128, v * 128, 128) - .5) * .5,
      // Weathered faces: upright cracks, broken here and there by a level one.
      (u, v) => { const w = vn(u * 8, v * 8, 8), a = vn(u * 46 + w, v * 6, 46), b = vn(u * 7, v * 38 + w * 2, 38); return .16 + .3 * vn(u * 20, v * 34, 340) + .2 * hash(u * 256, v * 256) + .26 * Math.pow(a, .7) + .3 * Math.pow(b, .7); },
      // Layers of rock, one colour to a layer.
      (u, v, x, y) => { const j = (y + Math.round(3.4 * Math.sin(u * TAU * 2) + 2.4 * Math.sin(u * TAU * 5 + 1)) + 512) % 256; return bands[j] * .84 + .16 * vn(u * 40, v * 60, 1000); }, cloudy);
  }
  // Colours from the layer a place lies in; sand wherever it is flat enough to stay.
  const LAYER = `vec2 hq=abs(n.x)>abs(n.z)?W.zy:W.xy;float lay=texture2D(uT,vec2((W.x+W.z)*.0016,W.y*.0128)).b,crk=texture2D(uT,hq*.052).g;
    vec3 rock=mix(vec3(.2,.075,.032),vec3(.46,.225,.095),lay);rock=mix(rock,vec3(.6,.37,.19),smoothstep(.78,.9,lay)*.75);rock*=.36+1.2*crk;`;
  const MESA = `
    float big=texture2D(uT,W.xz*.0019).a,mid=texture2D(uT,W.xz*.011+.27).a,g=texture2D(uT,W.xz*.045).r;${LAYER}
    vec3 sand=mix(vec3(.33,.18,.08),vec3(.5,.305,.15),mid*.8+big*.3)*(.66+.5*g);
    sand=mix(sand,vec3(.17,.15,.065),smoothstep(.44,.64,big+(mid-.5)*.7)*.62);
    c=mix(rock,sand,smoothstep(.72,.86,n.y+(mid-.5)*.12));
    c*=1.+.7*max(0.,-dot(n,vec3(-.68,.39,.62)));`;
  const MESAG = 'c=mix(c,vec3(.36,.235,.135)*(.6+.8*e.r),smoothstep(.35,.95,vV+(e.a-.5)*.5)*.8);', MESAW = 'float lay=texture2D(uT,vec2((vW.x+vW.z)*.0016,vW.y*.0128)).b;vec3 rk=mix(vec3(.2,.075,.032),vec3(.46,.225,.095),lay);rk=mix(rk,vec3(.6,.37,.19),smoothstep(.78,.9,lay)*.75);c=mix(c,rk*(.36+1.2*e.g),k*(1.-smoothstep(.45,.66,n.y)));';
  const CLIFF = `n=n.y<0.?-n:n;float mid=texture2D(uT,W.xz*.011+.27).a,g=texture2D(uT,W.xz*.13).r;${LAYER}
    vec3 sand=mix(vec3(.33,.18,.08),vec3(.5,.305,.15),mid*.8+.15)*(.46+.95*g);sand=mix(sand,vec3(.36,.235,.135)*(.6+.8*g),smoothstep(.35,.95,V)*.8);
    c=mix(rock,sand,smoothstep(.6,.86,n.y+(crk-.5)*.35));c*=1.+.7*max(0.,-dot(normalize(vG),vec3(-.68,.39,.62)));`;
  /** Scrub for the same crossed pictures: a grey-green bush, a tuft of dry grass, and a cactus. */
  const scrub = () => pic(768, 256, (g) => {
    for (let k = 0; k < 420; k++) { const a = -Math.PI * rnd(), l = 60 + rnd() * 62, x = 128 + Math.cos(a) * l, y = 250 + Math.sin(a) * l * .95, up = -Math.sin(a); g.strokeStyle = `hsl(${58 + rnd() * 24},${13 + rnd() * 14}%,${14 + 15 * up + rnd() * 13}%)`; g.lineWidth = 1.6 + rnd() * 2; g.beginPath(); g.moveTo(128 + (rnd() - .5) * 34, 252); g.quadraticCurveTo(128 + Math.cos(a) * l * .4, 250 - l * .6 * up - 6, x, y); g.stroke(); for (let j = 0; j < 4; j++) { g.fillStyle = `hsl(${60 + rnd() * 26},${14 + rnd() * 14}%,${20 + 16 * up + rnd() * 14}%)`; g.fillRect(x - 6 + rnd() * 12, y - 5 + rnd() * 10, 4, 3.4); } }
    for (let k = 0; k < 170; k++) { const a = (rnd() - .5) * 1.7, l = 90 + rnd() * 120; g.strokeStyle = `hsl(${36 + rnd() * 12},${30 + rnd() * 16}%,${30 + rnd() * 26}%)`; g.lineWidth = 1.5 + rnd() * 1.6; g.beginPath(); g.moveTo(384 + (rnd() - .5) * 30, 254); g.quadraticCurveTo(384 + Math.sin(a) * l * .3, 254 - l * .7, 384 + Math.sin(a) * l, 254 - Math.cos(a) * l * .9); g.stroke(); }
    const arm = (x, y, w, h) => { const q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, '#5f7a42'); q.addColorStop(.35, '#4a6536'); q.addColorStop(1, '#1f3018'); g.fillStyle = q; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.fill(); g.fillStyle = 'rgba(12,20,8,.4)'; for (let k = 1; k < 5; k++) g.fillRect(x + w * k / 5, y + w * .3, 1.6, h - w * .3); };
    arm(624, 14, 32, 242); arm(584, 78, 20, 72); arm(676, 54, 20, 82); g.fillStyle = '#3b5230'; g.fillRect(590, 138, 40, 16); g.fillStyle = '#2a3d20'; g.fillRect(652, 124, 38, 16);
  });
  function mesa(def) {
    seed = 23; const tex = mesTex(), m1 = metre(), DEEP = 25; roadIn(null); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, half = Math.max(x1 - x0, z1 - z0) / 2 + 130, L = new X.Vector4(cx, cz, half, half + 1000);
    // What stands beside the road, stretch by stretch: rock on both sides, rock on one and a drop on the other, or open sand. Clear of the start, the loop and the ramps.
    const wall = [new Float32Array(N), new Float32Array(N)], drop = [new Float32Array(N), new Float32Array(N)], free = [[0, 215, 215]]; for (const s of def.sites || STUNT.sites[1]) free.push([s.u * len, s.k === 'loop' ? 95 : 110, s.k === 'loop' ? 95 : 75]);
    const clear = (m) => free.some(([a, b, c]) => { const d = ((m - a) % len + len * 1.5) % len - len / 2; return d > -b && d < c; }), plan = []; let last = -1;
    for (let m = 0; m < len;) { const l = vary(150, 290); let k = rnd() * 5 | 0; if (k === last) k = (k + 1) % 5; last = k; plan.push([m, k]); m += l; }
    const kind = (m) => { let k = 0; for (const p of plan) if (p[0] <= m) k = p[1]; return k; };                       // 0, 1: a cutting; 2: rock left; 3: rock right; 4: open sand on the left, rock on the right
    for (let k = 0; k < N; k++) { const i = (L0 + k) % N, m = k * m1; if (clear(m)) continue; const t = kind(m); wall[1][i] = t !== 3 && t !== 4 ? 1 : 0; wall[0][i] = t !== 2 ? 1 : 0; drop[1][i] = t === 3 ? 1 : 0; drop[0][i] = t === 2 ? 1 : 0; }
    const soften = (A) => { const w = Math.max(2, Math.round(26 / m1)), B = A.slice(); for (let i = 0; i < N; i++) { let t = 0; for (let j = -w; j <= w; j++) t += B[(i + j + N) % N]; A[i] = sm(t / (2 * w + 1)); } }; [...wall, ...drop].forEach(soften);
    const tall = [], foot = []; for (const s of [0, 1]) { tall.push(new Float32Array(N)); foot.push(new Float32Array(N)); for (let i = 0; i < N; i++) { const x = P[i].x + s * 900, z = P[i].z; tall[s][i] = 15 + 17 * vn(x * .011, z * .011) + 4 * vn(x * .05, z * .05); foot[s][i] = HW + 3.7 + 3.2 * vn(x * .024, z * .024 + 9) + 1.7 * vn(x * .1, z * .1); } }
    const G = (x, z, d) => { const p = fbm(x * .0026 + 4.2, z * .0026 + 1.7, 4), far = sm((d - 125) / 130), step = 34 * sm((p - .5) / .028) + 34 * sm((p - .565) / .026) + 40 * sm((p - .63) / .026); return -7 + (fbm(x * .009, z * .009, 3) - .4) * 13 + far * (step * (1 + .9 * sm((d - 350) / 500)) + (vn(x * .03, z * .03) - .5) * 5); };
    const side = (q) => q.o > 0 ? 1 : 0, fall = (d) => .1 * sm((d - HW - 2.6) / 2) + .9 * sm((d - HW - 4) / 8);
    /** The land without the rock right beside the road. */
    const bare = (x, z, q) => { const s = side(q), i = q.i, w = wall[s][i], f = drop[s][i], away = clamp((q.d - HW - 3) / 22, 0, 1) * (1 - f * sm((17 - Math.abs(q.d - HW - 46)) / 8)); return q.y - .08 - DEEP * f * fall(q.d) + away * ((fbm(x * .03, z * .03, 3) - .38) * mix(15, 3, Math.max(w, f)) + (vn(x * .13, z * .13) - .5) * 1.1); };
    const H = (x, z) => { const q = road(x, z), d = q.d; if (d > 178) return G(x, z, d); const s = side(q), top = wall[s][q.i] * tall[s][q.i] * sm((d - foot[s][q.i]) / 7); return mix(bare(x, z, q) + top, G(x, z, d), sm((d - HW - 57) / 74)); };
    const land = sheetFar(H, null, [128, 168, 208][gfx] || 168, half, half + 1000, cx, cz, (q) => q.d < HW + 14 ? 30 : 9 * (1 - sm((q.d - HW - 57) / 11)));
    const map = bake(land.geometry, tex, MESA, [1024, 1536, 2048][gfx] || 1024, L), gm = ground('mesa', tex, map, L, MESAG, MESAW); land.finish(gm);
    // The rock beside the road: three steps, each with a ledge, never quite straight. Then the land behind it.
    const cm = stone('cliff', tex, CLIFF), J = (i, k, a) => (hash(i, k) - .5) * a, up = [0, 0, .02, .06, .3, .35, .65, .7, .985, 1.01], outs = [HW + 14, HW + 22, HW + 31, HW + 39, HW + 53, HW + 60, HW + 72];
    for (const s of [-1, 1]) {
      const k = s > 0 ? 1 : 0, wv = wall[k], hv = tall[k], fv = foot[k], at = (i, o) => { const x = P[i].x + D[i].z * o * s, z = P[i].z - D[i].x * o * s; return [x, z]; };
      const face = (i) => { const w = wv[i], h = hv[i] * w, b = fv[i], e = [HW - .1, HW + 2.2, b - 1.4, b, b + .5 + J(i, 1, .5), b + 2.6 + J(i, 2, 1.4), b + 3.1 + J(i, 3, .7), b + 5.6 + J(i, 4, 1.5), b + 6.2 + J(i, 5, .8), b + 10]; return e.map((o, j) => { const [x, z] = at(i, o), q = road(x, z); return [o, (j < 2 ? -.05 - j * .03 : bare(x, z, q) - P[i].y) + h * up[j] + (j > 3 && j < 9 ? J(i, j + 9, 1) * w : 0), j < 2 ? 1 : 0]; }); };
      rows(0, N, s, face, cm, true); rows(0, N, s, (i) => { const f = face(i)[9]; return [[f[0], f[1], 0], ...outs.map((o, j) => { o = Math.max(o, f[0] + 2 + j * 3); const [x, z] = at(i, o), h = H(x, z); return [o, h - P[i].y, 0, (o > HW + 65 ? 3 : 0) + clamp((o - q0.d - .5) * .4, 0, 5)]; })]; }, gm);
    }
    // Far below, another road, out of one tunnel and into the next.
    const PT = [];
    const lane = new X.MeshLambertMaterial({ side: X.DoubleSide, map: pic(64, 256, (g) => { g.fillStyle = '#5f554b'; g.fillRect(0, 0, 64, 256); for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${rnd() < .5 ? '30,24,18' : '190,160,120'},${rnd() * .25})`; g.fillRect(rnd() * 64, rnd() * 256, 2, 2); } g.fillStyle = '#d9cdb8'; g.fillRect(4, 0, 2, 256); g.fillRect(58, 0, 2, 256); g.fillRect(31, 30, 2, 110); }, true) });
    for (const s of [-1, 1]) for (let i = 0, f = drop[s > 0 ? 1 : 0]; i < N; i++) if (f[i] > .55 && f[(i + N - 1) % N] <= .55) { let j = i; while (f[j % N] > .55 && j < i + N) j++; const o = HW + 42; if (j - i > 8) { for (const [a, e] of [[i, 1], [j - 1, -1]]) { let t = a; while (f[(t + N) % N] < .95 && t >= i && t < j) t += e; const q = (t + N) % N; PT.push([P[q].x + D[q].z * s * (o + 4), P[q].y - DEEP + .4, P[q].z - D[q].x * s * (o + 4), Math.atan2(D[q].x * e, D[q].z * e)]); } const m = beam(i, j, [[s * o, .5 - DEEP], [s * (o + 8), .5 - DEEP]], lane, 14), u = m.geometry.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getY(k) > 0 ? 1 : 0, u.getX(k)); } }
    const mouth = (d, [x, y, z, a]) => { d.position.set(x, y, z); d.rotation.y = a; }, hole = new X.Shape(); hole.moveTo(-9, -3); hole.lineTo(9, -3); hole.lineTo(9, 9); hole.lineTo(-9, 9); { const h = new X.Path(); h.moveTo(-5, -2); h.lineTo(-5, 3); h.absarc(0, 3, 5, Math.PI, 0, true); h.lineTo(5, -2); hole.holes.push(h); }
    many(new X.ExtrudeGeometry(hole, { depth: 3, bevelEnabled: false, curveSegments: 6 }), new X.MeshLambertMaterial({ color: 0xa8937a }), PT, mouth); many(new X.PlaneGeometry(16, 11).translate(0, 3, .3), new X.MeshBasicMaterial({ color: 0x0c0906 }), PT, mouth);
    // Boulders at the foot of the rock, scrub everywhere, a cactus here and there.
    const B = [], V = [[], [], []], put = (n, o0, o1, f) => { for (let k = 0, c = 0; c < n && k < n * 6; k++) { const i = rnd() * N | 0, s = rnd() < .5 ? -1 : 1, o = o0 + (o1 - o0) * Math.pow(rnd(), 1.4), x = P[i].x + D[i].z * o * s, z = P[i].z - D[i].x * o * s, h = H(x, z), q = q0, w = wall[side(q)][q.i], b = foot[side(q)][q.i]; if (q.d < HW + 3.2 || w > .05 && q.d > b - 1 && q.d < b + 11 || Math.abs(x) < 40 && Math.abs(z) < 130 || w <= .05 && drop[side(q)][q.i] > .05 && q.d < HW + 13) continue; const d = q.d, i2 = q.i; const e = Math.hypot(H(x + 3, z) - h, H(x, z + 3) - h) / 3; if (e > .8) continue; if (Math.abs(d - HW - 46) < 6 && drop[o * s > 0 ? 1 : 0][i2] > .3) continue; f(x, h, z); c++; } };
    put(gfx < 1 ? 1100 : 3400, HW + 3.4, 120, (x, y, z) => V[rnd() < .66 ? 0 : 1].push([x, y, z, vary(.55, 1.45) * (rnd() < .12 ? 1.6 : 1)])); put(70, HW + 5, 130, (x, y, z) => V[2].push([x, y, z, vary(3.4, 6.4)])); put(230, HW + 3.6, 90, (x, y, z) => B.push([x, y, z]));
    if (window.DRYLANDS) { const all = V.pop(), dl = leaves(DRYLANDS.art()); dl.vertexColors = true; dl.customProgramCacheKey = () => 'valley-dry'; [[DRYLANDS.saguaro(0, gfx > 0), 0, 1, 1], [DRYLANDS.saguaro(1, gfx > 0), 1, 3, 1], [DRYLANDS.thorn(0), 3, 5, 1.25], [DRYLANDS.dead(), 5, 6, 1.1]].forEach(([geo, a, b, big]) => many(geo, dl, all.filter(([x, , z]) => { const k = DRYLANDS.kind(x, z); return k >= a && k < b; }), (d, [x, y, z, h], j, c) => { d.position.set(x, y - .05, z); d.rotation.y = j * 2.4; d.scale.setScalar(h * big); const v = .86 + .3 * rnd(); c.setRGB(v * 1.03, v, v * .95); })); }
    const lf = leaves(scrub()); V.forEach((l, k) => many(k < 2 ? tuft(k / 3, (k + 1) / 3) : cross(k / 3, (k + 1) / 3), lf, l, (d, [x, y, z, h], j, c) => { d.position.set(x, y - .08, z); d.rotation.y = j * 2.4; d.scale.set(h * (k === 2 ? 1 : 1.25), h, h * (k === 2 ? 1 : 1.25)); const v = .75 + .5 * rnd(); c.setRGB(v * 1.04, v, v * .92); }));
    many(new X.DodecahedronGeometry(1, 0), cm, B, (d, [x, y, z]) => { const s = vary(.35, 1.3) * (rnd() < .14 ? 2.6 : 1); d.position.set(x, y + s * .15, z); d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); d.scale.set(s * vary(.9, 1.6), s * .8, s); });
  }

  const A = MAPS[2]; A.fog = [0xc3d5e6, 0xb9a8b8, 0x101a2a];
  A.build = function () { MAPKIT.common({ ground: alpine }); };
  MAPS[1].fog = [0xe9cfa4, 0xd9935c, 0x15131a]; MAPS[1].hor = [.93, .8, .58, .92];                    // golden dust low in the air
  MAPS[1].build = function () { MAPKIT.common({ dust: 0xfff0de, ground: () => mesa(this) }); };

  window.VALLEY = { /** The mountain's own colour, for the piece of it over the tunnel (stunts.js). */ skin: () => again && again(),
    /** What a landscape is made of, for the other countries (coast.js, redwood.js). */
    kit: { rnd, vary, reseed: (n) => { seed = n; }, clamp, sm, mix, hash, vn, fbm, ridge, pic, four, cloudy, crowns, trees, scrub, concrete, bake, ground, stone, leaves, LIT, HAZE, PLACE, SIDE, roadIn, road, near: q0, uOf, metre, sheetFar, rows, beam, many, cross, tuft, dim, alpTex, low: () => low } };
})();
