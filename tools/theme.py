#!/usr/bin/env python3
"""Plays the lobby's music with a real orchestra, sampled: game/assets/theme.bin (an mp3 with a stretch of overlap at both ends, so that it loops without a seam).
The tune is the game's own. Instruments: VSCO 2 Community Edition by Versilian Studios, CC0, https://github.com/sgossner/VSCO-2-CE
Usage: python3 -I tools/theme.py <VSCO-2-CE> [listening copy.wav]"""
import sys, os, re, glob, subprocess
import numpy as np
from scipy.signal import butter, sosfilt
SR = 44100; ROOT = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'game', 'assets', 'theme.bin')
BPM = 80; BEAT = 60 / BPM; BAR = 4 * BEAT; BARS = 24; LEN = int(round(BARS * BAR * SR)); PRE = int(.5 * SR); R = np.random.default_rng(3)
N = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}
def note(s): m = re.match(r'([A-G]#?)(-?\d)$', s); return N[m[1]] + 12 * (int(m[2]) + 1)
def rd(f): r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout; return np.frombuffer(r, '<f4').reshape(-1, 2).astype(float)
def f0(x, m):
    """Which octave of note m this really is: the one whose row of overtones holds the most."""
    c = x.mean(1); c = c[int(.15 * SR):int(1.6 * SR)]; n = 1 << 17; s = np.abs(np.fft.rfft(c * np.hanning(len(c)), n)); best = (0, m)
    for o in (-12, 0, 12, 24):
        f = 440 * 2 ** ((m + o - 69) / 12); v = 0
        for k in range(1, 9):
            i = int(f * k * n / SR); w = max(2, int(i * .012)); v += np.sqrt(s[i - w:i + w + 1].max()) if i + w < len(s) else 0
            j = int(f * (k - .5) * n / SR); w = max(2, int(j * .012)); v -= .9 * np.sqrt(s[j - w:j + w + 1].max()) if j + w < len(s) else 0
        if v > best[0]: best = (v, m + o)
    return best[1] - m
class Inst:
    def __init__(s, d, pick, gain=1, hp=30):
        s.S = {}; s.gain = gain; s.n = 0
        for f in sorted(glob.glob(os.path.join(glob.escape(os.path.join(ROOT, d)), '*.wav'))):
            b = os.path.basename(f); m = re.search(r'_([A-G]#?-?\d)_', b)
            if m and re.search(pick, b): s.S.setdefault(note(m[1]), []).append(f)
        if not s.S: raise SystemExit('nothing in ' + d)
        s.buf = {}; K = sorted(s.S); off = [f0(s.load(k, 0), k) for k in K[::max(1, len(K) // 7)]]; s.off = max(set(off), key=off.count); s.hp = hp; print(d, 'octave', s.off, sorted(set(off)), len(K), 'notes')
    def load(s, k, i):
        f = s.S[k][i % len(s.S[k])]
        if f not in s.buf: x = rd(f); a = np.flatnonzero(np.abs(x).max(1) > np.abs(x).max() * .03); x = x[max(0, a[0] - 200):]; s.buf[f] = x / np.sqrt((x[:int(.9 * SR)] ** 2).mean() + 1e-12) * .1
        return s.buf[f]
    def play(s, m, long, vol=1, att=.01, rel=.3, cut=None):
        s.n += 1; k = min(s.S, key=lambda q: abs(q + s.off - m)); x = s.load(k, s.n); r = 2 ** ((m - k - s.off) / 12); n = min(int((long + rel) * SR), int((len(x) - 2) / r)); i = np.arange(n) * r; j = i.astype(int); w = (i - j)[:, None]; y = x[j] * (1 - w) + x[j + 1] * w
        t = np.arange(n) / SR; y = y * (np.minimum(1, t / att) * np.clip((n / SR - t) / rel, 0, 1) ** 1.3)[:, None] * vol * s.gain
        return sosfilt(butter(2, cut, 'lowpass', fs=SR, output='sos'), y, axis=0) if cut else y
dry = np.zeros((LEN, 2)); wet = np.zeros((LEN, 2))
def put(y, at, send=.35, pan=0, vol=1, jit=.006):
    """Everything wraps round: what rings on over the end is heard at the beginning."""
    i = int((at * BEAT + R.uniform(-jit, jit)) * SR) % LEN; y = y * np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.414 * vol; p = 0
    while p < len(y): n = min(len(y) - p, LEN - i); dry[i:i + n] += y[p:p + n]; wet[i:i + n] += y[p:p + n] * send; p += n; i = 0

cel = Inst('Strings/Cello Section/susvib', 'v1_'); spi = Inst('Strings/Cello Section/spic', '_v2_'); vio = Inst('Strings/Violin Section/susVib', 'v1'); via = Inst('Strings/Viola Section/susvib', 'v1_'); cb = Inst('Strings/Solo Contrabass/SusVib', 'v1_'); cbs = Inst('Strings/Solo Contrabass/Spic', 'v1_')
hrn = Inst('Brass/F Horn/sus', 'v2_'); tbn = Inst('Brass/Tenor Trombone/sus', 'v2_'); tub = Inst('Brass/Tuba/sus', 'v2_'); pno = Inst('Keys/Upright Nr1', '_(pp|mf)_')
def hit(f, k=1, long=None):
    x = rd(os.path.join(ROOT, f)); a = np.flatnonzero(np.abs(x).max(1) > np.abs(x).max() * .05); x = x[max(0, a[0] - 60):]; n = int(len(x) / k); i = np.arange(n) * k; x = np.stack([np.interp(i, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1); x = x / np.abs(x).max() * .5
    if long: m = min(len(x), int(long * SR)); x = x[:m] * (np.linspace(1, 0, m) ** 1.6)[:, None]
    return x
G = 'VSCO 1 Percussion/drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_'; big = [hit(G + 'ff_%d.wav' % k, .78, 2.6) for k in (1, 2)]; mid = [hit(G + 'mf_1.wav', 1.05, 1.1), hit(G + 'f_1.wav', 1.15, 1.1)]; roll = hit('VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_roll2_cresc.wav', .8); cym = hit('VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_ff.wav', .7, 5)
M = lambda s: [note(x) for x in s.split()]
# Root, the notes of the strings, the high note. D minor: dark, slow, going somewhere.
CH = {'Dm': ('D2', 'D3 A3 D4 F4', 'A4'), 'Bb': ('A#1', 'D3 F3 A#3 F4', 'A#4'), 'F': ('F2', 'C3 F3 A3 F4', 'A4'), 'C': ('C2', 'C3 G3 C4 E4', 'G4'), 'Gm': ('G1', 'D3 G3 A#3 G4', 'D5'), 'A': ('A1', 'C#3 E3 A3 E4', 'C#5')}
WAY = ['Dm', 'Dm', 'Bb', 'Bb', 'Dm', 'F', 'Bb', 'C', 'Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'F', 'C', 'Bb', 'Gm', 'Dm', 'Dm']
LOUD = [.35] * 4 + [.5, .55, .6, .7] + [.8] * 4 + [.9, .95, 1, 1] + [1] * 4 + [.8, .6, .42, .35]
TUNE = [(8, 0, 3, 'D4'), (8, 3, 1, 'E4'), (9, 0, 4, 'F4'), (10, 0, 2, 'A4'), (10, 2, 2, 'G4'), (11, 0, 4, 'E4'), (12, 0, 3, 'D4'), (12, 3, 1, 'F4'), (13, 0, 2, 'A#4'), (13, 2, 2, 'A4'), (14, 0, 2, 'G4'), (14, 2, 2, 'A#4'), (15, 0, 4, 'A4'), (16, 0, 3, 'D5'), (16, 3, 1, 'C5'), (17, 0, 4, 'A#4'), (18, 0, 2, 'A4'), (18, 2, 2, 'C5'), (19, 0, 4, 'G4'), (20, 0, 3, 'F4'), (20, 3, 1, 'G4'), (21, 0, 4, 'D4'), (22, 0, 6, 'D4')]
for b, c in enumerate(WAY):
    root, mid4, high = CH[c]; r = note(root); L = LOUD[b]; t = b * 4; v = M(mid4)
    put(cb.play(r if r > 27 else r + 12, BAR * 1.05, .9 * L + .25, .25, .7), t, .25, .15); put(cel.play(r + 12, BAR * 1.05, .55 * L + .2, .3, .8), t, .4, .25)
    for i, m in enumerate(v): put((cel if m < 57 else via if m < 64 else vio).play(m, BAR * 1.03, (.24 + .34 * L) * (.9 if i else 1), .5, .9, 1400 + 4200 * L), t, .55, [-.1, .35, -.35, -.55][i])
    if b >= 12 and b < 22: put(vio.play(note(high), BAR * 1.03, .34 * L, .6, 1, 6500), t, .7, -.45)
    if 4 <= b < 22:                                                                                  # the figure that drives it, low strings, eight to the bar
        for k in range(16 if 12 <= b < 20 else 8):
            q = k if 12 <= b < 20 else k * 2; m = r + 12 + [0, 0, 7, 0, 0, 7, 12, 7, 0, 0, 7, 0, 12, 7, 0, 7][q % 16]; a = 1 if q % 4 == 0 else .6; put(spi.play(m, .16, .85 * a * L, .003, .16), t + q / 4, .22, .3)
            if q % 2 == 0: put(cbs.play(m - 12 if m - 12 > 27 else m, .2, .6 * a * L, .003, .2), t + q / 4, .15, .1)
    if b >= 8 and b < 22: put(tub.play(r + (12 if r < 31 else 0), BAR * .97, .5 * L, .12, .5, 1500), t, .4, .1)
    if b >= 12 and b < 20:
        for i, m in enumerate(v[:3]): put(tbn.play(m, BAR * .95, .36 * L, .08, .5, 3200), t, .5, .2 + .15 * i)
    # the drums: a heart at first, then a march
    if b < 4 or b >= 22: put(big[b % 2], t, .8, 0, .34); put(mid[0], t + .5, .6, .1, .16)
    else:
        for at, w, a in ([(0, 1, .75), (1.5, 0, .3), (2, 1, .45), (3.5, 0, .35)] if b < 12 else [(0, 1, 1), (.75, 0, .45), (1.5, 0, .55), (2, 1, .75), (2.75, 0, .4), (3, 0, .5), (3.5, 0, .6), (3.75, 0, .5)]): put(big[int(at) % 2] if w else mid[int(at * 2) % 2], t + at, .5, 0 if w else .25 * (-1) ** int(at * 4), a * (.3 + .55 * L))
for b, s, l, n in TUNE:
    L = LOUD[b]; put(hrn.play(note(n) - 12, l * BEAT * .98, .95 * L, .06, .45, 3800), b * 4 + s, .6, -.3)
    if b >= 12: put(hrn.play(note(n), l * BEAT * .98, .42 * L, .07, .5, 4200), b * 4 + s, .7, -.15)
    if 16 <= b < 20: put(vio.play(note(n), l * BEAT, .55, .12, .5), b * 4 + s, .6, -.5)
for b, s, n in [(0, 0, 'D4'), (0, 1.5, 'A4'), (0, 3, 'F4'), (1, 1, 'E4'), (1, 3, 'D4'), (2, 0, 'D4'), (2, 1.5, 'A#4'), (2, 3, 'A4'), (3, 1, 'F4'), (4, 0, 'D4'), (4, 1.5, 'A4'), (4, 3, 'F4'), (5, 1.5, 'C5'), (6, 0, 'A#4'), (6, 1.5, 'F4'), (7, 0, 'E4'), (7, 2, 'G4'), (22, 0, 'D4'), (22, 1.5, 'A4'), (22, 3, 'F4'), (23, 1, 'E4'), (23, 3, 'D4')]: put(pno.play(note(n), 2.6, .62, .003, 1.4, 3600), b * 4 + s, .9, .2); put(pno.play(note(n) - 12, 2.6, .3, .003, 1.4, 2600), b * 4 + s, .7, .2)
for b in (8, 12, 16, 20): n = min(len(roll), int(2 * BAR * SR)); put(roll[:n], b * 4 - n / SR / BEAT, .5, .2, .22 if b < 20 else .1); put(cym, b * 4, .6, -.2, .34 if b < 20 else .2)
# The hall: two and a half seconds, darker as it dies, round the loop as well.
n = int(3 * SR); t = np.arange(n) / SR; ir = R.standard_normal((n, 2)) * np.exp(-t * 2.6)[:, None]; lo = sosfilt(butter(1, 1800, 'lowpass', fs=SR, output='sos'), ir, axis=0); ir = ir * np.exp(-t * 3)[:, None] * .35 + lo; ir = sosfilt(butter(2, 130, 'highpass', fs=SR, output='sos'), ir, axis=0); ir[:int(.018 * SR)] *= .1; ir /= np.sqrt((ir ** 2).sum(0)); pad = np.zeros((LEN, 2)); pad[:n] = ir
mix = dry + np.fft.irfft(np.fft.rfft(wet, axis=0) * np.fft.rfft(pad, axis=0), LEN, axis=0) * 1.1
S = np.fft.rfft(mix, axis=0); f = np.fft.rfftfreq(LEN, 1 / SR); S *= ((1 / (1 + (28 / np.maximum(f, 1)) ** 4)) * (1 + .5 / (1 + (f / 90) ** 2)) * (1 - .32 * np.exp(-(np.log2(np.maximum(f, 1) / 330) ** 2) / .9)) * (1 + 1.1 / (1 + (2400 / np.maximum(f, 1)) ** 2)))[:, None]; mix = np.fft.irfft(S, LEN, axis=0)
mix *= 1 / np.percentile(np.abs(mix), 99.7); mix = np.tanh(mix * .95) * .9
q = np.sqrt((mix ** 2).mean(1)); print('loud in each bar:', ' '.join('%.2f' % np.sqrt((q[i * LEN // BARS:(i + 1) * LEN // BARS] ** 2).mean()) for i in range(BARS)))
full = np.concatenate([mix[-PRE:], mix, mix[:PRE]]); raw = (np.clip(full, -1, 1) * 32767).astype('<i2').tobytes()
z = subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', '-joint_stereo', '1', '-f', 'mp3', '-'], input=raw, capture_output=True, check=True).stdout; open(OUT, 'wb').write(z); print(len(z) // 1024, 'KB; loop from .25 s on,', LEN / SR, 's long')
if len(sys.argv) > 2: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ac', '2', '-ar', str(SR), '-i', '-', sys.argv[2]], input=raw, check=True)
