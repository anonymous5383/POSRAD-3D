import { useEffect, useRef, useState } from 'react'
import { Scan } from 'lucide-react'
import { stations, example, originalChart, type Exam } from '../data/exams'
import { useRoom } from '../store/room'
import { Rendered } from './Review'
import { Sheet } from './Exam'

// Free-room chest exposures use the same canonical PA chest profile as the
// selected chest examination. This keeps both entry points on one projection
// and detector/anatomy path instead of producing a different live-rig image.
const e: Exam = {...stations[0], id:'free-room', name:'Room exposure'}
const chart = originalChart(e)
function captureRoom() {
  const r = useRoom.getState()
  const a = {...example(e,chart), setup:r.setup, patientType:r.patientType, rotation:0}
  return {a}
}
export function RoomExposure(){
  const studying = useRoom(s=>!!s.study)
  const [shot,setShot] = useState<ReturnType<typeof captureRoom>>()
  const [phase, setPhase] = useState<'idle'|'preparing'|'ready'|'exposing'>('idle')
  const [ambient, setAmbient] = useState(false)
  const ambientAudio = useRef<{ context: AudioContext; oscillators: OscillatorNode[]; gain: GainNode } | null>(null)
  useEffect(() => () => {
    const audio = ambientAudio.current
    if (audio) {
      audio.gain.gain.setTargetAtTime(0.0001, audio.context.currentTime, 0.04)
      audio.oscillators.forEach((oscillator) => oscillator.stop(audio.context.currentTime + 0.15))
      window.setTimeout(() => void audio.context.close(), 250)
    }
  }, [])
  if(studying)return null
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
    if (phase === 'idle') {
      sound(180)
      setPhase('preparing')
      window.setTimeout(() => { sound(520); setPhase('ready') }, 1200)
      return
    }
    sound(760)
    setPhase('exposing')
    window.setTimeout(() => {
      setShot(captureRoom())
      setPhase('idle')
    }, 650)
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
    <button className={'machine-sound ' + (ambient ? 'on' : '')} onClick={toggleAmbient} aria-pressed={ambient} title="Toggle continuous X-ray machine sound">
      {ambient ? 'Machine sound on' : 'Machine sound'}
    </button>
    <button className={'room-expose exposure-control '+phase} aria-label={phase==='ready'?'Export exposure':'Expose'} title={phase==='idle'?'Press to prepare exposure':phase==='preparing'?'Preparing exposure':phase==='exposing'?'Exposure in progress':'Press again to export exposure'} onClick={expose} disabled={phase==='preparing'||phase==='exposing'}>
      <span className="exposure-ring"><Scan size={19}/></span><span className="exposure-label">{phase==='idle'?'Expose':phase==='preparing'?'Preparing…':phase==='exposing'?'Exposing…':'Export'}</span>
    </button>
    {shot && <Sheet title="Room exposure · Unscored practice" kind="review-sheet" close={close}>
      <div className="review-layout">
        <Rendered e={e} a={shot.a} c={chart}/>
        <aside className="feedback"><h3>Explore</h3>
        <p>PA chest projection using the same anatomy and detector path as the Chest examination. Check the projected anatomy against the field edges.</p>
        <button className="solid" onClick={close}>Back to room</button></aside>
      </div>
    </Sheet>}
  </>
}
