import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Info,
  Sparkles,
  X,
} from 'lucide-react';

export default function PainDiscoveryInfoPanel({
  region,
  disclaimer,
  defaultCtaText = 'Find Chiropractors',
  onClose,
}) {
  if (!region) {
    return (
      <aside className="pd-card pd-card--empty" aria-live="polite">
        <span className="pd-card__eyebrow">
          <Sparkles size={14} aria-hidden="true" /> Full Body Overview
        </span>
        <h3 className="pd-card__title">Explore Any Body Area</h3>
        <p className="pd-card__desc">
          Click any glowing point on the 3D holographic model or choose a body area below to
          inspect common conditions, symptoms, and specialized NYC chiropractic care.
        </p>
        <Link to="/doctors" className="pd-emerald-btn">
          <span>{defaultCtaText}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </aside>
    );
  }

  const imageSrc = region.image || `/images/pain-discovery/${region.id}.jpg`;
  const condList = Array.isArray(region.conditions) ? region.conditions.filter(Boolean) : [];
  const ctaUrl = condList.length
    ? `/doctors?conditions=${encodeURIComponent(condList.join(','))}`
    : region.ctaUrl ||
      (region.specialtySlug ? `/doctors?specialty=${region.specialtySlug}` : '/doctors');

  return (
    <aside className="pd-card" aria-live="polite">
      {onClose && (
        <button
          type="button"
          className="pd-card__close"
          onClick={onClose}
          aria-label="Close detail panel"
        >
          <X size={16} />
        </button>
      )}

      <div className="pd-card__media">
        <img
          src={imageSrc}
          alt={`${region.label} 3D anatomical visualization`}
          className="pd-card__img"
          loading="lazy"
        />
        <div className="pd-card__media-glow" aria-hidden="true" />
      </div>

      <div className="pd-card__body">
        <div className="pd-card__head">
          <span className="pd-card__dot" aria-hidden="true" />
          <div>
            <h3 className="pd-card__title">{region.label}</h3>
            <span className="pd-card__sub">Common Conditions</span>
          </div>
        </div>

        <ul className="pd-card__conditions">
          {(region.conditions || []).map((cond) => (
            <li key={cond}>
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>{cond}</span>
            </li>
          ))}
        </ul>

        <div className="pd-card__symptoms-wrap">
          <span className="pd-card__sub-heading">Common Symptoms</span>
          <ul className="pd-card__symptoms">
            {(region.symptoms || []).map((sym) => (
              <li key={sym}>
                <Activity size={14} aria-hidden="true" />
                <span>{sym}</span>
              </li>
            ))}
          </ul>
        </div>

        <Link to={ctaUrl} className="pd-emerald-btn">
          <span>{region.ctaText || defaultCtaText}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>

        <p className="pd-card__disclaimer">
          <Info size={12} aria-hidden="true" />
          <span>
            {disclaimer ||
              'Educational information only — not a medical diagnosis.'}
          </span>
        </p>
      </div>
    </aside>
  );
}
