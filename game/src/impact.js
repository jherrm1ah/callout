// Where a shot ends in Riftfall: a hole in the wall, dust off the plaster, stone chips, sparks off steel, a splash on water, light on the ground
// round whoever fires, a bullet that goes past the ear, and the echo when the firing stops. Only for the eye and the ear: who is hit and for how much is
// decided elsewhere. Exposes window.IMPACT.
(() => {
  if (!window.THREE || !window.GUN || !window.RIFTWORLD) return;
  const X = window.THREE, GU = window.GUN, WD = window.RIFTWORLD, V3 = X.Vector3, NM = 72, NS = 10, NC = 72, STAY = 14, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STEEL = { wreck: 1, rail: 1, hangar: 1, plane: 1, tank: 1, box: 1, lip: 1, shed: 1 }, STONE = { rock: 1, rubble: 1 };
  const paint = (s, f) => { const c = document.createElement('canvas'); c.width = c.height = s; f(c.getContext('2d'), s); return new X.CanvasTexture(c); };
  let T = null; const pics = () => T || (T = {
    // the hole, the plaster broken off round it, and cracks
    hole: paint(64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, 'rgba(6,5,5,.85)'); g.addColorStop(.5, 'rgba(24,20,18,.5)'); g.addColorStop(1, 'rgba(24,20,18,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); c.fillStyle = 'rgba(150,134,112,.34)'; c.beginPath(); for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283, r = 10 + (i * 37 % 13); c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } c.fill(); c.strokeStyle = 'rgba(12,10,9,.7)'; c.lineWidth = 1.3; for (let i = 0; i < 6; i++) { const a = i * 1.07 + .3, r = 17 + (i * 23 % 12); c.beginPath(); c.moveTo(32, 32); c.lineTo(32 + Math.cos(a + .2) * r * .55, 32 + Math.sin(a + .2) * r * .55); c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); c.stroke(); } c.fillStyle = '#060505'; c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, r = 6 + (i * 5 % 5); c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } c.fill(); }),
    scorch: paint(64, (c) => { for (let i = 0; i < 22; i++) { const a = i * 2.4, d = 15 * Math.sqrt(i / 22), x = 32 + Math.sin(a) * d, y = 32 + Math.cos(a) * d, r = 8 + i * 7 % 7, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(8,6,5,.34)'); g.addColorStop(1, 'rgba(8,6,5,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); } }),
    glow: paint(64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,190,110,.75)'); g.addColorStop(.4, 'rgba(255,140,60,.28)'); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }) });

  function system(parent, sys, view) {
    const P = pics(), Z = new V3(0, 0, 1), n0 = new V3(), q = new X.Object3D(), roll = new X.Quaternion(), hue = new X.Color(), plane = new X.PlaneGeometry(1, 1), M = [], S = [], C = [];
    const flat = (map) => new X.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 });
    const mm = new X.InstancedMesh(plane, flat(P.hole), NM), sm = new X.InstancedMesh(plane, flat(P.scorch), NS), cm = new X.InstancedMesh(new X.TetrahedronGeometry(1, 0), new X.MeshBasicMaterial(), NC);
    const gl = new X.Mesh(plane, new X.MeshBasicMaterial({ map: P.glow, transparent: true, depthWrite: false, blending: X.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 })); gl.rotation.x = -Math.PI / 2; gl.visible = false; let glN = false, glT = 0, glS = 1;
    for (let i = 0; i < NC; i++) cm.setColorAt(i, hue.setRGB(1, 1, 1)); for (const m of [mm, sm, cm]) { m.count = 0; m.visible = false; } for (const m of [mm, sm, cm, gl]) { m.frustumCulled = false; m.raycast = () => {}; parent.add(m); } mm.renderOrder = sm.renderOrder = 2; gl.renderOrder = 3;
    let chipT = 0, zipT = 0, idle = 9, tail = null;
    const away = (x, z) => { const v = view(); return v ? Math.hypot(v.x - x, v.z - z) : 1e9; };
    const lay = (L, max, x, y, z, nx, ny, nz, s) => { if (L.length >= max) L.shift(); L.push({ x: x + nx * .02, y: y + ny * .08, z: z + nz * .02, nx, ny, nz, s, r: Math.random() * 6.283, t: 0, put: false }); L.dirty = true; };
    /** Bits that fly off along the normal. hot: they glow and die out. */
    const chips = (n, x, y, z, nx, ny, nz, col, hot, e = 1) => { for (let i = 0; i < n; i++) { if (C.length >= NC) C.shift(); const v = (hot ? 3 + Math.random() * 6 : 1.5 + Math.random() * 3) * e, r = () => (Math.random() - .5) * v * 1.5; C.push({ x, y, z, vx: nx * v + r(), vy: ny * v + r() + 1.4, vz: nz * v + r(), g: y - 30, hot, col, s: hot ? .016 + Math.random() * .016 : .022 + Math.random() * .036, a: Math.random() * 6, w: 10 + Math.random() * 20, t: 0, d: hot ? .16 + Math.random() * .24 : .5 + Math.random() * .4 }); } };
    const say = (k, vol, d, rate) => { const n = performance.now(); if (d > 70 || n - chipT < 55) return; chipT = n; GU.own(k, vol * Math.min(1, 7 / Math.max(5, d)), rate); };
    /** A shot ends at (x, y, z) on something that faces (nx, ny, nz). what: 'steel', 'stone', 'plaster', 'earth', 'sand', 'snow', 'water'. big: 1 a rifle, more for heavier ones. */
    function end(what, x, y, z, nx, ny, nz, big = 1, flat = true) {
      const d = away(x, z); if (d > 130) return; const near = d < 60, wide = Math.min(1.8, .8 + big * .3), out = (k, v, a, b, life) => sys.puff(k, x + nx * .08, y + ny * .08, z + nz * .08, nx * v + (Math.random() - .5) * .7, ny * v + .35, nz * v + (Math.random() - .5) * .7, a * wide, b * wide, life);
      if (what === 'water') { for (let i = 0; i < 3; i++) sys.puff('white', x, y, z, (Math.random() - .5) * 1.2, 3 + Math.random() * 2.4, (Math.random() - .5) * 1.2, .14, .9 * wide, .4 + Math.random() * .2); say('plop', .3, d, 1); return; }
      if (what === 'steel') { sys.spark(x + nx * .06, y + ny * .06, z + nz * .06, .9 * wide); if (near) chips(8, x, y, z, nx, ny, nz, 0xffc25a, true); out('stone', .8, .08, .42, .3); say('plink', .3, d, .85 + Math.random() * .5); }
      else if (what === 'earth' || what === 'sand' || what === 'snow') { const k = what === 'snow' ? 'white' : 'dust'; out(k, 1.6, .26, 1.6, .7); out(k, 3, .2, 1, .5); if (near && what === 'earth') chips(3, x, y, z, nx, ny, nz, 0x4a3b2c, false); say('chip', .16, d, .62 + Math.random() * .12); }
      else { out('stone', 1.2, .3, 1.7, .85); out('stone', 2.6, .22, 1.15, .6); out('stone', 5, .12, .7, .36); sys.spark(x + nx * .06, y + ny * .06, z + nz * .06, .55 * wide); if (near) chips(6, x, y, z, nx, ny, nz, what === 'stone' ? 0x77716a : 0xa59a89, false); say('chip', .26, d, .9 + Math.random() * .3); }
      if (flat) lay(M, NM, x, y, z, nx, ny, nz, (what === 'steel' ? .17 : what === 'plaster' || what === 'stone' ? .34 : .26) * wide);
    }
    /** What a wall is made of, and what the ground is made of. */
    const even = (s) => !!(s.a && s.b) && !/^(wreck|plane|rock|rubble|lip|tree)$/.test(s.k);                                                       // a hole lies flat, so only on a flat wall
    const wallOf = (s) => STEEL[s.k] ? 'steel' : STONE[s.k] ? 'stone' : 'plaster';
    const groundOf = (x, z, y, deck) => { if (!deck && y <= .02) return 'water'; if (deck || WD.paved(x, z) || view() && view().w && view().w.roadAt(x, z).d < 8) return 'stone'; const k = WD.soil(x, z, y); return k === 'dry' ? 'sand' : k === 'snow' ? 'snow' : k === 'peak' ? 'stone' : 'earth'; };
    /** Somebody or their car is hit: steel flies the way the shot came from. */
    function body(x, y, z, dx, dz, big = 1) { if (away(x, z) > 130) return; chips(5 + Math.min(5, big * 2 | 0), x, y, z, -dx, .25, -dz, 0xffb648, true, 1 + big * .15); sys.puff('smoke', x, y, z, -dx, .8, -dz, .1, .55, .3); }
    function scorch(x, y, z, s) { if (away(x, z) > 160) return; lay(S, NS, x, y, z, 0, 1, 0, s); if (away(x, z) < 70) chips(10, x, y + .2, z, 0, 1.3, 0, 0x4a4038, false, 1.9); }
    /** Somebody is out of it: hot steel in all directions. */
    function wreck(x, y, z, big) { if (away(x, z) > 160) return; chips(big ? 22 : 12, x, y, z, 0, .8, 0, 0xffb040, true, big ? 2 : 1.4); chips(big ? 9 : 4, x, y, z, 0, 1, 0, 0x2c2d30, false, big ? 2 : 1.3); }
    /** Light on the ground round somebody who fires. */
    function lit(x, y, z, s) { gl.position.set(x, y + .1, z); glS = s; glT = .06; glN = true; gl.scale.setScalar(s * (.85 + Math.random() * .3)); gl.visible = true; }
    /** A shot of somebody else goes past at d metres. */
    function past(d) { const n = performance.now(); if (d > 3.2 || n - zipT < 130) return; zipT = n; GU.own('zip', .5 * (1 - d / 4.5), .85 + Math.random() * .4); }
    /** One of ours was fired; when no more follow the echo comes back. */
    const fired = (vol, rate) => { idle = 0; tail = [vol, rate]; };
    function tick(dt) {
      if (glN) glN = false; else if (glT > 0 && (glT -= dt) <= 0) gl.visible = false; if (tail && (idle += dt) > .2) { GU.own('echo', tail[0], tail[1]); tail = null; }
      for (const [L, m] of [[M, mm], [S, sm]]) { let k = L.dirty; for (const o of L) { o.t += dt; if (o.t > STAY - 1) k = true; } while (L.length && L[0].t >= STAY) L.shift(); if (!k) continue; L.dirty = false;
        L.forEach((o, i) => { q.position.set(o.x, o.y, o.z); q.quaternion.setFromUnitVectors(Z, n0.set(o.nx, o.ny, o.nz)).multiply(roll.setFromAxisAngle(Z, o.r)); q.scale.setScalar(o.s * Math.min(1, STAY - o.t)); q.updateMatrix(); m.setMatrixAt(i, q.matrix); }); m.count = L.length; m.visible = L.length > 0; m.instanceMatrix.needsUpdate = true; }
      for (let i = C.length - 1; i >= 0; i--) { const c = C[i]; if ((c.t += dt) >= c.d) { C.splice(i, 1); continue; } c.vy -= (c.hot ? 7 : 12) * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.w * dt; }
      C.forEach((c, i) => { const u = 1 - c.t / c.d; q.position.set(c.x, c.y, c.z); if (c.hot) { q.quaternion.setFromUnitVectors(Z, n0.set(c.vx, c.vy, c.vz).normalize()); q.scale.set(c.s, c.s, c.s * 7); } else { q.rotation.set(c.a, c.a * .7, 0); q.scale.setScalar(c.s * Math.min(1, u * 3)); } q.updateMatrix(); cm.setMatrixAt(i, q.matrix); hue.set(c.col); if (c.hot) hue.multiplyScalar(.35 + u * 1.1); cm.setColorAt(i, hue); });
      cm.count = C.length; cm.visible = C.length > 0; if (C.length) cm.instanceMatrix.needsUpdate = cm.instanceColor.needsUpdate = true;
    }
    return { end, body, scorch, wreck, lit, past, fired, tick, wallOf, even, groundOf, get marks() { return M.length; }, get last() { return M[M.length - 1]; }, get bits() { return C.length; } };
  }
  window.IMPACT = { system, calm };
})();
