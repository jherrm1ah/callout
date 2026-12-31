"""python3 -I tools/mocap-stand.py <folder with the .bvh files named in CLIPS>  ->  game/src/standing.js

A loop of people who only stand there (see mocap.py for where the recordings come from): stretches in which both feet stay where they are, put one behind
the other with a short crossing, five pictures a second."""
import sys, os, math, importlib.util, numpy as np
sp = importlib.util.spec_from_file_location('mocap', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mocap.py')); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
from concurrent.futures import ProcessPoolExecutor
CLIPS = [('77_02', .1, 7.7), ('40_11', 1.2, 5.5), ('111_28', 5.6, 15.8), ('40_10', 20.0, 24.6)]; RATE, CROSS = 5, .8; NAMES = 'x z Hy Hr Cy Cp Cr Ny Np Nr'.split(); D = 60
def one(q):
    f, a, b = q; dt, F = m.read(os.path.join(sys.argv[1], f + '.bvh')); p0 = F[0][0]; leg = np.linalg.norm(p0['LeftUpLeg'] - p0['LeftLeg']) + np.linalg.norm(p0['LeftLeg'] - p0['LeftFoot']); k = max(1, round(1 / D / dt)); F = F[int(a / dt):int(b / dt):k]; R = []
    fy = [math.atan2(*((p[s + 'ToeBase'] - p[s + 'Foot'])[[0, 2]])) for p, r in F for s in ('Left', 'Right')]; T = m.rot('Y', -math.atan2(np.sin(fy).mean(), np.cos(fy).mean()))
    for p, r in F:
        h = T @ (p['Hips'] - (p['LeftFoot'] + p['RightFoot']) / 2) / leg; H, C, N = (m.ypr(T @ r[n]) for n in ('Hips', 'Spine1', 'Head')); R.append([h[0], h[2], H[0], H[2], *C, *N])
    R = np.array(R); R -= np.median(R, 0); n = max(1, int(.09 * D)); g = np.exp(-.5 * (np.arange(-3 * n, 3 * n + 1) / n) ** 2); g /= g.sum(); return np.stack([np.convolve(np.pad(c, 3 * n, 'edge'), g, 'valid') for c in R.T], 1)
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as ex: C = list(ex.map(one, CLIPS))
    n = int(CROSS * D); out = C[0]; joins = []
    for c in C[1:] + [None]:
        last = c is None; b = out[:n] if last else c[:n]; w = np.linspace(0, 1, n)[:, None]; w = w * w * (3 - 2 * w); mix = out[-n:] * (1 - w) + b * w; joins.append(len(out) - n / 2)
        out = np.r_[mix, out[n:-n]] if last else np.r_[out[:-n], mix, c[n:]]
    # the loop begins with the crossing from the last to the first
    L = len(out) / D; joins = sorted((j / D) % L for j in joins); cnt = int(round(L * RATE)); S = np.stack([np.interp(np.arange(cnt) * L / cnt, np.arange(len(out) + 1) / D, np.r_[c, c[0]]) for c in out.T]); S = np.clip(S, -1, 1)
    row = lambda a: '[' + ','.join('%d' % round(x * 1000) for x in a) + ']'
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../game/src/standing.js'), 'w').write('''// How people stand who only stand there: %.1f seconds of four of them, one after the other and round again, from recordings (Carnegie Mellon motion capture %s;
// written by tools/mocap-stand.py, do not edit the numbers). They let one leg carry them, stay so, and change; the head goes first, then the chest, then the hips.
// Exposes window.STANDING {LONG, JOINS, at(t, out)}: x, z where the hips are over the feet, on a leg of one; Hy, Hr, Cy, Cp, Cr, Ny, Np, Nr how hips, chest and head turn (y), nod (p) and lean (r), in the world.
(() => {
  const LONG = %.3f, JOINS = [%s], D = {
%s
  }, N = %d;
  /** All of it at the time t, smoothly between the pictures. */
  function at(t, out) { const p = ((t / LONG %% 1) + 1) %% 1 * N, i = Math.floor(p), f = p - i; for (const k in D) { const q = D[k], a = q[(i + N - 1) %% N], b = q[i %% N], c = q[(i + 1) %% N], d = q[(i + 2) %% N]; out[k] = (b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))) / 1000; } return out; }
  window.STANDING = { LONG, JOINS, at };
})();
''' % (L, ', '.join(c[0] for c in CLIPS), L, ', '.join('%.2f' % j for j in joins), ',\n'.join('    %s: %s' % (k, row(S[i])) for i, k in enumerate(NAMES)), cnt)); print('%.1f s' % L, joins, {k: (round(S[i].min(), 2), round(S[i].max(), 2)) for i, k in enumerate(NAMES)})
