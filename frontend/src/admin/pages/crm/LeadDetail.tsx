import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Building2, CalendarClock, FileSpreadsheet, Mail, MessagesSquare, NotebookPen, Pencil, Phone, ShieldCheck, Trash2, Users,
} from 'lucide-react';
import { api } from '@/lib/api';
import { LOCALE_META } from '@/lib/locales';
import type { Client, Lead, LeadStatus, Wrapped } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useBreadcrumbLabel } from '../../core/breadcrumbs';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date, dateTime, money, relativeTime } from '../../core/format';
import { whatsappLink } from '../../core/utils';
import { Button, Card, CardHeader, Dl, ErrorState, Field, Input, Modal, PageHeader, Select, Skeleton, Textarea, buttonClass, useConfirm, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { WhatsAppIcon } from '@/components/icons/Social';
import { LinkedTasks } from '../planning/LinkedTasks';
import { LeadForm } from './LeadForm';

const ACTIVITY_TYPES = ['note', 'call', 'email', 'meeting', 'whatsapp'] as const;

export default function LeadDetail() {
  const { id } = useParams();
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { can, user } = useAuth();
  const meta = useMeta().data;
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [activity, setActivity] = useState<{ type: string; body: string; occurred_at: string }>({ type: 'note', body: '', occurred_at: '' });

  const q = useQuery({ queryKey: ['admin', 'leads', 'detail', id], queryFn: () => api.get<Wrapped<Lead>>(`admin/leads/${id}`).then((r) => r.data) });
  const lead = q.data;
  useBreadcrumbLabel(lead?.full_name);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['admin', 'leads'] });
    qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
  };
  const update = useMutation({
    mutationFn: (body: Partial<{ status: LeadStatus; assigned_to: number | null }>) => api.put<Wrapped<Lead>>(`admin/leads/${id}`, body),
    onSuccess: () => { invalidate(); toast(t('common.saved')); },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const addActivity = useMutation({
    mutationFn: () => api.post(`admin/leads/${id}/activities`, { ...activity, occurred_at: activity.occurred_at || undefined }),
    onSuccess: () => { setActivity({ type: 'note', body: '', occurred_at: '' }); invalidate(); toast(t('leads.activity_added')); },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const remove = useMutation({
    mutationFn: () => api.del(`admin/leads/${id}`),
    onSuccess: () => { invalidate(); toast(t('common.deleted')); navigate('/admin/leads'); },
    onError: (e) => toast((e as Error).message, 'error'),
  });

  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!lead) return <div className="space-y-4"><Skeleton className="h-10 w-1/3" /><Skeleton className="h-64" /></div>;

  const wa = whatsappLink(lead.phone);
  const coupon = lead.code?.kind === 'coupon' ? `&coupon=${encodeURIComponent(lead.code.code)}` : '';
  const createQuote = () => {
    if (lead.client_id) navigate(`/admin/quotations/new?client_id=${lead.client_id}&lead_id=${lead.id}${coupon}`);
    else setConvertOpen(true);
  };

  return (
    <div>
      <PageHeader
        back={<Link to="/admin/leads" className="mb-2 inline-flex items-center gap-1 text-[12.5px] text-taupe hover:text-charcoal dark:text-ivory/55"><ArrowLeft className="flip-rtl h-3.5 w-3.5" />{t('nav.leads')}</Link>}
        title={lead.full_name}
        subtitle={<span className="inline-flex flex-wrap items-center gap-2"><span className="font-mono text-[12px]">{lead.reference}</span><StatusBadge group="lead_type" value={lead.type} /><StatusBadge group="lead_status" value={lead.status} /><span>{label('lead_source', lead.source)} · {dateTime(lead.created_at, locale)}</span></span>}
        actions={
          <>
            <a href={`mailto:${lead.email}`} className={buttonClass('secondary')}><Mail className="h-4 w-4" />{t('leads.actions.email')}</a>
            {lead.phone && <a href={`tel:${lead.phone.replace(/\s/g, '')}`} className={buttonClass('secondary')}><Phone className="h-4 w-4" />{t('leads.actions.call')}</a>}
            {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary')}><WhatsAppIcon className="h-4 w-4" />WhatsApp</a>}
            {can('crm.manage') && <Button icon={<Pencil className="h-4 w-4" />} onClick={() => setEditOpen(true)}>{t('common.edit')}</Button>}
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          <Card>
            <CardHeader title={t('leads.sections.request')} />
            <Dl items={[
              [t('leads.fields.email'), <a key="e" className="hover:underline" dir="ltr" href={`mailto:${lead.email}`}>{lead.email}</a>],
              [t('leads.fields.phone'), lead.phone ? <span dir="ltr">{lead.phone}</span> : null],
              [t('leads.fields.country'), [lead.country, lead.city].filter(Boolean).join(' · ') || null],
              [t('leads.fields.locale'), LOCALE_META[lead.locale]?.label ?? lead.locale],
              [t('leads.fields.service'), lead.service?.title ?? null],
              [t('leads.fields.project_location'), lead.project_location],
              [t('leads.fields.budget'), lead.budget_label ?? lead.budget_range],
              ...(lead.type === 'investor' ? [[t('leads.fields.investment_interest'), lead.investment_interest] as [string, string | null]] : []),
              [t('leads.fields.preferred_meeting_at'), lead.preferred_meeting_at ? dateTime(lead.preferred_meeting_at, locale) : null],
              ...(lead.code ? [[t('leads.fields.code'), <span key="code"><bdi className="font-mono text-[12.5px]">{lead.code.code}</bdi> · {lead.code.client ? <Link className="hover:underline" to={`/admin/clients/${lead.code.client.id}`}>{t('leads.sent_by', { name: lead.code.client.display_name })}</Link> : t(`leads.code_kind.${lead.code.kind}`)}</span>] as [string, ReactNode]] : []),
            ]} />
            {lead.message && (
              <div className="mt-5 rounded-md border border-line bg-ivory/60 p-4 text-[13.5px] leading-relaxed whitespace-pre-wrap dark:border-night-3 dark:bg-night/40" dir="auto">{lead.message}</div>
            )}
          </Card>

          <LinkedTasks field="lead_id" id={lead.id} />

          <Card>
            <CardHeader title={t('leads.sections.activity')} subtitle={t('leads.activity_sub')} />
            {can('crm.manage') && (
              <form className="mb-6 space-y-3 rounded-md border border-line p-3 dark:border-night-3" onSubmit={(e) => { e.preventDefault(); if (activity.body.trim()) addActivity.mutate(); }}>
                <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('leads.activity_type')}>
                  {ACTIVITY_TYPES.map((tp) => (
                    <button key={tp} type="button" role="radio" aria-checked={activity.type === tp} onClick={() => setActivity((a) => ({ ...a, type: tp }))}
                      className={`rounded-full border px-3 py-1 text-[12px] ${activity.type === tp ? 'border-taupe bg-taupe text-ivory dark:border-sage dark:bg-sage dark:text-charcoal' : 'border-line text-taupe dark:border-night-3 dark:text-ivory/60'}`}>
                      {label('activity_type', tp)}
                    </button>
                  ))}
                </div>
                <Textarea rows={3} value={activity.body} onChange={(e) => setActivity((a) => ({ ...a, body: e.target.value }))} placeholder={t('leads.activity_placeholder')} aria-label={t('leads.activity_placeholder')} />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Input type="datetime-local" className="w-auto" value={activity.occurred_at} onChange={(e) => setActivity((a) => ({ ...a, occurred_at: e.target.value }))} aria-label={t('leads.activity_date')} />
                  <Button type="submit" variant="primary" size="sm" loading={addActivity.isPending} disabled={!activity.body.trim()} icon={<NotebookPen className="h-3.5 w-3.5" />}>{t('leads.add_activity')}</Button>
                </div>
              </form>
            )}
            {!lead.activities?.length ? <p className="text-[13px] text-taupe">{t('leads.no_activity')}</p> : (
              <ol className="relative space-y-5 border-s border-line ps-5 dark:border-night-3">
                {lead.activities.map((a) => (
                  <li key={a.id} className="relative">
                    <span className="absolute -start-[25px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-taupe dark:border-night-2 dark:bg-sage" />
                    <div className="flex flex-wrap items-baseline gap-x-2 text-[12px] text-taupe dark:text-ivory/55">
                      <span className="font-semibold text-charcoal dark:text-ivory">{label('activity_type', a.type)}</span>
                      <span>{a.user?.name ?? t('leads.system')}</span>
                      <span>· {dateTime(a.occurred_at, locale)}</span>
                    </div>
                    {a.body && <p className="mt-1 whitespace-pre-wrap text-[13.5px] text-charcoal dark:text-ivory/90" dir="auto">{a.body}</p>}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title={t('leads.sections.pipeline')} />
            <div className="space-y-4">
              <Field label={t('leads.fields.status')}>
                <Select value={lead.status} disabled={!can('crm.manage') || update.isPending} onChange={(e) => update.mutate({ status: e.target.value as LeadStatus })}>
                  {(meta?.lead.statuses ?? [lead.status]).map((s) => <option key={s} value={s}>{label('lead_status', s)}</option>)}
                </Select>
              </Field>
              <Field label={t('leads.fields.assigned_to')}>
                <div className="flex gap-2">
                  <Select value={lead.assigned_to?.id ?? ''} disabled={!can('crm.manage') || update.isPending} onChange={(e) => update.mutate({ assigned_to: e.target.value ? Number(e.target.value) : null })}>
                    <option value="">{t('leads.unassigned')}</option>
                    {meta?.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </Select>
                  {can('crm.manage') && user && lead.assigned_to?.id !== user.id && <Button onClick={() => update.mutate({ assigned_to: user.id })}>{t('leads.assign_me')}</Button>}
                </div>
              </Field>
              <div className="flex flex-wrap gap-2 pt-1">
                {can('quotes.manage') && <Button variant="primary" icon={<FileSpreadsheet className="h-4 w-4" />} onClick={createQuote}>{t('leads.create_quote')}</Button>}
                {can('crm.manage') && !lead.client_id && <Button icon={<Building2 className="h-4 w-4" />} onClick={() => setConvertOpen(true)}>{t('leads.convert')}</Button>}
                {lead.client_id && <Link className={buttonClass('secondary')} to={`/admin/clients/${lead.client_id}`}><Users className="h-4 w-4" />{t('leads.view_client')}</Link>}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title={t('leads.sections.consent')} actions={<ShieldCheck className="h-4 w-4 text-taupe" />} />
            <Dl items={[
              [t('leads.fields.consent_at'), lead.consent_at ? dateTime(lead.consent_at, locale) : <span className="text-[#9b3d33]">{t('leads.no_consent')}</span>],
              [t('leads.fields.privacy_version'), lead.privacy_version],
              [t('leads.fields.source'), label('lead_source', lead.source)],
              [t('leads.fields.page_url'), lead.page_url ? <a key="u" href={lead.page_url} target="_blank" rel="noopener noreferrer" className="break-all hover:underline" dir="ltr">{lead.page_url}</a> : null],
              ...(lead.utm && Object.keys(lead.utm).length ? [[t('leads.fields.utm'), <span key="utm" dir="ltr" className="font-mono text-[11.5px]">{Object.entries(lead.utm).map(([k, v]) => `${k}=${v}`).join(' · ')}</span>] as [string, ReactNode]] : []),
              [t('leads.fields.last_contacted_at'), lead.last_contacted_at ? relativeTime(lead.last_contacted_at, locale) : null],
            ]} />
          </Card>

          {(lead.guide_downloads?.length ?? 0) > 0 && (
            <Card>
              <CardHeader title={t('leads.sections.guide_downloads')} />
              <ul className="space-y-3 text-[12.5px]">
                {lead.guide_downloads!.map((g) => (
                  <li key={g.id} className="rounded-md border border-line p-3 dark:border-night-3">
                    <p className="font-medium">{g.guide?.title ?? t('guides.guide')} <span className="text-taupe">v{g.guide?.version}</span> · {LOCALE_META[g.locale]?.short}</p>
                    <p className="mt-1 text-taupe dark:text-ivory/55">{t('leads.download_line', { count: g.download_count, date: date(g.created_at, locale) })}{g.emailed ? ` · ${t('leads.emailed')}` : ''}</p>
                    <p className="text-taupe-light">{t('leads.link_expires', { date: dateTime(g.expires_at, locale) })}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {(lead.quotations?.length ?? 0) > 0 && (
            <Card>
              <CardHeader title={t('nav.quotations')} />
              <ul className="divide-y divide-line text-[13px] dark:divide-night-3">
                {lead.quotations!.map((qt) => (
                  <li key={qt.id}><Link to={`/admin/quotations/${qt.id}`} className="flex items-center justify-between gap-2 py-2 hover:underline"><span className="font-mono text-[12px]">{qt.number}</span><StatusBadge group="quotation_status" value={qt.status} /><span className="tabular-nums">{money(qt.total, qt.currency, locale)}</span></Link></li>
                ))}
              </ul>
            </Card>
          )}

          {(lead.conversations?.length ?? 0) > 0 && (
            <Card>
              <CardHeader title={t('nav.chat')} />
              <ul className="space-y-2 text-[13px]">
                {lead.conversations!.map((c) => (
                  <li key={c.id}><Link to={`/admin/chat/${c.id}`} className="inline-flex items-center gap-2 hover:underline"><MessagesSquare className="h-4 w-4 text-taupe" />{t('chat.conversation_n', { id: c.id })} · {relativeTime(c.last_message_at, locale)}</Link></li>
                ))}
              </ul>
            </Card>
          )}

          {can('crm.manage') && (
            <Button variant="ghost" className="text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />}
              onClick={async () => { if (await confirm({ title: t('leads.delete_title'), message: t('leads.delete_text'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(); }}>
              {t('leads.delete')}
            </Button>
          )}
          {lead.preferred_meeting_at && <p className="flex items-center gap-2 text-[12.5px] text-taupe"><CalendarClock className="h-4 w-4" />{t('leads.meeting_requested', { date: dateTime(lead.preferred_meeting_at, locale) })}</p>}
        </div>
      </div>

      <LeadForm open={editOpen} onClose={() => setEditOpen(false)} lead={lead} onSaved={() => q.refetch()} />
      <ConvertDialog open={convertOpen} onClose={() => setConvertOpen(false)} lead={lead} onDone={(c) => { q.refetch(); navigate(`/admin/quotations/new?client_id=${c.id}&lead_id=${lead.id}${coupon}`); }} />
    </div>
  );
}

function ConvertDialog({ open, onClose, lead, onDone }: { open: boolean; onClose: () => void; lead: Lead; onDone: (c: Client) => void }) {
  const { t } = useT();
  const toast = useToast();
  const qc = useQueryClient();
  const [form, setForm] = useState({ type: 'individual', company_name: '', address: '', ice: '' });
  const convert = useMutation({
    mutationFn: () => api.post<Wrapped<Client>>(`admin/leads/${lead.id}/convert`, form),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admin', 'clients'] });
      toast(t('leads.converted', { name: res.data.display_name }));
      onClose();
      onDone(res.data);
    },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  return (
    <Modal open={open} onClose={onClose} title={t('leads.convert_title')}
      footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={convert.isPending} onClick={() => convert.mutate()}>{t('leads.convert_submit')}</Button></>}>
      <p className="mb-4 text-[13px] text-taupe dark:text-ivory/60">{t('leads.convert_text', { name: lead.full_name })}</p>
      {lead.client_id === null && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('clients.fields.type')}>
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="individual">{t('enums.client_type.individual')}</option>
              <option value="company">{t('enums.client_type.company')}</option>
            </Select>
          </Field>
          {form.type === 'company' && <Field label={t('clients.fields.company_name')}><Input value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} /></Field>}
          {form.type === 'company' && <Field label={t('clients.fields.ice')}><Input value={form.ice} onChange={(e) => setForm({ ...form, ice: e.target.value })} /></Field>}
          <Field label={t('clients.fields.address')} className="sm:col-span-2"><Textarea rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
        </div>
      )}
    </Modal>
  );
}
