// The packed car and sky must come back as the game expects them, and the page must stay small and cacheable.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const { packGlb, packHdr } = require('../game/pack');
const ROOT = path.join(__dirname, '..'), A = (f) => fs.readFileSync(path.join(ROOT, 'game/assets', f));

function decoders() {
  const w = { document: { getElementById: () => null, addEventListener() {} } }; w.window = w;
  const src = fs.readFileSync(path.join(ROOT, 'game/src/loader.js'), 'utf8').replace("'@MANIFEST@'", '{}').replace("'@SHOTS@'", '["x.jpg"]');
  vm.runInNewContext(src, Object.assign(w, { Image: class {}, setInterval: () => 0, setTimeout: () => 0, DataView, Uint8Array, ArrayBuffer, TextDecoder, JSON, Math, console })); return w.ASSETS;
}
const ab = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);

test('the car survives packing: same file, vertices within a hair', () => {
  const src = A('car.glb'), out = Buffer.from(decoders().glb(ab(packGlb(src))));
  assert.equal(out.length, src.length);
  const n = src.readUInt32LE(12), j = JSON.parse(src.subarray(20, 20 + n)); assert.ok(out.subarray(0, 28 + n).equals(src.subarray(0, 28 + n)));
  const role = {}; for (const m of j.meshes) for (const p of m.primitives) for (const k in p.attributes) role[p.attributes[k]] = k;
  const covered = Buffer.alloc(src.length); let off = 0;
  j.accessors.forEach((a, i) => {
    const v = j.bufferViews[a.bufferView], cn = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], f = a.componentType === 5126, sz = f ? 4 : 2, st = v.byteStride || cn * sz, at = 28 + n + (v.byteOffset || 0) + (a.byteOffset || 0);
    const tol = role[i] === 'POSITION' ? 1e-4 : /NORMAL|TANGENT/.test(role[i]) ? 6e-4 : 1e-3;
    for (let k = 0; k < a.count; k++) { covered.fill(1, at + k * st, at + k * st + cn * sz); for (let q = 0; q < cn; q++) { const o = at + k * st + q * sz;
      if (f ? Math.abs(src.readFloatLE(o) - out.readFloatLE(o)) > tol : src.readUInt16LE(o) !== out.readUInt16LE(o)) off++; } }
  });
  assert.equal(off, 0);
  for (let i = 0; i < src.length; i++) if (!covered[i] && src[i] !== out[i]) assert.fail('byte ' + i + ' outside the vertex data changed');
});

test('the sky survives packing: exponents exact, colours within one step', () => {
  const src = A('sky.hdr'), h = decoders().hdr(ab(packHdr(src))); assert.deepEqual([h.width, h.height], [1024, 512]);
  let p = src.indexOf('+X 1024') + 8, worst = 0;
  for (let y = 0; y < 512; y++) { p += 4; for (let c = 0; c < 4; c++) for (let x = 0; x < 1024;) { let n = src[p++]; const run = n > 128; if (run) n -= 128; for (let i = 0; i < n; i++, x++) { const d = Math.abs(h.data[(y * 1024 + x) * 4 + c] - src[p + (run ? 0 : i)]); if (c === 3) assert.equal(d, 0); worst = Math.max(worst, d); } p += run ? 1 : n; } }
  assert.ok(worst <= 1, 'worst ' + worst);
});

test('the build gives a small page whose files all exist', () => {
  execFileSync('node', ['build.js'], { cwd: ROOT });
  const html = fs.readFileSync(path.join(ROOT, 'dist/index.html'), 'utf8'); assert.ok(html.length < 40e3, 'page is ' + html.length); assert.ok(!/@[A-Za-z0-9_.]+@/.test(html));
  const all = html + fs.readdirSync(path.join(ROOT, 'dist/a')).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(ROOT, 'dist/a', f), 'utf8')).join('\n');
  const refs = new Set(all.match(/\ba\/[\w-]+\.[0-9a-f]{10}\.\w+/g)); assert.ok(refs.size > 20);
  for (const f of refs) { assert.ok(fs.existsSync(path.join(ROOT, 'dist', f)), f); if (f.endsWith('.binz')) assert.ok(fs.existsSync(path.join(ROOT, 'dist', f.slice(0, -1))), f); }
  const face = [...refs].find((f) => /face-/.test(f)); assert.equal(fs.readFileSync(path.join(ROOT, 'dist', face)).readUInt16BE(0), 0xffd8, 'driver photos are JPEGs');
});
