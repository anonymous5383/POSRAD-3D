import { erectLeg } from '../../data/exams'
import type { Exam, Attempt, Chart } from '../../data/exams'
import { alignment } from '../imaging/model'
import { exposure } from '../imaging/render'

export function band(error: number, bounds: number[]) {
  return Math.abs(error) <= bounds[0] + 1e-6 ? 1 : Math.abs(error) <= bounds[1] + 1e-6 ? 0.5 : 0
}
const outside = (v: number, [lo, hi]: number[]) => Math.max(0, v - hi, lo - v)
export type Row = { name: string; points: number; max: number; note: string }
export function score(e: Exam, a: Attempt, c: Chart) {
  const rows: Row[] = []
  const { g, error, dx, dy, coverage, projected } = alignment(e, a),
    s = a.setup
  const tol = c.bands ?? e.tolerance
  const add = (name: string, max: number, ratio: number, reason: string) => {
    rows.push({
      name,
      max,
      points: Math.round(max * ratio),
      note: ratio >= 0.999 ? 'Meets the practice target.' : reason,
    })
  }
  const done = (k: string) => Number(a.checked.includes(k))
  add(
    'Identity & communication',
    8,
    (done('id') + done('consent')) / 2,
    'Complete identification, side verification, explanation and consent before exposure.',
  )
  add(
    'Protection & preparation',
    9,
    (done('safety') + done('clean') + done('prep')) / 3,
    'Review safety and infection control, clear artefacts and minimise repeat exposures.',
  )
  add(
    'Patient position',
    10,
    (Number(a.position === e.posture || erectLeg(e, a)) + done('support') + Number(a.breath === e.breath)) / 3,
    'Use the ' + e.posture.toLowerCase() + ' plan. ' + e.support + '. ' + e.breath + '.',
  )
  const rotation = band(a.rotation, tol.rotation),
    part = band(outside(a.part, e.band), tol.part)
  add(
    'Part alignment',
    12,
    (rotation + part + band(a.lift, [0.5, 2])) / 3,
    e.errors[0] +
      ' Check rotation (' +
      a.rotation +
      '°), contact and ' +
      e.parameter.toLowerCase() +
      ' (' +
      (e.band[0] === e.band[1] ? e.part : e.band.join('–')) +
      e.units +
      ').',
  )
  add(
    'Ray direction',
    10,
    band(Math.max(outside(s.tilt, e.angleRange), Math.abs(s.swing - (e.swing ?? 0))), tol.angle),
    'Obliquity changes overlap. ' +
      (e.direction ??
        (e.angle ? 'Set ' + e.angleRange.join('–') + '° cranially.' : 'Use a perpendicular beam.')) +
      (e.swing ? '' : ' Remove transverse tilt.'),
  )
  add(
    'Centring',
    14,
    band(error, tol.offset),
    'Ray misses the patient target by ' +
      error.toFixed(1) +
      ' cm. Move the tube ' +
      Math.abs(dx).toFixed(1) +
      ' cm ' +
      (dx > 0 ? 'right' : 'left') +
      ' and ' +
      Math.abs(dy).toFixed(1) +
      ' cm ' +
      (dy > 0 ? 'up' : 'down') +
      ' on the detector map, then recheck the field.',
  )
  const deviation = Math.max(Math.abs(g.spanX - e.field[0]), Math.abs(g.spanY - e.field[1]))
  const field =
    g.closed || !g.hits
      ? 0
      : Math.min(
          coverage === 1 ? 1 : coverage >= 0.66 ? 0.5 : 0,
          band(deviation, tol.field),
          g.spill ? 0.5 : 1,
        )
  add(
    'Collimation',
    10,
    field,
    (g.closed
      ? 'Shutters closed. '
      : g.spill
        ? 'Field extends beyond the detector. '
        : coverage < 1
          ? 'Anatomy may be clipped. '
          : 'Field differs from this exercise. ') + e.borders,
  )
  add(
    'Detector, grid & SID',
    9,
    (Number(
      s.receptor === e.receptor &&
        e.size === s.size &&
        !!('landscape' in e && e.landscape) === s.landscape,
    ) +
      Number(e.grid === (s.grid !== 'None') && g.gridShift < 0.15) +
      band(g.sid - e.sid, tol.sid)) /
      3,
    'Check ' +
      e.receptor +
      ' selection, size and orientation. Use ' +
      (e.grid ? 'the exercise grid' : 'no grid') +
      ' at ' +
      e.sid +
      ' cm SID. Off-focus and off-axis alignment can cause cut-off.',
  )
  const marker = s.marker
  const overlap =
    marker &&
    Math.abs(marker.x - projected.x) < e.roi[0] / 2 + 1 &&
    Math.abs(marker.y - projected.y) < e.roi[1] / 2 + 1.5
  add(
    'Lead marker',
    6,
    !marker || marker.side !== e.side || !g.markerCovered ? 0 : overlap ? 0.5 : 1,
    (!marker
      ? 'Marker absent. '
      : marker.side !== e.side
        ? 'Wrong side. '
        : !g.markerCovered
          ? 'Marker clipped. '
          : 'Possible overlap with the central region. ') +
      'Place the ' +
      e.side +
      ' marker completely in the field at a free margin.',
  )
  const exp = exposure(e, a, c)
  const technique =
    (band((a.kv - c.kv) / c.kv, [0.05, 0.12]) + band((exp.mas - c.mas) / c.mas, [0.1, 0.3])) / 2
  add(
    e.positioningOnly ? 'Target coverage' : 'Exposure factors',
    6,
    e.positioningOnly ? coverage : exp.active || a.aec === 'Manual' ? technique : 0,
    e.positioningOnly
      ? 'Check that the target anatomy is within the field.'
      : a.aec !== 'Manual' && !exp.active
        ? 'AEC chamber outside the field. Review chamber coverage.'
        : 'Compare with the selected chart. Low kVp raises subject contrast. Low mAs increases mottle and excessive exposure can saturate the image.',
  )
  const quality =
    g.closed || coverage === 0 || !g.hits
      ? 0
      : Math.min(band(exp.di, [1, 3]), a.moving ? 0 : 1, coverage === 1 ? 1 : 0.5)
  add(
    'Image quality',
    6,
    quality,
    a.moving
      ? 'Motion reduces sharpness. Stabilise the part and review exposure time.'
      : Math.abs(exp.di) > 1
        ? 'Signal differs from the exercise reference. Check grid and exposure selection.'
        : 'Review coverage and alignment before considering a repeat.',
  )
  return { rows, total: rows.reduce((sum, r) => sum + r.points, 0) }
}
