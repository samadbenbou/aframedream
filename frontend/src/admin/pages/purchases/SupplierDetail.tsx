import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Mail, Pencil, Phone, Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import type { PurchaseTotals, Supplier } from '@/lib/types';
import { WhatsAppIcon } from '@/components/icons/Social';
import { useAuth } from '../../core/auth';
import { useBreadcrumbLabel } from '../../core/breadcrumbs';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { date, money } from '../../core/format';
import { whatsappLink } from '../../core/utils';
import { Badge, Button, Card, CardHeader, Dl, ErrorState, PageHeader, Skeleton, Table, Td, Th, Tr, buttonClass, useConfirm, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { SupplierForm } from './SupplierForm';
import { TotalsTiles } from './TotalsTiles';

export default function SupplierDetail() {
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
  const q = useQuery({ queryKey: ['admin', 'suppliers', 'detail', id], queryFn: () => api.get<{ data: Supplier; totals: PurchaseTotals[] }>(`admin/suppliers/${id}`) });
  const s = q.data?.data;
  useBreadcrumbLabel(s?.name);
  const remove = useMutation({
    mutationFn: () => api.del(`admin/suppliers/${id}`),
    onSuccess: () => { navigate('/admin/suppliers'); qc.removeQueries({ queryKey: ['admin', 'suppliers', 'detail', id] }); qc.invalidateQueries({ queryKey: ['admin', 'suppliers'] }); toast(t('common.deleted')); },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!s) return <Skeleton className="h-72" />;
  const wa = whatsappLink(s.phone);
  const manage = can('purchases.manage');
  return (
    <div>
      <PageHeader
        back={<Link to="/admin/suppliers" className="mb-2 inline-flex items-center gap-1 text-[12.5px] text-taupe hover:text-charcoal dark:text-ivory/55"><ArrowLeft className="flip-rtl h-3.5 w-3.5" />{t('nav.suppliers')}</Link>}
        title={s.name}
        subtitle={<><span className="font-mono">{s.reference}</span> · {label('supplier_category', s.category)}{!s.is_active && <Badge className="ms-2">{t('suppliers.inactive')}</Badge>}</>}
        actions={
          <>
            {s.email && <a href={`mailto:${s.email}`} className={buttonClass('secondary')}><Mail className="h-4 w-4" />{t('leads.actions.email')}</a>}
            {s.phone && <a href={`tel:${s.phone.replace(/\s/g, '')}`} className={buttonClass('secondary')}><Phone className="h-4 w-4" />{t('leads.actions.call')}</a>}
            {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary')}><WhatsAppIcon className="h-4 w-4" />WhatsApp</a>}
            {manage && <Button icon={<Pencil className="h-4 w-4" />} onClick={() => setEdit(true)}>{t('common.edit')}</Button>}
            {manage && <Link to={`/admin/supplier-invoices?supplier_id=${s.id}&open=new`} className={buttonClass('primary')}><Plus className="h-4 w-4" />{t('purchases.new')}</Link>}
          </>
        }
      />
      <TotalsTiles totals={q.data!.totals} />
      <div className="grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card>
          <CardHeader title={t('clients.details')} />
          <Dl items={[
            [t('suppliers.fields.contact_name'), s.contact_name],
            [t('suppliers.fields.email'), s.email ? <span dir="ltr">{s.email}</span> : null],
            [t('suppliers.fields.phone'), s.phone ? <span dir="ltr">{s.phone}</span> : null],
            [t('suppliers.fields.address'), [s.address, s.city, s.country].filter(Boolean).join(', ') || null],
            [t('suppliers.fields.ice'), s.ice], [t('suppliers.fields.tax_id'), s.tax_id],
            ...(manage ? [[t('suppliers.fields.bank_name'), s.bank_name ?? null], [t('suppliers.fields.bank_rib'), s.bank_rib ? <span dir="ltr">{s.bank_rib}</span> : null]] as Array<[string, React.ReactNode]> : []),
            [t('suppliers.fields.payment_terms_days'), s.payment_terms_days],
          ]} />
          {s.notes && <p className="mt-4 whitespace-pre-wrap rounded-md bg-ivory/70 p-3 text-[13px] dark:bg-night/40" dir="auto">{s.notes}</p>}
          {manage && (
            <Button variant="ghost" className="mt-5 text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />}
              onClick={async () => { if (await confirm({ title: t('suppliers.delete_title'), message: t('suppliers.delete_text'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(); }}>{t('common.delete')}</Button>
          )}
        </Card>
        <Card padded={false}>
          <div className="p-5 pb-3"><CardHeader className="mb-0" title={t('nav.supplier_invoices')} /></div>
          {!s.invoices?.length ? <p className="px-5 pb-5 text-[13px] text-taupe">{t('purchases.empty')}</p> : (
            <Table>
              <thead><tr><Th>{t('purchases.fields.supplier_number')}</Th><Th className="hidden md:table-cell">{t('documents.due_date')}</Th><Th className="text-end">{t('documents.total')}</Th><Th className="hidden text-end sm:table-cell">{t('documents.balance_due')}</Th><Th>{t('common.status')}</Th></tr></thead>
              <tbody>
                {s.invoices.map((i) => (
                  <Tr key={i.id} onClick={() => navigate(`/admin/supplier-invoices?supplier_id=${s.id}&open=${i.id}`)}>
                    <Td><p className="font-mono text-[12.5px]"><bdi>{i.supplier_number}</bdi></p><p className="text-[11.5px] text-taupe">{date(i.issue_date, locale)}{i.client_project ? ` · ${i.client_project.name}` : ''}</p></Td>
                    <Td className="hidden whitespace-nowrap text-[12.5px] md:table-cell">{date(i.due_date, locale)}</Td>
                    <Td className="whitespace-nowrap text-end tabular-nums">{money(i.total, i.currency, locale)}</Td>
                    <Td className="hidden whitespace-nowrap text-end tabular-nums sm:table-cell">{money(i.status === 'cancelled' ? 0 : i.balance_due, i.currency, locale)}</Td>
                    <Td><StatusBadge group="supplier_invoice_status" value={i.status} /></Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>
      <SupplierForm open={edit} onClose={() => setEdit(false)} supplier={s} onSaved={() => q.refetch()} />
    </div>
  );
}
