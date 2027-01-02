"""Makes the web-sized models of the realistic guns: game/assets/guns/<id>.glb.
python3 tools/guns.py <folder with <name>/<name>_mobile.glb> [id ...]   (needs numpy and Pillow)
Out come the axes of game/src/hands.js (muzzle along +z, y up, metres) with the trigger always at the same spot, parts that never move joined to
the body, 16-bit positions, 8-bit normals, and WebP pictures: colour and normals 2048, shine 1024. (The Wraith is built by tools/wraith.py.)"""
import io, json, os, struct, sys
import numpy as np
from PIL import Image

# id: file, where the pad of the trigger is in the source (ahead, up; cm). Moving parts get the names that game/src/irons.js knows; the rest is body.
GUNS = {
    'mossback': ('sniper_rifle', -13.3, -6.8), 'redliner': ('redline_r12', 1.3, -6.3), 'timberline': ('timberline_tl7', -8.6, -7.6),
    'vulcan': ('vulcan_lr50', -20.2, -6.5), 'sandviper': ('sandviper_sv9', -3.4, -5.0), 'kodiak': ('kodiak_mk7', -6.3, -6.8), 'cinder': ('cinder_c6', -10.0, -8.3),
    'outlaw': ('outlaw_l45', -11.3, -5.9), 'hammerhead': ('hammerhead_h60', -9.8, -6.8), 'bulwark': ('bulwark_12', -14.6, -4.9), 'solstice': ('solstice_s7', -8.0, -8.5),
}
MOVES = {'Trigger': 'trigger', 'Magazine': 'mag', 'Drum': 'mag', 'AmmoBox': 'mag', 'AmmoBelt': 'mag', 'Scope': 'optic', 'Sight': 'optic', 'Bolt': 'turn', 'BoltHandle': 'handle', 'ChargingHandle': 'handle',
         'Lever': 'lever', 'Hammer': 'hammer', 'Cylinder': 'cylinder', 'Pump': 'pump', 'Bipod': 'legs', 'Pane': 'pane'}
# A sight that is still part of the body in the source: [ahead from, to, everything above] in cm. Whole pieces only.
LOOSE = {'mossback': (-26, 26, 1.4), 'redliner': (-5.5, 3.2, 5.75)}
# The window of a sight that is painted dark in the source: [middle, half height, half width] in cm. It becomes a part that light goes through.
PANE = {'redliner': (8.6, 1.62, 1.45)}
# A drum that hangs across the gun instead of along it: quarter turn round its own middle; the pieces that reach above this height (cm, in the game's axes) are its neck and stay.
ACROSS = {'redliner': -4.95}
SPOT = (.036, -.036)                                    # the trigger in the game: ahead, up


def read(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]
    view = lambda i: j['bufferViews'][i]
    def acc(i):
        a = j['accessors'][i]; t = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        return np.frombuffer(B, t, a['count'] * c, view(a['bufferView']).get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)
    parts = []
    for d in j['nodes']:
        if 'mesh' in d:
            p = j['meshes'][d['mesh']]['primitives'][0]; t = p['attributes']; o = np.array(d.get('translation', [0, 0, 0]), float)
            parts.append((d['name'], o, acc(t['POSITION']) + o, acc(t['NORMAL']), acc(t['TEXCOORD_0']), acc(p['indices']).reshape(-1)))
    pics = {}
    for i in j['images']:
        v = view(i['bufferView']); pics[i['name']] = Image.open(io.BytesIO(B[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB')
    return parts, pics


def split(part, a, b, y):
    """Takes the pieces inside the box out of a part: (what is left, what was taken)."""
    n, o, p, nn, uv, ix = part; _, one = np.unique(np.round(p * 1e5).astype(np.int64), axis=0, return_inverse=True); one = one.reshape(-1); T = one[ix].reshape(-1, 3); g = np.arange(one.max() + 1)
    while True:                                          # every corner takes the lowest number it is joined to
        m = g[T].min(1); h = g.copy()
        for c in range(3): np.minimum.at(h, T[:, c], m)
        h = h[h]
        if (h == g).all(): break
        g = h
    k = g[one]; lo, hi = np.full((len(g), 3), 9.), np.full((len(g), 3), -9.); np.minimum.at(lo, k, p); np.maximum.at(hi, k, p)
    ok = (lo[:, 1] * 100 > y) & (-hi[:, 0] * 100 > a) & (-lo[:, 0] * 100 < b); t = ok[g[T[:, 0]]]; I = ix.reshape(-1, 3); return (n, o, p, nn, uv, I[~t].reshape(-1)), ('Scope', o, p, nn, uv, I[t].reshape(-1))


def pane(part, y, h, w):
    n, o, p, nn, uv, ix = part; I = ix.reshape(-1, 3); T = p[I]; m = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); m /= np.linalg.norm(m, axis=1, keepdims=True) + 1e-12
    t = (abs(m[:, 0]) > .95) & (abs(T[:, :, 1] * 100 - y) < h).all(1) & (abs(T[:, :, 2]) * 100 < w).all(1); assert t.any(); return (n, o, p, nn, uv, I[~t].reshape(-1)), ('Pane', o, p, nn, uv, I[t].reshape(-1))


def across(p, n, ix, top):
    _, one = np.unique(np.round(p * 1e5).astype(np.int64), axis=0, return_inverse=True); one = one.reshape(-1); T = one[ix].reshape(-1, 3); g = np.arange(one.max() + 1)
    while True:
        m = g[T].min(1); h = g.copy()
        for c in range(3): np.minimum.at(h, T[:, c], m)
        h = h[h]
        if (h == g).all(): break
        g = h
    k = g[one]; hi, lo = np.full((len(g), 3), -9.), np.full((len(g), 3), 9.); np.maximum.at(hi, k, p); np.minimum.at(lo, k, p); t = ~((hi[k, 1] * 100 > top) & (hi[k, 0] - lo[k, 0] < .04)); z = (p[:, 2].min() + p[:, 2].max()) / 2; q, r = p.copy(), n.copy()
    q[t, 0], q[t, 2], r[t, 0], r[t, 2] = p[t, 2] - z, z - p[t, 0], n[t, 2], -n[t, 0]; return q, r


def make(gid, src, out):
    name, ahead, up = GUNS[gid]; parts, pics = read(os.path.join(src, name, name + '_mobile.glb'))
    if gid in LOOSE: parts = [q for p in parts for q in (split(p, *LOOSE[gid]) if p[0] == 'Body' else [p])]
    if gid in PANE: parts = [q for p in parts for q in (pane(p, *PANE[gid]) if MOVES.get(p[0]) == 'optic' else [p])]
    turn = lambda p: np.stack([p[:, 2], p[:, 1], -p[:, 0]], 1)                       # muzzle from -x to +z
    move = np.array([0, SPOT[1] - up / 100, SPOT[0] - ahead / 100]); sets = {}
    for n, o, p, nn, uv, ix in parts: sets.setdefault(MOVES.get(n, 'body'), []).append((turn(o[None])[0] + move, turn(p) + move, turn(nn), uv, ix))
    if gid in ACROSS: sets['mag'] = [(o, *across(p, nn, ix, ACROSS[gid]), uv, ix) for o, p, nn, uv, ix in sets['mag']]
    return write(gid, sets, pics, out)


def write(gid, sets, pics, out):
    """One file from parts {name: [(pivot, corners, normals, uv, order), ...]} in the game's axes and the pictures BaseColor, ORM, Normal (Emissive)."""
    blob = bytearray(); J = dict(asset=dict(version='2.0', generator='tools/guns.py'), extensionsUsed=['KHR_mesh_quantization', 'EXT_texture_webp'], extensionsRequired=['KHR_mesh_quantization', 'EXT_texture_webp'], scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], materials=[], textures=[], images=[], samplers=[dict(wrapS=10497, wrapT=10497, magFilter=9729, minFilter=9987)])
    def view(b, target=None, stride=None):
        while len(blob) % 4: blob.append(0)
        J['bufferViews'].append({k: v for k, v in dict(buffer=0, byteOffset=len(blob), byteLength=len(b), target=target, byteStride=stride).items() if v is not None}); blob.extend(b); return len(J['bufferViews']) - 1
    def acc(b, ct, count, typ, target, stride=None, **k): J['accessors'].append(dict(bufferView=view(b, target, stride), componentType=ct, count=count, type=typ, **k)); return len(J['accessors']) - 1
    tris = 0; SZ = {}
    for part, L in sets.items():
        base = 0; P, N, U, I = [], [], [], []
        for _, p, n, u, i in L: P.append(p); N.append(n); U.append(u); I.append(i.astype(np.int64) + base); base += len(p)
        P, N, U, I = map(np.concatenate, (P, N, U, I)); lo = P.min(0); step = max((P.max(0) - lo).max() / 65535, 1e-9)
        assert U.min() > -1e-4 and U.max() < 1.0001, 'uv outside the picture'
        q = np.zeros((len(P), 4), '<u2'); q[:, :3] = np.round((P - lo) / step); a = np.zeros((len(P), 4), 'i1'); a[:, :3] = np.round(N / np.linalg.norm(N, axis=1, keepdims=True) * 127); w = np.round(np.clip(U, 0, 1) * 65535).astype('<u2')
        rows = np.concatenate([q.view('u1').reshape(len(P), -1), a.view('u1').reshape(len(P), -1), w.view('u1').reshape(len(P), -1)], 1)      # corners that are now the same become one
        _, first, back = np.unique(rows, axis=0, return_index=True, return_inverse=True); I = back.reshape(-1)[I]
        seen = np.full(len(first), -1); order, at = np.unique(I, return_index=True); order = order[np.argsort(at)]; seen[order] = np.arange(len(order)); I = seen[I]; pick = first[order]; q, a, w = q[pick], a[pick], w[pick]
        T = I.reshape(-1, 3); I = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])].reshape(-1); tris += len(I) // 3; big = len(q) > 65535
        prim = dict(attributes=dict(POSITION=acc(q.tobytes(), 5123, len(q), 'VEC3', 34962, 8, min=q[:, :3].min(0).tolist(), max=q[:, :3].max(0).tolist()), NORMAL=acc(a.tobytes(), 5120, len(a), 'VEC3', 34962, 4, normalized=True), TEXCOORD_0=acc(w.tobytes(), 5123, len(w), 'VEC2', 34962, 4, normalized=True)),
                    indices=acc(I.astype('<u4' if big else '<u2').tobytes(), 5125 if big else 5123, len(I), 'SCALAR', 34963), material=0)
        J['meshes'].append(dict(primitives=[prim])); J['scenes'][0]['nodes'].append(len(J['nodes'])); J['nodes'].append(dict(name=part, mesh=len(J['meshes']) - 1, translation=[float(v) for v in lo], scale=[float(step)] * 3, extras=dict(pivot=[round(float(v), 5) for v in L[0][0]])))
    def pic(k, size, quality):
        SZ.setdefault('mesh', len(blob) >> 10); b = io.BytesIO(); pics[k].resize((size, size), Image.LANCZOS).save(b, 'WEBP', quality=quality, method=6); SZ[k] = len(b.getvalue()) >> 10; J['images'].append(dict(name=k, mimeType='image/webp', bufferView=view(b.getvalue()))); J['textures'].append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=len(J['images']) - 1)))); return dict(index=len(J['textures']) - 1)
    orm = pic('ORM', 1024, 80); m = dict(name=gid, pbrMetallicRoughness=dict(baseColorTexture=pic('BaseColor', 2048, 84), metallicRoughnessTexture=orm), occlusionTexture=orm, normalTexture=pic('Normal', 2048, 82), doubleSided=True)
    if 'Emissive' in pics and np.asarray(pics['Emissive']).max() > 75: m.update(emissiveTexture=pic('Emissive', 512, 80), emissiveFactor=[1, 1, 1])
    J['materials'].append(m)
    while len(blob) % 4: blob.append(0)
    J['buffers'] = [dict(byteLength=len(blob))]; h = json.dumps(J, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
    f = os.path.join(out, gid + '.glb'); open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(blob)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
    print(gid, [f"{k} {v}" for k, v in SZ.items()], tris, 'triangles', os.path.getsize(f) >> 10, 'KB', sorted(sets), flush=True); return os.path.getsize(f)


if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../game/assets/guns'); os.makedirs(out, exist_ok=True); ids = sys.argv[2:] or list(GUNS)
    with ProcessPoolExecutor(4) as X: print('all', sum(X.map(make, ids, [sys.argv[1]] * len(ids), [out] * len(ids))) >> 10, 'KB')
