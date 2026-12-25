// What a driver carries on foot in Riftfall: guns, long katanas and great blades from the Market. Plain numbers, so the tests can read them.
// `hit` is measured as in shared/arms.js: in bullets of the car's machine gun. Guns share the car's drum (`use`); a blade needs none, but it has to get close.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.HANDDATA = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const G = { n: 1, speed: 1, fan: 0, push: 0, unit: 'bullets', brass: 1, casing: .32 };
  const ITEMS = [
    { ...G, id: 'sentry', name: 'Sentry', what: 'Carbine', kind: 'bullet', price: 0, line: 'Every driver starts with it. Steady at any distance.', cd: .12, hit: .75, use: .75, reach: 80, fan: .006, snd: 'shot' },
    { ...G, id: 'wasp', name: 'Wasp', what: 'Submachine gun', kind: 'bullet', price: 2000, line: 'Small, loud and very fast. Best up close.', cd: .07, hit: .5, use: .5, reach: 48, fan: .02, snd: 'shot' },
    { ...G, id: 'gatekeeper', name: 'Gatekeeper', what: 'Pump shotgun', kind: 'pellet', price: 3500, line: 'Walnut and steel. One pump, eight pellets.', cd: .85, n: 8, hit: .95, use: 8, speed: .85, reach: 30, fan: .05, push: .4, casing: .5, unit: 'shells', snd: 'scatter' },
    { ...G, id: 'longwatch', name: 'Longwatch', what: 'Marksman rifle', kind: 'shell', price: 90, cur: 'gems', line: 'A long barrel and a big scope. One shot at a time, across the whole street.', cd: 1.1, hit: 8, use: 8, speed: 1.6, reach: 140, push: .8, snd: 'cannon' },
    { id: 'nightfall', name: 'Nightfall', what: 'Long katana', kind: 'blade', hue: 0xcfe4ff, price: 6000, line: 'Bright steel, black silk. Never runs out of bullets.', cd: .62, hit: 5.6, reach: 3.4 },
    { id: 'redvow', name: 'Red Vow', what: 'Long katana', kind: 'blade', hue: 0xff5040, price: 110, cur: 'gems', line: 'Dark steel with a red edge line, in a red lacquered sheath.', cd: .58, hit: 5.6, reach: 3.6 },
    { id: 'dragontongue', name: 'Dragon Tongue', what: 'Long katana', kind: 'blade', hue: 0xff7a2a, price: 190, cur: 'gems', line: 'The edge glows like a forge. Made to go with Dragonborn.', cd: .6, hit: 6.2, reach: 3.8, glow: 1 },
    { id: 'nightwing', name: 'Night Wing', what: 'Winged axe', kind: 'blade', price: 9000, hue: 0xdfe8f2, line: 'Two black wings with bright edges. Slow to lift, hard to stop.', cd: .92, hit: 8.7, reach: 3.7 },
    { id: 'deadlock', name: 'Deadlock', what: 'Chained sickles', kind: 'blade', price: 100, cur: 'gems', hue: 0xff4a4a, line: 'One in each hand, a chain between them. The fastest blades there are.', cd: .42, hit: 4.0, reach: 3.1 },
    { id: 'bloodmoon', name: 'Blood Moon', what: 'War scythe', kind: 'blade', price: 140, cur: 'gems', hue: 0xff3a6a, line: 'A crescent that glows from inside. Sweeps wide.', cd: .84, hit: 8.1, reach: 4.2 },
    { id: 'sunbreaker', name: 'Sunbreaker', what: 'Great axe', kind: 'blade', price: 160, cur: 'gems', hue: 0xffa050, line: 'Old steel, gold, and a sun that still burns. The hardest hit on the shelf.', cd: 1.06, hit: 10.4, reach: 3.8 },
    { id: 'stormglass', name: 'Stormglass', what: 'Storm sword', kind: 'blade', price: 180, cur: 'gems', hue: 0x3aa8ff, line: 'Lightning caught in black glass. It has not gone out yet.', cd: .62, hit: 6.0, reach: 3.7 },
    { id: 'thornheart', name: 'Thornheart', what: 'Crystal scythe', kind: 'blade', price: 195, cur: 'gems', hue: 0xff2440, line: 'Red crystal grown over a black branch, with ribbons and chains.', cd: .80, hit: 7.9, reach: 4.2 },
  ];
  const FREE = 'sentry', is = (id) => ITEMS.some((w) => w.id === id), of = (id) => ITEMS.find((w) => w.id === id) || ITEMS[0], cur = (id) => of(id).cur || 'coins';
  /** Harm in a second with the trigger held, everything hitting. */
  const pace = (w) => (w.n || 1) * w.hit / w.cd;
  /** Bars for the shop, 0 to 1. */
  const bars = (w) => ({ Power: Math.min(1, .15 + (w.n || 1) * w.hit / 9.5), Speed: Math.min(1, .12 + .06 / w.cd), Reach: Math.max(.05, w.reach / 140) });
  /** Whatever was saved, made safe: {got, on}. */
  function clean(s) { s = s && typeof s === 'object' && !Array.isArray(s) ? s : {}; const got = [...new Set([FREE, ...(Array.isArray(s.got) ? s.got : []).filter((i) => typeof i === 'string' && is(i))])]; return { got, on: got.includes(s.on) ? s.on : FREE }; }
  return { ITEMS, FREE, is, of, cur, pace, bars, clean };
});
