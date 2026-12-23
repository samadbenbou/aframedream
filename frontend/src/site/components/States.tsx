import { useTranslation } from 'react-i18next';
import { RotateCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { ArchPlaceholder, type ArchVariant } from '@/components/ui/ArchPlaceholder';

export function ErrorState({ onRetry, message }: { onRetry?: () => void; message?: string }) {
  const { t } = useTranslation('site');
  return (
    <div className="glass px-6 py-12 text-center">
      <p className="text-sm text-mist-dim">{message ?? t('common.error')}</p>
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
    <div className="grid items-center gap-10 glass p-6 sm:p-10 md:grid-cols-2">
      <ArchPlaceholder variant={variant} className="aspect-[4/3] w-full rounded-3xl" />
      <div>
        <h3 className="text-2xl font-medium text-mist">{title}</h3>
        {body && <p className="mt-4 text-[17px] leading-relaxed text-mist-dim">{body}</p>}
        {action && <div className="mt-8 flex flex-wrap gap-3">{action}</div>}
      </div>
    </div>
  );
}
