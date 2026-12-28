"""Second set of crypt furniture: the pieces that give rooms a purpose. Run after bake2."""
STB = 'stone.block'


def ring_(b, mat, c, R, rad, n=20, tint=None, tilt=None, squash=1):
    c = V(c); m = tilt or Matrix.Identity(3); b.tube(mat, [c + m @ V((math.cos(i / n * T) * R, math.sin(i / n * T) * R * squash, 0)) for i in range(n + 1)], rad, 6, tint, cap=False)


def p_bell():
    """The bell that fell through the floor of the tower, cracked and half sunk."""
    b = Build(61); r = b.r; keep = b.m; b.m = Matrix.Translation((0, 0, .12)) @ Euler((math.radians(-13), math.radians(17), .4)).to_matrix().to_4x4()
    n = 56; prof = [(-.1, 1.16), (0, 1.2), (.1, 1.17), (.22, 1.06), (.45, .93), (.8, .82), (1.2, .74), (1.5, .68), (1.68, .58), (1.8, .4), (1.86, .16)]
    def rr(R, a): return R * (1 + .006 * math.sin(a * 5 + R * 7))
    vs = [(math.cos(i / n * T) * rr(R, i / n * T), math.sin(i / n * T) * rr(R, i / n * T), z) for z, R in prof for i in range(n)]; fs = []
    for j in range(len(prof) - 1):
        for i in range(n):
            if j < 5 and i == 2 + (j * 3) % 2: continue                                # the crack
            fs.append((j * n + i, j * n + (i + 1) % n, j * n + n + (i + 1) % n, j * n + n + i))
    b.raw('bronze', vs, fs)
    b.raw('dark', [(math.cos(i / n * T) * R * .95, math.sin(i / n * T) * R * .95, z) for z, R in prof[:7] for i in range(n)], [(j * n + i, j * n + n + i, j * n + n + (i + 1) % n, j * n + (i + 1) % n) for j in range(6) for i in range(n)])
    for z, R, q in ((.06, 1.19, .03), (.32, 1.0, .022), (.4, .965, .014), (1.3, .735, .022), (1.4, .72, .014), (1.62, .63, .02)): ring_(b, 'bronze', (0, 0, z), R, q, 56, .6)
    for i in range(18): a = i / 18 * T; b.box('bronze', (math.cos(a) * .79, math.sin(a) * .79, 1.02), (.03, .1, .16), (0, -.18, a), .006, tint=.7)      # letters worn flat
    for a in (0, HALF): b.tube('bronze', [(math.cos(a) * .2, math.sin(a) * .2, 1.82), (math.cos(a) * .2, math.sin(a) * .2, 2.05), (0, 0, 2.14), (-math.cos(a) * .2, -math.sin(a) * .2, 2.05), (-math.cos(a) * .2, -math.sin(a) * .2, 1.82)], .055, 8)
    b.beam('oak', (-.55, .1, 2.12), (.4, -.12, 2.2), .2, .2); links(b, .3, 0, 2.1, 9, 1.6, 3); b.m = keep
    for i in range(22):
        a = r.uniform(0, T); d = r.uniform(1.12, 1.5); b.box(STB, (math.cos(a) * d, math.sin(a) * d, r.uniform(.03, .13)), (r.uniform(.2, .55), r.uniform(.16, .4), r.uniform(.1, .24)), (r.gauss(0, .35), r.gauss(0, .35), a), .035)
    for i in range(70): a = r.uniform(0, T); d = r.uniform(1.05, 1.75); b.stone('rock', (math.cos(a) * d, math.sin(a) * d, .01), [r.uniform(.03, .1)] * 2 + [r.uniform(.03, .08)], 0, 6)
    for a, l in ((.3, 1.2), (2.4, .9)): b.beam('oak', (math.cos(a) * 1.0, math.sin(a) * 1.0, .16), (math.cos(a + .5) * (1.0 + l * .6), math.sin(a + .5) * (1.0 + l * .6), .06), .14, .12)
    skull(b, (1.42, .2, .02), 1.1, .5); done(b, bevel=.014)


def p_cage():
    b = Build(62); r = b.r; z0, z1, R = .62, 1.92, .36; n = 10
    links(b, 0, 0, 2.95, 15, 1.25, 4); ring_(b, 'iron', (0, 0, 2.1), .06, .014, 12, tilt=Euler((HALF, 0, 0)).to_matrix())
    for z, k in ((z0, 1), (z0 + .45, 1.02), (z1 - .3, 1), (z1, .8)): ring_(b, 'iron', (0, 0, z), R * k, .02, 24)
    for i in range(n):
        if i == 3: b.tube('iron', [(math.cos(1.9) * R, math.sin(1.9) * R, z0), (math.cos(1.9) * R * 1.35, math.sin(1.9) * R * 1.3, z0 + .25), (math.cos(1.95) * R * 1.5, math.sin(1.95) * R * 1.4, z0 + .4)], .013, 6); continue
        a = i / n * T; c, s = math.cos(a), math.sin(a); b.tube('iron', [(c * R, s * R, z0), (c * R * 1.02, s * R * 1.02, z0 + .45), (c * R, s * R, z1 - .3), (c * R * .8, s * R * .8, z1), (c * .05, s * .05, 2.06)], .013, 6)
    for i in range(5): y = -.26 + i * .13; w = math.sqrt(R * R - y * y); b.box('iron', (0, y, z0), (w * 2, .035, .014), wob=.004)
    b.tube('bone', [(-.12, 0, z0 + .06), (-.16, .02, z0 + .3), (-.12, .03, z0 + .52)], .03, 7, rough=.2)
    for k in range(5): z = z0 + .25 + k * .055; b.tube('bone', [(-.14, 0, z), (-.05, .13, z + .01), (.05, .06, z - .02)], .011, 5); b.tube('bone', [(-.14, 0, z), (-.05, -.12, z), (.05, -.05, z - .03)], .011, 5)
    skull(b, (-.02, .03, z0 + .53), 1.05, .2)
    bone(b, (.12, .1, z0 + .05), .4, .42); bone(b, (.1, -.12, z0 + .05), -.3, .42); b.tube('bone', [(.0, -.12, z0 + .42), (.2, -.22, z0 + .3), (.42, -.2, z0 + .16), (.47, -.2, z0 - .02)], .014, 6)
    b.tube('rag', [(.02, .1, z0 + .03), (.12, .16, z0 - .12), (.14, .15, z0 - .38)], [(.09, .02), (.07, .015), (.02, .008)], 8, rough=.2); done(b, bevel=0)


def p_coffin():
    b = Build(63); r = b.r; b.m = Euler((0, math.radians(-7), 0)).to_matrix().to_4x4(); shape = [(-.2, .02), (-.36, .55), (-.37, 1.38), (-.21, 1.95), (.21, 1.95), (.37, 1.38), (.36, .55), (.2, .02)]
    n = len(shape); b.raw('oak', [(x, y, z) for x in (-.03, .0) for y, z in shape], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
    for i in range(n):
        (y0, z0), (y1, z1) = shape[i], shape[(i + 1) % n]; b.beam('oak', (.17, y0, z0), (.17, y1, z1), .36, .035, .004)
    b.raw('dark', [(.012, y * .93, z * .97 + .03) for y, z in shape], [tuple(range(n))]); b.tube('rag', [(.05, .05, .5), (.06, -.04, .95), (.05, .05, 1.4)], [(.03, .14), (.04, .2), (.02, .12)], 10, rough=.2)
    b.m = Matrix.Identity(4)
    keep = b.m; b.m = Matrix.Translation((.42, .62, 0)) @ Euler((0, math.radians(-68), .5)).to_matrix().to_4x4()                         # the lid, thrown off
    b.raw('oak', [(x, y, z - .9) for x in (0, .035) for y, z in shape], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
    b.box('iron', (.05, 0, .25), (.02, .05, .5), wob=.003); b.box('iron', (.05, 0, .32), (.02, .26, .05), wob=.003); b.m = keep
    for _ in range(12): b.box('oak', (r.uniform(.2, .8), r.uniform(-.5, .3), .015), (r.uniform(.05, .22), .025, .014), (0, 0, r.uniform(0, T)), .004)
    done(b, bevel=.006)


def p_pew():
    b = Build(64); r = b.r; L = 1.8
    for s, ok in ((-1, 1), (1, .55)):
        y = s * L / 2; b.box('oak', (0, y, .21), (.42, .07, .42), (0, 0, r.gauss(0, .02)), .008); b.box('oak', (-.2, y, .42 + .24 * ok), (.09, .07, .5 * ok + .06), (0, -.12, 0), .01)
    b.box('oak', (.02, 0, .43), (.36, L + .06, .045), (.0, .03, 0), .01); b.box('oak', (-.23, -.16, .7), (.035, L - .3, .15), (.03, -.14, 0), .012); b.box('oak', (-.26, -.34, .87), (.035, L - .7, .13), (.06, -.14, .02), .012)
    b.box('oak', (.32, .5, .05), (.06, .9, .14), (.1, .3, .4), .01)
    for _ in range(9): b.box('oak', (r.uniform(-.1, .5), r.uniform(.2, 1), .015), (r.uniform(.06, .2), .025, .015), (0, 0, r.uniform(0, T)), .004)
    done(b, bevel=.007)


def p_urn():
    b = Build(65); prof = [(0, .1), (.03, .12), (.07, .1), (.2, .19), (.32, .2), (.4, .15), (.45, .1), (.49, .13), (.51, .135)]; b.tube('clay', [(0, 0, z) for z, _ in prof], [q for _, q in prof], 20, rough=.02); b.tube('dark', [(0, 0, .5), (0, 0, .515)], [.1, .1], 14)
    ring_(b, 'clay', (0, 0, .3), .203, .009, 24, .8); ring_(b, 'clay', (0, 0, .26), .2, .007, 24, .8)
    for s in (-1, 1): b.tube('clay', [(0, s * .1, .45), (0, s * .2, .43), (0, s * .2, .33)], .018, 7)
    done(b, bevel=0)


def p_urn_open():
    b = Build(66); r = b.r; b.tube('clay', [(0, 0, 0), (0, 0, .03), (0, 0, .07), (0, 0, .13)], [.1, .12, .1, .15], 18, rough=.12, cap=False)
    for i in range(15): a = r.uniform(0, T); d = r.uniform(.12, .42); q = r.uniform(.04, .1); b.raw('clay', [(math.cos(a) * d + math.cos(k * 1.7 + a) * q * r.uniform(.6, 1.2), math.sin(a) * d + math.sin(k * 1.7 + a) * q, .012 + r.random() * .035) for k in range(4)], [(0, 1, 2, 3), (3, 2, 1, 0)])
    for i in range(40): a = r.uniform(0, T); d = r.gauss(0, .16); b.stone('ash', (math.cos(a) * d, math.sin(a) * d, .004), [r.uniform(.03, .08)] * 2 + [.018], 0, 6)
    bone(b, (.1, .1, .03), .6, .2); done(b, bevel=0)


def p_candles3():
    b = Build(67); r = b.r; h = 1.42
    for i in range(3): a = i / 3 * T + .3; b.tube('iron', [(0, 0, .2), (math.cos(a) * .14, math.sin(a) * .14, .13), (math.cos(a) * .27, math.sin(a) * .27, .012)], .017, 6)
    b.tube('iron', [(0, 0, .14), (0, 0, .7), (0, 0, .74), (0, 0, .78), (0, 0, h)], [.018, .016, .04, .016, .016], 8); ring_(b, 'iron', (0, 0, h), .25, .016, 24)
    for i in range(5):
        a = i / 5 * T + .5; x, y = math.cos(a) * .25, math.sin(a) * .25; b.beam('iron', (0, 0, h), (x, y, h), .018, .014); b.tube('iron', [(x, y, h), (x, y, h + .03)], [.03, .052], 9)
        if i != 2: candles(b, x, y, h + .03, 1, 7 + i); b.tube('wax', [(x + .03, y, h + .03), (x + .042, y + .01, h - .03), (x + .045, y + .01, h - r.uniform(.07, .16))], [.012, .01, .004], 6)
    candles(b, 0, 0, h, 2, 9); done(b, bevel=0)


def p_roots():
    """Come through the top of the wall and hang down over the stones."""
    b = Build(68); r = b.r
    for i in range(13):
        y = r.gauss(0, .36); x = .02; z = 2.5; pts = [(-.1, y, z + .1)]; L = r.uniform(.8, 2.3); w = r.uniform(.018, .06); dy = r.gauss(0, .05); k = 0
        while k < L: z -= .13; k += .13; dy += r.gauss(0, .04); dy *= .85; y += dy; x = max(.02, x + r.gauss(.004, .028)); pts.append((x + w * .6, y, max(.02, z)))
        m = len(pts); b.tube('root', pts, [w * (1 - i_ / m) ** .7 + .003 for i_ in range(m)], 7, rough=.22)
        for q in range(4): j = r.randrange(2, m); p = V(pts[j]); s = r.choice((-1, 1)); b.tube('root', [p, p + V((.03, s * .1, -.1)), p + V((.05, s * .16, -.3))], [w * .35, .007, .002], 5, rough=.2)
    done(b, bevel=0)


def p_banner():
    b = Build(69); r = b.r; b.tube('iron', [(.09, -.52, 2.3), (.09, .52, 2.3)], .018, 8)
    for s in (-1, 1): b.tube('iron', [(0, s * .4, 2.3), (.09, s * .4, 2.3)], .014, 6); b.tube('iron', [(.09, s * .52, 2.3), (.09, s * .57, 2.3)], [.032, .008], 8)
    nu, nv = 44, 60; vs = []; end = [1.45 + .22 * math.sin(u * .31) + .13 * math.sin(u * .9 + 1) + r.uniform(-.07, .07) for u in range(nu + 1)]
    for v in range(nv + 1):
        for u in range(nu + 1): f, g_ = u / nu, v / nv; d = g_ * end[u]; vs.append((.1 + .028 * math.sin(f * 19 + g_ * 2) * (.35 + g_) + .012 * math.sin(f * 41 + g_ * 5), (f - .5) * .86 * (1 - .07 * g_) + .02 * math.sin(g_ * 7), 2.3 - d))
    holes = [(.3, .62, .07), (.7, .8, .09), (.55, .35, .035), (.15, .85, .08)]
    def gone(u, v): return any(((u / nu - a) * .86) ** 2 + ((v / nv - c) * 1.45) ** 2 < (q * (1 + .4 * math.sin(math.atan2(v / nv - c, u / nu - a) * 5))) ** 2 for a, c, q in holes)
    f = [(v * (nu + 1) + u, v * (nu + 1) + u + 1, (v + 1) * (nu + 1) + u + 1, (v + 1) * (nu + 1) + u) for v in range(nv) for u in range(nu) if not gone(u, v)]; b.raw('banner', vs, f)
    for u in range(3, nu, 5): p = V(vs[nv * (nu + 1) + u]); b.tube('banner', [p, p + V((.01, r.gauss(0, .015), -r.uniform(.08, .26)))], [.004, .002], 4)
    def sign(pts, w):                                                                            # a bell, sewn on
        for a, c in zip(pts, pts[1:]): b.beam('thread', (.142, a[0], a[1]), (.142, c[0], c[1]), w, .008, .003)
    sign([(-.17, 1.5), (-.12, 1.6), (-.1, 1.83), (0, 1.93), (.1, 1.83), (.12, 1.6), (.17, 1.5), (-.17, 1.5)], .024); sign([(0, 1.5), (0, 1.42)], .05); done(b, bevel=0)


def p_grate():
    b = Build(70); r = b.r; q = .56; hole_floor(-q, q, -q, q); b.box('dark', (0, 0, -.7), (1.3, 1.3, .1)); w = .66
    for s in (-1, 1):
        b.box(STB, (s * (q + .02), 0, -.35), (.12, 1.3, .66), wob=.02); b.box(STB, (0, s * (q + .02), -.35), (1.3, .12, .66), wob=.02)
        b.box('iron', (s * (q - .02), 0, -.015), (.05, q * 2, .04), wob=.004); b.box('iron', (0, s * (q - .02), -.015), (q * 2, .05, .04), wob=.004)
    for i in range(7): y = -.42 + i * .14; b.tube('iron', [(-q, y, -.01), (0, y + (.05 if i == 4 else 0), -.012 - (.07 if i == 4 else 0)), (q, y, -.01)], .015, 6)
    for x in (-.2, .2): b.box('iron', (x, 0, -.028), (.035, q * 2, .014), wob=.003)
    b.tube('bone', [(.12, -.1, -.12), (.14, -.08, .0), (.16, -.05, .05)], [.012, .012, .008], 6)
    for k in range(4): b.tube('bone', [(.15 + k * .012, -.07 + k * .018, .03), (.2 + k * .012, -.06 + k * .025, .055), (.24, -.05 + k * .03, .02)], [.007, .006, .004], 5)       # fingers through the bars
    done(b, bevel=.006)


def p_stump():
    b = Build(71); r = b.r; pillar(b, 0, 0, 1.05, .31)
    for i in range(7): a = i * .9; b.box(STB, (math.cos(a) * .16, math.sin(a) * .16, 1.0 + r.uniform(-.05, .16)), (.2, .18, .3), (r.gauss(0, .3), r.gauss(0, .3), a), .04)
    keep = b.m; b.m = Matrix.Translation((.78, .3, .27)) @ Euler((HALF, .1, .9)).to_matrix().to_4x4(); n = 8
    for z0, z1 in ((-.38, 0), (.03, .36)): b.raw(STB, [(math.cos((i + .5) / n * T) * .3, math.sin((i + .5) / n * T) * .3, z + r.uniform(-.03, .03)) for z in (z0, z1) for i in range(n)], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n))[::-1], tuple(range(n, 2 * n))])
    b.m = keep
    for i in range(12): a = r.uniform(0, T); d = r.uniform(.45, .95); b.box(STB, (math.cos(a) * d, math.sin(a) * d, .05), [r.uniform(.08, .24) for _ in range(3)], (r.random(), r.random(), a), .03)
    for i in range(34): a = r.uniform(0, T); d = r.uniform(.4, 1.05); b.stone('rock', (math.cos(a) * d, math.sin(a) * d, .01), [r.uniform(.03, .08)] * 2 + [r.uniform(.03, .06)], 0, 6)
    done(b, bevel=.02)


def p_slab():
    """A grave slab in the floor that has cracked and dropped on one side."""
    b = Build(72); r = b.r; hole_floor(-.42, .42, -.8, .8); b.box('dark', (0, 0, -.34), (.9, 1.66, .1))
    for s in (-1, 1): b.box(STB, (s * .45, 0, -.17), (.07, 1.7, .32), wob=.01); b.box(STB, (0, s * .83, -.17), (.9, .07, .32), wob=.01)
    b.box(STB, (-.01, -.41, -.06), (.8, .74, .1), (.02, .03, .02), .015); b.box(STB, (.02, .36, -.13), (.78, .8, .1), (-.17, .06, -.03), .02)
    b.box(STB, (0, -.42, .0), (.07, .5, .03), (.02, .03, .02), .005, tint=.5); b.box(STB, (0, -.3, .0), (.34, .07, .03), (.02, .03, .02), .005, tint=.5)
    for i in range(12): b.stone('rock', (r.uniform(-.35, .35), r.uniform(-.1, .1), -.03), [r.uniform(.02, .06)] * 2 + [.04], 0, 6)
    done(b, bevel=.014)


def p_bookpile():
    b = Build(73); r = b.r; z = 0
    def book(x, y, z, a, w=.3, d=.22, h=.06, rx=0): k = b.m; b.m = Matrix.Translation((x, y, z)) @ Euler((rx, 0, a)).to_matrix().to_4x4(); m = r.choice(('leather', 'leather', 'cloth.leg')); b.box('linen', (0, 0, h / 2), (w - .025, d - .025, h - .016), wob=.003, tint=.6); [b.box(m, (0, 0, q), (w, d, .012), wob=.004) for q in (.006, h - .006)]; b.box(m, (0, -d / 2, h / 2), (w, .014, h), wob=.004); b.m = k
    for i in range(6): h = r.uniform(.045, .085); book(r.gauss(0, .02), r.gauss(0, .02), z, r.uniform(-.5, .5) + (1.5 if i % 3 == 1 else 0), r.uniform(.27, .36), r.uniform(.2, .26), h); z += h
    for x, y, a, q in ((.36, .1, .4, 0), (.28, -.28, 2.0, 0), (-.3, .26, 1.1, 0), (.2, .3, .2, .9)): book(x, y, .0 if not q else .07, a, rx=q)
    for i in range(9): a = r.uniform(0, T); d = r.uniform(.3, .65); b.box('linen', (math.cos(a) * d, math.sin(a) * d, .008 + i * .001), (.17, .23, .003), (r.gauss(0, .05), r.gauss(0, .05), r.uniform(0, T)), .012)
    candles(b, .02, .02, z, 3, 4); done(b, bevel=.002)


def p_angel():
    """A mourner bowed over a slab. The head lies at its feet."""
    b = Build(74); r = b.r; b.box(STB, (0, 0, .16), (.95, .9, .32), wob=.02); b.box(STB, (0, 0, .36), (.8, .76, .1), wob=.012); n = 26
    prof = [(.4, .3, .33, 0), (.7, .24, .29, .0), (1.05, .2, .25, .03), (1.35, .17, .24, .1), (1.6, .14, .25, .19), (1.72, .08, .13, .24)]
    loft(b, STB, [[V((ox + math.cos(a) * rx * (1 + .1 * math.sin(a * 8 + z * 2)), math.sin(a) * ry * (1 + .1 * math.sin(a * 8 + z * 2)), z)) for a in (i / n * T for i in range(n))] for z, rx, ry, ox in prof], .3)
    b.box(STB, (.25, 0, 1.76), (.12, .12, .1), (.2, .3, .3), .03)
    for s in (-1, 1): b.tube(STB, [(.16, s * .24, 1.55), (.32, s * .27, 1.3), (.46, s * .05, 1.42)], [.075, .07, .045], 9, tint=.3)
    for s, k in ((-1, 1), (1, .45)):                                                     # wings, one of them snapped
        for i in range(8):
            f = i / 7; L = (1.25 - f * .65) * k; a = V((-.06, s * (.1 + f * .1), 1.55 - f * .16)); up = V((-.3 - f * .1, s * (.32 + f * .34), .62 - f * .95)).normalized()
            b.tube(STB, [a, a + up * L * .5, a + up * L], [(.03, .07), (.024, .075), (.012, .02)], 6, tint=.25, rough=.05)
    keep = b.m; b.m = Matrix.Translation((.62, .42, .0)) @ Euler((1.2, .3, .9)).to_matrix().to_4x4(); b.tube(STB, [(0, 0, 0), (0, 0, .05), (0, 0, .15), (.01, 0, .24), (0, 0, .29)], [.05, .09, .125, .1, .04], 14, tint=.3, rough=.04); b.m = keep
    for i in range(14): a = r.uniform(-1, 1.4); d = r.uniform(.6, .9); b.stone('rock', (math.cos(a) * d, math.sin(a) * d, .01), [r.uniform(.03, .08)] * 2 + [r.uniform(.03, .06)], 0, 6)
    done(b, bevel=.01)


def p_web():
    """An old torn web in the inner corner, thin enough to be missed."""
    b = Build(14); r = b.r; u = V((.7071, .7071, 0)); n_ = V((.7071, -.7071, 0)); c = n_ * .3 + V((0, 0, 2.05)); sp = []
    for i in range(11):
        a = i / 11 * T + .2; x, z = math.cos(a) * .3, math.sin(a) * .5; sp.append(c + u * x * r.uniform(.8, 1.05) + V((0, 0, z * r.uniform(.7, 1.05))) + n_ * r.uniform(-.05, .05))
    for q in sp: b.tube('web', [c, c.lerp(q, .5) - V((0, 0, .02)), q], .0018, 3, cap=False)
    for k in range(1, 12):
        f = (k / 11) ** 1.2
        for i in range(11): p, q = c.lerp(sp[i], f), c.lerp(sp[(i + 1) % 11], f); (r.random() < .66) and b.tube('web', [p, (p + q) / 2 - ((p + q) / 2 - c) * .1 - V((0, 0, .014)), q], .0015, 3, cap=False)
    for i in range(9): p = c.lerp(sp[r.randrange(11)], r.random()); b.tube('web', [p, p - V((-.01, r.gauss(0, .02), r.uniform(.1, .45)))], .0022, 3)
    done(b, bevel=0)


def bake4_materials():
    def base(name): return bpy.data.materials.get('VM ' + name) or bpy.data.materials.new('VM ' + name)
    g = Nodes(base('bronze')); p = g.pos(); a, f = g.noise(p, 3.2, 8, .7), g.noise(p, 30, 5, .7); green = g.ramp(g.noise(p, 2.1, 7, .66), .47, .62)
    col = g.mix(g.ramp(a, .3, .7), (.05, .03, .014), (.2, .115, .045)); col = g.mix(g.math('MULTIPLY', green, .8), col, (.045, .105, .08)); g.surface(col, g.math('ADD', .36, g.math('MULTIPLY', green, .4)), g.bump(g.math('ADD', a, g.math('MULTIPLY', f, .35)), .5, .012), metal=.75)
    g = Nodes(base('clay')); p = g.pos(); a = g.noise(p, 7, 7, .7); g.surface(g.mix(g.ramp(a, .3, .7), (.05, .028, .018), (.17, .095, .058)), .82, g.bump(a, .4, .008))
    g = Nodes(base('earth')); p = g.pos(); a = g.noise(p, 9, 8, .72); g.surface(g.mix(g.ramp(a, .3, .7), (.012, .009, .007), (.06, .042, .028)), .9, g.bump(a, .7, .02))
    g = Nodes(base('ash')); g.surface((.13, .125, .12), .95)
    g = Nodes(base('root')); p = g.pos(); a = g.noise(p, 18, 6, .7); g.surface(g.mix(g.ramp(a, .3, .7), (.018, .012, .008), (.085, .06, .04)), .85, g.bump(a, .7, .012))
    g = Nodes(base('banner')); p = g.pos(); a = g.noise(p, 4, 8, .72); g.surface(g.mix(g.ramp(a, .32, .68), (.018, .006, .005), (.12, .018, .014)), .95, g.bump(g.noise(p, 90, 3, .6), .3, .004))
    g = Nodes(base('thread')); p = g.pos(); g.surface(g.mix(g.ramp(g.noise(p, 14, 5, .7), .35, .65), (.05, .035, .015), (.26, .18, .075)), .8)


CRYPT_SETS2 = [(k, fn, ro, kw) if k != 'web' else (k, p_web, ro, kw) for k, fn, ro, kw in CRYPT_SETS] + [('bell', p_bell, (0, 1), {}), ('cage', p_cage, (0, 1), {}), ('coffin', p_coffin, (0, 1), {}), ('pew', p_pew, (0, 1), {}), ('urn', p_urn, (0, 1), {}), ('urn_open', p_urn_open, (0,), {}), ('candles3', p_candles3, (0, 1), {}), ('roots', p_roots, (0, 1), {}), ('banner', p_banner, (0, 1), {}),
               ('grate', p_grate, (0, 1), {}), ('stump', p_stump, (0, 1), {}), ('slab', p_slab, (0, 1), {}), ('bookpile', p_bookpile, (0, 1), {}), ('angel', p_angel, (0, 1), {})]
