"""python3 tools/drivers/grips.py <makehuman checkout>/makehuman/data   (after build.py)

Adds to game/assets/drivers.bin the hand that closes on things (game/src/grip.js): the right hand of MakeHuman's CC0 mesh, open,
in its own axes (to the fingers, from the little finger to the index, out of the palm; metres from the wrist), with the weights of
its finger bones and where these start. Vertices and faces are those of the part 'grip'. Running it again replaces what it added."""
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__)); from human import *

A = os.path.join(os.path.dirname(__file__), '../../game/assets/drivers'); H = Human(sys.argv[1]); B = H.base; S = '.R'
index = json.load(open(A + '.json')); old = index.pop('hand', None); data = bytearray(open(A + '.bin', 'rb').read()); data = data[:old['at']] if old else data
wr = H.bone(B, 'wrist' + S)[0]; m0 = Hand(H, B, S).m
def cy(q): return B[q].mean(0)
ids = np.unique(np.array([q for q in H.F['body'] if cy(q)[0] < 0 and (cy(q) - wr) @ m0 > -.42 and np.linalg.norm(cy(q) - wr) < 3])); assert len(ids) == index['parts']['grip']['n']
def put(a, dt):
    while len(data) % 4: data.append(0)
    o = len(data); data.extend(np.asarray(a).astype(dt).tobytes()); return [o, int(np.asarray(a).size)]
while len(data) % 4: data.append(0)
out = {'at': len(data)}; pos = {i: k for k, i in enumerate(ids)}; W = np.zeros((len(ids), 16))
for b, l in H.w.items():
    j = 1 + (int(b[6]) - 1) * 3 + int(b[8]) - 1 if b.startswith('finger') and b.endswith(S) else 0
    for vi, w in l:
        if vi in pos: W[pos[vi], j] += w
W /= W.sum(1, keepdims=True); top = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, top, 1); w /= w.sum(1, keepdims=True)
out['bone'] = put(top.ravel(), '<u1'); out['weight'] = put(np.round(w.ravel() * 255), '<u1')
for sex in ('male', 'female'):
    v = H.shape(sex, dict(african=.34, caucasian=.33, asian=.33), muscle=.6, weight=.5 if sex == 'male' else .42, height=.55) / 10; h = Hand(H, v, S); R = np.stack([h.m, h.a, h.p], 1)
    J = [[[round(float(x), 5) for x in (p - h.wrist) @ R] for p in [H.bone(v, f'finger{i}-{j}{S}')[0] for j in (1, 2, 3)] + [H.bone(v, f'finger{i}-3{S}')[1]]] for i in range(1, 6)]
    q = (v[ids] - h.wrist) @ R; out[sex] = {'v': put(np.round(q.ravel() * 120000), '<i2'), 'j': J}; assert abs(q).max() * 120000 < 32767, abs(q).max(); print(sex, q.min(0), q.max(0), J)
index['hand'] = out; open(A + '.bin', 'wb').write(data); json.dump(index, open(A + '.json', 'w'), separators=(',', ':')); print(len(data))
