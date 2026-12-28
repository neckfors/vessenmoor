"""The dead of level three: the ashen, the stoker and the kilnfather. Uses the rig of folk2.py. +X forward, +Y left, Z up. Loaded by bake6.py."""
SMOOTH = tuple(SMOOTH) + ('hide',)


def folk3_materials():
    corpse('flesh.burnt', (.005, .004, .004), (.034, .022, .017), (.070, .013, .006), (.082, .075, .068), wet=.45, rot=.45)
    corpse('flesh.stoker', (.014, .008, .006), (.125, .062, .042), (.012, .006, .005), (.009, .008, .008), wet=.3, rot=1)
    corpse('flesh.kiln', (.008, .007, .007), (.062, .043, .035), (.080, .015, .006), (.090, .082, .075), wet=.45, rot=.55)
    for name, lo, hi, dirt, sc in (('rag.char', (.003, .003, .003), (.024, .018, .015), (.052, .046, .042), 7), ('hide', (.007, .004, .003), (.052, .026, .013), (.006, .005, .005), 4)):
        g = named(name); p = g.n('TexCoord').outputs['Object']; a, f, w = g.noise(p, sc, 7, .7), g.noise(p, 60, 4), g.noise(p, 3.1, 5)
        col = g.mix(g.ramp(a, .34, .68), lo, hi); col = g.mix(g.math('MULTIPLY', g.ramp(w, .5, .64), .8), col, dirt); col = g.mix(g.math('MULTIPLY', g.ramp(f, .58, .72), .35), col, lo); g.surface(col, g.math('ADD', .5, g.math('MULTIPLY', a, .35)), g.bump(g.math('ADD', g.math('MULTIPLY', a, .4), f), .5, .01))
    for name, rust in (('iron.plate', .4), ('iron.mask', .75)):
        g = named(name); pc, p = g.attr('pc'), g.n('TexCoord').outputs['Object']; a, f, w = g.noise(p, 9, 7, .7), g.noise(p, 65, 4), g.noise(p, 4.5, 6); s = g.noise(g.scale(p, (1, 1, .14)), 30, 4)
        col = g.mix(g.ramp(a, .36, .66), (.014, .015, .017), (.098, .096, .098)); col = g.mix(g.math('MULTIPLY', g.ramp(w, .5, .62), rust), col, (.085, .028, .011)); col = g.mix(g.math('MULTIPLY', g.ramp(s, .56, .7), .5), col, (.17, .165, .16)); col = g.mix(g.math('MULTIPLY', g.ramp(f, .62, .72), .5), col, (.012, .009, .008)); g.surface(col, .5, g.bump(g.math('ADD', g.math('MULTIPLY', a, .5), f), .35, .008), metal=.4)


def limb(p, q, r0, r1):
    """Surface of a limb: (0..1 along it, angle from its front, outward)."""
    d = (q - p).normalized(); f = -V((0, 1, 0)).cross(d); f = (f if f.length > .1 else V((1, 0, 0))).normalized(); s = d.cross(f)
    return lambda u, a, out=0: p.lerp(q, u) + (f * math.cos(a) + s * math.sin(a)) * (lerp(r0, r1, u) + out)


def fissure(b, f, h, a, L, seed, wd=.008, R=.15, scale=1, mat='glow.ember', fade=1):
    """A crack in the crust with fire behind it. scale: metres per unit of h; R: radius, to turn metres into angle."""
    r = random.Random(seed); w = r.uniform(0, T); n = 7; pts = [(h, a)]
    for i in range(n): w += r.gauss(0, .75); h += math.cos(w) * L / n / scale; a += math.sin(w) * L / n / R; pts.append((h, a))
    b.tube(mat, [f(*p, .002) for p in pts], [max(.0012, wd * fade * k) for k in (.3, .8, 1, .85, 1, .7, .5, .15)], 5)
    h, a = pts[3]; w += 1.6; q = [(h, a)]
    for i in range(3): w += r.gauss(0, .5); h += math.cos(w) * L / n / scale; a += math.sin(w) * L / n / R; q.append((h, a))
    b.tube('glow.ember', [f(*p, .001) for p in q], [max(.001, wd * fade * k) for k in (.7, .6, .4, .1)], 5)


def sheetm(b, mat, f, hs, as_, out, keep=lambda i, j: True, tint=.4):
    """A plate lying over a surface: heights hs, angles as_, out a number or a function (i, j)."""
    m = len(as_); o = out if callable(out) else (lambda i, j: out); vs = [f(h, a, o(i, j)) for i, h in enumerate(hs) for j, a in enumerate(as_)]
    b.raw(mat, vs, [(i * m + j, i * m + j + 1, i * m + m + j + 1, i * m + m + j) for i in range(len(hs) - 1) for j in range(m - 1) if keep(i, j)], [(h * 1.0, a * .15, 0) for h in hs for a in as_], tint)


def fan(a0, a1, n): return [lerp(a0, a1, i / (n - 1)) for i in range(n)]


def lame(b, mat, f, u0, u1, span=1.4, out=.02, flare=.02, mid=0, tint=.4, bite=None):
    """A curved plate over a limb, lipped at both ends."""
    sheetm(b, mat, f, fan(u0, u1, 5), fan(mid - span, mid + span, 9), lambda i, j: out + flare * abs(i - 1.8) / 2.2 + .012 * (1 - abs(j - 4) / 4), (lambda i, j: (i, j) not in bite) if bite else (lambda i, j: True), tint)


def rivets(b, pts, s=.012, mat='iron.scale'):
    for p in pts: b.stone(mat, p, (s, s, s), 0, 6)


def grip(S, m, d, gap, link=1, **k):
    """A rig whose left hand holds the same shaft as the right one, gap metres along d."""
    j = rig(S, **m, **k); q = j.arms[-1][2] + d * gap; tw = j.lur * .2 + m.get('twist', 0); h = Matrix.Rotation(-tw, 3, 'Z') @ (q - j.chest); m2 = dict(m); m2['hl'] = tuple(V(m.get('hl', (.2, .3, -.45))).lerp(h, link)); return rig(S, **m2, **k)


def aim(p, d, L, z=.05, plant=0):
    """Turn d so that the far end stays above the floor, or is set on it."""
    d = V(d).normalized(); e = p.z + d.z * L; want = z if plant >= 1 else max(z, lerp(e, z, plant))
    if abs(want - e) < 1e-5: return d
    dz = max(-.985, min(.985, (want - p.z) / L)); fl = V((d.x, d.y, 0)); fl = fl.normalized() if fl.length > .05 else V((1, 0, 0)); return fl * math.sqrt(1 - dz * dz) + V((0, 0, dz))


def feet(b, mat, a, pit, sd, Z=1, sole=None):
    d = V((math.cos(pit), sd * .2, math.sin(pit) * .8)); dn = V((0, 0, -1)); b.tube(mat, [a - d * .07 * Z + dn * .02, a + d * .03 * Z + dn * .02, a + d * .12 * Z + dn * .04, a + d * .19 * Z + dn * .05], [.045 * Z, .054 * Z, (.03 * Z, .054 * Z), (.016 * Z, .036 * Z)], 9); return d


# ---------------------------------------------------------------- the ashen
ASHEN = dict(pel=.95, leg=(.46, .47), arm=(.32, .3), hip=.11, sh=.215, spine=.42, shz=.09, neck=.59, head=.11, stance=.15, flat=.2, hunch=.03)
def ashen(ph=0, w=0, t=0, swing=0, dead=0, flinch=0):
    """A man-at-arms who burned in his harness and still stands his watch."""
    b = Build(51); r = b.r; F, I = 'flesh.burnt', 'iron.plate'; br = math.sin(t); s = swing; q = math.sin(T * ph) * w; fade = 1 - .75 * ease(max(0, dead - .3) / .7) + .08 * br
    m = dict(lean=.1 + .015 * br, nod=.2 + .03 * br, hl=(.14, .3, -.44), hr=(.2, -.27, -.40)); d = V((.62, -.26, -.62))
    if w: m.update(lean=.17, side=-.04 * q, hl=(.12 - .14 * q, .29, -.41), hr=(.17 + .05 * q, -.3, -.4), nod=.2 + .05 * math.cos(2 * T * ph)); d = V((.5, -.42 - .05 * q, -.6))
    if s:
        m.update(lean=track(s, (0, .1), (.18, .2), (.42, -.14), (.56, .46), (.7, .5), (1, .1)), twist=track(s, (0, 0), (.42, -.62), (.56, .42), (.7, .6), (1, 0)), crouch=track(s, (0, 0), (.2, .06), (.42, .02), (.57, .15), (.72, .14), (1, 0)), step=track(s, (0, 0), (.38, -.07), (.56, .26), (.78, .24), (1, 0)), nod=track(s, (0, .2), (.42, -.02), (.58, .3), (1, .2)),
                 hr=track(s, (0, (.2, -.27, -.40)), (.2, (.12, -.34, -.22)), (.42, (.02, -.3, .42)), (.5, (.36, -.2, .3)), (.56, (.52, -.04, -.12)), (.68, (.4, .2, -.38)), (1, (.2, -.27, -.40))))
        d = track(s, (0, (.62, -.26, -.62)), (.2, (.3, -.6, .2)), (.42, (-.72, -.18, .62)), (.5, (.35, -.15, .9)), (.56, (.95, .1, -.28)), (.68, (.62, .66, -.42)), (1, (.62, -.26, -.62)))
    if flinch: m.update(lean=-.2, twist=.3, nod=-.25, side=.1, hl=(.3, .4, -.15), hr=(.05, -.44, -.3)); d = V((.4, -.8, -.2))
    d = V(d).normalized(); K = (track(s, (0, 0), (.2, 1), (.74, 1), (.95, 0)) if s else 0); j = grip(ASHEN, m, d, -.12, K, ph=ph, w=w, dead=dead, gait=.7, limp=.35) ; up, f, l = j.up, j.f2, j.l2
    lag = V((-.1 * w - .02, -.05 * j.lur, 0)) + V((track(s, (0, 0), (.3, .06), (.5, -.2), (.64, .16), (1, 0)), 0, 0)) * (s > 0)
    prof = [(-.12, 0, .095, .13), (0, .01, .108, .145), (.12, .015, .092, .125), (.26, .03, .115, .15), (.4, .03, .12, .18), (.5, .01, .095, .165), (.58, .0, .055, .07)]; at = shell(j, prof); rg = [[at(h, i / 18 * T) for i in range(18)] for h in [p[0] for p in prof]]; loft(b, F, rg, .4); [b.raw(F, x, [tuple(range(18))]) for x in (rg[0], rg[-1])]
    # breast and back plates, sprung open on the burned side
    hs = [.05, .1, .2, .3, .4, .49]; keel = lambda i, j_: .034 + .022 * (1 - abs(j_ - 6) / 6) * (i < 5) + (.016 if i == 0 else 0) + (.045 * (j_ - 8) / 4 if j_ > 8 and i < 3 else 0); sheetm(b, I, at, hs, fan(-1.45, 1.45, 13), keel, lambda i, j_: (i, j_) not in ((0, 11), (0, 10), (1, 11), (0, 9), (4, 0), (2, 11)))
    sheetm(b, I, at, [.09, .18, .28, .38, .48], fan(1.95, 4.35, 10), lambda i, j_: .03 + .006 * ((i * j_) % 3), lambda i, j_: (i, j_) not in ((0, 0), (0, 1), (1, 0), (3, 8), (2, 8)), .6)
    b.tube(I, [at(.49, a, .036) for a in fan(-1.35, 1.35, 11)], .011, 6); rivets(b, [at(.46, a, .044) for a in fan(-1.1, 1.1, 6)] + [at(.09, a, .055) for a in fan(-1.2, .5, 5)], .009)
    for a, h, L, k in ((1.45, .1, .3, 1), (1.7, .22, .26, 2), (1.6, .34, .24, 3), (-1.7, .12, .24, 4), (-1.65, .3, .2, 5), (3.1, .02, .2, 6)): fissure(b, at, h, a, L, 510 + k, .011, .14, fade=fade)
    for k, (h, a) in enumerate(((.24, .25), (.33, -.6), (.2, 2.9), (.36, 3.6))): fissure(b, lambda h_, a_, o=0: at(h_, a_, .058 - .02 * min(1, abs(a_)) + o), h, a, .16, 530 + k, .0065, .17, fade=fade)
    for k in range(3):                                          # faulds
        z = .03 - k * .05; sheetm(b, I, at, [z, z - .035, z - .062], fan(-1.7, 4.4, 22), lambda i, j_: .026 + k * .012 + i * .011, lambda i, j_: not (k == 2 and j_ in (3, 4, 15, 16, 17)) and not (k == 1 and j_ in (15, 16)), .3 + k * .15)
    b.tube('leather', [at(.055, i / 20 * T, .04) for i in range(21)], [(.022, .012)] * 21, 6, .8, cap=False)
    for sd in (1, -1):
        hip, k, a, pit = j.legs[sd]; b.tube(F, [hip + up * .02, hip.lerp(k, .4), k, k.lerp(a, .35), k.lerp(a, .85), a], [.078, .074, .056, .06, .042, .04], 11); d_ = feet(b, F, a, pit, sd); th, sn = limb(hip, k, .08, .062), limb(k, a, .06, .044)
        lame(b, I, th, .12, .5, .95, .035, .012, sd * .25, bite=((3, 6), (3, 7), (2, 7)) if sd < 0 else None); lame(b, I, th, .52, .86, 1.3, .016, .008, .0, .6)
        b.tube(I, [k - V((.015, 0, 0)), k + V((.055, 0, .005)), k + V((.085, 0, 0))], [.074, .06, .02], 9, .3)                                       # knee
        if sd > 0: lame(b, I, sn, .14, .93, 1.7, .014, .012, 0, .5); [lame(b, I, limb(a - d_ * .02, a + d_ * .19, .055, .035), u, u + .3, 1.3, .012, .004, 0, .4) for u in (0, .3, .62)]
        else: [fissure(b, sn, .2 + .3 * i, i * 2.2 - .4, .2, 560 + i, .0085, .055, .42, fade=fade) for i in range(3)]; lame(b, I, sn, .5, .92, 1.2, .016, .02, .5, .7, ((0, 0), (0, 1), (1, 0), (0, 2)))
        sh, el, hd = j.arms[sd]; b.tube(F, [at(.48, sd * 1.0, -.05), sh, sh.lerp(el, .4), el, el.lerp(hd, .3), hd], [.06, .068, .054, .042, .046, .032], 10); hand(b, F, el, hd, 1.05, .85 if sd < 0 or K > .5 else .5, None); ua, fa = limb(sh, el, .062, .045), limb(el, hd, .046, .034)
        if sd > 0:                                              # whole shoulder: three heavy lames
            c = sh + up * .01
            for i in range(4): R = .112 - i * .006; o = lerp(-.02, .16, i / 3); q_ = [c + l * (math.cos(a_) * R * (1 if i else .75) + .012 + .01 * i) + up * (math.sin(a_) * R * (.9 if i else 1.1) - o) for a_ in (0,)]; cc = c - up * o + l * .02; rr = [[cc + (f * math.sin(u_) * .118 + l * math.cos(u_) * .098) * k_ + up * z_ for u_ in fan(-1.75, 1.75, 11)] for k_, z_ in ((.35, .098) if i == 0 else (.93, .06), (.8, .07) if i == 0 else (1.0, .02), (1.06, .01) if i == 0 else (1.1, -.026))]; loft(b, I, rr, .25 + .15 * i, close=False)
            lame(b, I, fa, .1, .9, 2.0, .014, .014, 0, .5); b.tube(I, [el - V((.05, 0, 0)), el + V((.0, .035, 0)), el + V((.03, .05, 0))], [.058, .056, .02], 8, .4)
        else:                                                   # burned one: bone through the crust
            [fissure(b, ua, .1 + .3 * i, 1.2 * i - .8, .2, 580 + i, .0085, .055, .32, fade=fade) for i in range(3)]; b.tube('bone.char', [sh + l * -.02 + up * .055, sh + l * .02 * sd + up * .062, sh.lerp(el, .22) + up * .02], [.022, .036, .02], 8, .2); lame(b, I, fa, .3, .95, 1.7, .012, .014, 0, .6, ((0, 0), (0, 1), (1, 0)))
    # burnt cloth: tabard strips and half a cloak on the left shoulder
    for i in range(20): a = i / 20 * T + r.gauss(0, .08); L = r.choice((.16, .3, .42, .5)) * r.uniform(.8, 1.15); strap(b, 'rag.char', at(.0, a, .04), V((-math.sin(a), math.cos(a), r.gauss(0, .2))), L, r.uniform(.025, .06), lag * .8 + V((r.gauss(0, .02), r.gauss(0, .02), 0)), r.random(), .25, off=(math.cos(a) * .05, math.sin(a) * .05, 0))
    for i in range(13): a = lerp(1.7, 3.9, i / 12); L = (.95 - .045 * abs(i - 4) * 1.2) * r.uniform(.72, 1.1) * (1 if i < 9 else .55); u_ = at(.5, a, .05); strap(b, 'rag.char', u_, V((-math.sin(a), math.cos(a), r.gauss(0, .12))), L, r.uniform(.045, .085), lag * 2.4 + V((-.1 - .03 * math.sin(T * ph + i * .6) * w + .012 * math.sin(t + i), .02 * math.sin(t + i * .9), 0)), r.random(), .2, n=6, off=(math.cos(a) * .09, math.sin(a) * .07, 0))
    # head in a split helm
    H = j.H; b.tube(F, [j.neck - up * .08, H(-.01, 0, -.05)], [.058, .054], 9); b.tube(F, [H(-.085, 0, .03), H(-.03, 0, .035), H(.04, 0, .02), H(.075, 0, -.02)], [(.05, .05), (.082, .07), (.075, .06), (.05, .04)], 11)
    n = 20; prf = ((-.125, .098, .083), (-.05, .108, .092), (.015, .112, .096), (.045, .112, .096), (.1, .103, .09), (.135, .075, .066), (.15, .02, .02)); rr = [[H(math.cos(a) * rx * (1.1 if abs(math.sin(a)) < .2 and math.cos(a) > 0 else 1) + .004, math.sin(a) * ry, z + (.018 * math.sin(a * 3 + 1) if k == 0 else 0)) for a in (i / n * T for i in range(n))] for k, (z, rx, ry) in enumerate(prf)]
    b.raw(I, [p for x in rr for p in x], [(k * n + i, k * n + (i + 1) % n, k * n + n + (i + 1) % n, k * n + n + i) for k in range(6) for i in range(n) if not (k == 2 and (i < 4 or i > 15)) and not (k in (3, 4, 5) and i in (4, 5, 6)) and not (k == 4 and i == 7)], None, .3)
    b.tube('dark', [H(.06, 0, .03), H(.1, 0, .03)], [(.025, .08), (.022, .072)], 10)
    for sd in (1, -1): b.tube('glow.heart', [H(.1, sd * .018, .03), H(.104, sd * .036, .031), H(.096, sd * .056, .031)], [.006 * fade, .0095 * fade, .004 * fade], 6)
    b.beam(I, H(.122, 0, .125), H(.128, 0, -.12), .018, .008, tint=.6); [b.tube('dark', [H(.108, y, z), H(.121 - abs(y) * .25, y, z)], .0065, 6) for y in (-.05, -.034, .034, .05) for z in (-.02, -.045, -.07)]
    for i in range(3): fissure(b, limb(H(0, 0, -.05), H(0, 0, .12), .085, .075), .28 + .08 * i, -1.0 - i * .35, .1, 600 + i, .0085, .08, .17, fade=fade)
    # sword
    hd = j.arms[-1][2]; k = ease(max(0, dead - .1) / .42) ** 1.5; p = hd.lerp(V((.62, -.52, .035)), k); d = aim(p, d.lerp(V((.86, .5, -.0)), k), 1.08, .025, 0 if not s else track(s, (0, 0), (.6, 0), (.68, .5), (.8, 0))); sd_ = d.cross(V((0, 1, .2))).normalized().lerp(V((-.5, .86, 0)), k); sd_ = (sd_ - d * d.dot(sd_)).normalized(); n_ = d.cross(sd_)
    b.tube('leather', [p - d * .17, p + d * .06], .0155, 7); b.tube('iron.scale', [p - d * .215, p - d * .19, p - d * .165], [.018, .032, .018], 8); b.beam('iron.scale', p + d * .07 - sd_ * .125 - d * .014, p + d * .07 + sd_ * .11, .026, .022, wob=.004); prw = [(0, .037, 1), (.2, .036, 1), (.34, .035, .55), (.4, .034, 1), (.62, .031, 1), (.72, .029, .6), (.78, .027, 1), (.93, .021, .9), (1, .003, .2)]; vs = []
    for u, wd, nick in prw: x = p + d * (.08 + u * .98); vs += [x + sd_ * wd, x + n_ * .007, x - sd_ * wd * nick, x - n_ * .007]
    b.raw('iron.scale', vs, [(i * 4 + e, i * 4 + (e + 1) % 4, i * 4 + 4 + (e + 1) % 4, i * 4 + 4 + e) for i in range(len(prw) - 1) for e in range(4)], tint=.2)
    for sg in (1, -1): b.tube('glow.ember', [p + d * (.08 + u * .98) + n_ * sg * .0075 + sd_ * y for u, y in ((.5, .0), (.6, .008), (.7, -.004), (.8, .005), (.9, -.002), (.96, 0))], [.001, .0035 * fade, .005 * fade, .006 * fade, .006 * fade, .002], 5)
    place6(b, sheet=.009, sub=('bone', 'rag'), thick=('rag.char', I), flesh=(F,)); return 'N6_'


# ---------------------------------------------------------------- the stoker
STOKER = dict(pel=.88, leg=(.44, .44), arm=(.42, .4), hip=.17, sh=.35, spine=.46, shz=.12, neck=.58, head=.1, stance=.23, flat=.34, hunch=.27)
def stoker(ph=0, w=0, t=0, swing=0, dead=0, flinch=0):
    """Bent from a lifetime at the kiln mouth. It rakes in whatever still moves."""
    b = Build(53); r = b.r; F = 'flesh.stoker'; br = math.sin(t); s = swing; q = math.sin(T * ph) * w; m = dict(lean=.42 + .02 * br, nod=.0 + .03 * br, hl=(.3, .4, -.6), hr=(.34, -.54, -.22)); d = V((-.14, .02, 1)); pl = 0
    if w: m.update(lean=.5, side=-.06 * q, hl=(.3 - .17 * q, .4, -.58), hr=(.34 + .05 * q, -.54, -.24), nod=.05 + .05 * math.cos(2 * T * ph)); d = V((-.24, .02 + .05 * q, 1))
    if s:
        m.update(lean=track(s, (0, .42), (.18, .56), (.42, .02), (.56, .72), (.7, .62), (.82, .5), (1, .42)), twist=track(s, (0, 0), (.42, -.35), (.56, .22), (.75, .05), (1, 0)), crouch=track(s, (0, 0), (.18, .08), (.42, 0), (.57, .16), (.75, .1), (1, 0)), step=track(s, (0, 0), (.38, -.05), (.56, .24), (.8, .2), (1, 0)), nod=track(s, (0, 0), (.42, -.1), (.56, .05), (1, 0)),
                 hr=track(s, (0, (.34, -.54, -.22)), (.2, (.3, -.34, -.3)), (.42, (.12, -.3, .38)), (.5, (.4, -.2, .3)), (.56, (.5, -.14, -.12)), (.64, (.48, -.14, -.16)), (.8, (.16, -.3, -.2)), (1, (.34, -.54, -.22))))
        d = track(s, (0, (-.14, .02, 1)), (.2, (.1, .1, 1)), (.42, (-.62, .12, .78)), (.5, (.4, .1, .9)), (.56, (.86, .1, -.5)), (.8, (.86, .1, -.5)), (1, (-.14, .02, 1))); pl = track(s, (0, 0), (.5, 0), (.555, 1), (.8, 1), (.88, 0))
    if flinch: m.update(lean=.1, twist=.3, nod=-.3, side=.12, hr=(.3, -.4, -.2)); d = V((-.3, .1, 1))
    d = V(d).normalized(); LR = 1.5; j0 = rig(STOKER, ph, w, dead=dead, gait=.6, **m); d = aim(j0.arms[-1][2], d, LR, .07, pl); K = track(s, (0, 0), (.24, 1), (.8, 1), (.97, 0)) if s else 0
    j = grip(STOKER, m, d, .5, K, ph=ph, w=w, dead=dead, gait=.6, limp=.3); up, f, l = j.up, j.f2, j.l2; lag = V((-.07 * w, -.06 * j.lur, 0)) + V((track(s, (0, 0), (.3, .07), (.5, -.14), (.62, .16), (1, 0)), 0, 0)) * (s > 0)
    prof = [(-.14, 0, .15, .19), (-.02, .03, .19, .23), (.1, .06, .215, .245), (.24, .03, .225, .27), (.38, -.03, .235, .33), (.5, -.06, .22, .345), (.6, -.03, .165, .26), (.66, .04, .09, .12)]; at = shell(j, prof); rg = [[at(h, i / 22 * T) for i in range(22)] for h in [p[0] for p in prof]]; loft(b, F, rg, .4); [b.raw(F, x, [tuple(range(22))]) for x in (rg[0], rg[-1])]
    for sd in (1, -1):
        hip, k, a, pit = j.legs[sd]; b.tube(F, [hip + up * .02, hip.lerp(k, .4), k, k.lerp(a, .35), k.lerp(a, .85), a], [.125, .115, .085, .092, .062, .058], 11); d_ = feet(b, 'hide', a, pit, sd, 1.3)
        for u in (.3, .45, .6, .75, .9): x = limb(k, a, .092, .064); b.tube('rag.char', [x(u + .06 * math.sin(i / 10 * T), i / 10 * T, .006) for i in range(11)], [(.028, .009)] * 11, 6, .3 + .5 * u, cap=False)
        sh, el, hd = j.arms[sd]; Q = 1.12 if sd < 0 else 1; dn = (el - sh).normalized(); b.tube(F, [at(.46, sd * 1.1, -.17), sh - l * sd * .03], [.15, .105], 10); b.tube(F, [sh - dn * .125, sh - dn * .09, sh - dn * .02, sh.lerp(el, .16), sh.lerp(el, .36), sh.lerp(el, .75), el, el.lerp(hd, .3), el.lerp(hd, .85), hd], [.03, .085, .122 * Q, .128 * Q, .11 * Q, .08, .072, .094 * Q, .056, .05], 12); hand(b, F, el, hd, 1.55, .9 if K > .5 or sd < 0 else .4, 'dark')
        x = limb(el, hd, .092, .056); lame(b, 'hide', x, .42, .98, 2.6, .012, .01, 0, .4); [b.tube('leather', [x(u, i / 10 * T, .024) for i in range(11)], .009, 6, .8, cap=False) for u in (.52, .84)]
        b.tube(F, [at(.42, sd * .25, -.03), at(.4, sd * .62, .012), at(.46, sd * 1.05, -.02)], [.05, .07, .05], 9)
        for i in range(4): x = limb(sh, el, .125, .08); p = x(r.uniform(.1, .9), r.uniform(-1.5, 1.5), -.004); b.stone('gore.old', p, (.03, .022, .012), r.uniform(0, 3), 7)      # burns
    # hide apron, stiff with grease, slit and scorched at the hem
    kn = max(j.legs[1][1].x, j.legs[-1][1].x, j.legs[1][2].x * .8, j.legs[-1][2].x * .8); hem = .9 * (1 - .75 * ease(dead / .45)); as_ = fan(-1.25, 1.25, 15); rr = [[at(h, a * k_, o) for a in as_] for h, k_, o in ((.44, .42, .05), (.36, .5, .04), (.24, .8, .03), (.08, 1, .028), (-.04, 1.05, .035))]
    for k_ in (.25, .5, .75, 1): row = []; [row.append(p) for i, a in enumerate(as_) for p in (at(-.06, a * 1.06, .04) + V((0, a * .05 * k_, -k_ * hem * (1 - (.16 * abs(math.sin(i * 2.3)) + .1 * (i in (4, 5, 11))) * (k_ == 1)) * (.62 if i in (0, 14) else 1))) + lag * k_ * k_,)]; fr = max(0, 1 - abs(k_ - .5)) * max(0, kn + .13 - at(-.06, 0, .04).x) * (1 - dead); [setattr(p, 'x', p.x + fr * max(0, math.cos(as_[i] * .9)) + (.03 * math.sin(i * 1.7) + .02 * math.sin(i * 2.9 + 1)) * k_) for i, p in enumerate(row)]; [setattr(p, 'z', max(.02 + .006 * (i % 3), p.z)) for i, p in enumerate(row)]; rr.append(row)
    n = 15; b.raw('hide', [p for x in rr for p in x], [(i * n + k_, i * n + k_ + 1, i * n + n + k_ + 1, i * n + n + k_) for i in range(len(rr) - 1) for k_ in range(n - 1) if not (i >= 6 and k_ == 9) and not (i == 7 and k_ == 4)], [(i * .1, k_ * .06, 0) for i in range(len(rr)) for k_ in range(n)], .4)
    b.tube('leather', [at(.02 + .02 * math.sin(a), a, .045) for a in fan(0, T, 25)], [(.03, .012)] * 25, 6, .9, cap=False); [b.tube('leather', [at(.44, sd * .4, .055), at(.54, sd * .62, .03), at(.6, sd * 1.2, .02), at(.52, sd * 2.2, .03), at(.3, sd * 2.7, .03), at(.05, sd * 2.6, .04)], [(.026, .011)] * 6, 7, .7) for sd in (1, -1)]
    for i in range(16): a = lerp(1.35, 4.95, i / 15); strap(b, 'rag.char', at(-.02, a, .03), V((-math.sin(a), math.cos(a), r.gauss(0, .2))), r.uniform(.25, .6), r.uniform(.04, .08), lag + V((r.gauss(0, .02), 0, 0)), r.random(), .3, off=(math.cos(a) * .05, math.sin(a) * .05, 0))
    # iron hod on the back, still burning
    c = at(.4, math.pi, .13); ax = (up + f * .12).normalized(); bk = (ax * f.dot(ax) - f).normalized(); hod = lambda u, a, R: c + ax * u + (bk * math.cos(a) * .85 + l * math.sin(a) * 1.05) * R
    for u, R in ((-.2, .12), (-.02, .165), (.16, .2)): b.tube('iron.scale', [hod(u + .012 * math.sin(a * 2 + u * 9), a, R) for a in fan(0, T, 19)], [(.02, .01)] * 19, 6, .4, cap=False)
    for i in range(15): a = i / 15 * T; i != 4 and b.beam('iron.scale', hod(-.21, a, .115), hod(.15 + .04 * math.sin(i * 7), a + .04 * math.sin(i * 3), .2), .024, .01, wob=.004, tint=.5)
    out = 1 - .5 * ease(dead); b.tube('glow.ember', [hod(-.18, 0, 0), hod(-.05, 0, 0), hod(.1, 0, 0)], [.095, .13, .15], 12)
    for i in range(44): a = r.uniform(0, T); R = .165 * math.sqrt(r.random()); sz = r.uniform(.032, .062); k_ = r.random(); b.stone('glow.heart' if k_ < .12 * out else 'glow.ember' if k_ < .32 * out else 'char', hod(.12 + .07 * (1 - R / .17) + r.uniform(0, .03), a, R), (sz, sz * .9, sz), a, 6)
    # head: sacking hood, singed, tied over the mouth; two dull eyes
    H = j.H; b.tube(F, [at(.58, 0, -.1), H(-.05, 0, -.03)], [.12, .085], 10); b.tube(F, [H(-.09, 0, .03), H(-.03, 0, .035), H(.045, 0, .015), H(.09, 0, -.02)], [(.05, .05), (.09, .078), (.08, .068), (.05, .045)], 12); n = 22
    hood = [[H(x + .012 * math.sin(a * 5 + x * 30), math.cos(a) * ry * (1 + .05 * math.sin(a * 3)), z + math.sin(a) * rz * (1 + .06 * math.sin(a * 4 + 1))) for a in fan(-math.pi / 2, 1.5 * math.pi, n)] for x, z, ry, rz in ((.088, .03, .05, .05), (.082, .025, .078, .085), (.02, .025, .102, .118), (-.05, .02, .108, .125), (-.12, -.0, .1, .11), (-.17, -.05, .06, .07))]; loft(b, 'rag.char', hood, .55, close=False)
    b.tube('dark', [H(.07, 0, .032), H(.1, 0, .03)], [(.034, .056), (.03, .05)], 11); [b.tube('glow.ember', [H(.096, sd * .026, .035), H(.106, sd * .027, .034)], [.0105, .006], 6) for sd in (1, -1)]
    b.tube('hide', [H(.09, .06, -.03), H(.13, .03, -.045), H(.142, 0, -.05), H(.13, -.03, -.045), H(.09, -.06, -.03)], [(.022, .035)] * 5, 8, .3); [b.tube('rag.char', [H(-.12, sd * .06, -.0), H(-.0, sd * .115, -.03), H(.09, sd * .062, -.035)], .012, 6, .9) for sd in (1, -1)]
    for i in range(12): a = lerp(.6, 5.7, i / 11); strap(b, 'rag.char', H(-.03 + .05 * math.cos(a), math.sin(a) * .1, -.09), V((-math.sin(a), math.cos(a), 0)), r.uniform(.12, .26), .05, lag * .4, r.random(), .4, off=(math.cos(a) * .1, math.sin(a) * .12, 0))
    # the rake
    hd = j.arms[-1][2]; k = ease(max(0, dead - .06) / .42) ** 1.5; p = hd.lerp(V((.35, -.75, .04)), k); d = d.lerp(V((.97, .2, .0)), k); d = aim(p, d, LR, .07 if k < .5 else .05, pl); e = p + d * LR; sx = d.cross(V((0, 0, 1))); sx = (sx if sx.length > .25 else V((0, 1, 0))).normalized().lerp(l, .0); sx = (V((0, -1, 0)) - d * d.dot(V((0, -1, 0)))).normalized(); tn = sx.cross(d).normalized(); tn = tn if tn.z < 0 or (abs(d.z) > .75 and tn.x > 0) else -tn
    b.tube('iron.scale', [p - d * .72, p - d * .3, p + d * .3 + sx * .008, p + d * .9 - sx * .008, e], [.019, .02, .021, .02, .024], 8, .4); b.tube('rag.char', [p - d * .1, p + d * .09], .029, 8, .6); b.tube('rag.char', [p + d * .4, p + d * .6], .029, 8, .4); b.tube('iron.scale', [p - d * .72, p - d * .78 + tn * .04, p - d * .74 + tn * .09, p - d * .67 + tn * .06], .014, 6)
    b.beam('iron.scale', e - sx * .25, e + sx * .27, .045, .035, wob=.006, tint=.3); [b.beam('iron.scale', p + d * (LR - .24), e + sx * y, .02, .016, wob=.003) for y in (-.17, .17)]
    for i in range(7): y = lerp(-.235, .255, i / 6); i != 4 and b.tube('iron.scale' if k_ else 'iron.scale', [e + sx * y, e + sx * y + tn * .1, e + sx * (y + .012 * math.sin(i * 5)) + tn * (.19 - .03 * (i in (1, 6))) - d * .035], [.02, .016, .005], 6, .3); i in (2, 3) and b.tube('glow.ember', [e + sx * y + tn * .115 - d * .008, e + sx * y + tn * .185 - d * .036], [.0165, .006], 6)
    place6(b, sheet=.012, sub=('bone', 'rag', 'hide', 'leather'), thick=('rag.char', 'hide'), flesh=(F,)); return 'N6_'


# ---------------------------------------------------------------- the kilnfather
KILN = dict(pel=1.3, leg=(.66, .64), arm=(.6, .58), hip=.25, sh=.5, spine=.74, shz=.18, neck=.96, head=.13, stance=.36, flat=.46, hunch=.2)
def kilnfather(ph=0, w=0, t=0, swing=0, dead=0, flinch=0):
    """The one who lit the kiln, and who was shut inside it. The fire never went out."""
    b = Build(57); r = b.r; F, I = 'flesh.kiln', 'iron.plate'; br = math.sin(t); s = swing; q = math.sin(T * ph) * w; fade = 1 - .7 * ease(max(0, dead - .3) / .7); pl = 0
    m = dict(lean=.16 + .02 * br, nod=.12 + .03 * br, hl=(.3, .56, -.72 + .012 * br), hr=(.26, -.56, -.62 + .012 * br)); d = V((.3, -.42, -.8)); pl = 1
    if w: m.update(lean=.24, side=-.07 * q, hl=(.24 - .2 * q, .56, -.7), hr=(.1 + .08 * q, -.58, -.64), nod=.16 + .05 * math.cos(2 * T * ph)); d = V((-.85, -.42 - .08 * q, -.8))
    if s:
        m.update(lean=track(s, (0, .16), (.18, .34), (.42, -.2), (.56, .8), (.72, .84), (1, .16)), twist=track(s, (0, 0), (.2, -.3), (.42, -.5), (.56, .3), (.72, .34), (1, 0)), crouch=track(s, (0, 0), (.2, .14), (.42, .0), (.57, .3), (.74, .3), (1, 0)), step=track(s, (0, 0), (.38, -.1), (.56, .4), (.8, .36), (1, 0)), nod=track(s, (0, .12), (.42, -.15), (.57, .2), (1, .12)),
                 hr=track(s, (0, (.26, -.56, -.62)), (.2, (.0, -.62, -.42)), (.42, (.04, -.4, .82)), (.5, (.55, -.25, .7)), (.56, (.76, -.06, -.62)), (.72, (.74, -.06, -.66)), (1, (.26, -.56, -.62))))
        d = track(s, (0, (.3, -.42, -.8)), (.2, (-.6, -.5, -.5)), (.31, (-.85, -.5, .25)), (.42, (-.72, -.1, .7)), (.5, (.45, .0, .9)), (.56, (.8, .06, -.6)), (.74, (.8, .06, -.6)), (.88, (.4, -.4, -.8)), (1, (.3, -.42, -.8))); pl = track(s, (0, 1), (.12, 0), (.5, 0), (.555, 1), (.76, 1), (.84, .3), (1, 1))
    if flinch: m.update(lean=-.08, twist=.22, nod=-.2, side=.08, hr=(.2, -.66, -.36)); d = V((-.1, -.5, -.85)); pl = 0
    d = V(d).normalized(); K = track(s, (0, 0), (.24, 1), (.76, 1), (.97, 0)) if s else 0; sl = .34 * (1 - K); LS = 1.05 + sl; j0 = rig(KILN, ph, w, dead=dead, gait=1.25, **m); d = aim(j0.arms[-1][2], d, LS, .17, pl)
    j = grip(KILN, m, d, -.52, K, ph=ph, w=w, dead=dead, gait=1.25, limp=.2, wide=.06); up, f, l = j.up, j.f2, j.l2; lag = V((-.1 * w, -.09 * j.lur, 0)) + V((track(s, (0, 0), (.3, .1), (.5, -.24), (.63, .26), (.75, -.05), (1, 0)), 0, 0)) * (s > 0)
    prof = [(-.2, 0, .2, .27), (-.04, .03, .26, .32), (.14, .08, .31, .35), (.34, .08, .33, .38), (.56, .03, .34, .45), (.76, -.03, .32, .48), (.9, -.05, .25, .36), (1.0, .06, .15, .19)]; at = shell(j, prof)
    def at(h, a, out=0, _s=at): t_ = max(0, min(1, h / .7)); k = [p for p in prof if p[0] <= h][-1:] or [prof[0]]; k = k[0]; nx = prof[min(len(prof) - 1, prof.index(k) + 1)]; u = 0 if nx is k else max(0, min(1, (h - k[0]) / (nx[0] - k[0]))); f0, dx, dy = [lerp(k[i], nx[i], u) for i in (1, 2, 3)]; fw, lf = j.fw.lerp(j.f2, t_), j.lf.lerp(j.l2, t_); return j.pel + j.up * h + fw * (f0 + math.cos(a) * (dx + out)) + lf * math.sin(a) * (dy + out)
    n = 26; rg = [[at(h, i / n * T) for i in range(n)] for h in [p[0] for p in prof]]; loft(b, F, rg, .4); [b.raw(F, x, [tuple(range(n))]) for x in (rg[0], rg[-1])]
    # the kiln in the belly: iron frame let into him, bars, fire behind
    sheetm(b, 'glow.ember', at, fan(.12, .5, 6), fan(-.52, .52, 9), .012)
    for i in range(20): h, a = r.uniform(.12, .32), r.uniform(-.48, .48); sz = r.uniform(.03, .055); k_ = r.random(); b.stone('glow.heart' if k_ < .45 * fade else 'char', at(h, a, .02), (sz, sz, sz), a, 6)
    for i in range(5): fissure(b, at, .36 + .02 * i, -.4 + .2 * i, .16, 710 + i, .02, .36, mat='glow.heart', fade=fade)
    fr = [(.08, a) for a in fan(-.6, .6, 9)] + [(h, .62) for h in fan(.14, .5, 5)] + [(.56 + .05 * math.cos(a * 2.4), a) for a in fan(.56, -.56, 9)] + [(h, -.62) for h in fan(.5, .14, 5)]; b.tube('iron.scale', [at(h, a, .035) for h, a in fr + fr[:1]], [(.042, .036)] * (len(fr) + 1), 7, .4, cap=False); rivets(b, [at(h, a, .078) for h, a in fr[::2]], .02)
    for i in range(5): a = -.42 + .21 * i; i != 3 and b.tube('iron.scale', [at(.09, a, .05), at(.3, a + .03 * math.sin(i * 4), .068), at(.55, a, .05)], .017, 7, .5)
    b.tube('iron.scale', [at(.09, .21, .05), at(.22, .24, .09), at(.3, .32, .15)], .017, 7, .5); b.tube('iron.scale', [at(.33, a, .072) for a in fan(-.58, .58, 7)], .016, 7, .3)
    for k_, (h, a, L) in enumerate(((.62, .3, .4), (.64, -.4, .42), (.35, 1.1, .4), (.3, -1.15, .42), (.7, 1.3, .35), (.6, 3.3, .5), (.35, 2.7, .45), (.75, 2.4, .4), (.5, 4.1, .45), (.05, .9, .3), (.82, -.1, .3), (.15, 3.6, .4))): fissure(b, at, h, a, L, 730 + k_, .017, .4, fade=fade)
    for sd in (1, -1):
        hip, k, a, pit = j.legs[sd]; b.tube(F, [hip + up * .03, hip.lerp(k, .4), hip.lerp(k, .85), k, k.lerp(a, .32), k.lerp(a, .85), a], [.19, .185, .135, .128, .142, .094, .088], 13); feet(b, F, a, pit, sd, 1.75); sn = limb(k, a, .135, .092); th = limb(hip, k, .19, .13)
        lame(b, I, sn, .1, .9, 1.35, .024, .016, 0, .4, ((0, 0), (0, 1), (3, 7)) if sd > 0 else ((3, 0), (3, 1), (3, 2), (2, 0))); [b.tube('leather', [sn(u, i / 12 * T, .042) for i in range(13)], [(.018, .009)] * 13, 6, .9, cap=False) for u in (.3, .75)]; fissure(b, th, .3, 1.2 * sd, .36, 760 + sd, .015, .17, .66, fade=fade); fissure(b, th, .6, -.6 * sd, .3, 763 + sd, .013, .15, .66, fade=fade)
        b.tube('iron.scale', [sn(.93, i / 14 * T, .02) for i in range(15)], [(.04, .02)] * 15, 7, .4, cap=False)
        sh, el, hd = j.arms[sd]; Q = 1.1 if sd < 0 else 1; dn = (el - sh).normalized(); b.tube(F, [at(.74, sd * 1.1, -.24), sh - l * sd * .04], [.23, .16], 10); b.tube(F, [sh - dn * .185, sh - dn * .13, sh - dn * .03, sh.lerp(el, .16), sh.lerp(el, .36), sh.lerp(el, .75), el, el.lerp(hd, .3), el.lerp(hd, .85), hd], [.04, .125, .18 * Q, .19 * Q, .165 * Q, .12, .11, .145 * Q, .088, .078], 13); hand(b, F, el, hd, 2.25, .9 if K > .5 or sd < 0 else .4, 'dark'); ua, fa = limb(sh, el, .175, .115), limb(el, hd, .14, .085)
        [fissure(b, ua, .2 + .3 * i, 1.4 * i - 1.2, .32, 770 + i + 5 * sd, .015, .16, .6, fade=fade) for i in range(3)]; b.tube(F, [at(.62, sd * .2, -.04), at(.6, sd * .62, .02), at(.7, sd * 1.05, -.03)], [.08, .11, .08], 10)
        # shackles, their chains torn from the wall
        lame(b, 'iron.scale', fa, .66, .95, 3.1, .02, .012, 0, .3); rivets(b, [fa(.8, x, .045) for x in (-.7, .0, .7)], .02); c = fa(.8, math.pi * .5 * sd, .05); L = .62 if sd > 0 else .4; pts = [c]
        for i in range(1, 8): u = i / 7; p = c + lag * 2.2 * u * u + V((.02 * math.sin(t + u * 3), .02 * sd * u, -L * u)); over = max(0, .04 - p.z); p.z = max(.04, p.z); p.x -= over * .9; pts.append(p)
        chain3(b, pts, 1.5)
        if sd > 0:                                              # boiler plate on the left shoulder
            c = sh + up * .0
            for i in range(3): cc = c - up * .115 * i + l * .03; R = .215 - .008 * i; loft(b, I, [[cc + (f * math.sin(u_) * 1.1 + l * math.cos(u_)) * R * k_ + up * z_ for u_ in (fan(-1.8, 1.8, 13) if i else fan(-math.pi, math.pi, 13))] for k_, z_ in (((.08, .235), (.7, .19), (1.08, .05)) if i == 0 else ((.98, .07), (1.07, .0), (1.13, -.05)))], .3 + .2 * i, close=False); rivets(b, [cc + (f * math.sin(u_) * 1.1 + l * math.cos(u_)) * R * 1.09 + up * (.045 if i == 0 else -.02) for u_ in fan(-1.5, 1.5, 6)], .02)
    # yoke of chains over the shoulders, crossed on the chest
    for ofs, sgn in ((0, 1), (.07, 1), (.03, -1)): chain3(b, [at(.12, sgn * -1.1, .03)] + [at(h + ofs, sgn * a, .045) for h, a in ((.36, -.9), (.62, -.45), (.74, .15), (.84, .8), (.93, 1.25), (.86, 2.1), (.6, 2.8), (.3, 3.5), (.12, 4.2), (.05, 5.1))], 1.75)
    chain3(b, [at(.12, -1.1, .03), at(-.05, -.95, .07) + lag * .3, at(-.18, -.8, .12) + lag, at(-.32, -.9, .12) + lag * 1.6, at(-.5, -.95, .1) + lag * 2][:5] if dead < .3 else [at(.12, -1.1, .03), at(-.05, -.95, .07)], 1.5)
    # iron belt and scorched apron
    b.tube('iron.scale', [at(-.02 + .02 * math.sin(a), a, .025) for a in fan(0, T, 27)], [(.06, .022)] * 27, 7, .3, cap=False); rivets(b, [at(-.02 + .02 * math.sin(a), a, .05) for a in fan(-1.4, 1.4, 9)], .02)
    for i in range(38): a = i / 38 * T + r.gauss(0, .06); front = math.cos(a) > .3; L = (r.uniform(.6, .86) if front else r.choice((.35, .5, .75))) * r.uniform(.85, 1.1); strap(b, 'hide' if front else 'rag.char', at(-.05, a, .03 + .02 * (i % 2)), V((-math.sin(a), math.cos(a), r.gauss(0, .12))), L, r.uniform(.06, .12), lag * 1.1 + V((r.gauss(0, .03), r.gauss(0, .03), 0)), r.random(), .4, n=5, off=(math.cos(a) * (.16 if front else .08) + (.08 if front else 0), math.sin(a) * .09, 0))
    # iron collar and mask
    b.tube('iron.scale', [at(.93 + .035 * math.cos(a), a, .0) for a in fan(0, T, 21)], [(.06, .035)] * 21, 7, .5, cap=False); Z = 1.55; H = lambda x, y, z, _h=j.H: _h(x * Z, y * Z, z * Z); b.tube(F, [at(.9, 0, -.16), H(-.03, 0, -.05)], [.17, .13], 11); b.tube(F, [H(-.1, 0, .03), H(-.04, 0, .035), H(.04, 0, .02), H(.08, 0, -.02)], [(.05 * Z, .05 * Z), (.088 * Z, .076 * Z), (.08 * Z, .066 * Z), (.05 * Z, .045 * Z)], 13)
    M = 'iron.mask'; ys = fan(-1.35, 1.35, 13); rows = [(.125, .062, .066), (.09, .098, .09), (.05, .108, .098), (.022, .11, .099), (-.02, .112, .097), (-.07, .112, .09), (-.115, .106, .078), (-.15, .092, .06)]; vs = [H(math.cos(a) * rx + (.016 if abs(a) < .15 and k_ in (3, 4) else 0), math.sin(a) * ry, z + .008 * math.sin(a * 3 + k_)) for k_, (z, rx, ry) in enumerate(rows) for a in ys]; hole = lambda k_, i: (k_ == 2 and i in (2, 3, 4, 7, 8, 9)) or (k_ == 5 and 3 <= i <= 8)
    b.raw(M, vs, [(k_ * 13 + i, k_ * 13 + i + 1, k_ * 13 + 14 + i, k_ * 13 + 13 + i) for k_ in range(7) for i in range(12) if not hole(k_, i)], [(k_ * .06, i * .05, 0) for k_ in range(8) for i in range(13)], .4)
    b.tube('dark', [H(.05, 0, .035), H(.085, 0, .035)], [(.03 * Z, .085 * Z), (.026 * Z, .072 * Z)], 10); [b.tube('glow.heart', [H(.09, sd * .025, .035), H(.088, sd * .045, .037), H(.075, sd * .064, .037)], [.007 * Z * fade, .0125 * Z * fade, .006 * Z * fade], 7) for sd in (1, -1)]
    b.tube('glow.ember', [H(.04, 0, -.092), H(.092, 0, -.092)], [(.024 * Z, .05 * Z), (.02 * Z, .042 * Z)], 10); [b.tube('iron.scale', [H(.112 - abs(y) * .25, y, -.062), H(.112 - abs(y) * .3, y, -.122)], .0075 * Z, 6) for y in (-.045, -.027, -.009, .011, .046)]
    b.beam('iron.scale', H(.11, .004, .125), H(.123, 0, .03), .022 * Z, .012 * Z, tint=.5); b.tube('iron.scale', [H(math.cos(a) * .105 - .003, math.sin(a) * .1, .062 + .01 * math.sin(a)) for a in fan(0, T, 21)], [(.013 * Z, .006 * Z)] * 21, 6, .4, cap=False); rivets(b, [H(math.cos(a) * .1, math.sin(a) * .088, -.135) for a in fan(-1.1, 1.1, 6)] + [H(math.cos(a) * .117, math.sin(a) * .107, .062) for a in fan(-1.2, 1.2, 6)], .0145)
    fissure(b, limb(H(0, 0, -.06), H(0, 0, .13), .13, .1), .75, 2.4, .3, 790, .015, .13, .3, fade=fade)
    # the sledge
    hd = j.arms[-1][2]; k = ease(max(0, dead - .05) / .4) ** 1.6; p = hd.lerp(V((.5, -1.0, .1)), k); d = aim(p, d.lerp(V((.9, -.3, -.0)), k), LS, .17, pl * (1 - k)); sx = V((1, 0, 0)).cross(d) if abs(d.x) < .75 else V((0, 0, 1)).cross(d); sx = V((0, -1, 0)).lerp(V((0, 0, 1)), k); sx = sx - d * d.dot(sx); sx.normalize(); fx = sx.cross(d).normalized(); e = p + d * LS
    b.tube('char', [p - d * (.72 - sl), p - d * .2, p + d * .4 + sx * .008, e], [.036, .034, .036, .04], 9, .3); [b.tube('hide', [p + d * (u - .09), p + d * (u + .09)], .045, 9, .4) for u in (sl, sl - .52)]; b.tube('iron.scale', [p - d * (.74 - sl), p - d * (.69 - sl)], .046, 9)
    hx = lambda u, v, z_: e + fx * u + sx * v + d * z_; prs = [(-.27, .125), (-.225, .148), (-.12, .128), (.12, .128), (.225, .15), (.28, .13)]; n = 8; vs = [hx(u, math.cos(a) * R * 1.12, math.sin(a) * R * 1.12) for u, R in prs for a in (i / n * T + T / 16 for i in range(n))]; b.raw('iron.mask', vs, [(i * n + v, i * n + (v + 1) % n, i * n + n + (v + 1) % n, i * n + n + v) for i in range(5) for v in range(n)] + [tuple(range(n)), tuple(range(5 * n, 6 * n))], None, .3)
    for u in (-.17, .17): b.tube('iron.scale', [hx(u, math.cos(a) * .152, math.sin(a) * .152) for a in fan(0, T, 17)], [(.024, .014)] * 17, 6, .4, cap=False)
    b.tube('iron.scale', [e + d * .12, e + d * .18], [.05, .042], 8); hsurf = lambda u, a, o=0: hx(u, math.cos(a) * (.142 + o), math.sin(a) * (.142 + o)); [fissure(b, hsurf, .2 if i < 2 else -.2, 1.5 * i, .1, 800 + i, .013, .14, fade=fade) for i in range(4)]
    place6(b, sheet=.018, sub=('bone', 'rag', 'hide', 'leather'), thick=('rag.char', 'hide', I, M), flesh=(F,)); return 'N6_'


SETS_F3 = dict(ashen=lambda: films6('ashen', life(ashen, 3.5, 4.8, 4.2), 1.9, top=340, foot=170, hmax=2.6, q=78, qn=81),
               stoker=lambda: films6('stoker', life(stoker, 3.2, 5.2, 4.4), 1.8, top=340, foot=180, hmax=3.6, q=78, qn=80, ppm=100),
               kilnfather=lambda: films6('kilnfather', life(kilnfather, 4.4, 6.0, 6.2), 1.9, top=350, foot=200, hmax=4.2, q=80, qn=81, ppm=85))
