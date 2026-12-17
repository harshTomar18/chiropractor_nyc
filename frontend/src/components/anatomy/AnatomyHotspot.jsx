import { Html } from '@react-three/drei';

export default function AnatomyHotspot({
  hotspot,
  isHovered,
  isSelected,
  onHover,
  onSelect,
}) {
  const active = isHovered || isSelected;

  return (
    <Html
      position={hotspot.position}
      center
      zIndexRange={[10, 0]}
    >
      <button
        type="button"
        className={`anatomy-hotspot ${active ? 'is-active' : ''} ${isSelected ? 'is-locked' : ''}`}
        aria-label={`Inspect ${hotspot.label}`}
        aria-pressed={isSelected}
        onMouseEnter={() => onHover(hotspot.id)}
        onMouseLeave={() => onHover(null)}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(hotspot.id);
        }}
      >
        <span className="anatomy-hotspot__dot" />
        <span className="anatomy-hotspot__pulse" />
        {active && (
          <span className="anatomy-hotspot__label">{hotspot.shortLabel}</span>
        )}
      </button>
    </Html>
  );
}
