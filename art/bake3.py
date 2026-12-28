"""The village for the game: ground tiles, houses, yard things, villagers and flames. Run after yard, crypt, bake and bake2."""
CLOTHS.update(dress=((.05, .035, .03), (.15, .1, .075)), apron=((.1, .085, .065), (.27, .235, .18)), shawl=((.05, .02, .018), (.15, .055, .045)), linen=((.12, .1, .075), (.34, .3, .23)),
              moss=((.022, .028, .016), (.075, .085, .045)), locks=((.03, .018, .01), (.11, .065, .035)), grey=((.17, .165, .155), (.42, .41, .38)), wool=((.028, .034, .045), (.085, .1, .125)))
D2 = math.radians


def lit_off():
    wipe('Y_')


# ---------------------------------------------------------------- ground
def g_grass():
    b = Build(61); r = b.r
    b.raw('ground', [(-.01, -.01, -.03), (8.01, -.01, -.03), (8.01, 8.01, -.03), (-.01, 8.01, -.03)], [(0, 1, 2, 3)])
    def per(x, y, s): return sum(math.sin(math.tau * (x * i + y * j) / 8 + p) * a for i, j, p, a in s) 
    S = [(r.randint(-3, 3), r.randint(-3, 3), r.uniform(0, 6), r.uniform(.3, 1)) for _ in range(9)]; S2 = [(r.randint(-2, 2), r.randint(-2, 2), r.uniform(0, 6), r.uniform(.3, 1)) for _ in range(6)]
    for _ in range(5200):
        x, y = r.uniform(0, 8), r.uniform(0, 8); k = per(x, y, S)
        if k < -1.5 + r.uniform(-.6, .6): continue
        t = .4 + per(x, y, S2) * .16; tall = .05 + max(0, k) * .025
        for _ in range(r.randint(5, 8)):
            a = r.uniform(0, math.tau); l = tall * r.uniform(.6, 1.3); w = .006 + l * .03; le = r.uniform(.5, 1.6) * l; d = V((math.cos(a), math.sin(a), 0)); s = V((-d.y, d.x, 0)) * w; o = V((x + r.gauss(0, .05), y + r.gauss(0, .05), -.03)); m = o + d * le * .4 + V((0, 0, l * .7)); e = o + d * le + V((0, 0, l * r.uniform(.6, .9)))
            b.raw('grass', [o - s, o + s, m + s * .7, m - s * .7, e], [(0, 1, 2, 3), (3, 2, 4)], tint=max(0, min(1, t + r.uniform(-.3, .3))))
    for _ in range(26): s = r.uniform(.03, .1); b.stone('rock', (r.uniform(0, 8), r.uniform(0, 8), -.03), (s, s * r.uniform(.6, 1), s * .5), r.uniform(0, 3))
    b.make('B1_g', bevel=0)


def g_mud():
    b = Build(62); r = b.r; N = 260; vs, fs = [], []
    S = [(r.randint(-7, 7), r.randint(-7, 7), r.uniform(0, 6), r.uniform(.2, 1)) for _ in range(26)]
    hoof = [(r.uniform(0, 8), r.uniform(0, 8), r.uniform(.05, .11), r.uniform(0, 3)) for _ in range(150)]
    for j in range(N + 1):
        for i in range(N + 1):
            x, y = i / N * 8, j / N * 8; h = sum(math.sin(math.tau * (x * a + y * c) / 8 + p) * q for a, c, p, q in S) * .0045
            for hx, hy, R, a in hoof:
                dx, dy = (x - hx + 4) % 8 - 4, (y - hy + 4) % 8 - 4
                if abs(dx) < .3 and abs(dy) < .3: u, v = dx * math.cos(a) + dy * math.sin(a), -dx * math.sin(a) + dy * math.cos(a); q = math.hypot(u / 1.5, v) / R; h += -.035 * math.exp(-q ** 4) + .012 * math.exp(-((q - 1.25) / .25) ** 2)
            vs.append((x, y, h - .01))
    for j in range(N):
        for i in range(N): a = j * (N + 1) + i; fs.append((a, a + 1, a + N + 2, a + N + 1))
    me = bpy.data.meshes.new('B1_mud'); me.from_pydata(vs, [], fs); me.attributes.new('mask', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', [1, 0, 0, 1] * len(vs)); me.polygons.foreach_set('use_smooth', [True] * len(fs)); me.materials.append(material('ground'))
    scene().collection.objects.link(bpy.data.objects.new('B1_mud', me))
    for _ in range(260): s = r.uniform(.015, .06); b.stone('rock', (r.uniform(0, 8), r.uniform(0, 8), -.015), (s, s * r.uniform(.6, 1), s * .7), r.uniform(0, 3))
    for _ in range(90): a = r.uniform(0, 3); x, y = r.uniform(0, 8), r.uniform(0, 8); b.box('thatch', (x, y, .004), (r.uniform(.08, .25), .008, .006), (0, 0, a))
    b.make('B1_g')


def g_cobble():
    b = Build(63); r = b.r; y = 0; row = 0
    b.raw('ground', [(-.01, -.01, -.045), (8.01, -.01, -.045), (8.01, 8.01, -.045), (-.01, 8.01, -.045)], [(0, 1, 2, 3)])
    while row < 36:
        sy = 8 / 36; y = row * sy; x = r.uniform(-.3, 0); e = x + 8
        while x < e - .01:
            w = r.uniform(.19, .34); w = e - x if e - x < w + .15 else w
            b.stone('cobble', (x + w / 2, y + sy / 2 + math.sin((x + w / 2) * math.tau / 8 * 2 + 1) * .05, -.02 + r.uniform(-.016, .012)), (w * 1.1, sy * 1.12, .08), r.uniform(-.12, .12)); x += w
        row += 1
    for _ in range(420):
        x, yy = r.uniform(0, 8), r.uniform(0, 8); a = r.uniform(0, 6); l = r.uniform(.03, .07); d = V((math.cos(a), math.sin(a), 0)) * l; o = V((x, yy, -.02)); s = V((-d.y, d.x, 0)) * .13
        b.raw('grass', [o - s, o + s, o + d + V((0, 0, .04))], [(0, 1, 2)], tint=.2)
    b.make('B1_g')


# ---------------------------------------------------------------- building helpers
def laid(b, n0, n1, z0, z1, at, side, holes=(), lo=.2, hi=.32, mat='stone', far=0, broken=0):
    """Courses of rough stone. side 'f' faces -y at y=at, 'g' faces +x at x=at. far shifts the wall along its other axis."""
    r = b.r; z = z0
    while z < z1 - .05:
        h = min(r.uniform(lo, hi), z1 - z); u = n0
        while u < n1 - .02:
            w = r.uniform(.28, .66); w = n1 - u if n1 - u < w + .18 else w; c = u + w / 2
            if not any(abs(c - hx) < hw and hz0 < z + h / 2 < hz1 for hx, hw, hz0, hz1 in holes) and not (broken and z + h > z1 - broken * (.5 + .5 * math.sin(c * 2.3 + at)) - r.uniform(0, .3)):
                o = r.uniform(-.03, .03)
                if side == 'f': b.box(mat, (c, at + o, z + h / 2), (w - .02, .32, h - .02), wob=.022)
                else: b.box(mat, (at + o, c, z + h / 2), (.32, w - .02, h - .02), wob=.022)
            u += w
        z += h


def boards(b, x, y0, y1, z, rise, mat='wood', t=.06):
    n = max(6, int((y1 - y0) / .2)); w = (y1 - y0) / n; c = (y0 + y1) / 2; H = (y1 - y0) / 2
    for q in range(n):
        y = y0 + (q + .5) * w; h = rise * (1 - abs(y - c) / H) - .03
        if h > .05: b.box(mat, (x, y, z + h / 2), (t, w - .012, h), (b.r.uniform(-.008, .008), 0, 0), wob=.01)


def door(b, x, y, w=.95, h=1.9):
    n = 5
    for k in range(n): b.box('oak', (x - w / 2 + (k + .5) * w / n, y + .02, h / 2 + .03), (w / n - .01, .07, h), wob=.008)
    for z in (.5, 1.5): b.box('iron', (x - .04, y - .03, z), (w * .84, .02, .06))
    b.box('oak', (x, y - .06, h + .12), (w + .45, .24, .2), (0, .02, 0))
    for s in (-1, 1): b.box('oak', (x + s * (w / 2 + .08), y - .04, h / 2 + .03), (.15, .2, h + .05))
    b.tube('iron', [(x + w * .32, y - .05, 1.05), (x + w * .32, y - .1, 1.0), (x + w * .32, y - .05, .95)], .012, 5)
    b.box('stone', (x, y - .38, .05), (w + .5, .55, .16), wob=.03)


def stack(b, x, y, z0, z1, w=.9):
    r = b.r; z = z0
    while z < z1:
        h = r.uniform(.17, .26)
        for sx in (-1, 1):
            for sy in (-1, 1): e = r.uniform(-.1, .1); b.box('stone', (x + sx * w * .25 + e * .2, y + sy * w * .25, z + h / 2), (w * .5 + e, w * .5, h - .015), (0, 0, r.uniform(-.05, .05)), wob=.025)
        z += h
    for sx in (-1, 0, 1): b.box('stone', (x + sx * w * .36, y, z1 + .06), (w * .36, w * 1.05, .12), wob=.02)
    b.box('dark', (x, y, z1 + .1), (w * .45, w * .45, .09))


def p_inn():
    inn(); wipe('Y_win'); wipe('Y_lamp')
    M = Matrix.Rotation(-.03, 4, 'Z') @ Matrix.Translation((4, -2.75, .02))
    for o in list(scene().objects):
        if o.name.startswith('Y_inn'): o.matrix_world = M @ o.matrix_world; o.name = 'B1_' + o.name


def p_cottage(seed=33, L=4.6, D=3.4, wall='plaster', kind='thatch', turn_=0, lit=True):
    """turn_ 1 puts the front on the +x side instead."""
    b = Build(seed); r = b.r
    if turn_: b.m = Matrix.Rotation(HALF, 4, 'Z')
    F, G = -D / 2, L / 2; e = -1 if turn_ else 1; dx = L * .28; wx = -L * .2
    if wall == 'plaster':
        b.box('plaster', (0, 0, 1.15), (L, D, 2.3), wob=.03); laid(b, -G, G, 0, .4, F - .02, 'f', lo=.18, hi=.22)
        for s in (-1, 1): laid(b, F, -F, 0, .4, s * (G + .02), 'g', lo=.18, hi=.22)
        for x in (-G, -L * .4 + .55, .1, G): b.beam('oak', (x, F - .02, .3), (x + r.uniform(-.06, .06), F - .02, 2.3), .2, .16, up=(0, 1, 0), wob=.025)
        for s in (-1, 1):
            for y in (F + .1, 0, -F - .1): b.beam('oak', (s * (G + .02), y, .3), (s * (G + .02), y, 2.3), .16, .2, up=(0, 1, 0), wob=.025)
            b.beam('oak', (s * (G + .03), F - .1, 1.35), (s * (G + .03), .0, 1.3), .14, .16)
            b.beam('oak', (s * (G + .03), F - .1, 2.22), (s * (G + .03), -F + .1, 2.22), .18, .2)
        b.beam('oak', (-G - .1, F - .04, 2.25), (G + .1, F - .04, 2.2), .18, .2); wy = F - .03
    else:
        b.box('dark', (0, 0, 1.15), (L - .3, D - .3, 2.2)); laid(b, -G, G, 0, 2.3, F, 'f', [(dx, .56, -1, 2.02), (wx, .46, .95, 1.75)])
        for s in (-1, 1): laid(b, F, -F, 0, 2.3, s * G, 'g')
        b.beam('oak', (-G - .1, F, 2.3), (G + .1, F, 2.3), .24, .16); wy = F - .1
    window(b, wx, 1.35, .72, .65, wy, lit); door(b, dx, wy)
    for s in (-1, 1): boards(b, s * (G - .02), F - .05, -F + .05, 2.3, D * .58)
    top, dip = roof(b, L + .2, D + .2, 2.4, D * .6, .48, 15 if kind == 'shingle' else 13, kind, .16)
    stack(b, -L * .27, .55, 2.6, top + .55, .8)
    if seed % 2: lamp(b, (dx + .78, wy - .28, 1.8), (dx + .78, wy, 2.1))
    done(b, 'B1_cot')


def p_forge():
    b = Build(71); r = b.r; L, D = 4.2, 3.8; F, G = -D / 2, L / 2
    # stone house to the back left, open smithy under a lean-to at the front right
    b.box('dark', (0, 0, 1.3), (L - .3, D - .3, 2.5)); laid(b, -G, G, 0, 2.6, F, 'f', [(-1.1, .56, -1, 2.02)]); laid(b, F, -F, 0, 2.6, G, 'g', [(-.7, .5, 1.1, 1.8)])
    b.beam('oak', (-G - .1, F, 2.6), (G + .1, F, 2.6), .26, .18); door(b, -1.1, F - .1)
    k = b.m; b.m = Matrix.Translation((G, -.7, 0)) @ Matrix.Rotation(HALF, 4, 'Z'); window(b, 0, 1.45, .75, .65, -.12); b.m = k
    boards(b, G - .02, F - .05, -F + .05, 2.6, D * .56); top, dip = roof(b, L + .2, D + .2, 2.7, D * .58, .45, 16, 'shingle', .2)
    stack(b, 1.0, .8, 2.8, top + 1.3, 1.25)
    # lean-to roof on posts
    for x in (.2, 3.2):
        for y in (F - 2.4,): b.beam('oak', (x, y, 0), (x + r.uniform(-.05, .05), y, 2.05), .18, .18, wob=.03, up=(0, 1, 0)); b.beam('oak', (x, y, 1.5), (x + (.45 if x < 1 else -.45), y, 2.05), .1, .1)
    b.beam('oak', (-.1, F - 2.4, 2.1), (3.5, F - 2.4, 2.05), .18, .18, wob=.02)
    for j in range(8):
        t = (j + .5) / 8; x = -.25
        while x < 3.6:
            w = r.uniform(.16, .3)
            if r.random() > .05: b.box('shingle', (x + w / 2, F - 2.7 + t * 2.7, 2.08 + t * .72 + r.uniform(0, .015)), (w - .012, .55, .035), (.2 + r.uniform(-.02, .02), r.uniform(-.03, .03), r.uniform(-.03, .03)), wob=.008)
            x += w
    # hearth, bellows, anvil on its stump, quench tub, tools
    laid(b, .5, 1.9, 0, .75, F - 1.05, 'f'); laid(b, F - 1.05, F - .1, 0, .75, 1.9, 'g'); b.box('dark', (1.2, F - .55, .4), (1.3, .9, .7)); b.box('stone', (1.2, F - .55, .74), (1.5, 1.1, .08), wob=.02)
    for _ in range(170): b.box('ember' if r.random() < .75 else 'dark', (1.2 + r.gauss(0, .24), F - .55 + r.gauss(0, .17), .8 + r.uniform(0, .1)), (.08, .07, .06), (r.random(), r.random(), r.random()))
    b.box('stone', (1.2, F - .2, 1.35), (1.4, .35, 1.1), wob=.03); b.beam('oak', (.4, F - .7, .9), (-.2, F - .6, 1.0), .5, .1); b.beam('leather', (.35, F - .7, .8), (-.2, F - .62, .82), .4, .18)
    done(b, 'B1_frg')


def p_anvil():
    b = Build(72); b.tube('bark', [(0, 0, 0), (0, 0, .5)], .24, 12, rough=.08); b.box('wood', (0, 0, .5), (.34, .34, .03)); b.box('iron', (0, 0, .55), (.3, .22, .08)); b.box('iron', (0, 0, .64), (.18, .13, .12)); b.box('steel', (0, 0, .76), (.42, .17, .13)); b.tube('iron', [(.2, 0, .78), (.34, 0, .78), (.43, 0, .8)], [.06, .04, .008], 9); b.box('ember', (-.06, .0, .835), (.24, .05, .025), (0, 0, .3))
    done(b)


def p_tub():
    b = Build(73); barrel(b, 0, 0, .95); done(b)


def p_herbs():
    """Low, half sunk, turf-roofed, everything hung with drying bundles."""
    b = Build(75); r = b.r; L, D = 4.4, 3.6; F, G = -D / 2, L / 2
    b.box('dark', (0, 0, .9), (L - .3, D - .3, 1.7)); laid(b, -G, G, 0, 1.9, F, 'f', [(.9, .54, -1, 1.85), (-.9, .5, .75, 1.45)], .16, .26)
    for s in (-1, 1): laid(b, F, -F, 0, 1.9, s * G, 'g', (), .16, .26)
    window(b, -.9, 1.1, .8, .6, F - .1); door(b, .9, F - .1, .9, 1.72); b.beam('oak', (-G - .2, F - .05, 1.95), (G + .2, F - .05, 1.9), .24, .2, wob=.04)
    boards(b, G - .02, F, -F, 1.9, D * .6); roof(b, L + .2, D + .2, 2.0, D * .62, .6, 13, 'thatch', .28); stack(b, -1.1, .7, 2.4, 4.6, .75)
    for q in range(900):          # grass has taken the roof
        x, y = r.uniform(-G - .3, G + .3), r.uniform(F - .6, .0); z = 2.0 + D * .62 * (1 - abs(y) / (D / 2 + .1)) * .98 + .0 - .28 * (1 - (2 * x / L) ** 2) * .7
        if noise.fractal(V((x, y, 3)), 1, 2, 3) > -.05:
            for _ in range(4): a = r.uniform(0, 6); l = r.uniform(.1, .3); d = V((math.cos(a), math.sin(a), 0)); o = V((x + r.gauss(0, .05), y, z)); b.raw('grass', [o - V((-d.y, d.x, 0)) * .012, o + V((-d.y, d.x, 0)) * .012, o + d * l * .5 + V((0, 0, l))], [(0, 1, 2)], tint=r.uniform(0, .5))
    b.beam('oak', (-G + .1, F - .75, 0), (-G + .1, F - .75, 1.75), .1, .1, wob=.02); b.beam('oak', (.2, F - .75, 0), (.2, F - .75, 1.7), .1, .1, wob=.02); b.beam('oak', (-G, F - .75, 1.72), (.35, F - .75, 1.7), .08, .08, wob=.02)
    for q in range(9):
        x = -G + .3 + q * .24; m = ('grass', 'grass', 'thatch', 'shawl')[q % 4]
        for _ in range(26): a = r.uniform(0, 6); l = r.uniform(.25, .5); b.beam(m, (x, F - .75, 1.66), (x + math.cos(a) * .07, F - .75 + math.sin(a) * .07, 1.66 - l), .014, .008, tint=r.random())
    for q in range(4): b.tube('plaster', [(-1.9 + q * .28, F - .55, 0), (-1.9 + q * .28, F - .55, .12), (-1.9 + q * .28, F - .55, .22), (-1.9 + q * .28, F - .55, .26)], [.07, .11, .07, .08], 10)
    lamp(b, (1.62, F - .35, 1.55), (1.62, F - .05, 1.85)); done(b, 'B1_hrb')


def p_tower():
    """The bell tower: gone down on one side, its top bitten off, and a stair going under it."""
    b = Build(77); r = b.r; S = 4.4; h = S / 2; A = b.m; b.m = Matrix.Translation((-.1, 0, -.35)) @ Euler((.0, -.055, 0)).to_matrix().to_4x4()
    b.box('dark', (0, 0, 3.4), (S - .4, S - .4, 6.6)); arch = [(0, .85, -1, 2.35), (0, .6, 2.3, 2.75), (0, .32, 2.7, 3.0)]
    laid(b, -h, h, 0, 8.6, -h, 'f', arch + [(.0, .16, 4.2, 5.1), (.1, .75, 6.6, 9)], .24, .4, broken=1.5); laid(b, -h, h, 0, 8.4, h, 'g', [(0, .16, 3.4, 4.3), (.1, .8, 6.6, 9)], .24, .4, broken=1.9)
    laid(b, -h, h, 6.4, 11.2, h, 'f', [(-.3, .5, 7.8, 9.6)], .24, .4, broken=1.6); laid(b, -h, h, 6.4, 10.6, -h, 'g', [(.4, .5, 7.8, 9.4)], .24, .4, broken=1.8)
    for q in range(40): w = r.uniform(.15, .5); b.box('stone', (r.uniform(-1.6, 1.6), r.uniform(-1.6, 1.6), 6.75), (w * 1.4, w, w * .7), (r.uniform(-.4, .4), r.uniform(-.4, .4), r.uniform(0, 3)), wob=.04)
    for x, y in ((-h, -h), (h, -h), (h, h)):       # corner stones
        z = 0
        while z < (7.6 if y < 0 else 9.4): q = r.uniform(.3, .45); b.box('stone', (x, y, z + q / 2), (.55 if int(z * 3) % 2 else .42, .42 if int(z * 3) % 2 else .55, q - .02), wob=.03); z += q
    for z in (3.15, 5.75):
        for q in range(9): b.box('stone', (-h + .25 + q * .49, -h - .08, z), (.47, .42, .16), wob=.025); b.box('stone', (h + .08, -h + .25 + q * .49, z), (.42, .47, .16), wob=.025)
    n = 11                                         # voussoirs over the door
    for q in range(n): a = math.pi * (q + .5) / n; b.box('stone', (math.cos(a) * .98, -h - .1, 2.05 + math.sin(a) * .98), (.34, .44, .27), (0, -a, 0), wob=.02)
    for s in (-1, 1): b.box('stone', (s * .98, -h - .1, 1.0), (.3, .44, 2.05), wob=.03)
    # the bell, cracked, still hanging
    b.beam('oak', (-h, .2, 9.1), (h - .1, -.5, 8.95), .24, .24, wob=.03); b.beam('oak', (h - .35, -.45, 6.6), (h - .35, -.45, 8.95), .2, .2, wob=.03); b.tube('iron', [(0, -.1, 8.95), (0, -.1, 8.75), (0, -.1, 8.6), (0, -.1, 8.3), (0, -.1, 7.95), (0, -.1, 7.8)], [.05, .22, .36, .42, .56, .64], 22, tint=.7)
    b.beam('oak', (-1.9, 1.9, 10.4), (1.0, -1.7, 7.0), .16, .16, wob=.04)
    b.m = A
    for q in range(3): b.box('stone', (0, -h + .1 - .32 * (2 - q) - .3, .02 - q * .1), (1.9 - q * .1, .36, .2), wob=.03)
    b.box('dark', (0, -h + .1, .5), (1.6, .5, 1.6)); b.box('ember', (0, -h + .28, .12), (1.1, .02, .1), wob=.02)
    for _ in range(46):                           # what fell
        a = r.uniform(-2.2, .7); d = r.uniform(h + .25, h + 1.5); x, y = math.cos(a) * d * 1.1, math.sin(a) * d * 1.1
        if abs(x) > 1.25 or y > -h: s = r.uniform(.12, .42); b.box('stone', (x, y, s * .22), (s * 1.3, s, s * .8), (r.uniform(-.5, .5), r.uniform(-.5, .5), r.uniform(0, 3)), wob=.05)
    for s in (-1, 1): x = s * 1.45; b.beam('oak', (x, -h - .95, 0), (x, -h - .95, 1.5), .09, .09, wob=.02); b.box('iron', (x, -h - .95, 1.52), (.24, .24, .1), taper=1.3); [b.box('ember', (x + r.gauss(0, .05), -h - .95 + r.gauss(0, .05), 1.6), (.06, .06, .05), (r.random(), 0, r.random())) for _ in range(12)]
    done(b, 'B1_twr', .016)


# ---------------------------------------------------------------- yard things
def p_well():
    b = Build(44); r = b.r
    for row in range(4):
        for q in range(13): a = (q + row * .5) / 13 * math.tau; b.box('stone', (math.cos(a) * .78, math.sin(a) * .78, .1 + row * .2), (.27, .37, .19), (0, 0, a + r.uniform(-.05, .05)), wob=.024)
    b.tube('dark', [(0, 0, .5), (0, 0, .55)], .66, 16)
    for s in (-1, 1): b.beam('oak', (s * .85, 0, .1), (s * .8, 0, 2.15), .15, .15, wob=.025); b.beam('oak', (s * .8, 0, 1.6), (s * .5, 0, 2.05), .09)
    b.tube('wood', [(-.95, 0, 1.4), (.95, 0, 1.4)], .085, 9); b.beam('iron', (.95, 0, 1.4), (1.12, 0, 1.4), .04); b.beam('iron', (1.12, 0, 1.42), (1.14, .26, 1.28), .035)
    b.tube('cloth', [(.05 + math.sin(i * 1.2) * .11, math.cos(i * 1.9) * .1, 1.4 + math.sin(i * 1.9) * .1) for i in range(26)], .018, 5); b.tube('cloth', [(.1, -.09, 1.4), (.1, -.09, 1.0)], .014, 5); b.tube('wood', [(.1, -.09, .74), (.1, -.09, 1.0)], [.11, .14], 10)
    roof(b, 1.9, 1.0, 2.2, .62, .2, 6, 'shingle', .04); done(b)


def p_cart():
    b = Build(45); r = b.r; b.m = Matrix.Translation((0, 0, .55)) @ Euler((0, .16, 0)).to_matrix().to_4x4()
    for q in range(6): b.box('wood', (0, -.5 + q * .2, 0), (2.1, .19, .05), wob=.012)
    for s in (-1, 1):
        for q in range(3): b.box('wood', (r.uniform(-.03, .03), s * .62, .12 + q * .17), (2.15, .04, .155), wob=.012)
        for x in (-.95, 0, .95): b.box('oak', (x, s * .66, .24), (.07, .07, .62))
        b.beam('oak', (-1, s * .42, -.06), (2.5, s * .36, -.05), .09); wheel(b, (-.15, s * .8, -.02), .55, (0, .3, 0))
    for q in range(260): b.box('thatch', (r.uniform(-.8, .7), r.uniform(-.45, .45), .1 + r.uniform(0, .34)), (r.uniform(.3, .6), .02, .014), (r.uniform(-.3, .3), r.uniform(-.4, .4), r.uniform(0, 3)))
    done(b)


def p_logs():
    b = Build(46); r = b.r
    for row in range(6):
        for q in range(11 - row): x = (q - 5 + row * .5) * .165; b.tube('bark' if r.random() < .5 else 'wood', [(x, .25 + r.uniform(-.05, .05), .09 + row * .145), (x, -.25 + r.uniform(-.06, .06), .09 + row * .145)], .076, 7, rough=.12)
    for s in (-1, 1): b.beam('oak', (s * .98, 0, 0), (s * 1.0, 0, 1.05), .09, .09, wob=.02)
    done(b)


def p_fence(seed=1):
    b = Build(80 + seed); r = b.r
    for x in (-1, 0): b.beam('wood', (x, 0, -.1), (x + r.uniform(-.07, .07), r.uniform(-.08, .08), 1.05 + r.uniform(-.12, .1)), .12, .11, wob=.025)
    for z in (.42, .82):
        if not (seed == 2 and z > .5): b.beam('wood', (-1.05, -.05, z + r.uniform(-.05, .05)), (0, -.05, z + r.uniform(-.05, .05)), .045, .12, wob=.02); b.beam('wood', (-.05, -.05, z + r.uniform(-.05, .05)), (1.0, -.05, z + r.uniform(-.05, .05)), .045, .12, wob=.02)
    if seed == 2: b.beam('wood', (-1, -.05, .85), (.1, -.35, .05), .045, .12)
    done(b)


def p_post():
    b = Build(84); b.beam('oak', (0, 0, -.1), (-.06, .03, 2.5), .13, .13, wob=.025); b.beam('oak', (-.05, .03, 2.38), (.5, -.1, 2.44), .09, .09); b.beam('oak', (-.04, .02, 1.95), (.32, -.06, 2.4), .06); lamp(b, (.46, -.09, 2.02), (.46, -.09, 2.4))
    for q in range(5): a = q * 1.26; b.stone('rock', (math.cos(a) * .15, math.sin(a) * .15, .02), (.2, .17, .2), a)
    done(b)


def p_tree(seed=1, big=1):
    b = Build(90 + seed); r = random.Random(seed * 13 + 5)
    def limb(p, d, l, rad, lv):
        q = [p]; n = 5
        for i in range(n): d = (d + V((r.gauss(0, .17), r.gauss(0, .17), r.gauss(.03, .1)))).normalized(); q.append(q[-1] + d * l / n)
        b.tube('bark', q, [rad * (1 - .45 * i / n) for i in range(n + 1)], 9 if lv < 2 else 5, rough=.1)
        if lv < 5:
            for i in range(3 if lv < 3 else 2): a = q[r.randint(2, n)] if i else q[-1]; o = V((r.gauss(0, 1), r.gauss(0, 1), r.uniform(-.1, .9))).normalized(); limb(a, (d * .8 + o * .85).normalized(), l * r.uniform(.55, .78), rad * .5, lv + 1)
    limb(V((0, 0, -.2)), V((r.uniform(-.2, .2), r.uniform(-.2, .2), 1)), 2.3 * big, .3 * big, 0)
    for q in range(7): a = q / 7 * math.tau + .3; b.tube('bark', [V((0, 0, .45)), V((math.cos(a) * .35, math.sin(a) * .35, .12)), V((math.cos(a) * .95, math.sin(a) * .95, -.12))], [.17, .12, .04], 7, rough=.1)
    done(b, bevel=0)


def p_pine(seed=1, H=6.4):
    b = Build(100 + seed); r = random.Random(seed * 31); b.tube('bark', [(0, 0, -.1), (.05, .03, H * .5), (.0, .0, H)], [.2, .12, .02], 8, rough=.1); z = H * .16
    while z < H * .985:
        R = (1 - z / H) ** .8 * H * .27 + .08; n = int(7 + R * 5)
        for q in range(n):
            if r.random() < .16: continue
            a = r.uniform(0, math.tau); L = R * r.uniform(.6, 1.1); d = V((math.cos(a), math.sin(a), -.32)); p = V((0, 0, z)); prev = p
            for i in range(1, 6):
                c = p + d * L * i / 5 - V((0, 0, .1 * (i / 5) ** 2 * L)); b.beam('bark', prev, c, .018, .018)
                for _ in range(9): e = V((r.gauss(0, 1), r.gauss(0, 1), r.uniform(-1.3, .1))).normalized() * r.uniform(.1, .22); s = V((-e.y, e.x, 0)) * .09; o = prev.lerp(c, r.random()); b.raw('moss', [o - s, o + s, o + d * .06 + e], [(0, 1, 2)], tint=r.random())
                prev = c
        z += .17
    done(b, bevel=0)


def p_tuft(seed=1, tall=.3, n=70, R=.28):
    b = Build(110 + seed); r = b.r
    for _ in range(n):
        a = r.uniform(0, math.tau); l = tall * r.uniform(.5, 1.15); w = .007 + l * .018; le = r.uniform(.15, .75) * l; d = V((math.cos(a), math.sin(a), 0)); s = V((-d.y, d.x, 0)) * w; o = V((r.gauss(0, R * .5), r.gauss(0, R * .5), -.02)); m = o + d * le * .35 + V((0, 0, l * .62)); e = o + d * le + V((0, 0, l * r.uniform(.75, 1)))
        b.raw('grass', [o - s, o + s, m + s * .7, m - s * .7, e], [(0, 1, 2, 3), (3, 2, 4)], tint=max(0, min(1, .45 + r.uniform(-.35, .35))))
    b.make('B1_x', bevel=0)


def p_boulder(seed=1):
    b = Build(120 + seed); r = b.r
    for q in range(5): s = r.uniform(.25, .7) * (1.3 if q == 0 else .7); b.stone('rock', (r.gauss(0, .35) * (q > 0), r.gauss(0, .3) * (q > 0), s * .1), (s * 1.3, s, s * 1.1), r.uniform(0, 3))
    done(b)


def p_grave(seed=1):
    b = Build(130 + seed); r = b.r; b.m = Euler((r.uniform(-.08, .08), r.uniform(-.2, .16), 0)).to_matrix().to_4x4()
    if seed == 3: b.beam('oak', (0, 0, 0), (0, 0, 1.15), .1, .08, wob=.02); b.beam('oak', (0, -.33, .82), (0, .3, .78), .09, .07, wob=.02)
    else:
        b.box('stone', (0, 0, .4), (.14, .56, .85), wob=.03, tint=.3); n = 5
        for q in range(n): a = math.pi * (q + .5) / n; b.box('stone', (0, math.cos(a) * .15, .82 + math.sin(a) * .12), (.14, .2, .2), (a, 0, 0), wob=.02, tint=.3)
    b.m = Matrix.Identity(4)
    for q in range(16): b.stone('rock', (.75 + r.gauss(0, .32), r.gauss(0, .16), .0), (.24, .2, .14), r.uniform(0, 3), tint=1)
    done(b)


def p_crates():
    b = Build(140); r = b.r
    for x, y, z, s, a in ((0, 0, 0, .7, .1), (.62, .32, 0, .5, .5), (.02, .03, .7, .46, -.3)):
        k = b.m; b.m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'Z'); b.box('dark', (0, 0, s / 2), (s * .9, s * .9, s * .9))
        for q in range(4):
            u = (q - 1.5) * s / 4
            for e in (-1, 1): b.box('wood', (u, e * s / 2, s / 2), (s / 4 - .01, .03, s), wob=.01); b.box('wood', (e * s / 2, u, s / 2), (.03, s / 4 - .01, s), wob=.01)
            b.box('wood', (u, 0, s), (s / 4 - .01, s, .03), wob=.01)
        for e in (-1, 1):
            for z1 in (.06, s - .06): b.box('oak', (0, e * (s / 2 + .025), z1), (s, .03, .09)); b.box('oak', (e * (s / 2 + .025), 0, z1), (.03, s, .09))
        b.m = k
    done(b)


def p_gibbet():
    b = Build(150); r = b.r; b.beam('oak', (0, 0, -.1), (0, 0, 3.4), .18, .18, wob=.04); b.beam('oak', (0, 0, 3.3), (1.25, 0, 3.35), .15, .15, wob=.03); b.beam('oak', (0, 0, 2.6), (.65, 0, 3.3), .1, .1); b.tube('iron', [(1.1, 0, 3.3), (1.1, 0, 2.85)], .014, 5)
    for z, R in ((2.85, .03), (2.7, .2), (2.2, .25), (1.7, .22), (1.45, .08)): b.tube('iron', [(1.1 + math.cos(i / 14 * math.tau) * R, math.sin(i / 14 * math.tau) * R, z) for i in range(15)], .013, 4)
    for q in range(8): a = q / 8 * math.tau; b.tube('iron', [(1.1 + math.cos(a) * R, math.sin(a) * R, z) for z, R in ((2.85, .03), (2.7, .2), (2.2, .25), (1.7, .22), (1.45, .08))], .011, 4)
    for q in range(26): b.beam('bone', (1.1 + r.gauss(0, .08), r.gauss(0, .08), 1.5 + r.uniform(0, .3)), (1.1 + r.gauss(0, .1), r.gauss(0, .1), 1.5 + r.uniform(0, .4)), .018, .015)
    skull(b, V((1.12, 0, 2.05)), .9, 0); done(b)


def p_planks():
    b = Build(160); r = b.r
    for q in range(9): b.beam('wood', (-1 + q * .25, -r.uniform(.5, .62), .05), (-1 + q * .25 + r.uniform(-.03, .03), r.uniform(.5, .62), .05), .22, .05, wob=.015)
    done(b)


YARD_SETS = [('well', p_well, (0,), {}), ('cart', p_cart, (0, 1), {}), ('logs', p_logs, (0, 1), {}), ('fence', p_fence, (0, 1), {}), ('fence2', p_fence, (0, 1), {'seed': 2}), ('post', p_post, (0,), {}), ('anvil', p_anvil, (0,), {}), ('tub', p_tub, (0,), {}), ('crates', p_crates, (0, 1), {}),
             ('tuft', p_tuft, (0,), {}), ('tuft2', p_tuft, (0,), {'seed': 2, 'tall': .42, 'n': 100, 'R': .36}), ('tuft3', p_tuft, (0,), {'seed': 3, 'tall': .2, 'n': 60, 'R': .4}), ('reed', p_tuft, (0,), {'seed': 4, 'tall': .95, 'n': 46, 'R': .3}),
             ('rock', p_boulder, (0,), {}), ('rock2', p_boulder, (0,), {'seed': 2}), ('grave', p_grave, (0, 1), {}), ('grave2', p_grave, (0, 1), {'seed': 2}), ('grave3', p_grave, (0, 1), {'seed': 3}), ('gibbet', p_gibbet, (0,), {}), ('planks', p_planks, (0, 1), {})]
WOOD_SETS = [('tree', p_tree, (0,), {}), ('tree2', p_tree, (0,), {'seed': 2, 'big': .8}), ('tree3', p_tree, (0,), {'seed': 3}), ('pine', p_pine, (0,), {}), ('pine2', p_pine, (0,), {'seed': 2, 'H': 5.2}), ('pine3', p_pine, (0,), {'seed': 3, 'H': 7.2})]
HOUSE_SETS = [('inn', p_inn, (0,), {}), ('tower', p_tower, (0,), {}), ('forge', p_forge, (0,), {}), ('herbs', p_herbs, (0,), {}), ('cot', p_cottage, (0,), {}), ('cot2', p_cottage, (0,), dict(seed=34, wall='stone', kind='shingle', turn_=1, L=4.2, D=3.4)), ('cot3', p_cottage, (0,), dict(seed=37, L=5, D=3.6, wall='stone', kind='thatch', lit=False)), ('cot4', p_cottage, (0,), dict(seed=39, L=4.4, D=3.6, kind='shingle', turn_=1))]


# ---------------------------------------------------------------- villagers
def person(ph=0, w=0, t=0, who='smith', work=0):
    """t runs 0..1 over the idle loop, work 0..1 over one hammer blow."""
    wipe('H_'); K = dict(smith=dict(g=1.16, top='linen', skirt=.3, apron='leather', sleeves=0, hair='locks', beard=1), keep=dict(g=1.3, top='wool', skirt=.34, apron='apron', sleeves=.5, hair=None, beard=1),
        herb=dict(g=.92, top='moss', skirt=.84, apron='apron', sleeves=1, hair='locks', scarf='linen'), bell=dict(g=1, top='dress', skirt=.88, apron=None, sleeves=1, hair='grey', shawl='shawl', bent=.34, stick=1), cutter=dict(g=1.05, top='moss', skirt=.36, apron=None, sleeves=1, hair='locks', hat=1, beard=.6, axe=1))[who]
    b = Build(7); r = b.r; T = math.tau; g = K['g']; bent = K.get('bent', .06 if w else .03); breath = math.sin(T * t) * (1 - w)
    bob = (-math.cos(2 * T * (ph - .04)) * .02 - .03) * w - bent * .12; shift = math.sin(T * (ph - .02)) * .028 * w + math.sin(T * t) * .012 * (1 - w); hipz = .93 + bob; tw = math.cos(T * ph) * .18 * w
    blow = 0
    if who == 'smith' and work: u = work; blow = ease(min(1, u / .5)) if u < .5 else 1 - ease(min(1, (u - .5) / .16))
    lean = bent + .06 * w + (.2 - .16 * blow if work else 0)
    P0 = V((0, shift, hipz)); chest = P0 + V((math.sin(lean) * .42, 0, math.cos(lean) * .42 + breath * .006)); neck = P0 + V((math.sin(lean) * .63 + bent * .1, 0, math.cos(lean) * .62 + breath * .008)); knees = []
    for s in (1, -1):
        q = ph + (0 if s > 0 else .5); x, z, pit = foot(q); x *= w * (.8 if K['skirt'] > .6 else 1); z = .09 + (z - .09) * w; pit *= w; x += (.1 if work else .05) * s * (1 - w)
        hip = P0 + V((0, s * .095 * g, -.01)); an = V((x - .015, s * (.1 + .02 * (1 - w)) * g, z)); kn = ik(hip, an, .435, .425, V((1, s * .12, 0))); knees.append(kn)
        b.tube('cloth.leg', [hip, hip.lerp(kn, .5) + V((.012, 0, 0)), kn], [.095 * g, .085 * g, .066], 10, tint=.8); b.tube('leather', [kn.lerp(an, .1), kn.lerp(an, .35) - V((.018, 0, 0)), kn.lerp(an, .75), an], [.074, .074, .056, .052], 10, tint=.4)
        c, n = math.cos(pit), math.sin(pit); fw = V((c, s * .12, n)); o = an - V((-n, 0, c)) * .045; b.tube('leather', [o - fw * .075, o - fw * .03, o + fw * .06, o + fw * .14, o + fw * .19], [(.03, .036), (.052, .046), (.045, .047), (.034, .05), (.018, .03)], 9, tint=.6)
    twist = Euler((0, 0, -tw)).to_matrix(); top = K['top']; belly = .05 if who == 'keep' else 0
    b.tube(top, [P0 + V((0, 0, .06)), P0.lerp(chest, .5) + V((belly * .6, 0, 0)), chest + V((0, 0, .03)), chest.lerp(neck, .7), neck], [(.125 * g + belly, .16 * g), (.13 * g + belly, .172 * g), (.13 * g, .19 * g), (.1 * g, .165 * g), (.06, .065)], 16, tint=.35)
    fx, bx = max(k.x for k in knees), min(k.x for k in knees); n = 26; rows = 9
    def skirt(mat, a0, a1, L, off, tint, m=26):
        vs, pc, fs = [], [], []
        for j in range(rows):
            v = j / (rows - 1)
            for i in range(m + 1):
                a = a0 + (a1 - a0) * i / m; ca, sa = math.cos(a), math.sin(a); f = fx + .1 if ca > 0 else -(bx - .11); vv = min(1, v * L / .45); rx = .13 * g + belly + (max(.14 * g, f * .97) - .13 * g) * vv + max(0, v * L - .4) * .16; ry = .168 * g + .06 * v * (1 + L)
                fo = 1 + math.sin(a * 7 + .6) * .05 * v + math.sin(a * 13) * .02 * v; vs.append(P0 + V((ca * (rx + off) * fo + math.sin(2 * T * ph - v * 2) * .02 * w * v, sa * (ry + off) * fo + math.sin(T * ph - v) * .03 * w * v, .1 - v * L + math.sin(a * 5) * .008 * v))); pc.append((v * L, a * .15, 0))
        for j in range(rows - 1):
            for i in range(m): p = j * (m + 1) + i; fs.append((p, p + m + 1, p + m + 2, p + 1))
        b.raw(mat, vs, fs, pc, tint)
    skirt(top, 0, T, K['skirt'] + .1, 0, .5)
    b.tube('leather', [P0 + V((0, 0, .06)), P0 + V((0, 0, .11))], [(.145 * g + belly, .182 * g), (.144 * g + belly, .18 * g)], 14, tint=.2)
    if K['apron']:
        skirt(K['apron'], -1.15, 1.15, max(.62, K['skirt'] * .85), .022, .2, 14); a = chest + V((.135 * g, 0, .08)); bb = P0 + V((.15 * g + belly, 0, .1)); s = V((0, .115 * g, 0)); mid = a.lerp(bb, .5) + V((.015 + belly * .7, 0, 0)); loft(b, K['apron'], [[a - s, a + V((.01, 0, 0)), a + s], [mid - s * 1.25, mid + V((.012, 0, 0)), mid + s * 1.25], [bb - s * 1.4, bb + V((.01, 0, 0)), bb + s * 1.4]], .2, close=False)
        for q in (-1, 1): b.beam(K['apron'], a + s * q, neck + V((-.02, q * .06, .0)), .025, .01)
    for s in (1, -1):
        sh = chest + twist @ V((0, s * .2 * g, .1)); sw = math.cos(T * (ph + (.5 if s > 0 else 0) - .03)) * w
        hand = sh + V((.06 + sw * .22 + bent * .3, s * .03, -.5 + abs(sw) * .05)); pole = V((-1, s * .3, -.2))
        if who == 'smith' and work: hand = chest + (V((.3 - .12 * blow, -.16, -.24 + .72 * blow)) if s < 0 else V((.42, .1, -.32))); pole = V((-.4, s, -.5))
        elif who == 'keep' and not w: hand = P0 + V((.24 + breath * .006, s * .1, .2)); pole = V((-.3, s, -.4))
        elif who == 'herb': hand = chest + V((.27 + sw * .02, s * .1, -.2 + breath * .01)) ; pole = V((-.4, s, -.6))
        elif who == 'bell' and s < 0: hand = V((.42 + (((ph * 1) % 1) * -.3 + .15) * w, -.24, .86))
        elif who == 'cutter' and s < 0: hand = sh + V((.17, .05, -.16)); pole = V((-.4, -1, -1))
        el = ik(sh, hand, .285, .27, pole); sl = K['sleeves']; b.tube(top, [sh + V((0, -s * .03, .02)), sh.lerp(el, .35), el], [.075 * g ** .5, .07, .058], 10, tint=.45); b.tube(top if sl > .4 else 'skin', [el.lerp(sh, .08), el.lerp(hand, .45), hand], [.058 if sl > .4 else .05, .056 if sl > .4 else .052, .044 if sl > .4 else .034], 10, tint=.3)
        d = (hand - el).normalized(); b.tube('skin', [hand - d * .01, hand + d * .05, hand + d * .1], [.034, .041, .022], 7, tint=.2); p = hand + d * .06
        if who == 'smith' and s < 0:
            up = (V((.35 + .55 * (1 - blow), 0, .9 * blow - .1)) if work else V((.5, 0, -.75))).normalized(); b.tube('oak', [p - up * .1, p + up * .3], .015, 6); q = p + up * .3; o = V((up.z, 0, -up.x)); b.beam('iron', q - o * .09, q + o * .09, .07, .07)
        if who == 'smith' and s > 0 and work: b.beam('iron', p, V((.78, .04, .84)), .02, .02)
        if who == 'bell' and s < 0: b.tube('oak', [V((hand.x + .1, hand.y, .01)), p + V((.02, 0, .12)), p + V((-.03, 0, .2))], [.013, .016, .018], 6, rough=.1)
        if who == 'cutter' and s < 0: b.tube('oak', [p + V((.1, 0, -.12)), p + V((-.5, .02, .46))], .016, 6); q = p + V((-.47, .02, .43)); b.raw('steel', [q + V((0, .012, 0)), q + V((-.13, 0, -.17)), q + V((-.2, 0, -.05)), q + V((0, -.012, 0)), q + V((-.05, 0, .06))], [(0, 1, 2, 4), (3, 4, 2, 1), (0, 3, 1), (0, 4, 3)])
    if who == 'herb':
        c = chest + V((.31, 0, -.25)); b.tube('thatch', [c - V((0, 0, .07)), c, c + V((0, 0, .08))], [(.1, .15), (.125, .185), (.135, .2)], 16, rough=.02)
        for q in range(60): a = r.uniform(0, 6); d = r.uniform(0, .14); p = c + V((math.cos(a) * d * .7, math.sin(a) * d, .06)); b.beam('grass', p, p + V((r.gauss(0, .05), r.gauss(0, .05), r.uniform(.06, .16))), .012, .006, tint=r.random())
    nod = .012 * math.sin(T * t + 1) * (1 - w); hd = neck + V((.045 + bent * .12 + nod, 0, .135)); Q = lambda x, y, z: hd + V((x, y, z))
    b.tube('skin', [neck - V((0, 0, .04)), Q(-.01, 0, -.05)], .05, 8, tint=.2); b.tube('skin', [Q(.012, 0, -.11), Q(.02, 0, -.06), Q(.012, 0, .02), Q(0, 0, .1)], [(.035, .035), (.072, .06), (.088, .072), (.05, .05)], 12, tint=.15); b.tube('skin', [Q(.1, 0, .012), Q(.124, 0, -.03)], [.01, .018], 6, tint=.4)
    for s in (-1, 1): b.tube('skin', [Q(0, s * .072, .015), Q(0, s * .084, -.02)], [.018, .012], 6); b.tube('dark', [Q(.083, s * .03, .012), Q(.092, s * .03, .012)], .009, 6)
    hair = K['hair']
    def cap(mat, f, z0, big, tint=.3):
        m = 18; rg = []
        for j in range(6): v = j / 5; R = math.cos(v * 1.45); rg.append([Q(-.018 + math.cos(i / m * T) * .1 * R * big + (.0 if math.cos(i / m * T) < f else -.02 * (1 - v)), math.sin(i / m * T) * .087 * R * big, z0 + (.0 if math.cos(i / m * T) < f else .055 * (1 - v)) + math.sin(v * 1.5) * (.125 - z0) * big) for i in range(m)])
        loft(b, mat, rg, tint)
    if hair: cap(hair, .35, -.03 if who != 'herb' else -.05, 1.04)
    if K.get('beard'): z = K['beard']; b.tube(hair or 'locks', [Q(.058, 0, -.04), Q(.066, 0, -.09), Q(.055, 0, -.1 - .09 * z)], [(.045, .058), (.048, .055), (.016, .02)], 10, tint=.5); b.beam(hair or 'locks', Q(.105, -.04, -.045), Q(.105, .04, -.045), .025, .02)
    if who == 'bell': b.tube('grey', [Q(-.09, 0, .05), Q(-.13, 0, .06), Q(-.165, 0, .05)], [.04, .055, .02], 9)
    if K.get('scarf'): cap(K['scarf'], .5, -.02, 1.14, .1); loft(b, K['scarf'], [[Q(-.09, -.06, -.02), Q(-.11, 0, -.02), Q(-.09, .06, -.02)], [Q(-.13, -.05, -.13), Q(-.15, 0, -.14), Q(-.13, .05, -.13)], [Q(-.14, -.01, -.24), Q(-.15, 0, -.25), Q(-.14, .01, -.24)]], .2, close=False)
    if K.get('hat'):
        m = 22; loft(b, 'leather', [[Q(math.cos(i / m * T) * R * 1.08, math.sin(i / m * T) * R, z + math.cos(2 * i / m * T) * -.018 * (R > .12)) for i in range(m)] for R, z in ((.2, .055), (.13, .07), (.098, .075), (.09, .14), (.05, .172), (.005, .175))], .3)
    if K.get('shawl'):
        m = 26; loft(b, 'shawl', [[neck + twist @ V((math.cos(i / m * T) * rx * (1 + math.sin(i / m * T * 6 + j) * .03 * j) - .012, math.sin(i / m * T) * ry, z)) for i in range(m)] for j, (z, rx, ry) in enumerate(((.05, .085, .085), (-.04, .14, .17), (-.13, .175, .235), (-.25, .2, .265), (-.36, .215, .275)))], .2)
    for o in b.make('H_man', bevel=0):
        k = o.data.materials[0].name
        if any(x in k for x in ('cloth', 'leather', 'skin', 'linen', 'wool', 'dress', 'moss', 'apron', 'shawl', 'locks', 'grey')): m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1
    return 'H_'


def folk_job(who):
    def job():
        at = Atlas(2048); yield from film8(at, 'idle', [dict(t=i / 6, who=who) for i in range(6)], person)
        yield from film8(at, 'walk', [dict(ph=i / 10, w=1, who=who) for i in range(10)], person)
        if who == 'smith': yield from film8(at, 'work', [dict(work=max(.001, i / 10), t=i / 10, who=who) for i in range(10)], person)
        print(who, at.save(who, dict(ppm=PPM, hmax=2.6, hmin=0)))
    return job


def job_flames():
    f = flames(48); print(f.shape, f.max(), f.mean()); a = np.clip(f, 0, 1)
    if a.max() > 1.5: a = a / 255
    save(sheet(a.astype(np.float32), 12), os.path.join(R, '..', 'assets', 'spr', 'flame.webp'), q=84); yield 1


FOLK_JOBS = [folk_job(w) for w in ('smith', 'keep', 'herb', 'bell', 'cutter')]
GROUND_JOBS = [ground('g_grass', g_grass, 'top', gain=2.0, hr=(-.1, .12)), ground('g_mud', g_mud, 'top', gain=2.0), ground('g_cobble', g_cobble, 'top', gain=1.8)]
