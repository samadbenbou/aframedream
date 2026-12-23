import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';

/** Accessible modal dialog: focus trap, Escape to close, scroll lock, restores focus. */
export function Modal({ open, onClose, title, children, size = 'md', labelledBy }: {
  open: boolean; onClose: () => void; title?: string; children: ReactNode; size?: 'md' | 'lg' | 'full'; labelledBy?: string;
}) {
  const { t } = useTranslation('site');
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusFirst = () => {
      const el = ref.current?.querySelector<HTMLElement>('input, select, textarea, button:not([data-close]), a[href]');
      (el ?? ref.current)?.focus();
    };
    const raf = requestAnimationFrame(focusFirst);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && ref.current) {
        const nodes = Array.from(ref.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select, textarea, [tabindex]:not([tabindex="-1"])'))
          .filter((n) => n.offsetParent !== null);
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      previous?.focus?.();
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.25 }}
        >
          <div className="absolute inset-0 bg-ink/75" onClick={onClose} aria-hidden="true" />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={labelledBy ? undefined : title}
            aria-labelledby={labelledBy}
            tabIndex={-1}
            className={clsx(
              'relative isolate z-10 flex w-full flex-col overflow-hidden rounded-t-[2rem] bg-ink-2 text-mist shadow-2xl outline-none sm:rounded-[2rem]',
              size === 'md' && 'sm:max-w-xl', size === 'lg' && 'sm:max-w-3xl', size === 'full' ? 'h-full sm:max-w-6xl' : 'max-h-[92svh] border border-white/18',
            )}
            initial={{ y: reduce ? 0 : 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: reduce ? 0 : 16, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <button
              type="button"
              data-close
              onClick={onClose}
              className="absolute end-3 top-3 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full text-mist transition-colors hover:bg-white/15"
              aria-label={t('common.close')}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            {size !== 'full' && (
              <>
                <img src="/media/site/unsplash-a-frame-cabin-forest.webp" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
                <div className="absolute inset-0 -z-10 bg-ink/65" aria-hidden="true" />
              </>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
