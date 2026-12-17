import clsx from 'clsx';

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('animate-pulse bg-sand-light/80', className)} aria-hidden="true" />;
}
