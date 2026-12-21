import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  CheckCircle2,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  Stethoscope,
} from 'lucide-react';
import { DOCTORS, LOCATIONS, NETWORK_STATS } from '../data/healthcareData';
import { useBookingModal } from '../context/BookingContext';
import { useSiteData } from '../context/SiteDataContext';
import GoogleGIcon from '../components/common/GoogleGIcon';
import './SubPages.css';

const PILLARS = [
  {
    image: '/images/pillar-root-cause.jpg',
    title: 'Root-Cause Focus',
    desc: 'Connect with chiropractors who pair orthopedic and neurological evaluations with kinetic-chain movement analysis rather than cookie-cutter visits.',
  },
  {
    image: '/images/pillar-independent-providers.jpg',
    title: 'Independent Providers',
    desc: 'Listed chiropractors, orthopedic specialists, pain physicians, and physical therapists operate independent clinics across New York.',
  },
  {
    image: '/images/pillar-compare-profiles.jpg',
    title: 'Compare Clinic Profiles',
    desc: 'Discover chiropractic clinics across New York, explore their services, get to know their practitioners, and compare clinic profiles to find the right fit for your needs.',
  },
];

const STANDARDS = [
  'Verified provider credentials, specialties & clinic hours',
  'Directory coverage across NYC boroughs, Long Island & Rochester',
  'Filter by Workers’ Compensation, No-Fault/PIP & PPO insurance',
  'Direct appointment request & phone inquiry connections',
];

export default function AboutPage() {
  const navigate = useNavigate();
  const { openBooking, openCallBooking } = useBookingModal();
  const siteData = useSiteData();
  const hero = siteData?.page?.slug === 'about-us' ? siteData.page.sections?.[0] || {} : {};
  const featuredDoctors = (siteData?.doctors?.length ? siteData.doctors : DOCTORS).slice(0, 3);

  return (
    <main id="main-content" className="subpage">
      {/* HERO WITH 3D VISUAL */}
      <section className="subpage-hero surface-ivory">
        <div className="container subpage-hero-grid">
          <div>
            <Link to="/" className="subpage-back">
              <ArrowLeft size={16} /> Back to Home
            </Link>
            <span className="eyebrow eyebrow--dark">{hero.eyebrow || 'About Chiropractor NYC'}</span>
            <h1 className="subpage-title">
              {hero.heading && hero.heading !== 'Precision Spine & Injury Care,'
                ? hero.heading
                : 'Chiropractor NYC Directory,'}{' '}
              <span className="editorial-serif subpage-title-accent">
                {hero.headingAccent || 'Built for New York.'}
              </span>
            </h1>
            <p className="subpage-lead">
              {hero.description && !hero.description.startsWith('We connect New Yorkers and injured workers')
                ? hero.description
                : 'Discover chiropractic care across New York. Explore clinics and find the right fit for your healthcare needs.'}
            </p>
            <div className="subpage-actions">
              <Link to="/doctors" className="btn btn-dark">
                Browse Listed Doctors <ArrowUpRight size={16} />
              </Link>
            </div>
            <div className="subpage-trust-bar">
              <div>
                <strong>Verified</strong>
                <span>Independent Providers</span>
              </div>
              <div>
                <strong>{LOCATIONS.length} Regions</strong>
                <span>NYC &amp; NY Coverage</span>
              </div>
              <div>
                <strong>Direct</strong>
                <span>Appointment Inquiries</span>
              </div>
            </div>
          </div>

          <div className="subpage-hero-visual">
            <img
              src="/images/about-spine-3d.jpg"
              alt="3D frosted-glass and titanium spinal column with emerald-teal nerve pathways"
              className="subpage-hero-img-blend"
            />
          </div>
        </div>
      </section>

      {/* CLINICAL PHILOSOPHY & 3D DIAGNOSTIC SHOWCASE */}
      <section className="subpage-body surface-sage">
        <div className="container subpage-two-col subpage-align-center">
          <div className="subpage-showcase-frame">
            <img
              src="/hero%20section%20image.jpg"
              alt="Clinical 3D spine evaluation at Chiropractor NYC"
              className="subpage-showcase-img"
            />
          </div>

          <div>
            <span className="eyebrow eyebrow--dark">Directory Standard</span>
            <h2 className="subpage-h2">
              Find the Right Chiropractor Without the Guesswork.
            </h2>
            <p className="subpage-text">
              Chiropractor NYC is an independent healthcare directory—not a medical clinic.
              We help patients compare licensed chiropractors, read verified Google reviews,
              check accepted insurance plans, and submit appointment requests directly to
              independent clinics.
            </p>
            <ul className="subpage-list" style={{ marginTop: '1.35rem' }}>
              {STANDARDS.map((item) => (
                <li key={item}>
                  <CheckCircle2 size={17} /> {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 3 CORE PILLARS */}
      <section className="subpage-body surface-ivory">
        <div className="container">
          <span className="eyebrow eyebrow--dark">How We Practice</span>
          <h2 className="subpage-h2">Three Pillars of Connected Care</h2>
          <div className="subpage-grid-3">
            {PILLARS.map((p) => (
              <article key={p.title} className="subpage-dark-card">
                <div className="subpage-pillar-media">
                  <img src={p.image} alt={p.title} loading="lazy" />
                </div>
                <h3 className="subpage-card-title">{p.title}</h3>
                <p className="subpage-dark-card__bio">{p.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* LEADERSHIP & SPECIALISTS PREVIEW */}
      <section className="subpage-body surface-sage">
        <div className="container">
          <div className="subpage-section-head">
            <div>
              <span className="eyebrow eyebrow--dark">Clinical Leadership</span>
              <h2 className="subpage-h2" style={{ marginBottom: 0 }}>
                Board-Certified NYC Specialists
              </h2>
            </div>
            <Link to="/doctors" className="btn btn-outline-dark">
              View All {DOCTORS.length} Specialists <ArrowUpRight size={15} />
            </Link>
          </div>

          <div className="subpage-grid-3" style={{ marginTop: '1.75rem' }}>
            {featuredDoctors.map((doc) => (
              <article
                key={doc.id}
                className="pro-doc-card"
                style={{ cursor: 'pointer' }}
                onClick={() => navigate(`/doctors/${doc.id}`)}
              >
                <div className="pro-doc-card__top-bar">
                  <span className="subpage-tag">{doc.specialty}</span>
                  <span className="pro-doc-card__status">
                    <ShieldCheck size={13} aria-hidden="true" /> Accepting Patients
                  </span>
                </div>

                <div className="pro-doc-card__identity">
                  <div className="pro-doc-card__monogram">
                    {doc.image ? (
                      <img src={doc.image} alt={doc.name} loading="lazy" />
                    ) : (
                      <span>{doc.initials || doc.name?.slice(0, 2)}</span>
                    )}
                  </div>
                  <div>
                    <h3 className="pro-doc-card__name">{doc.name}</h3>
                    <p className="pro-doc-card__role">{doc.role}</p>
                  </div>
                </div>

                <p className="pro-doc-card__bio">{doc.bio}</p>

                <div className="pro-doc-card__meta">
                  <span>
                    <MapPin size={14} aria-hidden="true" /> {doc.location}
                  </span>
                  {(doc.googleRating || doc.rating) && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <GoogleGIcon size={13} />
                      <Star size={14} fill="#d9a05b" color="#d9a05b" aria-hidden="true" />{' '}
                      {doc.googleRating || doc.rating}
                      {doc.googleReviewCount ? ` (${doc.googleReviewCount})` : ''}
                    </span>
                  )}
                </div>

                <div className="pro-doc-card__actions">
                  <button
                    type="button"
                    className="btn btn-outline-dark pro-doc-card__btn"
                    title={`Call ${doc.name}`}
                    aria-label={`Call ${doc.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      openCallBooking(doc);
                    }}
                  >
                    <Phone size={14} /> Call Doctor
                  </button>
                  <button
                    type="button"
                    className="btn btn-dark pro-doc-card__btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      openBooking({
                        doctor: doc.id,
                        location: doc.locationSlug,
                        specialty: doc.specialtySlug,
                      });
                    }}
                  >
                    Book Visit <ArrowUpRight size={14} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* NETWORK STATS */}
      <section className="subpage-body surface-dark">
        <div className="container">
          <span className="eyebrow">Clinical Footprint</span>
          <h2 className="subpage-h2 subpage-h2--light">
            Serving {LOCATIONS.length} Clinics Across New York
          </h2>
          <div className="subpage-stats-row">
            {NETWORK_STATS.map((s) => (
              <div key={s.label} className="subpage-stat-box">
                <strong>{s.value}</strong>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
