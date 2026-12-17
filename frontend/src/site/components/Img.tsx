import { useState } from 'react';
import clsx from 'clsx';
import { ArchPlaceholder, type ArchVariant } from '@/components/ui/ArchPlaceholder';
import { imageUrl } from '../utils';

/** Lazy image that falls back to branded line-art when the CMS has no image (or it fails to load). */
export function Img({ src, alt, className, variant = 'cabin', eager = false, width = 1600, height = 1000, sizes }: {
  src?: string | null; alt?: string | null; className?: string; variant?: ArchVariant; eager?: boolean;
  width?: number; height?: number; sizes?: string;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const url = imageUrl(src);
  if (!url || failed) return <ArchPlaceholder variant={variant} className={className} label={alt ?? undefined} />;
  return (
    <div className={clsx('relative overflow-hidden bg-sand-light', className)}>
      <img
        src={url}
        alt={alt ?? ''}
        width={width}
        height={height}
        sizes={sizes}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={clsx('absolute inset-0 h-full w-full object-cover transition-opacity duration-700', loaded ? 'opacity-100' : 'opacity-0')}
      />
    </div>
  );
}
