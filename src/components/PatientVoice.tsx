import { speechIssue } from './speech'
import { useEffect, useRef, useState } from 'react'
import { patientCommand } from '../store/commands'
import { usePatientPose } from '../store/patientPose'
import './voice.css'

type Recognition = {
  processLocally?: boolean
  lang: string
  continuous: boolean
  interimResults: boolean
  start(): void
  abort(): void
  onresult: (event: {
    results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>
  }) => void
  onerror: (event: { error: string }) => void
  onend: () => void
}
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition
  webkitSpeechRecognition?: new () => Recognition
}
export function PatientVoice() {
  const browser = window as SpeechWindow
  const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition
  const active = useRef<Recognition | null>(null)
  const [listening, setListening] = useState(false)
  const [status, setStatus] = useState('')
  const [text, setText] = useState('')
  const [local, setLocal] = useState(false)
  const [offlineReady, setOfflineReady] = useState(false)
  const [offlineBusy, setOfflineBusy] = useState(false)
  const [fallback, setFallback] = useState(!Speech)
  const response = usePatientPose((s) => s.response)
  useEffect(() => {
    let mounted = true
    const engine = Speech as typeof Speech & {
      available?: (options: {
        langs: string[]
        processLocally: boolean
      }) => Promise<string>
      install?: (options: { langs: string[] }) => Promise<boolean>
    }
    async function check() {
      try {
        const result = await engine?.available?.({
          langs: ['en-US'],
          processLocally: true,
        })
        if (mounted && result === 'available') {
          setLocal(true)
          setOfflineReady(true)
        }
      } catch {
        /* Optional capability may be restricted in embedded browsers. */
      }
    }
    void check()
    return () => {
      mounted = false
    }
  }, [Speech])
  async function enableOfflineVoice() {
    const engine = Speech as typeof Speech & {
      install?: (options: { langs: string[] }) => Promise<boolean>
    }
    if (!engine?.install) {
      setStatus('This browser does not support offline speech. Use the typed command field.')
      return
    }
    setOfflineBusy(true)
    try {
      const installed = await engine.install({ langs: ['en-US'] })
      setOfflineReady(installed)
      setLocal(installed)
      setStatus(installed ? 'Offline English voice is ready.' : 'Offline voice was not installed.')
    } catch {
      setStatus('Chrome could not install offline English speech. Use the typed command field.')
    } finally {
      setOfflineBusy(false)
    }
  }
  function stop() {
    const mic = active.current
    active.current = null
    mic?.abort()
  }
  useEffect(() => {
    function cancel() {
      if (active.current) {
        stop()
        setListening(false)
        setStatus('Listening cancelled.')
      }
    }
    document.addEventListener('visibilitychange', cancel)
    return () => {
      document.removeEventListener('visibilitychange', cancel)
      stop()
    }
  }, [])
  function listen() {
    if (active.current) {
      stop()
      setListening(false)
      setStatus('Cancelled.')
      return
    }
    if (!Speech) return
    try {
      const mic = new Speech()
      active.current = mic
      if (local) mic.processLocally = true
      mic.lang = 'en-US'
      mic.continuous = false
      mic.interimResults = false
      function finish(message: string) {
        if (active.current !== mic) return
        active.current = null
        setListening(false)
        setStatus(message)
      }
      mic.onresult = (e) => {
        if (active.current !== mic || !e.results[0]?.isFinal) return
        const heard = e.results[0][0].transcript.trim()
        finish('“' + heard + '” · ' + patientCommand(heard))
      }
      mic.onerror = (e) => {
        if (active.current !== mic) return
        if (local && e.error === 'language-not-supported') setLocal(false)
        setFallback(true)
        finish(speechIssue(e.error))
      }
      mic.onend = () => finish('No command heard. Try again.')
      setListening(true)
      setStatus('Listening for one instruction…')
      mic.start()
    } catch {
      setFallback(true)
      stop()
      setListening(false)
      setStatus('Unable to start. Type a command below.')
    }
  }
  // Retained only for backwards-compatible module shape; no UI calls it.
  void listen
  return (
    <div className="patient-voice">
      <button type="button" className="small-action" onClick={enableOfflineVoice} disabled={offlineBusy || offlineReady}>
        {offlineBusy ? 'Preparing offline voice…' : offlineReady ? 'Offline voice enabled' : 'Enable offline voice'}
      </button>
      {Speech && (
        <p>
          One command per tap.{' '}
          {local
            ? 'On-device English recognition.'
            : 'Your browser may send audio to its speech service.'}
        </p>
      )}
      <div role="status">{status}</div>
      {response && <div className="patient-response" role="status"><strong>Patient:</strong> {response}</div>}
      <details open={fallback || undefined}>
        <summary>Dictate or type a command</summary>
        <p>
          Tap the field and use your keyboard microphone, or press Windows + H
          on a PC. Check the words, then tap Apply.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!active.current) {
              setStatus(patientCommand(text))
              setText('')
            }
          }}
        >
          <input
            aria-label="Patient command"
            placeholder="Breathe in"
            value={text}
            disabled={listening}
            maxLength={90}
            onChange={(e) => setText(e.target.value)}
          />
          <button className="small-action" disabled={listening || !text.trim()}>
            Apply
          </button>
        </form>
        <p>Stand up · Sit down · Lie on your back · Lie on your stomach</p>
        <p>Turn right (90°) · Turn left 45 degrees · Face forward</p>
        <p>
          Slide left (5 cm) · Move right 2 cm · Slide up or down on the table ·
          Centre yourself
        </p>
        <p>
          Use the patient’s left and right. Turn back from side-on before
          sliding sideways.
        </p>
        <p>Breathe in · Hold your breath · Breathe out · Breathe normally</p>
      </details>
    </div>
  )
}

// The simulator currently exposes only the offline-install action. Browser
// speech recognition is intentionally not rendered as a patient control.
export function OfflineVoiceButton() {
  const browser = window as SpeechWindow
  const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  async function install() {
    const engine = Speech as typeof Speech & { install?: (o: { langs: string[] }) => Promise<boolean> }
    if (!engine?.install) { setStatus('Offline voice is not supported in this browser.'); return }
    setBusy(true)
    try { const ok = await engine.install({ langs: ['en-US'] }); setReady(ok); setStatus(ok ? 'Offline English voice is ready.' : 'Offline voice was not installed.') }
    catch { setStatus('Offline voice could not be installed.') }
    finally { setBusy(false) }
  }
  return <div className="patient-voice"><button type="button" className="small-action" onClick={install} disabled={busy || ready}>{busy ? 'Preparing offline voice…' : ready ? 'Offline voice enabled' : 'Enable offline voice'}</button><div role="status">{status}</div></div>
}
