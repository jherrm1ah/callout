"""python3 tools/sunking.py <work folder>   then   node tools/armour.mjs <work folder>

The Sun King's armour, cut out of his picture. tools/sunking/art.webp is the owner's drawing, four times as large; depth.png says how
near every point of it is. Each plate below is an outline traced on the drawing: it is cut there, laid on the body that
tools/armour.py makes, given its thickness, and wears the drawing itself. The side that the drawing shows best is worn on both sides."""
import sys, os, json
import numpy as np, cv2
from scipy.ndimage import gaussian_filter, gaussian_filter1d, distance_transform_edt, map_coordinates
from scipy.spatial import Delaunay
from PIL import Image
import armour as AR
from armour import Mesh, sm, pi, OUT
I = np.interp; A = 2048; B0 = 42; HERE = os.path.dirname(os.path.abspath(__file__)); L_ = lambda s: np.array([[float(q) for q in p.split(',')] for p in s.split()])

# ------------------------------------------------------------------ the drawing
ART = np.asarray(Image.open(HERE + '/sunking/art.webp').convert('RGB')).astype(np.float32); HA, WA = ART.shape[:2]
DEP = cv2.resize(cv2.imread(HERE + '/sunking/depth.png', -1).astype(np.float32) / 65535, (WA, HA), interpolation=cv2.INTER_CUBIC)
paper = ((ART.min(2) > 205) & (ART.max(2) - ART.min(2) < 30)).astype(np.uint8); n_, lab = cv2.connectedComponents(paper, connectivity=4); edge = set(np.unique(np.r_[lab[60], lab[-30], lab[60:, 5], lab[60:, -5]])) - {0}; FIG = ~np.isin(lab, list(edge)); FIG[:42] = False; FIG[1640:] = False
near = distance_transform_edt(~(cv2.erode(FIG.astype(np.uint8), np.ones((7, 7))) > 0), return_indices=True)[1]; COL = ART[near[0], near[1]]                       # the colour goes on past the edge
lum = COL @ np.array([.3, .59, .11], np.float32); REL = DEP[near[0], near[1]]; REL = REL - gaussian_filter(REL, 34); REL = np.clip(REL / (REL[FIG].std() * 2.2), -1, 1); fineL = gaussian_filter(lum, 1.2) - gaussian_filter(lum, 6); HGT = REL * .55 + np.clip(fineL / 60, -1, 1) * .45; NRM = REL * .30 + np.clip(fineL / 70, -1, 1) * .50
look = lambda M, p: cv2.remap(M.astype(np.float32), p[..., 0].reshape(len(p), -1).astype(np.float32), p[..., 1].reshape(len(p), -1).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).reshape(p.shape[:-1])
K_, X0_, Y0_ = .234, 4., -5.; toX = lambda x: K_ * x + X0_; toR = lambda y: K_ * y + Y0_; frX = lambda X: (X - X0_) / K_; frR = lambda R: (R - Y0_) / K_; PX = AR.PX
# where things lie on the printed sheet: the figure, the cape, a few plain colours
AX, AY, AS = 540, 42, 1.27; CAPE = (1012, 0, 1036, 1660)
uvA = lambda p: np.stack([np.clip((p[..., 0] - AX) * AS, 2, 1008) / A, np.clip((p[..., 1] - AY) * AS, 2, A - 3) / A], -1)
TILE = dict(violet=(1020, 1670, 120, 120), red=(1150, 1670, 120, 120), plain=(1280, 1670, 240, 120)); uvT = lambda n, u, v: (lambda t: np.stack([(t[0] + 4 + np.clip(u, 0, 1) * (t[2] - 8)) / A, (t[1] + 4 + np.clip(v, 0, 1) * (t[3] - 8)) / A], -1))(TILE[n])

# ------------------------------------------------------------------ the body, wearing the drawing
M0 = AR.make(5, body=True); out = Mesh(); sizes = [len(p) for p in M0.p]
def dense(j, w): W = np.zeros((*j.shape[:-1], B0)); [np.put_along_axis(W, j[..., k:k + 1].astype(int), np.take_along_axis(W, j[..., k:k + 1].astype(int), -1) + w[..., k:k + 1], -1) for k in range(4)]; return W
def top4(W): o = np.argsort(-W, -1)[..., :4]; w = np.take_along_axis(W, o, -1); return o, w / np.maximum(w.sum(-1, keepdims=True), 1e-9)
def tris(P, U, W, F): j, w = top4(W); out.p.append(P); out.u.append(U); out.j.append(j); out.w.append(w); out.f.append(F + out.n); out.n += len(P)
class Tube:
    """Rings round a limb or the trunk. X: which column of the picture every point wears; half: only its better side is used, on both."""
    def __init__(s, k, K, rows, X, smooth=2., seats=None, lo=0.):
        s.K, s.rows = K, rows; s.S = X if seats is None else seats; s.lo = lo; s.P = gaussian_filter1d(M0.p[k].reshape(-1, K, 3), smooth, axis=0, mode='nearest'); s.W = dense(M0.j[k].reshape(-1, K, 4), M0.w[k].reshape(-1, K, 4)); s.X = X; P = s.P
        a = np.gradient(P, axis=0); b = np.gradient(np.concatenate([P[:, -2:-1], P, P[:, 1:2]], 1), axis=1)[:, 1:-1]; n = np.cross(a, b); c = P - P[:, :-1].mean(1, keepdims=True); n *= np.sign((n * c).sum()); s.N = n / np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9)
    def at(s, r, ph):
        i = I(r, s.rows, np.arange(len(s.rows))); k = (ph % (2 * pi)) / (2 * pi) * (s.K - 1); g = lambda M: np.stack([map_coordinates(M[..., c], [i, k], order=1, mode='nearest') for c in range(M.shape[2])], -1); n = g(s.N); return g(s.P), n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9), g(s.W)
    def seat(s, p, back=False):
        """A point of the drawing -> row, angle, and how far it reaches past the edge of the limb."""
        X, r = toX(p[:, 0]), toR(p[:, 1]); i = np.clip(I(r, s.rows, np.arange(len(s.rows))), 0, len(s.rows) - 1.001); i0 = i.astype(int); f = (i - i0)[:, None]; h = s.K // 2 + 1; g = int(round(s.lo / pi * (h - 1))); row = s.S[i0, g:h] * (1 - f) + s.S[i0 + 1, g:h] * f; ang = np.linspace(0, pi, h)[g:]; ph = np.array([I(x, q, ang) for x, q in zip(X, row)]); ex = np.minimum(X - row[:, 0], 0) * (s.lo == 0) + np.maximum(X - row[:, -1], 0); return r, (2 * pi - ph if back else ph), ex * PX
def worn(k, K): return M0.u[k].reshape(-1, K, 2)[..., 0] * 1024 / 2.5 + 88
flip = lambda X: (lambda K: X[:, ((K - 1) // 2 - np.arange(K)) % (K - 1)])(X.shape[1])            # as in a mirror, left for right
rT, rA, rL = np.arange(27, 207, 3.), np.arange(27, 178, 2.5), np.arange(186, 349, 3.)
def halves(X, mid):                                                               # the trunk: from the middle outwards, the picture's right on both sides
    h = X.shape[1] // 2; q = np.abs(np.linspace(-1, 1, h + 1)); R = X[:, h:h + 1]; R = np.maximum(R, X[:, :h + 1].max(1, keepdims=True)); f = mid[:, None] + (R - mid[:, None]) * q ** .92; return np.concatenate([f, f[:, ::-1][:, 1:]], 1)
MID = lambda r: toX(I(frR(r), [200, 300, 420, 620, 1030], [728, 717, 718, 721, 721])); XT = halves(worn(0, 41), MID(rT)); TR = Tube(0, 41, rT, XT, lo=pi / 2)
arms = [k for k, n in enumerate(sizes) if n == 61 * 27]; legs = [k for k, n in enumerate(sizes) if n == 55 * 29]; boots = [k + 1 for k in legs]; sk = [k for k, n in enumerate(sizes) if k > boots[-1] and n % 57 == 0][0]
XA, XL = worn(arms[1], 27), worn(legs[1], 29); yl = frR(rL); yl = np.where(yl < 890, 890 + (890 - yl) * .45, yl); li = I(yl, [880, 960, 1060, 1170, 1260, 1340, 1420, 1500], [842, 846, 868, 902, 922, 948, 962, 966]); lo_ = I(yl, [880, 1000, 1100, 1180, 1300, 1400, 1500], [1000, 1004, 1006, 1056, 1056, 1046, 1062]); XL = toX(li)[:, None] + (toX(lo_) - toX(li))[:, None] * (lambda q: (1 - np.cos(q * pi)) / 2 * .5 + .5 * q)(1 - np.abs(1 - np.linspace(0, 2, 29)))[None]; ARM = [Tube(arms[0], 27, rA, flip(XA), seats=XA), Tube(arms[1], 27, rA, XA)]; LEG = [Tube(legs[0], 29, rL, flip(XL), seats=XL), Tube(legs[1], 29, rL, XL)]
rS = 148 + 4. * np.arange(sizes[sk] // 57); XS = (M0.u[sk].reshape(-1, 57, 2)[..., 0] * 1024 - 522) / 496 * 156 + 112; SK = Tube(sk, 57, rS, halves(XS, MID(rS)), 1., lo=pi / 2)
# the tubes themselves: what shows between the plates. The knees and the elbows keep some of the drawing's depth.
def skinned(t, amp, r0=0, r1=999, step=1, ys=None):
    m = np.flatnonzero((t.rows >= r0) & (t.rows <= r1))[::step]; r = np.broadcast_to(t.rows[m][:, None], t.X[m].shape); a = np.stack([frX(t.X[m]), frR(r) if ys is None else np.broadcast_to(ys[m][:, None], r.shape)], -1); P = t.P[m] + t.N[m] * ((look(HGT, a) - .3) * amp)[..., None]; j, w = top4(t.W[m]); out.grid(P, uvA(a), j, w)
skinned(TR, .004); [skinned(a, .0035) for a in ARM]; [skinned(l, .004, ys=yl) for l in LEG]
for k in range(len(sizes)):                                                       # the boots and the gloves, as they are, from the drawing
    if k in boots or (k > arms[0] and k < legs[0] and k not in arms and sizes[k] % 11 == 0 and sizes[k] <= 66):
        u = M0.u[k]; a = np.stack([frX(u[:, 0] * 1024 / 2.5 + 88), frR(u[:, 1] * 1024 / 2.65)], -1)
        if k in boots: q = M0.p[k].reshape(19, 21, 3); t = np.r_[0, np.linspace(0, 1, 17), 1][:, None]; lo, hi = q[..., 1].min(1, keepdims=True), q[..., 1].max(1, keepdims=True); f = (q[..., 1] - lo) / np.maximum(hi - lo, 1e-6); top = I(t, [0, .25, .45, .62, .8, 1], [1452, 1446, 1470, 1496, 1512, 1556]); bot = I(t, [0, .3, .5, 1], [1580, 1584, 1592, 1598]); a = np.stack([np.broadcast_to(696 - 246 * t, f.shape), bot + (top - bot) * f], -1).reshape(-1, 2)      # the boot that is seen from its side
        else: a[:, 0] = np.where(a[:, 0] < 800, 1130 + (a[:, 0] - a[:, 0].mean()) * 1., a[:, 0])
        out.p.append(M0.p[k]); out.u.append(uvA(a)); out.j.append(M0.j[k]); out.w.append(M0.w[k]); out.f.append(M0.f[k] - sum(sizes[:k]) + out.n); out.n += sizes[k]

# ------------------------------------------------------------------ how a plate is cut
def cut(poly, step, holes=0):
    """Outline -> points (those of the edge first), triangles."""
    q = np.r_[poly, poly[:1]]; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; B = [];
    for a, b in zip(q[:-1], q[1:]): n = max(1, int(round(np.linalg.norm(b - a) / step))); B += [a + (b - a) * i / n for i in range(n)]
    B = np.array(B); m = np.zeros((HA, WA), np.uint8); cv2.fillPoly(m, [np.int32(poly * 8)], 1, cv2.LINE_8, 3); e = distance_transform_edt(m); x, y = np.meshgrid(np.arange(poly[:, 0].min(), poly[:, 0].max(), step), np.arange(poly[:, 1].min(), poly[:, 1].max(), step * .87)); x = x + step * .5 * (np.arange(len(x))[:, None] % 2); G = np.c_[x.ravel(), y.ravel()]; g = e[np.clip(G[:, 1].astype(int), 0, HA - 1), np.clip(G[:, 0].astype(int), 0, WA - 1)]; G = G[g > step * .55]
    p = np.r_[B, G]; F = Delaunay(p).simplices; c = p[F].mean(1); F = F[(m[c[:, 1].astype(int), c[:, 0].astype(int)] > 0)]; d1, d2 = p[F[:, 1]] - p[F[:, 0]], p[F[:, 2]] - p[F[:, 0]]; cr = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; F = F[np.abs(cr) > 1e-3]; return p, len(B), F, e[np.clip(p[:, 1].astype(int), 0, HA - 1), np.clip(p[:, 0].astype(int), 0, WA - 1)]
def turned(P, F, N): c = np.einsum('ij,ij->i', np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), N[F].mean(1)).sum(); return F if c > 0 else F[:, ::-1]
def lay(t, poly, off, step=15, fit=None, thick=.007, amp=.004, mirror=False, back=False, W=None, grow=None):
    """A plate that lies on a tube: `off` above it, bent down along its edge."""
    p, nb, F, e = cut(poly, step); r, ph, ex = t.seat(p if fit is None else fit(p), back); ph = (pi - ph) if mirror else ph; P, N, w = t.at(r, ph); o = off(p) if callable(off) else off; P = P + N * (o + (look(HGT, p) * amp) * np.clip(e / 12, 0, 1) + .0018 * np.exp(-(e - 7) ** 2 / 24))[:, None]; P[:, 2] += (ex if mirror else -ex)
    if grow is not None: P = P + grow(p, mirror)
    q = P[:nb] - N[:nb] * thick; i = np.arange(nb); k = (i + 1) % nb; F = turned(P, F, N); rim = np.r_[np.c_[i, k, k + len(P)], np.c_[i, k + len(P), i + len(P)]]; c = P[:nb].mean(0); nr = np.cross(P[rim[:, 1] % len(P)] - P[rim[:, 0] % len(P)], np.r_[q[k] - P[i], q[k] - P[i]]); s = (nr * (P[rim[:, 0] % len(P)] - c)).sum(); rim = rim if s > 0 else rim[:, ::-1]
    if W is not None: w = np.zeros_like(w); [w.__setitem__((slice(None), b), v) for b, v in W.items()]
    tris(np.r_[P, q], uvA(np.r_[p, p[:nb]]), np.r_[w, w[:nb]], np.r_[F, rim]); return P
def shell(poly, frame, D, step=15, lid=False, amp=.005, W=None, inner=0., dome=None, back=1., spikes=False):
    """A plate that goes round a limb: its front is the drawing, its back is the front again; both meet along the outline, so points stay thin and sharp."""
    p, nb, F, e = cut(poly, step); ys = np.arange(int(poly[:, 1].min()), int(poly[:, 1].max()) + 1); m = np.zeros((HA, WA), np.uint8); cv2.fillPoly(m, [np.int32(poly)], 1); xl = np.array([np.flatnonzero(m[y])[0] if m[y].any() else 0 for y in ys], float); xr = np.array([np.flatnonzero(m[y])[-1] if m[y].any() else 0 for y in ys], float); a, b = I(p[:, 1], ys, xl), I(p[:, 1], ys, xr); c = a + (b - a) * (.5 - inner * .3); t = np.where(p[:, 0] > c, (p[:, 0] - c) / np.maximum(b - c, 1), (c - p[:, 0]) / np.maximum(c - a, 1) * (1 - inner)); d = np.sqrt(np.clip(1 - t ** 2, 0, 1))
    d = d * np.minimum(D(p[:, 1]), (b - a) * K_ * PX * .9 + .004)
    if spikes: xs = np.arange(int(poly[:, 0].min()), int(poly[:, 0].max()) + 1); yt = np.array([np.flatnonzero(m[:, x])[0] if m[:, x].any() else 0 for x in xs], float); k = sm(955, 1010, p[:, 0]); d = d * (1 - k + k * np.sqrt(np.clip((p[:, 1] - I(p[:, 0], xs, yt)) / 26, .0004, 1)))      # front and back meet in the points along the top
    if dome is not None: d = d * np.sqrt(np.clip(1 - np.clip((dome[1] - p[:, 1]) / (dome[1] - dome[0]), 0, .995) ** 2, 0, 1))
    rel = look(HGT, p) * amp * np.clip(e / 14, 0, 1)
    q = np.stack([c + np.where(p[:, 0] > c, b - c, c - a) * (lambda k: .5 * k + .5 * np.sign(k) * np.arcsin(np.abs(k)) / (pi / 2))(np.clip(np.where(p[:, 0] > c, (p[:, 0] - c) / np.maximum(b - c, 1), -(c - p[:, 0]) / np.maximum(c - a, 1)), -1, 1)), p[:, 1]], -1)
    for side in (1, -1):
        P, w = frame(p, side * ((d + rel) * (1 if side > 0 else back))); N = np.zeros_like(P); N[:, 0] = side; tris(P, uvA(q), w, turned(P, F, N)); ends = (P, w, ends[0]) if side < 0 else (P,)
    if lid:
        i = np.arange(nb); k = (i + 1) % nb; Ed = p[k] - p[i]; ar = np.sum(p[i, 0] * p[k, 1] - p[k, 0] * p[i, 1]); up = Ed[:, 0] * np.sign(ar); ok = (up > -.45 * np.linalg.norm(Ed, axis=1)) & (np.minimum(d[i], d[k]) > .006); a_, b_ = ends[2][:nb], ends[0][:nb]; mid = (a_ + b_) / 2 + [0, .010, 0]; i, k = i[ok], k[ok]; V = np.r_[a_, mid, b_]; F2 = np.concatenate([np.r_[np.c_[i + o, k + o, k + o + nb], np.c_[i + o, k + o + nb, i + o + nb]] for o in (0, nb)]); N2 = V - V.mean(0) + [0, .05, 0]; tris(V, uvA(np.r_[p[:nb], p[:nb] + [22, 26], p[:nb]]), np.r_[w[:nb], w[:nb], w[:nb]], turned(V, F2, N2))

# ------------------------------------------------------------------ the trunk
S1 = lambda u: np.abs(2 * u - 1); bell = lambda x, w: np.exp(-(x / w) ** 2)
BREAST = L_('719,262 742,238 748,212 800,204 850,186 885,214 906,246 932,276 925,322 931,368 952,402 968,428 962,470 946,506 904,498 862,480 838,470 806,436 768,400 748,378 730,350 719,330')
chest = lambda p: .0085 + .012 * bell(p[:, 0] - 835, 85) * bell(p[:, 1] - 352, 72)
BELT = L_('719,716 742,690 770,657 802,666 832,640 880,616 962,596 958,556 936,549 880,574 830,600 790,612 752,628 719,604')
for m in (False, True): lay(TR, BREAST, chest, 14, mirror=m); lay(TR, BREAST, .006, 24, mirror=m, back=True); lay(TR, BELT, .0135, 14, mirror=m); lay(TR, BELT * [1, .25] + [0, 445], .0125, 22, mirror=m, back=True)
ph = np.linspace(0, 2 * pi, 49); c_, s_ = np.cos(ph), np.sin(ph); fr = np.clip(s_, 0, 1); prof = np.array([[.062, 0], [.0545, .25], [.0540, .55], [.0555, .90], [.0580, .97], [.0575, 1.03], [.0550, 1.0], [.0530, .85], [.0520, .45], [.0500, .1]]); P = np.zeros((10, 49, 3))
for q, (w, y) in enumerate(prof): P[q, :, 0] = .084 + s_ * w * np.where(s_ > 0, 1.36, 1.04); P[q, :, 2] = c_ * w; P[q, :, 1] = .322 + y * (.064 - .030 * fr ** 2 + .004 * np.abs(c_)) - .006 * fr
W = np.zeros((10, 49, B0)); W[..., 3], W[..., 4] = .75, .25; j, w = top4(W); a = np.zeros((10, 49, 2)); a[..., 0] = 818 + 70 * np.abs(((ph / pi * 2) % 2) - 1); a[..., 1] = np.array([192, 180, 165, 140, 132, 126, 112, 112, 110, 105])[:, None] - (a[..., 0] - 818) * .35; out.grid(P, uvA(a), j, w)
def gem(p, n, r, W, tl):
    n = n / np.linalg.norm(n); e2 = np.array([0, 1., 0]) - n * n[1]; e2 /= np.linalg.norm(e2); e1 = np.cross(e2, n); a = np.linspace(0, 2 * pi, 17)[None]
    def disc(rr, hh, tile_, sq): rr, hh = np.array(rr)[:, None], np.array(hh)[:, None]; m = 1 / (np.abs(np.cos(a)) ** sq + np.abs(np.sin(a)) ** sq) ** (1 / sq); x, y = np.cos(a) * m * rr, np.sin(a) * m * rr * 1.55; q = p + (x * r)[..., None] * e1 + (y * r)[..., None] * e2 + (hh * r)[..., None] * n; w = np.broadcast_to(W, (*q.shape[:2], B0)); j, ww = top4(w); out.grid(q, uvT(tile_, .5 + x * .42, .5 - y / 1.55 * .42), j, ww)
    disc([1.55, 1.5, 1.35, 1.15, 1.05, 1.0], [-.5, .25, .48, .48, .3, .1], 'plain', 1.15); disc([1.05, 1.0, .72, .02], [.1, .42, .85, .95], tl, 1.15)
def spot(t, x, y, off, mirror=False): r, a, _ = t.seat(np.array([[x, y]], float)); p, n, w = t.at(r, pi - a if mirror else a); return p[0] + n[0] * off, n[0], w[0]
for x, y, off, r, tl in ((719, 306, .014, .0078, 'violet'), (719, 408, .010, .0060, 'violet'), (720, 634, .019, .0072, 'red')): p, n, w = spot(TR, x, y, off); gem(p, n, r, w, tl)

# ------------------------------------------------------------------ what hangs from the belt
TAB = L_('653,640 653,952 668,975 675,1000 683,960 700,988 721,1036 745,1000 760,978 764,1022 778,985 788,948 800,950 800,664 760,680 721,720 690,690')
def hang(p, front):                                                               # the tabard is flat and falls straight
    r = toR(p[:, 1]); P, N, w = SK.at(np.maximum(r, 150), np.full(len(p), pi / 2 * (1 if front else 3))); P[:, 2] = -(p[:, 0] - 724) * K_ * PX * 1.02; g = 1 if front else -1; top = TR.at(np.full(1, 152.), np.full(1, pi / 2 * (1 if front else 3)))[0][0, 0]; P[:, 0] = top + g * (.012 + .016 * np.clip((p[:, 1] - 640) / 400, 0, 1) - 4. * P[:, 2] ** 2); return P, w
for front in (True, False):
    p, nb, F, e = cut(TAB, 15); P, w = hang(p, front); g = 1 if front else -1; N = np.zeros_like(P); N[:, 0] = g; P = P + N * (look(HGT, p) * .003)[:, None]; F = turned(P, F, N); q = P - N * .006; tris(np.r_[P, q], uvA(np.r_[p, p]), np.r_[w, w], np.r_[F, F[:, ::-1] + len(P)])
TAS1 = L_('818,652 850,628 905,606 934,602 962,634 985,690 1002,742 1022,790 1042,850 1018,846 960,816 930,790 905,766 870,756 848,748 834,712 822,682')
TAS2 = L_('852,752 905,762 962,812 1032,842 1048,952 1010,930 962,878 926,848 914,872 884,834 868,798')
def swing(poly, off, m, b):                                                       # they stand away from the hip and sweep outwards, as they are drawn
    p, nb, F, e = cut(poly, 14); g = -1 if b else 1; z = (p[:, 0] - 722) * K_ * PX * .94; r = toR(p[:, 1]); y = I(r, [22, 200, 290], [.362, -.03, -.27]); d = np.clip((p[:, 1] - 620) / 330, 0, 1); D = .083 + .038 * d ** .8 + off * (.35 + .65 * d); x = D * np.sqrt(np.clip(1 - (z / (.198 + off)) ** 2, .02, 1)) + look(HGT, p) * .003; P = np.stack([.088 + g * x, y, z * (1 if m else -1)], -1); N = np.stack([g * x / D, 0 * z, P[:, 2] / .19], -1); N /= np.linalg.norm(N, axis=1)[:, None]
    leg = .55 * sm(0, .8, d); w = np.zeros((len(p), B0)); w[:, 0] = 1 - leg; w[:, 36 if m else 32] = leg; F = turned(P, F, N); q = P - N * .006; i = np.arange(nb); k = (i + 1) % nb; rim = np.r_[np.c_[i, k, k + len(P)], np.c_[i, k + len(P), i + len(P)]]; tris(np.r_[P, q], uvA(np.r_[p, p]), np.r_[w, w], np.r_[F, F[:, ::-1] + len(P), rim])
for m in (False, True):
    for b in (False, True): swing(TAS2, .000, m, b); swing(TAS1, .011, m, b)

# ------------------------------------------------------------------ shoulders, arms, legs
PAD1 = L_('1011,91 990,96 968,106 948,132 930,158 912,180 903,205 902,232 888,232 892,248 912,258 934,262 950,256 950,276 962,292 985,302 1003,301 1020,290 1036,270 1060,256 1100,250 1132,250 1158,252 1172,230 1182,210 1160,217 1134,219 1120,206 1112,190 1103,181 1114,166 1123,150 1108,158 1090,165 1070,156 1056,148 1040,140 1023,136 1014,112')
PAD2 = L_('1004,296 1030,300 1052,316 1075,328 1105,334 1140,341 1168,343 1184,337 1170,322 1155,304 1147,288 1163,264 1150,250 1130,226 1040,226 1000,262')
PAD3 = L_('1018,300 1034,328 1052,350 1080,364 1110,374 1140,379 1168,374 1156,358 1143,340 1140,310 1100,290 1040,280')
UP = L_('985,330 1080,364 1138,380 1148,430 1150,480 1112,478 1080,470 1046,498 1030,470 1000,420 984,372')
VAM = L_('1047,580 1080,565 1105,545 1130,515 1158,482 1195,450 1190,478 1194,500 1192,520 1199,534 1215,535 1203,552 1197,574 1201,600 1194,628 1180,650 1178,690 1184,730 1199,772 1184,779 1168,770 1144,752 1115,745 1086,746 1087,705 1078,676 1070,650 1056,622')
KNEE = L_('927,1034 962,1062 1012,1107 1003,1150 990,1190 968,1245 938,1222 912,1194 896,1150 892,1092')
GRV = L_('884,1172 905,1215 940,1254 975,1300 1000,1246 1032,1202 1057,1150 1068,1180 1076,1240 1066,1310 1054,1380 1056,1420 1064,1470 1066,1522 1056,1508 1040,1490 1010,1481 980,1490 962,1506 947,1524 953,1450 952,1400 938,1340 912,1270 892,1220')
for k in (0, 1):
    sg = [1, -1][k]; m = k == 0; arm, leg = ARM[k], LEG[k]; U_, F_, B_, H_ = ((20, 21, 22, 19), (7, 8, 9, 6))[k]; T, Sh, Ft = ((36, 37, 38), (32, 33, 34))[k]
    cx = lambda t, y: (lambda C: [I(toR(y), t.rows, C[:, q]) for q in range(3)])(t.P[:, :-1].mean(1)); mx = lambda t, y: I(toR(y), t.rows, frX((t.X[:, 0 if k else -1] + t.X[:, t.K // 2]) / 2)) if False else I(toR(y), t.rows, frX((t.X[:, :t.K // 2 + 1].min(1) + t.X[:, :t.K // 2 + 1].max(1)) / 2))
    def on(t, scale=1.):
        def f(p, d): x, y, z = cx(t, p[:, 1]); _, _, w = t.at(toR(p[:, 1]), np.where(d > 0, pi / 2, 3 * pi / 2)); return np.stack([x + d, y, z + sg * (p[:, 0] - mx(t, p[:, 1])) * K_ * PX * scale], -1), w
        return f
    deep = lambda t, o: (lambda y: I(toR(y), t.rows, np.ptp(t.P[:, :, 0], axis=1) / 2) + o)
    def shoulder(wU, o=0.):                                                       # the shoulder has a place of its own, and the outside of it leans outwards
        def f(p, d): w = np.zeros((len(p), B0)); w[:, U_] = wU; w[:, 3] = .16; w[:, H_] = .84 - wU; y = .376 - (p[:, 1] - 118) * K_ * PX * .88; return np.stack([.084 + d, y, sg * (.139 + (p[:, 0] - 1010) * K_ * PX * .76)], -1), w
        return f
    shell(PAD3, shoulder(.70), lambda y: 0 * y + .054, 14, spikes=True); shell(PAD2, shoulder(.60), lambda y: 0 * y + .060, 13, inner=.25, spikes=True); shell(PAD1, shoulder(.50), lambda y: 0 * y + .066, 12, inner=.42, dome=(88, 235), amp=.007, lid=True, spikes=True)
    lay(arm, UP, .0055, 15, mirror=m); lay(arm, UP, .0055, 18, mirror=m, back=True)
    shell(VAM, on(arm), deep(arm, .0095), 13, amp=.004)
    lay(leg, KNEE, lambda p: .011 + .022 * np.clip(1 - np.abs(p[:, 0] - 950) / 60 - np.abs(p[:, 1] - 1125) / 125, 0, 1) ** .8, 12, fit=lambda p: (p - [950, 1130]) * [.66, .92] + [938, 1128], thick=.015, mirror=m); shell(GRV, on(leg), deep(leg, .0095), 15, amp=.005)

# ------------------------------------------------------------------ the cape: wide, gold, with the hem of the drawing
n, K = 46, 81; v = np.linspace(0, 1, n)[:, None]; u = np.linspace(-1, 1, K)[None]; au = np.abs(u); P = np.zeros((n, K, 3)); wide = I(v, [0, .08, .30, .6, 1], [.105, .150, .190, .245, .305]); cu = I(v, [0, .1, .4, 1], [-.010, -.030, -.064, -.105]); fold = np.cos(u * pi * 6.5 + .5 * np.sin(v * 3)) * I(v, [0, .1, 1], [.002, .008, .024]) * (.7 + .3 * np.cos(u * 11)); low = -.468
P[..., 2] = u * wide + .004 * v * np.sin(u * pi * 13); P[..., 0] = cu + fold + .075 * au ** 2.2 * I(v, [0, .3, 1], [.9, .85, .8]); P[..., 1] = .345 - .03 * u ** 2 * (1 - v) + (low - .345) * v; vv = np.broadcast_to(v, (n, K)); j, w = AR.skin(n, K, [(3, sm(.3, .05, vv)), (40, sm(.05, .3, vv) * sm(.75, .4, vv)), (41, sm(.4, .75, vv))])
uvC = lambda a, v: np.stack([(CAPE[0] + 4 + a * (CAPE[2] - 8)) / A, (CAPE[1] + 3 + v * (CAPE[3] - 6)) / A], -1); out.grid(P, uvC(np.broadcast_to(au, (n, K)), vv), j, w, sheet=True)

# ------------------------------------------------------------------ the sheet
C = np.zeros((A, A, 3), np.float32); H = np.zeros((A, A), np.float32); al = np.full((A, A), 255, np.float32); y, x = np.mgrid[0:A, 0:A].astype(np.float32); sx, sy = x / AS + AX, y / AS + AY
even = gaussian_filter(lum, 60); WARM = np.array([1.06, .83, .47], np.float32); white = sm(.50, .18, (COL.max(2) - COL.min(2)) / np.maximum(COL.max(2), 1)) * sm(70, 150, lum); keep = sm(24, 6, np.hypot(np.arange(WA)[None] - 719, (np.arange(HA)[:, None] - 306) * .7)); COL = COL * (1 - white[..., None]) + lum[..., None] * WARM * white[..., None]; COL = COL * (1 - .42 * sm(130, 245, lum))[..., None]; shade = sm(95, 25, lum)[..., None]; COL = COL * (1 - .4 * shade) + (np.array([44, 28, 9], np.float32) + lum[..., None] * np.array([1.12, .80, .38], np.float32)) * .4 * shade; COL = np.clip(COL + (COL - gaussian_filter(COL, (3, 3, 0))) * .55, 0, 255); lm = COL @ np.array([.3, .59, .11], np.float32); RAMP = np.stack([I(lm, [0, 25, 90, 140, 185, 235], q) for q in ([6, 36, 128, 178, 212, 240], [3, 20, 80, 118, 156, 196], [1, 6, 20, 34, 62, 104])], -1).astype(np.float32); COL = COL * .22 + RAMP * .78; LIT = COL * (np.clip(120 / np.maximum(even, 25), .6, 1.7) ** .35)[..., None]                                          # the light that is drawn in is evened out a little: the game has its own
def pick(M, x, y): return cv2.remap(M.astype(np.float32), x.astype(np.float32), y.astype(np.float32), cv2.INTER_LANCZOS4 if M.ndim > 2 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
f = x < 1010; C[f] = pick(LIT, sx, sy)[f]; H[f] = pick(NRM, sx, sy)[f]
# the cape, from the strip beside his left arm: between the leg and the hem's outer edge
X0, Y0, w, h = CAPE; v, u = np.mgrid[0:h, 0:w].astype(np.float32); u, v = u / w, v / h; ya = 960 + 470 * v ** .9; xo = I(ya, [900, 960, 1040, 1150, 1250, 1350, 1430], [1232, 1258, 1290, 1330, 1362, 1395, 1402]).astype(np.float32); xi = I(ya, [900, 1140, 1200, 1430], [1085, 1085, 1090, 1100]).astype(np.float32); t = np.where(u > .42, (u - .42) / .58, np.abs(.42 - u) / .58); xa = xi + (xo - xi) * t; C[Y0:Y0 + h, X0:X0 + w] = (lambda q: np.array([88, 58, 16], np.float32) + np.array([130, 98, 40], np.float32) * sm(0, 190, q)[..., None])(np.maximum(pick(lum, xa, ya), 0)); H[Y0:Y0 + h, X0:X0 + w] = pick(HGT, xa, ya) * .7
hem = I(u, [0, .02, .05, .14, .22, .30, .40, .50, .56, .62, .72, .80, .88, .93, 1], [.70, .80, .885, .91, .875, .90, .87, .93, .965, .90, .875, .90, .985, .995, .90]); al[Y0:Y0 + h, X0:X0 + w] = 255 * np.clip((hem - v) * 220 + .5, 0, 1); d = np.minimum((hem - v) * 1.55, (1 - u) * .6 + 0.0); trim = sm(.022, .016, d) * sm(-.004, .004, d); C[Y0:Y0 + h, X0:X0 + w] = C[Y0:Y0 + h, X0:X0 + w] * (1 - trim[..., None]) + np.array([226, 172, 74], np.float32) * trim[..., None]; H[Y0:Y0 + h, X0:X0 + w] += trim * .6
for n_, a, b in (('violet', [34, 16, 96], [150, 136, 250]), ('red', [90, 6, 10], [245, 70, 60]), ('plain', [150, 98, 32], [214, 158, 66])):
    X1, Y1, w, h = TILE[n_]; v, u = np.mgrid[0:h, 0:w] / h; q = np.clip(1 - np.abs(u - .5) - np.abs(v - .5), 0, 1); C[Y1:Y1 + h, X1:X1 + w] = np.array(a) + (np.array(b) - np.array(a)) * q[..., None]
L = C @ np.array([.3, .59, .11], np.float32); sat = (C.max(2) - C.min(2)) / np.maximum(C.max(2), 1); gold = sm(26, 74, L) * sm(.12, .40, sat); stone = np.zeros((A, A), bool)
for n_ in ('violet', 'red'): X1, Y1, w, h = TILE[n_]; stone[Y1:Y1 + h, X1:X1 + w] = True
capeM = np.zeros((A, A), bool); capeM[CAPE[1]:CAPE[1] + CAPE[3], CAPE[0]:CAPE[0] + CAPE[2]] = True
ro = np.where(stone, .12, np.where(capeM, .66 - .12 * gold, .70 - .36 * gold - .08 * sm(110, 200, L))); me = np.where(stone, .1, np.where(capeM, .25 * gold, .08 + .70 * gold))
hh = gaussian_filter(H, .9).astype(np.float32); dx, dy = cv2.Sobel(hh, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(hh, cv2.CV_32F, 0, 1, ksize=3); N = np.dstack([-dx * .34, dy * .34, np.ones_like(hh)]); N /= np.linalg.norm(N, axis=2)[..., None]
Image.fromarray(np.dstack([np.clip(C, 0, 255), al]).astype(np.uint8), 'RGBA').save(OUT + '/sunking.png'); Image.fromarray(((N * .5 + .5) * 255).astype(np.uint8)).save(OUT + '/sunking-n.png'); Image.fromarray((np.dstack([np.zeros_like(ro), ro, me]) * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(OUT + '/sunking-m.png')
p, uv, j, w, f = (np.concatenate(q) for q in (out.p, out.u, out.j, out.w, out.f)); fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); part = np.repeat(np.arange(len(out.p)), [len(q) for q in out.p]); key = np.unique(np.c_[np.round(p, 5), part], axis=0, return_inverse=True)[1].reshape(-1); nn = np.zeros((key.max() + 1, 3)); [np.add.at(nn, key[f[:, k]], fn) for k in range(3)]; nn = nn[key]; nn /= np.maximum(np.linalg.norm(nn, axis=1), 1e-9)[:, None]
for k, q, t in [('p', p, np.float32), ('n', nn, np.float32), ('u', uv, np.float32), ('j', j, np.uint8), ('w', w, np.float32), ('f', f, np.uint16)]: q.astype(t).tofile(f'{OUT}/sunking.{k}')
assert len(p) < 65536 and np.isfinite(p).all(); json.dump({'name': 'sunking', 'cape': True, 'metal': 1, 'rough': 1, 'glow': .1, 'size': 2048, 'fine': 1024, 'grain': .3}, open(OUT + '/sunking.json', 'w')); print('sunking', len(p), len(f))
