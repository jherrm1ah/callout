"""Models, paints and bakes the lobby's display piece, Meridian: game/assets/show/meridian.glb. It is only looked at: one still shape and its glass, no moving parts.
python3 -m venv v && v/bin/pip install bpy numpy pillow xatlas && v/bin/python tools/meridian.py WORKDIR [shape | bake [SIZE [BaseColor,ORM,Normal]] | pack]
Centimetres while modelling: x to the right, y towards the muzzle, z up, the middle of the barrel at 0. Everything here is drawn by hand; no real maker's design, name or mark."""
import math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.path.abspath(sys.argv[1]); STEP = sys.argv[2] if len(sys.argv) > 2 else 'bake'; os.makedirs(WORK, exist_ok=True)
Y0, Y1, Z0, Z1, PX = -38., 48., -20., 10., 48                                         # what the drawings of the two sides cover, and dots to a centimetre
TRIGGER = (4.6, -4.7)                                                                 # ahead, up

# ---------------------------------------------------------------- the drawings of the two sides: R height, G white print, B scratches
def drawing(side):
    W, H = int((Y1 - Y0) * PX), int((Z1 - Z0) * PX); h, ink, scr = Image.new('L', (W, H), 128), Image.new('L', (W, H), 0), Image.new('L', (W, H), 0); D, I, S = map(ImageDraw.Draw, (h, ink, scr)); rnd = random.Random(7 + side)
    at = lambda y, z: ((y - Y0) * PX, (Z1 - z) * PX)
    def groove(pts, w=.09, d=70, closed=False): D.line([at(*p) for p in (pts + pts[:1] if closed else pts)], fill=128 - d, width=max(2, int(w * PX)), joint='curve')
    def area(pts, d): D.polygon([at(*p) for p in pts], fill=128 + d)
    def dot(y, z, r, d): D.ellipse([*at(y - r, z + r), *at(y + r, z - r)], fill=128 + d)
    def words(y, z, t, size, d=-60, white=True, bold=True):
        f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if bold else ''), int(size * PX * 1.35)); T = Image.new('L', (int(f.getlength(t)) + 8, int(size * PX * 2)), 0); ImageDraw.Draw(T).text((4, 0), t, 255, f)
        T = T.resize((int(T.width * .86), T.height), Image.LANCZOS); x, q = at(y, z)
        if side < 0: T = T.transpose(Image.FLIP_LEFT_RIGHT)                           # on the left the muzzle is to the left: the drawing is seen from behind
        h.paste(128 + d, (int(x), int(q)), T); white and ink.paste(210, (int(x), int(q)), T)
    # Lower: the outline of a milled field round the well, and two lines along the frame.
    groove([(9.8, -2.1), (15.9, -2.1), (15.5, -5.2), (10.3, -4.9)], .1, 60, True); groove([(-9.6, -2.05), (-3.2, -2.05), (-2.4, -2.55)], .09, 60)
    # Magazine: a stamped field with steps.
    for i in range(6): y, z = 11.2 + i * .13 + i * i * .035, -8.0 - i * 1.45; area([(y, z), (y + 3.7, z + .12), (y + 3.7 + .04, z - .42), (y + .04, z - .54)], -46)
    # Stock: a line that follows its edge.
    groove([(-18.3, 1.35), (-32.3, 1.7), (-32.7, -6.9)], .1, 60)
    # Shroud: a line below the slots.
    groove([(20.2, -1.45), (36.4, -1.45)], .08, 55); groove([(20.2, 1.35), (36.9, 1.35)], .08, 55)
    if side < 0: words(-9.3, 1.35, 'MERIDIAN', .82); words(-4.9, .12, 'M-7', .5, -45); words(10.5, -2.75, 'RIFT 3', .55, -50); words(-29.8, .62, 'RIFT WORKS', .5, -45, False); words(12.4, -14.0, '30', .8, -45, False); area([(-7.4, .0), (-5.4, .0), (-5.4, -.12), (-7.4, -.12)], -60); groove([(6.2, 1.25), (6.2, -.7)], .08, 50)
    else: words(-8.35, 1.3, 'No.', .45, -45); words(-8.35, .62, '0007', .55, -50); words(10.6, -2.75, 'M-7', .55, -50); words(-29.0, .62, 'RIFT WORKS', .5, -45, False)
    for _ in range(420):
        y, z, a, l = rnd.uniform(Y0, Y1), rnd.uniform(Z0, Z1), rnd.gauss(0, .45), rnd.expovariate(1 / .8) + .15; k = rnd.randint(40, 190); p, q = at(y, z), at(y + math.cos(a) * l, z + math.sin(a) * l); S.line([p, ((p[0] + q[0]) / 2 + rnd.uniform(-3, 3), (p[1] + q[1]) / 2 + rnd.uniform(-3, 3)), q], fill=k, width=rnd.choice([1, 1, 2]))
    h = h.filter(ImageFilter.GaussianBlur(1.1)); f = os.path.join(WORK, 'side%s.png' % 'LR'[side > 0]); Image.merge('RGB', (h, ink, scr)).save(f); return f


if STEP != 'pack':
    import bpy, bmesh
    from mathutils import Matrix, Vector
    bpy.ops.wm.read_factory_settings(use_empty=True); COL = bpy.context.scene.collection; ALL = []

    # ---------------------------------------------------------------- shaping
    def link(name, bm):
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); m = bpy.data.meshes.new(name); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new(name, m); COL.objects.link(o); return o
    def fillet(P, r=.3, n=3):
        """Rounds the corners of an outline. A corner given as (a, b, r) has a radius of its own."""
        out = []; L = [Vector(p[:2]) for p in P]
        for i, p in enumerate(L):
            q = P[i][2] if len(P[i]) > 2 else r; a, b = L[i - 1] - p, L[(i + 1) % len(L)] - p; la, lb = a.length, b.length; a.normalize(); b.normalize(); an = a.angle(b)
            if q <= 0 or an > 3.05: out.append(tuple(p)); continue
            t = min(q / math.tan(an / 2), la * .48, lb * .48); c = p + (a + b).normalized() * (t / math.cos(an / 2)); s, e = p + a * t - c, p + b * t - c; w = s.angle(e); sg = 1 if s.x * e.y - s.y * e.x > 0 else -1
            for k in range(n + 1): u = sg * w * k / n; out.append((c.x + s.x * math.cos(u) - s.y * math.sin(u), c.y + s.x * math.sin(u) + s.y * math.cos(u)))
        return out
    def loft(name, rings):
        bm = bmesh.new(); V = [[bm.verts.new(p) for p in r] for r in rings]; n = len(V[0])
        for a, b in zip(V, V[1:]):
            for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        bm.faces.new(V[0][::-1]); bm.faces.new(V[-1]); return link(name, bm)
    plate = lambda name, P, w, x=0.: loft(name, [[(x - w / 2, y, z) for y, z in P], [(x + w / 2, y, z) for y, z in P]])                  # an outline from the side, w wide
    bar = lambda name, S: loft(name, [[(x, y, z) for x, z in P] for y, P in S])                                                             # cross-sections along the barrel
    both = lambda H: H + [(-x, *r) for x, *r in H[::-1] if x > 1e-6]                                                                         # the right half of a cross-section, top to bottom
    def lathe(name, P, n=28, x=0., z=0.): return loft(name, [[(x + r * math.sin(2 * math.pi * i / n), y, z + r * math.cos(2 * math.pi * i / n)) for i in range(n)] for y, r in P])
    def rod(name, r, x0, x1, y, z, n=18): return loft(name, [[(x, y + r * math.cos(2 * math.pi * i / n), z + r * math.sin(2 * math.pi * i / n)) for i in range(n)] for x in (x0, x1)])
    def box(name, x, y, z, turn=None):
        o = loft(name, [[(a, b, z[0]) for a, b in ((x[0], y[0]), (x[1], y[0]), (x[1], y[1]), (x[0], y[1]))], [(a, b, z[1]) for a, b in ((x[0], y[0]), (x[1], y[0]), (x[1], y[1]), (x[0], y[1]))]])
        if turn: c = Vector((sum(x) / 2, sum(y) / 2, sum(z) / 2)); o.data.transform(Matrix.Translation(c) @ Matrix.Rotation(turn[1], 4, turn[0]) @ Matrix.Translation(-c))
        return o
    def bake_mods(o):
        m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = m; return o
    def cut(o, *K, op='DIFFERENCE'):
        for k in K:
            m = o.modifiers.new('b', 'BOOLEAN'); m.operation = op; m.solver = 'EXACT'; m.object = k; bpy.context.view_layer.update(); bake_mods(o); bpy.data.objects.remove(k)
        return o
    def done(o, mat, r=.10, seg=1, draw=0, flat=38):
        """Breaks the edges, lets the large faces lead the shading, and notes what it is made of."""
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.004); bmesh.ops.dissolve_limit(bm, angle_limit=.012, verts=bm.verts, edges=bm.edges); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
        if r: m = o.modifiers.new('v', 'BEVEL'); m.width = r; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(flat); m.use_clamp_overlap = True; m.miter_outer = 'MITER_ARC'; m.harden_normals = False
        bpy.context.view_layer.update(); bake_mods(o); me = o.data; me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(50)); w = o.modifiers.new('n', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 90; bpy.context.view_layer.update(); bake_mods(o)
        me = o.data; me.materials.clear(); me.materials.append(MAT[mat]); a = me.attributes.new('draw', 'FLOAT', 'POINT'); a.data.foreach_set('value', [float(draw)] * len(me.vertices)); ALL.append(o); return o

    # ---------------------------------------------------------------- what it is made of
    MAT = {k: bpy.data.materials.new(k) for k in ('steel', 'alloy', 'bronze', 'polymer', 'grip', 'rubber', 'amber', 'bright', 'glass')}

    # ---------------------------------------------------------------- the piece
    def shape():
        # Upper receiver: eight-sided, waisted, with the window for the bolt on the right and flutes milled along the back.
        sec = lambda k=1., t=2.85: both([(1.1, t), (2.05 * k, 1.75), (2.12 * k, 1.5), (2.12 * k, -.75), (1.8 * k, -1.35)])
        up = bar('upper', [(-11, sec(.93)), (-9.6, sec()), (19, sec())]); cut(up, box('w', (1.55, 4), (6.1, 13.9), (-.35, 1.38)))
        for s in (-1, 1):
            for i in range(5): cut(up, plate('f', [(-4.0 + i * 1.05, 1.62), (-3.55 + i * 1.05, 1.62), (-4.3 + i * 1.05, -.62), (-4.75 + i * 1.05, -.62)], .5, s * 2.3)) if s > 0 else None
        cut(up, plate('g', fillet([(-11.6, -.1), (-10.2, -.1), (-10.2, 1.1), (-11.6, 1.1)], .2), 6)); done(up, 'alloy', .11, 1, 1)
        b = lathe('bolt', [(5.6, .95), (13.6, .95), (13.8, .8), (14.2, .8)], 20, .72, .5); done(b, 'bright', .05); 
        for i in range(4): done(box('s', (1.55, 1.74), (6.9 + i * .42, 7.12 + i * .42), (.0, 1.0)), 'steel', .03)
        done(plate('deflect', fillet([(4.6, 1.5), (5.9, 1.2), (5.9, -.2), (5.3, -.35)], .15), .55, 2.25), 'alloy', .1, 1)
        # Lower frame with the well for the magazine.
        lo = plate('lower', fillet([(-11, -1.0, 0), (18.6, -1.0, 0), (18.6, -2.3, .4), (17.2, -3.3, .5), (16.9, -5.9, .25), (9.4, -5.45, .25), (9.0, -3.7, .5), (.6, -3.35, .3), (-3.4, -3.9, .5), (-8.4, -3.0, .8), (-11, -2.5, .3)], .3), 3.5)
        cut(lo, box('m', (-1.28, 1.28), (10.05, 16.25), (-9, -3))); done(lo, 'alloy', .13, 2, 1); done(cut(plate('lip', fillet([(9.2, -5.1), (17.15, -5.55), (17.05, -6.35), (9.25, -5.9)], .2), 3.9), box('m', (-1.28, 1.28), (10.05, 16.25), (-9, -3))), 'steel', .1, 1)
        # Bronze side plates, held by screws.
        for s in (-1, 1):
            P = [(-9.9, 1.55), (4.0, 1.55), (4.9, .55), (4.2, -.95), (-8.9, -.95), (-9.9, -.2)] if s < 0 else [(-9.9, 1.55), (-5.3, 1.55), (-6.0, -.95), (-8.9, -.95), (-9.9, -.2)]
            done(plate('side', fillet(P, .22), .34, s * 2.18), 'bronze', .07, 1, 1)
            if s < 0: done(plate('side2', fillet([(5.6, 1.45), (17.9, 1.45), (17.9, -.95), (5.0, -.95), (5.6, .4)], .22), .26, s * 2.16), 'steel', .07, 1, 1)
            for y, z in [(-8.95, .0) if s > 0 else (3.75, .3), (17.2, -.45)] + ([(6.3, -.5)] if s < 0 else []): screw(s, y, z, 2.32 if y < 5 else 2.2, .34)
            # Pins and levers of the frame.
            for y, z, r in [(-1.6, -1.95, .3), (6.9, -2.0, .3), (17.6, -1.75, .36), (-9.9, -1.75, .34)]: screw(s, y, z, 1.74, r, 0)
            done(rod('hub', .52, s * 1.7, s * 2.0, -.1 + .6, -1.8), 'steel', .06); done(plate('lever', fillet([(.2, -1.45), (.9, -1.5), (2.75, -1.75), (2.8, -2.05), (.7, -2.2), (.15, -2.1)], .14), .24, s * 2.08), 'steel', .06)
            done(plate('catch', fillet([(8.0, -2.7), (9.35, -2.6), (9.35, -3.35), (8.1, -3.35)], .22), .3, s * 1.86), 'steel', .08, 1)
        # Guard and trigger.
        g = plate('guard', fillet([(-.2, -3.0, .1), (9.7, -3.0, .1), (9.7, -5.4, .3), (8.2, -6.75, 1.0), (2.4, -6.55, 1.0), (.3, -5.2, .8)], .3, 4), 1.25); cut(g, plate('h', fillet([(.95, -2.6, .1), (9.05, -2.6, .1), (9.05, -5.1, .4), (7.95, -6.2, .8), (2.65, -6.02, .8), (1.0, -4.85, .6)], .3, 4), 3)); done(g, 'alloy', .12, 2)
        done(plate('trigger', fillet([(4.2, -3.1), (5.35, -3.1), (5.05, -4.2), (5.0, -4.9), (5.35, -5.75), (4.95, -5.85), (4.45, -5.05), (4.35, -4.2)], .12), .62), 'bronze', .1, 2)
        # Grip: rounded all over, a swell for the palm, a flat foot.
        R = []; A, B = Vector((-1.75, -2.9)), Vector((-5.0, -11.0)); ax = (B - A).normalized(); n = 26
        for i in range(17):
            t = i / 16; c = A.lerp(B, t); L = 2.32 - .36 * math.sin(min(1, t * 1.6) * math.pi / 2) + .35 * t * t; w = 1.28 + .20 * math.sin(t * math.pi) ** 1.5; swell = .16 * math.sin(t * math.pi * 3.2 + .4) * (1 - t * .4); r = []
            for k in range(n): a = 2 * math.pi * k / n; ca, sa = math.cos(a), math.sin(a); f = L * math.copysign(abs(ca) ** .82, ca) + (swell if ca > .2 else 0) + (.45 * (1 - t) ** 5 if ca < -.3 else 0) * -1; q = Vector((-ax.y, ax.x)) * -1; q = q if q.x > 0 else -q; r.append((w * math.copysign(abs(sa) ** .85, sa), c.x + q.x * f, c.y + q.y * f))
            R.append(r)
        done(loft('grip', R), 'grip', .16, 2, 0, 60); done(plate('foot', fillet([(-7.15, -10.45), (-2.80, -11.95), (-2.95, -12.45), (-7.35, -10.95)], .2), 2.95), 'polymer', .16, 2)
        # Stock: hinge, tube, open frame, cheek rest, pad.
        done(plate('hinge', fillet([(-10.8, 1.9), (-13.2, 1.7), (-13.2, -1.9), (-10.8, -2.3)], .3), 3.3), 'steel', .16, 2); done(rod('hp', .5, -1.95, 1.95, -12.1, -.1), 'bright', .08); done(lathe('tube', [(-24, 1.35), (-13, 1.35)], 24, 0, .35), 'steel', .1)
        for i in range(4): done(lathe('ring', [(-14.3 - i * .75, 1.44), (-14.0 - i * .75, 1.44)], 24, 0, .35), 'alloy', .05)
        st = plate('stock', fillet([(-17.2, 2.15, .4), (-33.6, 2.45, .5), (-33.9, -9.3, .4), (-32.3, -10.0, .5), (-29.6, -8.6, .8), (-25.6, -3.4, 1.6), (-19.4, -1.6, 1.2), (-17.2, -1.4, .3)], .4, 4), 3.1); cut(st, plate('h', fillet([(-24.9, -1.45, .5), (-31.6, -1.35, .6), (-31.7, -7.6, .5), (-30.4, -7.3, .5)], .4, 4), 5))
        for s in (-1, 1): cut(st, plate('p', fillet([(-19.0, .75), (-30.9, 1.0), (-30.9, -.25), (-20.0, -.45)], .3), .5, s * 1.62))
        done(st, 'polymer', .2, 2, 1); ck = [(-18.6, .9, .5), (-20.0, 1.35, .8), (-30.6, 1.42, .95), (-32.4, 1.3, .7)]
        done(bar('cheek', [(y, both([(w * .45, 2.25 + h), (w * .85, 2.12 + h * .75), (w * 1.12, 2.0 + h * .2), (w * 1.12, 1.75)])) for y, w, h in ck]), 'rubber', .1, 2)
        pad = plate('pad', fillet([(-33.75, 2.75, .3), (-35.0, 2.5, .6), (-35.35, -3.6, 3), (-34.95, -10.1, .7), (-33.75, -9.75, .3)], .4, 4), 3.4); [cut(pad, box('r', (-3, 3), (-36.2, -34.75), (1.5 - i * 1.02, 1.8 - i * 1.02))) for i in range(11)]; done(pad, 'rubber', .1, 1)
        for s in (-1, 1): screw(s, -18.2, .1, 1.55, .36); screw(s, -32.6, -8.6, 1.55, .3)
        done(plate('selling', fillet([(-26.6, -4.1), (-28.9, -6.95), (-29.6, -6.5), (-27.3, -3.6)], .2), .8), 'steel', .1)
        # Shroud round the barrel: slots that lean forward, open below, the mouth cut at a slant.
        sh = lambda k=1.: both([(1.1, 2.85), (2.1 * k, 1.75), (2.2 * k, 1.45), (2.2 * k, -1.15), (1.35 * k, -2.55)]); s = bar('shroud', [(19.25, sh(.97)), (19.7, sh()), (36.6, sh()), (39.4, sh(.9))]); cut(s, lathe('i', [(18, 1.62), (41, 1.62)], 24))
        for i in range(5):
            y = 21.0 + i * 3.25; cut(s, plate('v', fillet([(y, -.95), (y + 1.75, -.95), (y + 2.55, .95), (y + .8, .95)], .28), 8)); cut(s, box('u', (-.55, .55), (y + .1, y + 2.0), (-4, -1)))
        cut(s, box('c', (-4, 4), (38.2, 44), (-6, 6), ('X', -.42))); done(s, 'bronze', .12, 1, 1); done(bar('collar', [(18.7, sh(.94)), (19.45, sh(.94))]), 'steel', .06)
        for q in (-1, 1): screw(q, 20.0, .1 + .55, 2.22, .3); screw(q, 37.0, .2, 2.12, .3)
        done(plate('stop', fillet([(31.7, -2.3), (35.9, -2.3), (35.6, -3.0, .3), (33.9, -5.0, .7), (32.9, -4.9, .6), (32.3, -3.3, .8)], .2, 4), 2.0), 'polymer', .2, 2)
        # Barrel and brake.
        done(lathe('barrel', [(14, 1.15), (24, 1.15), (25.5, .92), (41.5, .86)], 24), 'steel', .05); br = lathe('brake', [(40.0, 1.02), (40.35, 1.22), (41.3, 1.22), (41.45, 1.1), (41.7, 1.1), (41.85, 1.32), (46.0, 1.32), (46.45, 1.12)], 28); cut(br, lathe('i', [(42.1, .62), (47, .62)], 20))
        for i in range(3): cut(br, plate('p', fillet([(42.3 + i * 1.2, -.62), (42.95 + i * 1.2, -.62), (43.2 + i * 1.2, .62), (42.55 + i * 1.2, .62)], .14, 2), 4))
        for i in range(2): cut(br, box('t', (-.3, .3), (42.6 + i * 1.6, 43.6 + i * 1.6), (.8, 2)))
        done(br, 'steel', .07, 1)
        # Rail along the top.
        done(box('rib', (-.78, .78), (-10.4, 37.4), (2.7, 3.1)), 'alloy', .05); T = [(1.05, 3.34), (1.05, 3.2), (.78, 3.02)]
        for i in range(47): y = -10.2 + i * 1.012; done(bar('tooth', [(y, both([(.86, 3.5)] + T)), (y + .55, both([(.86, 3.5)] + T))]), 'alloy', .035, 1, 0, 60)
        # Folded sights.
        for y, d in ((-8.6, 1), (34.6, -1)): done(plate('fold', fillet([(y - 1.3, 3.45), (y + 1.3, 3.45), (y + 1.25, 4.0), (y + d * .4, 4.25), (y - 1.25, 4.05)], .15), 1.7), 'steel', .08); done(rod('fp', .2, -1.05, 1.05, y + d * .9, 3.75, 12), 'bright', .04)
        # Reflex sight: clamp, riser, hood with its glass.
        done(plate('clamp', fillet([(.6, 3.1), (7.6, 3.1), (7.6, 4.0), (7.0, 4.7), (1.4, 4.7), (.6, 4.0)], .25), 2.7), 'alloy', .12, 2); [done(rod('ck', .42, 1.2, 1.72, y, 3.55, 6), 'steel', .06) for y in (2.1, 6.1)]
        hood = lambda k: [(x, z) for x, z in fillet([(1.95 * k, 4.55), (1.95 * k, 7.35, .75), (1.25 * k, 8.3, .6), (-1.25 * k, 8.3, .6), (-1.95 * k, 7.35, .75), (-1.95 * k, 4.55)], .35, 4)]
        ho = bar('hood', [(1.2, hood(.97)), (7.1, hood(1))]); cut(ho, bar('i', [(0, fillet([(1.5, 5.15), (1.5, 7.2, .6), (1.0, 7.9, .5), (-1.0, 7.9, .5), (-1.5, 7.2, .6), (-1.5, 5.15)], .3, 4)), (9, fillet([(1.5, 5.15), (1.5, 7.2, .6), (1.0, 7.9, .5), (-1.0, 7.9, .5), (-1.5, 7.2, .6), (-1.5, 5.15)], .3, 4))])); cut(ho, box('s', (-4, 4), (-1.4, 1.9), (5.4, 10), ('X', -.35))); done(ho, 'alloy', .12, 2)
        for s in (-1, 1): done(plate('wing', fillet([(2.6, 6.9), (6.2, 6.9), (6.2, 5.2), (3.2, 5.2)], .25), .22, s * 1.98), 'polymer', .07); [done(rod('bt', .3, s * 2.0, s * 2.2, 4.0 + i * 1.1, 6.05, 14), 'rubber' if s < 0 else 'steel', .05) for i in range(2)]
        done(box('glass', (-1.55, 1.55), (6.0, 6.1), (5.1, 7.95)), 'glass', 0)
        # Magazine: a gentle curve, a waist, a foot.
        R = []
        for i in range(11): t = i / 10; y, z = 13.15 + .1 * t + 1.75 * t * t, -3.6 - 13.0 * t; a = -.27 * t; L = 2.98; r = fillet([(1.16, L), (1.16, -L), (-1.16, -L), (-1.16, L)], .42, 3); R.append([(x, y + f * math.cos(a), z - f * math.sin(a)) for x, f in r])
        done(loft('mag', R), 'polymer', .0, 1, 1); c = Vector((15.05, -16.9)); q = lambda f, u: (c.x + f * math.cos(.27) - u * math.sin(.27), c.y + f * math.sin(.27) + u * math.cos(.27)); done(plate('shoe', fillet([q(-3.35, .55), q(3.4, .55), q(3.55, -.35), q(3.2, -.85), q(-3.2, -.85), q(-3.45, -.35)], .2), 2.75), 'rubber', .18, 2)
        for s in (-1, 1): done(plate('band', fillet([(10.75, -6.9), (12.0, -6.87), (12.05, -7.12), (10.8, -7.15)], .06), .06, s * 1.16), 'amber', .03)
        # Handle on the left, a loop for a sling at either end, a small mark of colour.
        done(plate('slot', fillet([(8.2, 1.2), (16.8, 1.2), (16.8, .45), (8.2, .45)], .3, 4), .16, -2.3), 'rubber', .03); done(rod('hs', .28, -3.3, -2.2, 15.4, .82, 14), 'bright', .05); k = loft('knob', [[(-3.2 - u, 15.4 + r * math.cos(a) * 1.25, .82 + r * math.sin(a)) for a in [2 * math.pi * i / 16 for i in range(16)]] for u, r in ((0, .42), (.2, .56), (1.3, .62), (1.55, .48))]); done(k, 'steel', .06)
        for y, z in ((-12.0, -2.75), (18.0, -3.25)): torus(y, z)
        done(plate('tag', fillet([(-17.3, -.95), (-16.5, -.95), (-16.5, 1.65), (-17.3, 1.65)], .15), 2.95), 'steel', .12); done(lathe('line', [(-16.5, 1.40), (-16.32, 1.40)], 24, 0, .35), 'amber', .02)
    def screw(s, y, z, x, r=.34, hexed=1):
        o = rod('screw', r, s * (x - .2), s * (x + .10), y, z, 16); k = 6 if hexed else 14; cut(o, rod('h', r * (.52 if hexed else .4), s * x - s * .06, s * (x + .4), y, z, k)); done(o, 'bright' if hexed else 'steel', .035, 1, 0, 50)
    def torus(y, z, R=.72, r=.15, n=18, m=8):
        bm = bmesh.new(); V = [[bm.verts.new(((R + r * math.cos(b)) * math.cos(a) * 1.25, y, z + .2 + (R + r * math.cos(b)) * math.sin(a)) if 0 else (r * math.sin(b), y + (R + r * math.cos(b)) * math.cos(a), z + (R + r * math.cos(b)) * math.sin(a))) for b in [2 * math.pi * j / m for j in range(m)]] for a in [2 * math.pi * i / n for i in range(n)]]
        for i in range(n):
            for j in range(m): bm.faces.new((V[i][j], V[(i + 1) % n][j], V[(i + 1) % n][(j + 1) % m], V[i][(j + 1) % m]))
        done(link('loop', bm), 'steel', 0)

    # ---------------------------------------------------------------- paint: every material as numbers for colour, roughness, metal
    # base, metal, rough; what shows where it has rubbed off: colour, metal, rough, how much; bump of its grain, size of the grain
    STUFF = {'steel': ((.115, .12, .13), 1, .34, (.46, .46, .47), 1, .26, .9, .004, 34), 'alloy': ((.040, .042, .048), .9, .40, (.40, .40, .41), 1, .30, .85, .005, 40), 'bronze': ((.27, .150, .072), 1, .33, (.56, .53, .48), 1, .27, 1., .004, 40), 'polymer': ((.0125, .013, .015), 0, .54, (.06, .061, .065), 0, .38, .7, .010, 26), 'grip': ((.010, .0105, .012), 0, .66, (.05, .05, .053), 0, .5, .35, .05, 9.5),
             'rubber': ((.011, .011, .012), 0, .86, (.03, .03, .032), 0, .7, .3, .010, 20), 'amber': ((.55, .13, .010), 0, .5, (.30, .22, .16), .3, .4, .8, .004, 30), 'bright': ((.40, .40, .41), 1, .28, (.62, .62, .62), 1, .2, .6, .003, 50), 'glass': ((.02, .06, .10), .9, .05, (.02, .06, .10), .9, .05, 0, 0, 1)}
    def paint(imgs):
        for name, (base, metal, rough, wc, wm, wr, wk, bump, grain) in STUFF.items():
            m = MAT[name]; m.use_nodes = True; T = m.node_tree; T.nodes.clear(); N = lambda t, **k: [n := T.nodes.new(t), [setattr(n, a, b) for a, b in k.items()]][0]; L = lambda a, b: T.links.new(a, b)
            def math_(op, a, b=None, c=None, clamp=False):
                n = N('ShaderNodeMath', operation=op, use_clamp=clamp)
                for i, v in enumerate((a, b, c)):
                    if v is None: continue
                    if isinstance(v, (int, float)): n.inputs[i].default_value = v
                    else: L(v, n.inputs[i])
                return n.outputs[0]
            step = lambda x, a, b: (lambda n: [setattr(n, 'interpolation_type', 'SMOOTHSTEP'), L(x, n.inputs[0]), setattr(n.inputs[1], 'default_value', a), setattr(n.inputs[2], 'default_value', b), n.outputs[0]][-1])(N('ShaderNodeMapRange'))
            def mix(f, a, b):
                n = N('ShaderNodeMix', data_type='RGBA'); L(f, n.inputs[0]); 
                for s, v in ((n.inputs[6], a), (n.inputs[7], b)):
                    if isinstance(v, tuple): s.default_value = (*v, 1)
                    else: L(v, s)
                return n.outputs[2]
            geo = N('ShaderNodeNewGeometry'); pos = geo.outputs['Position']; sp = N('ShaderNodeSeparateXYZ'); L(pos, sp.inputs[0]); nn = N('ShaderNodeSeparateXYZ'); L(geo.outputs['Normal'], nn.inputs[0])
            noise = lambda s, d=4, r=.6: (lambda n: [setattr(n.inputs['Scale'], 'default_value', s), setattr(n.inputs['Detail'], 'default_value', d), setattr(n.inputs['Roughness'], 'default_value', r), L(pos, n.inputs['Vector']), n.outputs[0]][-1])(N('ShaderNodeTexNoise'))
            # The two drawings, each on its own side.
            uv = N('ShaderNodeCombineXYZ'); L(math_('DIVIDE', math_('SUBTRACT', sp.outputs[1], Y0), Y1 - Y0), uv.inputs[0]); L(math_('DIVIDE', math_('SUBTRACT', sp.outputs[2], Z0), Z1 - Z0), uv.inputs[1]); tex = []
            for i in imgs: t = N('ShaderNodeTexImage', image=i, extension='EXTEND'); L(uv.outputs[0], t.inputs[0]); s = N('ShaderNodeSeparateColor'); L(t.outputs[0], s.inputs[0]); tex.append(s)
            right = math_('GREATER_THAN', nn.outputs[0], 0); pick = lambda k: math_('ADD', math_('MULTIPLY', tex[1].outputs[k], right), math_('MULTIPLY', tex[0].outputs[k], math_('SUBTRACT', 1, right)))
            at = N('ShaderNodeAttribute', attribute_name='draw'); face = math_('MULTIPLY', step(math_('ABSOLUTE', nn.outputs[0]), .80, .95), at.outputs['Fac']); high = math_('ADD', math_('MULTIPLY', math_('SUBTRACT', pick(0), .502), face), 0)
            # Where edges stand out they rub bare; where things meet, dust and oil stay.
            ao = N('ShaderNodeAmbientOcclusion', samples=12); ao.inputs['Distance'].default_value = 2.2; near = N('ShaderNodeAmbientOcclusion', samples=8); near.inputs['Distance'].default_value = .45; bev = N('ShaderNodeBevel', samples=8); bev.inputs[0].default_value = .13; dot = N('ShaderNodeVectorMath', operation='DOT_PRODUCT'); L(bev.outputs[0], dot.inputs[0]); L(geo.outputs['True Normal'], dot.inputs[1])
            edge = math_('MULTIPLY', step(math_('SUBTRACT', 1, dot.outputs['Value']), .006, .075), step(near.outputs['AO'], .72, .95)); big, mid, fine = noise(.33, 3), noise(1.7, 5, .7), noise(9, 4, .7); chips = math_('ADD', math_('MULTIPLY', big, .75), math_('MULTIPLY', mid, .75))
            wear = math_('MULTIPLY', math_('MULTIPLY', edge, step(math_('ADD', chips, math_('MULTIPLY', fine, .5)), .74, .98)), wk, clamp=True); scr = math_('MULTIPLY', math_('MULTIPLY', pick(2), step(math_('ABSOLUTE', nn.outputs[0]), .7, .95)), .7 * wk); wear = math_('MAXIMUM', wear, math_('MULTIPLY', scr, step(big, .42, .62)), clamp=True)
            dirt = math_('SUBTRACT', 1, step(near.outputs['AO'], .30, .95)); ink = math_('MULTIPLY', math_('MULTIPLY', pick(1), face), math_('SUBTRACT', 1, math_('MULTIPLY', step(fine, .56, .7), .75)))
            var = N('ShaderNodeCombineColor'); v = math_('ADD', .82, math_('MULTIPLY', mid, .42)); [L(math_('MULTIPLY', v, c), var.inputs[i]) for i, c in enumerate(base)]
            c = mix(wear, var.outputs[0], wc); c = mix(ink, c, (.62, .60, .55)); c = mix(math_('MULTIPLY', dirt, .55), c, (.020, .016, .012)); sh = N('ShaderNodeVectorMath', operation='SCALE'); L(c, sh.inputs[0]); L(math_('ADD', .42, math_('MULTIPLY', ao.outputs['AO'], .58)), sh.inputs['Scale']); col = sh.outputs[0]
            smudge = math_('MULTIPLY', math_('SUBTRACT', noise(.8, 6, .72), .5), .55 if name != 'glass' else 0); r = math_('ADD', math_('ADD', rough, smudge), math_('MULTIPLY', math_('SUBTRACT', fine, .5), .10 if name != 'glass' else 0)); r = math_('ADD', math_('MULTIPLY', r, math_('SUBTRACT', 1, wear)), math_('MULTIPLY', wear, wr)); r = math_('ADD', r, math_('MULTIPLY', dirt, .22)); r = math_('MAXIMUM', math_('ADD', r, math_('MULTIPLY', ink, .15), None, True), .05)
            me = math_('ADD', math_('MULTIPLY', metal, math_('SUBTRACT', 1, wear)), math_('MULTIPLY', wear, wm)); me = math_('MULTIPLY', math_('MULTIPLY', me, math_('SUBTRACT', 1, ink)), math_('SUBTRACT', 1, math_('MULTIPLY', dirt, .6)), None, True)
            orm = N('ShaderNodeCombineColor'); L(ao.outputs['AO'], orm.inputs[0]); L(r, orm.inputs[1]); L(me, orm.inputs[2])
            # Height: the drawing and the grain.
            if name == 'grip':
                vo = N('ShaderNodeTexVoronoi', feature='F1'); vo.inputs['Scale'].default_value = grain; L(pos, vo.inputs['Vector']); g = math_('MULTIPLY', step(vo.outputs['Distance'], .45, .12), step(math_('ABSOLUTE', nn.outputs[0]), .25, .6))
            else: g = noise(grain, 2)
            h = math_('ADD', math_('MULTIPLY', high, .16), math_('MULTIPLY', g, bump)); bu = N('ShaderNodeBump'); bu.inputs['Strength'].default_value = 1; bu.inputs['Distance'].default_value = 1; L(h, bu.inputs['Height']); L(bev.outputs[0], bu.inputs['Normal'])
            em = N('ShaderNodeEmission', name='EM'); bs = N('ShaderNodeBsdfPrincipled', name='BS'); L(bu.outputs[0], bs.inputs['Normal']); L(col, bs.inputs['Base Color']); L(r, bs.inputs['Roughness']); L(me, bs.inputs['Metallic']); out = N('ShaderNodeOutputMaterial', name='OUT'); N('ShaderNodeTexImage', name='TO'); m['go'] = 0; WAY[name] = (T, {'BaseColor': col, 'ORM': orm.outputs[0]}, em, bs, out)
    WAY = {}

    def join():
        for o in bpy.context.selected_objects: o.select_set(False)
        for o in ALL: o.select_set(True)
        bpy.context.view_layer.objects.active = ALL[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = 'meridian'; t = o.modifiers.new('t', 'TRIANGULATE'); t.keep_custom_normals = True; bpy.context.view_layer.update(); bake_mods(o); return o
    def look(o, views, size=(1500, 620), samples=10):
        sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = size; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .11, .13, 1); sc.view_settings.view_transform = 'AgX'
        for p, e, s, c in (((10, 0, 60), 26000, 60, (1, 1, 1)), ((80, 40, 30), 30000, 30, (1, .86, .7)), ((-80, 30, 25), 30000, 30, (.75, .86, 1)), ((0, -80, 25), 12000, 30, (1, 1, 1)), ((0, 90, 10), 12000, 30, (1, 1, 1))):
            l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; l.color = c; q = bpy.data.objects.new('l', l); COL.objects.link(q); q.location = p; q.rotation_euler = (Vector((0, 4, 0)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
        for n, (p, t, lens) in views.items():
            c = bpy.data.cameras.new('c'); c.lens = lens; c.clip_end = 1000; q = bpy.data.objects.new('c', c); COL.objects.link(q); q.location = p; q.rotation_euler = (Vector(t) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); sc.camera = q; sc.render.filepath = os.path.join(WORK, n + '.png'); bpy.ops.render.render(write_still=True)
    VIEWS = dict(left=((-150, 5, 6), (0, 5, -4), 58), right=((150, 5, 6), (0, 5, -4), 58), three=((-75, 85, 30), (0, 6, -3), 48), back=((-55, -85, 32), (0, 0, -3), 48))

    def unwrap(o, SIZE):
        """Lays the surface out flat and packs it as large as it fits into one square."""
        import xatlas
        me = o.data; n = len(me.polygons); co = np.zeros(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co); vi = np.zeros(n * 3, 'i'); me.loops.foreach_get('vertex_index', vi); lo, hi, best = 20., 29., None
        for _ in range(4):
            k = (lo + hi) / 2; A = xatlas.Atlas(); A.add_mesh(co.reshape(-1, 3), vi.reshape(-1, 3).astype('u4')); c = xatlas.ChartOptions(); c.max_iterations = 2; c.max_cost = 2.6; c.normal_deviation_weight = 1.2; p = xatlas.PackOptions(); p.padding = 3; p.bilinear = True; p.texels_per_unit = k; p.resolution = 2048; p.rotate_charts = True; A.generate(c, p)
            if A.atlas_count == 1: best, lo = (A[0], A.width, A.height, A.chart_count, k), k
            else: hi = k
        (_, ix, uv), w, h, charts, k = best; print('charts', charts, 'dots to a cm', round(k, 1), w, h, flush=True); uv = uv * [w, h] / max(w, h) if uv.max() <= 1.001 else uv / max(w, h); L = me.uv_layers.active or me.uv_layers.new(); L.data.foreach_set('uv', uv[ix.reshape(-1)].astype('f').reshape(-1))

    shape(); paint([bpy.data.images.load(drawing(-1)), bpy.data.images.load(drawing(1))]); [setattr(i.colorspace_settings, 'name', 'Non-Color') for i in bpy.data.images if i.filepath]; o = join(); print('triangles', len(o.data.polygons), flush=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    if STEP == 'shape':
        for T, C, em, bs, out in WAY.values(): T.links.new(bs.outputs[0], out.inputs[0])
        only = sys.argv[3].split(',') if len(sys.argv) > 3 else list(VIEWS); look(o, {k: VIEWS[k] for k in only})
    else:
        SIZE = int(sys.argv[3]) if len(sys.argv) > 3 else 2048; unwrap(o, SIZE)
        me = o.data; n = len(me.polygons); uv = np.zeros(n * 6, 'f'); me.uv_layers.active.data.foreach_get('uv', uv); co = np.zeros(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co); vi = np.zeros(n * 3, 'i'); me.loops.foreach_get('vertex_index', vi); nr = np.zeros(n * 9, 'f'); me.corner_normals.foreach_get('vector', nr); mi = np.zeros(n, 'i'); me.polygons.foreach_get('material_index', mi); names = [m.name for m in me.materials]
        np.savez(os.path.join(WORK, 'mesh.npz'), uv=uv.reshape(-1, 2), p=co.reshape(-1, 3)[vi], n=nr.reshape(-1, 3), glass=np.repeat(mi == names.index('glass'), 3)); u = uv.reshape(-1, 3, 2); print('picture used', round(float(abs((u[:, 1, 0] - u[:, 0, 0]) * (u[:, 2, 1] - u[:, 0, 1]) - (u[:, 1, 1] - u[:, 0, 1]) * (u[:, 2, 0] - u[:, 0, 0])).sum() / 2), 2), flush=True)
        for pas, samples in (('BaseColor', 12), ('ORM', 16), ('Normal', 10)):
            if len(sys.argv) > 4 and pas not in sys.argv[4].split(','): continue
            img = bpy.data.images.new(pas, SIZE, SIZE, float_buffer=True); img.colorspace_settings.name = 'Non-Color'; sc.cycles.samples = samples
            for T, C, em, bs, out in WAY.values(): T.nodes['TO'].image = img; T.nodes.active = T.nodes['TO']; pas in C and T.links.new(C[pas], em.inputs[0]); T.links.new((em if pas in C else bs).outputs[0], out.inputs[0])
            sc.render.bake.margin = 6; bpy.ops.object.bake(type='EMIT' if pas != 'Normal' else 'NORMAL', normal_space='TANGENT'); a = np.array(img.pixels[:], 'f').reshape(SIZE, SIZE, 4)[::-1, :, :3]
            if pas == 'BaseColor': a = np.clip(a, 0, 1); a = np.where(a < .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
            Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')).save(os.path.join(WORK, pas + '.png')); print(pas, flush=True)
if STEP != 'shape':
    sys.path.insert(0, HERE); import guns
    d = np.load(os.path.join(WORK, 'mesh.npz')); game = lambda v: np.stack([-v[:, 0], v[:, 2], v[:, 1]], 1); p = game(d['p']) / 100 + np.array([0, guns.SPOT[1] - TRIGGER[1] / 100, guns.SPOT[0] - TRIGGER[0] / 100]); n = game(d['n']); uv = np.stack([d['uv'][:, 0], 1 - d['uv'][:, 1]], 1); flip = np.arange(len(p)); sets = {}
    for k, on in (('body', ~d['glass']), ('pane', d['glass'])): sets[k] = [(np.zeros(3), p[on], n[on], uv[on], np.arange(on.sum()))]
    out = os.path.join(HERE, '../game/assets/show'); os.makedirs(out, exist_ok=True); guns.write('meridian', sets, {k: Image.open(os.path.join(WORK, k + '.png')).convert('RGB') for k in ('BaseColor', 'ORM', 'Normal')}, out)
