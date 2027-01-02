// What the season is made of besides its tiers (those are in shared/market.js): the small things to wear that only a season gives, its five
// phases, its missions, and the ranked rewards. Plain data and sums, for the game, the tests and the server.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.PASSDATA = api; })(typeof self !== 'undefined' ? self : this, function () {
  const DAY = 864e5, num = (day) => { const t = Date.parse(day + 'T00:00:00Z'); return Number.isFinite(t) ? Math.floor(t / DAY) : 0; }, whole = (n) => Math.max(0, Math.floor(Number(n) || 0));

  // ---- things to wear. None of them changes how a car drives or a weapon hits.
  // kind: [what it is called, where it shows]. Six seasons, one of each; `id` is the kind and the number of the season, sometimes with a letter.
  const KINDS = { badge: ['Season badge', 'Beside your name'], frame: ['Profile frame', 'Around your picture'], rim: ['Wheel finish', 'On every car'], glow: ['Underglow', 'On every car'], decal: ['Vehicle decal', 'On the doors, over any paint'], flame: ['Nitro flame', 'On every car'], emote: ['Emote', 'Tap your driver in the lobby'], entry: ['Car entrance', 'When your car comes into the lobby'], sound: ['Engine sound', 'On every car'] };
  const GRADE = { rare: ['Rare', '#9fb4c8'], epic: ['Epic', '#c9a24a'], legendary: ['Legendary', '#d94a38'] };
  const S = [
    { hue: '#ff5a48', two: '#ffb39f', rim: ['Signal Red', 0xa8201a, .9, .3], rimp: ['Live Wire', 0xff4a30, 1.1], decal: 'On Air', flame: ['Red Static', 0xa80a10, 0xff3a28, 0xffd0c0], emote: ['salute', 'Salute', 'fist', 'Fist High'], entry: ['slide', 'Sideways In'], sound: ['anvil', 'Deep Diesel'], frame: ['Open Channel', 'Live Broadcast'] },
    { hue: '#9fd0f2', two: '#ffffff', rim: ['Frosted Steel', 0xb9d3e4, .8, .42], rimp: ['Glacier', 0x8fd6ff, .9], decal: 'Cold Front', flame: ['Blue Ice', 0x2a7ab8, 0x8fdcff, 0xffffff], emote: ['nod', 'Slow Nod', 'halt', 'Hold Position'], entry: ['drop', 'From the Lift'], sound: ['outrider', 'Outrider Diesel'], frame: ['Hoarfrost', 'Northern Light'] },
    { hue: '#f2c14a', two: '#fff0c0', rim: ['Rail Yellow', 0xc8961e, .7, .35], rimp: ['Third Rail', 0xffc830, 1], decal: 'Last Train', flame: ['Sodium', 0xb06a00, 0xffc23a, 0xfff2c8], emote: ['wave', 'Two Fingers', 'raise', 'Weapon High'], entry: ['dark', 'Lights Out'], sound: ['mastodon', 'Heavy Six'], frame: ['Platform', 'Arriving Train'] },
    { hue: '#e8a257', two: '#ffe3ba', rim: ['Burnt Bronze', 0x8a5a2c, .9, .38], rimp: ['Molten Brass', 0xffa040, .9], decal: 'Dead Desert', flame: ['Sandfire', 0xa84a08, 0xffa048, 0xffe8c0], emote: ['chest', 'Fist to the Heart', 'rest', 'At Ease'], entry: ['slide', 'Sand Slide'], sound: ['grudge', 'Supercharged V8'], frame: ['Dry Season', 'Mirage'] },
    { hue: '#8fdc6a', two: '#e2ffd0', rim: ['Chitin', 0x3f6a34, .85, .3], rimp: ['Bioluminous', 0x7dff5a, 1], decal: 'Invasion', flame: ['Acid', 0x1e7a14, 0x74f048, 0xe8ffd8], emote: ['shake', 'Not Today', 'sweep', 'After You'], entry: ['dark', 'First Contact'], sound: ['fiend', 'Fiend V8'], frame: ['Specimen', 'Hive Pulse'] },
    { hue: '#a9b6c6', two: '#ffffff', rim: ['Bare Titanium', 0x9aa4b0, 1, .2], rimp: ['Afterburn', 0x6aa8ff, 1], decal: 'Iron Sky', flame: ['Jet', 0x2a3ad8, 0x9ab8ff, 0xffffff], emote: ['watch', 'Eyes on the Sky', 'forward', 'Move Out'], entry: ['drop', 'Air Drop'], sound: ['kestrel', 'High-Revving Flat Six'], frame: ['Riveted', 'Afterburner'] },
  ];
  const NAMES = ['Open Line', 'Cold Front', 'Deep Station', 'Dead Desert', 'Invasion', 'Iron Sky'], RANKF = ['Gold', 'Platinum', 'Diamond', 'Rift Master'];
  const FLAIR = S.flatMap((q, i) => {
    const n = i + 1, f = (id, kind, name, grade, x) => Object.assign({ id: id.replace('#', n), kind, name, grade, n, hue: q.hue, two: q.two }, x);
    return [f('badge#', 'badge', `${NAMES[i]} badge`, 'rare'), f('badge#g', 'badge', `${NAMES[i]}, gilded`, 'epic', { gilt: true }), f('frame#', 'frame', q.frame[0], 'rare'), f('frame#a', 'frame', q.frame[1], 'legendary', { moves: true }),
      f('rim#', 'rim', q.rim[0], 'rare', { col: q.rim[1], metal: q.rim[2], rough: q.rim[3], lit: 0 }), f('rim#p', 'rim', q.rimp[0], 'epic', { col: q.rimp[1], metal: .6, rough: .25, lit: q.rimp[2] }), f('glow#', 'glow', `${NAMES[i]} underglow`, 'epic', { col: parseInt(q.hue.slice(1), 16) }),
      f('decal#', 'decal', q.decal, 'rare'), f('flame#', 'flame', q.flame[0], 'legendary', { cols: q.flame.slice(1) }), f('emote#', 'emote', q.emote[1], 'rare', { move: q.emote[0] }), f('emote#p', 'emote', q.emote[3], 'epic', { move: q.emote[2] }),
      f('entry#', 'entry', q.entry[1], 'epic', { way: q.entry[0] }), f('sound#', 'sound', q.sound[1], 'epic', { voice: q.sound[0] })];
  }).concat(RANKF.map((t, k) => ({ id: 'rank' + (k + 2), kind: 'frame', name: `${t} ranked frame`, grade: k > 1 ? 'legendary' : 'epic', n: 0, rank: k + 2, hue: ['#efc452', '#35c6d6', '#ad78ec', '#d94a38'][k], two: ['#fff0b0', '#d4fbff', '#f3e6ff', '#ffd9a0'][k], moves: k > 1 })));
  const of = (id) => FLAIR.find((q) => q.id === id) || null;

  // ---- the five phases of a season of sixty days
  const PHASES = [
    { id: 'launch', from: 0, name: 'Launch', line: 'The season opens. New pass, new ranks, first challenges.' },
    { id: 'events', from: 14, name: 'Limited events', line: 'Event tasks pay double tokens.' },
    { id: 'mid', from: 28, name: 'Mid-season', line: 'The season’s own weather reaches the Riftfall map.' },
    { id: 'ranked', from: 42, name: 'Ranked push', line: 'Ranked matches give half as much season XP again.' },
    { id: 'finale', from: 52, name: 'Finale', line: 'All season XP is raised by half until the last day.' },
  ];
  /** The phase on a day of the season (from 0): its place in PHASES. */
  const phase = (day) => { let i = PHASES.length - 1; while (i && day < PHASES[i].from) i--; return i; };
  /** What a match is worth in this phase. */
  const rate = (i, ranked) => i === 4 || i === 3 && ranked ? 1.5 : 1;

  // ---- missions. [id, what to do, how many, does this count? (what, info) => how much, where GO leads]
  const fin = (f) => (w, i) => w === 'finish' && f(i) ? 1 : 0, each = (k) => (w) => w === k ? 1 : 0, rf = (f) => fin((i) => i.id === 'riftfall' && f(i)), kos = (w, i) => w === 'finish' && i.id === 'riftfall' ? whole(i.ko) : 0;
  const DAILYXP = 80, DAILYALL = 120, WEEKLYXP = 300, WEEKLYALL = 500, SEASONXP = 400;
  const WEEKLY = [
    [['w-rift8', 'Play 8 Riftfall matches', 8, rf(() => true), 'Riftfall'], ['w-rift5', 'Finish in the top ten 3 times in Riftfall', 3, rf((i) => i.place <= 10), 'Riftfall'], ['w-kos12', 'Eliminate 12 rivals in Riftfall', 12, kos, 'Riftfall']],
    [['w-crate25', 'Open 25 crates in Riftfall', 25, each('crate'), 'Riftfall'], ['w-wreck15', 'Wreck 15 rivals, in any battle', 15, each('wreck'), 'Stadium Battle'], ['w-jump12', 'Land 12 jumps', 12, each('jump'), 'Time Trial']],
    [['w-win4', 'Win 4 events of any kind', 4, fin((i) => i.won), 'Drag Race'], ['w-gun3', 'Finish 3 Gun Races', 3, fin((i) => /^gun/.test(i.id)), 'Gun Race'], ['w-drag4', 'Win 4 Drag Races', 4, fin((i) => i.id === 'drag' && i.won), 'Drag Race']],
    [['w-pass30', 'Overtake 30 rivals', 30, each('pass'), 'Gun Race'], ['w-near40', 'Get 40 near misses in traffic', 40, each('near'), 'Highway Battle'], ['w-nitro90', 'Use nitro for 90 seconds', 90, (w, i) => w === 'nitro' ? i.s : 0, 'Time Trial']],
    [['w-police2', 'Escape 2 Police Chases', 2, fin((i) => i.id === 'police' && i.escaped), 'Police Chase'], ['w-fin15', 'Finish 15 events', 15, fin(() => true), 'Riftfall'], ['w-trial3', 'Finish 3 Time Trials', 3, fin((i) => i.id === 'trial'), 'Time Trial']],
  ];
  /** Five missions for a week, the same for everybody. week: any whole number that goes up by one on Mondays. */
  const weekOf = (day) => Math.floor((num(day) + 3) / 7), weekly = (week) => WEEKLY.map((g, k) => g[((week * (k % 2 ? 1 : 2) + k) % g.length + g.length) % g.length]), weekLeft = (day) => 7 - (num(day) + 3) % 7;
  // Five for each phase. They open with it and stay open until the season ends.
  const CHAL = [
    [['c-first10', 'Play 10 Riftfall matches', 10, rf(() => true), 'Riftfall'], ['c-crate40', 'Open 40 crates in Riftfall', 40, each('crate'), 'Riftfall'], ['c-kos20', 'Eliminate 20 rivals in Riftfall', 20, kos, 'Riftfall'], ['c-win5', 'Win 5 events of any kind', 5, fin((i) => i.won), 'Drag Race'], ['c-jump20', 'Land 20 jumps', 20, each('jump'), 'Time Trial']],
    [['c-event10', 'Finish 10 event tasks', 10, each('eventtask'), 'event'], ['c-wreck40', 'Wreck 40 rivals, in any battle', 40, each('wreck'), 'Stadium Battle'], ['c-arena5', 'Finish 5 Stadium Battles', 5, (w) => w === 'arena' ? 1 : 0, 'Stadium Battle'], ['c-police3', 'Escape 3 Police Chases', 3, fin((i) => i.id === 'police' && i.escaped), 'Police Chase'], ['c-near80', 'Get 80 near misses in traffic', 80, each('near'), 'Highway Battle']],
    [['c-top10', 'Finish in the top ten 8 times in Riftfall', 8, rf((i) => i.place <= 10), 'Riftfall'], ['c-long', 'Stay alive for 60 minutes of Riftfall', 60, (w, i) => w === 'finish' && i.id === 'riftfall' ? whole(i.lived) / 60 : 0, 'Riftfall'], ['c-crate80', 'Open 80 crates in Riftfall', 80, each('crate'), 'Riftfall'], ['c-gun8', 'Finish 8 Gun Races', 8, fin((i) => /^gun/.test(i.id)), 'Gun Race'], ['c-nitro300', 'Use nitro for 300 seconds', 300, (w, i) => w === 'nitro' ? i.s : 0, 'Time Trial']],
    [['c-ranked15', 'Play 15 ranked matches', 15, rf((i) => i.ranked), 'Riftfall'], ['c-rtop5', 'Finish a ranked match in the top five, 5 times', 5, rf((i) => i.ranked && i.place <= 5), 'Riftfall'], ['c-rkos30', 'Eliminate 30 rivals in ranked matches', 30, (w, i) => i && i.ranked ? kos(w, i) : 0, 'Riftfall'], ['c-four', 'Eliminate 5 rivals in one Riftfall match', 1, rf((i) => i.ko >= 5), 'Riftfall'], ['c-drag8', 'Win 8 Drag Races', 8, fin((i) => i.id === 'drag' && i.won), 'Drag Race']],
    [['c-riftwin', 'Win a Riftfall match', 1, rf((i) => i.won), 'Riftfall'], ['c-kos80', 'Eliminate 80 rivals in Riftfall', 80, kos, 'Riftfall'], ['c-fin40', 'Finish 40 events', 40, fin(() => true), 'Riftfall'], ['c-win15', 'Win 15 events of any kind', 15, fin((i) => i.won), 'Drag Race'], ['c-rtop3', 'Finish a ranked match in the top three', 1, rf((i) => i.ranked && i.place <= 3), 'Riftfall']],
  ];
  /** Something happened: counts it for this week's five and for the open challenges. s: {wk: {k, p: [], all}, ch: {id: n}}. Gives what was finished: [[text, XP], ...]. */
  function hear(s, day, ph, what, info = {}) {
    const k = weekOf(day), out = []; let moved = false; if (!s.wk || s.wk.k !== k) s.wk = { k, p: [0, 0, 0, 0, 0], all: 0 }; s.ch = s.ch || {};
    const L = weekly(k); L.forEach((m, i) => { const was = s.wk.p[i]; if (was >= m[2]) return; const n = +m[3](what, info) || 0; if (!n) return; moved = true; s.wk.p[i] = Math.min(m[2], was + n); if (s.wk.p[i] >= m[2]) out.push([m[1], WEEKLYXP]); });
    if (!s.wk.all && L.every((m, i) => s.wk.p[i] >= m[2])) { s.wk.all = 1; out.push(['All five of this week', WEEKLYALL]); }
    for (let i = 0; i <= ph; i++) for (const m of CHAL[i]) { const was = s.ch[m[0]] || 0; if (was >= m[2]) continue; const n = +m[3](what, info) || 0; if (!n) continue; moved = true; s.ch[m[0]] = Math.min(m[2], was + n); if (s.ch[m[0]] >= m[2]) out.push([m[1], SEASONXP]); }
    return { moved, out };
  }

  // ---- ranked. What the highest rank of a season gives when it ends, won by playing alone. At least RANKMIN ranked matches.
  const RANKMIN = 5, RANKPAY = [[{ coins: 500 }], [{ coins: 1000 }], [{ coins: 1200 }, { flair: 'rank2' }], [{ coins: 1500 }, { flair: 'rank3' }], [{ coins: 2000 }, { flair: 'rank4' }, { crate: 1 }], [{ coins: 2000 }, { flair: 'rank5' }, { crate: 2 }]];
  /** A new season: a fifth of the points go, so everybody climbs again but nobody starts over. */
  const reset = (p) => Math.floor(whole(p) * .8);

  // ---- crates: never for sale. What is in one depends on its name alone, so opening it again changes nothing.
  /** list: everything it may hold that the player lacks. Empty: coins. */
  function crack(name, list) { let h = 2166136261; for (const c of String(name)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = (h ^ h >>> 13) >>> 0; return list.length ? list[h % list.length] : { coins: 600 }; }
  return { KINDS, GRADE, FLAIR, of, PHASES, phase, rate, DAILYXP, DAILYALL, WEEKLYXP, WEEKLYALL, SEASONXP, WEEKLY, CHAL, weekOf, weekly, weekLeft, hear, RANKMIN, RANKPAY, reset, crack };
});
