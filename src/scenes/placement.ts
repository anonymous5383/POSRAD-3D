import type { Point, Pose } from '../data/room'
export const standingPoint: Point = [1.41, 0, -0.71]
export const tabletop: Point = [-0.61, 0.791, 0.51]
export const supineOrigin: Point = [0, 0.108, 0.846]
export function patientView(pose: Pose, aspect: number): { eye: Point; look: Point } {
  if (pose === 'Supine') {
    const d = Math.max(1, 1.55 / aspect)
    return { eye: [-0.6, 0.93 + 0.55 * d, 0.51 + 1.96 * d], look: [-0.61, 0.91, 0.51] }
  }
  const height = pose === 'Seated' ? 0.65 : 0.88
  const distance = Math.max(1, 0.68 / aspect) * height * 4.18
  return {
    eye: [standingPoint[0], height + 0.23, distance + standingPoint[2]],
    look: [standingPoint[0], height - 0.074, standingPoint[2]],
  }
}

// Centimetres from the active image plane to the closest supported surface.
// The table includes 2 mm clearance. The wall cover is 25 mm deep.
export function minimumPatientDistance(station: 'table'|'wall', planeY: number) {
  return station === 'wall' ? 2.5 : Math.max(0.2, Math.round((tabletop[1]*100 + 0.2 - planeY)*10)/10)
}
