import clsx from 'clsx';
import type { ReactNode } from 'react';
import { Reveal } from './Reveal';

export function SectionHeading({ eyebrow, title, subtitle, align = 'start', className, action, index }: {
  eyebrow?: string | null; title?: string | null; subtitle?: string | null; align?: 'start' | 'center';
  className?: string; action?: ReactNode; index?: string;
}) {
  return (
    <Reveal className={clsx('mb-12 flex flex-col gap-6 md:mb-16', align === 'center' ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between', className)}>
      <div className={clsx('max-w-3xl', align === 'center' && 'mx-auto')}>
        {(eyebrow || index) && (
          <p className="eyebrow mb-5 flex items-center gap-3">
            {index && <span className="text-sage">{index}</span>}
            {index && eyebrow && <span className="h-px w-8 bg-sage" aria-hidden="true" />}
            {eyebrow}
          </p>
        )}
        {title && <h2 className="text-3xl font-semibold leading-[1.15] tracking-tight text-charcoal sm:text-4xl lg:text-[2.75rem]">{title}</h2>}
        {subtitle && <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-charcoal-soft sm:text-base">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </Reveal>
  );
}
