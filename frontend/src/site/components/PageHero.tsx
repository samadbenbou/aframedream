import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Reveal } from './Reveal';
import { Img } from './Img';
import type { ArchVariant } from '@/components/ui/ArchPlaceholder';
import { Breadcrumbs, type Crumb } from './Breadcrumbs';

/** Inner-page hero: a full-width photo with the title on it, or a plain header when the page has no photo. */
export function PageHero({ eyebrow, title, subtitle, image, imageAlt, variant = 'cabin', crumbs, children, compact = false }: {
  eyebrow?: string | null; title: string; subtitle?: string | null; image?: string | null; imageAlt?: string | null;
  variant?: ArchVariant; crumbs?: Crumb[]; children?: ReactNode; compact?: boolean;
}) {
  const withImage = image !== undefined;
  return (
    <section className={clsx('relative isolate', withImage ? 'flex min-h-[78svh] items-end pt-40 pb-14 sm:pb-20' : 'pt-32 sm:pt-40', !withImage && (compact ? 'pb-10' : 'pb-14'))}>
      {withImage && (
        <div className="absolute inset-0 -z-10 overflow-hidden rounded-b-[2rem] sm:rounded-b-[3rem]">
          <Img src={image} alt={imageAlt ?? title} variant={variant} eager className="h-full w-full" />
          <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/55 to-ink/35" aria-hidden="true" />
        </div>
      )}
      <div className="container-arch">
        {crumbs && <Breadcrumbs items={crumbs} />}
        <Reveal className="mt-6 max-w-4xl">
          {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
          <h1 className="display text-mist">{title}</h1>
          {subtitle && <p className={clsx('mt-5 max-w-2xl text-lg leading-relaxed', withImage ? 'text-mist' : 'text-mist-dim')}>{subtitle}</p>}
          {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
        </Reveal>
      </div>
    </section>
  );
}
