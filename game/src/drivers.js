// Drivers and helmets: real human bodies (MakeHuman's CC0 mesh, see tools/drivers), skin, hair and race suits
// drawn in shaders, helmets in four levels, and the DRIVERS screen where coins buy them.
// Exposes window.DRIVERS (see the end of the file).
(() => {
  const X = THREE, V3 = X.Vector3, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const g = (n, d) => { try { const v = (0, eval)(n); return v === undefined ? d : v; } catch (e) { return d; } };
  const col = (c) => new X.Color(c);

  // ------------------------------------------------------------------ the cast
  const CAST = [
    { id: 'ace', name: 'Ace', full: 'Ace Carter', tag: 'The Rookie', price: 0, perk: 'Crowd favourite', does: '10% more coins from every race and battle.', line: 'First season. Last place is not in the plan.',
      skin: 0x9a6243, lip: 0x8a4a40, hair: { kind: 'curl', c: 0x14100d, top: .017, side: .0035 }, stub: .35, brow: 1.7, iris: 0x3a2314, suit: { a: 0xe9ebee, b: 0x15171b, c: 0x18b8f0, d: 0xe6212a, no: '7' }, glove: { full: false, c: 0x15171b, c2: 0x18b8f0 } },
    { id: 'nova', name: 'Nova', full: 'Nova Lindqvist', tag: 'The Mind Reader', price: 6000, perk: 'Poker face', does: 'A right answer on a rival call pays 100 more coins.', line: 'You hesitated. That means you are bluffing.',
      skin: 0xe0ac8d, lip: 0xb05a58, hair: { kind: 'tail', c: 0xb9a07a, top: .006, side: .004 }, stub: 0, brow: .8, browC: 0x5c452d, iris: 0x4f7f9a, suit: { a: 0x14161c, b: 0x1f8a4c, c: 0xc8f04a, d: 0xc8f04a, no: '21' }, glove: { full: true, c: 0x14161c, c2: 0x1f8a4c } },
    { id: 'blaze', name: 'Blaze', full: 'Kofi "Blaze" Mensah', tag: 'The Wall', price: 9000, perk: 'Iron ribs', does: 'Takes 10% less damage in the arena.', line: 'Hit me. See which one of us is still rolling.',
      skin: 0x5a3422, lip: 0x5c312a, hair: { kind: 'buzz', c: 0x0b0908, top: .0022, side: .0014 }, beard: .007, stub: .5, brow: 1.1, iris: 0x24140c, suit: { a: 0xb3150f, b: 0x111113, c: 0xffb400, d: 0xffb400, no: '3' }, glove: { full: true, c: 0x111113, c2: 0xffb400 } },
    { id: 'yuki', name: 'Yuki', full: 'Yuki Tanabe', tag: 'The Drifter', price: 9000, perk: 'Sideways', does: 'Drifting fills your nitro 25% faster.', line: 'Straight lines are for people in a hurry.',
      skin: 0xe3b08c, lip: 0xb4605c, hair: { kind: 'bun', c: 0x0d0c10, top: .007, side: .005 }, stub: 0, brow: .8, browC: 0x18120f, iris: 0x2e1a10, suit: { a: 0xf4f4f6, b: 0x14161a, c: 0xd9a520, d: 0xd9a520, no: '86' }, glove: { full: false, c: 0x101116, c2: 0xd9a520 } },
    { id: 'bear', name: 'Bear', full: 'Viktor "Bear" Dragan', tag: 'The Veteran', price: 130, cur: 'gems', perk: 'Heavy foot', does: 'Your rams hit 15% harder in the arena.', line: 'Twenty years. Eleven cars. Zero apologies.',
      skin: 0xcf9474, lip: 0xa0605a, hair: { kind: 'crop', c: 0x4a4038, top: .014, side: .006 }, beard: .013, stub: .6, brow: 1.35, browC: 0x3a3029, iris: 0x5d7a62, suit: { a: 0x2c3a2a, b: 0x14150f, c: 0xd9822b, d: 0xd9822b, no: '50' }, glove: { full: true, c: 0x3a2a1c, c2: 0xd9822b } },
    { id: 'zuri', name: 'Zuri', full: 'Zuri Okafor', tag: 'The Launch', price: 150, cur: 'gems', perk: 'Quick hands', does: 'Shifts gears 20% faster.', line: 'Lights out. I am already gone.',
      skin: 0x6b3f28, lip: 0x7a3c36, hair: { kind: 'puff', c: 0x0c0908, top: .005, side: .004 }, stub: 0, brow: .9, iris: 0x2a170d, suit: { a: 0xf2b400, b: 0x101114, c: 0xffffff, d: 0x101114, no: '11' }, glove: { full: true, c: 0x1b1c20, c2: 0xf2b400 } },
  ];
  const HELM = [
    { n: 'Street visor', price: 0, d: 'Gear, speed, revs and shift light on the visor.' },
    { n: 'Pro visor', price: 4000, d: 'Wider view. Adds nitro, tyre heat and the next corner.' },
    { n: 'Elite visor', price: 9000, d: 'Adds a live track map with every rival, and the gaps ahead and behind.' },
    { n: 'Oracle visor', price: 18000, d: 'Widest view. Locks on to rivals, warns when a car is beside you, and marks where to brake.' },
  ];
  const GLOW = [['Ice blue', '#5fe9ff'], ['Lime', '#a6ff4d'], ['Amber', '#ffc04d'], ['Red', '#ff5a4d'], ['Violet', '#c08bff'], ['White', '#f4f5f7']];
  const SHELL = [['Team', null], ['White', 0xeceef0], ['Black', 0x0c0d10], ['Red', 0xb30f12], ['Blue', 0x0a3fbf], ['Lime', 0x8fd01e], ['Gold', 0xc9982f], ['Pink', 0xff4f93]];

  // ------------------------------------------------------------------ what the player owns
  const me = Object.assign({ own: ['ace'], sel: 'ace', lvl: 0, glow: 0, shell: 0 }, (() => { try { return JSON.parse(localStorage.getItem('apex-driver') || '{}'); } catch (e) { return {}; } })());
  if (!Array.isArray(me.own) || !me.own.includes('ace')) me.own = ['ace'].concat(me.own || []); me.own = me.own.filter((i) => CAST.some((c) => c.id === i)); if (!me.own.includes(me.sel)) me.sel = 'ace';
  me.lvl = clamp(me.lvl | 0, 0, 3); me.glow = me.shell = 0;      // no colours to pick any more: the helmet wears the driver's own
  const save = () => { try { localStorage.setItem('apex-driver', JSON.stringify(me)); } catch (e) {} };
  const of = (id) => CAST.find((c) => c.id === id) || CAST[0], perk = (id) => me.sel === id;

  // ------------------------------------------------------------------ mesh data
  const IDX = window.DRV.index;
  const buf = () => window.ASSETS.now('drivers');
  const vec = (r, k) => { const a = new Int16Array(buf(), r[0], r[1]), o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] / k; return o; };
  const faces = (r) => new Uint16Array(buf(), r[0], r[1]);

  // Catmull-Clark: the topology is worked out once, then any per-vertex data can be carried through it.
  function subdiv(F, n) {
    const E = new Map(), ea = [], eb = [], f1 = [], f2 = [], nf = F.length / 4, fe = new Uint32Array(F.length), val = new Uint16Array(n), bnd = new Uint8Array(n);
    for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) { const a = F[f * 4 + k], b = F[f * 4 + (k + 1) % 4], key = a < b ? a * n + b : b * n + a; let e = E.get(key); if (e === undefined) { e = ea.length; E.set(key, e); ea.push(a); eb.push(b); f1.push(f); f2.push(-1); val[a]++; val[b]++; } else f2[e] = f; fe[f * 4 + k] = e; }
    const ne = ea.length, out = new Uint32Array(nf * 16), of0 = n, oe = n + nf; for (let e = 0; e < ne; e++) if (f2[e] < 0) bnd[ea[e]] = bnd[eb[e]] = 1;
    for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) out.set([F[f * 4 + k], oe + fe[f * 4 + k], of0 + f, oe + fe[f * 4 + (k + 3) % 4]], f * 16 + k * 4);
    const N = n + nf + ne;
    const apply = (P, s, linear) => {
      const O = new Float32Array(N * s), cnt = new Uint16Array(n), q = new Float32Array(n * s), r = new Float32Array(n * s), bq = new Float32Array(n * s);
      for (let f = 0; f < nf; f++) for (let c = 0; c < s; c++) { const v = (P[F[f * 4] * s + c] + P[F[f * 4 + 1] * s + c] + P[F[f * 4 + 2] * s + c] + P[F[f * 4 + 3] * s + c]) / 4; O[(of0 + f) * s + c] = v; if (!linear) for (let k = 0; k < 4; k++) q[F[f * 4 + k] * s + c] += v; }
      for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) cnt[F[f * 4 + k]]++;
      for (let e = 0; e < ne; e++) for (let c = 0; c < s; c++) { const a = P[ea[e] * s + c], b = P[eb[e] * s + c], m = (a + b) / 2; O[(oe + e) * s + c] = linear || f2[e] < 0 ? m : (a + b + O[(of0 + f1[e]) * s + c] + O[(of0 + f2[e]) * s + c]) / 4; r[ea[e] * s + c] += m; r[eb[e] * s + c] += m; if (f2[e] < 0) { bq[ea[e] * s + c] += m; bq[eb[e] * s + c] += m; } }
      for (let i = 0; i < n; i++) for (let c = 0; c < s; c++) { const p = P[i * s + c], v = val[i]; O[i * s + c] = linear || !v ? p : bnd[i] ? p / 2 + bq[i * s + c] / 4 : (q[i * s + c] / cnt[i] + 2 * r[i * s + c] / v + (v - 3) * p) / v; }
      return O;
    };
    return { F: out, n: N, apply };
  }
  const topoCache = {};
  function topo(part, levels) { const key = part + levels; if (topoCache[key]) return topoCache[key]; let F = faces(IDX.parts[part].f), n = IDX.parts[part].n; const st = []; for (let i = 0; i < levels; i++) { const s = subdiv(F, n); st.push(s); F = s.F; n = s.n; } const I = new Uint32Array(F.length / 4 * 6); for (let i = 0, j = 0; i < F.length; i += 4) { I[j++] = F[i]; I[j++] = F[i + 1]; I[j++] = F[i + 2]; I[j++] = F[i]; I[j++] = F[i + 2]; I[j++] = F[i + 3]; } return topoCache[key] = { F, n, I, up: (P, s = 3, lin = false) => st.reduce((p, q) => q.apply(p, s, lin), P) }; }
  function mesh(T, P, attrs) { const G = new X.BufferGeometry(); G.setAttribute('position', new X.BufferAttribute(P, 3)); for (const k in attrs || {}) G.setAttribute(k, new X.BufferAttribute(attrs[k][0], attrs[k][1])); G.setIndex(new X.BufferAttribute(T.I, 1)); G.computeVertexNormals(); return G; }

  // ------------------------------------------------------------------ shaders
  const NOISE = `
float h31(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.5+vn(p*2.03)*.25+vn(p*4.01)*.125+vn(p*8.1)*.0625;}
vec3 bumpN(vec3 n,vec3 p,float h,float k){vec3 dx=dFdx(p),dy=dFdy(p),r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);vec3 gr=k*sign(det)*(dFdx(h)*r1+dFdy(h)*r2);float ad=abs(det),gl=length(gr);if(!(gl<1.2*ad))gr*=1.2*ad/max(gl,1e-20);return normalize(ad*n-gr+1e-9*n);}
`;
  // A standard material with its own colour, roughness and bump code. `v` are extra varyings fed from attributes.
  // face: front or back is told from the normal, not from the triangle: triangles smaller than a pixel can come out turned round, which made black dots.
  let uid = 0;
  let shade = function (o, attrs, U, code) {
    const m = new (o.cc ? X.MeshPhysicalMaterial : X.MeshStandardMaterial)(Object.assign({ color: 0xffffff, roughness: .6, metalness: 0, envMapIntensity: .55 }, o.cc ? { clearcoat: o.cc, clearcoatRoughness: .05 } : {}, o.m || {}));
    m.extensions = { derivatives: true }; const id = 'drv' + (o.key || uid++); m.customProgramCacheKey = () => id;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U); if (o.cloth) { Object.assign(sh.uniforms, o.cloth); CLOTH.bend(sh); } const dv = Object.keys(attrs).map((k) => `varying ${attrs[k]} v_${k};`).join(''), un = Object.keys(U).map((k) => `uniform ${U[k].t} ${k};`).join('');
      sh.vertexShader = Object.keys(attrs).map((k) => `attribute ${attrs[k]} ${k};`).join('') + dv + 'varying vec3 vVp;' + (o.vh || '') + '\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + Object.keys(attrs).map((k) => `v_${k}=${k};`).join('') + (o.vs || '')).replace('#include <project_vertex>', '#include <project_vertex>\nvVp=mvPosition.xyz;');
      sh.fragmentShader = dv + un + 'varying vec3 vVp;' + NOISE + (o.cloth ? CLOTH.VARY + CLOTH.FOLD : '') + (o.fh || '') + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat rg=roughness,bh=0.,bk=1.,mt=metalness,ao=1.;vec3 em=vec3(0.);' + code + '\n')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rg,.04,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mt;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (o.face ? 'normal=normalize(vNormal);if(dot(normal,normalize(vViewPosition))<-.4)normal=-normal;' : '') + 'normal=bumpN(normal,vVp,bh,bk);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=em;')
        .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', (o.post || '') + 'outgoingLight*=ao;gl_FragColor = vec4( outgoingLight, diffuseColor.a );');
    };
    if (o.cloth) m.cloth = o.cloth; return m;
  };
  const u = (t, value) => ({ t, value });

  // Skin. `bp` is the position on the shared neutral head, so one drawing of lips, brows and stubble fits every face.
  const SKIN = `
vec3 b=v_bp;float ax=abs(b.x);float front=smoothstep(.75,1.,b.z);vec3 c=uSkin;
float n1=fbm(b*3.),n2=vn(b*34.),n3=vn(b*88.);
c*=.92+.16*n1;c=mix(c,c*vec3(.86,.72,.68),smoothstep(.55,.8,vn(b*9.))*.18);
float red=exp(-dot(vec2(ax-.40,b.y-6.98)*vec2(5.,5.5),vec2(ax-.40,b.y-6.98)*vec2(5.,5.5)))*.7+exp(-dot(vec2(ax,b.y-6.95)*vec2(9.,8.),vec2(ax,b.y-6.95)*vec2(9.,8.)))*.8*front+smoothstep(.74,.82,ax)*step(6.75,b.y)*step(b.y,7.4)*.8;
c=mix(c,c*vec3(1.10,.80,.76),red*.45);
// eye sockets, crease under the lower lip, nostrils
vec2 ey=vec2(ax-.315,b.y-7.29);float er=length(ey*vec2(1.,1.9));c*=1.-.30*exp(-pow(max(0.,er-.12)*9.,2.))*front;
float rim=length(ey*vec2(8.,20.));c=mix(c,uBrowC*.35,smoothstep(1.32,1.02,rim)*smoothstep(-.01,.03,ey.y)*front*.85);
c*=1.-.75*smoothstep(1.,.35,length(vec2(ax-.075,b.y-6.872)*vec2(18.,34.)))*front;
c*=1.-.16*exp(-pow((b.y-6.455)*22.,2.)-pow(b.x*5.,2.))*front;
// lips
float lx=clamp(ax/.272,0.,1.),yu=6.612+.082*pow(1.-lx*lx,.9)-.016*exp(-pow(ax*22.,2.)),yl=6.612-.118*sqrt(1.-lx*lx);
float lip=smoothstep(-.012,.010,yu-b.y)*smoothstep(-.012,.010,b.y-yl)*step(ax,.275)*front;c=mix(c,uLip*(.85+.3*vn(b*vec3(70.,14.,14.))),lip*.82);
c*=1.-.55*exp(-pow((b.y-6.612)*55.,2.))*step(ax,.27)*front;
// brows: short strokes along an arch
float bx=(ax-.11)/.41,by=7.415+.075*sin(clamp(bx,0.,1.)*2.35)-.02*bx;float th=.040*uBrow*(1.-.72*smoothstep(.35,1.,bx))*smoothstep(-.08,.12,bx);
float bs=vn(vec3((ax*.75-b.y*.9)*95.,(ax+b.y*.6)*16.,1.));float brow=smoothstep(1.,.35,abs(b.y-by)/max(th,.001)+(bs-.5)*.9)*step(-.08,bx)*step(bx,1.02)*front;c=mix(c,uBrowC,brow*.88);
// beard shadow
float bd=0.;if(uStub>0.){float jl=mix(6.78,7.12,smoothstep(.28,.74,ax));bd=smoothstep(jl+.05,jl-.09,b.y)*smoothstep(5.95,6.25,b.y)*smoothstep(-.1,.45,b.z);bd=max(bd,smoothstep(.30,.24,ax)*smoothstep(6.68,6.72,b.y)*smoothstep(6.86,6.80,b.y)*front);bd*=1.-lip;bd*=1.-.6*exp(-pow((ax-.0)*8.,2.)-pow((b.y-6.44)*14.,2.))*0.;c=mix(c,mix(c*.55,uHairC,.45),bd*uStub*(.45+.75*step(.52,vn(b*120.))));}
// scalp under the hair
float sc=smoothstep(-.05,.06,v_hm+(vn(b*26.)-.5)*.07);c=mix(c,mix(uHairC,c,.22),sc*uScalp);
diffuseColor.rgb=c;
rg=.50+.12*n2-.10*exp(-pow(ax*4.,2.))*front-.16*lip+.1*bd;bh=(n3*.35+n2*.5)*.00009+brow*.0003*bs;ao=.72+.28*smoothstep(5.75,6.35,b.y+max(0.,-b.z)*.6);`;
  const SKINPOST = `float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.5);outgoingLight+=diffuseColor.rgb*vec3(.55,.18,.10)*fr*.22*(.3+outgoingLight);`;

  function hairLine(x, y, z) { // height above the hairline on the neutral head
    const a = Math.atan2(Math.abs(x), z - .45), K = [[0, 7.93], [.45, 7.97], [.85, 7.86], [1.12, 7.55], [1.3, 7.16], [1.42, 7.12], [1.52, 7.40], [2.0, 7.38], [2.2, 7.05], [2.6, 6.78], [3.15, 6.70]];
    let i = 0; while (i < K.length - 2 && a > K[i + 1][0]) i++; const t = clamp((a - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1); return y - (K[i][1] + (K[i + 1][1] - K[i][1]) * t);
  }
  function beardMask(x, y, z) { const ax = Math.abs(x), jl = 6.60 + .10 * sm(.24, .40, ax) + .42 * sm(.44, .74, ax); let m = sm(jl + .04, jl - .10, y) * sm(6.02, 6.24, y + .15 * sm(.6, 1.1, z)) * sm(-.02, .35, z); m = Math.max(m, sm(.31, .25, ax) * sm(6.69, 6.73, y) * sm(6.87, 6.81, y) * (z > .9 ? 1 : 0)); const lx = clamp(ax / .29, 0, 1); if (z > .9 && y < 6.70 - .0 * lx && y > 6.485 && ax < .285) m = 0; return m * sm(.735, .68, ax) * (1 - .8 * sm(.9, .3, z) * sm(6.55, 6.35, y)); }

  /** The same beard with a soft cheek line, clear of the neck. */
  const softBeard = (x, y, z) => { const ax = Math.abs(x), jl = 6.62 + .10 * sm(.24, .42, ax) + .46 * sm(.42, .74, ax); let m = sm(jl + .10, jl - .16, y) * sm(6.10, 6.40, y + .2 * sm(.5, 1.1, z)) * sm(.0, .4, z) * sm(.76, .66, ax); m = Math.max(m, sm(.33, .22, ax) * sm(6.665, 6.73, y) * sm(6.89, 6.79, y) * (z > .9 ? .8 : 0)); if (z > .9 && y < 6.70 && y > 6.485 && ax < .285) m = 0; return m; };

  // Hair is drawn as stacked shells: each layer keeps only the strands long enough to reach it.
  function hairShells(T, P, N, bp, len, hc, kind, layers) {
    const n = P.length / 3, use = new Uint8Array(n); for (let i = 0; i < n; i++) use[i] = len[i] > .0004 ? 1 : 0;
    const I = []; for (let i = 0; i < T.I.length; i += 3) if (use[T.I[i]] || use[T.I[i + 1]] || use[T.I[i + 2]]) I.push(T.I[i], T.I[i + 1], T.I[i + 2]);
    const map = new Int32Array(n).fill(-1), list = []; for (const i of I) if (map[i] < 0) { map[i] = list.length; list.push(i); }
    const m = list.length, pos = new Float32Array(m * layers * 3), nor = new Float32Array(m * layers * 3), b = new Float32Array(m * layers * 3), la = new Float32Array(m * layers * 2), idx = new Uint32Array(I.length * layers);
    const comb = /curl|puff|buzz/.test(kind) ? 0 : kind === 'beard' ? .5 : 1;
    for (let l = 0; l < layers; l++) { const t = (l + .6) / layers; for (let k = 0; k < m; k++) { const i = list[k], o = (l * m + k) * 3, L = Math.max(0, len[i]); let dx = 0, dy = 0, dz = 0; if (comb) { if (kind === 'beard') { dy = -1; } else { dz = -1; dy = -.25; } const d = dx * N[i * 3] + dy * N[i * 3 + 1] + dz * N[i * 3 + 2]; dx -= d * N[i * 3]; dy -= d * N[i * 3 + 1]; dz -= d * N[i * 3 + 2]; }
      const h = L * t * (comb && kind !== 'buzz' ? .62 : 1), s = L * t * t * comb * 1.1; pos[o] = P[i * 3] + N[i * 3] * h + dx * s; pos[o + 1] = P[i * 3 + 1] + N[i * 3 + 1] * h + dy * s; pos[o + 2] = P[i * 3 + 2] + N[i * 3 + 2] * h + dz * s; for (let c = 0; c < 3; c++) { nor[o + c] = N[i * 3 + c]; b[o + c] = bp[i * 3 + c]; } la[(l * m + k) * 2] = t; la[(l * m + k) * 2 + 1] = L; }
      for (let q = 0; q < I.length; q++) idx[l * I.length + q] = l * m + map[I[q]]; }
    const G = new X.BufferGeometry(); G.setAttribute('position', new X.BufferAttribute(pos, 3)); G.setAttribute('normal', new X.BufferAttribute(nor, 3)); G.setAttribute('bp', new X.BufferAttribute(b, 3)); G.setAttribute('la', new X.BufferAttribute(la, 2)); G.setIndex(new X.BufferAttribute(idx, 1));
    const curly = kind === 'curl' || kind === 'puff' || kind === 'buzz', o = new X.Mesh(G, hairMat(hc, curly, kind)); o.castShadow = false; return o;
  }
  const hairMat = (hc, curly, kind) => shade({ key: 'hair' + (curly ? 1 : 0), m: { side: X.DoubleSide, envMapIntensity: .12 } }, { bp: 'vec3', la: 'vec2' }, { uHairC: u('vec3', col(hc)), uHd: u('float', kind === 'buzz' ? 1.25 : 1) }, curly
    ? `vec3 b=v_bp*uHd;float t=v_la.x;vec3 q=b*52.+vec3(sin(b.y*96.+t*5.),cos(b.x*90.+t*4.),sin(b.z*93.-t*4.))*.6;float s=vn(q*1.7),clump=vn(b*21.);if(v_la.y<.0002+.0007*vn(b*90.)||s*.75+clump*.45<.30+t*.42)discard;
diffuseColor.rgb=uHairC*(.35+1.5*t*(.6+.8*s));rg=.88;bh=s*.0010;`
    : `vec3 b=v_bp*uHd;float t=v_la.x;vec2 g=vec2(atan(b.x,b.y-6.6)*46.,length(b.xy-vec2(0.,6.9))*3.+b.z*2.2);float s=vn(vec3(g.x*3.1,g.y,b.z*3.));float f=vn(vec3(b*vec3(95.,95.,60.)));float k=mix(f,s,smoothstep(.003,.010,v_la.y));if(v_la.y<.0002+.0009*f||k<t*.62+.12)discard;
diffuseColor.rgb=uHairC*(.45+1.25*t*(.5+k));rg=.56;bh=s*.0006;`);

  // Race suit. Colours come from where the point sits on the neutral body.
  const SUIT = `
vec3 b=v_bp;if(uShod>.5&&b.y<-6.98)discard;float ax=abs(b.x),s=sign(b.x);float arm=smoothstep(1.72,1.95,ax)*step(2.6,b.y);vec3 nn=normalize(v_bn);
vec3 c=uA;float outer=nn.x*s;float bod=(1.-arm)*smoothstep(4.5,4.3,b.y);float side=bod*smoothstep(.70,.80,outer);
float yoke=smoothstep(.0,.03,b.y-(4.38+.55*smoothstep(0.,1.6,ax)));float cap=smoothstep(1.80,1.815,ax)*step(2.6,b.y);c=mix(c,uB,yoke*(1.-cap));c=mix(c,uB,side);
float st=bod*smoothstep(.60,.63,outer)*(1.-smoothstep(.70,.73,outer));c=mix(c,uC,st);
float al=dot(vec2(ax-1.75,5.1-b.y),vec2(.77,.64));c=mix(c,uB,arm*smoothstep(1.62,1.65,al));if(uFoot>.5){float lg=smoothstep(1.1,.9,b.y)*(1.-arm);float ky=dot(uA,vec3(.3,.59,.11));c=mix(c,mix(vec3(.026,.028,.031),uA,.014)*(1.-.35*side),lg);c*=mix(1.,mix(.80,.42,smoothstep(.2,.8,ky)),(1.-lg));}c=mix(c,uC,arm*smoothstep(.02,.0,abs(al-1.55)-.07));c=mix(c,uC,arm*smoothstep(.02,.0,abs(al-1.32)-.03));
float belt=smoothstep(.02,.0,abs(b.y-1.05)-.17);c=mix(c,uB*.8,belt);float knee=smoothstep(.03,0.,abs(b.y+4.15)-.55)*step(.35,nn.z)*(1.-arm)*(1.-uFoot);c=mix(c,c*.66+uB*.08,knee);c=mix(c,mix(uB,vec3(.02),uFoot),smoothstep(-6.9,-6.95,b.y));
// zip, seams, quilting
float seam=smoothstep(.022,.008,abs(ax-1.807))*step(2.6,b.y);seam=max(seam,smoothstep(.020,.008,abs(b.x))*step(.3,nn.z)*step(1.2,b.y));seam=max(seam,smoothstep(.018,.006,abs(abs(b.y-1.05)-.17)));seam=max(seam,arm*smoothstep(.022,.008,abs(al-.10)));seam=max(seam,smoothstep(.02,.008,abs(abs(b.y+4.15)-.55))*step(.35,nn.z)*(1.-arm));
float pr=0.;float q=smoothstep(.05,.0,abs(fract((b.y+ax*.4)*3.2)-.5))*max(yoke,knee)*.9;
if(uHas>.5){vec2 w=v_uvs;if(nn.z<-.1&&arm<.5&&uRace>.5){float k=w.x-.5;w.x=.5+(k<0.?-1.:1.)*max(abs(k),.055);}c=pow(texture2D(uPic,w).rgb,vec3(2.2))*1.12;seam=0.;q=0.;pr=dot(c,vec3(.3,.59,.11))-dot(pow(texture2D(uPic,w,3.).rgb,vec3(2.2)),vec3(.336,.66,.123));em=c*uGlow*1.4*smoothstep(.3,.75,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)));}
vec2 pt=vec2(b.x/1.05,(b.y-3.35)/1.05);if(uRace>.5&&nn.z>.25&&arm<.5&&abs(pt.x)<1.&&abs(pt.y)<1.){vec4 tx=texture2D(uFront,pt*.5+.5);c=mix(c,tx.rgb,tx.a);}
vec2 pb=vec2(-b.x/1.25,(b.y-3.6)/1.25);if(uRace>.5&&nn.z<-.25&&arm<.5&&abs(pb.x)<1.&&abs(pb.y)<1.){vec4 tx=texture2D(uBack,pb*.5+.5);c=mix(c,tx.rgb,tx.a);}
// How it is sewn: along every seam a groove, two rows of stitches, and cloth that puckers a little.
float fine=1.-smoothstep(.0012,.0045,length(dFdx(vVp))+length(dFdy(vVp)));gr=0.;th=0.;pk=0.;
if(fine>.01){sew(ax-1.807,b.y+b.z,step(2.6,b.y)*step(-.6,outer));sew((outer-.715)*.8,b.y,bod*step(b.y,4.2)*step(-6.8,b.y));sew(b.x,b.y,step(.3,nn.z)*step(1.25,b.y)*(1.-arm));
sew(nn.z*.8,b.y,(1.-arm)*step(b.y,-1.)*step(-6.8,b.y)*step(outer,-.5));sew(abs(b.y+4.15)-.55,b.x+b.z,step(.35,nn.z)*(1.-arm)*step(b.y,0.));sew(al-1.64,b.z+b.y,arm);sew(abs(b.y-1.05)-.17,b.x+b.z,1.-arm);gr*=fine;}
vec2 fold=clothFold(vFo,vRp);float deep=smoothstep(.1,.9,v_fo),n1=fbm(b*2.4),n2=vn(b*26.),px=length(fwidth(b)),wv=1.-smoothstep(.0035,.0075,px),tw=sin((b.x*.8+b.y+b.z*.6)*420.)*wv;vec2 wr=vec2(0.);if(px<.15&&!(uHas>.5&&uRace<.5))wr=wrinkle(b,arm,al);
c*=.86+.22*n1;c*=1.-.55*seam;float l0=dot(c,vec3(.3,.59,.11));c*=1.-.24*smoothstep(.35,.85,l0);c*=1.-.40*gr*(1.-seam);c=mix(c,c*.8+.05,th*fine*.7);c*=1.+(.05*tw*fine+.07*(n2-.5));c*=1.-.20*wr.y;{float soil=(smoothstep(-5.2,-6.9,b.y)+.55*knee+.5*arm*smoothstep(1.7,2.6,al))*(1.-arm*.3);c=mix(c,c*vec3(.66,.60,.52),soil*smoothstep(.38,.66,fbm(b*vec3(2.2,1.6,2.2)+5.))*.75);}diffuseColor.rgb=c;
rg=.84+.12*n2-.06*tw*fine;bh=fold.x*.75+wr.x*.0040+fbm(b*vec3(5.,3.6,5.)+3.)*.0022+n2*.00022+tw*.00006*fine-seam*.0006-gr*.0010+th*.00035*fine+pk*.00045-q*.0009+clamp(pr,-.25,.25)*.0045;
ao=(1.-.42*fold.y)*(1.-.34*wr.y)*(1.-.30*deep)*(1.-.20*exp(-ax*ax*5.-(b.y+.8)*(b.y+.8)*1.6))*(1.-.30*arm*exp(-al*al*3.)*smoothstep(.2,-.6,nn.y));`;

  // Creases too sharp for the mesh: thin ridges that run slantwise and die out, many where cloth is pushed together (over the boot, behind the knee, at the crotch, the elbow and the cuff). x: how high, y: how deep in a crease.
  const WRINKLE = `vec2 wrinkle(vec3 b,float arm,float al){float w=arm>.5?al:b.y,k=arm>.5?.30+.8*exp(-pow((al-1.25)/.5,2.))+.7*exp(-pow((al-2.3)/.35,2.)):.28+.9*exp(-pow((b.y+5.7)/.7,2.))+.6*exp(-pow((b.y+4.3)/.8,2.))-.16*exp(-pow((b.y+.5)/.8,2.)-b.x*b.x*.8)+.35*exp(-pow((b.y-1.7)/.45,2.));
vec3 p=vec3(b.x*.9,w*2.1+b.x*.9*sign(b.x)+b.z*.55,b.z*.9);p+=(vec3(vn(b*1.7),vn(b*1.7+9.),vn(b*1.7+21.))-.5)*1.3;float r1=1.-abs(2.*vn(p*1.5)-1.),r2=1.-abs(2.*vn(p*3.3+13.)-1.);r1=pow(r1,2.3);r2=pow(r2,2.);float on=smoothstep(.25,.65,vn(b*1.1+4.));float h=(r1*.85+r2*.16)*k*on;return vec2(h,clamp((1.-r1)*k*on*.5-.05,0.,1.));}`;
  const SEW = WRINKLE + `float gr,th,pk;void sew(float e,float a,float on){if(on<.01||abs(e)>.3)return;gr=max(gr,on*exp(-e*e*3200.));float d=abs(abs(e)-.050);th=max(th,on*smoothstep(.016,.006,d)*smoothstep(.12,.22,abs(fract(a*15.)-.5)));pk+=on*exp(-e*e*45.)*sin(a*24.+vn(vec3(a*2.,e,3.))*7.);}`;
  const FUZZ = 'float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);outgoingLight+=(diffuseColor.rgb*.55+.010)*fr*.40*(.15+outgoingLight);';      // the fibres that stand up catch the light at the edge
  const texOf = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; t.anisotropy = 4; return t; };
  const css = (c) => '#' + new X.Color(c).getHexString();
  const lin = (c) => col(c).convertSRGBToLinear();
  /** The badges of a driver. Painted once: every body of that driver wears the same two pictures. */
  const badges = {}; function patches(d) { const k = [d.id, d.name, d.plain ? 1 : 0, d.suit.no, d.suit.a, d.suit.c].join(); return badges[k] = badges[k] || painted(d); }
  function painted(d) {
    const S = d.suit, ink = lum(S.a) > .45 ? '#171819' : '#f2f4f6';
    if (d.plain) return {                                                                       // on a finished suit: a small mark in front, name and number behind
      front: texOf(256, 256, (x) => { x.fillStyle = ink; x.textAlign = 'center'; x.font = 'italic 900 24px Inter,Arial,sans-serif'; x.fillText('RIFT3', 184, 74); x.font = 'italic 900 17px Inter,Arial,sans-serif'; x.fillText(d.name.toUpperCase(), 72, 74); }),
      back: texOf(512, 512, (x) => { x.textAlign = 'center'; x.fillStyle = ink; x.font = 'italic 900 62px Inter,Arial,sans-serif'; x.fillText(d.name.toUpperCase(), 256, 130); x.font = 'italic 900 190px Inter,Arial,sans-serif'; x.fillText(S.no, 256, 320); }),
    };
    return {
      front: texOf(512, 512, (x) => { x.textAlign = 'center'; x.fillStyle = ink; x.font = 'italic 900 58px Inter,Arial,sans-serif'; x.fillText('RIFT3', 256, 214); x.fillStyle = css(S.c); x.fillRect(110, 232, 292, 9); x.font = '700 26px Inter,Arial,sans-serif'; x.fillStyle = ink; x.fillText('RACING DIVISION', 256, 276); x.font = 'italic 900 30px Inter,Arial,sans-serif'; x.textAlign = 'left'; x.fillText(d.name.toUpperCase(), 322, 110); x.fillStyle = css(S.d); x.beginPath(); x.moveTo(120, 78); x.lineTo(176, 78); x.lineTo(160, 118); x.lineTo(104, 118); x.fill(); x.fillStyle = lum(S.d) > .45 ? '#111' : '#fff'; x.textAlign = 'center'; x.font = 'italic 900 34px Inter,Arial,sans-serif'; x.fillText(S.no, 140, 111); }),
      back: texOf(512, 512, (x) => { x.textAlign = 'center'; x.fillStyle = ink; x.font = 'italic 900 62px Inter,Arial,sans-serif'; x.fillText(d.name.toUpperCase(), 256, 120); x.font = 'italic 900 250px Inter,Arial,sans-serif'; x.fillStyle = css(S.c); x.fillText(S.no, 256, 350); }),
    };
  }
  const lum = (c) => { const k = col(c); return k.r * .3 + k.g * .59 + k.b * .11; };

  // ------------------------------------------------------------------ a whole driver
  const figs = {};
  /**
   * Cloth, and not a second skin. b: the body in the pose they all share, bn: which way it faces there, P: this one's points, N: which way each of them faces; both
   * are points of the same body. It is cut close, as athletes wear it: a little off the limbs, narrow from the knee to the boot, gathered a little over belt, cuff and boot, and lies in
   * folds that run slantwise, begin and end: never rings. strapped: where a strap goes round (on foot) it is held down. Gives how deep in a fold every point lies.
   */
  function drape(b, bn, P, N, strapped) {
    const n = P.length / 3, STEP = .3, mid = {}, no = CLOTH.noise, deep = new Float32Array(n), key = (x, y) => (x > 0 ? 1 : -1) * (100 + Math.round((y + 8) / STEP)); for (let i = 0; i < n; i++) { const y = b[i * 3 + 1]; if (y > .9 || Math.abs(b[i * 3]) > 3) continue; const m = mid[key(b[i * 3], y)] || (mid[key(b[i * 3], y)] = [0, 0, 0]); m[0] += P[i * 3]; m[1] += P[i * 3 + 2]; m[2]++; }
    // How far the cloth stands off, and how wide it is at least: by height, from the belt down to the boot (m).
    const H = [[.9, 0, 0], [.2, .006, 0], [-1, .009, .077], [-2.4, .009, .077], [-3.6, .008, .069], [-4.3, .007, .063], [-5.2, .006, .057], [-5.72, .006, .057], [-6.08, 0, .048], [-6.5, 0, .044], [-7, 0, 0]], at = (y, k) => { let i = 0; while (i < H.length - 2 && H[i + 1][0] > y) i++; const u = sm(H[i][0], H[i + 1][0], y); return H[i][k] + (H[i + 1][k] - H[i][k]) * u; };
    const axis = (x, y) => { const f = (y + 8) / STEP, a = Math.floor(f), s = x > 0 ? 1 : -1, p = mid[s * (100 + a)], q = mid[s * (100 + a + 1)]; if (!p || !q) { const o = p || q; return [o[0] / o[2], o[1] / o[2]]; } const u = f - a; return [p[0] / p[2] * (1 - u) + q[0] / q[2] * u, p[1] / p[2] * (1 - u) + q[1] / q[2] * u]; };
    const hump = (x, m, w) => Math.exp(-Math.pow((x - m) / w, 2));
    for (let i = 0; i < n; i++) {
      const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2], ax = Math.abs(x), side = x > 0 ? 1 : -1, out = bn[i * 3] * side, face = bn[i * 3 + 2]; if (y < -7 || y > 5.75) continue; const arm = ax > 1.85 && y > 2, al = (ax - 1.75) * .77 + (5.1 - y) * .64, w = arm ? al : y;
      // How much of it there is to fold: at the bend of the elbow and the knee, where it is gathered, at the hip and in the small of the back.
      let k = arm ? .30 + .75 * hump(al, 1.25, .55) + .8 * hump(al, 2.3, .4) + .35 * hump(al, .1, .35) : y > .9 ? .22 + .85 * hump(y, 1.75, .5) + .25 * hump(y, 4.2, .6) * Math.max(0, out) : .40 + .75 * hump(y, -4.3, .75) * (face < 0 ? 1 : .55) + .55 * hump(y, -5.65, .5) + .65 * hump(y, -.45, .7), hold = 0;
      if (!arm && Math.abs(y - 1.05) < .24) k *= sm(.17, .24, Math.abs(y - 1.05)); k *= sm(-6.15, -5.85, y) * sm(5.75, 5.2, y);
      if (strapped && !arm && y < 0) { for (const m of side < 0 ? [-1.25, -1.95, -3.72, -4.62] : [-3.72, -4.62]) hold = Math.max(hold, sm(.34, .13, Math.abs(y - m))); hold = Math.max(hold, sm(1.0, .75, Math.abs(y + 4.17)) * sm(.05, .4, face) * .8); }
      const lean = 1.7 * face + .9 * out * side, a1 = w * 4.3 + lean + no(x * .6 + 3, y * .5, z * .6) * 5.5, a2 = w * 8.4 - lean * 1.3 + no(x * .9 + 40, y * .7, z * .9 + 7) * 7, m1 = sm(.30, .68, no(x * .85 + 11, y * .75, z * .85)), m2 = sm(.35, .7, no(x * 1.2 + 23, y * 1.1, z * 1.2 + 5));
      const c1 = Math.pow(.5 + .5 * Math.sin(a1), 1.5) * m1, c2 = Math.pow(.5 + .5 * Math.sin(a2), 1.3) * m2, f = (c1 * .0140 + c2 * .0066 - .0042) * k * (1 - hold); deep[i] = clamp((1 - c1 - c2 * .5) * k * (m1 * .7 + m2 * .4), 0, 1) * (1 - hold);
      let nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], d = f;
      if (arm) d += (-.0075 * hump(al, .12, .42) + .0045 * hump(al, .85, .6) + .0065 * hump(al, 1.95, .55)) * sm(2.95, 2.6, al);
      else if (y > .9) d += .0070 * hump(y, 1.72, .5) * sm(1.2, 1.4, y);
      else {
        const c = axis(x, y), dx = P[i * 3] - c[0], dz = P[i * 3 + 2] - c[1], r = Math.hypot(dx, dz) || 1e-4, top = sm(-2.6, .4, y), inner = 1 - .9 * sm(.1, .8, -dx * side / r) * sm(-3.6, -.6, y), want = at(y, 2) * (1 - top), full = at(y, 1) + Math.max(0, want - r) * .85;
        d = Math.max(-.002, (full * (1 - .35 * hold) - .003 * hold) * inner + f * (.35 + .65 * inner)); nx = nx * .35 + dx / r * .65; nz = nz * .35 + dz / r * .65; ny = 0;
      }
      P[i * 3] += nx * d; P[i * 3 + 1] += ny * d; P[i * 3 + 2] += nz * d;
    }
    return deep;
  }
  /** A driver standing with the helmet arm bent. With `look` (changes to the cast entry) it is a new, lighter figure of its own;
   *  `look.helm` leaves out the head and the boots, for someone who sits in a car with a helmet on. */
  function figure(id, look) {
    if (figs[id] && !look && (figs[id].real || !(window.PEOPLE && PEOPLE.on))) { figs[id].dress(worn()); return figs[id]; }
    const d = Object.assign({}, of(id), look), lite = look && !look.hero ? 1 : 0, C = IDX.cast[id], G0 = new X.Group(), Q = 16000, J = {}; for (const k in C.j) J[k] = new V3(...C.j[k]);
    const add = (geo, mat, sh = true) => { const o = new X.Mesh(geo, mat); o.castShadow = sh; o.receiveShadow = true; G0.add(o); return o; };
    const real = !d.helm && window.PEOPLE && PEOPLE.head(d, C, 1 - lite, G0, { shade: (...q) => shade(...q), u, lin, IDX, topo, subdiv, mesh, vec, hairLine });
    if (!d.helm) {                                                                                 // the head
    if (real) { if (d.beard) G0.add(PEOPLE.beard(real, softBeard, d.beard, lite ? 9000 : 26000, real.hc, (...q) => shade(...q), u)); } else {
    const T = topo('head', 1 - lite), P = T.up(vec(C.head, Q)), bp = T.up(vec(IDX.parts.head.base, 3500)), n = P.length / 3, hm = new Float32Array(n); for (let i = 0; i < n; i++) hm[i] = hairLine(bp[i * 3], bp[i * 3 + 1], bp[i * 3 + 2]);
    const geo = mesh(T, P, { bp: [bp, 3], hm: [hm, 1] }), H = d.hair;
    add(geo, shade({ key: 'skin', m: { side: X.DoubleSide, envMapIntensity: .35 }, post: SKINPOST }, { bp: 'vec3', hm: 'float' }, { uSkin: u('vec3', lin(d.skin)), uLip: u('vec3', lin(d.lip)), uHairC: u('vec3', lin(H.c)), uBrowC: u('vec3', lin(d.browC || H.c)), uBrow: u('float', d.brow), uStub: u('float', d.stub), uScalp: u('float', .92) }, SKIN));
    const N = geo.attributes.normal.array, len = new Float32Array(n);
    for (let i = 0; i < n; i++) { const y = bp[i * 3 + 1], up = sm(7.55, 8.05, y), e = sm(-.06, .24, hm[i]); len[i] = (H.side + (H.top - H.side) * up) * e * (y < 7.45 ? sm(.775, .745, Math.abs(bp[i * 3])) : 1); }
    const hcol = lin(H.c); G0.add(hairShells(T, P, N, bp, len, hcol, H.kind, H.kind === 'curl' ? 22 : 12 - lite * 4));
    if (d.beard) { const bl = new Float32Array(n); for (let i = 0; i < n; i++) bl[i] = d.beard * beardMask(bp[i * 3], bp[i * 3 + 1], bp[i * 3 + 2]); G0.add(hairShells(T, P, N, bp, bl, hcol, 'beard', 12)); }
    extraHair(d, J, G0, P, bp, hcol);
    }
    // Eyes: the mesh gives the place and size, the iris is drawn.
    { const E = vec(C.eyes, Q), m = E.length / 6; for (const s of [0, 1]) { const bx = new X.Box3(); for (let i = 0; i < m; i++) bx.expandByPoint(new V3(E[(s * m + i) * 3], E[(s * m + i) * 3 + 1], E[(s * m + i) * 3 + 2])); const c = bx.getCenter(new V3()), r = (bx.max.x - bx.min.x) / 2; const o = add(new X.SphereGeometry(r, 32, 24), eyeMat(d.iris), false); o.position.copy(c); o.name = 'eye'; } }
    }
    // Suit, with cloth folds where the body bends
    const TS = topo('suit', d.dense ? 2 : d.helm ? 0 : 2 - lite), sb = TS.up(vec(IDX.parts.suit.base, 3500)), SP = TS.up(vec(C.suit, Q)), g0 = mesh(TS, sb, {}), bn = g0.attributes.normal.array, g1 = mesh(TS, SP, {}), sn = g1.attributes.normal.array; g0.dispose(); g1.dispose();
    const deep = drape(sb, bn, SP, sn, look && look.gaunt && !look.hero);
    const pt = patches(d), SU = { uA: u('vec3', lin(d.suit.a)), uB: u('vec3', lin(d.suit.b)), uC: u('vec3', lin(d.suit.c)), uFront: u('sampler2D', pt.front), uBack: u('sampler2D', pt.back), uPic: u('sampler2D', pt.back), uHas: u('float', 0), uBul: u('float', 0), uRace: u('float', 1), uGlow: u('float', 0), uShod: u('float', d.helm ? 0 : 1), uFoot: u('float', look && look.gaunt && !look.hero ? 1 : 0) }, sm0 = add(mesh(TS, SP, { bp: [sb, 3], bn: [bn, 3], fo: [deep, 1], uvs: [new Float32Array(sb.length / 3 * 2), 2] }), shade({ key: 'suit', cloth: CLOTH.uniforms(), fh: SEW, post: FUZZ, m: { side: X.DoubleSide, envMapIntensity: .3 } }, { bp: 'vec3', bn: 'vec3', fo: 'float', uvs: 'vec2' }, SU, SUIT)), BU = { uB: u('vec3', lin(0)), uC: u('vec3', lin(0)) }, GU = [], parts = [sm0];
    // Boots and gloves
    if (!d.helm) {
    const bm = shade({ key: 'boot', cc: .3, m: { side: X.DoubleSide } }, {}, BU, 'vec3 b=vLp;float sole=smoothstep(.021,.019,b.y);vec3 c=uB*1.1+.006;c=mix(c,uC,smoothstep(.0015,0.,abs(b.y-.030-.14*max(0.,.12-b.z))-.0045)*step(b.z,.135));float lc=smoothstep(.0015,.0,abs(fract(b.z*62.)-.5)*.016-.0035)*step(abs(b.x),.021)*step(.055,b.y)*step(.03,b.z);c=mix(c,vec3(.55),lc*.8);c=mix(c,uC,smoothstep(.0012,0.,abs(b.y-.128)-.007));c=mix(c,vec3(.010),sole);diffuseColor.rgb=c;rg=mix(.42,.9,sole);bh=vn(b*260.)*.00015+lc*.0009+fbm(b*50.)*.0008;', 1);
    for (const s of ['L', 'R']) { const a = J['foot' + s], t = J['toe' + s], o = new X.Mesh(bootGeo((C.y - .2) / 1.62, s === 'L' ? 1 : -1), bm); o.castShadow = o.receiveShadow = true; o.position.set(a.x, 0, a.z); o.rotation.y = Math.atan2(t.x - a.x, t.z - a.z) * .8; G0.add(o); parts.push(o); }
    }
    const gfull = d.glove.full || (look && look.gaunt);   // the hero on-foot driver wears full gauntlets, not fingerless gloves
    for (const s of ['L', 'R']) { const gu = { uB: u('vec3', lin(d.glove.c)), uC: u('vec3', lin(d.glove.c2)) }; GU.push(gu); parts.push(add(mesh(topo('hand' + s, 0), vec(C['hand' + s], Q)), shade({ key: 'gl' + (gfull ? 1 : 0), m: { side: X.DoubleSide } }, {}, { uB: gu.uB, uC: gu.uC, uSkin: u('vec3', lin(d.skin)), uW: u('vec3', J['wrist' + s]), uF: u('vec3', J['fing' + s]) }, `vec3 b=vLp;float t=dot(b-uW,normalize(uF-uW))/distance(uF,uW);vec3 c=uB;c=mix(c,uC,smoothstep(.05,.0,abs(t-.12)-.10));rg=.7;${gfull ? '' : 'float sk=smoothstep(1.18,1.22,t);c=mix(c,uSkin,sk);rg=mix(.7,.5,sk);'}diffuseColor.rgb=c;bh=vn(b*900.)*.0002;`, 1))); }
    const F = { g: G0, id, J, d, helmet: null, y: C.y, real: !!real || !!d.helm, parts, wears: null }; F.dress = (q) => dress(F, q, { d, SU, BU, GU, mesh: sm0, TS, pt, foot: look && look.gaunt && !look.hero }); F.dress(look && look.suit ? null : worn()); G0.userData.F = F; return look ? F : figs[id] = F;
  }
  // ---- what they wear: q is an entry of shared/suits.js, or null for the team's own suit
  const worn = () => window.SUITS ? SUITS.cur() : null, dark = (c) => lum(c) > .25 ? 0x17181c : c;
  const cut = (d, q) => q ? { suit: Object.assign({}, d.suit, { a: q.a, b: q.b, c: q.c, d: q.c }), glove: Object.assign({}, d.glove, { c: dark(q.b), c2: q.c, full: true }, q.glove ? q.glove.k === 'open' ? { c: q.glove.c, c2: q.glove.t, full: false } : { c: q.glove.c, c2: q.glove.t, made: q.glove } : {}) } : { suit: d.suit, glove: d.glove };
  // The outfit's picture, read into a smoothed height field: bright scales/trim stand high, the gaps sit low.
  let _dc;
  function heightMap(img) {
    _dc = _dc || document.createElement('canvas'); _dc.width = _dc.height = 128; const cx = _dc.getContext('2d');
    cx.clearRect(0, 0, 128, 128); cx.drawImage(img, 0, 0, 128, 128); const px = cx.getImageData(0, 0, 128, 128).data, H = new Float32Array(128 * 128);
    for (let i = 0; i < 128 * 128; i++) H[i] = px[i * 4 + 3] < 90 ? 0 : (px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11) / 255;
    for (let p = 0; p < 3; p++) { const o = H.slice(); for (let j = 1; j < 127; j++) for (let i = 1; i < 127; i++) { const k = j * 128 + i; if (H[k]) o[k] = (H[k] * 2 + H[k - 1] + H[k + 1] + H[k - 128] + H[k + 128]) / 6; } H.set(o); }
    return H;
  }
  // Sculpt the armour into the body mesh itself: push it out along its normals by the suit's fine relief PLUS raised masses at the shoulders, chest, spine, forearms and legs, so the dragon texture flows over real armour from every angle. Baked on the CPU, so it works on every GPU and still skins/animates.
  const gau = (x, m, s) => { const t = (x - m) / s; return Math.exp(-t * t); };
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1e-6))); return t * t * (3 - 2 * t); };
  function bulge3d(G, img, amp) {
    const pos = G.attributes.position, uvA = G.attributes.uvs; if (!uvA) return;
    if (!G.userData.base) { G.userData.base = pos.array.slice(); G.userData.bn = G.attributes.normal.array.slice(); }
    const base = G.userData.base, bn = G.userData.bn, H = heightMap(img), n = pos.count;
    let miny = 1e9, maxy = -1e9, maxax = 1e-3; for (let i = 0; i < n; i++) { const y = base[i * 3 + 1], ax = Math.abs(base[i * 3]); if (y < miny) miny = y; if (y > maxy) maxy = y; if (ax > maxax) maxax = ax; }
    const Hh = maxy - miny || 1;
    for (let i = 0; i < n; i++) {
      let u = uvA.getX(i), v = uvA.getY(i); u = u < 0 ? 0 : u > .999 ? .999 : u; v = v < 0 ? 0 : v > .999 ? .999 : v;
      const h = H[(((1 - v) * 128) | 0) * 128 + ((u * 128) | 0)] || 0;
      const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], fy = (y - miny) / Hh, fax = Math.abs(x) / maxax;
      let d = (h - .30) * amp;                                             // fine scale/plate relief
      d += gau(fy, .88, .065) * sstep(.46, .86, fax) * .11;                // shoulder pauldrons (sharper, more protruding)
      d += gau(fy, .72, .07) * sstep(.52, 0, fax) * sstep(0, .04, z) * .055;// upper chest plate (front, central)
      d += gau(fy, .60, .05) * sstep(.46, 0, fax) * sstep(0, .04, z) * .04; // lower abdominal plate (layered)
      d += gau(fy, .70, .11) * sstep(.5, 0, fax) * sstep(0, .04, -z) * .034;// spine ridge (back)
      d += gau(fy, .52, .1) * sstep(.58, .95, fax) * .045;                 // forearm gauntlets
      d += gau(fy, .34, .07) * sstep(.62, 0, fax) * .044;                  // thigh guards
      d += gau(fy, .15, .06) * sstep(.55, 0, fax) * .036;                  // shin greaves
      pos.setX(i, x + bn[i * 3] * d); pos.setY(i, y + bn[i * 3 + 1] * d); pos.setZ(i, z + bn[i * 3 + 2] * d);
    }
    pos.needsUpdate = true; G.computeVertexNormals();
  }
  function dress(F, q, K) {
    const id = q ? q.id : ''; if (F.wears === id) return; F.wears = id; const { suit: s, glove: gl } = cut(K.d, q), U = K.SU, set = (k, c) => k.value.copy(lin(c)); set(U.uA, s.a); set(U.uB, s.b); set(U.uC, s.c); set(K.BU.uB, dark(s.b)); set(K.BU.uC, s.c); for (const h of K.GU) { set(h.uB, gl.made ? gl.made.p : gl.c); set(h.uC, gl.c2); }
    U.uFoot.value = !q && K.foot ? 1 : 0; U.uHas.value = 0; U.uBul.value = 0; U.uRace.value = q && q.kind === 'outfit' ? 0 : 1; U.uGlow.value = q && q.glow || 0; if (U.uFront.value !== K.pt.front) { U.uFront.value.dispose(); U.uBack.value.dispose(); } const p = q && q.kind === 'race' ? patches(Object.assign({}, K.d, { suit: s, plain: 1 })) : K.pt; U.uFront.value = p.front; U.uBack.value = p.back;
    if (!q) return; const at = K.mesh.geometry.attributes.uvs; at.array.set(K.TS.up(SUITS.uv(q.kind), 2)); at.needsUpdate = true; const e = SUITS.pic(q); U.uPic.value = e.t; SUITS.when(e, () => { if (F.wears === id) { U.uHas.value = 1; U.uBul.value = q.kind === 'outfit' ? .05 : 0; if (q.kind === 'outfit' && K.d.dense) bulge3d(K.mesh.geometry, e.t.image, .06); } });
  }
  // A race boot: outlines stacked from sole to cuff.
  function bootGeo(k, s) {
    const K = [[0, .182, -.070, .040], [.006, .192, -.076, .046], [.020, .194, -.078, .0475], [.036, .184, -.077, .0465], [.052, .160, -.075, .044], [.066, .126, -.072, .0415], [.080, .096, -.069, .040], [.098, .076, -.066, .0395], [.120, .066, -.066, .0405], [.150, .064, -.070, .044], [.178, .066, -.074, .049]], n = 44, pos = [], idx = [], R = K.length;
    const ring = (y, f, b, w) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, c = Math.cos(a), q = Math.sin(a), z = c > 0 ? Math.pow(c, .82) * f : -Math.pow(-c, .9) * -b, t = clamp((z - b) / (f - b), 0, 1), low = sm(.09, .03, y), wd = w * (1 + low * (.10 * Math.sin(t * PI * 1.25 - .5) - .16 * sm(.8, 1, t))), x = Math.sign(q) * Math.pow(Math.abs(q), .85) * wd + s * low * .012 * Math.sin(t * PI); pos.push(x * k, y * Math.min(1, k + .04), z * k); } };
    pos.push(0, 0, .05 * k); K.forEach((q) => ring(...q)); for (let i = 0; i < n; i++) { idx.push(0, 1 + (i + 1) % n, 1 + i); for (let j = 0; j < R - 1; j++) { const a = 1 + j * n + i, b = 1 + j * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); } }
    const G = new X.BufferGeometry(); G.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); G.setIndex(idx); G.computeVertexNormals(); return G;
  }
  const eyeMat = (c) => shade({ key: 'eye', cc: .8, m: { envMapIntensity: .32 } }, {}, { uI: u('vec3', lin(c)), uGaze: u('vec3', new V3(0, 0, 1)) }, `vec3 d=normalize(vLp);float a=acos(clamp(dot(d,normalize(uGaze)),-1.,1.));vec3 w=vec3(.25,.215,.195)*(1.-.5*smoothstep(.5,1.15,a));float an=atan(d.y,d.x);w=mix(w,vec3(.55,.18,.14),smoothstep(.62,.9,vn(vec3(an*7.,a*5.,2.)))*.25*smoothstep(.5,1.,a));float fi=vn(vec3(an*16.,a*7.,1.));vec3 ir=mix(vec3(dot(uI,vec3(.33))),uI,.82)*(.22+.72*fi)*(1.15-1.0*smoothstep(.34,.50,a));vec3 c=mix(ir,w,smoothstep(.47,.52,a));c=mix(vec3(.004),c,smoothstep(.17,.20,a));c*=1.-.45*smoothstep(.10,.0,abs(a-.485));c*=.40+.60*smoothstep(.42,-.10,d.y);diffuseColor.rgb=c;rg=.16;`, 1);

  // Ponytail, bun and puff: strand-textured solids placed on the back of the head.
  function extraHair(d, J, G0, P, bp, hc) {
    const K = d.hair.kind; if (!/tail|bun|puff/.test(K)) return; const back = new V3(), crown = new V3(); let a = -1e9, b = -1e9;
    for (let i = 0; i < P.length / 3; i++) { const x = bp[i * 3], y = bp[i * 3 + 1], z = bp[i * 3 + 2]; if (Math.abs(x) < .08) { const u1 = -Math.pow(y - 7.75, 2) - (z > .4 ? 9 : 0), u2 = -Math.pow(y - 8.15, 2) - (z > .35 ? 9 : 0); if (u1 > a) { a = u1; back.set(0, P[i * 3 + 1], P[i * 3 + 2]); } if (u2 > b) { b = u2; crown.set(0, P[i * 3 + 1], P[i * 3 + 2]); } } }
    const strand = (key) => shade({ key: 'str' + key, m: { side: X.DoubleSide, envMapIntensity: .3 } }, {}, { uHairC: u('vec3', hc) }, 'float s=vn(vec3(vUv2.x*70.,vUv2.y*3.,1.)),f=vn(vec3(vUv2.x*190.,vUv2.y*5.,4.));if(f*.6+s*.4<vUv2.z)discard;diffuseColor.rgb=uHairC*(.4+1.5*s*f+.25*f);rg=.42;bh=(s+f)*.0011;', 1, 1);
    const add = (g1, m) => { const o = new X.Mesh(g1, m); o.castShadow = true; G0.add(o); return o; };
    if (K === 'tail') { const c = new X.CatmullRomCurve3([crown.clone().add(new V3(0, -.012, .006)), crown.clone().add(new V3(0, .006, -.045)), crown.clone().add(new V3(.004, -.06, -.085)), crown.clone().add(new V3(.012, -.17, -.075)), crown.clone().add(new V3(.02, -.27, -.05))]); for (let l = 0; l < 4; l++) add(taper(c, (t) => (.013 + .026 * Math.sin(Math.min(1, t * 1.25) * PI * .62)) * (1 - .75 * Math.pow(t, 5)) * (1 + l * .07), l * .13), strand('t')); const r = add(new X.TorusGeometry(.015, .006, 10, 24), new X.MeshStandardMaterial({ color: d.suit.c, roughness: .5 })); r.position.copy(crown).add(new V3(0, .001, -.016)); r.lookAt(crown.clone().add(new V3(0, .02, -1))); }
    if (K === 'bun') { const c = crown.clone().add(new V3(0, .022, -.030)); for (let l = 0; l < 4; l++) { const g1 = new X.TorusGeometry(.020, .0205 * (1 + l * .06), 20, 40); setT(g1, l * .13); const o = add(g1, strand('b')); o.position.copy(c); o.rotation.set(-.95, 0, l * .3); } }
    if (K === 'puff') { const g1 = new X.IcosahedronGeometry(1, 5), c = crown.clone().add(new V3(0, .050, -.038)), pos = g1.attributes.position, n = pos.count, bpp = new Float32Array(n * 3), idx = new Uint32Array(n); for (let i = 0; i < n; i++) { idx[i] = i; for (let k = 0; k < 3; k++) bpp[i * 3 + k] = pos.array[i * 3 + k] * .85 + 3; } const p2 = new Float32Array(n * 3), nn = new Float32Array(n * 3), ln = new Float32Array(n).fill(.030); for (let i = 0; i < n; i++) { const q = new V3().fromBufferAttribute(pos, i); nn.set([q.x, q.y, q.z], i * 3); p2.set([c.x + q.x * .056, c.y + q.y * .048, c.z + q.z * .052], i * 3); } G0.add(hairShells({ I: idx }, p2, nn, bpp, ln, hc, 'puff', 18)); const r = add(new X.TorusGeometry(.030, .006, 10, 28), new X.MeshStandardMaterial({ color: d.suit.a, roughness: .5 })); r.position.copy(crown).add(new V3(0, .008, -.008)); r.lookAt(c.clone().add(new V3(0, .06, -.05))); }
  }
  function setT(g1, t) { const uv = g1.attributes.uv, a = new Float32Array(uv.count * 3); for (let i = 0; i < uv.count; i++) a.set([uv.getY(i), uv.getX(i) * 4, t], i * 3); g1.setAttribute('uv2v', new X.BufferAttribute(a, 3)); }
  function taper(c, r, t) { const g1 = new X.TubeGeometry(c, 60, 1, 22), p = g1.attributes.position, q = new V3(); for (let i = 0; i <= 60; i++) { const k = i / 60; c.getPointAt(k, q); for (let j = 0; j <= 22; j++) { const o = i * 23 + j, R1 = r(k); p.setXYZ(o, q.x + (p.getX(o) - q.x) * R1, q.y + (p.getY(o) - q.y) * R1, q.z + (p.getZ(o) - q.z) * R1); } } const uv = g1.attributes.uv; setT(g1, t); const a = g1.attributes.uv2v; for (let i = 0; i < uv.count; i++) a.setXYZ(i, uv.getY(i), uv.getX(i) * 3, t + .5 * Math.pow(uv.getX(i), 6)); g1.computeVertexNormals(); return g1; }
  // `shade` with the object-space position (vLp) and, when asked, the strand coordinates (vUv2).
  { const base = shade; shade = function (o, at, U, code, lp, st) { if (!lp) return base(o, at, U, code); return base(Object.assign({}, o, { vh: (o.vh || '') + 'varying vec3 vLp;' + (st ? 'attribute vec3 uv2v;varying vec3 vUv2;' : ''), vs: (o.vs || '') + 'vLp=position;' + (st ? 'vUv2=uv2v;' : ''), fh: 'varying vec3 vLp;' + (st ? 'varying vec3 vUv2;' : '') + (o.fh || '') }), at, U, code); }; }

  // ------------------------------------------------------------------ helmets
  // Centred on the head, facing +z, about 25 cm wide. Every level adds real hardware as well as paint.
  const shellAt = (a, y) => { const q = shellGeo(0, a, a + .01, y, y + .01, 1, 1).attributes.position; return new V3(q.getX(0), q.getY(0), q.getZ(0)); };
  function shellGeo(grow, a0, a1, y0, y1, nu, nv) {
    const pos = [], idx = [], bpv = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = a0 + (a1 - a0) * i / nu, y = y0 + (y1 - y0) * j / nv, sa = Math.sin(a), ca = Math.cos(a), k = Math.sin(clamp(y, -1, 1) * PI / 2), cr = Math.cos(clamp(y, -1, 1) * PI / 2), r = Math.pow(cr, .80);
      const chin = sm(-.12, -.62, k) * Math.pow(Math.max(0, ca), 2.2), low = sm(-.15, -.9, k), X0 = .1235 * r * (1 - .06 * low), Zf = .150 * r + .030 * chin, Zb = .158 * r * (1 - .20 * low);
      let px = sa * X0 * (1 + .04 * Math.pow(Math.abs(sa * ca) * 2, 2)), pz = ca * (ca > 0 ? Zf : Zb), py = k * (k > 0 ? .138 : .150) + .012 * sm(.2, 1, -ca) * 0;
      const l = Math.hypot(px, py, pz) || 1; pos.push(px * (1 + grow / l), py * (1 + grow / l), pz * (1 + grow / l)); bpv.push(px, py, pz); if (i < nu && j < nv) { const o = j * (nu + 1) + i; idx.push(o, o + 1, o + nu + 1, o + 1, o + nu + 2, o + nu + 1); } }
    const G = new X.BufferGeometry(); G.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); G.setAttribute('bp', new X.Float32BufferAttribute(bpv, 3)); G.setIndex(idx); G.computeVertexNormals(); if (a1 - a0 > 6.2) { const N = G.attributes.normal; for (let j = 0; j <= nv; j++) { const p = j * (nu + 1), q = p + nu, v = new V3(N.getX(p) + N.getX(q), N.getY(p) + N.getY(q), N.getZ(p) + N.getZ(q)).normalize(); N.setXYZ(p, v.x, v.y, v.z); N.setXYZ(q, v.x, v.y, v.z); } } return G;
  }
  const PORT = 'float port(vec3 b){float az=atan(abs(b.x),b.z);float top=.050-.012*az*az,bot=-.034+.010*az*az;return max(max(b.y-top,bot-b.y)*1.,(az-1.38)*.10);}';
  function buildHelmet(d, lvl, shell, glow, lite) {                       // lite: seen from outside the car, through glass
    const S = d.suit, G0 = new X.Group(), base = shell != null ? shell : S.a, bC = S.b, cC = S.c, gl = col(glow || GLOW[0][1]);
    const add = (g1, m, x = 0, y = 0, z = 0) => { const o = new X.Mesh(g1, m); o.position.set(x, y, z); o.castShadow = true; G0.add(o); return o; };
    const carbon = new X.MeshPhysicalMaterial({ color: 0x0b0c0e, roughness: .35, metalness: .3, clearcoat: 1, envMapIntensity: .8 }), rub = new X.MeshStandardMaterial({ color: 0x060607, roughness: .9 });
    const art = [`k1=smoothstep(.0015,0.,abs(b.y-.080-.10*b.z)-.010);`, `k1=smoothstep(.0015,0.,abs(abs(b.x)-.030)-.012)*step(.05,b.y);k2=smoothstep(.002,0.,b.y+.045-.25*max(0.,-b.z))*1.;`, `float w=b.y-.045-.42*b.z-.10*abs(b.x);k2=smoothstep(.002,0.,w)*step(b.z,.06);k1=smoothstep(.0015,0.,abs(w)-.007)*step(b.z,.075);k1=max(k1,smoothstep(.0015,0.,abs(b.x)-.014)*step(.06,b.y));`, `float w=b.y-.030-.55*b.z-.18*abs(b.x)+.012*sin(b.z*70.);k2=smoothstep(.002,0.,w);k1=smoothstep(.0015,0.,abs(w+.012)-.005);k1=max(k1,smoothstep(.0015,0.,abs(w+.030)-.0025));cf=smoothstep(.002,0.,abs(b.x)-.034)*step(.05,b.y);nl=smoothstep(.0016,0.,abs(abs(b.x)-.037)-.0014)*step(.055,b.y);`][lvl];
    add(shellGeo(0, -PI, PI, -.72, 1, lite ? 40 : 96, lite ? 24 : 64), shade({ key: 'helm' + lvl, cc: 1, fh: PORT, m: { side: X.DoubleSide, envMapIntensity: .9 } }, { bp: 'vec3' }, { uA: u('vec3', lin(base)), uB: u('vec3', lin(bC)), uC: u('vec3', lin(cC)), uG: u('vec3', gl) }, `vec3 b=v_bp;float pt=port(b);if(pt<0.)discard;float k1=0.,k2=0.,cf=0.,nl=0.;${art}
vec3 c=mix(uA,uB,k2);c=mix(c,uC,k1);vec2 cc2=floor(vec2(b.x+b.y,b.z-b.y)*260.);float ck=mod(cc2.x+cc2.y,2.);c=mix(c,vec3(.012+.018*ck),cf);c=mix(c,vec3(.010),smoothstep(.009,.007,pt));float line=smoothstep(.0012,.0003,abs(pt-.013));c*=1.-.7*line;rg=.24+.03*vn(b*400.);mt=.15;em=uG*nl*2.2;
if(!gl_FrontFacing){c=vec3(.012);rg=.95;em=vec3(0.);}diffuseColor.rgb=c;`));
    // Visor: a tinted, mirrored shell a few millimetres proud of the opening.
    const tint = [0x1c232b, 0x142a3a, 0x2a2622, 0x0b1a24][lvl]; const vm = shade({ key: 'vis', cc: 1, fh: PORT, m: { transparent: true, side: X.FrontSide, envMapIntensity: 1.5, depthWrite: false } }, { bp: 'vec3' }, { uT: u('vec3', lin(tint)), uG: u('vec3', gl), uL: u('float', lvl) }, `vec3 b=v_bp;float pt=port(b);if(pt>.0055)discard;float fr=pow(1.-clamp(dot(normalize(vVp*-1.),normalize(vNormal)),0.,1.),2.);diffuseColor.rgb=uT+fr*mix(vec3(.05,.10,.18),uG*.35,.3+.2*uL);diffuseColor.a=clamp(.80+.2*fr,0.,1.);if(b.y>.036-.010*b.x*b.x*40.&&uL>.5)diffuseColor=vec4(uG*.05,1.);rg=.06;mt=.75;em=uG*smoothstep(.0011,.0,abs(b.y+.012-.02*b.x))*step(abs(abs(b.x)-.060),.022)*step(2.5,uL)*1.6;`); add(shellGeo(.0032, -1.55, 1.55, -.32, .48, lite ? 24 : 60, lite ? 8 : 18), vm).castShadow = false; if (lite) return G0;
    // Lower edge, chin vents, visor pivots
    { const pts = []; for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * PI, ca = Math.cos(a), sa = Math.sin(a), k = Math.sin(-.72 * PI / 2), r = Math.pow(Math.cos(.72 * PI / 2), .8), chin = Math.pow(Math.max(0, ca), 2.2) * sm(-.12, -.62, k), low = sm(-.15, -.9, k); pts.push(new V3(sa * .1235 * r * (1 - .06 * low) * (1 + .04 * Math.pow(Math.abs(sa * ca) * 2, 2)), k * .15, ca * (ca > 0 ? .15 * r + .03 * chin : .158 * r * (1 - .2 * low)))); } add(new X.TubeGeometry(new X.CatmullRomCurve3(pts, true), lite ? 28 : 96, .0055, lite ? 5 : 8, true), rub); }
    for (const s of [-1, 1]) { const p = add(new X.CylinderGeometry(.013, .015, .008, 28).rotateZ(PI / 2), lvl > 1 ? carbon : rub, s * .1235, .008, .022); p.rotation.y = s * -.1; add(new X.CylinderGeometry(.005, .005, .010, 16).rotateZ(PI / 2), new X.MeshStandardMaterial({ color: lvl === 3 ? gl : 0xb9bdc4, metalness: lvl === 3 ? 0 : 1, roughness: .3, emissive: lvl === 3 ? gl : 0 }), s * .1245, .008, .022); for (let i = 0; i < 3; i++) { const y = -.56 - i * .055, a = s * (.24 + i * .02), q = shellAt(a, y), v = add(new X.BoxGeometry(.026 - i * .003, .0042, .006), rub, q.x, q.y, q.z); v.lookAt(q.clone().multiplyScalar(2).setY(q.y - .02)); } }
    if (lvl >= 1) for (const s of [-1, 0, 1]) { const v = add(new X.BoxGeometry(.020, .008, .030), carbon, s * .036, .133 - Math.abs(s) * .008, .040); v.rotation.x = .28; }
    if (lvl >= 2) { const sh = new X.Shape(); [[-.085, 0], [-.060, .014], [0, .019], [.060, .014], [.085, 0], [.060, .002], [0, .007], [-.060, .002]].forEach((p, i) => i ? sh.lineTo(...p) : sh.moveTo(...p)); const w = add(new X.ExtrudeGeometry(sh, { depth: .052, bevelEnabled: true, bevelSize: .0015, bevelThickness: .0015, bevelSegments: 1 }), carbon, 0, .070, -.178); w.rotation.x = -.16; }
    if (lvl >= 3) for (const s of [-1, 1]) { const f = add(new X.BoxGeometry(.004, .020, .085), carbon, s * .062, .112, -.055); f.rotation.x = -.42; const l = add(new X.BoxGeometry(.0015, .003, .075), new X.MeshStandardMaterial({ color: 0, emissive: gl, emissiveIntensity: 2.4 }), s * .0645, .1215, -.055); l.rotation.x = -.42; }
    G0.userData.helm = 1; return G0;
  }

  // ------------------------------------------------------------------ hands for the cockpit
  const GLOVE = `
vec3 q=v_al;float tip=v_tip,back=-v_bn.z;vec3 c=uB;float cuff=smoothstep(-.012,-.016,q.x);float palm=smoothstep(.25,.6,v_pn);
c=mix(c,uC*.6,smoothstep(.0015,0.,abs(q.x-.030-.15*abs(q.y))-.0022)*(1.-palm)*step(tip,.05));c=mix(c,uC*.6,cuff*smoothstep(.0012,0.,abs(q.x+.026)-.0035));c=mix(c,uB*1.35+.006,palm*.8);
float seam=smoothstep(.0011,.0004,abs(q.x+.013));for(int i=0;i<3;i++){float y=-.017+.0185*float(i);seam=max(seam,smoothstep(.0011,.0004,abs(q.y-y))*step(.022,q.x)*step(q.x,.078)*step(tip,.02)*(1.-palm));}
float jn=exp(-pow((tip-1.)*7.,2.))+exp(-pow((tip-2.)*7.,2.));float pad=(1.-palm)*smoothstep(.25,.0,abs(tip-.45)-.16)*step(.12,tip);c=mix(c,uB*1.7+.010,pad*.75);
float wv=sin(q.x*3600.)*sin(q.y*3600.);bh=wv*.00001+vn(q*900.)*.00005+fbm(q*150.)*.0009*(.4+jn)-seam*.0006+pad*.0010+palm*.00006*sin(q.x*2600.)*sin(q.y*2600.);rg=mix(.80,.62,palm);c*=(.82+.34*fbm(q*90.))*(1.-.5*seam)*(1.-.22*jn);`;
  const BARE = `
float cut=1.12+.05*sin(q.y*160.);float sk=smoothstep(cut,cut+.03,tip);vec3 s=uSkin*(.90+.20*fbm(q*120.));s=mix(s,s*vec3(1.12,.74,.68),jn*.55*(1.-palm));s=mix(s,s*vec3(1.10,.92,.88)+.02,palm*.5);float cr=0.;cr=max(cr,exp(-pow((tip-2.)*22.,2.)))*(1.-palm);s*=1.-.35*cr*vn(q*vec3(900.,300.,900.));
float nail=smoothstep(2.50,2.56,tip)*smoothstep(3.05,2.98,tip)*smoothstep(.55,.75,-v_pn);s=mix(s,mix(uSkin,vec3(.80,.60,.55),.55),nail*.85);s=mix(s,vec3(.78,.72,.66),nail*smoothstep(2.90,2.96,tip)*.7);
c=mix(c,s,sk);float hem=smoothstep(.05,.0,abs(tip-cut+.03)-.03);c=mix(c,uC*.8,hem*.7);rg=mix(rg,mix(.52,.22,nail),sk);bh=mix(bh,(vn(q*1500.)*.00010+vn(q*420.)*.00022)*(1.-nail)-cr*.0003,sk);`;
  // Over the glove of an outfit: a plate or a pad on every bone of the fingers, three across the back of the hand, one round the wrist.
  const MADE = `
float bck=smoothstep(.20,-.25,v_pn),onh=step(tip,.06),hx=(q.x-.012+.16*abs(q.y+.002))/.0225,hf=fract(hx),ff=fract(tip);
float hl=step(0.,hx)*step(hx,3.4),fl=step(.10,tip);float pl=mix(fl*smoothstep(.05,.11,ff)*smoothstep(.985,.93,ff),hl*smoothstep(.0,.07,hf)*smoothstep(1.,.94,hf),onh)*bck;
float ed=mix(fl*smoothstep(.83,.86,ff),hl*smoothstep(.86,.89,hf),onh)*pl;float cp=smoothstep(-.013,-.0155,q.x);pl=max(pl,cp);ed=max(ed,cp*smoothstep(.0030,.0022,abs(q.x+.017)));
float gap=(1.-pl)*bck*max(fl,hl);float dirt=smoothstep(.30,.72,fbm(q*75.+3.)),rim=mix(fl*(smoothstep(.30,.08,ff)+.6*smoothstep(.70,.95,ff)),smoothstep(.35,.05,hf),onh);vec3 pc=uP*mix(uK.x>.5?.78:.66,.30,clamp(dirt*.75+rim*.55,0.,1.));pc=mix(pc,uT*(.85-.40*dirt),ed*uK.w);float scr=smoothstep(.60,.72,vn(q*vec3(260.,1900.,700.)));pc=mix(pc,uP*1.15,scr*.45*(1.-rim));
c=mix(uB*(.80+.35*fbm(q*90.)),pc,pl);c*=1.-.55*gap;rg=mix(.82,uK.y+.30*dirt-.10*scr*uK.x,pl);mt=uK.x*pl;
bh=mix(bh,.0010*pl+.0005*ed+pl*(vn(q*700.)*.00005+fbm(q*130.)*.0004*(1.-uK.x)),max(pl,gap));
float ln=gap*step(.4,1.-pl)*(1.-cp);em+=uT*uK.z*ln;c=mix(c,uT,min(1.,uK.z)*ln*.6);`;
  const KIND = { plate: [.85, .30, 0, .9], shell: [.15, .42, 0, .75], pad: [0, .74, 0, .5], neon: [.35, .36, 1.3, 0] };
  /** What the shader needs for them: more uniforms, more code. Nothing for the gloves of the cast and of the race suits. */
  const made = (gl) => gl.made ? { U: { uP: u('vec3', lin(gl.made.p)), uT: u('vec3', lin(gl.made.t)), uK: u('vec4', new X.Vector4(...KIND[gl.made.k])) }, code: MADE, key: 'M', env: KIND[gl.made.k][0] > .5 ? 1.1 : .5 } : { U: {}, code: '', key: '', env: .4 };
  /** How far a plate stands off the glove, for a point of the hand: along (q, across y), on finger bone t, facing pn (1 is the palm). */
  const proud = (gl, q, y, t, pn) => { if (!gl.made) return 0; const hx = (q - .012 + .16 * Math.abs(y + .002)) / .0225, f = t > .06 ? t % 1 : hx % 1; return (t > .06 || hx > 0 && hx < 3.4 ? sm(.02, .20, f) * (1 - sm(.93, 1, f)) * sm(.1, -.4, pn) : 0) * (gl.made.k === 'pad' ? .0010 : .0017); };
  const hands = {};
  function gripHand(id) {
    const d0 = of(id), q = worn(), d = Object.assign({}, d0, cut(d0, q)), key = d.id + (q ? q.id : ''); if (hands[key]) return hands[key];
    const sex = /nova|yuki|zuri/.test(id) ? 'female' : 'male', T = topo('grip', 1), I = IDX.parts.grip, Gd = IDX.grip[sex], P = T.up(vec(Gd.v, 90000)), al = T.up(vec(I.along, 10000)), tip = T.up(vec(I.tip, 8000), 1), n = P.length / 3; for (let i = 0; i < al.length; i++) al[i] *= .1;
    const g0 = mesh(T, T.up(vec(I.base, 14000))), bn = g0.attributes.normal.array.slice(), gA = mesh(T, al.slice()), an = gA.attributes.normal.array, pn = new Float32Array(n); // along-axes normal: z is the palm side
    for (let i = 0; i < n; i++) pn[i] = an[i * 3 + 2];
    // The axes may be mirrored; the palm side must point the way fingers curl (+p).
    { let s = 0; for (let i = 0; i < n; i++) s += pn[i] * al[i * 3 + 2]; if (s < 0) for (let i = 0; i < n; i++) pn[i] *= -1; }
    const g1 = mesh(T, P); const N = g1.attributes.normal.array; // cloth thickness, looser at the cuff
    for (let i = 0; i < n; i++) { const cut = d.glove.full ? 9 : 1.15, q = al[i * 3], t = tip[i], k = (t < cut ? .0011 : 0) + .0030 * sm(-.010, -.030, q) + .0010 * Math.sin(q * 420 + al[i * 3 + 1] * 60) * sm(.004, -.012, q) + proud(d.glove, q, al[i * 3 + 1], t, pn[i]); for (let c = 0; c < 3; c++) P[i * 3 + c] += N[i * 3 + c] * k; }
    // The wrist drops from the wheel's plane down to the forearm.
    for (let i = 0; i < n; i++) { const w = sm(.016, -.026, al[i * 3]); if (!w) continue; const f = -.72 * w, c = Math.cos(f), q = Math.sin(f), y = P[i * 3 + 1] - Gd.wrist[1], z = P[i * 3 + 2] - Gd.wrist[2] - .012; P[i * 3 + 1] = Gd.wrist[1] + y * c - z * q; P[i * 3 + 2] = Gd.wrist[2] + .012 + y * q + z * c; }
    const geo = mesh(T, P, { al: [al, 3], tip: [tip, 1], pn: [pn, 1], bn: [bn, 3] });
    const M = made(d.glove), mat = shade({ key: 'grip' + (d.glove.full ? 1 : 0) + M.key, m: { side: X.DoubleSide, envMapIntensity: M.env }, post: d.glove.full ? '' : SKINPOST }, { al: 'vec3', tip: 'float', pn: 'float', bn: 'vec3' }, Object.assign({ uB: u('vec3', lin(d.glove.c)), uC: u('vec3', lin(d.glove.c2)), uSkin: u('vec3', lin(d.skin)) }, M.U), GLOVE + (d.glove.full ? '' : BARE) + M.code + 'diffuseColor.rgb=c;');
    return hands[key] = { geo, mat, wrist: new V3(...Gd.wrist), d };
  }

  /** One hand with the weights of its finger bones, for game/src/grip.js: {geo, mat, J (joints), palm (points of the palm), size}. */
  const palms = {};
  function palm(id, side) {
    const d0 = of(id), q = worn(), d = Object.assign({}, d0, cut(d0, q)), key = d.id + (q ? q.id : '') + side; if (palms[key]) return palms[key];
    const I = IDX.hand, sex = /nova|yuki|zuri/.test(id) ? 'female' : 'male', s = side === 'L' ? 1 : -1, T = topo('grip', 1), n = T.n, n0 = IDX.parts.grip.n, P = T.up(vec(I[sex].v, 120000)), al = T.up(vec(IDX.parts.grip.along, 10000)), tip = T.up(vec(IDX.parts.grip.tip, 8000), 1);
    const b0 = new Uint8Array(buf(), I.bone[0], I.bone[1]), w0 = new Uint8Array(buf(), I.weight[0], I.weight[1]), W = new Float32Array(n0 * 16); for (let i = 0; i < b0.length; i++) W[(i >> 2) * 16 + b0[i]] += w0[i] / 255; const A = T.up(W, 16, true), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { let t = 0; for (let k = 0; k < 4; k++) { let m = 0, v = -1; for (let j = 0; j < 16; j++) if (A[i * 16 + j] > v) { v = A[i * 16 + j]; m = j; } si[i * 4 + k] = m; sw[i * 4 + k] = Math.max(0, v); t += Math.max(0, v); A[i * 16 + m] = -1; } for (let k = 0; k < 4; k++) sw[i * 4 + k] /= t || 1; }
    for (let i = 0; i < n; i++) { P[i * 3 + 1] *= s; for (let c = 0; c < 3; c++) al[i * 3 + c] *= .1; } const TT = s < 0 ? T : Object.assign({}, T, { I: T.I.slice().map((q, i, a) => i % 3 ? a[i - i % 3 + 3 - i % 3] : q) });
    const g0 = mesh(TT, P.slice()), N = g0.attributes.normal.array; let out = 0; for (let i = 0; i < n; i++) if (tip[i] < .02 && al[i * 3] > .03 && al[i * 3 + 2] > .012) out += N[i * 3 + 2]; const f = out < 0 ? -1 : 1, bn = new Float32Array(n * 3), pn = new Float32Array(n), pal = [];
    for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) N[i * 3 + c] *= f; bn[i * 3] = N[i * 3]; bn[i * 3 + 1] = N[i * 3 + 1]; bn[i * 3 + 2] = -N[i * 3 + 2]; pn[i] = N[i * 3 + 2]; const cf = sm(-.012, -.034, al[i * 3]), k = .0012 + proud(d.glove, al[i * 3], al[i * 3 + 1], tip[i], pn[i]); for (let c = 0; c < 3; c++) P[i * 3 + c] += N[i * 3 + c] * k; P[i * 3 + 1] *= 1 - .24 * cf; P[i * 3 + 2] = (P[i * 3 + 2] - .006) * (1 - .24 * cf) + .006; P[i * 3] = Math.max(P[i * 3], -.022 + P[i * 3] * .1); }
    for (let i = 0; i < n0; i++) if (tip[i] < .1 && P[i * 3] > .034 && P[i * 3] < .108 && N[i * 3 + 2] > .55) pal.push([P[i * 3], P[i * 3 + 1] * s, P[i * 3 + 2]]);
    const geo = mesh(TT, P, { al: [al, 3], tip: [tip, 1], pn: [pn, 1], bn: [bn, 3] }); geo.setAttribute('skinIndex', new X.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new X.BufferAttribute(sw, 4)); if (f < 0) for (let i = 0; i < n * 3; i++) geo.attributes.normal.array[i] *= -1;
    const M = made(d.glove), open = !!q && !d.glove.full, mat = shade({ key: 'grip1' + (open ? 'o' : '') + M.key, m: { side: X.DoubleSide, envMapIntensity: M.env }, post: '' }, { al: 'vec3', tip: 'float', pn: 'float', bn: 'vec3' }, Object.assign({ uB: u('vec3', lin(d.glove.c)), uC: u('vec3', lin(d.glove.c2)), uSkin: u('vec3', lin(d.skin)) }, M.U), GLOVE + (open ? BARE : '') + M.code + 'diffuseColor.rgb=c;'); mat.skinning = true;
    return palms[key] = { geo, mat, J: I[sex].j, palm: pal, size: Math.hypot(...I[sex].j[2][0]), d };
  }

  window.DRIVERS = { palm, CAST, HELM, GLOW, SHELL, me, of, perk, save, figure, buildHelmet, gripHand, shade: (...a) => shade(...a), u, lin, lum, NOISE, texOf, sm, get dressed() { return me.sel + '/' + (worn() ? worn().id : ''); }, get cur() { return of(me.sel); }, get level() { return me.lvl; }, get glow() { return GLOW[me.glow][1]; }, get shell() { return SHELL[me.shell][1]; } };
})();
