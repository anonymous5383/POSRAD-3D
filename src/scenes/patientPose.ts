import type { Pose } from '../data/room'

export type StudyPose = {
  position?: string
  rotation?: number
}

export function patientPose(position: string | undefined, roomPose: Pose) {
  let pose: Pose = roomPose
  if (position === 'Erect' || position === 'Kneeling') pose = 'Standing'
  else if (position === 'Seated') pose = 'Seated'
  else if (['Supine', 'Prone', 'Side-lying'].includes(position ?? '')) pose = 'Supine'

  return {
    pose,
    lyingRoll: position === 'Prone' ? Math.PI : position === 'Side-lying' ? Math.PI / 2 : 0,
    kneeling: position === 'Kneeling',
  }
}

/** The study rotation is a patient-position value; room yaw applies only outside an exam. */
export function patientRotationRadians(
  study: StudyPose | undefined,
  roomYaw: number,
  positioningRotation = 0,
) {
  return (((study?.rotation ?? roomYaw) + positioningRotation) * Math.PI) / 180
}
