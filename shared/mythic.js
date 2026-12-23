// Mythic skins: three of them, each with five levels that are opened one after the other. Names, prices and what a level
// brings. Plain data, used by the game, the tests and the server. The artwork and the moving parts are in game/src/mythic.js.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.MYTHICDATA = api; })(typeof self !== 'undefined' ? self : this, function () {
  const MAX = 5, COST = [180, 120, 160, 220, 320]; // gems for level 1, 2, ... A Mythic core opens any one level instead.
  const STEPS = ['Paint and decals', 'Living paint', 'Rims and exhaust', 'Moving body kit', 'Full transformation'];
  const LIST = [
    { id: 'wyrm', name: 'Ember Wyrm', line: 'Something old and hot is asleep under these scales.', fin: [.34, .45, .8], hue: [1, .25, .04], what: ['Black and red dragon scales, claw marks and a watching eye.', 'Heat runs through the scales from nose to tail, faster as you go faster.', 'Claw rims with a hot edge, and embers glowing in the exhaust.', 'Wings that open with speed and flare when you brake, over a spined back.', 'Horns, fangs and a tail. It wakes on the start line, and breathes fire when you win.'] },
    { id: 'tempest', name: 'Tempest', line: 'The quiet part of the storm, for now.', fin: [.16, .55, 1], hue: [.72, .86, 1], what: ['Pearl white over thundercloud grey, cut by lightning.', 'The lightning strikes: every bolt on the car lights up in its own time.', 'Broken-bolt rims and a white-hot exhaust.', 'Side blades, and a double wing that lies flat at speed and stands up when you brake.', 'A turning ring of storm drums behind you. It is struck by lightning at the start, and calls it down when you win.'] },
    { id: 'ronin', name: 'Last Ronin', line: 'No master. No second place.', fin: [.22, .15, 1], hue: [1, .07, .04], what: ['White lacquer armour laced with red cord, and a red sun on the bonnet.', 'Light runs along every cord, and the petals catch it.', 'Four-blade throwing-star rims and a crimson exhaust.', 'Shoulder plates that fan out with speed, and a wing made of two swords.', 'A golden crest and two war banners. It is drawn like a sword at the start, and wins in a storm of petals.'] },
  ];
  const of = (id) => LIST.find((m) => m.id === id) || null, int = (n) => Math.max(0, Math.min(MAX, Math.floor(Number(n) || 0)));
  /** What the player owns, from whatever was saved: {lv: {wyrm: 2}, cores}. */
  function clean(s) { s = s && typeof s === 'object' ? s : {}; const lv = {}; for (const m of LIST) { const l = int((s.lv || {})[m.id]); if (l) lv[m.id] = l; } return { lv, cores: Math.max(0, Math.floor(Number(s.cores) || 0)) }; }
  /** Gems for the next level after `l`, or 0 when there is none. */
  const next = (l) => l >= MAX ? 0 : COST[int(l)], total = COST.reduce((a, b) => a + b, 0);
  return { MAX, COST, STEPS, LIST, of, clean, next, total, level: int };
});
