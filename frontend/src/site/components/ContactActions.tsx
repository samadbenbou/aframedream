import { Mail, Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { WhatsAppIcon } from '@/components/icons/Social';
import { useSite } from '../context';
import { telLink, whatsappLink } from '../utils';

/** Call / WhatsApp / e-mail buttons wired to CMS contact settings. */
export function ContactActions({ tone = 'light', className, showEmail = false, whatsappMessage }: {
  tone?: 'light' | 'dark'; className?: string; showEmail?: boolean; whatsappMessage?: string;
}) {
  const { t } = useTranslation('site');
  const { site } = useSite();
  const btn = tone === 'dark' ? 'btn-light' : 'btn-outline';
  return (
    <div className={clsx('flex flex-wrap gap-3', className)}>
      <a href={telLink(site.contact.phone)} className={btn}>
        <Phone className="h-4 w-4" aria-hidden="true" /> {t('cta.callUs')}
      </a>
      <a href={whatsappLink(site.contact.whatsapp, whatsappMessage ?? t('whatsapp.defaultMessage'))} target="_blank" rel="noopener noreferrer" className={btn}>
        <WhatsAppIcon className="h-4 w-4" /> {t('cta.whatsappUs')}
      </a>
      {showEmail && (
        <a href={`mailto:${site.contact.email}`} className={btn}>
          <Mail className="h-4 w-4" aria-hidden="true" /> {t('cta.emailUs')}
        </a>
      )}
    </div>
  );
}
