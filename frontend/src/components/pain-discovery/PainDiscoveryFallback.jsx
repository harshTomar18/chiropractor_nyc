export default function PainDiscoveryFallback({
  regions,
  hoveredRegion,
  selectedRegion,
  onHoverRegion,
  onSelectRegion,
}) {
  const positions = {
    'head-neck': { top: '12%', left: '50%' },
    shoulders: { top: '24%', left: '34%' },
    'upper-back': { top: '33%', left: '52%' },
    'lower-back': { top: '46%', left: '50%' },
    hips: { top: '54%', left: '39%' },
    arms: { top: '41%', left: '70%' },
    knees: { top: '73%', left: '43%' },
    legs: { top: '86%', left: '57%' },
  };

  return (
    <div className="pd-fallback" role="region" aria-label="Interactive body areas">
      <div className="pd-fallback__aura" aria-hidden="true" />
      <svg
        viewBox="0 0 220 440"
        className="pd-fallback__svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="pdHoloGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#67f7df" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#2dd4bf" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.4" />
          </linearGradient>
        </defs>
        <path
          d="M110,22 C125,22 135,34 135,49 C135,62 126,72 120,76 L122,90 C142,93 162,103 169,122 L182,198 C184,210 175,216 168,210 L152,144 L147,210 C152,235 154,255 148,280 L144,412 C143,422 129,422 127,412 L117,285 L103,285 L93,412 C91,422 77,422 76,412 L72,280 C66,255 68,235 73,210 L68,144 L52,210 C45,216 36,210 38,198 L51,122 C58,103 78,93 98,90 L100,76 C94,72 85,62 85,49 C85,34 95,22 110,22 Z"
          fill="url(#pdHoloGrad)"
          stroke="#5eead4"
          strokeWidth="1.5"
        />
        <line x1="110" y1="68" x2="110" y2="232" stroke="#99f6e4" strokeWidth="2.5" strokeDasharray="4 4" />
      </svg>

      {regions.map((region) => {
        const pos = positions[region.id] || { top: '50%', left: '50%' };
        const isActive = hoveredRegion === region.id || selectedRegion === region.id;
        return (
          <button
            key={region.id}
            type="button"
            className={`pd-fallback__pin ${isActive ? 'is-active' : ''}`}
            style={{ top: pos.top, left: pos.left }}
            onMouseEnter={() => onHoverRegion(region.id)}
            onMouseLeave={() => onHoverRegion(null)}
            onClick={() => onSelectRegion(region.id)}
          >
            <span className="pd-fallback__dot" />
            <span className="pd-fallback__tag">{region.label}</span>
          </button>
        );
      })}
    </div>
  );
}
