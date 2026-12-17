import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import type { ProgressStore } from '../progress';
import type { Materials } from '../materials';
import { easeOut, stageT, sub } from '../stages';
import { BASE_Y, DEPTH, type Quality } from '../dimensions';
import { gableShape } from './shapes';

/** Stage 9 — completion: interior comes alive (furniture silhouettes, warm glow behind the glazing). */
export function Interior({ store, mats, quality }: { store: ProgressStore; mats: Materials; quality: Quality }) {
  const furniture = useRef<THREE.Group>(null);
  const lamp = useRef<THREE.PointLight>(null);
  const wall = useRef<THREE.Mesh>(null);
  const backShape = useMemo(() => gableShape(0.9), []);

  useFrame(() => {
    const p = store.get();
    const fin = stageT(p, 'complete');
    const f = easeOut(sub(stageT(p, 'openings'), 0.6, 1));
    if (furniture.current) {
      furniture.current.visible = f > 0.001;
      furniture.current.scale.setScalar(Math.max(0.0001, f));
    }
    if (wall.current) wall.current.visible = stageT(p, 'panels') > 0.3;
    const glow = easeOut(sub(fin, 0.1, 0.8));
    mats.glow.emissiveIntensity = 0.95 * glow;
    if (lamp.current) lamp.current.intensity = 14 * glow;
  });

  return (
    <group>
      {/* Warm back wall (visible through glazing) */}
      <mesh ref={wall} position={[0, BASE_Y + 0.02, -DEPTH / 2 + 0.32]} material={mats.glow}>
        <shapeGeometry args={[backShape]} />
      </mesh>
      <group ref={furniture} position={[0, BASE_Y + 0.08, 0]}>
        <mesh position={[0, 0.35, -0.8]} material={mats.cladding}>
          <boxGeometry args={[2.3, 0.7, 0.9]} />
        </mesh>
        <mesh position={[0, 0.22, 0.9]} material={mats.timber}>
          <boxGeometry args={[1.1, 0.44, 0.7]} />
        </mesh>
        <mesh position={[0, 0.01, 0.4]} material={mats.sip}>
          <boxGeometry args={[3.2, 0.02, 2.6]} />
        </mesh>
        {/* stair to the mezzanine */}
        {Array.from({ length: 6 }).map((_, i) => (
          <mesh key={i} position={[1.35, 0.25 + i * 0.47, -0.5 - i * 0.28]} material={mats.timber}>
            <boxGeometry args={[0.8, 0.06, 0.3]} />
          </mesh>
        ))}
      </group>
      {quality === 'high' && <pointLight ref={lamp} position={[0, BASE_Y + 2.2, 1.2]} color="#ffcf98" intensity={0} distance={9} decay={1.6} />}
    </group>
  );
}
