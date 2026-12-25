import { lazy, useEffect, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { PageLoader } from '@/components/ui/PageLoader';
import { AuthProvider, useAuth } from './core/auth';
import { AdminLocaleProvider, useAdminLocale } from './core/locale';
import { linkManifest } from './core/device';
import { ThemeProvider, useTheme } from './core/theme';
import { BreadcrumbProvider } from './core/breadcrumbs';
import { useT } from './core/i18n';
import { ConfirmProvider, ToastProvider, ErrorState } from './components/ui';
import { AdminLayout } from './components/Layout';
import { isLocale } from '@/lib/locales';

const Login = lazy(() => import('./pages/Login'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Overview = lazy(() => import('./pages/Overview'));
const Calendar = lazy(() => import('./pages/planning/Calendar'));
const Messages = lazy(() => import('./pages/messages/Messages'));
const Tickets = lazy(() => import('./pages/tickets/Tickets'));
const TicketDetail = lazy(() => import('./pages/tickets/TicketDetail'));
const Tasks = lazy(() => import('./pages/planning/Tasks'));
const Leads = lazy(() => import('./pages/crm/Leads'));
const LeadDetail = lazy(() => import('./pages/crm/LeadDetail'));
const Clients = lazy(() => import('./pages/crm/Clients'));
const ClientDetail = lazy(() => import('./pages/crm/ClientDetail'));
const ClientProjects = lazy(() => import('./pages/crm/ClientProjects'));
const Documents = lazy(() => import('./pages/erp/Documents'));
const DocumentEditor = lazy(() => import('./pages/erp/DocumentEditor'));
const Suppliers = lazy(() => import('./pages/purchases/Suppliers'));
const SupplierDetail = lazy(() => import('./pages/purchases/SupplierDetail'));
const SupplierInvoices = lazy(() => import('./pages/purchases/SupplierInvoices'));
const Expenses = lazy(() => import('./pages/accounting/Expenses'));
const Accounting = lazy(() => import('./pages/accounting/Accounting'));
const Appointments = lazy(() => import('./pages/booking/Appointments'));
const Coupons = lazy(() => import('./pages/crm/Coupons'));
const Referrals = lazy(() => import('./pages/crm/Referrals'));
const Team = lazy(() => import('./pages/team/Team'));
const Leave = lazy(() => import('./pages/hr/Leave'));
const MySpace = lazy(() => import('./pages/hr/MySpace'));
const Contracts = lazy(() => import('./pages/contracts/Contracts'));
const ContractPage = lazy(() => import('./pages/contracts/ContractPage'));
const CmsPages = lazy(() => import('./pages/cms/Pages'));
const PageEditor = lazy(() => import('./pages/cms/PageEditor'));
const EntityList = lazy(() => import('./pages/cms/EntityList'));
const EntityEditor = lazy(() => import('./pages/cms/EntityEditor'));
const BlogCategories = lazy(() => import('./pages/cms/BlogCategories'));
const Faqs = lazy(() => import('./pages/cms/Faqs'));
const Gallery = lazy(() => import('./pages/cms/Gallery'));
const Collections = lazy(() => import('./pages/cms/Collections'));
const CollectionItems = lazy(() => import('./pages/cms/CollectionItems'));
const MediaPage = lazy(() => import('./pages/cms/MediaPage'));
const Guides = lazy(() => import('./pages/guides/Guides'));
const Chat = lazy(() => import('./pages/chat/Chat'));
const Settings = lazy(() => import('./pages/settings/Settings'));
const Users = lazy(() => import('./pages/users/Users'));
const Profile = lazy(() => import('./pages/profile/Profile'));

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/admin/login" replace state={{ from: location.pathname + location.search }} />;
  return <>{children}</>;
}

function Guard({ ability, children }: { ability?: string | string[]; children: ReactNode }) {
  const { can } = useAuth();
  if (ability && !can(ability)) return <ErrorState error={{ status: 403 }} />;
  return <>{children}</>;
}

/** Apply the user's saved language/theme preferences once after login. */
function PreferenceSync() {
  const { user } = useAuth();
  const { setLocale, locale } = useAdminLocale();
  const { setTheme } = useTheme();
  useEffect(() => {
    if (!user) return;
    const synced = sessionStorage.getItem('afd.admin.prefs-synced');
    if (synced === String(user.id)) return;
    sessionStorage.setItem('afd.admin.prefs-synced', String(user.id));
    if (isLocale(user.locale) && user.locale !== locale) setLocale(user.locale);
    if (user.theme) setTheme(user.theme);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);
  return null;
}

function NotFound() {
  const { t } = useT();
  return <ErrorState error={{ status: 404, message: t('errors.not_found_text') }} />;
}

function Shell() {
  const { ready } = useAdminLocale();
  const { t } = useT();
  useEffect(linkManifest, []);
  useEffect(() => {
    document.title = `${t('app.title')} — A-FRAME DREAM`;
  }, [t, ready]);
  if (!ready) return <PageLoader />;
  return (
    <Routes>
      <Route path="login" element={<Login />} />
      <Route path="forgot-password" element={<ForgotPassword />} />
      <Route path="reset-password" element={<ResetPassword />} />
      <Route
        path="*"
        element={
          <RequireAuth>
            <PreferenceSync />
            <AdminLayout>
              <Routes>
                <Route index element={<Guard ability="dashboard.view"><Overview /></Guard>} />
                <Route path="calendar" element={<Guard ability="planning.use"><Calendar /></Guard>} />
                <Route path="tasks" element={<Guard ability="planning.use"><Tasks /></Guard>} />
                <Route path="messages" element={<Guard ability="messages.use"><Messages /></Guard>} />
                <Route path="messages/:id" element={<Guard ability="messages.use"><Messages /></Guard>} />
                <Route path="tickets" element={<Guard ability="tickets.manage"><Tickets /></Guard>} />
                <Route path="tickets/:id" element={<Guard ability="tickets.manage"><TicketDetail /></Guard>} />
                <Route path="leads" element={<Guard ability="crm.view"><Leads /></Guard>} />
                <Route path="leads/:id" element={<Guard ability="crm.view"><LeadDetail /></Guard>} />
                <Route path="clients" element={<Guard ability="crm.view"><Clients /></Guard>} />
                <Route path="clients/:id" element={<Guard ability="crm.view"><ClientDetail /></Guard>} />
                <Route path="client-projects" element={<Guard ability="crm.view"><ClientProjects /></Guard>} />
                <Route path="quotations" element={<Guard ability="quotes.view"><Documents kind="quotation" /></Guard>} />
                <Route path="quotations/new" element={<Guard ability="quotes.manage"><DocumentEditor kind="quotation" /></Guard>} />
                <Route path="quotations/:id" element={<Guard ability="quotes.view"><DocumentEditor kind="quotation" /></Guard>} />
                <Route path="invoices" element={<Guard ability="invoices.view"><Documents kind="invoice" /></Guard>} />
                <Route path="invoices/new" element={<Guard ability="invoices.manage"><DocumentEditor kind="invoice" /></Guard>} />
                <Route path="invoices/:id" element={<Guard ability="invoices.view"><DocumentEditor kind="invoice" /></Guard>} />
                <Route path="suppliers" element={<Guard ability="purchases.view"><Suppliers /></Guard>} />
                <Route path="suppliers/:id" element={<Guard ability="purchases.view"><SupplierDetail /></Guard>} />
                <Route path="supplier-invoices" element={<Guard ability="purchases.view"><SupplierInvoices /></Guard>} />
                <Route path="expenses" element={<Guard ability="expenses.view"><Expenses /></Guard>} />
                <Route path="appointments" element={<Guard ability="crm.view"><Appointments /></Guard>} />
                <Route path="coupons" element={<Guard ability="quotes.view"><Coupons /></Guard>} />
                <Route path="referrals" element={<Guard ability="crm.view"><Referrals /></Guard>} />
                <Route path="accounting" element={<Guard ability="accounting.view"><Accounting /></Guard>} />
                <Route path="team" element={<Guard ability="team.view"><Team /></Guard>} />
                <Route path="leave" element={<Guard ability="team.view"><Leave /></Guard>} />
                <Route path="my-space" element={<MySpace />} />
                <Route path="contracts" element={<Guard ability={['contracts.view', 'team.view']}><Contracts /></Guard>} />
                <Route path="contracts/:id" element={<Guard ability={['contracts.view', 'team.view']}><ContractPage /></Guard>} />
                <Route path="content/pages" element={<Guard ability="cms.manage"><CmsPages /></Guard>} />
                <Route path="content/pages/:page" element={<Guard ability="cms.manage"><PageEditor /></Guard>} />
                <Route path="content/services" element={<Guard ability="cms.manage"><EntityList type="services" /></Guard>} />
                <Route path="content/services/:id" element={<Guard ability="cms.manage"><EntityEditor type="services" /></Guard>} />
                <Route path="content/projects" element={<Guard ability="cms.manage"><EntityList type="projects" /></Guard>} />
                <Route path="content/projects/:id" element={<Guard ability="cms.manage"><EntityEditor type="projects" /></Guard>} />
                <Route path="content/blog" element={<Guard ability="cms.manage"><EntityList type="blog" /></Guard>} />
                <Route path="content/blog/:id" element={<Guard ability="cms.manage"><EntityEditor type="blog" /></Guard>} />
                <Route path="content/blog-categories" element={<Guard ability="cms.manage"><BlogCategories /></Guard>} />
                <Route path="content/faqs" element={<Guard ability="cms.manage"><Faqs /></Guard>} />
                <Route path="content/gallery" element={<Guard ability="cms.manage"><Gallery /></Guard>} />
                <Route path="content/collections" element={<Guard ability="cms.manage"><Collections /></Guard>} />
                <Route path="content/collections/:group" element={<Guard ability="cms.manage"><CollectionItems /></Guard>} />
                <Route path="content/media" element={<Guard ability="cms.manage"><MediaPage /></Guard>} />
                <Route path="investment/guides" element={<Guard ability="guides.manage"><Guides /></Guard>} />
                <Route path="chat" element={<Guard ability="chat.use"><Chat /></Guard>} />
                <Route path="chat/:id" element={<Guard ability="chat.use"><Chat /></Guard>} />
                <Route path="settings" element={<Guard ability="settings.manage"><Settings /></Guard>} />
                <Route path="users" element={<Guard ability="users.manage"><Users /></Guard>} />
                <Route path="profile" element={<Profile />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </AdminLayout>
          </RequireAuth>
        }
      />
    </Routes>
  );
}

export default function AdminApp() {
  useEffect(() => {
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    return () => robots.remove();
  }, []);
  return (
    <AdminLocaleProvider>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <ConfirmProvider>
              <BreadcrumbProvider>
                <Shell />
              </BreadcrumbProvider>
            </ConfirmProvider>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </AdminLocaleProvider>
  );
}
