"""Things to find, and the carved panels they are kept in. Units: 1 = 100 screen pixels for panels, 1 = one slot for items. Run after folk, crypt, camp."""
import numpy as np


def metal(name, hi, lo, rough=.3, pits=(.48, .62), scale=1):
    m = bpy.data.materials.get('VM ' + name) or bpy.data.materials.new('VM ' + name); g = Nodes(m); p = g.pos(); a, f = g.noise(p, 6 * scale, 6, .7), g.noise(p, 30 * scale, 4, .7)
    k = g.ramp(g.math('ADD', g.math('MULTIPLY', a, .5), g.math('MULTIPLY', f, .5)), *pits); g.surface(g.mix(k, hi, lo), g.math('ADD', rough, g.math('MULTIPLY', k, .45)), g.bump(g.math('ADD', a, f), .25, .02), metal=.92)


def gem(name, col, power=.5):
    m = bpy.data.materials.get('VM ' + name) or bpy.data.materials.new('VM ' + name); m.use_nodes = True; q = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    q.inputs['Base Color'].default_value = (*col, 1); q.inputs['Roughness'].default_value = .24; q.inputs['Emission Color'].default_value = (*col, 1); q.inputs['Emission Strength'].default_value = power
    q.inputs['Coat Weight'].default_value = .3; q.inputs['Coat Roughness'].default_value = .03


def slab_material():
    m = bpy.data.materials.get('VM slab') or bpy.data.materials.new('VM slab'); g = Nodes(m); p = g.pos(); at = g.n('Attribute'); at.attribute_name = 'cave'; c = at.outputs['Fac']
    a, f = g.noise(p, .9, 7, .65), g.noise(p, 9, 6, .72); base = g.mix(g.ramp(a, .35, .68), (.045, .043, .042), (.125, .112, .098)); base = g.mix(g.ramp(f, .55, .7), base, (.03, .026, .023)); g.surface(g.mix(c, base, (.007, .006, .006)), g.math('SUBTRACT', .82, g.math('MULTIPLY', a, .3)), g.bump(g.math('ADD', a, f), .5, .04))


def vnoise(X, Y, s, seed):
    r = np.random.default_rng(seed).random((256, 256)); x, y = X / s, Y / s; i, j = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - i, y - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); q = lambda a, b: r[(j + b) % 256, (i + a) % 256]
    return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v


def slab(name, x0, y0, x1, y1, slots, cells=(), grooves=(), step=1.5, cut=16):
    """A stone plate carved as a height field. slots/cells: (x, y, w, h) in screen pixels."""
    xs, ys = np.arange(x0, x1 + step, step), np.arange(y0, y1 + step, step); X, Y = np.meshgrid(xs, ys)
    box = lambda x, y, w, h: np.maximum(np.abs(X - x - w / 2) - w / 2, np.abs(Y - y - h / 2) - h / 2)
    n = sum(vnoise(X, Y, s, s) * s for s in (3, 7, 17, 41)) / 68 - .5; e = -box(x0, y0, x1 - x0, y1 - y0) + n * 9; h = np.minimum(0, -(np.clip(13 - e, 0, 99) ** 1.5) / 2.2) + n * 5; cave = np.clip(-n * 1.1, 0, .5)
    def groove(d, w, deep):
        nonlocal h, cave
        k = np.clip(1 - np.abs(d) / w, 0, 1); h = h - k * deep; cave = np.maximum(cave, k * .75)
    groove(e - 24, 3.2, 4); groove(e - 31, 1.8, 2.5)
    for cx, cy, sx, sy in ((x0, y0, 1, 1), (x1, y0, -1, 1), (x0, y1, 1, -1), (x1, y1, -1, -1)):      # knot in each corner
        for R in (13, 20): groove(np.hypot(X - cx - sx * 44, Y - cy - sy * 44) - R, 2.4, 3.5)
    for gx0, gx1, gy in grooves: groove(np.where((X > gx0) & (X < gx1), np.abs(Y - gy), 99), 2.2, 3)
    for s in slots:
        d = box(*s) + n * 1.6; h = h + np.clip(1 - np.abs(d - 5) / 4, 0, 1) * 3.5; k = np.clip((2 - d) / 5, 0, 1); k = k * k * (3 - 2 * k); h = h * (1 - k) + (-cut + n * 5) * k; cave = np.maximum(cave * (1 - k), k * .93)
    for x, y, w, hh, u in cells:                                   # thin ribs between the squares
        ins = box(x, y, w, hh) < 0; gx, gy = np.abs((X - x + u / 2) % u - u / 2), np.abs((Y - y + u / 2) % u - u / 2); k = np.clip(1 - np.minimum(gx, gy) / 2.6, 0, 1) * ins; h = h + k * (cut - 5); cave = cave * (1 - k * .75)
    W, H = len(xs), len(ys); me = bpy.data.meshes.new(name); co = np.stack([X / 100, -h / 100, -Y / 100], -1).reshape(-1, 3).astype('f'); a = (np.arange(H - 1)[:, None] * W + np.arange(W - 1)).ravel(); f = np.stack([a, a + W, a + W + 1, a + 1], -1)
    me.from_pydata([], [], []); me.vertices.add(len(co)); me.vertices.foreach_set('co', co.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(len(f)) * 4); me.update(); me.validate()
    me.attributes.new('cave', 'FLOAT', 'POINT').data.foreach_set('value', cave.ravel().astype('f')); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.materials.append(material('slab')); scene().collection.objects.link(bpy.data.objects.new(name, me))


def lathe(b, mat, c, prof, n=36, tint=None):
    vs = [(c[0] + math.cos(i / n * T) * r, c[1] + math.sin(i / n * T) * r, c[2] + z) for r, z in prof for i in range(n)]; b.raw(mat, vs, [(k * n + i, k * n + (i + 1) % n, k * n + n + (i + 1) % n, k * n + n + i) for k in range(len(prof) - 1) for i in range(n)] + [tuple(range(n))[::-1], tuple(range(len(vs) - n, len(vs)))])


SLOTS = dict(hood=(1240, 84, 100, 100), robe=(1240, 200, 100, 150), boots=(1240, 366, 100, 100), staff=(1070, 200, 100, 150), off=(1410, 200, 100, 150), amulet=(1385, 118, 50, 50), ring1=(1095, 390, 50, 50), ring2=(1435, 390, 50, 50))
PACK = (1040, 500, 500, 200, 50)
BELT = (596, 826, 408, 51, 51)


def thorn(b, a, c, waves):
    """A forged briar along an edge, pixel positions as on the panel drawings."""
    r = b.r; a, c = V((a[0] / 100, -.1, -a[1] / 100)), V((c[0] / 100, -.1, -c[1] / 100)); n = waves * 14; ph = r.uniform(0, 6); pts = []
    for i in range(n + 1): t = i / n; k = min(1, t * 8, (1 - t) * 8); pts.append(a.lerp(c, t) + V((0, -.04 * math.cos(t * waves * T + ph), .055 * k * math.sin(t * waves * T + ph) + r.gauss(0, .003))))
    b.tube('iron2', pts, [.008 + .02 * min(1, i / n * 9, (1 - i / n) * 9) for i in range(n + 1)], 8, rough=.06)
    for i in range(3, n - 3, 4): s = r.choice((-1, 1)); d = V((r.uniform(-.05, .05), -.03, s * r.uniform(.06, .1))); b.tube('iron2', [pts[i], pts[i] + d * .5, pts[i] + d], [.017, .01, .001], 6)


def chain(b, x, z, n):
    """Links hanging down a side post."""
    for i in range(n):
        f = i % 2; c = V((x + b.r.gauss(0, .006), -.14, z - i * .125)); b.tube('iron2', [c + V(((.045 if f else .012) * math.cos(q / 18 * T), (.012 if f else .045) * math.cos(q / 18 * T), .085 * math.sin(q / 18 * T))) for q in range(19)], .0155, 7, cap=False)


def panels():
    studio('Panel', (2400, 1350), 96, (.1, .13, .2), .5); wipe('P_'); folk_materials(); crypt_materials(); bake4_materials(); slab_material(); metal('iron2', (.13, .12, .115), (.05, .025, .015), .42); metal('gold', (.72, .46, .14), (.2, .09, .02), .28, scale=3)
    gem('blood', (.42, .008, .005), .25); gem('mana', (.015, .05, .5), .3)
    slab('P_right', 1000, 40, 1580, 735, list(SLOTS.values()) + [PACK[:4]], [PACK], [(1060, 1520, 484)])
    slab('P_left', 20, 40, 480, 735, [(60, 92, 380, 62), *[(300, 210 + i * 52, 84, 36) for i in range(4)], (60, 462, 380, 226)], (), [(60, 440, 182), (60, 440, 440)], cut=11)
    slab('P_hud', 352, 806, 1248, 905, [BELT[:4], (468, 822, 58, 58), (1074, 822, 58, 58)], [BELT])
    b = Build(4)
    for x0, y0, x1, y1 in ((1000, 40, 1580, 735), (20, 40, 480, 735)):
        for x in (x0 + 5, x1 - 5): b.beam('iron2', (x / 100, -.04, -(y0 + 60) / 100), (x / 100, -.04, -(y1 - 60) / 100), .1, .05, wob=.004)
        for x, y in ((x0 + 8, y0 + 8), (x1 - 8, y0 + 8), (x0 + 8, y1 - 8), (x1 - 8, y1 - 8)):
            sx, sy = (1 if x < (x0 + x1) / 2 else -1), (1 if y < 300 else -1); c = V((x / 100, -.05, -y / 100)); b.beam('iron2', c - V((sx * .06, 0, 0)), c + V((sx * .62, 0, 0)), .15, .06, wob=.004); b.beam('iron2', c + V((0, 0, sy * .06)), c - V((0, 0, sy * .62)), .15, .06, wob=.004)
            for d in ((0, 0), (.5, 0), (0, .5)):
                if b.r.random() < .8: blob(b, 'gold' if d == (0, 0) else 'iron2', c + V((sx * d[0], -.05, -sy * d[1])), (.085, .07, .085), n=9)
        thorn(b, (x0 + 80, y0 + 6), (x1 - 80, y0 + 6), 5); thorn(b, (x1 - 60, y1 - 5), (x0 + 60, y1 - 5), 4)
    for x, y0, n in ((15.76, -1.5, 9), (15.76, -4.4, 6), (.24, -3.2, 11), (10.04, -5.0, 8)): chain(b, x, y0, n)
    skull(b, V((12.9, -.3, -.54)), 1.35, -math.pi / 2)
    for s in (-1, 1): b.tube('bone', [(12.9 - s * .52, -.12, -.62), (12.9, -.13, -.48), (12.9 + s * .52, -.12, -.34)], [.045, .032, .045], 9, rough=.06); [blob(b, 'bone', (12.9 + s * k * .54, -.12, -.48 + k * .14 + q), (.11, .09, .1), n=9) for k in (-1, 1) for q in (-.035, .045)]
    for x, h, R in ((2.2, .22, .085), (2.42, .36, .1), (2.66, .28, .09), (2.86, .15, .08)):       # votive candles, long burning
        b.tube('wax', [(x, -.24, -.74), (x, -.24, -.72 + h * .5), (x, -.24, -.72 + h)], [R * 1.25, R, R * .92], 14, rough=.08); b.tube('glow.wick', [(x, -.24, -.72 + h), (x, -.24, -.67 + h), (x + .01, -.24, -.58 + h)], [.008, .026, .002], 8)
        for q in range(5): a = q * 1.3 + x * 7; z = -.72 + h; L = h * b.r.uniform(.3, .9); b.tube('wax', [(x + math.cos(a) * R, -.24 + math.sin(a) * R, z), (x + math.cos(a) * R * 1.1, -.24 + math.sin(a) * R * 1.1, z - L * .6), (x + math.cos(a) * R * 1.1, -.24 + math.sin(a) * R * 1.1, z - L)], [.014, .017, .026], 6)
    b.box('iron2', (2.53, -.2, -.76), (.98, .3, .05), wob=.006)
    thorn(b, (560, 812), (1040, 812), 6)
    for cx, mat, lv in ((3.95, 'blood', .82), (12.05, 'mana', .9)):               # squat flasks in iron cages
        c = V((cx, -.35, -8.98)); prof = [(.36, .02), (.52, .12), (.6, .34), (.61, .56), (.54, .82), (.38, 1.02), (.21, 1.14), (.18, 1.3)]; top = .1 + lv * .92; q = [(r * .94, z) for r, z in prof if z < top]; b.m = Matrix(); lathe(b, mat, c, q + [(q[-1][0] * .93, top)])
        for r, z in ((.63, .3), (.56, .84), (.215, 1.17)): b.tube('iron2', [c + V((math.cos(i / 32 * T) * r, math.sin(i / 32 * T) * r, z)) for i in range(33)], .032, 7, cap=False)
        for k in range(7): a = k / 7 * T + .22; b.tube('iron2', [c + V((math.cos(a) * (r + .03), math.sin(a) * (r + .03), z)) for r, z in prof], .024, 6)
        b.tube('bark', [c + V((0, 0, 1.22)), c + V((0, 0, 1.42))], [.15, .17], 12, rough=.05)
        b.tube('iron2', [c + V((math.cos(i / 32 * T) * .5, math.sin(i / 32 * T) * .5, .02)) for i in range(33)], .09, 8, cap=False)
    b.make('P_iron', smooth=SMOOTH + ('iron2', 'blood', 'mana')); eye('P0_cam', V((8, -20, -4.5)), ortho=16, rot=Euler((math.pi / 2, 0, 0))); scene().render.film_transparent = True
    for n_, p, pw, col, sz in (('k', (1.5, -4.5, 1.8), 620, (1, .66, .36), 1.2), ('k2', (13.6, -4.5, 1.6), 620, (1, .66, .36), 1.2), ('f', (8, -6, -11.5), 260, (.45, .6, 1), 5)): light('P_' + n_, 'AREA', V(p), pw, col, sz, (V((p[0] * .8 + 1.6, 0, -4.8)) - V(p)).to_track_quat('-Z', 'Y').to_euler())


def blob(b, mat, c, s, n=10):
    """Faceted bead, s = full size."""
    r = b.r; c = V(c); k = 5; vs = [c + V((0, 0, -s[2] / 2))]
    for j in range(1, k): a = j / k * math.pi; vs += [c + V((math.cos((i + j * .5) / n * T) * math.sin(a) * s[0] / 2, math.sin((i + j * .5) / n * T) * math.sin(a) * s[1] / 2, -math.cos(a) * s[2] / 2)) * 1 for i in range(n)]
    vs.append(c + V((0, 0, s[2] / 2))); e = len(vs) - 1
    b.raw(mat, vs, [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)] + [(1 + j * n + i, 1 + j * n + (i + 1) % n, 1 + j * n + n + (i + 1) % n, 1 + j * n + n + i) for j in range(k - 2) for i in range(n)] + [(e, 1 + (k - 2) * n + i, 1 + (k - 2) * n + (i + 1) % n) for i in range(n)])


# name: (column, row, width, height) in slots on a 12 x 8 sheet
SHEET = dict(staff=(0, 0, 2, 3), robe=(2, 0, 2, 3), sword=(4, 0, 1, 3), wand=(5, 0, 1, 2), hood=(6, 0, 2, 2), boots=(8, 0, 2, 2), helm=(10, 0, 2, 2), shield=(6, 2, 2, 2), tome=(8, 2, 2, 2), ring=(5, 2, 1, 1), ring2=(4, 3, 1, 1), amulet=(5, 3, 1, 1), red=(0, 3, 1, 1), blue=(1, 3, 1, 1), scroll=(2, 3, 1, 1), gold=(3, 3, 1, 1), axe=(10, 2, 2, 3))


def ringlet(b, mat, c, R, r, tilt=.9, n=40): b.tube(mat, [V(c) + V((math.cos(i / n * T) * R, -math.sin(i / n * T) * R * math.sin(tilt), math.sin(i / n * T) * R * math.cos(tilt))) for i in range(n + 1)], r, 10, cap=False)


def goods():
    studio('Goods', (1536, 640), 96, (.12, .15, .22), .6); wipe('I_'); folk_materials(); crypt_materials(); metal('gold', (.72, .46, .14), (.2, .09, .02), .28); metal('iron2', (.13, .12, .115), (.06, .028, .015), .42); metal('blade', (.42, .43, .45), (.09, .045, .025), .26); metal('silver', (.55, .56, .6), (.1, .1, .11), .25)
    gem('blood', (.17, .005, .003), .12); gem('mana', (.008, .026, .19), .14); gem('emerald', (.01, .25, .06), .3); gem('ember2', (1, .2, .02), 1.6); b = Build(9); r = b.r
    def at(k): c, w_, w, h = SHEET[k]; b.m = Matrix.Translation((c + w / 2, 0, -(w_ + h / 2)))
    def tilt(a): b.m = b.m @ Euler((0, a, 0)).to_matrix().to_4x4()
    at('staff'); tilt(.38); b.tube('oak', [(math.sin(i * 1.1) * .022, 0, -1.42 + i * .19) for i in range(13)], [.045 + .008 * math.sin(i * 2.3) for i in range(13)], 12, rough=.1)
    for k in range(5): a = k / 5 * T; b.tube('oak', [(math.cos(a) * .04, math.sin(a) * .04, .8), (math.cos(a) * .17, math.sin(a) * .17, .98), (math.cos(a + .3) * .19, math.sin(a + .3) * .19, 1.18), (math.cos(a + .6) * .07, math.sin(a + .6) * .07, 1.4)], [.04, .035, .028, .008], 7, rough=.12)
    blob(b, 'ember2', (0, 0, 1.1), (.19, .19, .24), n=11)
    for z in (-1.36, .3, .78): b.tube('gold', [(math.cos(i / 20 * T) * .055, math.sin(i / 20 * T) * .055, z) for i in range(21)], .02, 7, cap=False)
    for i in range(26): a = i * .8; b.tube('leather', [(math.cos(a) * .055, math.sin(a) * .055, -.2 + i * .017), (math.cos(a + .8) * .055, math.sin(a + .8) * .055, -.183 + i * .017)], .012, 5)
    at('robe')
    def cloth(rows, mat, n=64, folds=.05, tint=None): loft(b, mat, [[V((cx + math.cos(i / n * T) * w * (1 + folds * f * math.sin(i / n * T * 9 + s)), math.sin(i / n * T) * w * d * (1 + folds * 2.4 * f * math.sin(i / n * T * 11 + s * 1.7)), z)) for i in range(n)] for z, w, d, cx, f, s in rows], tint)
    cloth([(-1.36 + 1.95 * k, .74 - .42 * k ** .7 + (.13 * max(0, k - .62) / .38), .42, 0, 1.3 * (1 - k), k * 1.5) for k in [i / 22 for i in range(23)]] + [(.98, .43, .5, 0, 0, 0), (1.12, .26, .7, 0, 0, 0), (1.22, .15, .9, 0, 0, 0)], 'robe')
    for s in (-1, 1): cloth([(1.0 - k * 1.3, .16 + .1 * k * k, .75, s * (.36 + k * .36), k * .8, k * 3) for k in [i / 14 for i in range(15)]], 'robe'); b.tube('trim', [(s * .72 + math.cos(i / 24 * T) * .265, math.sin(i / 24 * T) * .2, -.3) for i in range(25)], .024, 6, cap=False)
    b.tube('leather', [(math.cos(i / 32 * T) * .43, math.sin(i / 32 * T) * .22, .12 + .02 * math.sin(i)) for i in range(33)], .045, 8, cap=False); b.box('gold', (0, -.25, .12), (.14, .05, .13)); b.tube('leather', [(.05, -.26, .1), (.08, -.3, -.2), (.1, -.3, -.45)], .025, 6)
    b.tube('trim', [(-.14, -.13, 1.16), (0, -.24, .7), (0, -.24, .2)], .026, 6); b.tube('trim', [(.14, -.13, 1.16), (.02, -.24, .7)], .026, 6)
    at('sword'); tilt(.12)
    b.raw('blade', [(-.1, 0, -.42), (0, -.045, -.42), (.1, 0, -.42), (0, .045, -.42), (-.075, 0, 1.12), (0, -.03, 1.12), (.075, 0, 1.12), (0, .03, 1.12), (0, 0, 1.38)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8), (3, 2, 1, 0)]); b.beam('iron2', (-.32, 0, -.42), (.32, 0, -.42), .09, .08, wob=.004); b.tube('leather', [(0, 0, -.45), (0, 0, -.7), (0, 0, -.98)], [.05, .058, .045], 12, rough=.03); blob(b, 'iron2', (0, 0, -1.08), (.18, .13, .18), n=12)
    at('wand'); tilt(.35); b.tube('bone', [(0, 0, -.86), (.02, 0, -.3), (-.01, 0, .2), (.01, 0, .62)], [.055, .035, .032, .055], 12, rough=.05); blob(b, 'emerald', (.01, 0, .76), (.17, .17, .24), n=9)
    for k in range(3): a = k / 3 * T; b.tube('silver', [(math.cos(a) * .05, math.sin(a) * .05, .55), (math.cos(a) * .12, math.sin(a) * .12, .72), (math.cos(a) * .06, math.sin(a) * .06, .93)], [.02, .018, .006], 6)
    b.tube('leather', [(0, 0, -.84), (.01, 0, -.4)], .052, 10, rough=.04)
    at('hood'); n = 48; ring = lambda y, w, h, zc, pinch=0: [V((math.sin(i / n * T) * w * (1 - pinch * max(0, math.cos(i / n * T))), y, zc + math.cos(i / n * T) * h)) for i in range(n)]
    loft(b, 'robe', [ring(.42, .1, .12, .25), ring(.38, .42, .5, .1), ring(.15, .62, .74, .0, .15), ring(-.15, .66, .82, -.02, .3), ring(-.34, .6, .8, -.03, .38), ring(-.42, .52, .72, -.03, .4), ring(-.36, .44, .63, -.04, .4)]); loft(b, 'dark', [ring(-.33, .47, .67, -.04, .4), ring(-.1, .4, .55, -.04, .3), ring(.1, .2, .3, 0)]); b.tube('trim', [p + V((0, -.02, 0)) for p in ring(-.42, .52, .72, -.03, .4)] + [ring(-.42, .52, .72, -.03, .4)[0]], .03, 7, cap=False)
    cloth([(-.9 + .3 * k, .84 - .3 * k, .6, 0, 1.2 * (1 - k), 1) for k in (0, .25, .5, .75, 1)], 'robe')
    at('boots')
    for s in (-1, 1):
        o = V((s * .42, s * .16, 0)); bx = [(-.55, .2, .24, .0), (-.4, .2, .22, .0), (-.1, .19, .2, -.01), (.2, .22, .23, 0), (.55, .26, .27, 0), (.72, .28, .29, 0)]; loft(b, 'leather', [[o + V((x + math.cos(i / 28 * T) * w, math.sin(i / 28 * T) * d, z)) for i in range(28)] for z, w, d, x in bx])
        loft(b, 'leather', [[o + V((x, math.cos(i / 24 * T) * w, -.62 + max(-.12, math.sin(i / 24 * T) * h) )) for i in range(24)] for x, w, h in ((-.24, .14, .14), (-.2, .19, .26), (0, .2, .3), (.2, .2, .22), (.4, .19, .15), (.52, .13, .1), (.57, .05, .04))])
        b.box('dark', o + V((.15, 0, -.755)), (.78, .36, .07)); b.tube('fur' if False else 'hair', [o + V((math.cos(i / 24 * T) * .3, math.sin(i / 24 * T) * .3, .72)) for i in range(25)], .045, 7, rough=.2, cap=False)
        for z in (-.22, .1, .38): b.tube('leather', [o + V((math.cos(i / 24 * T) * .245, math.sin(i / 24 * T) * .25, z + .02 * s)) for i in range(25)], .026, 6, cap=False); b.box('iron2', o + V((.06, -.27, z)), (.1, .04, .09))
    at('helm'); lathe(b, 'iron2', (0, 0, 0), [(.62, -.5), (.6, -.1), (.585, .15), (.5, .42), (.33, .62), (.12, .74), (.03, .84)]); b.tube('iron2', [(math.cos(i / 40 * T) * .62, math.sin(i / 40 * T) * .62, -.1) for i in range(41)], .05, 8, cap=False); b.box('dark', (0, -.56, -.3), (.72, .16, .2)); b.box('iron2', (0, -.63, -.24), (.11, .07, .52)); b.box('iron2', (0, -.6, -.52), (.9, .1, .1))
    for i in range(12): a = i / 12 * T; blob(b, 'iron2', (math.cos(a) * .66, math.sin(a) * .66, -.1), (.06, .06, .06), n=8)
    for a in (0, math.pi / 2, math.pi, -math.pi / 2): b.tube('iron2', [(math.cos(a) * q, math.sin(a) * q, z) for q, z in ((.6, -.05), (.595, .15), (.51, .42), (.34, .63), (.1, .77))], .035, 6)
    at('shield')
    for i in range(7):
        x = -.72 + i * .24; h = (max(.02, .81 - x * x)) ** .5; b.box('oak', (x, .02 * abs(x), 0), (.225, .07, h * 1.88), (0, 0, 0), .01, r.uniform(0, 1))
    b.tube('iron2', [(math.cos(i / 48 * T) * .88, -.02, math.sin(i / 48 * T) * .88) for i in range(49)], .055, 8, cap=False)
    b.m = b.m @ Matrix.Rotation(math.pi / 2, 4, 'X'); lathe(b, 'iron2', (0, 0, .02), [(.3, 0), (.29, .05), (.2, .15), (.05, .2)]); at('shield')
    for i in range(8): a = i / 8 * T; blob(b, 'iron2', (math.cos(a) * .87, -.07, math.sin(a) * .87), (.08, .06, .08), n=8)
    for z in (-.42, .42): b.box('iron2', (0, -.05, z), (1.5, .03, .09))
    at('tome'); b.m = b.m @ Euler((.12, .13, .32)).to_matrix().to_4x4(); b.box('cloth', (.02, 0, 0), (1.22, .26, 1.5)); b.box('leather', (0, -.17, 0), (1.34, .07, 1.66), wob=.012); b.box('leather', (0, .17, 0), (1.34, .07, 1.66)); b.tube('leather', [(-.64, 0, -.83), (-.65, 0, 0), (-.64, 0, .83)], .19, 14)
    for z in (-.5, 0, .5): b.tube('leather', [(-.65 + math.cos(a) * .2, math.sin(a) * .2, z) for a in [math.pi / 2 + i / 10 * math.pi for i in range(11)]], .03, 6)
    for x, z in ((.55, .71), (.55, -.71), (-.42, .71), (-.42, -.71)): b.box('gold', (x, -.215, z), (.22, .03, .22), (0, math.pi / 4, 0)); blob(b, 'gold', (x, -.24, z), (.09, .07, .09), n=9)
    b.tube('gold', [(math.cos(i / 40 * T) * .33, -.215, math.sin(i / 40 * T) * .33) for i in range(41)], .02, 6, cap=False); blob(b, 'ember2', (0, -.22, 0), (.17, .08, .24), n=10)
    for k in range(8): a = k / 8 * T; b.tube('gold', [(math.cos(a) * .15, -.21, math.sin(a) * .15), (math.cos(a) * .31, -.21, math.sin(a) * .31)], .013, 5)
    at('ring'); ringlet(b, 'gold', (0, 0, -.05), .27, .05); blob(b, 'blood', (0, -.15, .16), (.2, .18, .17), n=9); ringlet(b, 'gold', (0, -.12, .13), .1, .025, .5)
    at('ring2'); ringlet(b, 'silver', (0, 0, 0), .28, .045, .8)
    for i in range(9): a = i / 9 * T; blob(b, 'silver', (math.cos(a) * .28, -math.sin(a) * .2, math.sin(a) * .2), (.1, .1, .1), n=8)
    at('amulet'); b.tube('gold', [(math.sin(i / 30 * T) * .33 * (1 - .25 * math.cos(i / 30 * T)), .02 * math.sin(i * 2.1), .12 + math.cos(i / 30 * T) * .29) for i in range(31)], .017, 6, cap=False); b.tube('gold', [(math.cos(i / 24 * T) * .15, -.05, -.25 + math.sin(i / 24 * T) * .15) for i in range(25)], .035, 7, cap=False); blob(b, 'mana', (0, -.07, -.25), (.2, .12, .22), n=10)
    for k, mat in (('red', 'blood'), ('blue', 'mana')):
        at(k); b.m = b.m @ Euler((.25, .1, 0)).to_matrix().to_4x4(); lathe(b, mat, (0, 0, -.4), [(.12, 0), (.25, .05), (.31, .2), (.28, .36), (.17, .48), (.095, .55), (.09, .7)]); b.tube('bark', [(0, 0, .28), (0, 0, .42)], [.085, .1], 10, rough=.05)
        for z, R in ((-.2, .32), (.17, .105)): b.tube('leather', [(math.cos(i / 24 * T) * R, math.sin(i / 24 * T) * R, z) for i in range(25)], .02, 6, cap=False)
    at('scroll'); tilt(.7); b.tube('cloth', [(0, 0, -.4), (0, 0, .4)], .14, 18, rough=.03)
    for z in (-.42, .42): b.tube('oak', [(0, 0, z - .06), (0, 0, z + .06)], [.075, .075], 10)
    b.tube('cloak', [(math.cos(i / 20 * T) * .15, math.sin(i / 20 * T) * .15, 0) for i in range(21)], .03, 7, cap=False); blob(b, 'blood', (0, -.17, 0), (.13, .06, .13), n=10)
    at('gold')
    for i in range(46):
        a = r.uniform(0, T); d = .36 * r.random() ** .5; z = -.3 + .42 * (1 - d / .36) * r.random(); q = b.m; b.m = b.m @ Matrix.Translation((math.cos(a) * d, math.sin(a) * d * .6 - .05, z)) @ Euler((r.gauss(.9, .5), r.gauss(0, .5), 0)).to_matrix().to_4x4(); lathe(b, 'gold', (0, 0, 0), [(.085, 0), (.095, .008), (.095, .022), (.085, .03)], 16); b.m = q
    at('axe'); tilt(.3); b.tube('oak', [(0, 0, -1.35), (.02, 0, -.2), (0, 0, 1.2)], [.055, .05, .055], 12, rough=.06)
    for s in (-1, 1): b.raw('blade', [(s * x, y, z) for x, z in ((.06, .62), (.3, .58), (.62, .22), (.74, .75), (.6, 1.22), (.3, .92), (.06, .9)) for y in ((-.05, .05) if x < .5 else (-.012, .012))], [tuple(range(0, 14, 2)), tuple(range(13, 0, -2))] + [(2 * i, 2 * i + 1, (2 * i + 3) % 14, (2 * i + 2) % 14) for i in range(7)])
    b.box('iron2', (0, 0, .76), (.17, .16, .42)); b.m = Matrix(); b.make('I_all', bevel=.008, smooth=SMOOTH + ('gold', 'silver', 'iron2', 'blood', 'mana', 'oak')); eye('I0_cam', V((6, -20, -2.5)), ortho=12, rot=Euler((math.pi / 2, 0, 0))); scene().render.film_transparent = True
    for i in range(3): light(f'I_k{i}', 'AREA', V((i * 4 + .5, -5, 3)), 420, (1, .74, .48), 1.2, (V((i * 4 + 2, 0, -2.5)) - V((i * 4 + .5, -5, 3))).to_track_quat('-Z', 'Y').to_euler()); light(f'I_b{i}', 'AREA', V((i * 4 + 3.5, 2.5, 1.5)), 300, (.5, .68, 1), 1.5, (V((i * 4 + 2, 0, -2.5)) - V((i * 4 + 3.5, 2.5, 1.5))).to_track_quat('-Z', 'Y').to_euler())
