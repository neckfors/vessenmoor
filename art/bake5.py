"""Final figure films, twice the frames of the first pass, on 4096 wide atlases. Run after bake, bake2, bake3, bake4."""


def films(name, sets, gain=1.7, width=4096, out=None):
    def job():
        at = Atlas(width); meta = {}
        for anim, frames, draw, gap in sets:
            oven(int(gap * PPM * 8 + 7) // 8 * 8, 344, 48); meta[anim] = len(frames)
            for i in film8(at, anim, frames, draw, 8, gap, hmax=2.6, gain=gain): yield i
        at.save(out or name, dict(ppm=PPM, hmax=2.6, anim=meta)); yield 0
    return job


TT = math.tau
def rng(n): return [i / n for i in range(n)]
def end(n): return [i / (n - 1) for i in range(n)]


def bones(h, sd):
    kw = dict(helm=h, shield=h, seed=sd); fall = [.03, .06, .1, .15, .2, .26, .32, .38, .45, .52, .6, .68, .76, .84, .92, 1]
    return [('idle', [dict(w=0, ph=.1, t=TT / 2 * q, **kw) for q in rng(8)], d_bones, 2.7), ('walk', [dict(ph=q, t=TT / 3 * q, **kw) for q in rng(20)], d_bones, 2.7),
            ('attack', [dict(w=0, ph=.1, swing=max(.001, q), **kw) for q in rng(18)], d_bones, 3.0), ('hit', [dict(w=0, ph=.1, flinch=1, **kw)], d_bones, 2.7), ('dead', [dict(w=0, ph=.1, dead=q, **kw) for q in fall], d_bones, 4.4)]


WIZARD = [('idle', [dict(t=3.696 * q) for q in rng(12)], d_wizard, 2.7), ('walk', [dict(ph=q, w=1, t=3.696 * q) for q in rng(24)], d_wizard, 2.7), ('cast', [dict(cast=q) for q in end(17)], d_wizard, 2.9),
          ('hit', [dict(flinch=1)], d_wizard, 2.9), ('dead', [dict(fall=q, s=1 - .25 * math.sin(q * math.pi)) for q in end(17)], d_wizard, 4.4)]
GNAWER = [('feed', [dict(feed=1, t=TT / 7 * q * 2) for q in rng(12)], d_ghoul, 2.7), ('idle', [dict(feed=0, t=TT / 7 * q) for q in rng(8)], d_ghoul, 2.7), ('walk', [dict(feed=.25, ph=q, w=1, t=TT / 7 * q) for q in rng(18)], d_ghoul, 2.9),
          ('attack', [dict(feed=0, swing=max(.001, q)) for q in rng(18)], d_ghoul, 3.2), ('hit', [dict(feed=0, flinch=1)], d_ghoul, 2.9), ('dead', [dict(feed=.4 * q, fall=q) for q in end(14)], d_ghoul, 3.6)]
CANTOR = [('idle', [dict(ph=q) for q in rng(16)], cantor, 2.7), ('attack', [dict(ph=.1, cast=q) for q in end(18)], cantor, 2.9), ('hit', [dict(ph=.1, flinch=1)], cantor, 2.9), ('dead', [dict(ph=.1, dead=q) for q in end(14)], cantor, 3.0)]
FIGURES = [films('wizard', WIZARD, 2.0), films('risen', bones(False, 2), 1.45), films('warden', bones(True, 3), 1.45), films('gnawer', GNAWER, 1.15), films('cantor', CANTOR, 1.0)]
