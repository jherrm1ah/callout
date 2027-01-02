// Keeps the frame rate steady.
//  - Cars far away lose what nobody could see: parts smaller than a couple of pixels, and most of
//    the triangles in the bodywork. Parts hidden inside a car no longer cast shadows.
//  - Quality steps down one notch at a time when frames run late, and stays down: a level that was
//    too slow is not tried again for a while, so the picture never flickers between two settings.
//    On Riftfall's island each notch also thins the grass, the undergrowth and the tree shadows (RIFTMAP.ease).
//    If no notch reaches 60, the game holds an even 30 instead of jumping about between the two.
//  - Cars in the distance are drawn as their paint and one simple piece instead of some forty parts.
//  - Close cars look exactly the same, but parts of one material are drawn together.
//  - Without real shadows, a soft one keeps the cars on the ground.
// Exposes window.smooth {frame(), skip(now), stats, level, thin(geometry, cell), person(group)}.
(() => {
  if (typeof R === 'undefined' || typeof bots === 'undefined') return;
  const X = THREE, get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, q) => { try { localStorage.setItem(k, q); } catch (e) {} };

  // ---- quality notches: share of the full sharpness, the photographic effects, real shadows
  const HIGH = [[1, 1, 1], [1, 0, 1], [.85, 0, 1], [1, 0, 0], [.85, 0, 0], [.7, 0, 0], [.55, 0, 0]], PLAIN = [[1, 0, 0], [.85, 0, 0], [.7, 0, 0], [.55, 0, 0]];
  const steps = () => gfx === 2 ? HIGH : PLAIN;
  let at = 0, list = steps(), key = '', best = -1, bestT = 0, lock = 0, from = null, idle = 0, t0 = 0, n = 0, sum = 0, quick = 99, base = 16.7, scene = '', hold = 0;
  const now = () => performance.now(), kind = () => gfx + ':' + (list === HIGH ? 'h' : 'p');
  // ---- frame pacing: 60 a second, or an even 30 when 60 cannot be held (or the player asks for it)
  const DAY = 864e5; let half = Date.now() - (+get('apex-half') || 0) < DAY, only30 = get('apex-rate') === '30', raw = 0, drawn = 0, gaps = [], refresh = 16.7;
  const slowly = () => half || only30, every = () => slowly() ? Math.max(1, Math.round(33.3 / refresh)) : refresh < 8.9 ? 2 : 1;
  /** Called with each screen refresh; true when this one should be left out. */
  /** The lobby with nothing moving in it: thirty pictures a second, which leaves the phone cool and the menus quick. */
  const resting = () => typeof garage !== 'undefined' && garage && !!(window.GARAGE && GARAGE.still); let rested = -1e9;
  function skip(T) {
    const d = T - raw; raw = T; if (d > 3 && d < 60) gaps.push(d);
    if (gaps.length >= 90) { gaps.sort((a, b) => a - b); const g = gaps[9]; refresh = [6.9, 8.3, 11.1, 16.7].reduce((a, b) => Math.abs(b - g) < Math.abs(a - g) ? b : a); gaps = []; }
    if (resting() && T - drawn < 30) return true;
    const n = every(); if (n > 1 && T - drawn < (n - .5) * refresh) return true;
    drawn = T; return false;
  }
  const end = () => list.length - (slowly() ? 1 : 2);                    // the blurriest notch is only for phones that miss 30
  function apply() {
    const [q, f, sh] = list[at]; if (window.fx && list === HIGH) window.fx.slow = !f;
    if (typeof sun !== 'undefined' && sun.castShadow !== !!(sh && gfx === 2)) sun.castShadow = !!(sh && gfx === 2);
    if (window.RIFTMAP && RIFTMAP.ease) RIFTMAP.ease((list === HIGH ? [0, 0, 1, 1, 2, 2, 2] : [0, 1, 2, 2])[at] || 0);          // the island thins out its grass, bushes and tree shadows as well
    res = Math.max(Math.min(cap, .6), cap * q); if (Math.abs(R.getPixelRatio() - res) > .01) R.setPixelRatio(res);
  }
  function go(k) { at = Math.max(0, Math.min(end(), k)); apply(); put('apex-smooth', kind() + ':' + at); hold = now() + 700; clear(); }
  const clear = () => { t0 = 0; n = 0; sum = 0; quick = 99; };
  function judge(ms) {
    const late = ms > Math.max(20.5, base * 1.22), T = now();
    if (from) {                                                          // did the last notch down help?
      // A frame waits for the screen, so nothing shows until it fits the next slot: try every notch before giving up.
      if (ms <= from.ms * .93) from = null;
      else if (at >= end()) { const k = from.at; from = null; best = -1; if (slowly()) lock = T + 600000; else hold30(); return go(k); }
    }
    if (late && at >= end() && !slowly()) { hold30(); best = -1; return go(list.length >> 1); }
    if (late && T > lock && at < end()) { from = from || { at, ms }; from.ms = Math.min(from.ms, ms); best = at; bestT = T + 600000; idle = 0; return go(at + 1); }
    if (!late) from = null;
    idle = ms < base * 1.1 ? idle + 1 : 0;
    if (idle >= 8 && at > 0 && (at - 1 > best || T > bestT)) { idle = 0; go(at - 1); }
  }
  function hold30() { half = true; lock = 0; from = null; put('apex-half', Date.now()); }
  /** Once a frame: watch the time between frames. */
  let last = 0;
  function frame() {
    const T = now(), dt = T - last; last = T;
    list = steps(); const k = kind() + ':' + cap; if (k !== key) { const s = (get('apex-smooth') || '').split(':'); if (key && half) { half = false; put('apex-half', 0); } at = !key && s[0] + ':' + s[1] === kind() ? Math.min(end(), +s[2] || 0) : 0; key = k; best = -1; from = null; apply(); hold = T + 1500; clear(); }
    if (resting()) rested = T; if (T - rested < 250) { hold = Math.max(hold, T + 700); clear(); }      // slow on purpose: says nothing about the phone
    // Loading, or a new scene building its shaders: not a fair moment to judge.
    const sc = garage ? 'g' : (window.arena && window.arena.on ? 'a' : 'r') + (run ? 1 : 0); if (sc !== scene) { if (sc[0] !== scene[0] && sc[0] === 'r' && R.compile) try { R.compile(S, cam); } catch (e) {} scene = sc;     // anything new since the garage
      hold = T + 2500; clear(); }
    if (dt > 400 || document.hidden || document.getElementById('ld') || T < hold) return clear();
    if (!t0) t0 = T; n++; sum += dt; quick = Math.min(quick, dt);
    if (n >= 12 && T - t0 > 1500) { const ms = sum / n; base = slowly() ? every() * refresh : Math.max(6, Math.min(16.7, Math.min(base + .2, quick * 1.05))); clear(); judge(ms); }
  }

  // ---- what is not drawn is not worked out either
  // Before each picture three.js finds the place of every part of every car, the hidden ones too: more than a third of them
  // on Riftfall's island. Those are left out there, and caught up with (`late`) as soon as they show again. Only for the
  // picture itself: code that asks for the place of one thing by itself still gets all of it.
  const O3 = X.Object3D && X.Object3D.prototype, place0 = O3 && O3.updateMatrixWorld; let lean = false;
  if (O3) O3.updateMatrixWorld = function (force) {
    if (!lean) return place0.call(this, force);
    if (this.matrixAutoUpdate) this.updateMatrix();
    if (this.matrixWorldNeedsUpdate || force) { if (this.parent === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); this.matrixWorldNeedsUpdate = false; force = true; }
    for (let i = 0, L = this.children, n = L.length; i < n; i++) { const c = L[i]; if (!c.visible || c.layers.mask === 0 && c.children.length === 0) { c.late = true; continue; } if (c.late) { c.late = false; c.updateMatrixWorld(true); } else c.updateMatrixWorld(force); }
  };
  if (O3 && typeof S !== 'undefined') S.updateMatrixWorld = function (force) { lean = !!(window.RIFTFALL && RIFTFALL.on); try { O3.updateMatrixWorld.call(this, force); } finally { lean = false; } };

  // ---- lighter cars in the distance
  /** The same surface with every vertex snapped to a grid of `cell` metres and the collapsed triangles dropped. */
  function thin(g, cell) { const it = thinning(g, cell); for (;;) { const r = it.next(); if (r.done) return r.value; } }
  function* thinning(g, cell) {
    const p = g.attributes.position, idx = g.index, N = p.count, map = new Map(), to = new Int32Array(N), keep = [];
    for (let i = 0; i < N; i++) {
      if (i % 1500 === 1499) yield; const nr = g.attributes.normal, side = nr ? (nr.getX(i) > .5 ? 1 : nr.getX(i) < -.5 ? 2 : 0) + (nr.getY(i) > .5 ? 3 : nr.getY(i) < -.5 ? 6 : 0) + (nr.getZ(i) > .5 ? 9 : nr.getZ(i) < -.5 ? 18 : 0) : 0;
      const k = (Math.round(p.getX(i) / cell) + 512) + (Math.round(p.getY(i) / cell) + 512) * 1024 + (Math.round(p.getZ(i) / cell) + 512) * 1048576 + side * 1073741824;
      let j = map.get(k); if (j === undefined) { j = keep.length; map.set(k, j); keep.push(i); } to[i] = j;
    }
    const out = [], M = idx ? idx.count : N; yield; for (let i = 0; i < M; i += 3) { if (i % 9000 === 8997) yield; const a = to[idx ? idx.getX(i) : i], b = to[idx ? idx.getX(i + 1) : i + 1], c = to[idx ? idx.getX(i + 2) : i + 2]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
    const r = new X.BufferGeometry(); for (const nm in g.attributes) { yield; const s = g.attributes[nm], z = s.itemSize, arr = new Float32Array(keep.length * z); keep.forEach((v0, j) => { for (let q = 0; q < z; q++) arr[j * z + q] = q === 0 ? s.getX(v0) : q === 1 ? s.getY(v0) : q === 2 ? s.getZ(v0) : s.getW(v0); }); r.setAttribute(nm, new X.BufferAttribute(arr, z)); }
    r.setIndex(out); r.boundingSphere = g.boundingSphere && g.boundingSphere.clone(); return r;
  }
  // Cars that are no rivals (patrol cars) but cost as much to draw: {g, ws}, put in by the event that owns them.
  const others = [], field = () => others.length ? [...bots, ...others.filter((b) => b.g.parent)] : bots, known = (f) => bots.some(f) || others.some(f);
  const lows = new WeakMap(), sc3 = new X.Vector3(), tris = (g) => (g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0) / 3;
  const MID = .045, LOW = .085, FAR = 38, HIDE = .007, seen = new Map();
  // Two simpler versions of each large part: one for a rival close by on a phone, one for the distance. Made in slices.
  const asked = new Set();
  function* simplify(g) {
    try { const n = tris(g), low = yield* thinning(g, LOW), mid = yield* thinning(g, MID); lows.set(g, { low: tris(low) < n * .6 ? low : g, mid: tris(mid) < n * .85 ? mid : g }); } catch (e) { lows.set(g, { low: g, mid: g }); } asked.delete(g);
  }
  function parts(b) {                                                    // the car's meshes with their sizes, listed again when it is restyled
    const c = seen.get(b), T = now(); if (c && T < c.until) return c.list;
    const L = []; b.g.traverse((o) => {
      if (!o.isMesh || o.userData.far || o.userData.joined || o.userData.live || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.geometry.attributes.position) return;   // live: its colour changes all the time
      if (o.userData.full && o.geometry !== o.userData.full && !Object.values(lows.get(o.userData.full) || {}).includes(o.geometry)) o.userData.full = null;   // restyled
      const full = o.userData.full || o.geometry; if (!full.boundingSphere) full.computeBoundingSphere(); o.getWorldScale(sc3);
      const r = full.boundingSphere.radius * Math.max(sc3.x, sc3.y, sc3.z), big = tris(full) > 3000 && !Object.keys(full.morphAttributes || {}).length; if (big && !lows.has(full) && !asked.has(full)) { asked.add(full); slices.push(simplify(full)); }
      L.push({ o, r: /^(Rim|Tire)/.test(o.material.name) ? r * 2 : r, full, big });
    });
    seen.set(b, { list: L, until: T + 900 + Math.random() * 300 }); return L;
  }
  // ---- people in the distance: the same corners, a shorter list of triangles
  /** The mesh `o` with every corner inside a cell of `cell` metres (as it stands in the world) taken as one. Only the list is new: places, folds and bones are the ones of the full mesh. userData.painted: what belongs to another piece of the picture stays apart, or its paint would be drawn out over the gun. */
  const short = new WeakMap();
  function shorter(o, cell) {
    const g = o.geometry, had = short.get(g); if (had !== undefined) return had; short.set(g, null);
    const p = g.attributes.position, nr = g.attributes.normal, I = g.index, N = p.count, M = I ? I.count : N, a = new X.Vector3(), b = new X.Vector3(), q = new X.Vector3(), R1 = []; if (M < 7500 || g.drawRange.count < M || g.attributes.position.isInterleavedBufferAttribute) return null;
    if (g.userData.painted) cell = Math.min(cell, .014); o.getWorldScale(sc3); for (let i = 0; i < M - 2; i += 3 * Math.ceil(M / 120)) { const i0 = I ? I.getX(i) : i, i1 = I ? I.getX(i + 1) : i + 1; a.fromBufferAttribute(p, i0); b.fromBufferAttribute(p, i1); const d = a.distanceTo(b); if (d < 1e-7) continue; if (o.isSkinnedMesh) { o.boneTransform(i0, a); o.boneTransform(i1, q); } else q.copy(b); R1.push(a.distanceTo(q) * sc3.y / d); }
    R1.sort((x, y) => x - y); const k = cell / (R1[R1.length >> 1] || 1), map = new Map(), to = new Uint32Array(N), e = (n) => n > .5 ? 1 : n < -.5 ? 2 : 0;
    let isle = null; if (g.userData.painted && I) { isle = new Uint32Array(N); for (let i = 0; i < N; i++) isle[i] = i; const top = (i) => { while (isle[i] !== i) i = isle[i] = isle[isle[i]]; return i; }; for (let i = 0; i < M; i += 3) { const x = top(I.getX(i)); isle[top(I.getX(i + 1))] = x; isle[top(I.getX(i + 2))] = x; } for (let i = 0; i < N; i++) isle[i] = top(i); }
    for (let i = 0; i < N; i++) { const side = nr ? e(nr.getX(i)) + 3 * e(nr.getY(i)) + 9 * e(nr.getZ(i)) : 0, key = (Math.round(p.getX(i) / k) + 512) + (Math.round(p.getY(i) / k) + 512) * 1024 + (Math.round(p.getZ(i) / k) + 512) * 1048576 + (side + (isle ? 27 * isle[i] : 0)) * 1073741824, j = map.get(key); if (j === undefined) map.set(key, to[i] = i); else to[i] = j; }
    const out = [], groups = [], parts = g.groups.length ? g.groups : [{ start: 0, count: M, materialIndex: 0 }]; for (const G of parts) { const from = out.length, end = Math.min(M, G.start + G.count); for (let i = G.start; i + 2 < end; i += 3) { const x = to[I ? I.getX(i) : i], y = to[I ? I.getX(i + 1) : i + 1], z = to[I ? I.getX(i + 2) : i + 2]; if (x !== y && y !== z && x !== z) out.push(x, y, z); } groups.push([from, out.length - from, G.materialIndex]); }
    if (!out.length || out.length > M * .7) return null; const r = new X.BufferGeometry(); for (const n in g.attributes) r.setAttribute(n, g.attributes[n]); r.morphAttributes = g.morphAttributes; r.morphTargetsRelative = g.morphTargetsRelative; r.setIndex(N > 65535 ? new X.Uint32BufferAttribute(out, 1) : new X.Uint16BufferAttribute(out, 1)); if (g.groups.length) for (const [f, n, m] of groups) r.addGroup(f, n, m);
    r.boundingSphere = g.boundingSphere; r.boundingBox = g.boundingBox; short.set(g, r); return r;
  }
  /** A person (any group of parts) that can be drawn with far fewer triangles. Returns set(far): true from a distance at which nobody can tell. */
  function person(grp, cell = .024) {
    const L = []; grp.updateMatrixWorld(true); grp.traverse((o) => { if (!o.isMesh || o.isInstancedMesh) return; try { const far = shorter(o, cell); if (far) L.push([o, o.geometry, far]); } catch (e) {} }); let was = false;
    const set = (far) => { if (far === was) return; was = far; for (const q of L) { const at = far ? q[1] : q[2]; if (q[0].geometry === at) q[0].geometry = far ? q[2] : q[1]; } };      // a part that was changed for another keeps what it has
    set.end = () => { set(false); for (const q of L) q[2].dispose(); }; return set;
  }
  // ---- slow work in slices of a few milliseconds, so it is never felt
  const slices = [];
  function slice() { if (!slices.length) return; const till = now() + (run && !(count > 0) ? 2.5 : 7); do { let d = true, w = 0; try { const r = slices[0].next(); d = r.done; w = r.value; } catch (e) {} if (d) slices.shift(); else if (w) { slices.push(slices.shift()); break; } } while (slices.length && now() < till); }

  // ---- everything on a car but its paint as one simple mesh, for the distance
  const PLAINCAR = X.MeshStandardMaterial ? new X.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .3, envMapIntensity: .9 }) : null, made = new Map(), jobs = [];
  const solid = (m) => !(m.transparent && (m.opacity < .35 || m.blending === X.AdditiveBlending || m.type === 'ShaderMaterial')) && m.colorWrite !== false;
  const shown = (o, top) => { for (; o && o !== top; o = o.parent) if (!o.visible) return false; return true; };
  function sig(b, L) { let k = ''; for (const q of L) { q.paint = !!(q.o.material.userData && q.o.material.userData.u); q.in = !q.paint && q.r > .09 && solid(q.o.material) && shown(q.o, b.g); if (q.in) k += (q.full.userData.of || q.full.id) + (q.o.material.color ? q.o.material.color.getHexString() : '') + ','; } return k; }
  function* build(b, L) {
    const pos = [], nor = [], col = [], idx = [], M = new X.Matrix4(), v = new X.Vector3(), nm = new X.Matrix3();
    for (const q of L) {
      if (!q.in) continue; yield; M.copy(local(q.o, b.g)); nm.getNormalMatrix(M);
      const src = q.full, p = src.attributes.position, n = src.attributes.normal, m = q.o.material, N = p.count, g = new X.BufferGeometry(), P = new Float32Array(N * 3), Q = new Float32Array(N * 3); if (!n) continue;
      for (let i = 0; i < N; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, i * 3); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(Q, i * 3); }
      g.setAttribute('position', new X.BufferAttribute(P, 3)); g.setAttribute('normal', new X.BufferAttribute(Q, 3)); if (src.index) g.setIndex(src.index); const t = tris(g) > 60 ? thin(g, .09) : g;
      const c = m.color ? m.color.clone() : new X.Color(.3, .3, .3); if (m.map) c.multiplyScalar(.35); if (m.emissive) c.add(m.emissive.clone().multiplyScalar(Math.min(1, m.emissiveIntensity || 0)));
      const at0 = pos.length / 3, tp = t.attributes.position, tn = t.attributes.normal, I = t.index, flip = M.determinant() < 0; for (let i = 0; i < tp.count; i++) { pos.push(tp.getX(i), tp.getY(i), tp.getZ(i)); nor.push(tn.getX(i), tn.getY(i), tn.getZ(i)); col.push(Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b)); }
      for (let i = 0, k = I ? I.count : tp.count; i < k; i += 3) { const a = [0, flip ? 2 : 1, flip ? 1 : 2]; for (const j of a) idx.push(at0 + (I ? I.getX(i + j) : i + j)); }
    }
    if (!idx.length) return null;
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new X.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new X.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
  }
  function* work() {
    const b = jobs.shift(), L = b && known((q) => q === b) && parts(b); if (!L) return; const k = sig(b, L); if (made.has(k)) return;
    let g = null; made.set(k, null); try { g = yield* build(b, L); } catch (e) {} made.set(k, g);
    if (made.size > 24) for (const [q, o] of made) if (q !== k && !known((c) => c.far && c.far.geometry === o)) { if (o) o.dispose(); made.delete(q); break; }
  }
  function farMesh(b, L) {
    if (b.sigT !== L) { b.sigT = L; b.sig = sig(b, L); if (!made.has(b.sig) && !jobs.includes(b)) { jobs.push(b); slices.push(work()); } }
    const g = made.get(b.sig); if (!g) return null;
    if (!b.far) { b.far = new X.Mesh(g, PLAINCAR); b.far.userData.far = 1; b.far.visible = false; }
    if (b.far.geometry !== g) b.far.geometry = g; if (b.far.parent !== b.g) b.g.add(b.far); return b.far;
  }

  /** Make a car's lighter versions now, before a race that will show many of them. */
  function ready(b) {
    const all = (it) => { while (!it.next().done); }, L = parts(b); for (const q of L) if (q.big && !lows.has(q.full)) all(simplify(q.full));
    b.sigT = L; b.sig = sig(b, L); if (!made.has(b.sig)) { let g = null; try { const it = build(b, L); let r; do r = it.next(); while (!r.done); g = r.value; } catch (e) {} made.set(b.sig, g); } if (PLAINCAR) farMesh(b, L);
  }

  // ---- parts of one material joined, for cars seen from outside. The parts stay where they are, on no layer.
  const joins = new Map(), usual = X.Material ? X.Material.prototype.onBeforeCompile : null;
  const local = (o, m) => { const M = new X.Matrix4(); for (let q = o; q && q !== m; q = q.parent) { q.updateMatrix(); M.premultiply(q.matrix); } return M; };
  function joinSort(root, movers) {                                      // which parts go together, and what would make that wrong
    const by = new Map(); let k = '';
    root.traverse((o) => {
      if (!o.isMesh || o.userData.far || o.userData.joined || o.userData.moves || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.renderOrder) return; const m = o.material, g = o.userData.full || o.geometry;
      if (m.transparent || m.vertexColors || (m.vertexTangents && !g.attributes.tangent) || m.wireframe || !m.isMeshStandardMaterial || m.onBeforeCompile !== usual || !g.attributes.normal || Object.keys(g.morphAttributes || {}).length || !shown(o, root.parent)) return;
      let mv = o.parent; while (mv !== root && !movers.includes(mv)) mv = mv.parent;
      const id = mv.id + '|' + m.uuid + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0); let e = by.get(id); if (!e) by.set(id, e = { mv, m, cast: o.castShadow, rec: o.receiveShadow, L: [] }); e.L.push({ o, g, M: local(o, mv) }); k += id + (g.userData.of || g.id) + ';';
    });
    return { key: k, sets: [...by.values()].filter((e) => e.L.length > 1) };
  }
  function* joinUp(e) {
    const pos = [], nor = [], uv = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap', 'bumpMap', 'clearcoatNormalMap'].some((q) => e.m[q]) ? [] : null, tan = e.m.vertexTangents ? [] : null, idx = [], v = new X.Vector3(), nm = new X.Matrix3();
    for (const { g, M } of e.L) {
      yield; const T4 = g.attributes.tangent;
      const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, at0 = pos.length / 3, I = g.index, flip = M.determinant() < 0; nm.getNormalMatrix(M);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); if (uv) uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); if (tan) { v.fromBufferAttribute(T4, i).transformDirection(M); tan.push(v.x, v.y, v.z, T4.getW(i) * (flip ? -1 : 1)); } }
      for (let i = 0, c = I ? I.count : p.count; i < c; i += 3) for (const j of flip ? [0, 2, 1] : [0, 1, 2]) idx.push(at0 + (I ? I.getX(i + j) : i + j));
    }
    const g = new X.BufferGeometry(); g.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new X.Float32BufferAttribute(nor, 3)); if (uv) g.setAttribute('uv', new X.Float32BufferAttribute(uv, 2)); if (tan) g.setAttribute('tangent', new X.Float32BufferAttribute(tan, 4)); g.setIndex(idx); g.computeBoundingSphere();
    const o = new X.Mesh(g, e.m); o.castShadow = e.cast; o.receiveShadow = e.rec; o.userData.joined = 1; return o;
  }
  const near16 = (a, b) => a.elements.every((q, i) => Math.abs(q - b.elements[i]) < 1e-4);
  function undo(J) { for (const o of J.out) { if (o.parent) o.parent.remove(o); o.geometry.dispose(); } for (const p of J.off) { p.layers.mask = 1; p.userData.gone = 0; } J.out = []; J.off = []; J.on = false; J.key = ''; }
  function show(J, on) { if (J.on === on) return; J.on = on; for (const o of J.out) o.visible = on; for (const p of J.off) { p.userData.gone = on ? 1 : 0; p.layers.mask = on ? 0 : 1; } }
  function* fill(J, sets, key) { const out = []; for (const e of sets) { const o = yield* joinUp(e); o.visible = false; out.push([e, o]); } if (J.want !== key) return out.forEach((q) => q[1].geometry.dispose()); undo(J); J.key = key; J.sets = sets; for (const [e, o] of out) { e.mv.add(o); J.out.push(o); for (const q of e.L) J.off.push(q.o); } show(J, J.use); }
  /** Once a second for each car: join it, or notice that a part moved, went or changed. */
  function join(root, movers, on) {
    let J = joins.get(root); if (!J) { if (garage) return; joins.set(root, J = { out: [], off: [], on: false, key: '', until: 0 }); }
    J.use = on; show(J, on && J.out.length > 0); const T = now(); if (garage || inside || T < J.until) return; J.until = T + 900 + Math.random() * 300;
    if (J.sets) for (const e of J.sets) for (const q of e.L) if (!near16(q.M, local(q.o, e.mv))) { q.o.userData.moves = 1; J.key = J.want = ''; }
    const s = joinSort(root, movers); s.key += J.v || ''; if (s.key === J.want) return;
    if (J.key) undo(J); J.want = s.key; slices.push(fill(J, s.sets, s.key));
    for (const [q, K] of joins) if (q !== root && q !== car && !known((b) => b.g === q)) { undo(K); joins.delete(q); }
  }

  // ---- soft shadows under the cars when the real ones are off
  let soft = null; const flat = X.Matrix4 && new X.Matrix4(), one = new X.Vector3(1, 1, 1), spot = new X.Vector3();
  let level = null, Y1 = null;
  function ground() {
    const on = !garage && !sun.castShadow; if (!soft) {
      if (!on) return; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), im = g.createImageData(64, 128);
      for (let y0 = 0; y0 < 128; y0++) for (let x0 = 0; x0 < 64; x0++) { const u = Math.abs(x0 - 31.5) / 32, w = Math.abs(y0 - 63.5) / 64, d = Math.pow(Math.pow(u, 4) + Math.pow(w, 5), .22), a = Math.max(0, Math.min(1, (1 - d) / .42)); im.data[(y0 * 64 + x0) * 4 + 3] = 175 * a * a * (3 - 2 * a); }
      g.putImageData(im, 0, 0); soft = new X.InstancedMesh(new X.PlaneGeometry(2.7, 5.5).rotateX(-Math.PI / 2), new X.MeshBasicMaterial({ map: new X.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 17); soft.frustumCulled = false; soft.renderOrder = 1; S.add(soft);
    }
    soft.visible = on; if (!on) return; let n = 0;
    const put1 = (o) => { if (n < 17) { const up = o.userData.lift || 0, q = up ? (level = level || new X.Quaternion()).setFromAxisAngle(Y1 = Y1 || new X.Vector3(0, 1, 0), o.rotation.y) : o.quaternion; spot.set(0, .035 - up, 0).applyQuaternion(q).add(o.position); flat.compose(spot, q, one); soft.setMatrixAt(n++, flat); } };
    if (car.visible) put1(car); for (const b of field()) if (b.g.visible && b.g.position.distanceToSquared(cam.position) < 6400) put1(b.g);
    soft.count = n; soft.instanceMatrix.needsUpdate = true;
  }

  // ---- shaders made ready while the player looks around the garage, so no screen or race waits for them
  function* warm() {
    for (const b of [...bots]) { yield; gloss(parts(b)); }
    const seenM = new Set(), list = []; S.traverse((o) => { for (const m of o.material ? [].concat(o.material) : []) { const k = m.uuid + (o.isInstancedMesh ? 'i' : '') + (o.isSkinnedMesh ? 's' : ''); if (!seenM.has(k)) { seenM.add(k); list.push(o); } } });
    const part = Object.create(S); let one = null; part.traverse = (f) => f(one);
    for (const o of list) { yield; while (run && !garage) yield 1; one = o; R.compile(part, cam); }
    // Then look each one up, one a frame: where the phone cannot say whether a shader is ready, this is where it waits.
    for (const p of [...R.info.programs]) { for (let i = 0; i < 200 && R.info.programs.includes(p) && !p.ready(); i++) yield 1; if (!R.info.programs.includes(p)) continue; p.getUniforms(); p.getAttributes(); yield 1; }
    // And draw each once, very small, just before the real picture is drawn over it: that sends its shape and
    // pictures to the graphics chip and readies it for this exact kind of drawing.
    part.autoUpdate = false; part.background = null; part.onBeforeRender = part.onAfterRender = () => {};
    const eyeC = new X.PerspectiveCamera(60, 1, .1, 100), was = new X.Vector4(), one1 = new X.Matrix4(); eyeC.updateMatrixWorld();
    const lit = []; S.traverseVisible((l) => { if (l.isLight) lit.push(l); });
    for (const o of list) {
      if (!o.isMesh || o.isSkinnedMesh || Array.isArray(o.material)) continue;
      while (cover || !garage) yield 1;          // a full page is up (the picture is not redrawn now), or a race is on
      const q = o.isInstancedMesh ? new X.InstancedMesh(o.geometry, o.material, 1) : new X.Mesh(o.geometry, o.material); if (o.isInstancedMesh) { q.setMatrixAt(0, one1); if (o.instanceColor) q.instanceColor = new X.InstancedBufferAttribute(new Float32Array(3), 3); }
      q.frustumCulled = false; q.receiveShadow = o.receiveShadow; q.position.z = -6; q.updateMatrixWorld(); part.children = [...lit, q];
      const old = R.getRenderTarget(), au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.getViewport(was);
      try { R.setRenderTarget(null); R.setViewport(0, 0, 8, 8); R.setScissor(0, 0, 8, 8); R.setScissorTest(true); R.render(part, eyeC); } finally { R.setScissorTest(false); R.setViewport(was); R.setRenderTarget(old); R.shadowMap.autoUpdate = au; if (q.dispose) q.dispose(); }
      yield 1;
    }
    warmed = 2;
  }
  /** The arena, while its menu is open. Its own lamps change every shader, so it is made visible just for the asking. */
  function* warmArena(G0) {
    const seenM = new Set(), list = []; S.traverse((o) => { for (const m of o.material ? [].concat(o.material) : []) { const k = m.uuid + (o.isInstancedMesh ? 'i' : '') + (o.isSkinnedMesh ? 's' : ''); if (!seenM.has(k)) { seenM.add(k); list.push(o); } } });
    const part = Object.create(S); let one = null; part.traverse = (f) => f(one);
    for (const o of list) { yield; if (!garage) return; const v = G0.visible; one = o; G0.visible = true; try { R.compile(part, cam); } finally { G0.visible = v; } }
    for (const p of [...R.info.programs]) { for (let i = 0; i < 200 && R.info.programs.includes(p) && !p.ready(); i++) yield 1; if (!R.info.programs.includes(p)) continue; p.getUniforms(); p.getAttributes(); yield 1; }
  }
  let warmed = 0;

  // ---- the garage stands still behind a full page: draw it once and leave it, so the page itself is quick
  const PAGES = ['pm', 'grPick', 'arintro', 'ctl', 'coSet'], up = (k) => { const e = document.getElementById(k); return !!e && !!e.style.display && e.style.display !== 'none'; };
  let cover = '', since = 0, last2 = 0; document.addEventListener && document.addEventListener('visibilitychange', () => { cover = ''; });
  function covered() {
    const pg = garage && !document.getElementById('ld') ? (/^(events|settings|missions)$/.test(lscr) ? lscr : PAGES.find(up) || '') : ''; if (!pg) { cover = ''; return false; }
    const k = pg + innerWidth + 'x' + innerHeight + R.getPixelRatio(), T = now(); if (k !== cover) { cover = k; since = 0; } if (since++ < 2 || T - last2 > 1500) { last2 = T; return false; } return true;
  }

  /** Below High, rivals have one layer of paint to work out for every pixel, not two. Smoother paint makes up for the lost shine. */
  function gloss(L) {
    for (const q of L) { const m = q.o.material, u = m.userData; if (!m.isMeshPhysicalMaterial || !u || !u.u) continue;
      if (gfx < 2) { if (m.clearcoat > 0) { u.coat = [m.clearcoat, m.roughness]; m.clearcoat = 0; m.roughness = Math.min(m.roughness, Math.max(.12, m.roughness * .7)); m.needsUpdate = true; } } else if (u.coat) { if (!m.clearcoat) { [m.clearcoat, m.roughness] = u.coat; m.needsUpdate = true; } u.coat = null; } }
  }

  let tick = 0;
  /** One rival a frame, two when the field is big. */
  function cars() { const F = field(), n = F.length; one2(tick, F); if (n > 6) one2(tick + (n >> 1), F); }
  function one2(t, field) {
    const b = field[field.length && t % field.length]; if (!b || !b.g.visible) return;
    const d = b.g.position.distanceTo(cam.position) * (cam.fov ? cam.fov / 60 : 1), near = garage || (typeof cer !== 'undefined' && cer);
    const L = parts(b), F = PLAINCAR && farMesh(b, L), rank2 = field.reduce((n, o) => n + (o !== b && o.g.visible && o.g.position.distanceToSquared(cam.position) < b.g.position.distanceToSquared(cam.position) ? 1 : 0), 0),
      // In a bunch only the nearest rivals are worth all their parts; the picture would stutter exactly when it is busiest.
      reach = gfx === 2 ? (rank2 < 2 ? 38 : 22) : (gfx === 1 ? 18 : 13) - (rank2 < 1 ? 0 : rank2 < 2 ? 4 : 8), far = !!F && !near && d > (F.visible ? reach - 3 : reach); if (F) F.visible = far; if (!garage) gloss(L); if (X.Mesh) join(b.g, b.ws || [], !near && !far);
    for (const q of L) {
      q.o.layers.mask = !(far && !q.paint && (q.in || q.r <= .09)) && (near || q.r > d * HIDE) && !q.o.userData.gone ? 1 : 0;
      if (q.big) { const v = lows.get(q.full), g = near || !v ? q.full : far || d > (q.o.geometry === v.low ? FAR - 4 : FAR) ? v.low : gfx < 2 ? v.mid : q.full; if (q.o.geometry !== g) { q.o.userData.full = q.full; q.o.geometry = g; } }
    }
  }
  // Parts nobody sees the shadow of: anything small, or inside the car.
  function shade() { if (typeof car === 'undefined' || !car) return; car.traverse((o) => { if (!o.isMesh || !o.castShadow || o.userData.sh === o.geometry) return; o.userData.sh = o.geometry; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); o.getWorldScale(sc3); if (g.boundingSphere.radius * Math.max(sc3.x, sc3.y, sc3.z) < .3 || /^(Interior|Dash|Floor|Brake$|Disc|Hardware|Glass|Rim2)/.test(o.material.name || '')) o.castShadow = false; }); }

  function each() {
    tick++; frame(); cars(); if (typeof sun !== 'undefined' && typeof car !== 'undefined' && car) {
      if (!warmed && garage && !document.getElementById('ld')) { warmed = 1; slices.push(warm()); }
      ground(); join(car, [bodyM, ...wheels].filter(Boolean), !garage && !inside && !(typeof cer !== 'undefined' && cer));
    } slice();
    // Trees, posts and crowds are many copies in one mesh; three.js measures only the first copy and would hide the rest with it.
    if (tick % 45 === 1 && typeof S !== 'undefined') for (const o of S.children) if (o.isInstancedMesh) o.frustumCulled = false;
    if (tick % 45 === 0) shade();
  }
  if (typeof btn === 'function' && typeof $ === 'function' && $('m')) { const name = () => 'Frame rate: ' + (only30 ? 'Steady 30' : 'Auto'), q = btn('Frame rate', $('m'), () => { only30 = !only30; put('apex-rate', only30 ? '30' : 'auto'); if (!only30) { half = false; put('apex-half', 0); } best = -1; lock = 0; clear(); q.textContent = name(); }); q.textContent = name(); }
  window.smooth = { frame: each, ready, person,
    /** A bent copy of a panel (crash.js) stands in for the panel itself; from far away the straight one still does. */
    rejoin(root) { const J = joins.get(root); if (J && J.key) undo(J); if (J) { J.key = J.want = ''; J.until = 0; J.v = (J.v || 0) + 1; } }, /** A bent copy is gone: nothing may put it back. */ forget(own) { lows.delete(own); for (const b of field()) seen.delete(b); },
    joined(root) { const J = joins.get(root); return J ? J.key : ''; }, /** Its panels have been bent: a join made from the straight ones meanwhile starts again. */ dented(root, was) { const J = joins.get(root); if (J && (J.key !== was || J.want !== J.key)) this.rejoin(root); },
    swap(from, to) { const v = lows.get(from); lows.set(to, { low: v ? v.low : to, mid: to }); for (const b of field()) seen.delete(b); },
    others, skip, covered, get warm() { return warmed === 2; }, arena(G0) { slices.push(warmArena(G0)); }, thin, judge, get steady() { return slowly(); }, get refresh() { return refresh; }, get level() { return at; }, get levels() { return list; }, get base() { return base; }, get waiting() { return asked.size; } };
})();
