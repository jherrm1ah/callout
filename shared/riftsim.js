// A match of Riftfall, start to finish: the carrier with everybody on board, the drop, crates, fights, the zone that closes,
// squads, and who is left. It draws nothing and asks nothing of the browser, so the tests play whole matches with it and a
// server can run it for real players: people send where they are (move), what they press (deploy, power, kit) and what they
// hit (hit); everybody gets snapshot() and the events. Drivers without a person behind them are driven in here.
(function (root, factory) { const api = factory(typeof module === 'object' && module.exports ? require('./riftworld') : root.RIFTWORLD, typeof module === 'object' && module.exports ? require('./arms') : root.ARMDATA, typeof module === 'object' && module.exports ? require('./riftpool') : root.RIFTPOOL, typeof module === 'object' && module.exports ? require('./riftcards') : root.RIFTCARDS, typeof module === 'object' && module.exports ? require('./carbody') : root.CARBODY, typeof module === 'object' && module.exports ? require('./riftloot') : root.RIFTLOOT, typeof module === 'object' && module.exports ? require('./protocol') : root.PROTOCOL, typeof module === 'object' && module.exports ? require('./wade') : root.WADE, typeof module === 'object' && module.exports ? require('./swarm') : root.SWARM, typeof module === 'object' && module.exports ? require('./guards') : root.GUARDS); if (typeof module === 'object' && module.exports) module.exports = api; else root.RIFTSIM = api; })(typeof self !== 'undefined' ? self : this, function (WORLD, ARMS, POOL, CARDS, BODY, LOOT, RAID, WADE, SWARM, GUARDS) {
  'use strict';
  const { clamp, mix, HALF } = WORLD, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot;
  // What every car is like out here. top: metres a second on asphalt. acc: how hard it pulls. hp: how much it takes.
  // grip: how fast it turns. rough: how much of its speed it keeps off the road. mass: in a crash. kind: its ability.
  const CARS = {
    vanta: { top: 60, acc: 15, hp: 95, grip: 1.05, rough: .72, mass: 1, kind: 'scan' }, razor: { top: 63, acc: 16, hp: 85, grip: 1.1, rough: .68, mass: .95, kind: 'surge' },
    mantis: { top: 58, acc: 15, hp: 95, grip: 1.15, rough: .74, mass: .95, kind: 'swarm' }, brute: { top: 50, acc: 12.5, hp: 140, grip: .9, rough: .86, mass: 1.35, kind: 'shock' },
    kestrel: { top: 57, acc: 14.5, hp: 95, grip: 1.18, rough: .76, mass: .92, kind: 'scan' }, concept: { top: 55, acc: 14, hp: 115, grip: 1.02, rough: .82, mass: 1.1, kind: 'bulwark' },
    fiend: { top: 56, acc: 17, hp: 120, grip: .85, rough: .78, mass: 1.25, kind: 'shock' }, veyronis: { top: 65, acc: 16, hp: 105, grip: .92, rough: .66, mass: 1.2, kind: 'swarm' },
    auron: { top: 61, acc: 15.5, hp: 90, grip: 1.08, rough: .7, mass: 1, kind: 'surge' }, b8v: { top: 60, acc: 15, hp: 105, grip: 1, rough: .74, mass: 1.1, kind: 'emp' },
    grudge: { top: 53, acc: 14, hp: 130, grip: .98, rough: .95, mass: 1.35, kind: 'surge' }, anvil: { top: 50, acc: 13, hp: 145, grip: .92, rough: .95, mass: 1.5, kind: 'bulwark' }, mastodon: { top: 44, acc: 11, hp: 175, grip: .82, rough: .97, mass: 1.9, kind: 'swarm' }, outrider: { top: 52, acc: 13.5, hp: 140, grip: .96, rough: .99, mass: 1.45, kind: 'shock' },
    b8k: { top: 54, acc: 14, hp: 125, grip: .94, rough: .84, mass: 1.25, kind: 'bulwark' }, b8z: { top: 59, acc: 15, hp: 105, grip: 1.02, rough: .76, mass: 1.08, kind: 'emp' },
  };
  // A battlefield rig: nobody owns it, it waits on the map, and a driver on foot can climb aboard. Slow and very hard to stop.
  // It is NOT a roster car — it lives outside CARS so the car shop and the match field never offer it.
  const RIG = { top: 42, acc: 9, hp: 400, grip: .7, rough: .97, mass: 4, kind: 'shock' };
  // Out here everybody drives a good deal slower than on a race track, so that there is time to see, aim and hide. Races are not touched by this.
  const SLOW = .62; for (const k in CARS) CARS[k].top = Math.round(CARS[k].top * SLOW * 10) / 10;
  RIG.top = Math.round(RIG.top * SLOW * 10) / 10;
  const POWERS = {
    surge: { n: 'SURGE', d: 'Four seconds of pure speed. Ramming hits much harder.', cd: 32, last: 4 }, shock: { n: 'SHOCKWAVE', d: 'Throws back and hurts everybody close to you.', cd: 34, last: 0 },
    emp: { n: 'EMP', d: 'Cars near you lose their weapon, their ability and their speed.', cd: 38, last: 0 }, bulwark: { n: 'BULWARK', d: 'Six seconds in which almost nothing gets through.', cd: 40, last: 6 },
    scan: { n: 'SCAN', d: 'Shows everybody around you on the map, and fills your drum.', cd: 34, last: 9 }, swarm: { n: 'SWARM', d: 'Five small rockets for the car in front of you.', cd: 34, last: 0 },
  };
  /** What each driver can do on foot. cd: seconds until the next one, last: how long it works, r: how far it reaches. Nobody is out of the car for long, so none of them takes long to come back. */
  const SKILLS = {
    ace: { k: 'dash', n: 'DASH', d: 'A burst of speed that is hard to hit.', cd: 7, last: .45, far: 5.6 }, nova: { k: 'pulse', n: 'PULSE', d: 'Shows every rival near you, even behind walls.', cd: 18, last: 6, r: 130 },
    blaze: { k: 'wall', n: 'SHIELD WALL', d: 'A wall that moves and turns with you and stops rival shots. Yours go through.', cd: 16, last: 7, r: 2.7, up: 2.6 }, yuki: { k: 'smoke', n: 'SMOKE', d: 'A cloud that rivals cannot see or aim through.', cd: 16, last: 8, r: 7 },
    bear: { k: 'slam', n: 'SLAM', d: 'Hits the ground. Rivals close by are hurt and thrown back.', cd: 12, last: .6, r: 10 }, zuri: { k: 'rush', n: 'RUSH', d: 'You and your squad close by are faster for five seconds.', cd: 16, last: 5, r: 25 },
  };
  // The zone: seconds of rest, seconds it takes to close, how wide it is after that, and what it costs to be outside, a second.
  const ZONES = [[70, 60, 1300, 1], [45, 45, 760, 2], [40, 38, 400, 4], [28, 32, 200, 7], [22, 28, 90, 11], [16, 36, 6, 16]], WIDEST = 2950;
  const HIT = 2.1, DRUM = 120, KITS = 5, KIT = 45, KITTIME = 3, BLEED = 28, TOW = 4, DECK = 2.6, PACE = 56, PARTS = ['engine', 'armour', 'tyres', 'gun'];
  const RANK = { rattler: 0, breaker: 1, hammer: 1, furnace: 1, longhorn: 1, tandem: 1, warden: 1, outlaws: 1, cutter: 2, hornets: 3, needle: 3 };
  const DROPS = [80, 165, 245, 315];
  /** A Skydrop: seconds from the call to the ground, how many of them under the parachute (the plane comes first), metres it sinks in a second. */
  const SKY = { fall: 34, free: 23, sink: 4.7, near: [170, 330] };
  /** How near a box must be to pick things out of it, and what lies in it as short lists for the line: [number, kind, which, how many, coins]. */
  const REACH = 7.5, bale = (L) => (L || []).map((o) => [o.n, o.k, o.id, o.q, o.v || 0]), unbale = (L) => (L || []).map(([n, k, id, q, v]) => ({ n, k, id, q, v }));
  // A Recall Station: seconds a car has to stand under it, seconds until it can be used again, how long a sweep shows everybody, the zone from which they stay shut.
  // Alone, a real player who goes out while at least so many others are still in comes back through a Recall Station, every time: seconds until then, and seconds nothing hurts them (the lift takes the first of those).
  const AGAIN = { left: 50, wait: 8, safe: 5.6 };
  const RECALL = { time: 8, cool: 90, sweep: 14, shut: 4 };
  // Four round lifts stand round every station, one before each open side. How far from its middle, how wide (radius), how deep the car waits, and seconds: until the doors are open, and until it stands on the ground.
  const PAD = { far: 12.4, r: 3.4, deep: 3.6, lid: .7, time: 2.8 }, padOf = (q, k) => { const a = ang(q.ry + k * Math.PI / 2); return [q.x + Math.sin(a) * PAD.far, q.z + Math.cos(a) * PAD.far, a]; };
  // On foot: how many seconds a driver may be out of a vehicle, how much blood drains a second, how close to climb aboard, how many rigs on the map.
  const GATE = { open: 5, rest: 30, safe: 1, half: 5.2 }, LIFTS = 5, FOOT = 20, FOOTBLEED = 1.7, ENTER = 7, RIGS = 6;
  /** What a match is worth in coins: well under a thousand, like every other event. */
  const beaten = (r) => r.teams > 1 ? (r.teams - r.place) / (r.teams - 1) : 0, reward = (r) => ({ coins: Math.min(990, Math.round((90 + 330 * beaten(r) + (r.place === 1 ? 260 : 0) + 45 * Math.min(6, r.kos)) / 10) * 10) });
  // The ranks. Five divisions in each, V up to I, and every rank takes longer than the one before; the highest has none. WIDE: points in a division. ENTRY: what a
  // ranked match costs there. Somebody who finishes near the top match after match, eight a day, needs about three months; DAY (the most anybody climbs in one day) keeps it over two months.
  const RANKS = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Rift Master'], WIDE = [200, 400, 700, 900, 1200], ENTRY = [15, 22, 29, 38, 49, 58], DAY = 280, SPLIT = 5, ROMAN = ['V', 'IV', 'III', 'II', 'I'], FROM = WIDE.reduce((l, w) => [...l, l[l.length - 1] + w * SPLIT], [0]);
  const tier = (p) => { p = Math.max(0, +p || 0); let i = RANKS.length - 1; while (p < FROM[i]) i--; const at = p - FROM[i], w = WIDE[i]; if (!w) return { n: RANKS[i], rank: RANKS[i], i, div: 0, at, of: 0 }; const d = Math.floor(at / w); return { n: `${RANKS[i]} ${ROMAN[d]}`, rank: RANKS[i], i, div: SPLIT - d, at: at - d * w, of: w }; };
  /** Points from before the long climb (five hundred a rank, seven ranks): as far up as they were, but nobody starts as a Master: that one is earned anew. */
  const LONG = [0, 500, 1500, 3000, 6000, 11000], longer = (p) => { p = Math.max(0, +p || 0); const i = Math.floor(p / 500); return Math.round(i < 5 ? LONG[i] + (p / 500 - i) * (LONG[i + 1] - LONG[i]) : 11000 + Math.min(3000, p - 2500)); };
  /** What a phone kept about the ranks, brought to today's six: points stay as they are, the highest rank ever had is counted anew. had: that rank, for the avatar cards. */
  const SEVEN = [0, 0, 1, 2, 3, 4, 5];
  function renew(k) {
    if (!k.v || k.v < 2) { const t = +k.top || 0; k.had = t >= 3000 ? 6 : [500, 1500, 3000, 6000, 11000].filter((n) => longer(t || k.pts) >= n).length; k.pts = longer(k.pts); k.top = Math.max(k.pts, longer(t)); k.v = 2; }
    if (k.v === 2) { k.had = Math.max(SEVEN[k.had | 0] || 0, tier(Math.max(+k.top || 0, +k.pts || 0)).i); k.stop = +k.pts || 0; k.sg = 0; k.v = 3; } return k;
  }
  /** Rank points for one ranked match, line by line. r: {place, teams, squad, sec, kos, assists, revives, objectives, challenges, quit}; at: points before; left: how many more can be won today. */
  function points(r, at, left = DAY) {
    const n = (k, m) => Math.min(m, Math.max(0, Math.floor(k || 0))), L = r.quit ? [['Left the match', -10]] : [['Placement', Math.round(34 * beaten(r)) + (r.place === 1 ? 12 : 0)], ['Survival', Math.min(12, Math.round((r.sec || 0) / 40))], ['Eliminations', 4 * n(r.kos, 8)], ['Assists', 2 * n(r.assists, 6)], ['Teammate revives', 4 * n(r.revives, 4)], ['Objectives', 5 * n(r.objectives, 4)], ['Vehicle challenges', 4 * n(r.challenges, 3)], ['Squad victory', r.squad > 1 && r.place === 1 ? 14 : 0]];
    const rows = L.filter((e) => e[1]); rows.push([`Entry, ${tier(at).rank}`, -ENTRY[tier(at).i]]); let sum = rows.reduce((a, e) => a + e[1], 0), had = Math.max(0, at || 0); if (had + sum < 0) rows.push(['No rank goes below zero', -had - sum]); if (sum > left) { rows.push(['Daily limit', left - sum]); sum = left; } return { rows, total: Math.max(0, had + sum) - had };
  }
  // Vehicle challenges: three in every match, the same three for everybody in it. k: what is measured, of: how much of it.
  const FEATS = [{ k: 'far', of: 4, n: 'Drive 4 km' }, { k: 'air', of: 1.2, n: 'Stay in the air for 1.2 seconds' }, { k: 'fast', of: 140, n: 'Reach 140 km/h' }, { k: 'drift', of: 10, n: 'Drift for 10 seconds' }, { k: 'rough', of: 1.5, n: 'Drive 1.5 km off the road' }, { k: 'ram', of: 3, n: 'Ram rivals 3 times' }, { k: 'boost', of: 20, n: 'Use nitro for 20 seconds' }, { k: 'jump', of: 5, n: 'Take 5 jumps' }];
  const feats = (seed) => { const R = WORLD.dice((seed >>> 0) + 77), L = FEATS.slice(); return [0, 1, 2].map(() => L.splice(R() * L.length | 0, 1)[0]); };
  /** Where car number i of n stands on the carrier: [to the side, along it, which row]. Two abreast, or four when it is full. Ten rows fit on
   *  the deck, the others wait below it. me: whose phone this is; their own row is the one in the middle of the door, and they stand next to it. */
  const ROWS = 10, seatOf = (i, n, me = -1) => { if (n <= 20) return [i % 2 ? 1.5 : -1.5, 9 - Math.floor(i / 2) * 4.9, i >> 1]; let r = Math.floor(i / 4), k = i % 4; if (me >= 0) { const all = Math.ceil(n / 4); r = (r - Math.floor(me / 4) + 2 + all) % all; k = (k - me % 4 + 6) % 4; } return [[-1.4, .9, -3.7, 3.2][k], 9 - Math.min(r, ROWS - 1) * 4.9, r]; };
  const STEEP = .5, LIP = .1;                                           // the steepest the ground can throw a car, and the edge of the carrier's door, both for every metre a second
  /** Falls or rolls: puts something with y, vy, air on the ground at height f. Returns how hard it landed (metres a second), or 0. */
  function settle(c, f, dt) {
    if (c.air) { c.vy -= 14 * dt; c.y += c.vy * dt; c.fly = (c.fly || 0) + dt; if (c.y <= f) { const hit = -c.vy; c.y = f; c.vy = 0; c.air = false; c.fly = 0; return Math.max(.01, hit); } return 0; }
    const up = (f - c.y) / Math.max(dt, .001); if (c.y - f > .22 && c.vy - up > 3.2) { c.air = true; c.fly = 0; c.vy = Math.min(c.vy, 13); c.y += c.vy * dt; if (c.y < f) { c.y = f; c.air = false; } return 0; }
    c.vy = mix(c.vy, clamp(up, -20, c.v == null ? 20 : Math.min(20, Math.abs(c.v) * STEEP)), Math.min(1, dt * 12)); c.y = f; return 0;      // the ground throws a car up only with the speed it brings
  }

  /** opts: {seed, squad (1 to 4), route, cars: [{id, name, car, team, human}], hard: {harm, think}, world}. */
  function create(opts) {
    const base = opts.world || WORLD.build(), w = Object.assign(Object.create(base), { lifts: base.lifts.map((q, i) => ({ ...q, i, up: 0, on: 0, go: 0, off: false })), fallen: new Set() }), rnd = WORLD.dice((opts.seed >>> 0) || 1), rng = (a, b) => a + rnd() * (b - a), any = (a) => a[rnd() * a.length | 0], hard = Object.assign({ harm: 1, think: 1 }, opts.hard);
    const ev = [], SMALL = { shot: 1, hurt: 1, bump: 1, power: 1, fixed: 1 }, say = (t, o) => { if (ev.length < 600 || !SMALL[t]) ev.push(Object.assign({ t }, o)); };
    const body1 = (o, i) => { const K = CARS[o.car] || CARS.vanta; return { id: o.id == null ? i : o.id, i, name: o.name, car: CARS[o.car] ? o.car : 'vanta', K, team: o.team == null ? i : o.team, human: !!o.human, x: 0, y: 0, z: 0, h: 0, v: 0, vy: 0, air: false, hp: K.hp, max: K.hp, armour: 0, weapon: 'rattler', spare: null, cards: 0, coins: 0, lv: {}, ammo: DRUM, up: { engine: 0, armour: 0, tyres: 0, gun: 0 }, kits: 1, kitT: 0, state: 'truck', kos: 0, assists: 0, revives: 0, objectives: 0, hits: {}, dmg: 0, dist: 0, place: 0, cd: 8, on: 0, emp: 0, seen: 0, last: null, lastT: -99, hurtT: -99, down: 0, tow: 0, wet: 0, bleed: 0, out: 0, gunT: 0, burst: 0, skill: o.human && SKILLS[o.drv] || null, sk: 0, skT: 0, rush: 0, foot: 0, inRig: -1, husk: null, ...LOOT.none(), ...(o.human ? { bag: { ...LOOT.none().bag, ...LOOT.START } } : {}), base: CARS[o.car] ? o.car : 'vanta', ai: { goal: '', gx: 0, gz: 0, path: null, k: 0, think: rnd(), stuck: 0, back: 0, foe: null, see: 0, turn: 0, want: 0, px: 0, pz: 0, pt: 0, home: null, late: rnd() } }; }, cars = opts.cars.map(body1);
    let raid = null; const by = new Map(cars.map((c) => [c.id, c])), teams = [...new Set(cars.map((c) => c.team))];
    const crates = w.crates.map((c, i) => ({ i, x: c.x, y: c.y, z: c.z, tier: c.tier, open: false, own: null })), stations = w.stations.map((s) => ({ x: s.x, y: s.y, z: s.z, ry: s.ry, r: s.r, left: 150 })), rifts = Array.from({ length: w.gates.length >> 1 }, () => ({ open: 0, cool: 0 })), falls = [], recalls = w.recalls.map((q, i) => ({ i, x: q.x, y: q.y, z: q.z, ry: q.ry, r: q.r, t: 0, team: null, cool: 0, held: false }));
    const route = w.routes[(opts.route == null ? rnd() * w.routes.length | 0 : opts.route) % w.routes.length], L = route[route.length - 1], span = Math.abs(L.s - route[0].s);
    const truck = { s: 0, x: 0, y: 0, z: 0, h: 0, v: PACE, span, open: false, gone: false, k: 0 };
    const S = { w, cars, by, crates, stations, falls, recalls, rifts, fields: [], sweeps: {}, orders: {}, truck, teams: teams.length, t: 0, over: false, winner: null, zone: { i: -1, t: 6, still: true, x: 0, z: 0, r: WIDEST, nx: 0, nz: 0, nr: WIDEST, fx: 0, fz: 0, fr: WIDEST, hurt: 0 }, dropped: 0, squad: opts.squad || 1 };
    const luck = WORLD.dice(((opts.seed >>> 0) ^ 0x2c1b3c6d) || 1); S.pool = POOL.draw(WORLD.dice(((opts.seed >>> 0) ^ 0x5f3759df) || 1)); const inIt = (...L) => { const q = L.filter((id) => S.pool.car.includes(id)); return q.length ? q : ['rattler']; }, BY = [['rattler'], inIt('breaker', 'hammer', 'furnace', 'longhorn', 'tandem', 'warden', 'outlaws'), inIt('cutter', 'hammer', 'breaker', 'furnace', 'longhorn', 'tandem', 'warden', 'outlaws'), inIt('hornets', 'needle', 'cutter')];
    // What lies in every crate for a person. By the numbers of match and crate alone, so that nobody has to be told; a rival takes what `open` finds for it.
    crates.forEach((b, i) => { const R = WORLD.dice(((opts.seed >>> 0) * 31 + i * 7919 + 5) >>> 0 || 1), L = BY[b.tier === 3 ? 3 : clamp(b.tier - (R() < .45 ? 1 : 0) + (R() > .93 ? 1 : 0), 0, 3)]; for (let k = 0; k < 3; k++) R(); b.hold = LOOT.crate(b.tier, R, { car: b.tier === 3 || R() < .5 ? L[R() * L.length | 0] : null, hand: POOL.find(S.pool, b.tier, R), alone: S.squad < 2 }).map(([k, id, q, v], j) => ({ n: -(i * 16 + j + 1), k, id, q, v: v || 0 })); });
    const Z = S.zone, crew = cars.length, alive = (c) => (raid || !c.alien) && (c.state === 'live' || c.state === 'truck' || c.state === 'down'), sides = () => new Set(cars.filter((c) => !raid && c.alien ? false : c.state === 'live' || c.state === 'truck' || c.ret > 0).map((c) => c.team)).size;
    const land = (x, z) => w.height(x, z) > 3 && Math.abs(x) < 1800 && Math.abs(z) < 1800 && !WORLD.shed(w, x, z, 6);
    // The rigs wait at a few of the island's places. A driver on foot who reaches one can take it.
    // The rigs use their own RNG stream (derived from the seed) so placing them never shifts the match's own dice.
    const rigs = []; { const rr = WORLD.dice(((opts.seed >>> 0) || 1) + 613), spots = w.places.filter((p) => p.id !== 'radar' && p.id !== 'peaks' && !p.under); for (let k = 0; k < RIGS && spots.length; k++) { const p = spots[k % spots.length]; let x = p.x, z = p.z; for (let t = 0; t < 60; t++) { const a = rr() * 6.283, d = 10 + rr() * (p.r * .5 - 10), px = p.x + Math.sin(a) * d, pz = p.z + Math.cos(a) * d; if (land(px, pz) && !w.solids.some((s) => WORLD.dist(s, px, pz) < 5)) { x = px; z = pz; break; } } rigs.push({ i: k, x, y: w.height(x, z), z, h: rr() * 6.283, who: null }); } }

    // ---------------------------------------------------------------- the carrier
    function rideTo(s) { truck.s = s; const at = route[0].s < L.s ? route[0].s + s : route[0].s - s, up = route[0].s < L.s; let k = truck.k; while (k < route.length - 2 && (up ? route[k + 1].s < at : route[k + 1].s > at)) k++; truck.k = k; const a = route[k], b = route[k + 1], t = clamp((at - a.s) / ((b.s - a.s) || 1), 0, 1); truck.x = mix(a.x, b.x, t); truck.z = mix(a.z, b.z, t); truck.y = mix(a.y, b.y, t); const g = up ? 1 : -1, h = Math.atan2(mix(a.dx, b.dx, t) * g, mix(a.dz, b.dz, t) * g); truck.h = h; }
    const seat = (c) => { const [o, u] = seatOf(c.i, raid ? S.squad : crew, S.own), s = Math.sin(truck.h), q = Math.cos(truck.h); c.x = truck.x + s * u + q * o; c.z = truck.z + q * u - s * o; c.y = truck.y + DECK; c.h = truck.h; c.v = truck.v; };
    function deploy(id) {
      const c = by.get(id); if (!c || c.state !== 'truck' || !truck.open || truck.gone) return false; const s = Math.sin(truck.h), q = Math.cos(truck.h), sd = -1; // the ramp is on the right
      c.x = truck.x + s * -2 + q * sd * 8.2; c.z = truck.z + q * -2 - s * sd * 8.2; c.y = truck.y + DECK; c.h = ang(truck.h - .42); c.v = truck.v * .72; c.vy = c.v * LIP; c.air = true; c.state = 'live'; c.at = S.t; c.aim = null; c.moved = S.t; c.ai.px = c.x; c.ai.pz = c.z; c.ai.pt = S.t; say('deploy', { id }); return true;
    }

    // ---------------------------------------------------------------- the zone
    function pickNext() { const n = ZONES[Z.i]; if (!n) return; Z.nr = n[2]; let x = Z.x, z = Z.z; for (let k = 0; k < 80; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * Math.max(0, (Z.i ? Z.r : 1650) - n[2] * (Z.i ? 1 : .55)) * (k < 60 ? 1 : .4), px = Z.x + Math.sin(a) * d, pz = Z.z + Math.cos(a) * d; if (Z.i === 0 && hyp(px, pz) > 1050) continue; if (land(px, pz) && w.cost[Math.floor((pz + HALF) / 32) * WORLD.HN + Math.floor((px + HALF) / 32)] > 0) { x = px; z = pz; break; } } Z.nx = x; Z.nz = z; }
    function zoneTick(dt) {
      Z.t -= dt; const n = ZONES[Z.i]; if (n && !Z.still) { const k = clamp(1 - Z.t / n[1], 0, 1); Z.x = mix(Z.fx, Z.nx, k); Z.z = mix(Z.fz, Z.nz, k); Z.r = mix(Z.fr, Z.nr, k); }
      if (Z.t > 0) return;
      if (Z.i < 0) { Z.i = 0; Z.still = true; Z.t = ZONES[0][0]; Z.hurt = ZONES[0][3]; pickNext(); say('zone', { i: 0, k: 'soon' }); return; }
      if (Z.still) { Z.still = false; Z.t = n[1]; Z.fx = Z.x; Z.fz = Z.z; Z.fr = Z.r; say('zone', { i: Z.i, k: 'close' }); return; }
      if (Z.i < ZONES.length - 1) { Z.i++; Z.still = true; Z.t = ZONES[Z.i][0]; Z.hurt = ZONES[Z.i][3]; pickNext(); say('zone', { i: Z.i, k: 'soon', last: Z.i === ZONES.length - 1 || undefined }); } else { Z.t = 1e9; Z.still = true; }
    }
    const outside = (c) => hyp(c.x - Z.x, c.z - Z.z) > Z.r;

    // ---------------------------------------------------------------- harm
    // away: this phone was put aside for a moment. Its player can be worn down to a third, not knocked out unseen.
    function hurt(c, n, from, how) {
      if (c.state !== 'live' && c.state !== 'down' || S.over || !(n > 0)) return 0; const b = from == null ? null : by.get(from); if (b && b.team === c.team && b !== c) return 0; if (c.guard > S.t && how !== 'water') return 0; if (b && b !== c) b.guard = 0; if (c.sleep) n *= 2; if (c.on > 0 && c.K.kind === 'bulwark' && how !== 'bleed') n *= .2; if (how !== 'zone' && how !== 'water' && how !== 'bleed') n *= (1 - .09 * c.up.armour) * (c.vest ? LOOT.DO.less : 1) * (c.helm && c.foot > 0 ? LOOT.DO.head : 1);
      let a = 0; if (how !== 'zone' && how !== 'bleed' && c.armour > 0) { a = Math.min(c.armour, n); c.armour -= a; } const h = n - a, was = c.hp; if (c.state === 'down') { if (b && b.human && b !== c) say('hurt', { id: c.id, by: b.id, n, how, armour: false, down: 1 }); c.bleed -= n * .4; if (c.bleed <= 0) out(c, b, how); return n; } c.hp -= c.away ? Math.min(h, Math.max(0, c.hp - c.max * .3)) : h; c.hurtT = S.t; if (b && b !== c) { b.dmg += Math.min(n, was + a); c.hits[b.id] = S.t; c.last = b.id; c.lastT = S.t; c.lastHow = how; } if (c.kitT > 0 && how !== 'zone') c.kitT = 0; say('hurt', { id: c.id, by: b ? b.id : null, n, how, armour: a > h, broke: a > 0 && c.armour <= 0 ? 1 : undefined });
      if (c.hp <= 0) { c.hp = 0; const k = b || (c.last != null && S.t - c.lastT < 12 ? by.get(c.last) : null); if (!c.alien && cars.some((q) => q !== c && q.team === c.team && q.state === 'live')) { c.state = 'down'; c.bleed = BLEED; c.tow = 0; c.kitT = 0; c.v *= .3; fall(c); c.fell = k ? k.id : null; say('down', { id: c.id, by: k ? k.id : null, how, as: k ? score(c, k) : [] }); } else { out(c, k, how); for (const q of cars) if (q.team === c.team && q.state === 'down') out(q, by.get(q.fell) || k, how); } } return n;
    }
    /** A knockout for k, and an assist for everybody else who hurt that car a moment ago. */
    function score(c, k) { k.kos++; c.scored = true; const as = []; for (const q in c.hits) { const o = by.get(+q) || by.get(q); if (o && o !== k && o !== c && S.t - c.hits[q] < 20) { o.assists++; as.push(o.id); } } c.hits = {}; return as; }
    function out(c, k, how) {
      if (c.state === 'out') return; c.state = 'out'; c.foot = 0; stowRig(c); c.out = S.t; c.place = sides() + (cars.some((q) => q !== c && q.team === c.team && (q.state === 'live' || q.state === 'truck')) ? 0 : 1); const as = k && k !== c && !c.scored && (raid || !c.alien) ? score(c, k) : []; c.killer = k ? k.id : null; c.how = how;
      if (how !== 'water') drop(c); c.cards = c.coins = 0; const n = cars.filter(alive).length; c.ret = 0; if (S.squad < 2 && c.human && how !== 'left' && !S.over && (raid ? (c.backs || 0) < raid.backs : n >= AGAIN.left)) { c.ret = AGAIN.wait; c.retAt = station(c); } say('ko', { id: c.id, by: c.killer, how, place: c.place, left: n, as, ret: c.ret || undefined, q: c.ret ? c.retAt : undefined }); for (const q of cars) if (q.team === c.team && q.state === 'out') q.place = Math.min(q.place, c.place); done();
    }
    function drop(c) {
      if (c.alien && (c.i * 7 + (opts.seed >>> 0)) % 5 > 1) return;      // two in five aliens leave something
      const R = WORLD.dice(((opts.seed >>> 0) + crates.length * 104729 + 11) >>> 0 || 1), L = [], add = (k, id, q, v) => L.push(item(k, id, q, v)); for (const g of [c.weapon, c.spare]) if (g && g !== 'rattler') add('gun', g); if (c.kits) add('kit', '', c.kits); add('ammo'); for (const k of LOOT.BAG) if (c.bag[k]) add(k, '', c.bag[k]); if (c.vest) add('vest'); if (c.helm) add('helm'); const P = PARTS.filter((p) => c.up[p] > 1); if (P.length) add('part', P[R() * P.length | 0]);
      if (!c.human) { if (R() < .5) add('band'); for (const [k, id, q] of LOOT.some(1, 2, R, ['kit', 'part', ...(S.squad < 2 ? ['call'] : [])])) add(k, id, q); } if (c.cards || c.coins) add('purse', '', c.cards, c.coins); crates.push({ i: crates.length, x: c.x, y: c.y, z: c.z, tier: 0, open: false, hold: L, own: { who: c.id, weapon: c.weapon, kits: c.kits, parts: PARTS.filter((p) => c.up[p] > 1), cards: c.cards, coins: c.coins } }); say('crate', { i: crates.length - 1 });
    }
    function done() { if (raid) return raid.lost(); const left = [...new Set(cars.filter((c) => c.alien ? false : c.state === 'live' || c.state === 'truck' || c.ret > 0).map((c) => c.team))]; if (left.length > 1 || S.over) return; S.over = true; S.winner = left.length ? left[0] : null; for (const c of cars) if (c.team === S.winner) c.place = 1; say('end', { team: S.winner }); }

    // ---------------------------------------------------------------- Recall Stations
    /** Mates who are out and can still be brought back. Whoever left the match stays away. */
    const fallen = (team) => cars.filter((c) => c.team === team && c.state === 'out' && c.how !== 'left');
    /** A car stops under the station and the time runs. A rival under it as well holds everything up. At the end every mate who is out comes back; with nobody missing it shows where the rivals are. */
    function recallTick(q, dt) {
      q.cool = Math.max(0, q.cool - dt); q.held = false; const In = q.cool > 0 || Z.i >= RECALL.shut ? [] : cars.filter((c) => c.state === 'live' && !c.air && Math.abs(c.v) < 12 && Math.abs(c.y - q.y) < 4 && hyp(c.x - q.x, c.z - q.z) < q.r); if (!In.length) { q.t = Math.max(0, q.t - dt * 2); if (!q.t) q.team = null; return; }
      const T = In[0].team; if (In.some((c) => c.team !== T)) { q.held = true; return; } const L = fallen(T); if (!L.length && !In.some((c) => c.human)) { q.t = 0; q.team = null; return; } if (q.team !== T) { q.team = T; q.t = 0; say('calling', { i: q.i, team: T, n: L.length }); } q.t += dt; if (q.t < RECALL.time) return; q.t = 0; q.team = null; q.cool = RECALL.cool; for (const c of In) { c.objectives++; c.revives += L.length; }
      if (!L.length) { S.sweeps[T] = S.t + RECALL.sweep; say('sweep', { i: q.i, team: T, by: In.map((c) => c.id) }); return; } const U = pads(q), at = L.map((c, k) => { const [x, z, a] = U[k % 4]; return [c.id, x, WORLD.floor(w, x, z, q.y + 4).y, z, a, 1]; }); for (const p of at) back(...p); say('recall', { i: q.i, team: T, by: In.map((c) => c.id), at });
    }
    /** Where somebody who plays alone comes back: a station inside the ring, best inside the next one too, away from everybody and most of all from who got them. -1: there is none. */
    function station(c) {
      const k = by.get(c.killer); let at = -1, bs = -1e9; for (const q of recalls) { if (hyp(q.x - Z.x, q.z - Z.z) > Z.r - 40) continue; let near = 220; for (const o of cars) if (o !== c && o.state === 'live') near = Math.min(near, hyp(o.x - q.x, o.z - q.z)); const kd = k && k !== c ? hyp(k.x - q.x, k.z - q.z) : 500;
        const s = (hyp(q.x - Z.nx, q.z - Z.nz) < Z.nr - 20 ? 300 : 0) + near + Math.min(kd, 500) * .8 - (kd < 150 ? 400 : 0) - (cars.some((o) => o !== c && o.ret > 0 && o.retAt === q.i) ? 200 : 0) + rnd() * 40; if (s > bs) { bs = s; at = q.i; } } return at;
    }
    /** The four lifts of a station, looking away from it, in any order but those with nothing standing on them first. */
    function pads(q) {
      const L = [0, 1, 2, 3].map((k) => { const p = padOf(q, k), on = (o) => hyp(o.x - p[0], o.z - p[1]) < 6.5; return [p, rnd() + (cars.some((c) => (c.state === 'live' || c.state === 'down') && on(c) || c.husk && c.foot > 0 && on(c.husk)) || rigs.some((r) => r.who == null && on(r)) ? 9 : 0)]; }); return L.sort((a, b) => a[1] - b[1]).map((e) => e[0]);
    }
    /** Somebody on their way up: the lift holds the car still. Every phone runs this for itself. True while it lasts. */
    function hoist(c, dt) {
      if (!(c.rise > 0) || c.state !== 'live') return false; c.rise = Math.max(0, c.rise - dt); const [x, y, z, h] = c.pad, t = clamp((PAD.time - c.rise - PAD.lid) / (PAD.time - PAD.lid - .1), 0, 1); c.deep = c.rise > 0 ? PAD.deep * (1 - t * t * (3 - 2 * t)) : 0; Object.assign(c, { x, y: y - c.deep, z, h, v: 0, vy: 0, air: false, aim: null, moved: S.t }); return true;
    }
    /** Which stations somebody is about to come out of, for all to see. */
    function calls() { for (const q of recalls) q.back = 0; for (const c of cars) if (c.ret > 0 && recalls[c.retAt]) recalls[c.retAt].back = c.ret; }
    /** The wait runs down, and the player is back. */
    function again(dt) {
      for (const c of cars) { if (!(c.ret > 0)) continue; if (c.state !== 'out' || !c.human) { c.ret = 0; done(); continue; } c.ret -= dt; if (c.ret > 0) continue; c.ret = 0; let q = recalls[c.retAt]; if (!q || hyp(q.x - Z.x, q.z - Z.z) > Z.r - 25) q = recalls[station(c)]; let x, z, y, h = rnd() * 6.283, up;
        if (q) { [x, z, h] = pads(q)[0]; y = WORLD.floor(w, x, z, q.y + 4).y; up = 1; } else { x = Z.nx; z = Z.nz; for (let k = 0; k < 80; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * Z.nr * .8, px = Z.nx + Math.sin(a) * d, pz = Z.nz + Math.cos(a) * d; if (land(px, pz) && !w.cells[Math.floor((pz + HALF) / 32) * WORLD.HN + Math.floor((px + HALF) / 32)].some((s) => WORLD.dist(s, px, pz) < 5)) { x = px; z = pz; break; } } y = w.height(x, z) + 17; }
        back(c.id, x, y, z, h, up); say('recall', { i: q ? q.i : -1, team: c.team, by: [], at: [[c.id, x, y, z, h, ...(up ? [1] : [])]] }); }
      calls();
    }
    /** Somebody who was out is back, with a fresh car as it left the factory. up: on a lift, from under the ground (y is the ground); otherwise, where no station is left, from the sky. */
    function back(id, x, y, z, h, up) { const c = by.get(id); if (!c) return; stowRig(c); setCar(c, c.base); Object.assign(c, { lived: (c.lived || 0) + Math.max(0, (c.out || S.t) - (c.at || 0)), x, y, z, h, v: 0, vy: -3, air: true, state: 'live', ret: 0, retAt: -1, guard: S.squad < 2 ? S.t + AGAIN.safe : 0, hp: c.max * (S.squad < 2 ? 1 : .7), armour: 25, weapon: 'rattler', spare: null, cards: 0, coins: 0, lv: {}, ammo: DRUM, up: { engine: 0, armour: 0, tyres: 0, gun: 0 }, kits: 1, kitT: 0, ...LOOT.none(), place: 0, out: 0, killer: null, how: null, last: null, scored: false, hits: {}, cd: 6, on: 0, emp: 0, sk: 0, skT: 0, rush: 0, bleed: 0, tow: 0, wet: 0, foot: 0, inRig: -1, husk: null, at: S.t, aim: null, moved: S.t, sx: 0, sz: 0, backs: (c.backs || 0) + 1, rise: 0, deep: 0, pad: null }); if (up) { Object.assign(c, { vy: 0, air: false, rise: PAD.time, pad: [x, y, z, h], safe: S.t + PAD.time, guard: Math.max(c.guard, S.t + PAD.time + 1) }); hoist(c, 1e-6); } Object.assign(c.ai, { path: null, goal: '', foe: null, been: true, back: 0, think: .5, px: x, pz: z, pt: S.t }); return c; }
    /** A player marks something for the squad: k is go, foe, loot, call, or help. The drivers nobody is behind do as they are asked. */
    function order(id, k, x, z, to) { const c = by.get(id); if (!c || !['go', 'foe', 'loot', 'call', 'help'].includes(k) || ![x, z].every(Number.isFinite) || Math.abs(x) > 2100 || Math.abs(z) > 2100 || S.t - (c.said || -9) < .4) return false; c.said = S.t; const o = by.get(to); S.orders[c.team] = { id, k, x, z, to: o && o.team !== c.team ? to : null, t: S.t }; for (const q of cars) if (q.team === c.team && !q.human) q.ai.think = Math.min(q.ai.think, .2); say('ping', { id, team: c.team, k, x, z, to: S.orders[c.team].to }); return true; }

    // ---------------------------------------------------------------- on foot, and the rigs
    const onGround = (c) => !c.air && Math.abs(c.v) < 12;
    function stowRig(c) { if (c.inRig >= 0) { const r = rigs[c.inRig]; if (r && r.who === c.id) { r.who = null; if (land(c.x, c.z)) { r.x = c.x; r.y = c.y; r.z = c.z; r.h = c.h; } } c.inRig = -1; } }
    /** Knocked down: whoever was on foot or in a rig is towed as the car they came in, next to the rig if they drove one. */
    function fall(c) { if (c.inRig >= 0) { stowRig(c); [c.x, c.y, c.z] = door(c, 'tank'); c.aim = null; } if (c.car !== c.base) setCar(c, c.base); c.foot = 0; c.husk = null; }
    function setCar(c, id) { const K = id === 'tank' ? RIG : (CARS[id] || CARS.vanta); c.car = (id === 'tank' || CARS[id]) ? id : 'vanta'; c.K = K; c.max = K.hp; if (c.hp > c.max) c.hp = c.max; }
    /** Half the width and half the length of what stands there. */
    const sizeOf = (car) => car === 'tank' ? [1.8, 3.8] : CARS[car] && CARS[car].mass >= 1.5 ? [1.4, 2.9] : [1.08, 2.4];
    /** The vehicles a driver on foot cannot walk through, near enough to matter: their own empty car, the rigs, and everybody else's car. */
    function parked(c) {
      const L = []; if (c.husk) L.push(c.husk); for (const r of rigs) if (r.who == null) L.push({ x: r.x, y: r.y, z: r.z, h: r.h, car: 'tank' }); for (const o of cars) if (o !== c && !(o.foot > 0) && (o.state === 'live' || o.state === 'down')) L.push(o);
      return L.filter((o) => Math.abs(o.x - c.x) < 14 && Math.abs(o.z - c.z) < 14 && Math.abs(o.y - c.y) < 3);
    }
    /** Where somebody who wants to stand at (x, z) ends up: beside the vehicles, not in them. r: how wide they are. */
    function beside(c, x, z, r = .42) {
      for (const o of parked(c)) { const [a, b] = sizeOf(o.car), s = Math.sin(o.h), q = Math.cos(o.h), dx = x - o.x, dz = z - o.z, u = dx * q - dz * s, v = dx * s + dz * q, eu = a + r - Math.abs(u), ev = b + r - Math.abs(v); if (eu <= 0 || ev <= 0) continue; const nu = eu < ev ? u + (u < 0 ? -eu : eu) : u, nv = eu < ev ? v : v + (v < 0 ? -ev : ev); x = o.x + nu * q + nv * s; z = o.z - nu * s + nv * q; }
      return [x, z];
    }
    /** The first free place next to the vehicle: at the driver's door, at the other one, behind, in front. */
    function door(c, car) {
      const [a, b] = sizeOf(car), s = Math.sin(c.h), q = Math.cos(c.h);
      for (const far of [.6, 1.3]) for (const [u, v] of [[a + far, .2], [-a - far, .2], [0, -b - far], [0, b + far]]) {
        const x = c.x + u * q + v * s, z = c.z - u * s + v * q, p = WORLD.push(w, x, z, c.y, .5, () => {}); if (hyp(p[0] - x, p[1] - z) > .05) continue; const y = WORLD.floor(w, x, z, c.y + 1).y; if (Math.abs(y - c.y) > 1.1 || y < .6) continue; const t = beside(c, x, z); if (hyp(t[0] - x, t[1] - z) > .05) continue; return [x, y, z];
      }
      return [c.x, c.y, c.z];
    }
    /** Step out of the vehicle on foot, next to it. The window starts, and blood starts to go. */
    function exit(id) {
      const c = by.get(id); if (raid && c && c.state === 'truck') return raid.step(c); if (!c || c.state !== 'live' || c.foot > 0 || c.rise > 0 || !onGround(c) || S.over) return false;
      const car = c.car; if (c.inRig >= 0) stowRig(c); else c.husk = { x: c.x, y: c.y, z: c.z, h: c.h, car: c.car };
      c.foot = FOOT; c.v = 0; c.vy = 0; c.air = false; [c.x, c.y, c.z] = door(c, car); c.aim = null; const H = c.husk; say('exit', { id, x: c.x, z: c.z, at: H && [H.x, H.y, H.z, H.h] }); return true;
    }
    /** Climb into a tank, or back into your own car: whichever is within reach. Stops the blood. */
    function board(c, r) { stowRig(c); c.inRig = r.i; r.who = c.id; c.foot = 0; setCar(c, 'tank'); if (!r.used) c.hp = Math.min(c.max, c.hp + (c.human ? 200 : 60)); r.used = true; c.x = r.x; c.y = r.y; c.z = r.z; c.h = r.h; c.v = 0; c.vy = 0; c.air = false; c.aim = null; c.moved = S.t; say('board', { id: c.id, rig: r.i }); }
    function reclaim(c) { const H = c.husk || { x: c.x, y: c.y, z: c.z, h: c.h, car: c.base }; c.foot = 0; setCar(c, H.car || c.base); c.x = H.x; c.y = H.y; c.z = H.z; c.h = H.h; c.v = 0; c.vy = 0; c.air = false; c.husk = null; c.aim = null; c.moved = S.t; say('reclaim', { id: c.id }); }
    /** want: which one another phone chose (a rig's number, or -1 for the car); without it, the nearest rig and then the car. */
    function enter(id, want) {
      const c = by.get(id); if (raid && c && c.state === 'truck') return raid.seated(c); if (!c || !c.human || c.state !== 'live' || c.foot <= 0 || S.over) return false;
      let best = null, bd = ENTER; for (const r of rigs) { if (want != null && r.i !== want) continue; if (r.who != null && r.who !== id) continue; const d = hyp(r.x - c.x, r.z - c.z); if (d < bd && Math.abs(r.y - c.y) < 4) { bd = d; best = r; } }
      if (best) { board(c, best); return true; } if (want >= 0) return false;
      if (c.husk && hyp(c.husk.x - c.x, c.husk.z - c.z) < ENTER && Math.abs(c.husk.y - c.y) < 4) { reclaim(c); return true; }
      return false;
    }

    // ---------------------------------------------------------------- crates, drops, repairs
    const give = (c, k) => {
      if (k === 'armour') { c.armour = Math.min(50 + 25 * c.up.armour, c.armour + 40); return 'Armour'; } if (k === 'ammo') { c.ammo = Math.min(DRUM * 2, c.ammo + DRUM * .75); return 'Ammo'; } if (k === 'kit') { if (c.kits >= KITS) return give(c, 'armour'); c.kits++; return 'Medkit'; }
      if (k === 'part') { const o = PARTS.filter((p) => c.up[p] < 3); if (!o.length) return give(c, 'armour'); const p = any(o); return part(c, p); } return '';
    };
    const part = (c, p) => { if (c.up[p] >= 3) return give(c, 'armour'); c.up[p]++; return { engine: 'Engine', armour: 'Plating', tyres: 'Tyres', gun: 'Gun mount' }[p] + ' ' + 'I'.repeat(c.up[p]); };
    /**
     * Getting ready on the way in, in the hold of the ship or the helicopter: what goes along, as much as one may carry and no more. k, v:
     * 'gun' [0 on the roof or 1 stowed, which]; 'kit' or something for the bag, how many; 'vest', 'helm' or an attachment, with or without; 'ammo'; 'all' of it.
     */
    const most = (k) => k === 'kit' ? KITS : k === 'beacon' || k === 'call' && S.squad < 2 ? 0 : LOOT.CARRY[k] || 0;
    function gear(id, k, v) {
      const c = by.get(id); if (!raid || !raid.riding(c)) return false; if (k === 'gun') { if (!Array.isArray(v) || !ARMS.isWeapon(v[1]) || v[0] !== 0 && v[0] !== 1) return false; const [a, b] = v[0] ? ['spare', 'weapon'] : ['weapon', 'spare']; if (c[a] === v[1]) return false; if (c[b] === v[1]) { if (!c[a]) return false; c[b] = c[a]; } c[a] = v[1]; return true; }
      if (k === 'all') { for (const q of ['kit', ...LOOT.BAG]) if (most(q)) gear(id, q, most(q)); for (const q of ['vest', 'helm', ...LOOT.MODS]) gear(id, q, true); return gear(id, 'ammo') || true; } if (k === 'ammo') { c.ammo = DRUM * 2; return true; }
      if (k === 'vest' || k === 'helm') { c[k] = !!v; c.armour = 60 + (c.vest ? 25 : 0) + (c.helm ? 15 : 0); return true; } if (LOOT.MODS.includes(k)) { c.mods[k] = !!v; return true; }
      const top = typeof k === 'string' && Object.prototype.hasOwnProperty.call(LOOT.CARRY, k) || k === 'kit' ? most(k) : 0; if (!top || !Number.isFinite(v)) return false; const n = clamp(Math.round(v), 0, top); if (k === 'kit') c.kits = n; else c.bag[k] = n; return true;
    }
    /** The other weapon goes on the roof. Only from the driver's seat: the trunk is shut to whoever is out of the car. */
    function swap(id) { const c = by.get(id); if (!c || c.state !== 'live' || !c.spare || c.foot > 0 || S.over) return false; [c.weapon, c.spare] = [c.spare, c.weapon]; return true; }
    /** A weapon goes up a level for the rest of the match, paid with cards: one on the car, or one the driver carries. In the car only, like all that is in the trunk. */
    function upgrade(id, w) { const c = by.get(id); if (!c || !c.human || c.state !== 'live' || c.foot > 0 || S.over || typeof w !== 'string' || !(ARMS.isWeapon(w) ? w === c.weapon || w === c.spare : POOL.isHand(w))) return false; const n = CARDS.price(c.lv[w]); if (!n || c.cards < n) return false; c.cards -= n; c.lv[w] = (c.lv[w] || 0) + 1; say('upgrade', { id, w, n: c.lv[w], cards: c.cards }); return true; }
    /** Cards from the player's own garage, once in a match. */
    function bring(id, n) { const c = by.get(id); if (!c || !c.human || c.state !== 'live' || c.brought) return false; c.brought = true; c.cards = Math.min(CARDS.HOLD, c.cards + CARDS.whole(n, CARDS.BRING)); return true; }
    /** A rival has one weapon and keeps the better one. A player takes what they choose (take). */
    const arm = (c, id) => { if (RANK[id] < RANK[c.weapon] || id === c.weapon) return give(c, 'ammo'); c.weapon = id; c.ammo = Math.max(c.ammo, DRUM); return ARMS.weapon(id).name; };
    /** What a red crate holds: always one of the top weapons, and one the car does not carry yet if there is any. */
    const top = (c) => { const L = BY[3].filter((id) => id !== c.weapon && id !== c.spare); return any(L.length ? L : BY[3]); };
    function open(c, b) {
      b.open = true; const got = []; if (b.hold && (b.cut || !b.own && b.i >= w.crates.length)) { for (const o of b.hold) for (let k = 0; k < Math.min(o.q || 1, 5); k++) { if (o.k === 'gun') got.push(arm(c, o.id)); else if (o.k === 'kit' || o.k === 'armour' || o.k === 'ammo') got.push(give(c, o.k)); else if (o.k === 'vest' || o.k === 'helm' || o.k === 'potion') got.push(give(c, 'armour')); else if (o.k === 'part') got.push(part(c, o.id)); else if (o.k === 'purse') { c.cards = Math.min(CARDS.HOLD, c.cards + o.q); c.coins = Math.min(CARDS.PURSE, c.coins + o.v); break; } else break; } b.hold = null; if (b.tier > 3) { c.hp = c.max; c.objectives++; } return say('loot', { id: c.id, i: b.i, cards: c.cards, coins: c.coins, got: got.filter(Boolean), big: b.tier > 3, of: null }); }
      b.hold = null; if (b.own) { got.push(arm(c, b.own.weapon), give(c, 'ammo'), give(c, 'armour')); if (b.own.kits) got.push(give(c, 'kit')); if (b.own.parts.length) got.push(part(c, any(b.own.parts))); }
      else { const u = rnd(), k = clamp(b.tier - (u < .45 ? 1 : 0) + (u > .93 ? 1 : 0), 0, 3); got.push(b.tier === 3 ? arm(c, top(c)) : rnd() < .62 ? arm(c, any(BY[k])) : give(c, 'ammo')); got.push(give(c, rnd() < .5 ? 'armour' : 'part')); if (rnd() < .22 + .16 * b.tier) got.push(give(c, rnd() < .5 ? 'kit' : 'part')); }
      const x = b.own ? { cards: b.own.cards || 0, coins: b.own.coins || 0 } : CARDS.find(b.tier, luck), was = [c.cards, c.coins]; c.cards = Math.min(CARDS.HOLD, c.cards + x.cards); c.coins = Math.min(CARDS.PURSE, c.coins + x.coins); if (c.cards > was[0]) got.push(c.cards - was[0] > 1 ? `${c.cards - was[0]} upgrade cards` : 'Upgrade card'); if (c.coins > was[1]) got.push(`${c.coins - was[1]} coins`);
      say('loot', { id: c.id, i: b.i, cards: c.cards, coins: c.coins, got: got.filter(Boolean), big: b.tier > 3, of: b.own ? b.own.who : null });
    }
    // ---- a box to pick from: a Skydrop, or what somebody put out of the trunk. A player takes one thing at a time, and only what they want; a rival takes it all.
    const item = (k, id, q = 1, v = 0) => ({ n: S.items = (S.items || 0) + 1, k, id: id || '', q, v });
    function stock() { const g = BY[3].slice(), a = any(g), r = g.filter((q) => q !== a), h1 = POOL.find(S.pool, 4, rnd), P = S.pool.plain.filter((q) => q !== h1), p1 = any(PARTS), f = CARDS.find(4, rnd); return [item('gun', a), ...(r.length ? [item('gun', any(r))] : []), ...(h1 ? [item('hand', h1)] : []), ...(P.length ? [item('hand', any(P))] : []), item('kit', '', 3), item('vest'), item('helm'), item('part', p1), ...LOOT.some(3, 3, rnd, ['kit', 'vest', 'helm', 'part', 'beacon', ...(S.squad < 2 ? ['call'] : [])]).map((q) => item(...q)), item('fix'), item('purse', '', f.cards, f.coins)]; }
    /** Why this player cannot have that thing now, or nothing at all when they can. */
    function may(id, i, n) {
      const c = by.get(id), b = crates[i]; if (!c || !c.human || c.state !== 'live' || S.over || !b || !b.hold || b.open || b.fall > 0 || hyp(b.x - c.x, b.z - c.z) > REACH || Math.abs(b.y - c.y) > 4) return 'far'; const o = b.hold.find((q) => q.n === n); if (!o) return 'gone';
      if (o.k === 'gun') return o.id === c.weapon || o.id === c.spare ? 'have' : ''; if (o.k === 'kit') return c.kits >= KITS ? 'full' : ''; const top = 50 + 25 * c.up.armour; if (o.k === 'armour') return c.armour >= top ? 'full' : ''; if (o.k === 'vest' || o.k === 'helm') return c[o.k] && c.armour >= top ? 'have' : ''; if (o.k === 'mod') return c.mods[o.id] ? 'have' : ''; if (o.k === 'ammo') return c.ammo >= DRUM * 2 ? 'full' : ''; if (o.k in LOOT.CARRY) return c.bag[o.k] >= LOOT.CARRY[o.k] ? 'full' : ''; if (o.k === 'part') return c.up[o.id] >= 3 ? 'full' : ''; if (o.k === 'fix') return c.hp >= c.max ? 'full' : ''; if (o.k === 'purse') return (!o.q || c.cards >= CARDS.HOLD) && (!o.v || c.coins >= CARDS.PURSE) ? 'full' : ''; return '';
    }
    const told = (c, b, x) => say('stash', Object.assign({ id: c.id, i: b.i, tier: b.tier, at: [b.x, b.y, b.z].map((q) => Math.round(q * 10) / 10), hold: bale(b.hold), has: [c.weapon, c.spare, c.kits, Math.round(c.ammo), { ...c.up }, c.cards, c.coins, LOOT.pack(c)] }, x));
    /** One thing out of a box. A third car weapon takes the place of the stowed one, which stays in the box; was: the stowed weapon a driver leaves for one in the hand. */
    function take(id, i, n, was) {
      if (may(id, i, n)) return false; const c = by.get(id), b = crates[i], o = b.hold.find((q) => q.n === n); let back = null, all = false; b.cut = true;
      if (o.k === 'gun') { if (c.spare) back = item('gun', c.spare, 1, 1); c.spare = o.id; if (!o.v) c.ammo = Math.max(c.ammo, DRUM); all = true; } else if (o.k === 'hand') { if (was !== o.id && POOL.isHand(was)) back = item('hand', was); all = true; } else if (o.k === 'kit') c.kits++; else if (o.k === 'vest' || o.k === 'helm') { c[o.k] = true; c.armour = Math.min(50 + 25 * c.up.armour, c.armour + LOOT.DO[o.k]); } else if (o.k === 'mod') c.mods[o.id] = true; else if (o.k === 'ammo') c.ammo = Math.min(DRUM * 2, c.ammo + DRUM * .5); else if (o.k in LOOT.CARRY) c.bag[o.k]++; else if (o.k === 'armour') c.armour = Math.min(50 + 25 * c.up.armour, c.armour + 40); else if (o.k === 'part') c.up[o.id]++; else if (o.k === 'fix') c.hp = c.max;
      else { const a = Math.min(o.q, CARDS.HOLD - c.cards), d = Math.min(o.v, CARDS.PURSE - c.coins); c.cards += a; c.coins += d; all = true; }
      if (all || --o.q <= 0) b.hold.splice(b.hold.indexOf(o), 1); if (back) b.hold.push(back); if (b.tier > 3 && c.sky !== i) { c.sky = i; c.objectives++; } if (!b.hold.length) b.open = true; told(c, b, { k: o.k, w: o.id, big: b.tier > 3 }); return true;
    }
    /** The little things in a box go along by themselves when somebody comes near: ammo, bandages, cards and coins, as far as there is room. */
    function gather(c, b) {
      const got = []; for (const o of b.hold.slice()) { if (!LOOT.SMALL.includes(o.k)) continue; let n = 0; while (b.hold.includes(o) && !may(c.id, b.i, o.n)) { n++; if (o.k === 'ammo') c.ammo = Math.min(DRUM * 2, c.ammo + DRUM * .5); else if (o.k === 'band') c.bag.band++; else { const a = Math.min(o.q, CARDS.HOLD - c.cards), d = Math.min(o.v, CARDS.PURSE - c.coins); c.cards += a; c.coins += d; o.q = 1; } if (--o.q <= 0) b.hold.splice(b.hold.indexOf(o), 1); } if (n) got.push(o.k); }
      if (!got.length) return; b.cut = true; if (!b.hold.length) b.open = true; told(c, b, { k: 'small', got });
    }
    /** Can this be used now? Whoever is out of the car has only the bandages and what is thrown. */
    const usable = (c, k) => !!c && c.human && c.state === 'live' && !S.over && c.bag[k] > 0 && !(c.foot > 0 && k !== 'band') && (k === 'band' ? c.hp + c.mend < c.max : k === 'potion' ? c.armour < 50 + 25 * c.up.armour : k === 'call' ? cars.some((o) => o.team === c.team && o !== c && (o.state === 'down' || o.state === 'out' && o.how !== 'left')) : k === 'beacon' ? Z.i < ZONES.length - 1 : k === 'drink' || k === 'scan' || k === 'dome');
    /** Something out of the bag. Grenades have a way of their own (lob). */
    function use(id, k) {
      const c = by.get(id), D = LOOT.DO; if (typeof k !== 'string' || !usable(c, k)) return false; let [x, y, z, h] = c.far && c.aim ? c.aim : [c.x, c.y, c.z, c.h]; c.bag[k]--; const e = { id, k };
      if (k === 'band') c.mend += D.band; else if (k === 'potion') c.armour = Math.min(50 + 25 * c.up.armour, c.armour + D.potion); else if (k === 'drink') { c.mend += D.drink; c.rush = D.fast; } else if (k === 'scan') S.sweeps[c.team] = Math.max(S.sweeps[c.team] || 0, S.t + D.scan);
      else if (k === 'dome') { const g = c.inRig >= 0 ? 6 : 4.6; x += Math.sin(h) * g; z += Math.cos(h) * g; const f = WORLD.floor(w, x, z, y + 1.5).y; if (Math.abs(f - y) < 2.5) y = f; Object.assign(e, { x, y, z, h }); field(id, x, y, z, h, D.dome, 'dome'); }
      else if (k === 'beacon') skyDrop(c); else if (k === 'call') { const downs = cars.filter((o) => o.team === c.team && o.state === 'down'), L = fallen(c.team); for (const o of downs) { o.state = 'live'; o.hp = o.max * .4; o.scored = false; o.hits = {}; o.bleed = 0; o.tow = 0; say('up', { id: o.id, by: id }); } c.revives += downs.length + L.length; const at = L.map((o, i) => { const a = h + 1.2 + i * 1.9, px = x + Math.sin(a) * 11, pz = z + Math.cos(a) * 11; return [o.id, px, WORLD.floor(w, px, pz, y + 4).y + 17, pz, h]; }); for (const p of at) back(...p); if (at.length) say('recall', { i: -1, team: c.team, by: [id], at }); }
      e.has = LOOT.pack(c); say('use', e); return true;
    }
    /** A grenade (nade) or a smoke grenade (fog) for the place (x, z): out of the launcher at the back of the car, or thrown by hand. It bursts where it comes down, or on the wall it meets. */
    function lob(id, k, x, z) {
      const c = by.get(id), B = LOOT.LOB; if (!c || !c.human || c.state !== 'live' || S.over || k !== 'nade' && k !== 'fog' || !(c.bag[k] > 0) || c.emp > 0 || c.rise > 0 || S.t - c.lobT < B.wait || ![x, z].every(Number.isFinite)) return false;
      const [cx, cy, cz, h] = c.far && c.aim ? c.aim : [c.x, c.y, c.z, c.h], foot = c.foot > 0, u = foot ? .3 : -.62, r = foot ? 0 : -1.35, x0 = cx + Math.cos(h) * u + Math.sin(h) * r, y0 = cy + (foot ? 1.5 : 1.35), z0 = cz - Math.sin(h) * u + Math.cos(h) * r; let dx = x - x0, dz = z - z0, d = hyp(dx, dz) || 1; const far = clamp(d, B.near, foot ? B.hand : B.far); dx *= far / d; dz *= far / d; d = far;
      const x1 = x0 + dx, z1 = z0 + dz, y1 = WORLD.floor(w, x1, z1, cy + 6).y + .15, T = .45 + d / 44; let H = 1.1 + d * .12; const at = (t) => [x0 + dx * t, y0 + (y1 - y0) * t + 4 * H * t * (1 - t), z0 + dz * t]; let e = -1; const best = { e: -1, H }; for (const k of [1, .45, .12]) {                      // under a roof it goes flatter
        H = (1.1 + d * .12) * k; e = 1; let p = at(0); for (let i = 1; i <= 18; i++) { const q = at(i / 18); if (WORLD.blocked(w, ...p, ...q) || i < 18 && q[1] < WORLD.floor(w, q[0], q[2], q[1] + 1).y) { e = (i - 1) / 18; break; } p = q; } if (e > best.e) { best.e = e; best.H = H; } if (e === 1) break;
      }
      e = best.e; H = best.H;
      c.bag[k]--; c.lobT = S.t; c.guard = 0; const E = at(e), s2 = Math.max(.12, T * e); say('lob', { id, k, a: [x0, y0, z0], b: [x1, y1, z1], T, H, e, has: LOOT.pack(c) }); S.later.push([S.t + s2, () => burst(id, k, E, h)]); return true;
    }
    function burst(id, k, [x, y, z], h) {
      const c = by.get(id), B = LOOT.LOB; if (!c) return; say('burst', { id, k, x, y, z }); if (k === 'fog') { field(id, x, WORLD.floor(w, x, z, y + .5).y, z, h, B.smoke, 'fog'); return; }
      for (const o of cars) { if (o.state !== 'live' && o.state !== 'down' || o !== c && o.team === c.team) continue; const d = Math.hypot(o.x - x, o.y + .8 - y, o.z - z); if (d > B.r || WORLD.blocked(w, x, y + .7, z, o.x, o.y + 1, o.z)) continue; const f = 1 - d / (B.r * 1.35); hurt(o, B.hit * f * (o === c ? .5 : 1), id, 'shock'); shove(o, (o.x - x) / (d || 1) * B.push * f, (o.z - z) / (d || 1) * B.push * f, 4 * f); }
    }
    /** One thing out of the trunk, onto the ground behind the car or into a box that stands there. k: 'kit', 'gun' or 'hand' and w: which weapon. The last car weapon stays on. */
    function toss(id, k, w1) {
      const c = by.get(id); if (!c || !c.human || c.state !== 'live' || c.foot > 0 || S.over) return false; const s = Math.sin(c.h), q = Math.cos(c.h); let b = null; for (let j = w.crates.length; j < crates.length; j++) { const o = crates[j]; if (o.hold && !o.own && !o.open && !(o.fall > 0) && hyp(o.x - c.x, o.z - c.z) < REACH && Math.abs(o.y - c.y) < 4) b = o; } if (b && b.hold.length > 15) return false;
      if (k === 'kit') { if (!c.kits || c.kitT > 0) return false; c.kits--; } else if (k === 'gun') { if (!c.spare || w1 !== c.spare && w1 !== c.weapon) return false; if (w1 === c.weapon) c.weapon = c.spare; c.spare = null; } else if (k === 'hand') { if (!POOL.isHand(w1) || (c.tossed = (c.tossed || 0) + 1) > 20) return false; } else if (typeof k === 'string' && k !== 'band' && LOOT.BAG.includes(k)) { if (!(c.bag[k] > 0)) return false; c.bag[k]--; } else return false;
      if (!b) { const x = c.x - s * 4.4, z = c.z - q * 4.4, clear = land(x, z) && !w.cells[Math.floor((z + HALF) / 32) * WORLD.HN + Math.floor((x + HALF) / 32)].some((o) => WORLD.dist(o, x, z) < 1); b = { i: crates.length, x: clear ? x : c.x, z: clear ? z : c.z, y: c.y, tier: 0, open: false, own: null, hold: [] }; crates.push(b); }
      const o = k !== 'gun' && k !== 'hand' && b.hold.find((e) => e.k === k); if (o) o.q++; else b.hold.push(item(k, k === 'gun' || k === 'hand' ? w1 : '', 1, k === 'gun' ? 1 : 0)); told(c, b, { k, w: w1 || '', out: 1 }); return true;
    }
    /** Every other one, from the first, comes down within sight of a real player (ahead of them, if the ground there allows it), always inside the ring that is coming. The others may land anywhere in it. */
    function skyDrop(called) { const who = called ? [called] : S.dropped % 2 ? cars.filter((c) => c.human && (c.state === 'live' || c.state === 'down')) : [], c = who.length ? any(who) : null; let x = Z.nx, z = Z.nz; for (let k = c ? -80 : 0; k < 60; k++) { const by1 = k < 0, a = by1 ? c.h + (rnd() - .5) * (k < -40 ? 1.8 : 6.283) : rnd() * 6.283, d = called && by1 ? 35 + rnd() * 45 : by1 ? SKY.near[0] + rnd() * (SKY.near[1] - SKY.near[0]) : Math.sqrt(rnd()) * Z.nr * .8, px = (by1 ? c.x : Z.nx) + Math.sin(a) * d, pz = (by1 ? c.z : Z.nz) + Math.cos(a) * d; if (by1 && !called && hyp(px - Z.nx, pz - Z.nz) > Z.nr * .92) continue; if (land(px, pz) && !w.cells[Math.floor((pz + HALF) / 32) * WORLD.HN + Math.floor((px + HALF) / 32)].some((s) => WORLD.dist(s, px, pz) < 5)) { x = px; z = pz; break; } } const b = { i: crates.length, x, z, y: w.height(x, z), tier: 4, open: false, own: null, fall: SKY.fall, hold: stock() }; crates.push(b); falls.push(b); say('drop', { i: b.i, x, z, by: called ? called.id : undefined }); }
    function kit(id) { const c = by.get(id); if (!c || c.state !== 'live' || !c.kits || c.foot > 0 || c.kitT > 0 || c.hp >= c.max) return false; c.kitT = KITTIME; return true; }

    // ---------------------------------------------------------------- abilities
    function power(id) {
      const c = by.get(id); if (!c || c.state !== 'live' || c.foot > 0 || c.rise > 0 || c.cd > 0 || c.emp > 0) return false; const k = c.K.kind, P = POWERS[k]; c.cd = P.cd; c.on = P.last; say('power', { id, k });
      if (k === 'shock') { for (const o of cars) if (o.state === 'live' && o.team !== c.team) { const d = hyp(o.x - c.x, o.z - c.z); if (d < 27) { const f = 1 - d / 34; hurt(o, 30 * f, id, 'shock'); shove(o, (o.x - c.x) / (d || 1) * 17 * f, (o.z - c.z) / (d || 1) * 17 * f, 4.5 * f); } } }
      if (k === 'emp') for (const o of cars) if (o.state === 'live' && o.team !== c.team && hyp(o.x - c.x, o.z - c.z) < 36) { o.emp = 5; hurt(o, 9, id, 'emp'); say('emp', { id: o.id }); }
      if (k === 'scan') c.ammo = Math.max(c.ammo, DRUM);
      if (k === 'swarm') { const o = front(c, 105, .9); if (o) { say('swarm', { id, to: o.id }); S.later.push([S.t + .75, () => { if (o.state === 'live' && !shut(c, o)) hurt(o, 36, id, 'swarm'); }]); } else c.cd = 4; } return true;
    }
    S.later = [];
    // ---------------------------------------------------------------- what a driver can do on foot
    const able = (c) => !!c && c.state === 'live' && !(c.rise > 0) && c.foot > 0 && !!c.skill && c.sk <= 0 && c.emp <= 0 && !S.over;
    function skill(id, way) {
      const c = by.get(id); if (!able(c)) return false; const P = c.skill, k = P.k; let [x, y, z, h] = c.far && c.aim ? c.aim : [c.x, c.y, c.z, c.h]; if (k === 'wall') { x += Math.sin(h) * 2.4; z += Math.cos(h) * 2.4; const f = WORLD.floor(w, x, z, y + 1).y; if (Math.abs(f - y) < 1.6) y = f; }
      const e = { id, k, x, y, z, h }; if (k === 'dash') e.way = Number.isFinite(way) ? ang(way) : h; if (k === 'rush') e.to = cars.filter((o) => o.team === c.team && o.state === 'live' && hyp(o.x - x, o.z - z) < P.r).map((o) => o.id); skilled(e); say('skill', e);
      if (k === 'slam') for (const o of cars) { if (o.state !== 'live' || o.team === c.team || Math.abs(o.y - y) > 4) continue; const d = hyp(o.x - x, o.z - z); if (d > P.r) continue; const f = 1 - d / (P.r * 1.6); hurt(o, 32 * f, id, 'shock'); shove(o, (o.x - x) / (d || 1) * 15 * f, (o.z - z) / (d || 1) * 15 * f, 4.5 * f); } return true;
    }
    /** What a skill changes. Every copy of the match does this for itself when it hears of one. */
    function skilled(e) {
      const c = by.get(e.id), P = c && c.skill; if (!P || P.k !== e.k) return; c.sk = P.cd; c.skT = P.last;
      if (e.k === 'wall' || e.k === 'smoke') field(e.id, e.x, e.y, e.z, e.h, P.last); if (e.k === 'rush') for (const id of e.to || []) { const o = by.get(id); if (o) o.rush = P.last; }
    }
    /** Something that is there for a while: a wall, which goes along with its owner, or a cloud, which stays. One from each driver, and one of each kind out of a box (g: dome or fog). */
    function field(id, x, y, z, h, t, g = '') { const c = by.get(id), P = g === 'dome' ? { k: 'wall', r: 3.6, up: 2.7, last: LOOT.DO.dome } : g === 'fog' ? { k: 'smoke', r: LOOT.LOB.wide, last: LOOT.LOB.smoke } : c && c.skill; if (!c || !P || ![x, y, z, h, t].every(Number.isFinite)) return; const i = S.fields.findIndex((f) => f.id === id && f.g === g); if (i >= 0) S.fields.splice(i, 1); S.fields.push({ id, g, k: P.k, team: c.team, r: P.r, up: P.up || 0, x, y, z, h, t, d: P.last }); }
    /** A wall belongs to whoever put it up: it stays in front of them wherever they go and turn, and goes down with them. */
    function carry(f) {
      const c = by.get(f.id); if (!c || c.state !== 'live') return false; const d = c.inRig >= 0 ? 6 : c.foot > 0 ? 2.4 : 4.6; f.h = c.h; f.x = c.x + Math.sin(c.h) * d; f.z = c.z + Math.cos(c.h) * d; f.y = c.y;
      if (!c.air) { const g = WORLD.floor(w, f.x, f.z, c.y + 1.5).y; if (Math.abs(g - c.y) < 1.6) f.y = g; } return true;
    }
    /** Where along the way from a to b (0 to 1) a shot of this team meets a rival's wall, or -1. */
    function shielded(team, ax, ay, az, bx, by1, bz) {
      let b = -1; for (const f of S.fields) { if (f.k !== 'wall' || f.team === team) continue; const s = Math.sin(f.h), q = Math.cos(f.h), p0 = (ax - f.x) * s + (az - f.z) * q, p1 = (bx - f.x) * s + (bz - f.z) * q; if (p0 * p1 > 0 || p0 === p1) continue; const t = p0 / (p0 - p1), u = (ax + (bx - ax) * t - f.x) * q - (az + (bz - az) * t - f.z) * s, y = ay + (by1 - ay) * t - f.y; if (Math.abs(u) <= f.r && y > -1 && y < f.up && (b < 0 || t < b)) b = t; } return b;
    }
    const shut = (c, o) => S.fields.length > 0 && shielded(c.team, c.x, c.y + 1.6, c.z, o.x, o.y + (o.foot > 0 && o.low ? .5 : .9), o.z) >= 0;
    /** Does a cloud of somebody else's hide b from a? Right next to each other it does not. */
    function veiled(a, b) {
      for (const f of S.fields) { if (f.k !== 'smoke' || f.team === a.team) continue; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = dx * dx + dy * dy + dz * dz; if (l < 25) continue; const t = clamp(((f.x - a.x) * dx + (f.y - a.y) * dy + (f.z - a.z) * dz) / l, 0, 1); if (Math.hypot(a.x + dx * t - f.x, a.y + dy * t - f.y, a.z + dz * t - f.z) < f.r) return true; } return false;
    }
    /** Has somebody of this team found that car with a pulse? */
    const found = (team, o) => cars.some((c) => c.team === team && c.skT > 0 && c.skill.k === 'pulse' && c.state === 'live' && hyp(c.x - o.x, c.z - o.z) < c.skill.r);
    /** Pushes a car. People move themselves, so theirs goes out as an event. */
    function shove(c, x, z, up, turn = 0) { if (c.human) say('shove', { id: c.id, x, z, up, w: turn }); else if (c.foot > 0) { const k = c.alien ? 1 / Math.max(.6, c.K.mass * 1.5) : .8; c.sx = (c.sx || 0) + x * k; c.sz = (c.sz || 0) + z * k; if (up > 1 && !(c.K.mass > 2 && c.alien)) { c.vy = up; c.air = true; } } else { const s = Math.sin(c.h), q = Math.cos(c.h), a = x * s + z * q; c.v = clamp(c.v + a, -15, 75); c.sx = (c.sx || 0) + x - s * a; c.sz = (c.sz || 0) + z - q * a; c.w = clamp((c.w || 0) + turn, -5, 5); if (up > 1) { c.vy = up; c.air = true; } } }
    /** The nearest enemy ahead of a car, within a cone (c is the cosine of its half angle). */
    function front(c, far, cone) { let b = null, bd = far; const s = Math.sin(c.h), q = Math.cos(c.h); for (const o of cars) { if (o.team === c.team || (o.state !== 'live' && o.state !== 'down') || veiled(c, o)) continue; const dx = o.x - c.x, dz = o.z - c.z, d = hyp(dx, dz) * (o.state === 'down' ? 2 : 1); if (d < bd && (dx * s + dz * q) / (hyp(dx, dz) || 1) > cone) { bd = d; b = o; } } return b; }

    // ---------------------------------------------------------------- the drivers nobody is behind
    const roadY = (c) => { if (w.deep && w.decks.some((d) => WORLD.inDeck(d, c.x, c.z) && (d.k === 'cut' || c.y < d.cap))) return true; const n = w.roadAt(c.x, c.z); return n.q && n.d < n.q.w + 1 && !n.q.dirt || Math.abs(c.x - 16) < WORLD.CITY && Math.abs(c.z - 16) < WORLD.CITY; };
    const speedOf = (c) => c.K.top * (1 + .05 * c.up.engine) * (c.onRoad ? 1 : Math.min(.96, c.K.rough + .06 * c.up.tyres)) * (c.on > 0 && c.K.kind === 'surge' ? 1.35 : 1) * (c.emp > 0 ? .55 : 1) * (c.rush > 0 ? 1.18 : 1);
    function goal(c, name, x, z) { const A = c.ai; if (A.goal === name && hyp(A.gx - x, A.gz - z) < (name === 'foe' ? 45 : 12) && (A.path || hyp(x - c.x, z - c.z) < 60)) return; A.goal = name; A.gx = x; A.gz = z; A.path = WORLD.path(w, c.x, c.z, x, z); A.k = 0; if (w.deep) hill(c, x, z); }
    /** On the hill over Deep Station the squares belong to what lies below. */
    function hill(c, x, z) { const A = c.ai, DEEP = w.deep, up = DEEP.under(c.x, c.z) && !DEEP.within(c.x, c.y, c.z), o = DEEP.under(x, z) && cars.find((q) => Math.abs(q.x - x) < .01 && Math.abs(q.z - z) < .01), high = o && !DEEP.within(o.x, o.y, o.z); if (up && high) { A.path = [[x, z]]; return; } if (!up) return; const D = DEEP.down(c.x, c.z), e = D[D.length - 1]; A.path = D.concat(WORLD.path(w, ...e, x, z) || []); }
    const busy = (c, q) => q.cut && cars.some((o) => o.human && o.team === c.team && o.state === 'live' && hyp(o.x - q.x, o.z - q.z) < REACH + 4), lootFor = (c, far) => { let b = null, bd = far; const n = Z.i >= 0 && Z.nr < 1500; for (const q of crates) { if (q.open || q.fall > 0) continue; let d = hyp(q.x - c.x, q.z - c.z) * (q.tier > 3 ? .45 : q.tier === 3 ? .55 : 1.25 - .12 * q.tier); if (d > bd) continue; if (hyp(q.x - Z.nx, q.z - Z.nz) > Z.nr && n || hyp(q.x - Z.x, q.z - Z.z) > Z.r) continue; if (q.no && q.no[c.i] > S.t || busy(c, q)) continue; bd = d; b = q; } return b; };
    /** Whom a rival goes after when nobody is in sight: the nearest one, a little sooner a person, and never a whole crowd after the same one. They stay on whom they have picked. */
    const HUNT = { from: 45, far: 900, near: 420, crowd: 3 };
    function hunt(c) {
      const A = c.ai, old = A.prey, ok = (o, far) => o && o.state === 'live' && o.team !== c.team && S.t - (o.at || 0) > 30 && hyp(o.x - c.x, o.z - c.z) < far && hyp(o.x - Z.x, o.z - Z.z) < Z.r; if (ok(old, HUNT.far * 1.2) && S.t < A.tired) return old;
      let b = null, bd = S.t - (c.at || 0) < 90 ? HUNT.near : HUNT.far; for (const o of cars) { if (o === old || o.alien || !ok(o, HUNT.far)) continue; const d = hyp(o.x - c.x, o.z - c.z) * (o.human ? .6 : 1); if (d >= bd) continue; let n = 0; for (const q of cars) if (q !== c && q.state === 'live' && !q.human && q.team !== c.team && q.ai.prey === o) n++; if (n < (o.human ? HUNT.crowd : 1)) { bd = d; b = o; } } A.tired = S.t + 45; return A.prey = b;
    }
    // Rivals and the tanks: seconds after landing, how far they go for one, how many of them at once (the rest of the six stay free for people), seconds to
    // climb in; the gun: metres it reaches, seconds to load, metres a second, what a shell does and how far round it.
    const CREW = { from: 25, far: 750, most: 3, climb: 1.4, reach: 100, load: 3.4, speed: 160, hit: 40, blast: 7.5 };
    /** The tank a rival could take now: the nearest one nobody else of them is after, and none a person on foot is just walking up to. */
    function rigFor(c) {
      if (c.inRig >= 0 || S.t - (c.at || 0) < CREW.from || c.emp > 0) return null; let n = 0; for (const o of cars) if (o !== c && !o.human && o.state === 'live' && (o.inRig >= 0 || o.ai.goal === 'rig')) n++; if (n >= CREW.most) return null;
      let b = null, bd = CREW.far; for (const q of rigs) { const d = hyp(q.x - c.x, q.z - c.z); if (q.who != null || d >= bd || q.no && q.no[c.i] > S.t || Z.i >= 0 && (hyp(q.x - Z.x, q.z - Z.z) > Z.r - 20 || hyp(q.x - Z.nx, q.z - Z.nz) > Z.nr)) continue; if (cars.some((o) => o !== c && o.state === 'live' && (o.human ? o.foot > 0 && hyp(o.x - q.x, o.z - q.z) < 60 : o.ai.goal === 'rig' && o.ai.rig === q))) continue; bd = d; b = q; } return b;
    }
    /** A person nobody is after draws rivals away from their fights with each other: the longer it stays quiet round them, the further that is heard. Two at first, then three. */
    function called(c) {
      const A = c.ai; let b = null, bd = 1e9; for (const o of cars) { if (!o.human || o.state !== 'live' || o.team === c.team || S.t - (o.at || 0) < 25 || hyp(o.x - Z.x, o.z - Z.z) > Z.r) continue; const d = hyp(o.x - c.x, o.z - c.z); if (A.prey === o && d < 900) return o; if (d >= bd || d > Math.min(900, 180 + 9 * (S.t - Math.max(o.at || 0, o.chased || 0)))) continue; let n = 0; for (const q of cars) if (q !== c && q.state === 'live' && !q.human && q.ai.prey === o && hyp(q.x - o.x, q.z - o.z) < 900) n++; if (n < (S.t - (o.at || 0) < 100 ? HUNT.crowd - 1 : HUNT.crowd)) { b = o; bd = d; } }
      if (b) { b.chased = S.t; A.prey = b; } else if (A.prey && A.prey.human) A.prey = null; return b;
    }
    function think(c) {
      if (c.sentry) return raid ? raid.think(c) : watch(c);
      const A = c.ai, lead = cars.find((q) => q.team === c.team && q.human && q.state === 'live') || cars.find((q) => q.team === c.team && q !== c && q.state === 'live' && q.i < c.i); A.foe = null; const calm = S.t - (c.at || 0) < 45 && S.t - c.hurtT > 5; let bd = calm ? 40 : 190;
      for (const o of cars) { if (o.team === c.team || o.state !== 'live') continue; const d = hyp(o.x - c.x, o.z - c.z); if (d > bd || o.alien && !raid && d > 60 || o.human && S.t - (o.at || 0) < 14 || veiled(c, o)) continue; if (d > 24 && WORLD.blocked(w, c.x, c.y + 1.5, c.z, o.x, o.y + 1, o.z)) continue; bd = d; A.foe = o; }
      if (c.kits && c.inRig < 0 && c.hp < c.max * .55 && !c.kitT && (!A.foe || bd > 90 || S.t - c.hurtT > 4)) kit(c.id);
      const mate = cars.find((q) => q.team === c.team && q.state === 'down'); if (mate && hyp(mate.x - c.x, mate.z - c.z) < 260) return goal(c, 'mate', mate.x, mate.z);
      const edge = hyp(c.x - Z.nx, c.z - Z.nz), n = Z.i >= 0; if (n && (outside(c) || edge > Z.nr * .92 && (!Z.still || Z.t < edge / 33 + 6 + 10 * A.late))) { if (A.goal !== 'zone' || hyp(A.gx - Z.nx, A.gz - Z.nz) > Z.nr) { let x = Z.nx, z = Z.nz; for (let k = 0; k < 12; k++) { const a = rnd() * 6.283, d = rnd() * Z.nr * .7, px = Z.nx + Math.sin(a) * d, pz = Z.nz + Math.cos(a) * d; if (land(px, pz)) { x = px; z = pz; break; } } goal(c, 'zone', x, z); } return; }
      const O = S.orders[c.team], ask = O && O.id !== c.id && S.t - O.t < 40 && A.done !== O ? O : null, aimed = ask && ask.k === 'foe' && by.get(ask.to); if (aimed && aimed.state === 'live' && (!A.foe || bd > 60)) { const d = hyp(aimed.x - c.x, aimed.z - c.z); if (d < 700) { A.foe = d < 130 ? aimed : A.foe; if (d > 34) return goal(c, 'foe', aimed.x, aimed.z); } }
      const weak = c.hp + c.armour < c.max * .3, tank = !weak && !mate && !(A.foe && bd < 60 && !(A.goal === 'rig' && A.rig && hyp(A.rig.x - c.x, A.rig.z - c.z) < 45)) && !(lead && lead.human) && !raid ? rigFor(c) : null; if (tank) { A.rig = tank; A.foe = null; return goal(c, 'rig', tank.x, tank.z); } const man = weak || mate || A.foe && bd < 45 && S.t - c.hurtT < 3 ? null : called(c); if (man && man !== A.foe) { const d = hyp(man.x - c.x, man.z - c.z); if (d < 190 && !veiled(c, man) && !WORLD.blocked(w, c.x, c.y + 1.5, c.z, man.x, man.y + 1, man.z)) { A.foe = man; bd = d; } else { A.foe = null; return goal(c, 'foe', man.x, man.z); } } if (raid && A.foe && bd < 34) { if (A.vs !== A.foe) { A.vs = A.foe; A.vt = S.t; } if (S.t - Math.max(A.vt, c.hurtT, A.foe.hurtT) > 15) A.foe = null; } if (A.foe && !(A.prey && A.prey.human && A.prey.state === 'live')) { A.prey = A.foe; A.tired = S.t + 20; } if (A.foe && !(weak && bd > 45)) { if (bd > (c.inRig >= 0 ? 65 : 34)) return goal(c, 'foe', A.foe.x, A.foe.z); A.goal = 'close'; A.path = null; return; }
      if (ask && ask.k !== 'foe' && hyp(ask.x - c.x, ask.z - c.z) < 1400) { if (hyp(ask.x - c.x, ask.z - c.z) > 16) return goal(c, 'order', ask.x + (c.i % 4 - 1.5) * 6, ask.z + (c.i % 2 - .5) * 9); A.done = ask; }
      if (S.squad > 1 && Z.i < RECALL.shut && fallen(c.team).length) { let s = null, sd = lead && lead.human ? 380 : 950; for (const q of recalls) { const d = hyp(q.x - c.x, q.z - c.z); if (d < sd && q.cool < d / 34 && hyp(q.x - Z.x, q.z - Z.z) < Z.r - 20) { sd = d; s = q; } } if (s && !cars.some((q) => q !== c && q.team === c.team && q.state === 'live' && hyp(q.x - s.x, q.z - s.z) < s.r)) return goal(c, 'recall', s.x, s.z); if (s && sd > 45) return goal(c, 'guard', s.x + 26 * Math.sin(c.i), s.z + 26 * Math.cos(c.i)); if (s) { A.goal = 'watch'; A.path = null; return; } }
      if (raid && raid.mission(c, lead)) return; if (lead && hyp(lead.x - c.x, lead.z - c.z) > (lead.human ? raid ? 38 : 75 : 110)) return goal(c, 'lead', lead.x + rng(-14, 14), lead.z + rng(-14, 14));
      if (c.hp < c.max * .5 && !c.kits) { let s = null, d = 420; for (const q of stations) { const e = hyp(q.x - c.x, q.z - c.z); if (q.left > 40 && e < d && hyp(q.x - Z.nx, q.z - Z.nz) < Z.nr) { d = e; s = q; } } if (s) return goal(c, 'repair', s.x, s.z); }
      if (A.home && !A.been) { if (hyp(A.home.x - c.x, A.home.z - c.z) < 150) A.been = true; else return goal(c, 'home', A.home.x, A.home.z); }
      // First a weapon, then the hunt: from then on only what lies close by is picked up on the way.
      const prey = !raid && !weak && S.t - (c.at || 0) > HUNT.from && !(lead && lead.human && hyp(lead.x - c.x, lead.z - c.z) > 60) ? hunt(c) : null, b = lootFor(c, prey ? 70 : lead ? 170 : 620); if (prey && !b) return goal(c, 'foe', prey.x, prey.z); if (b) { A.box = b; return goal(c, 'loot', b.x, b.z); }
      if (A.goal !== 'roam' || !A.path || hyp(A.gx - c.x, A.gz - c.z) < 40) { for (let k = 0; k < 10; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * Math.min(Z.nr * .85, 900), x = Z.nx + Math.sin(a) * d, z = Z.nz + Math.cos(a) * d; if (land(x, z)) return goal(c, 'roam', x, z); } }
    }
    function drive(c, dt) {
      const A = c.ai, K = c.K; let tx, tz, want = speedOf(c), hold = false; c.onRoad = roadY(c); A.think -= dt; if (A.think <= 0) { A.think = .55 + rnd() * .5; think(c); }
      const foe = A.foe && A.foe.state === 'live' ? A.foe : null, slow = legs.halt(c, foe); if (c.foot > 0) return; if (slow != null) want = Math.min(want, slow);
      if (A.goal === 'rig') { const q = A.rig; if (!q || q.who != null) { A.goal = ''; A.path = null; A.think = 0; A.up = 0; } else if (hyp(q.x - c.x, q.z - c.z) < ENTER && Math.abs(q.y - c.y) < 4 && Math.abs(c.v) < 4 && !c.air) { A.up = (A.up || 0) + dt; if (A.up > CREW.climb) { board(c, q); A.up = 0; A.goal = ''; A.path = null; A.think = .2; A.lock = 0; c.load = 1.5; A.px = c.x; A.pz = c.z; A.pt = S.t; } } else A.up = 0; }
      if (A.goal === 'close' && foe && foe.alien) { const d = hyp(foe.x - c.x, foe.z - c.z), round = Math.min(27, ARMS.weapon(c.weapon).reach * .75), a = Math.atan2(c.x - foe.x, c.z - foe.z) + (A.late < .5 ? .8 : -.8), ram = foe.K.mass < 1 && d > 15 && (c.i + Math.floor(S.t / 5)) % 2; tx = ram ? foe.x : foe.x + Math.sin(a) * round; tz = ram ? foe.z : foe.z + Math.cos(a) * round; want = Math.min(want, ram ? 27 : 21); }      // an alien: round it at a distance, and now and then right over it
      else if (A.goal === 'close' && foe) { const d = hyp(foe.x - c.x, foe.z - c.z), lead = Math.min(1.1, d / 45); tx = foe.x + Math.sin(foe.h) * foe.v * lead; tz = foe.z + Math.cos(foe.h) * foe.v * lead; if (c.inRig >= 0) want = d < 14 ? 24 : clamp((d - 24) * .6, 5, 18); else if (c.K.mass > 1.15 || c.on > 0 && K.kind === 'surge') want = Math.min(want, foe.v + 16); else { const s = A.late < .5 ? 1 : -1; tx += Math.cos(foe.h) * s * 9; tz -= Math.sin(foe.h) * s * 9; want = clamp(foe.v + (d - 17) * .8, 7, want); } }
      else if (A.path && A.path.length) {
        let p = A.path[A.k], d = hyp(p[0] - c.x, p[1] - c.z); while (A.k < A.path.length - 1 && (d < 11 + c.v * .16 || hyp(A.path[A.k + 1][0] - c.x, A.path[A.k + 1][1] - c.z) < hyp(A.path[A.k + 1][0] - p[0], A.path[A.k + 1][1] - p[1]))) { A.k++; p = A.path[A.k]; d = hyp(p[0] - c.x, p[1] - c.z); } tx = p[0]; tz = p[1];
        const last = A.k >= A.path.length - 1; if (!last) { const n = A.path[A.k + 1], t = Math.abs(ang(Math.atan2(n[0] - p[0], n[1] - p[1]) - Math.atan2(tx - c.x, tz - c.z))); if (t > .45) want = Math.min(want, mix(30, 13, clamp((t - .45) / 1.1, 0, 1)) + d * .45); } else { if (A.goal === 'loot' || A.goal === 'home' || A.goal === 'lead') want = Math.min(want, 9 + d * .55); const stay = A.goal === 'mate' || A.goal === 'repair' || A.goal === 'recall' || A.goal === 'rig'; if (stay) { want = Math.min(want, d * .45); hold = d < (A.goal === 'recall' ? 3.5 : 5); } if (d < 7 && !stay) { A.path = null; A.think = 0; } }
      } else if (A.goal === 'watch') { tx = c.x + Math.sin(c.h) * 30; tz = c.z + Math.cos(c.h) * 30; hold = true;
      } else { tx = c.x + Math.sin(c.h) * 30; tz = c.z + Math.cos(c.h) * 30; want = Math.min(want, 18); }
      let dh = ang(Math.atan2(tx - c.x, tz - c.z) - c.h); const near = hyp(tx - c.x, tz - c.z), s = Math.sin(c.h), q = Math.cos(c.h);
      A.see -= dt; if (A.see <= 0) { A.see = .09; const len = 9 + Math.abs(c.v) * .62, a = !c.air && c.v > 2 && WORLD.ahead(w, c.x, c.z, c.y, s, q, len, c.inRig >= 0 ? 2 : 1.7); if (a) { const f = 1 - a.t; A.turn = -a.side * (.35 + f * 1.3); A.want = 9 + a.t * len * 1.25; } else { A.turn *= .5; A.want = 0; if (!c.air && w.height(c.x + s * len, c.z + q * len) < 1.2 && WORLD.floor(w, c.x + s * len, c.z + q * len, c.y).y < 1.2) A.want = 8; } }
      if (A.turn && Math.abs(dh) < 1.5) dh = clamp(dh + A.turn, -1.6, 1.6); if (A.want) want = Math.min(want, A.want); if (Math.abs(dh) > .35) want = Math.min(want, mix(34, 11, clamp((Math.abs(dh) - .35) / 1.1, 0, 1)));
      if (A.back > 0) { A.back -= dt; want = -9; dh = A.side; } if (hold) want = 0; if (slow != null) { want = Math.min(want, slow); if (slow < 5) A.back = 0; }
      if (!c.air) {
        const up = K.acc * (1 + .07 * c.up.engine) * (c.onRoad ? 1 : .86) * (1 - .8 * Math.max(0, c.v) / (speedOf(c) + 8)); c.v += clamp(want - c.v, -23 * dt, up * dt); const st = clamp(dh * 2.6, -1, 1), g = 1.05 * K.grip * holds(c), rate = Math.min(1.75 * Math.abs(c.v) / (Math.abs(c.v) + 7), 15.5 * g / Math.max(5, Math.abs(c.v))); A.yaw = mix(A.yaw || 0, st * rate * Math.sign(c.v || 1), Math.min(1, dt * 7)); c.h = ang(c.h + A.yaw * dt * (1 - Math.min(1, Math.abs(c.w || 0) / 2.5)));
      }
      if (c.w) { c.h = ang(c.h + c.w * dt); if (!c.air) c.w *= Math.max(0, 1 - 2.6 * dt); if (Math.abs(c.w) < .03) c.w = 0; }                 // struck: it spins until the tyres hold again
      const x0 = c.x, z0 = c.z; c.x += Math.sin(c.h) * c.v * dt + (c.sx || 0) * dt; c.z += Math.cos(c.h) * c.v * dt + (c.sz || 0) * dt; c.sx = (c.sx || 0) * Math.max(0, 1 - 3 * dt); c.sz = (c.sz || 0) * Math.max(0, 1 - 3 * dt);
      ground(c, dt); c.dist += hyp(c.x - x0, c.z - z0);
      if (S.t - A.pt > 1.4) { const m = hyp(c.x - A.px, c.z - A.pz); if (m < 2.2 && Math.abs(want) > 5 && A.back <= 0 && !hold && c.emp <= 0) { A.back = .9 + rnd() * .6; A.side = rnd() < .5 ? -1 : 1; if (++A.stuck > 2) { A.stuck = 0; if (A.goal === 'rig' && A.rig) (A.rig.no || (A.rig.no = {}))[c.i] = S.t + 60; if (A.goal === 'loot' && A.box) { (A.box.no || (A.box.no = {}))[c.i] = S.t + 40; } A.path = null; A.goal = ''; A.think = .5; if (A.jam++ > 2) { A.jam = 0; free(c); } } } else if (m > 9) { A.stuck = 0; A.jam = 0; } A.px = c.x; A.pz = c.z; A.pt = S.t; }
      if (near < 0) return; if (c.inRig >= 0) cannon(c, foe, dt); else shootAI(c, foe, dt);
    }
    /** A rival's tank fires: at the place the other one is on the way to, never quite right, and the shell takes its time. Whoever turns or brakes is not there any more. */
    function cannon(c, foe, dt) {
      const A = c.ai; c.load = Math.max(0, (c.load || 0) - dt); if (!foe || c.safe > S.t || c.emp > 0 || c.kitT > 0 || veiled(c, foe)) { A.lock = 0; return; } const d = hyp(foe.x - c.x, foe.z - c.z); if (d > CREW.reach) { A.lock = 0; return; }
      A.lock = (A.lock || 0) + dt; if (c.load > 0 || A.lock < 1.1 * (foe.human ? hard.think : 1)) return; if (WORLD.blocked(w, c.x, c.y + 2.1, c.z, foe.x, foe.y + .9, foe.z)) { c.load = .4; return; }
      const T = d / CREW.speed, off = (1 + d * .045 + Math.abs(foe.v) * .06) * Math.sqrt(rnd()), a = rnd() * 6.283, x = foe.x + Math.sin(foe.h) * foe.v * T + Math.sin(a) * off, z = foe.z + Math.cos(foe.h) * foe.v * T + Math.cos(a) * off, y = foe.air ? foe.y : WORLD.floor(w, x, z, foe.y + 1).y; c.load = CREW.load * rng(.95, 1.35) * (foe.human ? hard.think : 1); say('shell', { id: c.id, to: foe.id, x, y, z });
      S.later.push([S.t + T, () => { for (const o of cars) { if (o === c || o.team === c.team || o.state !== 'live' && o.state !== 'down' || Math.abs(o.y - y) > 5) continue; const e = hyp(o.x - x, o.z - z); if (e > CREW.blast || shut(c, o)) continue; const k = e < 1.8 ? 1 : .75 * (1 - e / CREW.blast); hurt(o, CREW.hit * k * (o.human ? hard.harm : .42), c.id, 'gun'); if (o.state === 'live') shove(o, (o.x - x) / (e || 1) * 5 * k, (o.z - z) / (e || 1) * 5 * k, 0); } }]);
    }
    /** How well the tyres hold where this car is: 1 on a road. Better tyres help most where it is worst. */
    const holds = (c) => { if (c.onRoad) return 1; const s = BODY.SOIL[WORLD.soil(c.x, c.z, c.y)][0]; return s + (1 - s) * .22 * c.up.tyres; };
    /** A post or a cactus goes down. a: which way it falls. */
    function knock(id, i, a) { const c = by.get(id), s = w.solids[i]; if (!c || !s || !s.loose || w.fallen.has(i) || !Number.isFinite(a) || hyp(c.x - s.x, c.z - s.z) > 45) return false; w.fallen.add(i); say('knock', { id, i, a: Math.round(a * 100) / 100 }); return true; }
    /** Somebody wedged where no driving helps is put on the nearest good spot. */
    function free(c) {
      const N = WORLD.HN, i0 = Math.floor((c.x + HALF) / 32), j0 = Math.floor((c.z + HALF) / 32); let b = null, bd = 1e9;
      for (let r = 3; b == null && r < N * 2; r *= 2) for (let j = Math.max(0, j0 - r); j <= Math.min(N - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(N - 1, i0 + r); i++) { const p = j * N + i; if (!(w.cost[p] > 0) || w.cost[p] > 3) continue; const d = hyp(w.wayX[p] - c.x, w.wayZ[p] - c.z); if (d < bd) { bd = d; b = p; } }
      if (b != null) { c.x = w.wayX[b]; c.z = w.wayZ[b]; c.y = WORLD.floor(w, c.x, c.z, w.seal[b] || w.deep && w.axis[b] ? 8 : w.height(c.x, c.z) + 1).y; c.v = 0; c.aim = null; }
    }
    function ground(c, dt) {
      const p = WORLD.push(w, c.x, c.z, c.y, c.inRig >= 0 ? 1.8 : 1.45, (nx, nz, e, s) => { const into = -(Math.sin(c.h) * nx + Math.cos(c.h) * nz) * c.v; if (s.loose && into > 5 && knock(c.id, s.i, c.h)) { c.v *= .9; return true; } if (into > 2) { if (into > 13 && c.state === 'live') hurt(c, (into - 13) * .55, null, 'crash'); c.v -= into * .9 * Math.sign(c.v || 1) * (into > 6 ? 1 : .6); if (!c.human) c.h = ang(c.h + ((nx * Math.cos(c.h) - nz * Math.sin(c.h)) > 0 ? 1 : -1) * Math.min(.05, into * .006)); } }); c.x = p[0]; c.z = p[1]; const f = WORLD.floor(w, c.x, c.z, c.y); c.deck = f.d; settle(c, f.y, dt); WORLD.lid(w, c); c.v = WADE.slow(c.v, WADE.depth(w.height(c.x, c.z), c.y), dt); if (c.y < -WADE.AFLOAT) { c.wet += dt; c.v *= Math.max(0, 1 - 2.5 * dt); if (c.wet > 1.6) { c.wet = 0; hurt(c, 25, null, 'water'); if (c.state === 'live') free(c); } } else c.wet = 0;
    }
    function shootAI(c, foe, dt) {
      c.gunT -= dt; if (!foe || c.safe > S.t || c.emp > 0 || c.kitT > 0) return; const W = ARMS.weapon(c.weapon), dx = foe.x - c.x, dz = foe.z - c.z, d = hyp(dx, dz), far = W.reach * 1.1, A = c.ai, face = (dx * Math.sin(c.h) + dz * Math.cos(c.h)) / (d || 1);
      if (c.cd <= 0 && c.hp < c.max * .95 && (d < 24 || (c.K.kind === 'swarm' && d < 90 && face > .9) || c.K.kind === 'surge' && d > 40 && d < 90 && face > .95) && rnd() < dt * 1.2) power(c.id);
      if (d > far || face < (foe.alien ? -2 : .35) || veiled(c, foe)) { A.lock = 0; return; } A.lock = (A.lock || 0) + dt; if (A.lock < (foe.human ? .6 * hard.think : .5)) return;
      if (c.burst <= 0) { A.rest = (A.rest || 0) - dt; if (A.rest > 0) return; c.burst = rng(.7, 1.6); } c.burst -= dt; if (c.burst <= 0) A.rest = rng(.35, 1.1) * (foe.human ? .75 * hard.think : .8); if (c.gunT > 0 || c.ammo < W.use) { if (c.ammo < W.use) { c.dry = (c.dry || 0) + dt; if (c.dry > 6) { c.dry = 0; c.ammo = DRUM * .5; } } return; }
      c.gunT = Math.max(W.cd, .11); c.ammo = Math.max(0, c.ammo - W.use * (c.gunT / W.cd)); const aim = clamp((foe.human ? .80 : .74) - .42 * d / far - Math.min(.24, Math.abs(foe.v) * .0062) - (foe.air ? .15 : 0) - (foe.foot > 0 && foe.low ? .08 : 0), .1, .8) * (foe.skT > 0 && foe.foot > 0 && foe.skill.k === 'dash' ? .3 : 1), yes = rnd() < aim && !shut(c, foe); say('shot', { id: c.id, to: foe.id, w: c.weapon, hit: yes });
      if (yes) { if (WORLD.blocked(w, c.x, c.y + 1.6, c.z, foe.x, foe.y + (foe.foot > 0 && foe.low ? .5 : .9), foe.z)) return; hurt(foe, HIT * W.n * W.hit * (c.gunT / W.cd) * (W.n > 1 ? .55 : 1) * (1 + .12 * c.up.gun) * (foe.human ? hard.harm * .70 : foe.inRig >= 0 ? 1 : .46) * (c.sentry ? S.squad > 1 ? 1.2 : .55 : 1), c.id, 'gun'); if (W.push) shove(foe, dx / d * W.push * .5, dz / d * W.push * .5, 0); }
    }

    // ---------------------------------------------------------------- cars against cars
    const SPIN = .5, part2 = (c) => ({ x: c.x, z: c.z, h: c.h, vx: Math.sin(c.h) * c.v + (c.sx || 0), vz: Math.cos(c.h) * c.v + (c.sz || 0), w: c.w || 0, m: c.K.mass, ...box(c.car) });
    /** How big it is in a crash. A tank is not a car with another picture: twice as wide, and half as long again. */
    const TANKBOX = { hl: 3.75, hw: 1.75 }, BIGBOX = { hl: 2.6, hw: 1.15 }, CARBOX = { hl: 2.2, hw: .95 }; function box(car) { return car === 'tank' ? TANKBOX : CARS[car] && CARS[car].mass >= 1.5 ? BIGBOX : CARBOX; }
    /** What stands there with nobody in it: empty tanks, and cars whose driver is out on foot. Nothing moves them. */
    function empties(c, r = 13) {
      const L = [], add = (o, car) => { if (Math.abs(o.x - c.x) < r && Math.abs(o.z - c.z) < r && Math.abs(o.y - c.y) < (car === 'tank' ? 2.4 : 1.5)) L.push({ x: o.x, z: o.z, h: o.h, vx: 0, vz: 0, w: 0, m: 1e6, ...box(car) }); };
      for (const q of rigs) if (q.who == null) add(q, 'tank'); for (const o of cars) if (o !== c && o.husk && o.foot > 0 && o.state === 'live') add(o.husk, o.husk.car); return L;
    }
    /** A car against one of those: it stops, or slides off. The phone of a player does this for its own car (game/src/riftfall.js). */
    function bars() {
      for (const c of cars) {
        if (c.human || c.state !== 'live' && c.state !== 'down' || c.foot > 0) continue; for (const o of empties(c)) {
          const mx = c.lx == null ? 0 : c.lx - c.x, mz = c.lx == null ? 0 : c.lz - c.z, X = BODY.crash(part2(c), o, mx * mx + mz * mz > 49 ? 0 : mx, mx * mx + mz * mz > 49 ? 0 : mz); if (!X) continue;
          c.x -= X.c.nx * X.c.pen; c.z -= X.c.nz * X.c.pen; if (X.close < .5) continue; shove(c, X.a[0], X.a[1], 0, X.a[2] * SPIN); if (X.close > 13 && c.state === 'live') hurt(c, (X.close - 13) * .55, null, 'crash');
          if (!c.inRig || c.inRig < 0) { const s = (Math.cos(c.h) * X.c.nx - Math.sin(c.h) * X.c.nz) > 0 ? -1 : 1; c.h = ang(c.h + s * .05); }      // a rival steers round it instead of leaning on it
        }
      }
    }
    function crashes() {
      const A = cars; for (let i = 0; i < A.length; i++) { const a = A[i]; if (a.state !== 'live' && a.state !== 'down' || a.foot > 0 || a.through) continue; for (let j = i + 1; j < A.length; j++) { const b = A[j]; if (b.state !== 'live' && b.state !== 'down' || b.foot > 0 || b.through) continue; const dx = b.x - a.x, dz = b.z - a.z; if (dx > 9 || dx < -9 || dz > 9 || dz < -9 || Math.abs(a.y - b.y) > (a.inRig >= 0 || b.inRig >= 0 ? 2.4 : 1.6)) continue; let mx = 0, mz = 0; if (a.lx != null && b.lx != null) { mx = dx - b.lx + a.lx; mz = dz - b.lz + a.lz; if (mx * mx + mz * mz > 49) mx = mz = 0; } if (dx * dx + dz * dz > ((a.inRig >= 0 ? 4.2 : 2.9) + (b.inRig >= 0 ? 4.2 : 2.9) + hyp(mx, mz)) ** 2) continue; const P = part2(a), Q = part2(b), X = BODY.crash(P, Q, mx, mz); if (!X) continue;
        const { nx, nz } = X.c, ma = a.K.mass, mb = b.K.mass, over = X.c.pen, va = P.vx * nx + P.vz * nz, vb = Q.vx * nx + Q.vz * nz, close = X.close;
        const fa = a.human && b.human ? .5 : a.human ? 0 : b.human ? 1 : mb / (ma + mb); a.x -= nx * over * fa; a.z -= nz * over * fa; b.x += nx * over * (1 - fa); b.z += nz * over * (1 - fa); if (close < 1.5) continue;
        const up = close > 15 ? Math.min(4.2, 1.2 + (close - 15) * .16) : 0; shove(a, X.a[0], X.a[1], va < -vb ? up * mb / ma : 0, X.a[2] * SPIN); shove(b, X.b[0], X.b[1], va < -vb ? 0 : up * ma / mb, X.b[2] * SPIN); if (close > 6 && S.t - (a.bump || -9) > .5) { a.bump = b.bump = S.t; const k = (c) => c.on > 0 && c.K.kind === 'surge' ? 2.4 : 1, base = (close - 5) * (a.human || b.human ? .85 : .58), onA = va < -vb; say('bump', { a: a.id, b: b.id, x: X.c.x, z: X.c.z, n: close, nx, nz }); hurt(b, base * ma / mb * (onA ? .75 : 1.15) * k(a) * (b.human ? hard.harm : 1), a.id, 'ram'); hurt(a, base * mb / ma * (onA ? 1.15 : .75) * k(b) * (a.human ? hard.harm : 1), b.id, 'ram'); }
      } }
    }

    // ---------------------------------------------------------------- one step
    /** Somebody on another phone: their car goes on as it last did until the next word from them, and rolls to a stop when none comes. */
    function trail(c, dt) {
      const A = c.aim, age = S.t - (c.moved == null ? -9 : c.moved); if (A && age < .8) { A[0] += Math.sin(A[3]) * A[4] * dt; A[2] += Math.cos(A[3]) * A[4] * dt; const k = 1 - Math.exp(-12 * dt), d = hyp(A[0] - c.x, A[2] - c.z); if (d > 14) { c.x = A[0]; c.y = A[1]; c.z = A[2]; } else { c.x += (A[0] - c.x) * k; c.y += (A[1] - c.y) * k; c.z += (A[2] - c.z) * k; } c.h = ang(c.h + ang(A[3] - c.h) * k); c.v = A[4]; return; }
      c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), (1.4 + Math.abs(c.v) * .05) * dt); c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt; ground(c, dt);
    }
    /** Rift Gates and lifts. Every copy of the match runs these for itself. */
    function machines(dt) {
      for (const c of cars) { if (c.sk > 0) c.sk = Math.max(0, c.sk - dt); if (c.skT > 0) c.skT = Math.max(0, c.skT - dt); if (c.rush > 0) c.rush = Math.max(0, c.rush - dt); } for (let i = S.fields.length - 1; i >= 0; i--) { const f = S.fields[i]; if ((f.t -= dt) <= 0 || f.k === 'wall' && !carry(f)) S.fields.splice(i, 1); }
      for (const r of rifts) { if (r.open > 0) { r.open -= dt; if (r.open <= 0) { r.open = 0; r.cool = GATE.rest; } } else r.cool = Math.max(0, r.cool - dt); }
      for (const q of w.lifts) {
        // Somebody on it: up it goes. It comes back when the roof end is empty, when somebody drives on again up there, or when somebody waits below.
        let top = false, low = false; for (const c of cars) if ((c.state === 'live' || c.state === 'down') && Math.abs(c.x - q.x) < 9 && Math.abs(c.z - q.z) < 9 && WORLD.onLift(q, c.x, c.z)) { if (c.y > q.y - 2.4 && c.y < q.y + 2.4) top = true; else if (c.y < q.y) low = true; }
        q.on = top ? q.on + dt : 0; if (q.go) { q.up = clamp(q.up + q.go * dt * LIFTS / (q.top - q.base), 0, 1); if (q.up === 0 || q.up === 1) { q.go = 0; q.off = !top; q.on = 0; q.idle = 0; } }
        else { if (!top) q.off = true; q.idle = top ? 0 : (q.idle || 0) + dt; if (q.up === 0) { if (q.off && q.on > .6) q.go = 1; } else if (q.off && q.on > .6 || !top && (q.idle > 5 || low && q.idle > .4)) q.go = -1; }
        q.y = q.base + (q.top - q.base) * q.up;
      }
    }
    const gone1 = (g, more = 0) => Z.i >= 0 && hyp(g.x - Z.x, g.z - Z.z) > Z.r + more;
    /** 'ready', 'open' (somebody just went through), 'rest', or 'shut' for good: one of the two ends is outside the zone. */
    const rift = (i) => { const g = w.gates[i], r = rifts[i >> 1]; return gone1(g) || gone1(w.gates[g.to]) ? 'shut' : r.open > 0 ? 'open' : r.cool > 0 ? 'rest' : 'ready'; };
    /** The gate a step from a to b goes through, or -1. */
    const through = (ax, az, bx, bz, y) => { for (const g of w.gates) { const x = ax - g.x, z = az - g.z; if (x > 60 || x < -60 || z > 60 || z < -60) continue; const p = x * g.s + z * g.c, q = (bx - g.x) * g.s + (bz - g.z) * g.c; if (p * q > 0 || p === q) continue; const k = p / (p - q), o = (x + (bx - ax) * k) * g.c - (z + (bz - az) * k) * g.s; if (Math.abs(o) < GATE.half && y > g.y - 2 && y < g.y + 9) return g.i; } return -1; };
    /** Somebody drives or runs through gate i: out of the other one, as fast as they went in. */
    function gate(id, i) {
      const c = by.get(id), g = w.gates[i]; if (!c || !g || c.state !== 'live' || S.over) return false; const r = rifts[i >> 1], late = c.far ? 1.5 : 0;
      // Another phone's clock is a moment off, and its driver is already through: what was open or ready a second and a half around now counts.
      let s = rift(i); if (late && s === 'shut' && !gone1(g, 45) && !gone1(w.gates[g.to], 45)) s = r.open > 0 ? 'open' : r.cool > 0 ? 'rest' : 'ready'; if (late && s === 'rest') s = r.cool < late ? 'ready' : r.cool > GATE.rest - late ? 'open' : s; if (s === 'shut' || s === 'rest') return false; if (hyp(c.x - g.x, c.z - g.z) > (c.far ? 70 : 25)) return false;
      const o = w.gates[g.to], way = c.v < 0 ? c.h + Math.PI : c.h, a = ang(way - g.ry), rel = Math.abs(a) > Math.PI / 2 ? ang(a - Math.PI) : a, side = clamp((c.x - g.x) * g.c - (c.z - g.z) * g.s, -3, 3), x0 = c.x, z0 = c.z; if (s === 'ready') { r.open = GATE.open; r.cool = 0; }
      c.h = ang(o.ry + clamp(rel, -.6, .6)); c.v = Math.abs(c.v); c.x = o.x + o.s * 3 + o.c * side; c.z = o.z + o.c * 3 - o.s * side; c.y = w.height(c.x, c.z) + .05; c.vy = 0; c.air = false; c.aim = null; c.moved = S.t; c.safe = S.t + GATE.safe; c.deck = null; if (c.ai) { c.ai.path = null; c.ai.goal = ''; c.ai.px = c.x; c.ai.pz = c.z; }
      say('gate', { id, a: i, b: g.to }); return true;
    }
    function tick(dt) {
      if (S.over || !(dt > 0)) return; dt = Math.min(dt, .06); S.t += dt;
      if (!truck.gone) { rideTo(Math.min(span, truck.s + PACE * dt)); if (!truck.open && truck.s > 200) { truck.open = true; say('open', {}); } for (const c of cars) if (c.state === 'truck') { seat(c); if (!c.human && truck.open && (raid ? raid.jump(c) : truck.s >= c.ai.jump)) deploy(c.id); } if (truck.s > span - 130) { const c = cars.find((q) => q.state === 'truck'); if (!c) { truck.gone = true; say('gone', {}); } else if (S.t > (S.off || 0)) { S.off = S.t + .12; deploy(c.id); } } }
      if (raid) { raid.tick(dt); if (S.over) return; } else zoneTick(dt); while (!raid && S.dropped < DROPS.length && S.t > DROPS[S.dropped]) { S.dropped++; skyDrop(); } for (const b of falls) if (b.fall > 0) { b.fall -= dt; if (b.fall <= 0) { b.fall = 0; say('landed', { i: b.i }); } }
      if (S.later.length) S.later = S.later.filter(([t, f]) => t > S.t || f());
      for (const c of cars) {
        if (hoist(c, dt)) continue; if (c.state === 'live') { if (!c.human) { const x0 = c.x, z0 = c.z; if (c.alien) legs.move(c, dt); else if (c.off) raid.ashore(c, dt); else if (c.foot > 0) legs.afoot(c, dt); else drive(c, dt); if (hyp(c.x - x0, c.z - z0) < 8) { const g = through(x0, z0, c.x, c.z, c.y); if (g >= 0) gate(c.id, g); } } else if (c.far) trail(c, dt); c.cd = Math.max(0, c.cd - dt); c.on = Math.max(0, c.on - dt); c.emp = Math.max(0, c.emp - dt); if (c.kitT > 0) { c.kitT -= dt; if (c.kitT <= 0) { c.kitT = 0; c.kits--; c.hp = Math.min(c.max, c.hp + KIT); say('fixed', { id: c.id }); } }
          if (c.foot > 0 && !raid && !c.alien) { c.foot = Math.max(0, c.foot - dt); hurt(c, FOOTBLEED * dt, null, 'bleed'); if (c.state === 'live' && c.foot <= 0) { reclaim(c); hurt(c, 10, null, 'bleed'); say('caught', { id: c.id }); } }
          if (c.mend > 0) { const n = Math.min(c.mend, LOOT.DO.mend * dt); c.mend -= n; c.hp = Math.min(c.max, c.hp + n); }
          for (const b of crates) if (!b.open && !(b.fall > 0)) { if (c.human) { if (b.hold && Math.abs(b.x - c.x) < 5.5 && Math.abs(b.z - c.z) < 5.5 && Math.abs(b.y - c.y) < 3.5) gather(c, b); continue; } if (c.sentry || busy(c, b)) continue; const dx = b.x - c.x, dz = b.z - c.z; if (dx * dx + dz * dz < (b.tier > 3 ? 30 : 13) && Math.abs(b.y - c.y) < 3.5) open(c, b); }
          if (c.hp < c.max && !c.alien && Math.abs(c.v) < 9) for (const s of stations) if (s.left > 0 && hyp(s.x - c.x, s.z - c.z) < s.r) { const n = Math.min(16 * dt, c.max - c.hp, s.left); c.hp += n; s.left -= n; c.fix = S.t; }
        } else if (c.state === 'down') { c.v *= Math.max(0, 1 - 2 * dt); if (!c.human || c.far) { c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt; ground(c, dt); } c.bleed -= dt; const m = cars.find((q) => q.team === c.team && q !== c && q.state === 'live' && hyp(q.x - c.x, q.z - c.z) < 8 && Math.abs(q.v) < 9); c.tow = m ? c.tow + dt : Math.max(0, c.tow - dt); if (c.tow > TOW) { c.state = 'live'; c.hp = c.max * .4; c.scored = false; c.hits = {}; c.bleed = 0; m.revives++; say('up', { id: c.id, by: m.id }); } else if (c.bleed <= 0) out(c, by.get(c.fell), 'gun'); }
        if (c.alien && !raid && Z.i >= 0 && c.state === 'live' && outside(c)) { out(c, null, 'zone'); continue; } if (Z.hurt && Z.i >= 0 && (c.state === 'live' || c.state === 'down') && outside(c)) { c.burn = (c.burn || 0) + dt; if (c.burn > .5) { hurt(c, Z.hurt * c.burn, null, 'zone'); c.burn = 0; } }
      }
      if (raid || watch) legs.trample(); machines(dt); for (const s of stations) s.left = Math.min(150, s.left + dt * 1.2); for (const q of recalls) recallTick(q, dt); again(dt); crashes(); bars(); for (const c of cars) if (c.state === 'live' || c.state === 'down') { c.lx = c.x; c.lz = c.z; } else c.lx = null;
    }

    // ---------------------------------------------------------------- what people send
    /** A person's own car. A jump further than any car can go is refused. */
    function move(id, x, y, z, h, v, air, low) { const c = by.get(id); if (!c || !c.human || c.state !== 'live' && c.state !== 'down' || ![x, y, z, h, v].every(Number.isFinite)) return false; if (c.through) return true; const A = c.far && c.aim, d = A ? hyp(x - A[0], z - A[2]) : hyp(x - c.x, z - c.z), was = c.moved == null ? S.t - .1 : c.moved; if (d > 14 + 110 * (S.t - was)) return false; c.moved = S.t; if (c.rise > 0) return true; if (S.t - (c.at || 0) < PAD.time + 3) y = Math.max(y, WORLD.floor(w, x, z, y + 4).y); c.dist += d; c.onRoad = roadY(c); c.air = !!air; c.low = c.foot > 0 && !!low; if (c.far) { c.aim = [x, y, z, h, v]; return true; } c.x = x; c.y = y; c.z = z; c.h = h; c.v = v; return true; }
    /** A person's bullet that found somebody: n bullets' worth. */
    function hit(id, to, n, how) { const c = by.get(id), o = by.get(to); if (!c || !o || c.state !== 'live' || !(n > 0) || n > 40) return 0; if (hyp(c.x - o.x, c.z - o.z) > 220) return 0; return hurt(o, n * HIT * (c.mods.barrel ? 1.1 : 1) * (1 + .12 * c.up.gun) * (c.foot > 0 ? 1 : CARDS.lift(c.weapon, c.lv[c.weapon])), id, how || 'gun'); }
    /** What somebody on foot has in their hands, and a swing of it (which of the six): only to be seen by the others. */
    function hand(id, w) { const c = by.get(id); if (!c || typeof w !== 'string' || !/^[a-z]{2,20}$/.test(w) || c.hand === w) return false; c.hand = w; say('hand', { id, w }); return true; }
    function swing(id, n) { const c = by.get(id); if (!c || c.state !== 'live' || !(c.foot > 0) || ![0, 1, 2, 3, 4, 5].includes(n) || S.t - (c.swung == null ? -9 : c.swung) < .15) return false; c.swung = S.t; say('swing', { id, n }); return true; }
    /** What a shot of theirs uses up. False: the drum is empty. */
    function spend(id, n) { const c = by.get(id); if (c && c.mods.mag) n *= .75; if (!c || c.state !== 'live' || c.ammo < n) return false; c.ammo -= n; return true; }
    /** Somebody in the water: puts the car back on land, and it costs something. */
    function rescue(id) { const c = by.get(id); if (!c || c.state !== 'live' && c.state !== 'down') return null; hurt(c, 25, null, 'water'); if (c.state === 'live' || c.state === 'down') free(c); c.moved = S.t; return c; }
    /** Somebody left the match. */
    function leave(id) { const c = by.get(id); if (!c) return; if (c.state === 'out') { if (c.ret > 0) { c.ret = 0; c.how = 'left'; calls(); done(); } return; } if (c.state === 'truck') c.state = 'live'; out(c, null, 'left'); }
    const NUM = (n) => Math.round(n * 100) / 100;
    /** Everything somebody else needs to draw this match, as small as it gets. */
    const snapshot = () => ({ t: NUM(S.t), z: [Z.i, NUM(Z.t), Z.still ? 1 : 0, NUM(Z.x), NUM(Z.z), NUM(Z.r), NUM(Z.nx), NUM(Z.nz), Z.nr], k: truck.gone ? null : NUM(truck.s), c: cars.map((c) => [c.id, c.state[0], NUM(c.x), NUM(c.y), NUM(c.z), NUM(c.h), NUM(c.v), Math.ceil(c.hp), Math.ceil(c.armour), c.weapon, c.kos, c.on > 0 ? 1 : 0, c.foot > 0 ? 1 : 0, c.inRig]), b: crates.filter((b) => b.open).map((b) => b.i), g: rigs.map((r) => (r.who == null ? -1 : r.who)) });

    // Everybody picks a place to go: some like it quiet, and half of those bound for a place with red crates make straight for one. A squad goes together.
    rideTo(0); cars.forEach(seat); const home = {}; for (const c of cars) if (!c.human) { const T = c.team; if (!home[T]) { const p = any(w.places.filter((q) => q.id !== 'radar' && q.id !== 'peaks' && !q.under)), a = rnd() * 6.283, d = rnd() * p.r * .55; const red = crates.filter((q) => q.tier === 3 && hyp(q.x - p.x, q.z - p.z) < p.r + 60), q = red.length && rnd() < .5 ? any(red) : null; home[T] = q ? { x: q.x, z: q.z } : { x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d }; }
      c.ai.home = home[T]; c.ai.jam = 0; let b = 1e9, bs = 0; for (const q of route) { const s = Math.abs(q.s - route[0].s); if (s < 230 || s > span - 160) continue; const d = hyp(q.x - home[T].x, q.z - home[T].z); if (d < b) { b = d; bs = s; } } c.ai.jump = clamp(bs - 60 + (c.i % 4) * 26 + rng(-60, 60), 215, span - 135); }
    const legs = SWARM.begin(S, { W: WORLD, rnd, say, hurt, shove, hard, veiled, shut, sizeOf, exit, board, reclaim, parked, free, ENTER, think: (c) => raid ? raid.think(c) : watch(c) });
    // The machines at the best boxes: only where nobody else has to be told where they go.
    let watch = null; if (opts.guards && !opts.raid) { watch = GUARDS.mind({ S, W: WORLD, w, goal, veiled, rnd, by }); for (const q of GUARDS.posts(w, crates, WORLD.dice(((opts.seed >>> 0) ^ 0x6b1d2f47) || 1), (x, z, r) => land(x, z) && !w.cells[Math.floor((z + HALF) / 32) * WORLD.HN + Math.floor((x + HALF) / 32)].some((o) => WORLD.dist(o, x, z) < r))) { const c = body1({ id: 900 + cars.length, name: '', car: 'vanta', team: GUARDS.TEAM }, cars.length); legs.cast(c, q.k); Object.assign(c, { x: q.x, z: q.z, y: w.height(q.x, q.z) + .05, h: q.h, gait: q.h, state: 'live', at: -99, post: { x: q.x, z: q.z, box: q.box } }); Object.assign(c.ai, { know: -99, px: c.x, pz: c.z }); cars.push(c); by.set(c.id, c); } }
    if (opts.raid) raid = RAID.begin(S, { mission: opts.raid, cast: legs.cast, W: WORLD, seed: opts.seed, drop: opts.drop, free, sizeOf, foot: FOOT, say, goal, by, veiled, hurt, shove, arm: (id) => S.pool.car.includes(id) ? id : 'rattler' });
    return Object.assign(S, { gear, most, tick, move, hand, swing, hit, hurt: (id, n, from, how) => { const c = by.get(id); return c ? hurt(c, n, from, how) : 0; }, deploy, power, skill, skilled, able, field, shielded, veiled, found, kit, swap, take, toss, may, use, usable, lob, upgrade, bring, spend, rescue, leave, order, exit, enter, knock, holds, gate, through, rift, machines, beside, parked, sizeOf, empties, box, rigs, back, board, reclaim, fall, stowRig, setCar, fallen, hoist, recallTick, calls, free, zoneTick, rideTo, seat, ground, trail, say, front, outside, left: () => cars.filter(alive).length, sides, snapshot, speedOf, drain: () => ev.splice(0, ev.length), top: (c) => speedOf(c) });
  }
  return { renew, LOOT, floorAt: (w, x, z, y) => WORLD.floor(w, x, z, y + .5).y, create, seatOf, ROWS, SLOW, CARS, POWERS, SKILLS, ZONES, WIDEST, SKY, DROPS, REACH, bale, unbale, HIT, DRUM, KIT, KITTIME, KITS, BLEED, TOW, DECK, PACE, RECALL, PAD, padOf, AGAIN, GATE, FOOT, FOOTBLEED, ENTER, RIGS, RIG, reward, points, RANKS, FROM, DAY, tier, longer, FEATS, feats, settle };
});
