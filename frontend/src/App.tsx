import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useParams } from 'react-router';
import { detectLocale, isLocale, localePath } from '@/lib/locales';
import { PageLoader } from '@/components/ui/PageLoader';

// Code-split: the public site and the admin dashboard are separate bundles.
const SiteApp = lazy(() => import('@/site/SiteApp'));
const AdminApp = lazy(() => import('@/admin/AdminApp'));

function RootRedirect() {
  return <Navigate to={`/${detectLocale()}`} replace />;
}

/** Unprefixed shortcut URLs such as /investment or /contact → localized equivalents. */
function ShortcutRedirect({ page }: { page: 'investment' | 'contact' | 'services' | 'blog' | 'about' | 'projects' }) {
  return <Navigate to={localePath(detectLocale(), page)} replace />;
}

function LocaleGate() {
  const { locale } = useParams();
  if (!isLocale(locale)) return <Navigate to={`/${detectLocale()}`} replace />;
  return <SiteApp />;
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/admin/*" element={<AdminApp />} />
        <Route path="/investment" element={<ShortcutRedirect page="investment" />} />
        <Route path="/invest" element={<ShortcutRedirect page="investment" />} />
        <Route path="/contact" element={<ShortcutRedirect page="contact" />} />
        <Route path="/services" element={<ShortcutRedirect page="services" />} />
        <Route path="/projects" element={<ShortcutRedirect page="projects" />} />
        <Route path="/about" element={<ShortcutRedirect page="about" />} />
        <Route path="/blog" element={<ShortcutRedirect page="blog" />} />
        <Route path="/:locale/*" element={<LocaleGate />} />
      </Routes>
    </Suspense>
  );
}
