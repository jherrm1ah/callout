// The battle that goes on in Harrow Valley while a squad does its work there: shells that come down near the road, fire crossing the field, two jets that go
// over low and drop what they carry, burning houses, ash and sparks in the air. All of it is only to see and hear: it hurts nobody, and nothing lands
// close to the player. Exposes window.WARZONE {grow(tools), tick(dt, o): how hard the ground shakes, stop()}.
(() => {
  if (!window.THREE || !window.RIFTWORLD) return;
  const X = THREE, WD = RIFTWORLD, PI = Math.PI, hash = WD.hash, R = Math.random, U = { uT: { value: 0 }, uFog: { value: new X.Color() } }; let on = null;
  const NOISE = 'float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1.,0.)),f.x),mix(H(i+vec2(0.,1.)),H(i+vec2(1.,1.)),f.x),f.y);}';
  /** Upright pictures that turn to the eye, one draw for all of them. */
  function cards(n, attrs, vert, frag, more, rows = 1) {
    const g = new X.InstancedBufferGeometry(), b = new X.PlaneGeometry(1, 1, rows > 1 ? 4 : 1, rows).translate(0, .5, 0); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); for (const [k, a] of Object.entries(attrs)) g.setAttribute(k, new X.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const o = new X.Mesh(g, new X.ShaderMaterial(Object.assign({ transparent: true, depthWrite: false, side: X.DoubleSide, uniforms: U, vertexShader: 'uniform float uT;varying vec2 vU;varying vec4 vA;varying float vD;' + Object.keys(attrs).map((k) => `attribute vec4 ${k};`).join('') + vert, fragmentShader: 'uniform float uT;uniform vec3 uFog;varying vec2 vU;varying vec4 vA;varying float vD;' + NOISE + frag }, more))); o.frustumCulled = false; o.raycast = () => {}; return o;
  }
  const FACE = 'vec3 e=cameraPosition-at;vD=length(e);vec3 r=normalize(vec3(e.z,0.,-e.x)+vec3(1e-4,0.,0.));';

  /** Fires that never go out: aF = where, and how big. */
  function fires(T, L) {
    const a = new Float32Array(L.flatMap(([x, z, y, s]) => [x, T.w.height(x, z) + y, z, y > 30 ? -s : s]));
    const flame = cards(L.length, { aF: a }, `void main(){vU=uv;vec3 at=aF.xyz;${FACE}vA=vec4(aF.x+aF.z,aF.w,0.,0.);float s=vD>500.?0.:aF.w<0.?-aF.w*(1.-smoothstep(230.,330.,vD)):aF.w;vec3 p=at+r*position.x*s*2.7+vec3(s*.5*uv.y*uv.y,position.y*s*3.2,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `void main(){float t=uT*1.5+vA.x,h=vU.y;vec2 p=vec2((vU.x-.5)*3.6,h*3.);float n=N(p*1.5+vec2(vA.x,-t*1.9))*.5+N(p*3.7+vec2(-vA.x,-t*3.6))*.32+N(p*8.5+vec2(vA.x,-t*5.5))*.18,x=abs(vU.x-.5+(N(vec2(h*3.-t*1.6,vA.x))-.5)*.5*h)*2.;float k=smoothstep(.0,.34,n*1.5-.28-x*x*1.15-h*1.02+.32*(1.-h))*smoothstep(.0,.05,h);vec3 c=mix(vec3(.62,.07,.01),vec3(1.,.42,.06),smoothstep(.15,.75,k));c=mix(c,vec3(1.,.84,.42),smoothstep(.72,1.,k)*(1.-h*1.25)*smoothstep(.4,.62,n));float f=exp(-vD*.0026);gl_FragColor=vec4(c*k*(.35+.65*f)*1.25,k*.55);
      #include <encodings_fragment>
      }`, { blending: X.CustomBlending, blendSrc: X.OneFactor, blendDst: X.OneMinusSrcAlphaFactor }); flame.renderOrder = 4; T.G.add(flame);
    const g = new X.PlaneGeometry(1, 1).rotateX(-PI / 2), m = new X.InstancedMesh(g, new X.ShaderMaterial({ transparent: true, depthWrite: false, blending: X.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: U, vertexShader: 'varying vec2 vU;varying float vS;void main(){vU=uv;vec4 q=instanceMatrix*vec4(position,1.);vS=q.x;gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: 'uniform float uT;varying vec2 vU;varying float vS;void main(){float d=length(vU-.5)*2.,k=max(0.,1.-d);k*=k*(.75+.25*sin(uT*9.+floor(vS*.02)*3.)*sin(uT*5.3));gl_FragColor=vec4(vec3(.62,.24,.06)*k,1.);}' }), L.length), o = new X.Object3D();
    L.forEach(([x, z, , s], i) => { o.position.set(x, T.w.height(x, z) + .16, z); o.scale.set(s * 9, 1, s * 9); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; m.renderOrder = 2; m.raycast = () => {}; T.G.add(m); return { at: flame.geometry.attributes.aF, pool: m };
  }

  /** What a shell throws up: a fan of earth and black smoke that climbs, spreads and drifts off. aP = where and when, aS = size. */
  const SLOTS = 14;
  function plumes(T) {
    const P = new Float32Array(SLOTS * 4).fill(-999), S = new Float32Array(SLOTS * 4), m = cards(SLOTS, { aP: P, aS: S }, `void main(){vU=uv;vec3 at=aP.xyz;${FACE}float t=uT-aP.w;vA=vec4(t,aS.y,aS.x,0.);float s=t<0.||t>6.5?0.:aS.x,u=1.-exp(-t*3.4),h=position.y*(4.+23.*u+t*1.5)*s,w=(5.+13.*u+t*1.3)*(.42+.75*uv.y)*s;vec3 p=at+r*position.x*w+vec3(h*.08*t,h-.3,-h*.05*t);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `void main(){float t=vA.x;if(t<0.||t>6.5)discard;float h=vU.y,x=abs(vU.x-.5)*2.;vec2 p=vec2((vU.x-.5)*4.5,h*4.-t*.35)+vA.y;float n=N(p*1.1)*.5+N(p*2.4+5.)*.32+N(p*5.6)*.18,ray=N(vec2(atan(vU.x-.5,h+.12)*9.+vA.y,t*.4));float e=1.-smoothstep(.3+n*.5,.62+n*.5,x),top=1.-smoothstep(.45+ray*.5*exp(-t*.5)+n*.12,.7+ray*.35+n*.14,h);float k=e*top*(1.-smoothstep(.72,.98,x))*smoothstep(-.02,.05,h)*(.6+.7*n)*(1.-smoothstep(1.2,6.3,t+n*1.4));
      vec3 c=mix(vec3(.012,.009,.007),vec3(.075,.054,.036),smoothstep(.35,.75,n));c=mix(c,vec3(.05,.045,.042),smoothstep(1.,3.5,t)*.6);float hot=exp(-t*2.6)*(1.-smoothstep(.05,.55+.3*n,h+x*.45))*smoothstep(.25,.6,n+.2*exp(-t*5.));c=mix(c,uFog*.7,smoothstep(120.,800.,vD)*.6);c+=vec3(3.2,1.3,.35)*hot;gl_FragColor=vec4(c,clamp(k*1.5+hot,0.,.97));
      #include <encodings_fragment>
      }`, {}, 12); m.renderOrder = 4; T.G.add(m); return { P: m.geometry.attributes.aP, S: m.geometry.attributes.aS, i: 0 };
  }

  /** Lines of fire: a burst is a row of lights that runs from one place to another. */
  const LINES = 7, EACH = 9;
  function tracers(T) {
    const g = new X.BufferGeometry(), n = LINES * EACH; g.setAttribute('position', new X.BufferAttribute(new Float32Array(n * 12), 3).setUsage(X.DynamicDrawUsage)); g.setAttribute('color', new X.BufferAttribute(new Float32Array(n * 12), 3).setUsage(X.DynamicDrawUsage)); const I = []; for (let k = 0; k < n; k++) I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 2, k * 4 + 1, k * 4 + 3); g.setIndex(I);
    const m = new X.Mesh(g, new X.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: X.AdditiveBlending, depthWrite: false, side: X.DoubleSide, fog: false, toneMapped: false })); m.frustumCulled = false; m.renderOrder = 5; m.raycast = () => {}; T.G.add(m);
    return { m, L: Array.from({ length: LINES }, (_, i) => ({ t: 99, w: .4 + i * .5 })) };
  }
  function shoots(Q, i, dt, eye, w, o) {
    const q = Q.L[i], P = Q.m.geometry.attributes.position, C = Q.m.geometry.attributes.color; q.t += dt;
    if (q.t > q.end || q.t > 90) {
      if ((q.w -= dt) > 0) { for (let k = i * EACH * 4; k < (i + 1) * EACH * 4; k++) P.setXYZ(k, 0, -500, 0); return; }
      const up = i > 4, a = R() * 6.283, d = up ? 260 + R() * 260 : 70 + R() * 170, x = eye.x + Math.sin(a) * d, z = eye.z + Math.cos(a) * d, b = a + PI + (R() < .5 ? -1 : 1) * (up ? R() * 3 : .35 + R() * .9), y = Math.max(0, w.height(x, z)) + (up ? 3 : 2 + R() * 7);
      const l = up ? .85 + R() * .3 : 0; q.a = [x, y, z]; q.d = [Math.sin(b) * Math.cos(l), up ? Math.sin(l) : .012 + R() * .05, Math.cos(b) * Math.cos(l)]; q.t = 0; q.v = up ? 260 : 330; q.gap = up ? .1 : .065; q.far = up ? 620 : 380; q.end = q.far / q.v + EACH * q.gap; q.w = (up ? 1.5 : .5) + R() * (up ? 5 : 2.4); q.hue = R() < .62 ? [1, .5, .16] : [.35, 1, .42];
      if (o.sound && !up) o.sound('rattle', Math.min(.34, 26 / Math.max(50, d)), .85 + R() * .3, Math.max(-1, Math.min(1, side(eye, o.yaw, x, z)))); if (o.sys && !up) o.sys.spark(x, y, z, 2.6);
    }
    for (let k = 0; k < EACH; k++) {
      const n = (i * EACH + k) * 4, t = q.t - k * q.gap, s = t * q.v, l = Math.min(s, 11 + (k % 3) * 3), live = t > 0 && s < q.far; if (!live) { for (let j = 0; j < 4; j++) P.setXYZ(n + j, 0, -500, 0); continue; }
      const u = (hash(k, i) - .5) * .02, x1 = q.a[0] + (q.d[0] + u) * s, y1 = q.a[1] + q.d[1] * s - (i > 4 ? 0 : s * s * 4e-5), z1 = q.a[2] + (q.d[2] - u) * s, ex = eye.x - x1, ey = eye.y - y1, ez = eye.z - z1, D = Math.hypot(ex, ey, ez), wd = Math.max(.035, D * .0011);
      let cx = q.d[1] * ez - q.d[2] * ey, cy = q.d[2] * ex - q.d[0] * ez, cz = q.d[0] * ey - q.d[1] * ex; const m = wd / (Math.hypot(cx, cy, cz) || 1); cx *= m; cy *= m; cz *= m; const f = Math.min(1, D / 14) * (1 - s / q.far * .6);
      for (const [j, e, b] of [[0, 1, 0], [1, -1, 0], [2, 1, 1], [3, -1, 1]]) { P.setXYZ(n + j, x1 - q.d[0] * l * b + cx * e, y1 - q.d[1] * l * b + cy * e, z1 - q.d[2] * l * b + cz * e); C.setXYZ(n + j, b ? 0 : q.hue[0] * 1.6 * f, b ? 0 : q.hue[1] * 1.6 * f, b ? 0 : q.hue[2] * 1.6 * f); }
    }
  }
  /** Which ear something is at: -1 left, 1 right. */
  const side = (eye, yaw, x, z) => { const d = Math.hypot(x - eye.x, z - eye.z) || 1; return -((x - eye.x) * Math.cos(yaw) - (z - eye.z) * Math.sin(yaw)) / d * .8; };

  /** A strike jet, 16 m long: twin tails, swept wings, two burners. */
  function jet(T) {
    const slab = (pts, h, y) => { const s = new X.Shape(); pts.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); return new X.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(PI / 2).translate(0, y, 0); }, G = [], a = '#3a3f43', b = '#2b2f33', c = '#15181b';
    G.push([new X.CylinderGeometry(.62, .85, 7, 10).rotateX(PI / 2).translate(0, 0, 1.2), a], [new X.CylinderGeometry(.04, .62, 3.6, 10).rotateX(PI / 2).translate(0, -.06, 6.5), a], [new X.SphereGeometry(.5, 10, 7).scale(.85, .85, 2.5).translate(0, .55, 3.7), c], [new X.BoxGeometry(2.5, 1.05, 7).translate(0, -.1, -3), a]);
    G.push([slab([[-1, 2.4], [1, 2.4], [5.3, -2.9], [5.3, -4.1], [1.1, -4.3], [-1.1, -4.3], [-5.3, -4.1], [-5.3, -2.9]], .16, .1), b], [slab([[-1.1, -5.2], [1.1, -5.2], [3.2, -7.3], [3.2, -8.1], [1, -7.6], [-1, -7.6], [-3.2, -8.1], [-3.2, -7.3]], .12, 0), b]);
    for (const s of [-1, 1]) { const f = new X.Shape(); [[-3.9, 0], [-6.6, 0], [-7.4, 2.6], [-6.4, 2.6]].forEach(([p, q], i) => i ? f.lineTo(p, q) : f.moveTo(p, q)); G.push([new X.ExtrudeGeometry(f, { depth: .12, bevelEnabled: false }).rotateY(-PI / 2).rotateZ(-s * .32).translate(s * 1.15, .35, 0), a], [new X.CylinderGeometry(.52, .44, 1.5, 10, 1, true).rotateX(PI / 2).translate(s * .62, -.05, -7.1), c], [new X.CylinderGeometry(.17, .17, 3, 7).rotateX(PI / 2).translate(s * 2.7, -.34, -1.6), '#5c6048'], [new X.CylinderGeometry(.17, .17, 3, 7).rotateX(PI / 2).translate(s * 3.8, -.3, -2.3), '#5c6048']); }
    const mat = T.hazy(new X.MeshLambertMaterial({ vertexColors: true, side: X.DoubleSide }), 'jet'), g = T.model(G), two = [0, 1].map(() => { const q = new X.Group(), o = new X.Mesh(g, mat); q.add(o); for (const s of [-1, 1]) { const f = new X.Mesh(new X.ConeGeometry(.36, 4.6, 8, 1, true).rotateX(-PI / 2).translate(s * .62, -.05, -10), new X.MeshBasicMaterial({ color: 0xff9a4a, transparent: true, opacity: .75, blending: X.AdditiveBlending, depthWrite: false, fog: false })); q.add(f); } q.visible = false; q.frustumCulled = false; T.G.add(q); return q; }); return { two, t: 0, w: 9 + R() * 8, go: false };
  }

  /** Ash that falls and sparks that rise, in a box that travels with the eye. */
  function ash(T) {
    const n = [140, 260, 420][T.gfx] || 260, V = new Float32Array(n * 3); for (let k = 0; k < n * 3; k++) V[k] = R(); const g = new X.BufferGeometry(); g.setAttribute('position', new X.BufferAttribute(V, 3));
    const m = new X.Points(g, new X.ShaderMaterial({ transparent: true, depthWrite: false, blending: X.CustomBlending, blendSrc: X.OneFactor, blendDst: X.OneMinusSrcAlphaFactor, uniforms: U, vertexShader: 'uniform float uT;varying float vH;varying float vF;void main(){vec3 q=position;float hot=step(.8,fract(q.x*37.7+q.z*11.3));vec3 b=vec3(44.,17.,44.),p=q*b+vec3(uT*2.4+sin(uT*.7+q.z*30.)*1.6,mix(-uT*.9,uT*1.7,hot),uT*-1.5+sin(uT*.9+q.x*40.)*1.4);p=mod(p-cameraPosition+b*.5,b)-b*.5;vH=hot;float d=length(p);vF=smoothstep(22.,12.,d)*smoothstep(.8,2.6,d)*(hot>.5?.55+.45*sin(uT*8.+q.y*50.):1.);vec4 v=viewMatrix*vec4(p+cameraPosition,1.);gl_Position=projectionMatrix*v;gl_PointSize=(hot>.5?26.:38.)/max(1.,-v.z);}', fragmentShader: 'varying float vH;varying float vF;void main(){float k=(1.-smoothstep(.2,.5,length(gl_PointCoord-.5)))*vF;gl_FragColor=vH>.5?vec4(vec3(1.,.42,.1)*k,0.):vec4(vec3(.2,.19,.18)*k*.6,k*.6);}' })); m.frustumCulled = false; m.renderOrder = 7; m.raycast = () => {}; T.G.add(m);
  }

  /** T: what riftmap.js has to build with. */
  function grow(T) {
    U.uFog.value.set(T.sky.fog).convertSRGBToLinear(); if (T.w.fires && T.w.fires.length) fires(T, T.w.fires); on = { w: T.w, P: plumes(T), Q: tracers(T), J: jet(T), wait: 3, due: [], shake: 0, late: [] }; ash(T);
  }
  /** One shell at (x, z). */
  function hit(o, x, z, s) {
    const w = on.w, y = w.height(x, z), P = on.P, i = P.i = (P.i + 1) % SLOTS, d = Math.hypot(x - o.eye.x, z - o.eye.z); P.P.setXYZW(i, x, y, z, U.uT.value); P.S.setXYZW(i, s, R() * 40, 0, 0); P.P.needsUpdate = P.S.needsUpdate = true;
    if (d < 230) { o.sys.puff('blast', x, y + 1.6, z, 0, 0, 0, 4 * s, 12 * s, .16); o.sys.spark(x, y + 2, z, 11 * s); for (let k = 0; k < 6; k++) { const a = R() * 6.283; o.sys.puff('fire', x, y + 1, z, Math.sin(a) * 7 * s, 4 + R() * 7, Math.cos(a) * 7 * s, 1.4 * s, 4.4 * s, .3 + R() * .3); } if (d < 120) for (let k = 0; k < 6; k++) { const a = R() * 6.283, v = 8 + R() * 9; o.sys.puff('stone', x, y + .8, z, Math.sin(a) * v, 8 + R() * 9, Math.cos(a) * v, .5, 1.6, 1 + R() * .5); } if (o.scorch) o.scorch(x, y, z, 3.4 * s); }
    // the sound comes after the light, as far off as it is
    on.late.push([d / 340, d, x, z, s]);
  }
  const clear = (x, z) => on.w.height(x, z) > 2;
  /** o: {eye, yaw: which way the eye looks, me: {x, z}, sys, scorch(x, y, z, s), sound(kind, vol, rate, pan), calm: no shells just now}. Gives back how hard the ground shakes. */
  function tick(dt, o) {
    if (!on || !dt) return 0; U.uT.value += dt; on.shake = 0; const { eye, me } = o, w = on.w;
    for (let i = 0; i < LINES; i++) shoots(on.Q, i, dt, eye, w, o); on.Q.m.geometry.attributes.position.needsUpdate = on.Q.m.geometry.attributes.color.needsUpdate = true;
    for (let i = on.late.length - 1; i >= 0; i--) { const q = on.late[i]; if ((q[0] -= dt) > 0) continue; on.late.splice(i, 1); const near = Math.max(0, 1 - q[1] / 210); if (o.sound) o.sound('shell', Math.min(.95, .16 + near * .85) * Math.min(1.1, q[4]), .85 + R() * .25, side(eye, o.yaw, q[2], q[3])); if (near > 0) on.shake = Math.max(on.shake, near * near * .85 * q[4]); }
    for (let i = on.due.length - 1; i >= 0; i--) { const q = on.due[i]; if ((q[0] -= dt) > 0) continue; on.due.splice(i, 1); if (Math.hypot(q[1] - me.x, q[2] - me.z) > 26 && clear(q[1], q[2])) hit(o, q[1], q[2], q[3]); }
    // Shells: mostly one, now and then a row of them that walks across the field.
    if (!o.calm && (on.wait -= dt) <= 0) {
      const many = R() < .34, n = many ? 4 + (R() * 3 | 0) : 1, a = o.yaw + (R() - .5) * 2.5, d = 48 + R() * R() * 130, x = me.x + Math.sin(a) * d, z = me.z + Math.cos(a) * d, b = a + PI / 2 + (R() - .5) * .8, l = R() < .5 ? -1 : 1; on.wait = many ? 7 + R() * 5 : 2.2 + R() * 3.6; if (o.sound && d < 130) o.sound('whistle', .3, .9 + R() * .25, side(eye, o.yaw, x, z));
      for (let k = 0; k < n; k++) on.due.push([1.05 + k * (.28 + R() * .22), x + Math.sin(b) * l * (k - (n - 1) / 2) * 19 + (R() - .5) * 9, z + Math.cos(b) * l * (k - (n - 1) / 2) * 19 + (R() - .5) * 9, .8 + R() * .5]);
    }
    const J = on.J; if (J.go) { J.t += dt; const s = J.t * 175 - 1150; J.two.forEach((q, i) => { const k = s - i * 34, u = i ? 26 : 0; q.position.set(J.x + J.dx * k + J.dz * u, J.y + i * 7 + Math.max(0, k) ** 2 * 7e-5, J.z + J.dz * k - J.dx * u); q.rotation.set(-Math.atan(Math.max(0, k) * 1.4e-4), Math.atan2(J.dx, J.dz), i ? -.12 : .1, 'YXZ'); q.visible = true; }); if (!J.heard && J.t > 3.1) { J.heard = true; if (o.sound) o.sound('jet', .75, .95 + R() * .1, 0); } if (!J.dropped && s > -60) { J.dropped = true; for (let k = 0; k < 5; k++) on.due.push([1.5 + k * .17, J.x + J.dx * (150 + k * 24) + (R() - .5) * 12, J.z + J.dz * (150 + k * 24) + (R() - .5) * 12, 1.35]); } if (s > 1500) { J.go = false; J.w = 24 + R() * 22; J.two.forEach((q) => { q.visible = false; }); } }
    else if (!o.calm && (J.w -= dt) <= 0) { const a = o.yaw + (R() - .5) * 1.1, c = (R() - .5) * 90; J.dx = Math.sin(a); J.dz = Math.cos(a); J.x = me.x + J.dz * c; J.z = me.z - J.dx * c; let top = 0; for (let k = -3; k < 6; k++) top = Math.max(top, w.height(J.x + J.dx * k * 90, J.z + J.dz * k * 90)); J.y = Math.max(me.y + 62, top + 44); J.t = 0; J.go = true; J.heard = J.dropped = false; }
    return on.shake;
  }
  window.WARZONE = { cards, fires, FACE, U, grow, tick, hit: (o, x, z, s = 1) => on && hit(o, x, z, s), get on() { return on; }, stop() { on = null; } };
})();
