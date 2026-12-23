import { useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import type { Section } from '@/lib/types';
import { CmsLink } from '../components/CmsLink';
import { SelectField, TextField } from '../forms/Field';
import { usePath, useSite } from '../context';
import { imageUrl, text } from '../utils';

const DEFAULT_PHOTO = '/media/site/unsplash-a-frame-cabin-forest-large.webp';

/** First screen: full-width photo, headline, and a short frosted form that opens the quote page already filled in. */
export function HomeHero({ section }: { section?: Section }) {
  const { t } = useTranslation('site');
  const { site, openGuide } = useSite();
  const path = usePath();
  const navigate = useNavigate();
  const uid = useId();
  const [service, setService] = useState('');
  const [location, setLocation] = useState('');
  const c = section?.content;
  const guide = { guide: openGuide };

  const startQuote = () => {
    const params = new URLSearchParams();
    if (service) params.set('service', service);
    if (location.trim()) params.set('location', location.trim());
    const query = params.toString();
    void navigate(path('quote') + (query ? `?${query}` : ''));
  };

  return (
    <section className="relative isolate flex min-h-svh items-end pt-32 pb-24 sm:pb-12" aria-labelledby="hero-title">
      <div className="absolute inset-0 -z-10 overflow-hidden rounded-b-[2rem] sm:rounded-b-[3rem]">
        <img src={imageUrl(section?.data?.image) ?? DEFAULT_PHOTO} alt="" className="h-full w-full object-cover" fetchPriority="high" />
        <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/65 to-ink/45 sm:via-ink/50 sm:to-ink/30" aria-hidden="true" />
      </div>
      <div className="container-arch">
        <p className="mb-4 hidden text-base sm:block font-medium text-mist sm:text-lg">{text(c, 'eyebrow', t('hero.eyebrow'))}</p>
        <h1 id="hero-title" className="max-w-5xl text-[clamp(2.9rem,8.6vw,7.5rem)] leading-[1.02] font-semibold tracking-[-0.03em] rtl:tracking-normal text-balance text-mist rtl:leading-[1.25]">{text(c, 'title', t('hero.title'))}</h1>
        <div className="mt-6 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <p className="max-w-lg text-lg leading-relaxed text-mist">{text(c, 'subtitle', t('hero.subtitle'))}</p>
          <div className="flex flex-wrap gap-3">
            <CmsLink to={section?.data?.cta_primary_link} fallback="services" actions={guide} className="btn-light">{text(c, 'cta_primary', t('hero.ctaServices'))}</CmsLink>
            <CmsLink to={section?.data?.cta_secondary_link} fallback="investment" actions={guide} className="btn-light">{text(c, 'cta_secondary', t('hero.ctaInvestment'))}</CmsLink>
          </div>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); startQuote(); }}
          className="mt-8 grid gap-4 rounded-[2rem] border border-white/18 bg-ink/30 p-4 sm:p-6 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <SelectField id={`${uid}-service`} label={t('forms.service')} value={service} onChange={(e) => setService(e.target.value)}>
            <option value="">{t('forms.selectService')}</option>
            {site.navigation.services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </SelectField>
          <TextField id={`${uid}-location`} label={t('forms.projectLocation')} placeholder={t('forms.projectLocationPlaceholder')} maxLength={150}
            value={location} onChange={(e) => setLocation(e.target.value)} />
          <button type="submit" className="btn-primary min-h-13 px-8">{t('cta.requestQuote')}<ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" /></button>
        </form>
      </div>
    </section>
  );
}
