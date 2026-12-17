import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { REGION_3D_META } from './painDiscoveryConfig';

/**
 * Custom GLSL Holographic Texture Shader:
 * - Keys out the dark studio background smoothly using luminance -> alpha
 * - Adds subtle animated holographic scanlines & cyan-emerald rim luminescence
 */
function createHoloBodyShader(texture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: texture },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uTexture;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec4 tex = texture2D(uTexture, vUv);
        float lum = max(tex.r, max(tex.g, tex.b));
        float edgeFadeX = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float edgeFadeY = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
        float alpha = smoothstep(0.055, 0.28, lum) * edgeFadeX * edgeFadeY;
        float scan = 0.94 + 0.06 * sin(vUv.y * 140.0 - uTime * 2.2);
        vec3 col = tex.rgb * (1.12 * scan);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/**
 * Floating 3D Hotspot Marker + Leader Line + Label
 */
function HotspotNode({ region, meta, isHovered, isSelected, onHover, onSelect }) {
  const active = isHovered || isSelected;

  return (
    <Html position={meta.hotspotPos} zIndexRange={[12, 0]}>
      <div
        className={`pd-hotspot ${meta.labelSide === 'left' ? 'is-left' : 'is-right'} ${
          active ? 'is-active' : ''
        } ${isSelected ? 'is-selected' : ''}`}
      >
        <button
          type="button"
          className="pd-hotspot__dot-btn"
          aria-label={`Select ${region.label}`}
          aria-pressed={isSelected}
          onMouseEnter={() => onHover(region.id)}
          onMouseLeave={() => onHover(null)}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(region.id);
          }}
        >
          <span className="pd-hotspot__pulse" />
          <span className="pd-hotspot__core" />
        </button>

        {active && (
          <div className="pd-hotspot__branch">
            <span className="pd-hotspot__line" aria-hidden="true" />
            <button
              type="button"
              className="pd-hotspot__pill"
              onMouseEnter={() => onHover(region.id)}
              onMouseLeave={() => onHover(null)}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(region.id);
              }}
            >
              <span className="pd-hotspot__pill-title">{region.label}</span>
              <span className="pd-hotspot__pill-sub">Click to explore</span>
            </button>
          </div>
        )}
      </div>
    </Html>
  );
}

/**
 * Interactive 3D Hit Zones + Warm Amber-Orange Pain Glow
 */
function RegionHighlightZone({ regionId, meta, isHovered, isSelected, onHover, onSelect }) {
  const glowRef = useRef();

  useFrame((state) => {
    if (!glowRef.current) return;
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 3.6) * 0.14;
    glowRef.current.scale.setScalar(pulse);
  });

  return (
    <group>
      {meta.hitZones.map((zone, i) => (
        <mesh
          key={`${regionId}-zone-${i}`}
          position={zone.pos}
          scale={zone.scale}
          rotation={[0, 0, zone.rotZ || 0]}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
            onHover(regionId);
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'auto';
            onHover(null);
          }}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(regionId);
          }}
        >
          <sphereGeometry args={[1, 16, 16]} />
          <meshBasicMaterial
            color="#2dd4bf"
            transparent
            opacity={isHovered && !isSelected ? 0.16 : 0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}

      {(isSelected || isHovered) && (
        <group ref={glowRef} position={meta.hotspotPos}>
          <mesh>
            <sphereGeometry args={[isSelected ? 0.095 : 0.07, 20, 20]} />
            <meshBasicMaterial
              color="#f97316"
              transparent
              opacity={isSelected ? 0.38 : 0.25}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[isSelected ? 0.036 : 0.025, 16, 16]} />
            <meshBasicMaterial
              color="#fdba74"
              transparent
              opacity={0.62}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

/**
 * Ambient Floating Holographic Particles
 */
function HolographicParticles({ reducedMotion }) {
  const pointsRef = useRef();

  const { geometry, texture } = useMemo(() => {
    const count = 140;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.75 + Math.random() * 1.35;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 3.4;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(216, 255, 247, 1)');
    grad.addColorStop(0.35, 'rgba(62, 240, 208, 0.75)');
    grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    return { geometry: geo, texture: tex };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      texture.dispose();
    };
  }, [geometry, texture]);

  useFrame((state) => {
    if (!pointsRef.current || reducedMotion) return;
    pointsRef.current.rotation.y = state.clock.elapsedTime * 0.04;
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        map={texture}
        size={0.055}
        transparent
        opacity={0.75}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function HolographicHumanModel({
  regions,
  hoveredRegion,
  selectedRegion,
  onHoverRegion,
  onSelectRegion,
  autoRotate,
  reducedMotion,
}) {
  const rootRef = useRef();
  const bodyTexture = useLoader(THREE.TextureLoader, '/images/pain-discovery/full-body-skeleton.jpg');
  const holoMat = useMemo(() => createHoloBodyShader(bodyTexture), [bodyTexture]);

  useEffect(() => {
    return () => {
      holoMat.dispose();
    };
  }, [holoMat]);

  useFrame((state, delta) => {
    holoMat.uniforms.uTime.value = state.clock.elapsedTime;
    if (!rootRef.current) return;

    const targetRotY =
      autoRotate && !selectedRegion
        ? Math.sin(state.clock.elapsedTime * 0.35) * 0.16
        : state.pointer.x * 0.14;
    const targetRotX = -state.pointer.y * 0.05;

    if (!reducedMotion) {
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        targetRotY,
        Math.min(1, delta * 3.5)
      );
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        targetRotX,
        Math.min(1, delta * 3.5)
      );
      rootRef.current.position.y = Math.sin(state.clock.elapsedTime * 1.1) * 0.015;
    }
  });

  return (
    <group>
      <HolographicParticles reducedMotion={reducedMotion} />

      <group ref={rootRef} position={[0, 0.02, 0]}>
        {/* Hyper-Realistic Holographic Skeleton Plane */}
        <mesh position={[0, 0, 0]} material={holoMat}>
          <planeGeometry args={[2.05, 3.65]} />
        </mesh>

        {/* Subtle Secondary Depth Ghost Layer for 3D Parallax */}
        <mesh position={[0, 0, -0.05]} material={holoMat}>
          <planeGeometry args={[2.05, 3.65]} />
        </mesh>

        {/* 8 Interactive Anatomical Hit Zones + Amber Pain Glow + Hotspots */}
        {regions.map((region) => {
          const meta = REGION_3D_META[region.id];
          if (!meta) return null;
          return (
            <group key={region.id}>
              <RegionHighlightZone
                regionId={region.id}
                meta={meta}
                isHovered={hoveredRegion === region.id}
                isSelected={selectedRegion === region.id}
                onHover={onHoverRegion}
                onSelect={onSelectRegion}
              />
              <HotspotNode
                region={region}
                meta={meta}
                isHovered={hoveredRegion === region.id}
                isSelected={selectedRegion === region.id}
                onHover={onHoverRegion}
                onSelect={onSelectRegion}
              />
            </group>
          );
        })}
      </group>
    </group>
  );
}
