import * as T from 'three'
import type { PatientProfile } from '../data/patient-rig-config'
import type { PatientJointId } from './patientPoseController'

export interface AnatomySource {
  scene: T.Group
  profile: PatientProfile
  csv: string
}

export const patientFiles = {
  Boy: '/models/male_body.parts.glb',
  // The web rig is the source of truth for the female patient.  Keep the
  // previous derived assets out of the runtime so her radiographs cannot
  // silently fall back to the old mesh.
  // Female assets are intentionally removed pending the next supplied model.
  Girl: '/models/male_body.parts.glb',
}
export const jointMapFile = '/models/skeleton_parts_list.csv'

export type Layer = 'Skin' | 'Skeleton' | 'Organs'
export type PartSource = {
  mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
  name: string
  transform: T.Matrix4
  bounds: T.Box3
  layer: Layer
  binding: string
}

// Estimated centres in the original GLBs, in millimetres. Male centres use
// skeleton_light joint translations. The adapted atlas has a different origin,
// wider hips and abducted arms, so it needs its own landmarks.
function landmarks(female: boolean) {
  const points = new Map<string, T.Vector3>()
  const add = (name: string, x: number, y: number, z: number) =>
    points.set(name, new T.Vector3(x, y, z).multiplyScalar(0.001))
  if (female) {
    add('pelvis', -10, 882, -95)
    add('lumbar', -6, 940, -100)
    add('thoracic', -5, 1118, -121)
    add('cervical', -6, 1390, -96)
    add('head', -10, 1493, -74)
    add('jaw', -12, 1522, -42)
  } else {
    add('pelvis', 1, 882, 43)
    add('lumbar', 0, 923, 81)
    add('thoracic', -2, 1072, 65)
    add('cervical', -4, 1387, 77)
    add('head', -5, 1491, 85)
    add('jaw', -2, 1516, 104)
  }
  for (const side of ['Left', 'Right']) {
    const s = side === 'Left' ? 1 : -1
    const limb = (id: string, x: number, y: number, z: number, offset = 0) =>
      add(id + side, offset + s * x, y, z)
    if (female) {
      limb('clavicle', 15, 1347, -30)
      limb('scapula', 134, 1363, -100)
      limb('shoulder', 151, 1331, -95, -2)
      limb('elbow', 270, 1084, -104, -3)
      limb('forearm', 286, 1076, -99, -3)
      limb('wrist', 380, 865, -65, -5)
      limb('fingers', 399, 801, -52, -5)
      limb('hip', 118, 810, -71, -10)
      limb('knee', 137, 427, -74, -10)
      limb('ankle', 135, 71, -75, -10)
      limb('foot', 150, 22, 20, -10)
    } else {
      limb('clavicle', 16, 1348, 132)
      limb('scapula', 144, 1364, 63)
      limb('shoulder', 162, 1329, 72, -1)
      limb('elbow', 209, 1055, 66, -1)
      limb('forearm', 231, 1045, 67, -1)
      limb('wrist', 256, 807, 116, -1)
      limb('fingers', 267, 737, 136, -1)
      limb('hip', 80, 824, 93)
      limb('knee', 73, 423, 65)
      limb('ankle', 74, 67, 70)
      limb('foot', 100, 18, 170)
    }
  }
  return points
}

const clean = (n: string) =>
  n
    .replace(/_/g, ' ')
    .replace(/\s*\(adapted from male\)$/i, '')
    .trim()
    .toLowerCase()
function skeletalBinding(name: string, map: Map<string, string>) {
  const key = clean(name)
  const joint = map.get(key)
  if (!joint) {
    if (/lumbar/.test(key)) return 'lumbar'
    if (/thoracic/.test(key)) return 'thoracic'
    if (/cervical|vertebral bone/.test(key)) return 'cervical'
    if (/sacrum|coccyx|ischium|ilium|pubis/.test(key)) return 'pelvis'
    throw Error('Missing skeleton binding for ' + name)
  }
  if (/^L\d/.test(joint)) return 'lumbar'
  if (/^C\d/.test(joint)) return 'cervical'
  if (/^T\d/.test(joint)) return /rib/.test(key) ? 'chest' : 'thoracic'
  if (joint === 'thorax') return 'chest'
  if (!/^[LR]_/.test(joint)) return joint
  const side = joint[0] === 'L' ? 'Left' : 'Right'
  const id = joint.slice(2).replace('_rotation', '')
  if (id === 'thumb_cmc') return 'wrist' + side
  return id + side
}

function organBinding(center: T.Vector3, points: Map<string, T.Vector3>) {
  const y = center.y
  if (y >= points.get('head')!.y - 0.02) return 'head'
  if (y >= points.get('cervical')!.y) return 'cervical'
  if (y >= points.get('thoracic')!.y - 0.02) return 'chest'
  if (y >= points.get('lumbar')!.y) return 'lumbar'
  return 'pelvis'
}

export function fitAnatomy({ scene, profile, csv }: AnatomySource) {
  const lookup = new Map<string, string>()
  for (const line of csv.trim().split(/\r?\n/).slice(1)) {
    const [name, , , joint] = line.split(',')
    lookup.set(clean(name), joint.replace(/^joint_/, ''))
  }
  const female = profile === 'Girl'
  const points = landmarks(female)
  scene.updateMatrixWorld(true)
  const skin = scene.children.find((n) => n.name === 'Skin')
  if (!skin) throw Error('Expected named anatomy layers')
  const box = new T.Box3().setFromObject(skin, true)
  const scale = 1.7 / (box.max.y - box.min.y)
  const fit = new T.Matrix4()
    .makeTranslation(female ? 0.01 : 0.001, -box.min.y, female ? 0.083 : -0.077)
    .premultiply(new T.Matrix4().makeScale(scale, scale, scale))
  for (const p of points.values()) p.applyMatrix4(fit)
  const parts: PartSource[] = []
  for (const layer of ['Skin', 'Skeleton', 'Organs'] as const) {
    const group = scene.children.find((n) => n.name === layer)
    if (!group) throw Error('Missing ' + layer)
    for (const part of group.children) {
      const name = String(part.userData.name || part.name.replace(/_/g, ' '))
      part.traverse((obj) => {
        if (!(obj instanceof T.Mesh)) return
        const transform = fit.clone().multiply(obj.matrixWorld)
        const geo = obj.geometry
        if (!geo.boundingBox) geo.computeBoundingBox()
        const bounds = geo.boundingBox.clone().applyMatrix4(transform) as T.Box3
        const center = bounds.getCenter(new T.Vector3())
        const binding =
          layer === 'Skeleton' ? skeletalBinding(name, lookup) : organBinding(center, points)
        if (binding.includes('_')) {
          // The proximal end is toward the wrist for fingers, toward the heel for toes.
          if (binding.startsWith('toe')) center.z = T.MathUtils.lerp(bounds.min.z, center.z, 0.22)
          else center.y = T.MathUtils.lerp(bounds.max.y, center.y, 0.22)
          points.set(binding, center)
        }
        parts.push({ name, mesh: obj, transform, bounds, layer, binding })
      })
    }
  }
  return { points, parts, female }
}

export function parentJoint(key: string): PatientJointId {
  if (key === 'chest') return 'thoracic'
  if (!key.includes('_')) return key as PatientJointId
  return ((key.startsWith('toe') ? 'foot' : 'fingers') +
    (key.endsWith('Left') ? 'Left' : 'Right')) as PatientJointId
}
