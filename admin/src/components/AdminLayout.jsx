import { useState } from 'react';
import {
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  Database,
  FileText,
  Globe,
  HelpCircle,
  Layers,
  LayoutGrid,
  LogOut,
  PhoneCall,
  Settings,
  Sparkles,
  Stethoscope,
  Users,
} from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const SIDEBAR_GROUPS = [
  { type: 'link', to: '/', label: 'Dashboard', icon: LayoutGrid, end: true },
  { type: 'link', to: '/doctors', label: 'Providers', icon: Stethoscope },
  { type: 'link', to: '/call-clicks', label: 'Call Clicks', icon: PhoneCall },
  { type: 'link', to: '/google-profiles', label: 'Google Profiles', icon: Globe },
  {
    type: 'group',
    key: 'inquiries',
    label: 'Inquiries',
    icon: CalendarCheck,
    defaultOpen: true,
    children: [
      { to: '/appointments', label: 'Appointments' },
      { to: '/inquiries', label: 'Doctor Inquiries' },
    ],
  },
  { type: 'link', to: '/blogs', label: 'Blogs', icon: FileText },
  {
    type: 'group',
    key: 'pages_care',
    label: 'Pages & Care',
    icon: Layers,
    defaultOpen: false,
    children: [
      { to: '/pages', label: 'CMS Pages & Builder' },
      { to: '/specialties', label: 'Specialties / Services' },
      { to: '/locations', label: 'Locations' },
      { to: '/media', label: 'Media Library' },
    ],
  },
  { type: 'link', to: '/faqs-master?tab=faqs', label: 'FAQs', icon: HelpCircle },
  { type: 'link', to: '/faqs-master?tab=master', label: 'Master Data', icon: Database },
  { type: 'link', to: '/ai-manager', label: 'AI Assistant', icon: Sparkles },
  {
    type: 'group',
    key: 'seo',
    label: 'SEO',
    icon: Globe,
    defaultOpen: true,
    children: [
      { to: '/seo', label: 'Sitemap & URLs' },
      { to: '/tracking-scripts', label: 'GTM & Scripts' },
      { to: '/redirects', label: '301 Redirects' },
      { to: '/page-content', label: 'Page Content' },
    ],
  },
  { type: 'link', to: '/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [openGroups, setOpenGroups] = useState({
    inquiries: true,
    pages_care: false,
    seo: true,
  });

  const toggleGroup = (key) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const currentUrl = `${location.pathname}${location.search}`;

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.4rem' }}>
          <div style={{ background: '#FAF8F4', padding: '0.5rem 0.75rem', borderRadius: '10px', display: 'flex', justifyContent: 'center', width: '100%' }}>
            <img
              src="/chiropractornyc.co-logo.png"
              alt="Chiropractor NYC"
              style={{ height: '58px', width: 'auto', display: 'block', objectFit: 'contain' }}
            />
          </div>
          <span>Enterprise CMS</span>
        </div>

        <nav className="admin-nav">
          {SIDEBAR_GROUPS.map((item) => {
            const Icon = item.icon;
            if (item.type === 'link') {
              const hasQuery = item.to.includes('?');
              const isQueryActive = hasQuery && currentUrl === item.to;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `admin-nav__link ${hasQuery ? (isQueryActive ? 'is-active' : '') : isActive ? 'is-active' : ''}`
                  }
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </NavLink>
              );
            }

            const isOpen = !!openGroups[item.key];
            return (
              <div key={item.key} className="admin-nav__group">
                <button
                  type="button"
                  className="admin-nav__group-btn"
                  onClick={() => toggleGroup(item.key)}
                  aria-expanded={isOpen}
                >
                  <span className="admin-nav__group-label">
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </span>
                  {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>
                {isOpen && (
                  <div className="admin-nav__children">
                    {item.children.map((child) => (
                      <NavLink
                        key={child.label}
                        to={child.to}
                        className={({ isActive }) =>
                          `admin-nav__sublink ${isActive ? 'is-active' : ''}`
                        }
                      >
                        {child.label}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumbs">
            Admin / <strong>{location.pathname === '/' ? 'Dashboard' : location.pathname.replace('/', '')}</strong>
          </div>
          <div className="admin-user-bar">
            <span className="badge badge-green">{user?.role?.replace('_', ' ')}</span>
            <span>
              <Users size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              {user?.name}
            </span>
            <button type="button" className="btn btn-outline btn-sm" onClick={logout}>
              <LogOut size={14} /> Logout
            </button>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
