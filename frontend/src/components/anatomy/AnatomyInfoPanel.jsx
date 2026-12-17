import { Link } from 'react-router-dom';
import { ArrowUpRight, X, Activity } from 'lucide-react';
import { ANATOMY_SERVICES, PAIN_CATEGORIES } from '../../config/anatomyServices';

export default function AnatomyInfoPanel({
  selectedRegion,
  activePainPreset,
  onClear,
}) {
  const presetInfo = activePainPreset
    ? PAIN_CATEGORIES.find((p) => p.id === activePainPreset)
    : null;
  const regionInfo = selectedRegion ? ANATOMY_SERVICES[selectedRegion] : null;

  if (!regionInfo && !presetInfo) {
    return (
      <div className="anatomy-panel anatomy-panel--idle">
        <div className="anatomy-panel__header">
          <span className="eyebrow">3D Raycast Telemetry</span>
        </div>
        <h3 className="anatomy-panel__title">Select an Anatomical Region</h3>
        <p className="anatomy-panel__desc">
          Hover over the 3D human model or choose a clinical focus on the left to inspect
          targeted conditions, biomechanical protocols, and NYC specialists.
        </p>
        <div className="anatomy-panel__meta">
          <span>
            <Activity size={15} /> Real-time Three.js mesh raycasting
          </span>
        </div>
      </div>
    );
  }

  const title = presetInfo && !regionInfo ? presetInfo.headline : regionInfo.title;
  const eyebrow = presetInfo && !regionInfo ? presetInfo.eyebrow : regionInfo.eyebrow;
  const summary = presetInfo && !regionInfo ? presetInfo.description : regionInfo.summary;
  const items = presetInfo && !regionInfo ? presetInfo.treatments : regionInfo.conditions;
  const specialties = regionInfo ? regionInfo.specialties : [presetInfo.label];
  const serviceSlug = presetInfo && !regionInfo ? presetInfo.serviceSlug : regionInfo.serviceSlug;

  return (
    <div className="anatomy-panel is-active" aria-live="polite">
      <div className="anatomy-panel__header">
        <span className="eyebrow">{eyebrow}</span>
        {selectedRegion && (
          <button
            type="button"
            className="anatomy-panel__close"
            onClick={onClear}
            aria-label="Clear selected anatomical region"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <h3 className="anatomy-panel__title">{title}</h3>
      <p className="anatomy-panel__desc">{summary}</p>

      <div className="anatomy-panel__group">
        <span className="anatomy-panel__label">
          {presetInfo && !regionInfo ? 'Treatment Categories' : 'Related Conditions'}
        </span>
        <ul className="anatomy-panel__tags">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="anatomy-panel__group">
        <span className="anatomy-panel__label">Relevant Specialties</span>
        <div className="anatomy-panel__specialties">
          {specialties.map((spec) => (
            <span key={spec} className="anatomy-panel__spec-pill">
              {spec}
            </span>
          ))}
        </div>
      </div>

      <div className="anatomy-panel__actions">
        <Link to={`/services/${serviceSlug}`} className="btn btn-primary">
          Explore {presetInfo && !regionInfo ? presetInfo.label : regionInfo.serviceName}
          <ArrowUpRight size={16} />
        </Link>
        <Link
          to={`/doctors?specialty=${serviceSlug}`}
          className="btn btn-outline-light"
        >
          Find a Specialist
        </Link>
      </div>
    </div>
  );
}
