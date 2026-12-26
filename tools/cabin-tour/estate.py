"""Render the whole site as seen from a drone: four cabins with pools, paths and guests, inside a fence, on the RN8.

    python estate.py --out ../../backend/database/seeders/assets/media        # the four pictures (about 15 min on 4 cores)
    python estate.py --flight 0:288 --width 1280 --samples 8 --out out/flight   # frames of the drone flight (hours; frames already there are kept)
    python estate.py --encode ../../frontend/public/media/film --out out/flight
    python estate.py --view overview --width 640 --samples 8 --out out         # quick look

Needs the same packages as render.py. No plot is chosen yet: this shows the idea to investors, not a real piece of land.
Units are metres, the road runs along X in front of the plot, Y goes away from it.
"""
import argparse
import math
import os
import random
import subprocess
import sys
import tempfile
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402
from mathutils import Matrix, Vector, noise  # noqa: E402
from PIL import Image  # noqa: E402

import geometry as g  # noqa: E402
import materials  # noqa: E402
import scene as cabin  # noqa: E402
from geometry import Boards  # noqa: E402
from render import configure  # noqa: E402

ROAD = -66.0
PLOT = (-56.0, 56.0, -54.0, 36.0)                    # x0, x1, y0, y1
GATE = (-13.0, -5.0)
CABINS = [(-39, 7, 26), (-14, 17, 8), (12, 17, -8), (36, 7, -26)]      # x, y, turn in degrees
RESTAURANT, CAFE, TOWER = (15.0, -31.0), (-29.0, -33.0), (-47.0, -40.0)
PARKING = (30.0, 53.0, -51.0, -36.0)
PANELS = (-52.0, -28.0, 27.0)                         # x from, x to, y of the first row
VIEWS = {                                             # camera, target, lens, width / height
    'overview': ((-36, -108, 40), (-1, -13, 0), 32, 16 / 10),
    'above': ((0, -78, 112), (0, -16.5, 0), 33, 16 / 10),
    'cabins': ((-8, -21, 10.5), (5, 17, 2.4), 27, 16 / 10),
    'entrance': ((-33, -80, 15), (4, -32, 1.5), 31, 16 / 10),
}
FPS, FLIGHT = 24, 288                                 # 12 seconds
# The drone comes in from the RN8 over the gate, passes the cabins and climbs until the whole site is in view.
ROUTE = [((-15, -97, 8.5), (-6, -44, 3.0)), ((-12, -78, 9.0), (-2, -28, 2.5)), ((-9, -56, 10.5), (3, -6, 2.5)), ((-3, -34, 11.5), (10, 14, 2.5)),
         ((14, -26, 14), (4, 13, 1.0)), ((36, -44, 24), (0, 0, 0)), ((44, -80, 36), (0, -10, 0)), ((34, -106, 43), (0, -13, 0))]


def curve(points, step=0.6):
    """Smooth line through the points."""
    p = [Vector((*q, 0)) for q in points]
    p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
    line = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        n = max(2, int((c - b).length / step))
        for i in range(n):
            t = i / n
            line.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return line + [p[-2]]


def paths():
    """Centre lines of the footpaths and their width."""
    out = [([(-9, -50), (-9, -40), (-6, -28), (-2, -14), (-1, -6)], 2.6),              # gate to the heart of the site
           ([(-6, -30), (2, -30), (8, -31)], 2.0), ([(-8, -34), (-16, -34), (-24, -33)], 2.0),
           ([(8, -37), (18, -41), (30, -43)], 2.2), ([(-8, -41), (0, -40), (8, -37)], 2.2),
           ([(-24, -30), (-36, -20), (-44, 4), (-47, 18), (-42, 25)], 1.4)]
    for x, y, turn in CABINS:
        d = Matrix.Rotation(math.radians(turn), 2) @ Vector((-0.5, -9.0))
        door = (x + d.x, y + d.y)
        near = Matrix.Rotation(math.radians(turn), 2) @ Vector((-0.5, -13.0))
        out.append(([(-1.5, -9), (x * 0.45, -10 + abs(x) * 0.02), (x + near.x, y + near.y), door], 1.7))
    return [(curve(p), w) for p, w in out]


def distance_to(line, x, y):
    return min(math.hypot(x - p.x, y - p.y) for p in line[::3])


def height(x, y):
    """Flat around the road and the plot, hills behind."""
    r = math.hypot(x * 0.8, max(0, y + 20))
    k = max(0.0, min(1.0, (r - 75) / 300)) * min(1.0, abs(y - ROAD) / 40)
    n = noise.fractal(Vector((x * 0.005, y * 0.005, 1.7)), 1.0, 2.1, 5)
    ridge = 1 - abs(noise.noise(Vector((x * 0.0021 + 4, y * 0.0021, 0.3))))
    return k * k * (14 * (n + 0.35) + 75 * max(0, ridge - 0.4) * k)


def ribbon(name, line, width, mat, z):
    vs, fs = [], []
    for i, p in enumerate(line):
        d = (line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]).normalized()
        w = width / 2 * (1 + 0.05 * math.sin(i * 1.3))
        vs += [p + Vector((-d.y, d.x, 0)) * w + Vector((0, 0, z)), p - Vector((-d.y, d.x, 0)) * w + Vector((0, 0, z))]
        if i:
            n = 2 * i
            fs.append([n - 2, n - 1, n + 1, n])
    return g.mesh_object(name, vs, fs, mat)


def slab(name, x0, x1, y0, y1, z, mat):
    return g.mesh_object(name, [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [[0, 1, 2, 3]], mat)


def cabin_unit(M):
    """One finished cabin with its terrace, pool and planting, as a collection that can be placed several times."""
    s = cabin.SPECS[8]
    before = set(bpy.data.objects)
    cabin.shell(s, M)
    cabin.interior(s, M)
    cabin.landscape(s, M)
    unit = bpy.data.collections.new('cabin')
    scene = bpy.context.scene.collection
    for ob in set(bpy.data.objects) - before:
        n = ob.name
        wild = n.startswith(('land', 'grass', 'rock', 'green', 'path', 'hole')) or (n.startswith('olive') and ob.scale.x > 0.5)
        far = n.startswith(('lavender', 'agave')) and ob.location.y < s.front - s.deck - 1.6
        scene.objects.unlink(ob)
        if wild or far:
            bpy.data.objects.remove(ob)
        else:
            unit.objects.link(ob)
    return s, unit


def terrain(s, M):
    vs, fs = [], []
    xs = sorted({round(math.copysign(abs(t) ** 2.2, t) * 900, 2) for t in [i / 110 for i in range(-110, 111)]})
    ys = [ROAD + math.copysign(abs(t) ** 2.0, t) * 1100 for t in [i / 170 for i in range(-50, 171)]]
    for y in ys:
        vs += [(x, y, height(x, y) - 0.02) for x in xs]
    n = len(xs)
    fs = [[j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i] for j in range(len(ys) - 1) for i in range(n - 1)]
    land = g.mesh_object('land', vs, fs, M['ground'], True)
    hv, hf = [], []
    for x, y, turn in CABINS:                                   # room for the pools
        m = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(math.radians(turn), 4, 'Z')
        v, _, f = cabin.box_mesh((*s.pool_c, 0), (s.pool[0] + 0.1, s.pool[1] + 0.1, 3.4))
        hf += [[i + len(hv) for i in q] for q in f]
        hv += [m @ Vector(p) for p in v]
    hole = g.mesh_object('holes', hv, hf, None)
    hole.hide_render = True
    cut = land.modifiers.new('hole', 'BOOLEAN')
    cut.object, cut.solver = hole, 'EXACT'


def road(M):
    slab('verge', -900, 900, ROAD - 6.2, ROAD + 6.2, 0.02, M['verge'])
    slab('asphalt', -900, 900, ROAD - 4.0, ROAD + 4.0, 0.05, M['asphalt'])
    for sg in (-1, 1):
        slab('edge', -900, 900, ROAD + sg * 3.65 - 0.07, ROAD + sg * 3.65 + 0.07, 0.058, M['paint'])
    for i in range(-60, 60):
        slab('dash', i * 9.0, i * 9.0 + 3.0, ROAD - 0.07, ROAD + 0.07, 0.058, M['paint'])
    gx = sum(GATE) / 2
    slab('drive', gx - 3.4, gx + 3.4, ROAD + 3.9, PLOT[2] + 0.5, 0.045, M['asphalt'])
    turn = [(gx + 4.0 * math.cos(a), -48.6 + 3.4 * math.sin(a), 0.03) for a in [i * math.pi / 24 for i in range(25)]]       # room to turn behind the gate
    g.mesh_object('forecourt', turn + [(gx - 4.0, PLOT[2] + 0.4, 0.03), (gx + 4.0, PLOT[2] + 0.4, 0.03)], [list(range(27))], M['track'])
    ribbon('drive_in', curve([(gx + 0.5, -48.2), (8, -47.6), (20, -46.9), (PARKING[0] + 1, -46.5)]), 5.2, M['track'], 0.033)


def fence(M):
    x0, x1, y0, y1 = PLOT
    posts, rails = Boards('fence_posts', M['cladding'], 31), Boards('fence_rails', M['deck'], 32)
    sides = [((x0, y0), (GATE[0], y0)), ((GATE[1], y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))]
    for a, b in sides:
        a, b = Vector((*a, 0)), Vector((*b, 0))
        n = round((b - a).length / 2.4)
        for i in range(n):
            p, q = a.lerp(b, i / n), a.lerp(b, (i + 1) / n)
            posts.box((p.x, p.y, 0.72), (0.15, 0.15, 1.5), 2)
            for z in (0.4, 0.8, 1.2):
                rails.between(p + Vector((0, 0, z)), q + Vector((0, 0, z)), 0.11, 0.05, (a - b).cross(Vector((0, 0, 1))))
    # the gate: two pillars, a beam with the name
    for x in GATE:
        posts.box((x, y0, 2.0), (0.42, 0.42, 4.0), 2)
    posts.box((sum(GATE) / 2, y0, 4.05), (GATE[1] - GATE[0] + 1.6, 0.34, 0.42), 0)
    posts.build(0.01), rails.build(0.004)
    sign('A-FRAME DREAM', (sum(GATE) / 2, y0 - 0.2, 4.05), 0.52, M['paint'])


def sign(text, at, size, mat, turn=0.0):
    c = bpy.data.curves.new('text', 'FONT')
    c.body, c.size, c.align_x, c.align_y, c.extrude = text, size, 'CENTER', 'CENTER', 0.015
    c.materials.append(mat)
    ob = g.link(bpy.data.objects.new('text', c))
    ob.location, ob.rotation_euler = at, (math.pi / 2, 0, turn)


def pavilion(M, x, y, w, d, name, z=3.0, rise=2.2):
    """Timber dining room: glazed front, gable roof in dark metal, terrace under a pergola."""
    wall, frame, roof = Boards(name + '_wall', M['cladding'], 41), Boards(name + '_frame', M['black'], 42), Boards(name + '_roof', M['roof'], 43)
    n = round(w / 0.16)
    for i in range(n):
        wall.box((x - w / 2 + (i + 0.5) * w / n, y + d / 2, z / 2), (w / n - 0.006, 0.08, z), 2)
    m = round(d / 0.16)
    for sx in (-1, 1):
        for i in range(m):
            t = (i + 0.5) / m
            wall.box((x + sx * w / 2, y - d / 2 + t * d, (z + rise * (1 - abs(2 * t - 1))) / 2), (0.08, d / m - 0.006, z + rise * (1 - abs(2 * t - 1))), 2)
    bays = max(3, round(w / 1.7))
    for i in range(bays + 1):
        frame.box((x - w / 2 + i * w / bays, y - d / 2, z / 2), (0.08, 0.1, z), 2)
    for zz in (0.05, 2.2, z - 0.04):
        frame.box((x, y - d / 2, zz), (w, 0.1, 0.08), 0)
    slab(name + '_floor', x - w / 2, x + w / 2, y - d / 2, y + d / 2, 0.13, M['floor'])
    g.mesh_object(name + '_glass', [(x - w / 2, y - d / 2, 0), (x + w / 2, y - d / 2, 0), (x + w / 2, y - d / 2, z), (x - w / 2, y - d / 2, z)], [[0, 1, 2, 3]], M['glass'])
    over, half = 0.7, d / 2 + 0.6
    drop = rise * half / (d / 2)
    for sg in (-1, 1):
        a, b = Vector((x - w / 2 - over, y, z + rise + 0.1)), Vector((0, sg * half, -drop))
        up = Vector((0, sg * drop, half)).normalized()
        roof.add(a, (w + 2 * over, 0, 0), b, up * 0.1)
        k = round((w + 2 * over) / 0.5)
        for i in range(k + 1):
            roof.add(a + Vector((i * (w + 2 * over) / k - 0.015, 0, 0)) + up * 0.1, b, (0.03, 0, 0), up * 0.05)
    for i in range(4):
        cabin.area((x - w / 2 + (i + 0.5) * w / 4, y, z - 0.2), 0.8, 45)
    # terrace and pergola
    td = 6.0
    deck, per = Boards(name + '_deck', M['deck'], 44), Boards(name + '_pergola', M['beam'], 45)
    k = round(td / 0.16)
    for i in range(k):
        for j in range(4):
            deck.box((x - w / 2 + (j + 0.5) * w / 4, y - d / 2 - (i + 0.5) * td / k, 0.12), (w / 4 - 0.008, td / k - 0.008, 0.06), 0)
    for i in range(4):
        px = x - w / 2 + 0.2 + i * (w - 0.4) / 3
        per.box((px, y - d / 2 - 2.9, 1.4), (0.14, 0.14, 2.7), 2)
        per.box((px, y - d / 2 - 1.5, 2.72), (0.1, 3.3, 0.18), 1)
    for i in range(9):
        per.box((x, y - d / 2 - 0.3 - i * 0.34, 2.86), (w + 0.3, 0.07, 0.1), 0)
    for b in (wall.build(0.004), frame.build(0.003), roof.build(0.004), deck.build(0.003), per.build(0.005)):
        pass
    return y - d / 2 - td


def table(M, x, y, rnd, parasol=True, seats=4):
    z = 0.15
    g.lathe('table', [(0, 0), (0.25, 0), (0.25, 0.02), (0.03, 0.05), (0.03, 0.7), (0.42, 0.72), (0.42, 0.75), (0, 0.75)], M['oak'], (x, y, z), 24)
    fr = Boards('seat', M['walnut'], rnd.randrange(999))
    turn = rnd.uniform(0, 1.5)
    for i in range(seats):
        a = turn + i * 2 * math.pi / seats
        c = Vector((x + 0.72 * math.cos(a), y + 0.72 * math.sin(a), 0))
        fr.box((c.x, c.y, z + 0.44), (0.42, 0.42, 0.05), 0, a)
        fr.box((c.x + 0.2 * math.cos(a), c.y + 0.2 * math.sin(a), z + 0.68), (0.04, 0.42, 0.42), 1, a)
        for u, v in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
            q = Matrix.Rotation(a, 2) @ Vector((u * 0.18, v * 0.18))
            fr.box((c.x + q.x, c.y + q.y, z + 0.21), (0.035, 0.035, 0.43), 2)
    fr.build(0.004)
    if parasol:
        g.lathe('parasol', [(1.55, 2.12), (1.5, 2.2), (0.0, 2.75), (0.0, 2.7), (1.45, 2.17)], M['linen'], (x, y, z), 8, False)
        g.tube('pole', (x, y, z), (x, y, z + 2.8), 0.03, M['oak'], 8)
    return [(x + 0.72 * math.cos(turn + i * 2 * math.pi / seats), y + 0.72 * math.sin(turn + i * 2 * math.pi / seats), turn + i * 2 * math.pi / seats) for i in range(seats)]


def person(M, x, y, face, rnd, sit=False, z=0.03, stride=None):
    """A small figure, meant to be seen from above; `face` is the walking direction in radians."""
    k = rnd.uniform(0.93, 1.05)
    tops, legs = ('p_white', 'p_blue', 'p_red', 'p_sand', 'p_green', 'p_black'), ('p_denim', 'p_sand', 'p_black', 'p_white')
    top, leg, skin = M[rnd.choice(tops)], M[rnd.choice(legs)], M[rnd.choice(('p_skin', 'p_skin2'))]
    m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(face - math.pi / 2, 4, 'Z') @ Matrix.Scale(k, 4)
    hip = 0.5 if sit else 0.88
    step = (rnd.choice((-1, 1)) if stride is None else math.sin(stride)) * 0.24

    def part(a, b, r, r2, mat):
        g.tube('person', m @ Vector(a), m @ Vector(b), r, mat, 10, r2)

    def ball(c, r, mat, sx=1.0, sz=1.0):
        prof = [(r * sx * math.sin(math.pi * i / 10), -r * sz * math.cos(math.pi * i / 10)) for i in range(11)]
        o = g.lathe('person', prof, mat, m @ Vector(c), 14)
        o.rotation_euler.z = face - math.pi / 2
        return o
    for sg in (-1, 1):
        if sit:
            part((sg * 0.09, 0, hip), (sg * 0.1, 0.42, hip), 0.085, 0.065, leg), part((sg * 0.1, 0.42, hip), (sg * 0.1, 0.44, 0.03), 0.06, 0.045, leg)
        else:
            part((sg * 0.09, 0, hip), (sg * 0.1, sg * step, 0.06), 0.09, 0.05, leg)
            part((sg * 0.1, sg * step - 0.05, 0.04), (sg * 0.1, sg * step + 0.17, 0.04), 0.045, 0.04, M['p_black'])
        part((sg * 0.2, 0, hip + 0.53), (sg * 0.25, (0.2 if sit else -sg * step * 0.7), hip + 0.08), 0.05, 0.035, top if rnd.random() < 0.5 else skin)
    part((0, 0, hip - 0.06), (0, 0, hip + 0.5), 0.15, 0.19, top)
    ball((0, 0, hip + 0.5), 0.19, top, 1, 0.55)
    part((0, 0, hip + 0.55), (0, 0.01, hip + 0.68), 0.05, 0.05, skin)
    ball((0, 0.02, hip + 0.77), 0.105, skin, 0.92, 1.18)
    if rnd.random() < 0.35:
        g.lathe('person', [(0.25, 0), (0.24, 0.02), (0.12, 0.03), (0.11, 0.12), (0, 0.14)], M['p_sand'], m @ Vector((0, 0.01, hip + 0.8)), 18)
    else:
        ball((0, -0.015, hip + 0.80), 0.112, M[rnd.choice(('p_hair', 'p_hair', 'p_hair2'))], 0.95, 1.05)


def car(M, x, y, turn, paint):
    """Family car: rounded body, dark windows, wheels."""
    m = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(turn, 4, 'Z')

    def loft(name, side, width, top, mat, smooth):
        # side view (length, height), extruded across; `top` narrows the upper points
        hi = max(z for _, z in side)
        lo = min(z for _, z in side)
        vs = []
        for sg in (-1, 1):
            vs += [m @ Vector((a, sg * width / 2 * (1 - top * ((z - lo) / (hi - lo)) ** 1.5), z)) for a, z in side]
        n = len(side)
        fs = [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, (i + 1) % n + n, i + n] for i in range(n)]
        o = g.mesh_object(name, vs, fs, mat, smooth)
        o.modifiers.new('bevel', 'BEVEL').width = 0.09 if smooth else 0.03
        o.modifiers['bevel'].segments = 4
        o.modifiers.new('normals', 'WEIGHTED_NORMAL')
    loft('car', [(-2.15, 0.32), (2.12, 0.3), (2.2, 0.55), (2.12, 0.78), (1.05, 0.98), (-2.1, 1.02), (-2.2, 0.7)], 1.82, 0.08, paint, True)
    loft('car_glass', [(-2.02, 0.95), (1.12, 0.95), (0.35, 1.46), (-1.55, 1.5)], 1.66, 0.2, M['carglass'], False)
    loft('car_roof', [(-1.6, 1.46), (0.42, 1.43), (0.2, 1.52), (-1.4, 1.56)], 1.4, 0.06, paint, True)
    for a in (-1.35, 1.35):
        for sg in (-1, 1):
            g.tube('wheel', m @ Vector((a, sg * 0.72, 0.33)), m @ Vector((a, sg * 0.93, 0.33)), 0.33, M['tyre'], 20)
            g.tube('rim', m @ Vector((a, sg * 0.9, 0.33)), m @ Vector((a, sg * 0.945, 0.33)), 0.2, M['steel'], 14)


def water_tower(M):
    x, y = TOWER
    top, b = 7.2, Boards('tower', M['beam'], 51)
    leg = lambda sx, sy, z: Vector((x + sx * (2.0 - 0.6 * z / top), y + sy * (2.0 - 0.6 * z / top), z))
    corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for c in corners:
        b.between(leg(*c, 0), leg(*c, top), 0.24, 0.24, (1, 0, 0))
    for (c, d) in zip(corners, corners[1:] + corners[:1]):
        side = Vector((c[1] - d[1], d[0] - c[0], 0))
        for z0, z1 in ((0.3, 3.7), (3.7, top - 0.1)):
            b.between(leg(*c, z0), leg(*d, z1), 0.12, 0.08, side), b.between(leg(*d, z0), leg(*c, z1), 0.12, 0.08, side)
            b.between(leg(*c, z1), leg(*d, z1), 0.18, 0.12, side)
    for i in range(18):
        b.box((x - 1.75 + i * 3.5 / 17, y, top + 0.06), (0.19, 3.6, 0.07), 1)
    b.build(0.008)
    tank, r, h = Boards('tank', M['cladding'], 52), 1.6, 2.7
    for i in range(44):
        a = 2 * math.pi * i / 44
        tank.box((x + r * math.cos(a), y + r * math.sin(a), top + 0.1 + h / 2), (0.07, 2 * math.pi * r / 44 - 0.006, h), 2, a)
    tank.build(0.006)
    for z in (0.35, 1.35, 2.35):
        g.lathe('hoop', [(r + 0.04, 0), (r + 0.065, 0), (r + 0.065, 0.07), (r + 0.04, 0.07)], M['steel'], (x, y, top + 0.1 + z), 60)
    g.lathe('tank_roof', [(0, 1.15), (r + 0.3, 0), (r + 0.25, -0.05), (0, 1.0)], M['roof'], (x, y, top + h + 0.1), 16, False)
    ladder = Boards('ladder', M['black'], 53)
    for sx in (-0.22, 0.22):
        ladder.between((x + sx, y - 2.35, 0), (x + sx, y - 1.85, top + 0.2), 0.04, 0.04, (1, 0, 0))
    for i in range(24):
        ladder.box((x, y - 2.35 + 0.5 * i / 24, 0.3 * i + 0.2), (0.44, 0.03, 0.03), 0)
    ladder.build(0)


def ground_solar(M):
    x0, x1, y = PANELS
    pan, fr = Boards('gsolar', M['solar']), Boards('gsolar_frame', M['steel'])
    tilt = math.radians(28)
    u, n = Vector((0, math.cos(tilt), math.sin(tilt))), Vector((0, -math.sin(tilt), math.cos(tilt)))
    for row in range(2):
        yy = y + row * 5.0
        k = int((x1 - x0) / 1.16)
        for i in range(k):
            for j in range(2):
                o = Vector((x0 + i * 1.16, yy, 0.55)) + u * (j * 1.76)
                fr.add(o, u * 1.72, (1.12, 0, 0), n * 0.035)
                for a in range(6):
                    for b in range(10):
                        pan.add(o + Vector((0.025 + a * 0.179, 0, 0)) + u * (0.025 + b * 0.168) + n * 0.035, u * 0.162, (0.173, 0, 0), n * 0.003)
        for i in range(0, k + 1, 3):
            for t in (0.4, 3.0):
                p = Vector((x0 + min(i, k) * 1.16, yy, 0.55)) + u * t
                fr.box((p.x, p.y, p.z / 2), (0.08, 0.08, p.z), 2)
    fr.build(0), pan.build(0)


def parking(M, rnd):
    x0, x1, y0, y1 = PARKING
    slab('parking', x0, x1, y0, y1, 0.035, M['track'])
    paints = [M[k] for k in ('c_white', 'c_grey', 'c_black', 'c_red', 'c_blue', 'c_sand')]
    n = 8
    w = (x1 - x0 - 1) / n
    for i in range(n + 1):
        slab('bay', x0 + 0.5 + i * w - 0.05, x0 + 0.5 + i * w + 0.05, y1 - 5.4, y1 - 0.4, 0.042, M['paint'])
    for i in (0, 1, 3, 4, 6, 7):
        car(M, x0 + 0.5 + (i + 0.5) * w, y1 - 2.9, math.pi / 2 * rnd.choice((-1, 1)), paints[i % len(paints)])
    shade = Boards('carport', M['beam'], 61)
    for i in range(0, n + 1, 2):
        shade.box((x0 + 0.5 + i * w, y1 - 0.7, 1.35), (0.16, 0.16, 2.7), 2), shade.box((x0 + 0.5 + i * w, y1 - 4.6, 1.35), (0.16, 0.16, 2.7), 2)
        shade.box((x0 + 0.5 + i * w, y1 - 2.65, 2.75), (0.12, 4.6, 0.2), 1)
    for i in range(15):
        shade.box(((x0 + x1) / 2, y1 - 0.5 - i * 0.31, 2.9), (x1 - x0 - 0.6, 0.12, 0.08), 0)
    shade.build(0.006)
    traffic = []
    for x, lane, turn, k in ((-46, -1.85, 0, 1), (23, 1.85, math.pi, 0), (72, -1.85, 0, 4)):      # on the RN8
        before = set(bpy.data.objects)
        car(M, x, ROAD + lane, turn, paints[k])
        traffic += [(ob, ob.location.x, math.cos(turn)) for ob in set(bpy.data.objects) - before]
    car(M, sum(GATE) / 2 + 0.6, -58.2, math.pi / 2, paints[3])
    return traffic


def planting(M, lines, rnd):
    x0, x1, y0, y1 = PLOT
    boxes = [(RESTAURANT[0] - 8.5, RESTAURANT[0] + 8.5, RESTAURANT[1] - 11, RESTAURANT[1] + 5), (CAFE[0] - 5, CAFE[0] + 5, CAFE[1] - 9.5, CAFE[1] + 4),
             (TOWER[0] - 3.5, TOWER[0] + 3.5, TOWER[1] - 3.5, TOWER[1] + 3.5), PARKING, (PANELS[0] - 1, PANELS[1] + 1, PANELS[2] - 1.5, PANELS[2] + 9),
             (GATE[0] - 1, GATE[1] + 1, ROAD, y0 + 1), (GATE[0], PARKING[0] + 2, -50.5, -43.8), (-900, 900, ROAD - 6.5, ROAD + 6.5)]
    s = cabin.SPECS[8]
    turned = [(x, y, math.radians(-t)) for x, y, t in CABINS]

    def free(x, y, pad):
        if any(a - pad < x < b + pad and c - pad < y < d + pad for a, b, c, d in boxes):
            return False
        for cx, cy, a in turned:
            dx, dy = x - cx, y - cy
            u, v = dx * math.cos(a) - dy * math.sin(a), dx * math.sin(a) + dy * math.cos(a)
            if -s.half - 1.8 - pad < u < s.pool_c[0] + s.pool[0] / 2 + 1.8 + pad and s.front - s.deck - 2 - pad < v < s.back + 1.2 + pad:
                return False
        if x0 < x < x1 and y0 < y < y1:
            return all(distance_to(line, x, y) > w / 2 + 0.25 + pad for line, w in lines)
        return True

    def put(kind, x, y, k):
        g.instance(bpy.data.objects[kind], (x, y, height(x, y) - 0.03), k, rnd.uniform(0, 6.28))
    for line, w in lines:                                        # lavender along the paths
        for i, p in enumerate(line[1:-1:1]):
            d = (line[i + 2] - line[i]).normalized()
            for sg in (-1, 1):
                q = p + Vector((-d.y, d.x, 0)) * sg * (w / 2 + 0.45 + rnd.uniform(-0.08, 0.12))
                if noise.noise(Vector((q.x * 0.16, q.y * 0.16, 3))) > -0.12 and free(q.x, q.y, -0.02):
                    put('lavender%d' % rnd.randrange(2), q.x, q.y, rnd.uniform(0.9, 1.3))
    trees, tries = [], 0
    while len(trees) < 88 and tries < 9000:                      # olive trees inside the plot
        tries += 1
        x, y = rnd.uniform(x0 + 2, x1 - 2), rnd.uniform(y0 + 2, y1 - 1.5)
        if free(x, y, 2.0) and all(math.hypot(x - a, y - b) > 4.6 for a, b in trees):
            trees.append((x, y))
            put('olive%d' % rnd.randrange(3), x, y, rnd.uniform(1.0, 1.55))
    for x, y in trees:
        for _ in range(5):
            a, r = rnd.uniform(0, 6.28), rnd.uniform(0.8, 1.7)
            if free(x + r * math.cos(a), y + r * math.sin(a), 0):
                put(rnd.choice(('agave0', 'agave1', 'green0', 'lavender0', 'lavender1')) if _ > 1 else ('agave0', 'rock1')[_], x + r * math.cos(a), y + r * math.sin(a), rnd.uniform(0.2, 0.35) if _ == 1 else rnd.uniform(0.7, 1.2))
    n = 0
    while n < 26000:                                             # drifts of grass: greener inside, dry outside
        x, y = rnd.gauss(0, 58), rnd.uniform(-125, 90)
        inside = x0 < x < x1 and y0 < y < y1
        drift = noise.noise(Vector((x * 0.09, y * 0.09, 9))) + 0.35 * noise.noise(Vector((x * 0.5, y * 0.5, 4)))
        if drift < (0.02 if inside else 0.12) or not free(x, y, 0.1):
            n += 0.3
            continue
        put(rnd.choice(('green0', 'green0', 'green0', 'grass0', 'lavender0')) if inside else rnd.choice(('grass0', 'grass1', 'grass2', 'green0')), x, y, rnd.uniform(0.6, 1.5) * min(1.2, 0.7 + drift))
        n += 1
    for _ in range(1100):                                         # trees outside
        r, a = 66 + 420 * rnd.random() ** 1.4, rnd.uniform(-0.3, math.pi + 0.3)
        x, y = r * math.cos(a) * 1.15, r * math.sin(a) - 10
        if noise.noise(Vector((x * 0.016, y * 0.016, 2))) > -0.08 and abs(y - ROAD) > 11 and not (x0 - 4 < x < x1 + 4 and y0 - 4 < y < y1 + 4):
            put('olive%d' % rnd.randrange(3), x, y, rnd.uniform(0.8, 1.4))


def walkers(M, lines, t=0.0):
    """People on the paths, `t` seconds after the start. Returns what was made, so that the next frame can replace it."""
    walk = [(0, .35, 0), (0, .37, 1), (0, .72, 0), (6, .5, 0), (6, .53, 1), (7, .6, 0), (8, .55, 0), (8, .58, 1), (9, .45, 0), (9, .8, 0), (9, .83, 1), (1, .5, 0), (2, .4, 0), (3, .5, 0), (3, .54, 1), (0, .6, 1), (4, .4, 0), (5, .45, 0)]
    before = set(bpy.data.objects)
    for n, (k, start, side) in enumerate(walk):
        line, _ = lines[k]
        way = 1 if start < 0.5 else -1
        at = max(6.0, min(len(line) - 2.0, start * len(line) + way * 0.95 * t / 0.6))          # points are 0.6 m apart
        i = int(at)
        d = (line[i + 1] - line[i - 1]).normalized() * way
        p = line[i].lerp(line[i + 1], at - i) + Vector((-d.y, d.x, 0)) * (0.36 if side else -0.36)
        person(M, p.x, p.y, math.atan2(d.y, d.x), random.Random(n + 5), stride=n * 1.7 + 1.0 + t * 5.6)
    return set(bpy.data.objects) - before


def guests(M, seats, rnd):
    for x, y, a in seats:
        if rnd.random() < 0.5:
            person(M, x, y, a + math.pi, rnd, True, 0.12)
    for x, y, turn in CABINS:                                    # by the pools and on the terraces
        m = Matrix.Rotation(math.radians(turn), 2)
        for u, v in rnd.sample([(9.6, -1.0), (5.0, -6.0), (1.6, -6.2), (-0.4, -9.6), (4.7, -2.0)], 2):
            q = m @ Vector((u, v))
            person(M, x + q.x, y + q.y, rnd.uniform(0, 6.28), rnd, z=0.5 if v == -6.2 else 0.03)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    M, rnd = materials.library(), random.Random(21)
    P = materials.plain
    M.update({
        'asphalt': P('asphalt', '#4a4947', 0.95, 0, 0.5, 60, 0.12), 'verge': P('verge', '#a48a68', 1.0, 0, 0.5, 30, 0.12), 'track': P('track', '#b7a184', 1.0, 0, 0.6, 40, 0.1),
        'paint': P('paint', '#f1efe8', 0.7), 'tyre': P('tyre', '#1a1a1a', 0.9), 'carglass': P('carglass', '#0d1114', 0.05),
        'c_white': P('c_white', '#eeeeea', 0.22), 'c_grey': P('c_grey', '#7f8488', 0.25, 0.5), 'c_black': P('c_black', '#1c1e20', 0.2), 'c_red': P('c_red', '#8f2a22', 0.22),
        'c_blue': P('c_blue', '#2c4a63', 0.22, 0.3), 'c_sand': P('c_sand', '#b5a27f', 0.3),
        'p_white': P('p_white', '#ece8df', 0.9), 'p_blue': P('p_blue', '#3f6a8c', 0.9), 'p_red': P('p_red', '#b04a35', 0.9), 'p_sand': P('p_sand', '#cdb48a', 0.9), 'p_green': P('p_green', '#5c7a55', 0.9),
        'p_black': P('p_black', '#232323', 0.9), 'p_denim': P('p_denim', '#3a4a63', 0.9), 'p_skin': P('p_skin', '#c08a63', 0.6), 'p_skin2': P('p_skin2', '#e0b493', 0.6),
        'p_hair': P('p_hair', '#241a14', 0.7), 'p_hair2': P('p_hair2', '#7a5836', 0.7)})
    cabin.sky()
    cabin.prototypes(M)
    s, unit = cabin_unit(M)
    for x, y, turn in CABINS:
        e = g.link(bpy.data.objects.new('cabin', None))
        e.instance_type, e.instance_collection = 'COLLECTION', unit
        e.location, e.rotation_euler.z = (x, y, 0), math.radians(turn)
    terrain(s, M)
    road(M)
    lines = paths()
    for i, (line, w) in enumerate(lines):
        ribbon(f'path{i}', line, w, M['gravel'], 0.012 + i * 0.002)
    g.mesh_object('plaza', [(-1.5 + 4.4 * math.cos(a), -9 + 4.4 * math.sin(a), 0.036) for a in [i * math.pi / 24 for i in range(48)]], [list(range(48))], M['gravel'])
    g.lathe('firepit', [(0.0, 0.1), (0.75, 0.1), (0.8, 0.4), (1.05, 0.4), (1.1, 0.0)], M['stone'], (-1.5, -9, 0.03), 32)
    bench = Boards('benches', M['oak'], 71)
    for i in range(5):
        a = i * 2 * math.pi / 5 + 0.3
        bench.box((-1.5 + 2.7 * math.cos(a), -9 + 2.7 * math.sin(a), 0.43), (0.45, 1.9, 0.09), 1, a)
        for k in (-0.7, 0.7):
            q = Matrix.Rotation(a, 2) @ Vector((2.7, k))
            bench.box((-1.5 + q.x, -9 + q.y, 0.2), (0.4, 0.1, 0.4), 2, a)
    bench.build(0.01)
    fence(M)
    seats = []
    for (x, y), w, d, name in ((RESTAURANT, 13.0, 6.5, 'restaurant'), (CAFE, 6.0, 4.4, 'cafe')):
        y1 = pavilion(M, x, y, w, d, name, 3.0 if w > 8 else 2.8, 2.2 if w > 8 else 1.5)
        for i in range(4 if w > 8 else 2):
            tx = x - w / 2 + (i + 0.5) * w / (4 if w > 8 else 2)
            seats += table(M, tx, y1 + 1.5, rnd) + (table(M, tx, y1 + 4.5, rnd, False) if w > 8 else [])
        sign('RESTAURANT' if w > 8 else 'CAFÉ', (x, y - d / 2 - 3.05, 3.28), 0.62, M['paint'])
    # name of the road
    post = Boards('road_sign', M['steel'], 81)
    post.box((3.0, ROAD + 5.6, 1.4), (0.09, 0.09, 2.8), 2)
    post.build(0)
    plate = Boards('road_plate', M['c_blue'], 82)
    plate.box((3.0, ROAD + 5.5, 2.7), (2.0, 0.05, 1.0))
    plate.build(0.01)
    sign('RN 8', (3.0, ROAD + 5.46, 2.7), 0.62, M['paint'])
    water_tower(M)
    ground_solar(M)
    traffic = parking(M, rnd)
    planting(M, lines, rnd)
    guests(M, seats, rnd)
    return M, lines, traffic


def route(p):
    """Camera and target at p (0 to 1), slowing down at the end."""
    p = p + 0.18 * math.sin(math.pi * p) * p * (1 - p) if p < 1 else 1.0
    u = (1 - (1 - p) ** 1.35) * (len(ROUTE) - 1)
    i = min(int(u), len(ROUTE) - 2)
    t, pts = u - i, [ROUTE[max(0, min(len(ROUTE) - 1, k))] for k in range(i - 1, i + 3)]
    out = []
    for w in (0, 1):
        a, b, c, d = (Vector(q[w]) for q in pts)
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out


def fly(numbers, folder, cam, M, lines, traffic):
    crowd = walkers(M, lines)
    for i in numbers:
        path = os.path.abspath(f'{folder}/{i:04d}.png')
        if os.path.exists(path):
            continue
        t, seconds = time.time(), i / FPS
        for ob in crowd:
            bpy.data.meshes.remove(ob.data)
        crowd = walkers(M, lines, seconds)
        for ob, x, way in traffic:
            ob.location.x = x + way * 14 * seconds
        at, look = route(i / (FLIGHT - 1))
        cam.location, cam.rotation_euler = at, (look - at).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
        print(f'{i}: {time.time() - t:.0f}s', flush=True)


def encode(frames, target):
    os.makedirs(target, exist_ok=True)
    for width, crf in ((1280, 26), (640, 26)):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', f'{frames}/%04d.png', '-vf', f'scale={width}:-2:flags=lanczos', '-c:v', 'libx264', '-preset', 'veryslow',
                        '-crf', str(crf), '-pix_fmt', 'yuv420p', '-g', '48', '-movflags', '+faststart', '-an', f'{target}/estate-{width}.mp4'], check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='out')
    ap.add_argument('--view', nargs='*', default=list(VIEWS))
    ap.add_argument('--width', type=int, default=1920)
    ap.add_argument('--samples', type=int, default=40)
    ap.add_argument('--flight', nargs='*', help='frames of the flight, as from:to[:step]')
    ap.add_argument('--encode', help='folder for the finished video')
    a = ap.parse_args()
    if a.encode:
        return encode(a.out, a.encode)
    os.makedirs(a.out, exist_ok=True)
    t = time.time()
    M, lines, traffic = build()
    print(f'built in {time.time() - t:.0f}s', flush=True)
    cam = configure(a.width, a.samples, (a.width, a.width))
    sc = bpy.context.scene
    sc.render.use_persistent_data = True
    sc.view_settings.exposure = 0.35
    if a.flight:
        sc.render.resolution_x, sc.render.resolution_y, cam.data.lens = a.width, round(a.width * 9 / 16), 27
        return fly([i for f in a.flight for i in range(*map(int, f.split(':')))], a.out, cam, M, lines, traffic)
    walkers(M, lines)
    for name in a.view:
        t = time.time()
        at, look, lens, ratio = VIEWS[name]
        sc.render.resolution_x, sc.render.resolution_y = a.width, round(a.width / ratio)
        cam.data.lens, cam.location = lens, at
        cam.rotation_euler = (Vector(look) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
        path = os.path.join(tempfile.gettempdir(), f'estate-{name}.png')
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        Image.open(path).convert('RGB').save(f'{a.out}/estate-{name}.webp', quality=84, method=6)
        print(f'{name}: {time.time() - t:.0f}s', flush=True)


if __name__ == '__main__':
    main()
