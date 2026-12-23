"""Mesh helpers for the cabin scene: boards with a per-board grain, clipped gables, lathes, cushions, plants."""
import math
import random

import bpy
import numpy as np
from mathutils import Matrix, Vector


def link(obj, parent=None):
    bpy.context.scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


def mesh_object(name, verts, faces, mat, smooth=False, hidden=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    if mat:
        me.materials.append(mat)
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.update()
    ob = bpy.data.objects.new(name, me)
    return ob if hidden else link(ob)


def bevel(ob, width=0.004, segments=2):
    m = ob.modifiers.new('bevel', 'BEVEL')
    m.width, m.segments, m.limit_method = width, segments, 'ANGLE'
    return ob


class Boards:
    """Many separate boards in one mesh. Each board carries its own grain coordinates and random tone."""

    def __init__(self, name, mat, seed=1):
        self.name, self.mat, self.rnd = name, mat, random.Random(seed)
        self.v, self.f, self.wood, self.tone = [], [], [], []

    def _push(self, verts, faces, wood):
        n = len(self.v)
        off = Vector((self.rnd.uniform(0, 60), self.rnd.uniform(0, 60), self.rnd.uniform(0, 60)))
        self.v += [Vector(v) for v in verts]
        self.f += [[i + n for i in f] for f in faces]
        self.wood += [Vector(w) + off for w in wood]
        self.tone += [self.rnd.random()] * len(verts)

    def add(self, o, a, b, c):
        """Board from corner `o` with edge vectors: a = length (grain), b = width, c = thickness."""
        o, a, b, c = map(Vector, (o, a, b, c))
        la, lb, lc = a.length, b.length, c.length
        vs, ws = [], []
        for i, j, k in ((0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0), (0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)):
            vs.append(o + a * i + b * j + c * k)
            ws.append((la * i, lb * j, lc * k))
        fs = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
        if a.cross(b).dot(c) < 0:
            fs = [f[::-1] for f in fs]
        self._push(vs, fs, ws)

    def box(self, centre, size, axis=0, rot=0.0):
        """Axis-aligned box; `axis` is the grain direction, `rot` a rotation about Z."""
        c, s, m = Vector(centre), Vector(size), Matrix.Rotation(rot, 3, 'Z')
        e = [m @ Vector((s.x, 0, 0)), m @ Vector((0, s.y, 0)), Vector((0, 0, s.z))]
        o = c - (e[0] + e[1] + e[2]) / 2
        self.add(o, e[axis], e[(axis + 1) % 3], e[(axis + 2) % 3])

    def between(self, p, q, width, depth, side=(0, 1, 0)):
        """Beam from p to q, `width` across and `depth` along `side`."""
        p, q, side = Vector(p), Vector(q), Vector(side).normalized()
        a = q - p
        b = a.cross(side).normalized() * width
        self.add(p - b / 2 - side * depth / 2, a, b, side * depth)

    def prism(self, pts, y0, y1):
        """Extrude an XZ polygon from y0 to y1, grain vertical."""
        n = len(pts)
        if n < 3:
            return
        vs = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
        fs = [list(range(n)), list(range(2 * n - 1, n - 1, -1))]
        fs += [[i, i + n, (i + 1) % n + n, (i + 1) % n] for i in range(n)]
        self._push(vs, fs, [(v[2], v[0], v[1]) for v in vs])

    def build(self, bevel_width=0.003):
        ob = mesh_object(self.name, self.v, self.f, self.mat)
        me = ob.data
        me.attributes.new('wood', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.array(self.wood, 'f').ravel())
        me.attributes.new('tone', 'FLOAT', 'POINT').data.foreach_set('value', np.array(self.tone, 'f'))
        if bevel_width:
            bevel(ob, bevel_width, 1)
        return ob


def clip_gable(x0, x1, z0, z1, half, tan):
    """Rectangle in the XZ plane clipped by the A: z <= (half - |x|) * tan. Counter-clockwise."""
    poly = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
    for sign in (1, -1):
        inside = lambda p: (half - sign * p[0]) * tan - p[1]
        out = []
        for i, p in enumerate(poly):
            q = poly[(i + 1) % len(poly)]
            dp, dq = inside(p), inside(q)
            if dp >= 0:
                out.append(p)
            if dp * dq < 0:
                t = dp / (dp - dq)
                out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        poly = out
        if len(poly) < 3:
            return []
    return poly


def soft_box(name, centre, size, mat, radius=0.06, rot=0.0, puff=0.0, seed=0):
    """Upholstered block: rounded edges, slightly domed and wrinkled."""
    bpy.ops.mesh.primitive_cube_add(size=1)
    ob = bpy.context.object
    ob.name, ob.scale = name, size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel(ob, min(radius, min(size) * 0.49), 5)
    sub = ob.modifiers.new('sub', 'SUBSURF')
    sub.subdivision_type, sub.levels, sub.render_levels = 'SIMPLE', 4, 4
    if puff:
        tex = bpy.data.textures.new(name, 'CLOUDS')
        tex.noise_scale, tex.noise_depth = 0.28, 2
        d = ob.modifiers.new('puff', 'DISPLACE')
        d.texture, d.strength, d.mid_level = tex, puff, 0.4
        d.texture_coords = 'GLOBAL'
    ob.location, ob.rotation_euler.z = centre, rot
    ob.data.materials.append(mat)
    ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons))
    return ob


def cushion(name, centre, size, mat, rotation=(0, 0, 0), thick=0.16, seed=0):
    """Pillow lying in XY before rotation: pinched corners, full centre."""
    n, vs, fs = 28, [], []
    rnd = random.Random(seed)
    ph = [rnd.uniform(0, 6.28) for _ in range(4)]
    for side in (1, -1):
        for i in range(n + 1):
            for j in range(n + 1):
                u, v = i / n * 2 - 1, j / n * 2 - 1
                h = max(0.0, (1 - u ** 4) * (1 - v ** 4)) ** 0.55
                pinch_u, pinch_v = 1 - 0.07 * (1 - v * v), 1 - 0.07 * (1 - u * u)
                wr = 0.006 * math.sin(7 * u + ph[0]) * math.sin(5 * v + ph[1]) * h
                vs.append((u * pinch_u * size[0] / 2, v * pinch_v * size[1] / 2, side * (h * thick / 2 + wr)))
    k = (n + 1) ** 2
    for s in range(2):
        for i in range(n):
            for j in range(n):
                a = s * k + i * (n + 1) + j
                q = [a, a + n + 1, a + n + 2, a + 1]
                fs.append(q if s == 0 else q[::-1])
    ob = mesh_object(name, vs, fs, mat, smooth=True)
    ob.location, ob.rotation_euler = centre, rotation
    return ob


def lathe(name, profile, mat, centre=(0, 0, 0), seg=40, smooth=True):
    """Revolve [(radius, z)] about Z."""
    vs = [(r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z) for r, z in profile for i in range(seg)]
    fs = [[a * seg + i, a * seg + (i + 1) % seg, (a + 1) * seg + (i + 1) % seg, (a + 1) * seg + i]
          for a in range(len(profile) - 1) for i in range(seg)]
    ob = mesh_object(name, vs, fs, mat, smooth)
    ob.location = centre
    return ob


def tube(name, p, q, r, mat, seg=16, r2=None):
    p, q = Vector(p), Vector(q)
    d = q - p
    r2 = r if r2 is None else r2
    m = d.to_track_quat('Z', 'Y').to_matrix()
    vs, fs = [], []
    for z, rad in ((0, r), (d.length, r2)):
        vs += [p + m @ Vector((rad * math.cos(2 * math.pi * i / seg), rad * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)]
    fs = [[i, (i + 1) % seg, (i + 1) % seg + seg, i + seg] for i in range(seg)]
    caps = [list(range(seg))[::-1], list(range(seg, 2 * seg))]
    ob = mesh_object(name, vs, fs + caps, mat)
    ob.data.polygons.foreach_set('use_smooth', [True] * seg + [False, False])
    return ob


def instance(src, loc, scale=1.0, rot=0.0, tilt=0.0):
    ob = bpy.data.objects.new(src.name + '_i', src.data)
    ob.location, ob.rotation_euler = loc, (tilt, 0, rot)
    ob.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale
    return link(ob)


# --- plants -------------------------------------------------------------------------------------------------------

def _leaf(vs, fs, base, direction, up, length, width):
    side = direction.cross(up)
    side = (side.normalized() if side.length > 1e-4 else Vector((1, 0, 0))) * width / 2
    n = len(vs)
    droop = Vector((0, 0, -length * 0.08))
    vs += [base, base + direction * length * 0.45 + side, base + direction * length + droop, base + direction * length * 0.45 - side]
    fs.append([n, n + 1, n + 2, n + 3])


def olive_tree(name, seed, bark, leaf, height=4.2, leaves=26000):
    """Gnarled multi-branch trunk and a loose canopy of narrow leaves."""
    rnd = random.Random(seed)
    vs, fs, tips = [], [], []

    def limb(p, d, length, r, depth):
        ring, steps = 8, 4
        prev = None
        for s in range(steps + 1):
            t = s / steps
            rad = r * (1 - 0.4 * t) * (1 + 0.12 * rnd.uniform(-1, 1))
            m = d.to_track_quat('Z', 'Y').to_matrix()
            start = len(vs)
            for i in range(ring):
                a = 2 * math.pi * i / ring
                k = rad * (1 + 0.16 * math.sin(3 * a + depth + s))
                vs.append(p + m @ Vector((k * math.cos(a), k * math.sin(a), 0)))
            if prev is not None:
                fs.extend([[prev + i, prev + (i + 1) % ring, start + (i + 1) % ring, start + i] for i in range(ring)])
            prev = start
            if depth >= 2:
                tips.append((p.copy(), d.copy()))
            if s < steps:
                d = (d + Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-0.3, 0.6))) * 0.22).normalized()
                p = p + d * length / steps
        if depth < 4:
            for i in range(3 if depth < 3 else 2):
                a = rnd.uniform(0, 6.28)
                nd = (d * 0.75 + Vector((math.cos(a), math.sin(a), rnd.uniform(0.0, 0.6))) * 0.75).normalized()
                limb(p.copy(), nd, length * rnd.uniform(0.62, 0.8), r * 0.55, depth + 1)

    limb(Vector((0, 0, -0.1)), Vector((rnd.uniform(-0.2, 0.2), rnd.uniform(-0.2, 0.2), 1)).normalized(), height * 0.3, height * 0.05, 0)
    nb = len(fs)
    for _ in range(leaves):
        p, d = tips[rnd.randrange(len(tips))]
        o = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 0.8))) * height * 0.042
        ld = (Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0.1, 0.8))) + d * 0.6).normalized()
        _leaf(vs, fs, p + o, ld, Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), 1)), rnd.uniform(0.07, 0.12), rnd.uniform(0.018, 0.03))
    ob = mesh_object(name, vs, fs, bark, hidden=True)
    ob.data.materials.append(leaf)
    idx = np.zeros(len(fs), 'i')
    idx[nb:] = 1
    ob.data.polygons.foreach_set('material_index', idx)
    return ob


def tuft(name, seed, mat, blades=70, height=0.4, spread=0.16, width=0.007, head=None, lean=0.45):
    """Grass or lavender tuft: tapered curved blades, optional flower heads in a second material."""
    rnd = random.Random(seed)
    vs, fs, mi = [], [], []
    for _ in range(blades):
        a, r = rnd.uniform(0, 6.28), spread * math.sqrt(rnd.random())
        p = Vector((r * math.cos(a), r * math.sin(a), 0))
        out = Vector((math.cos(a), math.sin(a), 0)) * rnd.uniform(0.1, 1) * lean
        h = height * rnd.uniform(0.55, 1)
        side = Vector((-math.sin(a), math.cos(a), 0)) * width
        n = len(vs)
        for s in range(4):
            t = s / 3
            c = p + Vector((0, 0, h * t * (1 - 0.15 * t))) + out * h * t * t
            w = side * (1 - 0.85 * t)
            vs += [c - w, c + w]
        fs += [[n + 2 * s, n + 2 * s + 1, n + 2 * s + 3, n + 2 * s + 2] for s in range(3)]
        mi += [0] * 3
        if head:
            top, d = p + Vector((0, 0, h * 0.85)) + out * h, (out * 1.5 + Vector((0, 0, 0.8))).normalized()
            for k in range(7):
                b = 2 * math.pi * rnd.random()
                _leaf(vs, fs, top + d * 0.011 * k, (d + Vector((math.cos(b), math.sin(b), 0)) * 0.9).normalized(), Vector((0.3, 0.2, 1)), 0.022, 0.014)
                mi.append(1)
    ob = mesh_object(name, vs, fs, mat, hidden=True)
    if head:
        ob.data.materials.append(head)
    ob.data.polygons.foreach_set('material_index', np.array(mi, 'i'))
    return ob


def agave(name, seed, mat, size=0.55):
    rnd = random.Random(seed)
    vs, fs = [], []
    for i in range(38):
        a, up = i * 2.4, 0.15 + 1.1 * i / 38
        d = Vector((math.cos(a) * math.cos(up), math.sin(a) * math.cos(up), math.sin(up)))
        side = Vector((-math.sin(a), math.cos(a), 0))
        ln = size * rnd.uniform(0.85, 1.05)
        n = len(vs)
        for s in range(7):
            t = s / 6
            w = size * 0.11 * (1 - t) ** 0.55 * (0.75 + 0.8 * t * (1 - t) * 2)
            c = d * ln * t + Vector((0, 0, 0.05 + 0.1 * ln * t * t))
            vs += [c - side * w + Vector((0, 0, w * 0.45)), c, c + side * w + Vector((0, 0, w * 0.45))]
        for s in range(6):
            q = n + 3 * s
            fs += [[q, q + 1, q + 4, q + 3], [q + 1, q + 2, q + 5, q + 4]]
    return mesh_object(name, vs, fs, mat, smooth=True, hidden=True)


def house_plant(name, seed, stem, leaf, height=1.4):
    rnd = random.Random(seed)
    vs, fs = [], []
    for s in range(4):
        a = s * 1.6 + rnd.random()
        lean = Vector((math.cos(a), math.sin(a), 0)) * 0.28
        top = height * rnd.uniform(0.7, 1)
        for i in range(13):
            t = 0.25 + 0.75 * i / 12
            p = Vector((0, 0, top * t)) + lean * t * t * height
            b = i * 2.4 + s
            d = Vector((math.cos(b), math.sin(b), 0.55)).normalized()
            side = Vector((-math.sin(b), math.cos(b), 0))
            ln = rnd.uniform(0.2, 0.3)
            n = len(vs)
            for k in range(8):
                u = k / 7
                w = ln * 0.33 * math.sin(math.pi * min(1, u * 0.93 + 0.05)) ** 0.75
                c = p + d * ln * u + Vector((0, 0, -0.45 * ln * u * u))
                vs += [c - side * w + Vector((0, 0, w * 0.25)), c, c + side * w + Vector((0, 0, w * 0.25))]
            for k in range(7):
                q = n + 3 * k
                fs += [[q, q + 1, q + 4, q + 3], [q + 1, q + 2, q + 5, q + 4]]
    ob = mesh_object(name, vs, fs, leaf, smooth=True)
    return ob
