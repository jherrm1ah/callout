// How a car flies and how it comes down. Nothing but numbers, so the game, the rivals and the tests all use the same ones.
//   vy = launch(slope, v)      what the lip of a ramp makes of the speed: twice the speed is twice the way up
//   airTime(y, vy)             seconds until the road, from y metres up
//   turns(T), spinAt(...)      how often a twisted ramp turns the car over in that time
//   land({hard, yaw, susp})    what is left of the speed, how far it hops up again, and what to call it
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.FLIGHT = api; })(typeof self !== 'undefined' ? self : this, function () {
  const G = 12, FULL = 10, TAU = Math.PI * 2, clamp = (n, a, b) => Math.max(a, Math.min(b, n)), sm = (t) => t * t * (3 - 2 * t);
  /** Above FULL m/s the air takes most of the rest, so that nobody flies past the end of the straight. */
  const launch = (slope, v) => { const y = Math.max(0, slope * v); return y < FULL ? y : FULL + (y - FULL) * .4; };
  const airTime = (y, vy) => (vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, y))) / G;
  /** A short hop does not turn, a good jump turns once, a flat-out one twice. */
  const turns = (T) => T > 1.85 ? 2 : T > .95 ? 1 : 0;
  const spinAt = (r0, side, t, T) => { const u = clamp(t / T, 0, 1), n = turns(T); return n ? r0 + (side * TAU * n - r0) * (n > 1 ? u * .45 + sm(u) * .55 : sm(u)) : r0 * (1 - sm(u)); };
  /** hard: m/s straight down. yaw: how far the nose points away from where the car is going. susp: the suspension upgrade, 0 to 5. */
  function land({ hard, yaw = 0, susp = 0 }) {
    const hit = hard / (1 + .06 * clamp(susp, 0, 5)), off = clamp((Math.abs(yaw) - .07) / .4, 0, 1);
    const keep = 1 - clamp((hit - 8) * .011, 0, .16) - .16 * off, hop = hit < 6.5 ? 0 : Math.min(3.4, (hit - 6.5) * .42);
    return { keep, hop, hit, off, kind: off > .3 ? 'crooked' : hit > 11 ? 'hard' : 'clean' };
  }
  return { G, launch, airTime, turns, spinAt, land };
});
