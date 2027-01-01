#!/usr/bin/env python3
"""Turns clean spoken lines into radio traffic and packs them into game/assets/radio.bin (read by game/src/radio.js).
The lines are our own, spoken by made-up voices (ElevenLabs). Usage: python3 -I tools/radio.py tools/chosen/voice [folder for listening copies]
What makes it a radio: nothing under 320 or over 3800 Hz, pressed hard and a little broken, hiss underneath, and the click of the key before and after."""
import sys, os, json, struct, subprocess
import numpy as np
from scipy.signal import butter, sosfilt
SR = 22050; SRC = sys.argv[1]; EAR = sys.argv[2] if len(sys.argv) > 2 else None
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'game', 'assets', 'radio.bin')
NEAR = {'contact', 'fire', 'down', 'bomb', 'boom', 'freed', 'intel', 'ramp', 'gate', 'shut', 'dark', 'lights', 'close'}      # spoken in the field: rougher than Command
CLEAN = {'first', 'double', 'triple', 'four', 'unstop', 'ten', 'five', 'one', 'zone', 'final'}      # the announcer: no radio, a big voice close to the ear
rnd = np.random.default_rng(7)

def read(f, SR=SR):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
def band(x, lo, hi, n=4): return sosfilt(butter(n, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def level(x, sec):
    """Loudness as it goes, over a window of `sec`."""
    n = int(SR * sec); return np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same')) + 1e-5
def radio(x, rough):
    on = np.flatnonzero(level(x, .02) > .012); x = x[max(0, on[0] - int(.03 * SR)):on[-1] + int(.08 * SR)]; x = band(x, 320, 3900, 3)
    x = x / (level(x, .3) + .05) * .2; x = x + .5 * band(x, 1500, 3600, 1); x = np.tanh(x * (2 if rough else 1.5)) * .7; x = band(x, 300, 4000, 3)
    a, b = int(.13 * SR), int(.2 * SR); y = np.concatenate([np.zeros(a), x, np.zeros(b)]); n = len(y); hiss = band(rnd.normal(size=n), 500, 3600, 2); hiss /= np.abs(hiss).max(); w = np.convolve(rnd.random(n // 400 + 2), [.3, .4, .3], 'same').repeat(400)[:n]
    bed = np.full(n, .008 if rough else .006); k = int(.05 * SR); bed[:a] = .1; bed[-b:-b + 3 * k] = .22      # the burst when the key is let go
    y = y + hiss * bed * (.6 + .8 * w) * 2
    for at, p in ((int(.012 * SR), .5), (n - b + 3 * k, .4)): m = int(.012 * SR); t = np.arange(m) / SR; y[at:at + m] += p * np.sin(2 * np.pi * 1150 * t) * np.exp(-t * 420)
    f = int(.006 * SR); y[:f] *= np.linspace(0, 1, f); y = y[:n - b + 4 * k]; y[-f:] *= np.linspace(1, 0, f); return np.clip(y / np.abs(y).max() * .92, -1, 1)
def announcer(x, sr=44100):
    """Pressed evenly, a little chest and a little edge, and a short dark hall behind."""
    f = lambda lo, hi, q: sosfilt(butter(2, [lo, hi], 'bandpass', fs=sr, output='sos'), q); n = int(sr * .02); e = np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same')); on = np.flatnonzero(e > .012); x = x[max(0, on[0] - int(.01 * sr)):on[-1] + int(.12 * sr)]
    n = int(sr * .12); x = f(70, 15000, x); x = x / (np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same')) + .06) * .2; x = np.tanh((x + .35 * f(90, 240, x) + .25 * f(2500, 6000, x)) * 1.5); k = int(.55 * sr); t = np.arange(k) / sr; hall = f(200, 3200, rnd.normal(size=k)) * np.exp(-t * 9) * (t > .018)
    y = np.concatenate([x, np.zeros(k)]); w = np.convolve(x, hall); w = np.pad(w, (0, len(y) - len(w)))[:len(y)]; w /= np.abs(w).max(); y = y + .13 * w; y[-int(.1 * sr):] *= np.linspace(1, 0, int(.1 * sr)); return np.tanh(y / np.abs(y).max() * 1.5) / np.tanh(1.5) * .95
def mp3(x, SR=SR, rate='40k'):
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-map_metadata', '-1', '-write_xing', '0', '-f', 'mp3', '-'], input=x.astype('<f4').tobytes(), capture_output=True, check=True).stdout

head, body = {}, b''
for f in sorted(os.listdir(SRC)):
    k, e = os.path.splitext(f)
    if e != '.mp3': continue
    clean = k in CLEAN; y = announcer(read(os.path.join(SRC, f), 44100)) if clean else radio(read(os.path.join(SRC, f)), k in NEAR); m = mp3(y, 44100, '80k') if clean else mp3(y); head[k] = [len(body), len(m)]; body += m; print(f'{k:8s} {len(y) / (44100 if clean else SR):.1f} s  {len(m)} bytes')
    if EAR: os.makedirs(EAR, exist_ok=True); open(os.path.join(EAR, k + '.mp3'), 'wb').write(m)
h = json.dumps(head, separators=(',', ':')).encode(); open(OUT, 'wb').write(struct.pack('<I', len(h)) + h + body); print(len(head), 'lines,', 4 + len(h) + len(body), 'bytes')
