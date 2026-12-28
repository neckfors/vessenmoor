"""The wizard: open coat over a wine-dark robe, raven feathers, peaked hood, claw staff. Run after folk."""
CLOTHS.update({'robe': ((.006, .009, .02), (.034, .05, .092)), 'robe.inner': ((.022, .006, .008), (.105, .022, .024)), 'stole': ((.05, .038, .024), (.2, .15, .095)), 'old': ((.085, .052, .038), (.29, .19, .135))})
SMOOTH = SMOOTH + ('old', 'stole', 'gilt', 'feather', 'flask')


def robe_materials():
    if bpy.data.materials.get('VM feather'): return
    emis('glow.rune', (.35, .62, 1), 3.2); emis('glow.gaze', (.6, .82, 1), 7)
    def new(name): m = bpy.data.materials.new('VM ' + name); return Nodes(m)
    for name in ('robe', 'robe.skirt', 'robe.sleeve', 'robe.hood', 'robe.inner', 'mantle', 'stole'):
        old = bpy.data.materials.get('VM ' + name)
        if old: old.name = 'was ' + name
        g = new(name); d, l = CLOTHS.get(name) or CLOTHS[name.split('.')[0]]; pc, tint = g.attr('pc'), g.attr('tint', 'Fac'); ob = g.n('TexCoord').outputs['Object']; pt = g.edges(); s = g.n('SeparateXYZ'); g.put(s.inputs[0], ob)
        big = g.ramp(g.noise(ob, 5, 6, .65), .32, .68); streak = g.noise(g.scale(ob, (26, 26, 2.2)), 1, 5, .7); weave = g.noise(g.scale(ob, (190, 190, 260)), 1, 2)
        col = g.mix(g.math('ADD', g.math('MULTIPLY', big, .55), g.math('MULTIPLY', streak, .45)), d, l); col = g.mix(g.math('MULTIPLY', tint, .35), col, d)
        col = g.mix(g.math('MULTIPLY', g.ramp(pt, .5, .40), .85), col, tuple(c * .35 for c in d)); col = g.mix(g.math('MULTIPLY', g.ramp(pt, .515, .6), .6), col, tuple(min(1, c * 2.3 + .02) for c in l))      # dark in the folds, worn on the ridges
        mud = g.math('MULTIPLY', g.ramp(g.math('ADD', s.outputs[2], g.math('MULTIPLY', g.noise(ob, 9, 5, .7), .3)), .46, .2), .85); col = g.mix(mud, col, (.055, .042, .029))
        g.surface(col, .88, g.bump(g.math('ADD', g.math('MULTIPLY', weave, .4), streak), .45, .006), Sheen_Weight=.25)
    g = new('gilt'); a = g.noise(g.n('TexCoord').outputs['Object'], 28, 5); g.surface(g.mix(g.ramp(a, .38, .66), (.42, .27, .1), (.06, .035, .018)), g.math('ADD', .28, g.math('MULTIPLY', a, .4)), g.bump(a, .3, .004), metal=.85)
    g = new('gilt.edge'); ob = g.n('TexCoord').outputs['Object']; v = g.n('TexVoronoi', feature='DISTANCE_TO_EDGE'); g.put(v.inputs['Vector'], ob); v.inputs['Scale'].default_value = 38; a = g.noise(ob, 14, 5); th = g.math('MULTIPLY', g.ramp(v.outputs[0], .05, .12), g.ramp(a, .66, .5))
    g.surface(g.mix(th, (.028, .017, .012), (.46, .3, .115)), .45, g.bump(th, .6, .006), metal=.55)
    g = new('feather'); pc = g.attr('pc'); a = g.noise(g.scale(pc, (30, 160, 1)), 1, 3); g.surface(g.mix(g.attr('tint', 'Fac'), g.mix(a, (.004, .005, .008), (.015, .018, .028)), g.mix(a, (.008, .008, .01), (.036, .037, .046))), .36, g.bump(a, .5, .004))
    g = new('flask'); g.surface((.02, .11, .07), .12, None, Specular_IOR_Level=.8)


def staff(b, foot_, top, tint=.2):
    """Two roots wound round each other, bound in iron, that claw a pale stone. Returns the stone's place."""
    a, z = V(foot_), V(top); d = (z - a).normalized(); side = d.cross(V((0, 1, 0))).normalized(); o = d.cross(side); r = random.Random(4); n = 30; L = (z - a).length; at = lambda k, w=0, q=0: a + d * L * k + side * (math.sin(k * 11) * .014 + math.cos(q) * w) + o * (math.sin(k * 8 + 1) * .013 + math.sin(q) * w)
    b.tube('bark', [at(i / n) for i in range(n + 1)], [.0165 + .009 * (i / n) + (.007 if i in (9, 17, 25) else 0) for i in range(n + 1)], 9, tint=tint, rough=.1)
    b.tube('bark', [at(.42 + .6 * i / 40, .023 + .004 * i / 40, i / 40 * 17) for i in range(41)], [.004 + .009 * (i / 40) for i in range(41)], 6, tint=.7, rough=.1)
    b.tube('iron', [a - d * .005, a + d * .05, a + d * .11], [.012, .024, .021], 8)
    for k in (.52, .74, .93): b.tube('gilt', [at(k), at(k + .012)], .035, 10, tint=.2)
    for i in range(9): b.tube('leather', [at(.6 + i * .013), at(.6 + i * .013 + .01)], .0335, 9, tint=.1 + .05 * (i % 3))
    g = z + d * .15
    for i in range(6):
        k = i / 6 * T + .3; q = side * math.cos(k) + o * math.sin(k); q2 = side * math.cos(k + .5) + o * math.sin(k + .5); tall = (.36, .25, .3, .24, .33, .26)[i]
        b.tube('bark', [z - d * .06 + q * .014, z + d * .02 + q * .055, z + d * .1 + q * .095, z + d * .19 + q2 * .088, z + d * (tall - .05) + q2 * .05, z + d * tall + q2 * (.02 if i % 2 else .06)], [.021, .02, .017, .013, .009, .002], 7, tint=tint, rough=.1)
    vs = [g + d * .1, g - d * .085] + [g + (side * math.cos(k * T / 6) + o * math.sin(k * T / 6)) * .048 + d * r.uniform(-.02, .025) for k in range(6)]
    b.raw('glow.staff', vs, [(0, 2 + k, 2 + (k + 1) % 6) for k in range(6)] + [(1, 2 + (k + 1) % 6, 2 + k) for k in range(6)])
    for i in range(3):   # things tied under the claw
        k = i * 2.1 + .5; q = side * math.cos(k) + o * math.sin(k); p = z - d * .03 + q * .035; h = .09 + .035 * i; b.tube('leather', [p, p + q * .012 - V((0, 0, h))], .003, 4)
        e = p + q * .012 - V((0, 0, h))
        if i == 1: b.tube('bone', [e, e - V((0, 0, .02)), e - V((0, 0, .05))], [.012, .018, .008], 7, tint=.2)
        else: b.tube('feather', [e, e - V((0, 0, .04)), e - V((0, 0, .11))], [(.003, .003), (.016, .004), (.002, .001)], 5, tint=.6)
    return g


def wizard(at=(0, 0, 0), yaw=0, s=1, ph=0, w=0, t=0, cast=0, look=0, lum=60, hand_fire=0):
    """s 0 sitting .. 1 standing (feet stay put), ph/w walk, cast 0..1 raise and thrust, look turns the head."""
    root = stand(at, yaw); b = Build(11); robe_materials(); r = b.r; e = ease(s); br = math.sin(t * 1.7) * .006
    bob = (-math.cos(2 * T * (ph - .04)) * .018 - .02) * w
    pel = V((-.44 * (1 - e) ** .9, math.sin(T * ph) * .02 * w, lerp(.47, .95, e) + bob)); ln = lerp(.40, .06, e) + .62 * math.sin(math.pi * max(0, min(1, s * 1.15))) ** 2 * (1 - e * .3) * (s < .87) + .04 * w - .1 * math.sin(cast * math.pi)
    up = V((math.sin(ln), 0, math.cos(ln))); fw = V((math.cos(ln), 0, -math.sin(ln))); chest = pel + up * (.40 + br); neck = pel + up * (.595 + br) + fw * lerp(.07, .025, e)
    kn, an = [], []
    for sd in (1, -1):
        q = ph + (0 if sd > 0 else .5); x, z, pit = foot(q); x *= w * .8; z = .09 + (z - .09) * w; pit *= w
        a = V((x + (.05 if sd > 0 else -.03) * (1 - w), sd * lerp(.15, .1, e), z)); hip = pel + V((0, sd * .1, 0)); k = ik(hip, a, .45, .45, V((1, sd * .25 * (1 - e), .2 * (1 - e)))); kn.append(k); an.append(a)
        c, n = math.cos(pit), math.sin(pit); f = V((c, sd * .15, n)); uv = V((-n, 0, c)); o = a - uv * .045
        b.tube('leather', [a + V((0, 0, .16)), a, ], [.055, .05], 9, tint=.6); b.tube('leather', [o - f * .08, o - f * .03, o + f * .06, o + f * .14, o + f * .2], [(.03, .036), (.055, .048), (.047, .05), (.034, .05), (.014, .024)], 9, tint=.6)
    # robe: one surface that runs over hips, lap and shins, so it works both sitting and standing
    K = (kn[0] + kn[1]) / 2 + V((lerp(.02, .0, e), 0, lerp(.015, -.02, e))); A = (an[0] + an[1]) / 2; hem = V((A.x + lerp(-.02, -.05, e) - .05 * w, 0, .035)); top = pel + up * .13
    path = [top, pel + up * .0, vlerp(pel, K, .35), vlerp(pel, K, .7), K, vlerp(K, hem, .22), vlerp(K, hem, .45), vlerp(K, hem, .7), vlerp(K, hem, .88), hem]
    path = [path[0], path[1]] + [(path[i - 1] + path[i] * 2 + path[i + 1]) / 4 for i in range(2, 9)] + [path[9]]
    sx = abs(kn[0].x - kn[1].x) / 2; fx = abs(an[0].x - an[1].x) / 2
    rx = [.13, .15, lerp(.12, .165, e), lerp(.11, .175, e), lerp(.105, .175, e) + sx, .16 + sx, .18 + lerp(sx, fx, .5), .205 + fx * .8, .225 + fx * .9, .24 + fx]
    ry = [.165, .19, .215, .235, lerp(.27, .22, e), lerp(.27, .235, e), .255, .275, .29, .305]
    def fall(ks, angles, grow, folds, deep, lift_=0, lag=1):
        """Cloth hung on the path: rings of points at the given angles, folds sharper and deeper towards the hem."""
        out = []
        for u in ks:
            j = min(8, int(u)); k = u - j; p = path[j].lerp(path[j + 1], k); d = (path[min(j + 1, 9)] - path[max(j - 1, 0)]).normalized().lerp((path[min(j + 2, 9)] - path[j]).normalized(), k).normalized(); v = u / 9
            yy = V((0, 1, 0)); xx = yy.cross(d).normalized() * -1; rX, rY = lerp(rx[j], rx[j + 1], k), lerp(ry[j], ry[j + 1], k); ring = []
            for a in angles:
                c = 1 - abs(math.sin(a * folds / 2 + .6 * math.sin(a * 3 + 1) + v * .7)) ** .75; f = 1 + ((c - .45) * deep + math.sin(a * 5 - v * 2) * .035) * (.12 + .88 * v)
                q = p + xx * math.cos(a) * (rX * f + grow * (.4 + v)) + yy * math.sin(a) * (rY * f + grow * (.4 + v))
                q.x -= v ** 2 * w * lag * (.06 + .04 * math.sin(2 * T * ph - v * 2 + a)) * (math.cos(a) < .2); q.y += math.sin(T * ph - v * 2) * .03 * v * w; q.x += math.sin(t * 1.1 + a * 2) * .005 * v
                q.z = max(q.z, .012 + lift_ + .012 * math.sin(a * 9 + 1)); ring.append(q)
            out.append(ring)
        return out
    full = [i / 110 * T for i in range(110)]
    inner = fall([i * .75 for i in range(13)], full, 0, 15, .30); loft(b, 'robe.inner', inner, .1)
    loft(b, 'gilt', [[q + (q - path[8]).normalized() * .007 for q in r_] for r_ in fall([8.2, 8.5], full, 0, 15, .20)], .4)
    # the coat hangs open in front; its hem is torn and heavier behind
    def coat(u, m=96):
        gap = lerp(.42, .62, u / 9); return [gap + i / (m - 1) * (T - 2 * gap) for i in range(m)]
    ks = [i * .7 for i in range(13)]; C = [fall([u], coat(u), .034, 11, .42, .012, 1.5)[0] for u in ks]
    for i, q in enumerate(C[-1]): h = abs(math.sin(i * 2.1) * math.sin(i * .73)) ** 2 * .09; C[-1][i] = q.lerp(C[-2][i], min(.95, h * 6))
    C.insert(0, [q.lerp(top + up * .05, .3) + up * .035 for q in C[0]])
    loft(b, 'robe.skirt', C, .3, close=False)
    band = [fall([u], coat(u), .042, 11, .42, .014, 1.5)[0] for u in ks]
    for q0, st in ((0, 1), (95, -1)):
        ed = [[r_[q0] + (r_[q0] - r_[q0 + st]).normalized() * .006, r_[q0 + st], r_[q0 + st * 2], r_[q0 + st * 3]] for r_ in band[:-1]]; loft(b, 'gilt.edge', ed, .2, close=False)
    b.tube('robe', [pel + up * .08, pel + up * .24, chest, chest + up * .11, neck], [(.135, .172), (.13, .172), (.135, .195), (.11, .18), (.06, .068)], 18, tint=.35)
    # open front panel, sash, book, pouches
    for dx in (0,): b.tube('leather', [pel + up * .075, pel + up * .15], [(.166, .203), (.158, .195)], 24, tint=.1)
    bk = pel + up * .112 + fw * .168
    b.tube('gilt', [bk + V((0, math.cos(k / 14 * T) * .042, 0)) + up * math.sin(k / 14 * T) * .034 for k in range(15)], .0065, 6, tint=.1); b.tube('iron', [bk - V((0, .03, 0)), bk + V((0, .035, 0))], .005, 5)
    for sd in (1, -1):
        L_ = 5.6 if sd > 0 else 4.7; us = [.9 + (L_ - .9) * i / 12 for i in range(13)]; sway = math.sin(t * 1.3 + sd) * .01 + math.sin(2 * T * ph + sd) * .02 * w; rows = []
        for i, u in enumerate(us):
            cen = sd * lerp(.2, .17, u / 6); P = fall([u], [cen - .13, cen - .11, cen - .05, cen + .05, cen + .11, cen + .13], .05, 15, .05)[0]; rows.append([q + V((0, sway * i / 12, 0)) for q in P])
        head = bk - up * .02 + V((0, sd * .028, 0)); rows = [[head + V((0, y, 0)) for y in (-.024, -.02, -.01, .01, .02, .024)]] + rows
        loft(b, 'stole', [r_[1:5] for r_ in rows], .15, close=False)
        for c_ in (0, 4): loft(b, 'gilt.edge', [[q + fw * .004 for q in r_[c_:c_ + 2]] for r_ in rows], .1, close=False)
        for k in range(5):   # signs burnt into the band
            r0, r1 = rows[3 + k * 2], rows[4 + k * 2]; G = lambda x, y: r0[1].lerp(r0[4], x).lerp(r1[1].lerp(r1[4], x), y) + fw * .02; rr = random.Random(k * 7 + sd)
            for seg in ([(.5, .05), (.5, .95)], [(.5, .1), (rr.choice((.15, .85)), .4)], [(rr.choice((.15, .85)), .55), (.5, .9)]): b.tube('glow.rune', [G(*seg[0]), G(*seg[1])], .0052, 4)
        for y in (.0, .33, .66, 1): q = rows[-1][1].lerp(rows[-1][4], y); b.tube('gilt', [q, q - V((0, 0, .03)), q - V((0, 0, .075))], [.004, .0075, .003], 5, tint=.2)
    # flasks and a key ring on the other hip
    for k, (x, y) in enumerate(((.115, -.155), (.06, -.2))): q = pel + V((x, y, .06)); b.tube('flask', [q - V((0, 0, .1)), q - V((0, 0, .085)), q - V((0, 0, .055)), q - V((0, 0, .03)), q], [.012, .027, .028, .011, .012], 10); b.tube('bark', [q, q + V((0, 0, .018))], .011, 7)
    p = pel + V((.05, .2, .02)); b.box('leather', p, (.15, .05, .19), (0, .1, .15), tint=.0); b.box('hair', p + V((.004, .0, 0)), (.146, .036, .176), (0, .1, .15), tint=.6); b.box('trim', p + V((.0, .028, 0)), (.03, .008, .19), (0, .1, .15))
    b.tube('leather', [pel + V((.08, -.19, .06)), pel + V((.09, -.21, -.0)), pel + V((.09, -.2, -.05))], [.02, .05, .035], 8, tint=.7); clasp = p
    # arms
    wy = -.40; walk_ = math.cos(T * ph) * w
    sit_h = V((.10, wy, .98)); st_h = V((.27 + walk_ * .1, wy, 1.12)); hr = vlerp(sit_h, st_h, e); lift = math.sin(min(1, cast * 1.6) * math.pi / 2) if cast < .62 else max(0, 1 - (cast - .62) / .38); hr += V((.12, .06, .16)) * lift
    sit_l = kn[0] + V((-.03, -.02, .09)); st_l = V((.1 - walk_ * .16, .3, .93 + bob)); hl = vlerp(sit_l, st_l, e)
    warm = math.sin(max(0, 1 - s * 2) * math.pi / 2) * (.5 + .5 * math.sin(t * .8)); hl += V((.12, -.05, .1)) * warm * .6
    th = math.sin(max(0, min(1, (cast - .12) / .5)) * math.pi / 2) if cast < .62 else max(0, 1 - (cast - .62) / .38) ** 1.5
    pre = math.sin(min(1, cast / .4) * math.pi) if cast < .4 else 0; hl = vlerp(hl, V((.62 if cast > .3 else .15, .1, 1.36)), th) + V((-.25, .12, .1)) * pre
    for sd, hand in ((1, hl), (-1, hr)):
        sh = chest + up * .07 + V((0, sd * .19, 0)); el = ik(sh, hand, .29, .28, V((-.4, sd * .6, -.9))); d = (hand - el).normalized()
        b.tube('robe', [sh + V((0, -sd * .05, .02)), sh.lerp(el, .4), el], [.082, .082, .078], 12, tint=.45)
        sl = []; m = 40; yy = V((0, 0, 1)); xx = d.cross(yy).normalized(); yy = xx.cross(d)
        for j, (k, ra) in enumerate(((-.1, .072), (.15, .082), (.4, .097), (.62, .115), (.8, .132), (.97, .146))):
            c = el.lerp(hand, k); sag = max(0, k) ** 1.4 * .2
            sl.append([c + xx * math.cos(a) * ra * (1 + .09 * (1 - abs(math.sin(a * 4 + k))) * k) + yy * math.sin(a) * ra - V((0, 0, sag * max(0, -(yy * math.sin(a)).z + .15))) for a in (i / m * T for i in range(m))])
        loft(b, 'robe.sleeve', sl, .5); loft(b, 'gilt', [[vlerp(sl[4][i], sl[5][i], .5) + (sl[5][i] - hand).normalized() * .006 for i in range(m)], [q + (q - hand).normalized() * .009 for q in sl[5]]], .3)
        b.tube('old', [el.lerp(hand, .6), hand], [.034, .027], 8, tint=.5); [b.tube('leather', [el.lerp(hand, k), el.lerp(hand, k + .05)], .036, 8, tint=.3) for k in (.72, .79, .86)]; sidev = d.cross(V((0, 0, 1))).normalized()
        b.tube('old', [hand - d * .01, hand + d * .05, hand + d * .085], [(.024, .034), (.03, .043), (.022, .04)], 8, tint=.4)
        if sd < 0:
            grip = hand + d * .05
            for i in range(4): b.tube('old', [grip + V((.02, .03, .03 - i * .021)), grip + V((.045, .0, .03 - i * .021)), grip + V((.02, -.033, .03 - i * .021))], .0105, 6, tint=.3)
        else:
            for i in range(4): o = sidev * (.03 - i * .02); c = .35 * (1 - th); q = hand + d * .08 + o; b.tube('old', [q, q + d * .04 - V((0, 0, .012 + .02 * c)), q + d * (.075 - .03 * c) - V((0, 0, .012 + .06 * c))], [.011, .0095, .006], 6, tint=.3)
            b.tube('old', [hand + d * .02 - sidev * .035, hand + d * .055 - sidev * .065 + V((0, 0, .01))], [.013, .008], 6, tint=.3); palm = hand + d * .13 + V((0, 0, .05))
    # staff in the right hand
    g = V((hr.x + .05 + .03 * (1 - e), hr.y + .02, hr.z)); base = V((g.x - .03 + .12 * lift * 0, g.y - .02, max(.01, (g.z - 1.12) * .9 + max(0, math.sin(T * ph)) * .06 * w)))
    tip = g + (g - base).normalized() * lerp(.62, .62, e); stone = staff(b, base, tip)
    if hand_fire > 0: b.tube('glow.fire', [palm - V((0, 0, .05)) * hand_fire, palm, palm + V((0, 0, .07)) * hand_fire], [.02 * hand_fire, .05 * hand_fire, .008], 10)
    # mantle: heavy shoulder cape with torn edge
    rings = []; n = 56
    for j, (z, rx_, ry_) in enumerate(((.035, .092, .1), (-.015, .13, .155), (-.075, .168, .225), (-.16, .2, .278), (-.25, .222, .305), (-.33, .238, .318))):
        ring = []
        for i in range(n):
            a = i / n * T; f = 1 + (math.sin(a * 8 + 1) * .03 + math.sin(a * 13) * .018) * j / 3; tear = (fbm2(math.cos(a) * 3, math.sin(a) * 3) * .09 + (.05 if j == 5 and i % 4 == 0 else 0)) * (j == 5)
            ring.append(neck + fw * (math.cos(a) * rx_ * f - .015) + V((0, math.sin(a) * ry_ * f, 0)) + up * (z + tear - .05 * max(0, -math.cos(a)) * j / 5) + V((math.sin(t * 1.2 + a * 2) * .004 * j / 5, 0, 0)))
        rings.append(ring)
    loft(b, 'mantle', rings, .2); cape = rings
    fr = random.Random(5)
    for row, (z0, num, ln_, wd) in enumerate(((2.9, 30, .20, .030), (2.1, 27, .18, .029), (1.35, 23, .15, .027), (.6, 19, .12, .024))):
        for i in range(num):
            a = (i + (row % 2) * .5 + fr.uniform(-.25, .25)) / num * T; f_ = lambda u, a_=a: (lambda x, z: cape[int(z)][int(x) % n].lerp(cape[int(z)][(int(x) + 1) % n], x % 1).lerp(cape[int(z) + 1][int(x) % n].lerp(cape[int(z) + 1][(int(x) + 1) % n], x % 1), z % 1))((a_ % T) / T * n, min(4.99, max(0, u)))
            p0 = f_(z0); dn = (f_(z0 + .8) - p0).normalized(); out = (p0 - (neck - up * .2)); out = (out - dn * out.dot(dn)).normalized(); sdv = dn.cross(out); L = ln_ * fr.uniform(.8, 1.25); wd_ = wd * fr.uniform(.85, 1.15); cu = fr.uniform(.05, .32); tw = fr.uniform(-.3, .3); vs, pc_ = [], []
            for k, (l, wi) in enumerate(((0, .35), (.25, .85), (.55, 1), (.82, .72), (1, .06))):
                c = p0 + dn * L * l + out * (.012 + cu * L * l * l + .004 * (4 - row)) + sdv * tw * L * l * l
                vs += [c - sdv * wd_ * wi - out * .006, c + out * .004, c + sdv * wd_ * wi - out * .006]; pc_ += [(l * L, -wd_ * wi, 0), (l * L, 0, 0), (l * L, wd_ * wi, 0)]
            b.raw('feather', vs, [(k * 3 + h, k * 3 + h + 1, k * 3 + h + 4, k * 3 + h + 3) for k in range(4) for h in (0, 1)], pc_, fr.random())
    ch = [neck + fw * (.13 + .155 * math.cos(a) ** 2) + V((0, math.sin(a) * .15, 0)) - up * (.02 + .27 * math.cos(a) ** 3) for a in (-1.2 + i * .2 for i in range(13))]
    b.tube('gilt', ch, .0065, 5, tint=.2)
    for sd in (1, -1): q = ch[0 if sd < 0 else 12]; b.tube('gilt', [q - fw * .008, q + fw * .016, q + fw * .024], [.03, .027, .01], 10, tint=.1); b.tube('glow.rune', [q + fw * .022, q + fw * .03], [.009, .004], 6)
    q = ch[6] - up * .03; b.tube('bone', [q + up * .032, q + up * .01 + fw * .012, q - up * .02 + fw * .012, q - up * .045], [.015, .027, .02, .009], 9, tint=.1)
    for y in (-.011, .011): b.tube('dark', [q + V((0, y, 0)) + fw * .032 + up * .004, q + V((0, y, 0)) + fw * .04 + up * .004], .007, 6)
    # head, beard, hood
    nod = lerp(.32, .02, ease(s * 1.4)) - .05 * math.sin(t * .6) * (1 - e) + .1 * lift * 0; hm = Matrix.Translation(neck + fw * .045 + up * .115) @ Euler((0, nod, look)).to_matrix().to_4x4(); H = lambda x, y, z: hm @ V((x, y, z))
    b.tube('old', [neck - up * .04, H(-.01, 0, -.05)], .05, 8, tint=.4)
    b.tube('old', [H(.012, 0, -.115), H(.022, 0, -.075), H(.016, 0, -.02), H(.012, 0, .03), H(.0, 0, .1)], [(.03, .03), (.066, .052), (.078, .066), (.086, .07), (.04, .045)], 14, tint=.45)
    b.tube('old', [H(.094, 0, .03), H(.112, 0, -.004), H(.122, 0, -.03), H(.1, 0, -.042)], [(.008, .008), (.011, .011), (.015, .018), (.008, .014)], 8, tint=.3)
    for y in (-.032, .032):
        b.tube('dark', [H(.082, y - .013, .017), H(.0875, y, .018), H(.082, y + .013, .016)], [.005, .0115, .005], 6); b.tube('glow.gaze', [H(.092, y, .018), H(.0975, y, .018)], [.0045, .003], 6)
        for k in range(9): b.tube('hair', [H(.094, y * (.35 + k * .15), .034 + k * .0012 - .012 * (k < 2)), H(.106, y * (.45 + k * .16), .041 + r.uniform(-.004, .004)), H(.094, y * (.75 + k * .17), .036 - k * .001)], [.004, .0048, .001], 4, tint=r.random() * .6, cap=False)
        b.tube('old', [H(.078, y * 1.3, -.02), H(.088, y * 1.1, -.026), H(.075, y * 1.5, -.04)], [.01, .016, .008], 6, tint=.4)
    for i in range(300):
        a = r.uniform(-1.35, 1.35); q = r.random(); st = H(.028 + math.cos(a) * .062, math.sin(a) * .062, -.05 - q * .055); L = r.uniform(.2, .43) * (1 - abs(a) * .42); sw = math.sin(t * 1.1 + a) * .006
        m1 = H(.085 + math.cos(a) * .1, math.sin(a) * .082, -.1 - L * .38); m2 = H(.2 + math.cos(a) * .045 + sw, math.sin(a) * .034 + r.uniform(-.012, .012), -.1 - L); m2.z -= .01
        b.tube('hair', [st, m1, m2], [.0055, .0065, .001], 4, tint=r.random() * .8, cap=False)
    b.tube('gilt', [H(.232, 0, -.37), H(.225, 0, -.342)], .027, 10, tint=.2)
    for sd in (1, -1):
        for i in range(16): b.tube('hair', [H(.1, sd * .006, -.047 - i * .0009), H(.103, sd * (.03 + i * .001), -.06 - i * .003), H(.085, sd * (.055 + i * .0015), -.11 - i * .006)], [.004, .0055, .001], 4, tint=r.random() * .6, cap=False)
    rg = [(.112, .0, .098, .142), (.15, .004, .112, .16), (.13, .004, .124, .168), (.05, .004, .138, .176), (-.045, .0, .134, .17), (-.125, -.012, .108, .142), (-.19, -.045, .072, .1), (-.24, -.1, .042, .062), (-.268, -.165, .022, .032), (-.275, -.215, .006, .008)]; n = 44
    rings = [[H(x + (math.sin(a) * .05 if j < 3 else 0), math.cos(a) * ry_ * (1 + .035 * math.sin(a * 7 + j * .5) * min(1, j / 3)), z + math.sin(a) * rz + .035 * max(0, math.sin(a)) ** 6 * (j < 5)) for a in (i / n * T for i in range(n))] for j, (x, z, ry_, rz) in enumerate(rg)]
    loft(b, 'robe.hood', rings, .25); loft(b, 'gilt.edge', [[vlerp(rings[1][i], rings[2][i], k) + (rings[1][i] - H(.12, 0, 0)).normalized() * .009 for i in range(n)] for k in (-.1, .5, 1.15)], .3)
    place(b, 'W_', root, sub=('robe', 'mantle', 'old', 'leather', 'stole', 'bone'), thick=('robe.skirt', 'robe.hood', 'mantle', 'robe.sleeve', 'stole', 'gilt', 'gilt.edge'))
    wipe('WL_'); light('WL_staff', 'POINT', root @ (stone + V((.13, 0, .04))), lum * (1 + math.sin(t * 5) * .03), (.62, .78, 1), .09)
    if hand_fire > 0: light('WL_hand', 'POINT', root @ (palm + V((.05, 0, .06))), 55 * hand_fire, (1, .42, .12), .06)
    return root @ palm, root @ stone
