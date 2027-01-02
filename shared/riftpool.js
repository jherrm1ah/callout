// Which weapons can be found in one match of Riftfall. Never all of them: every match draws its own, by its number, so that everybody in it
// has the same. The free Rattler and Sentry are what people start with and are not counted. Plain numbers, so the tests can read them.
(function (root, factory) { const api = factory(typeof module === 'object' && module.exports ? require('./hands') : root.HANDDATA); if (typeof module === 'object' && module.exports) module.exports = api; else root.RIFTPOOL = api; })(typeof self !== 'undefined' ? self : this, function (HANDS) {
  'use strict';
  const KINDS = {
    rifle: ['dune', 'timberline', 'frostfang', 'kodiak', 'blackscale', 'goldmane'], smg: ['wasp', 'badger', 'sandviper', 'ghostline', 'wraith'],
    katana: ['nightfall', 'redvow', 'dragontongue', 'fourleaf', 'nightbloom'], axe: ['nightwing', 'sunbreaker'], bat: ['slugger'], sniper: ['redkite', 'pinewood', 'mossback', 'vulcan'],
    shotgun: ['gatekeeper', 'doorman', 'bulwark', 'redliner', 'emberdrum'], pistol: ['thunderclap', 'cinder'],
  };
  // A normal match: six weapons for the car, two of them from the new machine guns, and twenty for the driver, so many of each kind.
  const NORMAL = { car: ['cutter', 'needle', 'furnace', 'hornets'], heavy: 2, foot: { rifle: 5, smg: 5, katana: 2, axe: 1, bat: 1, sniper: 2, shotgun: 3, pistol: 1 } };
  const HEAVY = ['longhorn', 'tandem', 'warden', 'outlaws'];
  const RARE = ['katana', 'axe', 'sniper'];
  // How often a crate has something for the driver too, and how often that is one of the rare kinds: white, gold, red, Skydrop.
  const CHANCE = [0, .3, .45, .7, 1], FINE = [0, 0, .35, 1, 1];
  /** What a match has: {car: [id], foot: [id], plain: [id], rare: [id]}. dice: gives a number from 0 to 1. */
  function draw(dice, rule = NORMAL) {
    const plain = [], rare = []; for (const k in rule.foot) { const L = KINDS[k].slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } (RARE.includes(k) ? rare : plain).push(...L.slice(0, rule.foot[k])); }
    const big = HEAVY.slice(); while (big.length > (rule.heavy || 0)) big.splice(Math.floor(dice() * big.length), 1);
    return { car: [...rule.car, ...big], foot: [...plain, ...rare], plain, rare };
  }
  /** Is this a weapon for the driver? */
  const isHand = (id) => HANDS.is(id);
  /** What the driver finds in a crate this good, or null. */
  function find(pool, tier, dice) { if (!(dice() < (CHANCE[tier] || 0))) return null; const L = dice() < FINE[tier] ? pool.rare : pool.plain; return L[Math.floor(dice() * L.length)] || null; }
  return { KINDS, NORMAL, RARE, CHANCE, draw, find, isHand };
});
