/**
 * Joint movement limits are editable teaching defaults in degrees.
 * Values describe typical adult active range, not a diagnostic target.
 */
export type Axis = 'x' | 'y' | 'z'
export type Side = 'left' | 'right'
export type PatientPosition =
  | 'Erect'
  | 'Supine'
  | 'Prone'
  | 'Lateral decubitus left'
  | 'Lateral decubitus right'
  | 'Seated'
  | 'Kneeling'
export type PatientBuild = 'Slim' | 'Average' | 'Large' | 'Muscular'
export type PatientProfile = 'Boy' | 'Girl'
export type MotionConfig = {
  label: string
  axis: Axis
  min: number
  max: number
  sign?: 1 | -1
  /** Invert the applied axis for mirrored left/right anatomy when needed. */
  sideSign?: boolean
  /** Expanded test range used when anatomical limits are turned off. */
  testRange?: [number, number]
}
export type JointConfig = {
  label: string
  region: string
  parent: string | null
  position: [number, number, number]
  side?: Side
  motions: Record<string, MotionConfig>
}

const pairedMotion = (
  label: string,
  axis: Axis,
  sign: 1 | -1,
  max: number,
  sideSign = false,
): MotionConfig => ({
  label,
  axis,
  sign,
  min: 0,
  max,
  sideSign,
  testRange: [0, 180],
})
const directionalMotion = (
  label: string,
  axis: Axis,
  max: number,
  min = -max,
): MotionConfig => ({ label, axis, min, max, testRange: [-180, 180] })
const spineMotions = (
  flex: number,
  extend: number,
  side: number,
  rotate: number,
) => ({
  flexion: pairedMotion('Flexion', 'x', 1, flex),
  extension: pairedMotion('Extension', 'x', -1, extend),
  lateralFlexion: directionalMotion(
    'Lateral flexion (− left / + right)',
    'z',
    side,
  ),
  rotation: directionalMotion('Rotation (− right / + left)', 'y', rotate),
})
const limbArmMotions = () => ({
  flexion: pairedMotion('Flexion', 'x', -1, 180),
  extension: pairedMotion('Extension', 'x', 1, 60),
  abduction: pairedMotion('Abduction', 'z', 1, 180, true),
  adduction: pairedMotion('Adduction', 'z', -1, 45, true),
  internalRotation: pairedMotion('Internal rotation', 'y', -1, 70, true),
  externalRotation: pairedMotion('External rotation', 'y', 1, 90, true),
})
const limbHipMotions = () => ({
  flexion: pairedMotion('Flexion', 'x', -1, 120),
  extension: pairedMotion('Extension', 'x', 1, 30),
  abduction: pairedMotion('Abduction', 'z', 1, 45, true),
  adduction: pairedMotion('Adduction', 'z', -1, 30, true),
  internalRotation: pairedMotion('Internal rotation', 'y', -1, 45, true),
  externalRotation: pairedMotion('External rotation', 'y', 1, 45, true),
})
const elbowMotions = {
  flexion: pairedMotion('Flexion', 'x', -1, 150),
  extension: pairedMotion('Extension', 'x', 1, 10),
}
const forearmMotions = {
  pronation: pairedMotion('Pronation', 'y', 1, 80, true),
  supination: pairedMotion('Supination', 'y', -1, 80, true),
}
const wristMotions = () => ({
  flexion: pairedMotion('Flexion', 'x', -1, 80),
  extension: pairedMotion('Extension', 'x', 1, 70),
  radialDeviation: pairedMotion('Radial deviation', 'z', 1, 20, true),
  ulnarDeviation: pairedMotion('Ulnar deviation', 'z', -1, 30, true),
})
const kneeMotions = {
  flexion: pairedMotion('Flexion', 'x', 1, 135),
  extension: pairedMotion('Extension', 'x', -1, 5),
}
const ankleMotions = {
  dorsiflexion: pairedMotion('Dorsiflexion', 'x', -1, 20),
  plantarflexion: pairedMotion('Plantarflexion', 'x', 1, 50),
  inversion: pairedMotion('Inversion', 'z', 1, 35, true),
  eversion: pairedMotion('Eversion', 'z', -1, 15, true),
}
const toeMotions = {
  flexion: pairedMotion('Toe flexion', 'x', 1, 40),
  extension: pairedMotion('Toe extension', 'x', -1, 60),
  ...Object.fromEntries(
    ['Great', 'Second', 'Third', 'Fourth', 'Little'].map((name, i) => [
      'toe' + (i + 1),
      directionalMotion(name + ' toe bend', 'x', 40),
    ]),
  ),
}
const fingerMotions = {
  thumb: pairedMotion('Thumb flexion', 'x', 1, 60),
  index: pairedMotion('Index flexion', 'x', 1, 90),
  middle: pairedMotion('Middle flexion', 'x', 1, 90),
  ring: pairedMotion('Ring flexion', 'x', 1, 90),
  little: pairedMotion('Little finger flexion', 'x', 1, 90),
  curl: pairedMotion('Finger close', 'x', 1, 90),
  open: pairedMotion('Finger open', 'x', -1, 45),
}

/** Parent links and joint pivots are in metres from the floor at erect height. */
export const patientJointConfig = {
  pelvis: {
    label: 'Pelvis',
    region: 'Trunk',
    parent: null,
    position: [0, 0.983, 0],
    motions: {
      tilt: directionalMotion('Pelvic tilt', 'x', 25),
      rotation: directionalMotion('Pelvic rotation', 'y', 45),
      lateralFlexion: directionalMotion('Lateral tilt', 'z', 25),
    },
  },
  lumbar: {
    label: 'Lumbar spine',
    region: 'Trunk',
    parent: 'pelvis',
    position: [0, 0.1, 0],
    motions: spineMotions(60, 25, 25, 5),
  },
  thoracic: {
    label: 'Thoracic spine',
    region: 'Trunk',
    parent: 'lumbar',
    position: [0, 0.06, 0],
    motions: spineMotions(35, 25, 35, 35),
  },
  cervical: {
    label: 'Cervical spine',
    region: 'Head and neck',
    parent: 'thoracic',
    position: [0, 0.29, 0],
    motions: spineMotions(45, 60, 45, 80),
  },
  head: {
    label: 'Head',
    region: 'Head and neck',
    parent: 'cervical',
    position: [0, 0.1, 0],
    motions: spineMotions(20, 25, 15, 30),
  },
  jaw: {
    label: 'Jaw',
    region: 'Head and neck',
    parent: 'head',
    position: [0, -0.02, 0.04],
    motions: { open: pairedMotion('Open jaw', 'x', 1, 35) },
  },
  clavicleLeft: {
    label: 'Left clavicle',
    region: 'Shoulders and arms',
    parent: 'thoracic',
    position: [0, 0.227, 0],
    side: 'left',
    motions: {
      elevation: pairedMotion('Elevation', 'z', 1, 25, true),
      protraction: pairedMotion('Protraction', 'y', -1, 25, true),
    },
  },
  scapulaLeft: {
    label: 'Left scapula',
    region: 'Shoulders and arms',
    parent: 'clavicleLeft',
    position: [-0.14, 0, 0],
    side: 'left',
    motions: {
      upward: pairedMotion('Upward rotation', 'z', 1, 45, true),
      tilt: directionalMotion('Tilt', 'x', 20),
    },
  },
  shoulderLeft: {
    label: 'Left shoulder',
    region: 'Shoulders and arms',
    parent: 'scapulaLeft',
    position: [-0.044, 0, 0],
    side: 'left',
    motions: limbArmMotions(),
  },
  elbowLeft: {
    label: 'Left elbow',
    region: 'Shoulders and arms',
    parent: 'shoulderLeft',
    position: [0, -0.285, 0],
    side: 'left',
    motions: elbowMotions,
  },
  forearmLeft: {
    label: 'Left forearm',
    region: 'Shoulders and arms',
    parent: 'elbowLeft',
    position: [0, -0.02, 0],
    side: 'left',
    motions: forearmMotions,
  },
  wristLeft: {
    label: 'Left wrist',
    region: 'Hands',
    parent: 'forearmLeft',
    position: [0, -0.232, 0],
    side: 'left',
    motions: wristMotions(),
  },
  fingersLeft: {
    label: 'Left fingers',
    region: 'Hands',
    parent: 'wristLeft',
    position: [0, -0.07, 0.015],
    side: 'left',
    motions: fingerMotions,
  },
  clavicleRight: {
    label: 'Right clavicle',
    region: 'Shoulders and arms',
    parent: 'thoracic',
    position: [0, 0.227, 0],
    side: 'right',
    motions: {
      elevation: pairedMotion('Elevation', 'z', 1, 25, true),
      protraction: pairedMotion('Protraction', 'y', -1, 25, true),
    },
  },
  scapulaRight: {
    label: 'Right scapula',
    region: 'Shoulders and arms',
    parent: 'clavicleRight',
    position: [0.14, 0, 0],
    side: 'right',
    motions: {
      upward: pairedMotion('Upward rotation', 'z', 1, 45, true),
      tilt: directionalMotion('Tilt', 'x', 20),
    },
  },
  shoulderRight: {
    label: 'Right shoulder',
    region: 'Shoulders and arms',
    parent: 'scapulaRight',
    position: [0.044, 0, 0],
    side: 'right',
    motions: limbArmMotions(),
  },
  elbowRight: {
    label: 'Right elbow',
    region: 'Shoulders and arms',
    parent: 'shoulderRight',
    position: [0, -0.285, 0],
    side: 'right',
    motions: elbowMotions,
  },
  forearmRight: {
    label: 'Right forearm',
    region: 'Shoulders and arms',
    parent: 'elbowRight',
    position: [0, -0.02, 0],
    side: 'right',
    motions: forearmMotions,
  },
  wristRight: {
    label: 'Right wrist',
    region: 'Hands',
    parent: 'forearmRight',
    position: [0, -0.232, 0],
    side: 'right',
    motions: wristMotions(),
  },
  fingersRight: {
    label: 'Right fingers',
    region: 'Hands',
    parent: 'wristRight',
    position: [0, -0.07, 0.015],
    side: 'right',
    motions: fingerMotions,
  },
  hipLeft: {
    label: 'Left hip',
    region: 'Hips and legs',
    parent: 'pelvis',
    position: [-0.102, -0.1, 0],
    side: 'left',
    motions: limbHipMotions(),
  },
  kneeLeft: {
    label: 'Left knee',
    region: 'Hips and legs',
    parent: 'hipLeft',
    position: [0, -0.421, 0],
    side: 'left',
    motions: kneeMotions,
  },
  ankleLeft: {
    label: 'Left ankle',
    region: 'Feet',
    parent: 'kneeLeft',
    position: [0, -0.389, 0],
    side: 'left',
    motions: ankleMotions,
  },
  footLeft: {
    label: 'Left foot',
    region: 'Feet',
    parent: 'ankleLeft',
    position: [0, -0.04, 0],
    side: 'left',
    motions: toeMotions,
  },
  hipRight: {
    label: 'Right hip',
    region: 'Hips and legs',
    parent: 'pelvis',
    position: [0.102, -0.1, 0],
    side: 'right',
    motions: limbHipMotions(),
  },
  kneeRight: {
    label: 'Right knee',
    region: 'Hips and legs',
    parent: 'hipRight',
    position: [0, -0.421, 0],
    side: 'right',
    motions: kneeMotions,
  },
  ankleRight: {
    label: 'Right ankle',
    region: 'Feet',
    parent: 'kneeRight',
    position: [0, -0.389, 0],
    side: 'right',
    motions: ankleMotions,
  },
  footRight: {
    label: 'Right foot',
    region: 'Feet',
    parent: 'ankleRight',
    position: [0, -0.04, 0],
    side: 'right',
    motions: toeMotions,
  },
} satisfies Record<string, JointConfig>

export const patientPositions: PatientPosition[] = [
  'Supine',
  'Prone',
  'Erect',
  'Lateral decubitus left',
  'Lateral decubitus right',
  'Seated',
  'Kneeling',
]

export const patientPosePresets = {
  'Standing AP': { position: 'Erect', joints: {} },
  'Standing PA': { position: 'Erect', joints: {} },
  'Standing lateral': { position: 'Erect', joints: {} },
  'Left oblique 45°': { position: 'Erect', joints: {} },
  'Right oblique 45°': { position: 'Erect', joints: {} },
  'Arms by sides': { position: 'Erect', joints: {} },
  'Arms raised': {
    position: 'Erect',
    joints: {
      shoulderLeft: { abduction: 170 },
      shoulderRight: { abduction: 170 },
    },
  },
  'Hands on hips': {
    position: 'Erect',
    joints: {
      shoulderLeft: { abduction: 38, internalRotation: 70 },
      shoulderRight: { abduction: 38, internalRotation: 70 },
      elbowLeft: { flexion: 87 },
      elbowRight: { flexion: 87 },
    },
  },
  Seated: { position: 'Seated', joints: {} },
  'AP chest erect': {
    position: 'Erect',
    joints: {
      shoulderLeft: { abduction: 12 },
      shoulderRight: { abduction: 12 },
      elbowLeft: { flexion: 10 },
      elbowRight: { flexion: 10 },
    },
  },
  'Supine AP knee': { position: 'Supine', joints: {} },
  'Lateral knee': {
    position: 'Lateral decubitus right',
    joints: { hipRight: { flexion: 20 }, kneeRight: { flexion: 25 } },
  },
  'AP pelvis': {
    position: 'Supine',
    joints: {
      hipLeft: { internalRotation: 15 },
      hipRight: { internalRotation: 15 },
    },
  },
  'PA hand': {
    position: 'Erect',
    joints: {
      shoulderRight: { flexion: 75 },
      elbowRight: { flexion: 90 },
      forearmRight: { pronation: 70 },
    },
  },
} as const

export const buildScale = {
  Muscular: [1.1, 1.035],
  Slim: [0.92, 0.92],
  Average: [1, 1],
  Large: [1.12, 1.1],
} as const

export const movementRange = (
  motion: MotionConfig,
  limitsEnabled: boolean,
): [number, number] =>
  limitsEnabled ? [motion.min, motion.max] : (motion.testRange ?? [-180, 180])

export const asPatientPosition = (position: string): PatientPosition => {
  if (
    position === 'Erect' ||
    position === 'Seated' ||
    position === 'Kneeling' ||
    position === 'Supine' ||
    position === 'Prone'
  )
    return position
  if (position === 'Lateral decubitus left') return position
  if (position === 'Side-lying' || position === 'Lateral decubitus right')
    return 'Lateral decubitus right'
  return 'Erect'
}
