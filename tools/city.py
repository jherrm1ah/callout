#!/usr/bin/env python3
"""Paints what Riftfall's buildings and roads are dressed in, from nothing but numbers:
  city-fronts.jpg  four kinds of house front side by side: brick, concrete, plaster, steel and glass (12 m wide, four floors)
  city-skin.jpg    four grey tiles in one (brick, planks, worn plaster, roof tiles), to go over a wall's own colour
    python3 tools/city.py [fronts|skin ...]          (needs numpy and Pillow)
"""
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import land
from land import noise, light, even, sm, OUT
R = np.random.default_rng(1227); land.R = R; N = 1024
hx = lambda s: np.array([int(s[k:k + 2], 16) for k in (1, 3, 5)], float) / 255

def bricks(rows, cols, w=N, h=N, joint=.13):
    """Heights and a tone for each brick, in courses that wrap round."""
    y, x = np.mgrid[0:h, 0:w].astype(float); v = y / h * rows; r = np.floor(v).astype(int); u = x / w * cols + (r % 2) * .5; c = np.floor(u).astype(int) % cols
    a, b = u - np.floor(u), v - np.floor(v); asp = (w / cols) / (h / rows); e = np.minimum(np.minimum(a, 1 - a) * asp, np.minimum(b, 1 - b)); t = R.random((rows, cols))
    return sm(joint * .4, joint * 1.5, e), t[r % rows, c]

# ---------------------------------------------------------------- four greys that go over any colour
def skin():
    up, t = bricks(32, 10); g = noise(1.2, 8, 400); brick = np.clip(light(up * 5 + g * .5, .3), .1, 1.5) * (.45 + .55 * up) * (.72 + .5 * t + .05 * g)
    y, x = np.mgrid[0:N, 0:N] / N; n = 9; k = np.floor(x * n).astype(int); f = x * n - k; tone = R.random(n); off = R.random(n) * 5; grain = noise(1.1, 4, 500, sx=.16, sy=2.6); e = np.minimum(f, 1 - f); cut = (np.abs(((y + off[k]) * 1) % 1 - .5) < .0025)
    plank = (.35 + .65 * sm(.012, .05, e)) * (.7 + .5 * tone[k]) * (1 + .16 * grain) * np.where(cut, .4, 1)
    crack = np.abs(noise(1.6, 2, 60)); crack2 = np.abs(noise(1.4, 5, 90)); mask = sm(.2, 1., noise(1.8, 2, 8)); chip = sm(1.25, 1.4, noise(1.7, 3, 60)); h = noise(1.3, 20, 400) * 1.1 - chip * 7
    plaster = np.clip(light(h, .2), .1, 1.5) * (1 - .6 * mask * (1 - sm(0, .03, crack))) * (1 - .4 * (1 - mask) * (1 - sm(0, .02, crack2))) * (1 - .3 * chip) * (1 + .09 * noise(1.7, 3, 60, sx=1.6, sy=.35))
    rows, cols = 16, 14; v = y * rows; r = np.floor(v).astype(int); u = x * cols + (r % 2) * .5; a = u - np.floor(u); b = v - r; tt = R.random((rows, cols))[r % rows, np.floor(u).astype(int) % cols]
    tile = (.45 + .55 * sm(0, .1, np.minimum(a, 1 - a))) * (.38 + .75 * sm(0, .22, b)) * (.74 + .5 * tt) * (1 + .08 * noise(1.2, 10))
    o = Image.new('L', (N, N)); H = N // 2
    for k, z in enumerate([even(brick, contrast=.95), even(plank, contrast=.9), even(plaster, contrast=.72), even(tile, contrast=1.)]): o.paste(Image.fromarray((z * 255).astype('uint8')).resize((H, H), Image.LANCZOS), (k % 2 * H, k // 2 * H))
    o.save(os.path.join(OUT, 'city-skin.jpg'), quality=82, optimize=True)

# ---------------------------------------------------------------- house fronts, 80 dots to a metre
W, H, F = 960, 1024, 256
def crop(a): return a[:H, :W]
def seamless(beta, lo, hi, **k):      # wraps upwards; sideways the repeat falls on a pier
    return crop(noise(beta, lo, hi, **k))
def rgb(t, c): return t[..., None] * c
def window(im, sh, x, y, w, h, bars, state, frame, deep=9):
    """One window set back into the wall. sh: how dark the wall in front of it makes it."""
    d = ImageDraw.Draw(im); fr = tuple(int(q * 255) for q in frame); d.rectangle([x, y, x + w, y + h], fill=(16, 17, 19)); g = np.linspace(0, 1, h - 2 * 5)[:, None]; k = R.random(); gx = np.linspace(0, 1, w - 10)[None, :]
    sky = np.clip(1 - g * 1.25 - gx * .25 + .25 * k, 0, 1)[..., None]; inside = np.array([13, 15, 18.]); c = inside + sky * (np.array([112, 136, 158.]) * (.62 + .5 * k) - inside)
    c *= (.94 + .06 * np.sign(np.sin((gx * 3 + g * 5 + k * 9))))[..., None]
    if state in ('curtain', 'blind'):
        t = np.array([[150, 138, 118.], [118, 96, 82.], [104, 116, 118.]][int(k * 3) % 3]); part = (np.abs(gx - .5) > .16 + .22 * k) if state == 'curtain' else (g < .35 + .5 * k); fold = .7 + .2 * np.sin(gx * 46) if state == 'curtain' else .75 + .2 * np.sign(np.sin(g * h * .75)); c = np.where((np.broadcast_to(part, c.shape[:2]))[..., None], t * np.broadcast_to(fold, c.shape[:2])[..., None] * .62 + c * .22, c)
    if state == 'dark': c = c * .42 + 4
    im.paste(Image.fromarray(np.uint8(np.clip(c, 0, 255))), (x + 5, y + 5))
    if state == 'broken':
        cx, cy = x + w * R.uniform(.3, .7), y + h * R.uniform(.25, .7); P = [(np.clip(cx + math.cos(a) * r * w, x + 5, x + w - 5), np.clip(cy + math.sin(a) * r * w, y + 5, y + h - 5)) for a, r in ((q / 13 * 6.283, R.uniform(.16, .62)) for q in range(13))]; d.polygon(P, fill=(7, 7, 8)); 
        for p in P[::2]: d.line([p, (np.clip(p[0] * 2 - cx, x + 5, x + w - 5), np.clip(p[1] * 2 - cy, y + 5, y + h - 5))], fill=(150, 162, 170), width=1)
    if state == 'boards':
        for q in range(max(3, h // 52)):
            z = y + 12 + q * 50; b = tuple(int(v * z0) for z0 in [R.uniform(.75, 1.15)] for v in (108, 84, 60)); s = R.uniform(-7, 7); d.polygon([(x - 7, z + s), (x + w + 7, z - s), (x + w + 7, z + 38 - s), (x - 7, z + 38 + s)], fill=b); d.line([(x - 7, z + 39 + s), (x + w + 7, z + 39 - s)], fill=(30, 22, 15), width=3); [d.ellipse([e - 2, z + 16, e + 2, z + 20], fill=(40, 32, 26)) for e in (x + 6, x + w - 6)]
    else:
        for q in range(bars + 1): e = x + (w - 5) * q / bars; d.rectangle([e, y, e + 5, y + h], fill=fr)
        for q in (0, .42, 1): e = y + (h - 5) * q; d.rectangle([x, e, x + w, e + 5], fill=fr)
    sh[y:y + deep + 12, x:x + w] *= np.linspace(.35, 1, deep + 12)[:, None]; sh[y:y + h, x:x + deep] *= np.linspace(.6, 1, deep)[None, :]; sh[y:y + h, x + w - deep:x + w] *= np.linspace(1, .72, deep)[None, :]
def ledge(im, sh, x, y, w, t, c, drop=16):
    d = ImageDraw.Draw(im); c = np.array(c) * 255; d.rectangle([x, y, x + w, y + t], fill=tuple(int(v) for v in c)); d.rectangle([x, y, x + w, y + 2], fill=tuple(int(min(255, v * 1.25)) for v in c)); a, b = max(0, x), min(W, x + w)
    if y + t < H: z = sh[y + t:min(H, y + t + drop), a:b]; z *= np.linspace(.45, 1, len(z))[:, None]
def grime(sh, x, y, w, n=5):
    for _ in range(n):
        q = int(x + R.random() * w); l = int(R.uniform(40, 150)); t = int(R.uniform(3, 12)); a, b = max(0, q), min(W, q + t); e = min(H, y + l)
        if b > a and e > y: sh[y:e, a:b] *= np.linspace(R.uniform(.62, .85), 1, l)[:e - y, None]
STATES = ['dark', 'glass', 'dark', 'curtain', 'broken', 'glass', 'blind', 'dark', 'boards', 'dark', 'glass', 'curtain', 'dark', 'broken', 'blind', 'dark']
def finish(a, sh): a = a * sh[..., None]; a = a * (1 + .1 * seamless(1.7, 2, 60, sx=1.5, sy=.45))[..., None]; return np.clip(a, 0, 1)
def front(k):
    sh = np.ones((H, W)); st = [STATES[(q * 7 + k * 5) % 16] for q in range(16)]; fine = seamless(.9, 30, 420); wide = seamless(1.9, 2, 14)
    if k == 0:      # brick, stone sills and lintels
        up, t = bricks(88, 40, W, H); c = hx('#8a5640')[None, None] * (.74 + .5 * t)[..., None] * np.where(t > .93, .62, 1)[..., None] + rgb((t - .5) * .06, np.array([1, .2, -.6])); a = c * up[..., None] + rgb(1 - up, hx('#8d8475') * .8); a *= np.clip(light(crop(np.pad(up, ((0, 0), (0, N - W)), 'wrap')) * 3, .3)[..., None] + .35, .4, 1.4); a *= (1 + .07 * fine)[..., None]
        im = Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255))
        for f in range(4):
            ledge(im, sh, 0, f * F, W, 13, hx('#a99f8d'))
            for q in range(4): x, y = q * 240 + 66, f * F + 62; ledge(im, sh, x - 14, y - 20, 136, 20, hx('#a89d8a'), 1); window(im, sh, x, y, 108, 146, 2, st[f * 4 + q], hx('#c9c2b2') if (f + q) % 3 else hx('#5b4433')); ledge(im, sh, x - 12, y + 147, 132, 12, hx('#b0a593')); grime(sh, x - 10, y + 160, 128)
    elif k == 1:    # poured concrete, long windows
        a = rgb(.96 + .05 * fine + .05 * wide, hx('#8f8f8b')); im = Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)); d = ImageDraw.Draw(im)
        for x in (0, 479, 958): d.rectangle([x - 2, 0, x + 2, H], fill=(58, 58, 57))
        for f in range(4):
            y = f * F; d.rectangle([0, y, W, y + 3], fill=(60, 60, 59))
            for q in range(2):
                x = q * 480 + 30; [d.ellipse([x + e, y + z, x + e + 6, y + z + 6], fill=(70, 70, 69)) for e in (6, 208, 408) for z in (18, 226)]; window(im, sh, x, y + 50, 420, 146, 5, st[f * 4 + q * 2 + 1], hx('#4b5056'), 14); ledge(im, sh, x - 8, y + 197, 436, 8, hx('#9c9c97')); grime(sh, x, y + 206, 420, 11)
        rust = seamless(1.8, 3, 50); a = np.asarray(im) / 255.; m = sm(1.5, 2.2, rust)[..., None] * .5; im = Image.fromarray(np.uint8((a * (1 - m) + hx('#6b3d22') * m) * 255))
    elif k == 2:    # painted plaster that has come off in places, down to the brick
        up, t = bricks(88, 40, W, H); br = (hx('#8b5a45')[None, None] * (.75 + .45 * t)[..., None]) * (.55 + .45 * up)[..., None]; a = rgb(.97 + .035 * fine + .07 * wide, hx('#c3ad86')); off = seamless(1.7, 3, 70); m = sm(1.42, 1.5, off)[..., None]; rim = (sm(1.3, 1.42, off) * (1 - sm(1.42, 1.5, off)))[..., None]; a = a * (1 - m) + br * m; a *= 1 - .35 * rim; cr = np.abs(seamless(1.6, 2, 60)); a *= (1 - .4 * (1 - sm(0, .02, cr)) * sm(.1, .8, seamless(1.8, 2, 7)))[..., None]
        im = Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255))
        for f in range(4):
            ledge(im, sh, 0, f * F, W, 18, hx('#d3c4a4'), 24); ledge(im, sh, 0, f * F + 24, W, 5, hx('#cbb995'), 6)
            for q in range(4): x, y = q * 240 + 62, f * F + 54; ledge(im, sh, x - 15, y - 14, 146, 170, hx('#d6c9ac'), 5); window(im, sh, x, y, 116, 156, 2, st[f * 4 + q], hx('#e0dccf') if q % 2 else hx('#4c5a4d'), 11); ledge(im, sh, x - 18, y + 157, 152, 11, hx('#d8ccb0')); grime(sh, x - 16, y + 169, 148)
    else:           # steel and glass
        a = rgb(.95 + .05 * fine, hx('#4d5358')); im = Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)); d = ImageDraw.Draw(im)
        for f in range(4):
            y = f * F; pan = 58; g = np.linspace(1.15, .85, pan)[:, None, None] * hx('#5e676c') * 255 * (1 + .04 * fine[:pan, :, None]); im.paste(Image.fromarray(np.uint8(np.clip(np.broadcast_to(g, (pan, W, 3)), 0, 255))), (0, y))
            for q in range(6): window(im, sh, q * 160 + 7, y + pan, 146, F - pan - 6, 1, (st + st)[(f * 6 + q) % 23], hx('#2f3336'), 6)
            for q in range(7): d.rectangle([q * 160 - 7, y, q * 160 + 7, y + F], fill=(58, 63, 67)); d.rectangle([q * 160 - 7, y, q * 160 - 4, y + F], fill=(104, 110, 114))
            ledge(im, sh, 0, y + F - 7, W, 7, hx('#6a7277'), 4)
    a = finish(np.asarray(im) / 255., sh)
    return Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)).resize((512, 1024), Image.LANCZOS)
def fronts():
    o = Image.new('RGB', (2048, 1024))
    for k in range(4): o.paste(front(k), (k * 512, 0))
    o.save(os.path.join(OUT, 'city-fronts.jpg'), quality=82, optimize=True, progressive=True)
if __name__ == '__main__':
    for what in sys.argv[1:] or ['fronts', 'skin']: globals()[what]()
