import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { ProgressStore } from './progress';

/**
 * Scroll-driven camera path: a Catmull-Rom spline through architectural viewpoints, orbiting the site while it is
 * built, ending on a 3/4 "hero" view. Framing adapts to the viewport aspect ratio and the reading direction
 * (the house sits on the side opposite to the hero copy).
 */
const KEYS: Array<{ p: number; pos: [number, number, number]; look: [number, number, number] }> = [
  { p: 0.0, pos: [21, 13, 27], look: [0, 2.2, 0] },
  { p: 0.14, pos: [18, 10, 23], look: [0, 2.2, 0] },
  { p: 0.3, pos: [-11, 10, 22], look: [0, 3, 0] },
  { p: 0.48, pos: [-22, 8, 8], look: [0, 3.2, 0] },
  { p: 0.64, pos: [-14, 6.2, 20], look: [0, 3, 0.5] },
  { p: 0.8, pos: [8, 6.4, 24], look: [0.5, 3, 1] },
  { p: 1.0, pos: [18.5, 5.2, 28], look: [-1, 3.1, 2.2] },
];

export function CameraRig({ store, dir }: { store: ProgressStore; dir: 'ltr' | 'rtl' }) {
  const { camera, size } = useThree();
  const curve = useMemo(() => new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k.pos)), false, 'centripetal'), []);
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpLook = useMemo(() => new THREE.Vector3(), []);
  const a = useMemo(() => new THREE.Vector3(), []);
  const b = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const p = store.get();
    let i = 0;
    while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
    const k0 = KEYS[i];
    const k1 = KEYS[i + 1];
    const u = THREE.MathUtils.clamp((p - k0.p) / (k1.p - k0.p), 0, 1);
    const smooth = u * u * (3 - 2 * u);
    curve.getPoint((i + smooth) / (KEYS.length - 1), tmpPos);
    tmpLook.copy(a.set(...k0.look)).lerp(b.set(...k1.look), smooth);

    // Responsive framing: pull back on narrow / portrait screens.
    const aspect = size.width / Math.max(1, size.height);
    const factor = aspect < 0.75 ? 1.55 : aspect < 1.05 ? 1.35 : aspect < 1.45 ? 1.12 : 1;
    tmpPos.sub(tmpLook).multiplyScalar(factor).add(tmpLook);
    camera.position.copy(tmpPos);
    camera.lookAt(tmpLook);

    const cam = camera as THREE.PerspectiveCamera;
    const w = size.width;
    const h = size.height;
    if (aspect >= 1.2) {
      // Desktop: shift the projection so the house sits opposite the hero copy.
      const shift = w * 0.2 * (dir === 'rtl' ? 1 : -1);
      cam.setViewOffset(w, h, shift, 0, w, h);
    } else {
      // Portrait / tablet: copy on top, house lower in the frame.
      cam.setViewOffset(w, h, 0, -h * (aspect < 0.75 ? 0.25 : 0.14), w, h);
    }
    cam.updateProjectionMatrix();
  });

  return null;
}
