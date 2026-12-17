import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ProgressStore } from '../progress';
import type { Materials } from '../materials';
import { easeOut, stageT, sub } from '../stages';
import { BASE_Y, DEPTH, HALF_W, HEIGHT, SIDES, type Quality } from '../dimensions';

const PURLIN_LEVELS = [0.16, 0.38, 0.6, 0.82];
const COLLAR_Y = 3.0; // collar ties / mezzanine height above the slab

/**
 * Stage 4 — triangular roof structure: purlins run along each slope (bottom → top), collar ties brace each pair,
 * the mezzanine floor is laid on the collars.
 */
export function RoofStructure({ store, mats, quality }: { store: ProgressStore; mats: Materials; quality: Quality }) {
  const purlins = useRef<Array<THREE.Mesh | null>>([]);
  const collars = useRef<THREE.Group>(null);
  const mezz = useRef<THREE.Mesh>(null);
  const pairs = quality === 'high' ? 9 : 7;
  const zs = useMemo(() => Array.from({ length: pairs }, (_, i) => -DEPTH / 2 + (DEPTH * i) / (pairs - 1)), [pairs]);
  const collarHalf = HALF_W * (1 - COLLAR_Y / HEIGHT);

  const purlinDefs = useMemo(
    () =>
      SIDES.flatMap((side, k) =>
        PURLIN_LEVELS.map((f, j) => {
          const x = side.sign * HALF_W * (1 - f) + side.normal[0] * 0.19;
          const y = BASE_Y + HEIGHT * f + side.normal[1] * 0.19;
          return { key: `${k}-${j}`, pos: [x, y, 0] as [number, number, number], rot: side.rot, order: j * 2 + k };
        }),
      ),
    [],
  );

  useFrame(() => {
    const t = stageT(store.get(), 'roof');
    purlinDefs.forEach((d, i) => {
      const m = purlins.current[i];
      if (!m) return;
      const a = (d.order / purlinDefs.length) * 0.55;
      const s = easeOut(sub(t, a, a + 0.25));
      m.scale.set(1, 1, Math.max(0.0001, s));
      m.position.z = -(DEPTH + 0.4) / 2 * (1 - s);
      m.visible = s > 0.001;
    });
    if (collars.current) {
      collars.current.children.forEach((c, i) => {
        const a = 0.3 + (i / zs.length) * 0.4;
        const s = easeOut(sub(t, a, a + 0.2));
        c.scale.set(Math.max(0.0001, s), 1, 1);
        c.visible = s > 0.001;
      });
    }
    if (mezz.current) {
      const s = easeOut(sub(t, 0.75, 1));
      mezz.current.scale.set(1, 1, Math.max(0.0001, s));
      mezz.current.position.z = -DEPTH / 4 - (DEPTH / 4) * (1 - s);
      mezz.current.visible = s > 0.001;
    }
  });

  const shadows = quality === 'high';
  return (
    <group>
      {purlinDefs.map((d, i) => (
        <mesh key={d.key} ref={(el) => { purlins.current[i] = el; }} position={d.pos} rotation={[0, 0, d.rot]} material={mats.timber} castShadow={shadows}>
          <boxGeometry args={[0.12, 0.14, DEPTH + 0.4]} />
        </mesh>
      ))}
      <group ref={collars}>
        {zs.map((z) => (
          <mesh key={z} position={[0, BASE_Y + COLLAR_Y, z]} material={mats.timber} castShadow={shadows}>
            <boxGeometry args={[collarHalf * 2, 0.2, 0.08]} />
          </mesh>
        ))}
      </group>
      <mesh ref={mezz} position={[0, BASE_Y + COLLAR_Y + 0.14, -DEPTH / 4]} material={mats.timberDeck} castShadow={shadows} receiveShadow={shadows}>
        <boxGeometry args={[collarHalf * 2 - 0.1, 0.1, DEPTH / 2]} />
      </mesh>
    </group>
  );
}
