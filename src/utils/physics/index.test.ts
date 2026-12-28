import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import unit from '../../data/teaching-unit.json'
import {
  adjust,
  angleCosine,
  centreTube,
  fitField,
  geometry,
  intersect,
  newSetup,
  objectGeometry,
  planePoint,
  projectLandmark,
  rad,
  receptorSize,
} from './index'

describe.each(['table', 'wall'] as const)('%s source and image plane', (station) => {
  const defaults = newSetup(station)
  const model = unit[station]
  it('starts with a perpendicular, centred ray and a contained field', () => {
    const g = geometry(defaults)
    expect(g.sid).toBeCloseTo(defaults.gap)
    expect(g.spanX).toBeCloseTo((defaults.width * defaults.gap) / 100)
    expect(g.spanY).toBeCloseTo((defaults.height * defaults.gap) / 100)
    expect(g.centred).toBe(true)
    expect(g.spill).toBe(false)
    expect(g.ray.dot(g.plane.normal)).toBeCloseTo(-1)
  })
  it('accounts for the two angular components and source and tray travel', () => {
    const s = { ...defaults, across: 5, along: 6, shift: 4, tilt: 10, swing: -6 }
    const g = geometry(s)
    expect(g.sid).toBeCloseTo(s.gap / Math.cos(rad(10)) / Math.cos(rad(-6)), 9)
    expect(g.offset.y).toBeCloseTo(2 + s.gap * Math.tan(rad(10)))
    expect(g.offset.x).toBeCloseTo(5 + (s.gap * Math.tan(rad(-6))) / Math.cos(rad(10)))
    expect(geometry(centreTube(s)).centred).toBe(true)
    expect(geometry(centreTube(s)).incidence).toBeCloseTo(g.incidence)
  })
  it('preserves ray direction and swaps projected dimensions for a quarter turn', () => {
    const s = { ...defaults, roll: 90 },
      g = geometry(s)
    expect(g.ray).toEqual(geometry(defaults).ray)
    expect(g.spanX).toBeCloseTo((s.height * s.gap) / 100)
    expect(g.spanY).toBeCloseTo((s.width * s.gap) / 100)
  })
  it('models a trapezoidal footprint for an oblique incidence', () => {
    const g = geometry({ ...defaults, tilt: 20 })
    expect(g.corners[0].distanceTo(g.corners[1])).toBeLessThan(g.corners[2].distanceTo(g.corners[3]))
  })
  it('keeps every jaw ray finite at the extremes of the mechanical envelope', () => {
    for (const tilt of unit.tilt)
      for (const swing of unit.swing)
        for (const roll of [-90, -45, 0, 45, 90])
          for (const gap of model.gap) {
            const s = { ...defaults, gap, tilt, swing, roll, width: 55, height: 55 }
            const g = geometry(s)
            expect(g.ray.dot(g.fieldUp)).toBeCloseTo(0)
            expect(g.ray.dot(g.fieldRight)).toBeCloseTo(0)
            expect(g.sid * angleCosine(s)).toBeCloseTo(gap)
            for (const corner of g.corners) {
              const dir = corner.clone().sub(g.source)
              expect(dir.dot(g.ray)).toBeGreaterThan(0)
              expect(dir.dot(g.plane.normal)).toBeCloseTo(-gap)
              expect(Math.abs(dir.dot(g.fieldRight)) / dir.dot(g.ray)).toBeCloseTo(0.275)
            }
          }
  })
  it('fits all detector sizes at an oblique angle without clipping', () => {
    for (const size of unit.sizes.keys())
      for (const landscape of [false, true]) {
        const s = centreTube({ ...defaults, size, landscape, roll: 28, tilt: 6, swing: -7 })
        const fitted = fitField(s),
          g = geometry(fitted)
        expect(g.spill).toBe(false)
        expect(g.closed).toBe(false)
        expect(
          geometry({ ...fitted, width: fitted.width * 1.01, height: fitted.height * 1.01 }).spill,
        ).toBe(true)
      }
  })
  it('does not claim centring when a travel limit prevents it', () => {
    const s = centreTube({ ...defaults, tilt: 35, shift: model.detectorAlong[0] })
    expect(s.along).toBe(model.tubeAlong[0])
    expect(geometry(s).hits).toBe(false)
    expect(fitField(s)).toEqual(s)
  })
  it('avoids an invisible automatic field at the very edge of the detector', () => {
    const setup = { ...defaults, across: 17.5 }
    const g = geometry(setup)
    expect(g.hits).toBe(true)
    expect(g.canFit).toBe(false)
    expect(fitField(setup)).toEqual(setup)
  })
  it('projects a landmark through a divergent beam and rejects invalid rays', () => {
    const { source, plane, ray } = geometry(defaults)
    const target = planePoint(plane, { x: 6, y: -11 })
    const halfway = source.clone().lerp(target, 0.5)
    const result = projectLandmark(plane, source, halfway)
    expect(result?.x).toBeCloseTo(6)
    expect(result?.y).toBeCloseTo(-11)
    expect(projectLandmark(plane, source, source.clone().lerp(target, 1.1))).toBeNull()
    expect(intersect(plane, source, plane.up)).toBeNull()
    expect(intersect(plane, source, ray.clone().negate())).toBeNull()
    expect(intersect(plane, source, new Vector3())).toBeNull()
  })
  it('detects the full marker rather than only its centre', () => {
    const s = { ...defaults, marker: { side: 'L' as const, x: 0, y: 0 } }
    expect(geometry(s).markerCovered).toBe(true)
    expect(
      geometry({ ...s, marker: { ...s.marker, x: (defaults.width * s.gap) / 200 - 0.5 } })
        .markerCovered,
    ).toBe(false)
    expect(geometry({ ...s, height: 0 }).markerCovered).toBe(false)
  })
  it('reports focus, grid axis and angle errors independently', () => {
    const grid = { ...defaults, grid: 'Stationary' as const }
    expect(geometry(grid).gridShift).toBeCloseTo(0)
    expect(geometry({ ...grid, tilt: 10 }).gridAngled).toBe(false)
    expect(geometry({ ...grid, swing: 4 }).gridAngled).toBe(true)
    expect(geometry({ ...grid, across: 5 }).gridShift).toBeCloseTo((5 * grid.ratio) / grid.gap)
    expect(geometry({ ...grid, gap: grid.gap - 10 }).gridDistance).toBe(true)
    expect(geometry({ ...grid, gap: grid.gap - 10, grid: 'None' }).gridDistance).toBe(false)
  })
})
it('keeps the marker inside a resized receptor and clamps inputs', () => {
  const s = adjust(newSetup('table'), {
    marker: { side: 'R', x: 17, y: 18 },
    size: 0,
    landscape: true,
    gap: 0,
    width: 100,
    tilt: Infinity,
  })
  expect(s.marker).toEqual({ side: 'R', x: 11, y: 7.5 })
  expect(receptorSize(s)).toEqual({ w: 24, h: 18 })
  expect(s.tilt).toBe(0)
  expect(s.width).toBe(55)
  expect(s.gap).toBe(unit.table.gap[0])
})
it('uses consistent physical units for geometric blur and magnification', () => {
  const r = objectGeometry(120, 20, 1.2, 60)
  expect(r.sod).toBe(100)
  expect(r.penumbra).toBeCloseTo(0.24)
  expect(r.magnification).toBeCloseTo(1.2)
  expect(r.projectedFraction).toBeCloseTo(0.5)
  expect(() => objectGeometry(100, 110, 1, 0)).toThrow(RangeError)
})
