import { Component, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import HolographicHumanModel from './HolographicHumanModel';
import { DEFAULT_CAMERA, REGION_3D_META } from './painDiscoveryConfig';

class WebGLErrorBoundary extends Component {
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

/**
 * Smooth Camera Rig that glides toward the selected body area when clicked,
 * and hands control back smoothly to OrbitControls when the user drags.
 */
function CameraRig({ selectedRegion, controlsRef, resetNonce }) {
  const { camera } = useThree();
  const desiredPos = useRef(new THREE.Vector3(...DEFAULT_CAMERA.position));
  const desiredTarget = useRef(new THREE.Vector3(...DEFAULT_CAMERA.target));
  const isTransitioning = useRef(false);

  useEffect(() => {
    const meta = selectedRegion ? REGION_3D_META[selectedRegion] : null;
    if (meta) {
      desiredPos.current.set(...meta.cameraPosition);
      desiredTarget.current.set(...meta.cameraTarget);
    } else {
      desiredPos.current.set(...DEFAULT_CAMERA.position);
      desiredTarget.current.set(...DEFAULT_CAMERA.target);
    }
    isTransitioning.current = true;
  }, [selectedRegion, resetNonce]);

  useFrame((_, delta) => {
    if (!isTransitioning.current || !controlsRef.current) return;
    const step = Math.min(1, delta * 3.8);
    camera.position.lerp(desiredPos.current, step);
    controlsRef.current.target.lerp(desiredTarget.current, step);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.03 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.03
    ) {
      isTransitioning.current = false;
    }
  });

  return null;
}

export default function PainDiscoveryCanvas({
  regions,
  hoveredRegion,
  selectedRegion,
  onHoverRegion,
  onSelectRegion,
  autoRotate,
  reducedMotion,
  resetNonce,
  fallback,
}) {
  const controlsRef = useRef();

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <Canvas
        dpr={[1, 1.75]}
        camera={{
          position: DEFAULT_CAMERA.position,
          fov: 38,
          near: 0.1,
          far: 40,
        }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        onPointerMissed={() => onSelectRegion(null)}
      >
        {/* Emerald, Cyan & Soft White Studio Lighting */}
        <ambientLight intensity={0.45} color="#b2f5ea" />
        <directionalLight position={[3, 5, 4]} intensity={1.3} color="#e6fffa" />
        <directionalLight position={[-4, 2, -3]} intensity={0.95} color="#2dd4bf" />
        <pointLight position={[0, -1.6, 2.2]} intensity={1.1} color="#10b981" distance={7} />
        <pointLight position={[0, 2.2, -1.5]} intensity={0.8} color="#67f7df" distance={7} />

        {/* Holographic Base & Orbital Scanner Rings */}
        <mesh position={[0, -1.68, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.52, 0.56, 64]} />
          <meshBasicMaterial color="#67f7df" transparent opacity={0.55} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -1.69, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.78, 0.81, 64]} />
          <meshBasicMaterial color="#2dd4bf" transparent opacity={0.35} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -1.7, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.08, 1.1, 64]} />
          <meshBasicMaterial color="#10b981" transparent opacity={0.22} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.85, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.82, 0.835, 64]} />
          <meshBasicMaterial color="#2dd4bf" transparent opacity={0.18} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.78, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.74, 0.755, 64]} />
          <meshBasicMaterial color="#2dd4bf" transparent opacity={0.16} side={THREE.DoubleSide} />
        </mesh>

        <HolographicHumanModel
          regions={regions}
          hoveredRegion={hoveredRegion}
          selectedRegion={selectedRegion}
          onHoverRegion={onHoverRegion}
          onSelectRegion={onSelectRegion}
          autoRotate={autoRotate}
          reducedMotion={reducedMotion}
        />

        <OrbitControls
          ref={controlsRef}
          enablePan={false}
          enableDamping
          dampingFactor={0.06}
          minDistance={2.8}
          maxDistance={6.8}
          minPolarAngle={Math.PI * 0.22}
          maxPolarAngle={Math.PI * 0.78}
        />

        <CameraRig
          selectedRegion={selectedRegion}
          controlsRef={controlsRef}
          resetNonce={resetNonce}
        />
      </Canvas>
    </WebGLErrorBoundary>
  );
}
