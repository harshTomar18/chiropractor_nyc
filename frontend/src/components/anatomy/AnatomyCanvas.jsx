import { Component, Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import AnatomyModel from './AnatomyModel';
import AnatomyHotspot from './AnatomyHotspot';
import AnatomyController from './AnatomyController';
import AnatomyTooltip from './AnatomyTooltip';
import AnatomyVectorMap from './AnatomyVectorMap';
import { ANATOMY_HOTSPOTS } from '../../config/anatomyHotspots';
import './AnatomyCanvas.css';

class ModelErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function isWebGLAvailable() {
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

export default function AnatomyCanvas({
  modelUrl = '/models/human-anatomy.glb',
  hoveredRegion,
  selectedRegion,
  activePainPreset,
  onHoverRegion,
  onSelectRegion,
  showHotspots = true,
  allowOrbit = false,
  compact = false,
  scrollProgress = 0,
}) {
  const [webglSupported] = useState(() => isWebGLAvailable());
  const [hasExternalModel, setHasExternalModel] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(modelUrl, { method: 'HEAD' })
      .then((res) => {
        if (!cancelled && res.ok) {
          const contentType = res.headers.get('content-type') || '';
          if (!contentType.includes('text/html')) {
            setHasExternalModel(true);
          }
        }
      })
      .catch(() => {
        // No external GLB supplied yet; interactive vector anatomy remains active.
      });
    return () => {
      cancelled = true;
    };
  }, [modelUrl]);

  // If no external .glb is supplied or WebGL is unavailable, render the clean interactive vector anatomy map
  if (!hasExternalModel || !webglSupported) {
    return (
      <AnatomyVectorMap
        hoveredRegion={hoveredRegion}
        selectedRegion={selectedRegion}
        activePainPreset={activePainPreset}
        onHoverRegion={onHoverRegion}
        onSelectRegion={onSelectRegion}
        compact={compact}
      />
    );
  }

  return (
    <div className={`anatomy-canvas-wrap ${compact ? 'is-compact' : ''}`}>
      <ModelErrorBoundary
        fallback={
          <AnatomyVectorMap
            hoveredRegion={hoveredRegion}
            selectedRegion={selectedRegion}
            activePainPreset={activePainPreset}
            onHoverRegion={onHoverRegion}
            onSelectRegion={onSelectRegion}
            compact={compact}
          />
        }
      >
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0.05, 5.9], fov: 38, near: 0.1, far: 50 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onPointerMissed={() => onSelectRegion?.(null)}
        >
          <ambientLight intensity={0.55} />
          <directionalLight position={[4, 6, 5]} intensity={1.35} color="#F2F0E9" />
          <directionalLight position={[-4, 3, -3]} intensity={0.85} color="#63E5D0" />
          <pointLight position={[0, -2.5, 2.5]} intensity={0.6} color="#8BCFC7" />

          <AnatomyController
            selectedRegion={selectedRegion}
            activePainPreset={activePainPreset}
            reducedMotion={reducedMotion}
            compact={compact}
          />

          <Suspense fallback={null}>
            <AnatomyModel
              modelUrl={modelUrl}
              hoveredRegion={hoveredRegion}
              selectedRegion={selectedRegion}
              activePainPreset={activePainPreset}
              onHoverRegion={onHoverRegion}
              onSelectRegion={onSelectRegion}
              scrollProgress={scrollProgress}
              reducedMotion={reducedMotion}
            />
          </Suspense>

          {showHotspots &&
            Object.values(ANATOMY_HOTSPOTS).map((spot) => (
              <AnatomyHotspot
                key={spot.id}
                hotspot={spot}
                isHovered={hoveredRegion === spot.id}
                isSelected={selectedRegion === spot.id}
                onHover={onHoverRegion}
                onSelect={onSelectRegion}
              />
            ))}

          {allowOrbit && (
            <OrbitControls
              enableZoom={false}
              enablePan={false}
              minPolarAngle={Math.PI * 0.25}
              maxPolarAngle={Math.PI * 0.72}
              rotateSpeed={0.55}
            />
          )}
        </Canvas>
      </ModelErrorBoundary>

      <AnatomyTooltip regionId={hoveredRegion} locked={Boolean(selectedRegion)} />
    </div>
  );
}
