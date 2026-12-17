import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, FileText, Plus, Star } from 'lucide-react';
import { api } from '@/lib/api';
import { LOCALE_META, type Locale } from '@/lib/locales';
import type { Paginated, Translations } from '@/lib/types';
import { useT } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { date } from '../../core/format';
import { mediaUrl, pickTr, useDebounced, useUrlFilters } from '../../core/utils';
import { Button, Card, EmptyState, ErrorState, PageHeader, Pagination, SearchInput, Select, SkeletonRows, Table, Td, Th, Tr, buttonClass, useToast } from '../../components/ui';
import { TranslationDots } from '../../components/TranslatableFields';
import { StatusBadge } from '../../components/StatusBadge';
import { ENTITIES, type EntityConfig } from './entities';

export interface CmsRow {
  id: number; title: Translations; slug?: Translations; status?: string; published_locales?: Locale[] | null;
  translation_status?: Partial<Record<Locale, boolean>>; is_featured?: boolean; sort_order?: number; updated_at?: string; published_at?: string | null;
  hero_image?: string | null; cover_image?: string | null; hero_image_url?: string | null; cover_image_url?: string | null; [k: string]: unknown;
}

export default function EntityList({ type }: { type: EntityConfig['type'] }) {
  const cfg = ENTITIES[type];
  const { t } = useT();
  const { locale } = useAdminLocale();
  const navigate = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const { values: f, set, page } = useUrlFilters(['search', 'status'] as const);
  const [search, setSearch] = useState(f.search);
  const debounced = useDebounced(search, 350);
  useEffect(() => {
    if (debounced !== f.search) set({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  const perPage = cfg.reorderType ? 100 : 25;
  const q = useQuery({
    queryKey: ['admin', 'cms', type, f, page],
    queryFn: () => api.get<Paginated<CmsRow>>(cfg.endpoint, { search: f.search, status: f.status, page, per_page: perPage }),
    placeholderData: keepPreviousData,
  });
  const reorder = useMutation({
    mutationFn: (ids: number[]) => api.post('admin/reorder', { type: cfg.reorderType, ids }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'cms', type] }); toast(t('cms.order_saved')); },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const rows = q.data?.data ?? [];
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    const ids = rows.map((r) => r.id);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    qc.setQueryData(['admin', 'cms', type, f, page], { ...q.data!, data: ids.map((id) => rows.find((r) => r.id === id)!) });
    reorder.mutate(ids);
  };
  const canReorder = !!cfg.reorderType && !f.search && !f.status;

  return (
    <div>
      <PageHeader title={t(`nav.${type}`)} subtitle={t(`cms.${type}_subtitle`)}
        actions={<Link to={`/admin/content/${type}/new`} className={buttonClass('primary')}><Plus className="h-4 w-4" />{t(`cms.new_${type}`)}</Link>} />
      <Card padded={false}>
        <div className="flex flex-wrap gap-2 border-b border-line p-3 dark:border-night-3">
          <SearchInput value={search} onChange={setSearch} placeholder={t('cms.search')} className="min-w-[220px] flex-1" />
          <Select className="w-auto" value={f.status} onChange={(e) => set({ status: e.target.value })} aria-label={t('cms.status')}>
            <option value="">{t('common.all_statuses')}</option>
            {['draft', 'published', 'archived'].map((s) => <option key={s} value={s}>{t(`enums.content_status.${s}`)}</option>)}
          </Select>
        </div>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows /> : !rows.length ? (
          <EmptyState icon={<FileText className="h-5 w-5" />} title={t('cms.empty')} description={t(`cms.empty_${type}`)}
            action={<Link to={`/admin/content/${type}/new`} className={buttonClass('primary')}><Plus className="h-4 w-4" />{t(`cms.new_${type}`)}</Link>} />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  {canReorder && <Th className="w-20">{t('cms.order')}</Th>}
                  <Th>{t('cms.title')}</Th>
                  <Th className="hidden md:table-cell">{t('cms.translations')}</Th>
                  <Th>{t('cms.status')}</Th>
                  <Th className="hidden lg:table-cell">{t('cms.published_in')}</Th>
                  <Th className="hidden md:table-cell">{type === 'blog' ? t('cms.published_at') : t('common.updated')}</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const img = mediaUrl((r[`${cfg.imageKey}_url`] as string) ?? (r[cfg.imageKey] as string));
                  return (
                    <Tr key={r.id} onClick={() => navigate(`/admin/content/${type}/${r.id}`)}>
                      {canReorder && (
                        <Td>
                          <div className="flex" onClick={(e) => e.stopPropagation()}>
                            <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t('common.move_up')}><ArrowUp className="h-3.5 w-3.5" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label={t('common.move_down')}><ArrowDown className="h-3.5 w-3.5" /></Button>
                          </div>
                        </Td>
                      )}
                      <Td>
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-14 shrink-0 overflow-hidden rounded bg-sand-light dark:bg-night-3">{img && <img src={img} alt="" className="h-full w-full object-cover" loading="lazy" />}</div>
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 truncate font-medium">{pickTr(r.title, locale) ?? t('cms.untitled')}{r.is_featured && <Star className="h-3.5 w-3.5 fill-sage text-sage" aria-label={t('cms.featured')} />}</p>
                            <p className="truncate text-[11.5px] text-taupe" dir="ltr">/{pickTr(r.slug, locale) ?? ''}</p>
                          </div>
                        </div>
                      </Td>
                      <Td className="hidden md:table-cell"><TranslationDots status={r.translation_status} /></Td>
                      <Td><StatusBadge group="content_status" value={r.status ?? 'draft'} /></Td>
                      <Td className="hidden text-[12px] lg:table-cell">{(r.published_locales ?? []).map((l) => LOCALE_META[l]?.short).join(' · ') || '—'}</Td>
                      <Td className="hidden text-[12.5px] md:table-cell">{date(type === 'blog' ? (r.published_at ?? null) : (r.updated_at ?? null), locale)}</Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
            {!cfg.reorderType && <Pagination meta={q.data!.meta} onPage={(p) => set({ page: p }, false)} />}
          </>
        )}
      </Card>
    </div>
  );
}
