import { Badge, type Tone } from './ui';
import { useEnumLabel } from '../core/i18n';

const TONES: Record<string, Record<string, Tone>> = {
  lead_status: { new: 'info', contacted: 'sand', qualified: 'sage', proposal: 'taupe', negotiation: 'warning', won: 'success', lost: 'danger' },
  quotation_status: { draft: 'neutral', sent: 'info', accepted: 'success', rejected: 'danger', expired: 'warning', converted: 'sage' },
  invoice_status: { draft: 'neutral', issued: 'info', partially_paid: 'warning', paid: 'success', overdue: 'danger', cancelled: 'neutral' },
  supplier_invoice_status: { unpaid: 'info', partially_paid: 'warning', paid: 'success', overdue: 'danger', cancelled: 'neutral' },
  team_status: { active: 'success', on_leave: 'warning', left: 'neutral' },
  project_status: { planning: 'sand', in_progress: 'info', on_hold: 'warning', completed: 'success', cancelled: 'neutral' },
  content_status: { draft: 'neutral', published: 'success', archived: 'sand' },
  ticket_status: { open: 'info', in_progress: 'warning', waiting: 'sand', resolved: 'success' },
  leave_status: { pending: 'warning', approved: 'success', refused: 'danger', cancelled: 'neutral' },
  expense_status: { pending: 'warning', approved: 'info', refused: 'danger', reimbursed: 'success' },
  coupon_status: { active: 'success', planned: 'info', ended: 'neutral', used_up: 'sand', off: 'neutral' },
  referral_status: { pending: 'sand', earned: 'warning', paid: 'success', cancelled: 'neutral' },
  contract_status: { draft: 'neutral', sent: 'info', signed: 'success', declined: 'danger', cancelled: 'neutral' },
  task_priority: { low: 'neutral', normal: 'sand', high: 'warning', urgent: 'danger' },
  lead_type: { client: 'taupe', investor: 'sage' },
  chat_status: { open: 'success', closed: 'neutral' },
};

export function StatusBadge({ group, value }: { group: keyof typeof TONES | string; value: string | null | undefined }) {
  const label = useEnumLabel();
  if (!value) return <span className="text-taupe">—</span>;
  const tone = TONES[group]?.[value] ?? 'neutral';
  const enumGroup = group === 'project_status' ? 'client_project_status' : group;
  return <Badge tone={tone}>{label(enumGroup, value)}</Badge>;
}
