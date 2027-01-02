// The drivers' real heads: photographed skin, and hair, brows and lashes made of strands. They are fetched after the game has
// opened (people.bin) and per driver (the pictures); until then DRIVERS draws the plain head it always had.
// Who has a style in locks.js wears hair grown there instead of the set.
// Made by tools/drivers/real.py from MakeHuman's CC0 core assets. Exposes window.PEOPLE {get, on, head}.
(() => {
  if (typeof THREE === 'undefined' || !window.DRV || !DRV.people || !window.ASSETS) return;
  const X = THREE, V = DRV.people, more = {}, tex = {}, ld = new X.TextureLoader(); let bin = null, asked = null;
  const get = () => asked = asked || ASSETS.get('people').then((b) => { bin = b; return true; }).catch(() => { asked = null; return false; });
  const u16 = (r, b) => new Uint16Array(b, r[0], r[1]), uv = (r, b) => { const a = u16(r, b), o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] / 65535; return o; };
  /** A picture, fetched once. has: a number for the shader that goes from 0 to 1 when it is there. */
  function pic(n) {
    if (tex[n]) return tex[n]; const has = { t: 'float', value: 0 }, t = ld.load(more[n] || V.tex[n], () => { has.value = 1; }, undefined, () => { delete tex[n]; }); t.encoding = X.LinearEncoding; t.anisotropy = 4; return tex[n] = { t, has };
  }
  /** One look for vertices that share a place, so a cut in the picture never shows as an edge in the light. */
  function smooth(G) {
    G.computeVertexNormals(); const p = G.attributes.position.array, n = G.attributes.normal.array, M = new Map();
    for (let i = 0; i < p.length; i += 3) { const k = Math.round(p[i] * 16000) * 4294967296 + (Math.round(p[i + 1] * 16000) & 65535) * 65536 + (Math.round(p[i + 2] * 16000) & 65535), q = M.get(k); if (q) { q[0] += n[i]; q[1] += n[i + 1]; q[2] += n[i + 2]; q[3].push(i); } else M.set(k, [n[i], n[i + 1], n[i + 2], [i]]); }
    for (const [x, y, z, L] of M.values()) if (L.length > 1) { const l = Math.hypot(x, y, z) || 1; for (const i of L) { n[i] = x / l; n[i + 1] = y / l; n[i + 2] = z / l; } }
  }
  function piece(e, b) { const G = new X.BufferGeometry(), a = new Int16Array(b, e.p[0], e.p[1]), p = new Float32Array(a.length); for (let i = 0; i < a.length; i++) p[i] = a[i] / 16000; G.setAttribute('position', new X.BufferAttribute(p, 3)); G.setAttribute('suv', new X.BufferAttribute(uv(e.uv, b), 2)); G.setIndex(new X.BufferAttribute(u16(e.f, b), 1)); smooth(G); return G; }

  const SKIN = `
vec3 b=v_bp;float ax=abs(b.x),front=smoothstep(.75,1.,b.z);vec3 tx=texture2D(uMap,v_suv).rgb;tx=pow(tx,vec3(2.2));float nk=1.-smoothstep(.0005,.002,v_suv.x);tx=mix(tx,uFlat*(.93+.14*fbm(b*9.)),nk);vec3 c=mix(uSkin,tx*uTint,uHas);
if(b.z<-.10&&b.y<5.98)discard;                            /* under the collar behind: it came out through the suit */
float n2=vn(b*34.),n3=vn(b*96.),n4=vn(b*210.),lu=dot(tx,vec3(.3,.59,.11))/max(uLum,.001);
float lx=clamp(ax/.272,0.,1.),yu=6.612+.082*pow(1.-lx*lx,.9)-.016*exp(-pow(ax*22.,2.)),yl=6.612-.118*sqrt(1.-lx*lx);
float lip=smoothstep(-.012,.010,yu-b.y)*smoothstep(-.012,.010,b.y-yl)*step(ax,.275)*front;c=mix(c,uLip*(.8+.4*lu),lip*.34);
c*=1.-.5*exp(-pow((b.y-6.612)*60.,2.))*step(ax,.26)*front;
vec2 ey=vec2(ax-.315,b.y-7.29);{float lo=min(tx.r,min(tx.g,tx.b))/max(.001,max(tx.r,max(tx.g,tx.b)));c=mix(c,uSkin*vec3(.80,.62,.56),smoothstep(1.,.75,length(ey*vec2(4.,6.5)))*smoothstep(.07,.20,lo-min(uSkin.r,min(uSkin.g,uSkin.b))/max(.001,max(uSkin.r,max(uSkin.g,uSkin.b))))*front*uHas);}      /* the photograph's own eye white, pulled over the lid */
float er=length(ey*vec2(1.,1.9));c*=1.-.22*exp(-pow(max(0.,er-.12)*9.,2.))*front;
c*=1.-.6*smoothstep(1.,.35,length(vec2(ax-.075,b.y-6.872)*vec2(18.,34.)))*front;
if(uStub>0.){float jl=mix(6.78,7.12,smoothstep(.28,.74,ax)),bd=smoothstep(jl+.07,jl-.14,b.y)*smoothstep(5.90,6.3,b.y)*smoothstep(-.1,.45,b.z);bd=max(bd,smoothstep(.32,.22,ax)*smoothstep(6.67,6.73,b.y)*smoothstep(6.87,6.79,b.y)*front)*(1.-lip);c=mix(c,mix(c*.6,uHairC,.4),bd*uStub*(.35+.55*smoothstep(.45,.7,n4)));}
float sc=smoothstep(-.20,.06,v_hm+(vn(b*26.)-.5)*.03+(vn(vec3(b.x*80.,b.y*6.,b.z*6.))-.5)*.20);c=mix(c,uHairC*(.35+.65*lu)*(uScalp>.95?mix(1.,.22,smoothstep(7.8,8.05,b.y)):1.),sc*uScalp);
float fair=dot(c,vec3(.3,.59,.11)),hot=exp(-dot(vec2(ax-.42,b.y-6.95)*vec2(4.6,5.),vec2(ax-.42,b.y-6.95)*vec2(4.6,5.)))*front+exp(-dot(vec2(ax,b.y-6.93)*vec2(8.,8.),vec2(ax,b.y-6.93)*vec2(8.,8.)))*front+smoothstep(.76,.86,ax)*step(6.75,b.y)*step(b.y,7.5);
// Living skin: never paper white, redder where blood is near, uneven in small patches, with pores that fade before they flicker.
c*=mix(1.,.66,smoothstep(.10,.42,fair)*(1.-sc*uScalp));c=max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,mix(.92,1.10,smoothstep(.05,.25,fair))),0.);c*=mix(vec3(1.),vec3(1.10,.86,.82),clamp(hot,0.,1.)*mix(.25,.38,smoothstep(.05,.25,fair))*(1.-lip));c*=mix(vec3(.95,.93,.93),vec3(1.05,1.04,1.02),vn(b*13.));
float far=length(fwidth(b)),fine=1.-smoothstep(.0022,.0065,far);vec3 pb=b*vec3(150.,150.,120.),pc=floor(pb);float pore=0.;for(int i=0;i<2;i++){vec3 o=vec3(float(i)*.5);vec3 f=fract(pb+o)-.5-(vec3(h31(floor(pb+o)),h31(floor(pb+o)+7.),h31(floor(pb+o)+13.))-.5)*.5;pore=max(pore,smoothstep(.30,.05,length(f)));}pore*=fine*(1.-sc*uScalp)*(1.-lip);c*=1.-.035*pore;
diffuseColor.rgb=c;float oil=exp(-pow(ax*3.6,2.))*front*smoothstep(6.6,6.9,b.y);
rg=.56+.10*n2-.13*oil-.16*lip+.25*sc;bh=((n3*.5+n4*.35)*(1.-.5*lip)+lu*.9)*.00011-pore*.000028+lip*vn(b*vec3(120.,18.,40.))*.00012*fine;ao=.72+.28*smoothstep(5.75,6.35,b.y+max(0.,-b.z)*.6);float gap=exp(-pow((b.y-6.612)*70.,2.))*step(ax,.25)*front;ao*=1.-.85*gap;rg=mix(rg,1.,gap);`;
  // Light goes into skin and comes out again beside where it went in: red just past the edge of the shadow, and through the thin rim of the ears.
  const POST = `
#if NUM_DIR_LIGHTS > 0
{vec3 L0=directionalLights[0].direction;float nl=dot(normal,L0),edge=smoothstep(-.42,.02,nl)*(1.-smoothstep(.04,.46,nl)),thru=pow(clamp(dot(normalize(vViewPosition),-L0),0.,1.),2.)*smoothstep(.76,.88,abs(v_bp.x))*step(6.7,v_bp.y);outgoingLight+=diffuseColor.rgb*directionalLights[0].color*(edge*vec3(.095,.026,.015)+thru*vec3(.45,.07,.03))*.6;}
#endif
float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.5);outgoingLight+=diffuseColor.rgb*vec3(.55,.20,.12)*fr*.25*(.3+outgoingLight);`;
  const STRAND = 'vec4 t=texture2D(uMap,v_suv);if(uHas<.5)discard;float a=clamp(t.a*uFull,0.,1.);if(uSoft>.5?(a<.04||a>=uCut):a<uCut)discard;vec3 tx=pow(t.rgb,vec3(2.2));float l=dot(tx,vec3(.3,.59,.11))/uLum;diffuseColor.rgb=mix(tx*uGain,uHairC*(.25+.75*min(l,3.2)),uDye);diffuseColor.a=uSoft>.5?a/min(uCut,1.):1.;rg=uRough;bh=min(l,2.)*uBump;';
  const LUM = { 'short01': .012, 'ponytail01': .10, 'bob01': .010, 'short02': .055, 'braid01': .010, 'long01': .045, 'short03': .07, 'short04': .012, 'afro01': .006, bob02: .33, brow: .012 };
  const rnd = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  /** A beard: single tapered strands, thick where the mask is full and thinning out towards its edge. */
  function beard(r, mask, long, many, hc, shade, u) {
    const { P, N, bp, T } = r, R = rnd(7), I = T.I, sum = [], tri = []; let S = 0;
    const V3 = (a, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];
    for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], m = (mask(...V3(bp, a)) + mask(...V3(bp, b)) + mask(...V3(bp, c))) / 3; if (m < .01) continue; const p = V3(P, a), q = V3(P, b), s = V3(P, c), e = q.map((x, k) => x - p[k]), f = s.map((x, k) => x - p[k]), A = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]); S += A * m * m; sum.push(S); tri.push(i); }
    const K = 4, pos = new Float32Array(many * (K * 2 - 1) * 3), nor = new Float32Array(pos.length), sh = new Float32Array(many * (K * 2 - 1)), idx = []; let v = 0;
    for (let n = 0; n < many; n++) {
      const w = R() * S; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (sum[m] < w) lo = m + 1; else hi = m; } const i = tri[lo]; let a = R(), b = R(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const g = 1 - a - b, at = (A, k) => A[I[i] * 3 + k] * g + A[I[i + 1] * 3 + k] * a + A[I[i + 2] * 3 + k] * b;
      const p = [0, 1, 2].map((k) => at(P, k)), q = [0, 1, 2].map((k) => at(N, k)), B = [0, 1, 2].map((k) => at(bp, k)), m = mask(...B), L = long * (.3 + .7 * m) * (.45 + .7 * R()), tip = B[2] > .9 && B[1] > 6.6 ? .55 : 1;
      let d = [q[0] * .8 + (R() - .5) * .7 + (tip < 1 ? Math.sign(B[0]) * .7 : 0), q[1] * .8 - .55 + (R() - .5) * .5, q[2] * .8 + (R() - .5) * .7]; const s0 = v, tone = .55 + .9 * R(), wd = .0002 + .00014 * R();
      for (let k = 0; k < K; k++) { const l = Math.hypot(...d) || 1; d = d.map((x) => x / l); let sx = d[1] * q[2] - d[2] * q[1], sy = d[2] * q[0] - d[0] * q[2], sz = d[0] * q[1] - d[1] * q[0]; const sl = Math.hypot(sx, sy, sz) || 1, h = wd * (1 - k / (K - 1)); sx *= h / sl; sy *= h / sl; sz *= h / sl; for (const e of k < K - 1 ? [-1, 1] : [0]) { pos.set([p[0] + sx * e, p[1] + sy * e, p[2] + sz * e], v * 3); nor.set([q[0] * .7, q[1] * .7 + .5, q[2] * .7], v * 3); sh[v++] = tone * (.6 + .4 * k / K); } for (let c = 0; c < 3; c++) p[c] += d[c] * L * tip / (K - 1); d[1] -= .45; for (let c = 0; c < 3; c++) d[c] -= q[c] * .22; }
      for (let k = 0; k < K - 2; k++) idx.push(s0 + k * 2, s0 + k * 2 + 1, s0 + k * 2 + 2, s0 + k * 2 + 1, s0 + k * 2 + 3, s0 + k * 2 + 2); idx.push(s0 + K * 2 - 4, s0 + K * 2 - 3, s0 + K * 2 - 2);
    }
    const G = new X.BufferGeometry(); G.setAttribute('position', new X.BufferAttribute(pos, 3)); G.setAttribute('normal', new X.BufferAttribute(nor, 3)); G.setAttribute('sh', new X.BufferAttribute(sh, 1)); G.setIndex(idx); return new X.Mesh(G, shade({ key: 'beard3', post: 'outgoingLight=min(outgoingLight,diffuseColor.rgb*1.5+vec3(.010));', m: { side: X.DoubleSide, envMapIntensity: .15 } }, { sh: 'float' }, { uHairC: u('vec3', hc) }, 'diffuseColor.rgb=(uHairC*1.9+vec3(.006,.0056,.0052))*v_sh;rg=.62;'));
  }

  /**
   * Builds the head of one driver into `into`. h: what DRIVERS lends (shade, u, lin, topo, subdiv, mesh, vec, IDX, hairLine).
   * d: the cast entry with any changes; P: the head's points; levels: how fine. False when the data is not here yet.
   */
  function head(d, C, levels, into, h) {
    const E = more.cast && more.cast[d.real] || V.cast[d.real || d.id], b = more.cast && more.cast[d.real] ? more.bin : bin; if (!bin || !E) return null; const { shade, u, lin, IDX } = h, own = V.cast[d.id];
    const T = h.topo('head', levels), P = T.up(h.vec(C.head, 16000)), bp = T.up(h.vec(IDX.parts.head.base, 3500)), G0 = h.mesh(T, P, {}), N = G0.attributes.normal.array;
    let F = u16(V.uv.f, bin), n = V.uv.n, W = uv(V.uv.uv, bin); for (let i = 0; i < levels; i++) { const s = h.subdiv(F, n); W = s.apply(W, 2, true); F = s.F; n = s.n; }
    const at = new Map(), list = [], idx = new Uint32Array(F.length / 4 * 6), c = [0, 0, 0, 0]; for (let q = 0, j = 0; q < F.length; q += 4) { for (let k = 0; k < 4; k++) { const key = T.F[q + k] * n + F[q + k]; let i = at.get(key); if (i === undefined) { i = list.length / 2; at.set(key, i); list.push(T.F[q + k], F[q + k]); } c[k] = i; } idx[j++] = c[0]; idx[j++] = c[1]; idx[j++] = c[2]; idx[j++] = c[0]; idx[j++] = c[2]; idx[j++] = c[3]; }
    const m = list.length / 2, G = new X.BufferGeometry(), A = { position: new Float32Array(m * 3), normal: new Float32Array(m * 3), bp: new Float32Array(m * 3), suv: new Float32Array(m * 2), hm: new Float32Array(m) };
    for (let i = 0; i < m; i++) { const p = list[i * 2] * 3, w = list[i * 2 + 1] * 2; for (let k = 0; k < 3; k++) { A.position[i * 3 + k] = P[p + k]; A.normal[i * 3 + k] = N[p + k]; A.bp[i * 3 + k] = bp[p + k]; } A.suv[i * 2] = W[w]; A.suv[i * 2 + 1] = 1 - W[w + 1]; A.hm[i] = h.hairLine(bp[p], bp[p + 1], bp[p + 2]); }
    for (const k in A) G.setAttribute(k, new X.BufferAttribute(A[k], A[k].length / m)); G.setIndex(new X.BufferAttribute(idx, 1)); G0.dispose();
    const sk = pic('skin-' + (d.skinOf || d.id)), tone = V.cast[d.skinOf || d.id].tone, s = lin(d.skin), hc = lin(d.hair.c), add = (g, mat, sh, z) => { const o = new X.Mesh(g, mat); o.castShadow = sh; o.receiveShadow = true; o.renderOrder = z || 0; into.add(o); return o; };
    add(G, shade({ key: 'skin2', face: 1, m: { side: X.DoubleSide, envMapIntensity: .38 }, post: POST }, { bp: 'vec3', hm: 'float', suv: 'vec2' }, { uMap: { t: 'sampler2D', value: sk.t }, uHas: sk.has, uSkin: u('vec3', s), uFlat: u('vec3', new X.Color(...V.cast[d.skinOf || d.id].flat)), uTint: u('vec3', new X.Color(s.r / tone[0], s.g / tone[1], s.b / tone[2]).lerp(new X.Color(1, 1, 1), d.tint == null ? .35 : 1 - d.tint)), uLum: u('float', tone[0] * .3 + tone[1] * .59 + tone[2] * .11), uLip: u('vec3', lin(d.lip)), uHairC: u('vec3', hc), uStub: u('float', Math.max(d.stub, d.beard ? .75 : 0)), uScalp: u('float', d.scalp == null ? window.LOCKS && !d.real && (LOCKS.STYLES[d.id] || {}).n ? 1 : E.hair ? .9 : 0 : d.scalp) }, SKIN), true);
    const strands = (e, n, o) => { const p = pic(n), g = piece(e, b), k = n.replace('hair-', ''); for (const soft of o.fine ? [1] : [0, 1]) add(g, shade({ key: 'strand' + soft + (o.matt ? 'm' : ''), post: o.matt ? 'outgoingLight=min(outgoingLight,diffuseColor.rgb*1.6);' : '', m: { side: X.DoubleSide, envMapIntensity: o.env, transparent: !!soft, depthWrite: !soft } }, { suv: 'vec2' }, { uMap: { t: 'sampler2D', value: p.t }, uHas: p.has, uSoft: u('float', soft), uCut: u('float', o.fine ? 9 : .62), uFull: u('float', o.full || 1), uDye: u('float', o.dye), uGain: u('float', o.gain || 1), uHairC: u('vec3', o.c), uLum: u('float', LUM[k] || .03), uRough: u('float', o.rough), uBump: u('float', o.fine ? 0 : .00002) }, STRAND), !soft && o.shadow, soft + (o.z || 0)); };
    const own2 = window.LOCKS && !d.real && LOCKS.grow(d.id, { P, N, bp, T }, hc, h, levels < 1); if (own2) into.add(...own2);
    else if (E.hair) strands(E.hair, 'hair-' + E.hair.t, { c: hc, dye: d.dye == null ? 1 : d.dye, gain: d.gain, rough: d.gloss || .66, env: .13, shadow: true, full: 1.15, z: 2 });
    strands(E.brow, 'brow', { c: lin(d.browC || d.hair.c), dye: 1, rough: .9, env: .04, matt: 1, fine: 1, full: .8 * (d.brow || 1) }); strands(E.lash, 'brow', { c: new X.Color(.006, .005, .005), dye: 1, rough: .9, env: 0, matt: 1, fine: 1, full: d.beard || d.stub > .1 ? .6 : .85 });
    return { P, bp, N, T, hc };
  }
  window.PEOPLE = { get, head, beard, more, get on() { return !!bin; }, /** Every picture asked for so far is there. */ get ready() { return Object.values(tex).every((q) => q.has.value); }, pics: (id) => { const e = V.cast[id]; return ['skin-' + id, 'brow'].concat(e.hair && !(window.LOCKS && LOCKS.STYLES[id]) ? 'hair-' + e.hair.t : []).map(pic); }, rest(id) { const e = V.cast[id]; for (const k of ['skin-' + id].concat(e && e.hair ? 'hair-' + e.hair.t : [])) if (tex[k] && tex[k].has.value) tex[k].t.dispose(); } };
})();
