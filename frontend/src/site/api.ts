/** React Query hooks for the public API (docs/API.md §1). */
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api as http } from '@/lib/api';
import type { Locale } from '@/lib/locales';
import type {
  BlogCategory, CollectionItem, Faq, GalleryItem, PageData, Paginated, PostDetail, PostSummary, ProjectDetail,
  ProjectSummary, ServiceDetail, ServiceSummary, SiteData, Wrapped,
} from '@/lib/types';
import { useSite } from './context';

/** Opened from the dashboard's Preview button (?preview=1): signed-in editors also see unpublished content. */
const PREVIEW = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === '1';
const api = {
  get: <T,>(path: string, query: Record<string, string | number | boolean | null | undefined>, locale: Locale) =>
    http.get<T>(path, PREVIEW ? { ...query, preview: 1 } : query, locale),
};

const unwrap = <T,>(p: Promise<Wrapped<T>>) => p.then((r) => r.data);

export function useSiteQuery(locale: Locale) {
  return useQuery({
    queryKey: ['site', locale],
    queryFn: () => unwrap(api.get<Wrapped<SiteData>>('site', { locale }, locale)),
    staleTime: 5 * 60_000,
  });
}

export function usePage(page: string) {
  const { locale } = useSite();
  return useQuery({
    queryKey: ['page', page, locale],
    queryFn: () => unwrap(api.get<Wrapped<PageData>>(`pages/${page}`, { locale }, locale)),
  });
}

export function useServices() {
  const { locale } = useSite();
  return useQuery({ queryKey: ['services', locale], queryFn: () => unwrap(api.get<Wrapped<ServiceSummary[]>>('services', { locale }, locale)) });
}

export function useService(slug: string | undefined) {
  const { locale } = useSite();
  return useQuery({
    queryKey: ['service', slug, locale],
    enabled: !!slug,
    queryFn: () => unwrap(api.get<Wrapped<ServiceDetail>>(`services/${encodeURIComponent(slug!)}`, { locale }, locale)),
  });
}

export function useProjects(params: { service?: number | string; featured?: boolean } = {}) {
  const { locale } = useSite();
  return useQuery({
    queryKey: ['projects', locale, params],
    queryFn: () => unwrap(api.get<Wrapped<ProjectSummary[]>>('projects', { locale, service: params.service, featured: params.featured ? 1 : undefined }, locale)),
  });
}

export function useProject(slug: string | undefined) {
  const { locale } = useSite();
  return useQuery({
    queryKey: ['project', slug, locale],
    enabled: !!slug,
    queryFn: () => unwrap(api.get<Wrapped<ProjectDetail>>(`projects/${encodeURIComponent(slug!)}`, { locale }, locale)),
  });
}

export function useBlog(params: { category?: string | null; page?: number; per_page?: number } = {}) {
  const { locale } = useSite();
  return useQuery({
    queryKey: ['blog', locale, params],
    placeholderData: keepPreviousData,
    queryFn: () => api.get<Paginated<PostSummary>>('blog', { locale, category: params.category ?? undefined, page: params.page, per_page: params.per_page }, locale),
  });
}

export function useBlogCategories() {
  const { locale } = useSite();
  return useQuery({ queryKey: ['blog-categories', locale], queryFn: () => unwrap(api.get<Wrapped<BlogCategory[]>>('blog/categories', { locale }, locale)) });
}

export function usePost(slug: string | undefined) {
  const { locale } = useSite();
  return useQuery({
    queryKey: ['post', slug, locale],
    enabled: !!slug,
    queryFn: () => unwrap(api.get<Wrapped<PostDetail>>(`blog/${encodeURIComponent(slug!)}`, { locale }, locale)),
  });
}

export function useFaqs(context: 'general' | 'investment' | 'service', serviceId?: number) {
  const { locale } = useSite();
  return useQuery({
    queryKey: ['faqs', context, serviceId, locale],
    queryFn: () => unwrap(api.get<Wrapped<Faq[]>>('faqs', { locale, context, service_id: serviceId }, locale)),
  });
}

export function useGallery(collection: string, category?: string) {
  const { locale } = useSite();
  return useQuery({
    queryKey: ['gallery', collection, category, locale],
    queryFn: () => unwrap(api.get<Wrapped<GalleryItem[]>>('gallery', { locale, collection, category }, locale)),
  });
}

export function useCollection(group: string) {
  const { locale } = useSite();
  return useQuery({
    queryKey: ['collection', group, locale],
    queryFn: () => unwrap(api.get<Wrapped<CollectionItem[]>>(`collections/${group}`, { locale }, locale)),
  });
}
