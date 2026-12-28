import { useState } from 'react'
import { Vector3 } from 'three'
import {
  patientJointConfig,
  type JointConfig,
} from '../data/patient-rig-config'
import {
  patientPoseController as controller,
  usePatientPose,
} from '../store/patientPose'
import type { PatientJointId } from '../scenes/patientPoseController'

const ends = [
  'wristLeft',
  'wristRight',
  'ankleLeft',
  'ankleRight',
  'head',
  'fingersLeft',
  'fingersRight',
  'footLeft',
  'footRight',
] as const
type End = (typeof ends)[number]

// Coordinate descent with bounded anatomical controls, in the patient's frame.
function reach(end: End, axis: 'x' | 'y' | 'z', cm: number, whole: boolean) {
  const { root, joints } = controller.rig
  const point = () =>
    root
      .worldToLocal(joints.get(end)!.getWorldPosition(new Vector3()))
      .multiply(root.scale)
  const target = point()
  const scale = controller.rig.root.parent?.scale.x ?? 1
  target[axis] += cm / (100 * scale)
  const chain: PatientJointId[] = []
  let parent = patientJointConfig[end].parent as PatientJointId | null
  while (parent) {
    if (!whole && end !== 'head' && parent === 'thoracic') break
    chain.push(parent)
    parent = patientJointConfig[parent].parent as PatientJointId | null
  }
  let best = target.distanceToSquared(point())
  for (const step of [10, 5, 2, 1, 0.5]) {
    for (let sweep = 0; sweep < 4; sweep++) {
      let improved = false
      for (const joint of chain) {
        const config: JointConfig = patientJointConfig[joint]
        for (const movement of Object.keys(config.motions)) {
          const start = controller.getPose().joints[joint][movement]
          let choice = start
          for (const candidate of [start - step, start + step]) {
            controller.setJointAngle(joint, movement, candidate)
            const error = target.distanceToSquared(point())
            if (error + 1e-9 < best) {
              best = error
              choice = candidate
              improved = true
            }
          }
          controller.setJointAngle(joint, movement, choice)
        }
      }
      if (!improved || best < 0.000025) break
    }
  }
  usePatientPose.setState((s) => ({
    pose: controller.getPose(),
    revision: s.revision + 1,
  }))
  return Math.sqrt(best) * 100 * scale
}
export function Reach() {
  const [end, setEnd] = useState<End>('wristRight')
  const [whole, setWhole] = useState(false)
  const [step, setStep] = useState(5)
  const [error, setError] = useState<number>()
  return (
    <details className="pose-region">
      <summary>Reach a target · inverse kinematics</summary>
      <label>
        Target joint
        <select
          value={end}
          onChange={(e) => {
            setEnd(e.target.value as End)
            setError(undefined)
          }}
        >
          {ends.map((id) => (
            <option key={id} value={id}>
              {patientJointConfig[id].label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Move {step} cm
        <input
          type="range"
          min="1"
          max="15"
          value={step}
          onChange={(e) => setStep(+e.target.value)}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={whole}
          onChange={(e) => setWhole(e.target.checked)}
        />{' '}
        Allow trunk movement for arm reaches
      </label>
      {(['x', 'y', 'z'] as const).map((axis, i) => (
        <div key={axis} className="pose-inline">
          {[-1, 1].map((sign, j) => (
            <button
              className="small-action"
              key={sign}
              onClick={() => setError(reach(end, axis, step * sign, whole))}
            >
              {
                [
                  ['Left', 'Right'],
                  ['Towards feet', 'Towards head'],
                  ['Posterior', 'Anterior'],
                ][i][j]
              }
            </button>
          ))}
        </div>
      ))}
      {error !== undefined && (
        <p role="status">Distance remaining {error.toFixed(1)} cm</p>
      )}
    </details>
  )
}
