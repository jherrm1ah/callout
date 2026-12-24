"""python3 -I tools/avatars-cut.py <icons picture> <helmets picture> [<market picture> [<hoods picture>]]  ->  game/assets/avatars-icons.webp, avatars-helmets.webp, avatars-market.webp, avatars-hoods.webp

Cuts the first two sheets of finished pictures (six across, five down) into square avatars, in the order of shared/avatars.js.
A column is narrower than what stands in it is tall, so the plain wall behind it is carried on to both sides.
The other two (five by five on white) are lifted off their white and stood in front of a coloured wall."""
import sys, os
import numpy as np
from PIL import Image
N, S, X = 144, 232, [0, 181, 366, 552, 738, 924, 1104]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../game/assets')
# For each picture: the middle of the square, top to bottom, and its size.
ICONS = [(305, 240), (310, 240), (310, 236), (315, 230), (318, 226), (290, 296), (782, 296), (780, 270), (782, 270), (780, 272), (745, 240), (745, 240), (1200, 240), (1200, 250), (1255, 300), (1250, 190), (1245, 190), (1240, 190),
         (1650, 190), (1650, 190), (1655, 204), (1655, 204), (1658, 250), (1658, 250), (2040, 236), (2045, 236), (2055, 250), (2058, 250), (2055, 214), (2070, 240)]
HELMETS = [(303, 258)] * 6 + [(748, 258)] * 6 + [(1180, 258)] * 6 + [(1597, 258)] * 6 + [(2030, 258)] * 6
DROP = {'icons': (10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21), 'helmets': (10,)}      # not used (swords, lettering, cars, somebody else's film costume): their places stay empty
for name, path, how in (('icons', sys.argv[1], ICONS), ('helmets', sys.argv[2], HELMETS)):
    a = np.asarray(Image.open(path).convert('RGB')).astype(float); sheet = Image.new('RGB', (N * 6, N * 5), (30, 31, 34))
    for i, (cy, size) in enumerate(how):
        if i in DROP[name]: continue
        x0, x1, y0 = X[i % 6] + 3, X[i % 6 + 1] - 3, cy - size // 2; c = a[y0:y0 + size, x0:x1]; pad = size - c.shape[1]
        if pad > 0:
            k = np.exp(-np.linspace(-2, 2, 25) ** 2); k /= k.sum(); L, R = pad // 2, pad - pad // 2
            side = [np.stack([np.convolve(np.pad(np.median(e, 1)[:, q], 12, 'edge'), k, 'valid') for q in range(3)], 1) for e in (c[:, :4], c[:, -4:])]
            wall = np.median(a[y0 - 26:y0 - 4, x0:x1].reshape(-1, 3), 0); far = lambda n: np.clip(np.arange(1, n + 1) / 9, 0, 1)[None, :, None] ** .7          # what touched the edge fades into the wall
            c = np.concatenate([(side[0][:, None] * (1 - far(L)) + wall * far(L))[:, ::-1], c, side[1][:, None] * (1 - far(R)) + wall * far(R)], 1)
        else: m = -pad // 2; c = c[:, m:m + size]
        sheet.paste(Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).resize((N, N), Image.LANCZOS), (i % 6 * N, i // 6 * N))
    f = f'{OUT}/avatars-{name}.webp'; sheet.save(f, 'WEBP', quality=80, method=6); print(name, os.path.getsize(f) // 1000, 'KB')

def lift(path, name, M, GY, soft=(), clean={}, holes=()):
    a = np.asarray(Image.open(path).convert('RGB').resize((1932, 1932), Image.LANCZOS)).astype(float); GX = [0, 386.5, 772.5, 1159, 1545, 1932]
    from collections import deque
    hexa = lambda h: np.array([int(h[k:k + 2], 16) for k in (1, 3, 5)], float); sheet = Image.new('RGB', (N * 5, N * 5), (30, 31, 34)); K = 288
    for i, m in enumerate(M):
        if not m: continue
        cut, x, y, size, mid, edge = m
        r, c = divmod(i, 5); x0 = x - size + 1 if cut == 'R' else x + 1 if cut == 'L' else x - size // 2; X0, X1, Y0, Y1 = max(x0, int(GX[c]) + 3), min(x0 + size, int(GX[c + 1]) - 3), max(y, int(GY[r]) + 3), min(y + size, int(GY[r + 1]) - 2)
        full = np.full((size, size, 3), 255.); full[Y0 - y:Y1 - y, X0 - x0:X1 - x0] = a[Y0:Y1, X0:X1]
        im = np.asarray(Image.fromarray(full.astype(np.uint8)).resize((K, K), Image.LANCZOS)).astype(float)
        if mid:
            low = clean.get(i, 150 if i in soft else 243); ok = (im.max(2) if i in soft[:1] else im.min(2)) > low; out = np.zeros((K, K), bool); Q = deque((p, q) for p in range(K) for q in range(K) if (i in holes or p in (0, K - 1) or q in (0, K - 1)) and ok[p, q])
            for p in Q: out[p] = True
            while Q:
                p, q = Q.popleft()
                for n in ((p + 1, q), (p - 1, q), (p, q + 1), (p, q - 1)):
                    if 0 <= n[0] < K and 0 <= n[1] < K and ok[n] and not out[n]: out[n] = True; Q.append(n)
            near = out.copy()
            for _ in range(2): near = near | np.roll(near, 1, 0) | np.roll(near, -1, 0) | np.roll(near, 1, 1) | np.roll(near, -1, 1)
            g = np.hypot(*np.meshgrid(np.linspace(-1, 1, K), np.linspace(-.85, 1.15, K))) / 1.15; g = np.clip(g, 0, 1)[:, :, None]; wall = hexa(mid) * (1 - g) + hexa(edge) * g; mul = wall * im / 255
            rim = near & ~out; al = np.clip((255 - im.min(2)) / 150, 0, 1); al = np.where(out, 0, np.where(rim, al, 1))[:, :, None]                     # hair at the rim lets the wall through instead of the white
            im = np.where(out[:, :, None], mul, np.where(rim[:, :, None], np.clip((im - (1 - al) * 255) / np.maximum(al, .05), 0, 255) * al + wall * (1 - al), im))
        sheet.paste(Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).resize((N, N), Image.LANCZOS), (c * N, r * N))
    p = f'{OUT}/avatars-{name}.webp'; sheet.save(p, 'WEBP', quality=82, method=6); print(name, os.path.getsize(p) // 1000, 'KB')

# The third sheet.
if len(sys.argv) > 3:
    # Side the subject is cut off on (its flat edge goes to the edge of the square) and where, top and size of the square; then the wall: middle, edge.
    W1, W2, D = (30, 296), (412, 300), 338
    M = [('R', 318, *W1, '#7d3b2a', '#230d08'), ('L', 459, *W1, '#4f7fb0', '#0f1f33'), ('R', 1088, *W1, '#2f5f8f', '#0a1626'), ('L', 1236, *W1, '#d9b48a', '#4a2f18'), ('R', 1858, *W1, '#5f7a4a', '#171f11'),
         ('R', 318, *W2, '#a01c18', '#1d0404'), ('L', 458, *W2, '#8a5a2a', '#24140a'), ('R', 1088, *W2, '#3f8fe0', '#081a38'), ('L', 1235, *W2, '#4c7a6a', '#10201b'), ('R', 1858, *W2, '#4a4f9a', '#10112a'),
         ('L', 74, 768, D, '#d8662a', '#3a0f04'), ('L', 463, 768, D, '#c8a24a', '#33240a'), ('R', 1085, 768, D, '#1f4f8a', '#07142a'), ('L', 1236, 768, D, '#7a2f4a', '#200812'), ('R', 1858, 768, D, '#39424c', '#0c0f13'),
         ('R', 318, 1160, D, '#d9c98a', '#3d3414'), ('L', 461, 1160, D, '#8f86d8', '#1f1a44'), ('R', 1085, 1160, D, '#256a66', '#071d1c'), ('L', 1233, 1160, D, '#b0282a', '#2a0507'), ('R', 1858, 1160, D, '#e0a03a', '#46280a'),
         ('C', 206, 1572, 330, '#5a7f9c', '#101c26'), ('C', 583, 1602, 246, None, None), ('C', 965, 1572, 330, '#a83a2a', '#260a06'), ('L', 1162, 1600, 318, '#b8bec8', '#363b44'), ('C', 1738, 1580, 318, '#1a2350', '#04060f')]
    lift(sys.argv[3], 'market', M, [0, 375, 763, 1151, 1544, 1932], (7, 22))

# The fourth sheet: hooded figures. The first is on the third sheet already.
if len(sys.argv) > 4:
    BIG = (9, 11, 15, 19)
    C = [205, 590, 975, 1360, 1742]; WALL = [None, ('#8f9aa6', '#23282e'), ('#c79a3a', '#33240a'), ('#b9a27a', '#322a1a'), ('#8a6fd0', '#1f1738'), ('#4a6f9f', '#0f1c2e'), ('#a62a26', '#260606'), ('#c4b45a', '#332d0e'), ('#5f97a8', '#10222a'), ('#8d1512', '#1c0303'),
        ('#c08a3a', '#2f1e08'), ('#8f6a1e', '#1f1604'), ('#7d8894', '#1e2328'), ('#a85a34', '#2a1208'), ('#6a5a9a', '#17122a'), ('#7a8590', '#1a1e22'), ('#a9b4c4', '#262d38'), ('#8a7ab8', '#1d172e'), ('#2f7a68', '#091f1a'), ('#a8481c', '#280d04'), ('#c9b8e8', '#2f2446'), ('#54707f', '#0e171c'), ('#c9b22a', '#332c06'), ('#6fa3c4', '#12232f'), ('#d8dfe8', '#39424e')]
    lift(sys.argv[4], 'hoods', [w and ('C', C[i % 5] + (12 if i in BIG else 0), [0, 386, 772, 1159, 1545][i // 5] + (6 if i in BIG else 22), 346 if i in BIG else 306, *w) for i, w in enumerate(WALL)], [0, 386, 772, 1159, 1545, 1932], (), {5: 250}, (9, 14, 15, 19))
