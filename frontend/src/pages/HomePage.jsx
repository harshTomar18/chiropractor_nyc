import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import AISymptomSection from '../components/ai/AISymptomSection';
import MagneticButton from '../components/common/MagneticButton';
import { triggerGlassShatter } from '../components/common/GlassShatterTransition';
import ClinicGoogleMap from '../components/common/ClinicGoogleMap';
import Doctor3DSlider from '../components/doctors/Doctor3DSlider';
import PainDiscoverySection from '../components/pain-discovery/PainDiscoverySection';
import { useBookingModal } from '../context/BookingContext';
import { useSiteData } from '../context/SiteDataContext';
import {
  NETWORK_STATS,
  TESTIMONIALS,
} from '../data/healthcareData';
import { useRevealOnScroll } from '../hooks/useRevealOnScroll';
import './HomePage.css';

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Discover your condition.',
    body: 'Interact with our 3D musculoskeletal model to pinpoint where pain originates and see how connected joints and nerves behave.',
  },
  {
    step: '02',
    title: 'Find the right specialist.',
    body: 'Match directly with board-certified NYC chiropractors, sports physicians, and spine rehabilitation experts by neighborhood.',
  },
  {
    step: '03',
    title: 'Get professional evaluation.',
    body: 'Experience an unhurried, 45-minute orthopedic, neurological, and biomechanical evaluation at any Manhattan or Brooklyn clinic.',
  },
  {
    step: '04',
    title: 'Explore treatment options.',
    body: 'Receive a clear, non-surgical care roadmap combining precision adjustments, decompression, and progressive loading.',
  },
];

export default function HomePage() {
  useRevealOnScroll();
  const navigate = useNavigate();
  const { openBooking } = useBookingModal();
  const siteData = useSiteData();

  const doctors = siteData?.doctors || [];
  const specialties = siteData?.specialties || [];
  const locations = siteData?.locations || [];

  const secMap = useMemo(() => {
    const map = {};
    (siteData?.page?.slug === 'home' ? siteData.page.sections || [] : []).forEach((s) => {
      map[s.sectionKey || s.type] = s;
    });
    return map;
  }, [siteData?.page]);

  const heroSec = secMap.hero || {};
  const doctorsSec = secMap.doctors_slider || {};
  const specsSec = secMap.specialties_grid || {};
  const journeySec = secMap.journey_steps || {};
  const networkSec = secMap.network_stats || {};
  const locSec = secMap.locations_map || {};
  const testSec = secMap.testimonials || {};
  const ctaSec = secMap.final_cta || {};

  const journeyItems = journeySec.items?.length ? journeySec.items : JOURNEY_STEPS;
  const networkItems = networkSec.items?.length ? networkSec.items : NETWORK_STATS;
  const testimonialItems = testSec.items?.length ? testSec.items : TESTIMONIALS;

  // Interactive NYC Location Map state
  const [activeLocationSlug, setActiveLocationSlug] = useState(locations[0]?.slug || 'midtown-manhattan');
  const doctorSliderRef = useRef(null);

  const activeLocation = useMemo(
    () => locations.find((l) => l.slug === activeLocationSlug) || locations[0] || {},
    [activeLocationSlug, locations]
  );

  return (
    <main id="main-content">
      {/* SECTION 1: HERO */}
      {heroSec.visible !== false && (
      <section className="hero surface-ivory">
        <div className="container hero__grid">
          <div className="hero__content">
            <span className="eyebrow eyebrow--dark">
              {heroSec.eyebrow || 'New York City · Chiropractor NYC'}
            </span>
            <h1 className="hero__title">
              {heroSec.heading || 'Your Health.'}
              <br />
              <span className="editorial-serif hero__title-accent">
                {heroSec.headingAccent || 'Understood Beyond Symptoms.'}
              </span>
            </h1>
            <p className="hero__subtitle">
              {heroSec.description ||
                'Discover trusted specialists, understand your condition, and access personalized healthcare through a more connected medical experience.'}
            </p>
            <div className="hero__actions">
              <MagneticButton>
                <Link
                  to={heroSec.buttons?.[0]?.url || '/doctors'}
                  className="btn btn-dark"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    const targetUrl = heroSec.buttons?.[0]?.url || '/doctors';
                    triggerGlassShatter({
                      event: e,
                      onNavigate: () => navigate(targetUrl),
                    });
                  }}
                >
                  {heroSec.buttons?.[0]?.text || 'Find a Specialist'}
                  <ArrowUpRight size={16} />
                </Link>
              </MagneticButton>
              <a href={heroSec.buttons?.[1]?.url || '#anatomy-explorer'} className="btn btn-outline-dark">
                {heroSec.buttons?.[1]?.text || 'AI Symptom Match'}
                <Sparkles size={16} />
              </a>
            </div>
          
          </div>

          <div className="hero__visual">
            <div className="hero__image-frame">
              <img
                src={
                  heroSec.images?.[0]?.url &&
                  heroSec.images[0].url !== '/herosection.png' &&
                  heroSec.images[0].url !== '/images/hero-spine-sculpture.jpg'
                    ? heroSec.images[0].url
                    : '/newherosection.png'
                }
                alt={heroSec.images?.[0]?.alt || 'Chiropractor NYC precision spine and musculoskeletal care'}
                className="hero__image"
                loading="eager"
              />
              <div className="hero__image-overlay" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>
      )}

      {/* SECTION 2: AI CLINICAL TRIAGE & NEAREST DOCTOR MATCHER */}
      <AISymptomSection />

      {/* SECTION 3: FIND YOUR DOCTOR */}
      <section id="find-doctor" className="doctors-section surface-ivory">
        <div className="container">
          <div className="doctors-section__header reveal">
            <div>
              <span className="eyebrow eyebrow--dark">{doctorsSec.eyebrow || 'Board-Certified Specialists'}</span>
              <h2 className="section-title section-title--dark">
                {doctorsSec.heading || 'Find Your NYC Doctor.'}
              </h2>
            </div>
            <div className="doctors-section__header-actions">
              <Link
                to={doctorsSec.buttons?.[0]?.url || '/doctors'}
                className="btn btn-dark"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  const targetUrl = doctorsSec.buttons?.[0]?.url || '/doctors';
                  triggerGlassShatter({
                    event: e,
                    onNavigate: () => navigate(targetUrl),
                  });
                }}
              >
                {doctorsSec.buttons?.[0]?.text || 'View Full Directory'}
                <ArrowUpRight size={15} />
              </Link>
              <div className="doctors-section__arrows" aria-label="Specialist slider controls">
                <button
                  type="button"
                  className="doc-slider-3d__nav"
                  onClick={() => doctorSliderRef.current?.prev()}
                  aria-label="Previous specialist"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  className="doc-slider-3d__nav"
                  onClick={() => doctorSliderRef.current?.next()}
                  aria-label="Next specialist"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </div>

          <Doctor3DSlider
            doctors={doctors}
            sliderRef={doctorSliderRef}
            showControls={false}
          />
        </div>
      </section>

      {/* SECTION 4: INTERACTIVE 3D PAIN DISCOVERY */}
      <PainDiscoverySection />

      {/* SECTION 4: SPECIALTIES (WARM IVORY EDITORIAL ASYMMETRY) */}
      <section className="specialties surface-ivory">
        <div className="container">
          <div className="specialties__header reveal">
            <div>
              <span className="eyebrow eyebrow--dark">{specsSec.eyebrow || 'Clinical Specialties'}</span>
              <h2 className="section-title section-title--dark">
                {specsSec.heading || 'Precision Care Across Every Kinetic Chain.'}
              </h2>
            </div>
            <p className="section-lead section-lead--dark">
              {specsSec.description ||
                'Each specialty is built around root-cause biomechanical diagnostics rather than temporary symptom masking.'}
            </p>
          </div>

          <div className="specialties__grid">
            {specialties.map((spec) => (
              <article key={spec.slug} className="specialty-card reveal">
                <div className="specialty-card__content">
                  <div className="specialty-card__top">
                    <span className="specialty-card__code">
                      {spec.code} · {spec.category || 'Specialty Care'}
                    </span>
                    <h3>{spec.name}</h3>
                    <p className="specialty-card__tagline">{spec.tagline}</p>
                  </div>

                  <p className="specialty-card__desc">{spec.description}</p>

                  <ul className="specialty-card__conditions">
                    {spec.conditions.slice(0, 3).map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>

                  <Link
                    to={`/services/${spec.slug}`}
                    className="btn btn-outline-dark specialty-card__cta"
                  >
                    Explore {spec.name}
                    <ArrowUpRight size={15} />
                  </Link>
                </div>

                <div className="specialty-card__stage">
                  <img
                    src={spec.image}
                    alt={`${spec.name} 3D clinical visual`}
                    className="specialty-card__img"
                    loading="lazy"
                  />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: HOW WE HELP */}
      <section className="journey surface-sage">
        <div className="container">
          <div className="journey__top-split reveal">
            <div className="journey__header">
              <span className="eyebrow eyebrow--dark">{journeySec.eyebrow || 'The Patient Journey'}</span>
              <h2 className="section-title section-title--dark">
                {journeySec.heading || 'From First Signal to Lasting Recovery.'}
              </h2>
              <p className="section-lead section-lead--dark" style={{ marginTop: '1rem' }}>
                {journeySec.description ||
                  'Every patient follows a structured, four-stage clinical pathway designed to pinpoint root causes and eliminate guesswork.'}
              </p>
            </div>
            <div className="journey__visual">
              <img
                src={journeySec.images?.[0]?.url || '/hero%20section%20image.jpg'}
                alt={journeySec.images?.[0]?.alt || '3D clinical spine evaluation at Chiropractor NYC'}
                className="journey__img"
                loading="lazy"
              />
            </div>
          </div>

          <div className="journey__grid">
            {journeyItems.map((item) => (
              <div key={item.step} className="journey-step reveal">
                <span className="journey-step__num">{item.step}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: HEALTHCARE NETWORK */}
      <section className="network surface-dark-alt">
        <div className="container network__grid">
          <div className="network__intro reveal">
            <span className="eyebrow">{networkSec.eyebrow || 'Connected Clinical Network'}</span>
            <h2 className="section-title">
              {networkSec.heading || 'An Integrated Chiropractor NYC Ecosystem Across New York.'}
            </h2>
            <p className="section-lead">
              {networkSec.description ||
                'Every Chiropractor NYC clinic shares unified 3D diagnostic records, orthopedic imaging protocols, and collaborative care between chiropractors, doctors of physical therapy, and sports specialists.'}
            </p>
          </div>
          <div className="network__stats">
            {networkItems.map((stat) => (
              <div key={stat.label} className="network-stat reveal">
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7: INTERACTIVE NYC LOCATIONS */}
      <section className="locations surface-ivory">
        <div className="container">
          <div className="locations__header reveal">
            <span className="eyebrow eyebrow--dark">{locSec.eyebrow || 'New York Metro Clinics'}</span>
            <h2 className="section-title section-title--dark">
              {locSec.heading || 'Eight Architectural Clinics Designed for Calm Recovery.'}
            </h2>
          </div>

          <div className="locations__grid">
            <div className="locations__map reveal" aria-label="Interactive NYC Clinic Google Map">
              <ClinicGoogleMap location={activeLocation} />
            </div>

            <div className="locations__detail reveal">
              <div className="locations__tabs">
                {locations.map((loc) => (
                  <button
                    key={loc.slug}
                    type="button"
                    className={`location-tab ${loc.slug === activeLocation.slug ? 'is-active' : ''}`}
                    onClick={() => setActiveLocationSlug(loc.slug)}
                  >
                    {loc.name}
                  </button>
                ))}
              </div>

              <div className="location-card">
                <span className="eyebrow eyebrow--dark">{activeLocation.borough}</span>
                <h3>{activeLocation.name} Clinic</h3>
                <p className="location-card__address">{activeLocation.address}</p>
                <p className="location-card__meta">
                  <strong>Hours:</strong> {activeLocation.hours}
                </p>
                <p className="location-card__meta">
                  <strong>Transit:</strong> {activeLocation.transit}
                </p>
                <ul className="location-card__highlights">
                  {activeLocation.highlights.map((h) => (
                    <li key={h}>
                      <CheckCircle2 size={15} /> {h}
                    </li>
                  ))}
                </ul>
                <div className="location-card__actions">
                  <Link
                    to={`/locations/${activeLocation.slug}`}
                    className="btn btn-outline-dark"
                  >
                    Clinic Details
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 8: PATIENT EXPERIENCE */}
      <section className="testimonials surface-ivory">
        <div className="container">
          <div className="testimonials__header reveal">
            <span className="eyebrow eyebrow--dark">{testSec.eyebrow || 'Patient Experience'}</span>
            <h2 className="section-title section-title--dark">
              {testSec.heading || 'Measured Outcomes. Human Stories.'}
            </h2>
          </div>

          <div className="testimonials__grid">
            {testimonialItems.map((item) => (
              <blockquote key={item.author} className="testimonial-card reveal">
                <Sparkles size={18} className="testimonial-card__icon" aria-hidden="true" />
                <p className="editorial-serif testimonial-card__quote">
                  &ldquo;{item.quote}&rdquo;
                </p>
                <footer className="testimonial-card__footer">
                  <strong>{item.author}</strong>
                  <span>{item.detail}</span>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 9: FINAL CTA */}
      <section className="final-cta surface-dark">
        <div className="container final-cta__grid reveal">
          <div className="final-cta__content">
            <span className="eyebrow">{ctaSec.eyebrow || 'Begin Your Evaluation'}</span>
            <h2 className="final-cta__title">
              {ctaSec.heading || 'Better Care Begins With'}{' '}
              <span className="editorial-serif final-cta__accent">
                {ctaSec.headingAccent || 'Understanding.'}
              </span>
            </h2>
            <p className="final-cta__desc">
              {ctaSec.description ||
                'Book an unhurried 45-minute biomechanical and spinal evaluation at any of our NYC clinics. Leave your first visit with a clear root-cause diagnosis, imaging review, and a personalized non-surgical recovery roadmap.'}
            </p>

            <ul className="final-cta__highlights">
              <li>
                <Clock size={17} aria-hidden="true" />
                <div>
                  <strong>45-Minute Root-Cause Evaluation</strong>
                  <span>Comprehensive orthopedic, neurological, and movement screening.</span>
                </div>
              </li>
              <li>
                <MapPin size={17} aria-hidden="true" />
                <div>
                  <strong>Same-Day &amp; Next-Day NYC Appointments</strong>
                  <span>Midtown, Tribeca, Upper East Side, Williamsburg &amp; beyond.</span>
                </div>
              </li>
              <li>
                <ShieldCheck size={17} aria-hidden="true" />
                <div>
                  <strong>Insurance, No-Fault &amp; Workers&rsquo; Comp Ready</strong>
                  <span>Seamless verification and coordinated specialist documentation.</span>
                </div>
              </li>
            </ul>

            <div className="final-cta__actions">
              <MagneticButton>
                <Link
                  to="/doctors"
                  className="btn btn-primary"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    triggerGlassShatter({
                      event: e,
                      onNavigate: () => navigate('/doctors'),
                    });
                  }}
                >
                  Find Your Specialist
                  <ArrowUpRight size={16} />
                </Link>
              </MagneticButton>
            </div>
          </div>

          <div className="final-cta__visual">
            <div className="final-cta__media-card">
              <img
                src="/images/specialty-care-3d.jpg"
                alt="3D biomechanical joint and spine care precision model"
                className="final-cta__img"
                loading="lazy"
              />
              <div className="final-cta__telemetry">
                <div>
                  <strong>96%</strong>
                  <span>Non-Surgical Recovery</span>
                </div>
                <div>
                  <strong>4.9★</strong>
                  <span>Patient Satisfaction</span>
                </div>
                <div>
                  <strong>45 min</strong>
                  <span>1-on-1 Evaluation</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
