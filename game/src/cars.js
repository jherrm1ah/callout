// Car bodies. Every car but the Car Concept (a scanned model) is sculpted here: a lofted body and
// cabin from profile curves, wheel arches cut in the shader, panel gaps and intakes drawn as crisp
// shader zones, then lights, grille, aero, mirrors and wheels as geometry placed on the surface.
// The B8 trio follows the project's own B8 design pictures (assets/b8*.jpg).
// Exposes window.CARLAB {build(id), skinBot(bot, id), wheelSet, addAero, mergeParts, SPEC}.
(() => {
  const X = THREE, V3 = X.Vector3, PI = Math.PI, WR = .396;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  // Monotone cubic through [z, value] knots: smooth, and never overshoots.
  function curve1(k) {
    k = k.slice().sort((a, b) => a[0] - b[0]); const n = k.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((k[i + 1][1] - k[i][1]) / (k[i + 1][0] - k[i][0]));
    m.push(d[0]); for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); m.push(d[n - 2]);
    return (z) => { if (z <= k[0][0]) return k[0][1]; if (z >= k[n - 1][0]) return k[n - 1][1]; let i = 0; while (z > k[i + 1][0]) i++; const h = k[i + 1][0] - k[i][0], t = (z - k[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * k[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
  }
  // Catmull-Rom through section points; `per` samples a span.
  function section(p, per) {
    const out = [], n = p.length, at = (i) => i < 0 ? [-p[-i][0], p[-i][1]] : i >= n ? [-p[2 * n - 2 - i][0], p[2 * n - 2 - i][1]] : p[i];
    for (let i = 0; i < n - 1; i++) for (let s = 0; s < per; s++) { const t = s / per, a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2); out.push([0, 1].map((q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + e[q]) * t * t * t))); }
    out.push(p[n - 1].slice()); return out;
  }
  function skin(rings) {
    const M = rings[0].length, pos = [], idx = []; for (const r of rings) for (const v of r) pos.push(v[0], v[1], v[2]);
    for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < M; j++) { const a = k * M + j, b = k * M + (j + 1) % M, c = a + M, d = b + M; idx.push(a, b, c, b, d, c); }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    let top = 0; for (let i = 0; i < pos.length / 3; i++) if (pos[i * 3 + 1] > pos[top * 3 + 1]) top = i;
    if (g.attributes.normal.getY(top) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } g.setIndex(idx); g.computeVertexNormals(); }
    return g;
  }
  const mirror = (half) => half.concat(half.slice(1, -1).reverse().map((v) => [-v[0], v[1]]));

  function bodyGeo(q) {
    const c = {}; for (const k of ['hw', 'yS', 'yC', 'yb', 'tk']) c[k] = curve1(q[k]);
    const K = q.facet ? 17 : 116, rings = [], ringAt = (z) => {
      const w = c.hw(z), s = c.yS(z), h = c.yC(z), b = c.yb(z), t = c.tk(z), H = s - b, xs = q.xs || .8, fr = Math.max(...[q.wf, q.wr].map((a) => 1 - sm(.3, .62, Math.abs(z - a))));
      return mirror(section([[0, b], [w * .78, b], [w * .92, b + .035], [w * .955 - t * .35, b + H * .2], [w - t, b + H * .45], [w, b + H * .76], [w * .955, b + H * .93], [w * xs, s], [w * (xs - .2 + .06 * fr), h + (s - h) * (.42 + .44 * fr)], [w * .34, h + .004], [0, h]], q.facet ? 1 : 6));
    };
    const warp = (v, ze, sg, L) => { const f = sm(ze - sg * .55, ze, v[2]) * (sg > 0 ? 1 : 1), k = sg > 0 ? f : 1 - sm(ze, ze + .55, v[2]); v[2] -= sg * k * (L.bow * Math.pow(Math.abs(v[0]) / .95, 2.2) + L.lean * (v[1] - .42)); return v; };
    // The face: an edge runs round the nose at prow.y; above it the skin leans back, below it tucks under. dents: hollows [x, y, half
    // width, half height, depth]. bulge: the middle of the bonnet stands a little higher than its sides.
    const face = (v) => {
      const W = q.prow, ax = Math.abs(v[0]); if (q.bulge && v[2] > .6 && v[1] > .5) v[1] += q.bulge[1] * (1 - sm(q.bulge[0] - .06, q.bulge[0] + .06, ax)) * sm(.7, 1.1, v[2]) * (1 - sm(1.75, 2.05, v[2]));
      if (!W || v[2] < 1.7) return v; const f = sm(q.zF - .32, q.zF - .02, v[2]), d = v[1] - W.y, e = Math.sqrt(d * d + .0004) - .02; let k = e * (d > 0 ? W.up : W.dn);
      for (const [x, y, a, b, h] of q.dents || []) { const m = Math.pow((ax - x) / a, 4) + Math.pow((v[1] - y) / b, 4); if (m < 1) k += h * (1 - m) * (1 - m); } v[2] -= k * f; return v;
    };
    const fin = (r) => r.map((v) => face(warp(warp(v.slice(), q.zF, 1, q.nose), q.zR, -1, q.rear)));
    const cap = (ze, sg) => {
      const base = ringAt(ze), b = c.yb(ze), t = Math.max(...base.map((v) => v[1])), ym = (b + t) / 2, hh = (t - b) / 2, w = c.hw(ze), R = .085, out = [];
      for (let j = 1; j <= 5; j++) { const a = j / 5 * PI / 2, e = R * (1 - Math.cos(a)); out.push(base.map((v) => [v[0] * (w - e) / w, ym + (v[1] - ym) * (hh - e) / hh, ze + sg * R * Math.sin(a)])); }
      const l = out[4]; const M = sg > 0 && q.prow ? 20 : 7; for (let j = 1; j <= M; j++) { const s = Math.max(.001, 1 - j / M); out.push(l.map((v) => [v[0] * s, ym + (v[1] - ym) * s, v[2] + (M > 7 ? 0 : sg * .02 * (1 - s * s))])); }
      return out;
    };
    rings.push(...cap(q.zR, -1).reverse()); for (let k = 0; k <= K; k++) { const z = q.zR + (q.zF - q.zR) * k / K; rings.push(ringAt(z).map((v) => [v[0], v[1], z])); } rings.push(...cap(q.zF, 1));
    if (q.facet) { const g = skin(rings.map(fin)).toNonIndexed(); g.computeVertexNormals(); return g; } // folded panels
    return skin(rings.map(fin));
  }
  function cabGeo(q) {
    const a = q.cab, yr = curve1(a.yr), wb = curve1(a.wb), yC = curve1(q.yC), z0 = a.yr[0][0], z1 = a.yr[a.yr.length - 1][0], K = 64, rings = [];
    for (let k = 0; k <= K; k++) {
      const z = z1 + (z0 - z1) * k / K, b = yC(z) - .06, h = Math.max(.002, yr(z) - b), w = wb(z);
      rings.push(mirror(section([[0, b - .02], [w * .8, b - .02], [w, b], [w * .985, b + h * .3], [w * .915, b + h * .66], [w * .8, b + h * .88], [w * .62, b + h * .965], [w * .3, b + h * .997], [0, b + h]], 6)).map((v) => [v[0], v[1], z - (a.bow || .22) * Math.pow(Math.abs(v[0]) / w, 2) * sm(z0 - 1.1, z0, z) + (a.bowR || .12) * Math.pow(Math.abs(v[0]) / w, 2) * (1 - sm(z1, z1 + 1, z))]));
    }
    return skin(rings);
  }

  // ------------------------------------------------------------------ shader zones
  // A zone is a polygon seen from the side (z, y), from above (x, z) or from the front (x, y).
  const f1 = (v) => { const s = (+v).toFixed(4); return s; };
  // Skins: one picture wraps the car like a sheet folded over it: left side, top, right side. uSk is (on, glow, colour shift).
  const SKINHEAD = 'varying vec3 vN;uniform vec3 uSk,uSkS;uniform sampler2D uSkM;uniform float uSkT;uniform sampler2D uMyM;uniform vec4 uMy;uniform vec3 uMyC;uniform float uMyT,uMyW;\n', SKT = { value: 1 }, MYT = { value: 0 }, DIRT = { value: .6 };
  // Mythic paint: a second sheet whose red says where light may run, green when (its place in the wave), blue which scales glint.
  // uMy is (strength, speed, how short the flash is, light that is always there); uMyW: the paint covers the car from the nose back to here.
  const skinU = () => ({ sk: { value: new X.Vector3() }, skS: { value: new X.Color(0) }, skM: { value: null }, my: { value: new X.Vector4() }, myC: { value: new X.Color(0) }, myM: { value: null }, myW: { value: -9 } });
  const bindSkin = (sh, U) => { const u = sh.uniforms; u.uSk = U.sk; u.uSkS = U.skS; u.uSkM = U.skM; u.uSkT = SKT; u.uMy = U.my; u.uMyC = U.myC; u.uMyM = U.myM; u.uMyW = U.myW; u.uMyT = MYT; u.uDirt = DIRT; };
  const SKINFX = `totalEmissiveRadiance+=skE;if(uSk.z>0.)diffuseColor.rgb=mix(diffuseColor.rgb,uSkS,uSk.z*skK*pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),1.6));\n#include <lights_physical_fragment>`;
  const HEAD = SKINHEAD + `varying vec3 vP;uniform float uCp,uLiv,uTint,uDirt;uniform vec3 uLivC;
float sg2(vec2 p,vec2 a,vec2 b){vec2 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));}
float ed(float d){float w=max(fwidth(d),.0008);return 1.-smoothstep(-w,w,d);}
float ew(float d,float w){return 1.-smoothstep(-w,w,d);}
float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*43.);}
float vn2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
  const polyFn = (n, p) => `float ${n}(vec2 p){float d=1e9,s=1.;vec2 a,b;${p.map((v, i) => { const w = p[(i + 1) % p.length]; return `a=vec2(${f1(v[0])},${f1(v[1])});b=vec2(${f1(w[0])},${f1(w[1])});d=min(d,sg2(p,a,b));if((a.y>p.y)!=(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)s=-s;`; }).join('')}return s*d;}\n`;
  // Headlamps are looked at from the front and a bit above: LS and LC are the sine and cosine of that angle.
  const LS = .574, LC = .819;
  // A pixel only works out the outlines it is near: each one is boxed first. (The pixel's size comes from the position, because
  // the usual way, from the distance itself, goes wrong at the edge of a box.) Cars filling the screen cost far less for it.
  const near = (i, p, v) => { const xs = p.p.map((q) => q[0]), ys = p.p.map((q) => q[1]), a = [Math.min(...xs), Math.min(...ys)], b = [Math.max(...xs), Math.max(...ys)], w = { side: 'wS', top: 'wT', front: 'wF', lamp: 'wF' }[p.v]; return `if(${p.if ? '(' + p.if + ')&&' : ''}all(lessThan(abs(${v}-vec2(${f1((a[0] + b[0]) / 2)},${f1((a[1] + b[1]) / 2)})),vec2(${f1((b[0] - a[0]) / 2)},${f1((b[1] - a[1]) / 2)})+${w})))${p.to || 'blk'}=max(${p.to || 'blk'},ew(z${i}(${v}),${w}));`; };
  const VIEW = { side: 'vec2(vP.z,vP.y)', top: 'vec2(ax,vP.z)', front: 'vec2(ax,vP.y)', lamp: `vec2(ax,vP.y*${f1(LC)}-vP.z*${f1(LS)})` };
  function zoneMat(o, z, U) {
    const m = new X.MeshPhysicalMaterial({ name: o.name || 'Paint 1', color: o.c, metalness: o.met != null ? o.met : .45, roughness: o.rou != null ? o.rou : .22, clearcoat: o.cc != null ? o.cc : 1, clearcoatRoughness: .04, envMapIntensity: o.env || .8, side: X.DoubleSide });
    m.extensions = { derivatives: true };
    let fn = '', main = 'float ax=abs(vP.x);vec3 fw=fwidth(vP);float wS=max(length(fw.zy)*.85,.0008),wT=max(length(fw.xz)*.85,.0008),wF=max(length(fw.xy)*.85,.0008);float blk=0.,hol=0.,eye=0.,gls=0.,gap=0.,two=0.;';
    (z.polys || []).forEach((p, i) => { fn += polyFn('z' + i, p.p); main += near(i, p, VIEW[p.v]); });
    (z.lines || []).forEach((l) => { for (let i = 0; i < l.p.length - 1; i++) main += `if(${l.if || 'true'})gap=max(gap,ed(sg2(${VIEW[l.v]},vec2(${l.p[i].map(f1)}),vec2(${l.p[i + 1].map(f1)}))-.0035));`; });
    // Under the car there is no paint: a dark floor with ribs, and between the wheels an opening, where the chassis is (see chassis()).
    if (!z.cab && z.und) main += `float und=smoothstep(-.45,-.7,vN.y)*step(vP.y,${f1(z.und.y + .11)});if(und>.5&&ax<.69&&vP.z<${f1(z.und.a)}&&vP.z>${f1(z.und.b)})discard;blk=max(blk,und);hol=max(hol,und*.8);`;
    main += (z.glsl || '') + 'blk=max(blk,hol);' + ((z.polys || []).some((p) => p.to === 'eye') ? 'if(eye>.5)discard;' : '');
    const cy = (o.R || WR) + .01 - (o.lift || 0), out = o.war ? 'abs(vP.x)>.55' : '(abs(vP.x)>.79||(abs(vP.x)>.45&&vP.y<.6))';
    const cut = (z.arch || []).map((a) => o.oct ? `{vec2 e=abs(vP.zy-vec2(${f1(a[0])},${f1(cy)}));if(${out}&&max(max(e.x,e.y),(e.x+e.y)*.7071)<${f1(a[1])})discard;}` : `if(${out}&&distance(vP.zy,vec2(${f1(a[0])},${f1(cy)}))<${f1(a[1])})discard;`).join('');
    // What the road leaves on a car: dust that climbs from the sills and fans out behind each wheel, chips along the nose, a few long scratches, and a fine metal flake in the paint seen from near.
    const splash = (z.arch || []).map((a) => `dz=vP.z-(${f1(a[0] - a[1])});dh+=.30*exp(-abs(dz)*3.2)*step(dz,.25);`).join('');
    const wear = `float dm=0.;{vec2 dp=abs(vN.z)>.72?vP.xy:abs(vN.y)>.72?vP.xz:vP.zy;float dw=max(wS,wF);float n1=vn2(dp*vec2(7.,13.)),n2=vn2(dp*vec2(31.,47.)+9.),dz,dh=.34;${splash}dm=smoothstep(dh+.12,dh-.30,vP.y+(n1-.5)*.34)*(.35+.65*n2);dm=max(dm,.16*n1*n2)*uDirt*(1.-gls);
float cs=1.-smoothstep(.002,.007,dw),ch=smoothstep(.845,.90,vn2(dp*vec2(131.,117.)+n2*1.7))*smoothstep(.25,.8,vN.z)*smoothstep(.72,.45,vP.y)*step(.42,n1),sc=step(.972,vn2(vec2(dp.y*150.+dp.x*9.,dp.x*2.3)))*step(.62,n1)*step(vN.y,.5);float cw=max(ch*.8,sc*.45)*cs*uDirt*(1.-blk)*(1.-gls);
diffuseColor.rgb*=1.+(h21(floor(vP.zy*430.+vP.x*61.))-.5)*.20*(1.-smoothstep(.0012,.004,dw))*(1.-max(blk,gls));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.072,.070),cw);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.102,.072),dm*.72);skE*=1.-max(dm*.7,cw);}`;
    const src = `sh.uniforms.uCp=U.cp;sh.uniforms.uLiv=U.liv;sh.uniforms.uLivC=U.livC;sh.uniforms.uTint=U.tint;T(sh,U);
sh.vertexShader='varying vec3 vP,vN;\\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\nvP=position;vN=normal;${o.lift ? `vP.y-=${f1(o.lift)};` : ''}');
sh.fragmentShader=${JSON.stringify(HEAD + fn)}+sh.fragmentShader.replace('void main() {',${JSON.stringify('void main() {\n' + cut + (z.cab ? 'if(uCp>.5)discard;' : 'if(uCp>.5&&vP.z<.98&&vP.z>-1.3)discard;'))})
.replace('#include <color_fragment>',${JSON.stringify('#include <color_fragment>\n' + main + LIVERY + `float skK=1.-max(blk,gls);skE*=skK*(1.-gap);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${new X.Color(o.c2 != null ? o.c2 : 0x0b0b0d).toArray().map(f1)}),two*(1.-uSk.x));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006),blk);${!z.cab && z.und ? 'diffuseColor.rgb+=und*vec3(.02,.021,.023)*(.45+.55*step(.12,fract(vP.z*3.4)));' : ''}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.016,.02)*uTint,gls);diffuseColor.rgb*=1.-.93*gap;` + wear)})
.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\\nroughnessFactor=mix(mix(mix(mix(roughnessFactor,.36,blk),.95,hol),.05,gls),.92,dm);').replace('#include <lights_physical_fragment>',${JSON.stringify(SKINFX)}+'\\n#ifdef CLEARCOAT\\nmaterial.clearcoat*=(1.-hol)*(1.-dm);\\n#endif\\nmaterial.specularColor*=1.-hol;')
.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\\nmetalnessFactor=mix(metalnessFactor,.1,max(blk,gls));');`;
    // The source text differs for each car, so three.js never shares one car's program with another.
    m.onBeforeCompile = new Function('U', 'T', `return function(sh){${src}}`)(U, bindSkin);
    // `mine` stops the garage from cloning the material, `cp`/`u` hand it the cockpit cut-away switch.
    m.userData = { mine: true, cp: 1, u: U.cp, U }; return m;
  }
  // Liveries, over the paint and under the black parts.
  const LIVERY = `float lv=0.;
if(uLiv>.5&&uLiv<1.5)lv=ed(abs(ax-.215)-.115);
else if(uLiv>1.5&&uLiv<2.5)lv=ax>.55?ed(abs(vP.y-.46-.09*vP.z)-.035-.03*smoothstep(1.8,-1.8,vP.z)):0.;
else if(uLiv>2.5&&uLiv<3.5)lv=ed(vP.y-.47-.06*sin(vP.z*1.3+.6));
else if(uLiv>3.5&&uLiv<4.5)lv=ed(abs(abs(vP.x+.42)-.0)-.085);
else if(uLiv>4.5){vec2 c=floor(vP.zy*9.+vec2(0.,vP.x*3.));float n=fract(sin(dot(c,vec2(12.9,78.2)))*43758.5);lv=step(1.-smoothstep(1.2,-2.2,vP.z)*.8,n);}
diffuseColor.rgb=mix(diffuseColor.rgb,uLivC,lv);vec3 skE=vec3(0.);
if(uSk.x>.5&&vP.z>uMyW){vec3 sn=abs(vN);float su=vP.z/4.8+.5,sw=smoothstep(-.06,.06,sn.x-max(sn.y,sn.z));if(uMyC.r+uMyC.b>0.)su-=sign(vP.z)*smoothstep(.45,.8,sn.z)*(1.-sw)*(.8-vP.y)/4.8;vec2 sA=vec2(su,.5+vP.x/3.8),sB=vec2(su,.5+(vP.x>0.?1.:-1.)*(1.9-vP.y)/3.8);
vec3 sc=mix(texture2D(uSkM,sA).rgb,texture2D(uSkM,sB).rgb,sw);
diffuseColor.rgb=sc*sc*(sc*.305+.682)+sc*.0125;float sh=max(sc.r,max(sc.g,sc.b));skE=diffuseColor.rgb*(uSk.y*uSkT*sh*sh*sh);
if(uMy.x>0.){vec3 mk=mix(texture2D(uMyM,sA).rgb,texture2D(uMyM,sB).rgb,sw);float ph=fract(uMyT*uMy.y-mk.g/max(mk.r,.04));
skE+=uMyC*(uMy.x*(mk.r*(uMy.w+exp(-ph*uMy.z)*smoothstep(0.,.03,ph))+mk.b*.5*pow(.5+.5*sin(vP.z*2.2+vP.y*1.7-uMyT*1.7),9.)));}}
if(uMyW>-8.)skE+=uMyC*(5.*exp(-abs(vP.z-uMyW)*16.));`;

  // ------------------------------------------------------------------ the cars
  const flat = (v) => [[-3, v], [3, v]];
  const SPEC = {
    // Long bonnet, black roof and bonnet insert, slashed intakes, full aero.
    b8v: {
      c: 0xf2b400, cal: 0xf2c200, zF: 2.18, zR: -2.12, wf: 1.36, wr: -1.36, xs: .8, nose: { bow: .20, lean: .12 }, rear: { bow: .16, lean: -.12 },
      hw: [[2.18, .92], [1.9, .97], [1.36, 1.0], [.8, .955], [.2, .925], [-.4, .94], [-.95, 1.0], [-1.36, 1.035], [-1.8, 1.0], [-2.12, .93]],
      yS: [[2.18, .60], [1.9, .72], [1.36, .905], [.85, .865], [.3, .79], [-.35, .80], [-.95, .905], [-1.36, .965], [-1.8, .94], [-2.12, .90]],
      yC: [[2.18, .54], [1.9, .655], [1.4, .76], [.9, .785], [.2, .8], [-1, .84], [-1.6, .87], [-2.12, .865]],
      yb: [[2.18, .15], [1.7, .12], [-1.6, .12], [-2.12, .24]], tk: [[2.18, .01], [1.36, .0], [.7, .07], [0, .085], [-.6, .06], [-1.36, 0], [-2.12, .02]],
      cab: { yr: [[1.0, .78], [.55, .96], [.1, 1.125], [-.3, 1.185], [-.7, 1.165], [-1.2, 1.05], [-1.75, .89]], wb: [[1.0, .74], [.3, .79], [-.4, .8], [-1.2, .68], [-1.75, .5]] },
      prow: { y: .47, up: .62, dn: .20 }, dents: [[.72, .32, .20, .17, .07]], bulge: [.42, .016], roof: 'black', lamps: 'edge', grille: 'x', intake: 'slash', wing: { y: 1.17, span: 1.8 }, wheel: 'split', pipes: 'quad', splitter: .095, badge: 'B8', plate: 'VELOCITA',
    },
    // The dark GT: narrow swept lamps, a wide slatted grille, vents in a long bonnet, body-colour roof, chrome pipes.
    b8k: {
      c: 0x0c0d0f, met: .35, rou: .42, cc: .35, cal: 0xb01818, zF: 2.14, zR: -2.12, wf: 1.36, wr: -1.36, xs: .76, nose: { bow: .19, lean: .02 }, rear: { bow: .2, lean: .06 },
      hw: [[2.14, .92], [1.9, .985], [1.36, 1.02], [.8, .95], [.2, .91], [-.4, .93], [-.95, 1.02], [-1.36, 1.06], [-1.8, 1.0], [-2.12, .88]],
      yS: [[2.14, .70], [1.9, .82], [1.4, .95], [.85, .91], [.3, .84], [-.35, .85], [-.95, .955], [-1.36, 1.0], [-1.8, .94], [-2.12, .84]],
      yC: [[2.14, .66], [1.9, .745], [1.4, .83], [.9, .865], [.2, .86], [-1, .88], [-1.6, .88], [-2.12, .80]],
      yb: [[2.14, .15], [1.7, .12], [-1.6, .12], [-2.12, .22]], tk: [[2.14, .0], [1.36, .0], [.7, .06], [0, .07], [-.6, .05], [-1.36, 0], [-2.12, .0]],
      cab: { yr: [[.92, .85], [.5, 1.04], [.1, 1.2], [-.3, 1.255], [-.7, 1.23], [-1.25, 1.09], [-1.85, .87]], wb: [[.92, .70], [.3, .755], [-.4, .77], [-1.2, .66], [-1.85, .46]] },
      prow: { y: .49, up: .85, dn: .20 }, dents: [[.76, .30, .16, .14, .07], [0, .34, .56, .17, .05]], bulge: [.36, .030], roof: 'body', lamps: 'oval', grille: 'oval', intake: 'gill', duck: .07, wheel: 'multi', pipes: 'chrome', splitter: .06, badge: 'B8', plate: 'BLACK',
    },
    // The electric one: white and black, turbine-disc wheels, no wing, light bars.
    b8z: {
      c: 0xf1f2f2, met: .1, rou: .2, cal: 0x2a2c31, zF: 2.2, zR: -2.16, wf: 1.38, wr: -1.38, xs: .82, nose: { bow: .22, lean: .14 }, rear: { bow: .22, lean: -.16 },
      hw: [[2.2, .915], [1.9, .965], [1.38, .99], [.8, .945], [.2, .92], [-.4, .93], [-.95, .985], [-1.38, 1.01], [-1.8, .98], [-2.16, .89]],
      yS: [[2.2, .54], [1.9, .67], [1.38, .90], [.85, .84], [.3, .77], [-.35, .78], [-.95, .87], [-1.38, .925], [-1.8, .915], [-2.16, .885]],
      yC: [[2.2, .50], [1.9, .625], [1.4, .74], [.9, .765], [.2, .79], [-1, .83], [-1.6, .86], [-2.16, .87]],
      yb: [[2.2, .15], [1.7, .12], [-1.6, .12], [-2.16, .24]], tk: [[2.2, .0], [1.38, .0], [.7, .055], [0, .065], [-.6, .05], [-1.38, 0], [-2.16, .0]],
      cab: { yr: [[1.12, .74], [.6, .955], [.15, 1.125], [-.3, 1.185], [-.75, 1.17], [-1.3, 1.055], [-2.0, .885]], wb: [[1.12, .74], [.3, .795], [-.4, .81], [-1.2, .72], [-2.0, .56]] },
      prow: { y: .46, up: .66, dn: .22 }, dents: [[.76, .33, .17, .15, .06]], bulge: [.44, .012], roof: 'black', lamps: 'line', grille: 'none', intake: 'band', wheel: 'disc', pipes: 'none', splitter: .05, badge: 'B8', plate: 'ZERO',
    },
    // Long-tail hypercar: teardrop cabin far forward, spine fin, bronze lower half.
    veyronis: {
      c: 0x23262b, c2: 0xb98a3c, met: .7, rou: .2, cal: 0xe8c060, zF: 2.12, zR: -2.42, wf: 1.42, wr: -1.36, xs: .80, nose: { bow: .20, lean: .05 }, rear: { bow: .3, lean: -.3 },
      hw: [[2.12, .90], [1.85, .97], [1.42, 1.0], [.8, .93], [.2, .90], [-.4, .95], [-.95, 1.03], [-1.36, 1.045], [-1.9, .95], [-2.42, .74]],
      yS: [[2.12, .57], [1.85, .735], [1.42, .885], [.95, .80], [.3, .67], [-.35, .74], [-.95, .88], [-1.36, .925], [-1.9, .86], [-2.42, .76]],
      yC: [[2.12, .50], [1.85, .605], [1.45, .70], [1.1, .74], [.2, .74], [-1, .80], [-1.6, .80], [-2.42, .73]],
      yb: [[2.12, .13], [1.7, .1], [-1.6, .1], [-2.42, .3]], tk: [[2.12, .0], [1.42, .0], [.75, .08], [.1, .13], [-.5, .1], [-1.36, 0], [-2.42, .0]],
      cab: { yr: [[1.42, .60], [.95, .84], [.5, 1.02], [.1, 1.105], [-.35, 1.10], [-1.1, .985], [-2.05, .78]], wb: [[1.42, .62], [.7, .74], [0, .76], [-1, .58], [-2.05, .24]], bow: .34 },
      roof: 'body', prow: { y: .47, up: .60, dn: .18 }, dents: [[.74, .27, .17, .12, .05]], bulge: [.30, .016], lamps: 'bars', grille: 'slot', intake: 'scoop', two: true, fin: true, wheel: 'turbine', pipes: 'center', splitter: .07, badge: 'V', plate: 'VEYRONIS',
    },
    // Track weapon: short, open arches, roof scoop, swan-neck wing, dive planes.
    auron: {
      c: 0xe24a06, cal: 0xff6a00, zF: 2.1, zR: -1.95, wf: 1.36, wr: -1.3, xs: .84, nose: { bow: .17, lean: .1 }, rear: { bow: .05, lean: .1 },
      hw: [[2.1, .90], [1.85, .96], [1.36, 1.0], [.85, .90], [.2, .86], [-.4, .92], [-.9, 1.02], [-1.3, 1.05], [-1.7, 1.03], [-1.95, 1.0]],
      yS: [[2.1, .55], [1.85, .745], [1.4, .905], [1.0, .84], [.4, .68], [-.3, .74], [-.9, .92], [-1.3, .97], [-1.7, .92], [-1.95, .86]],
      yC: [[2.1, .45], [1.85, .56], [1.45, .67], [1.1, .725], [.2, .75], [-1, .82], [-1.5, .80], [-1.95, .74]],
      yb: [[2.1, .12], [1.7, .1], [-1.4, .1], [-1.95, .34]], tk: [[2.1, .0], [1.36, .0], [.75, .1], [.1, .15], [-.45, .1], [-1.3, 0], [-1.95, .0]],
      cab: { yr: [[1.36, .60], [.9, .87], [.45, 1.07], [.05, 1.15], [-.4, 1.12], [-.9, .99], [-1.45, .81]], wb: [[1.36, .62], [.7, .70], [0, .72], [-.9, .60], [-1.45, .46]], bow: .3 },
      roof: 'black', prow: { y: .46, up: .60, dn: .20 }, dents: [[.70, .32, .18, .13, .05]], bulge: [.44, .014], lamps: 'claw', grille: 'jaw', intake: 'scoop', scoop: true, dive: true, wing: { y: 1.24, span: 1.86, swan: true }, wheel: 'mono', pipes: 'center', splitter: .11, badge: 'A', plate: 'AURON',
    },
    // The drag-strip muscle car: tall, square and very wide, riveted flares, fat tyres, a scoop you could post a letter in.
    fiend: {
      c: 0xa30a0d, met: .35, rou: .24, cal: 0xd8261c, zF: 2.32, zR: -2.34, wf: 1.44, wr: -1.42, xs: .80, nose: { bow: .15, lean: .015 }, rear: { bow: .09, lean: .06 },
      hw: [[2.32, .94], [2.1, .985], [1.44, 1.035], [.85, .955], [.2, .945], [-.4, .96], [-.95, 1.02], [-1.42, 1.075], [-1.9, 1.015], [-2.34, .955]],
      yS: [[2.32, .78], [2.1, .87], [1.44, .97], [.85, .925], [.3, .89], [-.35, .895], [-.95, .985], [-1.42, 1.03], [-1.9, .99], [-2.34, .935]],
      yC: [[2.32, .775], [2.05, .835], [1.44, .885], [.95, .905], [.2, .90], [-1, .935], [-1.6, .955], [-2.34, .935]],
      yb: [[2.32, .17], [1.8, .13], [-1.7, .13], [-2.34, .27]], tk: [[2.32, .0], [1.44, .0], [.75, .045], [0, .055], [-.6, .04], [-1.42, 0], [-2.34, .0]],
      cab: { yr: [[.94, .885], [.5, 1.085], [.1, 1.275], [-.3, 1.345], [-.75, 1.335], [-1.35, 1.185], [-1.98, .95]], wb: [[.94, .73], [.3, .785], [-.4, .795], [-1.25, .70], [-1.98, .56]] },
      roof: 'body', lamps: 'quad', grille: 'band', plateY: .485, intake: 'none', hood: true, flare: true, fat: true, duck: .055, wheel: 'star', pipes: 'quad', splitter: .085, badge: 'F', plate: 'FIEND',
    },
    // Long-tail hypercar: dark carbon front, white rear haunches wrapped round a huge open side channel.
    vanta: {
      c: 0x24262a, c2: 0xe9ebec, met: .75, rou: .24, cal: 0xff6a00, zF: 2.2, zR: -2.36, wf: 1.40, wr: -1.38, xs: .80, nose: { bow: .22, lean: .16 }, rear: { bow: .12, lean: -.1 },
      hw: [[2.2, .915], [1.9, .97], [1.40, 1.0], [.85, .92], [.2, .86], [-.4, .92], [-.95, 1.03], [-1.38, 1.05], [-1.9, 1.0], [-2.36, .90]],
      yS: [[2.2, .49], [1.9, .665], [1.40, .875], [.95, .81], [.3, .69], [-.35, .75], [-.95, .90], [-1.38, .945], [-1.9, .90], [-2.36, .82]],
      yC: [[2.2, .44], [1.9, .565], [1.45, .685], [1.1, .735], [.2, .75], [-1, .82], [-1.6, .81], [-2.36, .77]],
      yb: [[2.2, .13], [1.7, .1], [-1.6, .1], [-2.36, .34]], tk: [[2.2, .0], [1.40, .0], [.75, .1], [.1, .17], [-.5, .13], [-1.38, 0], [-2.36, .0]],
      cab: { yr: [[1.38, .62], [.92, .86], [.48, 1.045], [.08, 1.125], [-.38, 1.11], [-1.05, .985], [-1.9, .80]], wb: [[1.38, .62], [.7, .72], [0, .73], [-1, .56], [-1.9, .30]], bow: .34 },
      roof: 'black', prow: { y: .47, up: .58, dn: .18 }, dents: [[.74, .30, .18, .14, .05]], bulge: [.40, .014], lamps: 'slit', grille: 'jaw', intake: 'void', two: true, vent: true, wing: { y: 1.03, span: 1.84 }, wheel: 'mono', pipes: 'center', splitter: .12, badge: 'VX', plate: 'VANTA', rim: 0x8d9299,
    },
    // The wedge: one straight line from splitter to roof, Y-shaped lights, black armour below the waist.
    razor: {
      c: 0x960009, c2: 0x0a0b0d, met: .5, rou: .16, cal: 0xc20812, zF: 2.3, zR: -2.24, wf: 1.42, wr: -1.36, xs: .84, nose: { bow: .24, lean: .30 }, rear: { bow: .04, lean: -.28 },
      hw: [[2.3, .90], [2.0, .97], [1.42, 1.015], [.85, .93], [.2, .90], [-.4, .96], [-.95, 1.05], [-1.36, 1.07], [-1.8, 1.04], [-2.24, .98]],
      yS: [[2.3, .46], [2.0, .66], [1.42, .885], [.95, .85], [.3, .77], [-.35, .84], [-.95, .925], [-1.36, .955], [-1.8, .93], [-2.24, .87]],
      yC: [[2.3, .42], [2.0, .53], [1.45, .68], [1.1, .74], [.2, .79], [-1, .85], [-1.6, .86], [-2.24, .82]],
      yb: [[2.3, .12], [1.7, .1], [-1.5, .1], [-2.24, .36]], tk: [[2.3, .0], [1.42, .0], [.75, .09], [.1, .13], [-.5, .08], [-1.36, 0], [-2.24, .0]],
      cab: { yr: [[1.52, .60], [1.0, .82], [.5, 1.02], [.05, 1.115], [-.4, 1.10], [-1.05, 1.0], [-1.85, .87]], wb: [[1.52, .64], [.7, .74], [0, .75], [-1, .60], [-1.85, .42]], bow: .30 },
      roof: 'black', facet: true, lamps: 'fork', grille: 'fang', intake: 'hex', two: true, vent: true, wing: { y: 1.07, span: 1.74 }, wheel: 'split', pipes: 'center', splitter: .12, badge: 'R12', plate: 'RAZOR',
    },
    // The smooth one: satin black, lights set deep in eye sockets, a cabin like a water drop.
    mantis: {
      c: 0x17181b, met: .55, rou: .50, cc: .12, cal: 0xf2c200, zF: 2.12, zR: -2.14, wf: 1.34, wr: -1.34, xs: .80, nose: { bow: .22, lean: .10 }, rear: { bow: .20, lean: -.12 },
      hw: [[2.12, .90], [1.85, .965], [1.34, .99], [.85, .92], [.2, .885], [-.4, .93], [-.95, 1.0], [-1.34, 1.02], [-1.75, .98], [-2.14, .87]],
      yS: [[2.12, .53], [1.85, .68], [1.34, .87], [.9, .82], [.3, .72], [-.35, .76], [-.95, .885], [-1.34, .93], [-1.75, .90], [-2.14, .82]],
      yC: [[2.12, .48], [1.85, .60], [1.4, .72], [1.05, .755], [.2, .77], [-1, .82], [-1.6, .82], [-2.14, .77]],
      yb: [[2.12, .14], [1.7, .11], [-1.5, .11], [-2.14, .32]], tk: [[2.12, .0], [1.34, .0], [.75, .075], [.1, .11], [-.5, .075], [-1.34, 0], [-2.14, .0]],
      cab: { yr: [[1.30, .66], [.85, .89], [.42, 1.07], [.02, 1.15], [-.42, 1.13], [-1.05, .99], [-1.85, .80]], wb: [[1.30, .64], [.7, .745], [0, .765], [-1, .60], [-1.85, .30]], bow: .38 },
      roof: 'black', prow: { y: .47, up: .62, dn: .18 }, dents: [[.76, .27, .16, .12, .05]], bulge: [.36, .018], lamps: 'socket', grille: 'smile', intake: 'crease', duck: .045, wheel: 'mono', pipes: 'center', splitter: .07, badge: 'M7', plate: 'MANTIS',
    },
    // The four-door: a full-size muscle saloon with twin stripes, a wide mouth and swollen arches.
    brute: {
      c: 0xeceeef, c2: 0xc4101a, met: .1, rou: .2, cal: 0xc4101a, zF: 2.46, zR: -2.48, wf: 1.52, wr: -1.50, xs: .80, nose: { bow: .20, lean: .05 }, rear: { bow: .10, lean: .04 },
      hw: [[2.46, .91], [2.2, .965], [1.52, 1.025], [.95, .945], [.2, .935], [-.5, .94], [-1.02, .985], [-1.50, 1.045], [-1.95, .985], [-2.48, .92]],
      yS: [[2.46, .75], [2.2, .845], [1.52, .965], [.95, .945], [.3, .925], [-.45, .945], [-1.0, .985], [-1.50, 1.02], [-1.95, 1.0], [-2.48, .955]],
      yC: [[2.46, .745], [2.2, .81], [1.52, .885], [1.0, .925], [.2, .93], [-1, .965], [-1.6, .985], [-2.48, .955]],
      yb: [[2.46, .17], [1.9, .13], [-1.8, .13], [-2.48, .28]], tk: [[2.46, .0], [1.52, .0], [.85, .04], [0, .05], [-.7, .035], [-1.50, 0], [-2.48, .0]],
      cab: { yr: [[1.08, .90], [.62, 1.12], [.2, 1.32], [-.2, 1.395], [-.75, 1.385], [-1.35, 1.25], [-2.02, .985]], wb: [[1.08, .74], [.4, .795], [-.4, .81], [-1.25, .75], [-2.02, .60]] },
      roof: 'body', lamps: 'visor', grille: 'band', plateY: .485, intake: 'none', stripes: true, four: true, hood: true, fat: true, duck: .06, wheel: 'multi', pipes: 'quad', splitter: .085, badge: 'BR', plate: 'BRUTE',
    },
    // The rear-engined one: tall round-lamp wings, a low bonnet between them, one curve from screen to tail.
    kestrel: {
      c: 0x063f96, met: .35, rou: .2, cal: 0xf2c200, zF: 2.1, zR: -2.2, wf: 1.26, wr: -1.22, xs: .74, nose: { bow: .22, lean: .08 }, rear: { bow: .30, lean: .02 },
      hw: [[2.1, .875], [1.85, .94], [1.26, .965], [.8, .90], [.2, .88], [-.35, .91], [-.8, 1.0], [-1.22, 1.03], [-1.7, .985], [-2.2, .84]],
      yS: [[2.1, .60], [1.85, .79], [1.30, .925], [.8, .87], [.2, .835], [-.35, .86], [-.8, .935], [-1.22, .975], [-1.7, .93], [-2.2, .79]],
      yC: [[2.1, .54], [1.85, .635], [1.3, .735], [.95, .79], [.2, .83], [-1, .87], [-1.6, .87], [-2.2, .765]],
      yb: [[2.1, .15], [1.7, .12], [-1.5, .12], [-2.2, .26]], tk: [[2.1, .0], [1.26, .0], [.7, .05], [0, .06], [-.4, .04], [-1.22, 0], [-2.2, .0]],
      cab: { yr: [[.98, .79], [.55, .995], [.15, 1.19], [-.2, 1.255], [-.62, 1.23], [-1.25, 1.075], [-2.05, .84]], wb: [[.98, .66], [.3, .735], [-.35, .745], [-1.15, .64], [-2.05, .46]] },
      prow: { y: .46, up: .55, dn: .16 }, dents: [[.68, .30, .20, .14, .06], [0, .25, .40, .09, .04]], roof: 'body', lamps: 'round', grille: 'trio', intake: 'none', stripe1: true, wing: { y: 1.30, span: 1.76, swan: true }, wheel: 'multi', pipes: 'center', splitter: .085, badge: 'K6', plate: 'KESTREL', rim: 0xb9bdc4,
    },
  };

  if (window.STANCE) STANCE.fit(SPEC);
  // The front wing stays high past the wheel and only then rounds down to the nose, so there is a body in front of the tyre
  // and not just its arch. The bonnet between the wings comes up with it, a little less.
  for (const [id, full] of Object.entries({ vanta: 1, razor: .9, mantis: 1, kestrel: .62, b8v: 1, b8k: .5, b8z: 1, veyronis: .75, auron: 1 })) {
    const q = SPEC[id], ys = curve1(q.yS), yc = curve1(q.yC), a = ys(q.wf), n = ys(q.zF) + .15 * full, S1 = [], C1 = []; for (let k = 0; k <= 6; k++) { const t = k / 6, z = q.wf + (q.zF - q.wf) * t, up = Math.max(0, a - (a - n) * Math.pow(t, 3.1) - ys(z)) * full; S1.unshift([z, ys(z) + up]); C1.unshift([z, yc(z) + up * .62]); }
    q.nose = { bow: q.nose.bow * .68, lean: q.nose.lean * .6 }; q.podZ = .06;
    q.yS = S1.concat(q.yS.filter((k) => k[0] < q.wf - .02)); q.yC = C1.concat(q.yC.filter((k) => k[0] < q.wf - .02));
  }

  // The outline of the big grille: wide, flat on top, narrower at the bottom.
  const MOUTH = (a, k) => { const c = Math.cos(a), n = Math.sin(a), y = Math.sign(n) * Math.pow(Math.abs(n), .55); return [k * (.50 + .055 * y) * Math.sign(c) * Math.pow(Math.abs(c), .5), .345 + k * .120 * y]; };

  // Zones shared by the family, tuned by the spec.
  function zones(q) {
    const f = q.wf, r = q.wr, z = { arch: q.R ? [[f, q.archR], [r, q.archR]] : [[f, .428], [r, .432]], polys: [], lines: [] }, S = 'ax>.55', P = z.polys, T = 'vP.y>.45&&ax<.8', b = q.R && !q.war ? .085 : 0;
    z.lines.push({ v: 'side', if: S, p: [[.72, .9], [.74, .55], [.66, .22], [-.36, .2]] }, { v: 'side', if: S, p: [[-.36, .2], [-.5, .45], [-.62, .62], [-.6, 1]] });      // door
    z.lines.push({ v: 'side', if: S, p: [[f + .455 + b, .3], [f + .53 + b * .6, .62], [f + .5 + b * .6, .75]] }, { v: 'side', if: S, p: [[r - .46 - b, .3], [r - .55 - b * .4, .62], [r - .5, 1]] });      // bumpers
    z.lines.push({ v: 'side', if: S, p: [[-.24, .655], [-.42, .665]] });                                                                                         // handle
    if (q.cab.yr[0][0] < 1.2) z.lines.push({ v: 'top', if: 'vP.y>.45&&vP.z>.7', p: [[.70, .8], [.66, 1.4], [.5, 1.88], [0, 1.96]] });                                      // bonnet
    else z.lines.push({ v: 'top', if: 'vP.y>.4&&vP.z>1.2', p: [[.5, 1.3], [.42, 1.75], [0, 1.82]] });
    z.lines.push({ v: 'top', if: 'vP.y>.5&&vP.z<-1.', p: [[.5, q.zR + .75], [.62, q.zR + .22], [0, q.zR + .18]] });
    if (q.id === 'b8v') P.push({ v: 'top', if: T + '&&vP.z>.7', p: [[-.01, 1.82], [.17, 1.84], [.44, 1.12], [.62, .7], [-.01, .7]] }, { v: 'top', if: T + '&&vP.z<-1.2', p: [[-.01, -1.2], [.6, -1.2], [.66, -2.3], [-.01, -2.3]] });
    if (q.id === 'b8k') for (const k of [0, 1, 2]) P.push({ hol: 1, v: 'top', if: 'vP.y>.45&&vP.z>.7', p: [[.44 + k * .012, 1.36 - k * .13], [.60, 1.30 - k * .13], [.60, 1.265 - k * .13], [.44 + k * .012, 1.31 - k * .13]] });
    if (q.id === 'b8z') P.push({ v: 'top', if: T + '&&vP.z>.7', p: [[-.01, 1.72], [.36, 1.68], [.6, .95], [.6, .7], [-.01, .7]] });
    if (q.intake === 'void') P.push({ v: 'side', if: S, p: [[-.12, .60], [-.50, .80], [-.84, .85], [-.90, .70], [-.80, .45], [-.88, .24], [-.52, .2], [-.36, .40]] });
    if (q.intake === 'hex') P.push({ v: 'side', if: S, p: [[-.30, .74], [-.62, .90], [-.88, .88], [-.76, .62], [-.86, .40], [-.80, .22], [-.44, .2], [-.58, .46]] });
    if (q.intake === 'crease') P.push({ v: 'side', if: S, p: [[.10, .70], [-.40, .79], [-.80, .81], [-.86, .70], [-.50, .69]] });
    if (q.vent) { P.push(q.id === 'razor' ? { hol: 1, v: 'top', if: 'vP.y>.4&&vP.z>1.2', p: [[.12, 1.74], [.40, 1.86], [.50, 1.66], [.30, 1.60]] } : { hol: 1, v: 'top', if: 'vP.y>.4&&vP.z>1.2', p: [[-.01, 1.66], [.24, 1.72], [.32, 1.50], [.20, 1.44], [-.01, 1.46]] }); }
    if (q.four) z.lines.push({ v: 'side', if: S, p: [[-.36, .9], [-.37, .3]] }, { v: 'side', if: S, p: [[-.42, .2], [-.95, .22], [-1.03, .5], [-1.0, .72], [-.92, 1.05]] }, { v: 'side', if: S, p: [[-.80, .775], [-.98, .785]] });
    if (q.intake === 'slash') P.push({ v: 'side', if: S, p: [[-.62, .80], [-.86, .845], [-.72, .60], [-.84, .36], [-.80, .22], [-.40, .2], [-.52, .44], [-.60, .58]] });
    if (q.intake === 'band') P.push({ v: 'side', if: S, p: [[-.60, .86], [-.88, .9], [-.80, .60], [-.86, .2], [-.52, .2], [-.58, .5]] });
    if (q.intake === 'gill') for (let i = 0; i < 3; i++) P.push({ v: 'side', if: S, p: [[.80 - i * .07, .70], [.775 - i * .07, .70], [.745 - i * .07, .52], [.77 - i * .07, .52]] });
    if (q.intake === 'scoop') P.push({ v: 'side', if: S, p: [[-.28, .66], [-.80, .80], [-.84, .5], [-.78, .30], [-.5, .32]] });
    // Sills.
    P.push({ v: 'side', if: 'ax>.4', p: [[f - .4, .0], [f - .4, .19], [0, .175], [r + .42, .205], [r + .42, .0]] });
    // Front fascia.
    const F = 'vP.z>1.6';
    if (q.grille === 'x') P.push({ v: 'front', if: F, p: [[-.01, .435], [.36, .435], [.47, .33], [.40, .17], [-.01, .17]] }, { v: 'front', if: F, p: [[.60, .41], [.86, .47], [.93, .40], [.88, .17], [.52, .17], [.64, .30]] }, { v: 'front', if: F, p: [[-.01, .145], [.95, .145], [.95, .05], [-.01, .05]] });
    if (q.grille === 'oval') P.push({ v: 'front', if: F, p: [...Array(20)].map((_, i) => { const a = i / 20 * 2 * PI; return MOUTH(a, 1); }) }, { v: 'front', if: F, p: [[.66, .40], [.86, .44], [.91, .20], [.60, .18]] }, { v: 'front', if: F, p: [[-.01, .185], [.42, .185], [.50, .12], [.95, .12], [.95, .05], [-.01, .05]] });
    if (q.grille === 'none') P.push({ v: 'front', if: F, p: [[-.01, .335], [.42, .335], [.56, .235], [.66, .25], [.78, .43], [.95, .50], [.95, .05], [-.01, .05]] });
    if (q.grille === 'fang') P.push({ v: 'front', if: F, p: [[-.01, .30], [.34, .31], [.46, .41], [.66, .36], [.88, .52], [.94, .30], [.90, .08], [-.01, .08]] });
    if (q.grille === 'smile') P.push({ v: 'front', if: F, p: [[-.01, .24], [.30, .245], [.48, .32], [.74, .40], [.90, .30], [.86, .12], [-.01, .10]] });
    if (q.grille === 'trio') P.push({ v: 'front', if: F, p: [[-.01, .33], [.36, .33], [.42, .17], [-.01, .17]] }, { v: 'front', if: F, p: [[.48, .40], [.80, .43], [.88, .20], [.52, .17]] });
    if (q.grille === 'band') { P.push({ v: 'front', if: F, p: [[-.01, .735], [.86, .725], [.90, .69], [.88, .565], [.84, .545], [-.01, .535]] }, { v: 'front', if: F, p: [[-.01, .43], [.50, .43], [.58, .25], [.52, .2], [-.01, .2]] }, { v: 'front', if: F, p: [[.70, .43], [.86, .43], [.86, .24], [.66, .24]] });
      z.lines.push({ v: 'top', if: 'vP.y>.6&&vP.z>.9', p: [[.40, .98], [.38, 2.1]] }); P.push({ v: 'top', if: T.replace('.8', '.7') + '&&vP.z>.9', p: [[.46, 1.78], [.60, 1.70], [.60, 1.50], [.46, 1.56]] }); }
    if (q.grille === 'slot') P.push({ v: 'front', if: F, p: [[-.01, .30], [.50, .33], [.80, .43], [.88, .20], [.6, .13], [-.01, .13]] });
    if (q.grille === 'jaw') P.push({ v: 'front', if: F, p: [[-.01, .29], [.28, .29], [.36, .40], [.86, .46], [.92, .10], [-.01, .10]] });
    // Tail panel and lower rear.
    P.push({ v: 'front', if: 'vP.z<-1.7', p: q.id === 'b8k' || q.id === 'fiend' ? [[-.01, .40], [.78, .40], [.9, .05], [-.01, .05]] : [[-.01, .74], [.78, .74], [.70, .56], [.95, .44], [.95, .05], [-.01, .05]] });
    if (q.id === 'vanta') z.glsl = 'two=ax>.35?ed(vP.z+.40-.75*(vP.y-.55)):0.;if(vP.z>1.7&&ax>.42)two=max(two,ed(max(vP.y-.245-.10*(ax-.42),.165-vP.y)));';
    else if (q.id === 'razor') z.glsl = 'float zz=.44+.10*abs(fract(vP.z*.55+.2)*2.-1.);two=ax>.6?ed(vP.y-zz):0.;if(vP.z<-1.2)two=max(two,ed(vP.y-.62));';
    else if (q.stripes) z.glsl = 'if(vP.y>.42){blk=max(blk,ed(max(ax-.30,.045-ax)));two=ed(max(ax-.330,.300-ax));}';
    else if (q.stripe1) z.glsl = 'if(vP.y>.42)blk=max(blk,ed(max(ax-.17,.13-ax)));';
    else if (q.two) z.glsl = 'two=ax>.3||vP.z>1.5?ed(vP.y-.40-.20*smoothstep(-.2,-1.6,vP.z)-.05*smoothstep(.6,1.8,vP.z)):0.;two=max(two,vP.y>.5?ed(ax-.05):0.);';
    // Openings are real holes: no gloss. The sills, tail panel and painted panels stay as they are.
    for (const p of P) if (p.if === S || p.if === F || p.hol) p.to = 'hol';
    return z;
  }
  function cabZones(q) {
    const c = q.cab, z0 = c.yr[0][0], z1 = c.yr[c.yr.length - 1][0], pk = c.yr[3][0], z = { cab: true, polys: [], lines: [] }, yr = curve1(c.yr), yC = curve1(q.yC), at = (u) => yr(u);
    // Side glass: under the roof line, over the belt, between the pillars.
    const top = [], bot = []; for (let k = 0; k <= 8; k++) { const u = z0 - .42 + (pk - .72 - (z0 - .42)) * k / 8; top.push([u, yC(u) + (at(u) - yC(u)) * (k < 1 ? .1 : k > 7 ? .5 : .80)]); bot.push([u, yC(u) + .035]); }
    z.polys.push({ v: 'side', to: 'gls', if: 'ax>.36', p: [...top, ...bot.reverse()] });
    // Windscreen and rear glass, seen from above.
    z.polys.push({ v: 'top', to: 'gls', p: [[-.01, z0 + .1], [.7, z0 + .1], [.64, pk + .62], [.50, pk + .42], [-.01, pk + .46]] });
    z.polys.push({ v: 'top', to: 'gls', p: [[-.01, pk - .55], [.46, pk - .55], [.36, z1 + .35], [-.01, z1 + .25]] });
    z.lines.push({ v: 'side', if: 'ax>.36', p: [[pk - .28, .7], [pk - .24, 1.3]] });
    if (q.four) z.lines.push({ v: 'side', if: 'ax>.36', p: [[pk - .86, .7], [pk - .78, 1.32]] });
    if (q.id === 'vanta') z.glsl = 'two=ed(ax-.17)*(1.-gls);'; else if (q.stripes) z.glsl = 'blk=max(blk,ed(max(ax-.30,.045-ax))*(1.-gls));two=ed(max(ax-.330,.300-ax))*(1.-gls);'; else if (q.stripe1) z.glsl = 'blk=max(blk,ed(max(ax-.17,.13-ax))*(1.-gls));'; else if (q.two && q.id !== 'razor') z.glsl = 'two=ed(ax-.05);';
    return z;
  }

  // ------------------------------------------------------------------ parts
  const std = (o) => new X.MeshStandardMaterial(o);
  const led = (c, i = 2.2) => std({ color: 0x111111, emissive: c, emissiveIntensity: i, roughness: .3 });
  const shared = {};
  // ------------------------------------------------------------------ headlamps
  // Each lamp is a real opening: a bowl sunk into the body with projector lenses and light guides in it, and a clear cover.
  // Its two long edges are given seen from above, x and z, from the nose to the wing: a the upper one, b the lower.
  // eyes: [how far along, how far across, size, square]; lit: light guides through [along, across] points.
  /** A ring of light in an oval lamp: k of its size, from a to b round it. */
  const hoop = (k, a, b) => Array.from({ length: 33 }, (_, i) => { const w = PI * 2 * (a + (b - a) * i / 32) - PI / 2, u = k * Math.sin(w), t = Math.acos(clamp(-u, -1, 1)) / PI; return [t, .5 + .5 * k * Math.cos(w) / Math.sin(PI * t)]; });
  const PODS = {
    bars: { f: 1, a: [[.40, .580], [.66, .670], [.885, .790]], b: [[.41, .540], [.70, .605], [.910, .715]], eyes: [[.20, .52, .33, 1], [.38, .52, .33, 1], [.56, .52, .33, 1], [.74, .52, .32, 1]], lit: [[[.03, .10], [.5, .09], [.97, .12]]] },
    socket: { f: 1, a: [[.47, .610], [.66, .700], [.875, .775]], b: [[.44, .550], [.72, .585], [.905, .675]], eyes: [[.32, .52, .32], [.52, .50, .32], [.71, .50, .31]], lit: [[[.02, .86], [.35, .91], [.78, .90], [.96, .74]]] },
    slit: { f: 1, a: [[.42, .585], [.68, .665], [.880, .760]], b: [[.44, .555], [.72, .612], [.905, .700]], eyes: [[.28, .5, .34, 1], [.46, .5, .34, 1], [.64, .5, .34, 1]], lit: [[[.03, .12], [.5, .10], [.97, .12]], [[.72, .88], [.97, .86]]] },
    fork: { hard: 1, a: [[.42, 2.0], [.58, 1.80], [.84, 1.50]], b: [[.52, 2.05], [.76, 1.90], [.90, 1.60]], eyes: [[.72, .46, .30]], lit: [[[.04, .5], [.42, .5]], [[.42, .5], [.62, .10], [.95, .12]], [[.42, .5], [.60, .90], [.95, .88]]] },
    claw: { f: 1, a: [[.54, .555], [.60, .650], [.74, .765]], b: [[.76, .530], [.855, .630], [.885, .740]], eyes: [[.28, .52, .27], [.60, .50, .28]], lit: [[[.03, .10], [.5, .09], [.97, .16]], [[.10, .91], [.5, .92], [.90, .88]]] },
    // f: the edges are given seen from the front, x and y. oval: [x, y, half width, half height, lean] instead of edges.
    edge: { f: 1, a: [[.44, .570], [.66, .640], [.875, .745]], b: [[.40, .520], [.68, .545], [.905, .640]], eyes: [[.40, .48, .33, 1], [.56, .48, .33, 1], [.72, .48, .33, 1]], lit: [[[.03, .88], [.5, .88], [.96, .84]], [[.60, .11], [.96, .13]]] },
    line: { f: 1, a: [[.46, .550], [.68, .605], [.870, .700]], b: [[.44, .515], [.70, .540], [.900, .625]], eyes: [[.62, .50, .32, 1], [.76, .50, .32, 1]], lit: [[[.02, .5], [.5, .5]], [[.50, .87], [.96, .84]], [[.50, .13], [.96, .14]]] },
    round: { oval: [.705, .690, .128, .092, .050], rim: 1, deep: .085, eyes: [[.34, .29, .20], [.34, .71, .20], [.66, .29, .20], [.66, .71, .20]], lit: [hoop(.86, 0, 1)] },
    oval: { f: 1, deep: .085, a: [[.50, .600], [.68, .690], [.880, .755]], b: [[.49, .555], [.74, .590], [.910, .680]], eyes: [[.44, .50, .34], [.66, .50, .34]], lit: [[[.03, .14], [.5, .12], [.97, .16]], [[.74, .88], [.97, .84]]] },
  };
  const TS = [0, .012, .05, .12, .2, .28, .36, .44, .52, .60, .68, .76, .84, .91, .96, .99, 1], VS = [0, .05, .16, .33, .5, .67, .84, .95, 1], DEEP = [0, .62, .93, 1, 1, 1, .93, .62, 0];
  /** Lays a lamp on a body: a grid of points on the skin, and the outline the paint is cut along. */
  function podOf(q, o, ray) {
    const down = (x, z) => { const h = ray(new V3(x, 3, z), new V3(0, -1, 0)); return h && h.point; }, U = (p) => p.y * LC - p.z * LS;
    const rail = (k) => { const cv = k.map((p) => new V3(p[0], p[1], 0)), c = o.hard ? null : new X.CatmullRomCurve3(cv, false, 'centripetal'); return TS.map((t) => { const p = c ? c.getPoint(t) : t < .5 ? cv[0].clone().lerp(cv[1], t * 2) : cv[1].clone().lerp(cv[2], t * 2 - 1), h = down(p.x, p.y + (q.podZ || 0)) || down(p.x, p.y - .06); return [p.x, U(h)]; }); };
    // The point of the skin that lies under a point of the lamp's picture.
    let hug = (x, u) => { let lo = 1.0, hi = q.zF + .1, best = null; for (let i = 0; i < 15; i++) { const m = (lo + hi) / 2, h = down(x, m); if (h && U(h) > u) { lo = m; best = h; } else hi = m; } return best || down(x, lo); };
    // The same two, found from the front: a steep face hides from a look straight down.
    const ahead = (x, y) => { const h = ray(new V3(x, y, 4), new V3(0, 0, -1)); return h && h.point; }, hugF = (x, u) => { let lo = .2, hi = 1.05, best = null; for (let i = 0; i < 15; i++) { const m = (lo + hi) / 2, h = ahead(x, m); if (h && U(h) < u) { lo = m; best = h; } else hi = m; } return best || ahead(x, .3); };
    const railF = (k) => { const c = new X.CatmullRomCurve3(k.map((p) => new V3(p[0], p[1], 0)), false, 'centripetal'); return TS.map((t) => { const p = c.getPoint(t); return [p.x, U(ahead(p.x, p.y))]; }); };
    const E = o.oval, egg = (s) => { const u0 = U(ahead(E[0], E[1])); return TS.map((t) => { const a = PI * t; return [E[0] - E[4] * Math.cos(a) + s * E[2] * Math.sin(a), u0 - E[3] * Math.cos(a)]; }); };
    if (E || o.f) hug = hugF;
    const A = E ? egg(-1) : o.f ? railF(o.a) : rail(o.a), B = E ? egg(1) : o.f ? railF(o.b) : rail(o.b), pts = TS.map((t, i) => VS.map((v) => { const x = A[i][0] + (B[i][0] - A[i][0]) * v, u = A[i][1] + (B[i][1] - A[i][1]) * v; return hug(x, u); }));
    return { o, pts, edge: [...A, ...B.slice().reverse()] };
  }
  function lampUnit(add, root, pod, s, W, A2) {
    const g = new X.Group(); g.scale.x = s; root.add(g); const { o, pts } = pod, n = new V3(0, LS, LC), D = o.deep || .075, nT = TS.length, nV = VS.length;
    const glass = shared.cover || (shared.cover = coverM()), bed = bedM();
    const sheet = (f, m) => { const pos = [], idx = [], uv = []; for (let i = 0; i < nT; i++) for (let j = 0; j < nV; j++) { const p = f(i, j); pos.push(p.x, p.y, p.z); uv.push(TS[i], VS[j]); if (i < nT - 1 && j < nV - 1) { const a = i * nV + j; idx.push(a, a + nV, a + 1, a + 1, a + nV, a + nV + 1); } } const q = new X.BufferGeometry(); q.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new X.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals(); const e = add(q, m, 0, 0, 0, g); e.castShadow = false; return e; };
    const endD = (i) => { const t = TS[i], e = Math.min(t, 1 - t); return e <= 0 ? 0 : e < .02 ? .62 : e < .06 ? .93 : 1; };
    sheet((i, j) => pts[i][j].clone().addScaledVector(n, -D * Math.min(endD(i), DEEP[j])), bed); sheet((i, j) => pts[i][j].clone().addScaledVector(n, .002), glass);
    const at = (t, v) => { let i = 0, j = 0; while (i < nT - 2 && TS[i + 1] < t) i++; while (j < nV - 2 && VS[j + 1] < v) j++; const a = (t - TS[i]) / (TS[i + 1] - TS[i]), b = (v - VS[j]) / (VS[j + 1] - VS[j]); return pts[i][j].clone().lerp(pts[i + 1][j], a).lerp(pts[i][j + 1].clone().lerp(pts[i + 1][j + 1], a), b); };
    const tube = (P, r, m, closed, k = 3) => { const e = add(new X.TubeGeometry(new X.CatmullRomCurve3(P, !!closed, 'centripetal'), P.length * k, r, 6, !!closed), m, 0, 0, 0, g); e.castShadow = false; return e; };
    tube([...pts.map((r) => r[0]), ...pts.slice().reverse().map((r) => r[nV - 1])].filter((p, i, L) => !i || p.distanceTo(L[i - 1]) > .012), o.rim ? .0062 : .0042, o.rim ? shared.alu : shared.carbon, true, 2);
    for (const L of o.lit) { const P = [], c = L.length > 8 ? 1 : 6; for (let k = 0; k < L.length - 1; k++) for (let i = 0; i < c; i++) P.push([L[k][0] + (L[k + 1][0] - L[k][0]) * i / c, L[k][1] + (L[k + 1][1] - L[k][1]) * i / c]); P.push(L[L.length - 1]); const Q = P.map(([t, v]) => at(t, v).addScaledVector(n, -.014)); tube(Q, .0058, W); glow(add, g, Q, .030, n); }
    for (const [t, v, k, sq] of o.eyes) {
      // Each projector stands square to the lamp: its side along the lamp, its face half to the skin and half ahead.
      const r = at(t, 0).distanceTo(at(t, 1)) * k * (sq ? 1.12 : 1.04), along = at(Math.min(1, t + .06), v).sub(at(Math.max(0, t - .06), v)).normalize(), out = along.clone().cross(at(t, 1).sub(at(t, 0))).normalize(); if (out.z + out.y < 0) out.negate(); out.multiplyScalar(.55).add(new V3(.10, .10, .75)).normalize(); const ax = along.addScaledVector(out, -along.dot(out)).normalize();
      const e = new X.Group(); e.position.copy(at(t, v)).addScaledVector(n, -D * (sq ? .50 : .56)); e.quaternion.setFromRotationMatrix(new X.Matrix4().makeBasis(ax, out.clone().cross(ax), out)); g.add(e); lens(add, e, r, sq); }
  }
  // The inside of a lamp, painted once for every car: on the left a round projector, on the right a square one. The first picture is what
  // the parts look like, the second the light they give: strongest under a sharp edge, the way a dipped beam looks from the front.
  function eyePics() {
    const N = 256, pic = (f) => { const c = document.createElement('canvas'); c.width = N * 2; c.height = N; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N * 2, N); f(g); const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; t.anisotropy = 4; return t; }, C = N / 2, R = N * .49;
    const soft = (g, x, y, r, L) => { const q = g.createRadialGradient(x, y, 0, x, y, r); L.forEach(([k, c]) => q.addColorStop(k, c)); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
    const sq = (g, k, rad) => { const h = R * k, x = N + C - h, y = C - h, w = h * 2, e = h * rad; g.beginPath(); g.moveTo(x + e, y); g.arcTo(x + w, y, x + w, y + w, e); g.arcTo(x + w, y + w, x, y + w, e); g.arcTo(x, y + w, x, y, e); g.arcTo(x, y, x + w, y, e); g.closePath(); };
    const map = pic((g) => {
      soft(g, C, C, R, [[0, '#1a2029'], [.5, '#10141a'], [.66, '#05070a'], [.70, '#5c636c'], [.74, '#15181c'], [.93, '#2b3036'], [1, '#0a0b0d']]); g.strokeStyle = 'rgba(150,160,172,.34)'; g.lineWidth = 1.5; for (let k = 0; k < 48; k++) { const a = k / 48 * 2 * PI; g.beginPath(); g.moveTo(C + Math.cos(a) * R * .75, C + Math.sin(a) * R * .75); g.lineTo(C + Math.cos(a) * R * .95, C + Math.sin(a) * R * .95); g.stroke(); }
      g.fillStyle = '#0b0d10'; sq(g, 1, .22); g.fill(); g.strokeStyle = '#4b525b'; g.lineWidth = 5; sq(g, .93, .22); g.stroke(); g.fillStyle = '#141a22'; sq(g, .78, .3); g.fill(); g.strokeStyle = 'rgba(130,142,156,.35)'; g.lineWidth = 2; for (let k = -3; k < 4; k++) { g.beginPath(); g.moveTo(N + C + k * R * .22, C - R * .76); g.lineTo(N + C + k * R * .22, C + R * .76); g.stroke(); }
    });
    const lit = pic((g) => {
      const beam = (x, w) => { g.save(); g.beginPath(); g.rect(x - w, C - R * .06, w * 2, w * 1.3); g.clip(); soft(g, x, C + R * .10, w * .92, [[0, '#ffffff'], [.16, '#f6faff'], [.34, '#a9c6ec'], [.58, '#44648f'], [.82, '#142234'], [1, '#000']]); g.restore(); const q = g.createLinearGradient(0, C - R * .5, 0, C - R * .05); q.addColorStop(0, 'rgba(40,64,104,0)'); q.addColorStop(1, 'rgba(70,104,158,.42)'); g.fillStyle = q; g.fillRect(x - w * .66, C - R * .5, w * 1.32, R * .45); };
      g.save(); g.beginPath(); g.arc(C, C, R * .64, 0, 7); g.clip(); beam(C, R * .66); soft(g, C - R * .25, C - R * .30, R * .20, [[0, 'rgba(150,120,255,.55)'], [1, 'rgba(90,70,200,0)']]); g.restore(); g.strokeStyle = 'rgba(190,214,245,.30)'; g.lineWidth = 4; g.beginPath(); g.arc(C, C, R * .86, .35, PI - .35); g.stroke();
      g.save(); sq(g, .78, .3); g.clip(); beam(N + C, R * .84); g.restore();
    });
    return [map, lit];
  }
  const bedM = () => shared.bed || (shared.bed = std({ color: 0x040506, roughness: .8, metalness: 0, envMapIntensity: .3, side: X.DoubleSide }));
  const eyeM = () => { if (shared.eye) return shared.eye; const [map, lit] = eyePics(); return shared.eye = std({ map, emissiveMap: lit, emissive: 0xffffff, emissiveIntensity: 2.1, roughness: .07, metalness: .1, envMapIntensity: 1.25 }); };
  /** Soft light round a light guide: a thin ribbon along its points, bright in the middle and gone at the sides. face: the way it looks. */
  function glow(add, g, P, w, face, closed) {
    const m = shared.halo || (shared.halo = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const q = c.getContext('2d'), k = q.createLinearGradient(0, 0, 0, 64); for (let i = 0; i <= 16; i++) { const u = Math.abs(i / 8 - 1), a = (1 - u) ** 2.2; k.addColorStop(i / 16, `rgb(${a * 150 | 0},${a * 185 | 0},${a * 235 | 0})`); } q.fillStyle = k; q.fillRect(0, 0, 4, 64); const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; return new X.MeshBasicMaterial({ map: t, blending: X.AdditiveBlending, transparent: true, depthWrite: false, side: X.DoubleSide, toneMapped: false, opacity: .75 }); })());
    const L = closed ? [...P, P[0]] : P, pos = [], uv = [], idx = [], d = new V3(); L.forEach((p, i) => { const a = L[i ? i - 1 : closed ? L.length - 2 : 0], b = L[i < L.length - 1 ? i + 1 : closed ? 1 : i]; d.copy(b).sub(a).cross(face).normalize().multiplyScalar(w); pos.push(p.x + d.x + face.x * .004, p.y + d.y + face.y * .004, p.z + d.z + face.z * .004, p.x - d.x + face.x * .004, p.y - d.y + face.y * .004, p.z - d.z + face.z * .004); uv.push(.5, 0, .5, 1); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); });
    const q = new X.BufferGeometry(); q.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new X.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals(); add(q, m, 0, 0, 0, g).castShadow = false;
  }
  const circle = (r, n, z = 0, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * 2 * PI; return new V3(Math.cos(a) * r, Math.sin(a) * r, z); });
  /** One projector, looking along z: a dark cup, a thin rim and one domed glass with the picture in it. */
  function lens(add, e, r, sq) {
    const no = (o) => { o.castShadow = false; return o; }, m = eyeM(); mats();
    const face = (g, h, x0, up) => { const p = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / h, y = p.getY(i) / h; U.setXY(i, x0 + .25 + x * .245, .5 + y * .49); p.setZ(i, up * (sq ? (1 - x * x) * (1 - y * y) : Math.max(0, 1 - x * x - y * y))); } g.computeVertexNormals(); return g; };
    if (sq) { const h = r * .92; no(add(new X.BoxGeometry(h * 2.06, h * 2.06, .034), shared.matte, 0, 0, -.018, e)); for (const [w, y, x0, y0] of [[h * 2.12, h * .09, 0, h], [h * 2.12, h * .09, 0, -h], [h * .09, h * 2.12, h, 0], [h * .09, h * 2.12, -h, 0]]) no(add(new X.BoxGeometry(w, y, .020), shared.alu, x0, y0, -.004, e)); no(add(face(new X.PlaneGeometry(h * 1.96, h * 1.96, 6, 6), h, .5, h * .22), m, 0, 0, .001, e)); return; }
    no(add(new X.CylinderGeometry(r * 1.04, r * .9, .05, 24, 1, true).rotateX(PI / 2), shared.matte, 0, 0, -.022, e)); no(add(new X.TorusGeometry(r, r * .045, 6, 32), shared.alu, 0, 0, .003, e));
    const g = new X.CylinderGeometry(r * .3, r * .985, 0, 28, 4, true).rotateX(PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.floor(i / 29), q = [0, .3, .58, .82, 1][k] * r * .985, a = (i % 29) / 28 * 2 * PI; p.setXYZ(i, Math.sin(a) * q, Math.cos(a) * q, 0); } face(g, r, 0, r * .34); { const v = new V3(), N = g.attributes.normal; for (let i = 0; i < p.count; i++) { v.set(p.getX(i) * .62 / r, p.getY(i) * .62 / r, 1).normalize(); N.setXYZ(i, v.x, v.y, v.z); } } no(add(g, m, 0, 0, 0, e));
    // the triangles above: turn them so that their faces look ahead
    { const I = g.index, a = new V3(), b = new V3(), c = new V3(); for (let i = 0; i < I.count; i += 3) { a.fromBufferAttribute(p, I.getX(i)); b.fromBufferAttribute(p, I.getX(i + 1)); c.fromBufferAttribute(p, I.getX(i + 2)); if (b.sub(a).cross(c.sub(a)).z < 0) { const t = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, t); } } }
  }
  /** The Car Concept is a scanned model and its lamps are bare slits of glass: smoke the glass and put a light guide and three small projectors behind each. */
  function slitLamps(m) {
    mats(); m.updateMatrixWorld(true); let h = null; m.traverse((o) => { if (o.isMesh && o.material.name === 'Headlight') h = o; }); if (!h) return; const inv = m.matrixWorld.clone().invert(), p = h.geometry.attributes.position, P = [], out = new V3(0, .62, .78), W = led(0xeaf3ff, 2.6); for (let i = 0; i < p.count; i++) P.push(new V3().fromBufferAttribute(p, i).applyMatrix4(h.matrixWorld).applyMatrix4(inv));
    h.material = shared.lens; const g = new X.Group(); g.name = 'slits'; const add = (q, a, x = 0, y = 0, z = 0, to = g) => { const o = new X.Mesh(q, a); o.position.set(x, y, z); to.add(o); return o; };
    for (const s of [-1, 1]) {
      const L = P.filter((v) => v.x * s > .1), x0 = Math.min(...L.map((v) => v.x * s)), x1 = Math.max(...L.map((v) => v.x * s)), at = (t, k) => { const x = x0 + (x1 - x0) * t, N = L.slice().sort((a, b) => Math.abs(a.x * s - x) - Math.abs(b.x * s - x)).slice(0, 10).sort((a, b) => a.y - b.y), lo = N[0], hi = N[N.length - 1]; const v = lo.clone().lerp(hi, k); v.x = s * x; return v; };
      const Q = [.06, .2, .35, .5, .65, .8, .94].map((t) => at(t, .22).addScaledVector(out, .006)); const c = new X.CatmullRomCurve3(Q); add(new X.TubeGeometry(c, 20, .0042, 6), W).castShadow = false; glow(add, g, c.getPoints(16), .024, out);
      for (const t of [.46, .60, .74]) { const e = new X.Group(); e.position.copy(at(t, .62)).addScaledVector(out, -.004); e.quaternion.setFromUnitVectors(new V3(0, 0, 1), new V3(s * .06, .30, 1).normalize()); g.add(e); lens(add, e, .0155, 0); }
    }
    mergeParts(g); m.add(g);
  }
  const coverM = () => std({ color: 0x8fa0b0, roughness: .03, metalness: 0, transparent: true, opacity: .13, depthWrite: false, envMapIntensity: 1.6 });
  /** Where the two headlamps shine from: [to the side, up, ahead]. */
  function lampsAt(root, W, A2) {
    root.updateMatrixWorld(true); const c = new V3(), o1 = [0, 0, 0]; let n = 0; root.traverse((o) => { if (!o.isMesh || o.material !== W && o.material !== A2 && o.material !== shared.eye) return; o.geometry.computeBoundingSphere(); c.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld); if (c.z < .9 || Math.abs(c.x) < .2) return; const w = o.material === W ? 1 : 3; o1[0] += Math.abs(c.x) * w; o1[1] += c.y * w; o1[2] += c.z * w; n += w; });
    return n ? o1.map((q) => q / n) : [.68, .66, 1.8];
  }
  const mats = () => Object.assign(shared, shared.carbon ? {} : {
    carbon: std({ color: 0x0a0a0c, roughness: .38, metalness: .4 }), matte: std({ color: 0x070708, roughness: .9 }), chrome: std({ color: 0xb9bdc4, metalness: 1, roughness: .2 }), hot: led(0xff5a10, .5),
    well: std({ color: 0x040405, roughness: 1, side: X.DoubleSide }), lens: new X.MeshPhysicalMaterial({ color: 0x20242a, roughness: .04, metalness: .2, clearcoat: 1 }), alu: std({ color: 0x585d66, metalness: .85, roughness: .42 }),
  });

  // Wheel designs: the scanned tyre and brake stay, the spokes are ours. Outer face at +x for the right side.
  const WHEELS = {
    split: (add, m) => { for (let i = 0; i < 7; i++) for (const o of [-1, 1]) spoke(add, m, (i + o * .13) / 7 * 2 * PI, o * .035, .03, .036, .05); },
    multi: (add, m) => { for (let i = 0; i < 10; i++) for (const o of [-1, 1]) spoke(add, m, (i + o * .1) / 10 * 2 * PI, o * .055, .017, .034, .05); },
    disc: (add, m) => { const d = add(new X.CylinderGeometry(.268, .285, .02, 48).rotateZ(-PI / 2), m); d.position.x = .095; for (let i = 0; i < 6; i++) { const s = add(new X.BoxGeometry(.006, .13, .012), shared.alu); s.position.set(.107, Math.cos(i * PI / 3) * .17, Math.sin(i * PI / 3) * .17); s.rotation.x = i * PI / 3; } },
    turbine: (add, m) => { for (let i = 0; i < 14; i++) spoke(add, m, i / 14 * 2 * PI, .03, .046, .02, .05, .42); },
    mono: (add, m) => { for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { spoke(add, m, i / 5 * 2 * PI + s * .125, s * .02, .042, .046, .058); spoke(add, m, i / 5 * 2 * PI + s * .19, s * .17, .016, .03, .045); } },
  };
  WHEELS.star = (add, m) => { for (let i = 0; i < 5; i++) for (const o of [-1, 1]) { spoke(add, m, i / 5 * 2 * PI + o * .10, o * .10, .030, .045, .05); spoke(add, m, i / 5 * 2 * PI + o * .045, o * .02, .016, .03, .035); } add(new X.TorusGeometry(.285, .010, 8, 48).rotateY(PI / 2), shared.alu).position.x = .118; for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI; add(new X.CylinderGeometry(.006, .006, .012, 8).rotateZ(PI / 2), shared.chrome).position.set(.126, Math.cos(a) * .272, Math.sin(a) * .272); } };
  /** One spoke: a bevelled bar that is widest at the hub, thins out, and flares where it meets the rim. a: which way it points. off: how far it leans to the side. w, d: how wide and deep. dish: how far its end stands out. */
  function spoke(add, m, a, off, w, d, dish, tw = 0) {
    const N = 5, S = [[-1, -1], [-1, .3], [-.55, 1], [.55, 1], [1, .3], [1, -1]], pos = [], at = (i, k) => { const u = i / N, r = .04 + .226 * u, f = 1 + .55 * Math.pow(1 - u, 3) + .3 * Math.pow(u, 5), z = S[k][0] * w * .5 * f + off * (u - .2), x = .05 + dish * u * u + S[k][1] * d * .5; return [x, Math.sqrt(Math.max(1e-4, r * r - z * z)), z]; };
    for (let i = 0; i < N; i++) for (let k = 0; k < 5; k++) { const A = at(i, k), B = at(i, k + 1), C = at(i + 1, k + 1), D = at(i + 1, k); pos.push(...A, ...C, ...B, ...A, ...D, ...C); }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); if (tw) { g.translate(-.05, 0, 0); g.rotateY(tw); g.translate(.05, 0, 0); } g.rotateX(a); g.computeVertexNormals(); add(g, m);
  }
  /** The scan's tyres carry the names of who made the scan's example. Ours carry the game's. The picture is the tyre seen from the side, so the letters go round its middle. */
  function tyres(root) {
    root.traverse((o) => { const M = o.isMesh && o.material; if (!M || M.name !== 'Tireside' || M.userData.ours) return; M.userData.ours = true;
      for (const [t, bump] of [[M.map, 0], [M.normalMap, 1]]) { const im = t && t.image; if (!im || !im.width) continue; const n = Math.max(im.width, bump ? 0 : 1024), c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.drawImage(im, 0, 0, n, n); const p = g.getImageData(n >> 1, n >> 1, 1, 1).data; g.translate(n / 2, n / 2);
        g.strokeStyle = `rgb(${p[0]},${p[1]},${p[2]})`; g.lineWidth = n * (bump ? .054 : .1); for (const [a, w] of [[PI, .36], [0, .24]]) { g.beginPath(); g.arc(0, 0, n * (bump ? .461 : .45), a - w, a + w); g.stroke(); }
        if (!bump) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 900 ${n * .05 | 0}px Inter,system-ui,sans-serif`; for (const a0 of [-PI / 2, PI / 2]) [...'RIFT3'].forEach((ch, i) => { g.save(); g.rotate(a0 + (i - 2) * .095); g.fillStyle = ch === '3' ? '#c8281e' : '#c9cbce'; g.fillText(ch, 0, -n * .457); g.restore(); }); }
        t.image = c; t.needsUpdate = true; } });
  }
  /** What every rim has: a stepped lip, a barrel, a hub with five bolts and a cap. */
  function hub(add, rim) {
    add(new X.LatheGeometry([[.262, -.09], [.254, .02], [.262, .07], [.264, .1], [.274, .106], [.277, .124], [.286, .13], [.289, .122], [.289, .1]].reverse().map(([r, x]) => new X.Vector2(r, x)), 48).rotateZ(-PI / 2), rim);
    add(new X.CylinderGeometry(.058, .07, .04, 30).rotateZ(-PI / 2), rim).position.x = .062; add(new X.CylinderGeometry(.024, .027, .018, 24).rotateZ(-PI / 2), shared.well).position.x = .088; add(new X.TorusGeometry(.026, .0028, 6, 24).rotateY(PI / 2), shared.chrome).position.x = .094;
    for (let i = 0; i < 5; i++) { const b = i / 5 * 2 * PI + .3; add(new X.CylinderGeometry(.0065, .0075, .02, 6).rotateZ(-PI / 2), shared.chrome).position.set(.086, Math.cos(b) * .044, Math.sin(b) * .044); }
  }
  function wheelSet(kind, q) {
    mats(); if (q.lug) return lugSet(kind, q); const rim = std({ name: 'Rim1', color: q.rim != null ? q.rim : 0x101113, metalness: .75, roughness: .32 }); rim.userData = { mine: true };
    const cal = std({ name: 'Brake', color: q.cal, metalness: .3, roughness: .4 }); cal.userData = { mine: true };
    return ORIG.w.map((w0) => {
      const sx = Math.sign(w0.position.x), front = w0.position.z > 0, p = w0.clone(true); p.position.set(sx * (front ? q.xf : q.xr), q.R || WR, front ? q.wf : q.wr); p.rotation.set(0, 0, 0); p.userData = { w: 1 }; if (q.fat && !q.kit) p.scale.x = front ? 1.12 : 1.38;
      const own = q.kit && window.STANCE; if (own) { STANCE.use(std); const bad = []; p.traverse((o) => { if (o.isMesh && (o.userData.shoe || /^Tire/.test(o.material.name))) bad.push(o); }); for (const o of bad) o.parent.remove(o); }
      p.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; if (kind && /^Rim/.test(o.material.name)) o.visible = false; else if (o.material.name === 'Brake') o.material = cal; else if (/^Rim/.test(o.material.name)) { o.material = o.material.clone(); o.material.userData = { mine: true }; } });
      if (kind) {
        const h = new X.Group(); h.scale.set(sx * (q.kit ? (front ? 1.2 : 1.35) : 1), 1.13, 1.13); const add = (g, m) => { const o = new X.Mesh(g, m); o.castShadow = true; h.add(o); return o; };
        add(new X.CylinderGeometry(.262, .262, .17, 40, 1, true).rotateZ(PI / 2), shared.well).position.x = -.01; hub(add, rim);
        WHEELS[kind](add, rim); p.add(h);
      }
      if (own) STANCE.shoe(p, sx, front); if (kind || own) mergeParts(p);
      return p;
    });
  }

  // Block tyres on a steel wheel, for the tall cars: any number of axles, any size. The design inside follows the garage.
  WHEELS.bead = (add, m) => { for (let i = 0; i < 6; i++) { spoke(add, m, i / 6 * 2 * PI, 0, .085, .035, .02); } add(new X.TorusGeometry(.272, .022, 6, 24).rotateY(PI / 2), m).position.x = .12; for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; add(new X.CylinderGeometry(.011, .011, .02, 6).rotateZ(PI / 2), shared.alu).position.set(.142, Math.cos(a) * .272, Math.sin(a) * .272); } };
  // A pressed steel disc with ten round holes near its rim, for the Outrider.
  WHEELS.ten = (add, m) => { const sh = new X.Shape(); sh.absarc(0, 0, .262, 0, 2 * PI); for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * 2 * PI, h = new X.Path(); h.absarc(Math.cos(a) * .188, Math.sin(a) * .188, .036, 0, 2 * PI, true); sh.holes.push(h); } add(new X.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 1, curveSegments: 20 }).rotateY(PI / 2), m).position.x = .062; add(new X.CylinderGeometry(.095, .118, .05, 20).rotateZ(-PI / 2), m).position.x = .088; add(new X.TorusGeometry(.262, .020, 6, 28).rotateY(PI / 2), m).position.x = .112; for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; add(new X.CylinderGeometry(.011, .011, .022, 6).rotateZ(PI / 2), shared.alu).position.set(.118, Math.cos(a) * .078, Math.sin(a) * .078); } for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI; add(new X.CylinderGeometry(.008, .008, .016, 6).rotateZ(PI / 2), shared.alu).position.set(.130, Math.cos(a) * .262, Math.sin(a) * .262); } };
  function lugSet(kind, q) {
    const R = q.R, w = q.lug, h2 = w / 2, rr = R * .60, T = shared.tyre || (shared.tyre = std({ color: 0x050505, roughness: .95, side: X.DoubleSide })), rim = std({ name: 'Rim1', color: q.rim != null ? q.rim : 0x101113, metalness: .6, roughness: .5 }); rim.userData = { mine: true };
    const tyre = () => { // the carcass, then two rows of blocks that wrap over the shoulder
      const g = new X.LatheGeometry([[-h2 * .72, rr], [-h2 * .98, rr + (R - rr) * .35], [-h2, R * .86], [-h2 * .80, R * .955], [h2 * .80, R * .955], [h2, R * .86], [h2 * .98, rr + (R - rr) * .35], [h2 * .72, rr]].map((v) => new X.Vector2(v[1], v[0])), 28).rotateZ(PI / 2), o = [new X.Mesh(g, T)], n = q.axles ? 14 : 18;
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? .5 : 0)) / n * 2 * PI, b = new X.Mesh(new X.BoxGeometry(h2 * .86, R * .075, R * .19), T), c = new X.Mesh(new X.BoxGeometry(h2 * .2, R * .16, R * .15), T); b.position.set(s * h2 * .46, 0, 0).add(new V3(0, Math.cos(a) * R * .965, Math.sin(a) * R * .965)); b.rotation.set(a, s * .16, 0, 'XYZ'); c.position.set(s * h2 * .98, Math.cos(a) * R * .87, Math.sin(a) * R * .87); c.rotation.x = a; o.push(b, c); }
      return o;
    };
    const at = q.axles || [[q.wf, q.xf], [q.wr, q.xr]], out = [];
    for (const [z, x0] of at) for (const sx of [1, -1]) {
      const p = new X.Group(); p.position.set(sx * x0, R, z); p.userData = { w: 1, r: R }; for (const o of tyre()) p.add(o);
      const h = new X.Group(), k = rr / .285; h.scale.set(sx * h2 * .80 / .13, k, k); const add = (g, m) => { const o = new X.Mesh(g, m); h.add(o); return o; };
      add(new X.CylinderGeometry(.283, .283, .24, 28, 1, true).rotateZ(PI / 2), shared.well); add(new X.CylinderGeometry(.27, .27, .012, 28).rotateZ(PI / 2), shared.well).position.x = .0;
      add(new X.TorusGeometry(.274, .014, 6, 32).rotateY(PI / 2), rim).position.x = .115; add(new X.CylinderGeometry(.055, .075, .07, 12).rotateZ(-PI / 2), rim).position.x = .085; add(new X.CylinderGeometry(.03, .03, .06, 6).rotateZ(-PI / 2), shared.alu).position.x = .115;
      (WHEELS[kind] || WHEELS.bead)(add, rim); p.add(h); mergeParts(p); p.traverse((o) => { if (o.isMesh) o.castShadow = true; }); out.push(p);
    }
    return out;
  }

  function plateTex(big, small, dark) { const c = document.createElement('canvas'); c.width = 256; c.height = 112; const g = c.getContext('2d'); g.fillStyle = dark ? '#090a0b' : '#0c0d0e'; g.fillRect(0, 0, 256, 112); g.fillStyle = '#edeef0'; g.textAlign = 'center'; g.font = `900 ${big.length > 3 ? Math.min(64, 330 / big.length | 0) : 64}px Inter,system-ui,sans-serif`; g.fillText(big, 128, 66); g.font = '700 20px Inter,system-ui,sans-serif'; g.fillStyle = '#a2a3a5'; g.fillText(small.split('').join(' '), 128, 97); const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; t.anisotropy = 4; return t; }

  // Bakes every plain part under `root` into one mesh per material. Tangents and the second set of picture coordinates come along: without them the scanned tyres turn black.
  function mergeParts(root, skip = () => false) {
    root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), dead = [], v = new V3(), nm = new X.Matrix3();
    root.traverse((o) => { if (!o.isMesh || !o.visible || skip(o)) return; for (let p = o.parent; p && p !== root; p = p.parent) if (p.name === 'flex') return; const k = o.material.uuid + (o.userData.roof ? 'r' : ''); if (!by.has(k)) by.set(k, { mat: o.material, roof: !!o.userData.roof, sh: false, pos: [], nor: [], tan: o.material.vertexTangents ? [] : null, uv2: o.material.aoMap && o.geometry.attributes.uv2 ? [] : null, uv: ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap'].some((t) => o.material[t]) && o.geometry.attributes.uv ? [] : null, idx: [] }); const q = by.get(k), g = o.geometry, M = new X.Matrix4().multiplyMatrices(inv, o.matrixWorld), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, b = q.pos.length / 3, ua = u && (u.array || (u.data && u.data.array)), uk = u && u.normalized && ua ? 1 / ({ Uint16Array: 65535, Int16Array: 32767, Uint8Array: 255, Int8Array: 127 }[ua.constructor.name] || 1) : 1; nm.getNormalMatrix(M); q.sh = q.sh || o.castShadow;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); q.pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); q.nor.push(v.x, v.y, v.z); if (q.tan) { const t = g.attributes.tangent; if (t) { v.set(t.getX(i), t.getY(i), t.getZ(i)).transformDirection(M); q.tan.push(v.x, v.y, v.z, M.determinant() < 0 ? -t.getW(i) : t.getW(i)); } else q.tan.push(0, 0, 1, 1); } if (q.uv2) { const t = g.attributes.uv2; q.uv2.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); } if (q.uv) q.uv.push(u ? u.getX(i) * uk : 0, u ? u.getY(i) * uk : 0); }
      const flip = M.determinant() < 0, I = g.index, c = I ? I.count : p.count; for (let i = 0; i < c; i += 3) { const a = [0, 1, 2].map((k2) => b + (I ? I.getX(i + k2) : i + k2)); q.idx.push(a[0], a[flip ? 2 : 1], a[flip ? 1 : 2]); } dead.push(o); });
    dead.forEach((o) => o.parent.remove(o));
    for (const q of by.values()) { const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(q.pos, 3)); g.setAttribute('normal', new X.Float32BufferAttribute(q.nor, 3)); if (q.uv) g.setAttribute('uv', new X.Float32BufferAttribute(q.uv, 2)); if (q.uv2) g.setAttribute('uv2', new X.Float32BufferAttribute(q.uv2, 2)); if (q.tan) g.setAttribute('tangent', new X.Float32BufferAttribute(q.tan, 4)); g.setIndex(q.idx); const o = new X.Mesh(g, q.mat); o.castShadow = q.sh; o.userData.roof = q.roof; root.add(o); }
    for (const c of root.children.slice()) if (!c.isMesh && !c.name && !c.userData.keep) { let any = false; c.traverse((o) => { if (o.isMesh) any = true; }); if (!any) root.remove(c); }
    return root;
  }
  // Aero that the garage can swap, in a group named 'aero'. `top(x, z)` is the car's surface seen from above.
  function addAero(root, top, q) {
    mats(); const C = shared.carbon, add = (g, m, x = 0, y = 0, z = 0, p = root) => { const o = new X.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }, box = (w, h, d) => new X.BoxGeometry(w, h, d);
    const aero = new X.Group(); aero.name = 'aero'; root.add(aero);
    const wing = (o) => {
      const gr = new X.Group(), sh = new X.Shape(), wz = q.zR + .1; [[.2, 0], [.02, .022], [-.17, .006], [-.19, .035], [0, .062], [.2, .04]].forEach(([u, y], i) => i ? sh.lineTo(u, y) : sh.moveTo(u, y)); const g = new X.ExtrudeGeometry(sh, { depth: o.span, bevelEnabled: false }); g.translate(0, 0, -o.span / 2); g.rotateY(PI / 2); add(g.rotateX(.0), C, 0, o.y, wz, gr);
      for (const s of [-1, 1]) { add(box(.014, .15, .4), C, s * o.span / 2, o.y + .01, wz, gr); const f = top(s * .42, q.zR + .34), a = new V3(s * .42, f.y - .04, f.z), b = new V3(s * .42, o.y + (o.swan ? .09 : .0), wz + (o.swan ? .12 : .06)), pts = o.swan ? [a, new V3(s * .42, o.y - .1, f.z + .06), new V3(s * .42, o.y + .1, wz + .24), new V3(s * .42, o.y + .05, wz + .06)] : [a, b]; const c = new X.CatmullRomCurve3(pts); add(new X.TubeGeometry(c, 20, .02, 8).scale(1, 1, 1), C, 0, 0, 0, gr); }
      return gr;
    };
    const duck = (h) => { const gr = new X.Group(), pos = [], idx = [], n = 24; for (let i = 0; i <= n; i++) { const x = -.84 + 1.68 * i / n, a = top(x, q.zR + .24), b = top(x, q.zR + .06), k = 1 - Math.pow(Math.abs(x) / .84, 6); pos.push(a.x, a.y + .003, a.z, x, b.y + h * k + .004, q.zR - .05 + Math.abs(x) * .1, b.x, b.y - .03, b.z); if (i < n) for (const q0 of [0, 1]) { const u = i * 3 + q0; idx.push(u, u + 1, u + 3, u + 1, u + 4, u + 3); } } const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const o = add(g, C.clone(), 0, 0, 0, gr); o.material.side = X.DoubleSide; return gr; };
    const AERO = { stock: () => q.wing ? wing(q.wing) : q.duck ? duck(q.duck) : q.id === 'b8z' ? duck(.03) : null, none: () => null, duck: () => duck(.1), wing: () => wing({ y: 1.2 + (q.aeroY || 0), span: 1.8 }), swan: () => wing({ y: 1.34 + (q.aeroY || 0), span: 1.96, swan: true }) };
    root.userData.aero = (k) => { while (aero.children.length) { const c = aero.children[0]; aero.remove(c); c.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); } const o = (AERO[k] || AERO.stock)(); if (o) aero.add(mergeParts(o)); }; root.userData.aero('stock');
  }
  const aeroOf = (root) => root.children.find((c) => c.name === 'aero');
  const geoCache = {};
  // First hit on a geometry for rays along an axis, as Raycaster finds it. Triangles are sorted into a grid
  // for each axis, so a ray tests a handful of them instead of the whole body.
  function axisRays(geo) {
    const P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count, C = 48, grids = [], ry = new X.Ray(), hit = new V3(), a = new V3(), b = new V3(), c = new V3();
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], get = [(i) => P.getX(i), (i) => P.getY(i), (i) => P.getZ(i)], at = (k) => I ? I.getX(k) : k;
    for (let i = 0; i < P.count; i++) for (let k = 0; k < 3; k++) { const v = get[k](i); if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
    const cell = (k, v) => Math.floor((v - lo[k]) / ((hi[k] - lo[k]) || 1) * C), clip = (v) => Math.max(0, Math.min(C - 1, v));
    const grid = (ax) => grids[ax] || (grids[ax] = (() => {
      const u = ax ? 0 : 1, w = ax === 2 ? 1 : 2, g = Array.from({ length: C * C }, () => []), e = 1e-6;
      for (let t = 0; t < n; t += 3) {
        const i = at(t), j = at(t + 1), k = at(t + 2), U = [get[u](i), get[u](j), get[u](k)], W = [get[w](i), get[w](j), get[w](k)];
        const u0 = clip(cell(u, Math.min(...U) - e)), u1 = clip(cell(u, Math.max(...U) + e)), w0 = clip(cell(w, Math.min(...W) - e)), w1 = clip(cell(w, Math.max(...W) + e));
        for (let y = w0; y <= w1; y++) for (let x = u0; x <= u1; x++) g[y * C + x].push(t);
      }
      return { u, w, g };
    })());
    return (o, d) => {
      const { u, w, g } = grid(d.x ? 0 : d.y ? 1 : 2), O = [o.x, o.y, o.z]; if (O[u] < lo[u] || O[u] > hi[u] || O[w] < lo[w] || O[w] > hi[w]) return null;
      ry.set(o, d); let best = Infinity, out = null;
      for (const t of g[clip(cell(w, O[w])) * C + clip(cell(u, O[u]))]) {
        a.fromBufferAttribute(P, at(t)); b.fromBufferAttribute(P, at(t + 1)); c.fromBufferAttribute(P, at(t + 2));
        if (ry.intersectTriangle(a, b, c, false, hit)) { const q = o.distanceTo(hit); if (q < best) { best = q; out = hit.clone(); } }
      }
      return out && { point: out, distance: best };
    };
  }
  // A lifted car is drawn low, like the others, and raised at the end: `low` is what its parts are laid on.
  const raised = (q, body, cab) => q.lift ? { low: body, body: body.clone().translate(0, q.lift, 0), cab: cab.translate(0, q.lift, 0) } : { body, cab };
  const OWN = {}; // cars with a builder of their own (warcars.js)
  // What is under a car: a floor pan with frame rails and cross members, sump, gearbox, propshaft and axle, arms to the wheels, the
  // exhaust with its silencers, a tank and lines. All of it lies in the opening the body's floor has, so nothing hangs lower than before.
  function chassis(add, box, q, u) {
    const M = shared.under || (shared.under = std({ color: 0x1f2124, roughness: .84, metalness: .35 })), A = shared.alu, B = shared.matte, E = shared.exh || (shared.exh = std({ color: 0x6b645b, roughness: .5, metalness: .8 })), y = u.y, L = u.a - u.b, m = (u.a + u.b) / 2, put = (g, k, x, h, z) => { const o = add(g, k, x, y + h, z); o.castShadow = false; return o; };
    const rod = (a, b, r, k, n = 8) => { const p = new V3(a[0], y + a[1], a[2]), t = new V3(b[0], y + b[1], b[2]), d = t.clone().sub(p), l = d.length(), o = add(new X.CylinderGeometry(r, r, l, n), k, (p.x + t.x) / 2, (p.y + t.y) / 2, (p.z + t.z) / 2); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.multiplyScalar(1 / l)); o.castShadow = false; return o; };
    put(box(1.4, .012, L + .02), B, 0, .15, m); for (const s of [-1, 1]) { put(box(.012, .16, L + .02), M, s * .696, .075, m); put(box(1.4, .16, .012), B, 0, .075, s > 0 ? u.a : u.b); put(box(.075, .07, L), M, s * .6, .07, m); for (let k = 0; k < 7; k++) put(new X.CylinderGeometry(.014, .014, .012, 6), A, s * .6, .03, u.b + .25 + k * (L - .5) / 6); }
    for (let k = 0; k < 9; k++) put(box(1.12, .018, .03), M, 0, .135, u.b + .3 + k * (L - .6) / 8); for (const w of [q.wf, q.wr]) for (const e of [-.27, .2]) if (w + e < u.a - .04 && w + e > u.b + .04) put(box(1.36, .055, .08), M, 0, .06, w + e);
    put(box(.44, .1, .46), A, 0, .075, .98); for (let k = 0; k < 6; k++) put(box(.4, .016, .014), A, 0, .02, .82 + k * .064); put(new X.CylinderGeometry(.018, .018, .014, 6), E, .12, .018, .8); put(new X.CylinderGeometry(.1, .15, .62, 10).rotateX(PI / 2), A, 0, .1, .44); put(box(.5, .02, .09), M, 0, .03, .2); rod([0, .09, .14], [0, .09, q.wr + .1], .034, E, 10); for (const z of [.1, -.55]) put(new X.CylinderGeometry(.052, .052, .05, 10).rotateX(PI / 2), M, 0, .09, z);
    put(new X.SphereGeometry(.13, 12, 8).scale(1, .72, 1.1), A, 0, .1, q.wr); for (let k = -1; k < 2; k++) put(box(.16, .012, .012), A, 0, .008, q.wr + k * .04);
    for (const s of [-1, 1]) { rod([s * .1, .1, q.wr], [s * .69, .1, q.wr], .026, E); for (const w of [q.wf, q.wr]) for (const e of [-.2, .16]) if (w + e < u.a - .03 && w + e > u.b + .03) rod([s * .2, .05, w + e], [s * .69, .055, w], .02, A, 6); rod([s * .24, .06, q.wf - .1], [s * .69, .07, q.wf - .12], .013, E, 6);
      rod([s * .23, .07, .92], [s * .29, .065, .5], .034, E, 10); rod([s * .29, .065, .5], [s * .29, .065, -.62], .034, E, 10); put(new X.CylinderGeometry(.1, .1, .52, 14).scale(1.35, 1, .62).rotateX(PI / 2), E, s * .33, .075, -.9); for (const z of [-.74, -1.06]) put(box(.3, .012, .03), M, s * .33, .012, z); rod([s * .33, .08, -1.14], [s * .42, .09, u.b + .02], .032, E, 10); put(box(.13, .008, .5), A, s * .29, .125, .1); }
    put(box(.2, .075, .78), B, -.47, .07, -.12); put(box(.2, .012, .03), A, -.47, .028, .1); put(box(.2, .012, .03), A, -.47, .028, -.34); put(box(.18, .06, .5), M, .47, .08, 0); for (const x of [.515, .54]) rod([x, .1, .7], [x, .1, -.7], .007, A, 5);
  }
  function build(id) {
    if (OWN[id]) return OWN[id](id);
    const q = Object.assign({ id, xf: .85, xr: .875 }, SPEC[id]), lift = q.lift || 0, HY = (q.R || WR) + .01 - lift; mats();
    const U = { cp: { value: 0 }, liv: { value: 0 }, livC: { value: new X.Color(0x0b0b0d) }, tint: { value: 1 }, ...skinU() };
    const G = geoCache[id] || (geoCache[id] = raised(q, bodyGeo(q), cabGeo(q))), root = new X.Group(), C = shared.carbon;
    const zn = zones(q), pod = PODS[q.lamps] && (G.pod || (G.pod = podOf(q, PODS[q.lamps], G.ray || (G.ray = axisRays(G.low || G.body)))));
    if (!q.war) { const y = curve1(q.yb)(0); zn.und = { y, a: 1.6, b: q.yb[2][0] + .03 }; }
    if (pod) zn.polys.push({ v: 'lamp', to: 'eye', if: 'vP.y>.3&&vP.z>1.05', p: pod.edge }); // a real opening in the body
    const paint = zoneMat(q, zn, U), body = new X.Mesh(G.body, paint); body.castShadow = body.receiveShadow = true; root.add(body);
    const cabM = zoneMat(q.roof === 'black' ? Object.assign({}, q, { name: 'Roof', c: 0x08090b, met: .2, rou: .16, cc: 1 }) : q, cabZones(q), U), cab = new X.Mesh(G.cab, cabM); cab.castShadow = true; root.add(cab);
    const add = (g, m, x = 0, y = 0, z = 0, p = root) => { const o = new X.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }, box = (w, h, d) => new X.BoxGeometry(w, h, d);
    // Rays against the plain body, for placing parts on it.
    const ray = G.ray || (G.ray = axisRays(G.low || G.body));
    const top = (x, z) => { const h = ray(new V3(x, 3, z), new V3(0, -1, 0)); return h ? h.point : new V3(x, .7, z); };
    const side = (s, z, y) => { const h = ray(new V3(3 * s, y, z), new V3(-s, 0, 0)); return h ? h.point : new V3(s * .95, y, z); };
    const face = (s, x, y) => { const h = ray(new V3(x, y, 4 * s), new V3(0, 0, -s)); return h ? h.point : new V3(x, y, s * 2); };
    // A ribbon that follows the surface through points of a view.
    const strip = (pts, w, mat, proj, lift = 0, n = 16) => {
      const cv = new X.CatmullRomCurve3(pts.map((p) => new V3(p[0], p[1], 0)), false, 'catmullrom', .1), pos = [], idx = [], A = w > .05 ? 7 : 2;
      for (let i = 0; i <= n; i++) { const t = i / n, p = cv.getPoint(t), d = cv.getTangent(t), k = w > .05 ? w * (1 - .75 * t * t) : w; for (let j = 0; j < A; j++) { const u = j / (A - 1) - .5, v = proj(p.x - d.y * k * u, p.y + d.x * k * u); pos.push(v.x, v.y, v.z); if (i < n && j < A - 1) { const o = i * A + j; idx.push(o, o + 1, o + A, o + 1, o + A + 1, o + A); } } }
      const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); mat.side = X.DoubleSide; const o = add(g, mat); o.castShadow = false; return o;
    };
    const onF = (l = .008) => (x, y) => { const p = face(1, x, y); p.z += l; return p; }, onR = (l = .008) => (x, y) => { const p = face(-1, x, y); p.z -= l; return p; }, onT = (l = .006) => (x, z) => { const p = top(x, z); p.y += l; p.z += l; return p; };

    // Wheel wells and arch lips.
    for (const [wz, R, hx] of (q.war ? [] : [[q.wf, q.archR || .428, q.xf], [q.wr, q.archR || .432, q.xr]])) for (const s of [-1, 1]) {
      const trim = (g) => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, clamp(a.getY(i), -.24, q.lift ? .495 : .45)); return g; }; const sh = add(trim(new X.CylinderGeometry(R + .008, R + .008, .30, 40, 1, true).rotateZ(PI / 2)), shared.well, s * (hx + .0), HY, wz); sh.castShadow = false; add(trim(new X.CircleGeometry(R + .012, 36).rotateY(PI / 2)), shared.well, s * (hx - .12), HY, wz).castShadow = false;
      const pts = []; for (let k = 0; k <= 30; k++) { const a = -.28 + (PI + .56) * k / 30, zz = wz + Math.cos(a) * (R + .004), yy = HY + Math.sin(a) * (R + .004); if (yy < .15) continue; const p = side(s, zz, yy); p.x += s * .001; pts.push(p); }
      add(new X.TubeGeometry(new X.CatmullRomCurve3(pts), 60, .011, 6), id === 'auron' || id === 'b8v' || q.flare ? C : paint);
      if (q.flare) { // a bolted-on flare: a lip that stands off the body, tapering back into it
        const lid = curve1(q.yS), pos = [], idx = [], n = 44, Rw = q.kit ? [0, .022, .060, .088] : [0, .045, .10, .145], out = q.kit ? [.050, .062, .040, -.006] : [.052, .060, .030, -.004], rb = q.kit ? .052 : .085; for (let k = 0; k <= n; k++) { const a = -.16 + (PI + .32) * k / n, fade = Math.min(1, Math.sin(clamp((k / n) * PI, 0, PI)) * 3.2); Rw.forEach((r1, j) => { const zz = wz + Math.cos(a) * (R + r1), yy = Math.min(lid(zz) - .035, Math.max(.16, HY + Math.sin(a) * (R + r1))), p = side(s, zz, yy); pos.push(p.x + s * out[j] * (.55 + .45 * fade), yy, zz); if (k < n && j < 3) { const o = k * 4 + j; idx.push(o, o + 1, o + 4, o + 1, o + 5, o + 4); } }); if (k % 5 === 2) { const zz = wz + Math.cos(a) * (R + rb), yy = HY + Math.sin(a) * (R + rb); if (yy > .25 && yy < lid(zz) - .03) { const p = side(s, zz, yy); add(new X.CylinderGeometry(.009, .009, .008, 10).rotateZ(PI / 2), shared.chrome, p.x + s * (q.kit ? .050 : .040), yy, zz); } } }
        const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = shared.flare || (shared.flare = std({ color: 0x0b0c0e, roughness: .55, metalness: .2, side: X.DoubleSide })); if (q.kit && q.kit.body) for (let i = 0; i < idx.length; i += 3) if (s < 0) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } if (q.kit && q.kit.body) { g.setIndex(idx); g.computeVertexNormals(); } add(g, q.kit && q.kit.body ? paint : m); }
    }
    // Splitter, sills and diffuser.
    if (!q.war && !q.kit) { const sh = new X.Shape(), pl = []; for (let k = 0; k <= 16; k++) { const x = .95 * k / 16, p = face(1, Math.min(x, .84), .2); pl.push([x, p.z + q.splitter * .62 - .02 - (x > .84 ? (x - .84) * 1.6 : 0)]); } const all = pl.concat([[.95, 1.72], [-.95, 1.72]], pl.slice(1).reverse().map(([a, b]) => [-a, b])); all.forEach(([a, b], i) => i ? sh.lineTo(a, -b) : sh.moveTo(a, -b)); add(new X.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: false }).rotateX(-PI / 2), shared.lip || (shared.lip = std({ color: 0x030304, roughness: 1, envMapIntensity: .25 })), 0, .104, 0); }
    if (q.splitter > .09 && !q.kit) for (const s of [-1, 1]) add(box(.012, .09, .22), C, s * .945, .15, 1.84);
    if (!q.war && !q.kit) for (const s of [-1, 1]) { const g = box(.07, .035, (q.wf - q.wr) - .92); add(g, C, s * .945, .12, (q.wf + q.wr) / 2); if (q.wing) { const f = add(box(.012, .1, .3), C, s * .985, .16, q.wr + .62); f.rotation.x = .2; } }
    const rz = q.zR; const dy = q.yb[q.yb.length - 1][1]; if (!q.war && !q.kit) add(box(1.5, .025, .5), C, 0, dy - .05, rz + .3).rotation.x = .24; if (!q.kit) for (let i = -3; i <= 3; i++) add(box(.012, .1, .36), C, i * .2, dy - .04, rz + .24);
    if (zn.und) chassis(add, box, q, zn.und);
    // Lamps.
    const W = led(0xeaf3ff, 2.6), A2 = led(0xeaf3ff, 1.2), tail = std({ name: 'Brakelight', color: 0x300000, emissive: 0xff1005, emissiveIntensity: 1, roughness: .3 }); tail.userData = { mine: true };
    const both = (f) => { for (const s of [-1, 1]) f((a) => a.map(([x, y]) => [x * s, y]), s); };
    if (pod) for (const s of [-1, 1]) lampUnit(add, root, pod, s, W, A2);
    if (q.lamps === 'fork') both((m) => strip(m([[.40, .335], [.56, .40], [.88, .50]]), .016, W, onF(.012), 0, 14));
    if (q.lamps === 'visor') both((m) => { strip(m([[.50, .655], [.68, .665], [.87, .675]]), .105, bedM(), onF(.006)); strip(m([[.50, .615], [.70, .612], [.87, .628]]), .013, W, onF(.013)); strip(m([[.875, .628], [.880, .715]]), .013, W, onF(.013), 0, 4); strip(m([[.56, .705], [.72, .712], [.87, .717]]), .010, W, onF(.013)); for (const x of [.590, .690, .790]) { const f = m([[x, .662]])[0], p = face(1, f[0], f[1]), e = new X.Group(); e.position.set(p.x, p.y, p.z - .002); e.position.z += .012; e.rotation.y = f[0] > 0 ? .1 : -.1; root.add(e); lens(add, e, .040, 1); } });
    if (q.lamps === 'quad') for (const s of [-1, 1]) for (const [lx, r] of [[.775, .068], [.600, .058]]) { // hexagon halos sunk in the grille band
      const p = face(1, s * lx, .637), a = new X.Group(); a.position.set(s * lx, .637, p.z - .004); a.rotation.y = s * .10; root.add(a); add(new X.CylinderGeometry(r * 1.13, r * 1.2, .05, 6).rotateX(PI / 2).rotateZ(PI / 6), shared.matte, 0, 0, -.015, a); add(new X.TorusGeometry(r * 1.1, r * .045, 4, 6), shared.alu, 0, 0, .010, a).castShadow = false; add(new X.TorusGeometry(r * .98, .0036, 6, 6), W, 0, 0, .012, a).castShadow = false; glow(add, a, circle(r * .98, 6, .012), .016, new V3(0, 0, 1), true); const e = new X.Group(); e.position.z = .014; a.add(e); lens(add, e, r * .80, 0); }
    // Tail lamps.
    if (id === 'b8k') for (const s of [-1, 1]) for (const k of [0, 1]) { const p = face(-1, s * (.46 + k * .22), .64), a = new X.Group(); a.position.copy(p); a.rotation.y = s * k * -.25; root.add(a); add(new X.TorusGeometry(.066, .014, 8, 30), tail, 0, 0, -.012, a); add(new X.CircleGeometry(.055, 24).rotateY(PI), shared.lens, 0, 0, -.01, a); add(new X.CircleGeometry(.024, 16).rotateY(PI), tail, 0, 0, -.014, a); }
    else if (id === 'auron') for (const s of [-1, 1]) { strip([[s * .5, .70], [s * .78, .72], [s * .86, .56]], .03, tail, onR()); strip([[s * .56, .64], [s * .74, .655], [s * .79, .55]], .016, tail, onR()); }
    else if (id === 'razor') for (const s of [-1, 1]) { strip([[s * .40, .72], [s * .62, .68]], .026, tail, onR()); strip([[s * .62, .68], [s * .86, .75]], .026, tail, onR()); strip([[s * .62, .68], [s * .82, .58]], .026, tail, onR()); }
    else if (id === 'vanta') for (const s of [-1, 1]) { strip([[s * .30, .66], [s * .62, .68], [s * .86, .72]], .014, tail, onR()); strip([[s * .86, .72], [s * .88, .60], [s * .80, .50]], .014, tail, onR()); }
    else if (id === 'mantis') for (const s of [-1, 1]) strip([[s * .34, .70], [s * .62, .72], [s * .82, .66], [s * .85, .52]], .012, tail, onR(), 0, 24);
    else if (id === 'brute') { strip([[-.86, .80], [0, .82], [.86, .80]], .018, tail, onR(), 0, 40); strip([[-.86, .70], [0, .72], [.86, .70]], .018, tail, onR(), 0, 40); for (const s of [-1, 1]) strip([[s * .865, .80], [s * .865, .70]], .018, tail, onR(), 0, 4); }
    else if (id === 'fiend') { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x0 = s * (.30 + i * .145), p = face(-1, x0, .76), a = add(box(.118, .092, .02), shared.lens, x0, .76, p.z + .001); a.rotation.y = s * -.02; for (const [w, h, x, y] of [[.112, .008, 0, .038], [.112, .008, 0, -.038], [.008, .084, .052, 0], [.008, .084, -.052, 0], [.06, .022, 0, 0]]) add(box(w, h, .008), tail, x0 + x, .76 + y, p.z - .012).castShadow = false; } strip([[-.22, .76], [0, .762], [.22, .76]], .085, shared.matte, onR(.006), 0, 10); }
    else { strip([[-.80, .66], [-.45, .69], [0, .695], [.45, .69], [.80, .66]], id === 'b8z' ? .02 : .032, tail, onR(), 0, 40); if (id === 'b8v') for (const s of [-1, 1]) strip([[s * .80, .655], [s * .86, .55], [s * .76, .48]], .026, tail, onR()); if (id === 'veyronis') for (const s of [-1, 1]) strip([[s * .42, .62], [s * .66, .60]], .014, tail, onR()); }
    // Grille work and badges.
    if (q.grille === 'oval') {
      for (let i = -12; i <= 12; i++) { const x = i * .040, end = (g) => { let y = 1; for (let k = 0; k < 4; k++) { const c = Math.min(1, Math.pow(Math.abs(x) / (.50 + g * .055 * y), 2)); y = Math.pow(Math.sqrt(1 - c * c), .55); } return .345 + g * y * .116; }, a = end(-1), b = end(1); if (b - a > .05) strip([[x, a], [x, (a + b) / 2], [x, b]], .009, shared.alu, onF(.004), 0, 8); }
      const rg = []; for (let k = 0; k < 64; k++) { const [x, y] = MOUTH(k / 64 * 2 * PI, 1.0), p = face(1, x, y); p.z += .003; rg.push(p); } add(new X.TubeGeometry(new X.CatmullRomCurve3(rg, true), 120, .0065, 6, true), shared.alu);
      for (const s of [-1, 1]) { strip([[s * .855, .385], [s * .872, .30], [s * .868, .225]], .012, W, onF(.012), 0, 10); for (let i = 0; i < 3; i++) strip([[s * .66, .225 + i * .05], [s * .83, .235 + i * .053]], .006, C, onF(.006)); }
    }
    if (q.grille === 'band') { for (let i = 0; i < 5; i++) strip([[-.50, .565 + i * .036], [0, .567 + i * .036], [.50, .565 + i * .036]], .006, shared.alu, onF(.004), 0, 20); for (let i = 0; i < 5; i++) strip([[-.50, .235 + i * .042], [0, .235 + i * .042], [.50, .235 + i * .042]], .008, shared.alu, onF(.004), 0, 20); strip([[-.90, .742], [-.45, .752], [0, .754], [.45, .752], [.90, .742]], .010, shared.chrome, onF(.006), 0, 40); }
    if (q.grille === 'x') for (const s of [-1, 1]) { strip([[s * .885, .42], [s * .875, .30], [s * .83, .19]], .020, C, onF(.018), 0, 10); strip([[s * .66, .30], [s * .87, .335]], .012, C, onF(.012)); strip([[s * .61, .215], [s * .84, .235]], .012, C, onF(.012)); for (let i = 0; i < 4; i++) strip([[s * .0, .205 + i * .05], [s * (.38 + (i < 3 ? i * .02 : -.0)), .205 + i * .05]], .006, C, onF(.006)); }
    if (/^(fang|smile|trio)$/.test(q.grille) || q.grille === 'jaw' || q.grille === 'slot' || q.grille === 'none') for (let i = 0; i < 4; i++) { const w = q.grille === 'none' ? .50 : q.grille === 'trio' ? .37 : .7; strip([[-w, .15 + i * .035], [0, .15 + i * .035], [w, .15 + i * .035]], .007, shared.alu, onF(.006), 0, 24); }
    { const y = q.plateY ? q.plateY : id === 'b8k' ? .345 : id === 'b8v' ? .335 : id === 'b8z' ? .27 : q.kit && q.kit.nose === 'plate' ? .335 : .245, p = face(1, 0, y); const pm = std({ map: plateTex(q.badge, q.plate), roughness: .4, side: X.DoubleSide }); root.userData.plate = (t) => { pm.map = t ? plateTex(t, q.plate) : plateTex(q.badge, q.plate); pm.needsUpdate = true; }; add(new X.PlaneGeometry(.27, .118), pm, 0, y, p.z + .026); const y2 = id === 'b8k' ? .5 : .55, b = face(-1, 0, y2); add(new X.PlaneGeometry(.27, .118).rotateY(PI), pm, 0, y2, b.z - .02); }
    // Mirrors.
    for (const s of [-1, 1]) { const z = q.cab.yr[0][0] - .52, p = side(s, z, .72), m = new X.Group(); m.position.set(s * (Math.abs(p.x) + .02), .915, z); m.rotation.y = s * -.12; root.add(m); add(new X.SphereGeometry(.1, 20, 12).scale(1.0, .5, .62), q.roof === 'black' ? C : paint, 0, 0, 0, m); add(box(.13, .055, .004), shared.lens, 0, 0, -.058, m); const st = add(box(.17, .014, .05), C, -s * .1, -.05, .01, m); st.rotation.z = s * .35; }
    // Pipes.
    const pipe = (x, y, r, mat) => { const p = face(-1, x, y); add(new X.CylinderGeometry(r, r, .16, 24, 1, true).rotateX(PI / 2), Object.assign(mat, { side: X.DoubleSide }), x, y, p.z - .03); add(new X.CircleGeometry(r * .92, 20).rotateY(PI), shared.hot, x, y, p.z - .02); };
    if (q.pipes === 'quad') for (const x of [-.62, -.48, .48, .62]) pipe(x, .36, .055, shared.alu);
    if (q.pipes === 'chrome') for (const x of [-.58, -.44, .44, .58]) pipe(x, .3, .058, shared.chrome);
    if (q.pipes === 'center') for (const x of [-.09, .09]) pipe(x, id === 'veyronis' ? .43 : .44, .075, shared.alu);
    addAero(root, top, q);
    // Signature parts.
    if (q.fin) { const sh = new X.Shape(), z0 = -.55, yr = curve1(q.cab.yr); sh.moveTo(-z0, yr(z0) - .02); sh.lineTo(1.5, yr(-1.5) + .09); sh.lineTo(-q.zR - .12, .95); sh.lineTo(-q.zR + .0, .92); sh.lineTo(-q.zR - .06, .72); sh.lineTo(1.4, .74); add(new X.ExtrudeGeometry(sh, { depth: .016, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 1 }).rotateY(PI / 2).translate(-.008, 0, 0), C); }
    if (q.scoop) { const yr = curve1(q.cab.yr), g = new X.CylinderGeometry(.11, .04, .7, 20, 1, true).scale(1, 1, .5).rotateX(PI / 2 - .16); const o = add(g, C, 0, yr(-.15) - .035, -.2); o.userData.roof = true; o.material = C.clone(); o.material.side = X.DoubleSide; add(new X.CircleGeometry(.105, 20).scale(1, .5, 1), shared.matte, 0, yr(-.15) + .018, .11); }
    if (q.dive) for (const s of [-1, 1]) for (const k of [0, 1]) { const p = side(s, 1.88 - k * .02, .32 + k * .13), o = add(box(.15, .008, .26), C, p.x + s * .03, p.y, p.z); o.rotation.set(-.3, s * .3, s * -.12); }
    if (q.hood) { // the scoop: a wide box moulded into the bonnet, open at the front, with a mesh throat
      const w = .30, zf = 1.86, zb = .99, n = 26, m = 22, pos = [], idx = [], H = (t) => .105 * (1 - Math.pow(t, 2.1)) + .002; for (let j = 0; j <= m; j++) { const t = j / m, zz = zf + (zb - zf) * t; for (let i = 0; i <= n; i++) { const k = (i / n - .5) * 2, x0 = k * (w + .05 * (1 - t * .3)), y0 = top(x0, zz).y, e = 1 - Math.pow(Math.abs(k), 7); pos.push(x0, y0 + H(t) * e + .001, zz + .03 * k * k * (j ? 0 : -1)); if (i < n && j < m) { const o = j * (n + 1) + i; idx.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1); } } }
      const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, shared.scoop || (shared.scoop = std({ color: 0x0a0b0d, roughness: .42, metalness: .25, side: X.DoubleSide })));
      const y0 = top(0, zf).y; add(box(w * 1.86, .088, .012), shared.matte, 0, y0 + .046, zf - .035); add(box(w * 1.96, .012, .05), shared.scoop, 0, y0 + .100, zf - .006); for (const s of [-1, 0, 1]) add(box(.010, .09, .06), shared.scoop, s * w * .62, y0 + .048, zf - .012); for (let i = 0; i < 4; i++) add(box(w * 1.84, .003, .004), shared.alu, 0, y0 + .018 + i * .021, zf - .026);
      for (const s of [-1, 1]) { const p = top(s * .56, 2.06); add(new X.CylinderGeometry(.026, .026, .008, 20), shared.chrome, p.x, p.y + .004, p.z); add(new X.CylinderGeometry(.007, .007, .03, 10), shared.chrome, p.x, p.y + .014, p.z); } }

    { const c = { q, id, root, add, box, top, side, face, strip, onF, onR, onT, paint, W, A2, tail, HY, lift }; if (q.dress) q.dress(c); if (q.kit) { STANCE.use(std); STANCE.dress(c); } }
    q.rim = q.rim || 0x0d0e10; const w = wheelSet(q.wheel, q), st = ORIG.s.clone(true); st.position.set(.3, .66, .3); st.userData = {};
    root.userData.lamps = lampsAt(root, W, A2); if (lift) root.userData.lamps[1] += lift;
    for (const o of root.children.slice()) if (o.name === "flex") mergeParts(o);      // arms and springs that move with their wheel stay apart (stance.js)
    mergeParts(root, (o) => o === body || o === cab || o.parent === aeroOf(root) || (o.parent && o.parent.parent === aeroOf(root)));
    if (lift) for (const o of root.children) { if (o === body || o === cab) continue; if (o.isMesh) o.geometry.translate(0, lift, 0); else o.position.y += lift; }
    root.userData.U = U; root.userData.spec = q;
    if (q.up) st.position.y += q.up; return { m: root, w, g: [cab], b: [tail], s: st, e: new V3(.3, .96 + (q.up || 0), -.02) };
  }

  const ids = Object.keys(SPEC); window.CARLAB = { OWN, lens, glow, slitLamps,  zoneMat, skin, mats, led, std, axisRays, curve1, SKINHEAD, SKINFX, SKT, MYT, DIRT, skinU, bindSkin, build, SPEC, WHEELS, wheelSet, tyres, plateTex, mergeParts, addAero, LIVERY, geoCache, bodyGeo: (id) => geoCache[id] || (build(id), geoCache[id]) };
  for (const id of ids) B8[id] = () => build(id);
  // Rivals: MERCER, BRANDT, COLE, HARLOW, ROURKE drive the car whose skill they use in the arena.
  const RIVALS = ['b8k', 'auron', 'b8v', 'veyronis', 'b8z'];
  function skinBot(b, id) {
    if (b.skin === id || !ORIG) return; b.skin = id; let P;
    if (id === 'concept' || !SPEC[id]) { P = { m: ORIG.m.clone(true), w: ORIG.w.map((w) => { const c = w.clone(true); c.rotation.set(0, 0, 0); return c; }) }; P.m.rotation.set(0, 0, 0); if (window.CONCEPT) CONCEPT.rival(P.m); if (window.LOOKS) LOOKS.ownPaint(P); } else { const S = window.STANCE || {}; S.far = true; try { P = build(id); } finally { S.far = false; } }
    b.P = P;
    for (const o of b.g.children.slice()) if (!o.userData.keep) b.g.remove(o);
    b.g.add(P.m); b.ws = []; for (const w of P.w) { b.g.add(w); b.ws.push(w); } b.g.traverse((o) => { if (o.isMesh) o.castShadow = false; }); slim(b.g);
  }
  CARLAB.skinBot = skinBot; CARLAB.RIVALS = RIVALS;
  window.reskinBots = () => { (ALL && ALL.length ? ALL : bots).forEach((b, n) => { b.skin = null; skinBot(b, RIVALS[n % 5]); const nm = (names[n] || '').slice(0, 8); if (nm && b.P.m.userData.plate) b.P.m.userData.plate(nm); }); };
})();
