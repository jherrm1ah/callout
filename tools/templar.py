"""The Templar: python tools/templar.py <work folder>, then node tools/armour.mjs <work folder>.
Built from the owner's sheet "RIFT3 Templar Knight Soldier" (front, side and back, 1840 mm) and the painting that goes with it: a great helm of worn white
steel with a red band, hood, mail, white plates on shoulders and arms, a rig full of pouches, a tabard in front and behind, and a second rifle on the back.
fx, fy: where a point of the front view lies, in its own dots."""
import sys
import numpy as np, cv2
from PIL import Image, ImageDraw
from outfitkit import *
from outfitkit import _L
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); M = Model('templar'); add = M.add; R_ = np.random.default_rng(4)
TAN, BROWN, GREY, NAVY, RUST, OLIVE, DARK = (138, 110, 76), (104, 78, 58), (98, 95, 88), (43, 49, 62), (122, 66, 42), (98, 92, 70), (42, 42, 44)

# ------------------------------------------------------------------ the body under it all
T = Tube([.352, .335, .31, .28, .24, .19, .13, .08, .04, 0, -.035], .086, 0, [.046, .058, .074, .084, .086, .078, .072, .076, .080, .080, .060], [.048, .062, .078, .084, .082, .074, .068, .076, .086, .084, .062], [.052, .078, .098, .106, .104, .096, .090, .096, .102, .104, .088], [.052, .078, .098, .106, .104, .096, .090, .096, .102, .104, .088], e=.86)
ya = [.345, .33, .30, .25, .20, .137, .10, .06, .023, -.002]
A_ = Tube(ya, [.086, .086, .086, .087, .089, .092, .106, .121, .135, .143], [.098, .103, .110, .125, .141, .160, .168, .180, .190, .195], [.012, .034, .045, .044, .041, .037, .038, .034, .026, .024], [.012, .034, .046, .044, .040, .038, .035, .031, .025, .023], [.010, .030, .042, .043, .040, .037, .037, .033, .025, .023], [.012, .034, .044, .040, .037, .035, .034, .030, .024, .022])
yl = [.045, .02, -.02, -.08, -.14, -.19, -.235, -.28, -.32, -.345, -.365, -.385]
G = Tube(yl, [.090, .092, .096, .104, .110, .113, .113, .108, .103, .101, .100, .099], [.056, .060, .066, .073, .079, .083, .087, .092, .097, .099, .101, .102], [.062, .070, .074, .070, .064, .060, .060, .058, .060, .056, .048, .042], [.066, .078, .080, .072, .064, .058, .056, .062, .064, .060, .050, .044], [.052, .062, .068, .066, .061, .057, .055, .057, .058, .054, .047, .042], [.052, .056, .062, .062, .058, .055, .053, .055, .056, .052, .046, .041])
add('mail', 'mail', T.skin([.350, .335, .315, .29, .26, .23, .20, .17, .14, .11, .08, .055], 34, fold=lambda P, a: (creases(P, 9, 1.5, 3) - .4) * .006), trunkW, sharp=80, size=.62)
add('seat', 'trousers', T.skin([.085, .06, .035, .01, -.015, -.035], 30, off=.004, fold=lambda P, a: (creases(P, 14, 2, 5) - .4) * .008), trunkW, sharp=80, size=.6)
add('sleeve', 'mail', A_.skin(np.r_[.345, .335, np.arange(.318, .088, -.0165)], 20, off=.001, fold=lambda P, a: (creases(P, 13, 2.4, 7) - .4) * .010 * sm(.34, .30, P[..., 1])), armW, mirror=True, sharp=80, size=.72)
add('cuff', 'cloth', A_.skin([.115, .09, .06, .035, .018, .006, -.004], 16, off=np.array([0, 0, 0, .001, .004, .003, -.004]), fold=lambda P, a: (creases(P, 22, 3, 2) - .4) * .005), armW, mirror=True, tone=DARK, sharp=80, size=.5)
add('leg', 'trousers', G.skin([.045, .025, .0, -.025, -.05, -.075, -.1, -.125, -.15, -.17, -.19, -.215, -.24, -.262, -.282, -.302, -.318, -.332, -.346, -.358, -.368, -.380], 26, fold=lambda P, a: (creases(P, 12, 2.2, 11) - .42) * (.014 + .012 * sm(-.24, -.33, P[..., 1]))), legW, mirror=True, sharp=80, size=1.05)

# ------------------------------------------------------------------ boots: a shaft, a foot, a sole with a tread, laces, two straps
SH = Tube([-.352, -.37, -.40, -.425, -.45], [.099, .099, .100, .101, .104], [.102, .103, .105, .107, .108], [.050, .046, .042, .047, .062], [.050, .046, .043, .045, .046], [.049, .045, .041, .040, .038], [.048, .044, .040, .039, .037])
add('shaft', 'leather', SH.skin([-.350, -.353, -.362, -.376, -.392, -.408, -.424, -.440, -.452], 22, off=np.array([-.006, .002, .0025, 0, 0, 0, 0, 0, 0.]), fold=lambda P, a: (creases(P, 20, 3, 21) - .4) * .005 * sm(-.355, -.37, P[..., 1])), footW, mirror=True, sharp=80, size=.9)
yaw = .15; fw = V3(math.cos(yaw), 0, math.sin(yaw)); sd = V3(-math.sin(yaw), 0, math.cos(yaw)); heel = V3(.050, 0, .100)
t = np.r_[0, np.linspace(0, 1, 15), 1]; ln = .163; half = I(t, [0, .05, .25, .5, .72, .88, .97, 1], [.014, .027, .032, .032, .038, .035, .025, .013]); top = I(t, [0, .05, .25, .42, .55, .70, .85, .95, 1], [.036, .050, .064, .068, .052, .038, .033, .025, .014]); end = np.ones(len(t)); end[[0, -1]] = .05; an = np.linspace(-.12 * pi, 1.12 * pi, 19)
P = np.zeros((len(t), 19, 3))
for i in range(len(t)): c, s = np.cos(an), np.sin(an); y = np.sign(s) * np.abs(s) ** .72 * top[i]; P[i] = heel + fw * (t[i] * ln) + sd * (c * half[i] * end[i])[:, None] * np.where(s[:, None] > 0, 1 - .25 * s[:, None] ** 2, 1) + np.c_[0 * c, -.478 + np.maximum(y, -.004) * (end[i] if t[i] in (0, 1) else 1), 0 * c]
Q = P; P = P + np.array([0, 1, 0]) * ((creases(P, 24, 1, 31) - .4) * .007)[..., None] * sm(.12, .2, t)[:, None, None] * sm(.75, .6, t)[:, None, None]; g = grid(P); add('foot', 'leather', g, footW, mirror=True, sharp=70, size=.95)
def sole(w, y0, y1, n=18):
    a = np.linspace(0, 1, n); h = I(a, [0, .04, .25, .5, .72, .88, .97, 1], [.016, .029, .033, .031, .039, .036, .026, .012]) + w; x = a * (ln + .008) - .004; o = np.r_[np.c_[x, h], np.c_[x[::-1], -h[::-1]]]; g = slab(o, y1 - y0, .002); return place(g, heel + [0, y0, 0], fw, sd, V3(0, 1, 0))
add('sole', 'rubber', sole(.002, -.5, -.480), footW, mirror=True, sharp=30, size=.55)
f0 = lambda u, a, off=0.: (lambda i, j: np.stack([map_coordinates(Q[..., k], [np.atleast_1d(i), np.atleast_1d(j)], order=1) for k in range(3)], -1))(1 + np.asarray(u, float) * 14, (np.asarray(a, float) + .12 * pi) / (1.24 * pi) * 18)
add('cap', 'leather', grid(np.array([f0(np.full(15, u), np.linspace(.02 * pi, .98 * pi, 15)) + np.array([0, 1, 0]) * (.0032 if 0 < k < 7 else 0) + fw * .002 for k, u in enumerate([.70, .705, .76, .82, .88, .93, .97, .995])])), footW, mirror=True, size=.8, tone=(58, 44, 32), sharp=60)
for k, (y, w) in enumerate(((-.376, .011), (-.404, .011))): add('bootstrap', 'web', SH.strap(y, y - .004, -.5, 2 * pi - .5, w, .003, .0028, 26), footW, mirror=True, tone=(74, 56, 40), size=.7); q = SH.seat(y - .001, .35, .0055); add('bootbuckle', 'metal', place(box(.014, .014, .004, .0015), *q), footW, mirror=True, rigid=True, size=.7)
for k in range(5):
    y = -.366 - k * .0135; fr = pi / 2 - .05; A, B = SH.at(y, fr + .30, .0045), SH.at(y - .0125, fr - .30, .0045); C_, D_ = SH.at(y, fr - .30, .0045), SH.at(y - .0125, fr + .30, .0045)
    for a, b in ((A, B), (C_, D_)): m = (a + b) / 2 + [.005, 0, 0]; add('lace', 'lace', ribbon([a, a * .5 + m * .5 + [.0015, 0, 0], m, b * .5 + m * .5 + [.0015, 0, 0], b], [1, .2, 0], .0032, .0016), footW, mirror=True, size=.5)
for s in (-1, 1): p0 = SH.at(-.366, pi / 2, .008); add('bow', 'lace', ribbon([p0, p0 + [.006, .004, .007 * s], p0 + [.008, -.004, .014 * s], p0 + [.007, -.018, .016 * s], p0 + [.004, -.034, .015 * s]], [1, .1, 0], .0034, .0016), footW, mirror=True, size=.5)
p = SH.seat(-.418, pi * 1.5, .004); add('heel', 'leather', place(slab([(-.013, -.03), (.013, -.03), (.015, .0), (.008, .018), (-.008, .018), (-.015, 0)], .004, .0015), *p), footW, mirror=True, rigid=True, tone=(78, 56, 38), size=.7)

# ------------------------------------------------------------------ knees: a hard tan shell with a worn face and a smaller plate under it
kx, ky, kz = G.at(-.232, pi / 2, 0) + [0, 0, .004]; c = V3(kx - .022, ky, kz); ax = unit(V3(1, .05, .06)); e1 = unit(np.cross(V3(0, 1, 0), ax)); e2 = np.cross(ax, e1)
add('knee', 'knee', dome(c, ax, e1, e2, (.044, .046, .056), lambda q: 1.42 - .16 * np.maximum(0, -np.sin(q)) ** 3, 8, 28, .006, border=.0030, power=2.5), legW, mirror=True, rigid=True, size=1.15, sharp=45)
add('kneelip', 'knee', place(join(slab([(-.019, -.020), (.019, -.020), (.024, -.008), (.022, .014), (-.022, .014), (-.024, -.008)], .010, .003)), c + ax * .020 + e2 * -.056, e1, unit(e2 + ax * .12), unit(ax - e2 * .12)), lambda P: bones(len(P), (36, np.full(len(P), .5)), (37, np.full(len(P), .5))), mirror=True, size=1, look=dict(holes=1))
add('kneeskirt', 'cloth', G.skin([-.285, -.290, -.300, -.312], 24, off=np.array([.000, .006, .010, .013]), fold=lambda P, a: (creases(P, 20, .6, 41) - .4) * .010), legW, mirror=True, tone=(108, 92, 72), sharp=80, size=.5)
for y, w in ((-.196, .012), (-.272, .012)): add('kneestrap', 'web', G.strap(y, y, pi / 2 + .6, pi * 2.5 - .6, w, .006, .0024, 20), legW, mirror=True, tone=(92, 84, 70), size=.6); add('kneebuckle', 'metal', place(box(.012, .015, .005, .0015), *G.seat(y, .15, .009)), legW, mirror=True, rigid=True, size=.7, tone=(150, 146, 136))

# ------------------------------------------------------------------ pouches: a body, a flap with its strap, a buckle
def pouch(w, h, d, style=0):
    c = min(w, h, d) * .16; L = [box(w, h, d, c)]
    if style == 0: f = box(w * 1.06, h * .42, d * .30, c * .8); f['V'] = f['V'] + [0, h * .30, d * .44]; t_ = box(w * 1.06, h * .07, d * .95, c * .5); t_['V'] = t_['V'] + [0, h * .49, d * .08]; L += [f, t_]
    if style == 1:
        for s in (-1, 0, 1): f = box(w * .27, h * .82, d * .26, c * .7); f['V'] = f['V'] + [s * w * .32, -h * .04, d * .52]; L.append(f)
    if style == 2: f = box(w * .86, h * .62, d * .34, c); f['V'] = f['V'] + [0, -h * .10, d * .52]; L.append(f)
    return join(*L)
def hang(tube, W, y, a, off, w, h, d, tone, style=0, buckle=True, part='pouch', lean=.5, **k):
    o, x, u, n = tube.seat(y, a, off + d / 2, lean); add(part, 'web', place(pouch(w, h, d, style), o, x, u, n), W, rigid=True, tone=tone, size=.9, **k)
    if buckle:
        add(part, 'web', place(box(w * .24, h * .62, .0022, .0008), o + n * (d * .61 if style != 1 else d * .66) + u * h * .06, x, u, n), W, rigid=True, tone=[v * .72 for v in tone], size=.7, **k); add('buckle', 'metal', place(box(w * .30, h * .15, .0034, .0012), o + n * (d * .66 if style != 1 else d * .71) - u * h * .02, x, u, n), W, rigid=True, size=.8, tone=(58, 58, 60), **k)
    return o, x, u, n
F_ = pi / 2; B_ = pi * 1.5
# the belt and what is on it
add('belt', 'web', T.patch(.073, .040, -.5 * pi, 1.5 * pi, .0135, .005, 4, 46), trunkW, tone=TAN, size=.7); add('belt2', 'web', T.strap(.088, .088, -.5 * pi, 1.5 * pi, .012, .007, .003, 46), trunkW, tone=BROWN, size=.6)
add('beltbuckle', 'metal', place(box(.034, .026, .007, .002), *T.seat(.057, F_, .016, .3)), trunkW, rigid=True, tone=(70, 66, 58), size=.9)
hang(T, trunkW, .098, F_ - .66, .012, .047, .066, .030, (132, 104, 76)); hang(T, trunkW, .098, F_ + .66, .012, .047, .066, .030, (124, 74, 56)); hang(T, trunkW, .102, F_ - 1.24, .012, .040, .058, .028, GREY); hang(T, trunkW, .102, F_ + 1.24, .012, .040, .058, .028, BROWN)
for s in (-1, 1): hang(T, trunkW, .095, B_ + s * .62, .012, .050, .068, .032, TAN if s > 0 else (120, 96, 70)); hang(T, trunkW, .090, B_ + s * 1.22, .012, .036, .052, .026, OLIVE)
hang(T, trunkW, .070, B_, .012, .042, .058, .028, GREY, 2, False)
hang(T, trunkW, .030, F_ - 1.22, .012, .038, .046, .018, (116, 114, 108)); hang(T, trunkW, .032, F_ + 1.20, .012, .034, .042, .018, RUST)
for a, l, t_ in ((F_ - .98, .052, BROWN), (F_ - 1.45, .075, RUST), (F_ + 1.38, .060, TAN), (F_ - 1.60, .060, DARK)):
    o, x, u, n = T.seat(.045, a, .016, .3); add('tail', 'web', ribbon([o, o - u * l * .4 + n * .002, o - u * l * .8, o - u * l], n, .010, .002, side=x), skirtW, tone=t_, size=.5); add('clip', 'metal', rod(o - u * l, o - u * (l + .016), [(0, .0035), (.2, .005), (.8, .005), (1, .003)], 8), skirtW, rigid=True, tone=(160, 132, 74), size=.6)

# ------------------------------------------------------------------ the plate carrier
add('carrier', 'web', T.patch(.312, .125, F_ + .86, F_ - .86, .016, .010, 10, 14, shape=lambda U, V, a, y: (F_ + (a - F_) * (1 - .36 * sm(.30, 0, V)), y)), trunkW, tone=NAVY, size=.85, look=dict(molle=1))
add('carrierback', 'web', T.patch(.20, .118, B_ + 1.0, B_ - 1.0, .008, .005, 5, 14), trunkW, tone=(70, 66, 60), size=.6, look=dict(molle=1))
for s in (1, -1): add('cummer', 'web', T.patch(.185, .130, F_ + s * .80, F_ + s * 2.3, .010, .005, 5, 12), trunkW, tone=(58, 62, 70), size=.55, look=dict(molle=1))
for s in (-1, 1):
    q = np.linspace(0, 1, 14); y = .285 + .066 * np.sin(q * pi); x = .172 - .172 * q; P = np.stack([x + .004, y, s * (.060 + .006 * np.sin(q * pi))], -1); add('shoulder', 'web', ribbon(P, np.stack([np.cos(q * pi), np.sin(q * pi) + .15, 0 * q], -1), .030, .006), trunkW, tone=(64, 62, 62), size=.6)
o, x, u, n = T.seat(.262, F_, .016, .6)
add('admin', 'web', place(pouch(.056, .062, .018, 2), o + n * .009, x, u, n), trunkW, rigid=True, tone=NAVY, size=.9); add('patch', 'patch', place(box(.034, .024, .0016, .0006), o + n * .0245 + u * .010, x, u, n), trunkW, rigid=True, size=1.2); add('admin2', 'web', place(box(.050, .012, .010, .002), o + n * .012 - u * .042, x, u, n), trunkW, rigid=True, tone=DARK, size=.6)
for k, (a, t_) in enumerate(((F_ - .40, NAVY), (F_, (52, 56, 66)), (F_ + .40, NAVY))):                    # three magazines
    o, x, u, n = T.seat(.172, a, .016, .4); add('magpouch', 'web', place(pouch(.036, .056, .020, 9), o + n * .010, x, u, n), trunkW, rigid=True, tone=t_, size=.8); add('mag', 'polymer', place(box(.029, .026, .014, .002), o + n * .010 + u * .036, x, u, n), trunkW, rigid=True, tone=(62, 66, 74), size=.8); add('pull', 'web', place(box(.010, .046, .003, .001), o + n * .0215 + u * .004, x, u, n), trunkW, rigid=True, tone=(96, 92, 86), size=.5)
# on its left breast: a light, small bags, a round one below
o, x, u, n = T.seat(.262, F_ + .74, .014, .5)
for k in range(3): add('small', 'web', place(pouch(.017, .040, .018, 0), o + n * .010 + x * (.020 * (k - 1)) + u * .006, x, u, n), trunkW, rigid=True, tone=(TAN, BROWN, NAVY)[k], size=.8)
add('light', 'polymer', rod(o + n * .020 + u * .036 - x * .022, o + n * .020 + u * .036 + x * .020, [(0, .006), (.1, .0085), (.3, .0085), (.34, .007), (.8, .007), (.85, .009), (1, .009)], 10), trunkW, rigid=True, tone=(150, 112, 72), size=.8)
o, x, u, n = T.seat(.205, F_ + .84, .014, .4); add('round', 'web', dome(o, n, x, u, (.030, .026, .030), 1.5, 6, 18, .002, power=2.6), trunkW, rigid=True, tone=(160, 122, 78), size=.9); add('roundzip', 'metal', ribbon([o + n * .029 - x * .012 + u * .008, o + n * .031 + u * .010, o + n * .029 + x * .012 + u * .008], n, .004, .0015), trunkW, rigid=True, tone=(60, 58, 54), size=.5)
# on its right: the radio, its aerial, the button on a lead
o, x, u, n = T.seat(.250, F_ - .80, .014, .5); add('radio', 'polymer', place(box(.030, .058, .022, .004), o + n * .012, x, u, n), trunkW, rigid=True, tone=(48, 50, 52), size=.8); add('radiobag', 'web', place(box(.034, .036, .027, .004), o + n * .012 - u * .014, x, u, n), trunkW, rigid=True, tone=BROWN, size=.7)
add('aerial', 'polymer', rod(o + n * .012 + u * .028 + x * .008, o + n * .012 + u * .104 + x * .012, [(0, .004), (.2, .004), (.22, .0024), (1, .0018)], 6), trunkW, tone=(34, 34, 36), size=.4); add('knob', 'metal', rod(o + n * .012 + u * .028 - x * .007, o + n * .012 + u * .036 - x * .007, [(0, .004), (1, .004)], 8), trunkW, rigid=True, tone=(40, 40, 42), size=.5)
w_ = np.linspace(0, 1, 12); o2, x2, u2, n2 = T.seat(.290, F_ - .52, .020, .5); P = np.array([o + n * .024 + u * .02 + (o2 - o - u * .02) * q + n * .010 * math.sin(q * pi) - u * .016 * math.sin(q * 2 * pi) for q in w_]); add('lead', 'polymer', ribbon(P, n, .0042, .0036), trunkW, tone=(28, 28, 30), size=.3); add('ptt', 'polymer', place(box(.016, .024, .012, .003), o2 + n2 * .004, x2, u2, n2), trunkW, rigid=True, tone=(38, 40, 42), size=.7)
for a0, y0, a1, y1, t_ in ((F_ - .50, .298, F_ - .95, .135, GREY), (F_ + .50, .298, F_ + .98, .135, (88, 76, 62))): add('sling', 'web', T.strap(y0, y1, a0, a1, .013, .0175, .0024, 18), trunkW, tone=t_, size=.55)

# ------------------------------------------------------------------ the back: two straps crossing, and the second rifle
for s in (-1, 1): add('cross', 'web', T.strap(.318, .115, B_ + s * .95, B_ - s * 1.05, .021, .0065 + .003 * (s > 0), .0032, 26), trunkW, tone=BROWN if s > 0 else (126, 96, 66), size=.75); q = T.seat(.245, B_ + s * .27, .012, .5); add('crossbuckle', 'metal', place(box(.026, .014, .005, .0015), q[0], unit(q[1] + q[2] * (.8 * s)), unit(q[2] - q[1] * (.8 * s)), q[3]), trunkW, rigid=True, tone=(96, 88, 74), size=.7)
def rifle():
    """Muzzle up, as it hangs: along y, its top towards the back. 940 mm with the suppressor."""
    x0, z0 = -.040, .066; at = lambda y, d=0., e=0.: V3(x0 - d, y, z0 + e); r = lambda a, b, pr, t_, d=0., e=0., K=10, m='gun', s=.8: add('rifle', m, rod(at(a, d, e), at(b, d, e), pr, K), one(3), tone=t_, size=s); b_ = lambda w, h, d, y, back=0., t_=(54, 55, 57), m='gun', e=0., s=.8: add('rifle', m, place(box(w, h, d, .0022), at(y, back, e), V3(0, 0, -1), V3(0, 1, 0), V3(-1, 0, 0)), one(3), tone=t_, size=s)
    r(.395, .500, [(0, .0100), (.02, .0118), (.9, .0118), (.94, .0100), (1, .0092)], (46, 47, 50)); [r(.405 + k * .021, .409 + k * .021, [(0, .0124), (1, .0124)], (34, 35, 37), s=.4) for k in range(4)]; r(.386, .395, [(0, .0112), (1, .0112)], (188, 128, 34), s=.6); r(.300, .386, [(0, .0058), (1, .0058)], (72, 74, 78))
    b_(.024, .165, .030, .225, .001, (50, 52, 54)); [b_(.027, .010, .006, .160 + k * .017, .018, (38, 39, 41), s=.4) for k in range(9)]; [b_(.0275, .012, .010, .165 + k * .032, .0, (26, 27, 28), s=.4) for k in range(5)]; r(.300, .318, [(0, .010), (1, .010)], (60, 61, 64))
    b_(.022, .125, .034, .085, .0, (58, 58, 58)); b_(.019, .082, .024, .072, -.026, (52, 53, 55)); r(.03, .135, [(0, .011), (.1, .014), (.3, .014), (.36, .0095), (.62, .0095), (.7, .016), (1, .016)], (34, 35, 37), .038, K=12); [b_(.016, .012, .016, y, .022, (40, 41, 43), s=.5) for y in (.06, .105)]
    r(-.075, .025, [(0, .008), (1, .008)], (66, 67, 70)); add('rifle', 'gun', place(slab([(-.085, -.030), (-.085, .016), (-.010, .013), (.0, .004), (-.03, -.004), (-.055, -.014)], .018, .003), at(-.055, .004, -.009), V3(0, 1, 0), V3(-1, 0, 0), V3(0, 0, 1)), one(3), tone=(44, 45, 47), size=.8)
rifle(); P = np.array([[-.030, .30, .060], [-.020, .315, .072], [.02, .345, .085], [.088, .352, .080]]); add('riflesling', 'web', ribbon(P, [[-1, .2, 0], [-1, .8, 0], [-.3, 1, 0], [0, 1, 0]], .012, .0024), one(3), tone=(70, 62, 50), size=.5)
for y in (.255, .125): q = T.seat(y, B_ + .68, .012, .2); add('rest', 'web', place(box(.034, .016, .036, .004), q[0] + q[3] * .006, *q[1:]), trunkW, rigid=True, tone=(60, 56, 52), size=.5)

# ------------------------------------------------------------------ shoulders and arms: white plates
c = V3(.087, .296, .112); ax = unit(V3(0, .62, .80)); e2 = unit(V3(0, .80, -.62)); e1 = V3(-1, 0, 0)
sh = lambda P: bones(len(P), (19, np.full(len(P), .28)), (3, np.full(len(P), .14)), (20, np.full(len(P), .58)))
add('pad0', 'cloth', dome(c - ax * .004 - e2 * .004, ax, e1, e2, (.040, .056, .066), 1.5, 6, 24, .003, power=2.4), sh, mirror=True, tone=(196, 190, 176), size=.5)
add('pauldron', 'plate', dome(c, ax, e1, e2, (.048, .060, .070), lambda q: 1.46 - .10 * np.maximum(0, -np.sin(q)) ** 2, 10, 32, .0045, border=.0026, power=3.1, ridge=lambda x, y: -.010 * np.maximum(0, np.hypot(x, y) - .55)), sh, mirror=True, size=1.5, sharp=45, look=dict(cross=1))
def lame(y0, y1, W, D, zc, an=1.85, n=5, m=26, flare=.004):
    u = np.linspace(-1, 1, m); V = np.linspace(0, 1, n); rows, ed = [], []
    for k, v in enumerate(np.r_[0, V, 1, 1]):
        o = -.0045 if k in (0, n + 2) else .0016 if k in (1, n) else 0; w = W + flare * v + o; d = D + flare * v + o; a = u * an; y = y0 + (y1 - y0) * v + .010 * np.abs(u) ** 2; zz = zc + (A_._(y)[1] - A_._(y0)[1]); rows.append(np.stack([.088 + np.sin(a) * d, y, zz + np.cos(a) * w], -1)); ed.append(np.full(m, float(k in (1, n))))
    return grid(np.array(rows), edge=np.array(ed), flip=None)
up = lambda P: bones(len(P), (20, np.full(len(P), .88)), (19, np.full(len(P), .12)))
add('lame', 'plate', lame(.252, .224, .051, .053, .124), up, mirror=True, size=1.1, sharp=45); add('lameband', 'cloth', lame(.228, .214, .0475, .0495, .131, 1.9, 3), up, mirror=True, tone=(74, 76, 84), size=.6, sharp=60); add('lame2', 'plate', lame(.218, .190, .0485, .050, .134), up, mirror=True, size=1.1, sharp=45)
add('lamestrap', 'web', A_.strap(.206, .206, pi - .7, pi + .7, .014, .004, .003, 10), armW, mirror=True, tone=(92, 84, 74), size=.5)
for s in (-1, 1): a = s * .95; P = c + ax * .058 * math.cos(1.2) + e1 * .062 * math.sin(1.2) * s * .9 - e2 * .030; add('rivet', 'metal', dome(P + ax * .006, unit(ax * .6 + e1 * s * .6 - e2 * .3), e1, e2, (.0036, .0048, .0048), 1.5, 3, 8, .001), sh, mirror=True, tone=(120, 116, 108), size=.6)
# the elbow: a cop with a ridge, its wing towards the front
c = V3(.078, .143, .176); ax = unit(V3(-.42, -.02, .9)); e2 = V3(0, 1, 0); e1 = unit(np.cross(e2, ax)); el = lambda P: bones(len(P), (20, np.full(len(P), .5)), (21, np.full(len(P), .5)))
add('elbowpad', 'cloth', A_.skin([.178, .172, .158, .143, .128, .114, .108], 20, off=np.array([.002, .006, .008, .009, .008, .006, .002])), armW, mirror=True, tone=(66, 66, 70), size=.5, sharp=80)
add('elbow', 'plate', dome(c, ax, e1, e2, (.034, .052, .039), lambda q: 1.40, 9, 28, .004, border=.002, power=2.3, ridge=lambda x, y: .0030 * np.exp(-(y / .22) ** 2)), el, mirror=True, size=1.1, sharp=45)
# the vambrace: a tube with flared ends, a seam, two straps on its inner side
V_ = np.array([.109, .1085, .106, .100, .085, .068, .050, .034, .026, .0235, .023]); add('vambrace', 'plate', A_.skin(V_, 26, off=np.array([.004, .0095, .0105, .0085, .0080, .0078, .0078, .0085, .0100, .0085, .003]), edge=np.array([0, 1, 1, .3, 0, 0, 0, .3, 1, 1, 0.])[:, None]), lambda P: bones(len(P), (21, np.ones(len(P)))), mirror=True, size=1.35, sharp=50, look=dict(badge=1))
for y in (.088, .044): add('vamstrap', 'web', A_.strap(y, y, pi - .75, pi + .75, .012, .0088, .0024, 10), one(21), mirror=True, tone=(70, 60, 50), size=.55); add('vambuckle', 'metal', place(box(.011, .014, .004, .0012), *A_.seat(y, pi - .45, .012)), one(21), mirror=True, tone=(140, 134, 122), size=.7)
for y, a in ((.096, .5), (.096, -.5), (.036, .5), (.036, -.5)): o, x, u, n = A_.seat(y, a, .0078); add('rivet', 'metal', dome(o, n, x, u, (.0026, .0036, .0036), 1.5, 3, 8, .001), one(21), mirror=True, tone=(126, 122, 112), size=.6)

# ------------------------------------------------------------------ thighs: a bag on both, the holster on the right one
TH = lambda P: bones(len(P), (36, np.ones(len(P))))
hang(G, legW, -.065, .70, .004, .044, .066, .022, (112, 109, 102), 0, part='cargo', lean=.3, mirror=True); hang(G, legW, -.132, .62, .004, .050, .058, .018, (118, 112, 100), 2, False, part='cargo', lean=.3, mirror=True)
for y in (-.040, -.098): add('thighstrap', 'web', G.strap(y, y - .006, 0, 2 * pi, .012, .004, .0024, 26), legW, mirror=True, tone=(84, 78, 68), size=.5)
def holster():
    o, x, u, n = G.seat(-.055, -.42, .012, .25); y = unit(V3(-.10, 1, .03)); z = unit(n - y * (n @ y)); x = np.cross(y, z); pl = lambda g, d, t_, m='polymer', s=.9: add('holster', m, place(g, o + z * d, x, y, z), TH, tone=t_, size=s)
    pl(box(.046, .090, .006, .002), .0, (70, 52, 40), 'web', .5); pl(slab([(-.026, .052), (.020, .052), (.022, .020), (.018, -.085), (-.008, -.088), (-.014, -.02), (-.026, .006)], .022, .004), .004, (128, 72, 42), s=.9)
    pl(slab([(-.024, .070), (.026, .070), (.026, .040), (.018, .036), (-.024, .036)], .016, .003), .007, (70, 70, 70), 'gun', .8); pl(slab([(-.052, .078), (-.022, .078), (-.016, .046), (-.022, .016), (-.040, .010), (-.056, .018), (-.050, .048)], .017, .004), .0065, (170, 150, 110)); pl(box(.030, .012, .019, .003), .0155, (48, 48, 50), 'metal', .5)
holster()
# a knife's sheath on the left one
o, x, u, n = G.seat(-.075, .0, .006, .2); o, x, n = (q * [1, 1, -1] for q in (o, x, n)); W_ = lambda P: bones(len(P), (32, np.ones(len(P)))); add('sheath', 'web', place(slab([(-.013, .04), (.013, .04), (.012, -.05), (.0, -.066), (-.012, -.05)], .011, .003), o, x, u * [1, 1, -1], n), W_, tone=(62, 50, 40), size=.7); add('knife', 'polymer', place(box(.016, .040, .013, .004), o + n * .006 + u * .062, x, u * [1, 1, -1], n), W_, tone=(40, 40, 42), size=.7)

# ------------------------------------------------------------------ the tabard: two cloths with a cross, torn at the hem
def tabard(front):
    K, N_ = 27, 26; g = 1 if front else -1; z = np.linspace(-.080, .080, K); s = np.linspace(0, 1, N_)[:, None]; hem = -.372 + .010 * np.sin(z * 90) + .008 * (noise(np.c_[z, z * 0, z * 0], 60, 8) - .5) - .026 * np.exp(-((z + .070 * g) / .010) ** 2) + .010 * np.exp(-((z - .03) / .008) ** 2); y = .056 + (hem - .056) * s; wide = 1 + .07 * s; zz = z * wide
    fold = np.cos(z * 130 + 1.3 * np.sin(s * 2.4)) * .0080 * s ** .5 + np.cos(z * 61 + 2 + s * 1.6) * .008 * s ** .7 + (creases(np.stack([0 * zz, y, zz], -1), 10, .35, 51 + front) - .4) * .007 * s ** .5; out = np.where(front, .100, .104) + .026 * sm(0, .30, s) + .012 * s - 2.0 * zz ** 2
    P = np.stack([.086 + g * (out + fold), np.broadcast_to(y, zz.shape), zz], -1); a = unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))); a *= np.sign(a[..., 0].mean()) * g; gr = grid(P, flip=None); n = np.cross(gr['V'][gr['F'][:, 1]] - gr['V'][gr['F'][:, 0]], gr['V'][gr['F'][:, 2]] - gr['V'][gr['F'][:, 0]])[:, 0].sum() * g
    if n < 0: gr['F'], gr['uv'] = gr['F'][:, ::-1], gr['uv'][:, ::-1]
    gr['lo'] = np.stack([np.broadcast_to(z * g, zz.shape), np.broadcast_to(y, zz.shape)], -1).reshape(-1, 2); gr['e'] = np.broadcast_to(np.maximum(sm(.93, 1, np.abs(z) / .080)[None], sm(.985, 1, s)), zz.shape).ravel().copy(); add('tabard', 'tabard', gr, skirtW, size=1.25, sharp=80, look=dict(front=front)); B = dict(gr, V=(P - a * .0016).reshape(-1, 3), F=gr['F'][:, ::-1], uv=gr['uv'][:, ::-1]); add('lining', 'lining', B, skirtW, size=.35, sharp=80)
tabard(True); tabard(False)

# ------------------------------------------------------------------ the hood, lying round the neck
def cowl():
    K = 44; a = B_ + np.linspace(0, 2 * pi, K + 1); fr, bk = np.clip(np.sin(a), 0, 1), np.clip(-np.sin(a), 0, 1); sd_ = np.abs(np.cos(a)); rows = []
    hem_y = .316 - .062 * fr ** 3 - .060 * bk ** 2.2; hr = np.stack([T.at(hem_y, a, .014)[:, 0], T.at(hem_y, a, .014)[:, 2]], -1); top = np.stack([.094 + .060 * np.sin(a) * np.where(np.sin(a) > 0, 1.12, 1.05), .054 * np.cos(a)], -1)
    for k, v in enumerate(np.r_[-.22, -.10, np.linspace(0, 1, 15), 1.0]):
        if v < 0: q = top + (np.array([.094, 0]) - top) * (-v * .9); y = .368 + v * .14 + .008 * bk - .040 * fr ** 1.5; rows.append(np.stack([q[:, 0], y, q[:, 1]], -1)); continue
        w = v ** .9; q = top * (1 - w) + hr * w; bulge = .018 * np.sin(pi * min(1, v * 1.15)) * (1 + .5 * bk); y0 = .372 + .012 * bk - .040 * fr ** 1.5; y = y0 + (hem_y - y0) * v ** 1.25; rad = unit(q - np.array([.090, 0])); wave = .0085 * np.sin(v * 19 + 2.2 * np.sin(a * 1 + .6) + 1.1 * np.sin(a * 2 + 1)) * sm(0, .12, v) * sm(1, .9, v); inn = -.010 if k == 17 else 0; q = q + rad * (bulge + wave + inn)[:, None] if np.ndim(bulge) else q; rows.append(np.stack([q[:, 0], y + wave * .6 - .002 * (k == 17), q[:, 1]], -1))
    P = np.array(rows); n = P - P.mean(1, keepdims=True); n[..., 1] = .02; n = unit(n); d = (creases(P, 13, 1.4, 61) - .4) * .011 * sm(1.02, .9, np.abs(np.cos(a)))[None] + .002 + (creases(P, 30, 1.6, 63) - .4) * .006; d[:, -1] = d[:, 0]; P = P + n * d[..., None]; return grid(P, wrap=True)
add('hood', 'hood', cowl(), lambda P: bones(len(P), (3, 1 - .55 * sm(.33, .375, P[:, 1])), (4, .55 * sm(.33, .375, P[:, 1]))), size=1.05, sharp=85)
q = np.linspace(-1, 1, 15); s = np.linspace(0, 1, 8)[:, None]; w = .070 * (1 - .78 * s ** 1.1); P = np.stack([-.016 - .016 * np.sin(s * pi) + .05 * (q * w / .07) ** 2 * .35 + .004 * np.cos(q * 9 + s * 5), .300 - .070 * s + .012 * np.abs(q) * s + 0 * q, q * w], -1); g = grid(P); add('hoodtip', 'hood', g, one(3), size=.9, sharp=85)      # its point, down the back

# ------------------------------------------------------------------ the great helm
HC = np.array([.093, 0.]); ring = np.array([(.0810, 0), (.0745, .0110), (.0585, .0345), (.0450, .0535), (.0170, .0605), (-.0160, .0610), (-.0400, .0530), (-.0560, .0340), (-.0630, .0140), (-.0640, 0)]); dd = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))]; dd /= dd[-1]
def wall(t, y, off=0.):
    """t: 0 the middle of the face, 1 the middle of the back; its sign says which side."""
    t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); a = np.abs(t); k = I(y, [.33, .37, .45, .482, .500], [1.03, 1.015, 1.0, .945, .875]); x, z = I(a, dd, ring[:, 0]), I(a, dd, ring[:, 1]); h = 1e-3; tx, tz = I(a + h, dd, ring[:, 0]) - I(a - h, dd, ring[:, 0]), I(a + h, dd, ring[:, 1]) - I(a - h, dd, ring[:, 1]); l = np.maximum(np.hypot(tx, tz), 1e-9); nx, nz = tz / l, -tx / l; nx, nz = np.where(a < 1e-6, 1, nx), np.where(a < 1e-6, 0, nz); return np.stack([HC[0] + x * k + nx * off + .004 * sm(.45, .50, y) * 0, y, np.sign(t + 1e-12) * (z * k + nz * off)], -1)
low = lambda t: I(np.abs(t), [0, .10, .28, .46, .75, 1], [.3300, .3400, .3600, .3730, .3720, .3700])
def plate(t0, t1, ylo, yhi, off, n=7, m=17, th=.004, W=one(5), **k):
    """A plate of the helm between two places round it, and between two heights that may change on the way."""
    t = np.linspace(t0, t1, m); a = np.r_[t[0], t, t[-1]]; f = lambda g, x: g(x) if callable(g) else np.full(len(x), float(g)); v = np.r_[0, 0, np.linspace(0, 1, n), 1, 1]; a2 = np.r_[t[0], a, t[-1]]; rows, ed = [], []
    for i, q in enumerate(v):
        y = f(ylo, a2) + (f(yhi, a2) - f(ylo, a2)) * q; o = np.full(m + 4, off); e = np.zeros(m + 4)
        if i in (0, n + 3): o -= th
        o[[0, -1]] = off - th
        if i in (1, n + 2): e[:] = 0
        if i in (2, n + 1): e[1:-1] = 1
        e[[2, -3]] = 1; rows.append(wall(a2, y, o)); ed.append(e)
    return grid(np.array(rows), edge=np.array(ed), **k)
HD = one(5); SL, SH_ = .4395, .4475
add('helmdark', 'void', grid(np.array([wall(np.linspace(-1, 1, 33), y if k else low(np.linspace(-1, 1, 33)) + .004, -.004) for k, y in enumerate((0, .40, .43, .445, .46, .492))]), wrap=True), HD, size=.25)
add('face', 'plate', plate(-.44, .44, low, SL, .0012, 7, 27), HD, size=1.9, sharp=32, look=dict(stripe=1))
add('brow', 'plate', plate(-.46, .46, SH_, .4625, .0030, 3, 27), HD, size=1.9, sharp=32, look=dict(stripe=1)); add('fore', 'plate', plate(-.43, .43, .4600, .4965, .0012, 5, 27), HD, size=1.9, sharp=32, look=dict(stripe=1))
add('sill', 'plate', plate(-.42, .42, SL - .0055, SL, .0030, 3, 27), HD, size=1.4, sharp=32, look=dict(stripe=1))
for s in (-1, 1): add('side', 'plate', plate(s * .405, s * .80, low, .4965, .0034, 8, 11), HD, size=1.5, sharp=32); add('hinge', 'plate', plate(s * .395, s * .455, lambda t: low(t) + .010, .474, .0060, 5, 4), HD, size=1.1, sharp=32)
add('nape', 'plate', grid(np.array([wall(np.r_[np.linspace(.765, 1, 7), np.linspace(-1, -.765, 7)[1:]], (low(np.array(.9)) - .006 if k < 2 else .4965 if k > 7 else .366 + (k - 1) * .0215), .0030 if k in (0, 9) else .0070 + (.006 if k < 3 else 0) * (1.5 - k * .5)) for k in range(10)])), HD, size=1.2, sharp=40)
def crown():
    a = np.linspace(-1, 1, 41); rows = [wall(a, .4955, .0016)]
    for k, y in ((.975, .5010), (.90, .5060), (.72, .5095), (.45, .5115), (.2, .5125), (0, .5127)): w = wall(a, .497, .0016); c = np.array([HC[0] + .002, 0, 0]); q = c + (w - c) * [k, 0, k]; q[:, 1] = y - .003 * (q[:, 0] > HC[0] + .05); rows.append(q)
    return grid(np.array(rows), wrap=True, edge=np.array([0, 1, .5, 0, 0, 0, 0.])[:, None])
add('crown', 'plate', crown(), HD, size=1.5, sharp=40, look=dict(stripe=1))
for s in (-1, 1):
    for t_, y in [(.11, .356), (.19, .364), (.28, .372), (.37, .378), (.37, .430), (.24, .4315), (.12, .4315), (.12, .455), (.24, .455), (.36, .455), (.50, .382), (.62, .382), (.74, .380), (.50, .486), (.62, .486), (.74, .486)]: o = wall(s * t_, y, .0026 if t_ < .4 and y < .45 else .0045); n = unit(wall(s * t_, y, .01) - wall(s * t_, y, 0)); x = unit(np.cross([0, 1., 0], n)); add('rivet', 'metal', dome(o, n, x, np.cross(n, x), (.0016, .0023, .0023), 1.5, 2, 6, .0006), HD, tone=(104, 96, 84), size=.5)
    for k in (0, 1): o = wall(s * (.155 + k * .075), .4795, .0010); n = unit(wall(s * (.155 + k * .075), .4795, .01) - wall(s * (.155 + k * .075), .4795, 0)); x = unit(np.cross([0, 1., 0], n)); add('stud', 'metal', dome(o, n, x, np.cross(n, x), (.0030, .0052, .0052), 1.5, 4, 14, .001, border=.0006), HD, tone=(156, 142, 120), size=.9)
    o = wall(s * .535, .446, .0040); n = unit(wall(s * .535, .446, .01) - wall(s * .535, .446, 0)); x = unit(np.cross([0, 1., 0], n)); e = np.cross(n, x); add('disc', 'plate', rod(o - n * .002, o + n * .0052, [(0, .0200), (.80, .0200), (1, .0184)], 24), HD, size=1.5, sharp=30, look=dict(seal=(o, x, e))); add('disc2', 'metal', rod(o + n * .0045 + e * .0135, o + n * .0078 + e * .0135, [(0, .0100), (.7, .0100), (1, .0086)], 18), HD, tone=(74, 68, 66), size=1.1, sharp=30)
    add('bracket', 'plate', place(box(.014, .020, .010, .002), wall(s * .60, .486, .006), x, V3(0, 1, 0), n), HD, size=.9)

# ------------------------------------------------------------------ what it is made of
def crossimg(tall):
    """The cross with pointed ends; tall: its foot is longer. 1 is half its width."""
    N_ = 1024; im = Image.new('L', (N_, N_), 0); d = ImageDraw.Draw(im); s = N_ / 4.2; c_ = np.array([N_ / 2, N_ * (.40 if tall else .5)])
    def arm(L, way):
        x = np.linspace(0, 1, 24); w = .085 + .05 * x ** 2 + .16 * np.clip((x - .58) / .42, 0, 1) ** 2.2; up = [(a * (L - .17), b) for a, b in zip(x, w)] + [(L - .20, .36), (L - .115, .17), (L, 0)]; pts = up + [(a, -b) for a, b in up[::-1]]; e = np.array(way, float); f = np.array([-e[1], e[0]]); d.polygon([tuple(c_ + (e * a + f * b) * s) for a, b in pts], fill=255)
    arm(1.0, (1, 0)); arm(1.0, (-1, 0)); arm(1.18 if tall else 1.05, (0, -1)); arm(1.72 if tall else 1.05, (0, 1)); return np.asarray(im.resize((512, 512), Image.LANCZOS)).astype(np.float32) / 255, c_ / 2, s / 2
TALL, EVEN = crossimg(1), crossimg(0)
def stamp(img, x, y, half): im, c_, s = img; return map_coordinates(im, [c_[1] - y / half * s, c_[0] + x / half * s], order=1, mode='constant')
mixc = lambda a, b, k: a + (np.asarray(b, float) - a) * np.asarray(k)[..., None]
def plate_(q):
    """White paint on steel, as the painting has it: chipped at the edges and scratched, rust running out of the chips, brown where nobody wipes."""
    P, e, ao = q['P'], q['e'], q['ao']; n1, n2, n3 = fbm(P, 14, 1), fbm(P, 70, 2), noise(P, 330, 3); C = mixc(np.tile(np.array([196., 189, 173]), (len(P), 1)), (162, 146, 120), sm(.45, .72, n1) * .7); C = mixc(C, (196, 200, 202), sm(.55, .75, fbm(P, 9, 6)) * .5)
    red = np.zeros(len(P))
    if 'stripe' in q: wob = (fbm(P, 90, 8) - .5) * .0022; red = sm(.0118, .0108, np.abs(P[:, 2]) + wob) * (P[:, 0] > HC[0] - .02)
    if 'cross' in q: red = stamp(EVEN, -q['lo'][:, 0], q['lo'][:, 1] + .004, .034)
    if 'seal' in q: o, x, e_ = q['seal']; d = P - o; a, b = d @ x, d @ e_; rr = np.hypot(a, b); C = mixc(C, (92, 84, 78), sm(.0006, .0002, np.abs(rr - .0165)) * .8); red = np.zeros(len(P)); C = mixc(C, (120, 40, 40), stamp(EVEN, a, b + .006, .0085) * .9)
    C = mixc(C, (112, 14, 26), red * .97); C = mixc(C, (82, 12, 18), red * sm(.5, .7, n1) * .6)
    if 'badge' in q: a = A_.at(.068, .25, .008); d = P - a; rr = np.hypot(d[:, 1], (d[:, 0] * 1.0 - 0 * d[:, 2])); ok = (P[:, 2] > a[2] - .02); C = mixc(C, (150, 52, 44), sm(.0007, .0003, np.abs(rr - .0165)) * ok * .85); C = mixc(C, (148, 30, 36), stamp(EVEN, d[:, 0], d[:, 1], .0115) * ok * .92)
    w_ = n2 + .22 * e * (.15 + n1) + .05 * (n1 - .5); chip = np.maximum(sm(.655, .675, w_), sm(.70, .72, fbm(P, 150, 4)) * .9); scr = sm(.97, .99, 1 - np.abs(noise(P * [1, .25, 1], 120, 12) * 2 - 1)) * sm(.58, .7, fbm(P, 20, 15)) * .55; bare = np.maximum(chip, scr); halo = np.clip(sm(.585, .66, w_) - chip, 0, 1)
    C = mixc(C, (142, 96, 58), halo * .55); run = sm(.55, .74, fbm(P * [1, .16, 1], 60, 21)) * sm(.40, .60, n1); C = mixc(C, (138, 100, 66), run * .40); C = mixc(C, (88, 74, 60), (1 - ao) * .75); C = mixc(C, (74, 64, 56), bare * .92); C = mixc(C, (112, 62, 36), bare * sm(.5, .7, n3) * .5)
    return C, .0005 * (1 - bare) + .0003 * (n1 - .5) + .0002 * red, .52 - .14 * bare + .2 * (n1 - .5) + .12 * (1 - ao), .12 + .62 * bare
def metal_(q): t_ = np.array(q['tone'] or (64, 64, 66), float); n = fbm(q['P'], 90, 31); C = mixc(np.tile(t_, (len(n), 1)) * (.78 + .44 * n)[:, None], t_ * 1.5 + 14, sm(.3, .9, q['e'] * (.5 + n)) * .6); C = mixc(C, (96, 62, 40), sm(.6, .75, fbm(q['P'], 50, 33)) * .35); return C, .0002 * n, .46 + .2 * (n - .5), np.full(len(n), .72)
def gun_(q): C, h, r, m = metal_(q); return C, h, r + .08, m * .55
def polymer_(q): t_ = np.array(q['tone'], float); n = fbm(q['P'], 60, 35); C = np.tile(t_, (len(n), 1)) * (.82 + .36 * n)[:, None]; C = mixc(C, t_ * 1.35 + 12, sm(.45, .95, q['e'] * (.4 + n)) * .55); return C, .00016 * noise(q['P'], 700, 36), .62 + .16 * (n - .5), np.full(len(n), .04)
def knee_(q):
    P = q['P']; n, n2 = fbm(P, 26, 41), fbm(P, 110, 42); C = mixc(np.tile(np.array([170., 140, 98]), (len(P), 1)), (196, 172, 130), sm(.45, .7, n)); r = np.linalg.norm(q['lo'] * [1, .85], axis=1); worn = sm(.040, .026, r) * ('holes' not in q); C = mixc(C, (138, 102, 64), worn * (.35 + .5 * n)); gouge = sm(.60, .68, n2) * (.35 + worn); C = mixc(C, (92, 68, 46), gouge * .75); C = mixc(C, (214, 196, 160), sm(.4, .9, q['e'] * (.4 + n2)) * .7); h = .0009 * (1 - worn) - .0006 * gouge * n2
    if 'holes' in q:
        d = np.minimum(np.hypot(q['lo'][:, 0] - .008, q['lo'][:, 1] + .002), np.hypot(q['lo'][:, 0] + .008, q['lo'][:, 1] + .002)); k = sm(.0046, .0038, d); C = mixc(C, (46, 36, 28), k * .9); h = h - .002 * k
    return C, h, .66 - .1 * q['e'], np.zeros(len(P))
def mail_(q):
    """Rings: every one goes through four others, so that every second row leans the other way."""
    u, v = q['lo'][:, 0] / .0062, q['lo'][:, 1] / .0046; j = np.floor(v); x = (u + .5 * (j % 2)) % 1 - .5; y = v - j - .5; r = np.hypot(x * 1.25, y * 1.05); ring_ = np.exp(-((r - .40) / .13) ** 2); hole = sm(.27, .14, r); tilt = .5 + .5 * np.where(j % 2 > .5, x, -x) * 1.6; h = ring_ * (.55 + .45 * tilt); n = fbm(q['P'], 30, 51); C = np.array([66., 69, 74]) * (.45 + .95 * h * (.7 + .6 * n))[:, None]; C = mixc(C, (17, 17, 19), hole * .9); C = mixc(C, (150, 152, 156), sm(.72, .98, h) * .55); C = mixc(C, (86, 62, 44), sm(.55, .75, fbm(q['P'], 12, 52)) * .3); return C, .0011 * h, .50 - .12 * h, .62 * ring_
def weave(P, lo, f=.0011): return 0 * (np.sin(lo[:, 0] / f * pi) * np.sin(lo[:, 1] / f * pi))
def cloth_(q):
    P = q['P']; t_ = np.array(q['tone'], float); n, c_ = fbm(P, 22, 61), creases(P, 34, 1.6, 62); C = np.tile(t_, (len(P), 1)) * (.74 + .30 * n + .22 * c_)[:, None]; C = mixc(C, t_ * .55, (1 - q['ao']) * .6); return C, .0011 * c_ + weave(P, q['lo']), np.full(len(P), .94), np.zeros(len(P))
def hood_(q):
    P = q['P']; n, c_ = fbm(P, 16, 65), creases(P, 24, 1.7, 66); C = np.tile(np.array([190., 180, 160]), (len(P), 1)) * (.56 + .18 * n + .42 * c_)[:, None]; C = mixc(C, (150, 128, 98), sm(.48, .72, fbm(P, 9, 67)) * .55); C = mixc(C, (104, 88, 70), (1 - q['ao']) * .75); c2 = creases(P, 60, 1.5, 68); C = C * (.88 + .2 * c2)[:, None]; return C, .0030 * c_ + .0010 * c2 + weave(P, q['lo'], .0016) * 2.5, np.full(len(P), .95), np.zeros(len(P))
def tabard_(q):
    """The cloth is white no longer: brown running down from the belt, mud towards the hem, splashes, and the cross has faded in the folds."""
    P, lo = q['P'], q['lo']; x, y = lo[:, 0], lo[:, 1]; n, n2, c_ = fbm(P, 13, 71), fbm(P, 60, 72), creases(P, 15, .35, 73 + q['front']); C = np.tile(np.array([194., 184, 164]), (len(P), 1)) * (.62 + .18 * n + .34 * c_)[:, None]
    run = sm(.50, .78, fbm(P * [1, .12, 1], 42, 74)); C = mixc(C, (162, 140, 110), run * .55); r_ = stamp(TALL, x, y + .100, .066); fade = sm(.60, .80, n2 * .7 + n * .4); C = mixc(C, (108, 9, 32), r_ * (.97 - .18 * fade)); C = mixc(C, (74, 6, 22), r_ * sm(.55, .3, c_) * .4)
    mud = sm(-.20, -.40, y + (n - .5) * .10); C = mixc(C, (122, 98, 70), mud * .80); C = mixc(C, (76, 62, 48), sm(.58, .74, n2 + .14 * mud) * sm(-.24, -.34, y + (n - .5) * .08) * .7); C = mixc(C, (96, 80, 60), sm(.71, .75, fbm(P, 130, 75)) * sm(.02, -.25, y) * .5); seam = sm(.0012, .0004, np.abs(np.abs(x) - .0735)); C = mixc(C, (128, 112, 90), seam * .7); C = mixc(C, (110, 94, 74), (1 - q['ao']) * .55)
    thr = (noise(np.c_[x * 1, x * 0, x * 0], 900, 76) - .5) * .010; low_ = -.372; return C, .0026 * c_ + .0007 * creases(P, 48, .5, 77) - .0004 * seam + .00015 * r_, np.full(len(P), .93), np.zeros(len(P))
def lining_(q): C, h, r, m = cloth_(dict(q, tone=(120, 104, 84))); return C, h, r, m
def trousers_(q):
    """Worn field trousers: grey and sand in blotches that hardly show, paler on the ridges of the folds, seams, dust from the knee down."""
    P = q['P']; n, n2, c_ = fbm(P, 15, 81), fbm(P, 19, 85), creases(P, 21, 2.2, 82); C = np.tile(np.array([112., 106, 96]), (len(P), 1)); C = mixc(C, (92, 92, 88), sm(.50, .56, n) * .75); C = mixc(C, (134, 118, 92), sm(.55, .60, n2) * .65); C = mixc(C, (74, 70, 64), sm(.62, .66, fbm(P, 24, 88)) * .6); C = C * (.56 + .52 * c_ + .20 * fbm(P, 90, 89))[:, None]; C = mixc(C, (142, 116, 82), sm(-.15, -.36, P[:, 1]) * .55); C = mixc(C, (48, 42, 36), (1 - q['ao']) * .55); c2 = creases(P, 48, 1.7, 86); C = C * (.74 + .46 * c2)[:, None]; pk = sm(.0016, .0006, np.abs(np.abs(q['lo'][:, 0] - q['lo'][:, 0].max() * .5) - .004)) * (q['part'] == 'leg'); C = C * (1 - .35 * pk)[:, None]; return C, .0030 * c_ + .0022 * c2 - .0008 * pk + weave(P, q['lo']), np.full(len(P), .93), np.zeros(len(P))
def web_(q):
    """Nylon with a coarse weave, a seam along the edge, and rows of webbing where a carrier has them."""
    P, lo = q['P'], q['lo']; t_ = np.array(q['tone'], float); t_ = (t_ * .72 + t_.mean() * .28) * .86; n, c_ = fbm(P, 30, 91), creases(P, 30, 1.2, 92); C = np.tile(t_, (len(P), 1)) * (.76 + .34 * n + .10 * c_)[:, None]; h = .0006 * c_
    if 'molle' in q: b = (lo[:, 1] / .0135) % 1; band = sm(.10, .16, b) * sm(.74, .68, b); st = sm(.12, .04, np.abs((lo[:, 0] / .0205) % 1 - .5)) * band; h = h + .0016 * band - .0009 * st; C = mixc(C, t_ * 1.28 + 6, band * .55); C = mixc(C, t_ * .5, st * .7)
    c2 = creases(P, 75, 1.1, 95); C = C * (.58 + .62 * c2)[:, None] * (.80 + .40 * fbm(P, 140, 96))[:, None]; h = h + .0026 * c2 + .0016 * c_; C = mixc(C, t_ * 1.15 + 14, sm(.55, .95, q['e'] * (.45 + n)) * .30); C = mixc(C, (132, 112, 84), sm(.50, .75, fbm(P, 22, 94)) * .42); C = mixc(C, t_ * .30, (1 - q['ao']) * .8); return C, h, np.full(len(P), .86), np.zeros(len(P))
def leather_(q): P = q['P']; t_ = np.array(q['tone'] or (80, 60, 42), float); n, c_ = fbm(P, 24, 101), creases(P, 42, 1.6, 102); C = np.tile(t_, (len(P), 1)) * (.62 + .50 * n + .16 * c_)[:, None]; C = mixc(C, (134, 106, 74), sm(.50, .80, fbm(P, 22, 103)) * .5 + .25 * sm(-.44, -.478, P[:, 1])); C = mixc(C, (38, 28, 20), (1 - q['ao']) * .65); return C, .0017 * c_ + .0008 * creases(P, 95, 1.4, 105) + .0003 * fbm(P, 220, 104), .74 - .10 * c_, np.zeros(len(P))
def rubber_(q): P = q['P']; n = fbm(P, 40, 111); d = P - heel; u = d @ fw; side_ = np.abs(q['N'][:, 1]) < .5; lug = ((u / .0125) % 1 < .30) & side_ & (P[:, 1] < -.487); C = np.tile(np.array([62., 52, 42]), (len(P), 1)) * (.7 + .5 * n)[:, None]; C = mixc(C, (128, 102, 72), sm(.45, .75, fbm(P, 20, 112)) * .6); C[lug] *= .35; return C, -.0025 * lug + .0003 * n, np.full(len(P), .9), np.zeros(len(P))
def lace_(q): n = noise(q['P'], 300, 121); return np.array([92., 80, 64]) * (.7 + .5 * n)[:, None], .0002 * n, np.full(len(n), .9), np.zeros(len(n))
def void_(q): n = len(q['P']); return np.full((n, 3), 7.), np.zeros(n), np.full(n, 1.), np.zeros(n)
def patch_(q):
    x, y = q['lo'][:, 0], q['lo'][:, 1]; C = np.tile(np.array([150., 52, 30]), (len(x), 1)); k = (np.abs(x) < .0135) & (np.abs(y) < .0085); C[k] = (34, 38, 50); k = ((np.abs(x) < .0016) & (np.abs(y) < .0062)) | ((np.abs(y - .0046) < .0016) & (np.abs(x) < .0062)); C[k] = (206, 120, 60); return C * (.8 + .3 * fbm(q['P'], 60, 131))[:, None], weave(q['P'], q['lo']) * 3, np.full(len(x), .9), np.zeros(len(x))
PAINT = dict(plate=plate_, metal=metal_, gun=gun_, polymer=polymer_, knee=knee_, mail=mail_, cloth=cloth_, hood=hood_, tabard=tabard_, lining=lining_, trousers=trousers_, web=web_, leather=leather_, rubber=rubber_, lace=lace_, void=void_, patch=patch_)
if __name__ == '__main__': finish(M, OUT, PAINT, grain=.30)
