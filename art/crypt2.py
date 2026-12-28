"""Level two, the drowned ossuary: wet stone, its furniture and the tileable ground. Loaded by bake6.py."""
CLOTHS.update({'weed': ((.008, .014, .006), (.05, .062, .022)), 'rope': ((.03, .026, .018), (.13, .11, .075))})
SMOOTH = tuple(SMOOTH) + ('weed', 'rope')


def named(name): return Nodes(bpy.data.materials.get('VM ' + name) or bpy.data.materials.new('VM ' + name))


def stonework(name, lo, hi, dirt, stains, crack=1.1, wet=.6, tide=None, rough=.62, depth=.025):
    """Worn stone. stains: (scale, from, to, amount, colour, stretch down). tide: (height, colour) of a waterline."""
    g = named(name); pc, tint, p = g.attr('pc'), g.attr('tint', 'Fac'), g.pos(); a, f, w = g.noise(pc, 5, 8, .72), g.noise(pc, 38, 4, .7), g.noise(p, .8, 6, .65)
    col = g.mix(g.ramp(a, .3, .7), lo, hi); col = g.mix(g.math('MULTIPLY', tint, .7), col, dirt); col = g.mix(g.math('MULTIPLY', g.ramp(f, .55, .75), .5), col, lo)
    v = g.n('TexVoronoi', feature='DISTANCE_TO_EDGE'); g.put(v.inputs['Vector'], g.mix(.14, p, g.n('TexNoise').outputs[1])); v.inputs['Scale'].default_value = crack
    cr = g.math('MULTIPLY', g.ramp(v.outputs[0], .013, 0), g.ramp(w, .47, .56)); col = g.mix(cr, col, (.004, .004, .004))
    for sc, a0, a1, k, c, down in stains: col = g.mix(g.math('MULTIPLY', g.ramp(g.noise(g.scale(p, (1, 1, down)), sc, 7, .62), a0, a1), k), col, c)
    ro = g.math('SUBTRACT', g.math('ADD', rough, g.math('MULTIPLY', a, .3)), g.math('MULTIPLY', g.ramp(w, .4, .66), wet), True)
    if tide:
        s = g.n('SeparateXYZ'); g.put(s.inputs[0], p); z = g.math('ADD', s.outputs[2], g.math('MULTIPLY', g.math('SUBTRACT', g.noise(p, 2.4, 5), .5), .5)); low = g.ramp(z, tide[0] + .06, tide[0] - .1)
        col = g.mix(g.math('MULTIPLY', low, .72), col, tide[1]); line = g.math('MULTIPLY', g.ramp(z, tide[0] - .03, tide[0] + .05), g.ramp(z, tide[0] + .16, tide[0] + .06)); col = g.mix(g.math('MULTIPLY', line, .4), col, (.17, .18, .14)); ro = g.math('SUBTRACT', ro, g.math('MULTIPLY', low, .3), True)
    g.surface(col, ro, g.bump(g.math('SUBTRACT', g.math('ADD', a, g.math('MULTIPLY', f, .4)), g.math('MULTIPLY', cr, 1.5)), .8, depth)); return g


def crypt2_materials():
    slime, lime = (.012, .027, .012), (.17, .185, .15)
    stonework('stone.sunk', (.013, .017, .016), (.078, .092, .080), (.028, .030, .020), [(.75, .5, .64, .8, slime, 1), (3.1, .6, .7, .45, (.05, .06, .035), 1), (.5, .62, .68, .6, (.006, .008, .007), 1)], wet=.75)
    stonework('stone.vault', (.014, .018, .018), (.098, .112, .098), (.030, .034, .024), [(1.3, .54, .68, .8, slime, .3), (2.6, .6, .7, .55, lime, .16)], wet=.6, tide=(.42, (.009, .017, .009)))
    g = named('iron.rust'); pc, p = g.attr('pc'), g.pos(); a, f = g.noise(p, 9, 7, .7), g.noise(pc, 60, 4); col = g.mix(g.ramp(a, .36, .62), (.020, .017, .016), (.115, .045, .018)); col = g.mix(g.ramp(f, .56, .74), col, (.17, .08, .035)); g.surface(col, .8, g.bump(g.math('ADD', a, f), .7, .012), metal=.25)
    g = named('bone.wet'); pc, t, p = g.attr('pc'), g.attr('tint', 'Fac'), g.pos(); a, f = g.noise(p, 8, 6, .7), g.noise(p, 50, 4); col = g.mix(g.ramp(a, .3, .68), (.055, .050, .034), (.25, .235, .175)); col = g.mix(g.math('MULTIPLY', t, .75), col, (.075, .068, .035)); col = g.mix(g.math('MULTIPLY', g.ramp(g.noise(p, 3.2, 5), .5, .66), .75), col, (.022, .032, .014)); g.surface(col, .5, g.bump(g.math('ADD', a, f), .5, .008))
    g = named('oak.rot'); pc, p = g.attr('pc'), g.pos(); gr = g.noise(g.scale(pc, (2, 34, 34)), 1, 6, .7); a = g.noise(p, 3, 6); col = g.mix(g.ramp(gr, .34, .66), (.010, .010, .008), (.085, .075, .055)); col = g.mix(g.math('MULTIPLY', g.ramp(a, .48, .64), .8), col, (.014, .024, .010)); g.surface(col, .55, g.bump(gr, 1, .02))
    g = named('mire'); p = g.pos(); a = g.noise(p, 2.2, 6); g.surface(g.mix(g.ramp(a, .5, .72), (.002, .003, .003), (.009, .013, .007)), .06, g.bump(g.noise(p, 5, 3), .05, .01))
    g = named('silt'); p = g.pos(); a, f = g.noise(p, 3, 7, .7), g.noise(p, 40, 4); g.surface(g.mix(g.ramp(a, .35, .66), (.010, .011, .008), (.045, .043, .029)), .4, g.bump(g.math('ADD', a, f), .7, .02))
    emis('glow.pale', (.5, .95, .82), 20)


SKIN2 = {'stone.block': 'stone.vault', 'stone.flag': 'stone.sunk', 'bone': 'bone.wet', 'rock': 'stone.sunk', 'oak': 'oak.rot', 'iron': 'iron.rust', 'glow.wick': 'glow.pale', 'earth': 'silt'}


def dress(b, skin, pre='N6_x', bevel=.014):
    """Give a finished piece the materials of its level."""
    for k in list(b.parts):
        if k in skin: p = b.parts.pop(k); q = b.parts.setdefault(skin[k], ([], [], [], [])); n = len(q[0]); q[0].extend(p[0]); q[1].extend(tuple(n + i for i in f) for f in p[1]); q[2].extend(p[2]); q[3].extend(p[3])
    b.make(pre, bevel=bevel, smooth=SMOOTH)


def end2(b, bevel=.014): dress(b, SKIN2, bevel=bevel)


def weed(b, p, L, w=.02, out=(0, 0, 0), mat='weed', n=4, floor=.012, wave=.03):
    """One strand hanging down from p."""
    r = b.r; p = V(p); a = r.uniform(0, T); wd = V((math.cos(a), math.sin(a), 0)) * w; d = V((r.gauss(0, wave), r.gauss(0, wave), 0)) + V(out); rg = []
    for i in range(n + 1): k = i / n; q = p + d * k + V((r.gauss(0, wave * .3), r.gauss(0, wave * .3), -L * k)); q.z = max(floor, q.z); e = wd * (1 - .75 * k) * r.uniform(.7, 1.25); rg.append([q - e, q + V((0, 0, .003)), q + e])
    loft(b, mat, rg, r.random(), close=False)


def femur(b, x, y, z, s=1):
    """A thigh bone laid in the stack, only its knuckled end shows; it points along +x."""
    r = b.r; t = r.uniform(.0, .9); k = r.uniform(.85, 1.15) * s
    b.tube('bone', [(x - .14, y, z), (x - .03, y, z), (x + .01, y, z), (x + .025, y, z)], [.022 * k, .024 * k, .034 * k, .018 * k], 7, t, .06)
    a = r.uniform(0, T); o = V((0, math.cos(a), math.sin(a))) * .021 * k
    for q in (o, -o): b.tube('bone', [V((x - .01, y, z)) + q, V((x + .022, y, z)) + q, V((x + .038, y, z)) + q], [.024 * k, .027 * k, .012 * k], 7, t, .05)


def stack(b, y0, y1, z0, z1, x=.05, skulls=(1, 4), edge=lambda y: 9, gap=.05):
    """Bones piled as a wall between y0..y1, facing +x. skulls: which rows are heads."""
    r = b.r; z = z0; k = 0
    while z < z1:
        if k in skulls:
            y = y0 + .08
            while y < y1 - .06:
                if z + .1 < edge(y) and r.random() > gap: skull(b, (x - .02 + r.gauss(0, .014), y, z + r.gauss(0, .006)), r.uniform(.88, 1.08), r.gauss(0, .22), r.random() * .8)
                y += r.uniform(.155, .185)
            z += .165
        else:
            y = y0 + .035 + (k % 2) * .03
            while y < y1 - .02: (z < edge(y) and r.random() > gap * .7) and femur(b, x + r.gauss(0, .018), y, z + .03 + r.gauss(0, .005)); y += r.uniform(.062, .074)
            z += .062
        k += 1
    return z


# ---------------------------------------------------------------- furniture
def q_pillar():
    b = Build(207); r = b.r; S = 'stone.block'
    b.box(S, (0, 0, .09), (.94, .94, .18), (0, 0, .02), .025); b.tube(S, [(0, 0, .17), (0, 0, .24), (0, 0, .34)], [.42, .41, .33], 12, rough=.02)
    z = .33
    for h, R1 in ((.44, .3), (.4, .295)): b.tube(S, [(0, 0, z), (0, 0, z + .03), (0, 0, z + h - .03), (0, 0, z + h)], [R1 * .95, R1, R1 * .985, R1 * .94], 12, rough=.018); z += h
    b.tube(S, [(0, 0, z - .01), (0, 0, z + .06), (0, 0, z + .09)], [.33, .36, .33], 14, rough=.02); z += .08; b.tube('dark', [(0, 0, z), (0, 0, z + .4)], .23, 12)
    for j in range(2):                                      # two rings of heads set into the shaft
        for i in range(10):
            a = (i + j * .5) / 10 * T
            if (i + j * 7) % 9 != 4: keep = b.m; b.m = Matrix.Rotation(a, 4, 'Z'); skull(b, (.225, 0, z + .015 + j * .19), r.uniform(.95, 1.06), r.gauss(0, .12), r.random() * .7); b.m = keep
    z += .4; b.tube(S, [(0, 0, z), (0, 0, z + .04), (0, 0, z + .1)], [.33, .355, .32], 14, rough=.02); z += .09
    b.tube(S, [(0, 0, z), (0, 0, z + .03), (0, 0, z + .42), (0, 0, z + .45)], [.28, .295, .29, .28], 12, rough=.018); z += .44
    b.tube(S, [(0, 0, z), (0, 0, z + .1), (0, 0, z + .24)], [.29, .36, .47], 12, rough=.015); b.box(S, (0, 0, 2.63), (.95, .95, .17), (0, 0, -.02), .025)
    for i in range(26): a = r.uniform(0, T); q = r.choice((2.52, 1.62, 1.2)); R1 = .47 if q > 2 else .35; weed(b, (math.cos(a) * R1, math.sin(a) * R1, q), r.uniform(.15, .62), .018, (math.cos(a) * -.05, math.sin(a) * -.05, 0))
    end2(b, .018)


def q_arch():
    b = Build(208); r = b.r; S = 'stone.block'; R = 1.0
    for s in (-1, 1):
        for k in range(5): b.box(S, (r.gauss(0, .015), s * (R + .03 + r.gauss(0, .012)), .15 + k * .29), (1.08, .28 + .06 * (k == 0), .28), (0, 0, r.gauss(0, .015)), .02)
        for i in range(6):                                  # a pointed vault, each stone a wedge
            a = (i + .5) / 6 * 1.2; y, z = -.58 + 1.62 * math.cos(a), 1.44 + 1.58 * math.sin(a) * .72; b.box(S, (r.gauss(0, .018), s * y, z), (1.06, .29, .36), (s * (a * .86), 0, 0), .02)
        for k in range(3): bone(b, (.56, s * (R + .02), .5 + k * .34), HALF + r.gauss(0, .3), .3)
    b.box(S, (0, 0, 2.54), (1.12, .3, .32), wob=.025); skull(b, (.49, 0, 2.44), 1.25, 0)
    for s in (-1, 1): skull(b, (.46, s * .36, 2.31), 1.05, s * .3); skull(b, (.46, s * .7, 2.02), 1, s * .3)
    for i in range(30): y = r.uniform(-.95, .95); z = 1.44 + 1.0 * (1 - abs(y) ** 1.7); weed(b, (r.choice((.5, .3, -.3)), y, z), r.uniform(.12, .55), .02)
    end2(b, .02)


def q_up():
    b = Build(216); r = b.r
    for k in range(10):
        y = -.99; h = .2 + k * .2
        while y < .98:
            w = min(r.uniform(.5, .85), .99 - y); w = .99 - y if .99 - y - w < .25 else w; d = r.uniform(0, .035); b.box('stone.flag', (-.16 - k * .29 + r.gauss(0, .008), y + w / 2, (h - d) / 2), (.33, w - .012, h - d), (0, r.gauss(0, .012), r.gauss(0, .01)), .02); y += w
    for i in range(34): k = r.randrange(1, 10); weed(b, (-.0 - k * .29, r.uniform(-.95, .95), .2 + k * .2), r.uniform(.08, .3), .022, (.05, 0, 0))
    for i in range(3): k = r.randrange(1, 8); bone(b, (-.16 - k * .29, r.uniform(-.7, .7), .23 + k * .2), HALF + r.gauss(0, .5), .3)
    end2(b, .02)


def q_down():
    b = Build(215); r = b.r; hole_floor(-2.92, -.02, -.96, .96)
    for k in range(10):
        for s in (-1, 1): b.box('stone.flag', (-.16 - k * .29, s * .5, -.16 - k * .2 - r.uniform(0, .03)), (.34, .99, .22), (r.gauss(0, .02), r.gauss(0, .02), r.gauss(0, .015)), .025)
    for k in range(9):
        for s in (-1, 1): [b.box('stone.block', (-2.8 + j * .56 + (k % 2) * .2, s * 1.12, -.175 - k * .28), (.54, .3 + r.uniform(-.03, .03), .265), wob=.025) for j in range(6)]
        for j in range(4): b.box('stone.block', (-3.06, -.85 + j * .56, -.175 - k * .28), (.3 + r.uniform(-.03, .03), .54, .265), wob=.025)
    for i in range(46): s = r.choice((-1, 1, 0)); weed(b, (r.uniform(-2.8, -.2), s * .95, -.02) if s else (-2.9, r.uniform(-.9, .9), -.02), r.uniform(.2, .9), .026, floor=-9)
    end2(b, .02)


def q_niche():
    b = Build(231); r = b.r; a, c, z0, z1 = -.55, .55, .72, 1.3; S = 'stone.block'; hole_wall(a - .2, c + .2, z0 - .16, z1 + .2)
    b.box(S, (-.75, 0, 1), (.2, 1.9, 1.2), tint=1); b.box(S, (-.3, -.2, z0 - .07), (.72, 1.04, .15), (.05, 0, 0), .02); b.box(S, (-.3, .52, z0 - .1), (.72, .4, .15), (-.1, 0, 0), .02); b.box(S, (-.3, 0, z1 + .09), (.72, 1.44, .19), wob=.03)
    for u in (a - .08, c + .08): b.box(S, (-.3, u, 1.01), (.7, .17, z1 - z0), wob=.02)
    stack(b, a, c, z0 + .01, z1, -.18, (0, 2), lambda y: z0 + .52 - .55 * max(0, y + .05) - .05 * math.sin(y * 9), .1)
    skull(b, (-.12, .4, z0 - .02), 1.05, .9)
    for i in range(4): bone(b, (-.2 - i * .05, .28 + i * .05, z0 + .03), HALF + r.gauss(0, .3), .3)
    for i in range(20): weed(b, (r.uniform(-.12, .01), r.uniform(a, c), r.choice((z0 - .0, z1 + .02))), r.uniform(.08, .4), .018, floor=z0 - .14)
    end2(b)


def q_statue():
    """A saint without a head, holding it in both hands."""
    b = Build(213); r = b.r; S = 'stone.block'; b.box(S, (0, 0, .2), (.82, .82, .4), wob=.03); b.box(S, (0, 0, .46), (.68, .68, .12), (0, 0, .04), .02); n = 26
    prof = [(.5, .25, .31), (.62, .22, .28), (.9, .185, .235), (1.2, .165, .205), (1.45, .16, .225), (1.62, .15, .25), (1.72, .1, .17), (1.77, .055, .065), (1.84, .05, .055)]
    loft(b, S, [[V((.05 * max(0, 1.4 - z) + math.cos(a) * rx * (1 + f * math.sin(a * 9 + z)), math.sin(a) * ry * (1 + f * math.sin(a * 9 + z)), z + (.035 * math.sin(a * 2 + 1) if j == 8 else 0))) for a in (i / n * T for i in range(n)) for f in (.11 * max(0, 1 - max(0, z - .9) * 1.6),)] for j, (z, rx, ry) in enumerate(prof)] + [[V((r.gauss(0, .012), r.gauss(0, .012), 1.83))] * n], .3)
    for s in (-1, 1):
        b.tube(S, [(0, s * .22, 1.62), (.03, s * .3, 1.36), (.2, s * .16, 1.2), (.3, s * .08, 1.2)], [.085, .08, .07, .05], 10, tint=.3); b.tube(S, [(.08, s * .27, 1.3), (.14, s * .24, 1.1), (.12, s * .22, .9)], [(.05, .09), (.04, .08), (.02, .04)], 8, tint=.3)
    b.tube(S, [(.2, .0, 1.27), (.24, 0, 1.28), (.31, 0, 1.29), (.37, 0, 1.27), (.4, 0, 1.25)], [.05, .085, .095, .07, .03], 12, tint=.15); b.tube(S, [(.35, 0, 1.24), (.375, 0, 1.19)], [.055, .035], 9, tint=.15); [b.tube('dark', [(.375, y, 1.285), (.4, y, 1.282)], [.017, .013], 7) for y in (-.032, .032)]
    b.box(S, (.42, -.34, .06), (.2, .24, .13), (.3, .1, .5), .03); b.box(S, (.38, .3, .05), (.13, .16, .1), (.1, .4, 1), .03)
    for i in range(34): a = r.uniform(0, T); z = r.choice((1.68, 1.66, 1.2, .5)); R1 = .21 if z > .6 else .36; weed(b, (math.cos(a) * R1 * .8, math.sin(a) * R1 * 1.1, z), r.uniform(.15, .75) * (1 if z > .6 else .5), .02, (math.cos(a) * .06, math.sin(a) * .06, 0))
    end2(b)


def q_altar():
    """A stone trough on stacked bones, full of black water."""
    b = Build(212); r = b.r; S = 'stone.block'; b.box(S, (0, 0, .09), (1.3, 2.3, .18), wob=.025)
    b.box('dark', (0, 0, .42), (.7, 1.7, .5)); keep = b.m
    for a, L, d in ((0, 1.72, .4), (math.pi, 1.72, .4), (HALF, .72, .9), (-HALF, .72, .9)): b.m = Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((d - .05, 0, 0)); stack(b, -L / 2, L / 2, .18, .6, .03, (3,), gap=.03)
    b.m = keep
    for x in (-.42, .42): b.box(S, (x, 0, .81), (.17, 2.02, .3), (0, r.gauss(0, .02), 0), .02)
    for y in (-.93, .93): b.box(S, (0, y, .81), (.7, .17, .3), wob=.02)
    b.box(S, (0, 0, .7), (.72, 1.75, .07)); b.raw('mire', [(-.36, -.87, .89), (.36, -.87, .89), (.36, .87, .89), (-.36, .87, .89)], [(0, 1, 2, 3)])
    for p, q in (((.05, -.3, .84), .3), ((-.12, .32, .81), -.8), ((.16, .55, .8), 1.4)): skull(b, p, 1.08, q)
    b.tube('bone', [(-.1, -.12, .88), (.0, -.02, .97), (.05, 0, 1.12), (.04, -.01, 1.16)], [.016, .013, .012, .018], 7, .4)        # a hand comes up
    for i in range(4): u = (i - 1.5) * .022; b.tube('bone', [(.04, -.01 + u * .4, 1.15), (.055, u, 1.22), (.09, u * 1.5, 1.265), (.12, u * 1.7, 1.25)], [.009, .008, .006, .003], 5, .4)
    candles(b, -.42, -.82, .96, 6, 2); candles(b, -.42, .8, .96, 5, 4); candles(b, .44, .9, .96, 3, 7)
    for i in range(44): s = r.choice((-1, 1)); weed(b, (.505, r.uniform(-1, 1), .95) if i % 3 else (r.uniform(-.45, .45), s * 1.02, .95), r.uniform(.1, .5), .022, (.02, 0, 0))
    end2(b, .018)


def q_rubble(seed=1):
    b = Build(240 + seed); r = b.r
    for i in range(8): a = i * 2.4 + seed; d = .14 * i ** .5; b.box('stone.block', (math.cos(a) * d, math.sin(a) * d, r.uniform(.05, .13) if i > 2 else .2), [r.uniform(.14, .38), r.uniform(.14, .34), r.uniform(.12, .24)], (r.random(), r.random(), a), .035)
    for i in range(20): a = r.uniform(0, T); d = r.uniform(.2, .62); b.stone('rock', (math.cos(a) * d, math.sin(a) * d, .012), [r.uniform(.03, .1)] * 2 + [r.uniform(.03, .07)], 0, 6)
    for i in range(5 + seed): a = r.uniform(0, T); d = r.uniform(.15, .5); bone(b, (math.cos(a) * d, math.sin(a) * d, r.uniform(.03, .16)), r.uniform(0, T), r.uniform(.2, .4), z=r.gauss(0, .3))
    for i in range(seed): a = 1.1 + i * 2.2; skull(b, (math.cos(a) * -.42 + .1, math.sin(a) * -.36, .0), 1.02, r.uniform(0, T))
    for i in range(16): a = r.uniform(0, T); d = r.uniform(.05, .3); weed(b, (math.cos(a) * d, math.sin(a) * d, .3), r.uniform(.2, .4), .025, (math.cos(a) * .25, math.sin(a) * .25, 0))
    end2(b, .02)


def q_bonewall():
    b = Build(251); r = b.r; W = .68
    b.box('stone.block', (.06, 0, .06), (.3, 1.5, .13), wob=.025); b.box('dark', (.0, 0, .85), (.06, W * 2 - .1, 1.3))
    stack(b, -W, W, .13, 1.82, .07, (3, 9, 15), lambda y: 1.72 - .28 * max(0, y * 1.4) - .1 * math.sin(y * 7 + 1), .05)
    for i in range(9): bone(b, (.28 + r.uniform(0, .25), r.uniform(-.6, .7), .03 + .03 * (i % 2)), r.uniform(0, T), r.uniform(.2, .4))
    skull(b, (.36, .34, 0), 1.05, .5); skull(b, (.3, -.48, 0), .95, -1.2)
    for i in range(26): weed(b, (.14, r.uniform(-W, W), r.uniform(.5, 1.6)), r.uniform(.12, .5), .017, (.02, 0, 0))
    end2(b)


def q_skiff():
    """Clinker boat, long side along x, one flank stove in."""
    b = Build(252); r = b.r; O_ = 'oak'; n = 15
    b.m = Matrix.Rotation(-.09, 4, 'X') @ Matrix.Rotation(.02, 4, 'Y')
    def P(u, k, s, off=0):                                  # u -1..1 along, k 0 keel..1 rail
        full = max(0, 1 - abs(u) ** 2.4) ** .75; wy = (.1 + .36 * k ** .62) * full + .012; z = .05 + .4 * k ** 1.25 + .2 * abs(u) ** 3 * (.4 + k) + .0; return V((u * 1.02 + .05 * u * k, s * (wy + off), z))
    for s in (-1, 1):
        for q in range(5):
            k0, k1 = q / 5 - .02, (q + 1) / 5 + .02; runs = [(0, n)]
            if s < 0 and q == 3: runs = [(0, 5), (9, n)]
            if s < 0 and q == 4: runs = [(0, 3), (10, n)]
            if s > 0 and q == 4: runs = [(0, 8), (11, n)]
            for i0, i1 in runs:
                rg = []
                for i in range(i0, i1): u = -1 + 2 * i / (n - 1); e = r.gauss(0, .006); j = .05 if i in (i0, i1 - 1) and i not in (0, n - 1) else 0; o = .014 + .006 * q; rg.append([P(u, max(0, k0), s, o + e), P(u, k1 - j, s, o + e), P(u, k1 - j, s, o + e - .022), P(u, max(0, k0), s, o + e - .022)])
                loft(b, O_, rg, r.random()); [b.raw(O_, rg[z], [(0, 1, 2, 3)]) for z in (0, -1)]
    for u in (-.72, -.48, -.24, 0, .24, .48, .72):          # ribs, two of them bare
        for s in (-1, 1): b.tube(O_, [P(u, k, s, -.012) for k in (0, .2, .45, .7, 1.08 if u in (0, -.24) else .97)], [(.02, .016)] * 5, 6, .3)
    b.tube(O_, [(-1.06, 0, .62), (-1.0, 0, .3), (-.9, 0, .06), (0, 0, .02), (.9, 0, .06), (1.02, 0, .32), (1.12, 0, .72)], [.03, .034, .036, .036, .036, .034, .024], 7, .2)
    b.box(O_, (.45, 0, .33), (.17, .74, .03), (.02, 0, .03), .008); b.box(O_, (-.4, .1, .24), (.16, .66, .028), (-.38, .04, .1), .008)
    b.raw('mire', [P(-.78 + 1.56 * i / 11, .3, 1) for i in range(12)] + [P(.78 - 1.56 * i / 11, .3, -1) for i in range(12)], [tuple(range(24))]); b.m = Matrix()
    b.tube(O_, [(-.75, .62, .03), (.3, .7, .05), (.72, .72, .04)], .018, 7, .4); b.box(O_, (.86, .73, .035), (.34, .11, .018), (0, 0, .04), .006)
    skull(b, (-.12, -.06, .17), 1, -.6); bone(b, (.12, .05, .22), .8, .34); bone(b, (.2, -.1, .21), -.4, .28)
    for i in range(6): b.box(O_, (r.uniform(-.4, .4), -.62 - r.uniform(0, .12), .02), (r.uniform(.16, .4), .06, .02), (0, r.gauss(0, .1), r.gauss(0, .5)), .008)
    for i in range(40): u = r.uniform(-.9, .9); s = r.choice((-1, 1)); weed(b, b.m @ P(u, 1 if s > 0 else .6, s, .035), r.uniform(.12, .42), .022, (0, s * .05, 0))
    b.tube('rope', [(1.08, 0, .55), (1.1, .1, .3), (1.05, .28, .05), (.9, .42, .025), (1.1, .5, .025), (1.2, .36, .025)], .013, 6); end2(b, .008)


def q_sluice():
    b = Build(253); r = b.r; S = 'stone.block'
    for s in (-1, 1): [b.box(S, (.06, s * .66, .17 + k * .32), (.3 + r.uniform(-.03, .04), .26, .31), wob=.02) for k in range(5)]
    b.box(S, (.07, 0, 1.76), (.34, 1.62, .27), wob=.025); b.box(S, (.1, 0, .05), (.4, 1.5, .12), wob=.02); b.box('dark', (-.02, 0, .85), (.05, 1.1, 1.6))
    for i in range(7): y = -.45 + i * .15; bent = .05 if i == 4 else 0; b.tube('iron', [(.07, y, .1), (.07 + bent, y + bent, .8), (.07, y, 1.64)], .021, 7, r.random())
    for z in (.32, .72, 1.12, 1.48): b.box('iron', (.095, 0, z), (.022, 1.1, .07), (r.gauss(0, .01), 0, 0), .006); [b.tube('iron', [(.1, -.45 + i * .15, z), (.122, -.45 + i * .15, z)], [.018, .01], 6) for i in range(7)]
    b.box('iron', (.09, 0, .2), (.05, 1.1, .2), wob=.01)
    b.box('iron', (.24, 0, 1.76), (.06, .16, .16), wob=.005); b.tube('iron', [(.24, 0, 1.76), (.4, 0, 1.76)], .026, 8); C = lambda a, q: (.38, math.cos(a) * q, 1.76 + math.sin(a) * q); b.tube('iron', [C(i / 16 * T, .23) for i in range(17)], .02, 6, cap=False)
    for i in range(5): a = i / 5 * T + .3; b.tube('iron', [C(a, .02), C(a, .23 if i != 2 else .12)], .014, 6)
    for s in (-1, 1): b.tube('iron', [(.13, s * .5, 1.66), (.13, s * .5, .3)], .016, 6)
    b.raw('mire', [(.2, -.5, .115), (.31, -.42, .115), (.34, .1, .115), (.3, .48, .115), (.12, .5, .115), (.12, -.5, .115)], [tuple(range(6))])
    for i in range(46): z = r.choice((.32, .72, 1.12, 1.62)); weed(b, (.12, r.uniform(-.5, .5), z), r.uniform(.1, .5), .02, (.02, 0, 0))
    end2(b)


def q_reeds(seed=1):
    b = Build(254 + seed); r = b.r
    for i in range(78):
        a, d = r.uniform(0, T), .3 * r.random() ** .7; p = V((math.cos(a) * d, math.sin(a) * d * .85, 0)); L = r.uniform(.22, .74) * (1.1 - d); ln = V((math.cos(a), math.sin(a), 0)) * r.uniform(.05, .34) * L * 1.5 + V((.05, .02, 0)); wd = V((-math.sin(a + r.gauss(0, .6)), math.cos(a), 0)).normalized() * r.uniform(.006, .013); br = r.random() < .22; rg = []
        for k in (0, .3, .6, .85, 1): z = L * (k if not br or k < .6 else 1.15 - k * .95); q = p + ln * k ** 1.8 * (1.5 if br else 1) + V((0, 0, max(.01, z))); rg.append([q - wd * (1.05 - k), q + wd * (1.05 - k)])
        loft(b, r.choice(('weed', 'weed', 'rope')), rg, r.random(), close=False)
    for i in range(7): a, d = r.uniform(0, T), r.uniform(0, .2); x, y, h = math.cos(a) * d, math.sin(a) * d, r.uniform(.45, .78); t = V((r.gauss(.04, .07), r.gauss(0, .07), 0)); b.tube('rope', [(x, y, 0), V((x, y, h)) + t], .006, 5); b.tube('oak', [V((x, y, h * .8)) + t * .8, V((x, y, h * .84)) + t * .84, V((x, y, h * .97)) + t * .97, V((x, y, h)) + t], [.006, .017, .016, .005], 7)
    bone(b, (.2, -.24, .02), .6, .26); end2(b, 0)


SETS2 = [('pillar', q_pillar, (0,), {}), ('arch', q_arch, (0, 1), {}), ('up', q_up, (0, 1), {}), ('down', q_down, (0, 1), {}), ('niche', q_niche, (0, 1), {}), ('statue', q_statue, (0, 1), {}), ('altar', q_altar, (0, 1), {}), ('rubble', q_rubble, (0,), {}), ('rubble2', q_rubble, (0,), dict(seed=2)), ('rubble3', q_rubble, (0,), dict(seed=3)),
         ('bonewall', q_bonewall, (0, 1), {}), ('skiff', q_skiff, (0, 1), {}), ('sluice', q_sluice, (0, 1), {}), ('reeds', q_reeds, (0,), {}), ('reeds2', q_reeds, (0,), dict(seed=2))]


# ---------------------------------------------------------------- ground
def floor2(seed=61):
    """Sunken slabs of every size, laid in short courses, with bone ends packed where slabs are gone."""
    b = Build(seed); r = b.r; y = 0
    while y < 7.99:
        h = r.uniform(.5, .95); h = 8 - y if 8 - y < h + .45 else h; x0 = x = r.uniform(-.6, 0)
        while x < x0 + 7.99:
            w = r.uniform(.5, 1.25); w = x0 + 8 - x if x0 + 8 - x < w + .5 else w; q = r.random(); cx, cy = x + w / 2, y + h / 2
            if q < .06 and w < .95:                         # bones packed on end
                b.box('silt', (cx, cy, -.11), (w, h, .06)); caps = [(x + r.uniform(.14, w - .14), y + r.uniform(.14, h - .14)) for _ in range(3)]
                for u, v in caps[:r.randrange(1, 4)]: b.tube('bone.wet', [(u, v, -.12), (u, v, -.075), (u + .004, v, -.045), (u + .006, v, -.032)], [(.085, .068), (.08, .064), (.055, .042), (.012, .01)], 12, r.random(), .04)
                for _ in range(int(w * h * 330)):
                    u, v = r.uniform(x + .04, x + w - .04), r.uniform(y + .04, y + h - .04); k = r.uniform(.7, 1.2); a = r.uniform(0, T); o = V((math.cos(a), math.sin(a), 0)) * .017 * k; c = V((u, v, r.uniform(-.075, -.05)))
                    for e in (o, -o): b.tube('bone.wet', [c + e - V((0, 0, .05)), c + e - V((0, 0, .012)), c + e], [.019 * k, .022 * k, .009 * k], 6, r.random(), .1)
            elif q < .3 and h > .6:                         # split across its depth
                k = r.uniform(.35, .65); [b.box('stone.sunk', (cx, y + h * f, -.075 + r.gauss(0, .014)), (w - .025, h * e - .022, .12), (r.gauss(0, .03), r.gauss(0, .03), r.gauss(0, .02)), .025) for f, e in ((k / 2, k), ((1 + k) / 2, 1 - k))]
            else: b.box('stone.sunk', (cx, cy, -.06 + r.gauss(0, .01) - (r.uniform(.02, .05) if q > .74 else 0)), (w - .025, h - .025, .12), (r.gauss(0, .02), r.gauss(0, .02), r.gauss(0, .014)), .022)
            x += w
        y += h
    b.make('N6_f', bevel=.02, smooth=SMOOTH); b = Build(seed + 1); r = b.r
    for _ in range(500): b.stone('stone.sunk', (r.uniform(0, 8), r.uniform(0, 8), -.012), [r.uniform(.012, .05)] * 2 + [r.uniform(.01, .03)], 0, 6)
    b.make('N6_g', smooth=SMOOTH)


def wall2(seed=62, top=2.625):
    """Long wet courses; here and there the masons ran out of stone and used the dead."""
    b = Build(seed); r = b.r; z = 0; packs = [(1.0, 2.1, .7, 1.3), (4.6, 5.5, 1.1, 1.75), (6.35, 7.3, .35, .95)]; b.m = Matrix.Rotation(-HALF, 4, 'Z')
    for a, c, z0, z1 in packs: stack(b, a, c, z0 + .01, z1 - .02, -.04, (2, 6), gap=.05)
    b.m = Matrix(); hs = (.35, .35, .25, .35, .45, .3, .575)
    for h in hs:
        x0 = x = r.uniform(-.5, 0); hh = 2 if h > .5 else 1
        for sub in range(hh):
            x = x0 - sub * .3; e = x + 8; H = h / hh; zc = z + H / 2 + sub * H
            while x < e - .01:
                w = r.uniform(.4, 1.05); w = e - x if e - x < w + .35 else w; parts = [(x, x + w)]
                for a, c, z0, z1 in packs:
                    for off in (0, -8):
                        if z0 - .02 < zc < z1 + .02: parts = [p for s, t in parts for p in ((s, min(t, a + off)), (max(s, c + off), t)) if p[1] - p[0] > .06]
                for s, t in parts: b.box('stone.vault', ((s + t) / 2, .25 + r.uniform(-.045, .045), zc), (t - s - .018, .5, H - .016), (r.gauss(0, .01), r.gauss(0, .01), r.gauss(0, .014)), .022)
                x += w
        z += h
    dress(b, SKIN2, 'N6_f', .02)