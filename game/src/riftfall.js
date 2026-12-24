// Riftfall: the open-world battle royale. Twenty cars ride out on the carrier, drop where they like, look for weapons and
// parts, and fight while the zone closes; the last car, or the last squad, wins. The island is shared/riftworld.js, the
// match and its rules are shared/riftsim.js (a server can run the same match for real players), the pictures are
// riftmap.js and riftcarrier.js, the glass is rifthud.js. This file drives the player's car, puts the others where the
// match says they are, and looks after the camera. While it is on, the rest of the game believes it is in an arena.
// Exposes window.RIFTFALL {open(), leave(), on, state}.
(() => {
  if (!window.RIFTSIM || !window.RIFTMAP || !window.RIFTHUD || !window.RIFTCARRIER || !window.GUN || !window.GRANDPRIX || !window.arena || typeof step !== 'function') return;
  const X = THREE, WD = window.RIFTWORLD, SM = window.RIFTSIM, MP = window.RIFTMAP, H = window.RIFTHUD, GU = window.GUN, AR = window.arena, PI = Math.PI, { clamp, mix } = WD, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot;
  const MANY = 20, SPARE = [['QUADE', 'fiend'], ['SLOANE', 'mantis'], ['DRAPER', 'b8k'], ['WHITLOW', 'kestrel']], SEEN = 420, WRECK = 13, SPEED = 170;
  const RK = (() => { try { return Object.assign({ pts: 0, games: 0, wins: 0, kos: 0, best: 0 }, JSON.parse(load('apex-rift') || '{}')); } catch (e) { return { pts: 0, games: 0, wins: 0, kos: 0, best: 0 }; } })(), keepRank = () => save('apex-rift', JSON.stringify(RK));
  let G = null, squad = +(load('apex-rift-mode') || 1) === 4 ? 4 : 1, job = null;                       // job: a lobby that is filling

  // ------------------------------------------------------------------ the lobby
  const ME = () => ({ n: CN[curCar] || curCar, K: SM.CARS[curCar] || SM.CARS.vanta });
  function open() { if (G || window.MODES && MODES.busy()) return; H.lobby({ squad, car: ME(), rank: RK, start: join, close: shut, pick(k) { squad = k; save('apex-rift-mode', k); open(); } }); if (WD.ready) H.state({ chart: MP.chart() }); else MP.prepare().then(() => H.state({ chart: MP.chart() })); }
  function shut() { if (job) job.stop = true; job = null; if (!G) { MP.staged = null; } H.lobby(null); }
  const idOf = (b, n) => (b.look && b.look.car) || b.car || (window.CALLOUT_RIVALS && CALLOUT_RIVALS.who(n).car) || 'concept';
  /** Everybody in this match. The player is number 0; in a squad 1 to 3 are the mates. */
  function field(seed) {
    const D = WD.dice(seed), L = [...ALL.slice(0, 5).map((b, i) => [names[i], idOf(b, names[i])]), ...GRANDPRIX.names.map((n, i) => [n, GRANDPRIX.cars[i] ? GRANDPRIX.cars[i].car : 'vanta']), ...SPARE]; for (let i = L.length - 1; i > 0; i--) { const j = D() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; }
    return [{ id: 0, name: 'YOU', car: SM.CARS[curCar] ? curCar : 'vanta', team: 0, human: true }, ...L.slice(0, MANY - 1).map(([name, car], i) => ({ id: i + 1, name, car, team: Math.floor((i + 1) / squad) }))];
  }
  async function join() {
    if (job || G) return; const J = job = { stop: false }, D = Math.random, tell = (o) => { if (job === J) H.state(o); }, wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), next = () => new Promise((ok) => requestAnimationFrame(ok));
    try { audio(); } catch (e) {} GU.ready(); let k = 0, n = 1, list = null; const P = (v) => { k = Math.max(k, v); tell({ k }); }; tell({ busy: true, text: 'Joining', k: 0, left: `1 of ${MANY} drivers`, text2: '' });
    await MP.prepare((v) => P(v * .4)); if (J.stop) return; tell({ chart: MP.chart() });
    await new Promise((ok) => GRANDPRIX.field((v) => { P(.4 + .22 * v); }, ok)); if (J.stop) return;
    const seed = (D() * 1e9) | 0, world = WD.world, route = D() * world.routes.length | 0; list = field(seed); let full = false;
    (async () => { while (n < MANY && !J.stop) { await wait(90 + D() * 190); n = Math.min(MANY, n + 1 + (D() < .35 ? 1 : 0)); tell({ list: list.slice(0, n), left: `${n} of ${MANY} drivers` }); } full = true; })();
    const g = new X.Group(), it = MP.build(g); for (;;) { const t = performance.now() + 14; let r; do { r = it.next(); } while (!r.done && performance.now() < t); if (r.done) break; P(.62 + .33 * (r.value || 0)); await next(); if (J.stop) return; }
    MP.staged = g; const ship = window.RIFTCARRIER.make(); P(1); while (!full && !J.stop) await wait(60); if (J.stop) return ship.dispose();
    const hard = window.LEVEL ? LEVEL.hard() : { harm: 1, think: 1 }, sim = SM.create({ seed, squad, route, cars: list, hard, world }); tell({ sim, route: world.routes[route], text2: 'The white line is the way the carrier takes' });
    for (let s = 4; s > 0; s--) { tell({ text: `Match starts in ${s}` }); if (s < 4 || true) GU.own('ping', .4); await wait(900); if (J.stop) return ship.dispose(); }
    tell({ text: 'Boarding the carrier' }); await next(); await next(); if (J.stop) return ship.dispose(); job = null;
    try { enter(sim, world.routes[route], ship); } catch (e) { console.warn('riftfall', e); if (G) leave(true); H.lobby(null); if (window.MODES) MODES.toast('The match could not start. Try again.'); return; }
    await next(); await next(); await wait(120); if (G) { G.hold = false; H.lobby(null); H.msg(G.squad > 1 ? 'SQUADS OF FOUR' : 'LAST CAR WINS', 'The doors open in a moment. Pick a place on the map.', '#fff', 3600); }
  }

  // ------------------------------------------------------------------ in and out
  function enter(sim, route, ship) {
    if (inside) view(); const back = { duel, wx, assist, bots: bots.slice(), near: S.fog.near, far: S.fog.far, map: MODES.mapNow(), tm }; duel = false; wx = 0; assist = false; done = false; for (const k in K) K[k] = false;
    const root = new X.Group(); root.name = 'riftfall'; const me = sim.by.get(0);
    G = { sim, route, ship, me, view: me, squad: sim.squad, root, back, hold: true, acc: 0, t: 0, chart: MP.chart(), ride: true, hits: new Map(), loud: new Map(), kx: 0, kz: 0, wet: 0, px: 0, rz: 0, sy: me.y, slots: [], seeT: 0, tickT: 0, look: .5, lift: 0, door: 0, blend: 1, foul: 0, lock: null, lockT: 0, at: 0, over: 0, paid: false, sent: 0, dust: 0, mark: null, kos: () => me.kos, known, sees: (o) => seen(o) };
    window.loadMap(MP.TRACK); hemi.intensity = .62; R.toneMappingExposure = 1.1; S.add(root); root.add(ship.g); bots.splice(0, bots.length, ...ALL.slice(0, 5), ...GRANDPRIX.cars); for (const b of GRANDPRIX.cars) S.add(b.g);
    G.slots = bots.map((b, i) => ({ b, car: idOf(b, names[i]), c: null, rig: null, px: 0, rz: 0, hot: 0, to: null, smoke: 0 })); for (const s of G.slots) { s.b.g.rotation.order = 'YXZ'; s.b.g.visible = false; if (window.CRASH) CRASH.repair(s.b.g); }
    G.sys = GU.system(root); if (window.SHOCK) { G.ring = new X.Group(); root.add(G.ring); G.wave = SHOCK.system(G.ring); } G.rig = GU.fit(car, curCar, null, me.weapon); G.rig.up = -9; chutes();
    garage = false; ui(); $('m').style.display = 'none'; for (const e of [hud, map2, board2]) e.style.visibility = 'hidden'; vb.style.display = 'none'; tags.forEach((e) => { e.style.display = 'none'; });
    document.body.classList.add('arena-on'); const t = typeof touch !== 'undefined' && !!touch; document.body.classList.toggle('arena-tch', t); S.fog.near = 260; S.fog.far = [1050, 1350, 1600][gfx] || 1350; count = 0; time = 0; v = 0; nitro = 1; first = true; window._cy = me.h; run = true; car.visible = true;
    H.show({ power: () => press('power'), kit: () => press('kit'), deploy: () => press('deploy'), watch, leave }); assign(true); H.tick(G); place(0); camera(1); MP.frame(0); if (window.FINISH) FINISH.warm([...MYTHIC.fitted.keys()]); try { R.compile(S, cam); } catch (e) {}
  }
  function leave(broken) {
    if (!G) return; const g = G, b = g.back, me = g.me; if (!g.paid && broken !== true && me.state !== 'truck' && !g.sim.over) { g.sim.leave(0); settle(true); }
    H.cover('Back to the garage'); H.show(null); H.result(null); run = false; $('m').classList.remove('pz'); $('m').style.display = 'none';
    setTimeout(() => {
      for (const s of g.slots) drop(s); GU.remove(car); if (window.CRASH) CRASH.repair(); g.sys.clear(); if (g.wave) g.wave.clear(); S.remove(g.root); g.ship.dispose(); g.root.traverse((o) => { if (o.isMesh || o.isInstancedMesh) { o.geometry.dispose(); } }); for (const q of GRANDPRIX.cars) { q.g.visible = false; S.remove(q.g); } for (const q of ALL) { q.g.rotation.set(0, 0, 0); q.v = 0; }
      G = null; K.fire = false; cam.up.set(0, 1, 0); car.visible = true; car.rotation.set(0, 0, 0); document.body.classList.remove('arena-on', 'arena-tch'); wx = b.wx; assist = b.assist; v = kick = 0; vb.style.display = ''; for (const e of [hud, map2, board2]) e.style.visibility = ''; bots.splice(0, bots.length, ...b.bots); duel = b.duel; H.result(null);
      try { window.loadMap(b.map); } catch (e) { console.warn('riftfall out', e); } MP.drop(); try { tm = b.tm; setTime(); setMode(b.duel); } catch (e) {} S.fog.near = b.near; S.fog.far = b.far; garage = true; lscr = 'home'; tab = 'Studio'; try { show(); ui(); } catch (e) {} H.cover(''); if (g.again) open();
    }, 40);
  }
  let kick = 0;

  // ------------------------------------------------------------------ driving
  const ground = (px, pz, y) => WD.floor(G.sim.w, px, pz, y).y;
  /** How the ground lies under a car: nose and roof, in radians. */
  function lie(o, c, dt, h1 = c.h) {
    let a = 0, r = 0; if (c.air) { a = clamp(-Math.atan2(c.vy, Math.max(12, Math.abs(c.v))) * .7, -.5, .5); r = 0; } else { const s = Math.sin(h1), q = Math.cos(h1), y = c.y + .35, f = ground(c.x + s * 1.35, c.z + q * 1.35, y), b = ground(c.x - s * 1.35, c.z - q * 1.35, y), l = ground(c.x + q * .8, c.z - s * .8, y), t = ground(c.x - q * .8, c.z + s * .8, y); a = -Math.atan2(clamp(f - b, -2.4, 2.4), 2.7); r = Math.atan2(clamp(l - t, -1.3, 1.3), 1.6); }
    const k = 1 - Math.exp(-(c.air ? 3 : 15) * dt); o.px += (a - o.px) * k; o.rz += (r - o.rz) * k;
  }
  function mine(dt) {
    const c = G.me, w = G.sim.w; if (c.state === 'truck' || c.state === 'out') { x = G.view.x; y = G.view.y; z = G.view.z; v = 0; steer = 0; RPM += (1000 - RPM) * Math.min(1, dt * 4); return; } if (G.auto) { x = c.x; y = c.y; z = c.z; h = va = c.h; v = c.v; return; }                 // the match drives this car itself (a demo, or a test)
    const live = c.state === 'live' && !G.sim.over, boost = live && K.nitro && nitro > 0 && v > 5 && !c.air; nitro = clamp(nitro + (boost ? -.27 : .05) * dt, 0, 1);
    const gas = live && (K.up || boost), s0 = Math.sin(h), q0 = Math.cos(h), v0 = v; if (!live) K.up = false; drive(dt, boost); v = v0;                              // drive() keeps the gears and the sound of the engine; how fast it goes is up to the match
    const up = c.up, road = c.onRoad ? 1 : 0, top = G.sim.speedOf(c) * (boost ? 1.2 : 1), grip = 1.05 * c.K.grip * (road ? 1 : .88 + .04 * up.tyres); let a = 0;
    if (!c.air) {
      const rise = (ground(c.x + s0 * 2, c.z + q0 * 2, c.y + .4) - ground(c.x - s0 * 2, c.z - q0 * 2, c.y + .4)) / 4, steep = clamp(1.25 - Math.abs(rise) * 1.15, 0, 1);
      if (gas && v < top) a += c.K.acc * (1 + .07 * up.engine) * (road ? 1 : .86) * (boost ? 1.45 : 1) * Math.max(.12, 1 - .8 * Math.max(0, v) / (top + 8)) * steep; if (v > top) a -= Math.min(16, (v - top) * 1.4); if (!gas) a -= Math.sign(v) * Math.min(Math.abs(v) / dt, 1.4 + Math.abs(v) * .05); if (live && K.down) a -= v > .5 ? 24 : v > -9 ? 9 : 0; a -= 9.8 * rise / Math.sqrt(1 + rise * rise) * .8;
      if (!live) a -= v * 2; v += a * dt; if (!gas && !K.down && Math.abs(v) < .35 && Math.abs(rise) < .12) v = 0; if (v < -10) v = -10;
      const gx = (ground(c.x + 1.2, c.z, c.y + .4) - ground(c.x - 1.2, c.z, c.y + .4)) / 2.4, gz = (ground(c.x, c.z + 1.2, c.y + .4) - ground(c.x, c.z - 1.2, c.y + .4)) / 2.4, m = hyp(gx, gz); if (m > .85) { G.kx -= gx * dt * 13; G.kz -= gz * dt * 13; }       // too steep to stand on
    } ax = clamp(a, -24, 18);
    { const n = window.CONTROLS, wd = live ? n ? n.steer() : (K.left ? 1 : 0) - (K.right ? 1 : 0) : 0; steer += (wd - steer) * Math.min(1, dt * 8 * (n ? n.rate() : 1)); }
    const sp = Math.abs(v), drift = K.drift && v > 10 && !c.air, lat = 16.5 * grip, cap2 = (drift ? lat * 1.5 : lat) / Math.max(sp, 1), yaw = clamp(steer * Math.min(sp / 5, 1) * (drift ? 2.3 : 1.9), -cap2, cap2) * (c.air ? .25 : 1); h += yaw * (v < 0 ? -1 : 1) * dt;
    let slip = ang(h - va); slip -= slip * Math.min(1, (c.air ? 0 : drift ? 1.7 : road ? 7 : 5) * grip * dt); slip = clamp(slip, -.7, .7); va = h - slip; if (!c.air) v -= v * Math.abs(slip) * (drift ? .2 : .45) * dt; latA = yaw * sp; slide = c.air ? 0 : Math.abs(slip);
    roll += rv * dt; rv += ((latA * .0032 - roll) * 120 - rv * 13) * dt; pitch += pv * dt; pv += ((-ax * .0028 - pitch) * 110 - pv * 12) * dt; if (!road && !c.air && sp > 8) pv += (Math.random() - .5) * Math.min(sp, 45) * .034;                        // rough ground shakes the car about
    const f = Math.exp(-3 * dt); G.kx *= f; G.kz *= f; let nx1 = c.x + (Math.sin(va) * v + G.kx) * dt, nz1 = c.z + (Math.cos(va) * v + G.kz) * dt;
    const p = WD.push(w, nx1, nz1, c.y, 1.4, (nx, nz, e, o) => {                              // a wall, a tree, a lamp post
      const into = -(Math.sin(va) * nx + Math.cos(va) * nz) * v; if (into < 1.5) return; const side = (nx * Math.cos(va) - nz * Math.sin(va)) > 0 ? 1 : -1; v -= Math.sign(v) * into * (into > 7 ? 1 : .7); h = ang2(h, side * Math.min(.07, into * .005)); va = ang2(va, side * Math.min(.1, into * .008)); if (into < 4 || G.t - G.foul < .25) return; G.foul = G.t;
      const x1 = nx1 - nx * 1.4, z1 = nz1 - nz * 1.4; shake = Math.max(shake, Math.min(.7, into * .02)); GU.own(into > 14 ? 'slam' : 'thud', Math.min(.9, into / 22)); if (window.CRASH) { CRASH.fx(x1, c.y + .6, z1, nx, nz, clamp(into / 32, .12, 1), 0, 0, 0x8d9096); if (into > 9) CRASH.dentAt(car, wheels, c.x, c.z, h, { x: x1, z: z1 }, nx, nz, clamp(into / 34, .27, 1)); } if (into > 13) G.sim.hurt(0, (into - 13) * .55, null, 'crash');
    }); nx1 = p[0]; nz1 = p[1]; if (!G.sim.truck.gone || G.door > 0) [nx1, nz1] = hull(nx1, nz1, c);
    const was = c.air, fl = WD.floor(w, nx1, nz1, c.y).y, hit = SM.settle(c, fl, dt); if (hit > 3.5) { shake = Math.max(shake, Math.min(.6, hit * .035)); pv += hit * .03; GU.own(hit > 9 ? 'slam' : 'thud', Math.min(.8, hit / 14)); v *= 1 - Math.min(.16, hit * .008); for (let i = 0; i < 8; i++) dust(c, 1.2, 1); if (hit > 17) G.sim.hurt(0, (hit - 17) * 2.2, null, 'crash'); }
    if (c.y < -1.3) { G.wet += dt; v *= Math.exp(-2.4 * dt); if (G.wet > 1.5) { G.wet = 0; const r = G.sim.rescue(0); if (r) { nx1 = r.x; nz1 = r.z; v = 0; G.kx = G.kz = 0; G.blend = .6; H.msg('OUT OF THE WATER', 'That cost you some armour', '#ff7a6a'); } } } else G.wet = 0;
    G.sim.move(0, nx1, c.y, nz1, h, v, c.air); x = c.x; z = c.z; y = c.y; if (slide > .12 && sp > 8 && road && !c.air) try { mark(); } catch (e) {} if (!road && !c.air && sp > 7 && Math.random() < dt * (14 + sp * .7)) dust(c, 1);
  }
  const ang2 = (a, d) => a + d;
  /** The carrier is solid once you are off it. */
  function hull(px, pz, c) { const T = G.sim.truck; if (G.sim.t - (c.at || 0) < 1.6) return [px, pz]; const s = Math.sin(T.h), q = Math.cos(T.h), dx = px - T.x, dz = pz - T.z, u = dx * s + dz * q, o = dx * q - dz * s; if (Math.abs(u) > 41 || Math.abs(o) > 8.6 || Math.abs(c.y - T.y) > 6) return [px, pz]; const eu = 41 - Math.abs(u), eo = 8.6 - Math.abs(o); if (eu < eo) { const k = Math.sign(u) * eu; return [px + s * k, pz + q * k]; } const k = Math.sign(o) * eo; v *= .97; return [px + q * k, pz - s * k]; }
  function dust(c, k, n = 0) { const s = Math.sin(c.h), q = Math.cos(c.h), o = (Math.random() < .5 ? -1 : 1) * .8, r = n ? Math.random() * 6.28 : 0; G.sys.puff('dust', c.x - s * 1.5 + q * o + Math.sin(r) * n, c.y + .25, c.z - q * 1.5 - s * o + Math.cos(r) * n, s * c.v * .12 + (Math.random() - .5) * 2 + Math.sin(r) * 3 * n, .7 + Math.random(), q * c.v * .12 + (Math.random() - .5) * 2 + Math.cos(r) * 3 * n, .55 * k, 2.6 * k, .7 + Math.random() * .5); }

  // ------------------------------------------------------------------ guns
  const eye = (c) => c.y + 1.6, sight = (a, b) => !WD.blocked(G.sim.w, a.x, eye(a), a.z, b.x, b.y + 1, b.z), more = (w) => Math.max(46, w.reach * 1.2);
  const seenAt = new Map();
  /** Can the camera's car see that one? Asked often, worked out a few times a second. */
  function seen(o) { const e = seenAt.get(o.id); if (e && e[0] > G.t) return e[1]; const yes = o.team === G.me.team || sight(G.view, o); seenAt.set(o.id, [G.t + .2 + Math.random() * .15, yes]); return yes; }
  /** Enemies that show on the round map: near, shooting, or found by a scan. */
  function known(o) { const c = G.view, d = hyp(o.x - c.x, o.z - c.z); return d < 42 || d < 260 && G.sim.t - (G.loud.get(o.id) || -99) < 3 || c.on > 0 && c.K.kind === 'scan' && d < 420; }
  function aimAt() {
    const c = G.me, far = more(G.rig.arm); let b = null, bd = 1e9; for (const o of G.sim.cars) { if (o.team === c.team || o.state !== 'live' && o.state !== 'down') continue; const d = hyp(o.x - c.x, o.z - c.z); if (d > far) continue; const a = Math.abs(ang(Math.atan2(o.x - c.x, o.z - c.z) - h)), score = d * (a < .65 ? 1 : a < 1.4 ? 1.8 : 2.8) * (o.state === 'down' ? 2 : 1) - (o === G.lock ? 9 : 0); if (a > .8 && d > 65 || score > bd || !sight(c, o)) continue; bd = score; b = o; } G.lock = b;
  }
  function guns(dt) {
    const c = G.me, r = G.rig; if (c.weapon !== r.arm.id && c.state !== 'out') { GU.remove(car); G.rig = GU.fit(car, curCar, null, c.weapon); G.rig.up = .2; GU.own('clamp', .6); return; }
    G.lockT -= dt; if (G.lockT <= 0) { G.lockT = .14; if (c.state === 'live') aimAt(); else G.lock = null; } if (G.lock && G.lock.state === 'out') G.lock = null;
    const w = r.arm, o = G.lock, ok = c.state === 'live' && c.emp <= 0 && c.kitT <= 0 && r.up >= 1, vx = Math.sin(va) * v, vz = Math.cos(va) * v; let yaw = 0, pit = -G.px * .6; if (o) { const p = GU.lead(c.x, c.z, o.x, o.z, Math.sin(o.h) * o.v - vx, Math.cos(o.h) * o.v - vz, SPEED * w.speed); yaw = ang(Math.atan2(p[0] - c.x, p[1] - c.z) - h); pit = Math.atan2(o.y + .75 - c.y - r.y - .37, Math.max(4, hyp(o.x - c.x, o.z - c.z) - 1)) + G.px * Math.cos(yaw) - G.rz * Math.sin(yaw); }
    const fire = ok && !!K.fire && c.ammo >= w.use; GU.aim(r, yaw, pit, dt, fire); r.cd -= dt; if (K.fire && ok && c.ammo < w.use && G.t - G.at > .6) { G.at = G.t; GU.own('empty', .7); H.msg('OUT OF AMMO', 'Open a crate', '#ff7a6a', 1200); }
    if (!fire || r.cd > 0 || o && Math.abs(ang(yaw - r.yaw)) > (w.kind === 'rail' ? .04 : .35)) return; r.cd = w.cd; if (!G.sim.spend(0, w.use)) return;
    const real = r.pitch; r.pitch = real - (o ? G.px * Math.cos(yaw) - G.rz * Math.sin(yaw) : 0); G.sys.shoot(r, { x: c.x, y: c.y, z: c.z, h, vx, vz }, c, { speed: SPEED, spread: .008 + Math.min(.02, Math.abs(v) * .0003), at: o, far: more(w) / w.reach }); r.pitch = real; GU.own(w.snd, w.kind === 'beam' ? .32 : .48); shake = Math.max(shake, w.kind === 'beam' || w.kind === 'flame' ? .015 : w.cd > .5 ? .13 : .04);
  }
  /** A shot of ours on its way: whom does it meet, and what is in between. */
  function meets(b, x0, z0, x1, z1) {
    const dx = x1 - x0, dz = z1 - z0, L = dx * dx + dz * dz || 1e-6, wide = 1.4 + (b.k === 'flame' ? .8 : 0), own = b.o === G.me && !b.show; let to = null, tu = 2;
    for (const o of G.sim.cars) { if (o === b.o || o.team === b.o.team || o.state !== 'live' && o.state !== 'down') continue; const u = clamp(((o.x - x0) * dx + (o.z - z0) * dz) / L, 0, 1); if (hyp(o.x - x0 - dx * u, o.z - z0 - dz * u) > wide || Math.abs(b.y - o.y - .8) > 1.7) continue; if (own && b.hits && b.arm.pierce) { if (!b.hits.includes(o)) { b.hits.push(o); G.sys.burst(o.x, o.y + .8, o.z, .5); G.sim.hit(0, o.id, b.d); } } else if (u < tu) { tu = u; to = o; } }
    if (to) { b.u = tu; const px = x0 + dx * tu, pz = z0 + dz * tu; if (b.k === 'rocket') { b.x = px; b.z = pz; b.on = to; return true; } if (b.k !== 'flame') G.sys.spark(px, b.y, pz, b.k === 'shell' ? 2 : 1.4); if (own) G.sim.hit(0, to.id, b.d); return true; }
    if (b.y < ground(x1, z1, b.y) + .05) { if (b.k === 'shell' || b.k === 'pellet') { if (Math.random() < .5) G.sys.puff('dust', x1, b.y + .2, z1, 0, 1.6, 0, .2, 1, .35); } b.y = Math.max(b.y, ground(x1, z1, b.y) + .3); return b.k !== 'flame'; }
    if (own && WD.blocked(G.sim.w, x0, b.y, z0, x1, b.y, z1)) { if (b.k !== 'flame') G.sys.spark(x0, b.y, z0, 1); return true; } return false;
  }
  function boom(b, px, py, pz) { const d0 = hyp(G.view.x - px, G.view.z - pz); if (d0 < 160) GU.own('blast', Math.min(.7, 9 / Math.max(9, d0))); if (d0 < 22) shake = Math.max(shake, .2 * (1 - d0 / 22)); if (b.o !== G.me || b.show) return; for (const o of G.sim.cars) { if (o === G.me || o.state !== 'live' && o.state !== 'down') continue; const d = hyp(o.x - px, o.z - pz); if (o === b.on) G.sim.hit(0, o.id, b.d, 'gun'); else if (d < b.arm.blast) G.sim.hit(0, o.id, b.d * .6 * (1 - d / b.arm.blast), 'gun'); } }
  let sndT = 0; const far2 = (c, w) => { const d = hyp(G.view.x - c.x, G.view.z - c.z), n = performance.now(); if (d > 190 || n - sndT < 60) return; sndT = n; GU.own(w.snd, Math.min(.42, 6 / Math.max(9, d)) * (w.kind === 'beam' ? .7 : 1), .94); };

  // ------------------------------------------------------------------ what the match says
  const slotOf = (c) => c === G.me ? null : G.slots.find((s) => s.c === c), near = (c, d) => hyp(G.view.x - c.x, G.view.z - c.z) < d, nm = (c) => `<b>${H.esc(c.name)}</b>`;
  const WAYS = { gun: 'shot', ram: 'rammed', shock: 'shockwave', emp: 'EMP', swarm: 'rockets', zone: 'the zone', water: 'drowned', crash: 'crashed', left: 'left' };
  function swarm(from, to, n, fake) { for (let k = 0; k < n; k++) setTimeout(() => { if (!G || !run || !from) return; const s = slotOf(from), r = from === G.me ? G.rig : s && s.rig; if (!r) return; const q = Object.assign({}, r, { arm: Object.assign({}, ARMDATA.weapon('hornets'), { hit: 0 }), bars: [], mx: .3, yaw: r.yaw + (k - n / 2) * .35, pitch: .35, fl: r.fl }), was = G.sys.bullets.length; G.sys.shoot(q, { x: from.x, y: from.y, z: from.z, h: from.h, vx: Math.sin(from.h) * from.v, vz: Math.cos(from.h) * from.v }, from, { speed: 95, at: to, far: 2.4 }); for (const b of G.sys.bullets.slice(was)) b.show = fake; if (from === G.me || near(from, 90)) GU.own('rocket', .4); }, k * 90); }
  function hear(e) {
    const M = G.sim, me = G.me, by = M.by, c = e.id != null ? by.get(e.id) : null, mineE = c === me; switch (e.t) {
      case 'open': GU.own('servo', .8); setTimeout(() => G && GU.own('hall', .5), 500); H.msg('THE DOORS ARE OPEN', 'Deploy where you like', '#fff', 2600); break;
      case 'deploy': if (mineE) { x = c.x; z = c.z; h = va = c.h; v = c.v; G.px = -.2; G.kx = G.kz = 0; G.blend = 1; nitro = 1; G.rig.up = -.5; GU.own('slam', .5); setTimeout(() => G && GU.deploy(), 700); H.msg('GO', WD.placeAt(c.x, c.z) ? WD.placeAt(c.x, c.z).n : 'Find a weapon', '#fff', 1600); } else if (near(c, 90)) { GU.own('thud', .35); } break;
      case 'gone': break;
      case 'zone': if (e.k === 'soon') { const p = WD.placeAt(M.zone.nx, M.zone.nz); H.msg(e.i ? 'NEW ZONE' : 'THE ZONE IS SET', p ? `Around ${p.n}` : 'White ring on the map', '#fff', 2400); } else { H.msg('THE ZONE IS CLOSING', 'Stay inside the wall', '#ff6a5a', 2400); GU.own('hall', .7, .7); } break;
      case 'drop': H.feed('Supply drop on the way'); H.msg('SUPPLY DROP', 'The red box on the map. Best weapons, and everyone sees it', '#fff', 2600); break;
      case 'landed': { const b = M.crates[e.i]; for (let i = 0; i < 10; i++) dust({ x: b.x, y: b.y, z: b.z, h: 0, v: 0 }, 1.8, 2); break; }
      case 'loot': if (mineE) { H.msg(e.got[0] ? e.got[0].toUpperCase() : 'CRATE', e.got.slice(1).join('  ·  '), e.big ? '#ffd23a' : '#fff', 1900); GU.own('clamp', .7); if (window.MODES) MODES.count('crate'); } else if (near(c, 60)) GU.own('clamp', .2); break;
      case 'shot': { const o = by.get(e.to), s = slotOf(c); G.loud.set(c.id, M.t); if (!s || !s.rig || !s.b.g.visible || !o) break; const r = s.rig, w = r.arm; s.hot = .5; s.to = o; if (w.id !== e.w) break; const p = GU.lead(c.x, c.z, o.x, o.z, Math.sin(o.h) * o.v - Math.sin(c.h) * c.v, Math.cos(o.h) * o.v - Math.cos(c.h) * c.v, SPEED * w.speed); r.yaw = ang(Math.atan2(p[0] - c.x, p[1] - c.z) - c.h); r.pitch = Math.atan2(o.y + .75 - c.y - r.y - .37, Math.max(4, hyp(o.x - c.x, o.z - c.z) - 1)); const was = G.sys.bullets.length; G.sys.shoot(r, { x: c.x, y: c.y, z: c.z, h: c.h, vx: Math.sin(c.h) * c.v, vz: Math.cos(c.h) * c.v }, c, { speed: SPEED, spread: e.hit ? .012 : .05, at: e.hit ? o : null, far: 1.3 }); for (const b of G.sys.bullets.slice(was)) b.show = true; far2(c, w); break; }
      case 'hurt': { const f = e.by != null ? by.get(e.by) : null; if (c === G.view) { const cy = window._cy || 0, a = f ? ang(Math.atan2(f.x - c.x, f.z - c.z) - cy) : null; H.hurt(e.n, a == null ? null : -a); if (e.how !== 'zone') { shake = Math.max(shake, Math.min(.45, .05 + e.n * .012)); if (e.how === 'gun') GU.own(e.armour ? 'ping' : 'thud', .45); } } if (f === me && !mineE) { H.hit(); G.hits.set(c.id, performance.now()); if (e.how === 'gun' && Math.random() < .5) GU.own('ping', .25); } break; }
      case 'emp': if (near(c, 160)) { for (let i = 0; i < 5; i++) G.sys.spark(c.x + Math.random() * 2 - 1, c.y + .5 + Math.random(), c.z + Math.random() * 2 - 1, 1.6); } if (mineE) { H.msg('EMP', 'Nothing works for five seconds', '#ff7a6a'); GU.own('empty', .9); } break;
      case 'power': { const k = e.k, n = near(c, 170); if (mineE) { H.msg(SM.POWERS[k].n, '', '#fff', 900); } if (!n) break; if (k === 'shock' || k === 'emp') { if (G.wave) { G.ring.position.y = c.y; const reach = k === 'shock' ? 27 : 36; G.wave.go(c.x, c.z, reach, M.cars.filter((o) => o !== c && o.state === 'live' && hyp(o.x - c.x, o.z - c.z) < reach).map((o) => ({ x: o.x, z: o.z, lift: o.y - c.y }))); } GU.own('blast', c === G.view ? .7 : .3); shake = Math.max(shake, c === G.view ? .3 : .1); } else GU.own('servo', c === G.view ? .7 : .25); break; }
      case 'swarm': swarm(c, by.get(e.to), 5, true); break;
      case 'shove': if (mineE) { const s = Math.sin(va), q = Math.cos(va), a = e.x * s + e.z * q; v = clamp(v + a, -14, 80); G.kx += e.x - s * a; G.kz += e.z - q * a; if (e.up > 1) { c.vy = e.up; c.air = true; } shake = Math.max(shake, Math.min(.5, hyp(e.x, e.z) * .03)); } break;
      case 'bump': { const a = by.get(e.a), b = by.get(e.b), y1 = (a.y + b.y) / 2 + .6; if (!near(a, 140)) break; const k = clamp(e.n / 26, .12, 1); if (window.CRASH) { CRASH.fx(e.x, y1, e.z, e.nx, e.nz, k, Math.sin(a.h) * a.v * .5, Math.cos(a.h) * a.v * .5, 0x8d9096); for (const [o, d] of [[a, -1], [b, 1]]) { const s = slotOf(o); if (o === me) CRASH.dentAt(car, wheels, me.x, me.z, h, e, e.nx * d, e.nz * d, k); else if (s && s.b.g.visible) CRASH.dentAt(s.b.g, s.b.ws || [], o.x, o.z, o.h, e, e.nx * d, e.nz * d, k); } } if (a === G.view || b === G.view) { shake = Math.max(shake, k * .5); GU.own(k > .5 ? 'crunch' : 'thud', .4 + k * .5); } break; }
      case 'fixed': if (mineE) { H.msg('REPAIRED', `+${SM.KIT}`, '#4dff88', 1100); GU.own('clamp', .7); } break;
      case 'down': case 'ko': {
        const k = e.by != null ? by.get(e.by) : null, dead = e.t === 'ko', us = c.team === me.team; if (near(c, 260)) { G.sys.burst(c.x, c.y + .8, c.z, dead ? 2.4 : 1.4); GU.own('blast', Math.min(.8, 14 / Math.max(14, hyp(G.view.x - c.x, G.view.z - c.z)))); if (dead) for (let i = 0; i < 6; i++) G.sys.puff('fire', c.x + Math.random() * 2 - 1, c.y + .6, c.z + Math.random() * 2 - 1, Math.random() * 6 - 3, 4 + Math.random() * 4, Math.random() * 6 - 3, .7, 2.6, .7); }
        H.feed(k ? `${nm(k)} ${dead ? 'wrecked' : 'knocked down'} ${nm(c)}` : `${nm(c)} ${dead ? 'is out' : 'is down'}  ·  ${WAYS[e.how] || ''}`, k === me || mineE); const ks = k && k !== me && slotOf(k), kg = k === me ? car : ks && ks.b.g, fin = dead && k && kg && window.FINISH && FINISH.at(kg, c.x, c.y, c.z); if (k === me && !mineE) { if (!(fin && FINISH.card(car, H.esc(c.name), `Wrecked  ·  ${e.left} left`))) H.msg(dead ? 'WRECKED' : 'KNOCKED DOWN', `${H.esc(c.name)}${dead ? `  ·  ${e.left} left` : ''}`, '#fff', 1900); GU.own('slam', .6); if (window.MODES) MODES.count('wreck'); }
        if (dead) { if (mineE) { K.fire = false; car.visible = false; GU.own('slam', .9); shake = .7; G.lock = null; } if (us || c === G.view) outNow(c, k); } else if (mineE) H.msg('YOU ARE DOWN', 'Roll to a mate, they can tow you back up', '#ff7a6a', 3000); else if (us) H.msg(`${H.esc(c.name)} IS DOWN`, 'Stop beside them to tow them up', '#ffb03a', 2600); break;
      }
      case 'up': if (c.team === me.team) { H.msg(mineE ? 'BACK IN IT' : `${H.esc(c.name)} IS BACK`, '', '#4dff88', 1500); GU.own('clamp', .8); } break;
      case 'end': over(e.team); break;
    }
  }
  /** Somebody the camera is with, or one of ours, is out. */
  function outNow(c, k) {
    const M = G.sim, ours = M.cars.filter((o) => o.team === G.me.team && o.state !== 'out'); if (c === G.view) { G.later = { t: 1.9, to: ours[0] || (k && k.state !== 'out' ? k : null) }; }
    if (!ours.length && !G.paid) { G.show = 2.1; settle(); } else if (c === G.me && ours.length) H.msg('YOU ARE OUT', 'Your squad is still in it', '#ff7a6a', 3000);
  }
  function over(team) { const won = team === G.me.team; G.over = .01; if (won) { settle(); G.show = 5.2; H.msg('LAST ONE DRIVING', G.squad > 1 ? 'Your squad wins the island' : 'The island is yours', '#fff', 5000); GU.own('hall', .9); if (G.view.state === 'out') G.view = G.sim.cars.find((c) => c.team === team && c.state !== 'out') || G.view; if (window.MYTHIC && MYTHIC.win) try { MYTHIC.win(car); } catch (e) {} } else { const w = G.sim.cars.find((c) => c.team === team && c.state !== 'out'); if (w) { G.view = w; H.msg(`${H.esc(w.name)}${G.squad > 1 ? "'S SQUAD" : ''} WINS`, '', '#fff', 5000); } G.show = Math.max(G.show || 0, 4.5); } }
  /** Pays for the match, once. */
  function settle(quit) {
    if (G.paid) return; const M = G.sim, me = G.me, place = Math.max(1, me.place || M.sides()), r = SM.reward({ place, teams: M.teams, kos: me.kos }), won = place === 1 && !quit; G.paid = true; const was = RK.pts; RK.pts = Math.max(0, RK.pts + r.points); RK.games++; RK.kos += me.kos; if (won) RK.wins++; RK.best = RK.best ? Math.min(RK.best, place) : place; keepRank();
    const coins = quit ? 0 : r.coins; if (coins) WALLET.give('coins', coins, 'riftfall'); G.res = { place, of: M.teams, coins, pts: RK.pts - was, was, now: RK.pts, won }; if (!quit && window.MODES) MODES.count('finish', { id: 'riftfall', place, rivals: M.cars.length - 1, time: M.t, map: -1, won, ko: me.kos, clean: false });
  }
  function results() {
    const r = G.res, me = G.me, M = G.sim; if (!r) return; const sec = Math.round((me.out || M.t) - (me.at || 0)), T = r.won ? 'Last one driving' : r.place <= 3 ? 'So close' : r.place <= r.of / 2 ? 'A good run' : 'Wrecked early';
    H.result({ place: r.place, of: r.of, title: T, sub: r.won ? G.squad > 1 ? 'Your squad took the island.' : 'You took the island.' : me.killer != null ? `${H.esc(M.by.get(me.killer).name)} got you.` : me.how === 'zone' ? 'The zone got you.' : me.how === 'water' ? 'The sea got you.' : 'Out of the match.', rows: [['Knockouts', me.kos], ['Damage', Math.round(me.dmg)], ['Time on the island', `${sec / 60 | 0}:${String(sec % 60).padStart(2, '0')}`], ['Driven', `${(me.dist / 1000).toFixed(1)} km`]], coins: r.coins, pts: r.pts, now: r.now, more: !M.over, again() { G.again = true; leave(); }, watch() { if (!G.view || G.view.state === 'out') watch(1); }, leave });
  }
  /** The camera goes to somebody else who is still driving: mates first. */
  function watch(d) { if (!G) return; const L = G.sim.cars.filter((c) => c.state !== 'out' && c !== G.me), ours = L.filter((c) => c.team === G.me.team), A = ours.length ? ours : L; if (!A.length) return; const i = A.indexOf(G.view); G.view = A[((i < 0 ? 0 : i + d) + A.length) % A.length]; G.blend = 1; G.later = null; seenAt.clear(); }
  function press(k) { if (!G || !run || G.hold) return; const me = G.me; if (k === 'deploy') G.sim.deploy(0); else if (me.state !== 'live') return; else if (k === 'power') { if (!G.sim.power(0) && me.cd > 0) GU.own('empty', .4); } else if (k === 'kit') { if (!G.sim.kit(0)) GU.own('empty', .4); } }
  addEventListener('keydown', (e) => { if (!G || e.repeat || !run) return; const k = e.key.toLowerCase(), t = G.me.state === 'truck'; if (t && (k === 'f' || k === 'enter')) press('deploy'); else if (k === 'e') press('power'); else if (k === 'r') press('kit'); else if (k === 'm') H.map(!H.mapOn); else if (G.view !== G.me && k === 'arrowright') watch(1); else if (G.view !== G.me && k === 'arrowleft') watch(-1); });
  let grab = null; R.domElement.addEventListener('pointerdown', (e) => { if (G && (G.me.state === 'truck' || G.view !== G.me)) grab = e.clientX; }); addEventListener('pointermove', (e) => { if (grab == null || !G) return; G.look -= (e.clientX - grab) * .006; grab = e.clientX; }); addEventListener('pointerup', () => { grab = null; });

  // ------------------------------------------------------------------ putting everything where it is
  function drop(s) { if (s.rig) { GU.remove(s.b.g); s.rig = null; } if (s.c && window.CRASH && CRASH.bent.has(s.b.g)) CRASH.repair(s.b.g); s.c = null; s.b.g.visible = false; }
  /** Fifteen models for nineteen rivals: the nearest get one, each their own car as long as it is free. */
  function assign(all) {
    const f = G.view, M = G.sim, want = M.cars.filter((c) => c !== G.me && (c.state !== 'out' || M.t - c.out < WRECK)).map((c) => [c, hyp(c.x - f.x, c.z - f.z)]).filter((e) => e[1] < SEEN).sort((a, b) => a[1] - b[1]).slice(0, G.slots.length).map((e) => e[0]);
    for (const s of G.slots) if (s.c && !want.includes(s.c)) drop(s); let n = all ? 99 : 2; for (const c of want) { if (n <= 0) break; if (G.slots.some((s) => s.c === c)) continue; const s = G.slots.find((q) => !q.c && q.car === c.car) || G.slots.find((q) => !q.c && !M.cars.some((o) => o !== c && o.car === q.car && o.state !== 'out' && !slotOf(o))) || G.slots.find((q) => !q.c); if (!s) break; s.c = c; s.px = s.rz = 0; s.hot = 0; s.rig = GU.fit(s.b.g, s.car, null, c.weapon); n--; }
  }
  const P0 = new X.Vector3(), aim3 = new X.Vector3(), eye3 = new X.Vector3(), eye4 = new X.Vector3();       // eye4: where our camera was last
  function place(dt) {
    const M = G.sim, T = M.truck, ship = G.ship.g; if (!G.far0) { const y1 = ground(T.x + Math.sin(T.h) * 22, T.z + Math.cos(T.h) * 22, T.y + 1), y0 = ground(T.x - Math.sin(T.h) * 22, T.z - Math.cos(T.h) * 22, T.y + 1), a = -Math.atan2(clamp(y1 - y0, -14, 14), 44); G.tp = (G.tp || 0) + (a - (G.tp || 0)) * Math.min(1, dt * 3); ship.position.set(T.x, T.gone ? ground(T.x, T.z, T.y + 1) : T.y, T.z); ship.rotation.order = 'YXZ'; ship.rotation.set(G.tp, T.h, 0); ship.updateMatrixWorld(); }
    G.door = clamp(G.door + ((T.open && !T.gone ? 1 : 0) - G.door) * Math.min(1, dt * 2.2), 0, 1); if (G.door < .004 && T.gone) G.door = 0; G.ship.set(G.door); if (!T.gone && dt) { G.ship.roll(T.v * dt, G.t); G.dust -= dt; if (G.dust <= 0) { G.dust = .07; const s = Math.sin(T.h), q = Math.cos(T.h), o = Math.random() < .5 ? -7 : 7, u = -30 + Math.random() * 50; G.sys.puff('dust', T.x + s * u + q * o, T.y + .8, T.z + q * u - s * o, s * 5 + q * o * .4, 1.5, q * 5 - s * o * .4, 1.8, 7, 1.5); } } const gone = T.gone && hyp(T.x - G.view.x, T.z - G.view.z) > 700; ship.visible = !gone;
    for (const s of G.slots) {
      const c = s.c, g = s.b.g; if (!c) { g.visible = false; s.b.v = 0; continue; } const d = hyp(c.x - eye4.x, c.z - eye4.z); g.visible = d < SEEN || c === G.view; s.b.v = c.state === 'truck' ? 0 : c.v;
      if (c.state === 'truck') { seat(c, g); continue; } if (d < 170) lie(s, c, dt); else { s.px *= .9; s.rz *= .9; } g.position.set(c.x, c.y + .02, c.z); g.rotation.set(s.px, c.h, s.rz);
      for (const w of s.b.ws || []) w.rotation.x += c.v * dt / (w.userData.r || .36); if (s.rig && s.rig.arm.id !== c.weapon && c.state !== 'out') { GU.remove(g); s.rig = GU.fit(g, s.car, null, c.weapon); }
      if (s.rig) { s.hot -= dt; const o = s.to; let yaw = 0, pit = 0; if (s.hot > 0 && o) { yaw = ang(Math.atan2(o.x - c.x, o.z - c.z) - c.h); pit = s.rig.pitch; } GU.aim(s.rig, yaw, pit, dt, s.hot > .3); s.rig.cd -= dt; }
      if (d < 150) { if (!c.onRoad && c.v > 9 && !c.air && Math.random() < dt * 11) dust(c, 1); wear2(c, dt); }
    }
    const m = G.me; if (m.state === 'truck') { seat(m, car); window._cy = T.h; } else if (m.state !== 'out') { lie(G, m, dt, h); car.position.set(m.x, m.y + .02, m.z); car.rotation.set(G.px, h, G.rz); wear2(m, dt); } else car.position.set(G.view.x, G.view.y - 40, G.view.z);
  }
  function seat(c, g) { const k = c.i, T = G.ship.g; P0.set(k % 2 ? 1.5 : -1.5, SM.DECK, 9 - Math.floor(k / 2) * 4.9).applyMatrix4(T.matrixWorld); g.position.copy(P0); g.rotation.set(T.rotation.x, T.rotation.y, 0); }
  /** What a hurt car looks like: smoke, then more of it, then fire. A shield shows as a glow of sparks. */
  function wear2(c, dt) {
    const k = c.state === 'out' ? 0 : c.state === 'down' ? .08 : c.hp / c.max; if (c.state === 'out' && G.sim.t - c.out > WRECK - 2) return; const s = Math.sin(c.h), q = Math.cos(c.h); if (k < .6 && Math.random() < dt * (4 + (0.6 - k) * 26)) G.sys.puff('smoke', c.x + s * 1.1 + Math.random() - .5, c.y + .95, c.z + q * 1.1 + Math.random() - .5, s * c.v * .5, 1.9, q * c.v * .5, .4, 1.9 + (1 - k), .9); if (k < .28 && Math.random() < dt * (c.state === 'out' ? 22 : 11)) G.sys.puff('fire', c.x + s * 1.2 + (Math.random() - .5) * .9, c.y + .85, c.z + q * 1.2 + (Math.random() - .5) * .9, s * c.v * .8, 1.6, q * c.v * .8, .32, .95, .32);
    if (c.on > 0 && c.K.kind === 'surge' && Math.random() < dt * 40) G.sys.puff('fire', c.x - s * 2.1 + q * (Math.random() < .5 ? .5 : -.5), c.y + .45, c.z - q * 2.1, s * c.v * .6, .2, q * c.v * .6, .3, .7, .2); if (c.on > 0 && c.K.kind === 'bulwark' && Math.random() < dt * 24) { const a = Math.random() * 6.28; G.sys.spark(c.x + Math.sin(a) * 2, c.y + .4 + Math.random() * 1.3, c.z + Math.cos(a) * 2, .7); }
  }
  // The supply drop on its way down: a box under a parachute.
  function chutes() {
    const k = VALLEY.kit, pic = k.pic(512, 64, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#e9e9ec' : '#c3241d'; g.fillRect(i * 32, 0, 32, 64); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(i * 32, 0, 2, 64); } }), dome = new X.Mesh(new X.SphereGeometry(4.6, 24, 7, 0, PI * 2, 0, PI * .42), new X.MeshLambertMaterial({ map: pic, side: X.DoubleSide })), box = new X.Mesh(new X.BoxGeometry(2, 1.6, 2), new X.MeshStandardMaterial({ color: 0xb01c14, roughness: .6, metalness: .3 })), band = new X.Mesh(new X.BoxGeometry(2.06, .34, 2.06), new X.MeshBasicMaterial({ color: 0xffffff })), L = []; for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; L.push(Math.sin(a) * 4.45, 6.6, Math.cos(a) * 4.45, Math.sign(Math.sin(a) + .001), .8, Math.sign(Math.cos(a) + .001)); } const lg = new X.BufferGeometry(); lg.setAttribute('position', new X.Float32BufferAttribute(L, 3)); dome.position.y = 5.5; const g = new X.Group(); g.add(dome, box, band, new X.LineSegments(lg, new X.LineBasicMaterial({ color: 0xd8d8dc }))); g.visible = false; g.traverse((o) => { o.frustumCulled = false; }); G.root.add(g); G.chute = g;
  }
  function falling() { const b = G.sim.falls.find((q) => q.fall > 0), g = G.chute; g.visible = !!b; if (!b) return; const u = b.fall; g.position.set(b.x + Math.sin(u * .6) * u * .5, b.y + 1 + u * 9, b.z + Math.cos(u * .5) * u * .4); g.rotation.set(Math.sin(u * 1.1) * .07, u * .25, Math.cos(u) * .07); if (Math.random() < .2) G.sys.puff('smoke', b.x, b.y + .4, b.z, 0, 4, 0, .8, 3.4, 1.6); }

  // ------------------------------------------------------------------ the camera
  function camera(dt) {
    const c = G.view, own = c === G.me, T = G.sim.truck; G.blend = Math.max(0, G.blend - dt * .8); let fov = 60, tight = 1 - Math.exp(-(G.blend > 0 ? 3 + 20 * (1 - G.blend) : 26) * dt);
    if (c.state === 'truck') { const a = T.h + PI + G.look + Math.sin(G.t * .11) * .1, d = 47; eye3.set(T.x + Math.sin(a) * d, T.y + 15.5 + Math.sin(G.t * .17) * 1.5, T.z + Math.cos(a) * d); const f = Math.max(G.sim.w.height(eye3.x, eye3.z), T.y - 4) + 2.5; if (eye3.y < f) eye3.y = f; aim3.set(T.x + Math.sin(T.h) * 7, T.y + 4.5, T.z + Math.cos(T.h) * 7); fov = 58; }
    else {
      const px = c.x, pz = c.z, c0 = own && c.state !== 'out' ? va + ang(h - va) * .3 : c.h; if (first || window._cy == null) window._cy = c0; else window._cy += ang(c0 - window._cy) * (1 - Math.exp(-(own ? 6.5 : 4) * dt)); const orbit = G.over && G.res && G.res.won || !own || c.state === 'out', cy = window._cy + (orbit ? G.over ? G.over * .35 : G.look - .5 : 0), s = Math.sin(cy), q = Math.cos(cy); G.sy = Math.abs(G.sy - c.y) > 9 ? c.y : G.sy + (c.y - G.sy) * (1 - Math.exp(-(c.air ? 9 : 17) * dt)); if (first) { G.sy = c.y; first = false; }
      let bk = 6.9 + Math.min(80, Math.abs(c.v)) * .018, up = 2.45; if (c.state === 'out') { bk = 11; up = 5; } const A = WD.ahead(G.sim.w, px, pz, c.y + 1.3, -s, -q, bk + .7, .25); if (A && A.s.k !== 'tree' && A.s.k !== 'post') bk = Math.max(2.6, A.t * (bk + .7) - .6); eye3.set(px - s * bk, G.sy + up, pz - q * bk); const f = WD.floor(G.sim.w, eye3.x, eye3.z, G.sy + 1).y + .75; if (eye3.y < f) eye3.y = f;
      aim3.set(px + s * 7, G.sy + 1.25 - clamp(own ? G.px : 0, -.3, .3) * 4, pz + q * 7); fov = 60 + Math.min(80, Math.abs(c.v)) * .2 + (own && K.nitro && nitro > 0 && v > 5 ? 7 : 0);
    }
    if (c.state === 'live' && !T.gone && hyp(eye4.x - T.x, eye4.z - T.z) < 70) { const s = Math.sin(T.h), q = Math.cos(T.h), out = (e, m) => { const dx = e.x - T.x, dz = e.z - T.z, u = dx * s + dz * q, o = dx * q - dz * s, side = (c.x - T.x) * q - (c.z - T.z) * s < 0 ? -1 : 1; if (Math.abs(u) < 43 && Math.abs(o) < m && e.y < T.y + 14) { e.x += q * (side * m - o); e.z -= s * (side * m - o); e.y = Math.max(e.y, T.y + 4.2); } }; out(eye3, 15); }
    if (dt >= 1 || !G.cam) { eye4.copy(eye3); G.cam = aim3.clone(); } else { eye4.lerp(eye3, tight); G.cam.lerp(aim3, G.blend > 0 ? tight : 1); }
    cam.up.set(0, 1, 0); cam.position.copy(eye4); const n = performance.now() * .001, k = shake + (own && c.state === 'live' ? Math.max(0, Math.abs(v) - 38) * .0011 + (c.onRoad || c.air ? 0 : Math.min(40, Math.abs(v)) * .0007) : 0); cam.position.x += (Math.sin(n * 31.7) + .6 * Math.sin(n * 19.3 + 1.3)) * k * .32; cam.position.y += (Math.sin(n * 37.9 + 2.1) + .5 * Math.sin(n * 23.3)) * k * .3; cam.lookAt(G.cam); cam.fov += (fov - cam.fov) * Math.min(1, dt * 5); cam.near = .1; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    sky.position.copy(cam.position); const fx = c.state === 'truck' ? T.x - Math.cos(T.h) * 5 : c.x, fz = c.state === 'truck' ? T.z + Math.sin(T.h) * 5 : c.z, fy = c.y; sun.position.set(fx - 21, fy + 12, fz + 19); sun.target.position.set(fx, fy, fz);
  }

  // ------------------------------------------------------------------ every picture
  function frame(dt) {
    const on = run && !G.hold, M = G.sim; dt = Math.min(dt, .1); if (on) {
      G.t += dt; let left = G.acc; G.acc = 0; while (left > 1e-4 && !M.over) { const d = Math.min(left, .05); M.tick(d); left -= d; } for (const e of M.drain()) try { hear(e); } catch (q) { if (!G.err) { G.err = q; console.warn('riftfall event', e.t, q); } } if (!G) return; if (M.truck.gone) G.ride = false; if (M.over && !G.over) over(M.winner); if (G.over) G.over += dt;
      G.seeT -= dt; if (G.seeT <= 0) { G.seeT = .3; assign(false); } place(dt); guns(dt); G.sys.tick(dt, meets, boom); if (G.wave) G.wave.tick(dt); falling();
      if (G.later && (G.later.t -= dt) <= 0) { const o = G.later.to; G.later = null; if (G.view.state === 'out') { if (o && o.state !== 'out') { G.view = o; G.blend = 1; seenAt.clear(); } else watch(1); } } else if (!G.later && G.view.state === 'out' && !M.over && G.view !== G.me) G.later = { t: 1.6, to: null };
      if (G.show && (G.show -= dt) <= 0) { G.show = 0; results(); }
    } else G.acc = 0;
    camera(on || G.hold ? dt : 0); const Z = M.zone; MP.frame(G.t); MP.crates(M.crates, cam.position.x, cam.position.z, G.t); MP.wall(Z.x, Z.z, Z.r, Z.i >= 0 && Z.r < 2700);
    H.frame(G, dt); G.tickT -= dt; if (G.tickT <= 0) { G.tickT = .1; H.tick(G); } if ((G.n = (G.n || 0) + 1) % 2 === 0) H.mini(G);
  }

  const step0 = step; step = function (dt) { if (!G) return step0.apply(this, arguments); if (G.hold) return; G.acc += dt; time += dt; try { mine(dt); } catch (e) { if (!G.err) { G.err = e; console.warn('riftfall drive', e); } } };
  const rain0 = rainTick; rainTick = function (dt) { const r = rain0.apply(this, arguments); if (G) try { frame(dt || 0); } catch (e) { if (G && !G.err2) { G.err2 = e; console.warn('riftfall', e); } } return r; };
  const hud0 = hudDraw; hudDraw = function () { if (!G) return hud0.apply(this, arguments); }; const view0 = view; view = function () { if (!G) return view0.apply(this, arguments); };
  window.RIFTFALL = { open, leave, get on() { return !!G; }, get state() { return G; }, rank: RK, press, watch, get job() { return job; } };
  // Everything that leaves the arena alone leaves this alone too.
  window.arena = new Proxy(AR, { get: (t, k) => k === 'on' ? t.on || !!G : k === 'leave' ? G ? leave : t.leave : t[k], set: (t, k, q) => { t[k] = q; return true; } });
  MODES.groups.Action.unshift('Riftfall'); MODES.extra.push(() => ['Riftfall', 'Open-world battle royale. Drop from the carrier, find weapons, and be the last one driving.', '20 CARS  |  SOLO OR SQUAD', open]);
})();
