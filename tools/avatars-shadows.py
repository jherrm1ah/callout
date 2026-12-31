"""python3 -I tools/avatars-shadows.py <picture>  ->  game/assets/avatars-shadows.webp

Cuts the owner's second sheet of fifty (soldiers, ninjas and samurai: ten across, five down, as seen on a phone 1080 wide) into
square avatars in the order of shared/avatars.js. TOP is how far down its own card each face begins, in pixels of the picture."""
import os, sys
from PIL import Image, ImageFilter
K, N, A = 1080 / 973, 144, 82; X = [54.5 + 87.55 * i for i in range(10)]; Y = [354, 531, 707, 883, 1058]
TOP = [32] * 50; OUT = [1, 3, 8, 15, 16, 21, 22, 27, 28, 32, 33, 36, 42] # taken out by the owner, counted from 1
im = Image.open(sys.argv[1]).convert('RGB'); out = Image.new('RGB', (N * 10, N * 5))
for i, t in enumerate(TOP):
    if i + 1 in OUT: continue
    x, y = (X[i % 10] + 38.8) * K - A / 2, Y[i // 10] * K + t
    out.paste(im.resize((N, N), Image.LANCZOS, (x, y, x + A, y + A)).filter(ImageFilter.UnsharpMask(1.6, 60, 2)), (i % 10 * N, i // 10 * N))
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../game/assets/avatars-shadows.webp'); out.save(f, 'WEBP', quality=84, method=6); print(im.size, os.path.getsize(f) // 1000, 'KB')
