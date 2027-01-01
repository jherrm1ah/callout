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

def shot(near, far, n, long, tone=1.0, body=1.0, low=1.0, air=1.0, thick=1.0, deep=72):
    a, b = read(os.path.join(P, near + '.wav')), read(os.path.join(P, far + '.wav')); A, B = starts(a), starts(b); L = int(long * SR); res = []
    for k in range(n):
        x = np.zeros(L); s = A[k % len(A)]; c = a[s:s + L]; x[:len(c)] += c[:, k // len(A) % 2] if len(A) < n else c.mean(1)
        s = B[k % len(B)]; c = b[s:s + L]; y = np.zeros(L); y[:len(c)] = c.mean(1)
        x /= np.abs(x).max(); y /= np.abs(y).max(); v = band(x + y * .8 * air, 38)
        v = v + close(v, .95 * thick, k); t = np.arange(L) / SR; ph = 2 * np.pi * (deep * t + deep * 1.6 * .018 * (1 - np.exp(-t / .018))); v = v + np.sin(ph) * np.exp(-t / .045) * np.minimum(1, t / .002) * .34 * low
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

if __name__ == '__main__':
    S = {
        # what a gun sounds like: the near and the far recording, how many shots of it, how long
        'carbine': shot('AR-15/D_32P', 'AR-15/D_24P', 3, .8, 1.15),
        'rifle': shot('AK-47/C_28P', 'AK-47/C_31P', 4, .85, 1, 1, 1.25),
        'smg': shot('PPSh/P_30P', 'PPSh/P_16P', 4, .55, .9, 1, .9, .8),
        'heavy': shot('SKS/U_14P', 'SKS/U_19P', 4, .95, .85, 1.05, 1.6),
        'pump': shot('Nova/O_21P', 'Nova/O_17P', 2, 1.15, .8, 1.1, 1.7),
        'auto': shot('Mossberg/N_30P', 'Mossberg/N_26P', 2, 1.0, .9, 1.05, 1.5),
        'sniper': shot('Mosin Nagant/M_21P', 'Mosin Nagant/M_26P', 3, 1.7, 1.1, 1.1, 1.6, 1.2),
        'marksman': shot('Savage 10 .300 Blackout/T_27P', 'Tikka/W_24P', 2, 1.3, 1, 1.05, 1.3),
        'lever': shot('Marlin 336/I_22P', 'Marlin 336/I_17P', 2, 1.2, 1, 1.05, 1.4),
        'revolver': shot('Smith & Wesson 642/V_27P', '1911/A_34P', 2, 1.0, 1.1, 1.05, 1.5),
    }
    for k, (n, tape, long, real) in {'carbine': ('rifle', 1.06, .85, .6), 'rifle': ('rifle', .95, .95, .6), 'smg': ('smg', 1, .6, .8), 'heavy': ('roofgun', 1.06, 1.0, .6), 'pump': ('shotgun', .97, 1.3, .6), 'auto': ('shotgun', 1.05, 1.0, .6), 'sniper': ('sniper', 1, 2.6, .6), 'marksman': ('sniper', 1.15, 1.7, .6), 'lever': ('rifle', .84, 1.3, .7), 'revolver': ('pistol', .96, 1.1, .6)}.items(): S[k] = over(n, S[k], tape, long, real)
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
        o = open(OUT, 'rb').read(); n = struct.unpack('<I', o[:4])[0]; kept = {k: [o[4 + n + at:4 + n + at + l] for at, l in v] for k, v in json.loads(o[4:4 + n]).items() if k in ('magout', 'magin', 'bolt', 'dry', 'rack', 'turn')}; assert len(kept) == 6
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
