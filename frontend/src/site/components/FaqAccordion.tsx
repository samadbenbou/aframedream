import { useId, useState } from 'react';
import { Plus } from 'lucide-react';
import clsx from 'clsx';
import type { Faq } from '@/lib/types';
import { Prose } from './Prose';

export function FaqAccordion({ items, defaultOpen = 0 }: { items: Faq[]; defaultOpen?: number | null }) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  const base = useId();
  return (
    <div className="border-t border-white/12">
      {items.map((f, i) => {
        const isOpen = open === i;
        const id = `${base}-${f.id}`;
        return (
          <div key={f.id} className="border-b border-white/12">
            <h3>
              <button
                type="button"
                className="flex w-full items-start justify-between gap-6 py-6 text-start text-[17px] font-medium text-mist transition-colors hover:text-glow sm:text-base"
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                <span>{f.question}</span>
                <Plus className={clsx('mt-0.5 h-4 w-4 shrink-0 text-mist-dim transition-transform duration-300', isOpen && 'rotate-45')} aria-hidden="true" />
              </button>
            </h3>
            <div id={id} role="region" hidden={!isOpen} className="pb-7 pe-10">
              <Prose source={f.answer} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
