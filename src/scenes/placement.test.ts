import { describe, expect, it } from 'vitest'
import { Box3, Vector3 } from 'three'
import { equipment, shot, views } from '../data/room'
import { tabletop, standingPoint } from './placement'
import { testPatient } from './testPatient'
import { PatientPoseController } from './patientPoseController'
import { supportPoints, placePatient } from './patientSupport'
import { Group } from 'three'

describe('room views', () => {
  it.each(views)('has a finite camera and a distinct target for %s', (view) => {
    for (const ratio of [0.55, 1.3, 1.8]) {
      const { eye, look } = shot(view, null, ratio)
      const distance = new Vector3(...eye).distanceTo(new Vector3(...look))
      expect(distance).toBeGreaterThan(0.6)
      expect(distance).toBeLessThan(18)
    }
  })
  it('can inspect every unique item', () => {
    expect(new Set(equipment.map((e) => e.id)).size).toBe(equipment.length)
    equipment.forEach((item) =>
      expect(shot('Free orbit', item.id, 1.4)).toEqual({ eye: item.eye, look: item.look }),
    )
  })
})
describe('posable patient geometry', () => {
  it('rests the articulated patient on the floor at erect height', async () => {
    const rig = await testPatient('Boy')
    const model = rig.root
    model.updateMatrixWorld(true)
    const bounds = new Box3().setFromObject(rig.body!, true)
    bounds.translate(new Vector3(...standingPoint))
    expect(Math.abs(bounds.min.y)).toBeLessThan(0.005)
    expect(bounds.max.y).toBeGreaterThan(1.6)
    expect(bounds.min.x).toBeGreaterThan(tabletop[0] + 1.16)
  })

  it.each([1, -1])('fits the full supine patient within the table facing %d', async (direction) => {
    const rig = await testPatient('Girl')
    const model = rig.root
    const controller = new PatientPoseController(rig)
    controller.setBodySize(170, 'Average')
    const parentGroup = new Group()
    parentGroup.add(model)
    model.rotation.x = -Math.PI / 2
    model.position.set(0, 0.145, 0.846)
    parentGroup.position.set(...tabletop)
    parentGroup.rotation.y = (direction * Math.PI) / 2
    placePatient(parentGroup, rig, supportPoints(rig), 'Supine', new Vector3(0, 65, 0), 0, new Group())
    model.updateMatrixWorld(true)
    const bounds = new Box3().setFromObject(rig.body!, true)
    expect(bounds.min.x).toBeGreaterThan(tabletop[0] - 1.16)
    expect(bounds.max.x).toBeLessThan(tabletop[0] + 1.16)
    expect(bounds.min.z).toBeGreaterThan(tabletop[2] - 0.409)
    expect(bounds.max.z).toBeLessThan(tabletop[2] + 0.409)
    expect(Math.abs(bounds.min.y - tabletop[1])).toBeLessThan(0.02)
    const lift = new Group()
    lift.add(parentGroup)
    const snapshot = supportPoints(rig)
    for (const sign of [-1, 1]) {
      lift.position.set(0.58 * sign, 0.14 * sign, -0.16 * sign)
      placePatient(
        parentGroup,
        rig,
        snapshot,
        'Supine',
        new Vector3(0, 65, 0),
        0,
        new Group(),
        lift.position,
      )
      const moved = new Box3().setFromObject(rig.body!, true)
      expect(moved.min.sub(lift.position).distanceTo(bounds.min)).toBeLessThan(0.0001)
    }
  })
})
