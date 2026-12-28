"""The campfire where you choose who goes down, and the carved title. Run after kit, yard, hero, fire, folk, film."""
FIRE, SEAT, STEP = V((.25, 0, 0)), V((-1.35, .75, 0)), V((-1.2, -1.15, 0))


def rise(x, y): return fbm(x, y, .3, 2) * .16 * min(1, max(0, math.hypot(x, y) - 2) / 3) + fbm(x, y, 1.9, 4) * .03


def card(name, y, z0, z1, col, power, seed):
    """Upright veil of mist."""
    me = bpy.data.meshes.new(name); me.from_pydata([(-30, y, z0), (30, y, z0), (30, y, z1), (-30, y, z1)], [], [(0, 1, 2, 3)]); m = bpy.data.materials.get('VM ' + name) or bpy.data.materials.new('VM ' + name); g = Nodes(m)
    s = g.n('SeparateXYZ'); g.put(s.inputs[0], g.pos()); h = g.math('MULTIPLY', g.ramp(s.outputs[2], z1, z0 + (z1 - z0) * .25), g.ramp(s.outputs[2], z0, z0 + .3)); n = g.ramp(g.noise(g.scale(g.pos(), (.22, 1, .5)), 1 + seed * .07, 5), .3, .72)
    e = g.n('Emission'); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = power; t = g.n('BsdfTransparent'); x = g.n('MixShader'); g.put(x.inputs[0], g.math('MULTIPLY', h, n)); g.t.links.new(t.outputs[0], x.inputs[1]); g.t.links.new(e.outputs[0], x.inputs[2]); g.t.links.new(x.outputs[0], g.out.inputs[0])
    me.materials.append(m); o = bpy.data.objects.new(name, me); scene().collection.objects.link(o); o.visible_shadow = False; o.visible_diffuse = o.visible_glossy = False


def crack(a, q, R, seed, deep):
    """Bark splits into long plates: deep where two plates meet, lifted a little at their rims."""
    k = noise.noise(V((math.cos(a) * 2, math.sin(a) * 2, q * 3 + seed))) * .35; d = noise.voronoi(V((math.cos(a) * 1.9 + k, math.sin(a) * 1.9 + k, q * .42 / max(.1, R) ** .6 + seed)))[0]; e = d[1] - d[0]
    return deep * (.75 * max(0, 1 - e / .16) ** 1.5 - .16 * max(0, 1 - abs(e - .22) / .1))


def barky(b, pts, rads, n=72, mat='bark', deep=.16, fine=.035):
    """A trunk or log with furrowed bark in the mesh itself."""
    pts = [V(p) for p in pts]; cum = [0]
    for i in range(1, len(pts)): cum.append(cum[-1] + (pts[i] - pts[i - 1]).length)
    L = cum[-1]; m = max(12, int(L / fine)); seed = b.r.uniform(0, 99); vs, pc = [], []; ref = None
    for j in range(m + 1):
        q = L * j / m; i = max(k for k in range(len(pts) - 1) if cum[k] <= q + 1e-6); k = (q - cum[i]) / (cum[i + 1] - cum[i]); c = pts[i].lerp(pts[i + 1], k); R = rads[i] + (rads[i + 1] - rads[i]) * k
        d = (pts[min(i + 2, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); ref = d.orthogonal() if ref is None else (ref - d * ref.dot(d)); ref.normalize(); w = d.cross(ref)
        for a_ in range(n):
            a = a_ / n * T; h = 1 - abs(noise.noise(V((math.cos(a) * 3.4, math.sin(a) * 3.4, q * 1.5 / max(.12, R) * .16 + seed)))) * 2.4; h2 = noise.noise(V((math.cos(a) * 9, math.sin(a) * 9, q * 5 + seed))); f = R * (1 + deep * (-max(0, h) ** 2.2 + .5) + deep * .35 * h2 - crack(a, q, R, seed, deep)); o = (ref * math.cos(a) + w * math.sin(a)) * f; vs.append(c + o); pc.append((a * .3, q, 0))
    b.raw(mat, vs, [(j * n + i, j * n + (i + 1) % n, j * n + n + (i + 1) % n, j * n + n + i) for j in range(m) for i in range(n)], pc)


def tree(b, x, y, h, R, seed):
    r = random.Random(seed)
    def limb(p, d, L, rad, deep):
        n = 5; pts = [p]; q = p; e = d
        for i in range(n): e = (e + V((r.gauss(0, .16), r.gauss(0, .16), r.gauss(.03, .1)))).normalized(); q = q + e * L / n; pts.append(q)
        rr = [rad * (1 - .75 * i / n) for i in range(n + 1)]; barky(b, pts, rr, 60, deep=.3, fine=.07) if deep == 0 and y < 8 else b.tube('bark', pts, rr, 8 if deep == 0 else 5, rough=.12)
        if deep < 3:
            for k in range((7, 4, 3)[deep]): i = r.randint(2 if deep == 0 else 1, n); a = r.uniform(0, T); limb(pts[i], (e * .5 + V((math.cos(a), math.sin(a) * .6, r.uniform(-.15, .7)))).normalized(), L * r.uniform(.35, .55), rad * (1 - .75 * i / n) * .6, deep + 1)
    p = V((x, y, -.1)); limb(p, V((r.gauss(0, .08), 0, 1)).normalized(), h, R, 0)
    for k in range(6): a = k * 1.05 + r.random(); b.tube('bark', [p + V((0, 0, .5)), p + V((math.cos(a) * R * 1.4, math.sin(a) * R * 1.4, .2)), p + V((math.cos(a) * R * 3.4, math.sin(a) * R * 3.4, .02))], [R * .5, R * .42, R * .1], 7, rough=.1)


def log(b, a, c, R=.21):
    a, c = V(a), V(c); r = b.r; barky(b, [a.lerp(c, i / 6) + V((0, 0, r.gauss(0, .012))) for i in range(7)], [R * r.uniform(.93, 1.06) for _ in range(7)], 110, fine=.018, deep=.17); d = (c - a).normalized()
    for p, s in ((a, -1), (c, 1)): b.tube('wood', [p + d * s * .002, p + d * s * .012], [R * .86, R * .84], 16, tint=.2)


def blade(b, x, y, z, a, h, w, bend, to):
    """One bent, tapering blade of dry grass."""
    c, s_ = math.cos(a) * w, math.sin(a) * w; dx, dy = math.cos(to) * bend * h, math.sin(to) * bend * h; vs = []
    for k, t_ in ((1, 0), (.85, .4), (.55, .75)): q = V((x + dx * t_ ** 2, y + dy * t_ ** 2, z - .02 + h * t_)); vs += [q - V((c * k, s_ * k, 0)), q + V((c * k, s_ * k, 0))]
    b.raw('grass', vs + [V((x + dx, y + dy, z + h * .98))], [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 6)])


def boulder(b, c, s, rot, seed, n=28, m=16):
    """A broken field stone: a squared-off ball, dented by noise."""
    vs = []; q = Euler((0, 0, rot)).to_matrix(); c = V(c)
    for j in range(m + 1):
        for i in range(n):
            e, a = -math.pi / 2 + j / m * math.pi, i / n * T; d = V((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e))); f = max(abs(d.x), abs(d.y), abs(d.z)) ** -.55
            f *= 1 + .34 * fbm(d.x * 1.0 + d.z * .8 + seed * 3.1, d.y * 1.0 - d.z * .6, .9, seed) + .1 * fbm(d.x * 4 + d.z * 3, d.y * 4 - d.z * 3, .9, seed + 40)
            vs.append(c + q @ V((d.x * f * s[0] / 2, d.y * f * s[1] / 2, d.z * f * s[2] / 2)))
    b.raw('stone.block', vs, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m) for i in range(n)])


def coals():
    """Burnt wood: scaly black, with the glow still alive in the cracks near the heart of the fire."""
    g = Nodes(bpy.data.materials.get('VM coals') or bpy.data.materials.new('VM coals')); p = g.pos(); a, f = g.noise(p, 26, 6, .7), g.noise(p, 11, 5, .6); line = g.ramp(g.math('ABSOLUTE', g.math('SUBTRACT', f, .5)), .034, .004)
    c = g.n('VectorMath', operation='DISTANCE'); g.put(c.inputs[0], p); c.inputs[1].default_value = FIRE + V((0, 0, .16)); near = g.ramp(c.outputs['Value'], .5, .16); hot = g.math('MULTIPLY', near, g.math('ADD', line, g.math('MULTIPLY', near, g.ramp(a, .5, .72))))
    ash = g.math('MULTIPLY', near, g.ramp(g.noise(p, 40, 4, .7), .52, .66)); g.surface(g.mix(ash, g.mix(g.ramp(a, .3, .7), (.006, .005, .005), (.035, .029, .025)), (.2, .19, .18)), .86, g.bump(g.math('ADD', a, g.math('MULTIPLY', f, .6)), .9, .014))
    q = next(n for n in g.t.nodes if n.type == 'BSDF_PRINCIPLED'); q.inputs['Emission Color'].default_value = (1, .19, .025, 1); g.put(q.inputs['Emission Strength'], g.math('MULTIPLY', hot, 16))


def fire_bed(b):
    """Logs of uneven length fallen in on each other, ash, and embers."""
    r = b.r
    for q in range(260): a, d = r.uniform(0, T), .5 * r.random() ** .6; b.stone('ash' if r.random() < .6 else 'coals', FIRE + V((math.cos(a) * d, math.sin(a) * d, .012)), [r.uniform(.02, .06)] * 2 + [r.uniform(.012, .035)], a, 7)
    for a, d0, d1, z1, R in ((.35, .62, -.2, .3, .062), (1.5, .5, -.16, .4, .05), (2.55, .66, -.12, .33, .066), (3.75, .55, -.2, .26, .058), (4.55, .6, -.05, .36, .05), (5.4, .5, -.24, .42, .047), (.95, .3, -.42, .17, .055), (3.1, .36, -.34, .14, .06)):
        u = V((math.cos(a), math.sin(a), 0)); p, q = FIRE + u * d0 + V((0, 0, .06)), FIRE + u * d1 + V((r.gauss(0, .05), r.gauss(0, .05), z1)); k = p.lerp(q, .5) + V((r.gauss(0, .015), r.gauss(0, .015), r.gauss(.01, .012)))
        barky(b, [p, k, q], [R, R * r.uniform(.86, .98), R * r.uniform(.4, .62)], 44, 'coals', .3, .012)
    for q in range(150): b.stone('coals' if r.random() < .5 else 'ember', FIRE + V((r.gauss(0, .15), r.gauss(0, .15), .03 + r.uniform(0, .08))), [r.uniform(.015, .036)] * 2 + [r.uniform(.012, .03)], r.uniform(0, 6), 6)


def far():
    """What lies beyond: a low moon behind the mist, and the village on its hill."""
    m = bpy.data.materials.get('VM moon') or bpy.data.materials.new('VM moon'); g = Nodes(m); at = V((17.5, 62, 6.2)); p = g.pos(); d = g.n('VectorMath', operation='DISTANCE'); g.put(d.inputs[0], p); d.inputs[1].default_value = at; d = d.outputs['Value']
    disc = g.ramp(d, 2.05, 1.95); halo = g.math('POWER', g.ramp(d, 13, 1.8), 3.2); sea = g.ramp(g.noise(p, .55, 6, .6), .36, .62); e = g.n('Emission'); e.inputs[0].default_value = (.62, .76, 1, 1)
    g.put(e.inputs[1], g.math('ADD', g.math('MULTIPLY', disc, g.math('ADD', .5, g.math('MULTIPLY', sea, .75))), g.math('MULTIPLY', halo, .16))); t = g.n('BsdfTransparent'); x = g.n('AddShader'); g.t.links.new(t.outputs[0], x.inputs[0]); g.t.links.new(e.outputs[0], x.inputs[1]); g.t.links.new(x.outputs[0], g.out.inputs[0])
    b = Build(34); b.raw('moon', [at + V((sx * 14, 0, sz * 14)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)]); b.make('F_moon', bevel=0); o = [o for o in scene().collection.all_objects if o.name.startswith('F_moon') and o.type == 'MESH'][0]; o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
    b = Build(35); r = b.r; b.raw('dark', [(-40, 52, -3), (-24, 52, 1.6), (-15, 52, 2.6), (-8, 52, 2.4), (-1, 52, .8), (6, 52, -3)], [(0, 1, 2, 3, 4, 5)])
    for x, w, h in ((-15.4, 1.5, 1.5), (-13.4, 1.2, 1.1), (-11.7, 1.7, 1.7), (-9.6, 1.2, 1.2), (-7.4, 1.6, 1.4), (-5.4, 1.2, 1.0), (-17.6, 1.4, 1.1)):
        z = 1.7; b.raw('dark', [(x - w / 2, 51.5, z), (x + w / 2, 51.5, z), (x + w / 2, 51.5, z + h), (x, 51.5, z + h + w * .75), (x - w / 2, 51.5, z + h)], [(0, 1, 2, 3, 4)])
        for _ in range(r.choice((0, 1, 1, 2))): b.box('lamp', (x + r.uniform(-.35, .35) * w, 51.3, z + .55 + r.uniform(.1, .5) * h), (.1, .02, .15))
    b.raw('dark', [(-10.9, 51.6, 1.5), (-10.1, 51.6, 1.5), (-10.1, 51.6, 5.4), (-10.5, 51.6, 7.8), (-10.9, 51.6, 5.4)], [(0, 1, 2, 3, 4)]); b.box('lamp', (-10.5, 51.4, 4.9), (.14, .02, .26)); b.make('F_far', bevel=0)


def camp():
    wipe('F_'); metal('char', (.02, .016, .013), (.09, .08, .075), .8, (.55, .7), 2); next(n for n in bpy.data.materials['VM char'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Metallic'].default_value = 0; folk_materials(); crypt_materials(); bake4_materials(); coals(); r = random.Random(8); N, S = 260, 34; vs, fs, col = [], [], []
    for j in range(N + 1):
        for i in range(N + 1): x, y = (i / N - .5) * S, (j / N) * S - 9; vs.append((x, y, rise(x, y))); col += [max(0, min(1, 1.6 - math.hypot(x, y) / 2.3 + fbm(x, y, .8) * .8)), 0, 0, 1]
    for j in range(N):
        for i in range(N): a = j * (N + 1) + i; fs.append((a, a + 1, a + N + 2, a + N + 1))
    me = bpy.data.meshes.new('F_ground'); me.from_pydata(vs, [], fs); me.attributes.new('mask', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', col); me.polygons.foreach_set('use_smooth', [True] * len(fs)); me.materials.append(material('ground')); scene().collection.objects.link(bpy.data.objects.new('F_ground', me))
    b = Build(31)
    for _ in range(60000):
        x, y = r.uniform(-9, 9), r.uniform(-5, 12); d = math.hypot(x, y) + fbm(x, y, .8) * 1.3
        if d < 2.7 or fbm(x, y, 1.1, 9) < -.12: continue
        z = rise(x, y); a = r.uniform(0, T); h = r.uniform(.07, .3) * (1 + .9 * (d > 5)); blade(b, x, y, z, a, h, r.uniform(.003, .0065), r.gauss(0, .5), r.uniform(0, T))
    b.make('F_grass', bevel=0); b = Build(32); r = b.r
    for i, (x, y, h, R) in enumerate(((-4.4, 3.4, 7.5, .3), (4.9, 4.2, 8, .34), (-7.2, 6.4, 9, .32), (7.6, 7, 9, .3), (-2.9, 9.5, 9, .26), (3.3, 10.5, 9, .25), (-10, 11, 11, .35), (10.5, 12, 11, .35), (-5.6, 14, 11, .3), (6.2, 15, 11, .3), (.6, 17, 12, .28), (-13, 16, 12, .35), (13, 17, 12, .35))): tree(b, x, y, h, R, i + 3)
    b.make('F_tree', bevel=0); b = Build(33); r = b.r
    # ruined arch and leaning headstones behind the camp
    for s in (-1, 1):
        for k in range(6 if s < 0 else 4): b.box('stone.block', (1.9 + s * .95, 8.2, .25 + k * .44), (.5 + r.uniform(-.03, .05), .6, .42), (0, 0, r.gauss(0, .02)), .03)
    for i in range(6): a = math.pi - (i + .5) / 9 * math.pi; b.box('stone.block', (1.9 + math.cos(a) * .97, 8.2, 2.85 + math.sin(a) * 1.05), (.4, .6, .42), (0, math.pi / 2 - a, 0), .03)
    for x, y, h, tl in ((-2.5, 4.7, .95, .16), (-.6, 5.4, .8, -.1), (3.4, 5.0, 1.0, -.2), (.7, 6.6, .75, .12), (-4.0, 6.6, .85, -.07), (4.6, 7.4, .9, .1)):
        b.m = Matrix.Translation((x, y, rise(x, y) - .06)) @ Euler((r.gauss(.05, .08), tl, r.gauss(0, .2))).to_matrix().to_4x4(); n = 9; w = .27
        out = [(-w, 0)] + [(math.cos(math.pi - i / n * math.pi) * w, h - w * .8 + math.sin(i / n * math.pi) * w * .8) for i in range(n + 1)] + [(w, 0)]; k = len(out)
        b.raw('stone.block', [(x_, -.07, z) for x_, z in out] + [(x_, .07, z) for x_, z in out], [tuple(range(k))[::-1], tuple(range(k, 2 * k))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)])
    b.m = Matrix()
    # seats round the fire; three wait for later
    s = SEAT; u = (V((0, 0, 0)) + FIRE - s).normalized(); side = V((-u.y, u.x, 0)); back_ = s - u * .47; log(b, back_ - side * .75 + V((0, 0, .2)), back_ + side * .7 + V((0, 0, .21)), .235)
    log(b, (.05, 2.1, .2), (1.5, 2.2, .2), .22); log(b, (2.35, 1.35, .19), (2.75, -.1, .2), .21); log(b, (-3.2, -.7, .16), (-2.7, -1.75, .17), .19)
    for q in range(12): a = q / 12 * T; boulder(b, FIRE + V((math.cos(a) * .57, math.sin(a) * .57, .07)), (r.uniform(.2, .27), r.uniform(.17, .23), r.uniform(.17, .27)), a + math.pi / 2 + r.gauss(0, .3), q)
    fire_bed(b)
    # a sword left in a cairn, a bow, packs
    for i in range(24): a = i * 2.4; d = .085 * i ** .5; b.stone('rock', (2.0 + math.cos(a) * d * 1.2, 2.95 + math.sin(a) * d, .45 * max(0, 1 - d / .45) + .04), (.25, .2, .15), a)
    b.beam('steel', (2.0, 2.95, .4), (2.06, 2.97, 1.18), .055, .012, wob=.001); b.beam('iron', (1.88, 2.96, 1.19), (2.24, 2.97, 1.17), .035, .03, wob=.003); b.tube('leather', [(2.06, 2.97, 1.19), (2.075, 2.975, 1.4)], .018, 8); b.tube('iron', [(2.075, 2.975, 1.4), (2.08, 2.975, 1.45)], [.03, .02], 9)
    b.tube('oak', [(2.95, .9, .02), (3.02, .95, .4), (2.93, 1.0, .8), (3.02, 1.03, 1.15), (3.13, 1.05, 1.42)], [.01, .02, .022, .02, .008], 8); b.tube('hair', [(2.95, .9, .02), (3.13, 1.05, 1.42)], .003, 4)
    b.tube('leather', [(3.05, .55, .05), (3.12, .62, .62)], [.07, .085], 10)
    for i in range(6): a = i * 1.1; b.tube('wood', [(3.12 + math.cos(a) * .03, .62 + math.sin(a) * .03, .5), (3.13 + math.cos(a) * .045, .64 + math.sin(a) * .045, .8)], .006, 5); b.box('cloak', (3.13 + math.cos(a) * .045, .64 + math.sin(a) * .045, .78), (.035, .004, .09), (0, 0, a))
    b.tube('cloak', [(1.0, 2.1, .5), (1.3, 2.15, .51), (1.6, 2.2, .5)], [.12, .125, .12], 14, rough=.04); b.tube('leather', [(-2.55, 1.15, .02), (-2.5, 1.15, .25), (-2.52, 1.17, .42)], [.2, .22, .1], 14, rough=.06); b.tube('iron', [(-.75, -.25, .02), (-.75, -.25, .13), (-.75, -.25, .15)], [.075, .1, .105], 14)
    for _ in range(700): x, y = r.uniform(-7, 7), r.uniform(-5, 7); z = rise(x, y); b.box('cloak' if r.random() < .3 else 'leather', (x, y, z + .012), (r.uniform(.04, .08), r.uniform(.03, .05), .003), (r.gauss(0, .3), r.gauss(0, .3), r.uniform(0, T)), .006)
    for _ in range(120): x, y = r.uniform(-6, 6), r.uniform(-5, 7); b.stone('rock', (x, y, rise(x, y)), [r.uniform(.04, .14)] * 2 + [.07], 0, 7)
    for x, y, n, sd in ((-2.3, 4.42, 7, 3), (-.45, 5.15, 4, 9), (1.05, 7.75, 5, 12)): candles(b, x, y, rise(x, y) - .02, n, sd); light(f'F_wick{sd}', 'POINT', V((x, y - .12, rise(x, y) + .3)), 9, (1, .5, .16), .05)
    skull(b, (-1.98, 4.3, rise(-1.98, 4.3) + .01), 1.15, -1.75); skull(b, (1.55, -.95, rise(1.55, -.95)), 1.0, -2.3)
    b.make('F_prop', smooth=SMOOTH + ('char', 'coals', 'wax', 'bone')); far()
    for i, (y, z1, p) in enumerate(((5.8, 1.5, .016), (9, 3.4, .036), (13, 6, .06), (18.5, 10, .1))): card(f'F_mist{i}', y, -.2, z1, (.38, .52, .72), p, i)
    light('F_fire', 'POINT', FIRE + V((0, 0, .62)), 330, (1, .42, .12), .2); light('F_low', 'POINT', FIRE + V((0, -.2, .3)), 40, (1, .3, .06), .12)
    light('F_moon', 'SUN', V((0, 0, 20)), 1.1, (.5, .68, 1), .03, V((.5, .85, .62)).to_track_quat('Z', 'Y').to_euler()); light('F_rim', 'AREA', V((-4.5, 4.5, 4)), 420, (.5, .68, 1), 1.5, (V((-4.5, 4.5, 4)) - V((-1.3, 0, 1))).to_track_quat('Z', 'Y').to_euler())


def camp_view(samples=64):
    studio('Camp', (1600, 900), samples, (.05, .085, .16), .1); eye('K2_cam', V((0, -7.4, 1.75)), V((0, 0, 1.12)), lens=42)


SIT, RISE, IDLE = 20, 30, 20            # frames, shown at 10, 15 and 10 a second


def pose(i):
    u = FIRE - SEAT; face = math.atan2(u.y, u.x) - .55
    if i < SIT: return dict(at=SEAT, yaw=face, s=0, t=i / SIT * T / 1.7)           # one breath, so the loop closes
    if i < SIT + RISE:
        k = (i - SIT) / (RISE - 1); s = min(1, k / .42); q = max(0, (k - .4) / .6); d = STEP - SEAT; go = math.atan2(d.y, d.x); a = ease(q * 4); out = ease((q - .72) / .28); end_ = math.radians(-86)
        return dict(at=SEAT.lerp(STEP, q * q * (3 - 2 * q) * .35 + q * .65), yaw=lerp(lerp(face, go, a), end_, out), s=s, t=0, ph=q * 1.5, w=math.sin(math.pi * min(1, q * 1.02)) ** .6 if q > 0 else 0, lum=60 + 30 * q)
    return dict(at=STEP, yaw=math.radians(-86), s=1, t=(i - SIT - RISE) / IDLE * T / 1.7, lum=90)


# ---------------------------------------------------------------- the title
def ridge(b, mat, pts, ws, depth=.62, closed=False, y=0, fine=1):
    """A chiselled stroke: sharp middle edge, flanks falling away."""
    pts = [V((p[0], 0, p[1])) for p in pts]; n = len(pts); vs = []
    for i, p in enumerate(pts):
        d = (pts[(i + 1) % n] - pts[i - 1]) if closed else (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]); d.normalize(); s = V((-d.z, 0, d.x)); w = ws[i] / 2
        vs += [p + s * w + V((0, y, 0)), p + s * w * .9 + V((0, y - w * .35, 0)), p + V((0, y - w * 2 * depth, 0)), p - s * w * .9 + V((0, y - w * .35, 0)), p - s * w + V((0, y, 0))]
    b.raw(mat, vs, [(i * 5 + k, i * 5 + k + 1, (i + 1) % n * 5 + k + 1, (i + 1) % n * 5 + k) for i in range(n if closed else n - 1) for k in range(4)], [(v.x, v.y, v.z) for v in vs])


def curve(pts, n=8):
    o = []; P = [V((*p, 0)) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    for i in range(1, len(P) - 2):
        for k in range(n): t = k / n; a, c, d, e = P[i - 1:i + 3]; q = ((c * 2) + (d - a) * t + (a * 2 - c * 5 + d * 4 - e) * t * t + (c * 3 - a - d * 3 + e) * t ** 3) / 2; o.append((q.x, q.y))
    return o + [pts[-1]]


def glyph(b, ch, x, s, mat):
    def st(pts, a, c=None, mid=None, sm=False):
        c = a if c is None else c; pts = curve(pts) if sm else [(pts[0][0] + (pts[-1][0] - pts[0][0]) * k / 8, pts[0][1] + (pts[-1][1] - pts[0][1]) * k / 8) for k in range(9)]; n = len(pts)
        ws = [(lerp(a, c, i / (n - 1)) + (0 if mid is None else (mid - (a + c) / 2) * math.sin(i / (n - 1) * math.pi))) * (1 + .3 * abs(i / (n - 1) * 2 - 1) ** 5 if not sm else 1) for i in range(n)]
        ridge(b, mat, [(x + p[0] * s, p[1] * s) for p in pts], [w * s for w in ws])
    def serif(px, pz, w=.24, up=1): st([(px - w / 2, pz), (px, pz + .012 * up), (px + w / 2, pz)], .004, .004, .075, True)
    if ch == 'V': st([(.05, 1), (.4, -.02)], .15, .07); st([(.72, 1), (.4, -.02)], .06, .05); serif(.05, 1, .28, -1); serif(.72, 1, .22, -1); return .74
    if ch == 'E':
        st([(.13, 0), (.13, 1)], .145)
        for z, l in ((.975, .52), (.51, .43), (.025, .57)): st([(.13, z), (l, z)], .045, .06); st([(l, z - .085), (l + .012, z), (l, z + .085)], .004, .004, .06, True)
        serif(.1, 0, .2); serif(.1, 1, .2, -1); return .6
    if ch == 'S': st([(.5, .8), (.44, .95), (.28, 1.0), (.12, .92), (.08, .75), (.2, .59), (.37, .46), (.5, .3), (.46, .09), (.28, -.01), (.1, .06), (.04, .22)], .02, .02, .155, True); return .57
    if ch == 'N': st([(.1, 0), (.1, 1)], .055); st([(.07, 1), (.63, 0)], .15, .12); st([(.63, -.03), (.63, 1)], .05, .06); serif(.1, 0, .22); serif(.63, 1, .24, -1); serif(.03, 1, .16, -1); return .75
    if ch == 'M': st([(.06, 0), (.15, 1)], .05, .055); st([(.15, 1), (.46, .06)], .145, .08); st([(.77, 1), (.46, .06)], .05, .05); st([(.77, 1), (.87, 0)], .13, .145); serif(.06, 0, .2); serif(.87, 0, .28); serif(.1, 1, .16, -1); serif(.82, 1, .16, -1); return .95
    if ch == 'O': n = 48; ridge(b, mat, [(x + (.4 + math.cos(i / n * T) * .33) * s, (.5 + math.sin(i / n * T) * .515) * s) for i in range(n)], [(.05 + .1 * abs(math.cos(i / n * T + .25)) ** 1.6) * s for i in range(n)], closed=True); return .8
    if ch == 'R': st([(.13, 0), (.13, 1)], .145); st([(.13, .97), (.36, .985), (.53, .88), (.54, .68), (.4, .53), (.15, .5)], .05, .04, .13, True); st([(.3, .52), (.46, .28), (.62, .04), (.84, -.13), (1.0, -.12)], .06, .01, .15, True); serif(.13, 0, .27); serif(.09, 1, .18, -1); return .72


def title(px=(1500, 330), samples=96):
    studio('Title', px, samples, (.09, .12, .2), .5); wipe('L_'); m = bpy.data.materials.get('VM relic') or bpy.data.materials.new('VM relic'); g = Nodes(m); p = g.pos(); a, f = g.noise(p, 5, 7, .7), g.noise(p, 26, 5, .7)
    pit = g.ramp(g.math('ADD', g.math('MULTIPLY', a, .5), g.math('MULTIPLY', f, .5)), .46, .6); geo = g.n('NewGeometry'); edge = g.ramp(geo.outputs['Pointiness'], .515, .56); g.surface(g.mix(edge, g.mix(pit, (.17, .085, .045), (.03, .016, .01)), (.42, .48, .56)), g.math('ADD', .3, g.math('MULTIPLY', pit, .5)), g.bump(g.math('ADD', a, f), .55, .03), metal=.9)
    b = Build(2); x = 0; w = 'VESSENMOOR'
    for i, c in enumerate(w): big = 1.22 if i == 0 else 1; x += glyph(b, c, x, big, 'relic') * big + .1
    b.make('L_', smooth=()); k = x / 2; eye('L_cam', V((k + .05, -10, .52)), ortho=x + .55, rot=Euler((math.pi / 2, 0, 0)))
    for i in range(3): light(f'L_f{i}', 'AREA', V((k + (i - 1) * 3, -2.2, -2.1)), 190, (1, .42, .13), 1.2, (V((0, -2.2, -2.6))).to_track_quat('Z', 'Y').to_euler())
    light('L_m', 'AREA', V((k, -3, 4)), 170, (.55, .7, 1), 5, V((0, -3, 3.4)).to_track_quat('Z', 'Y').to_euler()); scene().render.film_transparent = True
