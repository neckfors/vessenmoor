"""Level three, the kiln: hewn black rock, sooty brick, scaled iron, ash and embers. Loaded by bake6.py after crypt2.py."""
CLOTHS.update({'hide': ((.012, .008, .006), (.055, .032, .018))})


def crypt3_materials():
    soot, ash = (.004, .004, .004), (.105, .098, .088)
    stonework('stone.rock', (.006, .006, .007), (.038, .037, .038), (.020, .015, .012), [(1.1, .56, .7, .7, soot, .5), (2.7, .62, .74, .45, ash, 1), (.6, .6, .7, .35, (.055, .022, .012), 1)], crack=1.4, wet=.12, rough=.75, depth=.04)
    stonework('stone.lava', (.005, .005, .006), (.035, .034, .035), (.019, .014, .011), [(.7, .52, .66, .75, (.066, .060, .053), 1), (3.4, .6, .72, .5, soot, 1), (.5, .62, .7, .4, (.045, .019, .011), 1)], crack=.9, wet=.1, rough=.8, depth=.03)
    stonework('brick', (.014, .007, .005), (.056, .025, .017), (.024, .018, .015), [(1.0, .44, .62, .9, soot, .35), (4.2, .62, .74, .4, ash, 1)], crack=2.2, wet=.05, rough=.8, depth=.012)
    g = named('iron.scale'); pc, p = g.attr('pc'), g.pos(); a, f, w = g.noise(p, 10, 7, .7), g.noise(pc, 55, 4), g.noise(p, 2.6, 5); col = g.mix(g.ramp(a, .36, .66), (.007, .007, .008), (.052, .046, .043)); col = g.mix(g.math('MULTIPLY', g.ramp(w, .5, .66), .8), col, (.075, .028, .012)); col = g.mix(g.math('MULTIPLY', g.ramp(f, .6, .75), .5), col, (.10, .09, .08)); g.surface(col, .6, g.bump(g.math('ADD', a, f), .8, .012), metal=.4)
    g = named('ash'); p = g.pos(); a, f = g.noise(p, 4, 8, .72), g.noise(p, 70, 4); col = g.mix(g.ramp(a, .34, .66), (.030, .028, .026), (.074, .069, .062)); col = g.mix(g.math('MULTIPLY', g.ramp(f, .56, .7), .7), col, (.012, .011, .011)); g.surface(col, .95, g.bump(g.math('ADD', a, g.math('MULTIPLY', f, .5)), .9, .02))
    g = named('char'); pc, p = g.attr('pc'), g.pos(); a, f = g.noise(p, 14, 6, .7), g.noise(pc, 60, 4); v = g.n('TexVoronoi', feature='DISTANCE_TO_EDGE'); g.put(v.inputs['Vector'], pc); v.inputs['Scale'].default_value = 13; cr = g.ramp(v.outputs[0], .07, 0); col = g.mix(g.ramp(a, .4, .7), (.004, .004, .004), (.026, .024, .023)); col = g.mix(g.math('MULTIPLY', g.ramp(f, .6, .74), .5), col, (.09, .085, .08)); g.surface(col, .7, g.bump(g.math('SUBTRACT', a, cr), 1, .012))
    g = named('bone.char'); pc, t, p = g.attr('pc'), g.attr('tint', 'Fac'), g.pos(); a, f = g.noise(p, 7, 6, .7), g.noise(p, 50, 4); col = g.mix(g.ramp(a, .38, .62), (.012, .010, .009), (.165, .145, .115)); col = g.mix(g.math('MULTIPLY', t, .7), col, (.022, .017, .014)); g.surface(col, .75, g.bump(g.math('ADD', a, f), .6, .008))
    emis('glow.ember', (1, .15, .025), 5); emis('glow.heart', (1, .36, .07), 11)


SKIN3 = {'stone.block': 'stone.rock', 'stone.flag': 'stone.lava', 'bone': 'bone.char', 'rock': 'stone.rock', 'oak': 'char', 'iron': 'iron.scale', 'glow.wick': 'glow.ember', 'earth': 'ash', 'silt': 'ash'}
def end3(b, bevel=.014): dress(b, SKIN3, bevel=bevel)


def bricks(b, y0, y1, z0, z1, x=0, d=.12, gone=.04, keep=lambda y, z: True):
    """A skin of small bricks facing +x, laid by a tired man."""
    r = b.r; z = z0; k = 0
    while z < z1 - .03:
        y = y0 - (k % 2) * .11
        while y < y1 - .02:
            w = r.uniform(.2, .235); a, c = max(y, y0), min(y + w, y1)
            if c - a > .05 and r.random() > gone and keep((a + c) / 2, z + .04): b.box('brick', (x + r.gauss(0, .009), (a + c) / 2, z + .04), (d, c - a - .014, .068), (r.gauss(0, .02), r.gauss(0, .02), r.gauss(0, .025)), .007)
            y += w
        z += .08; k += 1


def vault(b, R, zc, x=0, d=.2, a0=0, a1=math.pi, n=17, h=.17, squash=1):
    """Ring of bricks on edge over a mouth facing +x."""
    r = b.r
    for i in range(n): a = lerp(a0, a1, (i + .5) / n); q = R + h / 2 + r.gauss(0, .008); b.box('brick', (x + r.gauss(0, .012), math.cos(a) * q, zc + math.sin(a) * q * squash), (d, h, R * (a1 - a0) / n * .93 + .008), (a, 0, 0), .008)


def coals(b, x0, x1, y0, y1, z, n=60, heap=.1, hot=.35, edge=None):
    """Embers: a glowing bed under black lumps, some of them lit through."""
    r = b.r; m = 9; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; Z = lambda x, y: z + heap * max(0, 1 - ((x - cx) / (x1 - x0) * 2) ** 2) * max(0, 1 - ((y - cy) / (y1 - y0) * 2) ** 2)
    vs = [(lerp(x0, x1, i / m), lerp(y0, y1, j / m), Z(lerp(x0, x1, i / m), lerp(y0, y1, j / m))) for i in range(m + 1) for j in range(m + 1)]; b.raw('glow.ember', vs, [(i * (m + 1) + j, (i + 1) * (m + 1) + j, (i + 1) * (m + 1) + j + 1, i * (m + 1) + j + 1) for i in range(m) for j in range(m)])
    for i in range(n):
        x, y, s = r.uniform(x0, x1), r.uniform(y0, y1), r.uniform(.03, .062); q = r.random(); b.stone('glow.heart' if q < hot * .3 else 'glow.ember' if q < hot else 'char', (x, y, Z(x, y) + s * .3), (s * r.uniform(.8, 1.4), s, s * .9), r.uniform(0, T), 6)


def mound(b, R, h, mat='ash', seed=0, squash=.85, n=30):
    r = random.Random(seed); ph = [r.uniform(0, T) for _ in range(4)]; rg = []
    for k in range(9):
        u = 1 - k / 8; rg.append([V((math.cos(a) * q * R, math.sin(a) * q * R * squash, max(.003, h * (1 - u) ** .8 * (1 + .16 * math.sin(2 * a + ph[2]) * u) + .008 * math.sin(a * 5 + k * 2)))) for a in (i / n * T for i in range(n)) for q in (u * (1 + .16 * math.sin(3 * a + ph[0]) + .09 * math.sin(7 * a + ph[1]) + .05 * math.sin(11 * a + ph[3])),)])
    loft(b, mat, rg, .4)


def chain3(b, pts, big=1):
    """Links along a line of points."""
    pts = [V(p) for p in pts]; seg = []
    for p, q in zip(pts, pts[1:]): n = max(1, round((q - p).length / (.052 * big))); seg += [p.lerp(q, i / n) for i in range(n)]
    seg.append(pts[-1])
    for i, (p, q) in enumerate(zip(seg, seg[1:])):
        d = q - p; w, h = ((.05, .013) if i % 2 else (.013, .05)); b.beam('iron', p - d * .15, q + d * .15, w * big, h * big, wob=.002)


# ---------------------------------------------------------------- furniture
def k_pillar():
    b = Build(301); r = b.r; S = 'stone.block'; b.box(S, (0, 0, .11), (.96, .92, .23), (0, 0, .04), .04); n = 9; rg = []; ph = [r.uniform(-.05, .05) for _ in range(n)]
    for z, R in ((.2, .37), (.3, .35), (.62, .3), (.95, .315), (1.3, .285), (1.7, .3), (2.05, .295), (2.32, .36), (2.55, .45)): rg.append([V((math.cos(a) * q, math.sin(a) * q, z + r.gauss(0, .015))) for i in range(n) for a in (i / n * T + .2,) for q in (R + ph[i] + r.gauss(0, .014),)])
    loft(b, S, rg, .2); b.box(S, (0, 0, 2.62), (.96, .92, .18), (0, 0, -.05), .035)
    for z in (.78, 1.86): b.tube('iron', [(math.cos(a) * .345, math.sin(a) * .345, z + .01 * math.sin(a * 2)) for a in (i / 18 * T for i in range(19))], [(.045, .016)] * 19, 6, .4, cap=False); [b.stone('iron', (math.cos(a) * .37, math.sin(a) * .37, z - .02), (.026, .026, .03), 0, 6) for a in (i / 7 * T for i in range(7))]
    b.tube('iron', [(.3, .12, 1.88), (.4, .16, 1.9), (.44, .17, 1.84), (.4, .16, 1.79)], .017, 7); chain3(b, [(.42, .16, 1.8), (.43, .17, 1.2), (.42, .13, .82)]); b.tube('iron', [V((.42, .13, .74)) + V((0, math.cos(a), math.sin(a))) * .07 for a in (i / 12 * T for i in range(11))], .015, 6)
    chain3(b, [(-.02, -.35, 1.84), (.2, -.42, 1.5), (.36, -.2, 1.45), (.4, .1, 1.7)])
    for i in range(16): a = r.uniform(0, T); q = r.uniform(.42, .6); b.stone('rock', (math.cos(a) * q, math.sin(a) * q, .012), [r.uniform(.03, .08)] * 2 + [.05], 0, 6)
    end3(b, .022)


def k_arch():
    b = Build(302); r = b.r; S = 'stone.block'
    for s in (-1, 1):
        for k in range(4): b.box(S, (r.gauss(0, .02), s * (1.04 + r.gauss(0, .015)), .19 + k * .36), (1.06 + r.uniform(-.05, .05), .32 + .05 * (k == 0), .355), (r.gauss(0, .012), 0, r.gauss(0, .02)), .035)
    for j, x in enumerate((-.4, -.2, 0, .2, .4)):           # five rings of brick, the front ones broken
        for R, h in ((.9, .15), (1.06, .15)):
            n = 19
            for i in range(n):
                a = (i + .5) / n * math.pi
                if (j == 4 and R > 1 and i in (5, 6, 7, 13)) or (j == 0 and i in (10, 11) and R > 1): continue
                q = R + h / 2 + r.gauss(0, .009); b.box('brick', (x + r.gauss(0, .008), math.cos(a) * q, 1.46 + math.sin(a) * q * .82), (.188, h, .15), (a, 0, 0), .008)
    b.box(S, (0, 0, 2.52), (1.0, .7, .13), wob=.03); b.tube('iron', [(.36, -.98, 1.62), (.36, 0, 1.59), (.36, .98, 1.63)], .022, 8); [b.box('iron', (.56, s * .98, 1.62), (.03, .2, .22), (0, 0, 0), .01) for s in (-1, 1)]
    chain3(b, [(.36, -.3, 1.58), (.36, -.31, 1.2)]); b.tube('iron', [(.36, -.31, 1.2), (.36, -.31, 1.1), (.38, -.27, 1.04), (.38, -.22, 1.06), (.37, -.2, 1.12)], [.016, .016, .015, .012, .003], 7)
    for i in range(12): s = r.choice((-1, 1)); b.box('brick', (r.uniform(-.3, .7), s * r.uniform(.72, 1.0), .03), (.2, .1, .065), (0, r.gauss(0, .1), r.uniform(0, T)), .01)
    end3(b, .018)


def k_up():
    b = Build(303); r = b.r
    for k in range(10):
        y = -.99; h = .2 + k * .2
        while y < .98:
            w = min(r.uniform(.6, 1.1), .99 - y); w = .99 - y if .99 - y - w < .3 else w; d = r.uniform(0, .04); b.box('stone.flag', (-.16 - k * .29 + r.gauss(0, .012), y + w / 2, (h - d) / 2), (.33, w - .01, h - d), (0, r.gauss(0, .015), r.gauss(0, .015)), .03); y += w
        if k in (1, 2, 5, 8): b.box('iron', (-.0 - k * .29, r.uniform(-.2, .2), h - .02), (.03, 1.5, .045), wob=.008)
    for i in range(80): k = r.randrange(0, 10); s = r.choice((-1, 1)); b.stone(r.choice(('ash', 'ash', 'rock')), (-.24 - k * .29, s * (.96 - abs(r.gauss(0, .13))), .2 + k * .2), (r.uniform(.03, .09), r.uniform(.03, .1), r.uniform(.015, .04)), 0, 7)
    end3(b, .025)


def k_down():
    b = Build(304); r = b.r; hole_floor(-2.92, -.02, -.96, .96)
    for k in range(10): b.box('stone.flag', (-.16 - k * .29, 0, -.16 - k * .2 - r.uniform(0, .03)), (.34, 1.98, .22), (r.gauss(0, .015), r.gauss(0, .02), r.gauss(0, .012)), .03)
    for k in range(9):
        for s in (-1, 1): [b.box('stone.block', (-2.8 + j * .56 + (k % 2) * .2, s * 1.12, -.175 - k * .28), (.54, .3 + r.uniform(-.04, .04), .27), wob=.035) for j in range(6)]
        for j in range(4): b.box('stone.block', (-3.06, -.85 + j * .56, -.175 - k * .28), (.3 + r.uniform(-.04, .04), .54, .27), wob=.035)
    end3(b, .025)


def k_niche():
    """A drying shelf: clay moulds, and what was burnt with them."""
    b = Build(305); r = b.r; a, c, z0, z1 = -.55, .55, .72, 1.3; S = 'stone.block'; hole_wall(a - .2, c + .2, z0 - .16, z1 + .2)
    b.box(S, (-.75, 0, 1), (.2, 1.9, 1.2), tint=1); b.box(S, (-.3, 0, z0 - .07), (.74, 1.46, .16), (.02, 0, 0), .03); b.box('iron', (-.06, 0, z1 + .04), (.12, 1.3, .06), wob=.012); bricks(b, a - .18, c + .18, z1 + .07, z1 + .24, -.05, .14, 0)
    for u in (a - .08, c + .08): bricks(b, u - .09, u + .09, z0, z1 + .02, -.06, .14, 0); b.box(S, (-.4, u, 1.01), (.5, .17, z1 - z0), wob=.02)
    for y, x, h, R in ((-.36, -.22, .3, .1), (-.12, -.3, .38, .11), (.1, -.18, .2, .085)): b.tube('brick', [(x, y, z0), (x, y, z0 + .03), (x, y, z0 + h * .7), (x, y, z0 + h), (x, y, z0 + h - .02), (x, y, z0 + h * .6)], [R * .7, R * .8, R, R * .92, R * .72, R * .6], 13, r.random(), .012)
    b.m = Matrix.Translation((-.22, .38, z0)); mound(b, .17, .1, seed=3); b.m = Matrix(); skull(b, (-.16, .36, z0 + .05), 1.05, .4); [bone(b, (-.12 - i * .05, .24 + i * .05, z0 + .05), HALF + r.gauss(0, .4), .28) for i in range(3)]
    end3(b, .008)


def k_statue():
    """A saint cast in iron and never freed: runners and half the mould still on it."""
    b = Build(306); r = b.r; S = 'stone.block'; b.box(S, (0, 0, .17), (.84, .84, .35), (0, 0, .03), .04); bricks(b, -.36, .36, .34, .5, .3, .12, .05); b.box(S, (-.05, 0, .42), (.62, .72, .16), wob=.03); n = 28; I = 'iron'
    prof = [(.48, .25, .3), (.62, .22, .27), (.95, .185, .225), (1.25, .165, .2), (1.48, .16, .225), (1.64, .15, .245), (1.74, .1, .17), (1.8, .062, .07), (1.86, .06, .06)]
    loft(b, I, [[V((.09 * max(0, z - 1) ** 1.5 + math.cos(a) * rx * f, math.sin(a) * ry * f, z)) for a in (i / n * T for i in range(n)) for f in (1 + .1 * max(0, 1.5 - z) * math.sin(a * 7 + z * 1.4),)] for z, rx, ry in prof], .3)
    H = (.1, 0, 1.96); b.tube(I, [(.02, 0, 1.94), (.06, 0, 1.97), (.12, 0, 1.96), (.18, 0, 1.92), (.2, 0, 1.9)], [(.05, .05), (.11, .1), (.115, .1), (.08, .08), (.03, .05)], 14, .2); b.tube(I, [(-.07, 0, 1.82), (-.02, 0, 1.96), (.03, 0, 2.05), (.12, 0, 2.06), (.19, .0, 2.0)], [(.07, .12), (.09, .13), (.05, .12), (.03, .11), (.015, .08)], 12, .4)   # hood over a smooth face
    for s in (-1, 1): b.tube(I, [(.03, s * .21, 1.62), (.08, s * .3, 1.36), (.26, s * .18, 1.28 + .05 * s), (.34, s * .03, 1.36)], [.085, .078, .062, .045], 10, .3)
    b.tube(I, [(.36, .0, .56), (.36, 0, 1.52)], .022, 8); b.box(I, (.36, 0, 1.56), (.13, .26, .13), wob=.01)
    for p, q in (((-.05, -.2, 1.55), (-.1, -.5, 1.9)), ((0, .22, 1.2), (-.02, .52, 1.5)), ((-.1, .05, 1.75), (-.36, .1, 2.12)), ((.0, -.2, .9), (.02, -.44, 1.08))): b.tube(I, [p, V(p).lerp(V(q), .6), q], [.032, .026, .028], 7, .6)
    for i in range(40):                                     # the mould, brick and clay, broken away in front
        a = r.uniform(1.9, 4.4); z = .5 + .8 * r.random() ** 1.5; b.box('brick', (math.cos(a) * .32, math.sin(a) * .36, z), (.12, .21, .085), (r.gauss(0, .06), r.gauss(0, .06), a), .012)
    for i in range(12): a = r.uniform(-1.2, 1.2); b.stone('ash', (math.cos(a) * .47, math.sin(a) * .5, .02), (r.uniform(.04, .1), r.uniform(.04, .1), .05), 0, 7)
    end3(b)


def k_altar():
    """A long brick forge; the grate still has fire under it."""
    b = Build(307); r = b.r; S = 'stone.block'; b.box(S, (0, 0, .08), (1.3, 2.3, .16), wob=.035); keep = b.m
    for a, L, d in ((0, 2.02, .5), (math.pi, 2.02, .5), (HALF, 1.0, 1.0), (-HALF, 1.0, 1.0)): b.m = Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((d - .06, 0, 0)); bricks(b, -L / 2, L / 2, .16, .8, 0, .13, .03, lambda y, z: a or abs(y + .1) > .24 or z > .55)
    b.m = keep; b.box('dark', (0, 0, .45), (.8, 1.8, .56)); b.box('iron', (.42, -.1, .58), (.1, .62, .05)); coals(b, .3, .5, -.31, .11, .17, 16, .12, .5)
    for x in (-.45, .45): b.box(S, (x, 0, .86), (.24, 2.14, .16), (0, 0, r.gauss(0, .01)), .03)
    for y in (-.94, .94): b.box(S, (0, y, .86), (.72, .26, .16), wob=.03)
    coals(b, -.34, .34, -.82, .82, .76, 170, .09, .42)
    for i in range(9): y = -.72 + i * .18; i != 5 and b.beam('iron', (-.4, y + r.gauss(0, .015), .95), (.4, y + r.gauss(0, .02), .945 - .03 * (i == 4)), .034, .03, wob=.004)
    for x in (-.25, .2): b.beam('iron', (x, -.84, .972), (x + .02, .84, .97), .03, .022, wob=.004)
    skull(b, (.1, .42, .98), 1.02, .7); bone(b, (-.12, .3, 1.0), 1.1, .34); b.tube('iron', [(.2, -.95, .97), (-.1, -.35, 1.0), (-.18, -.2, 1.0)], .012, 6); b.tube('iron', [(.28, -.93, .97), (-.1, -.38, 1.01), (-.12, -.18, 1.0)], .012, 6)
    b.m = Matrix.Translation((.62, .35, 0)); mound(b, .2, .09, seed=5); b.m = keep; end3(b, .01)


def k_rubble(seed=1):
    b = Build(320 + seed); r = b.r; mound(b, .5, .13, seed=seed)
    for i in range(6 if seed != 2 else 3): a = i * 2.4 + seed; d = .15 * i ** .5; b.box('stone.block', (math.cos(a) * d, math.sin(a) * d, .13 if i > 1 else .22), [r.uniform(.16, .36), r.uniform(.14, .32), r.uniform(.12, .24)], (r.random(), r.random(), a), .045)
    for i in range((8, 22, 12)[seed - 1]): a = r.uniform(0, T); d = .55 * r.random() ** .6; b.box('brick', (math.cos(a) * d, math.sin(a) * d, max(.035, .24 - .4 * d)), (.21, .1, .068), (r.gauss(0, .5), r.gauss(0, .5), r.uniform(0, T)), .012)
    for i in range(18): a = r.uniform(0, T); d = r.uniform(.25, .62); b.stone(r.choice(('rock', 'char')), (math.cos(a) * d, math.sin(a) * d, .015), [r.uniform(.03, .09)] * 2 + [r.uniform(.03, .07)], 0, 6)
    if seed != 2: [bone(b, (r.uniform(-.4, .4), r.uniform(-.4, .4), r.uniform(.05, .16)), r.uniform(0, T), .3, z=r.gauss(0, .3)) for i in range(4)]; skull(b, (.38, -.2, .02), 1.02, -.5)
    if seed == 3: b.tube('iron', [(-.5, .2, .05), (0, .1, .3), (.4, .16, .42)], .02, 7); chain3(b, [(-.2, .3, .2), (.1, .42, .06), (.4, .4, .02), (.55, .2, .02)])
    end3(b, .012)


def k_furnace():
    """Brick kiln mouth in the wall, its iron door hanging open."""
    b = Build(308); r = b.r; hole_wall(-.46, .46, .2, 1.26); S = 'stone.block'; zc = .84; R = .4
    out = lambda y, z: not (abs(y) < R + .16 and .3 < z < zc or (y * y + (z - zc) ** 2 < (R + .16) ** 2 and z >= zc))
    bricks(b, -.8, .8, .2, 1.72, .07, .15, .03, out); vault(b, R, zc, .1, .22, n=13); [bricks(b, s * (R + .08) - .08, s * (R + .08) + .08, .3, zc, .1, .22, 0) for s in (-1, 1)]
    b.box(S, (.1, 0, .1), (.36, 1.72, .2), wob=.03); b.box(S, (.15, 0, .27), (.34, 1.06, .08), wob=.02); b.box(S, (.05, 0, 1.78), (.26, 1.7, .16), (.015, 0, 0), .035)
    b.box('dark', (-.78, 0, .8), (.05, 1.4, 1.4)); b.box('dark', (-.4, -.52, .8), (.76, .1, 1.3)); b.box('dark', (-.4, .52, .8), (.76, .1, 1.3)); b.box('dark', (-.4, 0, 1.36), (.76, 1.1, .1)); coals(b, -.72, .16, -.4, .4, .32, 150, .3, .5)
    for i in range(5): b.beam('iron', (.2, -.34 + i * .17, .3), (.21, -.34 + i * .17 + r.gauss(0, .02), .54 - .08 * (i == 3)), .026, .026, wob=.003)
    b.m = Matrix.Translation((.22, R + .13, 0)) @ Matrix.Rotation(-.55, 4, 'Z'); n = 14; pl = [(0, .0, .36), (0, .74, .34), (0, .74, zc)] + [(0, .37 + .37 * math.cos(a), zc + .37 * math.sin(a)) for a in (i / 8 * math.pi for i in range(1, 8))] + [(0, 0, zc)]
    b.raw('iron', [V(p) + V((d, 0, 0)) for d in (.02, -.02) for p in pl], [tuple(range(len(pl))), tuple(range(2 * len(pl) - 1, len(pl) - 1, -1))] + [(i, len(pl) + i, len(pl) + (i + 1) % len(pl), (i + 1) % len(pl)) for i in range(len(pl))]); [b.box('iron', (.03, .34, z), (.025, .74, .07), (r.gauss(0, .02), 0, 0), .006) for z in (.5, .92)]; [b.stone('iron', (.045, .06 + i * .16, z - .01), (.02, .02, .025), 0, 6) for i in range(5) for z in (.5, .92)]; b.tube('iron', [(.04, .62, .74), (.1, .62, .74), (.1, .62, .62), (.04, .62, .62)], .013, 6)
    b.m = Matrix.Translation((.34, -.1, 0)); mound(b, .3, .09, seed=8); b.m = Matrix(); coals(b, .3, .42, -.2, .04, .05, 9, .03, .5); chain3(b, [(.2, -.72, 1.72), (.21, -.7, 1.2)]); b.tube('iron', [(.24, -.62, .02), (.17, -.7, 1.12)], .014, 6); b.box('iron', (.25, -.61, .04), (.05, .18, .06), wob=.008)
    end3(b, .008)


def k_crucible():
    b = Build(309); r = b.r; n = 20; b.box('stone.block', (0, 0, .07), (.92, .9, .15), (0, 0, .05), .04)
    for i in range(4): a = i / 4 * T + .5; b.beam('iron', (math.cos(a) * .4, math.sin(a) * .4, .1), (math.cos(a) * .37, math.sin(a) * .37, .72), .06, .045, wob=.008)
    for z, R in ((.46, .39), (.74, .4)): b.tube('iron', [(math.cos(a) * R, math.sin(a) * R, z) for a in (i / 20 * T for i in range(21))], [(.035, .018)] * 21, 6, .5, cap=False)
    ring = lambda R, z, j: [V((math.cos(a) * R * (1 + .012 * math.sin(3 * a + j)) + .06 * (z > .95) * max(0, math.cos(a)) ** 8, math.sin(a) * R, z - .05 * (z > .95) * max(0, math.cos(a)) ** 8)) for a in (i / 32 * T for i in range(32))]
    loft(b, 'char', [ring(R, z, j) for j, (R, z) in enumerate(((.12, .24), (.24, .28), (.32, .45), (.36, .7), (.375, .92), (.385, 1.0), (.34, 1.01), (.325, .94), (.32, .8)))], .5)
    b.raw('glow.heart', ring(.33, .925, 0), [tuple(range(32))]); [b.stone('char', (math.cos(a) * d, math.sin(a) * d, .915), (s, s * .7, .025), a * 2, 8) for a, d, s in ((.8, .2, .1), (2.4, .12, .07), (3.9, .22, .09), (5.3, .2, .06), (4.6, .06, .045), (1.8, .26, .05))]
    for a, L in ((.0, .5), (.16, .3), (-.2, .22), (2.6, .2)): p = [V((math.cos(a) * R, math.sin(a) * R, z)) for R, z in ((.38, .97), (.395, .9), (.385, .9 - L * .5), (.37, .9 - L))]; b.tube('glow.ember' if a < .1 and a > -.1 else 'iron', p, [.02, .024, .018, .013], 7)
    coals(b, -.24, .24, -.24, .24, .16, 60, .07, .5); b.tube('iron', [(.1, -.7, .02), (.06, -.42, .55), (.03, -.2, .98)], .015, 6)
    for i in range(12): a = r.uniform(0, T); d = r.uniform(.42, .58); b.stone(r.choice(('char', 'ash')), (math.cos(a) * d, math.sin(a) * d, .02), (.05, .04, .035), 0, 6)
    end3(b, .008)


def k_anvil():
    b = Build(310); r = b.r; b.box('stone.block', (0, 0, .2), (.62, .56, .42), (0, 0, .06), .05); b.box('iron', (0, 0, .45), (.42, .32, .09), (0, 0, .06), .012); b.box('iron', (0, 0, .56), (.25, .18, .16), wob=.012); b.box('iron', (-.04, 0, .71), (.56, .24, .15), (.012, .02, .02), .012)
    b.tube('iron', [(.22, 0, .72), (.36, 0, .73), (.48, .0, .755), (.55, 0, .775)], [(.07, .11), (.058, .075), (.036, .042), (.01, .012)], 10); b.beam('glow.ember', (-.1, -.2, .8), (.02, .13, .805), .045, .026, wob=.004); b.beam('iron', (-.18, -.44, .79), (-.1, -.2, .8), .045, .026, wob=.004)
    b.tube('oak', [(.4, -.34, .02), (.32, -.3, .52)], .02, 7); b.box('iron', (.42, -.35, .07), (.13, .26, .13), (.05, .16, -.1), .012); b.tube('iron', [(-.36, .1, .02), (-.33, .05, .62)], .011, 6); b.tube('iron', [(-.35, .18, .02), (-.33, .07, .62)], .011, 6); b.m = Matrix.Translation((.05, .2, 0)); mound(b, .34, .06, seed=11); b.m = Matrix()
    for i in range(18): a = r.uniform(0, T); d = r.uniform(.32, .56); b.stone(r.choice(('iron', 'char', 'ash')), (math.cos(a) * d, math.sin(a) * d, .012), (r.uniform(.02, .06), r.uniform(.02, .04), .025), 0, 6)
    end3(b, .01)


def k_ashheap():
    b = Build(311); r = b.r; mound(b, .56, .27, seed=21); b.m = Matrix.Translation((.24, -.2, 0)); mound(b, .3, .15, seed=22); b.m = Matrix()
    for i in range(46): a = r.uniform(0, T); d = .6 * r.random() ** .6; q = r.random(); b.stone('glow.ember' if q < .13 else 'char', (math.cos(a) * d, math.sin(a) * d * .85, max(.008, .25 * max(0, 1 - d / .56) ** .8)), [r.uniform(.015, .045)] * 2 + [.03], 0, 6)
    b.tube('oak', [(-.24, .2, .16), (-.62, .42, .62)], .019, 7); b.box('iron', (-.17, .16, .14), (.2, .19, .02), (.2, .75, -.5), .01); bone(b, (.1, .26, .14), .5, .34, z=.3); bone(b, (.3, .06, .13), 2, .28); skull(b, (.26, -.16, .13), 1.02, -.3)
    end3(b, .006)


def k_irondoor():
    """Two leaves of plate, barred, chained and bowed outward by whatever is behind."""
    b = Build(312); r = b.r; S = 'stone.block'; I = 'iron'
    for s in (-1, 1): [b.box(S, (.07, s * 1.0, .2 + k * .4), (.38 + r.uniform(-.04, .05), .32, .395), (0, 0, r.gauss(0, .02)), .035) for k in range(5)]
    b.box(S, (.09, -.52, 2.17), (.42, 1.3, .36), (.012, 0, 0), .04); b.box(S, (.08, .68, 2.17), (.4, 1.06, .36), (-.015, 0, 0), .04); b.box(S, (.14, 0, .04), (.5, 1.9, .1), wob=.03); b.box('dark', (-.02, 0, 1), (.04, 1.8, 2))
    bow = lambda y, z: .06 + .075 * max(0, 1 - ((abs(y) - .1) / .6) ** 2) * max(0, 1 - ((z - 1.2) / .75) ** 2) * (1.3 if y > 0 else .5)
    for s in (-1, 1):
        for k in range(4):
            z0, z1 = .1 + k * .47, .1 + (k + 1) * .47 + .025; m = 6; vs = [V((bow(s * lerp(.012, .85, i / m), lerp(z0, z1, j / 3)) + .012 * (k % 2) + r.gauss(0, .003), s * lerp(.012, .85, i / m), lerp(z0, z1, j / 3))) for j in range(4) for i in range(m + 1)]; b.raw(I, vs, [((m + 1) * j + i, (m + 1) * j + i + 1, (m + 1) * (j + 1) + i + 1, (m + 1) * (j + 1) + i)[::s] for j in range(3) for i in range(m)])
            for i in range(8): y = s * (.06 + i * .108); r.random() > .07 and b.stone(I, (bow(y, z0) + .018, y, z0 + .02), (.026, .024, .024), 0, 7)
        b.tube(I, [(bow(s * .02, z) + .02, s * .035, z) for z in (.1, .6, 1.1, 1.6, 1.99)], [(.045, .022)] * 5, 6, .3); [b.tube(I, [(.1, s * .87, z - .1), (.1, s * .87, z + .1)], .04, 9) for z in (.5, 1.55)]
        for z in (.5, 1.55): b.tube(I, [(.11, s * .84, z), (bow(s * .5, z) + .03, s * .5, z + .02), (bow(s * .24, z) + .03, s * .24, z - .01)], [(.055, .018), (.045, .018), (.012, .012)], 6, .7)
    for z, t in ((.82, .015), (1.32, -.03)): b.beam(I, (.24, -1.02, z - t), (.25, 1.02, z + t), .075, .12, wob=.012); [b.box(I, (.26, s * .98, z + s * t), (.16, .08, .22), wob=.01) for s in (-1, 1)]
    chain3(b, [(.3, -.9, 1.7), (.34, -.4, 1.2), (.35, 0, 1.06), (.35, .45, .72), (.3, .92, .45)], 1.5); chain3(b, [(.3, .92, 1.74), (.35, .4, 1.3), (.36, 0, 1.08), (.34, -.45, .75), (.3, -.92, .5)], 1.5); chain3(b, [(.36, .06, 1.0), (.37, .1, .6), (.34, .16, .3)], 1.3)
    b.box(I, (.38, 0, 1.06), (.13, .3, .34), (.06, 0, 0), .02); b.tube(I, [(.38, -.1, 1.2), (.38, -.1, 1.34), (.38, 0, 1.4), (.38, .1, 1.34), (.38, .1, 1.2)], .028, 8); b.tube('dark', [(.44, 0, 1.07), (.452, 0, 1.07)], .03, 9); b.box('dark', (.447, 0, 1.0), (.012, .022, .1))
    for y, z in ((.5, 1.05), (.56, 1.12), (-.35, 1.62)): b.raw('glow.ember', [(bow(y, z) + .016, y, z), (bow(y, z) + .016, y + .012, z + .06), (bow(y, z) + .016, y + .004, z + .15), (bow(y, z) + .016, y - .009, z + .07)], [(0, 1, 2, 3)])     # heat through torn plate
    b.raw('glow.ember', [(.1, -.8, .095), (.1, .8, .095), (.1, .8, .108), (.1, -.8, .108)], [(0, 1, 2, 3)])
    for i in range(16): b.stone(r.choice(('ash', 'char', 'rock')), (r.uniform(.3, .55), r.uniform(-1.05, 1.05), .02), (r.uniform(.03, .1), r.uniform(.03, .12), .04), 0, 7)
    skull(b, (.46, -.7, .0), 1.02, .5); end3(b, .01)


def k_grate():
    """Iron bars over a fire pit, level with the floor."""
    b = Build(313); r = b.r; h = .47; hole_floor(-h, h, -h, h); coals(b, -.56, .56, -.56, .56, -.42, 230, .08, .5)
    for a in range(4): b.m = Matrix.Rotation(a * HALF, 4, 'Z'); b.m = b.m @ Matrix.Translation((-.58, 0, 0)); bricks(b, -.56, .56, -.5, -.02, .06, .12, 0); b.m = Matrix.Rotation(a * HALF, 4, 'Z'); b.box('iron', (.45, 0, -.005), (.06, .96, .04), wob=.006)
    b.m = Matrix()
    for i in range(8): y = -.36 + i * .103; b.beam('iron', (-.45, y, -.005), (.45, y + r.gauss(0, .012), -.005 - .03 * (i == 5)), .036, .034, wob=.004)
    for x in (-.17, .15): b.beam('iron', (x, -.44, .008), (x + .01, .44, .008), .045, .02, wob=.004)
    end3(b, .005)


SETS3 = [('pillar', k_pillar, (0,), {}), ('arch', k_arch, (0, 1), {}), ('up', k_up, (0, 1), {}), ('down', k_down, (0, 1), {}), ('niche', k_niche, (0, 1), {}), ('statue', k_statue, (0, 1), {}), ('altar', k_altar, (0, 1), {}), ('rubble', k_rubble, (0,), {}), ('rubble2', k_rubble, (0,), dict(seed=2)), ('rubble3', k_rubble, (0,), dict(seed=3)),
         ('furnace', k_furnace, (0, 1), {}), ('crucible', k_crucible, (0,), {}), ('anvil', k_anvil, (0, 1), {}), ('ashheap', k_ashheap, (0,), {}), ('irondoor', k_irondoor, (0, 1), {}), ('grate', k_grate, (0,), {})]


# ---------------------------------------------------------------- ground
def floor3(seed=71):
    """Bedrock dressed flat in big broken pieces, patched with brick on edge; ash lies in the joints."""
    b = Build(seed); r = b.r; y = 0
    while y < 7.99:
        h = r.uniform(.7, 1.3); h = 8 - y if 8 - y < h + .6 else h; x0 = x = r.uniform(-.9, 0)
        while x < x0 + 7.99:
            w = r.uniform(.7, 1.7); w = x0 + 8 - x if x0 + 8 - x < w + .65 else w; cx, cy = x + w / 2, y + h / 2; q = r.random()
            if q < .05 and w < 1.5:                        # brick on edge
                v = y + .015; k = 0
                while v < y + h - .03:
                    d = min(.105, y + h - .015 - v); u = x + .015 - (k % 2) * .11
                    while u < x + w - .03:
                        a, c = max(u, x + .015), min(u + .225, x + w - .015)
                        if c - a > .05 and r.random() > .05: b.box('brick', ((a + c) / 2, v + d / 2, -.055 + r.gauss(0, .009)), (c - a - .014, d - .013, .1), (r.gauss(0, .05), r.gauss(0, .04), r.gauss(0, .03)), .009)
                        u += .225
                    v += .105; k += 1
            else:                                           # one slab, or cracked into angular parts
                n = 1 if q < .45 else 2 if q < .75 else 3; cut = sorted([0, 1] + [r.uniform(.25, .75) if n == 2 else (i + 1) / 3 + r.uniform(-.1, .1) for i in range(n - 1)]); up = w > h; sk = [r.uniform(-.14, .14) * (0 < f < 1) for f in cut]
                for f0, f1, s0, s1 in zip(cut, cut[1:], sk, sk[1:]):
                    z = max(-.018, r.gauss(0, .01) - (.012 if r.random() < .2 else 0)); g = .011
                    P = [(f0 * w - s0 + g, g), (f1 * w - s1 - g, g), (f1 * w + s1 - g, h - g), (f0 * w + s0 + g, h - g)] if up else [(g, f0 * h - s0 + g), (w - g, f0 * h + s0 + g), (w - g, f1 * h + s1 - g), (g, f1 * h - s1 - g)]
                    P = [(px + r.uniform(-.012, .012), py + r.uniform(-.012, .012)) for px, py in P]; vs = [(x + px, y + py, zz + r.gauss(0, .009) * (zz > -.1)) for zz in (-.12 , 0) for px, py in P]; vs = [(p[0], p[1], p[2] + z) for p in vs]; b.raw('stone.lava', vs, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
            x += w
        y += h
    b.make('N6_f', bevel=.022, smooth=SMOOTH); b = Build(seed + 1); r = b.r; b.raw('ash', [(0, 0, -.034), (8, 0, -.034), (8, 8, -.034), (0, 8, -.034)], [(0, 1, 2, 3)])
    for _ in range(620): s = r.uniform(.01, .045); b.stone(r.choice(('stone.lava', 'char', 'ash')), (r.uniform(0, 8), r.uniform(0, 8), -.012), (s, s * r.uniform(.6, 1), s * .7), r.uniform(0, T), 6)
    b.make('N6_g', smooth=SMOOTH)


def wall3(seed=72):
    """Rock cut with picks, faced with brick where it was rotten."""
    b = Build(seed); r = b.r; z = 0; packs = [(.7, 2.5, .72, 2.0), (4.4, 6.5, .32, 1.36), (6.9, 7.8, 1.68, 2.4)]
    b.m = Matrix.Rotation(-HALF, 4, 'Z')
    for a, c, z0, z1 in packs: bricks(b, a + .01, c - .01, z0 + .01, z1, -.07, .14, .035)
    b.m = Matrix()
    for h in (.32, .4, .64, .32, .32, .4, .225):
        x0 = x = r.uniform(-.7, 0); e = x + 8; zc = z + h / 2; bite = [(a + r.uniform(0, .34), c - r.uniform(0, .34), z0, z1) for a, c, z0, z1 in packs]
        while x < e - .01:
            w = r.uniform(.5, 1.5); w = e - x if e - x < w + .45 else w; parts = [(x, x + w)]
            for a, c, z0, z1 in bite:
                for off in (0, -8):
                    if z0 < zc < z1: parts = [p for s, t in parts for p in ((s, min(t, a + off)), (max(s, c + off), t)) if p[1] - p[0] > .06]
            for s, t in parts:
                d = r.uniform(-.06, .05); d = min(d, -.03) if any(z0 < zc < z1 and (abs(t - a - o) < .01 or abs(s - c - o) < .01) for a, c, z0, z1 in bite for o in (0, -8)) else d; b.box('stone.rock', ((s + t) / 2, .25 + d, zc), (t - s - .014, .5, h - .013), (r.gauss(0, .012), r.gauss(0, .012), r.gauss(0, .02)), .035)
                for _ in range(int((t - s) * h * 26)):      # pick marks
                    u, v = r.uniform(s + .05, t - .05), r.uniform(z + .05, z + h - .05); k = r.uniform(.05, .13); b.beam('stone.rock', (u - k * .5, d + .004, v - k), (u + k * .5, d + .002, v + k), .018, .014, wob=.003)
            x += w
        z += h
    dress(b, SKIN3, 'N6_f', .018); b = Build(seed + 1); b.raw('char', [(0, .16, 0), (8, .16, 0), (8, .16, 2.7), (0, .16, 2.7)], [(0, 1, 2, 3)]); b.make('N6_g')
