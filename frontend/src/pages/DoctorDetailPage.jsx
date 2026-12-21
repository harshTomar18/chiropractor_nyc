import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Globe,
  GraduationCap,
  HelpCircle,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  X,
} from 'lucide-react';
import ClinicGoogleMap from '../components/common/ClinicGoogleMap';
import { useBookingModal } from '../context/BookingContext';
import { useSiteData } from '../context/SiteDataContext';
import { usePageSEO } from '../hooks/usePageSEO';
import './DoctorDetailPage.css';
import GoogleGIcon from '../components/common/GoogleGIcon';
import { locationPath } from '../utils/locationUrl';

function PortraitFrame({ doc }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="doc-detail-portrait">
      {doc.image && !failed ? (
        <img
          src={doc.image}
          alt={doc.name || ''}
          className="doc-detail-portrait__img"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="doc-detail-portrait__fallback" aria-hidden="true">
          {doc.initials || (doc.name ? doc.name.slice(0, 2).toUpperCase() : '')}
        </div>
      )}
      
    </div>
  );
}

function ReviewAvatar({ src, author }) {
  const [failed, setFailed] = useState(false);
  const initials = (author || 'P')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={author || 'Patient'}
        className="doc-review-item__avatar"
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span className="doc-review-item__avatar-fallback" aria-hidden="true">
      {initials || 'P'}
    </span>
  );
}

function GoogleStarRow({ rating = 5, size = 16 }) {
  const filledCount = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
  return (
    <span className="google-stars-row" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          fill={n <= filledCount ? '#FBBC04' : '#E2E8F0'}
          color={n <= filledCount ? '#FBBC04' : '#CBD5E1'}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export default function DoctorDetailPage() {
  const { id } = useParams();
  const { openBooking, openCallBooking } = useBookingModal();
  const siteData = useSiteData();
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [expandedReviews, setExpandedReviews] = useState({});
  const [listModal, setListModal] = useState(null);

  const allDoctors = siteData?.doctors || [];
  const allLocations = siteData?.locations || [];
  const allSpecialties = siteData?.specialties || [];
  const allFaqs = siteData?.faqs || [];
  const allBlogs = siteData?.blogs || [];
  const settings = siteData?.settings || {};

  const doctor = useMemo(() => {
    if (!id) return null;
    let decoded = id;
    try {
      decoded = decodeURIComponent(id);
    } catch {
      decoded = id;
    }
    const slugifyKey = (val = '') =>
      String(val || '')
        .toLowerCase()
        .trim()
        .replace(/^dr\.?\s+/i, '')
        .replace(/^dr-/, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    const targetKey = slugifyKey(decoded);
    return (
      allDoctors.find((d) => d.id === id || d.id === decoded) ||
      allDoctors.find((d) => slugifyKey(d.id) === targetKey || slugifyKey(d.name) === targetKey) ||
      null
    );
  }, [id, allDoctors]);

  const matchedLocation = useMemo(
    () =>
      doctor && doctor.locationSlug
        ? allLocations.find((l) => l.slug === doctor.locationSlug) || null
        : null,
    [doctor, allLocations]
  );

  const matchedSpecialty = useMemo(
    () =>
      doctor && doctor.specialtySlug
        ? allSpecialties.find((s) => s.slug === doctor.specialtySlug) || null
        : null,
    [doctor, allSpecialties]
  );

  const relevantFaqs = useMemo(() => {
    if (!doctor) return [];
    const docFaqs = Array.isArray(doctor.faqs)
      ? doctor.faqs.filter((f) => f && f.question && f.answer)
      : [];
    if (docFaqs.length > 0) return docFaqs;

    const autoFaqs = [];
    const docName = doctor.name || 'this doctor';
    const docLoc = doctor.clinicInfo || [doctor.location, doctor.borough].filter(Boolean).join(', ');
    const docConds = Array.isArray(doctor.conditionsTreated) ? doctor.conditionsTreated.filter(Boolean) : [];
    const docProcs = Array.isArray(doctor.procedures) && doctor.procedures.length
      ? doctor.procedures.filter(Boolean)
      : Array.isArray(doctor.services)
      ? doctor.services.filter(Boolean)
      : [];
    const docIns = Array.isArray(doctor.acceptedInsurance) ? doctor.acceptedInsurance.filter(Boolean) : [];
    const docLangs = Array.isArray(doctor.languages) ? doctor.languages.filter(Boolean) : [];

    if (docLoc || doctor.workingHours) {
      autoFaqs.push({
        question: `Where does ${docName} practice and what are the clinic hours?`,
        answer: [
          docLoc ? `${docName} is located at ${docLoc}.` : '',
          doctor.workingHours ? `Listed clinic hours are ${doctor.workingHours}.` : '',
        ]
          .filter(Boolean)
          .join(' '),
      });
    }

    if (docConds.length || docProcs.length) {
      autoFaqs.push({
        question: `What conditions and services does ${docName} focus on?`,
        answer: [
          docConds.length
            ? `${docName} evaluates and treats conditions such as ${docConds.slice(0, 6).join(', ')}.`
            : '',
          docProcs.length
            ? `Listed services and clinical focus areas include ${docProcs.slice(0, 6).join(', ')}.`
            : '',
        ]
          .filter(Boolean)
          .join(' '),
      });
    }

    if (docIns.length) {
      autoFaqs.push({
        question: `Which insurance plans are accepted by ${docName}?`,
        answer: `Listed accepted plans for ${docName} include ${docIns.slice(0, 8).join(', ')}. Please confirm your exact plan coverage and benefits with the clinic before your visit.`,
      });
    }

    if (doctor.experienceYears || doctor.education || docLangs.length) {
      autoFaqs.push({
        question: `What is ${docName}'s background and experience?`,
        answer: [
          doctor.experienceYears ? `${docName} has ${doctor.experienceYears}+ years of experience in ${doctor.specialty || 'chiropractic care'}.` : '',
          doctor.education ? `Education: ${doctor.education}.` : '',
          docLangs.length ? `Languages listed: ${docLangs.join(', ')}.` : '',
        ]
          .filter(Boolean)
          .join(' '),
      });
    }

    autoFaqs.push({
      question: `How can I request an appointment with ${docName}?`,
      answer: `You can submit an appointment or call-back request directly on ${docName}'s profile page. The clinic will follow up with you to confirm an available date and time.`,
    });

    return autoFaqs;
  }, [doctor]);

  const relatedBlogs = useMemo(() => {
    if (!doctor) return [];
    const specLower = (doctor.specialty || '').toLowerCase();
    const matching = allBlogs.filter(
      (b) =>
        (specLower && (b.category || '').toLowerCase().includes(specLower)) ||
        (specLower && (b.title || '').toLowerCase().includes(specLower))
    );
    const pool = matching.length ? matching : allBlogs;
    return pool.slice(0, 3);
  }, [doctor, allBlogs]);

  const relatedDoctors = useMemo(() => {
    if (!doctor) return [];
    const docBorough = (doctor.borough || doctor.location || '').toLowerCase().trim();
    return allDoctors
      .filter((d) => d.id !== doctor.id)
      .map((d) => {
        let score = 0;
        const dLoc = (d.borough || d.location || '').toLowerCase().trim();
        if (
          (doctor.locationSlug && d.locationSlug === doctor.locationSlug) ||
          (docBorough && dLoc && (dLoc.includes(docBorough) || docBorough.includes(dLoc)))
        ) {
          score += 2;
        }
        if (doctor.specialtySlug && d.specialtySlug === doctor.specialtySlug) {
          score += 1;
        }
        return { doc: d, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((item) => item.doc);
  }, [doctor, allDoctors]);

  usePageSEO({
    title: doctor
      ? doctor.seo?.metaTitle || `${doctor.name}${doctor.specialty ? ` — ${doctor.specialty}` : ''}`
      : '',
    description: doctor ? doctor.seo?.metaDescription || doctor.bio || '' : '',
    canonicalUrl: doctor?.seo?.canonicalUrl || '',
    canonicalPath: doctor ? `/doctors/${doctor.id}` : '/doctors',
    robotsIndex: doctor?.seo?.robotsIndex ?? true,
    robotsFollow: doctor?.seo?.robotsFollow ?? true,
    ogImage: doctor?.seo?.ogImage || doctor?.image || '',
  });

  if (!doctor) {
    return (
      <main id="main-content" className="subpage">
        <section className="subpage-hero surface-ivory">
          <div className="container">
            <Link to="/doctors" className="subpage-back">
              <ArrowLeft size={16} /> Back to Doctors
            </Link>
            <h1 className="subpage-title">Doctor Not Found</h1>
            <div className="subpage-actions">
              <Link to="/doctors" className="btn btn-dark">
                Browse All Doctors <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </main>
    );
  }

  const conditions = Array.isArray(doctor.conditionsTreated) ? doctor.conditionsTreated.filter(Boolean) : [];
  const procedures = Array.isArray(doctor.procedures) ? doctor.procedures.filter(Boolean) : [];
  const insurances = Array.isArray(doctor.acceptedInsurance) ? doctor.acceptedInsurance.filter(Boolean) : [];
  const languages = Array.isArray(doctor.languages) ? doctor.languages.filter(Boolean) : [];
  const certifications = Array.isArray(doctor.certifications) ? doctor.certifications.filter(Boolean) : [];
  const affiliations = Array.isArray(doctor.affiliations) ? doctor.affiliations.filter(Boolean) : [];
  const patientReviews = Array.isArray(doctor.patientReviews)
    ? doctor.patientReviews.filter((r) => r && (r.comment || r.author))
    : [];

  const experienceText = doctor.experienceYears
    ? `${doctor.experienceYears}+ Years`
    : doctor.experience || '';
  const ratingValue = doctor.rating
    ? doctor.googleReviewCount
      ? `${doctor.rating} / 5.0 (${doctor.googleReviewCount} Google)`
      : `${doctor.rating} / 5.0`
    : '';
  const availabilityText = doctor.nextAvailable || '';
  const workingHours = doctor.workingHours || matchedLocation?.hours || '';
  const contactPhone = doctor.contactPhone || '';
  const clinicName = matchedLocation?.name || doctor.location || '';
  const clinicAddress = matchedLocation?.address || doctor.clinicInfo || '';
  const clinicTransit = matchedLocation?.transit || '';
  const locationHighlights = Array.isArray(matchedLocation?.highlights)
    ? matchedLocation.highlights.filter(Boolean)
    : [];
  const specialtySteps = Array.isArray(matchedSpecialty?.protocolSteps)
    ? matchedSpecialty.protocolSteps.filter(Boolean)
    : [];
  const shortName = doctor.name ? doctor.name.split(',')[0] : '';

  const hasBioCard = Boolean(
    doctor.bio || doctor.education || doctor.credentials || doctor.firstVisitApproach
  );
  const hasConditionsOrProcedures = conditions.length > 0 || procedures.length > 0;
  const hasCertsOrAffiliations = certifications.length > 0 || affiliations.length > 0;
  const hasInsurances = insurances.length > 0;
  const hasSpecialtyProtocol = Boolean(matchedSpecialty && (matchedSpecialty.description || specialtySteps.length > 0));
  const hasClinicInfo = Boolean(clinicName || clinicAddress || workingHours || contactPhone || clinicTransit);

  const hasMainContent =
    hasBioCard ||
    hasConditionsOrProcedures ||
    hasCertsOrAffiliations ||
    hasInsurances ||
    hasSpecialtyProtocol ||
    patientReviews.length > 0 ||
    relevantFaqs.length > 0;

  return (
    <main id="main-content" className="doc-detail-page">
      {/* HERO SECTION */}
      <section className="doc-detail-hero surface-ivory">
        <div className="container">
          <Link to="/doctors" className="subpage-back">
            <ArrowLeft size={16} /> All Specialists
          </Link>

          <div className="doc-detail-hero__grid">
            <div className="doc-detail-hero__content">
              {(doctor.specialty || doctor.featured) && (
                <div className="doc-detail-hero__tags">
                  {doctor.specialty && (
                    <span className="eyebrow eyebrow--dark">{doctor.specialty}</span>
                  )}
                  {doctor.featured && (
                    <span className="doc-detail-featured-pill">
                      <Sparkles size={12} aria-hidden="true" /> Featured
                    </span>
                  )}
                </div>
              )}

              <h1 className="doc-detail-hero__title">{doctor.name || ''}</h1>
              {doctor.role && (
                <p className="editorial-serif doc-detail-hero__role">{doctor.role}</p>
              )}

              {doctor.credentials && (
                <p className="doc-detail-hero__creds">
                  <GraduationCap size={16} aria-hidden="true" />
                  <span>{doctor.credentials}</span>
                </p>
              )}

              {(ratingValue || experienceText || languages.length > 0) && (
                <div className="doc-detail-stats">
                  {ratingValue && (
                    <div className="doc-detail-stat">
                      <GoogleGIcon size={16} />
                      <div>
                        <span className="doc-detail-stat__label">Google Rating</span>
                        <strong>{ratingValue}</strong>
                      </div>
                    </div>
                  )}
                  {experienceText && (
                    <div className="doc-detail-stat">
                      <Award size={16} aria-hidden="true" />
                      <div>
                        <span className="doc-detail-stat__label">Experience</span>
                        <strong>{experienceText}</strong>
                      </div>
                    </div>
                  )}
                  {languages.length > 0 && (
                    <div className="doc-detail-stat">
                      <Globe size={16} aria-hidden="true" />
                      <div>
                        <span className="doc-detail-stat__label">Languages</span>
                        <strong>{languages.join(', ')}</strong>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="doc-detail-hero__actions">
                <button
                  type="button"
                  className="btn btn-dark"
                  onClick={() =>
                    openBooking({
                      doctor: doctor.id,
                      location: doctor.locationSlug || '',
                      specialty: doctor.specialtySlug || '',
                    })
                  }
                >
                  {shortName ? `Book with ${shortName}` : 'Book Appointment'}
                  <ArrowUpRight size={16} />
                </button>
                {doctor.specialtySlug && doctor.specialty && (
                  <Link
                    to={`/services/${doctor.specialtySlug}`}
                    className="btn btn-outline-dark"
                  >
                    Explore {doctor.specialty}
                  </Link>
                )}
              </div>
            </div>

            <div className="doc-detail-hero__visual">
              <PortraitFrame doc={doctor} />
            </div>
          </div>
        </div>
      </section>

      {/* CLINICAL PROFILE + STICKY CLINIC SIDEBAR */}
      {(hasMainContent || hasClinicInfo) && (
        <section className="doc-detail-body surface-sage">
          <div className="container doc-detail-layout">
            <div className="doc-detail-main">
              {hasBioCard && (
                <article className="doc-detail-card">
                  <span className="eyebrow eyebrow--dark">Clinical Background</span>
                  <h2 className="doc-detail-card__h2">Biography &amp; Training</h2>
                  {doctor.bio && <p className="doc-detail-card__text">{doctor.bio}</p>}
                  {doctor.firstVisitApproach && (
                    <div className="doc-detail-edu">
                      <strong>First-Visit Evaluation &amp; Care Approach</strong>
                      <p>{doctor.firstVisitApproach}</p>
                    </div>
                  )}
                  {(doctor.education || doctor.credentials) && (
                    <div className="doc-detail-edu">
                      <strong>Education &amp; Credentials</strong>
                      <p>{doctor.education || doctor.credentials}</p>
                    </div>
                  )}
                </article>
              )}

              {hasConditionsOrProcedures && (
                <div className="doc-detail-two-col">
                  {conditions.length > 0 && (
                    <article className="doc-detail-card doc-detail-card--balanced">
                      <div>
                        <span className="eyebrow eyebrow--dark">Clinical Focus</span>
                        <h2 className="doc-detail-card__h2">Conditions Treated</h2>
                        <ul className="doc-detail-list">
                          {conditions.slice(0, 5).map((item) => (
                            <li key={item}>
                              <CheckCircle2 size={16} aria-hidden="true" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      {conditions.length > 5 && (
                        <button
                          type="button"
                          className="doc-see-more-btn"
                          onClick={() =>
                            setListModal({
                              eyebrow: 'Clinical Focus',
                              title: 'All Conditions Treated',
                              items: conditions,
                              icon: 'check',
                            })
                          }
                        >
                          See More (+{conditions.length - 5} more)
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </button>
                      )}
                    </article>
                  )}

                  {procedures.length > 0 && (
                    <article className="doc-detail-card doc-detail-card--balanced">
                      <div>
                        <span className="eyebrow eyebrow--dark">Modalities</span>
                        <h2 className="doc-detail-card__h2">Procedures &amp; Protocols</h2>
                        <ul className="doc-detail-list">
                          {procedures.slice(0, 5).map((proc) => (
                            <li key={proc}>
                              <Stethoscope size={16} aria-hidden="true" />
                              <span>{proc}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      {procedures.length > 5 && (
                        <button
                          type="button"
                          className="doc-see-more-btn"
                          onClick={() =>
                            setListModal({
                              eyebrow: 'Modalities',
                              title: 'All Procedures & Protocols',
                              items: procedures,
                              icon: 'stethoscope',
                            })
                          }
                        >
                          See More (+{procedures.length - 5} more)
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </button>
                      )}
                    </article>
                  )}
                </div>
              )}

              {hasCertsOrAffiliations && (
                <div className="doc-detail-two-col">
                  {certifications.length > 0 && (
                    <article className="doc-detail-card">
                      <span className="eyebrow eyebrow--dark">Recognition</span>
                      <h2 className="doc-detail-card__h2">Board Certifications &amp; Awards</h2>
                      <ul className="doc-detail-list">
                        {certifications.map((cert) => (
                          <li key={cert}>
                            <Award size={16} aria-hidden="true" />
                            <span>{cert}</span>
                          </li>
                        ))}
                      </ul>
                    </article>
                  )}

                  {affiliations.length > 0 && (
                    <article className="doc-detail-card">
                      <span className="eyebrow eyebrow--dark">Network</span>
                      <h2 className="doc-detail-card__h2">Memberships &amp; Affiliations</h2>
                      <ul className="doc-detail-list">
                        {affiliations.map((aff) => (
                          <li key={aff}>
                            <Building2 size={16} aria-hidden="true" />
                            <span>{aff}</span>
                          </li>
                        ))}
                      </ul>
                    </article>
                  )}
                </div>
              )}

              {hasSpecialtyProtocol && (
                <article className="doc-detail-card">
                  <span className="eyebrow eyebrow--dark">Specialty Care Pathway</span>
                  <h2 className="doc-detail-card__h2">
                    {matchedSpecialty.name} Protocol
                  </h2>
                  {matchedSpecialty.description && (
                    <p className="doc-detail-card__text">{matchedSpecialty.description}</p>
                  )}
                  {specialtySteps.length > 0 && (
                    <ol className="doc-detail-steps">
                      {specialtySteps.map((step, sIdx) => (
                        <li key={step}>
                          <span>0{sIdx + 1}</span>
                          <strong>{step}</strong>
                        </li>
                      ))}
                    </ol>
                  )}
                </article>
              )}

              {hasInsurances && (
                <article className="doc-detail-card">
                  <span className="eyebrow eyebrow--dark">Coverage</span>
                  <h2 className="doc-detail-card__h2">Accepted Insurance</h2>
                  <div className="doc-detail-chips">
                    {insurances.map((ins) => (
                      <span key={ins} className="doc-detail-chip">
                        <ShieldCheck size={14} aria-hidden="true" />
                        {ins}
                      </span>
                    ))}
                  </div>
                </article>
              )}

              {patientReviews.length > 0 && (
                <article className="doc-detail-card google-reviews-section">
                  <div className="google-reviews-summary">
                    <div className="google-reviews-summary__left">
                      <div className="google-reviews-summary__brand">
                        <GoogleGIcon size={20} />
                        <span>Google Reviews</span>
                      </div>
                      <div className="google-reviews-summary__score">
                        <strong>{Number(doctor.rating || 5).toFixed(1)}</strong>
                        <span>/ 5</span>
                      </div>
                      <GoogleStarRow rating={doctor.rating || 5} size={18} />
                      <p className="google-reviews-summary__count">
                        Based on {doctor.googleReviewCount || patientReviews.length} Google reviews
                      </p>
                    </div>
                    <div className="google-reviews-summary__right">
                      <p className="google-reviews-summary__note">
                        Google does not provide a star-by-star breakdown for this listing through the Places API.
                      </p>
                      {doctor.googleMapsUrl && (
                        <a
                          href={doctor.googleMapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-outline-dark"
                          style={{ padding: '0.45rem 0.85rem', fontSize: '0.78rem', alignSelf: 'flex-start' }}
                        >
                          View on Google <ArrowUpRight size={14} />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="doc-detail-reviews">
                    {patientReviews.map((rev, idx) => {
                      const commentText = String(rev.comment || '').trim();
                      const isLong = commentText.length > 165;
                      const isExpanded = Boolean(expandedReviews[idx]);
                      const displayComment =
                        isLong && !isExpanded
                          ? `${commentText.slice(0, 165).trimEnd()}…`
                          : commentText;

                      return (
                        <blockquote key={idx} className="google-review-card">
                          <div className="google-review-card__top">
                            <div className="google-review-card__author">
                              <ReviewAvatar src={rev.profilePhotoUrl} author={rev.author} />
                              <div>
                                <strong>{rev.author || 'Verified Patient'}</strong>
                                {rev.date && (
                                  <span className="google-review-card__date">{rev.date}</span>
                                )}
                              </div>
                            </div>
                            <GoogleGIcon size={18} />
                          </div>

                          <div className="google-review-card__stars">
                            <GoogleStarRow rating={rev.rating || 5} size={15} />
                          </div>

                          {commentText && (
                            <p className="google-review-card__text">
                              {displayComment}
                              {isLong && (
                                <button
                                  type="button"
                                  className="doc-review-item__toggle"
                                  onClick={() =>
                                    setExpandedReviews((prev) => ({
                                      ...prev,
                                      [idx]: !prev[idx],
                                    }))
                                  }
                                >
                                  {isExpanded ? 'Show less' : 'See more'}
                                </button>
                              )}
                            </p>
                          )}
                        </blockquote>
                      );
                    })}
                  </div>
                </article>
              )}

              {relevantFaqs.length > 0 && (
                <article className="doc-detail-card">
                  <span className="eyebrow eyebrow--dark">Common Questions</span>
                  <h2 className="doc-detail-card__h2">Patient FAQs</h2>
                  <div className="doc-detail-faqs">
                    {relevantFaqs.map((faq, idx) => {
                      const isOpen = openFaqIdx === idx;
                      return (
                        <div key={faq._id || idx} className={`doc-faq-item ${isOpen ? 'is-open' : ''}`}>
                          <button
                            type="button"
                            className="doc-faq-item__q"
                            onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                            aria-expanded={isOpen}
                          >
                            <span>
                              <HelpCircle size={14} aria-hidden="true" /> {faq.question}
                            </span>
                            <ChevronDown size={15} />
                          </button>
                          {isOpen && faq.answer && (
                            <p className="doc-faq-item__a">{faq.answer}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </article>
              )}
            </div>

            {hasClinicInfo && (
              <aside className="doc-detail-sidebar">
                <div className="doc-detail-clinic-card">
                  <span className="eyebrow">Clinic</span>
                  {clinicName && <h3>{clinicName}</h3>}

                  {clinicAddress && (
                    <p className="doc-detail-clinic__row">
                      <MapPin size={16} aria-hidden="true" />
                      <span>{clinicAddress}</span>
                    </p>
                  )}

                  {workingHours && (
                    <p className="doc-detail-clinic__row">
                      <Clock size={16} aria-hidden="true" />
                      <span>{workingHours}</span>
                    </p>
                  )}

                  {contactPhone && (
                    <p className="doc-detail-clinic__row">
                      <Phone size={16} aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => openCallBooking(doctor)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          color: 'inherit',
                          cursor: 'pointer',
                          textDecoration: 'underline',
                          font: 'inherit',
                        }}
                      >
                        Call {contactPhone}
                      </button>
                    </p>
                  )}

                  {clinicTransit && (
                    <p className="doc-detail-clinic__row">
                      <Building2 size={16} aria-hidden="true" />
                      <span>{clinicTransit}</span>
                    </p>
                  )}

                  {locationHighlights.length > 0 && (
                    <ul className="doc-detail-clinic__highlights">
                      {locationHighlights.slice(0, 4).map((hl) => (
                        <li key={hl}>
                          <CheckCircle2 size={13} aria-hidden="true" /> {hl}
                        </li>
                      ))}
                    </ul>
                  )}

                  {matchedLocation && (
                    <div className="doc-detail-clinic__map">
                      <ClinicGoogleMap location={matchedLocation} />
                    </div>
                  )}

                  <div className="doc-detail-clinic__actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%', justifyContent: 'center' }}
                      onClick={() =>
                        openBooking({
                          doctor: doctor.id,
                          location: doctor.locationSlug || '',
                          specialty: doctor.specialtySlug || '',
                        })
                      }
                    >
                      Schedule Evaluation
                      <ArrowUpRight size={16} />
                    </button>

                    {matchedLocation && (
                      <Link
                        to={locationPath(matchedLocation.slug)}
                        className="btn btn-outline-light"
                        style={{ width: '100%', justifyContent: 'center' }}
                      >
                        View {matchedLocation.name} Clinic
                      </Link>
                    )}
                  </div>
                </div>
              </aside>
            )}
          </div>
        </section>
      )}

      {/* RELATED CLINICAL ARTICLES */}
      {relatedBlogs.length > 0 && (
        <section className="doc-detail-blogs surface-ivory">
          <div className="container">
            <div className="doc-detail-related__head">
              <div>
                <span className="eyebrow eyebrow--dark">Patient Education</span>
                <h2 className="section-title section-title--dark">
                  Clinical Guides &amp; Resources
                </h2>
              </div>
              <Link to="/blogs" className="btn btn-outline-dark">
                All Articles <ArrowUpRight size={15} />
              </Link>
            </div>

            <div className="doc-detail-related__grid">
              {relatedBlogs.map((post) => (
                <Link
                  key={post.slug}
                  to={`/blogs/${post.slug}`}
                  className="doc-related-card"
                >
                  <div>
                    {post.category && (
                      <span className="doc-blog-cat">
                        <BookOpen size={12} aria-hidden="true" /> {post.category}
                      </span>
                    )}
                    <strong className="doc-blog-title">{post.title}</strong>
                    {post.excerpt && <p className="doc-blog-excerpt">{post.excerpt}</p>}
                  </div>
                  <div className="doc-related-card__meta">
                    <span>{post.readTime || ''}</span>
                    <span className="doc-related-card__link">
                      Read Article <ArrowUpRight size={14} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* RELATED SPECIALISTS */}
      {relatedDoctors.length > 0 && (
        <section className="doc-detail-related surface-sage">
          <div className="container">
            <div className="doc-detail-related__head">
              <div>
                <span className="eyebrow eyebrow--dark">Care Team</span>
                <h2 className="section-title section-title--dark">
                  Related Specialists
                </h2>
              </div>
              <Link to="/doctors" className="btn btn-outline-dark">
                View Full Directory <ArrowUpRight size={15} />
              </Link>
            </div>

            <div className="doc-detail-related__grid">
              {relatedDoctors.map((rel) => (
                <Link
                  key={rel.id}
                  to={`/doctors/${rel.id}`}
                  className="doc-related-card"
                >
                  <div className="doc-related-card__top">
                    {rel.image ? (
                      <img src={rel.image} alt={rel.name || ''} className="doc-related-card__img" />
                    ) : (
                      <span className="doc-related-card__initials">{rel.initials || ''}</span>
                    )}
                    <div>
                      <strong>{rel.name || ''}</strong>
                      <span>{rel.role || ''}</span>
                    </div>
                  </div>
                  <div className="doc-related-card__meta">
                    <span>
                      {rel.location && (
                        <>
                          <MapPin size={13} /> {rel.location}
                        </>
                      )}
                    </span>
                    <span className="doc-related-card__link">
                      View Profile <ArrowUpRight size={14} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {listModal && (
        <div
          className="doc-list-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setListModal(null);
          }}
        >
          <div
            className="doc-list-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="doc-list-modal-title"
          >
            <div className="doc-list-modal__head">
              <div>
                <span className="eyebrow eyebrow--dark">{listModal.eyebrow}</span>
                <h3 id="doc-list-modal-title">{listModal.title}</h3>
                <p className="doc-list-modal__sub">
                  {doctor.name} · {listModal.items.length} items
                </p>
              </div>
              <button
                type="button"
                className="doc-list-modal__close"
                onClick={() => setListModal(null)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="doc-list-modal__grid">
              {listModal.items.map((item) => (
                <div key={item} className="doc-list-modal__item">
                  {listModal.icon === 'stethoscope' ? (
                    <Stethoscope size={15} aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={15} aria-hidden="true" />
                  )}
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
