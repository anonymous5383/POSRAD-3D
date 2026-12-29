import { usePatientPose } from '../store/patientPose'
import { poseProjection } from '../scenes/poseProjection'
import { useEffect, useRef, useState } from 'react'
import { Scan, Volume2, VolumeX } from 'lucide-react'
import { exams, stations, example, getChart, originalChart, type Exam } from '../data/exams'
import { useRoom } from '../store/room'
import type { Setup } from '../utils/physics'
import { alignment } from '../utils/imaging/model'
import { Rendered } from './Review'
import { Sheet } from './Exam'

// Free-room exposures reuse the last selected examination definition. This
// keeps every region on the same projection, anatomy asset and renderer path
// as its guided examination, instead of maintaining a second approximation.
const fallbackExam: Exam = stations[0]
function geometryDistance(a: Setup, b: Setup) {
  // Compare the actual collimation geometry, normalized so centimetres and
  // degrees contribute proportionally. Station is a hard anatomical split.
  if (a.station !== b.station) return 1000
  return Math.hypot(
    (a.across - b.across) / 12,
    (a.along - b.along) / 12,
    (a.width - b.width) / 20,
    (a.height - b.height) / 20,
    (a.tilt - b.tilt) / 30,
    (a.swing - b.swing) / 30,
    (a.roll - b.roll) / 30,
  )
}
function examForCollimation(setup: Setup) {
  let best = fallbackExam
  let bestScore = Number.POSITIVE_INFINITY
  for (const exam of exams) {
    const chart = getChart(exam)
    const canonical = example(exam, chart)
    // Score the live beam against the exam's actual landmarks/ROI. This uses
    // the current receptor plane, source geometry and collimated field rather
    // than guessing from exam IDs or a previous selection.
    let score = geometryDistance(setup, canonical.setup)
    try {
      const hit = alignment(exam, { ...canonical, setup })
      score += hit.error / 12 + (1 - hit.coverage) * 4
    } catch {
      score += 100
    }
    if (score < bestScore) {
      best = exam
      bestScore = score
    }
  }
  return best
}
function captureRoom(e: Exam, base?: ReturnType<typeof useRoom.getState>['study']) {
  const chart = originalChart(e)
  // Do not substitute the free-room detector setup or rotation here. The
  // guided examination's complete Attempt is the canonical projection; using
  // it verbatim prevents regional models (for example pelvis) from falling
  // outside the field and producing a blank image.
  const a = base ? { ...base.a, setup: useRoom.getState().setup } : example(e, chart)
  const room = useRoom.getState()
  return {a, e, chart, parts: room.patient ? poseProjection(room.data.plane) : []}
}
export function RoomExposure(){
  const machineOn = useRoom(s=>s.machineOn)
  const roomTemperature = useRoom(s=>s.roomTemperature)
  const study = useRoom(s=>s.study)
  const setup = useRoom(s=>s.setup)
  const selectedExam = study?.e ?? examForCollimation(setup)
  const [shot,setShot] = useState<ReturnType<typeof captureRoom>>()
  const [phase, setPhase] = useState<'idle'|'preparing'|'ready'|'exposing'>('idle')
  const pending = useRef<number | undefined>(undefined)
  useEffect(() => {
    setPhase('idle')
    setShot(undefined)
    return () => window.clearTimeout(pending.current)
  }, [study?.e.id])
  const [ambient, setAmbient] = useState(true)
  const overheated = roomTemperature >= 32
  useEffect(() => {
    const id = window.setInterval(() => useRoom.getState().tickTemperature(1), 1000)
    return () => window.clearInterval(id)
  }, [])
  const ambientAudio = useRef<{ context: AudioContext; oscillators: OscillatorNode[]; gain: GainNode } | null>(null)
  useEffect(() => {
    if (!machineOn) return
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioContextClass) return
    const context = new AudioContextClass(), gain = context.createGain()
    gain.gain.value = 0.012
    gain.connect(context.destination)
    const oscillators = [55, 110].map((frequency) => { const oscillator = context.createOscillator(); oscillator.type = 'sine'; oscillator.frequency.value = frequency; oscillator.connect(gain); oscillator.start(); return oscillator })
    ambientAudio.current = { context, oscillators, gain }
    return () => { oscillators.forEach((oscillator) => oscillator.stop()); void context.close(); ambientAudio.current = null }
  }, [machineOn])
  useEffect(() => () => {
    const audio = ambientAudio.current
    if (audio) {
      audio.gain.gain.setTargetAtTime(0.0001, audio.context.currentTime, 0.04)
      audio.oscillators.forEach((oscillator) => oscillator.stop(audio.context.currentTime + 0.15))
      window.setTimeout(() => void audio.context.close(), 250)
    }
  }, [])
  if (!machineOn) return null
  if (!study) return null
  const close=()=>setShot(undefined)
  const sound = (frequency: number) => {
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioContextClass) return
    const context = new AudioContextClass(), oscillator = context.createOscillator(), gain = context.createGain()
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, context.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.07, context.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.18)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start()
    oscillator.stop(context.currentTime + 0.2)
    oscillator.addEventListener('ended', () => void context.close())
  }
  const expose = () => {
    if (phase === 'preparing' || phase === 'exposing') return
    if (overheated) return
    if (phase === 'idle') {
      sound(180)
      setPhase('preparing')
      pending.current = window.setTimeout(() => { sound(520); setPhase('ready') }, 1200)
      return
    }
    const snapshot = captureRoom(selectedExam, study)
    // Watch only the selected exposure interval, excluding the review delay.
    const poseRevision = usePatientPose.getState().revision
    const start = snapshot.a
    const moved = () => {
      const now = useRoom.getState().study?.a
      return usePatientPose.getState().revision !== poseRevision || !!now &&
        (now.x !== start.x || now.y !== start.y || now.rotation !== start.rotation ||
         now.lift !== start.lift || now.platformCm !== start.platformCm)
    }
    sound(760)
    useRoom.getState().addExposureHeat()
    setPhase('exposing')
    pending.current = window.setTimeout(() => {
      if (moved()) snapshot.a = { ...start, moving: true }
      setShot(snapshot)
      setPhase('idle')
    }, start.ms)
  }
  const toggleAmbient = () => {
    if (ambientAudio.current) {
      const audio = ambientAudio.current
      audio.gain.gain.setTargetAtTime(0.0001, audio.context.currentTime, 0.04)
      audio.oscillators.forEach((oscillator) => oscillator.stop(audio.context.currentTime + 0.15))
      ambientAudio.current = null
      setAmbient(false)
      window.setTimeout(() => void audio.context.close(), 250)
      return
    }
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioContextClass) return
    const context = new AudioContextClass()
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.0001, context.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.018, context.currentTime + 0.8)
    gain.connect(context.destination)
    const oscillators = [55, 110].map((frequency, index) => {
      const oscillator = context.createOscillator()
      oscillator.type = index ? 'triangle' : 'sine'
      oscillator.frequency.value = frequency
      oscillator.connect(gain)
      oscillator.start()
      return oscillator
    })
    ambientAudio.current = { context, oscillators, gain }
    setAmbient(true)
  }
  return <>
    <button className={'machine-sound ' + (ambient ? 'on' : '')} aria-label="Machine sound" onClick={toggleAmbient} aria-pressed={ambient} title="Toggle continuous X-ray machine sound">
      {ambient ? <Volume2 size={16}/> : <VolumeX size={16}/>}
    </button>
    {overheated && <div className="review-caution" role="alert">X-ray tube hot · wait for the room to cool below 32°C.</div>}
    <button className={'room-expose exposure-control '+phase} aria-label={phase==='ready'?'Export exposure':'Expose'} title={overheated?'Tube overheated':phase==='idle'?'Press to prepare exposure':phase==='preparing'?'Preparing exposure':phase==='exposing'?'Exposure in progress':'Press again to export exposure'} onClick={expose} disabled={phase==='preparing'||phase==='exposing'||overheated}>
      <span className="exposure-ring"><Scan size={19}/></span><span className="exposure-label">{phase==='idle'?'Expose':phase==='preparing'?'Preparing…':phase==='exposing'?'Exposing…':'Export'}</span>
    </button>
    {shot && <Sheet title="Room exposure · Unscored practice" kind="review-sheet" close={close}>
      <div className="review-layout">
        {shot.parts.length ? <Rendered e={shot.e} a={shot.a} c={shot.chart} parts={shot.parts}/> : <p>Patient unavailable. Show the patient and wait for the model to load.</p>}
        <aside className="feedback"><h3>Explore</h3>
        <p>{shot.e.name} · Simulated projection of the captured 3D patient. Check the projected anatomy against the field edges.</p>
        <button className="solid" onClick={close}>Back to room</button></aside>
      </div>
    </Sheet>}
  </>
}
