/* Shared API types — mirror of docs/API.md. */
import type { Locale } from './locales';

export type Translations<T = string> = Partial<Record<Locale, T>>;
export type Alternates = Partial<Record<Locale, string>>;

export interface Option { value: string; label: string }
export interface Image { url: string; alt?: string | null }
export interface Seo { title?: string | null; description?: string | null; image?: string | null }

export interface Paginated<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number; from: number | null; to: number | null };
  links?: Record<string, string | null>;
}
export interface Wrapped<T> { data: T }

/* ---------- Public ---------- */
export interface SiteData {
  locale: Locale;
  locales: Locale[];
  dir: 'ltr' | 'rtl';
  company: { name: string; tagline: string | null; description: string | null };
  contact: {
    email: string; phone: string; phone_display: string; whatsapp: string; whatsapp_url: string;
    address: string; map_url: string | null; opening_hours: string | null; booking_url: string | null; booking_open?: boolean;
  };
  social: { handle: string; instagram: string | null; youtube: string | null; facebook: string | null; tiktok: string | null; linkedin: string | null };
  navigation: { services: ServiceSummary[] };
  forms: { budget_options: Option[]; contact_budget_options: Option[]; investment_interests: Option[]; guide_by_email?: boolean; privacy_version: string };
  seo: { default_title: string; default_description: string; og_image: string | null };
  realtime: { enabled: boolean; key: string | null; host: string | null; port: number | null; scheme: string | null };
  routes: Record<string, Record<Locale, string>>;
  /** Set only in the bundled snapshot (src/site/snapshot.ts): the API is unreachable, so chat is unavailable. */
  offline?: boolean;
  /** Announcement above the header (Settings → Announcement). Absent in older bundled snapshots. */
  notice?: SiteNotice | null;
}
/** `target` is a page key, or `guide` / `meeting` for the matching dialog. */
export interface SiteNotice { title: string; text: string | null; button: string | null; target: 'guide' | 'meeting' | 'investment' | 'quote' | 'services' | 'projects' | 'blog' | 'contact' }

export interface SectionContent {
  eyebrow?: string; title?: string; subtitle?: string; body?: string;
  cta_primary?: string; cta_secondary?: string; cta_tertiary?: string;
  items?: Array<Record<string, string>>;
  [key: string]: unknown;
}
export interface Section { key: string; content: SectionContent; data: Record<string, any> }

export interface CollectionItem<D = Record<string, any>> { id: number; group: string; title: string | null; body: string | null; data: D }

export interface MarketIndicatorData {
  value: number | string; unit?: string; year?: number; change?: string;
  scope?: 'national' | 'marrakech' | 'essaouira' | string; source?: string; source_url?: string;
}
export interface MarketSeriesData {
  unit?: string; chart?: 'bar' | 'line'; points: Array<{ label: string; value: number }>; source?: string; source_url?: string;
}

export interface PageData {
  page: string;
  sections: Record<string, Section>;
  order: string[];
  collections: Record<string, CollectionItem[]>;
  /** Page-specific extras: home → featured_services, featured_projects, latest_posts, faqs, gallery; investment → faqs, gallery, project; services/contact/quote → services */
  data: Record<string, any>;
  seo: Seo;
}

export interface ServiceSummary {
  id: number; slug: string; title: string; subtitle: string | null; excerpt: string | null; icon: string | null;
  hero_image: string | null; alternates: Alternates;
}
export interface ServiceDetail extends ServiceSummary {
  body: string | null; benefits: string[]; features: Array<{ title: string; text: string }>; gallery: Image[];
  faqs: Faq[]; related_projects: ProjectSummary[]; related_services: ServiceSummary[]; seo: Seo;
}

export interface ProjectSummary {
  id: number; slug: string; title: string; summary: string | null; location: string | null; year: number | null;
  cover_image: string | null; service: { id: number; slug: string; title: string } | null; alternates: Alternates;
}
export interface ProjectDetail extends ProjectSummary {
  body: string | null; gallery: Image[]; facts: Array<{ label: string; value: string }>; related: ProjectSummary[]; seo: Seo;
}

export interface PostSummary {
  id: number; slug: string; title: string; excerpt: string | null; cover_image: string | null; published_at: string | null;
  reading_minutes: number; category: { slug: string; name: string } | null; author: string | null; alternates: Alternates;
}
export interface PostDetail extends PostSummary { body: string | null; related: PostSummary[]; seo: Seo }
export interface BlogCategory { id: number; slug: string; name: string; count?: number }

export interface Faq { id: number; question: string; answer: string }
export interface GalleryItem {
  id: number; type: 'image' | 'video'; url: string | null; video_url: string | null; caption: string | null; alt: string | null; category: string | null;
}

export type LeadSource = 'contact_form' | 'quote_request' | 'meeting_request' | 'investment_contact';
export interface LeadPayload {
  source: LeadSource; full_name: string; email: string; phone?: string; country?: string; city?: string;
  service_id?: number | null; project_location?: string; budget_range?: string; investment_interest?: string;
  message?: string; preferred_meeting_at?: string; locale: Locale; consent: boolean; privacy_version: string;
  page_url?: string; utm?: Record<string, string>; code?: string; website?: string;
}
export interface GuideRequestPayload {
  full_name: string; email: string; phone: string; country: string; locale: Locale; budget_range?: string;
  investment_interest?: string; message?: string; consent: boolean; privacy_version: string; send_email?: boolean;
  page_url?: string; utm?: Record<string, string>; code?: string; website?: string;
}
export interface GuideRequestResult {
  reference: string; download_url: string | null; expires_at: string | null; max_downloads: number;
  guide: { title: string; locale: Locale; size: number; version: string } | null; emailed: boolean; message: string;
}

export interface ChatMessage { id: number; sender_type: 'visitor' | 'staff' | 'system'; body: string; author: string | null; created_at: string }
export interface ChatConversation { id: number; status: 'open' | 'closed'; visitor_name: string | null; locale: Locale; created_at: string; last_message_at: string | null }

/* ---------- Auth / admin ---------- */
export type Role = 'admin' | 'manager' | 'sales' | 'marketing' | 'accountant' | 'hr' | 'editor';
export interface AuthUser {
  id: number; name: string; email: string; role: Role; phone: string | null; job_title: string | null; locale: Locale;
  theme: 'light' | 'dark' | 'system'; avatar_url: string | null; notify_new_leads: boolean; abilities: string[]; last_login_at: string | null;
}
export interface Ref { id: number; name?: string; title?: string; display_name?: string; number?: string | null }

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';
export interface Lead {
  id: number; reference: string; type: 'client' | 'investor'; source: string; status: LeadStatus;
  full_name: string; email: string; phone: string | null; country: string | null; city: string | null; locale: Locale;
  service: { id: number; title: string } | null; project_location: string | null; budget_range: string | null; budget_label: string | null;
  investment_interest: string | null; message: string | null; preferred_meeting_at: string | null;
  assigned_to: { id: number; name: string } | null; client_id: number | null; consent_at: string | null; privacy_version: string | null;
  page_url: string | null; utm: Record<string, string> | null; meta: Record<string, unknown> | null; last_contacted_at: string | null;
  code?: { code: string; kind: 'coupon' | 'referral' | 'unknown'; client: { id: number; display_name: string } | null } | null;
  created_at: string; updated_at: string;
  activities?: LeadActivity[]; guide_downloads?: GuideDownloadRow[]; quotations?: QuotationSummary[]; conversations?: AdminConversation[];
}
export interface LeadActivity { id: number; type: string; body: string | null; data: Record<string, unknown> | null; occurred_at: string; user: { id: number; name: string } | null }
export interface GuideDownloadRow { id: number; locale: Locale; expires_at: string; download_count: number; first_downloaded_at: string | null; emailed: boolean; created_at: string; guide: { id: number; title: string; version: string } | null }

export interface Client {
  id: number; reference: string; type: 'individual' | 'company'; name: string; company_name: string | null; display_name: string;
  email: string | null; phone: string | null; country: string | null; city: string | null; address: string | null; ice: string | null;
  tax_id: string | null; locale: Locale; notes: string | null; referral_code: string | null; created_at: string;
  projects?: ClientProject[]; quotations?: QuotationSummary[]; invoices?: InvoiceSummary[]; leads?: Lead[];
  stats?: { quoted: string; invoiced: string; paid: string; balance: string };
}
export type ClientProjectStatus = 'planning' | 'in_progress' | 'on_hold' | 'completed' | 'cancelled';
export interface ClientProject {
  id: number; reference: string; name: string; client: { id: number; display_name: string } | null; service: { id: number; title: string } | null;
  manager: { id: number; name: string } | null; location: string | null; status: ClientProjectStatus; start_date: string | null; end_date: string | null;
  budget: string | null; currency: string; progress: number; description: string | null;
}

export interface LineItem {
  id?: number; description: string; details?: string | null; quantity: number | string; unit: string; unit_price: number | string;
  discount_percent: number | string; tax_rate: number | string; line_total?: string;
}
export type QuotationStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'converted';
export type InvoiceStatus = 'draft' | 'issued' | 'partially_paid' | 'paid' | 'overdue' | 'cancelled';
interface DocBase {
  id: number; number: string | null; locale: Locale; currency: string; client: Client; client_project: { id: number; name: string } | null;
  issue_date: string; subject: string | null; notes: string | null; terms: string | null; items: LineItem[];
  coupon: { code: string; type: CouponType; value: string; discount: string } | null;
  subtotal: string; discount_total: string; tax_total: string; total: string; tax_breakdown: Array<{ rate: number; base: number; tax: number }>;
  created_by: { id: number; name: string } | null; created_at: string;
}
export interface Quotation extends DocBase { status: QuotationStatus; lead_id: number | null; valid_until: string | null; sent_at: string | null; accepted_at: string | null; invoice_id: number | null }
export interface Invoice extends DocBase {
  status: InvoiceStatus; due_date: string | null; amount_paid: string; balance_due: string; payments: Payment[];
  quotation: { id: number; number: string } | null; issued_at: string | null; paid_at: string | null;
}
export type QuotationSummary = Pick<Quotation, 'id' | 'number' | 'status' | 'issue_date' | 'total' | 'currency'> & { client?: { id: number; display_name: string } };
export type InvoiceSummary = Pick<Invoice, 'id' | 'number' | 'status' | 'issue_date' | 'total' | 'amount_paid' | 'balance_due' | 'currency'> & { client?: { id: number; display_name: string } };
export interface Payment { id: number; amount: string; method: string; paid_at: string; reference: string | null; notes: string | null; recorded_by: { id: number; name: string } | null }

export interface Supplier {
  id: number; reference: string; name: string; contact_name: string | null; category: string; email: string | null; phone: string | null;
  country: string | null; city: string | null; address: string | null; ice: string | null; tax_id: string | null;
  bank_name?: string | null; bank_rib?: string | null; // only sent to people who can pay suppliers
  payment_terms_days: number; notes: string | null; is_active: boolean; created_at: string; invoices_count?: number; invoices?: SupplierInvoice[];
}
export interface SupplierInvoice {
  id: number; reference: string; supplier_number: string; supplier?: { id: number; name: string }; client_project?: { id: number; name: string } | null;
  subject: string | null; currency: string; status: 'unpaid' | 'partially_paid' | 'paid' | 'overdue' | 'cancelled'; issue_date: string; due_date: string | null;
  subtotal: string; tax_total: string; total: string; amount_paid: string; balance_due: string; notes: string | null; attachment_name: string | null; payments?: Payment[];
}
export interface PurchaseTotals { currency: string; invoiced: string; paid: string; balance: string; overdue: string }
export interface TeamMember {
  id: number; reference: string; full_name: string; job_title: string | null; department: string; contract_type: string; status: 'active' | 'on_leave' | 'left';
  email: string | null; phone: string | null; city: string | null; address: string | null; national_id: string | null; cnss_number: string | null;
  hire_date: string | null; end_date: string | null; pay_amount: string | null; pay_period: string; emergency_contact: string | null; notes: string | null;
  user?: { id: number; name: string; role: Role } | null; projects?: Array<{ id: number; name: string; status: ClientProjectStatus }>;
  leave_days_per_year: string | null; photo_url: string | null; card_path: string | null; card_phone: boolean; card_email: boolean;
}
export interface TeamDocument { id: number; type: string; name: string; size: number; expires_on: string | null; is_shared: boolean; created_at: string }
export interface LeaveRequest {
  id: number; type: string; starts_on: string; ends_on: string; days: number; reason: string | null; status: string;
  decision_note: string | null; decided_by: string | null; decided_at: string | null; created_at: string;
}
export interface LeaveBalance { year: number; allowance: number; taken: number; pending: number; left: number }
export interface MySpaceData {
  member: { full_name: string; job_title: string | null; reference: string; hire_date: string | null; card_path: string | null };
  balance: LeaveBalance; leaves: LeaveRequest[]; documents: TeamDocument[]; expenses: Expense[];
}
export type CouponType = 'percent' | 'amount';
export interface Coupon {
  id: number; code: string; label: string | null; type: CouponType; value: string; currency: string | null; starts_on: string | null; ends_on: string | null; max_uses: number | null; uses: number;
  is_active: boolean; status: 'active' | 'planned' | 'ended' | 'used_up' | 'off'; client: { id: number; display_name: string } | null;
}
export interface Referral {
  id: number; status: 'pending' | 'earned' | 'paid' | 'cancelled'; reward: string | null; currency: string; paid_on: string | null; paid_method: string | null; expense_id: number | null; notes: string | null;
  client: { id: number; display_name: string } | null; lead: { id: number; full_name: string; status: LeadStatus } | null; created_at: string;
}
export type BookingPlace = 'phone' | 'video' | 'office' | 'site';
export interface Appointment {
  id: number; reference: string; status: 'booked' | 'cancelled'; cancelled_by: 'client' | 'staff' | null; place: BookingPlace; topic: BookingTopic; video_link: string | null; own_room: boolean; starts_at: string; ends_at: string; full_name: string; email: string; phone: string;
  message: string | null; locale: Locale; host: { id: number; name: string } | null; lead_id: number | null; calendar_event_id: number | null; url: string;
}
export interface BookingConfig {
  enabled: boolean; duration: number; notice_hours: number; horizon_days: number; places: string[]; video_link: string | null; hours: Record<string, Array<[string, string]>>; closed: string[]; host_ids: number[];
}
export type BookingTopic = 'project' | 'investment';
export interface BookingDays { open: boolean; duration: number; places: BookingPlace[]; timezone: string; days: Record<string, string[]> }
export interface PublicAppointment {
  reference: string; status: 'booked' | 'cancelled'; place: BookingPlace; starts_at: string; ends_at: string; where: string; video_link: string | null; with: string | null; can_change: boolean;
}
export interface Expense {
  id: number; reference: string; spent_on: string; category: string; label: string; merchant: string | null; currency: string; total: string; tax_total: string; method: string;
  status: 'pending' | 'approved' | 'refused' | 'reimbursed'; decision_note: string | null; member: { id: number; full_name: string } | null; client_project: { id: number; name: string } | null;
  reimbursed_on: string | null; reimbursed_method: string | null; receipt_name: string | null; notes: string | null; created_at: string;
}
interface VatFigures { collected: string; deductible: string; balance: string }
export interface AccountingSummary {
  from: string; to: string; currency: string; income: string; purchases: string; expenses: string; result: string; cash_in: string; cash_out: string;
  vat: { on_payments: VatFigures; on_invoices: VatFigures }; receivable: string; payable: string; to_reimburse: string;
  months: Array<{ month: string; income: string; costs: string; cash_in: string; cash_out: string }>; categories: Array<{ category: string; amount: string }>;
  projects: Array<{ id: number; name: string; income: string; costs: string; margin: string }>; other_currencies: number;
}
export interface ContractTemplate { id: number; name: string; kind: string; locale: Locale; body: string }
interface NamedRef { id: number; name: string }
export interface Contract {
  id: number; reference: string; kind: string; title: string; locale: Locale; status: string; is_expired: boolean; signer_name: string;
  client: NamedRef | null; client_project: NamedRef | null; team_member: NamedRef | null; supplier: NamedRef | null;
  expires_on: string | null; sent_at: string | null; signed_at: string | null; company_signed_at: string | null; created_at: string;
  body?: string | null; signer_email?: string | null; signer_phone?: string | null; signer_ip?: string | null; signed_name?: string | null; content_hash?: string | null;
  viewed_at?: string | null; declined_at?: string | null; decline_reason?: string | null; company_signed_name?: string | null; public_path?: string | null;
}
export interface PublicContract {
  reference: string; title: string; locale: Locale; status: string; signer_name: string; body: string | null; hash: string; expires_on: string | null;
  company: string; signed_at: string | null; signed_name: string | null; company_signed_at: string | null;
}
export interface PublicCard { full_name: string; job_title: string | null; phone: string | null; email: string | null; has_photo: boolean }

export interface StaffMessage { id: number; body: string | null; deleted: boolean; mine: boolean; author: string | null; created_at: string }
export interface StaffThread {
  id: number; is_group: boolean; title: string; photo_url: string | null; name: string | null; members: Array<{ id: number; name: string }>; can_edit: boolean; unread: number;
  last_message_at: string | null; latest_message: StaffMessage | null; messages?: StaffMessage[]; has_older?: boolean;
}
export interface Ticket {
  id: number; reference: string; subject: string; category: string; priority: string; status: string; source: 'staff' | 'website';
  name: string; email: string | null; phone: string | null; locale: Locale; client: { id: number; display_name: string } | null;
  client_project?: { id: number; name: string } | null; assigned_to: { id: number; name: string } | null; last_message_at: string | null; resolved_at: string | null; created_at: string;
  public_path?: string; messages?: Array<{ id: number; from_client: boolean; is_internal: boolean; body: string; author: string | null; created_at: string }>;
}
export interface PublicTicket { reference: string; subject: string; category: string; status: string; created_at: string; messages: Array<{ id: number; mine: boolean; body: string; created_at: string }> }
export type TaskStatus = 'todo' | 'in_progress' | 'done';
/** Links are only sent to people who may open the CRM. */
export interface CrmLinks { client?: { id: number; display_name: string } | null; lead?: { id: number; name: string } | null; client_project?: { id: number; name: string } | null }
export interface Task extends CrmLinks {
  id: number; title: string; description: string | null; status: TaskStatus; priority: 'low' | 'normal' | 'high' | 'urgent'; due_date: string | null; is_overdue: boolean;
  completed_at: string | null; assigned_to: { id: number; name: string } | null; created_by: { id: number; name: string } | null; created_at: string; can_edit: boolean;
}
export interface CalendarEvent extends CrmLinks {
  id: number; title: string; type: string; all_day: boolean;
  /** ISO time, or YYYY-MM-DD for an all-day event (last day included). */
  starts_at: string; ends_at: string;
  location: string | null; description: string | null; is_private: boolean; reminder_minutes: number | null;
  participants: Array<{ id: number; name: string }>; created_by: { id: number; name: string } | null; can_edit: boolean;
}
export interface CalendarDate { kind: 'lead_meeting' | 'invoice_due' | 'supplier_due' | 'leave'; id: number; at: string; until?: string; title: string; url: string }
export interface CalendarData { events: CalendarEvent[]; tasks: Task[]; dates: CalendarDate[] }

export interface AdminConversation {
  id: number; visitor_name: string | null; visitor_email: string | null; visitor_phone?: string | null; locale: Locale; status: 'open' | 'closed';
  unread_for_staff: number; last_message_at: string | null; latest_message: ChatMessage | null;
  assigned_to: { id: number; name: string } | null; lead_id: number | null; page_url?: string | null; messages?: ChatMessage[];
}

export interface DashboardData {
  kpis: Record<
    | 'total_leads' | 'new_leads' | 'new_leads_7d' | 'active_clients' | 'investment_inquiries' | 'guide_downloads_30d' | 'guide_downloads_total'
    | 'pending_quotations' | 'accepted_quotations' | 'invoices_total' | 'paid_invoices' | 'active_projects' | 'unread_conversations',
    number
  > & { outstanding_amount: string; revenue_paid_year: string };
  currency: string;
  charts: {
    leads_over_time: Array<{ month: string; total: number; investor: number; client: number }>;
    lead_sources: Array<{ source: string; total: number }>;
    quotations_monthly: Array<{ month: string; count: number; amount: string; accepted: number }>;
    invoice_revenue: Array<{ month: string; invoiced: string; paid: string }>;
    service_demand: Array<{ service_id: number | null; service: string; total: number }>;
    investment_inquiries: Array<{ month: string; guide: number; contact: number }>;
  };
  recent_leads: Lead[];
  recent_conversations: AdminConversation[];
}

/** Forms that the assistant filled in; the person checks and saves them. */
export interface AssistantEvent { type: 'event'; title: string; starts_at: string; ends_at: string; kind: string; location: string | null }
export interface AssistantTask { type: 'task'; title: string; due_date: string | null; priority: string }
export type AssistantItem = Pick<LineItem, 'description' | 'details' | 'quantity' | 'unit' | 'unit_price'>;
export type AssistantAction = AssistantEvent | AssistantTask | { type: 'quote'; subject: string | null; items: AssistantItem[] } | { type: 'open'; url: string };

export interface PushDevice { id: number; device: string; hash: string; created_at: string }
export interface AppNotification { id: string; type: string; data: { title: string; body?: string; url?: string; kind?: string }; read_at: string | null; created_at: string }

export interface AdminMeta {
  roles: Role[]; abilities: Record<string, string>; role_abilities: Record<Role, string[]>;
  lead: { types: string[]; sources: string[]; statuses: LeadStatus[] };
  ticket: { categories: string[]; statuses: string[] };
  hr: { leave_types: string[]; leave_statuses: string[]; document_types: string[] };
  expense: { categories: string[]; statuses: string[] };
  /** Kinds this person may write; the list can show others. */
  contract: { kinds: string[]; statuses: string[] };
  planning: { event_types: string[]; task_statuses: TaskStatus[]; priorities: string[] };
  client_project_statuses: ClientProjectStatus[]; quotation_statuses: QuotationStatus[]; invoice_statuses: InvoiceStatus[];
  supplier_categories: string[]; supplier_invoice_statuses: string[];
  team: { departments: string[]; contract_types: string[]; statuses: string[]; pay_periods: string[] };
  assistant: boolean;
  payment_methods: string[]; units: string[]; tax_rates: number[]; currencies: string[];
  faq_contexts: string[]; gallery_categories: string[];
  collections: Record<string, { label: string; data: string[] }>; pages: Record<string, string[]>;
  countries: Array<{ code: string; name: string }>; services: Array<{ id: number; title: string }>; users: Array<{ id: number; name: string; role: Role; avatar_url: string | null }>;
  budget_options: Option[]; contact_budget_options: Option[]; investment_interests: Option[];
  defaults: { currency: string; tax_rate: number; quote_validity_days: number; payment_terms_days: number };
}
