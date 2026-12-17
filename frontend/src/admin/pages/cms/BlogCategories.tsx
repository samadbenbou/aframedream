import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { Locale } from '@/lib/locales';
import type { Paginated, Translations } from '@/lib/types';
import { useT } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { pickTr, slugify } from '../../core/utils';
import { Button, Card, EmptyState, ErrorState, Modal, PageHeader, SkeletonRows, Table, Td, Th, Tr, useConfirm, useToast } from '../../components/ui';
import { LangSwitcher, TrText, TranslationDots, completionOf } from '../../components/TranslatableFields';

interface Category { id: number; name: Translations; slug: Translations; sort_order: number; translation_status?: Partial<Record<Locale, boolean>>; posts_count?: number }

export default function BlogCategories() {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const key = ['admin', 'blog-categories'];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<Paginated<Category>>('admin/blog-categories', { per_page: 100 }).then((r) => r.data) });
  const rows = q.data ?? [];
  const reorder = useMutation({
    mutationFn: (ids: number[]) => api.post('admin/reorder', { type: 'blog-categories', ids }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast(t('cms.order_saved')); },
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.del(`admin/blog-categories/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast(t('common.deleted')); },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const move = (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= rows.length) return;
    const ids = rows.map((r) => r.id); [ids[i], ids[j]] = [ids[j], ids[i]];
    qc.setQueryData(key, ids.map((id) => rows.find((r) => r.id === id)!));
    reorder.mutate(ids);
  };

  return (
    <div>
      <PageHeader title={t('nav.blog_categories')} subtitle={t('cms.blog_categories_subtitle')}
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setEditing({ name: {}, slug: {} })}>{t('cms.new_category')}</Button>} />
      <Card padded={false}>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows cols={4} /> : !rows.length ? (
          <EmptyState icon={<Tags className="h-5 w-5" />} title={t('cms.empty')} action={<Button variant="primary" onClick={() => setEditing({ name: {}, slug: {} })}>{t('cms.new_category')}</Button>} />
        ) : (
          <Table>
            <thead><tr><Th className="w-20">{t('cms.order')}</Th><Th>{t('cms.fields.name')}</Th><Th className="hidden md:table-cell">{t('cms.translations')}</Th><Th className="hidden sm:table-cell">{t('cms.posts')}</Th><Th className="w-24" /></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <Tr key={r.id}>
                  <Td>
                    <div className="flex">
                      <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t('common.move_up')}><ArrowUp className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label={t('common.move_down')}><ArrowDown className="h-3.5 w-3.5" /></Button>
                    </div>
                  </Td>
                  <Td><p className="font-medium">{pickTr(r.name, locale) ?? '—'}</p><p className="text-[11.5px] text-taupe" dir="ltr">/{pickTr(r.slug, locale)}</p></Td>
                  <Td className="hidden md:table-cell"><TranslationDots status={r.translation_status} /></Td>
                  <Td className="hidden sm:table-cell">{r.posts_count ?? '—'}</Td>
                  <Td>
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="ghost" onClick={() => setEditing(r)} aria-label={t('common.edit')}><Pencil className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" onClick={async () => { if (await confirm({ title: t('cms.delete_title'), message: t('cms.delete_category_text'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(r.id); }} aria-label={t('common.delete')}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      {editing && <CategoryModal initial={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function CategoryModal({ initial, onClose }: { initial: Partial<Category>; onClose: () => void }) {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const qc = useQueryClient();
  const toast = useToast();
  const [lang, setLang] = useState<Locale>(locale);
  const [name, setName] = useState<Translations>(initial.name ?? {});
  const [slug, setSlug] = useState<Translations>(initial.slug ?? {});
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const save = useMutation({
    mutationFn: () => (initial.id ? api.put(`admin/blog-categories/${initial.id}`, { name, slug }) : api.post('admin/blog-categories', { name, slug })),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'blog-categories'] }); toast(t('common.saved')); onClose(); },
    onError: (e) => { if (e instanceof ApiError && e.status === 422) setErrors(e.errors); toast((e as Error).message, 'error'); },
  });
  return (
    <Modal open onClose={onClose} title={initial.id ? t('cms.edit_category') : t('cms.new_category')}
      footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button></>}>
      <div className="space-y-4">
        <LangSwitcher value={lang} onChange={setLang} completion={completionOf([name])} />
        <TrText label={t('cms.fields.name')} lang={lang} required value={name} onChange={setName} error={errors[`name.${lang}`]?.[0] ?? errors.name?.[0]} />
        <TrText label={t('cms.fields.slug')} lang={lang} value={slug} onChange={setSlug} hint={t('cms.slug_auto')} error={errors[`slug.${lang}`]?.[0]} />
        {!slug[lang] && name[lang] && <button type="button" className="text-[12px] text-taupe underline" onClick={() => setSlug({ ...slug, [lang]: slugify(name[lang] ?? '') })}>{t('cms.generate_slug')}</button>}
      </div>
    </Modal>
  );
}
