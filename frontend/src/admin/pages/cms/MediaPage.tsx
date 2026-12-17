import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Copy, ExternalLink, FileText, ImageIcon, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { LOCALES, LOCALE_META, type Locale } from '@/lib/locales';
import { useT } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { dateTime } from '../../core/format';
import { formatBytes, useDebounced } from '../../core/utils';
import { Button, Card, Drawer, Dl, EmptyState, ErrorState, Field, Input, PageHeader, SearchInput, Select, Skeleton, useConfirm, useToast } from '../../components/ui';
import { MEDIA_FOLDERS, MediaThumb, Uploader, useMediaQuery, type MediaItem } from '../../components/MediaLibrary';

export default function MediaPage() {
  const { t } = useT();
  const [folder, setFolder] = useState('');
  const [search, setSearch] = useState('');
  const q = useMediaQuery(folder, useDebounced(search, 300));
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const items = q.data?.pages.flatMap((p) => p.data) ?? [];
  const total = q.data?.pages[0]?.meta?.total;

  return (
    <div>
      <PageHeader title={t('nav.media')} subtitle={t('media.subtitle')} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card padded={false}>
          <div className="flex flex-wrap gap-2 border-b border-line p-3 dark:border-night-3">
            <SearchInput value={search} onChange={setSearch} placeholder={t('media.search')} className="min-w-[200px] flex-1" />
            <Select className="w-auto" value={folder} onChange={(e) => setFolder(e.target.value)} aria-label={t('media.folder')}>
              <option value="">{t('media.all_folders')}</option>
              {MEDIA_FOLDERS.map((f) => <option key={f} value={f}>{t(`media.folders.${f}`)}</option>)}
            </Select>
            {total !== undefined && <span className="self-center text-[12px] text-taupe">{t('media.count', { count: total })}</span>}
          </div>
          <div className="p-3">
            {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-7">{Array.from({ length: 21 }, (_, i) => <Skeleton key={i} className="aspect-square" />)}</div>
            ) : !items.length ? <EmptyState icon={<ImageIcon className="h-5 w-5" />} title={t('media.empty')} description={t('media.empty_text')} /> : (
              <>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-7">
                  {items.map((m) => <MediaThumb key={m.id} item={m} selected={selected?.id === m.id} onClick={() => setSelected(m)} />)}
                </div>
                {q.hasNextPage && <div className="mt-4 text-center"><Button variant="secondary" loading={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>{t('common.load_more')}</Button></div>}
              </>
            )}
          </div>
        </Card>
        <aside className="space-y-5">
          <Card>
            <p className="mb-3 text-[13.5px] font-semibold">{t('media.upload')}</p>
            <Field label={t('media.folder')} className="mb-3">
              <Select value={folder || 'general'} onChange={(e) => setFolder(e.target.value)}>{MEDIA_FOLDERS.map((f) => <option key={f} value={f}>{t(`media.folders.${f}`)}</option>)}</Select>
            </Field>
            <Uploader folder={folder || 'general'} onUploaded={(m) => setSelected(m)} />
          </Card>
        </aside>
      </div>
      {selected && <MediaDrawer item={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function MediaDrawer({ item, onClose }: { item: MediaItem; onClose: () => void }) {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const [alt, setAlt] = useState<Record<string, string>>(item.alt ?? {});
  const [folder, setFolder] = useState(item.folder ?? 'general');
  useEffect(() => { setAlt(item.alt ?? {}); setFolder(item.folder ?? 'general'); }, [item]);
  const isImage = (item.mime ?? '').startsWith('image/');
  const save = useMutation({
    mutationFn: () => api.put(`admin/media/${item.id}`, { alt, folder }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'media'] }); toast(t('common.saved')); },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const remove = useMutation({
    mutationFn: () => api.del(`admin/media/${item.id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'media'] }); toast(t('common.deleted')); onClose(); },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); toast(t('media.copied')); } catch { toast(text); }
  };
  return (
    <Drawer open onClose={onClose} title={item.original_name ?? t('media.file')} width="max-w-lg"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <Button variant="ghost" className="text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />} onClick={async () => { if (await confirm({ title: t('media.delete_title'), message: t('media.delete_text'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(); }}>{t('common.delete')}</Button>
          <Button variant="primary" loading={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button>
        </div>
      }>
      <div className="space-y-5">
        <div className="overflow-hidden rounded-md border border-line bg-ivory dark:border-night-3 dark:bg-night">
          {isImage ? <img src={item.url} alt={alt[locale] ?? ''} className="max-h-72 w-full object-contain" />
            : (item.mime ?? '').startsWith('video/') ? <video src={item.url} controls className="max-h-72 w-full" />
            : <div className="flex h-40 items-center justify-center text-taupe"><FileText className="h-8 w-8" /></div>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" icon={<Copy className="h-3.5 w-3.5" />} onClick={() => copy(item.url)}>{t('media.copy_url')}</Button>
          <Button size="sm" variant="secondary" icon={<Copy className="h-3.5 w-3.5" />} onClick={() => copy(item.path)}>{t('media.copy_path')}</Button>
          <a href={item.url} target="_blank" rel="noopener" className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] text-taupe hover:bg-ivory dark:hover:bg-night-3"><ExternalLink className="h-3.5 w-3.5" />{t('media.open')}</a>
        </div>
        <Dl items={[
          [t('media.type'), item.mime ?? '—'],
          [t('media.size'), item.size ? formatBytes(item.size) : '—'],
          [t('media.dimensions'), item.width ? `${item.width} × ${item.height}` : '—'],
          [t('media.uploaded'), dateTime(item.created_at, locale)],
          [t('media.path'), <code key="p" dir="ltr" className="break-all text-[11.5px]">{item.path}</code>],
        ]} />
        <Field label={t('media.folder')}>
          <Select value={folder} onChange={(e) => setFolder(e.target.value)}>{MEDIA_FOLDERS.map((f) => <option key={f} value={f}>{t(`media.folders.${f}`)}</option>)}</Select>
        </Field>
        <div className="space-y-3">
          <p className="text-[13px] font-semibold">{t('media.alt_text')}</p>
          <p className="-mt-2 text-[12px] text-taupe dark:text-ivory/50">{t('cms.alt_hint')}</p>
          {LOCALES.map((l: Locale) => (
            <Field key={l} label={LOCALE_META[l].label}>
              <Input dir={LOCALE_META[l].dir} lang={l} value={alt[l] ?? ''} onChange={(e) => setAlt({ ...alt, [l]: e.target.value })} />
            </Field>
          ))}
        </div>
      </div>
    </Drawer>
  );
}
