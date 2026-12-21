// Arena gear you can see and hear: armour plates, ram bars, a weapon rack and shield emitters are
// real parts on the car, one stage per level, fitted to each body by casting rays onto it. When a
// part is bought it flies in, locks on with sparks and a mounting sound built from servo, clang,
// impact wrench and power-up, different for each kind of gear.
// Exposes window.GEARKIT {fit(root, carId, gear), remove(root), mount(root, kind), sound(kind, level)}.
(() => {
  if (!window.CARLAB) return;
  const X = THREE, V3 = X.Vector3, PI = Math.PI, LAB = window.CARLAB;
  let MT = null;
  const std = (o) => new X.MeshStandardMaterial(o);
  function hazard() { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#17181b'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#e8a317'; for (let i = -1; i < 5; i++) { g.beginPath(); g.moveTo(i * 32, 32); g.lineTo(i * 32 + 16, 32); g.lineTo(i * 32 + 32, 0); g.lineTo(i * 32 + 16, 0); g.fill(); } const t = new X.CanvasTexture(c); t.encoding = X.sRGBEncoding; t.wrapS = X.RepeatWrapping; return t; }
  const mats = () => MT || (MT = { steel: std({ color: 0x6d747e, metalness: .85, roughness: .38, side: X.DoubleSide }), dark: std({ color: 0x24272c, metalness: .7, roughness: .45 }), bolt: std({ color: 0xb9bec6, metalness: 1, roughness: .25 }), red: std({ color: 0xc02a14, metalness: .3, roughness: .4 }), haz: std({ map: hazard(), metalness: .3, roughness: .5 }), blue: std({ color: 0x0a2036, emissive: 0x0f6cff, emissiveIntensity: 1.5, roughness: .3 }) });

  // Surface of each car in car space, cached per point.
  const probes = {};
  function probe(id) {
    if (probes[id]) return probes[id];
    let list; const mat = new X.MeshBasicMaterial({ side: X.DoubleSide });
    if (id === 'concept' || !LAB.SPEC[id]) { list = []; const r = ORIG.m, back = r.parent ? r.parent.matrixWorld.clone().invert() : new X.Matrix4(); r.updateMatrixWorld(true); r.traverse((o) => { if (!o.isMesh || !o.visible || /Interior|License|Glow/i.test(o.name) || !/Paint|Glass|Trim|Carbon|Black|Plastic/i.test(o.material.name + o.name)) return; const m = new X.Mesh(o.geometry, mat); m.matrixAutoUpdate = false; m.matrix.multiplyMatrices(back, o.matrixWorld); m.matrixWorld.copy(m.matrix); list.push(m); }); }
    else { const G = LAB.bodyGeo(id); list = [G.body, G.cab].map((g) => new X.Mesh(g, mat)); }
    const rc = new X.Raycaster(), memo = {}; const cast = (k, o, d, fb) => { if (memo[k]) return memo[k]; rc.set(o, d); const h = rc.intersectObjects(list)[0]; return memo[k] = h ? h.point : fb; };
    return probes[id] = {
      top: (x, z) => cast(`t${x.toFixed(3)},${z.toFixed(3)}`, new V3(x, 3, z), new V3(0, -1, 0), new V3(x, .8, z)).clone(),
      side: (s, z, y) => cast(`s${s},${z.toFixed(3)},${y.toFixed(3)}`, new V3(3 * s, y, z), new V3(-s, 0, 0), new V3(s * .95, y, z)).clone(),
      face: (s, x, y) => cast(`f${s},${x.toFixed(3)},${y.toFixed(3)}`, new V3(x, y, 4 * s), new V3(0, 0, -s), new V3(x, y, 2.1 * s)).clone(),
    };
  }

  // ---- parts. Each part is a group with userData.from: where it flies in from.
  function parts(id, kind, l) {
    const M = mats(), S = probe(id), out = [];
    const part = (from) => { const g = new X.Group(); g.userData.from = new V3(...from); out.push(g); return g; };
    const add = (p, g, m, x = 0, y = 0, z = 0) => { const o = new X.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }, box = (w, h, d) => new X.BoxGeometry(w, h, d);
    const tube = (p, pts, r, m) => add(p, new X.TubeGeometry(new X.CatmullRomCurve3(pts), Math.max(8, pts.length * 6), r, 8), m);
    // A steel sheet that follows the body, standing `off` proud of it, with an edge and bolts.
    const plate = (p, map, dir, off = .03, nu = 8, nv = 5) => {
      const pos = [], idx = [], d = new V3(...dir), at = (u, v, o) => map(u, v).addScaledVector(d, o), W = nu + 3, H = nv + 3;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const edge = i === 0 || j === 0 || i === W - 1 || j === H - 1, u = Math.max(0, Math.min(1, (i - 1) / nu)), v = Math.max(0, Math.min(1, (j - 1) / nv)), q = at(u, v, edge ? -.01 : off); pos.push(q.x, q.y, q.z); if (i < W - 1 && j < H - 1) { const a = j * W + i; idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); } }
      const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(p, g.toNonIndexed(), M.steel).geometry.computeVertexNormals();
      for (const u of [.07, .5, .93]) for (const v of [.12, .88]) { const q = at(u, v, off + .006), b = add(p, new X.CylinderGeometry(.018, .018, .016, 6), M.bolt); b.position.copy(q); b.quaternion.setFromUnitVectors(new V3(0, 1, 0), d); }
    };
    if (kind === 'armour') {
      for (const s of [-1, 1]) plate(part([s * 2.2, .3, 0]), (u, v) => S.side(s, .62 - 1.05 * u, .3 + .3 * v), [s, 0, 0]);
      if (l > 1) { plate(part([0, 1.8, .6]), (u, v) => S.top(-.42 + .84 * u, 1.12 + .55 * v), [0, 1, 0]); for (const s of [-1, 1]) plate(part([s * 1.8, .8, -.5]), (u, v) => S.top(s * (.6 + .3 * v), -1.05 - .6 * u), [s * .5, .86, 0], .03, 6, 3); }
      if (l > 2) { const p = part([0, 2.2, 0]), zf = .52, zr = -.95; for (const s of [-1, 1]) { const pts = []; for (let k = 0; k <= 8; k++) { const q = S.top(s * .52, zf + (zr - zf) * k / 8); q.y += .055; pts.push(q); } tube(p, pts, .026, M.dark); } for (const z of [zf, -.2, zr]) { const pts = []; for (let k = 0; k <= 6; k++) { const q = S.top(-.52 + 1.04 * k / 6, z); q.y += .055; pts.push(q); } tube(p, pts, .024, M.dark); } plate(p, (u, v) => S.top(-.36 + .72 * u, -.48 + .5 * v), [0, 1, 0], .05); }
    }
    if (kind === 'ram') {
      const fz = (x, y, o) => { const q = S.face(1, x, y); q.z += o; return q; }, xs = [-.86, -.6, -.3, 0, .3, .6, .86], o = (x) => .19 - .05 * Math.abs(x);
      const p = part([0, .2, 2.4]); for (const y of [.27, .47]) { const pts = xs.map((x) => { const q = fz(Math.sign(x) * Math.min(.8, Math.abs(x)), .35, o(x)); q.x = x; q.y = y; return q; }); tube(p, pts, .036, M.dark); }
      for (const x of [-.6, -.22, .22, .6]) { const a = fz(x, .35, o(x)); add(p, box(.05, .26, .05), M.dark, x, .37, a.z); const st = add(p, box(.05, .05, .3), M.dark, x, .3, a.z - .12); st.castShadow = false; }
      if (l > 1) { const q = part([0, .1, 2.6]); for (const x of [-.7, -.42, -.14, .14, .42, .7]) { const a = fz(x, .35, o(x)); add(q, new X.ConeGeometry(.045, .24, 10).rotateX(PI / 2), M.bolt, x, .47, a.z + .13); } }
      if (l > 2) { const q = part([0, -.1, 2.8]); for (const s of [-1, 1]) { const a = fz(0, .3, .42), b = fz(s * .8, .3, .16), len = Math.hypot(.92, a.z - b.z), w = add(q, box(len, .26, .035), M.haz, s * .45, .26, (a.z + b.z) / 2); w.rotation.set(-.28, s * Math.atan2(a.z - b.z, .92), 0, 'YXZ'); add(q, box(.05, .3, .1), M.steel, s * .9, .27, b.z); } }
    }
    if (kind === 'rack') {
      const y = S.top(0, -.62).y, p = part([0, 2.4, -.4]); add(p, box(.62, .05, .5), M.dark, 0, y + .05, -.62); add(p, new X.CylinderGeometry(.13, .17, .12, 18), M.steel, 0, y + .12, -.62);
      if (l === 1) { const q = part([0, 1.6, 1.2]); for (const s of [-1, 1]) { add(q, box(.09, .12, .42), M.dark, s * .1, y + .24, -.62); add(q, new X.CylinderGeometry(.022, .022, .62, 10).rotateX(PI / 2), M.steel, s * .1, y + .25, -.16); add(q, new X.CylinderGeometry(.034, .034, .12, 10).rotateX(PI / 2), M.dark, s * .1, y + .25, .13); } add(q, box(.16, .1, .2), M.haz, 0, y + .24, -.74); }
      else { const n = l, q = part([0, 1.2, -1.8]); for (const s of [-1, 1]) { const w = l === 3 ? .27 : .2, h = l === 3 ? .27 : .2; add(q, box(w, h, .74), M.dark, s * .27, y + .27, -.56); add(q, box(w + .02, .05, .1), M.haz, s * .27, y + .27 + h / 2, -.56); const m = l === 3 ? [[-.06, .06], [.06, .06], [0, -.06]] : [[0, 0]]; for (const [a, b] of m) { const r = l === 3 ? .046 : .07; add(q, new X.CylinderGeometry(r, r, .04, 16).rotateX(PI / 2), M.steel, s * .27 + a, y + .27 + b, -.18); add(q, new X.ConeGeometry(r * .82, .14, 14).rotateX(PI / 2), M.red, s * .27 + a, y + .27 + b, -.1); } } add(q, box(.3, .05, .1), M.steel, 0, y + .24, -.6); }
    }
    if (kind === 'shield') {
      const spots = [[-1, 1.02], [1, 1.02], [-1, -1.72], [1, -1.72]].concat(l > 1 ? [[-1, -.75], [1, -.75]] : []);
      const p = part([0, 2, 0]); for (const [s, z] of spots) { const q = S.top(s * .74, z); add(p, new X.CylinderGeometry(.05, .075, .05, 14), M.dark, q.x, q.y + .02, q.z); add(p, new X.SphereGeometry(.042, 14, 10), M.blue, q.x, q.y + .062, q.z); add(p, new X.TorusGeometry(.066, .01, 8, 20).rotateX(PI / 2), M.blue, q.x, q.y + .05, q.z); }
      if (l > 2) { const g = part([0, 2.2, -1]), q = S.top(0, -1.62); add(g, new X.CylinderGeometry(.13, .18, .1, 20), M.dark, 0, q.y + .04, q.z); add(g, new X.TorusGeometry(.17, .022, 10, 32).rotateX(PI / 2), M.blue, 0, q.y + .14, q.z); add(g, new X.SphereGeometry(.075, 18, 12), M.blue, 0, q.y + .16, q.z); }
    }
    return out.map((g) => { const f = g.userData.from; LAB.mergeParts(g); g.userData.from = f; return g; });
  }

  function remove(root) { const k = root.children.find((c) => c.name === 'gearkit'); if (k) { k.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); root.remove(k); } }
  function fit(root, id, gear) {
    remove(root); if (!gear) return null;
    const kit = new X.Group(); kit.name = 'gearkit'; kit.userData.keep = true;
    for (const k of ['armour', 'ram', 'rack', 'shield']) { const l = Math.max(0, Math.min(3, gear[k] | 0)); if (!l) continue; for (const p of parts(id, k, l)) { p.userData.kind = k; kit.add(p); } }
    root.add(kit); return kit;
  }

  // ---- mounting: parts of `kind` fly in one after another and lock on
  const STAG = .26, FLY = .5, START = .12; let anim = [];
  const flash = document.createElement('canvas'); flash.width = flash.height = 32; { const g = flash.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(.3, '#ffc26a'); r.addColorStop(1, 'rgba(255,90,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); }
  let ftx = null;
  function mount(root, kind) {
    const kit = root.children.find((c) => c.name === 'gearkit'); if (!kit) return 0;
    // Only one mounting at a time: whatever is still flying locks on at once.
    for (const a of anim) { a.p.position.set(0, 0, 0); a.p.rotation.set(0, 0, 0); a.p.visible = true; a.sp.forEach((s) => a.root.remove(s)); } const idle = !anim.length; anim = [];
    const list = kit.children.filter((p) => p.userData.kind === kind), t0 = performance.now(); ftx = ftx || new X.CanvasTexture(flash);
    list.forEach((p, i) => { p.visible = false; anim.push({ root, p, t: t0 + (START + i * STAG) * 1000, hit: false, sp: [], from: p.userData.from }); });
    if (idle && anim.length) requestAnimationFrame(tick); return list.length;
  }
  function tick(now) {
    for (const a of anim) {
      const u = (now - a.t) / 1000 / FLY; if (u < 0) continue;
      const k = Math.min(1, u), e = 1 - k * k * k; a.p.visible = true; a.p.position.copy(a.from).multiplyScalar(e); a.p.rotation.z = e * .25;
      if (k === 1 && !a.hit) { a.hit = true; a.p.position.set(0, 0, 0); a.p.rotation.set(0, 0, 0); const bb = new X.Box3(); a.p.children.forEach((m) => { m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox); }); for (let i = 0; i < 16; i++) { const s = new X.Sprite(new X.SpriteMaterial({ map: ftx, blending: X.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.position.set(bb.min.x + Math.random() * (bb.max.x - bb.min.x), bb.min.y + Math.random() * (bb.max.y - bb.min.y), Math.random() < .5 ? bb.min.z : bb.max.z); s.userData.v = new V3((Math.random() - .5) * 3 + Math.sign(s.position.x), 1 + Math.random() * 2, (Math.random() - .5) * 3); s.scale.setScalar(i < 3 ? .5 : .09); s.userData.big = i < 3; a.root.add(s); a.sp.push(s); } a.last = now; }
      if (a.hit) { const dt = Math.min(.05, (now - a.last) / 1000); a.last = now; const f = (u - 1) * FLY; for (const s of a.sp) { s.userData.v.y -= 7 * dt; if (!s.userData.big) s.position.addScaledVector(s.userData.v, dt); s.material.opacity = Math.max(0, 1 - f / (s.userData.big ? .14 : .5)); } if (f > .5) { a.sp.forEach((s) => { a.root.remove(s); s.material.dispose(); }); a.done = true; } }
    }
    anim = anim.filter((a) => !a.done); if (anim.length) requestAnimationFrame(tick);
  }

  // ---- the mounting sound, timed to the animation (count = how many parts lock on)
  function sound(kind, level, count = 1) {
    let c; try { audio(); c = A; } catch (e) { return false; } if (!c || !snd) return false; if (c.state === 'suspended') c.resume();
    const t0 = c.currentTime + .02, bus = c.createGain(); bus.gain.value = .9; const cmp = c.createDynamicsCompressor(); cmp.threshold.value = -14; cmp.ratio.value = 4; bus.connect(cmp); cmp.connect(snd.out);
    const env = (t, a, peak, d) => { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(bus); return g; };
    const osc = (type, f0, f1, t, d, peak, a = .005, filt) => { const o = c.createOscillator(), g = env(t, a, peak, d); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + d); if (filt) { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filt; f.Q.value = 1.2; o.connect(f); f.connect(g); } else o.connect(g); o.start(t); o.stop(t + a + d + .05); };
    const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), dt = nb.getChannelData(0); for (let i = 0; i < dt.length; i++) dt[i] = Math.random() * 2 - 1;
    const noise = (type, f, q, t, d, peak, a = .002) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = env(t, a, peak, d); s.buffer = nb; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; s.connect(fl); fl.connect(g); s.start(t, Math.random() * .8); s.stop(t + a + d + .05); };
    const clang = (t, f, v, ring = .5) => { osc('sine', 130, 42, t, .22, .9 * v); noise('lowpass', 900, .7, t, .08, .8 * v); [1, 2.32, 3.86, 5.43, 7.1].forEach((r, i) => osc('sine', f * r * (1 + (Math.random() - .5) * .01), f * r * .995, t, ring / (1 + i * .5), .22 * v / (1 + i * .55), .001)); };
    const wrench = (t, n, v = .35) => { for (let i = 0; i < n; i++) { noise('bandpass', 2600, 2.5, t + i * .036, .022, v); osc('square', 190, 150, t + i * .036, .02, v * .3, .002, 900); } };
    const servo = (t, d, f0, f1) => { osc('sawtooth', f0, f1, t, d, .13, .04, f1 * 2.2); osc('square', f0 * 2.01, f1 * 2.01, t, d, .04, .04, f1 * 4); };
    const hit = (i) => t0 + START + FLY + i * STAG, last = hit(Math.max(1, count) - 1), big = 1 + (level - 1) * .12;
    servo(t0, START + FLY, 170, kind === 'rack' ? 520 : 390);
    for (let i = 0; i < Math.max(1, count); i++) clang(hit(i), kind === 'ram' ? 210 / big : kind === 'armour' ? 420 + i * 26 : kind === 'rack' ? 330 : 560, kind === 'shield' ? .4 : .85, kind === 'ram' ? .9 : .45);
    if (kind === 'armour') wrench(last + .16, 7 + level * 3);
    if (kind === 'ram') { wrench(last + .22, 10); clang(last + .66, 160, .6, 1.1); }
    if (kind === 'rack') { servo(last + .14, .3, 480, 260); for (let i = 0; i < level; i++) { noise('highpass', 3200, 1, last + .5 + i * .13, .03, .5); osc('square', 1400, 700, last + .5 + i * .13, .03, .1, .001); } clang(last + .52 + level * .13, 520, .5, .25); }
    if (kind === 'shield' || kind === 'skill') { osc('sine', 110, 660, last + .1, .7, .3, .25); osc('triangle', 220, 1320, last + .1, .7, .13, .3); noise('bandpass', 4200, 6, last + .1, .7, .07, .3);[880, 1320, 1760].forEach((f, i) => osc('sine', f, f, last + .82 + i * .05, .6, .1)); }
    noise('highpass', 3800, .6, last + (kind === 'ram' ? .75 : .55), .35, .09, .03); // air line letting go
    setTimeout(() => { try { cmp.disconnect(); } catch (e) {} }, 5000); return true;
  }
  window.GEARKIT = { fit, remove, mount, sound, probe, get busy() { return anim.length; } };
})();
