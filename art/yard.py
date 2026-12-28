"""The inn yard: one finished corner of Vessenmoor, used as the look test. Run after kit.py in the same namespace."""

YARD = V((1.2, -1.9, 0))
POND = V((-3.6, -7.2, 0))


def fbm(x, y, s=1, z=0): return noise.fractal(V((x * s, y * s, z)), 1, 2, 5)


def seg(p, a, b):
    ab = b - a; t = max(0, min(1, (p - a).dot(ab) / ab.length_squared)); return (p - a - ab * t).length


ROADS = [(V((1, -2, 0)), V((9, -9, 0))), (V((1.5, -1, 0)), V((3.6, 7, 0))), (V((0, -2, 0)), V((-12, .0, 0))), (V((3.6, 7, 0)), V((14, 12, 0)))]


def lay(x, y):
    """Height, mud amount, distance from the yard centre."""
    p = V((x, y, 0)); w = fbm(x, y, .5) * .7
    road = min(seg(p, a, b) for a, b in ROADS) + w * .7
    yard = (p - YARD).length + w * 1.4
    pond = V((x - POND.x, (y - POND.y) * 1.25, 0)).length + w * 1.3
    mud = max(0, min(1, max(1.5 - road, 5 - yard, 4.2 - pond)))
    h = fbm(x, y, .22, 3) * .35 * (1 - mud * .8) + fbm(x, y, 1.6, 7) * .045
    h -= mud * .06
    for a, b in ROADS[:3]:      # cart ruts
        d = seg(p, a, b) + fbm(x, y, .35, 5) * .2
        for o in (.42, .72): h -= math.exp(-((d - o) / .09) ** 2) * .055
    h -= max(0, min(1, (3.6 - pond) / 1.3)) * .55
    return h, mud, yard, pond


def ground():
    N, S = 540, 46; vs, fs, col = [], [], []
    for j in range(N + 1):
        for i in range(N + 1):
            x, y = (i / N - .5) * S, (j / N - .5) * S
            h, mud, *_ = lay(x, y); vs.append((x, y, h)); col += [mud, 0, 0, 1]
    for j in range(N):
        for i in range(N): a = j * (N + 1) + i; fs.append((a, a + 1, a + N + 2, a + N + 1))
    me = bpy.data.meshes.new('Y_ground'); me.from_pydata(vs, [], fs)
    me.attributes.new('mask', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', col)
    me.polygons.foreach_set('use_smooth', [True] * len(fs)); me.materials.append(material('ground'))
    scene().collection.objects.link(bpy.data.objects.new('Y_ground', me))
    b = Build(5)
    b.raw('water', [(-9, -13, -.17), (1, -13, -.17), (1, -2.5, -.17), (-9, -2.5, -.17)], [(0, 1, 2, 3)])
    # cobbles: rings of worn stones that break up toward the edge
    r = b.r; y = -4.4
    while y < 4.4:
        x = -4.4 + r.uniform(0, .2)
        while x < 4.4:
            sx, sy = r.uniform(.2, .34), r.uniform(.19, .25)
            wx, wy = YARD.x + x + sx / 2 + math.sin(y * 1.3) * .08, YARD.y + y + math.sin(x * .9 + 1) * .12
            d = (V((wx, wy, 0)) - YARD).length + fbm(wx, wy, .6) * 1.1
            if d < 3.7 and r.random() > (d / 3.9) ** 7 * .9 and not (wx < -.8 and wy > .3):
                z = lay(wx, wy)[0]
                b.stone('cobble', (wx, wy, z + .02 + r.uniform(-.012, .012) - max(0, d - 2.8) * .03), (sx * 1.12, sy * 1.14, .085), r.uniform(-.1, .1))
            x += sx + .025
        y += .235
    for _ in range(90):
        x, yy = r.uniform(-11, 11), r.uniform(-11, 11); h, mud, yd, pd = lay(x, yy)
        s = r.uniform(.08, .3) * (1.7 if r.random() < .12 else 1)
        if yd > 3.6 and not (-7.4 < x < -.6 and 0 < yy < 5.4): b.stone('rock', (x, yy, h + s * .12), (s, s * r.uniform(.6, 1), s * .6), r.uniform(0, 3))
    b.make('Y_g')


def grass():
    b = Build(9); r = b.r
    def tuft(x, y, h, n, tall, t):
        for _ in range(n):
            a = r.uniform(0, math.tau); l = tall * r.uniform(.5, 1.15); w = .007 + l * .018; le = r.uniform(.15, .75) * l
            d = V((math.cos(a), math.sin(a), 0)); s = V((-d.y, d.x, 0)) * w; o = V((x + r.gauss(0, .045), y + r.gauss(0, .045), h - .02))
            m = o + d * le * .35 + V((0, 0, l * .62)); e = o + d * le + V((0, 0, l * r.uniform(.75, 1)))
            b.raw('grass', [o - s, o + s, m + s * .7, m - s * .7, e], [(0, 1, 2, 3), (3, 2, 4)], tint=max(0, min(1, t + r.uniform(-.3, .3))))
    for _ in range(26000):
        x, y = r.uniform(-19, 19), r.uniform(-19, 19); h, mud, yd, pd = lay(x, y)
        if abs((x + y) * .707) > 12 or (-7.1 < x < -.9 and .4 < y < 5.1): continue
        dens = 1 - mud + max(0, fbm(x, y, .9, 2)) * .25
        if r.random() < dens - .12 and yd > 3.1: tuft(x, y, h, r.randint(5, 9), .13 + max(0, fbm(x, y, .4, 9) + .25) * .3, .45 + fbm(x, y, .3, 4) * .7)
    for _ in range(420):    # reeds round the bog
        a = r.uniform(0, math.tau); d = r.gauss(3.3, .35); x, y = POND.x + math.cos(a) * d, POND.y + math.sin(a) * d / 1.25
        if fbm(x, y, .7, 1) > -.12: tuft(x, y, max(lay(x, y)[0], -.25), 5, r.uniform(.6, 1.15), .75)
    b.make('Y_grass')


# ---------------------------------------------------------------- buildings
def window(b, x, z, w, h, face, lit=True, shutters=True):
    """On the wall plane y = face, looking toward -y."""
    r = b.r
    b.box('glass' if lit else 'dark', (x, face + .02, z), (w, .02, h), wob=0)
    for i in range(1, 4): b.box('iron', (x - w / 2 + w * i / 4, face, z), (.014, .02, h), wob=.003)
    for i in range(1, 5): b.box('iron', (x, face, z - h / 2 + h * i / 5), (w, .02, .014), wob=.003)
    for s in (-1, 1): b.box('oak', (x + s * (w / 2 + .05), face - .05, z), (.1, .14, h + .16))
    b.box('oak', (x, face - .05, z + h / 2 + .06), (w + .24, .16, .12)); b.box('oak', (x, face - .09, z - h / 2 - .05), (w + .3, .24, .09))
    if shutters:
        for s in (-1, 1):
            a = s * r.uniform(.12, .4); ww = w / 2 + .04
            for k in range(3): b.box('wood', (x + s * (w / 2 + .12 + (k + .5) * ww / 3 * math.cos(a)), face - .07 - (k + .5) * ww / 3 * abs(math.sin(a)), z + r.uniform(-.01, .01)), (ww / 3 - .008, .035, h + .06), (0, 0, -a))


def roof(b, L, D, z0, rise, over, rows, kind='shingle', sag=.22):
    """Ridge along x. Every shingle is its own piece, with a sagging ridge."""
    r = b.r; hw = D / 2 + over; sl = math.hypot(hw, rise); ang = math.atan2(rise, hw)
    def dip(x): return -sag * (1 - (2 * x / L) ** 2) + math.sin(x * 2.1) * .03
    for side in (-1, 1):
        for j in range(rows):
            t = (j + .5) / rows; x = -L / 2 - over * .7
            while x < L / 2 + over * .7:
                w = r.uniform(.13, .27) if kind == 'shingle' else r.uniform(.05, .1)
                if r.random() > .012:
                    yy = side * hw * (1 - t); zz = z0 - over * math.tan(ang) * 1 + rise * (t * (1 + over * 2 / D)) + dip(x) * (.35 + t * .65)
                    ln = sl / rows * (1.75 if kind == 'shingle' else 2.6) * r.uniform(.93, 1.1)
                    b.box(kind, (x + w / 2, yy, zz + r.uniform(0, .018)), (w - (.012 if kind == 'shingle' else -.02), ln, .032 if kind == 'shingle' else .13),
                          (-side * (ang - .075) + r.uniform(-.02, .02), r.uniform(-.03, .03), r.uniform(-.035, .035)), wob=.008)
                x += w
    top = z0 - over * math.tan(ang) + rise * (1 + over * 2 / D)
    x = -L / 2 - over * .7
    while x < L / 2 + over * .7:
        for s in (-1, 1): b.box(kind if kind == 'thatch' else 'wood', (x + .17, s * .09, top + dip(x) + .02), (.36, .24, .035), (-s * ang * .8, r.uniform(-.04, .04), 0))
        x += .33
    return top, dip


def inn():
    b = Build(21); r = b.r; b.m = Matrix.Translation((-4, 2.75, -.02)) @ Euler((0, 0, .03)).to_matrix().to_4x4()
    L, D, H1, H2 = 6, 4.4, 2.35, 4.75; j = .32
    # ground floor: laid stone
    for f in range(2):
        z = .02
        while z < H1 - .05:
            h = r.uniform(.2, .32); n = L if f == 0 else D; u = -n / 2
            while u < n / 2 - .02:
                w = min(r.uniform(.26, .62), n / 2 - u); c = u + w / 2
                hole = f == 0 and ((abs(c - .55) < .62 and z < 2.02) or (abs(c + 1.75) < .62 and .85 < z < 1.7))
                if not hole:
                    s = (w - .02, .3, h - .02); p = (c, -D / 2 + r.uniform(-.025, .025), z + h / 2)
                    b.box('stone', p if f == 0 else (L / 2 + r.uniform(-.025, .025), c, z + h / 2), s if f == 0 else (.3, w - .02, h - .02), wob=.022)
                u += w
            z += h
    b.box('dark', (0, .1, H1 / 2), (L - .3, D - .3, H1))
    # door, step, lintel
    for k in range(5): b.box('oak', (.55 - .4 + k * .2, -D / 2 + .02, .98), (.19, .07, 1.9), wob=.008)
    for z in (.5, 1.5): b.box('iron', (.5, -D / 2 - .03, z), (.8, .02, .07))
    b.box('oak', (.55, -D / 2 - .1, 2.05), (1.5, .3, .24), (0, .02, 0))
    for s in (-1, 1): b.box('oak', (.55 + s * .57, -D / 2 - .06, 1), (.16, .22, 1.98))
    b.box('stone', (.55, -D / 2 - .45, .07), (1.4, .6, .2), wob=.03); b.box('stone', (.6, -D / 2 - .95, .0), (1.6, .5, .16), (0, 0, .05), wob=.03)
    window(b, -1.75, 1.3, .95, .75, -D / 2 - .12)
    # jettied upper floor: plaster panels between oak
    F, G = -D / 2 - j, L / 2 + j * .6
    b.box('plaster', (0, 0, (H1 + H2) / 2 + .1), (G * 2 - .12, -F * 2 - .12, H2 - H1), wob=0)
    for k in range(13): b.box('oak', (-G + .3 + k * (2 * G - .6) / 12, F + .12, H1 - .02), (.15, .55, .17), (0, r.uniform(-.05, .05), 0))
    for z, h in ((H1 + .14, .22), (H2 - .02, .2)):
        b.beam('oak', (-G - .04, F + .02, z), (G + .04, F + .02, z + r.uniform(-.03, .03)), .2, h, wob=.025); b.beam('oak', (G - .02, F, z), (G - .02, -F, z), .2, h, wob=.025)
    zm = H1 + 1.12
    posts = (-3.1, -2.3, -1.2, -.35, .75, 1.65, 3.12)
    for x in posts: b.beam('oak', (x, F + .03, H1 + .2), (x + r.uniform(-.05, .05), F + .03, H2 - .06), .19, .17, wob=.02, up=(0, 1, 0))
    for a, c in ((0, 1), (2, 3), (4, 5), (5, 6)): b.beam('oak', (posts[a], F + .04, zm + .02), (posts[c], F + .04, zm + r.uniform(-.05, .05)), .13, .16, wob=.015)
    for p, q in (((-3.05, H1 + .25), (-2.35, zm - .05)), ((1.72, H1 + .25), (3.05, H2 - .15)), ((.7, zm - .05), (-.0, H1 + .3))): b.beam('oak', (p[0], F + .05, p[1]), (q[0], F + .05, q[1]), .14, .15, wob=.02, up=(0, 1, 0))
    window(b, -1.75, zm + .42, .8, .85, F - .02); window(b, 1.2, zm + .42, .66, .85, F - .02)
    ys = (-2.45, -1.2, .1, 1.3, 2.4)
    for y in ys: b.beam('oak', (G - .03, y, H1 + .2), (G - .03, y + r.uniform(-.05, .05), H2 - .06), .17, .19, wob=.02, up=(0, 1, 0))
    b.beam('oak', (G - .02, ys[0], H1 + .25), (G - .02, ys[1], H2 - .2), .14, .14); b.beam('oak', (G - .02, ys[4], H1 + .25), (G - .02, ys[3], H2 - .2), .14, .14)
    b.beam('oak', (G - .02, ys[1], zm), (G - .02, ys[3], zm), .14, .14)
    k = b.m; b.m = k @ Matrix.Translation((G, -.55, 0)) @ Euler((0, 0, math.pi / 2)).to_matrix().to_4x4(); window(b, 0, zm + .45, .7, .75, -.02, shutters=False); b.m = k
    # gable: weathered boards
    rise = 2.75; n = 26; w = -F * 2 / n
    for q in range(n):
        y = F + (q + .5) * w; h = rise * (1 - abs(y) / -F) - .1
        if h > .12: b.box('wood', (G - .06, y, H2 + h / 2), (.05, w - .012, h), (r.uniform(-.008, .008), 0, 0), wob=.008)
    b.box('dark', (G - .03, .02, H2 + 1.25), (.03, .5, .62)); b.box('oak', (G, .02, H2 + 1.6), (.12, .72, .1)); b.box('oak', (G, .02, H2 + .92), (.14, .72, .08))
    top, dip = roof(b, G * 2, -F * 2, H2 + .1, rise, .42, 19)
    for s in (-1, 1): b.beam('oak', (G + .3, s * 2.98, H2 - .2), (G + .3, 0, top - .02), .1, .24, wob=.02)
    # chimney
    z = 3.9
    while z < 8.55:
        h = r.uniform(.17, .26); t = max(0, (z - 6.3) * .02)
        for sx in (-1, 1):
            for sy in (-1, 1):
                e = r.uniform(-.13, .13); b.box('stone', (-1.9 + sx * (.24 - t) + e * .2, 1.05 + sy * (.23 - t), z + h / 2), (.47 + e, .45, h - .015), (0, 0, r.uniform(-.05, .05)), wob=.025)
        z += h
    for sx in (-1, 0, 1): b.box('stone', (-1.9 + sx * .36, 1.05, 8.62), (.36, 1.02, .12), wob=.02)
    b.box('dark', (-1.9, 1.05, 8.66), (.45, .45, .09))
    # sign: a hanging tankard board, and the door lamp
    b.beam('iron', (2.05, -D / 2, 2.62), (2.05, -D / 2 - 1.35, 2.72), .05); b.beam('iron', (2.05, -D / 2 - .1, 2.2), (2.05, -D / 2 - .8, 2.68), .03)
    b.m = k @ Matrix.Translation((2.05, -D / 2 - .95, 2.22)) @ Euler((0, .09, math.pi / 2)).to_matrix().to_4x4()
    for q in range(3): b.box('wood', (-.22 + q * .22, 0, 0), (.21, .05, .62 - abs(q - 1) * .08), wob=.012)
    b.box('cloth', (0, -.04, .02), (.2, .02, .26)); b.box('cloth', (.14, -.04, .03), (.07, .02, .14))
    for s in (-1, 1): b.beam('iron', (s * .24, 0, .28), (s * .24, 0, .47), .015)
    b.m = k; lamp(b, (1.45, -D / 2 - .42, 1.85), (1.45, -D / 2 - .1, 2.2))
    b.make('Y_inn')
    for x, z, p in ((-1.75, 1.3, 45), (-1.75, zm + .42, 26), (1.2, zm + .42, 22)): light('Y_win', 'AREA', k @ V((x, F - .15 if z > 2 else -D / 2 - .3, z)), p, (1, .47, .16), .7, (math.radians(62), 0, .03))
    light('Y_win', 'AREA', k @ V((G + .12, -.55, zm + .45)), 16, (1, .47, .16), .6, (math.radians(62), 0, math.pi / 2)); light('Y_lamp', 'POINT', k @ V((1.45, -D / 2 - .5, 1.75)), 26, (1, .5, .18), .07)


def lamp(b, p, hook=None):
    x, y, z = p
    b.box('lamp', (x, y, z), (.07, .07, .11), wob=0)
    for sx in (-1, 1):
        for sy in (-1, 1): b.box('iron', (x + sx * .075, y + sy * .075, z), (.016, .016, .24), wob=0)
    b.box('iron', (x, y, z + .14), (.2, .2, .05), taper=.4); b.box('iron', (x, y, z - .13), (.19, .19, .03))
    if hook: b.beam('iron', hook, (x, y, z + .3), .025); b.beam('iron', (x, y, z + .16), (x, y, z + .32), .012)


def cottage():
    b = Build(33); r = b.r; b.m = Matrix.Translation((4.0, 9.6, .1)) @ Euler((0, 0, -.12)).to_matrix().to_4x4(); k = b.m
    b.box('plaster', (0, 0, 1.1), (4.6, 3.4, 2.4), wob=.03)
    for x in (-2.3, -.9, .5, 2.3): b.beam('oak', (x, -1.72, 0), (x + r.uniform(-.06, .06), -1.72, 2.3), .2, .16, up=(0, 1, 0), wob=.025)
    for y in (-1.6, 0, 1.6): b.beam('oak', (2.32, y, 0), (2.32, y, 2.3), .16, .2, up=(0, 1, 0), wob=.025)
    b.beam('oak', (-2.4, -1.74, 2.25), (2.4, -1.74, 2.2), .18, .2); b.beam('oak', (2.33, -1.8, 2.22), (2.33, 1.8, 2.22), .18, .2)
    window(b, -.2, 1.35, .7, .65, -1.74); b.box('oak', (1.4, -1.74, .95), (.9, .1, 1.85))
    for q in range(16):
        y = -1.7 + (q + .5) * .2125; h = 2 * (1 - abs(y) / 1.75); b.box('wood', (2.3, y, 2.25 + h / 2), (.06, .2, h), wob=.01)
    roof(b, 4.8, 3.6, 2.4, 2.1, .5, 15, 'shingle', .16); b.make('Y_cot')
    light('Y_win', 'AREA', k @ V((-.2, -1.95, 1.3)), 20, (1, .45, .15), .6, (math.radians(62), 0, -.12))


# ---------------------------------------------------------------- yard furniture
def barrel(b, x, y, s=1, lay_=False):
    r = b.r; k = b.m; b.m = k @ Matrix.Translation((x, y, .06)) @ Euler((math.pi / 2 if lay_ else 0, 0, r.uniform(0, 3))).to_matrix().to_4x4() @ Matrix.Scale(s, 4)
    if lay_: b.m = b.m @ Matrix.Translation((0, .3, 0))
    n = 13
    for q in range(n):
        a = q / n * math.tau; prev = None; t = r.random()
        for z, R in ((0, .25), (.2, .3), (.42, .325), (.64, .3), (.85, .25)):
            p = V((math.cos(a) * R, math.sin(a) * R, z))
            if prev: b.beam('wood', prev, p, .145, .035, wob=.004, tint=t, up=(math.cos(a), math.sin(a), 0))
            prev = p
    for z, R in ((.1, .295), (.26, .33), (.6, .33), (.76, .295)):
        b.tube('iron', [(math.cos(i / 16 * math.tau) * R, math.sin(i / 16 * math.tau) * R, z) for i in range(17)], (.008, .02), 4)
    for q in range(4): b.box('oak', (-.165 + q * .11, 0, .81), (.105, .46 - abs(q - 1.5) * .1, .03))
    b.m = k


def wheel(b, c, R, rot):
    k = b.m; b.m = k @ Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4()
    for q in range(10):
        a, e = q / 10 * math.tau, (q + 1) / 10 * math.tau
        b.beam('oak', (math.cos(a) * R, 0, math.sin(a) * R), (math.cos(e) * R, 0, math.sin(e) * R), .08, .09, up=(0, 1, 0)); b.beam('wood', (0, 0, 0), (math.cos(a) * R, 0, math.sin(a) * R), .04, .05, up=(0, 1, 0))
    b.tube('oak', [(0, -.12, 0), (0, .12, 0)], .09, 10); b.m = k


def furniture():
    b = Build(44); r = b.r
    # cart, tipped onto its shafts
    k = b.m; b.m = Matrix.Translation((-5.4, -1.35, .55)) @ Euler((0, .16, .22)).to_matrix().to_4x4()
    for q in range(6): b.box('wood', (0, -.5 + q * .2, 0), (2.1, .19, .05), wob=.012)
    for s in (-1, 1):
        for q in range(3): b.box('wood', (r.uniform(-.03, .03), s * .62, .12 + q * .17), (2.15, .04, .155), wob=.012)
        for x in (-.95, 0, .95): b.box('oak', (x, s * .66, .24), (.07, .07, .62))
        b.beam('oak', (-1, s * .42, -.06), (2.5, s * .36, -.05), .09); wheel(b, (-.15, s * .8, -.02), .55, (0, .3, 0))
    for q in range(60): b.box('thatch', (r.uniform(-.8, .7), r.uniform(-.45, .45), .1 + r.uniform(0, .28)), (r.uniform(.4, .7), .03, .02), (r.uniform(-.3, .3), r.uniform(-.4, .4), r.uniform(0, 3)))
    b.m = k
    for x, y, s in ((-.55, .15, 1), (-.62, -.52, .92), (0.0, .02, .8)): barrel(b, x - .85, y - .14, s)
    barrel(b, 4.5, .1, .9, True)
    # split logs against the wall
    for row in range(5):
        for q in range(9 - row // 2):
            x = -6.6 + q * .17 + (row % 2) * .085
            b.tube('bark' if r.random() < .5 else 'wood', [(x, .28 + r.uniform(-.05, .05), .12 + row * .15), (x, -.22 + r.uniform(-.06, .06), .12 + row * .15)], .078, 7, rough=.12)
    # well
    b.m = Matrix.Translation((2.75, 2.6, .0)) @ Euler((0, 0, .35)).to_matrix().to_4x4()
    for row in range(4):
        n = 13
        for q in range(n):
            a = (q + row * .5) / n * math.tau; b.box('stone', (math.cos(a) * .78, math.sin(a) * .78, .1 + row * .2), (.27, .37, .19), (0, 0, a + r.uniform(-.05, .05)), wob=.024)
    b.tube('dark', [(0, 0, .5), (0, 0, .55)], .66, 16)
    for s in (-1, 1): b.beam('oak', (s * .85, 0, .1), (s * .8, 0, 2.15), .15, .15, wob=.025); b.beam('oak', (s * .8, 0, 1.6), (s * .5, 0, 2.05), .09)
    b.tube('wood', [(-.95, 0, 1.4), (.95, 0, 1.4)], .085, 9); b.beam('iron', (.95, 0, 1.4), (1.12, 0, 1.4), .04); b.beam('iron', (1.12, 0, 1.42), (1.14, .26, 1.28), .035)
    b.tube('cloth', [(.05 + math.sin(i * 1.2) * .11, math.cos(i * 1.9) * .1, 1.4 + math.sin(i * 1.9) * .1) for i in range(26)], .018, 5); b.tube('cloth', [(.1, -.09, 1.4), (.1, -.09, 1.0)], .014, 5)
    b.tube('wood', [(.1, -.09, .74), (.1, -.09, 1.0)], [.11, .14], 10)
    roof(b, 1.9, 1.0, 2.2, .62, .2, 6, 'shingle', .04); b.m = k
    # broken fence down the lane, leaning
    pts = [V((5.2, -2.6, 0)), V((6.2, -1.3, 0)), V((6.9, .15, 0)), V((7.4, 1.7, 0)), V((7.6, 3.3, 0))]
    for i, p in enumerate(pts):
        p.z = lay(p.x, p.y)[0]; b.beam('wood', p - V((0, 0, .2)), p + V((r.uniform(-.13, .13), r.uniform(-.1, .1), 1.05 + r.uniform(-.1, .12))), .12, .11, wob=.025)
        if i:
            for z in (.42, .82):
                if (i, z) != (2, .82): b.beam('wood', pts[i - 1] + V((0, 0, z + r.uniform(-.05, .05))), p + V((0, 0, z + r.uniform(-.06, .06))), .045, .12, wob=.02)
    b.beam('wood', pts[1] + V((0, 0, .85)), pts[2] + V((-.5, -.2, .06)), .045, .12)
    # planks out over the bog
    for q in range(13):
        d = V((-.62, -.78, 0)); s = V((.78, -.62, 0)); p = V((-1.7, -4.7, .02)) + d * q * .23
        if q != 8: b.beam('wood', p - s * r.uniform(.5, .6) + V((0, 0, r.uniform(-.02, .02))), p + s * r.uniform(.5, .62), .2, .05, wob=.015)
    for q in (0, 5, 11):
        for s in (-1, 1): p = V((-1.7, -4.7, 0)) + V((-.62, -.78, 0)) * q * .23 + V((.78, -.62, 0)) * s * .5; b.tube('bark', [p - V((0, 0, .5)), p + V((r.uniform(-.04, .04), 0, .22 + r.uniform(0, .3)))], .06, 7, rough=.1)
    # dead tree
    def limb(p, d, l, rad, lv):
        q = [p]; n = 5
        for i in range(n): d = (d + V((r.gauss(0, .17), r.gauss(0, .17), r.gauss(.03, .1)))).normalized(); q.append(q[-1] + d * l / n)
        b.tube('bark', q, [rad * (1 - .45 * i / n) for i in range(n + 1)], 9 if lv < 2 else 5, rough=.1)
        if lv < 5:
            for i in range(3 if lv < 3 else 2):
                a = q[r.randint(2, n)] if i else q[-1]; o = V((r.gauss(0, 1), r.gauss(0, 1), r.uniform(-.1, .9))).normalized()
                limb(a, (d * .8 + o * .85).normalized(), l * r.uniform(.55, .78), rad * .5, lv + 1)
    limb(V((6.4, 5.0, -.2)), V((-.12, -.05, 1)), 2.3, .3, 0)
    for q in range(7): a = q / 7 * math.tau + .3; b.tube('bark', [V((6.4, 5, .45)), V((6.4 + math.cos(a) * .35, 5 + math.sin(a) * .35, .12)), V((6.4 + math.cos(a) * .95, 5 + math.sin(a) * .95, -.12))], [.17, .12, .04], 7, rough=.1)
    # lamp post
    X, Y = 5.0, -1.9
    b.beam('oak', (X, Y, -.2), (X - .08, Y + .05, 2.5), .13, .13, wob=.025); b.beam('oak', (X - .06, Y + .05, 2.35), (X - .6, Y + .3, 2.42), .09, .09); b.beam('oak', (X - .05, Y + .05, 1.9), (X - .4, Y + .2, 2.38), .06)
    lamp(b, (X - .55, Y + .28, 2.0), (X - .55, Y + .28, 2.38)); light('Y_lamp', 'POINT', V((X - .55, Y + .28, 1.9)), 55, (1, .5, .18), .08)
    # fire ring
    for q in range(10): a = q / 10 * math.tau; b.stone('rock', (.75 + math.cos(a) * .5, -2.0 + math.sin(a) * .5, .08), (.29, .24, .26), a)
    for q in range(6): a = q * 1.05 + .3; b.tube('bark', [(.75 + math.cos(a) * .42, -2.0 + math.sin(a) * .42, .08), (.75 - math.cos(a) * .08, -2.0 - math.sin(a) * .08, .42)], .05, 7, rough=.15, tint=1)
    for q in range(40): b.box('ember', (.75 + r.gauss(0, .15), -2.0 + r.gauss(0, .15), .07 + r.uniform(0, .1)), (.09, .07, .06), (r.random(), r.random(), r.random()))
    light('Y_fire', 'POINT', V((.75, -2.0, .75)), 170, (1, .4, .11), .16)
    b.make('Y_f')


# ---------------------------------------------------------------- light and camera
def light(name, kind, p, power, col, size, rot=None):
    l = bpy.data.lights.new(name, kind); l.energy = power; l.color = col
    if kind == 'AREA': l.size = size
    elif kind == 'SUN': l.angle = size
    else: l.shadow_soft_size = size
    o = bpy.data.objects.new(name, l); o.location = p
    if rot: o.rotation_euler = rot
    scene().collection.objects.link(o); return o


def stage(width=22, px=(1600, 900), samples=128, aim=(-.3, 2.45)):
    s = scene(); s.render.engine = 'CYCLES'; c = s.cycles
    for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try:
            p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = t; p.get_devices()
            if any(d.type == t for d in p.devices):
                for d in p.devices: d.use = d.type == t
                c.device = 'GPU'; break
        except TypeError: pass
    c.samples = samples; c.use_denoising = True; c.max_bounces = 6; c.sample_clamp_indirect = 4
    s.render.resolution_x, s.render.resolution_y = px; s.render.resolution_percentage = 100
    s.view_settings.view_transform = 'AgX'
    w = bpy.data.worlds.get('Vessenmoor') or bpy.data.worlds.new('Vessenmoor'); s.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.17, .24, .34, 1); bg.inputs[1].default_value = .55
    cam = bpy.data.cameras.new('Y_cam'); cam.type = 'ORTHO'; cam.ortho_scale = width; cam.clip_end = 200
    o = bpy.data.objects.new('Y_cam', cam); rot = Euler((math.radians(60), 0, math.radians(45))); o.rotation_euler = rot; m = rot.to_matrix()
    o.location = m @ V((aim[0], aim[1], 45)); s.collection.objects.link(o); s.camera = o
    light('Y_moon', 'SUN', V((0, 0, 20)), 2.5, (.56, .72, 1), .035, V((-.95, -.45, .95)).to_track_quat('Z', 'Y').to_euler())
