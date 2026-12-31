"""python3 -I tools/banners-premium.py <soft> <chibi> <mixed> <samurai>  ->  game/assets/banners-<name>.webp, and the base colours for game/src/banner.js

Cuts the owner's four sheets of twenty (seen on a phone 1080 wide) into strips three times as wide as they are high, with the face or
the car in them, and packs each sheet four across, five down."""
import os, sys
from PIL import Image, ImageFilter
K, W, H = 1080 / 973, 312, 104
OUT = {2, 18, 21, 23, 25, 26, 28, 33, 37, 38, 39, 40, 44, 48, 50}  # the owner took these out again (counted from 1 over all four)
def even(a, b, n): return [a + (b - a) * i / (n - 1) for i in range(n)]
# name: (left edges, top edges, width and height of a card, how far down the strip begins: one for all, then the exceptions)
S = {'soft': (even(48.5, 757.5, 5), [585.5, 689, 794.5, 898], 166, 91, 6, {}),
     'chibi': (even(49.5, 754.5, 5), [590, 693.5, 797.5, 900], 169, 79, 22, {}),
     'mixed': (even(47.5, 713.5, 4), [457, 591.5, 727, 861.5, 996.5], 212, 121, 5, {3: 13, 5: 34, 6: 30, 7: 38, 8: 40, 14: 34, 15: 30, 16: 44, 17: 14}),
     'samurai': (even(49.5, 713.5, 4), [547.5, 644.5, 741.5, 838.5, 935.5], 210, 87, 8, {})}
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../game/assets')
for s, (f, (name, (X, Y, w, h, top, other))) in enumerate(zip(sys.argv[1:], S.items())):
    im = Image.open(f).convert('RGB'); out = Image.new('RGB', (W * 4, H * 5)); base = []
    for i in range(20):
        x, y = (X[i % len(X)] + 1) * K, (Y[i // len(X)] + other.get(i, top)) * K; b = (w - 2) * K
        t = im.resize((W, H), Image.LANCZOS, (x, y, x + b, y + b / 3)).filter(ImageFilter.UnsharpMask(1.4, 50, 2)); out.paste(t, (i % 4 * W, i // 4 * H))
        if s * 20 + i + 1 in OUT: out.paste((0, 0, 0), (i % 4 * W, i // 4 * H, i % 4 * W + W, i // 4 * H + H))
        base.append('%02x%02x%02x' % t.crop((6, 10, 90, H - 10)).resize((1, 1), Image.BOX).getpixel((0, 0)))
    p = os.path.join(D, 'banners-%s.webp' % name); out.save(p, 'WEBP', quality=82, method=6); print(' '.join(base)); print(name, os.path.getsize(p) // 1000, 'KB', file=sys.stderr)
