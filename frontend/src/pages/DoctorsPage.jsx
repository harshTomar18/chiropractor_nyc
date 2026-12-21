import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Calendar,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { DOCTORS, LOCATIONS, SPECIALTIES } from '../data/healthcareData';
import { useBookingModal } from '../context/BookingContext';
import { useSiteData } from '../context/SiteDataContext';
import { usePageSEO } from '../hooks/usePageSEO';
import GoogleGIcon from '../components/common/GoogleGIcon';
import './SubPages.css';

function DoctorPortrait({ doc, className }) {
  const [failed, setFailed] = useState(false);

  if (doc.image && !failed) {
    return (
      <div className={className}>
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
    <div className={className} aria-hidden="true">
      {doc.initials}
    </div>
  );
}

export default function DoctorsPage() {
  const navigate = useNavigate();
  const { openBooking, openCallBooking } = useBookingModal();
  const siteData = useSiteData();
  const allDoctors = siteData?.doctors?.length ? siteData.doctors : DOCTORS;
  const allLocations = siteData?.locations?.length ? siteData.locations : LOCATIONS;
  const allSpecialties = siteData?.specialties?.length ? siteData.specialties : SPECIALTIES;
  const hero = siteData?.page?.slug === 'doctors' ? siteData.page.sections?.[0] || {} : {};
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const initialSpec = searchParams.get('specialty') || 'chiropractor';
  const initialLoc = searchParams.get('location') || 'all';
  const initialMinRating = searchParams.get('minRating') || 'all';
  const initialConditions = useMemo(() => {
    const raw = searchParams.get('conditions') || '';
    return raw ? raw.split(',').map((s) => s.trim()).filter(Boolean) : [];
  }, [searchParams]);

  const [query, setQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState(initialLoc);
  const [specialtyFilter, setSpecialtyFilter] = useState(initialSpec);
  const [ratingFilter, setRatingFilter] = useState(initialMinRating);
  const [conditionFilter, setConditionFilter] = useState(initialConditions);

  useEffect(() => {
    setConditionFilter(initialConditions);
  }, [initialConditions]);

  useEffect(() => {
    setSpecialtyFilter(initialSpec);
  }, [initialSpec]);

  useEffect(() => {
    setLocationFilter(initialLoc);
  }, [initialLoc]);

  useEffect(() => {
    setRatingFilter(initialMinRating);
  }, [initialMinRating]);

  const selectedDoctor = useMemo(
    () => (id ? allDoctors.find((d) => d.id === id) : null),
    [id, allDoctors]
  );

  usePageSEO({
    title: selectedDoctor
      ? selectedDoctor.seo?.metaTitle || `${selectedDoctor.name} — ${selectedDoctor.specialty} | Chiropractor NYC`
      : '',
    description: selectedDoctor ? selectedDoctor.seo?.metaDescription || selectedDoctor.bio : '',
    canonicalUrl: selectedDoctor?.seo?.canonicalUrl || '',
    canonicalPath: selectedDoctor ? `/doctors/${selectedDoctor.id}` : '',
    robotsIndex: selectedDoctor?.seo?.robotsIndex,
    robotsFollow: selectedDoctor?.seo?.robotsFollow,
  });

  const boroughOptions = useMemo(() => {
    const set = new Set();
    allLocations.forEach((l) => {
      if (l.borough) set.add(l.borough.trim());
    });
    allDoctors.forEach((d) => {
      if (d.borough) set.add(d.borough.trim());
    });
    return Array.from(set).filter(Boolean);
  }, [allLocations, allDoctors]);

  const filtered = useMemo(() => {
    return allDoctors.filter((doc) => {
      const q = query.trim().toLowerCase();
      const matchQ =
        !q ||
        doc.name.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        doc.bio.toLowerCase().includes(q) ||
        (doc.credentials || '').toLowerCase().includes(q);
      const docLoc = allLocations.find((l) => l.slug === doc.locationSlug);
      const docBorough = (doc.borough || docLoc?.borough || doc.location || '').toLowerCase();
      const matchL =
        locationFilter === 'all' ||
        docBorough === locationFilter.toLowerCase() ||
        doc.locationSlug === locationFilter;
      const matchS = specialtyFilter === 'all' || doc.specialtySlug === specialtyFilter;
      const docCondText = [
        ...(doc.conditionsTreated || []),
        ...(doc.procedures || []),
        doc.specialty || '',
        doc.role || '',
        doc.bio || '',
      ]
        .join(' ')
        .toLowerCase();
      const matchC =
        conditionFilter.length === 0 ||
        conditionFilter.some((c) => {
          const lower = c.toLowerCase();
          if (docCondText.includes(lower)) return true;
          const words = lower.split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && w !== 'pain' && w !== 'syndrome' && w !== 'strain');
          return words.length > 0 && words.some((w) => docCondText.includes(w));
        });
      const effectiveRating = Number(doc.googleRating || doc.rating || 0);
      const minRatingNum = ratingFilter === 'all' ? 0 : Number(ratingFilter);
      const matchR = !minRatingNum || effectiveRating >= minRatingNum;
      return matchQ && matchL && matchS && matchC && matchR;
    }).sort((a, b) => Number(b.googleRating || b.rating || 0) - Number(a.googleRating || a.rating || 0));
  }, [query, locationFilter, specialtyFilter, ratingFilter, conditionFilter, allDoctors, allLocations]);

  if (selectedDoctor) {
    return (
      <main id="main-content" className="subpage">
        <section className="subpage-hero surface-ivory">
          <div className="container">
            <Link to="/doctors" className="subpage-back">
              <ArrowLeft size={16} /> All NYC Specialists
            </Link>
            <span className="eyebrow eyebrow--dark">{selectedDoctor.specialty}</span>
            <div className="pro-doc-profile-head">
              <DoctorPortrait doc={selectedDoctor} className="pro-doc-profile-avatar" />
              <div>
                <h1 className="subpage-title" style={{ marginTop: 0 }}>{selectedDoctor.name}</h1>
                <p className="subpage-lead" style={{ marginTop: '0.35rem' }}>{selectedDoctor.role}</p>
              </div>
            </div>
            <div className="subpage-meta">
              <span>
                <MapPin size={16} /> {selectedDoctor.location}
              </span>
              <span>
                <Award size={16} /> {selectedDoctor.experience} Experience
              </span>
            </div>
            <div className="subpage-actions">
              <button
                type="button"
                className="btn btn-dark"
                onClick={() =>
                  openBooking({
                    doctor: selectedDoctor.id,
                    location: selectedDoctor.locationSlug,
                    specialty: selectedDoctor.specialtySlug,
                  })
                }
              >
                Book with {selectedDoctor.name.split(',')[0]} <ArrowUpRight size={16} />
              </button>
              <Link
                to={`/services/${selectedDoctor.specialtySlug}`}
                className="btn btn-outline-dark"
              >
                Explore {selectedDoctor.specialty}
              </Link>
            </div>
          </div>
        </section>

        <section className="subpage-body surface-sage">
          <div className="container subpage-two-col">
            <div className="subpage-dark-card">
              <span className="eyebrow eyebrow--dark">Clinical Background</span>
              <h2 className="subpage-h2">Biography &amp; Approach</h2>
              <p className="subpage-text">{selectedDoctor.bio}</p>
            </div>
            <div className="subpage-dark-card">
              <span className="eyebrow eyebrow--dark">Credentials</span>
              <h2 className="subpage-h2">Education &amp; Board Certifications</h2>
              <p className="subpage-text">{selectedDoctor.credentials}</p>
              <p className="subpage-text" style={{ marginTop: '0.85rem' }}>
                <strong>Clinical Experience:</strong> {selectedDoctor.experience} in NYC
                musculoskeletal &amp; injury care
              </p>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main id="main-content" className="subpage">
      <section className="subpage-hero surface-ivory">
        <div className="container subpage-section-head">
          <div>
            <Link to="/" className="subpage-back">
              <ArrowLeft size={16} /> Back to Home
            </Link>
            <span className="eyebrow eyebrow--dark">{hero.eyebrow || 'Chiropractor NYC Directory'}</span>
            <h1 className="subpage-title">
              {hero.heading && hero.heading !== 'Board-Certified' ? hero.heading : 'Find Top Chiropractors'}{' '}
              <span className="editorial-serif subpage-title-accent">
                {hero.headingAccent && hero.headingAccent !== 'NYC Specialists' ? hero.headingAccent : 'in New York City'}
              </span>
            </h1>
            <p className="subpage-lead">
              {hero.description && !hero.description.startsWith('Filter by borough, clinical specialty')
                ? hero.description
                : 'Browse licensed chiropractors in Manhattan, Brooklyn, Queens, the Bronx, Staten Island, Long Island & Rochester for back pain, neck pain, sciatica, and injury care.'}
            </p>
          </div>

          <div className="doctors-hero-aside">
            <span className="doctors-hero-count">
              Showing {filtered.length} of {DOCTORS.length} Specialists
            </span>
            <Link to="/assistant" className="btn btn-outline-dark">
              <Sparkles size={15} /> Not sure? Ask AI
            </Link>
          </div>
        </div>
      </section>

      <section className="subpage-body surface-sage">
        <div className="container">
          <div
            className={`doc-filter-bar${(query || locationFilter !== 'all' || specialtyFilter !== 'all' || ratingFilter !== 'all' || conditionFilter.length > 0) ? ' doc-filter-bar--with-clear' : ''}`}
            role="search"
            aria-label="Filter NYC Specialists"
          >
            <div className="doc-filter-bar__search">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search by doctor name, credential, or condition..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search doctors"
              />
            </div>

            <select
              className="doc-filter-bar__select"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              aria-label="Filter by borough"
            >
              <option value="all">All NYC Boroughs</option>
              {boroughOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <select
              className="doc-filter-bar__select"
              value={specialtyFilter}
              onChange={(e) => setSpecialtyFilter(e.target.value)}
              aria-label="Filter by specialty"
            >
              <option value="all">All Specialties</option>
              {allSpecialties.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>

            {(query || locationFilter !== 'all' || specialtyFilter !== 'all' || ratingFilter !== 'all' || conditionFilter.length > 0) && (
              <button
                type="button"
                className="btn btn-outline-dark doc-filter-bar__clear"
                style={{ padding: '0.45rem 0.85rem', fontSize: '0.78rem', whiteSpace: 'nowrap', justifySelf: 'start' }}
                onClick={() => {
                  setQuery('');
                  setLocationFilter('all');
                  setSpecialtyFilter('all');
                  setRatingFilter('all');
                  setConditionFilter([]);
                }}
              >
                Clear Filters
              </button>
            )}
          </div>

          <div className="pro-doctors-grid">
            {filtered.map((doc) => (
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
                  <DoctorPortrait doc={doc} className="pro-doc-card__monogram" />
                  <div>
                    <h2 className="pro-doc-card__name">{doc.name}</h2>
                    <p className="pro-doc-card__role">{doc.role}</p>
                  </div>
                </div>

                <p className="pro-doc-card__bio">{doc.bio}</p>

                {doc.credentials?.trim() && (
                  <div className="pro-doc-card__creds">
                    <span>
                      <Award size={14} aria-hidden="true" /> {doc.credentials}
                    </span>
                  </div>
                )}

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

            {filtered.length === 0 && (
              <div className="pro-doc-empty">
                <p>No specialists match your current filters.</p>
                <button
                  type="button"
                  className="btn btn-outline-dark"
                  onClick={() => {
                    setQuery('');
                    setLocationFilter('all');
                    setSpecialtyFilter('all');
                    setRatingFilter('all');
                    setConditionFilter([]);
                  }}
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
