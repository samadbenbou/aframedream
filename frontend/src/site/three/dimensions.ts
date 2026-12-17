/** Architectural dimensions in metres. 60° A-frame: base width 7.4 m, ridge ≈ 6.4 m, depth 8 m. */
export const SLAB_H = 0.42;
export const BASE_Y = SLAB_H; // top of the concrete slab
export const HALF_W = 3.7;
export const PITCH = Math.PI / 3; // 60°
export const HEIGHT = HALF_W * Math.tan(PITCH); // ≈ 6.41
export const DEPTH = 8;
export const RAFTER_L = Math.hypot(HALF_W, HEIGHT); // 7.4 (equilateral)
export const TILT = Math.PI / 6; // rotation of the roof planes from vertical
export const RIDGE_Y = BASE_Y + HEIGHT;

/** Unit vectors in the XY plane for each roof side: up-slope direction and outward normal. */
export const SIDES = [
  { sign: 1, dir: [-Math.sin(TILT), Math.cos(TILT)] as const, normal: [Math.cos(TILT), Math.sin(TILT)] as const, rot: TILT },
  { sign: -1, dir: [Math.sin(TILT), Math.cos(TILT)] as const, normal: [-Math.cos(TILT), Math.sin(TILT)] as const, rot: -TILT },
] as const;

export type Quality = 'high' | 'low';
