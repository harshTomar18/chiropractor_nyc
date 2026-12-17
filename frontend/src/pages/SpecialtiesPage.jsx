import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Car,
  Clock,
  HeartPulse,
  Microscope,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Briefcase,
} from 'lucide-react';
import { SPECIALTIES } from '../data/healthcareData';
import { useBookingModal } from '../context/BookingContext';
import { useSiteData } from '../context/SiteDataContext';
import './SubPages.css';

const SPECIALTY_ICONS = {
  'pain-management': Activity,
  'physical-therapy': HeartPulse,
  orthopedic: ShieldCheck,
  chiropractor: Stethoscope,
  neurologist: Sparkles,
  'internal-medicine': Microscope,
  'imaging-centre': ScanLine,
  'primary-care': Stethoscope,
  'accident-doctor-no-fault-pip': Car,
  'workers-comp-doctor': Briefcase,
};

export default function SpecialtiesPage() {
  const { openBooking } = useBookingModal();
  const siteData = useSiteData();
  const hero = siteData?.page?.slug === 'specialties' ? siteData.page.sections?.[0] || {} : {};
  const rawConditions = siteData?.conditions?.length ? siteData.conditions : [];
  const list = useMemo(() => {
    if (rawConditions.length) {
      return rawConditions.map((c, idx) => ({
        _id: c._id,
        slug: c.slug,
        name: c.name,
        code: String(idx + 1).padStart(2, '0'),
        category: 'Condition Care',
        tagline: 'Targeted NYC Chiropractic & Spine Care',
        description:
          c.description ||
          `Evidence-based chiropractic evaluation, root-cause diagnostics, and non-surgical rehabilitation for ${c.name} across NYC.`,
        duration: '45–60 min evaluation',
        image: c.image || `/images/conditions/${c.slug}.jpg`,
        conditions: [c.name, 'Root-Cause Diagnostics', 'Non-Surgical Care'],
      }));
    }
    return siteData?.specialties?.length ? siteData.specialties : SPECIALTIES;
  }, [rawConditions, siteData?.specialties]);
  const [filter, setFilter] = useState('All');

  const filtered = useMemo(() => {
    if (filter === 'All') return list;
    return list;
  }, [filter, list]);

  return (
    <main id="main-content" className="subpage">
      <section className="subpage-hero surface-ivory">
        <div className="container subpage-section-head">
          <div>
            <Link to="/" className="subpage-back">
              <ArrowLeft size={16} /> Back to Home
            </Link>
            <span className="eyebrow eyebrow--dark">{hero.eyebrow || 'Clinical Conditions'}</span>
            <h1 className="subpage-title">
              {hero.heading || 'Chiropractor NYC &'}{' '}
              <span className="editorial-serif subpage-title-accent">
                {hero.headingAccent || 'Injury Conditions'}
              </span>
            </h1>
            <p className="subpage-lead">
              {hero.description ||
                'Evidence-based chiropractic, orthopedic, neurology, imaging, pain management, and accident care across New York City.'}
            </p>
          </div>

          <div className="doctors-hero-aside">
            <button
              type="button"
              className="btn btn-dark"
              onClick={() => openBooking()}
            >
              Book Evaluation <ArrowUpRight size={16} />
            </button>
            <Link to="/assistant" className="btn btn-outline-dark">
              <Sparkles size={15} /> Ask AI Assistant
            </Link>
          </div>
        </div>
      </section>

      <section className="subpage-body surface-sage">
        <div className="container">
          <div className="subpage-filter-bar" role="tablist" aria-label="Filter Conditions">
            {[
              { id: 'All', label: `All Conditions (${list.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                className={`location-tab ${filter === tab.id ? 'is-active' : ''}`}
                onClick={() => setFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="pro-spec-grid">
            {filtered.map((spec) => {
              const Icon = SPECIALTY_ICONS[spec.slug] || Stethoscope;
              return (
                <article key={spec.slug} className="pro-spec-card">
                  <div className="pro-spec-card__head-split">
                    <div className="pro-spec-card__head-left">
                      <div className="pro-spec-card__title-group">
                        <div className="subpage-icon-box">
                          <Icon size={18} aria-hidden="true" />
                        </div>
                        <div>
                          <span className="pro-spec-card__code">
                            {spec.code} · {spec.category || 'Specialty Care'}
                          </span>
                          <h2 className="pro-spec-card__name">{spec.name}</h2>
                        </div>
                      </div>
                      <p className="pro-spec-card__tagline">{spec.tagline}</p>
                      <p className="pro-spec-card__desc">{spec.description}</p>
                    </div>

                    <div className="pro-spec-card__visual">
                      <img
                        src={spec.image}
                        alt={`${spec.name} 3D visual`}
                        className="pro-spec-card__img"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = '/images/about-spine-3d.jpg';
                        }}
                      />
                    </div>
                  </div>

                  <div className="pro-spec-card__tags">
                    {spec.conditions.slice(0, 4).map((c) => (
                      <span key={c} className="pro-spec-card__tag">
                        {c}
                      </span>
                    ))}
                  </div>

                  <div className="pro-spec-card__footer">
                    <span className="pro-spec-card__duration">
                      <Clock size={14} aria-hidden="true" /> {spec.duration}
                    </span>
                    <div className="pro-spec-card__actions">
                      <Link
                        to={`/services/${spec.slug}`}
                        className="btn btn-outline-dark pro-spec-card__btn"
                      >
                        View Details
                      </Link>
                      <button
                        type="button"
                        className="btn btn-dark pro-spec-card__btn"
                        onClick={() => openBooking({ specialty: spec.slug })}
                      >
                        Book Visit <ArrowUpRight size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
