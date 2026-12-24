import { useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { Send } from 'lucide-react';
import { LOCALE_META, type Locale } from '@/lib/locales';
import { useT } from '../core/i18n';
import { date } from '../core/format';
import { Button, Textarea } from './ui';

/* Pieces shared by the staff messages and the support tickets. */

export const sameDay = (a: string, b: string) => new Date(a).toDateString() === new Date(b).toDateString();

export function DayLine({ at, locale }: { at: string; locale: Locale }) {
  return <p className="my-3 text-center text-[11px] text-taupe dark:text-ivory/50">{date(at, locale)}</p>;
}

export function Bubble({ mine, tone = 'normal', author, at, locale, children, action }: {
  mine: boolean; tone?: 'normal' | 'note'; author?: ReactNode; at: string; locale: Locale; children: ReactNode; action?: ReactNode;
}) {
  return (
    <div className={clsx('group flex items-center gap-1.5', mine ? 'justify-end' : 'justify-start')}>
      {mine && action}
      <div className={clsx('min-w-0 max-w-[82%] rounded-2xl px-3.5 py-2 text-[13.5px] leading-relaxed shadow-sm',
        tone === 'note' ? 'border border-dashed border-[#c9a94f] bg-[#fdf6df] text-charcoal dark:bg-[#3a331d] dark:text-ivory'
          : mine ? 'rounded-ee-sm bg-taupe text-ivory dark:bg-sage dark:text-charcoal' : 'rounded-es-sm bg-white text-charcoal dark:bg-night-3 dark:text-ivory')}>
        {author && <p className="mb-0.5 text-[11.5px] font-semibold opacity-80">{author}</p>}
        <div className="whitespace-pre-wrap break-words" dir="auto">{children}</div>
        <p className="mt-1 text-end text-[10.5px] opacity-70">{new Date(at).toLocaleTimeString(LOCALE_META[locale].intl, { hour: '2-digit', minute: '2-digit' })}</p>
      </div>
    </div>
  );
}

/** Text box with a send button. The text comes back when sending fails. */
export function Composer({ onSend, placeholder, label, note, above }: { onSend: (body: string) => Promise<unknown>; placeholder: string; label: string; note?: boolean; above?: ReactNode }) {
  const { t } = useT();
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const text = body.trim();
    if (!text || busy) return;
    setBusy(true);
    setBody('');
    // What was typed meanwhile is kept after the text that failed.
    try { await onSend(text); } catch { setBody((typed) => (typed ? `${text}\n${typed}` : text)); } finally { setBusy(false); }
  };
  return (
    <form className="border-t border-line p-3 dark:border-night-3" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      {above}
      <div className="flex items-end gap-2">
        <Textarea rows={2} value={body} onChange={(e) => setBody(e.target.value)} placeholder={placeholder} dir="auto" maxLength={5000} aria-label={label}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }}
          className={clsx('min-h-[44px] resize-none', note && 'bg-[#fdf6df] dark:bg-[#3a331d]')} />
        <Button type="submit" variant="primary" size="icon" className="h-11 w-11 shrink-0" loading={busy} disabled={!body.trim()} aria-label={t('chat.send')}><Send className="flip-rtl h-4 w-4" /></Button>
      </div>
      <p className="mt-1 hidden text-[11px] text-taupe-light sm:block">{t('chat.enter_hint')}</p>
    </form>
  );
}
