// Daily missions: the same three for everyone on a given day, worked out from the date alone.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.DAILY = api; })(typeof self !== 'undefined' ? self : this, function () {
  // [id, what to do, how many, credits, does this event count? (what, info) => how much, where GO leads]. One from each group a day.
  const fin = (f) => (w, i) => w === 'finish' && f(i) ? 1 : 0, each = (k) => (w) => w === k ? 1 : 0;
  const GROUPS = [
    [
      ['read2', 'Read 2 rival calls right', 2, 300, each('read'), 'Call a Rival'],
      ['bust1', "Call a rival's bluff", 1, 300, each('bust'), 'Call a Rival'],
      ['duel1', 'Win a duel', 1, 350, fin((i) => i.won && i.rivals === 1), 'Call a Rival'],
      ['ring1', 'Ring a rival during a race', 1, 200, each('ring'), 'Circuit Race'],
    ], [
      ['near10', 'Get 10 near misses in traffic', 10, 300, each('near'), 'Highway Battle'],
      ['pass8', 'Overtake 8 rivals', 8, 250, each('pass'), 'Circuit Race'],
      ['nitro20', 'Use nitro for 20 seconds', 20, 200, (w, i) => w === 'nitro' ? i.s : 0, 'Circuit Race'],
      ['shift6', 'Make 6 perfect shifts in a Drag Race', 6, 250, each('shift'), 'Drag Race'],
      ['fast1', 'Reach 270 km/h', 1, 250, each('fast'), 'Circuit Race'],
    ], [
      ['races3', 'Finish 3 races', 3, 250, fin(() => true), 'Circuit Race'],
      ['win1', 'Win any race', 1, 300, fin((i) => i.won), 'Quick Race'],
      ['drag1', 'Win a Drag Race', 1, 300, fin((i) => i.id === 'drag' && i.won), 'Drag Race'],
      ['trial1', 'Finish a Time Trial', 1, 250, fin((i) => i.id === 'trial'), 'Time Trial'],
      ['chase1', 'Escape a Police Chase', 1, 400, fin((i) => i.id === 'police' && i.escaped), 'Police Chase'],
      ['clean1', 'Finish a race without touching the wall', 1, 300, fin((i) => i.clean && i.id !== 'drag'), 'Circuit Race'],
    ]];
  const BONUS = 500, ALL = GROUPS.reduce((a, g) => a.concat(g), []);
  const dayOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function pick(day) { const n = Math.floor(Date.parse(day + 'T00:00:00Z') / 864e5) || 0; return GROUPS.map((g, k) => g[(n * [1, 2, 5][k] + k) % g.length]); }
  return { GROUPS, ALL, BONUS, pick, dayOf };
});
