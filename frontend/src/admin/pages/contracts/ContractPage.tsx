import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Download, ExternalLink, PenLine, Send, Trash2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { LOCALE_META, LOCALES } from '@/lib/locales';
import { Markdown } from '@/lib/markdown';
import { SignaturePad } from '@/components/SignaturePad';
import type { Contract, Paginated, Supplier, TeamMember, Wrapped } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date, dateTime } from '../../core/format';
import { whatsappLink } from '../../core/utils';
import { useBreadcrumbLabel } from '../../core/breadcrumbs';
import { Badge, Button, Card, CardHeader, Dl, ErrorState, Field, Input, Modal, PageHeader, Select, Skeleton, Textarea, buttonClass, useConfirm, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { useClientOptions } from '../crm/ClientProjects';
import { CrmLinkFields } from '../planning/CrmLinkFields';
import { FieldNames, useTemplates } from './Templates';

const CONTRACT_TEXT = 'prose prose-sm prose-neutral max-w-none dark:prose-invert [&>:first-child]:mt-0! prose-headings:font-semibold prose-h2:mt-6 prose-h2:text-[17px] prose-h3:text-[15px]';

export default function ContractPage() {
  const { id } = useParams();
  const q = useQuery({
    queryKey: ['admin', 'contracts', 'detail', id], enabled: !!id && id !== 'new', refetchInterval: 30_000, staleTime: 0,
    queryFn: () => api.get<Wrapped<Contract>>(`admin/contracts/${id}`).then((r) => r.data),
  });
  const { t } = useT();
  useBreadcrumbLabel(id === 'new' ? t('contracts.new') : q.data?.reference);
  if (id === 'new') return <Editor key="new" contract={null} />;
  if (q.isError && !q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <div className="space-y-4"><Skeleton className="h-12" /><Skeleton className="h-96" /></div>;
  return q.data.status === 'draft' ? <Editor key={q.data.id} contract={q.data} /> : <Sent contract={q.data} />;
}

function useContractAction(contract: Contract | null) {
  const qc = useQueryClient();
  const toast = useToast();
  return {
    saved: (r: Wrapped<Contract>) => { qc.setQueryData(['admin', 'contracts', 'detail', String(r.data.id)], r.data); qc.invalidateQueries({ queryKey: ['admin', 'contracts', 'list'] }); },
    failed: (e: unknown) => { if (contract) qc.invalidateQueries({ queryKey: ['admin', 'contracts', 'detail', String(contract.id)] }); toast((e as Error).message, 'error'); },
  };
}

function useRemove(contract: Contract | null) {
  const { t } = useT();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const toast = useToast();
  const remove = useMutation({
    mutationFn: () => api.del(`admin/contracts/${contract!.id}`), onError: (e) => toast((e as Error).message, 'error'),
    onSuccess: () => { navigate('/admin/contracts'); qc.removeQueries({ queryKey: ['admin', 'contracts', 'detail', String(contract!.id)] }); qc.invalidateQueries({ queryKey: ['admin', 'contracts', 'list'] }); },
  });
  return <Button variant="ghost" className="text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />} loading={remove.isPending} onClick={async () => { if (await confirm({ title: t('contracts.delete_title'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(); }}>{t('common.delete')}</Button>;
}

function Editor({ contract }: { contract: Contract | null }) {
  const { t } = useT();
  const label = useEnumLabel();
  const { can } = useAuth();
  const meta = useMeta().data;
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [params] = useSearchParams();
  const templates = useTemplates().data;
  const { saved, failed } = useContractAction(contract);
  const removeButton = useRemove(contract);
  const c = contract;
  const fromRecord = () => ({
    kind: c?.kind ?? params.get('kind') ?? '', title: c?.title ?? '', locale: c?.locale ?? 'fr', body: c?.body ?? '', signer_name: c?.signer_name ?? '', signer_email: c?.signer_email ?? '', signer_phone: c?.signer_phone ?? '',
    expires_on: c?.expires_on ?? '', client_id: String(c?.client?.id ?? params.get('client_id') ?? ''), client_project_id: String(c?.client_project?.id ?? ''), lead_id: '', team_member_id: String(c?.team_member?.id ?? ''), supplier_id: String(c?.supplier?.id ?? ''),
  });
  const [f, setF] = useState(fromRecord);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const kinds = meta?.contract.kinds ?? [];
  const kind = f.kind || kinds[0] || 'client';
  const up = (p: Partial<typeof f>) => setF((v) => ({ ...v, ...p }));
  const clients = useClientOptions(can('crm.view')).data ?? [];
  const members = useQuery({ queryKey: ['admin', 'team', 'options'], enabled: kind === 'employment', queryFn: () => api.get<Paginated<TeamMember>>('admin/team-members', { per_page: 100 }).then((r) => r.data) }).data ?? [];
  const suppliers = useQuery({ queryKey: ['admin', 'suppliers', 'contract-options'], enabled: kind === 'supplier' && can('purchases.view'), queryFn: () => api.get<Paginated<Supplier>>('admin/suppliers', { per_page: 100 }).then((r) => r.data) }).data ?? [];
  // The person who signs is proposed from the record chosen, and can still be changed.
  const sign = (name?: string | null, email?: string | null, phone?: string | null) => ({ signer_name: name ?? '', signer_email: email ?? '', signer_phone: phone ?? '' });
  useEffect(() => {
    const first = clients.find((x) => String(x.id) === f.client_id);
    if (!c && first && !f.signer_name) up(sign(first.display_name, first.email, first.phone));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clients.length]);

  const body = () => ({
    kind, title: f.title, locale: f.locale, body: f.body, signer_name: f.signer_name, signer_email: f.signer_email || null, signer_phone: f.signer_phone || null, expires_on: f.expires_on || null,
    client_id: kind === 'client' && f.client_id ? Number(f.client_id) : null, client_project_id: kind === 'client' && f.client_project_id ? Number(f.client_project_id) : null,
    team_member_id: kind === 'employment' && f.team_member_id ? Number(f.team_member_id) : null, supplier_id: kind === 'supplier' && f.supplier_id ? Number(f.supplier_id) : null,
  });
  const save = useMutation({
    mutationFn: async (send: boolean) => {
      const r = c ? await api.put<Wrapped<Contract>>(`admin/contracts/${c.id}`, body()) : await api.post<Wrapped<Contract>>('admin/contracts', body());
      saved(r);
      return send ? api.post<Wrapped<Contract>>(`admin/contracts/${r.data.id}/send`) : r;
    },
    onSuccess: (r) => {
      saved(r);
      setErrors({});
      toast(t(r.data.status === 'sent' ? 'contracts.ready' : 'common.saved'));
      if (!c) navigate(`/admin/contracts/${r.data.id}`, { replace: true });
      else if (r.data.status === 'draft') up({ body: r.data.body ?? '' });
    },
    onError: (e) => { if (e instanceof ApiError) setErrors(e.errors); failed(e); },
  });
  const complete = !!f.title.trim() && !!f.signer_name.trim();
  return (
    <div>
      <PageHeader title={c ? <span dir="auto">{c.title}</span> : t('contracts.new')} subtitle={c && <span className="flex items-center gap-2"><bdi className="font-mono">{c.reference}</bdi><StatusBadge group="contract_status" value="draft" /></span>}
        actions={<>
          <Button loading={save.isPending && !save.variables} disabled={!complete || save.isPending} onClick={() => save.mutate(false)}>{t('contracts.save_draft')}</Button>
          <Button variant="primary" icon={<Send className="flip-rtl h-4 w-4" />} disabled={!complete || !f.body.trim() || save.isPending} loading={save.isPending && !!save.variables}
            onClick={async () => { if (await confirm({ title: t('contracts.send_title'), message: t('contracts.send_text'), confirmLabel: t('contracts.send') })) save.mutate(true); }}>{t('contracts.send')}</Button>
        </>} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card>
          <div className="space-y-4">
            <Field label={t('contracts.fields.title')} required error={errors.title?.[0]}><Input value={f.title} maxLength={190} dir="auto" placeholder={t('contracts.title_placeholder')} onChange={(e) => up({ title: e.target.value })} /></Field>
            {!!templates?.data.some((x) => x.kind === kind) && (
              <Field label={t('contracts.from_template')}>
                <Select value="" onChange={async (e) => {
                  const x = templates!.data.find((y) => String(y.id) === e.target.value);
                  if (x && (!f.body.trim() || await confirm({ title: t('contracts.replace_text'), confirmLabel: t('contracts.replace') }))) up({ body: x.body, locale: x.locale, title: f.title || x.name });
                }}><option value="">{t('contracts.choose_template')}</option>{templates!.data.filter((x) => x.kind === kind).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>
              </Field>
            )}
            <Field label={t('contracts.fields.body')} hint={t('contracts.format_hint')} error={errors.body?.[0]}><Textarea rows={22} dir="auto" value={f.body} onChange={(e) => up({ body: e.target.value })} /></Field>
            <FieldNames fields={templates?.fields ?? []} onPick={(name) => up({ body: `${f.body}{{${name}}}` })} />
          </div>
        </Card>
        <div className="space-y-5">
          <Card>
            <CardHeader title={t('contracts.who_signs')} />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
              <Field label={t('contracts.fields.kind')}><Select value={kind} onChange={(e) => up({ kind: e.target.value })}>{kinds.map((k) => <option key={k} value={k}>{label('contract_kind', k)}</option>)}</Select></Field>
              {kind === 'client' && <CrmLinkFields form={f} record={c ? { client: c.client && { id: c.client.id, display_name: c.client.name }, client_project: c.client_project } : null}
                onChange={(p) => { const x = p.client_id && p.client_id !== f.client_id ? clients.find((y) => String(y.id) === p.client_id) : null; up({ ...p, ...(x ? sign(x.display_name, x.email, x.phone) : {}) }); }} />}
              {kind === 'employment' && <Field label={t('hr.person')}><Select value={f.team_member_id} onChange={(e) => { const x = members.find((m) => String(m.id) === e.target.value); up({ team_member_id: e.target.value, ...(x ? sign(x.full_name, x.email, x.phone) : {}) }); }}><option value="">—</option>{c?.team_member && !members.some((m) => m.id === c.team_member!.id) && <option value={c.team_member.id}>{c.team_member.name}</option>}{members.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}</Select></Field>}
              {kind === 'supplier' && <Field label={t('purchases.fields.supplier')}><Select value={f.supplier_id} onChange={(e) => { const x = suppliers.find((m) => String(m.id) === e.target.value); up({ supplier_id: e.target.value, ...(x ? sign(x.name, x.email, x.phone) : {}) }); }}><option value="">—</option>{c?.supplier && !suppliers.some((m) => m.id === c.supplier!.id) && <option value={c.supplier.id}>{c.supplier.name}</option>}{suppliers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select></Field>}
              <Field label={t('contracts.fields.signer_name')} required error={errors.signer_name?.[0]}><Input value={f.signer_name} maxLength={120} dir="auto" onChange={(e) => up({ signer_name: e.target.value })} /></Field>
              <Field label={t('contracts.fields.signer_phone')} hint={t('contracts.phone_hint')} error={errors.signer_phone?.[0]}><Input dir="ltr" value={f.signer_phone} maxLength={40} onChange={(e) => up({ signer_phone: e.target.value })} /></Field>
              <Field label={t('contracts.fields.signer_email')} error={errors.signer_email?.[0]}><Input type="email" dir="ltr" value={f.signer_email} onChange={(e) => up({ signer_email: e.target.value })} /></Field>
              <Field label={t('contracts.fields.locale')}><Select value={f.locale} onChange={(e) => up({ locale: e.target.value as typeof f.locale })}>{LOCALES.map((l) => <option key={l} value={l}>{LOCALE_META[l].label}</option>)}</Select></Field>
              <Field label={t('contracts.fields.expires_on')} error={errors.expires_on?.[0]}><Input type="date" value={f.expires_on} onChange={(e) => up({ expires_on: e.target.value })} /></Field>
            </div>
          </Card>
          {c && removeButton}
        </div>
      </div>
    </div>
  );
}

function Sent({ contract: c }: { contract: Contract }) {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const meta = useMeta().data;
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const { saved, failed } = useContractAction(c);
  const removeButton = useRemove(c);
  const [signing, setSigning] = useState(false);
  const [drawing, setDrawing] = useState<string | null>(null);
  const manage = !!meta?.contract.kinds.includes(c.kind);
  const cancel = useMutation({ mutationFn: () => api.post<Wrapped<Contract>>(`admin/contracts/${c.id}/cancel`), onSuccess: saved, onError: failed });
  const duplicate = useMutation({ mutationFn: () => api.post<Wrapped<Contract>>(`admin/contracts/${c.id}/duplicate`), onSuccess: (r) => { saved(r); navigate(`/admin/contracts/${r.data.id}`); }, onError: failed });
  const sign = useMutation({ mutationFn: () => api.post<Wrapped<Contract>>(`admin/contracts/${c.id}/sign`, { signature: drawing }), onSuccess: (r) => { saved(r); setSigning(false); toast(t('contracts.signed_ok')); }, onError: failed });
  const url = window.location.origin + c.public_path;
  const wa = whatsappLink(c.signer_phone);
  const waiting = c.status === 'sent' && !c.is_expired;
  return (
    <div>
      <PageHeader title={<span dir="auto">{c.title}</span>} subtitle={<span className="flex flex-wrap items-center gap-2"><bdi className="font-mono">{c.reference}</bdi>{c.is_expired ? <Badge tone="warning">{t('contracts.expired')}</Badge> : <StatusBadge group="contract_status" value={c.status} />}</span>}
        actions={<Button icon={<Download className="h-4 w-4" />} onClick={() => api.download(`admin/contracts/${c.id}/pdf`, undefined, `${c.reference}.pdf`).catch(failed)}>PDF</Button>} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card><div dir={LOCALE_META[c.locale].dir}><Markdown source={c.body} className={CONTRACT_TEXT} /></div></Card>
        <div className="space-y-5">
          {waiting && manage && (
            <Card>
              <CardHeader title={t('contracts.signing_page')} subtitle={t('contracts.signing_page_help', { name: c.signer_name })} />
              <div className="flex flex-wrap gap-2">
                {wa && <a className={buttonClass('primary', 'sm')} href={`${wa}?text=${encodeURIComponent(`A-FRAME DREAM · ${c.title}\n${url}`)}`} target="_blank" rel="noopener noreferrer">{t('tickets.send_whatsapp')}</a>}
                <Button size="sm" icon={<Copy className="h-3.5 w-3.5" />} onClick={() => navigator.clipboard.writeText(url).then(() => toast(t('tickets.copied')), () => toast(url))}>{t('tickets.copy_link')}</Button>
                <a className={buttonClass('ghost', 'sm')} href={c.public_path!} target="_blank" rel="noopener"><ExternalLink className="h-3.5 w-3.5" />{t('tickets.open_page')}</a>
              </div>
            </Card>
          )}
          <Card>
            <CardHeader title={t('contracts.follow_up')} />
            <Dl items={[
              [t('contracts.fields.signer_name'), c.signer_name], [t('contracts.sent_at'), dateTime(c.sent_at, locale)], [t('contracts.viewed_at'), c.viewed_at ? dateTime(c.viewed_at, locale) : t('contracts.not_yet')],
              ...(c.expires_on ? [[t('contracts.fields.expires_on'), date(c.expires_on, locale)] as [string, string]] : []),
              ...(c.declined_at ? [[t('contracts.declined_at'), <>{dateTime(c.declined_at, locale)}{c.decline_reason && <span className="block whitespace-pre-wrap" dir="auto">{c.decline_reason}</span>}</>] as [string, React.ReactNode]] : []),
              [t('contracts.signed_at'), c.signed_at ? <>{dateTime(c.signed_at, locale)}<span className="block text-[12px] text-taupe dark:text-ivory/55">{c.signed_name} · IP <bdi>{c.signer_ip}</bdi></span></> : t('contracts.not_yet')],
              [t('contracts.company_signed_at'), c.company_signed_at ? <>{dateTime(c.company_signed_at, locale)}<span className="block text-[12px] text-taupe dark:text-ivory/55">{c.company_signed_name}</span></> : t('contracts.not_yet')],
            ]} />
            {manage && !c.company_signed_at && (c.status === 'signed' || waiting) && <Button variant="primary" className="mt-4" icon={<PenLine className="h-4 w-4" />} onClick={() => { setDrawing(null); setSigning(true); }}>{t('contracts.sign_company')}</Button>}
          </Card>
          {manage && (
            <div className="flex flex-wrap gap-2">
              <Button icon={<Copy className="h-4 w-4" />} loading={duplicate.isPending} onClick={() => duplicate.mutate()}>{t('contracts.duplicate')}</Button>
              {c.status === 'sent' && <Button loading={cancel.isPending} onClick={async () => { if (await confirm({ title: t('contracts.cancel_title'), message: t('contracts.cancel_text'), danger: true, confirmLabel: t('contracts.cancel_contract') })) cancel.mutate(); }}>{t('contracts.cancel_contract')}</Button>}
              {c.status !== 'signed' && removeButton}
            </div>
          )}
        </div>
      </div>
      {signing && (
        <Modal open onClose={() => setSigning(false)} title={t('contracts.sign_company')} footer={<><Button variant="ghost" onClick={() => setSigning(false)}>{t('common.cancel')}</Button><Button variant="primary" disabled={!drawing} loading={sign.isPending} onClick={() => sign.mutate()}>{t('contracts.sign')}</Button></>}>
          <SignaturePad label={t('contracts.draw_here')} clearLabel={t('contracts.clear')} onChange={setDrawing} />
        </Modal>
      )}
    </div>
  );
}
