// What the drivers' own skills look like in Riftfall: Blaze's wall of light, Yuki's cloud, Ace's trail, and the rings of Nova, Bear and Zuri.
// The match (riftsim.js) decides what they do; this only draws. Exposes window.RIFTSKILL.
(() => {
  'use strict';
  const X = THREE, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), HUE = { dash: 0x3fc4ff, pulse: 0x5dffb0, wall: 0xffb347, smoke: 0xffffff, slam: 0xff7a2c, rush: 0xffd23a }, FOE = 0xff4030;
  let root = null, shown = new Map(), rings = [], ghosts = [], cloudT = null, glowT = null;
  const tex = (paint) => { const c = document.createElement('canvas'); c.width = c.height = 128; paint(c.getContext('2d')); return new X.CanvasTexture(c); };
  /** One soft lump of the cloud, uneven at the edge. */
  const cloud = () => cloudT || (cloudT = tex((g) => { for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 30 * Math.sqrt(i / 26), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = 22 + i * 7 % 13, q = g.createRadialGradient(x, y, 0, x, y, r), v = 205 + i * 11 % 40; q.addColorStop(0, `rgba(${v},${v},${v + 4},.30)`); q.addColorStop(1, `rgba(${v},${v},${v + 4},0)`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } }));
  const glow = () => glowT || (glowT = tex((g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));

  // ---- the wall: cells of light between two posts, brightest at the rim and where a shot has just struck
  const VS = 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const FS = `uniform vec3 hue;uniform float t,on,left;uniform vec3 hit;uniform vec2 size;varying vec2 q;
    float hex(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.8660254)),p.x);}
    void main(){vec2 p=(q-.5)*size*2.3;vec2 r=vec2(1.,1.7320508),h=r*.5,a=mod(p,r)-h,b=mod(p-h,r)-h,g=dot(a,a)<dot(b,b)?a:b;
    float edge=smoothstep(.41,.5,hex(g)),rim=max(smoothstep(.93,1.,abs(q.x-.5)*2.),max(smoothstep(.955,1.,q.y),smoothstep(.05,0.,q.y))),scan=.5+.5*sin(q.y*14.-t*3.),d=length((q-hit.xy)*size),blow=hit.z*exp(-pow((d-(1.-hit.z)*1.7)*3.2,2.))+hit.z*hit.z*exp(-d*3.);
    float weak=left<1.5?.55+.45*sin(t*22.):1.,up=smoothstep(on+.02,on-.02,q.y);
    float k=(.13+edge*(.24+.18*scan)+rim*.85+blow*1.5)*weak*up;gl_FragColor=vec4(mix(hue,vec3(1.),clamp(rim*.35+blow*.7,0.,.8)),clamp(k,0.,.95));}`;
  function wall(f, ours) {
    const g = new X.Group(), W = f.r * 2, H = f.up, m = new X.ShaderMaterial({ transparent: true, depthWrite: false, side: X.DoubleSide, uniforms: { hue: { value: new X.Color(ours ? HUE.wall : FOE) }, t: { value: 0 }, on: { value: 0 }, left: { value: 9 }, hit: { value: new X.Vector3(.5, .5, 0) }, size: { value: new X.Vector2(W, H) } }, vertexShader: VS, fragmentShader: FS });
    const p = new X.Mesh(new X.PlaneGeometry(W, H).translate(0, H / 2, 0), m), iron = new X.MeshStandardMaterial({ color: 0x24272b, roughness: .5, metalness: .7 }), lamp = new X.MeshBasicMaterial({ color: ours ? HUE.wall : FOE }); p.renderOrder = 5; g.add(p);
    for (const s of [-1, 1]) { const b = new X.Mesh(new X.BoxGeometry(.16, .34, .34), iron), q = new X.Mesh(new X.BoxGeometry(.05, H, .05), lamp), k = new X.Mesh(new X.BoxGeometry(.2, .05, .36), lamp); b.position.set(s * W / 2, .17, 0); q.position.set(s * W / 2, H / 2, 0); k.position.set(s * W / 2, .3, 0); g.add(b, q, k); }
    const at = () => { g.position.set(f.x, f.y + .16, f.z); g.rotation.y = f.h; }; at(); root.add(g); return { g, f, age: 0, tick(dt) { at(); this.age += dt; const u = m.uniforms; u.t.value = this.age; u.on.value = Math.min(1.05, this.age / .28); u.left.value = f.t; u.hit.value.z = Math.max(0, u.hit.value.z - dt * 2.6); }, struck(x, y, z) { const dx = x - f.x, dz = z - f.z; m.uniforms.hit.value.set(clamp((dx * Math.cos(f.h) - dz * Math.sin(f.h)) / W + .5, 0, 1), clamp((y - f.y) / H, 0, 1), 1); }, end() { root.remove(g); p.geometry.dispose(); m.dispose(); iron.dispose(); lamp.dispose(); } };
  }
  // ---- the cloud: lumps that swell out of one point, turn slowly, and thin out where the camera is, so that nobody plays blind
  const LUMPS = 15;
  function smoke(f, ours) {
    const L = [], N = typeof gfx === 'number' && gfx < 1 ? 9 : LUMPS; for (let i = 0; i < N; i++) { const a = i * 2.39996, d = i < 5 ? .34 : .72, m = new X.SpriteMaterial({ map: cloud(), transparent: true, depthWrite: false, opacity: 0, rotation: i * 1.7 }), s = new X.Sprite(m), v = .60 + (i % 4) * .07; m.color.setRGB(v, v, v * 1.03); s.renderOrder = 6; root.add(s); L.push({ s, m, x: Math.cos(a) * d * f.r, y: .9 + (i * 7 % 5) * .62, z: Math.sin(a) * d * f.r, k: 5.4 + (i % 3) * 1.1, w: (i % 2 ? 1 : -1) * (.05 + i % 3 * .03) }); }
    return { f, age: 0, tick(dt, cam) { this.age += dt; const u = 1 - Math.exp(-this.age * 3.6), out = clamp(f.t / 1.6, 0, 1); for (const q of L) { q.s.position.set(f.x + q.x * u, f.y + q.y * (.4 + .6 * u) + .25 * Math.sin(this.age * .6 + q.x), f.z + q.z * u); q.s.scale.setScalar(q.k * (.25 + .75 * u) * (1 + .15 * (1 - out))); q.m.rotation += q.w * dt; const d = q.s.position.distanceTo(cam); q.m.opacity = (ours ? .62 : .95) * out * Math.min(1, this.age * 5) * clamp((d - 1.2) / 3.5, .0, 1); } }, end() { for (const q of L) { root.remove(q.s); q.m.dispose(); } } };
  }
  // ---- rings that run out over the ground, and the shapes a dash leaves behind
  const TUBE = () => new X.CylinderGeometry(1, 1, 1, 56, 1, true).translate(0, .5, 0);
  function ring(x, y, z, r, T, tall, hue) { const m = new X.ShaderMaterial({ transparent: true, depthWrite: false, side: X.DoubleSide, blending: X.AdditiveBlending, uniforms: { hue: { value: new X.Color(hue) }, a: { value: 1 } }, vertexShader: VS, fragmentShader: 'uniform vec3 hue;uniform float a;varying vec2 q;void main(){float k=pow(1.-q.y,2.6);gl_FragColor=vec4(mix(hue,vec3(1.),k*k*.6)*k*a,1.);}' }), o = new X.Mesh(TUBE(), m); o.position.set(x, y - .6, z); o.frustumCulled = false; o.renderOrder = 4; o.scale.set(.1, tall, .1); root.add(o); rings.push({ o, m, r, T, t: 0, tall }); }
  function ghost(x, y, z, wait) { const m = new X.SpriteMaterial({ map: glow(), color: HUE.dash, transparent: true, depthWrite: false, blending: X.AdditiveBlending, opacity: 0 }), s = new X.Sprite(m); s.position.set(x, y + .95, z); s.scale.set(1.1, 2.3, 1); root.add(s); ghosts.push({ s, m, t: -wait, T: .42 }); }

  function build(r) { root = r; shown = new Map(); rings = []; ghosts = []; }
  /** Something was just used. c: who, e: what the match said, sys: the smoke and sparks of the guns. */
  function go(e, c, sys, floor) {
    if (!root) return; const { k, x, y, z, h } = e;
    if (k === 'pulse') { ring(x, y, z, 130, 1.5, 9, HUE.pulse); ring(x, y, z, 60, 1.1, 3, HUE.pulse); }
    if (k === 'rush') { ring(x, y, z, 25, .9, 3.4, HUE.rush); ring(x, y, z, 9, .6, 2.4, HUE.rush); for (let i = 0; i < 10; i++) sys.spark(x + Math.random() - .5, y + .3 + Math.random(), z + Math.random() - .5, 1.2); }
    if (k === 'slam') { ring(x, y, z, 10, .5, 2.4, HUE.slam); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, d = 1.2 + i % 3; sys.puff('dust', x + Math.sin(a) * d, floor(x + Math.sin(a) * d, z + Math.cos(a) * d, y) + .3, z + Math.cos(a) * d, Math.sin(a) * 13, 1.6 + Math.random() * 1.5, Math.cos(a) * 13, .7, 3.4, .8 + Math.random() * .4); } for (let i = 0; i < 14; i++) sys.spark(x + Math.random() * 3 - 1.5, y + .3, z + Math.random() * 3 - 1.5, 1.8); }
    if (k === 'smoke') for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; sys.puff('smoke', x, y + .6, z, Math.sin(a) * 7, 1, Math.cos(a) * 7, .6, 3.4, .7); }
  }
  /** The way a dash went, from (x, z) along the heading a. */
  function dash(x, y, z, a, d, sys) { if (!root) return; for (let i = 0; i < 6; i++) ghost(x + Math.sin(a) * d * i / 6, y, z + Math.cos(a) * d * i / 6, i * .035); for (let i = 0; i < 5; i++) sys.puff('dust', x, y + .25, z, -Math.sin(a) * 4 + Math.random() * 2 - 1, .8, -Math.cos(a) * 4 + Math.random() * 2 - 1, .3, 1.5, .45); }
  function tick(dt, sim, cam, team) {
    if (!root) return; for (const f of sim.fields) if (!shown.has(f)) shown.set(f, (f.k === 'wall' ? wall : smoke)(f, f.team === team)); for (const [f, o] of shown) if (!sim.fields.includes(f)) { o.end(); shown.delete(f); if (f.k === 'wall' && !sim.fields.some((q) => q.id === f.id && q.g === f.g)) { const d = Math.hypot(f.x - cam.x, f.z - cam.z); if (d < 90) GUN.own('shieldoff', .7 * Math.min(1, 12 / Math.max(12, d))); } } else o.tick(dt, cam);
    for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += dt; const u = q.t / q.T; if (u >= 1) { root.remove(q.o); q.o.geometry.dispose(); q.m.dispose(); rings.splice(i, 1); continue; } const e = 1 - Math.pow(1 - u, 2.2); q.o.scale.set(q.r * e + .1, q.tall * (1 - .5 * u), q.r * e + .1); q.m.uniforms.a.value = (1 - u) * 1.1; }
    for (let i = ghosts.length - 1; i >= 0; i--) { const q = ghosts[i]; q.t += dt; if (q.t >= q.T) { root.remove(q.s); q.m.dispose(); ghosts.splice(i, 1); } else if (q.t > 0) { q.m.opacity = .55 * (1 - q.t / q.T); q.s.scale.x = 1.1 * (1 - .6 * q.t / q.T); } }
  }
  /** A shot ended on a wall at this place. */
  function struck(x, y, z) { let b = null, bd = 9; for (const o of shown.values()) if (o.struck) { const d = Math.hypot(o.f.x - x, o.f.z - z); if (d < bd) { bd = d; b = o; } } if (b) b.struck(x, y, z); }
  function clear() { for (const o of shown.values()) o.end(); for (const q of rings) q.m.dispose(); for (const q of ghosts) q.m.dispose(); shown.clear(); rings = []; ghosts = []; root = null; }
  window.RIFTSKILL = { build, go, dash, tick, struck, clear, HUE };
})();
