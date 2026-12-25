// Packs the two heavy assets for the web. Build time only; game/src/loader.js holds the matching decoders.
// Both are predictions stored as small differences in byte planes, which gzip then shrinks well.
const zlib = require('zlib');
const gz = (b) => zlib.gzipSync(b, { level: 9 });
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
const zig = (d) => { d = (d << 16) >> 16; return ((d << 1) ^ (d >> 31)) & 0xffff; };

/** GLB -> [u32 head length][head JSON][GLB with its vertex data zeroed][planes].
 *  Vertex floats become 16-bit steps over each accessor's own range: about 0.05 mm on the car's body. */
function packGlb(src) {
  const glb = Buffer.from(src), n = glb.readUInt32LE(12), j = JSON.parse(glb.subarray(20, 20 + n)), base = 28 + n;
  const role = {}; for (const m of j.meshes) for (const p of m.primitives) { for (const k in p.attributes) role[p.attributes[k]] = k; role[p.indices] = 'I'; }
  const ops = [], planes = [], clear = [];
  j.accessors.forEach((a, i) => {
    const v = j.bufferViews[a.bufferView], cn = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], f = a.componentType === 5126, tiny = a.componentType === 5120, sz = f ? 4 : tiny ? 1 : 2;
    if (!f && !tiny && a.componentType !== 5123) throw new Error('unexpected component type ' + a.componentType);
    const at = base + (v.byteOffset || 0) + (a.byteOffset || 0), st = v.byteStride || cn * sz, c = a.count;
    let mn = 0, w = 1, steps = 1;
    if (f) {
      let mx = -Infinity; mn = Infinity;
      for (let k = 0; k < c; k++) for (let q = 0; q < cn; q++) { const x = glb.readFloatLE(at + k * st + q * 4); if (x < mn) mn = x; if (x > mx) mx = x; }
      w = mx - mn || 1;
      steps = role[i] === 'POSITION' ? 65535 : /NORMAL|TANGENT/.test(role[i]) ? 2047 : Math.min(65535, Math.max(1, Math.ceil(w * 8192)));
    }
    for (let q = 0; q < cn; q++) {
      const lo = Buffer.alloc(c), hi = Buffer.alloc(c); let prev = 0;
      for (let k = 0; k < c; k++) {
        const o = at + k * st + q * sz, x = f ? Math.round((glb.readFloatLE(o) - mn) / w * steps) : tiny ? glb.readInt8(o) : glb.readUInt16LE(o), z = tiny ? zig(((x - prev) << 24) >> 24) : zig(x - prev);
        prev = x; lo[k] = z & 255; hi[k] = z >> 8;
      }
      planes.push(lo); if (!tiny) planes.push(hi);           // signed bytes (the normals of the guns) need one plane
    }
    ops.push([at, st, c, cn, f ? 1 : tiny ? 2 : 0, mn, w / steps]); clear.push([at, st, c, cn * sz]);
  });
  for (const [at, st, c, len] of clear) for (let k = 0; k < c; k++) glb.fill(0, at + k * st, at + k * st + len);
  let head = Buffer.from(JSON.stringify({ size: glb.length, ops }));
  return Buffer.concat([u32(head.length), head, glb, ...planes]);
}

/** Radiance HDR -> [u32 w][u32 h][RGBE planes]. Colours may be off by 1 step in 255; exponents are exact. */
function packHdr(src) {
  const m = /-Y (\d+) \+X (\d+)\n/.exec(src.toString('latin1', 0, 2000)); if (!m) throw new Error('not an HDR image');
  const h = +m[1], w = +m[2], pl = [0, 1, 2, 3].map(() => Buffer.alloc(w * h)); let p = m.index + m[0].length;
  for (let y = 0; y < h; y++) {
    p += 4;
    for (let c = 0; c < 4; c++) for (let x = 0; x < w;) { let n = src[p++]; if (n > 128) { n -= 128; pl[c].fill(src[p++], y * w + x, y * w + x + n); } else { src.copy(pl[c], y * w + x, p, p + n); p += n; } x += n; }
  }
  const out = pl.map((s, c) => {
    const q = c < 3 ? 3 : 1, r = Buffer.alloc(w * h), o = Buffer.alloc(w * h);   // r: what the decoder will have
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, g = paeth(x ? r[i - 1] : 0, y ? r[i - w] : 0, x && y ? r[i - w - 1] : 0);
      let d = Math.round((s[i] - g) / q); if (q === 1) d = (d << 24) >> 24; else if (g + d * q > 255) d--; else if (g + d * q < 0) d++;   // one byte per difference
      r[i] = g + d * q; o[i] = (d << 1) ^ (d >> 31);
    }
    return o;
  });
  return Buffer.concat([u32(w), u32(h), ...out]);
}
function paeth(a, b, c) { const p = a + b - c, A = Math.abs(p - a), B = Math.abs(p - b), C = Math.abs(p - c); return A <= B && A <= C ? a : B <= C ? b : c; }

module.exports = { packGlb, packHdr, gz };
