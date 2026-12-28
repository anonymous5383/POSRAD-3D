import chest from './positions/chest-pa.json'
import knee from './positions/knee-ap.json'
import lateral from './positions/knee-lat.json'
import lumbar from './positions/lumbar-ap.json'
import wrist from './positions/wrist-pa.json'
import { adjust, centreTube, geometry, newSetup, rad, type Setup, type Station } from '../utils/physics'

const starters = [chest, knee, lateral, lumbar, wrist]
export type Exam = (typeof starters)[number] & {
  asset?: string
  positioningOnly?: boolean
  flexed?: boolean
  anchor?: number[]
  bilateral?: boolean
  synthetic?: boolean
  batch?: string
  specialist?: boolean
  precaution?: string
  direction?: string
  sourceTitle?: string
  swing?: number
  comparison?: string
  poseOps?: Record<string, Array<[string, number, number, number, number, number]>>
  baseTurn?: number
  sequence?: string[]
}
const records = import.meta.glob<Exam>('./positions/*.json', { eager: true, import: 'default' })
const order = [
  'fingers',
  'thumb',
  'hand',
  'wrist',
  'forearm',
  'elbow',
  'humerus',
  'shoulder',
  'clavicle',
  'AC joints',
  'scapula',
  'SC joints',
  'toes',
  'foot',
  'calcaneus',
  'ankle',
  'tibia/fibula',
  'knee',
  'patella',
  'femur',
  'hip',
  'acetabulum',
  'pelvis',
  'sacroiliac joints',
  'cervical spine',
  'cervicothoracic',
  'thoracic',
  'lumbar',
  'scoliosis',
  'sacrum',
  'coccyx',
  'sacrum and coccyx',
]
export const exams: Exam[] = [
  ...starters,
  ...Object.values(records)
    .filter((e) => !starters.some((v) => v.id === e.id))
    .sort(
      (a, b) =>
        order.indexOf(a.region) - order.indexOf(b.region) ||
        a.alias.localeCompare(b.alias) ||
        Math.abs(a.part) - Math.abs(b.part),
    ),
]
export const stations = exams.filter((e) => !e.specialist)
export const tabletop = (e: Exam) => e.station === 'table' && (e.region === 'wrist' || !!e.asset)
export const beamText = (e: Exam) =>
  e.direction ?? (e.angle ? e.angleRange.join('–') + '° cranial' : 'Perpendicular')
export type Bands = Exam['tolerance']
export type Chart = { kv: number; mas: number; source: string; bands?: Bands }
export const bandLabels = {
  angle: 'Beam angle (°)',
  rotation: 'Rotation (°)',
  offset: 'Centring (cm)',
  sid: 'SID (cm)',
  field: 'Field span (cm)',
  part: 'Part angle or shoulder %',
}
export const keys = Object.keys(bandLabels) as (keyof Bands)[]
export function validBands(b: Bands) {
  return keys.every(
    (k) =>
      Array.isArray(b?.[k]) &&
      b[k].length === 2 &&
      b[k].every((n) => Number.isFinite(n) && n >= 0 && n <= 100) &&
      b[k][0] <= b[k][1],
  )
}
export function erectLeg(e: Exam, a: Pick<Attempt, 'position' | 'setup'>) {
  return e.region === 'tibia/fibula' && a.position === 'Erect' && a.setup.station === 'wall'
}

export type Attempt = {
  platformCm?: number
  midLegCm?: number
  patientType?: 'Boy' | 'Girl'
  position: string
  part: number
  rotation: number
  x: number
  y: number
  lift: number
  breath: string
  checked: string[]
  kv: number
  mas: number
  ms: number
  moving: boolean
  aec: string
  side: string
  setup: Setup
}
export const checkItems = [
  ['id', 'Confirm the request, side and three identifiers'],
  ['consent', 'Explain the procedure and obtain consent'],
  ['safety', 'Review pregnancy status and allergies where relevant'],
  ['clean', 'Clean the detector and perform hand hygiene'],
  ['prep', 'Remove artefacts and check protection under local policy'],
  ['support', 'Provide support and check comfort'],
]
export function originalChart(e: Exam): Chart {
  return {
    kv: e.kv,
    mas: e.mas,
    source: e.synthetic ? 'Synthetic practice settings' : 'Provisional published example',
  }
}
export function getChart(e: Exam): Chart {
  try {
    const saved = JSON.parse(localStorage.getItem('posirad-chart-v1-' + e.id) ?? 'null')
    if (
      saved &&
      (!saved.bands || validBands(saved.bands)) &&
      Number.isFinite(saved.kv) &&
      Number.isFinite(saved.mas) &&
      saved.kv >= 40 &&
      saved.kv <= 150 &&
      saved.mas >= 0.1 &&
      saved.mas <= 100 &&
      typeof saved.source === 'string' &&
      saved.source.trim()
    )
      return saved
  } catch {
    /* Read-only or unavailable storage leaves the bundled example in use. */
  }
  return originalChart(e)
}
export function example(e: Exam, c: Chart = originalChart(e)): Attempt {
  const gap = e.sid * Math.cos(rad(e.angle)) * Math.cos(rad(e.swing ?? 0))
  const d = adjust(newSetup(e.station as Station), {
    size: e.size,
    landscape: !!('landscape' in e && e.landscape),
    tabletop: tabletop(e),
    tilt: e.angle,
    swing: e.swing ?? 0,
    extended:
      e.batch === '5B' ||
      e.batch === '5C' ||
      e.batch === '5D' ||
      e.batch === '5E' ||
      e.batch === '5F' ||
      e.batch === '5G' ||
      e.batch === '5H' ||
      e.batch === '5I' ||
      e.batch === '5J' ||
      e.batch === '5K' ||
      e.batch === '5L' ||
      e.batch === '5M',
    gap,
    grid: e.grid ? 'Stationary' : 'None',
    gridFocus: gap,
    marker: { side: e.side as 'R' | 'L', x: e.marker[0], y: e.marker[1] },
    receptor: e.receptor as Setup['receptor'],
    oid: e.depth,
    width: (e.field[0] * 100) / e.sid,
    height: (e.field[1] * 100) / e.sid,
  })
  let setup = centreTube(d)
  // Compensate for oblique projection of both pairs of shutter edges.
  for (let i = 0; i < 4; i++) {
    const g = geometry(setup)
    setup = adjust(setup, {
      width: (setup.width * e.field[0]) / g.spanX,
      height: (setup.height * e.field[1]) / g.spanY,
    })
  }
  return {
    position: e.posture,
    part: e.part,
    rotation: 0,
    x: 0,
    y: 0,
    lift: 0,
    breath: e.breath,
    checked: checkItems.map((r) => r[0]),
    kv: c.kv,
    mas: c.mas,
    ms: 20,
    moving: false,
    aec: 'Manual',
    side: e.side,
    setup,
  }
}
export function initialExam(e: Exam, c: Chart) {
  const a = example(e, c)
  return {
    ...a,
    checked: [],
    position: 'Choose posture',
    breath: 'Choose instruction',
    setup: adjust(a.setup, { marker: null }),
    rotation: 7,
    x: 2,
  }
}
export function variant(e: Exam, c: Chart, index: number) {
  const a = example(e, c)
  if (index === 1) a.rotation = 22
  if (index === 2)
    a.setup = adjust(a.setup, { width: a.setup.width * 0.55, across: e.region === 'chest' ? 8 : 4 })
  if (index === 3) {
    a.moving = true
    a.ms = 220
  }
  return a
}
