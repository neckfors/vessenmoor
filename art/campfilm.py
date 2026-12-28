"""The wizard at the fire: 70 frames (20 sitting, 30 getting up, 20 standing), then three transparent strips for the start screen.
Run after camp.py and film.py. Frames first, a frame at a time so Blender stays usable, then the strips."""
import bpy, os, traceback

CW, CH, COLS = 500, 750, 10
STRIPS = [('sit', 0, 20), ('rise', 20, 50), ('idle', 50, 70)]


def film_wizard(out, todo=range(70), then=None):
    """Writes out/000.png ... and out/done.txt with 'ok' or what went wrong."""
    os.makedirs(out, exist_ok=True); done = os.path.join(out, 'done.txt')
    if os.path.exists(done): os.remove(done)
    camp_view(96); camp(); wipe('W'); catchers('F_ground', 'F_'); crop(200, 120, CW, CH); q = list(todo)
    def tick():
        try:
            if not q:
                if then: then()
                open(done, 'w').write('ok'); return None
            i = q.pop(0); wipe('W'); wizard(**pose(i)); shot(os.path.join(out, '%03d.png' % i), 48, True); return .01
        except Exception: open(done, 'w').write(traceback.format_exc()); return None
    bpy.app.timers.register(tick, first_interval=.1)


def pack_wizard(src, dst, quality=88):
    import numpy as np
    for name, a, b in STRIPS:
        rows = -(-(b - a) // COLS); o = np.zeros((rows * CH, COLS * CW, 4), np.float32)
        for i in range(a, b):
            f = load(os.path.join(src, '%03d.png' % i)); y, x = divmod(i - a, COLS); o[y * CH:(y + 1) * CH, x * CW:(x + 1) * CW] = f
        save(o, os.path.join(dst, name + '.webp'), q=quality)
