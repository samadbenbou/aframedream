import type { ReactNode } from 'react';
import clsx from 'clsx';

const DEFAULT_PHOTO = '/media/site/unsplash-a-frame-cabin-forest.webp';

/** Rounded panel with a photo behind its content: gives the frosted inputs something to blur. */
export function PhotoPanel({ image = DEFAULT_PHOTO, className, children }: { image?: string; className?: string; children: ReactNode }) {
  return (
    <div className={clsx('relative isolate overflow-hidden rounded-[2rem] border border-white/15', className)}>
      <img src={image} alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-10 h-full w-full object-cover" />
      <div className="absolute inset-0 -z-10 bg-ink/70" aria-hidden="true" />
      {children}
    </div>
  );
}
