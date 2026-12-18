import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X, ArrowUpRight } from 'lucide-react';
import { SPECIALTIES, LOCATIONS } from '../../data/healthcareData';
import { useBookingModal } from '../../context/BookingContext';
import { useSiteData } from '../../context/SiteDataContext';
import { locationPath } from '../../utils/locationUrl';
import './Navbar.css';

// Set to false to turn off the Liquid Glass navigation effect and revert to the flat bar
const ENABLE_LIQUID_GLASS = true;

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

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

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
    <>
    {ENABLE_LIQUID_GLASS && (
      <svg
        aria-hidden="true"
        width="0"
        height="0"
        style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden', pointerEvents: 'none' }}
      >
        <defs>
          <filter id="liquid-glass-refract" x="-5%" y="-20%" width="110%" height="140%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.012 0.035"
              numOctaves="2"
              seed="7"
              result="noise"
            />
            <feGaussianBlur in="noise" stdDeviation="1.4" result="softNoise" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="softNoise"
              scale="7"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>
    )}
    <header className={`site-nav ${ENABLE_LIQUID_GLASS ? 'is-liquid-glass' : ''} ${scrolled ? 'is-scrolled' : ''}`}>
      {ENABLE_LIQUID_GLASS && <div className="site-nav__glass-bg" aria-hidden="true" />}
      <div className="container site-nav__inner">
        <Link to="/" className="site-nav__brand" aria-label="Chiropractor NYC Home">
          <img
            src="/chiropractornyc.co-logo.png"
            alt="Chiropractor NYC"
            className="site-nav__logo-img"
          />
        </Link>

        <nav className="site-nav__links" aria-label="Primary Navigation">
          <Link to="/doctors" className="site-nav__link">
            Find Doctors
          </Link>

          <Link to="/assistant" className="site-nav__link">
            AI Assistant
          </Link>

          <Link to="/about-us" className="site-nav__link">
            About Us
          </Link>

          <Link to="/locations" className="site-nav__link">
            Locations
          </Link>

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

          <Link to="/blogs" className="site-nav__link">
            Blogs
          </Link>

          <Link to="/contact" className="site-nav__link">
            Contact Us
          </Link>
        </nav>

        <div className="site-nav__actions">
          <Link to="/doctors" className="btn btn-dark site-nav__cta">
            Find Chiropractor
            <ArrowUpRight size={15} />
          </Link>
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
    </header>

      {mobileOpen && (
        <div
          className={`site-nav__drawer ${ENABLE_LIQUID_GLASS ? 'is-liquid-glass' : ''}`}
          role="dialog"
          aria-label="Mobile Navigation"
        >
          <div className="container site-nav__drawer-inner">
            <div className="site-nav__drawer-group">
              <span className="eyebrow eyebrow--dark">Explore</span>
              <Link to="/doctors">Find Doctors</Link>
              <Link to="/assistant">AI Assistant</Link>
              <Link to="/about-us">About Us</Link>
              <Link to="/locations">Locations</Link>
              <Link to="/specialties">Specialties</Link>
              <Link to="/blogs">Blogs</Link>
              <Link to="/contact">Contact Us</Link>
              <Link to="/insurance">Insurance &amp; Workers’ Comp</Link>
              <Link to="/for-doctors">For Doctors</Link>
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
                <Link key={loc.slug} to={locationPath(loc.slug)}>
                  {loc.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
