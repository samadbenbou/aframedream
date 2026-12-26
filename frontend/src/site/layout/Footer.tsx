import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { WhatsAppIcon } from '@/components/icons/Social';
import { usePage } from '../api';
import { usePath, useSite } from '../context';
import { askCookies } from '../cookies';
import { SocialLinks } from './SocialLinks';
import { telLink, text, whatsappLink } from '../utils';

export function Footer() {
  const { t } = useTranslation('site');
  const { site, openMeeting } = useSite();
  const path = usePath();
  const brand = usePage('footer').data?.sections?.brand?.content;
  const year = new Date().getFullYear();

  return (
    <footer className="text-mist">
      <div className="container-arch">
        <div className="grid gap-12 border-b border-white/25 py-16 md:grid-cols-12 lg:py-24">
          <div className="md:col-span-12 lg:col-span-4">
            <Logo variant="white" className="h-12 lg:h-14" />
            {site.company.tagline && <p className="mt-8 max-w-sm text-[17px] font-medium text-mist-dim">{site.company.tagline}</p>}
            <p className="mt-4 max-w-sm text-base leading-relaxed text-mist-dim">
              {text(brand, 'body', site.company.description || t('footer.description'))}
            </p>
            <div className="mt-8 flex flex-col gap-2">
              <p className="text-[15px] text-glow">{t('footer.follow')}</p>
              <p className="text-[15px] text-mist-dim" dir="ltr">{site.social.handle}</p>
              <SocialLinks tone="light" className="mt-2" />
            </div>
          </div>

          <nav className="md:col-span-4 lg:col-span-3" aria-label={t('footer.services')}>
            <h2 className="h6 text-glow">{t('footer.services')}</h2>
            <ul className="mt-6 space-y-3">
              {site.navigation.services.map((s) => (
                <li key={s.id}><Link to={path('services', s.slug)} className="text-base text-mist-dim transition-colors hover:text-mist">{s.title}</Link></li>
              ))}
              <li><Link to={path('services')} className="inline-flex items-center gap-1.5 text-base text-mist-dim hover:text-mist">{t('nav.allServices')} <ArrowUpRight className="flip-rtl h-3.5 w-3.5" aria-hidden="true" /></Link></li>
            </ul>
          </nav>

          <nav className="md:col-span-4 lg:col-span-2" aria-label={t('footer.company')}>
            <h2 className="h6 text-glow">{t('footer.company')}</h2>
            <ul className="mt-6 space-y-3 text-base">
              {(['about', 'projects', 'investment', 'blog', 'contact', 'booking', 'support', 'quote', 'guide'] as const).map((k) => (
                <li key={k}>{k === 'booking'
                  ? <button type="button" onClick={openMeeting} className="text-start text-mist-dim transition-colors hover:text-mist">{t('footer.links.booking')}</button>
                  : <Link to={path(k)} className="text-mist-dim transition-colors hover:text-mist">{t(`footer.links.${k}`)}</Link>}</li>
              ))}
            </ul>
          </nav>

          <div className="md:col-span-4 lg:col-span-3">
            <h2 className="h6 text-glow">{t('footer.contact')}</h2>
            <ul className="mt-6 space-y-4 text-base text-mist-dim">
              <li className="flex gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-glow" aria-hidden="true" />
                {site.contact.map_url ? <a href={site.contact.map_url} target="_blank" rel="noopener noreferrer" className="hover:text-mist">{site.contact.address}</a> : site.contact.address}
              </li>
              <li><a href={telLink(site.contact.phone)} className="flex gap-3 hover:text-mist"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-glow" aria-hidden="true" /><span dir="ltr">{site.contact.phone_display}</span></a></li>
              <li><a href={whatsappLink(site.contact.whatsapp, t('whatsapp.defaultMessage'))} target="_blank" rel="noopener noreferrer" className="flex gap-3 hover:text-mist"><WhatsAppIcon className="mt-0.5 h-4 w-4 shrink-0 text-glow" /><span>WhatsApp</span></a></li>
              <li><a href={`mailto:${site.contact.email}`} className="flex gap-3 hover:text-mist"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-glow" aria-hidden="true" /><span>{site.contact.email}</span></a></li>
              {site.contact.opening_hours && <li className="ps-7 text-[15px] text-mist-dim">{site.contact.opening_hours}</li>}
            </ul>
          </div>
        </div>
        <div className="flex flex-col gap-4 pt-8 pb-40 text-[15px] text-mist-dim md:flex-row md:items-center md:justify-between">
          <p>© {year} {site.company.name || 'A-FRAME DREAM'}. {t('footer.rights')}</p>
          <p className="max-w-xl text-mist-dim md:text-end">{text(brand, 'legal', t('footer.legalNote'))}</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Link to={path('privacy')} className="hover:text-mist">{t('footer.privacy')}</Link>
            <button type="button" onClick={askCookies} className="hover:text-mist">{t('cookies.manage')}</button>
          </div>
        </div>
      </div>
    </footer>
  );
}
