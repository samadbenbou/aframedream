import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Bell, CalendarClock, FileText, X } from 'lucide-react';
import type { SiteNotice } from '@/lib/types';
import { usePath, useSite } from '../context';

const DISMISSED = 'afd.notice';
const SEEN = 'afd.notice.seen';
const OPEN_FOR = 8000;
const ICONS = { guide: FileText, meeting: CalendarClock } as const;

const stored = (s: () => Storage, key: string) => { try { return s().getItem(key); } catch { return null; } };
const store = (s: () => Storage, key: string, value: string) => { try { s().setItem(key, value); } catch { /* shown again next time */ } };

/**
 * Announcement above the menu, in the manner of a phone's Dynamic Island: a small black pill that opens by itself once
 * per visit, then closes to its title. Closed by the visitor, it stays away until the text changes in the dashboard.
 */
export function Notice({ notice }: { notice: SiteNotice }) {
  const id = `${notice.target}|${notice.title}`;
  const [dismissed, setDismissed] = useState(() => stored(() => localStorage, DISMISSED) === id);
  if (dismissed) return null;
  return <Island key={id} id={id} notice={notice} onDismiss={() => { store(() => localStorage, DISMISSED, id); setDismissed(true); }} />;
}

function Island({ id, notice, onDismiss }: { id: string; notice: SiteNotice; onDismiss: () => void }) {
  const { t } = useTranslation('site');
  const { openGuide, openMeeting } = useSite();
  const path = usePath();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const [seen] = useState(() => stored(() => sessionStorage, SEEN) === id);
  const [state, setState] = useState<'dot' | 'open' | 'small'>(seen ? 'small' : 'dot');
  const timer = useRef<number | undefined>(undefined);
  const Icon = ICONS[notice.target as keyof typeof ICONS] ?? Bell;

  const closeSoon = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setState('small'), OPEN_FOR); };
  const keepOpen = () => window.clearTimeout(timer.current);
  useEffect(() => {
    if (seen) return;
    const start = window.setTimeout(() => { store(() => sessionStorage, SEEN, id); setState('open'); closeSoon(); }, 1200);
    return () => { window.clearTimeout(start); window.clearTimeout(timer.current); };
  }, [id, seen]);

  const act = () => {
    setState('small');
    if (notice.target === 'guide') openGuide();
    else if (notice.target === 'meeting') openMeeting();
    else navigate(path(notice.target));
  };
  const open = state === 'open';
  // The closed pill is exactly as wide as its title.
  const small = useRef<HTMLDivElement>(null);
  const [smallWidth, setSmallWidth] = useState(220);
  useLayoutEffect(() => { if (state === 'small' && small.current) setSmallWidth(small.current.offsetWidth); }, [state, notice.title]);
  const size = { dot: { width: 96, height: 32 }, small: { width: smallWidth, height: 36 }, open: { width: 'min(100%, 30rem)', height: 'auto' } }[state];
  const fade = { initial: { opacity: 0, filter: 'blur(4px)' }, animate: { opacity: 1, filter: 'blur(0px)' }, transition: { duration: reduce ? 0 : 0.25, delay: reduce ? 0 : 0.12 } };

  return (
    <motion.section aria-label={t('notice.label')} initial={reduce || seen ? false : { width: 40, height: 0, opacity: 0 }} animate={{ ...size, opacity: 1 }}
      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 24 }}
      onPointerEnter={open ? keepOpen : undefined} onPointerLeave={open ? closeSoon : undefined} onFocus={open ? keepOpen : undefined} onBlur={open ? closeSoon : undefined}
      className="mx-auto mb-2 flex max-w-full justify-center overflow-hidden rounded-[1.75rem] bg-black text-mist shadow-xl ring-1 ring-white/12">
      <AnimatePresence mode="popLayout" initial={false}>
        {open && (
          <motion.div key="open" {...fade} exit={{ opacity: 0 }} className="flex w-full items-center gap-2.5 p-2.5 sm:gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/12 sm:h-11 sm:w-11 text-glow"><Icon className="h-5 w-5" aria-hidden="true" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium leading-snug sm:text-[15px]">{notice.title}</span>
              {notice.text && <span className="mt-0.5 block text-[13px] leading-snug text-mist/75 line-clamp-2">{notice.text}</span>}
            </span>
            <button type="button" onClick={act} className="btn-primary min-h-10 shrink-0 px-3.5 py-1.5 text-[13px] sm:px-4 sm:text-[14px]">{notice.button || t('notice.see')}</button>
            <button type="button" onClick={onDismiss} aria-label={t('common.close')} className="-ms-1.5 flex h-9 w-7 shrink-0 items-center justify-center text-mist/70 hover:text-mist"><X className="h-4 w-4" aria-hidden="true" /></button>
          </motion.div>
        )}
        {state === 'small' && (
          <motion.div key="small" ref={small} {...fade} exit={{ opacity: 0 }} className="flex h-9 w-max shrink-0 max-w-[calc(100vw-1.5rem)] items-center">
            <button type="button" onClick={act} className="flex h-full min-w-0 items-center gap-2 ps-4 pe-1 text-[13px] font-medium hover:text-glow">
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true"><span className="absolute inset-0 rounded-full bg-glow motion-safe:animate-ping" /><span className="relative h-2 w-2 rounded-full bg-glow" /></span>
              <span className="truncate">{notice.title}</span>
              <ArrowUpRight className="flip-rtl h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
            <button type="button" onClick={onDismiss} aria-label={t('common.close')} className="flex h-full w-9 shrink-0 items-center justify-center text-mist/60 hover:text-mist"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
