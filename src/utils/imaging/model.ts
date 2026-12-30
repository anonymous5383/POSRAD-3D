import { erectLeg } from '../../data/exams'
import { Matrix4, Vector3 } from 'three'
import { unzlibSync } from 'fflate'
import { rad, geometry, local, planePoint, type XY, type Geometry } from '../physics'
import type { Exam, Attempt } from '../../data/exams'
export interface Part {
  label: string
  kind: string
  group: string
  vertices: Float32Array
  indices: Uint16Array | Uint32Array
  /** Relative attenuation supplied by a rigged model's material tag. */
  density?: number
}
export interface AnatomyOverride { visible?: boolean; visibleXRay?: boolean; density?: number }
export function decode(raw: Uint8Array) {
  const bytes = unzlibSync(raw)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const text = new TextDecoder()
  if (text.decode(bytes.slice(0, 4)) !== 'PR03') throw new Error('Invalid anatomy data')
  const parts: Part[] = []
  let p = 8
  for (let t = 0; t < view.getUint32(4, true); t++) {
    const len = view.getUint16(p, true),
      count = view.getUint32(p + 2, true) * 3,
      faces = view.getUint32(p + 6, true) * 3
    p += 10
    const [label, kind, group] = text.decode(bytes.slice(p, p + len)).split('|')
    p += len
    const vertices = new Float32Array(count),
      indices = new Uint16Array(faces)
    for (let i = 0; i < count; i++, p += 2) vertices[i] = view.getInt16(p, true) / 100
    for (let i = 0; i < faces; i++, p += 2) indices[i] = view.getUint16(p, true)
    parts.push({ label, kind, group, vertices, indices })
  }
  return parts
}
const assets = import.meta.glob('../../assets/radiographs/*.bin', {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>
const cache = new Map<string, Promise<Part[]>>()
export function loadParts(region: string) {
  const assetRegion = region === 'chest' ? 'chest-custom' : region
  let p = cache.get(assetRegion)
  if (!p) {
    p = fetch(assets['../../assets/radiographs/' + assetRegion + '.bin'])
      .then((r) => {
        if (!r.ok) throw new Error('Anatomy data unavailable')
        return r.arrayBuffer()
      })
      .then((b) => decode(new Uint8Array(b)))
      .catch((err) => {
        cache.delete(assetRegion)
        throw err
      })
    cache.set(assetRegion, p)
  }
  return p
}
const rotateY = (n: number) => new Matrix4().makeRotationY(rad(n))
const rotateX = (n: number) => new Matrix4().makeRotationX(rad(n))
const rotateZ = (n: number) => new Matrix4().makeRotationZ(rad(n))
export function transform(e: Exam, a: Attempt, group = 'main', side = 1) {
  // Local coordinates are cm along receptor right, up and normal. An anatomy
  // anchor stays in world space as the tray moves independently below it.
  const standingLeg = erectLeg(e, a)
  const lift = a.setup.station === 'wall' && a.position === 'Erect' ? a.platformCm ?? 0 : 0
  const anchorY = standingLeg ? (a.midLegCm ?? 26) - 129 : 0
  let turn = a.rotation + (e.poseOps ? 0 : e.asset ? a.part : 0)
  if (e.region === 'chest') turn += 180
  if (e.id === 'knee-lat') turn -= 90
  if (e.id === 'knee-ap') turn += a.part - e.part
  if (e.region === 'lumbar' && !e.poseOps && group === 'hips') turn += a.part
  const matrix = new Matrix4()
    .makeTranslation(
      a.x - (e.depth * Math.tan(rad(e.swing ?? 0))) / Math.cos(rad(e.angle)),
      a.y + lift + anchorY - a.setup.shift - e.depth * Math.tan(rad(e.angle)),
      e.depth + a.lift,
    )
    .multiply(rotateY(turn))
  // PA/AP wrist studies are performed palm-down on the receptor. The regional
  // preview hand axis is reversed in the detector plane, so reverse that axis
  // without changing the radius/ulna forearm line.
  if (e.region === 'wrist' && (e.id === 'wrist-pa' || e.id === 'wrist-ap')) {
    matrix.multiply(rotateZ(180))
  }
  const profile = a.patientType ?? 'Boy'
  const pelvisRegion =
    e.region === 'hip' ||
    e.region === 'pelvis' ||
    e.region === 'acetabulum' ||
    e.region === 'sacroiliac joints' ||
    e.region === 'sacrum' ||
    e.region === 'coccyx' ||
    e.asset === 'girdle'
  const chestRegion =
    e.region === 'chest' || e.region === 'ribs' || e.region === 'sternum' || e.region === 'thoracic'
  const width = pelvisRegion
    ? profile === 'Girl' ? 1.075 : 1
    : chestRegion
      ? 1
      : 1
  if (width !== 1) {
    const pivot = e.anchor ?? [0, 0, 0]
    matrix
      .multiply(new Matrix4().makeTranslation(-pivot[0], -pivot[1], -pivot[2]))
      .multiply(new Matrix4().makeScale(width, 1, 1))
      .multiply(new Matrix4().makeTranslation(pivot[0], pivot[1], pivot[2]))
  }
  // Chest projection calibration. The regional chest mesh is wider and higher
  // than the detector silhouette after the PA 180° transform; keep the lungs
  // as paired tapered fields and place the cardiac silhouette just left of the
  // midline and inferior to the hila. These are teaching-model offsets, not
  // patient-specific measurements.
  if (e.region === 'chest' || e.asset === 'chest') {
    if (group === 'lungs') {
      matrix
        .multiply(new Matrix4().makeTranslation(0, 0.45, 0))
        .multiply(new Matrix4().makeScale(0.94, 1.06, 1))
        .multiply(new Matrix4().makeTranslation(0, -0.45, 0))
    } else if (group === 'heart') {
      matrix
        .multiply(new Matrix4().makeTranslation(1.15, -1.1, 0))
        .multiply(new Matrix4().makeScale(1.06, 1.04, 1))
        .multiply(new Matrix4().makeTranslation(-1.15, 1.1, 0))
    }
  }
  // A wrong posture must change the projected geometry as well as lose the
  // posture rubric mark. These are visual teaching offsets, not patient-motion
  // measurements or clinical angles.
  if (!standingLeg && a.position !== 'Choose posture' && a.position !== e.posture) {
    const wrong = a.position.toLowerCase()
    const expected = e.posture.toLowerCase()
    const angle =
      wrong === 'side-lying' || wrong === 'prone' || wrong === 'erect' || wrong === 'supine'
        ? Math.PI / 2
        : wrong === 'seated' || wrong === 'kneeling'
          ? Math.PI / 7
          : Math.PI / 5
    const pivot = e.anchor ?? [0, 0, 0]
    const direction = wrong === 'prone' || expected === 'erect' ? -1 : 1
    matrix
      .multiply(new Matrix4().makeTranslation(-pivot[0], -pivot[1], -pivot[2]))
      .multiply(rotateZ(direction * angle))
      .multiply(new Matrix4().makeTranslation(pivot[0], pivot[1], pivot[2]))
  }
  if (e.poseOps) {
    // Detector-plane scoring and the central landmark stay in the target frame.
    // Pose operations rotate each anatomical segment about its own pivot in cm.
    if (group === 'target') return matrix
    const [x, y, z] = e.anchor!
    matrix.multiply(new Matrix4().makeTranslation(-x, -y, -z))
    for (const [axis, angle, gain, px, py, pz] of [
      ...(e.poseOps.all ?? []),
      ...(e.poseOps[group] ?? []),
    ]) {
      // The tabletop cassette uses a diagonal fit. The standing shin is vertical.
      if (standingLeg && axis === 'z') continue
      const delta = angle + gain * (a.part - e.part)
      matrix
        .multiply(new Matrix4().makeTranslation(px, py, pz))
        .multiply(axis === 'x' ? rotateX(delta) : axis === 'y' ? rotateY(delta) : rotateZ(delta))
        .multiply(new Matrix4().makeTranslation(-px, -py, -pz))
    }
    if (
      (e.batch === '5J' || e.batch === '5K') &&
      group === 'lungs' &&
      (e.id.endsWith('expiration') || e.id.endsWith('lower') || a.breath !== e.breath)
    ) {
      matrix.multiply(new Matrix4().makeTranslation(0, 2.1, 0))
      matrix.multiply(new Matrix4().makeScale(0.95, 0.82, 0.98))
    }
    return matrix
  }
  if (e.id === 'knee-lat') {
    if (group === 'leg') matrix.multiply(rotateX(a.part))
    if (group === 'patella') matrix.multiply(rotateX(-a.part * 0.32))
  }
  // Move the selected joint to the origin, then flex around the elbow.
  // The forearm stays along the long axis for a forearm view.
  if (e.anchor && group !== 'target') {
    const [x, y, z] = e.anchor
    matrix.multiply(new Matrix4().makeTranslation(-x, -y, -z))
    if (e.flexed) {
      const bend = e.region === 'forearm' ? (group === 'upper' ? -90 : 0) : group === 'lower' ? 90 : 0
      if (bend) matrix.multiply(rotateY(-turn)).multiply(rotateZ(bend)).multiply(rotateY(turn))
    }
  }
  if (e.id === 'wrist-pa' && group === 'hand') matrix.multiply(rotateZ(a.part))
  if (e.region === 'chest' && group === 'shoulder')
    matrix.multiply(new Matrix4().makeTranslation(side * a.part * 0.034, 0, a.part * 0.015))
  if (e.region === 'chest' && group === 'lungs' && a.breath !== e.breath)
    matrix
      .multiply(new Matrix4().makeTranslation(0, 2.1, 0))
      .multiply(new Matrix4().makeScale(0.95, 0.82, 0.98))
  return matrix
}
export const layer = (p: Part) => (/hip bone|^Sacrum/i.test(p.label) ? 'hips' : p.group)
export const sign = (p: Part) => (p.label.startsWith('Right') ? -1 : 1)
export function sourceLocal(g: Geometry) {
  const q = local(g.plane, g.source)
  return new Vector3(q.x, q.y, g.source.clone().sub(g.plane.origin).dot(g.plane.normal))
}
export function project(source: Vector3, p: Vector3) {
  // Intersect S + t(P-S) with local z=0. The scale changes for every vertex.
  const scale = source.z / (source.z - p.z)
  return { x: source.x + (p.x - source.x) * scale, y: source.y + (p.y - source.y) * scale }
}
export function landmarks(e: Exam, a: Attempt) {
  return e.landmarks.map(([label, x, y, z, group], index) => ({
    label: String(label),
    p: new Vector3(+x, +y, +z).applyMatrix4(
      transform(e, a, index === 0 ? 'target' : String(group ?? 'main')),
    ),
  }))
}
export function onField(g: Geometry, s: Attempt['setup'], pt: XY) {
  if (g.closed) return false
  const v = planePoint(g.plane, pt).sub(g.source)
  const distance = v.dot(g.ray)
  return (
    Math.abs(pt.x) <= g.w / 2 &&
    Math.abs(pt.y) <= g.h / 2 &&
    Math.abs(v.dot(g.fieldRight)) * 200 <= distance * s.width &&
    Math.abs(v.dot(g.fieldUp)) * 200 <= distance * s.height
  )
}
export function alignment(e: Exam, a: Attempt) {
  const g = geometry(a.setup),
    source = sourceLocal(g),
    target = landmarks(e, a)[0].p
  const projected = project(source, target)
  // Residual at target depth from the point where the ray crosses that plane.
  const fraction = 1 - target.z / source.z
  const dx = (projected.x - g.offset.x) * fraction,
    dy = (projected.y - g.offset.y) * fraction
  let seen = 0
  const m = transform(e, a, 'target')
    .multiply(rotateY(e.asset && !e.poseOps ? -e.part : 0))
    .multiply(e.id === 'knee-lat' ? rotateY(90) : new Matrix4())
  for (const x of [-0.5, 0, 0.5])
    for (const y of [-0.5, 0, 0.5]) {
      const pt = project(source, new Vector3(x * e.roi[0], y * e.roi[1], 0).applyMatrix4(m))
      if (onField(g, a.setup, pt)) seen++
    }
  return { dx, dy, error: Math.hypot(dx, dy), coverage: seen / 9, projected, g }
}
