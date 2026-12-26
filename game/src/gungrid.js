// Gun Race 20: twenty cars, two laps of the long Mesa, a gun on every roof. Real players first; rivals at their hardest take the
// places that are left. The shooting is gunrace.js. This file finds the grid on the server (server/match.js), carries the cars
// between the phones, and has the spots beside the road.
//   Each phone drives its own car and looks after its own armour. The host's phone also drives the rivals ('b0', 'b1', ...); when
//   its player gets home, pauses or leaves, the server names somebody else. Without a line the race is against rivals only.
//   A spot has one thing in it, and nobody knows what until they are on it: a repair kit, bullets or a gun for the roof. A small
//   card shows it, one tap takes it, and that spot is then empty for that car until the next lap. There is no Trunkbox here.
// Exposes window.GUNGRID {open, start, heard, lost, playing, state, SPOTS}.
(() => {
  const PM = window.privateMatch, GP = window.GRANDPRIX, GR = window.gunRace; if (!PM || !GP || !GR || !window.MODES || !GR.grid) return;
  const X = THREE, M = PM.state, MODE = 'gungrid', V = 600 + 1, CARS = 20, LAPS2 = 2, SEND = 120, PUSH = 84, W = ARMDATA.WEAPONS;      // V: only games with the same rules meet
  const MORE = [['DRAKE', 'razor', 0x1d4e89], ['SABLE', 'fiend', 0x111215], ['QUILL', 'kestrel', 0xe8ebef], ['ONYX', 'brute', 0x7a1f1f]], extra = [];
  const BOTS = ['MERCER', 'BRANDT', 'COLE', 'HARLOW', 'ROURKE', ...GP.names, ...MORE.map((e) => e[0])], TRACK = Object.assign({}, GP.TRACK, { cars: CARS });
  const PAY = [990, 900, 820, 750, 690, 640, 590, 550, 510, 470, 440, 410, 380, 350, 320, 300, 280, 260, 240, 220];
  const looks = new Map(); let L = null, job = null, lan = false;             // L: the race; job: while the grid fills up
  const r2 = (n) => Math.round(n * 100) / 100, per = () => len / N, END = () => LAPS2 * N, esc = PM.esc, rnd = (n) => Math.random() * n | 0;

  // ------------------------------------------------------------------ the cars
  const pool = () => [...GP.cars, ...extra.map((e) => e[0])], base = (n) => [...GP.EXTRA, ...MORE].find((e) => e[0] === n);
  let filling = null;
  /** The fourteen cars besides the five rivals, built a few a frame. Resolves when they are there. */
  function field(on) {
    if (extra.length === MORE.length) return Promise.resolve(); if (filling) return filling;
    return filling = new Promise((ok) => GP.field((k) => { on(k * .8); }, () => { (function next() { if (extra.length === MORE.length) { filling = null; return ok(); } extra.push(GP.body(MORE[extra.length])); on(.8 + extra.length * .05); requestAnimationFrame(next); })(); }));
  }
  const cars = () => { const E2 = GP.cars.map((b, i) => [b, GP.tags[i], GP.names[i]]).concat(extra.map(([b, e], i) => [b, e, MORE[i][0]])); return E2; };
  function dressUp(b, id, look) { const K2 = LOOKS.clean(look || { car: id }); b.look = look ? K2 : undefined; b.car = K2.car || id; b.worn = true; LOOKS.dress(b, b.car, K2); GR.regear(b); }
  /** Players' cars go back to being the rivals they were. */
  function undress() { const list = cars().filter(([b]) => b.worn); let five = ALL.slice(0, 5).some((b) => b.worn); (function next() { if (L || MODES.on) return setTimeout(next, 1500); const q = list.shift(); if (q) { const [n, id, hex] = base(q[2]); q[0].worn = false; delete q[0].look; q[0].car = id; LOOKS.dress(q[0], id, LOOKS.clean({ car: id, Paint: LOOKS.CUSTOM, hex, plate: n })); return setTimeout(next, 60); } if (five) { five = false; ALL.slice(0, 5).forEach((b) => { b.worn = false; delete b.car; delete b.look; }); window.reskinBots(); } })(); }

  // ------------------------------------------------------------------ the spots beside the road
  const AT = [.07, .15, .23, .31, .385, .49, .57, .645, .77, .84, .91, .975], LONG = 13, SPOTS = AT.map((u, k) => ({ u, k, side: k % 2 ? -1 : 1 }));
  const LOOT = [['repair', 30], ['ammo', 22], ['hammer', 10], ['cutter', 10], ['hornets', 9], ['breaker', 8], ['needle', 6], ['furnace', 5]], SUM = LOOT.reduce((a, q) => a + q[1], 0);
  /** What a car finds: never the gun it has already. */
  function roll(f) { for (;;) { let n = Math.random() * SUM; const k = LOOT.find((q) => (n -= q[1]) < 0)[0]; if (k !== f.rig.arm.id && !(f.b && (k === 'furnace' || k === 'breaker'))) return k; } }
  const WHAT = (k) => k === 'repair' ? ['Repair kit', '+60 armour'] : k === 'ammo' ? ['Bullets', 'Fills your gun'] : [ARMDATA.weapon(k).name, ARMDATA.weapon(k).what];
  const PIC = (k) => { const i = W.findIndex((w) => w.id === k); if (i >= 0) return `<i style="background:url(${PICS.arms}) ${(i % 4) / 3 * 100}% ${Math.floor(i / 4) * 100}% / 400% 200%"></i>`; return `<i><svg viewBox="0 0 24 24">${k === 'repair' ? '<path fill="#1f9a4d" d="M3 7h18v13H3zM8 4h8v3H8z"/><path fill="#fff" d="M10.6 9.5h2.8v2.6H16v2.8h-2.6v2.6h-2.8v-2.6H8v-2.8h2.6z"/>' : '<path fill="#d8a546" d="M4 10h3.6v10H4zM10.2 10h3.6v10h-3.6zM16.4 10H20v10h-3.6z"/><path fill="#b06a35" d="M4 9c0-3 1-5 1.800-5S7.600 6 7.600 9zM10.200 9c0-3 1-5 1.800-5s1.800 2 1.800 5zM16.400 9c0-3 1-5 1.800-5S20 6 20 9z"/>'}</svg></i>`; };
  const css = document.createElement('style'); css.textContent = `#ggc{position:absolute;left:max(calc(50% - 165px),calc(178px + var(--l)));bottom:calc(20px + var(--b));z-index:6;display:none;align-items:center;gap:9px;padding:4px 5px 4px 8px;border-radius:2px;background:rgba(var(--cr),var(--ca));border:1px solid var(--cl);color:var(--ct);text-align:left;font-family:inherit;pointer-events:auto;touch-action:none;margin:0}
#ggc i{display:block;width:54px;height:38px}#ggc svg{display:block;height:34px;margin:2px auto}#ggc b{display:block;font-size:13.5px;font-weight:900;line-height:1.15;white-space:nowrap}#ggc small{display:block;position:static;max-width:none;margin:0;font-size:10.5px;opacity:.8;white-space:nowrap}#ggc em{font-style:normal;font-weight:900;font-size:13px;background:var(--ac);color:#121314;border-radius:2px;padding:10px 13px}
.ggl{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}.ggl span{font-size:11.5px;font-weight:700;padding:4px 9px;border-radius:7px;background:#ffffff14}.ggl .y{background:#fff;color:#121314}.ggn{font-size:26px;font-weight:900;font-style:italic}`; document.head.appendChild(css);
  const card = document.createElement('button'); card.id = 'ggc'; $('stage').appendChild(card); card.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); take(); };
  addEventListener('keydown', (e) => { if (L && run && (e.key === 't' || e.key === 'T')) take(); });
  let kit = null;
  /** The bays painted at the edge of the road, each with a crate nobody can see into. */
  function build() {
    const g = new X.Group(), cv = document.createElement('canvas'); cv.width = cv.height = 128; const q = cv.getContext('2d'); q.fillStyle = '#14171a'; q.fillRect(0, 0, 128, 128); q.strokeStyle = '#ffd23a'; q.lineWidth = 9; q.strokeRect(6, 6, 116, 116); q.fillStyle = '#ffd23a'; q.font = '900 92px sans-serif'; q.textAlign = 'center'; q.fillText('?', 64, 97);
    const cm = new X.MeshStandardMaterial({ map: new X.CanvasTexture(cv), roughness: .5, metalness: .2, emissive: 0xffffff, emissiveIntensity: .35 }); cm.emissiveMap = cm.map; const box = new X.BoxGeometry(1.5, 1.5, 1.5), line2 = new X.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: .92 }), pad = new X.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: .16, depthWrite: false }), beam2 = new X.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: .2, depthWrite: false, side: X.DoubleSide }), tube = new X.CylinderGeometry(.5, .5, 14, 10, 1, true).translate(0, 7, 0);
    for (const s of SPOTS) {
      s.p = s.u * N; s.o = s.side * (HW - 2.3); const i = wrap(L0 + s.p), a = Math.atan2(D[i].x, D[i].z), c = new X.Group(), up = new X.Mesh(box, cm);
      // Follows the bend and the slope: one short strip for every few metres.
      const step = 2, n = Math.round(LONG * 2 / step); for (let j = 0; j < n; j++) { const at = s.p + (-LONG + (j + .5) * step) / per(), one = (w, off, m, y) => { const o = new X.Mesh(plane, m); o.scale.set(w, 1, step * 1.02); pose(o, L0 + at, s.o + off); o.position.y += y; g.add(o); }; one(4.2, 0, pad, .03); one(.16, 2.1, line2, .045); one(.16, -2.1, line2, .045); if (!j || j === n - 1) { const o = new X.Mesh(plane, line2); o.scale.set(4.2, 1, .2); pose(o, L0 + s.p + (j ? LONG : -LONG) / per(), s.o); o.position.y += .045; g.add(o); } }
      c.position.set(P[i].x + D[i].z * s.side * (HW + 1.5), P[i].y, P[i].z - D[i].x * s.side * (HW + 1.5)); c.rotation.y = a; up.position.y = 1.7; c.add(up, new X.Mesh(tube, beam2)); g.add(c); s.up = up; s.g = c; s.open = 0; s.what = null;
    }
    S.add(g); return g;
  }
  const plane = new X.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const gapTo = (s, p) => { const d = ((s.p - p) % N + N * 1.5) % N - N / 2; return d * per(); }, lapOf = (p) => Math.floor(p / N), inside2 = (s, p, o) => Math.abs(gapTo(s, p)) < LONG && Math.abs(o - s.o) < 2.9;
  const myOff = () => { const i = wrap(idx); return (x - P[i].x) * D[i].z - (z - P[i].z) * D[i].x; };
  let offer = null;                                                                 // {s, k, t}: what the card shows, and for how much longer
  function take() { const f = L && GR.state && GR.state.me; if (!offer || !f || f.dead || done) return; const { s, k } = offer; offer = null; s.open = lapOf(prog) + 1; s.what = null; GR.supply(f, k); GUN.own(k === 'repair' ? 'clamp' : 'load', .7); GR.msg(WHAT(k)[0].toUpperCase(), k === 'repair' ? `Armour ${Math.round(f.hp)}%` : k === 'ammo' ? 'Your gun is full' : 'On your roof, fully loaded', '#ffd23a'); show2(); }
  let shown = ''; function show2() { const k = offer ? offer.k : ''; if (k === shown) return; shown = k; if (k) { const [n, t] = WHAT(k); card.innerHTML = `${PIC(k)}<span><b>${n}</b><small>${t}</small></span><em>${typeof touch !== 'undefined' && touch ? 'PICK' : 'PICK  ' + CONTROLS.label('reload')}</em>`; } card.style.display = k ? 'flex' : 'none'; }
  function spots(dt) {
    const G = GR.state, me = G.me, lap = lapOf(prog), off = myOff(); let on = null;
    for (const s of SPOTS) { const full = s.open <= lap; s.up.rotation.y += dt * 1.4; if (s.g.visible !== full) s.g.visible = full; if (full && !me.dead && inside2(s, prog, off)) on = s; }
    if (on) { if (!on.what || on.what === me.rig.arm.id) on.what = roll(me); if (!offer || offer.s !== on) GUN.own('ratchet', .5); offer = { s: on, k: on.what, t: 2.6 }; } else if (offer && ((offer.t -= dt) <= 0 || me.dead)) offer = null; show2();
    for (const f of G.foes) if (f.b.bot && !f.b.afar && !f.dead && f.b.p > 0) for (const s of SPOTS) if (inside2(s, f.b.p, f.b.off)) { const t = f.took || (f.took = {}), n = lapOf(f.b.p) + 1; if (t[s.k] === n) continue; t[s.k] = n; let k = roll(f); if (f.hp < 55) k = 'repair'; else if (k === 'ammo' && f.rds > 110) continue; GR.supply(f, k); }
  }
  /** A rival goes for a spot when it needs one. */
  function want(f) { if (f.hp > 60 && f.rds > 45 && !(f.rig.arm.id === 'rattler' && f.b.p > N * .1)) return null; for (const s of SPOTS) { const d = gapTo(s, f.b.p); if (d > 0 && d < 95 && (f.took || {})[s.k] !== lapOf(f.b.p) + 1) return s.o; } return null; }

  // ------------------------------------------------------------------ the race
  /** How many other players are still on the road. */
  const real = () => L ? L.foes.filter((f) => f.b.human && !f.gone && !f.b.home).length : 0;
  /** seats: who is on the grid ([] or null: only this player); at: when it starts, on this phone's clock. */
  function start(seats, info, at) {
    seats = seats && seats.length ? seats : [null]; const me = seats.length > 1 ? M.id : null, others = seats.map((id, i) => ({ id, i, c: (info || [])[i] || ['RIFTBORN', 'concept'] })).filter((q) => q.id && q.id !== me), nb = CARS - 1 - others.length;
    L = { me: me || 'me', net: !!me, host: !me || !!M.room && M.room.host === M.id, at, others, nb, seat: Math.max(0, seats.indexOf(me)), foes: [], home: 0, sent: 0, hits: new Map(), hitT: 0, quiet: performance.now(), asked: 0, passed: -1e9 };
    const early = new Map(looks); looks.clear(); if (!MODES.start(DEF)) { L = null; return false; } if (at) setTimeout(() => { if (L) { say({ k: 'look', ...LOOKS.look() }); others.forEach((q, i) => setTimeout(() => { const f = L && L.foes.find((e) => e.key === q.id); if (f && !f.b.worn) dressUp(f.b, q.c[1], early.has(q.id) ? LOOKS.clean(early.get(q.id)) : undefined); }, 1800 + i * 90)); } }, 60); return true;
  }
  const say = (d) => { if (L && L.net) PM.send({ t: 'e', d }); };
  const link = {
    get me() { return L.me; },
    hit(to, n, by) { const k = (by || '') + '>' + to; L.hits.set(k, (L.hits.get(k) || 0) + n); },
    ko(who, by) { if (L.net && !/^b\d/.test(by)) say({ k: 'gw', to: by, who }); },
    want,
    /** Rivals never ease off, and the first five want to be in front of the best player, not behind. PUSH is the fastest they get: a standard car with nitro is quicker. */
    pace(b) { let best = done ? -1e9 : prog; for (const f of L.foes) if (f.b.human && !f.gone && !f.b.home) best = Math.max(best, f.b.p); const back = (best - b.p) * per(), room = (b.bot - 6) * 6; return back > room ? Math.max(0, Math.min(PUSH - b.top * LEVEL.hard().pace, (back - room) * .3)) : 0; },
  };
  function lead() { if (!L) return; for (const f of L.foes) { const was = f.b.afar; f.b.afar = f.b.human || !L.host || !!f.b.home; if (!was && f.b.afar && f.b.bot) f.b.st = { p: f.b.p, o: f.b.off || 0, v: Math.abs(f.b.v || 0), t: performance.now() }; if (was && !f.b.afar && GR.state) { const q = GR.state.foes.find((e) => e.b === f.b); if (q) { q.cap = Math.abs(f.b.v); if (q.dead) q.dead = 3; } f.b.rc = null; } } }
  const DEF = {
    id: MODE, name: 'Gun Race 20', laps: LAPS2, map: TRACK, quiet: true, noCalls: true, hardest: true, callAt: 999, bots: [], tops: [],
    join() {
      for (const [b, e, n] of cars()) { S.add(b.g); ALL.push(b); names.push(n); $('stage').appendChild(e); tags.push(e); }
      const at = (n) => names.indexOf(n); DEF.bots = [...L.others.map((q, i) => at(BOTS[BOTS.length - 1 - i])), ...BOTS.slice(0, L.nb).map(at)]; DEF.tops = [...L.others.map(() => 50), ...BOTS.slice(0, L.nb).map((_, j) => 53 + j * .5)];
    },
    begin() { L.foes = L.others.map((q, i) => { const b = ALL[i]; names[i] = q.c[0]; Object.assign(b, { human: true, bot: null, car: q.c[1], home: false, st: null }); return { key: q.id, name: q.c[0], b }; }).concat(BOTS.slice(0, L.nb).map((n, j) => { const b = ALL[L.others.length + j]; Object.assign(b, { human: false, bot: j + 1, home: false, st: null }); return { key: 'b' + j, name: n, b }; })); lead(); kit = kit || build(); try { tm = 0; wx = 0; setTime(); } catch (e) {} },
    reset() {
      if (!L) return;
      // Rivals in front, players behind them.
      const put = (b, k) => { const [back, side] = slot(k); b.p = -back / per(); b.off = side; b.v = 0; pose(b.g, L0 + b.p, b.off); }; L.foes.forEach((f) => { put(f.b, f.b.human ? L.nb + L.others.find((q) => q.id === f.key).i : +f.key.slice(1)); }); const [back, side] = slot(L.nb + L.seat); prog = -Math.round(back / per()); idx = wrap(L0 + prog); x = P[idx].x + D[idx].z * side; z = P[idx].z - D[idx].x * side; h = va = Math.atan2(D[idx].x, D[idx].z);
      for (const s of SPOTS) { s.open = -1; s.what = null; } offer = null; show2(); GR.grid(L.foes.map((f) => [f.b, f.name, f.key]), link);
    },
    tick(dt) { if (!GR.state) return; spots(dt); for (const f of L.foes) if (f.b.bot && !f.b.afar && f.b.p >= END()) home(f); },
    end() {
      const net = L && L.net; offer = null; show2(); if (kit) { S.remove(kit); kit.traverse((o) => { if (o.isMesh && o.geometry !== plane) o.geometry.dispose(); }); kit = null; }
      for (const b of ALL) { b.gr = 0; b.want = null; for (const k of ['afar', 'human', 'bot', 'home', 'st']) delete b[k]; } for (const [b, e] of cars()) { b.g.visible = false; S.remove(b.g); e.style.display = 'none'; e.remove(); } tags.splice(5); L = null; if (net) quit(); else restore(); undress();
    },
    info: () => ({ map: 1 }),
    pay: (won, place) => PAY[place - 1] || 200,
    sub: () => `Lap ${Math.min(lapN, LAPS)} of ${LAPS}  ·  Position ${rank()} of ${CARS}`,
    result(place) {
      const G = GR.state, all = L.foes.map((f) => ({ n: f.name, p: f.b.p, h: f.b.home, r: f.b.human, g: f.gone })).concat([{ n: 'YOU', p: prog, me: 1 }]).sort((a, b) => b.p - a.p), me = all.findIndex((q) => q.me), near = Math.max(4, Math.min(all.length - 2, me));
      return { again, title: place === 1 ? 'You won Gun Race 20' : place < 4 ? 'On the podium' : place < 11 ? 'You made it home' : 'Shot to pieces', sub: `${G ? G.wrecks[0] : 0} knockout${G && G.wrecks[0] === 1 ? '' : 's'}  ·  Stopped ${G ? G.wrecks[1] : 0} time${G && G.wrecks[1] === 1 ? '' : 's'}`, line: place === 1 ? 'I won a gun race against nineteen cars' : `P${place} of ${CARS} in Gun Race 20`,
        rows: all.map((r, i) => [i + 1, r.n + (r.r ? '  ·  player' : ''), r.me ? time.toFixed(2) + ' s' : r.g ? 'left' : r.h ? 'home' : Math.round((prog - r.p) * per()) + ' m behind', r.me]).filter((r, i) => i < 3 || Math.abs(i - near) < 2) };
    },
  };
  /** This car has crossed the line: it keeps its place in the order and leaves the road. */
  function home(f) { const b = f.b; if (b.home) return; b.home = b.afar = true; b.p = END() + 60 - L.home++; b.v = 0; b.g.visible = false; b.g.position.set(1e5, -500, 1e5); const q = GR.state && GR.state.foes.find((e) => e.b === b); if (q) { q.home = q.out = true; q.dead = 0; } }
  function gone(f) { if (f.gone) return; f.gone = true; if (!f.b.home) { const q = GR.state && GR.state.foes.find((e) => e.b === f.b); if (q) { q.out = q.home = true; } f.b.home = f.b.afar = true; f.b.p = -1e6; f.b.g.visible = false; f.b.g.position.set(1e5, -500, 1e5); } }
  /** "Race again": back to the lobby, because everybody has to be on the same grid. */
  function again() { polish.leave(); const t = Date.now(); (function next() { if (MODES.on || L) return Date.now() - t < 3000 && setTimeout(next, 50); open(); })(); }

  const race0 = race;
  race = function (dt) {
    if (!L || !MODES.on) return race0.apply(this, arguments); if (L.at && count > 0) count = Math.max(.002, (L.at - Date.now()) / 1000);
    const r = race0.apply(this, arguments); if (L && count <= 0) for (const f of L.foes) if (f.b.afar && !f.b.home && f.b.st) follow(f.b, f.b.st, dt); return r;
  };
  function follow(b, st, dt) {
    const step = per(), age = Math.min(.6, (performance.now() - st.t) / 1000 + Math.min(.2, M.rtt / 1000) + .05), tp = st.p + st.v * age / step;
    if (Math.abs(tp - b.p) > 25) b.p = tp; else { b.p += st.v * dt / step; b.p += (tp - b.p) * Math.min(1, dt * 7); } const was = b.off; b.off += (st.o - b.off) * Math.min(1, dt * 7); b.v = st.v; pose(b.g, L0 + b.p, b.off); b.g.rotation.y += Math.max(-.3, Math.min(.3, Math.atan2((b.off - was) / Math.max(dt, .001), Math.max(8, b.v)))); for (const w of b.ws || []) w.rotation.x += b.v * dt / (w.userData.r || .36);
    if (b.human) { const dx = x - b.g.position.x, dz = z - b.g.position.z, d = Math.hypot(dx, dz); if (d < 2.8 && d > .01) { x += dx / d * (2.8 - d); z += dz / d * (2.8 - d); v *= 1 - .8 * dt; } }
  }
  function hear(f, d) { if (!f || !Array.isArray(d) || f.gone || f.b.home) return; const n = (k) => Number.isFinite(d[k]) ? d[k] : 0; if (n(4) & 4) return home(f); f.b.st = { p: n(0), o: n(1), v: n(2), t: performance.now() }; GR.unpack(f.key, d); }
  (function pump(now) {
    requestAnimationFrame(pump); const G = GR.state; if (!L || !L.net || !G || G.mode !== 'grid') return; if (done && !L.fin) { L.fin = true; PM.send({ t: 'fin', time, place: rank() }); if (L.host && real()) pass(); } if (count > 0) return;
    if (now - L.sent > SEND) {
      L.sent = now; const i = wrap(idx), part = ((x - P[i].x) * D[i].x + (z - P[i].z) * D[i].z) / per(), msg = { t: 's', d: GR.pack(G.me, prog + part, myOff(), run || done ? v : 0, done) };
      if (L.host) { msg.ai = L.foes.filter((f) => f.b.bot).map((f) => GR.pack(G.foes.find((q) => q.b === f.b), f.b.p, f.b.off, run ? f.b.v : 0, f.b.home)); } PM.send(msg);
    }
    if (now - L.hitT > 160 && L.hits.size) { L.hitT = now; const all = new Map(); for (const [k, n] of L.hits) if (n > .05) { const [by, to] = k.split('>'); if (!all.has(to)) all.set(to, []); all.get(to).push([by, r2(Math.min(30, n))]); } L.hits.clear(); for (const [to, l] of all) say({ k: 'gh', to, l }); }
    if (!L.host && !done && now - L.quiet > 2600 && now - L.asked > 1500 && !document.hidden) { L.asked = now; PM.send({ t: 'quiet' }); }
  })(0);
  setInterval(() => { if (L && L.net && L.host && real() && !run && (done || count <= 0) && performance.now() - L.passed > 1500) pass(); }, 250);      // paused, or home already: somebody on the road drives the rivals
  function pass() { L.passed = performance.now(); PM.send({ t: 'pass' }); }
  addEventListener('visibilitychange', () => { if (document.hidden && L && L.net && L.host && real()) pass(); });

  // ------------------------------------------------------------------ what the server says
  const ours = (r) => !!r && r.mode === MODE, restore = () => { if (lan) { lan = false; PM.redial(true); } };
  function quit() { if (ours(M.room)) PM.send({ t: 'leave' }); M.room = null; M.unsent = []; restore(); }
  function room(r) {
    M.room = r; if (!L || !L.net) return; if (!r) return alone(); for (const f of L.foes) if (f.b.human && !r.players.some((p) => p.id === f.key)) gone(f);
    const h2 = r.host === M.id; if (h2 !== L.host) { L.host = h2; L.quiet = performance.now(); lead(); }
  }
  /** The line is gone: the others leave the road and this phone drives the rivals. */
  function alone() { if (!L) return; L.net = false; for (const f of L.foes) if (f.b.human) gone(f); L.host = true; lead(); MODES.toast('Connection lost. You race on against the rivals.'); }
  function lost() { if (job) { job.fail(); return true; } if (!L || !L.net) return false; M.room = null; alone(); restore(); return true; }
  /** Everything match.js hears comes through here. True: it was ours. */
  function heard(m) {
    if (!job && !(L && L.net)) { if (m.t === 'room' && ours(m.room)) { PM.send({ t: 'leave' }); return true; } return false; } const by = (id) => L && L.foes.find((f) => f.key === id);
    switch (m.t) {
      case 'room': if (m.room && !ours(m.room)) { PM.send({ t: 'leave' }); if (job) job.fail(); return true; } if (!m.room && job) return true; room(m.room); return true;      // an older server does not know this race
      case 'start': if (!m.seats) return true; if (L) return true; M.room = m.room; if (job) job.go(m); return true;
      case 'S': if (!L) return true; for (const [id, d] of m.l || []) if (id !== M.id) hear(by(id), d); if (m.ai && !L.host) { L.quiet = performance.now(); m.ai.forEach((d, j) => hear(by('b' + j), d)); } return true;
      case 'e': { const d = m.d || {}, f = by(m.id); if (job && d.k === 'look') looks.set(m.id, d); if (!f) return true; if (d.k === 'look') dressUp(f.b, f.b.car, LOOKS.clean(d)); else if (d.k === 'gh') { for (const [by2, n] of Array.isArray(d.l) ? d.l.slice(0, CARS).filter(Array.isArray) : []) { const bot = /^b\d+$/.test(by2); if (bot && (!M.room || M.room.host !== m.id)) continue; GR.struck(bot ? by2 : m.id, d.to, n); } } else if (d.k === 'gw' && d.to === M.id) GR.stopped(d.who); return true; }
      case 'left': { const f = by(m.id); if (f) gone(f); return true; }
      case 'error': if (job) job.fail(); return true;
      case 'fin': case 'result': case 's': return true;
    } return false;
  }

  // ------------------------------------------------------------------ the lobby
  const pg = MODES.page();
  function open() {
    if (MODES.busy() || L || job) return; if (M.room && !ours(M.room)) return PM.open(); let k = 0, told = 0, poll = 0, ready = false, start2 = null, dead = false; const from = Date.now();
    pg.open(`<div class="top"><b>Gun Race 20</b><button data-x>Leave</button></div><p>Twenty cars, two laps, a gun on every roof. Drive over the yellow spots beside the road to see what is there: a repair kit, bullets or another gun. You can take one thing from each spot. No Trunkbox. If your armour runs out you stop for five seconds.</p><div class="ggn"></div><div class="ggl"></div><p class="ggs" style="margin:0"></p>`);
    const q = (s) => pg.el.querySelector(s), J = job = { fail: () => finish(null), go: (m) => finish(m) };
    const draw = () => {
      const r = ours(M.room) ? M.room : null, L2 = r ? r.players : [], left = r && r.quick && r.quick.go ? Math.max(0, Math.ceil((r.quick.go - M.offset - Date.now()) / 1000)) : null; if (!q('.ggn')) return;
      q('.ggn').textContent = start2 ? 'Lining up' : left == null ? 'Finding a grid' : `Starts in ${left}`; q('.ggl').innerHTML = L2.map((p) => `<span class="${p.id === M.id ? 'y' : ''}">${esc(p.name)}</span>`).join(''); q('.ggs').textContent = r ? `${L2.length} of ${CARS} players here. Rivals take the empty places.` : ready ? '' : `Getting the cars ready  ${Math.round(k * 100)}%`;
    };
    /** m: what the server said at the start, or null when there is no line. */
    function finish(m) { if (dead || start2) return; start2 = { m }; clearInterval(poll); if (!m) { if (ours(M.room)) PM.send({ t: 'leave' }); M.room = null; MODES.toast('No connection. Racing the rivals.'); } go(); }
    function go() { if (dead || !start2 || !ready) return draw(); const m = start2.m; dead = true; job = null; pg.shut(); clearInterval(tick); COVER.start('Gun Race 20', () => { if (!start(m && m.seats, m && m.cars, m ? m.at - M.offset : 0)) quit(); else if (!m) restore(); }, { live: !!m }); }
    function stop() { dead = true; clearInterval(poll); clearInterval(tick); job = null; quit(); }
    const tick = setInterval(() => { if (pg.el.style.display === 'none') return dead || stop(); draw(); }, 200);
    field((n) => { k = n; }).then(() => { ready = true; go(); }); draw();
    if (typeof WebSocket === 'undefined' || navigator.onLine === false) return finish(null); if (PM.lan()) { lan = true; PM.redial(false); }
    const ask = () => PM.send({ t: 'find', modes: [MODE], v: V, me: window.QUICK ? QUICK.me() : { lvl: 1 } }), slow = setTimeout(() => { if (job === J && !M.room) finish(null); }, 8000);
    PM.connect().then(() => {
      if (job !== J || dead) return clearTimeout(slow); PM.hello(); ask(); let n = 0;
      poll = setInterval(() => { const r = M.room, t = Date.now(); if (ours(r) && r.quick && r.quick.go && !r.round) { const left = r.quick.go - M.offset - t, i = Math.max(0, r.players.findIndex((p) => p.id === M.id)); if (left < -300 * i && t - told > 1200) { told = t; PM.send({ t: 'go' }); } if (left < -15000) return finish(null); } if (++n % 12 === 0 && !(r && r.round)) ask(); }, 250);
    }).catch(() => { clearTimeout(slow); if (job === J) finish(null); });
  }
  MODES.extra.push(() => ['Gun Race 20', 'Real players and the hardest rivals on one grid. Guns and repairs wait beside the road.', `${CARS} CARS  |  ONLINE  |  ${LAPS2} LAPS`, open]);
  window.GUNGRID = { open, start, field, heard, lost, SPOTS, DEF, take, get offer() { return offer; }, get playing() { return !!(L && L.net); }, get state() { return L; } };
})();
