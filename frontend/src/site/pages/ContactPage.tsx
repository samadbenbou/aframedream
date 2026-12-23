import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { usePage } from '../api';
import { useSite } from '../context';
import { text, telLink, whatsappLink } from '../utils';
import { Prose } from '../components/Prose';
import { Seo } from '../components/Seo';
import { PageHero } from '../components/PageHero';
import { PhotoPanel } from '../components/PhotoPanel';
import { Reveal } from '../components/Reveal';
import { SocialLinks } from '../layout/SocialLinks';
import { LeadForm } from '../forms/LeadForm';
import { BookingLink } from '../components/BookingLink';
import { WhatsAppIcon } from '@/components/icons/Social';

export default function ContactPage() {
  const { t } = useTranslation('site');
  const { site } = useSite();
  const cms = usePage('contact').data;
  const hero = cms?.sections?.hero?.content;
  const details = cms?.sections?.details?.content;
  const [mode, setMode] = useState<'contact' | 'meeting'>('contact');
  const c = site.contact;
  const rows = [
    { icon: <Phone className="h-5 w-5" aria-hidden="true" />, label: t('contact.phone'), value: <bdi>{c.phone_display}</bdi>, href: telLink(c.phone) },
    { icon: <WhatsAppIcon className="h-5 w-5" />, label: 'WhatsApp', value: <bdi>{c.phone_display}</bdi>, href: whatsappLink(c.whatsapp, t('whatsapp.defaultMessage')), external: true },
    { icon: <Mail className="h-5 w-5" aria-hidden="true" />, label: t('contact.email'), value: c.email, href: `mailto:${c.email}` },
    { icon: <MapPin className="h-5 w-5" aria-hidden="true" />, label: t('contact.address'), value: c.address, href: c.map_url ?? undefined, external: true },
    ...(c.opening_hours ? [{ icon: <Clock className="h-5 w-5" aria-hidden="true" />, label: t('contact.hours'), value: c.opening_hours }] : []),
  ] as Array<{ icon: React.ReactNode; label: string; value: React.ReactNode; href?: string; external?: boolean }>;

  return (
    <>
      <Seo title={cms?.seo?.title || text(hero, 'title', t('nav.contact'))} description={cms?.seo?.description || text(hero, 'subtitle', t('contact.subtitle'))}
        jsonLd={{ '@context': 'https://schema.org', '@type': 'ContactPage', name: t('nav.contact') }} />
      <PageHero eyebrow={text(hero, 'eyebrow', t('nav.contact'))} title={text(hero, 'title', t('contact.title'))} subtitle={text(hero, 'subtitle', t('contact.subtitle'))} crumbs={[{ label: t('nav.contact') }]} compact />
      <section className="pb-24 pt-6 sm:pb-32">
        <div className="container-arch grid gap-14 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            {text(details, 'title') && (
              <div className="mb-10">
                <h2 className="text-xl font-medium text-mist">{text(details, 'title')}</h2>
                <Prose source={text(details, 'body')} className="mt-3 text-base" />
              </div>
            )}
            <ul className="border-t border-white/12">
              {rows.map((r) => (
                <li key={r.label} className="border-b border-white/12">
                  {r.href ? (
                    <a href={r.href} {...(r.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="group flex gap-4 py-5">
                      <span className="mt-0.5 text-mist-dim group-hover:text-mist">{r.icon}</span>
                      <span><span className="block text-[13px] text-mist-dim">{r.label}</span><span className="mt-1 block text-[17px] font-medium text-mist group-hover:underline">{r.value}</span></span>
                    </a>
                  ) : (
                    <div className="flex gap-4 py-5"><span className="mt-0.5 text-mist-dim">{r.icon}</span>
                      <span><span className="block text-[13px] text-mist-dim">{r.label}</span><span className="mt-1 block text-[17px] font-medium text-mist">{r.value}</span></span></div>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <p className="mb-3 text-[13px] text-mist-dim">{t('footer.follow')} <bdi>{site.social.handle}</bdi></p>
              <SocialLinks />
            </div>
          </Reveal>
          <Reveal className="lg:col-span-7 lg:col-start-6" delay={0.06}>
            <PhotoPanel className="p-5 sm:p-10">
              <div role="tablist" aria-label={t('contact.formTitle')} className="mb-8 flex flex-wrap gap-2">
                {(['contact', 'meeting'] as const).map((m) => (
                  <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
                    className="pill">
                    {m === 'contact' ? t('contact.tabMessage') : text(details, 'meeting_title', t('contact.tabMeeting'))}
                  </button>
                ))}
              </div>
              <h2 className="text-2xl font-medium text-mist">{mode === 'contact' ? t('contact.formTitle') : text(details, 'meeting_title', t('contact.tabMeeting'))}</h2>
              <p className="mt-2 mb-8 text-base text-mist/90">{mode === 'contact' ? t('contact.formSubtitle') : text(details, 'meeting_body', t('contact.meetingSubtitle'))}</p>
              {mode === 'meeting' && <BookingLink className="-mt-4 mb-8" />}
              <LeadForm key={mode} variant={mode} />
            </PhotoPanel>
          </Reveal>
        </div>
      </section>
    </>
  );
}
