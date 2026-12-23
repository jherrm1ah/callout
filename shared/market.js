// What things cost and what playing pays: gems, the season pass, bundles, the racer of the week, the daily spin.
// Plain data and sums, used by the game, the tests and the server, so there is only ever one price list.
// Coins come from racing. Gems are rarer: levels, seasons and daily play earn them. Nothing here takes real money yet:
// PACKS stays switched off until there are accounts and a payment provider that can be checked on the server.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.MARKETDATA = api; })(typeof self !== 'undefined' ? self : this, function () {
  const DAY = 864e5, num = (day) => { const t = Date.parse(day + 'T00:00:00Z'); return Number.isFinite(t) ? Math.floor(t / DAY) : 0; }, whole = (n) => Math.max(0, Math.floor(Number(n) || 0));

  // ---- gems that playing earns
  /** For reaching a level: a few each time, more on every fifth. */
  const levelGems = (n) => n < 2 ? 0 : n % 10 === 0 ? 50 : n % 5 === 0 ? 25 : 8;

  // ---- the season: six weeks, thirty tiers, a free row for everybody and a second row for the pass
  const SEASON = { first: '2026-12-21', days: 42, tiers: 30, step: 150, price: 400 };
  /** The season a day falls in: {n, from, to, left}. Days before the first season count as the first. */
  function season(day) { const d = Math.max(0, num(day) - num(SEASON.first)), n = Math.floor(d / SEASON.days), from = num(SEASON.first) + n * SEASON.days, iso = (k) => new Date(k * DAY).toISOString().slice(0, 10); return { n: n + 1, from: iso(from), to: iso(from + SEASON.days), left: SEASON.days - d % SEASON.days }; }
  const tier = (points) => Math.min(SEASON.tiers, Math.floor(whole(points) / SEASON.step));
  const FREE = { 5: { gems: 10 }, 10: { skin: 'nightcamo' }, 15: { gems: 15 }, 20: { skin: 'ink' }, 25: { gems: 15 }, 30: { gems: 40 } };
  const PASS = { 1: { mythic: 1 }, 10: { gun: 'hornets' }, 15: { mythic: 1 }, 20: { skin: 'shatter' }, 25: { mythic: 1 }, 30: { skin: 'openline' } };
  /** What a tier gives on the free row (pass false) or the pass row (pass true). */
  function reward(t, pass) { if (!(t >= 1 && t <= SEASON.tiers)) return null; const s = (pass ? PASS : FREE)[t]; if (s) return s; return pass ? t % 3 === 0 ? { gems: 15 } : { coins: 400 + 10 * t } : { coins: 150 + 10 * t }; }

  /** One player's season out of whatever was saved: {n, pts, pass, f, p}. A new season starts empty. f and p: tiers already taken. */
  function mine(s, day) { const n = season(day).n, ok = !!s && s.n === n, L = (a) => ok && Array.isArray(a) ? [...new Set(a.map(whole))].filter((t) => t >= 1 && t <= SEASON.tiers) : []; return { n, pts: ok ? whole(s.pts) : 0, pass: ok && !!s.pass, f: L(s && s.f), p: L(s && s.p) }; }
  /** What is reached and not taken yet: [[tier, on the pass row?], ...]. */
  function ready(s) { const L = []; for (let t = 1; t <= tier(s.pts); t++) { if (!s.f.includes(t)) L.push([t, false]); if (s.pass && !s.p.includes(t)) L.push([t, true]); } return L; }
  /** Coins in place of a thing the player already has. */
  const INSTEAD = { skin: 700, gun: 900, skill: 900, racer: 2000 };

  // ---- the daily spin: free, once a day, and the odds are printed on the wheel. It can never be bought.
  const SPIN = [{ coins: 200, w: 34 }, { coins: 400, w: 25 }, { coins: 800, w: 14 }, { gems: 5, w: 15 }, { gems: 15, w: 7 }, { skin: 1, w: 4 }, { gems: 60, w: 1 }];
  const all = SPIN.reduce((a, s) => a + s.w, 0), odds = (i) => SPIN[i].w / all;
  /** Which slice a number from 0 to 1 lands on. */
  function land(r) { let k = Math.min(.999999999, Math.max(0, Number(r) || 0)) * all; for (let i = 0; i < SPIN.length; i++) { if (k < SPIN[i].w) return i; k -= SPIN[i].w; } return SPIN.length - 1; }

  // ---- offers
  const RACERS = ['nova', 'blaze', 'yuki', 'bear', 'zuri'], OFF = .3;
  /** The racer of the week, 30% off: the same for everybody, changing on Mondays. */
  function racer(day) { const w = Math.floor((num(day) + 3) / 7), n = RACERS.length; return { id: RACERS[(w % n + n) % n], off: OFF, left: 7 - (num(day) + 3) % 7 }; }
  const cut = (price, off) => Math.round(price * (1 - off) / 50) * 50;
  // Bundles are bought once. `worth` is worked out from today's prices by whoever shows them, never written down here.
  const BUNDLES = [
    { id: 'starter', name: 'Starter', line: 'A clean skin, a first weapon and coins for upgrades.', gems: 90, has: [{ skin: 'redline' }, { gun: 'breaker' }, { coins: 1500 }] },
    { id: 'arena', name: 'Arena Night', line: 'Everything for the stadium.', gems: 240, has: [{ gun: 'furnace' }, { skill: 'razor' }, { skin: 'carbon' }] },
    { id: 'gold', name: 'Mended Gold', line: 'Kintsugi, Bear at the wheel, and a railgun on the roof.', gems: 480, has: [{ skin: 'kintsugi' }, { racer: 'bear' }, { gun: 'needle' }] },
  ];
  const bundle = (id) => BUNDLES.find((b) => b.id === id) || null;
  /** What a bundle costs somebody who already has parts of it: only the rest is paid for. value(r): coins; has(r): owned? 0 when nothing is left. */
  function bundlePrice(b, value, has) { let all = 0, rest = 0; for (const r of b.has) { const v = value(r); all += v; if (r.coins || !has(r)) rest += v; } const left = b.has.some((r) => !r.coins && !has(r)); return !left ? 0 : Math.max(5, Math.round(b.gems * rest / all / 5) * 5); }
  const ADS = Object.freeze({ on: false, coins: 150, day: 5 }); // a rewarded advert, by choice, never in a race
  const PACKS = Object.freeze({ on: false, list: Object.freeze([{ id: 'g100', gems: 100 }, { id: 'g550', gems: 550 }, { id: 'g1200', gems: 1200 }]) });
  return { levelGems, SEASON, season, tier, reward, mine, ready, INSTEAD, bundlePrice, ADS, SPIN, odds, land, racer, cut, BUNDLES, bundle, PACKS };
});
