// Who races whom. One number says how strong a player is: their level, moved up or down by what their car can do beyond (or
// short of) what is normal at that level, and by how their last matches went. The server uses it to put strangers together
// (server/match.js), the game to pick the rivals when nobody is there, and the tests read the sums.
// Somebody with a setup their level cannot answer is SOMETIMES placed with higher levels, never every time.
(function (root, factory) { const api = factory(typeof module === 'object' && module.exports ? require('./level') : root.LEVELDATA); if (typeof module === 'object' && module.exports) module.exports = api; else root.FAIRDATA = api; })(typeof self !== 'undefined' ? self : this, function (LEVEL) {
  'use strict';
  const between = (a, b, x) => Math.max(a, Math.min(b, x)), whole = (n, top) => between(0, top, Math.floor(Number(n) || 0));
  // What a step of each upgrade is worth on the road, in points. All parts at three steps make 48.
  const PARTS = { engine: 3, tyres: 3, weight: 2, nitro: 2, transmission: 1.5, aero: 1.5, suspension: 1, brakes: 1, skill: 1 };
  // How hard a car pulls for its weight, 0 to 10. Every car is free to pick, so this counts for little.
  const CARS = { mastodon: 0, concept: 0, b8k: 0, anvil: 1, brute: 1, grudge: 2, outrider: 2, fiend: 2, kestrel: 2, veyronis: 3, auron: 3, razor: 4, b8z: 4, b8v: 6, mantis: 6, vanta: 10 };
  const FULL = Object.values(PARTS).reduce((a, w) => a + 3 * w, 0), RICH = 21000, USUAL = 3;
  const PER = .4, LOW = -4, HIGH = 18;            // levels for a point of setup, and the most it can move somebody

  /** Only what makes sense, whatever was sent: {lvl, up, car, arms, myth, form}. */
  function clean(s) {
    s = s && typeof s === 'object' ? s : {}; const up = {}; for (const k in PARTS) { const n = whole((s.up || {})[k], 3); if (n) up[k] = n; }
    return { lvl: Math.max(1, whole(s.lvl, LEVEL.TOP)), up, car: Object.prototype.hasOwnProperty.call(CARS, s.car) ? s.car : 'concept', arms: whole(s.arms, 6), myth: whole(s.myth, 5), form: between(-5, 5, Math.round(Number(s.form) || 0)) };
  }
  /** Points of setup that are normal at a level: the cheap steps come first, and a full set takes until about level 35. */
  const normal = (lvl) => USUAL + FULL * Math.pow(Math.min(1, LEVEL.from(lvl) / RICH), .7);
  /** Points of setup somebody has. Weapons count where there is shooting; a Mythic is only looks, so it counts as a little experience. */
  function setup(p, guns) { let n = CARS[p.car] + p.myth * 1.5; for (const k in p.up) n += p.up[k] * PARTS[k]; return n + (guns ? p.arms * 1.5 : 0); }
  /** {lvl, power, over}: power is the level somebody plays like, over is how far their setup lifts them above their own. */
  function rate(s, guns) {
    const p = clean(s), over = between(LOW, HIGH, (setup(p, guns) - normal(p.lvl)) * PER);
    return { lvl: p.lvl, over: Math.round(over * 10) / 10, power: Math.round(between(1, LEVEL.TOP + 10, p.lvl + over + p.form) * 10) / 10 };
  }
  /** How often somebody that far above their level is sent up: never for a normal setup, at most four times in five. */
  const chance = (over) => over < 2 ? 0 : between(.3, .8, .25 + over * .035);
  /** The level to look for this time: {at, up}. roll: a random number from 0 to 1. */
  function seek(r, roll) { const up = roll < chance(r.over); return { at: up || r.over < 2 ? r.power : Math.round((r.power - r.over) * 10) / 10, up }; }
  /** How far apart two players may be once one of them has waited this many seconds. After half a minute anybody is better than nobody. */
  const reach = (sec) => sec >= 30 ? 99 : 5 + Math.max(0, sec) * .5;
  /** The better the last matches went, the higher somebody is placed, and the other way round. Older matches fade. */
  const after = (form, place, of) => { const f = between(-5, 5, Number(form) || 0) * .85, s = of > 1 ? 1 - 2 * (between(1, of, place) - 1) / (of - 1) : 0; return Math.round(between(-5, 5, f + s) * 100) / 100; };
  // The Riftfall lobby: up to 100 cars, and AI rivals in every place no real player took. Nobody waits longer than `late` seconds. With `good` real
  // players it leaves after `soon` seconds, and goes on filling while more keep coming; with `few` it leaves after `mid`. The game itself never says who is who.
  const RIFT = { max: 100, good: 10, few: 2, soon: 10, mid: 25, late: 30, more: 4 };
  /** When a lobby that opened at `since` leaves, in milliseconds. n: real players in it, last: when the newest came. */
  const leaves = (n, since, last) => { const s = 1000, end = since + RIFT.late * s; return n >= RIFT.max ? Math.min(end, last + 3 * s) : n >= RIFT.good ? Math.min(end, Math.max(since + RIFT.soon * s, last + RIFT.more * s)) : n >= RIFT.few ? Math.max(since + RIFT.mid * s, Math.min(end, last + RIFT.more * s)) : end; };
  // Gun Race 20: twenty cars on one grid. Nobody waits longer than half a minute; rivals take the places that are left.
  const GRID = { max: 20, good: 10, soon: 20, late: 30, more: 4 };
  const lines = (n, since, last) => { const s = 1000, end = since + GRID.late * s; return n >= GRID.max ? Math.min(end, last + 3 * s) : n >= GRID.good ? Math.min(end, Math.max(since + GRID.soon * s, last + GRID.more * s)) : end; };
  return { RIFT, leaves, GRID, lines, PARTS, CARS, FULL, clean, normal, setup, rate, chance, seek, reach, after };
});
