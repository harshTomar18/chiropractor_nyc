import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Clock,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Train,
} from 'lucide-react';
import { LOCATIONS } from '../data/healthcareData';
import { useBookingModal } from '../context/BookingContext';
import { useSiteData } from '../context/SiteDataContext';
import { locationPath } from '../utils/locationUrl';
import './SubPages.css';

export default function LocationsPage() {
  const { openBooking } = useBookingModal();
  const siteData = useSiteData();
  const hero = siteData?.page?.slug === 'locations' ? siteData.page.sections?.[0] || {} : {};
  const list = siteData?.locations?.length ? siteData.locations : LOCATIONS;
  const [boroughFilter, setBoroughFilter] = useState('All');

  const filtered = useMemo(() => {
    if (boroughFilter === 'All') return list;
    if (boroughFilter === 'Manhattan') {
      return list.filter((l) => l.borough === 'Manhattan');
    }
    if (boroughFilter === 'Brooklyn & Queens') {
      return list.filter(
        (l) => l.borough === 'Brooklyn' || l.borough === 'Queens'
      );
    }
    return list.filter(
      (l) =>
        l.borough === 'Bronx' ||
        l.borough === 'Staten Island' ||
        l.borough === 'Westchester'
    );
  }, [boroughFilter, list]);

  return (
    <main id="main-content" className="subpage">
      <section className="subpage-hero surface-ivory">
        <div className="container subpage-hero-grid subpage-hero-grid--wide-visual">
          <div>
            <Link to="/" className="subpage-back">
              <ArrowLeft size={16} /> Back to Home
            </Link>
            <span className="eyebrow eyebrow--dark">{hero.eyebrow || 'Chiropractor NYC Directory'}</span>
            <h1 className="subpage-title">
              {hero.heading && hero.heading !== 'Eight Clinics Across'
                ? hero.heading
                : 'Chiropractors Across'}{' '}
              <span className="editorial-serif subpage-title-accent">
                {hero.headingAccent || 'New York.'}
              </span>
            </h1>
            <p className="subpage-lead">
              {hero.description && !hero.description.startsWith('Architectural Chiropractor NYC clinics')
                ? hero.description
                : 'Find licensed chiropractors in Manhattan, Brooklyn, Queens, the Bronx, Staten Island, Long Island, Rochester, and Jamaica Queens.'}
            </p>
            <div className="subpage-meta">
              <span>
                <MapPin size={16} /> 8 NY Coverage Regions
              </span>
              <span>
                <ShieldCheck size={16} /> Workers’ Comp · No-Fault · PPO
              </span>
            </div>
            <div className="subpage-actions">
              <Link to="/doctors" className="btn btn-dark">
                Find a Specialist <ArrowUpRight size={16} />
              </Link>
              <Link to="/assistant" className="btn btn-outline-dark">
                <Sparkles size={15} /> Find Nearest via AI
              </Link>
            </div>
          </div>

          <div className="subpage-hero-visual subpage-hero-visual--xl">
            <img
              src="/images/clinic-location-3d.jpg"
              alt="3D architectural NYC clinic pavilion with glowing beacon"
              className="subpage-hero-img-blend"
            />
          </div>
        </div>
      </section>

      <section className="subpage-body surface-sage">
        <div className="container">
          <div className="subpage-filter-bar" role="tablist" aria-label="Filter Clinics by Area">
            {['All', 'Manhattan', 'Brooklyn & Queens', 'Bronx, SI & Westchester'].map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={boroughFilter === tab}
                  className={`location-tab ${boroughFilter === tab ? 'is-active' : ''}`}
                  onClick={() => setBoroughFilter(tab)}
                >
                  {tab === 'All' ? `All Clinics (${LOCATIONS.length})` : tab}
                </button>
              )
            )}
          </div>

          <div className="pro-spec-grid">
            {filtered.map((loc) => (
              <article key={loc.slug} className="pro-spec-card">
                <div className="pro-spec-card__head">
                  <div className="pro-spec-card__title-group">
                    <div className="subpage-icon-box">
                      <MapPin size={18} aria-hidden="true" />
                    </div>
                    <div>
                      <span className="pro-spec-card__code">Chiropractor in  {loc.borough}</span>
                      <h2 className="pro-spec-card__name">{loc.name}</h2>
                    </div>
                  </div>
                </div>

                <p className="pro-spec-card__tagline">
                  Board-certified spine, orthopedic, and injury rehabilitation specialists serving {loc.name} and {loc.borough}.
                </p>

                <div className="pro-spec-card__tags">
                  {(loc.highlights || []).map((h) => (
                    <span key={h} className="pro-spec-card__tag">
                      {h}
                    </span>
                  ))}
                </div>

                <div className="pro-spec-card__footer">
                  <span className="pro-spec-card__duration">
                    <ShieldCheck size={14} aria-hidden="true" /> Same-Day Care
                  </span>
                  <div className="pro-spec-card__actions">
                    <Link
                      to={locationPath(loc.slug)}
                      className="btn btn-outline-dark pro-spec-card__btn"
                    >
                      Explore Area
                    </Link>
                    <Link
                      to={`/doctors?location=${loc.slug}`}
                      className="btn btn-dark pro-spec-card__btn"
                    >
                      Find Doctors <ArrowUpRight size={14} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
