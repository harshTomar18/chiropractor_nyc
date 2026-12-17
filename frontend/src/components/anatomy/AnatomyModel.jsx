import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import {
  PAIN_PRESET_MESHES,
  resolveRegionFromMeshName,
} from '../../config/anatomyMapping';
import {
  ANATOMY_HOTSPOTS,
  HIGHLIGHT_COLORS,
} from '../../config/anatomyHotspots';

const HOVER_EMISSIVE = new THREE.Color(HIGHLIGHT_COLORS.hoverEmissive);
const LOCKED_EMISSIVE = new THREE.Color(HIGHLIGHT_COLORS.lockedEmissive);
const ZERO_EMISSIVE = new THREE.Color('#000000');

/**
 * External GLB/GLTF Loader (Priority 1 & Priority 2)
 * Maps named meshes via anatomyMapping.js; falls back to invisible raycastable
 * interaction zones if the supplied model has no individually named meshes.
 */
function ExternalGLBAnatomy({
  modelUrl,
  hoveredRegion,
  selectedRegion,
  activePainPreset,
  onHoverRegion,
  onSelectRegion,
}) {
  const { scene } = useGLTF(modelUrl);
  const clonedScene = useMemo(() => scene.clone(true), [scene]);
  const [hasNamedMeshes, setHasNamedMeshes] = useState(false);

  const presetMeshes = useMemo(() => {
    if (!activePainPreset) return new Set();
    return new Set(PAIN_PRESET_MESHES[activePainPreset] || []);
  }, [activePainPreset]);

  useEffect(() => {
    let foundNamed = false;
    clonedScene.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          child.material = child.material.clone();
        }
        if (resolveRegionFromMeshName(child.name)) {
          foundNamed = true;
        }
      }
    });
    setHasNamedMeshes(foundNamed);

    return () => {
      clonedScene.traverse((child) => {
        if (child.isMesh) {
          child.geometry?.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material?.dispose();
          }
        }
      });
    };
  }, [clonedScene]);

  useFrame((_, delta) => {
    const step = Math.min(1, delta * 8);
    clonedScene.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const nameLower = child.name.toLowerCase();
      const region = resolveRegionFromMeshName(child.name);
      const isHighlighted =
        (region && (region === selectedRegion || region === hoveredRegion)) ||
        presetMeshes.has(nameLower);

      if (child.material.emissive) {
        const targetEmissive =
          region === selectedRegion
            ? LOCKED_EMISSIVE
            : isHighlighted
              ? HOVER_EMISSIVE
              : ZERO_EMISSIVE;
        child.material.emissive.lerp(targetEmissive, step);
        child.material.emissiveIntensity = THREE.MathUtils.lerp(
          child.material.emissiveIntensity || 0,
          isHighlighted ? (region === selectedRegion ? 0.85 : 0.55) : 0,
          step
        );
      }
    });
  });

  return (
    <group
      onPointerOver={(e) => {
        e.stopPropagation();
        const region = resolveRegionFromMeshName(e.object.name);
        if (region) {
          document.body.style.cursor = 'pointer';
          onHoverRegion(region);
        }
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'auto';
        onHoverRegion(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        const region = resolveRegionFromMeshName(e.object.name);
        if (region) {
          onSelectRegion(region);
        }
      }}
    >
      <primitive object={clonedScene} />
      {!hasNamedMeshes &&
        Object.values(ANATOMY_HOTSPOTS).map((spot) => (
          <mesh
            key={spot.id}
            position={spot.fallbackZone.position}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverRegion(spot.id);
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onHoverRegion(null);
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelectRegion(spot.id);
            }}
          >
            <sphereGeometry args={[spot.fallbackZone.radius, 16, 16]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        ))}
    </group>
  );
}

/**
 * Main AnatomyModel wrapper (used when an external .glb model is present)
 */
export default function AnatomyModel({
  modelUrl = '/models/human-anatomy.glb',
  hoveredRegion,
  selectedRegion,
  activePainPreset,
  onHoverRegion,
  onSelectRegion,
  scrollProgress = 0,
  reducedMotion = false,
}) {
  const groupRef = useRef();
  const { pointer } = useThree();

  useFrame((state, delta) => {
    if (!groupRef.current || reducedMotion) return;

    const t = state.clock.getElapsedTime();
    const step = Math.min(1, delta * 4);

    const floatY = Math.sin(t * 1.1) * 0.028;
    const targetRotY = pointer.x * 0.26 + Math.sin(t * 0.35) * 0.07;
    const targetRotX = -pointer.y * 0.06;

    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      floatY - scrollProgress * 0.08,
      step
    );
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      targetRotY,
      step
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      targetRotX,
      step
    );
  });

  return (
    <group ref={groupRef}>
      <ExternalGLBAnatomy
        modelUrl={modelUrl}
        hoveredRegion={hoveredRegion}
        selectedRegion={selectedRegion}
        activePainPreset={activePainPreset}
        onHoverRegion={onHoverRegion}
        onSelectRegion={onSelectRegion}
      />
    </group>
  );
}
