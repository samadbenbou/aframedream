import { useCallback, useRef, useState, type DragEvent } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { Check, FileText, ImageIcon, ImagePlus, Trash2, Upload, X } from 'lucide-react';
import { api } from '@/lib/api';
import type { Paginated } from '@/lib/types';
import { useT } from '../core/i18n';
import { fitForUpload, uploadWithProgress } from '../core/upload';
import { formatBytes, mediaUrl, useDebounced } from '../core/utils';
import { Button, EmptyState, Modal, ProgressBar, SearchInput, Select, Spinner, useToast } from './ui';

export interface MediaItem {
  id: number; url: string; path: string; original_name?: string | null; mime?: string | null; size?: number;
  width?: number | null; height?: number | null; alt?: Record<string, string> | null; folder?: string; created_at?: string;
}

export const MEDIA_FOLDERS = ['general', 'services', 'projects', 'blog', 'gallery', 'investment', 'team', 'pages'];

export function useMediaQuery(folder: string, search: string) {
  return useInfiniteQuery({
    queryKey: ['admin', 'media', folder, search],
    queryFn: ({ pageParam }) => api.get<Paginated<MediaItem>>('admin/media', { folder, search, page: pageParam, per_page: 48 }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta && last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  });
}

/** Drag & drop / click uploader with per-file progress. */
export function Uploader({ folder, onUploaded, accept = 'image/*,video/mp4,video/webm' }: { folder: string; onUploaded?: (m: MediaItem) => void; accept?: string }) {
  const { t } = useT();
  const toast = useToast();
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [queue, setQueue] = useState<Array<{ name: string; pct: number; error?: string }>>([]);

  const upload = useCallback(
    async (files: FileList | File[]) => {
      for (const file of Array.from(files)) {
        setQueue((q) => [...q, { name: file.name, pct: 0 }]);
        const form = new FormData();
        form.append('file', await fitForUpload(file));
        form.append('folder', folder);
        try {
          const res = await uploadWithProgress<{ data: MediaItem }>('admin/media', form, (pct) =>
            setQueue((q) => q.map((x) => (x.name === file.name ? { ...x, pct } : x))),
          );
          setQueue((q) => q.filter((x) => x.name !== file.name));
          onUploaded?.(res.data);
        } catch (e) {
          const msg = (e as Error).message;
          setQueue((q) => q.map((x) => (x.name === file.name ? { ...x, error: msg } : x)));
          toast(`${file.name}: ${msg}`, 'error');
        }
      }
      qc.invalidateQueries({ queryKey: ['admin', 'media'] });
    },
    [folder, onUploaded, qc, toast],
  );

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    if (e.dataTransfer.files?.length) upload(e.dataTransfer.files);
  };

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        className={clsx('flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-7 text-center transition-colors',
          drag ? 'border-taupe bg-sand-light/60 dark:border-sage dark:bg-night-3' : 'border-line dark:border-night-3')}
      >
        <Upload className="h-5 w-5 text-taupe dark:text-sage" />
        <p className="text-[13px] text-charcoal dark:text-ivory/85">{t('media.drop_here')}</p>
        <Button size="sm" variant="secondary" onClick={() => input.current?.click()}>{t('media.choose_files')}</Button>
        <p className="text-[11.5px] text-taupe dark:text-ivory/45">{t('media.limits')}</p>
        <input ref={input} type="file" multiple accept={accept} className="sr-only" onChange={(e) => e.target.files && upload(e.target.files)} />
      </div>
      {queue.length > 0 && (
        <ul className="mt-3 space-y-2">
          {queue.map((q) => (
            <li key={q.name} className="text-[12px]">
              <div className="mb-1 flex justify-between gap-2"><span className="truncate">{q.name}</span><span className={q.error ? 'text-[#9b3d33]' : ''}>{q.error ?? `${q.pct}%`}</span></div>
              {!q.error && <ProgressBar value={q.pct} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function MediaThumb({ item, selected, onClick }: { item: MediaItem; selected?: boolean; onClick?: () => void }) {
  const isImage = (item.mime ?? '').startsWith('image/') || /\.(jpe?g|png|webp|gif|svg|avif)$/i.test(item.path);
  return (
    <button type="button" onClick={onClick}
      className={clsx('group relative aspect-square overflow-hidden rounded-md border bg-ivory text-start dark:bg-night',
        selected ? 'border-taupe ring-2 ring-taupe dark:border-sage dark:ring-sage' : 'border-line hover:border-taupe/60 dark:border-night-3')}>
      {isImage ? (
        <img src={item.url} alt={item.alt?.fr ?? item.original_name ?? ''} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-taupe"><FileText className="h-6 w-6" /><span className="line-clamp-2 text-[10.5px]">{item.original_name}</span></span>
      )}
      {selected && <span className="absolute end-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-taupe text-ivory dark:bg-sage dark:text-charcoal"><Check className="h-3 w-3" /></span>}
    </button>
  );
}

/** Modal to pick one or several media items (with upload). */
export function MediaPickerModal({ open, onClose, onSelect, multiple, folder: initialFolder = 'general' }: {
  open: boolean; onClose: () => void; onSelect: (items: MediaItem[]) => void; multiple?: boolean; folder?: string;
}) {
  const { t } = useT();
  const [folder, setFolder] = useState(initialFolder);
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const [picked, setPicked] = useState<MediaItem[]>([]);
  const media = useMediaQuery(folder, q);
  const items = media.data?.pages.flatMap((p) => p.data) ?? [];
  const toggle = (m: MediaItem) => {
    if (!multiple) {
      onSelect([m]);
      onClose();
      return;
    }
    setPicked((xs) => (xs.some((x) => x.id === m.id) ? xs.filter((x) => x.id !== m.id) : [...xs, m]));
  };
  return (
    <Modal open={open} onClose={onClose} title={t('media.pick_title')} size="xl"
      footer={multiple ? (<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" disabled={!picked.length} onClick={() => { onSelect(picked); setPicked([]); onClose(); }}>{t('media.insert_n', { count: picked.length })}</Button></>) : undefined}>
      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Select value={folder} onChange={(e) => setFolder(e.target.value)} aria-label={t('media.folder')}>
            {MEDIA_FOLDERS.map((f) => <option key={f} value={f}>{t(`media.folders.${f}`)}</option>)}
          </Select>
          <Uploader folder={folder} onUploaded={(m) => (multiple ? setPicked((xs) => [...xs, m]) : (onSelect([m]), onClose()))} accept="image/*,video/mp4" />
        </div>
        <div>
          <SearchInput value={search} onChange={setSearch} placeholder={t('media.search')} className="mb-3" />
          {media.isLoading ? <div className="flex justify-center py-10"><Spinner /></div> : items.length === 0 ? (
            <EmptyState icon={<ImageIcon className="h-5 w-5" />} title={t('media.empty')} description={t('media.empty_text')} />
          ) : (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
              {items.map((m) => <MediaThumb key={m.id} item={m} selected={picked.some((x) => x.id === m.id)} onClick={() => toggle(m)} />)}
            </div>
          )}
          {media.hasNextPage && <div className="mt-4 flex justify-center"><Button size="sm" loading={media.isFetchingNextPage} onClick={() => media.fetchNextPage()}>{t('common.load_more')}</Button></div>}
        </div>
      </div>
    </Modal>
  );
}

/** Single image field (stores a path relative to the public disk, or an absolute URL). */
export function ImageField({ value, onChange, folder, label, aspect = 'aspect-[16/9]' }: { value?: string | null; onChange: (v: string | null) => void; folder?: string; label?: string; aspect?: string }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const url = mediaUrl(value);
  return (
    <div className="flex flex-col gap-1.5">
      {label && <span className="text-[12px] font-medium text-charcoal-soft dark:text-ivory/70">{label}</span>}
      <div className={clsx('relative overflow-hidden rounded-md border border-line bg-ivory dark:border-night-3 dark:bg-night', aspect)}>
        {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : (
          <button type="button" onClick={() => setOpen(true)} className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-taupe hover:bg-sand-light/50 dark:text-ivory/50 dark:hover:bg-night-3">
            <ImagePlus className="h-5 w-5" /><span className="text-[12px]">{t('media.choose_image')}</span>
          </button>
        )}
        {url && (
          <div className="absolute end-2 top-2 flex gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>{t('common.change')}</Button>
            <Button size="icon" variant="secondary" className="h-8 w-8" onClick={() => onChange(null)} aria-label={t('common.remove')}><X className="h-3.5 w-3.5" /></Button>
          </div>
        )}
      </div>
      <input
        className="rounded border-0 bg-transparent px-0 text-[11.5px] text-taupe outline-none focus:text-charcoal dark:text-ivory/45"
        value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} placeholder={t('media.path_or_url')} aria-label={t('media.path_or_url')}
      />
      <MediaPickerModal open={open} onClose={() => setOpen(false)} folder={folder} onSelect={(items) => items[0] && onChange(items[0].path)} />
    </div>
  );
}

export interface GalleryEntry { path: string; alt?: Record<string, string> | null }

export function GalleryField({ value, onChange, folder, label }: { value: GalleryEntry[]; onChange: (v: GalleryEntry[]) => void; folder?: string; label?: string }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const c = value.slice();
    [c[i], c[j]] = [c[j], c[i]];
    onChange(c);
  };
  return (
    <div className="flex flex-col gap-2">
      {label && <span className="text-[12px] font-medium text-charcoal-soft dark:text-ivory/70">{label}</span>}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {value.map((g, i) => (
          <div key={`${g.path}-${i}`} className="group relative aspect-square overflow-hidden rounded-md border border-line dark:border-night-3">
            <img src={mediaUrl(g.path) ?? ''} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-charcoal/60 p-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
              <button type="button" className="px-1.5 text-ivory" onClick={() => move(i, -1)} aria-label={t('common.move_up')}>‹</button>
              <button type="button" className="px-1.5 text-ivory" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={t('common.remove')}><Trash2 className="h-3.5 w-3.5" /></button>
              <button type="button" className="px-1.5 text-ivory" onClick={() => move(i, 1)} aria-label={t('common.move_down')}>›</button>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => setOpen(true)} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-line text-taupe hover:border-taupe dark:border-night-3 dark:text-ivory/50">
          <ImagePlus className="h-5 w-5" /><span className="text-[11.5px]">{t('media.add_images')}</span>
        </button>
      </div>
      <MediaPickerModal open={open} multiple onClose={() => setOpen(false)} folder={folder} onSelect={(items) => onChange([...value, ...items.map((m) => ({ path: m.path, alt: m.alt ?? null }))])} />
    </div>
  );
}

export { formatBytes };
