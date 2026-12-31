// The avatar cards: a picture for every player and every rival, in place of initials. Five pictures hold them:
// icons and helmets (tools/avatars-cut.py cuts them
// from the finished art; market and hoods the same). Used by the game, the server and the tests.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.AVATARDATA = api; })(typeof self !== 'undefined' ? self : this, function () {
  const ACROSS = { icons: 6, helmets: 6, market: 5, hoods: 5, legends: 10, shadows: 10 }, ROWS = { icons: 5, helmets: 5, market: 5, hoods: 5, legends: 5, shadows: 5 };
  // Each sheet in the order of its picture: [id, name, kind, from]. Kinds: free;
  // gift, handed out by a reward (from says which); shop, bought in the Market
  // (shared/market.js has the prices); and three nobody has to hand out: level, yours from that player level;
  // career, yours when that many rivals of the career are beaten; rank, yours from that Riftfall rank.
  const SHEETS = {
    icons: [['eagle', 'Eagle', 'free'], null, null, null, ['raven', 'Raven', 'career', 1], ['reddragon', 'Red Dragon', 'shop'],
      ['greendragon', 'Green Dragon', 'shop'], ['icedragon', 'Ice Dragon', 'level', 30], ['voiddragon', 'Void Dragon', 'rank', 6], null, null, null,
      null, null, null, null, null, null,
      null, null, null, null, null, null,
      ['wolf', 'Wolf', 'free'], ['shadowwolf', 'Shadow Wolf', 'career', 6], ['blueshield', 'Blue Shield', 'career', 2], ['redshield', 'Red Shield', 'gift', 'Season, free tier 18'], null, ['bolt', 'Lightning', 'free']],
    helmets: [['midnight', 'Midnight', 'free'], null, ['redline', 'Redline', 'free'], null, null, null,
      null, null, null, ['ironside', 'Ironside', 'gift', 'The Iron Fortnight event'], null, null,
      null, null, null, ['nightowl', 'Night Shift', 'gift', 'The Night Shift event'], null, null,
      null, null, null, ['jumper', 'Jumpmaster', 'gift', 'The First Drop event'], null, null,
      null, null, null, null, null, null],
    market: [['greyhunter', 'Grey Hunter'], null, null, null, ['timberwolf', 'Timber Wolf'], ['redeye', 'Red Eye'], ['silverwolf', 'Silver Wolf'], ['bluefire', 'Blue Fire'], null, null,
      null, ['tealdragon', 'Teal Dragon'], null, ['silverdragon', 'Silver Dragon'], null, null, null, null, null, null,
      null, null, null, null, null].map((a) => a && a.concat('shop')),
    hoods: [null, ['crimsonhood', 'Crimson Hood'], ['royalhood', 'Royal Hood'], null, null, ['whitehood', 'White Hood'], ['paleeyes', 'Pale Eyes'], null, null, ['hornedone', 'Horned One'],
      ['tealhood', 'Gilded Hood'], null, null, null, null, null, null, ['keykeeper', 'Key Keeper'], null, ['hornedlord', 'Horned Lord'],
      ['purplehood', 'Purple Hood'], ['skullhood', 'Skull Hood'], ['olivehood', 'Olive Hood'], ['iceprince', 'Ice Prince'], null].map((a) => a && a.concat('shop')),
    // The owner's own fifty, ten across (tools/avatars-legends.py).
    legends: [['violetveil', 'Violet Veil', 'shop'], ['blueskull', 'Blue Skull', 'shop'], ['viking', 'Viking', 'shop'], ['wink', 'Wink', 'shop'], ['orc', 'Orc', 'shop'], ['frostelf', 'Frost Elf', 'shop'], ['gizmo', 'Gizmo', 'free'], ['warmaiden', 'War Maiden', 'shop'], ['thedeep', 'The Deep', 'level', 40], ['goggles', 'Goggles', 'free'],
      ['redriot', 'Red Riot', 'shop'], ['bluereaper', 'Blue Reaper', 'shop'], ['lionheart', 'Lionheart', 'gift', 'Season, free tier 8'], ['moonlady', 'Moon Lady', 'shop'], ['spark', 'Spark', 'free'], null, ['amethystdragon', 'Amethyst Dragon', 'shop'], ['halo', 'Halo', 'gift', 'Daily rewards, day five'], ['mochi', 'Mochi', 'level', 2], ['thunder', 'Thunder', 'free'],
      ['foxfire', 'Fox Fire', 'shop'], ['shogun', 'Shogun', 'shop'], ['luna', 'Luna', 'shop'], ['frostbeard', 'Frostbeard', 'shop'], ['astrocat', 'Astro Cat', 'free'], ['redmoon', 'Red Moon', 'shop'], ['coder', 'The Coder', 'free'], ['icefang', 'Ice Fang', 'rank', 3], ['nightprince', 'Night Prince', 'shop'], ['flora', 'Flora', 'shop'],
      ['oldoak', 'Old Oak', 'shop'], ['beanie', 'Beanie', 'shop'], ['steelface', 'Steel Face', 'shop'], ['phoenix', 'Phoenix', 'level', 50], ['goldenqueen', 'Golden Queen', 'shop'], ['fairy', 'Fairy', 'shop'], ['thecount', 'The Count', 'shop'], ['snowleopard', 'Snow Leopard', 'shop'], ['wizard', 'Wizard', 'shop'], ['bluebeat', 'Blue Beat', 'shop'],
      ['demon', 'Demon', 'career', 5], ['purplebeat', 'Purple Beat', 'level', 10], ['runebear', 'Rune Bear', 'shop'], ['dunerider', 'Dune Rider', 'shop'], ['ghost', 'Ghost', 'shop'], ['ronin', 'Ronin', 'shop'], ['warowl', 'War Owl', 'shop'], ['bluebell', 'Bluebell', 'shop'], ['crystal', 'Crystal', 'shop'], ['cybereye', 'Cyber Eye', 'level', 20]],
    // The owner's second fifty: soldiers, ninjas and samurai (tools/avatars-shadows.py).
    shadows: [['dustcloak', 'Dust Cloak', 'shop'], ['strawblade', 'Straw Blade', 'shop'], ['dispatch', 'Dispatch', 'shop'], ['redband', 'Red Band', 'shop'], ['gasmask', 'Gas Mask', 'shop'], ['signal', 'Signal', 'shop'], ['whiteoni', 'White Oni', 'shop'], ['overwatch', 'Overwatch', 'shop'], ['oldmaster', 'Old Master', 'shop'], ['arctic', 'Arctic', 'shop'],
      ['eyepatch', 'Eyepatch', 'shop'], ['redwanderer', 'Red Wanderer', 'shop'], ['ambervisor', 'Amber Visor', 'shop'], ['blueninja', 'Blue Ninja', 'shop'], ['bonehood', 'Bone Hood', 'shop'], ['desertscout', 'Desert Scout', 'shop'], ['silentstep', 'Silent Step', 'shop'], ['redsamurai', 'Red Samurai', 'shop'], ['redvisor', 'Red Visor', 'shop'], ['kunoichi', 'Kunoichi', 'shop'],
      ['marshwalker', 'Marsh Walker', 'shop'], ['pointman', 'Point Man', 'shop'], ['silverblade', 'Silver Blade', 'shop'], ['deadcalm', 'Dead Calm', 'shop'], ['orangecomms', 'Orange Comms', 'shop'], ['theelder', 'The Elder', 'shop'], ['blackwrap', 'Black Wrap', 'shop'], ['greycap', 'Grey Cap', 'shop'], ['moonsamurai', 'Moon Samurai', 'shop'], ['fieldmedic', 'Field Medic', 'shop'],
      ['redoni', 'Red Oni', 'shop'], ['clearsight', 'Clear Sight', 'shop'], ['redribbon', 'Red Ribbon', 'shop'], ['snowpilot', 'Snow Pilot', 'shop'], ['nightrain', 'Night Rain', 'shop'], ['dunescout', 'Dune Scout', 'shop'], ['youngblade', 'Young Blade', 'shop'], ['specs', 'Specs', 'shop'], ['whiteshroud', 'White Shroud', 'shop'], ['emberband', 'Ember Band', 'shop'],
      ['redpetals', 'Red Petals', 'shop'], ['breacher', 'Breacher', 'shop'], ['strawhat', 'Straw Hat', 'shop'], ['redalert', 'Red Alert', 'shop'], ['whiteband', 'White Band', 'shop'], ['quietone', 'Quiet One', 'shop'], ['bronzemask', 'Bronze Mask', 'shop'], ['polarunit', 'Polar Unit', 'shop'], ['whiteseal', 'White Seal', 'shop'], ['lastlight', 'Last Light', 'shop']],
  };
  const LIST = Object.keys(SHEETS).flatMap((sheet) => SHEETS[sheet].map((a, i) => a && { id: a[0], name: a[1], kind: a[2], from: a[3] || '', sheet, i }).filter(Boolean));
  const of = (id) => LIST.find((a) => a.id === id) || null, FACES = LIST.filter((a) => ['free', 'level', 'shop'].includes(a.kind));
  // Cards that are gone, and the one that took the place of each: whoever had the first has the second.
  const OLD = { macaw: 'spark', owl: 'astrocat', hummingbird: 'astrocat', racewhite: 'coder', mint: 'goggles', hornet: 'redline', fishbowl: 'mochi', rust: 'bluebeat', orbit: 'wink', violet: 'purplebeat', tangerine: 'orc', magenta: 'redriot', circuit: 'viking', cobalt: 'cybereye', sandstorm: 'flora', polar: 'frostelf', carbon: 'steelface', aqua: 'blueskull', bluewire: 'ronin', wasp: 'runebear', deepspace: 'thedeep', afterburn: 'phoenix', crimson: 'shogun', blazeline: 'demon', blackgold: 'lionheart', pearl: 'halo', overload: 'bluereaper', chrome: 'gizmo', neonline: 'icefang', crow: 'nightprince',
    brownwolf: 'bluebell', nightwolf: 'oldoak', redwolf: 'frostbeard', snowwolf: 'oldoak', whitewolf: 'warmaiden', duskdragon: 'royalhood', copperdragon: 'warmaiden', hooded: 'royalhood', warhelm: 'warmaiden', ironmask: 'tealhood', outlaw: 'tealhood', silvervine: 'tealhood', starhood: 'iceprince', magmadragon: 'amethystdragon', sundragon: 'hornedone', crimsondragon: 'amethystdragon', mossdragon: 'snowleopard', irondragon: 'redeye', stormdragon: 'bluefire', violeteyes: 'keykeeper', foresthood: 'olivehood', ashhood: 'paleeyes', deserthood: 'crimsonhood', greyhood: 'keykeeper', darkking: 'hornedlord', tattered: 'skullhood', ace: 'coder', nova: 'astrocat', blaze: 'thunder', yuki: 'spark', bear: 'goggles', zuri: 'thunder',
    neonvisor: 'gizmo', golddragon: 'wolf', crown: 'bolt', fullmoon: 'crystal', violethood: 'purplehood', redscarf: 'hornedone' };
  // Premium cards that used to be earned, and how: whoever had earned one before keeps it.
  const EARNED = { bluebeat: ['level', 5], wink: ['level', 8], orc: ['level', 14], redriot: ['level', 17], flora: ['level', 26], ronin: ['level', 41], steelface: ['level', 32], runebear: ['level', 44], frostelf: ['level', 29], viking: ['level', 20], shogun: ['level', 53], bluereaper: ['rank', 4], reddragon: ['career', 3], greendragon: ['career', 4], blueskull: ['level', 38] };
  // The card each rival of the career shows.
  const RIVAL = { mercer: 'moonlady', brandt: 'nightprince', cole: 'redriot', harlow: 'frostbeard', rourke: 'ronin', kane: 'thecount' };
  /** An avatar somebody may show to others: a known one. Otherwise nothing. */
  const clean = (id) => { const a = typeof id === 'string' ? of(Object.prototype.hasOwnProperty.call(OLD, id) ? OLD[id] : id) : null; return a ? a.id : undefined; };
  /** A saved list of cards, brought up to date. Where the stand-in for a gone card is there already, another card that costs at least as much comes instead. cost: the price of a card in coins. */
  function renew(list, cost) {
    const L = [...new Set(list.filter((k) => typeof k === 'string'))], out = L.filter((k) => of(k)); for (const k of L) { const c = !of(k) && clean(k); if (!c) continue; if (!out.includes(c)) { out.push(c); continue; }
      if (of(c).kind !== 'shop') continue; const q = LIST.filter((a) => a.kind === 'shop' && !out.includes(a.id)).sort((a, b) => cost(a.id) - cost(b.id)), e = q.find((a) => cost(a.id) >= cost(c)) || q[q.length - 1]; if (e) out.push(e.id); } return out;
  }
  /** The picture that goes with a name: a rival's own card, or one that is always the same for that name. */
  function face(name) { const n = String(name || '').toLowerCase(); if (Object.prototype.hasOwnProperty.call(RIVAL, n)) return RIVAL[n]; let h = 7; for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0; return FACES[h % FACES.length].id; }
  /** May this player use it? o: {got: cards that were given or bought, level, career: rivals beaten, rank: the highest Riftfall rank so far (0 to 6)}. */
  function has(id, o) { const a = of(id); return !!a && (a.kind === 'free' || (a.kind === 'gift' || a.kind === 'shop') && o.got.includes(id) || (a.kind === 'level' || a.kind === 'career' || a.kind === 'rank') && o[a.kind] >= a.from); }
  /** Where a card stands on its sheet, as the background of anything square. */
  const place = (a) => `${(a.i % ACROSS[a.sheet]) * 100 / (ACROSS[a.sheet] - 1)}% ${Math.floor(a.i / ACROSS[a.sheet]) * 100 / (ROWS[a.sheet] - 1)}%/${ACROSS[a.sheet] * 100}% ${ROWS[a.sheet] * 100}% no-repeat`;
  return { ACROSS, ROWS, SHEETS, LIST, OLD, EARNED, RIVAL, of, clean, renew, face, has, place };
});
