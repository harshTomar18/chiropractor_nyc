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
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { DOCTORS, LOCATIONS, SPECIALTIES } from '../data/healthcareData';
import { locationPath } from '../utils/locationUrl';
import { useBookingModal } from '../context/BookingContext';
import { useSiteData } from '../context/SiteDataContext';
import { usePageSEO } from '../hooks/usePageSEO';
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

const SPINE_SLUGS = new Set(['chiropractor', 'pain-management', 'neurologist']);

export default function ServicePage() {
  const { openBooking } = useBookingModal();
  const siteData = useSiteData();
  const { slug } = useParams();
  const allSpecs = siteData?.specialties?.length ? siteData.specialties : SPECIALTIES;
  const allDocs = siteData?.doctors?.length ? siteData.doctors : DOCTORS;
  const service = allSpecs.find((s) => s.slug === slug) || null;
  const [openFaq, setOpenFaq] = useState(0);

  usePageSEO({
    title: service ? service.seo?.metaTitle || `${service.name} in NYC | Chiropractor NYC` : '404 Page Not Found | Chiropractor NYC',
    description: service
      ? service.seo?.metaDescription ||
        `${service.description} Same-day appointments across Manhattan, Brooklyn, Queens, Bronx, Staten Island, and Westchester.`
      : '',
    canonicalUrl: service?.seo?.canonicalUrl,
    canonicalPath: service ? `/services/${service.slug}` : '',
    robotsIndex: service ? service.seo?.robotsIndex : false,
    robotsFollow: service ? service.seo?.robotsFollow : false,
    ogTitle: service?.seo?.ogTitle,
    ogDescription: service?.seo?.ogDescription,
    ogImage: service?.seo?.ogImage,
  });

  const aboutParsed = useMemo(
    () => extractAndAnchorHeadings(service?.aboutContent || '', 'spec-about'),
    [service?.aboutContent]
  );
  const evalParsed = useMemo(
    () => extractAndAnchorHeadings(service?.evaluationContent || '', 'spec-eval'),
    [service?.evaluationContent]
  );
  const insParsed = useMemo(
    () => extractAndAnchorHeadings(service?.insuranceContent || '', 'spec-ins'),
    [service?.insuranceContent]
  );
  const contentHeadings = useMemo(
    () => [...aboutParsed.headings, ...evalParsed.headings, ...insParsed.headings],
    [aboutParsed.headings, evalParsed.headings, insParsed.headings]
  );

  if (!service) {
    return (
      <NotFoundPage
        title="Specialty Not Found"
        message="We couldn't find a specialty or service matching that URL."
      />
    );
  }

  const specTerm = String(service.name || '').toLowerCase().trim();
  const specSlugLower = String(service.slug || '').toLowerCase().trim();
  const exactMatches = allDocs.filter((d) => d.specialtySlug === service.slug);
  const keywordMatches = allDocs.filter((d) => {
    if (d.specialtySlug === service.slug) return false;
    const hay = [
      d.specialty,
      ...(Array.isArray(d.services) ? d.services : []),
      ...(Array.isArray(d.conditionsTreated) ? d.conditionsTreated : []),
      ...(Array.isArray(d.procedures) ? d.procedures : []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return (specTerm && hay.includes(specTerm)) || (specSlugLower && hay.includes(specSlugLower.replace(/-/g, ' ')));
  });
  const matchingDoctors = [...exactMatches, ...keywordMatches];

  const heroImage = service.image || '/images/about-spine-3d.jpg';
  const cleanDuration = String(service.duration || 'Initial consultation').replace(/30[–-]45\s*min\s*|45[\s-]*min(?:ute)?s?\s*/gi, 'Initial ');

  const faqs = service.faqs?.length
    ? service.faqs
    : [
    {
      q: `When should I see a ${service.name} specialist in New York City?`,
      a: `You should schedule an evaluation if you experience persistent pain lasting more than a few days, restricted joint or spinal mobility, radiating numbness or tingling, or discomfort following a workplace incident or motor vehicle accident.`,
    },
    {
      q: `Are Workers’ Compensation and No-Fault (PIP) accepted for ${service.name}?`,
      a: `Many independent clinics listed in our directory coordinate directly with Workers’ Compensation carriers, No-Fault auto insurers, and major PPO plans, providing state-compliant clinical documentation.`,
    },
    {
      q: `What happens during my first ${service.name} appointment?`,
      a: `Your initial ${service.duration} includes a detailed injury history, orthopedic and neurological examination, movement screening, and a clear, personalized non-surgical treatment roadmap.`,
    },
    {
      q: `How quickly can I book a ${service.name} visit near me?`,
      a: `Many listed specialists offer same-day and next-day appointments across Manhattan, Brooklyn, Queens, Bronx, Staten Island, and Long Island.`,
    },
  ];

  return (
    <main id="main-content" className="subpage">
      <section className="subpage-hero surface-ivory">
        <div className="container subpage-hero-grid">
          <div>
            <Link to="/specialties" className="subpage-back">
              <ArrowLeft size={16} /> All Specialties
            </Link>
            <span className="eyebrow eyebrow--dark">
              {service.heroEyebrow || `Specialty ${service.code} · ${service.category || 'Specialty Care'}`}
            </span>
            <h1 className="subpage-title">
              {service.heroHeading || service.name}{' '}
              <span className="editorial-serif subpage-title-accent">
                {service.heroAccent || 'in New York City'}
              </span>
            </h1>
            <p className="subpage-lead">{service.description}</p>
            {/* <div className="subpage-meta">
              <span>
                <Clock size={16} /> {cleanDuration}
              </span>
              <span>
                <ShieldCheck size={16} /> {service.trustText || 'Workers’ Comp · No-Fault · PPO'}
              </span>
            </div> */}
            <div className="subpage-actions">
              <Link to="/doctors" className="btn btn-dark">
                Find a Specialist <ArrowUpRight size={16} />
              </Link>
              <Link
                to={`/assistant?q=${encodeURIComponent(`Tell me about ${service.name} evaluation and treatment`)}`}
                className="btn btn-outline-dark"
              >
                <Sparkles size={15} /> Ask AI Specialist
              </Link>
            </div>
          </div>

          <div className="subpage-hero-visual">
            <img
              src={heroImage}
              alt={`${service.name} 3D anatomical visualization`}
              className="subpage-hero-img-blend"
            />
          </div>
        </div>
      </section>

      <section className="subpage-body surface-sage">
        <div className="container subpage-two-col">
          <div className="subpage-dark-card">
            <span className="eyebrow eyebrow--dark">Conditions Treated</span>
            <h2 className="subpage-h2">Targeted Clinical Indications</h2>
            <ul className="subpage-list">
              {(service.conditions || []).map((c) => (
                <li key={c}>
                  <CheckCircle2 size={17} /> {c}
                </li>
              ))}
            </ul>
          </div>

          <div className="subpage-dark-card">
            <span className="eyebrow eyebrow--dark">Care Overview</span>
            <h2 className="subpage-h2">How Listed Specialists Treat {service.name}</h2>
            <ol className="subpage-protocol">
              {(service.protocols || []).map((p, idx) => (
                <li key={p}>
                  <span>0{idx + 1}</span>
                  <strong>{p}</strong>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* LONG-FORM SEO CLINICAL GUIDE WITH STICKY TOC */}
      <section className="subpage-body surface-ivory">
        <div className="container seo-layout">
          <aside className="seo-toc" aria-label="On This Page">
            <div className="seo-toc__card">
              <span className="seo-toc__label">Clinical Guide</span>
              <ul className="seo-toc__links">
                <li>
                  <a href="#seo-overview">
                    {decodeHtmlEntities(
                      service.aboutTitle || `Comprehensive ${service.name} in New York City`
                    )}
                  </a>
                </li>
                {contentHeadings.map((h) => (
                  <li key={h.id} className={h.level >= 3 ? 'seo-toc__subitem' : ''}>
                    <a href={`#${h.id}`}>{h.text}</a>
                  </li>
                ))}
                <li><a href="#seo-symptoms">Common Symptoms &amp; Causes</a></li>
                <li><a href="#seo-evaluation">What to Expect at Your Visit</a></li>
                <li><a href="#seo-insurance">Insurance &amp; Workers’ Comp</a></li>
                <li><a href="#seo-faqs">Frequently Asked Questions</a></li>
              </ul>
            </div>

            <div className="seo-toc__cta">
              <h3>{service.ctaHeading || `Need ${service.name} Near You?`}</h3>
              <p>
                {service.ctaDescription || 'Same-day & next-day evaluations across 8 NYC Metro clinics.'}
              </p>
              <Link to="/doctors" className="btn btn-primary">
                Find Specialists <ArrowUpRight size={15} />
              </Link>
            </div>
          </aside>

          <div className="seo-article">
            <article id="seo-overview" className="seo-block loc-overview-card">
              <div className="loc-overview-header">
                <span className="loc-overview-eyebrow">
                  {service.category || 'Clinical Specialty'}
                </span>
                <h2>
                  {decodeHtmlEntities(
                    service.aboutTitle || `Comprehensive ${service.name} in New York City`
                  )}
                </h2>
              </div>
              <div className="loc-overview-body">
                <div className="seo-rich-html loc-overview-rich">
                  {aboutParsed.html ? (
                    <div dangerouslySetInnerHTML={{ __html: aboutParsed.html }} />
                  ) : (
                    <>
                      <p>
                        Whether your discomfort began after a workplace lifting incident, a motor
                        vehicle collision, repetitive desk posture, or athletic training,{' '}
                        <strong>{service.name}</strong> listings in NYC focus on identifying
                        the exact mechanical, neurological, or soft-tissue root cause rather than
                        temporarily masking pain.
                      </p>
                      <p>
                        Compare independent clinics across{' '}
                        <strong>
                          Midtown Manhattan, Tribeca, Upper East Side, Williamsburg, Queens,
                          Bronx, Staten Island, and Westchester
                        </strong>{' '}
                        for diagnostic imaging referrals, spinal decompression, and rehabilitation.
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
                  to={`/doctors?specialty=${encodeURIComponent(service.slug)}`}
                  className="btn btn-primary btn-sm"
                >
                  Browse {service.name} Specialists <ArrowUpRight size={14} />
                </Link>
              </div>
            </article>

            <article id="seo-symptoms" className="seo-block">
              <h2>{service.symptomsHeading || 'Common Symptoms & Causes We Evaluate'}</h2>
              <p>
                {service.symptomsIntro ||
                  'Early clinical evaluation prevents acute inflammation from progressing into chronic compensation patterns. Common presentations include:'}
              </p>
              <div className="seo-symptoms-grid">
                {(service.conditions || []).map((cond, idx) => (
                  <div key={cond} className="seo-symptom-item">
                    <strong>{cond}</strong>
                    <span>
                      {service.conditionDescriptions?.[idx] ||
                        'Targeted orthopedic testing, kinetic-chain screening, and personalized non-surgical care.'}
                    </span>
                  </div>
                ))}
              </div>
            </article>

            <article id="seo-evaluation" className="seo-block seo-rich-html">
              <h2>{service.evaluationHeading || `What to Expect During Your First ${service.name} Visit`}</h2>
              {evalParsed.html ? (
                <div dangerouslySetInnerHTML={{ __html: evalParsed.html }} />
              ) : (
                <>
                  <p>
                    Every new patient begins with an unhurried led by a
                    board-certified specialist. We review your injury timeline, perform range-of-motion
                    and neurological checks, and outline clear recovery milestones.
                  </p>
                  <p>
                    When diagnostic imaging such as MRI or digital X-rays are indicated, our
                    integrated <Link to="/services/imaging-centre" style={{ color: 'var(--accent-deep)', fontWeight: 600 }}>Imaging Centre</Link>{' '}
                    coordinates fast turnaround directly with your treating doctor.
                  </p>
                </>
              )}
            </article>

            <article id="seo-insurance" className="seo-block seo-rich-html">
              <h2>{service.insuranceHeading || 'Workers’ Compensation, No-Fault (PIP) & Insurance Coverage'}</h2>
              {insParsed.html ? (
                <div dangerouslySetInnerHTML={{ __html: insParsed.html }} />
              ) : (
                <p>
                  We handle pre-visit benefit verification for{' '}
                  <strong>New York Workers’ Compensation</strong>,{' '}
                  <strong>No-Fault Auto Injury (PIP)</strong>, major PPO plans, and HSA/FSA
                  accounts. Our administrative team prepares state-compliant clinical notes
                  and coordinates directly with carriers so you can focus on recovery.
                </p>
              )}
            </article>

            <article id="seo-faqs" className="seo-block">
              <h2>{service.name} — Frequently Asked Questions</h2>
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
              <span className="eyebrow eyebrow--dark">Specialists</span>
              <h2 className="subpage-h2" style={{ marginBottom: 0 }}>
                {service.name} Doctors in NYC
              </h2>
            </div>
            <Link to={`/doctors?specialty=${encodeURIComponent(service.slug)}`} className="btn btn-outline-dark">
              View All Doctors <ArrowUpRight size={15} />
            </Link>
          </div>

          {matchingDoctors.length === 0 ? (
            <div className="pro-doc-empty" style={{ marginTop: '1.5rem' }}>
              No specialists are listed under {service.name} yet.{' '}
              <Link to="/doctors" style={{ fontWeight: 600, textDecoration: 'underline' }}>
                Browse all listed doctors
              </Link>
              .
            </div>
          ) : (
            <div className="pro-doctors-grid" style={{ marginTop: '1.5rem' }}>
            {matchingDoctors.slice(0, 9).map((doc) => (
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
                    <MapPin size={14} /> {doc.location}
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
                        location: doc.locationSlug,
                        specialty: service.slug,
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

          {matchingDoctors.length > 9 && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.75rem' }}>
              <Link to={`/doctors?specialty=${encodeURIComponent(service.slug)}`} className="btn btn-dark">
                View All {matchingDoctors.length} Doctors <ArrowUpRight size={15} />
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="subpage-body surface-ivory">
        <div className="container">
          <span className="eyebrow eyebrow--dark">Explore All Specialties &amp; Clinics</span>
          <div className="subpage-filter-bar" style={{ marginTop: '0.85rem', marginBottom: '1rem' }}>
            {SPECIALTIES.map((s) => (
              <Link
                key={s.slug}
                to={`/services/${s.slug}`}
                className={`location-tab ${s.slug === service.slug ? 'is-active' : ''}`}
              >
                {s.name}
              </Link>
            ))}
          </div>
          <div className="subpage-filter-bar" style={{ marginBottom: 0 }}>
            {LOCATIONS.map((l) => (
              <Link key={l.slug} to={locationPath(l.slug)} className="location-tab">
                {l.name}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
