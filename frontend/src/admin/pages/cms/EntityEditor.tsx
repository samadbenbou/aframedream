import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, Save, Trash2, Wand2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { localePath, type Locale } from '@/lib/locales';
import type { Paginated, Translations, Wrapped } from '@/lib/types';
import { useBreadcrumbLabel } from '../../core/breadcrumbs';
import { useT } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { pickTr, slugify } from '../../core/utils';
import { Button, Card, CardHeader, Checkbox, ErrorState, Field, Input, PageHeader, Select, Skeleton, useConfirm, useToast } from '../../components/ui';
import { LangSwitcher, ObjectListEditor, PublishControls, StringListEditor, TrMarkdown, TrText, completionOf } from '../../components/TranslatableFields';
import { GalleryField, ImageField, type GalleryEntry } from '../../components/MediaLibrary';
import { IconPicker } from '../../components/IconPicker';
import { ENTITIES, type EntityConfig, type FieldDef } from './entities';

type Data = Record<string, any>;

export default function EntityEditor({ type }: { type: EntityConfig['type'] }) {
  const cfg = ENTITIES[type];
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const { t } = useT();
  const { locale: uiLocale } = useAdminLocale();
  const meta = useMeta().data;
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const [lang, setLang] = useState<Locale>(uiLocale);
  const [data, setData] = useState<Data | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [dirty, setDirty] = useState(false);

  const q = useQuery({ queryKey: ['admin', 'cms', type, 'detail', id], enabled: !isNew, queryFn: () => api.get<Wrapped<Data>>(`${cfg.endpoint}/${id}`).then((r) => r.data) });
  const categories = useQuery({
    queryKey: ['admin', 'blog-categories'], enabled: type === 'blog',
    queryFn: () => api.get<Paginated<{ id: number; name: Translations }> | { data: Array<{ id: number; name: Translations }> }>('admin/blog-categories', { per_page: 100 }).then((r) => r.data),
  });

  useEffect(() => {
    if (isNew && !data) setData({ ...structuredClone(cfg.defaults) });
    else if (q.data && (!data || !dirty)) setData(structuredClone(q.data));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew, q.data]);

  useBreadcrumbLabel(isNew ? t('common.new') : pickTr(data?.title as Translations, uiLocale) ?? null);

  useEffect(() => {
    if (!dirty) return;
    const fn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', fn);
    return () => window.removeEventListener('beforeunload', fn);
  }, [dirty]);

  const set = (key: string, value: unknown) => {
    setDirty(true);
    setData((d) => ({ ...(d ?? {}), [key]: value }));
  };
  const required = cfg.fields.filter((f) => (f.kind === 'tr-text' && f.required)).map((f) => f.key);
  const completion = useMemo(() => completionOf(required.map((k) => data?.[k] as Translations)), [data, required.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = useMutation({
    mutationFn: () => {
      const body = { ...data };
      delete body.translation_status;
      return isNew ? api.post<Wrapped<Data>>(cfg.endpoint, body) : api.put<Wrapped<Data>>(`${cfg.endpoint}/${id}`, body);
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admin', 'cms', type] });
      qc.invalidateQueries({ queryKey: ['admin', 'meta'] });
      setErrors({});
      setDirty(false);
      toast(t('common.saved'));
      if (isNew) navigate(`/admin/content/${type}/${res.data.id}`, { replace: true });
      else setData(structuredClone(res.data));
    },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 422) {
        setErrors(e.errors);
        const firstLocale = Object.keys(e.errors).map((k) => k.split('.')[1]).find((l) => ['fr', 'ar', 'en', 'es'].includes(l)) as Locale | undefined;
        if (firstLocale) setLang(firstLocale);
        toast(t('validation.fix_errors'), 'error');
      } else toast((e as Error).message, 'error');
    },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`${cfg.endpoint}/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'cms', type] }); toast(t('common.deleted')); setDirty(false); navigate(`/admin/content/${type}`); },
    onError: (e) => toast((e as Error).message, 'error'),
  });

  if (!isNew && q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!data) return <div className="space-y-4"><Skeleton className="h-10 w-1/3" /><Skeleton className="h-96" /></div>;

  const fieldErr = (key: string) => errors[`${key}.${lang}`]?.[0] ?? errors[key]?.[0];
  const slugFor = (l: Locale) => (data.slug as Translations | undefined)?.[l];
  const previewUrl = slugFor(lang) ? `${localePath(lang, cfg.publicPage, slugFor(lang))}?preview=1` : null;
  const label = (key: string) => t(`cms.fields.${key}`);

  const renderField = (f: FieldDef) => {
    const v = data[f.key];
    switch (f.kind) {
      case 'tr-text':
        return (
          <div key={f.key} className="relative">
            <TrText label={label(f.key)} lang={lang} required={f.required} value={v} onChange={(nv) => set(f.key, nv)} error={fieldErr(f.key)} hint={f.slug ? t('cms.slug_hint') : undefined} dir={f.slug ? 'auto' : undefined} />
            {f.slug && (
              <button type="button" className="absolute end-0 top-0 inline-flex items-center gap-1 text-[11.5px] text-taupe hover:text-charcoal dark:text-ivory/55"
                onClick={() => {
                  const title = (data.title as Translations | undefined)?.[lang] ?? (data.title as Translations | undefined)?.en ?? (data.title as Translations | undefined)?.fr ?? '';
                  set('slug', { ...(v ?? {}), [lang]: slugify(lang === 'ar' ? (data.title as Translations | undefined)?.en ?? title : title) });
                }}>
                <Wand2 className="h-3 w-3" />{t('cms.generate_slug')}
              </button>
            )}
          </div>
        );
      case 'tr-textarea':
        return <TrText key={f.key} multiline rows={f.rows} label={label(f.key)} lang={lang} value={v} onChange={(nv) => set(f.key, nv)} error={fieldErr(f.key)} hint={f.hint} />;
      case 'tr-markdown':
        return <TrMarkdown key={f.key} label={label(f.key)} lang={lang} rows={f.rows} value={v} onChange={(nv) => set(f.key, nv)} />;
      case 'tr-list':
        return (
          <Field key={f.key} label={<>{label(f.key)} <span className="ms-1 text-[10.5px] font-semibold text-taupe-light">{lang.toUpperCase()}</span></>}>
            <StringListEditor lang={lang} value={((v as Translations<string[]>)?.[lang] ?? []) as string[]} onChange={(arr) => set(f.key, { ...(v ?? {}), [lang]: arr })} />
          </Field>
        );
      case 'tr-objects':
        return (
          <Field key={f.key} label={<>{label(f.key)} <span className="ms-1 text-[10.5px] font-semibold text-taupe-light">{lang.toUpperCase()}</span></>}>
            <ObjectListEditor lang={lang} fields={f.fields.map((x) => ({ ...x, label: t(`cms.fields.${f.key}_${x.key}`) }))}
              value={((v as Translations<Array<Record<string, string>>>)?.[lang] ?? []) as Array<Record<string, string>>}
              onChange={(arr) => set(f.key, { ...(v ?? {}), [lang]: arr })} />
          </Field>
        );
      case 'image':
        return <ImageField key={f.key} label={label(f.key)} folder={f.folder} value={v as string | null} onChange={(nv) => set(f.key, nv)} />;
      case 'gallery':
        return <GalleryField key={f.key} label={label(f.key)} folder={f.folder} value={(v as GalleryEntry[]) ?? []} onChange={(nv) => set(f.key, nv)} />;
      case 'icon':
        return <Field key={f.key} label={label(f.key)}><IconPicker value={v as string} onChange={(nv) => set(f.key, nv)} /></Field>;
      case 'number':
        return <Field key={f.key} label={label(f.key)} error={fieldErr(f.key)}><Input type="number" min={f.min} max={f.max} value={(v as number | null) ?? ''} onChange={(e) => set(f.key, e.target.value === '' ? null : Number(e.target.value))} /></Field>;
      case 'service':
        return <Field key={f.key} label={label(f.key)}><Select value={(v as number | null) ?? ''} onChange={(e) => set(f.key, e.target.value ? Number(e.target.value) : null)}><option value="">—</option>{meta?.services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</Select></Field>;
      case 'category':
        return <Field key={f.key} label={label(f.key)}><Select value={(v as number | null) ?? ''} onChange={(e) => set(f.key, e.target.value ? Number(e.target.value) : null)}><option value="">—</option>{(categories.data ?? []).map((c) => <option key={c.id} value={c.id}>{pickTr(c.name, uiLocale)}</option>)}</Select></Field>;
      case 'datetime':
        return <Field key={f.key} label={label(f.key)} hint={t('cms.published_at_hint')}><Input type="datetime-local" value={typeof v === 'string' ? v.slice(0, 16) : ''} onChange={(e) => set(f.key, e.target.value || null)} /></Field>;
      case 'checkbox':
        return <Checkbox key={f.key} label={label(f.key)} checked={!!v} onChange={(c) => set(f.key, c)} />;
    }
  };

  const contentFields = cfg.fields.filter((f) => f.kind.startsWith('tr-') && !('group' in f && f.group === 'seo'));
  const seoFields = cfg.fields.filter((f) => 'group' in f && f.group === 'seo');
  const sideFields = cfg.fields.filter((f) => !f.kind.startsWith('tr-'));

  return (
    <div>
      <PageHeader
        back={<Link to={`/admin/content/${type}`} className="mb-2 inline-flex items-center gap-1 text-[12.5px] text-taupe hover:text-charcoal dark:text-ivory/55"><ArrowLeft className="flip-rtl h-3.5 w-3.5" />{t(`nav.${type}`)}</Link>}
        title={isNew ? t(`cms.new_${type}`) : pickTr(data.title as Translations, uiLocale) ?? t('cms.untitled')}
        subtitle={dirty ? t('cms.unsaved') : undefined}
        actions={
          <>
            {!isNew && previewUrl && <a href={previewUrl} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-2 rounded-md border border-line bg-white px-4 text-[13.5px] hover:bg-ivory dark:border-night-3 dark:bg-night-2"><ExternalLink className="h-4 w-4" />{t('cms.preview_lang', { lang: lang.toUpperCase() })}</a>}
            <Button variant="primary" icon={<Save className="h-4 w-4" />} loading={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button>
          </>
        }
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <Card>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[14.5px] font-semibold">{t('cms.content')}</h2>
                <p className="text-[12.5px] text-taupe dark:text-ivory/55">{t('cms.content_help')}</p>
              </div>
              <LangSwitcher value={lang} onChange={setLang} completion={completion} />
            </div>
            <div className="space-y-5" key={lang}>{contentFields.map(renderField)}</div>
          </Card>
          {seoFields.length > 0 && (
            <Card>
              <CardHeader title={t('cms.seo')} subtitle={t('cms.seo_help')} actions={<LangSwitcher value={lang} onChange={setLang} />} />
              <div className="space-y-4">{seoFields.map(renderField)}</div>
            </Card>
          )}
        </div>
        <aside className="space-y-5">
          <Card>
            <CardHeader title={t('cms.publishing')} />
            <PublishControls status={data.status as string} onStatus={(s) => set('status', s)} locales={(data.published_locales as Locale[]) ?? []} onLocales={(l) => set('published_locales', l)} completion={completion} />
          </Card>
          <Card>
            <CardHeader title={t('cms.settings')} />
            <div className="space-y-4">{sideFields.map(renderField)}</div>
          </Card>
          {!isNew && (
            <Button variant="ghost" className="text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />}
              onClick={async () => { if (await confirm({ title: t('cms.delete_title'), message: t('cms.delete_text'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(); }}>
              {t('cms.delete')}
            </Button>
          )}
        </aside>
      </div>
    </div>
  );
}
