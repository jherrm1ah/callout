// Car customisation: more paint, a custom colour, liveries, wheel designs, aero, underglow and a
// number plate. The garage's choices live in the car's saved config (cfg); in a private match each
// player's look is sent to the others, so friends see the car as its owner built it.
// Exposes window.LOOKS {look(), dress(bot, look), ownPaint(P), clean(look)}.
(() => {
  if (typeof OPT === 'undefined' || !window.CARLAB) return;
  const X = THREE, LAB = window.CARLAB;
  OPT.Paint.push(['Racing green', 0x0b3d24], ['Teal', 0x0c7c86], ['Sky', 0x5aa9e6], ['Violet', 0x5a1fd0], ['Magenta', 0xc2167a], ['Orange', 0xe8560a], ['Yellow', 0xf2b400], ['Sand', 0xb9a27c], ['Gunmetal', 0x3a3f47], ['White', 0xf4f5f5], ['Custom', 0x38f2c8]);
  const CUSTOM = OPT.Paint.length - 1;
  OPT.Finish.push(['Satin', .42, .5, .35], ['Chrome', .04, 1, 1], ['Candy', .14, .85, 1]);
  OPT.Rims.push(['Gold', 0xb8892f], ['White', 0xe9ebee], ['Red', 0xa30d0d], ['Gunmetal', 0x3b4048], ['Blue', 0x123f9c]);
  OPT.Calipers.push(['Green', 0x2fae4a], ['Pink', 0xe0358a], ['White', 0xe9ebee], ['Black', 0x121316]);
  OPT.Livery = [['Factory'], ['Clean'], ['Twin stripes'], ['Side flash'], ['Two-tone'], ['Offset stripe'], ['Pixel fade']];
  OPT.LiveryCol = [['Black', 0x0b0b0d], ['White', 0xf2f3f4], ['Red', 0xb00d0d], ['Gold', 0xb98a3c], ['Blue', 0x0a3fbf], ['Lime', 0x8fd01e], ['Orange', 0xe8560a], ['Pink', 0xe0358a]];
  OPT.Wheels = [['Factory'], ['Split'], ['Multi-spoke'], ['Disc'], ['Turbine'], ['Five-spoke'], ['Classic']];
  OPT.Aero = [['Factory'], ['None'], ['Ducktail'], ['GT wing'], ['Swan-neck']];
  OPT.Glow = [['Off', 0x23262c], ['Cyan', 0x18d8ff], ['Violet', 0x8a3cff], ['Magenta', 0xff2aa0], ['Green', 0x2bff7a], ['Amber', 0xffa21a], ['Red', 0xff2a1a], ['White', 0xdfe8ff]];
  const KINDS = [undefined, 'split', 'multi', 'disc', 'turbine', 'mono', null], AEROS = ['stock', 'none', 'duck', 'wing', 'swan'];
  const BASE = ['Paint', 'Finish', 'Rims', 'Calipers', 'Tint'], EXTRA = ['Livery', 'LiveryCol', 'Wheels', 'Aero', 'Glow'];

  // ---- the Car Concept is a scanned model: give its paint the same livery shader as the others
  function ownPaint(P) {
    const U = { liv: { value: 1 }, livC: { value: new X.Color(.42, .008, .006) }, ...LAB.skinU() }; P.m.updateMatrixWorld(true); P.m.userData.U = U;
    const par = P.m.parent ? P.m.parent.matrixWorld.clone().invert() : new X.Matrix4();
    P.m.traverse((o) => {
      if (!o.isMesh || !o.material || !/^Paint 1/.test(o.material.name)) return;
      const m = o.material = o.material.clone(), rel = new X.Matrix4().multiplyMatrices(par, o.matrixWorld); m.userData = { mine: true };
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uLiv = U.liv; sh.uniforms.uLivC = U.livC; sh.uniforms.uRel = { value: rel }; LAB.bindSkin(sh, U);
        sh.vertexShader = 'varying vec3 vP,vN;uniform mat4 uRel;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=(uRel*vec4(position,1.)).xyz;vN=normalize(mat3(uRel)*normal);');
        sh.fragmentShader = LAB.SKINHEAD + 'varying vec3 vP;uniform float uLiv;uniform vec3 uLivC;\nfloat ed(float d){float w=max(fwidth(d),.0008);return 1.-smoothstep(-w,w,d);}\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat ax=abs(vP.x),skK=1.;\n' + LAB.LIVERY).replace('#include <lights_physical_fragment>', LAB.SKINFX);
      };
      m.needsUpdate = true;
    });
    for (const w of P.w || []) w.traverse((o) => { if (o.isMesh && /^(Rim1|Brake$)/.test(o.material.name)) { o.material = o.material.clone(); o.material.userData = { mine: true }; } });
    let mesh = []; P.m.traverse((o) => { if (o.isMesh && o.visible) mesh.push(o); });
    const rc = new X.Raycaster(), org = new X.Vector3(), q = { id: 'concept', zR: -2.2 };
    // Surface of the scan from above, in car space (its root carries the car-space transform itself).
    const top = (x, z) => { P.m.updateMatrixWorld(true); const back = P.m.parent ? P.m.parent.matrixWorld : new X.Matrix4(); org.set(x, 3, z).applyMatrix4(back); rc.set(org, new X.Vector3(0, -1, 0)); const h = rc.intersectObjects(mesh)[0]; return h ? h.point.clone().applyMatrix4(back.clone().invert()) : new X.Vector3(x, .85, z); };
    P.m.userData.lateAero = () => { if (P.m.userData.aero) return; const g = new X.Group(); g.name = 'aeroRoot'; g.applyMatrix4(P.m.matrix.clone().invert()); P.m.add(g); LAB.addAero(g, top, q); P.m.userData.aero = g.userData.aero; };
  }

  // ---- one part of a look on one car. t: {id, m (body), wheels(list) -> void, ws (current wheels), root}
  const base0 = (t) => t.id === 'concept' ? Object.assign({ xf: 1.008, xr: 1.016, wf: 1.288, wr: -1.603, cal: 0xa60000 }, window.STANCE ? { xf: 1.038, xr: 1.046, R: STANCE.R, kit: {} } : {}) : Object.assign({ xf: .85, xr: .875 }, LAB.SPEC[t.id]);
  /** Frees what an old set of wheels kept on the graphics card; what the scan itself is made of stays. */
  function scrap(ws) { const keep = new Set(); for (const w of ORIG.w) w.traverse((o) => { if (o.isMesh) keep.add(o.geometry); }); for (const w of ws) w.traverse((o) => { if (!o.isMesh) return; for (const g of [o.geometry, o.userData.full]) if (g && g.dispose && !keep.has(g)) g.dispose(); if (o.material.userData.mine) o.material.dispose(); }); }
  function extra(t, k, L) {
    const U = t.m.userData.U, con = t.id === 'concept', i = L[k] | 0;
    if (k === 'Livery' || k === 'LiveryCol') {
      if (!U) return; const l = L.Livery | 0; U.liv.value = l === 0 ? (con ? 1 : 0) : l - 1;
      if (con && l === 0) U.livC.value.setRGB(.42, .008, .006); else U.livC.value.set((OPT.LiveryCol[L.LiveryCol | 0] || OPT.LiveryCol[0])[1]);
    }
    // A Mythic skin brings its own wheels at level 3 and its own wing at level 4.
    const my = window.MYTHIC && (k === 'Aero' || k === 'Wheels') ? t.root === car ? MYTHIC.now() : MYTHICDATA.of(L.Skin) ? [L.Skin, L.My | 0] : null : null;
    if (k === 'Aero') { const n = my && my[1] > 3 ? 1 : i; if (con && n && t.m.userData.lateAero) t.m.userData.lateAero(); const f = t.m.userData.aero; if (f && t.m.userData.aeroK !== n) { t.m.userData.aeroK = n; f(AEROS[n]); } }
    const wh = my && my[1] > 2 ? my[0] : i;
    if (k === 'Wheels' && t.m.userData.whK !== wh && (wh || t.m.userData.whK)) {
      t.m.userData.whK = wh; const q = base0(t), kind = wh !== i ? wh : i ? KINDS[i] : con ? null : LAB.SPEC[t.id].wheel;
      const old = t.old(); t.wheels(LAB.wheelSet(kind, q)); scrap(old);
    }
    if (k === 'Glow') {
      let gl = t.root.children.find((c) => c.name === 'uglow');
      const fl = window.FLAIR ? t.root === car ? FLAIR.on('glow') : L.fl && FLAIR.of(L.fl.glow) : null;      // one from a season goes over the plain ones
      if (!i && !fl) { if (gl) gl.visible = false; return; }
      if (!gl) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.55, '#999'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); gl = new X.Mesh(new X.PlaneGeometry(3.3, 6.2).rotateX(-Math.PI / 2), new X.MeshBasicMaterial({ map: new X.CanvasTexture(c), blending: X.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false })); gl.name = 'uglow'; gl.userData.keep = true; gl.position.y = .035; gl.renderOrder = 1; t.root.add(gl); }
      gl.visible = true; gl.material.color.set(fl ? fl.col : OPT.Glow[i][1]).multiplyScalar(.8);
    }
  }

  // ---- the player's own car
  const mine = () => ({ id: curCar, m: bodyM, root: car, old: () => wheels.slice(), wheels: (ws) => { for (const w of wheels) car.remove(w); wheels.length = 0; for (const w of ws) { car.add(w); wheels.push(w); } } });
  const keep = (m) => { if (!m.userData.f0) m.userData.f0 = { color: m.color.clone(), roughness: m.roughness, metalness: m.metalness, clearcoat: m.clearcoat, opacity: m.opacity, map: m.map, roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap }; };
  const KEY = { Paint: /^Paint 1/, Finish: /^Paint 1/, Rims: /^Rim1/, Calipers: /^Brake(?!light)/ }, PROPS = { Paint: ['color', 'map'], Finish: ['roughness', 'metalness', 'clearcoat', 'roughnessMap', 'metalnessMap'], Rims: ['color', 'map'], Calipers: ['color', 'map'], Tint: ['opacity'] };
  const tintU = (m, i) => { if (m.userData.U && m.userData.U.tint) m.userData.U.tint.value = i == null ? 1 : [5, 1, .15][i]; };
  const _apply = apply;
  const SKINNED = ['Paint', 'Finish', 'Livery', 'LiveryCol'];
  apply = function (k) {
    if (!bodyM) return; if (k !== 'Skin') part(k); if ((k === 'Skin' || SKINNED.includes(k)) && window.SKINS) SKINS.put(bodyM.userData.U, SKINS.shown(), true, (f) => tint((m, n) => { if (KEY.Paint.test(n)) { keep(m); f(m); } }));
  };
  function part(k) {
    if (k === 'Paint') OPT.Paint[CUSTOM][1] = cfg.hex != null ? cfg.hex : 0x38f2c8;
    if (EXTRA.includes(k)) { extra(mine(), k, cfg); if (k === 'Wheels') { part('Rims'); part('Calipers'); } return; }
    if (cfg[k] != null && !OPT[k][cfg[k]]) delete cfg[k];
    tint((m, n, mesh) => { keep(m); if (cfg[k] == null && (KEY[k] ? KEY[k].test(n) : glass.includes(mesh))) { for (const p of PROPS[k]) if (p === 'color') m.color.copy(m.userData.f0.color); else m[p] = m.userData.f0[p]; m.needsUpdate = true; } });
    _apply(k); if (k === 'Tint') tintU(bodyM, cfg.Tint); if (k === 'Rims' && window.FLAIR) tint((m, n) => { if (KEY.Rims.test(n)) { FLAIR.rim(m, null); FLAIR.rim(m, FLAIR.on('rim')); } });
  }
  const plate = () => { if (bodyM && bodyM.userData.plate) bodyM.userData.plate(cfg.plate || ''); };
  const _swap = swapCar; swapCar = function (id) { const r = _swap(id); plate(); return r; };

  // ---- looks over the network
  const N1 = { Paint: 1, Finish: 1, Rims: 1, Calipers: 1, Tint: 1, Livery: 1, LiveryCol: 1, Wheels: 1, Aero: 1, Glow: 1 };
  const txt = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 8);
  function look() { const o = { car: curCar }; for (const k in N1) if (cfg[k] != null) o[k] = cfg[k]; if (cfg.hex != null) o.hex = cfg.hex; if (window.SKINS && SKINS.worn()) { o.Skin = SKINS.worn(); if (MYTHICDATA.of(o.Skin)) o.My = MYTHIC.shown(o.Skin); } if (cfg.plate) o.plate = txt(cfg.plate); if (window.FLAIR) o.fl = FLAIR.share(); if (cfg.gear) o.gear = Object.assign({}, cfg.gear); if (window.ARMS) { o.gun = ARMS.gun(); o.skl = ARMS.skill(); } return o; }
  function clean(d) {
    const o = {}; if (!d || typeof d !== 'object') return o; if (d.car === 'concept' || LAB.SPEC[d.car]) o.car = d.car;
    for (const k in N1) if (Number.isInteger(d[k]) && OPT[k][d[k]]) o[k] = d[k];
    if (Number.isInteger(d.hex) && d.hex >= 0 && d.hex <= 0xffffff) o.hex = d.hex; o.plate = txt(d.plate); if (typeof d.Skin === 'string' && window.SKINS && SKINS.of(d.Skin) && MYTHICDATA.fits(d.Skin, o.car)) { o.Skin = d.Skin; if (MYTHICDATA.of(d.Skin)) o.My = Math.max(1, MYTHICDATA.level(d.My)); }
    if (window.FLAIR && d.fl) o.fl = FLAIR.clean(d.fl);
    o.gear = {}; for (const k of ['shield', 'armour', 'ram', 'rack']) o.gear[k] = Math.max(0, Math.min(3, (d.gear || {})[k] | 0)); if (window.ARMS) { if (ARMS.isGun(d.gun)) o.gun = d.gun; if (ARMS.D.isSkill(d.skl)) o.skl = d.skl; } return o;
  }
  // Rebuild a rival's car as `id` and give it a look (already cleaned).
  function dress(b, id, L) {
    b.skin = null; LAB.skinBot(b, id); const P = b.P; if (!P) return;
    const t = { id, m: P.m, root: b.g, old: () => b.ws.slice(), wheels: (ws) => { for (const w of b.ws) b.g.remove(w); b.ws = ws; for (const w of ws) { b.g.add(w); w.traverse((o) => { o.castShadow = false; }); } } };
    for (const k of EXTRA) extra(t, k, L);
    const each = (re, f) => b.g.traverse((o) => { if (o.isMesh && re.test(o.material.name) && o.material.userData.mine) { f(o.material); o.material.needsUpdate = true; } });
    if (L.Paint != null) { const c = L.Paint === CUSTOM ? (L.hex != null ? L.hex : 0x38f2c8) : OPT.Paint[L.Paint][1]; each(KEY.Paint, (m) => { m.map = null; m.color.set(c); }); }
    if (L.Finish != null) { const f = OPT.Finish[L.Finish]; each(KEY.Finish, (m) => { m.roughness = f[1]; m.metalness = f[2]; m.clearcoat = f[3]; m.roughnessMap = m.metalnessMap = null; }); }
    if (L.Rims != null) each(KEY.Rims, (m) => { m.map = null; m.color.set(OPT.Rims[L.Rims][1]); });
    if (L.fl && window.FLAIR) { const q = FLAIR.of(L.fl.rim); if (q) each(KEY.Rims, (m) => FLAIR.rim(m, q)); if (L.fl.decal) FLAIR.stick(P.m, b.g, FLAIR.of(L.fl.decal)); }
    if (L.Calipers != null) each(KEY.Calipers, (m) => { m.map = null; m.color.set(OPT.Calipers[L.Calipers][1]); });
    if (L.Skin && window.SKINS) SKINS.put(P.m.userData.U, L.Skin, false, (f) => each(KEY.Paint, f), L.My); if (window.MYTHIC) MYTHIC.fit(b.g, id, L.Skin, L.My);
    tintU(P.m, L.Tint); if (P.m.userData.plate && L.plate) P.m.userData.plate(L.plate);
  }

  // ---- garage extras that are not swatches: called by gDraw with its element helpers
  function panel(tab, E, R0, BT, lab) {
    const inp = 'box-sizing:border-box;background:#121314;border:1px solid #fff4;border-radius:6px;color:#fff;';
    if (tab === 'Body' && curCar !== 'concept') {
      lab('Number plate'); const p = E('input', inp + 'width:100%;padding:6px 8px;font:800 14px Inter,system-ui,sans-serif;letter-spacing:2px;text-transform:uppercase', null, R0); p.maxLength = 8; p.placeholder = LAB.SPEC[curCar].badge; p.value = cfg.plate || '';
      p.oninput = () => { cfg.plate = txt(p.value); plate(); store(); };
    }
  }
  const LABEL = { LiveryCol: 'Livery colour', Glow: 'Underglow', Aero: 'Rear wing', Wheels: 'Wheel design', Rims: 'Wheel colour', Calipers: 'Brake calipers', Tint: 'Window tint' };
  const on = (k) => cfg[k] == null ? (BASE.includes(k) ? -1 : 0) : cfg[k];

  window.LOOKS = { look, clean, dress, ownPaint, panel, LABEL, on, plate, CUSTOM };
})();
