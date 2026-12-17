import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  Activity,
  ArrowRight,
  Bone,
  Hand,
  Mouse,
  Plus,
  RotateCcw,
  User,
} from 'lucide-react';
import { useSiteData } from '../../context/SiteDataContext';
import PainDiscoveryInfoPanel from './PainDiscoveryInfoPanel';
import PainDiscoveryFallback from './PainDiscoveryFallback';
import { REGION_ORDER } from './painDiscoveryConfig';
import './PainDiscoverySection.css';

const PainDiscoveryCanvas = lazy(() => import('./PainDiscoveryCanvas'));

const CMS_FALLBACK_REGIONS = [
  {
    id: 'head-neck',
    label: 'Head and Neck',
    subtitle: 'Cervical Spine & Cranial Alignment',
    summary:
      'Explore how upper cervical tension, forward-head posture, and whiplash affect nerve pathways, tension headaches, and neck mobility.',
    conditions: ['Cervical Disc Herniation', 'Tension Headaches', 'Tech Neck & Posture', 'Whiplash Trauma'],
    symptoms: ['Neck stiffness or limited rotation', 'Headaches from base of skull', 'Tingling into shoulders'],
    specialtySlug: 'neck-pain',
    ctaText: 'Find Chiropractors',
    ctaUrl: '/doctors?specialty=neck-pain',
  },
  {
    id: 'shoulders',
    label: 'Shoulders',
    subtitle: 'Glenohumeral & Rotator Cuff Mechanics',
    summary:
      'Understand how scapular alignment, rotator cuff strain, and joint impingement limit overhead reach and daily comfort.',
    conditions: ['Rotator Cuff Impingement', 'Frozen Shoulder', 'AC Joint Sprain', 'Biceps Tendinitis'],
    symptoms: ['Sharp pain lifting overhead', 'Deep ache around outer shoulder', 'Clicking or weakness'],
    specialtySlug: 'shoulder-pain',
    ctaText: 'Find Chiropractors',
    ctaUrl: '/doctors?specialty=shoulder-pain',
  },
  {
    id: 'upper-back',
    label: 'Upper Back',
    subtitle: 'Thoracic Spine & Scapular Stability',
    summary:
      'See how prolonged desk posture and thoracic joint stiffness create mid-back tightness, rib discomfort, and compensatory neck strain.',
    conditions: ['Thoracic Facet Dysfunction', 'Postural Kyphosis', 'Myofascial Trigger Points', 'Costovertebral Strain'],
    symptoms: ['Tightness between shoulder blades', 'Aching after desk hours', 'Stiffness when twisting'],
    specialtySlug: 'spine-care',
    ctaText: 'Find Chiropractors',
    ctaUrl: '/doctors?specialty=spine-care',
  },
  {
    id: 'lower-back',
    label: 'Lower Back',
    subtitle: 'Lumbar Spine & Sciatic Pathway',
    summary:
      'Discover how lumbar disc pressure, facet joint irritation, and muscular imbalance contribute to localized back pain and radiating sciatica.',
    conditions: ['Lower Back Pain', 'Sciatica', 'Herniated Disc', 'Muscle Strain'],
    symptoms: ['Pain or stiffness', 'Radiating discomfort', 'Reduced mobility'],
    specialtySlug: 'chiropractor',
    ctaText: 'Find Chiropractors',
    ctaUrl: '/doctors?specialty=chiropractor',
  },
  {
    id: 'hips',
    label: 'Hips',
    subtitle: 'Pelvic Alignment & Sacroiliac Joint',
    summary:
      'Learn how pelvic tilt, sacroiliac joint irritation, and deep gluteal tension alter gait mechanics and place extra load on the lower spine.',
    conditions: ['SI Joint Dysfunction', 'Piriformis Syndrome', 'Hip Flexor Impingement', 'Trochanteric Pain'],
    symptoms: ['Deep ache in hip or glute', 'Discomfort standing up', 'Pain radiating to outer thigh'],
    specialtySlug: 'spine-care',
    ctaText: 'Find Chiropractors',
    ctaUrl: '/doctors?specialty=spine-care',
  },
  {
    id: 'arms',
    label: 'Arms',
    subtitle: 'Elbow, Wrist & Upper-Extremity Nerves',
    summary:
      'Explore how repetitive occupational strain and cervical nerve irritation affect elbow tendons, forearm muscles, and wrist function.',
    conditions: ['Tennis & Golfer Elbow', 'Carpal Tunnel Syndrome', 'Ulnar Nerve Entrapment', 'Wrist Strain'],
    symptoms: ['Grip weakness or fatigue', 'Tingling in fingers', 'Tenderness around elbow'],
    specialtySlug: 'pain-management',
    ctaText: 'Find Chiropractors',
    ctaUrl: '/doctors?specialty=pain-management',
  },
  {
    id: 'knees',
    label: 'Knees',
    subtitle: 'Patellofemoral Tracking & Joint Load',
    summary:
      'Understand how hip stability, ankle mobility, and patellar tracking work together to protect knee cartilage during walking and running.',
    conditions: ['Patellofemoral Pain', 'IT Band Syndrome', 'Meniscal Irritation', 'Patellar Tendinitis'],
    symptoms: ['Pain around kneecap', 'Stiffness on stairs', 'Swelling or catching'],
    specialtySlug: 'knee-pain',
    ctaText: 'Find Chiropractors',
    ctaUrl: '/doctors?specialty=knee-pain',
  },
  {
    id: 'legs',
    label: 'Legs',
    subtitle: 'Lower Extremity & Kinetic Chain',
    summary:
      'See how sciatic nerve referral, hamstring tightness, and ankle biomechanics influence leg endurance, balance, and athletic recovery.',
    conditions: ['Sciatic Nerve Referral', 'Hamstring & Calf Strains', 'Achilles Tendinopathy', 'Plantar Fasciitis'],
    symptoms: ['Shooting pain down leg', 'Tightness or cramping', 'Heel or ankle soreness'],
    specialtySlug: 'sports-injuries',
    ctaText: 'Find Chiropractors',
    ctaUrl: '/doctors?specialty=sports-injuries',
  },
];

const REGION_ICONS = {
  'head-neck': User,
  shoulders: Accessibility,
  'upper-back': Bone,
  'lower-back': Bone,
  hips: Activity,
  arms: Hand,
  knees: Activity,
  legs: Activity,
};

function checkWebGL() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export default function PainDiscoverySection() {
  const siteData = useSiteData();

  const cmsSection = useMemo(() => {
    const sections = siteData?.page?.slug === 'home' ? siteData.page.sections || [] : [];
    return sections.find((s) => s.sectionKey === 'pain_discovery' || s.type === 'pain_discovery') || {};
  }, [siteData?.page]);

  const regions = useMemo(() => {
    const raw = cmsSection.items?.length ? cmsSection.items : CMS_FALLBACK_REGIONS;
    return [...raw].sort((a, b) => {
      const ia = REGION_ORDER.indexOf(a.id);
      const ib = REGION_ORDER.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }, [cmsSection.items]);

  const [selectedRegionId, setSelectedRegionId] = useState('lower-back');
  const [hoveredRegionId, setHoveredRegionId] = useState(null);
  const [autoRotate, setAutoRotate] = useState(false);
  const [resetNonce, setResetNonce] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [webglOk, setWebglOk] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setMounted(true);
    setWebglOk(checkWebGL());
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const selectedRegion = useMemo(
    () => (selectedRegionId ? regions.find((r) => r.id === selectedRegionId) || null : null),
    [regions, selectedRegionId]
  );

  if (cmsSection.visible === false) return null;

  const handleSelectRegion = (id) => {
    setSelectedRegionId(id);
    if (id) setAutoRotate(false);
  };

  const handleFullBody = () => {
    setSelectedRegionId(null);
    setHoveredRegionId(null);
    setAutoRotate(true);
    setResetNonce((n) => n + 1);
  };

  const fallbackNode = (
    <PainDiscoveryFallback
      regions={regions}
      hoveredRegion={hoveredRegionId}
      selectedRegion={selectedRegionId}
      onHoverRegion={setHoveredRegionId}
      onSelectRegion={handleSelectRegion}
    />
  );

  return (
    <section id="pain-discovery" className="pd-section">
      <div className="pd-section__glow pd-section__glow--left" aria-hidden="true" />
      <div className="pd-section__glow pd-section__glow--right" aria-hidden="true" />

      <div className="container pd-section__container">
        {/* MAIN 3-COLUMN STAGE */}
        <div className="pd-hero-grid">
          {/* LEFT: HEADING + VERTICAL BODY FILTER LIST */}
          <div className="pd-left">
            <header className="pd-header">
              <h2 className="pd-header__title">
                {cmsSection.heading || 'Understand Your Pain.'}
                <span className="pd-header__accent">
                  {cmsSection.headingAccent || 'Find Your Path.'}
                </span>
              </h2>
              <p className="pd-header__lead">
                {cmsSection.description ||
                  'Explore your body, discover common symptoms and connect with chiropractors.'}
              </p>
            </header>

            <nav className="pd-filter-card" aria-label="Body area selector">
              <button
                type="button"
                className={`pd-filter-btn ${!selectedRegionId ? 'is-active' : ''}`}
                onClick={handleFullBody}
              >
                <User size={16} aria-hidden="true" />
                <span>Full Body</span>
              </button>

              {regions.map((reg) => {
                const Icon = REGION_ICONS[reg.id] || Activity;
                const isActive = selectedRegionId === reg.id;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    className={`pd-filter-btn ${isActive ? 'is-active' : ''}`}
                    onMouseEnter={() => setHoveredRegionId(reg.id)}
                    onMouseLeave={() => setHoveredRegionId(null)}
                    onClick={() => handleSelectRegion(reg.id)}
                    aria-pressed={isActive}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span>{reg.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* CENTER: 3D HOLOGRAPHIC HUMAN MODEL */}
          <div className="pd-stage">
            <button
              type="button"
              className="pd-reset-btn"
              onClick={handleFullBody}
              aria-label="Reset 3D view"
              title="Reset Full Body View"
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>

            <div className="pd-stage__canvas-wrap">
              {mounted && webglOk ? (
                <Suspense fallback={fallbackNode}>
                  <PainDiscoveryCanvas
                    regions={regions}
                    hoveredRegion={hoveredRegionId}
                    selectedRegion={selectedRegionId}
                    onHoverRegion={setHoveredRegionId}
                    onSelectRegion={handleSelectRegion}
                    autoRotate={autoRotate}
                    reducedMotion={reducedMotion}
                    resetNonce={resetNonce}
                    fallback={fallbackNode}
                  />
                </Suspense>
              ) : (
                fallbackNode
              )}
            </div>

            <div className="pd-drag-hint" aria-hidden="true">
              <Mouse size={14} />
              <span>Drag to rotate</span>
            </div>
          </div>

          {/* RIGHT: SPLIT GLASSMORPHISM DETAIL CARD */}
          <div className="pd-right">
            <PainDiscoveryInfoPanel
              region={selectedRegion}
              disclaimer={cmsSection.seoContent}
              defaultCtaText={cmsSection.buttons?.[0]?.text || 'Find Chiropractors'}
              onClose={selectedRegion ? handleFullBody : undefined}
            />
          </div>
        </div>

        {/* BOTTOM STRIP: EXPLORE BY BODY AREA THUMBNAILS + MINI CTA CARD */}
        <div className="pd-bottom-bar">
          <div className="pd-thumbs-wrap">
            <div className="pd-thumbs-heading">
              <span className="pd-thumbs-line" aria-hidden="true" />
              <span>Explore by Body Area</span>
            </div>
            <div className="pd-thumbs-row">
              {regions.map((reg) => {
                const isActive = selectedRegionId === reg.id;
                const thumbImg = reg.image || `/images/pain-discovery/${reg.id}.jpg?v=2`;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    className={`pd-thumb-card ${isActive ? 'is-active' : ''}`}
                    onMouseEnter={() => setHoveredRegionId(reg.id)}
                    onMouseLeave={() => setHoveredRegionId(null)}
                    onClick={() => handleSelectRegion(reg.id)}
                    aria-pressed={isActive}
                  >
                    <img
                      src={thumbImg}
                      alt={reg.label}
                      className="pd-thumb-card__img"
                    />
                    <span className="pd-thumb-card__label">{reg.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pd-mini-cta">
            <div className="pd-mini-cta__top">
              <span className="pd-mini-cta__plus" aria-hidden="true">
                <Plus size={18} />
              </span>
              <p>Get personalized care from top chiropractors in NYC.</p>
            </div>
            <Link to="/doctors" className="pd-mini-cta__btn">
              <span>Find a Chiropractor</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
