"""python3 tools/drivers/faces.py <makehuman checkout>/makehuman/data  ->  game/assets/drivers.bin, drivers.json, people.bin

After FACE in build.py has changed: builds the six again and writes only their heads and eyes into the game's files (hands and grips stay as they
are). Brows, lashes and hair move along with the skin under them, so the pictures real.py was made from are not needed."""
import sys, os, json, subprocess, tempfile, shutil
import numpy as np
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(HERE, '../../game/assets/')
with tempfile.TemporaryDirectory() as t:
    shutil.copytree(HERE, t + '/tools/drivers', ignore=shutil.ignore_patterns('__pycache__')); os.makedirs(t + '/game/assets')
    subprocess.run([sys.executable, t + '/tools/drivers/build.py', os.path.abspath(sys.argv[1])], check=True); nb = open(t + '/game/assets/drivers.bin', 'rb').read(); nj = json.load(open(t + '/game/assets/drivers.json'))
b = bytearray(open(A + 'drivers.bin', 'rb').read()); j = json.load(open(A + 'drivers.json')); pb = bytearray(open(A + 'people.bin', 'rb').read()); pj = json.load(open(A + 'people.json'))
get = lambda d, q: np.frombuffer(bytes(d[q[0]:q[0] + q[1] * 2]), '<i2').reshape(-1, 3) / 16000
def put(d, q, v): d[q[0]:q[0] + q[1] * 2] = np.round(np.clip(v * 16000, -32767, 32767)).astype('<i2').tobytes()
for n, c in j['cast'].items():
    o = nj['cast'][n]; old, new = get(b, c['head']), get(nb, o['head']); D = new - old; tree = cKDTree(old); print(n, 'moved at most %.1f mm' % (np.linalg.norm(D, axis=1).max() * 1000), 'rim %.2f mm' % (np.linalg.norm(D[old[:, 1] < old[:, 1].min() + .02], axis=1).max() * 1000))
    for k in ('hair', 'brow', 'lash'):
        if k not in pj['cast'][n]: continue
        q = pj['cast'][n][k]['p']; v = get(pb, q); d, i = tree.query(v, 8); w = 1 / (d + .0008) ** 2; put(pb, q, v + (D[i] * w[:, :, None]).sum(1) / w.sum(1)[:, None])
    put(b, c['head'], new); put(b, c['eyes'], get(nb, o['eyes'])); c['y'] = o['y']; c['j'].update({k: o['j'][k] for k in ('eyeL', 'eyeR')})
open(A + 'drivers.bin', 'wb').write(b); open(A + 'people.bin', 'wb').write(pb); json.dump(j, open(A + 'drivers.json', 'w'), separators=(',', ':'))
