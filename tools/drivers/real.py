"""python3 tools/drivers/real.py <makehuman checkout>/makehuman/data <folder with MakeHuman's core assets: skins, hair, eyebrows, eyelashes> [--more <file>]
   ->  game/assets/people.bin, people.json, skin-*.webp, hair-*.webp, brow.webp

Photographed skin, hair, brows and lashes for the six drivers. All of it is MakeHuman's core asset set, which its authors
released under CC0. Everything is fitted to the same shapes build.py makes, so run that first.
With --more it writes the hair the career rivals wear in their portraits to a file of its own (only tools/avatars.js needs it)."""
import sys, os, json, re
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); from human import *

DATA, ART = sys.argv[1:3]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../game/assets'); MORE = sys.argv[4] if len(sys.argv) > 4 else ''
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build.py')).read(); exec(src[src.index('CAST = {'):src.index('def topo')])          # the same six people
H = Human(DATA); B = H.base; IDX = json.load(open(f'{OUT}/drivers.json')); BIN = open(f'{OUT}/drivers.bin', 'rb').read()
WHO = {  # skin, hair, brows, lashes
    'ace': ('young_lightskinned_male_diffuse3', 'short01', '004', '01'), 'nova': ('young_lightskinned_female_diffuse2', 'ponytail01', '001', '02'),
    'blaze': ('young_darkskinned_male_diffuse', None, '009', '01'), 'yuki': ('young_lightskinned_female_diffuse', 'bob01', '005', '02'),
    'bear': ('middleage_lightskinned_male_diffuse', 'short02', '009', '01'), 'zuri': ('young_darkskinned_female_diffuse', 'braid01', '008', '02') }
RIVALS = {'mercer': ('nova', 'long01', '003', '02'), 'brandt': ('ace', 'short03', '004', '01'), 'cole': ('zuri', 'bob02', '001', '02'), 'harlow': ('bear', 'short04', '008', '01'), 'rourke': ('blaze', 'short01', '004', '01'), 'kane': ('ace', None, '009', '01')}

body, bt = H.F['body'], H.FT['body']; keep = [i for i, q in enumerate(body) if B[q].mean(0)[1] > 5.55 and abs(B[q].mean(0)[0]) < .95 + max(0, B[q].mean(0)[1] - 6.2) * 9]
ids = np.unique([body[i] for i in keep]); assert len(ids) == IDX['parts']['head']['n']
FT = np.array([bt[i] for i in keep]); tid = np.unique(FT); m = np.full(len(H.uv), -1); m[tid] = np.arange(len(tid)); FT = m[FT]; UV = H.uv[tid].copy()
# The head's own piece of the skin picture, turned upright: u runs across the face, v from the crown to the neck.
X0, X1, Y0, Y1 = 1300, 2048, 366, 1772; SW, SH = Y1 - Y0, X1 - X0
px, py = UV[:, 0] * 2048, (1 - UV[:, 1]) * 2048; face = (px > X0 + 4) & (py > Y0) & (py < Y1); quad = face[FT].all(1); u, v = 1 - (py - Y0) / SW, (px - X0) / SH
# What lies elsewhere in the picture gets corners of its own: the neck at 0, 0 (which asks for plain skin), the inside of the mouth on one dark red spot.
c0 = np.array([B[body[k]].mean(0) for k in keep]); part = list(range(len(px)))
def top(a):
    while part[a] != a: part[a] = part[part[a]]; a = part[a]
    return a
for q in FT[~quad]:
    for k in q[1:]: part[top(k)] = top(q[0])
root = np.array([top(q[0]) for q in FT]); skin = {r for r, c, q in zip(root, c0, quad) if not q and (c[1] < 6.1 or c[2] < 0)}; neck = ~quad & np.array([r in skin for r in root]); FT = FT.copy(); FT[neck] = len(u); FT[~quad & ~neck] = len(u) + 1; u, v = np.append(u, [0, .012]), np.append(v, [0, .985])
un, FT = np.unique(FT, return_inverse=True); FT = FT.reshape(-1, 4); u, v = u[un], v[un]; tid = un

data = bytearray(); index = {'uv': {}, 'cast': {}}
def put(a, dt):
    while len(data) % 4: data.append(0)
    o = len(data); data.extend(np.asarray(a).astype(dt).tobytes()); return [o, int(np.asarray(a).size)]
if not MORE: index['uv'] = {'n': len(tid), 'f': put(FT, '<u2'), 'uv': put(np.round(np.clip(np.stack([u, v], 1), 0, 1) * 65535), '<u2')}

def clothes(kind, name):
    z = np.load(f'{ART}/{kind}/{name}/{name}.npz', allow_pickle=False); rows, sc, on = [], {}, False
    for l in open(f'{ART}/{kind}/{name}/{name}.mhclo'):
        a = l.split()
        if not a or a[0] == '#': continue
        if a[0] in ('x_scale', 'y_scale', 'z_scale'): sc['xyz'.index(a[0][0])] = (int(a[1]), int(a[2]), float(a[3])); continue
        if a[0] == 'verts': on = True; continue
        if on and re.match(r'^\d+$', a[0]): rows.append(([int(a[0])] * 3, [1, 0, 0], [0, 0, 0]) if len(a) == 1 else ([int(x) for x in a[:3]], [float(x) for x in a[3:6]], [float(x) for x in a[6:9]] if len(a) > 6 else [0, 0, 0]))
        elif on and rows: on = False
    assert len(rows) == len(z['coord']), (name, len(rows), len(z['coord'])); return z, np.array([r[0] for r in rows]), np.array([r[1] for r in rows]), np.array([r[2] for r in rows]), sc
def fit(c, v):
    z, i, w, d, sc = c; k = np.array([abs(v[sc[a][0], a] - v[sc[a][1], a]) / sc[a][2] if a in sc else 1 for a in range(3)]); return (v[i] * w[:, :, None]).sum(1) + d * k
def piece(c, v, off):
    """Positions, texture places and triangles, with a corner of its own wherever the texture is cut."""
    z = c[0]; P = fit(c, v) / 10 + off; pair = np.stack([z['fvert'].reshape(-1), z['fuvs'].reshape(-1)], 1).astype(int); un, inv = np.unique(pair, axis=0, return_inverse=True); q = inv.reshape(-1, 4)
    tri = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]; T = z['texco'][un[:, 1]]; assert len(un) < 65536
    return {'n': len(un), 'p': put(np.round(np.clip(P[un[:, 0]] * 16000, -32767, 32767)), '<i2'), 'uv': put(np.round(np.clip(T, 0, 1) * 65535), '<u2'), 'f': put(tri, '<u2')}
SHEET = ['eyebrow001', 'eyebrow002', 'eyebrow003', 'eyebrow004', 'eyebrow005', 'eyebrow008', 'eyebrow009', 'eyelashes01', 'eyelashes02']
def card(kind, name, v, off):
    c = clothes(kind, name); k = SHEET.index(name); z = {f: c[0][f] for f in ('coord', 'fvert', 'fuvs', 'texco')}; t = np.clip(z['texco'], 0, 1).astype(float); col, row = k % 3, k // 3
    z['texco'] = np.stack([(col + .004 + t[:, 0] * .992) / 3, 1 - (row + .004 + (1 - t[:, 1]) * .992) / 3], 1); return piece((z,) + c[1:], v, off)

V = {}
def person(base):
    if base not in V:
        v = H.shape(**CAST[base]); o, n = IDX['cast'][base]['head']; head = np.frombuffer(BIN, '<i2', n, o).reshape(-1, 3) / 16000; off = (head - v[ids] / 10); assert off.std(0).max() < 2e-3, (base, off.std(0)); V[base] = v, off.mean(0)
    return V[base]
for name, w in (RIVALS if MORE else WHO).items():
    base = w[0] if MORE else name; v, off = person(base); e = {}
    if w[1]: e['hair'] = piece(clothes('hair', w[1]), v, off); e['hair']['t'] = w[1]
    e['brow'] = card('eyebrows', 'eyebrow' + w[2], v, off); e['lash'] = card('eyelashes', 'eyelashes' + w[3], v, off); index['cast'][name] = e

def webp(im, f, q): p = f'{MORE and os.path.dirname(MORE) or OUT}/{f}.webp'; im.save(p, 'WEBP', quality=q, method=6, alpha_quality=80); print(f, im.size, os.path.getsize(p) // 1000, 'KB')
def bleed(a):
    """Strands keep their own colour right to the edge, so no pale rim shows where the hair ends."""
    a = np.asarray(a).astype(float); al = a[:, :, 3:] / 255; c = a[:, :, :3] * al; w = al.copy(); solid = a[:, :, :3].copy(); have = al[:, :, 0] > .5
    for k in (2, 4, 8, 16, 32):
        s = np.zeros_like(c); t = np.zeros_like(w)
        for dy in (-k, 0, k):
            for dx in (-k, 0, k): s += np.roll(c, (dy, dx), (0, 1)); t += np.roll(w, (dy, dx), (0, 1))
        c, w = s / 9, t / 9; n = (~have) & (w[:, :, 0] > .02); solid[n] = c[n] / w[n]; have |= n
    return Image.fromarray(np.dstack([np.clip(solid, 0, 255), a[:, :, 3]]).astype(np.uint8), 'RGBA')
def hair(n):
    f = f'{ART}/hair/{n}/' + ('afro' if n == 'afro01' else n) + '_diffuse.png'; webp(bleed(Image.open(f).convert('RGBA').resize((1024, 1024), Image.LANCZOS)), 'hair-' + n, 72)
if not MORE:
    for name, w in WHO.items():
        im = Image.open(f'{ART}/skins/textures/{w[0]}.png').convert('RGB').crop((X0, Y0, X1, Y1)).rotate(-90, expand=True); d = np.asarray(im).copy()
        d[SH - 62:, :245] = (58, 18, 16); im = Image.fromarray(d); webp(im, 'skin-' + name, 80); index['cast'][name]['flat'] = [round(float(x), 4) for x in (d[SH - 30, SW - 330:SW - 300].mean(0) / 255) ** 2.2]; index['cast'][name]['tone'] = [round(float(x), 4) for x in (d[330:400, 560:850].reshape(-1, 3).mean(0) / 255) ** 2.2]
    S = Image.new('RGBA', (768, 768))
    for k, n in enumerate(SHEET): S.paste(Image.open(f"{ART}/{'eyebrows' if 'brow' in n else 'eyelashes'}/{n}/{n}.png").convert('RGBA').resize((256, 256), Image.LANCZOS), (k % 3 * 256, k // 3 * 256))
    webp(bleed(S), 'brow', 80)
for n in sorted({w[1] for w in (RIVALS if MORE else WHO).values() if w[1]}): hair(n)
open(MORE or f'{OUT}/people.bin', 'wb').write(data); json.dump(index, open(MORE + '.json' if MORE else f'{OUT}/people.json', 'w'), separators=(',', ':')); print('people', len(data) // 1000, 'KB')
