// Police Chase: a night run through a big city with your wanted level climbing for as long as you stay free.
//   1 star   one patrol car, light traffic        2 stars  more cars, and a dispatcher who rings about spike strips
//   3 stars  a helicopter that shoots at you      4 stars  checkpoints across the road: smash through them
//   6 stars  the helicopter comes lower           7 stars  guns on the checkpoints open fire: keep moving across the road
//   Up to ten. Whoever gets to ten and still gets away has a badge on their profile for good (badge.js).
// With every star there are more of them, and they are faster, closer, ram more often, and from three on one gets in front of you and brakes (HEAT).
// There is one way out. At four stars a truck driver rings: the back is open, drive up the ramp before the time runs
// out and the doors shut behind you. Let it go and that is one star more, and it comes back later.
// The dispatcher sometimes lies about which side is safe: listen, decide, pick a side. Models live in chasekit.js.
(() => {
  if (!window.MODES || !window.highway || !window.callout || !window.LOOKS || !window.CHASEKIT) return;
  const X = THREE, CO = window.callout, T = highway.kit, KIT = window.CHASEKIT, NAME = 'DISPATCH', DRIVER = 'RIGGS', clamp = (n, a, b) => Math.max(a, Math.min(b, n)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const TOP = 10, TRAFFIC = [0, 14, 20, 25, 30, 35, 36, 37, 38, 39, 40], STAR = [0, 0, 22, 48, 80, 115, 150, 185, 225, 265, 310], { FL, LONG, RAMP } = KIT.DIM;                    // cars on the road at each star, and the second each star comes
  const LANE = 0, TV = 25, WAIT = [75, 65], FIRST = 1150;                    // the truck: its lane, its speed, how long it waits, how far off it is when it rings
  /** How hard they try at each star. top: metres a second they are good for, acc: how they pull away, every, last: seconds from one ram to the next and how
      long it goes on, side: how near they lean, sway: how fast they change lanes, hit: what a knock costs you, slot: how close they sit, back: seconds the
      helicopter waits, sting: what its bullets cost, grab: how fast slow driving gets you busted, ahead: how many go in front of you and brake, block: seconds between two checkpoints, fire: what a bullet from a checkpoint costs.
      From six on they do not get much faster, there is just less and less room for a mistake. */
  const HEAT = [null, { n: 1, top: 47, acc: 9, every: 11, last: 1.8, side: 1.9, sway: 4, hit: 2, slot: 14, grab: .9, ahead: 0 }, { n: 2, top: 52, acc: 11, every: 8.5, last: 2.1, side: 1.6, sway: 4.8, hit: 2.5, slot: 11.5, grab: 1, ahead: 0 },
    { n: 4, top: 57, acc: 13, every: 7, last: 2.3, side: 1.3, sway: 5.6, hit: 3, slot: 9.5, grab: 1.15, ahead: 1, back: 2.6, sting: .2 }, { n: 5, top: 62, acc: 15, every: 5.8, last: 2.5, side: 1, sway: 6.4, hit: 3.2, slot: 8, grab: 1.3, ahead: 1, back: 2, sting: .23, block: 13 },
    { n: 6, top: 68, acc: 18, every: 4.8, last: 2.6, side: .8, sway: 7.2, hit: 3.4, slot: 7, grab: 1.5, ahead: 2, back: 1.4, sting: .26, block: 9.5 },
    { n: 6, top: 70, acc: 19, every: 4.5, last: 2.65, side: .75, sway: 7.5, hit: 3.5, slot: 6.7, grab: 1.55, ahead: 2, back: 1.3, sting: .28, block: 9 },
    { n: 7, top: 72, acc: 20, every: 4.2, last: 2.7, side: .7, sway: 7.8, hit: 3.6, slot: 6.4, grab: 1.6, ahead: 2, back: 1.2, sting: .3, block: 8.5, fire: .35 },
    { n: 7, top: 74, acc: 21, every: 4, last: 2.75, side: .65, sway: 8.1, hit: 3.7, slot: 6.1, grab: 1.65, ahead: 3, back: 1.1, sting: .32, block: 8, fire: .4 },
    { n: 8, top: 76, acc: 22, every: 3.8, last: 2.8, side: .6, sway: 8.4, hit: 3.8, slot: 5.8, grab: 1.7, ahead: 3, back: 1, sting: .34, block: 7.5, fire: .45 },
    { n: 8, top: 78, acc: 23, every: 3.6, last: 2.85, side: .55, sway: 8.7, hit: 3.9, slot: 5.5, grab: 1.75, ahead: 3, back: .9, sting: .36, block: 7, fire: .5 }];
  // The tell, like every rival has one: a lie comes with care for you.
  const TRUE_ = ['Spike strip coming up on your {s}. Keep {o}.', 'We have spikes across the {s} side. Use the {o}.', 'Riftborn, the {s} half of the road is closed ahead. Stay {o}.'];
  const LIE = ['Spike strip coming up on your {s}. For your own safety, keep {o}.', 'We have spikes across the {s} side. Use the {o}, for your own safety.', 'Riftborn, for your own safety, stay {o}. The {s} half is closed ahead.'];
  const st = (() => { try { const s = JSON.parse(load('apex-chase') || '{}'); return { level: clamp(s.level | 0, 1, TOP), escapes: Math.max(0, s.escapes | 0), best: Math.max(0, +s.best || 0), top: clamp(s.top | 0, 1, TOP), tens: Math.max(0, s.tens | 0), tenAt: Math.max(0, +s.tenAt || 0) }; } catch (e) { return { level: 1, escapes: 0, best: 0, top: 1, tens: 0, tenAt: 0 }; } })();
  let M = null, cops = [], strips = [], siren = null, truck = null, heli = null, guns = null, blocks = [], bits = [];
  const wide = () => HW / 10.5, edge = () => HW - 1.9;
  const at = (p, o, y0) => { const i = wrap(p), j = wrap(p + 1), f = p - Math.floor(p); return new X.Vector3(P[i].x + (P[j].x - P[i].x) * f + D[i].z * o, P[i].y + (P[j].y - P[i].y) * f + (y0 || 0), P[i].z + (P[j].z - P[i].z) * f - D[i].x * o); };
  const own = (n, w, r) => { try { if (window.GUN) GUN.own(n, w, r); } catch (e) {} }, thud = (w) => { try { if (snd) snd.thud(w); } catch (e) {} };
  /** To the friends in this chase, if there are any (duo.js). */
  const tell = (k, d) => { if (M && M.tell) M.tell(k, d); };
  function hurt(n) { M.hp = Math.max(0, M.hp - n); }

  // ------------------------------------------------------------------ patrol cars
  let kitMesh = null;
  const CAR = 'brute';                          // a muscle car in police colours
  function build() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = '900 56px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLICE', 128, 35);
    const h2 = document.createElement('canvas'); h2.width = h2.height = 64; const q = h2.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, '#ffffff90'); r.addColorStop(1, '#0000'); q.fillStyle = r; q.fillRect(0, 0, 64, 64);
    kitMesh = { text: new X.MeshStandardMaterial({ map: new X.CanvasTexture(c), transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2, emissive: 0x222222 }), base: new X.MeshStandardMaterial({ color: 0x0b0d10, roughness: .4 }), halo: new X.CanvasTexture(h2), spare: [] };
  }
  /** Find the skin of the car from outside: how far a ray from (x, y, z) along dir gets. */
  const probe = (g, from, dir) => { const r = new X.Raycaster(from, dir, 0, 6), h2 = r.intersectObject(g, true).filter((q) => q.object.isMesh && q.object.visible)[0]; return h2 ? h2.point : null; };
  function patrol() {
    if (kitMesh && kitMesh.spare.length) { const o = kitMesh.spare.pop(); o.g.visible = true; S.add(o.g); return o; }
    const b = { g: new X.Group(), ws: [], skin: null }, g = b.g, { bar } = uniform(b);
    g.rotation.order = 'YXZ'; S.add(g); const u = { g, bar, ws: b.ws }; smooth.others.push(u); smooth.ready(u); return u;               // from here on it gets lighter with distance, as rivals do
  }
  /** Turns a rival's car into a patrol car: police colours, the word on the doors, lamps on the roof. off() takes the extra parts away again. */
  function uniform(b) {
    if (!kitMesh) build(); const K = kitMesh, g = b.g, parts = []; LOOKS.dress(b, CAR, LOOKS.clean({ car: CAR, Paint: 4, Finish: 0, Rims: 0, Tint: 1, Glow: 0, plate: 'POLICE' }));
    const at0 = g.position.clone(), turn = g.rotation.clone(); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
    const add = (geo, m, px, py, pz, ry = 0) => { const o = new X.Mesh(geo, m); o.position.set(px, py, pz); o.rotation.y = ry; g.add(o); parts.push(o); return o; }, top = probe(g, new X.Vector3(.1, 4, -.35), new X.Vector3(0, -1, 0)), y = top ? top.y : 1.35;
    for (const s of [-1, 1]) { const w = probe(g, new X.Vector3(s * 3, .72, -.1), new X.Vector3(-s, 0, 0)); add(new X.PlaneGeometry(1.25, .31), K.text, s * ((w ? Math.abs(w.x) : .95) + .02), .72, -.1, s * Math.PI / 2).userData.live = 1; }
    add(new X.BoxGeometry(1.16, .05, .24), K.base, 0, y + .04, -.35); const bar = [-1, 1].map((s) => { const m = new X.MeshBasicMaterial({ color: 0 }); add(new X.BoxGeometry(.5, .1, .2), m, s * .3, y + .11, -.35).userData.live = 1; const h = new X.Sprite(new X.SpriteMaterial({ map: K.halo, color: s > 0 ? 0x2a5cff : 0xff2a1c, blending: X.AdditiveBlending, depthWrite: false, transparent: true })); h.position.set(s * .3, y + .16, -.35); h.scale.setScalar(2.2); g.add(h); parts.push(h); return [m, h, s > 0 ? 0x4d7bff : 0xff4534]; });
    g.position.copy(at0); g.rotation.copy(turn); g.updateMatrixWorld(true); return { bar, off() { parts.forEach((o) => g.remove(o)); } };
  }
  const lamps = (bar, k) => { const t = performance.now() / 85 + k * 3 | 0; bar.forEach(([m, h, col], s) => { const on = (t >> 2) % 2 === s && t % 2 === 0; m.color.setHex(on ? col : 0x120606); h.visible = on; }); };
  /** The nearest patrol car's lamps on the road, the barriers and the houses: red and blue in turn, softly, so the street does not flicker. */
  function glare(off) {
    const U = NIGHTCITY.U; NIGHTCITY.wet(); let c = null, b = 60; if (!off) for (const o of M && M.extra ? cops.concat(M.extra) : cops) { const q = o.g.position, d = Math.hypot(q.x - x, q.z - z); if (d < b) { b = d; c = o; } }
    if (!c) { U.uCopC.value.setRGB(0, 0, 0); return; } const s = Math.sin(performance.now() / 150), k = Math.min(1, (60 - b) / 25); U.uCop.value.copy(c.g.position); U.uCop.value.y += 1.7; U.uCopC.value.setRGB(.95 * Math.max(0, s) * k, .06 * k, 1.1 * Math.max(0, -s) * k);
  }
  function place(c) {
    const p = L0 + c.p, i = wrap(p), j = wrap(p + 1), f = p - Math.floor(p), dx = D[i].x, dz = D[i].z;
    c.g.position.set(P[i].x + (P[j].x - P[i].x) * f + dz * c.off, P[i].y + (P[j].y - P[i].y) * f, P[i].z + (P[j].z - P[i].z) * f - dx * c.off); c.g.rotation.set(-Math.atan((P[j].y - P[i].y) * N / len), Math.atan2(dx, dz) + Math.atan2(c.vy, Math.max(8, c.v)) + (c.yaw || 0), 0);
    lamps(c.bar, c.k);
  }
  const fresh = (k, p) => Object.assign({ k, p, off: k % 2 ? 4 : -4, v: v + 6, vy: 0, cool: 3 }, ((u) => ({ unit: u, g: u.g, bar: u.bar, ws: u.ws }))(patrol()));
  // Two heavy cars leaning on each other: both are pushed, and a patrol car that is hit hard loses it for a moment.
  function bang(c, gap, side, m, me) {
    const CR = window.CRASH; if (!CR || !CR.once(c, 450)) return; const i = wrap(idx), rear = Math.abs(side) <= 1.1, s = Math.sign(side) || 1, mine = Math.sin(va - Math.atan2(D[i].x, D[i].z)) * v, close = rear ? Math.abs(v - c.v) : Math.max(0, s * (c.vy - mine)), u = (close + .8) * 1.15, kg = 1950, share = kg / (kg + CR.mine), k = Math.max(.14, CR.force(close * (rear ? 1 : 1.7)));
    if (rear) { const q = gap > 0 ? 1 : -1; CR.kick(D[i].x * q * u * share, D[i].z * q * u * share, -q * side * u * .03); c.v = Math.max(0, c.v - q * u * (1 - share)); } else { CR.kick(D[i].z * s * u * share, -D[i].x * s * u * share, 0); c.vy -= s * u * (1 - share) * 1.6; }
    c.yr = (c.yr || 0) + (rear ? (Math.random() < .5 ? -1 : 1) * close * .12 : -s * close * .22); if (k > .4) c.daze = 1.2 + k * 1.6;
    CR.at(-gap, -side, k, 0xe8ebef);
  }
  function chase(dt, me, off, m) {
    const mates = M.mates || [], cars = T.cars, calm = M.truck && M.truck.open && (M.truck.p - me) * m < 130 && (M.truck.p - me) * m > -30; M.near = 1e9; let close = 0; const Q = HEAT[M.stars], L = M.stars > 5 ? 5 + (M.stars - 5) * .25 : M.stars, lost = 180 - 8 * L;
    for (const c of cops) {
      let gap = (me - c.p) * m; if (gap > lost) { c.p = me + (250 - 18 * L + c.k * 40) / m; c.v = 24; c.off = T.LANES[Math.random() * T.LANES.length | 0]; gap = (me - c.p) * m; }      // lost: another unit joins from ahead
      const i = wrap(L0 + c.p), bend = 1 - Math.min((1 - D[i].dot(D[wrap(i + Math.round(130 / m))])) * .7, .32) * Math.max(.04, .62 - .11 * L), lead = !calm && !M.in && c.k > 0 && c.k <= Q.ahead, ram = !calm && (time + c.k * Q.every * .37) % Q.every < Q.last, slot = lead ? -13 - c.k * 5 : ram ? 0 : (calm ? 18 : Q.slot) + (c.k > Q.ahead ? c.k - Q.ahead : 0) * (L > 2 ? 4.5 : 6.5);
      let want = lead && gap > -60 ? (ram && gap < -5 ? v * .8 : v + clamp((gap - slot) * .45, -9, 11)) : gap < 0 ? Math.min(26, v * .6) : Math.min(v + clamp((gap - slot) * .35, -6, 9 + L * 1.5), Math.max(Q.top, v + 3 + L * 1.5)) * bend, to = clamp(off + (c.k % 2 ? 1 : -1) * (off * (c.k % 2 ? 1 : -1) > edge() - 3 ? -1 : 1) * (ram ? Q.side : c.k ? 3.4 : 1.2), -edge(), edge()); if (lead && gap < -5) to = clamp(off, -edge(), edge()); else if (lead) to = clamp(off + (off > 0 ? -3.6 : 3.6), -edge(), edge()); if (gap > slot + 8 && !calm) want = Math.max(want, v + (L < 2 ? 1 : 2 + L * 2)); if (gap < -60) to = c.off;      // the one who cuts you off comes past with room to spare, then sits in front of you
      for (const o of cars) if (o.on) { const d = (o.p - c.p) * m; if (d > -3 && d < 30 && Math.abs(o.off - c.off) < 2.5) { const s = o.off > 5 ? -1 : o.off < -5 ? 1 : c.off >= o.off ? 1 : -1; to = o.off + s * 3; if (d < 9) want = Math.min(want, o.v); } }
      if (M.truck) { const d = (M.truck.p - c.p) * m; if (d > -LONG - 9 && d < 34 && Math.abs(M.truck.off - c.off) < 3.4) to = M.truck.off + 4.6; }
      for (const o of mates) if (Math.abs(o.p - c.p) * m < 7 && Math.abs(o.off - c.off) < 2.6) to += (c.off > o.off ? 1 : -1) * 3;
      for (const o of cops) if (o !== c && Math.abs(o.p - c.p) * m < 5.5 && Math.abs(o.off - c.off) < 2.4) to += (c.k > o.k ? 1 : -1) * 2.4;
      if (M.in) { want = c.k % 2 ? 44 : 40; to = clamp(M.truck.off + 5 + (c.k % 3) * 3.4, -edge(), edge()); }                                                          // you vanished: they fly past the truck
      if (c.daze > 0) { c.daze -= dt; want = Math.min(want, v * .55); to = c.off; } if (c.yr || c.yaw) { c.yr = (c.yr || 0) + (-Math.sin(c.yaw || 0) * 14 - (c.yr || 0) * 2.8) * dt; c.yaw = (c.yaw || 0) + c.yr * dt; }
      c.v += clamp(want - c.v, -16 * dt, Q.acc * dt); c.p += c.v * dt / m; c.vy += clamp(clamp((clamp(to, -edge(), edge()) - c.off) * 1.8, -Q.sway, Q.sway) - c.vy, -14 * dt, 14 * dt); c.off += c.vy * dt; c.cool -= dt;
      gap = (me - c.p) * m; const side = off - c.off, d = Math.hypot(gap, side); M.near = Math.min(M.near, d); if (d < 12) close++;
      if (!M.in && Math.abs(gap) < 4.55 && Math.abs(side) < 1.9) {
        bang(c, gap, side, m, me); if (Math.abs(side) > 1.1) { const s = Math.sign(side), w = wrap(idx); x += D[w].z * s * .12; z -= D[w].x * s * .12; c.off -= s * .12; } else if (gap > 0) { c.v = Math.min(c.v, v - 1); c.p = me - 4.6 / m; } else { v = Math.min(v, Math.max(0, c.v)); c.p = me + 4.6 / m; }
        if (c.cool < 0 && time > (M.struck || 0)) { c.cool = 2; M.struck = time + 1; v *= .93; h += (Math.random() - .5) * .07; M.bust += .04 + .01 * L; hurt(Q.hit); carT = performance.now(); shake = Math.max(shake, .35); thud(.7); MODES.say('Rammed', '', '#ff7a6a', 700); }
      }
      place(c); for (const w of c.ws) w.rotation.x += c.v * dt / (w.userData.r || .36);
    }
    for (const o of mates) { const d = Math.hypot((me - o.p) * m, off - o.off); M.near = Math.min(M.near, d); if (d < 12) close++; }
    glare();
    // Letting the truck come by means driving slower than it does, so near it they need you a good deal slower.
    const wait = M.truck && M.truck.open && Math.abs(M.truck.p - T.fr()) * T.m1() < 170;
    if (!M.in) M.bust = clamp(M.bust + (close && v < (wait ? 13 : 23) ? (.17 + .1 * Math.min(3, close)) * Q.grab : -.07) * dt, 0, 1);
  }

  // ------------------------------------------------------------------ spike strips and the voice on the phone
  let steel = null;
  function lay(at0, side = Math.random() < .5 ? 1 : -1, lie = Math.random() < .5, from) {
    const g = new X.Group(), i = wrap(L0 + at0); if (!steel) steel = [new X.MeshStandardMaterial({ color: 0x15171b, roughness: .8 }), new X.MeshStandardMaterial({ color: 0xb9bec6, metalness: .8, roughness: .3 }), new X.BoxGeometry(9.6, .035, .62), new X.ConeGeometry(.035, .13, 5)];
    const b = new X.Mesh(steel[2], steel[0]); b.position.y = .06; g.add(b); const n = new X.InstancedMesh(steel[3], steel[1], 90), o = new X.Object3D(); for (let k = 0; k < 90; k++) { o.position.set(-4.7 + (k % 45) * .2136, .13, k < 45 ? -.14 : .14); o.updateMatrix(); n.setMatrixAt(k, o.matrix); } g.add(n);
    g.scale.x = wide(); g.position.copy(at(L0 + at0, side * 5.3 * wide())); g.rotation.y = Math.atan2(D[i].x, D[i].z); S.add(g); return { at: at0, side, g, lie, from, called: false, done: false };
  }
  const say = (s) => { const left = (s.side > 0) !== s.lie, L = (s.lie && !s.from ? LIE : TRUE_), t = L[Math.random() * L.length | 0]; return t.replace('{s}', left ? 'left' : 'right').replace('{o}', left ? 'right' : 'left'); };
  function phone(s) {
    s.called = true; s.line = say(s); CO.showCard('', `${CO.who({ rival: s.from || NAME }, s.from ? 'In the police car' : 'Police radio')}<div class="tx" style="font-size:16px">“${CO.esc(s.line)}”</div><div class="rec">Believe it, or take the other side?</div>`, 9); if (CO.mode() !== 'off') CO.speak(s.line, NAME);
  }
  function cross(s, off) {
    s.done = true; const hit = s.side * off > 0, trusted = hit === s.lie, key = s.lie ? (hit ? 'fooled' : 'busted') : hit ? 'burned' : ''; CO.card.style.display = 'none';
    if (key && !s.from) CO.state.hist = CO.state.hist.concat([{ rival: NAME, choice: trusted ? 'accept' : 'bluff', outcome: key, at: Date.now() }]).slice(-60); if (!hit) MODES.count('read'); tell('sr', { hit: hit ? 1 : 0, lie: s.lie ? 1 : 0 });
    if (hit) { M.flat = 5; M.spiked++; hurt(5); v *= .72; carT = performance.now(); shake = Math.max(shake, .8); try { if (snd) snd.thud(1); } catch (e) {} MODES.say(s.lie ? 'They lied to you' : 'They were telling the truth', 'Tyres hit. Hold it straight', '#ff7a6a', 2200); }
    else { nitro = Math.min(1, nitro + .5); MODES.say(s.lie ? 'You read the lie' : 'Good call', '+ nitro', '#6dff8a', 1800); }
  }

  // ------------------------------------------------------------------ the helicopter: circles ahead of you, marks the road, then fires at the mark
  function fly(dt, me, off, m) {
    const H = M.heli; if (!H) return; H.t += dt; const k = heli, gone = !!M.in, low = clamp(M.stars - 5, 0, 5), want = gone ? 210 : 56 - low * 2.4 + Math.sin(H.t * .43) * 8; H.d += (want - H.d) * Math.min(1, dt * (gone ? .5 : .7)); H.y += ((gone ? 46 : 15.8 - low * .8 + Math.sin(H.t * .9) * .9) - H.y) * Math.min(1, dt * .7); const so = Math.sin(H.t * .37) * 11; H.o += (so - H.o) * Math.min(1, dt * .9);
    const p = at(L0 + me + H.d / m, H.o, H.y), c = at(L0 + me, off, 1); k.g.position.lerp(p, 1 - Math.exp(-dt * 6)); if (k.g.position.distanceTo(p) > 60) k.g.position.copy(p);
    const q = k.g.position, yaw = Math.atan2(c.x - q.x, c.z - q.z); k.g.rotation.set(clamp(-v * .004, -.3, .1) + .12, gone ? yaw + Math.PI : yaw, Math.cos(H.t * .37) * -.13); k.rotor.rotation.y += 31 * dt; k.fan.rotation.x += 47 * dt; k.guns.rotation.z += (H.mode === 'fire' ? 40 : H.mode === 'mark' ? 16 : 0) * dt; const bl = performance.now() / 110 | 0; k.nav.visible = bl % 9 < 1; k.blue.visible = bl % 6 < 2; k.red.visible = bl % 6 > 2 && bl % 6 < 5;
    // marks the place, slides it after you, fires. The mark is slower than a car that keeps moving across the road.
    H.c -= dt; if (H.mode === 'look' && H.c <= 0 && !gone && !(M.truck && M.truck.open && Math.abs(M.truck.p - me) * m < 45)) { H.mode = 'mark'; H.c = 1; H.aim = off + (Math.random() < .5 ? -1 : 1) * 2.5; if (!M.warned && !M.cop) { M.warned = true; MODES.say('They are shooting', '', '#ff7a6a', 2200); } }
    else if (H.mode === 'mark' && H.c <= 0) { H.mode = 'fire'; H.c = M.stars > 7 ? 2.1 : 1.5; H.r = 0; } else if (H.mode === 'fire' && (H.c <= 0 || gone)) { H.mode = 'look'; H.c = (HEAT[M.stars].back || 2.6) * (1 + Math.random() * .6); }
    const hot = H.mode !== 'look' && !gone; if (hot) H.aim += clamp(off - H.aim, -(H.mode === 'fire' ? 3.4 : 5.5) * dt, (H.mode === 'fire' ? 3.4 : 5.5) * dt); const spot = at(L0 + me, hot ? H.aim : off, .07); k.ring.visible = hot; k.ring.position.copy(spot); k.ring.position.y += .05; k.ring.rotation.y += dt * 2; k.ring.scale.setScalar(H.mode === 'mark' ? 1 + H.c * .9 : 1);
    k.pool.visible = !gone; k.pool.position.copy(spot); const nose = k.lamp.clone().applyEuler(k.g.rotation).add(q); k.cone.visible = !gone; k.cone.position.copy(nose); k.cone.lookAt(spot); k.cone.scale.set(5.2, 5.2, nose.distanceTo(spot));
    k.flash.visible = false; if (H.mode === 'fire' && !gone) { H.r -= dt; if (H.r <= 0) {
      H.r += .11; const b = H.aim + (Math.random() - .5) * 2.4, u = k.gun.clone().applyEuler(k.g.rotation).add(q), to = at(L0 + me + (v * .16 + (Math.random() - .5) * 3) / m, b, .3), f = to.clone().sub(u).multiplyScalar(1 / .16); k.flash.visible = true;
      guns.bullets.push({ x: u.x, y: u.y, z: u.z, vx: f.x, vy: f.y, vz: f.z, o: 0, life: .16, n: 1, hit: Math.abs(b - off) < 1.15 }); if (guns.bullets.length > 80) guns.bullets.shift(); own('shot', .22, .82);
    } }
    guns.tick(dt, (b) => { if (b.life > 0) return false; if (b.hit && !M.in && !M.cop) { hurt(b.cost || HEAT[M.stars].sting || .2); M.shot++; shake = Math.max(shake, .1); guns.spark(x + (Math.random() - .5) * 1.4, y + .7 + Math.random() * .5, z + (Math.random() - .5) * 2, .9); if (Math.random() < .45) own('ping', .4); } else guns.spark(b.x, b.y, b.z, 1.1); return true; });
  }
  function rise() { if (!heli) { heli = KIT.heli(); guns = GUN.system(S); } S.add(heli.g, heli.cone, heli.pool, heli.ring, guns.root); guns.clear(); M.heli = { t: 0, d: 230, y: 60, o: 20, c: 5.5, mode: 'look', aim: 0, r: 0 }; heli.g.position.copy(at(L0 + T.fr() + 230 / T.m1(), 20, 60)); heli.ring.visible = false; }
  const land = () => { if (heli) { S.remove(heli.g, heli.cone, heli.pool, heli.ring, guns.root); guns.clear(); } };

  // ------------------------------------------------------------------ checkpoints: patrol cars across some lanes, barriers across the others
  function block(p, a = Math.random() * 5 | 0, b = (a + 2 + (Math.random() * 2 | 0)) % 5) {
    tell('bl', { p, a, b }); const w = wide(), slots = [-2, -1, 0, 1, 2], B = { p, cars: [], bars: [], done: false }; T.stop(p);
    for (const s of slots) { const o = s * 4.65 * w; if (s + 2 === a || s + 2 === b) { const c = Object.assign(fresh(12 + s, p), { off: o, v: 0, yaw: (s > 0 ? 1 : -1) * 1.15, on: true, sp: 0, so: 0, sy: 0 }); place(c); B.cars.push(c); if (HEAT[M.stars].fire) arm(c, B.cars.length); } else { const g = KIT.barrier(), q = at(L0 + p, o, .02), i = wrap(L0 + p); g.position.copy(q); g.rotation.y = Math.atan2(D[i].x, D[i].z); g.scale.x = w; S.add(g); B.bars.push({ g, off: o, on: true }); } }
    blocks.push(B); return B;
  }
  // From seven stars on every car at a checkpoint carries a gun on its roof. It follows you slower than you can change lanes.
  const turrets = []; function arm(c, n) { const t = turrets.pop() || CHOPPER.turret(); t.g.position.set(0, 1.42, -.95); c.g.add(t.g); c.gun = t; c.aim = null; c.r = .3 + n * .12; c.burst = 0; }
  function shoot(c, dt, p, off, m) {
    const t = c.gun, d = (c.p - p) * m; if (!t) return; if (c.aim == null) c.aim = off + (Math.random() < .5 ? -3 : 3); if (d < 210) c.aim += clamp(off - c.aim, -5 * dt, 5 * dt);
    const to = at(L0 + p + (v * .1) / m, c.aim, .7); c.g.updateMatrixWorld(); const q = c.g.worldToLocal(to.clone()).sub(t.g.position); t.g.rotation.set(0, Math.atan2(q.x, q.z), 0); const live = c.on && !M.in && d > 7 && d < 190 && guns && M.heli; t.barrels.rotation.z += (live ? 42 : 0) * dt; t.flash.visible = false; if (!live) return;
    c.burst += dt; if (c.burst % 1.5 > 1) return; c.r -= dt; if (c.r > 0) return; c.r += .09; if (c.r < 0) c.r = 0; const life = clamp(d / 420, .05, .4), b = c.aim + (Math.random() - .5) * 2.8, u = t.g.localToWorld(new X.Vector3(0, .3, 1.5)), e = at(L0 + p + (v * life + (Math.random() - .5) * 2) / m, b, .5 + Math.random() * .5), f = e.sub(u).multiplyScalar(1 / life);
    t.flash.visible = true; guns.bullets.push({ x: u.x, y: u.y, z: u.z, vx: f.x, vy: f.y, vz: f.z, o: 0, life, n: 1, hit: Math.abs(b - off) < 1.05, cost: HEAT[M.stars].fire }); if (guns.bullets.length > 80) guns.bullets.shift(); own('shot', .2 * clamp(60 / d, .35, 1), .95);
  }
  /** p1, off1: the car they shoot at, when it is not this one (duo.js). */
  function smash(dt, me, off, m, p1 = me, off1 = off) {
    for (const B of blocks) {
      for (const c of B.cars) shoot(c, dt, p1, off1, m);
      const d = (B.p - me) * m; for (const c of B.cars) {
        if (c.on && Math.abs((c.p - me) * m) < 3.4 && Math.abs(c.off - off) < 3.1) { c.on = false; const s = Math.sign(c.off - off) || 1; c.sp = Math.max(6, v * .45); c.so = s * 7; c.sy = s * 3.4; v *= .62; hurt(8); M.bust += .04; carT = performance.now(); shake = Math.max(shake, .9); thud(1); if (window.CRASH) CRASH.at(d, c.off - off, .75, 0xe8ebef); else own('slam', .5); if (!M.cop) MODES.say('Hit a patrol car', '', '#ff7a6a', 1500); }
        if (c.sp) { c.sp *= Math.exp(-1.5 * dt); c.so *= Math.exp(-1.7 * dt); c.sy *= Math.exp(-1.6 * dt); c.p += c.sp * dt / m; c.off = clamp(c.off + c.so * dt, -edge(), edge()); c.yaw += c.sy * dt; } place(c);
      }
      if (!B.done && d < 1.2 && d > -14) {
        const b = B.bars.find((q) => q.on && Math.abs(q.off - off) < 3.3 * wide()); B.done = true; T.stop(null);
        if (b) { b.on = false; bits.push({ g: b.g, vx: Math.sin(h) * v * .75 + (Math.random() - .5) * 6, vy: 5 + Math.random() * 3, vz: Math.cos(h) * v * .75 + (Math.random() - .5) * 6, r: 4 + Math.random() * 6, t: 0 }); v *= .94; hurt(1); nitro = Math.min(1, nitro + .3); M.smashed++; shake = Math.max(shake, .45); thud(.8); own('clamp', .7); if (!M.cop) MODES.say('Checkpoint smashed', '+ nitro', '#6dff8a', 1300); }
      }
    }
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; b.vy -= 13 * dt; b.g.position.x += b.vx * dt; b.g.position.y += b.vy * dt; b.g.position.z += b.vz * dt; b.g.rotation.x += b.r * dt; b.g.rotation.z += b.r * .6 * dt; if (b.t > 2.2) { b.g.visible = false; bits.splice(i, 1); } }
    while (blocks.length && (me - blocks[0].p) * m > 90) unblock(blocks.shift());
  }
  function unblock(B) { for (const c of B.cars) back(c); for (const b of B.bars) S.remove(b.g); bits = bits.filter((q) => !B.bars.some((b) => b.g === q.g)); T.stop(null); }
  const back = (c) => { if (c.gun) { c.g.remove(c.gun.g); turrets.push(c.gun); c.gun = null; } S.remove(c.g); kitMesh.spare.push(c.unit || c); };

  // ------------------------------------------------------------------ the truck
  function ringUp() {
    const m = T.m1(), n = M.missed, wait = WAIT[Math.min(n, WAIT.length - 1)]; if (!truck) truck = KIT.truck(); S.add(truck.g); truck.set(1); truck.beam.visible = true; T.keep(LANE); const p = T.fr() + ((M.ahead || FIRST) - Math.min(n, 2) * 120) / m; T.clear(LANE, p - 60 / m, p + 60 / m);
    M.truck = { p, off: T.LANES[LANE], v: TV, open: true, k: 1, left: wait, told: 0 }; seat();
    const line = n ? M.stars >= TOP ? `It is ${DRIVER}. The whole city is behind you. Right lane, back open. ${wait} seconds.` : `It is ${DRIVER} again. Right lane, back open. ${wait} seconds.` : `It is ${DRIVER}. I am ahead of you in the right lane, and the back is open. You have ${wait} seconds, then I am gone.`;
    CO.showCard('', `${CO.who({ rival: DRIVER }, 'Getaway driver')}<div class="tx" style="font-size:16px">“${CO.esc(line)}”</div><div class="rec">Follow the green light. Drive up the ramp.</div>`, 7); if (CO.mode() !== 'off') CO.speak(line, DRIVER);
  }
  /** Puts the truck on the road: the back wheels on the lane, the nose pointing at where the lane goes. */
  function seat() { const t = M.truck, m = T.m1(), a = at(L0 + t.p, t.off), b = at(L0 + t.p + 15 / m, t.off); truck.g.position.copy(a); t.h = Math.atan2(b.x - a.x, b.z - a.z); t.rx = -Math.atan((b.y - a.y) / 15); truck.g.rotation.set(t.rx, t.h, 0); }
  function haul(dt, me, off, m) {
    const t = M.truck; if (!t) return; const dl = (me - t.p) * m, dw = off - t.off;                       // dl: how far the middle of your car is past the sill
    if (t.open && !M.in) {
      t.left -= dt; const back = dl > 24 ? 14 : 0; t.v += clamp(TV + back - t.v, -4 * dt, 4 * dt);
      if (!t.told && dl > -330) { t.told = 1; MODES.say('There is the truck', '', '#39ff88', 2400); } if (t.told < 2 && t.left < 15) { t.told = 2; MODES.say('15 seconds', 'The truck is about to leave', '#ffd27a', 1800); } if (dl > 40 && t.told < 3) { t.told = 3; MODES.say('You passed the truck', '', '#ffd27a', 2400); }
      if (dl > -34 && dl < -RAMP - 1 && Math.abs(dw) < 2.7) { const i = wrap(idx), s = clamp(-dw * 1.9, -3.4, 3.4) * dt; x += D[i].z * s; z -= D[i].x * s; }                        // a little help to line up
      if (dl > -RAMP - 2.2 && dl < -RAMP + 3 && Math.abs(dw) < 1.45 && v > t.v && !M.up) { M.up = { t: 0, z: dl, w: dw, u: v - t.v, y: 0, vy: 0, air: false }; own('clamp', .5); }
      if (t.left <= 0 && !M.up && !(dl > -45 && dl < 0 && t.left > -4)) { t.open = false; t.gone = 0; M.missed++; M.next = time + 20; T.keep(-1); star(M.stars + 1); MODES.say('The truck is gone', '', '#ff7a6a', 3000); }
    }
    if (!t.open) { t.gone += dt; if (t.gone > 1) t.v = Math.min(85, t.v + 13 * dt); t.k = Math.max(0, t.k - dt / 1.1); truck.set(t.k); truck.beam.visible = false; if (dl < -620 || dl > 260) { S.remove(truck.g); M.truck = null; return; } }
    if (!M.in && !M.up) solid(t, dl, dw, t.open ? -2 : -2.3); t.p += t.v * dt / m; seat();
  }
  /** The outside of the truck, from its back edge (metres from the sill) to the cab. */
  function solid(t, dl, dw, from) {
    if (dl > from && dl < LONG + 7.6 && Math.abs(dw) < 2.75) {
      const i = wrap(idx), back = Math.min(-2.3, from); if (dl < back + 3.7) { x -= D[i].x * (dl - back); z -= D[i].z * (dl - back); if (v > t.v) { if (v > t.v + 6 && !M.cop) { hurt(5); shake = Math.max(shake, .7); thud(1); MODES.say('Missed the ramp', '', '#ffd27a', 1400); } v = Math.max(0, t.v - 4); } } else if (dl > LONG + 4) { v = Math.max(v, t.v + 1.5); } else { const s = Math.sign(dw) * (2.75 - Math.abs(dw)); x += D[i].z * s; z -= D[i].x * s; }
    }
  }
  /** Up the ramp with the speed the car has (shared/flight.js), gas and brake still in the player's hands. Too slow: it rolls back down onto the road. Over the sill: it is in, brakes, the doors shut, the police go past. */
  const HOLD = { rise: FL, ramp: RAMP, stop: LONG / 2 + .4, wall: LONG - 2.3, roof: 1.5 };
  function ride(dt) {
    const I = M.in || M.up, t = M.truck; if (!M.in) I.u = v - t.v; const flew = I.air, hit = FLIGHT.board(I, dt, HOLD); I.w *= Math.exp(-5 * dt); if (flew && !I.air) { shake = Math.max(shake, .25); thud(.5); }
    if (hit === 'out') { M.up = null; v = Math.max(0, t.v + I.u); return; } if (hit > 2) { shake = Math.max(shake, Math.min(.8, hit * .05)); thud(Math.min(1, hit / 12)); hurt(Math.min(hit * .8, Math.max(0, M.hp - 1))); }
    if (!M.in && I.z > .8) { M.in = I; M.up = null; document.body.classList.add('esc'); if (inside) { view(); M.eye = true; } CO.card.style.display = 'none'; own('clamp', .8); MODES.say('You are in', '', '#39ff88', 1800); K.nitro = false; }
    if (!M.in) { v = t.v + I.u; h = va = t.h; carry(I, t, dt); return; } I.t += dt; t.v += clamp((I.t > 2.2 ? 31 : TV) - t.v, -3 * dt, 3 * dt);
    if (I.t > .95 && I.z > 2.6) { t.k = Math.max(0, t.k - dt / 1.25); truck.set(t.k); if (!I.shut && t.k < .1) { I.shut = true; own('slam', 1); shake = Math.max(shake, .25); MODES.say('Doors shut', '', '#39ff88', 2600); } truck.beam.visible = false; }
    v = t.v; h = va = t.h; carry(I, t, dt);
    if (I.t > 5) { M.free = true; MODES.finish(); }
  }
  /** Puts the car where it stands on the truck. One step back, because the game moves it on by v. */
  function carry(I, t, dt) { steer = 0; const c = Math.cos(t.h), s = Math.sin(t.h), q = truck.g.position; x = q.x + s * I.z + c * I.w - s * v * dt; z = q.z + c * I.z - s * I.w - c * v * dt; }
  // How high the car stands on the ramp or the floor, and how it tilts. The game asks STUNT for both every frame.
  const up = () => { const I = M && (M.in || M.up); return I ? I.y : 0; };
  if (window.STUNT) {
    const lift0 = STUNT.lift, pose0 = STUNT.pose; STUNT.lift = () => lift0() + up(); STUNT.pose = function () { const r = pose0.apply(this, arguments); const I = M && M.truck && (M.in || M.up); if (I) { const f = clamp((I.z + RAMP + 1.3) / 2.6, 0, 1) * clamp((1.3 - I.z) / 2.6, 0, 1), to = I.air ? -clamp(I.vy * .05, -.12, .17) : -Math.atan(FL / RAMP) * f; I.tip = I.tip == null ? to : I.tip + (to - I.tip) * .35; car.rotation.x = M.truck.rx + I.tip; } return r; };
  }
  const rain0 = rainTick; rainTick = function () {
    const r = rain0.apply(this, arguments); if (M && !garage && run) for (const c of cops) c.g.visible = c.g.position.distanceToSquared(cam.position) > 12;       // never inside the camera
    if (M && M.in && M.in.t > .85 && run && M.truck) {
      const t = M.in.t - .85, k = ease(t / 1.6), b = ease((t - 1.9) / 2.2), a = M.truck.h, z0 = -9.5 - k * 2 + b * 19, o0 = 2.2 + k * 3.4 + b * 5.4, y0 = 3 + b * 2.2, q = truck.g.position, s = Math.sin(a), c = Math.cos(a), px = q.x + s * z0 + c * o0, pz = q.z + c * z0 - s * o0; let py = q.y + y0;
      cam.position.set(px, py, pz); const lz = 1 + b * 7; cam.lookAt(q.x + s * lz, q.y + 2.3, q.z + c * lz); cam.fov = 58; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position);
    }
    // the replay moves the truck but not its doors: open them until the car is in. The searchlight stays off.
    if (M && done && truck) { if (heli) heli.cone.visible = heli.pool.visible = heli.ring.visible = heli.flash.visible = false; if (M.free) { const on = window.REPLAY && REPLAY.on; if (on) { const q = car.position.clone(); truck.g.updateMatrixWorld(); truck.g.worldToLocal(q); truck.set(1 - clamp((q.z - LONG / 2 + .2) / .5, 0, 1)); } else if (M.rep) truck.set(0); M.rep = on; } }
    return r;
  };
  const map0 = drawMap; drawMap = function () { const r = map0.apply(this, arguments); if (M && !garage) { const g = map2.getContext('2d'), dot = (p, c, n) => { g.fillStyle = c; g.beginPath(); g.arc(mx(p), mz(p), n, 0, 7); g.fill(); }, bl = performance.now() % 500 < 250; for (const c of cops) dot(c.g.position, bl ? '#4d7bff' : '#ff4534', 6); for (const B of blocks) if (!B.done) dot(at(L0 + B.p, 0), '#ffb02e', 8); if (M.truck && M.truck.open) { dot(truck.g.position, '#fff', 13); dot(truck.g.position, '#1fdc6e', 10); } dot({ x, z }, '#ff2a2a', 10); } return r; };

  const css = document.createElement('style'); css.textContent = 'body.chase #mhud{top:calc(8px + var(--t))}body.chase #mpop{top:max(27%,calc(96px + var(--t)))}body.chase.ring #mpop{left:28%;font-size:19px}body.esc [data-k],body.esc #gauge{opacity:0!important}'; document.head.appendChild(css);
  // ------------------------------------------------------------------ the wanted level
  const SAY = { 2: ['More units', ''], 3: ['Helicopter', ''], 4: ['Checkpoints ahead', ''], 5: ['Every unit in the city', ''], 6: ['The helicopter comes lower', ''], 7: ['Checkpoints open fire', ''], 8: ['More units', ''], 9: ['No way through', ''], 10: ['Ten stars', 'Now get away'] };
  function star(n) {
    n = Math.min(TOP, n); if (n <= M.stars) return; const was = M.stars, on = (k) => was < k && n >= k; M.stars = n; if (n > 5) M.hp = Math.min(100, M.hp + 15); M.top = Math.max(M.top, n); T.more(TRAFFIC[n]); const m = T.m1(), me = T.fr(), crew = M.tell ? Math.min(3, n - 1) : HEAT[n].n; while (cops.length < crew) { const k = cops.length; cops.push(fresh(k, me - (110 + k * 12) / m)); } MODES.say('★'.repeat(n), SAY[n][0], '#ffd27a', 2600);
    if (n === 2 && !M.tell) M.spike = time + 6; if (on(3)) rise(); if (on(4)) { M.ring = time + 6; M.block = time + 2; } if (on(TOP) && !M.truck && M.ring > 1e8) M.next = Math.min(M.next, time + 8);
  }

  // ------------------------------------------------------------------ siren and rotor
  function wail() {
    if (siren || typeof snd === 'undefined' || !snd || !A) return; const o = A.createOscillator(), l = A.createOscillator(), lg = A.createGain(), f = A.createBiquadFilter(), g = A.createGain();
    o.type = 'sawtooth'; o.frequency.value = 900; l.type = 'triangle'; l.frequency.value = .32; lg.gain.value = 420; f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = .9; g.gain.value = 0; l.connect(lg); lg.connect(o.frequency); o.connect(f); f.connect(g); g.connect(snd.out); o.start(); l.start(); siren = { o, l, g };
  }
  let rotor = null, blades = null;
  function beat() { if (blades || typeof A === 'undefined' || !A) return blades; const b = A.createBuffer(1, A.sampleRate, A.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < d.length; i++) { const u = (i / d.length * 13) % 1, n = Math.random() * 2 - 1; q += (n - q) * .06; d[i] = Math.tanh((q * 5 + Math.sin(u * 40) * .5) * Math.exp(-u * 5.5) * 2.4) * .8; } return blades = b; }
  function chop() { if (rotor || typeof snd === 'undefined' || !snd || !A) return; const s = A.createBufferSource(), g = A.createGain(); s.buffer = beat(); s.loop = true; g.gain.value = 0; s.connect(g); g.connect(snd.out); s.start(); rotor = { s, g }; }
  const hush = () => { if (siren) { try { siren.o.stop(); siren.l.stop(); siren.g.disconnect(); } catch (e) {} siren = null; } if (rotor) { try { rotor.s.stop(); rotor.g.disconnect(); } catch (e) {} rotor = null; } };
  const clear = () => { cops.forEach(back); for (const s of strips) S.remove(s.g); while (blocks.length) unblock(blocks.pop()); bits = []; land(); if (truck) S.remove(truck.g); if (M && M.eye && !inside) view(); cops = []; strips = []; };

  const STARS = () => '★'.repeat(M.stars) + '☆'.repeat(Math.max(0, 5 - M.stars)), clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const DEF = {
    id: 'police', name: 'Police Chase', laps: 99, map: KIT.TRACK, bots: [], quiet: true,
    begin() { T.open(); document.body.classList.add('chase'); },
    reset() {
      document.body.classList.remove('esc'); clear(); M = { stars: 1, top: 1, hp: 100, bust: 0, near: 99, flat: 0, spiked: 0, passes: 0, shot: 0, smashed: 0, missed: 0, busted: false, free: false, said: false, truck: null, in: null, heli: null, spike: 1e9, block: 1e9, ring: 1e9, next: 1e9 };
      T.fill(TRAFFIC[1], NIGHTCITY.LANES); cops = [fresh(0, prog - 26 / T.m1())]; cops[0].v = 0; cops.forEach(place);
    },
    tick(dt) {
      document.body.classList.toggle('ring', CO.card.style.display !== 'none'); if (M.busted || M.free) return; const m = T.m1(), me = T.fr(), off = T.side(); if (!M.said && time > .4) { M.said = true; GUN.ready(); beat(); MODES.say('Run', '', '#fff', 3000); }
      if (!M.in) {
        T.roll(dt, { near() { M.passes++; nitro = Math.min(1, nitro + .06); MODES.say('Near miss', '', '#fff', 600); }, crash(head) { if (head) { M.bust += .04; hurt(4); } } });
        if (M.stars < TOP && time > (M.when || STAR)[M.stars + 1]) star(M.stars + 1);
        const quiet = !M.truck, up1 = blocks.some((B) => !B.done), left = strips.some((s) => !s.done);
        if (M.stars < 4 && time > M.spike && !left) { M.spike = time + (M.stars > 2 ? 19 : 26); if (strips.length > 4) S.remove(strips.shift().g); strips.push(lay(me + Math.max(420, v * 9.5) / m)); }
        if (time > M.block && !up1) { const p = me + Math.max(400, v * 8) / m; if (!(M.truck && M.truck.open && (p - M.truck.p) * m > -110)) { M.block = time + (HEAT[M.stars].block || 13) + Math.random() * 4; block(p); } else M.block = time + 2; }
        if (time > M.ring && quiet) { M.ring = 1e9; ringUp(); } if (time > M.next && quiet) { M.next = 1e9; ringUp(); }
        if (M.flat > 0) { M.flat -= dt; if (v > 36) v -= 16 * dt; h += Math.sin(time * 21) * .0035; }
        for (const s of strips) { const d = (s.at - me) * m; if (!s.called && d < Math.max(260, v * 6.5) && d > 60) phone(s); if (!s.done && d <= 0) cross(s, off); }
      }
      chase(dt, me, off, m); smash(dt, me, off, m); haul(dt, me, off, m); fly(dt, me, off, m); if (M.in || M.up) ride(dt);
      wail(); if (siren) siren.g.gain.setTargetAtTime(M.in && M.in.shut ? .02 : .16 * clamp(1 - M.near / 130, .06, 1), A.currentTime, .15); if (M.heli) { chop(); if (rotor) rotor.g.gain.setTargetAtTime(M.in ? .05 : .2 * clamp(70 / Math.max(30, M.heli.d), .1, 1), A.currentTime, .25); }
      const t = M.truck && M.truck.open ? M.truck : null, d = t ? Math.round(Math.abs(t.p - me) * m) : 0; MODES.strip(M.in ? [] : [[STARS(), 'WANTED', '#ffd27a']].concat(t ? [[d + ' m', t.p > me ? 'TRUCK' : 'TRUCK BEHIND', '#39ff88'], [clock(Math.max(0, t.left)), 'IT LEAVES IN', t.left < 15 ? '#ff7a6a' : '']] : [[clock(time), 'ON THE RUN']], [[Math.ceil(M.hp) + '%', 'CAR', M.hp < 35 ? '#ff7a6a' : ''], [Math.round(M.bust * 100) + '%', 'BUSTED', M.bust > .5 ? '#ff7a6a' : '']]));
      if (!M.in && (M.bust >= 1 || M.hp <= 0)) { M.busted = true; M.wrecked = M.hp <= 0; MODES.finish(); }
    },
    end() { document.body.classList.remove('chase', 'esc', 'ring'); hush(); clear(); glare(true); T.keep(-1); T.stop(null); T.close(); M = null; },
    shots: ['air', 'side', 'air', 'air'],                                    // for the replay: never a camera where the truck drives
    hud: () => ' ', sub: () => M ? `${'★'.repeat(M.stars)}  ·  ${clock(time)} on the run` : '',
    info: () => ({ won: M.free, escaped: M.free, level: M.top }), extras: () => cops.map((c) => c.g).concat(M && M.heli ? [heli.g] : [], M && M.truck ? [truck.g] : [], blocks.flatMap((B) => B.cars.map((c) => c.g))),
    pay() {
      hush(); CO.card.style.display = 'none'; const t = Math.round(time); M.record = t > st.best; if (M.record) st.best = t; st.top = Math.max(st.top, M.top); if (!M.free) { save('apex-chase', JSON.stringify(st)); return Math.min(400, 60 + M.top * 45 + Math.round(t * .8)); }
      st.escapes++; st.level = Math.max(st.level, M.top); if (M.top >= TOP) { M.ten = !st.tens; st.tens++; st.tenAt = st.tenAt || Date.now(); } save('apex-chase', JSON.stringify(st)); if (window.BADGE) BADGE.draw(); return 650 + Math.max(0, M.top - 4) * 150 + M.smashed * 20 + Math.round(M.hp);
    },
    result() {
      const calls = strips.filter((s) => s.done).length;
      return { badge: M.free ? M.top >= TOP ? 'TEN STARS' : 'FREE' : M.wrecked ? 'WRECKED' : 'BUSTED', title: M.free ? 'You got away' : M.wrecked ? 'Your car gave up' : 'They got you', sub: M.free ? M.top >= TOP ? M.ten ? 'The Ten Star badge is yours. It stays on your profile' : `Ten stars and away, for the ${st.tens}. time` : `The truck took you out at ${M.top} stars` : M.wrecked ? 'Dodge the red mark, and aim for the striped barriers' : 'Keep your speed up: they only catch slow cars', line: M.free ? `Escaped the police at ${M.top} stars in the back of a truck` : `Lasted ${clock(time)} at ${M.top} stars`,
        rows: [['·', 'Time on the run', clock(time)], ['·', 'Checkpoints smashed', M.smashed]].concat(calls ? [['·', 'Dispatcher calls read right', `${calls - M.spiked} of ${calls}`]] : [], [['·', 'Near misses', M.passes], ['·', 'Escapes so far', st.escapes]]) };
    },
  };
  // ------------------------------------------------------------------ the same chase seen from a police car (duo.js): the runner's phone decides, this one shows it
  /** r: { p, off, stars, hp, bust, inside, cops, truck, heli }, all from the runner. */
  function guest(dt, r) {
    const m = T.m1(), me = T.fr(), off = T.side(), near = (o, p, u) => { o.p += u * dt / m; const e = p - o.p; o.p += Math.abs(e) * m > 25 ? e : e * Math.min(1, dt * 5); }; T.roll(dt, { near() {}, crash() {} }); Object.assign(M, { stars: r.stars, hp: r.hp, bust: r.bust, near: Math.hypot((r.p - me) * m, r.off - off) });
    while (cops.length > r.cops.length) back(cops.pop()); r.cops.forEach((a, k) => { const c = cops[k] || (cops[k] = fresh(k, a.p)); c.v = a.v; near(c, a.p + a.v * r.age / m, a.v); c.off += (a.off - c.off) * Math.min(1, dt * 6); c.yaw = 0; place(c); for (const w of c.ws) w.rotation.x += c.v * dt / (w.userData.r || .36); });
    if (r.heli && !M.heli) rise(); fly(dt, r.p, r.off, m); smash(dt, me, off, m, r.p, r.off); glare(); const g = r.truck; let t = M.truck;
    if (!g) { if (t) { S.remove(truck.g); M.truck = null; } } else {
      if (!t) { if (!truck) truck = KIT.truck(); S.add(truck.g); truck.set(1); truck.beam.visible = true; t = M.truck = { p: g.p, off: T.LANES[LANE], v: g.v, open: true, k: 1, left: g.left }; MODES.say('Their truck is here', '', '#ffd27a', 3000); }
      t.v = g.v; t.open = g.open; t.left = g.left; near(t, g.p + g.v * r.age / m, g.v); if (!t.open || r.inside > 1) { t.k = Math.max(0, t.k - dt / 1.1); truck.set(t.k); truck.beam.visible = false; } seat(); solid(t, (me - t.p) * m, off - t.off, t.k > .5 ? -RAMP - 2 : -2.3);
    }
    wail(); if (siren) siren.g.gain.setTargetAtTime(.1, A.currentTime, .15); if (M.heli) { chop(); if (rotor) rotor.g.gain.setTargetAtTime(.2 * clamp(70 / Math.max(30, Math.abs(r.p - me) * m), .1, 1), A.currentTime, .25); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) for (const s of [siren, rotor]) if (s) s.g.gain.value = 0; });
  /** Everything the chase will need is made before it starts, a little per frame, so nothing stalls when a star goes up. */
  let ready = false, lining = false;
  const start = () => !MODES.busy() && warm(() => COVER.start('Police Chase', () => MODES.start(DEF)), true);
  /** loud: from the Events page, with a note on the screen. Otherwise in the lobby of a match, up to the moment the race starts. */
  function warm(then, loud) {
    if (lining) return false; if (ready) return then(); lining = true; try { audio(); } catch (e) {} const jobs = Array.from({ length: 11 }, () => () => { made1.push(patrol()); }), made1 = [], still = loud ? MODES.waiting() : null, w = loud ? COVER.wait('Police Chase') : null;
    jobs.push(...NIGHTCITY.jobs(), beat, ...GUN.recordings().map((k) => () => GUN.make(k)), () => { truck = truck || KIT.truck(); }, () => { if (!heli) { heli = KIT.heli(); guns = GUN.system(S); S.remove(guns.root); } if (!turrets.length) turrets.push(CHOPPER.turret(), CHOPPER.turret()); }, () => { const g = [KIT.barrier(), truck.g, heli.g, heli.cone, heli.pool, heli.ring, guns.root]; g.forEach((o) => S.add(o)); try { R.compile(S, cam); for (const o of g) o.traverse((q) => { if (q.material && q.material.map) R.initTexture(q.material.map); }); } catch (e) {} g.forEach((o) => S.remove(o)); });
    const n = jobs.length, tidy = () => { made1.splice(0).forEach(back); lining = false; }; (function next() {
      if (loud ? w.off || !still() : run) { if (loud && !w.off) COVER.drop(); return tidy(); } if (!jobs.length) { tidy(); ready = true; then(); return; }
      if (loud) w.bar(.06 + (1 - jobs.length / n) * .6, 'The police are getting ready'); const till = performance.now() + 60; do jobs.shift()(); while (jobs.length && performance.now() < till); made1.forEach((c) => { c.g.visible = false; }); requestAnimationFrame(next);
    })(); return true;
  }
  MODES.extra.push(() => ['Police Chase', '', st.escapes ? `${st.escapes} ESCAPE${st.escapes > 1 ? 'S' : ''}  |  LONGEST ${clock(st.best)}` : 'NIGHT CITY  |  ★ TO TEN ★', start]);
  window.police = { HEAT, start, warm, DEF, uniform, lamps, patrol, retire: back, lay, hurt, thud, guest, hush, clock, FL, dismiss() { cops.forEach(back); cops = []; }, get state() { return M; }, get cops() { return cops; }, get strips() { return strips; }, get blocks() { return blocks; }, get truck() { return truck; }, get heli() { return heli; }, st, star, ringUp, block, TRUE_, LIE };
})();
