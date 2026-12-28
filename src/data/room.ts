export type Point = [number, number, number]
export const poses = ['Standing', 'Seated', 'Supine'] as const
export type Pose = (typeof poses)[number]
export const views = [
  'Free orbit',
  'Front',
  'Back',
  'Left',
  'Right',
  'Top',
  'Tube side',
  'Operator',
] as const
export type View = (typeof views)[number]
export type Tool = 'Orbit' | 'Pan'
export const equipment = [
  {
    id: 'tube',
    name: 'X-ray tube',
    text: 'The ceiling rails carry a telescoping tube support. The collimator under the tube housing limits the X-ray field.',
    anchor: [-0.737, 1.96, 0.702],
    offset: [-58, -38],
    eye: [0.53, 2.08, 2.25],
    look: [-0.51, 1.89, 0.41],
  },
  {
    id: 'table',
    name: 'X-ray table',
    text: 'The floating tabletop supports a patient. The Bucky tray below it holds the image receptor and grid assembly.',
    anchor: [-0.73, 0.72, 0.9],
    offset: [-70, 56],
    eye: [0.69, 1.35, 3.12],
    look: [-0.61, 0.65, 0.53],
  },
  {
    id: 'bucky',
    name: 'Wall Bucky',
    text: 'The vertical stand supports an image receptor. Its carriage moves along a column so the receptor can be aligned with a region of interest.',
    anchor: [1.32, 1.48, -1.052],
    offset: [-38, -64],
    eye: [1.65, 1.48, 0.78],
    look: [1.41, 1.23, -1.15],
  },
  {
    id: 'mobile',
    name: 'Mobile unit',
    text: 'With power on, select Mobile X-ray under Equipment to roll the unit alongside the table. Use Tube to position the cart and arm. Wall exams use the ceiling tube.',
    anchor: [-2.2, 1.14, -0.23],
    offset: [42, -34],
    eye: [-2.47, 1.61, 2.23],
    look: [-2.24, 0.86, -0.32],
  },
  {
    id: 'booth',
    name: 'Control booth',
    text: 'The operator console sits behind a protective barrier with a viewing window. Select Operator to look back into the room from this station.',
    anchor: [-1.39, 1.58, -1.56],
    offset: [44, -34],
    eye: [-1.26, 1.66, 1.22],
    look: [-1.51, 1.41, -1.55],
  },
  {
    id: 'aprons',
    name: 'Apron rack',
    text: 'Protective aprons hang on individual supports to keep the shielding material flat during storage. Follow local guidance on their use and inspection.',
    anchor: [2.79, 1.47, -0.53],
    offset: [-42, -30],
    eye: [0.81, 1.71, 0.05],
    look: [2.85, 1.24, -0.56],
  },
  {
    id: 'cart',
    name: 'Accessory trolley',
    text: 'The trolley holds positioning aids including foam wedges, support blocks and sandbags. The lower shelf provides additional storage.',
    anchor: [2.51, 0.94, 0.94],
    offset: [-42, -30],
    eye: [0.92, 1.52, 2.28],
    look: [2.51, 0.63, 0.91],
  },
] as const
export type Item = (typeof equipment)[number]
export type EquipmentId = Item['id']

export type CameraShot = { eye: Point; look: Point }
const overview: CameraShot = { eye: [1.48, 1.98, 5.26], look: [0.21, 1.34, 0.01] }
// These are room viewpoints, independent of radiographic projection angles.
export function shot(view: View, focus: EquipmentId | null, aspect: number): CameraShot {
  const item = equipment.find((e) => e.id === focus)
  if (item) return { eye: [...item.eye], look: [...item.look] }
  const look: Point = [0, 1.12, 0.12]
  const distance = 5.22
  const presets: Record<View, CameraShot> = {
    'Free orbit': overview,
    Front: { eye: [0, 1.12, distance + 0.12], look },
    Back: { eye: [0, 1.12, -distance + 0.12], look },
    Left: { eye: [-distance, 1.12, 0.12], look },
    Right: { eye: [distance, 1.12, 0.12], look },
    Top: { eye: [0, 6.8, 0.121], look: [0, 0, 0.12] },
    'Tube side': { eye: [-1.74, 1.77, 1.76], look: [-0.12, 1.37, 0.35] },
    Operator: { eye: [-1.932, 1.58, -2.627], look: [0.338, 1.058, 0.5] },
  }
  const base = presets[view]
  if (view === 'Operator' || view === 'Tube side') return base
  const scale = Math.max(1, Math.min(2.9, 1.25 / aspect))
  return {
    look: [...base.look],
    eye: base.eye.map((x, i) => base.look[i] + (x - base.look[i]) * scale) as Point,
  }
}
