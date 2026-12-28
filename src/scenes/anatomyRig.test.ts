import * as T from 'three'
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { PatientPoseController, type PatientJointId } from './patientPoseController'
import { patientJointConfig } from '../data/patient-rig-config'
import { testPatient } from './testPatient'
import { standingBalance, breathExpansion, lowerLegCentre, placePatient, supportPoints } from './patientSupport'
import { standingPoint, tabletop } from './placement'
import type { PatientRig } from './patientRig'

describe.each(['Boy', 'Girl'] as const)('patient %s', (profile) => {
  let rig: PatientRig, p: PatientPoseController
  beforeAll(async () => {
    rig = await testPatient(profile)
    p = new PatientPoseController(rig)
  }, 15000)
  afterAll(() => rig.dispose())
  beforeEach(() => {
    rig.root.removeFromParent()
    rig.breathe(0)
    p.resetAll()
    rig.display('Skeleton', 0.18)
    rig.root.updateMatrixWorld(true)
  })
  it('supports both the raised patient and the lower-leg centre at the wall', () => {
    p.setPatientPosition('Erect')
    const base = new T.Group(), patient = new T.Group()
    base.add(patient)
    patient.add(rig.root)
    const points = supportPoints(rig)
    const place = () => {
      patient.position.set(...standingPoint)
      placePatient(patient, rig, points, 'Erect', new T.Vector3(141, 60, -107), 0, new T.Group())
    }
    place()
    expect(patient.userData.support).toMatchObject({left:true,right:true,overlaps:true})
    const mid = lowerLegCentre(rig, 0, false)
    expect(mid).toBeGreaterThan(20)
    expect(mid).toBeLessThan(50)
    base.position.y = (60 - mid) / 100
    place()
    expect(lowerLegCentre(rig, 0, false)).toBeCloseTo(60, 1)
    let floor = Infinity
    const q = new T.Vector3()
    for (let i = 0; i < points.length; i += 3)
      floor = Math.min(floor, q.fromArray(points, i).applyMatrix4(rig.body!.matrixWorld).y)
    expect(floor).toBeCloseTo(base.position.y, 4)
  })
  function center(label: RegExp) {
    const mesh = rig.internal.find((m) => label.test(m.name))!
    mesh.updateWorldMatrix(true, false)
    return mesh.geometry.boundingBox!.getCenter(new T.Vector3()).applyMatrix4(mesh.matrixWorld)
  }
  it('has all named meshes, labels, indexed skin and finite normalized skin weights', () => {
    expect(rig.internal.length + 1).toBe(profile === 'Girl' ? 934 : 393)
    expect(rig.internal.filter((m) => m.visible)).toHaveLength(profile === 'Girl' ? 249 : 265)
    expect(rig.internal.some((m) => m.name.includes('(adapted from male)'))).toBe(
      profile === 'Girl',
    )
    expect(rig.internal.some((m) => /costal cartilage/i.test(m.name))).toBe(true)
    expect(
      rig.internal.every(
        (m) => m.parent?.isObject3D && m.userData.poseJointId in patientJointConfig,
      ),
    ).toBe(true)
    const { skinWeight: w, skinIndex: i } = rig.body!.geometry.attributes
    let error = 0
    for (let k = 0; k < w.count; k++) {
      const sum = w.getX(k) + w.getY(k) + w.getZ(k) + w.getW(k)
      error = Math.max(error, Math.abs(1 - sum))
      if (i.getX(k) >= rig.body!.skeleton.bones.length) throw Error('invalid weight')
    }
    expect(error).toBeLessThan(1e-5)
    rig.display('Organs', 0)
    expect(rig.body!.visible).toBe(false)
    expect(rig.internal.every((m) => m.visible === (m.userData.layer === 'Organs'))).toBe(true)
    rig.display('Skin', 1)
    expect(rig.body!.visible).toBe(true)
    expect(rig.internal.some((m) => m.visible)).toBe(false)
  })
  it('drives every configured motion with the real geometry attached', () => {
    for (const [id, def] of Object.entries(patientJointConfig)) {
      const joint = id as PatientJointId
      expect(Object.keys(def.motions).length).toBeGreaterThan(0)
      const target = rig.joints.get(joint)!
      const attached = rig.internal.filter((m) => m.userData.poseJointId === id)
      expect(attached.length, id).toBeGreaterThan(0)
      for (const [name, motion] of Object.entries(def.motions)) {
        p.resetJoint(joint)
        target.updateWorldMatrix(true, true)
        const before = attached.map((m) => m.matrixWorld.clone())
        p.setJointAngle(joint, name, Math.min(20, motion.max))
        target.updateWorldMatrix(true, true)
        expect(
          attached.some((m, k) => !m.matrixWorld.equals(before[k])),
          id + '.' + name,
        ).toBe(true)
      }
      p.resetJoint(joint)
    }
  })
  it('picks the named bone through the hidden surface and respects visibility overrides', () => {
    const arm = center(/^Left humerus/)
    const ray = new T.Raycaster(arm.clone().add(new T.Vector3(0, 0, 1)), new T.Vector3(0, 0, -1))
    const hits = () => ray.intersectObject(rig.root).map((hit) => hit.object.name)
    rig.display('Skeleton', 0)
    expect(hits().some((name) => /^Left humerus/.test(name))).toBe(true)
    rig.display('Skeleton', 0, { 'Left humerus': { visible: false } })
    expect(hits().some((name) => /^Left humerus/.test(name))).toBe(false)
  })
  it('preserves a vertical exam drag and an intentional distance from the wall', () => {
    const parent = new T.Group(),
      group = new T.Group(),
      plane = new T.Vector3(141, 129, -93)
    parent.position.y = 0.051
    parent.add(group)
    group.position.set(...standingPoint)
    group.add(rig.root)
    placePatient(group, rig, supportPoints(rig), 'Erect', plane, 3, new T.Group())
    const bounds = new T.Box3().setFromObject(rig.body!, true)
    expect(bounds.min.y).toBeCloseTo(0.051, 4)
    expect(group.position.z).toBeGreaterThan(plane.z / 100 + 0.055)
  })
  it('abducts left away from trunk, flexes elbow forward, and bends knees back', () => {
    const arm = center(/^Left humerus/),
      radius = center(/^Left radius/),
      shin = center(/^Right tibia/)
    p.setJointAngle('shoulderLeft', 'abduction', 90)
    expect(center(/^Left humerus/).x).toBeGreaterThan(arm.x + 0.07)
    p.resetJoint('shoulderLeft')
    p.setJointAngle('elbowLeft', 'flexion', 90)
    expect(center(/^Left radius/).z).toBeGreaterThan(radius.z + 0.06)
    p.setJointAngle('kneeRight', 'flexion', 90)
    expect(center(/^Right tibia/).z).toBeLessThan(shin.z - 0.09)
  })
  it('rolls the scapula and clavicle together and restores neutral', () => {
    const scap = center(/^Left scapula/), clav = center(/^Left clavicle/)
    p.setShoulderForward(100)
    expect(center(/^Left scapula/).x).toBeGreaterThan(scap.x)
    expect(center(/^Left clavicle/).z).toBeGreaterThan(clav.z)
    p.setShoulderForward(0)
    expect(center(/^Left scapula/).distanceTo(scap)).toBeLessThan(.0001)
    rig.root.updateMatrixWorld(true)
    const load = standingBalance(rig).left
    p.setJointAngle('thoracic','lateralFlexion',30)
    rig.root.updateMatrixWorld(true)
    expect(standingBalance(rig).left).toBeLessThan(load)
  })
  it('moves chest, lungs and skin together during breathing and holds on request', () => {
    const bone = center(/Body of sternum/),
      lung = center(/lung/i),
      head = center(/Mandible/)
    const before = supportPoints(rig)
    rig.breathe(breathExpansion('Normal breathing', 0.7))
    const after = supportPoints(rig)
    expect(center(/Body of sternum/).distanceTo(bone)).toBeGreaterThan(0.0005)
    expect(center(/lung/i).distanceTo(lung)).toBeGreaterThan(0.0003)
    expect(center(/Mandible/).distanceTo(head)).toBeLessThan(1e-7)
    expect(after.some((x, k) => Math.abs(x - before[k]) > 0.001)).toBe(true)
    expect(breathExpansion('Suspend breathing', 0.7)).toBe(0)
    expect(breathExpansion('Suspend after inhalation', 1)).toBe(
      breathExpansion('Suspend after inhalation', 4),
    )
  })
  it.each([
    'Erect',
    'Seated',
    'Kneeling',
    'Supine',
    'Prone',
    'Lateral decubitus left',
    'Lateral decubitus right',
  ] as const)('supports the hidden skin in %s', (position) => {
    p.setPatientPosition(position)
    rig.display('Skeleton', 0)
    const upright = position === 'Erect' || position === 'Seated' || position === 'Kneeling'
    const group = new T.Group(),
      seat = new T.Group(),
      turn = new T.Group()
    const plane = upright
      ? new T.Vector3(141, position === 'Seated' || position === 'Kneeling' ? 86 : 129, -93)
      : new T.Vector3(0, 65, 0)
    group.position.set(...(upright ? standingPoint : tabletop))
    group.add(turn, seat)
    if (upright) group.rotation.y = 0.6
    else {
      group.rotation.y = -Math.PI / 2
      turn.rotation.x = -Math.PI / 2
      turn.position.z = 0.825
      rig.root.rotation.y =
        position === 'Prone'
          ? Math.PI
          : position === 'Supine'
            ? 0
            : position.endsWith('left')
              ? Math.PI / 2
              : -Math.PI / 2
    }
    turn.add(rig.root)
    const points = supportPoints(rig)
    const gap = position === 'Erect' ? 2 : 0
    placePatient(group, rig, points, position, plane, gap, seat)
    let nearest = Infinity,
      floor = Infinity,
      chair = Infinity
    const q = new T.Vector3()
    for (let k = 0; k < points.length; k += 3) {
      q.fromArray(points, k).applyMatrix4(rig.body!.matrixWorld)
      floor = Math.min(floor, q.y)
      if (upright && Math.abs(q.x - 1.41) < 0.334 && Math.abs(q.y - plane.y / 100) < 0.354)
        nearest = Math.min(nearest, q.z)
      if (
        position === 'Seated' &&
        Math.hypot(q.x - group.position.x, q.z - group.position.z) < 0.219
      )
        chair = Math.min(chair, q.y)
    }
    if (upright) {
      expect(nearest).toBeCloseTo((plane.z + 2.5 + gap) / 100, 4)
      expect(floor).toBeCloseTo(0, 4)
      if (position === 'Seated') {
        expect(chair).toBeCloseTo(seat.scale.y * 0.3735, 3)
        expect(chair).toBeGreaterThan(0.26)
      }
    } else expect(floor).toBeCloseTo(tabletop[1] + 0.002, 4)
    rig.root.rotation.set(0, 0, 0)
  })
})

it('transfers seated posture, size and arm edits when switching between the two real profiles', async () => {
  const male = await testPatient('Boy')
  const female = await testPatient('Girl')
  try {
    const controller = new PatientPoseController(male)
    controller.setBodySize(184, 'Large')
    controller.setJointAngle('kneeRight', 'flexion', 35)
    controller.setPatientPosition('Seated')
    controller.setJointAngle('elbowLeft', 'flexion', 75)
    for (const target of [female, male]) {
      controller.bindRig(target)
      expect(controller.getPose().profile).toBe(target.profile)
      expect(target.root.scale.y).toBeCloseTo(184 / 170)
      expect(target.joints.get('elbowLeft')!.rotation.x).toBeCloseTo((-75 * Math.PI) / 180)
      expect(target.joints.get('kneeRight')!.rotation.x).toBeCloseTo(Math.PI / 2)
      expect(target.joints.get('hipLeft')!.rotation.x).toBeCloseTo(-Math.PI / 2)
    }
  } finally {
    female.dispose()
    male.dispose()
  }
}, 15000)
