import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { ArrowLeft, ArrowRight, EyeOff, Images, Plus, Trash2, Video } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { Locale } from '@/lib/locales';
import type { Paginated, Translations } from '@/lib/types';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { mediaUrl, pickTr, useUrlFilters } from '../../core/utils';
import { Button, Card, Drawer, EmptyState, ErrorState, Field, Input, PageHeader, Select, Skeleton, Tabs, Toggle, useConfirm, useToast } from '../../components/ui';
import { LangSwitcher, TrText, completionOf } from '../../components/TranslatableFields';
import { ImageField, MediaPickerModal, type MediaItem } from '../../components/MediaLibrary';

interface GalleryRow {
  id: number; collection: string; category: string | null; type: 'image' | 'video'; path: string | null; path_url?: string | null; video_url: string | null;
  caption: Translations; alt: Translations; sort_order: number; is_active: boolean;
}
const COLLECTIONS = ['home', 'investment'];

export default function Gallery() {
  const { t } = useT();
  const enumLabel = useEnumLabel();
  const { locale } = useAdminLocale();
  const meta = useMeta().data;
  const qc = useQueryClient();
  const toast = useToast();
  const { values: f, set } = useUrlFilters(['collection', 'category'] as const);
  const collection = f.collection || 'home';
  const [editing, setEditing] = useState<Partial<GalleryRow> | null>(null);
  const [picker, setPicker] = useState(false);
  const key = ['admin', 'gallery', collection, f.category];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<Paginated<GalleryRow>>('admin/gallery-items', { collection, category: f.category, per_page: 100 }), placeholderData: keepPreviousData });
  const rows = q.data?.data ?? [];
  const reorder = useMutation({
    mutationFn: (ids: number[]) => api.post('admin/reorder', { type: 'gallery-items', ids }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'gallery'] }); toast(t('cms.order_saved')); },
  });
  const addMany = useMutation({
    mutationFn: async (items: MediaItem[]) => {
      for (const m of items) {
        await api.post('admin/gallery-items', { collection, category: f.category || null, type: m.mime?.startsWith('video/') ? 'video' : 'image', path: m.path, alt: m.alt ?? {}, is_active: true });
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'gallery'] }); toast(t('cms.gallery_added')); },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const move = (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= rows.length) return;
    const ids = rows.map((r) => r.id); [ids[i], ids[j]] = [ids[j], ids[i]];
    qc.setQueryData(key, { ...q.data!, data: ids.map((id) => rows.find((r) => r.id === id)!) });
    reorder.mutate(ids);
  };
  const categories = meta?.gallery_categories ?? [];

  return (
    <div>
      <PageHeader title={t('nav.gallery')} subtitle={t('cms.gallery_subtitle')}
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} loading={addMany.isPending} onClick={() => setPicker(true)}>{t('cms.add_images')}</Button>} />
      <Tabs className="mb-4" value={collection} onChange={(c) => set({ collection: c, category: '' })}
        tabs={COLLECTIONS.map((c) => ({ value: c, label: t(`cms.gallery_collections.${c}`) }))} />
      <div className="mb-4 flex flex-wrap gap-1.5">
        {['', ...categories].map((c) => (
          <button key={c || 'all'} type="button" onClick={() => set({ category: c })}
            className={clsx('rounded-full border px-3 py-1 text-[12px] transition-colors', f.category === c ? 'border-taupe bg-taupe text-ivory dark:border-sage dark:bg-sage dark:text-charcoal' : 'border-line hover:bg-white dark:border-night-3 dark:hover:bg-night-2')}>
            {c ? enumLabel('gallery_category', c) : t('common.all')}
          </button>
        ))}
      </div>
      {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="aspect-[4/3]" />)}</div>
      ) : !rows.length ? (
        <Card><EmptyState icon={<Images className="h-5 w-5" />} title={t('cms.gallery_empty')} description={t('cms.gallery_empty_text')} action={<Button variant="primary" onClick={() => setPicker(true)}>{t('cms.add_images')}</Button>} /></Card>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {rows.map((r, i) => {
            const src = r.path_url ?? mediaUrl(r.path);
            return (
              <li key={r.id} className={clsx('group relative overflow-hidden rounded-lg border border-line bg-white dark:border-night-3 dark:bg-night-2', !r.is_active && 'opacity-60')}>
                <button type="button" className="block w-full" onClick={() => setEditing(r)} aria-label={t('common.edit')}>
                  <div className="aspect-[4/3] bg-sand-light dark:bg-night-3">
                    {r.type === 'video' ? <div className="flex h-full items-center justify-center text-taupe"><Video className="h-8 w-8" /></div> : src && <img src={src} alt={pickTr(r.alt, locale) ?? ''} className="h-full w-full object-cover" loading="lazy" />}
                  </div>
                  <div className="px-2.5 py-2 text-start">
                    <p className="truncate text-[12.5px] font-medium">{pickTr(r.caption, locale) || <span className="text-taupe-light">{t('cms.no_caption')}</span>}</p>
                    <p className="truncate text-[11px] text-taupe">{r.category ? enumLabel('gallery_category', r.category) : '—'}</p>
                  </div>
                </button>
                {!r.is_active && <span className="absolute start-2 top-2 rounded bg-charcoal/80 p-1 text-ivory"><EyeOff className="h-3 w-3" aria-label={t('cms.inactive')} /></span>}
                <div className="absolute end-2 top-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  <button type="button" className="rounded bg-white/90 p-1 text-charcoal shadow disabled:opacity-40" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t('common.move_up')}><ArrowLeft className="flip-rtl h-3.5 w-3.5" /></button>
                  <button type="button" className="rounded bg-white/90 p-1 text-charcoal shadow disabled:opacity-40" disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label={t('common.move_down')}><ArrowRight className="flip-rtl h-3.5 w-3.5" /></button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <MediaPickerModal open={picker} multiple folder="gallery" onClose={() => setPicker(false)} onSelect={(items) => { setPicker(false); if (items.length) addMany.mutate(items); }} />
      {editing && <GalleryDrawer initial={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function GalleryDrawer({ initial, onClose }: { initial: Partial<GalleryRow>; onClose: () => void }) {
  const { t } = useT();
  const enumLabel = useEnumLabel();
  const { locale } = useAdminLocale();
  const meta = useMeta().data;
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const [lang, setLang] = useState<Locale>(locale);
  const [v, setV] = useState<Partial<GalleryRow>>(() => structuredClone(initial));
  const set = <K extends keyof GalleryRow>(k: K, val: GalleryRow[K]) => setV((x) => ({ ...x, [k]: val }));
  const save = useMutation({
    mutationFn: () => api.put(`admin/gallery-items/${v.id}`, { collection: v.collection, category: v.category || null, type: v.type, path: v.path, video_url: v.video_url || null, caption: v.caption, alt: v.alt, is_active: v.is_active }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'gallery'] }); toast(t('common.saved')); onClose(); },
    onError: (e) => toast(e instanceof ApiError ? (Object.values(e.errors)[0]?.[0] ?? e.message) : (e as Error).message, 'error'),
  });
  const remove = useMutation({
    mutationFn: () => api.del(`admin/gallery-items/${v.id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'gallery'] }); toast(t('common.deleted')); onClose(); },
  });
  return (
    <Drawer open onClose={onClose} title={t('cms.edit_gallery_item')} width="max-w-xl"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <Button variant="ghost" className="text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />} onClick={async () => { if (await confirm({ title: t('cms.delete_title'), message: t('cms.delete_gallery_text'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(); }}>{t('common.delete')}</Button>
          <div className="flex gap-2"><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button></div>
        </div>
      }>
      <div className="space-y-4">
        {v.type === 'video'
          ? <Field label={t('cms.fields.video_url')}><Input dir="ltr" value={v.video_url ?? ''} onChange={(e) => set('video_url', e.target.value)} /></Field>
          : <ImageField label={t('cms.fields.image')} folder="gallery" aspect="aspect-[4/3]" value={v.path ?? null} onChange={(p) => set('path', p)} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('cms.fields.collection')}>
            <Select value={v.collection} onChange={(e) => set('collection', e.target.value)}>{COLLECTIONS.map((c) => <option key={c} value={c}>{t(`cms.gallery_collections.${c}`)}</option>)}</Select>
          </Field>
          <Field label={t('cms.fields.category')}>
            <Select value={v.category ?? ''} onChange={(e) => set('category', e.target.value || null)}>
              <option value="">—</option>
              {(meta?.gallery_categories ?? []).map((c) => <option key={c} value={c}>{enumLabel('gallery_category', c)}</option>)}
            </Select>
          </Field>
        </div>
        <Toggle checked={!!v.is_active} onChange={(x) => set('is_active', x)} label={t('cms.visible_on_site')} />
        <div className="flex items-center justify-between gap-3 border-t border-line pt-4 dark:border-night-3">
          <span className="text-[13px] font-semibold">{t('cms.texts')}</span>
          <LangSwitcher value={lang} onChange={setLang} completion={completionOf([v.alt])} />
        </div>
        <div key={lang} className="space-y-4">
          <TrText label={t('cms.fields.caption')} lang={lang} value={v.caption} onChange={(x) => set('caption', x)} />
          <TrText label={t('cms.fields.alt')} lang={lang} value={v.alt} onChange={(x) => set('alt', x)} hint={t('cms.alt_hint')} />
        </div>
      </div>
    </Drawer>
  );
}
