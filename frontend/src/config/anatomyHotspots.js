/**
 * 3D Anatomical Hotspots, Camera Focus Positions & Priority-2 Fallback Zones
 * Coordinates are calibrated to a normalized ~3.3 unit tall human figure centered at Y = 0.
 */

export const HIGHLIGHT_COLORS = {
  primary: '#63E5D0',
  secondary: '#8BCFC7',
  hoverEmissive: '#45D9C2',
  lockedEmissive: '#63E5D0',
  baseBone: '#D8E0E6',
  baseMuscle: '#3E5666',
  baseJoint: '#7D95A5',
};

export const DEFAULT_CAMERA_POSITION = [0, 0.05, 5.9];
export const DEFAULT_CAMERA_TARGET = [0, 0.02, 0];

export const ANATOMY_HOTSPOTS = {
  head: {
    id: 'head',
    label: 'Cranial & TMJ',
    shortLabel: 'Head / TMJ',
    position: [0, 1.48, 0.16],
    cameraPosition: [0.45, 1.25, 3.6],
    cameraTarget: [0, 1.25, 0],
    fallbackZone: { position: [0, 1.46, 0], radius: 0.24 },
  },
  neck: {
    id: 'neck',
    label: 'Cervical Spine',
    shortLabel: 'Neck',
    position: [0, 1.18, 0.12],
    cameraPosition: [0.65, 1.05, 3.5],
    cameraTarget: [0, 1.05, 0],
    fallbackZone: { position: [0, 1.18, 0], radius: 0.16 },
  },
  spine: {
    id: 'spine',
    label: 'Thoracic & Lumbar Spine',
    shortLabel: 'Spinal Column',
    position: [0, 0.52, -0.14],
    cameraPosition: [1.85, 0.45, 4.1],
    cameraTarget: [0, 0.45, 0],
    fallbackZone: { position: [0, 0.55, -0.05], radius: 0.28 },
  },
  back: {
    id: 'back',
    label: 'Paraspinal Musculature',
    shortLabel: 'Back',
    position: [0, 0.34, -0.16],
    cameraPosition: [-1.75, 0.35, 4.1],
    cameraTarget: [0, 0.35, 0],
    fallbackZone: { position: [0, 0.34, -0.08], radius: 0.28 },
  },
  shoulders: {
    id: 'shoulders',
    label: 'Glenohumeral Joint',
    shortLabel: 'Shoulders',
    position: [-0.42, 0.98, 0.08],
    cameraPosition: [-0.95, 0.85, 3.85],
    cameraTarget: [-0.15, 0.85, 0],
    fallbackZone: { position: [-0.4, 0.98, 0], radius: 0.18 },
  },
  arms: {
    id: 'arms',
    label: 'Elbow & Wrist Complex',
    shortLabel: 'Arms',
    position: [0.52, 0.48, 0.08],
    cameraPosition: [1.05, 0.45, 4.0],
    cameraTarget: [0.25, 0.45, 0],
    fallbackZone: { position: [0.5, 0.48, 0], radius: 0.22 },
  },
  hips: {
    id: 'hips',
    label: 'Pelvic & SI Joint',
    shortLabel: 'Hips',
    position: [0.21, 0.04, 0.14],
    cameraPosition: [0.7, 0.05, 3.9],
    cameraTarget: [0, 0.04, 0],
    fallbackZone: { position: [0, 0.04, 0], radius: 0.28 },
  },
  knees: {
    id: 'knees',
    label: 'Patellofemoral & Meniscus',
    shortLabel: 'Knees',
    position: [-0.21, -0.76, 0.14],
    cameraPosition: [0.55, -0.72, 3.7],
    cameraTarget: [0, -0.76, 0],
    fallbackZone: { position: [0, -0.76, 0], radius: 0.26 },
  },
  legs: {
    id: 'legs',
    label: 'Lower Extremity & Kinetic Chain',
    shortLabel: 'Legs & Ankles',
    position: [0.21, -1.2, 0.12],
    cameraPosition: [0.7, -1.0, 4.1],
    cameraTarget: [0, -1.02, 0],
    fallbackZone: { position: [0, -1.12, 0], radius: 0.28 },
  },
};

export const PAIN_PRESET_CAMERA = {
  'pain-management': {
    cameraPosition: [0.85, 0.15, 5.2],
    cameraTarget: [0, 0.1, 0],
  },
  'spine-care': {
    cameraPosition: [1.85, 0.45, 4.4],
    cameraTarget: [0, 0.45, 0],
  },
  'knee-pain': {
    cameraPosition: [0.55, -0.72, 3.7],
    cameraTarget: [0, -0.76, 0],
  },
  'neck-pain': {
    cameraPosition: [0.65, 1.05, 3.5],
    cameraTarget: [0, 1.05, 0],
  },
  'shoulder-pain': {
    cameraPosition: [-1.05, 0.88, 3.8],
    cameraTarget: [-0.15, 0.88, 0],
  },
  'sports-injuries': {
    cameraPosition: [0.9, -0.25, 5.1],
    cameraTarget: [0, -0.25, 0],
  },
};
