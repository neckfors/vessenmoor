"""Crypt furniture and the tileable stone, baked with bake.py. Every piece faces +x (rot 0); rot 1 is the same piece turned to face +y in the game."""
HALF = math.pi / 2


def done(b, pre='B1_x', bevel=.012): b.make(pre, bevel=bevel, smooth=SMOOTH)


def mask(name, quads):
    me = bpy.data.meshes.new(name); vs = [V(p) for q in quads for p in q]; me.from_pydata(vs, [], [tuple(range(i * 4, i * 4 + 4)) for i in range(len(quads))]); o = bpy.data.objects.new(name, me); scene().collection.objects.link(o); o.is_holdout = True


def hole_floor(x0, x1, y0, y1, z=0, R=9): mask('B1_mask', [[(-R, -R, z), (R, -R, z), (R, y0, z), (-R, y0, z)], [(-R, y1, z), (R, y1, z), (R, R, z), (-R, R, z)], [(-R, y0, z), (x0, y0, z), (x0, y1, z), (-R, y1, z)], [(x1, y0, z), (R, y0, z), (R, y1, z), (x1, y1, z)]])


def hole_wall(y0, y1, z0, z1, x=0, R=9): mask('B1_mask', [[(x, -R, -R), (x, R, -R), (x, R, z0), (x, -R, z0)], [(x, -R, z1), (x, R, z1), (x, R, R), (x, -R, R)], [(x, -R, z0), (x, y0, z0), (x, y0, z1), (x, -R, z1)], [(x, y1, z0), (x, R, z0), (x, R, z1), (x, y1, z1)]])


def links(b, x, y, z, n, big=1, seed=0):
    r = random.Random(seed)
    for k in range(n): e = k % 2; dy = r.gauss(0, .003); b.tube('iron', [(x + math.cos(a) * .024 * e * big, y + dy + math.cos(a) * .024 * (1 - e) * big, z - k * .055 * big + math.sin(a) * .037 * big) for a in [i / 8 * T for i in range(9)]], .0065 * big, 5, cap=False)


def p_niche():
    b = Build(31); r = b.r; a, c, z0, z1 = -.55, .55, .72, 1.3; hole_wall(a - .2, c + .2, z0 - .16, z1 + .2)
    b.box('stone.block', (-.75, 0, 1), (.2, 1.9, 1.2), tint=1); b.box('stone.block', (-.3, 0, z0 - .07), (.72, 1.44, .15), wob=.02); b.box('stone.block', (-.3, 0, z1 + .09), (.72, 1.44, .19), wob=.02)
    for u in (a - .08, c + .08): b.box('stone.block', (-.3, u, 1.01), (.7, .17, z1 - z0), wob=.02)
    u = a + .13
    while u < c - .08: skull(b, (-r.uniform(.08, .2), u, z0), r.uniform(.95, 1.15), r.gauss(0, .4)); u += r.uniform(.19, .3)
    for _ in range(14): bone(b, (-r.uniform(.22, .5), r.uniform(a + .15, c - .15), z0 + r.uniform(.03, .24)), r.uniform(-.5, .5) + HALF, .4)
    done(b)


def p_torch():
    b = Build(5); r = b.r; b.box('iron', (.012, 0, 1.32), (.03, .1, .3), wob=.004); b.tube('iron', [(0, 0, 1.35), (.14, 0, 1.3), (.2, 0, 1.42)], .018, 6); b.tube('oak', [(.13, 0, 1.18), (.21, 0, 1.68)], [.022, .035], 7); b.tube('iron', [(.205, 0, 1.6), (.215, 0, 1.75)], [.04, .085], 9, cap=False)
    for q in range(14): b.box('glow.coal', (.215 + r.gauss(0, .03), r.gauss(0, .03), 1.74 + r.uniform(-.02, .03)), (.04, .03, .03), (r.random(), r.random(), r.random()))
    done(b, bevel=0)


def p_chains():
    b = Build(6)
    for y, z, n in ((-.2, 2.2, 22), (.22, 2.2, 15)):
        b.tube('iron', [(0, y, 2.24), (.07, y, 2.24)], .02, 6); links(b, .06, y, z, n, 1.05, n); q = z - n * .058 - .03; b.tube('iron', [(.06 + math.cos(i / 12 * T) * .02, y + math.cos(i / 12 * T) * .075, q + math.sin(i / 12 * T) * .07) for i in range(13)], .014, 6)
    for i, a in enumerate((.3, .1, -.2)): bone(b, (.06, -.2 + i * .03, .92 - i * .1), a + 1.4, .22)
    done(b, bevel=0)


def p_pillar(): b = Build(7); pillar(b, 0, 0, 2.7, .31); done(b, bevel=.018)


def p_arch():
    b = Build(8); b.m = Matrix.Translation((.5, 0, 0)); r = b.r; R = 1.0                       # spans a two wide opening along y, wall one thick
    for s in (-1, 1):
        for k in range(5): b.box('stone.block', (r.gauss(0, .01) - .5, s * (R + .02), .17 + k * .34), (1.08, .26, .33), wob=.018)
    for i in range(11): a = (i + .5) / 11 * math.pi; b.box('stone.block', (-.5, math.cos(a) * (R + .04), 1.68 + math.sin(a) * .74), (1.06, .33, .3), (a - HALF, 0, 0), .016)
    b.box('stone.block', (-.5, 0, 2.5), (1.12, .3, .36), wob=.02); skull(b, (.05, 0, 2.38), 1.1, 0); done(b, bevel=.018)


def p_tomb(open_=0, seed=23):
    b = Build(seed); r = b.r; b.m = Matrix.Rotation(HALF, 4, 'Z')
    b.box('stone.block', (0, 0, .09), (1.1, 2.1, .18), wob=.015)
    for x in (-.4, .4): b.box('stone.block', (x, 0, .45), (.13, 1.86, .56), wob=.012)
    for y in (-.88, .88): b.box('stone.block', (0, y, .45), (.92, .13, .56), wob=.012)
    b.box('dark', (0, 0, .3), (.75, 1.7, .1))
    for k in range(5):
        for s in (-1, 1): b.box('stone.block', (s * .475, -.7 + k * .35, .45), (.05, .06, .5), wob=.006)
    if open_:
        skull(b, (.05, .6, .36), 1, -HALF)
        for i in range(9): bone(b, (r.uniform(-.25, .25), r.uniform(-.7, .45), .38), r.uniform(0, T), .34)
    keep = b.m; b.m = keep @ (Matrix.Translation((.62, -.1, .62)) @ Euler((0, .85, .16)).to_matrix().to_4x4() if open_ else Matrix.Translation((0, 0, .8)) @ Euler((0, 0, .03)).to_matrix().to_4x4())
    b.box('stone.block', (0, 0, 0), (1.05, 2.0, .13), wob=.012); b.box('stone.block', (0, 0, .09), (.8, 1.75, .08), wob=.01, taper=.82); b.box('stone.block', (0, -.1, .15), (.09, 1.1, .05), wob=.004); b.box('stone.block', (0, .3, .15), (.42, .09, .05), wob=.004); b.tube('stone.block', [(0, .5, .14), (0, .5, .18)], [.08, .05], 10); done(b, bevel=.014)


def p_chest(open_=0):
    b = Build(9); r = b.r; b.m = Matrix.Rotation(HALF, 4, 'Z'); b.box('oak', (0, 0, .05), (.82, .5, .08), wob=.008); n = 8
    for y in (-.23, .23): b.box('oak', (0, y, .15), (.82, .05, .14), wob=.006); b.box('oak', (0, y, .3), (.82, .05, .15), wob=.006)
    for x in (-.39, .39): b.box('oak', (x, 0, .22), (.05, .44, .32), wob=.006)
    b.box('dark', (0, 0, .2), (.74, .42, .04))
    for x in (-.32, 0, .32): b.box('iron', (x, -.262, .2), (.055, .02, .4), wob=.003); b.box('iron', (x, .262, .2), (.055, .02, .4), wob=.003)
    keep = b.m; b.m = keep @ Matrix.Translation((0, .26, .4)) @ Matrix.Rotation(-1.75 if open_ else 0, 4, 'X') @ Matrix.Translation((0, -.26, -.4))
    vs = [(x, -math.cos(i / n * math.pi) * .26, .4 + math.sin(i / n * math.pi) * .2) for x in (-.42, .42) for i in range(n + 1)]; b.raw('oak', vs, [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)] + [tuple(range(n + 1))[::-1], tuple(range(n + 1, 2 * n + 2))])
    for x in (-.32, 0, .32): b.tube('iron', [(x, -math.cos(i / 8 * math.pi) * .265, .4 + math.sin(i / 8 * math.pi) * .205) for i in range(9)], [(.028, .008)] * 9, 6)
    b.box('iron', (0, -.275, .36), (.13, .03, .16), wob=.003); done(b, bevel=.006)


def p_barrel(broken=0):
    b = Build(10); r = b.r
    if not broken: barrel(b, 0, 0, .95); return done(b, bevel=.005)
    for i in range(11): a = r.uniform(0, T); d = r.uniform(.05, .45); b.box('oak', (math.cos(a) * d, math.sin(a) * d, .03 + r.random() * .06), (r.uniform(.3, .75), .1, .022), (r.gauss(0, .12), r.gauss(0, .1), r.uniform(0, T)), .008)
    for x, y, R in ((.1, .05, .3), (-.2, .15, .27)): b.tube('iron', [(x + math.cos(i / 16 * T) * R, y + math.sin(i / 16 * T) * R * .92, .05 + .03 * math.sin(i / 16 * T)) for i in range(17)], [(.022, .006)] * 17, 5, cap=False)
    done(b, bevel=0)


def p_candles(seed=8, n=9): b = Build(seed); candles(b, 0, 0, 0, n, seed); done(b, bevel=0)


def p_brazier():
    b = Build(11); r = b.r
    for i in range(3): a = i / 3 * T + .4; b.beam('iron', (math.cos(a) * .3, math.sin(a) * .3, 0), (math.cos(a) * -.05, math.sin(a) * -.05, .72), .035, .02)
    b.tube('iron', [(0, 0, .62), (0, 0, .68), (0, 0, .78), (0, 0, .9)], [.08, .2, .3, .34], 16, cap=False); b.tube('iron', [(0, 0, .8), (0, 0, .81)], [.3, .3], 16, tint=.9)
    for i in range(16): a = i / 16 * T; b.beam('iron', (math.cos(a) * .34, math.sin(a) * .34, .9), (math.cos(a + T / 16) * .34, math.sin(a + T / 16) * .34, .9), .025, .035)
    for q in range(60): a, d = r.uniform(0, T), .27 * math.sqrt(r.random()); b.box('glow.coal' if r.random() < .6 else 'dark', (math.cos(a) * d, math.sin(a) * d, .84 + r.uniform(0, .07)), [r.uniform(.04, .09)] * 3, (r.random() * 3, r.random() * 3, 0), .012)
    done(b, bevel=0)


def p_altar():
    b = Build(12); r = b.r; b.box('stone.block', (0, 0, .1), (1.3, 2.3, .2), wob=.02); b.box('stone.block', (0, -.6, .52), (.62, .5, .66), wob=.02); b.box('stone.block', (0, .6, .52), (.62, .5, .66), wob=.02); b.box('stone.block', (-.05, 0, .52), (.4, .75, .62), wob=.02); b.box('stone.block', (0, 0, .94), (.98, 2.0, .18), wob=.02)
    b.box('rag', (.1, .1, 1.035), (.84, .7, .012), wob=.02); b.box('rag', (.505, .1, .82), (.012, .7, .42), wob=.03); splat(b, .1, .2, .22, 3, 1.045); candles(b, -.2, -.78, 1.03, 6, 2); candles(b, -.2, .82, 1.03, 5, 4); skull(b, (.05, -.35, 1.03), 1.1, .2); b.tube('iron', [(.2, .45, 1.05), (.2, .45, 1.06), (.2, .45, 1.13), (.2, .45, 1.2)], [.05, .015, .02, .07], 10, cap=False); done(b, bevel=.016)


def p_statue():
    b = Build(13); r = b.r; S = 'stone.block'; b.box(S, (0, 0, .2), (.82, .82, .4), wob=.02); b.box(S, (0, 0, .46), (.68, .68, .12), wob=.015); n = 20
    prof = [(.5, .26, .3), (.8, .2, .24), (1.2, .17, .21), (1.55, .16, .25), (1.72, .12, .2), (1.8, .06, .08)]
    loft(b, S, [[V((.1 * max(0, z - 1.3) + math.cos(a) * rx * (1 + .08 * math.sin(a * 7)), math.sin(a) * ry * (1 + .08 * math.sin(a * 7)), z)) for a in (i / n * T for i in range(n))] for z, rx, ry in prof], .3)
    for s in (-1, 1): b.tube(S, [(.05, s * .22, 1.62), (.12, s * .27, 1.32), (.26, s * .04, 1.4)], [.07, .075, .05], 9, tint=.3)
    loft(b, S, [[V((.1 + x, math.cos(a) * ry, 1.94 + z + math.sin(a) * rz)) for a in (i / 18 * T for i in range(18))] for x, z, ry, rz in ((.13, 0, .1, .13), (.05, .01, .13, .16), (-.06, 0, .12, .14), (-.14, -.05, .06, .07))], .3); b.box('dark', (.19, 0, 1.92), (.09, .13, .17), wob=.01)
    b.box(S, (.28, 0, 1.05), (.07, .07, .95), wob=.01); b.box(S, (.28, 0, 1.52), (.08, .34, .07), wob=.01); done(b, bevel=.012)


def p_bones(seed=1):
    b = Build(seed); r = b.r
    for i in range(3 + seed % 3): skull(b, (r.gauss(0, .16), r.gauss(0, .16), 0), 1, r.uniform(0, T)) if i < 1 + seed % 2 else None
    for i in range(6 + seed * 2): bone(b, (r.gauss(0, .2), r.gauss(0, .2), .03 + .02 * (i % 3)), r.uniform(0, T), r.uniform(.18, .42))
    for i in range(3): x, y = r.gauss(0, .2), r.gauss(0, .2); b.tube('bone', [(x, y, .02), (x + .05, y + .05, .1), (x + .13, y + .05, .1), (x + .17, y, .03)], [.012, .012, .01, .006], 5)
    done(b, bevel=0)


def p_rubble(seed=1):
    b = Build(40 + seed); r = b.r
    for i in range(9): a = i * 2.4 + seed; d = .13 * i ** .5; b.box('stone.block', (math.cos(a) * d, math.sin(a) * d, r.uniform(.06, .16) if i > 2 else .24), [r.uniform(.14, .36) for _ in range(3)], (r.random(), r.random(), a), .035)
    for i in range(26): a = r.uniform(0, T); d = r.uniform(.2, .62); b.stone('rock', (math.cos(a) * d, math.sin(a) * d, .012), [r.uniform(.03, .09)] * 2 + [r.uniform(.03, .07)], 0, 6)
    done(b, bevel=.02)


def p_blood(seed=4, R=.42): b = Build(seed); splat(b, 0, 0, R, seed); done(b, bevel=0)


def p_puddle(seed=6):
    b = Build(seed); r = random.Random(seed); ph = [r.uniform(0, T) for _ in range(3)]; n = 44
    b.raw('water', [(math.cos(i / n * T) * .7 * (1 + .2 * math.sin(2 * i / n * T + ph[0]) + .1 * math.sin(5 * i / n * T + ph[1])), math.sin(i / n * T) * .55 * (1 + .16 * math.sin(3 * i / n * T + ph[2])), .01) for i in range(n)], [tuple(range(n))]); done(b, bevel=0)


def p_web():
    """Spans the inner corner: one side on the wall x = 0, the other on the wall y = 0, facing the camera."""
    b = Build(14); r = b.r; u = V((.7071, .7071, 0)); n_ = V((.7071, -.7071, 0)); o = n_ * .42; c = o + V((0, 0, 1.85)); sp = []
    for i in range(12):
        a = i / 12 * T; x, z = math.cos(a) * .43, math.sin(a) * .62; k = min(1, .42 / max(abs(x), 1e-3)); sp.append(c + u * x * k * r.uniform(.94, 1.02) + V((0, 0, z * r.uniform(.8, 1.05))) + n_ * r.uniform(-.03, .03))
    for q in sp: b.tube('web', [c, c.lerp(q, .5) - V((0, 0, .015)), q], .0045, 3, cap=False)
    for k in range(1, 10):
        f = (k / 10) ** 1.1
        for i in range(12): p, q = c.lerp(sp[i], f), c.lerp(sp[(i + 1) % 12], f); (r.random() < .86) and b.tube('web', [p, (p + q) / 2 - (((p + q) / 2) - c) * .08 - V((0, 0, .012)), q], .0034, 3, cap=False)
    for i in range(6): p = c.lerp(sp[r.randrange(12)], r.random()); b.tube('web', [p, p - V((-.02, r.gauss(0, .02), r.uniform(.12, .5)))], .005, 3)
    done(b, bevel=0)


def p_down():
    b = Build(15); r = b.r; hole_floor(-2.92, -.02, -.96, .96); w = 1.98
    for k in range(10): b.box('stone.flag', (-.16 - k * .29, 0, -.16 - k * .2), (.34, w, .22), (r.gauss(0, .012), r.gauss(0, .015), r.gauss(0, .01)), .02)
    for k in range(9):
        for s in (-1, 1): u = -3.1; [b.box('stone.block', (-2.8 + j * .56 + (k % 2) * .2, s * 1.12, -.14 - k * .28), (.54, .3, .265), wob=.02) for j in range(6)]
        for j in range(4): b.box('stone.block', (-3.06, -.85 + j * .56, -.14 - k * .28), (.3, .54, .265), wob=.02)
    done(b, bevel=.018)


def p_up():
    b = Build(16); r = b.r; w = 1.98
    for k in range(10): b.box('stone.flag', (-.16 - k * .29, 0, .1 + k * .2 - (.1 + k * .2 + .1) / 2 + .1), (.33, w, .2 + k * .2), (0, 0, r.gauss(0, .006)), .016)
    done(b, bevel=.018)


CRYPT_SETS = [('niche', p_niche, (0, 1), {}), ('torch', p_torch, (0, 1), {}), ('chains', p_chains, (0, 1), {}), ('pillar', p_pillar, (0,), {}), ('arch', p_arch, (0, 1), {}), ('tomb', p_tomb, (0, 1), {}), ('tomb_open', p_tomb, (0, 1), dict(open_=1)), ('chest', p_chest, (0, 1), {}), ('chest_open', p_chest, (0, 1), dict(open_=1)), ('barrel', p_barrel, (0,), {}), ('barrel_open', p_barrel, (0,), dict(broken=1)),
              ('candles', p_candles, (0,), {}), ('brazier', p_brazier, (0,), {}), ('altar', p_altar, (0, 1), {}), ('statue', p_statue, (0, 1), {}), ('bones', p_bones, (0,), dict(seed=1)), ('bones2', p_bones, (0,), dict(seed=2)), ('bones3', p_bones, (0,), dict(seed=5)), ('rubble', p_rubble, (0,), {}), ('rubble2', p_rubble, (0,), dict(seed=2)), ('rubble3', p_rubble, (0,), dict(seed=3)),
              ('blood', p_blood, (0,), {}), ('blood2', p_blood, (0,), dict(seed=9, R=.3)), ('blood3', p_blood, (0,), dict(seed=12, R=.55)), ('web', p_web, (0,), {}), ('puddle', p_puddle, (0,), {}), ('down', p_down, (0, 1), {}), ('up', p_up, (0, 1), {})]


def props(name, sets, W=800, H=800, gain=2.0, hr=(0, 3), special={}, samples=64, width=2048):
    """Sprites named key_rot. special gives a wider height range to the pieces that need it."""
    def job():
        at = Atlas(width); hs = {}
        for key, fn, rots, kw in sets:
            for ro in rots:
                oven(W, H, samples); wipe('B1_'); fn(**kw); bpy.context.view_layer.update()
                if ro: tip('B1_', Matrix.Rotation(-HALF * ro, 4, 'Z'))
                lo, hi = special.get(key, hr); q = lens('iso', W, UPV * (H * .2 / PPM)); C, D_ = plates(cook(q), hi, gain, lo); at.cut('%s_%d' % (key, ro), C, D_, W / 2, H / 2 + H * .2)
                if key in special: hs['%s_%d' % (key, ro)] = [lo, hi]
                yield 1
        print(name, at.save(name, dict(ppm=PPM, hmax=hr[1], hmin=hr[0], h2=hs)))
    return job


# ---------------------------------------------------------------- stone that repeats every 8 metres
def tile_objs(pre):
    src = [o for o in scene().collection.all_objects if o.name.startswith(pre)]
    return src


def spread(pre, vecs):
    for o in [o for o in scene().collection.all_objects if o.name.startswith(pre)]:
        for v in vecs: c = o.copy(); c.name = 'B1_t'; c.location = o.location + V(v); scene().collection.objects.link(c)


def wrap(a, n, m, axis):
    """a holds n + m pixels of a pattern that repeats after n; fade the overlap so the seam is gone."""
    a = np.moveaxis(a, axis, 0); k = np.linspace(0, 1, m).reshape(-1, *([1] * (a.ndim - 1))); out = a[:n].copy(); out[:m] = a[:m] * k + a[n:n + m] * (1 - k); return np.moveaxis(out, 0, axis)


def floor_stones(seed=21, mat='stone.flag'):
    b = Build(seed); r = b.r; y = 0
    while y < 8 - .01:
        h = r.uniform(.44, .68); h = 8 - y if 8 - y < h + .4 else h; x = r.uniform(-.4, 0); x_end = x + 8
        while x < x_end - .01:
            w = r.uniform(.44, .98); w = x_end - x if x_end - x < w + .4 else w; sink = r.random() < .24; lost = r.random() < .035 and w < .8
            if lost:                                    # a slab long gone: earth and its crumbs
                for _ in range(46): b.stone('rock', (x + r.uniform(.04, w - .04), y + r.uniform(.04, h - .04), -.085), [r.uniform(.02, .075)] * 2 + [r.uniform(.02, .05)], r.uniform(0, 6), 7)
                b.box('earth', (x + w / 2, y + h / 2, -.12), (w, h, .05), (0, 0, 0), .02)
            elif r.random() < .13:                      # broken slab: two pieces
                q = r.uniform(.35, .65); [b.box(mat, (x + w * f, y + h / 2, -.075 + r.gauss(0, .012)), (w * g_ - .022, h - .025, .12), (r.gauss(0, .035), r.gauss(0, .035), r.gauss(0, .05)), .025) for f, g_ in ((q / 2, q), ((1 + q) / 2, 1 - q))]
            else: b.box(mat, (x + w / 2, y + h / 2, -.06 + r.gauss(0, .009) - (r.uniform(.02, .055) if sink else 0)), (w - .022, h - .022, .12), (r.gauss(0, .016), r.gauss(0, .016), r.gauss(0, .012)), .018)
            x += w
        y += h
    b.make('B1_f', bevel=.016)
    b = Build(seed + 1); r = b.r
    for _ in range(900): b.stone('rock', (r.uniform(0, 8), r.uniform(0, 8), -.014), [r.uniform(.012, .045)] * 2 + [r.uniform(.01, .03)], 0, 6)
    b.make('B1_g')


def wall_stones(seed=22, top=2.6, mat='stone.block'):
    b = Build(seed); r = b.r; z = 0
    while z < top - .02:
        h = r.uniform(.24, .37); h = top - z if top - z < h + .15 else h; x = r.uniform(-.5, 0); x_end = x + 8
        while x < x_end - .01:
            w = r.uniform(.34, .78); w = x_end - x if x_end - x < w + .3 else w; o = r.uniform(-.04, .04); b.box(mat, (x + w / 2, .25 + o, z + h / 2), (w - .018, .5, h - .016), (r.gauss(0, .008), r.gauss(0, .008), r.gauss(0, .012)), .02); x += w
        z += h
    b.make('B1_f', bevel=.018)


def ground(name, build, kind, px=(1152, 1152), size=(1024, 1024), gain=2.0, hr=(-.1, .06), back='dark', near=None):
    def job():
        s = oven(*px, 64, .25); wipe('B1_'); build(); d = [(i * 8, j * 8, 0) for i in (-1, 0, 1) for j in ((-1, 0, 1) if kind == 'top' else (0,)) if i or j]; spread('B1_', d); b = Build(2)
        if kind == 'top': b.raw(back, [(-9, -9, -.1), (18, -9, -.1), (18, 18, -.1), (-9, 18, -.1)], [(0, 1, 2, 3)])
        else: b.raw(back, [(-9, .2, -1), (18, .2, -1), (18, .2, 5), (-9, .2, 5)], [(0, 1, 2, 3)])
        b.make('B1_back'); m = 128; at = (px[0] / 256, (px[1] / 256), 0) if kind == 'top' else (px[0] / 256, 0, px[1] / 256); q = lens(kind, 0, at, 128); k = cook(q)
        if kind == 'front': k['h'] = -k['pos'][..., 1]
        C, D_ = plates(k, hr[1], gain, hr[0]); C, D_ = wrap(C, size[0], m, 1), wrap(D_, size[0], m, 1)
        if kind == 'top': C, D_ = wrap(C[::-1], size[1], m, 0), wrap(D_[::-1], size[1], m, 0)      # first row = y 0, going up in Blender
        out = os.path.join(R, '..', 'assets', 'spr'); webp(C[..., :3], os.path.join(out, name + '.webp'), 86); webp(D_, os.path.join(out, name + '_n.webp'), 90); yield 1
    return job


def bake2_materials():
    m = bpy.data.materials.get('VM water') or bpy.data.materials.new('VM water'); g = Nodes(m); g.surface((.02, .024, .022), .05)
    m = bpy.data.materials.get('VM web') or bpy.data.materials.new('VM web'); g = Nodes(m); g.surface((.3, .3, .29), .9)
