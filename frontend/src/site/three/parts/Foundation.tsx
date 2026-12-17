import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import type { ProgressStore } from '../progress';
import type { Materials } from '../materials';
import { easeOut, stageT, sub } from '../stages';
import { SLAB_H, type Quality } from '../dimensions';

/** Stage 2 — concrete slab foundation rising out of the ground, then the perimeter sill. */
export function Foundation({ store, mats, quality }: { store: ProgressStore; mats: Materials; quality: Quality }) {
  const slab = useRef<THREE.Mesh>(null);
  const footings = useRef<THREE.Group>(null);

  useFrame(() => {
    const t = stageT(store.get(), 'foundation');
    const f = easeOut(sub(t, 0, 0.45));
    if (footings.current) {
      footings.current.scale.set(1, Math.max(0.0001, f), 1);
      footings.current.visible = f > 0.001;
    }
    const s = easeOut(sub(t, 0.3, 1));
    if (slab.current) {
      slab.current.scale.set(1, Math.max(0.0001, s), 1);
      slab.current.position.y = (SLAB_H * s) / 2;
      slab.current.visible = s > 0.001;
    }
  });

  const shadows = quality === 'high';
  return (
    <group>
      <group ref={footings}>
        {[-4, 0, 4].flatMap((z) => [-3.7, 3.7].map((x) => (
          <mesh key={`${x}${z}`} position={[x, 0.06, z]} material={mats.concrete} receiveShadow={shadows}>
            <boxGeometry args={[0.9, 0.12, 0.9]} />
          </mesh>
        )))}
      </group>
      <mesh ref={slab} material={mats.concrete} castShadow={shadows} receiveShadow>
        <boxGeometry args={[9.4, SLAB_H, 10.4]} />
      </mesh>
    </group>
  );
}
