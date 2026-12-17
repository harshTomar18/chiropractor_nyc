/**
 * Configurable Anatomical Mesh Mapping
 * Maps 3D GLB/GLTF or procedural mesh names to canonical anatomical regions.
 * Update MESH_TO_REGION when swapping in a custom designer GLB asset.
 */

export const MESH_TO_REGION = {
  // HEAD
  skull: 'head',
  jaw: 'head',

  // NECK
  cervical_spine: 'neck',
  neck_muscles: 'neck',

  // BACK & SPINE
  thoracic_spine: 'spine',
  lumbar_spine: 'spine',
  upper_back_muscles: 'back',
  lower_back_muscles: 'back',

  // SHOULDERS
  shoulder_left: 'shoulders',
  shoulder_right: 'shoulders',

  // ARMS
  elbow_left: 'arms',
  elbow_right: 'arms',
  wrist_left: 'arms',
  wrist_right: 'arms',

  // HIPS
  hip_left: 'hips',
  hip_right: 'hips',

  // LEGS & KNEES
  knee_left: 'knees',
  knee_right: 'knees',
  ankle_left: 'legs',
  ankle_right: 'legs',

  // MUSCLES
  quadriceps_left: 'legs',
  quadriceps_right: 'legs',
  hamstring_left: 'legs',
  hamstring_right: 'legs',
};

/**
 * Maps pain-management & specialty hover presets to the meshes they illuminate.
 */
export const PAIN_PRESET_MESHES = {
  'pain-management': [
    'cervical_spine',
    'thoracic_spine',
    'lumbar_spine',
    'lower_back_muscles',
    'shoulder_left',
    'shoulder_right',
    'knee_left',
    'knee_right',
  ],
  'spine-care': [
    'cervical_spine',
    'thoracic_spine',
    'lumbar_spine',
    'upper_back_muscles',
    'lower_back_muscles',
  ],
  'knee-pain': ['knee_left', 'knee_right'],
  'neck-pain': ['cervical_spine', 'neck_muscles'],
  'shoulder-pain': ['shoulder_left', 'shoulder_right'],
  'sports-injuries': [
    'shoulder_left',
    'shoulder_right',
    'knee_left',
    'knee_right',
    'quadriceps_left',
    'quadriceps_right',
    'hamstring_left',
    'hamstring_right',
    'ankle_left',
    'ankle_right',
  ],
};

/**
 * Resolves a Three.js mesh name (including case-insensitive or partial GLB node names)
 * to its canonical anatomical region key.
 */
export function resolveRegionFromMeshName(meshName) {
  if (!meshName) return null;
  const normalized = meshName.trim().toLowerCase();
  if (MESH_TO_REGION[normalized]) {
    return MESH_TO_REGION[normalized];
  }
  const matchedKey = Object.keys(MESH_TO_REGION).find((key) =>
    normalized.includes(key)
  );
  return matchedKey ? MESH_TO_REGION[matchedKey] : null;
}
