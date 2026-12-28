import { describe, expect, it } from 'vitest'
import { Box3, Euler, Matrix4, Vector3 } from 'three'
import { equipment, shot, views } from '../data/room'
import { supineOrigin, tabletop, standingPoint } from './placement'
import { createPatientRig } from './patientRig'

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
  it('rests the articulated patient on the floor at erect height', () => {
    const model = createPatientRig().root
    model.updateMatrixWorld(true)
    const bounds = new Box3().setFromObject(model, true)
    bounds.translate(new Vector3(...standingPoint))
    expect(Math.abs(bounds.min.y)).toBeLessThan(0.005)
    expect(bounds.max.y).toBeGreaterThan(1.6)
    expect(bounds.min.x).toBeGreaterThan(tabletop[0] + 1.16)
  })

  it.each([1, -1])('fits the full supine patient within the table facing %d', (direction) => {
    const model = createPatientRig().root
    model.updateMatrixWorld(true)
    const bounds = new Box3().setFromObject(model, true)
    const local = new Matrix4()
      .makeRotationFromEuler(new Euler(-Math.PI / 2, 0, 0))
      .setPosition(supineOrigin[0], supineOrigin[1] + 0.037, supineOrigin[2])
    const parent = new Matrix4().makeRotationY((direction * Math.PI) / 2).setPosition(...tabletop)
    bounds.applyMatrix4(parent.multiply(local))
    expect(bounds.min.x).toBeGreaterThan(tabletop[0] - 1.16)
    expect(bounds.max.x).toBeLessThan(tabletop[0] + 1.16)
    expect(bounds.min.z).toBeGreaterThan(tabletop[2] - 0.409)
    expect(bounds.max.z).toBeLessThan(tabletop[2] + 0.409)
    expect(Math.abs(bounds.min.y - tabletop[1])).toBeLessThan(0.02)
  })
})
