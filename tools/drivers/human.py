"""Builds the game's drivers from MakeHuman's CC0 base mesh, targets and rig.

Usage: python3 tools/drivers/build.py <makehuman checkout>/makehuman/data
Only the CC0 asset files (mesh, targets, weights, rig) are read; none of MakeHuman's program code is used.
"""
import json, os, re
import numpy as np

class Human:
    def __init__(self, data):
        self.data = data
        V, UV, self.F, self.FT, g = [], [], {}, {}, None
        for l in open(f'{data}/3dobjs/base.obj'):
            if l.startswith('v '): V.append([float(a) for a in l.split()[1:4]])
            elif l.startswith('vt '): UV.append([float(a) for a in l.split()[1:3]])
            elif l.startswith('g '): g = l.split()[1]
            elif l.startswith('f '):
                p = [a.split('/') for a in l.split()[1:]]
                self.F.setdefault(g, []).append([int(a[0]) - 1 for a in p]); self.FT.setdefault(g, []).append([int(a[1]) - 1 for a in p])
        self.base = np.array(V); self.uv = np.array(UV); self.cache = {}
        self.rig = json.load(open(f'{data}/rigs/default.mhskel')); self.w = json.load(open(f'{data}/rigs/default_weights.mhw'))['weights']

    def target(self, name):
        if name not in self.cache:
            p = f'{self.data}/targets/{name}.target'; d = np.zeros_like(self.base)
            for l in open(p):
                a = l.split()
                if len(a) == 4 and a[0].isdigit(): d[int(a[0])] = [float(x) for x in a[1:]]
            self.cache[name] = d
        return self.cache[name]

    def shape(self, sex, race, muscle=.5, weight=.5, height=.5, ideal=.6, old=0., detail={}):
        """race: {african, asian, caucasian: share}; muscle, weight, height 0..1 as in MakeHuman's sliders."""
        def split(v, lo, mid, hi): return {lo: max(0, 1 - 2 * v), hi: max(0, 2 * v - 1), mid: 1 - abs(2 * v - 1)}
        M, W = split(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle'), split(weight, 'minweight', 'averageweight', 'maxweight')
        v = self.base.copy()
        for age, ka in (('young', 1 - old), ('old', old)):
            if ka <= 0: continue
            for r, k in race.items(): v += ka * k * self.target(f'macrodetails/{r}-{sex}-{age}')
            for m, km in M.items():
                for w, kw in W.items():
                    k = ka * km * kw
                    if k <= 0: continue
                    v += k * self.target(f'macrodetails/universal-{sex}-{age}-{m}-{w}')
                    h = 2 * height - 1
                    if h: v += k * abs(h) * self.target(f'macrodetails/height/{sex}-{age}-{m}-{w}-{"max" if h > 0 else "min"}height')
                    if ideal: v += k * ideal * self.target(f'macrodetails/proportions/{sex}-{age}-{m}-{w}-idealproportions')
        for n, k in detail.items():
            for s in (('l-', 'r-') if '/*' in n else ('',)): v += k * self.target(n.replace('*', s))
        return v

    def joint(self, v, name): return v[self.rig['joints'][name]].mean(0)
    def bone(self, v, b): q = self.rig['bones'][b]; return self.joint(v, q['head']), self.joint(v, q['tail'])

    def pose(self, v, rot):
        """rot: {bone: 3x3 world-space rotation about the bone's head, applied before its parents'}."""
        B = self.rig['bones']; M = {}
        def mat(b):
            if b in M: return M[b]
            m = np.eye(4)
            if b in rot: h = self.bone(v, b)[0]; m[:3, :3] = rot[b]; m[:3, 3] = h - rot[b] @ h
            p = B[b]['parent']; M[b] = (mat(p) if p else np.eye(4)) @ m; return M[b]
        out = np.zeros_like(v); tot = np.zeros(len(v)); vh = np.c_[v, np.ones(len(v))]
        for b, l in self.w.items():
            if not l or b not in B: continue
            i = np.array([a[0] for a in l]); w = np.array([a[1] for a in l]); out[i] += w[:, None] * (vh[i] @ mat(b).T)[:, :3]; tot[i] += w
        ok = tot > 1e-6; out[ok] /= tot[ok, None]; out[~ok] = v[~ok]; self.M = M; [mat(b) for b in B]; return out

def axis_rot(ax, deg):
    a = np.asarray(ax, float); a /= np.linalg.norm(a); t = np.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K

def normals(v, F):
    n = np.zeros_like(v)
    for q in (F[:, [0, 1, 2]], F[:, [0, 2, 3]]):
        c = np.cross(v[q[:, 1]] - v[q[:, 0]], v[q[:, 2]] - v[q[:, 0]]); [np.add.at(n, q[:, k], c) for k in range(3)]
    return n / np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]

def smooth(v, F, it, k=.5, mask=None):
    """Laplacian smoothing over quads; mask scales it per vertex."""
    e = np.concatenate([F[:, [i, (i + 1) % 4]] for i in range(4)]); e = np.concatenate([e, e[:, ::-1]]); d = np.bincount(e[:, 0], minlength=len(v)); u = d > 0; v = v.copy()
    for _ in range(it):
        s = np.zeros_like(v); np.add.at(s, e[:, 0], v[e[:, 1]]); s[u] /= d[u, None]; w = k * (1 if mask is None else mask)
        w = np.broadcast_to(w, len(v))[:, None]; v[u] += (w * (s - v))[u]
    return v

def between(a, b):
    """Smallest rotation taking direction a to b."""
    a, b = np.asarray(a, float), np.asarray(b, float); a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.cross(a, b); s = np.linalg.norm(c)
    return np.eye(3) if s < 1e-8 else axis_rot(c, np.degrees(np.arctan2(s, a @ b)))

def unit(a): return a / np.linalg.norm(a)

class Hand:
    """One hand's own axes: m along the palm to the fingers, a from little finger to index, p the way the fingers curl."""
    def __init__(self, H, v, side):
        self.H, self.v, self.s = H, v, side; J = lambda b: H.bone(v, b + side)[0]
        self.wrist = J('wrist'); self.k = [J(f'finger{i}-1') for i in range(2, 6)]
        self.m = unit(sum(self.k) / 4 - self.wrist); a = self.k[0] - self.k[3]; self.a = unit(a - self.m * (a @ self.m)); p = np.cross(self.a, self.m) if side == '.R' else np.cross(self.m, self.a)
        self.p = unit(p); self.f = np.cross(self.m, self.p)
    def curl(self, G0, finger_angles, thumb, fan=(4, 1, -2, -5)):
        """Global rotations for the hand's bones. finger_angles: 4 x (knuckle, middle, tip) bends; thumb: 3 target directions in (m, a, p)."""
        H, v, s = self.H, self.v, self.s; G = {f'wrist{s}': G0}
        for i in range(1, 5): G[f'metacarpal{i}{s}'] = G0
        for i in range(4):
            t = 0
            for j in range(3):
                t += finger_angles[i][j]; b = f'finger{i + 2}-{j + 1}{s}'; h, e = H.bone(v, b); d = unit(e - h)
                G[b] = G0 @ axis_rot(self.f, t) @ axis_rot(self.p, fan[i] * (1 if s == '.R' else -1)) @ between(d, self.m)
        for j in range(3):
            b = f'finger1-{j + 1}{s}'; h, e = H.bone(v, b); q = thumb[j]; G[b] = G0 @ between(unit(e - h), unit(q[0] * self.m + q[1] * self.a + q[2] * self.p))
        return G

def local(H, G):
    """Turns wanted global rotations into the per-bone ones that Human.pose takes; other bones follow their parent."""
    B = H.rig['bones']; T = {}; out = {}
    def tot(b):
        if b is None: return np.eye(3)
        if b not in T:
            P = tot(B[b]['parent']); T[b] = G.get(b, P)
            if b in G: out[b] = P.T @ G[b]
        return T[b]
    for b in B: tot(b)
    return out
