"""Vessenmoor art kit: mesh builder and materials for Blender. Everything is made in code, no outside assets."""
import bpy, math, random
from mathutils import Vector, Matrix, Euler, noise

SCENE = 'Vessenmoor'
V = Vector


def scene():
    s = bpy.data.scenes.get(SCENE) or bpy.data.scenes.new(SCENE)
    bpy.context.window.scene = s
    return s


def wipe(prefix):
    for o in [o for o in bpy.data.objects if o.name.startswith(prefix)]:
        d = o.data
        bpy.data.objects.remove(o)
        if isinstance(d, bpy.types.Mesh) and not d.users:
            bpy.data.meshes.remove(d)


# ---------------------------------------------------------------- mesh builder
class Build:
    """Collects pieces per material. Each piece has its own grain coordinates (pc) and shade (tint)."""
    def __init__(self, seed=1):
        self.r = random.Random(seed)
        self.parts = {}
        self.m = Matrix()

    def raw(self, mat, verts, faces, pcs=None, tint=None, m=None):
        p = self.parts.setdefault(mat, ([], [], [], []))
        n = len(p[0]); m = self.m @ (m or Matrix())
        off = V((self.r.uniform(-50, 50), self.r.uniform(-50, 50), self.r.uniform(-50, 50)))
        t = self.r.random() if tint is None else tint
        for i, v in enumerate(verts):
            p[0].append(m @ V(v)); p[2].append((V(pcs[i]) if pcs else V(v)) + off); p[3].append(t)
        p[1].extend(tuple(n + i for i in f) for f in faces)

    def box(self, mat, c, s, rot=(0, 0, 0), wob=.012, tint=None, taper=1):
        """c centre, s full size, rot euler; corners wobble a little so nothing is ruler-straight."""
        r = self.r; hx, hy, hz = (a / 2 for a in s)
        vs = []
        for z in (-hz, hz):
            k = taper if z > 0 else 1
            for x, y in ((-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy)):
                vs.append(V((x * k + r.uniform(-wob, wob), y * k + r.uniform(-wob, wob), z + r.uniform(-wob, wob))))
        ax = max(range(3), key=lambda i: s[i])
        pcs = [V((v[ax], v[(ax + 1) % 3], v[(ax + 2) % 3])) for v in vs]
        fs = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        self.raw(mat, vs, fs, pcs, tint, Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4())

    def beam(self, mat, a, b, w, d=None, wob=.012, tint=None, up=(0, 0, 1)):
        a, b = V(a), V(b); x = (b - a); L = x.length; x.normalize()
        y = V(up).cross(x)
        if y.length < .01: y = V((0, 1, 0)).cross(x)
        y.normalize(); z = x.cross(y)
        keep = self.m
        self.m = keep @ (Matrix.Translation((a + b) / 2) @ Matrix((x, y, z)).transposed().to_4x4())
        self.box(mat, (0, 0, 0), (L, w, d or w), wob=wob, tint=tint)
        self.m = keep

    def tube(self, mat, pts, rad, n=8, tint=None, rough=0, cap=True, squash=None):
        """Round body through pts; rad per point (number, or (side, front) pair)."""
        pts = [V(p) for p in pts]; vs, fs, pc = [], [], []; L = 0
        ref = V((0, 1, 0)) if abs((pts[-1] - pts[0]).normalized().y) < .8 else V((1, 0, 0))
        for i, p in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            y = (ref - t * ref.dot(t)).normalized(); x = y.cross(t)
            if i: L += (p - pts[i - 1]).length
            ra = rad[i] if isinstance(rad, list) else rad
            rx, ry = ra if isinstance(ra, (list, tuple)) else (ra, ra)
            for k in range(n):
                a = k / n * math.tau; j = 1 + self.r.uniform(-rough, rough)
                vs.append(p + x * math.cos(a) * rx * j + y * math.sin(a) * ry * j)
                pc.append((L, math.cos(a) * rx, math.sin(a) * ry))
        for i in range(len(pts) - 1):
            for k in range(n):
                a, b = i * n + k, i * n + (k + 1) % n
                fs.append((a, b, b + n, a + n))
        if cap:
            fs.append(tuple(range(n))[::-1]); fs.append(tuple(range(len(vs) - n, len(vs))))
        self.raw(mat, vs, fs, pc, tint)

    def stone(self, mat, c, s, rot=0, n=9, tint=None):
        """A worn stone: low dome with an uneven outline."""
        r = self.r; vs, fs = [], []
        rag = [1 + r.uniform(-.13, .13) for _ in range(n)]
        for z, k in ((-.5, .92), (.1, 1), (.36, .86), (.5, .5)):
            for i in range(n):
                a = i / n * math.tau
                sq = 1 / max(abs(math.cos(a)), abs(math.sin(a))) ** .55
                vs.append((math.cos(a) * s[0] / 2 * k * rag[i] * sq * .92, math.sin(a) * s[1] / 2 * k * rag[i] * sq * .92, z * s[2]))
        for j in range(3):
            for i in range(n):
                a, b = j * n + i, j * n + (i + 1) % n
                fs.append((a, b, b + n, a + n))
        fs.append(tuple(range(3 * n, 4 * n)))
        self.raw(mat, vs, fs, None, tint, Matrix.Translation(c) @ Euler((r.uniform(-.07, .07), r.uniform(-.07, .07), rot)).to_matrix().to_4x4())

    def make(self, name, bevel=.012, smooth=('cloth', 'skin', 'leather', 'bark', 'rock', 'water', 'cloak')):
        out = []
        for mat, (vs, fs, pc, ti) in self.parts.items():
            me = bpy.data.meshes.new(name + '_' + mat); me.from_pydata(vs, [], fs)
            a = me.attributes.new('pc', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', [c for v in pc for c in v])
            a = me.attributes.new('tint', 'FLOAT', 'POINT'); a.data.foreach_set('value', ti)
            me.materials.append(material(mat)); me.update()
            if mat.split('.')[0] in smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
            o = bpy.data.objects.new(name + '_' + mat, me); scene().collection.objects.link(o)
            if bevel and mat.split('.')[0] in ('wood', 'oak', 'stone', 'plaster'):
                b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'; b.angle_limit = 1
            out.append(o)
        return out


# ---------------------------------------------------------------- materials
class Nodes:
    def __init__(self, mat):
        mat.use_nodes = True; self.t = mat.node_tree; self.t.nodes.clear()
        self.out = self.n('OutputMaterial')

    def n(self, kind, **kw):
        x = self.t.nodes.new('ShaderNode' + kind)
        for k, v in kw.items(): setattr(x, k, v)
        return x

    def put(self, sock, v):
        if isinstance(v, bpy.types.NodeSocket): self.t.links.new(v, sock)
        elif isinstance(v, (tuple, list)) and len(v) == 3 and sock.type == 'RGBA': sock.default_value = (*v, 1)
        else: sock.default_value = v

    def attr(self, name, out='Vector'):
        return self.n('Attribute', attribute_name=name).outputs[out]

    def math(self, op, a, b=0, clamp=False):
        x = self.n('Math', operation=op, use_clamp=clamp); self.put(x.inputs[0], a); self.put(x.inputs[1], b); return x.outputs[0]

    def scale(self, v, s):
        x = self.n('VectorMath', operation='MULTIPLY'); self.put(x.inputs[0], v); x.inputs[1].default_value = s; return x.outputs[0]

    def noise(self, v, scale, detail=5, rough=.6):
        x = self.n('TexNoise'); self.put(x.inputs['Vector'], v); x.inputs['Scale'].default_value = scale
        x.inputs['Detail'].default_value = detail; x.inputs['Roughness'].default_value = rough; return x.outputs[0]

    def ramp(self, f, lo, hi):
        x = self.n('MapRange'); self.put(x.inputs[0], f); x.inputs[1].default_value = lo; x.inputs[2].default_value = hi
        return x.outputs[0]

    def mix(self, f, a, b, mode='MIX'):
        x = self.n('Mix', data_type='RGBA', blend_type=mode); self.put(x.inputs[0], f); self.put(x.inputs[6], a); self.put(x.inputs[7], b)
        return x.outputs[2]

    def bump(self, h, strength, dist=.02):
        x = self.n('Bump'); x.inputs['Strength'].default_value = strength; x.inputs['Distance'].default_value = dist
        self.put(x.inputs['Height'], h); return x.outputs[0]

    def pos(self): return self.n('NewGeometry').outputs['Position']

    def up(self):
        s = self.n('SeparateXYZ'); self.put(s.inputs[0], self.n('NewGeometry').outputs['Normal']); return s.outputs[2]

    def edges(self):
        return self.n('NewGeometry').outputs['Pointiness']

    def surface(self, col, rough, normal=None, metal=0, sheen=0, **kw):
        b = self.n('BsdfPrincipled'); self.put(b.inputs['Base Color'], col); self.put(b.inputs['Roughness'], rough)
        b.inputs['Metallic'].default_value = metal
        if normal: self.put(b.inputs['Normal'], normal)
        for k, v in kw.items(): self.put(b.inputs[k.replace('_', ' ')], v)
        self.t.links.new(b.outputs[0], self.out.inputs[0]); return b


# name: dark, light
WOODS = {'oak': ((.022, .013, .008), (.105, .062, .034)), 'wood': ((.045, .034, .025), (.19, .145, .1)),
         'shingle': ((.013, .012, .012), (.062, .052, .043)), 'thatch': ((.04, .027, .012), (.17, .112, .046)), 'bark': ((.02, .016, .013), (.1, .085, .07))}
CLOTHS = {'cloak': ((.03, .012, .010), (.135, .036, .026)), 'cloth': ((.055, .045, .034), (.2, .165, .12)),
          'leather': ((.022, .013, .008), (.1, .055, .028)), 'skin': ((.24, .12, .08), (.42, .24, .17))}


def material(name):
    m = bpy.data.materials.get('VM ' + name)
    if m: return m
    m = bpy.data.materials.new('VM ' + name); g = Nodes(m); kind = name.split('.')[0]
    pc, tint = g.attr('pc'), g.attr('tint', 'Fac')
    if kind in WOODS:
        d, l = WOODS[kind]
        grain = g.noise(g.scale(pc, (2.2, 30, 30)), 1, 6, .65); knots = g.noise(g.scale(pc, (1.5, 6, 6)), 1, 3)
        f = g.ramp(g.math('ADD', g.math('MULTIPLY', grain, .7), g.math('MULTIPLY', knots, .3)), .34, .68)
        col = g.mix(f, d, l)
        col = g.mix(g.math('MULTIPLY', tint, .6), col, g.mix(.5, d, col))
        dirt = g.ramp(g.noise(g.pos(), 1.1, 5), .45, .7)
        if kind in ('shingle', 'thatch', 'bark'):   # moss collects in patches
            col = g.mix(g.math('MULTIPLY', dirt, .8), col, (.034, .043, .014))
        else: col = g.mix(g.math('MULTIPLY', dirt, .45), col, d)
        if kind == 'bark':
            pt = g.n('NewGeometry').outputs['Pointiness']; grey = g.noise(g.scale(pc, (3, 14, 14)), 2, 6, .7)
            col = g.mix(g.ramp(grey, .45, .7), col, (.115, .108, .1)); col = g.mix(g.ramp(pt, .49, .42), col, (.006, .005, .004)); col = g.mix(g.ramp(pt, .52, .6), col, (.15, .135, .12))
            g.surface(col, .93, g.bump(g.math('ADD', f, g.noise(g.scale(pc, (8, 60, 60)), 1, 6, .75)), .9, .016))
        else: g.surface(col, g.math('ADD', g.math('MULTIPLY', grain, .35), .62), g.bump(f, .7, .012))
    elif kind in CLOTHS:
        d, l = CLOTHS[kind]
        big = g.ramp(g.noise(pc, 7, 5), .3, .7); fine = g.noise(pc, 90, 2)
        col = g.mix(big, d, l); col = g.mix(g.math('MULTIPLY', tint, .5), col, d)
        g.surface(col, {'leather': .48, 'skin': .55}.get(kind, .9), g.bump(fine, .25, .006))
    elif kind in ('stone', 'rock', 'cobble'):
        a = g.noise(pc, 6, 7, .7); w = g.noise(g.pos(), .9, 5)
        col = g.mix(g.ramp(a, .32, .7), (.035, .034, .034), (.17, .16, .145))
        col = g.mix(tint, col, g.mix(.55, col, (.1, .07, .045)))
        moss = g.math('MULTIPLY', g.ramp(w, .5, .66), g.ramp(g.up(), .2, .9))
        col = g.mix(g.math('MULTIPLY', moss, .7), col, (.032, .043, .014))
        rough = g.math('ADD', g.math('MULTIPLY', a, .5), .1 if kind == 'cobble' else .5)
        g.surface(col, rough, g.bump(a, .6, .015))
    elif kind == 'plaster':
        p = g.pos(); s = g.n('SeparateXYZ'); g.put(s.inputs[0], p)
        a = g.noise(p, 2.2, 8, .7); streak = g.noise(g.scale(p, (5, 5, .5)), 1, 5)
        col = g.mix(g.ramp(a, .3, .7), (.2, .165, .12), (.4, .35, .265))
        col = g.mix(g.math('MULTIPLY', g.ramp(streak, .45, .72), .65), col, (.075, .06, .042))
        v = g.n('TexVoronoi', feature='DISTANCE_TO_EDGE'); g.put(v.inputs['Vector'], g.mix(.12, p, g.n('TexNoise').outputs[1])); v.inputs['Scale'].default_value = 1.6
        crack = g.math('MULTIPLY', g.ramp(v.outputs[0], .012, 0), g.ramp(a, .48, .6))
        col = g.mix(crack, col, (.04, .032, .024))
        g.surface(col, .92, g.bump(a, .5, .03))
    elif kind == 'ground':
        p = g.pos(); c = g.attr('mask', 'Color'); s = g.n('SeparateColor'); g.put(s.inputs[0], c)
        a, b = g.noise(p, 1.3, 8, .68), g.noise(p, 16, 6, .7)
        mud = g.mix(g.ramp(b, .3, .7), (.034, .024, .016), (.135, .094, .06))
        turf = g.mix(g.ramp(g.math('ADD', g.math('MULTIPLY', a, .6), g.math('MULTIPLY', b, .4)), .35, .65), (.03, .028, .011), (.12, .1, .038))
        edge = g.ramp(g.math('ADD', s.outputs[0], g.math('MULTIPLY', g.math('SUBTRACT', b, .5), .9)), .4, .6)
        g.surface(g.mix(edge, turf, mud), g.math('SUBTRACT', .95, g.math('MULTIPLY', edge, g.ramp(a, .42, .75))), g.bump(g.math('ADD', b, g.math('MULTIPLY', a, .8)), .8, .05))
    elif kind == 'grass':
        col = g.mix(tint, (.045, .044, .014), (.27, .215, .085)); g.surface(col, .8)
    elif kind == 'water':
        g.surface((.004, .005, .005), .04, g.bump(g.noise(g.pos(), 3, 3), .06, .02), Specular_IOR_Level=.7)
    elif kind == 'iron':
        a = g.noise(pc, 20, 5); g.surface(g.mix(g.ramp(a, .4, .65), (.05, .05, .052), (.11, .055, .03)), .45, g.bump(a, .3, .004), metal=.8)
    elif kind == 'steel':
        g.surface((.5, .5, .52), .28, metal=1)
    elif kind == 'dark':
        g.surface((.004, .003, .003), .9)
    elif kind in ('glass', 'ember', 'lamp', 'flame'):
        col, st = {'glass': ((1, .42, .11), 3.2), 'ember': ((1, .16, .02), 9), 'lamp': ((1, .5, .16), 40), 'flame': ((1, .33, .06), 14)}[kind]
        e = g.n('Emission'); a = g.noise(pc, 5 if kind == 'glass' else 12, 4)
        g.put(e.inputs[0], g.mix(g.ramp(a, .3, .75), (col[0] * .7, col[1] * .45, col[2] * .3), col))
        g.put(e.inputs[1], g.math('MULTIPLY', g.ramp(a, .15, .7), st)); g.t.links.new(e.outputs[0], g.out.inputs[0])
    return m
