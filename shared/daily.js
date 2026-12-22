// Daily missions: the same three for everyone on a given day, worked out from the date alone.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.DAILY = api; })(typeof self !== 'undefined' ? self : this, function () {
  // [id, what to do, how many, credits, does this event count? (what, info) => how much]. One from each group a day.
  const fin = (f) => (w, i) => w === 'finish' && f(i) ? 1 : 0, each = (k) => (w) => w === k ? 1 : 0;
  const GROUPS = [
    [
      ['read2', 'Read 2 rival calls right', 2, 600, each('read')],
      ['bust1', "Call a rival's bluff", 1, 600, each('bust')],
      ['duel1', 'Win a duel', 1, 700, fin((i) => i.won && i.rivals === 1)],
      ['ring1', 'Ring a rival during a race', 1, 400, each('ring')],
    ], [
      ['near10', 'Get 10 near misses in traffic', 10, 600, each('near')],
      ['pass8', 'Overtake 8 rivals', 8, 500, each('pass')],
      ['nitro20', 'Use nitro for 20 seconds', 20, 400, (w, i) => w === 'nitro' ? i.s : 0],
      ['shift6', 'Make 6 perfect shifts in a Drag Race', 6, 500, each('shift')],
      ['fast1', 'Reach 270 km/h', 1, 500, each('fast')],
    ], [
      ['races3', 'Finish 3 races', 3, 500, fin(() => true)],
      ['win1', 'Win any race', 1, 600, fin((i) => i.won)],
      ['drag1', 'Win a Drag Race', 1, 600, fin((i) => i.id === 'drag' && i.won)],
      ['trial1', 'Finish a Time Trial', 1, 500, fin((i) => i.id === 'trial')],
      ['chase1', 'Escape a Police Chase', 1, 800, fin((i) => i.id === 'police' && i.escaped)],
      ['clean1', 'Finish a race without touching the wall', 1, 600, fin((i) => i.clean && i.id !== 'drag')],
    ]];
  const BONUS = 1500, ALL = GROUPS.reduce((a, g) => a.concat(g), []);
  const dayOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function pick(day) { const n = Math.floor(Date.parse(day + 'T00:00:00Z') / 864e5) || 0; return GROUPS.map((g, k) => g[(n * [1, 2, 5][k] + k) % g.length]); }
  return { GROUPS, ALL, BONUS, pick, dayOf };
});
