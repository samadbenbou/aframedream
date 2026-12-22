import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { usePage } from '../api';
import { useSite } from '../context';
import { Seo } from '../components/Seo';
import { HeroExperience } from '../three/HeroExperience';
import {
  AboutSection, ApproachSection, BlogSection, ContactCtaSection, FaqSection, GallerySection, IntroSection,
  InvestmentTeaser, ProjectsSection, ServicesSection, WhySection,
} from '../sections/HomeSections';

const DEFAULT_ORDER = ['hero', 'intro', 'about', 'services', 'projects', 'why', 'approach', 'investment', 'gallery', 'blog', 'faq', 'contact_cta'];

export default function HomePage() {
  const { t } = useTranslation('site');
  const { site } = useSite();
  const q = usePage('home');
  const page = q.data;
  // When the CMS is reachable its order wins; otherwise render the default structure with built-in copy.
  const order = page ? page.order : DEFAULT_ORDER;
  const col = (g: string) => page?.collections?.[g] ?? [];
  let n = 0;
  const idx = () => String(++n).padStart(2, '0');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    name: site.company.name || 'A-FRAME DREAM',
    description: site.company.description || site.seo.default_description || undefined,
    email: site.contact.email,
    telephone: site.contact.phone,
    address: { '@type': 'PostalAddress', streetAddress: 'Gueliz', addressLocality: 'Marrakech', postalCode: '40000', addressCountry: 'MA' },
    areaServed: 'MA',
    sameAs: [site.social.instagram, site.social.youtube, site.social.facebook, site.social.tiktok].filter(Boolean),
    url: typeof window !== 'undefined' ? window.location.origin : undefined,
  };

  return (
    <>
      <Seo title={page?.seo?.title || null} description={page?.seo?.description || t('home.seoDescription')} image={page?.seo?.image} jsonLd={jsonLd} />
      {order.map((key) => {
        const section = page?.sections?.[key];
        switch (key) {
          case 'hero': return <HeroExperience key={key} section={section} />;
          case 'intro': return <IntroSection key={key} section={section} />;
          case 'about': return <AboutSection key={key} section={section} index={idx()} />;
          case 'services': return <ServicesSection key={key} section={section} index={idx()} />;
          case 'projects': return <ProjectsSection key={key} section={section} index={idx()} />;
          case 'why': return <WhySection key={key} section={section} items={col('why_choose')} index={idx()} />;
          case 'approach': return <ApproachSection key={key} section={section} items={col('approach_steps')} index={idx()} />;
          case 'investment': return <InvestmentTeaser key={key} section={section} index={idx()} />;
          case 'gallery': return <GallerySection key={key} section={section} index={idx()} />;
          case 'blog': return <BlogSection key={key} section={section} index={idx()} />;
          case 'faq': return <FaqSection key={key} section={section} index={idx()} />;
          case 'contact_cta': return <ContactCtaSection key={key} section={section} />;
          default: return <Fragment key={key} />;
        }
      })}
    </>
  );
}
