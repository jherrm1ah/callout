// Car skins: what there is, what each one costs, the offer of the day, and the daily login rewards. Plain data and dates
// only, so the tests can read it. The artwork is in game/src/skins.js.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.SKINDATA = api; })(typeof self !== 'undefined' ? self : this, function () {
  const TIERS = { common: ['Common', '#b9bcc1', 700], rare: ['Rare', '#ffffff', 1600], epic: ['Epic', '#ffc94d', 3200], ultra: ['Ultra', '#ff4a3d', 150] };
  // Coins pay for every car, upgrade and skin, except the Ultra skins and the Mythics: those cost gems.
  // id, name, tier, price (gems for the Ultra ones, coins for the rest), one line, [roughness, metalness, clear coat], and for the top ones [glow, colour shift, the colour it shifts to]
  const LIST = [
    ['trackday', 'Track Day', 'common', 600, 'White, twin red stripes and a race number on the doors.', [.2, .1, 1]],
    ['stealth', 'Stealth', 'common', 600, 'Folded graphite panels with one thin red line.', [.46, .5, .3]],
    ['redline', 'Redline', 'common', 700, 'Red over white, split by a line that climbs to the tail.', [.2, .2, 1]],
    ['chequer', 'Chequer', 'common', 900, 'The flag, breaking up along the car.', [.22, .1, 1]],
    ['fieldissue', 'Field Issue', 'common', 800, 'Woodland camouflage, straight from the motor pool.', [.78, .05, 0]],
    ['dazzle', 'Dazzle', 'rare', 1400, 'Black and white angles. Hard to tell how fast it is coming.', [.3, .1, .8]],
    ['tiger', 'White Tiger', 'rare', 1600, 'Black stripes on white, from the spine to the sills.', [.24, .15, 1]],
    ['nightcamo', 'Night Camo', 'rare', 1300, 'Sharp grey camouflage with red chips.', [.6, .2, .1]],
    ['hotrod', 'Hot Rod', 'rare', 1800, 'Flames off the nose, over deep black.', [.14, .3, 1]],
    ['maple', 'Red Maple', 'rare', 1700, 'Leaves blowing back over pearl white.', [.2, .3, 1]],
    ['sandstorm', 'Sandstorm', 'rare', 1500, 'Desert pixels, worn thin where the sand hits first.', [.74, .05, 0]],
    ['arctic', 'Arctic Unit', 'rare', 1750, 'White splinter camouflage with red field marks.', [.5, .1, .25]],
    ['shatter', 'Shatter', 'epic', 2800, 'Red glass breaking into graphite.', [.14, .55, 1]],
    ['ink', 'Ink', 'epic', 3000, 'One brush, one stroke, no second try.', [.3, .05, .8]],
    ['kintsugi', 'Kintsugi', 'epic', 3600, 'Broken black, mended with gold.', [.22, .45, 1]],
    ['carbon', 'Carbon Hex', 'epic', 3200, 'Red cells burning away to carbon.', [.28, .6, 1]],
    ['warpaint', 'War Paint', 'epic', 3100, 'Olive drab, riveted plates and a mouth full of teeth.', [.6, .35, .1]],
    ['nightraid', 'Night Raid', 'epic', 3400, 'Matte black armour. Only the red markers give it away.', [.66, .4, .1]],
    ['mercury', 'Mercury', 'ultra', 120, 'Liquid chrome. It wears whatever is around it.', [.05, 1, 1], [0, .55, 0x4a0a08]],
    ['mantle', 'Mantle', 'ultra', 150, 'Black crust over live lava. It breathes.', [.62, .1, .2], [1.7, 0, 0]],
    ['openline', 'Open Line', 'ultra', 150, 'A voice on the line, lit down both sides.', [.3, .5, 1], [1.5, 0, 0]],
    ['tracer', 'Tracer Fire', 'ultra', 140, 'Gunmetal under fire, and every round leaves a light.', [.44, .75, .3], [1.6, 0, 0]],
    ['shift', 'Colour Shift', 'ultra', 120, 'Green from the front, gold along the edges.', [.16, .85, 1], [0, 1, 0xe8a020]],
    ['firstlight', 'First Light', 'ultra', 0, 'Not for sale. Only from seven days of logging in.', [.24, .45, 1], [1.2, 0, 0]],
    ['dropzone', 'Drop Zone', 'ultra', 0, 'Not for sale. Only from the First Drop event.', [.34, .4, .9], [1.1, 0, 0]],
    ['ironclad', 'Ironclad', 'ultra', 0, 'Not for sale. Only from the Iron Fortnight event.', [.42, .85, .35]],
    ['nightshift', 'Night Shift', 'ultra', 0, 'Not for sale. Only from the Night Shift event.', [.12, .5, 1], [1.5, 0, 0]],
    // One at the end of each season's pass (shared/market.js), from the second season on.
    ['whiteout', 'Whiteout', 'ultra', 0, 'Not for sale. Only from the Cold Front season.', [.16, .2, 1], [0, .35, 0x8fc8f0]],
    ['lasttrain', 'Last Train', 'ultra', 0, 'Not for sale. Only from the Deep Station season.', [.34, .5, .7], [1.3, 0, 0]],
    ['mirage', 'Mirage', 'ultra', 0, 'Not for sale. Only from the Dead Desert season.', [.3, .35, .8], [0, .4, 0xffb765]],
    ['xenoform', 'Xenoform', 'ultra', 0, 'Not for sale. Only from the Invasion season.', [.24, .2, 1], [1.5, 0, 0]],
    ['afterburner', 'Afterburner', 'ultra', 0, 'Not for sale. Only from the Iron Sky season.', [.36, .7, .3], [1.3, 0, 0]],
    // The others of each season: two on the pass, and one at the end of the row that is free for everybody.
    ['static', 'Static', 'epic', 0, 'Between two stations, all there is to hear.', [.5, .3, .3]],
    ['broadcast', 'Broadcast', 'epic', 0, 'Deep red, with the mast lying along the doors.', [.2, .3, 1]],
    ['frequency', 'Frequency', 'ultra', 0, 'Every voice on the line has a shape.', [.3, .4, .9], [.9, 0, 0]],
    ['blackice', 'Black Ice', 'epic', 0, 'You see it when you are already on it.', [.07, .35, 1]],
    ['icebreaker', 'Icebreaker', 'epic', 0, 'Hull paint, scraped white along the waterline.', [.38, .2, .6]],
    ['northwind', 'Northern Light', 'ultra', 0, 'Curtains of light over a frozen harbour.', [.16, .3, 1], [1.1, 0, 0]],
    ['platform', 'Platform Two', 'epic', 0, 'Tiles, green enamel and sixty years of soot.', [.3, .05, .8]],
    ['thirdrail', 'Third Rail', 'epic', 0, 'Bare steel and the yellow that means it is live.', [.5, .5, .15]],
    ['nightline', 'Night Line', 'ultra', 0, 'The whole network, and the one train still on it.', [.22, .25, 1], [.9, 0, 0]],
    ['dustrunner', 'Dust Runner', 'epic', 0, 'Rally stripes under three thousand kilometres of sand.', [.8, .05, 0]],
    ['saltflat', 'Salt Flat', 'epic', 0, 'Dried to plates, white to the horizon.', [.72, .05, 0]],
    ['sundown', 'Sundown', 'ultra', 0, 'The last light behind the mesas.', [.2, .25, 1], [.55, 0, 0]],
    ['firstcontact', 'First Contact', 'epic', 0, 'Somebody signed the field overnight.', [.4, .3, .5], [.8, 0, 0]],
    ['hivemind', 'Hive Mind', 'epic', 0, 'Cell by cell, and some of them are awake.', [.24, .3, 1], [.5, 0, 0]],
    ['resistance', 'Resistance', 'ultra', 0, 'Painted by hand, in a hurry, and meant.', [.82, .1, 0]],
    ['recon', 'Recon', 'epic', 0, 'Two greys and no lights. Nobody heard it pass.', [.62, .25, .05]],
    ['squadron', 'Squadron', 'epic', 0, 'Bare metal, rivets and a chequered nose.', [.26, .9, .2]],
    ['airspace', 'Airspace', 'ultra', 0, 'Sky camouflage under a pilot’s chart.', [.36, .3, .5]],
  ].map(([id, name, tier, price, line, fin, fx]) => ({ id, name, tier, price, line, fin, fx: fx || [0, 0, 0], cur: tier === 'ultra' ? 'gems' : 'coins' }));
  const of = (id) => LIST.find((s) => s.id === id) || null, SALE = LIST.filter((s) => s.price > 0);
  const num = (day) => Math.floor(Date.parse(day + 'T00:00:00Z') / 864e5) || 0;
  /** The skin that is 30% off on a day: the same for everybody, and over time every one of them. */
  function deal(day) { const s = SALE[((num(day) * 5) % SALE.length + SALE.length) % SALE.length]; return { id: s.id, price: s.cur === 'gems' ? Math.round(s.price * .7 / 5) * 5 : Math.round(s.price * .7 / 50) * 50, was: s.price }; }
  const price = (id, day) => { const s = of(id), d = day && deal(day); return !s ? 0 : d && d.id === id ? d.price : s.price; };

  // Seven days of logging in. A missed day costs nothing: the next one is simply still waiting.
  const WEEK = [{ cr: 300 }, { cr: 400 }, { skin: 'chequer', cr: 500 }, { cr: 500 }, { av: 'halo', cr: 600 }, { cr: 800 }, { skin: 'firstlight', cr: 1500 }];
  /** st: {d: the last day claimed, n: rewards taken so far}. The reward waiting today, or null when it is taken. */
  function waiting(st, day) { if (st && st.d === day) return null; const n = (st && st.n | 0) || 0; return { i: n % 7, n }; }
  /** What a day pays: its skin or its avatar card the first time, credits (`cr`) when that is already owned. avs: the avatar cards that were given. */
  const pays = (i, own, avs = []) => { const w = WEEK[i]; return w.skin && !own.includes(w.skin) ? { skin: w.skin } : w.av && !avs.includes(w.av) ? { av: w.av } : { cr: w.cr }; };
  return { TIERS, LIST, SALE, WEEK, of, deal, price, waiting, pays };
});
