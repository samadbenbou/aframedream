import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, HelpCircle, Plus, Trash2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { LOCALE_META, type Locale } from '@/lib/locales';
import type { Paginated, Translations } from '@/lib/types';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { pickTr, useUrlFilters } from '../../core/utils';
import { Badge, Button, Card, Drawer, EmptyState, ErrorState, Field, PageHeader, Select, SkeletonRows, Table, Td, Th, Tr, useConfirm, useToast } from '../../components/ui';
import { LangSwitcher, PublishControls, TrText, TrMarkdown, TranslationDots, completionOf } from '../../components/TranslatableFields';
import { StatusBadge } from '../../components/StatusBadge';

interface FaqRow {
  id: number; context: string; service_id: number | null; service?: { id: number; title: Translations } | null; question: Translations; answer: Translations;
  status: string; published_locales: Locale[]; sort_order: number; translation_status?: Partial<Record<Locale, boolean>>;
}

export default function Faqs() {
  const { t } = useT();
  const enumLabel = useEnumLabel();
  const { locale } = useAdminLocale();
  const meta = useMeta().data;
  const qc = useQueryClient();
  const toast = useToast();
  const { values: f, set } = useUrlFilters(['context', 'service_id', 'status'] as const);
  const [editing, setEditing] = useState<Partial<FaqRow> | null>(null);
  const key = ['admin', 'faqs', f];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<Paginated<FaqRow>>('admin/faqs', { ...f, per_page: 100 }), placeholderData: keepPreviousData });
  const rows = q.data?.data ?? [];
  const reorder = useMutation({
    mutationFn: (ids: number[]) => api.post('admin/reorder', { type: 'faqs', ids }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'faqs'] }); toast(t('cms.order_saved')); },
  });
  const move = (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= rows.length) return;
    const ids = rows.map((r) => r.id); [ids[i], ids[j]] = [ids[j], ids[i]];
    qc.setQueryData(key, { ...q.data!, data: ids.map((id) => rows.find((r) => r.id === id)!) });
    reorder.mutate(ids);
  };
  const contexts = meta?.faq_contexts ?? ['general', 'investment', 'service'];
  const canReorder = !!f.context && !f.status;
  const blank = (): Partial<FaqRow> => ({ context: f.context || 'general', service_id: f.service_id ? Number(f.service_id) : null, question: {}, answer: {}, status: 'draft', published_locales: [] });

  return (
    <div>
      <PageHeader title={t('nav.faqs')} subtitle={t('cms.faqs_subtitle')} actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setEditing(blank())}>{t('cms.new_faq')}</Button>} />
      <Card padded={false}>
        <div className="flex flex-wrap gap-2 border-b border-line p-3 dark:border-night-3">
          <Select className="w-auto" value={f.context} onChange={(e) => set({ context: e.target.value, service_id: '' })} aria-label={t('cms.fields.context')}>
            <option value="">{t('cms.all_contexts')}</option>
            {contexts.map((c) => <option key={c} value={c}>{enumLabel('faq_context', c)}</option>)}
          </Select>
          {f.context === 'service' && (
            <Select className="w-auto" value={f.service_id} onChange={(e) => set({ service_id: e.target.value })} aria-label={t('cms.fields.service_id')}>
              <option value="">{t('common.all')}</option>
              {meta?.services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </Select>
          )}
          <Select className="w-auto" value={f.status} onChange={(e) => set({ status: e.target.value })} aria-label={t('cms.status')}>
            <option value="">{t('common.all_statuses')}</option>
            {['draft', 'published', 'archived'].map((s) => <option key={s} value={s}>{t(`enums.content_status.${s}`)}</option>)}
          </Select>
          {!canReorder && rows.length > 1 && <p className="ms-auto self-center text-[11.5px] text-taupe dark:text-ivory/45">{t('cms.reorder_hint_context')}</p>}
        </div>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows cols={5} /> : !rows.length ? (
          <EmptyState icon={<HelpCircle className="h-5 w-5" />} title={t('cms.empty')} action={<Button variant="primary" onClick={() => setEditing(blank())}>{t('cms.new_faq')}</Button>} />
        ) : (
          <Table>
            <thead><tr>{canReorder && <Th className="w-20">{t('cms.order')}</Th>}<Th>{t('cms.fields.question')}</Th><Th className="hidden md:table-cell">{t('cms.fields.context')}</Th><Th className="hidden lg:table-cell">{t('cms.translations')}</Th><Th>{t('cms.status')}</Th><Th className="hidden lg:table-cell">{t('cms.published_in')}</Th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <Tr key={r.id} onClick={() => setEditing(r)}>
                  {canReorder && (
                    <Td>
                      <div className="flex" onClick={(e) => e.stopPropagation()}>
                        <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t('common.move_up')}><ArrowUp className="h-3.5 w-3.5" /></Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label={t('common.move_down')}><ArrowDown className="h-3.5 w-3.5" /></Button>
                      </div>
                    </Td>
                  )}
                  <Td><p className="line-clamp-2 max-w-xl font-medium">{pickTr(r.question, locale) ?? '—'}</p></Td>
                  <Td className="hidden md:table-cell">
                    <Badge tone={r.context === 'investment' ? 'sage' : r.context === 'service' ? 'sand' : 'neutral'}>{enumLabel('faq_context', r.context)}</Badge>
                    {r.service && <span className="ms-2 text-[12px] text-taupe">{pickTr(r.service.title, locale)}</span>}
                  </Td>
                  <Td className="hidden lg:table-cell"><TranslationDots status={r.translation_status} /></Td>
                  <Td><StatusBadge group="content_status" value={r.status} /></Td>
                  <Td className="hidden text-[12px] lg:table-cell">{(r.published_locales ?? []).map((l) => LOCALE_META[l]?.short).join(' · ') || '—'}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      {editing && <FaqDrawer initial={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function FaqDrawer({ initial, onClose }: { initial: Partial<FaqRow>; onClose: () => void }) {
  const { t } = useT();
  const enumLabel = useEnumLabel();
  const { locale } = useAdminLocale();
  const meta = useMeta().data;
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const [lang, setLang] = useState<Locale>(locale);
  const [v, setV] = useState<Partial<FaqRow>>(() => structuredClone(initial));
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const set = <K extends keyof FaqRow>(k: K, val: FaqRow[K]) => setV((x) => ({ ...x, [k]: val }));
  const completion = completionOf([v.question, v.answer]);
  const save = useMutation({
    mutationFn: () => {
      const body = { context: v.context, service_id: v.context === 'service' ? v.service_id : null, question: v.question, answer: v.answer, status: v.status, published_locales: v.published_locales };
      return v.id ? api.put(`admin/faqs/${v.id}`, body) : api.post('admin/faqs', body);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'faqs'] }); toast(t('common.saved')); onClose(); },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 422) {
        setErrors(e.errors);
        const l = Object.keys(e.errors).map((k) => k.split('.')[1]).find((x) => ['fr', 'ar', 'en', 'es'].includes(x)) as Locale | undefined;
        if (l) setLang(l);
      }
      toast((e as Error).message, 'error');
    },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`admin/faqs/${v.id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'faqs'] }); toast(t('common.deleted')); onClose(); },
  });
  return (
    <Drawer open onClose={onClose} title={v.id ? t('cms.edit_faq') : t('cms.new_faq')}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          {v.id ? <Button variant="ghost" className="text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />} onClick={async () => { if (await confirm({ title: t('cms.delete_title'), message: t('cms.delete_text'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(); }}>{t('common.delete')}</Button> : <span />}
          <div className="flex gap-2"><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button></div>
        </div>
      }>
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('cms.fields.context')} required>
            <Select value={v.context} onChange={(e) => set('context', e.target.value)}>
              {(meta?.faq_contexts ?? ['general', 'investment', 'service']).map((c) => <option key={c} value={c}>{enumLabel('faq_context', c)}</option>)}
            </Select>
          </Field>
          {v.context === 'service' && (
            <Field label={t('cms.fields.service_id')} required error={errors.service_id?.[0]}>
              <Select value={v.service_id ?? ''} onChange={(e) => set('service_id', e.target.value ? Number(e.target.value) : null)} invalid={!!errors.service_id}>
                <option value="">—</option>
                {meta?.services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
              </Select>
            </Field>
          )}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-line pt-4 dark:border-night-3">
          <span className="text-[13px] font-semibold">{t('cms.content')}</span>
          <LangSwitcher value={lang} onChange={setLang} completion={completion} />
        </div>
        <div key={lang} className="space-y-4">
          <TrText label={t('cms.fields.question')} lang={lang} required value={v.question} onChange={(x) => set('question', x)} error={errors[`question.${lang}`]?.[0]} />
          <TrMarkdown label={t('cms.fields.answer')} lang={lang} rows={7} value={v.answer} onChange={(x) => set('answer', x)} />
          {errors[`answer.${lang}`] && <p className="text-[12px] text-[#9b3d33]">{errors[`answer.${lang}`][0]}</p>}
        </div>
        <div className="border-t border-line pt-4 dark:border-night-3">
          <PublishControls status={v.status} onStatus={(s) => set('status', s)} locales={v.published_locales ?? []} onLocales={(l) => set('published_locales', l)} completion={completion} />
          {errors.published_locales && <p className="mt-2 text-[12px] text-[#9b3d33]">{errors.published_locales[0]}</p>}
        </div>
      </div>
    </Drawer>
  );
}
