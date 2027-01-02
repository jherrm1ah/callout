// Last Protocol: the rules of the raid in Harrow Valley, on top of the match of riftsim.js. One squad (alone or four) is dropped by the carrier, gets
// has to find the field map first, which shows what there is to do and where: four tasks at four different places (people held in a wreck, bombs on the fuel lorries, and two more). When they are done the bombs go off
// and the way out opens. Aliens (swarm.js) hold the places. No zone, no hundred cars.
// riftsim.js calls begin() when a match is made with opts.raid and asks what comes back at a few points. No pictures in here.
(function (root, factory) { const node = typeof module === 'object' && module.exports, api = factory(node ? require('./wade') : root.WADE, node ? require('./station') : root.STATION); if (typeof module === 'object' && module.exports) module.exports = api; else root.PROTOCOL = api; })(typeof self !== 'undefined' ? self : this, function (WADE, DEEP) {
  'use strict';
  const hyp = Math.hypot, SQUAD = 0, SENTRY = 1;
  const LIMIT = 1080, WARN = 120, HOLD = 7, BACKS = 2;      // seconds for the whole raid, when it is called, seconds aboard, how often somebody alone comes back
  const COME = 16, SHUT = 3, SLOW = 14;                      // the transport: seconds until it is down, seconds the ramp takes to close, how long it waits for those of the squad who are on their way
  const FREE = 1.5, TAKE = 1.8, ARM = 2.3;                  // on foot, inside a train, a plane or a truck: seconds to cut somebody loose and to grab what lies there, metres one reaches
  const SAIL = 19, WAY = 165, FLY = 14, DOWN = 2.4, BACK = 12, ROUND = 34;      // the way in: seconds the ship sails and metres it comes, seconds of the flight, seconds the ramp takes, and how long the ship needs back off the beach and round to its landing stage
  const TRIP = 45, CALL = 7, HASTE = 3.2, SLIM = .24, REACH = 1.5, EMPTY = 60;      // with a person aboard: seconds under way, when the drop point is called, how much faster whoever is ready gets there; how far somebody on the deck keeps off things, how close the own car has to be, and how long the transport waits for a car nobody sits in
  const FUSE = 9, NEXT = 1.4, BLAST = 21, FORCE = 150;      // the charges on the fuel lorries: seconds from the way out opening until the first goes, and between two of them; metres one reaches, harm right beside it
  const MAP = { near: 130, far: 260, r: 5.5, long: 1.2 };   // the field map: how far from where the squad comes down it lies, how close one has to be and for how long
  const DATA = 20, PLANT = 3, SEE = 105, CALM = 9;          // seconds at the terminal and for a charge, metres an alien sees, seconds until they lose somebody
  const STAND = { r: 38, t: [110, 140], rest: [16, 14], n: [1, 2] };      // holding a place: metres round it, seconds (alone, squad), seconds between two packs and how many come in each
  const START = 6, FLEE = [65, 50];                           // the generator of Deep Station: seconds beside it until it runs; and how long there is to get out once the files are taken (alone, squad)
  const ROUSE = { foot: 7, low: 2.6, slow: 11, fast: 30, noise: 24, power: 45, up: 1.5 };      // what wakes a machine that is switched off: metres of somebody on foot, crouching, in a car that rolls, in one that is driven fast, of a noise; within how many seconds they come on when the power is back; seconds until it can shoot
  const FUSE1 = { long: 4, more: 30 }, DRUM = { r: 11, n: 230 }, DIM = { fast: 58, slow: 26, foot: 20, low: 9 };      // the fuse in the store: seconds to cut it and how many more there are then; fuel drums: metres they reach, harm beside them; and how far an alien sees there before the power is on: a car driven fast, one that rolls, somebody on foot, somebody who crouches
  const AWAY = [480, 980], GRACE = 150;                       // the way out: how far from where the last task was done, and the least time there is left to get there
  const CHASE = { near: 75, far: 115, lost: 170, again: 14, n: [3, 4] };  // those that come after the squad then: where they appear behind it, when they have been shaken off, seconds until one that fell is replaced
  /** The missions one can choose from. kinds: the tasks (null: two fixed ones and two drawn), map: the field map has to be found first, row: in this order, limit: seconds, pay: what a task counts for, rules: what the board in the lobby says. */
  const MISSIONS = [
    { id: 'full', n: 'Full Operation', map: true, kinds: null, limit: LIMIT, pay: 1, rules: ['Find the field map under the red smoke', 'Do the four tasks it shows', 'Get to the extraction'] },
    { id: 'rescue', n: 'Hostage Rescue', kinds: ['rescue', 'rescue', 'rescue'], limit: 780, pay: 1, rules: ['Hostages are held at three places', 'Park at the door and go in on foot', 'Free them all, then get to the extraction'] },
    { id: 'bombs', n: 'Demolition', kinds: ['nest', 'charges'], row: true, limit: 660, pay: 1.5, rules: ['Destroy the nests first', 'Plant bombs on three tankers at the refinery', 'They blow when the extraction opens. Be gone by then'] },
    { id: 'hive', n: 'Hive Hunt', kinds: ['nest', 'nest', 'nest'], limit: 780, pay: 1, rules: ['Nine nests at three places', 'Shoot them or drive through them', 'Every nest you break calls more aliens'] },
    { id: 'intel', n: 'Intel Raid', kinds: ['search', 'data', 'data'], limit: 840, pay: 1, rules: ['Take the intel on foot', 'Download the data at two places', 'A download is heard. Hold the ring until it is done'] },
    { id: 'boss', n: 'Overlord', kinds: ['boss'], limit: 720, pay: 3, rules: ['One Overlord and its pack', 'Bring it down', 'Get out before the rest of them reach you'] },
    { id: 'hold', n: 'Hold the Line', kinds: ['hold'], limit: 720, pay: 3, rules: ['Take one place and stay inside the ring', 'They come in packs, again and again', 'The clock stops while nobody is in the ring'] },
    { id: 'blitz', n: 'Blitz', kinds: ['cases', 'samples', 'data'], limit: 480, pay: 1.2, rules: ['Eight minutes for everything', 'Cases, samples and a download', 'Every second counts'] },
    { id: 'blackout', n: 'Blackout', kinds: ['power', 'files'], at: 'deep', row: true, limit: 660, pay: 1.8, rules: ['Start the generator in Deep Station. In the dark, go slow or crouch and they miss you', 'Cut the fuse in the store for 30 more seconds, or skip it', 'Take the files from the control room and get out before it blows'] },
  ], missionOf = (id) => MISSIONS.find((m) => m.id === id) || MISSIONS[0];
  /** How many aliens there are at the places, how many more come for the way out, the nests, those round the map, those that hunt the squad, and all of them together. */
  const size = (squad, mission) => { const k = missionOf(mission).kinds, eggs = 3 * Math.max(1, k ? k.filter((q) => q === 'nest').length : 1), Z = squad > 1 ? { posts: 24, wave: 8, eggs, guard: 4, hunt: 8 } : { posts: 14, wave: 4, eggs, guard: 2, hunt: 4 }; Z.all = Z.posts + Z.wave + Z.eggs + Z.guard + Z.hunt; return Z; };
  const KINDS = {
    rescue: { n: (p) => `Free the hostages at ${p}`, tip: 'They are held inside. Get out of the car and go in' }, search: { n: (p) => `Recover the intel at ${p}`, tip: 'It was left inside. Get out of the car and go in' },
    clear: { n: (p) => `Clear ${p}`, tip: 'Take out every alien there' }, nest: { n: (p) => `Destroy the nests at ${p}`, tip: 'Shoot all three. Aliens come out of them' }, samples: { n: (p) => `Collect the samples at ${p}`, tip: 'Stop beside all three' }, data: { n: (p) => `Download the data at ${p}`, tip: 'Stay in the ring until it is done' },
    cases: { n: (p) => `Recover the cases at ${p}`, tip: 'Drive over all three' }, charges: { n: (p) => `Plant bombs on the tankers at ${p}`, tip: 'Stop beside each one for three seconds. They go off when you leave' },
    power: { n: (p) => `Start the generator in ${p}`, tip: 'Stop beside it. They will hear it' }, files: { n: () => 'Take the files from the control room', tip: 'Get out of the car and go in' },
    boss: { n: (p) => `Kill the Overlord at ${p}`, tip: 'Keep your distance and keep moving' }, hold: { n: (p) => `Hold ${p}`, tip: 'Stay inside the ring' },
  };
  /** What a finished raid pays. */
  const reward = ({ won, tasks, kos, squad, mission }) => ({ coins: Math.round(tasks * 120 * missionOf(mission).pay + Math.min(20, kos) * 15 + (won ? 500 + (squad > 1 ? 0 : 150) : 0)) });

  /** h: {W (riftworld), seed, any, say, goal, by, crates, arm(list)}. Puts the aliens at their posts and draws the tasks. */
  function begin(S, h) {
    const { W, w, say, goal } = Object.assign({ w: S.w }, h), rnd = W.dice(((h.seed >>> 0) ^ 0x3c6ef372) || 1), any = (a) => a[rnd() * a.length | 0], ours = S.cars.filter((c) => c.team === SQUAD), them = S.cars.filter((c) => c.team === SENTRY), N = W.HN;
    /** In a hangar: only one end is open, and nobody finds the way in from the other. */
    const inside = (x, z) => w.buildings.some((b) => { if (b.kind !== 'hangar') return false; const c = Math.cos(b.ry), n = Math.sin(b.ry), dx = x - b.x, dz = z - b.z; return Math.abs(dx * c - dz * n) < b.a + 4 && Math.abs(dx * n + dz * c) < b.b + 4; });
    const open = (x, z, r) => { const y = w.height(x, z); if (y < 4 || W.shed(w, x, z, 8) || inside(x, z) || w.deep && DEEP.under(x, z, 4)) return false; const p = Math.floor((z + W.HALF) / 32) * N + Math.floor((x + W.HALF) / 32); if (!(w.cost[p] > 0)) return false; for (let k = 0; k < 8; k++) if (Math.abs(w.height(x + Math.sin(k * .785) * r, z + Math.cos(k * .785) * r) - y) > r * .35) return false; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const s of w.cells[p + j * N + i] || []) if (W.dist(s, x, z) < r) return false; return true; };
    /** A clear spot at a place, away from the ones there already, that a car can reach. */
    const FROM = W.map.start || [0, -105];
    /** The same down in Deep Station: nothing that stands on its floor is within r. */
    const below = (x, z, r) => { const H = DEEP.HALL; if (x < H.x0 + r || x > H.x1 - r || z < H.z0 + r || z > H.z1 - r) return false; const p = Math.floor((z + W.HALF) / 32) * N + Math.floor((x + W.HALF) / 32); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const s of w.cells[p + j * N + i] || []) if (s.y < DEEP.F + 3 && s.top > DEEP.F + .3 && W.dist(s, x, z) < r) return false; return true; }, sunk = (c) => !!w.deep && DEEP.within(c.x, c.y, c.z);
    const spot = (p, r, off = [], far = 45) => { if (p.under) { const H = DEEP.HALL; let q = { x: p.x, z: p.z - 32 }; for (let t = 0; t < 300; t++) { const x = H.x0 + rnd() * (H.x1 - H.x0), z = H.z0 + rnd() * (H.z1 - H.z0), d = t < 120 ? far : t < 220 ? far * .6 : 9; if (!below(x, z, r) || w.crates.some((c) => hyp(c.x - x, c.z - z) < 6) || !off.every((o) => hyp(o.x - x, o.z - z) > d)) continue; q = { x, z }; break; } return { x: q.x, z: q.z, y: DEEP.F, done: false, t: 0 }; } let b = null; for (let t = 0; t < 260; t++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * p.r * (t < 200 ? .62 : .9), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (!open(x, z, r) || w.crates.some((c) => hyp(c.x - x, c.z - z) < 8)) continue; b = b || { x, z }; if (off.every((o) => hyp(o.x - x, o.z - z) > (t < 120 ? far : far / 2)) && W.path(w, ...FROM, x, z)) { b = { x, z }; break; } } b = b || { x: p.x, z: p.z }; return { x: b.x, z: b.z, y: w.height(b.x, b.z), done: false, t: 0 }; };
    const mix = (L) => { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; };
    const more = mix(['search', 'clear', 'data', 'cases', 'nest', 'samples']), Mi = missionOf(h.mission), kinds = Mi.kinds ? Mi.kinds.slice() : mix(['rescue', 'charges', more[0], more[1]]), FIRST = Mi.map ? 2 : 1, TIME = Mi.limit, at = mix(w.places);
    { const i = kinds.indexOf('charges'), j = at.findIndex((p) => w.tankers.some((q) => q.p === p.id)); if (i >= 0 && j >= 0) [at[i], at[j]] = [at[j], at[i]]; const d = kinds.indexOf('hold'); if (d >= 0 && at[d].under) [at[d], at[kinds.length]] = [at[kinds.length], at[d]]; at.length = kinds.length; }      // the lorries stand in one place only, and nobody has to hold out down in the station: there is no way to give ground there
    /** Where one stops to hang a charge on a lorry: beside it, on the side with room. Not all three out of the same row while there are others. */
    const beside = (p) => { const L = []; for (const far of [40, 12]) for (const q of mix(w.tankers.filter((e) => e.p === p.id))) { const tank = w.tankers.indexOf(q); if (L.length > 2 || L.some((o) => o.tank === tank || hyp(o.bx - q.x, o.bz - q.z) < far)) continue; const c = Math.cos(q.ry), s = Math.sin(q.ry), P = (u, v) => [q.x + u * c + v * s, q.z - u * s + v * c]; for (const e of mix([-1, 1])) { const [x, z] = P(e * 4.4, -1), [bx, bz] = P(e * 1.27, -1); if (!open(x, z, 2) || !W.path(w, ...FROM, x, z)) continue; L.push({ x, z, y: w.height(x, z), done: false, t: 0, tank, bx, bz, by: q.y + 2.05, br: q.ry + e * Math.PI / 2 }); break; } } return L; };
    if (Mi.at) at.fill(w.places.find((p) => p.id === Mi.at));
    const tasks = kinds.map((k, i) => { if (k === 'power' || k === 'files') return station(k, i); const p = at[i], L = []; let n = k === 'cases' || k === 'nest' || k === 'samples' ? 3 : 1; if (k === 'rescue' || k === 'search') { const H = mix(w.halls.filter((q) => q.p === p.id)), put = (q, o) => L.push({ x: o.x, z: o.z, y: o.y, done: false, t: 0, hall: w.halls.indexOf(q), gate: q.gate, long: k === 'rescue' ? FREE : TAKE }); if (k === 'rescue') for (const o of H[0].seats) put(H[0], o); else for (const q of H.slice(0, 2)) put(q, q.end); n = L.length; } else if (k === 'charges') { L.push(...beside(p)); n = L.length; } else for (let j = 0; j < n; j++) L.push(spot(p, k === 'data' || k === 'hold' ? 7 : 5, L)); return { i, k, p: p.id, place: p.n, n: KINDS[k].n(p.n), tip: KINDS[k].tip, x: L[0].x, z: L[0].z, y: L[0].y, spots: L, have: 0, need: k === 'data' ? DATA : k === 'hold' ? STAND.t[S.squad > 1 ? 1 : 0] : n, done: false }; });
    /** The two of Deep Station: the generator, and what lies in the control room. */
    function station(k, i) {
      const H = w.halls.find((q) => q.n === 'control'), g = DEEP.GEN.at, q = k === 'power' ? { x: g[0], z: g[1], y: DEEP.F, done: false, t: 0, long: START } : { x: H.end.x, z: H.end.z, y: H.end.y, done: false, t: 0, hall: w.halls.indexOf(H), gate: H.gate, long: TAKE };
      return { i, k: k === 'files' ? 'search' : k, files: k === 'files', after: k === 'files' ? i - 1 : null, p: 'deep', place: 'Deep Station', n: KINDS[k].n('Deep Station'), tip: KINDS[k].tip, x: q.x, z: q.z, y: q.y, spots: [q], have: 0, need: 1, done: false };
    }
    if (w.deep) { DEEP.cave(w, false, W.HC, N, W.HALF); DEEP.clear(w, null); }
    // The landing ship lies at the lake, the plane stands on its field and the portal in its frame, from the start: shut until the tasks are done.
    for (const k of ['raid', 'boat', 'plane']) W.undock(w, k); const still = (q, kind) => { const H = Object.assign({}, q, { kind, key: kind, t: 0, come: 5, down: false, shut: 0, wait: 0 }); if (kind !== 'gate') W.dock(w, H, kind, 'sealed'); return H; }, boat = w.quay ? still(w.quay, 'boat') : null, parked = w.exits.map((e) => e.ship ? still(e.ship, e.by) : null);
    const ride = arrive(boat); const Q = S.raid = { ride, tasks, map: null, bombs: [], job: Mi.id, phase: Mi.map ? 'map' : 'tasks', exit: null, hold: 0, need: HOLD, limit: TIME, left: TIME, won: null, why: '', alarm: 0, backs: BACKS, boat, parked, ways: [], t0: 0, plan: tasks.slice(), steps: tasks.length + FIRST, mapAt: null };

    // ---- the aliens: more of them where there is something to do, the rest at the other places
    const K = size(S.squad, Mi.id), posts = them.slice(0, K.posts), wave = them.slice(K.posts, K.posts + K.wave), eggs = them.slice(K.posts + K.wave, K.posts + K.wave + K.eggs), guard = them.slice(K.posts + K.wave + K.eggs, K.all - K.hunt), hunt = them.slice(K.all - K.hunt);
    const stand = (c, q, p) => { c.sleep = false; c.wake = null; c.x = q.x; c.z = q.z; c.y = (q.y == null ? w.height(q.x, q.z) : q.y) + .05; c.h = c.gait = rnd() * 6.283; c.state = 'live'; c.at = S.t; c.air = false; c.post = { x: q.x, z: q.z, p }; Object.assign(c.ai, { been: true, home: null, px: c.x, pz: c.z, pt: S.t, path: null, goal: '', know: -99 }); };
    // Squads of machines with a Crusher among them, and one big one at every place where there is something to do; down in Deep Station it is the machines' own ground. The Overlord comes for the way out.
    const DARK = Mi.at === 'deep', UNDER = ['breacher', 'breacher', 'strider', 'breacher', 'breacher', 'breacher'], MIX = DARK ? UNDER : ['breacher', 'breacher', 'breacher', 'strider', 'breacher', 'breacher', 'breacher', 'crusher'], busy = tasks.map((t) => t.p), rest = w.places.filter((p) => !busy.includes(p.id)), used = {}, lone = S.squad < 2 && Mi.at === 'deep', pack = lone ? 2 : CHASE.n[S.squad > 1 ? 1 : 0];
    /** The machines at the places where there is nothing to do walk from there to the next place and back, all of one place together. */
    const beats = {}; function patrol(c, p) { const B = beats[p.id] = beats[p.id] || (() => { const to = w.places.filter((q) => q !== p && hyp(q.x - p.x, q.z - p.z) < 900).sort((a, b) => hyp(a.x - p.x, a.z - p.z) - hyp(b.x - p.x, b.z - p.z))[0], A = spot(p, 4), E = to ? spot(to, 4) : spot(p, 4, [A], 22); return { pts: [A, E], k: 1, t: 0, who: [] }; })(); B.who.push(c); c.post.beat = B; }
    posts.forEach((c, i) => { const n = i % 9 < 8 && i < busy.length * (S.squad > 1 ? 6 : lone ? 3 : 4) ? busy.length : 0, p = n ? w.places.find((q) => q.id === busy[i % n]) : rest[(n ? 0 : busy.length < 3 ? i : i / 9 | 0) % rest.length], L = used[p.id] = used[p.id] || [], q = spot(p, 4, L, 22); const low = p.id === 'deep', clear = tasks.some((t) => t.k === 'clear' && t.p === p.id); h.cast(c, n && !lone && L.length === (S.squad > 1 ? 2 : 3) ? low ? 'strider' : 'crusher' : low ? UNDER[L.length % UNDER.length] : n || DARK ? MIX[(L.length + i) % MIX.length] : L.length % 3 ? 'breacher' : 'strider'); L.push(q); stand(c, q, p.id); if (low && !clear && L.length % 3 !== 2) { c.sleep = true; c.h = c.gait = Math.round(c.h / 1.5708) * 1.5708; } else if (!n && !DARK && !low) patrol(c, p); });
    wave.forEach((c, i) => { h.cast(c, i ? MIX[i % MIX.length] : 'overlord'); c.state = 'wait'; if (!i && S.squad < 2) c.max = c.hp = Math.round(c.hp * .55); }); guard.forEach((c) => { h.cast(c, 'breacher'); c.state = 'wait'; }); eggs.forEach((c) => { h.cast(c, 'egg'); c.state = 'wait'; }); hunt.forEach((c, i) => { h.cast(c, i % 4 === (DARK ? 3 : 1) ? 'strider' : 'breacher'); c.state = 'wait'; }); let egg1 = 0;
    for (const t of tasks) { if (t.k === 'clear') t.need = Math.max(1, posts.filter((c) => c.post.p === t.p).length); if (t.k === 'nest') t.spots.forEach((q, n) => { q.egg = eggs[egg1++]; stand(q.egg, q, t.p); }); if (t.k === 'boss') { const c = posts.find((q) => q.post.p === t.p); h.cast(c, 'overlord'); if (S.squad < 2) c.max = c.hp = Math.round(c.hp * .6); stand(c, t.spots[0], t.p); t.foe = c; } }
    for (const c of ours) { Object.assign(c.ai, { been: true, home: null }); c.armour = 60; c.kits = 3; if (!c.human) c.weapon = h.arm(any(['breaker', 'hammer', 'cutter', 'furnace', 'longhorn', 'tandem', 'warden', 'outlaws'])); }

    const live = (c) => c.state === 'live', near = (q, r) => ours.filter((c) => live(c) && !c.air && hyp(c.x - q.x, c.z - q.z) < r && Math.abs(c.y - q.y) < 6);
    /** Who is inside with it, on foot. With nobody of flesh and blood left, the others do it from the door, and take longer. */
    const inside1 = (q) => { const L = ours.filter((c) => live(c) && c.foot > 0 && hyp(c.x - q.x, c.z - q.z) < ARM && Math.abs(c.y - q.y) < 1.3); return L.length || ours.some((c) => c.human && live(c)) ? L : near(q.gate, 9).filter((c) => Math.abs(c.v) < 3); };
    /** Every alien within r of a place in trouble comes to look. */
    function alarm(x, z, r) { for (const c of them) if (live(c) && hyp(c.x - x, c.z - z) < r) { if (c.sleep && hyp(c.x - x, c.z - z) > ROUSE.noise) continue; c.ai.know = S.t; c.ai.kx = x; c.ai.kz = z; c.ai.think = Math.min(c.ai.think, .3); } }
    /** The charge is on and waits. */
    function light(q, who) { q.who = who.id; Q.bombs.push(q); }
    /** The squad is on its way out: the charges beep, faster and faster, and then one lorry after the other goes up with whoever is still beside it. */
    function blow() {
      if (!Q.bombs.length) return; for (let k = 0, at = 0; at < FUSE - .1; k++, at += k < 5 ? 1 : k < 9 ? .5 : .25) S.later.push([S.t + at, () => { for (const q of Q.bombs) if (!q.blown) say('raid', { k: 'beep', x: q.bx, z: q.bz }); }]);
      Q.bombs.forEach((q, n) => S.later.push([S.t + FUSE + n * NEXT, () => { const T = w.tankers[q.tank]; q.blown = true; say('raid', { k: 'boom', x: T.x, y: T.y, z: T.z, tank: q.tank }); alarm(T.x, T.z, 260); for (const c of S.cars) { if (c.state !== 'live' && c.state !== 'down' || c.team === SQUAD && !c.human) continue; const d = Math.max(0, hyp(c.x - T.x, c.z - T.z) - 4); if (d > BLAST || Math.abs(c.y - T.y) > 14) continue; const f = 1 - d / BLAST; h.hurt(c, FORCE * f * (c.team === SQUAD ? .6 : 1), q.who, 'shock'); if (c.state === 'live') h.shove(c, (c.x - T.x) / (d + 4) * 13 * f, (c.z - T.z) / (d + 4) * 13 * f, 5 * f); } }]));
    }
    /** Flat enough to put a table on. */
    const level = (x, z) => { const y = w.height(x, z); return [[3, 0], [-3, 0], [0, 3], [0, -3]].every(([a, b]) => Math.abs(w.height(x + a, z + b) - y) < .45); };
    /** The field map lies somewhere clear not far from where the squad came down, and something prowls round it. */
    function lay(c) {
      let b = null; for (let t = 0; t < 400 && !b; t++) { const a = rnd() * 6.283, d = MAP.near + rnd() * (MAP.far - MAP.near) * (t < 250 ? 1 : 1.8), x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; if (open(x, z, 4) && (t > 320 || level(x, z)) && W.path(w, c.x, c.z, x, z)) b = { x, z }; } if (!b) { const p = w.places.slice().sort((p, q) => hyp(p.x - c.x, p.z - c.z) - hyp(q.x - c.x, q.z - c.z))[0]; b = spot(p, 4); }
      Q.map = { x: b.x, z: b.z, y: w.height(b.x, b.z), ry: rnd() * 6.283, t: 0, on: false, done: false }; guard.forEach((c, n) => { for (let t = 0; t < 60; t++) { const a = n * 2.1 + rnd() * 2, d = 9 + rnd() * 14, x = b.x + Math.sin(a) * d, z = b.z + Math.cos(a) * d; if (!open(x, z, 2.5)) continue; stand(c, { x, z }, 'map'); break; } }); say('raid', { k: 'search', x: b.x, z: b.z });
    }
    /** Somebody has it: now they know what there is to do, and where. */
    function seek(dt) {
      if (!Q.map) { const c = ours.find((q) => q.human && live(q) && !q.air) || (ours.some((q) => q.human && q.state !== 'out') ? null : ours.find((q) => live(q) && !q.air)); if (c && !(Q.ride && Q.ride.phase !== 'leave' && Q.ride.phase !== 'gone' && !ours.some((q) => live(q) && S.t - (q.at || 0) > 6))) lay(c); return; }
      const m = Q.map, In = near(m, MAP.r).filter((c) => Math.abs(c.v) < 16); m.on = In.length > 0; m.t = m.on ? m.t + dt : 0; if (m.t < MAP.long) return; m.done = true; m.on = false; Q.mapAt = S.t; order(m); Q.phase = 'tasks'; In[0].objectives++; say('raid', { k: 'map', id: In[0].id, x: m.x, z: m.z }); for (const c of ours) c.ai.path = null;
    }
    /** The plan: the tasks one after the other, always the nearest one next, so that nobody crosses the valley twice. Step 1 is the map, the last one the way out. */
    function order(from) { let at = from; const left = tasks.filter((t) => !t.done), L = tasks.filter((t) => t.done); while (left.length) { left.sort((a, b) => hyp(a.x - at.x, a.z - at.z) - hyp(b.x - at.x, b.z - at.z)); at = left.shift(); L.push(at); } Q.plan = L; }
    const current = () => Q.plan.find((t) => !t.done) || null, step1 = (t) => Q.plan.indexOf(t) + FIRST;
    if (!Mi.map && !Mi.row) order(ride ? ride.H : { x: FROM[0], z: FROM[1] });
    function finish(t) { t.done = true; t.have = t.need; for (const c of ours) if (live(c)) c.objectives++; say('raid', { k: 'done', i: t.i }); if (tasks.every((q) => q.done)) { leaveNow(t); if (t.files) flee(); } }
    /** The files are out of their rack: the station counts down, and then it comes down on whoever is still in it. */
    function flee() {
      Q.flee = FLEE[S.squad > 1 ? 1 : 0] + (Q.fuse.done ? FUSE1.more : 0); Q.fuse.on = false; Q.blast = S.t + Q.flee; say('raid', { k: 'siren', s: Q.flee }); S.later.push([Q.blast, () => {
        const yard = DEEP.GATES[0].yard; Q.caved = true; DEEP.cave(w, true, W.HC, N, W.HALF); say('raid', { k: 'cave' }); let n = 0;
        for (const c of S.cars) { const body = c.state === 'live' || c.state === 'down'; if (!body || !sunk(c)) continue; if (c.team !== SQUAD) { h.hurt(c, 1e5, null, 'shock'); continue; } const out1 = [yard[0] + (n % 2 ? 3 : -3), yard[1] + (n >> 1) * 7]; n++; if (c.human) { c.guard = 0; h.hurt(c, 1e4, null, 'shock'); }      // the others were right behind the person and get out just in time
          Object.assign(c, { x: out1[0], z: out1[1], y: w.height(...out1) + .05, v: 0, vy: 0, air: false, h: 0, moved: null, deck: null }); if (c.husk) Object.assign(c.husk, { x: out1[0] + 3, z: out1[1], y: w.height(out1[0] + 3, out1[1]) }); if (c.ai) Object.assign(c.ai, { path: null, goal: '', px: c.x, pz: c.z, pt: S.t }); }
        for (const c of ours) if (c.husk && DEEP.within(c.husk.x, c.husk.y, c.husk.z)) Object.assign(c.husk, { x: yard[0], z: yard[1] + 14, y: w.height(yard[0], yard[1] + 14) });
      }]);
    }
    /** What is down there for whoever wants it: the fuse in the store (cut it before the files are taken and the station takes longer to blow) and the fuel drums. */
    if (Mi.at === 'deep') { const H = w.halls.find((q) => q.n === 'store'); Q.fuse = { x: H.end.x, z: H.end.z, y: H.end.y, ry: H.ry, gate: H.gate, t: 0, long: FUSE1.long, on: false, done: false }; }
    Q.drums = w.deep ? DEEP.THINGS.filter((q) => q[0] === 'barrels').map(([, x, z, a, b, top]) => ({ x, z, a, b, y: DEEP.F, top: DEEP.F + top + .15, blown: false })) : [];
    function deep1(dt) {
      if (Q.door == null) { const c = ours.find((o) => o.human && live(o) && sunk(o)); if (c) Q.door = hyp(c.x - DEEP.GATES[0].x, c.z - DEEP.GATES[0].z) < hyp(c.x - DEEP.GATES[1].x, c.z - DEEP.GATES[1].z) ? 0 : 1; }
      const q = Q.fuse; if (!q || q.done || Q.blast) return; const In = ours.filter((c) => c.human && live(c) && c.foot > 0 && hyp(c.x - q.x, c.z - q.z) < ARM && Math.abs(c.y - q.y) < 1.3); q.on = In.length > 0; q.t = q.on ? q.t + dt : Math.max(0, q.t - dt * .5); if (q.t < q.long) return; q.on = false; q.done = true; say('raid', { k: 'fuse', id: In[0].id, s: FUSE1.more });
    }
    /** A shot from one point to another: the drums it goes into, or -1. */
    function drumOn(x0, y0, z0, x1, y1, z1) { return Q.drums.findIndex((q) => { if (q.blown) return false; let a = 0, b = 1; for (const [p, e, lo, hi] of [[x0, x1, q.x - q.a, q.x + q.a], [y0, y1, q.y, q.top], [z0, z1, q.z - q.b, q.z + q.b]]) { const d = e - p; if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return false; continue; } const u = (lo - p) / d, v = (hi - p) / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } return a <= b; }); }
    /** They go up, with whoever is beside them; drums close by go with them. */
    function ignite(i, by) {
      const q = Q.drums[i]; if (!q || q.blown || S.over) return false; q.blown = true; DEEP.clear(w, q); say('raid', { k: 'drum', n: i, x: q.x, y: q.y, z: q.z }); alarm(q.x, q.z, 150);
      const off = (o) => hyp(Math.max(0, Math.abs(o.x - q.x) - q.a), Math.max(0, Math.abs(o.z - q.z) - q.b)); for (const c of S.cars) { const d = off(c); if (c.state !== 'live' && c.state !== 'down' || d > DRUM.r || Math.abs(c.y - q.y) > 6 || c.team === SQUAD && !c.human) continue; const f = 1 - d / DRUM.r; h.hurt(c, DRUM.n * f * (c.team === SQUAD ? .3 : 1), by, 'shock'); } return true;
    }
    /** A clear, even field far from (x, z) where the helicopter can come down, with room before its ramp, that a car can reach. */
    function field(x, z) {
      let far = null; for (let n = 0, ways = 0; n < 2600 && ways < 14; n++) {
        const a = rnd() * 6.283, d = AWAY[0] + rnd() * (AWAY[1] - AWAY[0]), X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (Math.abs(X) > W.HALF - 190 || Math.abs(Z) > W.HALF - 190 || !(w.height(X, Z) > 5) || !open(X, Z, 6) || boat && hyp(boat.x - X, boat.z - Z) < 200) continue;
        let lo = 1e9, hi = -1e9; for (let r = 0; r <= 20; r += 5) for (let k = 0; k < 12; k++) { const y = w.height(X + Math.sin(k * .5236) * r, Z + Math.cos(k * .5236) * r); lo = Math.min(lo, y); hi = Math.max(hi, y); } if (hi - lo > 1.5 || w.solids.some((s) => Math.abs(s.x - X) < 60 && Math.abs(s.z - Z) < 60 && W.dist(s, X, Z) < 17) || w.crates.some((c) => hyp(c.x - X, c.z - Z) < 22)) continue;
        const q = W.berth(w, X, Z); let ok = Math.abs(q.foot - q.y) < 1.1; for (let v = 0; ok && v < 27; v += 3) { const [u1, v1] = W.aboard(q, 0, -W.SHIP.b - W.SHIP.ramp - v); ok = Math.abs(w.height(u1, v1) - q.foot) < 1.6 + v * .12 && !w.solids.some((s) => Math.abs(s.x - u1) < 50 && Math.abs(s.z - v1) < 50 && W.dist(s, u1, v1) < 4); } if (!ok) continue;
        ways++; const [u2, v2] = W.aboard(q, 0, -W.SHIP.b - W.SHIP.ramp - 8); if (W.path(w, x, z, u2, v2)) { far = { i: w.exits.length + 1, x: X, z: Z, y: w.height(X, Z), r: 16, by: 'heli' }; break; }
      } return far || w.exits.filter((e) => e.by === 'heli').sort((p, q) => hyp(q.x - x, q.z - z) - hyp(p.x - x, p.z - z))[0];
    }
    /** All done: the way out opens, always far from where that was. Mostly a helicopter that comes down in some field, sometimes the plane or the portal, and the ship at the lake too when that is far enough. One takes whichever one likes. What is left of the aliens goes there, and a pack comes after the squad. */
    function leaveNow(t) {
      if (boat && boat.away) park(Q.ride); const lead = ours.find((c) => c.human && live(c)) || ours.find(live) || ours[0], far = (q) => Math.min(hyp(q.x - lead.x, q.z - lead.z), hyp(q.x - t.x, q.z - t.z)) >= AWAY[0];
      const fix = w.exits.filter((e) => e.ship && far(e)); Q.exit = fix.length && rnd() < .4 ? any(fix) : field(lead.x, lead.z); Q.phase = 'exit'; Q.hold = 0; Q.left = TIME - (S.t - Q.t0); if (Q.left < GRACE) { Q.t0 += GRACE - Q.left; Q.left = GRACE; }
      const e = Q.exit; Q.ship = parked[w.exits.indexOf(e)] || Object.assign(W.berth(w, e.x, e.z), { kind: 'heli', key: 'raid', t: 0, come: COME, down: false, shut: 0, wait: 0 }); Q.ship.exit = e; Q.need = holdOf(Q.ship); Q.ways = [Q.ship]; if (boat && far(boat)) { boat.exit = { i: w.exits.length, x: boat.x, z: boat.z, y: boat.y, r: boat.r }; Q.ways.push(boat); }
      alarm(lead.x, lead.z, 260); Q.chase = 0;
      const at = []; for (const c of wave) { const e = Q.ways[wave.indexOf(c) % Q.ways.length]; let b = null; for (let t = 0; t < 120 && !b; t++) { const a = rnd() * 6.283, d = 70 + rnd() * 120, x = e.x + Math.sin(a) * d, z = e.z + Math.cos(a) * d; if (open(x, z, 4) && at.every((o) => hyp(o.x - x, o.z - z) > 14) && ours.every((o) => !live(o) || hyp(o.x - x, o.z - z) > 90)) b = { x, z }; } if (!b) continue; at.push(b); stand(c, b, 'exit'); } say('raid', { k: 'exit', i: e.i }); blow();
    }
    // ---- those that come after the squad: n of them appear out of its sight and know where it is for as long as it lasts
    /** Where one of them comes from: a clear spot round c, behind the way c looks. */
    function behind(c, near1, far1) { if (sunk(c)) return hidden(c); for (let t = 0; t < 50; t++) { const a = c.h + Math.PI + (rnd() - .5) * (t < 30 ? 1.9 : 3), d = near1 + rnd() * (far1 - near1), x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; if (open(x, z, 2.5) && ours.every((o) => !live(o) || hyp(o.x - x, o.z - z) > near1 * .8)) return { x, z }; } return null; }
    /** (Alone, never out of the one by which one came in: the way back stays clear.) Down in the station they come out of the tunnels, or from the far end of the hall: never close to somebody, and where nobody looks if there is such a place. */
    function hidden(c) { const L = []; for (let t = 0; t < 40; t++) { const u = rnd(), g = lone && Q.door != null ? Q.door === 1 : rnd() < .5, e = (rnd() - .5) * 9, q = t < 24 ? g ? { x: 16 + e, z: -828 + u * 84 } : { x: 100 + u * 54, z: -880 + e } : { x: DEEP.HALL.x0 + u * 128, z: DEEP.HALL.z0 + rnd() * 96 }; if (t > 23 && !below(q.x, q.z, 2.5)) continue; q.y = W.floor(w, q.x, q.z, 8).y; const d = Math.min(...ours.filter(live).map((o) => hyp(o.x - q.x, o.z - q.z))); if (d < 42) continue; if (W.blocked(w, c.x, c.y + 1.4, c.z, q.x, q.y + 1.5, q.z)) return q; L.push(q); } return L[0] || null; }
    const prey = (c) => ours.filter((o) => live(o) && !o.through).sort((a, b) => hyp(a.x - c.x, a.z - c.z) - hyp(b.x - c.x, b.z - c.z))[0] || null;
    function send(n, c) { for (const q of hunt) { if (!n) return; if (q.state !== 'wait' && !(q.state === 'out' && S.t - q.out > 8)) continue; const at = behind(c, CHASE.near, CHASE.far); if (!at) return; const k = q.alien; h.cast(q, k); q.hits = {}; q.last = null; q.scored = false; stand(q, at, 'hunt'); q.moved1 = S.t; n--; } }
    /** keep: they also catch up when they have been shaken off. */
    function pursue(keep) {
      for (const q of hunt) { if (!live(q)) continue; const o = prey(q); if (!o) return; q.ai.know = S.t; q.ai.kx = o.x; q.ai.kz = o.z; q.post.x = o.x; q.post.z = o.z; if (!keep || hyp(o.x - q.x, o.z - q.z) < CHASE.lost || S.t - q.moved1 < 5) continue; const at = behind(o, CHASE.near, CHASE.far); if (at) { q.moved1 = S.t; q.x = at.x; q.z = at.z; q.y = (at.y == null ? w.height(at.x, at.z) : at.y) + .05; q.ai.path = null; q.ai.px = q.x; q.ai.pz = q.z; } }
    }
    // ---- the way in: the carrier of the other matches, a helicopter, or the landing ship that stops in the shallow water off the beach
    /** Which one it is, drawn apart from everything else (h.drop says it outright). The whole squad is set down together in one place; only the carrier (null), which has to be asked for, lets everybody jump where they like. */
    function arrive(boat) {
      const rd = W.dice(((h.seed >>> 0) ^ 0x1f83d9ab) || 1), kind = h.drop || ['heli', 'heli', 'ship'][rd() * 3 | 0]; W.undock(w, 'drop'); if (kind === 'truck' || !w.landing) return null;
      const H = kind === 'ship' ? Object.assign({}, w.landing) : (() => { const [x, z] = w.fields[rd() * w.fields.length | 0]; return Object.assign(W.berth(w, x, z), { kind: 'heli' }); })(); H.key = 'drop';
      const R = { kind, H, t: 0, come: ours.some((c) => c.human) ? TRIP : kind === 'ship' ? SAIL : FLY, phase: 'come', w: 0, ramp: 0, x: 0, y: 0, z: 0, ry: H.ry, tip: 0, roll: 0, v: 0, boat }; S.truck.gone = true; if (kind === 'ship' && boat) { W.undock(w, 'boat'); boat.away = true; }
      // The person gets the place at the ramp; the others stand behind and beside them, in the order in which they drive out.
      const seats = [2, 3, 1, 0]; ours.slice().sort((a, b) => (b.human ? 1 : 0) - (a.human ? 1 : 0) || a.i - b.i).forEach((c, n) => { c.place0 = W.SHIP.seats[seats[n % 4]]; c.turn = n; }); pose(R, 0); for (const c of ours) sit(R, c); return R;
    }
    /** Where it is, k of the way in (0 to 1). The ship glides to a stop; the helicopter comes in low and lifts its nose. */
    function pose(R, k) {
      const H = R.H, l = 1 - k; let v, y = 0; R.ry = H.ry; if (R.kind === 'ship') { v = WAY * l ** 1.7; R.v = 1.7 * WAY * l ** .7 / R.come; const on = Math.min(1, R.v / 6); y = Math.sin(R.w * 1.1) * .14 * on; R.tip = (Math.sin(R.w * .9) * .014 + .012) * on; R.roll = Math.sin(R.w * .7) * .016 * on; }
      else { const e = Math.min(1, l * 1.35); v = -430 * l ** 1.7; R.v = 1.7 * 430 * l ** .7 / R.come; y = 80 * e * e * (3 - 2 * e) * (1 - k * .25); R.tip = .1 * Math.min(1, l * 2.2) - .13 * (k > .55 && k < 1 ? Math.sin((k - .55) / .45 * Math.PI) : 0); R.roll = .05 * Math.sin(k * 7) * l; }
      R.x = H.x + H.s * v; R.z = H.z + H.c * v; R.y = H.y + y;
    }
    /** In its place in the hold, nose to the ramp. */
    function sit(R, c) { if (c.deck) return afoot(R, c); const [u, v] = c.place0; [c.x, c.z] = W.aboard({ x: R.x, z: R.z, s: Math.sin(R.ry), c: Math.cos(R.ry) }, u, v); c.y = R.y + W.SHIP.f; c.h = R.ry + Math.PI; c.v = 0; c.air = false; }
    /** Out of the car on the way in, on the deck of the hold: deck is where (u, v as in SHIP, y over the floor, h in the world). It rides along with the transport. */
    function afoot(R, c) { const D = c.deck; [c.x, c.z] = W.aboard({ x: R.x, z: R.z, s: Math.sin(R.ry), c: Math.cos(R.ry) }, D.u, D.v); c.y = R.y + W.SHIP.f + D.y; c.h = D.h; c.air = D.y > .02; }
    const riding = (c) => !!c && !!Q.ride && c.human && c.state === 'truck' && (Q.ride.phase === 'come' || Q.ride.phase === 'open') && !S.over;
    /** What one runs into in the hold: [u, v, half the width, half the length]. The cars where they stand, and the lockers along both walls before the ramp. */
    const LOCK = W.SHIP.lock, things = () => [...ours.filter((c) => c.place0 && c.state === 'truck').map((c) => [...c.place0, ...h.sizeOf(c.car)]), ...[-1, 1].map((s) => [s * LOCK.u, LOCK.v, LOCK.a, LOCK.b])];
    /** The nearest free spot to (u, v) on the deck. */
    function room(u, v) {
      const B = things(), a = W.SHIP.a - .3, b = W.SHIP.b - .45, lim = (x, m) => Math.max(-m, Math.min(m, x)); for (let n = 0; n < 4; n++) { u = lim(u, a); v = lim(v, b); let hit = false; for (const [x, z, p, q] of B) { const du = u - x, dv = v - z, eu = p + SLIM - Math.abs(du), ev = q + SLIM - Math.abs(dv); if (eu <= 1e-6 || ev <= 1e-6) continue; hit = true; if (eu < ev) u += du < 0 ? -eu : eu; else v += dv < 0 ? -ev : ev; } if (!hit) break; } return [u, v];
    }
    const fits = (u, v) => { const [a, b] = room(u, v); return hyp(a - u, b - v) < .01; };
    /** Out of the car into the hold: to the gangway if there is room, or else in front of the bonnet, towards the ramp. */
    function step(c) {
      if (!riding(c) || c.deck) return false; const [u, v] = c.place0, [a, b] = h.sizeOf(c.car), g = SLIM + .03, s = u < 0 ? 1 : -1, at = [[u + s * (a + g), v - .3], [u - s * (a + g), v - .3], [u, v - b - g], [u, v + b + g]].find((p) => fits(...p)) || room(u, v - b - g); c.deck = { u: at[0], v: at[1], y: 0, h: Q.ride.ry + Math.PI }; afoot(Q.ride, c); say('raid', { k: 'step', id: c.id }); return true;
    }
    /** Where somebody on the deck wants to be; gives back where they are. */
    function walk(c, u, v, y, to, speed) { if (!riding(c) || !c.deck || ![u, v, y, to].every(Number.isFinite)) return null; const D = c.deck; [D.u, D.v] = room(u, v); D.y = Math.max(0, Math.min(1.6, y)); D.h = to; afoot(Q.ride, c); c.v = speed || 0; return D; }
    const byCar = (c) => { if (!c.deck) return false; const [u, v] = c.place0, [a, b] = h.sizeOf(c.car); return hyp(Math.max(0, Math.abs(c.deck.u - u) - a), Math.max(0, Math.abs(c.deck.v - v) - b)) < REACH; };
    function seated(c) { if (!riding(c) || !byCar(c)) return false; c.deck = null; c.v = 0; sit(Q.ride, c); say('raid', { k: 'seat', id: c.id }); return true; }
    /** Everybody is ready: the rest of the way goes faster. */
    function hurry(c) { if (!riding(c) || Q.ride.phase !== 'come' || Q.ride.fast) return false; Q.ride.fast = true; return true; }
    /** Seconds after the last one is off: where the ship is on its way round to the landing stage, where it waits for the way out. */
    function round(R) {
      const A = R.H, B = boat, u = R.t, off = (q, d) => [q.x + q.s * d, q.z + q.c * d]; if (u < BACK) { const d = 62 * (u / BACK) ** 1.6; [R.x, R.z] = off(A, d); R.v = 62 * 1.6 * (u / BACK) ** .6 / BACK; R.ry = A.ry; return false; }
      const k = Math.min(1, (u - BACK) / ROUND), e = k * k * (3 - 2 * k), P = [off(A, 62), off(A, 105), off(B, 85), off(B, 0)], m = 1 - e, f = [m * m * m, 3 * m * m * e, 3 * m * e * e, e * e * e], x = P.reduce((s, p, i) => s + p[0] * f[i], 0), z = P.reduce((s, p, i) => s + p[1] * f[i], 0); R.v = 6 * Math.sin(Math.PI * k);
      const d = Math.atan2(Math.sin(B.ry - A.ry), Math.cos(B.ry - A.ry)); R.ry = A.ry + d * e; R.x = x; R.z = z; return k >= 1;
    }
    function park(R) { boat.away = false; W.dock(w, boat, 'boat', 'sealed'); R.phase = 'gone'; }
    function rideTick(dt) {
      const R = Q.ride, H = R.H; if (R.phase === 'gone') return; R.w += dt; R.t += dt * (R.phase === 'come' && R.fast ? HASTE : 1); if (R.phase === 'come') {
        const k = Math.min(1, R.t / R.come); pose(R, k); if (!R.called && R.come > SAIL && R.come - R.t <= CALL) { R.called = true; say('raid', { k: 'point', by: R.kind }); } for (const c of ours) if (c.state === 'truck') sit(R, c); if (k < 1) return; R.phase = 'open'; R.t = 0; if (R.come > SAIL) Q.t0 = S.t; W.dock(w, H, 'drop'); say('raid', { k: 'ramp', x: H.x, z: H.z, by: R.kind }); return;
      }
      if (R.phase === 'open') {
        R.ramp = Math.min(1, R.t / DOWN); for (const c of ours) if (c.state === 'truck') sit(R, c); if (R.ramp < 1) return;
        for (const c of ours) if (c.state === 'truck') { c.state = 'live'; c.at = S.t; c.aim = null; c.moved = S.t; c.vy = 0; c.ai.px = c.x; c.ai.pz = c.z; c.ai.pt = S.t; if (!c.human) c.off = { t: 0 }; if (c.deck) { const [u, v] = c.place0, [X, Z] = W.aboard(H, u, v); c.deck = null; c.foot = h.foot; c.husk = { x: X, y: H.y + W.SHIP.f, z: Z, h: H.ry + Math.PI, car: c.car }; c.y = W.floor(w, c.x, c.z, c.y + .6).y; } say('raid', { k: 'out', id: c.id }); }
        // It waits until nobody is left in the hold, on the ramp or right before it, and for a car that still stands there. Nobody comes for that one: then the crew rolls it ashore.
        const aboard1 = (q) => { const [u, v] = W.within(H, q.x, q.z); return Math.abs(u) < 7 && v > -W.SHIP.b - W.SHIP.ramp - 7 && v < W.SHIP.b + 3; }, left = ours.filter((c) => c.husk && aboard1(c.husk)); if (left.length && R.t > DOWN + EMPTY) left.forEach((c, n) => { const [x, z] = W.aboard(H, (n % 2 ? 1 : -1) * 2.6, -W.SHIP.b - W.SHIP.ramp - (H.wet ? H.wet + 12 : 12) - (n >> 1) * 7); Object.assign(c.husk, { x, z, y: W.floor(w, x, z, H.y + 2).y }); });
        if (R.t > DOWN + 5 && !left.length && !S.cars.some((c) => (live(c) || c.state === 'down') && aboard1(c))) { R.phase = 'leave'; R.t = 0; W.undock(w, 'drop'); say('raid', { k: 'away', x: H.x, z: H.z, by: R.kind }); } return;
      }
      R.ramp = Math.max(0, R.ramp - dt / DOWN); if (R.kind === 'ship') { if (R.t > 1.6) { const was = R.t; R.t = was - 1.6; const there = round(R); R.t = was; R.y = H.y + Math.sin(S.t * 1.1) * .08; R.roll = Math.sin(S.t * .7) * .012; if (there) park(R); } return; }
      const u = Math.max(0, R.t - 1.4), g = Math.max(0, R.t - 3.4); R.y = H.y + (u < 5 ? .85 * u * u : 21 + (u - 5) * 8.5); const v = 1.5 * g * g; R.x = H.x + H.s * v; R.z = H.z + H.c * v; R.tip = .16 * Math.min(1, g / 2); R.roll = -.05 * Math.min(1, g / 3); if (R.t > 20) R.phase = 'gone';
    }
    /** One of the others drives out of the hold by themselves: down the ramp one behind the other, and through the water, which slows them like anybody. On dry land the ordinary driver takes over. */
    function ashore(c, dt) {
      const H = Q.ride.H, SH = W.SHIP, O = c.off, lane = c.turn ? 1.65 : -1.65, out = -SH.b - SH.ramp, end = out - (H.wet ? H.wet + 14 : 12) - (3 - c.turn) * 7, [u, v] = W.within(H, c.x, c.z); O.t += dt; if (v < end || O.t > 40) { c.off = null; c.ai.px = c.x; c.ai.pz = c.z; c.ai.pt = S.t; c.ai.path = null; if (O.t > 40) h.free(c); return; }
      const block = S.cars.some((o) => { if (o === c || o.state !== 'live' && o.state !== 'down') return false; const q = o.husk && o.foot > 0 ? o.husk : o; if (q !== o) { const [a, b] = W.within(H, o.x, o.z); if (b < v && v - b < 5 && Math.abs(a - (v > out ? lane : u)) < 1.7) return true; } const [a, b] = W.within(H, q.x, q.z); return b < v && v - b < 6.4 && Math.abs(a - (v > out ? lane : u)) < 2.2; }), d = WADE.depth(w.height(c.x, c.z), c.y), want = block || O.t < .5 + c.turn * .35 ? 0 : v > out ? 5.5 : 12;
      c.v = WADE.slow(c.v + Math.max(-12 * dt, Math.min((want - c.v), 6.5 * WADE.hold(d) * dt)), d, dt); const s = Math.max(0, c.v) * dt, gx = v > out ? lane : lane * 2.4, du = Math.max(-.45 * s, Math.min(.45 * s, (gx - u) * .2)), dv = -Math.sqrt(Math.max(0, s * s - du * du)); [c.x, c.z] = W.aboard(H, u + du, v + dv);
      c.y = W.floor(w, c.x, c.z, c.y + .6).y; c.vy = 0; c.air = false; if (s > .001) { const to = H.ry + Math.atan2(du, dv), a = Math.atan2(Math.sin(to - c.h), Math.cos(to - c.h)); c.h += a * Math.min(1, dt * 4); }
    }
    /** Seconds from the last one aboard until it leaves. A portal only waits for who is close. */
    const holdOf = (H) => H.kind === 'gate' ? 1.6 : HOLD;
    /** In the hold, wheels or feet on its floor; or gone through the portal. */
    const inHold = (c) => { const H = Q.ship; if (H.kind === 'gate') return !!c.through; const [u, v] = W.within(H, c.x, c.z); return Math.abs(u) < W.SHIP.a && Math.abs(v) < W.SHIP.b - .4 && c.y > H.y + W.SHIP.f - .5 && c.y < H.y + W.SHIP.f + 3; };
    /** Down it is. Whoever stood right under it is pushed out to the side. */
    function land(H) {
      H.down = true; if (H.kind === 'gate') return say('raid', { k: 'down', x: H.x, z: H.z, by: H.kind }); for (const c of S.cars) { if (!live(c) && c.state !== 'down') continue; const [u, v] = W.within(H, c.x, c.z); if (Math.abs(u) > 7.4 || v < -W.SHIP.b - W.SHIP.ramp - 2.4 || v > W.SHIP.b + W.SHIP.nose + 2.4) continue; const [x, z] = W.aboard(H, (u < 0 ? -1 : 1) * 8.6, v); c.x = x; c.z = z; c.y = W.floor(w, x, z, H.y + 3).y + .05; c.v = 0; } W.undock(w, H.key); W.dock(w, H, H.key); say('raid', { k: 'down', x: H.x, z: H.z, by: H.kind });
    }
    /** Who crosses the plane of the portal between its columns is out of this valley: nobody sees or hurts them any more. */
    function pass(c) {
      const H = Q.ship, [u, v] = W.within(H, c.x, c.z), was = c.pv; c.pv = v; if (was == null || was * v > 0 || Math.abs(was - v) > 14 || Math.abs(u) > 5.2 || Math.abs(c.y - H.y) > 7) return;
      c.through = c.flown = true; c.v = 0; c.safe = c.guard = 1e9; c.ai.path = null; say('raid', { k: 'through', id: c.id, x: H.x, z: H.z });
    }
    /** The others follow the person through it, one behind the other. */
    function follow(c, dt, need) {
      const H = Q.ship; if (c.through || c.foot > 0 || need[0] && need[0].human && !need[0].through) return; const [u, v] = W.within(H, c.x, c.z); if (!c.queue && (hyp(u, v + 8) > 24 || !sees(H, c, -8))) return; c.queue = true;
      if (ours.some((o) => { if (o === c || !live(o) || o.through) return false; const [a, b] = W.within(H, o.x, o.z); return o.queue && hyp(a, b) < hyp(u, v) && hyp(a - u, b - v) < 6; })) { c.v = 0; return; }
      if (v < -7) c.lined = false; const gz = c.lined || Math.abs(u) < 1.5 && v > -9 ? 3 : -8; if (gz === 3) c.lined = true; const du = -u, dv = gz - v, d = hyp(du, dv) || 1, st = Math.min(d, dt * 9), to = H.ry + Math.atan2(du, dv), a = Math.atan2(Math.sin(to - c.h), Math.cos(to - c.h)); [c.x, c.z] = W.aboard(H, u + du / d * st, v + dv / d * st); c.y = W.floor(w, c.x, c.z, c.y + 1).y; c.v = 0; c.h += a * Math.min(1, dt * 5);
    }
    /** The others drive in one after the other: to the foot of the ramp, up, and into a place nobody stands in. */
    /** Whether nothing stands on the straight line from a car to a spot of the transport. Only then does it join the queue; until then it drives there by road sense like anywhere else. */
    function sees(H, c, v) { const [X, Z] = W.aboard(H, 0, v), d = hyp(X - c.x, Z - c.z), n = Math.ceil(d / 1.5), near = w.solids.filter((s) => !s.ship && s.top > c.y + .5 && hyp(s.x - c.x, s.z - c.z) < d + 12); for (let k = 1; k <= n; k++) { const x = c.x + (X - c.x) * k / n, z = c.z + (Z - c.z) * k / n; if (near.some((s) => W.dist(s, x, z) < 1.25)) return false; } return true; }
    function board(c, dt, need) {
      const H = Q.ship, SH = W.SHIP, [u, v] = W.within(H, c.x, c.z), foot = -SH.b - SH.ramp - 5; if (c.behind || H.shut && !inHold(c)) return; const come = need[0] && (!need[0].human || hyp(need[0].x - H.x, need[0].z - H.z) < 90);
            // On foot they do not come along; close to the ramp they stop and wait for their turn, the nearest one first. Which place it is is settled at the foot of the ramp, so that nobody has to get past anybody.
      const on = v > -SH.b - SH.ramp && Math.abs(u) < SH.a && v < SH.b && c.y > W.floor(w, c.x, c.z, H.y + 3).y - .6, gap = (o) => { const [a, b] = W.within(H, o.x, o.z); return hyp(a, b - foot); }, seat = () => { const i = [0, 1, 2, 3].find((n) => { const [x, z] = W.aboard(H, ...SH.seats[n]); return !S.cars.some((o) => o !== c && live(o) && (o.berth === n || hyp(o.x - x, o.z - z) < 3)); }); c.berth = i == null ? null : i; };
      if (c.foot > 0) { c.queue = false; return; } if (!c.queue) { if (!on && (!come || v > foot + 9 || gap(c) > 22 || !sees(H, c, foot))) return; c.queue = true; c.lined = on; c.berth = null; }
      if (!c.lined && ours.some((o) => o !== c && live(o) && o.queue && !o.seated && (o.lined ? W.within(H, o.x, o.z)[1] < -SH.b : gap(o) < gap(c) || gap(o) === gap(c) && o.i < c.i))) { c.v = 0; return; }
      if (c.lined && !c.seated) { if (c.berth != null) { const [x, z] = W.aboard(H, ...SH.seats[c.berth]); if (ours.some((o) => o !== c && live(o) && o.berth !== c.berth && hyp(o.x - x, o.z - z) < 3)) c.berth = null; } if (c.berth == null) seat(); if (c.berth == null) { c.v = 0; return; } }
      const [tu, tv] = SH.seats[c.berth || 0]; if (c.seated && !H.shut) { const [x, z] = W.aboard(H, tu, tv); if (S.cars.some((o) => o.human && live(o) && hyp(o.x - x, o.z - z) < 2.9)) { c.seated = false; c.berth = null; return; } } c.v = 0; c.w = 0; c.vy = 0; if (c.seated) { [c.x, c.z] = W.aboard(H, tu, tv); c.y = H.y + SH.f; c.h = H.ry; return; }
      // no two things in one spot: it waits while somebody is close ahead
      let gx = tu, gz = tv; if (!c.lined) { gx = 0; gz = foot; if (hyp(u, v - foot) < .6) c.lined = true; } else if (v < -SH.b + 1) { gx = 0; gz = -SH.b + 1.2; } else if (Math.abs(tu - u) > .2 && v < tv - 2) gz = v + 1.7; const du = gx - u, dv = gz - v, d = hyp(du, dv) || 1; if (c.lined && ours.some((o) => { if (o === c || !live(o)) return false; const [a, b] = W.within(H, o.x, o.z); return !o.seated && b > v && b - v < 6 && Math.abs(a - u) < 2.3; })) return;
      const st = Math.min(d, dt * (c.lined ? 7 : 5)), nu = u + du / d * st, nv = v + dv / d * st; [c.x, c.z] = W.aboard(H, nu, nv); c.y = W.floor(w, c.x, c.z, c.y + 1).y; const to = H.ry + (c.lined ? Math.atan2(du, dv) * Math.min(1, d / 6) : 0), a = Math.atan2(Math.sin(to - c.h), Math.cos(to - c.h)); c.h += a * Math.min(1, dt * 5); if (c.lined && gz === tv && d < .25) c.seated = true;
    }
    /** Which of the two it is to be: the one the person is nearer to. Nothing changes any more once they are in the hold. */
    function choose() {
      const m = ours.find((c) => c.human && live(c)); if (!m || m.through || Q.in || Q.ways.length < 2 || Q.ship.shut) return; const far = (H) => hyp(H.x - m.x, H.z - m.z), to = Q.ways.reduce((a, b) => far(b) < far(a) ? b : a); if (to === Q.ship || far(Q.ship) - far(to) < 30) return;
      Q.ship = to; Q.exit = to.exit; Q.hold = 0; Q.need = holdOf(to); for (const c of ours) { c.pv = null; c.queue = c.lined = c.seated = c.behind = false; c.berth = null; if (!c.human) { c.ai.path = null; c.ai.think = 0; } }
    }
    function end(won, why) { if (S.over) return; Q.won = won; Q.why = why; S.over = true; S.winner = won ? SQUAD : null; for (const c of ours) c.place = won ? 1 : 2; say('end', { team: S.winner, why }); }

    function tick(dt) {
      if (S.over) return; const was = Q.left; if (Q.ride && Q.ride.phase === 'come' && Q.ride.come > SAIL) Q.t0 = S.t; Q.left = Math.max(0, TIME - (S.t - Q.t0)); if (was > WARN && Q.left <= WARN) say('raid', { k: 'warn' }); if (!Q.left) return end(false, 'time'); if (Q.ride) rideTick(dt); if (w.deep) deep1(dt);
      if (Q.phase === 'map') seek(dt); else if (Q.phase === 'tasks') { for (const t of tasks) {
        if (t.done || t.after != null && !tasks[t.after].done) continue;
        if (t.k === 'power') { const q = t.spots[0], In = near(q, 6.5).filter((c) => Math.abs(c.v) < 3); q.on = In.length > 0; if (!q.on) { q.t = Math.max(0, q.t - dt * .5); continue; } if (!t.rung) { t.rung = true; alarm(q.x, q.z, 150); } q.t += dt; if (q.t < START) continue; q.on = false; q.done = true; Q.power = S.t; alarm(q.x, q.z, 330); say('raid', { k: 'power', i: t.i, id: In[0].id }); finish(t); send(pack, In[0]); continue; }
        if (t.k === 'clear') { t.have = t.need - posts.filter((c) => c.post.p === t.p && live(c)).length; if (t.have >= t.need) finish(t); else { const c = posts.find((q) => q.post.p === t.p && live(q)); t.x = c.x; t.z = c.z; t.y = c.y; } }
        else if (t.k === 'nest') { for (const q of t.spots) if (!q.done && q.egg.state === 'out') { q.done = true; t.have++; alarm(q.x, q.z, 200); say('raid', { k: 'nest', i: t.i, n: t.have, of: t.need }); } const o = t.spots.find((e) => !e.done); if (!o) finish(t); else { t.x = o.x; t.z = o.z; t.y = o.y; } }
        else if (t.k === 'boss') { const c = t.foe; if (c.state === 'out') { finish(t); continue; } t.x = c.x; t.z = c.z; t.y = c.y; }
        else if (t.k === 'hold') {
          const In = near(t.spots[0], STAND.r), two = S.squad > 1 ? 1 : 0; t.on = In.length > 0; if (t.on && !t.rung) { t.rung = true; say('raid', { k: 'hold1', i: t.i }); } if (t.rung && (t.next = (t.next || 0) - dt) <= 0) { t.next = STAND.rest[two]; const c = In[0] || prey(t); if (c) send(STAND.n[two], c); alarm(t.x, t.z, 200); } if (t.rung) pursue(false);
          if (t.on) { t.have = Math.min(t.need, t.have + dt); if (t.have >= t.need) finish(t); }
        }
        else if (t.k === 'data') { const In = near(t.spots[0], 13); t.on = In.length > 0; if (t.on) { if (!t.rung) { t.rung = true; say('raid', { k: 'data', i: t.i }); } if ((t.ring = (t.ring || 0) - dt) <= 0) { t.ring = 6; alarm(t.x, t.z, 330); } t.have = Math.min(t.need, t.have + dt); if (t.have >= t.need) finish(t); } }
        else if (t.k === 'rescue' || t.k === 'search') { for (const q of t.spots) { if (q.done) continue; const In = inside1(q); q.on = In.length > 0; if (!q.on) { q.t = Math.max(0, q.t - dt * .5); continue; } q.t += dt * (In[0].foot > 0 ? 1 : .3); if (q.t < q.long) break; q.on = false; q.done = true; q.at = S.t; t.have++; if (t.have === 1) alarm(q.gate.x, q.gate.z, 170); say('raid', { k: t.k === 'rescue' ? 'freed' : 'intel', i: t.i, n: t.have, of: t.need, id: In[0].id }); if (t.have >= t.need) finish(t); else { const o = t.spots.find((e) => !e.done); t.x = o.x; t.z = o.z; t.y = o.y; } break; } }
        else for (const q of t.spots) { if (q.done) continue; const In = near(q, !ours.some((c) => c.human && live(c)) ? 11 : t.k === 'cases' || t.k === 'samples' ? 5.5 : 4.6);      // (drivers without a person cannot get as close to a lorry)
          q.on = false; if (!In.length) { q.t = 0; continue; } if (t.k === 'samples') { if (!In.some((c) => Math.abs(c.v) < 4)) continue; q.on = true; q.t += dt; if (q.t < TAKE) continue; q.on = false; alarm(q.x, q.z, 140); } if (t.k === 'charges') { if (!In.some((c) => Math.abs(c.v) < 3)) { q.t = Math.max(0, q.t - dt); continue; } q.on = true; q.t += dt; if (q.t < PLANT) continue; light(q, In[0]); } q.done = true; t.have++; say('raid', { k: t.k === 'cases' ? 'case' : t.k === 'samples' ? 'sample' : 'charge', i: t.i, n: t.have, of: t.need, id: In[0].id }); const next = t.spots.find((o) => !o.done); if (next) { t.x = next.x; t.z = next.z; t.y = next.y; } if (t.have >= t.need) { finish(t); break; } }
      } } else {
        if (!Q.in && (Q.chase -= dt) <= 0) { const c = ours.find((o) => o.human && live(o) && !o.through) || prey(Q.exit); if (c && hunt.filter(live).length < pack) send(Q.sent ? 1 : pack, c); Q.sent = true; Q.chase = CHASE.again; } pursue(true);
        // It comes down by itself and waits. When everybody of flesh and blood is in the hold it goes: the others get some seconds more, then the ramp closes.
        for (const q of Q.ways) { q.t += dt; if (!q.down && q.t >= q.come) land(q); } choose(); const e = Q.exit, H = Q.ship; if (!H.down) return; const L = ours.filter(live), men = L.filter((c) => c.human), need = men.length ? men : L; const gate = H.kind === 'gate', full = holdOf(H), slow = gate ? .8 : SHUT; if (gate) for (const c of L) { if (!c.human) follow(c, dt, need); if (!c.through) pass(c); else { c.v = 0; [c.x, c.z] = W.aboard(H, 0, .5); } } else for (const c of L) if (!c.human) board(c, dt, need);
        const In = men.length ? men.every(inHold) : L.length > 0 && L.filter(inHold).length * 2 >= L.length; if (In && !Q.in) { alarm(e.x, e.z, 420); say('raid', { k: 'hold' }); } Q.in = In; if (!In && !H.shut) { Q.hold = Math.max(0, Q.hold - dt); H.wait = 0; return; }
        const late = L.some((c) => !inHold(c) && hyp(c.x - H.x, c.z - H.z) < 130); H.wait += dt; if ((late && H.wait < SLOW || H.wait < SLOW * 2 && L.some((c) => c.lined && !inHold(c))) && Q.hold >= full - slow - .05 && !H.shut) return; Q.hold += dt; if (Q.hold >= full - slow) { if (!H.shut) { if (!gate) W.dock(w, H, H.key, true); say('raid', { k: 'shut', x: H.x, z: H.z }); for (const c of L) if (!inHold(c)) c.behind = true; } H.shut = Math.min(1, H.shut + dt / slow); } if (Q.hold >= full) { Q.aboard = ours.filter((c) => live(c) && inHold(c)).map((c) => c.id); end(true, 'out'); }
      }
    }
    /** A machine that is switched off: it comes on when somebody gets too close, drives past it fast, shoots at it or near it, and by and by when the power is back. */
    function rouse(c) {
      const A = c.ai, near = ours.some((o) => live(o) && !o.through && Math.abs(o.y - c.y) < 4 && hyp(o.x - c.x, o.z - c.z) < (o.foot > 0 ? o.low ? ROUSE.low : ROUSE.foot : Math.abs(o.v) > 9 ? ROUSE.fast : ROUSE.slow)); if (Q.power && c.wake == null) c.wake = S.t + 2 + rnd() * ROUSE.power;
      if (!near && S.t - c.hurtT > 1.5 && S.t - A.know > 1 && !(c.wake != null && c.wake < S.t)) return false; c.sleep = false; c.wait = ROUSE.up; A.know = S.t; if (A.kx == null) { A.kx = c.x; A.kz = c.z; } say('beast', { id: c.id, k: 'wake' }); return true;
    }
    /** On patrol: the next end of the way when the first of them is there. */
    function march(c) { const B = c.post.beat, L = B.who.filter(live), q = B.pts[B.k]; if (S.t > B.t && L.some((o) => hyp(o.x - q.x, o.z - q.z) < 16)) { B.k = 1 - B.k; B.t = S.t + 12; } const e = B.pts[B.k], n = L.indexOf(c); c.post.x = e.x + (n % 2 ? 4 : n ? -4 : 0); c.post.z = e.z + (n > 1 ? 4 : 0); }
    /** What an alien does: whoever they see they go for, who shot at them they go to look for, otherwise they go round their post. */
    function think(c) {
      if (c.sleep && !rouse(c)) return; if (c.post.beat) march(c); const A = c.ai, up = S.t - A.know < CALM, blind = !up && Mi.at === 'deep' && !Q.power && sunk(c); A.foe = null; let bd = up ? SEE * 1.6 : SEE; for (const o of ours) { if (!live(o) || S.t - (o.at || 0) < 6 || o.safe > S.t || h.veiled(c, o)) continue; const d = hyp(o.x - c.x, o.z - c.z); if (d > bd || o.foot > 0 && o.low && d > 45 || blind && d > (o.foot > 0 ? o.low ? DIM.low : DIM.foot : Math.abs(o.v) > 9 ? DIM.fast : DIM.slow)) continue; if (d > 24 && W.blocked(w, c.x, c.y + 1.5, c.z, o.x, o.y + 1, o.z)) continue; bd = d; A.foe = o; }
      if (S.t - c.hurtT < 1.5 && c.last != null) { const o = h.by.get(c.last); if (o && o.team === SQUAD) { if (S.t - A.know > 4) alarm(o.x, o.z, 150); A.know = S.t; A.kx = o.x; A.kz = o.z; } }
      if (A.foe) { A.know = S.t; A.kx = A.foe.x; A.kz = A.foe.z; if (bd > 34) return goal(c, 'foe', A.foe.x, A.foe.z); A.goal = 'close'; A.path = null; return; } const P = c.post, off = hyp(c.x - P.x, c.z - P.z);
      if (S.t - A.know < CALM * 2 && (off < 380 || P.p === 'exit' || P.p === 'hunt')) return goal(c, 'foe', A.kx, A.kz); if (P.beat) return goal(c, 'round', P.x, P.z); if (off > 60) return goal(c, 'home', P.x, P.z);
      if (A.goal !== 'round' || !A.path) { if (rnd() < .7) { A.goal = 'watch'; A.path = null; return; } for (let k = 0; k < 6; k++) { const a = rnd() * 6.283, d = 14 + rnd() * 32, x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; if (sunk(c) ? below(x, z, 3) : open(x, z, 4)) return goal(c, 'round', x, z); } }
    }
    /** What a driver of the squad does when nothing more pressing is on: into the circle with the others, or, with no person left at a wheel, on with the tasks. */
    function mission(c, lead) {
      if (Q.phase === 'exit') { const e = Q.exit; if (lead && lead.human && hyp(lead.x - e.x, lead.z - e.z) > 90) return false; const H = Q.ship, [X, Z] = W.aboard(H, (c.i - 1.5) * 5, H.kind === 'gate' ? -15 : -W.SHIP.b - W.SHIP.ramp - 7 - (c.i % 2) * 6); if (!c.queue && hyp(c.x - X, c.z - Z) > (H.down ? 3 : 7)) { goal(c, 'exit', X, Z); return true; } c.ai.goal = 'watch'; c.ai.path = null; return true; }
      // With the person still in the hold or in the water, the others wait for them on dry land.
      if (Q.ride && Q.ride.phase === 'open' && lead && lead.human && W.within(Q.ride.H, lead.x, lead.z)[1] > -W.SHIP.b - W.SHIP.ramp - (Q.ride.H.wet || 0)) { c.ai.goal = 'watch'; c.ai.path = null; return true; }
      if (Q.ride && !(lead && lead.human) && ours.some((o) => o.off && live(o))) { c.ai.goal = 'watch'; c.ai.path = null; return true; }      // and without one they gather on the beach before they set out
      if (lead && lead.human) return false; if (Q.phase === 'map') { const m = Q.map; if (m && hyp(c.x - m.x, c.z - m.z) > 4.5) goal(c, 'mate', m.x, m.z); else { c.ai.goal = 'watch'; c.ai.path = null; } return true; } const t = current(); if (!t) return false; const at = (t.spots.find((q) => !q.done) || {}).gate || t; if (hyp(c.x - at.x, c.z - at.z) > (t.k === 'charges' ? 7 : t.k === 'nest' ? 26 : t.k === 'boss' ? 30 : t.k === 'hold' ? 14 : 5)) goal(c, 'mate', at.x, at.z); else { c.ai.goal = 'watch'; c.ai.path = null; } return true;
    }
    /** The others of the squad jump right after the person does. */
    function jump(c) { const men = ours.filter((q) => q.human); if (!men.length) return S.truck.s > S.truck.span * .4 + c.i * 20; const m = men.find((q) => q.state !== 'truck'); return !!m && S.t - (m.at || 0) > .7 + c.i * .5; }
    const lost = () => { if (!ours.some((c) => c.state === 'live' || c.state === 'truck' || c.ret > 0)) end(false, 'lost'); };
    /** Where to head for when what one wants lies on the other side of the gates of Deep Station, or null. */
    const via = (c, q) => w.deep ? DEEP.via(c, q) : null;
    return Object.assign(Q, { via, current, stepOf: step1, step, walk, seated, byCar, hurry, riding, ashore, tick, think, mission, jump, lost, alarm, end, drumOn, ignite });
  }
  return { begin, size, reward, MISSIONS, missionOf, AWAY, STAND, KINDS, TRIP, CALL, FLEE, FUSE1, DIM, LIMIT, HOLD, SQUAD, SENTRY };
});
