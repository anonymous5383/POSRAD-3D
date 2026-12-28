import { useMemo, useState } from 'react'
import { ClipboardPlus, Dice5, Play, CheckCircle2 } from 'lucide-react'
import { exams } from '../data/exams'
import { useRoom } from '../store/room'

type Scenario = {
  id: string
  title: string
  presentation: string
  request: string
  precautions: string
  examId: string
  objectives: string[]
}

const scenarios: Scenario[] = [
  { id: 'rta-chest', title: 'Road-traffic collision · chest trauma', presentation: 'An adult arrives after a restrained motor-vehicle collision with anterior chest pain and shortness of breath.', request: 'Portable AP chest radiograph to assess the lungs, mediastinum and visible osseous injury.', precautions: 'Maintain spinal precautions and avoid unnecessary movement. Confirm identity, pregnancy status where relevant and clinical urgency.', examId: 'chest-pa', objectives: ['Use a supported chest setup', 'Include both lungs and costophrenic angles', 'Give a clear breathing instruction and review rotation'] },
  { id: 'fall-wrist', title: 'Fall · wrist pain', presentation: 'A patient fell onto an outstretched hand and has swelling and focal wrist tenderness.', request: 'Wrist series according to local trauma protocol.', precautions: 'Support the injured limb; do not force movement. Confirm the requested side before exposure.', examId: 'wrist-pa', objectives: ['Confirm the requested side', 'Use gentle supported positioning', 'Check coverage and marker placement'] },
  { id: 'back-pain', title: 'Acute low-back pain', presentation: 'An adult presents with persistent low-back pain. The clinician requests a lumbar spine assessment.', request: 'Lumbar spine AP and lateral projections as authorised by the supervising clinician.', precautions: 'Review red flags and do not force flexion or rotation. Use the patient’s tolerated posture.', examId: 'lumbar-ap', objectives: ['Plan the lumbar field', 'Select a suitable technique chart', 'Review vertebral coverage before accepting'] },
]

export function ClinicalScenario() {
  const room = useRoom()
  const [scenario, setScenario] = useState<Scenario>(scenarios[0])
  const [started, setStarted] = useState(false)
  const [evaluated, setEvaluated] = useState(false)
  const exam = useMemo(() => exams.find(e => e.id === scenario.examId), [scenario])
  const randomize = () => { setScenario(scenarios[Math.floor(Math.random() * scenarios.length)]); setStarted(false); setEvaluated(false) }
  const begin = () => { if (exam) { room.start(exam); setStarted(true); setEvaluated(false) } }
  const evaluate = () => setEvaluated(true)
  return <div className="scroller exam-overview">
    <section>
      <div className="section-head"><h2><ClipboardPlus /> Clinical scenario</h2><button className="icon" title="Random scenario" aria-label="Random scenario" onClick={randomize}><Dice5 size={17} /></button></div>
      <p className="subtext">Simulation teaching case. No patient data is sent online. Apply local policy and supervision in real clinical work.</p>
      <h3>{scenario.title}</h3>
      <p>{scenario.presentation}</p>
      <div className="review-caution"><strong>Request</strong><br />{scenario.request}<br /><br /><strong>Precautions</strong><br />{scenario.precautions}</div>
      <h4>Learning objectives</h4>
      <ul>{scenario.objectives.map(item => <li key={item}>{item}</li>)}</ul>
      {!started ? <button className="solid" onClick={begin}><Play size={16} /> Start this scenario</button> : <>
        <p className="subtext">Scenario started. Complete the examination workflow, expose an image, then return here for a structured review.</p>
        <button className="action" onClick={evaluate}><CheckCircle2 size={16} /> Evaluate my attempt</button>
        {evaluated && <div className="review-caution" role="status"><strong>Review prompt</strong><br />Check identity and precautions, positioning and coverage, marker visibility, exposure choice, breathing instruction, image quality and documentation. This simulator provides formative feedback only; it does not diagnose patients or replace a clinical supervisor.</div>}
      </>}
    </section>
  </div>
}
