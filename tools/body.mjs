// The build of an athlete: long straight legs, a narrow waist, arms and legs without padding. The same numbers and the same sums as figure() in
// tools/outfitkit.py, for outfits that are finished models already. longer() moves the bones, athlete() the cloth; tools/armour.mjs uses longer() too.
// node tools/body.mjs <folder with the models as they were> [names]: reads <name>.glb there and writes game/assets/armour/<name>.glb. One that has long legs already is left alone.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { pathToFileURL } from 'url';
export const LEGS = 1.15, KNEE = [-.019, -.007], FOOT = [-.003, -.014];
const at = (q) => { const p = [0, 0, 0]; for (; q && q.getTranslation; q = q.getParentNode()) q.getTranslation().forEach((v, i) => { p[i] += v; }); return p; };
export const floor = (legs) => Math.round((-.5 - .4756 * (legs - 1)) * 1e4) / 1e4;
/** The joints of knee, foot and toes go where the cloth goes. */
export function longer(d, legs = LEGS, knee = KNEE, foot = FOOT) {
  const r = d.getRoot(), skin = r.listSkins()[0], N = (n) => r.listNodes().find((q) => q.getName() === n);
  for (const i of [33, 34, 37, 38]) { const q = N('bone_' + i), t = q.getTranslation(); q.setTranslation([t[0], t[1] * legs, t[2]]); } for (const [i, s, e] of [[33, -1, knee], [37, 1, knee], [34, -1, foot.map((v, k) => v - knee[k])], [38, 1, foot.map((v, k) => v - knee[k])]]) { const q = N('bone_' + i), t = q.getTranslation(); q.setTranslation([t[0] + e[0], t[1], t[2] + s * e[1]]); }
  const M4 = skin.getInverseBindMatrices().getArray().slice(); skin.listJoints().forEach((q, i) => { const p = at(q); for (let c = 0; c < 3; c++) M4[i * 16 + 12 + c] = -p[c]; }); skin.setInverseBindMatrices(d.createAccessor().setType('MAT4').setArray(M4).setBuffer(r.listBuffers()[0]));
}
const I = (x, X, Y) => { if (x <= X[0]) return Y[0]; for (let i = 1; i < X.length; i++) if (x <= X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (x - X[i - 1]) / (X[i] - X[i - 1]); return Y[Y.length - 1]; };
/** Every point draws in towards the bone it hangs on; below the hips all goes down as far as the longer legs take it. */
export function athlete(d, o = {}) {
  const { arm = .95, leg = .89, trunk = .45 } = o, q = [-.436, -.206, .04], r = d.getRoot(), J = r.listSkins()[0].listJoints().map((j) => +(/^bone_(\d+)$/.exec(j.getName()) || [0, -1])[1]), seen = new Set();
  for (const m of r.listMeshes()) for (const p of m.listPrimitives()) {
    const A = p.getAttribute('POSITION'), B = p.getAttribute('NORMAL'), K = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), n = A.getCount(), P = new Float32Array(n * 3), Q = new Float32Array(n * 3), v = [], u = [], k = [], w = []; if (seen.has(A)) continue; seen.add(A);
    for (let i = 0; i < n; i++) {
      A.getElement(i, v); B.getElement(i, u); K.getElement(i, k); W.getElement(i, w); const T = w[0] + w[1] + w[2] + w[3] || 1; let ar = 0, cl = 0, ft = 0, lg = 0, hd = 0;
      for (let c = 0; c < 4; c++) { const b = J[k[c]], x = w[c] / T; if (b === 5) hd += x; else if (b === 4) hd += x * .6; else if (b === 6 || b === 19) cl += x; else if (b >= 7 && b <= 18 || b >= 20 && b <= 31) ar += x; else if (b === 34 || b === 35 || b === 38 || b === 39) ft += x; else if (b >= 32 && b <= 37) lg += x; }
      const [x, y, z] = v, s = z < 0 ? -1 : 1, tr = Math.max(0, 1 - hd - ar - cl - ft - lg), slim = (tr + .5 * cl) * (I(y, [-.05, .03, .11, .19, .27, .36], [.86, .84, .80, .88, .95, .88]) - 1) * trunk;
      let dx = slim * (x - .086), dy = 0, dz = slim * z; let ax = I(y, [.024, .137, .305], [.135, .092, .084]), az = s * I(y, [.024, .137, .305], [.189, .157, .103]); dx += ar * (x - ax) * (arm - 1); dz += ar * (z - az) * (arm - 1);
      ax = I(y, q, [.111, .135, .104]); az = s * I(y, q, [.103, .083, .068]); dx += lg * (x - ax) * (leg - 1); dz += lg * (z - az) * (leg - 1) + ft * (z - az) * -.14; dx += ft * (x - .100) * -.13; dx += (lg + ft) * I(y, q, [FOOT[0], KNEE[0], 0]); dz += (lg + ft) * s * I(y, q, [FOOT[1], KNEE[1], 0]);
      dy += (y > .04 ? 0 : y > -.436 ? (y - .04) * (LEGS - 1) : -.476 * (LEGS - 1)) * (1 - ar); P.set([x + dx, y + dy, z + dz], i * 3);
      const wide = 1 + slim + ar * (arm - 1) + lg * (leg - 1), tall = 1 + (y < .04 && y > -.436 ? (LEGS - 1) * (1 - ar) : 0), a = u[0] / wide, b = u[1] / tall, c = u[2] / wide, l = Math.hypot(a, b, c) || 1; Q.set([a / l, b / l, c / l], i * 3);
    }
    const buf = r.listBuffers()[0]; p.setAttribute('POSITION', d.createAccessor().setType('VEC3').setArray(P).setBuffer(buf)).setAttribute('NORMAL', d.createAccessor().setType('VEC3').setArray(Q).setBuffer(buf));
  }
  longer(d); for (const m of r.listMaterials()) m.setExtras({ ...m.getExtras(), floor: floor(LEGS) });
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const need = createRequire(path.join(process.env.TOOLS || process.cwd(), 'x.js')), use = (n) => import(pathToFileURL(need.resolve(n)).href), { NodeIO } = await use('@gltf-transform/core'), { ALL_EXTENSIONS } = await use('@gltf-transform/extensions'), { prune, quantize } = await use('@gltf-transform/functions');
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), from = process.argv[2], only = process.argv.slice(3), out = path.join(import.meta.dirname, '../game/assets/armour');
  for (const f of fs.readdirSync(from).filter((f) => f.endsWith('.glb') && (!only.length || only.includes(f.slice(0, -4))))) { const d = await io.read(path.join(from, f)); if (d.getRoot().listMaterials().some((m) => m.getExtras().floor)) { console.log(f, 'has them already'); continue; } athlete(d); await d.transform(prune(), quantize({ pattern: /^(TEXCOORD|NORMAL|WEIGHTS|JOINTS)/, quantizeNormal: 8, quantizeTexcoord: 12 })); const b = await io.writeBinary(d); fs.writeFileSync(path.join(out, f), b); console.log(f, b.length >> 10, 'KB'); }
}
