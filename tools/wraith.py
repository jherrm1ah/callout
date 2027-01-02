"""Builds the Wraith (SR-9) from its blueprint: game/assets/guns/wraith.glb.
python tools/wraith.py <folder with the fonts RussoOne, RacingSansOne (Google Fonts, OFL)> [samples]   (needs bpy, numpy, Pillow, shapely, mapbox_earcut)
Everything is in the millimetres of the drawing: a from the muzzle back, b down from the top line, h out to a side. Shapes are cut plates with round edges;
fine lines, grip texture and lettering are drawn flat (`draw`) and baked with the light in the corners by Blender's Cycles."""
import math, os, sys
import numpy as np
import mapbox_earcut as earcut
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from shapely.geometry import Polygon
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

LEN, TALL, TRIG = 782, 240, (433.5, 118)               # where the pad of the trigger is
PARTS = []                                              # (part, material, corners [a, h, b], normals, triangles)


def turn(x): a, b = x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]; return a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]


def fillet(p):
    out = []; n = len(p)
    for i, c in enumerate(p):
        if len(c) < 3: out.append(c); continue
        o, a, b = (np.array(q[:2], float) for q in (c, p[i - 1], p[(i + 1) % n])); u, v = a - o, b - o; lu, lv = np.hypot(*u), np.hypot(*v); u /= lu; v /= lv; half = math.acos(np.clip(u @ v, -1, 1)) / 2; d = min(c[2] / math.tan(half), lu * .49 if len(p[i - 1]) > 2 else lu * .95, lv * .49 if len(p[(i + 1) % n]) > 2 else lv * .95); R = d * math.tan(half)
        m = (u + v) / np.hypot(*(u + v)); m = o + m * R / math.sin(half); s, e = o + u * d - m, o + v * d - m; w = math.atan2(s[0] * e[1] - s[1] * e[0], s @ e); k = max(2, int(abs(w) / .2))
        for j in range(k + 1): t = w * j / k; out.append((m[0] + s[0] * math.cos(t) - s[1] * math.sin(t), m[1] + s[0] * math.sin(t) + s[1] * math.cos(t)))
    return out


def soft(p, r, n=3):
    """A polygon with every corner rounded."""
    o = Polygon(fillet(p)); q = o
    while r > .05:                                       # thin plates take as much of it as they can
        q = o.buffer(-r, join_style='mitre').buffer(2 * r, quad_segs=n).buffer(-r, quad_segs=n)
        if q.area > .9 * o.area: break
        r *= .6; q = o
    return max(q.geoms, key=lambda g: g.area) if hasattr(q, 'geoms') else q


def rings(poly, r=0):
    out = []
    for k, c in enumerate([poly.exterior, *poly.interiors]):
        p = np.array(c.coords)[:-1]; keep = [0]
        for i in range(1, len(p)):
            if np.hypot(*(p[i] - p[keep[-1]])) > .12: keep.append(i)
        p = p[keep]; d = np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]); p = p if (d > 0) == (k == 0) else p[::-1]; out.append(p)
    return out


def solid(outline, holes, lo, hi, bev, seg, rad, put, mat, part, both=True):
    """A plate from lo to hi: outline (u, v) with holes, its edges rounded by bev. put(u, v, w) gives (a, h, b)."""
    P = soft(outline, max(rad, bev * 1.08) if rad else 0)
    for q in holes: P = P.difference(soft(q, min(rad, 3) if rad else 0))
    P = max(P.geoms, key=lambda g: g.area) if hasattr(P, 'geoms') else P; R = rings(P); V, N, F = [], [], []; base = 0; caps = ([], [])
    def inset(p, d): n = np.roll(p, -1, 0) - p; n = np.stack([n[:, 1], -n[:, 0]], 1) / np.hypot(*n.T)[:, None]; m = n + np.roll(n, 1, 0); m /= np.hypot(*m.T)[:, None]; return p - m * d / np.clip((m * n).sum(1), .5, 1)[:, None]
    def whole(d): q = [inset(p, d) for p in R]; c = Polygon(q[0], q[1:]); return c.is_valid and c.area > .2 * P.area
    while bev > .03 and not whole(bev): bev *= .88        # a narrow place cannot take the whole round edge
    assert whole(bev), (mat, part, outline[:3])
    st = [(i / seg) * math.pi / 2 for i in range(seg + 1)] if bev else [0]
    levels = [(lo + bev * (1 - math.sin(t)), bev * (1 - math.cos(t)), math.cos(t), -math.sin(t)) for t in reversed(st)] + [(hi - bev * (1 - math.sin(t)), bev * (1 - math.cos(t)), math.cos(t), math.sin(t)) for t in st]
    for p in R:
        n = len(p); e = np.roll(p, -1, 0) - p; L = np.hypot(*e.T)[:, None]; o = np.stack([e[:, 1], -e[:, 0]], 1) / L; pl, po = np.roll(L, 1, 0), np.roll(o, 1, 0)
        m = o + po; m /= np.hypot(*m.T)[:, None]; cs = np.clip((m * o).sum(1), .5, 1)[:, None]; sharp = ((o * po).sum(1) < math.cos(math.radians(40)))
        w = o * L + po * pl; w /= np.hypot(*w.T)[:, None]
        # two corners at every point: where the outline turns sharply each side keeps its own light
        idx = np.zeros((len(levels), n, 2), int)
        for k, (h, d, c, s) in enumerate(levels):
            q = p - m * d / cs
            for side, nn in ((0, np.where(sharp[:, None], po, w)), (1, np.where(sharp[:, None], o, w))):
                idx[k, :, side] = np.arange(n) + base; base += n; V.append(np.column_stack([q, np.full(n, h)])); N.append(np.column_stack([nn * c, np.full(n, s)]))
        for k in range(len(levels) - 1):
            a, b = idx[k, :, 1], np.roll(idx[k, :, 0], -1); c, d = idx[k + 1, :, 1], np.roll(idx[k + 1, :, 0], -1); F.append(np.column_stack([a, b, d])); F.append(np.column_stack([a, d, c]))
        caps[0].append(p - m * levels[0][1] / cs); caps[1].append(p - m * levels[-1][1] / cs)
    for cap, h, s in ((caps[0], lo, -1), (caps[1], hi, 1)):
        q = np.concatenate(cap); T = earcut.triangulate_float64(q, np.cumsum([len(c) for c in cap]).astype(np.uint32)).reshape(-1, 3).astype(int)
        x = q[T]; ar = turn(x); T = np.where((ar * s > 0)[:, None], T, T[:, ::-1]); V.append(np.column_stack([q, np.full(len(q), h)])); N.append(np.tile([0, 0, s], (len(q), 1)).astype(float)); F.append(T + base); base += len(q)
    add(part, mat, np.concatenate(V), np.concatenate(N), np.concatenate(F), put)


def add(part, mat, V, N, F, put):
    o = np.array(put(0, 0, 0), float); M = np.array([np.array(put(*e), float) - o for e in np.eye(3)]); W = V @ M + o; K = N @ M; x = W[F]; g = np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]); flip = (g * K[F].mean(1)).sum(1) < 0
    F = np.where(flip[:, None], F[:, ::-1], F); ok = np.linalg.norm(g, axis=1) > 1e-7; PARTS.append((part, mat, W, K, F[ok]))


def plate(mat, out, hw, holes=(), bev=1.5, seg=2, rad=1.5, part='body', side=0, inn=0):
    """Cut from the side: both halves in one, or only on one side (-1 the left, 1 the right) from inn to hw."""
    lo, hi = (-hw, hw) if not side else (inn, hw) if side > 0 else (-hw, -inn); solid(out, holes, lo, hi, bev, seg, rad, lambda u, v, w: (u, w, v), mat, part)


def bar(mat, sec, a0, a1, bev=.8, seg=2, rad=.8, part='body'): solid(sec, (), a0, a1, bev, seg, rad, lambda u, v, w: (w, u, v), mat, part)
def box(a0, b0, a1, b1): return [(a0, b0), (a1, b0), (a1, b1), (a0, b1)]
def disc(c, r, n=20): return [(c[0] + r * math.cos(i * 2 * math.pi / n), c[1] + r * math.sin(i * 2 * math.pi / n)) for i in range(n)]
def oct8(hw, b0, b1, c, d=None): d = d or c; return [(-hw + c, b0), (hw - c, b0), (hw, b0 + c), (hw, b1 - d), (hw - d, b1), (-hw + d, b1), (-hw, b1 - d), (-hw, b0 + c)]


def lathe(mat, prof, b, n=32, part='body', h=0):
    """Turned round a line along the barrel: prof is [(a, r), ...]; a corner keeps its edge where the profile turns sharply."""
    V, N, F = [], [], []; base = 0; t = np.arange(n + 1) * 2 * math.pi / n; C, S = np.cos(t), np.sin(t)
    for (a0, r0), (a1, r1) in zip(prof, prof[1:]):
        d = math.hypot(a1 - a0, r1 - r0); na, nr = (r1 - r0) / d, (a0 - a1) / d
        for a, r in ((a0, r0), (a1, r1)): V.append(np.column_stack([np.full(n + 1, a), h + r * C, b + r * S])); N.append(np.column_stack([np.full(n + 1, na), nr * C, nr * S]))
        i = np.arange(n) + base; j = i + n + 1; F += [np.column_stack([i, i + 1, j + 1]), np.column_stack([i, j + 1, j])]; base += 2 * (n + 1)
    add(part, mat, np.concatenate(V), np.concatenate(N), np.concatenate(F), lambda u, v, w: (u, v, w))


def screw(c, r, hw, mat='steel', side=0):
    for s in ([-1, 1] if not side else [side]): plate(mat, disc(c, r, 18), hw, bev=min(.7, r * .25), seg=2, rad=0, side=s, inn=hw - 5)


def build():
    W, B, C, D = 'white', 'black', 'rubber', 'steel'
    # --- handguard: a white shell with slots over a dark inside
    plate(B, [(22, 22), (303, 22), (303, 71), (22, 71)], 20, bev=1)
    vents = [[(a - 7.5, 22.4), (a + 7.5, 22.4), (a + 6, 26), (a - 6, 26)] for a in (34, 59, 84, 108.5, 133, 158, 183, 207.5, 231)] + [[(a - 7.5, 23), (a + 7.5, 23), (a + 7.5, 26), (a - 7.5, 26)] for a in (254, 279)]
    plate(W, [(16, 19.6), (304.5, 19.6), (304.5, 33), (16, 33)], 21.5, vents, bev=1.6, seg=3, rad=.8)
    plate(W, [(17, 28), (304.5, 28), (304.5, 73.4), (20.5, 73.4), (12, 65.5), (12, 35)], 26.5, [box(26, 30.4, 200.5, 69), box(204, 31.2, 241, 35), box(204, 64.6, 242, 68.8), box(246, 29.9, 296, 37.4)], bev=2.6, seg=3, rad=2)
    plate(B, box(25, 29, 297, 70), 23.4, bev=.5)
    for a0, a1 in ((27.5, 57.5), (61.5, 87.5), (92, 120.3), (125, 152.5), (157, 199)): bar(C, [(-25.4, 30.8), (25.4, 30.8), (28.3, 39.5), (28.3, 58.2), (25.4, 68.6), (-25.4, 68.6), (-28.3, 58.2), (-28.3, 39.5)], a0, a1, bev=1.1, seg=2, rad=1.2)
    plate(C, box(247, 31, 295, 36.4), 25.2, bev=.8)
    plate(B, [(212, 38.4), (258, 38.4), (269.5, 43), (269.5, 54.6), (246, 60.4), (212, 60.4)], 28.4, bev=1.1, rad=1.6); plate(B, box(203, 46, 214, 51), 27.4, bev=.6); plate(B, box(232, 40.5, 246, 58.5), 30, bev=1, rad=1)
    for c in ((223.5, 48.6), (256, 48.4)): screw(c, 4.1, 30.2)
    screw((282, 49.6), 3, 27, B)
    for b in (33, 49, 65.5): screw((24.3, b), 2.2, 26.9, B)
    # --- muzzle
    lathe(B, [(14, 18.6), (3.2, 18.6), (0, 16), (-2, 13.4), (-2, 8.2), (2, 7), (2, 5.6), (30, 5.4), (30, 0)], 51, 40)
    for i in range(8): t = i * math.pi / 4 + .39; lathe(D, [(1, 1.6), (-2.6, 1.6), (-2.6, 0)], 51 + 11 * math.sin(t), 10, h=11 * math.cos(t))
    # --- rail along the top
    bar(B, [(-9, 9.2), (-7.6, 7.2), (-10.6, 5.6), (-10.6, 3.9), (10.6, 3.9), (10.6, 5.6), (7.6, 7.2), (9, 9.2)], 20, 490, bev=.5, seg=1, rad=0)
    a = 20.5; n = 0
    while a < 485: bar(B, [(-10.6, 5.4), (-10.6, 3), (-8.6, 1.4), (8.6, 1.4), (10.6, 3), (10.6, 5.4)], a, a + 5.4 if n else a + 9, bev=.45, seg=1, rad=0); a += 10.05 if n else 14; n = 1
    plate(B, box(18, 8, 490, 20.5), 11, bev=.6)
    plate(B, [(6, 9), (146, 9), (146, 19.8), (6, 19.8)], 14.5, bev=1, rad=1); plate(B, box(5, 7.6, 16, 20.4), 12.6, bev=1, rad=1); plate(B, box(28, 10.4, 41, 19), 15.4, bev=.7)
    plate(B, [(146, 10.4), (168, 10.4), (173, 9), (198, 9), (212, 9.6), (424, 9.6), (424, 15.4), (146, 19)], 13, bev=.8, rad=.8)
    for i in range(20): plate(B, box(221 + i * 10, 14.6, 227.4 + i * 10, 19.9), 12.6, bev=.4, seg=1, rad=.5)
    plate(B, [(423, 11), (432, 8.6), (490, 8.6), (490, 20.8), (423, 20.8)], 15, bev=1, rad=1.2)
    for c in ((155.5, 12.8), (205, 12.8), (431, 14.6)): plate(B, disc(c, 6.3, 24), 15.6, bev=1, rad=0); screw(c, 3.3, 16.2)
    for a in (90.5, 102, 113.5, 130.5, 480): screw((a, 14), 1.9, 15 if a < 400 else 15.5)
    # --- charging handle, a wing on each side
    plate(B, [(470, 15.8), (500, 14.6), (500, 27.4), (478, 27.4)], 9.5, bev=.8, part='handle'); plate(B, [(496, 14.2), (516.5, 14.2), (519.5, 17), (519.5, 27.2), (499, 27.6), (496, 25)], 23.5, bev=1.5, seg=2, rad=1.6, part='handle'); plate(D, box(502, 13.4, 505, 26), 20, bev=.6, part='handle')
    # --- receiver: white shell above, dark below
    plate(W, [(304, 19.6), (421, 19.6), (421, 21.2), (506, 21.2), (506, 66, 25), (306, 70.2)], 25, bev=2.8, seg=3, rad=2.2)
    plate(W, [(361, 30.4, 2), (499.6, 30.4, 2), (499.6, 43.6, 2), (361, 45.8, 5)], 26, bev=.9, rad=2); plate(W, box(316, 30.8, 358.4, 41.6), 25.8, bev=.7, rad=1)
    low = [(307, 66), (505, 58), (508, 29.8), (527, 29.8), (527, 92), (512, 99), (492, 108.4), (452, 108.4), (402, 109.5), (398, 116), (398, 143.6), (314, 131), (312.5, 128), (312.5, 84), (308, 77)]
    plate(B, low, 19.5, bev=1.6, seg=2, rad=1.5); plate(B, [(324, 76), (362, 69), (362, 134.6), (324, 129)], 20.8, bev=1.2, rad=2.5); plate(B, [(385, 69), (455, 69), (500, 70), (500, 100), (488, 106.4), (385, 106.4)], 20.6, bev=1, rad=2)
    plate(B, [(311.5, 81), (317, 83), (320.5, 90), (320.5, 126), (316, 130.6), (311.5, 128)], 21.4, bev=1.2, rad=1.6); plate(B, [(313, 127.6), (400, 140.4), (400, 147.4), (313, 134.4)], 21, bev=1.3, rad=1.4)
    plate(B, [(505, 29.8), (521, 29.8), (521, 90), (505, 90)], 21.6, bev=1.2, rad=1)
    plate(B, [(396, 104), (448, 104.6), (458, 112), (458, 147), (404, 149.2, 4), (396, 143)], 7.5, [[(398.4, 109.4, 15), (442, 109.4, 15), (452, 122, 14), (450.6, 138, 12), (434, 145, 14), (398.4, 145, 12)]], bev=1.6, seg=2, rad=2)
    plate(D, [(430.5, 100), (441.5, 100), (440.5, 118), (437.6, 127), (437.2, 140.4), (433.4, 140.4), (433, 129), (434.4, 118)], 4, bev=1.3, seg=3, rad=1, part='trigger')
    # levers and pins
    plate(B, disc((463.5, 86), 5.2, 24), 24, bev=1.1, rad=0); plate(B, [(460.4, 86), (466.6, 86), (467, 105), (464.6, 108.4), (460.4, 107)], 23.4, bev=1, rad=1.2)
    plate(B, box(385.6, 87.4, 414, 95.4), 23, bev=1, rad=1.2); plate(B, box(413, 84.4, 432, 95.4), 21.8, bev=.9, rad=1.2); screw((373.4, 91), 4.4, 22.6, B); plate(B, box(367, 88.6, 388, 93.4), 21.8, bev=.7)
    plate(B, disc((396.5, 55.5), 5.4, 24), 30, bev=2.4, seg=3, rad=0, side=-1, inn=23); plate(B, [(394, 55), (399, 55), (399.6, 78), (404, 74), (406, 76), (401, 83), (393.6, 83)], 27.4, bev=.9, rad=.8, side=-1, inn=18)
    screw((489, 74), 3, 21.6)
    # where cases fly out, on the right
    plate(D, [(366, 34), (424, 34), (427, 37), (427, 48), (424, 51), (366, 51)], 26.5, bev=.3, rad=1, side=1, inn=20); plate(B, [(363, 31.6), (428, 31.6), (430.5, 35), (430.5, 50), (427, 53.8), (363, 53.8)], 27.6, [[(367, 35), (423, 35), (426, 38), (426, 47), (423, 50), (367, 50)]], bev=.8, rad=1, side=1, inn=20)
    # --- magazine
    plate(B, [(322, 96), (398, 96), (398.6, 217), (321, 206)], 12.6, bev=2, seg=3, rad=2, part='mag'); plate(C, [(332, 141), (388, 149.6), (388, 172), (378.6, 177), (377.6, 210.4), (332, 204)], 13.6, bev=.7, rad=1.6, part='mag')
    plate(B, [(324, 138), (328.6, 138.7), (328.6, 205), (324, 204.4)], 13.5, bev=.6, part='mag'); plate(B, [(394, 150), (397.4, 150.4), (397.4, 214), (394, 213.6)], 13.5, bev=.6, part='mag')
    plate(B, [(385.6, 174), (390, 176), (392.4, 180), (392.4, 208), (388, 212), (383, 211), (380.4, 207), (380.4, 180)], 14, [[(386, 177), (389.6, 181), (389.6, 207), (386, 209), (383.4, 206), (383.4, 181)]], bev=.5, rad=1.6, part='mag'); plate(D, box(383, 178, 390, 208), 12.9, bev=.2, rad=0, part='mag')
    plate(B, [(321, 203.6), (399, 215.4), (401.4, 222), (398, 225.4), (327, 225.4), (320, 221), (315.4, 213), (317, 207)], 15, bev=2, seg=3, rad=1.8, part='mag')
    # --- stock with the grip in one
    outer = [(526, 92), (592, 92), (613.6, 140), (626, 171), (621, 175.8), (600, 182), (560, 195.4), (520, 211.6), (494, 219.6, 6), (490.4, 210), (462.6, 149), (455.4, 147, 5), (455.4, 107.6, 6), (491, 106), (493.4, 83.2, 20), (526, 83)]
    thumb = [(503, 121, 10), (503, 96.6, 24), (581, 96.6, 9), (609.4, 156, 3), (607, 162, 6), (546, 184.6, 7)]; tri = [(602.4, 105.4, 4), (652.4, 105.4, 4), (645, 139, 5), (622.4, 147.6, 5)]
    plate(W, outer, 17.5, [thumb, tri], bev=5, seg=4, rad=2.2)
    plate(W, [(527, 60), (538, 60), (538, 30.6), (756.5, 30.6), (756.5, 167.4), (748, 166), (731, 157), (678, 157, 20), (640, 170.5), (619.8, 176.2), (584, 95.4, 10), (527, 95.4)], 24, [tri], bev=3.4, seg=3, rad=2.4)
    plate(W, [(552, 67.8), (747.4, 67.8, 9), (747.4, 155.6), (735.6, 148), (735.6, 78.6, 9), (689, 78.6, 8), (673, 90.2, 8), (579, 90.2), (574, 94), (536, 94), (546, 71)], 25, bev=.8, rad=1.6)
    plate(B, [(518, 30.6), (533, 30.6), (537.2, 35), (537.2, 60.6), (518, 60.6)], 23, bev=1.2, rad=1.6)
    plate(C, [(597, 29.2), (742.6, 29.2), (742.6, 56, 9), (620, 56, 8)], 25.4, bev=2.6, seg=3, rad=2)
    plate(C, [(655, 167.6), (680, 157), (731, 157), (748.6, 167.6)], 21, bev=1.2, rad=1)
    plate(C, [(756, 30.2), (779, 30.2), (782, 34), (780.6, 62), (778.4, 99), (780.4, 140), (782, 163), (779, 167.8), (756, 167.8)], 24.8, bev=3, seg=3, rad=2); plate(B, box(755, 31, 758.6, 167), 25.3, bev=.6)
    plate(B, disc((554.6, 82), 8.6, 28), 25.8, bev=1, rad=0); plate(D, disc((554.6, 82), 5.8, 24), 26.4, bev=.8, rad=0)
    # rubber on the grip, front and back
    plate(C, [(463.6, 149.4), (485, 149.4, 6), (494.4, 167, 8), (509, 171.6, 8), (519.6, 190, 8), (515, 205.6, 4), (493, 210.4, 2)], 18.3, bev=2.4, seg=3, rad=1.6)
    plate(C, [(505.4, 128, 2), (541, 176.6, 1.5), (527, 177.6, 4), (516.4, 160, 8), (506, 155.4, 8), (500, 140, 5)], 18.3, bev=2.4, seg=3, rad=1.6)
    # --- foregrip and the light in front of it
    plate(B, box(20.5, 72, 311, 82.6), 11, bev=.8); plate(B, [(176, 76), (216, 76), (211, 84), (181, 84)], 13, bev=.8)
    plate(W, [(110.6, 74.8), (172, 74.8, 5), (181, 83, 5), (211, 83, 5), (220, 74.8, 5), (268, 74.8, 3), (279, 85.4, 4), (312, 85.4, 11), (312, 133, 4), (213, 188, 12), (196, 179.6, 5), (176, 130), (161.6, 94.2, 6), (136, 94.2, 6), (126.4, 112.4, 3), (111, 112.4, 2)], 15, [[(212.4, 97, 13), (298.4, 97, 2.5), (298.4, 125, 3), (238.6, 156.6, 4)]], bev=4, seg=4, rad=2.2)
    plate(C, [(180, 136.6, 2), (202, 120, 7), (226.4, 163.6, 8), (217, 174, 7), (197.4, 173.2, 2)], 15.8, bev=2, seg=3, rad=2)
    for c in ((163, 83.4), (229, 83.4)): screw(c, 4.4, 15.6)
    plate(B, box(43, 74.6, 84.4, 91), 10.5, bev=1.4, rad=1.6); plate(B, box(80, 80.6, 109, 91), 9, bev=1); plate(D, box(49, 79.6, 75, 84), 11.2, bev=.6, rad=1)
    bar(B, oct8(13.4, 92, 118.4, 5), 43, 108.6, bev=1.2, rad=1); bar(B, oct8(11, 94.6, 114, 4), 107, 114, bev=.6)
    lathe(B, [(44, 14), (40.6, 16.2), (28.4, 16.2), (25, 14.2), (23.4, 14.2), (20, 15.8), (13, 14.2), (10.6, 12.6), (10.6, 11), (14.5, 10.4)], 105.4, 36); lathe('glass', [(14.4, 10.5), (13.6, 6), (13.2, 0)], 105.4, 28)
    plate(D, box(66.4, 103, 99, 106.2), 13.9, bev=.3, rad=1)


# ---------------------------------------------------------------- what is drawn on it
Z = 8                                                   # dots to the millimetre
def draw(fonts, right):
    """(height 0..255 with 128 as the surface, lettering RGBA) of one side; the right one reads the right way round too."""
    w, h = LEN * Z, TALL * Z; H = Image.new('L', (w, h), 128); D = Image.new('RGBA', (w, h), (0, 0, 0, 0)); X = (lambda a: (LEN - a) * Z) if right else (lambda a: a * Z); d, c = ImageDraw.Draw(H), ImageDraw.Draw(D); pt = lambda L: [(X(a), b * Z) for a, b in L]
    def line(L, mm=.8, v=20): d.line(pt(L), fill=v, width=int(mm * Z), joint='curve')
    for L in ([(312, 30), (312, 69)], [(305, 62), (360, 62), (487, 60.5), (497, 55), (502, 47), (502, 23)], [(359, 59), (388, 59)], [(349, 67), (350, 64), (388, 62.6)], [(250, 62), (303, 62)], [(272, 30), (272, 37)],
              [(678, 57), (652, 149)], [(539, 51), (612, 50)], [(748, 150), (748, 72), (741, 66)], [(735, 86), (735, 121), (730, 126), (618, 162), (543, 194), (533, 177)], [(497, 96), (506, 89), (522, 86)], [(460, 137), (466, 143), (482, 138), (497, 124)], [(590, 101), (614, 156)],
              [(114, 93), (128, 93)], [(160, 93.4), (214, 93.4)], [(303, 93), (303, 126), (238, 160)], [(198, 99), (200, 106)], [(178, 127), (196, 112.5)], [(180, 130), (198, 115.5)],
              [(434, 74), (434, 104)], [(455, 74), (455, 104)], [(328, 205.6), (390, 215)], [(326, 218), (396, 220)], [(762, 32), (762, 166)], [(50, 110), (104, 110)], [(50, 97), (104, 97)], [(618, 48), (738, 48)], [(612, 37), (741, 37)], [(36, 12), (36, 19)], [(54, 17), (76, 17)], [(226, 12.4), (420, 12.4)]): line(L)
    for b in range(40, 160, 9): line([(770, b), (779, b)], 1.6, 60)
    # the grip texture: small pyramids
    tex = Image.new('L', (w, h), 128); t = ImageDraw.Draw(tex); s = 2.5 * Z
    for k in range(-h, w + h, int(s)): t.line([(k, 0), (k + h, h)], fill=10, width=8); t.line([(k, h), (k + h, 0)], fill=10, width=8)
    mask = Image.new('L', (w, h), 0); m = ImageDraw.Draw(mask)
    for L in ([(184, 138), (200, 125.4), (204.6, 128), (220.4, 158), (218.4, 166), (212, 171), (198.6, 170.4)], [(468.4, 152), (482, 152), (485.4, 155), (492.4, 168), (507, 174.4), (516.4, 190), (516.4, 194.6), (513, 203), (495.6, 207)], [(508, 136), (535.6, 174), (529, 174.6), (518.6, 160), (510, 153), (503.4, 141.6)], [(334, 143.4), (386, 151.4), (386, 170), (376.6, 176), (375.6, 207.6), (334, 202)], [(664, 166), (681, 159), (730, 159), (744, 166)], [(248, 32), (294, 32), (294, 35.6), (248, 35.6)], [(622, 50.6), (736, 50.6), (733, 54.4), (624, 54.4)]): m.polygon(pt(L), fill=255)
    H.paste(tex, (0, 0), mask); H = H.filter(ImageFilter.GaussianBlur(1.3)); K = (30, 31, 33, 255); P = (226, 226, 222, 255); R = (196, 40, 34, 255)
    heads = [((223.5, 48.6), 2), ((256, 48.4), 2), ((155.5, 12.8), 1.7), ((205, 12.8), 1.7), ((431, 14.6), 1.7), ((163, 83.4), 2.3), ((229, 83.4), 2.3), ((554.6, 82), 3), ((489, 74), 1.5), ((282, 49.6), 1.4)]; dd = ImageDraw.Draw(H)
    for (a, b), r in heads: q = pt([(a + r * math.cos(i * math.pi / 3), b + r * math.sin(i * math.pi / 3)) for i in range(6)]); dd.polygon(q, fill=0); c.polygon(q, fill=(10, 10, 11, 255))
    def text(s, at, mm, font, col, deg=0, lean=0):
        f = ImageFont.truetype(os.path.join(fonts, font), 400); x0, y0, x1, y1 = f.getbbox(s); g = Image.new('L', (x1 - x0 + 200, y1 - y0 + 200), 0); ImageDraw.Draw(g).text((100 - x0, 100 - y0), s, font=f, fill=255, stroke_width=0 if 'Racing' in font else 8, stroke_fill=255); k = mm * Z / (y1 - y0)
        if lean: g = g.transform(g.size, Image.AFFINE, (1, lean, -lean * g.height / 2, 0, 1, 0), Image.BICUBIC)
        g = g.resize((int(g.width * k), int(g.height * k)), Image.LANCZOS).rotate(-deg if right else deg, Image.BICUBIC, expand=True); D.paste(Image.new('RGBA', g.size, col), (int(X(at[0]) - g.width / 2), int(at[1] * Z - g.height / 2)), g)
    o = (X(343), 94.6 * Z); q = lambda r: [o[0] - r * Z, o[1] - r * Z, o[0] + r * Z, o[1] + r * Z]; c.ellipse(q(14.4), fill=P); c.ellipse(q(11.6), fill=(0, 0, 0, 0)); c.polygon([(o[0] + (12.4 if i % 2 == 0 else 4.9) * Z * math.sin(i * math.pi / 5), o[1] - (12.4 if i % 2 == 0 else 4.9) * Z * math.cos(i * math.pi / 5)) for i in range(10)], fill=P)
    text('PROTOTYPE', (343, 115), 4.4, 'RussoOne-Regular.ttf', P); text('SR-9', (632, 79.2), 10, 'RussoOne-Regular.ttf', K, 0, .22); text('ST', (140, 83.4), 8.6, 'RacingSansOne-Regular.ttf', K, 0, .1)
    text('PROTOTYPE DIVISION', (692.6, 133.4), 5.2, 'RussoOne-Regular.ttf', K, 18.2); text('PROTOTYPE DIVISION', (271.6, 148.4), 5.2, 'RussoOne-Regular.ttf', K, 29); text('ST', (732 if right else 699, 146.8), 9.6, 'RacingSansOne-Regular.ttf', K, 0, .1); text('Division', (708.6 if right else 723, 148.6), 5.4, 'RacingSansOne-Regular.ttf', K, 0, .25)
    for L in ([(461, 117), (467.6, 112)], [(462, 123), (478, 111.4)], [(463, 129.4), (487, 111.4)], [(464.6, 135.6), (488, 118)]): c.line(pt(L), fill=K, width=int(1.3 * Z)); ImageDraw.Draw(H).line(pt(L), fill=20, width=int(1.2 * Z))
    def shot(a, b, col): L = [(a - 3, b - 1.1), (a + 1, b - 1.1), (a + 3, b), (a + 1, b + 1.1), (a - 3, b + 1.1)]; c.polygon(pt(L), fill=col)
    shot(446, 88, P); shot(462.6, 76.6, R); [shot(478, 85.6 + i * 3.1, R) for i in range(3)]
    return H, D


def bake(fonts, samples):
    import bpy
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    tmp = os.environ.get('TMPDIR', '/tmp'); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; co = lambda W: np.column_stack([W[:, 0], W[:, 1], -W[:, 2]]) / 100      # one unit is 10 cm
    # faces nobody can ever see go: those from which no look gets out past the parts that stay where they are
    still = [(co(W), F) for p, _, W, _, F in PARTS if p == 'body']; off = np.cumsum([0] + [len(v) for v, _ in still]); tree = BVHTree.FromPolygons([Vector(v) for v in np.concatenate([v for v, _ in still])], np.concatenate([f + o for (_, f), o in zip(still, off)]).tolist())
    g = np.arange(40) + .5; ph = np.arccos(1 - 2 * g / 40); th = math.pi * (1 + 5 ** .5) * g; ways = np.column_stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)]); cut = 0
    few = ((1 / 3, 1 / 3, 1 / 3), (.8, .1, .1), (.1, .8, .1), (.1, .1, .8), (.48, .48, .04), (.04, .48, .48), (.48, .04, .48)); many = [((i + .34) / 14, (j + .33) / 14, 1 - (i + j + .67) / 14) for i in range(14) for j in range(14 - i)]
    V, N, F, M, O = [], [], [], [], []; base = 0; mats = ['white', 'black', 'rubber', 'steel', 'glass']; names = sorted({p[0] for p in PARTS})
    for part, mat, W, K, T in PARTS:
        P = co(W); K = K * [1, 1, -1]; K /= np.linalg.norm(K, axis=1, keepdims=True); T = T[:, ::-1]; keep = []
        for t in T:
            q = P[t]; n = np.cross(q[1] - q[0], q[2] - q[0]); n /= np.linalg.norm(n) + 1e-12; seen = False
            for u in (few if max(np.linalg.norm(q - np.roll(q, 1, 0), axis=1)) < .12 else many):
                o = Vector(u[0] * q[0] + u[1] * q[1] + u[2] * q[2] + n * .002)
                if any(w @ n > .12 and tree.ray_cast(o, Vector(w))[0] is None for w in ways): seen = True; break
            keep.append(seen)
        if os.environ.get('SAY') and sum(keep) < 4: print(part, mat, len(T), sum(keep), W.min(0).round(1), W.max(0).round(1))
        cut += len(T) - sum(keep); T = T[np.array(keep, bool)]; V.append(P); N.append(K); F.append(T + base); base += len(P); M += [mats.index(mat)] * len(T); O += [names.index(part)] * len(T)
    V, N, F = map(np.concatenate, (V, N, F)); print(len(F), 'triangles,', cut, 'hidden ones left out', flush=True)
    if os.environ.get('SAY'): sys.exit()
    me = bpy.data.meshes.new('gun'); me.from_pydata(V.tolist(), [], F.tolist()); ob = bpy.data.objects.new('gun', me); sc.collection.objects.link(ob); me.polygons.foreach_set('material_index', M); me.shade_smooth(); me.normals_split_custom_set(N[F.reshape(-1)].tolist())
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    # the unfolding wants joined corners: done on a copy of the places, the same faces in the same order
    import bmesh
    bm = bmesh.new(); key = np.round(V * 2000).astype(int); _, one, back = np.unique(key, axis=0, return_index=True, return_inverse=True); back = back.reshape(-1); vs = [bm.verts.new(V[i]) for i in one]; made = []
    for i, t in enumerate(back[F]):
        try: made.append(bm.faces.new([vs[k] for k in t]))
        except ValueError: made.append(None)
    bm.faces.index_update(); m2 = bpy.data.meshes.new('flat'); bm.to_mesh(m2); bm.free(); o2 = bpy.data.objects.new('flat', m2); sc.collection.objects.link(o2); ob.select_set(False); o2.select_set(True); bpy.context.view_layer.objects.active = o2
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.0012, area_weight=.6, correct_aspect=True, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0018, rotate=True, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    u2 = np.zeros(len(m2.loops) * 2, 'f4'); m2.uv_layers.active.data.foreach_get('uv', u2); u2 = u2.reshape(-1, 3, 2); UV = np.zeros((len(F), 3, 2), 'f4'); j = 0
    for i, f in enumerate(made):
        if f is not None: UV[i] = u2[j]; j += 1
    me.uv_layers.new(name='UV'); me.uv_layers.active.data.foreach_set('uv', UV.reshape(-1)); bpy.data.objects.remove(o2); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    area = abs(turn(UV)).sum() / 2; print('picture used %.0f%%' % (area * 100), flush=True)
    sheets = []
    for s, r in (('L', False), ('R', True)):
        H, D = draw(fonts, r)
        for k, im in (('h', H), ('d', D)):
            im = im.transpose(Image.FLIP_LEFT_RIGHT) if r else im; f = os.path.join(tmp, f'wraith_{s}{k}.png'); im.save(f); b = bpy.data.images.load(f); b.colorspace_settings.name = 'Non-Color' if k == 'h' else 'sRGB'; sheets.append(b)
    lin = lambda c: tuple(((v / 255 + .055) / 1.055) ** 2.4 if v > 10 else v / 3294.6 for v in c) + (1,); LOOK = dict(white=((214, 214, 211), .56, 0), black=((40, 41, 43), .52, .25), rubber=((38, 38, 39), .9, 0), steel=((84, 86, 90), .36, .85), glass=((196, 206, 214), .12, 0)); SIZE = 2048; outs = []; target = bpy.data.images.new('out', SIZE, SIZE, float_buffer=True)
    for name in mats:
        mt = bpy.data.materials.new(name); mt.use_nodes = True; nt = mt.node_tree; nd, ln = nt.nodes, nt.links; nd.clear(); new = lambda t, **k: [n := nd.new('ShaderNode' + t), [setattr(n, a, v) for a, v in k.items()]][0]
        def math_(op, a, b=None, c=None):
            n = new('Math', operation=op)
            for i, v in enumerate((a, b, c)):
                if v is None: continue
                if isinstance(v, (int, float)): n.inputs[i].default_value = v
                else: ln.new(v, n.inputs[i])
            return n.outputs[0]
        def mix(f, a, b):
            n = new('Mix', data_type='RGBA'); [setattr(n.inputs[i], 'default_value', v) if isinstance(v, (tuple, float, int)) else ln.new(v, n.inputs[i]) for i, v in ((0, f), (6, a), (7, b))]; return n.outputs[2]
        tc, geo = new('TexCoord'), new('NewGeometry'); xyz = new('SeparateXYZ'); ln.new(tc.outputs['Object'], xyz.inputs[0]); nn = new('SeparateXYZ'); ln.new(geo.outputs['True Normal'], nn.inputs[0]); uv = new('CombineXYZ'); ln.new(math_('DIVIDE', xyz.outputs[0], LEN / 100), uv.inputs[0]); ln.new(math_('ADD', math_('DIVIDE', xyz.outputs[2], TALL / 100), 1.0), uv.inputs[1])
        pic = lambda im: (lambda n: (ln.new(uv.outputs[0], n.inputs[0]), n)[1])(new('TexImage', image=im, extension='CLIP')); right = math_('GREATER_THAN', nn.outputs[1], 0); flat = math_('GREATER_THAN', math_('ABSOLUTE', nn.outputs[1]), .5)
        hl, hr = pic(sheets[0]), pic(sheets[2]); high = mix(right, hl.outputs[0], hr.outputs[0]); high = mix(flat, (.5, .5, .5, 1), high); dl, dr = pic(sheets[1]), pic(sheets[3]); ink = mix(right, dl.outputs[0], dr.outputs[0]); ia = math_('MULTIPLY', flat, math_('ADD', math_('MULTIPLY', math_('SUBTRACT', 1, right), dl.outputs[1]), math_('MULTIPLY', right, dr.outputs[1])))
        col, rough, metal = LOOK[name]; n1 = new('TexNoise'); ln.new(tc.outputs['Object'], n1.inputs[0]); n1.inputs['Scale'].default_value = 3; n1.inputs['Detail'].default_value = 8; n2 = new('TexNoise'); ln.new(tc.outputs['Object'], n2.inputs[0]); n2.inputs['Scale'].default_value = 90; n2.inputs['Detail'].default_value = 3
        ao = new('AmbientOcclusion', samples=8); ao.inputs['Distance'].default_value = .05; ridge = new('Bevel', samples=6); ridge.inputs['Radius'].default_value = .007; dot = new('VectorMath', operation='DOT_PRODUCT'); ln.new(ridge.outputs[0], dot.inputs[0]); ln.new(geo.outputs['Normal'], dot.inputs[1])
        dirt = math_('MULTIPLY', math_('SUBTRACT', 1, ao.outputs[1]), math_('ADD', .25, n1.outputs[0])); edge = math_('SUBTRACT', 1, dot.outputs['Value']); worn = math_('MINIMUM', 1, math_('MAXIMUM', 0, math_('MULTIPLY', math_('SUBTRACT', math_('MULTIPLY', edge, math_('ADD', .4, n1.outputs[0])), .05), 5))) if name in ('black', 'steel') else None
        groove = math_('MULTIPLY', math_('SUBTRACT', .5, high), 2.0); groove = math_('MAXIMUM', groove, 0)
        c = mix(math_('MULTIPLY', math_('SUBTRACT', n1.outputs[0], .35), .22 if name == 'white' else .5), lin(col), lin([v * (.90 if name == 'white' else 1.35) for v in col])); c = mix(math_('MULTIPLY', dirt, .5 if name == 'white' else .3), c, lin((118, 112, 102) if name == 'white' else (60, 57, 52))); c = mix(math_('MULTIPLY', groove, .62 if name == 'white' else .45), c, lin((58, 58, 58) if name == 'white' else (9, 9, 9))); r = math_('ADD', rough - .07, math_('MULTIPLY', n1.outputs[0], .16)); mm = metal
        if worn is not None: c = mix(math_('MULTIPLY', worn, .55), c, lin((112, 113, 116))); r = math_('SUBTRACT', r, math_('MULTIPLY', worn, .14)); mm = math_('ADD', metal, math_('MULTIPLY', worn, .8 - metal if metal < .8 else 0))
        if name != 'glass': c = mix(math_('MULTIPLY', ia, .94), c, ink)
        em = new('Emission'); bs = new('BsdfPrincipled'); bp = new('Bump'); bp.inputs['Strength'].default_value = 1; bp.inputs['Distance'].default_value = .009; hh = math_('ADD', high, math_('MULTIPLY', n2.outputs[0], .035 if name in ('white', 'rubber') else .02)); ln.new(hh, bp.inputs['Height']); ln.new(bp.outputs[0], bs.inputs['Normal']); out = new('OutputMaterial'); img = new('TexImage', image=target); nd.active = img; me.materials.append(mt)
        cr = new('CombineColor'); ln.new(r, cr.inputs[1]); (ln.new(mm, cr.inputs[2]) if not isinstance(mm, (int, float)) else setattr(cr.inputs[2], 'default_value', mm)); outs.append((nt, em, bs, out, c, cr.outputs[0]))
    me.polygons.foreach_set('material_index', M); sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False; sc.render.bake.margin = 10; sc.render.bake.use_clear = True; res = {}
    def go(kind, sock, n):
        for nt, em, bs, out, c, r in outs:
            for l in list(out.inputs[0].links): nt.links.remove(l)
            if sock is None: nt.links.new(bs.outputs[0], out.inputs[0])
            else: nt.links.new((c, r)[sock], em.inputs[0]); nt.links.new(em.outputs[0], out.inputs[0])
        sc.cycles.samples = n; bpy.ops.object.bake(type=kind); a = np.zeros(SIZE * SIZE * 4, 'f4'); target.pixels.foreach_get(a); return a.reshape(SIZE, SIZE, 4)[::-1, :, :3].copy()
    if sc.world is None: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = .6; col = go('EMIT', 0, samples); print('colour', flush=True); rm = go('EMIT', 1, max(4, samples // 4)); nor = go('NORMAL', None, max(4, samples // 2)); print('relief', flush=True); ao = go('AO', None, samples * 2); print('shade', flush=True)
    srgb = np.where(col <= .0031308, col * 12.92, 1.055 * np.clip(col, 0, None) ** (1 / 2.4) - .055); pic = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')); orm = np.stack([.25 + .75 * np.asarray(pic(ao[:, :, 0]).filter(ImageFilter.GaussianBlur(1)), float) / 255, rm[:, :, 1], rm[:, :, 2]], 2)
    return V, N, F, UV, O, names, dict(BaseColor=pic(srgb), ORM=pic(orm), Normal=pic(nor))


if __name__ == '__main__':
    import guns
    build(); print(sum(len(p[4]) for p in PARTS), 'triangles drawn', flush=True); V, N, F, UV, O, names, pics = bake(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 24); O = np.array(O)
    # into the game: muzzle along +z, y up, the left side at +x, metres, the trigger on its spot
    a, h, b = V[:, 0] * 100, V[:, 1] * 100, -V[:, 2] * 100; P = np.column_stack([-h, TRIG[1] - b, TRIG[0] - a]) / 1000 + [0, guns.SPOT[1], guns.SPOT[0]]; K = np.column_stack([-N[:, 1], N[:, 2], -N[:, 0]]); sets = {}
    at = lambda a, b: np.array([0, (TRIG[1] - b) / 1000 + guns.SPOT[1], (TRIG[0] - a) / 1000 + guns.SPOT[0]]); PIVOT = dict(body=at(380, 60), trigger=at(436, 104), mag=at(360, 130), handle=at(505, 20))
    for i, n in enumerate(names): t = F[O == i]; u = UV[O == i].reshape(-1, 2); sets[n] = [(PIVOT[n], P[t.reshape(-1)], K[t.reshape(-1)], np.column_stack([u[:, 0], 1 - u[:, 1]]), np.arange(len(t) * 3))]
    out = os.environ.get('OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../game/assets/guns'); guns.write('wraith', sets, pics, out)
    if os.environ.get('OUT'): [im.save(os.path.join(out, k + '.png')) for k, im in pics.items()]
