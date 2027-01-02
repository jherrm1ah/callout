// What the player's driver wears: the team's own suit, a race suit from the season, or an outfit from the Market. The pictures are
// sewn onto the drivers' bodies (DRIVERS.dress); an outfit also stands in relief around the driver's own head on the Drivers screen, until its model is there (armour.js).
// Made by tools/suits-cut.py. Exposes window.SUITS.
(() => {
  if (typeof THREE === 'undefined' || !window.SUITDATA || !window.PICS || !PICS.suits) return;
  const X = THREE, D = window.SUITDATA, KEY = 'apex-suits', ld = new X.TextureLoader(), tex = {}, uvs = {};
  const st = D.clean((() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })(), Math.random), save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  save();                                                                            // a player's five stay the same from the first day
  let shown = null;                                                                  // tried on in the menu: an id, or '' for the team's suit
  // mine: the five of this season, and every race suit they already have from an earlier one.
  const own = (id) => st.got.includes(id), mine = () => { const M = window.MARKETDATA, L = D.five(st.seed, M && window.DAILY ? M.season(DAILY.dayOf(new Date())).n : 1); return [...L, ...D.order(st.seed).filter((id) => own(id) && !L.includes(id))]; }, cur = () => D.of(shown == null ? st.on : shown);
  function give(id) { const q = D.of(id); if (!q || own(id)) return false; st.got.push(id); save(); return true; }
  // The free try: `left` is what is still to come of it in ms, `offer` whether it was never begun.
  const left = (id) => id === D.TRIAL.id && !own(id) ? Math.max(0, (st.free || 0) - Date.now()) : 0, has = (id) => own(id) || left(id) > 0, offer = (id) => id === D.TRIAL.id && !own(id) && st.free == null;
  function borrow(id) { if (!offer(id)) return false; st.free = Date.now() + D.TRIAL.ms; return wear(id); }
  const spell = (id) => { const m = Math.ceil(left(id) / 60e3); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
  // It is taken off in the menu only, never in the middle of a match.
  setInterval(() => { if (typeof garage !== 'undefined' && garage && st.on && !has(st.on)) { st.on = ''; save(); } }, 5000);
  function wear(id) { if (id && !has(id)) return false; st.on = id || ''; shown = null; save(); return true; }
  /** Buys an outfit. Returns 0, how much is missing, or -1 when there is nothing to buy. */
  function buy(id) { const q = D.of(id); if (!q || !q.price || own(id)) return -1; const lack = q.price - WALLET.have(q.cur); if (lack > 0) return lack; if (!WALLET.take(q.cur, q.price, 'outfit-' + id)) return -1; give(id); return 0; }
  const file = (q) => PICS.suits[q.kind][q.i], css = (id) => { const q = D.of(id); return `background:#2b2d31 url(${PICS.suits[q.kind + 'Menu']}) ${D.place(q)}`; };
  /** Its picture for a shader, fetched once. has goes from 0 to 1 when it is there. */
  function pic(q) { const k = q.id; if (tex[k]) return tex[k]; const e = { has: 0, wait: [] }; e.t = ld.load(file(q), () => { e.has = 1; e.wait.splice(0).forEach((f) => f()); }, undefined, () => { delete tex[k]; }); e.t.encoding = X.LinearEncoding; e.t.anisotropy = 4; e.t.flipY = true; return tex[k] = e; }
  const when = (e, f) => e.has ? f() : e.wait.push(f);
  /** Which point of the picture every corner of the neutral body wears. */
  const uv = (kind) => { if (uvs[kind]) return uvs[kind]; const a = window.DRV.suits[kind], o = new Float32Array(a.length); for (let i = 0; i < a.length; i += 2) { o[i] = a[i] / 9999; o[i + 1] = 1 - a[i + 1] / 9999; } return uvs[kind] = o; };

  // ---- an outfit in relief. The picture's outline is blown up like a cushion: deep in the middle of a limb, thin at its edge.
  const N = 128, T = 384, HOOD = 'reaper', shapes = {};
  function shape(q, e) {
    if (shapes[q.id]) return shapes[q.id]; const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.drawImage(e.t.image, 0, 0, N, N); const px = x.getImageData(0, 0, N, N).data, d = new Float32Array(N * N), on = (i, j) => i >= 0 && j >= 0 && i < N && j < N && px[(j * N + i) * 4 + 3] > 90;
    // how far every point is from the edge, there and back over the picture
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; d[k] = !on(i, j) ? 0 : Math.min(i ? d[k - 1] + 1 : 1, j ? d[k - N] + 1 : 1, i && j ? d[k - N - 1] + 1.41 : 1, j && i < N - 1 ? d[k - N + 1] + 1.41 : 1); }
    for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) { const k = j * N + i; if (d[k]) d[k] = Math.min(d[k], i < N - 1 ? d[k + 1] + 1 : 1, j < N - 1 ? d[k + N] + 1 : 1, i < N - 1 && j < N - 1 ? d[k + N + 1] + 1.41 : 1, i && j < N - 1 ? d[k + N - 1] + 1.41 : 1); }
    let z = new Float32Array(N * N); const R1 = 15; for (let k = 0; k < z.length; k++) { const t = Math.min(1, Math.max(0, d[k] - 1.5) / R1); z[k] = Math.pow(1 - (1 - t) * (1 - t), .8) * R1 * .56; }
    for (let p = 0; p < 6; p++) { const o = z.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; if (d[k] > 1) o[k] = (z[k] * 2 + z[k - 1] + z[k + 1] + z[k - N] + z[k + N]) / 6; } z = o; }
    // the opening for the neck, or for the whole face under a hood
    const u = N / T, h = q.id === HOOD ? { x: 192 * u, y: 58 * u, a: 25 * u, b: 30 * u, z: -9 } : { x: 190 * u, y: 15 * u, a: 19 * u, b: 9.5 * u, z: -6 }; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (d[j * N + i] && (Math.hypot((i - h.x) / h.a, (j - h.y) / h.b) < 1 || h.z > -9 && j < h.y && Math.abs(i - h.x) < h.a * 1.2)) z[j * N + i] = h.z;
    const pos = [], uu = [], idx = [], at = new Int32Array(N * N).fill(-1); const put = (i, j) => { const k = j * N + i; if (at[k] < 0) { at[k] = pos.length / 3; pos.push(i, -j, z[k]); uu.push((i + .5) / N, 1 - (j + .5) / N); } return at[k]; };
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) if (on(i, j) || on(i + 1, j) || on(i, j + 1) || on(i + 1, j + 1)) { const a = put(i, j), b = put(i + 1, j), c2 = put(i + 1, j + 1), d2 = put(i, j + 1); idx.push(a, d2, b, b, d2, c2); }
    const G = new X.BufferGeometry(); G.setAttribute('position', new X.Float32BufferAttribute(pos, 3)); G.setAttribute('uvs', new X.Float32BufferAttribute(uu, 2)); G.setIndex(idx); G.computeVertexNormals(); return shapes[q.id] = G;
  }
  const CODE = 'vec4 tx=texture2D(uPic,v_uvs);if(tx.a<.5)discard;vec3 c=pow(tx.rgb,vec3(2.2));float l=dot(c,vec3(.3,.59,.11)),mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));diffuseColor.rgb=c*uDim*1.25;rg=.62-.25*smoothstep(.05,.5,l);bh=l*.006;em=c*uDim*(.10+uGlow*1.6*smoothstep(.30,.75,mx-mn)*smoothstep(.25,.7,mx));';
  /** The outfit, standing where the figure F stands. Comes back at once; it fills when the picture is there. */
  function relief(q, F) {
    const g = new X.Group(), e = pic(q), P = DRIVERS, u = N / T; g.userData.relief = q.id; const mat = (dim, side) => P.shade({ key: 'relief', m: { side, envMapIntensity: .4 } }, { uvs: 'vec2' }, { uPic: P.u('sampler2D', e.t), uDim: P.u('float', dim), uGlow: P.u('float', q.glow) }, CODE);
    when(e, () => { const G = shape(q, e), hood = q.id === HOOD, rim = (hood ? 86 : 25) * u, k = (F.J.neck.y + (hood ? -.03 : .012)) / ((393 - (hood ? 86 : 25)) * u), a = new X.Mesh(G, mat(1, X.DoubleSide)), b = new X.Mesh(G, mat(.45, X.DoubleSide)); for (const o of [a, b]) { o.scale.setScalar(k); o.position.set(F.J.neck.x - (hood ? 192 : 190) * u * k, F.J.neck.y + (hood ? -.03 : .012) + rim * k, F.J.neck.z - .01); o.castShadow = o.receiveShadow = true; g.add(o); } b.scale.z = -k * .5; b.castShadow = false; });
    return g;
  }
  window.SUITS = { D, st, mine, own, has, left, offer, borrow, spell, give, wear, buy, css, pic, when, uv, relief, cur, get key() { const q = cur(); return q ? q.id : ''; }, try(id) { shown = id; }, as(id, fn) { const was = shown; shown = id || ''; try { return fn(); } finally { shown = was; } },      // does something as if that suit were on: for the bodies of other players
    // From the top of its box down: the whole figure is laid in, as wide as the box, and the box cuts it off at the waist. No box may be taller than three quarters of its width, or the legs show.
    top: (id) => `<div style="position:absolute;left:0;top:0;width:100%;aspect-ratio:2/3;pointer-events:none;${css(id)}"></div>`,
    get shown() { return shown; }, nth: (n) => D.of(D.order(st.seed)[Math.max(1, Math.min(D.RACE.length, n | 0)) - 1]) };
})();
