"""Builds and renders the yard. In Blender: exec this file with ART and OUT set."""
import bpy, os, time
def vm_load(*names):
    g = bpy.app.driver_namespace.setdefault('vm', {'__name__': 'vm'})
    for n in names: exec(compile(open(os.path.join(ART, n + '.py'), encoding='utf-8').read(), n, 'exec'), g)
    return g
def fresh_materials():
    for m in [m for m in bpy.data.materials if m.name.startswith('VM ')]: bpy.data.materials.remove(m)
def yard(parts='ground grass inn cottage furniture', out='yard1.png', **kw):
    g = vm_load('kit', 'yard', 'hero'); g['scene'](); g['wipe']('Y_'); fresh_materials()
    for f in parts.split(): t = time.time(); g[f](); print(f, round(time.time() - t, 1))
    g['stage'](**kw); g['wipe']('H_'); s = bpy.context.scene; s.render.filepath = os.path.join(OUT, out)
    t = time.time(); bpy.ops.render.render(write_still=True); print('render', round(time.time() - t, 1))