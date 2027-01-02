"""What the outfits that are modelled by hand share (templar.py, operative.py): shapes, bones, one sheet for all surfaces, and the painting of it.

The measure is the model's own: 1 tall, soles at y -.5, looking along +x, its left at -z. A part is a list of corners with their bones, a place of its
own on the sheet in true size, and the name of what it is made of. Nothing is drawn by hand: every point of the sheet knows where it lies on the body, and
a function per material says what colour, relief and shine belong there. The shade in the corners is worked out by Blender's Cycles.
Needs bpy, numpy, scipy, opencv-python, Pillow."""
import math, os, json
import numpy as np, cv2
from PIL import Image
from scipy.ndimage import map_coordinates, distance_transform_edt, gaussian_filter
pi = math.pi; I = np.interp; B0 = 42
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
V3 = lambda *a: np.array(a, float)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
# bones on its right (+z), and the same on its left
ARM = dict(clav=19, up=20, lo=21, hand=22); LEG = dict(thigh=36, shin=37, foot=38, toe=39)
SWAP = np.arange(B0); SWAP[19:32] = np.arange(6, 19); SWAP[6:19] = np.arange(19, 32); SWAP[36:40] = np.arange(32, 36); SWAP[32:36] = np.arange(36, 40)

# ------------------------------------------------------------------ noise in space: the same on both sides of every seam
_L = {}
def noise(P, f, seed=0):
    if seed not in _L: _L[seed] = np.random.default_rng(seed + 77).random((32, 32, 32)).astype(np.float32)
    q = P * f + 1000.; i = np.floor(q); t = q - i; t = t * t * (3 - 2 * t); return map_coordinates(_L[seed], [((i + t)[..., k] % 32) for k in range(3)], order=1, mode='grid-wrap')
def fbm(P, f, seed=0, n=4):
    s, a, t = 0, 1, 0
    for k in range(n): s = s + a * noise(P, f * 2 ** k, seed + k); t += a; a *= .5
    return s / t
def creases(P, f, flat=3., seed=0):
    """Folds of cloth: sharp ridges, longer across than along. 0..1."""
    Q = P * np.array([1, flat, 1.]) ; Q = Q + (noise(P, f * .6, seed + 9)[..., None] - .5) * .9 / f; a = 1 - np.abs(noise(Q, f, seed) * 2 - 1); b = 1 - np.abs(noise(Q + 3.3, f * 2.1, seed + 1) * 2 - 1); return .7 * a ** 2.2 + .3 * b ** 2

# ------------------------------------------------------------------ bones
def bones(n, *parts):
    W = np.zeros((n, B0))
    for b, w in parts: W[:, b] += w
    return W / np.maximum(W.sum(1, keepdims=True), 1e-9)
def trunkW(P):
    y = P[:, 1]; h = sm(.13, .05, y); c = sm(.17, .25, y); m = (1 - h) * (1 - c); low = sm(.03, -.03, y) * .5; s = sm(-.04, .04, P[:, 2]); return bones(len(P), (0, h * (1 - low)), (1, m * .5), (2, m * .5), (3, c), (36, h * low * s), (32, h * low * (1 - s)))
def armW(P):
    y = P[:, 1]; el = sm(.175, .100, y); wr = sm(.045, .005, y); sh = .45 * sm(.235, .325, y); return bones(len(P), (19, sh * .6), (3, sh * .4), (20, (1 - el) * (1 - sh)), (21, el * (1 - wr)), (22, el * wr))
def legW(P):
    y = P[:, 1]; hp = .6 * sm(-.04, .045, y); kn = sm(-.166, -.250, y); an = sm(-.405, -.46, y); return bones(len(P), (0, hp), (36, (1 - hp) * (1 - kn)), (37, kn * (1 - an)), (38, kn * an))
def footW(P): t = sm(.155, .185, P[:, 0]); up = sm(-.455, -.40, P[:, 1]); return bones(len(P), (37, up), (38, (1 - up) * (1 - t)), (39, (1 - up) * t))
def skirtW(P):
    d = .46 * sm(.02, -.16, P[:, 1]); s = sm(-.09, .09, P[:, 2]); return bones(len(P), (0, 1 - d), (36, d * s), (32, d * (1 - s)))
one = lambda b: (lambda P: bones(len(P), (b, np.ones(len(P)))))

# ------------------------------------------------------------------ shapes. Every one gives (corners, triangles, [place on the sheet per corner of a triangle], [0..1: how near an edge])
def grid(P, wrap=False, edge=None, flip=None):
    """Rows of points. Its own unfolding: as long as it is, on both ways."""
    R, K = P.shape[:2]; r, k = np.mgrid[0:R - 1, 0:K - 1]; a = (r * K + k).ravel(); F = np.stack([a, a + 1, a + K, a + 1, a + K + 1, a + K], -1).reshape(-1, 3); V = P.reshape(-1, 3)
    du = np.linalg.norm(np.diff(P, axis=1), axis=2).mean(0); dv = np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1); u, v = np.r_[0, np.cumsum(du)], np.r_[0, np.cumsum(dv)]; L = np.stack(np.broadcast_arrays(u[None], v[:, None]), -1).reshape(-1, 2)
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); area = np.linalg.norm(n, axis=1); ok = area > 1e-10
    if flip is None: c = V.mean(0) if not wrap else P.mean(1).repeat(K, 0); flip = (n * (V[F].mean(1) - (c if not wrap else c[F].mean(1)))).sum() < 0
    F = F[ok]; F = F[:, ::-1] if flip else F; return dict(V=V, F=F, uv=L[F], lo=L, e=np.zeros(len(V)) if edge is None else np.broadcast_to(edge, (R, K)).ravel().astype(float))
def boxuv(V, F):
    """For lumps with flat sides: each side is laid out as one looks at it."""
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); ax = np.abs(n).argmax(1) * 2 + (np.take_along_axis(n, np.abs(n).argmax(1)[:, None], 1)[:, 0] > 0); uv = np.zeros((len(F), 3, 2)); x0 = 0
    for a in range(6):
        m = ax == a
        if not m.any(): continue
        q = V[F[m]][:, :, [[2, 1], [0, 2], [0, 1]][a // 2]]; lo, hi = q.reshape(-1, 2).min(0), q.reshape(-1, 2).max(0); uv[m] = q - lo + [x0, 0]; x0 += hi[0] - lo[0] + .0025
    return uv
def box(w, h, d, c=.003):
    """A block with its edges taken off; x across, y up, z out."""
    c = min(c, w * .45, h * .45, d * .45); S = np.array([w, h, d]) / 2; V, at = [], {}
    for s in np.ndindex(2, 2, 2):
        g = np.array(s) * 2 - 1
        for k in range(3): p = g * (S - c); p = p.astype(float); p[k] = g[k] * S[k]; at[s + (k,)] = len(V); V.append(p)
    V = np.array(V); F, e = [], []
    def quad(a, b, c_, d_, out, ed):
        q = [a, b, c_, d_]; n = np.cross(V[b] - V[a], V[c_] - V[a]); q = q if n @ out > 0 else q[::-1]; F.extend([[q[0], q[1], q[2]], [q[0], q[2], q[3]]]); e.extend([ed, ed])
    for k in range(3):
        i, j = [q for q in range(3) if q != k]
        for g in (0, 1):
            def s_(a, b): s = [0, 0, 0]; s[k] = g; s[i] = a; s[j] = b; return tuple(s)
            o = np.zeros(3); o[k] = g * 2 - 1; quad(at[s_(0, 0) + (k,)], at[s_(1, 0) + (k,)], at[s_(1, 1) + (k,)], at[s_(0, 1) + (k,)], o, 0)
            for f in (0, 1):
                def t_(a): s = [0, 0, 0]; s[i] = g; s[j] = f; s[k] = a; return tuple(s)
                o = np.zeros(3); o[i] = g * 2 - 1; o[j] = f * 2 - 1; quad(at[t_(0) + (i,)], at[t_(1) + (i,)], at[t_(1) + (j,)], at[t_(0) + (j,)], o, 1)
    for s in np.ndindex(2, 2, 2): t = [at[s + (k,)] for k in range(3)]; n = np.cross(V[t[1]] - V[t[0]], V[t[2]] - V[t[0]]); F.append(t if n @ (np.array(s) * 2 - 1) > 0 else t[::-1]); e.append(1)
    F = np.array(F); V2 = V[F].reshape(-1, 3); F2 = np.arange(len(V2)).reshape(-1, 3); return dict(V=V2, F=F2, uv=boxuv(V2, F2), lo=V2[:, :2].copy(), e=np.repeat(np.array(e, float), 3))
def slab(poly, d, c=.002, top=1.):
    """An outline pulled out to d, its outer edge taken off. x across, y up, z out. Outlines must be seen whole from their middle."""
    p = np.array(poly, float); a = (p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]).sum(); p = p if a > 0 else p[::-1]; m = p.mean(0); q = m + (p - m) * (1 - c / np.maximum(np.linalg.norm(p - m, axis=1), c * 2)[:, None]) * top; n = len(p); z = lambda a, h: np.c_[a, np.full(len(a), h)]
    T, E = [], []; i = np.arange(n); j = (i + 1) % n; A, B, C = z(p, 0), z(p, d - c), z(q, d)
    for a_, b_, ed in ((A, B, 0), (B, C, 1)): T += [np.stack([a_[i], a_[j], b_[j]], 1), np.stack([a_[i], b_[j], b_[i]], 1)]; E += [np.full(2 * n * 3, ed)]
    import mapbox_earcut as ec
    t = ec.triangulate_float64(q, np.array([n], np.uint32)).reshape(-1, 3); w = np.cross(C[t[:, 1]] - C[t[:, 0]], C[t[:, 2]] - C[t[:, 0]])[:, 2]; t[w < 0] = t[w < 0][:, ::-1]; T.append(C[t]); E.append(np.zeros(len(t) * 3)); V = np.concatenate(T).reshape(-1, 3); F = np.arange(len(V)).reshape(-1, 3); return dict(V=V, F=F, uv=boxuv(V, F), lo=V[:, :2].copy(), e=np.concatenate(E).astype(float))
def rod(a, b, prof, K=10, caps=True):
    """Something turned on a lathe, from a to b: prof is [(how far along 0..1, radius)]."""
    a, b = np.array(a, float), np.array(b, float); d = unit(b - a); e1 = unit(np.cross(d, [0, 0, 1.] if abs(d[2]) < .9 else [0, 1., 0])); e2 = np.cross(d, e1); t = np.linspace(0, 2 * pi, K + 1); pr = [(prof[0][0], 1e-5)] * caps + list(prof) + [(prof[-1][0], 1e-5)] * caps
    P = np.array([a + (b - a) * s + r * (np.cos(t)[:, None] * e1 + np.sin(t)[:, None] * e2) for s, r in pr]); return grid(P, wrap=True)
def ribbon(path, normal, w, th=.0022, side=None, seg=None):
    """A strap along a path: normal says which way is up from what it lies on."""
    p = np.array(path, float); n = unit(np.array(normal, float)); n = np.broadcast_to(n, p.shape); t = unit(np.gradient(p, axis=0)); s = unit(np.cross(n, t)) if side is None else np.broadcast_to(side, p.shape); w = np.broadcast_to(np.asarray(w, float), len(p))[:, None]
    P = np.stack([p - s * w / 2, p - s * w * .46 + n * th, p + s * w * .46 + n * th, p + s * w / 2], 1); return grid(P, edge=[1, .6, .6, 1], flip=None if seg is None else seg)
def dome(c, ax, e1, e2, R, lim, rings=8, K=28, rim=.0035, lift=0., border=0., power=2., ridge=None):
    """A plate bulging towards ax: R = (height, along e1, along e2); lim: how far round it goes, in radians, or a function of the angle."""
    psi = np.linspace(0, 2 * pi, K + 1); L = np.broadcast_to(np.asarray(lim(psi) if callable(lim) else lim, float), K + 1); s = np.linspace(0, 1, rings) ** .9; s = np.r_[s, 1., .985]; q = 1 / (np.abs(np.cos(psi)) ** power + np.abs(np.sin(psi)) ** power) ** (1 / power); rows, lo, ed = [], [], []
    for i, a in enumerate(s):
        th = a * L; up = border * (.5 + .5 * np.sign(a - .86)) if i < rings else border; k = 1 + (up + (0 if i <= rings - 1 else -rim if i == rings + 1 else 0)) / R[0]; x, y = np.sin(th) * np.cos(psi) * q, np.sin(th) * np.sin(psi) * q; h = np.cos(th)
        P = c + (ax * (h * R[0])[:, None] + e1 * (x * R[1])[:, None] + e2 * (y * R[2])[:, None]) * k[..., None] if np.ndim(k) else c + (ax * (h * R[0])[:, None] + e1 * (x * R[1])[:, None] + e2 * (y * R[2])[:, None]) * k
        if ridge is not None: P = P + ax * ridge(x, y)[:, None]
        rows.append(P); r = th * (R[1] + R[2]) / 2; lo.append(np.stack([np.cos(psi) * r, np.sin(psi) * r], -1)); ed.append(np.full(K + 1, sm(.86, 1, a)))
    P, lo = np.array(rows), np.array(lo); g = grid(P, edge=np.array(ed)); n = np.cross(g['V'][g['F'][:, 1]] - g['V'][g['F'][:, 0]], g['V'][g['F'][:, 2]] - g['V'][g['F'][:, 0]]) @ ax
    if n.sum() < 0: g['F'] = g['F'][:, ::-1]
    L = lo.reshape(-1, 2); g['lo'] = L; u = L.copy(); k = (rings + 1) * (K + 1); rr = np.linalg.norm(u, axis=1, keepdims=True); u[k:] = u[k:] * (1 + rim / np.maximum(rr[k:], 1e-6)); g['uv'] = u[g['F']]; return g
def place(g, o, x, y, z):
    """Lays a shape down: its x, y and z ways in the world, and where its middle goes."""
    M = np.stack([x, y, z]); return dict(g, V=g['V'] @ M + np.array(o), F=g['F'] if np.linalg.det(M) > 0 else g['F'][:, ::-1], uv=g['uv'] if np.linalg.det(M) > 0 else g['uv'][:, ::-1])
def join(*L):
    o = dict(V=[], F=[], uv=[], lo=[], e=[]); n = 0; x0 = 0
    for g in L: o['V'].append(g['V']); o['F'].append(g['F'] + n); n += len(g['V']); u = g['uv'] - g['uv'].reshape(-1, 2).min(0); o['uv'].append(u + [x0, 0]); x0 += u[..., 0].max() + .0025; o['lo'].append(g['lo']); o['e'].append(g['e'])
    return {k: np.concatenate(v) for k, v in o.items()}

class Tube:
    """A limb or the trunk: for every height its middle and how far it reaches forwards, backwards, outwards and inwards. Angle 0 is +z, a quarter turn is ahead."""
    def __init__(s, y, cx, cz, f, b, o, i, e=1.): s.y = np.array(y, float); s.q = [np.array(np.broadcast_to(v, len(y)), float) for v in (cx, cz, f, b, o, i)]; s.e = e; s.up = -1 if s.y[0] > s.y[-1] else 1
    def _(s, y): k = s.y[::s.up]; return [I(y, k, v[::s.up]) for v in s.q]
    def at(s, y, a, off=0.):
        y, a = np.broadcast_arrays(np.asarray(y, float), np.asarray(a, float)); cx, cz, f, b, o, i = s._(y); c, n = np.cos(a), np.sin(a); c, n = np.sign(c) * np.abs(c) ** s.e, np.sign(n) * np.abs(n) ** s.e; return np.stack([cx + n * (np.where(n > 0, f, b) + off), y, cz + c * (np.where(c > 0, o, i) + off)], -1)
    def n(s, y, a): h = 1e-3; A = s.at(y, np.asarray(a) + h) - s.at(y, np.asarray(a) - h); B = s.at(np.asarray(y) + h, a) - s.at(np.asarray(y) - h, a); return unit(np.cross(A, B)) * np.sign((np.cross(A, B) * (s.at(y, a) - s.at(y, np.asarray(a) + pi))).sum(-1))[..., None]
    def skin(s, y, K, off=0., fold=None, edge=None, a0=pi * 1.5):
        a = a0 + np.linspace(0, 2 * pi, K + 1); Y = np.asarray(y, float)[:, None]; P = s.at(Y, a[None], np.broadcast_to(np.asarray(off, float), len(y))[:, None] if np.ndim(off) == 1 else off)
        if fold is not None: N = s.n(Y, a[None]); d = fold(P, a); d[:, -1] = d[:, 0]; P = P + N * d[..., None]
        return grid(P, wrap=True, edge=edge)
    def seat(s, y, a, off=0., lean=1.): n = s.n(y, a); n = unit(n * [1, lean, 1]); u = unit(np.array([0, 1., 0]) - n * n[1]); return s.at(y, a) + n * off, np.cross(u, n), u, n
    def strap(s, y0, y1, a0, a1, w, off=.002, th=.0022, n=24): t = np.linspace(0, 1, n); y, a = y0 + (y1 - y0) * t, a0 + (a1 - a0) * t; return ribbon(s.at(y, a, off), s.n(y, a), w, th)
    def patch(s, y0, y1, a0, a1, off, th=.006, n=9, m=12, shape=None, lift=None):
        """A plate that lies on it, with a thickness and a rim."""
        v, u = np.linspace(0, 1, n), np.linspace(0, 1, m); v2, u2 = np.r_[0, 0, v, 1, 1], np.r_[0, 0, u, 1, 1]; VV, UU = np.meshgrid(v2, u2, indexing='ij'); k = np.zeros((n + 4, m + 4)); k[[0, -1]] = 1; k[:, [0, -1]] = 1; W = np.ones((n + 4, m + 4)); W[[1, -2]] = .7; W[:, [1, -2]] = .7
        aa, yy = a0 + (a1 - a0) * UU, y0 + (y1 - y0) * VV
        if shape is not None: aa, yy = shape(UU, VV, aa, yy)
        o = off - th * k - th * .18 * (W < 1) * (1 - k) + (0 if lift is None else lift(UU, VV)); return grid(s.at(yy, aa, o), edge=np.where(W < 1, 1., 0) * (1 - k))

class Model:
    def __init__(s, name): s.name = name; s.L = []
    def add(s, part, mat, g, W, size=1., tone=None, sharp=38, mirror=False, rigid=False, look=None):
        """W: bones for every corner, or a function of where it is. mirror: its like on the other side, wearing the same piece of the sheet."""
        W = W(g['V'].mean(0, keepdims=True)).repeat(len(g['V']), 0) if rigid else W(g['V']) if callable(W) else W; s.L.append(dict(part=part, mat=mat, W=W, size=size, tone=tone, sharp=sharp, mirror=mirror, look=look or {}, **g)); return g
    def count(s): return sum(len(p['F']) * (1 + p['mirror']) for p in s.L)

def corner_normals(V, F, sharp):
    """Round where the faces meet gently, hard where they do not."""
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); u = unit(n); key = np.unique(np.round(V, 5), axis=0, return_inverse=True)[1].reshape(-1); k = key[F]; at = [[] for _ in range(key.max() + 1)]
    for i, t in enumerate(k): at[t[0]].append(i); at[t[1]].append(i); at[t[2]].append(i)
    c = math.cos(math.radians(sharp)); N = np.zeros((len(F), 3, 3))
    for i, t in enumerate(k):
        for j in range(3): L = at[t[j]]; m = [q for q in L if u[q] @ u[i] > c]; N[i, j] = n[m].sum(0)
    return unit(N)

def pack(R, S):
    """Shelves for the pieces, highest first. R: [(w, h)] -> places, or None when they do not fit into S x S."""
    o = np.argsort([-h for w, h in R]); sky = [(0, 0, S)]; at = [None] * len(R)
    for i in o:
        w, h = R[i]; best = None
        for k in range(len(sky)):
            x = sky[k][0]; y, left, q = 0, w, k
            if x + w > S: break
            while left > 0 and q < len(sky): y = max(y, sky[q][1]); left -= sky[q][2] - (0 if q > k else 0); q += 1
            if y + h <= S and (best is None or y < best[0]): best = (y, x)
        if best is None: return None
        y, x = best; at[i] = (x, y); new = []
        for a, b, c in sky:
            if a + c <= x or a >= x + w: new.append((a, b, c)); continue
            if a < x: new.append((a, b, x - a))
            if a + c > x + w: new.append((x + w, b, a + c - x - w))
        new.append((x, y + h, w)); new.sort(); sky = []
        for a, b, c in new:
            if sky and sky[-1][1] == b: sky[-1] = (sky[-1][0], b, sky[-1][2] + c)
            else: sky.append((a, b, c))
    return at

# ------------------------------------------------------------------ the build: what is modelled is broad and short; this gives it the long legs, the narrow waist and the head of an athlete
LEGS, KNEE, FOOT = 1.15, (-.019, -.007), (-.003, -.014)                                          # how much longer the legs are, and how far the knee and the foot go back and in, so that he stands up straight. tools/armour.mjs moves the bones by the same
def figure(P, W, head=.85, arm=.95, leg=.89, trunk=.45):
    """Below 1 it draws in, above 1 it fills out; trunk the same, 0 leaves it, below 0 fills out (for one that is modelled slim already). Every point draws in towards the bone it hangs on; below the hips everything goes down as far as the longer legs take it."""
    s = np.sign(P[:, 2]) + (P[:, 2] == 0); y = P[:, 1]; w = lambda *b: W[:, list(b)].sum(1)
    hd, ar, cl, ft = w(5) + .6 * w(4), w(*range(7, 19), *range(20, 32)), w(6, 19), w(34, 35, 38, 39); lg = w(32, 33, 36, 37); tr = np.clip(1 - hd - ar - cl - ft - lg, 0, 1); D = np.zeros_like(P)
    D += hd[:, None] * (P - [.094, .368, 0]) * (head - 1); D += (tr + .5 * cl)[:, None] * (P - [.086, 0, 0]) * (I(y, [-.05, .03, .11, .19, .27, .36], [.86, .84, .80, .88, .95, .88]) - 1)[:, None] * trunk * [1, 0, 1]
    ax = np.stack([I(y, [.024, .137, .305], [.135, .092, .084]), y, s * I(y, [.024, .137, .305], [.189, .157, .103])], -1); D += ar[:, None] * ((P - ax) * [arm - 1, 0, arm - 1]);
    ax = np.stack([I(y, [-.436, -.206, .04], [.111, .135, .104]), y, s * I(y, [-.436, -.206, .04], [.103, .083, .068])], -1); D += lg[:, None] * (P - ax) * [leg - 1, 0, leg - 1]; D += ft[:, None] * (P - ax) * [0, 0, .90 - 1]
    q = [-.436, -.206, .04]; D += (lg + ft)[:, None] * np.stack([I(y, q, [FOOT[0], KNEE[0], 0]), 0 * y, s * I(y, q, [FOOT[1], KNEE[1], 0])], -1)
    low = np.where(y > .04, 0, np.where(y > -.436, (y - .04) * (LEGS - 1), -.476 * (LEGS - 1))); D[:, 1] += low * (1 - ar); return P + D

def finish(M, out, paint, S=2048, samples=48, grain=.35, cape=False, glow=.06, build={}):
    """Sheet, paint and files for tools/armour.mjs."""
    L = M.L; PAD = 5
    for p in L:
        u = p['uv']; u = u - u.reshape(-1, 2).min(0); w, h = u.reshape(-1, 2).max(0)
        if w > h * 1.0: u = u[..., ::-1]
        p['u0'] = u * p['size']; p['wh'] = p['u0'].reshape(-1, 2).max(0)
    lo, hi = 300., 6000.
    for _ in range(16):
        k = (lo + hi) / 2; R = [(int(p['wh'][0] * k) + PAD * 2, int(p['wh'][1] * k) + PAD * 2) for p in L]; at = pack(R, S); lo, hi = (k, hi) if at else (lo, k)
    k = lo; at = pack([(int(p['wh'][0] * k) + PAD * 2, int(p['wh'][1] * k) + PAD * 2) for p in L], S); print('%d triangles, %.1f points of the sheet to a centimetre' % (M.count(), k / 184), flush=True)
    # ---- every point of the sheet: where it is
    pos = np.zeros((S, S, 3), np.float32); nor = np.zeros((S, S, 3), np.float32); loc = np.zeros((S, S, 2), np.float32); edg = np.zeros((S, S), np.float32); who = np.full((S, S), -1, np.int32); upp = np.ones((S, S), np.float32)
    for i, p in enumerate(L):
        p['U'] = p['u0'] * k + np.array(at[i]) + PAD; p['N'] = corner_normals(p['V'], p['F'], p['sharp']); U, F = p['U'], p['F']; d = (U[:, 1, 0] - U[:, 0, 0]) * (U[:, 2, 1] - U[:, 0, 1]) - (U[:, 2, 0] - U[:, 0, 0]) * (U[:, 1, 1] - U[:, 0, 1])
        for t in range(len(F)):
            a, b, c = U[t]; x0, y0 = np.floor(U[t].min(0) - .5).astype(int); x1, y1 = np.ceil(U[t].max(0) + .5).astype(int)
            if abs(d[t]) < 1e-9: continue
            y, x = np.mgrid[y0:y1 + 1, x0:x1 + 1]; X, Y = x + .5, y + .5; w1 = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d[t]; w2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d[t]; w0 = 1 - w1 - w2; m = (w0 > -.02) & (w1 > -.02) & (w2 > -.02)
            if not m.any(): continue
            w = np.stack([w0[m], w1[m], w2[m]], -1); q = F[t]; yy, xx = y[m], x[m]; ok = (yy >= 0) & (xx >= 0) & (yy < S) & (xx < S); w, yy, xx = w[ok], yy[ok], xx[ok]; pos[yy, xx] = w @ p['V'][q]; nor[yy, xx] = w @ p['N'][t]; loc[yy, xx] = w @ p['lo'][q]; edg[yy, xx] = w @ p['e'][q]; who[yy, xx] = i; upp[yy, xx] = 1 / (k * p['size'])
    got = who >= 0; print('sheet used %.0f%%' % (got.mean() * 100), flush=True)
    # ---- corners, one for every look of them
    Ps, Ns, Us, Ws, Fs, n = [], [], [], [], [], 0; AOF = []
    for p in L:
        v = p['V'][p['F']].reshape(-1, 3); q = np.c_[np.round(v, 5), np.round(p['N'].reshape(-1, 3), 2), np.round(p['U'].reshape(-1, 2), 1)]; _, i, r = np.unique(q, axis=0, return_index=True, return_inverse=True); r = r.reshape(-1); w = p['W'][p['F'].reshape(-1)]
        for m in ((0, 1) if p['mirror'] else (0,)):
            s = np.array([1, 1, -1.]) if m else 1; f = r.reshape(-1, 3); f = f[:, ::-1] if m else f; Ps.append(v[i] * s); Ns.append(p['N'].reshape(-1, 3)[i] * s); Us.append(p['U'].reshape(-1, 2)[i] / S); Ws.append(w[i][:, SWAP] if m else w[i]); Fs.append(f + n); AOF.append(np.full(len(f), m)); n += len(i)
    P, N, U, W, F, tw = (np.concatenate(q) for q in (Ps, Ns, Us, Ws, Fs, AOF)); print(len(P), 'corners', flush=True); assert len(P) < 65536
    # ---- the shade
    import bpy
    cache = os.path.join(out, M.name + '-ao.npy'); sig = float(P.sum() * 1e3 + U.sum() + len(P)); ao = None
    if os.path.exists(cache): z = np.load(cache, allow_pickle=True).item(); ao = z['ao'] if z['sig'] == sig else None
    if ao is None:
        bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
        def obj(n_, f): me = bpy.data.meshes.new(n_); ii, r = np.unique(f, return_inverse=True); me.from_pydata((P[ii] * 10).tolist(), [], r.reshape(-1, 3).tolist()); o = bpy.data.objects.new(n_, me); sc.collection.objects.link(o); me.uv_layers.new(name='UV'); uv = U[f.reshape(-1)].copy(); uv[:, 1] = 1 - uv[:, 1]; me.uv_layers.active.data.foreach_set('uv', uv.astype('f4').reshape(-1)); me.shade_smooth(); me.normals_split_custom_set(N[f.reshape(-1)].tolist()); return o
        a = obj('a', F[tw == 0]); obj('b', F[tw == 1]) if tw.any() else None; im = bpy.data.images.new('o', S, S, float_buffer=True); mt = bpy.data.materials.new('m'); mt.use_nodes = True; nd = mt.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = im; mt.node_tree.nodes.active = nd; a.data.materials.append(mt)
        sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = False; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = .7; a.select_set(True); bpy.context.view_layer.objects.active = a; sc.render.bake.margin = 4; bpy.ops.object.bake(type='AO'); z = np.zeros(S * S * 4, 'f4'); im.pixels.foreach_get(z); ao = z.reshape(S, S, 4)[::-1, :, 0].copy(); np.save(cache, dict(ao=ao, sig=sig), allow_pickle=True)
    ao = gaussian_filter(np.where(got, ao, 1), .8)
    for i, p in enumerate(L):
        if 'lit' in p['look']: m = who == i; ao[m] = np.maximum(ao[m], p['look']['lit'](pos[m]))                 # what lies hidden at rest, and comes out when a joint bends
    print('shade', flush=True)
    # ---- paint
    C = np.zeros((S, S, 3), np.float32); H = np.zeros((S, S), np.float32); ro = np.full((S, S), .8, np.float32); me_ = np.zeros((S, S), np.float32); al = np.ones((S, S), np.float32)
    for i, p in enumerate(L):
        m = who == i
        if not m.any(): continue
        r = paint[p['mat']](dict(P=pos[m].astype(float), N=nor[m], lo=loc[m].astype(float), e=edg[m], ao=ao[m], tone=p['tone'], part=p['part'], **p['look'])); C[m] = r[0]; H[m] = r[1]; ro[m] = r[2]; me_[m] = r[3]
        if len(r) > 4: al[m] = r[4]
    near = distance_transform_edt(~got, return_indices=True)[1]; C, H, ro, me_, al = (q[near[0], near[1]] for q in (C, H, ro, me_, al)); ok = got.astype(np.float32)
    hx = cv2.Sobel(gaussian_filter(H, .6), cv2.CV_32F, 1, 0, ksize=3) / 8; hy = cv2.Sobel(gaussian_filter(H, .6), cv2.CV_32F, 0, 1, ksize=3) / 8; inn = cv2.erode(ok, np.ones((3, 3))); g = inn / upp; n3 = np.dstack([-hx * g, hy * g, np.ones_like(hx)]); n3[..., :2] = np.clip(n3[..., :2], -1.6, 1.6); n3 /= np.linalg.norm(n3, axis=2, keepdims=True)
    shade = (.30 + .70 * np.clip(ao * 1.12, 0, 1) ** 1.35)[near[0], near[1]]; C = np.clip(C * shade[..., None], 0, 255)
    Image.fromarray(np.dstack([C, al * 255]).astype(np.uint8), 'RGBA').save(f'{out}/{M.name}.png'); Image.fromarray(((n3 * .5 + .5) * 255).astype(np.uint8)).save(f'{out}/{M.name}-n.png'); Image.fromarray((np.dstack([np.zeros_like(ro), ro, me_]) * 255).clip(0, 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(f'{out}/{M.name}-m.png')
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True)
    P = figure(P, W, **build)
    for q, v, t in (('p', P, np.float32), ('n', N, np.float32), ('u', U, np.float32), ('j', o, np.uint8), ('w', w, np.float32), ('f', F, np.uint16)): v.astype(t).tofile(f'{out}/{M.name}.{q}')
    assert np.isfinite(P).all(); json.dump(dict(name=M.name, cape=cape, metal=1, rough=1, glow=glow, legs=LEGS, knee=KNEE, foot=FOOT, size=S, fine=1024, grain=grain), open(f'{out}/{M.name}.json', 'w')); print(M.name, 'done', flush=True)

# ------------------------------------------------------------------ what more than one of them wears: bags, and the paint for cloth, webbing, plastic and metal
def pouch(w, h, d, style=0):
    c = min(w, h, d) * .16; L = [box(w, h, d, c)]
    if style == 0: f = box(w * 1.06, h * .42, d * .30, c * .8); f['V'] = f['V'] + [0, h * .30, d * .44]; t_ = box(w * 1.06, h * .07, d * .95, c * .5); t_['V'] = t_['V'] + [0, h * .49, d * .08]; L += [f, t_]
    if style == 1:
        for s in (-1, 0, 1): f = box(w * .27, h * .82, d * .26, c * .7); f['V'] = f['V'] + [s * w * .32, -h * .04, d * .52]; L.append(f)
    if style == 2: f = box(w * .86, h * .62, d * .34, c); f['V'] = f['V'] + [0, -h * .10, d * .52]; L.append(f)
    return join(*L)
mixc = lambda a, b, k: a + (np.asarray(b, float) - a) * np.asarray(k)[..., None]
def metal_(q): t_ = np.array(q['tone'] or (64, 64, 66), float); n = fbm(q['P'], 90, 31); C = mixc(np.tile(t_, (len(n), 1)) * (.78 + .44 * n)[:, None], t_ * 1.5 + 14, sm(.3, .9, q['e'] * (.5 + n)) * .6); C = mixc(C, (96, 62, 40), sm(.6, .75, fbm(q['P'], 50, 33)) * .35); return C, .0002 * n, .46 + .2 * (n - .5), np.full(len(n), .72)
def gun_(q): C, h, r, m = metal_(q); return C, h, r + .08, m * .55
def polymer_(q): t_ = np.array(q['tone'], float); n = fbm(q['P'], 60, 35); C = np.tile(t_, (len(n), 1)) * (.82 + .36 * n)[:, None]; C = mixc(C, t_ * 1.35 + 12, sm(.45, .95, q['e'] * (.4 + n)) * .55); return C, .00016 * noise(q['P'], 700, 36), .62 + .16 * (n - .5), np.full(len(n), .04)
def weave(P, lo, f=.0011): return 0 * (np.sin(lo[:, 0] / f * pi) * np.sin(lo[:, 1] / f * pi))
def cloth_(q):
    P = q['P']; t_ = np.array(q['tone'], float); n, c_ = fbm(P, 22, 61), creases(P, 34, 1.6, 62); C = np.tile(t_, (len(P), 1)) * (.74 + .30 * n + .22 * c_)[:, None]; C = mixc(C, t_ * .55, (1 - q['ao']) * .6); return C, .0011 * c_ + weave(P, q['lo']), np.full(len(P), .94), np.zeros(len(P))
def web_(q):
    """Nylon with a coarse weave, a seam along the edge, and rows of webbing where a carrier has them."""
    P, lo = q['P'], q['lo']; t_ = np.array(q['tone'], float); t_ = (t_ * .72 + t_.mean() * .28) * .86; n, c_ = fbm(P, 30, 91), creases(P, 30, 1.2, 92); C = np.tile(t_, (len(P), 1)) * (.76 + .34 * n + .10 * c_)[:, None]; h = .0006 * c_
    if 'molle' in q: b = (lo[:, 1] / .0135) % 1; band = sm(.10, .16, b) * sm(.74, .68, b); st = sm(.12, .04, np.abs((lo[:, 0] / .0205) % 1 - .5)) * band; h = h + .0016 * band - .0009 * st; C = mixc(C, t_ * 1.28 + 6, band * .55); C = mixc(C, t_ * .5, st * .7)
    c2 = creases(P, 75, 1.1, 95); C = C * (.58 + .62 * c2)[:, None] * (.80 + .40 * fbm(P, 140, 96))[:, None]; h = h + .0026 * c2 + .0016 * c_; C = mixc(C, t_ * 1.15 + 14, sm(.55, .95, q['e'] * (.45 + n)) * .30); C = mixc(C, (132, 112, 84), sm(.50, .75, fbm(P, 22, 94)) * .42); C = mixc(C, t_ * .30, (1 - q['ao']) * .8); return C, h, np.full(len(P), .86), np.zeros(len(P))
def void_(q): n = len(q['P']); return np.full((n, 3), 7.), np.zeros(n), np.full(n, 1.), np.zeros(n)
