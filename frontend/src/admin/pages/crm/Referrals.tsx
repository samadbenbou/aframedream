import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Gift, Wallet } from 'lucide-react';
import { api } from '@/lib/api';
import type { Paginated, Referral, Wrapped } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date, money } from '../../core/format';
import { todayIso, toNumber, useDebounced, useUrlFilters } from '../../core/utils';
import { Button, Card, Checkbox, EmptyState, ErrorState, Field, Input, Modal, PageHeader, Pagination, SearchInput, Select, SkeletonRows, Textarea, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';

/** Requests that came through a client's code, and the rewards owed for them. */
export default function Referrals() {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { can } = useAuth();
  const { values: f, set, page } = useUrlFilters(['search', 'status'] as const);
  const [search, setSearch] = useState(f.search);
  const debounced = useDebounced(search, 350);
  useEffect(() => {
    if (debounced !== f.search) set({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  const [paying, setPaying] = useState<Referral | null>(null);
  const [editing, setEditing] = useState<Referral | null>(null);
  const q = useQuery({ queryKey: ['admin', 'referrals', f, page], queryFn: () => api.get<Paginated<Referral> & { owed: Array<{ currency: string; total: string }> }>('admin/referrals', { ...f, page }), placeholderData: keepPreviousData });
  return (
    <div>
      <PageHeader title={t('nav.referrals')} subtitle={t('referrals.subtitle')} />
      {!!q.data?.owed.length && <Card className="mb-5 inline-block p-4"><p className="text-[12px] text-taupe dark:text-ivory/55">{t('referrals.owed')}</p>{q.data.owed.map((o) => <p key={o.currency} className="mt-1 text-[18px] font-semibold tabular-nums">{money(o.total, o.currency, locale)}</p>)}</Card>}
      <Card padded={false}>
        <div className="flex flex-wrap gap-2 border-b border-line p-3 dark:border-night-3">
          <SearchInput value={search} onChange={setSearch} placeholder={t('referrals.search')} className="min-w-[200px] flex-1" />
          <Select className="w-auto" value={f.status} onChange={(e) => set({ status: e.target.value })} aria-label={t('common.status')}><option value="">{t('common.all_statuses')}</option>{['pending', 'earned', 'paid', 'cancelled'].map((s) => <option key={s} value={s}>{label('referral_status', s)}</option>)}</Select>
        </div>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows /> : !q.data?.data.length ? <EmptyState icon={<Gift className="h-5 w-5" />} title={t('referrals.empty')} description={t('referrals.empty_text')} /> : (
          <>
            <ul className="divide-y divide-line dark:divide-night-3">
              {q.data.data.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4">
                  <div className="min-w-0 flex-1 basis-60">
                    <p className="text-[14px]"><Link to={`/admin/leads/${r.lead?.id}`} className="font-medium hover:underline"><bdi>{r.lead?.full_name ?? '—'}</bdi></Link></p>
                    <p className="mt-0.5 text-[12.5px] text-taupe dark:text-ivory/60">{t('referrals.by')} <Link to={`/admin/clients/${r.client?.id}`} className="underline"><bdi>{r.client?.display_name ?? '—'}</bdi></Link> · {date(r.created_at, locale)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[13.5px] font-medium tabular-nums">{r.reward ? money(r.reward, r.currency, locale) : t('referrals.no_reward')}</span>
                    <StatusBadge group="referral_status" value={r.status} />
                    {can('crm.manage') && r.status === 'earned' && <Button size="sm" variant="primary" icon={<Wallet className="h-3.5 w-3.5" />} onClick={() => setPaying(r)}>{t('referrals.pay')}</Button>}
                    {can('crm.manage') && r.status !== 'paid' && <Button size="sm" onClick={() => setEditing(r)}>{t('common.edit')}</Button>}
                  </div>
                </li>
              ))}
            </ul>
            <Pagination meta={q.data.meta} onPage={(p) => set({ page: p }, false)} />
          </>
        )}
      </Card>
      {paying && <Pay referral={paying} onClose={() => setPaying(null)} />}
      {editing && <Edit referral={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function useChange(run: () => Promise<Wrapped<Referral>>, onClose: () => void) {
  const { t } = useT();
  const toast = useToast();
  const qc = useQueryClient();
  return useMutation({ mutationFn: run, onError: (e) => toast((e as Error).message, 'error'), onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'referrals'] }); qc.invalidateQueries({ queryKey: ['admin', 'expenses'] }); toast(t('common.saved')); onClose(); } });
}

function Pay({ referral: r, onClose }: { referral: Referral; onClose: () => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const { can } = useAuth();
  const meta = useMeta().data;
  const [v, setV] = useState({ reward: r.reward ?? '', currency: r.currency, paid_on: todayIso(), method: 'bank_transfer', add_expense: can('expenses.manage') });
  const save = useChange(() => api.post(`admin/referrals/${r.id}/pay`, { ...v, reward: toNumber(v.reward) }), onClose);
  return (
    <Modal open onClose={onClose} title={t('referrals.pay_title', { name: r.client?.display_name })} footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" disabled={!toNumber(v.reward)} loading={save.isPending} onClick={() => save.mutate()}>{t('referrals.pay')}</Button></>}>
      <p className="mb-4 text-[13.5px] text-taupe dark:text-ivory/60">{t('expenses.pay_back_help')}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('referrals.reward')}><Input type="number" min={0} step="0.01" value={v.reward} onChange={(e) => setV({ ...v, reward: e.target.value })} /></Field>
        <Field label={t('common.currency')}><Select value={v.currency} onChange={(e) => setV({ ...v, currency: e.target.value })}>{(meta?.currencies ?? ['MAD']).map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <Field label={t('invoices.paid_on')}><Input type="date" max={todayIso()} value={v.paid_on} onChange={(e) => setV({ ...v, paid_on: e.target.value })} /></Field>
        <Field label={t('invoices.method')}><Select value={v.method} onChange={(e) => setV({ ...v, method: e.target.value })}>{meta?.payment_methods.map((m) => <option key={m} value={m}>{label('payment_method', m)}</option>)}</Select></Field>
        {can('expenses.manage') && <Checkbox className="sm:col-span-2" label={t('referrals.add_expense')} checked={v.add_expense} onChange={(add_expense) => setV({ ...v, add_expense })} />}
      </div>
    </Modal>
  );
}

function Edit({ referral: r, onClose }: { referral: Referral; onClose: () => void }) {
  const { t } = useT();
  const [v, setV] = useState({ reward: r.reward ?? '', currency: r.currency, notes: r.notes ?? '', cancelled: r.status === 'cancelled' });
  const meta = useMeta().data;
  const save = useChange(() => api.put(`admin/referrals/${r.id}`, { ...v, reward: v.reward === '' ? null : toNumber(v.reward), notes: v.notes || null }), onClose);
  return (
    <Modal open onClose={onClose} title={r.lead?.full_name ?? '—'} footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('referrals.reward')}><Input type="number" min={0} step="0.01" value={v.reward} onChange={(e) => setV({ ...v, reward: e.target.value })} /></Field>
        <Field label={t('common.currency')}><Select value={v.currency} onChange={(e) => setV({ ...v, currency: e.target.value })}>{(meta?.currencies ?? ['MAD']).map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <Field label={t('documents.notes')} className="sm:col-span-2"><Textarea rows={3} dir="auto" maxLength={1000} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} /></Field>
        <Checkbox className="sm:col-span-2" label={t('referrals.set_aside')} checked={v.cancelled} onChange={(cancelled) => setV({ ...v, cancelled })} />
      </div>
    </Modal>
  );
}
