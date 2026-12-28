"""Rendering helpers: scenes, cropped actor films and lineups. Run after kit, yard, hero, fire, folk."""
import os


def studio(name, px, samples, sky=(.1, .13, .19), power=.35):
    """Fresh Cycles scene. Also switches scene() to it."""
    globals()['SCENE'] = name; s = scene(); s.render.engine = 'CYCLES'; c = s.cycles
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    c.device = 'GPU'; c.samples = samples; c.use_denoising = True; c.max_bounces = 5; c.sample_clamp_indirect = 3; s.render.use_persistent_data = False
    s.render.resolution_x, s.render.resolution_y = px; s.render.resolution_percentage = 100; s.view_settings.view_transform = 'AgX'; s.render.film_transparent = False; s.render.use_border = False
    w = bpy.data.worlds.get('VM ' + name) or bpy.data.worlds.new('VM ' + name); s.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (*sky, 1); bg.inputs[1].default_value = power
    return s


def eye(name, at, to=None, lens=35, ortho=None, rot=None):
    wipe(name); c = bpy.data.cameras.new(name); o = bpy.data.objects.new(name, c); o.location = at; c.clip_end = 300
    o.rotation_euler = rot or (V(to) - V(at)).to_track_quat('-Z', 'Y').to_euler(); c.lens = lens
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    s = scene(); s.collection.objects.link(o); s.camera = o; return o


def shot(path, samples=None, alpha=False):
    s = scene(); s.render.filepath = path; s.render.image_settings.color_mode = 'RGBA' if alpha else 'RGB'
    if samples: s.cycles.samples = samples
    bpy.ops.render.render(write_still=True)


def crop(x, y, w, h):
    """Render only this pixel box (top-left origin) of the full picture, at even pixels."""
    r = scene().render; W, H = r.resolution_x, r.resolution_y; r.use_border = r.use_crop_to_border = True
    r.border_min_x, r.border_max_x = x / W, (x + w) / W; r.border_min_y, r.border_max_y = 1 - (y + h) / H, 1 - y / H


def catchers(floor, hide):
    for o in scene().collection.all_objects:
        if o.type != 'MESH': continue
        if o.name.startswith(floor): o.is_shadow_catcher = True
        elif o.name.startswith(hide): o.hide_render = True
    scene().render.film_transparent = True


def back():
    for o in scene().collection.all_objects: o.is_shadow_catcher = False; o.hide_render = False
    scene().render.film_transparent = False; scene().render.use_border = False


def lineup():
    studio('Folk', (1500, 760), 48, power=.5); wipe('T_'); folk_materials()
    b = Build(1); b.box('rock', (0, 0, -.1), (14, 14, .2)); b.make('T_floor'); q = Euler((0, 0, math.radians(45))).to_matrix(); X = q @ V((1, 0, 0))
    eye('T_cam', q @ V((0, -8, 2.6)), (0, 0, .85), lens=50)
    light('T_key', 'POINT', q @ V((-1.5, -3.6, 2.6)), 320, (1, .62, .32), .25); light('T_rim', 'POINT', q @ V((2.5, 3, 3.2)), 260, (.5, .68, 1), .3)
    f = math.radians(-45); wizard(X * -2.3, f + .35, s=0, t=2, lum=25)
    for o in [o for o in scene().collection.all_objects if o.name.startswith('W')]: o.name = 'T1_' + o.name
