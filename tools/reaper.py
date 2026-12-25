"""python3 tools/reaper.py <work folder>   then   node tools/armour.mjs <work folder>

The Reaper, cut out of his picture. tools/reaper/art.webp is the owner's drawing, four times as large; depth.png says how near every
point of it is. The drawn man and the body that tools/armour.py makes have the same proportions, so a point (x, y) of the drawing
stands at height Y(y), and Z(x) to the side; each piece below only says how far forward it lies. It wears the drawing itself.
The picture's right side, which shows the most, is worn on both sides."""
import sys, os, json
import numpy as np, cv2
from scipy.ndimage import gaussian_filter, gaussian_filter1d, distance_transform_edt
from scipy.spatial import Delaunay, cKDTree
from PIL import Image
import armour as AR
from armour import Mesh, sm, pi, OUT
I = np.interp; A = 2048; B0 = 42; HERE = os.path.dirname(os.path.abspath(__file__)); L_ = lambda s: np.array([[float(q) for q in p.split(',')] for p in s.split()])
S_ = .000669; Y = lambda y: .5835 - S_ * np.asarray(y, float); iY = lambda h: (.5835 - np.asarray(h, float)) / S_; XC = 777.; CX = .086

# ------------------------------------------------------------------ the drawing
ART = np.asarray(Image.open(HERE + '/reaper/art.webp').convert('RGB')).astype(np.float32); HA, WA = ART.shape[:2]
DEP = cv2.resize(cv2.imread(HERE + '/reaper/depth.png', -1).astype(np.float32) / 65535, (WA, HA), interpolation=cv2.INTER_CUBIC)
paper = ((ART.min(2) > 196) & (ART.max(2) - ART.min(2) < 26)).astype(np.uint8); n_, lab = cv2.connectedComponents(paper, connectivity=4); yy, xx = np.mgrid[0:HA, 0:WA]; rags = (yy > 740) & ((xx < 560) | (xx > 1155) | (yy > 1260)); edge = (set(np.unique(np.r_[lab[40], lab[:, 20], lab[:, -20]])) | set(np.unique(lab[rags]))) - {0}; FIG = ~np.isin(lab, list(edge)); FIG[:14] = False; FIG[1630:] = False
near = distance_transform_edt(~(cv2.erode(FIG.astype(np.uint8), np.ones((5, 5))) > 0), return_indices=True)[1]; COL = ART[near[0], near[1]]                       # the colour goes on past the edge
lum = COL @ np.array([.3, .59, .11], np.float32); REL = DEP[near[0], near[1]]; REL = REL - gaussian_filter(REL, 30); REL = np.clip(REL / (REL[FIG].std() * 2.2), -1, 1); lg = np.log(lum + 12); fineL = gaussian_filter(lg, 1.2) - gaussian_filter(lg, 7); HGT = np.clip(REL * .5 + np.clip(fineL / .5, -1, 1) * .5, -1, 1)
# the clasps are lifted off the cloth and kept in the empty corner at the top left, for the pieces of silver; the cloth under them is filled in
PIN = [('843,405 856,384 874,390 893,386 908,391 921,411 902,424 884,433 862,422', (545, 14)), ('883,434 900,440 918,460 918,470 902,470 900,484 886,486 864,464 862,446', (545, 74)), ('645,404 658,396 676,396 692,389 707,403 703,416 676,431 666,433 650,420', (545, 136)), ('635,455 650,441 672,436 686,447 680,470 664,484 642,476', (545, 190)),
       ('828,772 836,757 850,751 866,755 878,772 876,790 862,803 846,797', (408, 14)), ('842,822 856,811 872,818 880,834 879,850 886,866 880,884 864,889 848,882 846,862 838,846', (408, 78)), ('850,888 878,884 890,930 882,939 862,936 854,920', (408, 166)), ('652,756 668,748 676,760 690,768 688,784 672,798 652,794 645,776', (472, 14)), ('636,822 650,812 656,804 664,816 677,812 680,836 668,852 648,859 634,846', (472, 74)), ('640,866 658,858 660,880 650,914 644,950 634,944 630,908', (472, 136))]
PIN = [(L_(s), np.array(d, float) - L_(s).min(0) + 4) for s, d in PIN]; gone, kept = np.zeros((HA, WA), np.uint8), np.zeros((HA, WA), np.uint8); keep = [(P_, D_, *[M[int(P_[:, 1].min()) - 4:int(P_[:, 1].max()) + 5, int(P_[:, 0].min()) - 4:int(P_[:, 0].max()) + 5].copy() for M in (COL, HGT)]) for P_, D_ in PIN]
for P_, _ in PIN: cv2.fillPoly(gone, [np.int32(P_)], 1)
gone = cv2.dilate(gone, np.ones((9, 9))); j_ = distance_transform_edt(gone, return_indices=True)[1]
for M in (COL, HGT): b_ = gaussian_filter(M[j_[0], j_[1]], (6, 6, 0) if M.ndim > 2 else 6); M[gone > 0] = b_[gone > 0]
COL[:252, 400:622] = (60, 60, 62); HGT[:252, 400:622] = 0
for P_, D_, c_, h_ in keep: x0, y0 = (P_.min(0) + D_).astype(int) - 4; COL[y0:y0 + c_.shape[0], x0:x0 + c_.shape[1]] = c_; HGT[y0:y0 + c_.shape[0], x0:x0 + c_.shape[1]] = h_; cv2.fillPoly(kept, [np.int32(P_ + D_)], 1)
lum = COL @ np.array([.3, .59, .11], np.float32)
look = lambda M, p: cv2.remap(M.astype(np.float32), p[..., 0].reshape(len(p), -1).astype(np.float32), p[..., 1].reshape(len(p), -1).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).reshape(p.shape[:-1])
# where things lie on the printed sheet: the figure from column AX on, two pieces of the cape, a plain dark spot
AX, AY, AS = 400, 0, 1.24; CR, CL = (1016, 0, 1028, 1010), (1016, 1016, 1028, 960); DARK = (1016, 1984, 1028, 60)
uvA = lambda p: np.stack([np.clip((p[..., 0] - AX) * AS, 2, 1008) / A, np.clip((p[..., 1] - AY) * AS, 2, 2030) / A], -1)
uvB = lambda r, u, v: np.stack([(r[0] + 4 + np.clip(u, 0, 1) * (r[2] - 8)) / A, (r[1] + 4 + np.clip(v, 0, 1) * (r[3] - 8)) / A], -1)

# ------------------------------------------------------------------ making pieces
out = Mesh()
def top4(W): o = np.argsort(-W, -1)[..., :4]; w = np.take_along_axis(W, o, -1); return o, w / np.maximum(w.sum(-1, keepdims=True), 1e-9)
def tris(P, U, W, F): j, w = top4(W); out.p.append(P); out.u.append(U); out.j.append(j); out.w.append(w); out.f.append(F + out.n); out.n += len(P)
def dense(j, w): W = np.zeros((*j.shape[:-1], B0)); [np.put_along_axis(W, j[..., k:k + 1].astype(int), np.take_along_axis(W, j[..., k:k + 1].astype(int), -1) + w[..., k:k + 1], -1) for k in range(4)]; return W
def bones(n, *q): W = np.zeros((*np.shape(n), B0)) if np.ndim(n) else np.zeros((n, B0)); [W.__setitem__((..., b), W[..., b] + w) for b, w in q]; return W
def cloth(P, U, W, away, thick=.0022, U2=None):
    """A piece of cloth: rows x points. Both sides are the outside of something (the inside of a sheet would be drawn as dark lining). away: the way the outside looks, as a vector or one per point."""
    R, K = P.shape[:2]; r, k = np.mgrid[0:R - 1, 0:K - 1]; a = r * K + k; F = np.stack([a, a + 1, a + K, a + 1, a + K + 1, a + K], -1).reshape(-1, 3); p = P.reshape(-1, 3); N = np.broadcast_to(away, P.shape).reshape(-1, 3); fn = np.cross(p[F[:, 1]] - p[F[:, 0]], p[F[:, 2]] - p[F[:, 0]]); F = F if np.einsum('ij,ij->i', fn, N[F].mean(1)).sum() > 0 else F[:, ::-1]
    nn = np.zeros_like(p); fn = np.cross(p[F[:, 1]] - p[F[:, 0]], p[F[:, 2]] - p[F[:, 0]]); [np.add.at(nn, F[:, q], fn) for q in range(3)]; nn /= np.maximum(np.linalg.norm(nn, axis=1), 1e-12)[:, None]; U, W = U.reshape(-1, 2), W.reshape(-1, B0); tris(p, U, W, F); tris(p - nn * thick, U if U2 is None else U2.reshape(-1, 2), W, F[:, ::-1])
def cut(poly, step):
    """Outline -> points (those of the edge first), how many are the edge, triangles, how far each is from the edge."""
    q = np.r_[poly, poly[:1]]; B = []
    for a, b in zip(q[:-1], q[1:]): n = max(1, int(round(np.linalg.norm(b - a) / step))); B += [a + (b - a) * i / n for i in range(n)]
    B = np.array(B); m = np.zeros((HA, WA), np.uint8); cv2.fillPoly(m, [np.int32(poly * 8)], 1, cv2.LINE_8, 3); e = distance_transform_edt(m); x, y = np.meshgrid(np.arange(poly[:, 0].min(), poly[:, 0].max(), step), np.arange(poly[:, 1].min(), poly[:, 1].max(), step * .87)); x = x + step * .5 * (np.arange(len(x))[:, None] % 2); G = np.c_[x.ravel(), y.ravel()]; g = e[np.clip(G[:, 1].astype(int), 0, HA - 1), np.clip(G[:, 0].astype(int), 0, WA - 1)]; G = G[g > step * .55]
    p = np.r_[B, G]; F = Delaunay(p).simplices; c = p[F].mean(1); F = F[m[c[:, 1].astype(int), c[:, 0].astype(int)] > 0]; d1, d2 = p[F[:, 1]] - p[F[:, 0]], p[F[:, 2]] - p[F[:, 0]]; F = F[np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]) > 1e-3]; return p, len(B), F, e[np.clip(p[:, 1].astype(int), 0, HA - 1), np.clip(p[:, 0].astype(int), 0, WA - 1)]
def piece(poly, xc, depth, weigh, step=16, amp=.003, thick=.004, m=1, back=False, puff=0., zk=1., at=0.):
    """A piece cut out of the drawing, seen from the front: depth(z, y) says how far forward it lies. m: -1 for the other side; back: the same behind."""
    p, nb, F, e = cut(poly, step); z = -(p[:, 0] - xc) * S_ * zk; y = Y(p[:, 1]); d = depth(z, y); g = -1 if back else 1; h = look(HGT, p + at) * amp * np.clip(e / 8, .2, 1) + puff * np.sqrt(np.clip(e / 16, 0, 1)); P = np.stack([CX + g * (d + h), y, z * m], -1); c = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])[:, 0].sum() * g; F = F if c > 0 else F[:, ::-1]
    q = P - [g * thick, 0, 0]; i = np.arange(nb); k = (i + 1) % nb; W = weigh(P); n = len(P); rim = np.r_[np.c_[i, k, k + n], np.c_[i, k + n, i + n]]; ar = np.sum(P[i, 2] * P[k, 1] - P[k, 2] * P[i, 1]); rim = rim if ar * g < 0 else rim[:, ::-1]; tris(np.r_[P, q], uvA(np.r_[p, p] + at), np.r_[W, W], np.r_[F, F[:, ::-1] + n, rim])

# ------------------------------------------------------------------ the body
M0 = AR.make(7, body=True); sizes = [len(p) for p in M0.p]; arms = [k for k, n in enumerate(sizes) if n == 61 * 27]; legs = [k for k, n in enumerate(sizes) if n == 55 * 29]; boots = [k + 1 for k in legs]; at0 = np.r_[0, np.cumsum(sizes)]
def ring(k, K, half=None):
    """The rings of a limb or the trunk, smoothed; half: as wide as this at height y."""
    P = gaussian_filter1d(M0.p[k].reshape(-1, K, 3), 2., axis=0, mode='nearest'); c = P[:, :-1].mean(1, keepdims=True)
    if half is not None: now = np.ptp(P[..., 2], axis=1) / 2; f = half(P[:, 0, 1]) / np.maximum(now, 1e-4); P = c + (P - c) * np.where(np.isfinite(f), f, 1)[:, None, None]
    return P, dense(M0.j[k].reshape(-1, K, 4), M0.w[k].reshape(-1, K, 4)), c
def bump(P, c, a, amp): n = P - c; n[..., 1] = 0; n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6); return P + n * (look(HGT, a) * amp)[..., None]
T, TW, Tc = ring(0, 41); fr = np.abs(np.linspace(-1, 1, 41) * 2); ph = np.linspace(0, 2 * pi, 41); si, co = np.sin(ph), np.cos(ph); y = iY(T[..., 1]); wide = I(y[:, 0], [340, 400, 470, 560, 640, 700, 760, 900], [70, 82, 82, 92, 118, 122, 120, 110]); mid = I(y[:, 0], [340, 480, 620, 760], [777, 775, 768, 760])
t = np.where(si >= 0, -co, -co); a = np.stack([mid[:, None] + wide[:, None] * np.sign(t) * np.abs(t) ** .9, np.clip(y, 372, 742)], -1); T = bump(T, Tc, a, .005); j, w = top4(TW); out.grid(T, uvA(a), j, w)
hull = lambda z, h: np.array([(lambda r: I(abs(q), r[0], r[1]))(HULL[int(np.clip(round((.36 - v) / .004), 0, 119))]) for q, v in zip(np.ravel(z), np.ravel(h))]).reshape(np.shape(z))
def hull_row(h): i = int(np.argmin(np.abs(T[:, 0, 1] - h))); q = T[i, 10:21]; o = np.argsort(np.abs(q[:, 2])); return np.abs(q[o, 2]), q[o, 0] - CX
HULL = [hull_row(.36 - .004 * i) for i in range(120)]
for k in arms:                                                                    # full sleeves that end in wound bracers
    P, W, c = ring(k, 27, lambda h: I(iY(h), [350, 400, 560, 630, 690, 750, 815, 838, 870], [.040, .047, .049, .050, .045, .040, .035, .037, .030])); s = np.sign(c[-1, 0, 2]); q = np.linspace(0, 2, 27); q = 1 - np.abs(1 - q); q = q if P[5, 0, 2] * s < P[5, 13, 2] * s else 1 - q; y = iY(P[..., 1]); ya = np.where(y < 600, 600 + (600 - y) * .45, y); ya = np.minimum(ya, 836)
    lo = I(ya, [560, 640, 700, 760, 836], [1012, 1016, 1048, 1066, 1070]); hi = I(ya, [560, 600, 640, 700, 760, 836], [1080, 1116, 1140, 1150, 1148, 1146]); a = np.stack([lo + (hi - lo) * (.06 + .88 * q), ya], -1); P = bump(P, c, a, .006); j, w = top4(W); out.grid(P, uvA(a), j, w)
for k in legs:                                                                    # wide trousers, bound below the knee
    P, W, c = ring(k, 29, lambda h: I(iY(h), [800, 900, 1050, 1180, 1225, 1250, 1266, 1320, 1400, 1490, 1580], [.060, .070, .076, .080, .077, .066, .050, .046, .040, .034, .034])); s = np.sign(c[-1, 0, 2]); P[..., 2] = np.where(P[..., 2] * s < .004, .004 * s, P[..., 2]); q = np.linspace(0, 2, 29); q = 1 - np.abs(1 - q); q = q if P[20, 0, 2] * s < P[20, 14, 2] * s else 1 - q; y = iY(P[..., 1]); ya = np.where(y < 1150, 1150 + (1150 - y) * .22, y); ya = np.where((y < 1150) & (ya > 1215), 1430 - ya, ya); ya = np.minimum(ya, 1492)
    lo = I(ya, [1100, 1180, 1240, 1262, 1330, 1400, 1492], [866, 878, 905, 912, 934, 950, 962]); hi = I(ya, [1100, 1180, 1240, 1262, 1330, 1400, 1492], [1000, 1030, 1040, 1040, 1044, 1042, 1048]); a = np.stack([lo + (hi - lo) * (.05 + .9 * q), ya], -1); P = bump(P, c, a, .006); j, w = top4(W); out.grid(P, uvA(a), j, w)
for k in range(len(sizes)):                                                       # the shoes, from the one that is seen from its side; the gloves
    if not (k in boots or (arms[0] < k < legs[0] and k not in arms and sizes[k] % 11 == 0 and sizes[k] <= 66)): continue
    if k in boots: q = M0.p[k].reshape(19, 21, 3); t = np.r_[0, np.linspace(0, 1, 17), 1][:, None]; lo, hi = q[..., 1].min(1, keepdims=True), q[..., 1].max(1, keepdims=True); f = (q[..., 1] - lo) / np.maximum(hi - lo, 1e-6); top = I(t, [0, .25, .45, .62, .8, 1], [1478, 1472, 1480, 1500, 1522, 1566]); bot = I(t, [0, .3, .5, 1], [1552, 1556, 1566, 1584]); a = np.stack([np.broadcast_to(684 - 232 * t, f.shape), bot + (top - bot) * f], -1).reshape(-1, 2)
    else: u = M0.u[k]; a = np.stack([1110 + (u[:, 0] - u[:, 0].mean()) * 300, 850 + (u[:, 1] - u[:, 1].min()) * 200], -1)
    out.p.append(M0.p[k]); out.u.append(uvA(a)); out.j.append(M0.j[k]); out.w.append(M0.w[k]); out.f.append(M0.f[k] - at0[k] + out.n); out.n += sizes[k]
body = np.concatenate(out.p); bodyW = np.concatenate([dense(j, w) for j, w in zip(out.j, out.w)])

# ------------------------------------------------------------------ the belt, and what hangs from it
hips = lambda P: bones(len(P), (0, 1.))
def hang(share=.6):                                                               # cloth that hangs from the belt goes with the thighs, more the lower it is
    def f(P): l = share * sm(.10, -.16, P[:, 1]); s = sm(-.04, .04, P[:, 2]); return bones(len(P), (0, 1 - l), (36, l * s), (32, l * (1 - s)))
    return f
K = 81; ph = np.linspace(0, 2 * pi, K); si, co = np.sin(ph), np.cos(ph); v = np.linspace(0, 1, 19)[:, None]; y = 622 + 128 * v; i = [int(np.argmin(np.abs(T[:, 0, 1] - Y(q)))) for q in y[:, 0]]; r0 = np.stack([I(ph, np.linspace(0, 2 * pi, 41), np.linalg.norm((T[q] - T[q, :-1].mean(0))[:, [0, 2]], axis=1)) for q in i]); r0 = r0 * 0 + r0.max(0) * (.97 + .05 * v); d_ = T[i[9]] - T[i[9], :-1].mean(0); an = np.stack([I(ph, np.linspace(0, 2 * pi, 41), d_[:, q] / np.linalg.norm(d_[:, [0, 2]], axis=1)) for q in (0, 2)], -1)
tt = -co; xa = np.where(si >= -.05, 770 + 118 * np.sign(tt) * np.abs(tt) ** .95, 860 - 60 * np.abs(((ph / pi * 6) % 2) - 1)); a = np.stack(np.broadcast_arrays(xa[None], y), -1); R = r0 + .006 + look(HGT, a) * .007 - .010 * np.abs(2 * v - 1) ** 6; P = np.stack([T[i[9], :-1, 0].mean() + an[None, :, 0] * R, np.broadcast_to(Y(y), R.shape), an[None, :, 1] * R], -1); W = np.zeros((*R.shape, B0)); W[..., 0] = .6; W[..., 1] = .4; j, w = top4(W); out.grid(P, uvA(a), j, w)
hipD = lambda add: lambda z, h: (lambda d: (.090 + .040 * d ** .8 + add * (.4 + .6 * d)) * np.sqrt(np.clip(1 - (z / (.205 + .03 * d)) ** 2, .02, 1)))(np.clip((Y(740) - h) / .29, 0, 1))
UNDER = L_('700,742 900,742 915,860 905,960 892,1010 880,1060 862,1030 846,1096 834,1060 826,1100 757,1100 700,1060')
SIDE = L_('868,745 905,748 945,800 985,872 1012,940 1060,1010 1098,1062 1060,1085 1058,1190 1028,1126 1010,1088 1000,1098 990,1040 978,1137 966,1092 955,1020 943,1006 940,1092 928,1152 912,1080 892,1000 872,930 862,850')
TAB = L_('697,752 757,742 826,752 829,900 829,1100 826,1182 812,1150 804,1125 790,1152 778,1190 784,1250 790,1300 778,1330 772,1374 764,1340 757,1375 736,1425 740,1370 726,1360 736,1310 724,1270 735,1230 742,1190 732,1150 712,1128 706,1168 698,1188 696,1100')
for m in (1, -1):
    for back in (False, True): piece(UNDER, 777, hipD(-.006), hang(), 40, m=m, back=back); piece(SIDE, 757, hipD(.004), hang(), 34 if back else 22, m=m, back=back)
piece(TAB, 760, hipD(.016), hang(.5), 18, amp=.005); piece(TAB, 760, hipD(.010), hang(.5), 30, back=True)
th = np.linspace(.62, pi - .55, 27)[None]; v = np.linspace(0, 1, 10)[:, None]                 # over the hips, from the panels in front to the cape
for m in (1, -1):
    hm = 1075 + 62 * np.abs(((th * 4.3) / pi * 2) % 2 - 1) ** 1.4 * 1.0 + 24 * np.sin(th * 9); y = 742 + (hm - 742) * v; d = v ** .8; f = .007 * v * np.sin(th * 15); P = np.stack([CX + np.cos(th) * (.096 + .040 * d + f), Y(y), m * np.sin(th) * (.128 + .052 * d + f)], -1); xa = 884 + 26 * np.abs(((th - .62) / 1.0) % 2 - 1) + v * (30 + 58 * np.abs(((th - .62) / 1.0) % 2 - 1)); ya = 772 + 270 * v; cloth(P, uvA(np.stack(np.broadcast_arrays(xa, ya), -1)), hang()(P.reshape(-1, 3)).reshape(10, 27, B0), np.stack(np.broadcast_arrays(np.cos(th), 0 * v, m * np.sin(th)), -1))
for P_, D_ in PIN[4:]: piece(P_, 760, hipD(.017), hang(), 8, amp=.004, thick=.008, puff=.005, at=D_)

# ------------------------------------------------------------------ the cloak: panels in front, inside the arms
FRONT = L_('856,440 905,430 975,436 996,520 1002,640 1014,760 1036,850 1040,935 1056,996 1104,1004 1140,1060 1166,1180 1172,1300 1160,1330 1172,1390 1162,1430 1144,1477 1146,1400 1128,1310 1112,1262 1098,1190 1078,1130 1066,1080 1098,1056 1060,1012 1012,934 962,836 926,752 900,690 878,610 862,530')
def fall(z, h): b = I(h, [-.42, -.1, .1, .22, .31], [.185, .160, .122, .112, .100]); a = I(h, [-.42, -.1, .1, .31], [.37, .285, .20, .17]); return np.maximum(b * np.sqrt(np.clip(1 - (z / a) ** 2, .03, 1)), (hull(z, h) + .012) * (h > .1))
def fallW(P): h = P[:, 1]; l = .42 * sm(.05, -.25, h); c = sm(.12, .26, h); s = P[:, 2] > 0; q = (1 - c) * (1 - l); return bones(len(P), (3, c), (2, q * .4 * sm(-.05, .1, h)), (0, q * (1 - .4 * sm(-.05, .1, h))), (36, (1 - c) * l * s), (32, (1 - c) * l * (1 - s)))
for m in (1, -1): piece(FRONT, 790, fall, fallW, 22, amp=.005, thick=.005, m=m, zk=.92)

# the back of it: two layers of rags on each side, behind the arms. cape_0 and cape_1 (bones 40 and 41) let them swing
OUTX = lambda y: I(y, [345, 450, 520, 600, 700, 800, 900, 1000, 1080, 1200, 1300, 1480], [905, 1040, 1120, 1150, 1212, 1272, 1320, 1345, 1357, 1345, 1318, 1290])
def cape(rect, t0, t1, off, m, seed):
    n, K = 30, 19; v = np.linspace(0, 1, n)[:, None]; u = np.linspace(0, 1, K)[None]; y = 345 + 1140 * v; h = np.broadcast_to(Y(y), (n, K)); t = t0 + (t1 - t0) * u; Zo = (OUTX(y) - 790) * S_ * .92; B = I(y, [345, 450, 700, 1000, 1480], [.012, .058, .105, .140, .185]); f = (np.cos(t * 13 + seed) * .55 + np.cos(t * 23 + seed * 2 + v * 2) * .3) * I(v, [0, .15, 1], [.001, .006, .026]); r = 1 + (off + f) / np.maximum(Zo, .1)
    P = np.stack([.030 - B * np.cos(t) * r - f * .6 * np.cos(t), h, m * Zo * np.sin(t) * r], -1); W = np.zeros((n, K, B0)); W[..., 3] = sm(.3, .05, v); W[..., 40] = sm(.05, .3, v) * sm(.75, .4, v); W[..., 41] = sm(.4, .75, v); aw = np.stack([-np.cos(t) * np.ones_like(v), 0 * h, m * np.sin(t) * np.ones_like(v)], -1); cloth(P, uvB(rect, np.broadcast_to(u, (n, K)), np.broadcast_to(v, (n, K))), W, aw, .0022)
for m in (1, -1): cape(CL, -.04, .95, .000, m, 1.); cape(CR, .62, pi / 2 + .06, .012, m, 2.4)

# ------------------------------------------------------------------ three short layers on the shoulders, one over the other
tree = cKDTree(body)
NP = 67; F0 = .66; phi = np.linspace(F0, 2 * pi - F0, NP); deg = np.degrees(np.minimum(phi, 2 * pi - phi)); dx, dz = np.cos(phi), np.sin(phi)
def mantle(hem, ax, bx, az, y0, n_, T0, H0, seed, tip=0., r0=.060):
    """hem: height of the lower edge by angle from the front; ax, bx, az: how far it reaches in front, behind and to the side; T0, H0: the line of the drawing that its top and its hem wear, from the clasp to the shoulder."""
    n = 18; g = np.linspace(0, 1, n)[:, None]; yh = gaussian_filter1d(I(deg, *hem), 1.5); rh = 1 / np.sqrt((dx / np.where(dx > 0, ax, bx)) ** 2 + (dz / az) ** 2); q = np.sin(g * pi / 2) if n_ > 1.2 else g; k = 1 - (1 - q ** n_) ** (1 / n_) if n_ > 1.2 else g
    fold = (np.sin(phi * 9 + 1) + .5 * np.sin(phi * 17 + 3)) * g ** 1.5 * .006; R = r0 + (rh - r0) * q + fold + tip * np.exp(-((deg - 90) / 13.) ** 2) * g ** 3; H = y0 - (y0 - yh) * k - fold * .3; e = np.abs(((phi * 4.2 + seed) / pi) % 2 - 1); H = H - g ** 4 * .012 * e * (deg > 95); P = np.stack([CX + R * dx, H, R * dz], -1)
    d, _ = tree.query(P.reshape(-1, 3)); P = P.reshape(n, NP, 3)
    al = np.where(deg <= 90, (deg - deg.min()) / (90 - deg.min()), 1 - .78 * np.abs(np.sin((deg - 90) / 90 * pi / 2)) ** 1.1)[None]; s = np.linspace(0, 1, len(T0)); t_ = np.stack([I(al, s, T0[:, c]) for c in (0, 1)], -1); h_ = np.stack([I(al, s, H0[:, c]) for c in (0, 1)], -1); U = t_ + (h_ - t_) * (.03 + .95 * g[..., None])
    P = P + np.stack([dx, 0 * dx + .5, dz], -1) * (look(HGT, U) * .005 * np.minimum(1, g * 4))[..., None]
    _, ix = tree.query(P.reshape(-1, 3), k=8); W = bodyW[ix].mean(1).reshape(n, NP, B0); W[..., [8, 21, 9, 22, 32, 36]] = 0; W[:4] = 0; W[:4, :, 3] = 1; W = gaussian_filter(W, (2., 2., 0), mode='nearest'); W[..., 3] += .22; cloth(P, uvA(U), W / W.sum(-1, keepdims=True), np.stack([dx, 0 * dx + .8, dz], -1), .003)
mantle(([38, 50, 65, 78, 90, 110, 140, 180], [.292, .272, .235, .185, .148, .125, .110, .100]), .114, .150, .245, .366, 2.6, L_('985,446 1000,452 1060,462 1120,512'), L_('996,476 1040,528 1100,584 1168,650'), 1.)
mantle(([38, 55, 72, 90, 105, 140, 180], [.300, .288, .278, .246, .236, .212, .200]), .121, .158, .243, .374, 2.5, L_('920,402 960,390 1020,368 1066,362'), L_('926,412 985,432 1060,448 1118,490'), 2.2, .012)
mantle(([38, 55, 72, 90, 105, 140, 180], [.306, .318, .332, .344, .330, .300, .285]), .126, .160, .206, .402, 1.5, L_('924,376 962,352 990,318 1014,314'), L_('914,396 975,372 1040,352 1088,366'), 3.1, .014, .076)
for P_, D_ in PIN[:4]: piece(P_, 777, lambda z, h: 0 * z + .121 - .45 * (np.abs(z) - .07), lambda P: bones(len(P), (3, 1.)), 8, amp=.005, thick=.010, puff=.006, at=D_)

# ------------------------------------------------------------------ the scarf, crossed in front, and the hood
K, n = 49, 17; ph = np.linspace(0, 2 * pi, K); co, si = np.cos(ph), np.sin(ph); v = np.linspace(0, 1, n)[:, None]; fr = np.clip(si, 0, 1) ** 1.5; w = .056 + .020 * (1 - v) ** 1.6; ytop = 278 + 78 * fr * (1 - np.abs(co)) ** .8; y = 425 + (ytop - 425) * v; a = np.stack([777 - co * np.where(si > 0, 1, .8) * I(y, [280, 400, 430], [72, 78, 80]), np.maximum(y, 300)], -1); P = np.stack([.084 + si * w * np.where(si > 0, 1.42, 1.03), Y(y), co * w], -1); P = bump(P, np.array([.084, 0, 0]) * [1, 0, 0] + P * [0, 1, 0], a, .007); W = np.zeros((n, K, B0)); W[..., 3], W[..., 4] = .8, .2; j, w = top4(W); out.grid(P, uvA(a), j, w)
K = 61; q = np.linspace(-1, 1, K); aq = np.abs(q); sd = np.sign(q); TQ = [0, .1, .2, .35, .5, .65, .8, .9, 1]; g1 = lambda v: gaussian_filter1d(v, 1.8)
def line(zs, ys): z = I(aq, TQ, zs) * sd; return g1(z) * S_, Y(g1(I(aq, TQ, ys)))
opz, opy = line([0, 30, 58, 88, 112, 140, 164, 158, 118], [113, 134, 165, 208, 250, 290, 330, 352, 358]); ouz, ouy = line([0, 46, 80, 103, 126, 156, 184, 192, 186], [17, 36, 70, 125, 185, 245, 300, 330, 350])
def arch(d, grow):
    """The arch at depth d: 0 the opening, .42 the outline that the drawing shows, 1 closed at the back."""
    f = np.sin(np.clip(d / .42, 0, 1) * pi / 2); b = np.clip((d - .42) / .58, 0, 1); z = opz + (ouz - opz) * f; y = opy + (ouy - opy) * f; c = np.sqrt(max(1 - b ** 2.2, 0)); mid_ = .455; z = z * c; y = np.where(y > mid_, mid_ + (y - mid_) * (1 - .62 * b ** 2.2), y); low = np.clip((.42 - y) / .06, 0, 1); x = .205 - .030 * np.abs(q) ** 1.5 * (1 - d) - .215 * d - .012 * np.sin(b * pi) * (1 - aq)
    fold = (np.sin(aq * 11 + d * 9) + .6 * np.sin(d * 17 - aq * 7)) * .0028 * sm(.1, .4, aq) * np.sin(min(d * 1.2, 1) * pi) ; nz = np.stack([0 * z, (y - .43) * 1.2, z], -1); nz /= np.maximum(np.linalg.norm(nz, axis=1), 1e-6)[:, None]; P = np.stack([x, y, z], -1) + nz * (grow + fold)[:, None]; P[:, 2] *= (d < 1); return P
rows, dep_ = [], []
for d in (.80, .50, .25, .10, .03): rows.append(arch(d, -.0065)); dep_.append(-1)
for t in np.linspace(-.3, 1.1, 6): a0, cen = arch(0., 0.), arch(0., -.0032); nr = a0 - cen; nr /= np.maximum(np.linalg.norm(nr, axis=1), 1e-9)[:, None]; rows.append(cen - nr * np.cos(t * pi) * .0060 + np.array([1., 0, 0]) * np.sin(t * pi) * .0070); dep_.append(0)
for d in (.03, .06, .10, .15, .20, .26, .32, .38, .44, .50, .57, .64, .71, .78, .84, .89, .93, .96, .985, 1.): rows.append(arch(d, .0014)); dep_.append(d)
P = np.array(rows); n = len(P); dep_ = np.array(dep_)
op_ = np.stack([I(aq, TQ, [790, 822, 850, 878, 902, 930, 953, 944, 905]), I(aq, TQ, [104, 124, 156, 200, 244, 286, 328, 350, 354])], -1); ou_ = np.stack([I(aq, TQ, [797, 842, 872, 896, 925, 958, 985, 975, 940]), I(aq, TQ, [22, 48, 82, 130, 190, 246, 290, 318, 344])], -1)
tt = np.where(dep_ <= 0, .03, np.where(dep_ < .42, dep_ / .42, 1 - .85 * np.clip((dep_ - .42) / .58, 0, 1))); U = uvA(op_[None] + (ou_ - op_)[None] * np.clip(tt, .03, .93)[:, None, None]); U[dep_ == -1] = np.array([DARK[0] + 500, DARK[1] + 34]) / A
hd = sm(.345, .42, P[..., 1]); W = np.zeros((n, K, B0)); W[..., 5], W[..., 3] = hd, 1 - hd; j, w = top4(W); out.grid(P, U, j, w)
# nothing but dark inside, as it is drawn
VX = float(os.environ.get('VX', .194)); k = np.linspace(0, 1, 7)[:, None]; e = arch(.06, -.004); e = np.stack([e[:, 0] * 0, np.maximum(e[:, 1], .338), e[:, 2]], -1); c = np.array([0, .345, 0]); P = c + (e[None] - c) * (1 - k[..., None] * .98); ex = arch(.10, 0.)[:, 0][None]; P[..., 0] = ex + (VX - ex) * (1 - (1 - k) ** 3); W = np.zeros((7, K, B0)); W[..., 5] = 1; j, w = top4(W); out.grid(P, uvA(np.stack([787 - P[..., 2] / S_ * .93, np.clip(iY(P[..., 1]), 124, 366)], -1)), j, w)
f = out.f[-1]; pp = P.reshape(-1, 3); s = np.cross(pp[f[:, 1] - out.n + 7 * K] - pp[f[:, 0] - out.n + 7 * K], pp[f[:, 2] - out.n + 7 * K] - pp[f[:, 0] - out.n + 7 * K])[:, 0].sum(); out.f[-1] = f if s > 0 else f[:, ::-1]

# ------------------------------------------------------------------ the sheet
C = np.zeros((A, A, 3), np.float32); H = np.zeros((A, A), np.float32); al = np.full((A, A), 255, np.float32); y, x = np.mgrid[0:A, 0:A].astype(np.float32); sx, sy = x / AS + AX, y / AS + AY
even = gaussian_filter(lum, 60); LIT = 255 * (COL / 255) ** 1.13 * .84; g = LIT.mean(2, keepdims=True); LIT = np.maximum(g + (LIT - g) * 1.3, 0); LIT = LIT + (LIT - gaussian_filter(LIT, (2.5, 2.5, 0))) * .5
def pick(M, x, y): return cv2.remap(M.astype(np.float32), x.astype(np.float32), y.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
f = x < 1010; C[f] = pick(LIT, sx, sy)[f]; H[f] = pick(HGT, sx, sy)[f]
at_line = lambda right, q, u: ((1100 + (OUTX(q) - 1100) * u) if right else OUTX(q) - 8 - (OUTX(q) - 1108) * np.abs((u * 1.75 + .25) % 2 - 1))[None]
soft = gaussian_filter(FIG.astype(np.float32), 1.)
for (X0, Y0, w, h), right in ((CR, True), (CL, False)):
    v, u = np.mgrid[0:h, 0:w].astype(np.float32); u, v = u / w, v / h; ya = 345 + 1140 * v
    if right: xo, xi = OUTX(ya), 1096.; at = lambda y_: (1100 + (OUTX(y_) - 1100) * u)
    else: at = lambda y_: OUTX(y_) - 8 - (OUTX(y_) - 1108) * np.abs((u * 1.75 + .25) % 2 - 1)             # the same cloth, turned round, in narrower folds
    ya = ya if right else ya + 34
    yc = np.where(ya < 990, 990 + 95 * (1 - np.cos((990 - ya) / 210 * pi)) / 2 + (990 - ya) * .06, ya); xt = at(ya); k = sm(1060, 960, ya)
    for M_, big, s_ in ((C, LIT, .55), (H, HGT * .8, .5)):                        # above the hands the drawing hides the cape: its folds go on upwards from below
        full = pick(big, at(yc), yc); g_ = np.linspace(990, 1130, 60).astype(np.float32)[:, None] * np.ones((1, w), np.float32); a_ = np.stack([pick(big, at_line(right, q, u[0]), q[None]) for q in g_]).mean(0)[None, 0] ; k_ = k[..., None] if M_.ndim > 2 else k; M_[Y0:Y0 + h, X0:X0 + w] = full * (1 - k_ * (1 - s_ * .5)) + a_ * k_ * (1 - s_ * .5)
    m = np.clip(pick(soft, xt, ya) * 3 - 1., 0, 1); al[Y0:Y0 + h, X0:X0 + w] = 255 * np.where(ya < (700 if right else 1030 + 130 * np.abs((u * 5.3 + .3) % 2 - 1)), 1, m)
C[DARK[1]:, DARK[0]:] = 0; H[DARK[1]:, DARK[0]:] = 0
# silver: the clasps and the cords of the belt
L = lum; sat = (COL.max(2) - COL.min(2)) / np.maximum(COL.max(2), 1); mk = np.zeros((HA, WA), np.uint8)
mk = kept.copy()
mk[630:750, 650:895] = 1; sil = gaussian_filter(mk.astype(np.float32), 2) * sm(70, 130, L) * sm(.30, .18, sat); MS = np.zeros((A, A), np.float32); MS[f] = pick(sil, sx, sy)[f]; C = C * (1 - MS[..., None] * .5) + (C.mean(2, keepdims=True) * np.array([.98, 1.0, 1.04], np.float32)) * MS[..., None] * .5
ink = np.zeros((HA, WA), np.float32); ink[112:372, 632:960] = 1; ink = gaussian_filter(ink, 2) * sm(24, 12, lum); IK = np.zeros((A, A), np.float32); IK[f] = pick(ink, sx, sy)[f]; C = C * (1 - IK)[..., None]; ro = .86 - .52 * MS; me = np.maximum(.92 * MS, IK); me[DARK[1]:, DARK[0]:] = 1;  leather = np.zeros((HA, WA), np.float32); leather[600:845, 1010:1155] = 1; leather[1460:1640] = 1; lt = np.zeros((A, A), np.float32); lt[f] = pick(gaussian_filter(leather, 4), sx, sy)[f]; ro = ro - .14 * lt * (1 - MS); C = C * (1 - .50 * lt * (1 - .5 * MS))[..., None]
hh = gaussian_filter(H, 1.).astype(np.float32); dx, dy = cv2.Sobel(hh, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(hh, cv2.CV_32F, 0, 1, ksize=3); N = np.dstack([-dx * .30, dy * .30, np.ones_like(hh)]); N /= np.linalg.norm(N, axis=2)[..., None]
Image.fromarray(np.dstack([np.clip(C, 0, 255), al]).astype(np.uint8), 'RGBA').save(OUT + '/reaper.png'); Image.fromarray(((N * .5 + .5) * 255).astype(np.uint8)).save(OUT + '/reaper-n.png'); Image.fromarray((np.dstack([np.zeros_like(ro), ro, me]) * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(OUT + '/reaper-m.png')
p, uv, j, w, f = (np.concatenate(q) for q in (out.p, out.u, out.j, out.w, out.f)); fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); part = np.repeat(np.arange(len(out.p)), [len(q) for q in out.p]); key = np.unique(np.c_[np.round(p, 5), part], axis=0, return_inverse=True)[1].reshape(-1); nn = np.zeros((key.max() + 1, 3)); [np.add.at(nn, key[f[:, k]], fn) for k in range(3)]; nn = nn[key]; nn /= np.maximum(np.linalg.norm(nn, axis=1), 1e-9)[:, None]
for k, q, t in [('p', p, np.float32), ('n', nn, np.float32), ('u', uv, np.float32), ('j', j, np.uint8), ('w', w, np.float32), ('f', f, np.uint16)]: q.astype(t).tofile(f'{OUT}/reaper.{k}')
assert len(p) < 65536 and np.isfinite(p).all(); json.dump({'name': 'reaper', 'cape': True, 'metal': 1, 'rough': 1, 'glow': .1, 'size': 2048, 'fine': 1024, 'grain': .5}, open(OUT + '/reaper.json', 'w')); print('reaper', len(p), len(f))
