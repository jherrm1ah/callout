// How a car flies and how it comes down. Nothing but numbers, so the game, the rivals and the tests all use the same ones.
//   vy = launch(slope, v)      what the lip of a ramp makes of the speed: twice the speed is twice the way up
//   airTime(y, vy)             seconds until the road, from y metres up
//   turns(T), spinAt(...)      how often a twisted ramp turns the car over in that time
//   land({hard, yaw, susp})    what is left of the speed, how far it hops up again, and what to call it
//   board(q, dt, o)            up the ramp of a truck and into it, with nothing but the speed the car brings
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
    const keep = 1 - clamp((hit - 8) * .011, 0, .16) - .16 * off, hop = hit < 8 ? 0 : Math.min(1.1, (hit - 8) * .11);
    return { keep, hop, hit, off, kind: off > .3 ? 'crooked' : hit > 11 ? 'hard' : 'clean' };
  }
  /**
   * A car on the ramp of a truck that drives ahead of it, and in its hold. q: {z: metres past the sill, u: how much faster than the truck it is, y: how high it stands, vy, air}.
   * o: {rise, ramp, stop, wall}: how high the floor is, how long the ramp, where the car wants to stand, and where its nose meets the front wall; roof: how far it can go up inside.
   * The ramp takes speed: who comes too slowly rolls back down. Who comes fast leaves the top of it as high as that speed throws the car. In the hold the driver brakes.
   * Changes q. Returns 'out' when it has rolled off again, otherwise how hard it met the wall (m/s) or 0.
   */
  const PULL = 9.8, BRAKE = 13, CREEP = 2.6;
  function board(q, dt, o) {
    const a = Math.atan(o.rise / o.ramp), floor = (z) => o.rise * clamp((z + o.ramp) / o.ramp, 0, 1), was = q.z;
    if (!q.air) { if (q.z > -o.ramp && q.z < 0) q.u -= PULL * Math.sin(a) * dt; else if (q.z >= 0) { const left = o.stop - q.z; if (left > .05 && q.u < CREEP) q.u += Math.min(4 * dt, CREEP - q.u); else if (q.u > 0) q.u = Math.max(left > .05 ? Math.min(q.u, CREEP) : 0, q.u - (left > 0 ? Math.min(BRAKE, Math.max(0, (q.u * q.u) / (2 * left))) : BRAKE) * dt); else q.u = Math.min(0, q.u + BRAKE * dt); } }
    q.z += q.u * dt; let hit = 0; if (q.z > o.wall) { q.z = o.wall; hit = Math.max(0, q.u); q.u = -.12 * hit; }
    if (!q.air && was < 0 && q.z >= 0 && q.u * Math.sin(a) > 1) { q.air = true; q.vy = q.u * Math.sin(a); q.y = o.rise; }
    if (q.air) { q.vy -= PULL * dt; q.y += q.vy * dt; const top = o.rise + o.roof; if (q.y > top) { q.y = top; q.vy = Math.min(0, q.vy); } const f = floor(q.z); if (q.y <= f) { q.y = f; q.vy = 0; q.air = false; } } else q.y = floor(q.z);
    return q.z < -o.ramp - 2.3 && q.u <= 0 ? 'out' : hit;
  }
  return { G, launch, airTime, turns, spinAt, land, board };
});
