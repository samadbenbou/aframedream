import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Palmtree, Plus } from 'lucide-react';
import { api } from '@/lib/api';
import type { LeaveBalance, LeaveRequest, Paginated } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date, num } from '../../core/format';
import { useUrlFilters } from '../../core/utils';
import { Button, Card, CardHeader, EmptyState, ErrorState, Field, Input, Modal, PageHeader, Pagination, Select, SkeletonRows, Table, Td, Textarea, Th, Tr, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { LeaveForm, YearSelect } from './LeaveForm';

type Row = LeaveRequest & { member: { id: number; full_name: string } | null };
type Response = Paginated<Row> & { balances: Array<LeaveBalance & { id: number; full_name: string }> };

/** Leave of the whole team: requests to answer first, and what each person has left. */
export default function Leave() {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { can } = useAuth();
  const manage = can('team.manage');
  const meta = useMeta().data;
  const qc = useQueryClient();
  const { values: f, set, page } = useUrlFilters(['status'] as const);
  const now = new Date().getFullYear();
  const [year, setYear] = useState(now);
  const [adding, setAdding] = useState(false);
  const [opened, setOpened] = useState<Row | null>(null);
  const q = useQuery({ queryKey: ['admin', 'leave', f, page, year], queryFn: () => api.get<Response>('admin/leave-requests', { ...f, page, year }), placeholderData: keepPreviousData });
  const refresh = () => { qc.invalidateQueries({ queryKey: ['admin', 'leave'] }); qc.invalidateQueries({ queryKey: ['admin', 'planning'] }); };
  const n = (v: number) => num(v, locale, { maximumFractionDigits: 1 });
  return (
    <div>
      <PageHeader title={t('nav.leave')} subtitle={t('hr.leave_sub')} actions={manage && <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setAdding(true)}>{t('hr.record_leave')}</Button>} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card padded={false}>
          <div className="border-b border-line p-3 dark:border-night-3">
            <Select className="sm:w-56" value={f.status} onChange={(e) => set({ status: e.target.value })} aria-label={t('common.status')}>
              <option value="">{t('common.all_statuses')}</option>{meta?.hr.leave_statuses.map((s) => <option key={s} value={s}>{label('leave_status', s)}</option>)}
            </Select>
          </div>
          {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows /> : !q.data?.data.length ? <EmptyState icon={<Palmtree className="h-5 w-5" />} title={t('hr.no_leave')} description={t('hr.no_leave_text')} /> : (
            <>
              <Table>
                <thead><tr><Th>{t('hr.person')}</Th><Th>{t('hr.dates')}</Th><Th className="hidden text-end sm:table-cell">{t('hr.days')}</Th><Th className="hidden sm:table-cell">{t('common.status')}</Th></tr></thead>
                <tbody>
                  {q.data.data.map((x) => (
                    <Tr key={x.id} onClick={() => setOpened(x)}>
                      <Td><p className="font-medium">{x.member?.full_name ?? '—'}</p><p className="text-[12px] text-taupe dark:text-ivory/55">{label('leave_type', x.type)}</p><span className="mt-1 block sm:hidden"><StatusBadge group="leave_status" value={x.status} /></span></Td>
                      <Td className="text-[13px]">{date(x.starts_on, locale)}{x.ends_on !== x.starts_on && <> – {date(x.ends_on, locale)}</>}</Td>
                      <Td className="hidden text-end tabular-nums sm:table-cell">{n(x.days)}</Td>
                      <Td className="hidden sm:table-cell"><StatusBadge group="leave_status" value={x.status} /></Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
              <Pagination meta={q.data.meta} onPage={(p) => set({ page: p }, false)} />
            </>
          )}
        </Card>
        <Card>
          <CardHeader title={t('hr.balances')} subtitle={t('hr.balances_help')} actions={<YearSelect value={year} onChange={setYear} years={[now - 1, now, now + 1]} />} />
          {!q.data?.balances.length ? <p className="text-[13px] text-taupe">{t('team.empty')}</p> : (
            <ul className="divide-y divide-line text-[13px] dark:divide-night-3">
              {q.data.balances.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2"><span className="min-w-0 truncate">{b.full_name}</span>
                  <span className="shrink-0 text-end tabular-nums"><strong className={b.left < 0 ? 'text-[#9b3d33]' : ''}>{n(b.left)}</strong> <span className="text-taupe dark:text-ivory/55">/ {n(b.allowance)}</span></span></li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      {adding && <LeaveForm people={q.data?.balances ?? []} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); refresh(); }} />}
      {opened && <Decision leave={opened} manage={manage} onClose={() => setOpened(null)} onDone={() => { setOpened(null); refresh(); }} />}
    </div>
  );
}

function Decision({ leave, manage, onClose, onDone }: { leave: Row; manage: boolean; onClose: () => void; onDone: () => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const toast = useToast();
  const [days, setDays] = useState(String(leave.days));
  const [note, setNote] = useState('');
  const pending = manage && leave.status === 'pending';
  const decide = useMutation({
    mutationFn: (status: string) => api.post(`admin/leave-requests/${leave.id}/decide`, { status, note: note || null, days: pending ? Number(days) : null }),
    onSuccess: () => { toast(t('common.saved')); onDone(); }, onError: (e) => toast((e as Error).message, 'error'),
  });
  const button = (status: 'approved' | 'refused' | 'cancelled', key: string, variant: 'primary' | 'secondary') => <Button variant={variant} disabled={decide.isPending} loading={decide.isPending && decide.variables === status} onClick={() => decide.mutate(status)}>{t(key)}</Button>;
  return (
    <Modal open onClose={onClose} title={leave.member?.full_name ?? '—'}
      footer={pending ? <>{button('refused', 'hr.refuse', 'secondary')}{button('approved', 'hr.approve', 'primary')}</> : manage && leave.status === 'approved' ? button('cancelled', 'hr.cancel_leave', 'secondary') : <Button onClick={onClose}>{t('common.close')}</Button>}>
      <div className="space-y-4">
        <p className="flex flex-wrap items-center gap-2 text-[14px]"><StatusBadge group="leave_status" value={leave.status} />{label('leave_type', leave.type)} · {date(leave.starts_on, locale)} – {date(leave.ends_on, locale)}</p>
        {leave.reason && <p className="whitespace-pre-wrap rounded-md bg-ivory p-3 text-[13.5px] dark:bg-night" dir="auto">{leave.reason}</p>}
        {leave.decided_by && <p className="text-[12.5px] text-taupe dark:text-ivory/55">{t('hr.decided_by', { name: leave.decided_by })}{leave.decision_note && <> : {leave.decision_note}</>}</p>}
        {pending && <>
          <Field label={t('hr.days')} hint={t('hr.days_hint')}><Input type="number" min={0} step="0.5" value={days} onChange={(e) => setDays(e.target.value)} /></Field>
          <Field label={t('hr.note')}><Textarea rows={2} dir="auto" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        </>}
      </div>
    </Modal>
  );
}
