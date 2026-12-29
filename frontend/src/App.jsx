import { useEffect } from 'react';
import { Route, Routes, useLocation, useParams } from 'react-router-dom';
import { BookingProvider } from './context/BookingContext';
import { SiteDataProvider, useSiteData } from './context/SiteDataContext';
import { usePageSEO } from './hooks/usePageSEO';
import DynamicCmsPage from './components/cms/DynamicCmsPage';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import FloatingChatButton from './components/ai/FloatingChatButton';
import RouteProgressLoader from './components/common/SiteLoader';
import TrackingScriptsInjector from './components/common/TrackingScriptsInjector';
import HomePage from './pages/HomePage';
import AssistantPage from './pages/AssistantPage';
import SpecialtiesPage from './pages/SpecialtiesPage';
import LocationsPage from './pages/LocationsPage';
import InsurancePage from './pages/InsurancePage';
import AboutPage from './pages/AboutPage';
import ForDoctorsPage from './pages/ForDoctorsPage';
import BlogsPage from './pages/BlogsPage';
import BlogDetailPage from './pages/BlogDetailPage';
import ContactPage from './pages/ContactPage';
import ServicePage from './pages/ServicePage';
import DoctorsPage from './pages/DoctorsPage';
import DoctorDetailPage from './pages/DoctorDetailPage';
import HybridDoctorsPage from './pages/HybridDoctorsPage';
import LocationPage from './pages/LocationPage';
import BookPage from './pages/BookPage';
import LegalPage from './pages/LegalPage';
import NotFoundPage from './pages/NotFoundPage';

function RouteSeoSync() {
  const { pathname } = useLocation();
  const siteData = useSiteData();
  const page = siteData?.page;
  const settings = siteData?.settings;

  const isDetailRoute =
    pathname.startsWith('/services/') ||
    pathname.startsWith('/locations/') ||
    pathname.startsWith('/chiropractor-in-') ||
    pathname.startsWith('/doctors/') ||
    pathname.startsWith('/blogs/');

  usePageSEO({
    title: !isDetailRoute ? page?.seo?.metaTitle || (page ? `${page.title} | Chiropractor NYC` : '') : '',
    description: !isDetailRoute ? page?.seo?.metaDescription || '' : '',
    canonicalUrl: !isDetailRoute ? page?.seo?.canonicalUrl || '' : '',
    canonicalPath: !isDetailRoute ? pathname : '',
    robotsIndex: !isDetailRoute ? page?.seo?.robotsIndex : true,
    robotsFollow: !isDetailRoute ? page?.seo?.robotsFollow : true,
    ogTitle: !isDetailRoute ? page?.seo?.ogTitle : '',
    ogDescription: !isDetailRoute ? page?.seo?.ogDescription : '',
    ogImage: !isDetailRoute ? page?.seo?.ogImage : '',
    siteUrl: settings?.siteUrl || 'https://chiropractornyc.co',
  });

  return null;
}

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

function RootSlugRoute() {
  const { slug = '' } = useParams();
  if (slug.toLowerCase().startsWith('chiropractor-in-')) {
    return <LocationPage />;
  }
  return <DynamicCmsPage />;
}

export default function App({ initialData = null }) {
  return (
    <SiteDataProvider initialData={initialData}>
      <BookingProvider>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <ScrollManager />
        <RouteSeoSync />
        <TrackingScriptsInjector />
        <RouteProgressLoader />
        <Navbar />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/specialties" element={<SpecialtiesPage />} />
          <Route path="/specialty" element={<SpecialtiesPage />} />
          <Route path="/services/:slug" element={<ServicePage />} />
          <Route path="/doctors" element={<DoctorsPage />} />
          <Route path="/doctors/discover" element={<HybridDoctorsPage />} />
          <Route path="/provider-network" element={<DoctorsPage />} />
          <Route path="/doctors/:id" element={<DoctorDetailPage />} />
          <Route path="/locations" element={<LocationsPage />} />
          <Route path="/locations/:slug" element={<LocationPage />} />
          <Route path="/insurance" element={<InsurancePage />} />
          <Route path="/about-us" element={<AboutPage />} />
          <Route path="/for-doctors" element={<ForDoctorsPage />} />
          <Route path="/blogs" element={<BlogsPage />} />
          <Route path="/blogs/:slug" element={<BlogDetailPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/contact-us" element={<ContactPage />} />
          <Route path="/book" element={<BookPage />} />
          <Route path="/request-an-appointment" element={<BookPage />} />
          <Route path="/privacy" element={<LegalPage type="privacy" />} />
          <Route path="/terms" element={<LegalPage type="terms" />} />
          <Route path="/:slug" element={<RootSlugRoute />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        <Footer />
        <FloatingChatButton />
      </BookingProvider>
    </SiteDataProvider>
  );
}
