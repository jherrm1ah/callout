"""python3 tools/armour.py <work folder> [outfit number ...]   then   node tools/armour.mjs <work folder>

Makes the bodies in game/assets/armour from the outfit pictures (game/assets/suits/outfit-00..24.webp). Every outfit is drawn in one
and the same pose, so one table says where the arms, the legs and the waist lie on it. Around those lines go rings, as wide as the
picture is there: chest, arms, legs, boots, gloves and collar, and a skirt, a cape or a hood for those who have one. The front wears
the picture; the back wears it too, so that nothing breaks at the sides. The bones are dragonborn.glb's, and so are the moves.
Needs numpy, scipy, opencv-python, pillow. All in the model's own measure: 1 tall, soles at y -.5, looking along +x, its left at -z."""
import sys, os, json
import numpy as np, cv2
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d, distance_transform_edt, median_filter
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, '../game/assets/suits/outfit-%02d.webp'); OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
I = np.interp; PX = .00232; A = 1024; pi = np.pi
# hem: where a skirt or a tabard ends, along the picture [x, row, ...]. cape: the piece of cloth it is cut from (four corners), how low it hangs, ragged or not.
D = {
 0: ('podium', {}), 1: ('nightwatch', {}), 2: ('shadowstep', dict(hem=[126,205,150,214,160,236,170,240,174,212,190,204,215,205,252,206])),
 4: ('wildpelt', dict(rough=1, hem=[118,240,130,240,140,225,150,252,160,240,175,266,190,284,200,255,212,245,222,275,235,250,250,280,264,240], cape=[[245,215],[263,215],[268,262],[246,250]], low=275, rag=1)),
 5: ('sunking', dict(metal=.55, rough=.5, hem=[118,190,140,205,147,190,152,176,158,176,160,216,176,238,190,218,192,180,205,190,225,202,264,200], cape=[[264,205],[288,205],[322,315],[262,305]], low=322)),
 6: ('livewire', dict(glow=.9)),
 7: ('reaper', dict(rough=1, hood=1, dark=.88, hem=[118,255,135,258,150,240,158,272,162,215,168,215,186,280,200,215,212,270,225,255,240,276,264,250], cape=[[273,175],[289,175],[306,262],[281,262]], low=312, rag=2)),
 8: ('royalguard', dict(metal=.45, rough=.5, hem=[118,180,135,196,150,202,153,245,173,257,192,240,195,192,205,186,225,205,250,222,264,220], cape=[[260,215],[276,208],[296,280],[260,276]], low=296, rag=1)),
 9: ('whiteclaw', dict(hem=[118,190,135,195,150,232,175,240,190,246,199,195,212,180,228,190,250,222,264,220])),
 10: ('woodland', dict(rough=1)),
 11: ('firebird', dict(glow=.35, hem=[118,250,128,235,135,250,142,215,150,240,160,215,168,250,176,220,186,262,196,220,205,248,214,212,224,244,235,214,250,250,264,230], cape=[[146,165],[232,165],[238,226],[140,226]], low=268, rag=2)),
 12: ('ultraviolet', dict(glow=.8)),
 13: ('ronin', dict(hem=[112,251,128,253,131,242,180,243,183,212,190,210,195,260,215,261,240,254,268,244], wide=1)),
 14: ('frostking', dict(hem=[118,215,140,240,150,205,158,200,162,240,175,262,190,245,194,190,215,200,235,215,264,225], cape=[[264,215],[283,215],[292,290],[260,290]], low=302, rag=2)),
 15: ('hotwire', dict(glow=.8)),
 16: ('wanderer', dict(rough=1, hem=[118,258,128,256,136,235,150,224,158,250,165,220,180,244,190,248,197,264,205,225,225,225,240,235,255,260,264,250])),
 17: ('stormlord', dict(hem=[118,205,134,205,150,180,154,240,172,257,190,240,193,180,215,200,235,220,255,242,264,240], cape=[[264,215],[290,200],[324,285],[264,300]], low=318, rag=1)),
 18: ('toxin', dict(hem=[118,185,140,188,158,190,160,226,175,238,190,230,193,185,215,190,240,210,264,200])),
 19: ('darkclaw', dict(metal=.45, rough=.55, hem=[118,215,133,222,145,196,160,214,175,226,190,240,197,190,215,185,235,202,250,226,264,220])),
 20: ('ironguard', dict(metal=.6, rough=.45, hem=[112,250,125,255,140,222,148,186,152,188,154,236,173,255,186,242,190,256,215,246,240,250,264,257], wide=1)),
 21: ('redcount', dict(tall=1, hem=[118,236,130,236,144,230,149,152,230,152,236,230,250,240,264,240], cape=[[264,215],[288,190],[320,318],[264,310]], low=328)),
 22: ('tideguard', dict(hem=[118,205,140,192,150,170,155,240,172,258,187,240,190,180,215,200,235,215,250,235,264,230], cape=[[260,215],[276,195],[302,285],[258,280]], low=304, rag=1)),
 23: ('clockwork', dict(metal=.4, rough=.6, hem=[112,226,122,230,140,206,150,190,155,226,175,238,192,226,195,190,220,210,240,225,264,228], wide=1)),
 24: ('prism', dict(rough=.45, metal=.15, hem=[118,196,143,190,150,170,158,170,160,216,173,232,187,216,190,160,215,170,235,190,264,200])),
}
# Plates on the shoulders: (how many, how far they stand off, points along their edge, how long the points are).
PAD = {1: (2, .8, 0, 0), 4: (2, 1.2, 13, .022), 5: (3, 1.3, 5, .024), 6: (2, .8, 0, 0), 8: (3, 1.1, 0, 0), 9: (2, 1, 3, .012), 10: (1, .8, 0, 0), 11: (3, 1.3, 9, .034), 12: (2, .7, 0, 0), 13: (3, 1, 0, 0), 14: (3, 1.2, 7, .026), 15: (2, .8, 0, 0), 17: (3, 1.2, 3, .024), 18: (2, 1, 0, 0), 19: (3, 1, 5, .016), 20: (3, 1.2, 0, 0), 21: (2, .9, 3, .014), 22: (3, 1, 5, .014), 23: (3, 1.1, 0, 0), 24: (2, 1, 0, 0)}
WHITE = {0, 9, 14, 24}                                                             # white is theirs; on the others it is paper that was left standing

def photo(i):
    p = np.asarray(Image.open(SRC % i).convert('RGBA')).astype(np.float32); a = p[..., 3] > 110; c = p[..., :3]
    if i not in WHITE: q = (c.min(2) > 178) & (c.max(2) - c.min(2) < 34); q = cv2.morphologyEx(q.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3))) > 0; q[:, 145:232] = False; a &= ~(cv2.dilate(q.astype(np.uint8), np.ones((5, 5))) > 0)
    if i == 11: a &= ~(cv2.dilate((cv2.GaussianBlur(c, (3, 3), 0)[..., 2] > 118).astype(np.uint8), np.ones((9, 9))) > 0)     # between the flames
    if i in (7, 13): a &= ~(cv2.dilate(((c.min(2) > 120) & ((np.arange(384)[:, None] > 232) | (np.arange(384) > 276))).astype(np.uint8), np.ones((5, 5))) > 0)
    if i == 0: a[358:, 180:222] = False
    if i in (1, 10): a &= ~(cv2.dilate((c.min(2) > 130).astype(np.uint8) * (np.abs(np.arange(384)[None] - 192) > 34).astype(np.uint8) * (np.abs(np.arange(384)[:, None] - 140) < 60).astype(np.uint8), np.ones((5, 5))) > 0)            # inside the elbows
    inner = cv2.erode(a.astype(np.uint8), np.ones((3, 3))) > 0; j = distance_transform_edt(~inner, return_indices=True)[1]   # the colour goes on past the edge
    return c[j[0], j[1]], a

class Mesh:
    def __init__(s): s.p, s.u, s.j, s.w, s.f, s.n = [], [], [], [], [], 0
    def grid(s, P, U, J, W, sheet=False):
        """P [rings, points, 3]; the last point of a ring lies on its first."""
        R, K = P.shape[:2]; b = s.n; s.p.append(P.reshape(-1, 3)); s.u.append(U.reshape(-1, 2)); s.j.append(J.reshape(-1, 4)); s.w.append(W.reshape(-1, 4)); s.n += R * K
        E = np.cross(P[:-1, 1:] - P[:-1, :-1], P[1:, :-1] - P[:-1, :-1]); out = np.array([-1., 0, 0]) if sheet else P[:-1, :-1] - P[:-1].mean(1)[:, None]; flip = (E * out).sum() < 0      # the outside is out
        r, k = np.mgrid[0:R - 1, 0:K - 1]; a = b + r * K + k; q = np.stack([a, a + 1, a + K, a + 1, a + K + 1, a + K], -1).reshape(-1, 3); s.f.append(q[:, ::-1] if flip else q)
def skin(R, K, parts):
    """parts: [(bone, weight of shape [R, K] or [R, 1])] -> the four heaviest."""
    W = np.stack([np.broadcast_to(np.asarray(w, float), (R, K)) for _, w in parts], -1); B = np.array([b for b, _ in parts]); o = np.argsort(-W, -1)[..., :4]; w = np.take_along_axis(W, o, -1); j = B[o]
    if w.shape[-1] < 4: z = np.zeros((R, K, 4 - w.shape[-1])); w = np.concatenate([w, z], -1); j = np.concatenate([j, z.astype(int)], -1)
    return j, w / np.maximum(w.sum(-1, keepdims=True), 1e-6)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
uvP = lambda x, r: np.stack([(np.clip(x, 90, 290) - 88) * 2.5 / A, np.clip(r, 2, 380) * 2.65 / A], -1)
uvS = lambda x, r: np.stack([(522 + (np.clip(x, 112, 268) - 112) / 156 * 496) / A, (4 + (np.clip(r, 144, 290) - 144) / 146 * 490) / A], -1)

def make(i, body=False):
    """body: only the rings, without the relief of the picture, for a suit that is modelled by hand (tools/sunking.py)."""
    name, o = D[i]; C, a = photo(i); M = Mesh(); cape = 'cape' in o; lum = C @ [.3, .59, .11] / 255
    dep = os.path.join(OUT, 'depth-%02d.npy' % i); H = lum - gaussian_filter(lum, 7); H = gaussian_filter(H, .8) / (H.std() * 3 + 1e-6)
    if os.path.exists(dep): Z = np.load(dep); Z = Z - gaussian_filter(Z, 14); H = H * .45 + .75 * Z / (Z[a].std() * 2.5)
    H = np.clip(H, -1, 1) * (not body); high = lambda x, r: cv2.remap(H.astype(np.float32), np.asarray(x, np.float32), np.asarray(r, np.float32), cv2.INTER_LINEAR)
    def reach(row, x0, way, lim, soft):
        """From x0 along a row to the edge of the picture; lim is where the edge should be, give or take soft."""
        lo, hi = (lim - soft, lim + soft); x = int(round(x0)); r = int(np.clip(round(row), 0, 383))
        while 1 < x < 382 and a[r, x]: x += way
        return float(np.clip(x - way, lo, hi))
    def sweep(rows, f, s=.8): v = np.array([f(r) for r in rows]); return gaussian_filter1d(median_filter(v, 3), s)

    # ---- chest and hips
    K = 41; rows = np.arange(27, 207, 3.); mid = I(rows, [20, 60, 100, 140, 230], [183, 176, 172, 171, 172]); ph = np.linspace(0, 2 * pi, K)
    tl, tr = I(rows, [27, 33, 45, 60, 100, 130, 150, 180, 207], [168, 156, 149, 146, 149, 152, 149, 139, 135]), I(rows, [27, 33, 45, 60, 100, 130, 150, 180, 207], [208, 222, 231, 235, 236, 229, 229, 238, 243])
    L = sweep(rows, lambda r: (lambda t: reach(r, 176, -1, t, 5) if 95 < r < 185 and not cape else t)(I(r, rows, tl)), 1.2); Rr = sweep(rows, lambda r: (lambda t: reach(r, 185, 1, t, 6) if 95 < r < 185 and not cape else t)(I(r, rows, tr)), 1.2)
    half = (Rr - L) / 2 * PX * 1.02; y = I(rows, [22, 200], [.362, -.03]); front = I(rows, [27, 36, 48, 75, 110, 140, 170, 207], [.040, .056, .076, .092, .080, .074, .080, .062]); back = I(rows, [27, 36, 48, 75, 110, 140, 172, 207], [.042, .062, .080, .084, .066, .060, .088, .070])
    c, s_ = np.cos(ph), np.sin(ph); e = .86; cx, sx = np.sign(c) * np.abs(c) ** e, np.sign(s_) * np.abs(s_) ** e   # ph 0: the picture's left, pi/2: in front
    def around(rows, L, Rr, mid):                                                 # which point of the picture each point of the ring wears
        q = (1 - c) / 2 * .55 + .45 * (np.where(ph <= pi, ph, 2 * pi - ph) / pi); q = q[None]; L, Rr, mid = L[:, None], Rr[:, None], mid[:, None]; L = L + 2; Rr = Rr - 2
        X = np.where(q < .5, L + (mid - L) * q * 2, mid + (Rr - mid) * (q * 2 - 1)); return X
    X = around(rows, L, Rr, mid); rr = np.broadcast_to(rows[:, None], X.shape); h = high(X, rr) * .0065 * np.minimum(1, (rows[:, None] - 24) / 12) - .022 * sm(188, 207, rows)[:, None] * np.where(s_ < 0, 1 + 1.1 * np.abs(s_), 1) + (.006 * sm(126, 130, rows) * sm(146, 141, rows))[:, None]
    P = np.zeros((len(rows), K, 3)); dd = np.where(s_ > 0, front[:, None], back[:, None]); P[..., 0] = .088 + sx * (dd + h); P[..., 1] = y[:, None]; P[..., 2] = cx * (half[:, None] + h)
    wh = sm(.13, .05, P[..., 1]); wc = sm(.17, .25, P[..., 1]); wm = (1 - wh) * (1 - wc); low = sm(.03, -.03, P[..., 1]) * .5; side = sm(-.04, .04, P[..., 2])
    Vr = rr.copy(); Vr = np.where((ph > pi)[None] & (rr < 44), 44 + (44 - rr) * .4, Vr); Vr = np.where((ph <= pi)[None] & (rr < 40) & (np.abs(X - 187) < 24), 42 + (40 - rr) * .3, Vr)   # not the hole of the collar
    if o.get('hood'): Vr = I(rr, [27, 150, 210], [88, 150, 210])
    J, W = skin(len(rows), K, [(0, wh * (1 - low)), (1, wm * .5), (2, wm * .5), (3, wc), (36, wh * low * side), (32, wh * low * (1 - side))]); m = K // 2; UV = uvP(X, Vr)
    if cape: M.grid(P, UV, J, W)
    else:                                                                          # the back wears a picture of its own (see below), as nothing hangs over it
        M.grid(P[:, :m + 1], UV[:, :m + 1], J[:, :m + 1], W[:, :m + 1]); a_ = np.linspace(1, -1, m + 1)[None]; UB = np.stack([np.broadcast_to((770 + a_ * 246) / A, (len(rows), m + 1)), np.broadcast_to((516 + (rows[:, None] - 27) / 180 * 500) / A, (len(rows), m + 1))], -1); M.grid(P[:, m:], UB, J[:, m:], W[:, m:])
        edge = [rows, L, Rr, mid]
    # ---- the collar
    if not o.get('hood'):
        t = o.get('tall'); v = np.linspace(0, 1, 7); w = I(v, [0, .3, 1], [.050, .049, .053]) * (1 + (.42 * v ** 2 if t else 0)); yy = .338 + v * (.092 if t else .046); P = np.zeros((7, K, 3)); drop = (.066 if t else .007) * (sm(-.10, .75, s_) if t else np.clip(s_, 0, 1) ** 2) * v[:, None]      # a tall one opens in front of the cheeks
        P[..., 0] = .084 + sx * w[:, None] * np.where(s_ > 0, 1.42, 1.02); P[..., 1] = yy[:, None] - drop + (.012 * v[:, None] * np.clip(-s_, 0, 1)); P[..., 2] = cx * w[:, None] * .98; k = np.abs(((ph / pi * 3) % 2) - 1); X = 199 + k[None] * 13; X = np.broadcast_to(X, (7, K)); Y = np.broadcast_to((38 - v * 17)[:, None], (7, K))
        if t: X = np.broadcast_to(210 + k[None] * 14, (7, K)); Y = np.broadcast_to((34 - v * 20)[:, None], (7, K))
        J, W = skin(7, K, [(3, .75), (4, .25)]); M.grid(P, uvP(X, Y), J, W)

    # ---- arms
    K = 27; ph = np.linspace(0, 2 * pi, K); c, s_ = np.cos(ph), np.sin(ph); q = np.where(ph <= pi, ph, 2 * pi - ph) / pi; q = (1 - c) / 2 * .5 + .5 * q
    for way in (-1, 1):                                                            # -1: the picture's left, the model's right (+z)
        rows = np.arange(27, 178, 2.5); z = [.105, .105, .163, .190] if way < 0 else [.105, .105, .163, .190]; ax = I(rows, [30, 50, 115, 170, 180], [.084, .084, .092, .135, .143]); y = I(rows, [27, 50, 115, 170, 180], [.352, .300, .136, .023, .003]); zz = I(rows, [30, 50, 115, 170], z) * -way
        if way < 0: axis = I(rows, [30, 50, 115, 170], [143, 137, 123, 109]); outer = I(rows, [27, 40, 60, 80, 100, 120, 140, 160, 178], [140, 124, 121, 123, 118, 108, 103, 100, 100]); inner = I(rows, [27, 45, 60, 100, 120, 140, 160, 178], [156, 159, 156, 147, 142, 135, 126, 118])
        else: axis = I(rows, [30, 50, 115, 170], [245, 251, 266, 268]); outer = I(rows, [27, 40, 60, 80, 100, 120, 140, 160, 178], [246, 266, 273, 275, 280, 285, 284, 282, 279]); inner = I(rows, [27, 45, 60, 100, 120, 140, 160, 178], [232, 229, 232, 240, 248, 252, 256, 258])
        O = sweep(rows, lambda r: (lambda t, m: reach(r, m, way, t, 5 if cape and r > 95 else 13))(I(r, rows, outer), I(r, rows, axis)), .5); N = sweep(rows, lambda r: (lambda t, m: reach(r, m, -way, t, 5) if r > 112 and not cape else t)(I(r, rows, inner), I(r, rows, axis)), 1.2)
        top = np.sqrt(np.clip(1 - np.clip((44 - rows) / 17.2, 0, 1) ** 2, 0, 1)); outw = np.maximum(np.abs(O - axis), 5) * PX * (.35 + .65 * top) * top ** .4; inw = np.maximum(np.abs(N - axis), 5) * PX * top; dw = gaussian_filter1d((np.abs(O - axis) + np.abs(N - axis)) / 2 * PX, 3) * top; dw = np.maximum(dw * I(rows, [40, 60, 100, 170], [1.12, 1.08, .98, .88]), .004)
        outw[0] = inw[0] = dw[0] = 1e-4; lx, rx = (O, N) if way < 0 else (N, O); X = lx[:, None] + 1.5 + (rx - lx - 3)[:, None] * q[None]; rr = np.broadcast_to(rows[:, None], X.shape); h = high(X, rr) * .006 * top[:, None] * (rows[:, None] > 28); lw, rw = (outw, inw) if way < 0 else (inw, outw)
        P = np.zeros((len(rows), K, 3)); P[..., 0] = ax[:, None] + s_ * (dw[:, None] + h); P[..., 1] = y[:, None]; P[..., 2] = zz[:, None] + np.where(c > 0, c * (lw[:, None] + h), c * (rw[:, None] + h))
        U, F_, B_, H_ = (20, 21, 22, 19) if way < 0 else (7, 8, 9, 6); el = sm(100, 130, rr); wr = sm(160, 180, rr); sh = .45 * sm(75, 38, rr); J, W = skin(len(rows), K, [(H_, sh * .6), (3, sh * .4), (U, (1 - el) * (1 - sh)), (F_, el * (1 - wr)), (B_, el * wr)]); M.grid(P, uvP(X, I(rr, [27, 150, 180], [96, 150, 180]) if o.get('hood') else rr), J, W)
        if i in PAD:
            n, off, pts, ln = PAD[i]; Kp = 41; u = np.linspace(-1, 1, Kp)[None]; an = u * 1.95; oc, os_ = np.cos(an), np.sin(an)      # u: from behind, over the outside, to the front
            for k in range(n):
                r0, r1 = (28, 56) if k == 0 else (44 + (k - 1) * 14, 70 + (k - 1) * 14); v = np.r_[np.linspace(0, 1, 8), 1.0, .93][:, None]; lip = np.r_[np.zeros(8), 1, 1.6][:, None]; Rw = r0 + (r1 - r0) * v; tri = (1 - np.abs(((u * .5 + .5) * pts) % 1 * 2 - 1)) ** 1.3 if pts else 0 * u; f = v ** 3 * tri * ln * (1 + .5 * oc)
                w_ = I(Rw, rows, gaussian_filter1d(np.maximum(outw, .012), 1)); d_ = I(Rw, rows, gaussian_filter1d(np.maximum(dw, .012), 1)); dome = np.sqrt(np.clip(1 - (1 - np.clip(v / .55, 0, 1)) ** 2, .02, 1)) if k == 0 else 1
                g = (.007 + .005 * (n - 1 - k) + .012 * v ** 2) * off - lip * .005; taper = 1 - .25 * np.abs(u) ** 4; W2 = (np.maximum(w_, .034) * (.9 if k == 0 else 1) + g) * dome * taper + f * .8; D2 = (np.maximum(d_, .040) * (.9 if k == 0 else 1) + g) * dome * taper
                q2 = np.zeros((10, Kp, 3)); q2[..., 0] = I(Rw, rows, ax) + os_ * D2; q2[..., 2] = I(Rw, rows, zz) - way * oc * W2; q2[..., 1] = I(Rw, rows, y) + (.012 if k == 0 else .004) * off * (1 - v) - f + .006 * np.abs(u) ** 2 * v
                xo, xi = I(Rw, rows, O), I(Rw, rows, N); X2 = xo + (xi - xo) * (.06 + .80 * np.abs(u)) ; Y2 = np.broadcast_to(np.clip(Rw - 1 + f / PX * .5, 30, 100), (10, Kp)); J, W = skin(10, Kp, [(H_, .30 - .1 * k), (3, .12 - .05 * k), (U, .58 + .15 * k)]); M.grid(q2, uvP(X2, np.where(Y2 < 104, I(Y2, [27, 104], [86, 104]), Y2) if o.get('hood') else Y2), J, W)
        # the glove: a palm, four fingers and a thumb, on the bones of dragonborn's hand
        sg = way * -1.; w0 = np.array([.135, .023, .190 * sg]); kn = np.array([[.023, -.058, .008 * sg], [.004, -.058, .012 * sg]]); hx = lambda t, d: (109 if way < 0 else 266) + t * 6
        def rod(pts, rad, flat, bones, r0, r1, dx):
            n = len(pts); Kh = 11; t = np.linspace(0, 2 * pi, Kh); pts = np.array(pts); d = np.gradient(pts, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; e1 = np.cross(d, [0, 0, 1.]); e1 /= np.linalg.norm(e1, axis=1)[:, None]; e2 = np.cross(d, e1); rad = np.array(rad)[:, None, None]
            P = pts[:, None] + rad * (np.cos(t)[None, :, None] * e1[:, None] + flat * np.sin(t)[None, :, None] * e2[:, None]); v = np.linspace(0, 1, n)[:, None]; X = hx(np.cos(t)[None] * .8, 0) + dx; Y = r0 + (r1 - r0) * v
            J, W = skin(n, Kh, bones); M.grid(P, uvP(np.broadcast_to(X, (n, Kh)), np.broadcast_to(Y, (n, Kh))), J, W)
        rod([w0 + [-.004, .012, 0], w0 + [.004, -.012, 0], w0 + [.010, -.034, .004 * sg], w0 + [.014, -.056, .009 * sg], w0 + [.015, -.064, .010 * sg]], [.021, .023, .027, .026, .015], .62, [(B_, 1.)], 172, 190, 0)
        b0 = 13 if way > 0 else 26
        for g, (dx, ln) in enumerate([(.029, .95), (.017, 1.05), (.006, 1.), (-.005, .85)]):
            k0 = w0 + [.004 + dx * .75, -.054, .010 * sg]; b = b0 if g < 2 else b0 + 3; pts = [k0, k0 + [.001, -.013 * ln, .001 * sg], k0 + [.002, -.025 * ln, 0], k0 + [.003, -.037 * ln, -.003 * sg], k0 + [.004, -.047 * ln, -.007 * sg], k0 + [.004, -.050 * ln, -.008 * sg]]; t = np.arange(6.)[:, None]
            rod(pts, [.0078, .0076, .0072, .0068, .0055, .001], 1, [(B_, sm(1, -.2, t)), (b, sm(-.2, 1, t) * sm(3, 1.6, t)), (b + 1, sm(1.6, 3, t) * sm(4.6, 3.2, t)), (b + 2, sm(3.2, 4.6, t))], 186, 202, (dx - .012) * 180)
        k0 = w0 + [.018, -.014, -.004 * sg]; rod([k0, k0 + [.012, -.012, -.006 * sg], k0 + [.020, -.024, -.011 * sg], k0 + [.025, -.036, -.014 * sg], k0 + [.026, -.040, -.015 * sg]], [.010, .010, .0088, .007, .001], 1, [(B_, 1.)], 176, 194, 3)

    # ---- legs and boots
    K = 29; ph = np.linspace(0, 2 * pi, K); c, s_ = np.cos(ph), np.sin(ph); q = np.where(ph <= pi, ph, 2 * pi - ph) / pi; q = (1 - c) / 2 * .5 + .5 * q
    for way in (-1, 1):
        rows = np.arange(186, 349, 3.); sg = -way; y = I(rows, [186, 200, 258, 338, 350], [.045, .0, -.206, -.436, -.468]); ax = I(rows, [186, 258, 300, 338, 350], [.090, .112, .102, .094, .096]); zz = I(rows, [186, 258, 338], [.056, .087, .106]) * sg
        if way < 0: axis = I(rows, [186, 258, 300, 338], [161, 153, 152, 151]); outer = I(rows, [186, 220, 260, 300, 335, 350], [137, 133, 133, 137, 139, 139]); inner = I(rows, [186, 210, 240, 280, 310, 335, 350], [186, 184, 173, 171, 164, 164, 164])
        else: axis = I(rows, [186, 258, 300, 338], [215, 230, 238, 239]); outer = I(rows, [186, 220, 240, 270, 300, 335, 350], [241, 244, 243, 253, 252, 252, 252]); inner = I(rows, [186, 210, 240, 280, 310, 335, 350], [190, 194, 206, 214, 223, 226, 226])
        soft = 4 if cape else 8; O = sweep(rows, lambda r: (lambda t, m: reach(r, m, way, t, soft) if r > 205 else t)(I(r, rows, outer), I(r, rows, axis)), .7); N = sweep(rows, lambda r: (lambda t, m: reach(r, m, -way, t, soft) if r > 215 else t)(I(r, rows, inner), I(r, rows, axis)), .7)
        ow, iw = np.abs(O - axis) * PX, np.abs(N - axis) * PX; iw = np.minimum(iw, np.abs(zz) - .003); dw = gaussian_filter1d((np.abs(O - axis) + np.abs(N - axis)) / 2 * PX, 3) * I(rows, [186, 230, 260, 300, 340], [1.25, 1.12, 1.05, 1.08, 1.05]); lx, rx = (O, N) if way < 0 else (N, O)
        X = lx[:, None] + 1.5 + (rx - lx - 3)[:, None] * q[None]; rr = np.broadcast_to(rows[:, None], X.shape); h = high(X, rr) * .006 - .030 * sm(212, 186, rr) + (.013 if i in PAD else .005) * np.exp(-((rr - 256) / 11.) ** 2) * np.clip(s_, 0, 1); lw, rw = (ow, iw) if way < 0 else (iw, ow); P = np.zeros((len(rows), K, 3)); calf = .008 * np.exp(-((rows - 292) / 18.) ** 2)[:, None] * np.clip(-s_, 0, 1)
        P[..., 0] = ax[:, None] + s_ * (dw[:, None] + h + calf); P[..., 1] = y[:, None]; P[..., 2] = zz[:, None] + np.where(c > 0, c * (lw[:, None] + h), c * (rw[:, None] + h)); T, Sh, Ft, To = (36, 37, 38, 39) if way < 0 else (32, 33, 34, 35)
        kn = sm(244, 274, rr); an = sm(328, 346, rr); hp = .6 * sm(214, 186, rr); J, W = skin(len(rows), K, [(0, hp), (T, (1 - hp) * (1 - kn)), (Sh, kn * (1 - an)), (Ft, kn * an)]); bk = sm(0, .6, -s_)[None]; vr = np.where(rr < 256, np.where(rr > 234, 234 - (rr - 234) * .5, rr), np.where(rr < 280, 280 + (280 - rr) * .5, rr)); M.grid(P, uvP(X, rr + (vr - rr) * bk), J, W)
        # the boot, from the one that is seen from its side
        n = 19; t = np.r_[0, np.linspace(0, 1, n - 2), 1]; Kb = 21; b = np.linspace(-.5, 1.5, Kb); foot = a[352:374, 90:172]; xs = np.where(foot.any(0))[0]; x0, x1 = 90 + xs[0] + 1, 90 + xs[-1] - 1; X = x1 + (x0 - x1) * t; tops, bots = [], []
        for x in X: r = np.where(a[322:376, int(np.clip(round(x), 90, 171))])[0]; tops.append(322 + r[0] if len(r) else 350); bots.append(322 + r[-1] if len(r) else 368)
        tops, bots = gaussian_filter1d(np.array(tops, float), .8), gaussian_filter1d(np.array(bots, float), 1); hh = np.clip((bots - tops), 6, 44) * .0026; hh = np.where(t < .42, np.maximum(hh, .07), np.minimum(hh, I(t, [.42, .6, .8, 1], [.085, .062, .046, .032]))); hh[0] *= .55; hh[-1] *= .55
        wd = I(t, [0, .06, .3, .55, .75, .92, 1], [.018, .027, .031, .034, .037, .030, .018]); end = np.ones(n); end[[0, -1]] = .02; wd = wd * end; ln = I(t, [0, 1], [.052, .222]); yaw = .16 * sg; ang = b * pi; co, si = np.cos(ang), np.sin(ang); hi_ = np.sign(si) * np.abs(si) ** .7; P = np.zeros((n, Kb, 3)); lx_ = np.broadcast_to(ln[:, None] - .095, (n, Kb)); lz = -co * wd[:, None] * np.where(si < 0, .97, 1)
        P[..., 0] = .095 + lx_ * np.cos(yaw) - lz * np.sin(yaw); P[..., 2] = .106 * sg + lx_ * np.sin(yaw) + lz * np.cos(yaw); yb = .005 * (t > .92); P[..., 1] = -.482 + np.where(si >= 0, hi_ * np.maximum(hh[:, None] - .018, .008), si * .018) * end[:, None] + yb[:, None]
        v = np.clip(si, -1, 1); Yp = np.where(v >= 0, bots[:, None] - 5 - (bots - tops - 7)[:, None] * v, bots[:, None] - 3); J, W = skin(n, Kb, [(Ft, sm(.75, .55, t)[:, None]), (To, sm(.55, .75, t)[:, None])]); M.grid(P, uvP(np.broadcast_to(X[:, None], (n, Kb)), Yp), J, W)

    # ---- skirt
    if 'hem' in o:
        hx_, hr = o['hem'][::2], o['hem'][1::2]; K = 57; ph = np.linspace(0, 2 * pi, K); c, s_ = np.cos(ph), np.sin(ph); cx, sx = np.sign(c) * np.abs(c) ** .9, np.sign(s_) * np.abs(s_) ** .9; rows = np.arange(148, min(288, max(hr) + 5), 4.); mid = np.full(len(rows), 172.)
        w = 6 if o.get('wide') else 0; L = I(rows, [148, 165, 180, 220, 260, 290], [150, 143, 136 - w, 128 - w, 122 - w, 118]); Rr = I(rows, [148, 165, 180, 220, 260, 290], [228, 236, 242 + w, 250 + w, 257 + w, 262]); X = around(rows, L, Rr, mid); t = ((rows - 148) / 130)[:, None]; fold = .006 * np.sin(ph * 9)[None] * t
        half = ((Rr - L) / 2 * PX + .007)[:, None] + fold; P = np.zeros((len(rows), K, 3)); rr = np.broadcast_to(rows[:, None], X.shape); P[..., 0] = .090 + sx * (np.where(s_ > 0, .083 + .040 * t, .088 + .050 * t) + fold + high(X, rr) * .004); P[..., 1] = I(rows, [22, 200, 290], [.362, -.03, -.27])[:, None]; P[..., 2] = cx * half
        leg = .62 * sm(0, .55, np.broadcast_to(t, X.shape)); side = sm(-.05, .05, P[..., 2]); J, W = skin(len(rows), K, [(0, 1 - leg), (36, leg * side), (32, leg * (1 - side))]); M.grid(P, uvS(X, rr), J, W)
    # ---- cape
    if cape:
        n, K = 26, 33; v = np.linspace(0, 1, n)[:, None]; u = np.linspace(-1, 1, K)[None]; low_ = I(o['low'], [200, 338, 372], [-.03, -.436, -.5]); P = np.zeros((n, K, 3)); wide = I(v, [0, .12, .5, 1], [.095, .135, .165, .215]); cu = I(v, [0, .1, .4, 1], [-.004, -.024, -.052, -.080]); f = .010 * v * np.cos(u * pi * 4.5)
        P[..., 2] = u * wide; P[..., 0] = cu + f + .055 * u ** 2 * I(v, [0, .3, 1], [1, .75, .55]); P[..., 1] = .345 - .03 * u ** 2 * (1 - v) + (low_ - .345) * v
        if o.get('hood'): P[..., 2] *= I(v, [0, .35, .6], [.32, .55, 1]); P[..., 0] += I(v, [0, .2, .45], [.030, .022, 0]) - .035 * u ** 2 * I(v, [0, .3, .6], [1, 1, 0]); P[..., 1] -= .035 * (1 - v)      # its top is under the short capes
        vv = np.broadcast_to(v, (n, K)); J, W = skin(n, K, [(3, sm(.3, .05, vv)), (40, sm(.05, .3, vv) * sm(.75, .4, vv)), (41, sm(.4, .75, vv))])
        M.grid(P, np.stack([np.broadcast_to((524 + (u * .5 + .5) * 492) / A, (n, K)), np.broadcast_to((514 + v * 504) / A, (n, K))], -1), J, W, sheet=True)
    # ---- hood: cloth with a rolled edge and a dark lining, a wrap round the neck, and two short capes held by clasps
    if o.get('hood'):
        art = lambda p: uvP(np.asarray(p)[..., 0] / 4 + 60, np.asarray(p)[..., 1] / 4)                       # points of the picture, as they lie in a print of it four times as big, from column 60 on
        lerp = lambda a, b, t: a + (b - a) * t
        # the wrap: folds that go up round the neck, lower in front
        K, n = 41, 13; ph = np.linspace(0, 2 * pi, K); c, s_ = np.cos(ph), np.sin(ph); v = np.linspace(0, 1, n)[:, None]; w = .058 + .016 * (1 - v) ** 1.5 + .0045 * np.abs(np.sin(v * pi * 3.5 + .5 * s_)); P = np.zeros((n, K, 3))
        P[..., 0] = .086 + s_ * w * np.where(s_ > 0, 1.30, 1.02); P[..., 1] = .318 + .052 * v - .020 * np.clip(s_, 0, 1) ** 2 * v; P[..., 2] = c * w; k = np.abs(((ph / pi * 2) % 2) - 1)[None]
        J, W = skin(n, K, [(3, .8), (4, .2)]); M.grid(P, art(np.stack(np.broadcast_arrays(445 + 135 * k, 392 - 46 * v), -1)), J, W)
        # the hood: arches one behind the other. q: 0 at the crown, 1 at the lower corners; d: 0 at the face, 1 at the back
        K = 49; q = np.linspace(-1, 1, K); aq = np.abs(q); side = np.sign(q)
        fz, fy = I(aq, [0, .1, .2, .35, .5, .65, .8, .9, 1], [0, .20, .40, .64, .82, .94, 1, .93, .66]), I(aq, [0, .1, .2, .35, .5, .65, .8, .9, 1], [0, .035, .11, .27, .46, .65, .84, .95, 1]); fz, fy = gaussian_filter1d(fz, 1.2), gaussian_filter1d(fy, 1.2); fy[0] = fy[-1] = 1
        def arch(d, grow):
            """The arch at depth d, grown by so much."""
            W_ = I(d, [0, .15, .4, .65, .85, .95, 1], [.085, .093, .099, .095, .070, .038, .004]) + grow; top = I(d, [0, .15, .35, .6, .8, .93, 1], [.542, .560, .572, .566, .538, .500, .455]) + grow; low = I(d, [0, .3, 1], [.318, .312, .310]); x = I(d, [0, 1], [.196, -.006]) - grow * I(d, [0, .7, 1], [0, 0, 1])
            tilt = I(d, [0, .4, 1], [1, .3, 0]); z = side * fz * W_; y = top - (top - low) * fy; r = np.zeros((K, 3)); back = I(d, [.7, 1], [0, 1]); fold = I(d, [0, .1, .3, .8, 1], [0, .3, 1, 1, .2]) * .0042 * np.sin(aq * 9 + d * 13) * sm(.12, .4, aq) + .0035 * np.sin(d * 21 - aq * 5) * sm(.55, .9, aq) * sm(0, .2, d)
            r[:, 0] = x + tilt * (.016 * (1 - fy) - .020 * fy) + back * .020 * np.sin(fy * pi) * -1; r[:, 1] = y + (.35 + .65 * (1 - aq)) * fold; r[:, 2] = (z + side * fold * 1.2) * (d < 1); return r                              # closed at the back
        rows, dep_ = [], []
        for d in (.90, .70, .45, .22, .08, .02): rows.append(arch(d, -.0070)); dep_.append(-1)
        for t in np.linspace(-.35, 1.15, 7):                                     # the roll of the edge, about as thick as a finger
            a0 = arch(0., 0.); cen = arch(0., -.0030); nrm_ = np.stack([np.zeros(K), a0[:, 1] - cen[:, 1], a0[:, 2] - cen[:, 2]], -1); nrm_ /= np.maximum(np.linalg.norm(nrm_, axis=1), 1e-6)[:, None]; an = t * pi; rows.append(cen + nrm_ * (-np.cos(an) * .0062) + np.array([1., 0, 0]) * np.sin(an) * .0075); dep_.append(-.5 if t < .05 else 0)
        for d in (.035, .07, .12, .18, .25, .32, .40, .48, .56, .64, .72, .79, .85, .90, .94, .97, .99, 1.): rows.append(arch(d, .0014)); dep_.append(d)
        P = np.array(rows); n = len(P); dep_ = np.array(dep_)
        # what it wears: the cloth between the opening and the outline of the painted hood, the better side for both; the lining is the dark of the opening
        T_ = np.linspace(0, 1, 6); op_ = np.array([[522, 121], [578, 160], [614, 226], [650, 284], [674, 318], [640, 337]], float); ou_ = np.array([[526, 34], [582, 62], [638, 168], [686, 252], [702, 296], [668, 336]], float); lay = lambda e: np.stack([I(aq, T_, e[:, 0]), I(aq, T_, e[:, 1])], -1)
        tt = np.where(dep_ <= 0, .04, 1 - np.abs(1 - 2.0 * np.clip(dep_, 0, 1))); tt = np.where(dep_ > .5, .30 + .70 * tt, tt); U = lerp(lay(op_)[None], lay(ou_)[None], np.clip(tt, .04, .94)[:, None, None]); U = np.where((dep_ == -1)[:, None, None], np.array([512., 200.]), U); U = np.where((dep_ == -.5)[:, None, None], lerp(lay(op_)[None], np.array([512., 230.]), .12), U)
        hd = sm(.335, .425, P[..., 1]); J, W = skin(n, K, [(5, hd), (3, 1 - hd)]); M.grid(P, art(U), J, W)

        # the short capes: they lie on whatever is under them, from the neck outwards, and hang down from there
        from scipy.spatial import cKDTree
        bp, bj, bw = np.concatenate(M.p), np.concatenate(M.j), np.concatenate(M.w); ok = (bp[:, 1] > -.02) & (bp[:, 1] < .345); bp, bj, bw = bp[ok], bj[ok], bw[ok]; full = np.zeros((len(bp), 42)); [np.add.at(full, (np.arange(len(bp)), bj[:, k]), bw[:, k]) for k in range(4)]; full[:, [5, 40, 41]] = 0; tree = cKDTree(bp)
        NP = 61; f0 = .50; phi = np.linspace(f0, 2 * pi - f0, NP); dx, dz = np.cos(phi), np.sin(phi); gr = np.linspace(.05, .30, 51)
        def lie(bp):
            """How high things reach, in every direction from the neck, at every distance."""
            rel = bp[:, [0, 2]] - np.array([.086, 0.]); br, ba = np.hypot(rel[:, 0], rel[:, 1]), np.arctan2(rel[:, 1], rel[:, 0]) % (2 * pi); env = np.full((NP, 51), -.3)
            for k in range(NP):
                m_ = np.abs((ba - phi[k] + pi) % (2 * pi) - pi) * np.maximum(br, .08) < .016; b_, y_ = br[m_], bp[m_, 1]
                for h_ in range(51): z_ = np.abs(b_ - gr[h_]) < .008; env[k, h_] = y_[z_].max() if z_.any() else -.3
            return np.maximum(env, gaussian_filter(env, (1.0, .6)))
        env = lie(bp)
        def mantle(off, length, flare, folds, U0, U1, seed):
            n = 25; rs = np.random.RandomState(seed); Lp = length * (1 + .10 * np.cos(phi * 2 + pi) * 1) ; g_ = np.linspace(0, 1, n); R_, Y_ = np.zeros((n, NP)), np.zeros((n, NP)); R_[0] = .066; Y_[0] = .347 + off * .5
            for k in range(NP):
                r, y = R_[0, k], Y_[0, k]; ds = Lp[k] / (n - 1) / 4
                for h_ in range(1, (n - 1) * 4 + 1):
                    for an in np.linspace(1.50, -.2, 60):                         # as steep as it can fall without going into the body
                        r1, y1 = r + ds * np.cos(an) + ds * flare * np.sin(an), y - ds * np.sin(an)
                        if y1 >= np.interp(r1, gr, env[k]) + off and y1 >= np.interp(r1 + .008, gr, env[k]) + off * .4: break
                    r, y = r1, y1
                    if h_ % 4 == 0: R_[h_ // 4, k], Y_[h_ // 4, k] = r, y
            R_, Y_ = gaussian_filter(R_, (1.2, 1.5), mode='nearest'), gaussian_filter(Y_, (1.2, 1.5), mode='nearest'); R_ += .0030
            w_ = g_[:, None] ** 1.3 * .0068 * (np.sin(phi * folds) + .5 * np.sin(phi * folds * 1.7 + 1))[None]; R_ = R_ + w_; P = np.stack([.086 + R_ * dx, Y_, R_ * dz], -1)
            tang = P[-1] - P[-2]; tang /= np.linalg.norm(tang, axis=1)[:, None]; outw_ = np.stack([dx, np.zeros(NP), dz], -1); roll = [P[-1] + tang * .0030 + outw_ * .0030, P[-1] + tang * .0050, P[-1] + tang * .0020 - outw_ * .0040, P[-2] - outw_ * .0050, P[-4] - outw_ * .0050]   # the hem has a thickness
            P = np.concatenate([P, np.array(roll)]); vv = np.r_[g_, .97, .99, .97, .92, .80][:, None]
            a_ = np.abs((phi - pi) / (pi - f0)); a_ = 1 - np.abs(1 - 2 * a_); a_ = a_[None]                    # 0 at the front edge and at the spine, 1 over the shoulder
            U = lerp(lerp(np.array(U0[0], float), np.array(U0[1], float), a_[..., None]), lerp(np.array(U1[0], float), np.array(U1[1], float), a_[..., None]), vv[..., None])
            _, ix = tree.query(P.reshape(-1, 3), k=6); Wt = full[ix].mean(1).reshape(*P.shape[:2], 42); Wt[:9] = 0; Wt[:9, :, 3] = 1; Wt = gaussian_filter(Wt, (3.0, 2.5, 0), mode='nearest'); Wt[..., [8, 21, 9, 22]] *= .15; Wt[..., 3] += .10; o_ = np.argsort(-Wt, -1)[..., :4]; ww = np.take_along_axis(Wt, o_, -1); M.grid(P, art(U), o_, ww / ww.sum(-1, keepdims=True)); return P
        mantle(.006, .235, .10, 11, ([716, 452], [806, 498]), ([770, 556], [858, 604]), 1)
        # the upper one lies on the lower one and moves with it
        lw_ = np.zeros((len(M.p[-1]), 42)); [np.add.at(lw_, (np.arange(len(lw_)), M.j[-1][:, k]), M.w[-1][:, k]) for k in range(4)]; tree, full = cKDTree(M.p[-1]), lw_; env = np.maximum(env, lie(np.concatenate([bp, M.p[-1]])))
        P = mantle(.009, .168, .16, 9, ([648, 372], [742, 318]), ([712, 428], [820, 470]), 2)
        for g_ in range(len(M.p)):                                                # the sleeves are slimmer where the capes cover them, or they come through when an arm moves
            if M.p[g_].shape[0] == 61 * 27: A_ = M.p[g_].reshape(61, 27, 3); m_ = A_.mean(1, keepdims=True); A_[:] = m_ + (A_ - m_) * (1 - .34 * sm(112, 88, np.arange(27, 178, 2.5)))[:, None, None]
        # the clasps: a silver knot and a smaller one under it, at each front edge
        for k in (1, -2):
            for row, (rad, uv_) in zip((7, 12), ((.0165, (600, 393)), (.0125, (606, 440)))):
                cen = P[row, k]; no = np.cross(P[row + 2, k] - P[row - 2, k], P[row, k + 1 if k > 0 else k - 1] - P[row, k]); no /= np.linalg.norm(no); no = no if no[0] > 0 else -no; e2 = np.array([0, 1., 0]) - no * no[1]; e2 /= np.linalg.norm(e2); e1 = np.cross(e2, no); t = np.linspace(0, 2 * pi, 25); rr_ = np.array([1., 1.04, .92, .72, .46, .20, .01])[:, None]; hh_ = np.array([-.004, .0035, .0068, .0062, .0085, .0098, .0100])[:, None]; pet = 1 + .13 * np.cos(4 * t)[None]
                Q_ = cen + (np.cos(t) * rr_ * pet)[..., None] * e1 * rad + (np.sin(t) * rr_ * pet)[..., None] * e2 * rad * 1.1 + hh_[..., None] * no; U = np.stack([uv_[0] + np.cos(t) * rr_ * 26, uv_[1] - np.sin(t) * rr_ * (22 if row == 7 else 19)], -1); _, ix = tree.query(cen, k=12); J, W = skin(7, 25, [(3, 1.)]); M.grid(Q_, art(U), J, W)

    if body: return M
    # ---- the picture: body, skirt with its hem cut out, cape
    T = np.zeros((A, A, 4), np.float32); T[..., 3] = 255
    def lift(src, gx, gy): return cv2.remap(src.astype(np.float32), gx.astype(np.float32), gy.astype(np.float32), cv2.INTER_LANCZOS4 if src.ndim > 2 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    gy, gx = np.mgrid[0:A, 0:514].astype(np.float32); T[:, :514, :3] = lift(C, gx / 2.5 + 88, gy / 2.65)
    if 'hem' in o:
        gy, gx = np.mgrid[0:500, 0:508].astype(np.float32); X = (gx - 6) / 496 * 156 + 112; Y = (gy - 4) / 490 * 146 + 144; T[:500, 516:1024, :3] = lift(C, X, Y); T[:500, 516:1024, 3] = 255 * np.clip((I(X, hx_, hr) - Y) * 1.5 + .5, 0, 1)
    if not cape:                                                                   # the back: the sides of the front, drawn together over buckle, badge and zip, alike left and right of the spine
        gy, gx = np.mgrid[0:510, 0:508].astype(np.float32); Y = 27 + (gy - 4) / 500 * 180; t = (gx - 254) / 246; t = np.clip(t, -1, 1); at = np.abs(t); el, er, em = (I(Y, edge[0], q) for q in edge[1:]); src = np.where(at < .8, .40 + .45 * at / .8, .85 + (at - .8) / .2 * .15)
        yy = np.where(Y < 44, 44 + (44 - Y) * .4, Y); right = lift(C, em + (er - 2 - em) * src, yy); left = lift(C, em - (em - el - 2) * src, yy); k = sm(-.45, -.95, t)[..., None]; B = right * (1 - k) + left * k
        T[512:1022, 516:1024, :3] = B * (1 - .45 * np.exp(-(t / .035) ** 2) + .12 * np.exp(-((at - .09) / .04) ** 2))[..., None]
    if cape:
        n = 508; gy, gx = np.mgrid[0:n, 0:n].astype(np.float32); u, v = gx / n, gy / n; k = np.abs(((u * 4 + .0) % 2) - 1); vv = v; q = np.array(o['cape'], float); top = q[0] + (q[1] - q[0]) * k[..., None]; bot = q[3] + (q[2] - q[3]) * k[..., None]; XY = top + (bot - top) * vv[..., None]
        Cc = lift(gaussian_filter(C, (.4, .4, 0)), XY[..., 0], XY[..., 1]); shade = .92 + .16 * np.cos((u - .5) * 2 * pi * 4.5); T[512:1020, 516:1024, :3] = Cc * shade[..., None]; rg = o.get('rag', 0); rnd = np.random.RandomState(i); m = 9 + 8 * rg; kx = np.linspace(0, 1, m * 2 + 1); ky = np.where(np.arange(m * 2 + 1) % 2, rnd.uniform(.985, 1, m * 2 + 1), rnd.uniform(*[(.96, .985), (.86, .95), (.74, .92)][rg], m * 2 + 1)); T[512:1020, 516:1024, 3] = 255 * np.clip((I(u, kx, ky) - v) * 160 + .5, 0, 1)
    rgb = T[..., :3]; rgb += .55 * (rgb - gaussian_filter(rgb, (1.6, 1.6, 0)))
    # The picture has its light painted in. The broad part of it comes out again, so that the light of the place does the work; the creases stay dark.
    lum = np.maximum(rgb @ np.array([.3, .59, .11], np.float32), 1); on = (T[..., 3] > 128) & (lum > 3); far = gaussian_filter(np.where(on, np.log(lum), 0), 34) / np.maximum(gaussian_filter(on.astype(np.float32), 34), .02); mean = np.log(lum[on]).mean(); near = gaussian_filter(np.log(lum), 7)
    flat = np.clip(np.exp((mean - far) * .38), .7, 1.6); crease = 1 - .5 * np.clip(near - np.log(lum), 0, .6); rgb *= (flat * crease)[..., None] * o.get('dark', 1)
    if 'dark' in o: g = rgb.mean(2, keepdims=True); rgb = np.maximum(g + (rgb - g) * 1.6, 0)
    # What shines: on a suit of plate the grey and the golden parts are metal, their worn edges smoother; cloth and leather are not.
    hsv = cv2.cvtColor(np.clip(rgb, 0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32); hue, sat, val = hsv[..., 0], hsv[..., 1] / 255, hsv[..., 2] / 255; mt = o.get('metal', 0); gold = sm(8, 13, hue) * sm(32, 26, hue) * sm(.2, .35, sat); grey = sm(.34, .16, sat); m = np.clip(np.maximum(grey, gold) + (.35 if mt >= .45 else 0), 0, 1) * sm(.10, .30, gaussian_filter(val, 1.5)) * min(1, mt * 1.75); hi = np.clip(np.log(lum) - near, -.6, .6)
    m = gaussian_filter(m, 1.3); ro = np.clip((o.get('rough', .75) + (.10 if mt else .08)) * (1 - .30 * m) - .30 * np.clip(hi, 0, 1) + .22 * np.clip(-hi, 0, 1), .22, .98); Image.fromarray((np.dstack([np.zeros_like(m), ro, m]) * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(f'{OUT}/{name}-m.png')
    T = np.clip(T, 0, 255).astype(np.uint8); 
    Image.fromarray(T, 'RGBA').save(f'{OUT}/{name}.png')
    # how it stands out, as a normal map
    g = rgb @ np.array([.3, .59, .11], np.float32) / 255; g = np.clip(gaussian_filter(g, 1.2) - gaussian_filter(g, 14), -.25, .25); dx, dy = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3); N3 = np.dstack([-dx * 1.9, dy * 1.9, np.ones_like(g)]); N3 /= np.linalg.norm(N3, axis=2)[..., None]
    Image.fromarray(((N3 * .5 + .5) * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(f'{OUT}/{name}-n.png')

    p, uv, j, w, f = np.concatenate(M.p), np.concatenate(M.u), np.concatenate(M.j), np.concatenate(M.w), np.concatenate(M.f)
    # normals, the same on both sides of a seam
    fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); key = np.unique(np.round(p, 5), axis=0, return_inverse=True)[1].reshape(-1); nn = np.zeros((key.max() + 1, 3)); [np.add.at(nn, key[f[:, k]], fn) for k in range(3)]; nn = nn[key]; nn /= np.maximum(np.linalg.norm(nn, axis=1), 1e-9)[:, None]
    for k, v, t in [('p', p, np.float32), ('n', nn, np.float32), ('u', uv, np.float32), ('j', j, np.uint8), ('w', w, np.float32), ('f', f, np.uint16)]: v.astype(t).tofile(f'{OUT}/{name}.{k}')
    json.dump({'name': name, 'cape': cape, 'metal': o.get('metal', .15), 'rough': o.get('rough', .75), 'glow': o.get('glow', .1)}, open(f'{OUT}/{name}.json', 'w')); print(name, len(p), len(f), flush=True)
if __name__ == '__main__':
    for i in ([int(v) for v in sys.argv[2:]] or sorted(D)): make(i)
    import subprocess                                                              # these are cut out of their drawings by hand
    for n, own in (('5', 'sunking.py'), ('7', 'reaper.py')):
        if not sys.argv[2:] or n in sys.argv[2:]: subprocess.run([sys.executable, os.path.join(HERE, own), OUT], check=True)
