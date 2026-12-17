import * as THREE from 'three';
import { HALF_W, HEIGHT } from '../dimensions';

/** Gable triangle (origin at the centre of the base line), optionally inset. */
export function gableShape(inset = 0): THREE.Shape {
  const hw = HALF_W - inset * 1.732;
  const h = HEIGHT - inset * 2;
  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.lineTo(hw, 0);
  s.lineTo(0, h);
  s.closePath();
  return s;
}

/** Height of the gable at horizontal offset x (for clipping mullions). */
export const gableHeightAt = (x: number, inset = 0) => Math.max(0, (HEIGHT - inset * 2) * (1 - Math.abs(x) / (HALF_W - inset * 1.732)));
