// The avatar cards: a picture for every player and every rival, in place of initials. The order is the order in the picture
// game/assets/avatars.jpg (six across, tools/avatars.js photographs them). Used by the game, the server and the tests.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.AVATARDATA = api; })(typeof self !== 'undefined' ? self : this, function () {
  const ACROSS = 6;
  // [id, name, kind, where it comes from]. kind: free, driver (comes with that driver), rival (theirs alone), gift, rank.
  const LIST = [
    ['ace', 'Ace', 'driver'], ['nova', 'Nova', 'driver'], ['blaze', 'Blaze', 'driver'], ['yuki', 'Yuki', 'driver'], ['bear', 'Bear', 'driver'], ['zuri', 'Zuri', 'driver'],
    ['rookie', 'Rookie', 'free'], ['sade', 'Sade', 'free'], ['milo', 'Milo', 'free'], ['ines', 'Ines', 'free'], ['tariq', 'Tariq', 'free'], ['june', 'June', 'free'],
    ['mercer', 'Jade Mercer', 'rival'], ['brandt', 'Elias Brandt', 'rival'], ['cole', 'Sienna Cole', 'rival'], ['harlow', 'Owen Harlow', 'rival'], ['rourke', 'Dex Rourke', 'rival'], ['kane', 'Silas Kane', 'rival'],
    ['dawn', 'Early Bird', 'gift', 'Daily rewards, day five'], ['whiteout', 'Whiteout', 'gift', 'Season, free tier 8'], ['ember', 'Ember', 'gift', 'Season, free tier 18'],
    ['jumper', 'Jumpmaster', 'gift', 'The First Drop event'], ['ironside', 'Ironside', 'gift', 'The Iron Fortnight event'], ['nightowl', 'Night Owl', 'gift', 'The Night Shift event'],
    ['striker', 'The Striker', 'rank', 1], ['hunter', 'The Hunter', 'rank', 2], ['vanguard', 'The Vanguard', 'rank', 3], ['phantom', 'The Phantom', 'rank', 4], ['sovereign', 'The Sovereign', 'rank', 5], ['ascendant', 'The Ascendant', 'rank', 6],
  ].map(([id, name, kind, from], i) => ({ id, name, kind, from: from || '', i }));
  const of = (id) => LIST.find((a) => a.id === id) || null, FACES = LIST.filter((a) => a.kind === 'free' || a.kind === 'driver');
  /** An avatar somebody may show to others: known, and not a rival's own face. Otherwise nothing. */
  const clean = (id) => { const a = typeof id === 'string' ? of(id) : null; return a && a.kind !== 'rival' ? a.id : undefined; };
  /** The face that goes with a name: a rival's own, or one that is always the same for that name. */
  function face(name) { const n = String(name || '').toLowerCase(), a = of(n); if (a && a.kind === 'rival') return a.id; let h = 7; for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0; return FACES[h % FACES.length].id; }
  /** May this player use it? o: {drivers: hired drivers, got: cards that were given, rank: the highest Riftfall rank so far (0 to 6)}. */
  function has(id, o) { const a = of(id); return !!a && (a.kind === 'free' || a.kind === 'driver' && o.drivers.includes(id) || a.kind === 'gift' && o.got.includes(id) || a.kind === 'rank' && o.rank >= a.from); }
  return { ACROSS, LIST, of, clean, face, has };
});
