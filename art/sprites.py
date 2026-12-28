"""Sprite sheet of the hero circling the fire, and the graded pictures for the mockup. Run after kit, yard, hero, fire."""
import os
PXM, W0, H0, AIM = 1600 / 22, 1600, 900, (-.3, 2.45)      # must match stage()
CW, CH, COLS = 240, 208, 16
CENTRE, LOOPS = V((.75, -2, 0)), 8                         # walk cycles per lap
RAD, FRAMES = LOOPS * STRIDE / math.tau, 192


def screen(p):
    """World point to pixel in the big picture."""
    q = Euler((math.radians(60), 0, math.radians(45))).to_matrix().transposed() @ V(p); return W0 / 2 + (q.x - AIM[0]) * PXM, H0 / 2 - (q.y - AIM[1]) * PXM


def step(i):
    a = -.6 + i / FRAMES * math.tau; p = CENTRE + V((math.cos(a), math.sin(a), 0)) * RAD
    p.z = sum(lay(p.x + dx, p.y + dy)[0] for dx in (-.25, 0, .25) for dy in (-.25, 0, .25)) / 9 + .055
    x, y = screen(p); return p, a + math.pi / 2, i / FRAMES * LOOPS % 1, round(x - CW / 2), round(y - CH * .74)


def begin(samples=40):
    s = scene(); r = s.render; r.film_transparent = True; r.resolution_x, r.resolution_y = CW, CH; s.camera.data.ortho_scale = CW / PXM; s.cycles.samples = samples
    r.image_settings.color_mode = 'RGBA'
    for o in s.collection.all_objects:
        if o.name.startswith('Y_') and o.type == 'MESH':
            if o.name.startswith(('Y_ground', 'Y_g.')) or o.name == 'Y_g': o.is_shadow_catcher = True
            else: o.hide_render = True


def frame(i, folder):
    s = scene(); p, yaw, ph, x, y = step(i); hero(p, yaw, ph, 1, i / 24)
    m = s.camera.rotation_euler.to_matrix(); s.camera.location = m @ V((AIM[0] + (x + CW / 2 - W0 / 2) / PXM, AIM[1] - (y + CH / 2 - H0 / 2) / PXM, 45))
    s.render.filepath = os.path.join(folder, f'w{i:03}.png'); bpy.ops.render.render(write_still=True)


def end():
    s = scene(); wipe('H_'); s.render.film_transparent = False; s.render.resolution_x, s.render.resolution_y = W0, H0


def grade(c):
    """Lift the night, bend shadows cold and lights warm, keep the palette narrow."""
    c = np.clip(c, 0, 1) ** .8; l = (c @ np.array([.3, .59, .11], np.float32))[..., None]; c = l + (c - l) * 1.08
    c = c * (1 + .16 * (c * (1 - c)) * 4 * (c - .32)); lo = (1 - np.clip(l * 2.4, 0, 1)) ** 2; hi = np.clip(l * 1.6 - .5, 0, 1)
    return np.clip(c + lo * np.array([.004, .010, .018], np.float32) + hi * np.array([.03, .008, -.03], np.float32), 0, 1).astype(np.float32)


def pack(folder, out):
    o = np.zeros((-(-FRAMES // COLS) * CH, COLS * CW, 4), np.float32); y, x = np.mgrid[0:CH, 0:CW]
    d = np.hypot((x - CW / 2) / (CW / 2), (y - CH * .62) / np.where(y > CH * .62, CH * .38, CH * .72)); mask = np.clip((1 - d) / .22, 0, 1)
    for i in range(FRAMES):
        f = load(os.path.join(folder, f'w{i:03}.png')); f[..., :3] = grade(f[..., :3]); f[..., 3] *= mask; b, a = divmod(i, COLS); o[b * CH:b * CH + CH, a * CW:a * CW + CW] = f
    for k in range(3): save(o[k * 4 * CH:(k + 1) * 4 * CH], out.replace('.webp', f'{k}.webp'), 'WEBP', 90)     # browsers refuse embedded pictures over 2 MB
