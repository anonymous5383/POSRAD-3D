import { it, expect, beforeEach } from 'vitest'
import { exams } from '../data/exams'
import { useRoom } from './room'
import { usePatientPose } from './patientPose'
import { patientCommand as say } from './commands'
const state = useRoom.getState
beforeEach(() => {
  state().start(null)
  useRoom.setState({ machineOn: true, patient: true })
  usePatientPose.getState().setPatientPosition('Supine')
})
it('rejects unsupported, ambiguous and power-off requests', () => {
  const before = state()
  for (const cmd of [
    'do not turn right',
    'turn left and expose',
    'expose',
    'move this way',
    'turn right 181 degrees',
    'slide right 99 cm',
  ])
    say(cmd)
  expect(state()).toBe(before)
  state().toggleMachine()
  say('turn right')
  expect(state().yaw).toBe(0)
})
it('wraps turns, handles posture and bounds free offsets', () => {
  say('Please turn to your right.')
  expect(state().yaw).toBe(-90)
  say('turn right 120 degrees')
  expect(state().yaw).toBe(150)
  say('face forward')
  say('slide yourself left five centimetres')
  say('move up 3 cm')
  expect(state().freeOffset).toEqual({ x: 5, y: -3 })
  say('slide left 12 cm')
  expect(state().freeOffset.x).toBe(12)
  say('centre yourself')
  expect(state().freeOffset).toEqual({ x: 0, y: 0 })
  say('stand up')
  expect(state().pose).toBe('Standing')
  say('slide up')
  expect(state().freeOffset.y).toBe(0)
  say('breathe out')
  expect(usePatientPose.getState().appearance.breath).toBe('Suspend on expiration')
  say('breathe normally')
  expect(usePatientPose.getState().appearance.breath).toBe('Normal breathing')
})
it('drives the active exam positioning and breathing controls', () => {
  state().start(exams.find((e) => e.id === 'chest-pa')!)
  useRoom.setState({ machineOn: true, patient: true })
  state().update({ x: 0, y: 0, rotation: 0 })
  say('stand up')
  say('move right 2cm')
  say('turn left 45°')
  say('breathe in')
  say('hold your breath')
  expect(state().study?.a).toMatchObject({
    rotation: 45,
    x: -2,
    breath: 'Suspend after inhalation',
  })
  expect(state().yaw).toBe(0)
  say('exhale')
  expect(state().study?.a.breath).toBe('Suspend on expiration')
})
