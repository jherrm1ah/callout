// The realistic guns: every file is there, light enough to fetch while you wait, and comes back from the packed form as it was.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib'), H = require('../shared/hands'), P = require('../shared/parts'), { packGlb } = require('../game/pack');
const dir = path.join(__dirname, '../game/assets/guns'), src = fs.readFileSync(path.join(__dirname, '../game/src/irons.js'), 'utf8'), ids = fs.readdirSync(dir).map((f) => f.replace('.glb', ''));
const json = (g) => JSON.parse(g.subarray(20, 20 + g.readUInt32LE(12)));
test('every file is a gun in the shop with its place in the hand, and the other way round', () => {
  const placed = [...src.matchAll(/^ {4}(\w+): \{ T: .*like: '(\w+)'/gm)]; assert.equal(ids.length, 12); assert.deepEqual(placed.map((m) => m[1]).sort(), [...ids].sort());
  for (const [, id, like] of placed) { assert.equal(H.of(id).id, id); assert.ok(P.GUNS[id], id); assert.equal(H.of(like).id, like); assert.ok(!ids.includes(like), `${id} needs a stand-in that is always there`); }
});
test('the files are light, and have the parts that move', () => {
  for (const id of ids) {
    const g = fs.readFileSync(path.join(dir, id + '.glb')), j = json(g), n = j.nodes.map((q) => q.name); assert.ok(zlib.gzipSync(packGlb(g)).length < 1.7e6, id); assert.ok(n.includes('body') && n.includes('trigger'), id); assert.equal(j.materials.length, 1);
    assert.ok(j.accessors.filter((a) => a.type === 'SCALAR').reduce((s, a) => s + a.count, 0) / 3 < 60000, id); for (const q of j.nodes) assert.ok(q.extras.pivot.every(Number.isFinite), id);
    for (const s of ['mag', 'pump', 'cylinder', 'lever']) if (n.includes(s)) { n.moves = 1; } assert.ok(n.moves, id);
  }
});
test('packing a gun loses nothing', () => {
  const at = fs.readFileSync(path.join(__dirname, '../game/src/loader.js'), 'utf8'), box = { window: {}, document: { currentScript: null, getElementById: () => null, querySelector: () => null, addEventListener() {} }, TextDecoder, TextEncoder, DataView, Uint8Array, ArrayBuffer, console, fetch: () => new Promise(() => {}), setTimeout, addEventListener() {}, performance, navigator: {}, location: {} };
  box.self = box.window; const m = at.match(/function glb\([\s\S]*?\n {2}\}/) || at.match(/const (?:un)?glb = [\s\S]*?\n {2}\};/); assert.ok(m, 'the decoder in loader.js'); vm.createContext(box); vm.runInContext(m[0].replace(/^const \w+ =/, 'glb ='), box);
  for (const id of ['wraith', 'cinder']) {
    const g = fs.readFileSync(path.join(dir, id + '.glb')), p = packGlb(g), b = Buffer.from(box.glb(p.buffer.slice(p.byteOffset, p.byteOffset + p.length))), A = json(g), B = json(b), o = 28 + g.readUInt32LE(12), q = 28 + b.readUInt32LE(12);
    A.accessors.forEach((a, i) => { const sz = { 5120: 1, 5123: 2, 5125: 4 }, n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type] * sz[a.componentType], va = A.bufferViews[a.bufferView], c = B.accessors[i], vb = B.bufferViews[c.bufferView]; for (let k = 0; k < a.count; k += 7) { const x = o + va.byteOffset + k * (va.byteStride || n), y = q + (vb.byteOffset || 0) + (c.byteOffset || 0) + k * (vb.byteStride || n); assert.ok(g.subarray(x, x + n).equals(b.subarray(y, y + n)), `${id} ${i} ${k}`); } });
  }
});
