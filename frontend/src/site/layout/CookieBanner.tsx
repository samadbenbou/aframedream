import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Cookie } from 'lucide-react';
import { usePath } from '../context';
import { chooseCookies, useAskingCookies } from '../cookies';

/** Cookie choice. Refusing takes one tap, like accepting, and the site works the same either way. */
export function CookieBanner() {
  const { t } = useTranslation('site');
  const path = usePath();
  const asking = useAskingCookies();
  const ref = useRef<HTMLElement>(null);

  // The floating buttons read this height and move above the banner on small screens.
  useEffect(() => {
    const el = ref.current;
    if (!asking || !el) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => root.style.setProperty('--cookie-banner', `${el.offsetHeight + 12}px`));
    observer.observe(el);
    return () => { observer.disconnect(); root.style.removeProperty('--cookie-banner'); };
  }, [asking]);

  if (!asking) return null;
  return (
    <section ref={ref} aria-labelledby="cookies-title"
      className="fixed inset-x-3 bottom-3 z-[46] mx-auto max-w-[560px] rounded-3xl border border-white/18 bg-ink-2/90 p-5 text-mist shadow-2xl backdrop-blur-2xl print:hidden">
      <h2 id="cookies-title" className="flex items-center gap-2 text-base font-medium"><Cookie className="h-4 w-4 text-glow" aria-hidden="true" />{t('cookies.title')}</h2>
      <p className="mt-2 text-[14px] leading-relaxed text-mist/90">
        {t('cookies.body')}{' '}
        <Link to={path('privacy')} className="underline decoration-white/40 underline-offset-4 hover:text-glow">{t('footer.privacy')}</Link>
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => chooseCookies('necessary')} className="btn-outline min-h-11 px-3 py-2 text-[15px]">{t('cookies.necessary')}</button>
        <button type="button" onClick={() => chooseCookies('all')} className="btn-primary min-h-11 px-3 py-2 text-[15px]">{t('cookies.all')}</button>
      </div>
    </section>
  );
}
