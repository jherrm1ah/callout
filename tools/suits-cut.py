"""python3 -I tools/suits-cut.py <race suits picture> <outfits picture>  ->  game/assets/suits/race-00..24.webp, outfit-00..24.webp,
game/assets/suits-race.webp, suits-outfit.webp (small pictures for the menus) and suits.json

Cuts the finished sheet of twenty-five race suits (five by five on white, all of one cut) so that DRIVERS can sew each onto the
drivers' bodies: every suit is laid on one common outline (W x H), the makers' marks are smoothed away (ours are printed on top
in the game), and the cloth is carried on past its edge so no white shows. suits.json says which point of the outline every
corner of the neutral body wears; it is worked out once, for all of them.
The outfits (five by five, all in one pose) are cut out with their glow and their capes. The game stands them up in relief around
the driver's own head, and sews them onto the body too, for a driver who moves."""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'assets'); W, H = 320, 480
A = Image.open(sys.argv[1]).convert('RGB').resize((2048, 2048), Image.LANCZOS); a = np.asarray(A).astype(int); g = 2048 / 5; cut = []; seen = np.zeros((H, W))
for i in range(25):
    r, c = divmod(i, 5); x0, x1, y0, y1 = int(c * g + 8), int((c + 1) * g - 8), int(r * g + 8), int((r + 1) * g - 5); p = a[y0:y1, x0:x1]; m = (p.min(2) < 205) | (p.max(2) - p.min(2) > 40)
    ys, xs = np.where(m.sum(1) > 6)[0], np.where(m.sum(0) > 12)[0]; q = A.crop((x0 + xs[0], y0 + ys[0], x0 + xs[-1] + 1, y0 + ys[-1] + 1)).resize((W, H), Image.LANCZOS); n = np.asarray(q).astype(int); seen += (n.min(2) < 215) | (n.max(2) - n.min(2) > 40); cut.append(q)
# White suits on white have no edge of their own in places: whatever cannot be reached from outside the outline is suit.
def solid(wall):
    out = np.zeros((H + 2, W + 2), bool); out[0] = out[-1] = True; out[:, 0] = out[:, -1] = True; free = np.pad(~wall, 1, constant_values=True)
    while True:
        n = out.copy(); n[1:] |= out[:-1]; n[:-1] |= out[1:]; n[:, 1:] |= n[:, :-1]; n[:, :-1] |= n[:, 1:]; n &= free
        if (n == out).all(): return ~out[1:-1, 1:-1]
        out = n
whole = solid(seen > 14); body = Image.fromarray((whole * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(7)); inside = np.asarray(body) > 128; inside[466:, :] = False; deep = np.asarray(Image.fromarray((whole * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(25))) > 128
# Where the marks sit: shoulders, sleeves, collar tag, belt; two suits also have them on the chest.
MARKS = [(44, 34, 96, 80), (222, 34, 276, 80), (0, 66, 58, 236), (262, 62, 320, 236), (132, 26, 200, 46), (84, 178, 238, 202)]; CHEST = {0: [(92, 46, 152, 100), (178, 46, 246, 92)], 3: [(166, 44, 246, 92)], 17: [(196, 40, 262, 92)], 19: [(180, 46, 236, 78)]}
def carry(im, ok):
    im = im.astype(float) * ok[:, :, None]; ok = ok.astype(float)
    for _ in range(70):
        s = np.zeros_like(im); k = np.zeros_like(ok)
        for d in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)): s += np.roll(im, d, (0, 1)); k += np.roll(ok, d, (0, 1))
        new = (ok == 0) & (k > 0); im[new] = (s / np.maximum(k, 1)[:, :, None])[new]; ok[new] = 1
    return im
os.makedirs(OUT + '/suits', exist_ok=True); T = (96, 144); sheet = Image.new('RGB', (T[0] * 5, T[1] * 5), (30, 31, 34)); size = 0
for i, q in enumerate(cut):
    soft = q.filter(ImageFilter.MedianFilter(13)); mask = Image.new('L', (W, H), 0); d = ImageDraw.Draw(mask)
    for b in MARKS + CHEST.get(i, []): d.rectangle(b, fill=255)
    q = Image.composite(soft, q, mask.filter(ImageFilter.GaussianBlur(3))); n = np.asarray(q).astype(int); paper = np.asarray(Image.fromarray((((n.min(2) > 233) & (n.max(2) - n.min(2) < 12)) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 128; full = carry(n, inside & (deep | ~paper)); f = f'{OUT}/suits/race-{i:02d}.webp'; Image.fromarray(np.clip(full, 0, 255).astype(np.uint8)).save(f, 'WEBP', quality=80, method=6); size += os.path.getsize(f)
    y, x = np.mgrid[0:T[1], 0:T[0]]; k = np.clip(np.hypot((x - 48) / 70, (y - 60) / 100), 0, 1)[:, :, None]; wall = Image.fromarray((np.array([92, 96, 104]) * (1 - k) + np.array([22, 23, 26]) * k).astype(np.uint8)); s = (84, 126); wall.paste(q.resize(s, Image.LANCZOS), (6, 9), Image.fromarray((whole * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1)).resize(s, Image.LANCZOS)); sheet.paste(wall, (i % 5 * T[0], i // 5 * T[1]))
sheet.save(OUT + '/suits-race.webp', 'WEBP', quality=84, method=6)
# The neutral body on the outline.
idx = json.load(open(OUT + '/drivers.json')); r = idx['parts']['suit']['base']; B = np.frombuffer(open(OUT + '/drivers.bin', 'rb').read(), np.int16, r[1], r[0]).reshape(-1, 3) / 3500.; x, y = np.abs(B[:, 0]), B[:, 1]; I = np.interp
al, pp = (x - 1.75) * .77 + (5.1 - y) * .64, (x - 1.75) * .64 - (5.1 - y) * .77; L = al[(y > 1.8) & (x > 1.9)].max(); arm0 = (al > 1.25) & (y > 1.8) & (x > 1.9)
bins = np.linspace(1.4, L - .05, 9); hi = np.array([pp[arm0 & (abs(al - b) < .25)].max() for b in bins]); lo = np.array([pp[arm0 & (abs(al - b) < .25)].min() for b in bins]); q = np.clip((I(al, bins, hi) - pp) / (I(al, bins, hi) - I(al, bins, lo)), 0, 1); s0 = -.2 + 1.28 * q; t = (al - s0) / (L - s0)
tc = np.clip(t, 0, 1); O = (I(tc, [0, .35, .6, .85, 1], [264, 295, 309, 315, 315]), I(tc, [0, .35, .6, .85, 1], [43, 106, 160, 208, 243])); N = (I(tc, [0, .3, .5, .75, 1], [246, 251, 265, 277, 285]), I(tc, [0, .3, .5, .75, 1], [124, 134, 163, 205, 244]))
au, av = O[0] * (1 - q) + N[0] * q, O[1] * (1 - q) + N[1] * q
v = I(-y, [-6.07, -5.6, -5.2, -3.6, -1.05, .9, 4.15, 7.57], [4, 24, 45, 126, 188, 284, 378, 474]); rows = np.arange(-7.5, 3.7, .25); legs = [(x[(abs(y - k) < .22) & ((k < 2) | (x < 1.75))].min() if k < -.8 else 0, x[(abs(y - k) < .22) & ((k < 2) | (x < 1.75))].max()) for k in rows]; inn, out = I(y, rows, [l[0] for l in legs]), I(y, rows, [l[1] for l in legs])
po, pi = I(v, [22, 45, 126, 180, 230, 285, 375, 475], [110, 107, 82, 70, 82, 89, 92, 94]), I(v, [284, 330, 380, 420, 460, 478], [1, 16, 27, 34, 41, 43]); low = np.clip((v - 100) / 40, 0, 1); hu = x * I(y, [3.6, 5.2], [82 / 1.75, 107 / 1.75]); lu = pi * (v > 284) + (np.clip((x - inn * (v > 284)) / np.maximum(out - inn * (v > 284), .01), 0, 1)) * (po - pi * (v > 284)); tu = 160 + hu * (1 - low) + lu * low
w = np.clip((t + .10) / .20, 0, 1) * (y > 1.8) * (x > 1.3); w = w * w * (3 - 2 * w); u, v = tu * (1 - w) + au * w, v * (1 - w) + av * w; u = np.where(B[:, 0] < 0, 320 - u, u)
uv = np.stack([u / W, v / H], 1); out1 = out.copy()

# ---- the outfits
A = Image.open(sys.argv[2]).convert('RGB').resize((2000, 2000), Image.LANCZOS); a = np.asarray(A).astype(float); C = 400; N1 = 384; PALE = (0, 9, 14, 24); sheet = Image.new('RGB', (T[0] * 5, T[1] * 5), (30, 31, 34)); size = 0
from collections import deque
def outfit(i):
    r, c = divmod(i, 5); p = np.full((C, C, 3), 255.); p[5:396, 5:396] = a[r * C + 5:r * C + 396, c * C + 5:c * C + 396]; 
    if i == 0:                                                                  # the race suit among them carries makers' marks too
        im = Image.fromarray(p.astype(np.uint8)); k = Image.new('L', (C, C), 0); d = ImageDraw.Draw(k)
        for b in ((136, 26, 164, 62), (236, 26, 272, 74), (164, 38, 248, 64), (180, 26, 212, 38), (166, 138, 236, 154), (114, 60, 140, 176), (262, 70, 292, 176)): d.rectangle(b, fill=255)
        p = np.asarray(Image.composite(im.filter(ImageFilter.MedianFilter(11)), im, k.filter(ImageFilter.GaussianBlur(2)))).astype(float)
    lo, sat = p.min(2), p.max(2) - p.min(2); yy = np.arange(C)[:, None]
    ok = (lo > (232 if i in PALE else 214)) | ((yy > 325) & (lo > (214 if i in PALE else 120)) & (sat < 22 if i not in PALE else sat < 14)) | ((yy > 345) & (i in (6, 11, 24)) & (lo > (212 if i == 24 else 140)) & (sat < 75)); out = np.zeros((C, C), bool); Q = deque([(0, k) for k in range(C)] + [(C - 1, k) for k in range(C)] + [(k, 0) for k in range(C)] + [(k, C - 1) for k in range(C)])
    for k in Q: out[k] = True
    while Q:
        y0, x0 = Q.popleft()
        for n in ((y0 + 1, x0), (y0 - 1, x0), (y0, x0 + 1), (y0, x0 - 1)):
            if 0 <= n[0] < C and 0 <= n[1] < C and ok[n] and not out[n]: out[n] = True; Q.append(n)
    # white shut in between the legs, or between an arm and the body
    lab = np.zeros((C, C), int); n = 0
    for y0, x0 in zip(*np.where((lo > 236) & ~out & (sat < 12))):
        if lab[y0, x0] or y0 < 108 or (y0 < 215 and 158 < x0 < 236): continue            # a shine on armour is not a gap
        n += 1; lab[y0, x0] = n; Q = deque([(y0, x0)]); L1 = [(y0, x0)]
        while Q:
            y1, x1 = Q.popleft()
            for m in ((y1 + 1, x1), (y1 - 1, x1), (y1, x1 + 1), (y1, x1 - 1)):
                if 0 <= m[0] < C and 0 <= m[1] < C and lo[m] > 225 and not out[m] and not lab[m]: lab[m] = n; Q.append(m); L1.append(m)
        if len(L1) > (150 if i in PALE else 90):
            for m in L1: out[m] = True
    near = out.copy()
    for _ in range(3): near |= np.roll(near, 1, 0) | np.roll(near, -1, 0) | np.roll(near, 1, 1) | np.roll(near, -1, 1)
    al = np.where(out, np.where((sat > 26) & (yy < 385), np.clip((255 - lo) / 200, 0, .7), 0), np.where(near, np.clip((255 - lo) / (60 if i in PALE else 120), 0, 1), 1)); col = np.clip((p - (1 - al[:, :, None]) * 255) / np.maximum(al, .08)[:, :, None], 0, 255); al[al < .06] = 0
    if i in (6, 11, 14, 24): al[(yy > 348) & (np.arange(C)[None, :] > 174) & (np.arange(C)[None, :] < 232) & (lo > 135)] = 0                  # light on the floor between the feet
    core = (al > .9) & ~near; full = np.where((al > .02)[:, :, None], col, carry(p, core)); im = Image.fromarray(np.dstack([np.clip(full, 0, 255), al * 255]).astype(np.uint8), 'RGBA').resize((N1, N1), Image.LANCZOS); f = f'{OUT}/suits/outfit-{i:02d}.webp'; im.save(f, 'WEBP', quality=82, method=6, exact=True)
    y, x = np.mgrid[0:T[1], 0:T[0]]; k = np.clip(np.hypot((x - 48) / 70, (y - 60) / 100), 0, 1)[:, :, None]; wall = Image.fromarray((np.array([112, 116, 124]) * (1 - k) + np.array([26, 27, 30]) * k).astype(np.uint8)); s = im.resize((138, 138), Image.LANCZOS).crop((21, 0, 117, 138)); wall.paste(s, (0, 4), s); return wall, os.path.getsize(f)
from multiprocessing import get_context
with get_context('fork').Pool(4) as pool:
    for i, (wall, n) in enumerate(pool.map(outfit, range(25), 1)): sheet.paste(wall, (i % 5 * T[0], i // 5 * T[1])); size += n
# The game's own sheet is photographs of the models: run tools/outfits.js after this.
sheet.save(OUT + '/suits-outfit.webp', 'WEBP', quality=84, method=6)
def side(outer, inner, mid, O, N):
    v = I(-y0b, [-6.07, -5.2, -3.6, -1.05, .9, 4.15, 7.57], [12, 38, 102, 148, 212, 270, 352]); K = [38, 102, 140, 180, 212, 270, 300, 352]; f = np.clip((xb - inn * (v > 212)) / np.maximum(out1 - inn * (v > 212), .01), 0, 1); f = np.where(v < 102, xb / I(y0b, [3.6, 5.2], [1.75, 1.75]), f); a0 = np.where(v > 212, I(v, K, inner), mid); tu = a0 + (I(v, K, outer) - a0) * f * .96
    P = lambda Z, k: I(tc, [0, .3, .5, .8, 1], [z[k] for z in Z]); return tu * (1 - w) + (P(O, 0) * (1 - q) + P(N, 0) * q) * w, v * (1 - w) + (P(O, 1) * (1 - q) + P(N, 1) * q) * w
xb, y0b = np.abs(B[:, 0]), B[:, 1]
R1 = side([260, 246, 234, 244, 256, 262, 265, 263], [198, 198, 198, 198, 200, 223, 228, 238], 197, [(256, 42), (278, 90), (290, 122), (289, 160), (285, 178)], [(246, 98), (253, 112), (260, 134), (265, 160), (268, 178)])
L1 = side([142, 160, 156, 146, 143, 142, 147, 146], [198, 198, 198, 198, 197, 182, 181, 170], 197, [(146, 44), (136, 90), (121, 122), (114, 160), (113, 178)], [(160, 100), (156, 114), (150, 134), (137, 160), (128, 178)])
neg = B[:, 0] < 0; uv2 = np.stack([np.where(neg, L1[0], R1[0]) / C, np.where(neg, L1[1], R1[1]) / C], 1); q16 = lambda z: np.round(z.ravel() * 9999).astype(int).tolist()
json.dump({'race': q16(uv), 'outfit': q16(uv2)}, open(OUT + '/suits.json', 'w'), separators=(',', ':')); print('outfits', size // 1000, 'KB, sheet', os.path.getsize(OUT + '/suits-outfit.webp') // 1000, 'KB')
