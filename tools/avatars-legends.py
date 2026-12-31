"""python3 -I tools/avatars-legends.py <picture>  ->  game/assets/avatars-legends.webp

Cuts the owner's sheet of fifty characters (five across, ten down, as seen on a phone 1080 wide) into square avatars, ten
across, in the order of shared/avatars.js. MID is where each face is in its own card, in half pixels."""
import os, sys
from PIL import Image, ImageFilter
K, N, H = 1080 / 973, 144, 74; Y = [302, 406, 509, 613, 716, 819, 921, 1022, 1123, 1224]; X = [81, 245, 409, 574, 738]
MID = [170, 165, 165, 160, 178, 180, 160, 165, 160, 165, 170, 175, 165, 178, 178, 170, 183, 170, 173, 195, 170, 178, 165, 185, 167, 175, 165, 142, 178, 167, 170, 173, 172, 175, 172, 175, 172, 150, 172, 180, 172, 165, 180, 185, 180, 172, 178, 170, 175, 178]
im = Image.open(sys.argv[1]).convert('RGB'); out = Image.new('RGB', (N * 10, N * 5))
for i, m in enumerate(MID):
    x, y = X[i % 5] * K + m / 2 - H / 2, Y[i // 5] * K + 2
    out.paste(im.resize((N, N), Image.LANCZOS, (x, y, x + H, y + H)).filter(ImageFilter.UnsharpMask(1.6, 70, 2)), (i % 10 * N, i // 10 * N))
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../game/assets/avatars-legends.webp'); out.save(f, 'WEBP', quality=84, method=6); print(os.path.getsize(f) // 1000, 'KB')
