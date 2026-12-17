import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ProgressStore } from '../progress';
import type { Materials } from '../materials';
import { easeOut, stageT, sub } from '../stages';
import { BASE_Y, DEPTH, HALF_W, RAFTER_L, RIDGE_Y, SIDES, type Quality } from '../dimensions';

const R_DEPTH = 0.24; // rafter section perpendicular to the slope
const R_WIDTH = 0.09; // rafter thickness along the building depth

/**
 * Stage 3 — timber structural frame: sill plates, then rafter pairs assembled one by one from the back gable to
 * the front, then the ridge beam. Rafters are a single InstancedMesh (2 per pair).
 */
export function Frame({ store, mats, quality }: { store: ProgressStore; mats: Materials; quality: Quality }) {
  const pairs = quality === 'high' ? 9 : 7;
  const zs = useMemo(() => Array.from({ length: pairs }, (_, i) => -DEPTH / 2 + (DEPTH * i) / (pairs - 1)), [pairs]);
  const rafters = useRef<THREE.InstancedMesh>(null);
  const ridge = useRef<THREE.Mesh>(null);
  const sills = useRef<THREE.Group>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const last = useRef(-1);

  const write = (t: number) => {
    const mesh = rafters.current;
    if (!mesh) return;
    zs.forEach((z, i) => {
      const a = 0.12 + (i / pairs) * 0.62;
      const s = easeOut(sub(t, a, a + 0.16));
      SIDES.forEach((side, k) => {
        const len = Math.max(0.0001, s) * RAFTER_L;
        const baseX = side.sign * HALF_W;
        dummy.position.set(baseX + side.dir[0] * (len / 2), BASE_Y + side.dir[1] * (len / 2), z);
        dummy.rotation.set(0, 0, side.rot);
        dummy.scale.set(s > 0.001 ? 1 : 0, len, s > 0.001 ? 1 : 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i * 2 + k, dummy.matrix);
      });
    });
    mesh.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => write(0));

  useFrame(() => {
    const t = stageT(store.get(), 'frame');
    if (Math.abs(t - last.current) < 1e-5) return;
    last.current = t;
    write(t);
    if (sills.current) {
      const s = easeOut(sub(t, 0, 0.14));
      sills.current.scale.set(1, 1, Math.max(0.0001, s));
      sills.current.visible = s > 0.001;
    }
    if (ridge.current) {
      const s = easeOut(sub(t, 0.78, 1));
      ridge.current.scale.set(1, 1, Math.max(0.0001, s));
      ridge.current.position.z = -(DEPTH + 0.5) / 2 * (1 - s);
      ridge.current.visible = s > 0.001;
    }
  });

  const shadows = quality === 'high';
  return (
    <group>
      <group ref={sills}>
        {[-1, 1].map((sg) => (
          <mesh key={sg} position={[sg * (HALF_W - 0.1), BASE_Y + 0.08, 0]} material={mats.timber} castShadow={shadows}>
            <boxGeometry args={[0.26, 0.16, DEPTH + 0.2]} />
          </mesh>
        ))}
      </group>
      <instancedMesh ref={rafters} args={[undefined, undefined, pairs * 2]} material={mats.timber} castShadow={shadows} receiveShadow={shadows} frustumCulled={false}>
        <boxGeometry args={[R_DEPTH, 1, R_WIDTH]} />
      </instancedMesh>
      <mesh ref={ridge} position={[0, RIDGE_Y - 0.12, 0]} material={mats.timber} castShadow={shadows}>
        <boxGeometry args={[0.18, 0.28, DEPTH + 0.5]} />
      </mesh>
    </group>
  );
}
