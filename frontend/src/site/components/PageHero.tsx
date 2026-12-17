import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Reveal } from './Reveal';
import { Img } from './Img';
import type { ArchVariant } from '@/components/ui/ArchPlaceholder';
import { Breadcrumbs, type Crumb } from './Breadcrumbs';

/** Inner-page hero: architectural grid header with optional image panel. */
export function PageHero({ eyebrow, title, subtitle, image, imageAlt, variant = 'cabin', crumbs, children, compact = false }: {
  eyebrow?: string | null; title: string; subtitle?: string | null; image?: string | null; imageAlt?: string | null;
  variant?: ArchVariant; crumbs?: Crumb[]; children?: ReactNode; compact?: boolean;
}) {
  const withImage = image !== undefined;
  return (
    <section className="relative border-b border-line bg-ivory pt-28 sm:pt-32">
      <div className="container-arch">
        {crumbs && <Breadcrumbs items={crumbs} />}
        <div className={clsx('grid gap-10 pb-14 lg:gap-16', withImage ? 'lg:grid-cols-12 lg:items-end' : '', compact ? 'pt-6' : 'pt-10 sm:pb-20')}>
          <Reveal className={clsx(withImage ? 'lg:col-span-6' : 'max-w-4xl')}>
            {eyebrow && <p className="eyebrow mb-6">{eyebrow}</p>}
            <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight text-charcoal sm:text-5xl lg:text-6xl">{title}</h1>
            {subtitle && <p className="mt-6 max-w-2xl text-base leading-relaxed text-charcoal-soft sm:text-lg">{subtitle}</p>}
            {children && <div className="mt-9 flex flex-wrap gap-3">{children}</div>}
          </Reveal>
          {withImage && (
            <Reveal className="lg:col-span-6" delay={0.1}>
              <Img src={image} alt={imageAlt ?? title} variant={variant} eager className="aspect-[4/3] w-full" />
            </Reveal>
          )}
        </div>
      </div>
    </section>
  );
}
