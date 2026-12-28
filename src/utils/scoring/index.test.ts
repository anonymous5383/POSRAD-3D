import { describe, it, expect } from 'vitest'
import { band, score } from './index'
import { readFileSync } from 'node:fs'
import { exams, example, initialExam, variant, originalChart } from '../../data/exams'
import { render, exposure } from '../imaging/render'
import { alignment, decode, landmarks, sourceLocal, project, transform } from '../imaging/model'
import { geometry } from '../physics'
import { measurement, makePixels } from '../../components/Review'

it('awards full, partial and zero credit at inclusive limits', () => {
  expect([0, 2, -2, 3, 5, 5.01].map((n) => band(n, [2, 5]))).toEqual([1, 1, 1, 0.5, 0.5, 0])
})
it('measures in detector coordinates', () => {
  const points = [
    { x: 0, y: 3 },
    { x: 0, y: 0 },
    { x: 4, y: 0 },
  ]
  expect(measurement('Distance', points, 0.1)).toBe('3.0 mm')
  expect(measurement('Angle', points, 1)).toBe('90.0°')
})
it('changes a projected image when the selected posture differs', () => {
  const e = exams.find((item) => item.id === 'knee-ap')!
  const a = example(e)
  const parts = decode(readFileSync('src/assets/radiographs/knee.bin'))
  const expected = render(e, a, originalChart(e), parts, 110).pixels
  const wrong = render(e, { ...a, position: 'Erect' }, originalChart(e), parts, 110).pixels
  expect(wrong.some((value, i) => Math.abs(value - expected[i]) > 0.015)).toBe(true)
})
it('uses the selected patient profile in pelvic projections', () => {
  const e = exams.find((item) => item.id === 'pelvis-ap')!
  const a = example(e)
  const boy = transform(e, { ...a, patientType: 'Boy' })
  const girl = transform(e, { ...a, patientType: 'Girl' })
  expect(girl.elements).not.toEqual(boy.elements)
})
describe.each(exams)('$name', (e) => {
  const c = originalChart(e)
  const a = example(e)
  const g = geometry(a.setup)
  const parts = decode(readFileSync('src/assets/radiographs/' + (e.asset ?? e.region) + '.bin'))
  it('has attainable practice targets and an on-field marker', () => {
    expect(alignment(e, a).error).toBeCloseTo(0)
    expect(g.sid).toBeCloseTo(e.sid)
    expect(g.markerCovered).toBe(true)
    expect(g.spill).toBe(false)
    const r = score(e, a, c)
    expect(r.rows.reduce((n, v) => n + v.max, 0)).toBe(100)
    expect(r.total, JSON.stringify(r.rows.filter((v) => v.points < v.max))).toBe(100)
    expect(score(e, initialExam(e, c), c).total).toBeLessThan(100)
    for (const i of [1, 2, 3]) expect(score(e, variant(e, c, i), c).total).toBeLessThan(100)
  })
  it('moves the image by the detector shift without moving the object', () => {
    const other = { ...a, setup: { ...a.setup, shift: 4 } }
    const point = (t: typeof a) => project(sourceLocal(geometry(t.setup)), landmarks(e, t)[0].p)
    expect(point(a).y - point(other).y).toBeCloseTo(4, 6)
    expect(alignment(e, other).error).toBeCloseTo(0)
  })
  it('penalises missing and incorrect markers and excessive object gaps', () => {
    for (const marker of [
      null,
      { ...a.setup.marker!, side: e.side === 'R' ? ('L' as const) : ('R' as const) },
    ]) {
      const r = score(e, { ...a, setup: { ...a.setup, marker } }, c)
      expect(r.rows.find((r) => r.name === 'Lead marker')?.points).toBe(0)
    }
    expect(score(e, { ...a, lift: 8 }, c).total).toBeLessThan(100)
  })
  it('applies configured tolerance bands to detector-plane centring', () => {
    const shifted = { ...a, x: 2 }
    const custom = { ...c, bands: { ...e.tolerance, offset: [2.1, 3] } }
    const criterion = (chart: typeof c) =>
      score(e, shifted, chart).rows.find((r) => r.name === 'Centring')!.points
    expect(criterion(custom)).toBe(14)
    expect(criterion(c)).toBe(7)
  })
  it('responds to chart replacement and detector distance', () => {
    if (e.positioningOnly) {
      expect(exposure(e, a, c).ratio).toBe(1)
      return
    }
    const local = { kv: c.kv, mas: c.mas * 2, source: 'Chart test' }
    expect(exposure(e, a, local).ratio).toBeCloseTo(0.5, 2)
    expect(score(e, example(e, local), local).total).toBe(100)
    expect(exposure(e, { ...a, setup: { ...a.setup, gap: a.setup.gap * 1.1 } }, c).ratio).toBeLessThan(
      1,
    )
  })
  it('generates distinct projections for rotation, clipping, motion and angle', () => {
    const draw = (q: typeof a) => render(e, q, c, parts, 145)
    const baseline = draw(a)
    const ref = baseline.pixels
    expect(parts.filter((p) => p.kind === 'bone').length).toBeGreaterThanOrEqual(4)
    expect(ref.every((v) => Number.isFinite(v) && v >= 0 && v <= 1.00001)).toBe(true)
    expect(ref.filter((v) => v > 0.1).length).toBeGreaterThan(300)
    for (const t of [
      variant(e, c, 1),
      variant(e, c, 2),
      variant(e, c, 3),
      { ...a, setup: { ...a.setup, tilt: 12 } },
    ]) {
      const candidate = draw(t)
      expect(candidate.pixels.filter((v, i) => Math.abs(v - ref[i]) > 0.02).length).toBeGreaterThan(100)
    }
    const blank = draw({ ...a, setup: { ...a.setup, width: 0 } })
    expect(blank.mask.some(Boolean)).toBe(false)
    const px = makePixels(blank, 0.5, 1, true, true)
    expect(px.every((v, i) => (i % 4 === 3 ? v === 255 : v === 0))).toBe(true)
  })
})
it('keeps both limb segments joined at the elbow through flexion and tray movement', () => {
  for (const e of exams.filter((e) => e.flexed)) {
    const a = example(e)
    a.setup.shift = 3
    a.rotation = 7
    a.x = -2
    const joint = (group: string) => transform(e, a, group).elements.slice(12, 15)
    expect(joint('upper')).toEqual(joint('lower'))
  }
})
it('has a unique record and preview for each view with explicit limb sources', () => {
  expect(new Set(exams.map((e) => e.id)).size).toBe(exams.length)
  for (const e of exams) {
    expect(readFileSync('public/examples/' + e.id + '.webp').length).toBeGreaterThan(100)
    expect(new Set(e.landmarks.slice(0, 3).map((l) => l[0])).size, e.id).toBe(3)
    if (!e.asset) continue
    expect(e.source).toMatch(/^https:/)
    if (e.positioningOnly) {
      expect(e.tech).toContain('validated local chart')
      continue
    }
    const article =
      !e.synthetic &&
      (e.batch === '5H' ||
        e.batch === '5G' ||
        e.batch === '5F' ||
        (e.batch === '5E' && !['hip-ap', 'pelvis-ap'].includes(e.id)) ||
        (e.batch === '5D' && e.region !== 'femur') ||
        (e.batch === '5B' && e.region === 'shoulder') ||
        (e.batch === '5C' &&
          ['toes', 'calcaneus', 'ankle'].includes(e.region) &&
          !['ankle-ap', 'ankle-lat'].includes(e.id)))
    expect(e.tech).toContain(
      (e.batch === '5F' || (e.batch === '5G' && e.region === 'thoracic')) && !e.synthetic
        ? 'Radiographic Positioning'
        : e.synthetic
          ? 'Synthetic exposure'
          : article
            ? 'RadTechOnDuty'
            : 'Kalondo',
    )
    expect('chartUrl' in e).toBe(!e.synthetic && !article)
  }
})
it('requires the compound beam and correct tilt sign', () => {
  for (const id of ['shoulder-west', 'shoulder-garth', 'elbow-coyle-radial', 'elbow-coyle-coronoid']) {
    const e = exams.find((x) => x.id === id)!
    const a = example(e)
    const beam = (tilt: number, swing: number) =>
      score(e, { ...a, setup: { ...a.setup, tilt, swing } }, originalChart(e)).rows.find(
        (r) => r.name === 'Ray direction',
      )!.points
    expect(beam(e.angle, e.swing ?? 0)).toBe(10)
    expect(beam(-e.angle, e.swing ?? 0)).toBe(0)
    if (e.swing) expect(beam(e.angle, 0)).toBe(0)
  }
})
it('places recumbent shoulder patients above the tabletop receptor', () => {
  for (const e of exams.filter((x) => x.asset === 'girdle' && x.station === 'table')) {
    const a = example(e)
    expect(geometry(a.setup).plane.origin.y).toBe(80.5)
    expect(landmarks(e, a)[0].p.z).toBeGreaterThan(0)
  }
})
