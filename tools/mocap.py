"""python3 -I tools/mocap.py 07_01.bvh 35_17.bvh  ->  the waves in GAIT of game/src/riftfall.js (size@phase of the first three), on standard output

Takes one stride of a real person out of recordings of the Carnegie Mellon Graphics Lab motion capture database (mocap.cs.cmu.edu; free to use
in products; the .bvh files are those of github.com/una-dinosauria/cmu-mocap) and keeps what the body does over it as a few waves:
all strides of a file that look alike are averaged, from left heel strike to left heel strike, and scaled to a leg of one metre."""
import sys, math
import numpy as np
def rot(ax, d):
    c, s = math.cos(d), math.sin(d); return np.array({'X': [[1, 0, 0], [0, c, -s], [0, s, c]], 'Y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'Z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax])
def read(f):
    J, st, L = [], [], open(f).read().split('\n'); i = 0
    while not L[i].startswith('MOTION'):
        w = L[i].split(); i += 1
        if not w: continue
        if w[0] in ('ROOT', 'JOINT', 'End'): J.append({'n': w[1] if w[0] != 'End' else 'end', 'p': st[-1] if st else -1, 'c': []}); st.append(len(J) - 1)
        elif w[0] == 'OFFSET': J[st[-1]]['o'] = np.array([float(x) for x in w[1:4]])
        elif w[0] == 'CHANNELS': J[st[-1]]['c'] = w[2:]
        elif w[0] == '}': st.pop()
    dt = float(L[i + 2].split(':')[1]); D = [[float(x) for x in l.split()] for l in L[i + 3:] if l.strip()]; out = []
    for fr in D[1:]:
        k = 0; P, R = {}, {}; W = []
        for q in J:
            o = q['o'].copy(); r = np.eye(3)
            for c in q['c']:
                x = fr[k]; k += 1
                if c.endswith('position'): o['XYZ'.index(c[0])] = x if q['p'] < 0 else o['XYZ'.index(c[0])] + 0 * x
                else: r = r @ rot(c[0], math.radians(x))
            if q['p'] < 0: W.append((r, o))
            else: a, b = W[q['p']]; W.append((a @ r, b + a @ o))
            if q['n'] != 'end': P[q['n']] = W[-1][1]; R[q['n']] = W[-1][0]
        out.append((P, R))
    return dt, out
def ypr(M): return [math.atan2(M[0, 2], M[2, 2]), math.asin(max(-1, min(1, -M[1, 2]))), math.atan2(M[1, 0], M[1, 1])]
def stride(f, N=64):
    dt, F = read(f); leg = np.linalg.norm(F[0][0]['LeftUpLeg'] - F[0][0]['LeftLeg']) + np.linalg.norm(F[0][0]['LeftLeg'] - F[0][0]['LeftFoot'])
    H = np.array([p['Hips'] for p, r in F]); n = len(F); d = H[-5] - H[5]; a0 = math.atan2(d[0], d[2]); T = rot('Y', -a0)
    C = []
    for p, r in F:
        h = T @ p['Hips'] / leg; row = [h[0], h[1], h[2]]
        for s in ('Left', 'Right'): q = T @ (p[s + 'Foot'] - p['Hips']) / leg; t = T @ (p[s + 'ToeBase'] - p[s + 'Foot']); row += [q[2], q[1], math.atan2(-t[1], t[2])]
        row += ypr(T @ r['Hips']); row += ypr(T @ r['Spine1']); row += ypr(T @ r['Head']); C.append(row)
    C = np.array(C); C[:, 0] -= np.polyval(np.polyfit(np.arange(n), C[:, 0], 1), np.arange(n)); v = (C[-5, 2] - C[5, 2]) / ((n - 10) * dt)
    e = np.convolve(C[:, 3], np.ones(5) / 5, 'same'); hs = [i for i in range(3, n - 3) if e[i] == e[max(0, i - 25):i + 26].max() and e[i] > .15]; S = []
    for a, b in zip(hs, hs[1:]):
        if not .4 < (b - a) * dt < 1.5: continue
        S.append(np.array([[np.interp(a + (b - a) * k / N, np.arange(n), C[:, c]) for c in range(C.shape[1])] for k in range(N)]))
    return v, leg, [(b - a) * dt for a, b in zip(hs, hs[1:])], S
if __name__ == '__main__':
    for f in sys.argv[1:]:
        v, leg, T, S = stride(f); print(f.split('/')[-1], 'speed %.2f legs/s' % v, 'strides', len(S), ['%.2f' % t for t in T])
        if not S: continue
        M = np.mean(S, 0); names = 'sway up z Le Lh Lt Re Rh Rt Hy Hp Hr Cy Cp Cr Ny Np Nr'.split()
        for c, nm in enumerate(names):
            x = M[:, c]; w = np.fft.rfft(x) / len(x); print('%5s mean %+.3f  range %+.3f..%+.3f ' % (nm, x.mean(), x.min(), x.max()), ' '.join('%d:%.3f@%+.2f' % (k, 2 * abs(w[k]), np.angle(w[k])) for k in (1, 2, 3)))
