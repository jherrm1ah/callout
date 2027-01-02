// What the Market sells for fighting: roof weapons and special skills. Plain numbers, so the tests can read them.
// A weapon's `hit` is measured in bullets of the machine gun that comes with every car, and `use` is how much of the drum
// one shot takes, so all of them do about the same harm for the same drum: they differ in reach, rhythm and feel.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.ARMDATA = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // cd: seconds between shots. n: pieces per shot. speed: against the machine gun's bullets. reach: metres. fan: its own spread.
  // near: how close a rival's driver wants to be before using it. push: how hard a hit shoves. unit: what the drum holds.
  const WEAPONS = [
    { id: 'rattler', name: 'Rattler', what: 'Machine gun', kind: 'bullet', price: 0, line: 'Six barrels and a lot of brass. Good at everything.', cd: .092, n: 1, hit: 1, use: 1, speed: 1, reach: 100, fan: 0, near: 58, push: 0, unit: 'bullets', snd: 'shot', brass: 1 },
    { id: 'hammer', name: 'Hammer', what: 'Twin autocannon', kind: 'shell', price: 1800, line: 'Two long barrels taking turns. Slower, heavier, and every hit shoves.', cd: .27, n: 1, hit: 3, use: 3, speed: .92, reach: 110, fan: 0, near: 62, push: 1.6, unit: 'shells', snd: 'cannon', brass: 1 },
    { id: 'breaker', name: 'Breaker', what: 'Scatter gun', kind: 'pellet', price: 1500, line: 'Four wide barrels at once. Get close first.', cd: .78, n: 9, hit: 1.3, use: 9, speed: .85, reach: 40, fan: .062, near: 24, push: .55, unit: 'shells', snd: 'scatter', brass: 1 },
    { id: 'furnace', name: 'Furnace', what: 'Flamethrower', kind: 'flame', price: 2400, line: 'Short reach. What it touches keeps burning.', cd: .062, n: 1, hit: .62, use: .62, speed: .3, reach: 24, fan: .05, near: 19, push: 0, burn: 2.2, unit: 'fuel', snd: 'flame' },
    { id: 'cutter', name: 'Cutter', what: 'Laser', kind: 'beam', price: 60, cur: 'gems', line: 'A straight red line. No waiting for bullets to arrive.', cd: .092, n: 1, hit: .82, use: 1, speed: 1e4, reach: 62, fan: 0, near: 50, push: 0, unit: 'charge', snd: 'beam' },
    { id: 'hornets', name: 'Hornets', what: 'Rocket pods', kind: 'rocket', price: 80, cur: 'gems', line: 'Small rockets that lean toward the car you are holding.', cd: .62, n: 1, hit: 6.2, use: 7, speed: .55, reach: 95, fan: .012, near: 60, push: 5, blast: 4.6, unit: 'rockets', snd: 'rocket' },
    { id: 'needle', name: 'Needle', what: 'Railgun', kind: 'rail', price: 110, cur: 'gems', line: 'One shot, then wait. It goes through every car in line.', cd: 1.45, n: 1, hit: 14, use: 15, speed: 1e4, reach: 135, fan: 0, near: 80, push: 7, pierce: 1, unit: 'slugs', snd: 'rail' },
    { id: 'longhorn', name: 'Longhorn', what: 'Heavy machine gun', kind: 'bullet', price: 1300, line: 'One long barrel and big rounds. Slow, steady, and a long way out.', cd: .17, n: 1, hit: 1.9, use: 1.9, speed: 1.1, reach: 125, fan: 0, near: 68, push: .5, unit: 'rounds', snd: 'heavy', brass: 1 },
    { id: 'tandem', name: 'Tandem', what: 'Twin heavy guns', kind: 'bullet', price: 2600, line: 'Two heavy barrels on one ring, never quiet at the same time.', cd: .105, n: 1, hit: 1.25, use: 1.25, speed: 1.05, reach: 108, fan: .006, near: 60, push: .3, unit: 'rounds', snd: 'heavy', brass: 1 },
    { id: 'warden', name: 'Warden', what: 'Remote turret', kind: 'bullet', price: 3000, line: 'Armour plates, a camera and a box of rounds that lasts. Nobody has to lean out.', cd: .145, n: 1, hit: 1.5, use: 1.25, speed: 1.1, reach: 118, fan: 0, near: 64, push: .4, unit: 'rounds', snd: 'heavy', brass: 1 },
    { id: 'outlaws', name: 'Outlaws', what: 'Bonnet guns', kind: 'bullet', price: 2200, line: 'Two machine guns on the bonnet, one on each side, and nothing on the roof.', cd: .08, n: 1, hit: .9, use: .9, speed: 1, reach: 94, fan: .01, near: 54, push: 0, unit: 'rounds', snd: 'shot', brass: 1 },
  ];
  // Every car has a skill of its own, free. The others can be bought and then fitted to any car.
  const SKILLS = { grudge: 2000, anvil: 2300, mastodon: 2500, outrider: 2400, brute: 1600, auron: 1800, kestrel: 1900, razor: 2100, mantis: 2200, fiend: 2400, vanta: 2400, veyronis: 40, b8z: 40, b8v: 50, b8k: 60, concept: 70 }, DEAR = ['veyronis', 'b8z', 'b8v', 'b8k', 'concept']; // the strong ones, in gems
  const weapon = (id) => WEAPONS.find((w) => w.id === id) || WEAPONS[0], isWeapon = (id) => WEAPONS.some((w) => w.id === id), isSkill = (id) => Object.prototype.hasOwnProperty.call(SKILLS, id);
  /** Harm in a second with the trigger held, everything hitting, in bullets of the machine gun. */
  const pace = (w) => w.n * w.hit / w.cd;
  /** How many shots a drum is good for. */
  const shots = (w, drum) => Math.floor(Math.max(0, drum) / w.use + 1e-6);
  /** Bars for the shop, 0 to 1. */
  const bars = (w) => ({ Power: Math.min(1, w.n * w.hit / 14 * .8 + .2), 'Fire rate': Math.min(1, .12 + .09 / w.cd * .85), Reach: w.reach / 135 });
  /** What is kept between visits: only things that exist, each once, and always the machine gun. */
  /** What a weapon or a skill is paid with: the strong ones with gems. */
  const cur = (id) => isWeapon(id) ? weapon(id).cur || 'coins' : DEAR.includes(id) ? 'gems' : 'coins';
  function clean(s) { s = s && typeof s === 'object' ? s : {}; const list = (a, ok) => [...new Set(Array.isArray(a) ? a.filter((i) => typeof i === 'string' && ok(i)) : [])]; return { w: [...new Set(['rattler', ...list(s.w, isWeapon)])], s: list(s.s, isSkill), fresh: list(s.fresh, (i) => isWeapon(i) || isSkill(i)) }; }
  return { WEAPONS, SKILLS, weapon, isWeapon, isSkill, cur, pace, shots, bars, clean };
});
