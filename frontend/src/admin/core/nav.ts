import type { LucideIcon } from 'lucide-react';
import {
  BarChart3, BookOpen, Briefcase, Building2, Calculator, CalendarCheck, CalendarDays, FileSpreadsheet, FileText, FolderKanban, HelpCircle, Images, Layers, LifeBuoy, Mail,
  LayoutDashboard, LayoutTemplate, ListChecks, ListTree, MessagesSquare, Receipt, Settings, Shapes, Tags, Users, UserSquare2, Download, FileSignature, Gift, HardHat, IdCard, TicketPercent, Palmtree, ReceiptText, Truck, Wallet,
} from 'lucide-react';

export interface NavItem { key: string; to: string; icon: LucideIcon; ability?: string | string[]; badge?: 'chat' | 'messages' | 'tickets'; end?: boolean }
export interface NavGroup { key: string; items: NavItem[] }

export const NAV: NavGroup[] = [
  { key: 'main', items: [{ key: 'overview', to: '/admin', icon: LayoutDashboard, ability: 'dashboard.view', end: true }] },
  {
    key: 'planning',
    items: [
      { key: 'calendar', to: '/admin/calendar', icon: CalendarDays, ability: 'planning.use' },
      { key: 'tasks', to: '/admin/tasks', icon: ListChecks, ability: 'planning.use' },
      { key: 'appointments', to: '/admin/appointments', icon: CalendarCheck, ability: 'crm.view' },
      { key: 'my_space', to: '/admin/my-space', icon: IdCard },
    ],
  },
  {
    key: 'crm',
    items: [
      { key: 'leads', to: '/admin/leads', icon: UserSquare2, ability: 'crm.view' },
      { key: 'clients', to: '/admin/clients', icon: Building2, ability: 'crm.view' },
      { key: 'referrals', to: '/admin/referrals', icon: Gift, ability: 'crm.view' },
      { key: 'client_projects', to: '/admin/client-projects', icon: FolderKanban, ability: 'crm.view' },
    ],
  },
  {
    key: 'erp',
    items: [
      { key: 'quotations', to: '/admin/quotations', icon: FileSpreadsheet, ability: 'quotes.view' },
      { key: 'invoices', to: '/admin/invoices', icon: Receipt, ability: 'invoices.view' },
      { key: 'coupons', to: '/admin/coupons', icon: TicketPercent, ability: 'quotes.view' },
      { key: 'contracts', to: '/admin/contracts', icon: FileSignature, ability: ['contracts.view', 'team.view'] },
    ],
  },
  {
    key: 'purchases',
    items: [
      { key: 'suppliers', to: '/admin/suppliers', icon: Truck, ability: 'purchases.view' },
      { key: 'supplier_invoices', to: '/admin/supplier-invoices', icon: ReceiptText, ability: 'purchases.view' },
      { key: 'expenses', to: '/admin/expenses', icon: Wallet, ability: 'expenses.view' },
      { key: 'accounting', to: '/admin/accounting', icon: Calculator, ability: 'accounting.view' },
    ],
  },
  {
    key: 'team',
    items: [
      { key: 'team', to: '/admin/team', icon: HardHat, ability: 'team.view' },
      { key: 'leave', to: '/admin/leave', icon: Palmtree, ability: 'team.view' },
    ],
  },
  {
    key: 'content',
    items: [
      { key: 'pages', to: '/admin/content/pages', icon: LayoutTemplate, ability: 'cms.manage' },
      { key: 'services', to: '/admin/content/services', icon: Briefcase, ability: 'cms.manage' },
      { key: 'projects', to: '/admin/content/projects', icon: Layers, ability: 'cms.manage' },
      { key: 'blog', to: '/admin/content/blog', icon: BookOpen, ability: 'cms.manage' },
      { key: 'blog_categories', to: '/admin/content/blog-categories', icon: Tags, ability: 'cms.manage' },
      { key: 'faqs', to: '/admin/content/faqs', icon: HelpCircle, ability: 'cms.manage' },
      { key: 'gallery', to: '/admin/content/gallery', icon: Images, ability: 'cms.manage' },
      { key: 'collections', to: '/admin/content/collections', icon: ListTree, ability: 'cms.manage' },
      { key: 'media', to: '/admin/content/media', icon: Shapes, ability: 'cms.manage' },
    ],
  },
  {
    key: 'investment',
    items: [
      { key: 'guides', to: '/admin/investment/guides', icon: Download, ability: 'guides.manage' },
      { key: 'market_data', to: '/admin/content/collections/market_indicators', icon: BarChart3, ability: 'cms.manage' },
    ],
  },
  {
    key: 'communication',
    items: [
      { key: 'messages', to: '/admin/messages', icon: Mail, ability: 'messages.use', badge: 'messages' },
      { key: 'tickets', to: '/admin/tickets', icon: LifeBuoy, ability: 'tickets.manage', badge: 'tickets' },
      { key: 'chat', to: '/admin/chat', icon: MessagesSquare, ability: 'chat.use', badge: 'chat' },
    ],
  },
  {
    key: 'system',
    items: [
      { key: 'settings', to: '/admin/settings', icon: Settings, ability: 'settings.manage' },
      { key: 'users', to: '/admin/users', icon: Users, ability: 'users.manage' },
    ],
  },
];

/** Segment → nav label key (for breadcrumbs). */
export const SEGMENT_LABELS: Record<string, string> = {
  calendar: 'nav.calendar', tasks: 'nav.tasks', leads: 'nav.leads', clients: 'nav.clients', 'client-projects': 'nav.client_projects', quotations: 'nav.quotations',
  invoices: 'nav.invoices', content: 'nav.group_content', pages: 'nav.pages', services: 'nav.services', projects: 'nav.projects',
  blog: 'nav.blog', 'blog-categories': 'nav.blog_categories', faqs: 'nav.faqs', gallery: 'nav.gallery', collections: 'nav.collections',
  media: 'nav.media', investment: 'nav.group_investment', guides: 'nav.guides', chat: 'nav.chat', messages: 'nav.messages', tickets: 'nav.tickets', settings: 'nav.settings',
  suppliers: 'nav.suppliers', 'supplier-invoices': 'nav.supplier_invoices', team: 'nav.team', leave: 'nav.leave', 'my-space': 'nav.my_space', contracts: 'nav.contracts', expenses: 'nav.expenses', accounting: 'nav.accounting', appointments: 'nav.appointments', coupons: 'nav.coupons', referrals: 'nav.referrals', users: 'nav.users', profile: 'nav.profile', new: 'common.new',
};

export { FileText };
