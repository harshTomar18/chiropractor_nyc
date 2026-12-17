/**
 * 3D Spatial & Camera Calibration for the 8 Interactive Body Areas
 * Calibrated directly to full-body-skeleton.jpg on a 2.05 x 3.65 plane centered at (0, 0, 0).
 */

export const DEFAULT_CAMERA = {
  position: [0, 0.08, 4.95],
  target: [0, 0.02, 0],
};

export const REGION_ORDER = [
  'head-neck',
  'shoulders',
  'upper-back',
  'lower-back',
  'hips',
  'arms',
  'knees',
  'legs',
];

export const REGION_3D_META = {
  'head-neck': {
    id: 'head-neck',
    hotspotPos: [0, 1.24, 0.05],
    labelSide: 'left',
    cameraPosition: [0.15, 0.14, 4.75],
    cameraTarget: [0, 0.04, 0],
    hitZones: [{ pos: [0, 1.32, 0.04], scale: [0.22, 0.3, 0.16] }],
  },
  shoulders: {
    id: 'shoulders',
    hotspotPos: [-0.31, 1.03, 0.05],
    labelSide: 'left',
    cameraPosition: [-0.25, 0.12, 4.75],
    cameraTarget: [0, 0.04, 0],
    hitZones: [
      { pos: [-0.31, 1.03, 0.04], scale: [0.16, 0.14, 0.14] },
      { pos: [0.31, 1.03, 0.04], scale: [0.16, 0.14, 0.14] },
    ],
  },
  'upper-back': {
    id: 'upper-back',
    hotspotPos: [0, 0.78, 0.05],
    labelSide: 'right',
    cameraPosition: [0.25, 0.12, 4.75],
    cameraTarget: [0, 0.04, 0],
    hitZones: [{ pos: [0, 0.78, 0.04], scale: [0.24, 0.22, 0.16] }],
  },
  'lower-back': {
    id: 'lower-back',
    hotspotPos: [0, 0.36, 0.05],
    labelSide: 'right',
    cameraPosition: [0.25, 0.08, 4.7],
    cameraTarget: [0, 0.02, 0],
    hitZones: [{ pos: [0, 0.36, 0.04], scale: [0.2, 0.2, 0.16] }],
  },
  hips: {
    id: 'hips',
    hotspotPos: [-0.21, 0.14, 0.05],
    labelSide: 'left',
    cameraPosition: [-0.22, 0.06, 4.75],
    cameraTarget: [0, 0.02, 0],
    hitZones: [{ pos: [0, 0.14, 0.04], scale: [0.28, 0.16, 0.16] }],
  },
  arms: {
    id: 'arms',
    hotspotPos: [0.43, 0.54, 0.05],
    labelSide: 'right',
    cameraPosition: [0.3, 0.1, 4.75],
    cameraTarget: [0, 0.02, 0],
    hitZones: [
      { pos: [-0.43, 0.54, 0.04], scale: [0.13, 0.38, 0.14], rotZ: -0.18 },
      { pos: [0.43, 0.54, 0.04], scale: [0.13, 0.38, 0.14], rotZ: 0.18 },
    ],
  },
  knees: {
    id: 'knees',
    hotspotPos: [-0.14, -0.7, 0.05],
    labelSide: 'left',
    cameraPosition: [-0.2, -0.04, 4.75],
    cameraTarget: [0, -0.04, 0],
    hitZones: [
      { pos: [-0.14, -0.7, 0.04], scale: [0.13, 0.15, 0.14] },
      { pos: [0.14, -0.7, 0.04], scale: [0.13, 0.15, 0.14] },
    ],
  },
  legs: {
    id: 'legs',
    hotspotPos: [0.16, -1.14, 0.05],
    labelSide: 'right',
    cameraPosition: [0.22, -0.08, 4.75],
    cameraTarget: [0, -0.06, 0],
    hitZones: [
      { pos: [-0.15, -1.14, 0.04], scale: [0.12, 0.34, 0.14] },
      { pos: [0.15, -1.14, 0.04], scale: [0.12, 0.34, 0.14] },
    ],
  },
};
