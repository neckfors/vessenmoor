"""The hero: posed from a walk phase. Local axes: +X forward, +Y left, Z up, metres. Run after kit.py."""

REACH, DUTY = .40, .56          # foot travel each side of the hip, share of the cycle on the ground
STRIDE = 2 * REACH / DUTY       # metres per full cycle


def ik(a, c, l1, l2, fwd):
    """Middle joint of a two-bone limb, bending toward fwd."""
    d = c - a; L = min(d.length, (l1 + l2) * .998); u = d.normalized()
    k = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = math.sqrt(max(0, l1 * l1 - k * k)); f = (fwd - u * fwd.dot(u)).normalized()
    return a + u * k + f * h


def foot(ph):
    """Ankle position (forward, height) and foot pitch over one cycle: heel strike, flat, toe-off, swing."""
    u = ph % 1
    if u < DUTY:
        s = u / DUTY; x = REACH * (1 - 2 * s)
        pitch = .38 * (1 - s / .16) if s < .16 else (-.75 * ((s - .62) / .38) ** 1.6 if s > .62 else 0)
        return x, .09 + max(0, -pitch) * .13 + max(0, pitch) * .03, pitch
    v = (u - DUTY) / (1 - DUTY); e = v * v * (3 - 2 * v); x = -REACH + 2 * REACH * e
    pitch = -.75 + (1.13) * min(1, v * 1.25) ** .8
    return x, .09 + math.sin(math.pi * min(1, v ** .8)) * .13 + .0975 * (1 - v) ** 2, pitch


def hero(at=(0, 0, 0), yaw=0, ph=0, w=1, t=0, lean=0):
    """ph walk phase 0..1, w 0 standing .. 1 walking, t seconds (breath, idle cloth)."""
    wipe('H_'); b = Build(7); r = b.r; T = math.tau
    root = Matrix.Translation(at) @ Euler((0, 0, yaw)).to_matrix().to_4x4(); b.m = root
    bob = (-math.cos(2 * T * (ph - .04)) * .022 - .035) * w + math.sin(t * 1.9) * .004 * (1 - w)
    shift = math.sin(T * (ph - .02)) * .028 * w        # weight goes over the standing foot
    hipz = .93 + bob; tw = math.cos(T * ph) * .2 * w; lx = (.055 + lean) * w
    P0 = V((0, shift, hipz)); chest = V((lx * .75, shift * .6, 1.34 + bob)); neck = V((lx + .015, shift * .4, 1.545 + bob))
    knees = []
    for s in (1, -1):
        q = ph + (0 if s > 0 else .5); x, z, pit = foot(q); x *= w; z = .09 + (z - .09) * w; pit *= w
        x += (.07 if s > 0 else -.07) * (1 - w)
        hip = P0 + V((math.cos(T * q) * .025 * w, s * .095, -.01)); an = V((x - .015, s * (.085 + .03 * (1 - w)) + shift * .25, z)); kn = ik(hip, an, .435, .425, V((1, s * .12, 0))); knees.append(kn)
        b.tube('cloth.leg', [hip, hip.lerp(kn, .5) + V((.012, 0, 0)), kn], [.095, .083, .064], 10, tint=.9)
        b.tube('leather', [kn.lerp(hip, .06), kn.lerp(an, .12), kn.lerp(an, .38) - V((.018, 0, 0)), kn.lerp(an, .75), an], [.071, .074, .072, .055, .052], 10, tint=.3)
        b.tube('leather', [kn.lerp(an, .1), kn.lerp(an, .2)], [.083, .08], 10, tint=.1)
        c, n = math.cos(pit), math.sin(pit); fw = V((c, s * .12, n)); upv = V((-n, 0, c)); o = an - upv * .045
        b.tube('leather', [o - fw * .075, o - fw * .03, o + fw * .06, o + fw * .14, o + fw * .19], [(.03, .036), (.052, .046), (.045, .047), (.034, .05), (.018, .03)], 9, tint=.5)
    # tunic: skirt follows the legs
    twist = Euler((0, 0, -tw)).to_matrix()
    b.tube('cloth.tunic', [P0 + V((-.0, 0, .1)), chest - V((.0, 0, .1)), chest + V((0, 0, .02)), chest + V((0, 0, .13)), neck], [(.115, .155), (.128, .17), (.135, .19), (.105, .17), (.065, .07)], 14, tint=.35)
    fx, bx = max(k.x for k in knees), min(k.x for k in knees); rings = []; n = 20; vs, pc, fs = [], [], []
    for j in range(6):
        v = j / 5
        for i in range(n):
            a = i / n * T; ca, sa = math.cos(a), math.sin(a); f = (fx + .1 if ca > 0 else -(bx - .11))
            rx = .125 + (max(.13, f * .97) - .125) * v; ry = .165 + .05 * v; fo = 1 + math.sin(a * 6 + .6) * .06 * v
            vs.append(P0 + V((ca * rx * fo, sa * ry * fo, .12 - v * .47 + math.sin(a * 5) * .008 * v))); pc.append((v * .5, a * .15, 0))
    for j in range(5):
        for i in range(n): p, q = j * n + i, j * n + (i + 1) % n; fs.append((p, p + n, q + n, q))
    b.raw('cloth.tunic', vs, fs, pc, .5)
    b.tube('leather', [P0 + V((0, 0, .075)), P0 + V((0, 0, .13))], [(.137, .178), (.136, .177)], 14, tint=0); b.box('steel', P0 + V((.14, 0, .1)), (.02, .055, .055))
    b.box('leather', P0 + V((.03, -.19, .02)), (.13, .06, .13)); b.beam('leather', chest + V((.12, .1, .13)), P0 + V((.1, -.13, .13)), .045, .02)
    # sword at the left hip
    h = P0 + V((.09, .2, .11)); e = V((-.6, .16 + math.sin(T * ph) * .05 * w, -.56 + math.cos(2 * T * ph) * .03 * w)).normalized()
    b.beam('leather', h, h + e * .82, .05, .022); b.box('steel', h + e * .8, (.06, .035, .06)); b.beam('steel', h - e * .02 + V((.06, 0, -.07)), h - e * .02 + V((-.06, 0, .07)), .03); b.tube('leather', [h - e * .03, h - e * .17], .018, 7); b.box('steel', h - e * .19, (.045, .045, .045))
    # arms: right swings, left holds the lantern out and only sways
    for s in (1, -1):
        sh = chest + twist @ V((0, s * .195, .1)); sw = math.cos(T * (ph + (.5 if s > 0 else 0) - .03)) * w
        if s > 0: hand = chest + V((.36 + sw * .035, .25, -.17 + abs(sw) * .012 * w)); el = ik(sh, hand, .28, .26, V((-.3, .5, -1)))
        else: hand = sh + V((.05 + sw * .26, -.06 - max(0, -sw) * .03, -.5 + abs(sw) * .05 + max(0, sw) * .07)); el = ik(sh, hand, .285, .27, V((-1, -.25, -.2)))
        b.tube('cloth.tunic', [sh + V((0, -s * .03, .02)), sh.lerp(el, .35), el], [.072, .066, .053], 9, tint=.45); b.tube('leather', [el.lerp(sh, .1), el.lerp(hand, .45), hand], [.054, .051, .037], 9, tint=.25)
        d = (hand - el).normalized(); b.tube('skin', [hand - d * .01, hand + d * .05, hand + d * .1], [.034, .041, .022], 7)
        if s > 0:
            sway = math.sin(2 * T * ph - .9) * .045 * w; p = hand + d * .05; L = p + V((-sway, .01, -.2))
            b.tube('iron', [p + V((0, 0, -.02)), L + V((0, 0, .09))], .007, 5); lamp2(b, L); lamp_at = root @ (L + V((.1, .02, -.01)))
    # head and hood
    hd = neck + V((.045, 0, .135 - math.cos(2 * T * ph) * .003 * w))
    b.tube('skin', [neck - V((0, 0, .04)), hd - V((.01, 0, .05))], .05, 8); b.tube('skin', [hd + V((.012, 0, -.11)), hd + V((.02, 0, -.06)), hd + V((.012, 0, .02)), hd + V((0, 0, .1))], [(.035, .035), (.072, .06), (.088, .072), (.05, .05)], 10)
    b.tube('skin', [hd + V((.1, 0, .012)), hd + V((.122, 0, -.028))], [.011, .018], 6); b.tube('bark', [hd + V((.05, 0, -.045)), hd + V((.055, 0, -.1)), hd + V((.045, 0, -.15))], [(.05, .058), (.052, .054), (.018, .02)], 9, tint=.6)
    rg = [(.115, .02, .118, .145), (.09, .018, .13, .158), (.02, .012, .138, .168), (-.07, 0, .128, .155), (-.135, -.025, .09, .115), (-.175, -.06, .035, .05)]; vs, pc, fs = [], [], []; n = 16
    for j, (x, z, ry, rz) in enumerate(rg):
        for i in range(n): a = i / n * T; peak = .02 * max(0, math.sin(a)) ** 6; vs.append(hd + V((x + (math.sin(a) * .03 if j < 2 else 0), math.cos(a) * ry, z + math.sin(a) * rz + peak))); pc.append((x, math.cos(a) * ry, math.sin(a) * rz))
    for j in range(len(rg) - 1):
        for i in range(n): p, q = j * n + i, j * n + (i + 1) % n; fs.append((p, q, q + n, p + n))
    fs.append(tuple(range(len(vs) - n, len(vs)))); b.raw('cloak', vs, fs, pc, .3)
    n = 22; vs, pc, fs = [], [], []
    for j, (z, rx, ry) in enumerate(((.03, .1, .105), (-.03, .135, .165), (-.1, .165, .232), (-.19, .19, .262), (-.245, .2, .272))):
        for i in range(n): a = i / n * T; f = 1 + math.sin(a * 5 + 1) * .035 * j / 2; vs.append(neck + twist @ V((math.cos(a) * rx * f - .012, math.sin(a) * ry * f, z + math.sin(a * 3) * .008 * j))); pc.append((z, a * .15, 0))
    for j in range(4):
        for i in range(n): p, q = j * n + i, j * n + (i + 1) % n; fs.append((p, p + n, q + n, q))
    b.raw('cloak', vs, fs, pc, .2)
    # cloak: hangs from the shoulders, lags behind, ripples travel down it
    nu, nv = 44, 16; vs, pc, fs = [], [], []
    for j in range(nv + 1):
        v = j / nv
        for i in range(nu + 1):
            u = i / nu * 2 - 1; a = math.pi + u * (1.72 - .2 * v); fold = math.sin(u * 13 + .7 + math.sin(v * 2) * .5) * .038 * v ** .8 + math.sin(u * 23 + 2) * .012 * v
            R = .185 + .2 * v ** .8 + fold; lag = v ** 1.7
            x = math.cos(a) * R * .92 - lag * (.17 * w + .02) - lag * math.sin(2 * T * ph - v * 2.4 + abs(u)) * .045 * w + lag * math.sin(t * 1.3 + u * 2) * .008
            y = math.sin(a) * R * (1.12 + .1 * v) + math.sin(T * ph - v * 1.8) * .055 * v * w
            z = -.1 - 1.2 * v + lag * .07 * w + (fbm2(u * 6, .3) * .05 + math.sin(2 * T * ph - 2 + u * 2) * .018 * w) * v ** 6
            vs.append(neck + V((x, y, z))); pc.append((v * 1.2, u * .6, 0))
    for j in range(nv):
        for i in range(nu): p = j * (nu + 1) + i; fs.append((p, p + 1, p + nu + 2, p + nu + 1))
    b.raw('cloak', vs, fs, pc, .1)
    for o in b.make('H_hero', bevel=0):
        k = o.data.materials[0].name
        if any(x in k for x in ('cloth', 'leather', 'skin', 'cloak', 'bark')): m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1
        if 'cloak' in k: m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .012
    l = light('H_lamp', 'POINT', lamp_at, 15 * (1 + math.sin(t * 9) * .05 + math.sin(t * 23) * .03), (1, .52, .2), .05)
    return l


def fbm2(x, y): return noise.fractal(V((x, y, 3)), 1, 2, 4)


def lamp2(b, p):
    x, y, z = p; b.box('lamp', p, (.045, .045, .075), wob=0)
    for sx in (-1, 1):
        for sy in (-1, 1): b.box('iron', (x + sx * .042, y + sy * .042, z), (.01, .01, .14), wob=0)
    b.box('iron', (x, y, z + .085), (.115, .115, .035), taper=.4); b.box('iron', (x, y, z - .075), (.11, .11, .02))
