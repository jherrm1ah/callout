// The workshop of the Mythic skins: cracked stone with fire in it, blades with a cutting edge, flames, burning cores and the
// glow round a kit. Only shapes and materials; what is built with them is in mythic.js and signature.js. Exposes window.FORGE.
(() => {
  if (!window.CARLAB || typeof THREE === 'undefined') return;
  const X = THREE, V3 = X.Vector3, PI = Math.PI, LAB = window.CARLAB, T = { value: 0 }, GUST = { value: 0 }; // one clock and one wind for everything that burns
  const rng = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const cl = (x) => Math.max(0, Math.min(1, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  // ---- a tile of cracked stone, made once: how light it is, how hot it is, how high it stands
  let tile = null;
  function stone() {
    if (tile) return tile; const n = 192, C = 6, r = rng(41), P = []; for (let i = 0; i < C * C; i++) P.push([r(), r(), r(), r()]);
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); return [c, g, g.createImageData(n, n)]; }, A = mk(), B = mk(), H = mk();
    const wave = (u, v) => .5 + .25 * Math.sin(u * 6.283 + 2 * Math.sin(v * 6.283)) + .25 * Math.sin(v * 12.566 + 1.3 * Math.sin(u * 6.283 + 1));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x / n * C + .16 * Math.sin(y / n * 31.4), v = y / n * C + .16 * Math.sin(x / n * 31.4), iu = Math.floor(u), iv = Math.floor(v); let a = 9, b = 9, q = P[0], du = 0, dv = 0;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = P[((iv + j + C) % C) * C + (iu + i + C) % C], dx = iu + i + p[0] - u, dy = iv + j + p[1] - v, d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; q = p; du = dx; dv = dy; } else if (d < b) b = d; }
      const e = b - a, w = wave(x / n, y / n), hot = sm(.17 * (.3 + w), 0, e), o = (y * n + x) * 4, facet = .5 + (du * (q[2] - .5) + dv * (q[3] - .5)) * 1.1, lum = (.45 + .5 * facet + .16 * (r() - .5)) * (.35 + .65 * sm(0, .12, e));
      const put = (m, k) => { m[2].data[o] = m[2].data[o + 1] = m[2].data[o + 2] = 255 * cl(k); m[2].data[o + 3] = 255; }; put(A, lum); put(B, hot * (.25 + .95 * w * w)); put(H, sm(0, .16, e) * .6 + facet * .4);
    }
    const t = (m) => { m[1].putImageData(m[2], 0, 0); const q = new X.CanvasTexture(m[0]); q.wrapS = q.wrapT = X.RepeatWrapping; q.anisotropy = 4; return q; }; return tile = { map: t(A), hot: t(B), high: t(H) };
  }
  /** Stone, iron or bone with light in its cracks. hue: the light; k: how strong. The light breathes with the clock. */
  const breathing = [];
  function rock(color, hue, k, o = {}) { const s = stone(), m = new X.MeshStandardMaterial(Object.assign({ color, map: s.map, bumpMap: s.high, bumpScale: .012, metalness: .5, roughness: .5, emissive: new X.Color(...hue), emissiveMap: s.hot, emissiveIntensity: k }, o)); m.userData.hot = k; m.userData.beat = breathing.length * 1.7; breathing.push(m); return m; }

  // ---- shapes. All of them are folded sheets with hard edges, and carry the size of the stone in their uv.
  function facets(tri, uv) { const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(tri, 3)); g.setAttribute('uv', new X.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; }
  /** A blade in the xy plane. rows: [x, upper edge, ridge, lower edge], from one end to the other; two rows with the same x make a
   *  tooth. th: half its thickness at the ridge. bend(v): moves every point, for a blade that is not flat. */
  function blade(rows, th, bend, k = 1.15) {
    const tri = [], uv = [], n = rows.length, last = n - 1, z = rows.map((r, i) => i === 0 || i === last ? th * .25 : th * Math.min(1, (r[1] - r[3]) / .12)), v = new V3();
    const P = (x, y, zz) => { v.set(x, y, zz); if (bend) bend(v); return [v.x, v.y, v.z]; }, quad = (a, b, c, d) => { for (const q of [a, b, c, a, c, d]) { tri.push(...P(q[0], q[1], q[2])); uv.push(q[0] * k, q[1] * k + (q[2] < 0 ? .37 : 0)); } };
    for (let i = 0; i < last; i++) { const a = rows[i], b = rows[i + 1]; for (const s of [1, -1]) { const at = [a[0], a[1], 0], bt = [b[0], b[1], 0], am = [a[0], a[2], z[i] * s], bm = [b[0], b[2], z[i + 1] * s], al = [a[0], a[3], 0], bl = [b[0], b[3], 0]; if (s > 0) { quad(at, am, bm, bt); quad(am, al, bl, bm); } else { quad(bt, bm, am, at); quad(bm, bl, al, am); } } }
    return facets(tri, uv);
  }
  /** The burning line along a blade's edge. up: 1 the upper edge, -1 the lower one, 0 the ridge on both faces. */
  function edge(rows, w, up, bend, th = .02) {
    const tri = [], v = new V3(), P = (x, y, z) => { v.set(x, y, z); if (bend) bend(v); tri.push(v.x, v.y, v.z); }, quad = (a, b, c, d) => { for (const q of [a, b, c, a, c, d, c, b, a, d, c, a]) P(...q); };
    for (let i = 0; i + 1 < rows.length; i++) { const a = rows[i], b = rows[i + 1]; if (up) { const j = up > 0 ? 1 : 3; quad([a[0], a[j] - up * w * .4, 0], [b[0], b[j] - up * w * .4, 0], [b[0], b[j] + up * w, 0], [a[0], a[j] + up * w, 0]); } else for (const s of [1, -1]) quad([a[0], a[2] - w / 2, s * (th + .004)], [b[0], b[2] - w / 2, s * (th + .004)], [b[0], b[2] + w / 2, s * (th + .004)], [a[0], a[2] + w / 2, s * (th + .004)]); }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(tri, 3)); g.computeVertexNormals(); return g;
  }
  /** Rows of a blade that runs to a point, with teeth. L long, w wide at the root, sag: how far the point hangs below the middle.
   *  teeth: [where along it 0..1, how far it sticks out, 1 above or -1 below]. */
  function sabre(L, w, sag = 0, teeth = [], n = 9) {
    const mid = (u) => -sag * u * u, half = (u) => w / 2 * Math.pow(1 - u, .62) * (1 + .22 * Math.sin(u * 5)), at = []; for (let i = 0; i <= n; i++) at.push(i / n); for (const t of teeth) at.push(t[0], t[0] + .001); at.sort((a, b) => a - b);
    return at.map((u) => { let a = 0, b = 0; for (const [t, h, s] of teeth) { const d = t + .001 - u; if (d >= 0 && d < .11) { const k = h * (1 - d / .11); if (s > 0) a = Math.max(a, k); else b = Math.max(b, k); } } const m = mid(u), h = half(u); return [u * L, m + h + a, m + h * .12, m - h - b]; });
  }
  /** A tube that thins out to a point: horns, claws, bones. */
  function horn(pts, r0, r1 = .004, n = 14, k = 7, pow = .8, rings = 0) {
    const c = new X.CatmullRomCurve3(pts.map((p) => new V3(...p))), f = c.computeFrenetFrames(n), pos = [], uv = [], len = c.getLength(), ring = (i) => { const t = i / n, p = c.getPoint(t), r = (r1 + (r0 - r1) * Math.pow(1 - t, pow)) * (1 + (rings ? .14 * Math.abs(Math.sin(t * rings * PI)) : 0)), N = f.normals[i], B = f.binormals[i], out = []; for (let j = 0; j <= k; j++) { const a = j / k * PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; out.push([p.x + N.x * x + B.x * y, p.y + N.y * x + B.y * y, p.z + N.z * x + B.z * y, j / k * r0 * 14, t * len * 2.4]); } return out; };
    let a = ring(0); for (let i = 1; i <= n; i++) { const b = ring(i); for (let j = 0; j < k; j++) for (const q of [a[j], a[j + 1], b[j], a[j + 1], b[j + 1], b[j]]) { pos.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); } a = b; } return facets(pos, uv);
  }
  /** A solid put together from outlines one behind the other: rings = [[z, [[x, y], ...]], ...], every outline with as many points. */
  function loft(rings, k = 1.15) {
    const tri = [], uv = [], one = (a, b, c) => { for (const q of [a, b, c]) { tri.push(...q); uv.push((q[0] + q[2]) * k, (q[1] + q[2] * .5) * k); } }, at = (r) => r[1].map(([x, y]) => [x, y, r[0]]);
    for (let i = 0; i + 1 < rings.length; i++) { const a = at(rings[i]), b = at(rings[i + 1]), n = a.length; for (let j = 0; j < n; j++) { const q = (j + 1) % n; one(a[j], a[q], b[j]); one(a[q], b[q], b[j]); } }
    for (const [r, s] of [[rings[0], 0], [rings[rings.length - 1], 1]]) { const a = at(r), m = a.reduce((p, q) => [p[0] + q[0] / a.length, p[1] + q[1] / a.length, q[2]], [0, 0, 0]); for (let j = 0; j < a.length; j++) { const q = (j + 1) % a.length; s ? one(a[j], a[q], m) : one(a[q], a[j], m); } }
    return facets(tri, uv);
  }
  /** A splinter that has come off. */
  function chip(r, seed) { const q = rng(seed * 97 + 5), g = new X.IcosahedronGeometry(r, 0), p = g.attributes.position, m = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(4)).join(); if (!m.has(k)) m.set(k, .55 + q() * .8); const s = m.get(k); p.setXYZ(i, p.getX(i) * s * .55, p.getY(i) * s * 1.3, p.getZ(i) * s * .8); } g.computeVertexNormals(); return g; }

  // ---- fire
  const NOISE = 'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}';
  const over = { transparent: true, depthWrite: false, side: X.DoubleSide, blending: X.CustomBlending, blendSrc: X.OneFactor, blendDst: X.OneMinusSrcAlphaFactor, blendEquation: X.AddEquation, toneMapped: false, fog: false };
  /** The colours of a flame: heart, body, rim. */
  const HEAT = { fire: [[1.5, 1.25, .62], [1.35, .36, .03], [.55, .035, .0]], blood: [[1.5, .72, .5], [1.25, .06, .04], [.42, .0, .01]], gold: [[1.5, 1.36, .95], [1.25, .74, .18], [.6, .25, .02]], storm: [[1.5, 1.6, 1.7], [.72, .88, 1.05], [.2, .27, .36]] };
  const flameM = {};
  const flameOf = (kind) => flameM[kind] || (flameM[kind] = new X.ShaderMaterial(Object.assign({ uniforms: { T, G: GUST, A: { value: new V3(...HEAT[kind][0]) }, B: { value: new V3(...HEAT[kind][1]) }, C: { value: new V3(...HEAT[kind][2]) } },
    vertexShader: 'uniform float T,G;attribute vec3 aD;attribute vec4 aQ;varying vec3 q;void main(){float v=aQ.y,s=aQ.w;vec3 d=aD*(.78+.34*sin(T*(5.+s*4.)+s*40.))+vec3(0.,-.25,-1.)*G*length(aD)*v;vec4 w=modelViewMatrix*vec4(position+d*v,1.);vec3 ax=(modelViewMatrix*vec4(d,0.)).xyz,sd=normalize(cross(ax+vec3(1e-4),w.xyz));w.xyz+=sd*(aQ.x*aQ.z+v*v*length(aD)*.13*sin(T*6.+s*50.+v*4.));q=vec3(aQ.x*2.,v,s);gl_Position=projectionMatrix*w;}',
    fragmentShader: `uniform float T;uniform vec3 A,B,C;varying vec3 q;${NOISE}void main(){float v=q.y,n=vn(vec2(q.x*1.7+q.z*37.,v*2.6-T*2.7+q.z*19.))*.65+vn(vec2(q.x*3.6-q.z*11.,v*5.4-T*4.4))*.35;float w=1.-abs(q.x)-v*v*.75,a=smoothstep(.0,.62,w*(1.25-v*.4)+(n-.62)*(.55+v*1.1))*smoothstep(0.,.1,v)*smoothstep(1.,.72,v);if(a<.01)discard;vec3 c=mix(C,B,smoothstep(.05,.5,a));c=mix(c,A,smoothstep(.68,1.12,a*(1.12-v*.6)));gl_FragColor=vec4(c*a*a*1.05,a*.5);
#include <encodings_fragment>
}` }, over)));
  /** Tongues of fire that all burn in one mesh. list: [x, y, z, dx, dy, dz, width]: where one stands, where its tip is, how wide. */
  function flames(list, kind) {
    const n = 5, P = [], D = [], Q = [], I = []; list.forEach(([x, y, z, dx, dy, dz, w], k) => { const s = (k * .618 + .13) % 1; for (let i = 0; i <= n; i++) for (const u of [-.5, .5]) { P.push(x, y, z); D.push(dx, dy, dz); Q.push(u, i / n, w, s); } for (let i = 0; i < n; i++) { const o = k * (n + 1) * 2 + i * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } });
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(P, 3)); g.setAttribute('aD', new X.Float32BufferAttribute(D, 3)); g.setAttribute('aQ', new X.Float32BufferAttribute(Q, 4)); g.setIndex(I); g.computeBoundingSphere(); g.boundingSphere.radius += .6; const o = new X.Mesh(g, flameOf(kind)); o.userData.keep = true; o.userData.fx = 'fire'; o.name = 'fire'; o.renderOrder = 3; return o;
  }
  /** Fire along the edge of a blade: n places, h high, leaning back by `lean`. In each a low broad tongue and, in most, a long thin one that blows back. */
  function along(rows, n, h, w, up, bend, lean = .5, seed = 3) {
    const r = rng(seed), out = [], v = new V3(), a = new V3(), L = rows[rows.length - 1][0] - rows[0][0], tongue = (x, f, fw, ln) => { let j = 0; while (j < rows.length - 2 && rows[j + 1][0] < x) j++; const p = rows[j], q = rows[j + 1], t = cl((x - p[0]) / Math.max(.001, q[0] - p[0])), k = up > 0 ? 1 : 3, y = p[k] + (q[k] - p[k]) * t; v.set(x, y - up * .03, 0); a.set(x + h * f * ln, y + up * h * f, (r() - .5) * h * .4); if (bend) { bend(v); bend(a); } out.push([v.x, v.y, v.z, a.x - v.x, a.y - v.y, a.z - v.z, w * fw]); };
    for (let i = 0; i < n; i++) { const x = rows[0][0] + L * (i + r()) / n, big = r(); tongue(x, .3 + r() * .35, 1.25 + r() * .7, lean * .7); if (big > .3) tongue(x + (r() - .5) * .1, .6 + big * big * 1.15, .5 + r() * .55, lean * (1 + r())); } return out;
  }

  /** A burning ball. eye > 0 opens a slit in it. */
  function core(r, kind, eye = 0) {
    const m = new X.ShaderMaterial({ uniforms: { T, A: { value: new V3(...HEAT[kind][0]) }, B: { value: new V3(...HEAT[kind][1]) }, C: { value: new V3(...HEAT[kind][2]) }, E: { value: eye } }, toneMapped: false, fog: false,
      vertexShader: 'varying vec3 n,p,e;void main(){vec4 w=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);p=normalize(position);e=normalize(-w.xyz);gl_Position=projectionMatrix*w;}',
      fragmentShader: `uniform float T,E;uniform vec3 A,B,C;varying vec3 n,p,e;${NOISE}void main(){float a=atan(p.z,p.x),k=vn(vec2(a*2.2+p.y*3.+T*.5,p.y*4.-T*.9))*.6+vn(vec2(a*5.-T*.8,p.y*9.+T*.6))*.4,f=1.-max(0.,dot(n,e));vec3 c=mix(C,B,smoothstep(.25,.62,k));c=mix(c,A,smoothstep(.56,.8,k)*(1.-f*.6));c+=B*pow(f,2.5)*1.3;if(E>0.){float s=abs(n.x)*(3.2/E)+abs(n.y)*.95;c=mix(vec3(.01,.0,.0),c,smoothstep(.72,1.,s));c+=A*.55*smoothstep(.34,.0,abs(s-1.12));}gl_FragColor=vec4(c,1.);
#include <encodings_fragment>
}` }); const o = new X.Mesh(new X.SphereGeometry(r, 26, 18), m); o.userData.keep = true; o.userData.own = m; o.name = 'core'; return o;
  }
  /** A ring of ticks round a core, as one flat shape. */
  function ticks(r0, r1, n, w, skip = 0) { const tri = []; for (let i = 0; i < n; i++) { if (skip && i % skip === 0) continue; const a = i / n * PI * 2, d = w / 2 * (i % 5 ? 1 : 1.5), R = i % 5 ? r1 : r1 + (r1 - r0) * .55, c = (q, r) => [Math.cos(q) * r, Math.sin(q) * r, 0], A = c(a - d / r0, r0), B = c(a + d / r0, r0), C = c(a + d / r0, R), D = c(a - d / r0, R); for (const q of [A, B, C, A, C, D, C, B, A, D, C, A]) tri.push(...q); } const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(tri, 3)); g.computeVertexNormals(); return g; }

  /** The glow round a solid part: its own shape, blown up a little and seen only past its edge. Thin sheets (drawn from both sides) get none: it would cover them. */
  const auraM = {};
  function halo(root, kind, d = .02, k = .34) {
    const at = new Map(), key = (p, i) => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`, src = root.children.filter((o) => o.isMesh && o.material.isMeshStandardMaterial && o.material.side !== X.DoubleSide), tri = [], inv = new X.Matrix4(), M = new X.Matrix4(), v = new V3(), w = new V3(); if (!src.length) return null;
    for (const o of src) { o.updateMatrix(); const p = o.geometry.attributes.position, n = o.geometry.attributes.normal; for (let i = 0; i < p.count; i++) { const q = key(p, i); let s = at.get(q); if (!s) at.set(q, s = new V3()); s.add(v.fromBufferAttribute(n, i)); } }
    for (const o of src) { const p = o.geometry.attributes.position, I = o.geometry.index, c = I ? I.count : p.count; for (const [e, z] of [[d, 1], [d * 2.3, .5]]) for (let i = 0; i < c; i++) { const j = I ? I.getX(i) : i; w.copy(at.get(key(p, j))).normalize(); v.fromBufferAttribute(p, j).addScaledVector(w, e).applyMatrix4(o.matrix); tri.push(v.x, v.y, v.z); } }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(tri, 3)); const c = HEAT[kind][1], m = auraM[kind] || (auraM[kind] = new X.MeshBasicMaterial({ color: new X.Color(c[0] * k, c[1] * k, c[2] * k), side: X.BackSide, blending: X.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false })), o = new X.Mesh(g, m); o.userData.keep = true; o.userData.fx = 'halo'; o.name = 'halo'; o.renderOrder = 2; root.add(o); return o;
  }

  // ---- paint: broken plates with heat between them, on the same sheet as every skin (skins.js: x tail to nose, y across)
  const clip = (p, mx, my, nx, ny) => { const out = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = (a[0] - mx) * nx + (a[1] - my) * ny, db = (b[0] - mx) * nx + (b[1] - my) * ny; if (da <= 0) out.push(a); if (da < 0 !== db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; };
  /** Breaks the sheet into about nx by ny pieces; f(outline, x, y, random, random). */
  function cells(seed, nx, ny, f, jit = .95) {
    const r = rng(seed), dx = 5.2 / nx, dy = 4.2 / ny, P = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) P.push([-2.6 + dx * (i + .5 + (r() - .5) * jit + (j % 2 ? .25 : -.25)), -2.1 + dy * (j + .5 + (r() - .5) * jit), r(), r()]);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = P[j * nx + i]; let q = [[p[0] - 2 * dx, p[1] - 2 * dy], [p[0] + 2 * dx, p[1] - 2 * dy], [p[0] + 2 * dx, p[1] + 2 * dy], [p[0] - 2 * dx, p[1] + 2 * dy]]; for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { const o = (a || b) && i + a >= 0 && i + a < nx && P[(j + b) * nx + i + a]; if (o) q = clip(q, (p[0] + o[0]) / 2, (p[1] + o[1]) / 2, o[0] - p[0], o[1] - p[1]); } if (q.length > 2) f(q, p[0], p[1], p[2], p[3]); }
  }
  const path = (g, q, x = 0, y = 0, k = 1) => { g.beginPath(); q.forEach(([a, b], i) => { const u = x + (a - x) * k, v = y + (b - y) * k; i ? g.lineTo(u, v) : g.moveTo(u, v); }); g.closePath(); };
  /** One plate, cut like a stone: every side of it catches the light differently. lo, hi: its darkest and its lightest colour. */
  function gemcut(g, q, x, y, k, lo, hi, a, b) { const c0 = new X.Color(lo), c1 = new X.Color(hi), c = new X.Color(), ax = x + (a - .5) * .5 * (q[0][0] - x), ay = y + (b - .5) * .7 * (q[1][1] - y), P = q.map(([u, v]) => [x + (u - x) * k, y + (v - y) * k]); path(g, P); g.fillStyle = '#' + c.copy(c0).lerp(c1, .3).getHexString(); g.fill(); for (let i = 0; i < P.length; i++) { const u = P[i], v = P[(i + 1) % P.length], nx = v[1] - u[1], ny = u[0] - v[0], l = Math.hypot(nx, ny) || 1, d = cl(.42 + .5 * (nx / l * .55 - ny / l * .8 * Math.sign(y || 1)) + (b - .5) * .25); path(g, [[ax, ay], u, v]); g.fillStyle = '#' + c.copy(c0).lerp(c1, d * d).getHexString(); g.fill(); } }
  /** From black through red to white: `stops` are colours, t 0..1. */
  const ramp = (stops, t) => { const p = cl(t) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(p)); return '#' + new X.Color(stops[i]).lerp(new X.Color(stops[i + 1]), p - i).getHexString(); };
  const RAMP = { fire: ['#0a0403', '#4a0a03', '#b32606', '#ff6410', '#ffc24e', '#fff6d6'], blood: ['#080203', '#3c0407', '#980b12', '#ea1f22', '#ff8a70', '#ffe9dd'], gold: ['#1c1205', '#6b430e', '#b67d1e', '#edb340', '#ffe28e', '#fffbe9'], storm: ['#0a0c10', '#2a323d', '#6d7d90', '#b9cbdc', '#eaf3fb', '#ffffff'] };

  function tick(dt, wind) { T.value = (T.value + dt) % 600; GUST.value += (Math.min(1.7, wind / 26) - GUST.value) * Math.min(1, dt * 4); for (const m of breathing) m.emissiveIntensity = m.userData.hot * (.8 + .22 * Math.sin(T.value * 1.9 + m.userData.beat) + .1 * Math.sin(T.value * 7.3 + m.userData.beat)); }
  window.EMBER = window.FORGE = { // blades.js takes the name FORGE over later on
    cells, path, gemcut, ramp, RAMP, rng, rock, stone, blade, edge, sabre, horn, loft, chip, flames, along, core, ticks, halo, facets, HEAT, NOISE, flameOf, over, T, GUST, tick, cl, sm };
})();
