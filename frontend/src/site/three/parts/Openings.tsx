import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { ProgressStore } from '../progress';
import type { Materials } from '../materials';
import { easeOut, stageT, sub } from '../stages';
import { BASE_Y, DEPTH, type Quality } from '../dimensions';
import { gableHeightAt, gableShape } from './shapes';

const INSET = 0.14;
const DOOR_W = 1.05;
const DOOR_H = 2.3;
const TRANSOM_Y = 2.6;

/** Stage 6 — openings: full-height glazed front gable (mullions + transom), entrance door. */
export function Openings({ store, mats, quality }: { store: ProgressStore; mats: Materials; quality: Quality }) {
  const mullions = useRef<THREE.Group>(null);
  const transom = useRef<THREE.Mesh>(null);
  const door = useRef<THREE.Group>(null);
  const glassShape = useMemo(() => gableShape(INSET), []);
  const z = DEPTH / 2 - 0.02;

  const bars = useMemo(() => {
    const xs = [-2.25, -1.12, 0, 1.12, 2.25];
    return xs.map((x) => {
      const top = gableHeightAt(x, INSET);
      const bottom = Math.abs(x) < DOOR_W / 2 ? DOOR_H : 0;
      const h = Math.max(0.01, top - bottom);
      // geometry translated so the bar grows upward from its base
      return { x, bottom, h, geo: new THREE.BoxGeometry(0.07, h, 0.1).translate(0, h / 2, 0) };
    });
  }, []);
  const transomHalf = useMemo(() => {
    const h = gableHeightAt(0, INSET);
    return (1 - TRANSOM_Y / h) * (3.7 - INSET * 1.732);
  }, []);

  useFrame(() => {
    const t = stageT(store.get(), 'openings');
    if (mullions.current) {
      mullions.current.children.forEach((c, i) => {
        const a = (i / bars.length) * 0.35;
        const s = easeOut(sub(t, a, a + 0.25));
        c.scale.set(1, Math.max(0.0001, s), 1);
        c.visible = s > 0.001;
      });
    }
    if (transom.current) {
      const s = easeOut(sub(t, 0.35, 0.55));
      transom.current.scale.set(Math.max(0.0001, s), 1, 1);
      transom.current.visible = s > 0.001;
    }
    const g = easeOut(sub(t, 0.45, 0.85));
    mats.glass.opacity = 0.42 * g;
    mats.glass.visible = g > 0.001;
    if (door.current) {
      const s = easeOut(sub(t, 0.7, 1));
      door.current.position.x = (1 - s) * 1.4;
      door.current.visible = s > 0.001;
      door.current.scale.setScalar(0.85 + 0.15 * s);
    }
  });

  const shadows = quality === 'high';
  return (
    <group position={[0, BASE_Y, z]}>
      <mesh material={mats.glass} renderOrder={2}>
        <shapeGeometry args={[glassShape]} />
      </mesh>
      <group ref={mullions}>
        {bars.map((b) => (
          <mesh key={b.x} position={[b.x, b.bottom, 0.03]} geometry={b.geo} material={mats.frameDark} castShadow={shadows} />
        ))}
      </group>
      <mesh ref={transom} position={[0, TRANSOM_Y, 0.03]} material={mats.frameDark}>
        <boxGeometry args={[transomHalf * 2, 0.07, 0.1]} />
      </mesh>
      <group ref={door}>
        <mesh position={[0, DOOR_H / 2, 0.05]} material={mats.cladding} castShadow={shadows}>
          <boxGeometry args={[DOOR_W, DOOR_H, 0.07]} />
        </mesh>
        <mesh position={[DOOR_W / 2 - 0.16, 1.05, 0.1]} material={mats.frameDark}>
          <boxGeometry args={[0.03, 0.5, 0.04]} />
        </mesh>
      </group>
    </group>
  );
}
