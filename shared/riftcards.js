// Upgrade cards and coins that lie in the crates of Riftfall. Both ride in the trunk. A card makes a weapon stronger for the rest of the match.
// Who goes out leaves them in the box for whoever comes by; who is still there at the end takes the coins and some of the cards home. The cards
// at home come along to the next match, a few at a time. Plain numbers, so the tests can read them.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.RIFTCARDS = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const LEVELS = 3, HOLD = 9, PURSE = 300, HOME = 3, BRING = 2, STORE = 99;       // most levels, cards in the trunk, coins in the trunk, cards taken home, cards taken along, cards at home
  const TOP = ['cutter', 'needle', 'hornets'], STEP = .08, STEEP = .15;            // the top weapons gain more with every level
  // By the crate: white, gold, red, Skydrop. How often it has a card, how many, and how many coins.
  const CARD = [.3, .3, .55, 1, 1], MANY = [1, 1, 1, 2, 3], COINS = [[5, 10], [5, 10], [10, 25], [30, 50], [70, 90]];
  const whole = (n, top) => Math.max(0, Math.min(top, Math.floor(Number(n) || 0)));
  /** What one crate has: {cards, coins}. dice gives a number from 0 to 1. */
  function find(tier, dice) { const t = Math.max(0, Math.min(4, tier | 0)), [a, b] = COINS[t]; return { cards: dice() < CARD[t] ? MANY[t] : 0, coins: a + Math.floor(dice() * (b - a + 1)) }; }
  /** Cards for the next level of a weapon that has n levels, or 0 when there is none. */
  const price = (n) => (n | 0) < LEVELS ? (n | 0) + 1 : 0;
  /** How much harder a weapon with n levels hits. */
  const lift = (id, n) => 1 + (TOP.includes(id) ? STEEP : STEP) * whole(n, LEVELS);
  /** What comes home from a match: only for who is still there at the end. */
  const home = (c, alive) => alive ? { cards: whole(c.cards, HOME), coins: whole(c.coins, PURSE) } : { cards: 0, coins: 0 };
  return { LEVELS, HOLD, PURSE, HOME, BRING, STORE, TOP, find, price, lift, home, whole };
});
