# Home hero — scroll-driven A-frame construction

The home page hero builds a wooden A-frame house step by step as the visitor scrolls.
Everything here is code-split: the 3D bundle (three + @react-three/fiber) loads only on the home page,
after first paint, and only when WebGL is available.

## How it works

| File | Role |
| --- | --- |
| `HeroExperience.tsx` | The section: tall scroll track + sticky viewport, GSAP ScrollTrigger (scrub) → progress 0..1, headline/CTA, stage captions, progress rail, poster ↔ canvas cross-fade, reduced-motion handling. |
| `HeroPoster.tsx` | Static SVG of the finished house. Shown instantly (LCP), kept as the fallback when WebGL is missing and as the only visual under `prefers-reduced-motion`. |
| `progress.ts` | Tiny external store (`get / set / subscribe`). Scroll writes to it; the scene reads it inside `useFrame` — React does not re-render on scroll. |
| `stages.ts` | The 9 stages and their (overlapping) progress ranges + easing helpers. `stageT(p, key)` gives a local 0..1 for one stage. |
| `Scene.tsx` | `<Canvas frameloop="demand">` (a frame is rendered only when progress changes), dpr clamp, shadows on desktop only, fog/background, lights, camera rig, model. |
| `CameraRig.tsx` | Camera keyframes along the build + `setViewOffset` so the house sits opposite the text (mirrored in RTL, lifted on portrait screens). |
| `materials.ts` | Shared materials with procedural canvas textures (wood grain, roof seams, cladding boards) — no image downloads. |
| `parts/*.tsx` | One component per stage: `Ground`, `Foundation`, `Frame`, `RoofStructure`, `Panels`, `Openings`, `Finish`, `Landscape`, plus `Interior` (warm light at the end). |

Stages and ranges (`stages.ts`): ground 0–0.10 · foundation 0.08–0.19 · frame 0.17–0.40 · roof structure 0.37–0.50 ·
panels 0.47–0.62 · openings 0.59–0.71 · finish 0.68–0.81 · landscape 0.78–0.92 · complete 0.89–1.
Captions come from the CMS (`pages/home → hero.content.items`, 9 items in stage order) with i18n fallbacks
(`hero.stages.*` in `src/i18n/site/*.json`).

Quality: phones / coarse pointers get the `low` scene (fewer rafters, trees and shrubs, no shadows, lower dpr,
shorter scroll track). `prefers-reduced-motion` skips WebGL and the pinned scroll entirely.

## Swapping in a modelled GLB

The procedural parts are placeholders for a real architectural model. To use a GLB exported from Blender/SketchUp:

1. **Model per stage.** Put every element in a named top-level node (empty/collection) per stage:
   `ground`, `foundation`, `frame`, `roof`, `panels`, `openings`, `finish`, `landscape` (and optionally `interior`).
   Keep the origin at the centre of the slab, Y up, metres. Bake textures; keep it under ~3–5 MB with
   Draco or Meshopt compression (`gltf-transform optimize in.glb out.glb --compress draco --texture-compress webp`).
2. **Drop the file** in `public/models/aframe.glb` (served as `/models/aframe.glb`).
3. **Replace `Model` in `Scene.tsx`** with a GLB-driven version — the store, stage ranges, camera and lights stay unchanged:

```tsx
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { STAGES, stageT, easeOut } from './stages';

function GlbModel({ store }: { store: ProgressStore }) {
  const { scene } = useGLTF('/models/aframe.glb');
  const nodes = useMemo(() => Object.fromEntries(STAGES.map((s) => [s.key, scene.getObjectByName(s.key)])), [scene]);
  useFrame(() => {
    const p = store.get();
    for (const s of STAGES) {
      const node = nodes[s.key];
      if (!node) continue;
      const t = easeOut(stageT(p, s.key));
      node.visible = t > 0.001;
      node.position.y = (1 - t) * 2.5;      // rise into place — or scale / fade per stage
      node.scale.setScalar(0.96 + 0.04 * t);
    }
  });
  return <primitive object={scene} />;
}
useGLTF.preload('/models/aframe.glb');
```

   For finer choreography (rafters appearing one by one, panels craned in), name the children
   (`frame_rafter_01`…) and stagger them with `sub(t, i / n, (i + 1) / n)` exactly like `parts/Frame.tsx`.
4. **Keep the poster in sync**: export a still of the finished model (1600×900, same camera as the last keyframe)
   and replace the SVG in `HeroPoster.tsx` with an `<img>` (or set `hero.data.image` in the CMS, which the
   hero uses for reduced-motion visitors).
5. Check the mobile path: if the GLB is heavy, ship a lighter `aframe-mobile.glb` and pick it when `quality === 'low'`.

`@react-three/drei` is already a dependency (for `useGLTF`); nothing else needs installing.
