#!/usr/bin/env python3
"""Cuts the sounds of the hand guns out of real recordings into game/assets/shots.bin.
Source: the Free Firearm Sound Library (Ben Jaszczak and others, CC0: free for any use),
https://github.com/buddingmonkey/FreeFirearmsSFXLibrary. Usage: python3 -I tools/gunsounds.py <checkout of it> [folder for listening copies]
Every shot is the microphone next to the shooter laid over the one further away, so that it has both the crack and the air
after it. Over that lies one shot picked by ear (tools/chosen, made with ElevenLabs sound effects: the terms of that account's plan apply,
not CC0). A gun on a range is one very short spike; it is pressed together here so that a phone's loudspeaker can carry it."""
import sys, os, json, struct, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt
SR = 44100; SRC = sys.argv[1]; EAR = sys.argv[2] if len(sys.argv) > 2 else None
P = os.path.join(SRC, 'Prepared SFX'); M = os.path.join(SRC, 'Master Tracks')
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'game', 'assets', 'shots.bin')

def read(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    d = np.frombuffer(r, '<f4').reshape(-1, 2).astype(float); return d
def band(x, lo=None, hi=None, n=2):
    if lo: x = sosfilt(butter(n, lo, 'highpass', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(n, hi, 'lowpass', fs=SR, output='sos'), x)
    return x
def hold(x, down):
    """Loudness as it goes: up at once, down in `down` seconds."""
    k = np.exp(-1 / (down * SR)); e = np.empty(len(x)); v = 1e-9
    for i, a in enumerate(np.abs(x)): v = a if a > v else v * k + a * (1 - k); e[i] = v
    return e
def starts(d, gap=1.6):
    """Where each single shot (or the first of a burst) begins."""
    m = np.abs(d).max(1); top = m.max(); out = []; i = 0
    while True:
        w = np.flatnonzero(m[i:] > top * .3)
        if not len(w): return out
        s = i + w[0]; b = np.flatnonzero(m[max(0, s - 400):s] > top * .06); out.append(max(0, s - 400) + (b[0] if len(b) else 400)); i = s + int(gap * SR)

def close(x, thick, seed):
    """The ground, the walls and the shooter close by throw the shot back at once: the shot itself, folded with a burst that dies in a blink."""
    r = np.random.default_rng(seed); n = int(.34 * SR); t = np.arange(n) / SR; q = band(r.standard_normal(n) * (np.exp(-t / .028) + .28 * np.exp(-t / .085)) * np.minimum(1, t / .003), 85, 4200, 1); q /= np.sqrt((q ** 2).sum())
    s = x[:int(.035 * SR)] * np.minimum(1, (int(.035 * SR) - np.arange(int(.035 * SR))) / (.01 * SR)); y = np.fft.irfft(np.fft.rfft(s, 65536) * np.fft.rfft(q, 65536), 65536)[:len(x)]; o = np.zeros(len(x)); o[:len(y)] = y; return o * thick

def shot(near, far, n, long, tone=1.0, body=1.0, low=1.0, air=1.0, thick=1.0, deep=72, seed=0):
    a, b = read(os.path.join(P, near + '.wav')), read(os.path.join(P, far + '.wav')); A, B = starts(a), starts(b); L = int(long * SR); res = []
    for k in range(n):
        x = np.zeros(L); s = A[k % len(A)]; c = a[s:s + L]; x[:len(c)] += c[:, k // len(A) % 2] if len(A) < n else c.mean(1)
        s = B[k % len(B)]; c = b[s:s + L]; y = np.zeros(L); y[:len(c)] = c.mean(1)
        x /= np.abs(x).max(); y /= np.abs(y).max(); v = band(x + y * .8 * air, 38)
        v = v + close(v, .95 * thick, seed + k); t = np.arange(L) / SR; ph = 2 * np.pi * (deep * t + deep * 1.6 * .018 * (1 - np.exp(-t / .018))); v = v + np.sin(ph) * np.exp(-t / .045) * np.minimum(1, t / .002) * .34 * low
        v = v + band(v, 70, 210) * .9 * low + band(v, 1500, 5200) * .45 * tone                 # chest and crack: what a small loudspeaker can give
        e = hold(v, .035); g = (e / e.max()) ** (-.56 * body); g = np.minimum(g, 14); v = v * g  # the spike comes down, the roar behind it comes up
        v = np.tanh(v / np.abs(v[:int(.05 * SR)]).max() * 2.4)
        # The noise of the range must not come up with the roar: from there it is let go.
        v *= np.exp(-np.maximum(0, t - .05) * (3.4 / long)) * np.minimum(1, (L - np.arange(L)) / (.25 * L)) ** 1.5; v[:12] *= np.linspace(0, 1, 12)
        res.append(v / np.abs(v).max() * .96)
    return res

def noise(f, pick, long, lift=1.0):
    """Handling: the loudest moments of a recording, laid at the times given. pick: [(from s, to s, at s, loudness)]."""
    d = read(os.path.join(M, f + '.wav')).mean(1); d = band(d, 110); out = np.zeros(int(long * SR))
    for a, b, at, vol in pick:
        c = d[int(a * SR):int(b * SR)].copy(); n = min(len(c), 200); c[:n] *= np.linspace(0, 1, n); c[-len(c) // 5:] *= np.linspace(1, 0, len(c[-len(c) // 5:])); c = c / np.abs(c).max(); e = hold(c, .02); c = np.tanh(c * np.minimum(6, (e / e.max()) ** -.35) * 1.3 * lift) * vol; i = int(at * SR); c = c[:len(out) - i]; out[i:i + len(c)] += c
    return [out / np.abs(out).max() * .9]

def chosen(n):
    """One of the takes picked by ear, from where it begins."""
    d = read(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'chosen', n + '.mp3')).mean(1); d = d / np.abs(d).max(); return d[max(0, np.flatnonzero(np.abs(d) > .1)[0] - 40):]
def even(x, like, v=.96):
    """As loud as the one it stands for, and never over the top."""
    w = int(.06 * SR); loud = lambda q: np.sqrt(np.convolve(q * q, np.ones(w) / w, 'valid').max()); want = loud(like); g = want / loud(x)
    for _ in range(6): g *= min(1.6, want / loud(np.tanh(x * g) * v))
    return np.tanh(x * g) * v
def over(n, L, k, long, real=.6):
    """A chosen shot laid over each of the recorded ones: the same gun every time, and never the same shot twice. k: the speed of the tape."""
    d = chosen(n); res = []
    for i, r in enumerate(L):
        q = k * (1, .975, 1.02, .99)[i % 4]; m = int(len(d) / q); x = np.interp(np.arange(m) * q, np.arange(len(d)), d)[:int(long * SR)]; y = np.zeros(int(long * SR)); y[:len(x)] = x; r = r[:len(y)]; a = max(0, np.flatnonzero(np.abs(r) > .1)[0] - 40); r = r[a:]; y[:len(r)] += r * real
        t = np.arange(len(y)) / SR; y *= np.exp(-np.maximum(0, t - .12) * (2.2 / long)) * np.minimum(1, (len(y) - np.arange(len(y))) / (.3 * len(y))) ** 1.5; y[:12] *= np.linspace(0, 1, 12); res.append(even(band(y, 32), L[i]))
    return res

# Every gun has a sound of its own: no two are made of the same pair of things.
# near and far recording | shots of it | seconds | crack, chest, air of the recording | where its thump lies (Hz) | the chosen take, its speed, how much of it | the gun's own ring (Hz, how much) | its action heard after the shot (speed, how loud) | loudness
GUNS = {
    'sentry':      ('AR-15/D_32P', 'AR-15/D_24P', 3, .80, 1.15, 1.0, 1.0, 72, 'rifle2', 1.08, .55, 1900, .5, 1.3, .10, .48),
    'frostfang':   ('Ruger Mark III/R_35P', 'AR-15/D_24P', 3, .75, 1.5, .7, .9, 96, 'rifle1', 1.22, .5, 3300, .9, 1.7, .10, .46),
    'dune':        ('Arisaka/E_25P', 'AK-47/C_27P', 3, .90, .8, 1.3, .9, 60, 'rifle1', .88, .55, 1150, .8, .95, .12, .52),
    'ghostline':   ('Walther PPQ/X_39P', 'Walther PPQ/X_31P', 3, .62, .6, .9, .5, 104, 'smg2', .82, .45, 720, 1.0, 1.9, .16, .44),
    'wraith':      ('CD/H_21P', 'CD/H_16P', 3, .70, .9, 1.1, .7, 84, 'shot1', 1.3, .4, 2500, 1.0, 1.5, .08, .47),
    'blackscale':  ('AK-47/C_28P', 'AK-47/C_31P', 3, .95, 1.0, 1.25, 1.0, 64, 'rifle2', .92, .5, 950, .6, .85, .14, .54),
    'goldmane':    ('Savage 10 .300 Blackout/T_27P', 'AK-47/C_36P', 3, 1.05, 1.15, 1.2, .8, 52, 'rifle2', .84, .5, 1750, 1.0, .75, .12, .55),
    'kodiak':      ('SKS/U_14P', 'AK-47/C_29P', 3, 1.0, 1.1, 1.5, .9, 57, 'shot2', .95, .5, 1450, .9, .8, .16, .55),
    'wasp':        ('PPSh/P_30P', 'PPSh/P_16P', 3, .52, 1.1, .8, .8, 92, 'smg1', 1.05, .5, 2900, .6, 1.6, .12, .47),
    'badger':      ('Bersa/F_47P', 'Bersa/F_41P', 3, .50, .9, 1.0, .7, 110, 'smg2', 1.2, .5, 1600, 1.0, 1.35, .18, .46),
    'sandviper':   ('Carl Gustav M45/G_31P', 'Carl Gustav M45/G_20P', 3, .48, 1.5, .7, .6, 122, 'pistol2', 1.4, .35, 4200, 1.0, 2.0, .14, .45),
    'anvil':       ('SKS/U_14P', 'SKS/U_19P', 3, 1.05, .85, 1.6, 1.0, 50, 'shot3', 1.0, .6, 480, .8, .65, .18, .56),
    'timberline':  ('Mosin Nagant/M_21P', 'AK-47/C_34P', 3, 1.15, 1.2, 1.4, 1.1, 62, 'sniper2', 1.35, .5, 1250, .8, .9, .14, .56),
    'hammerhead':  ('AK-47/C_28P', 'Mossberg/N_26P', 3, .85, 1.3, 1.1, .9, 76, 'shot1', 1.08, .55, 2150, .9, 1.1, .20, .54),
    'gatekeeper':  ('Nova/O_21P', 'Nova/O_17P', 2, 1.25, .8, 1.7, 1.0, 56, 'shotgun2', .97, .6, 800, .5, 1, 0, .56),
    'doorman':     ('Model 12/K_22P', 'Model 12/K_17P', 2, 1.05, .8, 1.5, .9, 74, 'shotgun1', 1.12, .55, 1350, .9, 1, 0, .54),
    'bulwark':     ('Nova/O_21P', 'Mossberg/N_26P', 2, 1.5, .55, 2.0, 1.1, 44, 'shotgun1', .8, .6, 420, 1.0, 1, 0, .57),
    'emberdrum':   ('Mossberg/N_30P', 'Mossberg/N_26P', 2, .95, .9, 1.5, .8, 66, 'shotgun2', 1.15, .5, 1050, .9, .7, .20, .55),
    'redliner':    ('Model 12/K_22P', '1917/B_16P', 2, .80, 1.5, 1.1, .8, 88, 'shot2', 1.25, .5, 2700, 1.0, 1.2, .18, .53),
    'fourfold':    ('CD/H_21P', 'Nova/O_17P', 2, 1.9, .7, 2.0, 1.2, 40, 'cannon1', 1.1, .7, 330, .9, 1, 0, .58),
    'longwatch':   ('Mosin Nagant/M_21P', 'Mosin Nagant/M_26P', 2, 2.3, 1.2, 1.5, 1.2, 60, 'sniper1', 1.06, .6, 1500, .5, 1, 0, .56),
    'pinewood':    ('Arisaka/E_25P', 'Arisaka/E_18P', 2, 1.9, .9, 1.3, 1.3, 68, 'sniper2', 1.0, .5, 900, .8, 1, 0, .54),
    'mossback':    ('Tikka/W_24P', 'Tikka/W_29P', 2, 2.1, .7, 1.5, 1.0, 54, 'sniper1', .84, .5, 620, .9, 1, 0, .54),
    'redkite':     ('Mosin Nagant/M_21P', 'Tikka/W_29P', 2, 2.8, .9, 2.0, 1.2, 42, 'cannon1', .95, .6, 1100, .5, 1, 0, .58),
    'vulcan':      ('1917/B_16P', '1917/B_24P', 2, 2.5, 1.4, 1.9, 1.0, 38, 'cannon', .88, .65, 380, .7, .6, .20, .59),
    'bluejay':     ('Savage 10 .300 Blackout/T_27P', 'Savage 10 .300 Blackout/T_17P', 2, 1.3, 1.3, 1.0, .9, 80, 'sniper2', 1.22, .45, 2300, .9, 1.25, .14, .52),
    'solstice':    ('Model 1894/L_23P', 'Tikka/W_24P', 3, 1.1, 1.0, 1.2, 1.0, 70, 'sniper1', 1.28, .5, 3600, .8, 1.4, .16, .52),
    'outlaw':      ('Marlin 336/I_22P', 'Marlin 336/I_17P', 2, 1.35, 1.0, 1.4, 1.2, 65, 'rifle1', .8, .5, 760, .9, 1, 0, .54),
    'thunderclap': ('1911/A_42P', '1911/A_34P', 2, 1.4, .8, 1.9, 1.1, 46, 'pistol2', .78, .6, 540, .9, .8, .14, .56),
    'cinder':      ('Smith & Wesson 642/V_27P', 'Ruger Single Six/S_11P', 2, 1.1, 1.6, 1.1, .9, 78, 'pistol1', 1.04, .6, 3000, 1.0, 1, 0, .53),
}
def gun(k, clack):
    near, far, n, long, tone, low, air, deep, take, tape, dose, ring, much, act, heard, loud = GUNS[k]; d = chosen(take); res = []; L = int(long * SR); t = np.arange(L) / SR
    w = int(.06 * SR); size = lambda q: np.sqrt(np.convolve(q * q, np.ones(w) / w, 'valid').max())
    at = list(GUNS).index(k); thick = (.35, 1.25, .7, 1.0)[at % 4]; dry = (1.9, .9, 1.35)[at % 3]                    # how close the walls are, and how soon it is over
    for i, r in enumerate(shot(near, far, n, long, tone, 1, low, air, thick, deep, 10 * at)):
        q = tape * (1, .975, 1.02)[i % 3]; x = np.interp(np.arange(int(len(d) / q)) * q, np.arange(len(d)), d)[:L]; y = np.zeros(L); y[:len(x)] = x * dose; y += r * (1 - dose * .5)
        y += band(y, ring * .78, ring * 1.28) * much * 1.6
        y += band(y, 2400) * max(-.75, (tone - 1) * 2.6) + band(y, None, 150) * max(-.6, (low - 1.3) * 1.5)          # bright or dull, thin or deep
        if heard: c = np.interp(np.arange(int(len(clack) / act)) * act, np.arange(len(clack)), clack); c = band(c, 900); c = c / np.abs(c).max(); g = int(.05 * SR); c = c[:max(0, L - g)]; y[g:g + len(c)] += c * heard * 1.4 * np.abs(y).max() * .5
        y *= np.exp(-np.maximum(0, t - .1) * (2.0 * dry / long)) * np.minimum(1, (L - np.arange(L)) / (.3 * L)) ** 1.5; y[:12] *= np.linspace(0, 1, 12); y = band(y, 30); g = loud / size(y)
        for _ in range(8): g *= min(1.5, loud / size(np.tanh(y * g) * .96))
        res.append(np.tanh(y * g) * .96)
    return res

if __name__ == '__main__':
    o = open(OUT, 'rb').read(); n = struct.unpack('<I', o[:4])[0]; was = {k: [o[4 + n + at:4 + n + at + l] for at, l in v] for k, v in json.loads(o[4:4 + n]).items()}
    clack = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], input=was['bolt'][0], capture_output=True, check=True).stdout, '<f4').astype(float)
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(4) as E: S = dict(zip(GUNS, E.map(lambda k: gun(k, clack), GUNS)))
    if os.environ.get('LOOK'):                                                              # where the noises are in the handling recordings
        for f in ['AR-15/D_5', 'AR-15/D_4', 'AR-15/D_13', 'AR-15/D_16', 'Nova/O_6', 'Mosin Nagant/M_14']:
            d = band(read(os.path.join(M, f + '.wav')).mean(1), 110); w = int(.05 * SR); q = np.abs(d[:len(d) // w * w]).reshape(-1, w).max(1); q /= q.max(); print(f, 'len %.2f' % (len(d) / SR), ' '.join('%.2f:%d' % (i * .05, v * 100) for i, v in enumerate(q) if v > .12))
        sys.exit()
    kept = {}
    if os.path.isdir(M):
        S['magout'] = noise('AR-15/D_5', [(1.18, 1.70, 0, 1)], .5)
        S['magin'] = noise('AR-15/D_4', [(.93, 1.02, 0, .4), (1.20, 1.42, .12, 1)], .36)
        S['bolt'] = noise('AR-15/D_13', [(.33, .50, 0, .7), (1.18, 1.40, .13, 1)], .36)
        S['dry'] = noise('AR-15/D_16', [(.33, .50, 0, 1)], .16)
        S['rack'] = noise('Nova/O_6', [(1.03, 1.60, 0, 1)], .55)
        S['turn'] = noise('Mosin Nagant/M_14', [(.58, 1.02, 0, .8), (3.18, 3.32, .42, .7), (3.46, 3.76, .54, 1), (4.03, 4.18, .80, .9)], .95)
    else:                                                                                   # without the handling recordings the noises stay as they are in the file
        kept = {k: v for k, v in was.items() if k in ('magout', 'magin', 'bolt', 'dry', 'rack', 'turn')}; assert len(kept) == 6
    head = {}; blob = b''; i = 0
    for k, L in S.items():
        head[k] = []
        for n, v in enumerate(L):
            raw = (np.clip(v, -1, 1) * 32767).astype('<i2').tobytes()
            z = subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', '-f', 'mp3', '-'], input=raw, capture_output=True, check=True).stdout
            head[k].append([len(blob), len(z)]); blob += z
            if EAR:
                os.makedirs(EAR, exist_ok=True); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-i', '-', os.path.join(EAR, '%s-%d.wav' % (k, n))], input=raw, check=True)
    for k, L in kept.items():
        head[k] = []
        for z in L: head[k].append([len(blob), len(z)]); blob += z
    j = json.dumps(head, separators=(',', ':')).encode(); open(OUT, 'wb').write(struct.pack('<I', len(j)) + j + blob); print(os.path.getsize(OUT) // 1024, 'KB', {k: len(v) for k, v in S.items()})
