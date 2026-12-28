import { it, expect, beforeEach } from 'vitest'
import { interval, launch, finish, useLearn, csv } from './learn'
import { useRoom } from './room'
import { exams, stations } from '../data/exams'
beforeEach(() => {
  useLearn.setState({ log: [], mode: null })
  useRoom.getState().start(null)
})
it('increases intervals and resets a missed card', () => {
  expect(interval(0, true, 0).due).toBe(86400000)
  expect(interval(5, true, 0).level).toBe(5)
  expect(interval(3, false, 0)).toEqual({ level: 0, due: 600000 })
})
it('submits a timed station once and logs the rubric', () => {
  launch('OSCE', exams[1], 1)
  expect(useRoom.getState().study?.showLabels).toBe(false)
  finish(true)
  finish()
  const { log, finished, expired } = useLearn.getState()
  expect(finished && expired).toBe(true)
  expect(log).toHaveLength(1)
  expect(log[0].rows.length).toBe(11)
  expect(csv(log)).toContain('AP knee')
})
it('keeps distinct attempts and preserves recorded feedback', () => {
  launch('Practice', exams[0])
  finish()
  useRoom.getState().display({ review: null })
  useRoom.getState().update({ rotation: 25 })
  finish()
  expect(useLearn.getState().log.length).toBe(2)
  expect(useLearn.getState().log[0].result).toBeLessThan(useLearn.getState().log[1].result)
})
it('returns to the open room', () => {
  launch('Guided', exams[4])
  useRoom.getState().start(null)
  expect(useLearn.getState().mode).toBeNull()
})
it('keeps review-only studies out of the random station pool', () => {
  expect(exams.filter((e) => e.batch === '5B')).toHaveLength(32)
  expect(exams.filter((e) => e.specialist && e.batch === '5B')).toHaveLength(23)
  expect(exams.filter((e) => e.batch === '5C')).toHaveLength(29)
  expect(exams.filter((e) => e.batch === '5C' && e.specialist)).toHaveLength(4)
  expect(stations.every((e) => !e.specialist)).toBe(true)
  expect(stations.some((e) => e.id === 'humerus-ap')).toBe(true)
})
it('preserves series order and comparison links', () => {
  for (const e of exams) {
    if (e.sequence) expect(e.sequence.every((id) => exams.some((x) => x.id === id))).toBe(true)
    if (e.comparison) expect(exams.find((x) => x.id === e.comparison)?.comparison).toBe(e.id)
  }
  expect(
    exams
      .find((e) => e.id === 'scaphoid-0')
      ?.sequence?.map((id) => exams.find((e) => e.id === id)?.angle),
  ).toEqual([0, -10, -20, -30])
})
