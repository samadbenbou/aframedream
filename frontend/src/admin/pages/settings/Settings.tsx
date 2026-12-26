import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Building2, FileText, Globe2, Phone, Save, Search, Share2, ShieldCheck } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { LOCALE_META, type Locale } from '@/lib/locales';
import { useT } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { Badge, Button, Card, CardHeader, ErrorState, Field, Input, PageHeader, Select, Skeleton, Tabs, Textarea, useToast } from '../../components/ui';
import { LangSwitcher } from '../../components/TranslatableFields';
import { ImageField } from '../../components/MediaLibrary';

type SettingValue = string | number | null | Partial<Record<Locale, string | null>>;
interface SettingRow { value: SettingValue; group: string; is_translatable: boolean; is_public?: boolean }
type Kind = 'text' | 'email' | 'url' | 'tel' | 'number' | 'textarea' | 'image' | 'currency' | 'notice_target';

const GROUPS: Array<{ key: string; icon: typeof Phone; sections: Array<{ key: string; fields: Array<[string, Kind]> }> }> = [
  { key: 'contact', icon: Phone, sections: [{ key: 'contact', fields: [['contact.email', 'email'], ['contact.phone', 'tel'], ['contact.phone_display', 'tel'], ['contact.whatsapp', 'tel'], ['contact.address', 'text'], ['contact.opening_hours', 'text'], ['contact.map_url', 'url'], ['contact.booking_url', 'url']] }] },
  { key: 'social', icon: Share2, sections: [{ key: 'social', fields: [['social.handle', 'text'], ['social.instagram', 'url'], ['social.tiktok', 'url'], ['social.youtube', 'url'], ['social.facebook', 'url'], ['social.linkedin', 'url']] }] },
  { key: 'company', icon: Building2, sections: [
    { key: 'brand', fields: [['company.name', 'text'], ['company.tagline', 'text'], ['company.description', 'textarea']] },
    { key: 'legal', fields: [['company.legal_name', 'text'], ['company.legal_form', 'text'], ['company.capital', 'text'], ['company.address', 'text'], ['company.ice', 'text'], ['company.rc', 'text'], ['company.if', 'text'], ['company.patente', 'text'], ['company.cnss', 'text']] },
    { key: 'bank', fields: [['company.bank_name', 'text'], ['company.bank_rib', 'text'], ['company.bank_swift', 'text']] },
  ] },
  { key: 'documents', icon: FileText, sections: [
    { key: 'documents', fields: [['documents.currency', 'currency'], ['documents.tax_rate', 'number'], ['documents.quote_validity_days', 'number'], ['documents.payment_terms_days', 'number'], ['referrals.reward', 'number']] },
    { key: 'documents_texts', fields: [['documents.quote_terms', 'textarea'], ['documents.invoice_terms', 'textarea'], ['documents.footer_note', 'textarea']] },
  ] },
  { key: 'notice', icon: Bell, sections: [{ key: 'notice', fields: [['notice.title', 'text'], ['notice.button', 'text'], ['notice.text', 'text'], ['notice.target', 'notice_target']] }] },
  { key: 'seo', icon: Search, sections: [{ key: 'seo', fields: [['seo.default_title', 'text'], ['seo.default_description', 'textarea'], ['seo.og_image', 'image']] }] },
  { key: 'privacy', icon: ShieldCheck, sections: [{ key: 'privacy', fields: [['privacy.version', 'text']] }] },
];
const NOTICE_TARGETS = ['guide', 'meeting', 'investment', 'quote', 'services', 'projects', 'blog', 'contact'];
const WIDE: Kind[] = ['textarea', 'image'];

export default function Settings() {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const toast = useToast();
  const qc = useQueryClient();
  const [tab, setTab] = useState('contact');
  const [lang, setLang] = useState<Locale>(locale);
  const q = useQuery({ queryKey: ['admin', 'settings'], queryFn: () => api.get<{ data: Record<string, SettingRow> }>('admin/settings').then((r) => r.data) });
  const [values, setValues] = useState<Record<string, SettingValue>>({});
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (q.data && !dirty.size) setValues(Object.fromEntries(Object.entries(q.data).map(([k, v]) => [k, v.value])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.data]);
  useEffect(() => {
    if (!dirty.size) return;
    const fn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', fn);
    return () => window.removeEventListener('beforeunload', fn);
  }, [dirty.size]);

  const set = (key: string, v: SettingValue) => {
    setValues((x) => ({ ...x, [key]: v }));
    setDirty((d) => new Set(d).add(key));
  };
  const dirtyByGroup = useMemo(() => {
    const out: Record<string, number> = {};
    for (const g of GROUPS) out[g.key] = g.sections.flatMap((s) => s.fields).filter(([k]) => dirty.has(k)).length;
    return out;
  }, [dirty]);

  const save = useMutation({
    mutationFn: () => api.put<{ data: Record<string, SettingRow> }>('admin/settings', { settings: Object.fromEntries([...dirty].map((k) => [k, values[k] === '' ? null : values[k]])) }),
    onSuccess: () => {
      setDirty(new Set()); setErrors({});
      qc.invalidateQueries({ queryKey: ['admin', 'settings'] });
      qc.invalidateQueries({ queryKey: ['admin', 'meta'] });
      toast(t('settings.saved'));
    },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 422) {
        const mapped: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(e.errors)) {
          const [field, l] = k.split('.');
          const key = field.replace(/__/g, '.');
          mapped[l ? `${key}.${l}` : key] = msgs[0];
        }
        setErrors(mapped);
        const first = Object.keys(mapped)[0]?.split('.').slice(0, 2).join('.');
        const firstLocale = Object.keys(mapped)[0]?.split('.')[2] as Locale | undefined;
        if (firstLocale) setLang(firstLocale);
        const grp = GROUPS.find((g) => g.sections.some((s) => s.fields.some(([fk]) => fk === first)));
        if (grp) setTab(grp.key);
      }
      toast((e as Error).message, 'error');
    },
  });

  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const group = GROUPS.find((g) => g.key === tab)!;
  const anyTranslatable = group.sections.some((s) => s.fields.some(([k]) => q.data?.[k]?.is_translatable));

  const renderField = (key: string, kind: Kind) => {
    const meta = q.data?.[key];
    const label = t(`settings.fields.${key.replace('.', '_')}`, { defaultValue: key });
    const hint = t(`settings.hints.${key.replace('.', '_')}`, { defaultValue: '' }) || undefined;
    if (meta?.is_translatable) {
      const tv = (values[key] && typeof values[key] === 'object' ? values[key] : {}) as Partial<Record<Locale, string | null>>;
      const err = errors[`${key}.${lang}`];
      const control = kind === 'textarea'
        ? <Textarea rows={4} dir={LOCALE_META[lang].dir} lang={lang} value={tv[lang] ?? ''} onChange={(e) => set(key, { ...tv, [lang]: e.target.value })} invalid={!!err} />
        : <Input dir={LOCALE_META[lang].dir} lang={lang} value={tv[lang] ?? ''} onChange={(e) => set(key, { ...tv, [lang]: e.target.value })} invalid={!!err} />;
      return (
        <Field key={key} label={<>{label} <Badge tone="sand" className="ms-1 !py-0 text-[10px]">{LOCALE_META[lang].short}</Badge></>} hint={hint} error={err} className={WIDE.includes(kind) ? 'sm:col-span-2' : undefined}>
          {control}
        </Field>
      );
    }
    const v = values[key] as string | number | null | undefined;
    const err = errors[key];
    if (kind === 'image') return <div key={key} className="sm:col-span-2"><ImageField label={label} folder="general" value={(v as string) ?? null} onChange={(x) => set(key, x)} /></div>;
    if (kind === 'currency') return <Field key={key} label={label} error={err}><Select value={(v as string) ?? 'MAD'} onChange={(e) => set(key, e.target.value)}>{['MAD', 'EUR', 'USD'].map((c) => <option key={c}>{c}</option>)}</Select></Field>;
    if (kind === 'notice_target') return <Field key={key} label={label} error={err}><Select value={(v as string) ?? 'guide'} onChange={(e) => set(key, e.target.value)}>{NOTICE_TARGETS.map((k) => <option key={k} value={k}>{t(`settings.notice_targets.${k}`)}</option>)}</Select></Field>;
    if (kind === 'textarea') return <Field key={key} label={label} hint={hint} error={err} className="sm:col-span-2"><Textarea rows={4} dir="auto" value={(v as string) ?? ''} onChange={(e) => set(key, e.target.value)} /></Field>;
    return (
      <Field key={key} label={label} hint={hint} error={err}>
        <Input type={kind === 'number' ? 'number' : kind === 'email' ? 'email' : kind === 'url' ? 'url' : 'text'} inputMode={kind === 'tel' ? 'tel' : undefined}
          dir={['email', 'url', 'tel', 'number'].includes(kind) ? 'ltr' : 'auto'} step={key === 'documents.tax_rate' ? '0.01' : undefined}
          placeholder={kind === 'url' ? 'https://' : undefined} invalid={!!err}
          value={v ?? ''} onChange={(e) => set(key, kind === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value)} />
      </Field>
    );
  };

  return (
    <div>
      <PageHeader title={t('nav.settings')} subtitle={t('settings.subtitle')}
        actions={<Button variant="primary" icon={<Save className="h-4 w-4" />} disabled={!dirty.size} loading={save.isPending} onClick={() => save.mutate()}>{dirty.size ? t('settings.save_n', { count: dirty.size }) : t('common.save')}</Button>} />
      <Tabs scroll className="mb-5" value={tab} onChange={setTab}
        tabs={GROUPS.map((g) => ({ value: g.key, label: <span className="inline-flex items-center gap-1.5"><g.icon className="h-3.5 w-3.5" />{t(`settings.groups.${g.key}`)}</span>, badge: dirtyByGroup[g.key] || undefined }))} />
      {q.isLoading ? <Skeleton className="h-96" /> : (
        <div className="space-y-5">
          {anyTranslatable && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-white px-4 py-2.5 dark:border-night-3 dark:bg-night-2">
              <p className="inline-flex items-center gap-2 text-[12.5px] text-taupe dark:text-ivory/60"><Globe2 className="h-4 w-4" />{t('settings.translatable_help')}</p>
              <LangSwitcher value={lang} onChange={setLang} />
            </div>
          )}
          {group.sections.map((s) => (
            <Card key={s.key}>
              <CardHeader title={t(`settings.sections.${s.key}`)} subtitle={t(`settings.sections_help.${s.key}`, { defaultValue: '' }) || undefined} />
              <div className="grid gap-4 sm:grid-cols-2" key={lang}>{s.fields.map(([k, kind]) => renderField(k, kind))}</div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
