"""Bakes models into sprites the game can light itself: colour, surface direction and height per pixel.
Run after kit, yard, hero, fire, folk, film, crypt. px() pixels per metre, camera is the game's camera."""
import json, os, OpenImageIO as oiio
import numpy as np
import shutil; FF = shutil.which('ffmpeg') or 'ffmpeg'
PPM = 113.137                                       # 1.25 x the game's 1:1 scale
CAMQ = Euler((math.radians(60), 0, math.radians(45))).to_matrix()
RIGHT, UPV, BACK = CAMQ @ V((1, 0, 0)), CAMQ @ V((0, 1, 0)), CAMQ @ V((0, 0, 1))
EXR = os.path.join(O, 'bake.exr')


def oven(w, h, samples=48, ao=.45):
    s = studio('Bake', (w, h), samples, power=1); c = s.cycles; c.use_denoising = False; c.max_bounces = 0; s.render.film_transparent = True; c.pixel_filter_type = 'BLACKMAN_HARRIS'; c.filter_width = 1.3
    s.world.light_settings.distance = ao; v = s.view_layers[0]
    for p in ('normal', 'position', 'diffuse_color', 'glossy_color', 'emit', 'ambient_occlusion', 'transmission_color'): setattr(v, 'use_pass_' + p, True)
    f = s.render.image_settings
    try: f.media_type = 'MULTI_LAYER_IMAGE'
    except Exception: pass
    f.file_format = 'OPEN_EXR_MULTILAYER'; f.color_mode = 'RGBA'; f.color_depth = '32'; f.exr_codec = 'NONE' if 'NONE' in [i.identifier for i in f.bl_rna.properties['exr_codec'].enum_items] else 'ZIP'
    return s


def lens(kind='iso', w=1280, at=(0, 0, 0), ppm=PPM):
    rot = {'iso': CAMQ.to_euler(), 'top': Euler((0, 0, 0)), 'front': Euler((math.pi / 2, 0, 0))}[kind]; q = rot.to_matrix(); s = scene()
    eye('B_cam', V(at) + q @ V((0, 0, 60)), ortho=max(s.render.resolution_x, s.render.resolution_y) / ppm, rot=rot); s.camera.data.clip_end = 200; return q


def cook(q, hmax=3.0):
    """Render and return colour (premultiplied, linear), alpha, normal in view space, height, glow."""
    s = scene(); s.render.filepath = EXR; bpy.ops.render.render(write_still=True)
    p = EXR if os.path.exists(EXR) else EXR + '.exr'; im = oiio.ImageInput.open(p); names, W, H, data = [], 0, 0, []
    k = 0
    while im.seek_subimage(k, 0):
        sp = im.spec(); W, H = sp.width, sp.height; a = im.read_image(k, 0, 0, sp.nchannels, 'float'); names += [((sp.get_string_attribute('name') or '') + '.' + n) for n in sp.channelnames]; data.append(np.asarray(a).reshape(H, W, sp.nchannels)); k += 1
    im.close(); D = np.concatenate(data, -1)
    def ch(tag, comps):
        out = []
        for c in comps:
            i = [i for i, n in enumerate(names) if tag in n and n.endswith('.' + c)]; out.append(D[..., i[0]])
        return np.stack(out, -1)
    a = ch('Combined', 'A')[..., 0].clip(0, 1); A = np.maximum(a, 1e-4)[..., None]
    col = ch('Diffuse Color', 'RGB') + .8 * ch('Glossy Color', 'RGB') * .35 + .6 * ch('Transmission Color', 'RGB'); ao = (ch('Ambient Occlusion', 'RGB').mean(-1, keepdims=True) / A).clip(0, 1); em = ch('Emission', 'RGB')
    n = ch('Normal', 'XYZ') / A; Q = np.array(q); vn = n @ Q; pos = ch('Position', 'XYZ') / A
    return dict(col=col * (.3 + .7 * ao ** 1.2), a=a, n=vn, h=pos[..., 2], em=em, pos=pos)


def srgb(x): x = np.clip(x, 0, 1); return np.where(x < .0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - .055)


def grow(d, mask, n=6):
    """Spread values outward past the outline so filtering never picks up emptiness."""
    d, m = d.copy(), mask.copy()
    for _ in range(n):
        s, c = np.zeros_like(d), np.zeros(m.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            mm = np.roll(m, (dy, dx), (0, 1)); s += np.roll(d, (dy, dx), (0, 1)) * mm[..., None]; c += mm
        new = (~m) & (c > 0); d[new] = s[new] / c[new][:, None]; m = m | new
    return d


def plates(k, hmax=3.0, gain=1.7, hmin=0.0):
    """Two 8 bit pictures: colour with alpha, and view normal xy + height. Glow is marked by an impossible normal."""
    g = k['em'].max(-1); lit = g > .5 * np.maximum(k['a'], .05); lit &= g > .3
    base = k['col'] * gain; e = k['em'] / np.maximum(k['em'].max(-1, keepdims=True), 1e-4); base = np.where(lit[..., None], e * k['a'][..., None], base)
    A = np.maximum(k['a'], 1e-4)[..., None]; rgb = srgb(base / A) * k['a'][..., None]
    n = k['n'] / np.maximum(np.linalg.norm(k['n'], axis=-1, keepdims=True), 1e-4); d = np.stack([n[..., 0] * .46 + .5, n[..., 1] * .46 + .5, ((k['h'] - hmin) / (hmax - hmin))], -1).clip(0, 1); d[lit, :2] = 1
    d = grow(d, k['a'] > .35)
    return np.concatenate([rgb, k['a'][..., None]], -1), d


class Atlas:
    """Shelf packer for trimmed frames."""
    def __init__(self, w=2048): self.w, self.items = w, []

    def cut(self, key, C, Dd, cx, cy):
        m = C[..., 3] > .02
        if not m.any(): self.items.append([key, None, None, 0, 0]); return
        ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]; y0, y1, x0, x1 = max(ys[0] - 1, 0), ys[-1] + 2, max(xs[0] - 1, 0), xs[-1] + 2
        self.items.append([key, C[y0:y1, x0:x1].astype(np.float32), Dd[y0:y1, x0:x1].astype(np.float32), x0 - cx, y0 - cy])

    def save(self, name, meta=None, q=84, qn=88):
        order = sorted([i for i in self.items if i[1] is not None], key=lambda i: -i[1].shape[0]); x = y = sh = 0; at = {}
        for it in order:
            h, w = it[1].shape[:2]
            if x + w + 2 > self.w: x, y, sh = 0, y + sh + 2, 0
            at[id(it)] = (x, y); x += w + 2; sh = max(sh, h)
        H = (y + sh + 7) // 8 * 8; C, Dd = np.zeros((H, self.w, 4), np.float32), np.full((H, self.w, 3), .5, np.float32); fr = {}
        for it in self.items:
            if it[1] is None: fr[it[0]] = [0, 0, 1, 1, 0, 0]; continue
            x, y = at[id(it)]; h, w = it[1].shape[:2]; C[y:y + h, x:x + w] = it[1]; Dd[y:y + h, x:x + w] = it[2]; fr[it[0]] = [int(v) for v in (x, y, w, h, it[3], it[4])]
        out = os.path.join(R, '..', 'assets', 'spr'); os.makedirs(out, exist_ok=True)
        webp(C, os.path.join(out, name + '.webp'), q); webp(Dd, os.path.join(out, name + '_n.webp'), qn)
        with open(os.path.join(out, name + '.json'), 'w') as f: json.dump(dict(meta or {}, w=self.w, h=H, f=fr), f, separators=(',', ':'))
        return H


def webp(a, path, q):
    o = oiio.ImageBuf(oiio.ImageSpec(a.shape[1], a.shape[0], a.shape[2], 'uint8')); o.set_pixels(oiio.ROI(), np.ascontiguousarray((a.clip(0, 1) * 255 + .5).astype(np.uint8))); tmp = os.path.join(O, os.path.basename(path)[:-5] + '.png'); o.write(tmp)
    import subprocess; subprocess.run([FF, '-v', 'error', '-y', '-i', tmp, '-c:v', 'libwebp', '-quality', str(q), '-compression_level', '6', path], check=True, creationflags=0x08000000)


def strip(draw, dirs=8, gap=2.6):
    """draw() builds one figure facing +x and returns its name prefix; frozen copies stand side by side, turned."""
    wipe('B1_'); pre = draw(); dg = bpy.context.evaluated_depsgraph_get(); src = [o for o in scene().collection.all_objects if o.name.startswith(pre) and o.type == 'MESH']; ms = []
    for o in src: e = o.evaluated_get(dg); ms.append((bpy.data.meshes.new_from_object(e, preserve_all_data_layers=True, depsgraph=dg), o.matrix_world.copy()))
    wipe(pre)
    for d in range(dirs):
        M = Matrix.Translation(RIGHT * gap * (d - (dirs - 1) / 2)) @ Euler((0, 0, -d * math.pi * 2 / dirs)).to_matrix().to_4x4()
        for i, (me, mw) in enumerate(ms): c = bpy.data.objects.new('B1_%d_%d' % (d, i), me); c.matrix_world = M @ mw; scene().collection.objects.link(c)


def tip(pre, M):
    """Tilt a finished figure as a whole."""
    bpy.context.view_layer.update()
    for o in scene().collection.all_objects:
        if o.name.startswith(pre): o.matrix_world = M @ o.matrix_world


def film8(atlas, anim, frames, draw, dirs=8, gap=2.6, top=2.3, hmax=2.6, gain=1.7):
    """frames: list of dicts given to draw(**frame)."""
    W, H = int(gap * PPM * dirs + 7) // 8 * 8, 344; cy = H - 84
    for i, f in enumerate(frames):
        strip(lambda: draw(**f), dirs, gap); s = scene(); s.render.resolution_x, s.render.resolution_y = W, H
        q = lens('iso', W, UPV * ((cy - H / 2) / PPM)); C, D_ = plates(cook(q), hmax, gain); step = W / dirs
        for d in range(dirs):
            x0, x1 = int(round(W / 2 + (d - (dirs - 1) / 2 - .5) * gap * PPM)), int(round(W / 2 + (d - (dirs - 1) / 2 + .5) * gap * PPM)); x0 = max(0, x0); atlas.cut('%s%d_%d' % (anim, i, d), C[:, x0:x1], D_[:, x0:x1], (W / 2 + (d - (dirs - 1) / 2) * gap * PPM) - x0, cy)
        yield i


def bake_jobs(jobs, tag):
    """Works through generators a frame at a time so Blender stays usable; writes <tag>.txt when done."""
    st = {'it': None, 'n': 0}; q = list(jobs); done = os.path.join(O, tag + '.txt')
    if os.path.exists(done): os.remove(done)
    def tick():
        try:
            if st['it'] is None:
                if not q: open(done, 'w').write('ok %d' % st['n']); return None
                st['it'] = q.pop(0)()
            try: next(st['it']); st['n'] += 1
            except StopIteration: st['it'] = None
            return .01
        except Exception:
            import traceback; open(done, 'w').write(traceback.format_exc()); return None
    bpy.app.timers.register(tick, first_interval=.1)


# ---------------------------------------------------------------- figures as the game needs them
def turn(axis, a, p=(0, 0, 0)): return Matrix.Translation(p) @ Matrix.Rotation(a, 4, axis) @ Matrix.Translation(-V(p))


def d_wizard(fall=0, flinch=0, **k):
    wizard(lum=0, **k); wipe('WL_')
    if flinch: tip('W_', turn('Y', -.2 * flinch))
    if fall: e = fall * fall; tip('W_', Matrix.Translation((0, 0, .1 * e)) @ turn('X', -.5 * e) @ turn('Y', 1.42 * e))
    return 'W_'


def d_bones(flinch=0, **k):
    skeleton(prefix='S_', **k)
    if flinch: tip('S_', turn('Y', -.22 * flinch) @ turn('Z', .3 * flinch))
    return 'S_'


def d_ghoul(flinch=0, fall=0, **k):
    ghoul(prefix='G_', **k)
    if flinch: tip('G_', Matrix.Translation((-.1 * flinch, 0, .05 * flinch)) @ turn('Y', -.25 * flinch))
    if fall: e = ease(fall); tip('G_', Matrix.Translation((0, 0, .16 * e + .12 * math.sin(fall * math.pi))) @ turn('X', 1.5 * e, (0, 0, .1)))
    return 'G_'


def cantor(ph=0, t=0, cast=0, dead=0, flinch=0):
    """The hooded one: no feet, a robe that rots away into strips, bare arms, a cracked prayer bell on a chain."""
    b = Build(23); r = b.r; T_ = math.tau; sway = math.sin(T_ * ph); lift = .26 + .05 * math.sin(T_ * ph) - .2 * dead; sink = 1 - .72 * ease(dead); ln = .16 + .12 * sway * .3 - .22 * math.sin(cast * math.pi) + .5 * dead
    def P(x, y, z): z = z * sink; return V((x + math.sin(ln) * max(0, z - .7) - .12 * max(0, .9 - z) ** 1.6, y, z + lift))
    prof = [(.16, .13, .16), (.42, .15, .2), (.68, .15, .19), (.92, .145, .18), (1.12, .155, .205), (1.27, .15, .235), (1.36, .1, .17), (1.42, .07, .08)]; n = 30
    rings = [[P(math.cos(a) * rx * (1 + .1 * math.sin(a * 6 + j * .6 + sway * .5) * (j < 5)) * (1 + .5 * dead), math.sin(a) * ry * (1 + .1 * math.sin(a * 6 + j * .6 + sway * .5) * (j < 5)) * (1 + .5 * dead), z) for a in (i / n * T_ for i in range(n))] for j, (z, rx, ry) in enumerate(prof)]
    loft(b, 'pall', rings, .3)
    for i in range(34):                                   # the hem in ribbons
        a = i / 34 * T_ + r.uniform(-.06, .06); L = r.uniform(.16, .46) * (1 - .6 * dead); f = .06 * math.sin(T_ * (ph + i * .13)); wd = V((-math.sin(a), math.cos(a), 0)) * r.uniform(.018, .034); q = P(math.cos(a) * .135, math.sin(a) * .165, .2)
        q1 = q + V((math.cos(a) * .03 - .05 + f, math.sin(a) * .03, -L * .5)); q2 = q + V((math.cos(a) * .03 - .14 + f * 2.2, math.sin(a) * .05, -L)); q1.z, q2.z = max(.02, q1.z), max(.015, q2.z); loft(b, 'pall', [[q - wd, q + wd], [q1 - wd, q1 + wd], [q2 - wd * .3, q2 + wd * .3]], r.random() * .6, close=False)
    for sd in (1, -1):
        s = P(0, sd * .2, 1.28); up_ = ease(min(1, cast * 1.6)) * (1 - ease(max(0, cast * 2.2 - 1.2))) if cast else 0; push = ease(max(0, min(1, (cast - .45) * 5))) if cast else 0
        h = P(lerp(.34, .2, up_) + .22 * push, sd * lerp(.17, .34, up_), lerp(.98 + .03 * sway * sd, 1.72, up_)); el = ik(s, h, .33, .33, V((-.3, sd, -.6))); b.tube('bone', [el, el.lerp(h, .5), h], [.019, .013, .016], 7, tint=.4)
        sl = [s.lerp(el, q) for q in (0, .5, 1)] + [el.lerp(h, .55)]; b.tube('pall', sl, [.085, .08, .085, .1], 12, tint=.35, cap=False)
        for i in range(6): a = i / 6 * T_; q = sl[-1] + V((math.cos(a) * .06, math.sin(a) * .08, 0)); wd = V((-math.sin(a), math.cos(a), 0)) * .03; loft(b, 'pall', [[q - wd, q + wd], [q - wd * .3 + V((-.03, 0, -r.uniform(.1, .28))), q + wd * .2 + V((-.03, 0, -.2))]], .5, close=False)
        d = (h - el).normalized()
        for i in range(4): o = V((0, (i - 1.5) * .017, 0)); b.tube('bone', [h, h + d * .05 + o, h + d * .1 + o * 2 + V((0, 0, .012)), h + d * .15 + o * 2.4 - V((0, 0, .015))], [.012, .008, .007, .002], 5, tint=.4)
    hm = Matrix.Translation(P(.05, 0, 1.52)) @ Euler((.1 * sway * .3, .25 - .5 * cast * (1 - cast) + .6 * dead, 0)).to_matrix().to_4x4(); H = lambda x, y, z: hm @ V((x, y, z))
    hood = [(.17, .02, .1, .15), (.13, .01, .125, .17), (.04, .0, .14, .175), (-.06, -.01, .13, .155), (-.14, -.05, .09, .11), (-.2, -.12, .045, .05), (-.25, -.2, .008, .01)]
    rg = [[H(x + (.05 * max(0, math.sin(a)) if j < 2 else 0), math.cos(a) * ry * (1 - .25 * max(0, math.sin(a)) ** 3), z + math.sin(a) * rz) for a in (i / 26 * T_ for i in range(26))] for j, (x, z, ry, rz) in enumerate(hood)]; loft(b, 'pall', rg, .25)
    skull(b, H(.05, 0, -.01), .82, 0)
    for y in (-.027, .027): b.tube('glow.void', [H(.135, y, .008), H(.147, y, .008)], [.0085, .004], 6)
    c0 = P(.16, 0, 1.12); c1 = c0 + V((.02 + .05 * sway, 0, -.34 * sink))
    for i in range(12): q = c0.lerp(c1, i / 11); b.beam('iron', q - V((.012, .008, .012)), q + V((.012, .008, .012)), .009, .009, wob=.001)
    b.tube('iron', [c1, c1 - V((0, 0, .03)), c1 - V((0, 0, .1)), c1 - V((0, 0, .14))], [.012, .04, .05, .066], 12, tint=.6)
    wipe('Q_')
    for o in b.make('Q_fig', bevel=0, smooth=SMOOTH):
        if 'pall' in o.name: m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .012
    if flinch: tip('Q_', turn('Y', -.25 * flinch))
    return 'Q_'


def bake_materials():
    folk_materials(); emis('glow.void', (.62, .3, 1), 12)
    m = bpy.data.materials.get('VM pall') or bpy.data.materials.new('VM pall'); g = Nodes(m); p = g.n('TexCoord').outputs['Object']; a, f = g.noise(p, 6, 6, .65), g.noise(p, 90, 3)
    g.surface(g.mix(g.ramp(a, .35, .68), (.03, .028, .034), (.13, .115, .12)), .85, g.bump(g.math('ADD', f, g.math('MULTIPLY', a, 2)), .6, .01))
