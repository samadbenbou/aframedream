import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import { CornerDownLeft, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '../core/auth';
import { useT } from '../core/i18n';
import { NAV } from '../core/nav';
import { useDebounced } from '../core/utils';
import { Spinner } from './ui';

interface Hit { id: number | string; title: string; subtitle?: string | null; url: string }
type SearchResult = Record<string, Hit[]>;

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT();
  const { can } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const debounced = useDebounced(q.trim(), 250);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
      requestAnimationFrame(() => input.current?.focus());
    }
  }, [open]);

  const search = useQuery({
    queryKey: ['admin', 'search', debounced],
    enabled: open && debounced.length >= 2,
    queryFn: () => api.get<{ data: SearchResult }>('admin/search', { q: debounced }).then((r) => r.data),
  });

  const navHits: Hit[] = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return NAV.flatMap((g) => g.items)
      .filter((i) => !i.ability || can(i.ability))
      .map((i) => ({ id: `nav-${i.key}`, title: t(`nav.${i.key}`), url: i.to }))
      .filter((h) => !needle || h.title.toLowerCase().includes(needle));
  }, [q, can, t]);

  const groups: Array<{ key: string; hits: Hit[] }> = [
    ...(search.data ? Object.entries(search.data).filter(([, hits]) => hits?.length).map(([key, hits]) => ({ key, hits })) : []),
    { key: 'navigation', hits: navHits.slice(0, q ? 8 : 12) },
  ];
  const flat = groups.flatMap((g) => g.hits);

  const go = (h: Hit) => {
    onClose();
    // Backend search may return legacy /admin/cms/* paths; CMS screens live under /admin/content/*.
    navigate(h.url.replace(/^\/admin\/cms\//, '/admin/content/'));
  };

  if (!open) return null;
  let idx = -1;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-start justify-center p-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label={t('search.title')}>
      <div className="absolute inset-0 bg-charcoal/45" onClick={onClose} />
      <div className="relative w-full max-w-xl overflow-hidden rounded-xl border border-line bg-white shadow-2xl dark:border-night-3 dark:bg-night-2">
        <div className="flex items-center gap-3 border-b border-line px-4 dark:border-night-3">
          <Search className="h-4 w-4 text-taupe" />
          <input
            ref={input} value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(flat.length - 1, a + 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
              if (e.key === 'Enter' && flat[active]) go(flat[active]);
            }}
            placeholder={t('search.placeholder_long')} aria-label={t('search.placeholder')}
            className="h-14 flex-1 bg-transparent text-[14.5px] text-charcoal outline-none placeholder:text-taupe-light dark:text-ivory"
          />
          {search.isFetching && <Spinner className="h-4 w-4" />}
        </div>
        <div className="max-h-[55vh] overflow-y-auto py-2" role="listbox">
          {debounced.length >= 2 && !search.isFetching && search.data && Object.values(search.data).every((h) => !h?.length) && (
            <p className="px-4 py-3 text-[13px] text-taupe">{t('search.no_results', { q: debounced })}</p>
          )}
          {groups.map((g) => g.hits.length > 0 && (
            <div key={g.key} className="mb-1">
              <p className="px-4 pb-1 pt-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-taupe-light">{t(`search.groups.${g.key}`, { defaultValue: g.key })}</p>
              {g.hits.map((h) => {
                idx += 1;
                const i = idx;
                return (
                  <button key={`${g.key}-${h.id}`} type="button" role="option" aria-selected={i === active} onMouseEnter={() => setActive(i)} onClick={() => go(h)}
                    className={clsx('flex w-full items-center gap-3 px-4 py-2 text-start', i === active ? 'bg-sand-light/70 dark:bg-night-3' : '')}>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] text-charcoal dark:text-ivory">{h.title}</span>
                      {h.subtitle && <span className="block truncate text-[12px] text-taupe dark:text-ivory/55">{h.subtitle}</span>}
                    </span>
                    {i === active && <CornerDownLeft className="flip-rtl h-3.5 w-3.5 text-taupe" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="flex gap-4 border-t border-line px-4 py-2 text-[11px] text-taupe-light dark:border-night-3">
          <span>↑↓ {t('search.navigate')}</span><span>↵ {t('search.open')}</span><span>Esc {t('common.close')}</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
