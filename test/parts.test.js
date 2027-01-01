// Scopes, magazines, muzzles, grips: every gun has numbers, no part makes a gun hit harder, and what is saved stays sane.
const test = require('node:test'), assert = require('node:assert'), P = require('../shared/parts'), H = require('../shared/hands'), A = require('../shared/arms');
test('there is a sight for every step from 1x to 6x, and the first one is free', () => {
  assert.deepEqual([...new Set(P.LIST.filter((p) => p.slot === 'sight').map((p) => p.zoom))], [1, 2, 3, 4, 6]); assert.deepEqual(P.FREE, ['firefly']);
  assert.equal(new Set(P.LIST.map((p) => p.id)).size, P.LIST.length); for (const p of P.LIST) { assert.ok(p.name && p.what && p.line && P.SLOTS[p.slot] && P.words(p).length); assert.ok(!p.hit && !p.cd && !p.n && !p.use, p.id); if (p.price) assert.ok(p.price >= 500 && p.price <= 5000); }
});
test('every gun has a magazine and takes a sight, and blades take nothing', () => {
  for (const w of H.ITEMS) { if (w.kind === 'blade') { assert.deepEqual(P.slots(w.id), []); assert.ok(!P.LIST.some((p) => P.fits(w.id, p))); continue; } const s = P.stats(w.id, {}); assert.ok(s.mag >= 3 && s.load > 1 && s.load < 4, w.id); assert.ok(P.slots(w.id).includes('sight'), w.id); for (const k of P.slots(w.id)) assert.ok(P.LIST.some((p) => p.slot === k && P.fits(w.id, p)), w.id + k); }
  for (const w of A.WEAPONS) assert.deepEqual(P.slots(w.id), ['sight', 'brace']);
});
test('parts stay small: reach, rounds and spread within bounds with everything on', () => {
  for (const w of H.ITEMS) { if (w.kind === 'blade') continue; const by = P.slots(w.id).map((s) => P.LIST.filter((p) => p.slot === s && P.fits(w.id, p)).map((p) => [s, p.id])); let all = [[]]; for (const L of by) all = all.flatMap((a) => L.map((b) => [...a, b])); for (const c of all) { const s = P.stats(w.id, Object.fromEntries(c)); assert.ok(s.reach * s.far <= 1.4 && s.reach > .9 && s.steady > .7 && s.load < 4.5 && s.zoom <= 6, w.id); } }
  assert.equal(P.stats('sentry', { mag: 'roundhouse' }).mag, 60); assert.ok(!P.fits('pinewood', 'roundhouse')); assert.equal(P.stats('pinewood', { mag: 'roundhouse' }).mag, 5); assert.equal(P.stats('redkite', { sight: 'firefly' }).zoom, 1); assert.equal(P.stats('sentry', { sight: 'hush' }).quiet, 1);
});
test('saved things are cleaned', () => {
  assert.deepEqual(P.clean(null), { got: ['firefly'], on: {} }); assert.deepEqual(P.clean({ got: ['farnorth', 'farnorth', 'nuke', 3], on: { sentry: { sight: 'farnorth', mag: 'longmag', x: 1 }, redvow: { sight: 'farnorth' }, rattler: { sight: 'farnorth', grip: 'slant' }, nuke: {} } }), { got: ['firefly', 'farnorth'], on: { sentry: { sight: 'farnorth' }, rattler: { sight: 'farnorth' } } });
  for (const v of [[], 'x', 5, { on: [] }, { got: 'firefly', on: { sentry: 'x' } }, { on: { __proto__: { a: 1 } } }]) assert.deepEqual(P.clean(v), { got: ['firefly'], on: {} });
});
