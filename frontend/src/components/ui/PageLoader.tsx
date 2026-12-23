import clsx from 'clsx';
import { Symbol } from '@/components/brand/Logo';

/** Minimal branded loading state (used while route bundles load). */
export function PageLoader({ label = 'A-FRAME DREAM', dark = false }: { label?: string; dark?: boolean }) {
  return (
    <div className={clsx('flex min-h-[60vh] w-full items-center justify-center', !dark && 'bg-ivory')} role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-4">
        <Symbol white={dark} className="h-10 w-auto animate-pulse" />
        <span className="sr-only">{label}</span>
      </div>
    </div>
  );
}
