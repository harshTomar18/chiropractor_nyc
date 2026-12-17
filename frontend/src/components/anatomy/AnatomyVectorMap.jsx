import { ANATOMY_HOTSPOTS } from '../../config/anatomyHotspots';
import { PAIN_PRESET_MESHES, MESH_TO_REGION } from '../../config/anatomyMapping';
import AnatomyTooltip from './AnatomyTooltip';

/**
 * Interactive Anatomical Skeleton Stage
 * Pairs the studio-lit anatomical skeleton render (/images/human-skeleton.jpg)
 * with aspect-locked, precision-mapped interactive hotspots and #63E5D0 region glow.
 */
export default function AnatomyVectorMap({
  hoveredRegion,
  selectedRegion,
  activePainPreset,
  onHoverRegion,
  onSelectRegion,
  compact = false,
}) {
  const presetRegions = new Set(
    (PAIN_PRESET_MESHES[activePainPreset] || [])
      .map((mesh) => MESH_TO_REGION[mesh])
      .filter(Boolean)
  );

  const isRegionActive = (id) =>
    selectedRegion === id || hoveredRegion === id || presetRegions.has(id);

  // Calibrated percentage coordinates locked to /images/human-skeleton.jpg
  const nodes = [
    { id: 'head', x: 50, y: 12 },
    { id: 'neck', x: 50, y: 21 },
    { id: 'shoulders', x: 37, y: 25.5 },
    { id: 'spine', x: 50, y: 35 },
    { id: 'back', x: 50, y: 44.5 },
    { id: 'arms', x: 68.5, y: 41 },
    { id: 'hips', x: 42, y: 52.5 },
    { id: 'knees', x: 43, y: 72 },
    { id: 'legs', x: 56.5, y: 85 },
  ];

  return (
    <div
      className={`anatomy-vector-wrap ${compact ? 'is-compact' : ''}`}
      onClick={() => onSelectRegion?.(null)}
    >
      <div className="anatomy-skeleton-stage">
        <img
          src="/images/human-skeleton.jpg"
          alt="Interactive Human Skeleton Anatomy"
          className="anatomy-skeleton-img"
          draggable={false}
        />

        {/* Subtle radial highlights over active anatomical regions */}
        {nodes.map((node) => {
          const active = isRegionActive(node.id);
          if (!active) return null;
          return (
            <span
              key={`glow-${node.id}`}
              className="anatomy-region-glow"
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
              aria-hidden="true"
            />
          );
        })}

        {/* Interactive Hotspot Pins */}
        {nodes.map((node) => {
          const spot = ANATOMY_HOTSPOTS[node.id];
          const active = isRegionActive(node.id);
          const locked = selectedRegion === node.id;
          const flipLeft = node.x > 60;

          return (
            <button
              key={node.id}
              type="button"
              className={`anatomy-pin ${active ? 'is-active' : ''} ${locked ? 'is-locked' : ''}`}
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
              aria-label={`Inspect ${spot?.label || node.id}`}
              aria-pressed={locked}
              onMouseEnter={() => onHoverRegion?.(node.id)}
              onMouseLeave={() => onHoverRegion?.(null)}
              onClick={(e) => {
                e.stopPropagation();
                onSelectRegion?.(node.id);
              }}
            >
              <span className="anatomy-pin__dot" />
              <span className="anatomy-pin__pulse" />
              {(hoveredRegion === node.id || locked) && spot && (
                <span
                  className={`anatomy-pin__label ${flipLeft ? 'is-left' : ''}`}
                >
                  {spot.shortLabel}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <AnatomyTooltip regionId={hoveredRegion} locked={Boolean(selectedRegion)} />
    </div>
  );
}
