import { Symbol } from '@/components/brand/Logo';

/** Minimal branded loading state (used while route bundles load). */
export function PageLoader({ label = 'A-FRAME DREAM' }: { label?: string }) {
  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center bg-ivory" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-4">
        <Symbol className="h-10 w-auto animate-pulse" />
        <span className="sr-only">{label}</span>
      </div>
    </div>
  );
}
