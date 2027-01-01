// What water does to a car that drives through it. Pure sums, nothing of the game in here; shared/riftsim.js, shared/protocol.js and game/src/riftfall.js use them.
// The water of every map stands at y = 0, the car drives on the bed below it.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.WADE = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DRAG = .3, FLOAT = .3, AFLOAT = 1.3, LEAST = .28;      // drag per metre of depth and (m/s)^2; from which depth the water carries some of the weight; where the car swims and the engine drowns; the grip that is left just before that
  /** How deep a car stands in it. bed: the height of the natural ground there; y: the bottom of the wheels. On a bridge, a ramp or a ship: 0. */
  const depth = (bed, y) => bed < 0 && y < 0 ? -y : 0;
  /** What is left of the grip, and of the push of the engine: the deeper, the less weight is on the wheels. */
  const hold = (d) => d <= FLOAT ? 1 : Math.max(LEAST, 1 - (1 - LEAST) * (d - FLOAT) / (AFLOAT - FLOAT));
  /** The speed after dt in water d deep. It brakes with the square of the speed, so one that comes in fast is caught hard and one that creeps hardly feels it. Never turns it round. */
  const slow = (v, d, dt) => d > 0 ? v / (1 + DRAG * Math.min(d, 1.6) * Math.abs(v) * dt) : v;
  /** The speed at which a push of a (m/s^2, on dry land) is used up by the water. */
  const top = (a, d) => d > 0 ? Math.sqrt(a * hold(d) / (DRAG * d)) : Infinity;
  return { depth, hold, slow, top, AFLOAT };
});
