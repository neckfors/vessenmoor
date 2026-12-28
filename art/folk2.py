"""The dead of level two: the drowned, the wretch and the abbess. Same axes as folk.py: +X forward, +Y left, Z up. Loaded by bake6.py."""
from types import SimpleNamespace as NS
CLOTHS.update({'habit': ((.007, .009, .010), (.045, .052, .050)), 'veil': ((.05, .055, .045), (.24, .25, .20))})
SMOOTH = tuple(SMOOTH) + ('habit', 'veil')


def track(q, *keys):
    """Value at q from (time, value) keys, slowing into and out of each."""
    if q <= keys[0][0]: return V(keys[0][1]) if isinstance(keys[0][1], tuple) else keys[0][1]
    for (t0, a), (t1, c) in zip(keys, keys[1:]):
        if q <= t1: k = ease((q - t0) / (t1 - t0)); return vlerp(a, c, k) if isinstance(a, tuple) else lerp(a, c, k)
    return V(keys[-1][1]) if isinstance(keys[-1][1], tuple) else keys[-1][1]


def rig(S, ph=0, w=0, lean=.1, twist=0, side=0, crouch=0, hl=(.2, .3, -.45), hr=(.2, -.3, -.45), nod=.1, look=0, dead=0, gait=.7, limp=0, wide=.02, elbow=(-.5, .7, -.5), step=0):
    """Joints of an upright figure. dead 0..1: the knees give, then it goes down on its face."""
    kneel, fall = ease(dead / .42), max(0, min(1, (dead - .34) / .36)) ** 2; bump = math.sin(max(0, min(1, (dead - .7) / .22)) * math.pi) * .035
    lur = math.sin(T * ph) * w; l1, l2 = S['leg']; z = S['pel'] - .03 * w - math.cos(2 * T * ph) * .02 * w - crouch; z = lerp(lerp(z, .09 + l1 * .9, kneel), S['flat'] + bump, fall)
    pel = V((.08 * kneel + .3 * fall + step * .5, lur * .045, z)); ln = lerp(lean + .3 * kneel, 1.5, fall); up = V((math.sin(ln), side + lur * .07, math.cos(ln))).normalized(); fw = V((math.cos(ln), 0, -math.sin(ln))); lf = up.cross(fw).normalized(); fw = lf.cross(up)
    tw = lur * .2 + twist; rt = Matrix.Rotation(tw, 3, up); f2, l2_ = rt @ fw, rt @ lf; chest = pel + up * S['spine']; neck = pel + up * S['neck'] + f2 * S.get('hunch', .03); j = NS(pel=pel, up=up, fw=fw, lf=lf, f2=f2, l2=l2_, chest=chest, neck=neck, lur=lur, legs={}, arms={}, ln=ln)
    for sd in (1, -1):
        x, fz, pit = foot(ph + (0 if sd > 0 else .5)); lift = (fz - .09) * w * (1 - limp * (sd < 0)); an = V((x * w * gait + sd * (wide + .05) * (1 - w) + (step if sd < 0 else 0), sd * S['stance'], .08 + max(0, lift))); pit *= w * .8
        an = an.lerp(V((pel.x - .36, sd * S['stance'], .08)), kneel); an = an.lerp(V((pel.x - (l1 + l2) * .93, sd * (S['stance'] + .06), .07)), fall); hip = pel + lf * sd * S['hip'] - up * .03; j.legs[sd] = (hip, ik(hip, an, l1, l2, V((1, sd * .3, 0)).lerp(V((.1, sd * .6, -.4)), fall)), an, pit - 1.0 * kneel)
        h = V(hl if sd > 0 else hr); rz = Matrix.Rotation(tw, 3, 'Z'); sh = chest + up * S['shz'] + l2_ * sd * S['sh']; hd = chest + rz @ h; hd = hd.lerp(V((chest.x + .2 + .12 * sd, sd * (S['sh'] + .16), .07)), max(fall, 0)); hd.z = max(.06, hd.z); a1, a2 = S['arm']; d = hd - sh
        if d.length > (a1 + a2) * .985: hd = sh + d.normalized() * (a1 + a2) * .985
        j.arms[sd] = (sh, ik(sh, hd, a1, a2, V((elbow[0], sd * elbow[1], elbow[2]))), hd)
    hm = Matrix.Translation(neck + up * S['head'] + f2 * .03) @ Euler((side + lur * .06, nod + ln * .55, tw * .6 + look)).to_matrix().to_4x4(); j.H = lambda x, y, z: hm @ V((x, y, z)); j.hm = hm; return j


def shell(j, prof):
    """Body surface from (height along the spine, forward shift, depth, width). Returns ring points and a lookup for things lying on it."""
    def at(h, a, out=0):
        for p, q in zip(prof, prof[1:]):
            if h <= q[0] or q is prof[-1]: k = max(0, min(1, (h - p[0]) / (q[0] - p[0]))); f, dx, dy = [lerp(p[i], q[i], k) for i in (1, 2, 3)]; break
        t = max(0, min(1, h / .4)); fw, lf = j.fw.lerp(j.f2, t), j.lf.lerp(j.l2, t); return j.pel + j.up * h + fw * (f + math.cos(a) * (dx + out)) + lf * math.sin(a) * (dy + out)
    return at


def place6(b, sheet=.006, **k):
    for o in place(b, 'N6_', Matrix(), **k):
        for m in o.modifiers:
            if m.type == 'SOLIDIFY': m.thickness = sheet; m.offset = 0


def strap(b, mat, p, d, L, w, sway=(0, 0, 0), tint=None, tear=.4, n=4, floor=.012, off=(0, 0, 0)):
    """A torn strip of cloth: p top middle, d its width direction."""
    r = b.r; p, d = V(p), V(d).normalized(); k0 = r.uniform(tear, 1); k1 = r.uniform(.3, .9); rg = []
    for i in range(n + 1): k = i / n; q = p + V(off) * k + V(sway) * k * k; q.z -= L * k; e = d * w * (1 - .25 * k); a, c = q - e, q + e; c.z += L * (1 - k0) * k; a.z, c.z = max(floor, a.z), max(floor, c.z); rg.append([a, a.lerp(c, .5) + V(off).normalized() * .012 * math.sin(k * 5), c])
    loft(b, mat, rg, tint, close=False)


def hand(b, mat, el, hd, size=1, curl=.5, nails='dark', spread=1, fwd=None):
    """Palm and four fingers and a thumb, bent by curl."""
    d = (hd - el).normalized(); s = d.cross(V((0, 0, 1))); s = (s if s.length > .1 else V((0, 1, 0))).normalized(); n = s.cross(d).normalized(); n = n if fwd is None or n.dot(V(fwd)) < 0 else -n; Z = size
    b.tube(mat, [hd - d * .02 * Z, hd + d * .035 * Z, hd + d * .08 * Z], [(.024 * Z, .032 * Z), (.022 * Z, .044 * Z), (.016 * Z, .04 * Z)], 8)
    for i in range(5):
        o = (i - 1.6) * .022 * Z * spread; p = hd + d * .075 * Z + s * o if i < 4 else hd + d * .02 * Z - s * .045 * Z; dd = (d + s * (o * 6 if i < 4 else -.9)).normalized(); L = (.048, .055, .052, .042, .045)[i] * Z; q = p + dd * L - n * L * curl * .6; e = q + dd * L * (1 - curl) - n * L * curl * 1.1
        b.tube(mat, [p, q, e], [.0135 * Z, .0115 * Z, .008 * Z], 6)
        if nails: b.tube(nails, [e - (e - q) * .2, e + (e - q).normalized() * .022 * Z], [.007 * Z, .002 * Z], 5)


def corpse(name, lo, hi, vein, blot, wet=.3, rot=.6):
    g = named(name); p = g.n('TexCoord').outputs['Object']; a, f = g.noise(p, 7, 6, .65), g.noise(p, 48, 4); v = g.ramp(g.math('ABSOLUTE', g.math('SUBTRACT', g.noise(p, 11, 3), .5)), .02, 0)
    col = g.mix(g.ramp(a, .34, .66), lo, hi); col = g.mix(g.math('MULTIPLY', v, .5), col, vein); col = g.mix(g.math('MULTIPLY', g.ramp(g.noise(p, 4.2, 5), .54, .66), rot), col, blot); g.surface(col, g.math('ADD', wet, g.math('MULTIPLY', f, .3)), g.bump(g.math('ADD', f, a), .6, .012))


def folk2_materials():
    corpse('flesh.drowned', (.036, .048, .036), (.150, .172, .122), (.012, .022, .024), (.036, .022, .032)); corpse('flesh.wretch', (.034, .034, .028), (.150, .138, .102), (.026, .010, .010), (.055, .012, .008), rot=.85); corpse('flesh.abbess', (.026, .036, .032), (.105, .125, .104), (.010, .018, .022), (.014, .020, .018), rot=.6); corpse('gore.old', (.010, .003, .003), (.075, .016, .012), (.004, .002, .003), (.016, .010, .007), wet=.15); corpse('iron.wet', (.010, .009, .008), (.060, .034, .020), (.006, .006, .006), (.020, .026, .022), wet=.35)
    for name, lo, hi, dirt, sc in (('rag.wet', (.006, .006, .005), (.046, .038, .025), (.012, .020, .009), 7), ('veil', (.018, .022, .017), (.088, .094, .070), (.010, .016, .008), 5), ('habit', (.004, .005, .006), (.034, .040, .038), (.010, .018, .010), 6)):
        g = named(name); p, pc = g.n('TexCoord').outputs['Object'], g.attr('pc'); a = g.noise(g.scale(p, (1.6, 1.6, .35)), sc, 6, .7); f = g.noise(p, 70, 3); th = g.noise(g.scale(p, (1, 1, .12)), 46, 3)
        col = g.mix(g.ramp(a, .34, .68), lo, hi); col = g.mix(g.math('MULTIPLY', g.ramp(g.noise(p, 4, 5), .5, .66), .75), col, dirt); col = g.mix(g.math('MULTIPLY', g.ramp(th, .52, .7), .4), col, lo); g.surface(col, g.math('ADD', .4, g.math('MULTIPLY', a, .4)), g.bump(g.math('ADD', g.math('MULTIPLY', th, 1.4), f), .8, .012))
    emis('glow.drown', (.42, .85, .72), 9)


# ---------------------------------------------------------------- the drowned
DROWN = dict(pel=.84, leg=(.4, .42), arm=(.33, .33), hip=.125, sh=.25, spine=.4, shz=.09, neck=.57, head=.1, stance=.19, flat=.27, hunch=.08)
def drowned(ph=0, w=0, t=0, swing=0, dead=0, flinch=0):
    b = Build(31); r = b.r; F = 'flesh.drowned'; br = math.sin(t); s = swing; m = dict(lean=.2 + .02 * br, nod=.25 + .04 * br, hl=(.2, .33, -.47), hr=(.16, -.35, -.49))
    if w: q = math.sin(T * ph); m.update(lean=.24, side=-.07 * q, hl=(.26 - .1 * q, .32, -.42), hr=(.16 + .1 * q, -.36, -.47), nod=.3 + .08 * math.cos(2 * T * ph))
    if s: m.update(lean=track(s, (0, .2), (.2, .3), (.42, -.24), (.56, .72), (.68, .8), (1, .2)), twist=track(s, (0, 0), (.42, -.5), (.56, .4), (.7, .45), (1, 0)), crouch=track(s, (0, 0), (.2, .07), (.42, 0), (.58, .15), (.72, .16), (1, 0)), hr=track(s, (0, (.16, -.35, -.49)), (.2, (.05, -.42, -.42)), (.42, (-.12, -.36, .5)), (.56, (.62, .02, -.34)), (.68, (.52, .1, -.52)), (1, (.16, -.35, -.49))), hl=track(s, (0, (.2, .33, -.47)), (.42, (.12, .38, .36)), (.57, (.6, .16, -.34)), (.7, (.5, .22, -.52)), (1, (.2, .33, -.47))), nod=track(s, (0, .25), (.42, -.2), (.58, .3), (1, .25)), step=track(s, (0, 0), (.4, -.04), (.56, .16), (.75, .16), (1, 0)))
    if flinch: m.update(lean=-.16, twist=.3, nod=-.2, side=.12, hl=(.3, .42, -.2), hr=(.02, -.45, -.3))
    j = rig(DROWN, ph, w, dead=dead, gait=.5, limp=.7, **m); up, f, l = j.up, j.f2, j.l2; slosh = .012 * math.sin(2 * T * ph + 1) * w + .008 * br + .03 * math.sin(max(0, s - .56) * 22) * (s > .56) * (1 - s)
    prof = [(-.14, 0, .12, .16), (-.04, .02, .175, .205), (.08, .065 + slosh, .225, .24), (.2, .075 + slosh, .235, .25), (.33, .045, .2, .235), (.45, .02, .16, .235), (.53, .02, .11, .16), (.58, .04, .07, .085)]; at = shell(j, prof)
    loft(b, F, [[at(h, i / 20 * T) for i in range(20)] for h in [p[0] for p in prof]], .4); [b.raw(F, [at(h, i / 20 * T) for i in range(20)], [tuple(range(20))]) for h in (-.14, .58)]
    for sd in (1, -1):
        b.tube(F, [at(.42, sd * .9, -.05), at(.36, sd * .55, .0), at(.33, sd * .3, -.03)], [.05, .072, .03], 9); b.tube(F, [at(.06, sd * (.3 + i * .3), .012 - .02 * (i in (0, 5))) for i in range(6)], .03, 7)      # sagging breast, roll of fat
        hip, k, a, pit = j.legs[sd]; Q = 1 + .12 * (sd > 0); b.tube(F, [hip + up * .02, hip.lerp(k, .35), hip.lerp(k, .85), k, k.lerp(a, .4), k.lerp(a, .85), a], [.125, .125 * Q, .095, .085, .092 * Q, .062, .055], 12)
        d = V((math.cos(pit), sd * .22, math.sin(pit) * .8)); dn = V((0, 0, -1)); b.tube(F, [a - d * .07 + dn * .025, a + d * .04 + dn * .025, a + d * .14 + dn * .045, a + d * .2 + dn * .055], [.045, .058, (.03, .058), (.014, .045)], 9)
        s_, el, hd = j.arms[sd]; b.tube(F, [at(.52, sd * .5, -.06), s_ - l * sd * .06 + up * .025, s_ - l * sd * .01 - up * .015, s_.lerp(el, .5), el, el.lerp(hd, .35), el.lerp(hd, .9), hd], [.06, .095, .102, .084, .062, .072 * Q, .046, .042], 11); hand(b, F, el, hd, 1.25, .55, 'dark')
    H = j.H; b.tube(F, [j.neck - up * .08, H(-.03, 0, -.04)], [.085, .08], 10); b.tube(F, [H(-.1, 0, .03), H(-.06, 0, .035), H(.0, 0, .035), H(.06, 0, .02), H(.09, 0, .0)], [(.04, .04), (.085, .08), (.1, .09), (.082, .08), (.045, .05)], 14)
    b.tube(F, [H(0, .085, -.05), H(.05, .06, -.09), H(.075, 0, -.115), H(.05, -.06, -.09), H(0, -.085, -.05)], [.035, .04, .034, .038, .034], 9); b.tube(F, [H(.085, 0, .025), H(.115, .004, -.012)], [.014, .02], 7)
    for sd in (1, -1): b.tube('dark', [H(.07, sd * .038, .022), H(.098, sd * .038, .02)], [.024, .017], 9); b.tube('glow.drown', [H(.088, sd * .038, .02), H(.101, sd * .038, .02)], [.009, .005], 6)
    b.tube('dark', [H(.075, .002, -.058), H(.112, .002, -.062)], [(.03, .034), (.024, .028)], 9); [b.tube('bone', [H(.108, y, -.04), H(.11, y, -.056)], [.006, .003], 5) for y in (-.018, .004, .015)]
    lag = V((-.05 * w, -.05 * j.lur, 0)) + V((track(s, (0, 0), (.3, .06), (.5, -.16), (.62, .16), (1, 0)), 0, 0)) * (s > 0)
    for i in range(26): a = r.uniform(.9, 5.4); p = H(math.cos(a) * .075 - .01, math.sin(a) * .078, .085 - .02 * r.random()); o = H(math.cos(a) * .11 - .01, math.sin(a) * .11, .03) - p; weed(b, p + V((0, 0, .02)), r.uniform(.16, .36), .017, V((o.x, o.y, 0)) + lag * .8, wave=.012)
    # torn belly
    b.tube('gore.old', [at(.3, -.5, -.004), at(.2, -.42, -.004), at(.1, -.5, -.002)], [(.02, .03), (.022, .05), (.014, .02)], 8); [b.tube('bone', [at(.31 - i * .035, -.72, .0), at(.305 - i * .035, -.45, .007), at(.29 - i * .035, -.28, -.004)], .009, 6, .5) for i in range(3)]
    b.tube('gore.old', [at(.12, -.45, 0), at(.05, -.42, .03) + lag * .2, at(-.05, -.5, .035) + lag * .5, at(-.02, -.62, .03) + lag * .4, at(-.16, -.6, .03) + lag], [.02, .022, .021, .02, .014], 7)
    # what is left of its shirt and breeches
    for i in range(30):
        a = i / 30 * T + r.gauss(0, .07); q = at(r.uniform(-.05, .03), a, .008 + .012 * (i % 2)); L = r.choice((.12, .2, .32, .4, .52)) * r.uniform(.8, 1.2) * (1 if math.cos(a) < .2 else .8); strap(b, 'rag.wet', q, V((-math.sin(a), math.cos(a), r.gauss(0, .25))), L, r.uniform(.026, .07), lag * .8 + V((r.gauss(0, .03), r.gauss(0, .03), 0)), r.random(), .25, off=(math.cos(a) * r.uniform(0, .06), math.sin(a) * r.uniform(0, .06), 0))
    loft(b, 'rag.wet', [[at(h, i / 24 * T, .014 + .006 * math.sin(i * 3 + h * 40)) for i in range(24)] for h in (-.06, -.01, .04)], .4)
    loft(b, 'rag.wet', [[at(.54 - k * .085, a_, .016 + .004 * math.sin(i * 4 + k)) for i in range(9) for a_ in (1.0 + i * .42 - k * .06,)] for k in range(5)], .7, close=False)
    for i in range(9): a = 1.0 + i * .42; strap(b, 'rag.wet', at(.2, a, .016), at(.2, a + .1, .016) - at(.2, a, .016), r.uniform(.08, .26), .05, lag * .5, .7, off=(math.cos(a) * .03, math.sin(a) * .03, 0))
    # the rope that held it down
    for k in range(3): b.tube('rope', [at(.34 - .2 * math.cos(i / 26 * T + .5) * (1 if k else .85) - k * .035 + .02, i / 26 * T, .014) for i in range(27)], .0145, 6, .3 + k * .2)
    b.tube('rope', [H(-.02, .1, -.085), H(.06, .07, -.13), H(.08, -.02, -.15), H(.02, -.1, -.1), H(-.07, -.05, -.06), H(-.07, .05, -.06), H(-.02, .1, -.085)], .017, 7, .2)
    p = at(.5, .25, .02); q = at(.2, .35, .05); e = q + V((.05, .03, -.42)) + lag * 1.6; e.z = max(.02, e.z); g = e + V((-.1, .06, -.2)); g.z = max(.015, g.z); b.tube('rope', [H(.07, .03, -.15), p, q, q.lerp(e, .5) + lag * .3, e, g], .014, 6, .5)
    for i in range(34): a = r.uniform(0, T); h = r.uniform(.12, .5); weed(b, at(h, a, .018), r.uniform(.1, .42), .015, V((math.cos(a) * .05, math.sin(a) * .05, 0)) + lag * .6, wave=.015)
    for sd in (1, -1): s_, el, hd = j.arms[sd]; [weed(b, el.lerp(hd, u) + V((0, 0, .0)), r.uniform(.1, .34), .014, lag, wave=.012) for u in (.0, .3, .55, .8, .95)]
    place6(b, sheet=.006, sub=('bone', 'gore', 'rag'), thick=('rag.wet',), flesh=(F,)); return 'N6_'


# ---------------------------------------------------------------- the wretch
def wretch(ph=0, w=0, t=0, swing=0, dead=0, flinch=0):
    """Half a man. It walks on its hands and what is left of it trails behind."""
    b = Build(37); r = b.r; F = 'flesh.wretch'; s = swing; br = math.sin(t); lur = math.sin(T * ph) * w; D = ease(dead / .55); rear = track(s, (0, 0), (.18, -.25), (.42, 1), (.56, .1), (.7, -.3), (1, 0)) if s else 0; go = track(s, (0, 0), (.2, -.14), (.42, -.08), (.56, .3), (.7, .28), (1, 0)) if s else 0
    if flinch: rear, go = .5, -.12
    bob = .028 * math.cos(4 * math.pi * ph) * w
    pel = V((-.38 + go * .8, -.05 * lur, .13 + .06 * max(0, rear) - .04 * D)); chest = V((.02 + go - .05 * max(0, rear), .05 * lur, .37 + .012 * br + bob + .22 * rear - .24 * D)); ax = (chest - pel).normalized(); neck = chest + ax * .17 + V((.03, 0, .05 + .06 * max(0, rear) - .06 * D)); roll = .22 * lur + (.35 * max(0, rear) if s else 0); lf = V((0, math.cos(roll), math.sin(roll)))
    lf = (lf - ax * lf.dot(ax)).normalized(); bk = ax.cross(lf).normalized()
    b.tube(F, [pel - ax * .02, pel + ax * .06, pel.lerp(chest, .45) + bk * .02, chest - ax * .04, chest + ax * .08, neck], [(.045, .06), (.075, .1), (.068, .085), (.115, .155), (.095, .15), (.05, .055)], 14)
    for i in range(12): p = pel.lerp(chest + ax * .1, i / 11); h = (.062, .078, .072, .07, .072, .08, .095, .11, .115, .11, .1, .085)[i]; b.tube(F, [p + bk * (h - .02) - ax * .012, p + bk * (h + .032) - ax * .016], [.024, .007], 6)
    for sd in (1, -1):
        for i in range(5): c = chest + ax * (.05 - i * .05); b.tube(F, [c + bk * .1 + lf * sd * .04, c + bk * .04 + lf * sd * (.145 - i * .008), c - bk * .06 + lf * sd * (.125 - i * .01), c - bk * .1 + lf * sd * .04], .0145, 6)
    # what trails: spine, gut, rags
    wig = lambda k: V((0, .07 * math.sin(T * ph - k * 1.6) * w * k + .02 * k * math.sin(t + k), 0)); tail = [pel - ax * .02] + [V((pel.x - .06 - i * .058, 0, max(.035, pel.z - .035 * i))) + wig(i * .25) for i in range(1, 7)]
    for i in range(1, 7): p = tail[i]; d = (tail[i] - tail[i - 1]).normalized(); b.tube('bone.wet', [p - d * .024, p, p + d * .024], [.017, .024 - i * .0015, .017], 7, .2); b.beam('bone.wet', p, p + V((-.03, .006 * (i % 3 - 1), .032)), .01, .014, tint=.2)
    b.tube('gore.old', [pel - ax * .05, pel + ax * .01], [(.05, .07), (.074, .1)], 10)
    for k, (y, L) in enumerate(((.05, .5), (-.045, .36), (.0, .24))): b.tube('gore.old', [pel + V((0, y, -.01))] + [V((pel.x - L * u, y * (1 + u) + .045 * math.sin(u * 9 + k * 2), max(.02, pel.z * (1 - u * 1.6)))) + wig(u * 1.4) for u in (.2, .4, .6, .8, 1)], [.024, .021, .022, .018, .017, .008], 7, .4)
    for i in range(14): a = i / 14 * T; q = pel + ax * .08 + lf * math.cos(a) * .105 + bk * math.sin(a) * .08; L = r.uniform(.25, .6); u = r.uniform(.5, 1); d = lf * -math.sin(a) + bk * math.cos(a); rg = [[q - d * .03, q + d * .03]] + [[V((q.x - L * k, q.y * (1 + .5 * k) - .03 * (1 - .5 * k), max(.012, q.z * (1 - 1.5 * k)))) + wig(k * 1.3), V((q.x - L * k * u, q.y * (1 + .5 * k) + .03 * (1 - .5 * k), max(.016, q.z * (1 - 1.5 * k)))) + wig(k * 1.3)] for k in (.33, .66, 1)]; loft(b, 'rag.wet', rg, r.random(), close=False)
    # arms carry it: the planted hand moves back at an even pace
    for sd in (1, -1):
        q = (ph + (0 if sd > 0 else .5)) % 1; x, z = (lerp(.70, .02, q / .56), 0) if q < .56 else (lerp(.02, .70, ease((q - .56) / .44)), math.sin((q - .56) / .44 * math.pi) * .2); rest = V((.42 if sd > 0 else .3, sd * .3, .05)); h = rest.lerp(V((x, sd * (.27 + z * .35), .05 + z)), w)
        if s and sd < 0: h = track(s, (0, tuple(rest)), (.18, (.18, -.36, .08)), (.42, (-.05, -.42, 1.02)), (.56, (.9, .0, .3)), (.66, (.82, .1, .07)), (.8, (.7, .02, .06)), (1, tuple(rest)))
        if s and sd > 0: h = track(s, (0, tuple(rest)), (.3, (.32, .32, .05)), (.56, (.46, .34, .05)), (1, tuple(rest)))
        if flinch: h = V((.35, .34, .05)) if sd > 0 else V((.4, -.42, .42))
        h = h.lerp(V((.52 if sd > 0 else .1, sd * .48, .045)), D); sh = chest + ax * .07 + lf * sd * .175 + bk * .03; d = h - sh
        if d.length > .86: h = sh + d.normalized() * .86
        el = ik(sh, h, .43, .45, V((-.55, sd * .75, .75))); b.tube(F, [sh - lf * sd * .09, sh, sh.lerp(el, .35), el - (el - sh) * .1, el, el.lerp(h, .25), el.lerp(h, .8), h], [.06, .07, .052, .038, .04, .043, .026, .026], 10)
        lift = min(1, max(0, h.z - .06) * 4); dd = V((1, sd * .2, -.1)).lerp((h - el).normalized() + V((.2, 0, -.5)), lift).normalized(); hand(b, F, h - dd * .2, h, 1.35, .3 + .35 * lift, 'dark', 1.3)
    # head
    nod = -.12 + .06 * br - .3 * max(0, rear) + .5 * D + .08 * math.cos(4 * math.pi * ph) * w; hm = Matrix.Translation(neck + V((.09, 0, .035 - .03 * D))) @ Euler((-.5 * roll + .5 * D, nod, .12 * math.sin(t) - .1 * lur)).to_matrix().to_4x4(); H = lambda x, y, z: hm @ V((x, y, z)); jaw = .02 + .055 * (track(s, (0, 0), (.4, 1), (.6, .8), (1, 0)) if s else .3 * abs(lur) + flinch + .5 * D)
    b.tube(F, [neck - ax * .05, H(-.05, 0, -.01)], [.056, .05], 8); b.tube(F, [H(-.095, 0, .03), H(-.05, 0, .04), H(.01, 0, .038), H(.06, 0, .02), H(.085, 0, .0)], [(.04, .04), (.075, .066), (.082, .07), (.06, .058), (.032, .04)], 13); b.tube(F, [H(-.01, 0, -.04 - jaw * .3), H(.05, 0, -.062 - jaw), H(.09, 0, -.066 - jaw)], [(.03, .05), (.02, .04), (.012, .022)], 8)
    b.tube('dark', [H(.03, 0, -.035 - jaw * .3), H(.082, 0, -.035 - jaw * .5)], [(.03 + jaw * .4, .04), (.02 + jaw * .4, .03)], 9)
    for sd in (1, -1): b.tube('dark', [H(.06, sd * .029, .022), H(.083, sd * .029, .02)], [.018, .013], 8); b.tube('glow.drown', [H(.076, sd * .029, .02), H(.087, sd * .029, .02)], [.0075, .004], 6)
    for i in range(7): y = (i - 3) * .0095; i != 2 and b.tube('bone', [H(.09 - abs(y), y, -.02), H(.094 - abs(y), y, -.042)], [.0055, .002], 4); i != 5 and b.tube('bone', [H(.088 - abs(y), y, -.062 - jaw), H(.09 - abs(y), y, -.04 - jaw)], [.0055, .002], 4)
    lag = V((-.06 * w, -.04 * lur, 0))
    for i in range(30): a = r.uniform(.8, 5.5); p = H(math.cos(a) * .05 - .02, math.sin(a) * .058, .095); o = H(math.cos(a) * .1 - .03, math.sin(a) * .1, .03) - p; weed(b, p, r.uniform(.14, .34), .014, V((o.x, o.y, 0)) + lag, wave=.012)
    b.tube('iron.wet', [neck - ax * .04 + lf * math.cos(i / 12 * T) * .078 + bk * math.sin(i / 12 * T) * .076 for i in range(13)], .014, 6, cap=False); c = neck - ax * .04 - bk * .08
    for i in range(7): q = c + V((-.045 * i, .02 * math.sin(i * 2 + t), -.04 * i)); q.z = max(.02, q.z); q += wig(i * .1); b.beam('iron.wet', q - V((.018, .012 * (i % 2), .008)), q + V((.018, .012 * (i % 2), .008)), .012 + .012 * (i % 2), .012 + .012 * ((i + 1) % 2), wob=.001)
    place6(b, sheet=.006, sub=('bone', 'gore', 'rag'), thick=('rag.wet',), flesh=(F,)); return 'N6_'


# ---------------------------------------------------------------- the abbess
def abbess(ph=0, cast=0, dead=0, flinch=0):
    """She still hangs in the water that killed her: hem, veil and hair drift, and the stone at the end of her chain never leaves the floor."""
    b = Build(41); r = b.r; F = 'flesh.abbess'; wv = lambda k: math.sin(T * ph - k); D = ease(dead); c = cast
    lift = (.34 + .045 * wv(0) + (track(c, (0, 0), (.42, .16), (.56, .02), (1, 0)) if c else 0)) * (1 - ease(dead / .7)); sink = 1 - .74 * ease(max(0, dead - .12) / .8); ln = .1 + .02 * wv(1) + (track(c, (0, 0), (.2, .08), (.42, -.24), (.56, .34), (.7, .3), (1, 0)) if c else 0) + .75 * D - .3 * flinch; gone = 1 + .55 * D
    def P(x, y, z): h = z * sink; return V((x + math.sin(ln) * max(0, h - .9) * 1.0 - .2 * max(0, 1.1 - h) ** 1.7 * (1 - D), y + .025 * wv(z * 2) * (1 - D), h + lift))
    prof = [(.1, .15, .2), (.35, .175, .225), (.65, .165, .21), (.95, .14, .175), (1.2, .125, .155), (1.42, .14, .18), (1.62, .145, .215), (1.76, .125, .225), (1.85, .075, .13), (1.92, .05, .055)]; n = 34
    loft(b, 'habit', [[P(math.cos(a) * rx * fo * gone, math.sin(a) * ry * fo * gone, z) for i in range(n) for a in (i / n * T,) for fo in (1 + (.13 * max(0, 1.3 - z)) * math.sin(a * 8 + z * 2 + .5 * wv(z * 3)),)] for z, rx, ry in prof], .3)
    for i in range(46):                                     # hem: long drifting tatters
        a = i / 46 * T + r.uniform(-.05, .05); L = r.uniform(.22, .62) * (1 - .55 * D); wd = V((-math.sin(a), math.cos(a), 0)) * r.uniform(.02, .04); q = P(math.cos(a) * .15 * gone, math.sin(a) * .2 * gone, r.uniform(.12, .3)); rg = [[q - wd, q + wd]]
        for k in (.3, .6, .85, 1): e = q + V((-.32 * k * k * (1 - D) + .05 * wv(k * 2.4 + a) * k + math.cos(a) * .07 * k * gone, math.sin(a) * .1 * k * gone + .06 * wv(k * 2.2 + a * 2 + 1) * k, -L * k * .82)); e.z = max(.012 + .004 * (i % 3), e.z); rg.append([e - wd * (1 - .75 * k), e + wd * (1 - .75 * k)])
        loft(b, 'habit', rg, r.random() * .7, close=False)
    # scapular, torn, once white
    loft(b, 'veil', [[P(.02 + rx + .018 + .01 * math.sin(i * 2.2 + z * 9), (i - 3) * .028 * (1 + .1 * math.sin(z * 7)), z + (.05 * math.sin(i * 2.4) if z < .6 else 0)) for i in range(7)] for z, rx in ((1.66, .14), (1.5, .14), (1.3, .13), (1.1, .135), (.85, .152), (.6, .172), (.42, .178))], .85, close=False)
    # arms
    for sd in (1, -1):
        s = P(-.0, sd * .2, 1.72); rest = P(.2 + .012 * wv(1), sd * .075, 1.16 + .012 * wv(.6))
        if c: hi, dn = P(.12, sd * .56, 2.3), P(.66, sd * .24, 1.42); h = track(c, (0, tuple(rest)), (.16, tuple(P(.24, sd * .05, 1.05))), (.42, tuple(hi)), (.56, tuple(dn)), (.72, tuple(P(.62, sd * .28, 1.36))), (1, tuple(rest)))
        elif flinch: h = P(.3, sd * .42, 1.75 if sd > 0 else 1.5)
        else: h = rest.lerp(P(.45, sd * .5, .12), D)
        h.z = max(.05, h.z); d = h - s; h = s + d.normalized() * min(d.length, .83); el = ik(s, h, .42, .43, V((-.5, sd, -.5))); el.z = max(.05, el.z)
        b.tube(F, [s, el, el.lerp(h, .3), h], [.04, .03, .034, .021], 9); hand(b, F, el, h, 1.45, track(c, (0, .5), (.42, .15), (.56, .05), (1, .5)) if c else .45, 'dark', 1.2)
        q0 = el.lerp(h, .42); b.tube('habit', [s - V((0, sd * .05, 0)), s.lerp(el, .4), el, q0], [.08, .085, .09, (.12, .1)], 13, .35, cap=False); dv = (h - el).normalized()
        # sleeves hang open and trail
        for i in range(12):
            a = i / 12 * T; o = dv.cross(V((0, 0, 1))); o = (o if o.length > .05 else V((0, 1, 0))).normalized(); o2 = o.cross(dv); q = q0 + o * math.cos(a) * .1 + o2 * math.sin(a) * .11 - dv * .02; L = r.uniform(.2, .5) * (1 - .6 * D); wd = (o * -math.sin(a) + o2 * math.cos(a)) * .032; rg = []
            for k in (0, .4, .75, 1): e = q + V((-.16 * k * k + .035 * wv(k * 2 + a) * k, .04 * wv(k * 2.4 + a + 2) * k, -L * k)); e.z = max(.014, e.z); rg.append([e - wd * (1 - .6 * k), e + wd * (1 - .6 * k)])
            loft(b, 'habit', rg, r.random() * .7, close=False)
    # head, tipped to one side
    nod = .3 + .04 * wv(.5) + (track(c, (0, 0), (.42, -.5), (.56, .05), (1, 0)) if c else 0) + .5 * D - .4 * flinch; hm = Matrix.Translation(P(.035, .0, 1.92) + V((0, 0, .1))) @ Euler((.16 + .03 * wv(2) - .1 * (c > 0), nod, .06)).to_matrix().to_4x4(); H = lambda x, y, z: hm @ V((x, y, z)); jaw = .02 + .05 * (track(c, (0, 0), (.4, .6), (.56, 1), (.8, .7), (1, 0)) if c else flinch + D)
    b.tube(F, [H(-.09, 0, .03), H(-.04, 0, .04), H(.02, 0, .035), H(.065, 0, .015), H(.09, 0, -.005)], [(.045, .045), (.085, .07), (.09, .072), (.066, .058), (.03, .038)], 13); b.tube(F, [H(-.01, 0, -.05 - jaw * .4), H(.05, 0, -.085 - jaw), H(.085, 0, -.095 - jaw)], [(.035, .05), (.024, .04), (.013, .024)], 9); b.tube(F, [H(.085, 0, .015), H(.105, 0, -.02)], [.009, .013], 6)
    for sd in (1, -1): b.tube(F, [H(.06, sd * .03, .045), H(.075, sd * .055, .035)], .011, 6); b.tube('dark', [H(.06, sd * .031, .018), H(.09, sd * .031, .014)], [.021, .017], 9); b.tube('glow.drown', [H(.08, sd * .031, .014), H(.094, sd * .031, .013)], [.0085, .005], 6)
    b.tube('dark', [H(.04, 0, -.055 - jaw * .4), H(.092, 0, -.055 - jaw * .5)], [(.025 + jaw * .5, .034), (.016 + jaw * .5, .024)], 9)
    band = [[H(x, math.cos(a) * ry, z + math.sin(a) * rz) for a in (i / 24 * T for i in range(24))] for x, z, ry, rz in ((.062, -.005, .072, .108), (.03, .0, .09, .125), (-.03, .005, .1, .13), (-.09, .0, .085, .11))]; loft(b, 'veil', band, .5)      # coif
    m = 21; veil = []
    for j_ in range(10):
        k = j_ / 9; row = []
        for i in range(m):
            u = i / (m - 1) * 2 - 1; a = u * 1.95; ks = max(0, k - .2) / .8
            p = H(.05 - .17 * min(1, k * 4) + .06 * abs(u), math.sin(a) * (.095 + .02 * min(1, k * 5)), .03 + math.cos(a) * .115 + .02 * (1 - abs(u))) if j_ < 3 else H(-.12 + .06 * abs(u), math.sin(a) * .12, .03 + math.cos(a) * .115)
            if j_ >= 3: q = P(-.16 - .1 * k, u * (.2 + .13 * ks), 1.95 - 1.5 * ks); q += V((-.34 * ks ** 1.4 * (1 - D) + .11 * wv(ks * 4 + u) * ks + .05 * math.sin(u * 9 + ks * 2) * ks + .1 * abs(u), .1 * wv(ks * 3 + u * 2 + 1.5) * ks, .05 * wv(ks * 3) * ks + (.13 * math.sin(i * 2.7) + .09 * math.sin(i * 6.1)) * (k == 1))); q.z = max(.03, q.z); p = p.lerp(q, min(1, (j_ - 2) / 2))
            row.append(p)
        veil.append(row)
    loft(b, 'veil', veil, .25, close=False)
    for i in range(30):                                     # hair from under the coif, floating
        a = r.choice((1, -1)) * r.uniform(.6, 1.5); p = H(.06, math.sin(a) * .072, .02 - r.uniform(.02, .1)); L = r.uniform(.35, .85) * (1 - .5 * D); wd = V((.4, 1, 0)).normalized() * r.uniform(.004, .009); rg = []; q_ = r.uniform(0, 3)
        for k in (0, .25, .5, .75, 1): e = p + V((.1 * math.sin(k * 3) + .05 * wv(k * 3 + q_) * k, math.copysign(.05, a) * k + .05 * wv(k * 3.3 + q_ + 1) * k, -L * k)); e.z = max(.016, e.z); rg.append([e - wd * (1 - .6 * k), e + wd * (1 - .6 * k)])
        loft(b, 'weed', rg, r.random(), close=False)
    # crown of iron nails, half gone; the chain and its stone
    for i in range(11): a = i / 11 * T + .2; q = H(math.cos(a) * .1 - .02, math.sin(a) * .112, .105); i not in (3, 4, 8) and b.beam('iron.wet', q - V((0, 0, .02)), q + ((q - H(-.02, 0, .0)).normalized() + V((.0, .22 * math.sin(i * 5), .25))) * (.05 + .045 * ((i * 7) % 4)), .017, .014, wob=.004)
    b.tube('iron.wet', [H(math.cos(a) * .104 - .02, math.sin(a) * .116, .1) for a in (i / 20 * T for i in range(21))], .01, 6, cap=False)
    st = V((-.3, -.3, .1)); w0 = P(.1, -.13, 1.15); mid = w0.lerp(st, .55) + V((.12, -.12, -.2 * (1 - D))); mid.z = max(.04, mid.z)
    b.tube('iron.wet', [P(math.cos(a) * .15 * gone, math.sin(a) * .185 * gone, 1.12 + .03 * math.sin(a)) for a in (i / 20 * T for i in range(21))], .018, 7, cap=False)
    pts = [w0 * (1 - k) ** 2 + mid * 2 * k * (1 - k) + (st + V((0, 0, .1))) * k * k for k in (i / 21 for i in range(22))]
    for i, (p, q) in enumerate(zip(pts, pts[1:])): d = q - p; b.beam('iron.wet', p - d * .1, q + d * .1, .042 if i % 2 else .014, .014 if i % 2 else .042, wob=.002, tint=.5)
    b.stone('stone.sunk', (st.x, st.y, .09), (.3, .26, .22), .5, 9); b.tube('iron.wet', [st + V((0, -.17, 0)), st + V((0, -.14, .1)), st + V((0, 0, .13)), st + V((0, .14, .1)), st + V((0, .17, 0))], .014, 6)
    for i in range(20): a = r.uniform(0, T); weed(b, P(math.cos(a) * .14, math.sin(a) * .2, r.uniform(1.0, 1.7)), r.uniform(.1, .35), .014, (math.cos(a) * .03 - .04, math.sin(a) * .03, 0), wave=.012)
    place6(b, sheet=.006, sub=('bone', 'habit', 'veil'), thick=('habit', 'veil'), flesh=(F,)); return 'N6_'


FALL = [.03, .07, .12, .18, .24, .3, .37, .44, .5, .56, .62, .69, .76, .84, .92, 1]
def life(fn, gap=2.7, att=3.1, dead=3.8, walk=True, n=8):
    """The usual set of films for a figure drawn by fn."""
    s = [('idle', [dict(t=T * q) for q in rng(n)] if walk else [dict(ph=q) for q in rng(16)], fn, gap)]
    if walk: s.append(('walk', [dict(ph=q, w=1, t=T * q) for q in rng(20)], fn, gap))
    k = 'swing' if walk else 'cast'; return s + [('attack', [{k: max(.001, q)} for q in rng(18)], fn, att), ('hit', [dict(flinch=1)], fn, gap), ('dead', [dict(dead=q) for q in FALL], fn, dead)]