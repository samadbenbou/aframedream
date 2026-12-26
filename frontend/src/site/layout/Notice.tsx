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
 * Announcement above the menu, in the manner of a phone's Dynamic Island: a thin black pill, always one line, that opens
 * by itself once per visit, then closes to its title. Closed by the visitor, it stays away until the text changes in the dashboard.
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
  // The pill is exactly as wide as what it holds.
  const small = useRef<HTMLDivElement>(null);
  const opened = useRef<HTMLDivElement>(null);
  const [smallWidth, setSmallWidth] = useState(200);
  const [openWidth, setOpenWidth] = useState(300);
  useLayoutEffect(() => {
    if (state === 'small' && small.current) setSmallWidth(small.current.offsetWidth);
    if (state === 'open' && opened.current) setOpenWidth(opened.current.offsetWidth);
  }, [state, notice]);
  const size = { dot: { width: 72, height: 30 }, small: { width: smallWidth, height: 30 }, open: { width: openWidth, height: 36 } }[state];
  const fade = { initial: { opacity: 0, filter: 'blur(4px)' }, animate: { opacity: 1, filter: 'blur(0px)' }, transition: { duration: reduce ? 0 : 0.25, delay: reduce ? 0 : 0.12 } };

  return (
    <motion.section aria-label={t('notice.label')} initial={reduce || seen ? false : { width: 40, height: 0, opacity: 0 }} animate={{ ...size, opacity: 1 }}
      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 24 }}
      onPointerEnter={open ? keepOpen : undefined} onPointerLeave={open ? closeSoon : undefined} onFocus={open ? keepOpen : undefined} onBlur={open ? closeSoon : undefined}
      className="mx-auto mb-2 flex max-w-full justify-center overflow-hidden rounded-full bg-black text-mist shadow-xl ring-1 ring-white/12">
      <AnimatePresence mode="popLayout" initial={false}>
        {open && (
          <motion.div key="open" ref={opened} {...fade} exit={{ opacity: 0 }} className="flex h-9 w-max max-w-[calc(100vw-1.5rem)] shrink-0 items-center gap-2 ps-3.5 pe-0.5 text-[13px]">
            <Icon className="h-4 w-4 shrink-0 text-glow" aria-hidden="true" />
            <span className="min-w-0 truncate font-medium">{notice.title}</span>
            {notice.text && <span className="hidden min-w-0 max-w-[24rem] truncate text-mist/75 md:block">{notice.text}</span>}
            <button type="button" onClick={act} className="ms-1 h-[26px] shrink-0 rounded-full bg-glow px-3 text-[12.5px] font-medium text-ink transition-colors hover:bg-white">{notice.button || t('notice.see')}</button>
            <button type="button" onClick={onDismiss} aria-label={t('common.close')} className="flex h-9 w-8 shrink-0 items-center justify-center text-mist/70 hover:text-mist"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>
          </motion.div>
        )}
        {state === 'small' && (
          <motion.div key="small" ref={small} {...fade} exit={{ opacity: 0 }} className="flex h-[30px] w-max shrink-0 max-w-[calc(100vw-1.5rem)] items-center">
            <button type="button" onClick={act} className="flex h-full min-w-0 items-center gap-2 ps-3.5 pe-1 text-[12.5px] font-medium hover:text-glow">
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true"><span className="absolute inset-0 rounded-full bg-glow motion-safe:animate-ping" /><span className="relative h-2 w-2 rounded-full bg-glow" /></span>
              <span className="truncate">{notice.title}</span>
              <ArrowUpRight className="flip-rtl h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
            <button type="button" onClick={onDismiss} aria-label={t('common.close')} className="flex h-full w-8 shrink-0 items-center justify-center text-mist/60 hover:text-mist"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
