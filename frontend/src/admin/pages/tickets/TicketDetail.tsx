import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { Copy, ExternalLink, Lock, Mail, Phone, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import type { Ticket, Wrapped } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { dateTime } from '../../core/format';
import { whatsappLink } from '../../core/utils';
import { BADGES_KEY } from '../../core/badges';
import { useBreadcrumbLabel } from '../../core/breadcrumbs';
import { Button, Card, CardHeader, ErrorState, Field, PageHeader, Select, Skeleton, buttonClass, useConfirm, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { Bubble, Composer, DayLine, sameDay } from '../../components/Conversation';
import { useClientOptions } from '../crm/ClientProjects';

export default function TicketDetail() {
  const { id } = useParams();
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { can } = useAuth();
  const meta = useMeta().data;
  const clients = useClientOptions().data ?? [];
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'reply' | 'note'>('reply');
  const key = ['admin', 'tickets', 'detail', id];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<Wrapped<Ticket>>(`admin/tickets/${id}`).then((r) => r.data), refetchInterval: 20_000, staleTime: 0 });
  const x = q.data;
  useBreadcrumbLabel(x?.reference);
  useEffect(() => { setMode('reply'); }, [id]);

  const saved = (r: Wrapped<Ticket>) => {
    qc.setQueryData(key, r.data);
    qc.invalidateQueries({ queryKey: ['admin', 'tickets', 'list'] });
    qc.invalidateQueries({ queryKey: ['admin', 'tickets', 'client'] });
    qc.invalidateQueries({ queryKey: BADGES_KEY });
  };
  const failed = (e: unknown) => toast((e as Error).message, 'error');
  const update = useMutation({ mutationFn: (patch: Record<string, unknown>) => api.put<Wrapped<Ticket>>(`admin/tickets/${id}`, patch), onSuccess: (r) => { saved(r); toast(t('common.saved')); }, onError: failed });
  const remove = useMutation({
    mutationFn: () => api.del(`admin/tickets/${id}`), onError: failed,
    onSuccess: () => { navigate('/admin/tickets'); qc.removeQueries({ queryKey: key }); qc.invalidateQueries({ queryKey: ['admin', 'tickets', 'list'] }); qc.invalidateQueries({ queryKey: BADGES_KEY }); toast(t('common.deleted')); },
  });
  const send = async (body: string) => {
    try { saved(await api.post<Wrapped<Ticket>>(`admin/tickets/${id}/messages`, { body, is_internal: mode === 'note' })); } catch (e) { failed(e); throw e; }
  };

  if (q.isError && !x) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!x) return <div className="space-y-4"><Skeleton className="h-12" /><Skeleton className="h-96" /></div>;
  const messages = x.messages ?? [];
  const url = window.location.origin + x.public_path;
  const wa = whatsappLink(x.phone);
  const text = encodeURIComponent(`A-FRAME DREAM · ${x.reference}\n${url}`);
  const row = 'flex items-center gap-2 text-[13px] hover:underline';
  const select = (field: 'status' | 'priority' | 'category', group: string, options: string[]) => (
    <Field label={t(`tickets.fields.${field}`)}>
      <Select value={x[field]} disabled={update.isPending} onChange={(e) => update.mutate({ [field]: e.target.value })}>{options.map((o) => <option key={o} value={o}>{label(group, o)}</option>)}</Select>
    </Field>
  );
  const absent = x.assigned_to && !meta?.users.some((u) => u.id === x.assigned_to!.id) ? x.assigned_to : null;
  return (
    <div>
      <PageHeader title={<span dir="auto">{x.subject}</span>} subtitle={<span className="flex flex-wrap items-center gap-2"><bdi className="font-mono">{x.reference}</bdi><StatusBadge group="ticket_status" value={x.status} />{t(`tickets.source.${x.source}`)} · {dateTime(x.created_at, locale)}</span>} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card padded={false} className="overflow-hidden">
          <div className="space-y-2.5 bg-ivory/50 px-4 py-5 dark:bg-night/40" aria-live="polite">
            {messages.map((m, i) => (
              <div key={m.id}>
                {(!i || !sameDay(messages[i - 1].created_at, m.created_at)) && <DayLine at={m.created_at} locale={locale} />}
                <Bubble mine={!m.from_client} tone={m.is_internal ? 'note' : 'normal'} at={m.created_at} locale={locale}
                  author={<>{m.author ?? '—'}{m.is_internal && <span className="ms-2 inline-flex items-center gap-1 font-normal"><Lock className="h-3 w-3" aria-hidden />{t('tickets.note')}</span>}</>}>{m.body}</Bubble>
              </div>
            ))}
          </div>
          <Composer onSend={send} note={mode === 'note'} placeholder={t(mode === 'note' ? 'tickets.note_placeholder' : 'tickets.reply_placeholder')} label={t(mode === 'note' ? 'tickets.note' : 'chat.reply')}
            above={
              <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                <div className="inline-flex rounded-md border border-line p-0.5 dark:border-night-3" role="group">
                  {(['reply', 'note'] as const).map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={clsx('rounded px-3 py-1 text-[12.5px] font-medium', mode === m ? 'bg-taupe text-ivory dark:bg-sage dark:text-charcoal' : 'text-taupe dark:text-ivory/60')}>{t(m === 'note' ? 'tickets.note' : 'tickets.reply')}</button>)}
                </div>
                <span className="text-[12px] text-taupe dark:text-ivory/55">{t(mode === 'note' ? 'tickets.note_hint' : 'tickets.reply_hint')}</span>
              </div>
            } />
        </Card>
        <div className="space-y-5">
          <Card>
            <CardHeader title={t('tickets.follow_up')} />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
              {select('status', 'ticket_status', meta?.ticket.statuses ?? [x.status])}
              <Field label={t('tickets.fields.assigned_to')}>
                <Select value={x.assigned_to?.id ?? ''} disabled={update.isPending} onChange={(e) => update.mutate({ assigned_to: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">{t('planning.nobody')}</option>
                  {absent && <option value={absent.id}>{absent.name}</option>}
                  {meta?.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </Select>
              </Field>
              {select('priority', 'task_priority', meta?.planning.priorities ?? [x.priority])}
              {select('category', 'ticket_category', meta?.ticket.categories ?? [x.category])}
            </div>
          </Card>
          <Card>
            <CardHeader title={t('tickets.fields.client')} />
            <div className="space-y-2.5">
              <p className="text-[14px] font-medium" dir="auto">{x.name}</p>
              {x.phone && <a className={row} href={`tel:${x.phone}`}><Phone className="h-3.5 w-3.5 text-taupe" /><bdi dir="ltr">{x.phone}</bdi></a>}
              {x.email && <a className={row} href={`mailto:${x.email}`}><Mail className="h-3.5 w-3.5 shrink-0 text-taupe" /><bdi dir="ltr" className="truncate">{x.email}</bdi></a>}
              <Field label={t('tickets.client_record')}>
                <Select value={x.client?.id ?? ''} disabled={update.isPending} onChange={(e) => update.mutate({ client_id: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">—</option>
                  {x.client && !clients.some((c) => c.id === x.client!.id) && <option value={x.client.id}>{x.client.display_name}</option>}
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.display_name}</option>)}
                </Select>
              </Field>
              {x.client && can('crm.view') && <Link className="block text-[12.5px] text-taupe hover:underline dark:text-ivory/60" to={`/admin/clients/${x.client.id}`}>{t('tickets.open_client')}</Link>}
            </div>
          </Card>
          <Card>
            <CardHeader title={t('tickets.client_page')} subtitle={t('tickets.client_page_help')} />
            <div className="flex flex-wrap gap-2">
              {wa && <a className={buttonClass('primary', 'sm')} href={`${wa}?text=${text}`} target="_blank" rel="noopener noreferrer">{t('tickets.send_whatsapp')}</a>}
              <Button size="sm" icon={<Copy className="h-3.5 w-3.5" />} onClick={() => navigator.clipboard.writeText(url).then(() => toast(t('tickets.copied')), () => toast(url))}>{t('tickets.copy_link')}</Button>
              <a className={buttonClass('ghost', 'sm')} href={x.public_path} target="_blank" rel="noopener"><ExternalLink className="h-3.5 w-3.5" />{t('tickets.open_page')}</a>
            </div>
          </Card>
          <Button variant="ghost" className="text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />} loading={remove.isPending}
            onClick={async () => { if (await confirm({ title: t('tickets.delete_title'), message: t('tickets.delete_text'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(); }}>{t('common.delete')}</Button>
        </div>
      </div>
    </div>
  );
}
