import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { usePage } from '../api';
import { useSite } from '../context';
import { Seo } from '../components/Seo';
import { BuildSequence } from '../three/BuildSequence';
import { HomeHero } from '../sections/HomeHero';
import {
  AboutSection, ApproachSection, BlogSection, ContactCtaSection, FaqSection, GallerySection, IntroSection,
  InvestmentTeaser, PathsSection, ProjectsSection, ServicesSection, WhySection,
} from '../sections/HomeSections';

const DEFAULT_ORDER = ['hero', 'paths', 'intro', 'about', 'services', 'projects', 'why', 'approach', 'investment', 'gallery', 'blog', 'faq', 'contact_cta'];

export default function HomePage() {
  const { t } = useTranslation('site');
  const { site } = useSite();
  const q = usePage('home');
  const page = q.data;
  // When the CMS is reachable its order wins; otherwise render the default structure with built-in copy.
  const order = page ? page.order : DEFAULT_ORDER;
  const col = (g: string) => page?.collections?.[g] ?? [];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    name: site.company.name || 'A-FRAME DREAM',
    description: site.company.description || site.seo.default_description || undefined,
    email: site.contact.email,
    telephone: site.contact.phone,
    address: { '@type': 'PostalAddress', streetAddress: 'Gueliz', addressLocality: 'Marrakech', postalCode: '40000', addressCountry: 'MA' },
    areaServed: 'MA',
    sameAs: [site.social.instagram, site.social.youtube, site.social.facebook, site.social.tiktok, site.social.linkedin].filter(Boolean),
    url: typeof window !== 'undefined' ? window.location.origin : undefined,
  };

  return (
    <>
      <Seo title={page?.seo?.title || null} description={page?.seo?.description || t('home.seoDescription')} image={page?.seo?.image} jsonLd={jsonLd} />
      {order.map((key) => {
        const section = page?.sections?.[key];
        switch (key) {
          case 'hero': return <HomeHero key={key} section={section} />;
          case 'paths': return <PathsSection key={key} section={section} />;
          case 'intro': return <Fragment key={key}><IntroSection section={section} /><BuildSequence section={page?.sections?.hero} /></Fragment>;
          case 'about': return <AboutSection key={key} section={section} />;
          case 'services': return <ServicesSection key={key} section={section} />;
          case 'projects': return <ProjectsSection key={key} section={section} />;
          case 'why': return <WhySection key={key} section={section} items={col('why_choose')} />;
          case 'approach': return <ApproachSection key={key} section={section} items={col('approach_steps')} />;
          case 'investment': return <InvestmentTeaser key={key} section={section} />;
          case 'gallery': return <GallerySection key={key} section={section} />;
          case 'blog': return <BlogSection key={key} section={section} />;
          case 'faq': return <FaqSection key={key} section={section} />;
          case 'contact_cta': return <ContactCtaSection key={key} section={section} />;
          default: return <Fragment key={key} />;
        }
      })}
    </>
  );
}
