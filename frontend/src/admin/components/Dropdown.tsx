import { useEffect, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';

/** Accessible click/keyboard dropdown anchored to its trigger. */
export function Dropdown({ trigger, children, align = 'end', width = 'w-56', label }: {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode; children: (close: () => void) => ReactNode;
  align?: 'start' | 'end'; width?: string; label?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <div role="menu" aria-label={label}
          className={clsx('absolute top-full z-50 mt-2 overflow-hidden rounded-lg border border-line bg-white py-1 shadow-xl dark:border-night-3 dark:bg-night-2', width, align === 'end' ? 'end-0' : 'start-0')}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ children, onClick, active, icon, danger }: { children: ReactNode; onClick?: () => void; active?: boolean; icon?: ReactNode; danger?: boolean }) {
  return (
    <button type="button" role="menuitem" onClick={onClick}
      className={clsx('flex w-full items-center gap-2.5 px-3.5 py-2 text-start text-[13px] transition-colors hover:bg-ivory dark:hover:bg-night-3',
        active ? 'font-semibold text-charcoal dark:text-ivory' : 'text-charcoal-soft dark:text-ivory/75', danger && 'text-[#9b3d33] dark:text-[#e59a8f]')}>
      {icon}
      <span className="flex-1">{children}</span>
      {active && <span className="h-1.5 w-1.5 rounded-full bg-taupe dark:bg-sage" />}
    </button>
  );
}
