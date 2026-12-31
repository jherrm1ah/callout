"""python3 tools/drivers/build.py <makehuman checkout>/makehuman/data  ->  game/assets/drivers.bin (+ prints its index)

Six drivers from MakeHuman's CC0 mesh, shapes and rig: head, suit, boots and hands, posed standing with a helmet
under the left arm, and two pairs of hands gripping a steering wheel for the cockpit."""
import sys, os, json, struct
sys.path.insert(0, os.path.dirname(__file__)); from human import *

H = Human(sys.argv[1]); B = H.base; OUT = os.path.join(os.path.dirname(__file__), '../../game/assets/drivers.bin')
CAST = {
    'ace': dict(sex='male', race=dict(african=.45, caucasian=.35, asian=.2), muscle=.62, weight=.44, height=.53, old=.08, detail={
        'head/head-oval': .5, 'chin/chin-jaw-drop-incr': .15, 'chin/chin-width-incr': .25, 'eyes/*eye-scale-incr': .15, 'nose/nose-scale-horiz-decr': .15, 'mouth/mouth-angles-up': .25, 'cheek/*cheek-bones-incr': .3}),
    'nova': dict(sex='female', race=dict(caucasian=.75, asian=.25), muscle=.5, weight=.42, height=.58, old=.08, detail={
        'head/head-oval': .7, 'head/head-triangular': .2, 'cheek/*cheek-bones-incr': .55, 'eyes/*eye-scale-incr': .3, 'eyes/*eye-corner2-up': .35, 'nose/nose-point-up': .3, 'nose/nose-scale-horiz-decr': .3, 'mouth/mouth-lowerlip-volume-incr': .3, 'mouth/mouth-angles-up': .2, 'chin/chin-width-decr': .25}),
    'blaze': dict(sex='male', race=dict(african=1), muscle=.85, weight=.52, height=.59, old=.1, detail={
        'head/head-square': .55, 'chin/chin-width-incr': .5, 'chin/chin-prominent-incr': .3, 'neck/neck-scale-horiz-incr': .4, 'cheek/*cheek-bones-incr': .35, 'mouth/mouth-scale-horiz-incr': .2}),
    'yuki': dict(sex='female', race=dict(asian=1), muscle=.45, weight=.38, height=.545, old=.1, detail={
        'head/head-round': .3, 'head/head-oval': .3, 'eyes/*eye-scale-incr': .35, 'nose/nose-scale-vert-decr': .2, 'mouth/mouth-scale-horiz-decr': .2, 'mouth/mouth-upperlip-volume-incr': .25, 'chin/chin-triangle': .3}),
    'bear': dict(sex='male', race=dict(caucasian=1), muscle=.8, weight=.72, height=.6, old=.34, detail={
        'head/head-rectangular': .5, 'head/head-fat-incr': .12, 'nose/nose-hump-incr': .4, 'nose/nose-scale-horiz-incr': .3, 'forehead/forehead-nubian-incr': .2, 'eyebrows/eyebrows-trans-down': .3, 'chin/chin-width-incr': .4, 'chin/chin-jaw-drop-incr': .2}),
    'zuri': dict(sex='female', race=dict(african=.85, caucasian=.15), muscle=.62, weight=.42, height=.56, old=.08, detail={
        'head/head-oval': .4, 'head/head-diamond': .4, 'cheek/*cheek-bones-incr': .6, 'eyes/*eye-corner2-up': .45, 'eyes/*eye-scale-incr': .25, 'nose/nose-scale-horiz-decr': .2, 'mouth/mouth-angles-up': .2, 'chin/chin-prominent-incr': .2}),
}
# Bones and flesh of the face on top of that: every one of the six is to be known by the outline alone.
FACE = {
    'ace': {'head/head-scale-horiz-decr': .45, 'head/head-fat-decr': .55, 'cheek/*cheek-volume-decr': .55, 'cheek/*cheek-bones-incr': .35, 'chin/chin-bones-incr': .55, 'chin/chin-prominent-incr': .35, 'chin/chin-height-incr': .25, 'eyebrows/eyebrows-trans-down': .25, 'eyebrows/eyebrows-trans-forward': .1, 'nose/nose-greek-incr': .3, 'nose/nose-width2-decr': .25, 'forehead/forehead-scale-vert-decr': .35, 'neck/neck-scale-horiz-incr': .2},
    'nova': {'head/head-scale-horiz-decr': .5, 'head/head-fat-decr': .6, 'cheek/*cheek-volume-decr': .25, 'chin/chin-height-incr': .15, 'chin/chin-bones-incr': .2, 'chin/chin-prominent-incr': .25, 'forehead/forehead-scale-vert-decr': .45, 'forehead/forehead-temple-decr': .3, 'mouth/mouth-upperlip-volume-incr': .35, 'mouth/mouth-cupidsbow-incr': .3, 'nose/nose-width2-decr': .3, 'eyes/*eye-scale-decr': .25, 'eyebrows/eyebrows-angle-up': .3},
    'blaze': {'head/head-fat-decr': .35, 'cheek/*cheek-volume-decr': .5, 'cheek/*cheek-bones-incr': .3, 'chin/chin-bones-incr': .4, 'eyebrows/eyebrows-trans-forward': .25, 'eyebrows/eyebrows-trans-down': .3, 'nose/nose-hump-incr': .25, 'forehead/forehead-scale-vert-decr': .25, 'head/head-scale-horiz-decr': .15},
    'yuki': {'head/head-scale-horiz-decr': .55, 'head/head-fat-decr': .5, 'cheek/*cheek-volume-decr': .4, 'cheek/*cheek-bones-incr': .35, 'chin/chin-width-decr': .4, 'chin/chin-prominent-incr': .35, 'forehead/forehead-scale-vert-decr': .4, 'nose/nose-greek-incr': .3, 'nose/nose-point-up': .15, 'nose/nose-width3-decr': .3, 'mouth/mouth-cupidsbow-incr': .35, 'mouth/mouth-lowerlip-volume-incr': .25, 'eyes/*eye-corner2-up': .3},
    'bear': {'head/head-fat-decr': .2, 'chin/chin-bones-incr': .55, 'chin/chin-prominent-incr': .3, 'chin/chin-cleft-incr': .4, 'cheek/*cheek-volume-decr': .3, 'cheek/*cheek-bones-incr': .35, 'eyebrows/eyebrows-trans-forward': .25, 'nose/nose-width1-incr': .3, 'nose/nose-hump-incr': .2, 'eyes/*eye-bag-incr': .4, 'eyes/*eye-scale-decr': .2, 'mouth/mouth-laugh-lines-in': .4, 'forehead/forehead-scale-vert-decr': .3},
    'zuri': {'head/head-scale-horiz-decr': .3, 'head/head-fat-decr': .5, 'cheek/*cheek-volume-decr': .5, 'chin/chin-width-decr': .15, 'chin/chin-bones-incr': .3, 'chin/chin-height-incr': .15, 'forehead/forehead-scale-vert-decr': .2, 'nose/nose-width1-decr': .25, 'mouth/mouth-cupidsbow-incr': .3, 'mouth/mouth-lowerlip-volume-incr': .2, 'eyebrows/eyebrows-angle-up': .3},
}
for n, q in FACE.items():
    for k, x in q.items(): CAST[n]['detail'][k] = CAST[n]['detail'].get(k, 0) + x

def topo(F, keep):
    F = np.array([q for q in F if keep(q)]); ids = np.unique(F); m = np.full(len(B), -1); m[ids] = np.arange(len(ids)); return ids, m[F]
body, tights = H.F['body'], H.F['helper-tights']; cy = lambda q: B[q].mean(0); ankle = H.joint(B, 'foot.R____head')[1]
wr = {s: H.bone(B, 'wrist' + s)[0] for s in ('.L', '.R')}; hd0 = {s: Hand(H, B, s) for s in ('.L', '.R')}
def past(q, s, d): c = cy(q); return (c[0] > 0) == (s == '.L') and (c - wr[s]) @ hd0[s].m > d and np.linalg.norm(c - wr[s]) < 3
P = {
    'head': topo(body, lambda q: cy(q)[1] > 5.55 and abs(cy(q)[0]) < .95 + max(0, cy(q)[1] - 6.2) * 9),
    'handL': topo(body, lambda q: past(q, '.L', -.28)), 'handR': topo(body, lambda q: past(q, '.R', -.28)),
    'suit': topo(tights, lambda q: cy(q)[1] < 5.98 and cy(q)[1] > ankle + .0 and not past(q, '.L', -.02) and not past(q, '.R', -.02)),
}
P['eyes'] = topo(H.F['helper-l-eye'] + H.F['helper-r-eye'], lambda q: True)

def stand(v):
    """Relaxed stance: right arm down, left arm carrying a helmet at the hip."""
    G = {}; d = lambda b: unit(np.subtract(*H.bone(v, b)[::-1]))
    def seg(names, want, tw=0):
        R = axis_rot(want, tw) @ between(d(names[0]), unit(np.array(want, float)))
        for n in names: G[n] = R
        return R
    for s, k in (('.L', 1), ('.R', -1)):
        a = H.bone(v, 'upperleg01' + s)[0]; b = H.bone(v, 'lowerleg01' + s)[0]; c = H.bone(v, 'foot' + s)[0]
        G['upperleg01' + s] = G['upperleg02' + s] = between(b - a, [k * .10, -1, .03]); G['lowerleg01' + s] = G['lowerleg02' + s] = between(c - b, [k * .07, -1, -.05]); G['foot' + s] = axis_rot([0, 1, 0], k * 6)
    def arm(s, up, fo):
        a, b, c = (H.bone(v, n + s)[0] for n in ('upperarm01', 'lowerarm01', 'wrist')); U = between(b - a, up); L = between(U @ (c - b), fo) @ U
        G['upperarm01' + s] = G['upperarm02' + s] = U; G['lowerarm01' + s] = L; h = Hand(H, v, s); return h, L
    h, L = arm('.R', [-.17, -1, -.04], [-.06, -1, .26]); G['lowerarm02.R'] = L
    m = unit(np.array([.02, -1, .16])); p = unit(np.array([.8, 0, .55]) - m * (np.array([.8, 0, .55]) @ m)); a = np.cross(m, p)
    G.update(h.curl(np.stack([m, a, p], 1) @ np.stack([h.m, h.a, h.p], 1).T, [(16, 24, 14), (22, 28, 16), (28, 32, 18), (32, 34, 20)], [(.8, .42, .3), (.92, .22, .32), (.95, .05, .3)]))
    h, L = arm('.L', [.30, -1, -.20], [-.02, -.10, 1]); G['lowerarm02.L'] = L
    m = unit(np.array([-.30, -.10, 1])); p = np.array([-.75, .35, -.2]); p = unit(p - m * (p @ m)); a = np.cross(p, m)
    G.update(h.curl(np.stack([m, a, p], 1) @ np.stack([h.m, h.a, h.p], 1).T, [(22, 26, 14), (24, 28, 14), (26, 28, 14), (28, 28, 14)], [(.6, .75, .25), (.75, .55, .35), (.8, .35, .5)], fan=(7, 2, -3, -8)))
    return G

def grip(v):
    h = Hand(H, v, '.R'); m = unit(np.array([.30, .10, .95])); a = unit(np.array([0, 1, 0]) - m * m[1]); p = np.cross(a, m)
    G = h.curl(np.stack([m, a, p], 1) @ np.stack([h.m, h.a, h.p], 1).T, [(42, 72, 48), (46, 76, 50), (50, 76, 50), (56, 74, 48)], [(.72, .50, .48), (.80, .16, .58), (.55, .02, .84)])
    o = H.pose(v, local(H, G)); M = H.M; kn = np.mean([(M[f'finger{i}-1.R'] @ np.r_[H.bone(v, f'finger{i}-1.R')[0], 1])[:3] for i in (2, 3, 4, 5)], 0)
    c = kn + p * .0335 + m * .006; return o - c, (M['wrist.R'] @ np.r_[h.wrist, 1])[:3] - c

data = bytearray(); index = {'parts': {}, 'cast': {}, 'grip': {}}
def put(a, dt):
    while len(data) % 4: data.append(0)
    o = len(data); data.extend(np.asarray(a).astype(dt).tobytes()); return [o, int(np.asarray(a).size)]
def quant(v, k): return put(np.round(np.clip(v * k, -32767, 32767)), '<i2')

for n, (ids, F) in P.items(): index['parts'][n] = {'n': len(ids), 'f': put(F, '<u2')}
index['parts']['head']['base'] = quant(B[P['head'][0]], 3500)
index['parts']['suit']['base'] = quant(B[P['suit'][0]], 3500)

FT = np.array(tights); FB = np.array(body)
for name, c in CAST.items():
    v = H.shape(**c) / 10; floor = v[:13380, 1].min(); v[:, 1] -= floor; R = local(H, stand(v))
    # Cloth: the suit skims the body, so smooth the muscles away before posing and let it stand off the skin.
    s = v.copy(); s = smooth(s, FT, 10, .5); keepv = s - v; s = v + keepv * .9 + normals(s, FT) * (.011 if c['sex'] == 'male' else .009)
    pv, ps = H.pose(v, R), H.pose(s, R); low = pv[:13380, 1].min() - .012
    e = {'y': round(float(pv[:13380, 1].max() - low), 3)}
    for n, src in (('head', pv), ('handL', pv), ('handR', pv), ('suit', ps), ('eyes', pv)): q = src[P[n][0]] - [0, low, 0]; e[n] = quant(q, 16000)
    J = lambda b, end=0: [round(float(x), 4) for x in ((H.M[b] @ np.r_[H.bone(v, b)[end], 1])[:3] - [0, low, 0])]
    H.pose(v, R); e['j'] = {'head': J('head'), 'neck': J('neck01'), 'eyeL': J('eye.L'), 'eyeR': J('eye.R'), 'wristL': J('wrist.L'), 'fingL': J('finger3-1.L'), 'wristR': J('wrist.R'), 'fingR': J('finger3-1.R'), 'footL': J('foot.L'), 'footR': J('foot.R'), 'toeL': J('toe2-1.L'), 'toeR': J('toe2-1.R'), 'hipL': J('upperleg01.L'), 'elbowL': J('lowerarm01.L')}
    index['cast'][name] = e
ids, F = topo(body, lambda q: past(q, '.R', -.42)); index['parts']['grip'] = {'n': len(ids), 'f': put(F, '<u2'), 'base': quant(B[ids] - wr['.R'], 14000)}
for sex in ('male', 'female'):
    v = H.shape(sex, dict(african=.34, caucasian=.33, asian=.33), muscle=.6, weight=.5 if sex == 'male' else .42, height=.55) / 10; o, w = grip(v)
    index['grip'][sex] = {'v': quant(o[ids], 90000), 'wrist': [round(float(x), 4) for x in w]}
# How far along the hand each vertex sits, and which way the palm faces, for gloves, nails and seams.
h = hd0['.R']; r = B[ids] - wr['.R']; tip = np.zeros(len(ids)); fing = np.zeros(len(ids)); pos = {i: k for k, i in enumerate(ids)}
for i in range(1, 6):
    for j in range(1, 4):
        a, b = H.bone(B, f'finger{i}-{j}.R')
        for vi, w in H.w[f'finger{i}-{j}.R']:
            if vi in pos: k = pos[vi]; t = np.clip((B[vi] - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1.3); tip[k] += w * (j - 1 + t); fing[k] += w * i
index['parts']['grip']['tip'] = quant(tip, 8000); index['parts']['grip']['along'] = quant(np.stack([r @ h.m, r @ h.a, r @ h.p], 1), 10000)
open(OUT, 'wb').write(data); json.dump(index, open(OUT.replace('.bin', '.json'), 'w'), separators=(',', ':')); print(len(data), {k: v['n'] for k, v in index['parts'].items()}, {k: v['y'] for k, v in index['cast'].items()})
