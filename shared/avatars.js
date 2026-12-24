// The avatar cards: a picture for every player and every rival, in place of initials. Five pictures hold them:
// people (the drivers and the rivals, tools/avatars.js photographs them), icons and helmets (tools/avatars-cut.py cuts them
// from the finished art; market and hoods the same). Used by the game, the server and the tests.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.AVATARDATA = api; })(typeof self !== 'undefined' ? self : this, function () {
  const ACROSS = { people: 6, icons: 6, helmets: 6, market: 5, hoods: 5 }, ROWS = { people: 2, icons: 5, helmets: 5, market: 5, hoods: 5 };
  // Each sheet in the order of its picture: [id, name, kind, from]. Kinds: free; driver, comes with that driver; rival, theirs
  // alone; gift, handed out by a reward (from says which); shop, bought in the Market
  // (shared/market.js has the prices); and three nobody has to hand out: level, yours from that player level;
  // career, yours when that many rivals of the career are beaten; rank, yours from that Riftfall rank.
  const SHEETS = {
    people: [['ace', 'Ace', 'driver'], ['nova', 'Nova', 'driver'], ['blaze', 'Blaze', 'driver'], ['yuki', 'Yuki', 'driver'], ['bear', 'Bear', 'driver'], ['zuri', 'Zuri', 'driver'],
      ['mercer', 'Jade Mercer', 'rival'], ['brandt', 'Elias Brandt', 'rival'], ['cole', 'Sienna Cole', 'rival'], ['harlow', 'Owen Harlow', 'rival'], ['rourke', 'Dex Rourke', 'rival'], ['kane', 'Silas Kane', 'rival']],
    icons: [['eagle', 'Eagle', 'free'], ['macaw', 'Macaw', 'free'], ['owl', 'Owl', 'free'], ['hummingbird', 'Hummingbird', 'free'], ['raven', 'Raven', 'career', 1], ['reddragon', 'Red Dragon', 'career', 3],
      ['greendragon', 'Green Dragon', 'career', 4], ['icedragon', 'Ice Dragon', 'level', 35], ['voiddragon', 'Void Dragon', 'rank', 6], ['golddragon', 'Gold Dragon', 'rank', 2], null, null,
      null, null, null, null, null, null,
      null, null, null, null, ['racewhite', 'Race White', 'free'], ['blackgold', 'Black and Gold', 'gift', 'Season, free tier 8'],
      ['wolf', 'Wolf', 'free'], ['shadowwolf', 'Shadow Wolf', 'career', 6], ['blueshield', 'Blue Shield', 'career', 2], ['redshield', 'Red Shield', 'gift', 'Season, free tier 18'], ['crown', 'Crown', 'rank', 5], ['bolt', 'Lightning', 'free']],
    helmets: [['midnight', 'Midnight', 'free'], ['mint', 'Mint', 'free'], ['redline', 'Redline', 'free'], ['fishbowl', 'Fishbowl', 'level', 2], ['rust', 'Rust', 'level', 5], ['hornet', 'Hornet', 'free'],
      ['orbit', 'Orbit', 'level', 8], ['violet', 'Violet', 'level', 11], ['tangerine', 'Tangerine', 'level', 14], ['ironside', 'Ironside', 'gift', 'The Iron Fortnight event'], null, ['magenta', 'Magenta', 'level', 17],
      ['circuit', 'Circuit', 'level', 20], ['cobalt', 'Cobalt', 'level', 23], ['sandstorm', 'Sandstorm', 'level', 26], ['nightowl', 'Night Shift', 'gift', 'The Night Shift event'], ['polar', 'Polar', 'level', 29], ['carbon', 'Carbon', 'level', 32],
      ['blazeline', 'Blazeline', 'career', 5], ['aqua', 'Aqua', 'level', 38], ['bluewire', 'Blue Wire', 'level', 41], ['jumper', 'Jumpmaster', 'gift', 'The First Drop event'], ['pearl', 'Pearl', 'gift', 'Daily rewards, day five'], ['wasp', 'Wasp', 'level', 44],
      ['overload', 'Overload', 'rank', 4], ['deepspace', 'Deep Space', 'level', 47], ['afterburn', 'Afterburn', 'level', 50], ['chrome', 'Chrome', 'rank', 1], ['neonline', 'Neon Line', 'rank', 3], ['crimson', 'Crimson', 'level', 53]],
    market: [['greyhunter', 'Grey Hunter'], ['nightwolf', 'Night Wolf'], ['whitewolf', 'White Wolf'], ['redwolf', 'Red Wolf'], ['timberwolf', 'Timber Wolf'], ['redeye', 'Red Eye'], ['silverwolf', 'Silver Wolf'], ['bluefire', 'Blue Fire'], ['brownwolf', 'Brown Wolf'], ['snowwolf', 'Snow Wolf'],
      ['magmadragon', 'Magma Dragon'], ['tealdragon', 'Teal Dragon'], ['sundragon', 'Sun Dragon'], ['silverdragon', 'Silver Dragon'], ['crimsondragon', 'Crimson Dragon'], ['mossdragon', 'Moss Dragon'], ['duskdragon', 'Dusk Dragon'], ['copperdragon', 'Copper Dragon'], ['irondragon', 'Iron Dragon'], ['stormdragon', 'Storm Dragon'],
      ['hooded', 'The Hood'], ['violeteyes', 'Violet Eyes'], ['warhelm', 'War Helm'], ['crow', 'Crow'], ['fullmoon', 'Full Moon']].map((a) => a.concat('shop')),
    hoods: [null, ['crimsonhood', 'Crimson Hood'], ['royalhood', 'Royal Hood'], ['foresthood', 'Forest Hood'], ['ashhood', 'Ash Hood'], ['whitehood', 'White Hood'], ['paleeyes', 'Pale Eyes'], ['violethood', 'Violet Hood'], ['deserthood', 'Desert Hood'], ['hornedone', 'Horned One'],
      ['tealhood', 'Gilded Hood'], ['darkking', 'Dark King'], ['redscarf', 'Red Scarf'], ['ironmask', 'Iron Mask'], ['outlaw', 'Outlaw'], ['tattered', 'Tattered'], ['silvervine', 'Silver Vine'], ['keykeeper', 'Key Keeper'], ['greyhood', 'Grey Hood'], ['hornedlord', 'Horned Lord'],
      ['purplehood', 'Purple Hood'], ['skullhood', 'Skull Hood'], ['olivehood', 'Olive Hood'], ['iceprince', 'Ice Prince'], ['starhood', 'Star Hood']].map((a) => a && a.concat('shop')),
  };
  const LIST = Object.keys(SHEETS).flatMap((sheet) => SHEETS[sheet].map((a, i) => a && { id: a[0], name: a[1], kind: a[2], from: a[3] || '', sheet, i }).filter(Boolean));
  const of = (id) => LIST.find((a) => a.id === id) || null, FACES = LIST.filter((a) => a.sheet !== 'people' && ['free', 'level', 'shop'].includes(a.kind));
  /** An avatar somebody may show to others: known, and not a rival's own face. Otherwise nothing. */
  const clean = (id) => { const a = typeof id === 'string' ? of(id) : null; return a && a.kind !== 'rival' ? a.id : undefined; };
  /** The picture that goes with a name: a rival's own face, or one that is always the same for that name. */
  function face(name) { const n = String(name || '').toLowerCase(), a = of(n); if (a && a.kind === 'rival') return a.id; let h = 7; for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0; return FACES[h % FACES.length].id; }
  /** May this player use it? o: {drivers: hired drivers, got: cards that were given or bought, level, career: rivals beaten, rank: the highest Riftfall rank so far (0 to 6)}. */
  function has(id, o) { const a = of(id); return !!a && (a.kind === 'free' || a.kind === 'driver' && o.drivers.includes(id) || (a.kind === 'gift' || a.kind === 'shop') && o.got.includes(id) || (a.kind === 'level' || a.kind === 'career' || a.kind === 'rank') && o[a.kind] >= a.from); }
  /** Where a card stands on its sheet, as the background of anything square. */
  const place = (a) => `${(a.i % ACROSS[a.sheet]) * 100 / (ACROSS[a.sheet] - 1)}% ${Math.floor(a.i / ACROSS[a.sheet]) * 100 / (ROWS[a.sheet] - 1)}%/${ACROSS[a.sheet] * 100}% ${ROWS[a.sheet] * 100}% no-repeat`;
  return { ACROSS, ROWS, SHEETS, LIST, of, clean, face, has, place };
});
