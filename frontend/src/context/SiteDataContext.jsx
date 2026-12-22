import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  BLOG_POSTS,
  DOCTORS,
  LOCATIONS,
  SPECIALTIES,
} from '../data/healthcareData';

const SiteDataContext = createContext(null);

function normalizeSlug(pathname) {
  const clean = (pathname || '/').replace(/^\/+|\/+$/g, '').toLowerCase();
  return clean || 'home';
}

export function SiteDataProvider({ children, initialData = null }) {
  const { pathname } = useLocation();
  const initialHydratedDoctorsRef = useRef(Boolean(initialData?.doctors?.length));
  const [data, setData] = useState(() => ({
    settings: initialData?.settings || null,
    specialties: initialData?.specialties?.length ? initialData.specialties : SPECIALTIES,
    doctors: initialData?.doctors?.length ? initialData.doctors : DOCTORS,
    locations: initialData?.locations?.length ? initialData.locations : LOCATIONS,
    blogs: initialData?.blogs?.length ? initialData.blogs : BLOG_POSTS,
    faqs: initialData?.faqs || [],
    conditions: initialData?.conditions || [],
    page: initialData?.page || null,
    notFound: Boolean(initialData?.notFound),
    loading: false,
  }));

  useEffect(() => {
    let active = true;
    const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

    // Refresh bootstrap collections from MongoDB on navigation so Admin CMS edits appear live
    fetch(`${apiBase}/api/public/bootstrap`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (!active || !res?.ok) return;
        const preserveInitialDoctorOrder = initialHydratedDoctorsRef.current;
        initialHydratedDoctorsRef.current = false;
        setData((prev) => ({
          ...prev,
          settings: res.settings || prev.settings,
          specialties: res.specialties?.length ? res.specialties : prev.specialties,
          doctors: preserveInitialDoctorOrder
            ? prev.doctors
            : res.doctors?.length
              ? res.doctors
              : prev.doctors,
          locations: res.locations?.length ? res.locations : prev.locations,
          blogs: res.blogs?.length ? res.blogs : prev.blogs,
          faqs: res.faqs || prev.faqs,
          conditions: res.conditions || prev.conditions,
        }));
      })
      .catch(() => {});

    const slug = normalizeSlug(pathname);
    // Fetch CMS page definition for current route
    if (!slug.includes('/')) {
      setData((prev) => ({ ...prev, loading: true }));
      fetch(`${apiBase}/api/public/pages/${encodeURIComponent(slug)}`)
        .then(async (r) => {
          if (!active) return;
          if (r.status === 404) {
            setData((prev) => ({ ...prev, page: null, notFound: true, loading: false }));
            return;
          }
          const res = await r.json();
          if (res?.ok && res.page) {
            setData((prev) => ({ ...prev, page: res.page, notFound: false, loading: false }));
          } else {
            setData((prev) => ({ ...prev, loading: false }));
          }
        })
        .catch(() => {
          if (active) setData((prev) => ({ ...prev, loading: false }));
        });
    }

    return () => {
      active = false;
    };
  }, [pathname]);

  return <SiteDataContext.Provider value={data}>{children}</SiteDataContext.Provider>;
}

export function useSiteData() {
  return useContext(SiteDataContext);
}
