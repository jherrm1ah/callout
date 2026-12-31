"""python3 -I tools/mocap-jump.py <folder with the .bvh files>  ->  what LEAP and GIVES of shared/footwork.js are made from, on standard output

Jumps of real people (see mocap.py for where the recordings come from): from the last touch of the ground to the first, in eleven pictures, and how deep the
hips go in the 0.75 s after it. In LEAP the angles count from a foot that stands flat, the heights from a straight leg, and a foot turned past upright goes on counting."""
import sys, os, math, importlib.util, numpy as np
sp = importlib.util.spec_from_file_location('mocap', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mocap.py')); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
from concurrent.futures import ProcessPoolExecutor
SPOT = [('13_39', 1.37, 1.85), ('13_40', 1.27, 1.75), ('13_41', 1.48, 2.05), ('13_42', 1.53, 2.12), ('16_01', 1.08, 1.45), ('16_02', 1.9, 2.32), ('16_03', 1.53, 2.08), ('16_04', 1.37, 1.92)]
RUN = [('49_04', 1.33, 1.77), ('49_05', .43, .88)]      # file, off the ground, back on it (s)
def one(q):
    f, a, b, run = q; dt, F = m.read(os.path.join(sys.argv[1], f + '.bvh')); p0 = F[0][0]; leg = np.linalg.norm(p0['LeftUpLeg'] - p0['LeftLeg']) + np.linalg.norm(p0['LeftLeg'] - p0['LeftFoot']); A, B = int(a / dt), int(b / dt)
    if run: d = F[B][0]['Hips'] - F[A][0]['Hips']; y = math.atan2(d[0], d[2])
    else: d = F[A][0]['LeftUpLeg'] - F[A][0]['RightUpLeg']; y = math.atan2(d[0], d[2]) - math.pi / 2
    T = m.rot('Y', -y); R = []
    for p, r in F:
        w = [p['Hips'][1] / leg]
        for s in ('Left', 'Right'): c = T @ (p[s + 'Foot'] - p['Hips']) / leg; t = T @ (p[s + 'ToeBase'] - p[s + 'Foot']); w += [c[2], -c[1], math.atan2(-t[1], math.hypot(t[0], t[2]))]
        R.append(w)
    R = np.array(R); i = np.arange(len(R)); at = lambda x: np.stack([np.interp(x, i, c, right=np.nan) for c in R.T], 1); X = at(np.linspace(A - 1, B, 11))
    if run and X[0, 4] < X[0, 1]: X = X[:, [0, 4, 5, 6, 1, 2, 3]]      # the leg that pushed off first
    return X, at(B + np.arange(16) * .05 / dt)[:, 0]
if __name__ == '__main__':
    np.set_printoptions(precision=2, suppress=True, linewidth=200)
    with ProcessPoolExecutor(4) as ex: o = list(ex.map(one, [q + (0,) for q in SPOT] + [q + (1,) for q in RUN]))
    X = np.mean([q[0] for q in o[:8]], 0); print('spot z', (X[:, 1] + X[:, 4]) / 2, '\n     down', (X[:, 2] + X[:, 5]) / 2, '\n     t', (X[:, 3] + X[:, 6]) / 2); X = np.mean([q[0] for q in o[8:]], 0)
    for n, k in (('push', 1), ('free', 4)): print(n, 'z', X[:, k], '\n     down', X[:, k + 1], '\n     t', X[:, k + 2])
    print('hips after the touch', np.nanmean([q[1] for q in o[:8]], 0) - np.nanmean([q[1][-1] for q in o[:8]]))
