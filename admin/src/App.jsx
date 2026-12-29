import { Navigate, Route, Routes } from 'react-router-dom';
import AdminLayout from './components/AdminLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import AppointmentsPage from './pages/AppointmentsPage';
import BlogsPage from './pages/BlogsPage';
import CallClicksPage from './pages/CallClicksPage';
import DashboardPage from './pages/DashboardPage';
import DoctorsPage from './pages/DoctorsPage';
import GoogleProfilesPage from './pages/GoogleProfilesPage';
import FaqsMasterPage from './pages/FaqsMasterPage';
import InquiriesPage from './pages/InquiriesPage';
import LocationsPage from './pages/LocationsPage';
import LoginPage from './pages/LoginPage';
import MediaLibraryPage from './pages/MediaLibraryPage';
import PageEditorPage from './pages/PageEditorPage';
import PagesListPage from './pages/PagesListPage';
import RedirectsPage from './pages/RedirectsPage';
import SeoManagerPage from './pages/SeoManagerPage';
import TrackingScriptsPage from './pages/TrackingScriptsPage';
import PageContentStudioPage from './pages/PageContentStudioPage';
import SpecialtiesAdminPage from './pages/SpecialtiesAdminPage';
import AiManagerPage from './pages/AiManagerPage';
import SettingsUsersPage from './pages/SettingsUsersPage';

function ProtectedRoutes() {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ padding: '2rem' }}>Verifying session...</div>;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/pages" element={<PagesListPage />} />
        <Route path="/pages/:id" element={<PageEditorPage />} />
        <Route path="/media" element={<MediaLibraryPage />} />
        <Route path="/seo" element={<SeoManagerPage />} />
        <Route path="/tracking-scripts" element={<TrackingScriptsPage />} />
        <Route path="/page-content" element={<PageContentStudioPage />} />
        <Route path="/doctors" element={<DoctorsPage />} />
        <Route path="/call-clicks" element={<CallClicksPage />} />
        <Route path="/google-profiles" element={<GoogleProfilesPage />} />
        <Route path="/appointments" element={<AppointmentsPage />} />
        <Route path="/inquiries" element={<InquiriesPage />} />
        <Route path="/blogs" element={<BlogsPage />} />
        <Route path="/locations" element={<LocationsPage />} />
        <Route path="/specialties" element={<SpecialtiesAdminPage />} />
        <Route path="/faqs-master" element={<FaqsMasterPage />} />
        <Route path="/ai-manager" element={<AiManagerPage />} />
        <Route path="/redirects" element={<RedirectsPage />} />
        <Route path="/settings" element={<SettingsUsersPage />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/*" element={<ProtectedRoutes />} />
        </Routes>
      </AuthProvider>
    </ToastProvider>
  );
}
