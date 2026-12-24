// Finishers: whoever wears a Mythic of level 3 or more ends a knockout in its own way. Claws of fire, a lightning strike, a
// crossed cut in a storm of petals, the falling sword, the jaws, the wings of the dawn. Rivals and friends with a Mythic do it too.
// A card in the lettering of the skin says who is out. Exposes window.FINISH {at(by, x, y, z), card(by, name, sub), show(id, …)}.
(() => {
  if (typeof THREE === 'undefined' || !window.MYTHIC || !window.FORGE) return;
  const X = THREE, V3 = X.Vector3, PI = Math.PI, { light, bolt, ease, rnd, dot, cl, plate } = MYTHIC.kit, D = window.MYTHICDATA, FROM = 3, LEN = 1.9, MAX = 3;
  const root = new X.Group(); root.name = 'finish'; root.userData.garage = 1; S.add(root); const live = [], pool = {};
  const std = (c, o) => new X.MeshStandardMaterial(Object.assign({ color: c, metalness: .5, roughness: .42, side: X.DoubleSide }, o));
  // Solid colour that holds in bright sun, unlike light that is only added on top. INK: the colour of each finisher.
  const ink = (c, o) => new X.MeshBasicMaterial(Object.assign({ color: new X.Color(...c), transparent: true, depthWrite: false, toneMapped: false, fog: false, side: X.DoubleSide }, o)), top = (m, k) => { m.renderOrder = k; return m; };
  const INK = { wyrm: [1, .13, .01], tempest: [.2, .52, 1], ronin: [.72, .012, .03], sunder: [1, .17, .01], hellmaw: [.7, .012, .01], dawnwing: [1, .46, .04] };
  const out = (u, k = 3) => 1 - Math.pow(1 - cl(u), k);
  /** A crescent that swings from one side to the other: R its radius, w how thick it is in the middle. */
  const crescent = (R, w, a = 1.25) => { const A = []; for (let i = 0; i <= 26; i++) { const b = -a + 2 * a * i / 26; A.push([Math.sin(b) * R, Math.cos(b) * R - R * .62]); } for (let i = 26; i >= 0; i--) { const b = -a + 2 * a * i / 26; A.push([Math.sin(b) * R, Math.cos(b) * R - R * .62 - w * Math.pow(Math.max(0, Math.cos(b / a * PI / 2)), 1.3)]); } return plate(A, .001, 0); };
  /** Many small lit pieces that fly out and fall: one mesh of quads that the CPU moves. */
  function chips(G, n, m, size, o = {}) {
    const g = new X.InstancedMesh(o.geo || new X.PlaneGeometry(size, size * (o.long || 1)), m, n), P = [], M4 = new X.Matrix4(), q = new X.Quaternion(), e = new X.Euler(), p = new V3(), s = new V3(); g.frustumCulled = false; G.add(g);
    return { go() { P.length = 0; for (let i = 0; i < n; i++) { const a = rnd(0, PI * 2), r = rnd(.2, o.r || 1.2), k = rnd(.5, 1); P.push({ x: Math.cos(a) * r, y: rnd(.3, o.y || 1.6), z: Math.sin(a) * r, vx: Math.cos(a) * (o.out || 5) * k, vy: rnd(.4, 1) * (o.up || 7), vz: Math.sin(a) * (o.out || 5) * k, a: rnd(0, 6), b: rnd(0, 6), w: rnd(-7, 7), k: rnd(.5, 1.25) }); } }, tick(t, dt) { const drag = Math.exp(-(o.drag || 1.1) * dt); P.forEach((c, i) => { c.vx *= drag; c.vz *= drag; c.vy = c.vy * (o.drag > 1.5 ? drag : 1) - (o.g == null ? 9 : o.g) * dt; c.x += c.vx * dt + (o.sway ? Math.sin(t * 4 + i) * o.sway * dt : 0); c.y = Math.max(.05, c.y + c.vy * dt); c.z += c.vz * dt; c.a += c.w * dt; c.b += c.w * .7 * dt; e.set(c.a, c.b, 0); q.setFromEuler(e); s.setScalar(c.k * cl((LEN - t) * 2.4) + .0001); g.setMatrixAt(i, M4.compose(p.set(c.x, c.y, c.z), q, s)); }); g.instanceMatrix.needsUpdate = true; } };
  }

  // Each: make(G, h) -> play(t, dt). G stands where the car was and faces the camera: x to the right, z toward us.
  const KIND = {
    wyrm(G, h) {
      const a = ink(INK.wyrm), b = ink([1, .72, .2]), A = new X.Group(); A.position.set(0, 1.9, 1.4); A.rotation.z = -.72; G.add(A);
      const cut = [0, 1, 2].map((i) => { const g = new X.Group(), o = top(new X.Mesh(crescent(5.2 - i * .1, .95, 1.0), a), 4), c = top(new X.Mesh(crescent(5.02 - i * .1, .2, .9), b), 5); o.position.y = c.position.y = (i - 1) * 1.45; c.position.z = .02; g.add(o, c); A.add(g); return g; });
      const F2 = FORGE.flames(Array.from({ length: 26 }, (_, i) => { const q = i / 26 * PI * 2, r = 1.0 + (i % 3) * .55; return [Math.cos(q) * r, 0, Math.sin(q) * r, 0, 1.9 + (i % 4) * .55, 0, .75]; }), 'fire'); G.add(F2); const E = chips(G, 46, ink([1, .34, .03]), .13, { up: 11, out: 6, g: 5 });
      return { start: E.go, play(t, dt) { cut.forEach((c, i) => { const u = (t - i * .085) / .75; c.visible = u > 0 && u < 1; c.scale.set(.25 + out(u * 3.2) * .9, 1 - .35 * u, 1); c.position.x = -2.4 + out(u * 3) * 2.7; }); a.opacity = 1 - cl((t - .35) / .6); b.opacity = 1 - cl((t - .22) / .5); const f = ease(.12, .32, t) * (1 - ease(.9, 1.6, t)); F2.visible = f > .01; F2.scale.set(1 + .5 * t, .01 + f * 1.25, 1 + .5 * t); E.tick(t, dt); } };
    },
    tempest(G, h) {
      // The white core follows the first blue bolt: the same path, a third as wide.
      const copyIn = (a, b) => { const p = a.geometry.attributes.position.array, q = b.geometry.attributes.position.array; for (let i = 0; i < 15 * 24; i += 6) for (let c = 0; c < 3; c++) { const m = (p[i + c] + p[i + 3 + c]) / 2, d = (p[i + c] - p[i + 3 + c]) / 6; q[i + c] = m + d; q[i + 3 + c] = m - d; } };
      const B = top(bolt(8, 15, h), 4), W = top(bolt(2, 15, [1, 1, 1]), 5), fl = new X.Mesh(new X.PlaneGeometry(9, 5), light([.3, .6, 1], .6, { map: dot() })), gr = new X.Mesh(new X.PlaneGeometry(12, 12).rotateX(-PI / 2), light([.3, .6, 1], .8, { map: dot() })); B.material = ink(INK.tempest); W.material = ink([1, 1, 1]); fl.position.y = 2.4; gr.position.y = .08; G.add(B, W, fl, gr); let next = 0; const E = chips(G, 40, ink([.55, .82, 1]), .13, { up: 9, out: 9, g: 12 });
      return { start() { next = 0; E.go(); }, play(t, dt) { const on = t < .95; B.visible = W.visible = on && Math.sin(t * 47) > -.75; if (on && t >= next) { next = t + rnd(.04, .1); const x = rnd(-.7, .7), z = rnd(-.7, .7), T = [x + rnd(-6, 6), 38, z - 3]; for (let i = 0; i < 2; i++) { const y = rnd(-.4, .4); B.userData.draw(i, T, [x + y, 0, z], 1.1, i ? .1 : .3); if (!i) copyIn(B, W); } for (let i = 2; i < 8; i++) { const a = rnd(0, PI * 2), r = rnd(3, 6.5); B.userData.draw(i, i < 5 ? [x, .3, z] : [x * .5, rnd(5, 15), z], [Math.cos(a) * r, i < 5 ? .15 : rnd(3, 12), Math.sin(a) * r], .55, .07); } B.userData.done(); W.userData.done(); } const f = (1 - cl(t / 1.05)) * (B.visible ? 1 : .45); fl.material.opacity = f; gr.material.opacity = f * .9; fl.visible = gr.visible = f > .01; E.tick(t, dt); } };
    },
    ronin(G, h) {
      const a = ink(INK.ronin), w = ink([1, .93, .9]), A = new X.Group(); A.position.set(0, 1.5, 1.2); G.add(A); const cut = [-.62, .62].map((r) => { const g = new X.Group(), o = top(new X.Mesh(crescent(6.6, .8, 1.12), a), 4), c = top(new X.Mesh(crescent(6.6, .17, 1.12), w), 5); c.position.z = .02; g.rotation.z = r; g.add(o, c); A.add(g); return g; });
      const P = chips(G, 110, ink([.78, .03, .06], { transparent: false, depthWrite: true }), .3, { long: .62, up: 8.5, out: 7, g: 1.5, drag: 2.2, sway: 1.6, y: 2.4 });
      return { start: P.go, play(t, dt) { cut.forEach((c, i) => { const u = (t - .02 - i * .2) / .62; c.visible = u > 0 && u < 1; c.scale.set(.15 + out(u * 4) * 1, 1 - .4 * u, 1); c.position.x = (i ? 1 : -1) * (1 - out(u * 4)) * 4; }); a.opacity = 1 - cl((t - .45) / .5); w.opacity = 1 - cl((t - .32) / .45); P.tick(t, dt); } };
    },
    sunder(G, h) {
      const steel = std(0x101014, { metalness: .8, roughness: .34 }), hot = ink(INK.sunder), hilt = std(0x2a1c14, { roughness: .6 }), W = new X.Group(); W.scale.setScalar(1.35); G.add(W);
      W.add(new X.Mesh(plate([[0, -.9], [.3, .5], [.52, 2], [.6, 4.4], [.86, 5.3], [.4, 5.9], [-.4, 5.9], [-.86, 5.3], [-.6, 4.4], [-.36, 3.3], [-.52, 2.9], [-.5, 2], [-.3, .5]], .16, .05), steel)); for (const s of [-1, 1]) { const l = new X.Mesh(plate([[0, .1], [.1, 1.3], [-.06, 2.4], [.14, 3.5], [0, 5.5], [-.1, 3.6], [-.2, 2.5], [-.04, 1.2]], .001, 0), hot); l.position.z = s * .15; top(l, 4); W.add(l); }
      W.add(new X.Mesh(plate([[-1.35, 5.95], [-1.1, 5.7], [1.1, 5.7], [1.35, 5.95], [1.0, 6.2], [-1.0, 6.2]], .34, .05), hilt), new X.Mesh(new X.CylinderGeometry(.13, .15, 1.5, 10).translate(0, 6.9, 0), hilt), new X.Mesh(new X.OctahedronGeometry(.27).translate(0, 7.8, 0), hot)); W.rotation.z = .12; W.rotation.y = .5;
      const pos = []; for (let k = 0; k < 9; k++) { let a = k / 9 * PI * 2 + rnd(-.2, .2), x = 0, z = 0, w = .34; for (let j = 0; j < 6; j++) { const l = rnd(.7, 1.25), x1 = x + Math.cos(a) * l, z1 = z + Math.sin(a) * l, nx = -Math.sin(a) * w, nz = Math.cos(a) * w, w1 = w * .74, mx = -Math.sin(a) * w1, mz = Math.cos(a) * w1; pos.push(x - nx, 0, z - nz, x + nx, 0, z + nz, x1 + mx, 0, z1 + mz, x - nx, 0, z - nz, x1 + mx, 0, z1 + mz, x1 - mx, 0, z1 - mz); x = x1; z = z1; w = w1; a += rnd(-.7, .7); } } const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); const crack = top(new X.Mesh(g, ink(INK.sunder)), 3); crack.position.y = .1; G.add(crack);
      const E = chips(G, 34, std(0x17171b, { emissive: 0x401003 }), .3, { geo: new X.TetrahedronGeometry(.24), up: 10, out: 7, g: 16 }); let hit = false;
      return { start() { E.go(); hit = false; }, play(t, dt) { const T = .2, k = cl(t / T); W.position.y = 26 * (1 - k * k) - 9.6 * ease(1.2, 1.85, t); W.position.x = (1 - k) * 3; W.visible = t < 1.86; if (k >= 1 && !hit) { hit = true; shake = Math.max(shake, .5); } const c = out((t - T) * 4); crack.visible = c > 0; crack.scale.set(c, 1, c); crack.material.opacity = 1 - ease(.9, 1.8, t); hot.opacity = 1 - ease(1.3, 1.8, t) * .8; if (t > T) E.tick(t, dt); } };
    },
    hellmaw(G, h) {
      const bone = std(0xe6d9bd, { metalness: 0, roughness: .5 }), gum = std(0x0a0202, { metalness: .1, roughness: .55, emissive: 0x140101 }), glow = new X.Mesh(new X.PlaneGeometry(9, 9).rotateX(-PI / 2), light(INK.hellmaw, 1.5, { map: dot() })), O = new X.Group(); glow.position.y = .1; G.add(glow, O); O.rotation.y = .5; O.scale.setScalar(1.25);
      const jaw = [-1, 1].map((s) => { const J = new X.Group(); J.position.set(s * 3.1, 0, 0); const curve = new X.CatmullRomCurve3([new V3(0, 0, -2.7), new V3(s * -.15, 2.3, -2.2), new V3(0, 3.5, 0), new V3(s * -.15, 2.3, 2.2), new V3(0, 0, 2.7)]); J.add(new X.Mesh(new X.TubeGeometry(curve, 30, .46, 9), gum)); for (let i = 0; i < 9; i++) { const p = curve.getPoint((i + .5) / 9), L = i === 2 || i === 6 ? 2.35 : 1.45 + .3 * (i % 2), c = new X.Mesh(new X.ConeGeometry(.27, L, 7).translate(0, L / 2, 0).rotateZ(s * PI / 2 * .86), bone); c.position.copy(p); c.position.x -= s * .1; J.add(c); if (i % 2) { const q = new X.Mesh(new X.ConeGeometry(.17, .95, 6).translate(0, .5, 0), bone); q.position.copy(p); q.lookAt(p.x, p.y * 2 + 1.5, p.z * 1.7); q.rotateX(PI / 2); J.add(q); } } O.add(J); return J; }); const E = chips(G, 40, ink([.8, .03, .02]), .17, { up: 9, out: 5, g: 9 }); let hit = false;
      return { start() { E.go(); hit = false; }, play(t, dt) { const up = ease(0, .16, t) * (1 - ease(1.3, 1.85, t)), shut = Math.pow(cl((t - .16) / .15), 2), again = ease(.62, .72, t) * (1 - ease(.76, .86, t)); jaw.forEach((J, i) => { const s = i ? 1 : -1; J.rotation.z = -s * (1.15 - 1.72 * shut + .55 * again) * (1); J.position.y = -4.2 * (1 - up) - .2; J.position.x = s * (3.1 - .35 * shut); J.visible = t < 1.86; }); if (shut >= 1 && !hit) { hit = true; shake = Math.max(shake, .4); } glow.material.opacity = ease(.1, .3, t) * (1 - ease(.9, 1.6, t)) * .8; if (t > .28) E.tick(t, dt); } };
    },
    dawnwing(G, h) {
      const gold = ink(INK.dawnwing), white = ink([1, .93, .74]), W = [-1, 1].map((s) => { const g = new X.Group(); g.position.set(s * .25, 1.7, -.4); G.add(g); const L = []; for (let i = 0; i < 9; i++) { const l = 5.6 - i * .42, w = .36, f = new X.Group(), P = [[0, -w * .4], [l * .55, -w], [l, 0], [l * .6, w * .55], [0, w * .5]].map(([x, y]) => [s * x, y]); f.add(top(new X.Mesh(plate(P, .001, 0), gold), 22 - i * 2), top(new X.Mesh(plate(P.map(([x, y]) => [x * .94 + s * .06, y * .62 + .04]), .001, 0), white), 23 - i * 2)); f.children[1].position.z = .02; f.position.z = -i * .03; g.add(f); L.push(f); } return L; });
      const sun = new X.Group(); sun.position.set(0, 3.1, -.9); G.add(sun); const sm = ink([1, .55, .08]), rays = ink([1, .7, .22]); sun.add(new X.Mesh(new X.RingGeometry(2.05, 2.3, 60), sm), new X.Mesh(new X.RingGeometry(1.86, 1.92, 60), sm)); for (let i = 0; i < 16; i++) { const o = new X.Mesh(plate([[-.13, 2.5], [0, i % 2 ? 3.3 : 4.3], [.13, 2.5]], .001, 0), rays); o.rotation.z = i / 16 * PI * 2; sun.add(o); } const E = chips(G, 44, ink([1, .62, .16]), .2, { long: 2.2, up: 7, out: 5, g: .4, drag: 1.9, sway: 1.1 });
      return { start: E.go, play(t, dt) { const o = out(t / .42), end = 1 - ease(1.15, 1.8, t); W.forEach((L, j) => { const s = j ? 1 : -1; L.forEach((f, i) => { f.rotation.z = s * ((1.18 - i * .19) * o - .15 * Math.sin(t * 5) * o * (1 - i / 14) + .5 * (1 - o)); f.scale.setScalar(.05 + .95 * out((t - i * .012) / .4)); }); }); gold.opacity = end; white.opacity = end; const k = out((t - .1) / .5); sun.scale.setScalar(.001 + k); sun.position.y = .5 + 2.6 * k; sun.rotation.z = t * .5; sm.opacity = rays.opacity = end; E.tick(t, dt); } };
    },
  };

  function build(id) {
    const h = D.of(id).hue, G = new X.Group(); G.visible = false; root.add(G); const k = KIND[id](G, h), rings = [0, 1].map((i) => { const o = top(new X.Mesh(new X.RingGeometry(i ? .975 : .955, 1, 72).rotateX(-PI / 2), ink(INK[id])), 2); o.position.y = .12; G.add(o); return o; }), pil = new X.Mesh(new X.PlaneGeometry(12, 5.6), light(INK[id], .55, { map: dot() })); pil.position.set(0, 2.75, -1.2); G.add(pil); if (window.CARLAB) G.traverse((o) => { o.castShadow = false; });
    return { id, G, k, rings, pil, t: 9, busy: false };
  }
  /** Plays the finisher of a Mythic at a place. */
  function show(id, x, y, z) {
    if (!KIND[id]) return null; if (live.length >= MAX) stop(live[0]); const L = pool[id] || (pool[id] = []); let f = L.find((q) => !q.busy); if (!f) { f = build(id); L.push(f); }
    f.busy = true; f.t = 0; f.G.visible = true; f.G.position.set(x, y, z); f.G.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z); f.k.start(); live.push(f); step1(f, 0); MYTHIC.sound({ id, root: f.G }, 'win'); return f;
  }
  const stop = (f) => { f.busy = false; f.G.visible = false; const i = live.indexOf(f); if (i >= 0) live.splice(i, 1); };
  function step1(f, dt) { f.t += dt; const t = f.t; if (t > LEN) return stop(f); f.k.play(t, dt); f.rings.forEach((o, i) => { const u = (t - .08 - i * .14) / .8; o.visible = u > 0 && u < 1; if (o.visible) { o.scale.setScalar(1 + out(u) * (8 + i * 3)); o.material.opacity = Math.pow(1 - u, 1.6) * .85; } }); const a = ease(0, .12, t) * (1 - ease(.4, 1.2, t)); f.pil.material.opacity = a * .8; f.pil.visible = a > .01; }
  const tick = (dt) => { for (const f of live.slice()) step1(f, dt); };
  /** What a car wears, if that is enough for a finisher. */
  const of = (g) => { const C = g && MYTHIC.fitted.get(g); return C && C.l >= FROM ? C.id : ''; };
  /** Somebody (their car's group) has finished somebody off here. True when a finisher plays. */
  function at(by, x, y, z) { const id = of(by); if (!id || Math.hypot(cam.position.x - x, cam.position.z - z) > 190) return false; show(id, x, y, z); return true; }

  // The card: only for the player's own knockouts. It takes the place of the plain words, so the screen stays clear.
  const css = document.createElement('style'); css.textContent = `#fin{position:absolute;left:50%;top:calc(21% + var(--t,0px));transform:translate(-50%,0);z-index:5;pointer-events:none;text-align:center;opacity:0;transition:opacity .25s;padding:10px 60px 12px;background:radial-gradient(closest-side,#000000a8,#0000)}#fin.on{opacity:1}.gun-race #fin{top:calc(30% + var(--t,0px))}
#fin small{display:block;font:800 11px/1 Inter,system-ui,sans-serif;letter-spacing:.34em;color:#fff;text-shadow:0 1px 6px #000;margin-bottom:5px}#fin b{display:block;font:italic 900 min(11vmin,50px)/1 Inter,system-ui,sans-serif;letter-spacing:1px;padding:0 .12em .06em;background-size:100% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;white-space:nowrap}
#fin i{display:block;font:600 13px/1.2 Inter,system-ui,sans-serif;color:#fff;text-shadow:0 1px 6px #000,0 0 2px #000;margin-top:4px}#fin.on b{animation:fin .42s cubic-bezier(.2,1.6,.4,1)}@keyframes fin{0%{transform:scale(2.1);opacity:0}60%{opacity:1}100%{transform:none}}`; document.head.append(css);
  let el = null, off = 0;
  function card(by, name, sub) {
    const id = of(by); if (!id || by !== car) return false; if (!el) { el = document.createElement('div'); el.id = 'fin'; el.setAttribute('role', 'status'); $('stage').append(el); } const m = D.of(id), c = m.hue.map((v) => Math.round(255 * v)).join(); el.className = ''; el.innerHTML = '<small></small><b></b><i></i>'; const [s, b, i] = el.children; s.textContent = m.name.toUpperCase(); b.textContent = name; i.textContent = sub || ''; b.style.backgroundImage = `url(${window.MYTHPAGE ? MYTHPAGE.fill(m) : ''})`; b.style.filter = `drop-shadow(0 0 1px rgba(${c},1)) drop-shadow(0 2px 10px rgba(${c},.7))`; void el.offsetWidth; el.className = 'on'; clearTimeout(off); off = setTimeout(() => { el.className = ''; }, 2100); return true;
  }
  /** In the Market: behind the car, seen from where the camera stands. */
  function preview(id) { const a = Math.atan2(car.position.x - cam.position.x, car.position.z - cam.position.z); return show(id, car.position.x + Math.sin(a) * 5.4, car.position.y, car.position.z + Math.cos(a) * 5.4); }
  /** Built while a match loads, so that the first knockout does not wait for it. */
  function warm(groups) { const L = [...new Set(groups.map(of).filter(Boolean))]; for (const id of L) { if (pool[id]) continue; const f = build(id); pool[id] = [f]; f.G.position.set(0, -500, 0); f.G.visible = true; f.k.start(); step1(f, .3); try { R.compile(S, cam); } catch (e) {} f.G.visible = false; f.t = 9; } }
  window.FINISH = { FROM, at, card, show, preview, tick, warm, of, clear() { live.slice().forEach(stop); if (el) el.className = ''; }, get live() { return live; } };
})();
