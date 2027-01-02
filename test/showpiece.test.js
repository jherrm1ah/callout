// The piece on display in the lobby: light enough for a phone, only something to look at, and turned by hand.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), zlib = require('zlib'), H = require('../shared/hands'), P = require('../shared/parts'), { packGlb } = require('../game/pack');
const at = (f) => path.join(__dirname, '..', f), src = fs.readFileSync(at('game/src/showpiece.js'), 'utf8'), g = fs.readFileSync(at('game/assets/show/meridian.glb')), j = JSON.parse(g.subarray(20, 20 + g.readUInt32LE(12)));
test('it is light: few triangles, one material, a small download', () => {
  assert.ok(j.accessors.filter((a) => a.type === 'SCALAR').reduce((s, a) => s + a.count, 0) / 3 < 30000); assert.equal(j.materials.length, 1); assert.ok(zlib.gzipSync(packGlb(g)).length < 2.2e6);
  const m = j.materials[0]; assert.ok(m.normalTexture && m.pbrMetallicRoughness.baseColorTexture && m.pbrMetallicRoughness.metallicRoughnessTexture);
});
test('it is as large as a real one beside a driver, and lies straight', () => {
  const b = j.nodes.map((n) => { const a = j.accessors[j.meshes[n.mesh].primitives[0].attributes.POSITION]; return [0, 1, 2].map((i) => [n.translation[i] + a.min[i] * n.scale[i], n.translation[i] + a.max[i] * n.scale[i]]); })[0], len = b[2][1] - b[2][0];
  assert.ok(len > .75 && len < .9, 'length ' + len); assert.ok(b[0][1] - b[0][0] < .08, 'with the handle that stands out on the left'); assert.ok(b[1][1] - b[1][0] < .3); assert.deepEqual(j.nodes.map((n) => n.name).sort(), ['body', 'pane']);
});
test('it cannot be bought, carried, fitted or fired', () => { assert.ok(!H.is('meridian')); assert.ok(!P.GUNS.meridian); assert.ok(!fs.existsSync(at('game/assets/guns/meridian.glb'))); assert.ok(!/\b(cd|hit|reach|speed|price)\s*:/.test(src)); });
test('it turns with the finger: no buttons for the views', () => { const l = fs.readFileSync(at('game/src/locker.js'), 'utf8'); assert.ok(/function swing\(/.test(l)); assert.ok(!/view-/.test(l + src)); });
test('in the menus every driver holds a rifle of their own, one there is a realistic model of; until it has come the hands rest', () => { const h = fs.readFileSync(at('game/src/hero.js'), 'utf8'), way = [...h.matchAll(/rest: '(\w+)'/g)].map((m) => m[1]), arm = [...h.matchAll(/(\w+): \{ w: '(\w+)'/g)]; assert.equal(way.length, 6); for (const w of way) assert.ok(new RegExp(`\\n    ${w}: \\{ (both|over)`).test(h), w); assert.deepEqual(arm.map((m) => m[1]), ['ace', 'nova', 'blaze', 'yuki', 'bear', 'zuri']); assert.equal(new Set(arm.map((m) => m[2])).size, 6); for (const [, , w] of arm) assert.ok(fs.existsSync(at(`game/assets/guns/${w}.glb`)), w); });
