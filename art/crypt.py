"""First level under Vessenmoor: one chamber of the catacombs. Run after kit, yard, hero, fire, folk, film."""
WX, WY, WH = -3.9, 3.7, 2.7                      # the two far walls and their height
ARCH = (-2.4, -1.0, 1.35)                        # doorway in the left wall: from, to, where the curve starts
PIT = (1.3, 3.9, 2.15, 3.6)                      # stairs down: x0 x1 y0 y1
NICHES = [('y', -3.1, -1.9, .75, 1.3), ('y', -3.1, -1.9, 1.65, 2.2), ('y', -1.4, -.4, .95, 1.6), ('x', 1.0, 2.3, .75, 1.3), ('x', 1.0, 2.3, 1.65, 2.2), ('y', 4.5, 5.7, .8, 1.4)]


def crypt_materials():
    for name, wet, lo, hi in (('stone.flag', .9, (.02, .019, .019), (.115, .105, .092)), ('stone.block', .35, (.022, .021, .021), (.14, .125, .108))):
        m = bpy.data.materials.get('VM ' + name) or bpy.data.materials.new('VM ' + name); g = Nodes(m); pc, tint, p = g.attr('pc'), g.attr('tint', 'Fac'), g.pos()
        a, f, w = g.noise(pc, 5, 8, .72), g.noise(pc, 38, 4, .7), g.noise(p, .8, 6, .65)
        col = g.mix(g.ramp(a, .32, .68), lo, hi); col = g.mix(g.math('MULTIPLY', tint, .75), col, (.045, .036, .028)); col = g.mix(g.math('MULTIPLY', g.ramp(f, .55, .75), .5), col, lo)
        v = g.n('TexVoronoi', feature='DISTANCE_TO_EDGE'); g.put(v.inputs['Vector'], g.mix(.14, p, g.n('TexNoise').outputs[1])); v.inputs['Scale'].default_value = 1.1
        crack = g.math('MULTIPLY', g.ramp(v.outputs[0], .014, 0), g.ramp(w, .47, .56)); col = g.mix(crack, col, (.006, .005, .005))
        slime = g.math('MULTIPLY', g.ramp(w, .52, .66), .7); col = g.mix(slime, col, (.016, .021, .012))
        old = g.ramp(g.noise(p, .55, 7, .6), .6, .66); col = g.mix(g.math('MULTIPLY', old, .75 if wet > .5 else .3), col, (.05, .007, .004))
        rough = g.math('SUBTRACT', g.math('ADD', .62, g.math('MULTIPLY', a, .3)), g.math('MULTIPLY', g.ramp(w, .44, .7), wet * .62), True)
        g.surface(col, rough, g.bump(g.math('SUBTRACT', g.math('ADD', a, g.math('MULTIPLY', f, .4)), g.math('MULTIPLY', crack, 1.5)), .75, .025))
    m = bpy.data.materials.get('VM blood') or bpy.data.materials.new('VM blood'); g = Nodes(m); g.surface((.045, .003, .002), .12, g.bump(g.noise(g.pos(), 14, 4), .3, .01))
    m = bpy.data.materials.get('VM wax') or bpy.data.materials.new('VM wax'); g = Nodes(m); g.surface((.5, .4, .26), .5, Subsurface_Weight=.3, Emission_Color=(1, .4, .12), Emission_Strength=.25)
    emis('glow.wick', (1, .5, .14), 30); emis('glow.coal', (1, .13, .015), 7)


def skull(b, p, s=1, rot=0, tint=None):
    keep = b.m; b.m = keep @ Matrix.Translation(p) @ Euler((b.r.uniform(-.2, .2), b.r.uniform(-.25, .25), rot)).to_matrix().to_4x4() @ Matrix.Scale(s, 4)
    b.tube('bone', [(-.1, 0, .09), (-.085, 0, .095), (-.04, 0, .105), (.02, 0, .1), (.065, 0, .085), (.085, 0, .07)], [.02, .06, .085, .082, .06, .03], 12, tint, .02)
    b.tube('bone', [(.075, 0, .075), (.085, 0, .04), (.08, 0, .0)], [(.045, .03), (.04, .03), (.032, .024)], 8, tint, .03)
    for y in (-.03, .03): b.tube('dark', [(.07, y, .075), (.108, y, .07)], [.021, .017], 8)
    b.tube('dark', [(.09, 0, .045), (.118, 0, .035)], [.012, .006], 5)
    for y in (-.024, -.012, 0, .012, .024): b.box('bone', (.108, y, .008), (.01, .009, .018), wob=.001, tint=.2)
    b.m = keep


def bone(b, p, a, L=.36, tint=None, z=0):
    d = V((math.cos(a), math.sin(a), z)) * L / 2; p = V(p)
    b.tube('bone', [p - d * 1.02, p - d * .92, p - d * .7, p + d * .7, p + d * .92, p + d * 1.02], [.012, .03, .014, .014, .028, .012], 7, tint, .06)


def wall(b, axis, a0, a1, base=0, top=WH, holes=()):
    """Rough courses along x ('y' wall at WY) or along y ('x' wall at WX)."""
    r = b.r; z = base
    while z < top - .05:
        h = min(r.uniform(.24, .36), top - z); u = a0 - r.uniform(0, .3)
        while u < a1:
            w = r.uniform(.34, .74); c, zc = u + w / 2, z + h / 2; skip = any(h0 - .08 < c < h1 + .08 and z0 - .06 < zc < z1 + .06 for h0, h1, z0, z1 in holes)
            if axis == 'x' and ARCH[0] - .12 < c < ARCH[1] + .12 and math.hypot(max(abs(c - (ARCH[0] + ARCH[1]) / 2), 0), max(0, zc - ARCH[2])) < .82 + w * .12: skip = True
            if not skip and not (z > top - .5 and r.random() < .22):
                o = r.uniform(-.035, .045); s = (w - .018, .5, h - .016)
                b.box('stone.block', (c, WY + .25 + o, zc) if axis == 'y' else (WX - .25 - o, c, zc), s if axis == 'y' else (s[1], s[0], s[2]), (r.gauss(0, .008), r.gauss(0, .008), r.gauss(0, .012)), .018)
            u += w
        z += h


def pillar(b, x, y, h=2.9, R=.34):
    r = b.r
    b.box('stone.block', (x, y, .1), (R * 2.9, R * 2.9, .2), (0, 0, r.gauss(0, .02)), .02); b.box('stone.block', (x, y, .27), (R * 2.5, R * 2.5, .15), (0, 0, r.gauss(0, .03)), .02, taper=.88)
    z = .34
    while z < h - .3:
        k = r.uniform(.36, .52); k = min(k, h - .3 - z + .05); n = 8; q = r.gauss(0, .04); rs = [R * r.uniform(.97, 1.03) for _ in range(n)]; vs = []
        for zz, m in ((0, .95), (.03, 1), (k - .03, 1), (k, .95)): vs += [(x + math.cos((i + .5) / n * T + q) * rs[i] * m, y + math.sin((i + .5) / n * T + q) * rs[i] * m, z + zz) for i in range(n)]
        b.raw('stone.block', vs, [(j * n + i, j * n + (i + 1) % n, j * n + n + (i + 1) % n, j * n + n + i) for j in range(3) for i in range(n)] + [tuple(range(3 * n, 4 * n))]); z += k
    if h > 2: b.box('stone.block', (x, y, h - .2), (R * 2.3, R * 2.3, .2), wob=.02, taper=1.25); b.box('stone.block', (x, y, h - .02), (R * 3, R * 3, .16), wob=.02)


def candles(b, x, y, z, n, seed=0):
    r = random.Random(seed)
    for i in range(n):
        a, d = i * 2.4, .045 * math.sqrt(i) * 1.6; h = r.uniform(.05, .19); cx, cy = x + math.cos(a) * d, y + math.sin(a) * d
        b.tube('wax', [(cx, cy, z), (cx, cy, z + .012), (cx, cy, z + h)], [.04, .025, .021], 8, rough=.09); b.tube('glow.wick', [(cx, cy, z + h + .004), (cx, cy, z + h + .02), (cx + .003, cy, z + h + .055)], [.003, .008, .001], 6)


def splat(b, x, y, R, seed, z=.012):
    r = random.Random(seed); n = 40; ph = [r.uniform(0, T) for _ in range(4)]
    pts = [(x + math.cos(i / n * T) * R * (1 + .22 * math.sin(3 * i / n * T + ph[0]) + .16 * math.sin(7 * i / n * T + ph[1]) + .1 * math.sin(13 * i / n * T + ph[2])), y + math.sin(i / n * T) * R * .8 * (1 + .2 * math.sin(4 * i / n * T + ph[3])), z) for i in range(n)]
    b.raw('blood', pts, [tuple(range(n))])
    for _ in range(16): a, d = r.uniform(0, T), R * r.uniform(1.1, 2.1); q = r.uniform(.01, .045); b.raw('blood', [(x + math.cos(a) * d + math.cos(k / 8 * T) * q, y + math.sin(a) * d * .8 + math.sin(k / 8 * T) * q, z) for k in range(8)], [tuple(range(8))])


def chamber():
    wipe('C_'); crypt_materials(); folk_materials(); b = Build(21); r = b.r; x0, x1, y0, y1 = PIT
    # floor
    b.raw('dark', [(-4, -9, -.09), (9, -9, -.09), (9, y0, -.09), (-4, y0, -.09)], [(0, 1, 2, 3)]); b.raw('dark', [(-4, y0, -.09), (x0, y0, -.09), (x0, 4, -.09), (-4, 4, -.09)], [(0, 1, 2, 3)]); b.raw('dark', [(x1, y0, -.09), (9, y0, -.09), (9, 4, -.09), (x1, 4, -.09)], [(0, 1, 2, 3)])
    y = -8.6
    while y < WY:
        h = min(r.uniform(.42, .66), max(.12, (y0 - y) if y < y0 - .1 else 9)); x = WX - r.uniform(0, .4)
        while x < 8.6:
            w = r.uniform(.42, .95)
            if y + h / 2 > y0 - .02:
                if x < x0 < x + w: w = x0 - x
                if x0 - .02 <= x < x1: x = x1; continue
            if w > .08:
                sink = r.random() < .12; b.box('stone.flag', (x + w / 2, y + h / 2, -.06 + r.gauss(0, .006) - (.03 if sink else 0)), (w - .022, h - .022, .12), (r.gauss(0, .009), r.gauss(0, .009), r.gauss(0, .008)), .014)
            x += w
        y += h
    b.make('C_floor', bevel=.016)
    # walls, niches, doorway
    b = Build(22); r = b.r
    wall(b, 'y', WX - .4, 9, holes=[n[1:] for n in NICHES if n[0] == 'y']); wall(b, 'x', -9, WY + .3, holes=[n[1:] for n in NICHES if n[0] == 'x'])
    for ax, a, c, z0, z1 in NICHES:
        m, w = (a + c) / 2, c - a
        def at(u, d, z): return (u, WY + d, z) if ax == 'y' else (WX - d, u, z)
        def sz(u, d, z): return (u, d, z) if ax == 'y' else (d, u, z)
        b.box('stone.block', at(m, .72, (z0 + z1) / 2), sz(w + .7, .3, z1 - z0 + .7)); b.box('stone.block', at(m, .26, z0 - .06), sz(w + .34, .62, .13), wob=.02); b.box('stone.block', at(m, .26, z1 + .07), sz(w + .34, .62, .16), wob=.02)
        for u in (a - .06, c + .06): b.box('stone.block', at(u, .26, (z0 + z1) / 2), sz(.14, .56, z1 - z0), wob=.02)
        q = -math.pi / 2 if ax == 'y' else 0; u = a + .14
        while u < c - .1: skull(b, at(u, r.uniform(.05, .2), z0), r.uniform(.95, 1.15), q + r.gauss(0, .35)); u += r.uniform(.2, .36)
        for _ in range(9): bone(b, at(r.uniform(a + .2, c - .2), r.uniform(.2, .5), z0 + r.uniform(.03, .2)), r.uniform(-.5, .5) + (0 if ax == 'y' else math.pi / 2), .42)
    mid, R = (ARCH[0] + ARCH[1]) / 2, (ARCH[1] - ARCH[0]) / 2
    for i in range(9): a = (i + .5) / 9 * math.pi; b.box('stone.block', (WX - .2, mid + math.cos(a) * (R + .15), ARCH[2] + math.sin(a) * (R + .15)), (.62, .31, .34), (a - math.pi / 2, 0, 0), .015)
    for s in (-1, 1):
        for k in range(4): b.box('stone.block', (WX - .2 + r.gauss(0, .01), mid + s * (R + .15), .17 + k * .335), (.62, .32, .325), wob=.015)
    for k in range(5):      # steps up into the passage
        b.box('stone.flag', (WX - .2 - k * .32, mid, -.05 + k * .13), (.36, R * 2, .24), wob=.015)
    # stairs down
    for k in range(9): b.box('stone.flag', (x0 + .15 + k * .29, (y0 + y1) / 2, -.17 - k * .17), (.33, y1 - y0, .2), (r.gauss(0, .012), 0, r.gauss(0, .01)), .02)
    for k in range(6):
        b.box('stone.block', ((x0 + x1) / 2, y1 + .16, -.16 - k * .3), (x1 - x0 + .3, .3, .29), wob=.02); b.box('stone.block', (x1 + .15, (y0 + y1) / 2, -.16 - k * .3), (.3, y1 - y0 + .4, .29), wob=.02)
    x = x0 + .3
    while x < x1 + .3: w = r.uniform(.4, .62); (r.random() < .87) and b.box('stone.block', (x + w / 2, y0 - .1, .14), (w - .02, .24, .3 + r.uniform(-.06, .04)), (r.gauss(0, .02), 0, r.gauss(0, .03)), .02); x += w
    b.box('stone.block', (x1 + .14, (y0 + y1) / 2, .15), (.26, 1.5, .32), wob=.02)
    for q in (x0 + .05, x1 + .14): b.box('stone.block', (q, y0 - .1, .34), (.32, .32, .72), wob=.02); b.box('stone.block', (q, y0 - .1, .74), (.4, .4, .1), wob=.015)
    skull(b, (x1 + .14, y0 - .1, .79), 1.15, -.9)
    pillar(b, -2.25, .25); pillar(b, -.3, 2.55); pillar(b, 6.3, .8); pillar(b, 1.6, -4.5, 1.15)
    for i in range(9): a = i * 2.4; b.box('stone.block', (2.4 + math.cos(a) * .25 * i ** .5, -4.0 + math.sin(a) * .3 * i ** .5, .09), (.3, .24, .2), (r.random(), r.random(), a), .03)
    b.make('C_wall', bevel=.018)
    # tomb with its lid pushed aside
    b = Build(23); r = b.r; b.m = Matrix.Translation((-2.35, 2.35, 0)) @ Euler((0, 0, .06)).to_matrix().to_4x4()
    b.box('stone.block', (0, 0, .09), (1.1, 2.1, .18), wob=.015)
    for x in (-.4, .4): b.box('stone.block', (x, 0, .45), (.13, 1.86, .56), wob=.012)
    for y in (-.88, .88): b.box('stone.block', (0, y, .45), (.92, .13, .56), wob=.012)
    b.box('dark', (0, 0, .3), (.75, 1.7, .1))
    for k in range(5): b.box('stone.block', (.475, -.7 + k * .35, .45), (.05, .06, .5), wob=.006)
    keep = b.m; b.m = keep @ Matrix.Translation((.24, -.1, .8)) @ Euler((0, .07, .24)).to_matrix().to_4x4()
    b.box('stone.block', (0, 0, 0), (1.05, 2.0, .13), wob=.012); b.box('stone.block', (0, 0, .09), (.8, 1.75, .08), wob=.01, taper=.82)
    b.box('stone.block', (0, -.1, .15), (.09, 1.1, .05), wob=.004); b.box('stone.block', (0, .3, .15), (.42, .09, .05), wob=.004); b.tube('stone.block', [(0, .5, .14), (0, .5, .18)], [.08, .05], 10)
    b.m = keep; candles(b, .1, -.8, .92, 6, 3); candles(b, .47, .35, .86, 4, 5); b.m = Matrix()
    # clutter
    barrel(b, -3.35, .55, .95); barrel(b, -3.3, -.25, .8); barrel(b, 5.0, 3.2, 1); barrel(b, 5.75, 3.1, .9)
    b.m = Matrix.Translation((4.75, 1.95, 0)) @ Euler((0, 0, -1.2)).to_matrix().to_4x4()          # chest, front toward the room
    b.box('oak', (0, 0, .22), (.82, .5, .4), wob=.008)
    n = 8; vs = [(x, -math.cos(i / n * math.pi) * .26, .42 + math.sin(i / n * math.pi) * .2) for x in (-.42, .42) for i in range(n + 1)]; b.raw('oak', vs, [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)] + [tuple(range(n + 1))[::-1], tuple(range(n + 1, 2 * n + 2))])
    for x in (-.32, 0, .32): b.box('iron', (x, 0, .22), (.055, .53, .43), wob=.003); b.tube('iron', [(x, -math.cos(i / 8 * math.pi) * .265, .42 + math.sin(i / 8 * math.pi) * .205) for i in range(9)], [(.028, .008)] * 9, 6)
    b.box('iron', (0, -.275, .36), (.13, .03, .16), wob=.003); b.m = Matrix()
    # what is left of somebody, under the ghoul
    splat(b, 3.35, -.55, .62, 4); splat(b, 2.5, -1.2, .16, 9); splat(b, 1.9, -1.0, .1, 10); splat(b, -2.9, -1.1, .3, 12)
    b.tube('rag', [(3.0, -.95, .06), (3.2, -.75, .12), (3.45, -.5, .15), (3.7, -.3, .13), (3.9, -.12, .1)], [(.1, .06), (.2, .11), (.21, .13), (.2, .12), (.13, .08)], 12, rough=.12)
    b.tube('gore', [(3.3, -.68, .19), (3.42, -.55, .25), (3.55, -.44, .2)], [.05, .1, .05], 9, rough=.3); b.tube('flesh', [(3.85, -.1, .1), (4.15, .02, .07), (4.45, -.12, .06)], [.07, .055, .035], 8); b.tube('flesh', [(3.2, -.95, .1), (3.0, -1.25, .05), (2.75, -1.32, .04)], [.05, .035, .03], 8)
    for k in range(5): a = .2 + k * .13; b.tube('bone', [(3.4 + k * .06, -.62 + k * .05, .17), (3.36 + k * .06, -.55 + k * .05, .33), (3.45 + k * .06, -.47 + k * .05, .36)], [.011, .01, .006], 6)
    for _ in range(46):
        x, y = r.uniform(-3.6, 7), r.uniform(-6, 3.4)
        if (x0 - .3 < x < x1 + .4 and y > y0 - .4) or math.hypot(x - .7, y + .9) < .8: continue
        if r.random() < .22: skull(b, (x, y, .0), 1, r.uniform(0, T))
        else: bone(b, (x, y, .03), r.uniform(0, T), r.uniform(.16, .4))
    for _ in range(160): x, y = r.uniform(-3.8, 7), r.uniform(-6, 3.6); (x0 - .2 < x < x1 + .3 and y > y0 - .3) or b.stone('rock', (x, y, .012), [r.uniform(.03, .1)] * 2 + [r.uniform(.02, .07)], 0, 6)
    candles(b, -3.55, -2.75, 0, 7, 8); candles(b, -.62, 2.0, .2, 3, 2)
    # chains and the torch
    def chain(x, y, z, n, ax):
        for k in range(n): e = k % 2; b.tube('iron', [(x + math.cos(a) * .022 * (e if ax else 1 - e), y + math.cos(a) * .022 * ((1 - e) if ax else e), z - k * .052 + math.sin(a) * .035) for a in [i / 8 * T for i in range(9)]], .006, 5, cap=False)
    chain(WX + .06, .1, 2.2, 22, 1); chain(WX + .06, .5, 2.2, 17, 1); chain(5.0, WY - .06, 2.3, 20, 0)
    for z in (1.02, 1.12): b.tube('iron', [(WX + .06 + math.cos(i / 10 * T) * .05, .1, z + math.sin(i / 10 * T) * .06) for i in range(11)], .012, 6)
    X = .55; b.tube('iron', [(X, WY, 1.35), (X, WY - .2, 1.3), (X, WY - .26, 1.42)], .018, 6); b.tube('oak', [(X, WY - .2, 1.18), (X, WY - .27, 1.68)], [.022, .035], 7); b.tube('iron', [(X, WY - .265, 1.62), (X, WY - .275, 1.75)], [.04, .085], 9, cap=False)
    for q in range(12): b.box('glow.coal', (X + r.gauss(0, .03), WY - .275 + r.gauss(0, .03), 1.75 + r.uniform(-.02, .03)), (.04, .03, .03), (r.random(), r.random(), r.random()))
    b.make('C_prop')
    light('C_torch', 'POINT', V((X, WY - .42, 1.98)), 62, (1, .42, .12), .09); light('C_cand', 'POINT', V((-2.2, 1.55, 1.2)), 9, (1, .5, .18), .06); light('C_cand2', 'POINT', V((-3.45, -2.7, .32)), 6, (1, .5, .18), .05)
    light('C_fill', 'POINT', WIZ + V((2.6, -2.2, 3.4)), 210, (.62, .74, 1), .5); light('C_fill2', 'POINT', V((5.4, -.9, 2.0)), 34, (1, .55, .3), .3)
    light('C_deep', 'POINT', V((x1 - .5, (y0 + y1) / 2, -.75)), 26, (1, .12, .03), .2); light('C_hall', 'POINT', V((WX - 1.2, mid, 1.3)), 5, (.35, .5, 1), .3)


def crypt_view(px=(1600, 900), samples=48, width=13.4, aim=(.1, .1)):
    s = studio('Crypt', px, samples, (.1, .13, .2), .012); m = Euler((math.radians(60), 0, math.radians(45))).to_matrix()
    eye('K_cam', m @ V((aim[0], aim[1], 45)), ortho=width, rot=m.to_euler()); return s


def bolt(p, d, k, seed=0):
    """Firebolt: burning core with torn streaks behind. k 0..1 grows after the hit."""
    wipe('B_'); 
    if p is None: return
    r = random.Random(seed); b = Build(seed); p, d = V(p), V(d).normalized()
    if k <= 0:
        b.tube('glow.fire', [p - d * .5, p - d * .3, p - d * .1, p, p + d * .05], [.004, .025, .05, .055, .01], 9, rough=.25)
        for _ in range(16): o = V((r.gauss(0, .06), r.gauss(0, .06), r.gauss(0, .06))); q = p - d * r.uniform(.1, .9) + o; b.tube('glow.coal', [q, q - d * r.uniform(.05, .2)], [r.uniform(.004, .014), .001], 5)
        light('B_l', 'POINT', p, 130, (1, .4, .1), .06)
    else:
        for _ in range(70):
            v = V((r.gauss(0, 1), r.gauss(0, 1), r.gauss(.4, 1))).normalized() * r.uniform(.3, 1.5); q = p + v * k ** .6 + V((0, 0, -1.6 * k * k)); q.z = max(.02, q.z)
            b.tube('glow.fire' if k < .25 else 'glow.coal', [q, q - v * .09 * (1 - k)], [max(.001, r.uniform(.006, .022) * (1 - k)), .001], 5)
        if k < .9: light('B_l', 'POINT', p, 420 * (1 - k) ** 3, (1, .38, .1), .15)
    b.make('B_', smooth=SMOOTH)


FPS, LAST, BLEND = 24, 150, 14
WIZ, BONES, AIMZ = V((.75, -.85, 0)), (V((-3.75, -1.7, .0)), V((-1.35, -1.25, 0))), 1.15


def act(i):
    """One moment of the scene."""
    t = i / FPS; hit = 3.15; go = 2.72; d = BONES[1] - BONES[0]; yaw = math.atan2(d.y, d.x); k = min(1, t / 2.95); at = BONES[0] + d * k; dead = max(0, min(1, (t - hit) / 1.35))
    c = math.atan2(BONES[1].y - WIZ.y, BONES[1].x - WIZ.x); turn = c + .0
    raise_ = ease((t - 1.75) / .75) * .55 + ease((t - 2.55) / .17) * .45 - ease((t - 3.5) / 1.0); hf = ease((t - 1.8) / .8) * (t < go)
    palm, stone = wizard(WIZ, turn, 1, 0, 0, t, raise_, 0, 260, hf)
    skeleton(at, yaw, d.length * k / STRIDE % 1, 1 if t < 2.95 else 0, t, ease((t - 2.5) / .9) * .35, dead, 3)
    skeleton(V((-2.7, -3.75, 0)), .95, .12, .0, t, 0, 0, 9, prefix='S2_', helm=False, shield=False)
    ghoul(V((3.95, .15, 0)), math.radians(-128), 0, 0, t)
    chest_ = at + V((0, 0, AIMZ)); globals()['_palm'] = palm if t < go else globals().get('_palm', palm)
    if t < go: bolt(None, 0, 0)
    elif t < hit: a = V(_palm); bolt(a.lerp(chest_, (t - go) / (hit - go)), chest_ - a, 0, i)
    else: bolt(chest_, (1, 0, 0), min(1, (t - hit) / 1.1), 5) if t < hit + 1.05 else bolt(None, 0, 0)
    f = 1 + .13 * math.sin(t * 13) + .1 * math.sin(t * 21.7 + 1); bpy.data.objects['C_torch'].data.energy = 62 * f; bpy.data.objects['C_cand'].data.energy = 9 * (2 - f)
