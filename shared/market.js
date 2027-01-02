// What things cost and what playing pays: gems, the season pass, bundles, the racer of the week, the daily spin.
// Plain data and sums, used by the game, the tests and the server, so there is only ever one price list.
// Coins come from racing. Gems are rarer: levels, seasons and daily play earn them. Nothing here takes real money yet:
// PACKS stays switched off until there are accounts and a payment provider that can be checked on the server.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.MARKETDATA = api; })(typeof self !== 'undefined' ? self : this, function () {
  const DAY = 864e5, num = (day) => { const t = Date.parse(day + 'T00:00:00Z'); return Number.isFinite(t) ? Math.floor(t / DAY) : 0; }, whole = (n) => Math.max(0, Math.floor(Number(n) || 0));

  // ---- gems that playing earns
  /** For reaching a level: a few each time, more on every fifth. */
  const levelGems = (n) => n < 2 ? 0 : n % 10 === 0 ? 50 : n % 5 === 0 ? 25 : 8;

  // ---- the season: six weeks, thirty tiers, a free row for everybody and a second row for the pass.
  // SEASONS: six different ones, one after the other; the seventh is the first again. What belongs to one alone: fa and fb, two avatar cards
  // (free tiers 8 and 18); sa and sb, two skins (free tiers 10 and 20); gun and skin (pass tiers 10 and 20); and top, the skin at the end of the pass.
  // car: a complete car at the end of the free row, for everybody who gets that far; the gems that lie there otherwise move two tiers down.
  // The first is as it always was: people are in the middle of it.
  const SEASONS = [
    { name: 'Open Line', line: 'The radio is on, and everybody is listening.', hue: '#ff5a48', fa: 'lionheart', fb: 'redshield', sa: 'nightcamo', sb: 'ink', gun: 'hornets', skin: 'shatter', top: 'openline' },
    { name: 'Cold Front', line: 'The harbour has frozen over. Nobody is going home.', hue: '#9fd0f2', fa: 'snowpilot', fb: 'polarunit', sa: 'arctic', sb: 'carbon', gun: 'needle', skin: 'mercury', top: 'whiteout', car: 'outrider' },
    { name: 'Deep Station', line: 'Lights out below. The last train is still running.', hue: '#f2c14a', fa: 'gasmask', fb: 'nightrain', sa: 'stealth', sb: 'nightraid', gun: 'breaker', skin: 'tracer', top: 'lasttrain' },
    { name: 'Dead Desert', line: 'The sand takes the road first, and then the cars.', hue: '#e8a257', fa: 'redwanderer', fb: 'bronzemask', sa: 'sandstorm', sb: 'warpaint', gun: 'furnace', skin: 'mantle', top: 'mirage' },
    { name: 'Invasion', line: 'They did not come to talk.', hue: '#8fdc6a', fa: 'ambervisor', fb: 'signal', sa: 'dazzle', sb: 'tiger', gun: 'cutter', skin: 'shift', top: 'xenoform' },
    { name: 'Iron Sky', line: 'Whoever owns the air owns the road below it.', hue: '#a9b6c6', fa: 'orangecomms', fb: 'eyepatch', sa: 'hotrod', sb: 'maple', gun: 'hammer', skin: 'kintsugi', top: 'afterburner' },
  ], theme = (n) => SEASONS[(Math.max(1, whole(n)) - 1) % SEASONS.length];
  const SEASON = { first: '2026-12-21', days: 42, tiers: 30, step: 150, price: 400 };
  /** The season a day falls in: {n, from, to, left}. Days before the first season count as the first. */
  function season(day) { const d = Math.max(0, num(day) - num(SEASON.first)), n = Math.floor(d / SEASON.days), from = num(SEASON.first) + n * SEASON.days, iso = (k) => new Date(k * DAY).toISOString().slice(0, 10); return { n: n + 1, from: iso(from), to: iso(from + SEASON.days), left: SEASON.days - d % SEASON.days }; }
  /** The day season n starts. */
  const begins = (n) => new Date((num(SEASON.first) + (Math.max(1, whole(n)) - 1) * SEASON.days) * DAY).toISOString().slice(0, 10);
  const tier = (points) => Math.min(SEASON.tiers, Math.floor(whole(points) / SEASON.step));
  // suit: 1 to 25, a place in the player's own order of the race suits (shared/suits.js): five each season, so the free row differs from player to player.
  const ROWS = SEASONS.map((q) => [{ 2: { suit: 1 }, 5: { gems: 10 }, 7: { suit: 2 }, 8: { av: q.fa }, 10: { skin: q.sa }, 12: { suit: 3 }, 15: { gems: 15 }, 17: { suit: 4 }, 18: { av: q.fb }, 20: { skin: q.sb }, 22: { suit: 5 }, 25: { gems: 15 }, ...(q.car ? { 28: { gems: 40 }, 30: { car: q.car } } : { 30: { gems: 40 } }) },
    { 1: { mythic: 1 }, 10: { gun: q.gun }, 15: { mythic: 1 }, 20: { skin: q.skin }, 25: { mythic: 1 }, 30: { skin: q.top } }]);
  /** What a tier gives on the free row (pass false) or the pass row (pass true) of season n. */
  function reward(t, pass, n = 1) { if (!(t >= 1 && t <= SEASON.tiers)) return null; n = Math.max(1, whole(n)) - 1; const s = ROWS[n % ROWS.length][pass ? 1 : 0][t]; if (s && s.suit) return { suit: s.suit + n % 5 * 5 }; if (s) return s; return pass ? t % 3 === 0 ? { gems: 15 } : { coins: 400 + 10 * t } : { coins: 150 + 10 * t }; }

  /** One player's season out of whatever was saved: {n, pts, pass, f, p}. A new season starts empty. f and p: tiers already taken. */
  function mine(s, day) { const n = season(day).n, ok = !!s && s.n === n, L = (a) => ok && Array.isArray(a) ? [...new Set(a.map(whole))].filter((t) => t >= 1 && t <= SEASON.tiers) : []; return { n, pts: ok ? whole(s.pts) : 0, pass: ok && !!s.pass, f: L(s && s.f), p: L(s && s.p) }; }
  /** What is reached and not taken yet: [[tier, on the pass row?], ...]. */
  function ready(s) { const L = []; for (let t = 1; t <= tier(s.pts); t++) { if (!s.f.includes(t)) L.push([t, false]); if (s.pass && !s.p.includes(t)) L.push([t, true]); } return L; }
  /** Coins in place of a thing the player already has. */
  const INSTEAD = { car: 6000, av: 300, suit: 400, skin: 700, gun: 900, skill: 900, racer: 2000 };

  // ---- the daily spin: free, once a day, and the odds are printed on the wheel. It can never be bought.
  const SPIN = [{ coins: 200, w: 34 }, { coins: 400, w: 25 }, { coins: 800, w: 14 }, { gems: 5, w: 15 }, { gems: 15, w: 7 }, { skin: 1, w: 4 }, { gems: 60, w: 1 }];
  const all = SPIN.reduce((a, s) => a + s.w, 0), odds = (i) => SPIN[i].w / all;
  /** Which slice a number from 0 to 1 lands on. */
  function land(r) { let k = Math.min(.999999999, Math.max(0, Number(r) || 0)) * all; for (let i = 0; i < SPIN.length; i++) { if (k < SPIN[i].w) return i; k -= SPIN[i].w; } return SPIN.length - 1; }

  // ---- offers
  const RACERS = ['nova', 'blaze', 'yuki', 'bear', 'zuri'], OFF = .3;
  /** The racer of the week, 30% off: the same for everybody, changing on Mondays. */
  function racer(day) { const w = Math.floor((num(day) + 3) / 7), n = RACERS.length; return { id: RACERS[(w % n + n) % n], off: OFF, left: 7 - (num(day) + 3) % 7 }; }
  const cut = (price, off, cur) => { const s = cur === 'gems' ? 5 : 50; return Math.round(price * (1 - off) / s) * s; };
  // What is paid with what. Gems: complete cars, Ultra skins, Mythics, the strong weapons and skills, the two best racers and
  // the season pass. Coins: upgrades, helmets, every other skin, weapon, skill and racer.
  // Cars: gems for each; the ones that cost nothing are there from the start.
  const CARS = { concept: 0, brute: 0, kestrel: 0, auron: 60, mantis: 70, fiend: 80, vanta: 90, grudge: 100, razor: 120, anvil: 130, b8z: 150, b8k: 170, b8v: 200, mastodon: 220, veyronis: 260, outrider: 240 };
  // Cars that no gems can buy: only the season they belong to gives them. {which: season}
  const WON = { outrider: 2 };
  // Avatars to buy (in the Vault). Animals and dragons: the plainer ones for coins, the rest for a few gems. Hoods: ten plain ones for the coins
  // that 15 gems are worth, the rest for gems.
  // The premium ones, chosen by the owner: only for gems, and dearer than the others. {how many gems: which}
  const PREMIUM = { 30: 'luna beanie dunerider warowl bluebeat wink orc redriot flora fairy violetveil', 40: 'tealdragon silverdragon ronin steelface runebear frostelf moonlady thecount whitehood ghost viking', 50: 'shogun foxfire bluereaper reddragon greendragon redmoon goldenqueen blueskull' };
  // From the second fifty (soldiers, ninjas, samurai): one price in coins for all of them.
  const SHADOWS = 'strawblade redband gasmask signal whiteoni oldmaster arctic eyepatch redwanderer ambervisor blueninja silentstep redsamurai redvisor kunoichi silverblade deadcalm orangecomms theelder moonsamurai fieldmedic redoni snowpilot nightrain youngblade specs whiteshroud emberband redpetals strawhat redalert whiteband quietone bronzemask polarunit whiteseal lastlight';
  const AVATARS = { greyhunter: [800, 'coins'], timberwolf: [800, 'coins'], silverwolf: [800, 'coins'], nightprince: [900, 'coins'], bluebell: [800, 'coins'], frostbeard: [1000, 'coins'], oldoak: [1200, 'coins'], crystal: [1200, 'coins'], snowleopard: [1500, 'coins'], wizard: [1500, 'coins'], 
    warmaiden: [10, 'gems'], amethystdragon: [15, 'gems'], 
    redeye: [15, 'gems'], bluefire: [15, 'gems'], 
    ...Object.fromEntries(['crimsonhood', 'paleeyes'].map((k) => [k, [1500, 'coins']])),
    ...Object.fromEntries(['hornedone', 'keykeeper', 'hornedlord', 'skullhood', 'iceprince'].map((k) => [k, [15, 'gems']])),
    ...Object.fromEntries(SHADOWS.split(' ').map((k) => [k, [1000, 'coins']])),
    ...Object.fromEntries(Object.entries(PREMIUM).flatMap(([n, l]) => l.split(' ').map((k) => [k, [+n, 'gems']]))) };
  /** What the player owns out of a saved list. played: this phone had a game before cars were sold, so nothing is taken away. */
  function cars(list, played) { const all = Object.keys(CARS); if (!Array.isArray(list) && played) return all.filter((id) => !WON[id]); return all.filter((id) => !CARS[id] || (Array.isArray(list) && list.includes(id))); }
  /** A price in coins, only to compare things that are paid with different money. */
  const worth = (n, cur) => cur === 'gems' ? n * 100 : n;
  // Bundles are bought once. `worth` is worked out from today's prices by whoever shows them, never written down here.
  const BUNDLES = [
    { id: 'starter', name: 'Starter', line: 'A clean skin and a first weapon.', price: 1500, has: [{ skin: 'redline' }, { gun: 'breaker' }] },
    { id: 'arena', name: 'Arena Night', line: 'Everything for the stadium.', price: 5400, has: [{ gun: 'furnace' }, { skill: 'razor' }, { skin: 'carbon' }] },
    { id: 'gold', name: 'Mended Gold', line: 'Kintsugi, Bear at the wheel, and a railgun on the roof.', price: 195, cur: 'gems', has: [{ skin: 'kintsugi' }, { racer: 'bear' }, { gun: 'needle' }] },
  ];
  const bundle = (id) => BUNDLES.find((b) => b.id === id) || null;
  /** What a bundle costs somebody who already has parts of it: only the rest is paid for. value(r): coins; has(r): owned? 0 when nothing is left. */
  function bundlePrice(b, value, has) { let all = 0, rest = 0; for (const r of b.has) { const v = value(r); all += v; if (r.coins || !has(r)) rest += v; } const left = b.has.some((r) => !r.coins && !has(r)); return !left ? 0 : b.cur === 'gems' ? Math.max(5, Math.round(b.price * rest / all / 5) * 5) : Math.max(50, Math.round(b.price * rest / all / 50) * 50); }
  // Music for the lobby, for gems. file: its name among the assets; one that is not in the build is not on sale.
  const SONGS = [{ id: 'lightsout', file: 'theme4', name: 'Lights Out', line: 'Slow, heavy and dark. War drums under a deep beat.', price: 60 }];
  const ADS = Object.freeze({ on: false, coins: 150, day: 5 }); // a rewarded advert, by choice, never in a race
  const PACKS = Object.freeze({ on: false, list: Object.freeze([{ id: 'g100', gems: 100 }, { id: 'g550', gems: 550 }, { id: 'g1200', gems: 1200 }]) });
  return { levelGems, SEASON, SEASONS, theme, begins, season, tier, reward, mine, ready, INSTEAD, bundlePrice, ADS, SPIN, odds, land, racer, cut, CARS, WON, PREMIUM, AVATARS, cars, worth, BUNDLES, bundle, SONGS, PACKS };
});
