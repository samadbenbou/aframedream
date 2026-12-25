import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download, FileSpreadsheet, Mail, Pencil, Phone, Receipt, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { LOCALE_META } from '@/lib/locales';
import type { Client, Wrapped } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useBreadcrumbLabel } from '../../core/breadcrumbs';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { date, money } from '../../core/format';
import { whatsappLink } from '../../core/utils';
import { Button, Card, CardHeader, Dl, ErrorState, PageHeader, ProgressBar, Skeleton, buttonClass, useConfirm, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { WhatsAppIcon } from '@/components/icons/Social';
import { ClientTickets } from '../tickets/ClientTickets';
import { ClientContracts } from '../contracts/ClientContracts';
import { LinkedTasks } from '../planning/LinkedTasks';
import { ClientForm } from './ClientForm';
import { ClientQrButton, ClientReferrals } from './ClientCodes';

export default function ClientDetail() {
  const { id } = useParams();
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { can } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const [edit, setEdit] = useState(false);
  const q = useQuery({ queryKey: ['admin', 'clients', 'detail', id], queryFn: () => api.get<Wrapped<Client>>(`admin/clients/${id}`).then((r) => r.data) });
  const c = q.data;
  useBreadcrumbLabel(c?.display_name);
  const remove = useMutation({
    mutationFn: () => api.del(`admin/clients/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'clients'] }); toast(t('common.deleted')); navigate('/admin/clients'); },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const sheet = useMutation({ mutationFn: () => api.download(`admin/clients/${id}/pdf`, undefined, `${c?.reference}.pdf`), onError: (e) => toast((e as Error).message, 'error') });
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!c) return <Skeleton className="h-72" />;
  const cur = c.quotations?.[0]?.currency ?? c.invoices?.[0]?.currency ?? 'MAD';
  const wa = whatsappLink(c.phone);
  return (
    <div>
      <PageHeader
        back={<Link to="/admin/clients" className="mb-2 inline-flex items-center gap-1 text-[12.5px] text-taupe hover:text-charcoal dark:text-ivory/55"><ArrowLeft className="flip-rtl h-3.5 w-3.5" />{t('nav.clients')}</Link>}
        title={c.display_name}
        subtitle={<><span className="font-mono">{c.reference}</span> · {label('client_type', c.type)}{c.company_name ? ` · ${c.name}` : ''}</>}
        actions={
          <>
            {c.email && <a href={`mailto:${c.email}`} className={buttonClass('secondary')}><Mail className="h-4 w-4" />{t('leads.actions.email')}</a>}
            {c.phone && <a href={`tel:${c.phone.replace(/\s/g, '')}`} className={buttonClass('secondary')}><Phone className="h-4 w-4" />{t('leads.actions.call')}</a>}
            {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary')}><WhatsAppIcon className="h-4 w-4" />WhatsApp</a>}
            <ClientQrButton client={c} />
            <Button icon={<Download className="h-4 w-4" />} loading={sheet.isPending} onClick={() => sheet.mutate()}>{t('clients.sheet')}</Button>
            {can('quotes.manage') && <Link to={`/admin/quotations/new?client_id=${c.id}`} className={buttonClass('primary')}><FileSpreadsheet className="h-4 w-4" />{t('quotations.new')}</Link>}
            {can('crm.manage') && <Button icon={<Pencil className="h-4 w-4" />} onClick={() => setEdit(true)}>{t('common.edit')}</Button>}
          </>
        }
      />
      {c.stats && (
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {(['quoted', 'invoiced', 'paid', 'balance'] as const).map((k) => (
            <Card key={k} className="p-4"><p className="text-[12px] text-taupe dark:text-ivory/55">{t(`clients.stats.${k}`)}</p><p className="mt-1 text-[18px] font-semibold tabular-nums">{money(c.stats![k], cur, locale)}</p></Card>
          ))}
        </div>
      )}
      <div className="grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card>
          <CardHeader title={t('clients.details')} />
          <Dl items={[
            [t('clients.fields.email'), c.email ? <span dir="ltr">{c.email}</span> : null],
            [t('clients.fields.phone'), c.phone ? <span dir="ltr">{c.phone}</span> : null],
            [t('clients.fields.address'), [c.address, c.city, c.country].filter(Boolean).join(', ') || null],
            [t('clients.fields.ice'), c.ice], [t('clients.fields.tax_id'), c.tax_id],
            [t('clients.fields.locale'), LOCALE_META[c.locale]?.label],
            [t('common.created'), date(c.created_at, locale)],
          ]} />
          {c.notes && <p className="mt-4 whitespace-pre-wrap rounded-md bg-ivory/70 p-3 text-[13px] dark:bg-night/40" dir="auto">{c.notes}</p>}
          {can('crm.manage') && (
            <Button variant="ghost" className="mt-5 text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />}
              onClick={async () => { if (await confirm({ title: t('clients.delete_title'), message: t('clients.delete_text'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(); }}>{t('clients.delete')}</Button>
          )}
        </Card>
        <div className="space-y-5">
          <ClientReferrals client={c} onChanged={() => q.refetch()} />
          <LinkedTasks field="client_id" id={c.id} />
          <ClientTickets id={c.id} />
          <ClientContracts id={c.id} />
          <Card>
            <CardHeader title={t('nav.client_projects')} actions={can('crm.manage') && <Link className="text-[12.5px] text-taupe hover:underline" to={`/admin/client-projects?client_id=${c.id}&new=1`}>{t('common.add')}</Link>} />
            {!c.projects?.length ? <p className="text-[13px] text-taupe">{t('projects_erp.empty')}</p> : (
              <ul className="space-y-3">{c.projects.map((p) => (
                <li key={p.id} className="rounded-md border border-line p-3 dark:border-night-3">
                  <div className="flex items-center justify-between gap-2"><p className="text-[13.5px] font-medium">{p.name}</p><StatusBadge group="project_status" value={p.status} /></div>
                  <p className="mt-0.5 text-[12px] text-taupe">{p.reference} · {p.location ?? '—'}</p>
                  <ProgressBar className="mt-2" value={p.progress} />
                </li>
              ))}</ul>
            )}
          </Card>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader title={t('nav.quotations')} />
              {!c.quotations?.length ? <p className="text-[13px] text-taupe">{t('quotations.empty')}</p> : (
                <ul className="divide-y divide-line text-[13px] dark:divide-night-3">{c.quotations.map((x) => (
                  <li key={x.id}><Link to={`/admin/quotations/${x.id}`} className="flex items-center justify-between gap-2 py-2.5 hover:underline"><span className="font-mono text-[12px]">{x.number}</span><StatusBadge group="quotation_status" value={x.status} /><span className="tabular-nums">{money(x.total, x.currency, locale)}</span></Link></li>
                ))}</ul>
              )}
            </Card>
            <Card>
              <CardHeader title={t('nav.invoices')} actions={<Receipt className="h-4 w-4 text-taupe" />} />
              {!c.invoices?.length ? <p className="text-[13px] text-taupe">{t('invoices.empty')}</p> : (
                <ul className="divide-y divide-line text-[13px] dark:divide-night-3">{c.invoices.map((x) => (
                  <li key={x.id}><Link to={`/admin/invoices/${x.id}`} className="flex items-center justify-between gap-2 py-2.5 hover:underline"><span className="font-mono text-[12px]">{x.number ?? t('invoices.draft')}</span><StatusBadge group="invoice_status" value={x.status} /><span className="tabular-nums">{money(x.total, x.currency, locale)}</span></Link></li>
                ))}</ul>
              )}
            </Card>
          </div>
          {!!c.leads?.length && (
            <Card>
              <CardHeader title={t('nav.leads')} />
              <ul className="divide-y divide-line text-[13px] dark:divide-night-3">{c.leads.map((l) => (
                <li key={l.id}><Link to={`/admin/leads/${l.id}`} className="flex items-center justify-between gap-2 py-2.5 hover:underline"><span>{l.reference} · {label('lead_source', l.source)}</span><StatusBadge group="lead_status" value={l.status} /></Link></li>
              ))}</ul>
            </Card>
          )}
        </div>
      </div>
      <ClientForm open={edit} onClose={() => setEdit(false)} client={c} onSaved={() => q.refetch()} />
    </div>
  );
}
