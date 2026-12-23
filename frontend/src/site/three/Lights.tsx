import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ProgressStore } from './progress';
import { easeInOut, stageT } from './stages';
import type { Quality } from './dimensions';

const DAY = new THREE.Color('#fff1dc');
const GOLDEN = new THREE.Color('#ffcf9e');

/** Dusk light. The sun sinks and warms as the house is completed, so its lit windows stand out. */
export function Lights({ store, quality }: { store: ProgressStore; quality: Quality }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);

  useFrame(() => {
    const k = easeInOut(stageT(store.get(), 'complete'));
    if (sun.current) {
      sun.current.color.copy(DAY).lerp(GOLDEN, k);
      sun.current.intensity = 2.2 - 0.9 * k;
    }
    if (hemi.current) hemi.current.intensity = 1.1 - 0.35 * k;
  });

  const high = quality === 'high';
  return (
    <>
      <hemisphereLight ref={hemi} args={['#bcd3da', '#3c4d44', 1.1]} />
      <directionalLight
        ref={sun}
        position={[11, 15, 9]}
        intensity={2.2}
        color="#fff1dc"
        castShadow={high}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-camera-near={1}
        shadow-camera-far={50}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-12, 6, -8]} intensity={0.5} color="#9fc0cf" />
    </>
  );
}
