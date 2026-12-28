import { useRoom } from './room'
import { usePatientPose } from './patientPose'

const breathing = new Map([
  ['breathe in', 'Suspend after inhalation'],
  ['inhale', 'Suspend after inhalation'],
  ['take a deep breath', 'Suspend after inhalation'],
  ['breathe out', 'Suspend on expiration'],
  ['exhale', 'Suspend on expiration'],
  ['hold your breath', 'Suspend breathing'],
  ['hold it', 'Suspend breathing'],
  ['hold still', 'Hold still'],
  ['breathe normally', 'Normal breathing'],
  ['resume breathing', 'Normal breathing'],
  ['relax', 'Normal breathing'],
])
const numbers = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
]
const clamp = (a: number, max: number) => Math.max(-max, Math.min(max, a))

// Only complete, single patient instructions are accepted. No equipment commands.
export function patientCommand(text: string) {
  const room = useRoom.getState(),
    patient = usePatientPose.getState()
  if (!room.machineOn || !room.patient) return 'Turn on the machine and show the patient first.'
  const a = room.study?.a
  const cmd = text
    .toLowerCase()
    .replace(/[.,!?]+$/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^please /, '')
    .replace(/ please$/, '')
  const posture = new Map<string, 'Erect' | 'Seated' | 'Supine' | 'Prone'>([
    ['stand up', 'Erect'],
    ['sit down', 'Seated'],
    ['lie on your back', 'Supine'],
    ['lie on your stomach', 'Prone'],
  ]).get(cmd)
  if (posture) {
    patient.setPatientPosition(posture)
    if (a) room.update({ position: posture, rotation: 0, x: 0, y: 0 })
    else room.setPose(posture === 'Erect' ? 'Standing' : posture === 'Seated' ? 'Seated' : 'Supine')
    patient.respond('Understood. I am now ' + posture.toLowerCase() + '.')
    return 'Patient: Understood. Posture · ' + posture
  }
  const instruction = breathing.get(cmd)
  if (instruction) {
    const current = a?.breath ?? patient.appearance.breath
    if (
      instruction === 'Suspend breathing' &&
      ['Suspend after inhalation', 'Second full inspiration', 'Suspend on expiration'].includes(
        current,
      )
    )
      return 'Holding breath at the current level.'
    if (a) room.update({ breath: instruction })
    else patient.style({ breath: instruction })
    const response = instruction === 'Normal breathing' ? 'I can breathe normally now.' : instruction.includes('inhalation') ? 'I will take a deep breath in and hold it.' : instruction === 'Suspend breathing' ? 'I will hold still and hold my breath.' : 'I will follow that breathing instruction.'
    patient.respond(response)
    return 'Patient: ' + response
  }
  const turn = cmd.match(
    /^(?:turn|rotate|roll)(?: your body)?(?: to)?(?: the| your)? (left|right)(?: (\d{1,3}|forty five|ninety|thirty|fifteen)(?: degrees?|°)?)?$/,
  )
  if (turn || cmd === 'face forward') {
    const size = turn?.[2] ?? '90'
    const step =
      Number(size) ||
      new Map([
        ['forty five', 45],
        ['thirty', 30],
        ['ninety', 90],
        ['fifteen', 15],
      ]).get(size)
    if (!step || step > 180) return 'Choose 1 to 180 degrees.'
    let rotation = turn ? (a?.rotation ?? room.yaw) + (turn[1] === 'left' ? step : -step) : 0
    if (rotation > 180) rotation -= 360
    if (rotation < -180) rotation += 360
    if (a) room.update({ rotation })
    else room.turn(rotation)
    const response = turn?.[1] === 'right' ? 'I am turning towards my right.' : turn?.[1] === 'left' ? 'I am turning towards my left.' : 'I am facing forward.'
    patient.respond(response)
    return 'Patient: ' + response + ' · Body rotation ' + rotation + '°'
  }
  if (/^(?:place|put) your hands? on your hips?$/.test(cmd) || cmd === 'hands on hips') {
    patient.setShoulderForward(0.25)
    patient.respond('I am placing my hands on my hips.')
    return 'Patient: I am placing my hands on my hips.'
  }
  if (/^(?:roll|move) your shoulders? forward$/.test(cmd) || cmd === 'shoulders forward') {
    patient.setShoulderForward(0.8)
    patient.respond('I am rolling my shoulders forward.')
    return 'Patient: I am rolling my shoulders forward.'
  }
  if (/^(?:do not|don’t|dont) move$/.test(cmd) || cmd === 'stay still' || cmd === 'hold still') {
    patient.respond('I will not move.')
    if (a) room.update({ moving: false })
    return 'Patient: I will not move.'
  }
  const move = cmd.match(
    /^(?:slide|move|shift)(?: yourself)?(?: to)?(?: the| your)? (left|right|up|down)(?: (\d{1,2}|[a-z]+) ?(?:cm|centimet(?:er|re)s?))?$/,
  )
  if (move || /^(?:centre|center)(?: yourself)?$/.test(cmd)) {
    let { x, y } = a ?? room.freeOffset
    if (!move) {
      x = 0
      y = 0
    } else {
      const n = move[2] ?? '5',
        cm = Number(n) || numbers.indexOf(n)
      if (cm < 1 || cm > 16) return 'Choose 1 to 16 cm.'
      const dir = move[1]
      if (dir === 'up' || dir === 'down') {
        if (room.pose !== 'Supine') return 'Slide up or down while lying on the table.'
        y = clamp(y + (dir === 'up' ? -1 : 1) * (room.reversed ? -1 : 1) * cm, 16)
      } else {
        // Project anatomical left (+local X) onto the detector's across axis.
        const oblique = room.study?.e.parameter === 'Obliquity' ? room.study.a.part : 0
        const pose = patient.pose.position
        const roll =
          pose === 'Prone'
            ? 180
            : pose.startsWith('Lateral')
              ? pose.endsWith('left')
                ? 90
                : -90
              : 0
        const across = Math.cos((((a?.rotation ?? room.yaw) + oblique + roll) * Math.PI) / 180)
        if (Math.abs(across) < 0.1)
          return 'Patient is side-on. Use the position controls for depth.'
        x = clamp(
          x +
            (dir === 'left' ? 1 : -1) *
              Math.sign(across) *
              (room.pose === 'Supine' && room.reversed ? -1 : 1) *
              cm,
          12,
        )
      }
    }
    if (a) room.update({ x, y })
    else useRoom.setState({ freeOffset: { x, y } })
    return 'Across ' + x.toFixed(1) + ' cm · Along ' + y.toFixed(1) + ' cm'
  }
  return 'No change. Try one instruction from the examples.'
}
