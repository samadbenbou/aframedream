import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { api } from '@/lib/api';
import type { ClientProject, CrmLinks, Lead, Paginated, Wrapped } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT } from '../../core/i18n';
import { Field, Select } from '../../components/ui';
import { useClientOptions } from '../crm/ClientProjects';

export interface LinkForm { client_id: string; lead_id: string; client_project_id: string }

export const toLinkForm = (record: CrmLinks | null, params?: URLSearchParams): LinkForm => ({
  client_id: String(record ? record.client?.id ?? '' : params?.get('client_id') ?? ''),
  lead_id: String(record ? record.lead?.id ?? '' : params?.get('lead_id') ?? ''),
  client_project_id: String(record?.client_project?.id ?? ''),
});

export const linkBody = (f: LinkForm) => ({
  client_id: f.client_id ? Number(f.client_id) : null,
  lead_id: f.lead_id ? Number(f.lead_id) : null,
  client_project_id: f.client_project_id ? Number(f.client_project_id) : null,
});

/** Client, project and lead of an event or a task. A lead is linked from the lead's own page. */
export function CrmLinkFields({ form, record, onChange }: { form: LinkForm; record: CrmLinks | null; onChange: (patch: Partial<LinkForm>) => void }) {
  const { can } = useAuth();
  return can('crm.view') ? <Fields form={form} record={record} onChange={onChange} /> : null;
}

function Fields({ form, record, onChange }: { form: LinkForm; record: CrmLinks | null; onChange: (patch: Partial<LinkForm>) => void }) {
  const { t } = useT();
  const clients = useClientOptions().data ?? [];
  const active = useQuery({
    queryKey: ['admin', 'client-projects', 'active'], staleTime: 60_000,
    queryFn: () => api.get<Paginated<ClientProject>>('admin/client-projects', { status: 'active', per_page: 100 }).then((r) => r.data),
  }).data ?? [];
  const lead = useQuery({
    queryKey: ['admin', 'leads', 'detail', form.lead_id], enabled: !!form.lead_id && !record?.lead,
    queryFn: () => api.get<Wrapped<Lead>>(`admin/leads/${form.lead_id}`).then((r) => r.data),
  }).data;
  const projects = active.filter((p) => !form.client_id || String(p.client?.id) === form.client_id);
  const missingClient = record?.client && !clients.some((c) => c.id === record.client!.id) ? record.client : null;
  const missingProject = record?.client_project && !projects.some((p) => p.id === record.client_project!.id) ? record.client_project : null;
  return (
    <>
      <Field label={t('planning.fields.client')}>
        <Select value={form.client_id} onChange={(e) => onChange({ client_id: e.target.value, client_project_id: '' })}>
          <option value="">—</option>
          {missingClient && <option value={missingClient.id}>{missingClient.display_name}</option>}
          {clients.map((c) => <option key={c.id} value={c.id}>{c.display_name}</option>)}
        </Select>
      </Field>
      <Field label={t('planning.fields.project')}>
        <Select value={form.client_project_id} onChange={(e) => {
          const project = projects.find((p) => String(p.id) === e.target.value);
          onChange({ client_project_id: e.target.value, ...(project?.client ? { client_id: String(project.client.id) } : {}) });
        }}>
          <option value="">—</option>
          {missingProject && <option value={missingProject.id}>{missingProject.name}</option>}
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      </Field>
      {form.lead_id && (
        <Field label={t('planning.fields.lead')} className="sm:col-span-2">
          <div className="flex h-10 items-center justify-between rounded-md border border-line bg-white px-3 text-[13.5px] dark:border-night-3 dark:bg-night">
            <Link className="truncate hover:underline" to={`/admin/leads/${form.lead_id}`}>{record?.lead?.name ?? lead?.full_name ?? `#${form.lead_id}`}</Link>
            <button type="button" onClick={() => onChange({ lead_id: '' })} aria-label={t('common.remove')} className="rounded p-1 text-taupe hover:text-charcoal dark:hover:text-ivory"><X className="h-4 w-4" /></button>
          </div>
        </Field>
      )}
    </>
  );
}
