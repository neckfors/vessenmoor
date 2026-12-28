"""Levels two and three. Loads the whole kit into a namespace of its own, with its own scene and object names, so nothing older is touched.
In Blender: exec this file with ART (this folder) and O (a folder for temporary files) set, then load6()."""
import bpy, os
KIT6 = 'kit yard hero fire folk wizard film crypt bake bake2 bake3 bake4 bake5 crypt2 folk2 crypt3 folk3'.split()


def load6(names=None):
    g = bpy.app.driver_namespace.setdefault('vm6', {'__name__': 'vm6'}); g.update(O=O, R=ART)
    for n in names or KIT6:
        p = os.path.join(ART, n + '.py')
        if not os.path.exists(p): continue
        s = open(p, encoding='utf-8').read()
        if n[:4] == 'bake': s = s.replace('B1_', 'N6_').replace("'B_cam'", "'N7_cam'").replace("studio('Bake'", "studio('Bake6'").replace("'bake.exr'", "'bake6.exr'")
        exec(compile(s, n, 'exec'), g)
    exec(compile(TOOLS, 'tools6', 'exec'), g); return g


TOOLS = r"""
def films6(name, sets, gain=1.7, top=260, foot=84, hmax=2.6, width=4096, q=84, dirs=8, qn=88, ppm=PPM):
    '''Like films, for figures of any height. sets: (anim, frames, draw, gap). top/foot: pixels above and below the ground point.'''
    def job():
        at = Atlas(width); meta = {}; H = (top + foot + 7) // 8 * 8; cy = H - foot
        for anim, frames, draw, gap in sets:
            W = int(gap * ppm * dirs + 7) // 8 * 8; meta[anim] = len(frames)
            for i, f in enumerate(frames):
                oven(W, H, 48); strip(lambda: draw(**f), dirs, gap); lens('iso', W, UPV * ((cy - H / 2) / ppm), ppm); C, D_ = plates(cook(CAMQ), hmax, gain)
                for d in range(dirs):
                    m = W / 2 + (d - (dirs - 1) / 2) * gap * ppm; x0, x1 = max(0, round(m - gap * ppm / 2)), min(W, round(m + gap * ppm / 2)); a = C[:, x0:x1, 3]
                    if max(a[0].max(), a[-1].max(), a[:, 0].max(), a[:, -1].max()) > .02: CUT.append('%s %s%d_%d' % (name, anim, i, d))
                    at.cut('%s%d_%d' % (anim, i, d), C[:, x0:x1], D_[:, x0:x1], m - x0, cy)
                yield i
        at.save(name, dict(ppm=ppm, hmax=hmax, anim=meta), q, qn); yield 0
    return job


CUT = []


def look6(draws, path, gap=2.0, dirs=1, H=420, foot=90, ppm=PPM, gain=1.7, samples=24, hmax=2.6, cols=None):
    '''Quick lit picture of several poses: baked colour under a warm key and a cold rim, as the game would show them.'''
    rows = []; cols = cols or len(draws) * dirs; cell = int(gap * ppm); cut = []
    for dr in draws:
        W = cell * dirs // 8 * 8 + 8; oven(W, H, samples); strip(dr, dirs, gap); lens('iso', W, UPV * ((H - foot - H / 2) / ppm), ppm); k = cook(CAMQ); C, D_ = plates(k, hmax, gain)
        for d in range(dirs): m = W / 2 + (d - (dirs - 1) / 2) * gap * ppm; x0 = max(0, int(m - cell / 2)); cut.append((C[:, x0:x0 + cell], D_[:, x0:x0 + cell]))
    out = []
    for C, D_ in cut: out.append(np.pad(relight(C, D_), ((0, 0), (0, cell - C.shape[1]), (0, 0)))[:, :cell])
    while len(out) % cols: out.append(np.zeros_like(out[0]))
    im = np.concatenate([np.concatenate(out[i:i + cols], 1) for i in range(0, len(out), cols)], 0); save_png(im, path); return im.shape


def relight(C, D_, bg=(.055, .055, .06)):
    a = C[..., 3:4]; lit = (D_[..., 0] > .98) & (D_[..., 1] > .98); n = (D_[..., :2] - .5) / .46; nz = np.sqrt(np.clip(1 - (n ** 2).sum(-1), .02, 1)); N = np.concatenate([n, nz[..., None]], -1)
    def L(v, c): v = np.array(v) / np.linalg.norm(v); return np.clip(N @ v, 0, 1)[..., None] * np.array(c)
    lin = np.where(C[..., :3] < .04045, C[..., :3] / 12.92, ((C[..., :3] + .055) / 1.055) ** 2.4); s = L((-.6, .45, .6), (2.6, 2.1, 1.6)) + L((.8, .3, .1), (.5, .75, 1.1)) + .16
    s = np.where(lit[..., None], 1.6, s); return np.clip(srgb(np.clip(lin * s, 0, 1)) + np.array(bg) * (1 - a), 0, 1)


def save_png(a, path): o = oiio.ImageBuf(oiio.ImageSpec(a.shape[1], a.shape[0], 3, 'uint8')); o.set_pixels(oiio.ROI(), np.ascontiguousarray((a[..., :3].clip(0, 1) * 255 + .5).astype(np.uint8))); o.write(path)


def pose(fn, rot=0, **kw):
    '''A prop as a figure for look6.'''
    def f():
        wipe('N6_'); fn(**kw); bpy.context.view_layer.update()
        if rot: tip('N6_', Matrix.Rotation(-HALF * rot, 4, 'Z'))
        for o in list(scene().collection.all_objects):
            if o.name.startswith('N6_'): o.name = 'N8_' + o.name
        return 'N8_'
    return f


def sheet6(draw, path, frames, **k): return look6([(lambda f=f: draw(**f)) for f in frames], path, **k)


GROUND = dict(top=dict(kind='top', px=(1152, 1152), size=(1024, 1024)), wall=dict(kind='front', px=(1152, 336), size=(1024, 336)))
JOBS6 = dict(
    ground2=lambda: [ground('floor_crypt2', floor2, **GROUND['top']), ground('wall_crypt2', wall2, **GROUND['wall'])],
    props2=lambda: [props('crypt2', SETS2, special={'down': [-2.4, .3]})],
    ground3=lambda: [ground('floor_crypt3', floor3, **GROUND['top']), ground('wall_crypt3', wall3, **GROUND['wall'])],
    props3=lambda: [props('crypt3', SETS3, special={'down': [-2.4, .3], 'grate': [-.8, .3]})])
"""