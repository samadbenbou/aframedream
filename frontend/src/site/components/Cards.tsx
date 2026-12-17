import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { PostSummary, ProjectSummary, ServiceSummary } from '@/lib/types';
import { formatDate } from '@/lib/locales';
import { variantFor, type ArchVariant } from '@/components/ui/ArchPlaceholder';
import { usePath, useSite } from '../context';
import { Img } from './Img';
import { ServiceIcon } from './ServiceIcon';
import { pad2 } from '../utils';

const SERVICE_VARIANTS: Record<string, ArchVariant> = {
  trees: 'landscape', sprout: 'landscape', leaf: 'landscape', waves: 'pool', droplets: 'pool', home: 'cabin', house: 'cabin', tent: 'cabin',
  hammer: 'structure', layers: 'structure', ruler: 'structure', armchair: 'deck', lamp: 'deck', sun: 'deck', fence: 'deck',
};
export const serviceVariant = (s: Pick<ServiceSummary, 'icon' | 'id'>): ArchVariant => SERVICE_VARIANTS[(s.icon ?? '').toLowerCase()] ?? variantFor(s.id);

export function ServiceCard({ service, index }: { service: ServiceSummary; index: number }) {
  const path = usePath();
  const { t } = useTranslation('site');
  return (
    <Link to={path('services', service.slug)} className="group flex h-full flex-col border border-line bg-ivory transition-colors duration-500 hover:border-charcoal/40">
      <Img src={service.hero_image} alt={service.title} variant={serviceVariant(service)} className="aspect-[4/3] w-full" />
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <div className="flex items-center justify-between text-taupe">
          <span className="text-[11px] font-medium tracking-[0.2em] text-sage">{pad2(index + 1)}</span>
          <ServiceIcon name={service.icon} className="h-5 w-5" />
        </div>
        <h3 className="mt-6 text-xl font-semibold leading-snug text-charcoal">{service.title}</h3>
        {service.excerpt && <p className="mt-3 line-clamp-3 text-[14px] leading-relaxed text-charcoal-soft">{service.excerpt}</p>}
        <span className="mt-auto inline-flex items-center gap-2 pt-6 text-[12px] font-medium tracking-[0.08em] text-taupe group-hover:text-charcoal">
          {t('cta.learnMore')} <ArrowUpRight className="flip-rtl h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

export function ProjectCard({ project, large = false }: { project: ProjectSummary; large?: boolean }) {
  const path = usePath();
  return (
    <Link to={path('projects', project.slug)} className="group block">
      <Img src={project.cover_image} alt={project.title} variant={variantFor(project.id, 'cabin')} className={large ? 'aspect-[16/10] w-full' : 'aspect-[4/3] w-full'} />
      <div className="mt-5 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-charcoal transition-colors group-hover:text-taupe">{project.title}</h3>
          <p className="mt-1 text-[13px] text-taupe">{[project.location, project.year].filter(Boolean).join(' · ')}</p>
        </div>
        <ArrowUpRight className="flip-rtl mt-1 h-5 w-5 shrink-0 text-taupe transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
      </div>
      {project.summary && <p className="mt-3 line-clamp-2 text-[14px] leading-relaxed text-charcoal-soft">{project.summary}</p>}
    </Link>
  );
}

/** Wide layout used when a single flagship project is featured. */
export function FeaturedProject({ project }: { project: ProjectSummary }) {
  const path = usePath();
  const { t } = useTranslation('site');
  return (
    <Link to={path('projects', project.slug)} className="group grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
      <Img src={project.cover_image} alt={project.title} variant={variantFor(project.id, 'cabin')} className="aspect-[16/10] w-full lg:col-span-7" />
      <div className="lg:col-span-5">
        {project.service && <p className="eyebrow">{project.service.title}</p>}
        <h3 className="mt-4 text-2xl font-semibold leading-snug text-charcoal transition-colors group-hover:text-taupe sm:text-3xl">{project.title}</h3>
        <p className="mt-3 text-[13px] text-taupe">{[project.location, project.year].filter(Boolean).join(' · ')}</p>
        {project.summary && <p className="mt-5 text-[15px] leading-relaxed text-charcoal-soft">{project.summary}</p>}
        <span className="mt-8 inline-flex items-center gap-2 border-b border-charcoal pb-1 text-[13px] font-medium text-charcoal">
          {t('cta.learnMore')}<ArrowUpRight className="flip-rtl h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

export function PostCard({ post }: { post: PostSummary }) {
  const path = usePath();
  const { locale } = useSite();
  const { t } = useTranslation('site');
  return (
    <Link to={path('blog', post.slug)} className="group flex h-full flex-col">
      <Img src={post.cover_image} alt={post.title} variant={variantFor(post.id)} className="aspect-[16/11] w-full" />
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-taupe">
        {post.category && <span className="font-medium uppercase tracking-[0.14em] text-sage">{post.category.name}</span>}
        {post.published_at && <time dateTime={post.published_at}>{formatDate(post.published_at, locale)}</time>}
        <span>{t('common.minutesRead', { count: post.reading_minutes })}</span>
      </div>
      <h3 className="mt-3 text-lg font-semibold leading-snug text-charcoal transition-colors group-hover:text-taupe">{post.title}</h3>
      {post.excerpt && <p className="mt-3 line-clamp-3 text-[14px] leading-relaxed text-charcoal-soft">{post.excerpt}</p>}
    </Link>
  );
}
