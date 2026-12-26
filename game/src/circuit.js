/* Circuit dressing: a live timing tower at the start/finish line, floodlight towers that light the
   track at dusk and night, tail-light trails at night, and a chequered flag and fireworks at the finish.
   Uses the game's globals: S, cam, curve, len, N, prog, bots, names, LAPS, lapN, run, done, time, tm, gfx,
   hemi, setTime, v. The start/finish line is at the world origin on every map, heading +z. */
(function () {
  const X = THREE;
  const mine = [];                                  // our objects, kept out of ground raycasts
  const add = o => { o.userData.circuit = 1; S.add(o); mine.push(o); return o; };
  const rc = new X.Raycaster(); rc.camera = cam;
  const DOWN = new X.Vector3(0, -1, 0);
  function groundY(x, z, fallback) {
    rc.set(new X.Vector3(x, 200, z), DOWN);
    const h = rc.intersectObjects(S.children, true)
      .find(i => i.object.isMesh && i.object.visible && i.point.y < 120 && !isMine(i.object));
    return h ? h.point.y : fallback;
  }
  function isMine(o) { for (; o; o = o.parent) if (o.userData && o.userData.circuit) return true; return false; }

  // ---- timing tower ---------------------------------------------------------------------------
  const tc = document.createElement('canvas'); tc.width = 256; tc.height = 768;
  const ttex = new X.CanvasTexture(tc); ttex.encoding = X.sRGBEncoding; ttex.anisotropy = 4;
  const tower = new X.Group();
  {
    const frame = new X.Mesh(new X.BoxGeometry(2.6, 9.4, .7), new X.MeshStandardMaterial({ color: 0x1b1f26, metalness: .6, roughness: .45 }));
    frame.position.y = 4.7 + 3.2; frame.castShadow = true; tower.add(frame);
    const leg = new X.Mesh(new X.BoxGeometry(.9, 3.2, .6), frame.material); leg.position.y = 1.6; tower.add(leg);
    // the screen glows on its own (not tone mapped, so bloom picks it up at night)
    const scr = new X.Mesh(new X.PlaneGeometry(2.3, 6.9), new X.MeshBasicMaterial({ map: ttex, toneMapped: false }));
    scr.position.set(0, 7.9, .36); tower.add(scr);
    const back = scr.clone(); back.rotation.y = Math.PI; back.position.z = -.36; tower.add(back);
  }
  add(tower);

  function drawTower() {
    const g = tc.getContext('2d');
    g.fillStyle = '#05070b'; g.fillRect(0, 0, 256, 768);
    g.fillStyle = '#e8761f'; g.fillRect(0, 0, 256, 92);
    g.fillStyle = '#fff'; g.textAlign = 'center';
    g.font = 'italic 900 40px sans-serif'; g.fillText('RIFT3', 128, 56);
    g.font = '700 16px sans-serif'; g.fillText('LIVE TIMING', 128, 80);
    const lap = Math.max(1, Math.min(LAPS, typeof lapN === 'number' ? lapN : 1));
    g.fillStyle = done ? '#fff' : lap === LAPS ? '#ffd23a' : '#dfe2e6';
    g.font = '800 34px sans-serif';
    g.fillText(done ? 'FINISH' : !run ? 'GRID' : lap === LAPS ? 'FINAL LAP' : `LAP ${lap}/${LAPS}`, 128, 140);
    // order by distance covered; gaps in seconds at the leader's pace
    const cars = bots.map((b, i) => ({ n: names[i], p: b.p, you: false })).concat([{ n: 'YOU', p: prog, you: true }])
      .sort((a, b) => b.p - a.p);
    const pace = Math.max(25, Math.abs(typeof v === 'number' ? v : 0) * .5 + 30);  // rough metres per second
    cars.slice(0, 6).forEach((c, k) => {
      const y = 186 + k * 74;
      if (c.you) { g.fillStyle = '#ffd23a'; g.fillRect(8, y - 44, 240, 64); }
      g.fillStyle = c.you ? '#111' : '#fff'; g.textAlign = 'left';
      g.font = '800 40px sans-serif'; g.fillText(String(k + 1), 16, y);
      g.font = '700 30px sans-serif'; g.fillText(c.n.slice(0, 3), 64, y);
      g.textAlign = 'right'; g.font = '600 22px monospace';
      g.fillStyle = c.you ? '#111' : '#9fb4c8';
      g.fillText(k === 0 ? 'LEADER' : '+' + (((cars[0].p - c.p) * len / N) / pace).toFixed(1), 240, y);
    });
    ttex.needsUpdate = true;
  }

  // ---- floodlights ------------------------------------------------------------------------------
  const MAXF = 40;
  const fl = {
    pole: new X.InstancedMesh(new X.CylinderGeometry(.22, .35, 22, 8), new X.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .7, roughness: .4 }), MAXF),
    head: new X.InstancedMesh(new X.BoxGeometry(4.2, 2.2, .5), new X.MeshStandardMaterial({ color: 0x2a2f36, metalness: .5, roughness: .5 }), MAXF),
    lamp: new X.InstancedMesh(new X.PlaneGeometry(3.8, 1.8), new X.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), MAXF),
    cone: new X.InstancedMesh(new X.ConeGeometry(9, 24, 24, 1, true),
      new X.MeshBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: .07, blending: X.AdditiveBlending, depthWrite: false, side: X.DoubleSide, fog: false }), MAXF)
  };
  for (const k in fl) { fl[k].count = 0; fl[k].frustumCulled = false; add(fl[k]); }
  fl.pole.castShadow = true;

  function placeFloodlights() {
    const L = curve.getLength(), n = Math.min(MAXF, Math.max(6, Math.round(L / 125)));
    const road = curve.getSpacedPoints(600).concat(window.trackAlt ? window.trackAlt.samplesFor(curve) : []);
    const m = new X.Matrix4(), q = new X.Quaternion(), e = new X.Euler(), one = new X.Vector3(1, 1, 1), pos = new X.Vector3();
    let c = 0;
    for (let k = 0; k < n; k++) {
      const u = (k + .5) / n, p = curve.getPointAt(u), t = curve.getTangentAt(u);
      const nrm = new X.Vector3(-t.z, 0, t.x).normalize(), side = k % 2 ? 1 : -1;
      const at = p.clone().addScaledVector(nrm, side * (17 + EDGE));
      // keep clear of every stretch of road (hairpins and crossovers pass close)
      if (road.some(r => Math.hypot(r.x - at.x, r.z - at.z) < 13 + EDGE)) continue;
      if (Math.hypot(at.x, at.z) < 30) continue;   // leave the start line to the gantry and tower
      const gy = groundY(at.x, at.z, p.y);
      if (Math.abs(gy - p.y) > 9) continue;        // on a cliff, or far below a bridge: no place for a pole
      const face = Math.atan2(-nrm.x * side, -nrm.z * side);   // turn towards the track
      m.compose(pos.set(at.x, gy + 11, at.z), q.setFromEuler(e.set(0, face, 0)), one); fl.pole.setMatrixAt(c, m);
      const hp = new X.Vector3(at.x, gy + 22, at.z);
      m.compose(hp, q.setFromEuler(e.set(.35, face, 0)), one); fl.head.setMatrixAt(c, m);
      const lp = hp.clone().add(new X.Vector3(Math.sin(face), 0, Math.cos(face)).multiplyScalar(.27));
      m.compose(lp, q.setFromEuler(e.set(.35, face, 0)), one); fl.lamp.setMatrixAt(c, m);
      // the beam: a cone from the lamp down onto the track
      const tgt = p.clone().addScaledVector(nrm, side * 4); tgt.y = gy;
      const dir = tgt.clone().sub(hp), d = dir.length();
      const cq = new X.Quaternion().setFromUnitVectors(new X.Vector3(0, -1, 0), dir.clone().normalize());
      m.compose(hp.clone().addScaledVector(dir, .5), cq, new X.Vector3(1, d / 24, 1)); fl.cone.setMatrixAt(c, m);
      c++;
    }
    for (const k in fl) { fl[k].count = c; fl[k].instanceMatrix.needsUpdate = true; }
  }

  // Lamps by time of day: off by day, warm at dusk, full at night. At night they also light the track.
  function applyTime() {
    const t = typeof tm === 'number' ? tm : 0;
    fl.lamp.material.color.setScalar(t === 2 ? 3 : t === 1 ? 1.4 : .35);
    fl.cone.visible = t > (window.MAPTH && MAPTH.walls ? 1 : 0) && gfx > 0; fl.cone.material.opacity = t === 2 ? .085 : .035;
    tower.children[2].material.color.setScalar(t === 2 ? 1.3 : 1);
  }
  if (typeof setTime === 'function') {
    const prev = setTime;
    setTime = function () {
      prev.apply(this, arguments);
      if (tm === 2 && typeof hemi !== 'undefined') hemi.intensity += .28;   // floodlit circuit, not moonlight alone
      applyTime();
    };
  }

  // ---- tail-light trails at night ------------------------------------------------------------
  const TRAIL = 26;
  const trailMat = new X.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false, side: X.DoubleSide });
  const trails = [];
  function trailFor(i) {
    if (trails[i]) return trails[i];
    const geo = new X.BufferGeometry();
    const pos = new Float32Array(TRAIL * 2 * 2 * 3), col = new Float32Array(TRAIL * 2 * 2 * 3), idx = [];
    for (let s = 0; s < 2; s++) for (let k = 0; k < TRAIL - 1; k++) {
      const a = (s * TRAIL + k) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    for (let s = 0; s < 2; s++) for (let k = 0; k < TRAIL; k++) for (let j = 0; j < 2; j++) {
      const f = Math.pow(1 - k / (TRAIL - 1), 1.6), o = ((s * TRAIL + k) * 2 + j) * 3;
      col[o] = 1.1 * f; col[o + 1] = .04 * f; col[o + 2] = .03 * f;
    }
    geo.setAttribute('position', new X.BufferAttribute(pos, 3)); geo.setAttribute('color', new X.BufferAttribute(col, 3)); geo.setIndex(idx);
    const mesh = new X.Mesh(geo, trailMat); mesh.frustumCulled = false; add(mesh);
    return trails[i] = { mesh, hist: [] };
  }
  const TRAIL_SEC = .18;   // a trail covers this much of the car's recent path, whatever the frame rate
  const pt = new X.Vector3();
  function updateTrails(on) {
    const now = performance.now() / 1000;
    bots.slice(0, 6).forEach((b, i) => {
      const tr = trailFor(i); tr.mesh.visible = on;
      if (!on) { tr.hist.length = 0; return; }
      tr.hist.unshift({ p: b.g.position.clone(), t: now });
      while (tr.hist.length > 2 && (now - tr.hist[tr.hist.length - 1].t > TRAIL_SEC || tr.hist.length > 40)) tr.hist.pop();
      const H = tr.hist;
      if (H.length < 2 || H[0].p.distanceToSquared(H[1].p) > 400) { tr.mesh.visible = false; return; }   // teleported (reset)
      const pos = tr.mesh.geometry.attributes.position.array;
      const dir = new X.Vector3().subVectors(H[0].p, H[1].p); if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1); dir.normalize();
      const side = new X.Vector3(-dir.z, 0, dir.x);
      for (let k = 0; k < TRAIL; k++) {
        // sample along the recorded path, so the fade spans the whole trail
        const f = k / (TRAIL - 1) * (H.length - 1), a = Math.floor(f), w = f - a;
        pt.copy(H[a].p).lerp(H[Math.min(a + 1, H.length - 1)].p, w);
        for (let s = 0; s < 2; s++) {
          const cx = pt.x - dir.x * 2.1 + side.x * (s ? .72 : -.72), cz = pt.z - dir.z * 2.1 + side.z * (s ? .72 : -.72);
          for (let j = 0; j < 2; j++) {
            const o = ((s * TRAIL + k) * 2 + j) * 3;
            pos[o] = cx; pos[o + 1] = pt.y + .62 + (j ? .07 : -.07); pos[o + 2] = cz;
          }
        }
      }
      tr.mesh.geometry.attributes.position.needsUpdate = true;
    });
  }

  // ---- chequered flag and fireworks ------------------------------------------------------------
  const fc = document.createElement('canvas'); fc.width = fc.height = 128;
  { const g = fc.getContext('2d'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#111' : '#f4f4f4'; g.fillRect(x * 16, y * 16, 16, 16); } }
  const ftex = new X.CanvasTexture(fc); ftex.encoding = X.sRGBEncoding;
  const flagGeo = new X.PlaneGeometry(2.2, 1.5, 16, 8), flagRest = flagGeo.attributes.position.array.slice();
  const flag = new X.Group();
  {
    const pole = new X.Mesh(new X.CylinderGeometry(.04, .04, 2.6, 6), new X.MeshStandardMaterial({ color: 0xdddddd, metalness: .8, roughness: .3 }));
    pole.position.y = 1.3; flag.add(pole);
    const cloth = new X.Mesh(flagGeo, new X.MeshStandardMaterial({ map: ftex, side: X.DoubleSide, roughness: .9 }));
    cloth.position.set(1.1, 1.95, 0); cloth.castShadow = true; flag.add(cloth);
  }
  flag.visible = false; add(flag);

  const MAXP = 900;
  const fw = { pos: new Float32Array(MAXP * 3), vel: new Float32Array(MAXP * 3), col: new Float32Array(MAXP * 3), life: new Float32Array(MAXP), next: 0 };
  const fwGeo = new X.BufferGeometry();
  fwGeo.setAttribute('position', new X.BufferAttribute(fw.pos, 3)); fwGeo.setAttribute('color', new X.BufferAttribute(fw.col, 3));
  const fwPts = new X.Points(fwGeo, new X.PointsMaterial({ size: 1.5, vertexColors: true, transparent: true, blending: X.AdditiveBlending, depthWrite: false, toneMapped: false }));
  fwPts.frustumCulled = false; add(fwPts);
  const HUES = [[1.6, .35, .1], [.3, .8, 1.8], [1.8, 1.4, .3], [1.2, .3, 1.6], [.4, 1.6, .5]];
  function burst(x, y, z) {
    const c = HUES[Math.floor(Math.random() * HUES.length)];
    for (let k = 0; k < 150; k++) {
      const i = fw.next = (fw.next + 1) % MAXP, o = i * 3;
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), sp = 11 + Math.random() * 4;
      fw.pos[o] = x; fw.pos[o + 1] = y; fw.pos[o + 2] = z;
      fw.vel[o] = Math.sin(ph) * Math.cos(th) * sp; fw.vel[o + 1] = Math.cos(ph) * sp; fw.vel[o + 2] = Math.sin(ph) * Math.sin(th) * sp;
      fw.life[i] = 1.6 + Math.random() * .6;
      fw.col[o] = c[0]; fw.col[o + 1] = c[1]; fw.col[o + 2] = c[2];
    }
  }
  function stepFireworks(dt) {
    for (let i = 0; i < MAXP; i++) {
      if (fw.life[i] <= 0) continue;
      const o = i * 3; fw.life[i] -= dt;
      fw.vel[o + 1] -= 6 * dt;
      for (let a = 0; a < 3; a++) { fw.vel[o + a] *= 1 - 1.2 * dt; fw.pos[o + a] += fw.vel[o + a] * dt; }
      if (fw.life[i] < .9) { const k = Math.pow(.05, dt); fw.col[o] *= k; fw.col[o + 1] *= k; fw.col[o + 2] *= k; }   // embers fade
      if (fw.life[i] <= 0) fw.pos[o + 1] = -1e4;
    }
    fwGeo.attributes.position.needsUpdate = true; fwGeo.attributes.color.needsUpdate = true;
  }

  // ---- layout per map ----------------------------------------------------------------------
  let laidFor = null;
  function layout() {
    laidFor = curve;
    const street = !!(window.MAPTH && MAPTH.street); tower.visible = flag.visible = !street; if (street) { for (const k in fl) fl[k].count = 0; applyTime(); return; }      // a city street is no circuit
    S.updateMatrixWorld(true);   // raycasts read world matrices; on the first frame nothing has rendered yet
    const ty = groundY(ow(-11), 16, 0);
    tower.position.set(ow(-11), ty, 16); tower.rotation.y = 2.55;   // screen turned towards cars on the approach (they come from -z)
    const fy = groundY(ow(-8.6), -.5, 0);
    flag.position.set(ow(-8.6), fy + 5.6, -.5); flag.rotation.y = -Math.PI / 2;
    placeFloodlights(); applyTime();
  }

  // ---- per frame ------------------------------------------------------------------------------
  let last = performance.now(), towerAt = 0, wasDone = false, show = 0, wasRun = false;
  function tick() {
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
    if (typeof curve !== 'undefined' && curve !== laidFor) layout();     // a new map was loaded
    if (now - towerAt > 500 && !(window.arena && window.arena.on)) { towerAt = now; drawTower(); }
    if (run && !wasRun) { show = 0; flag.visible = false; }
    wasRun = run;

    updateTrails(tm === 2 && gfx > 0 && run);

    // Chequered flag: out from the final lap, waved hard at the finish.
    const lap = typeof lapN === 'number' ? lapN : 1;
    flag.visible = !(window.MAPTH && MAPTH.street) && ((run && lap >= LAPS) || done);
    if (flag.visible) {
      const w = done ? 9 : 4, a = done ? .55 : .2, p = flagGeo.attributes.position.array, t = now / 1000;
      for (let i = 0; i < p.length; i += 3) {
        const x = flagRest[i] + 1.1;                    // 0 at the pole, 2.2 at the free end
        p[i + 2] = Math.sin(x * 2.6 - t * w) * a * (x / 2.2);
        p[i + 1] = flagRest[i + 1] - x * x * .03;
      }
      flagGeo.attributes.position.needsUpdate = true; flagGeo.computeVertexNormals();
      flag.rotation.z = done ? Math.sin(t * 5) * .35 : 0;
    }
    // Fireworks over the grandstands when you finish.
    if (done && !wasDone) show = 9;
    if (!done) show = 0;                 // a new race started
    wasDone = done;
    if (show > 0) {
      const before = show; show -= dt;
      if (Math.floor(before * 2.2) !== Math.floor(show * 2.2)) {
        // over the straight ahead of the line, where a finishing driver is looking
        const sx = (Math.random() < .5 ? -1 : 1) * (16 + Math.random() * 22);
        burst(sx, 22 + Math.random() * 10, 70 + Math.random() * 90);
      }
    }
    stepFireworks(dt);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  window.circuit = { layout, burst, tower, flag, floodlights: fl };
})();
