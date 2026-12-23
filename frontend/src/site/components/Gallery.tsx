import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import type { GalleryItem } from '@/lib/types';
import { ArchPlaceholder, variantFor, type ArchVariant } from '@/components/ui/ArchPlaceholder';
import { Img } from './Img';
import { Modal } from './Modal';
import { Reveal } from './Reveal';
import { imageUrl } from '../utils';
import { useSite } from '../context';

const CATEGORY_VARIANT: Record<string, ArchVariant> = {
  exterior: 'cabin', interior: 'interior', structure: 'structure', nature: 'landscape', pools: 'pool', landscaping: 'landscape', construction: 'structure',
};

function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  return m ? m[1] : null;
}

function VideoPlayer({ url, title }: { url: string; title: string }) {
  const yt = youtubeId(url);
  if (yt) {
    return (
      <iframe
        className="aspect-video w-full"
        src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`}
        title={title}
        allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
      />
    );
  }
  return <video className="max-h-[80svh] w-full" src={url} controls autoPlay playsInline />;
}

/**
 * Editorial gallery grid with category filter and keyboard-navigable lightbox (images + videos).
 * When no media has been uploaded yet, shows a branded placeholder grid.
 */
export function Gallery({ items, categories, showFilter = true, placeholderCount = 6 }: {
  items: GalleryItem[]; categories?: string[]; showFilter?: boolean; placeholderCount?: number;
}) {
  const { t } = useTranslation('site');
  const { locale } = useSite();
  const [filter, setFilter] = useState<string>('all');
  const [index, setIndex] = useState<number | null>(null);

  const cats = useMemo(() => {
    const present = Array.from(new Set(items.map((i) => i.category).filter(Boolean))) as string[];
    return categories ? categories.filter((c) => present.includes(c)) : present;
  }, [items, categories]);
  const visible = filter === 'all' ? items : items.filter((i) => i.category === filter);

  const go = useCallback((d: number) => setIndex((i) => (i === null ? i : (i + d + visible.length) % visible.length)), [visible.length]);
  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      const rtl = locale === 'ar';
      if (e.key === 'ArrowRight') go(rtl ? -1 : 1);
      if (e.key === 'ArrowLeft') go(rtl ? 1 : -1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [index, go, locale]);

  if (!items.length) {
    const variants: ArchVariant[] = ['cabin', 'interior', 'structure', 'landscape', 'pool', 'deck'];
    return (
      <div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
          {Array.from({ length: placeholderCount }).map((_, i) => (
            <Reveal key={i} delay={i * 0.05} className={clsx(i === 0 && 'col-span-2 md:row-span-2')}>
              <ArchPlaceholder variant={variants[i % variants.length]} className={clsx('w-full', i === 0 ? 'aspect-[4/3] md:aspect-auto md:h-full' : 'aspect-square')} />
            </Reveal>
          ))}
        </div>
        <p className="mt-6 text-[15px] text-mist-dim">{t('gallery.comingSoon')}</p>
      </div>
    );
  }

  // With seven pictures the last one would sit alone on its row: let it fill the width.
  const isAlone = (i: number) => visible.length === 7 && i === 6;
  const current = index !== null ? visible[index] : null;

  return (
    <div>
      {showFilter && cats.length > 1 && (
        <div className="mb-8 flex flex-wrap gap-2" role="tablist" aria-label={t('gallery.filter')}>
          {['all', ...cats].map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={filter === c}
              onClick={() => { setFilter(c); setIndex(null); }}
              className="pill"
            >
              {t(`gallery.categories.${c}`, { defaultValue: c })}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
        {visible.map((item, i) => (
          <Reveal key={item.id} delay={(i % 6) * 0.05} className={clsx(i % 7 === 0 && 'col-span-2 md:row-span-2', isAlone(i) && 'md:col-span-3')}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              className="group relative block h-full w-full overflow-hidden rounded-3xl text-start"
              aria-label={item.caption || item.alt || t('gallery.open')}
            >
              <Img
                src={item.url}
                alt={item.alt}
                variant={CATEGORY_VARIANT[item.category ?? ''] ?? variantFor(item.id)}
                className={clsx('w-full transition-transform duration-700 group-hover:scale-[1.03]', i % 7 === 0 ? 'aspect-[4/3] md:aspect-auto md:h-full' : 'aspect-square', isAlone(i) && 'md:aspect-[21/9]!')}
              />
              {item.type === 'video' && (
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full glass-blur text-mist"><Play className="ms-0.5 h-5 w-5" aria-hidden="true" /></span>
                </span>
              )}
              {item.caption && (
                <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-ink/80 to-transparent p-4 text-[13px] text-mist opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  {item.caption}
                </span>
              )}
            </button>
          </Reveal>
        ))}
      </div>

      <Modal open={current !== null} onClose={() => setIndex(null)} size="full" title={current?.caption ?? t('gallery.title')}>
        {current && (
          <div className="flex h-full min-h-[70svh] flex-col justify-center px-4 pb-6 pt-16 sm:px-16">
            <div className="relative flex flex-1 items-center justify-center">
              {current.type === 'video' && current.video_url ? (
                <VideoPlayer url={current.video_url} title={current.caption ?? 'Video'} />
              ) : imageUrl(current.url) ? (
                <img src={imageUrl(current.url)!} alt={current.alt ?? ''} className="max-h-[78svh] w-auto max-w-full object-contain" />
              ) : (
                <ArchPlaceholder variant="cabin" className="aspect-[4/3] w-full max-w-3xl rounded-3xl" />
              )}
            </div>
            <div className="mt-5 flex items-center justify-between gap-4 text-mist">
              <button type="button" onClick={() => go(-1)} className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 hover:bg-white/10" aria-label={t('common.previous')}>
                <ChevronLeft className="flip-rtl h-5 w-5" aria-hidden="true" />
              </button>
              <p className="text-center text-[15px] text-mist-dim">
                {current.caption}
                <span className="ms-3 text-mist-dim">{(index ?? 0) + 1} / {visible.length}</span>
              </p>
              <button type="button" onClick={() => go(1)} className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 hover:bg-white/10" aria-label={t('common.next')}>
                <ChevronRight className="flip-rtl h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
