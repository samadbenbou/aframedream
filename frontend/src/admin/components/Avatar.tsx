import type { ReactNode } from 'react';

export const initialsOf = (name: string) => name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

/** Photo of a person, or their initials. Size and text size come from className. */
export function Avatar({ name, url, className = 'h-9 w-9 text-[12px]', children }: { name: string; url?: string | null; className?: string; children?: ReactNode }) {
  return url
    ? <img src={url} alt="" loading="lazy" className={`shrink-0 rounded-full object-cover ${className}`} />
    : <span className={`flex shrink-0 items-center justify-center rounded-full bg-sand font-semibold text-charcoal dark:bg-night-3 dark:text-ivory/80 ${className}`} aria-hidden>{children ?? initialsOf(name)}</span>;
}
