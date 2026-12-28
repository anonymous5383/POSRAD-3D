import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as T from 'three'
import { decode } from '../utils/imaging/model'
import { testPatient } from '../scenes/testPatient'
import { disposeObject } from '../scenes/model'
import { PatientPoseController } from '../scenes/patientPoseController'
import {
  initial,
  aligned,
  defaultRange,
  laserZ,
  offset,
  parkZ,
  protocols,
  scanZ,
  canScout,
  pass,
  positionAt,
  sliceLevel,
  lastSlice,
  type Region,
} from './exam'
import { axial, scout, resolution } from './images'
import { gantry, tabletop, lift, pedestal, supports } from './scanner'
import { suite } from './suite'
import { framing } from './Scene'

const regions = Object.keys(protocols) as Region[]
describe('CT positioning', () => {
  it.each(regions)('registers %s in either entry direction', (region) => {
    const p = protocols[region],
      range = defaultRange(region)
    for (const feet of [true, false]) {
      const s = aligned({ ...initial, region, feet })
      const direction = feet ? -1 : 1
      expect(parkZ - s.travel - direction * (p.center - 850)).toBe(laserZ)
      expect(canScout(s)).toBe(true)
      expect(canScout({ ...s, travel: s.travel + 40 })).toBe(false)
      for (const delta of [-25, 0, 25]) {
        const actual = { ...s, travel: s.travel + delta }
        for (const level of [range.upper, 0, range.lower]) {
          expect(scanZ(actual, level) - direction * (p.center - 850 + level + offset(actual))).toBe(
            0,
          )
        }
      }
      expect(sliceLevel(range, lastSlice(range))).toBeGreaterThanOrEqual(range.lower)
      expect(sliceLevel(range, lastSlice(range) + 1)).toBeLessThan(range.lower)
    }
  })
  it('feeds at a constant speed during acquisition, with no jump at either end', () => {
    const p = pass(940, 590, 210)
    expect(positionAt(p, 0)).toBe(940)
    expect(positionAt(p, p.startTime)).toBe(590)
    expect(positionAt(p, (p.startTime + p.duration) / 2)).toBeCloseTo(400)
    expect(positionAt(p, p.duration + 200)).toBe(210)
  })
  it.each(regions)('creates an AP scout and distinct axial sections from %s meshes', (region) => {
    const parts = decode(readFileSync('src/assets/radiographs/' + region + '.bin'))
    const s = aligned({ ...initial, region })
    const projection = scout(parts, s)
    const first = axial(parts, s, 0, 'Standard'),
      second = axial(parts, s, 55, 'Standard')
    expect(projection.length).toBe(resolution ** 2)
    expect(projection.filter((v) => v > 60).length).toBeGreaterThan(9000)
    expect(first.filter((v) => v >= 180).length).toBeGreaterThan(200)
    expect(first.filter((v, i) => v !== second[i]).length).toBeGreaterThan(1000)
  })
})

describe('CT geometry', () => {
  afterEach(() => vi.unstubAllGlobals())
  it.each([false, true])(
    'keeps the bore open and the table inside the aperture in low graphics %s',
    (low) => {
      const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) })
      vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
      const shell = gantry(low)
      shell.updateMatrixWorld()
      // Rays through the patient opening must miss the gantry. The annulus
      // and shell must occlude rays outside it, including at the very top.
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8
        for (const r of [0, 0.419, 0.46, 0.63, 0.8]) {
          const ray = new T.Raycaster(
            new T.Vector3(r * Math.sin(a), 1.08 + r * Math.cos(a), 2),
            new T.Vector3(0, 0, -1),
          )
          expect(ray.intersectObject(shell).length > 0, 'radius ' + r + ' at ' + i).toBe(r > 0.425)
        }
      }
      const room = suite(low)
      const operator = framing('Control room', 1.4)
      room.clip(operator.eye, true)
      room.group.updateMatrixWorld(true)
      const sight = new T.Raycaster(
        operator.eye,
        new T.Vector3(0, 1.17, 0.1).sub(operator.eye).normalize(),
        0,
        5,
      )
      const hits = sight.intersectObject(room.group)
      expect(
        hits.filter(
          (h) => !(h.object as T.Mesh<T.BufferGeometry, T.Material>).material.transparent,
        ),
      ).toHaveLength(0)
      const items = [shell, room.group, pedestal(low), lift(low), tabletop(low), supports(low)]
      for (const item of items) {
        const box = new T.Box3().setFromObject(item)
        expect(Number.isFinite(box.max.y)).toBe(true)
        expect(box.isEmpty()).toBe(false)
      }
      const bed = new T.Box3().setFromObject(items[4])
      expect(Math.hypot(bed.max.x + 0.035, 0.175 - bed.min.y)).toBeLessThan(0.425)
      for (const item of items) disposeObject(item)
    },
  )
  it.each(['Girl', 'Boy'] as const)(
    'clears the bore with arms raised or lowered on %s',
    async (profile) => {
      const rig = await testPatient(profile),
        p = new PatientPoseController(rig)
      p.setPatientPosition('Supine')
      p.setBodySize(170, 'Average')
      p.setProfile(profile)
      for (const arms of [0, 176]) {
        for (const joint of ['shoulderLeft', 'shoulderRight'] as const)
          p.setJointAngle(joint, 'flexion', arms)
        rig.root.updateMatrixWorld(true)
        const box = new T.Box3().setFromObject(rig.body!, true)
        const maxX = Math.max(-box.min.x, box.max.x)
        const maxZ = Math.max(-box.min.z, box.max.z)
        expect(Math.hypot(maxX + 0.035, maxZ + 0.035)).toBeLessThan(0.425)
        expect(box.max.y - 0.85).toBeLessThan(1.31)
        expect(box.min.z).toBeGreaterThan(-0.16)
      }
      rig.dispose()
    },
  )
  it('frames gantry and parked table in the overview on wide and narrow viewports', () => {
    for (const ratio of [0.65, 1, 1.3, 1.7]) {
      const { eye, target } = framing('Overview', ratio)
      const camera = new T.PerspectiveCamera(38, ratio, 0.024, 42)
      camera.position.copy(eye)
      camera.lookAt(target)
      camera.updateMatrixWorld()
      for (const point of [
        [1.05, 0.8, 0.4],
        [-1.05, 0.8, 0.4],
        [0, 2.07, 0],
        [0.33, 0.05, 2.38],
        [-0.267, 0.94, 2.955],
        [0.267, 0.94, 2.955],
        [-1.52, 1.62, 1.03],
      ]) {
        const v = new T.Vector3(...point).project(camera)
        expect(Math.abs(v.x), point + ' at ' + ratio).toBeLessThan(0.98)
        expect(Math.abs(v.y), point + ' at ' + ratio).toBeLessThan(0.92)
      }
    }
  })
})
