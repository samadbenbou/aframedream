import clsx from 'clsx';
import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { PostSummary, ProjectSummary, ServiceSummary } from '@/lib/types';
import { formatDate } from '@/lib/locales';
import { variantFor, type ArchVariant } from '@/components/ui/ArchPlaceholder';
import { usePath, useSite } from '../context';
import { Img } from './Img';
import { ServiceIcon } from './ServiceIcon';

/** h3 inside a titled section; h2 on a list page, where the cards come directly under the h1. */
type CardHeading = 'h2' | 'h3';

const SERVICE_VARIANTS: Record<string, ArchVariant> = {
  trees: 'landscape', sprout: 'landscape', leaf: 'landscape', waves: 'pool', droplets: 'pool', home: 'cabin', house: 'cabin', tent: 'cabin',
  hammer: 'structure', layers: 'structure', ruler: 'structure', armchair: 'deck', lamp: 'deck', sun: 'deck', fence: 'deck',
};
export const serviceVariant = (s: Pick<ServiceSummary, 'icon' | 'id'>): ArchVariant => SERVICE_VARIANTS[(s.icon ?? '').toLowerCase()] ?? variantFor(s.id);

/** Photo card; the name sits on a frosted strip at the bottom of the photo. */
export function ServiceCard({ service, className, as: Heading = 'h3' }: { service: ServiceSummary; className?: string; as?: CardHeading }) {
  const path = usePath();
  return (
    <Link to={path('services', service.slug)} className={clsx('group relative isolate flex h-[26rem] items-end overflow-hidden rounded-3xl p-3', className)}>
      <Img src={service.hero_image} alt="" variant={serviceVariant(service)} className="absolute! inset-0 -z-10 transition-transform duration-700 ease-out group-hover:scale-105" />
      <div className="glass-blur flex w-full items-start gap-4 rounded-2xl p-5">
        <ServiceIcon name={service.icon} className="mt-1 h-5 w-5 shrink-0 text-glow" />
        <div className="min-w-0 flex-1">
          <Heading className="h4">{service.title}</Heading>
          {service.excerpt && <p className="mt-1.5 line-clamp-2 text-[15px] leading-relaxed text-mist/85">{service.excerpt}</p>}
        </div>
        <ArrowUpRight className="flip-rtl mt-1 h-5 w-5 shrink-0 text-mist transition-colors group-hover:text-glow" aria-hidden="true" />
      </div>
    </Link>
  );
}

export function ProjectCard({ project, large = false, as: Heading = 'h3' }: { project: ProjectSummary; large?: boolean; as?: CardHeading }) {
  const path = usePath();
  return (
    <Link to={path('projects', project.slug)} className="group block">
      <Img src={project.cover_image} alt={project.title} variant={variantFor(project.id, 'cabin')} className={large ? 'aspect-[16/10] w-full rounded-3xl' : 'aspect-[4/3] w-full rounded-3xl'} />
      <div className="mt-5 flex items-start justify-between gap-4">
        <div>
          <Heading className="h4 transition-colors group-hover:text-glow">{project.title}</Heading>
          <p className="mt-1 text-[15px] text-mist-dim">{[project.location, project.year].filter(Boolean).join(' · ')}</p>
        </div>
        <ArrowUpRight className="flip-rtl mt-1 h-5 w-5 shrink-0 text-mist-dim transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
      </div>
      {project.summary && <p className="mt-3 line-clamp-2 text-base leading-relaxed text-mist-dim">{project.summary}</p>}
    </Link>
  );
}

/** Wide layout used when a single flagship project is featured. */
export function FeaturedProject({ project }: { project: ProjectSummary }) {
  const path = usePath();
  const { t } = useTranslation('site');
  return (
    <Link to={path('projects', project.slug)} className="group grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
      <Img src={project.cover_image} alt={project.title} variant={variantFor(project.id, 'cabin')} className="aspect-[16/10] w-full rounded-3xl lg:col-span-7" />
      <div className="lg:col-span-5">
        {project.service && <p className="eyebrow">{project.service.title}</p>}
        <h3 className="mt-4 transition-colors group-hover:text-glow">{project.title}</h3>
        <p className="mt-3 text-[15px] text-mist-dim">{[project.location, project.year].filter(Boolean).join(' · ')}</p>
        {project.summary && <p className="mt-5 text-[17px] leading-relaxed text-mist-dim">{project.summary}</p>}
        <span className="btn-outline mt-8">
          {t('cta.learnMore')}<ArrowUpRight className="flip-rtl h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

export function PostCard({ post, as: Heading = 'h3' }: { post: PostSummary; as?: CardHeading }) {
  const path = usePath();
  const { locale } = useSite();
  const { t } = useTranslation('site');
  return (
    <Link to={path('blog', post.slug)} className="group flex h-full flex-col">
      <Img src={post.cover_image} alt={post.title} variant={variantFor(post.id)} className="aspect-[16/11] w-full rounded-3xl" />
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-mist-dim">
        {post.category && <span className="font-medium text-glow">{post.category.name}</span>}
        {post.published_at && <time dateTime={post.published_at}>{formatDate(post.published_at, locale)}</time>}
        <span>{t('common.minutesRead', { count: post.reading_minutes })}</span>
      </div>
      <Heading className="h4 mt-3 transition-colors group-hover:text-glow">{post.title}</Heading>
      {post.excerpt && <p className="mt-3 line-clamp-3 text-base leading-relaxed text-mist-dim">{post.excerpt}</p>}
    </Link>
  );
}
