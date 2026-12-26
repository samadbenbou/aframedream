"""Parametric A-frame cabin: one model, four footprints. Units are metres, Z up, front gable facing -Y.

Heights, layout and furniture are a design concept, not construction drawings.
"""
import math
import random
from dataclasses import dataclass, field

import bpy
from mathutils import Vector, noise

import geometry as g
import materials
from geometry import Boards, clip_gable

FLOOR = 0.5      # finished floor above the ground
WALL = 0.26      # roof build-up, measured square to the slope


@dataclass
class Spec:
    size: int                 # footprint side
    pitch: float              # roof angle, degrees
    mezz: float               # height of the mezzanine floor above the ground floor
    mezz_depth: float
    rear: float               # depth of the closed rooms behind the kitchen
    stair_x: float
    stair_run: float
    deck: float               # terrace depth
    pool: tuple               # width, length
    chairs: int
    bed: float
    views: dict = field(default_factory=dict)

    def __post_init__(self):
        s = self.size
        self.tan = math.tan(math.radians(self.pitch))
        self.half = s / 2
        self.ridge = self.half * self.tan
        self.inner = self.half - WALL / math.sin(math.radians(self.pitch))
        self.front, self.back = -s / 2, s / 2
        self.edge = self.back - self.mezz_depth       # front edge of the mezzanine
        self.part = self.back - self.rear             # kitchen wall
        self.pool_c = (self.half + 1.6 + self.pool[0] / 2, self.front - self.deck + self.pool[1] / 2 - 0.4)

    def w(self, z):
        """Clear half width at height z above the floor."""
        return self.inner - z / self.tan


SPECS = {
    6: Spec(6, 60, 2.45, 2.6, 1.75, 0.42, 0.95, 3.0, (2.4, 4.6), 2, 1.5),
    8: Spec(8, 60, 2.6, 3.4, 2.3, 0.85, 1.15, 3.6, (2.8, 6.0), 4, 1.6),
    10: Spec(10, 57, 2.7, 4.3, 3.0, 1.45, 1.9, 4.2, (3.4, 7.5), 6, 1.8),
    12: Spec(12, 54, 2.75, 5.2, 3.7, 1.95, 2.1, 4.8, (4.0, 9.0), 6, 1.8),
}

for s in SPECS.values():
    e = 1.62
    s.views = {
        'garden': (-s.half - 1.2, s.front - s.deck - 1.6 - 0.2 * s.size, 1.65),
        'pool': (s.pool_c[0] + 0.3, s.pool_c[1] - s.pool[1] / 2 - 1.5, 1.65),
        'living': (-0.09 * s.size, s.front + 0.29 * s.size, FLOOR + e - 0.05),
        'kitchen': (-0.17 * s.size, s.edge - 0.05, FLOOR + e),
        'mezzanine': (-0.03 * s.size, s.edge + 0.55, FLOOR + s.mezz + (1.3 if s.size == 6 else 1.55)),
    }


def lift(ob, z=FLOOR):
    ob.location.z += z
    return ob


def shell(s, M):
    """Platform, roof, frame, lining and gables. Heights are built from z=0 at floor level, then lifted."""
    y0, y1 = s.front, s.back
    a = math.radians(s.pitch)
    up = lambda sg: Vector((-sg * math.cos(a), 0, math.sin(a)))
    nrm = lambda sg: Vector((sg * math.sin(a), 0, math.cos(a)))
    out = []

    slab = Boards('platform', M['concrete'])
    slab.box((0, 0, -0.2), (s.size + 0.1, s.size, 0.24))
    out.append(slab.build())

    floor = Boards('floor', M['floor'], 2)
    rnd = random.Random(4)
    x, pw = -s.inner - 0.05, 0.16
    while x < s.inner:
        y = y0 - rnd.uniform(0, 1.8)
        while y < y1:
            ln = rnd.uniform(1.6, 2.6)
            a0, a1 = max(y, y0), min(y + ln, y1)
            if a1 - a0 > 0.05:
                floor.add((x, a0, -0.02), (0, a1 - a0 - 0.0015, 0), (pw - 0.0015, 0, 0), (0, 0, 0.02))
            y += ln
        x += pw
    out.append(floor.build(0.0012))

    # Roof: metal skin with standing seams, insulated core, timber lining, glulam frames
    slope = s.half / math.cos(a)
    fo, ro, eave = 0.95, 0.35, 0.42
    skin, lining, beams = Boards('roof', M['roof']), Boards('lining', M['lining'], 5), Boards('frames', M['beam'], 6)
    core, fascia = Boards('core', M['walnut']), Boards('fascia', M['cladding'], 7)
    for sg in (1, -1):
        foot, u, n = Vector((sg * s.half, 0, 0)), up(sg), nrm(sg)
        base = foot - u * eave
        core.add(base + Vector((0, y0 - fo, 0)) - n * 0.2, u * (slope + eave), (0, s.size + fo + ro, 0), n * 0.2)
        skin.add(base + Vector((0, y0 - fo - 0.03, 0)), u * (slope + eave + 0.03), (0, s.size + fo + ro + 0.06, 0), n * 0.03)
        y = y0 - fo
        while y <= y1 + ro + 0.01:
            skin.add(base + Vector((0, y - 0.012, 0)) + n * 0.03, u * (slope + eave), (0, 0.024, 0), n * 0.035)
            y += (s.size + fo + ro) / round((s.size + fo + ro) / 0.48)
        # soffit and lining boards run the length of the house
        foot_in = Vector((sg * s.inner, 0, 0))
        t, sl = -eave * 0.6, s.inner / math.cos(a)
        while t < sl:
            for ya, yb, o in ((y0 - fo + 0.02, y0, 0.03), (y0, y1, 0.0)):
                lining.add(foot_in + u * t + Vector((0, ya, 0)) - n * o * 0, (0, yb - ya, 0), u * 0.137, n * 0.02)
            t += 0.14
        for yy in (y0 - fo - 0.045, y1 + ro):
            fascia.add(base + Vector((0, yy + 0.002 * sg, 0)) - n * 0.27, u * (slope + eave - 0.0), (0, 0.045, 0), n * 0.30)
    skin.box((0, (ro - fo) / 2, s.ridge + 0.03), (0.3, s.size + fo + ro + 0.06, 0.05), 1)
    n_f = max(5, round(s.size / 1.35) + 1)
    bw, bd = 0.10, 0.2
    for i in range(n_f):
        y = y0 + 0.12 + (s.size - 0.42) * i / (n_f - 1)
        for sg in (1, -1):
            u, n = up(sg), nrm(sg)
            yy = y + 0.002 * sg      # the two rafters cross at the ridge: faces in one plane would render black
            p = Vector((sg * s.inner, yy, 0)) - n * bd / 2
            q = Vector((0, yy, s.inner * s.tan)) - n * bd / 2 - u * 0.02
            beams.between(p - u * 0.12, q, bd, bw)
        zc = s.inner * s.tan - 0.95 - 0.04 * s.size
        if zc > s.mezz + 1.95 or y < s.edge - 0.3:
            hw = s.w(zc) - 0.1
            beams.box((0, y, zc), (2 * hw, bw * 0.8, 0.18), 0)
    beams.box((0, 0, s.inner * s.tan - 0.2), (0.12, s.size - 0.3, 0.26), 1)
    out += [skin.build(0.002), core.build(0), lining.build(0.0025), beams.build(0.006), fascia.build(0.004)]

    # Rear gable: vertical boards outside, lining inside
    rear, inner = Boards('rear', M['cladding'], 8), Boards('rear_in', M['lining'], 9)
    win = (0.55, s.mezz + 0.75, s.mezz + 1.55 if s.size < 8 else s.mezz + 1.85)
    for b, half, ya, yb, step in ((rear, s.half, y1, y1 + 0.03, 0.145), (inner, s.inner, y1 - 0.05, y1 - 0.03, 0.14)):
        x = -half
        while x < half:
            spans = [(0, 12)]
            if x + step > -win[0] and x < win[0]:
                spans = [(0, win[1]), (win[2], 12)]
            for za, zb in spans:
                b.prism(clip_gable(x, x + step - 0.004, za - (0.3 if za == 0 and b is rear else 0), zb, half, s.tan), ya, yb)
            x += step
        out.append(b.build(0.002))
    fr = Boards('rear_window', M['black'])
    wm, wh = (win[1] + win[2]) / 2, win[2] - win[1]
    for sx in (-1, 1):
        fr.box((sx * win[0], y1 - 0.02, wm), (0.05, 0.13, wh + 0.05), 2)
        fr.box((0, y1 - 0.02, wm + sx * wh / 2), (win[0] * 2 + 0.05, 0.13, 0.05), 0)
    out.append(fr.build())
    out.append(g.mesh_object('rear_glass', [(-win[0], y1, win[1]), (win[0], y1, win[1]), (win[0], y1, win[2]), (-win[0], y1, win[2])], [[0, 1, 2, 3]], M['glass']))

    # Glazed front gable. The bay left of centre is open: its sliding leaf stands behind the next one.
    y = y0 + 0.02
    bays = 2 * max(2, round(s.inner / 1.15))
    step, dh = 2 * s.inner / bays, 2.2
    fr, gl = Boards('front_frame', M['black']), []
    for i in range(1, bays):
        x = -s.inner + i * step
        top = (s.inner - abs(x)) * s.tan
        fr.box((x, y, top / 2), (0.055, 0.12, top), 2)
    levels = [dh] + ([dh + (s.inner * s.tan - dh) * 0.45] if s.size > 8 else [])
    for z in levels:
        fr.box((0, y, z), (2 * s.w(z), 0.12, 0.06), 0)
    fr.box((0, y, 0.02), (2 * s.inner, 0.14, 0.05), 0)
    for sg in (1, -1):
        fr.between((sg * (s.inner - 0.03), y, 0), (0, y, s.inner * s.tan - 0.05), 0.07, 0.12)
    door = (-step, 0.0)
    for i in range(bays):
        xa, xb = -s.inner + i * step, -s.inner + (i + 1) * step
        lo = dh if abs(xa - door[0]) < 0.01 else 0.0
        gl.append((clip_gable(xa, xb, lo, 12, s.inner, s.tan), y))
    gl.append(([(0.03, 0.04), (step - 0.0, 0.04), (step, dh - 0.03), (0.03, dh - 0.03)], y + 0.09))
    for x in (0.05, step):
        fr.box((x, y + 0.09, dh / 2), (0.06, 0.04, dh - 0.06), 2)
    fr.box((0.11, y + 0.13, 1.05), (0.02, 0.03, 0.5), 2)
    out.append(fr.build(0.003))
    vs, fs = [], []
    for poly, yy in gl:
        if len(poly) > 2:
            fs.append(list(range(len(vs), len(vs) + len(poly))))
            vs += [(px, yy, pz) for px, pz in poly]
    out.append(g.mesh_object('front_glass', vs, fs, M['glass']))
    s.door_x = -step / 2

    # Solar panels on the right-hand slope
    sg, u, n = 1, up(1), nrm(1)
    pan, frame = Boards('solar', M['solar']), Boards('solar_frame', M['steel'])
    cols, rows = max(2, int((s.size - 1.5) / 1.12)), 1 if s.size < 8 else 2
    for r in range(rows):
        for c in range(cols):
            o = Vector((s.half, -cols * 0.56 + c * 1.12 + 0.3, 0)) + u * (slope * 0.42 + r * 1.78) + n * 0.09
            frame.add(o, u * 1.74, (0, 1.08, 0), n * 0.03)
            for k in range(6):
                for j in range(10):
                    pan.add(o + u * (0.025 + j * 0.17) + Vector((0, 0.022 + k * 0.173, 0)) + n * 0.03, u * 0.166, (0, 0.169, 0), n * 0.003)
    out += [frame.build(0), pan.build(0)]
    for ob in out:
        lift(ob)


def interior(s, M):
    obs = []
    add = lambda *o: obs.extend(o)
    yk, zm, xs = s.part, s.mezz, s.stair_x

    # Kitchen wall and mezzanine
    door_w = 0.8
    dx = min(s.w(2.05) - door_w - 0.08, 0.32 * s.size - 0.45)
    wall = Boards('kitchen_wall', M['plaster'])
    top = zm - 0.2
    for xa, xb, za, zb in ((-s.inner, dx, 0, top), (dx + door_w, s.inner, 0, top), (dx, dx + door_w, 2.05, top)):
        wall.prism(clip_gable(xa, xb, za, zb, s.inner, s.tan), yk, yk + 0.1)
    leaf = Boards('inner_door', M['oak'], 3)
    for i in range(6):
        leaf.add((dx + i * door_w / 6, yk + 0.02, 0.01), (0, 0, 2.03), (door_w / 6 - 0.004, 0, 0), (0, 0.04, 0))
    add(wall.build(0), leaf.build(0.004), g.tube('handle', (dx + 0.08, yk - 0.03, 0.95), (dx + 0.08, yk - 0.03, 1.2), 0.011, M['black']))

    joists, mf = Boards('joists', M['beam'], 11), Boards('mezz_floor', M['floor'], 12)
    half_top = s.w(zm - 0.2) - 0.02
    joists.box((0, s.edge + 0.07, zm - 0.14), (2 * half_top, 0.14, 0.24), 0)
    y = s.edge + 0.55
    while y < s.back - 0.1:
        joists.box((0, y, zm - 0.12), (2 * half_top, 0.08, 0.18), 0)
        y += 0.55
    x = -s.w(zm) - 0.12
    while x < s.w(zm) + 0.1:
        mf.add((x, s.edge - 0.01, zm - 0.03), (0, s.mezz_depth, 0), (0.158, 0, 0), (0, 0, 0.03))
        x += 0.16
    add(joists.build(0.005), mf.build(0.0015))

    # Steel balustrade with an opening for the stair
    rail = Boards('rail', M['black'])
    we, gap = s.w(zm) - 0.02, 0.36 if s.size < 10 else 0.5
    for xa, xb in ((-we, xs - gap), (xs + gap, we)):
        if xb - xa < 0.1:
            continue
        hw = [min(max(v, -s.w(zm + 0.95)), s.w(zm + 0.95)) for v in (xa, xb)]
        rail.box(((hw[0] + hw[1]) / 2, s.edge + 0.05, zm + 0.96), (hw[1] - hw[0], 0.05, 0.02), 0)
        rail.box(((xa + xb) / 2, s.edge + 0.05, zm + 0.08), (xb - xa, 0.03, 0.012), 0)
        n = max(2, round((xb - xa) / 0.105))
        for i in range(n + 1):
            xx = xa + (xb - xa) * i / n
            h = min(0.95, (s.inner - abs(xx)) * s.tan - zm)
            if h > 0.1:
                rail.box((xx, s.edge + 0.05, zm + 0.04 + h / 2), (0.012, 0.012, h), 2)
    add(rail.build(0))

    # Stair
    st, tr = Boards('stringers', M['black']), Boards('treads', M['oak'], 13)
    w = gap * 2 - 0.12
    n = round(zm / (0.27 if s.size < 10 else 0.215))
    for sx in (-1, 1):
        st.between((xs + sx * w / 2, s.edge - s.stair_run, 0), (xs + sx * w / 2, s.edge, zm - 0.02), 0.16, 0.012, (1, 0, 0))
    for i in range(1, n):
        t = i / n
        tr.box((xs, s.edge - s.stair_run * (1 - t), zm * t), (w - 0.02, 0.2 if s.size < 10 else 0.27, 0.04), 0)
    hy = Vector((0, 0, 0.9))
    add(st.build(0.002), tr.build(0.005))
    foot, head = Vector((xs + w / 2, s.edge - s.stair_run + 0.1, 0.2)), Vector((xs + w / 2, s.edge, zm))
    add(g.tube('handrail', foot + hy, head + hy, 0.016, M['black']), g.tube('newel', foot, foot + hy, 0.012, M['black']),
        g.tube('newel2', head, head + hy, 0.012, M['black']))

    kitchen(s, M, add, dx)
    living(s, M, add)
    bedroom(s, M, add)
    for ob in obs:
        lift(ob)


def kitchen(s, M, add, door_x):
    yk = s.part
    x0, x1 = -s.w(0.95) + 0.02, door_x - 0.18
    if s.size >= 10:
        x0 = max(x0, x1 - (4.2 if s.size == 10 else 5.4))
    n = round((x1 - x0) / 0.6)
    cw = (x1 - x0) / n
    cab, top, trim = Boards('cabinets', M['cabinet']), Boards('worktop', M['worktop']), Boards('kitchen_trim', M['black'])
    cab.box(((x0 + x1) / 2, yk - 0.29, 0.46), (x1 - x0, 0.56, 0.76))
    trim.box(((x0 + x1) / 2, yk - 0.27, 0.05), (x1 - x0, 0.5, 0.1))
    for i in range(n):
        cx = x0 + cw * (i + 0.5)
        cab.box((cx, yk - 0.58, 0.46), (cw - 0.006, 0.02, 0.75), 2)
        trim.box((cx, yk - 0.6, 0.76), (0.18, 0.015, 0.012))
    top.box(((x0 + x1) / 2, yk - 0.3, 0.88), (x1 - x0 + 0.03, 0.64, 0.04))
    tiles = Boards('tiles', M['tile'], 21)
    rnd = random.Random(9)
    th = 0.1
    for r in range(5):
        z = 0.905 + r * th
        x = x0
        while x < x1:
            if abs(x) < s.w(z + th) - 0.02:
                tl = [rnd.uniform(-0.0016, 0.0016) for _ in range(2)]
                tiles.add((x, yk - 0.001 + tl[0], z), (th - 0.003, tl[1], 0), (0, tl[0], th - 0.003), (0, -0.009, 0))
            x += th
    add(cab.build(0.003), top.build(0.004), trim.build(0.001), tiles.build(0.0015))
    # open shelf with ceramics
    zs = 1.52
    sx0, sx1 = max(x0, -s.w(zs + 0.25) + 0.05), x1 - 0.1
    sh = Boards('shelf', M['oak'], 22)
    sh.box(((sx0 + sx1) / 2, yk - 0.12, zs), (sx1 - sx0, 0.22, 0.035))
    add(sh.build(0.004))
    x = sx0 + 0.12
    i = 0
    while x < sx1 - 0.08:
        mat = M[('ceramic', 'terracotta', 'white', 'tile', 'ceramic')[i % 5]]
        if i % 3 == 0:
            for k in range(4):
                add(g.lathe('plate', [(0.0, 0), (0.05, 0), (0.095, 0.022), (0.092, 0.026), (0.05, 0.008), (0, 0.008)], mat, (x, yk - 0.13, zs + 0.018 + k * 0.012)))
            x += 0.25
        elif i % 3 == 1:
            add(g.lathe('jar', [(0, 0), (0.05, 0), (0.062, 0.06), (0.055, 0.13), (0.035, 0.15), (0.036, 0.17), (0.03, 0.17), (0.03, 0.15)], mat, (x, yk - 0.12, zs + 0.018)))
            x += 0.17
        else:
            for k in range(2):
                add(g.lathe('mug', [(0, 0), (0.036, 0), (0.04, 0.085), (0.036, 0.085), (0.033, 0.01), (0, 0.01)], mat, (x + k * 0.1, yk - 0.13, zs + 0.018)))
            x += 0.28
        i += 1
    # hob, sink, tap, board, oil
    mx = x0 + (x1 - x0) * 0.3
    hob = Boards('hob', M['black'])
    hob.box((x1 - 0.42, yk - 0.31, 0.904), (0.55, 0.46, 0.008))
    add(hob.build(0.002), g.lathe('pot', [(0, 0), (0.1, 0), (0.105, 0.12), (0.1, 0.12), (0.098, 0.01), (0, 0.01)], M['steel'], (x1 - 0.52, yk - 0.24, 0.908)))
    add(g.lathe('sink', [(0.19, 0.012), (0.18, 0.012), (0.17, 0.006), (0.0, 0.004)], M['ceramic'], (mx, yk - 0.33, 0.9)))
    add(g.tube('tap', (mx, yk - 0.1, 0.9), (mx, yk - 0.1, 1.17), 0.011, M['brass']), g.tube('tap2', (mx, yk - 0.1, 1.17), (mx, yk - 0.29, 1.17), 0.011, M['brass']),
        g.tube('tap3', (mx, yk - 0.29, 1.175), (mx, yk - 0.29, 1.11), 0.011, M['brass']))
    cb = Boards('chopping', M['walnut'], 4)
    cb.add((mx + 0.42, yk - 0.05, 0.9), (0, 0.03, 0.38), (0.24, 0, 0), (0, -0.02, 0))
    add(cb.build(0.006))
    # slim lights under the mezzanine
    for k in (0.25, 0.75):
        area((x0 + (x1 - x0) * k, yk - 0.75, FLOOR + s.mezz - 0.26), 0.25, 9)


def chair(M, x, y, rot, add):
    c, si = math.cos(rot), math.sin(rot)
    P = lambda a, b, z: Vector((x + a * c - b * si, y + a * si + b * c, z))
    legs = Boards('chair', M['oak'], int((x + 9) * 50))
    for a, b, h in ((-0.2, -0.19, 0.44), (0.2, -0.19, 0.44), (-0.19, 0.2, 0.76), (0.19, 0.2, 0.76)):
        legs.between(P(a * 1.12, b * 1.12, 0), P(a, b, h), 0.032, 0.032, (1, 0, 0))
    for a, b, a2, b2, z in ((-0.2, -0.19, 0.2, -0.19, 0.4), (-0.2, 0.2, 0.2, 0.2, 0.4), (-0.2, -0.19, -0.2, 0.2, 0.4), (0.2, -0.19, 0.2, 0.2, 0.4)):
        legs.between(P(a, b, z), P(a2, b2, z), 0.02, 0.045, (0, 0, 1))
    for i in range(6):   # curved back rail
        t0, t1 = -1 + i / 3, -1 + (i + 1) / 3
        f = lambda t: P(0.23 * t, 0.24 - 0.07 * t * t, 0.76)
        legs.between(f(t0), f(t1), 0.026, 0.075, (0, 0, 1))
    add(legs.build(0.006), g.soft_box('seat', P(0, 0, 0.45), (0.43, 0.42, 0.045), M['jute'], 0.02, rot))


def pendant(M, x, y, z, r, cord, add, power=16):
    """Woven globe: thin rattan hoops around a warm bulb."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=18, radius=r, location=(x, y, z))
    ob = bpy.context.object
    ob.scale.z = 0.78
    m = ob.modifiers.new('weave', 'WIREFRAME')
    m.thickness = 0.008
    ob.data.materials.append(M['jute'])
    add(ob, g.tube('cord', (x, y, z + r * 0.75), (x, y, cord), 0.004, M['black'], 6), g.lathe('bulb', [(0, -0.045), (0.032, -0.032), (0.045, 0), (0.03, 0.04), (0.012, 0.06)], M['bulb'], (x, y, z), 20))
    li = bpy.data.lights.new('pendant', 'POINT')
    li.energy, li.color, li.shadow_soft_size = power, (1, 0.72, 0.45), 0.05
    lo = g.link(bpy.data.objects.new('pendant', li))
    lo.location = (x, y, z + FLOOR)


def area(loc, size, power, color=(1, 0.78, 0.55), rot=(0, 0, 0)):
    li = bpy.data.lights.new('area', 'AREA')
    li.energy, li.size, li.color = power, size, color
    o = g.link(bpy.data.objects.new('area', li))
    o.location, o.rotation_euler = loc, rot
    return o


def living(s, M, add):
    # Sofa along the right slope, facing the stove
    L = {6: 1.7, 8: 2.1, 10: 2.5, 12: 2.9}[s.size]
    D = 0.92
    xb = s.w(0.78) - 0.04
    xc, yc = xb - D / 2, s.front + 0.55 + L / 2 + 0.03 * s.size
    base = Boards('sofa_base', M['oak'], 31)
    base.box((xc, yc, 0.13), (D - 0.04, L - 0.04, 0.05), 1)
    for a in (-1, 1):
        for b in (-1, 1):
            base.box((xc + a * (D / 2 - 0.1), yc + b * (L / 2 - 0.12), 0.055), (0.05, 0.05, 0.11), 2)
    add(base.build(0.006))
    n = 2 if L < 2.4 else 3
    for i in range(n):
        y = yc - L / 2 + 0.17 + (L - 0.34) * (i + 0.5) / n
        w = (L - 0.34) / n - 0.012
        add(g.soft_box(f'seat{i}', (xc - 0.09, y, 0.33), (D - 0.2, w, 0.2), M['sofa'], 0.055, 0, 0.02),
            g.soft_box(f'back{i}', (xb - 0.17, y, 0.6), (0.2, w, 0.42), M['sofa'], 0.075, 0, 0.03))
    for b in (-1, 1):
        add(g.soft_box('arm', (xc, yc + b * (L / 2 - 0.085), 0.36), (D, 0.16, 0.4), M['sofa'], 0.05, 0, 0.012))
    add(g.soft_box('backrest', (xb - 0.05, yc, 0.42), (0.12, L, 0.52), M['sofa'], 0.05))
    for b, mat, r in ((-1, 'rust', 0.2), (-0.62, 'linen', -0.15), (0.95, 'sage', 0.1)):
        add(g.cushion('pillow', (xb - 0.36, yc + b * (L / 2 - 0.42), 0.63), (0.46, 0.46), M[mat], (0, math.radians(68), r), 0.17, int(b * 10)))
    # throw over the seat edge
    vs, fs, nn = [], [], 26
    prof = [(xc - D / 2 - 0.022, 0.16), (xc - D / 2 - 0.018, 0.41), (xc - D / 2 + 0.05, 0.455), (xb - 0.34, 0.452), (xb - 0.29, 0.6), (xb - 0.25, 0.85), (xb - 0.16, 0.852)]
    pts = []
    for (ax, az), (bx, bz) in zip(prof, prof[1:]):
        pts += [(ax + (bx - ax) * k / 6, az + (bz - az) * k / 6) for k in range(6)]
    pts.append(prof[-1])
    for i in range(nn + 1):
        for j, (px, pz) in enumerate(pts):
            wv = 0.007 * math.sin(i * 1.1 + j * 0.12) + 0.004 * math.sin(i * 2.3)
            vs.append((px - abs(wv), yc + 0.12 * L + 0.55 * (i / nn - 0.5) + 0.01 * math.sin(j * 0.3), pz + abs(wv)))
    m = len(pts)
    fs = [[i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j] for i in range(nn) for j in range(m - 1)]
    th = g.mesh_object('throw', vs, fs, M['charcoal'], True)
    th.modifiers.new('solid', 'SOLIDIFY').thickness = 0.008
    add(th)

    # Rug, coffee table
    xt = xc - D / 2 - 0.55
    rw, rl = 1.5 + 0.13 * (s.size - 6), L + 0.5
    rug = g.soft_box('rug', (0, 0, 0), (rw, rl, 0.022), M['rug'], 0.01, 0, 0.0)
    rug.location = (xt - 0.05, yc, 0.013)
    add(rug)
    r = 0.33 + 0.02 * (s.size - 6)
    add(*round_table(M, xt, yc, r, 0.36, 'walnut'))
    add(g.lathe('bowl', [(0, 0), (0.05, 0), (0.12, 0.05), (0.13, 0.075), (0.122, 0.075), (0.045, 0.012), (0, 0.012)], M['terracotta'], (xt + 0.08, yc + 0.1, 0.36)))
    bk = Boards('books', M['paper'], 5)
    bk.box((xt - 0.1, yc - 0.1, 0.375), (0.2, 0.27, 0.03), 0, 0.3), bk.box((xt - 0.1, yc - 0.09, 0.402), (0.17, 0.24, 0.024), 0, 0.1)
    add(bk.build(0.002))

    # Wood stove on the left
    xv = -s.w(1.0) + 0.42
    yv = yc
    H = lambda z: (xv, yv, z)
    hearth = Boards('hearth', M['stone'])
    hearth.box((xv, yv, 0.02), (0.95, 1.05, 0.04))
    add(hearth.build(0.005))
    add(g.lathe('stove', [(0, 0.0), (0.24, 0.0), (0.25, 0.02), (0.25, 0.95), (0.27, 0.96), (0.27, 0.99), (0, 0.99)], M['black'], H(0.05), 48, False))
    vs, fs = [], []
    for i in range(13):
        a = math.radians(-38 + 76 * i / 12)
        vs += [(xv + 0.256 * math.cos(a), yv + 0.256 * math.sin(a), z) for z in (0.52, 0.88)]
    fs = [[2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1] for i in range(12)]
    add(g.mesh_object('stove_fire', vs, fs, M['fire'], True))
    add(g.tube('flue', H(1.0), H((s.half - abs(xv)) * s.tan + 0.75), 0.075, M['black'], 28))
    lg = Boards('logs', M['bark'], 6)
    for i in range(9):
        lg.box((xv - 0.02 + 0.002 * i, yv + 0.78 + (i % 3) * 0.12, 0.08 + (i // 3) * 0.12), (0.34, 0.105, 0.105), 0, 0.03 * (i % 4 - 1.5))
    add(lg.build(0.02))

    # Dining
    if s.size == 6:
        tx, ty = -0.95, s.edge - 0.72
        add(*round_table(M, tx, ty, 0.36, 0.74, 'oak'))
        chair(M, tx, ty + 0.55, 0.0, add), chair(M, tx - 0.1, ty - 0.55, math.pi, add)
        s.views['kitchen'] = (-0.38, s.edge, FLOOR + 1.6)
    else:
        tl, tw = {8: (1.35, 0.8), 10: (1.9, 0.9), 12: (2.3, 1.0)}[s.size]
        tx, ty = -s.w(0.9) + 0.75 + tl / 2 - 0.1, s.edge - {8: 0.75, 10: 1.0, 12: 1.15}[s.size]
        tb = Boards('table', M['oak'], 41)
        for i in range(5):
            tb.box((tx, ty - tw / 2 + tw / 5 * (i + 0.5), 0.735), (tl, tw / 5 - 0.002, 0.036), 0)
        for a in (-1, 1):
            for b in (-1, 1):
                tb.between((tx + a * (tl / 2 - 0.12), ty + b * (tw / 2 - 0.08), 0), (tx + a * (tl / 2 - 0.2), ty + b * (tw / 2 - 0.14), 0.72), 0.055, 0.055, (0, 1, 0))
        add(tb.build(0.005))
        k = s.chairs // 2
        for i in range(k):
            x = tx + (i - (k - 1) / 2) * (tl - 0.35) / max(1, k - 0.4)
            chair(M, x, ty + tw / 2 + 0.16, 0.05 * (i - 0.5), add), chair(M, x, ty - tw / 2 - 0.16, math.pi + 0.06 * (0.5 - i), add)
        s.views['kitchen'] = (tx + tl / 2 + (0.55 if s.size < 12 else 1.1), s.edge - 0.35, FLOOR + 1.6)
    add(g.lathe('vase', [(0, 0), (0.05, 0), (0.08, 0.08), (0.06, 0.17), (0.028, 0.22), (0.035, 0.25), (0.028, 0.25), (0.02, 0.22)], M['ceramic'], (tx, ty, 0.755)))
    for i in range(6):
        ob = g.instance(bpy.data.objects['olive_sprig'], (tx, ty, 0.97), 1, i * 1.05, 0.25)
        add(ob)
    ceil = lambda x: (s.inner - abs(x)) * s.tan - 0.1
    pendant(M, tx, ty, 1.72 if s.size > 6 else 1.68, 0.2 + 0.015 * (s.size - 6), min(ceil(tx), s.mezz + 3), add)
    if s.size >= 8:
        zc = min(s.ridge - 1.5, 3.9)
        pendant(M, 0.25, yc, zc, 0.26 + 0.02 * (s.size - 6), s.inner * s.tan - 0.35, add, 26)

    # Larger cabins: an armchair pair by the stove
    if s.size >= 10:
        for k, b in enumerate((-1, 1) if s.size == 12 else (1,)):
            ax, ay, rot = xt - 1.55, yc + b * (L / 2 + 0.05), (0.75 if b > 0 else 2.4)
            add(g.soft_box('arm_seat', (ax, ay, 0.33), (0.66, 0.64, 0.18), M['sage'], 0.06, rot, 0.015))
            c, si = math.cos(rot), math.sin(rot)
            add(g.soft_box('arm_back', (ax - 0.3 * si, ay + 0.3 * c, 0.6), (0.66, 0.16, 0.5), M['sage'], 0.07, rot, 0.015))
            fr = Boards('arm_frame', M['walnut'], 50 + k)
            for u in (-1, 1):
                for v in (-1, 1):
                    fr.box((ax + 0.36 * u * c - 0.3 * v * si, ay + 0.36 * u * si + 0.3 * v * c, 0.27), (0.04, 0.04, 0.54), 2, rot)
                fr.box((ax + 0.36 * u * c, ay + 0.36 * u * si, 0.55), (0.05, 0.7, 0.03), 1, rot)
            add(fr.build(0.006))

    # Plant by the glazing, and one by the kitchen wall
    spots = [(s.w(0.9) - 0.32, yc + L / 2 + 0.42, 1.1)] + ([(-s.w(1.0) + 0.45, s.front + 0.5, 1.15)] if s.size > 6 else [])
    for i, (x, y, h) in enumerate(spots):
        pl = g.house_plant(f'plant{i}', 5 + i, M['bark'], M['houseleaf'], h)
        pl.location = (x, y, 0.33)
        add(pl, g.lathe('pot', [(0, 0), (0.13, 0), (0.175, 0.3), (0.185, 0.3), (0.185, 0.35), (0.165, 0.35), (0.16, 0.3), (0, 0.3)], M['terracotta'], (x, y, 0)))


def round_table(M, x, y, r, h, mat):
    top = Boards('round_top', M[mat], 14)
    n = 7
    for i in range(n):
        a, b = -r + 2 * r * i / n, -r + 2 * r * (i + 1) / n
        pts = []
        for k in range(9):
            v = a + (b - a) * k / 8
            pts.append((math.sqrt(max(0, r * r - v * v)), v))
        poly = pts + [(-u, v) for u, v in reversed(pts)]
        m = len(poly)
        vs = [(x + u, y + v, h - 0.035) for u, v in poly] + [(x + u, y + v, h) for u, v in poly]
        fs = [list(range(m))[::-1], list(range(m, 2 * m))] + [[j, (j + 1) % m, (j + 1) % m + m, j + m] for j in range(m)]
        top._push(vs, fs, [(p[0], p[1], p[2]) for p in vs])
    legs = Boards('round_legs', M[mat], 15)
    for i in range(3):
        a = 0.5 + i * 2.094
        legs.between((x + r * 0.85 * math.cos(a), y + r * 0.85 * math.sin(a), 0), (x + r * 0.45 * math.cos(a), y + r * 0.45 * math.sin(a), h - 0.03), 0.04, 0.04, (0.3, 1, 0))
    return top.build(0), legs.build(0.005)


def bedroom(s, M, add):
    z, W = s.mezz, s.bed
    y1 = s.back - 0.12
    L = min(2.0, s.mezz_depth - 0.95)
    yc = y1 - L / 2
    fr = Boards('bed', M['oak'], 61)
    fr.box((0, yc, z + 0.13), (W + 0.12, L + 0.06, 0.2), 1)
    hb = min(W + 0.3, 2 * s.w(z + 0.95) - 0.05)
    for i in range(7):
        fr.box((-hb / 2 + hb / 7 * (i + 0.5), y1 + 0.02, z + 0.48), (hb / 7 - 0.004, 0.03, 0.9), 2)
    add(fr.build(0.005), g.soft_box('mattress', (0, yc, z + 0.32), (W, L, 0.22), M['white_linen'], 0.06))
    # duvet: draped, wrinkled sheet
    nx, ny, vs = 70, 60, []
    dw, y0 = W + 0.5, yc - L / 2 - 0.03
    dl = L - 0.5
    for i in range(nx + 1):
        for j in range(ny + 1):
            u, v = (i / nx - 0.5) * dw, j / ny * dl
            over = max(0.0, abs(u) - W / 2)
            x = math.copysign(min(abs(u), W / 2 + 0.035 + 0.12 * over), u)
            zz = z + 0.5 - over * 0.95
            p = Vector((u * 2.1, v * 1.6, 3.3))
            zz += 0.05 * noise.noise(p) + 0.022 * noise.noise(p * 2.7) + 0.03 * math.cos(min(1, abs(u) / (W / 2)) * 1.4)
            x += 0.03 * noise.noise(Vector((u * 3, v * 5, 1))) * (1 if over else 0.2)
            vs.append((x, y0 + v, max(zz, z + 0.2)))
    fs = [[i * (ny + 1) + j, (i + 1) * (ny + 1) + j, (i + 1) * (ny + 1) + j + 1, i * (ny + 1) + j + 1] for i in range(nx) for j in range(ny)]
    dv = g.mesh_object('duvet', vs, fs, M['white_linen'], True)
    so = dv.modifiers.new('solid', 'SOLIDIFY')
    so.thickness = 0.035
    add(dv)
    th = g.soft_box('bed_throw', (0, y0 + 0.36, z + 0.545), (W + 0.02, 0.55, 0.03), M['rust'], 0.012, 0, 0.03)
    add(th)
    for sx in (-1, 1):
        add(g.cushion('bed_pillow', (sx * W / 4, y1 - 0.2, z + 0.63), (W / 2 - 0.06, 0.5), M['white_linen'], (math.radians(52), 0, 0), 0.2, 7 + sx),
            g.cushion('bed_pillow2', (sx * W / 4.4, y1 - 0.4, z + 0.6), (0.42, 0.42), M['sage' if sx > 0 else 'linen'], (math.radians(56), 0, sx * 0.1), 0.15, 17 + sx))
    # bedside tables and lamps where the slope leaves room
    bx = W / 2 + 0.28
    if s.w(z + 0.75) > bx + 0.12:
        for sx in (-1, 1):
            add(*[o for o in round_table(M, sx * bx, y1 - 0.3, 0.18, z + 0.42, 'walnut')][:1])
            add(g.tube('bs', (sx * bx, y1 - 0.3, z), (sx * bx, y1 - 0.3, z + 0.4), 0.05, M['black']))
            add(g.lathe('lamp', [(0, 0), (0.05, 0), (0.06, 0.05), (0.02, 0.14), (0.012, 0.17)], M['ceramic'], (sx * bx, y1 - 0.3, z + 0.42)),
                g.lathe('shade', [(0.1, 0.17), (0.07, 0.31)], M['linen'], (sx * bx, y1 - 0.3, z + 0.42)),
                g.lathe('lamp_bulb', [(0, 0.2), (0.02, 0.22), (0.0, 0.25)], M['bulb'], (sx * bx, y1 - 0.3, z + 0.42), 12))
            li = bpy.data.lights.new('bedside', 'POINT')
            li.energy, li.color, li.shadow_soft_size = 5, (1, 0.7, 0.42), 0.04
            g.link(bpy.data.objects.new('bedside', li)).location = (sx * bx, y1 - 0.3, FLOOR + z + 0.66)
    if s.size > 6:
        area((0, y0 - 0.2, FLOOR + min(s.ridge - 1.0, z + 3.0)), 0.8, {8: 14, 10: 28, 12: 34}[s.size], (1, 0.9, 0.78))
    else:       # too low for a ceiling panel
        li = bpy.data.lights.new('loft', 'POINT')
        li.energy, li.color, li.shadow_soft_size = 3.5, (1, 0.9, 0.78), 0.2
        g.link(bpy.data.objects.new('loft', li)).location = (0.1, y0 - 0.1, FLOOR + z + 1.5)
    if s.size >= 8:
        rg = g.soft_box('bed_rug', (0, 0, 0), (min(W + 0.9, 2 * s.w(z) - 0.2), 0.75, 0.02), M['jute'], 0.009)
        rg.location = (0, y0 - 0.12, z + 0.012)
        add(rg)


def terrain_height(x, y):
    r = math.hypot(x, y)
    k = max(0.0, min(1.0, (r - 45) / 260))
    n = noise.fractal(Vector((x * 0.006, y * 0.006, 1.7)), 1.0, 2.1, 5)
    ridge = 1 - abs(noise.noise(Vector((x * 0.0021 + 4, y * 0.0021, 0.3))))
    near = 0.10 * noise.noise(Vector((x * 0.12, y * 0.12, 5))) * min(1, max(0, (r - 12) / 10))
    return near + k * k * (14 * (n + 0.35) + 62 * max(0, ridge - 0.45) * k)


def landscape(s, M):
    rnd = random.Random(12)
    # terrain on a polar grid, dense near the house
    rings, seg, vs = 190, 260, [(0, 0, -0.02)]
    px, py = s.pool_c
    pw, pl = s.pool
    for i in range(1, rings + 1):
        r = 0.5 * 1.0445 ** i * i / 12
        for j in range(seg):
            a = 2 * math.pi * j / seg
            x, y = r * math.cos(a), r * math.sin(a)
            vs.append((x, y, terrain_height(x, y) - 0.02))
    fs = [[0, 1 + j, 1 + (j + 1) % seg] for j in range(seg)]
    for i in range(rings - 1):
        b = 1 + i * seg
        fs += [[b + j, b + seg + j, b + seg + (j + 1) % seg, b + (j + 1) % seg] for j in range(seg)]
    land = g.mesh_object('land', vs, fs, M['ground'], True)
    hole = bpy.data.objects.new('hole', bpy.data.meshes.new('hole'))
    hole.data.from_pydata(*box_mesh((px, py, 0), (pw + 0.1, pl + 0.1, 3.4)))
    g.link(hole).hide_render = True
    cut = land.modifiers.new('hole', 'BOOLEAN')
    cut.object, cut.solver = hole, 'EXACT'

    # terrace
    d0, d1 = s.front - s.deck, s.front - 0.02
    dw = s.size + 0.6
    deck = Boards('deck', M['deck'], 71)
    y = d0
    while y < d1:
        x = -dw / 2 - rnd.uniform(0, 1.5)
        while x < dw / 2:
            ln = rnd.uniform(2.2, 3.4)
            a0, a1 = max(x, -dw / 2), min(x + ln, dw / 2)
            if a1 - a0 > 0.05:
                deck.add((a0, y, FLOOR - 0.07), (a1 - a0 - 0.004, 0, 0), (0, min(0.139, d1 - y), 0), (0, 0, 0.032))
            x += ln
        y += 0.145
    for sy, w in ((d0, 0.0),):
        deck.box((0, sy + 0.015, FLOOR - 0.2), (dw, 0.03, 0.22))
    for sx in (-1, 1):
        deck.box((sx * (dw / 2 - 0.015), (d0 + d1) / 2, FLOOR - 0.2), (0.03, d1 - d0, 0.22), 1)
    for k in range(2):      # two broad steps
        for j in range(3):
            deck.box((s.door_x, d0 - 0.075 - k * 0.42 - j * 0.14, FLOOR - 0.2 - k * 0.15), (2.6, 0.135, 0.032))
        deck.box((s.door_x, d0 - 0.41 - k * 0.42, FLOOR - 0.29 - k * 0.15), (2.56, 0.02, 0.15))
    deck.build(0.003)
    piers = Boards('piers', M['concrete'])
    for i in range(4):
        for yy in (d0 + 0.4, s.front + 0.4, 0, s.back - 0.4):
            piers.box((-dw / 2 + 0.4 + i * (dw - 0.8) / 3, yy, 0.05), (0.35, 0.35, 0.5))
    piers.build()

    # pool: lining, coping, water
    depth, cw = 1.45, 0.38
    vs, fs = box_mesh((px, py, -depth / 2 + 0.02), (pw, pl, depth))[0::2]
    g.mesh_object('pool_lining', vs, [f for f in fs if f != [4, 5, 6, 7]], M['pool'])
    g.mesh_object('pool_water', [(px - pw / 2, py - pl / 2, -0.09), (px + pw / 2, py - pl / 2, -0.09), (px + pw / 2, py + pl / 2, -0.09), (px - pw / 2, py + pl / 2, -0.09)],
                  [[0, 1, 2, 3]], M['water'])
    cp = Boards('coping', M['coping'], 72)
    for sx in (-1, 1):
        k = round(pl / 0.6)
        for i in range(k):
            cp.box((px + sx * (pw / 2 + cw / 2), py - pl / 2 + (i + 0.5) * pl / k, 0.02), (cw, pl / k - 0.006, 0.07), 1)
        k = round((pw + 2 * cw) / 0.6)
        for i in range(k):
            t = pw + 2 * cw
            cp.box((px - t / 2 + (i + 0.5) * t / k, py + sx * (pl / 2 + cw / 2), 0.02), (t / k - 0.006, cw, 0.07))
    cp.build(0.008)

    # gravel path to the steps, gravel apron around the pool
    def blob(name, poly, z):
        g.mesh_object(name, [(x, y, z) for x, y in poly], [list(range(len(poly)))], M['gravel'])
    n = 26
    left, right = [], []
    gx, gy = s.views['garden'][0], s.views['garden'][1]
    for i in range(n + 1):
        t = i / n
        y = d0 - 0.4 - t * 16
        x = s.door_x + (-3.2 * t * t - 0.5 * math.sin(t * 5) * t)
        w = 0.85 + 0.12 * math.sin(i * 1.7)
        left.append((x - w, y)), right.append((x + w, y))
    blob('path', left + right[::-1], 0.012)
    m = 1.35
    ax0, ax1, ay0, ay1 = px - pw / 2 - m, px + pw / 2 + m, py - pl / 2 - m, py + pl / 2 + m
    hx0, hx1, hy0, hy1 = px - pw / 2 - 0.3, px + pw / 2 + 0.3, py - pl / 2 - 0.3, py + pl / 2 + 0.3
    for i, (a, b, c, d) in enumerate(((ax0, hx0, ay0, ay1), (hx1, ax1, ay0, ay1), (hx0, hx1, ay0, hy0), (hx0, hx1, hy1, ay1))):
        blob(f'apron{i}', [(a, c), (b, c), (b, d), (a, d)], 0.014)

    # terrace furniture and sun loungers
    lx = -s.half * 0.62
    ly = s.front - s.deck * 0.55
    for k in (-1, 1):
        lounge_chair(M, lx + k * 0.52, ly, math.pi + k * -0.25)
    for o in round_table(M, lx, ly - 0.55, 0.22, 0.42, 'oak'):
        lift(o, FLOOR - 0.035)
    for k in range(2):
        lounger(M, ax1 - 0.62 - 0.35, py - 0.5 + k * 1.25)
    for x in (-1, 1):
        lift(g.lathe('planter', [(0, 0), (0.17, 0), (0.26, 0.42), (0.27, 0.5), (0.24, 0.5), (0.22, 0.44), (0, 0.44)], M['terracotta'], (s.door_x + x * (1.75 if s.size > 6 else 1.6), d0 + 0.42, 0)), FLOOR - 0.035)
        g.instance(bpy.data.objects['olive2'], (s.door_x + x * (1.75 if s.size > 6 else 1.6), d0 + 0.42, FLOOR + 0.38), 0.36, x)
    # planting
    keep = [(-dw / 2 - 0.4, dw / 2 + 0.4, d0 - 1.4, s.back + 0.8), (ax0 - 0.1, ax1 + 0.1, ay0 - 0.1, ay1 + 0.1)]
    eyes = [s.views['garden'], s.views['pool']]

    def free(x, y, pad=0.0, eye=1.0):
        if any(a - pad < x < b + pad and c - pad < y < d + pad for a, b, c, d in keep):
            return False
        t = (d0 - 0.4 - y) / 16
        if 0 <= t <= 1 and abs(x - (s.door_x - 3.2 * t * t - 0.5 * math.sin(t * 5) * t)) < 1.05 + pad:
            return False
        return all(math.hypot(x - e[0], y - e[1]) > eye for e in eyes)

    def near(kind, x, y, sc):
        if free(x, y, 0.1):
            g.instance(bpy.data.objects[kind], (x, y, terrain_height(x, y) - 0.02), sc, rnd.uniform(0, 6.28))

    for side in (-1, 1):       # lavender and agave beds hugging the terrace and the house
        for i in range(int(s.size * 4)):
            y = d0 - 0.6 + i * 0.32
            for r in range(2):
                near('lavender%d' % rnd.randrange(2), side * (dw / 2 + 0.65 + r * 0.42 + rnd.uniform(-0.08, 0.08)), y + rnd.uniform(-0.08, 0.08), rnd.uniform(0.85, 1.25))
    for x0, x1 in ((-dw / 2, s.door_x - 1.6), (s.door_x + 1.6, dw / 2)):
        x = x0
        while x < x1:
            g.instance(bpy.data.objects['lavender%d' % rnd.randrange(2)], (x, d0 - 0.4 + rnd.uniform(-0.1, 0.1), 0), rnd.uniform(0.8, 1.1), rnd.uniform(0, 6.28))
            x += 0.36
    for _ in range(16):        # loose drifts along the path
        t, sd = rnd.uniform(0.1, 0.75), rnd.choice((-1, 1))
        cx, cy = s.door_x - 3.2 * t * t - 0.5 * math.sin(t * 5) * t + sd * rnd.uniform(1.5, 2.4), d0 - 0.4 - t * 16
        for _ in range(7):
            near(rnd.choice(('lavender0', 'lavender1', 'green0', 'grass1')), cx + rnd.gauss(0, 0.35), cy + rnd.gauss(0, 0.35), rnd.uniform(0.7, 1.2))
    for x, y, k in ((-dw / 2 - 1.6, d0 + 0.6, 1.2), (-dw / 2 - 2.1, d0 + 1.6, 0.8), (ax1 + 0.7, ay1 - 0.6, 1.2), (ax1 + 1.3, ay1 - 1.5, 0.9), (ax0 + 0.3, ay0 - 0.7, 1.0),
                    (s.door_x + 1.7, d0 - 1.9, 0.9), (s.door_x - 2.2, d0 - 3.4, 1.0), (-dw / 2 - 1.7, 1.5, 1.1)):
        near('agave%d' % rnd.randrange(2), x, y, k)
    for _ in range(17000):
        r, a = 4 + 70 * rnd.random() ** 2, rnd.uniform(0, 6.28)
        x, y = r * math.cos(a), r * math.sin(a)
        if noise.noise(Vector((x * 0.22, y * 0.22, 9))) > 0.0:
            near(rnd.choice(('grass0', 'grass1', 'grass2', 'green0', 'green0')), x, y, rnd.uniform(0.5, 1.4))
    for _ in range(170):
        r, a = 7 + 45 * rnd.random(), rnd.uniform(0, 6.28)
        x, y = r * math.cos(a), r * math.sin(a)
        k = rnd.uniform(0.06, 0.32)
        if free(x, y, 0.3):
            g.instance(bpy.data.objects['rock%d' % rnd.randrange(3)], (x, y, terrain_height(x, y)), k, rnd.uniform(0, 6))
    # trees: a few framing the house, then a scattered grove
    h = s.half
    spots = [(-h - 4.2, 1.5, 1.05), (-h - 6.5, -h - 1.0, 0.95), (h + 5.8, h + 1.5, 1.2), (-2.5, h + 5.0, 1.25), (3.8, h + 7.5, 1.3), (ax1 + 4.4, py + 1.0, 1.0), (-h - 8, h + 4, 1.2)]
    for x, y, k in spots:
        g.instance(bpy.data.objects['olive%d' % rnd.randrange(3)], (x, y, terrain_height(x, y)), k * (0.85 + 0.03 * s.size), rnd.uniform(0, 6.28))
    placed = 0
    while placed < 330:
        r, a = 24 + 330 * rnd.random() ** 1.5, rnd.uniform(0, 6.28)
        x, y = r * math.cos(a), r * math.sin(a)
        if noise.noise(Vector((x * 0.02, y * 0.02, 2))) < -0.15:
            continue
        g.instance(bpy.data.objects['olive%d' % rnd.randrange(3)], (x, y, terrain_height(x, y) - 0.05), rnd.uniform(0.8, 1.35), rnd.uniform(0, 6.28))
        placed += 1


def box_mesh(c, size):
    (x, y, z), (a, b, h) = c, (v / 2 for v in size)
    vs = [(x + i * a, y + j * b, z + k * h) for k in (-1, 1) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    return vs, [], [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]


def lounge_chair(M, x, y, rot):
    """Low outdoor chair; the back is on the local +Y side."""
    obs = []
    c, si = math.cos(rot), math.sin(rot)
    P = lambda a, b, z: Vector((x + a * c - b * si, y + a * si + b * c, z))
    fr = Boards('lounge', M['deck'], int(x * 10 + 80))
    for a in (-0.33, 0.33):
        fr.between(P(a, -0.36, 0), P(a, -0.36, 0.56), 0.05, 0.05, (1, 0, 0)), fr.between(P(a, 0.36, 0), P(a, 0.3, 0.56), 0.05, 0.05, (1, 0, 0))
        fr.between(P(a, -0.42, 0.57), P(a, 0.4, 0.57), 0.025, 0.08, (c, si, 0))
        fr.between(P(a, -0.36, 0.26), P(a, 0.36, 0.2), 0.07, 0.035, (c, si, 0))
    for i in range(6):
        fr.between(P(-0.31, 0.3 + 0.045 * i, 0.32 + 0.085 * i), P(0.31, 0.3 + 0.045 * i, 0.32 + 0.085 * i), 0.02, 0.06, (0, 0, 1))
    obs.append(fr.build(0.005))
    obs.append(g.soft_box('lc_seat', P(0, -0.04, 0.32), (0.58, 0.64, 0.12), M['linen'], 0.045, rot, 0.01))
    b = g.soft_box('lc_back', P(0, 0.33, 0.6), (0.58, 0.12, 0.5), M['linen'], 0.045, rot, 0.01)
    b.rotation_euler = (math.radians(-22), 0, rot)
    obs.append(b)
    for o in obs:
        lift(o, FLOOR - 0.035)


def lounger(M, x, y):
    """Poolside lounger with its foot towards -X."""
    fr = Boards('lounger', M['deck'], int(y * 10 + 90))
    for b in (-0.32, 0.32):
        fr.box((x - 0.1, y + b, 0.28), (1.7, 0.04, 0.07))
        for a in (-0.85, 0.6):
            fr.box((x + a, y + b, 0.14), (0.05, 0.05, 0.28), 2)
    fr.build(0.005)
    g.soft_box('lg_pad', (x - 0.35, y, 0.36), (1.2, 0.62, 0.09), M['white_linen'], 0.035, 0, 0.008)
    b = g.soft_box('lg_back', (x + 0.5, y, 0.58), (0.7, 0.62, 0.09), M['white_linen'], 0.035, 0, 0.008)
    b.rotation_euler = (0, math.radians(-40), 0)


def prototypes(M):
    for i in range(3):
        g.olive_tree(f'olive{i}', 20 + i, M['bark'], M['leaf'])
        g.tuft(f'grass{i}', 40 + i, M['grass'], 60, 0.34 + 0.06 * i, 0.15)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4)
        rock = bpy.context.object
        rock.name = f'rock{i}'
        for v in rock.data.vertices:
            v.co *= 1 + 0.45 * noise.fractal(v.co * 1.1 + Vector((i * 9, 0, 0)), 1.0, 2.2, 4)
            v.co.z *= 0.6
        rock.data.materials.append(M['stone'])
        rock.hide_render = True
    g.tuft('green0', 50, M['greengrass'], 70, 0.26, 0.18)
    for i in range(2):
        g.tuft(f'lavender{i}', 60 + i, M['greengrass'], 110, 0.5, 0.14, 0.004, M['lavender'], 0.4)
        g.agave(f'agave{i}', 70 + i, M['agave'])
    rnd = random.Random(3)
    vs, fs = [], []
    for i in range(16):
        g._leaf(vs, fs, Vector((0, 0, 0.022 * i)), Vector((math.cos(i * 2.6), math.sin(i * 2.6), 0.9)).normalized(), Vector((0, 0, 1)), 0.055, 0.014)
    n = len(vs)
    vs += [Vector((-0.0015, 0, -0.18)), Vector((0.0015, 0, -0.18)), Vector((0.0015, 0, 0.37)), Vector((-0.0015, 0, 0.37))]
    fs.append([n, n + 1, n + 2, n + 3])
    g.mesh_object('olive_sprig', vs, fs, M['leaf'], hidden=True)


def sky():
    """Late-afternoon sky with thin clouds, plus a matching sun."""
    w = bpy.data.worlds.new('sky')
    bpy.context.scene.world = w
    w.use_nodes = True
    w.node_tree.nodes.clear()
    n = materials.Nodes(w.node_tree)
    elev, az = math.radians(34), math.radians(-142)      # sun in front of the house, to the left
    d = Vector((math.sin(az) * math.cos(elev), math.cos(az) * math.cos(elev), math.sin(elev)))
    st = n('ShaderNodeTexSky', sky_type='NISHITA', sun_disc=False, sun_elevation=elev, sun_rotation=az, dust_density=1.6, altitude=450)
    co = n('ShaderNodeTexCoord').outputs['Generated']
    x, y, z = n('ShaderNodeSeparateXYZ', {0: co}).outputs
    zz = n.math('ADD', n.math('MAXIMUM', z, 0.0), 0.12)
    flat = n('ShaderNodeCombineXYZ', {0: n.math('DIVIDE', x, zz), 1: n.math('DIVIDE', y, zz), 2: 0.0}).outputs[0]
    cloud = n.noise(n.scaled(flat, (0.5, 1.15, 1)), 0.9, 9, 0.62, 0.7)
    fac = n.math('MULTIPLY', n.ramp(cloud, [(0.5, (0, 0, 0)), (0.78, (1, 1, 1))]), 0.6)
    fac = n.math('MULTIPLY', fac, n.math('MINIMUM', 1.0, n.math('MULTIPLY', n.math('MAXIMUM', z, 0.0), 7.0)))
    col = n.mix(fac, st.outputs[0], (7.5, 7.3, 7.0, 1))
    out = n('ShaderNodeOutputWorld')
    n.set(out.inputs[0], n('ShaderNodeBackground', {'Color': col, 'Strength': 0.13}).outputs[0])
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy, sun.angle, sun.color = 4.6, math.radians(0.7), (1.0, 0.87, 0.7)
    o = g.link(bpy.data.objects.new('sun', sun))
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()


def build(size):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s, M = SPECS[size], materials.library()
    sky()
    prototypes(M)
    shell(s, M)
    interior(s, M)
    landscape(s, M)
    return s
