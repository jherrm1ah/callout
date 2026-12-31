// The avatar cards: a picture for every player and every rival, in place of initials. Six pictures hold them:
// people (the drivers and the rivals, tools/avatars.js photographs them), icons and helmets (tools/avatars-cut.py cuts them
// from the finished art; market and hoods the same). Used by the game, the server and the tests.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.AVATARDATA = api; })(typeof self !== 'undefined' ? self : this, function () {
  const ACROSS = { people: 6, icons: 6, helmets: 6, market: 5, hoods: 5, legends: 10 }, ROWS = { people: 2, icons: 5, helmets: 5, market: 5, hoods: 5, legends: 5 };
  // Each sheet in the order of its picture: [id, name, kind, from]. Kinds: free; driver, comes with that driver; rival, theirs
  // alone; gift, handed out by a reward (from says which); shop, bought in the Market
  // (shared/market.js has the prices); and three nobody has to hand out: level, yours from that player level;
  // career, yours when that many rivals of the career are beaten; rank, yours from that Riftfall rank.
  const SHEETS = {
    people: [['ace', 'Ace', 'driver'], ['nova', 'Nova', 'driver'], ['blaze', 'Blaze', 'driver'], ['yuki', 'Yuki', 'driver'], ['bear', 'Bear', 'driver'], ['zuri', 'Zuri', 'driver'],
      ['mercer', 'Jade Mercer', 'rival'], ['brandt', 'Elias Brandt', 'rival'], ['cole', 'Sienna Cole', 'rival'], ['harlow', 'Owen Harlow', 'rival'], ['rourke', 'Dex Rourke', 'rival'], ['kane', 'Silas Kane', 'rival']],
    icons: [['eagle', 'Eagle', 'free'], null, null, null, ['raven', 'Raven', 'career', 1], ['reddragon', 'Red Dragon', 'career', 3],
      ['greendragon', 'Green Dragon', 'career', 4], ['icedragon', 'Ice Dragon', 'level', 35], ['voiddragon', 'Void Dragon', 'rank', 6], ['golddragon', 'Gold Dragon', 'rank', 2], null, null,
      null, null, null, null, null, null,
      null, null, null, null, null, null,
      ['wolf', 'Wolf', 'free'], ['shadowwolf', 'Shadow Wolf', 'career', 6], ['blueshield', 'Blue Shield', 'career', 2], ['redshield', 'Red Shield', 'gift', 'Season, free tier 18'], ['crown', 'Crown', 'rank', 5], ['bolt', 'Lightning', 'free']],
    helmets: [['midnight', 'Midnight', 'free'], null, ['redline', 'Redline', 'free'], null, null, null,
      null, null, null, ['ironside', 'Ironside', 'gift', 'The Iron Fortnight event'], null, null,
      null, null, null, ['nightowl', 'Night Shift', 'gift', 'The Night Shift event'], null, null,
      null, null, null, ['jumper', 'Jumpmaster', 'gift', 'The First Drop event'], null, null,
      null, null, null, null, null, null],
    market: [['greyhunter', 'Grey Hunter'], ['nightwolf', 'Night Wolf'], ['whitewolf', 'White Wolf'], ['redwolf', 'Red Wolf'], ['timberwolf', 'Timber Wolf'], ['redeye', 'Red Eye'], ['silverwolf', 'Silver Wolf'], ['bluefire', 'Blue Fire'], ['brownwolf', 'Brown Wolf'], ['snowwolf', 'Snow Wolf'],
      ['magmadragon', 'Magma Dragon'], ['tealdragon', 'Teal Dragon'], ['sundragon', 'Sun Dragon'], ['silverdragon', 'Silver Dragon'], ['crimsondragon', 'Crimson Dragon'], ['mossdragon', 'Moss Dragon'], ['duskdragon', 'Dusk Dragon'], ['copperdragon', 'Copper Dragon'], ['irondragon', 'Iron Dragon'], ['stormdragon', 'Storm Dragon'],
      ['hooded', 'The Hood'], ['violeteyes', 'Violet Eyes'], ['warhelm', 'War Helm'], null, ['fullmoon', 'Full Moon']].map((a) => a && a.concat('shop')),
    hoods: [null, ['crimsonhood', 'Crimson Hood'], ['royalhood', 'Royal Hood'], ['foresthood', 'Forest Hood'], ['ashhood', 'Ash Hood'], ['whitehood', 'White Hood'], ['paleeyes', 'Pale Eyes'], ['violethood', 'Violet Hood'], ['deserthood', 'Desert Hood'], ['hornedone', 'Horned One'],
      ['tealhood', 'Gilded Hood'], ['darkking', 'Dark King'], ['redscarf', 'Red Scarf'], ['ironmask', 'Iron Mask'], ['outlaw', 'Outlaw'], ['tattered', 'Tattered'], ['silvervine', 'Silver Vine'], ['keykeeper', 'Key Keeper'], ['greyhood', 'Grey Hood'], ['hornedlord', 'Horned Lord'],
      ['purplehood', 'Purple Hood'], ['skullhood', 'Skull Hood'], ['olivehood', 'Olive Hood'], ['iceprince', 'Ice Prince'], ['starhood', 'Star Hood']].map((a) => a && a.concat('shop')),
    // The owner's own fifty, ten across (tools/avatars-legends.py).
    legends: [['violetveil', 'Violet Veil', 'shop'], ['blueskull', 'Blue Skull', 'level', 38], ['viking', 'Viking', 'level', 20], ['wink', 'Wink', 'level', 8], ['orc', 'Orc', 'level', 14], ['frostelf', 'Frost Elf', 'level', 29], ['gizmo', 'Gizmo', 'free'], ['warmaiden', 'War Maiden', 'shop'], ['thedeep', 'The Deep', 'level', 47], ['goggles', 'Goggles', 'free'],
      ['redriot', 'Red Riot', 'level', 17], ['bluereaper', 'Blue Reaper', 'rank', 4], ['lionheart', 'Lionheart', 'gift', 'Season, free tier 8'], ['moonlady', 'Moon Lady', 'shop'], ['spark', 'Spark', 'free'], ['neonvisor', 'Neon Visor', 'rank', 1], ['amethystdragon', 'Amethyst Dragon', 'shop'], ['halo', 'Halo', 'shop'], ['mochi', 'Mochi', 'level', 2], ['thunder', 'Thunder', 'free'],
      ['foxfire', 'Fox Fire', 'shop'], ['shogun', 'Shogun', 'level', 53], ['luna', 'Luna', 'free'], ['frostbeard', 'Frostbeard', 'shop'], ['astrocat', 'Astro Cat', 'free'], ['redmoon', 'Red Moon', 'shop'], ['coder', 'The Coder', 'free'], ['icefang', 'Ice Fang', 'rank', 3], ['nightprince', 'Night Prince', 'shop'], ['flora', 'Flora', 'level', 26],
      ['oldoak', 'Old Oak', 'shop'], ['beanie', 'Beanie', 'free'], ['steelface', 'Steel Face', 'level', 32], ['phoenix', 'Phoenix', 'level', 50], ['goldenqueen', 'Golden Queen', 'shop'], ['fairy', 'Fairy', 'shop'], ['thecount', 'The Count', 'shop'], ['snowleopard', 'Snow Leopard', 'shop'], ['wizard', 'Wizard', 'shop'], ['bluebeat', 'Blue Beat', 'level', 5],
      ['demon', 'Demon', 'career', 5], ['purplebeat', 'Purple Beat', 'level', 11], ['runebear', 'Rune Bear', 'level', 44], ['dunerider', 'Dune Rider', 'free'], ['ghost', 'Ghost', 'gift', 'Daily rewards, day five'], ['ronin', 'Ronin', 'level', 41], ['warowl', 'War Owl', 'free'], ['bluebell', 'Bluebell', 'shop'], ['crystal', 'Crystal', 'shop'], ['cybereye', 'Cyber Eye', 'level', 23]],
  };
  const LIST = Object.keys(SHEETS).flatMap((sheet) => SHEETS[sheet].map((a, i) => a && { id: a[0], name: a[1], kind: a[2], from: a[3] || '', sheet, i }).filter(Boolean));
  const of = (id) => LIST.find((a) => a.id === id) || null, FACES = LIST.filter((a) => a.sheet !== 'people' && ['free', 'level', 'shop'].includes(a.kind));
  // Cards that are gone, and the one that took the place of each: whoever had the first has the second.
  const OLD = { macaw: 'spark', owl: 'warowl', hummingbird: 'astrocat', racewhite: 'coder', mint: 'goggles', hornet: 'beanie', fishbowl: 'mochi', rust: 'bluebeat', orbit: 'wink', violet: 'purplebeat', tangerine: 'orc', magenta: 'redriot', circuit: 'viking', cobalt: 'cybereye', sandstorm: 'flora', polar: 'frostelf', carbon: 'steelface', aqua: 'blueskull', bluewire: 'ronin', wasp: 'runebear', deepspace: 'thedeep', afterburn: 'phoenix', crimson: 'shogun', blazeline: 'demon', blackgold: 'lionheart', pearl: 'ghost', overload: 'bluereaper', chrome: 'neonvisor', neonline: 'icefang', crow: 'nightprince' };
  /** An avatar somebody may show to others: known, and not a rival's own face. Otherwise nothing. */
  const clean = (id) => { const a = typeof id === 'string' ? of(Object.prototype.hasOwnProperty.call(OLD, id) ? OLD[id] : id) : null; return a && a.kind !== 'rival' ? a.id : undefined; };
  /** The picture that goes with a name: a rival's own face, or one that is always the same for that name. */
  function face(name) { const n = String(name || '').toLowerCase(), a = of(n); if (a && a.kind === 'rival') return a.id; let h = 7; for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0; return FACES[h % FACES.length].id; }
  /** May this player use it? o: {drivers: hired drivers, got: cards that were given or bought, level, career: rivals beaten, rank: the highest Riftfall rank so far (0 to 6)}. */
  function has(id, o) { const a = of(id); return !!a && (a.kind === 'free' || a.kind === 'driver' && o.drivers.includes(id) || (a.kind === 'gift' || a.kind === 'shop') && o.got.includes(id) || (a.kind === 'level' || a.kind === 'career' || a.kind === 'rank') && o[a.kind] >= a.from); }
  /** Where a card stands on its sheet, as the background of anything square. */
  const place = (a) => `${(a.i % ACROSS[a.sheet]) * 100 / (ACROSS[a.sheet] - 1)}% ${Math.floor(a.i / ACROSS[a.sheet]) * 100 / (ROWS[a.sheet] - 1)}%/${ACROSS[a.sheet] * 100}% ${ROWS[a.sheet] * 100}% no-repeat`;
  return { ACROSS, ROWS, SHEETS, LIST, OLD, of, clean, face, has, place };
});
