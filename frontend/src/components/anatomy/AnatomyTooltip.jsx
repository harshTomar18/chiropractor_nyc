import { ANATOMY_SERVICES } from '../../config/anatomyServices';

export default function AnatomyTooltip({ regionId, locked }) {
  if (!regionId || locked) return null;
  const info = ANATOMY_SERVICES[regionId];
  if (!info) return null;

  return (
    <div className="anatomy-tooltip" role="status" aria-live="polite">
      <span className="anatomy-tooltip__eyebrow">{info.eyebrow}</span>
      <strong className="anatomy-tooltip__title">{info.title}</strong>
      <span className="anatomy-tooltip__hint">Click region to inspect &amp; lock</span>
    </div>
  );
}
