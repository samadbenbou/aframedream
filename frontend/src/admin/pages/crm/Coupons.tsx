import { useEffect, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, TicketPercent, Trash2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { Coupon, Paginated, Wrapped } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date, money, num } from '../../core/format';
import { toNumber, useDebounced, useUrlFilters } from '../../core/utils';
import { Button, Card, Drawer, EmptyState, ErrorState, Field, Input, PageHeader, Pagination, SearchInput, Select, SkeletonRows, Table, Td, Th, Toggle, Tr, useConfirm, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { useClientOptions } from './ClientProjects';

export default function Coupons() {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const { can } = useAuth();
  const { values: f, set, page } = useUrlFilters(['search'] as const);
  const [search, setSearch] = useState(f.search);
  const debounced = useDebounced(search, 350);
  useEffect(() => {
    if (debounced !== f.search) set({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  const [opened, setOpened] = useState<Coupon | 'new' | null>(null);
  const q = useQuery({ queryKey: ['admin', 'coupons', f, page], queryFn: () => api.get<Paginated<Coupon>>('admin/coupons', { ...f, page }), placeholderData: keepPreviousData });
  const manage = can('quotes.manage');
  const dates = (c: Coupon) => (c.starts_on || c.ends_on ? [c.starts_on && t('coupons.from', { date: date(c.starts_on, locale) }), c.ends_on && t('coupons.until', { date: date(c.ends_on, locale) })].filter(Boolean).join(' ') : t('coupons.always'));
  return (
    <div>
      <PageHeader title={t('nav.coupons')} subtitle={t('coupons.subtitle')} actions={manage && <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setOpened('new')}>{t('coupons.new')}</Button>} />
      <Card padded={false}>
        <div className="border-b border-line p-3 dark:border-night-3"><SearchInput value={search} onChange={setSearch} placeholder={t('coupons.search')} /></div>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows /> : !q.data?.data.length ? <EmptyState icon={<TicketPercent className="h-5 w-5" />} title={t('coupons.empty')} description={t('coupons.empty_text')} /> : (
          <>
            <Table className="max-sm:[&_table]:min-w-0">
              <thead><tr><Th>{t('coupons.code')}</Th><Th>{t('coupons.discount')}</Th><Th className="hidden md:table-cell">{t('coupons.valid')}</Th><Th className="hidden sm:table-cell">{t('coupons.uses')}</Th><Th>{t('common.status')}</Th></tr></thead>
              <tbody>
                {q.data.data.map((c) => (
                  <Tr key={c.id} onClick={manage ? () => setOpened(c) : undefined}>
                    <Td className="max-w-[40vw] sm:max-w-[300px]"><p className="truncate font-mono text-[13px] font-semibold"><bdi>{c.code}</bdi></p>{(c.label || c.client) && <p className="truncate text-[12px] text-taupe dark:text-ivory/55"><bdi>{[c.label, c.client?.display_name].filter(Boolean).join(' · ')}</bdi></p>}</Td>
                    <Td className="whitespace-nowrap tabular-nums">{c.type === 'percent' ? <bdi>{num(c.value, locale)} %</bdi> : money(c.value, c.currency!, locale)}</Td>
                    <Td className="hidden text-[12.5px] md:table-cell">{dates(c)}</Td>
                    <Td className="hidden tabular-nums sm:table-cell"><bdi>{c.uses}{c.max_uses ? ` / ${c.max_uses}` : ''}</bdi></Td>
                    <Td><StatusBadge group="coupon_status" value={c.status} /></Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination meta={q.data.meta} onPage={(p) => set({ page: p }, false)} />
          </>
        )}
      </Card>
      {opened && <CouponDrawer coupon={opened === 'new' ? null : opened} onClose={() => setOpened(null)} />}
    </div>
  );
}

function CouponDrawer({ coupon: c, onClose }: { coupon: Coupon | null; onClose: () => void }) {
  const { t } = useT();
  const meta = useMeta().data;
  const clients = useClientOptions();
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [v, setV] = useState({
    code: c?.code ?? '', label: c?.label ?? '', type: c?.type ?? 'percent', value: c ? String(Number(c.value)) : '', currency: c?.currency ?? meta?.defaults.currency ?? 'MAD', starts_on: c?.starts_on ?? '', ends_on: c?.ends_on ?? '',
    max_uses: String(c?.max_uses ?? ''), is_active: c?.is_active ?? true, client_id: String(c?.client?.id ?? ''),
  });
  const up = (patch: Partial<typeof v>) => setV((x) => ({ ...x, ...patch }));
  const done = (text: string) => { qc.invalidateQueries({ queryKey: ['admin', 'coupons'] }); toast(text); onClose(); };
  const body = { ...v, value: toNumber(v.value), label: v.label || null, starts_on: v.starts_on || null, ends_on: v.ends_on || null, max_uses: Number(v.max_uses) || null, client_id: Number(v.client_id) || null };
  const save = useMutation({
    mutationFn: () => (c ? api.put<Wrapped<Coupon>>(`admin/coupons/${c.id}`, body) : api.post<Wrapped<Coupon>>('admin/coupons', body)),
    onSuccess: () => done(t('common.saved')),
    onError: (e) => { if (e instanceof ApiError && e.status === 422) setErrors(e.errors); toast((e as Error).message, 'error'); },
  });
  const remove = useMutation({ mutationFn: () => api.del(`admin/coupons/${c!.id}`), onSuccess: () => done(t('common.deleted')), onError: (e) => toast((e as Error).message, 'error') });
  const err = (k: string) => errors[k]?.[0];
  return (
    <Drawer open onClose={onClose} title={c ? <bdi className="font-mono">{c.code}</bdi> : t('coupons.new')} footer={<>
      {c && <Button variant="ghost" className="me-auto text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />} loading={remove.isPending} onClick={async () => { if (await confirm({ title: t('coupons.delete_title'), message: c.code, danger: true, confirmLabel: t('common.delete') })) remove.mutate(); }}>{t('common.delete')}</Button>}
      <Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" disabled={!v.code.trim() || !toNumber(v.value)} loading={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('coupons.code')} required hint={t('coupons.code_hint')} error={err('code')} className="sm:col-span-2"><Input dir="ltr" maxLength={40} className="font-mono uppercase" value={v.code} placeholder="ETE10" onChange={(e) => up({ code: e.target.value.toUpperCase() })} /></Field>
        <Field label={t('coupons.type')}><Select value={v.type} onChange={(e) => up({ type: e.target.value as Coupon['type'] })}><option value="percent">{t('coupons.percent')}</option><option value="amount">{t('coupons.amount')}</option></Select></Field>
        <Field label={t(v.type === 'percent' ? 'coupons.percent' : 'coupons.amount')} required error={err('value')}><Input type="number" min={0} max={v.type === 'percent' ? 100 : undefined} step="0.01" value={v.value} onChange={(e) => up({ value: e.target.value })} /></Field>
        {v.type === 'amount' && <Field label={t('common.currency')} error={err('currency')} className="sm:col-span-2"><Select value={v.currency} onChange={(e) => up({ currency: e.target.value })}>{(meta?.currencies ?? ['MAD']).map((x) => <option key={x}>{x}</option>)}</Select></Field>}
        <Field label={t('coupons.starts')} error={err('starts_on')}><Input type="date" value={v.starts_on} onChange={(e) => up({ starts_on: e.target.value })} /></Field>
        <Field label={t('coupons.ends')} error={err('ends_on')}><Input type="date" min={v.starts_on || undefined} value={v.ends_on} onChange={(e) => up({ ends_on: e.target.value })} /></Field>
        <Field label={t('coupons.max_uses')} hint={t('coupons.max_uses_hint')} error={err('max_uses')}><Input type="number" min={1} value={v.max_uses} onChange={(e) => up({ max_uses: e.target.value })} /></Field>
        <Field label={t('coupons.client')} error={err('client_id')}><Select value={v.client_id} onChange={(e) => up({ client_id: e.target.value })}><option value="">{t('coupons.everyone')}</option>{c?.client && !clients.data?.some((x) => x.id === c.client!.id) && <option value={c.client.id}>{c.client.display_name}</option>}{clients.data?.map((x) => <option key={x.id} value={x.id}>{x.display_name}</option>)}</Select></Field>
        <Field label={t('coupons.label')} hint={t('coupons.label_hint')} className="sm:col-span-2"><Input maxLength={190} dir="auto" value={v.label} onChange={(e) => up({ label: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Toggle checked={v.is_active} onChange={(is_active) => up({ is_active })} label={t('coupons.active')} /></div>
      </div>
    </Drawer>
  );
}
