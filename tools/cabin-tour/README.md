# Cabin tour

Generates the 360° images of the "Virtual visit" section on the investment page. The cabin is one parametric model
(`scene.py`) built in four footprints: 6 × 6, 8 × 8, 10 × 10 and 12 × 12 m. Every material is procedural, so there are
no third-party textures or models to license. Heights, layout and furniture are a design concept, not construction plans.

```bash
pip install bpy==4.5.18 pillow            # Blender as a Python module, needs Python 3.11
python render.py --size 8 --view living --width 1024 --samples 32                 # quick look, written to out/
python render.py --out ../../frontend/public/media/tour                           # all 20 views (about 2 h on 4 cores)
python render.py --index                                                          # only tour.json (viewpoint positions)
```

* `scene.py`: dimensions and viewpoints (`SPECS`), cabin, furniture, garden, sky
* `geometry.py`, `materials.py`: mesh and shader helpers
* `render.py`: cameras, exposure, export to `frontend/public/media/tour` and `frontend/src/site/investment/tour/tour.json`

To use renders or 360° photos of a real cabin instead, replace `<size>-<viewpoint>.webp` (4096 × 2048) and
`<size>-<viewpoint>-2k.webp` (2048 × 1024) and keep the names. The centre of each image must look from the front
gable towards the back of the house.

## Construction stages

`stages.py` renders the 8 × 8 m cabin from one viewpoint at six stages, from the bare land to the finished house, for the
"Construction" section of the investment page and the investment guide (about 10 minutes on 4 cores):

```bash
python stages.py --out ../../backend/database/seeders/assets/media
```

When there are photos of a real site, replace the pictures in **Admin → Content → Collections → Construction stages**.

## The whole site from a drone (investment page)

`estate.py` builds four cabins with their pools on fenced land beside the RN8: footpaths and guests, restaurant, café, wooden water tower,
ground-mounted solar panels, car park. It makes four pictures and a 12-second flight.

```
python estate.py --out ../../backend/database/seeders/assets/media             # estate-overview, -above, -cabins, -entrance (about 20 min)
python estate.py --flight 0:288 --width 1280 --samples 8 --out out/flight      # 288 pictures, 2 to 3 hours
python estate.py --out out/flight --encode ../../frontend/public/media/film    # estate-1280.mp4, estate-640.mp4, estate-poster.webp
```

It is a concept: no plot has been chosen. The page says so, and it must keep saying so until there is one.
After changing the four pictures, run `php artisan content:snapshot`; on a site that already has them, replace them in /admin.
