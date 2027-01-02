"""The Scavenger: python tools/scavenger.py <work folder>, then node tools/armour.mjs <work folder>.
The owner's painting shows him from the front only; what the sides and the back look like is worked out here. A steel skull cap over a dark mask with a
respirator, a cropped olive vest full of pockets over a short jacket, one yellow shoulder plate, steel on the forearms, knees, shins and feet, wide trousers
in a camouflage of splinters gathered under the knee, boxes with yellow lids at the belt, and a flat pack behind."""
import sys
from PIL import ImageDraw, ImageFont
from scipy.spatial import cKDTree
from outfitkit import *
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); M = Model('scavenger'); add = M.add
OLIVE, TEAL, NAVY, JACK, SLATE, BLACK, YEL, WHITE = (88, 90, 56), (38, 58, 66), (38, 38, 52), (62, 72, 86), (58, 54, 66), (34, 33, 38), (222, 152, 22), (206, 202, 188)
F_, B_ = pi / 2, pi * 1.5
T = Tube([.352, .335, .31, .28, .24, .19, .13, .08, .04, 0, -.035], .086, 0, [.046, .058, .074, .082, .082, .074, .066, .070, .078, .080, .060], [.048, .062, .076, .082, .080, .070, .062, .070, .084, .084, .062], [.052, .078, .098, .104, .100, .090, .082, .090, .100, .104, .088], [.052, .078, .098, .104, .100, .090, .082, .090, .100, .104, .088], e=.86)
ya = [.345, .33, .30, .25, .20, .137, .10, .06, .023, -.002]
A_ = Tube(ya, [.086, .086, .086, .087, .089, .092, .106, .121, .135, .143], [.098, .103, .110, .125, .141, .160, .168, .180, .190, .195], [.012, .034, .044, .042, .038, .035, .036, .032, .025, .024], [.012, .034, .045, .042, .038, .036, .033, .030, .025, .023], [.010, .030, .042, .042, .038, .035, .035, .032, .025, .023], [.012, .034, .044, .040, .036, .034, .033, .029, .024, .022])
G = Tube([.045, .02, -.02, -.08, -.14, -.19, -.225, -.255, -.275, -.290, -.300], [.090, .092, .096, .104, .110, .114, .116, .114, .111, .110, .110], [.056, .060, .066, .073, .080, .085, .088, .090, .091, .092, .092], [.062, .070, .076, .076, .074, .074, .073, .070, .060, .046, .042], [.066, .078, .084, .080, .076, .076, .078, .080, .070, .050, .044], [.052, .064, .074, .078, .076, .076, .076, .074, .064, .048, .043], [.052, .056, .064, .066, .066, .067, .067, .064, .056, .046, .041])
K_ = Tube([-.25, -.28, -.32, -.36, -.40, -.43, -.455], [.116, .112, .108, .104, .102, .104, .106], [.088, .092, .097, .100, .102, .104, .105], [.040, .041, .039, .034, .032, .040, .052], [.040, .046, .048, .042, .035, .036, .040], [.040, .044, .044, .038, .033, .034, .035], [.040, .042, .042, .037, .032, .033, .034])
def left(part, mat, g, W, **k):
    """For his left side only: made on the right, and turned over."""
    w = W(g['V'].mean(0, keepdims=True)).repeat(len(g['V']), 0) if k.pop('rigid', False) else W(g['V']); add(part, mat, dict(g, V=g['V'] * [1, 1, -1], F=g['F'][:, ::-1], uv=g['uv'][:, ::-1]), w[:, SWAP], **k)
def mir(q): o, x, u, n = q; return o * [1, 1, -1], x * [-1, -1, 1], u * [1, 1, -1], n * [1, 1, -1]
def bolt(o, n, r, W, mat='metal', tone=(196, 194, 188), **k): x = unit(np.cross([0, 1., .01], n)); add('bolt', mat, dome(o, n, x, np.cross(n, x), (r * .6, r, r), 1.5, 2, 7, r * .3), W, rigid=True, tone=tone, size=.5, **k)

# ------------------------------------------------------------------ cloth: a black shirt, the short jacket over it, sleeves, trousers, socks
add('shirt', 'cloth', T.skin([.19, .165, .14, .11, .085, .06], 30, fold=lambda P, a: (creases(P, 13, 1.2, 3) - .4) * .006), trunkW, tone=(44, 42, 47), sharp=80, size=.6)
add('seat', 'camo', T.skin([.085, .06, .035, .01, -.015, -.035], 30, off=.004, fold=lambda P, a: (creases(P, 14, 2, 5) - .4) * .008), trunkW, sharp=80, size=.7)
hemj = lambda U, V, a, y: (a, np.where(V < .5, y, y + (.030 * np.abs(((a - F_) / .62) % 2 - 1) - .012) * (V - .5) * 2))
add('jacket', 'cloth', T.patch(.345, .158, F_ - .03, F_ - 2 * pi + .03, .010, .005, 12, 46, shape=hemj), trunkW, tone=JACK, sharp=60, size=.85); add('zip', 'metal', T.strap(.345, .165, F_, F_, .009, .0105, .003, 16), trunkW, tone=(70, 72, 78), size=.5)
add('hemband', 'cloth', T.patch(.196, .158, F_ - .10, F_ - 2 * pi + .10, .0125, .004, 5, 46, shape=hemj), trunkW, tone=(44, 54, 78), sharp=60, size=.6)
add('sleeve', 'cloth', A_.skin(np.r_[.345, .335, np.arange(.318, .012, -.0165), .004], 20, off=.002, fold=lambda P, a: (creases(P, 14, 2.4, 7) - .4) * .010 * sm(.34, .30, P[..., 1]) * sm(.02, .06, P[..., 1])), armW, mirror=True, tone=TEAL, sharp=80, size=.85)
def zig(P, a): y = P[..., 1]; z = np.abs(((y + .012 * np.sin(a * 2 + 1)) / .030) % 1 * 2 - 1) - .5; return (creases(P, 11, 2.0, 11) - .42) * .014 + z * .010 * sm(-.13, -.21, y) * sm(-.292, -.27, y)
add('leg', 'camo', G.skin([.045, .025, 0, -.025, -.05, -.075, -.1, -.125, -.15, -.168, -.184, -.199, -.214, -.229, -.244, -.258, -.271, -.282, -.291, -.298], 28, off=np.r_[np.zeros(19), -.004], fold=zig), legW, mirror=True, sharp=60, size=1.15)
add('sock', 'cloth', K_.skin([-.27, -.285, -.30, -.32, -.34, -.36, -.38, -.395], 20, off=.001, fold=lambda P, a: (creases(P, 26, 2.6, 13) - .4) * .005), legW, mirror=True, tone=(92, 90, 52), sharp=80, size=.6)
add('gather', 'web', G.strap(-.292, -.292, 0, 2 * pi, .010, .003, .003, 24), legW, mirror=True, tone=NAVY, size=.5)

# ------------------------------------------------------------------ the vest: short, open in front, cut out under the arms
side = lambda a: np.maximum(0, np.cos(a) ** 2 - .30) / .70
def vest(U, V, a, y): top = .320 - .088 * side(a) ** .7; low = .176 + .010 * np.cos(a * 2) + .004 * np.sin(a * 5); return a, top + (low - top) * V
add('vest', 'web', T.patch(.32, .176, F_ - .30, F_ - 2 * pi + .30, .024, .011, 12, 50, shape=vest), trunkW, tone=OLIVE, sharp=55, size=1.15, look=dict(seams=1))
for s in (-1, 1):
    q = np.linspace(0, 1, 16); y = .296 + .064 * np.sin(q * pi); x = .182 - .190 * q; P = np.stack([x, y, s * (.071 + .006 * np.sin(q * pi))], -1); add('shoulder', 'web', ribbon(P, np.stack([np.cos(q * pi), np.sin(q * pi) + .15, 0 * q], -1), .050, .009, side=V3(0, 0, 1)), trunkW, tone=OLIVE, size=.8)
    add('edge', 'web', T.strap(.316, .182, F_ + s * .315, F_ + s * .315, .008, .0245, .0025, 14), trunkW, tone=(58, 62, 34), size=.5)
    # the white straps that hang out below it, each through a buckle
    o, x, u, n = T.seat(.186, F_ + s * .52, .024, .3); add('tab', 'web', ribbon([o + u * .012, o, o - u * .030 + n * .002, o - u * .058 + n * .001, o - u * .072], n, .019, .003, side=x), trunkW, tone=(216, 210, 192), size=.9); add('tabbuckle', 'metal', place(box(.027, .013, .006, .002), o - u * .002 + n * .003, x, u, n), trunkW, rigid=True, tone=(86, 88, 56), size=.7); add('tabend', 'web', place(box(.020, .007, .005, .001), o - u * .070 + n * .001, x, u, n), trunkW, rigid=True, tone=(150, 146, 132), size=.5)
    for k in range(3): o, x, u, n = T.seat(.232 - k * .020, F_ + s * 1.52, .026, .2); add('sidetab', 'web', place(box(.030, .012, .006, .002), o, x, u, n), trunkW, rigid=True, tone=BLACK, size=.5)
def bag(y, a, off, w, h, d, tone=OLIVE, tw=0.):
    o, x, u, n = T.seat(y, a, off, .5); g = place(pouch(w, h, d), o + n * d * .5, x, u, n); add('pocket', 'web', g, trunkW, rigid=True, tone=tone, size=1.15, look=dict(seams=1)); add('pocketstrap', 'web', place(box(w * .22, h * .40, .003, .001), o + n * d * 1.10 + u * h * .16, x, u, n), trunkW, rigid=True, tone=[v * .7 for v in tone], size=.6); add('pockettab', 'polymer', place(slab([(-w * .24, .006), (w * .24, .006), (w * .17, -.007), (-w * .17, -.007)], .004, .001), o + n * d * 1.09 + u * h * .07, x, u, n), trunkW, rigid=True, tone=BLACK, size=.7); return o, x, u, n
bag(.226, F_ - .98, .022, .030, .074, .024); bag(.230, F_ - .58, .024, .033, .078, .026)                       # his right: two long ones
o, x, u, n = bag(.226, F_ + .68, .024, .054, .078, .027); add('triangle', 'paintred', place(slab([(-.004, -.003), (.004, -.003), (0, .004)], .001, .0003), o + n * .0285 - u * .030, x, u, n), trunkW, rigid=True, size=.6)
# the radio on his left breast, its aerial up past the shoulder
o, x, u, n = T.seat(.290, F_ + .62, .030, .5); y = unit(u + x * .42); x = np.cross(y, n); R = lambda g, m='polymer', t_=(44, 44, 48), s=.9: add('radio', m, g, trunkW, rigid=True, tone=t_, size=s)
R(place(box(.030, .060, .020, .003), o + n * .008, x, y, n)); R(place(box(.034, .022, .024, .003), o + n * .008 - y * .018, x, y, n), t_=(60, 60, 64)); R(place(slab([(-.010, -.006), (.010, -.006), (.010, .006), (-.010, .001)], .002, .0005), o + n * .0185 + y * .008, x, y, n), 'paintred', None, .9); R(place(box(.012, .016, .012, .002), o + n * .008 + y * .036 + x * .006, x, y, n), t_=(30, 30, 33), s=.6)
a0 = o + n * .008 + y * .036 - x * .007; a1 = a0 + y * .088 + V3(-.022, .0, 0); add('aerial', 'polymer', rod(a0, a1, [(0, .0052), (.10, .0052), (.12, .0036), (.97, .0030), (1, .0026)], 8), trunkW, tone=(40, 40, 44), size=.5); d = unit(a1 - a0); add('aerialtip', 'paintred', rod(a1 - d * .002, a1 + d * .017, [(0, .0046), (.75, .0044), (1, .0024)], 8), trunkW, rigid=True, size=.8)
# yellow rings at the shoulders
for s in (-1, 1):
    c = V3(.070, .366, s * .088); t_ = np.linspace(0, 2 * pi, 17); P = c + np.stack([np.sign(np.cos(t_)) * np.abs(np.cos(t_)) ** .6 * .017, np.sign(np.sin(t_)) * np.abs(np.sin(t_)) ** .6 * .011, s * np.sin(t_) * .006], -1)
    for off in (0, 1): add('ring', 'yellow', ribbon(P + [0, 0, s * .004 * off], unit(P - c), .007, .0045), trunkW, size=.8)
    add('ringbase', 'web', place(box(.022, .013, .016, .003), c - [0, .012, 0], V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1)), trunkW, rigid=True, tone=BLACK, size=.6)

# ------------------------------------------------------------------ round the neck: a scarf up to the mask, the collar, the hood lying behind
NK = Tube([.405, .385, .365, .345, .325, .305], [.100, .100, .098, .094, .090, .088], 0, [.050, .058, .064, .074, .082, .078], [.046, .050, .054, .058, .062, .066], [.044, .050, .056, .066, .078, .086], [.044, .050, .056, .066, .078, .086]); nkW = lambda P: bones(len(P), (3, 1 - .7 * sm(.33, .385, P[:, 1])), (4, .7 * sm(.33, .385, P[:, 1])))
add('scarf', 'cloth', NK.skin(np.linspace(.402, .306, 13), 34, off=np.r_[-.012, np.full(12, .002)], fold=lambda P, a: (creases(P + [0, .4 * .1 * 0, 0], 15, 2.6, 23) - .4) * .016 + .004 * np.sin(P[..., 1] * 210 + 2 * np.sin(a))), nkW, tone=(70, 86, 96), sharp=85, size=.9)
def collar():
    K = 40; a = np.linspace(F_ - .52, F_ - 2 * pi + .52, K); fr, bk = np.clip(np.sin(a), 0, 1), np.clip(-np.sin(a), 0, 1); rows = []
    for v in np.linspace(0, 1, 13):                                     # up on the inside, over, and down on the outside
        w = .064 + .010 * bk + I(v, [0, .35, .5, .7, 1], [.0, .012, .020, .034, .040]) * (1 + .7 * bk + .15 * fr); y = .322 + I(v, [0, .35, .5, .65, 1], [0, .046, .052, .046, .004]) * (1 + .25 * bk - .10 * fr) - .030 * bk * sm(.6, 1, v) - .024 * fr ** 2 * (1 - v * .4); r = np.array([.92, 1.12]); rows.append(np.stack([.086 + np.sin(a) * w * r[0] * (1 + .30 * fr), y, np.cos(a) * w * r[1]], -1))
    P = np.array(rows); P = P + (creases(P, 18, 1.5, 29)[..., None] - .4) * .006 * unit(P - P.mean((0, 1))); return grid(P, flip=None)
add('collar', 'collar', collar(), nkW, sharp=80, size=1.0)

# ------------------------------------------------------------------ the pack: flat, a yellow lid, a roll under it, two bottles
PK = lambda part, mat, g, s=.9, **k: add(part, mat, g, one(3), size=s, **k); bx = lambda w, h, d, y, x, z=0., c=.005: place(box(w, h, d, c), V3(x, y, z), V3(0, 0, -1), V3(0, 1, 0), V3(-1, 0, 0))
PK('pack', 'shell', bx(.118, .118, .040, .222, -.034, c=.010), tone=SLATE); PK('packlid', 'yellow', bx(.122, .020, .044, .284, -.034, c=.006)); PK('packplate', 'shell', bx(.086, .060, .010, .214, -.056, c=.004), tone=(74, 70, 84), look=dict(mark=(V3(-.061, .214, 0), V3(0, 0, -1), V3(0, 1, 0))), s=1.3)
for z in (-.049, .049):
    for y in (.176, .264): bolt(V3(-.054, y, z), V3(-1, 0, 0), .0036, one(3))
    PK('packstrap', 'web', bx(.014, .104, .046, .222, -.036, z * .88, .002), tone=BLACK, s=.5); PK('bottle', 'steel', rod((-.036, .166, z * 1.48), (-.036, .270, z * 1.48), [(0, .010), (.05, .0145), (.78, .0145), (.88, .008), (.90, .006), (1, .006)], 14), s=.8); PK('bottletop', 'yellow', rod((-.036, .262, z * 1.48), (-.036, .276, z * 1.48), [(0, .0078), (1, .0078)], 10), s=.5); PK('bottleband', 'web', rod((-.036, .205, z * 1.48), (-.036, .216, z * 1.48), [(0, .0156), (1, .0156)], 14), tone=BLACK, s=.5)
g = rod((-.030, .140, -.072), (-.030, .140, .072), [(0, .019), (.02, .022), (.98, .022), (1, .019)], 16); PK('roll', 'cloth', g, tone=OLIVE, s=.7); [PK('rollstrap', 'web', rod((-.030, .140, z - .006), (-.030, .140, z + .006), [(0, .0234), (1, .0234)], 16), tone=(206, 198, 176), s=.5) for z in (-.040, .040)]

# ------------------------------------------------------------------ arms: steel over the elbow and the forearm, a yellow band, the plate on his left shoulder
def guard(U, V, a, y): c = (U - .5) * 2; top = .176 - .040 * np.abs(c) ** 1.4; low = .050 + .018 * np.abs(c) ** 2; return a * 1. + 0 * y, top + (low - top) * V
add('guard', 'steel', A_.patch(.176, .05, 1.15, -1.25, .0085, .006, 13, 16, shape=guard, lift=lambda U, V: .0045 * np.exp(-((U - .5) / .10) ** 2) + .006 * np.exp(-((V - .25) / .13) ** 2)), lambda P: bones(len(P), (20, .9 * sm(.135, .165, P[:, 1])), (21, 1 - .9 * sm(.135, .165, P[:, 1]))), mirror=True, size=1.25, sharp=34)
def cap_(U, V, a, y): c = (U - .5) * 2; top = .222 - .012 * np.abs(c); low = .188 + .016 * np.abs(c) ** 1.5; return a, top + (low - top) * V
add('armcap', 'steel', A_.patch(.222, .188, 1.0, -1.0, .0075, .005, 6, 14, shape=cap_), lambda P: bones(len(P), (20, np.ones(len(P)))), mirror=True, size=1.1, sharp=34)
for y, t_ in ((.160, BLACK), (.078, BLACK)): add('armstrap', 'web', A_.strap(y, y, 1.0, 2 * pi - 1.1, .010, .004, .0026, 16), armW, mirror=True, tone=t_, size=.5)
add('band', 'yellow', A_.patch(.040, .020, 0, 2 * pi, .0095, .006, 4, 24), one(21), mirror=True, size=1.0, sharp=40); add('bandclip', 'metal', place(box(.012, .022, .006, .002), *A_.seat(.030, .5, .011)), one(21), rigid=True, mirror=True, tone=(70, 62, 52), size=.6)
pad = lambda P: bones(len(P), (19, np.full(len(P), .22)), (20, np.full(len(P), .78)))
def plate_sh(U, V, a, y): c = (U - .5) * 2; k = .62 + .38 * sm(0, .42, V); top = .332 - .010 * np.abs(c) ** 2; low = .208 + .014 * np.abs(c) ** 3; return a * k + .0 * y, top + (low - top) * V
left('padplate', 'yellow', A_.patch(.332, .208, 1.22, -1.22, .021, .008, 14, 18, shape=plate_sh, lift=lambda U, V: .006 * sm(0, .5, V) + .003 * np.exp(-((V - .72) / .2) ** 2)), pad, size=1.7, sharp=34, look=dict(word=1))
o, x, u, n = A_.seat(.312, 0, .0235, .25); left('padclip', 'web', place(box(.016, .040, .007, .002), o, x, u, n), pad, rigid=True, tone=(70, 72, 78), size=.6)
for a in (-.42, .42): o, x, u, n = A_.seat(.296, a, .0225); left('padbolt', 'metal', dome(o, n, x, u, (.003, .0052, .0036), 1.5, 3, 10, .001), pad, rigid=True, tone=(150, 158, 96), size=.6)
def cap2(U, V, a, y): c = (U - .5) * 2; top = .326 - .012 * np.abs(c); low = .246 + .010 * np.abs(c); return a, top + (low - top) * V
add('padR', 'web', A_.patch(.326, .246, 1.2, -1.2, .012, .007, 8, 16, shape=cap2), pad, tone=NAVY, size=.7, sharp=60)

# ------------------------------------------------------------------ belt, and boxes with yellow lids
add('belt', 'web', T.patch(.088, .066, -.5 * pi, 1.5 * pi, .012, .005, 3, 46), trunkW, tone=BLACK, size=.7); add('beltbuckle', 'polymer', place(box(.040, .024, .009, .003), *T.seat(.077, F_, .016, .3)), trunkW, rigid=True, tone=(62, 60, 66), size=.9); add('beltbuckle2', 'polymer', place(box(.016, .018, .012, .002), *T.seat(.077, F_, .018, .3)), trunkW, rigid=True, tone=(36, 35, 40), size=.7)
def case(q, W, w, h, d, **k):
    o, x, u, n = q; P = lambda g, a=0., b=0., c=0.: place(g, o + x * a + u * b + n * (c + d / 2), x, u, n); add('case', 'shell', P(box(w, h, d, .006)), W, rigid=True, tone=SLATE, size=1.1, **k); add('caseface', 'shell', P(box(w * .90, h * .82, .006, .002), 0, -h * .03, d / 2), W, rigid=True, tone=(68, 63, 76), size=1.1, **k); add('caselid', 'yellow', P(box(w * 1.05, h * .15, d * 1.10, .004), 0, h * .46), W, rigid=True, size=1.0, **k); add('caseband', 'metal', P(box(w * 1.03, h * .07, d * 1.05, .0015), 0, h * .33), W, rigid=True, tone=(120, 118, 112), size=.5, **k)
    for a in (-1, 1):
        for b in (-1, 1): bolt(o + x * a * w * .36 + u * (b * h * .31 - h * .03) + n * (d + .0028), n, .0032, W, tone=(222, 220, 212), **k)
case(T.seat(.032, F_ - 1.02, .018, .2), trunkW, .064, .062, .034); case(T.seat(.034, F_ + .66, .018, .2), trunkW, .068, .060, .026)
legR = lambda P: bones(len(P), (36, np.ones(len(P)))); case(G.seat(-.090, .42, -.002, .2), legR, .062, .090, .036)
add('dropstrap', 'web', G.strap(-.066, -.070, 0, 2 * pi, .014, .004, .003, 26), legW, tone=BLACK, size=.5); add('dropstrap', 'web', G.strap(-.118, -.120, 0, 2 * pi, .012, .004, .003, 26), legW, tone=BLACK, size=.5); o, x, u, n = G.seat(-.012, .44, .008, .2); add('drop', 'web', place(box(.024, .080, .006, .002), o, x, u, n), legW, tone=BLACK, size=.5)
o, x, u, n = T.seat(.084, F_ - .74, .026, .3); add('meter', 'polymer', place(box(.030, .050, .024, .006), o + u * .012, x, u, n), trunkW, rigid=True, tone=NAVY, size=.9); add('meterface', 'yellow', place(slab([(-.013, -.022), (.013, -.022), (.013, .010), (.006, .018), (-.006, .018), (-.013, .010)], .005, .0015), o + u * .008 + n * .011, x, u, n), trunkW, rigid=True, size=1.0)
case(T.seat(.040, B_ - .55, .016, .2), trunkW, .052, .050, .026); o, x, u, n = T.seat(.046, B_ + .45, .016, .2); add('coil', 'web', rod(o - x * .016 + n * .012, o + x * .016 + n * .012, [(0, .020), (.1, .024), (.9, .024), (1, .020)], 16), trunkW, rigid=True, tone=(120, 104, 70), size=.8)
# the holster on his left hip: dark, a yellow rim, a short grip standing out of it
o, x, u, n = G.seat(.000, .22, .020, .2); y = unit(u + x * .10); x = np.cross(y, n); HO = lambda m, g, a=0., b=0., c=0., t_=None, s=.9: left('holster', m, place(g, o + x * a + y * b + n * c, x, y, n), legR, rigid=True, tone=t_, size=s)
HO('shell', slab([(-.032, .034), (.026, .046), (.028, .0), (.018, -.066), (-.006, -.074), (-.022, -.05), (-.032, 0)], .026, .005), t_=SLATE, s=1.1); HO('yellow', slab([(-.035, .038), (.029, .051), (.030, .040), (-.035, .027)], .031, .003), c=-.002)
HO('gun', slab([(-.020, .060), (.014, .064), (.016, .040), (-.020, .034)], .016, .003), c=.005, t_=(92, 94, 98)); HO('polymer', slab([(-.014, .058), (.004, .062), (-.012, .086), (-.026, .108), (-.044, .104), (-.040, .090), (-.026, .074)], .017, .004), c=.0045, t_=(44, 42, 46)); HO('metal', box(.012, .018, .020, .003), .012, .066, .013, (150, 150, 152), .6)
add('holsterstrap', 'web', dict(G.strap(-.046, -.048, 0, 2 * pi, .012, .004, .003, 26)), legW, mirror=True, tone=BLACK, size=.5)

# ------------------------------------------------------------------ knees and shins
kx, ky, kz = G.at(-.226, F_, 0) + [0, 0, .006]; c = V3(kx - .020, ky, kz); ax = unit(V3(1, .04, .10)); e1 = unit(np.cross(V3(0, 1, 0), ax)); e2 = np.cross(ax, e1)
add('knee', 'steel', dome(c, ax, e1, e2, (.040, .050, .050), lambda q: 1.34 + .10 * np.maximum(0, np.sin(q)) ** 2, 8, 24, .006, border=.0025, power=3.6, ridge=lambda x, y: .010 * np.maximum(0, 1 - np.abs(x) / .5) - .004 * sm(.1, .6, -y)), lambda P: bones(len(P), (36, np.full(len(P), .55)), (37, np.full(len(P), .45))), mirror=True, size=1.25, sharp=34)
def shin(U, V, a, y): c = (U - .5) * 2; top = -.262 - .022 * (1 - np.abs(c) ** 1.3); low = -.418 + .012 * np.abs(c); return a * (1 - .18 * V), top + (low - top) * V
add('shin', 'steel', K_.patch(-.262, -.418, F_ + 1.35, F_ - 1.35, .012, .006, 13, 16, shape=shin, lift=lambda U, V: .008 * np.exp(-((U - .5) / .13) ** 2) + .010 * sm(.25, 0, V)), one(37), mirror=True, size=1.25, sharp=34)
for y in (-.300, -.386): add('shinstrap', 'web', K_.strap(y, y, F_ + 1.2, F_ + 2 * pi - 1.2, .011, .004, .003, 16), legW, mirror=True, tone=(60, 58, 62), size=.5); add('shinbuckle', 'metal', place(box(.013, .016, .006, .002), *K_.seat(y, 0.05, .0075)), legW, mirror=True, rigid=True, tone=(54, 54, 58), size=.6)

# ------------------------------------------------------------------ boots: a dark bootee in a steel shell, on a heel and a fore part with claws
yaw = .15; fw = V3(math.cos(yaw), 0, math.sin(yaw)); sd = V3(-math.sin(yaw), 0, math.cos(yaw)); heel = V3(.050, 0, .100)
add('shaft', 'cloth', K_.skin([-.388, -.392, -.402, -.416, -.430, -.444, -.456], 20, off=np.array([-.004, .004, .005, .004, .004, .004, .004]), fold=lambda P, a: (creases(P, 22, 3, 41) - .4) * .006), footW, mirror=True, tone=(48, 45, 54), sharp=80, size=.7)
t = np.r_[0, np.linspace(0, 1, 15), 1]; ln = .166; half = I(t, [0, .05, .25, .5, .72, .88, .97, 1], [.016, .029, .034, .034, .040, .038, .030, .018]); top = I(t, [0, .05, .25, .42, .55, .70, .85, .95, 1], [.036, .050, .060, .062, .050, .038, .032, .026, .016]); end = np.ones(len(t)); end[[0, -1]] = .05; an = np.linspace(-.10 * pi, 1.10 * pi, 19); Q = np.zeros((len(t), 19, 3))
for i in range(len(t)): c_, s_ = np.cos(an), np.sin(an); y = np.sign(s_) * np.abs(s_) ** .72 * top[i]; Q[i] = heel + fw * (t[i] * ln) + sd * (c_ * half[i] * end[i])[:, None] * np.where(s_[:, None] > 0, 1 - .28 * s_[:, None] ** 2, 1) + np.c_[0 * c_, -.474 + np.maximum(y, -.004) * (end[i] if t[i] in (0, 1) else 1), 0 * c_]
add('foot', 'cloth', grid(Q), footW, mirror=True, tone=(48, 45, 54), sharp=70, size=.6); f0 = lambda u, a: np.stack([map_coordinates(Q[..., k], [1 + np.atleast_1d(u) * 14, (np.atleast_1d(a) + .10 * pi) / (1.20 * pi) * 18], order=1) for k in range(3)], -1)
def shell(u0, u1, a0, a1, off, n=10, m=17, lift=None, cut=None):
    v2, w2 = np.r_[0, 0, np.linspace(0, 1, n), 1, 1], np.r_[0, 0, np.linspace(0, 1, m), 1, 1]; rows, ed = [], []
    for i, v in enumerate(v2):
        uu = u0 + (u1 - u0) * v * np.ones(len(w2)); aa = a0 + (a1 - a0) * w2
        if cut is not None: uu = uu + cut(w2) * (1 - v)
        P = f0(uu, aa); c = f0(uu, np.full(len(w2), pi / 2)) * [1, 0, 1] + [0, -.474, 0]; d = unit(P - c + fw * .25 * v * .04); edge = (i in (0, n + 3)) | np.isin(np.arange(len(w2)), (0, len(w2) - 1)); o = np.where(edge, off - .006, off) + (0 if lift is None else lift(v, w2)); rows.append(P + d * o[:, None]); ed.append(np.where(edge, 0., ((i in (1, n + 2)) | np.isin(np.arange(len(w2)), (1, len(w2) - 2))).astype(float)))
    return grid(np.array(rows), edge=np.array(ed))
add('toeshell', 'steel', shell(.40, .985, .02 * pi, .98 * pi, .0065, lift=lambda v, w: .005 * np.exp(-((w - .5) / .12) ** 2) * (1 - v * .5) + .004 * (1 - v), cut=lambda w: -.18 * np.exp(-((w - .5) / .18) ** 2)), footW, mirror=True, size=1.3, sharp=34)
add('heelshell', 'steel', shell(.0, .16, .0, pi, .0070, 5, 15), footW, mirror=True, size=1.0, sharp=34)
add('anklestrap', 'web', ribbon([f0(.34, a)[0] + [0, .004 * math.sin(a) + .002, 0] + sd * .004 * math.cos(a) for a in np.linspace(.02 * pi, .98 * pi, 11)], [[0, .3 + math.sin(a), 0] + sd * math.cos(a) for a in np.linspace(.02 * pi, .98 * pi, 11)], .016, .003), footW, mirror=True, tone=(70, 66, 76), size=.5)
def sole(u0, u1, w, y0, y1, mat, n=10, **k): a = np.linspace(u0, u1, n); h = I(a, [0, .04, .25, .5, .72, .88, .97, 1], [.018, .031, .035, .034, .042, .040, .031, .016]) + w; x_ = a * (ln + .010) - .005; o_ = np.r_[np.c_[x_, h], np.c_[x_[::-1], -h[::-1]]]; add('sole', mat, place(slab(o_, y1 - y0, .002), heel + [0, y0, 0], fw, sd, V3(0, 1, 0)), footW, mirror=True, sharp=30, **k)
sole(0, 1, .0, -.486, -.474, 'sole', 18, size=.6, tone=(188, 184, 170)); sole(.0, .24, .003, -.5, -.485, 'sole', 8, size=.6, tone=(150, 148, 142)); sole(.50, .96, -.003, -.498, -.485, 'sole', 10, size=.5, tone=(70, 68, 70))
W_f = lambda P: bones(len(P), (38, 1 - sm(.15, .18, P[:, 0])), (39, sm(.15, .18, P[:, 0])))
for k, a in enumerate(np.linspace(-.95, .95, 4)):                     # claws round the toe, each with a red rubber tip
    d = unit(fw * math.cos(a) * 1.0 + sd * math.sin(a)); b = heel + fw * (ln * (.80 + .17 * math.cos(a) ** .6 if abs(a) < pi / 2 else .8)) + sd * (.040 * math.sin(a)) + [0, -.4865, 0]; c2 = unit(np.cross(V3(0, 1, 0), d)); add('claw', 'steel', place(box(.0262, .0245, .040, .007), b - d * .003, c2, unit(V3(0, 1, 0) + d * .25), unit(d - V3(0, .25, 0))), W_f, mirror=True, rigid=True, size=.9, sharp=50); add('clawtip', 'paintred', place(box(.0165, .0085, .016, .003), b + d * .0115 - [0, .0088, 0], c2, unit(V3(0, 1, 0) + d * .35), unit(d - V3(0, .35, 0))), W_f, mirror=True, rigid=True, size=.8, sharp=50)
add('heeltip', 'paintred', place(box(.030, .010, .014, .004), heel + fw * .008 + [0, -.494, 0], sd, V3(0, 1, 0), fw), W_f, mirror=True, rigid=True, size=.7)
p = K_.seat(-.420, B_, .004); t_ = np.linspace(0, pi, 9); add('pullloop', 'web', ribbon([p[0] + p[2] * (.014 * math.cos(a)) + p[3] * (.012 * math.sin(a)) for a in t_], [p[2] * math.cos(a) + p[3] * math.sin(a) for a in t_], .008, .003), footW, mirror=True, tone=BLACK, size=.5)

# ------------------------------------------------------------------ the head: a dark mask, a steel cap drawn down to the nose, lenses, a respirator, yellow covers over the ears
HD = one(5); hy = [.5145, .5130, .507, .495, .476, .452, .428, .405, .385, .368, .358]
HT = Tube(hy, [.088, .088, .088, .088, .089, .091, .093, .096, .099, .100, .100], 0, [.0005, .014, .032, .050, .064, .072, .074, .072, .066, .052, .040], [.0005, .016, .036, .054, .067, .072, .069, .060, .050, .044, .040], [.0005, .013, .029, .044, .054, .0585, .0575, .053, .047, .040, .034], [.0005, .013, .029, .044, .054, .0585, .0575, .053, .047, .040, .034], e=.95)
add('mask', 'polymer', HT.skin([.505, .49, .47, .45, .43, .41, .39, .372, .360, .358], 36, off=np.r_[np.zeros(9), -.02]), HD, tone=(38, 36, 50), sharp=70, size=.9)
def skull(U, V, a, y): d = np.abs(a - F_); low = I(d, [0, .16, .30, .62, .95, 1.35, 2.1, pi], [.4130, .4150, .4315, .4400, .4330, .4520, .4480, .4400]); return a, .5145 + (low - .5145) * V ** 1.15
add('skull', 'steel', HT.patch(.5145, .44, F_ + pi, F_ - pi, .0075, .006, 15, 41, shape=skull, lift=lambda U, V: .0045 * np.exp(-((U - .5) / .020) ** 2) * sm(0, .3, V) + .0035 * sm(.80, .86, V) * (np.abs(U - .5) < .16)), HD, size=2.0, sharp=32, look=dict(emblem=1))
add('ridge', 'steel', HT.patch(.5135, .470, B_ + .26, B_ - .26, .0115, .006, 8, 6), HD, size=1.0, sharp=34)
for s in (-1, 1):
    lens = lambda U, V, a, y, s=s: (a, .4395 - .0035 * (1 - U if s > 0 else U) * 0 + (V * -.0165) * (1 - .55 * (U if s > 0 else 1 - U) * 0) + .0015 * np.abs(a - F_)); add('lens', 'lens', HT.patch(.4395, .423, F_ + s * .28 + .0, F_ + s * .92, .0050, .004, 4, 9, shape=lens), HD, size=1.1, sharp=50); add('lid', 'polymer', HT.patch(.4235, .4145, F_ + s * .24, F_ + s * 1.00, .0080, .006, 3, 9), HD, tone=(44, 42, 56), size=.7, sharp=40)
    add('cheek', 'steel', HT.patch(.413, .386, F_ + s * .40, F_ + s * .82, .0085, .006, 5, 6, shape=lambda U, V, a, y: (a, y + .006 * np.sin(U * 9) * V)), HD, size=1.0, sharp=34)
    # a filter on each side of the mouth
    o, x, u, n = HT.seat(.386, F_ + s * .86, .002, .4); d = unit(n * [1, 1, 1] + [.25, -.22, s * .10]); q0 = o; R2 = lambda a, b, pr, m, t_=None, sz=.9: add('filter', m, rod(q0 + d * a, q0 + d * b, pr, 20), HD, rigid=True, tone=t_, size=sz, sharp=40); R2(0, .012, [(0, .0125), (1, .0125)], 'polymer', (40, 40, 44)); R2(.010, .019, [(0, .0165), (.12, .0178), (.88, .0178), (1, .0165)], 'yellow'); R2(.018, .036, [(0, .0160), (.3, .0160), (.34, .0148), (.60, .0148), (.64, .0160), (.94, .0160), (1, .0150)], 'polymer', (52, 52, 58))
    x2 = unit(np.cross(V3(0, 1, 0), d)); y2 = np.cross(d, x2); add('filterface', 'chev', place(box(.021, .021, .0016, .0006), q0 + d * .0365, x2, y2, d), HD, rigid=True, size=1.6)
c = HT.at(.392, F_, 0.); d = unit(V3(1, -.16, 0)); R3 = lambda a, b, pr, m, t_=None, sz=.9: add('snout', m, rod(c + d * a, c + d * b, pr, 22), HD, tone=t_, size=sz, sharp=40)
R3(-.006, .012, [(0, .024), (.7, .0215), (1, .0195)], 'polymer', (46, 46, 54)); R3(.010, .016, [(0, .0200), (.15, .0212), (.85, .0212), (1, .0200)], 'yellow'); R3(.014, .026, [(0, .0172), (.9, .0172), (1, .0160)], 'metal', (122, 122, 128)); R3(.0255, .0265, [(0, .0135), (1, .0135)], 'void', None, .3)
for k in range(-1, 2): add('grille', 'metal', place(box(.0022, .024 - abs(k) * .004, .002, .0006), c + d * .0272 + V3(0, 0, k * .0062), V3(0, 0, -1), unit(V3(.16, 1, 0)), d), HD, rigid=True, tone=(90, 90, 96), size=.5)
add('chin', 'polymer', HT.patch(.380, .359, F_ + .95, F_ - .95, .0070, .006, 4, 12), HD, tone=(54, 52, 64), size=.8, sharp=40)
# the ear: a round base, the yellow cover swept back and up over it, a knob
e_ = V3(.074, .440, .0600); zx, zy, zz = V3(1, 0, 0), unit(V3(0, 1, -.10)), unit(V3(0, .10, 1)); E_ = lambda part, mat, g, o=(0, 0, 0), **k: add(part, mat, place(g, e_ + zx * o[0] + zy * o[1] + zz * o[2], zx, zy, zz), HD, rigid=True, mirror=True, **k)
add('earbase', 'polymer', rod(e_ - zz * .006, e_ + zz * .010, [(0, .0265), (.8, .0265), (1, .0240)], 22), HD, rigid=True, mirror=True, tone=(36, 35, 42), size=.7, sharp=40)
th = np.linspace(0, 2 * pi, 27)[:-1]; E_('earcover', 'yellow', slab(np.c_[.021 * np.cos(th) - .006 * (np.cos(th) < -.2), .030 * np.sin(th) + .006 * (np.sin(th) < -.3)], .010, .003), (-.004, -.002, .008), size=1.3, sharp=34)
E_('earfin', 'yellow', slab([(-.006, .016), (-.020, .044), (-.040, .050), (-.046, .030), (-.040, .004), (-.024, -.012), (-.010, -.012)], .008, .0025), (-.010, .0, .002), size=1.2, sharp=34)
E_('earscrew', 'metal', rod((0, 0, 0), (0, 0, .004), [(0, .0052), (1, .0046)], 10), (-.002, .012, .017), tone=(60, 56, 50), size=.5); E_('earslot', 'polymer', box(.004, .018, .003, .001), (-.004, -.008, .018), tone=(40, 38, 42), size=.5)
q = e_ * [1, 1, -1] + [-.008, .030, -.004]; add('stub', 'polymer', rod(q, q + [-.016, .046, -.002], [(0, .0058), (.35, .0058), (.37, .0034), (1, .0026)], 8), HD, tone=(44, 44, 48), size=.5)
for s in (-1, 1):
    for dy, a in ((.486, 1.0), (.462, 1.25), (.486, 2.2)): o, x, u, n = HT.seat(dy, F_ + s * a, .0078); bolt(o, n, .0024, HD, tone=(110, 110, 112))

# ------------------------------------------------------------------ what it is made of
def text(w_, size=180):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',): f_ = ImageFont.truetype(f, size) if os.path.exists(f) else ImageFont.load_default(size)
    im = Image.new('L', (1024, 512), 0); d = ImageDraw.Draw(im); b = d.textbbox((0, 0), w_, font=f_); d.text((512 - (b[0] + b[2]) / 2, 256 - (b[1] + b[3]) / 2), w_, 255, font=f_); d.rectangle((0, 246, 1024, 258), fill=0); return np.asarray(im).astype(np.float32) / 255      # a stencil: one bridge through the letters
WORD = text('R3', 380)
def look_up(im, x, y, s): return map_coordinates(im, [im.shape[0] / 2 - y / s, im.shape[1] / 2 + x / s], order=1, mode='constant')
def poly(pts, x, y):
    p = np.array(pts, float); d = np.full(len(x), 1e9); ins = np.zeros(len(x), bool)
    for a, b in zip(p, np.roll(p, -1, 0)):
        e = b - a; t_ = np.clip(((x - a[0]) * e[0] + (y - a[1]) * e[1]) / (e @ e), 0, 1); d = np.minimum(d, np.hypot(x - a[0] - t_ * e[0], y - a[1] - t_ * e[1])); c_ = (a[1] > y) != (b[1] > y); ins ^= c_ & (x < (b[0] - a[0]) * (y - a[1]) / np.where(b[1] == a[1], 1, b[1] - a[1]) + a[0])
    return np.where(ins, -d, d)
def scratch(P, k=1.): return sm(.970, .99, 1 - np.abs(noise(P * [1, .3, 1], 130, 12) * 2 - 1)) * sm(.52, .7, fbm(P, 22, 15)) * k
def steel_(q):
    """Bare plate, polished by wear: dark where hands and weather leave it, bright on every edge, thin scratches, a little brown in the corners."""
    P, e, ao = q['P'], q['e'], q['ao']; n, n2 = fbm(P, 11, 201), fbm(P, 60, 202); br = noise(P * [1, .06, 1], 420, 203); C = np.tile(np.array([164., 167, 172]), (len(P), 1)) * (.70 + .40 * n + .10 * br)[:, None]; dark = sm(.50, .74, fbm(P, 17, 205)); C = mixc(C, (92, 94, 100), dark * .40); C = mixc(C, (226, 228, 230), sm(.25, .8, e * (.5 + n2)) * .85); s_ = scratch(P); C = mixc(C, (222, 224, 226), s_ * .7); pit = sm(.71, .76, n2); C = mixc(C, (70, 62, 56), pit * .45); C = mixc(C, (84, 72, 60), (1 - ao) * .75); h = -.0002 * s_ - .0003 * pit + .00005 * br
    if 'emblem' in q:
        y, z = P[:, 1], -P[:, 2]; f = P[:, 0] > .12; m = np.full(len(P), 1e9)
        for g in ([(-.021, .487), (-.010, .487), (0, .474), (.010, .487), (.021, .487), (.0085, .467), (.021, .447), (.010, .447), (0, .460), (-.010, .447), (-.021, .447), (-.0085, .467)], [(-.0075, .4975), (0, .4895), (.0075, .4975), (.0045, .5005), (0, .4960), (-.0045, .5005)]): m = np.minimum(m, np.abs(poly(g, z, y)))
        k = sm(.0013, .0008, m + (n2 - .5) * .0010) * f; C = mixc(C, (206, 74, 22), k * (.95 - .5 * sm(.55, .7, n2))); seam = sm(.0009, .0004, np.abs(np.abs(P[:, 2]) - .0305 - .2 * np.maximum(0, .47 - y))) * f; C = mixc(C, (40, 40, 44), seam * .7); h = h - .0006 * seam
    return C, h, .30 + .16 * dark + .14 * (n2 - .5) - .06 * e, np.full(len(P), .88) - .3 * pit
def yellow_(q):
    P, e, ao = q['P'], q['e'], q['ao']; n, n2 = fbm(P, 16, 211), fbm(P, 75, 212); C = np.tile(np.array(YEL, float), (len(P), 1)) * (.80 + .28 * n)[:, None]; C = mixc(C, (176, 96, 10), sm(.45, .75, fbm(P * [1, .3, 1], 26, 213)) * .45)
    if 'word' in q:
        a = A_.at(.262, 0, .02); y = P[:, 1] - a[1]; x_ = -(P[:, 0] - a[0]); ok = np.abs(P[:, 2]) > .10; C = mixc(C, (232, 228, 214), look_up(WORD, x_, y - .004, .000085) * ok * .95); m = poly([(-.015, -.022), (.015, -.022), (0, -.037)], x_, y); C = mixc(C, (196, 44, 22), sm(.0004, -.0004, m) * ok * .95)
    w_ = n2 + .22 * e * (.2 + n); chip = sm(.66, .68, w_); s_ = scratch(P, .6); bare = np.maximum(chip, s_ * .7); C = mixc(C, (240, 190, 80), np.clip(sm(.58, .66, w_) - chip, 0, 1) * .6); C = mixc(C, (96, 92, 88), bare * .9); C = mixc(C, (96, 62, 26), (1 - ao) * .75); return C, .0004 * (1 - bare), .46 + .18 * (n - .5) - .08 * bare, .05 + .6 * bare
def shell_(q):
    """Hard bags: coated cloth pulled over a case, a fine grain, paler along the edges."""
    P = q['P']; t_ = np.array(q['tone'], float); n, c_ = fbm(P, 20, 221), fbm(P, 90, 222); C = np.tile(t_, (len(P), 1)) * (.74 + .36 * n + .12 * c_)[:, None]; C = mixc(C, t_ * 1.5 + 14, sm(.35, .9, q['e'] * (.5 + c_)) * .6); C = mixc(C, (150, 140, 124), scratch(P, .25)); C = mixc(C, (120, 104, 84), sm(.55, .78, fbm(P, 14, 223)) * .28)
    if 'mark' in q: o, x_, y_ = q['mark']; d = P - o; a, b = d @ x_, d @ y_; m = np.minimum(np.abs(poly([(-.022, -.016), (.022, -.016), (0, .022)], a, b)), np.where((np.abs(a) < .0022) & (((b > -.004) & (b < .010)) | ((b > -.011) & (b < -.007))), 0, 1)); C = mixc(C, YEL, sm(.0022, .0015, m + (c_ - .5) * .002) * .9)
    C = mixc(C, t_ * .3, (1 - q['ao']) * .75); return C, .0005 * noise(P, 520, 224) + .0008 * n, .62 + .12 * (c_ - .5), np.full(len(P), .04)
SEED = np.random.default_rng(7); PTS = SEED.random((7500, 3)) * [.5, .5, .5] + [-.16, -.42, -.25]; TREE = cKDTree(PTS * [1, .8, 1]); HUES = SEED.choice(4, len(PTS), p=[.36, .30, .20, .14])
def camo_(q):
    """Splinters in four greys with a breath of violet, over the folds of heavy cloth."""
    P = q['P']; c_, c2, n = creases(P, 17, 2.0, 231), creases(P, 46, 1.7, 232), fbm(P, 80, 233); w_ = P + (np.stack([noise(P, 55, 240 + k) for k in range(3)], -1) - .5) * .004; C = np.array([(46., 43, 54), (66, 62, 76), (96, 92, 106), (30, 28, 36)])[HUES[TREE.query(w_ * [1, .8, 1])[1]]]; C = C * (.74 + .34 * c_ + .14 * c2 + .12 * n)[:, None]; C = mixc(C, (116, 104, 90), sm(-.12, -.30, P[:, 1]) * .22 * sm(.35, .7, n)); C = mixc(C, (18, 17, 22), (1 - q['ao']) * .6); return C, .0032 * c_ + .0020 * c2, np.full(len(P), .92), np.zeros(len(P))
def collar_(q): L_ = q['lo'][:, 1]; inner = L_ < L_.max() * .46; t_ = np.where(inner[:, None], np.array(NAVY, float), np.array(OLIVE, float)); P = q['P']; c_, n = creases(P, 30, 1.4, 241), fbm(P, 30, 242); C = t_ * (.66 + .30 * n + .30 * c_)[:, None]; C = mixc(C, (54, 58, 32), sm(.0016, .0006, np.abs(L_ - L_.max() * .97)) * .8); C = mixc(C, t_ * .35, (1 - q['ao']) * .7); return C, .0024 * c_ + .0006 * n, np.full(len(P), .92), np.zeros(len(P))
def lens_(q): n = fbm(q['P'], 40, 251); return np.tile(np.array([222., 232, 214]), (len(n), 1)) * (.86 + .2 * n)[:, None], .0 * n, np.full(len(n), .16), np.full(len(n), .1)
def red_(q): n = fbm(q['P'], 60, 261); C = np.tile(np.array([204., 62, 30]), (len(n), 1)) * (.72 + .4 * n)[:, None]; C = mixc(C, (70, 40, 32), (1 - q['ao']) * .6); return C, .0003 * n, np.full(len(n), .62), np.zeros(len(n))
def chev_(q):
    x_, y_ = q['lo'][:, 0], q['lo'][:, 1]; n = fbm(q['P'], 90, 271); C = np.tile(np.array([44., 44, 50]), (len(x_), 1)); m = np.minimum(poly([(-.0075, .0065), (0, -.0005), (.0075, .0065), (.0075, .0020), (0, -.0050), (-.0075, .0020)], x_, y_), poly([(-.0035, -.0060), (.0035, -.0060), (0, -.0090)], x_, y_)); C = mixc(C, (214, 70, 30), sm(.0004, -.0002, m)); return C * (.8 + .3 * n)[:, None], 0 * n, np.full(len(n), .6), np.zeros(len(n))
def sole_(q): P = q['P']; t_ = np.array(q['tone'], float); n = fbm(P, 45, 281); C = np.tile(t_, (len(P), 1)) * (.62 + .5 * n)[:, None]; C = mixc(C, (104, 90, 74), sm(.5, .75, fbm(P, 22, 282)) * .6); C = mixc(C, t_ * .35, (1 - q['ao']) * .6); return C, .0003 * n, np.full(len(P), .85), np.zeros(len(P))
PAINT = dict(steel=steel_, yellow=yellow_, shell=shell_, camo=camo_, collar=collar_, lens=lens_, paintred=red_, chev=chev_, sole=sole_, metal=metal_, gun=gun_, polymer=polymer_, cloth=cloth_, web=web_, void=void_)
if __name__ == '__main__': finish(M, OUT, PAINT, grain=.30, build=dict(head=.83, arm=.86, leg=.77, trunk=1))
