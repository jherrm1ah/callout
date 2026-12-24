// Limited-time events. Three take turns, two weeks each, worked out from the date alone, so everybody has the same one.
// Each day brings three tasks that pay tokens; tokens open a row of rewards, and the last one is a skin found nowhere else.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.EVENTDATA = api; })(typeof self !== 'undefined' ? self : this, function () {
  const FIRST = '2026-12-21', DAYS = 14, ALLBONUS = 10;
  const fin = (f) => (w, i) => w === 'finish' && f(i) ? 1 : 0, each = (k) => (w) => w === k ? 1 : 0, stad = (f) => (w, i) => w === 'arena' && f(i) ? 1 : 0;
  // [id, what to do, how many, tokens, where GO leads, does this count?]. A day takes every second one, so two days show all six.
  const EVENTS = [
    { id: 'drop', name: 'First Drop', line: 'The carrier is in the air. Drop into Riftfall and bring back tokens.', skin: 'dropzone', av: 'jumper', tasks: [
      ['rift1', 'Play a match of Riftfall', 1, 25, 'Riftfall', fin((i) => i.id === 'riftfall')],
      ['crate6', 'Open 6 crates in Riftfall', 6, 30, 'Riftfall', each('crate')],
      ['wreck2', 'Wreck 2 rivals, in any battle', 2, 30, 'Riftfall', each('wreck')],
      ['race1', 'Finish a circuit race', 1, 20, 'Circuit Race', fin((i) => i.id === 'circuit' || i.id === 'career')],
      ['rift5', 'Come fifth or better in Riftfall', 1, 35, 'Riftfall', fin((i) => i.id === 'riftfall' && i.place <= 5)],
      ['fly3', 'Land 3 jumps', 3, 40, 'Circuit Race', each('jump')]] },
    { id: 'iron', name: 'Iron Fortnight', line: 'Two weeks of steel. Every wreck in the stadium and in Gun Race counts.', skin: 'ironclad', av: 'ironside', tasks: [
      ['arena1', 'Finish a Stadium Battle', 1, 25, 'Stadium Battle', stad(() => true)],
      ['gun1', 'Finish a Gun Race', 1, 25, 'Gun Race', fin((i) => i.id === 'gun')],
      ['wreck5', 'Wreck 5 rivals, in any battle', 5, 35, 'Stadium Battle', each('wreck')],
      ['wreck3', 'Wreck 3 rivals, in any battle', 3, 30, 'Gun Race', each('wreck')],
      ['arena3', 'Come third or better in a Stadium Battle', 1, 30, 'Stadium Battle', stad((i) => i.place <= 3)],
      ['gunwin', 'Win a Gun Race', 1, 35, 'Gun Race', fin((i) => i.id === 'gun' && i.won)]] },
    { id: 'night', name: 'Night Shift', line: 'Long roads, late hours. The big races pay tokens until the lights go out.', skin: 'nightshift', av: 'nightowl', tasks: [
      ['gp1', 'Finish a Grand Prix', 1, 35, 'Grand Prix', fin((i) => i.id === 'grand')],
      ['pass10', 'Overtake 10 rivals', 10, 30, 'Grand Prix', each('pass')],
      ['drag2', 'Finish 2 Drag Races', 2, 25, 'Drag Race', fin((i) => i.id === 'drag')],
      ['police1', 'Get away from the police', 1, 40, 'Police Chase', fin((i) => i.id === 'police' && i.escaped)],
      ['nitro25', 'Use nitro for 25 seconds', 25, 30, 'Circuit Race', (w, i) => w === 'nitro' ? i.s : 0],
      ['near8', 'Get 8 near misses in traffic', 8, 20, 'Highway Battle', each('near')]] },
  ];
  /** The row of rewards: [tokens, what it gives]. `skin: 1` is the event's own skin, `av: 1` its avatar card. */
  const TRACK = [[25, { coins: 300 }], [90, { gems: 10 }], [180, { coins: 500 }], [280, { gems: 15 }], [390, { av: 1 }], [510, { gems: 20 }], [640, { mythic: 1 }], [780, { skin: 1 }]];
  const DAY = 864e5, num = (day) => Math.floor(Date.parse(day + 'T00:00:00Z') / DAY) || 0, whole = (n) => Math.max(0, Math.floor(Number(n)) || 0);
  /** The event on a day: n counts every event there has been, day is how far into it (from 0), left the days still to go. */
  function at(day) { const d = Math.max(0, num(day) - num(FIRST)), n = Math.floor(d / DAYS); return { n, e: EVENTS[n % EVENTS.length], day: d % DAYS, left: DAYS - d % DAYS, next: EVENTS[(n + 1) % EVENTS.length] }; }
  const tasks = (day) => { const a = at(day); return a.e.tasks.filter((_, i) => i % 2 === a.day % 2); };
  const eventOf = (n) => EVENTS[whole(n) % EVENTS.length], reward = (n, i) => { const r = TRACK[i] && TRACK[i][1]; return r && r.skin === 1 ? { skin: eventOf(n).skin } : r && r.av === 1 ? { av: eventOf(n).av } : r || null; };
  /** What was kept on the device, made safe, and brought to today: a new day empties the tasks, a new event empties everything. */
  function mine(s, day) {
    const n = at(day).n, ok = !!s && s.n === n, T = tasks(day), same = ok && s.d === day && Array.isArray(s.p);
    return { n, tok: ok ? whole(s.tok) : 0, got: ok && Array.isArray(s.got) ? [...new Set(s.got.map(whole))].filter((i) => i < TRACK.length) : [], d: day, p: T.map((t, i) => same ? Math.min(t[2], Math.max(0, +s.p[i] || 0)) : 0), all: same && !!s.all };
  }
  const ready = (s) => TRACK.map((t, i) => i).filter((i) => s.tok >= TRACK[i][0] && !s.got.includes(i));
  /** Something happened. Changes s and says which tasks that finished. */
  function hear(s, what, info) { const T = tasks(s.d), done = []; let moved = false; T.forEach((t, i) => { if (s.p[i] >= t[2]) return; const k = +t[5](what, info || {}) || 0; if (!k) return; moved = true; s.p[i] = Math.min(t[2], s.p[i] + k); if (s.p[i] >= t[2]) { s.tok += t[3]; done.push(t); } }); const all = !s.all && moved && T.every((t, i) => s.p[i] >= t[2]); if (all) { s.all = true; s.tok += ALLBONUS; } return { moved, done, all }; }
  return { FIRST, DAYS, ALLBONUS, EVENTS, TRACK, at, tasks, eventOf, reward, mine, ready, hear };
});
