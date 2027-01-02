// Riftfall: the open-world battle royale. A hundred cars ride out on the carrier, drop where they like, look for weapons and
// parts, and fight while the zone closes; the last car, or the last squad, wins. The island is shared/riftworld.js, the
// match and its rules are shared/riftsim.js, real players meet through riftline.js and share a match with shared/riftnet.js, the pictures are
// riftmap.js and riftcarrier.js, the glass is rifthud.js. This file drives the player's car, puts the others where the
// match says they are, and looks after the camera. While it is on, the rest of the game believes it is in an arena.
// Exposes window.RIFTFALL {open(), leave(), on, state}.
(() => {
  if (!window.RIFTSIM || !window.RIFTMAP || !window.RIFTHUD || !window.RIFTCARRIER || !window.GUN || !window.GRANDPRIX || !window.arena || typeof step !== 'function') return;
  const X = THREE, WD = window.RIFTWORLD, SM = window.RIFTSIM, MP = window.RIFTMAP, H = window.RIFTHUD, GU = window.GUN, AR = window.arena, PI = Math.PI, { clamp, mix } = WD, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot;
  const LN = window.RIFTLINE, MANY = window.FAIRDATA ? FAIRDATA.RIFT.max : 100, SEEN = 420, WRECK = 13, SPEED = 170;
  // The rivals the game plays itself, and what each of them drives. Every phone in a match has the same list.
  const RIVALS = ['MERCER b8k', 'BRANDT vanta', 'COLE razor', 'HARLOW mantis', 'ROURKE brute', 'VOSS fiend', 'CALDER razor', 'OKORO kestrel', 'REYES mantis', 'STRAND brute', 'IBARRA vanta', 'HOLT grudge', 'MARLOW anvil', 'FINCH mastodon', 'ASHBY veyronis', 'QUADE fiend', 'SLOANE concept', 'DRAPER b8k', 'WHITLOW kestrel', 'TANNER auron', 'NAKAO b8z', 'VARGA grudge', 'LINDEN concept', 'OSEI anvil', 'PRYCE auron',
    'SOLVEIG b8v', 'KESSLER fiend', 'ADEYEMI vanta', 'BLACKWOOD grudge', 'CORTEZ b8z', 'DUVAL veyronis', 'EKLUND mastodon', 'FARROW b8v', 'GRANGER brute', 'HADLEY razor', 'IWATA kestrel', 'JARVI anvil', 'KOVAC b8k', 'LOCKE concept', 'MBEKI mantis',
    'ABARA razor', 'ALDRIDGE kestrel', 'ANSARI b8z', 'ARCHER vanta', 'BAPTISTE fiend', 'BECKETT brute', 'BELLAMY mantis', 'BRISCOE anvil', 'CALLOWAY auron', 'CARDEN b8k', 'CASTILLO veyronis', 'CHANDRA concept', 'CRANE razor', 'DALTON grudge', 'DARROW vanta', 'DELACROIX b8v', 'DIALLO mastodon', 'DONOVAN brute', 'EASTON kestrel', 'ELDRIN mantis', 'FALK b8z', 'FENWICK concept', 'FUJITA auron', 'GALLO fiend', 'GARRICK anvil', 'HALE b8k', 'HARGROVE vanta', 'HAWKE razor', 'IDRIS veyronis', 'INGRAM grudge',
    'JENSEN kestrel', 'KAMARA mantis', 'KESTER b8v', 'KIMURA razor', 'LARKIN brute', 'LENNOX b8z', 'LOWELL concept', 'MADDOX mastodon', 'MALIK auron', 'MERRICK fiend', 'MORROW vanta', 'NILSSON anvil', 'NOVAK b8k', 'OBI kestrel', 'PEMBER grudge', 'PETROV mastodon', 'QUILL mantis', 'RAMOS razor', 'REDFERN brute', 'RIVAS b8v', 'SABLE vanta', 'SATO veyronis', 'SHAW concept', 'STERLING auron', 'SVENSON anvil', 'THORNE fiend', 'TREMAINE b8z', 'UDOKA b8k', 'VANCE grudge', 'WINSLOW kestrel', 'YATES mantis', 'ZHANG razor'].map((e) => e.split(' '));
  const RK = (() => { try { return Object.assign({ pts: 0, games: 0, wins: 0, kos: 0, best: 0 }, JSON.parse(load('apex-rift') || '{}')); } catch (e) { return { pts: 0, games: 0, wins: 0, kos: 0, best: 0 }; } })(), keepRank = () => save('apex-rift', JSON.stringify(RK)), today = () => new Date().toDateString(), wonToday = () => RK.day === today() ? RK.got || 0 : 0;
  // Points from the earlier, longer lists of ranks are brought to today's six.
  if (RK.v !== 3) { SM.renew(RK); keepRank(); }
  let G = null, squad = +(load('apex-rift-mode') || 1) === 4 ? 4 : 1, ranked = load('apex-rift-rank') === '1', job = null;                       // job: a lobby that is filling

  // ------------------------------------------------------------------ the lobby
  const ME = () => ({ n: CN[curCar] || curCar, K: SM.CARS[curCar] || SM.CARS.vanta });
  let raid = false;      // Last Protocol instead of Riftfall: another island, a squad of one to four, tasks (shared/protocol.js)
  let pt = null;      // a squad of real friends that waits in the lobby: {wait} while it is being made, then {link, host, boss, list}
  const HUES = ['#4aa3ff', '#ff8a3c', '#b98cff'], whole = () => pt && pt.list || seeking() && job.squad || null, others = () => (whole() || []).filter((p) => !p.me);      // the friends stay in the picture while all of you are being matched
  /** Those friends as the lobby shows them: in their own outfit, with their own car. */
  const friends = () => others().slice(0, 3).map((p, i) => { const drv = String(window.SUITDATA && SUITDATA.look(p.lk) || 'ace').split('.')[0], k = SM.CARS[p.car] ? p.car : 'vanta'; return { id: [p.id, drv, k].join(), name: String(p.name || 'RIFTBORN').slice(0, 12), drv, car: k, hex: 0x8d949c, hue: HUES[i], real: true }; });
  const crew = () => window.MATES && (raid || squad === 4) ? MATES.here().slice(0, 3 - others().length) : [];
  const again = () => { if (window.FRIENDS) FRIENDS.redraw(); if (garage && !G && lscr === 'home') gDraw(); }, party1 = (q) => { pt = q; again(); };
  /** DEPLOY. Riftfall has no page of its own: how you go in is chosen in the lobby (deploy.js). With a squad of real friends its host starts for everybody. */
  function open() { if (G || job) return; if (pt) { if (pt.host) LN.begin(); return; } raid = false; squad = +load('apex-rift-mode') === 4 ? 4 : 1; ranked = load('apex-rift-rank') === '1'; begin(); if (H.up) join(); }
  /** Solo or squad. Going alone leaves the friends who wait. */
  function side(k) { if (G || job) return; if (k === 1 && pt) shut(); squad = k; save('apex-rift-mode', k); again(); }
  function rate(v) { if (G || job) return; ranked = v; save('apex-rift-rank', v ? '1' : '0'); again(); }
  /** From anywhere else: the mode is put into the lobby, where DEPLOY starts it. Somebody who has not raced yet goes straight in. */
  function home(n, go) { if (!window.DEPLOY || MODES.fresh()) return go(); DEPLOY.pick(n); lscr = 'home'; gDraw(); }
  /** Last Protocol has no page of its own: DEPLOY in the lobby goes straight in, with whoever is there. Which mission it is, is drawn here, never the last one again. */
  let task = ''; function protocol() { if (G || job) return; if (pt) shut(); raid = true; const L = PROTOCOL.MISSIONS.filter((m) => m.id !== load('apex-raid-mission')); task = L[Math.random() * L.length | 0].id; save('apex-raid-mission', task); begin(); if (raid && H.up) join(); }
  function begin() { if (G || window.MODES && MODES.busy()) { raid = !!(G && G.sim.raid); return; } if (raid && ranked) ranked = false; WD.use(raid ? 'harrow' : 'island'); H.lobby({ raid: raid ? { crew: crew().map((c) => ({ n: c.name, av: c.av, car: CN[c.car] || c.car })), mission: task } : null, squad, ranked, close: shut }); }
  /** Friends in one squad: a new one with a link to send, or, with a code, into somebody else's. */
  function gather(code) {
    if (seeking()) shut(); if (job || G || MODES.busy()) return false; if (pt) { if (!code) return true; shut(); } raid = false; squad = 4; save('apex-rift-mode', 4); ranked = load('apex-rift-rank') === '1'; if (window.DEPLOY) DEPLOY.pick('Riftfall'); lscr = 'home'; begin(); if (!H.up) return false;
    const me = privateMatch.state; party1({ wait: code ? 'Joining the squad' : 'Making your link' });
    if (window.FRIENDS) FRIENDS.begin(); const on = (r) => { if (window.FRIENDS) FRIENDS.room(r); if (r.quick) { const was = pt && pt.list; pt = null; return join(Array.isArray(r.party) && r.party.length > 1 ? { host: r.host === me.id } : null, was); }
      if (window.MATES) for (const c of MATES.here().slice(Math.max(0, 4 - r.players.length))) MATES.send(c.id);      // four seats: whoever really came goes first
      party1({ link: `${privateMatch.site}?squad=${r.code}`, host: r.host === me.id, boss: (r.players.find((p) => p.id === r.host) || {}).name || '', list: r.players.map((p) => ({ id: p.id, fid: p.fid, name: p.name, car: p.car, lk: p.lk, av: window.AVATAR ? AVATAR.who(p.name, p.av) : '', me: p.id === me.id, host: p.id === r.host, off: !!p.off })) }); };
    LN.party(code || '', on, (why) => { if (!pt) return; if (window.FRIENDS) FRIENDS.room(null); pt = null; if (!job && !G) H.lobby(null); again(); MODES.toast(why); }); return true;
  }
  // Something else was started while the friends waited, or while players were being found: then this player is out of it.
  setInterval(() => { if ((pt && !job || seeking()) && !G && MODES.busy()) shut(); }, 300);
  // Another car or outfit while they wait: they see it too.
  let worn = ''; setInterval(() => { if (!(pt && pt.list || seeking() && privateMatch.state.room) || !garage) { worn = ''; return; } const m = privateMatch.me(), k = [m.car, m.lk, m.name, m.av].join(); if (worn && worn !== k) privateMatch.send(Object.assign({ t: 'hello', fid: window.FRIENDS && FRIENDS.id || undefined }, m)); worn = k; }, 700);
  /** Players are being found while you stay in the lobby. The picture comes when the match is there. */
  const seeking = () => !!(job && job.seek);
  function found(J) {
    if (job !== J || J.stop || !J.seek) return; J.seek = false; for (const p of stage.querySelectorAll('.mpage')) p.style.display = 'none'; if (window.callout && (callout.state.active || callout.card.style.display !== 'none')) callout.hangUp();
    if (lscr !== 'home') { if (window.VAULT && VAULT.leave) VAULT.leave(); lscr = 'home'; } again(); H.state({ busy: true, text: 'Getting ready', from: J.k || 0 });
  }
  function shut() { const was = pt, sought = seeking(); pt = null; if (was && window.FRIENDS) FRIENDS.room(null); if (LN) LN.leaveParty(); if (job) job.stop = true; job = null; if (LN) LN.leave(); if (LN) LN.now(); if (!G) { MP.staged = null; raid = false; WD.use('island'); } H.lobby(null); if (was || sought) again(); }
  const idOf = (b, n) => (b.look && b.look.car) || b.car || (window.CALLOUT_RIVALS && CALLOUT_RIVALS.who(n).car) || 'concept';
  /** Everybody in this match: the real players first, in the order the server gave them, and AI rivals in every other place. cars: [[name, car, avatar], ...], me: which of them this is. */
  function field(seed, cars, me, off) {
    const D = WD.dice(seed), L = RIVALS.slice(); for (let i = L.length - 1; i > 0; i--) { const j = D() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } let bot = 0;
    const all = Array.from({ length: MANY }, (_, i) => { const real = !!cars[i], [name, car, av, lk] = real ? cars[i] : L[bot++]; return { id: i, av: window.AVATAR ? i === me ? AVATAR.mine() : AVATAR.who(name, av) : '', name: i === me ? 'YOU' : String(name || 'RIFTBORN').slice(0, 12), car: SM.CARS[car] ? car : 'vanta', team: Math.floor(i / squad), human: real, look: real && window.SUITDATA && SUITDATA.look(lk) || '', drv: real ? String(window.SUITDATA && SUITDATA.look(lk) || (i === me && window.DRIVERS ? DRIVERS.me.sel : 'ace')).split('.')[0] : '' }; });
    // The friends who stand in the lobby take the free seats of your squad. With other people in the match only their names: the cars are the same on every phone.
    const F = crew(), at = me - me % 4; for (let i = at; i < at + 4 && F.length; i++) if (!all[i].human) { const c = F.shift(); Object.assign(all[i], { name: c.name, av: c.av }, off ? { car: SM.CARS[c.car] ? c.car : 'vanta', look: c.drv, drv: c.drv, mate: c } : {}); } return all;
  }
  /** Last Protocol: the player, the friends who are in the lobby, and the aliens. */
  function party(seed) {
    const D = WD.dice(seed), L = RIVALS.slice(); for (let i = L.length - 1; i > 0; i--) { const j = D() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } const F = crew(), Z = PROTOCOL.size(1 + F.length, task);
    return [{ id: 0, av: window.AVATAR ? AVATAR.mine() : '', name: 'YOU', car: SM.CARS[curCar] ? curCar : 'vanta', team: 0, human: true, look: '' }, ...F.map((c, i) => ({ id: 1 + i, av: c.av, name: c.name, car: c.car, team: 0, human: false, look: c.drv, mate: c })), ...Array.from({ length: Z.all }, (_, i) => ({ id: 1 + F.length + i, av: '', name: 'Alien', car: L[i % L.length][1], team: 1, human: false, look: '' }))].map((c) => (SM.CARS[c.car] ? c : Object.assign(c, { car: 'vanta' })));
  }
  const WHY = { offline: 'No connection to the server', old: 'Your game needs an update to play online' };
  /** mates: this is a squad of friends that set out together, and whether this player leads it. */
  async function join(mates, was) {
    if (job || G) return; if (mates && mates.host == null) mates = null; const J = job = { stop: false, alone: false, mates, squad: mates && was || null, seek: !!LN && !raid, from: Date.now(), k: 0 }, D = Math.random, tell = (o) => { if (job === J) H.state(o); }, wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), next = () => new Promise((ok) => requestAnimationFrame(ok));
    try { audio(); } catch (e) {} GU.ready(); GU.tapes(); let k = 0; const P = (v) => { J.k = k = Math.max(k, v); tell({ k }); }; tell({ busy: !J.seek, text: 'Getting ready', k: 0, from: 0, text2: '' });
    // Looking for real players and getting the island ready happen at the same time.
    const got = LN && !raid ? LN.find(squad === 4 ? 'riftsquad' : 'riftfall', () => {}) : Promise.resolve(null), out = () => { if (LN) LN.leave(); };
    if (J.seek) { again(); got.then(() => found(J)); } const slice = () => performance.now() + (J.seek ? 6 : 14);      // the lobby stays smooth meanwhile
    const suit = armoured() ? ARMOUR.get(SUITS.cur().id) : null, irons = [HANDS.cur(), HANDS.two()].filter((w) => w && window.IRONS && IRONS.has(w.id)).map((w) => IRONS.get(w.id)), iron = irons.length ? Promise.all(irons) : null;
    await MP.prepare((v) => P(v * .2)); if (J.stop) return; tell({ chart: MP.chart() });
    await new Promise((ok) => GRANDPRIX.field((v) => { P(.2 + .2 * v); if (J.stop) { ok(); return false; } }, ok, () => J.seek ? 8 : 60)); if (J.stop) return;
    const world = WD.world, g = new X.Group(), it = MP.build(g); for (;;) { const t = slice(); let r; do { r = it.next(); } while (!r.done && performance.now() < t); if (r.done) break; P(.4 + .22 * (r.value || 0)); await next(); if (J.stop) return; }
    if (suit || iron) { await Promise.race([Promise.all([suit, iron]), wait(6000)]); if (J.stop) return; }
    MP.staged = g; const ship = window.RIFTCARRIER.make(), stop = () => { ship.dispose(); unpack(); out(); }, K1 = unpack({}); P(.64); await next();
    for (let r, it = mine1(K1); !(r = it.next()).done;) { P(.64 + .08 * r.value); await next(); await next(); if (J.stop) return stop(); } let m = await got; if (J.stop) return stop(); const many = m ? m.seats.filter(Boolean).length : 1; if (m && many < 2) { out(); m = null; J.alone = true; }
    const seed = m ? m.seed : (D() * 1e9) | 0, way = m ? m.way : D(), route = way * world.routes.length | 0, id = m ? m.seats.indexOf(privateMatch.state.id) : 0, list = raid ? party(seed) : field(seed, m ? m.cars : [['YOU', curCar]], id, !m); if (id < 0) return stop();
    const hard = m || !window.LEVEL ? { harm: 1, think: 1 } : Object.assign({}, LEVEL.hard()); if (!m && ranked) { const t = SM.tier(RK.pts).i; hard.harm *= 1 + .06 * t; hard.think *= 1 - .05 * t; } const sim = SM.create({ seed, squad: raid ? 1 + list.filter((c) => c.mate).length : squad, route, cars: list, hard, world, raid: raid && task, guards: !m, drop: !m && ['truck', 'heli', 'ship'].find((k) => k === WAYIN) });
    list.forEach((c, i) => { sim.cars[i].av = c.av; sim.cars[i].look = c.look; sim.cars[i].mate = c.mate; });
    tell({ sim, route: world.routes[route], text2: !m && !raid && LN && LN.why ? WHY[LN.why] || '' : '' });
    others1(K1, sim, id, () => J.stop, P);
    const net = m ? LN.start(sim, m, { gone: left, lead() {}, alone }) : null; for (let s = m ? clamp(Math.ceil((m.at - privateMatch.state.offset - Date.now()) / 1000), 0, 5) : 5; s > 0; s--) { tell({ text: 'Get ready', count: s }); GU.own('pulse', s < 4 ? .8 : .55, s < 4 ? 1.2 : 1); await wait(m ? 900 : 1000); if (J.stop) return stop(); }
    if (window.TUNES) TUNES.hush();
    tell({ text: 'Loading up', shut: true, count: 0 }); await next(); await next(); if (J.stop) return stop(); job = null;
    try { enter(sim, world.routes[route], ship, id, net, seed); } catch (e) { console.warn('riftfall', e); if (G) leave(true); else out(); H.lobby(null); if (window.MODES) MODES.toast('Couldn’t start the match. Try again.'); return; }
    // Behind the cover: every shader is waited for, then everything this match can show is drawn once. What the bar says is how far that is.
    const g1 = G; if (g1) { g1.warm = true; try { for (const f of ready1(g1)) { H.state({ k: .84 + .16 * f }); await next(); if (G !== g1) return; } } catch (e) { console.warn('riftfall ready', e); } g1.warm = g1.firm = false; g1.scene = null; if (g1.unshow) g1.unshow(); H.state({ k: 1 }); } await next(); await next(); await wait(120); if (G && G === g1) {
      G.hold = false; H.lobby(null); }
  }
  /** A real player is gone for good, or the line is. */
  function left(i) { if (!G) return; const c = G.sim.by.get(i); if (c) H.feed(`${nm(c)} left the match`); }
  function alone() { if (!G) return; H.feed('Connection lost'); H.msg('CONNECTION LOST', 'The match goes on', '#ffb03a', 3600); }

  // ?sky=rain in the address (clear, sunset, rain, mist) picks the weather when playing alone, to look at it.
  // ------------------------------------------------------------------ made ready while the players are being found
  // Bodies, weapons and the grenade tubes take a moment each. They are made one at a time during the search and the countdown, and enter() finds them here.
  let kept = null; const inHand = () => [HANDS.cur().id, (HANDS.two() || {}).id, window.DRIVERS && DRIVERS.dressed, window.SUITS && SUITS.key].join();
  const bin = (o) => o.traverse((q) => { if (q.isSkinnedMesh) { q.skeleton.dispose(); if (q.name === 'kit') q.geometry.dispose(); } else if (q.isMesh) q.geometry.dispose(); });
  /** Throws away what was made for a match that never started. K: start a new pile. */
  function unpack(K) { if (kept) { for (const o of [kept.foot, kept.foot2, ...kept.walkers.map((w) => w.g)]) if (o) bin(o); } return kept = K ? { foot: null, foot2: null, walkers: [], id: '' } : null; }
  /** Our own things. Yields how far it is, 0 to 1. */
  function* mine1(K) {
    if (window.LAUNCHER) for (const q of LAUNCHER.warm(curCar)) yield .1; yield .4; K.id = inHand(); K.foot = makeFootDriver(); yield .7; if (HANDS.two()) K.foot2 = HANDS.second(makeFootDriver); yield 1;
  }
  /** The bodies and roof weapons of the others, during the countdown. */
  async function others1(K, sim, id, off, P) {
    const me = sim.by.get(id), rest = () => new Promise((ok) => setTimeout(ok, 60)), L = []; for (const w of new Set(sim.cars.map((c) => c.weapon))) L.push(() => GU.shape(w, true)); if (!sim.raid) for (const key of crowd(sim, me, (c) => c.i)) L.push(() => K.walkers.push({ g: makeFootDriver(key), key }));
    for (let i = 0; i < L.length; i++) { await rest(); if (off() || kept !== K || G) return; try { L[i](); } catch (e) { console.warn('riftfall pack', e); } P(.72 + .10 * (i + 1) / L.length); }
  }
  /** Which bodies to have: real players and mates first, then a mix for everybody else. */
  function crowd(sim, me, far) { const L = sim.cars.filter((c) => c !== me && !c.alien && (c.human || c.i % 7 === 3)).sort((a, b) => (b.human || 0) - (a.human || 0) || (b.team === me.team) - (a.team === me.team) || far(a) - far(b)), K = new Set(); for (const c of L) { if (K.size >= AHEAD()) break; const k = dress(c); if (!k.endsWith('~')) K.add(k); } return K; }
  /** Behind the cover, a step for each picture: first all shaders, then each thing of the match that is still hidden is shown once, out of sight of the eye but not of the graphics chip. Yields 0 to 1. */
  function* ready1(g) {
    const T0 = performance.now(), L = () => R.info.programs; for (;;) { const a = L(), n = a.filter((p) => p.ready()).length; yield .55 * n / a.length; if (n >= a.length || performance.now() - T0 > 12000) break; }
    { let t = performance.now(); for (const p of [...L()]) { if (!L().includes(p)) continue; p.getUniforms(); p.getAttributes(); if (performance.now() - t > 14) { yield .6; t = performance.now(); } } }
    for (const w of g.walkers) if (!w.far) { w.far = sparse(w.g); yield .61; }
    const S1 = [], hid = (o) => { const was = []; o.traverse((q) => { was.push([q, q.visible, q.frustumCulled]); q.visible = true; q.frustumCulled = false; }); return () => { for (const [q, a, b] of was) { q.visible = a; q.frustumCulled = b; } }; };
    // The bodies one by one, all the small things together.
    const big = new Set([g.foot, g.foot2, ...g.walkers.map((w) => w.g)]), few = [...g.root.children.filter((o) => o !== g.ship.g && !o.visible && !big.has(o)), g.trail, g.nick, g.rig && g.rig.g].filter(Boolean); for (const o of big) if (o) S1.push(() => hid(o)); for (let i = 0; i < few.length; i += 16) S1.push(() => { const L = few.slice(i, i + 16).map(hid); return () => L.forEach((f) => f()); });
    for (let k = 0; k < 4; k++) S1.push(() => { g.peek = k * PI / 2; return () => { g.peek = null; }; });      // the island on all four sides of the carrier
    if (window.SCOPE) for (const w of [HANDS.two(), HANDS.cur()]) if (w && w.kind !== 'blade') S1.push(() => { SCOPE.rehearse(w.id, PARTS.stats(w.id).zoom, cam, S); });
    g.unshow = null; g.firm = true; for (let i = 0; i < S1.length; i++) { g.scene = S1[i]; yield .62 + .38 * (i + 1) / S1.length; while (g.scene && G === g) yield .62 + .38 * (i + 1) / S1.length; }
  }
  const ASK = new URLSearchParams(location.search).get('sky'), WAYIN = new URLSearchParams(location.search).get('drop');      // ?drop=ship (heli, truck): how Last Protocol begins, to look at it
  // ------------------------------------------------------------------ in and out
  function enter(sim, route, ship, id, net, seed) {
    if (inside) view(); const back = { duel, wx, assist, bots: bots.slice(), near: S.fog.near, far: S.fog.far, map: MODES.mapNow(), tm, sight: cam.far }; duel = false; wx = 0; assist = false; done = false; for (const k in K) K[k] = false;
    const root = new X.Group(); root.name = 'riftfall'; const me = sim.by.get(id); sim.own = id;
    G = { id, net, ranked, games: RK.games, feats: SM.feats(seed).map((f) => Object.assign({ v: 0 }, f)), pings: [], sim, route, ship, me, view: me, squad: sim.squad, root, back, hold: true, acc: 0, t: 0, chart: MP.chart(), ride: true, hits: new Map(), loud: new Map(), kx: 0, kz: 0, wet: 0, px: 0, rz: 0, sy: me.y, slots: [], seeT: 0, tickT: 0, look: .5, lift: 0, door: 0, blend: 1, foul: 0, lock: null, lockT: 0, at: 0, over: 0, paid: false, sent: 0, dust: 0, mark: null, kos: () => me.kos, known, sees: (o) => seen(o), spotted: (o) => G.sim.found(G.me.team, o) };
    const air = !net && ASK || (sim.raid ? 'front' : MP.seasonal(seed) || MP.skyOf(seed)), W1 = G.sky = Object.assign({ name: air }, MP.weather(air)); window.loadMap(MP.TRACK); sun.intensity = W1.sun; hemi.intensity = W1.hemi; R.toneMappingExposure = W1.exp; window.RIFTVEIL = W1.veil; S.add(root); root.add(ship.g); bots.splice(0, bots.length, ...ALL.slice(0, 5), ...GRANDPRIX.cars); for (const b of GRANDPRIX.cars) S.add(b.g);
    G.slots = bots.map((b, i) => ({ b, car: idOf(b, names[i]), c: null, rig: null, px: 0, rz: 0, hot: 0, to: null, smoke: 0 }));
    for (const c of sim.cars) if (c.mate) { const [b] = GRANDPRIX.body([c.name, c.car, c.mate.hex]); LOOKS.dress(b, c.car, MATES.look(c.mate)); S.add(b.g); G.slots.push({ b, car: c.car, own: c.id, c: null, rig: null, px: 0, rz: 0, hot: 0, to: null, smoke: 0 }); }      // a friend drives their own car, not one of the field
    for (const s of G.slots) { s.b.g.rotation.order = 'YXZ'; s.b.g.visible = false; if (window.CRASH) CRASH.repair(s.b.g); }
    if (window.RIFTGATE) RIFTGATE.build(root, sim); G.sys = GU.system(root); if (window.LAUNCHER) { LAUNCHER.start(G); LAUNCHER.fit(car, curCar); } G.imp = IMPACT.system(root, G.sys, () => G && G.view && { x: G.view.x, z: G.view.z, w: G.sim.w }); if (window.SHOCK) { G.ring = new X.Group(); root.add(G.ring); G.wave = SHOCK.system(G.ring); } G.rig = GU.fit(car, curCar, null, me.weapon); G.rig.up = -9; if (window.SKYDROP) SKYDROP.build(root, sim.w.crates.length); if (window.RIFTSKILL) RIFTSKILL.build(root); if (sim.raid && window.RAIDVIEW) RAIDVIEW.build(root, sim); if (window.BEASTS && sim.cars.some((c) => c.alien)) BEASTS.start(root, sim, { ground, sys: G.sys, sound: GU.own, gun: (id, vol, rate, far) => GU.hand(HANDS.D.of(id), vol, rate, far), best: () => gfx });
    const own0 = kept && kept.id === inHand() ? kept : null; G.walkers = (kept ? kept.walkers : []).map((w) => { w.g.visible = false; root.add(w.g); return { g: w.g, key: w.key, arm: 'sentry', t: 0, c: null, F: null, x: 0, y: 0, z: 0 }; }); if (kept) kept.walkers = []; if (!own0) unpack(); G.falls = []; G.rigMeshes = (sim.rigs || []).map(() => { const r = makeRig(); r.visible = false; root.add(r); return r; }); G.foot = own0 ? own0.foot : makeFootDriver(); G.foot.visible = false; root.add(G.foot); G.foot2 = own0 ? own0.foot2 : HANDS.two() ? HANDS.second(makeFootDriver) : null; kept = null; if (window.LOADOUT) LOADOUT.start(armHand); if (G.foot2) { G.foot2.visible = false; root.add(G.foot2); } { const sh = new X.Mesh(new X.CircleGeometry(.62, 20), new X.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .32, depthWrite: false })); sh.rotation.x = -PI / 2; sh.visible = false; sh.material.opacity = .2; root.add(sh); G.footShadow = sh; const it = HANDS.cur(), hue = it.hue; if (it.kind === 'blade') { G.trail = HANDS.trail(hue); G.nick = HANDS.nick(hue); root.add(G.trail, G.nick); } }
    garage = false; ui(); $('m').style.display = 'none'; for (const e of [hud, map2, board2]) e.style.visibility = 'hidden'; vb.style.display = 'none'; tags.forEach((e) => { e.style.display = 'none'; });
    document.body.classList.add('arena-on'); const t = typeof touch !== 'undefined' && !!touch; document.body.classList.toggle('arena-tch', t); S.fog.near = G.sky.near; S.fog.far = G.sky.far[gfx] || G.sky.far[1]; cam.far = 4600; cam.updateProjectionMatrix(); count = 0; time = 0; v = 0; nitro = 1; first = true; window._cy = me.h; run = true; car.visible = true;
    H.show({ aim: () => press('aim'), reload: () => press('reload'), low: (v) => v && press('low'), power: () => press('power'), kit: () => press('kit'), swap: () => press('swap'), swapHands: () => press('swapHands'), pick, use: useIt, toss, upgrade, deploy: () => press('deploy'), watch, leave, ping, mine() { if (G) { G.view = G.me; G.blend = 1; seenAt.clear(); } }, voice, foot: footAct }); assign(true); H.tick(G); place(0); camera(1); MP.frame(0); if (window.FINISH) FINISH.warm([...MYTHIC.fitted.keys()]); try { R.compile(S, cam); } catch (e) {}
  }
  function leave(broken) {
    if (!G) return; const g = G, b = g.back, me = g.me; cam.far = b.sight; cam.updateProjectionMatrix(); window.RIFTVEIL = 0; if (window.RIFTHEAR) RIFTHEAR.stop(); if (window.RIFTTANK) RIFTTANK.sound(0); if (window.ALARM) ALARM.stop(); if (window.RADIO) RADIO.stop(); if (window.BEASTS) BEASTS.end(); if (window.WADING) WADING.stop(); const early = !g.paid && broken !== true && me.state !== 'truck' && !g.sim.over; if (early && me.ret > 0) { REP.finish(); g.sim.leave(g.id); settle(); } else if (early) { if (me.state === 'live' || me.state === 'down') REP.leave(); g.sim.leave(g.id); settle(true); } else if (g.net && !g.sim.over && me.state !== 'out') g.sim.leave(g.id); if (LN) LN.leave(); REP.drop(); if (window.RIFTGATE) RIFTGATE.drop(); if (window.SKYDROP) SKYDROP.end();
    HANDS.lend(null); H.cover('Back to the lobby'); H.show(null); H.result(null); if (window.SCOPE) SCOPE.hide(); run = false; $('m').classList.remove('pz'); $('m').style.display = 'none';
    // Each step by itself: whatever goes wrong in one of them, the player ends up in the garage and not in front of a black screen.
    const go = (f) => { try { f(); } catch (e) { console.warn('riftfall out', e); } };
    setTimeout(() => {
      // (A skeleton keeps a picture of its bones on the graphics chip: it has to be given back too.)
      for (const w of [...g.walkers, ...g.falls.map((f) => f.w)]) go(() => { if (w && w.far) w.far.end(); });
      for (const s of g.slots) go(() => { drop(s); if (s.own != null) S.remove(s.b.g); }); if (window.RAIDVIEW) go(() => RAIDVIEW.drop()); go(() => GU.remove(car)); if (window.CARVEST) go(() => CARVEST.fit(car, curCar, 0)); if (window.LAUNCHER) go(() => LAUNCHER.end()); if (window.CRASH) go(() => CRASH.repair()); if (g.sys) go(() => g.sys.clear()); if (g.wave) go(() => g.wave.clear()); if (window.RIFTSKILL) go(() => RIFTSKILL.clear()); S.remove(g.root); go(() => g.ship.dispose()); go(() => g.root.traverse((o) => { if (o.isMesh || o.isInstancedMesh) { o.geometry.dispose(); } if (o.isSkinnedMesh) o.skeleton.dispose(); })); for (const q of GRANDPRIX.cars) { q.g.visible = false; S.remove(q.g); } for (const q of ALL) { q.g.rotation.set(0, 0, 0); q.v = 0; }
      unspring(); MP.stand(); wheel(true); G = null; K.fire = false; cam.up.set(0, 1, 0); car.visible = true; car.rotation.set(0, 0, 0); document.body.classList.remove('arena-on', 'arena-tch', 'on-foot', 'rift-see'); wx = b.wx; assist = b.assist; v = kick = 0; vb.style.display = ''; for (const e of [hud, map2, board2]) e.style.visibility = ''; bots.splice(0, bots.length, ...b.bots); duel = b.duel; go(() => H.result(null));
      go(() => window.loadMap(b.map)); go(() => MP.drop()); MP.weather('clear'); go(() => { tm = b.tm; setTime(); setMode(b.duel); }); S.fog.near = b.near; S.fog.far = b.far; garage = true; lscr = 'home'; tab = 'Studio'; go(show); go(ui); H.cover(''); H.lobby(null); raid = false; go(() => WD.use('island')); if (broken === true) MODES.toast('Couldn’t start the match. Try again.'); else if (early && REP.note) MODES.toast(REP.note);
    }, 40);
  }
  let kick = 0;

  // ------------------------------------------------------------------ driving
  const ground = (px, pz, y) => WD.floor(G.sim.w, px, pz, y).y;
  /** How the ground lies under a car: nose and roof, in radians. */
  function lie(o, c, dt, h1 = c.h) {
    const b = o.bd || (o.bd = CB.body()), g = o.gd || (o.gd = [0, 0, 0, 0]), own = o === G, V = own ? v : c.v; if (!(dt > 0)) return;
    if (!c.air) under(g, c.x, c.z, c.y + (c.deep || 0), h1); else g[0] = g[1] = g[2] = g[3] = 0;
    if (own) { o.la = latA; o.ac = ax; } else { const k = Math.min(1, dt * 8), n = o.h0 == null ? 0 : ang(h1 - o.h0) / dt; o.la = (o.la || 0) + (clamp(n * V, -20, 20) - (o.la || 0)) * k; o.ac = (o.ac || 0) + (clamp((V - (o.v0 == null ? V : o.v0)) / dt, -24, 18) - (o.ac || 0)) * k; if (o.a0 && !c.air) CB.land(b, clamp(-(o.y1 || 0), 0, 16), g); o.a0 = c.air; o.y1 = c.vy; o.h0 = h1; o.v0 = V; }
    CB.ride(b, g, { air: c.air, vy: c.vy, v: V, acc: o.ac, lat: o.la, soft: own && bodyM && bodyM.userData.spec && bodyM.userData.spec.soft || 1, nod: own ? (K.up ? 1 : 0) - (K.down ? 1 : 0) : 0 }, dt); o.px = b.px; o.rz = b.rz;
  }
  /** The ground under the four wheels, against the height of the car. */
  const CB = window.CARBODY;
  function under(g, x0, z0, y0, h1) { const s = Math.sin(h1), q = Math.cos(h1), y = y0 + .35; for (let k = 0; k < 4; k++) { const u = k % 2 ? -CB.TRACK : CB.TRACK, e = k < 2 ? CB.AXLE : -CB.AXLE; g[k] = clamp(ground(x0 + q * u + s * e, z0 - s * u + q * e, y) - y0, -1.6, 1.6); } }
  /** The wheels go up and down under the body. */
  function roll4(o, ws, air, dt, root) { const b = o.bd; if (!b || !ws) return; const S = window.STANCE, most = root && root.userData.spec && root.userData.spec.flex || CB.TRAVEL, bump = root && root.userData.spec && root.userData.spec.kit ? .09 : most; for (let k = 0; k < ws.length && k < 4; k++) { const w = ws[k], u = w.userData; if (u.y0 == null) { u.y0 = w.position.y; sprung.push(w); } const e = CB.wheel(b, o.gd, w.position.x, w.position.z, air, k, dt || 0, most, bump), q = air || !u.r ? 0 : clamp(.25 + e * 2.5 + b.land, 0, 1); w.position.y = u.y0 + e - q * .026; w.scale.x = 1 + q * .07; if (S && root) S.flex(root, Math.sign(w.position.x), w.position.z > 0, e); } }
  let sprung = [];
  const unspring = () => { for (const w of sprung) { w.position.y = w.userData.y0; w.scale.x = 1; delete w.userData.y0; } sprung = []; if (window.CARLAB && CARLAB.DIRT) CARLAB.DIRT.value = .6; };
  /** Through a Rift Gate, if that is where the last step went. px, pz: where it began. */
  function rift(px, pz) {
    const c = G.me, i = G.sim.through(px, pz, c.x, c.z, c.y); if (i < 0) return; const s = G.sim.rift(i);
    if (!G.sim.gate(G.id, i)) { if (s === 'rest' || s === 'shut') H.msg(s === 'shut' ? 'GATE CLOSED' : 'GATE RECHARGING', s === 'shut' ? 'One end is outside the zone' : `Ready in ${Math.ceil(G.sim.rifts[i >> 1].cool)} seconds`, '#ffb03a', 1300); return; }
    h = va = c.h; v = c.v; x = c.x; y = c.y; z = c.z; roll = rv = 0; G.kx = G.kz = 0; G.px = G.rz = 0; G.bd = null; if (G.fw) { const F = G.fw, e = hyp(F.vx, F.vz); F.yaw = h; F.vx = Math.sin(h) * e; F.vz = Math.cos(h) * e; } G.blend = 0; G.cam = null; first = true; window._cy = null; G.lock = null; seenAt.clear(); if (window.RIFTGATE) RIFTGATE.flash(i); GU.own('rocket', .8, .7); GU.own('hall', .8, 1.5); GU.own('swish', .9, .5); shake = Math.max(shake, .35); nitro = Math.min(1, nitro + .25);
    H.msg('THROUGH THE RIFT', WD.placeAt(c.x, c.z) ? WD.placeAt(c.x, c.z).n : window.RIFTGATE ? `Near ${RIFTGATE.leads(i)}` : '', RIFTGATE.HUE[i >> 1], 1500); torn(i ^ 1);
  }
  /** Sparks and a shock of air at a gate. */
  function torn(i) { const g = G.sim.w.gates[i]; if (!g || hyp(g.x - eye4.x, g.z - eye4.z) > 260 && hyp(g.x - G.me.x, g.z - G.me.z) > 60) return; for (let k = 0; k < 16; k++) { const a = Math.random() * 6.28, e = 4.6 + Math.random(); G.sys.spark(g.x + Math.cos(a) * e * g.c, g.y + 4.8 + Math.sin(a) * e * .9, g.z - Math.cos(a) * e * g.s, 1.6); } }
  function mine(dt) {
    if (menu()) for (const k in K) K[k] = false;                                               // nobody at the wheel: the car rolls on by itself
    const c = G.me, w = G.sim.w; if (c.deck) { pace(dt); return; } if (c.state === 'truck' || c.state === 'out') { x = G.view.x; y = G.view.y; z = G.view.z; v = 0; steer = 0; RPM += ((G.go ? 7600 : 1100 + Math.max(0, Math.sin(G.t * 1.3)) ** 6 * 2600) - RPM) * Math.min(1, dt * (G.go ? 9 : 4)); return; } if (c.state === 'live' && c.foot > 0 && !G.auto) { walk(dt); return; } G.fw = null; if (G.auto) { x = c.x; y = c.y; z = c.z; h = va = c.h; v = c.v; return; }                 // the match drives this car itself (a demo, or a test)
    if (c.rise > 0) { x = c.x; y = c.y; z = c.z; h = va = c.h; v = steer = ax = latA = slide = G.kx = G.kz = 0; RPM += ((K.up ? 5200 : 1100) - RPM) * Math.min(1, dt * 6); return; }      // on a lift, on the way up
    if (c.through) v = 0; const live = c.state === 'live' && !G.sim.over && !c.through, boost = live && K.nitro && nitro > 0 && v > 5 && !c.air; nitro = clamp(nitro + (boost ? -.27 : .05) * dt, 0, 1);
    const gas = live && (K.up || boost), s0 = Math.sin(h), q0 = Math.cos(h), v0 = v; if (!live) K.up = false; drive(dt, boost); v = v0;                              // drive() keeps the gears and the sound of the engine; how fast it goes is up to the match
    const up = c.up, road = c.onRoad ? 1 : 0, top = G.sim.speedOf(c) * (boost ? 1.2 : 1), soil = road ? null : CB.SOIL[WD.soil(c.x, c.z, c.y)], wet = c.air ? 0 : WADE.depth(w.height(c.x, c.z), c.y), hold = WADE.hold(wet), grip = 1.05 * c.K.grip * G.sim.holds(c) * hold, B = G.bd || (G.bd = CB.body()); let a = 0;
    if (!c.air) {
      const rise = (ground(c.x + s0 * 2, c.z + q0 * 2, c.y + .4) - ground(c.x - s0 * 2, c.z - q0 * 2, c.y + .4)) / 4, steep = clamp(1.25 - Math.abs(rise) * 1.15, 0, 1);
      G.push = gas ? Math.min(1, (G.push || 0) + dt * (boost ? 6 : 3)) : Math.max(0, (G.push || 0) - dt * 5);
      if (gas && v < top) a += c.K.acc * (.5 + .5 * G.push) * (1 + .07 * up.engine) * (road ? 1 : .86) * (boost ? 1.45 : 1) * Math.max(.12, 1 - .8 * Math.max(0, v) / (top + 8)) * steep * hold; if (v > top) a -= Math.min(16, (v - top) * 1.4); if (!gas) a -= Math.sign(v) * Math.min(Math.abs(v) / dt, 1.4 + Math.abs(v) * .05); if (live && K.down) a -= v > .5 ? 24 : v > -9 ? 9 : 0; a -= 9.8 * rise / Math.sqrt(1 + rise * rise) * .8;
      if (soil) a -= Math.sign(v) * soil[1] * Math.min(1, Math.abs(v) / 6) * (1 - .25 * up.tyres); if (!live) a -= v * 2; v += a * dt; if (wet > 0) { const v1 = WADE.slow(v, wet, dt); a += (v1 - v) / dt; v = v1; } if (!gas && !K.down && Math.abs(v) < .35 && Math.abs(rise) < .12) v = 0; if (v < -10) v = -10;
      const gx = (ground(c.x + 1.2, c.z, c.y + .4) - ground(c.x - 1.2, c.z, c.y + .4)) / 2.4, gz = (ground(c.x, c.z + 1.2, c.y + .4) - ground(c.x, c.z - 1.2, c.y + .4)) / 2.4, m = hyp(gx, gz); if (m > .85) { G.kx -= gx * dt * 13; G.kz -= gz * dt * 13; }       // too steep to stand on
    } ax = clamp(a, -24, 18);
    { const n = window.CONTROLS, wd = live && !menu() ? n ? n.steer() : (K.left ? 1 : 0) - (K.right ? 1 : 0) : 0; steer += (wd - steer) * Math.min(1, dt * 8 * (n ? n.rate() : 1)); }
    const sp = Math.abs(v), drift = K.drift && v > 10 && !c.air, N = CB.turn(B, { v, steer, drift, air: c.air, lat: 16.5 * grip, use: c.air ? 0 : live && K.down && v > .5 ? 1 : boost ? .5 : gas ? .25 : 0, hold: (drift ? 1.7 : road ? 7 : 5) * grip, h, va }, dt), yaw = B.w; h = N[0]; va = N[1]; v = N[2]; if (c.inRig >= 0 && !c.air && sp < 7) { const k = steer * 1.15 * (1 - sp / 7) * dt; h = ang(h + k); va = ang(va + k); } const slip = ang(h - va); latA = clamp(yaw * sp, -20, 20); slide = c.air ? 0 : Math.abs(slip);
    roll += rv * dt; rv += ((latA * .0032 - roll) * 120 - rv * 13) * dt; pitch += pv * dt; pv += ((-ax * .0028 - pitch) * 110 - pv * 12) * dt; if (!road && !c.air && sp > 4 && window.CARLAB && CARLAB.DIRT) CARLAB.DIRT.value = Math.min(1, CARLAB.DIRT.value + sp * dt * .0003); if (!road && !c.air && sp > 8) { const n = (Math.random() - .5) * Math.min(sp, 45) * Math.sqrt(dt * 60); B.vp += n * .022; B.vr += (Math.random() - .5) * n * .03; B.vy += n * .012; } if (wet > .25) { const n = (wet - .25) * Math.sqrt(dt * 60) * (.25 + Math.min(1, sp / 6)); B.vr += (Math.random() - .5) * n * .11 + Math.sin(G.t * 1.9) * (wet - .25) * dt * .35; B.vp += (Math.random() - .5) * n * .08 + Math.sin(G.t * 1.4 + 1) * (wet - .25) * dt * .3; }                        // rough ground shakes the car about
    const f = Math.exp(-3 * dt); G.kx *= f; G.kz *= f; let nx1 = c.x + (Math.sin(va) * v + G.kx) * dt, nz1 = c.z + (Math.cos(va) * v + G.kz) * dt;
    // The car is as long as it looks: its nose, its middle and its tail each touch what they touch, and a hit off the middle turns it.
    [nx1, nz1] = solids(c, nx1, nz1, live);
    let px0 = 0, pz0 = 0; const big = c.inRig >= 0 ? 2 : 1, sh = Math.sin(h), qh = Math.cos(h); for (const at of ENDS3) {
      const off = at * CB.ENDS * big, x2 = nx1 + sh * off, z2 = nz1 + qh * off, y2 = at ? Math.max(c.y, c.air ? c.y - Math.sin(B.px) * off : Math.min(c.y + 1.3, ground(x2, z2, c.y + .8))) : c.y, p = WD.push(w, x2, z2, y2, CB.WIDE * (big > 1 ? 1.35 : 1), (nx, nz, e, o) => {
        const vx = Math.sin(va) * v + G.kx, vz = Math.cos(va) * v + G.kz, sp0 = -(vx * nx + vz * nz); if (at === 1 && !o.loose) { px0 = nx; pz0 = nz; }
        if (o.loose && sp0 > 5 && G.sim.knock(G.id, o.i, va)) { v *= .92; B.w += (at ? (nx * qh - nz * sh > 0 ? -1 : 1) * .25 : 0); shake = Math.max(shake, .22); GU.own('thud', .7); GU.own('ratchet', .4); if (window.CRASH) CRASH.fx(o.x, c.y + .7, o.z, nx, nz, .3, vx * .4, vz * .4, 0x8d9096); return true; }
        const P = { vx, vz, w: B.w }, into = CB.wall(P, nx, nz, sh * off - nx * .95, qh * off - nz * .95); if (into < .4) return; const F = CB.along(P.vx, P.vz, h); v = F[0]; va = F[1]; G.kx = F[2]; G.kz = F[3]; B.w = P.w; if (into > 3) B.loose = Math.max(B.loose, Math.min(.7, into * .035)); if (into < 4 || G.t - G.foul < .25) return; G.foul = G.t;
        const x1 = x2 - nx * CB.WIDE, z1 = z2 - nz * CB.WIDE; shake = Math.max(shake, Math.min(.7, into * .02)); GU.own(into > 14 ? 'slam' : 'thud', Math.min(.9, into / 22)); if (window.CRASH) { CRASH.fx(x1, c.y + .6, z1, nx, nz, clamp(into / 32, .12, 1), 0, 0, 0x8d9096); if (into > 9) CRASH.dentAt(car, wheels, c.x, c.z, h, { x: x1, z: z1 }, nx, nz, clamp(into / 34, .27, 1)); } if (into > 13) G.sim.hurt(G.id, (into - 13) * .55, null, 'crash');
      }); nx1 += p[0] - x2; nz1 += p[1] - z2;
    } if ((px0 || pz0) && gas && !c.air) { const k = CB.pivot(h, px0, pz0, steer, v, dt); h = ang(h + k); va = ang(va + k); } if (!G.sim.truck.gone || G.door > 0) [nx1, nz1] = hull(nx1, nz1, c);
    if (live) feat(dt, sp, road, boost, slip); const was = c.air, fly = c.fly || 0, fl = WD.floor(w, nx1, nz1, c.y).y, hit = SM.settle(c, fl, dt); WD.lid(w, c); if (hit && live && fly > .1) { did('air', fly, true); if (fly > .5) did('jump', 1); } if (hit > 1.2 && live && window.engineVoice) engineVoice.land((hit - .6) / 13); if (hit > 1) { under(G.gd || (G.gd = [0, 0, 0, 0]), nx1, nz1, c.y, h); const bad = CB.land(B, hit, G.gd); if (bad > .1 && hit > 4) { v *= 1 - .28 * bad; if (bad > .4) { for (let i = 0; i < 9; i++) G.sys.spark(nx1 + Math.sin(h) * 2 + Math.random() - .5, c.y + .2, nz1 + Math.cos(h) * 2 + Math.random() - .5, 1.3); GU.own('crunch', .5 * bad); } } B.w *= .6; } if (hit > 3.5) { shake = Math.max(shake, Math.min(.6, hit * .035)); pv += hit * .03; if (hit > 9) GU.own('slam', Math.min(.8, hit / 14)); v *= 1 - Math.min(.16, hit * .008); for (let i = 0; i < 8; i++) dust(c, 1.2, 1); const drop1 = G.sim.t - (c.at || 0) < 4; if (drop1 && !G.landed) { G.landed = true; shake = .75; GU.own('slam', .9); for (let i = 0; i < 26; i++) dust(c, 2, 2.4); for (let i = 0; i < 12; i++) G.sys.spark(c.x + Math.random() * 2.4 - 1.2, c.y + .2, c.z + Math.random() * 2.4 - 1.2, 1.6); } if (hit > 17 && !drop1) G.sim.hurt(G.id, (hit - 17) * 2.2, null, 'crash'); }
    if (c.y < -WADE.AFLOAT) { G.wet += dt; v *= Math.exp(-2.4 * dt); if (G.wet > 1.5) { G.wet = 0; const r = G.sim.rescue(G.id); if (r) { nx1 = r.x; nz1 = r.z; v = 0; G.bd = null; G.kx = G.kz = 0; G.blend = .6; } } } else G.wet = 0;
    const bx = c.x, bz = c.z; G.sim.move(G.id, nx1, c.y, nz1, h, v, c.air); if (live) rift(bx, bz); x = c.x; z = c.z; y = c.y; if (slide > .12 && sp > 8 && road && !c.air) try { mark(); } catch (e) {} if (!road && !wet && !c.air && sp > 7 && Math.random() < dt * (14 + sp * .7)) dust(c, 1);
  }
  const ENDS3 = [1, -1, 0];
  /** What our own car may not drive into and the match does not keep it out of: empty tanks and cars, tanks with somebody in them, other players. */
  function solids(c, x1, z1, live) {
    if (c.air && c.y - ground(c.x, c.z, c.y) > 2.4) return [x1, z1]; const mx = c.x - x1, mz = c.z - z1, one = (o, give, still) => {
      const P = { x: x1, z: z1, h, vx: Math.sin(va) * v + G.kx, vz: Math.cos(va) * v + G.kz, w: B0().w, m: c.K.mass, ...G.sim.box(c.car) }, X = CB.crash(P, o, mx, mz); if (!X) return; x1 -= X.c.nx * X.c.pen * give; z1 -= X.c.nz * X.c.pen * give; if (!still || X.close < .4) return;
      const F = CB.along(P.vx + X.a[0], P.vz + X.a[1], h); v = F[0]; va = F[1]; G.kx = F[2]; G.kz = F[3]; B0().w = clamp(P.w + X.a[2] * .5, -4, 4); if (X.close < 4 || G.t - G.foul < .25) return; G.foul = G.t; const k = clamp(X.close / 30, .12, 1); shake = Math.max(shake, k * .6); GU.own(X.close > 12 ? 'crunch' : 'thud', .35 + k * .5);
      if (window.CRASH) { CRASH.fx(X.c.x, c.y + .7, X.c.z, -X.c.nx, -X.c.nz, k, 0, 0, 0x8d9096); if (X.close > 9) CRASH.dentAt(car, wheels, c.x, c.z, h, { x: X.c.x, z: X.c.z }, -X.c.nx, -X.c.nz, k); } if (live && X.close > 13) G.sim.hurt(G.id, (X.close - 13) * .55, null, 'crash');
    };
    for (const o of G.sim.empties(c)) one(o, 1, true); const rig = c.inRig >= 0;
    for (const o of G.sim.cars) { if (o === c || o.foot > 0 || o.state !== 'live' && o.state !== 'down' || !(o.human || o.inRig >= 0) || Math.abs(o.x - x1) > 13 || Math.abs(o.z - z1) > 13 || Math.abs(o.y - c.y) > (o.inRig >= 0 || rig ? 2.4 : 1.5)) continue; const T = o.inRig >= 0; one({ x: o.x, z: o.z, h: o.h, vx: Math.sin(o.h) * o.v, vz: Math.cos(o.h) * o.v, w: 0, m: o.K.mass, ...G.sim.box(o.car) }, T && !rig ? 1 : rig && !T ? 0 : .5, false); }
    return [x1, z1];
  }
  const B0 = () => G.bd || (G.bd = CB.body());
  // The three vehicle challenges of this match. best: the longest or fastest counts, otherwise it adds up.
  function did(k, n, best) { const f = G.feats.find((q) => q.k === k); if (!f || f.done) return; f.v = best ? Math.max(f.v, n) : f.v + n; if (f.v < f.of) return; f.v = f.of; f.done = true; H.msg('CHALLENGE DONE', f.n, '#ffd23a', 2200); GU.own('clamp', .8); }
  function feat(dt, sp, road, boost, slip) { if (sp > 1) { did('far', sp * dt / 1000); if (!road && !G.me.air) did('rough', sp * dt / 1000); } did('fast', sp * 3.6, true); if (Math.abs(slip) > .16 && sp > 10 && !G.me.air) did('drift', dt); if (boost) did('boost', dt); }
  /** The carrier is solid once you are off it. */
  function hull(px, pz, c) { const T = G.sim.truck; if (G.sim.t - (c.at || 0) < 1.6) return [px, pz]; const s = Math.sin(T.h), q = Math.cos(T.h), dx = px - T.x, dz = pz - T.z, u = dx * s + dz * q, o = dx * q - dz * s; if (Math.abs(u) > 41 || Math.abs(o) > 8.6 || Math.abs(c.y - T.y) > 6) return [px, pz]; const eu = 41 - Math.abs(u), eo = 8.6 - Math.abs(o); if (eu < eo) { const k = Math.sign(u) * eu; return [px + s * k, pz + q * k]; } const k = Math.sign(o) * eo; v *= .97; return [px + q * k, pz - s * k]; }
  function dust(c, k, n = 0) { const s = Math.sin(c.h), q = Math.cos(c.h), o = (Math.random() < .5 ? -1 : 1) * .8, r = n ? Math.random() * 6.28 : 0; G.sys.puff('dust', c.x - s * 1.5 + q * o + Math.sin(r) * n, c.y + .25, c.z - q * 1.5 - s * o + Math.cos(r) * n, s * c.v * .12 + (Math.random() - .5) * 2 + Math.sin(r) * 3 * n, .7 + Math.random(), q * c.v * .12 + (Math.random() - .5) * 2 + Math.cos(r) * 3 * n, .55 * k, 2.6 * k, .7 + Math.random() * .5); }

  // ------------------------------------------------------------------ guns
  const eye = (c) => c.y + 1.6, sight = (a, b) => !G.sim.veiled(a, b) && !WD.blocked(G.sim.w, a.x, eye(a), a.z, b.x, b.y + 1, b.z), more = (w) => Math.max(46, w.reach * 1.2);
  const seenAt = new Map();
  /** Can the camera's car see that one? Asked often, worked out a few times a second. */
  function seen(o) { const e = seenAt.get(o.id); if (e && e[0] > G.t) return e[1]; const yes = o.team === G.me.team || G.sim.found(G.me.team, o) || sight(G.view, o); seenAt.set(o.id, [G.t + .2 + Math.random() * .15, yes]); return yes; }
  /** Enemies that show on the round map: near, shooting, or found by a scan. */
  function known(o) { const c = G.view, d = hyp(o.x - c.x, o.z - c.z); return d < 42 && !G.sim.veiled(c, o) || G.sim.found(G.me.team, o) || (G.sim.sweeps[G.me.team] || 0) > G.sim.t || d < 260 && G.sim.t - (G.loud.get(o.id) || -99) < 3 || c.on > 0 && c.K.kind === 'scan' && d < 420; }
  /** On foot it is the cross in the middle that counts: whoever stands under it, or close enough for a thumb. (eye4 is where our camera stands; `cam` itself is elsewhere while the match is worked out.) */
  function aimFoot(reach) {
    const c = G.me, F = G.fw; G.lock = null; if (!F) return; const p = eye4, u = Math.cos(F.pitch), dx = Math.sin(F.yaw) * u, dy = Math.sin(F.pitch), dz = Math.cos(F.yaw) * u, z = window.SCOPE && SCOPE.view > .5; let bd = 1;
    for (const o of G.sim.cars) { if (o.team === c.team || o.state !== 'live' && o.state !== 'down' || hyp(o.x - c.x, o.z - c.z) > reach) continue; const ax = o.x - p.x, ay = o.y + mid(o) - p.y, az = o.z - p.z, l = ax * dx + ay * dy + az * dz; if (l < .5) continue; const e = Math.sqrt(Math.max(0, ax * ax + ay * ay + az * az - l * l)) / (z ? 1.2 + l * .008 : 1.7 + l * (touch ? .06 : .02)); if (e < bd && sight(c, o)) { bd = e; G.lock = o; } }
  }
  function aimAt(reach) {
    const c = G.me, near = G.eye && window.SCOPE && SCOPE.u > .3, cone = c.foot > 0 ? .5 : .8, far = (reach || more(G.rig.arm)) * (near ? G.kit.far : 1); let b = null, bd = 1e9; for (const o of G.sim.cars) { if (o.team === c.team || o.state !== 'live' && o.state !== 'down') continue; const d = hyp(o.x - c.x, o.z - c.z); if (d > far) continue; const a = Math.abs(ang(Math.atan2(o.x - c.x, o.z - c.z) - h)); let score = d * (a < .65 ? 1 : a < 1.4 ? 1.8 : 2.8) * (o.state === 'down' ? 2 : 1) - (o === G.lock ? 9 : 0); if (near) { score = a * 260 + d * .3 - (o === G.lock ? 14 : 0); if (a > cone) continue; } if (a > .8 && d > 65 || score > bd || !sight(c, o)) continue; bd = score; b = o; } G.lock = b;
  }
  /** Whether we look through the sight now, and what the weapon in use has on it (G.kit). A new magazine or getting in or out ends it for a moment. */
  function aiming(dt) {
    const c = G.me, foot = c.foot > 0, w = foot ? HANDS.cur() : G.rig.arm; if (!window.SCOPE) { G.kit = { zoom: 1, mag: 0, load: 0, steady: 1, reach: 1, kick: 1, quick: 1, quiet: 1, walk: 1, far: 1 }; return; } if (G.kitOf !== w.id) { G.kitOf = w.id; G.kit = PARTS.stats(w.id); } if (G.eyeFoot !== foot) { G.eyeFoot = foot; G.eye = false; G.load = 0; G.mag = G.kit.mag; }
    const can = c.state === 'live' && G.view === c && !G.tk && !G.go && !G.over && c.kitT <= 0 && !(foot && w.kind === 'blade') && c.inRig < 0; if (!can) G.eye = false; const o = G.lock; SCOPE.tick(dt, { on: G.eye && can && !G.load && !menu(), id: w.id, foot, stats: G.kit, dist: o ? hyp(o.x - c.x, o.z - c.z) : 0 });
  }
  /** The driver's other weapon comes to hand: a second body that already holds it steps in. What was left in the magazine stays in it. */
  function swapHands() {
    if (!G.foot2 || !HANDS.two()) return false; const M = G.mags = G.mags || {}; M[HANDS.cur().id] = G.mag; HANDS.swap(); const o = G.foot; G.foot = G.foot2; G.foot2 = o; o.visible = false; const w = HANDS.cur(); G.eye = false; G.load = 0; G.out = 0; G.struck = null; G.left = G.want = 0; G.handCd = .4; G.kitOf = w.id; if (window.PARTS) G.kit = PARTS.stats(w.id); G.mag = M[w.id] == null ? G.kit.mag : Math.min(M[w.id], G.kit.mag); return true;
  }
  /** One thing out of the box we stand at. For a weapon on foot the stowed one stays there, unless a hand was free. */
  function pick(i, n) {
    if (!G) return; const b = G.sim.crates[i], o = b && b.hold && b.hold.find((q) => q.n === n); if (!o) return; let was; if (o.k === 'hand') { const p = HANDS.cur(), q = HANDS.two(); if (p.id === o.id || q && q.id === o.id) return GU.own('empty', .4); if (p.id !== HANDS.D.FREE && q && q.id !== HANDS.D.FREE) was = q.id; }
    if (!G.sim.take(G.id, i, n, was)) GU.own('empty', .4);
  }
  /** Something out of the trunk is used. */
  function useIt(k) { if (G && !G.sim.use(G.id, k)) GU.own('empty', .4); }
  /** One thing out of the trunk: a medkit, a weapon of the car or one of the driver's. The last weapon of each stays. */
  function toss(k, id) {
    if (!G) return; if (k === 'hand') { const q = HANDS.two(); if (!q || !G.foot2) return GU.own('empty', .4); if (HANDS.cur().id === id && !swapHands()) return; }
    if (!G.sim.toss(G.id, k, id)) return GU.own('empty', .4); if (k === 'hand') { HANDS.lend({ on: HANDS.cur().id, two: null }); if (G.foot2) { G.root.remove(G.foot2); G.foot2.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); G.foot2 = null; } }
  }
  /** On the way in: another weapon for the hands (0 in them, 1 stowed), for this match only. */
  function armHand(i, id) {
    if (!G || !HANDS.own(id)) return false; const p = HANDS.cur(), q = HANDS.two(); if ((i ? q && q.id : p.id) === id) return false; if (!HANDS.lent) HANDS.lend({ on: p.id, two: q && q.id });
    if ((i ? p.id : q && q.id) === id) return !!(q && swapHands()); if (i) HANDS.lent.two = id; else HANDS.lent.on = id; hold(!i); return true;
  }
  /** The match says something of ours went into a box or came out of one. */
  function stash(e) {
    if (e.k === 'small') { GU.own('clamp', .35, 1.5); return; } GU.own('clamp', .7); if (e.out) return; if (e.k === 'gun') GU.own('ratchet', .5, 1.2); if (e.k === 'hand' && window.HANDS) { const p = HANDS.cur(), q = HANDS.two(); if (!HANDS.lent) HANDS.lend({ on: p.id, two: q && q.id }); const first = p.id === HANDS.D.FREE; if (first) HANDS.lent.on = e.w; else HANDS.lent.two = e.w; hold(first); }
    if (!(G.boxes || (G.boxes = new Set())).has(e.i)) { G.boxes.add(e.i); if (window.MODES) MODES.count('crate'); if (window.RIFTCOACH) RIFTCOACH.crate(); }
  }
  /** A new body for the driver that holds what is in the hand (first) or stowed. The model of the weapon may still be on its way. */
  function hold(first) {
    const g = G, q = first ? HANDS.cur() : HANDS.two(); if (g.mags) delete g.mags[q.id]; if (first) { g.kitOf = ''; g.eyeFoot = null; g.load = 0; }
    const go = () => {
      if (G !== g) return; const now = HANDS.cur().id === q.id ? 'foot' : HANDS.two() && HANDS.two().id === q.id ? 'foot2' : ''; if (!now) return; const old = g[now], b = now === 'foot' ? makeFootDriver() : HANDS.second(makeFootDriver); b.visible = false; if (old) { b.position.copy(old.position); b.rotation.copy(old.rotation); b.visible = old.visible; g.root.remove(old); old.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); } g[now] = b; g.root.add(b);
      if (q.kind === 'blade') { if (g.trail) { g.root.remove(g.trail); } g.trail = HANDS.trail(q.hue); g.root.add(g.trail); if (g.nick) g.root.remove(g.nick); g.nick = HANDS.nick(q.hue); g.root.add(g.nick); }
    };
    if (window.IRONS && IRONS.has(q.id)) IRONS.get(q.id).then(go, go); else setTimeout(go, 0);
  }
  /** The other weapon: of the car in the car, of the driver on foot. hands: the driver's own, chosen in the trunk. */
  function swap(hands) {
    const c = G.me, foot = c.foot > 0, ok = foot || hands ? swapHands() : G.sim.swap(G.id); if (!ok) { GU.own('empty', .4); return H.msg('NO SECOND WEAPON', '', '#ffb03a', 1300); }
    GU.own('clamp', .5); if (!foot) GU.own('ratchet', .3); if (foot) H.msg(H.esc(HANDS.cur().name).toUpperCase(), 'In your hands', '#fff', 900);
  }
  /** On foot: a new magazine, if there is anything to put in it. */
  function reload() { const w = HANDS.cur(), c = G.me, a = G.foot && G.foot.userData.arms; if (!a || !a.load || w.kind === 'blade' || !(c.foot > 0) || G.load || G.mag >= G.kit.mag) return; if (c.ammo < w.use * (G.mag + 1)) return GU.own('empty', .4); G.load = G.kit.load; a.load(G.kit.load); }
  /** Nobody shoots in the first second out of a gate. */
  function guns(dt) { const f = K.fire; if (G.me.safe > G.sim.t) K.fire = false; try { guns1(dt); } finally { K.fire = f; } }
  function guns1(dt) {
    aiming(dt); const c = G.me, r = G.rig, S = G.kit; if (c.foot > 0 || c.inRig >= 0) G.had = null; if (c.foot > 0) { GU.aim(r, 0, 0, dt, false); return onFoot(dt); } if (c.inRig >= 0) return cannon(dt); if (G.had != null && c.ammo > G.had + SM.DRUM * .2 && c.state === 'live') GU.own('load', .55); G.had = c.ammo; G.aimYaw = G.aimPit = 0; if (c.weapon !== r.arm.id && c.state !== 'out') { GU.remove(car); G.rig = GU.fit(car, curCar, null, c.weapon); G.rig.up = .2; GU.own('clamp', .6); return; }
    G.lockT -= dt; if (G.lockT <= 0) { G.lockT = .14; if (c.state === 'live') aimAt(); else G.lock = null; } if (G.lock && G.lock.state === 'out') G.lock = null;
    const w = r.arm, o = G.lock, ok = c.state === 'live' && c.emp <= 0 && c.kitT <= 0 && r.up >= 1, vx = Math.sin(va) * v, vz = Math.cos(va) * v; let yaw = 0, pit = -G.px * .6; if (o) { const p = GU.lead(c.x, c.z, o.x, o.z, Math.sin(o.h) * o.v - vx, Math.cos(o.h) * o.v - vz, SPEED * w.speed); yaw = ang(Math.atan2(p[0] - c.x, p[1] - c.z) - h); pit = Math.atan2(o.y + mid(o) - .05 - c.y - r.y - .37, Math.max(4, hyp(o.x - c.x, o.z - c.z) - 1)) + G.px * Math.cos(yaw) - G.rz * Math.sin(yaw); } else { const q = fuelAhead(c); if (q) { yaw = ang(Math.atan2(q.x - c.x, q.z - c.z) - h); pit = Math.atan2(q.y + .7 - c.y - r.y - .37, Math.max(4, hyp(q.x - c.x, q.z - c.z) - 1)); } }
    const near = window.SCOPE && SCOPE.view > .6, fire = ok && !!K.fire && c.ammo >= w.use; GU.aim(r, yaw, pit, dt, fire); r.cd -= dt; if (K.fire && ok && c.ammo < w.use && G.t - G.at > .6) { G.at = G.t; GU.own('empty', .7); H.msg('OUT OF AMMO', '', '#ff7a6a', 1200); }
    if (!fire || r.cd > 0 || o && Math.abs(ang(yaw - r.yaw)) > (w.kind === 'rail' ? .04 : .35)) return; r.cd = w.cd; if (!G.sim.spend(G.id, w.use)) return;
    const real = r.pitch; r.pitch = real - (o ? G.px * Math.cos(yaw) - G.rz * Math.sin(yaw) : 0); G.sys.shoot(r, { x: c.x, y: c.y, z: c.z, h, vx, vz }, c, { speed: SPEED, spread: (.008 + Math.min(.02, Math.abs(v) * .0003) * S.walk) * (near ? .6 : 1) * (c.mods.grip ? .55 : 1), at: o, dim: near, far: more(w) / w.reach * (near ? S.far : 1) }); tell(r.yaw, r.pitch, 0); r.pitch = real; GU.own(w.snd, w.kind === 'beam' ? .32 : .48); if (w.kind !== 'beam' && w.kind !== 'flame') { G.imp.lit(c.x + Math.sin(h) * 3, ground(c.x, c.z, c.y + 1), c.z + Math.cos(h) * 3, w.cd > .3 ? 17 : 13); G.imp.fired(.36, w.cd > .3 ? .75 : .95); } shake = Math.max(shake, w.kind === 'beam' || w.kind === 'flame' ? .015 : w.cd > .5 ? .13 * S.kick : .04 * S.kick); if (near) SCOPE.kick(w.cd > .5 ? 1 : .22);
  }
  /** The tank's gun. The turret goes to whoever we have; without a rival it points ahead. One shell, then the loader needs his time. */
  function cannon(dt) {
    const c = G.me, w = RIFTTANK.CANNON, g = G.rigMeshes && G.rigMeshes[c.inRig], u = g && g.userData; if (!u) return; const was = G.shell || 0; G.shell = Math.max(0, was - dt); if (was > 1.35 && G.shell <= 1.35) GU.own('shell', .7);      // the loader: the breech is shut as the gun is ready
    G.lockT -= dt; if (G.lockT <= 0) { G.lockT = .14; if (c.state === 'live') aimAt(w.reach); else G.lock = null; } if (G.lock && G.lock.state === 'out') G.lock = null;
    const o = G.lock, from = u.muzzle(muz), vx = Math.sin(va) * v, vz = Math.cos(va) * v, sp = SPEED * w.speed; let yaw = 0, pit = .01; if (o) { const p = GU.lead(from.x, from.z, o.x, o.z, Math.sin(o.h) * o.v - vx, Math.cos(o.h) * o.v - vz, sp); yaw = ang(Math.atan2(p[0] - c.x, p[1] - c.z) - h); pit = Math.atan2(o.y + mid(o) - from.y, Math.max(4, hyp(o.x - from.x, o.z - from.z))) + (u.p || 0) * Math.cos(yaw) + (u.r || 0) * Math.sin(yaw); }
    u.aim(yaw, pit, dt); if (!K.fire || G.shell || c.state !== 'live' || c.emp > 0 || c.kitT > 0 || o && Math.abs(ang(yaw - u.yaw)) > .06) return; if (!G.sim.spend(G.id, w.use)) return; G.shell = w.cd; if (WD.blocked(G.sim.w, c.x, from.y, c.z, from.x, from.y, from.z)) { from.x = c.x; from.z = c.z; } /* the barrel pokes through a wall: the shell meets it */ shell(c, u, h + u.yaw, o ? Math.atan2(o.y + mid(o) - from.y, Math.max(4, hyp(o.x - from.x, o.z - from.z))) : .01, vx, vz, from);
    GU.own('cannon', .95, .55); GU.own('blast', .5, 1.3); shake = Math.max(shake, .34); G.kx -= Math.sin(h + u.yaw) * 1.6; G.kz -= Math.cos(h + u.yaw) * 1.6;
  }
  /** A shell leaves the barrel at p: the flash, the smoke, the dust it blows off the ground. Ours does harm when it bursts (boom), one of somebody else's is only seen. */
  function shell(c, u, a, pit, vx, vz, p, show) {
    const w = RIFTTANK.CANNON, s = Math.sin(a), q = Math.cos(a), was = G.sys.bullets.length; u.fire(); HR.arm = w; HR.yaw = 0; HR.pitch = pit; G.sys.shoot(HR, { x: p.x, y: p.y, z: p.z, h: a, vx, vz }, c, { speed: SPEED, spread: .002, far: 1.2, later: 1 }); if (show) for (const b of G.sys.bullets.slice(was)) b.show = true;
    G.sys.puff('blast', p.x + s * .5, p.y, p.z + q * .5, 0, 0, 0, 2, 5.2, .1); for (let i = 0; i < 4; i++) G.sys.puff('fire', p.x + s * i * .4, p.y, p.z + q * i * .4, s * (9 - i), .6, q * (9 - i), .5, 1.6, .16 + i * .04); for (let i = 0; i < 7; i++) { const e = (i % 2 ? 1 : -1) * (2 + i * .5); G.sys.puff('smoke', p.x, p.y, p.z, s * (3 + i) + q * e, .6 + Math.random(), q * (3 + i) - s * e, .4, 2.6, 1 + Math.random() * .5); } const f = ground(p.x, p.z, p.y); for (let i = 0; i < 6; i++) { const e = i / 6 * 6.28; G.sys.puff('dust', p.x + Math.sin(e), f + .3, p.z + Math.cos(e), Math.sin(e) * 5, .7, Math.cos(e) * 5, .6, 3.2, .9); } G.imp.lit(p.x + s * 2, f, p.z + q * 2, 26);
  }
  /** The driver's own weapon (HANDS), out of the car. A gun takes its bullets from the car's drum; a blade reaches whoever is near when it passes through. */
  const muz = new X.Vector3(), HR = { side: 0, bars: [], fl: { position: {}, scale: { setScalar() {} }, material: {} }, y: -.37, z: 0, muz: 0, mx: 0 };
  function onFoot(dt) {
    const c = G.me, w = HANDS.cur(), S = G.kit, ud = G.foot && G.foot.userData, arms = ud && ud.arms; if (!arms) return; const sees = window.SCOPE && SCOPE.view > .6; arms.soft = S.kick; arms.quiet = S.quiet; if (window.SCOPE) SCOPE.hush = S.quiet < 1; if (G.out > 0 && (G.out -= dt) <= 0) { G.out = 0; const p = ud.rifle.userData.works; if (sees) muz.set(.10, -.07, -.5).applyMatrix4(cam.matrixWorld); else { ud.rifle.updateWorldMatrix(true, false); muz.fromArray(p && p.port || [-.03, .02, .04]).applyMatrix4(ud.rifle.matrixWorld); } if (!sees || SCOPE.zoom < 1.5) G.sys.eject(muz.x, muz.y, muz.z, h, Math.sin(h) * v * .6, Math.cos(h) * v * .6, (w.casing || .32) * (sees ? .55 : 1), ground(c.x, c.z, c.y + 1)); } if (G.load > 0 && (G.load -= dt) <= 0) { G.load = 0; G.mag = Math.min(S.mag, Math.floor(c.ammo / w.use)); } if (S.mag) G.mag = Math.min(G.mag, Math.floor(c.ammo / w.use)); const cutting = w.kind === 'blade', ok = c.state === 'live' && c.emp <= 0 && c.kitT <= 0;
    G.lockT -= dt; if (G.lockT <= 0) { G.lockT = .08; if (c.state !== 'live') G.lock = null; else if (cutting) aimAt(14); else aimFoot(w.reach * S.reach * 1.1); } if (G.lock && G.lock.state === 'out') G.lock = null;
    const o = G.lock, d = o ? hyp(o.x - c.x, o.z - c.z) : 0; const F = G.fw, up0 = F ? F.pitch : 0; let yaw = 0, pit = up0; if (o) { const p = cutting ? [o.x, o.z] : GU.lead(c.x, c.z, o.x, o.z, Math.sin(o.h) * o.v, Math.cos(o.h) * o.v, SPEED * w.speed); yaw = ang(Math.atan2(p[0] - c.x, p[1] - c.z) - h); pit = Math.atan2(o.y + mid(o) - c.y - 1.35, Math.max(2, d)); } const near = !cutting || d < 8; G.aimYaw = o && near && Math.abs(yaw) < 1.6 ? yaw : 0; G.aimPit = o && near ? pit : up0; if (G.eye) arms.hot = Math.max(arms.hot, .2);
    G.handCd = Math.max(0, (G.handCd || 0) - dt); const fire = ok && !!K.fire;
    if (cutting) {
      // One tap is three cuts. A tap while they still run is kept for a moment, and the next three follow.
      if (fire && !G.tapped) G.want = .45; G.tapped = fire; G.want = Math.max(0, (G.want || 0) - dt); if (!ok || G.t - (G.cutT || 0) > .3) G.left = 0; if (!ok) G.want = 0; G.cutT = G.t;
      if ((G.left > 0 || G.want > 0 || fire) && !G.handCd) {
        const first = !(G.left > 0); if (first) { G.left = 3; G.want = 0; } G.left--; arms.slash(first); const last = arms.step % 3 === 2; G.handCd = w.cd * (arms.beat || 1); G.struck = []; G.sim.swing(G.id, arms.step || 0); GU.own('swish', last ? .8 : .6, clamp(Math.sqrt(.62 / w.cd), .74, 1.2) * (last ? .78 : [.96, 1.08, 1, 1.02, 1.12, 1][arms.step || 0]) * (.95 + Math.random() * .1)); if (last) GU.own('swish', .4, .55);
        // A step in: whoever is a little too far away is reached all the same.
        G.dash = null; const F = G.fw; if (o && F && !F.air && !F.over && !(F.slide > 0)) { const stop = o.alien ? SWARM.KIND[o.alien].r + .9 : o.foot > 0 ? 1.35 : 2.5, go = d - stop, off = Math.abs(ang(Math.atan2(o.x - c.x, o.z - c.z) - h)); if (go > .1 && go < (last ? 4.4 : 2.8) && off < 1 && Math.abs(o.y - c.y) < 1.6) G.dash = { o, stop, t: 0, T: last ? .30 : .18 }; }
      }
      if (arms.bite && G.struck) for (const q of G.sim.cars) { if (q === c || q.team === c.team || q.state !== 'live' && q.state !== 'down' || G.struck.includes(q) || hyp(q.x - c.x, q.z - c.z) > w.reach + (q.alien ? SWARM.KIND[q.alien].r + .3 : 1.3) || Math.abs(q.y - c.y) > 2.4 || Math.abs(ang(Math.atan2(q.x - c.x, q.z - c.z) - h)) > (arms.step === 2 ? 4 : 1.35) || !sight(c, q)) continue; G.struck.push(q); strike( q.id, w.hit * (arms.power || 1)); const last = arms.step % 3 === 2, dd = hyp(q.x - c.x, q.z - c.z), n = Math.max(.6, dd - (q.foot > 0 ? .3 : 1.2)), sx = c.x + (q.x - c.x) / dd * n, sz = c.z + (q.z - c.z) / dd * n, sy = q.y + (q.alien ? Math.min(1.5, mid(q)) : q.foot > 0 ? 1.15 : .85); if (arms.step != null) { arms.stop = last ? .10 : .035; if (G.nick) G.nick.userData.at(sx, sy, sz, [.85, .75, .06, -.08, -.8, 1.5][arms.step] + (Math.random() - .5) * .2, last ? 1.9 : 1.35); } if (last) { G.sys.puff('blast', sx, sy, sz, 0, 0, 0, .5, 1.7, .08); GU.own('slam', .45, 1.35); } if (q.foot > 0) GU.own('whack', .5, last ? .8 : 1); const k = Math.min(1.6, d || 1.6) / Math.max(.1, hyp(q.x - c.x, q.z - c.z)); for (let i = 0; i < 3; i++) G.sys.spark(c.x + (q.x - c.x) * k + (Math.random() - .5) * .5, c.y + .7 + Math.random() * .6, c.z + (q.z - c.z) * k + (Math.random() - .5) * .5, .7 + Math.random() * .5); GU.own('crunch', .5, 1.2); GU.own('ping', q.foot > 0 ? .2 : .5, .8); shake = Math.max(shake, last ? .24 : .12); }
      return;
    }
    if (fire && c.ammo < w.use) { if (G.t - G.at > .6) { G.at = G.t; GU.part('dry', .8); H.msg('OUT OF AMMO', '', '#ff7a6a', 1200); } return; }
    if (S.mag && G.mag <= 0 && !G.load) reload(); if (G.load) return;
    if (!fire || G.handCd > 0) { if (fire) arms.hot = Math.max(arms.hot, .3); return; } if (!(G.sim.spend(G.id, w.use))) return; G.handCd = w.cd; G.mag--; arms.fire(); { const f = (w.cd > .5 ? 1 : .55) * (S.quiet < 1 ? .35 : 1); G.imp.lit(c.x + Math.sin(h) * 1.1, ground(c.x, c.z, c.y + 1), c.z + Math.cos(h) * 1.1, 6.5 * f); G.imp.fired(.34 * S.quiet, w.cd > .5 ? .8 : 1.05); } if (F) FW.kick(F, (w.cd > .5 ? .02 : .0042) * S.kick);
    if (sees) SCOPE.muzzle(muz, cam); else { ud.rifle.updateWorldMatrix(true, false); muz.fromArray(ud.rifle.userData.hold.muz).applyMatrix4(ud.rifle.matrixWorld); } let vy = up0, a = h + G.aimYaw; if (!o && F) { const far = looksAt(F.yaw, up0), u = Math.cos(up0) * far, tx = eye4.x + Math.sin(F.yaw) * u - muz.x, tz = eye4.z + Math.cos(F.yaw) * u - muz.z; a = Math.atan2(tx, tz); vy = Math.atan2(eye4.y + Math.sin(up0) * far - muz.y, hyp(tx, tz)); } if (o) { a = Math.atan2(o.x - muz.x, o.z - muz.z); if (Math.abs(ang(a - h)) > 1.6) a = h; else { const p = GU.lead(muz.x, muz.z, o.x, o.z, Math.sin(o.h) * o.v, Math.cos(o.h) * o.v, SPEED * w.speed); a = Math.atan2(p[0] - muz.x, p[1] - muz.z); vy = Math.atan2(o.y + mid(o) - muz.y, Math.max(2, d - 1)); } }
    tell(ang(a - h), vy, S.quiet < 1); HR.arm = w; HR.yaw = 0; HR.pitch = vy; G.sys.shoot(HR, { x: muz.x, y: muz.y, z: muz.z, h: a }, c, { speed: SPEED, spread: (.004 + Math.min(.012, Math.abs(v) * .0015) * S.walk) * S.steady * (sees ? .55 : 1) * (c.mods.grip ? .55 : 1), at: o, far: S.reach * (sees ? S.far : 1), later: 1 }); if (!sees) { const f = (w.cd > .5 ? 1.5 : 1) * (S.quiet < 1 ? .3 : 1); G.sys.puff('blast', muz.x + Math.sin(a) * .1, muz.y, muz.z + Math.cos(a) * .1, 0, 0, 0, .55 * f, 1.25 * f, .06); } G.out = w.brass ? w.cd > .5 ? .38 : .001 : 0; if ((!sees || SCOPE.zoom < 1.5) && (w.cd > .3 || Math.random() < .45)) { const f = 1.2 + Math.random(); G.sys.puff('smoke', muz.x + Math.sin(a) * .06, muz.y, muz.z + Math.cos(a) * .06, Math.sin(a) * f, .5, Math.cos(a) * f, .04, w.cd > .3 ? .6 : .26, w.cd > .3 ? .7 : .4); } GU.hand(w, (w.cd > .5 ? .5 : .36) * S.quiet, 1, S.quiet < 1); if (sees) SCOPE.kick((w.cd > .5 ? 1 : .24) * S.kick); if (w.pump) setTimeout(() => GU.part(w.kind === 'pellet' || w.rec === 'lever' ? 'rack' : 'turn', .5, w.rec === 'lever' ? 1.3 : 1.05), 330); shake = Math.max(shake, (w.cd > .5 ? .10 : .025) * S.kick);
  }
  /** A hit of ours. On foot the levels of the driver's weapon count, in the car the match adds those of the roof weapon. */
  const strike = (to, n, how) => G.sim.hit(G.id, to, G.me.foot > 0 ? n * RC.lift(HANDS.cur().id, G.me.lv[HANDS.cur().id]) : n, how);
  /** How far away the thing under the crosshair is, so that a shot from the hip ends there and not beside it. Never nearer than a few steps ahead of the driver. */
  function looksAt(yaw, up) {
    const cp = Math.cos(up), sx = Math.sin(yaw) * cp, sy = Math.sin(up), sz = Math.cos(yaw) * cp, near = hyp(eye4.x - G.me.x, eye4.z - G.me.z) + 2.5, X0 = eye4.x + sx * near, Y0 = eye4.y + sy * near, Z0 = eye4.z + sz * near, L = 70 - near, q = WD.strike(G.sim.w, X0, Y0, Z0, X0 + sx * L, Y0 + sy * L, Z0 + sz * L); let d = q ? near + q.t * L : 70;
    for (let s = near; s < d; s += Math.max(.5, s * .06)) if (eye4.y + sy * s < ground(eye4.x + sx * s, eye4.z + sz * s, Y0)) { d = s; break; } return d;
  }
  /** How heavy a shot looks: 1 a rifle, 3 a cannon. */
  const weigh = (b) => b.k === 'shell' || b.k === 'rail' ? 3 : b.k === 'pellet' ? .6 : 1;
  /** A shot ends in a wall. A beam only leaves a mark now and then. */
  function sticks(b, x0, y0, z0, dx, dz, q) {
    const y = y0 + (b.y - y0) * q.t, X1 = x0 + dx * q.t, Z1 = z0 + dz * q.t; if (b.k === 'rocket') { b.x = X1 + q.nx * .3; b.z = Z1 + q.nz * .3; b.y = y; return; } b.u = q.t; if (q.t <= 0 || b.k === 'beam' && Math.random() > .12) return; G.imp.end(G.imp.wallOf(q.s), X1, y, Z1, q.nx, 0, q.nz, weigh(b), G.imp.even(q.s));
  }
  /** A shot comes down on the ground, or on a wall before that. Says whether it was dealt with here. */
  function lands(b, x0, y0, z0, dx, dz, wall) {
    let a = 0, c = 1; for (let i = 0; i < 6; i++) { const t = (a + c) / 2; if (y0 + (b.y - y0) * t < ground(x0 + dx * t, z0 + dz * t, y0) + .02) c = t; else a = t; }
    if (wall && wall.t < c) { sticks(b, x0, y0, z0, dx, dz, wall); return true; } if (b.k === 'rocket') return false; b.u = c; if (b.k === 'beam' && Math.random() > .12) return true;
    const X1 = x0 + dx * c, Z1 = z0 + dz * c, f = WD.floor(G.sim.w, X1, Z1, y0), y = f.y, deck = !!f.d, sx = ground(X1 - .4, Z1, y + .6) - ground(X1 + .4, Z1, y + .6), sz = ground(X1, Z1 - .4, y + .6) - ground(X1, Z1 + .4, y + .6), ok = Math.abs(sx) < 1.2 && Math.abs(sz) < 1.2, l = ok ? Math.hypot(sx, .8, sz) : 1, what = G.imp.groundOf(X1, Z1, y, deck);
    G.imp.end(what, X1, what === 'water' ? .05 : y, Z1, ok ? sx / l : 0, ok ? .8 / l : 1, ok ? sz / l : 0, weigh(b)); return true;
  }
  /** How high above the ground one aims at somebody: a car, a person, one of the aliens. */
  const mid = (o) => window.SWARM ? SWARM.midOf(o) : .8;
  const fuelOff = (q, x, z) => hyp(Math.max(0, Math.abs(x - q.x) - q.a), Math.max(0, Math.abs(z - q.z) - q.b));
  /** The fuel drums straight ahead, when nobody is in the sights: the gun on the roof looks down at them. */
  function fuelAhead(c) { const R = G.sim.raid; if (!R || !R.drums.length || !STATION.within(c.x, c.y, c.z)) return null; let b = null, bd = 60; for (const q of R.drums) { const d = hyp(q.x - c.x, q.z - c.z); if (!q.blown && d < bd && fuelOff(q, c.x, c.z) > 4 && Math.abs(ang(Math.atan2(q.x - c.x, q.z - c.z) - h)) < .16) { b = q; bd = d; } } return b; }
  /** Shots that land right beside fuel drums set them off. */
  function fuelBy(x, y, z, r) { const R = G.sim.raid; if (R) R.drums.forEach((q, i) => { if (!q.blown && Math.abs(y - q.y) < 5 && fuelOff(q, x, z) < r) R.ignite(i, G.id); }); }
  /** A shot of ours on its way: whom does it meet, and what is in between. */
  function meets(b, x0, z0, x1, z1) {
    const dx = x1 - x0, dz = z1 - z0, L = dx * dx + dz * dz || 1e-6, wide = 1.4 + (b.k === 'flame' ? .8 : 0), own = b.o === G.me && !b.show, sh = G.sim.fields.length ? G.sim.shielded(b.o.team, x0, b.py == null ? b.y : b.py, z0, x1, b.y, z1) : -1; let to = null, tu = 2;
    for (const o of G.sim.cars) { if (o === b.o || o.team === b.o.team || o.state !== 'live' && o.state !== 'down') continue; const u = clamp(((o.x - x0) * dx + (o.z - z0) * dz) / L, 0, 1); const off = hyp(o.x - x0 - dx * u, o.z - z0 - dz * u), by = b.py == null ? b.y : b.py + (b.y - b.py) * u; if ((o.alien ? !SWARM.inside(o, off - (b.k === 'flame' ? .8 : 0), by) : off > (o.foot > 0 ? .85 + (b.k === 'flame' ? .8 : 0) : wide) || Math.abs(by - o.y - mid(o)) > (o.foot > 0 ? 1.15 : 1.7)) || sh >= 0 && u > sh) continue; if (own && b.hits && b.arm.pierce) { if (!b.hits.includes(o)) { b.hits.push(o); G.sys.burst(o.x, o.y + mid(o), o.z, .5); strike( o.id, b.d); } } else if (u < tu) { tu = u; to = o; } }
    if (to) { b.u = tu; const px = x0 + dx * tu, pz = z0 + dz * tu; if (b.k === 'rocket') { b.x = px; b.z = pz; b.on = to; return true; } if (b.k !== 'flame') { const l = Math.sqrt(L); if (!to.alien) { G.sys.spark(px, b.y, pz, b.k === 'shell' ? 2 : 1.4); G.imp.body(px, b.y, pz, dx / l, dz / l, weigh(b)); } } if (own) { strike( to.id, b.d); if (to.alien) fuelBy(to.x, to.y, to.z, 1.8); } return true; }
    if (sh >= 0) { const q = b.py == null ? b.y : b.py, px = x0 + dx * sh, pz = z0 + dz * sh, py = q + (b.y - q) * sh, l = Math.sqrt(L); b.u = sh; if (window.RIFTSKILL) RIFTSKILL.struck(px, py, pz); if (b.k === 'rocket') { b.x = px - dx / l * .3; b.z = pz - dz / l * .3; b.y = py; } else if (b.k !== 'beam' || Math.random() < .2) { G.sys.spark(px, py, pz, 1.1); if (hyp(G.view.x - px, G.view.z - pz) < 40) GU.own('ping', .16, 1.5); } return true; }      // a rival's wall
    const y0 = b.py == null ? b.y : b.py, d1 = hyp(G.view.x - x1, G.view.z - z1), mine = b.o === G.me, wall = b.k !== 'flame' && (own || d1 < 130) ? WD.strike(G.sim.w, x0, y0, z0, x1, b.y, z1) : null;
    if (!mine && b.k !== 'beam' && b.o.team !== G.me.team && d1 < 40) { const u = clamp(((G.view.x - x0) * dx + (G.view.z - z0) * dz) / L, 0, 1); G.imp.past(Math.hypot(x0 + dx * u - G.view.x, z0 + dz * u - G.view.z, y0 + (b.y - y0) * u - G.view.y - 1.5)); }
    const low = b.y < ground(x1, z1, b.y) + .05; if (low && b.k !== 'flame' && d1 < 130 && lands(b, x0, y0, z0, dx, dz, wall)) return true;
    if (low) { if (b.k === 'shell' || b.k === 'pellet') { if (Math.random() < .5) G.sys.puff('dust', x1, b.y + .2, z1, 0, 1.6, 0, .2, 1, .35); } b.y = Math.max(b.y, ground(x1, z1, b.y) + .3); return b.k !== 'flame'; }
    if (own && G.sim.raid && G.sim.raid.drums.length) { const i = G.sim.raid.drumOn(x0, y0, z0, x1, b.y, z1); if (i >= 0) { G.sim.raid.ignite(i, G.id); return true; } }
    if (wall) { sticks(b, x0, y0, z0, dx, dz, wall); return true; }
    return own && WD.blocked(G.sim.w, x0, b.y, z0, x1, b.y, z1);
  }
  function boom(b, px, py, pz) { if (b.arm === (window.RIFTTANK || {}).CANNON) { G.sys.burst(px, Math.max(.6, py), pz, 1.9); const f = ground(px, pz, py + .5); for (let i = 0; i < 8; i++) { const e = i / 8 * 6.28; G.sys.puff('dust', px + Math.sin(e), f + .4, pz + Math.cos(e), Math.sin(e) * 7, 2 + Math.random() * 2, Math.cos(e) * 7, .8, 4, 1.2); } const n = hyp(G.view.x - px, G.view.z - pz); if (n < 40) shake = Math.max(shake, .4 * (1 - n / 40)); if (n < 190) GU.own('blast', Math.min(.8, 14 / Math.max(14, n)), .75); } { const f = ground(px, pz, py + .5); if (py - f < 2.5 && f > .02) G.imp.scorch(px, f, pz, 4.2); } const d0 = hyp(G.view.x - px, G.view.z - pz); if (d0 < 160) GU.own('blast', Math.min(.7, 9 / Math.max(9, d0))); if (d0 < 22) shake = Math.max(shake, .2 * (1 - d0 / 22)); if (b.o !== G.me || b.show) return; fuelBy(px, py, pz, b.arm.blast * .6); for (const o of G.sim.cars) { if (o === G.me || o.state !== 'live' && o.state !== 'down') continue; const d = hyp(o.x - px, o.z - pz); if (o === b.on) strike( o.id, b.d, 'gun'); else if (d < b.arm.blast) strike( o.id, b.d * .6 * (1 - d / b.arm.blast), 'gun'); } }
  let sndT = 0; const far2 = (c, w) => { const d = hyp(G.view.x - c.x, G.view.z - c.z), n = performance.now(); if (d > 190 || n - sndT < 60) return; sndT = n; GU.own(w.snd, Math.min(.42, 6 / Math.max(9, d)) * (w.kind === 'beam' ? .7 : 1), .94); };

  // ------------------------------------------------------------------ what the match says
  const slotOf = (c) => c === G.me ? null : G.slots.find((s) => s.c === c), near = (c, d) => hyp(G.view.x - c.x, G.view.z - c.z) < d, nm = (c) => `<b>${H.esc(c.name)}</b>`;
  const WAYS = { gun: 'shot', ram: 'rammed', shock: 'shockwave', emp: 'EMP', swarm: 'rockets', claw: 'claws', acid: 'acid', zone: 'the zone', water: 'drowned', crash: 'crashed', left: 'left', bleed: 'bled out' };
  function swarm(from, to, n, fake) { for (let k = 0; k < n; k++) setTimeout(() => { if (!G || !run || !from) return; const s = slotOf(from), r = from === G.me ? G.rig : s && s.rig; if (!r) return; const q = Object.assign({}, r, { arm: Object.assign({}, ARMDATA.weapon('hornets'), { hit: 0 }), bars: [], mx: .3, yaw: r.yaw + (k - n / 2) * .35, pitch: .35, fl: r.fl }), was = G.sys.bullets.length; G.sys.shoot(q, { x: from.x, y: from.y, z: from.z, h: from.h, vx: Math.sin(from.h) * from.v, vz: Math.cos(from.h) * from.v }, from, { speed: 95, at: to, far: 2.4 }); for (const b of G.sys.bullets.slice(was)) b.show = fake; if (from === G.me || near(from, 90)) GU.own('rocket', .4); }, k * 90); }
  function hear(e) {
    const M = G.sim, me = G.me, by = M.by, c = e.id != null ? by.get(e.id) : null, mineE = c === me; switch (e.t) {
      case 'open': GU.own('servo', .8); setTimeout(() => G && GU.own('hall', .5), 500); break;
      case 'deploy': if (mineE) { if (!G.began) { G.began = true; REP.start(); bring(); } x = c.x; z = c.z; h = va = c.h; v = c.v; G.px = -.2; G.kx = G.kz = 0; G.go = null; G.tk = stunt(c, STUNTS[Math.random() * STUNTS.length | 0]); G.blend = 0; nitro = 1; G.rig.up = -.5; GU.own('slam', .5); GU.own('rocket', .6); shake = .35; setTimeout(() => G && GU.deploy(), 700); } else { if (near(c, 200)) c.tk = stunt(c, STUNTS[(c.i * 7 + 3) % 4]); if (near(c, 90)) GU.own('thud', .35); } break;
      case 'gone': break;
      case 'zone': if (window.RADIO) RADIO.ring(e, M); if (window.ALARM) ALARM.zone(e, M, G.view); if (e.k === 'soon') { const p = WD.placeAt(M.zone.nx, M.zone.nz); H.msg(e.i ? 'NEW ZONE' : 'THE ZONE IS SET', p ? `Around ${p.n}` : '', '#fff', 2400); } else { H.msg('THE ZONE IS CLOSING', '', '#ff6a5a', 2400); GU.own('hall', .7, .7); } break;
      case 'drop': H.feed('SKYDROP inbound'); H.msg('SKYDROP INBOUND', '', '#ff5a4a', 2800); break;
      case 'landed': { const b = M.crates[e.i]; for (let i = 0; i < 14; i++) dust({ x: b.x, y: b.y, z: b.z, h: 0, v: 0 }, 1.8, 2.4); for (let i = 0; i < 8; i++) G.sys.spark(b.x + Math.random() * 2.4 - 1.2, b.y + .3, b.z + Math.random() * 2.4 - 1.2, 1.6); H.feed('SKYDROP has landed'); if (near(b, 1400)) H.msg('SKYDROP DOWN', '', '#c58bff', 2200); break; }
      case 'swing': if (!mineE && c) swung(c, e.n); break;
      case 'upgrade': if (mineE) { const w = ARMDATA.isWeapon(e.w) ? ARMDATA.weapon(e.w) : HANDS.D.of(e.w); GU.own('ratchet', .6, 1.3); GU.own('servo', .5); H.msg(`${H.esc(w.name).toUpperCase()} LEVEL ${e.n}`, `Hits ${Math.round(100 * (RC.lift(e.w, e.n) - 1))}% harder`, '#ffd23a', 1500); } break;
      case 'stash': if (mineE) stash(e); else if (near(c, 60)) GU.own('clamp', .2); break;
      case 'loot': if (near(c, 60)) GU.own('clamp', .2); break;
      case 'lob': if (window.LAUNCHER) LAUNCHER.shot(e); G.loud.set(c.id, M.t); break;
      case 'burst': if (window.LAUNCHER) shake = Math.max(shake, LAUNCHER.burst(e)); break;
      case 'use': if (mineE || near(c, 60)) { const q = mineE ? 1 : .3; if (e.k === 'potion' || e.k === 'drink') { GU.own('swish', .4 * q, 1.4); GU.own('servo', .5 * q, 1.8); } else if (e.k === 'band') GU.own('heal', .7 * q); else if (e.k === 'dome') GU.own('shieldon', .8 * q); else if (e.k === 'beacon') { GU.own('thud', .7 * q, 1.2); for (let i = 0; i < 14; i++) G.sys.puff('smoke', c.x + Math.random() - .5, c.y + 1 + i * .25, c.z + Math.random() - .5, 0, 3 + i * .3, 0, .4, 2.6, 2 + i * .12); } } if (e.k === 'scan' && c.team === me.team) { GU.own('ping', .7, .7); GU.own('servo', .6); seenAt.clear(); } break;
      case 'beast': case 'spit': case 'splat': if (window.BEASTS) BEASTS.told(e, G.view); break;
      case 'shot': { if (e.foot) { onLegs(c, by.get(e.to), e); break; } const o = by.get(e.to), s = slotOf(c); G.loud.set(c.id, M.t); if (!s || !s.rig || !s.b.g.visible || !o) break; const r = s.rig, w = r.arm; s.hot = .5; s.to = o; if (w.id !== e.w) break; const p = GU.lead(c.x, c.z, o.x, o.z, Math.sin(o.h) * o.v - Math.sin(c.h) * c.v, Math.cos(o.h) * o.v - Math.cos(c.h) * c.v, SPEED * w.speed); r.yaw = ang(Math.atan2(p[0] - c.x, p[1] - c.z) - c.h); r.pitch = Math.atan2(o.y + mid(o) - .05 - c.y - r.y - .37, Math.max(4, hyp(o.x - c.x, o.z - c.z) - 1)); const was = G.sys.bullets.length; G.sys.shoot(r, { x: c.x, y: c.y, z: c.z, h: c.h, vx: Math.sin(c.h) * c.v, vz: Math.cos(c.h) * c.v }, c, { speed: SPEED, spread: e.hit ? .012 : .05, at: e.hit ? o : null, far: 1.3 }); for (const b of G.sys.bullets.slice(was)) b.show = true; far2(c, w); break; }
      case 'shell': { G.loud.set(c.id, M.t); const g = G.rigMeshes[c.inRig], u = g && g.userData; if (!u || !g.visible) break; u.to = by.get(e.to); u.hot = 5; u.point(Math.atan2(e.x - c.x, e.z - c.z) - c.h, 0); const p = u.muzzle(muz), l = Math.max(4, hyp(e.x - p.x, e.z - p.z)); shell(c, u, Math.atan2(e.x - p.x, e.z - p.z), Math.atan2(e.y + .5 - p.y, l), 0, 0, p, true); far2(c, RIFTTANK.CANNON); break; }
      case 'reclaim': case 'board': c.sat = M.t; break;      // they are back at a wheel, or were taken back to their car just now: whatever happens next happens to the car
      case 'hurt': { const f = e.by != null ? by.get(e.by) : null; if (c.alien && window.BEASTS) BEASTS.hit(c, e.n, f, G.view); if (f && f !== me && f.human && f.inRig >= 0 && e.how === 'gun' && G.rigMeshes[f.inRig]) { const u = G.rigMeshes[f.inRig].userData; u.to = c; u.hot = 4; if (M.t - (u.shotAt || -9) > 1) { u.shotAt = M.t; u.point(Math.atan2(c.x - f.x, c.z - f.z) - f.h, 0); const p = u.muzzle(muz), a = Math.atan2(c.x - p.x, c.z - p.z); shell(f, u, a, Math.atan2(c.y + .8 - p.y, Math.max(4, hyp(c.x - p.x, c.z - p.z))), 0, 0, p, true); far2(f, RIFTTANK.CANNON); } } if (e.how !== 'zone' && e.how !== 'bleed') { const w = c === me ? null : G.walkers.find((q) => q.c === c), F = c === me ? me.foot > 0 && G.fw : w && w.F; if (F) { FW.struck(F, f ? c.x - f.x : Math.random() - .5, f ? c.z - f.z : Math.random() - .5, e.n / 26); if (c.state === 'live' && !e.armour) groan(c, 'hit'); } } if (c === G.view) { const cy = window._cy || 0, a = f ? ang(Math.atan2(f.x - c.x, f.z - c.z) - cy) : null; H.hurt(e.n, a == null ? null : -a); if (e.how !== 'zone') { shake = Math.max(shake, Math.min(.45, .05 + e.n * .012)); if (e.how === 'gun') GU.own(e.armour ? 'ping' : 'thud', .45); else if (e.how === 'claw') { GU.own(c.foot > 0 ? 'whack' : 'claw', .7); } else if (e.how === 'acid') GU.own('sizzle', .5); } } if (f === me && !mineE) { H.hit(); G.hits.set(c.id, performance.now()); if (window.HITS) HITS.hit(c, e.n, e); } else if (mineE && window.HITS && e.how !== 'zone' && e.how !== 'bleed') HITS.buzz(Math.round(Math.min(60, 16 + e.n * 2))); break; }
      case 'emp': if (near(c, 160)) { for (let i = 0; i < 5; i++) G.sys.spark(c.x + Math.random() * 2 - 1, c.y + .5 + Math.random(), c.z + Math.random() * 2 - 1, 1.6); } if (mineE) { H.msg('EMP', '', '#ff7a6a'); GU.own('empty', .9); } break;
      case 'power': { const k = e.k, n = near(c, 170); if (mineE) { H.msg(SM.POWERS[k].n, '', '#fff', 900); } if (!n) break; if (k === 'shock' || k === 'emp') { if (G.wave) { G.ring.position.y = c.y; const reach = k === 'shock' ? 27 : 36; G.wave.go(c.x, c.z, reach, M.cars.filter((o) => o !== c && o.state === 'live' && hyp(o.x - c.x, o.z - c.z) < reach).map((o) => ({ x: o.x, z: o.z, lift: o.y - c.y }))); } GU.own('blast', c === G.view ? .7 : .3); shake = Math.max(shake, c === G.view ? .3 : .1); } else GU.own('servo', c === G.view ? .7 : .25); break; }
      case 'skill': used(e, c, mineE); break;
      case 'swarm': swarm(c, by.get(e.to), 5, true); break;
      case 'shove': if (mineE && me.foot > 0 && G.fw) { const F = G.fw, k = .7; F.vx += e.x * k; F.vz += e.z * k; if (e.up > 1 && !F.over) { F.vy = e.up * .8; F.air = true; F.slide = 0; F.off = 9; } FW.struck(F, e.x, e.z, .9); shake = Math.max(shake, .4); } else if (mineE) { const s = Math.sin(va), q = Math.cos(va), a = e.x * s + e.z * q; v = clamp(v + a, -14, 80); G.kx += e.x - s * a; G.kz += e.z - q * a; if (e.up > 1) { c.vy = e.up; c.air = true; } if (e.w) { const B = G.bd || (G.bd = CB.body()); B.w = clamp(B.w + e.w, -4.5, 4.5); B.loose = Math.max(B.loose, Math.min(.9, .15 + Math.abs(e.w) * .22)); } shake = Math.max(shake, Math.min(.5, hyp(e.x, e.z) * .03)); } break;
      case 'bump': { const a = by.get(e.a), b = by.get(e.b); if ((a === me || b === me) && a.team !== b.team && G.t - (G.ram || -9) > 1) { G.ram = G.t; did('ram', 1); } const y1 = (a.y + b.y) / 2 + .6; if (!near(a, 140)) break; const k = clamp(e.n / 26, .12, 1); if (window.CRASH) { CRASH.fx(e.x, y1, e.z, e.nx, e.nz, k, Math.sin(a.h) * a.v * .5, Math.cos(a.h) * a.v * .5, 0x8d9096); for (const [o, d] of [[a, -1], [b, 1]]) { if (o.alien) continue; const s = slotOf(o); if (o === me) CRASH.dentAt(car, wheels, me.x, me.z, h, e, e.nx * d, e.nz * d, k); else if (s && s.b.g.visible) CRASH.dentAt(s.b.g, s.b.ws || [], o.x, o.z, o.h, e, e.nx * d, e.nz * d, k); } } if (a === G.view || b === G.view) { shake = Math.max(shake, k * .5); GU.own(k > .5 && !b.alien ? 'crunch' : 'thud', .4 + k * .5); if (b.alien) GU.own('splash', .3 + k * .4, .8); } break; }
      case 'calling': if (e.team === me.team) { GU.own('servo', .7); if (e.n) H.msg('RECALL STARTED', '', '#4dff88', 2200); } break;
      case 'caught': if (!mineE) break; H.msg('TIME IS UP', '', '#ff7a6a', 1600); GU.own('clamp', .8); // and on from there, as after any other jump
      case 'placed': if (!mineE) break; x = me.x; y = me.y; z = me.z; h = va = me.h; v = me.v; G.kx = G.kz = 0; G.bd = null; G.fw = null; G.blend = .6; G.cam = null; first = true; seenAt.clear(); break;
      case 'knock': { const o = M.w.solids[e.i]; if (!o) break; MP.fell(o.x, o.z, e.a); if (!mineE && near(c, 90)) { GU.own('thud', .3); if (window.CRASH) CRASH.fx(o.x, c.y + .7, o.z, -Math.sin(e.a), -Math.cos(e.a), .25, 0, 0, 0x8d9096); } break; }
      case 'gate': if (mineE) break; torn(e.a); torn(e.b); for (const i of [e.a, e.b]) { const g = M.w.gates[i], d = hyp(g.x - G.view.x, g.z - G.view.z); if (d < 220) GU.own('rocket', .6 * (1 - d / 240), .7); } if (c === G.view) { G.blend = 0; G.cam = null; first = true; window._cy = null; seenAt.clear(); if (window.RIFTGATE) RIFTGATE.flash(e.a); } else if (near(c, 160) && c.team !== me.team) H.feed(`${nm(c)} came through a Rift Gate`); break;
      case 'recall': {
        const names = []; for (const p of e.at) { const c1 = by.get(p[0]); names.push(c1); if (p[5]) { const d = hyp(G.view.x - p[1], G.view.z - p[3]); if (c1 === me || d < 90) { const q = c1 === me ? 1 : 1 - d / 95; GU.own('ratchet', .5 * q, .7); GU.own('servo', .8 * q, .6); } } else for (let i = 0; i < 10; i++) G.sys.puff('smoke', p[1] + Math.random() * 3 - 1.5, p[2] - 1 + Math.random() * 2, p[3] + Math.random() * 3 - 1.5, 0, 1.5, 0, .8, 3, 1.1); if (c1 === me) { G.bd = null; x = me.x; z = me.z; y = me.y; h = va = me.h; v = 0; G.px = G.rz = G.kx = G.kz = 0; nitro = 1; car.visible = true; if (window.CRASH) CRASH.repair(); G.view = me; G.blend = p[5] ? 0 : 1; if (p[5]) { G.cam = null; window._cy = null; } G.later = null; first = true; seenAt.clear(); G.lock = null; } }
        if (e.team === me.team) { H.msg(names.includes(me) ? 'YOU ARE BACK' : names.length > 1 ? 'YOUR SQUAD IS BACK' : `${H.esc(names[0].name)} IS BACK`, '', '#4dff88', 2600); GU.own('hall', .7); } else if (names[0]) H.feed(G.squad < 2 ? `${nm(names[0])} is back in the match` : `${nm(names[0])}'s squad is back in the match`); break;
      }
      case 'sweep': if (e.team === me.team) { H.msg('SWEEP', '', '#4dff88', 2400); GU.own('servo', .9); } break;
      case 'ping': if (e.team === me.team) { G.pings = G.pings.filter((p) => p.id !== e.id); G.pings.push({ id: e.id, k: e.k, x: e.x, z: e.z, to: e.to, t: M.t }); GU.own('ping', .6); H.feed(`${nm(c)}: ${SAY[e.k]}`, mineE); } break;
      case 'fixed': if (mineE) { H.msg('HEALED', `Medkit  ·  +${SM.KIT}`, '#4dff88', 1100); GU.own('clamp', .7); } break;
      case 'down': case 'ko': {
        if (M.raid && e.t === 'down' && window.RADIO) RADIO.told(e, M, me);
        const k = e.by != null ? by.get(e.by) : null, dead = e.t === 'ko', us = c.team === me.team, fell = !c.alien && goDown(c, k, dead); if (c.alien) { if (window.BEASTS) BEASTS.die(c, k, G.view); } else if (fell) { groan(c, 'down'); for (let i = 0; i < 4; i++) G.sys.spark(fell.x + Math.random() * .5 - .25, fell.y + .9 + Math.random() * .5, fell.z + Math.random() * .5 - .25, .7); GU.own('thud', Math.min(.7, 14 / Math.max(14, hyp(G.view.x - c.x, G.view.z - c.z)))); } else if (near(c, 260)) { G.sys.burst(c.x, c.y + .8, c.z, dead ? 2.4 : 1.4); GU.own('blast', Math.min(.8, 14 / Math.max(14, hyp(G.view.x - c.x, G.view.z - c.z)))); G.imp.wreck(c.x, c.y + .9, c.z, dead); if (dead) for (let i = 0; i < 6; i++) G.sys.puff('fire', c.x + Math.random() * 2 - 1, c.y + .6, c.z + Math.random() * 2 - 1, Math.random() * 6 - 3, 4 + Math.random() * 4, Math.random() * 6 - 3, .7, 2.6, .7); }
        if (!c.alien || M.raid || k === me) H.feed(k ? `${nm(k)} ${dead ? c.alien ? 'killed' : 'wrecked' : 'knocked down'} ${nm(c)}` : `${nm(c)} ${dead ? mineE ? 'are out' : 'is out' : mineE ? 'are down' : 'is down'}${WAYS[e.how] ? `  ·  ${WAYS[e.how]}` : ''}`, k === me || mineE); const ks = k && k !== me && slotOf(k), kg = k === me ? car : ks && ks.b.g, fin = dead && !c.alien && k && kg && window.FINISH && FINISH.at(kg, c.x, c.y, c.z); if (k === me && !mineE) { const own = !!(fin && FINISH.card(car, H.esc(c.name), M.raid || c.alien ? 'Eliminated' : `Eliminated  ·  ${e.left} left`)); if (window.HITS) HITS.kill(c, dead, M.raid || c.alien ? 0 : e.left, own); shake = Math.max(shake, dead ? .22 : .1); if (!IMPACT.calm) cam.fov -= c.alien ? 2.5 : dead ? 9 : 4; GU.own('slam', c.alien ? .2 : .35); if (window.MODES && (M.raid || !c.alien)) MODES.count('wreck'); } else if ((e.as || []).includes(G.id)) H.msg('ASSIST', H.esc(c.name), '#fff', 1300);
        if (dead && window.RADIO) RADIO.gone(M, me, k === me && !mineE, window.HITS ? HITS.run : 1);
        if (dead) { if (mineE) { if (!(me.ret > 0) && (G.squad < 2 || !M.cars.some((q) => q !== me && q.team === me.team && q.state !== 'out'))) REP.finish(); K.fire = false; car.visible = false; GU.own('slam', .9); shake = .7; G.lock = null; } if (us || c === G.view) outNow(c, k); } else if (mineE) { x = me.x; y = me.y; z = me.z; if (G.fw) { G.fw = null; h = va = me.h; v = 0; G.bd = null; } H.msg('YOU ARE DOWN', '', '#ff7a6a', 3000); } else if (us) H.msg(`${H.esc(c.name)} IS DOWN`, '', '#ffb03a', 2600); break;
      }
      case 'up': if (mineE && G.view !== me) { G.view = me; G.blend = 1; seenAt.clear(); } if (c.team === me.team) { H.msg(mineE ? 'BACK IN IT' : `${H.esc(c.name)} IS BACK`, '', '#4dff88', 1500); GU.own('revive', .8); } break;
      case 'raid': if (e.k === 'out' && mineE) { if (!G.began) { G.began = true; REP.start(); bring(); } x = c.x; y = c.y; z = c.z; h = va = c.h; v = 0; G.kx = G.kz = 0; G.blend = 1; G.bd = null; nitro = 1; G.rig.up = -.5; setTimeout(() => G && GU.deploy(), 500); } if (window.RADIO) RADIO.told(e, M, me); told(e); break;
      case 'end': over(e.team); break;
    }
  }
  /** Somebody the camera is with, or one of ours, is out. */
  function outNow(c, k) {
    const M = G.sim, ours = M.cars.filter((o) => o.team === G.me.team && o.state !== 'out'); if (c === G.view) { G.later = { t: 1.9, to: ours[0] || (k && k.state !== 'out' ? k : null) }; }
    if (G.sim.over && G.sim.raid) return; if (!ours.length && !G.paid && !(G.me.ret > 0)) { G.show = 2.1; settle(); } else if (c === G.me && ours.length && G.squad > 1) H.msg('YOU ARE OUT', '', '#ff7a6a', 3000);
  }
  const SAY = { go: 'Go here', foe: 'Enemy here', loot: 'Supplies here', call: 'Recall Station', help: 'I need help' };
  /** What happens in a raid. */
  function told(e) {
    const M = G.sim, t = M.raid.tasks[e.i]; switch (e.k) {
      case 'done': H.msg('TASK COMPLETE', H.esc(t.n), '#4dff88', 2400); GU.own('ping', .7); break;
      case 'ramp': GU.own('servo', .8, .8); GU.own('clamp', .6, .7); break;
      case 'search': GU.own('ping', .6, .8); break;
      case 'power': GU.own('servo', .9, .5); GU.own('clamp', .9, .6); break;
      case 'siren': GU.own('hall', .8); break;
      case 'fuse': GU.own('ratchet', .7); GU.own('shieldoff', .5, .7); H.msg(`+${e.s} SECONDS`, '', '#ffd23a', 1600); break;
      case 'drum': { const d = hyp(G.view.x - e.x, G.view.z - e.z); G.imp.wreck(e.x, e.y + .6, e.z, true); for (const s of [-1.6, 1.6]) G.sys.burst(e.x + s, e.y + 1, e.z - s, 2); GU.own('blast', Math.min(1, 26 / Math.max(26, d)), .8); if (d < 90) shake = Math.max(shake, .8 * (1 - d / 95)); break; }
      case 'cave': GU.own('blast', DEEPSTATION.near(G.view) > 0 ? 1 : .5, .6); break;
      case 'map': GU.own('clamp', .6); GU.own('ping', .7, 1.2); H.msg('MAP FOUND', `${M.raid.tasks.length} tasks`, '#4dff88', 2600); if (window.RIFTHUD && RIFTHUD.found) RIFTHUD.found(); break;
      case 'hold1': GU.own('hall', .7); H.msg('HOLD THE LINE', '', '#ffd23a', 2200); break;
      case 'nest': if (e.n < e.of) H.msg(`NEST ${e.n} OF ${e.of}`, '', '#ffd23a', 1300); break;
      case 'sample': GU.own('clamp', .7, 1.3); if (e.n < e.of) H.msg(`SAMPLE ${e.n} OF ${e.of}`, '', '#ffd23a', 1300); break;
      case 'case': GU.own('clamp', .8); if (e.n < e.of) H.msg(`CASE ${e.n} OF ${e.of}`, '', '#ffd23a', 1300); break;
      case 'freed': GU.own('clamp', .6, 1.2); if (e.n < e.of) H.msg(`HOSTAGE ${e.n} OF ${e.of}`, '', '#ffd23a', 1300); break;
      case 'intel': GU.own('clamp', .7); if (e.n < e.of) H.msg(`INTEL ${e.n} OF ${e.of}`, '', '#ffd23a', 1300); break;
      case 'charge': GU.own('ratchet', .7); if (e.n < e.of) H.msg(`BOMB ${e.n} OF ${e.of}`, '', '#ffd23a', 1300); break;
      case 'beep': { const d = hyp(G.view.x - e.x, G.view.z - e.z); if (d < 45) GU.own('ping', .5 * (1 - d / 50), 1.9); break; }
      case 'boom': { G.imp.wreck(e.x, e.y + 2, e.z, true); const d = hyp(G.view.x - e.x, G.view.z - e.z), v = Math.min(1, 60 / Math.max(60, d)); GU.own('blast', v, .72); G.t2 = setTimeout(() => { if (G) GU.own('blast', v * .7, .5); }, 330); if (d < 220) shake = Math.max(shake, 1.1 * (1 - d / 230)); if (window.RAIDVIEW) RAIDVIEW.boom(e.tank, G.sys); break; }
      case 'through': if (e.id === G.id) { RIFTGATE.flash(0, '#49f2a0'); GU.own('rocket', .7); } break;
      case 'exit': { const p = WD.placeAt(M.raid.exit.x, M.raid.exit.z); H.msg('EXTRACTION OPEN', M.raid.ways.length > 1 ? `${{ plane: 'Plane', gate: 'Portal' }[M.raid.ways[0].kind] || 'Helicopter'} or ship` : p ? p.n : '', '#4dff88', 3200); GU.own('hall', .8); break; }
      case 'warn': H.msg('TWO MINUTES LEFT', '', '#ff6a5a', 2400); GU.own('hall', .7, .7); break;
    }
  }
  function over(team) { if (G.sim.raid) { const Q = G.sim.raid; if (window.RADIO) RADIO.say(Q.won ? 'won' : 'lost'); G.over = .01; REP.finish(); settle(); G.show = Q.won ? 8.2 : 3; G.later = null; H.msg(Q.won ? 'EXTRACTED' : 'MISSION FAILED', '', Q.won ? '#4dff88' : '#ff6a5a', 4200); if (!(Q.won && window.TUNES && TUNES.win(false))) GU.own('hall', .9); return; } const won = team === G.me.team; G.over = .01; if (won) { REP.finish(); settle(); G.show = 5.2; H.msg('RIFTBORN!', '', '#fff', 5000); if (!(window.TUNES && (TUNES.win() || TUNES.cheering))) GU.own('hall', .9); if (G.view.state === 'out') G.view = G.sim.cars.find((c) => c.team === team && c.state !== 'out') || G.view; if (window.MYTHIC && MYTHIC.win) try { MYTHIC.win(car); } catch (e) {} } else { if (!G.paid) { REP.finish(); settle(); } const w = G.sim.cars.find((c) => c.team === team && c.state !== 'out'); if (w) { G.view = w; H.msg(`${H.esc(w.name)}${G.squad > 1 ? "'S SQUAD" : ''} WINS`, '', '#fff', 5000); } G.show = Math.max(G.show || 0, 4.5); } }
  // The cards at home (`apex-riftcards`): a few come along to every match, and what is left of them comes back with whoever is still there at the end.
  const RC = window.RIFTCARDS, KEYC = 'apex-riftcards', atHome = () => { try { return RC.whole(localStorage.getItem(KEYC), RC.STORE); } catch (e) { return 0; } }, store = (n) => { try { localStorage.setItem(KEYC, RC.whole(n, RC.STORE)); } catch (e) {} };
  function bring() { const n = Math.min(RC.BRING, atHome()); if (n && G.sim.bring(G.id, n)) store(atHome() - n); }
  function upgrade(id) { if (!G) return; const n = RC.price(G.me.lv[id]); if (n && G.me.cards < n) { GU.own('empty', .4); return H.msg('NOT ENOUGH CARDS', `Level ${n} takes ${n}`, '#ffb03a', 1400); } if (!n || !G.sim.upgrade(G.id, id)) GU.own('empty', .4); }
  /** Pays for the match, once. */
  function settle(quit) {
    if (G.paid) return; if (G.sim.raid) { const Q = G.sim.raid, won = !!Q.won && !quit, n = Q.tasks.filter((t) => t.done).length, c = quit ? 0 : PROTOCOL.reward({ won, tasks: n, kos: G.me.kos, squad: G.squad, mission: Q.job }).coins; G.paid = true; if (c) WALLET.give('coins', c, 'last protocol'); const T = RC.home(G.me, won && G.me.state === 'live'); if (T.coins) WALLET.give('coins', T.coins, 'last protocol trunk'); if (T.cards) store(atHome() + T.cards); G.res = { trunk: T, coins: c, won, n }; return; }
    const M = G.sim, me = G.me, place = Math.max(1, me.place || M.sides()), won = place === 1 && !quit, sec = (me.lived || 0) + Math.max(0, (me.out || M.t) - (me.at || 0)), r = SM.reward({ place, teams: M.teams, kos: me.kos }); G.paid = true; const was = RK.pts, best = SM.tier(Math.max(RK.top || 0, was)).i, P = G.ranked ? SM.points({ place, teams: M.teams, squad: G.squad, sec, kos: me.kos, assists: me.assists, revives: me.revives, objectives: me.objectives, challenges: G.feats.filter((f) => f.done).length, quit }, was, Math.max(0, SM.DAY - wonToday())) : null;
    if (P) { RK.pts = Math.max(0, RK.pts + P.total); RK.got = wonToday() + P.total; RK.day = today(); RK.sg = (RK.sg || 0) + 1; RK.stop = Math.max(RK.stop || 0, RK.pts); } RK.games++; RK.kos += me.kos; RK.dmg = (RK.dmg || 0) + Math.round(me.dmg); RK.sec = (RK.sec || 0) + Math.round(sec); RK.top = Math.max(RK.top || 0, RK.pts); if (won) RK.wins++; RK.best = RK.best ? Math.min(RK.best, place) : place; keepRank();
    const coins = quit ? 0 : r.coins; if (coins) WALLET.give('coins', coins, 'riftfall'); const trunk = RC.home(me, won && me.state === 'live'); if (trunk.coins) WALLET.give('coins', trunk.coins, 'riftfall trunk'); if (trunk.cards) store(atHome() + trunk.cards); G.res = { trunk, place, of: M.teams, coins, pts: P ? RK.pts - was : null, lines: P ? P.rows : null, was, now: RK.pts, won, card: P && SM.tier(RK.pts).i > best && window.AVATARDATA ? AVATARDATA.LIST.find((c) => c.kind === 'rank' && c.from === SM.tier(RK.pts).i) : null }; if (!quit && window.MODES) MODES.count('finish', { id: 'riftfall', place, rivals: rivals(), time: M.t, map: -1, won, ko: me.kos, ranked: !!P, lived: sec, clean: false });
  }
  function results() {
    const r = G.res, me = G.me, M = G.sim; if (!r) return; unmenu(); if (M.raid) { const Q = M.raid, C = M.cars.filter((c) => c.team === me.team), mm = (n) => `${n / 60 | 0}:${String(Math.floor(n % 60)).padStart(2, '0')}`; return H.result({ raid: true, place: r.won ? 1 : 2, head: `${r.n}<small>of ${Q.tasks.length} tasks</small>`, title: r.won ? 'Mission complete' : 'Mission failed', sub: r.won ? '' : Q.why === 'time' ? 'Out of time.' : 'The squad was lost.', now: RK.pts, note: '',
      rows: [['Time', mm(M.t)], ['Eliminations', C.reduce((n, c) => n + c.kos, 0)], ...Q.tasks.map((t) => [H.esc(t.n), t.done ? '✓' : '–'])], team: G.squad > 1 ? C.map((c) => ({ name: c.name, av: c.av, me: c === me, real: c.human, kos: c.kos, assists: c.assists, dmg: Math.round(c.dmg), time: mm(Math.max(0, (c.lived || 0) + (c.out || M.t) - (c.at || 0))) })) : null, coins: r.coins, trunk: r.trunk, leave }); }
    const time = (c) => { const n = Math.max(0, Math.round((c.lived || 0) + (c.out || M.t) - (c.at || 0))); return `${n / 60 | 0}:${String(n % 60).padStart(2, '0')}`; }, T = r.won ? 'Winner' : r.place <= 3 ? 'So close' : r.place <= r.of / 2 ? 'A good run' : 'Out early', a = SM.tier(r.was), b = SM.tier(r.now), F = G.feats.filter((f) => f.done).length;
    H.result({ place: r.place, of: r.of, title: T, sub: r.won ? G.squad > 1 ? 'Your squad took the island.' : 'You took the island.' : me.killer != null ? `${H.esc(M.by.get(me.killer).name)} got you.` : me.how === 'zone' ? 'The zone got you.' : me.how === 'water' ? 'The sea got you.' : 'Out of the match.',
      rows: [['Eliminations', me.kos], ['Assists', me.assists], ['Damage', Math.round(me.dmg)], ['Survived', time(me)], ...(G.squad > 1 ? [['Revives', me.revives]] : []), ['Objectives', me.objectives], ['Car challenges', `${F} of ${G.feats.length}`], ['Driven', `${(me.dist / 1000).toFixed(1)} km`]],
      team: G.squad > 1 ? M.cars.filter((c) => c.team === me.team).map((c) => ({ name: c.name, av: c.av, me: c === me, real: c.human, kos: c.kos, assists: c.assists, dmg: Math.round(c.dmg), time: time(c) })) : null, lines: r.lines, up: r.lines && b.n !== a.n ? r.now > r.was ? `Up to ${b.n}${r.card ? `. New avatar card: ${r.card.name}` : ''}` : `Down to ${b.n}` : '',
      coins: r.coins, trunk: r.trunk, cards: atHome(), note: REP.note, pts: r.pts, now: r.now, more: !M.over, watch() { if (!G.view || G.view.state === 'out') watch(1); }, leave });
  }
  /** The camera goes to somebody else who is still driving: mates first. */
  function watch(d) { if (!G) return; const L = G.sim.cars.filter((c) => !c.alien && c.state !== 'out' && c !== G.me), ours = L.filter((c) => c.team === G.me.team), A = ours.length ? ours : L; if (!A.length) return; const i = A.indexOf(G.view); G.view = A[((i < 0 ? 0 : i + d) + A.length) % A.length]; G.blend = 1; G.later = null; seenAt.clear(); }
  /** Marks something for the squad. Without k it is whatever the camera looks at: an enemy, supplies, a station, a mate who is down, or simply the road ahead. */
  function ping(k, at) {
    if (!G || !run || G.squad < 2 || G.over) return; const M = G.sim, c = G.view, L = c === G.me && c.state !== 'truck' ? h : c.h, turnTo = (o) => Math.abs(ang(Math.atan2(o.x - c.x, o.z - c.z) - L)), far = (o) => hyp(o.x - c.x, o.z - c.z), best = (A, ok) => A.filter(ok).sort((p, q) => far(p) - far(q))[0]; if (at) return M.order(G.id, 'go', at[0], at[1]);
    const foe = () => G.lock || best(M.cars, (o) => o.team !== G.me.team && (o.state === 'live' || o.state === 'down') && far(o) < 330 && turnTo(o) < .4 && seen(o)), box = () => best(M.crates, (o) => !o.open && (far(o) < 170 && turnTo(o) < .35 || o.tier > 3 && far(o) < 1200 && turnTo(o) < .2)), call = () => best(M.recalls, (o) => far(o) < 420 && turnTo(o) < .25);
    if (k === 'help') return M.order(G.id, 'help', G.me.x, G.me.z); if (G.me.state === 'down' && !k) return M.order(G.id, 'help', G.me.x, G.me.z); let o; if ((!k || k === 'foe') && (o = foe())) return M.order(G.id, 'foe', o.x, o.z, o.id); if ((!k || k === 'loot') && (o = box())) return M.order(G.id, 'loot', o.x, o.z); if (!k && (o = call())) return M.order(G.id, 'call', o.x, o.z);
    let d = 20; while (d < 220 && !WD.blocked(M.w, c.x, c.y + 2, c.z, c.x + Math.sin(L) * (d + 20), c.y + 3, c.z + Math.cos(L) * (d + 20))) d += 20; M.order(G.id, k || 'go', c.x + Math.sin(L) * d, c.z + Math.cos(L) * d);
  }
  async function voice() { if (!window.RIFTVOICE || !G) return; const why = await RIFTVOICE.toggle(); if (G) H.msg(why ? 'NO MICROPHONE' : RIFTVOICE.on ? 'MICROPHONE ON' : 'MICROPHONE OFF', why || '', why ? '#ff7a6a' : '#fff', 1800); }
  /** The driver's own skill, on foot. The match says whether it may be; a dash starts at once, everything else when the match has it. */
  function skill() {
    const c = G.me, F = G.fw, n = window.CONTROLS, i = n ? n.move() : IDLE, a = F ? F.yaw - (hyp(i.x, i.y) > .3 ? Math.atan2(i.x, i.y) : 0) : 0; if (!c.skill || !F || F.over || !G.sim.skill(G.id, a)) { if (c.sk > 0 || !c.skill) GU.own('empty', .4); return; } G.dash = null; if (window.HITS) HITS.buzz(18);
    if (c.skill.k === 'dash') { const s = Math.sin(a), q = Math.cos(a), D = c.skill.far; let d = D; for (const e of [.5, 1.3]) { const b = WD.strike(G.sim.w, c.x, c.y + e, c.z, c.x + s * (D + .6), c.y + e, c.z + q * (D + .6)); if (b) d = Math.min(d, Math.max(0, b.t * (D + .6) - .6)); } FW.dash(F, a, d); if (window.RIFTSKILL) RIFTSKILL.dash(c.x, c.y, c.z, a, d, G.sys); GU.own('swish', .9, .7); GU.own('rocket', .22, 1.6); shake = Math.max(shake, .06); }
  }
  /** Somebody used theirs. */
  function used(e, c, mineE) {
    if (!c || !near(c, 220)) return; const d = hyp(G.view.x - e.x, G.view.z - e.z), q = Math.min(1, 14 / Math.max(14, d)), ours = c.team === G.me.team; if (window.RIFTSKILL && (e.k !== 'pulse' || ours)) RIFTSKILL.go(e, c, G.sys, ground);
    if (e.k === 'dash') { if (!mineE) { if (window.RIFTSKILL) RIFTSKILL.dash(e.x, e.y, e.z, e.way, 5, G.sys); GU.own('swish', .7 * q, .7); } }
    else if (e.k === 'pulse') { if (ours) { GU.own('ping', .6 * q, .6); GU.own('hall', .35 * q, 1.7); if (mineE) seenAt.clear(); } } else if (e.k === 'wall') GU.own('shieldon', .8 * q); else if (e.k === 'smoke') { GU.own('swish', .7 * q, .5); GU.own('thud', .5 * q); seenAt.clear(); } else if (e.k === 'rush') { GU.own('servo', .6 * q, 2); GU.own('swish', .6 * q, .9); }
    else if (e.k === 'slam') { if (G.wave) { G.ring.position.y = e.y; G.wave.go(e.x, e.z, 10, G.sim.cars.filter((o) => o !== c && o.team !== c.team && o.state === 'live' && hyp(o.x - e.x, o.z - e.z) < 10).map((o) => ({ x: o.x, z: o.z, lift: o.y - e.y }))); } GU.own('slam', q); GU.own('blast', .45 * q, .7); if (d < 30) shake = Math.max(shake, .5 * (1 - d / 32)); G.imp.scorch(e.x, ground(e.x, e.z, e.y + 1), e.z, 3.2); const w = G.walkers.find((o) => o.c === c), F = mineE ? G.fw : w && w.F; if (F) { F.heavy = 1; F.land = 1; } }
  }
  function press(k) { if (!G || !run || G.hold || menu()) return; const me = G.me; if (me.state === 'truck' && ridden()) { if (k === 'deploy' && G.sim.raid.hurry(me)) GU.own('clamp', .8); else if (k === 'low') G.low = !!me.deck; return; } if (k === 'deploy') { const T = G.sim.truck; if (me.state === 'truck' && !ridden() && T.open && !T.gone && !G.go) { G.go = { t: 0 }; GU.own('clamp', .9); GU.own('servo', .8); } } else if (me.state !== 'live') return; else if (k === 'power' && me.foot > 0) skill(); else if (k === 'power') { if (!G.sim.power(G.id) && me.cd > 0) GU.own('empty', .4); } else if (k === 'swap' || k === 'swapHands') swap(k !== 'swap'); else if (k === 'kit') { if (!G.sim.kit(G.id) && !(me.bag.band && (me.foot > 0 || !me.kits) && G.sim.use(G.id, 'band'))) { GU.own('empty', .4); if (me.foot > 0 && me.kits) H.msg('MEDKITS ARE IN YOUR CAR', '', '#ffb03a', 1400); } } else if (k === 'aim') { if (me.foot > 0 && HANDS.cur().kind === 'blade') return; G.eye = !G.eye; GU.own('ratchet', .3, G.eye ? 1.7 : 1.3); } else if (k === 'reload') reload(); else if (k === 'low') G.low = me.foot > 0; }
  addEventListener('keydown', (e) => { if (!G || e.repeat || !run || menu()) return; const k = e.key.toLowerCase(), t = G.me.state === 'truck'; if (t && (k === 'f' || k === 'enter')) press('deploy'); else if (k === 'c') footAct(); else if (k === 'q') press('low'); else if (k === 'e') press('power'); else if (k === 'r') press('kit'); else if (k === 'x') press('aim'); else if (k === 't') press('reload'); else if (k === 'm') H.map(!H.mapOn); else if (k === 'z') press('swap'); else if (k === 'b' && window.TRUNKBOX) TRUNKBOX.open(!TRUNKBOX.on); else if (k === 'g') ping(); else if (k === 'v' && LN && LN.others && G.squad > 1) voice(); else if (G.view !== G.me && k === 'arrowright') watch(1); else if (G.view !== G.me && k === 'arrowleft') watch(-1); });
  let grab = null; R.domElement.addEventListener('contextmenu', (e) => { if (G && run) { e.preventDefault(); if (matchMedia('(pointer:fine)').matches) press('aim'); } }); R.domElement.addEventListener('pointerdown', (e) => { if (G && (G.me.state === 'truck' || G.view !== G.me)) grab = e.clientX; }); addEventListener('pointermove', (e) => { if (grab == null || !G) return; G.look -= (e.clientX - grab) * .006; grab = e.clientX; }); addEventListener('pointerup', () => { grab = null; });

  // ------------------------------------------------------------------ putting everything where it is
  /** Nobody sits at the wheel of a car whose driver is out on foot. */
  function wheel(on) { if (bodyM) for (const o of bodyM.children) if (o.userData.man) o.visible = on && !bodyM.userData.rin; }
  function drop(s) { if (s.rig) { GU.remove(s.b.g); s.rig = null; } if (window.CARVEST) CARVEST.fit(s.b.g, s.car, 0); if (s.c && window.CRASH && CRASH.bent.has(s.b.g)) CRASH.repair(s.b.g); s.c = null; s.b.g.visible = s.b.g.userData.dark = false; }
  /** How many cars stand in the carrier at the start. */
  const riders = () => G.sim.raid ? G.squad : rivals() + 1, rivals = () => G.sim.cars.filter((c) => !c.alien).length - 1;
  /** Fifteen models for ninety-nine rivals: the nearest get one, each their own car as long as it is free. */
  function assign(all) {
    const f = G.view, M = G.sim, want = M.cars.filter((c) => c !== G.me && !c.alien && c.state !== 'wait' && (c.state !== 'truck' || ridden() || SM.seatOf(c.i, riders(), G.id)[2] < 5) && (c.state !== 'out' || M.t - c.out < WRECK)).map((c) => [c, hyp(c.x - f.x, c.z - f.z)]).filter((e) => e[1] < SEEN).sort((a, b) => a[1] - b[1]).slice(0, G.slots.length).map((e) => e[0]);
    for (const s of G.slots) if (s.c && !want.includes(s.c)) drop(s); let n = all ? 99 : 2; for (const c of want) { if (n <= 0) break; if (G.slots.some((s) => s.c === c)) continue; const s = G.slots.find((q) => !q.c && q.own === c.id) || G.slots.find((q) => !q.c && q.own == null && q.car === c.car) || G.slots.find((q) => !q.c && q.own == null && !M.cars.some((o) => o !== c && o.car === q.car && o.state !== 'out' && !slotOf(o))) || G.slots.find((q) => !q.c && q.own == null); if (!s) break; s.c = c; s.px = s.rz = 0; s.hot = 0; s.rig = GU.fit(s.b.g, s.car, null, c.weapon, true); n--; }
  }
  // Somebody else who is out of their car. Two of them wait from the start of a match with real players; it makes one more when it has to.
  // The bodies of other players on foot, each in what its player wears. Making one takes a moment, so it is done in the carrier or while they are still in the car, one at a time.
  // AHEAD: how many are made before they are needed. Each takes some ten megabytes, so a phone on a lower setting makes the rest only when somebody really is on foot nearby.
  const BODIES = 6, AHEAD = () => [3, 4, BODIES][gfx] || 4, looks = (c) => c.look || (c.look = window.DRIVERS ? DRIVERS.CAST[c.i % DRIVERS.CAST.length].id : 'ace'), suitOf = (c) => looks(c).split('.')[1] || '';
  /** What the body of that player is right now. While the model of an outfit is on its way there is a simpler one, with ~ behind its name. */
  const dress = (c) => { const s = suitOf(c); return looks(c) + (s && window.ARMOUR && ARMOUR.has(s) && !ARMOUR.ready(s) ? '~' : ''); };
  /** What that player holds; here(): can it be made without a hitch? If not, a little of it is done now (ms) or it is fetched, and until then they keep what they had. */
  const held = (c) => HANDS.D.of(c.hand || 'sentry').id, iron = (id) => !!window.IRONS && IRONS.has(id), here = (id, ms = G.slow || 3) => { if (iron(id)) { if (IRONS.slim(id)) return true; IRONS.lean(id); return false; } return !window.FORGE || !FORGE.warm || FORGE.warm(id, ms); };
  /** The weapon in the hands of a body becomes the one its player holds: only the weapon and the hands round it are made, not the person. */
  function rearm(w, id) {
    const ud = w.g.userData; if (w.arm === id || !ud.rearm || G.t === G.armT) return; const ok = here(id); if (ok || !iron(id)) G.armT = G.t; if (!ok) return; w.arm = id; if (w.far) { w.far.end(); w.far = null; } if (w.trail) { G.root.remove(w.trail); w.trail.geometry.dispose(); w.trail = null; }
    const m = HANDS.make(id, 0xff5a3a, false, {}, true); m.traverse((o) => { if (o.isMesh) o.castShadow = true; }); for (const o of ud.rearm(m)) o.traverse((q) => { if (q.isMesh && !q.userData.raw && !q.isSkinnedMesh) q.geometry.dispose(); }); w.g.traverse((o) => { o.frustumCulled = false; });
  }
  function shed(w) { G.walkers.splice(G.walkers.indexOf(w), 1); if (w.trail) { G.root.remove(w.trail); w.trail.geometry.dispose(); } if (w.far) w.far.end(); G.root.remove(w.g); w.g.traverse((o) => { if (o.isSkinnedMesh) { o.skeleton.dispose(); if (o.name === 'kit') o.geometry.dispose(); } else if (o.isMesh) o.geometry.dispose(); }); }
  function walker(key, need = [], id = 'sentry') { if (!here(id)) id = 'sentry'; if (G.walkers.length >= BODIES) { const old = G.walkers.filter((w) => !w.c && !need.includes(w.key)).sort((a, b) => a.t - b.t)[0]; if (!old) return null; shed(old); } const g = makeFootDriver(key.replace('~', ''), id); g.visible = false; G.root.add(g); const w = { g, key, arm: id, t: G.t, c: null, F: null, x: 0, y: 0, z: 0 }; G.walkers.push(w); return w; }
  /** What is under the feet of somebody who stands at (x0, y0, z0). */
  function soil(F, x0, y0, z0) { const s = Math.sin(F.by), c = Math.cos(F.by); F.under = (a, b) => ground(x0 + a * c + b * s, z0 - a * s + b * c, y0 + 1) - y0; }
  /** Walks a figure the way that player moves: how fast and where to is read off the places they have been. */
  /** The steps of somebody else, heard up to forty metres off; a slide and a landing further. */
  function tread(w, c, F, v) {
    const d = hyp(c.x - eye4.x, c.z - eye4.z), low = c.low && v > 4.4; if (low && !w.slid && d < 50) GU.own('slide', Math.min(.7, 5 / Math.max(6, d))); w.slid = low; if (d > 40 || c.air || low || !(v > .8)) { w.pace = 0; return; }
    const p = Math.floor(F.ph * 2); if (p === w.paces) return; w.paces = p; const q = Math.min(.5, 3.2 / Math.max(5, d)) * (v > 4 ? 1 : .55); if (!window.RIFTHEAR || RIFTHEAR.step(c.x, c.z, c.y, c.onRoad, q * .7, .96) === 'road') GU.own('step', q, .95);
  }
  function step2(w, dt) {
    const c = w.c, g = w.g, F = w.F, ud = g.userData, y = ground(c.x, c.z, c.y + 1); if (dt > 0) { const vx = (c.x - w.x) / dt, vz = (c.z - w.z) / dt, k = Math.min(1, dt * 9), ok = hyp(vx, vz) < 14; F.vx += ((ok ? vx : 0) - F.vx) * k; F.vz += ((ok ? vz : 0) - F.vz) * k; }
    const aims = !!c.gun && G.sim.t - c.gunAt < .5, ay = aims ? c.gun[0] : 0, ap = aims ? c.gun[1] : 0; if (aims && ud.arms && !ud.arms.blade) ud.arms.hot = Math.max(ud.arms.hot, .3); w.x = c.x; w.z = c.z; F.yaw = c.h; const v = hyp(F.vx, F.vz), n = { x: 0, y: 0, run: false, jump: false, free: true }, vx = F.vx, vz = F.vz; F.low = !!c.low; F.slide = c.low && v > 4.4 ? 1 : 0; F.sl = F.slide; if (dt > 0) { FW.step(F, n, dt); F.vx = vx; F.vz = vz; F.vy = c.air ? clamp((c.y - w.y) / dt, -9, 6) : 0; F.sl = 0; FW.shown(F, vx, vz, dt); tread(w, c, F, v); F.run += ((v > FW.JOG + .5 ? 1 : 0) - F.run) * Math.min(1, dt * 14); } F.air = c.air && c.y > y + .25;
    w.y = c.y; soil(F, c.x, y, c.z); g.position.set(c.x, F.air ? c.y : y, c.z); g.rotation.set(0, F.by, 0); if (ud.tick) ud.tick(dt, v, 0, ang(c.h + ay - F.by), ap, F); else if (ud.rig) { try { stance(ud, dt, 0, G.t || 0, v > 1, ang(c.h + ay - F.by), ap, F); } catch (e) {} } else if (ud.legL) { const q = v > 1 ? Math.sin(F.ph * PI * 2) * .5 : 0; ud.legL.rotation.x = q; ud.legR.rotation.x = -q; }
    whirl(w.g); if (w.trail) w.trail.userData.tick(dt, ud.rifle, !!(ud.arms && ud.arms.live));
  }
  /** A rival on foot fires: out of the gun in their hands, if we see them, with the sound of that gun. */
  function onLegs(c, o, e) {
    G.loud.set(c.id, G.sim.t); if (!o) return; const w = HANDS.D.of(e.w) || HANDS.D.of('sentry'), k = G.walkers.find((q) => q.c === c), d = hyp(G.view.x - c.x, G.view.z - c.z); if (d > 240) return; const s = Math.sin(c.h), q = Math.cos(c.h); muz.set(c.x + s * .8 - q * .15, c.y + (c.low ? .85 : 1.35), c.z + q * .8 + s * .15); const ud = k && k.g.userData; if (ud && ud.rifle && ud.rifle.userData.hold && ud.rifle.userData.hold.muz && d < 90) { ud.rifle.updateWorldMatrix(true, false); muz.fromArray(ud.rifle.userData.hold.muz).applyMatrix4(ud.rifle.matrixWorld); if (ud.arms && ud.arms.fire) ud.arms.fire(); }
    const sp = SPEED * w.speed, p = GU.lead(muz.x, muz.z, o.x, o.z, Math.sin(o.h) * o.v, Math.cos(o.h) * o.v, sp), a = Math.atan2(p[0] - muz.x, p[1] - muz.z), was = G.sys.bullets.length; HR.arm = w; HR.yaw = 0; HR.pitch = Math.atan2(o.y + mid(o) - muz.y, Math.max(2, hyp(o.x - muz.x, o.z - muz.z))); G.sys.shoot(HR, { x: muz.x, y: muz.y, z: muz.z, h: a }, c, { speed: SPEED, spread: e.hit ? .01 : .05, at: e.hit ? o : null, far: 1.3, later: 1 }); for (const b of G.sys.bullets.slice(was)) b.show = true; G.sys.puff('blast', muz.x + Math.sin(a) * .1, muz.y, muz.z + Math.cos(a) * .1, 0, 0, 0, .5, 1.2, .06);
    const n = performance.now(); if (d < 190 && n - sndT > 60) { sndT = n; GU.hand(w, Math.min(.34, 5 / Math.max(10, d)), .94, d > 90); }
  }
  /** What the other real players shoot, from the car and on foot: how many shots there were came over the line, and they go off here one after the other. Only to be seen and heard: who was hit comes from the match. */
  const HW = Object.assign({}, HR, { bars: [] }), muzW = new X.Vector3();
  function volley(dt) {
    const M = G.sim; if (!(dt > 0)) return; for (const c of M.cars) {
      if (!c.human || c === G.me || !c.gun) continue; const [a, up, n, quiet] = c.gun, k = c.seen || (c.seen = { n: -1, todo: 0, cd: 0 }); k.cd = Math.max(0, k.cd - dt); if (c.state !== 'live' || M.t - c.gunAt > 1) { k.n = n; k.todo = 0; continue; }
      if (n !== k.n) { k.todo = Math.min(5, k.todo + (k.n < 0 ? 1 : (n - k.n + 100) % 100)); k.n = n; } if (!k.todo || k.cd > 0) continue; k.todo--; const d = hyp(G.view.x - c.x, G.view.z - c.z);
      if (c.foot > 0) {
        const w = G.walkers.find((q) => q.c === c), q = HANDS.D.of(held(c)), ud = w && w.g.userData; if (q.kind === 'blade') { k.todo = 0; continue; } k.cd = q.cd * .85; if (!quiet) G.loud.set(c.id, M.t); if (d > 240) continue;
        if (ud && ud.arms && !ud.arms.blade && ud.rifle.userData.hold.muz) { ud.arms.quiet = quiet ? .3 : 1; ud.arms.fire(); ud.rifle.updateWorldMatrix(true, false); muzW.fromArray(ud.rifle.userData.hold.muz).applyMatrix4(ud.rifle.matrixWorld); } else { const s = Math.sin(c.h), e = Math.cos(c.h); muzW.set(c.x + s * .8 - e * .15, c.y + (c.low ? .85 : 1.35), c.z + e * .8 + s * .15); }
        HW.arm = q; HW.yaw = 0; HW.pitch = up; const was = G.sys.bullets.length, f = quiet ? .3 : 1; G.sys.shoot(HW, { x: muzW.x, y: muzW.y, z: muzW.z, h: c.h + a }, c, { speed: SPEED, spread: .006, far: 1, later: 1 }); for (const b of G.sys.bullets.slice(was)) b.show = true;
        if (d < 90) { G.imp.lit(c.x + Math.sin(c.h) * 1.1, ground(c.x, c.z, c.y + 1), c.z + Math.cos(c.h) * 1.1, (q.cd > .5 ? 6.5 : 3.6) * f); G.sys.puff('blast', muzW.x, muzW.y, muzW.z, 0, 0, 0, .5 * f, 1.2 * f, .06); }
        const t = performance.now(); if (d < (quiet ? 30 : 190) && t - sndT > 60) { sndT = t; GU.hand(q, Math.min(.34, 5 / Math.max(10, d)) * f, .94, !!quiet || d > 90); }
      } else {
        const s = slotOf(c), r = s && s.rig, q = r && r.arm; if (!r || q.id !== c.weapon || c.inRig >= 0) { k.todo = 0; continue; } k.cd = q.cd * .85; G.loud.set(c.id, M.t); if (!s.b.g.visible) continue;
        s.hot = .5; s.to = null; r.yaw = a; r.pitch = up; const was = G.sys.bullets.length; G.sys.shoot(r, { x: c.x, y: c.y, z: c.z, h: c.h, vx: Math.sin(c.h) * c.v, vz: Math.cos(c.h) * c.v }, c, { speed: SPEED, spread: .012, far: more(q) / q.reach }); for (const b of G.sys.bullets.slice(was)) b.show = true; far2(c, q);
      }
    }
  }
  /** Every shot of ours, for the phones of the others (RIFTNET sends it). */
  function tell(yaw, up, quiet) { const c = G.me; if (!G.net) return; c.gun = [yaw, up, c.gun ? (c.gun[2] + 1) % 100 : 0, quiet ? 1 : 0]; c.gunAt = G.sim.t; }
  /** Somebody else swings what they hold. */
  function swung(c, n) {
    const w = G.walkers.find((q) => q.c === c), a = w && w.g.userData.arms, d = hyp(G.view.x - c.x, G.view.z - c.z); if (d < 40) GU.own('swish', Math.min(.5, 3 / Math.max(5, d)), n % 3 === 2 ? .78 : 1); if (!a || !a.blade) return; if (a.step != null || a.n % 4 === n) { a.n = n; a.t = 0; } a.slash(); if (!w.trail) { w.trail = HANDS.trail(a.w.hue); G.root.add(w.trail); }
  }
  /** Far off a body is drawn with a tenth of its triangles; through a scope it is as near as the glass makes it. */
  function light(w, d) { if (!w.far) w.far = sparse(w.g); const near = d * Math.tan(cam.fov * PI / 360) / .6; if (near > 11) w.far(true); else if (near < 9) w.far(false); }
  const sparse = (g) => window.smooth && smooth.person ? smooth.person(g) : Object.assign(() => {}, { end() {} });
  function walkers(dt) {
    if (G.sim.raid) return; if (G.net && window.HANDS) G.sim.hand(G.id, HANDS.cur().id); const far = (c) => hyp(c.x - eye4.x, c.z - eye4.z), out = (c) => c !== G.me && !c.alien && c.state === 'live' && c.foot > 0 && far(c) < 260; for (const w of G.walkers) if (w.c && !out(w.c)) { w.was = w.c; w.c = null; w.t = G.t; w.g.visible = false; if (w.trail) w.trail.visible = false; }
    for (const c of G.sim.cars.filter((c) => out(c) && !G.walkers.some((w) => w.c === c)).sort((a, b) => b.human - a.human || far(a) - far(b))) { const key = dress(c), idle = G.walkers.filter((q) => !q.c), w = idle.find((q) => q.key === key && q.arm === held(c)) || idle.find((q) => q.key === key) || (c.human ? walker(key, [], held(c)) : idle.find((q) => !/[.~]/.test(q.key)) || (G.walkers.length < BODIES && far(c) < 140 ? walker(key, [], held(c)) : null)); if (!w) { if (c.human) break; continue; } w.c = c; w.x = c.x; w.z = c.z; w.F = FW.start(c.h); w.g.visible = true; }
    for (const w of G.walkers) if (w.c) { if (!w.c.human && far(w.c) > 30) { const c = w.c, b = G.sim.cars.find((q) => out(q) && far(q) < far(c) * .5 && !G.walkers.some((k) => k.c === q)); if (b) { w.was = c; w.c = b; w.x = b.x; w.z = b.z; w.F = FW.start(b.h); } } rearm(w, held(w.c)); step2(w, dt); light(w, far(w.c)); }
    if (dt > 0) G.slow = clamp(dt * 140, 3, 9); if (G.near && dt > 0 && G.t !== G.armT) G.near.some((q) => q.human && !here(held(q)) && !iron(held(q)));      // their weapon too, a little in every picture
    // Whoever comes near gets a body before they need it.
    if (dt > 0 && G.t > (G.bodyT || 0)) {
      G.bodyT = G.t + 1.2; const mate = (c) => c.team === G.me.team ? 0 : 1, near = G.near = G.sim.cars.filter((c) => !c.alien && (c.human || !G.net && c.i % 7 === 3) && c !== G.me && (c.state === 'truck' || c.state === 'live' && far(c) < 420)).sort((a, b) => mate(a) - mate(b) || far(a) - far(b)).slice(0, BODIES), need = near.map(dress);
      for (const c of near) { const s = suitOf(c); if (s && window.ARMOUR && ARMOUR.has(s)) ARMOUR.get(s); }
      const late = G.walkers.find((w) => w.c && dress(w.c) !== w.key); if (late) { shed(late); return; }      // the real one has come: the next picture puts it there
      const i = need.findIndex((k, n) => !k.endsWith('~') && (near[n].human || G.walkers.length < AHEAD()) && !G.walkers.some((w) => w.key === k)); if (i >= 0) walker(need[i], need, held(near[i]));      // only a real player is worth a new body in the middle of a match: the others share the ones there are
    }
  }
  const P0 = new X.Vector3(), aim3 = new X.Vector3(), eye3 = new X.Vector3(), eye4 = new X.Vector3();       // eye4: where our camera was last
  /** The carrier's body on its springs: it leans out of a bend, nods over bumps and never quite stands still. k: how sharp it turns, for the wheels. */
  function springs(T, dt) {
    const u = G.sus || (G.sus = { h: T.h, k: 0, r: 0, p: 0, y: 0 }); if (dt > 0) { const m = T.v * dt, e = 1 - Math.exp(-dt * 2.5), on = Math.min(1, T.v / 12), t = G.t; if (m > .01) u.k += (clamp(ang(T.h - u.h) / m, -.03, .03) - u.k) * e; u.h = T.h; u.r += (clamp(u.k * T.v * T.v * .006, -.022, .022) + Math.sin(t * 1.9) * .0035 * on - u.r) * e; u.p = Math.sin(t * 2.7 + 1) * .0022 * on; u.y = (Math.sin(t * 3.1) * .045 + Math.sin(t * 7.3) * .015) * on; }
    return u;
  }
  function place(dt) {
    const M = G.sim, T = M.truck, ship = G.ship.g, R1 = ridden(); if (R1) RAIDVIEW.lead(M, dt); if (!G.far0 && !R1) { const y1 = ground(T.x + Math.sin(T.h) * 22, T.z + Math.cos(T.h) * 22, T.y + 1), y0 = ground(T.x - Math.sin(T.h) * 22, T.z - Math.cos(T.h) * 22, T.y + 1), a = -Math.atan2(clamp(y1 - y0, -14, 14), 44); G.tp = (G.tp || 0) + (a - (G.tp || 0)) * Math.min(1, dt * 3); ship.position.set(T.x, T.gone ? ground(T.x, T.z, T.y + 1) : T.y, T.z); ship.rotation.order = 'YXZ'; const w = springs(T, dt); ship.position.y += w.y; ship.rotation.set(G.tp + w.p, T.h, w.r); ship.updateMatrixWorld(); }
    G.door = clamp(G.door + ((T.open && !T.gone ? 1 : 0) - G.door) * Math.min(1, dt * 2.2), 0, 1); if (G.door < .004 && T.gone) G.door = 0; G.ship.set(G.door); if (!T.gone && dt) { G.ship.roll(T.v * dt, G.t, G.sus.k, G.sus.r, G.sus.y); G.fume = (G.fume || 0) - dt; if (G.fume <= 0) { G.fume = .11; const s = Math.sin(T.h), q = Math.cos(T.h); for (const o of [-3.5, 3.5]) G.sys.puff('smoke', T.x + s * 15.4 + q * o, T.y + 14.6, T.z + q * 15.4 - s * o, s * T.v * .55, 2.6, q * T.v * .55, .5, 2.6, 1.5); } G.dust -= dt; if (G.dust <= 0) { G.dust = .07; const s = Math.sin(T.h), q = Math.cos(T.h), o = Math.random() < .5 ? -7 : 7, u = -30 + Math.random() * 50; G.sys.puff('dust', T.x + s * u + q * o, T.y + .8, T.z + q * u - s * o, s * 5 + q * o * .4, 1.5, q * 5 - s * o * .4, 1.8, 7, 1.5); } } const gone = T.gone && hyp(T.x - G.view.x, T.z - G.view.z) > 700; ship.visible = !gone && !R1;
    const seen0 = G.hold || G.door > .02 || R1;       // nobody sees the cars behind closed doors, so nobody draws them
    for (const s of G.slots) part('car', () => {
      const c = s.c, g = s.b.g; if (!c) { g.visible = false; s.b.v = 0; return; }
      if (c.flown) { g.visible = false; s.b.v = 0; return; } if (c.state !== 'out') c.left = null; if (c.state === 'down' && down1(c)) { g.visible = false; s.b.v = 0; return; }
      if (c.state === 'live' && c.foot > 0 || c.left) { const H = c.left ? c.left.car && c.left : c.husk; s.b.v = 0; g.userData.dark = true; g.visible = !!H && hyp(H.x - eye4.x, H.z - eye4.z) < SEEN; if (H) { g.position.set(H.x, ground(H.x, H.z, H.y + 1) + .02, H.z); g.rotation.set(0, H.h, 0); } s.px = s.rz = 0; return; }      // out on foot: the car waits where they left it
      if (c.inRig >= 0 && c.state !== 'out') { g.visible = false; s.b.v = c.v; return; }
      const d = hyp(c.x - eye4.x, c.z - eye4.z); g.userData.dark = c.state === 'out'; g.visible = d < SEEN || c === G.view; s.b.v = c.state === 'truck' ? 0 : c.v;
      if (c.state === 'truck') { seat(c, g); g.visible = !!R1 || SM.seatOf(c.i, riders(), G.id)[2] < 5 && (seen0 || inBay()); return; } if (d < 170) lie(s, c, dt); else { s.px *= .9; s.rz *= .9; } g.position.set(c.x, c.y + .02 + (d < 170 && s.bd ? s.bd.hy : 0), c.z); if (d < 60) roll4(s, s.b.ws, c.air, dt, s.b.P && s.b.P.m); g.rotation.set(s.px, c.h, s.rz); if (c.tk && !trick(c.tk, g, dt)) c.tk = null;
      for (const w of s.b.ws || []) w.rotation.x += c.v * dt / (w.userData.r || .36); if (s.rig && s.rig.arm.id !== c.weapon && c.state !== 'out') { GU.remove(g); s.rig = GU.fit(g, s.car, null, c.weapon, true); }
      if (window.CARVEST && d < 170) CARVEST.fit(g, s.car, CARVEST.level(c)); if (s.rig) { s.hot -= dt; const o = s.to; let yaw = 0, pit = 0; if (s.hot > 0 && o) { yaw = ang(Math.atan2(o.x - c.x, o.z - c.z) - c.h); pit = s.rig.pitch; } else if (s.hot > 0 && c.human && c.gun) [yaw, pit] = c.gun; GU.aim(s.rig, yaw, pit, dt, s.hot > .3); s.rig.cd -= dt; }
      if (d < 150) { if (!c.onRoad && c.y > .1 && c.v > 9 && !c.air && Math.random() < dt * 11) dust(c, 1); wear2(c, dt); }
    });
    if (G.rigMeshes) part('tankvoice', () => { let b = 0, u = null, mine = false; for (const q of M.cars) { if (!(q.inRig >= 0) || q.state === 'out' || q.state === 'truck') continue; const g = G.rigMeshes[q.inRig], own = q === G.view, d = own ? 0 : hyp(q.x - eye4.x, q.z - eye4.z), l = own ? 1 : d > 150 ? 0 : Math.min(.8, 24 / Math.max(24, d)) * (1 - d / 150); if (g && l > b) { b = l; u = g.userData; mine = q === G.me; } } RIFTTANK.sound(run && !G.hold ? b : 0, u ? u.v || 0 : 0, mine ? !!(K.up || K.down) : !!u && Math.abs(u.v || 0) > 2); });
    if (G.rigMeshes) for (let i = 0; i < G.rigMeshes.length; i++) part('tank', () => { const g = G.rigMeshes[i], r = M.rigs[i]; if (!g || !r) return; const occ = M.cars.find((c) => c.inRig === r.i && c.state !== 'out'); if (occ) { g.visible = true; rigAt(g, occ.x, occ.y, occ.z, occ === G.me ? h : occ.h, true, dt); if (occ !== G.me) { const u = g.userData, A = !occ.human && !G.net && occ.ai, o = A ? A.foe : u.to; u.hot = A && o ? 1 : (u.hot || 0) - dt; u.aim(o && u.hot > 0 ? ang(Math.atan2(o.x - occ.x, o.z - occ.z) - occ.h) : 0, 0, dt); } } else { const near = hyp(r.x - eye4.x, r.z - eye4.z) < SEEN; if (near && !(g.visible && g.userData.at === r.x + r.z)) { rigAt(g, r.x, ground(r.x, r.z, r.y + 1), r.z, r.h, false, 0); g.userData.at = r.x + r.z; } g.visible = near; } if (occ) g.userData.at = null; });
    part('walkers', walkers, dt); part('volley', volley, dt); part('falls', falls, dt); const m = G.me; car.visible = m.state !== 'truck' || seen0 || inBay(); if (m.state === 'truck') { seat(m, car); window._cy = R1 ? m.h : T.h; } else if (m.state !== 'out') { lie(G, m, dt, h); car.position.set(m.x, m.y + .02 + (G.bd ? G.bd.hy : 0), m.z); if (m.foot <= 0) roll4(G, wheels, m.air, dt, bodyM); if (bodyM) bodyM.rotation.x = bodyM.rotation.z = 0; car.rotation.set(G.px, h, G.rz); if (window.CARVEST) CARVEST.fit(car, curCar, CARVEST.level(m)); if (G.tk) { if (trick(G.tk, car, dt)) { if (Math.random() < dt * 40) G.sys.puff('smoke', m.x - Math.sin(h) * 1.6, m.y + .5, m.z - Math.cos(h) * 1.6, 0, .4, 0, .5, 2.2, .8); } else G.tk = null; } wear2(m, dt); } else car.position.set(G.view.x, G.view.y - 40, G.view.z);
    const out = m.state === 'live' && m.foot > 0, dk = !!m.deck && !!ridden() && !!RAIDVIEW.inn; if (out || dk || G.empty) { G.empty = out || dk; wheel(!out && !dk); }
    if (dk && G.foot) { const F = G.fw || (G.fw = FW.start(m.h)), ud = G.foot.userData; G.foot.visible = true; G.foot.position.set(m.deck.u, WD.SHIP.f + m.deck.y + .01, m.deck.v).applyMatrix4(RAIDVIEW.inn.matrixWorld); G.foot.rotation.set(0, F.by, 0); const ay = ang(h - F.by); if (ud && ud.tick) part('body', () => ud.tick(dt, m.v, 0, ay, F.pitch, F)); else if (ud && ud.rig) part('body', () => stance(ud, dt, 0, G.t || 0, m.v > 1, ay, F.pitch, F)); else if (ud && ud.legL) { const q = m.v > 1 ? Math.sin(F.ph * PI * 2) * .5 : 0; ud.legL.rotation.x = q; ud.legR.rotation.x = -q; } whirl(G.foot); if (G.footShadow) { G.footShadow.visible = true; G.footShadow.position.copy(G.foot.position); G.footShadow.position.y += .02; } if (G.trail) G.trail.visible = false; }
    if (out) {
      if (G.foot) { const fy = ground(m.x, m.z, m.y + 1), mv = Math.abs(m.v) > 1, F = G.fw; G.foot.visible = true; if (F) { G.seen = { F, t: G.t }; soil(F, m.x, fy, m.z); } G.foot.position.set(m.x, F && F.air ? m.y : fy, m.z); G.foot.rotation.set(0, F ? F.by : h, 0); const ay = G.aimYaw + (F ? ang(h - F.by) : 0); const ud = G.foot.userData; if (ud && ud.tick) part('body', () => ud.tick(dt, m.v, 0, ay, G.aimPit, F)); else if (ud && ud.rig) { try { stance(ud, dt, 0, G.t || 0, mv, ay, G.aimPit, F); } catch (e) {} } else if (ud && ud.legL) { const sw = Math.sin((G.walkT || 0) * 6) * (mv ? .5 : .05), bob = mv ? Math.abs(Math.sin((G.walkT || 0) * 6)) * .05 : 0; G.foot.position.y = fy + bob; ud.legL.rotation.x = sw; ud.legR.rotation.x = -sw; } whirl(G.foot); if (G.footShadow) { G.footShadow.visible = true; if (G.trail) G.trail.userData.tick(dt, ud.rifle, !!(ud.arms && ud.arms.live)); G.footShadow.position.set(m.x, fy + .03, m.z); } }
      if (m.husk) { car.visible = true; car.position.set(m.husk.x, ground(m.husk.x, m.husk.z, m.husk.y + 1) + .02, m.husk.z); car.rotation.set(0, m.husk.h, 0); } else car.visible = false;
    } else if (!dk) { const f = down1(m); if (f && m.state === 'down') car.visible = false; if (G.foot && !(f && f.g === G.foot)) G.foot.visible = false; if (G.footShadow) G.footShadow.visible = false; if (G.trail) G.trail.visible = false; if (m.state === 'live' && m.inRig >= 0) car.visible = false; }
    if (m.flown) { car.visible = false; if (G.foot) G.foot.visible = false; if (G.footShadow) G.footShadow.visible = false; }
  }
  /** The helicopter or the ship that brings the squad in, in place of the carrier. */
  const ridden = () => G.sim.raid && G.sim.raid.ride || null;
  function seat(c, g) { const R1 = ridden(); if (R1) { RAIDVIEW.sit(c, g); return; } let [o, u] = SM.seatOf(c.i, riders(), G.id), a = 0; const T = G.ship.g; if (c === G.me && G.go) { const t = clamp(G.go.t / OUT, 0, 1), k = t * t * (3 - 2 * t); o = mix(o, -8.2, k * k); u = mix(u, -2, k); a = -.42 * k - Math.sin(k * PI) * .5; } P0.set(o, SM.DECK, u).applyMatrix4(T.matrixWorld); g.position.copy(P0); g.rotation.set(T.rotation.x, T.rotation.y + a, a * .16); }

  // ------------------------------------------------------------------ the drop
  // Deploy: the clamps let go, the car slides sideways out of the door (OUT seconds), and does a stunt in the air before it lands.
  const OUT = .62, STUNTS = ['roll', 'spin', 'flip', 'twist'], ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, up0 = new X.Vector3();
  /** How long a car that jumps now stays in the air. */
  function airtime(c) { const f = ground(c.x + Math.sin(c.h) * c.v, c.z + Math.cos(c.h) * c.v, c.y + 1), d = Math.max(0, c.y - f); return (c.vy + Math.sqrt(Math.max(0, c.vy * c.vy + 28 * d))) / 14; }
  const stunt = (c, k) => ({ c, t: 0, T: Math.max(.7, airtime(c)), k, s: c.i % 2 ? 1 : -1 });
  /** Turns a car over while it is in the air, about its middle. Done well before the wheels touch down. */
  function trick(q, g, dt) {
    q.t += dt; const t = q.t / (q.T * .86); if (t >= 1 || !q.c.air && q.t > .2 || q.c.state !== 'live') return false; const a = ease(t) * PI * 2; up0.set(0, .62, 0).applyQuaternion(g.quaternion); g.position.add(up0);
    if (q.k === 'spin') g.rotateY(a * q.s); else if (q.k === 'flip') g.rotateX(-a); else if (q.k === 'twist') { g.rotateY(Math.sin(t * PI) * .5 * q.s); g.rotateZ(a * q.s); } else g.rotateZ(a * q.s); up0.set(0, .62, 0).applyQuaternion(g.quaternion); g.position.sub(up0); return true;
  }
  /** What a hurt car looks like: smoke, then more of it, then fire. A shield shows as a glow of sparks. */
  function wear2(c, dt) { if (c.state === 'down' && down1(c)) return;
    const k = c.state === 'out' ? 0 : c.state === 'down' ? .08 : c.hp / c.max; if (c.state === 'out' && G.sim.t - c.out > WRECK - 2) return; const s = Math.sin(c.h), q = Math.cos(c.h); if (k < .6 && Math.random() < dt * (4 + (0.6 - k) * 26)) G.sys.puff('smoke', c.x + s * 1.1 + Math.random() - .5, c.y + .95, c.z + q * 1.1 + Math.random() - .5, s * c.v * .5, 1.9, q * c.v * .5, .4, 1.9 + (1 - k), .9); if (k < .28 && Math.random() < dt * (c.state === 'out' ? 22 : 11)) G.sys.puff('fire', c.x + s * 1.2 + (Math.random() - .5) * .9, c.y + .85, c.z + q * 1.2 + (Math.random() - .5) * .9, s * c.v * .8, 1.6, q * c.v * .8, .32, .95, .32);
    if (c.on > 0 && c.K.kind === 'surge' && Math.random() < dt * 40) G.sys.puff('fire', c.x - s * 2.1 + q * (Math.random() < .5 ? .5 : -.5), c.y + .45, c.z - q * 2.1, s * c.v * .6, .2, q * c.v * .6, .3, .7, .2); if (c.on > 0 && c.K.kind === 'bulwark' && Math.random() < dt * 24) { const a = Math.random() * 6.28; G.sys.spark(c.x + Math.sin(a) * 2, c.y + .4 + Math.random() * 1.3, c.z + Math.cos(a) * 2, .7); }
  }

  // ------------------------------------------------------------------ the rigs and going on foot
  /** A tank (rifttank.js draws it). Nobody owns it until a driver on foot climbs in. */
  const makeRig = () => RIFTTANK.make();
  /** Where a tank stands or drives: on the slope of the ground, its tracks running as it moved. */
  function rigAt(g, px, py, pz, a, on, dt) {
    const s = Math.sin(a), q = Math.cos(a), p0 = g.position, u = g.userData, m = (px - p0.x) * s + (pz - p0.z) * q, jump = hyp(px - p0.x, pz - p0.z) > 8, e = jump || !dt ? 1 : 1 - Math.exp(-dt * 9), y = (f, l) => ground(px + s * f + q * l, pz + q * f - s * l, py + 1.6);
    const w = jump || !dt ? 0 : ang(a - g.rotation.y); if (!jump && dt > 0) u.v = (u.v || 0) + (m / dt - (u.v || 0)) * e; else u.v = 0;
    const pit = clamp(-Math.atan2(y(2.6, 0) - y(-2.6, 0), 5.2), -.45, .45), rol = clamp(Math.atan2(y(0, 1.2) - y(0, -1.2), 2.4), -.35, .35); u.p = jump ? pit : (u.p || 0) + (pit - (u.p || 0)) * e; u.r = jump ? rol : (u.r || 0) + (rol - (u.r || 0)) * e;
    p0.set(px, py + .02, pz); g.rotation.set(u.p, a, u.r); u.roll(jump ? 0 : m, w, 0, on);
    if (on && dt > 0 && (u.fume = (u.fume || 0) - dt) <= 0) { u.fume = .16; for (const o of [-1, 1]) G.sys.puff('smoke', px - s * 3.8 + q * o, py + 1.6, pz - q * 3.8 - s * o, s * u.v * .4 - s, .9, q * u.v * .4 - q, .2, 1.1, .8); if (Math.abs(u.v) > 6 && !G.sim.cars.some((c) => c.inRig >= 0 && G.rigMeshes[c.inRig] === g && c.onRoad)) for (const o of [-1.4, 1.4]) G.sys.puff('dust', px - s * 3.2 + q * o, py + .3, pz - q * 3.2 - s * o, 0, .9, 0, .5, 2.6, .9); }
  }
  /** A driver out of the car: a small figure that walks. */
  function makePerson() {
    const g = new X.Group();
    const cloth = new X.MeshStandardMaterial({ color: 0x434b36, roughness: .9 }),      // olive fatigues
      skin = new X.MeshStandardMaterial({ color: 0xcf9b74, roughness: .7 }),
      gear = new X.MeshStandardMaterial({ color: 0x2a2f26, roughness: .78 }),            // plate carrier + helmet
      pack = new X.MeshStandardMaterial({ color: 0x55513c, roughness: .94 }),            // rucksack
      boot = new X.MeshStandardMaterial({ color: 0x3b3022, roughness: .82 }),            // tan boots
      red = new X.MeshStandardMaterial({ color: 0xd42a20, roughness: .55 });             // medic cross
    const add = (geo, mat, x, y, z, p) => { const m = new X.Mesh(geo, mat); m.position.set(x, y, z); (p || g).add(m); return m; };
    // legs pivot at the hip (y .82) and hang to the ground, with boots
    const legL = add(new X.BoxGeometry(.23, .82, .26), cloth, -.16, .82, 0), legR = add(new X.BoxGeometry(.23, .82, .26), cloth, .16, .82, 0);
    legL.geometry.translate(0, -.41, 0); legR.geometry.translate(0, -.41, 0);
    add(new X.BoxGeometry(.26, .16, .36), boot, 0, -.74, .05, legL); add(new X.BoxGeometry(.26, .16, .36), boot, 0, -.74, .05, legR);
    // torso, plate carrier front/back, arms
    add(new X.BoxGeometry(.58, .76, .34), cloth, 0, 1.24, 0);
    add(new X.BoxGeometry(.5, .56, .13), gear, 0, 1.3, .2); add(new X.BoxGeometry(.5, .56, .11), gear, 0, 1.3, -.19);
    add(new X.BoxGeometry(.17, .66, .21), cloth, -.4, 1.26, 0); add(new X.BoxGeometry(.17, .66, .21), cloth, .4, 1.26, 0);
    // rucksack with a red medic cross
    add(new X.BoxGeometry(.46, .66, .3), pack, 0, 1.3, -.33);
    add(new X.BoxGeometry(.24, .08, .05), red, 0, 1.34, -.49); add(new X.BoxGeometry(.08, .24, .05), red, 0, 1.34, -.49);
    // neck, head, helmet
    add(new X.BoxGeometry(.16, .12, .16), skin, 0, 1.68, 0); add(new X.SphereGeometry(.19, 12, 10), skin, 0, 1.82, 0);
    add(new X.SphereGeometry(.24, 14, 9, 0, 6.3, 0, 2), gear, 0, 1.86, 0);
    g.rotation.order = 'YXZ'; g.traverse((o) => { o.frustumCulled = false; }); g.userData = { legL, legR }; return g;
  }
  /** A compact two-handed carbine for the on-foot driver: barrel along +z, grip near the origin. `acc` is the glow accent. */
  /** The on-foot body is the player's own driver, out of the car: the same cast member, suit and helmet, built on the shared rig. */
  // Procedural 3D armour plates for the premium (Market outfit) skins, bolted onto the driver's rig bones so they move with the body.
  function footArmor(r, col) {
    const R = r.rest, B = r.B;
    const a = col.a, b = col.b, c = col.c;
    // Deep crimson scale plate, bright metallic gold edging, dark leather underlayer - the three materials of the reference dragon armour.
    const redC = new X.Color(a).lerp(new X.Color(0x1c0806), .5), goldC = new X.Color(0xc98a2a);
    let tex = null; try { const cur = window.SUITS && SUITS.cur(), pe = cur && SUITS.pic(cur); if (pe && pe.t) { tex = pe.t.clone(); tex.encoding = X.sRGBEncoding; tex.wrapS = tex.wrapT = X.RepeatWrapping; tex.repeat.set(2, 2); tex.needsUpdate = true; } } catch (e) {}
    const red = () => tex ? new X.MeshStandardMaterial({ map: tex, color: new X.Color(a).multiplyScalar(1.1), metalness: .12, roughness: .55, envMapIntensity: .35 }) : new X.MeshStandardMaterial({ color: redC, metalness: .05, roughness: .62, flatShading: true, envMapIntensity: .3 });
    const gold = () => new X.MeshStandardMaterial({ color: goldC, emissive: new X.Color(0x4a3008), emissiveIntensity: col.glow ? .38 : .22, metalness: .6, roughness: .36, flatShading: true, envMapIntensity: .7 });
    const dark = () => new X.MeshStandardMaterial({ color: b, metalness: .3, roughness: .66, flatShading: true });
    const put = (key, mesh, cx, cy, cz) => { mesh.position.set(cx - R[key].x, cy - R[key].y, cz - R[key].z); mesh.castShadow = false; mesh.frustumCulled = false; B[key].add(mesh); return mesh; };
    const grp = (key, cx, cy, cz) => { const g = new X.Group(); g.position.set(cx - R[key].x, cy - R[key].y, cz - R[key].z); g.frustumCulled = false; B[key].add(g); return g; };
    // One dragon scale: a flattened 4-sided plate, pointed tip at +Y, base at origin. Red plate shows only a thin gold rim and a gold tip (a slightly bigger gold plate just behind it); goldTip makes the whole scale gold.
    const scale = (len, wid, goldTip) => {
      const g = new X.Group();
      const bg = new X.ConeGeometry(wid, len, 4); bg.translate(0, len / 2, 0);
      const body = new X.Mesh(bg, goldTip ? gold() : red()); body.scale.z = .32; g.add(body);
      if (!goldTip) { const eg = new X.ConeGeometry(wid * 1.07, len * 1.06, 4); eg.translate(0, len * 1.06 / 2, 0); const edge = new X.Mesh(eg, gold()); edge.scale.z = .32; edge.position.set(0, -.003, -.004); g.add(edge);
        const gt = new X.ConeGeometry(wid * .5, len * .26, 4); gt.translate(0, len - len * .26 / 2, 0); const tip = new X.Mesh(gt, gold()); tip.scale.z = .33; tip.position.z = .002; g.add(tip); }
      g.frustumCulled = false; return g;
    };
    const chY = (R.chest.y + R.upL.y) / 2, shY = R.upL.y, shX = Math.abs(R.upL.x), hipx = Math.abs(R.thL.x) || .14;
    // ---- Cuirass: a central gold feather emblem over layered red scale pecs, a gold sternum ridge, dark gorget collar.
    const cu = grp('chest', 0, chY + .05, 0);
    const shell = new X.Mesh(new X.SphereGeometry(.2, 24, 18), red()); shell.scale.set(1.02, 1.3, .6); shell.position.set(0, .02, .02); cu.add(shell);
    // overlapping scale rows across the chest
    for (let row = 0; row < 3; row++) { const n = 4 - (row & 1); for (let k = 0; k < n; k++) { const f = n > 1 ? k / (n - 1) - .5 : 0; const sc = scale(.1 - row * .008, .05, false); sc.position.set(f * .17, .11 - row * .075, .17 - Math.abs(f) * .05 - row * .004); sc.rotation.set(-1.15, -f * .5, 0); cu.add(sc); } }
    // gold feather/wing emblem fanning up from the sternum
    for (let k = -3; k <= 3; k++) { const sc = scale(.09 + (3 - Math.abs(k)) * .03, .03, true); sc.position.set(k * .022, .16 + (3 - Math.abs(k)) * .01, .2); sc.rotation.set(-.5, 0, -k * .34); cu.add(sc); }
    const ridge = new X.Mesh(new X.BoxGeometry(.022, .3, .04), gold()); ridge.position.set(0, -.04, .2); cu.add(ridge);
    const collar = new X.Mesh(new X.TorusGeometry(.082, .026, 10, 22, PI * 1.3), dark()); collar.rotation.set(PI / 2.2, 0, 0); collar.position.set(0, .27, .03); cu.add(collar);
    // ---- Pauldrons: big layered dragon-scale shoulder guards sweeping up and outward, top row gold, gold-rimmed red below.
    for (const [s, q] of [['L', 1], ['R', -1]]) {
      const pg = grp('chest', q * (shX + .005), shY - .01, 0);
      const base = new X.Mesh(new X.SphereGeometry(.1, 12, 10), red()); base.scale.set(1.15, 1.05, 1.15); base.position.set(q * .02, -.01, 0); pg.add(base);
      // two layers of big pointed scales fanning up and outward — a spiky dragon pauldron
      const lay = [[-.5, .95, 0], [-.17, 1.05, 0], [.17, 1.05, 0], [.5, .95, 0], [-.33, 1.2, 1], [0, 1.35, 1], [.33, 1.2, 1]];
      for (const [fan, len, up] of lay) { const sc = scale(.17 * len, .062, up === 1 && Math.abs(fan) < .1); sc.position.set(q * (.05 + up * .012), -.02 + up * .075, fan * .19); sc.rotation.set(-.22 - up * .12, -q * fan * .6, q * (.32 + up * .08)); pg.add(sc); }
    }
    // ---- Tassets: a central pointed plate at the groin and two hip plates, textured to match, with a thin gold trim.
    const sk = grp('hips', 0, R.hips.y + .03, 0);
    const vg = new X.ConeGeometry(.062, .19, 4); vg.translate(0, .095, 0); const vplate = new X.Mesh(vg, red()); vplate.scale.z = .4; vplate.position.set(0, -.05, hipx + .05); vplate.rotation.set(PI - .3, 0, 0); vplate.frustumCulled = false; sk.add(vplate);
    const vt = new X.Mesh(new X.BoxGeometry(.011, .17, .011), gold()); vt.position.set(0, -.05, hipx + .066); vt.rotation.set(PI - .3, 0, 0); sk.add(vt);
    for (const q of [1, -1]) { const hp = new X.Mesh(new X.BoxGeometry(.09, .13, .05), red()); hp.position.set(q * (hipx * .7), -.07, hipx * .5); hp.rotation.set(.2, q * .4, 0); sk.add(hp);
      const ht = new X.Mesh(new X.BoxGeometry(.012, .13, .012), gold()); ht.position.set(q * (hipx * .7 + .04), -.07, hipx * .5 + .02); ht.rotation.copy(hp.rotation); sk.add(ht); }
    const belt = new X.Mesh(new X.TorusGeometry(hipx + .035, .028, 10, 28), dark()); put('hips', belt, 0, R.hips.y + .055, 0); belt.rotation.x = PI / 2; belt.scale.set(1, 1, .72);
    const buck = new X.Mesh(new X.ConeGeometry(.045, .07, 4), gold()); buck.rotation.x = PI; put('hips', buck, 0, R.hips.y + .085, hipx + .05);
    // ---- Thigh guards: a red plate with a pointed gold-edged scale down the front.
    for (const s of ['L', 'R']) { const ty = (R['th' + s].y + R['sh' + s].y) / 2 + .06, tz = .07, tx = R['th' + s].x;
      const gd = new X.Mesh(new X.SphereGeometry(.088, 16, 14), red()); gd.scale.set(.9, 1.4, .58); put('th' + s, gd, tx, ty, tz);
      const t = new X.Mesh(new X.BoxGeometry(.014, .17, .014), gold()); put('th' + s, t, tx, ty, tz + .05); }
    // ---- Greaves: a red shin plate, a gold-edged kneecap scale, a pointed scale down the shin.
    for (const s of ['L', 'R']) { const sy = (R['sh' + s].y + R['fo' + s].y) / 2 + .04, sz = .066, sx = R['sh' + s].x;
      const gd = new X.Mesh(new X.SphereGeometry(.062, 16, 14), red()); gd.scale.set(.78, 1.55, .54); put('sh' + s, gd, sx, sy, sz);
      const knee = new X.Mesh(new X.SphereGeometry(.04, 12, 10, 0, PI * 2, 0, PI / 1.7), gold()); knee.scale.set(1, .8, .9); put('sh' + s, knee, sx, R['sh' + s].y + .01, sz + .006);
      const t = new X.Mesh(new X.BoxGeometry(.013, .16, .013), gold()); put('sh' + s, t, sx, sy, sz + .035); }
    // ---- Boots: a gold toe cap over the dragon-scale boot.
    for (const s of ['L', 'R']) { const toe = new X.Mesh(new X.SphereGeometry(.05, 14, 12, 0, PI * 2, 0, PI / 1.8), gold()); toe.scale.set(1, .6, 1.5); put('fo' + s, toe, R['fo' + s].x, R['fo' + s].y - .02, R['fo' + s].z + .07); }
    // ---- Bracers: a red forearm guard with a gold-edged scale, a swept-back spike, and gold claw tips on the fingers.
    for (const s of ['L', 'R']) { const mx = (R['lo' + s].x + R['ha' + s].x) / 2, my = (R['lo' + s].y + R['ha' + s].y) / 2, mz = (R['lo' + s].z + R['ha' + s].z) / 2 + .03;
      const ga = new X.Mesh(new X.SphereGeometry(.048, 14, 12), red()); ga.scale.set(.98, 1.5, .98); put('lo' + s, ga, mx, my, mz);
      const edge = new X.Mesh(new X.BoxGeometry(.012, .13, .012), gold()); put('lo' + s, edge, mx, my, mz + .04);
      const spike = scale(.1, .026, true); const sp = put('lo' + s, spike, mx, R['lo' + s].y + .04, mz - .05); sp.rotation.set(2.6, 0, 0);
      const cuff = new X.Mesh(new X.TorusGeometry(.05, .011, 8, 20), gold()); cuff.rotation.x = PI / 2; put('ha' + s, cuff, R['ha' + s].x, R['ha' + s].y + .03, mz); }
    // ---- Rank flourishes: Legendary gets brighter gold (handled by glow) and a taller central tassette spike already present; Epic a gold chest stud.
    const leg = col.rank === 'Legendary', epic = col.rank === 'Epic' || leg;
    if (epic) { const stud = new X.Mesh(new X.SphereGeometry(.03, 16, 12), gold()); put('chest', stud, 0, chY + .16, .215); }
    // ---- Back: a row of gold-edged spine scales down the back.
    for (let i = 0; i < 4; i++) { const sc = scale(.09 - i * .008, .04, false); const m = put('chest', sc, 0, chY + .12 - i * .085, -.08); m.rotation.set(PI + .2, 0, 0); }
  }

  const armoured = () => !!(window.ARMOUR && window.SUITS && SUITS.cur() && ARMOUR.has(SUITS.cur().id));
  /** other: 'driver.suit' of somebody else, held: the weapon in their hands. Without it, you. */
  const makeFootDriver = (other, held) => { if (!other) return body1(); const [d, s] = other.split('.'); return window.SUITS ? SUITS.as(s || '', () => body1(d, held)) : body1(d, held); };
  function body1(other, held) {
    if (!window.RIG || !window.DRIVERS) return makePerson(); const D = DRIVERS, me = other ? { sel: other, lvl: 0 } : D.me, item = other ? HANDS.D.of(held || 'sentry') : HANDS.cur(), gun = () => other ? HANDS.make(item.id, 0xff5a3a, false, {}, true) : HANDS.make(item.id, D.glow || 0xff5a3a);
    try {
      const real = armoured() && ARMOUR.make(SUITS.cur().id, me.sel, gun(), false, !!other); if (real) return real;            // an outfit with a model of its own
      // HELMET: off while we build the character, so the face is visible (flip FOOT_HELMET back to 1 when the look is finished).
      const FOOT_HELMET = 0;
      const g = new X.Group(), F = D.figure(me.sel, { helm: FOOT_HELMET, dense: 1, gaunt: 1 }), r = RIG.make(F, g); r.who = me.sel; { const q = window.SUITS && SUITS.cur(); if (window.KIT && !(q && q.kind === 'outfit')) KIT.wear(r, { vest: true }); }
      if (FOOT_HELMET) {
        const helm = D.buildHelmet(F.d, me.lvl | 0, D.shell || 0, D.glow || 0, 0);   // full detailed helmet (not the through-glass dome)
        helm.position.set(0, r.J.head.y + .04 - r.rest.head.y, r.J.head.z + .008 - r.rest.head.z); helm.scale.setScalar(.95); r.B.head.add(helm);
        const neck = new X.Mesh(new X.CylinderGeometry(.056, .07, .16, 14), new X.MeshStandardMaterial({ color: 0x0c0d0f, roughness: .9 })); neck.position.set(0, -.02, .012); r.B.head.add(neck);
      }
      // The body sculpt gives the muscular base; real dragon-scale plates (gold-edged pauldrons, chest emblem, tassets, bracers, leg guards) are bolted onto the rig bones over it, matching the reference armour.
      try { const q = window.SUITS && SUITS.cur(); if (q && q.kind === 'outfit' && !(other && window.ARMOUR && ARMOUR.has(q.id))) footArmor(r, { a: q.a, b: q.b, c: q.c, glow: q.glow, rank: q.rank }); } catch (e) { console.warn('footArmor', e); }
      // The weapon rides the driver, sized to their build so a taller racer carries a bigger carbine; both hands reach it in the pose.
      const H = r.rest.hips.y, hipx = Math.abs(r.rest.thL.x) || .14, wide = clamp(H / .82, .82, 1.25), rifle = gun(), holder = new X.Group(), blade = item.kind === 'blade', sc = blade ? wide : clamp(H / .98, .8, 1.06), size = r.J.wristR.distanceTo(r.J.fingR) / D.palm(me.sel, 'R').size;
      holder.scale.setScalar(sc); holder.position.set(0, H + .30 * wide, 0); holder.add(rifle); g.add(holder);
      // Hands that close (GRIP) in place of the stiff ones, and a cuff over the end of each sleeve.
      RIG.sleeves(r); for (const s of ['L', 'R']) r.B['lo' + s].add(GRIP.cuff(me.sel, r.rest['ha' + s].clone().sub(r.rest['lo' + s]), size));
      if (window.ARMOUR && !FOOT_HELMET) ARMOUR.trim(r.B.head, r.J.neck.clone().sub(r.rest.head));
      const pair = (gun, k) => GRIP.pair(g, gun, { id: me.sel, size, scale: k, span: .29 * size / k, bare: !!other }), grip = pair(rifle, sc), arms = HANDS.carry(rifle);
      g.rotation.order = 'YXZ'; g.scale.set(1.06, 1, 1.06); g.traverse((o) => { o.frustumCulled = false; if (o.isMesh) o.castShadow = true; }); g.userData = { rig: r, rifle, arms, holder, grip, at: holder.position.clone(), arm: { R: { at: new X.Vector3(), l: r.len.aR + r.len.bR }, L: { at: new X.Vector3(), l: r.len.aL + r.len.bL } } };
      const ud = g.userData; ud.rearm = (now) => { const old = [ud.rifle, ud.grip.hands.R.g, ud.grip.hands.L.g], k = HANDS.D.of(now.userData.id).kind === 'blade' ? wide : clamp(H / .98, .8, 1.06); holder.remove(ud.rifle); g.remove(old[1], old[2]); holder.scale.setScalar(k); holder.add(now); ud.rifle = now; ud.grip = pair(now, k); ud.arms = HANDS.carry(now); return old; };
      return g;
    } catch (e) { console.warn('footDriver', e); return makePerson(); }
  }
  const M0 = new X.Matrix4(), M1 = new X.Matrix4();
  /** How each of the six carries themselves. Only looks: speed, steps and reach are the same for all (shared/footwork.js), or it would not be fair.
      wide: between the feet; low: metres deeper in the knees; lean, bob, twist, roll: into the run, up and down, shoulders, hips; knee: how high the feet come up;
      chest, tip: chest forward and head to the side; ease, pace, eyes: standing, how far the weight shifts, how quickly, how much they look about. */
  const USUAL = { wide: 1, low: 0, lean: 1, bob: 1, twist: 1, roll: 1, knee: 1, chest: 0, tip: 0, ease: 1, pace: 1, eyes: 1 }, MANNER = {
    ace: { bob: 1.45, knee: 1.12, lean: 1.08, ease: 1.1, pace: 1.35, eyes: 1.3 },                                                          // the rookie: light, eager, looks at everything
    nova: { wide: .88, bob: .6, twist: .7, roll: .7, lean: .82, chest: -.03, tip: .07, ease: .45, pace: .7, eyes: .55 },                    // the mind reader: upright and very still
    blaze: { wide: 1.15, low: .012, bob: .9, twist: 1.45, roll: 1.35, lean: .75, chest: -.05, ease: .7, pace: .85, eyes: .8 },             // the wall: feet apart, chest out, shoulders swinging
    yuki: { wide: .95, twist: 1.15, roll: 1.8, bob: 1.05, tip: -.10, ease: 1.9, pace: .85 },                                               // the drifter: loose in the hips, always on one leg
    bear: { wide: 1.18, low: .035, bob: 1.35, twist: .85, roll: 1.6, knee: .72, lean: 1.15, chest: .07, ease: .9, pace: .6, eyes: .7 },     // the veteran: low, heavy, feet close to the ground
    zuri: { wide: .85, lean: 1.4, bob: .75, knee: 1.35, twist: 1.2, chest: .03, ease: .8, pace: 1.2 },                                      // the launch: a sprinter, far forward, knees high
  }; for (const k in MANNER) MANNER[k] = Object.assign({}, USUAL, MANNER[k]);
  const wayOf = (r) => MANNER[r.who] || USUAL;
  /** A cut comes out of the whole body: wound up it sits back over the rear leg, then hips and shoulders come round, a foot goes ahead and the weight lands on it. */
  function cutting(po, A) {
    const { on, k, w } = A.body, back = on * (1 - k), hit = on * k, st = po.settle == null ? po.moves ? 1 : 0 : po.settle, add = (n, x, y, z) => { const p = po[n] || NONE; po[n] = [p[0] + x, p[1] + y, (p[2] || 0) + z]; }, t = A.lean;
    add('hips', 0, -w.sink * (.45 * back + hit), (-.06 * back + w.reach * hit) * (.4 + .6 * st)); add('turn', .06 * hit, t * .45, 0); add('chest', w.bow * hit - .10 * back, 0, -t * .16); add('head', -w.bow * .8 * hit + .06 * back, -t * .95, 0); po.lift = (po.lift || 0) - w.sink * (.45 * back + hit) * .9;
    if (st > .01) { const f = 'fo' + w.foot, o = w.foot === 'R' ? 'foL' : 'foR', up = Math.sin(PI * clamp(k * 1.25, 0, 1)) * on; add(f, 0, .09 * up * st, (.34 * hit - .05 * back) * st); add(o, 0, 0, -.20 * hit * st); const q = 'f' + (w.foot === 'R' ? 'L' : 'R'); add(q, .38 * hit * st, 0, 0); }
    if (A.body.up) { const q = Math.min(1, A.body.up / .4); add('foL', 0, .26 * q, -.16 * q); add('foR', 0, .16 * q, .10 * q); }
  }
  /** What a cut does with the whole figure g: round on the spot, and off the ground. After its pose, before the light of the blade. */
  function whirl(g) { const u = g.userData, A = u.arms; if (!A || !A.blade || !u.rifle) return; u.rifle.userData.root = g; if (A.spin) g.rotation.y += A.spin; if (A.leap) g.position.y += A.leap; }
  /** With a gun: the left side ahead, the stock in the right shoulder, the cheek down to the sight. */
  function square(po, A, mv) {
    const up = A.up, k = A.blade ? 0 : 1, a = k * (.16 + .22 * up), b = k * (.14 + .24 * up), W = A.twist;
    po.turn = [po.turn[0], po.turn[1] - a, po.turn[2]]; po.chest = [po.chest[0] + .07 * up * k, po.chest[1] + W - b, po.chest[2]]; po.head = [po.head[0] + .15 * up * k, po.head[1] + (a + b) * .95, (po.head[2] || 0) + .13 * up * k]; const q = po.settle != null ? po.settle * k : k && !mv && !po.moves ? 1 : 0; if (q) { po.foL = [po.foL[0], po.foL[1], po.foL[2] + (.09 + .05 * up) * q]; po.foR = [po.foR[0] * (1 + .1 * q), po.foR[1], po.foR[2] - (.08 + .06 * up) * q]; } if (po.look) po.head[1] += po.look * .75 * (1 - up);
    if (A.body) cutting(po, A);
    return po;
  }
  /** The same moves for a suit of armour (game/src/armour.js), whose own skeleton is posed there. */
  const moves = (r, F, t, A) => square(stride(r, F, t), A, false);
  /** The on-foot driver one step on: the weapon first, then the body with both hands on it. */
  function stance(ud, dt, ph, t, mv, yaw, pitch, F) {
    const A = ud.arms, r = ud.rig, R = r.rest; A.tick(dt, yaw, pitch); const po = square(F ? stride(r, F, t) : footPose(r, ph, t, mv), A, mv), up = A.up, k = A.blade ? 0 : 1, W = A.twist; ud.holder.rotation.y = W + (po.carry || 0) * -.35 * k * (1 - up); ud.holder.rotation.x = (po.carry || 0) * .30 * k * (1 - up); ud.holder.position.copy(ud.at); ud.holder.position.y += (po.lift || 0); ud.holder.position.x += (po.swing || 0) * k; ud.holder.updateMatrix(); ud.rifle.updateMatrix(); M0.multiplyMatrices(ud.holder.matrix, ud.rifle.matrix);
    ud.grip.tick(dt, A, (s, o) => o.set(R['up' + s].x * 1.25, R['up' + s].y - .24, -.04), M0);
    // An arm that is too short for it pulls the weapon in.
    if (k) { po.elR = [-.62, -.75, -.25]; po.elL = [.30, -1, .05]; } const put = () => { po.haR = ud.grip.R.p.toArray(); po.haL = ud.grip.L.p.toArray(); RIG.solve(r, po); }; put(); r.g.updateWorldMatrix(true, false); M1.copy(r.g.matrixWorld).invert();
    for (const s of ['R', 'L']) { r.B['up' + s].updateWorldMatrix(true, false); ud.arm[s].at.setFromMatrixPosition(r.B['up' + s].matrixWorld).applyMatrix4(M1); } ud.holder.position.add(GRIP.near(ud.grip, ud.arm)); { const w = lean(ud.grip, po, A, ud.arm.L); if (w) po.elL = [.30 + .4 * w, -1 + .9 * w, .05 - .7 * w]; } put();
  }
  /** Uneven ground: each foot stands on what is under that foot, and lies along the hill; the hips come down for the lower one. F.under(x, z): how high the ground is there, from the feet, in the figure's own space. */
  const EDGE = .45, atFoot = (F, p, t) => { const u = F.under(p, t); return u > -EDGE * 1.4 && u < EDGE ? u : 0; };
  function uneven(po, F, t, w) {
    const o = F.feet || (F.feet = { L: 0, R: 0, hips: 0, tilt: 0, t }), dt = clamp(t - o.t, 0, .1), a = 1 - Math.exp(-dt * 40), b = 1 - Math.exp(-dt * 10); o.t = t; const L = po.foL, R = po.foR;
    o.L += (atFoot(F, L[0], L[2]) - o.L) * a; o.R += (atFoot(F, R[0], R[2]) - o.R) * a; o.hips += (clamp(Math.min(o.L, o.R), -.30, .12) - o.hips) * b; o.tilt += (clamp(Math.atan((atFoot(F, 0, .25) - atFoot(F, 0, -.25)) / .5), -.5, .5) - o.tilt) * b; if (w < .01) return;
    po.foL = [L[0], L[1] + o.L * w, L[2]]; po.foR = [R[0], R[1] + o.R * w, R[2]]; po.hips = [po.hips[0], po.hips[1] + o.hips * w, po.hips[2]]; po.lift = (po.lift || 0) + o.hips * w; for (const k of ['fL', 'fR']) { const f = po[k] || NONE; po[k] = [f[0] - o.tilt * w, f[1], f[2]]; }
  }
  /** The body for what FOOTWORK says: legs that step the way it goes, hips turned to it, a lean into a sprint, knees up in a jump and bent on landing. */
  function stride(r, F, t) {
    const s = Math.sin, still = F.still == null ? 0 : F.still, lie = soft(F.lie || 0) * (1 - (F.fly || 0)); if (F.t0 == null) F.t0 = Math.random() * 60;
    let po = still < .999 ? going(r, F, t) : null; if (still > .001) { const st = standing(r, F, t); po = po ? blend(po, st, still) : st; } po.settle = still * (1 - lie); po.give = 1 - still;
    if (lie > .001) { blend(po, sliding(r, F, t), lie); if (F.slt > 0) po.palm = brace(r, F); } if (F.over) { blend(po, vaulting(r, F), soft(F.over.t / F.over.T / .19) * soft((1 - F.over.t / F.over.T) / .26)); po.palm = palm(F); }
    if (F.dead) { const w = soft(F.dead.t / .12); blend(po, dying(r, F), w); po.settle *= 1 - w; po.palm = { w: F.dead.rest, p: [.60, r.rest.hips.y + .40, -.04], f: [.9, .45, 0], n: [0, 0, -1] }; }
    if (F.under && !F.over && !F.dead) uneven(po, F, t, (1 - (F.fly || 0)) * (1 - lie));
    if (F.jolt) flinch(po, F);
    return po;
  }
  const soft = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, KN = { knL: [.15, .3, 1], knR: [-.15, .3, 1] }, NONE = [0, 0, 0];
  /** Pose a on its way to pose b, by w. */
  function blend(a, b, w) { for (const k in b) { const q = b[k]; if (Array.isArray(q)) { const p = a[k] || KN[k] || NONE; a[k] = [0, 1, 2].map((i) => (p[i] || 0) + ((q[i] || 0) - (p[i] || 0)) * w); } else if (typeof q === 'number') a[k] = (a[k] || 0) + (q - (a[k] || 0)) * w; } for (const k of ['carry', 'swing', 'lift', 'look']) if (a[k] && b[k] == null) a[k] *= 1 - w; return a; }
  /** On both feet. At ease they breathe, let one leg carry them and then the other, and look about: as real people do it (STANDING). Small steps while the body comes round; low, on one knee. */
  const sd = {}, FEET = [[0, 0, 0, 0], [0, 0, -.035, -.05], [.05, .03, -.035, -.05], [.05, .03, 0, 0]];      // where the feet stand from one JOIN of STANDING to the next: x, z of the left, of the right
  function standing(r, F, t) {
    const s = Math.sin, R = r.rest, H = R.hips.y, fy = R.foL.y, w0 = Math.abs(R.thL.x) || .14, D = F.duck || 0, Y = wayOf(r), I = (F.idle || 0) * (1 - D), T = (t + F.t0) * (.85 + .15 * Y.pace), br = s(T * 1.7), m = STANDING.at(T, sd), e = I * Y.ease, po = footPose(r, 0, t, false);
    // Recorded: the hips over one foot, held, then over the other. The foot without weight comes up at the heel; the leg that carries is straight.
    const W = clamp(m.x * (r.len.cL + r.len.dL) * e, -.10, .10), fL = soft(-W / .06) , fR = soft(W / .06), Hy = clamp(m.Hy * .55 * e, -.16, .16), Cy = clamp(m.Cy * .6 * e, -.24, .24), look = clamp(m.Ny * .85 * I * Y.eyes, -.75, .75);
    // Where one stretch goes over into the next a foot is put down somewhere else.
    const u = (T % STANDING.LONG + STANDING.LONG) % STANDING.LONG, J = STANDING.JOINS; let n = 3; for (let i = 0; i < 4; i++) if (u >= J[i]) n = i; const q = clamp((u - J[n]) / .45, 0, 1), k = soft(q), A = FEET[(n + 3) % 4], B = FEET[n], P = [0, 1, 2, 3].map((i) => (A[i] + (B[i] - A[i]) * k) * I), hop = s(PI * q) * .035 * I, upL = A[0] !== B[0] ? hop : 0, upR = A[2] !== B[2] ? hop : 0;
    const turn = Math.abs(F.turn) > .5 ? clamp(Math.abs(F.turn) / 2, .3, 1) : 0, step = (k) => Math.max(0, s((F.ph + k) % 1 * PI * 2)) * .09 * turn, dn = F.bend + H * .36 * D + Y.low * 1.3 * (1 - D), ws = 1 * (1 + (Y.wide - 1) * (1 - D)) + .22 * D;
    return Object.assign(po, { moves: true, look, hips: [W, H - .026 + .012 * I - .9 * W * W + br * .003 - dn, m.z * .5 * e - .05 * D], turn: [.025 + .22 * D, Hy, clamp(m.Hr * .8 * e, -.10, .10)], chest: [.045 + .016 * br + .06 * D + Y.chest + clamp(m.Cp * .3 * e, -.05, .09), Cy - Hy, clamp((m.Cr - m.Hr) * .6 * e, -.10, .10)], head: [.02 - .010 * br - .26 * D - Y.chest * .8 + clamp(m.Np * .35 * I * Y.eyes, -.08, .16), -Cy * .6, clamp(m.Nr * .3 * I, -.12, .12) + Y.tip],
      foL: [w0 * ws + P[0], fy + step(0) + .014 * fL + upL, .03 + .20 * D + .02 * fL + P[1]], foR: [-w0 * ws + P[2], fy + step(.5) + .05 * D + .014 * fR + upR, -.04 - .26 * D + .02 * fR + P[3]], fL: [.12 * fL + upL * 6, .20 + .10 * fL, 0], fR: [.75 * D + .12 * fR + upR * 6, -.20 - .10 * fR, 0], knL: [.25 + .1 * fL, .25, 1], knR: [-.25 - .1 * fR, .25, 1], lift: -dn * .95 + br * .004, swing: W * .8 });
  }
  /** A slide: down over the leg behind, the other one shot out ahead; on one hip with the chest up, so the gun still points where the eye goes, and never still: the ground shakes them, the body gives and comes back. As it runs out the foot ahead takes hold and they rise over it. */
  function sliding(r, F, t) {
    const s = Math.sin, H = r.rest.hips.y, fy = r.rest.foL.y, a = s(F.dir), b = Math.cos(F.dir), hy = F.hip, v = hyp(F.vx, F.vz), q = soft((v - 3) / 5.5), up = soft((4.9 - v) / 1.9), T = F.slt || 0, g = F.ahead || 1, Y = wayOf(r);
    // Down: the hips drop a little too deep and spring back, the chest is thrown back and comes up again. Then the ground: small and quick, and a slower give of the whole body.
    const drop = Math.exp(-T * 7) * s(Math.min(T, .6) * 12), back = (.46 + .16 * q + .30 * drop) * (1 - up) + .02 * up, sh = (s(t * 41) * .007 + s(t * 67) * .004) * q, w1 = (s(t * 7.3) * .6 + s(t * 11.9 + 1) * .4) * (.35 + .65 * q) * (1 - up), w2 = s(t * 5.1 + 2) * (.4 + .6 * q) * (1 - up), turn = clamp((F.turn || 0) * .05, -.16, .16);
    const P = (u, n, w) => [b * w * g + a * u, fy + n, -a * w * g + b * u], reach = .84 - .10 * (1 - q) - .40 * up + .05 * drop, fold = .20 - .16 * up, lean = (.10 * q + .05 * w1) * (1 - up) * g + turn;
    const ahead = { p: P(reach + .015 * w2, (.03 + .05 * q + .03 * w1 + sh * 1.5) * (1 - up) + .10 * Math.max(0, drop), .10 + .02 * w2), f: [-.60 * (1 - up) + .08 * w1, hy, 0], k: [a + .1 * g, .8, b] }, under = { p: P(fold, .02 + .03 * up, -.20 + .06 * up), f: [.9 - .15 * up, hy, 0], k: [a - (.72 - .5 * up) * g, .5 - .2 * up, b] }, L = g > 0 ? ahead : under, R = g > 0 ? under : ahead, y = H * (.33 + .05 * (1 - q) + .26 * up - .05 * drop) + sh + .008 * w1;
    return { moves: true, hips: [-a * .1 + .012 * w2, y, -b * (.1 - .16 * up)], turn: [-back * b + .02 * w1, clamp(hy, -.7, .7) * .6 + .03 * w2, back * a + lean], chest: [(back + .03 - .10 * drop + .16 * up) * b - .02 * w1 + Y.chest, -.03 * w2, -.8 * back * a - lean * .75], head: [.02 * q - .12 * up - .06 * drop, 0, -lean * .15 + .05 * q], foL: L.p, foR: R.p, fL: L.f, fR: R.f, knL: L.k, knR: R.k, lift: y - H * .93 + .02 * w1, carry: 0, swing: .008 * w2 };
  }
  /** How long a leg may be on the way over, so the foot stays above the edge it passes: the free one goes up first, the push-off leg right after it, and they reach down again only on the far side. */
  const high = (u, free) => .50 - .07 * soft(1 - Math.abs(u - .14) / .14) + .62 * (1 - soft(u / (free ? .10 : .17))) + .52 * soft((u - .60) / .24);
  /** Over something: the left hand on top of it takes the weight and the body leans out over that arm; the legs go as recorded (OVER in shared/footwork.js), only folded more and to the free side, for what they go over is higher. */
  function vaulting(r, F) {
    const R = r.rest, H = R.hips.y, fy = R.foL.y, w0 = Math.abs(R.thL.x) || .14, leg = r.len.cL + r.len.dL, o = F.over, u = o.t / o.T, up = Math.sin(PI * u), hips = H - .16 * up, l = F.lead || 1, bw = FW.bow(u), out = {};
    for (const [n, g] of [['L', 1], ['R', -1]]) { const free = g === l, q = FW.across(u, free), e = .8 + .2 * u; out['fo' + n] = [w0 * g * (1 - .45 * up) - .30 * up, Math.max(fy + .35 * soft(u / (free ? .12 : .20)) * soft((.78 - u) / .16), hips - Math.min(q[1] * leg, high(u, free) * leg)), (free ? -.14 + (q[0] * .72 + .14) * soft((u - .04) / .24) : q[0] * .72 * e) * leg]; out['f' + n] = [q[2], 0, -.2 * up]; out['kn' + n] = [.12 * g - .35 * up, .55, 1]; }
    return Object.assign(out, { moves: true, hips: [.02, hips, -.03], turn: [.12, -.12 * up, -.46 * up], chest: [bw - .06, .16 * up, -.14 * up], head: [-bw * .75, 0, .42 * up], lift: -.13 * up, carry: .35, swing: -.05 * up });
  }
  /** Hit: the shoulders go with the blow and twist, the head comes after, the hips give a little. */
  function flinch(po, F) {
    const j = F.jolt, s = Math.sin(F.by), c = Math.cos(F.by), f = j.x * s + j.z * c, l = j.x * c - j.z * s, n = Math.hypot(f, l), add = (k, x, y, z) => { const p = po[k] || NONE; po[k] = [p[0] + x, p[1] + y, (p[2] || 0) + z]; };
    add('hips', l * .10, -.09 * n, f * .10); add('turn', f * .16, 0, -l * .16); add('chest', f * .55, j.w * n * .42, -l * .55); add('head', -f * .62, -j.w * n * .30, l * .50); po.lift = (po.lift || 0) - .09 * n; po.swing = (po.swing || 0) + l * .08;
  }
  /** Out of it: the knees give, and as the body goes over (topple) one knee stays drawn up, an arm falls to the side and the gun lies along them. */
  function dying(r, F) {
    const R = r.rest, H = R.hips.y, fy = R.foL.y, w0 = Math.abs(R.thL.x) || .14, o = F.dead, b = o.give, q = o.rest, d = o.a - F.by, f = Math.cos(d), l = Math.sin(d);
    return { moves: true, hips: [l * .08 * b, H - .02 - .22 * b, f * .10 * b], turn: [f * .24 * b, 0, -l * .22 * b], chest: [f * .20 * b + .06 * q, .10 * q, -l * .18 * b], head: [-f * .30 * b - .10 * q, .55 * q, .10 * q], foL: [w0 * (1.05 + .5 * q), fy, .04], foR: [-w0 * (1.1 + .4 * q), fy + .24 * q, -.04 + .12 * q], fL: [.35 * q, .20 + .5 * q, 0], fR: [.3 * q, -.20 - .3 * q, 0], knL: [.3, .25, 1], knR: [-.45, .25, 1], lift: -.22 * b - .10 * q, carry: 2.2 * q, swing: -.06 * q };
  }
  const TQ = new X.Quaternion(), TA = new X.Vector3(), UP = new X.Vector3(0, 1, 0);
  /** Puts a figure that goes down where it is: over its feet, along the way it falls. */
  function topple(g, F, px, py, pz) { const o = F.dead; g.position.set(px, py + .13 * Math.sin(Math.min(o.over, PI / 2)), pz); TQ.setFromAxisAngle(TA.set(Math.cos(o.a), 0, -Math.sin(o.a)), o.over); g.quaternion.setFromAxisAngle(UP, F.by).premultiply(TQ); }
  // Whoever is knocked out on foot goes down where they stood and lies there for a moment. Then the Rift takes them, and what is there for the others (their box, or the car to tow) shows.
  const LIES = 2.6, TOWED = 1.7, down1 = (c) => G.falls.find((f) => f.c === c);
  /** Is this one on foot as we see it? Then they fall, away from who did it. The match itself has them back in a car by now. */
  /** Somebody on foot cries out: a grunt when hit (hit), a groan when they go down (down). A man or a woman, quieter with the distance; not at every bullet. */
  function groan(c, what) {
    const d = hyp(G.view.x - c.x, G.view.z - c.z); if (c.alien || d > 70) return; if (what === 'hit') { if (G.t < (c.ache || 0)) return; c.ache = G.t + 1.3 + Math.random() * 1.2; }
    GU.own(what + (/nova|yuki|zuri/.test(c === G.me ? window.DRIVERS && DRIVERS.dressed : dress(c)) ? 'f' : 'm'), (c === G.view ? .7 : .6) * Math.min(1, 9 / Math.max(9, d)), .96 + Math.random() * .08);
  }
  function goDown(c, k, dead) {
    const own = c === G.me, w = own ? null : G.walkers.find((q) => q.c === c) || G.walkers.find((q) => !q.c && q.was === c && G.t - q.t < .4), o = own ? G.seen : w, F = o && o.F, g = own ? G.foot : w && w.g; if (!F || !g || own && G.t - o.t > .4 || down1(c) || c.sat != null && G.sim.t - c.sat < .3) return null;
    const p = g.position, a = k && k !== c && hyp(k.x - p.x, k.z - p.z) > .3 ? Math.atan2(p.x - k.x, p.z - k.z) : F.by + PI * .85; FW.fell(F, a); if (w) { G.walkers.splice(G.walkers.indexOf(w), 1); w.c = w.was = null; } else G.fw = G.seen = null;
    const f = { c, g, w, F, dead, x: p.x, y: p.y, z: p.z, vy: 0 }; if (dead) c.left = c.husk || true; G.falls.push(f); return f;
  }
  /** Their box waits until they are gone. */
  const box = (c, wait) => { for (const b of G.sim.crates) if (b.own && b.own.who === c.id) b.wait = wait; };
  function falls(dt) {
    for (const f of G.falls.slice()) {
      const { c, g, F } = f, o = F.dead, ud = g.userData, w = G.sim.w; if (c.state === 'live' || o.t > (f.dead ? LIES : TOWED)) { G.falls.splice(G.falls.indexOf(f), 1); g.visible = false; box(c, false); if (f.w) { f.w.t = G.t; G.walkers.push(f.w); if (G.walkers.length > BODIES) shed(f.w); } const s = Math.sin(o.a), q = Math.cos(o.a); if (c.state !== 'live') { for (let i = 0; i < 9; i++) G.sys.spark(f.x + s * i * .2 + Math.random() * .4 - .2, f.y + .15 + Math.random() * .7, f.z + q * i * .2 + Math.random() * .4 - .2, .5 + Math.random() * .7); GU.own('servo', .35); } continue; }
      if (f.dead) box(c, true); else if (c === G.me) { v = 0; G.kx = G.kz = 0; } const s = Math.sin(o.a), q = Math.cos(o.a); [f.x, f.z] = WD.push(w, f.x + F.vx * dt, f.z + F.vz * dt, f.y, .45, () => {}); const y0 = ground(f.x, f.z, f.y + 1); f.vy -= 15 * dt; f.y = Math.max(y0, f.y + f.vy * dt); if (f.y <= y0) f.vy = 0; FW.falling(F, dt, PI / 2 - clamp(Math.atan2(ground(f.x + s * 1.2, f.z + q * 1.2, f.y + 1.4) - f.y, 1.2), -.7, .7));
      if (o.down) { for (let i = 0; i < 5; i++) puffs({ x: f.x + s * (.4 + i * .25), y: f.y, z: f.z + q * (.4 + i * .25) }, .9); GU.own('thud', Math.min(.6, 9 / Math.max(9, hyp(eye4.x - f.x, eye4.z - f.z)))); if (c === G.view) shake = Math.max(shake, .14); }
      topple(g, F, f.x, f.y, f.z); g.visible = true; if (ud.tick) ud.tick(dt, 0, 0, 0, 0, F); else if (ud.rig) stance(ud, dt, 0, G.t || 0, false, 0, 0, F);
    }
  }
  /** Going down into a slide the left hand leaves the gun for a moment and goes out and back for the balance. */
  function brace(r, F) { const T = F.slt, w = soft(T / .10) * soft((.50 - T) / .26); return { p: [.62, r.rest.hips.y * .30, -.34], f: [.55, -.55, -.40], n: [-.2, -1, 0], w: w * .85, k: 0 }; }
  /** Where that hand is, in the figure's own space: it stays on the thing while the body goes past. w: how much the hand is there and not on the gun. */
  function palm(F) {
    const o = F.over, u = o.t / o.T, k = Math.atan2(o.dx, o.dz) - F.by, s = Math.sin(k), c = Math.cos(k), along = o.d * (.45 - u - .35 * Math.sin(2 * PI * u) / (2 * PI)), y = o.h + .25 + .045 - (o.to > 0 ? o.to * u : 0) - o.h * Math.pow(Math.sin(PI * u), .7);
    return { p: [c * .40 + s * along, y, -s * .40 + c * along], w: soft((u - .04) / .16) * soft((.84 - u) / .22), k };
  }
  const pX = new X.Vector3(), pY = new X.Vector3(), pZ = new X.Vector3(), pM = new X.Matrix4(), pQ = new X.Quaternion();
  /** The left hand off the gun and onto that place, as far as the arm goes; a shot in the middle of it brings it back. Gives how much it is there. */
  function lean(grip, po, A, arm) {
    const w = po.palm && !A.blade ? po.palm.w * (1 - A.up) : 0; if (w < .001) return 0; const L = grip.L, g = grip.hands.L.g, k = po.palm.k, P = po.palm; pX.fromArray(po.palm.p).sub(arm.at); pX.setLength(Math.min(pX.length(), arm.l * .97)).add(arm.at); L.p.lerp(pX, w);
    if (P.f) { pX.fromArray(P.f).normalize(); pZ.fromArray(P.n); } else { pX.set(Math.sin(k), -.12, Math.cos(k)).normalize(); pZ.set(0, -1, 0); } pZ.addScaledVector(pX, -pX.dot(pZ)).normalize(); pY.crossVectors(pZ, pX); L.q.slerp(pQ.setFromRotationMatrix(pM.makeBasis(pX, pY, pZ)), w); g.position.copy(L.p); g.quaternion.copy(L.q); if (w > .4) GRIP.slack(grip.hands.L); return w;
  }
  /**
   * What hips and chest do over one stride, from recordings of real people (Carnegie Mellon motion capture 07_01, a walk, and 35_17, a run; tools/mocap.py):
   * [size, phase, size, phase] of its first two waves. Left and right do the same half a stride apart, so what goes up and down or to and fro has two
   * waves a stride, and what goes from side to side one and three. sway, up: metres on a leg of one; the rest radians. H: the hips, C: the chest, both in the world.
   */
  const GAIT = { walk: { sway: [.023, -2.17, 0, 0], up: [.027, 2.16], Hy: [.116, 2.66, .024, -1.88], Hp: [.016, .06], Hr: [.096, -2.72, .037, 2.56], Cy: [.075, -.25, .026, -2.60], Cp: [.017, -.11], Cr: [.026, 2.15, .008, .07] },
    run: { sway: [.010, -2.71, 0, 0], up: [.054, .60], Hy: [.102, -.52, .008, 3.1], Hp: [.024, 1.23], Hr: [.066, -2.46, .028, 2.59], Cy: [.180, -.11, .010, -2.17], Cp: [.038, -2.6], Cr: [.030, 2.11, .007, -1.01] } };
  /** All of them at phase ph (0: the left foot comes down), q: 0 a walk to 1 a run. */
  function gait(ph, q, out) { const a = (ph + .06) * PI * 2, at = (w) => w.length > 2 ? w[0] * Math.cos(a + w[1]) + w[2] * Math.cos(3 * a + w[3]) : w[0] * Math.cos(2 * a + w[1]); for (const k in GAIT.run) out[k] = at(GAIT.walk[k]) * (1 - q) + at(GAIT.run[k]) * q; return out; }
  const gt = {};
  /** On the move and in the air. */
  function going(r, F, t) {
    const R = r.rest, H = R.hips.y, fy = R.foL.y, w0 = Math.abs(R.thL.x) || .14, s = Math.sin, c = Math.cos, v = hyp(F.vx, F.vz), go = clamp(v / 1.2, 0, 1), ph = F.ph, hy = F.hip, lx = c(hy), lz = -s(hy), dx = s(F.dir), dz = c(F.dir), quick = clamp((v - 2) / 4, 0, 1), run = F.run, Y = wayOf(r), g0 = gait(ph, clamp((v - 1.8) / 1.8, 0, 1), gt), fw = c(F.dir - hy), leg = r.len.cL + r.len.dL, soles = go * (1 - (F.fly || 0));
    const po = footPose(r, 0, t, false), D = F.duck || 0, air = F.fly || 0, ju = FW.through(F.up), leapt = clamp((v - 1.5) / 2.5, 0, 1) * Math.max(0, dz), off0 = air * Math.max(0, 1 - ju * 4);
    const out = {}; for (const [q, k, sg] of [['L', 0, 1], ['R', .5, -1]]) {
      const f = FW.foot(v, ph + k, F.trim, F.bk || 0), side = Math.abs(c(F.dir - hy)), wide = w0 * (.95 - .35 * quick) * Y.wide * sg; let e = f[0] * go, up = f[1] * go * Y.knee * (1 - .4 * D) * (.62 + .38 * side), tilt = f[2] * go * Math.max(.35, side);
      if (air > .01) {      // as recorded (LEAP): on the spot off both feet, out of a run off one with the other knee up; then a leg reaches for the ground
        const j = FW.leap(ju, leapt, sg === (F.lead || 1)); e = e * (1 - air) + j[0] * leg * air; up = up * (1 - air) + j[1] * leg * Y.knee * air; tilt = tilt * (1 - air) + j[2] * air; }
      out['fo' + q] = [lx * wide + dx * e, fy + up, lz * wide + dz * e]; out['f' + q] = [tilt, hy, 0]; out['kn' + q] = [s(hy) + lx * .12 * sg, .25, c(hy) + lz * .12 * sg];
    }
    const lean = (.05 + .05 * quick + .17 * run) * go * Y.lean, bob = g0.up * leg * .72 * soles * Y.bob * (1 - .5 * D), sway = g0.sway * leg * soles * Y.roll, roll = g0.Hr * .85 * soles * Y.roll, tw = g0.Hy * fw * soles * Y.twist, ct = g0.Cy * .62 * fw * soles * Y.twist, cr = g0.Cr * soles * Y.roll, low = (.014 + .012 * quick) * go + Y.low * go * (1 - D) + F.bend + H * .32 * D, la = clamp(F.ax * .012, -.20, .16) * (1 - D), lb = clamp(F.ay * .016, -.20, .20);
    return Object.assign(po, out, { moves: true, hips: [sway, H - low + bob + .07 * leg * air * (1 - .5 * leapt), 0], turn: [lean * dz * .6 + g0.Hp * soles + la + .26 * D + (.03 + .09 * leapt) * air + F.bend * .5, hy + tw, -lean * dx * .6 + roll - lb], chest: [lean * .75 + .04 + la * .5 + .08 * D + .22 * off0 + (.05 - .20 * leapt * ju) * air + F.bend * .9 + Y.chest * go + (g0.Cp - g0.Hp) * soles, -hy - tw + ct, -roll + cr - lb * .3], head: [-.2 * off0 - (.06 - .10 * leapt * ju) * air - F.bend * 1.1 - lean * .9 - la * 1.3 - .32 * D - Y.chest * .8 * go - g0.Cp * .8 * soles, -ct * .9, lb * .9 - cr * .9 + Y.tip * go], carry: run * go, lift: -low * .9 + bob * .8, swing: s(ph * PI * 2) * .025 * (quick + run) });
  }
  /** Stand-and-walk pose for the on-foot driver. `ph` grows with distance (so feet plant, no sliding), `t` is time, `mv` whether moving. */
  function footPose(r, ph, t, mv) {
    const R = r.rest, H = R.hips.y, fy = R.foL.y, hipx = Math.abs(R.thL.x) || .14, c = Math.cos, s = Math.sin;
    // Both hands hold the carbine across the body (support hand forward), placed and spread to this driver's own build.
    const bob = mv ? c(ph * (2 * PI / 1.4)) * .018 : s(t * 1.5) * .008;
    const hold = { haR: [-hipx * .42, H + .14 + bob, .24], haL: [hipx * .42, H + .17 + bob, .33], elR: [-.5, -.5, .02], elL: [.32, -.5, -.12] };
    if (!mv) { const sway = s(t * .6) * .018; return Object.assign({ hips: [0, H - .012, 0], turn: [.025, sway, 0], chest: [.045, 0, 0], head: [.02, s(t * .45) * .08, 0], foL: [hipx * .92, fy, .03], foR: [-hipx * .92, fy, -.04], knL: [.12, .3, 1], knR: [-.12, .3, 1] }, hold); }
    const w = ph * (2 * PI / 1.4), leg = (p) => [.3 * c(p), fy + Math.max(0, -s(p)) * .2], L = leg(w), Rr = leg(w + PI), a = s(w), up = Math.abs(c(w)) * .025;
    return Object.assign({ hips: [0, H - .018 + up, 0], turn: [.07, a * .05, 0], chest: [.06, -a * .08, 0], head: [-.04, a * .06, 0], foL: [hipx * .72, L[1], L[0]], foR: [-hipx * .72, Rr[1], Rr[0]], knL: [.1, .25, 1], knR: [-.1, .25, 1], fL: [clamp(-L[0], -.3, .7), 0, 0], fR: [clamp(-Rr[0], -.3, .7), 0, 0] }, hold);
  }
  /** On foot (FOOTWORK): the stick says where to go, the finger or the mouse where to look, and the driver faces that way. */
  const FW = window.FOOTWORK, IDLE = { x: 0, y: 0 };
  function walk(dt) {
    const c = G.me, w = G.sim.w, n = window.CONTROLS, m = menu() || G.sim.over, F = G.fw || (G.fw = FW.start(h)), zv = window.SCOPE ? SCOPE.view : 0, L = n ? n.looked() : [0, 0], o = G.lock, cut = HANDS.cur().kind === 'blade';
    // The look: slower through a scope, a touch slower over a rival, and the shot helps a little to stay on them.
    if (!m) { const k = (1 - zv * (1 - 1 / Math.max(1, SCOPE.zoom || 1))) * (o && !cut && touch ? .72 : 1); FW.look(F, L[0] * k, L[1] * k); if (o && (K.fire || cut && G.left > 0)) { const d = ang(Math.atan2(o.x - c.x, o.z - c.z) - F.yaw), far = hyp(o.x - c.x, o.z - c.z); if (cut ? far < 7 : touch && Math.abs(d) < .14) F.yaw = ang(F.yaw + d * Math.min(1, dt * (cut ? 9 : 2.6))); } }
    if (F.over) { const p = FW.vaulting(F, dt), f = WD.floor(w, p[0], p[2], p[1] + .4).y; h = va = F.yaw; steer = 0; v = hyp(F.vx, F.vz); G.sim.move(G.id, p[0], Math.max(p[1], f), p[2], h, v, true, false); x = c.x; y = c.y; z = c.z; F.duck *= Math.exp(-dt * 12); if (F.over) return; }
    const i = m || !n ? IDLE : n.move(), a = Math.atan2(F.vx, F.vz), v0 = hyp(F.vx, F.vz), rise = v0 > .5 && !F.air ? (ground(c.x + Math.sin(a) * .7, c.z + Math.cos(a) * .7, c.y + 1) - c.y) / .7 : 0;
    FW.step(F, { x: i.x, y: i.y, run: i.run, jump: !m && K.drift, low: !m && G.low, aim: G.eye, fire: !m && K.fire, fast: c.rush > 0 ? 1.35 : 1 }, dt, rise); if (c.rush > 0 && v0 > 5 && Math.random() < dt * 22) G.sys.spark(c.x + Math.random() * .6 - .3, c.y + .15, c.z + Math.random() * .6 - .3, .5); G.low = false; if ((G.overT = (G.overT || 0) - dt) <= 0) { G.overT = .15; G.over1 = !F.air && climb(c, F, hyp(i.x, i.y) < .3 ? { x: 0, y: 1 } : i, true); } if (F.hop && climb(c, F, i)) return; if (F.slid) { GU.own('slide', .8); } h = va = F.yaw; steer = 0;
    if (G.dash) { const q = G.dash, dx = q.o.x - c.x, dz = q.o.z - c.z, e = hyp(dx, dz), left = q.T - q.t; if ((q.t += dt) >= q.T + dt || F.air || c.state !== 'live' || e <= q.stop + .05) { G.dash = null; F.vx *= .4; F.vz *= .4; } else { const n = Math.min(12, (e - q.stop) / Math.max(dt, left)); F.vx = dx / e * n; F.vz = dz / e * n; } }
    let nx = c.x + F.vx * dt, nz = c.z + F.vz * dt; const p = WD.push(w, nx, nz, c.y, .45, () => {}), q = G.sim.beside(c, p[0], p[1]), oo = FW.off(hyp(q[0] - nx, q[1] - nz), v0, dt); q[0] = nx + (q[0] - nx) * oo; q[1] = nz + (q[1] - nz) * oo; if (WD.floor(w, q[0], q[1], c.y + 1).y < -.9) { q[0] = c.x; q[1] = c.z; F.vx = F.vz = 0; }                  // nobody walks into the sea
    if (hyp(q[0] - nx, q[1] - nz) > 1e-4 && dt > 0) { F.vx = clamp((q[0] - c.x) / dt, -9, 9); F.vz = clamp((q[1] - c.z) / dt, -9, 9); const e = hyp(F.vx, F.vz); if (e > v0 + .5) { F.vx *= v0 / e; F.vz *= v0 / e; } } [nx, nz] = q;      // along a wall, not through it
    const ny = FW.grounded(F, c.y, WD.floor(w, nx, nz, c.y + 1).y, dt); if (F.hop) GU.own('step', .3, 1.25); if (F.slide > 0 && !F.air && Math.random() < dt * 26) puffs(c, .8); if (F.hit) { GU.own('land', .6); if (F.heavy > .3) GU.own('slam', .22, 1.7); shake = Math.max(shake, Math.min(.2, F.hit * .012 + F.heavy * .06)); for (let k = 0; k < 3; k++) puffs(c, .6); }
    v = hyp(F.vx, F.vz); { const bx = c.x, bz = c.z; G.sim.move(G.id, nx, ny, nz, h, v, F.air, F.low); rift(bx, bz); } x = c.x; y = c.y; z = c.z; nitro = 1; RPM += (900 - RPM) * Math.min(1, dt * 4); if (F.foot && !G.auto) { const q = (.13 + .17 * F.run + v * .01) * (window.RIFTHEAR ? RIFTHEAR.mine : 1), soft1 = window.RIFTHEAR && RIFTHEAR.step(c.x, c.z, c.y, c.onRoad, q, 1 + F.run * .08) !== 'road'; if (!soft1) GU.own('step', q * 1.5, .94 + Math.random() * .12 + F.run * .05); if (F.run > .5 && (G.strides = (G.strides || 0) + 1) % 2) GU.own('rustle', q * .5); if (!c.onRoad) puffs(c, .3 + F.run * .4); }
  }
  /** In the hold on the way in: the same walk, on a deck that moves along. Its place is kept by the rules (shared/protocol.js), the speed is measured on the deck. */
  function pace(dt) {
    const c = G.me, D = c.deck, a = ridden().ry, s = Math.sin(a), q = Math.cos(a), n = window.CONTROLS, m = menu() || G.sim.over || window.LOADOUT && LOADOUT.on, F = G.fw || (G.fw = FW.start(c.h)), L = n ? n.looked() : [0, 0], i = m || !n ? IDLE : n.move(); if (!m) FW.look(F, L[0], L[1]);
    FW.step(F, { x: i.x, y: i.y, run: i.run, jump: !m && K.drift, low: !m && G.low, aim: false, fire: false, fast: 1 }, dt, 0); G.low = false; const u = D.u, w = D.v, y0 = FW.grounded(F, D.y, 0, dt), nu = u + (F.vx * q - F.vz * s) * dt, nw = w + (F.vx * s + F.vz * q) * dt, v0 = hyp(F.vx, F.vz); G.sim.raid.walk(c, nu, nw, y0, F.yaw, v0); if (!c.deck) return;
    if (dt > 0 && hyp(D.u - nu, D.v - nw) > 1e-4) { const du = clamp((D.u - u) / dt, -6, 6), dv = clamp((D.v - w) / dt, -6, 6), e = hyp(du, dv), k = e > v0 ? v0 / (e || 1) : 1; F.vx = (du * q + dv * s) * k; F.vz = (dv * q - du * s) * k; }
    h = va = F.yaw; steer = 0; v = hyp(F.vx, F.vz); x = c.x; y = c.y; z = c.z; if (F.foot) { const e = .16 + .2 * F.run + v * .012; GU.own('step', e, 1.15 + Math.random() * .16); GU.own('clamp', e * .16, 2.1); } if (F.hit) { GU.own('land', .6); shake = Math.max(shake, .05); }
  }
  /** Over the shoulder in the hold, never through a wall or into a car. */
  function deckCam(c) {
    const F = G.fw || (G.fw = FW.start(c.h)), D = c.deck, S = WD.SHIP, a = F.yaw - ridden().ry, s = Math.sin(a), q = Math.cos(a), cp = Math.cos(F.pitch), sp = Math.sin(F.pitch), cars = G.sim.cars.filter((o) => o.place0 && o.state === 'truck').map((o) => [...o.place0, ...G.sim.sizeOf(o.car)]), wall = (p, r) => p[0] > -S.a + r && p[0] < S.a - r && p[2] > -S.b + r && p[2] < S.b - r && p[1] > .25, lock = S.lock, hit = (p) => !wall(p, .22) || p[1] < 1.75 && cars.some(([m, n, e, l]) => Math.abs(p[0] - m) < e + .1 && Math.abs(p[2] - n) < l + .1) || p[1] < 2.4 && Math.abs(p[2] - lock.v) < lock.b + .1 && Math.abs(p[0]) > lock.u - lock.a - .1;
    let side = .55; while (side > .05 && hit([D.u - q * side, 1.5, D.v + s * side])) side -= .1; const p0 = [D.u - q * side, D.y + 1.62 - .12 * F.land - .5 * F.duck, D.v + s * side], back = (t) => [p0[0] - s * cp * t, p0[1] - sp * t, p0[2] - q * cp * t]; let far = .5; while (far < 2.9 && !hit(back(far + .1))) far += .1; G.bk = G.bk == null ? far : Math.min(far, G.bk + (far - G.bk) * .12); const e = back(G.bk), M4 = RAIDVIEW.inn.matrixWorld; eye3.set(e[0], S.f + e[1], e[2]).applyMatrix4(M4); aim3.set(p0[0] + s * cp * 30, S.f + p0[1] + sp * 30, p0[2] + q * cp * 30).applyMatrix4(M4); G.sy = c.y; first = false; window._cy = F.yaw; if (G.foot && G.bk < .8) G.foot.visible = false;
  }
  /** A jump at something low: over the bonnet, the wreck, the rock or the rail, if there is room behind it. */
  const TOPS = { tank: 9 }; let topS = 0;
  function climb(c, F, i, ask) {
    const w = G.sim.w, m = hyp(i.x, i.y), v0 = hyp(F.vx, F.vz); if (m < .3 || i.y < -.3) return false; const a = v0 > 1.5 ? Math.atan2(F.vx, F.vz) : F.yaw - Math.atan2(i.x, i.y), dx = Math.sin(a), dz = Math.cos(a), cars = G.sim.parked(c);
    const at = (px, pz) => { topS = 0; WD.push(w, px, pz, c.y, .3, (nx, nz, e, s) => { topS = Math.max(topS, s.top - c.y); }); for (const o of cars) { const [p, q] = G.sim.sizeOf(o.car), s = Math.sin(o.h), k = Math.cos(o.h), ex = px - o.x, ez = pz - o.z; if (Math.abs(ex * k - ez * s) < p + .43 && Math.abs(ex * s + ez * k) < q + .43) topS = Math.max(topS, Math.abs(o.v || 0) > 3 ? 9 : TOPS[o.car] || 1.25); } return topS; };
    const q = FW.hurdle(c.x, c.z, dx, dz, at, (px, pz) => { const f = WD.floor(w, px, pz, c.y + 1).y; return f < -.9 ? -9 : f - c.y; }); if (!q || ask) return !!q;
    FW.vault(F, c.x, c.y, c.z, dx, dz, q); GU.own('swish', .4, .9); GU.own('step', .35, .85); return true;
  }
  function puffs(c, k) { try { G.sys.puff('dust', c.x + (Math.random() - .5) * .4, c.y + .1, c.z + (Math.random() - .5) * .4, (Math.random() - .5) * .8, .35, (Math.random() - .5) * .8, .2 * k + .1, .9, .5); } catch (e) {} }
  /** Step out, or climb aboard — whichever the moment allows. */
  function footAct() {
    if (!G || !run || G.hold || menu()) return; const me = G.me; if (me.state === 'truck' && ridden() && !G.sim.over) { if (me.deck ? G.sim.enter(G.id) : G.sim.exit(G.id)) { G.fw = null; G.low = false; v = 0; GU.own('servo', .6); if (!me.deck) GU.own('clamp', .6); } else GU.own('empty', .4); return; } if (me.state !== 'live' || G.sim.over) return;
    if (me.foot > 0) { if (G.sim.enter(G.id)) { G.bd = null; h = va = me.h; x = me.x; y = me.y; z = me.z; v = 0; G.kx = G.kz = 0; G.px = G.rz = 0; G.blend = .5; first = true; seenAt.clear(); GU.own('clamp', .8); GU.own('servo', .6); H.msg(me.inRig >= 0 ? 'IN THE TANK' : 'BACK IN THE CAR', '', '#fff', 1300); } else GU.own('empty', .4); }
    else if (G.sim.exit(G.id)) { v = 0; G.px = G.rz = 0; G.blend = .55; GU.own('servo', .7); }
    else { GU.own('empty', .4); if (Math.abs(me.v) > 11) H.msg('STOP FIRST', '', '#ffb03a', 1300); }
  }

  // ------------------------------------------------------------------ the camera
  /** Is the camera in the bay, next to our own car? The first moments show the carrier from outside. */
  const inBay = () => !!G && G.view === G.me && G.me.state === 'truck' && !ridden() && !G.go && (G.warm || G.t > FROM), FROM = 2.4;
  /** Beside the car as it leaves the door, then round to its back: k runs from 0 to 1. Mixes into the ordinary camera at the end. */
  function dropCam(c, g, h1, k) {
    const e = ease(k), a = h1 - mix(.95, PI, e), r = mix(6.7, 7, e), px = g.position.x, py = g.position.y, pz = g.position.z, m = ease((k - .72) / .28); let X1 = px + Math.sin(a) * r, Y1 = c.y + mix(.7, 2.45, e), Z1 = pz + Math.cos(a) * r; const f = WD.floor(G.sim.w, X1, Z1, c.y + 1).y + .6; if (Y1 < f) Y1 = f;
    if (m > 0) { eye3.set(mix(X1, eye3.x, m), mix(Y1, eye3.y, m), mix(Z1, eye3.z, m)); aim3.set(mix(px, aim3.x, m), mix(py + .6, aim3.y, m), mix(pz, aim3.z, m)); } else { eye3.set(X1, Y1, Z1); aim3.set(px, py + .6, pz); }
  }
  /** How much of a line from (px, py, pz) along (dx, dz), rising by `up` over its length, is free of the cars and tanks that stand about: 0 to 1. */
  const TALL = { tank: 3.1 }, HULL = { x: 0, z: 0, s: 0, c: 1, a: 1, b: 1 };
  function clearOf(L, px, py, pz, dx, dz, up) {
    let free = 1; for (const o of L) { const [a, b] = G.sim.sizeOf(o.car); HULL.x = o.x; HULL.z = o.z; HULL.s = Math.sin(o.h); HULL.c = Math.cos(o.h); HULL.a = a + .2; HULL.b = b + .2; const t = WD.cut(HULL, px, pz, dx, dz); if (t !== null && t < free && py + Math.min(0, up) < ground(o.x, o.z, (o.y || 0) + 1) + (TALL[o.car] || 1.45)) free = t; } return free;
  }
  function camera(dt) {
    const c = G.view, own = c === G.me, T = G.sim.truck; G.blend = Math.max(0, G.blend - dt * .8); let fov = 60, tight = 1 - Math.exp(-(G.blend > 0 ? 3 + 20 * (1 - G.blend) : 26) * dt), cut = false; const inn = inBay(); if (inn !== G.inn) { G.inn = inn; cut = true; }
    if (inn) {
      const M4 = G.ship.g.matrixWorld, [o, u] = SM.seatOf(c.i, riders(), G.id), a = 2.72 + (G.look - .5), r = 5.3, n = G.t; eye3.set(clamp(o + Math.sin(a) * r, -4.4, 3.9), 5.05 + Math.sin(n * 2.3) * .03, u + Math.cos(a) * r).applyMatrix4(M4); aim3.set(o - .15, 3.35, u + .8).applyMatrix4(M4); shake = Math.max(shake, .03); fov = 64; cut = true;
    } else if (c === G.me && G.go) { dropCam(c, car, T.h + car.rotation.y - G.ship.g.rotation.y, .28 * clamp(G.go.t / OUT, 0, 1)); fov = 64; cut = true; }
    else if (c.state === 'truck' && ridden()) {
      // On the way in: first from outside, then behind the own car in the hold. The ship is open on top, so there one looks over the bow at the beach.
      const R1 = ridden(), sea = R1.kind === 'ship', aboard = R1.phase !== 'come' || sea && R1.t > R1.come * .42 && !G.warm, M4 = RAIDVIEW.inn.matrixWorld, [u, w1] = c.place0, look = (G.look - .5) * (aboard ? .9 : 1.6); if (aboard !== G.inn2) { G.inn2 = aboard; cut = true; }
      if (c.deck) { deckCam(c); fov = 66; cut = true; } else if (aboard) { const k = sea ? 1 - ease(clamp(R1.ramp * 1.2, 0, 1)) * .75 : 0; eye3.set(u * .55 - Math.sin(look) * 5, WD.SHIP.f + mix(2.3, 5.4, k), w1 + 6.9 + (sea ? 1.1 * k : 0)).applyMatrix4(M4); aim3.set(u * .55 + Math.sin(look) * 9, WD.SHIP.f + mix(1.1, .9, k), w1 - 8).applyMatrix4(M4); fov = 64; if (R1.phase === 'come') cut = true; }
      else { const a = R1.ry + (sea ? 2.45 : .75) + look + G.t * .035, d = sea ? 31 : 27; eye3.set(R1.x + Math.sin(a) * d, R1.y + (sea ? 8.5 : 6), R1.z + Math.cos(a) * d); const f = Math.max(0, G.sim.w.height(eye3.x, eye3.z)) + 2.2; if (eye3.y < f) eye3.y = f; aim3.set(R1.x, R1.y + 3, R1.z); fov = 56; cut = true; }
    }
    else if (c.state === 'truck') { const a = T.h + PI + G.look + Math.sin(G.t * .11) * .1, d = 47; eye3.set(T.x + Math.sin(a) * d, T.y + 15.5 + Math.sin(G.t * .17) * 1.5, T.z + Math.cos(a) * d); const f = Math.max(G.sim.w.height(eye3.x, eye3.z), T.y - 4) + 2.5; if (eye3.y < f) eye3.y = f; aim3.set(T.x + Math.sin(T.h) * 7, T.y + 4.5, T.z + Math.cos(T.h) * 7); fov = 58; }
    else if (own && c.state === 'live' && c.foot > 0 && G.fw && !G.over) {
      // On foot: over the right shoulder, and it looks exactly where the driver looks. What stands behind or beside pushes it in.
      const F = G.fw, s = Math.sin(F.yaw), q = Math.cos(F.yaw), cp = Math.cos(F.pitch), sp = Math.sin(F.pitch), w = G.sim.w, rx = -q, rz = s; G.sy = first || Math.abs(G.sy - c.y) > 4 ? c.y : G.sy + (c.y - G.sy) * (1 - Math.exp(-(F.air ? 40 : 15) * dt)); first = false; window._cy = F.yaw; G.bk = (G.bk == null ? 3 : G.bk);
      let side = .62; const B = WD.ahead(w, c.x, c.z, c.y + 1, rx, rz, .95, .1); if (B) side = Math.max(0, Math.min(side, B.t * .95 - .3)); const park = G.sim.parked(c).filter((o) => hyp(o.x - c.x, o.z - c.z) < 10); if (park.length) side *= clearOf(park, c.x, G.sy + 1.5, c.z, rx * side, rz * side, 0); const px = c.x + rx * side, pz = c.z + rz * side, py = G.sy + 1.62 - .12 * F.land - .5 * F.duck - .28 * (F.lie || 0), want = 3.3 + .4 * F.run + .35 * (F.lie || 0) - Math.max(0, F.pitch) * .5, A = WD.ahead(w, px, pz, py - .6, -s, -q, want * cp + .4, .18), wall = A && A.s.k !== 'post' && !A.s.thin ? Math.max(.5, (A.t * (want * cp + .4) - .25) / Math.max(.3, cp)) : want, room = park.length ? Math.min(wall, Math.max(.5, want * clearOf(park, px, py, pz, -s * cp * want, -q * cp * want, -sp * want) - .05)) : wall; G.bk += (Math.min(want, room) - G.bk) * (room < G.bk ? 1 : 1 - Math.exp(-6 * dt));
      if (w.deep && sp < 0) { const top = w.deep.ceiling(c.x, c.y, c.z) - .3; if (py - sp * G.bk > top) G.bk = Math.max(.5, (top - py) / -sp); }      // indoors it does not rise through the ceiling
      eye3.set(px - s * cp * G.bk, py - sp * G.bk, pz - q * cp * G.bk); aim3.set(px + s * cp * 30, py + sp * 30, pz + q * cp * 30); const deep1 = !!w.deep && w.deep.within(c.x, c.y, c.z) && !w.deep.under(eye3.x, eye3.z), f = (deep1 ? G.sy : WD.floor(w, eye3.x, eye3.z, G.sy + 1.2).y) + .3; if (eye3.y < f) eye3.y = f; fov = 62 + 6 * F.run + 9 * (F.lie || 0); if (G.foot && hyp(side, G.bk) < .66) G.foot.visible = false; if (G.blend <= 0) cut = true;
    } else {
      const px = c.x, pz = c.z, c0 = own && c.state !== 'out' ? va + ang(h - va) * .3 : c.h; if (first || window._cy == null) window._cy = c0; else window._cy += ang(c0 - window._cy) * (1 - Math.exp(-(own ? 6.5 : 4) * dt)); const orbit = G.over && G.res && G.res.won || !own || c.state === 'out', cy = window._cy + (orbit ? G.over ? G.over * .35 : G.look - .5 : 0), s = Math.sin(cy), q = Math.cos(cy), low = (c.deep || 0) / SM.PAD.deep, top1 = c.y + (c.deep || 0); G.sy = Math.abs(G.sy - top1) > 9 ? top1 : G.sy + (top1 - G.sy) * (1 - Math.exp(-(c.air ? 9 : 17) * dt)); if (first) { G.sy = top1; first = false; }
      const foot = own && c.state === 'live' && c.foot > 0; let bk = 6.9 + Math.min(80, Math.abs(c.v)) * .018, up = 2.45; const big = c.car === 'tank' && !foot; const fl = down1(c); if (fl) { bk = 5.4; up = 2.5; } else if (c.state === 'out') { bk = 11; up = 5; } if (big) { bk = 11.5; up = 5.6; } if (foot) { bk = 3.6; up = 2.4; } up += 2.3 * low; const A = WD.ahead(G.sim.w, px, pz, top1 + 1.3, -s, -q, bk + .7, .25); if (A && A.s.k !== 'tree' && A.s.k !== 'post') bk = Math.max(foot ? 1.9 : big ? 7 : 2.6, A.t * (bk + .7) - .6); eye3.set(px - s * bk, G.sy + up, pz - q * bk); const f = WD.floor(G.sim.w, eye3.x, eye3.z, G.sy + 1).y + (big ? 2.5 : foot ? .95 : .75); if (eye3.y < f) eye3.y = f;
      if (fl) { aim3.set(fl.x, fl.y + .45, fl.z); fov = 56; } else aim3.set(px + s * (foot ? 4.4 : 7 - 6.4 * low), G.sy + (foot ? .95 : 1.25 - 1.9 * low) + (big ? 1.6 : 0) - clamp(own ? G.px : 0, -.3, .3) * 4, pz + q * (foot ? 4.4 : 7)); fov = 60 + Math.min(80, Math.abs(c.v)) * .2 + (foot ? 3 : 0) + (own && K.nitro && nitro > 0 && v > 5 ? 7 : 0);
    }
    if (c.state === 'live' && !T.gone && hyp(eye4.x - T.x, eye4.z - T.z) < 70) { const s = Math.sin(T.h), q = Math.cos(T.h), out = (e, m) => { const dx = e.x - T.x, dz = e.z - T.z, u = dx * s + dz * q, o = dx * q - dz * s, side = (c.x - T.x) * q - (c.z - T.z) * s < 0 ? -1 : 1; if (Math.abs(u) < 43 && Math.abs(o) < m && e.y < T.y + 14) { e.x += q * (side * m - o); e.z -= s * (side * m - o); e.y = Math.max(e.y, T.y + 4.2); } }; out(eye3, 15); }
    // Carried off: the eye stays on the ground beside it and looks after the transport.
    if (G.sim.raid && (G.over && G.sim.raid.won || G.me.through) && window.RAIDVIEW && RAIDVIEW.ride(G.sim.raid)) { const H = G.sim.raid.ship, b = RAIDVIEW.ride(G.sim.raid).g.position, [x, z] = WD.aboard(H, 27 - G.over, -25); eye3.set(x, WD.floor(G.sim.w, x, z, H.y + 3).y + 3.2 + G.over * .5, z); aim3.set(b.x, b.y + 3.4, b.z); fov = 58; cut = true; }
    const lk = own && window.SCOPE && SCOPE.u > 0 && c.state === 'live', rg = G.rig, near = lk ? SCOPE.view : 0; if (rg && rg.g) rg.g.visible = !(near > .6 && !SCOPE.foot && SCOPE.zoom > 1.5);
    if (lk) {
      // At the sight: the eye goes there, turns to the rival we have, and is as steady as the hands (or the mount) are.
      const o = G.lock, ft = SCOPE.foot, on = rg && !ft, hi = ft ? 1.58 - (G.fw ? .52 * G.fw.duck : 0) : rg.y + rg.post + Math.max(rg.see || .75, .56), D = !on ? .1 : SCOPE.zoom < 1.5 ? -.62 : 1.7, yw = h + (G.ey || 0), ex = c.x + Math.sin(h) * (on ? rg.z : 0) + (on ? Math.cos(h) * rg.ox : 0) + Math.sin(yw) * D, ez = c.z + Math.cos(h) * (on ? rg.z : 0) - (on ? Math.sin(h) * rg.ox : 0) + Math.cos(yw) * D, ey = c.y + hi, ty = ft ? 0 : o ? ang(Math.atan2(o.x - ex, o.z - ez) - h) : 0, tp = ft ? G.fw ? G.fw.pitch : 0 : o ? Math.atan2(o.y + .85 - ey, Math.max(3, hyp(o.x - ex, o.z - ez))) : -G.px, e = ft ? 1 : Math.min(1, dt * 13); if (SCOPE.u < .1) { G.ey = 0; G.ep = 0; } G.ey = (G.ey || 0) + (ty - (G.ey || 0)) * e; G.ep = (G.ep || 0) + (tp - (G.ep || 0)) * e;
      const sw = (ft ? .0032 * G.kit.steady * (1 + Math.abs(v) * .12 * G.kit.walk) : .0004 + Math.abs(v) * .00007 * G.kit.walk) * (SCOPE.zoom > 1.5 ? 1 : .5), A = h + G.ey + Math.sin(G.t * 1.13) * sw, B = G.ep + Math.sin(G.t * 1.71 + 1) * sw * .8 + SCOPE.jolt * .012 / SCOPE.zoom; P0.set(ex, ey, ez); eye3.lerpVectors(eye3, P0, near); P0.set(ex + Math.sin(A) * Math.cos(B) * 20, ey + Math.sin(B) * 20, ez + Math.cos(A) * Math.cos(B) * 20); aim3.lerpVectors(aim3, P0, near); fov = SCOPE.fov(fov); cut = true; if (ft && near > .5 && G.foot) G.foot.visible = false; if (G.trail && near > .5) G.trail.visible = false;
    }
    if (own && G.tk && c.state === 'live') { dropCam(c, car, h, .28 + .72 * clamp(G.tk.t / (G.tk.T * .86), 0, 1)); fov = 66; cut = true; } if (dt >= 1 || !G.cam || cut) { eye4.copy(eye3); G.cam = aim3.clone(); } else { eye4.lerp(eye3, tight); G.cam.lerp(aim3, G.blend > 0 ? tight : 1); }
    { const e = own && !near && c.state === 'live' && !(c.foot > 0) && !(window.IMPACT && IMPACT.calm) ? clamp(latA, -20, 20) * .0017 : 0; G.lean = (G.lean || 0) + (e - (G.lean || 0)) * Math.min(1, dt * 4); cam.up.set(Math.cos(h) * G.lean, 1, -Math.sin(h) * G.lean); }   // the camera leans into a bend with the car
    cam.position.copy(eye4); const n = performance.now() * .001, k = (1 - near * (1 - .35 / (lk ? SCOPE.zoom : 1))) * shake + (own && !near && c.state === 'live' ? Math.max(0, Math.abs(v) - 38) * .0011 + (c.onRoad || c.air ? 0 : Math.min(40, Math.abs(v)) * .0007) + (K.nitro && nitro > 0 && Math.abs(v) > 20 ? .035 : 0) : 0); cam.position.x += (Math.sin(n * 31.7) + .6 * Math.sin(n * 19.3 + 1.3)) * k * .32; cam.position.y += (Math.sin(n * 37.9 + 2.1) + .5 * Math.sin(n * 23.3)) * k * .3; cam.lookAt(G.cam); if (lk) cam.fov = fov; else cam.fov += (fov - cam.fov) * Math.min(1, dt * 5); cam.near = .1; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); if (window.SCOPE) SCOPE.camera(cam, S);
    sky.position.copy(cam.position); const onT = c.state === 'truck' && !ridden(), fx = onT ? T.x - Math.cos(T.h) * 5 : c.x, fz = onT ? T.z + Math.sin(T.h) * 5 : c.z, fy = c.y; sun.position.set(fx - 21, fy + 12, fz + 19); sun.target.position.set(fx, fy, fz);
  }

  // ------------------------------------------------------------------ the menu, and the phone put away
  // Nothing pauses a match. The menu only covers the view: the zone, the rivals and your own car carry on behind it.
  const menu = () => !!G && $('m').style.display === 'flex', unmenu = () => { if (menu()) $('m').style.display = 'none'; };
  /** What the menu says over a match: [title, line, the button that leaves]. Nothing the player can see anyway; only what leaving costs. */
  function words() { const s = G.me.state; return ['', '', s === 'live' || s === 'down' ? REP.free ? 'Leave early (free once a day)' : 'Leave (you lose Track Rep)' : 'Leave the match']; }
  // With the app out of sight the browser draws nothing, so the match has to be brought up to date on the way back.
  // No more than AWAY seconds of it, and no longer than WAIT ms on a slow phone: a call or a screenshot must not cost the match.
  let gone = 0, back = 0; const AWAY = 20, WAIT = 1500;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { gone = G && run && !G.hold ? performance.now() : 0; if (gone && LN && LN.others) { LN.pass(); G.net.away(); } if (gone && A) A.suspend(); return; }
    if (gone && G && LN && LN.playing && LN.others && !G.net.host) { G.blend = 1; first = true; seenAt.clear(); G.fresh = true; } else if (gone && G) { G.late = Math.min(AWAY, (G.late || 0) + (performance.now() - gone) / 1000); back = performance.now(); H.cover('Back to the match', true); } gone = 0; if (G && A) A.resume();
  });
  const TELL = { deploy: 1, shove: 1, down: 1, ko: 1, up: 1, end: 1 };
  /** The missed time, a slice of it for every picture so that the phone stays responsive. Its player may get hurt, but is not knocked out while they cannot look. */
  function catchUp() {
    const M = G.sim, stop = performance.now() + 24; while (G.late > 0 && !M.over && performance.now() < stop) { const d = Math.min(.05, G.late); G.late -= d; G.me.away = true; mine(d); M.tick(d); G.me.away = false; for (const e of M.drain()) if (TELL[e.t] && (e.t === 'end' || e.id === G.id || M.by.get(e.id).team === G.me.team)) hear(e); if (!G) return; }
    if (performance.now() - back > WAIT) G.late = 0; G.acc = 0; if (G.late > 0 && !M.over) return; G.late = 0; if (M.truck.gone) { G.ride = false; G.door = 0; } G.blend = 1; first = true; seenAt.clear(); assign(true); H.cover('');
  }

  // ------------------------------------------------------------------ every picture
  /** One part of the picture on its own: when it fails, the rest goes on, above all the camera. Said once for each part. */
  function part(n, f, a) { try { f(a); } catch (e) { if (!G) return; const L = G.failed || (G.failed = {}); if (!L[n]) { L[n] = e; console.warn('riftfall ' + n, e); } } }
  function frame(dt) {
    if (G.late > 0) { catchUp(); if (!G || G.late > 0) return; }
    const on = run && !G.hold, M = G.sim; dt = Math.min(dt, .1); if (on) {
      G.t += dt; if (G.go) { G.go.t += dt; if (G.me.state !== 'truck') G.go = null; else if (G.go.t >= OUT && G.t - (G.asked || -9) > .4) { G.asked = G.t; if (!G.sim.deploy(G.id)) G.go = null; } } let left = G.acc; G.acc = 0; while (left > 1e-4 && !M.over) { const d = Math.min(left, .05); M.tick(d); left -= d; } for (const e of M.drain()) try { hear(e); } catch (q) { if (!G.err) { G.err = q; console.warn('riftfall event', e.t, q); } } if (!G) return; if (M.truck.gone) G.ride = false; if (M.over && !G.over) over(M.winner); if (G.fresh && G.net && !G.net.stale) { G.fresh = false; G.bd = null; x = G.me.x; y = G.me.y; z = G.me.z; h = va = G.me.h; v = G.me.v; G.kx = G.kz = 0; assign(true); } if (G.over) G.over += dt;
      G.seeT -= dt; if (G.seeT <= 0) { G.seeT = .3; part('assign', assign, false); } part('place', place, dt); part('guns', guns, dt); part('shots', () => G.sys.tick(dt, meets, boom)); part('impacts', () => { G.imp.tick(dt); if (G.wave) G.wave.tick(dt); if (G.nick) G.nick.userData.tick(dt, cam); }); if (!G) return;
      if (G.later && (G.later.t -= dt) <= 0) { const o = G.later.to; G.later = null; if (G.view.state === 'out') { if (o && o.state !== 'out') { G.view = o; G.blend = 1; seenAt.clear(); } else watch(1); } } else if (!G.later && G.view.state === 'out' && !M.over && G.view !== G.me) G.later = { t: 1.6, to: null };
      if (G.show && (G.show -= dt) <= 0) { G.show = 0; results(); }
    } else { G.acc = 0; if (G.warm) { assign(true); part('place', place, 0); } }
    camera(on || G.hold ? dt : 0); if (G.warm) { if (G.unshow) { G.unshow(); G.unshow = null; } if (G.scene) { const f = G.scene; G.scene = null; G.unshow = f() || null; } if (G.peek != null) { cam.position.y += 40; cam.quaternion.setFromEuler(new X.Euler(-.3, G.peek, 0, 'YXZ')); cam.updateMatrixWorld(); } } const Z = M.zone; part('island', () => { MP.frame(G.t); MP.crates(M.crates, cam.position.x, cam.position.z, G.t, (b) => M.by.get(b.own.who) && M.by.get(b.own.who).team === G.me.team); if (window.LAMPS) LAMPS.frame(); if (window.RIFTGATE) RIFTGATE.tick(dt, cam.position, G.sys, G.me); if (window.SKYDROP) SKYDROP.tick(dt, M, G.t); if (on && window.LAUNCHER) LAUNCHER.tick(dt); if (M.raid && window.RAIDVIEW) shake = Math.max(shake, RAIDVIEW.tick(on ? dt : 0, M, G.sys, G.t, G.view, G.imp.scorch) || 0); if (window.RIFTSKILL) RIFTSKILL.tick(dt, M, cam.position, G.me.team); MP.recalls(M.recalls, cam.position.x, cam.position.z, G.t, M.zone.i >= SM.RECALL.shut); MP.wall(Z.x, Z.z, Z.r, Z.i >= 0 && Z.r < 2700); });
    if (window.BEASTS && BEASTS.state) part('beasts', () => BEASTS.tick(on ? dt : 0, cam, G.view)); if (window.WADING) part('water', () => WADING.tick(on ? dt : 0, M, G.me, v, cam.position)); if (window.RADIO && !G.hold) part('radio', () => RADIO.tick(M, G.me)); H.frame(G, dt); G.tickT -= dt; if (G.tickT <= 0) { G.tickT = .1; H.tick(G); if (window.LAUNCHER) LAUNCHER.hud(); } if ((G.n = (G.n || 0) + 1) % 2 === 0) H.mini(G);
  }

  /** The sounds of the place, from where the eye is. */
  function hear1(dt) { if (!G) return; if (window.ALARM) ALARM.tick(G.sim, G.view, dt); if (!window.RIFTHEAR) return; const c = G.view, p = cam.position, foot = c.foot > 0; RIFTHEAR.tick(dt, { x: p.x, y: p.y, z: p.z, fast: G.hold ? 1 : foot ? 0 : clamp(.35 + Math.abs(c.v || 0) / 26, 0, 1), inside: !!WD.shed(G.sim.w, p.x, p.z), sky: G.sky.name }); }
  const step0 = step; step = function (dt) { if (!G) return step0.apply(this, arguments); if (G.hold || G.late > 0) return; G.acc += dt; time += dt; try { mine(dt); } catch (e) { if (!G.err) { G.err = e; console.warn('riftfall drive', e); } } };
  const rain0 = rainTick; rainTick = function (dt) { const wet = G && G.sky && G.sky.rain; if (wet) wx = 1; const r = rain0.apply(this, arguments); if (wet) { wx = 0; if (WD.shed(G.sim.w, cam.position.x, cam.position.z)) rain.visible = false; } if (G) try { frame(dt || 0); hear1(dt || 0); } catch (e) { if (G && !G.err2) { G.err2 = e; console.warn('riftfall', e); } } return r; };
  const hud0 = hudDraw; hudDraw = function () { if (!G) return hud0.apply(this, arguments); }; const view0 = view; view = function () { if (!G) return view0.apply(this, arguments); };
  window.RIFTFALL = { /** Every shader is waited for now: nothing may be left out of the picture. */ get firm() { return !!(G && G.firm); }, springs, pick: side, rate, free() { if (pt || seeking()) shut(); }, get seek() { return seeking() ? job.from : 0; }, friends, get party() { return pt; }, get squad() { return +load('apex-rift-mode') === 4; }, get ranked() { return load('apex-rift-rank') === '1'; }, body: { make: makeFootDriver, stance, moves, whirl, lean, topple }, open, protocol, leave, gather, get raid() { return !!(G && G.sim.raid); }, get on() { return !!G; }, get state() { return G; }, rank: RK, get today() { return wonToday(); }, press, watch, get job() { return job; }, get menu() { return menu(); }, get words() { return words(); }, ping, field };
  // Everything that leaves the arena alone leaves this alone too.
  window.arena = new Proxy(AR, { get: (t, k) => k === 'on' ? t.on || !!G : k === 'leave' ? G ? leave : t.leave : t[k], set: (t, k, q) => { t[k] = q; return true; } });
  // Opened from a friend's link: straight into their squad.
  const code = (new URLSearchParams(location.search).get('squad') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  if (code && LN) { history.replaceState(null, '', location.pathname + location.hash); const go = () => { if (document.getElementById('ld') || !$('go') || $('go').disabled || !gather(code)) setTimeout(go, 400); }; go(); }
  MODES.groups.Action.unshift('Riftfall'); MODES.extra.push(() => ['Riftfall', '', '100 CARS  |  SOLO OR SQUAD  |  RANKED', () => home('Riftfall', open)]);
  if (window.PROTOCOL && window.RAIDVIEW) { MODES.groups.Action.splice(1, 0, 'Last Protocol'); MODES.extra.push(() => ['Last Protocol', '', 'SOLO OR SQUAD  |  9 MISSIONS  |  EXTRACTION', () => home('Last Protocol', protocol)]); }
})();
