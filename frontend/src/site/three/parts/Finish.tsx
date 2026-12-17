import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { ProgressStore } from '../progress';
import type { Materials } from '../materials';
import { easeOut, stageT, sub } from '../stages';
import { BASE_Y, DEPTH, HALF_W, HEIGHT, RAFTER_L, RIDGE_Y, SIDES, type Quality } from '../dimensions';
import { gableShape } from './shapes';

const OVERHANG = 0.45;
const SHEET_OFFSET = 0.45;
const SHEET_L = RAFTER_L + OVERHANG + 0.12;

/** Stage 7 — exterior finish: standing-seam roof sheeting, charred-timber rear cladding, barge boards, ridge cap, flue. */
export function Finish({ store, mats, quality }: { store: ProgressStore; mats: Materials; quality: Quality }) {
  const sheets = useRef<Array<THREE.Mesh | null>>([]);
  const barges = useRef<THREE.Group>(null);
  const cladding = useRef<THREE.Mesh>(null);
  const ridgeCap = useRef<THREE.Mesh>(null);
  const flue = useRef<THREE.Mesh>(null);
  const shape = useMemo(() => gableShape(0.05), []);
  const flueGeo = useMemo(() => new THREE.CylinderGeometry(0.1, 0.1, 1.6, 16).translate(0, 0.8, 0), []);

  const eaves = useMemo(
    () => SIDES.map((side) => ({
      side,
      x: side.sign * HALF_W - side.dir[0] * OVERHANG + side.normal[0] * SHEET_OFFSET,
      y: BASE_Y - side.dir[1] * OVERHANG + side.normal[1] * SHEET_OFFSET,
    })),
    [],
  );

  useFrame(() => {
    const t = stageT(store.get(), 'finish');
    eaves.forEach((e, i) => {
      const m = sheets.current[i];
      if (!m) return;
      const s = easeOut(sub(t, i * 0.12, 0.55 + i * 0.12));
      const len = SHEET_L * Math.max(0.0001, s);
      m.scale.set(1, Math.max(0.0001, s), 1);
      m.position.set(e.x + e.side.dir[0] * (len / 2), e.y + e.side.dir[1] * (len / 2), 0);
      m.visible = s > 0.001;
    });
    if (cladding.current) {
      const s = easeOut(sub(t, 0.1, 0.6));
      cladding.current.scale.set(1, Math.max(0.0001, s), 1);
      cladding.current.visible = s > 0.001;
    }
    if (barges.current) {
      const s = easeOut(sub(t, 0.55, 0.85));
      barges.current.visible = s > 0.001;
      barges.current.children.forEach((c) => c.scale.set(1, Math.max(0.0001, s), 1));
    }
    if (ridgeCap.current) {
      const s = easeOut(sub(t, 0.75, 1));
      ridgeCap.current.scale.set(1, 1, Math.max(0.0001, s));
      ridgeCap.current.visible = s > 0.001;
    }
    if (flue.current) {
      const s = easeOut(sub(t, 0.8, 1));
      flue.current.scale.set(1, Math.max(0.0001, s), 1);
      flue.current.visible = s > 0.001;
    }
  });

  const shadows = quality === 'high';
  const flueX = 1.25;
  const flueRoofY = BASE_Y + HEIGHT * (1 - flueX / HALF_W) + 0.5;
  return (
    <group>
      {eaves.map((e, i) => (
        <mesh key={i} ref={(el) => { sheets.current[i] = el; }} rotation={[0, 0, e.side.rot]} material={mats.roof} castShadow={shadows} receiveShadow={shadows}>
          <boxGeometry args={[0.06, SHEET_L, DEPTH + OVERHANG * 2]} />
        </mesh>
      ))}
      <mesh ref={cladding} position={[0, BASE_Y, -DEPTH / 2 - 0.12]} material={mats.cladding} castShadow={shadows}>
        <extrudeGeometry args={[shape, { depth: 0.1, bevelEnabled: false }]} />
      </mesh>
      <group ref={barges}>
        {[DEPTH / 2 + OVERHANG, -DEPTH / 2 - OVERHANG].flatMap((z) =>
          eaves.map((e, i) => {
            const mid = SHEET_L / 2;
            return (
              <mesh key={`${z}-${i}`} position={[e.x + e.side.dir[0] * mid - e.side.normal[0] * 0.12, e.y + e.side.dir[1] * mid - e.side.normal[1] * 0.12, z]}
                rotation={[0, 0, e.side.rot]} material={mats.timber} castShadow={shadows}>
                <boxGeometry args={[0.3, SHEET_L, 0.06]} />
              </mesh>
            );
          }),
        )}
      </group>
      <mesh ref={ridgeCap} position={[0, RIDGE_Y + SHEET_OFFSET + 0.1, 0]} rotation={[0, 0, Math.PI / 4]} material={mats.frameDark} castShadow={shadows}>
        <boxGeometry args={[0.26, 0.26, DEPTH + OVERHANG * 2 + 0.02]} />
      </mesh>
      <mesh ref={flue} position={[flueX, flueRoofY, -2]} geometry={flueGeo} material={mats.frameDark} castShadow={shadows} />
    </group>
  );
}
