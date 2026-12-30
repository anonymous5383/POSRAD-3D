import { ExamMenu } from './components/Exam'
import { RoomExposure } from './components/RoomExposure'
import { LearnButton } from './components/Learn'
import { useLearn } from './store/learn'
import './learning.css'
import { Review } from './components/Review'
import { useEffect, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { BookOpen, Keyboard, Settings2, CircleHelp, ShieldCheck, Cpu, Power } from 'lucide-react'
import { useRoom, usePrefs } from './store/room'
import { moveCamera, type CameraAction } from './store/camera'
import { views } from './data/room'
import Viewport from './components/Viewport'
import { Controls } from './components/Controls'
import { Toggle } from './components/Toggle'
import { Dialogs, type ModalName } from './components/Dialogs'

export default function App() {
  const [modal, setModal] = useState<ModalName | null>(null)
  const [panel, setPanel] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const prefs = usePrefs()
  const machineOn = useRoom((s) => s.machineOn)
  const toggleMachine = useRoom((s) => s.toggleMachine)
  const reviewing = useRoom((s) => !!s.study?.review)
  useEffect(() => {
    document.getElementById('app-boot')?.remove()
    useRoom.getState().setPose('Standing')
  }, [])
  useEffect(() => {
    function changeRoom() {
      setModal(null)
      setExpanded(false)
      setPanel(false)
    }
    window.addEventListener('hashchange', changeRoom)
    return () => window.removeEventListener('hashchange', changeRoom)
  }, [])
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (
        modal ||
        document.querySelector('dialog[open]') ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLSelectElement
      )
        return
      const k = event.key.toLowerCase()
      const s = useRoom.getState()
      if (k === 'escape') {
        if (document.querySelector('.menu-dismiss')) {
          document.querySelector<HTMLButtonElement>('.menu-dismiss')?.click()
          return
        }
        if (s.debug) s.toggle('debug')
        else if (panel) setPanel(false)
        else if (s.focus) s.select('Free orbit')
        else setExpanded(false)
      }
      if (k === '?') setModal('Keyboard shortcuts')
      if (k === 'r' && !useLearn.getState().mode) s.reset()
      if (k === 't') s.toggle('pip')
      if (k === 'd') s.toggle('debug')
      if (k === 'e') s.open(s.panel === 'Equipment' ? 'Room' : 'Equipment')
      if (k === 'f') {
        setPanel(false)
        setExpanded((x) => !x)
      }
      if (k === 'g' || k === 'l') s.toggle(k === 'g' ? 'grid' : 'labels')
      if (k === 'o' || k === 'p') s.setTool(k === 'o' ? 'Orbit' : 'Pan')
      if (/^[0-7]$/.test(k)) s.select(views[+k])
      if (k === '+' || k === '=' || k === '-') moveCamera(k === '-' ? '-' : '+')
      if (k.startsWith('arrow')) {
        event.preventDefault()
        moveCamera(k.slice(5) as CameraAction)
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [modal, expanded, panel])
  return (
    <MotionConfig reducedMotion={prefs.reduced ? 'always' : 'user'}>
      <div
        className={
          'app' +
          (prefs.light ? ' light' : '') +
          (expanded ? ' expanded' : '') +
          (panel ? ' panel-open' : '')
        }
        style={{ fontSize: prefs.large ? '116%' : '100%' }}
      >
        <header className="flex items-center justify-between">
          <div className="flex items-center brand">
            <img alt="" src="/mark.svg" />
            <strong>
              RadPos <span>Simulator</span>
            </strong>
            <span className="rule" />
            <span className="subtitle">Radiographic Positioning Simulator</span>
          </div>
          <nav className="flex items-center">
            <button className={'machine-power ' + (machineOn ? 'on' : 'off')} onClick={toggleMachine} aria-pressed={machineOn} aria-label={machineOn ? 'Turn off X-ray machine' : 'Turn on X-ray machine'} title={machineOn ? 'Turn off X-ray machine' : 'Turn on X-ray machine'}>
              <Power size={16} strokeWidth={2.4} />
            </button>
            {machineOn && <ExamMenu choose={() => { setPanel(false); setExpanded(false) }} />}
            {machineOn && <RoomExposure />}
            <LearnButton
              begin={() => {
                setExpanded(false)
                setPanel(false)
              }}
            />
            <button
              aria-label="Room guide"
              className="guide-button"
              onClick={() => setModal('Room guide')}
            >
              <BookOpen size={18} />
              <span>Room guide</span>
            </button>
            <span className="rule" />
            <button
              aria-label="Keyboard shortcuts"
              className="icon keyboard"
              title="Keyboard shortcuts (?)"
              onClick={() => setModal('Keyboard shortcuts')}
            >
              <Keyboard />
            </button>
            <button
              aria-label="Help and about"
              className="icon"
              title="Help and about"
              onClick={() => setModal('Help & about')}
            >
              <CircleHelp />
            </button>
            <button
              aria-label="Settings"
              className="icon"
              title="Settings"
              onClick={() => setModal('Settings')}
            >
              <Settings2 />
            </button>
          </nav>
        </header>
        <div className="workspace">
          <Viewport
            expanded={expanded}
            expand={() => setExpanded((x) => !x)}
            panel={() => setPanel(true)}
          />
          {panel && (
            <button
              className="backdrop small-only"
              aria-label="Dismiss controls"
              onClick={() => setPanel(false)}
            />
          )}
          <Controls close={() => setPanel(false)} />
        </div>
        <footer className="flex items-center justify-between">
          <div className="flex items-center">
            <ShieldCheck size={16} />
            <span>
              Educational use only
              <span className="notice">
                {' '}
                · Follow local protocols and practise under supervision.
              </span>
            </span>
          </div>
          <div className="flex items-center">
            <Cpu size={16} />
            <span>Low graphics</span>
            <Toggle label="Low graphics" on={prefs.low} change={() => prefs.toggle('low')} />
          </div>
        </footer>
        {reviewing && <Review />}
        {modal && <Dialogs name={modal} close={() => setModal(null)} open={setModal} />}
      </div>
    </MotionConfig>
  )
}
