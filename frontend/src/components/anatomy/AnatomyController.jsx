import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  ANATOMY_HOTSPOTS,
  DEFAULT_CAMERA_POSITION,
  DEFAULT_CAMERA_TARGET,
  PAIN_PRESET_CAMERA,
} from '../../config/anatomyHotspots';

export default function AnatomyController({
  selectedRegion,
  activePainPreset,
  reducedMotion = false,
  compact = false,
}) {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(...DEFAULT_CAMERA_POSITION));
  const targetLook = useRef(new THREE.Vector3(...DEFAULT_CAMERA_TARGET));
  const currentLook = useRef(new THREE.Vector3(...DEFAULT_CAMERA_TARGET));

  useFrame((_, delta) => {
    let desiredPos = DEFAULT_CAMERA_POSITION;
    let desiredLook = DEFAULT_CAMERA_TARGET;

    if (selectedRegion && ANATOMY_HOTSPOTS[selectedRegion]) {
      desiredPos = ANATOMY_HOTSPOTS[selectedRegion].cameraPosition;
      desiredLook = ANATOMY_HOTSPOTS[selectedRegion].cameraTarget;
    } else if (activePainPreset && PAIN_PRESET_CAMERA[activePainPreset]) {
      desiredPos = PAIN_PRESET_CAMERA[activePainPreset].cameraPosition;
      desiredLook = PAIN_PRESET_CAMERA[activePainPreset].cameraTarget;
    } else if (compact) {
      desiredPos = [0, 0.05, 5.8];
    }

    targetPos.current.set(...desiredPos);
    targetLook.current.set(...desiredLook);

    const step = reducedMotion ? 1 : Math.min(1, delta * 3.8);
    camera.position.lerp(targetPos.current, step);
    currentLook.current.lerp(targetLook.current, step);
    camera.lookAt(currentLook.current);
  });

  return null;
}
