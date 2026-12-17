import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { ArrowDown, ArrowLeft, ArrowUp, Eye, EyeOff, ExternalLink, Plus, Save } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { LOCALES, LOCALE_META, localePath, PAGE_SEGMENTS, type Locale, type PageKey } from '@/lib/locales';
import { useBreadcrumbLabel } from '../../core/breadcrumbs';
import { useT } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { dateTime } from '../../core/format';
import { Badge, Button, Card, CardHeader, ErrorState, Field, Input, PageHeader, Select, Skeleton, Textarea, Toggle, useToast } from '../../components/ui';
import { LangSwitcher, MarkdownEditor, ObjectListEditor, StringListEditor, TranslationDots } from '../../components/TranslatableFields';
import { ImageField, GalleryField, type GalleryEntry } from '../../components/MediaLibrary';

type Json = Record<string, any>;
export interface PageSectionAdmin {
  id: number; page: string; key: string; content: Partial<Record<Locale, Json>>; data: Json; data_urls?: Json; sort_order: number;
  is_active: boolean; published_locales: Locale[]; translation_status: Partial<Record<Locale, boolean>>; updated_at: string | null;
}

const STANDARD_KEYS = ['eyebrow', 'title', 'subtitle', 'body', 'cta_primary', 'cta_secondary', 'cta_tertiary'];
const SEO_KEYS = ['seo_title', 'seo_description'];
const LINK_TARGETS = ['services', 'projects', 'investment', 'about', 'contact', 'quote', 'guide', 'blog', 'home', 'privacy', 'whatsapp', 'phone', 'email'];
const isImageKey = (k: string) => /(^|_)(image|poster|og_image|background)$/.test(k);
const isImagesKey = (k: string) => /(^|_)images$/.test(k);
const isLinkKey = (k: string) => /_link$/.test(k) || k === 'link';
const isLong = (k: string, v: unknown) => k === 'body' || k.endsWith('_body') || k === 'legal' || (typeof v === 'string' && v.length > 140);

export default function PageEditor() {
  const { page = '' } = useParams();
  const { t } = useT();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin', 'pages', page], queryFn: () => api.get<{ data: PageSectionAdmin[] }>(`admin/pages/${page}`).then((r) => r.data) });
  const [activeId, setActiveId] = useState<number | null>(null);
  useBreadcrumbLabel(t(`pages.names.${page}`, { defaultValue: page }));
  const toast = useToast();
  const sections = q.data ?? [];
  const active = sections.find((s) => s.id === activeId) ?? sections[0];

  const reorder = useMutation({
    mutationFn: (ids: number[]) => api.post('admin/reorder', { type: 'page-sections', ids }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'pages', page] }); toast(t('cms.order_saved')); },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= sections.length) return;
    const ids = sections.map((s) => s.id);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    qc.setQueryData(['admin', 'pages', page], ids.map((id) => sections.find((s) => s.id === id)!));
    reorder.mutate(ids);
  };

  return (
    <div>
      <PageHeader
        back={<Link to="/admin/content/pages" className="mb-2 inline-flex items-center gap-1 text-[12.5px] text-taupe hover:text-charcoal dark:text-ivory/55"><ArrowLeft className="flip-rtl h-3.5 w-3.5" />{t('nav.pages')}</Link>}
        title={t(`pages.names.${page}`, { defaultValue: page })} subtitle={t('cms.page_editor_help')}
      />
      {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? (
        <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]"><Skeleton className="h-80" /><Skeleton className="h-[480px]" /></div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
          <Card padded={false} className="h-max lg:sticky lg:top-20">
            <p className="border-b border-line px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-taupe dark:border-night-3 dark:text-ivory/50">{t('cms.sections')}</p>
            <ul className="p-1.5">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <div className={clsx('group flex items-center gap-1 rounded-md pe-1', active?.id === s.id ? 'bg-ivory dark:bg-night-3' : 'hover:bg-ivory/60 dark:hover:bg-night-3/60')}>
                    <button type="button" onClick={() => setActiveId(s.id)} className="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2 text-start" aria-current={active?.id === s.id}>
                      {s.is_active ? <Eye className="h-3.5 w-3.5 shrink-0 text-sage" aria-label={t('cms.active')} /> : <EyeOff className="h-3.5 w-3.5 shrink-0 text-taupe-light" aria-label={t('cms.inactive')} />}
                      <span className="truncate text-[13px] font-medium">{t(`pages.sections.${s.key}`, { defaultValue: s.key })}</span>
                    </button>
                    <TranslationDots status={s.translation_status} />
                    <div className="flex opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                      <button type="button" className="rounded p-1 text-taupe hover:text-charcoal disabled:opacity-30 dark:hover:text-ivory" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t('common.move_up')}><ArrowUp className="h-3 w-3" /></button>
                      <button type="button" className="rounded p-1 text-taupe hover:text-charcoal disabled:opacity-30 dark:hover:text-ivory" disabled={i === sections.length - 1} onClick={() => move(i, 1)} aria-label={t('common.move_down')}><ArrowDown className="h-3 w-3" /></button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          {active && <SectionEditor key={active.id} section={active} page={page} />}
        </div>
      )}
    </div>
  );
}

function SectionEditor({ section, page }: { section: PageSectionAdmin; page: string }) {
  const { t } = useT();
  const { locale: uiLocale } = useAdminLocale();
  const toast = useToast();
  const qc = useQueryClient();
  const [lang, setLang] = useState<Locale>(uiLocale);
  const [content, setContent] = useState<Partial<Record<Locale, Json>>>(() => structuredClone(section.content ?? {}));
  const [data, setData] = useState<Json>(() => structuredClone(section.data ?? {}));
  const [isActive, setIsActive] = useState(section.is_active);
  const [locales, setLocales] = useState<Locale[]>(section.published_locales ?? []);
  const [dirty, setDirty] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newDataKey, setNewDataKey] = useState('');
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!dirty) return;
    const fn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', fn);
    return () => window.removeEventListener('beforeunload', fn);
  }, [dirty]);

  // Union of keys across languages keeps every language editable with the same structure.
  const keys = useMemo(() => {
    const all = new Set<string>();
    for (const l of LOCALES) Object.keys(content[l] ?? {}).forEach((k) => all.add(k));
    const base = STANDARD_KEYS.filter((k) => all.has(k) || ['title'].includes(k));
    const extra = [...all].filter((k) => !STANDARD_KEYS.includes(k) && !SEO_KEYS.includes(k));
    return { main: [...base, ...extra], seo: SEO_KEYS.filter((k) => all.has(k) || section.key === 'hero') };
  }, [content, section.key]);

  const completion = useMemo(() => Object.fromEntries(LOCALES.map((l) => [l, Object.values(content[l] ?? {}).some((v) => v !== null && v !== '' && !(Array.isArray(v) && !v.length))])) as Record<Locale, boolean>, [content]);

  const setField = (k: string, v: unknown) => {
    setDirty(true);
    setContent((c) => ({ ...c, [lang]: { ...(c[lang] ?? {}), [k]: v } }));
  };
  const setDataField = (k: string, v: unknown) => { setDirty(true); setData((d) => ({ ...d, [k]: v })); };

  // Shape for list keys (e.g. items) is taken from whichever language has data.
  const shapeOf = (k: string): unknown => {
    for (const l of [lang, ...LOCALES]) { const v = content[l]?.[k]; if (v !== undefined && v !== null) return v; }
    return undefined;
  };

  const save = useMutation({
    mutationFn: () => api.put<{ data: PageSectionAdmin }>(`admin/page-sections/${section.id}`, { content, data, is_active: isActive, published_locales: locales }),
    onSuccess: (res) => {
      qc.setQueryData<PageSectionAdmin[]>(['admin', 'pages', page], (old) => old?.map((s) => (s.id === section.id ? res.data : s)));
      setDirty(false); setErrors({});
      toast(t('common.saved'));
    },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 422) setErrors(e.errors);
      toast((e as Error).message, 'error');
    },
  });

  const previewPage: PageKey = (page in PAGE_SEGMENTS ? page : 'home') as PageKey;

  const renderContent = (k: string) => {
    const v = content[lang]?.[k];
    const shape = shapeOf(k);
    const lbl = t(`cms.section_fields.${k}`, { defaultValue: k.replace(/_/g, ' ') });
    const err = errors[`content.${lang}.${k}`]?.[0];
    if (Array.isArray(shape)) {
      const first = shape.find((x) => x !== null && x !== undefined);
      if (first && typeof first === 'object') {
        const fieldKeys = [...new Set(shape.flatMap((x) => (x && typeof x === 'object' ? Object.keys(x) : [])))];
        return (
          <Field key={k} label={lbl}>
            <ObjectListEditor lang={lang} value={(Array.isArray(v) ? v : []) as Array<Record<string, string>>} onChange={(nv) => setField(k, nv)}
              fields={fieldKeys.map((fk) => ({ key: fk, label: t(`cms.section_fields.${fk}`, { defaultValue: fk }), multiline: fk === 'text' || fk === 'body' }))} />
          </Field>
        );
      }
      return <Field key={k} label={lbl}><StringListEditor lang={lang} value={(Array.isArray(v) ? v : []) as string[]} onChange={(nv) => setField(k, nv)} /></Field>;
    }
    if (shape && typeof shape === 'object') {
      return <JsonField key={k} label={lbl} value={v ?? {}} onChange={(nv) => setField(k, nv)} dir={LOCALE_META[lang].dir} />;
    }
    if (k === 'body' || k.endsWith('_body') || k === 'content') {
      return <MarkdownEditor key={k} label={lbl} lang={lang} rows={k === 'content' ? 22 : 8} value={(v as string) ?? ''} onChange={(nv) => setField(k, nv)} />;
    }
    return (
      <Field key={k} label={lbl} error={err}>
        {isLong(k, v)
          ? <Textarea rows={3} dir={LOCALE_META[lang].dir} lang={lang} value={(v as string) ?? ''} onChange={(e) => setField(k, e.target.value)} />
          : <Input dir={LOCALE_META[lang].dir} lang={lang} value={(v as string) ?? ''} onChange={(e) => setField(k, e.target.value)} />}
      </Field>
    );
  };

  const renderData = (k: string) => {
    const v = data[k];
    const lbl = t(`cms.section_fields.${k}`, { defaultValue: k.replace(/_/g, ' ') });
    if (isImageKey(k)) return <ImageField key={k} label={lbl} folder="pages" value={(v as string) ?? null} onChange={(nv) => setDataField(k, nv)} />;
    if (isImagesKey(k)) {
      const list: GalleryEntry[] = Array.isArray(v) ? v.map((x: unknown) => (typeof x === 'string' ? { path: x } : (x as GalleryEntry))) : [];
      return <GalleryField key={k} label={lbl} folder="pages" value={list} onChange={(nv) => setDataField(k, nv)} />;
    }
    if (isLinkKey(k)) {
      const known = LINK_TARGETS.includes(String(v ?? ''));
      return (
        <Field key={k} label={lbl} hint={t('cms.link_hint')}>
          <div className="flex gap-2">
            <Select className="w-44" value={known ? String(v) : v ? '__custom' : ''} onChange={(e) => setDataField(k, e.target.value === '__custom' ? 'https://' : e.target.value || null)}>
              <option value="">—</option>
              {LINK_TARGETS.map((x) => <option key={x} value={x}>{t(`cms.link_targets.${x}`, { defaultValue: x })}</option>)}
              <option value="__custom">{t('cms.link_targets.custom')}</option>
            </Select>
            {!known && v ? <Input dir="ltr" value={String(v)} onChange={(e) => setDataField(k, e.target.value)} /> : null}
          </div>
        </Field>
      );
    }
    if (typeof v === 'boolean') return <Toggle key={k} label={lbl} checked={v} onChange={(nv) => setDataField(k, nv)} />;
    if (v !== null && typeof v === 'object') return <JsonField key={k} label={lbl} value={v} onChange={(nv) => setDataField(k, nv)} />;
    return <Field key={k} label={lbl}><Input dir="ltr" value={v === null || v === undefined ? '' : String(v)} onChange={(e) => setDataField(k, typeof v === 'number' && e.target.value !== '' && !isNaN(Number(e.target.value)) ? Number(e.target.value) : e.target.value)} /></Field>;
  };

  return (
    <div className="space-y-5">
      <Card>
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[16px] font-semibold">{t(`pages.sections.${section.key}`, { defaultValue: section.key })}</h2>
              <Badge tone={isActive ? 'success' : 'neutral'}>{isActive ? t('cms.active') : t('cms.inactive')}</Badge>
              {dirty && <Badge tone="warning">{t('cms.unsaved')}</Badge>}
            </div>
            <p className="mt-0.5 text-[12px] text-taupe dark:text-ivory/50"><code dir="ltr">{section.page}.{section.key}</code> · {t('common.updated')} {dateTime(section.updated_at, uiLocale)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a href={`${localePath(lang, previewPage)}?preview=1`} target="_blank" rel="noopener" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line px-3 text-[13px] hover:bg-ivory dark:border-night-3 dark:hover:bg-night-3"><ExternalLink className="h-3.5 w-3.5" />{t('cms.preview_lang', { lang: lang.toUpperCase() })}</a>
            <Button variant="primary" icon={<Save className="h-4 w-4" />} loading={save.isPending} disabled={!dirty} onClick={() => save.mutate()}>{t('common.save')}</Button>
          </div>
        </div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-md border border-line bg-ivory/50 p-3 dark:border-night-3 dark:bg-night/40">
          <Toggle checked={isActive} onChange={(v) => { setIsActive(v); setDirty(true); }} label={t('cms.section_visible')} />
          <div className="flex flex-wrap items-center gap-3" role="group" aria-label={t('cms.published_in')}>
            <span className="text-[12px] text-taupe dark:text-ivory/55">{t('cms.published_in')}:</span>
            {LOCALES.map((l) => (
              <label key={l} className="inline-flex items-center gap-1.5 text-[12.5px]">
                <input type="checkbox" className="h-3.5 w-3.5 accent-taupe" checked={locales.includes(l)}
                  onChange={(e) => { setDirty(true); setLocales(e.target.checked ? [...locales, l] : locales.filter((x) => x !== l)); }} />
                {LOCALE_META[l].short}
                {!completion[l] && <span className="text-[10px] text-[#b26b1f]" title={t('cms.missing_translation')}>!</span>}
              </label>
            ))}
          </div>
        </div>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-[13.5px] font-semibold">{t('cms.content')}</h3>
          <LangSwitcher value={lang} onChange={setLang} completion={completion} />
        </div>
        <div className="space-y-4" key={lang}>
          {keys.main.map(renderContent)}
          {keys.seo.length > 0 && (
            <div className="space-y-4 rounded-md border border-dashed border-line p-4 dark:border-night-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-taupe dark:text-ivory/50">{t('cms.seo')}</p>
              {keys.seo.map(renderContent)}
            </div>
          )}
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const k = newKey.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_'); if (k) { setField(k, ''); setNewKey(''); } }}>
            <Input value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder={t('cms.add_field_placeholder')} dir="ltr" className="h-9 max-w-xs text-[12.5px]" aria-label={t('cms.add_field')} />
            <Button type="submit" size="sm" variant="ghost" icon={<Plus className="h-3.5 w-3.5" />}>{t('cms.add_field')}</Button>
          </form>
        </div>
      </Card>
      <Card>
        <CardHeader title={t('cms.section_data')} subtitle={t('cms.section_data_help')} />
        <div className="grid gap-4 md:grid-cols-2">
          {Object.keys(data).length ? Object.keys(data).map(renderData) : <p className="text-[12.5px] text-taupe md:col-span-2">{t('cms.no_section_data')}</p>}
        </div>
        <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); const k = newDataKey.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_'); if (k) { setDataField(k, null); setNewDataKey(''); } }}>
          <Input value={newDataKey} onChange={(e) => setNewDataKey(e.target.value)} placeholder="image, video, cta_primary_link…" dir="ltr" className="h-9 max-w-xs text-[12.5px]" aria-label={t('cms.add_field')} />
          <Button type="submit" size="sm" variant="ghost" icon={<Plus className="h-3.5 w-3.5" />}>{t('cms.add_field')}</Button>
        </form>
      </Card>
    </div>
  );
}

/** Raw JSON editor for nested structures that have no dedicated UI. */
function JsonField({ label, value, onChange, dir }: { label: string; value: unknown; onChange: (v: unknown) => void; dir?: 'ltr' | 'rtl' }) {
  const { t } = useT();
  const [text, setText] = useState(() => JSON.stringify(value, null, 2));
  const [error, setError] = useState<string | null>(null);
  return (
    <Field label={label} error={error ?? undefined} hint={t('cms.json_hint')}>
      <Textarea rows={6} dir={dir ?? 'ltr'} className="font-mono text-[12px]" value={text}
        onChange={(e) => {
          setText(e.target.value);
          try { onChange(JSON.parse(e.target.value)); setError(null); } catch { setError(t('cms.invalid_json')); }
        }} />
    </Field>
  );
}
