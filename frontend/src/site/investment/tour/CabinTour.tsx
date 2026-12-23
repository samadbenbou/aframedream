import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import { PanoramaViewer } from './PanoramaViewer';
import { SIZES, VIEWS, type ViewKey } from './tour';

/** Walk through the A-frame, outside and inside, in each footprint. */
export function CabinTour() {
  const { t } = useTranslation('site');
  const [size, setSize] = useState(8);
  const [view, setView] = useState<ViewKey>('garden');
  const tabs = useRef<HTMLDivElement>(null);
  // On a phone the row of viewpoints is wider than the screen: keep the current one in sight.
  useEffect(() => {
    const row = tabs.current!;
    const tab = row.querySelector<HTMLElement>('[aria-pressed="true"]')!;
    row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
  }, [view]);
  return (
    <div>
      <div role="group" aria-label={t('investment.tour.sizeLabel')} className="mb-4 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
        {SIZES.map((s) => (
          <button key={s} type="button" aria-pressed={s === size} onClick={() => setSize(s)}
            className={clsx('px-4 py-4 text-start transition-colors', s === size ? 'bg-charcoal text-ivory' : 'bg-ivory text-charcoal hover:bg-sand-light')}>
            <span dir="ltr" className="block text-lg font-semibold">{s} × {s} m</span>
            <span className={clsx('text-[12px]', s === size ? 'text-ivory/70' : 'text-charcoal-soft')}>{t('investment.tour.footprint', { area: s * s })}</span>
          </button>
        ))}
      </div>
      <PanoramaViewer size={size} view={view} onView={setView}>
        <div ref={tabs} role="group" aria-label={t('investment.tour.viewLabel')} className="relative flex overflow-x-auto bg-charcoal/75 backdrop-blur-sm">
          {VIEWS.map((v) => (
            <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)}
              className={clsx('min-h-12 flex-1 whitespace-nowrap px-4 text-[13px] font-medium transition-colors focus-visible:-outline-offset-4 focus-visible:outline-ivory', v === view ? 'bg-ivory text-charcoal' : 'text-ivory hover:bg-ivory/15')}>
              {t(`investment.tour.views.${v}`)}
            </button>
          ))}
        </div>
      </PanoramaViewer>
      <p className="mt-4 max-w-4xl text-[12px] leading-relaxed text-charcoal-soft">{t('investment.tour.note')}</p>
    </div>
  );
}
