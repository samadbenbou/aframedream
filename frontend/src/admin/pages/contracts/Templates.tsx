import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { LOCALE_META, LOCALES } from '@/lib/locales';
import type { ContractTemplate } from '@/lib/types';
import { useT, useEnumLabel } from '../../core/i18n';
import { useMeta } from '../../core/meta';
import { Button, Field, Input, Modal, Select, Textarea, useConfirm, useToast } from '../../components/ui';

export const useTemplates = () => useQuery({ queryKey: ['admin', 'contract-templates'], queryFn: () => api.get<{ data: ContractTemplate[]; fields: string[] }>('admin/contract-templates') });

/** Texts to start a contract from. Words between double braces are replaced by the details of the person or project. */
export function Templates({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const meta = useMeta().data;
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const q = useTemplates();
  const [f, setF] = useState<(Omit<ContractTemplate, 'id'> & { id?: number }) | null>(null);
  const done = () => { qc.invalidateQueries({ queryKey: ['admin', 'contract-templates'] }); setF(null); };
  const failed = (e: unknown) => toast((e as Error).message, 'error');
  const save = useMutation({ mutationFn: () => (f!.id ? api.put(`admin/contract-templates/${f!.id}`, f) : api.post('admin/contract-templates', f)), onSuccess: () => { toast(t('common.saved')); done(); }, onError: failed });
  const remove = useMutation({ mutationFn: (id: number) => api.del(`admin/contract-templates/${id}`), onSuccess: done, onError: failed });
  return (
    <Modal open size="lg" onClose={onClose} title={t('contracts.templates')}
      footer={f ? <>
        {f.id && <Button variant="ghost" className="me-auto text-[#9b3d33]" loading={remove.isPending} onClick={async () => { if (await confirm({ title: t('contracts.delete_template'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(f.id!); }}>{t('common.delete')}</Button>}
        <Button onClick={() => setF(null)}>{t('common.back')}</Button><Button variant="primary" disabled={!f.name.trim() || !f.body.trim()} loading={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button>
      </> : <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setF({ name: '', kind: meta?.contract.kinds[0] ?? 'client', locale: 'fr', body: '' })}>{t('contracts.new_template')}</Button>}>
      {!f ? (!q.data?.data.length ? <p className="text-[13.5px] text-taupe dark:text-ivory/60">{t('contracts.no_template')}</p> : (
        <ul className="divide-y divide-line dark:divide-night-3">{q.data.data.map((x) => <li key={x.id}><button type="button" className="flex w-full items-center justify-between gap-3 py-3 text-start hover:underline" onClick={() => setF(x)}><span className="font-medium" dir="auto">{x.name}</span><span className="text-[12.5px] text-taupe dark:text-ivory/60">{label('contract_kind', x.kind)} · {LOCALE_META[x.locale].label}</span></button></li>)}</ul>
      )) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t('contracts.template_name')} required><Input value={f.name} maxLength={190} dir="auto" onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label={t('contracts.fields.kind')}><Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{meta?.contract.kinds.map((k) => <option key={k} value={k}>{label('contract_kind', k)}</option>)}</Select></Field>
          <Field label={t('contracts.fields.locale')}><Select value={f.locale} onChange={(e) => setF({ ...f, locale: e.target.value as ContractTemplate['locale'] })}>{LOCALES.map((l) => <option key={l} value={l}>{LOCALE_META[l].label}</option>)}</Select></Field>
          <Field label={t('contracts.fields.body')} required className="sm:col-span-3" hint={t('contracts.format_hint')}><Textarea rows={14} dir="auto" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
          <FieldNames fields={q.data?.fields ?? []} onPick={(name) => setF({ ...f, body: `${f.body}{{${name}}}` })} />
        </div>
      )}
    </Modal>
  );
}

export function FieldNames({ fields, onPick }: { fields: string[]; onPick: (name: string) => void }) {
  const { t } = useT();
  return (
    <div className="sm:col-span-full">
      <p className="mb-2 text-[12.5px] text-taupe dark:text-ivory/60">{t('contracts.fields_hint')}</p>
      <div className="flex flex-wrap gap-1.5">{fields.map((x) => <button key={x} type="button" title={`{{${x}}}`} onClick={() => onPick(x)} className="rounded-full border border-line px-2.5 py-1 text-[12px] hover:bg-sand-light/60 dark:border-night-3 dark:hover:bg-night-3">{t(`contracts.placeholders.${x}`)}</button>)}</div>
    </div>
  );
}
