"""python3 -I tools/banners.py <picture>  ->  game/assets/banners.webp, and the base colour of each for game/src/banner.js

Cuts the owner's sheet of twenty name banners (four across, five down, as seen on a phone 1080 wide)."""
import os, sys
from PIL import Image
W, H = 312, 104; X = [57, 301, 545, 789]; Y = [655, 744, 833, 922, 1010]
im = Image.open(sys.argv[1]).convert('RGB'); out = Image.new('RGB', (W * 4, H * 5)); base = []
for i in range(20):
    x, y = X[i % 4], Y[i // 4]; out.paste(im.resize((W, H), Image.LANCZOS, (x + 1, y + 1, x + 232, y + 77)), (i % 4 * W, i // 4 * H))
    base.append('%02x%02x%02x' % im.crop((x + 60, y + 15, x + 110, y + 65)).resize((1, 1), Image.BOX).getpixel((0, 0)))
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../game/assets/banners.webp'); out.save(f, 'WEBP', quality=88, method=6); print(' '.join(base), os.path.getsize(f) // 1000, 'KB')
