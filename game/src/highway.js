// Highway Battle: alone against traffic on the desert speedway, 75 seconds. Squeeze past cars for points; quick ones
// in a row are worth more. Each rival has left a score to beat, and the next one waits behind it.
(() => {
  if (!window.MODES || !window.callout) return;
  const X = THREE, CO = window.callout, TIME = 75, COUNT = 30, LANES = [-7.6, -2.55, 2.55, 7.6], ROW = LANES.slice(), MAP = 1, AHEAD = 430, BACK = 60;
  const TARGETS = [['VOLT', 4000], ['KADA', 8000], ['ORBIT', 12000], ['FRACTAL', 17000], ['NEONDAY', 23000]];
  const LINES = { VOLT: 'That is my score up there. Try and touch it.', KADA: 'You think you can thread it better than me? Show me.', ORBIT: 'I have watched you drive in traffic. My score is safe.', FRACTAL: 'My run was clean from start to end. Yours will not be.', NEONDAY: 'Nobody has beaten my highway run. You will not be the first.' };
  const st = (() => { try { const s = JSON.parse(load('apex-highway') || '{}'); return { best: +s.best || 0, beat: Math.max(0, Math.min(5, s.beat | 0)) }; } catch (e) { return { best: 0, beat: 0 }; } })();

  // ------------------------------------------------------------------ everyday cars, cheap to draw: 3 kinds x 3 materials
  const KINDS = [
    { l: 4.5, w: 1.84, h: 1.44, side: [[-2.24, .42], [-2.26, .78], [-2.02, .96], [-1.5, 1.0], [1.0, .98], [2.05, .8], [2.24, .62], [2.24, .34], [-2.18, .32]], cab: [[-1.72, .96], [-1.0, 1.4], [.1, 1.44], [1.12, .96]], wz: [-1.4, 1.42], r: .33 },
    { l: 5.2, w: 2.0, h: 2.2, side: [[-2.6, .4], [-2.6, 2.02], [-2.46, 2.16], [.9, 2.2], [1.3, 2.08], [1.98, 1.22], [2.52, 1.04], [2.62, .8], [2.62, .36], [-2.6, .34]], cab: [[.55, 1.3], [.62, 2.0], [1.26, 2.02], [1.93, 1.27]], wz: [-1.7, 1.72], r: .36 },
    { l: 8.6, w: 2.45, h: 3.3, side: [[-4.3, .92], [-4.3, 3.3], [2.05, 3.3], [2.05, .92]], cab: [[2.98, 1.5], [3.0, 2.36], [3.7, 2.36], [4.24, 1.5]], nose: [[2.2, .55], [2.2, 2.62], [3.72, 2.62], [4.26, 1.52], [4.3, .5]], wz: [-3.1, -1.9, 3.1], r: .5 }];
  const PAINT = [0xd7dade, 0xf1f2f2, 0x2b2f36, 0x8d949c, 0x14161a, 0x243b63, 0x7d1b1b, 0x3c5a48, 0xb59b6a, 0x4d6f94];
  let fleet = null, cars = [], q = null, M = null, meP = 0, hold = false, shut = -1, wall = null;       // shut: a lane kept clear (the getaway truck's); wall: a checkpoint nobody drives through
  function build() {
    const prof = (pts, w, bv) => { const s = new X.Shape(); pts.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); const g = new X.ExtrudeGeometry(s, { depth: w - 2 * bv, bevelEnabled: true, bevelSize: bv * .6, bevelThickness: bv, bevelSegments: 3, steps: 1 }); g.translate(0, 0, -(w - 2 * bv) / 2); g.rotateY(-Math.PI / 2); return g; };
    const box2 = (w, h2, l, px, py, pz) => new X.BoxGeometry(w, h2, l).translate(px, py, pz), join = (list) => X.BufferGeometryUtils.mergeBufferGeometries(list.map((g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; }));
    const tint = (g, c) => { const n = g.index ? g.toNonIndexed() : g, k = new X.Color(c), a = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([k.r, k.g, k.b], i); n.setAttribute('color', new X.BufferAttribute(a, 3)); return n; };
    const paint = new X.MeshStandardMaterial({ roughness: .32, metalness: .35 }), dark = new X.MeshStandardMaterial({ color: 0x0b0d10, roughness: .28, metalness: .2 }), lamp = new X.MeshBasicMaterial({ vertexColors: true });
    const root = new X.Group(); fleet = { root, kinds: KINDS.map((k) => {
      const body = [prof(k.side, k.w, .1)], gl = [prof(k.cab, k.w * (k.nose ? 1.01 : .84), .06)], L = k.l / 2;
      if (k.nose) body.push(prof(k.nose, k.w * .97, .08)); else if (k.h < 2) body.push(prof(k.cab.map(([a, b]) => [a * .8 - .06, b === .96 ? 1.0 : b + .03]).map(([a, b]) => [a, Math.min(b, 1.47)]), k.w * .74, .06));
      for (const wz of k.wz) for (const s of [-1, 1]) gl.push(new X.CylinderGeometry(k.r, k.r, .24, 16).rotateZ(Math.PI / 2).translate(s * (k.w / 2 - .1), k.r, wz));
      gl.push(box2(k.w * .9, .16, .1, 0, .42, -L), box2(k.w * .7, .14, .1, 0, .46, L)); if (k.nose) gl.push(box2(.9, .16, 6.6, 0, .78, -.9));
      const y0 = k.nose ? .8 : k.h > 2 ? .98 : .8, f = k.nose ? .74 : .66, lm = []; for (const s of [-1, 1]) lm.push(tint(box2(.34, .13, .06, s * k.w / 2 * .74, y0, -L - .03), 0xff2a1c), tint(box2(.36, .12, .06, s * k.w / 2 * .74, f, L - (k.nose ? -.02 : .06)), 0xfff3d8));
      const ms = [[join(body), paint], [join(gl), dark], [X.BufferGeometryUtils.mergeBufferGeometries(lm.map((g) => { g.deleteAttribute('uv'); return g; })), lamp]].map(([g, m]) => { const o = new X.InstancedMesh(g, m, COUNT); o.frustumCulled = false; o.count = 0; o.castShadow = m === paint; if (m === paint) o.instanceColor = new X.InstancedBufferAttribute(new Float32Array(COUNT * 3), 3); root.add(o); return o; });
      return ms; }) };
    q = new X.Object3D(); q.rotation.order = 'YXZ';
  }

  // ------------------------------------------------------------------ traffic
  const m1 = () => len / N, fr = () => { const i = wrap(idx); return prog + ((x - P[i].x) * D[i].x + (z - P[i].z) * D[i].z) / m1(); }, side = () => { const i = wrap(idx); return (x - P[i].x) * D[i].z - (z - P[i].z) * D[i].x; };
  function put(c, d, first) {           // drop a car d metres from the player, in a lane with room; never build a wall across the road
    const p = fr() + d / m1(); for (let t = 0; t < 12; t++) {
      const l = Math.random() * 4 | 0, pp = p + (t * 9 + Math.random() * 8) / m1() * (first ? 1 : 1);
      const near = cars.filter((o) => o !== c && o.on && Math.abs(o.p - pp) * m1() < 26); if (l === shut || near.some((o) => o.lane === l) || new Set(near.map((o) => o.lane)).size > 2) continue;
      const r = Math.random(); Object.assign(c, { on: true, p: pp, lane: l, to: l, off: LANES[l] + (Math.random() - .5) * .7, v: 0, k: r < .62 ? 0 : r < .86 ? 1 : 2, col: PAINT[Math.random() * PAINT.length | 0], seen: false, hit: 0, turn: 4 + Math.random() * 14, vy: 0 });
      c.cruise = (c.k === 2 ? 20 : 23) + l * 1.6 + Math.random() * 3; c.v = c.cruise; return true;
    } c.on = false; return false;
  }
  function traffic(dt, me, off) {
    const m = m1(), L = cars.filter((c) => c.on);
    for (const c of cars) {
      if (!c.on || (c.p - me) * m < -BACK || (c.p - me) * m > AHEAD + 160) { put(c, AHEAD * (.75 + Math.random() * .3)); continue; }
      if (wall != null && c.p < wall && (wall - c.p) * m < 26) { put(c, AHEAD * (.9 + Math.random() * .3)); continue; }
      let lead = null; for (const o of L) if (o !== c && (o.lane === c.lane || o.to === c.lane) && o.p > c.p && (o.p - c.p) * m < 24 && (!lead || o.p < lead.p)) lead = o;
      const want = lead ? Math.min(c.cruise, lead.v - 1) : c.cruise; c.v += Math.max(-9, Math.min(2.5, want - c.v)) * dt; c.p += c.v * dt / m; c.turn -= dt;
      if (c.lane === shut && c.to === shut) { c.to = shut ? shut - 1 : 1; c.blink = .5; }
      if (c.turn < 0 && c.to === c.lane) { c.turn = 9 + Math.random() * 14; const n = c.lane + (Math.random() < .5 ? -1 : 1), gap = (me - c.p) * m; if (n >= 0 && n < 4 && n !== shut && !(gap > -22 && gap < 6) && !L.some((o) => o !== c && (o.lane === n || o.to === n) && Math.abs(o.p - c.p) * m < 20)) { c.to = n; c.blink = 1.1; } }
      if (c.blink > 0) c.blink -= dt; else if (c.to !== c.lane) { const d = LANES[c.to] - c.off; c.vy += Math.max(-4 * dt, Math.min(4 * dt, Math.sign(d) * Math.min(1.9, Math.abs(d) * 1.4) - c.vy)); c.off += c.vy * dt; if (Math.abs(d) < .15) { c.lane = c.to; c.vy = 0; } }
      if (c.hit > 0) c.hit -= dt;
    }
  }
  function paintCars(list = cars, me = meP) {
    if (!fleet || !fleet.root.visible) return; const n = [0, 0, 0], col = new X.Color(), blink = performance.now() % 500 < 250;
    for (const c of list) if (c.on) { const p = L0 + c.p, i = wrap(p), j = wrap(p + 1), f = p - Math.floor(p), dx = D[i].x, dz = D[i].z; if (Math.abs(c.p - me) * m1() > AHEAD) continue;
      q.position.set(P[i].x + (P[j].x - P[i].x) * f + dz * c.off, P[i].y + (P[j].y - P[i].y) * f, P[i].z + (P[j].z - P[i].z) * f - dx * c.off); q.rotation.set(-Math.atan((P[j].y - P[i].y) * N / len), Math.atan2(dx, dz) + Math.atan2(c.vy, Math.max(8, c.v)), c.blink > 0 && blink ? .006 : 0); q.updateMatrix();
      const K2 = fleet.kinds[c.k]; for (const o of K2) o.setMatrixAt(n[c.k], q.matrix); K2[0].setColorAt(n[c.k]++, col.set(c.col)); }
    fleet.kinds.forEach((K2, k) => K2.forEach((o, u) => { o.count = n[k]; o.instanceMatrix.needsUpdate = true; if (!u && o.instanceColor) o.instanceColor.needsUpdate = true; }));
  }

  // ------------------------------------------------------------------ points and crashes
  function crash(c, dl, dw, on) {
    const rear = Math.abs(dl) - (KINDS[c.k].l + 4.5) / 2 > Math.abs(dw) - (KINDS[c.k].w + 1.95) / 2, now = performance.now();
    if (rear) { if (dl > 0) { v = Math.min(v, c.v * .72); c.v = Math.max(c.v, c.v + 5); c.p += .8 / m1(); } else { v += 2; c.v *= .7; } } else { const i = wrap(idx), s = Math.sign(-dw) || 1; x += D[i].z * s * .35; z -= D[i].x * s * .35; v *= .93; c.off -= s * .25; }
    if (c.hit > 0) return; c.hit = 1.6; carT = now; shake = Math.max(shake, rear ? .6 : .3); try { if (snd) snd.thud(rear ? 1 : .5); } catch (e) {}
    on.crash(rear && dl > 0);
  }
  /** One step of traffic round the player. on.near(tight) for a close pass, on.crash(head on) for a hit. */
  function roll(dt, on) {
    const me = meP = fr(), off = side(), m = m1(); traffic(dt, me, off);
    for (const c of cars) if (c.on) {
      const K2 = KINDS[c.k], dl = (c.p - me) * m, dw = c.off - off, was = c.dl; c.dl = dl;
      if (Math.abs(dl) < (K2.l + 4.4) / 2 && Math.abs(dw) < (K2.w + 1.9) / 2) { crash(c, dl, dw, on); continue; }
      if (was > 0 && dl <= 0 && was < 20 && c.hit <= 0 && v - c.v > 9) {
        const gap = Math.abs(dw) - (K2.w + 1.95) / 2; if (gap > 1.25) continue; MODES.count('near'); on.near(gap < .55);
      }
    }
  }
  // Traffic for other events (police.js) and for the replay.
  const kit = { LANES, KINDS, fr, side, m1, roll, get cars() { return cars; },
    open() { if (!fleet) build(); S.add(fleet.root); fleet.root.visible = true; return fleet; }, close() { if (fleet) { fleet.root.visible = false; S.remove(fleet.root); } cars = []; },
    /** Up to n cars on the road; new ones join far ahead. */
    more(n) { while (cars.length < n) cars.push({ on: false, dl: 0 }); }, keep(lane) { shut = lane; }, stop(p) { wall = p; }, clear(lane, a, b) { for (const c of cars) if (c.on && (c.lane === lane || c.to === lane) && c.p > a && c.p < b) c.on = false; },
    fill(n) { shut = -1; wall = null; ROW.forEach((o, i) => { LANES[i] = o * HW / 10.5; }); cars = Array.from({ length: n }, () => ({ on: false, dl: 0 })); meP = prog; cars.forEach((c, i) => put(c, 70 + i * (AHEAD - 40) / Math.max(1, n), true)); paintCars(); },
    snap: () => cars.filter((c) => c.on).map((c) => ({ on: true, p: c.p, off: c.off, v: c.v, vy: c.vy, k: c.k, col: c.col, blink: c.blink })), show(list, me) { hold = !!list; if (list) paintCars(list, me); } };

  function tick(dt) {
    if (M.over) return; M.left = TIME - time; M.comboT -= dt; if (M.comboT < 0) M.combo = 0;
    if (v > 55) M.score += (v - 55) * 3.2 * dt;                                  // holding real speed counts too
    roll(dt, { crash(head) { M.combo = 0; M.hits++; if (head) MODES.say('CRASH', 'Combo lost', '#ff7a6a', 1100); }, near(tight) {
        M.combo = Math.min(10, M.combo + 1); M.comboT = 4; M.near++; M.top = Math.max(M.top, M.combo);
        const pts = Math.round((tight ? 160 : 100) * (1 + (M.combo - 1) * .25)); M.score += pts; nitro = Math.min(1, nitro + .05); MODES.say(`+${pts}`, (tight ? 'So close' : 'Near miss') + (M.combo > 1 ? `  x${M.combo}` : ''), tight ? '#4dd8ff' : '#fff', 900); try { if (snd) shot('wind', .5); } catch (e) {}
      } });
    if (M.goal && !M.passed && M.score >= M.goal[1]) { M.passed = true; MODES.say(`You passed ${M.goal[0]}`, 'Keep going', '#6dff8a', 2200); }
    MODES.strip([[Math.max(0, M.left).toFixed(1), 'SECONDS', M.left < 10 ? '#ff7a6a' : ''], [Math.floor(M.score).toLocaleString(), 'SCORE', M.passed ? '#6dff8a' : ''], M.goal ? [M.goal[1].toLocaleString(), M.goal[0]] : [st.best.toLocaleString(), 'YOUR BEST'], ['x' + Math.max(1, M.combo), 'COMBO', M.combo > 1 ? '#4dd8ff' : '']]);
    if (M.left <= 0) { M.over = true; MODES.finish(); }
  }
  const DEF = {
    id: 'highway', name: 'Highway Battle', laps: 99, map: MAP, bots: [], quiet: true,
    begin() { kit.open(); },
    reset() {
      M = { score: 0, combo: 0, comboT: 0, near: 0, hits: 0, top: 0, left: TIME, goal: TARGETS[st.beat] || null, passed: false, over: false, spoke: false }; kit.fill(COUNT);
    },
    tick(dt) { if (!M.spoke && time > .5) { M.spoke = true; if (M.goal) { MODES.say(`Beat ${M.goal[0]}`, M.goal[1].toLocaleString() + ' points. Squeeze past the traffic', '#fff', 3000); if (CO.mode() !== 'off') CO.speak(LINES[M.goal[0]], M.goal[0]); } } tick(dt); },
    end() { kit.close(); M = null; }, info: () => ({ score: Math.floor(M.score), won: M.won }),
    hud: () => 'HIGHWAY BATTLE', sub: () => M ? `${Math.ceil(M.left)} seconds left  ·  ${Math.floor(M.score).toLocaleString()} points` : '',
    pay() {
      const s = Math.floor(M.score); let n = Math.min(600, Math.round(s / 25)); M.record = s > st.best; if (M.record) st.best = s; M.won = false;
      if (M.goal && s >= M.goal[1]) { M.won = true; while (TARGETS[st.beat] && s >= TARGETS[st.beat][1]) { st.beat++; n = Math.min(950, n + 300); } } save('apex-highway', JSON.stringify(st)); return n;
    },
    result() {
      const s = Math.floor(M.score).toLocaleString(), g = M.goal, nx = TARGETS[st.beat];
      return { badge: s, title: M.won ? `You beat ${g[0]}` : M.record ? 'New best score' : g ? `${g[0]} keeps the top spot` : 'Highway run', sub: M.won && nx ? `Next: ${nx[0]} with ${nx[1].toLocaleString()}` : 'Your best: ' + st.best.toLocaleString(),
        rows: [['·', 'Near misses', M.near], ['·', 'Best combo', 'x' + Math.max(1, M.top)], ['·', 'Crashes', M.hits]].concat(g ? [['·', g[0] + ' to beat', g[1].toLocaleString()]] : []), line: `${s} points, ${M.near} near misses` };
    },
  };
  (function frame() { if (!garage && !hold) paintCars(); requestAnimationFrame(frame); })();
  MODES.extra.push(() => ['Highway Battle', TARGETS[st.beat] ? `Weave through traffic. Beat ${TARGETS[st.beat][0]}: ${TARGETS[st.beat][1].toLocaleString()} points.` : `Weave through traffic. Your best: ${st.best.toLocaleString()}.`, '75 SECONDS  |  TRAFFIC', () => MODES.start(DEF)]);
  window.highway = { kit, start: () => MODES.start(DEF), get state() { return M; }, get cars() { return cars; }, st, TARGETS };
})();
