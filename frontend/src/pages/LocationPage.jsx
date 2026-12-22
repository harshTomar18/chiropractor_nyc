import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Train,
} from 'lucide-react';
import { DOCTORS, LOCATIONS, SPECIALTIES } from '../data/healthcareData';
import { useBookingModal } from '../context/BookingContext';
import { useSiteData } from '../context/SiteDataContext';
import { usePageSEO } from '../hooks/usePageSEO';
import { locationPath, normalizeLocationSlug } from '../utils/locationUrl';
import { decodeHtmlEntities, extractAndAnchorHeadings } from '../utils/richHtmlHeadings';
import NotFoundPage from './NotFoundPage';
import './SubPages.css';

function DoctorThumb({ doc }) {
  const [failed, setFailed] = useState(false);
  if (doc.image && !failed) {
    return (
      <div className="pro-doc-card__monogram">
        <img
          src={doc.image}
          alt={doc.name}
          className="pro-doc-card__photo"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </div>
    );
  }
  return (
    <div className="pro-doc-card__monogram" aria-hidden="true">
      {doc.initials}
    </div>
  );
}

export default function LocationPage() {
  const { openBooking } = useBookingModal();
  const siteData = useSiteData();
  const { slug } = useParams();
  const allLocations = siteData?.locations?.length ? siteData.locations : LOCATIONS;
  const allDoctors = siteData?.doctors?.length ? siteData.doctors : DOCTORS;
  const normalizedSlug = normalizeLocationSlug(slug);
  const location = allLocations.find((l) => normalizeLocationSlug(l.slug) === normalizedSlug) || null;
  const [openFaq, setOpenFaq] = useState(0);

  usePageSEO({
    title: location
      ? location.seo?.metaTitle ||
        `Chiropractor in ${location.name}, NY | Chiropractor NYC`
      : '404 Page Not Found | Chiropractor NYC',
    description: location
      ? location.seo?.metaDescription ||
        `Find top-rated chiropractors in ${location.name} (${location.address}). Compare credentials, Google reviews, accepted insurance, and request an appointment.`
      : '',
    canonicalUrl: location?.seo?.canonicalUrl,
    canonicalPath: location ? locationPath(location.slug) : '',
    robotsIndex: location ? location.seo?.robotsIndex : false,
    robotsFollow: location ? location.seo?.robotsFollow : false,
    ogTitle: location?.seo?.ogTitle,
    ogDescription: location?.seo?.ogDescription,
    ogImage: location?.seo?.ogImage,
  });

  const aboutParsed = useMemo(
    () => extractAndAnchorHeadings(location?.aboutContent || '', 'loc-about'),
    [location?.aboutContent]
  );
  const seoParsed = useMemo(
    () => extractAndAnchorHeadings(location?.seoContent || '', 'loc-seo'),
    [location?.seoContent]
  );
  const contentHeadings = useMemo(
    () => [...aboutParsed.headings, ...seoParsed.headings],
    [aboutParsed.headings, seoParsed.headings]
  );

  if (!location) {
    return (
      <NotFoundPage
        title="Location Not Found"
        message="We couldn't find a clinic matching that location URL."
      />
    );
  }

  const matchTerms = [
    location.slug,
    location.name,
    location.borough,
    ...(Array.isArray(location.nearbyAreas) ? location.nearbyAreas : []),
  ]
    .filter(Boolean)
    .map((t) => String(t).toLowerCase().trim())
    .filter((t) => t.length >= 4);

  const exactDoctors = allDoctors.filter((d) => {
    if (d.locationSlug === location.slug) return true;
    const haystack = [d.location, d.borough, d.clinicInfo].filter(Boolean).join(' ').toLowerCase();
    if (!haystack) return false;
    return matchTerms.some((term) => haystack.includes(term));
  });
  const clinicDoctors = exactDoctors;

  const faqs = location.faqs?.length
    ? location.faqs
    : [
    {
      q: `Where is the ${location.name} clinic located and what is the nearest transit?`,
      a: `Our ${location.name} clinic is located at ${location.address}. Convenient transit access includes ${location.transit}.`,
    },
    {
      q: `Do chiropractors in ${location.name} accept Workers’ Compensation and No-Fault insurance?`,
      a: `Many independent clinics listed in ${location.name} accept NY Workers’ Compensation, motor vehicle No-Fault (PIP), Medicare, Medicaid, and major PPO plans. Check each chiropractor’s profile for accepted insurance.`,
    },
    {
      q: `How do I book an appointment with a chiropractor in ${location.name}?`,
      a: `Choose any listed chiropractor in ${location.name} (${location.hours}) to view their profile, read Google reviews, or submit an appointment request online.`,
    },
    {
      q: `What conditions do chiropractors in ${location.name} treat?`,
      a: `Listed chiropractors in ${location.name} evaluate back pain, neck pain, sciatica, herniated discs, migraines, sports injuries, and auto or workplace injuries.`,
    },
  ];

  return (
    <main id="main-content" className="subpage">
      <section className="subpage-hero surface-ivory">
        <div className="container subpage-hero-grid subpage-hero-grid--wide-visual">
          <div>
            <Link to="/locations" className="subpage-back">
              <ArrowLeft size={16} /> All NYC Locations
            </Link>
            <span className="eyebrow eyebrow--dark">
              {location.heroEyebrow || `${location.borough} · Chiropractor NYC`}
            </span>
            <h1 className="subpage-title">
              Chiropractor in{' '}
              <span className="editorial-serif subpage-title-accent">
                {location.name}
              </span>
            </h1>
            <p className="subpage-lead">
              {location.heroDescription ||
                `Find licensed chiropractors in ${location.name} (${location.address}) for back pain, neck pain, sciatica, herniated discs, sports injuries, and auto or work accident care.`}
            </p>
            <div className="subpage-meta">
              <span>
                <MapPin size={16} /> Serving {location.borough}
              </span>
              <span>
                <Clock size={16} /> Same-Day Evaluations
              </span>
              <span>
                <ShieldCheck size={16} /> Workers’ Comp · No-Fault · PPO
              </span>
            </div>
            <div className="subpage-actions">
              <Link to="/doctors" className="btn btn-dark">
                Find a Specialist <ArrowUpRight size={16} />
              </Link>
              <Link
                to={`/assistant?location=${location.slug}&q=${encodeURIComponent(`Tell me about specialists and care in ${location.name}`)}`}
                className="btn btn-outline-dark"
              >
                <Sparkles size={15} /> Ask AI Assistant
              </Link>
            </div>
          </div>

          {(location.heroImage || location.image) && (
            <div className="subpage-hero-visual subpage-hero-visual--xl">
              <img
                src={location.heroImage || location.image}
                alt={`${location.name} 3D visual`}
                className="subpage-hero-img-blend"
              />
            </div>
          )}
        </div>
      </section>

      <section className="subpage-body surface-sage">
        <div className="container subpage-two-col">
          <div className="subpage-dark-card">
            <span className="eyebrow eyebrow--dark">Care &amp; Capabilities</span>
            <h2 className="subpage-h2">Specialized Care in {location.name}</h2>
            <ul className="subpage-list">
              {(location.highlights || []).map((h) => (
                <li key={h}>
                  <CheckCircle2 size={17} /> {h}
                </li>
              ))}
            </ul>
            <p className="subpage-text" style={{ marginTop: '1.15rem' }}>
              <ShieldCheck size={15} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
              Workers’ Compensation, No-Fault (PIP), and major PPO plans accepted across our {location.borough} network.
            </p>
          </div>

          <div className="subpage-dark-card">
            <span className="eyebrow eyebrow--dark">{location.borough} Patient Access</span>
            <h2 className="subpage-h2">How We Help in {location.name}</h2>
            <div className="subpage-stack">
              <div className="subpage-mini-card">
                <strong>Same-Day &amp; Next-Day Evaluations</strong>
                <span>
                  <Clock size={13} /> {location.hours || 'Flexible weekday & weekend availability'}
                </span>
              </div>
              <div className="subpage-mini-card">
                <strong>Matched {location.borough} Specialists</strong>
                <span>
                  <Award size={13} /> Chiropractors, Orthopedists, Pain Management &amp; Physical Therapy
                </span>
              </div>
              <div className="subpage-mini-card">
                <strong>Insurance &amp; Injury Claims</strong>
                <span>
                  <ShieldCheck size={13} /> Pre-visit PPO verification, No-Fault &amp; Workers’ Comp support
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LOCAL BOROUGH SEO GUIDE WITH STICKY TOC */}
      <section className="subpage-body surface-ivory">
        <div className="container seo-layout">
          <aside className="seo-toc" aria-label="Clinic Guide">
            <div className="seo-toc__card">
              <span className="seo-toc__label">{location.name} Guide</span>
              <ul className="seo-toc__links">
                <li>
                  <a href="#loc-overview">
                    {decodeHtmlEntities(
                      location.aboutTitle || `Best Chiropractors & Spine Care in ${location.name}`
                    )}
                  </a>
                </li>
                {contentHeadings.map((h) => (
                  <li key={h.id} className={h.level >= 3 ? 'seo-toc__subitem' : ''}>
                    <a href={`#${h.id}`}>{h.text}</a>
                  </li>
                ))}
                <li><a href="#loc-specialties">Specialties Available</a></li>
                <li><a href="#loc-transit">Transit &amp; Scheduling</a></li>
                <li><a href="#loc-faqs">Clinic FAQs</a></li>
              </ul>
            </div>

            <div className="seo-toc__cta">
              <h3>Visit {location.name}</h3>
              <p>{location.address}</p>
              <Link to="/doctors" className="btn btn-primary">
                Find Specialists <ArrowUpRight size={15} />
              </Link>
            </div>
          </aside>

          <div className="seo-article">
            <article
              id="loc-overview"
              className="seo-block loc-overview-card"
            >
              <div className="loc-overview-header">
                <span className="loc-overview-eyebrow">
                  {location.aboutEyebrow || `${location.name} Care Guide`}
                </span>
                <h2>
                  {decodeHtmlEntities(
                    location.aboutTitle || `Best Chiropractors & Spine Care in ${location.name}`
                  )}
                </h2>
              </div>

              <div className="loc-overview-body">
                {(location.aboutImage || location.overviewImage) && (
                  <div className="loc-overview-visual">
                    <div className="loc-overview-visual__frame">
                      <img
                        src={location.aboutImage || location.overviewImage}
                        alt={`${location.name} clinical care visual`}
                        className="loc-overview-visual__img"
                        loading="lazy"
                      />
                    </div>
                  </div>
                )}

                <div className="seo-rich-html loc-overview-rich">
                  {aboutParsed.html ? (
                    <div
                      dangerouslySetInnerHTML={{ __html: aboutParsed.html }}
                    />
                  ) : (
                    <>
                      <p>
                        Covering <strong>{location.borough}</strong> ({location.address}), this
                        directory connects local residents, commuters, and injured workers with
                        licensed chiropractors in {location.name}.
                      </p>
                      <p>
                        Whether you are recovering from a slip-and-fall, auto collision, herniated
                        disc, sciatica, or chronic desk posture, listed chiropractors in {location.name}{' '}
                        provide thorough evaluations and non-surgical care options.
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div className="loc-overview-footer">
                <div className="loc-overview-badges">
                  <span>Independent Clinics</span>
                  <span>No-Fault &amp; Workers&apos; Comp</span>
                  <span>Direct Appointment Requests</span>
                </div>
                <Link
                  to={`/doctors?location=${encodeURIComponent(location.slug)}`}
                  className="btn btn-primary btn-sm"
                >
                  Browse {location.name} Chiropractors <ArrowUpRight size={14} />
                </Link>
              </div>
            </article>

            {seoParsed.html && (
              <article className="seo-block seo-rich-html">
                <div dangerouslySetInnerHTML={{ __html: seoParsed.html }} />
              </article>
            )}

            <article id="loc-specialties" className="seo-block">
              <h2>Chiropractic &amp; Injury Specialties in {location.name}</h2>
              <p>
                Find a chiropractor in {location.name} across spine, orthopedic, pain
                management, physical therapy, and auto or workplace injury specialties:
              </p>
              <div className="seo-symptoms-grid">
                {SPECIALTIES.slice(0, 6).map((spec) => (
                  <Link
                    key={spec.slug}
                    to={`/services/${spec.slug}`}
                    className="seo-symptom-item"
                  >
                    <strong>{spec.name}</strong>
                    <span>{spec.tagline}</span>
                  </Link>
                ))}
              </div>
            </article>

            <article
              id="loc-transit"
              className={`seo-block ${location.transitImage ? 'seo-block--split-rev' : ''}`}
            >
              {location.transitImage && (
                <div className="seo-3d-pedestal">
                  <img
                    src={location.transitImage}
                    alt={`${location.name} clinic access 3D visual`}
                    className="seo-3d-pedestal__img"
                    loading="lazy"
                  />
                </div>
              )}
              <div>
                <h2>Neighborhoods, Transit &amp; Hours in {location.name}</h2>
                {Array.isArray(location.nearbyAreas) && location.nearbyAreas.length > 0 && (
                  <p>
                    <strong>Neighborhoods covered:</strong> {location.nearbyAreas.join(', ')}.
                  </p>
                )}
                <p>
                  <strong>Transit access:</strong> {location.transit}.{' '}
                  <strong>Typical clinic hours:</strong> {location.hours}.
                </p>
                <p>
                  Many independent chiropractors in {location.name} accept NY Workers’
                  Compensation, motor vehicle No-Fault (PIP), Medicare, Medicaid, and major
                  PPO insurance plans.
                </p>
              </div>
            </article>

            <article id="loc-faqs" className="seo-block">
              <h2>Chiropractor in {location.name} — Frequently Asked Questions</h2>
              <div className="seo-faq-list">
                {faqs.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q} className="seo-faq-item">
                      <button
                        type="button"
                        className="seo-faq-btn"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          size={18}
                          style={{
                            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform 180ms ease',
                          }}
                        />
                      </button>
                      {isOpen && <div className="seo-faq-answer">{item.a}</div>}
                    </div>
                  );
                })}
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="subpage-body surface-sage">
        <div className="container">
          <div className="subpage-section-head">
            <div>
              <span className="eyebrow eyebrow--dark">Chiropractor NYC Directory</span>
              <h2 className="subpage-h2" style={{ marginBottom: 0 }}>
                {location.providersHeading || `Chiropractors in ${location.name}`}
              </h2>
            </div>
            <Link to={`/doctors?location=${encodeURIComponent(location.borough || location.name)}`} className="btn btn-outline-dark">
              View All Doctors <ArrowUpRight size={15} />
            </Link>
          </div>

          {clinicDoctors.length === 0 ? (
            <div className="pro-doc-empty" style={{ marginTop: '1.5rem' }}>
              No chiropractors are listed under {location.name} yet.{' '}
              <Link to="/doctors" style={{ fontWeight: 600, textDecoration: 'underline' }}>
                Browse all listed chiropractors
              </Link>
              .
            </div>
          ) : (
            <div className="pro-doctors-grid" style={{ marginTop: '1.5rem' }}>
            {clinicDoctors.slice(0, 9).map((doc) => (
              <article key={doc.id} className="pro-doc-card">
                <div className="pro-doc-card__top-bar">
                  <span className="subpage-tag">{doc.specialty}</span>
                  <span className="pro-doc-card__status">
                    <ShieldCheck size={13} /> Accepting Patients
                  </span>
                </div>
                <div className="pro-doc-card__identity">
                  <DoctorThumb doc={doc} />
                  <div>
                    <h3 className="pro-doc-card__name">{doc.name}</h3>
                    <p className="pro-doc-card__role">{doc.role}</p>
                  </div>
                </div>
                <p className="pro-doc-card__bio">{doc.bio}</p>
                {doc.credentials?.trim() && (
                  <div className="pro-doc-card__creds">
                    <span>
                      <Award size={14} /> {doc.credentials}
                    </span>
                  </div>
                )}
                <div className="pro-doc-card__meta">
                  <span>
                    <MapPin size={14} /> {location.name}
                  </span>
                </div>
                <div className="pro-doc-card__actions">
                  <Link
                    to={`/doctors/${doc.id}`}
                    className="btn btn-outline-dark pro-doc-card__btn"
                  >
                    View Profile
                  </Link>
                  <button
                    type="button"
                    className="btn btn-dark pro-doc-card__btn"
                    onClick={() =>
                      openBooking({
                        doctor: doc.id,
                        location: location.slug,
                        specialty: doc.specialtySlug,
                      })
                    }
                  >
                    Book Visit <ArrowUpRight size={14} />
                  </button>
                </div>
              </article>
            ))}
          </div>
          )}

          {clinicDoctors.length > 9 && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.75rem' }}>
              <Link to={`/doctors?location=${encodeURIComponent(location.borough || location.name)}`} className="btn btn-dark">
                View All {clinicDoctors.length} Doctors <ArrowUpRight size={15} />
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="subpage-body surface-ivory">
        <div className="container">
          <span className="eyebrow eyebrow--dark">Other NYC Metro Clinics</span>
          <div className="subpage-filter-bar" style={{ marginTop: '0.85rem', marginBottom: 0 }}>
            {LOCATIONS.map((l) => (
              <Link
                key={l.slug}
                to={locationPath(l.slug)}
                className={`location-tab ${l.slug === location.slug ? 'is-active' : ''}`}
              >
                {l.name}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
