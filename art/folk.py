"""Skeleton and ghoul, posed from numbers. Local axes +X forward, +Y left, Z up. Run after kit, yard, hero."""
T = math.tau
CLOTHS.update({'robe': ((.012, .015, .028), (.055, .068, .105)), 'mantle': ((.02, .014, .011), (.085, .058, .04)), 'trim': ((.07, .04, .014), (.3, .18, .06)),
               'hair': ((.12, .115, .11), (.42, .41, .39)), 'bone': ((.13, .095, .055), (.5, .42, .29)), 'rag': ((.02, .016, .013), (.085, .06, .045)),
               'flesh': ((.10, .075, .06), (.30, .25, .2)), 'gore': ((.03, .004, .003), (.14, .014, .01))})
SMOOTH = ('cloth', 'skin', 'leather', 'bark', 'cloak', 'robe', 'mantle', 'trim', 'hair', 'bone', 'rag', 'flesh', 'gore', 'glow', 'iron', 'dark')


def emis(name, col, power):
    m = bpy.data.materials.get('VM ' + name) or bpy.data.materials.new('VM ' + name); g = Nodes(m); e = g.n('Emission')
    e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = power; g.t.links.new(e.outputs[0], g.out.inputs[0]); return m


def ease(x): x = max(0, min(1, x)); return x * x * (3 - 2 * x)
def lerp(a, b, k): return a + (b - a) * k
def vlerp(a, b, k): return V(a).lerp(V(b), k)


def loft(b, mat, rings, tint=None, close=True):
    """rings: equally long lists of points."""
    n = len(rings[0]); vs = [p for r in rings for p in r]; pc = [(j * .09, i * .06, 0) for j in range(len(rings)) for i in range(n)]
    fs = [(j * n + i, j * n + (i + 1) % n, j * n + n + (i + 1) % n, j * n + n + i) for j in range(len(rings) - 1) for i in range(n if close else n - 1)]
    b.raw(mat, vs, fs, pc, tint)


def place(b, prefix, root, sub=('cloth', 'robe', 'mantle', 'skin', 'leather', 'cloak', 'bone', 'rag'), thick=('robe.skirt', 'mantle', 'rag', 'robe.sleeve'), flesh=()):
    """Turn pieces into objects that keep their own coordinates, then stand them in the scene."""
    wipe(prefix); out = b.make(prefix + 'fig', bevel=0, smooth=SMOOTH)
    for o in out:
        k = o.data.materials[0].name[3:]; o.matrix_world = root
        if k in flesh:
            m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .013; m.use_smooth_shade = True
            m = o.modifiers.new('c', 'SMOOTH'); m.iterations = 5; m.factor = .6
        elif k.split('.')[0] in sub: m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1
        if k in thick: m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .014
    return out


def stand(at, yaw): return Matrix.Translation(at) @ Euler((0, 0, yaw)).to_matrix().to_4x4()


# ---------------------------------------------------------------- skeleton
def skeleton(at=(0, 0, 0), yaw=0, ph=0, w=1, t=0, swing=0, dead=0, seed=1, prefix='S_', helm=True, shield=True):
    """dead 0..1 bursts it into separate falling bones; swing 0..1 one sword blow."""
    b = Build(seed); r = random.Random(seed * 7 + 1); hr = random.Random(seed); root = stand(at, yaw)

    def loose(c, big=.05):
        """Everything built after this hangs on one bone that can fly off."""
        c = V(c); v = V((-1.0 + r.uniform(-.8, .7), r.uniform(-.9, .9), r.uniform(.4, 1.9))); sp = [r.uniform(-7, 7) for _ in range(3)]
        if dead <= 0: b.m = Matrix(); return
        tt = dead * 1.1; g = 7.5; z = c.z + v.z * tt - g / 2 * tt * tt; land = (v.z + math.sqrt(v.z ** 2 + 2 * g * max(.01, c.z - big))) / g
        k = min(tt, land); sl = max(0, tt - land); sl = min(sl, .25); p = V((c.x + v.x * (k + sl * .4), c.y + v.y * (k + sl * .4), max(big, z) if tt < land else big + abs(math.sin(sl * 12)) * .05 * (1 - sl * 4)))
        b.m = Matrix.Translation(p) @ Euler([s * (k + sl * .5) for s in sp]).to_matrix().to_4x4() @ Matrix.Translation(-c)

    def bone(a, c, ra, tint=None):
        a, c = V(a), V(c); loose((a + c) / 2)
        b.tube('bone', [a, a.lerp(c, .07), a.lerp(c, .2), a.lerp(c, .5), a.lerp(c, .8), a.lerp(c, .93), c], [ra * k for k in (1.2, 1.75, 1.0, .8, 1.0, 1.7, 1.1)], 7, tint=hr.random() * .8 if tint is None else tint, rough=.05)
    lurch = math.sin(T * ph) * w; bob = -.03 * w - math.cos(2 * T * ph) * .02 * w; wind = math.sin(min(1, swing / .45) * math.pi / 2) if swing < .45 else 0; hit = 0 if swing < .45 else math.sin(min(1, (swing - .45) / .55) * math.pi)
    pel = V((0, lurch * .035, .90 + bob)); ln = .2 + .05 * w - .22 * wind + .3 * hit; up = V((math.sin(ln), lurch * .05, math.cos(ln))).normalized(); fw = V((math.cos(ln), 0, -math.sin(ln))); tw = lurch * .18 + .5 * wind - .6 * hit; lf = V((-math.sin(tw), math.cos(tw), 0)); chest = pel + up * .37; neck = pel + up * .56 + fw * .03
    for sd in (1, -1):
        q = ph + (0 if sd > 0 else .5); x, z, pit = foot(q); x *= w * .72; z = .07 + (z - .09) * w * (1 if sd > 0 else .45); pit *= w; hip = pel + V((0, sd * .1, -.02)); a = V((x + sd * .06 * (1 - w), sd * .13, max(.06, z))); k = ik(hip, a, .43, .42, V((1, sd * .25, 0)))
        bone(hip, k, .019); bone(k, a, .017); bone(k + V((-.01, sd * .025, 0)), a + V((-.01, sd * .02, 0)), .007); loose(a, .03); f = V((math.cos(pit), sd * .2, math.sin(pit)))
        for i in range(4): s_ = V((0, (i - 1.5) * .017, 0)); b.tube('bone', [a - f * .05 + V((0, 0, -.02)), a + f * .05 + s_ + V((0, 0, -.018)), a + f * .16 + s_ * 1.6 + V((0, 0, -.045))], [.016, .009, .006], 5, tint=.5)
    loose(pel)
    for sd in (1, -1):
        b.tube('bone', [pel + V((-.05, sd * .02, .05)), pel + V((-.02, sd * .1, .1)), pel + V((.05, sd * .12, .05)), pel + V((.04, sd * .06, -.05)), pel + V((.05, sd * .01, -.04))], [(.012, .03), (.012, .045), (.012, .03), .014, .012], 8, tint=.4)
    for i in range(13):    # rags from the belt
        a = i / 13 * T; q = pel + V((math.cos(a) * .115, math.sin(a) * .15, .05)); L = hr.uniform(.18, .5); sway = V((-.09 * w + .03 * math.sin(2 * T * ph + a), .02 * lurch, 0)); wd = V((-math.sin(a), math.cos(a), 0)) * .045
        loft(b, 'rag', [[q - wd, q + wd], [q - wd + V((math.cos(a) * .04, math.sin(a) * .04, -L * .5)) + sway * .4, q + wd + V((math.cos(a) * .04, math.sin(a) * .04, -L * .5)) + sway * .4], [q - wd * .3 + V((0, 0, -L)) + sway, q + wd * .6 + V((0, 0, -L * hr.uniform(.8, 1))) + sway]], hr.random(), close=False)
    b.tube('leather', [pel + V((0, 0, .03)), pel + V((0, 0, .075))], [(.118, .152), (.115, .15)], 12, tint=.8)
    loose(chest, .1); sp = [pel + up * (.05 + i * .052) + fw * (-.055 + .03 * math.sin(i * .45)) for i in range(11)]
    for i, p in enumerate(sp): b.tube('bone', [p - up * .017, p, p + up * .017], [.018, .026, .018], 7, tint=.5); b.beam('bone', p, p - fw * .05 - up * .012, .012, .02)
    for i in range(8):
        z = .10 - i * .042; c = chest + up * (z + .0); wd = [.075, .105, .125, .135, .138, .135, .125, .1][i]; dp = [.07, .09, .105, .115, .12, .115, .095, .05][i]
        for sd in (1, -1):
            if (seed * 3 + i * 5 + sd) % 11 == 0: continue
            pts = [c - fw * .055, c - fw * .07 + lf * sd * wd * .6, c + fw * .0 + lf * sd * wd - up * .02, c + fw * dp * .8 + lf * sd * wd * .75 - up * .055, c + fw * dp + lf * sd * (.02 if i < 6 else .07) - up * (.05 if i < 6 else .07)]; b.tube('bone', pts, [.008, .0095, .0095, .0085, .007], 6, tint=.3 + .4 * hr.random())
    b.tube('bone', [chest + fw * .085 + up * .08, chest + fw * .12 - up * .04, chest + fw * .115 - up * .2], [(.01, .024), (.009, .018), (.006, .01)], 7, tint=.4)
    shs = {}
    for sd in (1, -1):
        sh = chest + up * .115 + lf * sd * .185; shs[sd] = sh; b.tube('bone', [chest + fw * .08 + up * .1, chest + fw * .075 + up * .125 + lf * sd * .09, sh], [.01, .008, .011], 6, tint=.4)
        c = chest - fw * .075 + up * .06 + lf * sd * .1; b.raw('bone', [c + up * .06 + lf * sd * .055, c + up * .055 - lf * sd * .03, c - up * .1 - lf * sd * .0, c + up * .06 + lf * sd * .055 - fw * .012, c + up * .055 - lf * sd * .03 - fw * .012, c - up * .1 - fw * .012], [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], tint=.5)
    if seed % 2: b.box('iron', shs[-1] + V((0, 0, .04)), (.17, .16, .07), taper=.5, wob=.012)
    # sword arm (right) and shield or reaching arm (left)
    hd = chest + V((.30, -.24, -.12 + .03 * lurch)); hd = vlerp(hd, chest + V((-.12, -.28, .42)), wind); hd = vlerp(hd, chest + V((.52, .06, -.12)), hit) if swing >= .45 else hd
    if swing >= .45 and swing < .6: hd = vlerp(chest + V((-.12, -.28, .42)), hd, (swing - .45) / .15)
    el = ik(shs[-1], hd, .29, .26, V((-.5, -.6, -.6))); bone(shs[-1], el, .015); bone(el, hd, .0125); bone(el + V((0, 0, .02)), hd + V((0, .02, .01)), .008)
    loose(hd, .03); d = vlerp(V((.55, .1, .55)), V((-.75, .1, .65)), wind); d = vlerp(d, V((.8, .5, -.35)), hit) if swing >= .45 else d; d.normalize(); s_ = d.cross(V((0, 1, .2))).normalized()
    for i in range(4): p = hd + d * (.03 - i * .02); b.tube('bone', [p - s_ * .025, p + d.cross(s_) * .025, p + s_ * .02], .0085, 5, tint=.5)
    b.tube('leather', [hd - d * .09, hd + d * .06], .014, 6); b.beam('iron', hd + d * .07 - s_ * .09, hd + d * .07 + s_ * .09, .025)
    n_ = d.cross(s_); L = .78; pr = [(0, .031), (.25, .029), (.4, .022), (.5, .028), (.8, .023), (.93, .013), (1, 0)]; vs = []
    for k, wd in pr: p = hd + d * (.08 + k * L); vs += [p + s_ * wd, p + n_ * .006, p - s_ * wd * (.7 if .3 < k < .45 else 1), p - n_ * .006]
    b.raw('iron', vs, [(j * 4 + i, j * 4 + (i + 1) % 4, j * 4 + 4 + (i + 1) % 4, j * 4 + 4 + i) for j in range(len(pr) - 1) for i in range(4)], tint=.4)
    hl = chest + V((.33, .16, -.12 - .02 * lurch)) if shield else chest + V((.42, .1, .04 + .04 * math.sin(t * 2)))
    el = ik(shs[1], hl, .29, .26, V((-.4, .8, -.5))); bone(shs[1], el, .015); bone(el, hl, .0125); loose(hl, .04)
    if shield:
        c = hl + V((.05, .03, .0)); nn = V((.86, .5, .08)).normalized(); s1 = nn.cross(V((0, 0, 1))).normalized(); s2 = s1.cross(nn) * -1; mk = Matrix((s1, s2, nn)).transposed().to_4x4(); keep = b.m; b.m = keep @ Matrix.Translation(c) @ mk
        for i in range(6): x = -.21 + i * .083; h = math.sqrt(max(.01, .26 ** 2 - x * x)); q = .14 if i == 4 else 0; b.box('oak', (x, -q / 2 * hr.random(), 0), (.078, h * 2 - q, .022), wob=.006)
        for i in range(20): a = i / 20 * T; a2 = (i + 1) / 20 * T; (i not in (3, 4)) and b.beam('iron', (math.cos(a) * .262, math.sin(a) * .262, .004), (math.cos(a2) * .262, math.sin(a2) * .262, .004), .018, .04, wob=.002)
        b.tube('iron', [(0, 0, .0), (0, 0, .04), (0, 0, .06)], [.06, .05, .015], 10); b.m = keep
    else:
        for i in range(4): o = V((0, .03 - i * .02, 0)); b.tube('bone', [hl + o * .6, hl + o + V((.07, 0, .015)), hl + o * 1.3 + V((.13, 0, -.02 - i * .004))], [.009, .007, .004], 5, tint=.4)
    # skull
    loose(neck + up * .12, .09); b.tube('bone', [neck - up * .05, neck + up * .05], .02, 7); nod = .12 * math.sin(T * ph * 2 + 1) * w + .1; hm = Matrix.Translation(neck + up * .115 + fw * .03) @ Euler((.08 * lurch + .06 * seed % .2, nod, 0)).to_matrix().to_4x4(); H = lambda x, y, z: hm @ V((x, y, z))
    b.tube('bone', [H(-.095, 0, .035), H(-.07, 0, .035), H(-.01, 0, .035), H(.05, 0, .03), H(.08, 0, .025)], [(.03, .03), (.066, .062), (.086, .076), (.07, .067), (.04, .05)], 14, tint=.25)
    b.tube('bone', [H(.03, 0, -.005), H(.07, 0, -.02), H(.085, 0, -.055)], [(.04, .055), (.035, .05), (.018, .036)], 10, tint=.3)
    jaw = .012 + .02 * max(0, math.sin(t * 3 + seed)) + .05 * max(wind, hit)
    b.tube('bone', [H(-.005, .058, -.03), H(.03, .055, -.075 - jaw * .5), H(.085, .025, -.088 - jaw), H(.092, 0, -.088 - jaw), H(.085, -.025, -.088 - jaw), H(.03, -.055, -.075 - jaw * .5), H(-.005, -.058, -.03)], .012, 7, tint=.5)
    for i in range(7): y = (i - 3) * .0095; b.box('bone', H(.103 - abs(y) * .5, y, -.066), (.007, .008, .015), wob=.001, tint=.1); (i + seed) % 4 and b.box('bone', H(.099 - abs(y) * .5, y, -.075 - jaw), (.007, .008, .013), wob=.001, tint=.1)
    for y in (-.03, .03): b.tube('dark', [H(.05, y, .012), H(.093, y * 1.03, .012), H(.0985, y * 1.03, .012)], [.021, .021, .015], 10); b.tube('glow.eye', [H(.0985, y, .012), H(.102, y, .012)], [.0055, .003], 6)
    b.tube('dark', [H(.08, 0, -.022), H(.108, 0, -.024)], [.013, .009], 5)
    if helm:
        rings = [[H(math.cos(a) * rx - .008, math.sin(a) * ry, z + (.012 * math.sin(a * 5) if j == 0 else 0)) for a in (i / 18 * T for i in range(18))] for j, (z, rx, ry) in enumerate(((.042, .103, .093), (.075, .1, .09), (.115, .073, .068), (.14, .03, .03), (.165, .004, .004)))]; loft(b, 'iron', rings, .3)
        b.beam('iron', H(.095, 0, .07), H(.112, 0, -.015), .016, .008)
    b.m = Matrix(); place(b, prefix, root, sub=('leather', 'rag'), thick=('rag',))


# ---------------------------------------------------------------- ghoul
def ghoul(at=(0, 0, 0), yaw=0, ph=0, w=0, t=0, prefix='G_', feed=1, swing=0):
    """A long-armed corpse eater. feed 1 crouches over its meal, 0 stalks on two legs and knuckles."""
    b = Build(5); r = b.r; root = stand(at, yaw); F = 'flesh.body'; sh_ = math.sin(t * 7) * .012 * feed; lur = math.sin(T * ph) * w
    pel = V((-.18, lur * .03, lerp(.62, .36, feed) - .02 * w)); chest = pel + V((lerp(.38, .3, feed), 0, lerp(.34, .3, feed) + sh_)); neck = chest + V((.17, 0, .06 - .03 * feed)); hd = neck + V((.13, .02 * math.sin(t * 5), lerp(.03, -.09, feed) + sh_ * 2))
    b.tube(F, [pel - V((.06, 0, 0)), pel + V((.03, 0, .06)), pel.lerp(chest, .45) + V((-.04, 0, .06)), chest + V((-.02, 0, .03)), chest + V((.09, 0, .02)), neck], [(.05, .08), (.1, .115), (.085, .095), (.135, .16), (.1, .13), (.05, .055)], 14, tint=.4)
    for i in range(11): p = pel.lerp(chest, i / 10) + V((-.05 - .015 * math.sin(i * .3), 0, .15 + .035 * math.sin(i / 10 * math.pi))); b.tube(F, [p - V((.012, 0, .05)), p + V((-.012, 0, .012))], [.028, .009], 6)
    for sd in (1, -1):
        for i in range(5): c = chest + V((.03 - i * .055, 0, -.02)); b.tube(F, [c + V((-.05, sd * .05, .1)), c + V((-.01, sd * .15, .02)), c + V((.03, sd * .11, -.09))], .017, 6)
        q = ph + (0 if sd > 0 else .5); x, z, pit = foot(q); a = V((lerp(x * w * .8, .02, feed), sd * .2, .07 + (z - .09) * w)); hip = pel + V((0, sd * .09, 0)); k = ik(hip, a, .4, .4, V((1, sd * .8, .5)))
        b.tube(F, [hip, hip.lerp(k, .4), k, k.lerp(a, .35), a], [.075, .068, .046, .05, .028], 10); b.tube(F, [a + V((-.05, 0, -.03)), a + V((.08, sd * .02, -.035)), a + V((.17, sd * .04, -.05))], [.03, .036, .014], 8)
        s = chest + V((.05, sd * .17, .03)); hand = V((.62 + .02 * math.sin(t * 7 + sd), sd * .13, .12 + abs(math.sin(t * 7 + sd)) * .06)) if feed > .5 else V((.45 - x * w * .7, sd * .3, .16 + max(0, -lur * sd) * .12))
        if swing: q_ = max(0, min(1, swing * 1.0)); hand = vlerp(hand, V((.12, sd * .42, 1.12)), ease(q_ / .4)) if q_ < .4 else vlerp(V((.12, sd * .42, 1.12)), V((.82, -sd * .06, .5 + .12 * sd)), ease((q_ - .4) / .22)) if q_ < .62 else vlerp(V((.82, -sd * .06, .5 + .12 * sd)), hand, ease((q_ - .62) / .38))
        el = ik(s, hand, .4, .42, V((-.3, sd, .4)))
        b.tube(F, [s - V((.04, sd * .06, 0)), s, s.lerp(el, .4), el, el.lerp(hand, .3), hand], [.06, .066, .05, .037, .042, .025], 10)
        for i in range(4): o = V((0, (i - 1.5) * .026, 0)); p = hand + V((.03, 0, -.02)) + o; b.tube(F, [hand, p, p + V((.06, 0, .0)) + o * .5], [.022, .013, .01], 6); b.tube('dark', [p + V((.055, 0, 0)) + o * .5, p + V((.09, 0, -.022)) + o * .7, p + V((.11, 0, -.05)) + o * .7], [.01, .007, .001], 5)
    hm = Matrix.Translation(hd) @ Euler((0, lerp(.05, .55, feed), .1 * math.sin(t * 5))).to_matrix().to_4x4(); H = lambda x, y, z: hm @ V((x, y, z))
    b.tube(F, [neck - V((.04, 0, 0)), H(-.05, 0, -.01)], [.06, .055], 8); b.tube(F, [H(-.09, 0, .03), H(-.03, 0, .04), H(.04, 0, .03), H(.085, 0, .005)], [(.05, .05), (.08, .072), (.07, .066), (.035, .045)], 12); b.tube(F, [H(.02, 0, -.03), H(.08, 0, -.075), H(.115, 0, -.08)], [(.03, .05), (.022, .04), (.012, .02)], 8)
    for sd in (1, -1):
        b.tube(F, [H(-.02, sd * .06, .03), H(-.06, sd * .11, .05), H(-.1, sd * .13, .09)], [.022, .016, .003], 6); b.tube(F, [H(.06, sd * .015, .052), H(.075, sd * .05, .046)], .013, 6); b.tube('dark', [H(.07, sd * .031, .024), H(.09, sd * .031, .024)], [.015, .012], 8); b.tube('glow.eye', [H(.088, sd * .031, .024), H(.096, sd * .031, .024)], [.007, .003], 6)
    for i in range(8): y = (i - 3.5) * .009; b.tube('bone', [H(.108 - abs(y), y, -.022), H(.112 - abs(y), y, -.045)], [.005, .001], 4); b.tube('bone', [H(.11 - abs(y), y, -.07), H(.112 - abs(y), y, -.05)], [.005, .001], 4)
    for i in range(6): a = i / 6 * T; q = pel + V((math.cos(a) * .1, math.sin(a) * .125, .02)); wd = V((-math.sin(a), math.cos(a), 0)) * .06; loft(b, 'rag', [[q - wd, q + wd], [q - wd * .6 + V((math.cos(a) * .04, 0, -.2)), q + wd * .5 + V((math.cos(a) * .04, 0, -.24))]], .5, close=False)
    if feed > .5: b.tube('gore', [H(.1, 0, -.05), H(.13, .01, -.09)], [.028, .012], 7)
    place(b, prefix, root, flesh=(F,))


def folk_materials(eye=(1, .16, .03)):
    emis('glow.staff', (.6, .78, 1), 14); emis('glow.eye', eye, 9); emis('glow.fire', (1, .36, .07), 22)
    m = bpy.data.materials.get('VM flesh.body') or bpy.data.materials.new('VM flesh.body'); g = Nodes(m); p = g.n('TexCoord').outputs['Object']     # remeshing drops the grain, so use the body's own space
    a, f = g.noise(p, 9, 6, .65), g.noise(p, 45, 4); vein = g.ramp(g.math('ABSOLUTE', g.math('SUBTRACT', g.noise(p, 14, 3), .5)), .025, 0)
    col = g.mix(g.ramp(a, .35, .65), (.13, .085, .07), (.36, .31, .25)); col = g.mix(g.math('MULTIPLY', vein, .55), col, (.08, .05, .075)); col = g.mix(g.math('MULTIPLY', g.ramp(g.noise(p, 5, 4), .56, .66), .8), col, (.1, .014, .01))
    g.surface(col, g.math('ADD', .3, g.math('MULTIPLY', f, .35)), g.bump(g.math('ADD', f, a), .5, .012))
