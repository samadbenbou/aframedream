import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import type { ProgressStore } from '../progress';
import type { Materials } from '../materials';
import { easeOut, stageT, sub } from '../stages';
import { BASE_Y, DEPTH, HALF_W, HEIGHT, RAFTER_L, SIDES, type Quality } from '../dimensions';
import { gableShape } from './shapes';

const PANELS_PER_SIDE = 4;
const PANEL_OFFSET = 0.33; // above rafters + purlins

/**
 * Stage 5 — insulated panels (SIP): timber floor, rear gable wall rising, then roof panels craned in pair by pair.
 */
export function Panels({ store, mats, quality }: { store: ProgressStore; mats: Materials; quality: Quality }) {
  const floor = useRef<THREE.Mesh>(null);
  const backWall = useRef<THREE.Mesh>(null);
  const panels = useRef<Array<THREE.Mesh | null>>([]);
  const wallGeo = useMemo(() => gableShape(0.12), []);

  const defs = useMemo(() => {
    const depth = DEPTH / PANELS_PER_SIDE;
    return Array.from({ length: PANELS_PER_SIDE }).flatMap((_, i) =>
      SIDES.map((side, k) => {
        const cx = side.sign * HALF_W / 2 + side.normal[0] * PANEL_OFFSET;
        const cy = BASE_Y + HEIGHT / 2 + side.normal[1] * PANEL_OFFSET;
        return { key: `${i}-${k}`, cx, cy, cz: -DEPTH / 2 + depth * (i + 0.5), rot: side.rot, normal: side.normal, order: i * 2 + k, depth };
      }),
    );
  }, []);

  useFrame(() => {
    const t = stageT(store.get(), 'panels');
    if (floor.current) {
      const s = easeOut(sub(t, 0, 0.2));
      floor.current.scale.set(Math.max(0.0001, s), 1, 1);
      floor.current.visible = s > 0.001;
    }
    if (backWall.current) {
      const s = easeOut(sub(t, 0.08, 0.32));
      backWall.current.scale.set(1, Math.max(0.0001, s), 1);
      backWall.current.visible = s > 0.001;
    }
    defs.forEach((d, i) => {
      const m = panels.current[i];
      if (!m) return;
      const a = 0.25 + (d.order / defs.length) * 0.6;
      const s = easeOut(sub(t, a, a + 0.18));
      const lift = (1 - s) * 2.6;
      m.position.set(d.cx + d.normal[0] * lift, d.cy + d.normal[1] * lift + (1 - s) * 1.2, d.cz);
      m.visible = s > 0.001;
    });
  });

  const shadows = quality === 'high';
  return (
    <group>
      <mesh ref={floor} position={[0, BASE_Y + 0.04, 0]} material={mats.timberDeck} receiveShadow>
        <boxGeometry args={[HALF_W * 2 - 0.3, 0.08, DEPTH - 0.1]} />
      </mesh>
      <mesh ref={backWall} position={[0, BASE_Y, -DEPTH / 2 + 0.02]} material={mats.sip} castShadow={shadows}>
        <extrudeGeometry args={[wallGeo, { depth: 0.16, bevelEnabled: false }]} />
      </mesh>
      {defs.map((d, i) => (
        <mesh key={d.key} ref={(el) => { panels.current[i] = el; }} rotation={[0, 0, d.rot]} material={mats.sip} castShadow={shadows} receiveShadow={shadows}>
          <boxGeometry args={[0.16, RAFTER_L + 0.12, d.depth - 0.02]} />
        </mesh>
      ))}
    </group>
  );
}
