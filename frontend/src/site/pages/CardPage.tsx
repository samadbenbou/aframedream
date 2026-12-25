import { useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Mail, Phone, UserPlus } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { PublicCard, Wrapped } from '@/lib/types';
import { Logo } from '@/components/brand/Logo';
import { QrCode } from '@/components/QrCode';
import { WhatsAppIcon } from '@/components/icons/Social';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSite } from '../context';
import { useRegisterAlternates } from '../hooks';
import { telLink, whatsappLink } from '../utils';
import { Seo } from '../components/Seo';
import { ContactActions } from '../components/ContactActions';
import { EmptyState, ErrorState } from '../components/States';

/** Business card of someone of the team, opened by scanning its QR code. */
export default function CardPage() {
  const { slug: token = '' } = useParams();
  const { t } = useTranslation('site');
  const { locale, site } = useSite();
  useRegisterAlternates({ fr: token, ar: token, en: token, es: token });
  const q = useQuery({ queryKey: ['card', token], queryFn: () => api.get<Wrapped<PublicCard>>(`cards/${token}`).then((r) => r.data) });
  const c = q.data;
  const row = 'glass-blur flex min-h-12 items-center gap-3 rounded-full px-5 text-base hover:bg-ink/65';
  return (
    <section className="pb-24 pt-32 sm:pt-40">
      <Seo title={c?.full_name ?? t('card.title')} noindex />
      <div className="container-arch max-w-md">
        {q.isLoading ? <Skeleton className="h-96" /> : q.error instanceof ApiError && q.error.status === 404 ? <EmptyState title={t('card.notFound')} body={t('card.notFoundBody')} action={<ContactActions />} /> : !c ? <ErrorState onRetry={() => q.refetch()} /> : (
          <div className="glass rounded-3xl p-7 text-center sm:p-9">
            <Logo variant="white" className="mx-auto h-11" />
            {c.has_photo && <img src={`/api/v1/cards/${token}/photo`} alt="" className="mx-auto mt-8 h-32 w-32 rounded-full border-2 border-white/30 object-cover" />}
            <h1 className="h3 mt-6" dir="auto">{c.full_name}</h1>
            {c.job_title && <p className="mt-1.5 text-[17px] text-mist-dim" dir="auto">{c.job_title}</p>}
            <div className="mt-8 space-y-3 text-start">
              <a href={`/api/v1/cards/${token}/contact.vcf?locale=${locale}`} className="btn-primary w-full"><UserPlus className="h-4 w-4" aria-hidden="true" />{t('card.save')}</a>
              {c.phone && <a href={telLink(c.phone)} className={row}><Phone className="h-4 w-4 text-glow" aria-hidden="true" /><bdi dir="ltr">{c.phone}</bdi></a>}
              {c.phone && <a href={whatsappLink(c.phone.replace(/\D/g, ''))} target="_blank" rel="noopener noreferrer" className={row}><WhatsAppIcon className="h-4 w-4 text-glow" />WhatsApp</a>}
              {c.email && <a href={`mailto:${c.email}`} className={row}><Mail className="h-4 w-4 shrink-0 text-glow" aria-hidden="true" /><bdi dir="ltr" className="truncate">{c.email}</bdi></a>}
            </div>
            <QrCode value={window.location.origin + window.location.pathname} alt={t('card.qr')} className="mx-auto mt-8 h-40 w-40 rounded-xl bg-white" />
            <p className="mt-4 text-[14px] text-mist-dim">{site.contact.address}</p>
          </div>
        )}
      </div>
    </section>
  );
}
