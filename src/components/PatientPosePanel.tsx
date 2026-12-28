import { PatientVoice } from './PatientVoice'
import { Range, PatientDistance } from './Equipment'
import { AnatomySettings } from './AnatomySettings'
import { Reach } from './Reach'
import { useMemo, useRef, useState } from 'react'
import {
  patientJointConfig,
  patientPosePresets,
  patientPositions,
  movementRange,
} from '../data/patient-rig-config'
import { usePatientPose } from '../store/patientPose'
import { useRoom } from '../store/room'
import type { PatientJointId } from '../scenes/patientPoseController'

const presetNames = Object.keys(
  patientPosePresets,
) as (keyof typeof patientPosePresets)[]

export function PatientPosePanel() {
  const {
    pose, balance,
    selectedJoint,
    setJointAngle,
    setPatientPosition,
    setBodySize,
    setLimitsEnabled,
    setMirrorEdits,
    mirrorFrom,
    selectJoint,
    resetJoint,
    resetAll,
    applyPreset,
    loadPose,
  } = usePatientPose()
  const { appearance, style } = usePatientPose()
  const profile = useRoom((s) => s.patientType)
  const exam = useRoom((s) => !!s.study)
  const step = useRoom(s => s.platformCm)
  const wall = useRoom(s => s.setup.station === 'wall')
  const age = exam ? 'Adult' : appearance.age
  const angle = useRoom((s) => s.study?.a.rotation ?? s.yaw)
  function rotate(rotation: number) {
    const room = useRoom.getState()
    if (room.study) room.update({ rotation })
    else room.turn(rotation)
  }
  const input = useRef<HTMLInputElement>(null)
  const [notice, setNotice] = useState('')
  const [preset, setPreset] =
    useState<keyof typeof patientPosePresets>('AP chest erect')
  const [sourceSide, setSourceSide] = useState<'left' | 'right'>('right')
  const grouped = useMemo(
    () =>
      Object.entries(patientJointConfig).reduce<
        Record<
          string,
          [PatientJointId, (typeof patientJointConfig)[PatientJointId]][]
        >
      >((acc, [id, joint]) => {
        if (selectedJoint && id !== selectedJoint) return acc
        ;(acc[joint.region] ??= []).push([id as PatientJointId, joint])
        return acc
      }, {}),
    [selectedJoint],
  )

  const changePosition = (position: (typeof patientPositions)[number]) => {
    setPatientPosition(position)
    const room = useRoom.getState()
    if (room.study)
      room.update({
        position: position.startsWith('Lateral') ? 'Side-lying' : position,
      })
    else
      room.setPose(
        position === 'Erect' || position === 'Kneeling'
          ? 'Standing'
          : position === 'Seated'
            ? 'Seated'
            : 'Supine',
      )
  }

  const saveJson = () => {
    const blob = new Blob([JSON.stringify(pose, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'patient-pose.json'
    link.click()
    URL.revokeObjectURL(url)
    setNotice('Pose saved as JSON')
  }

  const openJson = async (file?: File) => {
    if (!file) return
    try {
      loadPose(JSON.parse(await file.text()))
      const current = usePatientPose.getState().pose.position
      useRoom.getState().setPatientType(usePatientPose.getState().pose.profile)
      const room = useRoom.getState()
      if (room.study)
        room.update({
          position: current.startsWith('Lateral') ? 'Side-lying' : current,
        })
      else
        room.setPose(
          current === 'Erect' || current === 'Kneeling'
            ? 'Standing'
            : current === 'Seated'
              ? 'Seated'
              : 'Supine',
        )
      setNotice('Pose loaded')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not load pose')
    }
  }

  return (
    <div className="scroller patient-pose-panel">
      <section>
        <div className="section-head">
          <h2>Posable patient</h2>
          <button
            className="small-action"
            onClick={() => {
              resetAll()
              changePosition('Erect')
              rotate(0)
            }}
          >
            Reset patient
          </button>
        </div>
        <PatientVoice key={exam ? 'exam' : 'free'} />
        {wall && pose.position === 'Erect' && (
          <button className="action" aria-pressed={step > 0}
            onClick={() => useRoom.getState().setPlatform(!step)}>
            {step ? 'Remove standing platform (' + step.toFixed(1) + ' cm)' : 'Add standing platform'}
          </button>
        )}
        {pose.position === 'Erect' && balance && (
          <p className={balance.unstable ? 'advice' : 'subtext'} aria-live="polite">
            {balance.feet ? `Estimated support · Left ${balance.left}% · Right ${100-balance.left}%` : "Neither foot supported"}
            {!balance.overlaps && " · Patient outside Bucky face"}
            {balance.unstable && ' · Check stance and support before exposure.'}
          </p>
        )}
        <details>
          <summary>Coordinated movement</summary>
          <Range label="Roll shoulders forward" units="%" range={[0,100]} value={pose.shoulderForward}
            change={v => {
              const room = useRoom.getState()
              if (room.study?.e.parameter === 'Shoulders forward') room.update({part:v})
              usePatientPose.getState().setShoulderForward(v)
            }} />
          <Range label="Trunk bend" units="°" range={[-35,75]}
            value={pose.joints.lumbar.flexion + pose.joints.thoracic.flexion - pose.joints.lumbar.extension - pose.joints.thoracic.extension}
            change={v => {
              for (const joint of ['lumbar','thoracic'] as const) {
                const share = joint === 'lumbar' ? .6 : .4
                setJointAngle(joint,'extension', Math.max(0,-v)*share)
                setJointAngle(joint,'flexion', Math.max(0,v)*share)
              }
            }} />
          <Range label="Trunk turn with pelvis" units="°" range={[-50,50]}
            value={pose.joints.pelvis.rotation + pose.joints.lumbar.rotation + pose.joints.thoracic.rotation}
            change={v => {
              setJointAngle('pelvis','rotation',v*.3)
              setJointAngle('lumbar','rotation',v*.1)
              setJointAngle('thoracic','rotation',v*.6)
            }} />
        </details>
        <div className="pose-fields">
          <label>
            Position
            <select
              value={pose.position}
              onChange={(e) =>
                changePosition(e.target.value as typeof pose.position)
              }
            >
              {patientPositions.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            Patient
            <select
              value={profile}
              onChange={(e) =>
                useRoom
                  .getState()
                  .setPatientType(e.target.value as 'Boy' | 'Girl')
              }
            >
              {['Girl', 'Boy'].map((p) => (
                <option key={p} value={p}>
                  {age === 'Adult'
                    ? p === 'Girl'
                      ? 'Adult female'
                      : 'Adult male'
                    : p === 'Girl'
                      ? 'Female'
                      : 'Male'}
                </option>
              ))}
            </select>
          </label>
          {!exam && (
            <label>
              Practice profile
              <select
                value={age}
                onChange={(e) =>
                  style({
                    age: e.target.value as typeof age,
                    outfit: 'Gown',
                  })
                }
              >
                <option>Adult</option>
                <option>Child</option>
                <option>Older adult</option>
              </select>
            </label>
          )}
          {age !== 'Adult' && (
            <p className="subtext">
              Scaled teaching figure in a gown. Free positioning only. Exams use
              the standard model.
            </p>
          )}
          <label>
            Height{' '}
            <output>
              {Math.round(
                pose.heightCm *
                  (age === 'Child' ? 0.74 : age === 'Older adult' ? 0.97 : 1),
              )}{' '}
              cm
            </output>
            <input
              type="range"
              min="145"
              max="200"
              value={pose.heightCm}
              onChange={(e) => setBodySize(+e.target.value, pose.build)}
            />
          </label>
          <label>
            Build
            <select
              value={pose.build}
              onChange={(e) =>
                setBodySize(pose.heightCm, e.target.value as typeof pose.build)
              }
            >
              {['Slim', 'Average', 'Large', 'Muscular'].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            Clothing
            <select
              disabled={age !== 'Adult'}
              value={age === 'Adult' ? appearance.outfit : 'Gown'}
              onChange={(e) =>
                style({ outfit: e.target.value as typeof appearance.outfit })
              }
            >
              <option>Gown</option>
              <option>Top</option>
              <option value="Uncovered">Upper body uncovered</option>
            </select>
          </label>
          {appearance.outfit === 'Top' && (
            <label>
              Top colour
              <input
                type="color"
                value={appearance.color}
                onChange={(e) => style({ color: e.target.value })}
              />
            </label>
          )}
          <label>
            Skin tone
            <select
              value={appearance.tone}
              onChange={(e) => style({ tone: +e.target.value })}
            >
              {['Light', 'Light medium', 'Medium', 'Tan', 'Deep', 'Dark'].map(
                (n, i) => (
                  <option value={i} key={n}>
                    {n}
                  </option>
                ),
              )}
            </select>
          </label>
          <PatientDistance />
          <label>
            Body rotation {angle}°
            <input
              type="range"
              min="-180"
              max="180"
              value={angle}
              onChange={(e) => rotate(+e.target.value)}
            />
          </label>
          {!exam && (
            <label>
              Breathing
              <select
                value={appearance.breath}
                onChange={(e) => style({ breath: e.target.value })}
              >
                {[
                  'Normal breathing',
                  'Gentle shallow breathing',
                  'Suspend breathing',
                  'Suspend after inhalation',
                  'Suspend on expiration',
                ].map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      </section>
      <AnatomySettings />
      <section>
        <div className="section-head">
          <h2>Positioning tools</h2>
        </div>
        <p className="subtext">
          In an examination, drag the patient in the 3D view to translate it
          across and along the detector. Hold Shift and drag horizontally to
          turn the patient up to 180°.
        </p>
        <div className="pose-tools">
          <label className="pose-check">
            <input
              type="checkbox"
              checked={pose.limitsEnabled}
              onChange={(e) => setLimitsEnabled(e.target.checked)}
            />{' '}
            Anatomical movement limits
          </label>
          <label className="pose-check">
            <input
              type="checkbox"
              checked={pose.mirrorEdits}
              onChange={(e) => setMirrorEdits(e.target.checked)}
            />{' '}
            Mirror changes while editing
          </label>
          <div className="pose-inline">
            <select
              aria-label="Copy from side"
              value={sourceSide}
              onChange={(e) =>
                setSourceSide(e.target.value as 'left' | 'right')
              }
            >
              <option value="left">Left to right</option>
              <option value="right">Right to left</option>
            </select>
            <button
              className="small-action"
              onClick={() => mirrorFrom(sourceSide)}
            >
              Copy
            </button>
          </div>
          <div className="pose-inline">
            <select
              aria-label="Starting preset"
              value={preset}
              onChange={(e) => setPreset(e.target.value as typeof preset)}
            >
              {presetNames.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            <button
              className="small-action"
              onClick={() => {
                changePosition(patientPosePresets[preset].position)
                applyPreset(preset)
                const room = useRoom.getState()
                if (room.study?.e.parameter === "Shoulders forward") room.update({part: preset === "Standing PA" ? 100 : 0})
                rotate(
                  preset === 'Standing PA'
                    ? 180
                    : preset === 'Standing lateral'
                      ? 90
                      : preset === 'Left oblique 45°'
                        ? -45
                        : preset === 'Right oblique 45°'
                          ? 45
                          : 0,
                )
              }}
            >
              Apply
            </button>
          </div>
          <div className="pose-inline">
            <button className="small-action" onClick={saveJson}>
              Save JSON
            </button>
            <button
              className="small-action"
              onClick={() => input.current?.click()}
            >
              Load JSON
            </button>
            <input
              ref={input}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                void openJson(e.target.files?.[0])
                e.currentTarget.value = ''
              }}
            />
          </div>
          {notice && (
            <p className="pose-notice" role="status">
              {notice}
            </p>
          )}
        </div>
      </section>
      <section>
        <div className="section-head">
          <h2>
            {selectedJoint
              ? patientJointConfig[selectedJoint].label
              : 'Joint movements'}
          </h2>
          {selectedJoint ? (
            <button className="small-action" onClick={() => selectJoint(null)}>
              Show all
            </button>
          ) : null}
        </div>
        <label>
          Joint selector
          <select
            value={selectedJoint ?? ''}
            onChange={(e) =>
              selectJoint((e.target.value || null) as PatientJointId | null)
            }
          >
            <option value="">All joints</option>
            {Object.entries(patientJointConfig).map(([id, joint]) => (
              <option key={id} value={id}>
                {joint.label}
              </option>
            ))}
          </select>
        </label>
        {selectedJoint && (
          <button
            className="small-action"
            onClick={() => resetJoint(selectedJoint)}
          >
            Reset this joint
          </button>
        )}
        <Reach />
        {Object.entries(grouped).map(([region, joints]) => (
          <details
            className="pose-region"
            key={region}
            open={Boolean(selectedJoint) || region === 'Trunk'}
          >
            <summary>{region}</summary>
            {joints.map(([id, joint]) => (
              <div className="pose-joint" key={id}>
                {!selectedJoint && (
                  <button
                    className="pose-joint-title"
                    onClick={() => selectJoint(id)}
                  >
                    {joint.label}
                  </button>
                )}
                {Object.entries(joint.motions).map(([movement, motion]) => {
                  const [min, max] = movementRange(motion, pose.limitsEnabled)
                  const value = pose.joints[id][movement] ?? 0
                  return (
                    <label className="pose-motion" key={movement}>
                      <span>
                        {motion.label}
                        <output>{Math.round(value)}°</output>
                      </span>
                      <input
                        aria-label={joint.label + ' ' + motion.label}
                        type="range"
                        min={min}
                        max={max}
                        step={1}
                        value={value}
                        onChange={(e) =>
                          setJointAngle(id, movement, +e.target.value)
                        }
                      />
                    </label>
                  )
                })}
              </div>
            ))}
          </details>
        ))}
      </section>
    </div>
  )
}
