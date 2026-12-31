"""python3 -I tools/mocap-vault.py <folder with 127_25.bvh to 127_28.bvh>  ->  what OVER of shared/footwork.js is made from, on standard output

Four runs with a jump over a thing in the way (see mocap.py for where the recordings come from), from the last touch of the ground to the first, in eleven
pictures. In OVER the tilt counts from a foot that stands flat (.35)."""
import sys, os, math, importlib.util, numpy as np
sp = importlib.util.spec_from_file_location('mocap', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mocap.py')); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
A = []
for f, a, b in [('127_25', .54, 1.09), ('127_26', .57, 1.12), ('127_27', .60, 1.02), ('127_28', .52, .99)]:      # file, off the ground, back on it (s)
    dt, F = m.read(os.path.join(sys.argv[1], f + '.bvh')); p0 = F[0][0]; leg = np.linalg.norm(p0['LeftUpLeg'] - p0['LeftLeg']) + np.linalg.norm(p0['LeftLeg'] - p0['LeftFoot']); d = F[-1][0]['Hips'] - F[0][0]['Hips']; T = m.rot('Y', -math.atan2(d[0], d[2])); R = []
    for p, r in F:
        w = []
        for s in ('Left', 'Right'): c = T @ (p[s + 'Foot'] - p['Hips']) / leg; t = T @ (p[s + 'ToeBase'] - p[s + 'Foot']); w += [c[2], -c[1], math.atan2(-t[1], t[2]) - .35]
        R.append(w + [m.ypr(T @ r['Spine1'])[1]])
    R = np.array(R); X = np.stack([np.interp(np.linspace(a / dt - 1, b / dt, 11), np.arange(len(R)), c) for c in R.T], 1); A.append(X[:, [3, 4, 5, 0, 1, 2, 6]] if X[0, 3] < X[0, 0] else X)
M = np.mean(A, 0); np.set_printoptions(precision=2, suppress=True, linewidth=200)
for k, n in enumerate(('push z', 'push down', 'push t', 'free z', 'free down', 'free t', 'chest')): print(n, M[:, k])
