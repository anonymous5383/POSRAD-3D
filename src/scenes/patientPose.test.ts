import { describe, expect, it } from 'vitest'
import { patientPose, patientRotationRadians } from './patientPose'

describe('exam patient pose mapping', () => {
  it('uses the selected examination posture for the body model', () => {
    expect(patientPose('Erect', 'Supine')).toEqual({ pose: 'Standing', lyingRoll: 0, kneeling: false })
    expect(patientPose('Seated', 'Standing')).toEqual({ pose: 'Seated', lyingRoll: 0, kneeling: false })
    expect(patientPose('Supine', 'Standing')).toEqual({ pose: 'Supine', lyingRoll: 0, kneeling: false })
    expect(patientPose('Prone', 'Standing')).toEqual({ pose: 'Supine', lyingRoll: Math.PI, kneeling: false })
    expect(patientPose('Side-lying', 'Standing')).toEqual({
      pose: 'Supine',
      lyingRoll: Math.PI / 2,
      kneeling: false,
    })
    expect(patientPose('Kneeling', 'Supine')).toEqual({
      pose: 'Standing',
      lyingRoll: 0,
      kneeling: true,
    })
  })

  it('falls back to room posture until an exam posture is chosen', () => {
    expect(patientPose('Choose posture', 'Seated')).toEqual({
      pose: 'Seated',
      lyingRoll: 0,
      kneeling: false,
    })
  })

  it('uses the live exam rotation and keeps room rotation outside exams', () => {
    expect(patientRotationRadians({ rotation: 90 }, 30)).toBeCloseTo(Math.PI / 2)
    expect(patientRotationRadians(undefined, 30)).toBeCloseTo(Math.PI / 6)
    expect(patientRotationRadians({ rotation: 180 }, 30)).toBeCloseTo(Math.PI)
    expect(patientRotationRadians({ rotation: 45 }, 30, 45)).toBeCloseTo(Math.PI / 2)
  })
})
