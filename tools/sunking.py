"""python3 tools/sunking.py <work folder>   then   node tools/armour.mjs <work folder>

The Sun King's armour, plate by plate. The body under it is the one tools/armour.py makes from his picture; every plate is a piece of
that body's surface, lifted off it, with a rolled rim, so it moves with the bones under it. What is engraved on the plates is drawn
here as a map of heights, and the colours come from those heights: dark in the grooves, pale on the edges."""
import sys, os, json
import numpy as np, cv2
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates, distance_transform_edt
import armour as AR
from armour import Mesh, sm, pi, OUT
I = np.interp; A = 2048; B0 = 42; rng = np.random.RandomState(5)

# ------------------------------------------------------------------ the engraving
HT = np.zeros((A, A), np.float32); KIND = np.zeros((A, A), np.uint8)             # heights; 0 gold, 1 dark mail, 2 cloth, 3 violet stone, 4 red stone
TILE = dict(chest=(0, 0, 512, 512), scale=(512, 0, 512, 512), wing=(1024, 0, 512, 512), cap=(1536, 0, 512, 512), tabard=(0, 512, 256, 512), leaf=(256, 512, 256, 512), bracer=(512, 512, 512, 512), thigh=(1024, 512, 512, 512), knee=(1536, 512, 256, 256),
            violet=(1792, 512, 128, 128), red=(1920, 512, 128, 128), plain=(1792, 640, 256, 128), belt=(1536, 768, 512, 256), greave=(0, 1024, 512, 512), mail=(512, 1024, 512, 512), boot=(0, 1536, 512, 512), collar=(512, 1536, 512, 512), cape=(1024, 1024, 1024, 1024))
def tile(n):
    x, y, w, h = TILE[n]; v, u = np.mgrid[0:h, 0:w].astype(np.float32); return (u + .5) / w, (v + .5) / h, w, h
class Pen:
    """Draws lines and leaves in a tile, twice as large, and gives back how far inside a line every point is, as a rounded height."""
    def __init__(s, w, h): s.w, s.h = w, h; s.m = np.zeros((h * 2, w * 2), np.uint8)
    def line(s, p, a, b=None):
        p = np.asarray(p, float) * [s.w * 2, s.h * 2]; b = a if b is None else b; n = len(p)
        for i in range(n - 1): cv2.line(s.m, tuple(np.int32(p[i] * 8)), tuple(np.int32(p[i + 1] * 8)), 255, max(1, int(round(2 * (a + (b - a) * i / n)))), cv2.LINE_AA, 3)
    def leaf(s, p, ang, l, w):
        p = np.asarray(p, float) * [s.w * 2, s.h * 2]; t = np.linspace(0, 1, 14); r = np.sin(t ** .7 * pi) * w * 2; x = t * l * 2; c, q = np.cos(ang), np.sin(ang); L = np.r_[np.c_[x, r], np.c_[x[::-1], -r[::-1]]]; bend = (L[:, 0] / (l * 2)) ** 2 * w * 1.5
        L[:, 1] += bend; cv2.fillPoly(s.m, [np.int32((p + np.c_[L[:, 0] * c - L[:, 1] * q, L[:, 0] * q + L[:, 1] * c]) * 8)], 255, cv2.LINE_AA, 3)
    def curl(s, p, ang, r, way, a=3.2):
        """A spiral that starts at p going towards ang, with leaves on its back."""
        t = np.linspace(0, 1, 40); th = t * 1.55 * 2 * pi; R = r * (1 - t) ** .8 + r * .10; c0 = np.array([np.cos(ang + way * pi / 2), np.sin(ang + way * pi / 2)]) * r; an = ang - way * pi / 2 + way * th; q = np.c_[c0[0] + np.cos(an) * R, c0[1] + np.sin(an) * R] / [s.w, s.h] + np.asarray(p); s.line(q, a, a * .45); cv2.circle(s.m, tuple(np.int32(q[-1] * [s.w * 2, s.h * 2])), int(a * 2.4), 255, -1, cv2.LINE_AA)
        for k in (6, 13): s.leaf(q[k], an[k] + way * .75, r * .62, r * .15)
    def vine(s, pts, size, n, a=3.2):
        """A stem along pts with spirals to both sides in turn."""
        pts = np.asarray(pts, float); t = np.linspace(0, len(pts) - 1, 60); q = np.c_[I(t, range(len(pts)), pts[:, 0]), I(t, range(len(pts)), pts[:, 1])]; q = gaussian_filter1d(q, 4, axis=0, mode='nearest'); s.line(q, a, a * .7)
        for k in range(n): i = int((k + .35) / n * 58); d = (q[i + 1] - q[i]) * [s.w, s.h]; s.curl(q[i], np.arctan2(d[1], d[0]), size * (1 - .25 * k / n), 1 if k % 2 else -1, a)
    def get(s, r=5.): d = distance_transform_edt(s.m > 100) / 2; d = np.clip(d / r, 0, 1); d = np.sqrt(np.clip(1 - (1 - d) ** 2, 0, 1)); return cv2.resize(d.astype(np.float32), (s.w, s.h), interpolation=cv2.INTER_AREA)
def border(u, v, w, h, px=22, sides='lrtb'):
    """0 inside; a rounded band along the edges, with a groove beside it."""
    d = np.full(u.shape, 1e3, np.float32)
    for c, q in (('l', u * w), ('r', (1 - u) * w), ('t', v * h), ('b', (1 - v) * h)):
        if c in sides: d = np.minimum(d, q)
    return d, np.where(d < px, .9 + .3 * np.sqrt(np.clip(1 - ((d - px * .45) / (px * .6)) ** 2, 0, 1)), 0) - .5 * np.exp(-((d - px - 3) / 3.) ** 2)
def put(n, H, k=0): x, y, w, h = TILE[n]; HT[y:y + h, x:x + w] = H; KIND[y:y + h, x:x + w] = k
def framed(n, inner, px=22, sides='lrtb'): u, v, w, h = tile(n); d, b = border(u, v, w, h, px, sides); put(n, np.where(d < px, b, inner * sm(px, px + 7, d) + b))
def feathers(u, v, nu, nv, sweep=0.):
    """Rows of feathers, each over the next, with a quill and barbs."""
    best = np.zeros(u.shape, np.float32); out = np.zeros(u.shape, np.float32)
    for off in (1, 0):
        y = v * nv + off; j = np.floor(y); f = y - j; j = j - off; f = f + off; x = (u + sweep * v) * nu + (j % 2) * .5; q = x - np.floor(x) - .5; wd = .52 * np.sqrt(np.clip(1 - np.clip((f - .75) / 1.0, 0, 1) ** 2.2, 0, 1)); inn = (np.abs(q) < wd) & (f < 1.75); e = np.clip((wd - np.abs(q)) / .10, 0, 1); hgt = .25 + .75 * np.sqrt(e) * (1 - .30 * f / 1.75) + .16 * np.exp(-(q / .035) ** 2) + .10 * np.sin((f * 9 + np.abs(q) * 9) * 2 * pi) * e * (np.abs(q) > .05); out = np.where(inn, hgt + (1 - off) * 0, out)
    return out
def drawings():
    u, v, w, h = tile('chest'); P = Pen(w, h)                                      # u 1: the middle of the chest
    P.vine([[.90, .30], [.70, .26], [.45, .24], [.22, .34], [.12, .55]], 58, 6); P.vine([[.92, .86], [.74, .80], [.50, .84], [.26, .78], [.12, .86]], 42, 6, 2.8); an = np.arctan2(v - .42, u - 1.02); rr = np.hypot(u - 1.02, v - .42); ray = np.clip(np.cos(an * 26) * 1.6, -1, 1) * sm(.06, .16, rr) * sm(.60, .30, rr) * .35; framed('chest', .75 * P.get() + ray * (1 - P.get()) + .25 * sm(.05, 0, np.abs(rr - .13)), 22, 'ltb')
    u, v, w, h = tile('scale'); framed('scale', feathers(u, v, 8, 7), 16, 'tb')
    u, v, w, h = tile('wing'); s = np.sin((u + .16 * v ** 2) * 9 * 2 * pi); rid = np.sign(s) * np.abs(s) ** .6 * .35 + .30 * ((u + .16 * v ** 2) * 9 % 1); P = Pen(w, h); [P.curl([.10 + .2 * k, .30], .5, 26, 1 if k % 2 else -1, 3) for k in range(5)]; g = P.get(); framed('wing', np.where(v > .42, rid * sm(.42, .52, v) + .35, .1) + .8 * g * (v < .5) + .5 * np.exp(-((v - .44) / .02) ** 2), 20, 'tb')
    u, v, w, h = tile('cap'); P = Pen(w, h); P.vine([[.5, .95], [.30, .75], [.24, .45], [.40, .18]], 62, 5); P.vine([[.5, .95], [.70, .75], [.76, .45], [.60, .18]], 62, 5); framed('cap', .85 * P.get() + .15 * np.cos(np.hypot(u - .5, v - .5) * 60), 22, 'b')
    u, v, w, h = tile('tabard'); H = (v * 17 - (1 - u) * 2.6) % 1; q = .35 + .55 * np.minimum(H / .75, 1) * (H < .86) + .10 * np.sin(u * 90); q += .9 * np.exp(-((1 - u) / .035) ** 2); bead = np.clip(1 - (((u * w - 40) / 9) ** 2 + (((v * 26) % 1 - .5) * h / 26 / 9) ** 2), 0, 1) ** .5; framed('tabard', np.where(u * w < 54, .2 + bead, q) - .5 * np.exp(-((u * w - 55) / 3) ** 2), 18, 'lb')
    u, v, w, h = tile('leaf'); P = Pen(w, h); P.line([[.99, .03], [.99, .97]], 6, 3); [P.line(np.c_[1 - np.linspace(0, .75, 12), y0 + .16 * np.linspace(0, 1, 12) ** 1.6], 3.4, 1.4) for y0 in np.linspace(.08, .80, 8)]; [P.curl([.58, y0], 2.6, 20, -1, 2.4) for y0 in (.22, .42, .62)]; framed('leaf', .8 * P.get(4), 18, 'ltb')
    u, v, w, h = tile('bracer'); P = Pen(w, h); P.vine([[.94, .10], [.70, .22], [.62, .50], [.72, .80], [.90, .94]], 50, 6); P.vine([[.30, .08], [.18, .35], [.24, .65], [.14, .92]], 38, 6, 2.6); d = np.abs(u - 1); framed('bracer', .8 * P.get() + .9 * np.exp(-(d / .03) ** 2) + .35 * np.exp(-((u - .42) / .012) ** 2), 24, 'tb')
    u, v, w, h = tile('thigh'); P = Pen(w, h); P.vine([[.92, .92], [.70, .70], [.74, .40], [.52, .16]], 62, 6); P.vine([[.40, .95], [.26, .66], [.34, .36], [.20, .10]], 48, 6); framed('thigh', .75 * P.get() + .3 * np.exp(-(((u + .35 * v) % .5 - .25) / .012) ** 2), 22, 'tblr')
    u, v, w, h = tile('knee'); r = np.hypot(u - .5, v - .5); an = np.arctan2(v - .5, u - .5); framed('knee', .5 * np.clip(np.cos(an * 12) * 1.5, -1, 1) * sm(.14, .2, r) + .6 * sm(.02, 0, np.abs(r - .15)), 14)
    u, v, w, h = tile('belt'); x = (u * 8) % 1; stud = np.sqrt(np.clip(1 - (((x - .5) * w / 8 / 20) ** 2 + ((v - .5) * h / 34) ** 2), 0, 1)); framed('belt', .2 + .9 * stud + .5 * np.exp(-((x - .02) / .04) ** 2) + .3 * np.exp(-((v - .5) * 1.0 / .02) ** 2) * (stud == 0), 30, 'tb')
    u, v, w, h = tile('greave'); P = Pen(w, h); P.vine([[.92, .16], [.68, .30], [.72, .58], [.90, .92]], 52, 6); framed('greave', .75 * P.get() + 1.0 * np.exp(-(np.abs(u - 1) / .035) ** 2) + .5 * np.exp(-((u - .34) / .015) ** 2) + (.25 * np.sin(v * 60) * (u < .32)), 24, 'tb')
    u, v, w, h = tile('mail'); x, y = u * 34, v * 34; y2 = y + .5 * (np.floor(x) % 2); q = np.hypot((x % 1) - .5, (y2 % 1) - .5); put('mail', .7 * np.exp(-((q - .36) / .10) ** 2), 1)
    u, v, w, h = tile('boot'); y = v * 7; put('boot', .25 + .75 * (y % 1) ** .7 * ((y % 1) < .92) + .0 * u)
    u, v, w, h = tile('collar'); P = Pen(w, h); P.vine([[.98, .62], [.75, .48], [.5, .62], [.25, .48], [.02, .62]], 46, 7); framed('collar', .8 * P.get(), 30, 'tb')
    put('plain', tile('plain')[0] * 0 + .8); u, v, w, h = tile('violet'); r = np.maximum(np.abs(u - .5) + np.abs(v - .5), np.maximum(np.abs(u - .5), np.abs(v - .5)) * 1.3); g = np.clip((.62 - r) * 3, .2, 1.1); put('violet', g, 3); put('red', g, 4)
    # the cape: heavy cloth with a woven border and a sun
    u, v, w, h = tile('cape'); P = Pen(w, h)
    for s in (0, 1): x = lambda a: (1 - a) if s else a; P.vine([[x(.075), .02], [x(.095), .25], [x(.07), .5], [x(.095), .75], [x(.075), .97]], 38, 17, 3.2)
    P.vine([[.10, .885], [.30, .865], [.50, .885], [.70, .865], [.90, .885]], 38, 17, 3.2); X_, Y_ = (u - .5) * .335, (v - .34) * .80; c = np.hypot(X_, Y_); an = np.arctan2(Y_, X_) + pi / 2; q = np.abs(((an * 16 / (2 * pi)) % 1) - .5) * 2; long = (np.floor(an * 16 / (2 * pi) + .5) % 2) == 0
    q = np.abs(((an * 16 / (2 * pi) + .5) % 1) - .5) * 2; ray = c < .046 + np.where(long, .070, .042) * (1 - q) ** 1.15; ring_ = np.abs(c - .040) < .0032; face = c < .030; G = P.get(5) * .9; G = np.maximum(G, gaussian_filter(((ray & (c > .047)) | ring_ | face).astype(np.float32), 1.3) * .95)
    G -= .55 * np.clip(np.cos(an * 8) * 1.5, 0, 1) * (c < .026) * (c > .009) + .4 * np.exp(-(q * c / .0016) ** 2) * ray * (c > .050) * long
    db = np.minimum(np.minimum(u, 1 - u) * w, np.abs(v - .82) * h * 9); line = np.exp(-((np.minimum(u, 1 - u) * w - 150) / 5) ** 2) * (v < .82) + np.exp(-(((v - .82) * h) / 5) ** 2) * (np.abs(u - .5) < .355); G = np.maximum(G, line * .9); put('cape', G + .05 * np.sin(u * w * 1.6) * np.sin(v * h * 1.6), 2)
drawings()

# ------------------------------------------------------------------ the surfaces the plates are cut from
class Base:
    def __init__(s, P, W, rows): s.P, s.W, s.rows = P, W, np.asarray(rows, float); K = P.shape[1]; s.K = K; a, b = np.gradient(P, axis=0), np.gradient(np.concatenate([P[:, -2:-1], P, P[:, 1:2]], 1), axis=1)[:, 1:-1]; n = np.cross(a, b); c = P - P[:, :-1].mean(1, keepdims=True); n *= np.sign((n * c).sum()); n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9); s.N = n
    def at(s, r, ph):
        i = I(r, s.rows, np.arange(len(s.rows))); k = (ph % (2 * pi)) / (2 * pi) * (s.K - 1); g = lambda M: np.stack([map_coordinates(M[..., c], [i, k], order=1, mode='nearest') for c in range(M.shape[2])], -1); n = g(s.N); return g(s.P), n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9), g(s.W)
def dense(j, w): W = np.zeros((*j.shape[:2], B0)); [np.put_along_axis(W, j[..., k:k + 1], np.take_along_axis(W, j[..., k:k + 1], -1) + w[..., k:k + 1], -1) for k in range(4)]; return W
def top4(W): o = np.argsort(-W, -1)[..., :4]; w = np.take_along_axis(W, o, -1); return o, w / np.maximum(w.sum(-1, keepdims=True), 1e-9)
M0 = AR.make(5, body=True); out = Mesh()
def grab(k, K, rows, s=2.2): P = M0.p[k].reshape(-1, K, 3); P = gaussian_filter1d(P, s, axis=0, mode='nearest'); return Base(P, dense(M0.j[k].reshape(-1, K, 4), M0.w[k].reshape(-1, K, 4)), rows if rows is not None else np.arange(len(P)))
sizes = [len(p) for p in M0.p]
arms = [k for k, n in enumerate(sizes) if n == 61 * 27]; torso = grab(0, 41, np.arange(27, 207, 3.)); ARM = [grab(k, 27, np.arange(27, 178, 2.5)) for k in arms]
legs = [k for k, n in enumerate(sizes) if n == 55 * 29]; LEG = [grab(k, 29, np.arange(186, 349, 3.)) for k in legs]; boots = [k + 1 for k in legs]; sk = [k for k, n in enumerate(sizes) if k > boots[-1] and n % 57 == 0][0]; SKIRT = grab(sk, 57, 148 + 4. * np.arange(sizes[sk] // 57), 1.)
F = pi / 2; OUTSIDE = [0, pi]                                                     # the front of every ring; the outer side of the left and of the right limb
way = lambda k: 1 if k == 0 else -1                                               # from the outer side to the front

# ------------------------------------------------------------------ how a plate is made
def uvt(n, u, v): x, y, w, h = TILE[n]; return np.stack([(x + 1.5 + np.clip(u, 0, 1) * (w - 3)) / A, (y + 1.5 + np.clip(v, 0, 1) * (h - 3)) / A], -1)
DIN, HIN = np.array([.008, 0, .0030, .0078]), np.array([-.0050, .0012, .0042, 0])      # the rim: how far in from the edge, how high
def plate(base, r0, r1, p0, p1, off, tl, nu=20, nv=10, rim=1., mir=True, ring=False, vs=(0, 1), W=None, turn=0):
    """A piece of a surface between the rows r0(u) and r1(u) and the angles p0(v) and p1(v), off(u, v) above it. ring: it goes all the way round."""
    fn = lambda q: q if callable(q) else (lambda t: np.full(np.shape(t), float(q))); r0, r1, p0, p1, off_ = map(fn, (r0, r1, p0, p1, 0)); off = off if callable(off) else (lambda u, v, q=off: np.full(u.shape, float(q)))
    def surf(u, v): r = r0(u) + (r1(u) - r0(u)) * v; ph = p0(v) + (p1(v) - p0(v)) * u; p, n, w = base.at(r, ph); return p + n * off(u, v)[..., None], n, w
    ln = np.linspace(0, 1, 30); Lv = np.linalg.norm(np.diff(surf(np.full(30, .5), ln)[0], axis=0), axis=1).sum(); Lu = np.linalg.norm(np.diff(surf(ln, np.full(30, .5))[0], axis=0), axis=1).sum()
    def axis(n, L, edge):
        d = np.minimum(DIN * rim / L, .2); t = np.linspace(d[-1], 1 - d[-1], n) if edge else np.linspace(0, 1, n); return (np.r_[d[:3], t, 1 - d[:3][::-1]], np.r_[0:3, np.full(n, 3), 2:-1:-1]) if edge else (t, np.full(n, 3))
    nu, nv = max(5, int(nu * .72)) | 1, max(3, int(nv * .62)); U, iu = axis(nu, Lu, not ring); V, iv = axis(nv, Lv, True); u, v = np.meshgrid(U, V); k = np.minimum(iu[None], iv[:, None]); p, n, w = surf(u, v); p = p + n * (HIN[k] * rim)[..., None]
    if W is not None: w = np.zeros_like(w); [w.__setitem__((..., b), q) for b, q in W.items()]
    uu = 1 - np.abs(2 * u - 1) if mir else u; j, ww = top4(w); vv = vs[0] + (vs[1] - vs[0]) * v; out.grid(p, uvt(tl, vv, uu) if turn else uvt(tl, uu, vv), j, ww); return p
def solid(p, tl, W, u=None, v=None):
    R, K = p.shape[:2]; w = np.zeros((R, K, B0)); [w.__setitem__((..., b), q) for b, q in W.items()]; j, ww = top4(w); u = np.broadcast_to(np.linspace(0, 1, K)[None] if u is None else u, (R, K)); v = np.broadcast_to(np.linspace(0, 1, R)[:, None] if v is None else v, (R, K)); out.grid(p, uvt(tl, u, v), j, ww)
unit = lambda a: np.asarray(a, float) / np.linalg.norm(a)
def horn(p, d, e, L, w, th, bend, W, n=7, K=9):
    """A blade: from p towards d, as wide as w along e, bent by `bend`, with a ridge down its middle."""
    p, d, e, bend = np.asarray(p, float), unit(d), unit(e), np.asarray(bend, float); e = unit(e - d * (e @ d)); f = np.cross(d, e); t = np.linspace(0, 1, n)[:, None]; a = np.linspace(0, 2 * pi, K)[None]; s_ = (1 - t ** 1.25) * (1 + .22 * np.sin(np.minimum(t * 2.2, 1) * pi)) + .004; c, q = np.cos(a), np.sin(a); q = np.sign(q) * np.abs(q) ** 1.5
    solid(p + d * (L * t)[..., None] + bend * (L * t ** 2)[..., None] + e * (c * s_ * w)[..., None] + f * (q * s_ * th)[..., None], 'plain', W)
def gem(p, n, r, W, tl):
    n = unit(n); e2 = unit(np.array([0, 1., 0]) - n * n[1]); e1 = np.cross(e2, n); a = np.linspace(0, 2 * pi, 17)[None]
    def disc(rr, hh, tile_, sq): rr, hh = np.array(rr)[:, None], np.array(hh)[:, None]; m = 1 / (np.abs(np.cos(a)) ** sq + np.abs(np.sin(a)) ** sq) ** (1 / sq); x, y = np.cos(a) * m * rr, np.sin(a) * m * rr * 1.45; solid(p + (x * r)[..., None] * e1 + (y * r)[..., None] * e2 + (hh * r)[..., None] * n, tile_, W, .5 + x * .42, .5 - y / 1.45 * .42)
    disc([1.75, 1.7, 1.5, 1.2, 1.05, 1.0], [-.5, .25, .52, .52, .3, .1], 'plain', 1.25); disc([1.05, 1.0, .72, .02], [.1, .42, .85, .95], tl, 1.25)

# ------------------------------------------------------------------ under the armour: mail; the boots
def under(b, lo, hi, nu, nv): m = np.flatnonzero((b.rows >= lo) & (b.rows <= hi))[::2]; P = (b.P[m] - b.N[m] * .002)[:, ::2]; j, w = top4(b.W[m][:, ::2]); R, K = P.shape[:2]; u, v = np.meshgrid(np.abs(np.linspace(-1, 1, K)) * nu, np.abs(((np.linspace(0, 1, R) * nv) % 2) - 1)); out.grid(P, uvt('mail', u, v), j, w)
under(torso, 27, 207, .9, 1); [under(a, 27, 178, .5, 2) for a in ARM]; [under(l, 186, 349, .5, 2) for l in LEG]
for k in boots: P = M0.p[k].reshape(19, 21, 3); u, v = np.meshgrid(np.linspace(0, 1, 21), np.linspace(0, 1, 19)); out.grid(P, uvt('boot', u, v), M0.j[k].reshape(19, 21, 4), M0.w[k].reshape(19, 21, 4))

# ------------------------------------------------------------------ the body
S1 = lambda u: np.abs(2 * u - 1); bell = lambda x, w: np.exp(-(x / w) ** 2)
for k in (3, 2, 1, 0): plate(torso, lambda u, k=k: 93 + 14 * k + 0 * u, lambda u, k=k: 112 + 14 * k + 9 * bell((u - .5) * 2 * pi, .45), F - pi, F + pi, lambda u, v, k=k: .0035 + .0022 * (3 - k) + .003 * v ** 2, 'scale', 57, 6, .55, ring=True, vs=(k * .22, k * .22 + .34))
def chest(u, v): x = (u - .5) * 3.1; r = 36 + 68 * v; return .0105 + .017 * bell(np.abs(x) - .60, .40) * bell(r - 74, 21) + .007 * bell(x, .055) + .004 * v ** 3
plate(torso, lambda u: 34 + 7 * np.cos((u - .5) * 3.1) ** 2, lambda u: 95 + 14 * S1(u) ** 1.3, lambda v: F - (1.22 + .40 * v), lambda v: F + (1.22 + .40 * v), chest, 'chest', 41, 24)
plate(torso, lambda u: 33 + 0 * u, lambda u: 108 - 8 * S1(u), lambda v: -F - (1.22 + .36 * v), lambda v: -F + (1.22 + .36 * v), lambda u, v: .009 + .004 * bell((u - .5) * 3, .06) + .003 * v ** 3, 'scale', 31, 20, vs=(0, 1))
belt = lambda d, h: (lambda u: 146 + h + d * bell((u - .5) * 2 * pi, .42))
plate(torso, belt(6, 0), belt(13, 14), F - pi, F + pi, .0135, 'belt', 61, 6, .8, ring=True)
def spot(b, r, ph, off): p, n, w = b.at(np.array([r]), np.array([ph])); return p[0] + n[0] * off, n[0], {k: float(q) for k, q in enumerate(w[0]) if q > .01}
for r, off, size, tl in ((60, .021, .0085, 'violet'), (90, .020, .0070, 'violet'), (158, .019, .0095, 'red')): p, n, w = spot(torso, r, F, off); gem(p, n, size, w, tl)
# the collar
K = 49; ph = np.linspace(0, 2 * pi, K); c, s_ = np.cos(ph), np.sin(ph); fr = np.clip(s_, 0, 1); prof = np.array([[.062, 0], [.0535, .25], [.0545, .55], [.0600, .90], [.0625, .97], [.0615, 1.03], [.0590, 1.0], [.0560, .85], [.0520, .45], [.0500, .1]]); P = np.zeros((10, K, 3))
for q, (w, y) in enumerate(prof): P[q, :, 0] = .084 + s_ * w * np.where(s_ > 0, 1.36, 1.04); P[q, :, 2] = c * w; P[q, :, 1] = .322 + y * (.064 - .024 * fr ** 2 + .004 * np.abs(c)) - .006 * fr
solid(P, 'collar', {3: .75, 4: .25}, 1 - np.abs(2 * ((ph / (2 * pi) + .25) % 1) - 1)[None], np.array([1, .75, .5, .12, .04, .02, .04, .1, .5, .9])[:, None])

# ------------------------------------------------------------------ the shoulders, on a globe of their own
def globe(k): z = [1, -1][k]; t = np.radians(np.linspace(1, 150, 40)); a = np.linspace(0, 2 * pi, 49); P = np.stack([.086 + .080 * np.outer(np.sin(t), np.sin(a)), .300 + .070 * np.broadcast_to(np.cos(t)[:, None], (40, 49)), z * .143 + .074 * np.outer(np.sin(t), np.cos(a))], -1); return Base(P, np.zeros((40, 49, B0)), np.degrees(t))
for k in (0, 1):
    g, z, o0, wy = globe(k), [1, -1][k], OUTSIDE[k], way(k); U_, F_, B_, H_ = ((20, 21, 22, 19), (7, 8, 9, 6))[k]; arm, leg = ARM[k], LEG[k]; T, Sh, Ft = ((36, 37, 38), (32, 33, 34))[k]; X = lambda x: o0 + wy * x
    pts = lambda u, n: np.abs((u * n) % 1 * 2 - 1)
    for t0, t1, of, half, n, l, wU in ((88, 122, .000, 1.80, 4, 13, .74), (64, 102, .005, 1.85, 4, 13, .64), (38, 80, .010, 1.95, 4, 12, .54)):
        plate(g, lambda u: t0 + 0 * u, lambda u: t1 + l * (1 - pts(u, n)) ** 1.3 - 8 * S1(u) ** 2, X(-half), X(half), lambda u, v: of + .010 * v ** 2.2 + .005 * (1 - pts(u, n)) ** 2 * v ** 2, 'wing', 57, 9, .8, W={H_: .82 - wU, 3: .18, U_: wU})
    W = {H_: .32, 3: .18, U_: .50}; plate(g, 2, lambda u: 52 + 11 * np.abs(np.cos(u * 2 * pi)) ** 1.5 + 22 * S1(u) ** 5, X(-pi), X(pi), lambda u, v: .0135 + .0025 * v ** 2 - .012 * S1(u) ** 4 * v, 'cap', 49, 11, .8, W=W, ring=True)
    # the tall blade by the neck, and flat blades swept up and back along the plates
    top = np.array([.086, .345, z * .112]); horn(top + [0, -.006, 0], [-.12, 1, z * .30], [1, 0, 0], .074, .040, .0085, [-.16, 0, z * .20], W); horn(top + [.042, -.014, z * .010], [.30, .9, z * .35], [.9, -.3, 0], .040, .022, .007, [-.1, .2, z * .15], W); horn(top + [-.046, -.014, z * .010], [-.45, .8, z * .35], [.8, .4, 0], .046, .022, .007, [-.1, .2, z * .15], W)
    for th, x, L, w_, u_ in ((60, -.78, .038, .018, .52), (60, 0, .046, .021, .52), (60, .78, .038, .018, .52), (88, -.42, .036, .018, .62), (88, .42, .036, .018, .62)):
        p, n, _ = g.at(np.array([th + 0.]), np.array([X(x)])); p, n = p[0] + n[0] * (.012 if th == 60 else .008), n[0]; horn(p, n * .75 + [-.15, .75, 0], n * .7 - [0, .7, 0], L, w_, .0065, n * .12 + [0, .25, 0], {H_: .82 - u_, 3: .18, U_: u_})
    # ---- the arm
    plate(arm, 70, lambda u: 101 + 5 * (1 - S1(u)), X(-2.5), X(2.5), lambda u, v: .0055 + .003 * bell(u - .5, .1), 'bracer', 33, 9, .7)
    c0 = -.55; plate(arm, lambda u: 111 - 11 * (1 - S1(u) ** 2), lambda u: 117 + 11 * (1 - S1(u) ** 2), X(c0 - 1.25), X(c0 + 1.25), lambda u, v: .010 + .016 * np.clip(1 - S1(u) ** 2 - (2 * v - 1) ** 2, 0, 1) ** .7, 'knee', 15, 11, .75, mir=False)
    fl = lambda u: 128 - 13 * bell((u - .5) * 2 * pi + .25, .55); plate(arm, fl, lambda u: 171 + 0 * u, X(-pi), X(pi), lambda u, v: .0070 + .015 * (1 - v) ** 3 + .003 * bell((u - .5) * 2 * pi, .10) + .004 * sm(.9, 1, v), 'bracer', 41, 18, .85, ring=True)
    p, n, w = spot(arm, 119, X(-.25), .021); horn(p, n * .8 + [0, .75, 0], n - [0, 1, 0], .042, .022, .0075, [0, .30, 0], w)
    p, n, w = spot(arm, 134, X(-.55), .013); horn(p, n * .8 + [0, .7, 0], n - [0, 1, 0], .028, .015, .006, [0, .3, 0], w)
    # ---- the leg: thigh, knee, shin, ankle
    cn = lambda x: F - wy * .22 + wy * x                                          # a little to the outside
    plate(leg, lambda u: 192 + 10 * S1(u) ** 2, lambda u: 249 - 7 * S1(u) ** 2, cn(-2.35), cn(2.35), lambda u, v: .0075 + .004 * np.sin(v * pi) + .003 * v ** 4, 'thigh', 35, 16, mir=False)
    plate(leg, lambda u: 278 - 13 * bell((u - .5) * 2 * pi, .55), lambda u: 338 + 0 * u, F - pi, F + pi, lambda u, v: .0070 + .007 * (1 - v) ** 3 + .005 * bell((u - .5) * 2 * pi, .12) + .004 * sm(.9, 1, v), 'greave', 41, 18, .9, ring=True)
    _, _, w = spot(leg, 260, F, 0); plate(leg, lambda u: 259 - 19 * (1 - S1(u)), lambda u: 263 + 22 * (1 - S1(u)), cn(-1.35), cn(1.35), lambda u, v: .013 + .020 * np.clip(1 - S1(u) ** 1.6 - np.abs(2 * v - 1) ** 1.6, 0, 1) + .006 * bell(u - .5, .05), 'knee', 21, 15, .9, mir=False, W=w)
    p, n, _ = spot(leg, 260, F - wy * 1.25, .012); horn(p, n + [-.5, .55, 0], np.cross(n, [0, 0, 1.]) + [0, 1, 0], .046, .017, .0065, [-.2, .3, 0], w); p, n, _ = spot(leg, 262, F - wy * .22, .032); gem(p, n, .0062, w, 'red')
    plate(leg, 336, 347, F - pi, F + pi, .0125, 'plain', 33, 4, .7, ring=True)
    # ---- the plates that hang from the belt: two layers, pointed, before and behind the hip
    for x, h, r1, of, l in ((-1.95, .62, 200, .010, 20), (-.98, .66, 212, .012, 24), (-1.95, .56, 180, .021, 16), (-1.00, .58, 188, .024, 20)):
        cx = F + wy * x; plate(SKIRT, 153, lambda u: r1 + l * (1 - S1(u)) ** 1.1, lambda v: cx - h * (1 - .10 * v), lambda v: cx + h * (1 - .10 * v), lambda u, v: of + .004 * (1 - S1(u) ** 2) + .010 * v ** 2, 'leaf', 17, 15, .85)
for s0, r1 in ((F, 221), (-F, 216)): plate(SKIRT, 154, lambda u: r1 + 18 * (1 - S1(u)), s0 - .30, s0 + .30, lambda u, v: .026 + .010 * v, 'tabard', 15, 22, .8)

# ------------------------------------------------------------------ the cape
n, K = 44, 73; v = np.linspace(0, 1, n)[:, None]; u = np.linspace(-1, 1, K)[None]; P = np.zeros((n, K, 3)); wide = I(v, [0, .10, .5, 1], [.105, .140, .180, .235]); cu = I(v, [0, .1, .4, 1], [-.010, -.030, -.062, -.095]); fo = I(v, [0, .12, 1], [.002, .008, .021]) * np.cos(u * pi * 5) * (1 - .25 * np.cos(u * 9 + v * 3)); low = -.452
P[..., 2] = u * wide + .0025 * v * np.sin(u * pi * 10); P[..., 0] = cu + fo + .060 * u ** 2 * I(v, [0, .3, 1], [1, .75, .55]); P[..., 1] = .343 - .03 * u ** 2 * (1 - v) + (low - .343) * v; vv = np.broadcast_to(v, (n, K)); j, w = AR.skin(n, K, [(3, sm(.3, .05, vv)), (40, sm(.05, .3, vv) * sm(.75, .4, vv)), (41, sm(.4, .75, vv))]); out.grid(P, uvt('cape', np.broadcast_to(u * .5 + .5, (n, K)), vv), j, w, sheet=True)

# ------------------------------------------------------------------ the pictures
noise = lambda s, k: (lambda q: (q - q.mean()) / q.std())(gaussian_filter(np.random.RandomState(k).randn(A // 2, A // 2), s)); big = lambda q: cv2.resize(q.astype(np.float32), (A, A), interpolation=cv2.INTER_CUBIC)
tar, fine = big(noise(16, 1)), big(noise(2.5, 2)); cav = HT - gaussian_filter(HT, 7) + .5 * (HT - gaussian_filter(HT, 2.2)); C = np.zeros((A, A, 3), np.float32); lerp = lambda a, b, t: np.asarray(a, np.float32) + (np.asarray(b, np.float32) - np.asarray(a, np.float32)) * t[..., None]
gold = lerp([34, 17, 5], [172, 113, 36], sm(-.36, .08, cav + .035 * tar)); gold = lerp(gold, np.broadcast_to([248, 208, 122], C.shape), sm(.08, .55, cav) * .85) * (1 - .13 * np.clip(tar, -1.5, 1.5) - .03 * fine)[..., None]
mail = lerp([16, 12, 9], [104, 78, 46], sm(.05, .6, HT)); y, x = np.mgrid[0:A, 0:A]; em = sm(.12, .5, HT); cloth = lerp(lerp([54, 28, 8], [74, 41, 12], sm(-2.2, 2.2, tar)), np.broadcast_to([232, 180, 84], C.shape), em); vio = lerp([30, 10, 90], [150, 110, 250], sm(.4, 1.1, HT)); red = lerp([90, 6, 8], [240, 60, 40], sm(.4, 1.1, HT))
for k, q in enumerate((gold, mail, cloth, vio, red)): C[KIND == k] = q[KIND == k]
ro = np.choose(KIND, [np.clip(.33 - .10 * sm(.1, .5, cav) + .32 * sm(0, -.4, cav) + .05 * tar, .2, .8), np.full(HT.shape, .55), .80 - .42 * em, np.full(HT.shape, .12), np.full(HT.shape, .12)]); me = np.choose(KIND, [1 - .55 * sm(-.1, -.5, cav), np.full(HT.shape, .75), .10 + .80 * em, np.full(HT.shape, .1), np.full(HT.shape, .1)])
al = np.full((A, A), 255, np.float32); X0, Y0, w, h = TILE['cape']; v, u = np.mgrid[0:h, 0:w].astype(np.float32); u, v = u / w, v / h; al[Y0:, X0:] = 255 * np.clip((.992 - .105 * np.abs(np.sin(u * 5 * pi)) ** .75 - v) * 200 + .5, 0, 1)
hh = gaussian_filter(HT * np.choose(KIND, [1, .8, .7, .6, .6]), .8).astype(np.float32); dx, dy = cv2.Sobel(hh, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(hh, cv2.CV_32F, 0, 1, ksize=3); N = np.dstack([-dx * .95, dy * .95, np.ones_like(hh)]); N /= np.linalg.norm(N, axis=2)[..., None]
from PIL import Image
Image.fromarray(np.dstack([np.clip(C, 0, 255), al]).astype(np.uint8), 'RGBA').save(OUT + '/sunking.png'); Image.fromarray(((N * .5 + .5) * 255).astype(np.uint8)).save(OUT + '/sunking-n.png'); Image.fromarray((np.dstack([np.zeros_like(ro), ro, me]) * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(OUT + '/sunking-m.png')
p, uv, j, w, f = (np.concatenate(q) for q in (out.p, out.u, out.j, out.w, out.f)); fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); part = np.repeat(np.arange(len(out.p)), [len(q) for q in out.p]); key = np.unique(np.c_[np.round(p, 5), part], axis=0, return_inverse=True)[1].reshape(-1); nn = np.zeros((key.max() + 1, 3)); [np.add.at(nn, key[f[:, k]], fn) for k in range(3)]; nn = nn[key]; nn /= np.maximum(np.linalg.norm(nn, axis=1), 1e-9)[:, None]
for k, q, t in [('p', p, np.float32), ('n', nn, np.float32), ('u', uv, np.float32), ('j', j, np.uint8), ('w', w, np.float32), ('f', f, np.uint16)]: q.astype(t).tofile(f'{OUT}/sunking.{k}')
assert len(p) < 65536; json.dump({'name': 'sunking', 'cape': True, 'metal': 1, 'rough': 1, 'glow': .1, 'size': 1024, 'fine': 1024}, open(OUT + '/sunking.json', 'w')); print('sunking', len(p), len(f))
