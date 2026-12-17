import { LOGO_FILES } from '@/config/brand';
import clsx from 'clsx';

type Variant = 'primary' | 'white';

/**
 * Official A-FRAME DREAM logo (files in /public/brand, see docs/BRAND.md).
 * The artwork is used as supplied — never re-typeset, recoloured beyond the white version, or redrawn.
 * `primary` (taupe + sage) for light backgrounds, `white` for dark backgrounds and photos.
 */
export function Logo({ variant = 'primary', className, stacked = false, title = 'A-FRAME DREAM' }: {
  variant?: Variant; className?: string; stacked?: boolean; title?: string;
}) {
  const files = stacked ? LOGO_FILES.stacked : LOGO_FILES.horizontal;
  return (
    <img
      src={variant === 'white' ? files.white : files.primary}
      alt={title}
      width={files.width}
      height={files.height}
      decoding="async"
      draggable={false}
      className={clsx('block w-auto max-w-full select-none object-contain object-left rtl:object-right', className ?? (stacked ? 'h-24' : 'h-10 lg:h-11'))}
    />
  );
}

/** Symbol only (nested triangles), for compact places: collapsed sidebar, chat avatar, loader. */
export function Symbol({ white = false, className }: { white?: boolean; className?: string }) {
  const files = LOGO_FILES.symbol;
  return (
    <img
      src={white ? files.white : files.primary}
      alt=""
      aria-hidden="true"
      width={files.width}
      height={files.height}
      decoding="async"
      draggable={false}
      className={clsx('block w-auto select-none', className)}
    />
  );
}
