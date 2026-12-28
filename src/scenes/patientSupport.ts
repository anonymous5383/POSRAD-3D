import * as T from 'three'
import { minimumPatientDistance, tabletop } from './placement'
import type { PatientRig } from './patientRig'
import type { PatientPosition } from '../data/patient-rig-config'

export function breathExpansion(instruction: string | undefined, time: number) {
  if (instruction === 'Second full inspiration') return 0.047
  if (instruction === 'Suspend after inhalation') return 0.034
  if (instruction === 'Suspend on expiration') return -0.022
  if (
    !instruction ||
    instruction === 'Choose instruction' ||
    instruction === 'Normal breathing' ||
    instruction === 'Gentle shallow breathing'
  )
    return Math.sin(time * 2.2) * (instruction === 'Gentle shallow breathing' ? 0.012 : 0.022)
  return 0
}

// Snapshot the posed surface in patient coordinates. Contact must be the same
// when the skin is hidden. Reuse the snapshot for changes of yaw and gap.
export function supportPoints(rig: PatientRig) {
  const body = rig.body!
  rig.root.updateWorldMatrix(true, true)
  body.updateMatrixWorld(true)
  const count = body.geometry.attributes.position.count
  const points = new Float32Array(count * 3)
  const p = new T.Vector3()
  for (let i = 0; i < count; i++) body.getVertexPosition(i, p).toArray(points, i * 3)
  return points
}

export function placePatient(
  group: T.Group,
  rig: PatientRig,
  points: Float32Array,
  position: PatientPosition,
  plane: T.Vector3,
  gap: number,
  stool: T.Object3D,
  couch?: T.Vector3,
) {
  const lying = position !== 'Erect' && position !== 'Seated' && position !== 'Kneeling'
  const body = rig.body!
  group.updateWorldMatrix(true, true)
  const world = body.matrixWorld,
    local = new T.Matrix4().copy(group.matrixWorld).invert().multiply(world)
  let nearest = Infinity,
    base = Infinity,
    seat = Infinity
  const p = new T.Vector3(),
    q = new T.Vector3()
  for (let i = 0; i < points.length; i += 3) {
    p.fromArray(points, i).applyMatrix4(world)
    if (lying) {
      if(couch) p.sub(couch)
      if (Math.abs(p.x - tabletop[0]) <= 1.16 && Math.abs(p.z - tabletop[2]) <= 0.409)
        nearest = Math.min(nearest, p.y)
    } else {
      base = Math.min(base, p.y)
      if (position === 'Seated') {
        q.fromArray(points, i).applyMatrix4(local)
        if (q.x * q.x + q.z * q.z < 0.219 ** 2 && q.y > 0.22) seat = Math.min(seat, q.y)
      }
    }
  }
  let leftFoot = Infinity, rightFoot = Infinity
  const leftAnkle = rig.joints.get('ankleLeft')!.getWorldPosition(new T.Vector3())
  const rightAnkle = rig.joints.get('ankleRight')!.getWorldPosition(new T.Vector3())
  if (!lying) {
    // Preserve the intentional along-detector translation in exam mode.
    const offset = group.parent?.matrixWorld.elements[13] ?? 0
    group.position.y += offset - base
    if (position === 'Seated' && Number.isFinite(seat)) {
      stool.position.y = -group.position.y - offset
      stool.scale.y = Math.max(0.01, seat + group.position.y + offset) / 0.3735
    }
    for (let i = 0; i < points.length; i += 3) {
      p.fromArray(points, i).applyMatrix4(world)
      if (position === 'Erect' && p.y - base < .012) {
        const l = p.distanceToSquared(leftAnkle), r = p.distanceToSquared(rightAnkle)
        if (Math.min(l,r) < .18 ** 2) {
          if (l < r) leftFoot = Math.min(leftFoot,p.y-base)
          else rightFoot = Math.min(rightFoot,p.y-base)
        }
      }
      if (
        Math.abs(p.y - base + offset - plane.y / 100) < 0.354 &&
        Math.abs(p.x - plane.x / 100) < 0.334
      )
        nearest = Math.min(nearest, p.z)
    }
  }
  group.userData.support = {left: leftFoot < .012, right: rightFoot < .012,
    overlaps: Number.isFinite(nearest)}
  if (Number.isFinite(nearest)) {
    const clearance = minimumPatientDistance(lying ? 'table' : 'wall', plane.y) + gap
    const axis = lying ? 'y' : 'z'
    group.position[axis] += (plane[axis] + clearance) / 100 - nearest
  }
  group.updateWorldMatrix(true, true)
  body.updateMatrixWorld(true)
  // The skinned mesh's default rest-pose sphere would reject clicks on raised arms.
  body.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 2.5)
}

// Height above the supporting surface, independent of the current platform lift.
export function lowerLegCentre(rig: PatientRig, supportY: number, left: boolean) {
  const knee = rig.joints.get(left ? 'kneeLeft' : 'kneeRight')!
  const ankle = rig.joints.get(left ? 'ankleLeft' : 'ankleRight')!
  const mid = (knee.matrixWorld.elements[13] + ankle.matrixWorld.elements[13]) / 2
  return Math.round((mid - supportY) * 1000) / 10
}

// Static teaching estimate. Segment weights are approximate fractions, not force readings.
export function standingBalance(rig: PatientRig, support?: {left:boolean;right:boolean}) {
  const point = (id: Parameters<typeof rig.joints.get>[0]) =>
    new T.Vector3().setFromMatrixPosition(rig.joints.get(id)!.matrixWorld)
  const left = point('ankleLeft'), right = point('ankleRight')
  const center = point('pelvis').multiplyScalar(.22)
    .addScaledVector(point('thoracic'), .32).addScaledVector(point('head'), .08)
  for (const side of ['Left','Right'] as const) {
    center.addScaledVector(point(`hip${side}`), .06)
      .addScaledVector(point(`knee${side}`), .07)
      .addScaledVector(point(`ankle${side}`), .01)
      .addScaledVector(point(`elbow${side}`), .035)
      .addScaledVector(point(`wrist${side}`), .015)
  }
  const axis = left.clone().sub(right).setY(0)
  const offset = center.sub(right).setY(0)
  const fraction = offset.dot(axis) / Math.max(.0001,axis.lengthSq())
  const distance = offset.addScaledVector(axis,-fraction).length()
  const lifted = support ? !support.left || !support.right : Math.abs(left.y-right.y) > .035
  const load = lifted ? Number(support ? support.left : left.y < right.y) : T.MathUtils.clamp(fraction,0,1)
  return { left: Math.round(load*100), unstable: lifted || distance > .13 || fraction < 0 || fraction > 1 }
}
