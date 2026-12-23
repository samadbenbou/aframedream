"""Render the 360° views of the investment-page cabin tour.

    python render.py --out ../../frontend/public/media/tour            # everything
    python render.py --size 8 --view living --width 1024 --samples 32  # quick look
    python render.py --index                                           # only refresh tour.json

Needs `pip install bpy==4.5.18 pillow` (Python 3.11).
"""
import argparse
import json
import math
import os
import sys
import tempfile
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402
from PIL import Image  # noqa: E402

import scene as cabin  # noqa: E402

EXPOSURE = {'garden': 0.25, 'pool': 0.25, 'living': 1.5, 'kitchen': 1.8, 'mezzanine': 2.2}
LINKS = {
    'garden': ['pool', 'living'],
    'pool': ['garden', 'living'],
    'living': ['garden', 'pool', 'kitchen', 'mezzanine'],
    'kitchen': ['living', 'mezzanine'],
    'mezzanine': ['living', 'kitchen'],
}
INDEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../frontend/src/site/investment/tour/tour.json')


def configure(width, samples, still=None):
    sc = bpy.context.scene
    r, c = sc.render, sc.cycles
    r.engine = 'CYCLES'
    c.device, c.samples, c.use_adaptive_sampling, c.adaptive_threshold = 'CPU', samples or 24, True, 0.02
    c.use_denoising, c.denoiser = True, 'OPENIMAGEDENOISE'
    c.use_fast_gi, c.fast_gi_method, c.ao_bounces_render = True, 'REPLACE', 3
    sc.world.light_settings.distance = 6
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transparent_max_bounces = 10, 6, 4, 24
    c.sample_clamp_indirect, c.caustics_reflective, c.caustics_refractive = 6.0, False, False
    r.use_persistent_data = False
    r.resolution_x, r.resolution_y = still or (width, width // 2)
    r.image_settings.file_format, r.image_settings.color_mode = 'PNG', 'RGB'
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    cam = bpy.data.cameras.new('eye')
    if still:
        cam.lens = 22
    else:
        cam.type, cam.panorama_type = 'PANO', 'EQUIRECTANGULAR'
    cam.clip_start = 0.02
    cam.clip_end = 5000
    ob = bpy.data.objects.new('eye', cam)
    sc.collection.objects.link(ob)
    sc.camera = ob
    return ob


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='out')
    ap.add_argument('--size', type=int, nargs='*', default=list(cabin.SPECS))
    ap.add_argument('--view', nargs='*', default=list(LINKS))
    ap.add_argument('--width', type=int, default=4096)
    ap.add_argument('--samples', type=int, default=0, help='default: 14 outside, 10 inside')
    ap.add_argument('--index', action='store_true')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    index = []
    for size in cabin.SPECS:
        if not a.index and size not in a.size:
            continue
        t = time.time()
        spec = cabin.build(size)
        print(f'{size}: built in {time.time() - t:.0f}s', flush=True)
        # x right, y up, z towards the viewer when facing the front gable (three.js axes)
        index.append({'size': size, 'views': {k: {'at': [round(x, 2), round(z, 2), round(-y, 2)], 'links': LINKS[k]} for k, (x, y, z) in spec.views.items()}})
        if a.index:
            continue
        eye = configure(a.width, a.samples)
        for view in a.view:
            t = time.time()
            eye.location, eye.rotation_euler = spec.views[view], (math.pi / 2, 0, 0)
            sc = bpy.context.scene
            sc.cycles.samples = a.samples or (14 if view in ('garden', 'pool') else 10)
            sc.view_settings.exposure = EXPOSURE[view]
            sc.view_settings.use_white_balance = view not in ('garden', 'pool')
            sc.view_settings.white_balance_temperature = 5400
            sc.render.filepath = os.path.join(tempfile.gettempdir(), f'tour-{size}-{view}.png')
            bpy.ops.render.render(write_still=True)
            im = Image.open(sc.render.filepath).convert('RGB')
            im.save(f'{a.out}/{size}-{view}.webp', quality=82, method=6)
            if a.width > 2048:
                im.resize((2048, 1024), Image.LANCZOS).save(f'{a.out}/{size}-{view}-2k.webp', quality=78, method=6)
            print(f'{size}-{view}: {time.time() - t:.0f}s', flush=True)
    if a.index or set(a.size) == set(cabin.SPECS):
        os.makedirs(os.path.dirname(INDEX), exist_ok=True)
        with open(INDEX, 'w') as f:
            json.dump(index, f, indent=1)


if __name__ == '__main__':
    main()
