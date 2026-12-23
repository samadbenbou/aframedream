import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ProgressStore } from '../progress';
import { stageT, sub } from '../stages';
import { BASE_Y, DEPTH, HALF_W, RIDGE_Y } from '../dimensions';

/**
 * "Design" state shown before construction starts: a dashed architectural outline of the future A-frame
 * standing on the site. It fades out as the real timber frame rises.
 */
export function Blueprint({ store }: { store: ProgressStore }) {
  const ref = useRef<THREE.LineSegments>(null);
  const { geometry, material } = useMemo(() => {
    const z = DEPTH / 2;
    const v: number[] = [];
    const seg = (a: number[], b: number[]) => v.push(...a, ...b);
    for (const zz of [z, -z]) {
      seg([-HALF_W, BASE_Y, zz], [0, RIDGE_Y, zz]);
      seg([0, RIDGE_Y, zz], [HALF_W, BASE_Y, zz]);
      seg([-HALF_W, BASE_Y, zz], [HALF_W, BASE_Y, zz]);
      // mezzanine line + door opening on the gables
      seg([-HALF_W * 0.45, BASE_Y + 3.6, zz], [HALF_W * 0.45, BASE_Y + 3.6, zz]);
    }
    seg([0, RIDGE_Y, -z], [0, RIDGE_Y, z]);
    seg([-HALF_W, BASE_Y, -z], [-HALF_W, BASE_Y, z]);
    seg([HALF_W, BASE_Y, -z], [HALF_W, BASE_Y, z]);
    seg([-0.6, BASE_Y, z], [-0.6, BASE_Y + 2.3, z]);
    seg([0.6, BASE_Y, z], [0.6, BASE_Y + 2.3, z]);
    seg([-0.6, BASE_Y + 2.3, z], [0.6, BASE_Y + 2.3, z]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    const m = new THREE.LineDashedMaterial({ color: '#d9e5df', dashSize: 0.32, gapSize: 0.2, transparent: true, opacity: 0.55, depthWrite: false });
    return { geometry: g, material: m };
  }, []);

  useFrame(() => {
    const line = ref.current;
    if (!line) return;
    const p = store.get();
    const fade = 1 - sub(stageT(p, 'frame'), 0.1, 0.75);
    material.opacity = 0.55 * fade;
    line.visible = fade > 0.01;
  });

  return <lineSegments ref={ref} geometry={geometry} material={material} onUpdate={(l) => l.computeLineDistances()} />;
}
