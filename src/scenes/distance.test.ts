import { expect, it } from 'vitest'
import { useRoom } from '../store/room'
import { stations } from '../data/exams'
import { minimumPatientDistance } from './placement'

it('accounts for the table, wall cover and tabletop detector', () => {
  expect(minimumPatientDistance('table',65)).toBe(14.3)
  expect(minimumPatientDistance('table',80.5)).toBe(0.2)
  expect(minimumPatientDistance('wall',129)).toBe(2.5)
})

it('changes patient spacing independently of tube position and resets on exam start', () => {
  const r=useRoom.getState()
  r.setGap(5)
  expect(useRoom.getState().freeGap).toBe(5)
  expect(useRoom.getState().setup).toBe(r.setup)
  r.start(stations[0])
  expect(useRoom.getState().study?.a.lift).toBe(0)
  r.setGap(3.5)
  expect(useRoom.getState().study?.a.lift).toBe(3.5)
  r.setGap(-2)
  expect(useRoom.getState().study?.a.lift).toBe(0)
  r.start(null)
})
