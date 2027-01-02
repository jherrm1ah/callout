const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), D = require('../shared/suits.js'), A = path.join(__dirname, '../game/assets/armour');
test('every suit of armour belongs to an outfit and has the bones and moves game/src/armour.js counts on', () => {
  const L = fs.readdirSync(A).filter((f) => f.endsWith('.glb')); for (const q of D.OUTFITS) assert.ok(L.includes(q.id + '.glb'), q.id + ' has no body');
  for (const f of L) {
    const q = D.of(f.slice(0, -4)); assert.ok(q && q.kind === 'outfit', f); const b = fs.readFileSync(path.join(A, f)); assert.ok(b.length < 1.75e6, `${f} is ${b.length} bytes, too much for a phone`);
    const g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); assert.deepEqual(g.animations.map((a) => a.name).sort(), ['idle', 'run', 'walk']); const n = new Set(g.nodes.map((o) => o.name)); for (let i = 0; i < 40; i++) assert.ok(n.has('bone_' + i), `${f}: bone_${i}`);
    assert.ok(g.nodes.every((o) => !o.name.startsWith('bone_') || !o.rotation || Math.abs(o.rotation[3]) > .999), 'at rest no bone is turned'); assert.ok(g.materials.every((m) => m.pbrMetallicRoughness.baseColorTexture && m.normalTexture));
  }
});
test('a suit of armour gives the moves on foot everything about the body they ask for', () => {
  const R = fs.readFileSync(path.join(__dirname, '../game/src/riftfall.js'), 'utf8'), S = fs.readFileSync(path.join(__dirname, '../game/src/armour.js'), 'utf8'), a = R.indexOf('const M0 = new X.Matrix4()'), b = R.indexOf('function footPose('), body = R.slice(a, b); assert.ok(a > 0 && b > a);
  const L = S.match(/legs\.len = \{([^}]*)\}/); assert.ok(L, 'armour has no lengths'); for (const part of ['function standing(', 'function going(']) { const q = body.slice(body.indexOf(part)), f = q.slice(0, q.indexOf('\n  }')); for (const m of f.matchAll(/r\.len\.(\w+)/g)) assert.ok(new RegExp(`\\b${m[1]}:`).test(L[1]), `${part} asks for ${m[1]}`); }
});
