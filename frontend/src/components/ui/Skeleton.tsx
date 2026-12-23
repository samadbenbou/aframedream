import clsx from 'clsx';

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('animate-pulse bg-sand-light/80 in-[.site]:rounded-3xl in-[.site]:bg-white/8', className)} aria-hidden="true" />;
}
