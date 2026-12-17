/** Schema-driven configuration for the CMS entity editors (services, portfolio projects, blog posts). */
import type { PageKey } from '@/lib/locales';

export type FieldDef =
  | { key: string; kind: 'tr-text'; required?: boolean; slug?: boolean; group?: 'content' | 'seo'; hint?: string }
  | { key: string; kind: 'tr-textarea'; rows?: number; group?: 'content' | 'seo'; hint?: string }
  | { key: string; kind: 'tr-markdown'; rows?: number }
  | { key: string; kind: 'tr-list' }
  | { key: string; kind: 'tr-objects'; fields: Array<{ key: string; multiline?: boolean }> }
  | { key: string; kind: 'image'; folder: string }
  | { key: string; kind: 'gallery'; folder: string }
  | { key: string; kind: 'icon' }
  | { key: string; kind: 'number'; min?: number; max?: number }
  | { key: string; kind: 'service' }
  | { key: string; kind: 'category' }
  | { key: string; kind: 'datetime' }
  | { key: string; kind: 'checkbox' };

export interface EntityConfig {
  type: 'services' | 'projects' | 'blog';
  endpoint: string;
  reorderType?: string;
  publicPage: PageKey;
  imageKey: string;
  fields: FieldDef[];
  defaults: Record<string, unknown>;
}

const seo: FieldDef[] = [
  { key: 'seo_title', kind: 'tr-text', group: 'seo' },
  { key: 'seo_description', kind: 'tr-textarea', rows: 2, group: 'seo' },
];

export const ENTITIES: Record<EntityConfig['type'], EntityConfig> = {
  services: {
    type: 'services', endpoint: 'admin/services', reorderType: 'services', publicPage: 'services', imageKey: 'hero_image',
    fields: [
      { key: 'title', kind: 'tr-text', required: true },
      { key: 'slug', kind: 'tr-text', required: true, slug: true },
      { key: 'subtitle', kind: 'tr-text' },
      { key: 'excerpt', kind: 'tr-textarea', rows: 3 },
      { key: 'body', kind: 'tr-markdown', rows: 14 },
      { key: 'benefits', kind: 'tr-list' },
      { key: 'features', kind: 'tr-objects', fields: [{ key: 'title' }, { key: 'text', multiline: true }] },
      ...seo,
      { key: 'hero_image', kind: 'image', folder: 'services' },
      { key: 'gallery', kind: 'gallery', folder: 'services' },
      { key: 'icon', kind: 'icon' },
      { key: 'is_featured', kind: 'checkbox' },
    ],
    defaults: { status: 'draft', published_locales: [], is_featured: true, gallery: [], icon: 'hammer' },
  },
  projects: {
    type: 'projects', endpoint: 'admin/projects', reorderType: 'projects', publicPage: 'projects', imageKey: 'cover_image',
    fields: [
      { key: 'title', kind: 'tr-text', required: true },
      { key: 'slug', kind: 'tr-text', required: true, slug: true },
      { key: 'location', kind: 'tr-text' },
      { key: 'summary', kind: 'tr-textarea', rows: 3 },
      { key: 'body', kind: 'tr-markdown', rows: 14 },
      { key: 'facts', kind: 'tr-objects', fields: [{ key: 'label' }, { key: 'value' }] },
      ...seo,
      { key: 'cover_image', kind: 'image', folder: 'projects' },
      { key: 'gallery', kind: 'gallery', folder: 'projects' },
      { key: 'service_id', kind: 'service' },
      { key: 'year', kind: 'number', min: 1990, max: 2100 },
      { key: 'is_featured', kind: 'checkbox' },
    ],
    defaults: { status: 'draft', published_locales: [], is_featured: false, gallery: [] },
  },
  blog: {
    type: 'blog', endpoint: 'admin/blog-posts', publicPage: 'blog', imageKey: 'cover_image',
    fields: [
      { key: 'title', kind: 'tr-text', required: true },
      { key: 'slug', kind: 'tr-text', required: true, slug: true },
      { key: 'excerpt', kind: 'tr-textarea', rows: 3 },
      { key: 'body', kind: 'tr-markdown', rows: 20 },
      ...seo,
      { key: 'cover_image', kind: 'image', folder: 'blog' },
      { key: 'blog_category_id', kind: 'category' },
      { key: 'published_at', kind: 'datetime' },
      { key: 'reading_minutes', kind: 'number', min: 1, max: 120 },
    ],
    defaults: { status: 'draft', published_locales: [], reading_minutes: 4 },
  },
};
