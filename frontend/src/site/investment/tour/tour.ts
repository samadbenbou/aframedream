import data from './tour.json';
import { direction } from './panorama';

export const VIEWS = ['garden', 'pool', 'living', 'kitchen', 'mezzanine'] as const;
export type ViewKey = (typeof VIEWS)[number];
export const EXTERIOR: readonly ViewKey[] = ['garden', 'pool'];

interface Viewpoint { at: number[]; links: string[] }
interface Cabin { size: number; views: Record<ViewKey, Viewpoint> }

/** Written by tools/cabin-tour/render.py together with the images in public/media/tour. */
export const CABINS = data as Cabin[];
export const SIZES = CABINS.map((c) => c.size);
export const DEFAULT_SIZE = 8;

const cabin = (size: number) => CABINS.find((c) => c.size === size) ?? CABINS[0];

export const panoramaUrl = (size: number, view: ViewKey, large: boolean) => `/media/tour/${size}-${view}${large ? '' : '-2k'}.webp`;

/** Where the visitor looks when arriving at a viewpoint. */
export function firstLook(size: number, view: ViewKey): { yaw: number; pitch: number } {
  const { at } = cabin(size).views[view];
  if (EXTERIOR.includes(view)) return direction(at, [0, 0.33 * size, 0.2 * size]);
  if (view === 'living') return { yaw: 0.05, pitch: 0.04 };
  if (view === 'kitchen') return { yaw: size < 10 ? -0.8 : 0.8, pitch: -0.12 };
  return { yaw: 0, pitch: -0.12 };
}

/** The viewpoints that can be walked to from here, and in which direction they are. */
export function neighbours(size: number, view: ViewKey) {
  const { views } = cabin(size);
  return views[view].links.map((k) => {
    const key = k as ViewKey;
    const [x, y, z] = views[key].at;
    return { key, ...direction(views[view].at, [x, y - 0.7, z]) };
  });
}
