#!/usr/bin/env python3
"""Paints the pictures Riftfall's island is dressed in, from nothing but numbers:
  land-ground.jpg  four grey tiles in one (turf, soil with pebbles, bare rock, sand), each lit from the game's sun
  land-trees.webp  spruce, pine, a broad tree and a spruce in snow: every leaf is placed, lit and shaded on its own
  land-plants.webp a bush, a dry shrub, and a wide clump of grass
    python3 tools/land.py [ground|trees|plants ...]          (needs numpy and Pillow)
"""
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../game/assets')
R = np.random.default_rng(20261227)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---------------------------------------------------------------- the ground: tiles that repeat without a seam
N = 1024
def noise(beta, lo=1, hi=1e9, sx=1, sy=1, n=N):
    """Rough noise that wraps round: power falls with frequency^beta, only between lo and hi waves a tile."""
    f = np.fft.fftfreq(n) * n; fx, fy = np.meshgrid(f * sx, f * sy); k = np.hypot(fx, fy); k[0, 0] = 1
    a = np.where((k >= lo) & (k <= hi), k ** -beta, 0); a[0, 0] = 0
    z = np.real(np.fft.ifft2(np.fft.fft2(R.standard_normal((n, n))) * a)); return z / z.std()
def light(h, k):
    """Relief seen under the sun of the island (from -x, +z; the picture's x and y are the island's x and z)."""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; l = 1 / np.sqrt(1 + gx * gx + gy * gy)
    return np.clip((gx * .66 - gy * .6 + .62) * l, 0, 1.6)
def even(a, lo=.03, contrast=1.):
    """Flattens slow differences, so the repeat does not show, and brings the mean to one half."""
    f = np.fft.fftfreq(N) * N; k = np.hypot(*np.meshgrid(f, f)); slow = np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-(k / 2.6) ** 2))); a = a - slow; a = a / a.std() * .2 * contrast
    a = .5 + a; return np.clip(a + .5 - np.clip(a, lo, 1).mean(), lo, 1)
def stones(count, r0, r1, h, power=2.2):
    """Drops pebbles onto a height map; the tile wraps."""
    who = np.zeros((N, N)); 
    for _ in range(count):
        r = r0 + (r1 - r0) * R.random() ** power; cx, cy = R.random(2) * N; a = R.random() * math.pi; q = .6 + .4 * R.random(); m = int(r * 1.5) + 2
        ys, xs = np.mgrid[-m:m + 1, -m:m + 1]; u = (xs * math.cos(a) + ys * math.sin(a)) / r; v = (-xs * math.sin(a) + ys * math.cos(a)) / (r * q); t = np.arctan2(v, u); d = np.hypot(u, v) * (1 + .1 * np.sin(3 * t + cx) + .07 * np.sin(5 * t + cy))
        iy = (int(cy) + ys) % N; ix = (int(cx) + xs) % N; dome = np.clip(1 - d ** 2.6, 0, 1) ** .55 * r * .62; base = h[iy, ix]; up = (d < 1) & (dome + h[int(cy), int(cx)] * .5 > base * .5)
        h[iy, ix] = np.where(up, np.maximum(base, h[int(cy), int(cx)] * .6 + dome), base); who[iy, ix] = np.where(up, .35 + .65 * R.random(), who[iy, ix])
    return who
def turf():
    s = 2; im = Image.new('L', (N, N), 26); d = ImageDraw.Draw(im); base = noise(1.1, 2, 40)
    for k in range(52000):
        t = k / 52000; x, y = R.random(2) * N; l = 16 + 30 * R.random(); a = R.random() * 6.283; b = a + (R.random() - .5) * 1.3; c = base[int(y), int(x)]
        v = (28 + 130 * t ** 1.5) * (.62 + .6 * R.random()) * (1 + .12 * c) * (1 + .22 * math.cos(a + .74)); w = 1 if R.random() < .3 else 2
        P = [(x, y), (x + math.cos(a) * l * .5, y + math.sin(a) * l * .5), (x + math.cos(a) * l * .5 + math.cos(b) * l * .5, y + math.sin(a) * l * .5 + math.sin(b) * l * .5)]
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                if -60 < x + ox < N + 60 and -60 < y + oy < N + 60: d.line([(p + ox, q + oy) for p, q in P], fill=int(min(235, max(8, v))), width=w)
    return even(np.asarray(im) / 255. + .02 * noise(0, 200))
def soil():
    h = noise(1.9, 3, 200) * 5 + noise(1.2, 40, 330) * .8; w0 = stones(9000, 1.6, 5, h, 1.6); w1 = stones(900, 5, 30, h, 4.2); a = light(h, .17); tone = noise(1.1, 3, 220)
    return even((.35 + .65 * a) * (.62 + .1 * tone + .42 * np.where(w1 > 0, w1, np.where(w0 > 0, w0 * .8, .1))), contrast=1.)
def rock():
    # Broken blocks: each has its own tilt, with dark joints between them, and weathering over all of it.
    y, x = np.mgrid[0:N, 0:N].astype(float); wx, wy = noise(2.1, 2, 90) * 15, noise(2.1, 2, 90) * 15; h = np.zeros((N, N)); joint = np.ones((N, N)); tone = np.zeros((N, N))
    for n, amp in ((34, 1.), (150, .42)):
        P = R.random((n, 2)) * N; tilt = R.normal(0, .2, (n, 2)); lift = R.random(n); d1 = np.full((N, N), 1e9); d2 = d1.copy(); w = np.zeros((N, N), int); ox, oy = d1.copy(), d1.copy()
        for k in range(n):
            dx = (x + wx - P[k, 0] + N / 2) % N - N / 2; dy = (y + wy - P[k, 1] + N / 2) % N - N / 2; d = np.hypot(dx, dy * 1.7); b = d < d1; d2 = np.where(b, d1, np.minimum(d2, d)); d1 = np.where(b, d, d1); w = np.where(b, k, w); ox = np.where(b, dx, ox); oy = np.where(b, dy, oy)
        h += amp * (tilt[w, 0] * ox + tilt[w, 1] * oy + lift[w] * 26); joint *= .5 + .5 * sm(0, 7 * amp + 2, d2 - d1); tone += amp * (lift[w] - .5)
    h = sum(np.roll(np.roll(h, a, 0), b, 1) for a in (-1, 0, 1) for b in (-1, 0, 1)) / 9 + noise(1.9, 4, 160) * 5 + noise(1.1, 60, 380) * .55; a = np.clip(light(h, .17), .1, 1.5)
    return even((.3 + .7 * a) * joint * (1 + .22 * tone + .07 * noise(1.2, 4)), contrast=1.05)
def sand():
    y, x = np.mgrid[0:N, 0:N] / N; w = noise(2.2, 1, 9) * .055; p = (x * 9 + y * 5 + w * 9) % 1; rip = np.where(p < .68, sm(0, .68, p), 1 - sm(.68, 1, p)); h = rip * 9 + noise(1.6, 4) * 2.4 + noise(.35, 120) * .55; stones(160, 2, 7, h)
    return even(light(h, .22) * (1 + .05 * noise(0, 180)), contrast=.62)
def ground():
    T = [turf(), soil(), rock(), sand()]; o = Image.new('L', (N, N)); H = N // 2
    for k, a in enumerate(T): o.paste(Image.fromarray((a * 255).astype('uint8')).resize((H, H), Image.LANCZOS), (k % 2 * H, k // 2 * H))
    o.save(os.path.join(OUT, 'land-ground.jpg'), quality=84, optimize=True)

# ---------------------------------------------------------------- what grows: leaves in the air, each one lit
SUN = np.array([-.5, .74, .45]); SUN /= np.linalg.norm(SUN)
srgb = lambda c: np.clip(c, 0, 1) ** (1 / 2.2) * 255
class Plant:
    """Leaves and wood in a box half `hw` wide and 1 high, drawn from the front with far things first."""
    def __init__(s, hw, w, h): s.hw, s.w, s.h, s.L, s.W = hw, w, h, [], []
    def wood(s, a, b, ra, rb, col): s.W.append((np.array(a, float), np.array(b, float), ra, rb, col))
    def leaves(s, P, D, size, slim, col): s.L.append((np.asarray(P, float), np.asarray(D, float), np.broadcast_to(size, len(P)).astype(float), slim, np.broadcast_to(col, (len(P), 3)).astype(float)))
    def draw(s, thick=1., amb=.42, name=''):
        S2 = 3; im = Image.new('RGBA', (s.w * S2, s.h * S2), (0, 0, 0, 0)); d = ImageDraw.Draw(im); X = lambda x: (x / s.hw * .5 + .5) * s.w * S2; Y = lambda y: (1 - y) * s.h * S2
        P = np.vstack([l[0] for l in s.L]); D = np.vstack([l[1] for l in s.L]); Z = np.hstack([l[2] for l in s.L]); F = np.hstack([np.full(len(l[0]), l[3]) for l in s.L]); C = np.vstack([l[4] for l in s.L])
        # How much of the light gets through to each leaf: from the sun, and from the sky above.
        G = 56; g = np.zeros((G, G, G)); sc = np.array([G / (2 * s.hw), G, G / (2 * s.hw)]); q = lambda p: np.clip(((p + [s.hw, 0, s.hw]) * sc).astype(int), 0, G - 1); i = q(P); np.add.at(g, (i[:, 0], i[:, 1], i[:, 2]), Z * Z * F * 9e3 * thick); g = np.minimum(g, 4)
        def through(dr, n=15, st=.022):
            t = np.zeros(len(P))
            for k in range(1, n): p = P + dr * st * k; ok = (np.abs(p[:, 0]) < s.hw) & (p[:, 1] < 1) & (np.abs(p[:, 2]) < s.hw); j = q(p); t += np.where(ok, g[j[:, 0], j[:, 1], j[:, 2]], 0)
            return np.exp(-t * .3)
        sun, sky = through(SUN), through(np.array([.1, .96, .25])); nr = R.standard_normal((len(P), 3)); nr[:, 1] = np.abs(nr[:, 1]) + .5; nr /= np.linalg.norm(nr, axis=1)[:, None]
        face = np.abs(nr @ SUN) * .8 + .25; lit = C * (amb * (.12 + .88 * sky) + 1.7 * sun * face)[:, None] * np.array([1, 1, 1]) + C * (sun * .12)[:, None] * np.array([1.2, 1.1, .3]); col = srgb(lit).astype(int)
        items = [(p[2], 0, k) for k, p in enumerate(P)]
        for a, b, ra, rb, c in s.W: items.append(((a[2] + b[2]) / 2 + .002, 1, (a, b, ra, rb, c)))
        items.sort(key=lambda t: t[0]); k1 = s.w * S2 / (2 * s.hw); k2 = s.h * S2
        for _, t, k in items:
            if t:
                a, b, ra, rb, c = k; ax, ay, bx, by = a[0], a[1], b[0], b[1]; l = math.hypot(bx - ax, by - ay) + 1e-9; nx, ny = -(by - ay) / l, (bx - ax) / l
                for u in range(5):      # round: lighter on the side of the sun
                    f0, f1 = 1 - u * .4, 1 - (u + 1) * .4; v = [1., .8, .6, .42, .3][u if nx * -1 > 0 else 4 - u]; cc = tuple(int(x) for x in srgb(np.array(c) * v)) + (255,); d.polygon([(X(ax + nx * ra * f0), Y(ay + ny * ra * f0)), (X(bx + nx * rb * f0), Y(by + ny * rb * f0)), (X(bx + nx * rb * f1), Y(by + ny * rb * f1)), (X(ax + nx * ra * f1), Y(ay + ny * ra * f1))], fill=cc)
            else:
                p, e, z, f = P[k], D[k], Z[k], F[k]; l = math.hypot(e[0], e[1]) + 1e-6; m = max(.35, l / (np.linalg.norm(e) + 1e-9)); ux, uy = e[0] / l * z * m, e[1] / l * z * m; vx, vy = -e[1] / l * z * f, e[0] / l * z * f; x, y = p[0], p[1]
                d.polygon([(X(x - ux), Y(y - uy)), (X(x - ux * .2 + vx), Y(y - uy * .2 + vy)), (X(x + ux), Y(y + uy)), (X(x - ux * .2 - vx), Y(y - uy * .2 - vy))], fill=tuple(col[k]) + (255,))
        a = np.asarray(im).astype(float); al = a[..., 3:] / 255; pre = Image.fromarray(np.uint8(np.dstack([a[..., :3] * al, a[..., 3:]])));  o = np.asarray(pre.resize((s.w, s.h), Image.BOX)).astype(float); A = o[..., 3:] / 255; rgb = np.where(A > .004, o[..., :3] / np.maximum(A, .004), 0)
        # Colour runs on under what is clear, so no dark rim shows when it is drawn small.
        F2, W2 = rgb * (A > .3), (A > .3).astype(float); acc, wa = np.zeros_like(rgb), np.zeros_like(A)
        for z in (1, 2, 4, 8, 16, 32, 64, 128):
            sz = (max(1, s.w // z), max(1, s.h // z)); f3 = np.dstack([np.asarray(Image.fromarray((F2[..., c]).astype('float32')).resize(sz, Image.BOX).resize((s.w, s.h), Image.BILINEAR)) for c in range(3)]); w3 = np.asarray(Image.fromarray(W2[..., 0].astype('float32')).resize(sz, Image.BOX).resize((s.w, s.h), Image.BILINEAR))[..., None]; use = (wa == 0) & (w3 > .02); acc = np.where(use, f3 / np.maximum(w3, .02), acc); wa = np.where(use, 1, wa)
        rgb = np.where(A > .3, rgb, acc); return Image.fromarray(np.uint8(np.clip(np.dstack([rgb, np.clip(A * 1.25, 0, 1) * 255]), 0, 255)))
BARK, GREY = (.17, .11, .07), (.2, .165, .13)
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def spruce(snow):
    p = Plant(.23, 512, 1024); p.wood((0, 0, 0), (0, .98, 0), .012, .001, BARK); P, D, Z, C = [], [], [], []
    for y in np.linspace(.07, .985, 74):
        r = (.205 * (1 - y) ** .82 + .006) * (.84 + .3 * R.random()); n = 7 + int(6 * (1 - y))
        for j in range(n):
            a = R.random() * 6.283; l = r * (.72 + .38 * R.random()); k = max(3, int(l * 95)); t = np.linspace(.08, 1, k); dx, dz = math.cos(a), math.sin(a); drop = -.34 * t * l + .16 * t ** 3 * l; B = np.stack([dx * t * l, y + drop, dz * t * l], 1); p.wood((0, y, 0), B[k // 2], .0022, .001, BARK)
            for side in range(9):
                o = R.standard_normal((k, 3)) * [.006, .004, .006]; tw = (1.05 - t)[:, None] * l * .34 * (R.random((k, 1)) - .5) * 2; Q = B + o + tw * np.array([-dz, 0, dx]); Q[:, 1] -= R.random(k) * .013; P.append(Q); D.append(unit(np.stack([dx + R.normal(0, .5, k), -.45 + R.normal(0, .3, k), dz + R.normal(0, .5, k)], 1))); Z.append(.0085 + .005 * R.random(k)); c = np.array([.045, .085, .036]) * (.65 + .7 * R.random((k, 1))) * (1 + .5 * (t[:, None] > .82))
                if snow and side < 5: c = np.where(R.random((k, 1)) < .8, np.array([.74, .79, .88]) * (.75 + .3 * R.random((k, 1))), c); Q[:, 1] += .005
                C.append(c)
    p.leaves(np.vstack(P), np.vstack(D), np.hstack(Z), .2 if not snow else .3, np.vstack(C)); return p.draw(1.5, .42)
def limbs(p, a, dr, l, r, lv, col, ends, split=(2, 4), up=.12, spread=.62, shrink=.74):
    b = a + dr * l; mid = (a + b) / 2 + R.normal(0, l * .05, 3); p.wood(a, mid, r, r * .85, col); p.wood(mid, b, r * .85, r * .7, col)
    if lv <= 0 or l < .03: ends.append((b, dr)); return
    if lv <= 2: ends.append((b, dr))
    for _ in range(R.integers(*split)): limbs(p, b, unit(dr + R.normal(0, spread, 3) + np.array([0, up, 0])), l * shrink * (.8 + .35 * R.random()), r * .62, lv - 1, col, ends, split, up, spread, shrink)
def broad():
    p = Plant(.4, 512, 1024); E = []; p.wood((0, 0, 0), (.006, .2, 0), .024, .017, GREY); top = np.array([.006, .2, 0])
    for k in range(12): a = k * 2.4; limbs(p, top + [0, .035 * (k % 4), 0], unit(np.array([math.cos(a) * .9, .4 + .3 * (k % 3), math.sin(a) * .9])), .155, .0095, 3, GREY, E, spread=.5)
    limbs(p, top, np.array([0, 1., 0]), .24, .014, 4, GREY, E, spread=.4); P, D, Z, C = [], [], [], []
    for b, dr in E:
        q = (b - [0, .57, 0]) / [.33, .37, .33]; l = np.linalg.norm(q); b = b if l < 1 else [0, .57, 0] + q / l * [.33, .37, .33]; n = 60; o = unit(R.standard_normal((n, 3))) * (R.random((n, 1)) ** .45) * [.062, .043, .062] * (.7 + .5 * R.random()); P.append(b + o); D.append(unit(R.standard_normal((n, 3)) + [0, -.5, 0])); Z.append(.0062 + .0045 * R.random(n)); v = .75 + .5 * R.random(); C.append(np.array([.092, .135, .034]) * v * (.7 + .6 * R.random((n, 1))) * np.array([1 + .25 * R.random(), 1, 1]))
    for k in range(120):      # the crown: clumps spread evenly over a dome, a few of them inside it
        t = (k + .5) / 120; a = k * 2.39996; y = 1 - 1.72 * t; r = math.sqrt(max(0, 1 - y * y)); f = (.98 if k % 4 else .6) * (.84 + .2 * R.random()); b = np.array([math.cos(a) * r * .31 * f, .6 + y * .31 * f, math.sin(a) * r * .31 * f]); n = 270
        o = unit(R.standard_normal((n, 3))) * (R.random((n, 1)) ** .45) * [.066, .046, .066] * (.7 + .55 * R.random()); P.append(b + o); D.append(unit(R.standard_normal((n, 3)) + [0, -.5, 0])); Z.append(.0062 + .0045 * R.random(n)); C.append(np.array([.085, .13, .034]) * (.75 + .5 * R.random()) * (.7 + .6 * R.random((n, 1))) * np.array([1 + .25 * R.random(), 1, 1]))
    P = np.vstack(P); k = (P[:, 1] < .985) & (np.abs(P[:, 0]) < .392); p.leaves(P[k], np.vstack(D)[k], np.hstack(Z)[k], .5, np.vstack(C)[k]); return p.draw(1.1, .42)
def pine():
    p = Plant(.25, 512, 1024); red = (.26, .13, .07); lean = lambda y: .02 * math.sin(y * 4); P, D, Z, C = [], [], [], []
    for k in range(24): y0, y1 = k / 25, (k + 1) / 25; p.wood((lean(y0), y0, 0), (lean(y1), y1, 0), .0155 * (1 - y0 * .75), .0155 * (1 - y1 * .75), BARK if y0 < .35 else red)
    for k in range(40):
        y = .45 + .44 * R.random() ** .85; a = R.random() * 6.283; r = (.2 * math.sin(math.pi * min(1, (y - .4) / .66)) + .02) * (.55 + .5 * R.random()); o = np.array([lean(y), y, 0]); b = o + [math.cos(a) * r, r * .3 + .01, math.sin(a) * r]; p.wood(o, b, .0045, .002, red)
        for j in range(5):
            c = b + R.normal(0, 1, 3) * [.026, .012, .026] - (b - o) * R.random() * .45
            for _ in range(13): m = c + R.normal(0, 1, 3) * [.017, .0085, .017]; n = 26; dr = unit(R.standard_normal((n, 3)) + [0, .75, 0]); P.append(m + dr * .008); D.append(dr); Z.append(.0088 + .003 * R.random(n)); C.append(np.array([.058, .098, .042]) * (.6 + .75 * R.random((n, 1))))
    P = np.vstack(P); k = (P[:, 1] < .99) & (np.abs(P[:, 0]) < .245); p.leaves(P[k], np.vstack(D)[k], np.hstack(Z)[k], .11, np.vstack(C)[k]); return p.draw(2.2, .42)
def trees():
    o = Image.new('RGBA', (2048, 1024), (40, 48, 26, 0))
    for k, t in enumerate([spruce(False), pine(), broad(), spruce(True)]): o.paste(t, (k * 512, 0))
    o.save(os.path.join(OUT, 'land-trees.webp'), quality=80, alpha_quality=88, method=6, exact=True)
def bush(dry):
    p = Plant(.5, 512, 512); E = []; col = (.3, .22, .13) if dry else GREY
    for k in range(17 if dry else 13): a = R.random() * 6.283; limbs(p, np.array([math.cos(a) * .05, 0, math.sin(a) * .05]), unit(np.array([math.cos(a) * (.3 + .8 * R.random()), .75, math.sin(a) * (.3 + .8 * R.random())])), .24, .0062, 3 if dry else 2, col, E, spread=.5, shrink=.72)
    P, D, Z, C = [], [], [], []
    for b, dr in E:
        n = 9 if dry else 110; b = np.clip(b, [-.37, .05, -.37], [.37, .86, .37]) + R.normal(0, .02, 3); P.append(b + unit(R.standard_normal((n, 3))) * R.random((n, 1)) ** .5 * (.05 if dry else .105)); D.append(unit(R.standard_normal((n, 3)))); Z.append((.011 if dry else .0165) * (.7 + .6 * R.random(n))); C.append(np.array([.3, .26, .13] if dry else [.082, .125, .036]) * (.65 + .7 * R.random((n, 1))))
    P = np.vstack(P); k = (P[:, 1] > .005) & (P[:, 1] < .97) & (np.abs(P[:, 0]) < .485); p.leaves(P[k], np.vstack(D)[k], np.hstack(Z)[k], .48, np.vstack(C)[k]); return p.draw(.34, .42)
def clump():
    """Grass, seen from the side: blades that bend, dark at the foot and light at the tip, some with a seed head."""
    S2 = 3; w, h = 1024, 512; im = Image.new('RGBA', (w * S2, h * S2)); d = ImageDraw.Draw(im); B = []
    for k in range(560): B.append((R.random(), float(np.clip(R.normal(0, .42), -.97, .97))))
    tufts = [(R.uniform(-.9, .9), R.uniform(.35, 1.)) for _ in range(13)]
    for z, u in sorted(B):
        c, big = min(tufts, key=lambda t: abs(t[0] - u)); x0 = w / 2 + (u * .8 + (c - u) * .25) * w * .5; tall = max(.12, (1 - abs(u) ** 1.6 * .8) * big) * h * (.34 + .62 * R.random() ** 1.4); bend = (R.random() - .5) * 1.5 + (u - c) * 1.6; wd = 1.7 + 2.1 * R.random(); green = R.random() < .78; c0 = np.array([.13, .185, .05] if green else [.34, .28, .12]) * (.55 + .5 * z) * (.75 + .5 * R.random()); L1, R1, pts = [], [], 9
        for q in range(pts + 1): t = q / pts; x = x0 + bend * t * t * tall * .75; y = h - t * tall * (1 - .18 * abs(bend) * t); e = wd * (1 - t ** 1.7) + .35; L1.append((x - e, y)); R1.append((x + e, y))
        for q in range(pts): t = q / pts; c = tuple(int(v) for v in srgb(c0 * (.5 + .8 * t ** .8) * np.array([1 + .25 * t, 1, 1]))) + (255,); d.polygon([tuple(v * S2 for v in p) for p in (L1[q], L1[q + 1], R1[q + 1], R1[q])], fill=c)
        if R.random() < .05:
            x, y = L1[-1]
            for q in range(9): d.ellipse([(x - 2.6 + R.normal(0, 1.4)) * S2, (y + q * 4 - 4) * S2, (x + 2.6) * S2, (y + q * 4 + 2) * S2], fill=(168, 146, 92, 255))
    a = np.asarray(im).astype(float); al = a[..., 3:] / 255; o = np.asarray(Image.fromarray(np.uint8(np.dstack([a[..., :3] * al, a[..., 3:]]))).resize((w, h), Image.BOX)).astype(float); A = o[..., 3:] / 255; rgb = np.where(A > .02, o[..., :3] / np.maximum(A, .02), [74, 84, 38]); return Image.fromarray(np.uint8(np.clip(np.dstack([rgb, np.clip(A * 1.3, 0, 1) * 255]), 0, 255)))
def plants():
    o = Image.new('RGBA', (2048, 512), (74, 84, 38, 0)); o.paste(bush(False), (0, 0)); o.paste(bush(True), (512, 0)); o.paste(clump(), (1024, 0)); o.save(os.path.join(OUT, 'land-plants.webp'), quality=78, alpha_quality=85, method=6, exact=True)
if __name__ == '__main__':
    for what in sys.argv[1:] or ['ground', 'trees', 'plants']: globals()[what]()
