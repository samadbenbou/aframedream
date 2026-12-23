import { useEffect, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSite } from '../context';

/** Calendly pages can be embedded; any other booking URL is opened in a new tab. */
function calendlyEmbed(url: string, locale: string): string | null {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.hostname !== 'calendly.com') return null;
    u.searchParams.set('embed_domain', window.location.hostname);
    u.searchParams.set('embed_type', 'Inline');
    // Calendly has no Arabic interface: it then follows the visitor's browser language.
    if (locale !== 'ar') u.searchParams.set('locale', locale);
    return u.toString();
  } catch {
    return null;
  }
}

/** The owner's online calendar (Settings → Contact → booking URL), embedded in the page. */
export function BookingCalendar({ url }: { url: string }) {
  const { t } = useTranslation('site');
  const { locale } = useSite();
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(700);
  const src = calendlyEmbed(url, locale);

  // Calendly announces the height of its content, so the calendar never scrolls inside the page.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== 'https://calendly.com' || e.source !== frame.current?.contentWindow) return;
      if (e.data?.event !== 'calendly.page_height') return;
      const h = parseInt(e.data.payload?.height, 10);
      if (h > 0) setHeight(Math.max(500, h));
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <div>
      {src && (
        <iframe ref={frame} src={src} title={t('investment.booking.frameTitle')} loading="lazy" style={{ height }}
          className="w-full rounded-3xl border border-white/12 bg-white" />
      )}
      <p className="mt-4 flex flex-wrap items-center gap-x-2 text-[15px] text-mist-dim">
        {src && <span>{t('investment.booking.notShowing')}</span>}
        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-mist-dim underline decoration-white/40 underline-offset-4 hover:text-mist">
          {t('contact.bookingOpen')}<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </p>
    </div>
  );
}
