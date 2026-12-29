import { Activity } from './Learn'
import { useLearn, learn } from '../store/learn'
import { ExamPanel } from './Exam'
import {
  Camera,
  Eye,
  EyeOff,
  Headset,
  Layers3,
  RotateCcw,
  ScanLine,
  UserRound,
  X,
  ArrowLeftRight,
} from 'lucide-react'
import { poses, views } from '../data/room'
import { couchTravel, useRoom } from '../store/room'
import { Person, ViewBox } from './Illustrations'

import { Toggle } from './Toggle'
import { EquipmentPanel } from './Equipment'
import { AnatomySettings } from './AnatomySettings'
import { PatientPosePanel } from './PatientPosePanel'
import { usePatientPose } from '../store/patientPose'
import { SlidersHorizontal, Box, ListChecks } from 'lucide-react'
import { LiveRadiograph } from './LiveRadiograph'
import { ClinicalScenario } from './ClinicalScenario'
export function Controls({ close }: { close: () => void }) {
  const s = useRoom()
  const { mode, finished, session } = useLearn()
  if (!s.machineOn)
    return <aside className="controls" aria-label="Machine power"><div className="scroller"><section><div className="section-head"><h2><ScanLine /> X-ray machine</h2></div><p className="subtext">Use the power symbol in the header to turn the machine on.</p></section></div></aside>
  if (s.study && mode && !['Guided', 'Practice', 'OSCE'].includes(mode))
    return (
      <aside className="controls">
        <div className="panel-title flex items-center justify-between">
          <button className="case-back" onClick={() => learn({ opened: true })}>
            ‹ Learning centre
          </button>
          <button className="small-only icon" onClick={close}>
            <X />
          </button>
        </div>
        <Activity key={session} />
      </aside>
    )
  return (
    <aside className="controls" aria-label="Scene controls" id="controls">
      <div className="panel-title flex items-center justify-between">
        <div className="panel-tabs" role="group" aria-label="Controls">
          <button aria-pressed={s.panel === 'Equipment'} onClick={() => s.open('Equipment')}>
            <SlidersHorizontal />
            Equipment
          </button>
          <button aria-pressed={s.panel === 'Room'} onClick={() => s.open('Room')}>
            <Box />
            {s.study ? 'Exam' : 'Explore'}
          </button>
          <button aria-pressed={s.panel === 'Pose'} onClick={() => s.open('Pose')}>
            <UserRound />
            Pose
          </button>
          {s.study && <button aria-pressed={s.panel === 'Workflow'} onClick={() => s.open('Workflow')}>
            <ListChecks />
            Workflow
          </button>}
          <button aria-pressed={s.panel === 'Scenario'} onClick={() => s.open('Scenario')}>
            <ListChecks />
            Scenario
          </button>
        </div>
        <div className="flex items-center gap-2">
          {mode ? (
            <button className="reset" onClick={() => learn({ opened: true })}>
              {finished ? 'Finished' : mode}
            </button>
          ) : (
            <button className="reset" aria-label="Reset" title="Reset scene (R)" onClick={s.reset}>
              <RotateCcw size={15} />
              Reset
            </button>
          )}
          <button className="small-only icon" aria-label="Close scene controls" onClick={close}>
            <X size={19} />
          </button>
        </div>
      </div>
      <section className="climate-status" aria-label="Room climate">
        <div className="section-head"><h2>Room climate</h2><strong>{s.roomTemperature.toFixed(1)}°C</strong></div>
        <button className="action" onClick={s.toggleAirConditioning} aria-pressed={s.airConditioningOn}>
          Air conditioners: {s.airConditioningOn ? 'On' : 'Off'}
        </button>
        {s.roomTemperature >= 32 && <p className="review-caution">Tube lockout active until temperature falls below 32°C.</p>}
      </section>
      {s.study && s.panel === 'Room' && <LiveRadiograph />}
      {s.panel === 'Equipment' ? (
        <EquipmentPanel key={s.study?.e.id ?? 'free'} />
      ) : s.panel === 'Pose' ? (
        <PatientPosePanel />
      ) : s.panel === 'Workflow' && s.study ? (
        <ExamPanel key={s.study.e.id + session} workflowOnly />
      ) : s.panel === 'Scenario' ? (
        <ClinicalScenario />
      ) : s.study ? (
        <div className="scroller exam-overview"><section>
          <div className="section-head"><h2><Box />Exam</h2></div>
          <h3>{s.study.e.name}</h3>
          <p className="subtext">Open Workflow for Position, Prepare, and Exposure.</p>
          <button className="action" onClick={() => s.open('Workflow')}>Open workflow</button>
        </section></div>
      ) : (
        <div className="scroller">
          <section>
            <div className="section-head">
              <h2><ScanLine /> Exposure</h2>
            </div>
            <p className="subtext">Choose an examination from the single Exams control above, then position manually here. Both use the same exposure pipeline and image review.</p>
            <div className="flex gap-2">
              <button className="tile" onClick={() => s.open('Equipment', 'Tube')}>Manual positioning</button>
            </div>
          </section>
          <section>
            <div className="section-head">
              <h2>
                <UserRound />
                Patient
              </h2>
              <button
                className="icon"
                title={s.patient ? 'Hide patient' : 'Show patient'}
                aria-label={s.patient ? 'Hide patient' : 'Show patient'}
                aria-pressed={s.patient}
                onClick={() => s.toggle('patient')}
              >
                {s.patient ? <Eye /> : <EyeOff />}
              </button>
            </div>
            <div className="poses grid grid-cols-3" role="group" aria-label="Patient posture">
              {poses.map((p) => (
                <button
                  className="tile"
                  aria-pressed={p === s.pose && s.patient}
                  key={p}
                  onClick={() => {
                    s.setPose(p)
                    usePatientPose.getState().setPatientPosition(p === 'Standing' ? 'Erect' : p)
                  }}
                >
                  <Person pose={p} />
                  {p}
                </button>
              ))}
            </div>
            {s.pose === 'Supine' ? (
              <button
                className="tile flip-patient"
                disabled={!s.patient}
                onClick={() => s.toggle('reversed')}
              >
                <ArrowLeftRight size={17} />
                Reverse head and feet
              </button>
            ) : (
              <div className="rotation">
                <div className="flex items-center justify-between">
                  <label htmlFor="yaw">Body rotation</label>
                  <output htmlFor="yaw">{s.yaw}°</output>
                </div>
                <input
                  type="range"
                  min="-180"
                  max="180"
                  step="1"
                  value={s.yaw}
                  disabled={!s.patient}
                  aria-valuetext={s.yaw + ' degrees'}
                  id="yaw"
                  onChange={(e) => s.turn(+e.target.value)}
                  style={{
                    background:
                      'linear-gradient(to right,var(--mint) ' +
                      (s.yaw + 180) / 3.6 +
                      '%,var(--track) 0)',
                  }}
                />
                <div className="flex justify-between ticks">
                  {[-180, 0, 180].map((n) => (
                    <button
                      key={n}
                      onClick={() => s.turn(n)}
                      disabled={!s.patient}
                      aria-label={'Set rotation to ' + n + ' degrees'}
                    >
                      {n > 0 ? '+' : ''}
                      {n}°
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
          <section>
            <div className="section-head"><h2><Box /> Couch</h2></div>
            {([['couchX', 'Left / right','x'], ['couchZ', 'Toward / away','z'], ['couchY', 'Raise / lower','y']] as const).map(([axis, label,key]) => (
              <div className="rotation" key={axis}>
                <div className="flex items-center justify-between"><label htmlFor={axis}>{label}</label><output>{Math.round(s[axis] * 100)} cm</output></div>
                <input id={axis} type="range" min={-couchTravel[key]} max={couchTravel[key]} step="0.01" value={s[axis]} onChange={(e) => s.setCouch(key, +e.target.value)} />
              </div>
            ))}
          </section>
          <AnatomySettings />
          <section>
            <div className="section-head">
              <h2>
                <Camera />
                Camera views
              </h2>
            </div>
            <div className="cameras grid grid-cols-5">
              {views.slice(1, 6).map((v, i) => (
                <button
                  className="tile"
                  key={v}
                  title={v + ' view (' + (i + 1) + ')'}
                  onClick={() => {
                    s.select(v)
                    close()
                  }}
                  aria-pressed={s.view === v}
                >
                  <ViewBox side={v} />
                  {v}
                </button>
              ))}
            </div>
            <div className="specials grid grid-cols-2">
              {views.slice(6).map((v, i) => (
                <button
                  key={v}
                  className="tile"
                  onClick={() => {
                    s.select(v)
                    close()
                  }}
                  aria-pressed={s.view === v}
                  title={v + ' view (' + (i + 6) + ')'}
                >
                  {i === 0 ? <ScanLine /> : <Headset />}
                  {v}
                </button>
              ))}
            </div>
          </section>
          <section>
            <div className="section-head">
              <h2>
                <Layers3 />
                Scene layers
              </h2>
            </div>
            {(
              [
                ['labels', 'Equipment labels'],
                ['walls', 'Room walls'],
                ['grid', 'Floor grid'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="setting">
                <span>{label}</span>
                <Toggle label={label} on={s[key]} change={() => s.toggle(key)} />
              </div>
            ))}
            <p className="subtext">
              Supine uses the table. Standing and seated use the wall Bucky. Each station keeps its
              settings.
            </p>
          </section>
        </div>
      )}
    </aside>
  )
}
