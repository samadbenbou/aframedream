import { Link } from 'react-router';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePath } from '../context';

export interface Crumb { label: string; to?: string }

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const { t } = useTranslation('site');
  const path = usePath();
  const all: Crumb[] = [{ label: t('nav.home'), to: path('home') }, ...items];
  return (
    <nav aria-label={t('common.breadcrumb')} className="text-[12px] text-taupe">
      <ol className="flex flex-wrap items-center gap-1.5">
        {all.map((c, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="flip-rtl h-3 w-3 text-sage" aria-hidden="true" />}
            {c.to && i < all.length - 1 ? (
              <Link to={c.to} className="hover:text-charcoal">{c.label}</Link>
            ) : (
              <span aria-current={i === all.length - 1 ? 'page' : undefined} className="text-charcoal-soft">{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
