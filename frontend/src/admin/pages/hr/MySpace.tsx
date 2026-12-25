import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { IdCard, Plus } from 'lucide-react';
import { api } from '@/lib/api';
import type { MySpaceData } from '@/lib/types';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { date, num } from '../../core/format';
import { Button, Card, CardHeader, EmptyState, ErrorState, PageHeader, Skeleton, buttonClass, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { DocumentList } from '../team/MemberFiles';
import { MyExpenses } from './MyExpenses';
import { LeaveForm, YearSelect } from './LeaveForm';

/** One's own leave, documents and business card. */
export default function MySpace() {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const toast = useToast();
  const qc = useQueryClient();
  const now = new Date().getFullYear();
  const [year, setYear] = useState(now);
  const [asking, setAsking] = useState(false);
  const q = useQuery({ queryKey: ['admin', 'my-space', year], placeholderData: keepPreviousData, queryFn: () => api.get<{ data: MySpaceData | null }>('admin/my-space', { year }).then((r) => r.data), staleTime: 0 });
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'my-space'] });
  const cancel = useMutation({ mutationFn: (id: number) => api.post(`admin/my-space/leave/${id}/cancel`), onSuccess: refresh, onError: (e) => { refresh(); toast((e as Error).message, 'error'); } });
  const n = (v: number) => num(v, locale, { maximumFractionDigits: 1 });
  const d = q.data;
  return (
    <div>
      <PageHeader title={t('nav.my_space')} subtitle={d ? [d.member.full_name, d.member.job_title].filter(Boolean).join(' · ') : undefined}
        actions={d && <>{d.member.card_path && <a className={buttonClass('secondary')} href={d.member.card_path} target="_blank" rel="noopener"><IdCard className="h-4 w-4" />{t('hr.my_card')}</a>}<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setAsking(true)}>{t('hr.ask_leave')}</Button></>} />
      {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <Skeleton className="h-64" /> : !d ? (
        <Card><EmptyState icon={<IdCard className="h-5 w-5" />} title={t('hr.not_linked')} description={t('hr.not_linked_text')} /></Card>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3"><h2 className="text-[15px] font-semibold">{t('hr.annual_leave')}</h2><YearSelect value={year} onChange={setYear} years={[now - 1, now, now + 1]} /></div>
          <div className="grid grid-cols-3 gap-3">
            {([['left', d.balance.left], ['taken', d.balance.taken], ['pending', d.balance.pending]] as const).map(([k, v]) => (
              <Card key={k} className="p-4"><p className="text-[12px] text-taupe dark:text-ivory/55">{t(`hr.balance.${k}`)}</p><p className="mt-1 text-[20px] font-semibold tabular-nums">{n(v)}</p></Card>
            ))}
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader title={t('hr.my_leave')} />
              {!d.leaves.length ? <p className="text-[13px] text-taupe dark:text-ivory/55">{t('hr.no_leave')}</p> : (
                <ul className="divide-y divide-line dark:divide-night-3">
                  {d.leaves.map((x) => (
                    <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <span className="min-w-0 text-[13.5px]">{date(x.starts_on, locale)}{x.ends_on !== x.starts_on && <> – {date(x.ends_on, locale)}</>}<span className="block text-[12px] text-taupe dark:text-ivory/55">{label('leave_type', x.type)} · {t('hr.n_days', { n: n(x.days) })}</span>{x.decision_note && <span className="block text-[12.5px]" dir="auto">{x.decision_note}</span>}</span>
                      <span className="flex items-center gap-2"><StatusBadge group="leave_status" value={x.status} />{x.status === 'pending' && <Button size="sm" variant="ghost" disabled={cancel.isPending} onClick={() => cancel.mutate(x.id)}>{t('common.cancel')}</Button>}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <MyExpenses expenses={d.expenses} onChange={refresh} />
            <Card><CardHeader title={t('hr.my_documents')} /><DocumentList documents={d.documents} path="admin/my-space/documents" /></Card>
          </div>
        </div>
      )}
      {asking && <LeaveForm onClose={() => setAsking(false)} onSaved={() => { setAsking(false); refresh(); }} />}
    </div>
  );
}
