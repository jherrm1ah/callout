// The player's level, and how hard the game is at each one. Plain sums only, so the tests can read them.
// Racing and fighting earn points (XP); points make levels; the rivals follow the level. Matches with friends are never touched.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.LEVELDATA = api; })(typeof self !== 'undefined' ? self : this, function () {
  const TOP = 60, whole = (n) => Math.max(0, Math.floor(Number(n) || 0));
  /** Points needed to get from level n to the next one. */
  const need = (n) => 120 + 30 * (n - 1);
  /** Points that level n starts at. */
  const from = (n) => { const k = Math.min(TOP, Math.max(1, n)) - 1; return 120 * k + 15 * k * (k - 1); };
  /** {n: level, at: points into it, of: points it takes, max}. */
  function level(xp) { let x = whole(xp), n = 1; while (n < TOP && x >= need(n)) { x -= need(n); n++; } return { n, at: n === TOP ? 0 : x, of: need(n), max: n === TOP }; }
  /** What an event earns. Finishing always counts; doing well counts more; the first time you beat a rival of the road (career.js) or KANE counts double; an event nobody can lose counts a little less. */
  function earn(i) {
    if (!i) return 0; const alone = !(i.rivals > 0), p = whole(i.place);
    if (alone) return i.won || i.escaped ? 90 : 45;
    return 40 + (p === 1 || i.won ? 60 : p === 2 ? 35 : p === 3 ? 20 : 0) + 4 * Math.min(5, whole(i.ko)) + (i.first && i.won ? 100 : 0);
  }
  /** Somebody who played before there were levels does not start at one. */
  const start = (races, wins) => Math.min(from(12), whole(races) * 40 + whole(wins) * 60);

  // How the rivals are at a level: [level, speed, harm they do to the player, how long they think].
  // Level 10 is the game as it was before levels. Beginners get room; at the top nobody waits for you.
  const CURVE = [[1, .95, .72, 1.4], [10, 1, 1, 1], [25, 1.04, 1.18, .8], [40, 1.07, 1.32, .66], [TOP, 1.09, 1.42, .58]];
  function hard(n) {
    n = Math.min(TOP, Math.max(1, Number(n) || 1)); let k = 1; while (k < CURVE.length - 1 && n > CURVE[k][0]) k++;
    const a = CURVE[k - 1], b = CURVE[k], t = (n - a[0]) / (b[0] - a[0]), mix = (i) => a[i] + (b[i] - a[i]) * t; return { pace: mix(1), harm: mix(2), think: mix(3) };
  }
  const EVEN = Object.freeze({ pace: 1, harm: 1, think: 1 });
  const NAMES = [[1, 'Rookie'], [5, 'Street'], [10, 'Racer'], [18, 'Pro'], [28, 'Elite'], [40, 'Master'], [52, 'Legend']];
  const name = (n) => NAMES.reduce((a, q) => n >= q[0] ? q[1] : a, NAMES[0][1]);
  return { TOP, need, from, level, earn, start, hard, EVEN, NAMES, name };
});
