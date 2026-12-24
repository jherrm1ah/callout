const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), D = require('../shared/suits.js'), A = path.join(__dirname, '../game/assets/armour');
test('every suit of armour belongs to an outfit and has the bones and moves game/src/armour.js counts on', () => {
  const L = fs.readdirSync(A).filter((f) => f.endsWith('.glb')); for (const q of D.OUTFITS) assert.ok(L.includes(q.id + '.glb'), q.id + ' has no body');
  for (const f of L) {
    const q = D.of(f.slice(0, -4)); assert.ok(q && q.kind === 'outfit', f); const b = fs.readFileSync(path.join(A, f)); assert.ok(b.length < 1.5e6, `${f} is ${b.length} bytes, too much for a phone`);
    const g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); assert.deepEqual(g.animations.map((a) => a.name).sort(), ['idle', 'run', 'walk']); const n = new Set(g.nodes.map((o) => o.name)); for (let i = 0; i < 40; i++) assert.ok(n.has('bone_' + i), `${f}: bone_${i}`);
    assert.ok(g.nodes.every((o) => !o.name.startsWith('bone_') || !o.rotation || Math.abs(o.rotation[3]) > .999), 'at rest no bone is turned'); assert.ok(g.materials.every((m) => m.pbrMetallicRoughness.baseColorTexture && m.normalTexture));
  }
});
