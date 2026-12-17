import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X, ArrowUpRight } from 'lucide-react';
import { SPECIALTIES, LOCATIONS } from '../../data/healthcareData';
import { useBookingModal } from '../../context/BookingContext';
import { useSiteData } from '../../context/SiteDataContext';
import './Navbar.css';

export default function Navbar() {
  const { openBooking } = useBookingModal();
  const siteData = useSiteData();
  const specialties = siteData?.specialties?.length ? siteData.specialties : SPECIALTIES;
  const locations = siteData?.locations?.length ? siteData.locations : LOCATIONS;
  const settings = siteData?.settings;
  const customNavLinks = (settings?.headerMenus || []).filter(
    (m) => m.url !== '/specialties' && m.url !== '/locations'
  );
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const closeTimerRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setOpenDropdown(null);
  }, [location.pathname, location.hash]);

  const handleEnter = (key) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpenDropdown(key);
  };

  const handleLeave = () => {
    closeTimerRef.current = setTimeout(() => {
      setOpenDropdown(null);
    }, 140);
  };

  return (
    <header className={`site-nav ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="container site-nav__inner">
        <Link to="/" className="site-nav__brand" aria-label="Chiropractor NYC Home">
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="site-nav__logo"
          >
            <rect x="1" y="1" width="26" height="26" rx="7" stroke="#1E4D3B" strokeWidth="1.6" />
            <path d="M14 6V22" stroke="#1E4D3B" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="14" cy="9.5" r="2" fill="#1A1816" />
            <circle cx="14" cy="14" r="2.2" fill="#B87D3B" />
            <circle cx="14" cy="18.5" r="2" fill="#1A1816" />
          </svg>
          <span className="site-nav__wordmark">
            Chiropractor <span>NYC</span>
          </span>
        </Link>

        <nav className="site-nav__links" aria-label="Primary Navigation">
          <div
            className="site-nav__dropdown"
            onMouseEnter={() => handleEnter('specialties')}
            onMouseLeave={handleLeave}
          >
            <button
              type="button"
              className="site-nav__link"
              aria-expanded={openDropdown === 'specialties'}
              onClick={() =>
                setOpenDropdown(openDropdown === 'specialties' ? null : 'specialties')
              }
            >
              Specialties <ChevronDown size={14} />
            </button>
            {openDropdown === 'specialties' && (
              <div className="site-nav__menu">
                {specialties.map((spec) => (
                  <Link
                    key={spec.slug}
                    to={`/services/${spec.slug}`}
                    className="site-nav__menu-item"
                    onClick={() => setOpenDropdown(null)}
                  >
                    <span className="site-nav__menu-code">{spec.code}</span>
                    <div>
                      <strong>{spec.name}</strong>
                      <span>{spec.tagline}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div
            className="site-nav__dropdown"
            onMouseEnter={() => handleEnter('locations')}
            onMouseLeave={handleLeave}
          >
            <button
              type="button"
              className="site-nav__link"
              aria-expanded={openDropdown === 'locations'}
              onClick={() =>
                setOpenDropdown(openDropdown === 'locations' ? null : 'locations')
              }
            >
              Locations <ChevronDown size={14} />
            </button>
            {openDropdown === 'locations' && (
              <div className="site-nav__menu site-nav__menu--narrow">
                {locations.map((loc) => (
                  <Link
                    key={loc.slug}
                    to={`/locations/${loc.slug}`}
                    className="site-nav__menu-item"
                    onClick={() => setOpenDropdown(null)}
                  >
                    <div>
                      <strong>{loc.name}</strong>
                      <span>{loc.borough}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link to="/doctors" className="site-nav__link">
            Doctors
          </Link>

          <Link to="/about-us" className="site-nav__link">
            About Us
          </Link>

          <Link to="/blogs" className="site-nav__link">
            Blogs
          </Link>

          <Link to="/assistant" className="site-nav__link">
            AI Assistant
          </Link>

          <Link to="/contact" className="site-nav__link">
            Contact Us
          </Link>
        </nav>

        <div className="site-nav__actions">
          <button
            type="button"
            className="btn btn-dark site-nav__cta"
            onClick={() => openBooking()}
          >
            Book Appointment
            <ArrowUpRight size={15} />
          </button>
          <button
            type="button"
            className="site-nav__mobile-toggle"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="site-nav__drawer" role="dialog" aria-label="Mobile Navigation">
          <div className="container site-nav__drawer-inner">
            <div className="site-nav__drawer-group">
              <span className="eyebrow eyebrow--dark">Explore</span>
              <Link to="/assistant">AI Symptom Assistant</Link>
              <Link to="/specialties">All Specialties</Link>
              <Link to="/locations">All Locations</Link>
              <Link to="/doctors">Find a Specialist</Link>
              <Link to="/about-us">About Us</Link>
              <Link to="/blogs">Blogs &amp; Guides</Link>
              <Link to="/insurance">Insurance &amp; Workers’ Comp</Link>
              <Link to="/for-doctors">For Doctors</Link>
              <Link to="/contact">Contact Us</Link>
              <button
                type="button"
                className="site-nav__drawer-btn"
                onClick={() => {
                  setMobileOpen(false);
                  openBooking();
                }}
              >
                Book Appointment
              </button>
            </div>
            <div className="site-nav__drawer-group">
              <span className="eyebrow eyebrow--dark">Specialties</span>
              {SPECIALTIES.map((spec) => (
                <Link key={spec.slug} to={`/services/${spec.slug}`}>
                  {spec.name}
                </Link>
              ))}
            </div>
            <div className="site-nav__drawer-group">
              <span className="eyebrow eyebrow--dark">NYC Clinics</span>
              {LOCATIONS.map((loc) => (
                <Link key={loc.slug} to={`/locations/${loc.slug}`}>
                  {loc.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
