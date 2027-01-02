"""The Operative: python tools/operative.py <work folder>, then node tools/armour.mjs <work folder>.
After the owner's painting and blueprint: a black cap with a high ponytail through it, a headset with a boom, a cropped jacket with a hood over a grey top,
a belt with a quick buckle, slim trousers, a holster and pouches on the right thigh, knee panels and boots, all of it matte black. She has a face of her
own (head 2 in shared/suits.js): what is worn on the head is modelled round the head as the game sets it in the collar."""
import sys
from outfitkit import *
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); M = Model('operative'); add = M.add
JACK, TOP, TROU, GEAR, CAP, CUPS, SOLE = (31, 31, 34), (78, 79, 84), (36, 36, 40), (25, 25, 28), (29, 29, 32), (70, 72, 75), (22, 22, 24)
F_, B_ = pi / 2, pi * 1.5
T = Tube([.352, .335, .31, .28, .255, .23, .205, .18, .15, .12, .09, .06, .03, 0, -.035], .086, 0, [.040, .050, .062, .075, .079, .072, .062, .055, .052, .054, .058, .062, .066, .064, .050], [.044, .056, .066, .068, .066, .062, .056, .050, .048, .054, .064, .074, .081, .077, .046], [.050, .076, .092, .093, .090, .084, .078, .073, .069, .073, .084, .094, .101, .101, .082], [.050, .076, .092, .093, .090, .084, .078, .073, .069, .073, .084, .094, .101, .101, .082], e=.92)
A_ = Tube([.345, .33, .30, .25, .20, .137, .10, .06, .023, -.002], [.086, .086, .086, .087, .089, .092, .106, .121, .135, .143], [.096, .100, .106, .121, .139, .158, .166, .179, .189, .195], [.012, .030, .038, .036, .034, .032, .032, .030, .025, .020], [.012, .030, .039, .037, .035, .034, .031, .028, .024, .020], [.010, .027, .036, .036, .034, .032, .032, .030, .024, .020], [.012, .030, .037, .034, .032, .031, .030, .027, .023, .020])
gy = [.045, .02, -.02, -.08, -.14, -.19, -.22, -.25, -.29, -.33, -.38, -.42, -.44]
G = Tube(gy, [.100, .104, .110, .119, .128, .134, .134, .130, .125, .120, .114, .112, .111], [.054, .054, .059, .070, .078, .082, .084, .087, .092, .096, .100, .102, .103], [.046, .048, .055, .055, .048, .043, .040, .037, .034, .031, .027, .025, .026], [.066, .070, .072, .060, .048, .042, .040, .043, .047, .044, .033, .028, .028], [.036, .042, .049, .050, .044, .038, .036, .037, .038, .035, .028, .025, .025], [.046, .050, .055, .050, .042, .036, .035, .036, .037, .034, .027, .024, .024])
def bolt(o, n, r, W, tone=(120, 122, 126), **k): x = unit(np.cross([0, 1., .01], n)); add('bolt', 'metal', dome(o, n, x, np.cross(n, x), (r * .6, r, r), 1.5, 2, 7, r * .3), W, rigid=True, tone=tone, size=.5, **k)

# ------------------------------------------------------------------ waist, top, trousers
add('waist', 'skin', T.skin(np.linspace(.212, .062, 20), 40), trunkW, sharp=85, size=1.3)
add('top', 'cloth', T.skin(np.r_[.352, np.linspace(.34, .206, 15)], 38, off=.0035, fold=lambda P, a: (creases(P, 17, 1.4, 3) - .4) * .0035), trunkW, tone=TOP, sharp=80, size=1.0)
add('tophem', 'web', T.strap(.204, .204, 0, 2 * pi, .015, .0035, .003, 40), trunkW, tone=GEAR, size=.7)
NK = Tube([.398, .385, .37, .35, .33], [.113, .111, .107, .099, .092], 0, [.037, .040, .045, .054, .056], [.037, .039, .042, .048, .054], [.037, .039, .044, .056, .066], [.037, .039, .044, .056, .066]); nkW = lambda P: bones(len(P), (3, 1 - .7 * sm(.33, .385, P[:, 1])), (4, .7 * sm(.33, .385, P[:, 1])))
add('neck', 'cloth', NK.skin([.380, .382, .378, .368, .356, .344, .332], 34, off=np.r_[-.006, .0015, .0035, .003, .003, .002, 0], fold=lambda P, a: (creases(P, 24, 2, 23) - .4) * .002), nkW, tone=TOP, sharp=80, size=.9)
add('seat', 'cloth', T.skin([.082, .06, .04, .02, 0, -.018, -.035], 34, off=.004, fold=lambda P, a: (creases(P, 18, 2, 5) - .4) * .0035), trunkW, tone=TROU, sharp=80, size=.9, look=dict(lit=lambda P: .9 * sm(.02, -.01, P[:, 1])))
LG = dict(tone=TROU, sharp=80, size=1.0, look=dict(lit=lambda P: .9 * sm(-.075, -.035, P[:, 1]))); g = G.skin(np.r_[.045, .025, np.arange(0, -.36, -.022), -.368], 26, off=.001, fold=lambda P, a: (creases(P, 17, 2.2, 11) - .42) * (.0035 + .006 * np.exp(-((P[..., 1] + .206) / .035) ** 2) + .005 * sm(-.29, -.35, P[..., 1]))); add('leg', 'cloth', g, legW, **LG); add('leg', 'cloth', dict(g, V=g['V'] * [1, 1, -1], F=g['F'][:, ::-1], uv=g['uv'][:, ::-1]), legW(g['V'])[:, SWAP], **LG)      # each leg its own place on the sheet: only the right one lies in the shade of the rig
add('seam', 'web', ribbon(np.array([G.at(y, 0, .0028) for y in np.linspace(.02, -.345, 26)]), np.array([G.n(y, 0) for y in np.linspace(.02, -.345, 26)]), .0032, .0010), legW, mirror=True, tone=GEAR, size=.5)
add('pocket', 'web', T.strap(.058, .012, F_ - .80, F_ - 1.25, .004, .0085, .0015, 12), trunkW, tone=GEAR, size=.5); add('pocket', 'web', T.strap(.058, .012, F_ + .80, F_ + 1.25, .004, .0085, .0015, 12), trunkW, tone=GEAR, size=.5)
kneeW = lambda P: bones(len(P), (36, sm(-.25, -.17, P[:, 1])), (37, 1 - sm(-.25, -.17, P[:, 1])))
def kn(U, V, a, y): c = (U - .5) * 2; return a * 1. + 0 * y, -.168 - .012 * np.abs(c) ** 2 + (-.082 + .024 * np.abs(c) ** 2) * V
add('knee', 'web', G.patch(-.168, -.25, F_ + .95, F_ - .95, .0085, .005, 9, 13, shape=kn, lift=lambda U, V: .0015 * (np.abs((V * 4) % 1 - .5) < .36)), kneeW, mirror=True, tone=GEAR, size=1.1, sharp=45)

# ------------------------------------------------------------------ the jacket: short, zipped halfway, a band round the hem, a hood behind
def cut_(U, V, a, y): g = .16 + .30 * (1 - V) ** 1.3; top = .344 - .006 * np.sin(a) ** 2; return F_ - g - (2 * pi - 2 * g) * U, top + (.214 - top) * V
add('jacket', 'nylon', T.patch(.344, .214, 0, 1, .0125, .006, 15, 52, shape=cut_, lift=lambda U, V: .006 * np.sin(np.clip(V, 0, 1) * pi) ** 2 + .0035 * np.sin(U * 47 + 3 * np.sin(V * 5)) * sm(.35, .9, V)), trunkW, tone=JACK, sharp=70, size=1.2)
hem = lambda U, V, a, y: (F_ - .16 - (2 * pi - .32) * U, y); add('hem', 'web', T.patch(.218, .194, 0, 1, .0125, .0055, 4, 52, shape=hem, lift=lambda U, V: .0012 * np.sin(U * 300)), trunkW, tone=JACK, sharp=60, size=.9)
for s in (-1, 1):
    q = np.linspace(0, 1, 18); y = .334 + (.197 - .334) * q; g = .16 + .30 * (1 - np.clip((.344 - y) / .13, 0, 1)) ** 1.3; a = F_ + s * (g + .012); add('zip', 'metal', ribbon(T.at(y, a, .0155), T.n(y, a), .0052, .0022), trunkW, tone=(86, 88, 92), size=.6)
    add('flap', 'nylon', T.patch(.300, .272, F_ + s * .62, F_ + s * 1.12, .0235, .005, 5, 8, shape=lambda U, V, a, y: (a, y - .006 * (1 - np.abs(U - .5) * 2) * V)), trunkW, tone=GEAR, size=1.0, sharp=50); bolt(*[T.seat(.276, F_ + s * .87, .0240)[i] for i in (0, 3)], .0032, trunkW)
    add('welt', 'web', T.strap(.246, .224, F_ + s * .58, F_ + s * .80, .007, .0195, .002, 9), trunkW, tone=GEAR, size=.6)
add('zippull', 'metal', place(box(.006, .016, .003, .001), *T.seat(.222, F_ + .18, .0185, .2)), trunkW, rigid=True, tone=(130, 132, 136), size=.6)
add('sleeve', 'nylon', A_.skin(np.r_[.345, .335, np.arange(.320, .034, -.0115), .034], 24, off=-.001, fold=lambda P, a: (creases(P, 15, 2.6, 7) - .40) * .0085 * sm(.335, .29, P[..., 1]) * sm(.030, .07, P[..., 1]) + .005 * sm(.10, .055, P[..., 1]) * sm(.030, .045, P[..., 1])), armW, mirror=True, tone=JACK, sharp=80, size=1.05)
add('cuff', 'web', A_.patch(.040, .012, 0, 2 * pi, .0045, .004, 5, 22, lift=lambda U, V: .0008 * np.sin(U * 130)), one(21), mirror=True, tone=JACK, size=.8, sharp=60)
add('armpocket', 'nylon', A_.patch(.262, .206, .55, -.45, .0095, .005, 7, 8), one(20), mirror=True, tone=GEAR, size=1.0, sharp=50); add('armflap', 'nylon', A_.patch(.266, .244, .62, -.52, .0130, .005, 4, 8), one(20), mirror=True, tone=JACK, size=.9, sharp=50)
add('elbow', 'web', A_.patch(.172, .100, B_ + .95, B_ - .95, .0090, .005, 8, 10), lambda P: bones(len(P), (20, sm(.10, .17, P[:, 1])), (21, 1 - sm(.10, .17, P[:, 1]))), mirror=True, tone=GEAR, size=.8, sharp=50)
def collar():
    K = 46; a = np.linspace(F_ - .47, F_ - 2 * pi + .47, K); fr, bk = np.clip(np.sin(a), 0, 1), np.clip(-np.sin(a), 0, 1); rows = []
    for v in np.linspace(0, 1, 15):                                     # up on the inside, over, and down on the outside: a collar in front, a hood behind
        w = .058 + .004 * bk + I(v, [0, .35, .5, .7, 1], [.0, .007, .013, .024, .026]) * (1 + 1.0 * bk ** 2); y = .330 + I(v, [0, .35, .5, .65, 1], [0, .040, .045, .038, .000]) * (1 + .05 * bk) - .060 * bk ** 2 * sm(.55, 1, v) - .026 * fr ** 4; rows.append(np.stack([.090 + np.sin(a) * w * .95 * (1 + .18 * fr), y, np.cos(a) * w * 1.14], -1))
    P = np.array(rows); P = P + (creases(P, 20, 1.5, 29)[..., None] - .4) * .007 * unit(P - P.mean((0, 1))); return grid(P, flip=None)
add('collar', 'nylon', collar(), nkW, tone=JACK, sharp=85, size=1.0)

# ------------------------------------------------------------------ the belt and what hangs on it
add('belt', 'web', T.strap(.078, .078, 0, 2 * pi, .021, .006, .0045, 46), trunkW, tone=GEAR, size=.9)
for k in range(14):
    a = k / 14 * 2 * pi + .22
    if abs(math.sin(a) - 1) > .06: add('molle', 'web', place(box(.005, .0225, .003, .001), *T.seat(.078, a, .0110, .4)), trunkW, rigid=True, tone=(50, 51, 55), size=.4)
o, x, u, n = T.seat(.078, F_, .0115, .3); BK = lambda m, g, a=0., c=0., t_=GEAR: add('buckle', m, place(g, o + x * a + n * c, x, u, n), trunkW, rigid=True, tone=t_, size=.9)
BK('polymer', box(.040, .025, .006, .002)); BK('metal', box(.016, .019, .006, .002), 0, .0035, (74, 76, 80)); [BK('metal', box(.006, .021, .007, .0015), s * .0135, .002, (54, 55, 59)) for s in (-1, 1)]
def bag(q, W, w, h, d, st=0, tone=GEAR, **k): o, x, u, n = q; add('bag', 'web', place(pouch(w, h, d, st), o + n * d * .5, x, u, n), W, rigid=True, tone=tone, size=1.0, **k); add('bagtab', 'polymer', place(box(w * .22, h * .22, .003, .001), o + n * d * 1.08 + u * h * .12, x, u, n), W, rigid=True, tone=(58, 59, 63), size=.6, **k)
bag(T.seat(.062, F_ + 1.25, .010, .2), trunkW, .034, .046, .022); bag(T.seat(.064, B_ - .55, .010, .2), trunkW, .050, .042, .024, 2); bag(T.seat(.064, B_ + .50, .010, .2), trunkW, .034, .044, .022)
# the rig on her right thigh: a plate, two straps, the pistol, a pouch for its magazines
legR = lambda P: bones(len(P), (36, np.ones(len(P)))); o, x, u, n = G.seat(.010, .12, .006, .2); add('drop', 'web', ribbon([T.at(.070, .05, .014), T.at(.035, .06, .012), o, G.at(-.030, .12, .010)], n, .020, .003, side=x), legW, tone=GEAR, size=.6)
for y in (-.050, -.104): add('thighstrap', 'web', G.strap(y, y - .003, 0, 2 * pi, .017, .005, .0035, 30), legW, tone=GEAR, size=.7); add('thighbuckle', 'polymer', place(box(.020, .022, .007, .002), *G.seat(y - .0015, F_ + .1, .0085, .2)), legW, rigid=True, tone=(60, 61, 65), size=.7)
add('rig', 'shell', G.patch(-.022, -.130, .78, -.62, .0125, .006, 9, 11), legR, tone=GEAR, size=.9, sharp=45)
o, x, u, n = G.seat(-.066, .02, .0125, .1); y = unit(u + x * .06); x = np.cross(y, n); H = lambda m, g, a=0., b=0., c=0., t_=GEAR, s=1.: add('holster', m, place(g, o + x * a + y * b + n * c, x, y, n), legR, rigid=True, tone=t_, size=s)
H('shell', slab([(-.020, .040), (.022, .046), (.024, .008), (.016, -.052), (-.002, -.060), (-.014, -.046), (-.021, 0)], .026, .005)); H('polymer', slab([(-.023, .020), (.027, .026), (.027, .014), (-.023, .008)], .0295, .003), c=-.001, t_=(50, 51, 55), s=.8)
H('gun', slab([(-.014, .066), (.017, .070), (.018, .040), (-.014, .036)], .017, .003), c=.004, t_=(66, 67, 71), s=.9); H('polymer', slab([(-.010, .062), (.006, .064), (-.007, .088), (-.020, .106), (-.036, .102), (-.032, .088), (-.020, .074)], .018, .004), c=.0035, t_=(46, 46, 50), s=.9); H('metal', box(.010, .014, .020, .003), .014, .050, .014, (96, 98, 102), .5)
bag(G.seat(-.078, .98, .010, .1), legR, .034, .058, .022, 1); bag(G.seat(-.060, -.72, .010, .1), legR, .028, .050, .020)

# ------------------------------------------------------------------ boots
yaw = .15; fw = V3(math.cos(yaw), 0, math.sin(yaw)); sd = V3(-math.sin(yaw), 0, math.cos(yaw)); heel = V3(.060, 0, .099); ln = .146
K_ = Tube([-.335, -.36, -.39, -.42, -.44, -.458], [.118, .116, .113, .112, .114, .118], [.096, .099, .101, .102, .103, .103], [.035, .033, .031, .031, .036, .046], [.046, .040, .035, .032, .034, .038], [.039, .036, .032, .030, .031, .032], [.038, .034, .031, .029, .030, .031])
add('shaft', 'leather', K_.skin([-.335, -.339, -.350, -.364, -.378, -.392, -.406, -.420, -.434, -.446, -.456], 22, off=np.r_[-.004, .0045, .004, .0035, np.full(7, .003)], fold=lambda P, a: (creases(P, 24, 3, 41) - .4) * .005), lambda P: np.where((P[:, 1] > -.40)[:, None], legW(P), footW(P)), mirror=True, tone=GEAR, sharp=80, size=.9)
add('bootrim', 'web', K_.strap(-.342, -.342, 0, 2 * pi, .012, .0055, .003, 24), legW, mirror=True, tone=(50, 51, 55), size=.5)
t = np.r_[0, np.linspace(0, 1, 17), 1]; half = I(t, [0, .05, .25, .5, .72, .88, .97, 1], [.015, .026, .030, .030, .036, .034, .025, .013]); top = I(t, [0, .05, .25, .42, .55, .70, .85, .95, 1], [.036, .050, .060, .062, .048, .035, .030, .024, .014]); end = np.ones(len(t)); end[[0, -1]] = .05; an = np.linspace(-.10 * pi, 1.10 * pi, 21); Q = np.zeros((len(t), 21, 3))
for i in range(len(t)): c_, s_ = np.cos(an), np.sin(an); y = np.sign(s_) * np.abs(s_) ** .72 * top[i]; Q[i] = heel + fw * (t[i] * ln) + sd * (c_ * half[i] * end[i])[:, None] * np.where(s_[:, None] > 0, 1 - .28 * s_[:, None] ** 2, 1) + np.c_[0 * c_, -.478 + np.maximum(y, -.004) * (end[i] if t[i] in (0, 1) else 1), 0 * c_]
Q += (creases(Q, 30, 2, 43)[..., None] - .4) * .004 * unit(Q - Q.mean(1, keepdims=True)) * (sm(.3, .5, t) * sm(.85, .7, t))[:, None, None]
add('foot', 'leather', grid(Q), footW, mirror=True, tone=GEAR, sharp=70, size=1.1); f0 = lambda u, a: np.stack([map_coordinates(Q[..., k], [1 + np.atleast_1d(u) * 16, (np.atleast_1d(a) + .10 * pi) / (1.20 * pi) * 20], order=1) for k in range(3)], -1)
def over(u0, u1, a0, a1, off, n=8, m=17):
    v2, w2 = np.r_[0, np.linspace(0, 1, n), 1], np.r_[0, np.linspace(0, 1, m), 1]; rows, ed = [], []
    for i, v in enumerate(v2): uu = np.full(len(w2), u0 + (u1 - u0) * v); aa = a0 + (a1 - a0) * w2; P = f0(uu, aa); d = unit(P - (f0(uu, np.full(len(w2), pi / 2)) * [1, 0, 1] + [0, -.474, 0])); e = (i in (0, n + 1)) | np.isin(np.arange(m + 2), (0, m + 1)); rows.append(P + d * np.where(e, off - .005, off)[:, None]); ed.append(np.where(e, 0., 0.))
    return grid(np.array(rows), edge=np.array(ed))
add('toecap', 'leather', over(.74, .985, .0, pi, .0035), footW, mirror=True, tone=(44, 45, 49), size=1.0, sharp=50); add('heelcap', 'leather', over(0, .20, .0, pi, .0035, 5), footW, mirror=True, tone=(44, 45, 49), size=.8, sharp=50)
for k in range(5): u = .40 + k * .055; L = np.linspace(.26 * pi, .74 * pi, 7); add('lace', 'web', ribbon(f0(np.full(7, u), L) + [0, .0025, 0], [[0, 1, 0]] * 7, .0042, .0025), footW, mirror=True, tone=(62, 63, 67), size=.5)
for k in range(5): y = -.352 - k * .018; add('lace', 'web', K_.strap(y, y - .003, F_ - .62, F_ + .62, .0045, .0055, .0025, 9), lambda P: np.where((P[:, 1] > -.40)[:, None], legW(P), footW(P)), mirror=True, tone=(62, 63, 67), size=.5)
def sole(u0, u1, w, y0, y1, n=10, **k): a = np.linspace(u0, u1, n); h = I(a, [0, .04, .25, .5, .72, .88, .97, 1], [.015, .027, .030, .029, .037, .035, .026, .012]) + w; x_ = a * (ln + .008) - .004; o_ = np.r_[np.c_[x_, h], np.c_[x_[::-1], -h[::-1]]]; add('sole', 'sole', place(slab(o_, y1 - y0, .002), heel + [0, y0, 0], fw, sd, V3(0, 1, 0)), footW, mirror=True, sharp=30, tone=SOLE, **k)
sole(0, 1, .0015, -.489, -.476, 18, size=.7); sole(0, .30, .0005, -.5, -.488, 8, size=.5); sole(.44, .98, -.001, -.5, -.488, 12, size=.5)

# ------------------------------------------------------------------ the head. Nothing here shrinks: the head inside is the driver's
HD = one(5); fy = [.512, .50, .49, .48, .47, .46, .45, .44, .43, .42, .41, .40, .38]
HF = Tube(fy, .128, 0, [.034, .051, .058, .062, .062, .063, .062, .063, .062, .060, .058, .058, .054], [.034, .049, .053, .057, .061, .061, .059, .058, .054, .046, .040, .036, .032], [.030, .037, .042, .045, .048, .049, .050, .050, .048, .046, .039, .035, .031], [.030, .037, .042, .045, .048, .049, .050, .050, .048, .046, .039, .035, .031])
CP = Tube([.5305, .5300, .526, .518, .505, .490, .475, .460, .445], .128, 0, [.0005, .012, .027, .042, .058, .067, .070, .070, .070], [.0005, .012, .027, .042, .057, .064, .067, .067, .066], [.0005, .010, .022, .034, .046, .053, .0565, .0575, .0575], [.0005, .010, .022, .034, .046, .053, .0565, .0575, .0575])
rim = lambda a: .467 + .010 * np.clip(np.sin(a), 0, 1) ** 2 - .008 * np.clip(-np.sin(a), 0, 1)
add('cap', 'cap', CP.patch(.5305, .46, B_ + 2 * pi, B_, .0, .004, 16, 49, shape=lambda U, V, a, y: (a, .5305 + (rim(a) - .5305) * V ** 1.5)), HD, tone=CAP, size=1.7, sharp=60, look=dict(panels=1)); add('button', 'cloth', dome(V3(.128, .5305, 0), V3(0, 1, 0), V3(1, 0, 0), V3(0, 0, 1), (.003, .005, .005), 1.5, 3, 12, .001), HD, tone=CAP, size=.7)
ra = np.linspace(F_ - 1.02, F_ + 1.02, 25); c_ = (ra - F_) / 1.02; rows = []
for v, th in [(v, 0) for v in np.linspace(-.04, 1, 9)] + [(1.012, -.0012)] + [(v, -.0034) for v in np.linspace(1, -.04, 9)]: R0 = CP.at(rim(ra) + .002, ra, .0); rows.append(R0 + np.stack([.056 * v * np.sqrt(np.maximum(0, 1 - c_ ** 2 * .92)), -.0145 * c_ ** 2 * np.minimum(1, v * 1.6) - .016 * max(v, 0) ** 1.4 + th, 0 * v * c_], -1))
add('visor', 'cap', grid(np.array(rows), flip=None), HD, tone=CAP, size=1.5, sharp=70, look=dict(stitch=1))
add('mark', 'metal', place(slab([(-.0085, -.0065), (.0085, -.0065), (0, .0085)], .0015, .0006), *CP.seat(.494, F_, .0005)), HD, rigid=True, tone=(58, 59, 62), size=.9)
add('capstrap', 'web', CP.strap(.4625, .4625, B_ - .8, B_ + .8, .010, .0015, .0025, 16), HD, tone=GEAR, size=.6)
# hair: drawn back under the cap, a fringe, two locks before the ears, the tail
add('hairback', 'hair', HF.patch(.474, .402, -.30, -pi + .30, .0075, .006, 9, 26, shape=lambda U, V, a, y: (a, .474 + (.404 + .012 * np.abs(U - .5) * 2 - .474) * V), lift=lambda U, V: -.004 * V), HD, size=1.2, sharp=85)
def lock(a0, a1, y1, w, off=.004, bow=.004, y0=.479, n=12, curl=0.):
    q = np.linspace(0, 1, n); a = a0 + (a1 - a0) * q ** 1.4; y = y0 + (y1 - y0) * q; P = HF.at(y, a, off + bow * np.sin(q * pi) + curl * q ** 2); N = HF.n(np.maximum(y, .402), a); add('lock', 'hair', ribbon(P, N, w * np.r_[.75, np.linspace(1, .85, n - 4), .6, .34, .06], .0022), HD, size=1.1, sharp=85)
for k, (a, b, y, w) in enumerate([(-.10, -.34, .452, .014), (.02, -.14, .454, .013), (.10, .05, .451, .012), (.16, .28, .453, .013), (.24, .46, .447, .014), (-.24, -.56, .444, .014), (.40, .66, .440, .013), (-.42, -.74, .438, .013), (.60, .86, .430, .012), (-.62, -.90, .428, .012)]): lock(F_ + a, F_ + b, y, w, .0035 + .0008 * (k % 3))
for s in (-1, 1): lock(F_ + s * .92, F_ + s * 1.02, .372, .012, .0045, .004, curl=.004); lock(F_ + s * 1.06, F_ + s * 1.12, .392, .010, .0055, .003); lock(F_ + s * .84, F_ + s * .90, .405, .007, .005, .004)
tp = np.array([(.070, .492), (.050, .512), (.022, .516), (-.004, .500), (-.022, .468), (-.033, .425), (-.040, .375), (-.044, .325), (-.050, .280), (-.050, .238)]); tt = np.r_[0, np.cumsum(np.linalg.norm(np.diff(tp, axis=0), axis=1))]; tt /= tt[-1]
def tail(q): x, y = [np.interp(q, np.linspace(0, 1, 60), gaussian_filter(np.interp(np.linspace(0, 1, 60), tt, tp[:, i]), 2.2, mode='nearest')) for i in (0, 1)]; return np.stack([x, y, 0 * x], -1)
TW = lambda q: (lambda s: bones(len(s), (5, 1 - sm(.22, .46, s)), (40, sm(.22, .46, s) * (1 - sm(.55, .80, s))), (41, sm(.55, .80, s))))(np.clip(q, 0, 1))
def near(P): g_ = np.linspace(0, 1, 90); c = tail(g_); return g_[np.linalg.norm(P[:, None, :2] - c[None, :, :2], axis=2).argmin(1)]
rt = lambda q: I(q, [0, .05, .2, .4, .6, .78, .9, 1], [.0085, .0095, .016, .021, .022, .018, .011, .002]); q = np.linspace(0, 1, 30); C_ = tail(q); d = unit(np.gradient(C_, axis=0)); e1 = np.cross(d, [0, 0, 1.]); th = np.linspace(0, 2 * pi, 25); w_ = lambda a, q: 1 + .16 * np.sin(a * 5 + 1.5 * np.sin(q * 5)) + .09 * np.sin(a * 9 - q * 4)
P = np.array([C_[i] + rt(q[i]) * w_(th, q[i])[:, None] * (.78 * np.cos(th)[:, None] * e1[i] + np.sin(th)[:, None] * V3(0, 0, 1)) for i in range(30)]); P[:, -1] = P[:, 0]; g = grid(P, wrap=True); add('tail', 'hair', g, TW(near(g['V'])), size=1.0, sharp=85)
rg = np.random.default_rng(5)
for k in range(22):                                                     # single strands over it, which leave it towards the end
    a = k / 22 * 2 * pi + rg.uniform(-.1, .1); q0, q1 = rg.uniform(.02, .30), rg.uniform(.80, 1.04); n = 15; q = np.linspace(q0, q1, n); C_ = tail(np.minimum(q, 1)) + np.maximum(0, q - 1)[:, None] * [0, -.30, 0]; d = unit(np.gradient(C_, axis=0)); e1 = np.cross(d, [0, 0, 1.]); a_ = a + .35 * np.sin(q * 4 + k); r = rt(np.minimum(q, .86)) * 1.06 + .0015 + rg.uniform(.0, .016) * sm(.55, 1.05, q); N = .8 * np.cos(a_)[:, None] * e1 + np.sin(a_)[:, None] * V3(0, 0, 1); g = ribbon(C_ + N * r[:, None], N, rg.uniform(.007, .012) * np.r_[.3, .8, np.ones(n - 6), .8, .55, .3, .05], .0016); add('strand', 'hair', g, TW(near(g['V'])), size=.9, sharp=85)
c = tail(np.array([.012, .05])); add('tie', 'cloth', rod(c[0], c[1], [(0, .0095), (.2, .0120), (.8, .0120), (1, .0100)], 16), HD, tone=(28, 28, 31), size=.6)
# the headset: cups, a band over the cap, the boom from the left
e_ = V3(.119, .442, .0545); zx, zy, zz = V3(1, 0, 0), unit(V3(0, 1, -.08)), unit(V3(0, .08, 1)); oval = lambda a, b, n=28, p=2.7: [(a * np.sign(math.cos(t_)) * abs(math.cos(t_)) ** (2 / p), b * np.sign(math.sin(t_)) * abs(math.sin(t_)) ** (2 / p)) for t_ in np.linspace(0, 2 * pi, n + 1)[:-1]]
E_ = lambda part, mat, g, o=(0, 0, 0), **k: add(part, mat, place(g, e_ + zx * o[0] + zy * o[1] + zz * o[2], zx, zy, zz), HD, rigid=True, mirror=True, **k)
E_('cushion', 'leather', slab(oval(.0205, .0265), .010, .004), (0, 0, -.002), tone=(30, 30, 33), size=.7, sharp=50); E_('cup', 'polymer', slab(oval(.0190, .0250), .015, .006, .96), (0, 0, .007), tone=CUPS, size=1.2, sharp=45); E_('cupface', 'polymer', slab(oval(.0125, .0165), .004, .0015), (.001, .002, .0215), tone=(70, 73, 76), size=1.0, sharp=40); E_('cupslot', 'polymer', box(.014, .003, .003, .0008), (.001, .006, .0250), tone=GEAR, size=.5); E_('cupslot', 'polymer', box(.014, .003, .003, .0008), (.001, -.001, .0250), tone=GEAR, size=.5); E_('cupfoot', 'polymer', box(.022, .010, .012, .003), (.001, -.0235, .012), tone=(56, 58, 61), size=.7)
E_('yoke', 'metal', box(.007, .026, .004, .0012), (0, .029, .008), tone=(70, 72, 76), size=.6)
q = np.linspace(0, pi, 41); y = .468 + .0655 * np.sin(q) ** .8; z = np.sign(np.cos(q)) * np.abs(CP.at(y, 0 * q, .0055)[:, 2]); z[20] = 0; z = gaussian_filter(z, 1.2, mode='nearest'); add('band', 'leather', ribbon(np.stack([0 * q + .119, y, z], -1), np.stack([0 * q, np.sin(q), np.cos(q)], -1), .0135, .0045, side=V3(1, 0, 0)), HD, tone=(34, 34, 37), size=.9)
bm = np.array([(.124, .424, -.0735), (.140, .410, -.072), (.162, .402, -.062), (.184, .4005, -.044), (.199, .4025, -.026)]); [add('boom', 'polymer', rod(a, b, [(0, .0017), (1, .0017)], 7), HD, tone=(34, 34, 37), size=.5) for a, b in zip(bm[:-1], bm[1:])]; d = unit(bm[-1] - bm[-2]); add('mic', 'cloth', rod(bm[-1] - d * .002, bm[-1] + d * .015, [(0, .0032), (.2, .0052), (.8, .0052), (1, .0030)], 12), HD, tone=(26, 26, 28), size=.8)

# ------------------------------------------------------------------ what it is made of
def nylon_(q):
    """Ripstop: a thin shell, sharp small folds, a grid of stronger threads hardly to be seen."""
    P, lo = q['P'], q['lo']; t_ = np.array(q['tone'], float); n, c_, c2 = fbm(P, 18, 301), creases(P, 26, 1.7, 302), creases(P, 62, 1.5, 303); C = np.tile(t_, (len(P), 1)) * (.84 + .10 * n + .22 * c_ + .10 * c2)[:, None]; C = mixc(C, t_ * 1.6 + 10, sm(.3, .9, q['e'] * (.5 + n)) * .4); C = mixc(C, t_ * .35, (1 - q['ao']) * .6); return C, .0026 * c_ + .0013 * c2, .70 + .14 * (n - .5), np.zeros(len(P))
def twill_(q): P = q['P']; t_ = np.array(q['tone'], float); c_, c2, n = creases(P, 30, 1.9, 310), creases(P, 60, 1.8, 311), fbm(P, 26, 312); C = np.tile(t_, (len(P), 1)) * (.88 + .12 * n + .14 * c_ + .08 * c2)[:, None]; C = mixc(C, t_ * .4, (1 - q['ao']) * .6); return C, .0012 * c_ + .0006 * c2, .86 + .06 * (n - .5), np.zeros(len(P))
def webb_(q): P = q['P']; t_ = np.array(q['tone'], float); n = fbm(P, 70, 371); w = noise(P, 620, 372); C = np.tile(t_, (len(P), 1)) * (.80 + .22 * n + .16 * w)[:, None]; C = mixc(C, t_ * 1.7 + 10, sm(.4, .9, q['e'] * (.5 + n)) * .45); C = mixc(C, t_ * .4, (1 - q['ao']) * .7); return C, .00022 * w + .0003 * n, .82 + .1 * (n - .5), np.zeros(len(P))
def skin_(q):
    """The waist: skin in even light, a soft line down the middle, the edges of the muscles just to be guessed, a navel; a groove along the spine."""
    P = q['P']; y, z, f = P[:, 1], P[:, 2], P[:, 0] > .086; n, fine = fbm(P, 30, 321), noise(P, 900, 322); t_ = np.array(SKIN, float); G_ = lambda v, s: np.exp(-(v / s) ** 2)
    mid = G_(z, .0035) * sm(.085, .125, y) * sm(.215, .19, y) * f; side = G_(np.abs(z) - .030 + .10 * np.maximum(0, .13 - y), .0060) * f; rows = sum(G_(y - b, .0035) for b in (.147, .172)) * sm(.034, .024, np.abs(z)) * f; d = np.hypot(z / .0036, (y - .117) / .0058); nav = np.exp(-d ** 2) * f; spine = G_(z, .0060) * ~f
    C = np.tile(t_, (len(P), 1)) * (.95 + .10 * n)[:, None]; k = .16 * mid + .12 * side + .07 * rows + .22 * spine; C = C * (1 - k[:, None] * [.7, 1., 1.05]); C = mixc(C, t_ * [.45, .32, .28], nav * .85); C = mixc(C, t_ * [.62, .46, .40], (1 - q['ao']) * .7); return C, -.0016 * mid - .0015 * side - .0007 * rows - .0030 * nav - .0022 * spine + .00004 * fine, .56 + .05 * (fine - .5), np.zeros(len(P))
def leather_(q): P = q['P']; t_ = np.array(q['tone'], float); n, c_ = fbm(P, 40, 331), creases(P, 50, 1.3, 332); C = np.tile(t_, (len(P), 1)) * (.72 + .34 * n + .18 * c_)[:, None]; C = mixc(C, t_ * 1.7 + 16, sm(.62, .8, fbm(P, 26, 333)) * .25); C = mixc(C, t_ * .35, (1 - q['ao']) * .7); return C, .0006 * c_ + .00018 * noise(P, 600, 334), .60 + .16 * (n - .5), np.zeros(len(P))
def cap_(q):
    P, lo = q['P'], q['lo']; t_ = np.array(q['tone'], float); n = fbm(P, 30, 341); th_ = np.sin(lo[:, 0] * 2600) * np.sin(lo[:, 1] * 2600); C = np.tile(t_, (len(P), 1)) * (.82 + .30 * n + .05 * th_)[:, None]; h = .00012 * th_ + .0006 * n; dark = np.zeros(len(P))
    if 'panels' in q: a = np.arctan2(P[:, 0] - .128, P[:, 2]); r = np.hypot(P[:, 0] - .128, P[:, 2]); w = np.abs(((a - F_) / (pi / 3) + .5) % 1 - .5) * pi / 3 * r; dark = sm(.0011, .0004, w); st = sm(.0006, .0002, np.abs(w - .0030)) * (np.sin(P[:, 1] * 2200) > -.2); C = mixc(C, t_ * 1.7 + 12, st * .5); h = h - .0011 * dark
    if 'stitch' in q: v = np.hypot(P[:, 0] - .128, P[:, 2] * .9); w = np.abs((v / .0075) % 1 - .5) * .0075; st = sm(.0006, .0002, w); dark = st * .5; h = h - .0005 * st
    C = mixc(C, t_ * .45, dark * .8); C = mixc(C, t_ * 1.5 + 8, sm(.4, .9, q['e'] * (.5 + n)) * .4); C = mixc(C, t_ * .4, (1 - q['ao']) * .6); return C, h, np.full(len(P), .88), np.zeros(len(P))
def hair_(q):
    """Strands run along the piece; a band of light lies across them."""
    lo, P = q['lo'], q['P']; u = lo[:, 0]; v = lo[:, 1]; S_ = np.stack([u * 1., 0 * u, 0 * u], -1); wv = .0006 * np.sin(v * 60); a = noise(np.stack([u + wv, 0 * u, v * .02], -1), 900, 351); b = noise(np.stack([u + wv, 0 * u + .3, v * .02], -1), 2300, 352); s = .6 * a + .4 * b; t_ = np.array([26., 24, 27]); C = np.tile(t_, (len(P), 1)) * (.45 + 1.15 * s)[:, None]; C = mixc(C, (92, 90, 100), sm(.62, .85, s) * .45); C = mixc(C, (8, 7, 9), (1 - q['ao']) * .7); return C, .0008 * s, .46 + .2 * (1 - s), np.zeros(len(P))
def sole_(q): P = q['P']; t_ = np.array(q['tone'], float); n = fbm(P, 45, 281); C = np.tile(t_, (len(P), 1)) * (.7 + .5 * n)[:, None]; C = mixc(C, (92, 84, 74), sm(.5, .75, fbm(P, 22, 282)) * .35); return C, .0003 * n, np.full(len(P), .88), np.zeros(len(P))
def shell2_(q): C, h, r, m = polymer_(q); P = q['P']; return C * (.9 + .2 * fbm(P, 24, 361))[:, None], h + .0003 * noise(P, 420, 362), r + .04, m
SKIN = (222, 168, 134)
PAINT = dict(cloth=twill_, web=webb_, nylon=nylon_, skin=skin_, leather=leather_, cap=cap_, hair=hair_, polymer=polymer_, shell=shell2_, metal=metal_, gun=gun_, sole=sole_)
if __name__ == '__main__': finish(M, OUT, PAINT, grain=.30, cape=[.050, .505, -.038, .385], build=dict(head=1, arm=1, leg=1, trunk=0))
