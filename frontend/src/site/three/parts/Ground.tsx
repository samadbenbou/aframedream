import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import type { ProgressStore } from '../progress';
import type { Materials } from '../materials';
import { easeOut, stageT, sub } from '../stages';
import type { Quality } from '../dimensions';

const HILLS: Array<{ p: [number, number, number]; s: [number, number, number]; m: number }> = [
  { p: [-34, 0, -40], s: [26, 5.5, 12], m: 0 },
  { p: [6, 0, -52], s: [34, 7.5, 14], m: 1 },
  { p: [42, 0, -38], s: [24, 5, 12], m: 0 },
  { p: [-58, 0, -12], s: [18, 4, 14], m: 1 },
  { p: [56, 0, -6], s: [16, 3.5, 12], m: 1 },
];

/** Stage 1 — site: ground, distant hills rising, setting-out stakes and strings marking the footprint. */
export function Ground({ store, mats, quality }: { store: ProgressStore; mats: Materials; quality: Quality }) {
  const hills = useRef<THREE.Group>(null);
  const layout = useRef<THREE.Group>(null);

  useFrame(() => {
    const p = store.get();
    const t = stageT(p, 'ground');
    if (hills.current) hills.current.position.y = -4.5 * (1 - easeOut(sub(t, 0, 0.8)));
    if (layout.current) {
      const appear = easeOut(sub(t, 0.35, 1));
      const gone = stageT(p, 'frame'); // strings removed once framing starts
      const s = Math.max(0.0001, appear * (1 - sub(gone, 0, 0.4)));
      layout.current.scale.set(1, s, 1);
      layout.current.visible = s > 0.001;
    }
  });

  const corners: Array<[number, number]> = [[-4.9, -5.4], [4.9, -5.4], [4.9, 5.4], [-4.9, 5.4]];
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow material={mats.ground}>
        <circleGeometry args={[90, quality === 'high' ? 64 : 32]} />
      </mesh>
      <group ref={hills}>
        {HILLS.slice(0, quality === 'high' ? HILLS.length : 3).map((h, i) => (
          <mesh key={i} position={h.p} scale={h.s} material={mats.hill[h.m]}>
            <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
        ))}
      </group>
      <group ref={layout}>
        {corners.map(([x, z], i) => (
          <mesh key={i} position={[x, 0.35, z]} material={mats.stake} castShadow={quality === 'high'}>
            <boxGeometry args={[0.07, 0.7, 0.07]} />
          </mesh>
        ))}
        {corners.map(([x, z], i) => {
          const [nx, nz] = corners[(i + 1) % 4];
          const len = Math.hypot(nx - x, nz - z);
          const horizontal = Math.abs(nz - z) < 0.01;
          return (
            <mesh key={`s${i}`} position={[(x + nx) / 2, 0.55, (z + nz) / 2]} material={mats.string}>
              <boxGeometry args={horizontal ? [len, 0.012, 0.012] : [0.012, 0.012, len]} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
