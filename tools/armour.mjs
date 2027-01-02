// node tools/armour.mjs <work folder>: puts what tools/armour.py left there on the bones and moves of tools/body.glb and writes game/assets/armour/<outfit>.glb.
// Needs @gltf-transform/core, /extensions, /functions and sharp (NODE_PATH does not count here: run it where they are installed); nothing the game itself depends on.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { pathToFileURL } from 'url'; import { longer, floor } from './body.mjs';
const need = createRequire(path.join(process.env.TOOLS || process.cwd(), 'x.js')), use = (n) => import(pathToFileURL(need.resolve(n)).href);
const { NodeIO } = await use('@gltf-transform/core'), { ALL_EXTENSIONS } = await use('@gltf-transform/extensions'), { prune, quantize } = await use('@gltf-transform/functions'), sharp = (await use('sharp')).default;
const dir = process.argv[2], out = path.join(import.meta.dirname, '../game/assets/armour'), io = new NodeIO().registerExtensions(ALL_EXTENSIONS); let sum = 0;
await Promise.all(fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map(async (f) => {
  const o = JSON.parse(fs.readFileSync(path.join(dir, f))), rd = (k, T) => { const b = fs.readFileSync(path.join(dir, `${o.name}.${k}`)); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
  const d = await io.read(path.join(import.meta.dirname, 'body.glb')), r = d.getRoot(), buf = r.listBuffers()[0], p = r.listMeshes()[0].listPrimitives()[0], acc = (t, a) => d.createAccessor().setType(t).setArray(a).setBuffer(buf), N = (n) => r.listNodes().find((q) => q.getName() === n), skin = r.listSkins()[0];
  p.setAttribute('POSITION', acc('VEC3', rd('p', Float32Array))).setAttribute('NORMAL', acc('VEC3', rd('n', Float32Array))).setAttribute('TEXCOORD_0', acc('VEC2', rd('u', Float32Array))).setAttribute('JOINTS_0', acc('VEC4', rd('j', Uint8Array))).setAttribute('WEIGHTS_0', acc('VEC4', rd('w', Float32Array))).setIndices(acc('SCALAR', rd('f', Uint16Array)));
  if (o.cape) {                                                     // two bones more: the cape turns at the shoulders and again halfway; or, with places of its own, a ponytail at the head
    const tail = Array.isArray(o.cape) ? o.cape : null, [x0, y0, x1, y1] = tail || [-.02, .30, -.05, .02], chest = tail ? [.0880, .3870, -.002] : [.084, .269, -.002], a = d.createNode('cape_0').setTranslation([x0 - chest[0], y0 - chest[1], 0]), b = d.createNode('cape_1').setTranslation([x1 - x0, y1 - y0, 0]); N(tail ? 'bone_5' : 'bone_3').addChild(a); a.addChild(b); skin.addJoint(a).addJoint(b);
    const old = skin.getInverseBindMatrices().getArray(), at = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1]; skin.setInverseBindMatrices(acc('MAT4', new Float32Array([...old, ...at(x0, y0, -.002), ...at(x1, y1, -.002)])));
  }
  if (o.legs) {                                                     // longer, straighter legs (figure() of outfitkit.py): the joints go where the cloth went
    longer(d, o.legs, o.knee, o.foot);
  }
  const m = r.listMaterials()[0], img = async (n, s) => new Uint8Array(await sharp(path.join(dir, n)).resize(s, s).webp({ quality: 80, alphaQuality: 80 }).toBuffer());
  m.getBaseColorTexture().setImage(await img(o.name + '.png', o.size || 1024)); m.getNormalTexture().setImage(await img(o.name + '-n.png', o.fine || 512)); m.setMetallicRoughnessTexture(d.createTexture('shine').setMimeType('image/webp').setImage(await img(o.name + '-m.png', 512))).setMetallicFactor(1).setRoughnessFactor(1).setAlphaMode('MASK').setAlphaCutoff(.5).setDoubleSided(true).setExtras({ glow: o.glow, ...(o.legs ? { floor: floor(o.legs) } : {}), ...(o.grain ? { grain: o.grain } : {}) });
  await d.transform(prune(), quantize({ pattern: /^(TEXCOORD|NORMAL|WEIGHTS|JOINTS)/, quantizeNormal: 8, quantizeTexcoord: 12 })); const b = await io.writeBinary(d); fs.writeFileSync(path.join(out, o.name + '.glb'), b); sum += b.length; console.log(o.name, b.length >> 10, 'KB');
})); console.log('all', sum >> 10, 'KB');
