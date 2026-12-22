// Keeps the frame rate steady.
//  - Cars far away lose what nobody could see: parts smaller than a couple of pixels, and most of
//    the triangles in the bodywork. Parts hidden inside a car no longer cast shadows.
//  - Quality steps down one notch at a time when frames run late, and stays down: a level that was
//    too slow is not tried again for a while, so the picture never flickers between two settings.
//    If no notch helps, something else is the limit and the picture quality goes back up.
// Exposes window.smooth {frame(), stats, level, thin(geometry, cell)}.
(() => {
  if (typeof R === 'undefined' || typeof bots === 'undefined') return;
  const X = THREE, get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, q) => { try { localStorage.setItem(k, q); } catch (e) {} };

  // ---- quality notches: share of the full sharpness, and whether the photographic effects are on
  const HIGH = [[1, 1], [.85, 1], [1, 0], [.85, 0], [.7, 0], [.55, 0]], PLAIN = [[1, 0], [.85, 0], [.7, 0], [.55, 0]];
  const steps = () => gfx === 2 && window.fx && window.fx.user && !window.fx.forced && R.capabilities.isWebGL2 ? HIGH : PLAIN;
  let at = 0, list = steps(), key = '', best = -1, bestT = 0, lock = 0, from = null, idle = 0, t0 = 0, n = 0, sum = 0, quick = 99, base = 16.7, scene = '', hold = 0;
  const now = () => performance.now(), kind = () => gfx + ':' + (list === HIGH ? 'h' : 'p');
  function apply() {
    const [q, f] = list[at]; if (window.fx && list === HIGH) window.fx.slow = !f;
    res = Math.max(Math.min(cap, .6), cap * q); if (Math.abs(R.getPixelRatio() - res) > .01) R.setPixelRatio(res);
  }
  function go(k) { at = Math.max(0, Math.min(list.length - 1, k)); apply(); put('apex-smooth', kind() + ':' + at); hold = now() + 700; clear(); }
  const clear = () => { t0 = 0; n = 0; sum = 0; quick = 99; };
  function judge(ms) {
    const late = ms > Math.max(20.5, base * 1.22), T = now();
    if (from) {                                                          // did the last notch down help?
      // A frame waits for the screen, so nothing shows until it fits the next slot: try every notch before giving up.
      if (ms <= from.ms * .93) from = null;
      else if (at === list.length - 1) { const k = from.at; from = null; lock = T + 600000; best = -1; return go(k); }
    }
    if (late && T > lock && at < list.length - 1) { from = from || { at, ms }; from.ms = Math.min(from.ms, ms); best = at; bestT = T + 180000; idle = 0; return go(at + 1); }
    if (!late) from = null;
    idle = ms < base * 1.1 ? idle + 1 : 0;
    if (idle >= 8 && at > 0 && (at - 1 > best || T > bestT)) { idle = 0; go(at - 1); }
  }
  /** Once a frame: watch the time between frames. */
  let last = 0;
  function frame() {
    const T = now(), dt = T - last; last = T;
    list = steps(); const k = kind() + ':' + cap; if (k !== key) { const s = (get('apex-smooth') || '').split(':'); at = !key && s[0] + ':' + s[1] === kind() ? Math.min(list.length - 1, +s[2] || 0) : 0; key = k; best = -1; from = null; apply(); hold = T + 1500; clear(); }
    // Loading, or a new scene building its shaders: not a fair moment to judge.
    const sc = garage ? 'g' : (window.arena && window.arena.on ? 'a' : 'r') + (run ? 1 : 0); if (sc !== scene) { scene = sc; hold = T + 2500; clear(); }
    if (dt > 400 || document.hidden || document.getElementById('ld') || T < hold) return clear();
    if (!t0) t0 = T; n++; sum += dt; quick = Math.min(quick, dt);
    if (n >= 12 && T - t0 > 1500) { const ms = sum / n; base = Math.max(6, Math.min(16.7, Math.min(base + .2, quick * 1.05))); clear(); judge(ms); }
  }

  // ---- lighter cars in the distance
  /** The same surface with every vertex snapped to a grid of `cell` metres and the collapsed triangles dropped. */
  function thin(g, cell) {
    const p = g.attributes.position, idx = g.index, N = p.count, map = new Map(), to = new Int32Array(N), keep = [];
    for (let i = 0; i < N; i++) {
      const nr = g.attributes.normal, side = nr ? (nr.getX(i) > .5 ? 1 : nr.getX(i) < -.5 ? 2 : 0) + (nr.getY(i) > .5 ? 3 : nr.getY(i) < -.5 ? 6 : 0) + (nr.getZ(i) > .5 ? 9 : nr.getZ(i) < -.5 ? 18 : 0) : 0;
      const k = (Math.round(p.getX(i) / cell) + 512) + (Math.round(p.getY(i) / cell) + 512) * 1024 + (Math.round(p.getZ(i) / cell) + 512) * 1048576 + side * 1073741824;
      let j = map.get(k); if (j === undefined) { j = keep.length; map.set(k, j); keep.push(i); } to[i] = j;
    }
    const out = [], M = idx ? idx.count : N; for (let i = 0; i < M; i += 3) { const a = to[idx ? idx.getX(i) : i], b = to[idx ? idx.getX(i + 1) : i + 1], c = to[idx ? idx.getX(i + 2) : i + 2]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
    const r = new X.BufferGeometry(); for (const nm in g.attributes) { const s = g.attributes[nm], z = s.itemSize, arr = new Float32Array(keep.length * z); keep.forEach((v0, j) => { for (let q = 0; q < z; q++) arr[j * z + q] = q === 0 ? s.getX(v0) : q === 1 ? s.getY(v0) : q === 2 ? s.getZ(v0) : s.getW(v0); }); r.setAttribute(nm, new X.BufferAttribute(arr, z)); }
    r.setIndex(out); r.boundingSphere = g.boundingSphere && g.boundingSphere.clone(); return r;
  }
  const lows = new WeakMap(), sc3 = new X.Vector3(), tris = (g) => (g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0) / 3;
  const FAR = 38, HIDE = .007, seen = new Map();
  let todo = [];
  function parts(b) {                                                    // the car's meshes with their sizes, listed again when it is restyled
    const c = seen.get(b), T = now(); if (c && T < c.until) return c.list;
    const L = []; b.g.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.geometry.attributes.position) return;
      if (o.userData.full && o.geometry !== o.userData.full && o.geometry !== lows.get(o.userData.full)) o.userData.full = null;   // restyled
      const full = o.userData.full || o.geometry; if (!full.boundingSphere) full.computeBoundingSphere(); o.getWorldScale(sc3);
      const r = full.boundingSphere.radius * Math.max(sc3.x, sc3.y, sc3.z), big = tris(full) > 3000 && !Object.keys(full.morphAttributes || {}).length; if (big && !lows.has(full) && !todo.includes(full)) todo.push(full);
      L.push({ o, r: /^(Rim|Tire)/.test(o.material.name) ? r * 2 : r, full, big });
    });
    seen.set(b, { list: L, until: T + 900 + Math.random() * 300 }); return L;
  }
  let tick = 0;
  function cars() {
    const k = bots.length && tick % bots.length, b = bots[k]; if (!b || !b.g.visible) return;
    const d = b.g.position.distanceTo(cam.position) * (cam.fov ? cam.fov / 60 : 1), near = garage || (typeof cer !== 'undefined' && cer);
    for (const q of parts(b)) {
      q.o.layers.mask = near || q.r > d * HIDE ? 1 : 0;
      if (q.big) { const low = lows.get(q.full), g = !near && low && d > (q.o.geometry === low ? FAR - 4 : FAR) ? low : q.full; if (q.o.geometry !== g) { q.o.userData.full = q.full; q.o.geometry = g; } }
    }
  }
  // Parts nobody sees the shadow of: anything small, or inside the car.
  function shade() { if (typeof car === 'undefined' || !car) return; car.traverse((o) => { if (!o.isMesh || !o.castShadow || o.userData.sh === o.geometry) return; o.userData.sh = o.geometry; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); o.getWorldScale(sc3); if (g.boundingSphere.radius * Math.max(sc3.x, sc3.y, sc3.z) < .3 || /^(Interior|Dash|Floor|Brake$|Disc|Hardware|Glass|Rim2)/.test(o.material.name || '')) o.castShadow = false; }); }

  function each() {
    tick++; frame(); cars();
    // Trees, posts and crowds are many copies in one mesh; three.js measures only the first copy and would hide the rest with it.
    if (tick % 45 === 1 && typeof S !== 'undefined') for (const o of S.children) if (o.isInstancedMesh) o.frustumCulled = false;
    if (tick % 45 === 0) shade();
    if (todo.length && tick % 4 === 0) { const g = todo.shift(); try { const low = thin(g, .085); lows.set(g, tris(low) < tris(g) * .6 ? low : g); } catch (e) { lows.set(g, g); } }
  }
  window.smooth = { frame: each, thin, judge, get level() { return at; }, get levels() { return list; }, get base() { return base; }, get waiting() { return todo.length; } };
})();
