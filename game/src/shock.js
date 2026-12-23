// shock.js — what a shockwave looks like: a bright front that races out over the ground, swirling energy behind it, a low wall of light, and
// streaks and glowing pieces thrown off every car it reaches. White and red. One kit per scene; nothing is made while racing.
(() => {
  'use strict';
  const X = THREE, TAU = Math.PI * 2, WAVES = 4, LINES = 260, BITS = 56, tmp = new X.Object3D(), hue = new X.Color(), HOT = new X.Color(1, .93, .86), RED = new X.Color(.95, .1, .05), DARK = new X.Color(.16, .15, .15);
  const NOISE = 'float hs(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x*37.);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}float vein(vec2 p){return 1.-abs(2.*vn(p)-1.);}';
  const paint = (vs, fs) => new X.ShaderMaterial({ transparent: true, depthWrite: false, side: X.DoubleSide, blending: X.AdditiveBlending, uniforms: { u: { value: 0 }, fr: { value: 0 }, sd: { value: 0 } }, vertexShader: vs, fragmentShader: 'uniform float u;uniform float fr;uniform float sd;varying vec2 q;' + NOISE + fs });
  // On the ground: q runs from -1 to 1 over the whole reach of the wave.
  const floor = () => paint('varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', `void main(){
    float r=length(q);if(r>1.)discard;float fade=1.-u,front=exp(-pow((r-fr)*34.,2.)),halo=exp(-abs(r-fr)*9.),in1=r<fr?pow(r/max(fr,.01),2.2):0.;
    float a=r*5.5-u*3.2+sd,c=cos(a),s=sin(a);vec2 p=mat2(c,s,-s,c)*q;
    float w=pow(vein(p*5.+sd),9.)+.7*pow(vein(p*11.-sd),12.);
    vec3 red=vec3(1.,.09,.04),hot=vec3(1.,.9,.82);
    vec3 col=hot*front*1.5+red*halo*.75+mix(red,hot,min(1.,w*w*.6))*w*in1*1.5+red*in1*.16;
    gl_FragColor=vec4(col*fade*smoothstep(1.,.93,r)*min(1.,u*14.),1.);}`.replace('smoothstep(1.,.93,r)', '(1.-smoothstep(.93,1.,r))'));
  // Standing up at the front: q.x is the way round, q.y the height.
  const wall = () => paint('varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', `void main(){
    float a=q.x*6.2831853,up=1.-q.y,w=vein(vec2(cos(a),sin(a))*9.+vec2(sd,q.y*2.2-u*5.));
    gl_FragColor=vec4(mix(vec3(1.,.08,.03),vec3(1.,.85,.75),up*up*up)*up*up*(.18+.9*pow(w,5.))*(1.-u)*min(1.,u*14.),1.);}`);

  function system(root) {
    const disc = new X.CircleGeometry(1, 48), tube = new X.CylinderGeometry(1, 1, 1, 48, 1, true).translate(0, .5, 0), grp = new X.Group(); root.add(grp);
    const waves = Array.from({ length: WAVES }, () => { const a = new X.Mesh(disc, floor()), b = new X.Mesh(tube, wall()); a.rotation.x = -Math.PI / 2; a.visible = b.visible = false; a.renderOrder = 3; b.renderOrder = 4; a.frustumCulled = b.frustumCulled = false; grp.add(a, b); return { a, b, on: false, t: 0, hits: [] }; });
    // Streaks: short lines that fly, fall and cool down.
    const pos = new Float32Array(LINES * 6), col = new Float32Array(LINES * 6), lg = new X.BufferGeometry(); lg.setAttribute('position', new X.BufferAttribute(pos, 3).setUsage(X.DynamicDrawUsage)); lg.setAttribute('color', new X.BufferAttribute(col, 3).setUsage(X.DynamicDrawUsage));
    const lines = new X.LineSegments(lg, new X.LineBasicMaterial({ vertexColors: true, transparent: true, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false })); lines.frustumCulled = false; lines.visible = false; grp.add(lines);
    const L = Array.from({ length: LINES }, () => ({ t: 0 })), bits = new X.InstancedMesh(new X.TetrahedronGeometry(.17, 0), new X.MeshBasicMaterial({ toneMapped: false }), BITS), B = Array.from({ length: BITS }, () => ({ t: 0 })); bits.frustumCulled = false; bits.visible = false; bits.raycast = () => {}; grp.add(bits);
    for (let k = 0; k < BITS; k++) { tmp.scale.setScalar(0); tmp.updateMatrix(); bits.setMatrixAt(k, tmp.matrix); bits.setColorAt(k, DARK); } bits.instanceColor.setUsage(X.DynamicDrawUsage); bits.instanceMatrix.setUsage(X.DynamicDrawUsage);
    let li = 0, bi = 0, live = 0, few = false; const R = Math.random;
    const line = (x, y, z, vx, vy, vz, t) => { const p = L[li = (li + 1) % LINES]; p.x = x; p.y = y; p.z = z; p.a = vx; p.b = vy; p.c = vz; p.t = p.d = t; live = Math.max(live, t); };
    /** Streaks and glowing pieces off something at x, y, z, thrown the way (dx, dz) points. */
    function hit(x, y, z, dx, dz, power = 1) {
      const n = few ? 16 : 30, m = few ? 4 : 9; for (let k = 0; k < n; k++) { const s = (5 + 17 * R()) * power, a = Math.atan2(dx, dz) + (R() - .5) * 2.3; line(x + (R() - .5) * 1.6, y + R() * .7, z + (R() - .5) * 1.6, Math.sin(a) * s, 2 + 8 * R(), Math.cos(a) * s, .35 + .45 * R()); }
      for (let k = 0; k < m; k++) { const b = B[bi = (bi + 1) % BITS], s = (3 + 9 * R()) * power, a = Math.atan2(dx, dz) + (R() - .5) * 1.8; Object.assign(b, { x: x + (R() - .5) * 1.4, y: y + .3 + R() * .5, z: z + (R() - .5) * 1.4, a: Math.sin(a) * s, b: 3 + 5 * R(), c: Math.cos(a) * s, rx: R() * 6, ry: R() * 6, w: 6 + 14 * R(), s: .6 + 1.3 * R(), t: 1.3, d: 1.3 }); live = Math.max(live, 1.3); }
    }
    return {
      root: grp, hit,
      /** A wave from x, z that reaches r metres. `cars` are the ones it will throw: { x, z, lift } — read when the front gets there. `on(car)` is called then. */
      go(x, z, r, cars = [], on) {
        few = typeof touch !== 'undefined' && !!touch; const w = waves.find((w) => !w.on) || waves.reduce((a, b) => a.t / a.d > b.t / b.d ? a : b); Object.assign(w, { on: true, t: 0, d: .5 + r * .022, r, x, z, cb: on, hits: cars.map((c) => [c, Math.min(.98, Math.hypot(c.x - x, c.z - z) / r)]) });
        w.a.position.set(x, .09, z); w.a.scale.set(r, r, 1); w.b.position.set(x, .05, z); w.a.material.uniforms.sd.value = w.b.material.uniforms.sd.value = R() * 40; w.a.visible = w.b.visible = true;
        for (let k = 0, n = few ? 14 : 28; k < n; k++) { const a = k / n * TAU + R() * .2, s = 13 + 11 * R(); line(x + Math.sin(a) * 1.6, .25, z + Math.cos(a) * 1.6, Math.sin(a) * s, 1 + 3 * R(), Math.cos(a) * s, .3 + .3 * R()); }
      },
      tick(dt) {
        for (const w of waves) { if (!w.on) continue; w.t += dt; const u = Math.min(1, w.t / w.d), fr = 1 - Math.pow(1 - u, 2.6), A = w.a.material.uniforms, C = w.b.material.uniforms; A.u.value = C.u.value = u; A.fr.value = C.fr.value = fr * .96; w.b.scale.set(w.r * fr * .96 + .01, (1.1 + w.r * .09) * (1 - .6 * u), w.r * fr * .96 + .01);
          for (let k = w.hits.length - 1; k >= 0; k--) if (fr >= w.hits[k][1]) { const c = w.hits[k][0], dx = c.x - w.x, dz = c.z - w.z; w.hits.splice(k, 1); hit(c.x, .5 + (c.lift || 0), c.z, dx || .01, dz, 1); if (w.cb) w.cb(c); }
          if (u >= 1) { w.on = w.a.visible = w.b.visible = false; w.hits.length = 0; } }
        if (live <= 0) { if (lines.visible) lines.visible = bits.visible = false; return; } live -= dt; lines.visible = bits.visible = true;
        for (let k = 0; k < LINES; k++) { const p = L[k], o = k * 6; if (p.t <= 0) { if (col[o] || col[o + 1]) col.fill(0, o, o + 6); continue; } p.t -= dt; const drag = Math.exp(-2.2 * dt); p.a *= drag; p.c *= drag; p.b -= 15 * dt; p.x += p.a * dt; p.y += p.b * dt; p.z += p.c * dt; if (p.y < .05) { p.y = .05; p.b = Math.abs(p.b) * .35; }
          const f = Math.max(0, p.t / p.d), l = .07; pos[o] = p.x; pos[o + 1] = p.y; pos[o + 2] = p.z; pos[o + 3] = p.x - p.a * l; pos[o + 4] = Math.max(.04, p.y - p.b * l); pos[o + 5] = p.z - p.c * l; hue.copy(RED).lerp(HOT, f * f); col[o] = hue.r * f; col[o + 1] = hue.g * f; col[o + 2] = hue.b * f; col[o + 3] = col[o] * .1; col[o + 4] = col[o + 5] = 0; }
        lg.attributes.position.needsUpdate = lg.attributes.color.needsUpdate = true;
        for (let k = 0; k < BITS; k++) { const b = B[k]; if (b.t <= 0 && !b.s) continue; b.t -= dt; if (b.t <= 0) b.s = 0; else { b.b -= 17 * dt; b.x += b.a * dt; b.y += b.b * dt; b.z += b.c * dt; if (b.y < .08) { b.y = .08; b.b = Math.abs(b.b) * .32; b.a *= .6; b.c *= .6; b.w *= .6; } b.rx += b.w * dt; }
          tmp.position.set(b.x || 0, b.y || 0, b.z || 0); tmp.rotation.set(b.rx || 0, b.ry || 0, 0); tmp.scale.setScalar((b.s || 0) * Math.min(1, b.t * 3)); tmp.updateMatrix(); bits.setMatrixAt(k, tmp.matrix); const f = Math.max(0, b.t / (b.d || 1)); hue.copy(DARK).lerp(RED, Math.min(1, f * 1.5)); if (f > .7) hue.lerp(HOT, (f - .7) * 3); bits.setColorAt(k, hue); }
        bits.instanceMatrix.needsUpdate = bits.instanceColor.needsUpdate = true;
      },
      clear() { for (const w of waves) { w.on = w.a.visible = w.b.visible = false; w.hits.length = 0; } for (const p of L) p.t = 0; for (const b of B) { b.t = 0; b.s = 0; } col.fill(0); live = 0; lines.visible = bits.visible = false; }
    };
  }
  window.SHOCK = { system };
})();
