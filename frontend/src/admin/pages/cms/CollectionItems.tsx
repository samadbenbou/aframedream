import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { AlertTriangle, ArrowDown, ArrowLeft, ArrowUp, ExternalLink, EyeOff, Plus, Trash2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { Locale } from '@/lib/locales';
import type { Translations } from '@/lib/types';
import { useBreadcrumbLabel } from '../../core/breadcrumbs';
import { useT } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { num } from '../../core/format';
import { mediaUrl, pickTr } from '../../core/utils';
import { Badge, Button, Card, Drawer, EmptyState, ErrorState, Field, Input, PageHeader, Select, Skeleton, Toggle, useConfirm, useToast } from '../../components/ui';
import { LangSwitcher, ObjectListEditor, TrText, completionOf } from '../../components/TranslatableFields';
import { ImageField } from '../../components/MediaLibrary';
import { IconPicker, IconPreview } from '../../components/IconPicker';
import { AreaSeries, Bars } from '../../components/LazyCharts';
import type { CollectionGroup } from './Collections';

type Data = Record<string, any>;
interface Item { id: number; group: string; title: Translations; body: Translations; data: Data | null; sort_order: number; is_active: boolean; translation_status?: Partial<Record<Locale, boolean>> }

const SCOPES = ['national', 'marrakech', 'essaouira', 'marrakech_safi', 'rn8'];
const UNITS = ['M', '%', 'Md MAD', 'M MAD', 'MAD', 'k', 'nights', 'arrivals'];

export default function CollectionItems() {
  const { group = '' } = useParams();
  const { t } = useT();
  const { locale } = useAdminLocale();
  const qc = useQueryClient();
  const toast = useToast();
  const label = t(`collections.groups.${group}`, { defaultValue: group });
  useBreadcrumbLabel(label);
  const groups = useQuery({ queryKey: ['admin', 'collections'], queryFn: () => api.get<{ data: CollectionGroup[] }>('admin/collections').then((r) => r.data) });
  const def = groups.data?.find((g) => g.group === group);
  const key = ['admin', 'collections', group];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<{ data: Item[] }>(`admin/collections/${group}`).then((r) => r.data) });
  const rows = q.data ?? [];
  const [editing, setEditing] = useState<Partial<Item> | null>(null);
  const reorder = useMutation({
    mutationFn: (ids: number[]) => api.post('admin/reorder', { type: 'collection-items', ids }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast(t('cms.order_saved')); },
  });
  const move = (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= rows.length) return;
    const ids = rows.map((r) => r.id); [ids[i], ids[j]] = [ids[j], ids[i]];
    qc.setQueryData(key, ids.map((id) => rows.find((r) => r.id === id)!));
    reorder.mutate(ids);
  };
  const isMarket = group === 'market_indicators' || group === 'market_series';
  const blank = (): Partial<Item> => ({ title: {}, body: {}, is_active: true, data: group === 'market_series' ? { chart: 'bar', unit: 'M', points: [] } : group === 'market_indicators' ? { scope: 'national' } : {} });

  return (
    <div>
      <PageHeader
        back={<Link to="/admin/content/collections" className="mb-2 inline-flex items-center gap-1 text-[12.5px] text-taupe hover:text-charcoal dark:text-ivory/55"><ArrowLeft className="flip-rtl h-3.5 w-3.5" />{t('nav.collections')}</Link>}
        title={label} subtitle={t(`collections.help.${group}`, { defaultValue: def?.label ?? '' })}
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setEditing(blank())}>{t('collections.new_item')}</Button>}
      />
      {isMarket && (
        <div className="mb-4 flex gap-3 rounded-lg border border-sand bg-sand-light/60 p-3.5 text-[12.5px] text-charcoal-soft dark:border-night-3 dark:bg-night-2 dark:text-ivory/70">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-taupe" />
          <p>{t('collections.market_warning')}</p>
        </div>
      )}
      {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <div className="grid gap-3 md:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-36" />)}</div> : !rows.length ? (
        <Card><EmptyState title={t('collections.empty')} description={t(`collections.help.${group}`, { defaultValue: '' })} action={<Button variant="primary" onClick={() => setEditing(blank())}>{t('collections.new_item')}</Button>} /></Card>
      ) : (
        <ul className={clsx('grid gap-3', group === 'market_series' ? 'lg:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3')}>
          {rows.map((r, i) => (
            <li key={r.id} className={clsx('group relative rounded-lg border border-line bg-white dark:border-night-3 dark:bg-night-2', !r.is_active && 'opacity-60')}>
              <button type="button" onClick={() => setEditing(r)} className="block w-full p-4 text-start">
                <ItemPreview group={group} item={r} locale={locale} />
              </button>
              <div className="absolute end-2 top-2 flex items-center gap-0.5">
                {!r.is_active && <Badge tone="neutral"><EyeOff className="h-3 w-3" /></Badge>}
                <div className="flex opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t('common.move_up')}><ArrowUp className="h-3.5 w-3.5" /></Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label={t('common.move_down')}><ArrowDown className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && <ItemDrawer group={group} fields={def?.data ?? Object.keys(editing.data ?? {})} initial={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function ItemPreview({ group, item, locale }: { group: string; item: Item; locale: Locale }) {
  const { t } = useT();
  const d = item.data ?? {};
  const title = pickTr(item.title, locale);
  if (group === 'market_indicators') {
    return (
      <div className="pe-16">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-taupe">{t(`collections.scopes.${d.scope}`, { defaultValue: d.scope ?? '' })} · {d.year ?? '—'}</p>
        <p className="mt-2 text-[28px] font-light tracking-tight leading-none"><span dir="ltr" className="inline-block">{typeof d.value === 'number' ? num(d.value, locale) : (d.value ?? '—')}<span className="ms-1 text-[15px] text-taupe">{d.unit}</span></span></p>
        <p className="mt-2 text-[13px] font-medium">{title ?? t('cms.untitled')}</p>
        {d.change && <Badge tone="success" className="mt-2">{d.change}</Badge>}
        <SourceLine source={d.source} url={d.source_url} />
      </div>
    );
  }
  if (group === 'market_series') {
    const points = (d.points ?? []) as Array<{ label: string; value: number }>;
    const Chart = d.chart === 'line' ? AreaSeries : Bars;
    return (
      <div>
        <p className="pe-16 text-[13.5px] font-semibold">{title ?? t('cms.untitled')} <span className="font-normal text-taupe">({d.unit})</span></p>
        <div className="mt-3">{points.length ? <Chart height={150} data={points} xKey="label" series={[{ key: 'value', label: title ?? '' }]} /> : <p className="py-10 text-center text-[12px] text-taupe">{t('collections.no_points')}</p>}</div>
        <SourceLine source={d.source} url={d.source_url} />
      </div>
    );
  }
  const img = d.image ? mediaUrl(d.image) : null;
  return (
    <div className="flex gap-3 pe-16">
      {img ? <img src={img} alt="" className="h-12 w-12 shrink-0 rounded object-cover" /> : d.icon ? <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-sand-light text-taupe-dark dark:bg-night-3 dark:text-sage"><IconPreview name={d.icon} className="h-5 w-5" /></div> : null}
      <div className="min-w-0">
        <p className="text-[13.5px] font-semibold">{title ?? (d.value ? String(d.value) : t('cms.untitled'))}</p>
        {d.value !== undefined && d.value !== null && group !== 'budget_options' && <p className="text-[12px] text-taupe"><bdi>{String(d.value)} {d.unit ?? ''}</bdi></p>}
        {d.value !== undefined && group.endsWith('options') && <code className="text-[11px] text-taupe" dir="ltr">{String(d.value)}</code>}
        <p className="mt-1 line-clamp-3 text-[12.5px] text-taupe dark:text-ivory/55">{pickTr(item.body, locale)}</p>
        {d.author && <p className="mt-1 text-[12px] font-medium">— {d.author}{d.role ? `, ${d.role}` : ''}</p>}
      </div>
    </div>
  );
}

function SourceLine({ source, url }: { source?: string; url?: string }) {
  const { t } = useT();
  if (!source && !url) return <p className="mt-2 text-[11px] text-[#b26b1f]">{t('collections.no_source')}</p>;
  return (
    <p className="mt-2 truncate text-[11px] text-taupe">
      {t('collections.source')}: {source}
      {url && <a href={url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="ms-1 inline-flex items-center"><ExternalLink className="h-3 w-3" /></a>}
    </p>
  );
}

function ItemDrawer({ group, fields, initial, onClose }: { group: string; fields: string[]; initial: Partial<Item>; onClose: () => void }) {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const [lang, setLang] = useState<Locale>(locale);
  const [v, setV] = useState<Partial<Item>>(() => structuredClone({ ...initial, data: initial.data ?? {} }));
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const d = v.data ?? {};
  const setData = (k: string, val: unknown) => setV((x) => ({ ...x, data: { ...(x.data ?? {}), [k]: val } }));
  const completion = useMemo(() => completionOf([v.title]), [v.title]);
  const save = useMutation({
    mutationFn: () => {
      const body = { title: v.title, body: v.body, data: v.data, is_active: v.is_active };
      return v.id ? api.put(`admin/collection-items/${v.id}`, body) : api.post(`admin/collections/${group}`, body);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'collections'] }); toast(t('common.saved')); onClose(); },
    onError: (e) => { if (e instanceof ApiError && e.status === 422) setErrors(e.errors); toast((e as Error).message, 'error'); },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`admin/collection-items/${v.id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'collections'] }); toast(t('common.deleted')); onClose(); },
  });
  const err = (k: string) => errors[`data.${k}`]?.[0];
  const lbl = (k: string) => t(`collections.fields.${k}`, { defaultValue: k });

  const renderData = (k: string) => {
    const val = d[k];
    switch (k) {
      case 'icon': return <Field key={k} label={lbl(k)}><IconPicker value={val} onChange={(x) => setData(k, x)} /></Field>;
      case 'image': return <ImageField key={k} label={lbl(k)} folder={group === 'team_members' ? 'team' : 'investment'} aspect="aspect-square" value={val ?? null} onChange={(x) => setData(k, x)} />;
      case 'points': {
        const points = (Array.isArray(val) ? val : []) as Array<{ label: string; value: number | string }>;
        const Chart = d.chart === 'line' ? AreaSeries : Bars;
        const clean = points.filter((p) => p.label !== '' && p.value !== '' && !isNaN(Number(p.value))).map((p) => ({ label: p.label, value: Number(p.value) }));
        return (
          <Field key={k} label={lbl(k)} hint={t('collections.points_hint')} error={Object.entries(errors).find(([e]) => e.startsWith('data.points'))?.[1]?.[0]}>
            <div className="space-y-3">
              <ObjectListEditor value={points as Array<Record<'label' | 'value', string | number>>} onChange={(x) => setData(k, x)} numeric={['value']}
                fields={[{ key: 'label', label: t('collections.fields.point_label'), width: 'w-28' }, { key: 'value', label: t('collections.fields.point_value') }]} />
              {clean.length > 0 && <div className="rounded-md border border-line p-2 dark:border-night-3"><Chart height={160} data={clean} xKey="label" series={[{ key: 'value', label: pickTr(v.title, lang) ?? '' }]} /></div>}
            </div>
          </Field>
        );
      }
      case 'chart':
        return <Field key={k} label={lbl(k)}><Select value={val ?? 'bar'} onChange={(e) => setData(k, e.target.value)}><option value="bar">{t('collections.chart_bar')}</option><option value="line">{t('collections.chart_line')}</option></Select></Field>;
      case 'scope':
        return <Field key={k} label={lbl(k)}><Select value={val ?? 'national'} onChange={(e) => setData(k, e.target.value)}>{SCOPES.map((s) => <option key={s} value={s}>{t(`collections.scopes.${s}`)}</option>)}</Select></Field>;
      case 'unit':
        return (
          <Field key={k} label={lbl(k)}>
            <Input list="afd-units" dir="ltr" value={val ?? ''} onChange={(e) => setData(k, e.target.value)} />
            <datalist id="afd-units">{UNITS.map((u) => <option key={u} value={u} />)}</datalist>
          </Field>
        );
      case 'year':
        return <Field key={k} label={lbl(k)} error={err(k)}><Input type="number" min={1990} max={2100} value={val ?? ''} onChange={(e) => setData(k, e.target.value ? Number(e.target.value) : null)} /></Field>;
      case 'cost_min': case 'cost_max': case 'weeks_min': case 'weeks_max':
        return <Field key={k} label={lbl(k)} error={err(k)}><Input type="number" min={0} value={val ?? ''} onChange={(e) => setData(k, e.target.value ? Number(e.target.value) : null)} /></Field>;
      case 'value':
        return (
          <Field key={k} label={lbl(k)} error={err(k)} hint={group === 'market_indicators' ? t('collections.value_hint') : group.endsWith('options') ? t('collections.option_value_hint') : undefined}>
            <Input dir="ltr" value={val ?? ''} onChange={(e) => {
              const raw = e.target.value;
              setData(k, group === 'market_indicators' && raw !== '' && !isNaN(Number(raw)) ? Number(raw) : raw);
            }} />
          </Field>
        );
      case 'source_url': case 'linkedin':
        return <Field key={k} label={lbl(k)} error={err(k)}><Input type="url" dir="ltr" placeholder="https://" value={val ?? ''} onChange={(e) => setData(k, e.target.value || null)} invalid={!!err(k)} /></Field>;
      default:
        return <Field key={k} label={lbl(k)} error={err(k)}><Input value={val ?? ''} onChange={(e) => setData(k, e.target.value)} /></Field>;
    }
  };
  const wide = ['points', 'icon', 'image', 'source', 'source_url'];

  return (
    <Drawer open onClose={onClose} title={v.id ? t('collections.edit_item') : t('collections.new_item')}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          {v.id ? <Button variant="ghost" className="text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />} onClick={async () => { if (await confirm({ title: t('cms.delete_title'), message: t('cms.delete_text'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(); }}>{t('common.delete')}</Button> : <span />}
          <div className="flex gap-2"><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button></div>
        </div>
      }>
      <div className="space-y-5">
        <Toggle checked={!!v.is_active} onChange={(x) => setV({ ...v, is_active: x })} label={t('cms.visible_on_site')} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-semibold">{t('cms.texts')}</span>
          <LangSwitcher value={lang} onChange={setLang} completion={completion} />
        </div>
        <div key={lang} className="space-y-4">
          <TrText label={t('collections.fields.title')} lang={lang} value={v.title} onChange={(x) => setV({ ...v, title: x })} error={errors[`title.${lang}`]?.[0]} />
          <TrText label={t('collections.fields.body')} lang={lang} multiline rows={3} value={v.body} onChange={(x) => setV({ ...v, body: x })} error={errors[`body.${lang}`]?.[0]} />
        </div>
        {fields.length > 0 && (
          <div className="border-t border-line pt-4 dark:border-night-3">
            <p className="mb-3 text-[13px] font-semibold">{t('collections.data')}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map((k) => <div key={k} className={wide.includes(k) ? 'sm:col-span-2' : undefined}>{renderData(k)}</div>)}
            </div>
          </div>
        )}
      </div>
    </Drawer>
  );
}
