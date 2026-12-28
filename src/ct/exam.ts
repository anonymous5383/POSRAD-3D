// World +Z runs out of the gantry toward the foot of the table.
// Position controls use millimetres. The scene converts to metres at its boundary.
export const isocenter = 1080
export const laserZ = 560
export const parkZ = 1640
export const protocols = {
  head: {
    name: 'Head',
    landmark: 'Mid-cranium',
    center: 1570,
    origin: 130,
    length: 200,
    field: 260,
    step: 2,
  },
  chest: {
    name: 'Chest',
    landmark: 'Mid-thorax',
    center: 1250,
    origin: 10,
    length: 340,
    field: 440,
    step: 5,
  },
  lumbar: {
    name: 'Lumbar',
    landmark: 'L3 vertebra',
    center: 1060,
    origin: 40,
    length: 250,
    field: 390,
    step: 3,
  },
  pelvis: {
    name: 'Pelvis',
    landmark: 'Mid-pelvis',
    center: 925,
    origin: 55,
    length: 240,
    field: 410,
    step: 5,
  },
}
export type Region = keyof typeof protocols
export type Setup = {
  region: Region
  feet: boolean
  arms: boolean
  height: number
  x: number
  travel: number
}
export const initial: Setup = {
  region: 'chest',
  feet: false,
  arms: false,
  height: 0,
  x: 0,
  travel: 0,
}
export type Range = { upper: number; lower: number; step: number }
export function defaultRange(region: Region): Range {
  const { length, step } = protocols[region]
  return { upper: length / 2, lower: -length / 2, step }
}
export function target(s: Setup) {
  return parkZ - laserZ - (s.feet ? -1 : 1) * (protocols[s.region].center - 850)
}
export function offset(s: Setup) {
  return (target(s) - s.travel) * (s.feet ? -1 : 1)
}
export function canScout(s: Setup) {
  return Math.abs(offset(s)) <= 30
}
export function aligned(s: Setup): Setup {
  return { ...s, travel: target(s), height: 0, x: 0 }
}
export function scanZ(s: Setup, superior: number) {
  return parkZ - s.travel - laserZ + (s.feet ? -1 : 1) * superior
}
export function lastSlice(range: Range) {
  return Math.floor((range.upper - range.lower) / range.step)
}
export function sliceLevel(range: Range, index: number) {
  return range.upper - index * range.step
}
export type Stage = 'position' | 'aligning' | 'scout' | 'plan' | 'scan' | 'review' | 'returning'
export function moving(stage: Stage) {
  return stage === 'scout' || stage === 'scan' || stage === 'aligning' || stage === 'returning'
}
export type Pass = {
  from: number
  to: number
  end: number
  startTime: number
  duration: number
}
export function pass(from: number, to: number, end = to): Pass {
  const startTime = Math.max(450, Math.abs(from - to) * 2.2)
  return {
    from,
    to,
    end,
    startTime,
    duration: startTime + (end === to ? 0 : Math.max(2500, Math.abs(end - to) * 14)),
  }
}
export function positionAt(p: Pass, ms: number) {
  const f = Math.min(1, Math.max(0, ms / p.startTime))
  if (ms <= p.startTime || p.to === p.end) return p.from + (p.to - p.from) * f * f * (3 - 2 * f)
  return p.to + (p.end - p.to) * Math.min(1, (ms - p.startTime) / (p.duration - p.startTime))
}
