import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Check, Plus } from 'lucide-react';
import { usePath } from '../context';
import { SectionHeading } from '../components/SectionHeading';
import { CabinTour } from '../investment/tour/CabinTour';
import { DEFAULT_SIZE } from '../investment/tour/tour';
import { cabinQuery, OPTIONS, type CabinOption } from './cabin';

/** For someone who wants a cabin on their own land: size, options, then a quote request already filled in. */
export function CabinChooser({ serviceId }: { serviceId: number }) {
  const { t } = useTranslation('site');
  const path = usePath();
  const section = useRef<HTMLElement>(null);
  // The service loads after the page opens, too late for the scroll that follows a link to #cabin.
  useEffect(() => { if (window.location.hash === '#cabin') section.current?.scrollIntoView(); }, []);
  const [size, setSize] = useState(DEFAULT_SIZE);
  const [chosen, setChosen] = useState<CabinOption[]>([]);
  const toggle = (o: CabinOption) => setChosen((c) => (c.includes(o) ? c.filter((x) => x !== o) : [...c, o]));
  const names = OPTIONS.filter((o) => chosen.includes(o)).map((o) => t(`cabin.options.${o}`));
  return (
    <section ref={section} className="scroll-mt-20 py-14 sm:py-20" id="cabin">
      <div className="container-arch">
        <SectionHeading eyebrow={t('cabin.eyebrow')} title={t('cabin.title')} subtitle={t('cabin.subtitle')} />
        <CabinTour size={size} onSize={setSize} />
        <div className="glass mt-8 grid gap-8 p-6 sm:p-9 lg:grid-cols-2 lg:gap-14">
          <div role="group" aria-labelledby="cabin-options">
            <h3 id="cabin-options" className="h4">{t('cabin.optionsTitle')}</h3>
            <p className="mt-1 text-[15px] text-mist-dim">{t('cabin.optionsHelp')}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              {OPTIONS.map((o) => {
                const on = chosen.includes(o);
                const Icon = on ? Check : Plus;
                return (
                  <button key={o} type="button" aria-pressed={on} onClick={() => toggle(o)}
                    className={clsx('inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-base font-medium transition-colors', on ? 'border-glow bg-glow text-ink' : 'border-white/18 bg-white/[0.06] text-mist hover:bg-white/14')}>
                    <Icon className="h-4 w-4" aria-hidden="true" />{t(`cabin.options.${o}`)}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <h3 className="h4">{t('cabin.choice')}</h3>
            <div aria-live="polite">
              <p className="mt-3 text-2xl font-medium text-mist"><span dir="ltr">{size} × {size} m</span></p>
              <p className="mt-1 text-base text-mist-dim">{t('investment.tour.footprint', { area: size * size })} · {names.join(', ') || t('cabin.noOptions')}</p>
            </div>
            <p className="mt-4 text-[15px] text-mist-dim">{t('cabin.price')}</p>
            <Link to={`${path('quote')}?${cabinQuery(serviceId, size, chosen)}`} className="btn-primary mt-6">{t('cabin.cta')}<ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" /></Link>
          </div>
        </div>
        <p className="mt-6 text-base text-mist-dim">
          {t('cabin.invest')} <Link to={path('investment')} className="text-mist underline underline-offset-4 hover:text-glow">{t('cabin.investLink')}</Link>
        </p>
      </div>
    </section>
  );
}
