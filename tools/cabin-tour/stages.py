"""Render the construction stages of the investment page: the same cabin, from the same spot, from bare land to first guests.

    python stages.py --out ../../backend/database/seeders/assets/media           # the six pictures
    python stages.py --stage 3 --width 640 --samples 16 --out out                # quick look

Needs the same packages as render.py. Like the virtual visit, this is a design concept, not a construction plan.
"""
import argparse
import math
import os
import random
import tempfile
import time

import bpy
from mathutils import Vector
from PIL import Image

import geometry as g
import materials
import scene as cabin
from geometry import Boards
from render import configure

SIZE = 8
NAMES = ['land', 'foundation', 'frame', 'envelope', 'fit-out', 'ready']
EXPOSURE = 0.3

# Objects of the shell, terrace and garden by the first stage (1 to 6) in which they stand. The rest is interior.
SHELL = {'platform': 2, 'frames': 3, 'floor': 3}            # other shell parts: 4
SOLAR = 5
GARDEN = {'piers': 2, 'deck': 5, 'pool_': 5, 'coping': 5, 'path': 6, 'apron': 5}
WILD = ('land', 'olive', 'grass', 'rock', 'green')          # the site as it was found
FRAME_INSIDE = ('joists',)


def site_works(s, M):
    """Things that only stand on a building site. Returns {object: stages}."""
    rnd = random.Random(5)
    out = {}
    d0 = s.front - s.deck
    stakes = Boards('stakes', M['oak'], 90)
    corners = [(-s.half - 0.3, d0), (s.half + 0.3, d0), (s.half + 0.3, s.back), (-s.half - 0.3, s.back)]
    for x, y in corners + [(-s.half - 0.3, s.front), (s.half + 0.3, s.front)]:
        stakes.box((x, y, 0.35), (0.06, 0.06, 0.8), 2)
    out[stakes.build(0.003)] = (1, 2)
    lines = corners + corners[:1]
    for i, (a, b) in enumerate(list(zip(lines, lines[1:])) + [((-s.half - 0.3, s.front), (s.half + 0.3, s.front))]):
        out[g.tube(f'line{i}', (*a, 0.62), (*b, 0.62), 0.012, M['white'], 6)] = (1,)
    stack = Boards('stack', M['beam'], 91)
    for k in range(5):
        for j in range(6):
            stack.box((-s.half - 3.1 + j * 0.24 + rnd.uniform(-0.015, 0.015), s.front - 0.6, 0.22 + k * 0.17), (0.2, 4.6 + rnd.uniform(-0.15, 0.15), 0.12), 1)
        for y in (-1.6, 1.6):
            stack.box((-s.half - 2.5, s.front - 0.6 + y, 0.13 + k * 0.17), (1.5, 0.08, 0.05))
    out[stack.build(0.004)] = (2, 3)
    boards = Boards('boards', M['cladding'], 92)
    for k in range(7):
        for j in range(8):
            boards.box((-s.half - 3.1 + j * 0.15, s.front - 0.4 + rnd.uniform(-0.05, 0.05), 0.12 + k * 0.05), (0.14, 3.4, 0.03), 1)
    out[boards.build(0.002)] = (4,)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='out')
    ap.add_argument('--stage', type=int, nargs='*', default=range(1, 7))
    ap.add_argument('--width', type=int, default=1440)
    ap.add_argument('--samples', type=int, default=28)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    s, M = cabin.SPECS[SIZE], materials.library()
    cabin.sky()
    cabin.prototypes(M)
    protos = set(bpy.data.objects)
    first = {}

    def group(before, rule):
        for ob in set(bpy.data.objects) - before:
            if not ob.hide_render:
                first[ob] = rule(ob.name)

    before = set(bpy.data.objects)
    cabin.shell(s, M)
    group(before, lambda n: SOLAR if n.startswith('solar') else next((v for k, v in SHELL.items() if n.split('.')[0] == k), 4))
    before = set(bpy.data.objects)
    cabin.interior(s, M)
    group(before, lambda n: 3 if n.startswith(FRAME_INSIDE) else 5)
    before = set(bpy.data.objects)
    cabin.landscape(s, M)
    group(before, lambda n: next((v for k, v in GARDEN.items() if n.startswith(k)), 1 if n.startswith(WILD) else 6))
    site = site_works(s, M)
    hole = bpy.data.objects['land'].modifiers['hole']

    eye = configure(a.width, a.samples, (a.width, a.width * 5 // 8))
    eye.data.lens = 31
    eye.location = (-s.half - 7.2, s.front - s.deck - 8.2, 2.3)
    target = Vector((-0.3, s.front + 1.0, 2.6))
    eye.rotation_euler = (target - eye.location).to_track_quat('-Z', 'Y').to_euler()
    sc = bpy.context.scene
    sc.view_settings.exposure = EXPOSURE

    # no tree may stand between the camera and the cabin
    aim = (target - eye.location).xy.normalized()
    for ob in first:
        d = (ob.location - eye.location).xy
        along, across = d.dot(aim), abs(d.x * aim.y - d.y * aim.x)
        if ob.name.startswith('olive') and ob.scale.x < 0.5:      # the two in the terrace pots
            first[ob] = 6
        elif ob.name.startswith('olive') and -4 < along < 13 and across < 7:
            first[ob] = 99

    for n in a.stage:
        t = time.time()
        for ob, stage in first.items():
            ob.hide_render = stage > n
        for ob, stages in site.items():
            ob.hide_render = n not in stages
        hole.show_render = n >= GARDEN['pool_']
        path = os.path.join(tempfile.gettempdir(), f'stage-{n}.png')
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        Image.open(path).convert('RGB').save(f'{a.out}/build-stage-{n}-{NAMES[n - 1]}.webp', quality=84, method=6)
        print(f'{n} {NAMES[n - 1]}: {time.time() - t:.0f}s', flush=True)


if __name__ == '__main__':
    main()
