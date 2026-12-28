import { beforeEach, describe, it, expect } from 'vitest'
import { useRoom } from './room'

const state = useRoom.getState
describe('scene controls', () => {
  beforeEach(() => state().reset())
  it('returns a hidden patient to a neutral new posture', () => {
    state().toggle('patient')
    state().turn(143)
    state().setPose('Seated')
    expect(state()).toMatchObject({ patient: true, pose: 'Seated', yaw: 0 })
  })
  it('limits whole-body turns', () => {
    state().turn(-199)
    expect(state().yaw).toEqual(-180)
    state().turn(360)
    expect(state().yaw).toEqual(180)
  })
  it('clears a head/foot reversal and reframes on return to standing', () => {
    state().setPose('Supine')
    state().toggle('reversed')
    state().frame()
    const before = state().revision
    state().setPose('Standing')
    expect(state()).toMatchObject({
      framed: true,
      pose: 'Standing',
      reversed: false,
      revision: before + 1,
    })
  })
  it('keeps inspection, frame and regular camera presets exclusive', () => {
    state().select('Free orbit', 'tube')
    state().frame()
    expect(state().focus).toBeNull()
    state().toggle('walls')
    state().select('Operator')
    expect(state()).toMatchObject({ framed: false, walls: true, view: 'Operator' })
  })
  it('retains independent sources, receptors and markers between stations', () => {
    state().change({ gap: 105, marker: { side: 'R', x: 3, y: 2 }, receptor: 'Cassette' })
    state().station('wall')
    expect(state().setup.marker).toBeNull()
    state().change({ gap: 192, shift: 9, grid: 'Moving' })
    state().setPose('Seated')
    expect(state().data.sid).toBeCloseTo(192)
    state().station('table')
    expect(state().setup).toMatchObject({
      station: 'table',
      gap: 105,
      marker: { side: 'R', x: 3, y: 2 },
      receptor: 'Cassette',
    })
    expect(state().data.sid).toBeCloseTo(105)
    state().setPose('Standing')
    expect(state().setup).toMatchObject({ gap: 192, shift: 9, grid: 'Moving' })
  })
  it('resets both stations and all teaching layers together', () => {
    state().change({ gap: 107 })
    state().station('wall')
    state().change({ gap: 210, roll: -15 })
    state().toggle('borders')
    state().toggle('pip')
    state().toggle('debug')
    state().reset()
    expect(state()).toMatchObject({
      setup: { station: 'table', gap: 120 },
      borders: true,
      pip: false,
      debug: false,
    })
    state().station('wall')
    expect(state().setup).toMatchObject({ gap: 180, roll: 0 })
  })
  it('resets an altered room and camera in one step', () => {
    state().setPose('Supine')
    state().toggle('grid')
    state().select('Free orbit', 'cart')
    state().setTool('Pan')
    state().reset()
    expect(state()).toMatchObject({
      pose: 'Supine',
      focus: null,
      grid: false,
      tool: 'Orbit',
      view: 'Free orbit',
    })
  })
  it('keeps the selected patient and exam progress when the patient is switched', async () => {
    const { exams } = await import('../data/exams')
    state().setPatientType('Girl')
    state().start(exams.find((e) => e.id === 'knee-ap')!)
    state().update({ rotation: 18, x: 4, position: 'Erect' })
    expect(state()).toMatchObject({
      patientType: 'Girl',
      pose: 'Standing',
      setup: { station: 'wall' },
      study: { a: { rotation: 18, x: 4, position: 'Erect', setup: { station: 'wall' } } },
    })
    state().setPatientType('Boy')
    expect(state()).toMatchObject({
      patientType: 'Boy',
      study: { a: { rotation: 18, x: 4, position: 'Erect', patientType: 'Boy' } },
    })
  })
  it('keeps prone, side-lying and kneeling posture selections on their matching patient poses', async () => {
    const { exams } = await import('../data/exams')
    state().start(exams.find((e) => e.id === 'chest-pa')!)

    state().update({ position: 'Prone' })
    expect(state()).toMatchObject({
      pose: 'Supine',
      setup: { station: 'table' },
      study: { a: { position: 'Prone', setup: { station: 'table' } } },
    })
    state().update({ position: 'Side-lying' })
    expect(state()).toMatchObject({
      pose: 'Supine',
      study: { a: { position: 'Side-lying' } },
    })
    state().update({ position: 'Kneeling' })
    expect(state()).toMatchObject({
      pose: 'Standing',
      setup: { station: 'wall' },
      study: { a: { position: 'Kneeling', setup: { station: 'wall' } } },
    })
  })
})

describe('mobile X-ray', () => {
  beforeEach(() => { state().start(null) })
  it('requires power and deploys at the table from the wall', () => {
    state().station('wall')
    state().setMobileUnit(true)
    expect(state().mobileUnit).toBe(false)
    state().toggleMachine()
    state().setMobileUnit(true)
    expect(state()).toMatchObject({ mobileUnit: true, pose: 'Supine', setup: { station: 'table' }, panel: 'Equipment', section: 'Tube' })
    state().station('wall')
    expect(state().mobileUnit).toBe(false)
  })
  it('moves the exposure source on all axes and preserves geometry when parked', () => {
    state().toggleMachine()
    state().setMobileUnit(true)
    state().change({ along: 30, across: 12, gap: 100, tilt: 10 })
    const geometry = state().data
    expect(geometry.source.toArray()).toEqual([-31, 165, 63])
    expect(geometry.ray.x).toBeGreaterThan(0)
    state().setMobileUnit(false)
    expect(state().mobileUnit).toBe(false)
    expect(state().data).toBe(geometry)
  })
})
