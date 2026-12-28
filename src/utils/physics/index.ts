import { Vector3 } from 'three'
import unit from '../../data/teaching-unit.json'

export type Station = 'table' | 'wall'
export type Marker = { side: 'L' | 'R'; x: number; y: number }
export type XY = { x: number; y: number }
export interface Setup {
  extended?: boolean
  tabletop?: boolean
  gridFocus?: number
  station: Station
  // cm along detector axes and normal, degrees about the head pivots
  across: number
  along: number
  gap: number
  tilt: number
  swing: number
  roll: number
  width: number
  height: number
  receptor: 'DR panel' | 'CR plate' | 'Cassette'
  size: number
  landscape: boolean
  shift: number
  grid: 'None' | 'Stationary' | 'Moving'
  ratio: number
  marker: Marker | null
  oid: number
  focalSpot: number
}
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
export const rad = (degrees: number) => (degrees * Math.PI) / 180
export function newSetup(station: Station): Setup {
  const model = unit[station]
  return {
    station,
    across: 0,
    along: 0,
    gap: model.startGap,
    tilt: 0,
    swing: 0,
    roll: 0,
    width: model.startAperture[0],
    height: model.startAperture[1],
    size: 4,
    landscape: false,
    receptor: 'DR panel',
    shift: 0,
    grid: 'None',
    ratio: 8,
    marker: null,
    oid: 20,
    focalSpot: 1,
  }
}
export const limits = (s: Setup) => ({
  across: s.extended ? unit.extended.across : unit[s.station].tubeAcross,
  along: unit[s.station].tubeAlong,
  gap: s.extended ? unit.extended[s.station] : unit[s.station].gap,
  tilt: s.extended ? unit.extended.tilt : unit.tilt,
  swing: unit.swing,
  roll: unit.roll,
  width: unit.shutterAt100,
  height: unit.shutterAt100,
  shift: unit[s.station].detectorAlong,
  oid: [0, 60],
})
export function receptorSize(s: Setup) {
  const [w, h] = unit.sizes[s.size]
  return s.landscape ? { w: h, h: w } : { w, h }
}
export function adjust(existing: Setup, delta: Partial<Omit<Setup, 'station'>>): Setup {
  const next = { ...existing, ...delta }
  for (const [key, [min, max]] of Object.entries(limits(next))) {
    const k = key as keyof ReturnType<typeof limits>
    next[k] = Number.isFinite(next[k]) ? clamp(next[k], min, max) : existing[k]
  }
  if (!Number.isInteger(next.size) || !unit.sizes[next.size]) next.size = existing.size
  if (!unit.gridRatios.includes(next.ratio)) next.ratio = existing.ratio
  if (next.marker) {
    const { w, h } = receptorSize(next)
    const x = w / 2 - 1,
      y = h / 2 - 1.5
    next.marker = { ...next.marker, x: clamp(next.marker.x, -x, x), y: clamp(next.marker.y, -y, y) }
  }
  return next
}

export interface Plane {
  origin: Vector3
  normal: Vector3
  right: Vector3
  up: Vector3
}
export function planePoint(p: Plane, { x, y }: XY) {
  // Detector coordinates refer to its centre, and positive y is up on the map.
  return p.origin.clone().addScaledVector(p.right, x).addScaledVector(p.up, y)
}
export function local(p: Plane, world: Vector3): XY {
  const v = world.clone().sub(p.origin)
  return { x: v.dot(p.right), y: v.dot(p.up) }
}
export function intersect(p: Plane, source: Vector3, direction: Vector3) {
  // Solve n·(S + td - O) = 0. A unit direction makes t the path length in cm.
  const speed = p.normal.dot(direction)
  if (Math.abs(speed) < 1e-9) return null
  const t = p.normal.dot(p.origin.clone().sub(source)) / speed
  if (t <= 0) return null
  return source.clone().addScaledVector(direction, t)
}
export function projectLandmark(p: Plane, source: Vector3, point: Vector3) {
  // Continue the source-to-landmark ray to the detector. Ignore objects behind it.
  const ray = point.clone().sub(source)
  const projected = intersect(p, source, ray)
  return projected && projected.distanceTo(source) + 1e-8 >= ray.length() ? local(p, projected) : null
}
export function objectGeometry(sid: number, oid: number, focalSpot: number, angle: number) {
  // The demonstration object lies on the central ray. All distances are in cm except focal spot and penumbra (mm).
  if (!Number.isFinite(sid + oid + focalSpot + angle) || oid < 0 || oid >= sid || focalSpot < 0)
    throw new RangeError('Invalid imaging geometry')
  const sod = sid - oid
  // Similar triangles give M = SID/SOD and geometric blur Ug = focal spot × OID/SOD.
  // Cosine is the projected length fraction of a tilted segment under parallel rays.
  // For perspective foreshortening or elongation, project both endpoints separately.
  return {
    sod,
    magnification: sid / sod,
    penumbra: (focalSpot * oid) / sod,
    projectedFraction: Math.abs(Math.cos(rad(angle))),
  }
}
export function angleCosine(s: Setup) {
  // Independent successive head rotations reduce the normal component by both cosines.
  return Math.cos(rad(s.tilt)) * Math.cos(rad(s.swing))
}
export function centreTube(s: Setup) {
  // Move the source parallel to the receptor by the negative measured offset. Preserve tilt.
  const { offset } = geometry(s)
  return adjust(s, { along: s.along - offset.y, across: s.across - offset.x })
}
export function fitField(s: Setup) {
  // Scale a rectangle of the detector aspect ratio until its most distant projected
  // corner just fits. Search the real four-ray solution, including tilt and roll.
  const { w, h } = receptorSize(s)
  let lo = 0,
    hi = Math.min(unit.shutterAt100[1] / w, unit.shutterAt100[1] / h)
  if (!geometry(s).canFit) return s
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2
    const test = geometry({ ...s, width: w * mid, height: h * mid })
    if (test.spill) hi = mid
    else lo = mid
  }
  // A tiny inward margin accommodates floating-point error at the boundary.
  return adjust(s, { width: w * lo * (1 - 1e-8), height: h * lo * (1 - 1e-8) })
}
export function geometry(s: Setup) {
  const model = unit[s.station]
  const base = new Vector3().fromArray(model.centre)
  if (s.tabletop) base.y = 80.5
  const n = new Vector3().fromArray(model.normal),
    u = new Vector3().fromArray(model.right),
    v = new Vector3().fromArray(model.up)
  const plane: Plane = { origin: base.clone().addScaledVector(v, s.shift), normal: n, right: u, up: v }
  const source = base
    .clone()
    .addScaledVector(u, s.across)
    .addScaledVector(v, s.along)
    .addScaledVector(n, s.gap)
  // First angle towards +v, then swing towards +u. Roll around the central ray only changes the field.
  const a = rad(s.tilt),
    b = rad(s.swing)
  const forward = n.clone().multiplyScalar(-Math.cos(a)).addScaledVector(v, Math.sin(a))
  const ray = forward.clone().multiplyScalar(Math.cos(b)).addScaledVector(u, Math.sin(b))
  const up = v.clone().multiplyScalar(Math.cos(a)).addScaledVector(n, Math.sin(a))
  const right = ray.clone().cross(up)
  const fieldRight = right.clone().applyAxisAngle(ray, rad(s.roll))
  const fieldUp = up.clone().applyAxisAngle(ray, rad(s.roll))
  // The generic unit limits keep every corner ray on the forward-facing plane.
  const hit = intersect(plane, source, ray)!
  const sid = source.distanceTo(hit)
  const incidence = (Math.acos(clamp(-n.dot(ray), 0, 1)) * 180) / Math.PI
  const offset = local(plane, hit)
  const { w, h } = receptorSize(s)
  const inside = (p: XY) => Math.abs(p.x) <= w / 2 + 1e-8 && Math.abs(p.y) <= h / 2 + 1e-8
  // Jaw settings specify full width and height on a plane 100 cm from the focal spot.
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([x, y]) => {
    const r = ray
      .clone()
      .addScaledVector(fieldRight, (x * s.width) / 200)
      .addScaledVector(fieldUp, (y * s.height) / 200)
    return intersect(plane, source, r)!
  })
  const footprint = corners.map((p) => local(plane, p))
  const span = (key: 'x' | 'y') => {
    const values = footprint.map((p) => p[key])
    return Math.max(...values) - Math.min(...values)
  }
  // Keep a small margin at each edge so an automatic fit can be displayed
  // at the control precision (0.01 cm). This margin is only a UI constraint.
  const canFit = Math.min(w / 2 - Math.abs(offset.x), h / 2 - Math.abs(offset.y)) >= 0.05
  const closed = s.width === 0 || s.height === 0
  const covers = (p: XY) => {
    const relative = planePoint(plane, p).sub(source)
    const depth = relative.dot(ray)
    return (
      !closed &&
      depth > 0 &&
      Math.abs(relative.dot(fieldRight)) <= (depth * s.width) / 200 + 1e-8 &&
      Math.abs(relative.dot(fieldUp)) <= (depth * s.height) / 200 + 1e-8
    )
  }
  const m = s.marker
  const markerCovered =
    m && [-1, 1].every((x) => [-1.5, 1.5].every((y) => covers({ x: m.x + x, y: m.y + y })))
  // Ideal focused linear grid. At coordinate x the slope mismatch between an
  // incoming ray and the septum is (sourceAcross-x)/gap + x/focus.
  // Septa run along v. Ratio × absolute slope mismatch gives a fractional shift
  // in channel widths. One full width is total geometric block in this simplified model.
  const mismatch = (x: number) =>
    Math.abs((s.across - x) / s.gap + x / (s.gridFocus ?? model.gridFocus))
  const gridShift = s.grid === 'None' ? 0 : s.ratio * Math.max(mismatch(-w / 2), mismatch(w / 2))
  const gridAngled = s.grid !== 'None' && Math.abs(s.swing) > 1e-6
  const gridDistance = s.grid !== 'None' && Math.abs(s.gap - (s.gridFocus ?? model.gridFocus)) > 1e-6
  const gridOffAxis = s.grid !== 'None' && Math.abs(s.across) > 1e-6
  return {
    plane,
    source,
    up,
    right,
    ray,
    fieldRight,
    fieldUp,
    sid,
    incidence,
    hit,
    offset,
    w,
    h,
    corners,
    footprint,
    spanX: span('x'),
    spanY: span('y'),
    closed,
    canFit,
    spill: !closed && !footprint.every(inside),
    hits: inside(offset),
    centred: Math.hypot(offset.x, offset.y) < 0.005,
    markerCovered,
    gridShift,
    gridAngled,
    gridDistance,
    gridOffAxis,
    reference: objectGeometry(sid, s.oid, s.focalSpot, incidence),
  }
}
export type Geometry = ReturnType<typeof geometry>
