import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Check, Copy, Gift, QrCode as QrIcon } from 'lucide-react';
import { api } from '@/lib/api';
import type { Client, Paginated, Referral } from '@/lib/types';
import { QrCode } from '@/components/QrCode';
import { WhatsAppIcon } from '@/components/icons/Social';
import { referralText } from '../../core/clientTexts';
import { useAuth } from '../../core/auth';
import { useT } from '../../core/i18n';
import { whatsappLink } from '../../core/utils';
import { Button, Card, CardHeader, Modal, buttonClass, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';

/** QR code of the client's sheet: a colleague scans it with a phone to open this client. */
export function ClientQrButton({ client }: { client: Client }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button icon={<QrIcon className="h-4 w-4" />} onClick={() => setOpen(true)}>{t('clients.qr')}</Button>
      <Modal open={open} onClose={() => setOpen(false)} title={client.display_name} footer={<Button onClick={() => setOpen(false)}>{t('common.close')}</Button>}>
        <QrCode value={`${window.location.origin}/admin/clients/${client.id}`} alt={t('clients.qr')} className="mx-auto block aspect-square w-60 rounded-lg" />
        <p className="mt-4 text-center text-[13.5px] text-taupe dark:text-ivory/60">{t('clients.qr_help')}</p>
      </Modal>
    </>
  );
}

/** The client's own code: whoever comes with it is counted as sent by them. */
export function ClientReferrals({ client, onChanged }: { client: Client; onChanged: () => void }) {
  const { t } = useT();
  const { can } = useAuth();
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const make = useMutation({ mutationFn: () => api.post(`admin/clients/${client.id}/referral-code`), onSuccess: onChanged, onError: (e) => toast((e as Error).message, 'error') });
  const list = useQuery({ queryKey: ['admin', 'referrals', 'client', client.id], queryFn: () => api.get<Paginated<Referral>>('admin/referrals', { client_id: client.id }).then((r) => r.data) }).data ?? [];
  const code = client.referral_code;
  const link = `${window.location.origin}/${client.locale}?ref=${code}`;
  const wa = whatsappLink(client.phone);
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { toast(link); } };
  if (!code && !can('crm.manage')) return null;
  return (
    <Card>
      <CardHeader title={t('nav.referrals')} subtitle={t('referrals.card_help')} />
      {!code ? <Button icon={<Gift className="h-4 w-4" />} loading={make.isPending} onClick={() => make.mutate()}>{t('referrals.make_code')}</Button> : (
        <div className="flex flex-wrap items-center gap-5">
          <QrCode value={link} alt={t('referrals.qr')} className="aspect-square w-28 rounded-md" />
          <div className="min-w-0 flex-1 basis-52">
            <p className="font-mono text-[18px] font-semibold" dir="ltr">{code}</p>
            <p className="mt-0.5 break-all text-[12.5px] text-taupe dark:text-ivory/60" dir="ltr">{link}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" icon={copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} onClick={copy}>{t(copied ? 'tickets.copied' : 'referrals.copy_link')}</Button>
              {wa && <a href={`${wa}?text=${encodeURIComponent(referralText[client.locale](link, code))}`} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary', 'sm')}><WhatsAppIcon className="h-3.5 w-3.5" />{t('referrals.send')}</a>}
            </div>
          </div>
        </div>
      )}
      {list.length > 0 && <ul className="mt-4 divide-y divide-line border-t border-line text-[13px] dark:divide-night-3 dark:border-night-3">{list.map((r) => <li key={r.id}><Link to={`/admin/leads/${r.lead?.id}`} className="flex min-h-10 items-center justify-between gap-3 py-1.5 hover:underline"><bdi className="truncate">{r.lead?.full_name ?? '—'}</bdi><StatusBadge group="referral_status" value={r.status} /></Link></li>)}</ul>}
    </Card>
  );
}
