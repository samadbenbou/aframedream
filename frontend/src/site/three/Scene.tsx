import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { ProgressStore } from './progress';
import { useMaterials } from './materials';
import type { Quality } from './dimensions';
import { Lights } from './Lights';
import { CameraRig } from './CameraRig';
import { Blueprint } from './parts/Blueprint';
import { Ground } from './parts/Ground';
import { Foundation } from './parts/Foundation';
import { Frame } from './parts/Frame';
import { RoofStructure } from './parts/RoofStructure';
import { Panels } from './parts/Panels';
import { Openings } from './parts/Openings';
import { Finish } from './parts/Finish';
import { Landscape } from './parts/Landscape';
import { Interior } from './parts/Interior';

const BG = '#ECE7DE';

/** Re-render (frameloop="demand") whenever the scroll progress changes. */
function ProgressInvalidator({ store }: { store: ProgressStore }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => store.subscribe(() => invalidate()), [store, invalidate]);
  return null;
}

/** Signals readiness after the first frames have actually been drawn (poster cross-fade). */
function ReadySignal({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  const done = useRef(false);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
    const id = window.setTimeout(() => invalidate(), 50);
    return () => window.clearTimeout(id);
  }, [invalidate]);
  useFrame(() => {
    if (done.current) return;
    frames.current += 1;
    if (frames.current >= 2) {
      done.current = true;
      onReady();
    } else invalidate();
  });
  return null;
}

function Model({ store, quality }: { store: ProgressStore; quality: Quality }) {
  const mats = useMaterials();
  // Each construction stage is an independent component group — see README.md to swap in GLB assets.
  return (
    <group>
      <Ground store={store} mats={mats} quality={quality} />
      <Blueprint store={store} />
      <Foundation store={store} mats={mats} quality={quality} />
      <Frame store={store} mats={mats} quality={quality} />
      <RoofStructure store={store} mats={mats} quality={quality} />
      <Panels store={store} mats={mats} quality={quality} />
      <Openings store={store} mats={mats} quality={quality} />
      <Finish store={store} mats={mats} quality={quality} />
      <Landscape store={store} mats={mats} quality={quality} />
      <Interior store={store} mats={mats} quality={quality} />
    </group>
  );
}

export default function HeroScene({ store, quality, dir, onReady }: {
  store: ProgressStore; quality: Quality; dir: 'ltr' | 'rtl'; onReady: () => void;
}) {
  return (
    <Canvas
      frameloop="demand"
      dpr={quality === 'high' ? [1, 1.75] : [1, 1.35]}
      shadows={quality === 'high' ? 'percentage' : false}
      camera={{ fov: quality === 'high' ? 30 : 36, near: 0.5, far: 220, position: [16, 10.5, 21] }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }}
      aria-hidden="true"
    >
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 38, 105]} />
      <Lights store={store} quality={quality} />
      <CameraRig store={store} dir={dir} />
      <ProgressInvalidator store={store} />
      <Model store={store} quality={quality} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
}
