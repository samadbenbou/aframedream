import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Download, ExternalLink, FileUp, ImageUp, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import type { TeamDocument, TeamMember, Wrapped } from '@/lib/types';
import { QrCode } from '@/components/QrCode';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date } from '../../core/format';
import { todayIso } from '../../core/utils';
import { fitForUpload, squarePhoto } from '../../core/upload';
import { Badge, Button, Card, CardHeader, Field, Input, Select, Toggle, buttonClass, useConfirm, useToast } from '../../components/ui';

export function MemberPhoto({ member, className = 'h-10 w-10 text-[12px]' }: { member: Pick<TeamMember, 'full_name' | 'photo_url'>; className?: string }) {
  const initials = member.full_name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return member.photo_url
    ? <img src={member.photo_url} alt="" className={`shrink-0 rounded-full object-cover ${className}`} />
    : <span className={`flex shrink-0 items-center justify-center rounded-full bg-sand font-semibold text-charcoal dark:bg-night-3 dark:text-ivory/80 ${className}`} aria-hidden>{initials}</span>;
}

/** Photo, business card and documents of someone already saved. Each change is saved at once. */
export function MemberFiles({ member, manage, onChange }: { member: TeamMember; manage: boolean; onChange: (m: TeamMember) => void }) {
  const { t } = useT();
  const toast = useToast();
  const photo = useRef<HTMLInputElement>(null);
  const failed = (e: unknown) => toast((e as Error).message, 'error');
  const upload = useMutation({
    mutationFn: async (file: File) => { const body = new FormData(); body.append('photo', await squarePhoto(file)); return api.post<Wrapped<TeamMember>>(`admin/team-members/${member.id}/photo`, body); },
    onSuccess: (r) => onChange(r.data), onError: failed,
  });
  const removePhoto = useMutation({ mutationFn: () => api.del<Wrapped<TeamMember>>(`admin/team-members/${member.id}/photo`), onSuccess: (r) => onChange(r.data), onError: failed });
  const card = useMutation({
    mutationFn: (v: Partial<{ enabled: boolean; card_phone: boolean; card_email: boolean }>) => api.put<Wrapped<TeamMember>>(`admin/team-members/${member.id}/card`, { enabled: !!member.card_path, ...v }),
    onSuccess: (r) => onChange(r.data), onError: failed,
  });
  const url = member.card_path ? window.location.origin + member.card_path : '';
  return (
    <div className="mb-6 space-y-5">
      <div className="flex items-center gap-4">
        <MemberPhoto member={member} className="h-20 w-20 text-[20px]" />
        {manage && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={<ImageUp className="h-3.5 w-3.5" />} loading={upload.isPending} onClick={() => photo.current?.click()}>{t(member.photo_url ? 'hr.change_photo' : 'hr.add_photo')}</Button>
            {member.photo_url && <Button size="sm" variant="ghost" loading={removePhoto.isPending} onClick={() => removePhoto.mutate()}>{t('common.remove')}</Button>}
            <input ref={photo} type="file" hidden accept="image/jpeg,image/png,image/webp" aria-label={t('hr.add_photo')} onChange={(e) => { const f = e.target.files?.[0]; if (f) upload.mutate(f); e.target.value = ''; }} />
          </div>
        )}
      </div>
      <Card>
        <CardHeader title={t('hr.card')} subtitle={t('hr.card_help')} actions={manage && <Toggle checked={!!member.card_path} disabled={card.isPending} label={t('hr.card_on')} onChange={(v) => card.mutate({ enabled: v })} />} />
        {member.card_path && (
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <QrCode value={url} alt={t('hr.qr_alt', { name: member.full_name })} className="h-36 w-36 shrink-0 rounded-md border border-line bg-white" />
            <div className="min-w-0 space-y-3">
              <div className="flex flex-col gap-2.5">
                <Toggle checked={!!member.card_phone} disabled={!manage || !member.phone || card.isPending} label={t('hr.card_phone')} onChange={(v) => card.mutate({ card_phone: v })} />
                <Toggle checked={!!member.card_email} disabled={!manage || !member.email || card.isPending} label={t('hr.card_email')} onChange={(v) => card.mutate({ card_email: v })} />
              </div>
              <div className="flex flex-wrap gap-2">
                <a href={member.card_path} target="_blank" rel="noopener" className={buttonClass('secondary', 'sm')}><ExternalLink className="h-3.5 w-3.5" />{t('hr.open_card')}</a>
                <Button size="sm" icon={<Copy className="h-3.5 w-3.5" />} onClick={() => navigator.clipboard.writeText(url).then(() => toast(t('tickets.copied')), () => toast(url))}>{t('tickets.copy_link')}</Button>
              </div>
            </div>
          </div>
        )}
      </Card>
      <Documents member={member} manage={manage} />
    </div>
  );
}

function Documents({ member, manage }: { member: TeamMember; manage: boolean }) {
  const { t } = useT();
  const label = useEnumLabel();
  const meta = useMeta().data;
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const input = useRef<HTMLInputElement>(null);
  const [type, setType] = useState('contract');
  const [expires, setExpires] = useState('');
  const key = ['admin', 'team-documents', member.id];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<{ data: TeamDocument[] }>(`admin/team-members/${member.id}/documents`).then((r) => r.data) });
  const refresh = () => qc.invalidateQueries({ queryKey: key });
  const failed = (e: unknown) => toast((e as Error).message, 'error');
  const add = useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData();
      body.append('file', await fitForUpload(file));
      body.append('type', type);
      if (expires) body.append('expires_on', expires);
      return api.post(`admin/team-members/${member.id}/documents`, body);
    },
    onSuccess: () => { setExpires(''); refresh(); }, onError: failed,
  });
  const share = useMutation({ mutationFn: (d: TeamDocument) => api.put(`admin/team-documents/${d.id}`, { is_shared: !d.is_shared }), onSuccess: refresh, onError: failed });
  const remove = useMutation({ mutationFn: (id: number) => api.del(`admin/team-documents/${id}`), onSuccess: refresh, onError: failed });
  return (
    <Card>
      <CardHeader title={t('hr.documents')} subtitle={t('hr.documents_help')} />
      <DocumentList documents={q.data ?? []} path="admin/team-documents" actions={manage ? (d) => (
        <>
          <Toggle checked={d.is_shared} label={t('hr.shared')} onChange={() => share.mutate(d)} />
          <Button size="icon" variant="ghost" aria-label={t('common.delete')} onClick={async () => { if (await confirm({ title: t('hr.delete_document'), message: d.name, danger: true, confirmLabel: t('common.delete') })) remove.mutate(d.id); }}><Trash2 className="h-4 w-4" /></Button>
        </>
      ) : undefined} />
      {manage && (
        <div className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <Field label={t('hr.document_type')}><Select value={type} onChange={(e) => setType(e.target.value)}>{meta?.hr.document_types.map((x) => <option key={x} value={x}>{label('document_type', x)}</option>)}</Select></Field>
          <Field label={t('hr.expires_on')}><Input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} /></Field>
          <Button icon={<FileUp className="h-4 w-4" />} loading={add.isPending} onClick={() => input.current?.click()}>{t('hr.add_file')}</Button>
          <input ref={input} type="file" hidden accept="application/pdf,image/jpeg,image/png,image/webp" aria-label={t('hr.add_file')} onChange={(e) => { const f = e.target.files?.[0]; if (f) add.mutate(f); e.target.value = ''; }} />
        </div>
      )}
    </Card>
  );
}

export function DocumentList({ documents, path, actions }: { documents: TeamDocument[]; path: string; actions?: (d: TeamDocument) => React.ReactNode }) {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const toast = useToast();
  if (!documents.length) return <p className="text-[13px] text-taupe dark:text-ivory/55">{t('hr.no_documents')}</p>;
  return (
    <ul className="divide-y divide-line dark:divide-night-3">
      {documents.map((d) => (
        <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
          <button type="button" className="flex min-w-0 flex-1 basis-48 items-center gap-2 text-start hover:underline" onClick={() => api.download(`${path}/${d.id}`, undefined, d.name).catch((e) => toast((e as Error).message, 'error'))}>
            <Download className="h-4 w-4 shrink-0 text-taupe" /><span className="min-w-0"><bdi className="block truncate text-[13.5px]">{d.name}</bdi><span className="block text-[12px] text-taupe dark:text-ivory/55">{label('document_type', d.type)} · {date(d.created_at, locale)}</span></span>
          </button>
          {d.expires_on && <Badge tone={d.expires_on < todayIso() ? 'danger' : d.expires_on < todayIso(30) ? 'warning' : 'neutral'}>{t(d.expires_on < todayIso() ? 'hr.expired' : 'hr.expires', { date: date(d.expires_on, locale) })}</Badge>}
          {actions && <span className="flex items-center gap-1">{actions(d)}</span>}
        </li>
      ))}
    </ul>
  );
}
