// The Rift Gates and the lifts of Riftfall, as they look: a tear in the air between two arms of steel, one colour for each
// pair, and platforms that climb a mast up to a roof. What they do is in shared/riftsim.js.
(() => {
  const X = THREE, HUE = ['#2fa8ff', '#ff8a1f', '#ff3f9e'], PI = Math.PI;
  const VS = 'varying vec2 vU;varying vec3 vP;\n#include <common>\n#include <logdepthbuf_pars_vertex>\nvoid main(){vU=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}';
  // The tear: a ragged edge that burns white, arms that wind into the dark, sparks pulled to the middle.
  const FS = `uniform float uT,uA,uB,uK;uniform vec3 uC;varying vec2 vU;varying vec3 vP;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
    void main(){vec2 p=(vU-.5)*2.;float a=atan(p.y,p.x),r=length(p);vec2 q=vec2(cos(a),sin(a));
      float rag=n(q*3.2+uT*.7)*.5+n(q*8.-uT*1.3)*.28,edge=(.8+.13*rag)*uA;float in1=smoothstep(edge,edge-.04,r);
      float w=a+3.4*log(r+.06)-uT*(1.6+uB*2.5),s=n(vec2(cos(w),sin(w))*2.6+vec2(r*3.+uT*.9,0.)),s2=n(vec2(cos(w*2.),sin(w*2.))*3.1-vec2(uT*1.1,r*5.));
      float arm=pow(s,2.2)*1.5+pow(s2,3.)*.9;vec3 deep=uC*.07+vec3(.004,.004,.012);
      vec3 c=mix(deep,uC*1.15,clamp(arm*smoothstep(0.,.75,r)+.14,0.,1.));c+=vec3(1.)*pow(s2,6.)*1.6*smoothstep(.1,.5,r);c+=uC*exp(-r*r*16.)*(.5+uB);
      float rim=exp(-abs(r-edge)*26.)*(.8+.6*rag),halo=exp(-max(0.,r-edge)*8.)*step(edge,r)*.55;
      c=c*in1+(mix(uC,vec3(1.),.75)*rim*1.7+uC*halo)*uA;c+=vec3(1.)*uB*.55*in1*exp(-r*2.);
      float al=clamp(in1*.96+rim+halo*.8,0.,1.)*uA*smoothstep(1.,.93,r);gl_FragColor=vec4(c,al);
      #include <logdepthbuf_fragment>
    }`.replace('void main', '#include <common>\n#include <logdepthbuf_pars_fragment>\nvoid main');
  let set = null;
  const box = (a, h, b, x = 0, y = 0, z = 0) => new X.BoxGeometry(a, h, b).translate(x, y + h / 2, z);
  /** Many pieces of one colour as one mesh. */
  function join(list, mat) { let n = 0; const P = [], N = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; P.push(g.attributes.position.array); N.push(g.attributes.normal.array); n += g.attributes.position.array.length; } const p = new Float32Array(n), q = new Float32Array(n); let o = 0; P.forEach((a, i) => { p.set(a, o); q.set(N[i], o); o += a.length; }); const g = new X.BufferGeometry(); g.setAttribute('position', new X.BufferAttribute(p, 3)); g.setAttribute('normal', new X.BufferAttribute(q, 3)); const m = new X.Mesh(g, mat); m.receiveShadow = true; return m; }
  const paint = (c) => new X.MeshLambertMaterial({ color: c }), glow = (c) => new X.MeshBasicMaterial({ color: c });

  function frame(hue) {
    const g = new X.Group(), dark = [], pale = [], lit = [], W1 = 6.1;
    dark.push(box(15, .1, 5.4, 0, -.02, 0)); for (const s of [-1, 1]) {
      pale.push(box(1.5, .9, 3.4, s * W1, 0, 0)); dark.push(box(1.05, 3.4, 1.7, s * W1, .9, 0)); pale.push(box(1.25, .35, 1.9, s * W1, 2.3, 0));
      // each arm bends in over the tear, plate by plate
      for (let k = 0; k < 6; k++) { const t = .1 + k * .15, a = (s > 0 ? 0 : PI) + s * t, x = Math.cos(a) * 6.3, y = 4.7 + Math.sin(t) * 5.2, turn = s * t; const b = new X.BoxGeometry(.95 - k * .08, .9, 1.35 - k * .12).rotateZ(turn).translate(x, y, 0); (k % 2 ? dark : pale).push(b); lit.push(new X.BoxGeometry(.1, .62, .5).rotateZ(turn).translate(x - Math.cos(a) * (.52 - k * .04), y - Math.sin(t) * .4, 0)); }
      for (const e of [-1, 1]) { lit.push(box(.14, 1.9, .06, s * W1, 1.1, e * .87)); dark.push(new X.CylinderGeometry(.13, .13, 3.2, 8).rotateX(e * .5).translate(s * (W1 + .5), 1.4, e * 1.5)); }
    } for (let k = -2; k < 3; k++) lit.push(box(1.5, .03, .16, k * 2.3, .09, 2.3), box(1.5, .03, .16, k * 2.3, .09, -2.3));
    g.add(join(dark, paint(0x23262b)), join(pale, paint(0x8d949c))); const L = join(lit, glow(hue)); g.add(L); return [g, L.material];
  }
  function platform(q) {
    const g = new X.Group(), a = 3.8, b = 4.4, yl = [], dk = [], pl = [], wh = []; pl.push(box(2 * a, .16, 2 * b, 0, -.18, 0)); dk.push(box(2 * a - .8, .5, 2 * b - .8, 0, -.68, 0)); for (const s of [-1, 1]) yl.push(box(.22, .22, 2 * b, s * (a - .1), -.14, 0));
    for (let k = 0; k < 8; k++) (k % 2 ? dk : yl).push(box(2 * a / 8, .02, .5, -a + (k + .5) * a / 4, 0, -b + .3)); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) wh.push(new X.BoxGeometry(1.7, .02, .32).rotateY(s * .65).translate(s * .66, .01, -1.6 + k * 1.3));
    const lamp = glow(0x4dff88); g.add(join(pl, paint(0x2a2d31)), join(dk, paint(0x0d0e10)), join(yl, paint(0xa87a10)), join(wh, paint(0x9a958a)), join([box(.3, .3, .3, a - .1, .1, -b + .2), box(.3, .3, .3, -a + .1, .1, -b + .2)], lamp));
    const m = new X.Group(), h = q.top - q.base + 2.2, st = [], ye = []; for (const s of [-1, 1]) { for (const e of [-.22, .22]) st.push(box(.14, h, .14, s * (a + .35), -.2, b - .5 + e)); for (let y = .6; y < h; y += 1.2) st.push(new X.BoxGeometry(.08, .1, .6).rotateX(y % 2.4 < 1.2 ? .7 : -.7).translate(s * (a + .35), y, b - .5)); ye.push(box(.6, .5, .8, s * (a + .35), h - .3, b - .5)); } st.push(box(2 * a + .8, .3, .3, 0, h - .2, b - .5));
    m.add(join(st, paint(0x24272b)), join(ye, paint(0xa87a10))); return { g, m, lamp };
  }

  function build(root, sim) {
    const w = sim.w; set = { root, sim, gates: [], lifts: [], flash: 0 };
    for (const g of w.gates) {
      const hue = HUE[g.i >> 1], [f, lamp] = frame(hue), u = { uT: { value: g.i * 7 }, uA: { value: 1 }, uB: { value: 0 }, uK: { value: 0 }, uC: { value: new X.Color(hue) } };
      const tear = new X.Mesh(new X.PlaneGeometry(13.2, 11.6), new X.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: X.DoubleSide })); tear.position.y = 4.9; tear.renderOrder = 6;
      const beam = new X.Mesh(new X.CylinderGeometry(.5, 2.6, 130, 10, 1, true).translate(0, 74, 0), new X.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform vec3 uC;uniform float uA,uB,uT;varying vec2 vU;void main(){gl_FragColor=vec4(uC*(.2+.7*uB)*uA*pow(1.-vU.y,2.)*(.85+.15*sin(vU.y*60.-uT*6.)),1.);\n#include <logdepthbuf_fragment>\n}', transparent: true, depthWrite: false, side: X.DoubleSide, blending: X.AdditiveBlending }));
      const pool = new X.Mesh(new X.CircleGeometry(9, 28).rotateX(-PI / 2), new X.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform vec3 uC;uniform float uA,uB;varying vec2 vU;void main(){float r=length(vU-.5)*2.;gl_FragColor=vec4(uC*uA*(.34+.5*uB)*pow(max(0.,1.-r),1.7),1.);\n#include <logdepthbuf_fragment>\n}', transparent: true, depthWrite: false, blending: X.AdditiveBlending })); pool.position.y = .13; pool.renderOrder = 4;
      const G = new X.Group(); G.position.set(g.x, g.y, g.z); G.rotation.y = g.ry; G.add(f, tear, pool, beam); root.add(G); set.gates.push({ g, G, near: [f, tear, pool], beam, u, lamp, hue: new X.Color(hue) });
    }
    for (const q of w.lifts) { const p = platform(q); for (const o of [p.g, p.m]) { o.position.set(q.x, q.base, q.z); o.rotation.y = q.ry; root.add(o); } set.lifts.push({ q, p }); }
  }
  /** Every picture. eye: where the camera is. */
  function tick(dt, eye) {
    if (!set) return; const S = set.sim, mix = (a, b, k) => a + (b - a) * k; for (const o of set.gates) {
      const s = S.rift(o.g.i), d = Math.hypot(o.g.x - eye.x, o.g.z - eye.z), to = s === 'shut' ? 0 : s === 'rest' ? .16 : 1, k = 1 - Math.exp(-5 * dt); o.u.uT.value += dt; o.u.uA.value = mix(o.u.uA.value, to, k); o.u.uB.value = mix(o.u.uB.value, s === 'open' ? 1 : 0, k); o.lamp.color.copy(o.hue).multiplyScalar(s === 'shut' ? .08 : s === 'rest' ? .3 + .2 * Math.sin(S.t * 5) : 1);
      const n = d < 620; for (const m of o.near) m.visible = n; o.near[1].visible = n && o.u.uA.value > .03; o.beam.visible = s !== 'shut' && s !== 'rest' && d < 1500;
    }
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
