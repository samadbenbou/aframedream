import { useTranslation } from 'react-i18next';
import { RotateCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { ArchPlaceholder, type ArchVariant } from '@/components/ui/ArchPlaceholder';

export function ErrorState({ onRetry, message }: { onRetry?: () => void; message?: string }) {
  const { t } = useTranslation('site');
  return (
    <div className="border border-line bg-ivory px-6 py-12 text-center">
      <p className="text-sm text-charcoal-soft">{message ?? t('common.error')}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-outline mt-6">
          <RotateCw className="h-4 w-4" aria-hidden="true" /> {t('common.retry')}
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, body, action, variant = 'cabin' }: { title: string; body?: string; action?: ReactNode; variant?: ArchVariant }) {
  return (
    <div className="grid items-center gap-10 border border-line bg-ivory p-6 sm:p-10 md:grid-cols-2">
      <ArchPlaceholder variant={variant} className="aspect-[4/3] w-full" />
      <div>
        <h3 className="text-2xl font-semibold text-charcoal">{title}</h3>
        {body && <p className="mt-4 text-[15px] leading-relaxed text-charcoal-soft">{body}</p>}
        {action && <div className="mt-8 flex flex-wrap gap-3">{action}</div>}
      </div>
    </div>
  );
}
