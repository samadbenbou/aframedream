import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ProgressStore } from '../progress';
import type { Materials } from '../materials';
import { easeBack, easeOut, stageT, sub } from '../stages';
import type { Quality } from '../dimensions';

type V3 = [number, number, number];

const TREES: Array<{ p: [number, number]; s: number }> = [
  { p: [-9.2, -1.5], s: 1.15 }, { p: [10.8, -4.2], s: 1.25 }, { p: [-6.8, -8.2], s: 1.0 }, { p: [-3.6, 12.4], s: 0.95 },
  { p: [-11.2, 4.4], s: 0.9 }, { p: [12.6, 2.2], s: 0.85 }, { p: [4.6, -10.5], s: 1.1 },
];

function shrubPositions(quality: Quality): V3[] {
  const pts: V3[] = [];
  for (let z = -4.2; z <= 4.6; z += 1.1) pts.push([-5.6, 0, z]);
  [-4.1, -3.1, 3.1, 4.1].forEach((x) => pts.push([x, 0, 9.3]));
  [[5.6, 9.4], [9.8, 9.4], [5.4, 0.3], [9.9, 0.2], [-7.9, 7.6], [-8.6, 6.4], [-6.9, -5.6], [6.2, -6.1], [7.4, -5.2]].forEach(([x, z]) => pts.push([x, 0, z]));
  return quality === 'high' ? pts : pts.filter((_, i) => i % 2 === 0);
}

/** Stage 8 — landscape: timber terrace, steps, pool, dry-stone walls, olive-like trees and Mediterranean planting. */
export function Landscape({ store, mats, quality }: { store: ProgressStore; mats: Materials; quality: Quality }) {
  const deck = useRef<THREE.Group>(null);
  const pool = useRef<THREE.Group>(null);
  const walls = useRef<THREE.Group>(null);
  const trees = useRef<THREE.Group>(null);
  const shrubs = useRef<THREE.InstancedMesh>(null);
  const stones = useRef<THREE.Group>(null);
  const shrubPts = useMemo(() => shrubPositions(quality), [quality]);
  const treeDefs = useMemo(() => (quality === 'high' ? TREES : TREES.slice(0, 4)), [quality]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const last = useRef(-1);

  useLayoutEffect(() => {
    const m = shrubs.current;
    if (!m) return;
    const palette = ['#4f7355', '#5d8262', '#456a4d', '#7a6f86', '#66875f'].map((c) => new THREE.Color(c));
    shrubPts.forEach((_, i) => m.setColorAt(i, palette[i % palette.length]));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [shrubPts]);

  useFrame(() => {
    const t = stageT(store.get(), 'landscape');
    if (Math.abs(t - last.current) < 1e-5) return;
    last.current = t;
    const grow = (g: THREE.Object3D | null, a: number, b: number, axis: 'y' | 'xz' | 'all' = 'all') => {
      if (!g) return 0;
      const s = easeOut(sub(t, a, b));
      const v = Math.max(0.0001, s);
      if (axis === 'y') g.scale.set(1, v, 1);
      else if (axis === 'xz') g.scale.set(v, 1, v);
      else g.scale.setScalar(v);
      g.visible = s > 0.001;
      return s;
    };
    grow(deck.current, 0, 0.25, 'xz');
    grow(pool.current, 0.12, 0.4, 'xz');
    grow(walls.current, 0.2, 0.5, 'y');
    grow(stones.current, 0.3, 0.55, 'xz');
    trees.current?.children.forEach((tr, i) => {
      const a = 0.3 + (i / treeDefs.length) * 0.45;
      const s = easeBack(sub(t, a, a + 0.25));
      const k = treeDefs[i]?.s ?? 1;
      tr.scale.setScalar(Math.max(0.0001, s * k));
      tr.visible = s > 0.001;
    });
    const m = shrubs.current;
    if (m) {
      shrubPts.forEach((p, i) => {
        const a = 0.45 + (i / shrubPts.length) * 0.45;
        const s = easeBack(sub(t, a, a + 0.15));
        const size = (0.38 + ((i * 37) % 10) / 40) * Math.max(0.0001, s);
        dummy.position.set(p[0], size * 0.6, p[2]);
        dummy.rotation.set(0, i * 1.3, 0);
        dummy.scale.set(size * 1.2, size, size * 1.2);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    }
  });

  const shadows = quality === 'high';
  return (
    <group>
      {/* Terrace + steps */}
      <group ref={deck} position={[0, 0, 6.9]}>
        <mesh position={[0, 0.17, 0]} material={mats.timberDeck} castShadow={shadows} receiveShadow>
          <boxGeometry args={[9.4, 0.34, 3.4]} />
        </mesh>
        <mesh position={[0, 0.11, 2.05]} material={mats.timberDeck} receiveShadow castShadow={shadows}>
          <boxGeometry args={[2.4, 0.22, 0.7]} />
        </mesh>
      </group>
      {/* Pool */}
      <group ref={pool} position={[7.7, 0, 4.6]}>
        <mesh position={[0, 0.05, 0]} rotation-x={-Math.PI / 2} material={mats.water} receiveShadow>
          <planeGeometry args={[3.0, 6.8]} />
        </mesh>
        {([[0, 3.55, 3.6, 0.3], [0, -3.55, 3.6, 0.3], [1.65, 0, 0.3, 7.4], [-1.65, 0, 0.3, 7.4]] as const).map(([x, z, w, d], i) => (
          <mesh key={i} position={[x, 0.07, z]} material={mats.stone} receiveShadow castShadow={shadows}>
            <boxGeometry args={[w, 0.14, d]} />
          </mesh>
        ))}
      </group>
      {/* Dry-stone walls */}
      <group ref={walls}>
        <mesh position={[-7.4, 0.3, 1.2]} material={mats.stone} castShadow={shadows} receiveShadow>
          <boxGeometry args={[0.55, 0.6, 11]} />
        </mesh>
        <mesh position={[-1.6, 0.3, -7.6]} material={mats.stone} castShadow={shadows} receiveShadow>
          <boxGeometry args={[12.2, 0.6, 0.55]} />
        </mesh>
      </group>
      {/* Stepping stones */}
      <group ref={stones}>
        {[10.2, 11.4, 12.6, 13.8].map((z, i) => (
          <mesh key={z} position={[i % 2 ? 0.35 : -0.3, 0.03, z]} material={mats.stone} receiveShadow>
            <cylinderGeometry args={[0.42, 0.45, 0.06, 18]} />
          </mesh>
        ))}
      </group>
      {/* Olive-like trees */}
      <group ref={trees}>
        {treeDefs.map((tr, i) => (
          <group key={i} position={[tr.p[0], 0, tr.p[1]]} rotation-y={i * 0.9}>
            <mesh position={[0, 0.9, 0]} rotation-z={0.08} material={mats.trunk} castShadow={shadows}>
              <cylinderGeometry args={[0.1, 0.17, 1.8, 7]} />
            </mesh>
            <mesh position={[0, 2.25, 0]} material={mats.foliage[i % 3]} castShadow={shadows}>
              <icosahedronGeometry args={[1.15, 1]} />
            </mesh>
            <mesh position={[0.75, 1.95, 0.25]} material={mats.foliage[(i + 1) % 3]} castShadow={shadows}>
              <icosahedronGeometry args={[0.78, 1]} />
            </mesh>
            <mesh position={[-0.65, 2.05, -0.3]} material={mats.foliage[(i + 2) % 3]} castShadow={shadows}>
              <icosahedronGeometry args={[0.72, 1]} />
            </mesh>
          </group>
        ))}
      </group>
      {/* Shrubs (single instanced mesh) */}
      <instancedMesh ref={shrubs} args={[undefined, undefined, shrubPts.length]} castShadow={shadows} frustumCulled={false}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={0.95} flatShading />
      </instancedMesh>
    </group>
  );
}
