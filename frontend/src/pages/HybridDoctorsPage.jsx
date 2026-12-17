import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Calendar,
  ExternalLink,
  Globe,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
} from 'lucide-react';
import ExternalInquiryModal from '../components/booking/ExternalInquiryModal';
import { InlineLoader } from '../components/common/SiteLoader';
import { useBookingModal } from '../context/BookingContext';
import { usePageSEO } from '../hooks/usePageSEO';
import { fetchHybridDoctors } from '../services/api';
import './SubPages.css';

function ProviderPhoto({ src, name, initials }) {
  const [failed, setFailed] = useState(false);
  const fallbackInitials =
    initials ||
    (name || 'DR')
      .replace(/\b(dr\.?|md|dc|dpt)\b/gi, '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');

  if (src && !failed) {
    return (
      <div className="pro-doc-card__monogram">
        <img
          src={src}
          alt={name}
          className="pro-doc-card__photo"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </div>
    );
  }
  return (
    <div className="pro-doc-card__monogram" aria-hidden="true">
      {fallbackInitials || 'DR'}
    </div>
  );
}

export default function HybridDoctorsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { openBooking } = useBookingModal();

  const [locationInput, setLocationInput] = useState(searchParams.get('location') || '');
  const [zipInput, setZipInput] = useState(searchParams.get('zipCode') || '');
  const [conditionInput, setConditionInput] = useState(searchParams.get('condition') || '');

  const [loading, setLoading] = useState(true);
  const [internalDoctors, setInternalDoctors] = useState([]);
  const [externalDoctors, setExternalDoctors] = useState([]);
  const [error, setError] = useState('');
  const [externalInquiryTarget, setExternalInquiryTarget] = useState(null);

  usePageSEO({
    title: 'Hybrid Doctor Discovery — Registered & Nearby NYC Chiropractors | Chiropractor NYC',
    description:
      'Explore registered Chiropractor NYC specialists and additional nearby NYC chiropractors by borough, ZIP code, or condition.',
    canonicalPath: '/doctors/discover',
  });

  const loadDoctors = (loc, zip, cond) => {
    setLoading(true);
    setError('');
    fetchHybridDoctors({
      location: loc,
      zipCode: zip,
      condition: cond,
      limit: 30,
    })
      .then((res) => {
        setInternalDoctors(res.internalDoctors || []);
        setExternalDoctors(res.externalDoctors || []);
      })
      .catch((err) => {
        setError(err.message || 'Unable to load doctors.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const loc = searchParams.get('location') || '';
    const zip = searchParams.get('zipCode') || '';
    const cond = searchParams.get('condition') || '';
    setLocationInput(loc);
    setZipInput(zip);
    setConditionInput(cond);
    loadDoctors(loc, zip, cond);
  }, [searchParams]);

  const handleSearch = (e) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (locationInput.trim()) next.set('location', locationInput.trim());
    if (zipInput.trim()) next.set('zipCode', zipInput.trim());
    if (conditionInput.trim()) next.set('condition', conditionInput.trim());
    setSearchParams(next);
  };

  const totalCount = internalDoctors.length + externalDoctors.length;

  return (
    <main id="main-content" className="subpage">
      <section className="subpage-hero surface-ivory">
        <div className="container subpage-section-head">
          <div>
            <Link to="/assistant" className="subpage-back">
              <ArrowLeft size={16} /> Back to AI Assistant
            </Link>
            <span className="eyebrow eyebrow--dark">Hybrid Provider Discovery</span>
            <h1 className="subpage-title">
              NYC Chiropractors{' '}
              <span className="editorial-serif subpage-title-accent">Near You</span>
            </h1>
            <p className="subpage-lead">
              Browse our registered Chiropractor NYC specialists alongside additional nearby
              chiropractic listings across New York.
            </p>
          </div>
          <div className="doctors-hero-aside">
            <span className="doctors-hero-count">
              {loading ? 'Searching...' : `${totalCount} Providers Found`}
            </span>
            <Link to="/doctors" className="btn btn-outline-dark">
              Registered Directory
            </Link>
          </div>
        </div>
      </section>

      <section className="subpage-body surface-sage">
        <div className="container">
          <form className="doc-filter-bar" onSubmit={handleSearch}>
            <div className="doc-filter-bar__search">
              <MapPin size={17} aria-hidden="true" />
              <input
                type="text"
                placeholder="Borough or neighborhood (e.g. Manhattan, Queens, Brooklyn)..."
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
              />
            </div>

            <div className="doc-filter-bar__search">
              <Search size={17} aria-hidden="true" />
              <input
                type="text"
                placeholder="Condition (e.g. sciatica, neck pain)..."
                value={conditionInput}
                onChange={(e) => setConditionInput(e.target.value)}
              />
            </div>

            <input
              type="text"
              className="doc-filter-bar__select"
              placeholder="ZIP code (e.g. 11375)"
              value={zipInput}
              onChange={(e) => setZipInput(e.target.value.replace(/\D/g, '').slice(0, 5))}
            />

            <button type="submit" className="btn btn-dark" style={{ gridColumn: '1 / -1', justifyContent: 'center' }}>
              <Search size={16} /> Search Up to 30 Providers
            </button>
          </form>

          {loading ? (
            <InlineLoader label="Finding registered & nearby chiropractors..." />
          ) : error ? (
            <div className="pro-doc-empty">{error}</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
              {/* SECTION A: REGISTERED DOCTORS */}
              {internalDoctors.length > 0 && (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.1rem', flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0, fontSize: '1.35rem' }}>Our Registered Chiropractors</h2>
                    <span className="subpage-tag">
                      <ShieldCheck size={13} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
                      Registered ({internalDoctors.length})
                    </span>
                  </div>

                  <div className="pro-doctors-grid">
                    {internalDoctors.map((doc) => (
                      <article key={doc.id} className="pro-doc-card">
                        <div className="pro-doc-card__top-bar">
                          <span className="subpage-tag">{doc.specialty}</span>
                          <span className="pro-doc-card__status">
                            <ShieldCheck size={13} aria-hidden="true" /> Registered
                          </span>
                        </div>

                        <div className="pro-doc-card__identity">
                          <ProviderPhoto src={doc.image} name={doc.name} initials={doc.initials} />
                          <div>
                            <h3 className="pro-doc-card__name">{doc.name}</h3>
                            <p className="pro-doc-card__role">{doc.role}</p>
                          </div>
                        </div>

                        {doc.bio && <p className="pro-doc-card__bio">{doc.bio}</p>}

                        {doc.credentials && (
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
                          <span>
                            <Calendar size={14} aria-hidden="true" /> {doc.nextAvailable || 'Same-Day Available'}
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
                </div>
              )}

              {/* SECTION B: ADDITIONAL EXTERNAL CHIROPRACTORS */}
              {externalDoctors.length > 0 && (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.1rem', flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0, fontSize: '1.35rem' }}>Additional Chiropractors Near You</h2>
                    <span className="subpage-tag">External Listing ({externalDoctors.length})</span>
                    <span className="pro-doc-card__status" style={{ color: '#5c564e' }}>
                      <ShieldAlert size={13} aria-hidden="true" /> License Not Verified
                    </span>
                  </div>

                  <div className="pro-doctors-grid">
                    {externalDoctors.map((ext) => (
                      <article key={ext.placeId} className="pro-doc-card">
                        <div className="pro-doc-card__top-bar">
                          <span className="subpage-tag">{ext.borough || 'New York'}</span>
                          <span className="pro-doc-card__status" style={{ color: '#8a5618' }}>
                            <ShieldAlert size={13} aria-hidden="true" /> External Listing
                          </span>
                        </div>

                        <div className="pro-doc-card__identity">
                          <ProviderPhoto src={ext.image} name={ext.name} />
                          <div>
                            <h3 className="pro-doc-card__name">{ext.name}</h3>
                            <p className="pro-doc-card__role">
                              {ext.rating ? (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                  <Star size={13} fill="#d9a05b" color="#d9a05b" />
                                  <strong>{ext.rating}</strong> ({ext.reviewCount} reviews)
                                </span>
                              ) : (
                                'Chiropractic Listing'
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="pro-doc-card__meta">
                          <span>
                            <MapPin size={14} aria-hidden="true" /> {ext.address}
                          </span>
                        </div>

                        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                          {ext.googleMapsUrl && (
                            <a
                              href={ext.googleMapsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-outline-dark"
                              style={{ padding: '0.45rem 0.75rem', fontSize: '0.76rem' }}
                            >
                              Maps <ExternalLink size={12} />
                            </a>
                          )}
                          {ext.website && (
                            <a
                              href={ext.website}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-outline-dark"
                              style={{ padding: '0.45rem 0.75rem', fontSize: '0.76rem' }}
                            >
                              Website <Globe size={12} />
                            </a>
                          )}
                          {ext.phone && (
                            <a
                              href={`tel:${ext.phone}`}
                              className="btn btn-outline-dark"
                              style={{ padding: '0.45rem 0.75rem', fontSize: '0.76rem' }}
                            >
                              Call <Phone size={12} />
                            </a>
                          )}
                        </div>

                        <div className="pro-doc-card__actions" style={{ gridTemplateColumns: '1fr' }}>
                          <button
                            type="button"
                            className="btn btn-dark pro-doc-card__btn"
                            onClick={() => setExternalInquiryTarget(ext)}
                          >
                            Send Appointment Inquiry <ArrowUpRight size={14} />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {totalCount === 0 && (
                <div className="pro-doc-empty">
                  No chiropractors matched that search. Try a broader NYC borough or condition.
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {externalInquiryTarget && (
        <ExternalInquiryModal
          externalDoctor={externalInquiryTarget}
          onClose={() => setExternalInquiryTarget(null)}
        />
      )}
    </main>
  );
}
