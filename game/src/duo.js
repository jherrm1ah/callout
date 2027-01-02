// Police Chase with friends: one runs, the others drive the police cars. The runner has to stay free until the truck
// comes and drive up its ramp; the police have to stop them first. Next time it is somebody else's turn to run.
// The runner's phone decides everything (police.js: the stars, the other patrol cars, the traffic, the helicopter, the
// checkpoints, the truck, the damage) and sends it along with its position; the police phones show it (police.guest).
// The police ram, block the road, and ring the runner about a spike strip: they pick the side and whether to lie about it.
// Exposes window.duo {start(list, match), mine(d), theirs(id, d), heard(id, d), over(free), left(id), warm, runs(id), slot(id), state}. match.js calls it.
(() => {
  if (!window.police || !window.privateMatch || !window.MODES || !MODES.lend || !window.CHASEKIT) return;
  const PO = window.police, T = highway.kit, CO = window.callout, SO = PO.DEF, clamp = (n, a, b) => Math.max(a, Math.min(b, n)), num = (n, a, b) => clamp(+n || 0, a, b);
  const WHEN = [0, 0, 18, 40, 60, 95, 130, 165, 200, 235, 270], WAIT = 20, LEAD = 34;           // the second each star comes, seconds between two spike strips, metres the runner starts ahead
  const AHEAD = 720;                                               // metres to the truck when it rings
  let G = null, M = null;
  const send = (k, d) => privateMatch.send({ t: 'e', d: Object.assign({ k }, d) }), foe = (id) => G && G.foes.find((f) => f.id === id), here = (f) => { const n = M.net.get(f.id); return !!n && !n.gone; }, prey = () => foe(G.who);
  const css = document.createElement('style'); css.textContent = 'body.duo #pmx,body.duo #hPos,body.duoEnd #m{display:none!important}body.duo #coCall{background:#1c4fd6e0;border-color:#8fb0ff}'; document.head.appendChild(css);
  const callB = document.getElementById('coCall'), label = callB && callB.textContent;

  // ------------------------------------------------------------------ cars: two solid boxes, the one behind gives way
  /** Keeps my car out of car o. Returns how hard they touch: 0 not at all, up to 1. */
  function bump(o) {
    const m = T.m1(), dl = (T.fr() - o.p) * m, dw = T.side() - o.off, i = wrap(idx); if (Math.abs(dl) > 4.55 || Math.abs(dw) > 1.95) return 0; const rush = Math.abs(v - o.v);
    if (Math.abs(dw) > 1.15) { const s = (Math.sign(dw) || 1) * (1.95 - Math.abs(dw)) * .5; x += D[i].z * s; z -= D[i].x * s; } else if (dl < 0) { const s = Math.min(1.2, 4.55 + dl); x -= D[i].x * s; z -= D[i].z * s; if (v > o.v) v = Math.max(0, o.v); }
    carT = performance.now(); return clamp(.2 + rush / 14, .2, 1);
  }
  function jump(p, o, w) { prog = Math.round(p); idx = wrap(L0 + prog); x = P[idx].x + D[idx].z * o; z = P[idx].z - D[idx].x * o; h = va = Math.atan2(D[idx].x, D[idx].z); v = w; first = true; }

  // ------------------------------------------------------------------ the runner
  function run1(dt) {
    const s = PO.state; s.mates = G.foes.filter(here).map((f) => f.b); s.extra = s.mates; if (G.told < 1 && time > 3.4) { G.told = 1; MODES.say('The truck comes at four stars', `${G.foes.map((f) => f.name).join(' and ')} will try to stop you`, '#fff', 3200); }
    for (const f of G.foes) { f.cool -= dt; if (!s.in && here(f)) bump(f.b); } G.cd -= dt; SO.tick(dt);
  }
  function rammed(f, w) {
    const s = PO.state; if (!run || done || !s || s.in || s.busted || f.cool > 0 || Math.abs(T.fr() - f.b.p) * T.m1() > 18) return; f.cool = 1.8;
    PO.hurt(2 + 8 * w); s.bust += .05 + .09 * w; v *= 1 - .05 * w; h += (Math.random() - .5) * .07 * w; carT = performance.now(); shake = Math.max(shake, .3 + .4 * w); if (window.CRASH) CRASH.at((f.b.p - T.fr()) * T.m1(), f.b.off - T.side(), .2 + .45 * w, 0xe8ebef); PO.thud(.5 + .5 * w); MODES.say(`${f.name} rammed you`, '', '#ff7a6a', 900);
  }
  /** A friend in a police car put spikes on the road, and rings about them in a moment. */
  function spikes(f, d) {
    const s = PO.state, m = T.m1(), L = PO.strips; if (!run || done || !s || s.in || G.cd > 0 || L.some((q) => !q.done)) return; G.cd = WAIT * .6; const side = d.s > 0 ? 1 : -1, lie = !!d.l;
    let p = T.fr() + Math.max(420, v * 9.5) / m; if (s.truck && s.truck.open && Math.abs(p - s.truck.p) * m < 110) p = s.truck.p + 190 / m; for (const B of PO.blocks) if (Math.abs(B.p - p) * m < 45) p = B.p + 90 / m;
    if (L.length > 4) S.remove(L.shift().g); L.push(PO.lay(p, side, lie, f.name)); send('sl', { p: +p.toFixed(2), s: side, l: lie ? 1 : 0 });
  }

  // ------------------------------------------------------------------ the police
  function hunt(dt) {
    const f = prey(), r = G.r; if (!f || !r) return; const b = f.b, m = T.m1(); r.age = Math.min(.5, (performance.now() - r.t) / 1000); r.p = b.p; r.off = b.off; PO.state.extra = G.lit; PO.guest(dt, r);
    const gap = (b.p - T.fr()) * m; G.gap = gap; G.cd -= dt; G.cool -= dt;
    if (G.told < 1 && time > .5) { G.told = 1; MODES.say(`Stop ${f.name}`, 'Ram them. Box them in. Keep them off the truck', '#fff', 3200); } if (G.told < 2 && time > 9) { G.told = 2; MODES.say('You have spike strips', `Tap ${label} and choose the truth or a lie`, '#fff', 3200); }
    if (r.stars > G.stars) { G.stars = r.stars; MODES.say('★'.repeat(r.stars), ['', '', 'Another patrol car', 'The helicopter is up', 'Checkpoints, and their truck is coming', 'Every unit in the city', 'The helicopter goes lower', 'Your checkpoints open fire', 'More units', 'No way through', 'Ten stars: do not let them go'][r.stars], '#ffd27a', 2400); }
    if (!r.inside) {
      for (const o of G.foes) if (here(o)) { const w = bump(o.b); if (w && o === f && G.cool <= 0 && time > 2) { G.cool = 2.2; v *= .95; send('ram', { w: +w.toFixed(2) }); shake = Math.max(shake, .25 + .3 * w); if (window.CRASH) CRASH.at((o.b.p - T.fr()) * T.m1(), o.b.off - T.side(), .2 + .45 * w); PO.thud(.4 + .5 * w); MODES.say(w > .5 ? 'Good hit' : 'Contact', '', '#ffd23a', 700); } }
      // A police car that has fallen back is helped along, so a chase stays a chase whatever the two cars are.
      if (K.up && gap > 14 && v > 8) { const i = wrap(idx), bend = 1 - Math.min((1 - D[i].dot(D[wrap(i + Math.round(130 / m))])) * .7, .32), to = Math.min(95, Math.max(40, b.v + clamp(gap * .1, 3, 15))) * bend; if (v < to) v = Math.min(to, v + (gap > 60 ? 12 : 6) * dt); }
      G.lost = gap > 420 || gap < -260 ? G.lost + dt : 0; if (G.lost > 2.5) { G.lost = 0; jump(b.p - 120 / m, 4, Math.max(20, b.v)); MODES.say('Another unit takes over', '', '#ffd23a', 1800); }
    } else for (const o of G.foes) if (o !== f && here(o)) bump(o.b);
    const t = r.truck && r.truck.open ? r.truck : null, far = Math.round(Math.abs(gap)); MODES.strip([['★'.repeat(r.stars) + '☆'.repeat(Math.max(0, 5 - r.stars)), 'WANTED', '#ffd27a'], [far + ' m', gap > 0 ? f.name : f.name + ' BEHIND', far < 25 ? '#ffd23a' : '']].concat(t ? [[PO.clock(Math.max(0, t.left)), 'TRUCK LEAVES IN', '#ffd27a']] : [[PO.clock(time), 'ON THE RUN']], [[Math.ceil(r.hp) + '%', 'THEIR CAR', r.hp < 35 ? '#4dff88' : ''], [Math.round(r.bust * 100) + '%', 'BUSTED', r.bust > .5 ? '#4dff88' : '']]));
  }
  // The call button rings the runner. Two questions, two big buttons each: which side, and is it the truth?
  const shut = () => { if (G && G.ask) { G.ask = 0; CO.card.style.display = 'none'; } };
  const canRing = () => !!G && !G.run && run && !done && count <= 0 && G.cd <= 0 && !G.ask && !!G.r && !G.r.inside && here(prey());
  function question(line, a, b, f) {
    CO.showCard('', `${CO.who({ rival: prey().name }, 'Spike strip')}<div class="ln">${line}</div><div class="ch"><button data-n="0">${a}</button><button data-n="1">${b}</button></div>`, 9); G.ask = f;
    CO.card.querySelectorAll('[data-n]').forEach((e) => { e.onpointerdown = (q) => { q.stopPropagation(); q.preventDefault(); pick(+e.dataset.n); }; });
  }
  function pick(n) { if (G && G.ask) G.ask(n); }
  const ring = () => question('Which side do the spikes go on?', '1 · Left', '2 · Right', (s) => question(`They are on the <b>${s ? 'right' : 'left'}</b>. What do you tell ${CO.esc(prey().name)}?`, '1 · The truth', '2 · A lie', (l) => { shut(); G.cd = WAIT; send('sp', { s: s ? -1 : 1, l }); MODES.say(l ? 'You lied to them' : 'You told them the truth', 'Your call is on its way', '#ffd23a', 1500); }));
  addEventListener('keydown', (e) => { if (!G || G.run || e.repeat) return; if (G.ask && (e.key === '1' || e.key === '2')) pick(+e.key - 1); else if ((e.key === 'f' || e.key === 'F') && canRing()) ring(); });

  // ------------------------------------------------------------------ over the match
  function mine(d) {
    if (!G || !G.run || !PO.state) return; const s = PO.state, t = s.truck, r2 = (n) => +n.toFixed(2);
    d.c = [s.stars, r2(s.hp), r2(s.bust), s.in ? s.in.t > .95 ? 2 : 1 : s.up ? 1 : 0, r2(window.STUNT ? STUNT.lift() : 0), s.heli ? 1 : 0, PO.cops.map((c) => [r2(c.p), r2(c.off), r2(c.v)]), t ? [r2(t.p), r2(t.v), t.open ? 1 : 0, r2(Math.max(0, t.left))] : 0]; if (G.n++ % 4 === 0) d.t = T.report();
  }
  function theirs(id, d) {
    if (!G || G.run || id !== G.who) return; if (Array.isArray(d.t)) T.hear(d.t.slice(0, 46)); const c = d.c; if (!Array.isArray(c)) return; const t = c[7];
    G.r = Object.assign(G.r || {}, { t: performance.now(), stars: num(c[0], 1, 10) | 0, hp: num(c[1], 0, 100), bust: num(c[2], 0, 1), inside: num(c[3], 0, 2), lift: num(c[4], 0, 3), heli: !!c[5], cops: (Array.isArray(c[6]) ? c[6] : []).slice(0, 5).map((a) => ({ p: +a[0] || 0, off: num(a[1], -20, 20), v: num(a[2], 0, 120) })), truck: Array.isArray(t) ? { p: +t[0] || 0, v: num(t[1], 0, 120), open: !!t[2], left: num(t[3], 0, 200) } : null });
  }
  function heard(id, d) {
    const f = foe(id); if (!f) return;
    if (G.run) { if (d.k === 'ram') rammed(f, num(d.w, 0, 1)); else if (d.k === 'sp') spikes(f, d); return; }
    if (id !== G.who || !run || done) return; const n = f.name;
    if (d.k === 'sl') { if (Number.isFinite(d.p)) { const L = PO.strips; if (L.length > 4) S.remove(L.shift().g); L.push(PO.lay(d.p, d.s > 0 ? 1 : -1, !!d.l, '')); } }
    else if (d.k === 'bl') { if (Number.isFinite(d.p) && PO.blocks.length < 4) PO.block(d.p, num(d.a, 0, 4) | 0, num(d.b, 0, 4) | 0); }
    else if (d.k === 'sr') { if (d.hit) MODES.say(d.lie ? `${n} believed you` : `${n} thought you lied`, 'Tyres hit', '#4dff88', 2200); else MODES.say(d.lie ? `${n} saw through it` : `${n} trusted you`, 'They took the safe side', '#ffd27a', 2000); }
  }
  /** The runner is done, one way or the other: stop here too. */
  function over(free, quit) { if (!G || G.run || G.end) return; G.end = true; shut(); G.free = free; G.quit = !!quit; MODES.say(quit ? `${quit} gave up` : free ? 'They got away' : 'You got them', free ? 'The truck took them out' : '', free ? '#ff7a6a' : '#4dff88', 3200); if (run && !done) MODES.finish(); }
  function left(id) { const f = foe(id); if (!f) return; if (id === G.who) over(false, f.name); else if (run && !done) MODES.say(`${f.name} left`, '', '#fff', 1800); }

  // ------------------------------------------------------------------ dressed for it
  function dress() {
    G.lit = []; for (const f of G.foes) if (f.id !== G.who) { f.suit = PO.uniform(f.b); G.lit.push(f.b); }
    if (!G.run) { G.unit = PO.patrol(); G.unit.g.rotation.order = 'YXZ'; G.lit.push(G.unit); }
  }
  function undress() { for (const f of G.foes) if (f.suit) { f.suit.off(); f.suit = null; } if (G.unit) { PO.retire(G.unit); G.unit = null; } car.visible = true; }
  const rain0 = rainTick; rainTick = function (dt) {
    const r = rain0.apply(this, arguments); if (!G) return r; G.foes.forEach((f, k) => { if (f.suit) PO.lamps(f.suit.bar, k + 1); });
    if (!G.run && G.r && G.r.inside) { const f = prey(); f.b.g.position.y = P[wrap(L0 + f.b.p)].y + .02 + G.r.lift; if (G.r.inside > 1) f.b.g.visible = false; }      // up on the truck
    if (G.unit) {                                                           // the player's own car is a patrol car, seen from outside
      const u = G.unit, on = !garage && !inside; u.g.visible = on; car.visible = !on; if (on) { u.g.position.copy(car.position); u.g.rotation.copy(car.rotation); PO.lamps(u.bar, 0); if (run) for (const w of u.ws) { w.rotation.order = 'YXZ'; w.rotation.x += v * dt / (w.userData.r || .36); if (w.position.z > 0) w.rotation.y = steer * .42; } }
    } return r;
  };

  const DEF = Object.assign({}, SO, {
    id: 'duo', extras: null, shots: null,
    begin() { SO.begin(); document.body.classList.add('duo'); CO.still = true; dress(); if (!G.run) { CO.caller = { can: canRing, go: ring }; if (callB) callB.textContent = `Call ${prey() ? prey().name : 'them'}`; } },
    reset() { document.body.classList.remove('duoEnd'); SO.reset(); PO.dismiss(); Object.assign(G, { told: 0, stars: 1, cd: G.run ? 0 : 9, cool: 0, lost: 0, gap: 0, r: null, n: 0, end: false, ask: 0 }); const s = PO.state; if (G.run) Object.assign(s, { tell: (k, d) => send(k, d), when: WHEN, ahead: AHEAD, mates: [] }); else { s.cop = true; T.hear([]); } },
    tick(dt) { if (!G) return; if (G.ask && CO.card.style.display === 'none') G.ask = 0; if (G.run) run1(dt); else hunt(dt); },
    end() { undress(); CO.caller = null; if (callB) callB.textContent = label; document.body.classList.remove('duo', 'duoEnd'); CO.still = false; shut(); SO.end(); G = null; },
    sub: () => 'Police Chase with friends', result: null, info: () => ({ won: G.run ? !!PO.state.free : !G.free && !G.quit }),
    pay() { document.body.classList.add('duoEnd'); PO.hush(); CO.card.style.display = 'none'; const t = Math.round(time); return G.run ? PO.state.free ? 600 + Math.round(PO.state.hp) : Math.min(320, 60 + t) : G.free || G.quit ? 150 : 550; },
  });
  const voice0 = finishVoice; finishVoice = function () { if (!G) return voice0.apply(this, arguments); };          // nobody finished first or second here
  function start(list, match) { MODES.lend(null, true); M = match; G = { run: match.runner === match.id, who: match.runner, foes: list.map(([b, name, id]) => ({ b, name, id, suit: null, cool: 0 })), lit: [], unit: null }; MODES.lend(DEF); }
  /** Where a player lines up: the runner in front, the police behind them, left and right. */
  const slot = (id, ids, runner) => { const k = id === runner ? 0 : 1 + ids.filter((q) => q !== runner).indexOf(id), m = T.m1(); return { p: -Math.round((6 + (k ? LEAD + (k - 1) * 8 : 0)) / m), off: k % 2 ? 4 : k ? -4 : 0 }; };

  window.duo = { start, mine, theirs, heard, over, left, slot, warm: () => PO.warm(() => {}, false), runs: (id) => !!M && M.runner === id, get free() { return !!(G && PO.state && PO.state.free); }, get stars() { return G && PO.state ? G.run ? PO.state.top : G.stars : 1; }, get state() { return G; } };
})();
