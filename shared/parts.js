// What can be swapped on a weapon: sights from 1x to 6x, magazines, muzzles and grips for the guns a driver carries (shared/hands.js), a sight and
// a stabiliser for the weapon on the roof (shared/arms.js). Plain numbers, so the tests can read them. A part changes the feel of a gun, never the
// harm it does: no part touches `hit` or `cd`. Bought once, a part fits every weapon that takes it.
(function (root, factory) { const api = factory(typeof require === 'function' ? require('./hands') : root.HANDDATA, typeof require === 'function' ? require('./arms') : root.ARMDATA); if (typeof module === 'object' && module.exports) module.exports = api; else root.PARTDATA = api; })(typeof self !== 'undefined' ? self : this, function (H, A) {
  'use strict';
  // zoom: how much nearer. size, load: rounds in the magazine and seconds to change it. steady: spread. reach: metres. kick: how hard it jumps.
  // quick: how fast it comes up to the eye. quiet: how loud it stays. walk: spread on the move.
  const LIST = [
    { id: 'firefly', slot: 'sight', name: 'Firefly', what: 'Red dot, 1x', zoom: 1, price: 0, car: 1, line: 'A small red dot in clear glass. Both eyes open. Every Riftborn has one.' },
    { id: 'doorway', slot: 'sight', name: 'Doorway', what: 'Holo sight, 1x', zoom: 1, price: 1000, car: 1, quick: 1.2, line: 'A wide window with a ring in it. The quickest to look through.' },
    { id: 'halfway', slot: 'sight', name: 'Halfway', what: 'Prism scope, 2x', zoom: 2, price: 1500, car: 1, line: 'Short and tough. Twice as near, and still good across a street.' },
    { id: 'ridgeline', slot: 'sight', name: 'Ridgeline', what: 'Scope, 3x', zoom: 3, price: 2400, car: 1, quick: .9, line: 'Three times as near, with a drop ladder under the cross.' },
    { id: 'farnorth', slot: 'sight', name: 'Far North', what: 'Scope, 4x', zoom: 4, price: 3600, car: 1, quick: .8, line: 'Four times as near. Big glass and a cross as thin as a hair.' },
    { id: 'highpoint', slot: 'sight', name: 'High Point', what: 'Long scope, 6x', zoom: 6, price: 4800, quick: .7, line: 'Six times as near. For whoever shoots from the far end of the street.' },
    { id: 'longmag', slot: 'mag', name: 'Long Mag', what: 'Half as many rounds again', size: 1.5, load: 1.12, price: 1400, line: 'More rounds before you have to look down.' },
    { id: 'twinmag', slot: 'mag', name: 'Twin Mag', what: 'Two, side by side', load: .62, price: 1800, line: 'Two magazines in one clamp. Flip it over and go on.' },
    { id: 'roundhouse', slot: 'mag', name: 'Roundhouse', what: 'Drum, twice the rounds', size: 2, load: 1.4, quick: .88, price: 3200, auto: 1, line: 'A drum for fast guns. Heavy, and slow to change.' },
    { id: 'anchor', slot: 'muzzle', name: 'Anchor', what: 'Muzzle brake', kick: .5, price: 1000, line: 'Lets the gas out sideways, so the gun stays down.' },
    { id: 'hush', slot: 'muzzle', name: 'Hush', what: 'Silencer', quiet: .4, kick: .85, steady: .9, reach: .92, price: 1700, line: 'Soft, dark and a little steadier. Costs some reach.' },
    { id: 'longbore', slot: 'muzzle', name: 'Longbore', what: 'Long barrel', reach: 1.12, quick: .92, price: 2200, line: 'A hand of fluted steel more, and further to go.' },
    { id: 'upright', slot: 'grip', name: 'Upright', what: 'Standing grip', walk: .5, kick: .9, price: 900, line: 'Something to hold on to. Steady while you walk.' },
    { id: 'slant', slot: 'grip', name: 'Slant', what: 'Slanted grip', quick: 1.35, price: 1100, line: 'The wrist stays straight, the gun comes up faster.' },
    { id: 'redline', slot: 'grip', name: 'Red Line', what: 'Laser', steady: .8, price: 2000, line: 'A thin red line where the barrel points.' },
    { id: 'gyro', slot: 'brace', name: 'Gyro', what: 'Stabiliser', walk: .35, kick: .5, price: 2600, car: 1, line: 'Two spinning wheels hold the roof gun still at any speed.' },
  ];
  const SLOTS = { sight: 'Sight', mag: 'Magazine', muzzle: 'Muzzle', grip: 'Under the barrel', brace: 'Mount' };
  const of = (id) => LIST.find((p) => p.id === id) || null, is = (id) => typeof id === 'string' && !!of(id), FREE = LIST.filter((p) => !p.price).map((p) => p.id);
  // Rounds, seconds to load, and what fits: s sight, m magazine, z muzzle, g grip. zoom: its own scope. stock: the parts it comes with.
  const GUNS = {
    sentry: { mag: 30, load: 1.7, fits: 'smzg', stock: { sight: 'firefly', mag: 'std', muzzle: 'anchor' } }, wasp: { mag: 30, load: 1.45, fits: 'smzg', stock: { sight: 'doorway', mag: 'std', muzzle: 'hush' } }, gatekeeper: { mag: 6, load: 2.2, fits: 's', stock: { sight: 'firefly' } }, longwatch: { mag: 5, load: 2.1, fits: 'smzg', zoom: 3, stock: { sight: 'ridgeline', mag: 'std', muzzle: 'anchor' } },
    blackscale: { mag: 30, load: 1.8, fits: 'smzg', stock: { sight: 'firefly' } }, frostfang: { mag: 32, load: 1.7, fits: 'smzg', stock: { sight: 'firefly' } }, goldmane: { mag: 25, load: 1.9, fits: 'smzg', stock: { sight: 'firefly' } }, anvil: { mag: 75, load: 3.2, fits: 'sz', stock: { sight: 'firefly' } }, dune: { mag: 30, load: 1.7, fits: 'smzg', stock: { sight: 'doorway', muzzle: 'hush' } },
    emberdrum: { mag: 14, load: 2.4, fits: 'sg', stock: { sight: 'firefly' } }, bluejay: { mag: 12, load: 1.8, fits: 'smzg', zoom: 2 }, ghostline: { mag: 28, load: 1.5, fits: 'smz', stock: { sight: 'doorway' } }, redkite: { mag: 4, load: 2.6, fits: 'smzg', zoom: 4 }, pinewood: { mag: 5, load: 2.4, fits: 'smzg', zoom: 3 },
    thunderclap: { mag: 6, load: 2, fits: 's' }, fourfold: { mag: 3, load: 2.4, fits: 's', stock: { sight: 'doorway' } }, doorman: { mag: 8, load: 2.3, fits: 's', stock: { sight: 'firefly' } }, badger: { mag: 32, load: 1.4, fits: 'smz' },
    mossback: { mag: 5, load: 2.5, fits: 's', zoom: 4 }, redliner: { mag: 16, load: 2.6, fits: 's' }, timberline: { mag: 20, load: 1.9, fits: 'sz', zoom: 3 }, wraith: { mag: 30, load: 1.6, fits: 'sz' }, vulcan: { mag: 5, load: 2.8, fits: 's', zoom: 4 }, sandviper: { mag: 36, load: 1.45, fits: 's' },
    kodiak: { mag: 28, load: 1.8, fits: 'sz', zoom: 2 }, cinder: { mag: 6, load: 2.1, fits: 's' }, outlaw: { mag: 8, load: 2.4, fits: 's', zoom: 2 }, hammerhead: { mag: 80, load: 3.3, fits: 'sz', zoom: 2 }, bulwark: { mag: 7, load: 2.4, fits: 's', stock: { sight: 'firefly' } }, solstice: { mag: 20, load: 1.8, fits: 's' },
  }, LETTER = { sight: 's', mag: 'm', muzzle: 'z', grip: 'g' };
  /** Does this part go on this weapon? Not the one it comes with; and the drum is only for guns that keep firing. */
  const fits = (gun, p) => { p = typeof p === 'string' ? of(p) : p; if (!p) return false; if (A.isWeapon(gun)) return !!p.car; const g = GUNS[gun]; return !!g && p.slot in LETTER && g.fits.includes(LETTER[p.slot]) && (g.stock || {})[p.slot] !== p.id && (!p.auto || H.of(gun).cd < .2); };
  const slots = (gun) => A.isWeapon(gun) ? ['sight', 'brace'] : GUNS[gun] ? Object.keys(LETTER).filter((s) => GUNS[gun].fits.includes(LETTER[s])) : [];
  /** What a weapon does with these parts on: {sight: id, ...}. far: how much further it is good for with the eye at the scope. */
  function stats(gun, sel) {
    const g = GUNS[gun] || {}, o = { zoom: g.zoom || 1, mag: g.mag || 0, load: g.load || 0, steady: 1, reach: 1, kick: 1, quick: 1, quiet: 1, walk: 1 };
    for (const s in sel || {}) { const p = of(sel[s]); if (!p || p.slot !== s || !fits(gun, p)) continue; if (p.zoom) o.zoom = p.zoom; for (const k of ['load', 'steady', 'reach', 'kick', 'quick', 'quiet', 'walk']) if (p[k]) o[k] *= p[k]; if (p.size) o.mag = Math.round(o.mag * p.size); }
    o.far = 1 + .08 * (Math.min(4, o.zoom) - 1); return o;
  }
  /** What a part does, in words for the shop. */
  function words(p) {
    const L = [], pc = (v) => Math.round(Math.abs(v - 1) * 100) + '%'; if (p.zoom) L.push(`${p.zoom}x view`); if (p.zoom > 1) L.push(`+${Math.round(8 * (Math.min(4, p.zoom) - 1))}% reach while aiming`); if (p.size) L.push(`+${pc(p.size)} rounds`); if (p.load) L.push(p.load < 1 ? `loads ${pc(p.load)} faster` : `loads ${pc(p.load)} slower`);
    if (p.steady) L.push(`${pc(p.steady)} steadier`); if (p.walk) L.push(`${pc(p.walk)} steadier on the move`); if (p.kick) L.push(`${pc(p.kick)} less kick`); if (p.quiet) L.push('much quieter'); if (p.reach) L.push(`${p.reach > 1 ? '+' : '-'}${pc(p.reach)} reach`); if (p.quick) L.push(p.quick > 1 ? `aims ${pc(p.quick)} faster` : `aims ${pc(p.quick)} slower`); return L;
  }
  /** Whatever was saved, made safe: {got: [ids], on: {gun: {slot: id}}}. Only parts that are owned and fit. */
  function clean(s) {
    const ob = (v) => v && typeof v === 'object' && !Array.isArray(v) ? v : {}; s = ob(s); const got = [...new Set([...FREE, ...(Array.isArray(s.got) ? s.got : []).filter(is)])], on = {}, was = ob(s.on);
    for (const g of [...Object.keys(GUNS), ...A.WEAPONS.map((w) => w.id)]) { const q = ob(Object.prototype.hasOwnProperty.call(was, g) ? was[g] : null), r = {}; for (const k of slots(g)) if (is(q[k]) && got.includes(q[k]) && of(q[k]).slot === k && fits(g, q[k])) r[k] = q[k]; if (Object.keys(r).length) on[g] = r; } return { got, on };
  }
  return { LIST, SLOTS, GUNS, FREE, of, is, fits, slots, stats, words, clean };
});
