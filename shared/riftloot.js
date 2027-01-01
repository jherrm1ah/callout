// What lies in the boxes of Riftfall, and what a driver can carry of it. Never everything in one box: each has a few things, drawn by the number of
// the match and of the box, so that every phone finds the same. The rare ones lie in the better boxes, and only in some of those. Plain numbers, so the tests can read them.
(function (root, factory) { const api = factory(typeof module === 'object' && module.exports ? require('./riftcards') : root.RIFTCARDS); if (typeof module === 'object' && module.exports) module.exports = api; else root.RIFTLOOT = api; })(typeof self !== 'undefined' ? self : this, function (CARDS) {
  'use strict';
  /** What goes into the trunk to be used later, and how many of each. The order is the one on the line: new ones go to the end. */
  const CARRY = { band: 5, potion: 3, drink: 3, nade: 4, fog: 3, scan: 2, dome: 5, call: 1, beacon: 1 }, BAG = Object.keys(CARRY), MODS = ['barrel', 'mag', 'grip'];
  /** What every player has in the trunk when a match begins. Who is brought back later starts without. */
  const START = { dome: 3 };
  const NAME = { band: 'Bandage', potion: 'Shield potion', drink: 'Energy drink', nade: 'Grenade', fog: 'Smoke grenade', scan: 'Scanner', dome: 'Portable shield', call: 'Revival device', beacon: 'Supply beacon', vest: 'Armor vest', helm: 'Helmet', ammo: 'Ammo', barrel: 'Long barrel', mag: 'Big magazine', grip: 'Grip' };
  /** Little things: whoever comes near picks them up without a tap. Everything else is chosen. */
  const SMALL = ['ammo', 'band', 'purse'];
  // How likely each is to be one of the things in a box: white, gold, red. The rare ones come with the better boxes.
  const ODDS = { kit: [10, 9, 7], potion: [7, 8, 7], drink: [8, 7, 5], vest: [4, 7, 8], helm: [5, 7, 7], part: [9, 9, 8], mod: [5, 8, 9], nade: [8, 9, 9], fog: [7, 7, 6], scan: [1, 3, 5], dome: [1, 4, 6], call: [.6, 2, 4], beacon: [.3, 1, 2.5] };
  /** mend: health a second. A bandage and a drink heal slowly, a potion fills the armour at once. */
  const DO = { band: 18, mend: 6, potion: 50, drink: 20, fast: 12, scan: 9, dome: 12, vest: 40, helm: 20, less: .9, head: .7 };
  /** The launcher at the back of the car, or a throw by hand: how near and far, seconds between two, how far round it reaches, what it does in the middle, how long the smoke stays. */
  const LOB = { near: 9, far: 85, hand: 32, wait: 1.1, r: 9, hit: 48, push: 13, smoke: 11, wide: 8 };
  const pick = (dice, L) => L[Math.floor(dice() * L.length)];
  /** Some things out of the table, each kind once: [[kind, which, how many]]. */
  function some(n, tier, dice, no = []) {
    const L = Object.keys(ODDS).filter((k) => !no.includes(k)), out = [], t = Math.max(0, Math.min(2, tier - 1)); while (n-- > 0 && L.length) { let u = dice() * L.reduce((a, k) => a + ODDS[k][t], 0), i = 0; while (i < L.length - 1 && (u -= ODDS[L[i]][t]) > 0) i++; const k = L.splice(i, 1)[0]; out.push([k, k === 'part' ? pick(dice, ['engine', 'armour', 'tyres', 'gun']) : k === 'mod' ? pick(dice, MODS) : '', k === 'nade' ? 1 + (dice() < .5 ? 1 : 0) : 1]); } return out;
  }
  /** One crate: car (a weapon for the roof or null), hand (one for the driver or null). alone: nobody could be brought back. */
  function crate(tier, dice, { car, hand, alone }) {
    const out = []; if (car) out.push(['gun', car, 1]); if (hand) out.push(['hand', hand, 1]); out.push(...some(tier < 2 ? 2 : tier < 3 ? 2 + (dice() < .5 ? 1 : 0) : 3, tier, dice, alone ? ['call'] : []));
    if (!car || dice() < .5) out.push(['ammo', '', 1]); if (dice() < .4) out.push(['band', '', dice() < .3 ? 2 : 1]); const f = CARDS.find(tier, dice); out.push(['purse', '', f.cards, f.coins]); return out;
  }
  /** What somebody has with them, short enough for the line, and back. */
  const pack = (c) => BAG.map((k) => c.bag[k]).join('') + (c.vest ? 1 : 0) + (c.helm ? 1 : 0) + MODS.map((k) => c.mods[k] ? 1 : 0).join('');
  function unpack(c, s) { if (typeof s !== 'string' || s.length < BAG.length + 2 + MODS.length) return; BAG.forEach((k, i) => { c.bag[k] = +s[i] || 0; }); c.vest = s[BAG.length] === '1'; c.helm = s[BAG.length + 1] === '1'; MODS.forEach((k, i) => { c.mods[k] = s[BAG.length + 2 + i] === '1'; }); }
  const none = () => ({ bag: Object.fromEntries(BAG.map((k) => [k, 0])), vest: false, helm: false, mods: { barrel: false, mag: false, grip: false }, mend: 0, lobT: -9 });
  return { CARRY, START, BAG, MODS, NAME, SMALL, ODDS, DO, LOB, some, crate, pack, unpack, none };
});
