import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, Phone } from 'lucide-react';
import { SPECIALTIES, LOCATIONS } from '../../data/healthcareData';
import { useBookingModal } from '../../context/BookingContext';
import { useSiteData } from '../../context/SiteDataContext';
import './Footer.css';

export default function Footer() {
  const { openBooking } = useBookingModal();
  const siteData = useSiteData();
  const conditionsList = siteData?.conditions?.length ? siteData.conditions : [];
  const specialties = siteData?.specialties?.length ? siteData.specialties : SPECIALTIES;
  const locations = siteData?.locations?.length ? siteData.locations : LOCATIONS;
  const settings = siteData?.settings;
  const phone = settings?.phone || '(212) 555-0142';
  const email = settings?.email || 'care@chiropractor-nyc.co';
  const companyLinks = settings?.footerMenus?.company?.length
    ? settings.footerMenus.company
    : [
        { label: 'AI Symptom Assistant', url: '/assistant' },
        { label: 'Find a Specialist', url: '/doctors' },
        { label: 'About Us', url: '/about-us' },
        { label: "Insurance & Workers’ Comp", url: '/insurance' },
        { label: 'Blogs & Guides', url: '/blogs' },
        { label: 'For Doctors', url: '/for-doctors' },
        { label: 'Contact Us', url: '/contact' },
      ];

  return (
    <footer className="site-footer surface-dark">
      <div className="container site-footer__grid">
        <div className="site-footer__brand">
          <Link to="/" className="site-footer__logo-link" aria-label="Chiropractor NYC Home">
            <img
              src="/chiropractornyc.co-logo.png"
              alt="Chiropractor NYC"
              className="site-footer__logo-img"
            />
          </Link>

          <p className="site-footer__tagline">
            Precision Chiropractor NYC care, AI-guided symptom triage, and
            board-certified spine &amp; injury care across New York City and Westchester.
          </p>

          <div className="site-footer__contact">
            <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
              <Phone size={14} aria-hidden="true" /> {phone}
            </a>
            <a href={`mailto:${email}`}>
              <Mail size={14} aria-hidden="true" /> {email}
            </a>
          </div>

          <button
            type="button"
            className="btn btn-primary site-footer__cta"
            onClick={() => openBooking()}
          >
            Book Appointment <ArrowUpRight size={15} />
          </button>
        </div>

        <div className="site-footer__col">
          <h4>Conditions</h4>
          <ul>
            {(conditionsList.length ? conditionsList : specialties).slice(0, 6).map((item) => (
              <li key={item._id || item.slug || item.name}>
                <Link
                  to={
                    conditionsList.length
                      ? `/doctors?conditions=${encodeURIComponent(item.name)}`
                      : `/services/${item.slug}`
                  }
                >
                  {item.name}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/doctors" className="site-footer__all-link">
                All {(conditionsList.length ? conditionsList : specialties).length} Conditions &rarr;
              </Link>
            </li>
          </ul>
        </div>

        <div className="site-footer__col">
          <h4>NYC Clinics</h4>
          <ul>
            {locations.slice(0, 6).map((loc) => (
              <li key={loc.slug}>
                <Link to={`/locations/${loc.slug}`}>{loc.name}</Link>
              </li>
            ))}
            <li>
              <Link to="/locations" className="site-footer__all-link">
                All {locations.length} Locations &rarr;
              </Link>
            </li>
          </ul>
        </div>

        <div className="site-footer__col">
          <h4>Platform</h4>
          <ul>
            {companyLinks.map((item) => (
              <li key={item.url + item.label}>
                <Link to={item.url}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="container site-footer__bottom">
        <span>&copy; {new Date().getFullYear()} Chiropractor NYC. All rights reserved.</span>
        <div className="site-footer__legal">
          <Link to="/privacy">Privacy &amp; HIPAA</Link>
          <Link to="/terms">Terms of Care</Link>
        </div>
      </div>
    </footer>
  );
}
