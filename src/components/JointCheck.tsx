import { useState } from 'react'
import { Vector3 } from 'three'
import { patientJointConfig } from '../data/patient-rig-config'
import { patientPoseController, usePatientPose } from '../store/patientPose'
import { useRoom } from '../store/room'
import { projectLandmark, local } from '../utils/physics'
import type { PatientJointId } from '../scenes/patientPoseController'

export function JointCheck() {
  const { data: g, change } = useRoom()
  const revision = usePatientPose(s=>s.revision)
  const joint = usePatientPose((s) => s.selectedJoint)
  const [id, select] = useState<PatientJointId>(joint ?? 'thoracic')
  const [result, save] = useState<{
    geometry: typeof g
    revision:number
    text: string
    across?: number
    along?: number
  }>()
  const measurement = result?.geometry===g && result.revision===revision ? result : undefined
  const set=(v?:{text:string,across?:number,along?:number})=>save(v && {...v,geometry:g,revision})
  function measure() {
    const bone = patientPoseController.rig.joints.get(id)
    if (!bone || !patientPoseController.rig.root.parent)
      return set({ text: 'Model unavailable' })
    const point = bone.getWorldPosition(new Vector3()).multiplyScalar(100)
    const p = projectLandmark(g.plane, g.source, point)
    if (!p) return set({ text: 'Joint outside the source-to-detector space.' })
    const on = Math.abs(p.x) <= g.w / 2 && Math.abs(p.y) <= g.h / 2
    const t =
      point.clone().sub(g.plane.origin).dot(g.plane.normal) /
      g.ray.dot(g.plane.normal)
    const delta = local(g.plane, point.addScaledVector(g.ray, -t))
    set({
      text:
        (on ? 'On detector' : 'Outside detector') +
        ' · ' +
        p.x.toFixed(1) +
        ' cm across, ' +
        p.y.toFixed(1) +
        ' cm along from centre.',
      across: delta.x - g.offset.x,
      along: delta.y - g.offset.y,
    })
  }
  return (
    <details className="joint-check">
      <summary>Check a joint on the 3D patient</summary>
      <p>
        Choose a joint and measure its projection. Aiming moves the tube within
        its travel limits. Measure again to check. This geometric exercise is
        separate from regional scoring.
      </p>
      <div className="rail">
        <select
          aria-label="Joint to project"
          value={id}
          onChange={(ev) => {
            select(ev.target.value as PatientJointId)
            set(undefined)
          }}
        >
          {Object.entries(patientJointConfig).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
        <button onClick={measure}>Measure projection</button>
        {measurement?.across !== undefined && (
          <button
            onClick={() => {
              const s = useRoom.getState().setup
              change({
                across: s.across + measurement.across!,
                along: s.along + measurement.along!,
              })
              set(undefined)
            }}
          >
            Aim at joint
          </button>
        )}
      </div>
      {measurement && <p role="status">{measurement.text}</p>}
    </details>
  )
}
