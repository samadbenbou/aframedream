import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import { PanoramaViewer } from './PanoramaViewer';
import { SIZES, VIEWS, type ViewKey } from './tour';

/** Walk through the A-frame, outside and inside, in each footprint. */
export function CabinTour({ size, onSize }: { size: number; onSize: (size: number) => void }) {
  const { t } = useTranslation('site');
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
      <div role="group" aria-label={t('investment.tour.sizeLabel')} className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SIZES.map((s) => (
          <button key={s} type="button" aria-pressed={s === size} onClick={() => onSize(s)}
            className={clsx('rounded-2xl border px-4 py-4 sm:px-5 text-start transition-colors', s === size ? 'border-glow bg-glow text-ink' : 'border-white/12 bg-white/[0.06] text-mist hover:bg-white/14')}>
            <span dir="ltr" className="block text-xl font-medium">{s} × {s} m</span>
            <span className={clsx('text-sm sm:text-[15px]', s === size ? 'text-ink/80' : 'text-mist-dim')}>{t('investment.tour.footprint', { area: s * s })}</span>
          </button>
        ))}
      </div>
      <PanoramaViewer size={size} view={view} onView={setView}>
        <div ref={tabs} role="group" aria-label={t('investment.tour.viewLabel')} className="glass-blur relative m-3 flex gap-1 overflow-x-auto rounded-full p-1.5 [scrollbar-width:none] sm:m-4">
          {VIEWS.map((v) => (
            <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)}
              className={clsx('min-h-11 flex-1 rounded-full px-4 text-[15px] font-medium whitespace-nowrap transition-colors', v === view ? 'bg-glow text-ink' : 'text-mist hover:bg-white/14')}>
              {t(`investment.tour.views.${v}`)}
            </button>
          ))}
        </div>
      </PanoramaViewer>
      <p className="mt-4 max-w-4xl text-[15px] leading-relaxed text-mist-dim">{t('investment.tour.note')}</p>
    </div>
  );
}
