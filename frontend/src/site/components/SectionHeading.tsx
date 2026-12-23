import clsx from 'clsx';
import type { ReactNode } from 'react';
import { Reveal } from './Reveal';

export function SectionHeading({ eyebrow, title, subtitle, className, action }: {
  eyebrow?: string | null; title?: string | null; subtitle?: string | null; className?: string; action?: ReactNode;
}) {
  return (
    <Reveal className={clsx('mb-10 flex flex-col gap-6 md:mb-14 md:flex-row md:items-end md:justify-between', className)}>
      <div className="max-w-3xl">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        {title && <h2 className="text-3xl leading-[1.12] font-medium tracking-tight text-balance text-mist sm:text-4xl lg:text-5xl rtl:leading-[1.35]">{title}</h2>}
        {subtitle && <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-mist-dim">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </Reveal>
  );
}
