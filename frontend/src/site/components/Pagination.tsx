import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';

export function Pagination({ page, last, onChange }: { page: number; last: number; onChange: (p: number) => void }) {
  const { t } = useTranslation('site');
  if (last <= 1) return null;
  const pages = Array.from({ length: last }, (_, i) => i + 1).filter((p) => p === 1 || p === last || Math.abs(p - page) <= 1);
  return (
    <nav className="mt-14 flex items-center justify-center gap-2" aria-label={t('common.pagination')}>
      <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)} className="inline-flex h-10 w-10 items-center justify-center border border-line disabled:opacity-40" aria-label={t('common.previous')}>
        <ChevronLeft className="flip-rtl h-4 w-4" aria-hidden="true" />
      </button>
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-2">
          {i > 0 && p - pages[i - 1] > 1 && <span className="text-taupe">…</span>}
          <button type="button" onClick={() => onChange(p)} aria-current={p === page ? 'page' : undefined}
            className={clsx('h-10 min-w-10 border px-3 text-[13px]', p === page ? 'border-charcoal bg-charcoal text-ivory' : 'border-line hover:border-charcoal')}>
            {p}
          </button>
        </span>
      ))}
      <button type="button" disabled={page >= last} onClick={() => onChange(page + 1)} className="inline-flex h-10 w-10 items-center justify-center border border-line disabled:opacity-40" aria-label={t('common.next')}>
        <ChevronRight className="flip-rtl h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
