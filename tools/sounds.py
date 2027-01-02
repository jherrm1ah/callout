#!/usr/bin/env python3
"""Makes game/assets/sounds.bin out of real recordings: roof guns, boots, slides, clicks, aliens, the siren of the zone.
All sources are CC0 (free for any use):
  guns       https://github.com/buddingmonkey/FreeFirearmsSFXLibrary
  the rest   https://github.com/Robj1925/free-sfx-library (rubberduck's creature and RPG packs, Kenney's impact and interface packs)
  drums      https://github.com/sgossner/VSCO-2-CE (Versilian Studios)
  tools/chosen   run, slide, click, one roof gun, cannon, explosions, two aliens, bullets, rocket, flame, laser, crash, helicopter, the people and the shield, the win and its shout: made with ElevenLabs sound effects and picked by ear; NOT CC0, the terms of that account's plan apply
Usage: python3 -I tools/sounds.py <guns> <free-sfx-library> <VSCO-2-CE> [folder for listening copies]
The file is like shots.bin: length, JSON {name: [[at, bytes], ...]}, then the mp3s one after another."""
import sys, os, json, struct, subprocess, glob, importlib.util
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); GUNS, SFX, ORC = sys.argv[1:4]; EAR = sys.argv[4] if len(sys.argv) > 4 else None
q = importlib.util.spec_from_file_location('gunsounds', os.path.join(HERE, 'gunsounds.py')); GS = importlib.util.module_from_spec(q); q.loader.exec_module(GS)
SR = 44100; band = GS.band; R = np.random.default_rng(7); OUT = os.path.join(os.path.dirname(HERE), 'game', 'assets', 'sounds.bin')
C1 = 'sounds/lavender-cc0-sounds/80-CC0-creature-SFX/'; C2 = 'sounds/lavender-cc0-sounds/80-CC0-creature-sfx-2/'; KI = 'sounds/lavender-cc0-sounds/kenney_impactsounds/Audio/'; UI = 'sounds/kenney-interface-sounds/'; WA = 'sounds/lavender-cc0-sounds/40-cc0-water-splash-slime-sfx/'; RP = 'sounds/lavender-cc0-sounds/80-CC0-RPG-SFX/'

def rd(f, root=None):
    g = glob.glob(glob.escape(os.path.join(root or SFX, f)) + '.*'); g = [x for x in g if x.rsplit('.', 1)[1] in ('ogg', 'wav', 'mp3', 'flac')]
    if not g: raise SystemExit('missing ' + f)
    d = GS.read(g[0]).mean(1); a = np.flatnonzero(np.abs(d) > np.abs(d).max() * .02); d = d[max(0, a[0] - 60):]; return d / np.abs(d).max()
def pitch(x, k):
    """Like a tape run at k times the speed: lower is also longer and bigger."""
    n = int(len(x) / k); return np.interp(np.arange(n) * k, np.arange(len(x)), band(x, None, 20000 * min(1, 1 / k)) if k > 1 else x)
def lay(long, *L):
    o = np.zeros(int(long * SR))
    for x, at, vol in L:
        i = int(at * SR); c = x[:len(o) - i]; o[i:i + len(c)] += c * vol
    return o
def drive(x, k): return np.tanh(x / np.abs(x).max() * k) / np.tanh(k)
def fade(x, a=.002, b=.08):
    n, m = int(a * SR), min(len(x), int(b * SR)); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 1.5; return x
def top(x, v=.95): return x / np.abs(x).max() * v
def room(x, long, wet, lo=150, hi=5000):
    n = int(long * SR); t = np.arange(n) / SR; i = band(R.standard_normal(n) * np.exp(-t * 6.9 / long), lo, hi); i /= np.sqrt((i ** 2).sum()); y = np.zeros(len(x) + n); m = 1 << int(np.ceil(np.log2(len(y)))); w = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(i, m), m)[:len(y)]; y[:len(x)] = x; return y + w * wet
def sub(long, f0, f1, fall): t = np.arange(int(long * SR)) / SR; return np.sin(2 * np.pi * (f1 * t + (f0 - f1) / 18 * (1 - np.exp(-18 * t)))) * np.exp(-t * fall) * np.minimum(1, t * 300)
def hiss(long, lo, hi, env): n = int(long * SR); t = np.arange(n) / SR; return band(R.standard_normal(n), lo, hi) * env(t)
def warble(x, hz, deep): t = np.arange(len(x)) / SR; return x * (1 - deep + deep * np.sin(2 * np.pi * hz * t) ** 2)

GS.P = os.path.join(GUNS, 'Prepared SFX'); S = {}
def deep(L, k, long, *more):
    """A bigger gun than the one on the range: slower tape, more weight, the breech going round after it."""
    o = []
    for x in L: y = lay(long, (pitch(x, k), 0, 1), (sub(.5, 130, 42, 9), 0, .5), *more); o.append(top(fade(np.tanh(top(y) * 1.5), .0005, .2)))
    return o
metal = lambda n, k, i=0: pitch(rd(KI + 'impactMetal_%s_%03d' % (n, i)), k)
S['shot'] = deep(GS.shot('AK-47/C_28P', 'SKS/U_19P', 4, .62, .95, 1.1, 1.5), .84, .6, (metal('light', 1.2), .05, .1))
S['cannon'] = deep(GS.shot('Mosin Nagant/M_21P', 'Mosin Nagant/M_26P', 3, .8, .8, 1.1, 1.8, 1.3), .66, 1.05, (metal('medium', .7), .09, .2), (metal('heavy', .8), .2, .16))
# The heavy machine guns: bigger rounds than the one that comes with every car, the bolt coming back after each, short enough to follow one another.
S['heavy'] = deep(GS.shot('Mosin Nagant/M_26P', 'AK-47/C_28P', 4, .7, 1.35, 1.15, .95, 1.2), .8, .5, (metal('medium', .95), .055, .16), (metal('light', .8), .1, .12))
S['scatter'] = deep(GS.shot('Nova/O_21P', 'Mossberg/N_26P', 2, 1.0, .9, 1.15, 1.8, 1.3), .76, 1.2, (metal('medium', .8, 1), .42, .22), (metal('medium', .95, 2), .55, .24))
S['rail'] = [top(fade(np.tanh(1.3 * lay(1.5, (x, 0, 1), (hiss(1.2, 1800, 9000, lambda t: np.exp(-t * 7)), 0, .3), (np.sin(2 * np.pi * np.cumsum(190 + 900 * np.exp(-np.arange(int(1.3 * SR)) / SR * 5)) / SR) * np.exp(-np.arange(int(1.3 * SR)) / SR * 3.6), .01, .16))), .0005, .3)) for x in GS.shot('Tikka/W_24P', 'Tikka/W_24P', 2, 1.4, 1.2, 1.1, 1.5)]

# Boots: the sole of a real step, a little gear moving with it; the run is the same with more weight.
for name, src, k, lo in [('step', 'concrete', .86, 1), ('stepgrass', 'grass', .84, .8), ('stepsnow', 'snow', .84, .7)]:
    S[name] = [top(fade(lay(.3, (pitch(rd(KI + 'footstep_%s_%03d' % (src, i)), k), 0, 1), (sub(.12, 120, 62, 34), 0, .5 * lo), (pitch(rd(RP + 'item_misc_0%d' % (1 + i)), .9) if os.path.exists(os.path.join(SFX, RP, 'item_misc_0%d.ogg' % (1 + i))) else np.zeros(9), .03, .05)), .001, .08), .9) for i in range(5)]
S['gravel'] = [top(fade(lay(.28, (pitch(rd(KI + 'footstep_snow_%03d' % i), 1.1), 0, .8), (band(pitch(rd(KI + 'footstep_concrete_%03d' % i), .9), 300), 0, .6), (sub(.1, 120, 62, 34), 0, .35)), .001, .07), .9) for i in range(4)]
# A slide: the boot goes out, cloth and grit drag over the ground, and the weight comes to rest.
def slide(seed, lo, hi):
    global R; R = np.random.default_rng(seed); n = int(.85 * SR); t = np.arange(n) / SR; g = np.zeros(n)
    for _ in range(420): i = int(min(.78, R.beta(1.3, 2.2) * .85) * SR); m = int(R.uniform(.002, .012) * SR); m = min(m, n - i); g[i:i + m] += R.standard_normal(m) * np.exp(-np.arange(m) / (m * .3)) * R.uniform(.2, 1)
    e = np.minimum(1, t / .05) * np.exp(-np.maximum(0, t - .2) * 4.2); drag = band(R.standard_normal(n), lo, hi) * e * (.8 + .2 * np.sin(t * 61 + np.sin(t * 17) * 3))
    return top(fade(lay(.85, (top(drag), 0, .62), (top(band(g, 700, 7000)), 0, .38), (S['step'][seed % 5], 0, .55), (sub(.2, 110, 50, 20), 0, .4), (pitch(rd(KI + 'impactSoft_medium_%03d' % (seed % 5)), .8), .03, .4)), .002, .2), .9)
S['slide'] = [slide(k, 260, 2600) for k in range(3)]
S['land'] = [top(fade(lay(.45, (S['step'][i], 0, .9), (S['step'][i + 2], .035, .8), (pitch(rd(KI + 'impactSoft_heavy_%03d' % i), .75), 0, .8), (sub(.2, 120, 45, 16), 0, .5)), .001, .12)) for i in range(2)]
CARPET = [i for i in range(5) if os.path.exists(os.path.join(SFX, KI, 'footstep_carpet_%03d.ogg' % i))]; S['rustle'] = [top(fade(band(pitch(rd(KI + 'footstep_carpet_%03d' % i), .8), 250), .01, .1), .8) for i in CARPET]

# The lobby and the sheets: small, dry, mechanical.
snap = lambda i, k: pitch(rd(KI + 'impactMetal_light_%03d' % i), k); tick = lambda f, k=1: pitch(rd(UI + f), k)
S['tap'] = [top(fade(lay(.09, (tick('click_004', .9), 0, .8), (tick('tick_002', .8), .004, .5), (sub(.06, 240, 110, 70), 0, .55)), .0005, .03), .8)]
S['page'] = [top(fade(lay(.3, (hiss(.26, 700, 6500, lambda t: np.sin(np.pi * np.minimum(1, t / .22)) ** 2 * .5), 0, .5), (tick('switch_007', 1.1), .05, .6), (sub(.12, 170, 70, 30), .05, .7)), .002, .08), .85)]
S['back'] = [top(fade(lay(.2, (tick('back_002', .8), 0, .9), (sub(.1, 130, 70, 36), 0, .6)), .001, .06), .8)]
S['pick'] = [top(fade(lay(.34, (snap(1, .8), 0, .35), (tick('switch_002', 1), 0, .7), (snap(3, 1.25), .085, .3), (sub(.14, 180, 62, 26), 0, .6)), .001, .1), .85)]
S['deny'] = [top(fade(lay(.3, (tick('error_008', .8), 0, .8), (tick('error_008', .7), .1, .8)), .001, .06), .75)]
def drum(f, k=1): return pitch(rd(f, ORC), k)
GI = 'VSCO 1 Percussion/drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_'; CY = 'VSCO 1 Percussion/varMetal/Cymbals/susp/'
S['go'] = [top(fade(room(lay(1.5, (drum(GI + 'ff_1', .8), .1, 1), (metal('heavy', .55), 0, .5), (metal('heavy', .8, 2), .1, .35), (sub(1.1, 110, 34, 4), .1, .9), (hiss(.4, 400, 5000, lambda t: np.minimum(1, t / .1) ** 2 * np.exp(-np.maximum(0, t - .1) * 9)), 0, .25)), .9, .5)[:int(2.1 * SR)], .001, .7))]

# Aliens. Small recordings on a slower tape, two or three at once, so that nothing in it is a person or a dog any more.
def voice(a, ka, b, kb, long, *more, far=.5, dirt=2.2, lo=60):
    x, y = pitch(rd(a), ka), pitch(rd(b), kb); return top(fade(room(drive(band(lay(long, (x, 0, 1), (y, .015, .7), *more), lo), dirt), far, .28)[:int((long + far * .6) * SR)], .003, .25))
S['roar'] = [voice(C2 + 'roar_04', .62, C1 + 'monster_0%d' % k, .6, 1.5, (sub(1.2, 90, 38, 2.6), 0, .5), far=.9) for k in (3, 6)]
S['growl'] = [voice(C1 + 'roar_02', .7, C2 + 'grunt_0%d' % k, .55, 1.2, far=.5) for k in (7, 9)]
S['rasp'] = [voice(C2 + 'monster_%d' % a, .8, C1 + 'spit_0%d' % b, .6, .9, (hiss(.7, 1800, 8000, lambda t: np.minimum(1, t * 9) * np.exp(-t * 5)), 0, .35), dirt=1.5, lo=200) for a, b in ((16, 1), (18, 2), (13, 1))]
S['shriek'] = [voice(C1 + 'scream_02', .78, C2 + 'monster_%d' % k, .8, 1.0, far=.8, dirt=2.6, lo=180) for k in (17, 18)]
S['wail'] = [top(fade(warble(voice(C1 + 'alien_0%d' % k, .55, C2 + 'weird_06', .6, 1.3, far=1.2, dirt=1.6, lo=150), 9, .35), .03, .4)) for k in (2, 3)]
S['gurgle'] = [voice(C1 + 'burble_0%d' % k, .7, C2 + 'slime_08', .6, 1.2, dirt=1.6) for k in (1, 2)]
S['groan'] = [voice(C2 + 'die_0%d' % k, .62, C1 + 'monster_06', .55, 1.3, (sub(.5, 80, 36, 6), .5, .5), far=.7) for k in (2, 3)]
S['spat'] = [top(fade(lay(.45, (pitch(rd(C1 + 'spit_0%d' % k), .8), 0, .8), (pitch(rd(C2 + 'slime_0%d' % (k + 1)), .8), 0, .7), (sub(.14, 200, 70, 24), 0, .5)), .001, .12)) for k in (1, 3)]
S['splash'] = [top(fade(lay(.9, (pitch(rd(C2 + 'slime_0%d' % k), .62), 0, .9), (pitch(rd(KI + 'impactSoft_heavy_%03d' % k), .7), 0, .7), (hiss(.8, 1500, 8000, lambda t: np.minimum(1, t * 30) * np.exp(-t * 4.5) * (.6 + .4 * np.abs(np.sin(t * 90)))), .03, .25)), .001, .3)) for k in (1, 3, 4)]
S['sizzle'] = [top(fade(warble(hiss(.9, 2200, 9500, lambda t: np.minimum(1, t * 25) * np.exp(-t * 3.6)), 17, .6), .002, .3), .8)]
S['bolt'] = [top(fade(lay(.6, (np.sin(2 * np.pi * np.cumsum(160 + 1500 * np.exp(-np.arange(int(.5 * SR)) / SR * 13)) / SR + 2.2 * np.sin(2 * np.pi * 73 * np.arange(int(.5 * SR)) / SR)) * np.exp(-np.arange(int(.5 * SR)) / SR * 9), 0, .7), (hiss(.4, 900, 7000, lambda t: np.exp(-t * 16)), 0, .5), (sub(.3, 180, 48, 12), 0, .7)), .0006, .15))]
S['claw'] = [top(fade(lay(.5, (pitch(rd(RP + 'blade_0%d' % k), .8), 0, .5), (pitch(rd(KI + 'impactMetal_medium_%03d' % k), .62), .02, .5), (hiss(.25, 900, 5200, lambda t: np.minimum(1, t * 60) * np.exp(-t * 16)), .02, .5), (sub(.25, 150, 50, 14), .02, .7)), .001, .12)) for k in (1, 2, 3)]
S['stomp'] = [top(fade(lay(.6, (sub(.55, 105, 34, 8), 0, 1), (pitch(rd(KI + 'impactSoft_heavy_%03d' % k), .5), 0, .8), (pitch(rd(KI + 'footstep_snow_%03d' % k), .55), .01, .4)), .001, .2)) for k in (0, 1)]

# The zone: a civil defence siren, two rotors a fourth apart, far off over the land.
def siren(long):
    n = int(long * SR); t = np.arange(n) / SR; f = 430 * (1 - .5 * np.exp(-t * 1.9)) * np.where(t > long - 2.4, np.exp(-(t - long + 2.4) * .42), 1); o = np.zeros(n)
    for r, d in ((1, 0), (1.3348, .07), (1.004, .2)):
        p = 2 * np.pi * np.cumsum(f * r) / SR + d; o += sum(np.sin(p * k) / k ** 1.25 for k in (1, 2, 3, 4, 5, 7))
    e = np.minimum(1, t / .5) * np.minimum(1, (long - t) / 1.6); o = band(o * e, 220, 3000); return top(fade(room(o, 2.4, .9, 200, 2600)[:int((long + 1) * SR)], .05, 1.0), .9)
S['siren'] = [siren(5)]
S['wall'] = [top(fade(room(lay(2.2, (drum(GI + 'ff_2', .7), 0, 1), (sub(1.8, 70, 29, 1.9), 0, .9), (drum(CY + 'susp_hit_softmall_f', .6), 0, .25)), 1.8, .6)[:int(3 * SR)], .001, 1.2))]
S['pulse'] = [top(fade(lay(.5, (sub(.3, 78, 46, 13), 0, 1), (sub(.3, 66, 40, 13), .17, .7)), .002, .1), .9)]

# Picked by ear: the run, the slide and the click of the menus (tools/chosen). They take the place of the ones above, which stay as their grounds.
def chosen(n): d = GS.read(os.path.join(HERE, 'chosen', n + '.mp3')).mean(1); return d / np.abs(d).max()
even = GS.even
def feet(x, n):
    """Single steps out of a run: where it gets loud at once after a quiet moment, and stays alone for a quarter of a second."""
    k = int(.005 * SR); e = np.sqrt(np.add.reduceat(x * x, np.arange(0, len(x) - k, k)) / k); at = []
    for i in range(12, len(e) - 50):
        if e[i] > .12 * e.max() and e[i] > 4 * e[i - 8:i - 1].mean() and (not at or i - at[-1] > 24): at.append(i)
    good = [i for i, j in zip(at, at[1:] + [len(e)]) if j - i >= 48]; good.sort(key=lambda i: -e[i:i + 6].max()); return [fade(x[max(0, i * k - int(.004 * SR)):i * k + int(.235 * SR)], .001, .07) for i in sorted(good[:n])]
run = feet(chosen('run'), 8); assert len(run) == 8; old = S['step'][0]; ground = {k: S[k] for k in ('stepgrass', 'stepsnow', 'gravel')}
S['step'] = [even(x, old) for x in run]
for k, lp, dry in (('stepgrass', 2200, .6), ('stepsnow', 1800, .55), ('gravel', 4200, .7)): S[k] = [even(fade(lay(.3, (top(band(x, None, lp)), 0, dry), (ground[k][i % len(ground[k])], .004, .8)), .001, .08), ground[k][0]) for i, x in enumerate(run[:5])]
was = S['slide'][0]; d = chosen('slide'); a = np.flatnonzero(np.abs(d) > .04)[0]; S['slide'] = [even(fade(pitch(d[a:a + int(.82 * SR)], k), .004, .12), was) for k in (1, .95, 1.06)]
c = chosen('click')[int(.034 * SR):int(.29 * SR)]   # without the quiet moment before it: a finger must not wait
for k, v in (('tap', 1), ('page', .92), ('back', .84)): S[k] = [even(fade(pitch(c, v), .0005, .08), S['tap'][0] if k == 'tap' else S[k][0])]

# The guns on the roof, explosions, the two big voices of the aliens.
S['shot'] = GS.over('roofgun', S['shot'], 1, .8); S['cannon'] = GS.over('cannon', S['cannon'], .96, 1.5)
S['blast'] = [top(fade(np.tanh(top(GS.chosen('blast%d' % k)[:int(2.6 * SR)]) * 1.6), .0005, .9)) for k in (1, 2)]
def cry(n, k, a, long): return top(fade(pitch(GS.chosen(n), k)[int(a * SR):int((a + long) * SR)], .012, .35))
S['roar'] = [even(cry('alien%d' % i, .84, 0, 2.3), S['roar'][0]) * .7 for i in (1, 2)]; S['shriek'] = [even(cry('alien%d' % i, 1.16, a, 1.5), S['shriek'][0]) for i, a in ((1, .25), (2, .9))]
# Won: one drum and the brass, and on the second hit the whole squad shouts it.
win = top(GS.chosen('win')[:int(4.2 * SR)]); S['won'] = [top(fade(win, .002, 1.2), .9)]
w1, w2 = [top(band(GS.chosen('word%d' % k), 90)) for k in (1, 2)]; crowd = lay(2.0, (w1, 0, 1), (w2, .018, .7), (pitch(w1, .93), .03, .6), (pitch(w2, 1.07), .042, .45), (pitch(w2, .88), .055, .4)); crowd = top(room(drive(top(crowd), 1.5), 1.5, .5, 200, 5000))
S['win'] = [top(fade(np.tanh(lay(4.4, (win * np.interp(np.arange(len(win)) / SR, [0, .9, 1.05, 2.3, 3], [1, 1, .6, .6, .9]), 0, .75), (crowd, .95, 1.0)) * 1.15), .002, 1.1), .95)]

# The fight: hits, bullets going by, the weapons of the cars, crashes. like(): as loud as the made sound it replaces.
def like(x, loud, k=1): t = np.arange(int(.25 * SR)) / SR; return even(x, np.sin(2 * np.pi * 300 * t) * loud * 2 ** .5) * k
plate = lambda n, k, i=0: pitch(rd(KI + 'impactPlate_%s_%03d' % (n, i)), k); glass = lambda n, k, i=0: pitch(rd(KI + 'impactGlass_%s_%03d' % (n, i)), k)
S['tick'] = [like(top(fade(lay(.11, (snap(i, 1.5), 0, .6), (tick('tick_002', 1), 0, .7), (sub(.06, 320, 150, 60), 0, .5)), .0004, .05)), .2) for i in (0, 2)]
S['whack'] = [like(top(fade(lay(.24, (pitch(rd(KI + 'impactPunch_heavy_%03d' % i), .85), 0, 1), (plate('light', 1.1, i % 3), .002, .35), (sub(.16, 170, 62, 22), 0, .6)), .0005, .09)), .45) for i in (0, 1, 3)]
S['shatter'] = [like(top(fade(lay(.7, (plate('heavy', .8, i), 0, .8), (glass('heavy', .9, i), .01, .8), (glass('medium', 1.15, i), .07, .45), (glass('light', 1.3, i), .15, .3), (sub(.2, 160, 60, 16), 0, .5)), .0005, .25)), .24) for i in (0, 2)]
S['kill'] = [like(top(fade(room(lay(.9, (metal('heavy', .62, 2), 0, .8), (plate('heavy', .55, 1), .004, .6), (sub(.7, 150, 40, 6), 0, 1), (snap(1, 1.1), .09, .35)), .7, .3)[:int(1.2 * SR)], .0005, .5)), .5)]
S['chip'] = [like(top(fade(lay(.3, (pitch(rd(KI + 'impactMining_%03d' % i), 1.15), 0, 1), (pitch(rd(RP + 'stones_0%d' % (1 + i)), 1.2), .02, .4), (hiss(.1, 1500, 9000, lambda t: np.exp(-t * 60)), 0, .5)), .0004, .1)), .28) for i in range(3)]
S['plink'] = [like(top(fade(lay(.4, (metal('light', .95, i), 0, .8), (plate('light', .8, i), 0, .7), (hiss(.08, 2000, 9000, lambda t: np.exp(-t * 90)), 0, .4)), .0004, .15)), .2) for i in (0, 2, 4)]
def whizz(n): d = chosen(n); i = int(np.argmax(np.convolve(d * d, np.ones(2205) / 2205, 'same'))); return fade(d[max(0, i - int(.09 * SR)):i + int(.26 * SR)], .004, .14)
S['zip'] = [like(top(pitch(whizz(n), k)), .26) for n, k in (('zip1', 1), ('zip2', 1), ('zip1', 1.17), ('zip2', .88))]
S['rocket'] = [like(top(fade(GS.chosen('rocket%d' % k)[:int(1.9 * SR)], .0005, .9)), .49) for k in (1, 2)]
S['flame'] = [like(top(fade(chosen('flame')[int(a * SR):int((a + .52) * SR)], .04, .16)), .23) for a in (1, 1.9, 2.8, 3.6)]
S['beam'] = [like(top(fade(GS.chosen('beam%d' % k)[:int(.34 * SR)], .0005, .16)), .24) for k in (1, 2)]
wreck = GS.chosen('crash'); S['crunch'] = [like(top(fade(pitch(wreck, k)[:int(1.5 * SR)], .0005, .6)), .5) for k in (1, .9, 1.1)]
S['slam'] = [like(top(fade(room(lay(1.2, (metal('heavy', .5, i), 0, 1), (plate('heavy', .6, i), 0, .7), (sub(.6, 110, 38, 8), 0, .8)), .8, .3)[:int(1.5 * SR)], .0005, .5)), .5) for i in (0, 3)]
S['load'] = [like(top(fade(GS.chosen('belt')[:int(1.9 * SR)], .0005, .3)), .24)]      # the belt goes in, the cover comes down, the bolt
S['shell'] = [like(top(fade(GS.chosen('shell')[:int(1.3 * SR)], .0005, .5)), .5)]      # the loader of the tank
S['empty'] = [like(top(fade(lay(.14, (snap(3, 1.6), 0, .6), (tick('switch_007', 1.2), .004, .8)), .0004, .06)), .2)]

# The people: hit, knocked down (m, f: a man, a woman), pulled back up, a bandage, and the shield that comes up and goes out.
for g in 'mf':
    S['hit' + g] = [like(top(chosen('hit%s%d' % (g, k))), .26) for k in (1, 2, 3, 4)]; S['down' + g] = [like(top(chosen('down%s%d' % (g, k))), .34) for k in (1, 2)]
for k, v in (('revive', .3), ('heal', .26), ('shieldon', .34), ('shieldoff', .32)): S[k] = [like(top(chosen(k)), v)]

# What goes on and on. The end runs into the beginning: the first half second comes once more at the end, and the game loops inside that (long, in LOOP of gun.js).
def loop(x, long, over=.6):
    n, m = int(long * SR), int(over * SR); x = x[:n + m].copy(); t = np.linspace(0, np.pi / 2, m); y = x[:n].copy(); y[:m] = x[:m] * np.sin(t) + x[n:n + m] * np.cos(t); return np.concatenate([y, y[:int(.5 * SR)]])
LONG = {'heli': 9.0, 'war': 20.0, 'tank': 8.0, 'tracks': 4.0, 'ship': 9.0}
def steady(x): n = int(.5 * SR); return x / (np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same')) + 1e-3)      # the same loudness all along
S['tank'] = [top(loop(band(chosen('tank')[int(5 * SR):], 28, 7000), LONG['tank']), .6)]; S['tracks'] = [top(loop(steady(band(chosen('tracks'), 60, 9000))[int(9.6 * SR):], LONG['tracks']), .6)]; S['ship'] = [top(loop(band(chosen('ship')[int(5 * SR):], 28, 7000), LONG['ship']), .6)]
S['heli'] = [top(loop(band(chosen('heli')[int(8 * SR):], 30, 7000), LONG['heli']), .6)]
S['war'] = [top(loop(np.tile(rd('sounds/redeclipse-ambience/war_distant'), 3), LONG['war']), .6)]

if __name__ == '__main__':
    head = {}; blob = b''
    for k, L in S.items():
        head[k] = []
        for n, v in enumerate(L):
            raw = (np.clip(v, -1, 1) * 32767).astype('<i2').tobytes(); rate = '96k' if k in ('shot', 'cannon', 'heavy', 'scatter', 'rail', 'tap', 'page', 'back', 'pick', 'step', 'win', 'won', 'blast') else '48k' if k in LONG else '64k'
            z = subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-f', 'mp3', '-'], input=raw, capture_output=True, check=True).stdout; head[k].append([len(blob), len(z)]); blob += z
            if EAR: os.makedirs(EAR, exist_ok=True); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-i', '-', os.path.join(EAR, '%s-%d.wav' % (k, n))], input=raw, check=True)
    j = json.dumps(head, separators=(',', ':')).encode(); open(OUT, 'wb').write(struct.pack('<I', len(j)) + j + blob); print(os.path.getsize(OUT) // 1024, 'KB', {k: '%dx%.2f' % (len(v), len(v[0]) / SR) for k, v in S.items()})
