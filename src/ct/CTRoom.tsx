import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Crosshair,
  Hand,
  Images,
  Maximize,
  Minimize,
  Minus,
  Orbit,
  Plus,
  RotateCcw,
  ScanLine,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  Target,
  X,
} from 'lucide-react'
import { usePrefs, useRoom } from '../store/room'
import { RoomSwitch } from '../components/RoomSwitch'
import { Toggle } from '../components/Toggle'
import { Dialogs, type ModalName } from '../components/Dialogs'
import { loadParts, type Part } from '../utils/imaging/model'
import Scene, { cameras, type CameraRequest } from './Scene'
import { Workstation } from './Workstation'
import { PositionDiagram } from './PositionDiagram'
import type { WindowMode } from './images'
import {
  initial,
  protocols,
  defaultRange,
  aligned,
  canScout,
  parkZ,
  offset,
  scanZ,
  lastSlice,
  moving,
  pass,
  positionAt,
  type Region,
  type Stage,
  type Setup,
  type Pass,
} from './exam'
import './ct.css'

class Boundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
function Guide({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      aria-label="CT room guide"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-content">
        <div className="flex items-center justify-between">
          <h2>Room 02 · CT guide</h2>
          <button className="icon" aria-label="Close guide" onClick={close}>
            <X />
          </button>
        </div>
        <h3>Explore the suite</h3>
        <p>
          Drag to orbit. Scroll or pinch to zoom. Choose Control room to watch the scanner from the
          operator desk. Other views show the gantry, power injector or room. The injector and wall
          controls are for orientation only.
        </p>
        <h3>1 · Position</h3>
        <p>
          Select a region and a supine orientation. Bring the chosen landmark to the red external
          laser using the table controls or Align. The green readout means the landmark is within
          the simulator’s scout range.
        </p>
        <h3>2 · Plan</h3>
        <p>
          Acquire an AP scout, then adjust the upper and lower limits and the slice interval. Watch
          the table feed through the gantry. The amber ring indicates simulated acquisition. Stop
          motion with the red stop button or Escape.
        </p>
        <h3>3 · Review</h3>
        <p>
          Scroll the axial view or move the slice slider. The yellow line on the scout tracks the
          selected level. The images are simplified sections of regional anatomy models. They omit
          structures and do not represent real CT data, dose or clinical protocols.
        </p>
      </div>
    </dialog>
  )
}

function Slider({
  name,
  min,
  max,
  value,
  onChange,
  unit = ' mm',
  step = 1,
}: {
  name: string
  min: number
  max: number
  value: number
  onChange: (value: number) => void
  unit?: string
  step?: number
}) {
  return (
    <label className="ct-slider">
      <span>
        {name}
        <b>
          {value}
          {unit}
        </b>
      </span>
      <input
        aria-label={name}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
      />
    </label>
  )
}
function Choice<T extends string>({
  label,
  values,
  value,
  choose,
}: {
  label: string
  values: readonly T[]
  value: T
  choose: (value: T) => void
}) {
  return (
    <div className="ct-choices" role="group" aria-label={label}>
      {values.map((v) => (
        <button key={v} aria-pressed={value === v} onClick={() => choose(v)}>
          {v}
        </button>
      ))}
    </div>
  )
}
const phaseNames: Record<Stage, string> = {
  position: 'Position',
  aligning: 'Aligning table',
  scout: 'Acquiring scout',
  plan: 'Plan range',
  scan: 'Scanning',
  review: 'Review series',
  returning: 'Returning table',
}
const views = cameras
const regions = Object.keys(protocols) as Region[]
const steps = ['Position', 'Plan', 'Review']

export default function CTRoom() {
  const prefs = usePrefs()
  const [profile, setProfile] = useState(useRoom.getState().patientType)
  const [setup, setSetup] = useState(initial)
  const [laser, setLaser] = useState(true)
  const [stage, setStage] = useState<Stage>('position')
  const [range, setRange] = useState(defaultRange(initial.region))
  const [index, setIndex] = useState(0)
  const [mode, setMode] = useState<WindowMode>('Standard')
  const [showImages, setShowImages] = useState(false)
  const [motion, setMotion] = useState<Pass | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [assets, setAssets] = useState<{
    region: Region
    parts: Part[]
  } | null>(null)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [menu, setMenu] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [panel, setPanel] = useState(false)
  const [modal, setModal] = useState<ModalName | null>(null)
  const [pan, setPan] = useState(false)
  const [request, requestCamera] = useState<CameraRequest>({
    view: views[0],
    zoom: 0,
  })
  const scroller = useRef<HTMLDivElement>(null)
  const { region, feet, arms } = setup
  const protocol = protocols[region]
  const ready = assets?.region === region
  const busy = moving(stage)
  const review = stage === 'review'
  const planning = stage === 'plan'
  const inViewer = (review || planning) && showImages && ready
  const activeStep = review ? 2 : planning || stage === 'scan' ? 1 : 0
  const z = motion ? positionAt(motion, elapsed) : parkZ - setup.travel
  const progress = motion ? Math.min(1, elapsed / motion.duration) : 0
  const acquiring =
    (stage === 'scan' || stage === 'scout') && !!motion && elapsed >= motion.startTime
  const alignedEnough = canScout(setup)
  const centered = alignedEnough && setup.x === 0 && setup.height === 0 && offset(setup) === 0
  const total = lastSlice(range)
  const limit = protocol.field / 2 - 5
  const resetView = () => requestCamera({ view: views[0], zoom: 0 })
  function inspect(view: string) {
    setMenu(false)
    setShowImages(false)
    requestCamera({ view, zoom: 0 })
  }
  function change(patch: Partial<Setup>) {
    setSetup((s) => ({ ...s, ...patch }))
  }
  function chooseRegion(region: Region) {
    change({ region })
    setRange(defaultRange(region))
    setMode('Standard')
  }
  useEffect(() => {
    let live = true
    setError(false)
    loadParts(region)
      .then((parts) => {
        if (live) setAssets({ region, parts })
      })
      .catch(() => {
        if (live) setError(true)
      })
    return () => {
      live = false
    }
  }, [region, retry])
  function begin(next: Stage, to: number, end = to) {
    setMotion(pass(z, to, end))
    setElapsed(0)
    setStage(next)
    setShowImages(false)
    setPanel(false)
    setMenu(false)
  }
  function align() {
    const next = aligned(setup)
    setSetup(next)
    setLaser(true)
    begin('aligning', parkZ - next.travel)
  }
  function returnTo(park: boolean) {
    if (park) {
      change({ travel: 0, x: 0, height: 0 })
      setRange(defaultRange(region))
    }
    begin('returning', parkZ - (park ? 0 : setup.travel))
  }
  function stop() {
    if (!busy) return
    change({ travel: Math.round(parkZ - z) })
    setStage('position')
    setMotion(null)
    setShowImages(false)
    setLaser(true)
  }
  function reset() {
    setSetup(initial)
    setPhaseDefaults()
    setStage('position')
    setMotion(null)
    setRange(defaultRange(initial.region))
    setLaser(true)
    setPan(false)
    resetView()
  }
  function setPhaseDefaults() {
    setIndex(0)
    setMode('Standard')
    setShowImages(false)
  }
  useEffect(() => {
    scroller.current?.scrollTo(0, 0)
  }, [stage])
  useEffect(() => {
    if (!busy || !motion) return
    const start = performance.now()
    const timer = window.setInterval(() => {
      const ms = Math.min(motion.duration, performance.now() - start)
      setElapsed(ms)
      if (ms < motion.duration) return
      window.clearInterval(timer)
      if (stage === 'scout' || stage === 'scan') {
        setStage(stage === 'scout' ? 'plan' : 'review')
        setShowImages(true)
        setPanel(true)
        setIndex(Math.floor(total / 2))
      } else {
        setStage('position')
        setMotion(null)
        setPanel(true)
      }
    }, 32)
    return () => window.clearInterval(timer)
  }, [motion, busy, stage, total])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (modal || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'Escape') {
        if (busy) stop()
        else if (menu) setMenu(false)
        else if (panel) setPanel(false)
        else setExpanded(false)
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      if (e.key === 'f') setExpanded((v) => !v)
      if (e.key === 'l' && stage === 'position') setLaser((v) => !v)
      if (review && (e.key === 'ArrowRight' || e.key === 'ArrowLeft'))
        setIndex((i) => Math.min(total, Math.max(0, i + (e.key === 'ArrowLeft' ? -1 : 1))))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const devices = (
    <>
      <div className="ct-block">
        <div className="ct-row">
          <h2>Exam region</h2>
          <span className="ct-small">Supine · {feet ? 'FFS' : 'HFS'}</span>
        </div>
        <div className="ct-regions">
          {regions.map((r) => (
            <button key={r} aria-pressed={region === r} onClick={() => chooseRegion(r)}>
              {protocols[r].name}
            </button>
          ))}
        </div>
        <div className="ct-row">
          <h2>Patient</h2>
          <select
            aria-label="Patient model"
            value={profile}
            onChange={(e) => setProfile(e.target.value as typeof profile)}
          >
            <option value="Girl">Female</option>
            <option value="Boy">Male</option>
          </select>
        </div>
        <Choice
          label="Entry orientation"
          values={['Head first', 'Feet first']}
          value={feet ? 'Feet first' : 'Head first'}
          choose={(v) => change({ feet: v === 'Feet first' })}
        />
        <Choice
          label="Arm position"
          values={['Arms down', 'Arms overhead']}
          value={arms ? 'Arms overhead' : 'Arms down'}
          choose={(v) => change({ arms: v === 'Arms overhead' })}
        />
      </div>
      <div className="ct-block">
        <div className="ct-row">
          <h2>Positioning lasers</h2>
          <Toggle label="Positioning lasers" on={laser} change={() => setLaser(!laser)} />
        </div>
        <div className={'ct-alignment' + (alignedEnough ? ' aligned' : '')}>
          <Target size={20} />
          <div>
            <strong>{protocol.landmark}</strong>
            <span>{Math.abs(offset(setup))} mm from laser</span>
          </div>
          <button className="ct-mini" onClick={align} disabled={centered}>
            Align
          </button>
        </div>
        <Slider
          name="Table travel"
          min={0}
          max={Math.max(1950, setup.travel)}
          step={1}
          value={setup.travel}
          onChange={(travel) => change({ travel })}
        />
        <Slider
          name="Height offset"
          min={-35}
          max={35}
          value={setup.height}
          onChange={(height) => change({ height })}
        />
        <Slider
          name="Lateral offset"
          min={-35}
          max={35}
          value={setup.x}
          onChange={(x) => change({ x })}
        />
        <button className="ct-link" onClick={() => returnTo(true)}>
          <RotateCcw size={15} />
          Park table
        </button>
      </div>
    </>
  )
  const plan = (
    <div className="ct-block">
      <div className="ct-row">
        <h2>{protocol.name} · AP scout</h2>
        <span className="ct-small">{feet ? 'FFS' : 'HFS'}</span>
      </div>
      <p>
        Adjust the limits around the laser reference. The highlighted band shows the planned
        coverage.
      </p>
      <Slider
        name="Superior limit"
        min={range.lower + 20}
        max={limit}
        step={5}
        value={range.upper}
        onChange={(upper) => setRange({ ...range, upper })}
      />
      <Slider
        name="Inferior limit"
        min={-limit}
        max={range.upper - 20}
        step={5}
        value={range.lower}
        onChange={(lower) => setRange({ ...range, lower })}
      />
      <h2>Slice interval</h2>
      <Choice
        label="Slice interval"
        values={['1 mm', '2 mm', '3 mm', '5 mm']}
        value={range.step + ' mm'}
        choose={(v) => setRange({ ...range, step: parseInt(v) })}
      />
      <div className="ct-readout">
        <div>
          Coverage<strong>{range.upper - range.lower} mm</strong>
        </div>
        <div>
          Axial images<strong>{total + 1}</strong>
        </div>
      </div>
      <button className="ct-link" onClick={() => setRange(defaultRange(region))}>
        <RotateCcw size={15} />
        Default range
      </button>
    </div>
  )
  const results = (
    <div className="ct-block">
      <div className="ct-row">
        <h2>{protocol.name} · Axial</h2>
        <span className="ct-small">{range.step} mm interval</span>
      </div>
      <Slider
        name="Slice"
        min={1}
        max={total + 1}
        value={index + 1}
        unit={' / ' + (total + 1)}
        onChange={(v) => setIndex(v - 1)}
      />
      <div className="ct-choices">
        <button disabled={index === 0} onClick={() => setIndex(index - 1)}>
          <ChevronLeft size={16} />
          Previous
        </button>
        <button disabled={index === total} onClick={() => setIndex(index + 1)}>
          Next
          <ChevronRight size={16} />
        </button>
      </div>
      <h2>Display window</h2>
      <Choice
        label="Display window"
        values={['Standard', 'Bone', 'Lung'] as const}
        value={mode}
        choose={setMode}
      />
      <p>
        Scroll over the axial image to move through the series. The scout line shows the current
        level.
      </p>
      <p>These simplified mesh sections omit anatomy and are for positioning practice only.</p>
    </div>
  )
  const action = busy ? (
    <button className="ct-danger" onClick={stop}>
      <Square size={15} fill="currentColor" />
      Stop motion
    </button>
  ) : review ? (
    <button
      className="ct-primary"
      onClick={() => {
        setPhaseDefaults()
        returnTo(true)
      }}
    >
      New scan · Park table
      <ArrowRight size={17} />
    </button>
  ) : planning ? (
    <button
      className="ct-primary"
      onClick={() => begin('scan', scanZ(setup, range.upper), scanZ(setup, range.lower))}
    >
      <ScanLine size={19} />
      Run simulated scan
    </button>
  ) : !alignedEnough ? (
    <button className="ct-primary" onClick={align}>
      <Crosshair size={18} />
      Align {protocol.name.toLowerCase()} to laser
    </button>
  ) : error ? (
    <button className="ct-primary" onClick={() => setRetry((v) => v + 1)}>
      Reload anatomy
    </button>
  ) : (
    <button
      className="ct-primary"
      disabled={!ready}
      onClick={() =>
        begin('scout', scanZ(setup, protocol.field / 2), scanZ(setup, -protocol.field / 2))
      }
    >
      <ScanLine size={19} />
      {ready ? 'Acquire AP scout' : 'Loading anatomy…'}
    </button>
  )

  return (
    <div
      className={
        'app ct-app' +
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
          <span className="subtitle">Computed Tomography Simulator</span>
        </div>
        <nav className="flex items-center">
          <button
            className="guide-button"
            onClick={() => setModal('Room guide')}
            aria-label="CT room guide"
          >
            <BookOpen size={18} />
            <span>Room guide</span>
          </button>
          <span className="rule" />
          <button className="icon" aria-label="Settings" onClick={() => setModal('Settings')}>
            <Settings2 />
          </button>
        </nav>
      </header>
      <div className="workspace">
        <main className={'viewport' + (pan ? ' pan' : '')} aria-label="Interactive CT room">
          <Boundary
            fallback={
              <PositionDiagram
                setup={setup}
                profile={profile}
                z={z}
                active={acquiring}
                laser={laser && ['position', 'aligning'].includes(stage)}
              />
            }
          >
            <Scene
              setup={setup}
              z={z}
              profile={profile}
              laser={laser && ['position', 'aligning'].includes(stage)}
              active={acquiring}
              progress={progress}
              phase={phaseNames[stage]}
              request={request}
              pan={pan}
              inspect={inspect}
              stop={stop}
            />
          </Boundary>
          <div className="shade" />
          {inViewer && (
            <Workstation
              setup={setup}
              range={range}
              parts={assets.parts}
              index={index}
              mode={mode}
              seek={setIndex}
              review={review}
            />
          )}
          <div className="viewport-top">
            <div className="flex gap-2 room-views">
              <RoomSwitch />
              {!inViewer && (
                <div className="relative">
                  <button
                    className="glass picker"
                    aria-label="Choose CT view"
                    aria-expanded={menu}
                    onClick={() => setMenu(!menu)}
                  >
                    <span className="view-name">{request.view}</span>
                    <ChevronDown size={15} />
                  </button>
                  {menu && (
                    <>
                      <button
                        className="menu-dismiss"
                        aria-label="Dismiss view menu"
                        onClick={() => setMenu(false)}
                      />
                      <div className="dropdown glass">
                        {views.map((v) => (
                          <button
                            key={v}
                            aria-pressed={request.view === v}
                            onClick={() => inspect(v)}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-2">
              {(planning || review) && (
                <button
                  className="glass picker ct-view-toggle"
                  aria-label={inViewer ? 'Show CT room' : 'Show images'}
                  onClick={() => {
                    setShowImages(!inViewer)
                    setMenu(false)
                  }}
                >
                  {inViewer ? <Box size={18} /> : <Images size={18} />}
                  <span>{inViewer ? '3D room' : 'Images'}</span>
                </button>
              )}
              {!expanded && !busy && (
                <button
                  className="icon glass small-only"
                  aria-label="CT controls"
                  onClick={() => setPanel(true)}
                >
                  <SlidersHorizontal />
                </button>
              )}
              <button
                className="icon glass"
                aria-label={expanded ? 'Show panels' : 'Expand viewport'}
                onClick={() => {
                  setPanel(false)
                  setExpanded(!expanded)
                }}
              >
                {expanded ? <Minimize /> : <Maximize />}
              </button>
            </div>
          </div>
          {!inViewer && (
            <div className="viewport-bottom">
              {busy && (
                <div className="glass ct-progress">
                  <div>
                    <span>
                      {phaseNames[stage]} · {Math.round(progress * 100)}%
                    </span>
                    <progress value={progress} max={1} />
                  </div>
                  <button aria-label="Stop motion now" onClick={stop}>
                    <Square size={14} fill="currentColor" /> Stop
                  </button>
                </div>
              )}
              <div className="toolbar glass">
                <button
                  className="icon"
                  aria-label="Orbit"
                  title="Orbit"
                  aria-pressed={!pan}
                  onClick={() => setPan(false)}
                >
                  <Orbit />
                </button>
                <button
                  className="icon"
                  aria-label="Pan"
                  title="Pan"
                  aria-pressed={pan}
                  onClick={() => setPan(true)}
                >
                  <Hand />
                </button>
                <span className="rule" />
                <button
                  className="icon"
                  aria-label="Zoom out"
                  title="Zoom out"
                  onClick={() => requestCamera({ ...request, zoom: -1 })}
                >
                  <Minus />
                </button>
                <button
                  className="icon"
                  aria-label="Zoom in"
                  title="Zoom in"
                  onClick={() => requestCamera({ ...request, zoom: 1 })}
                >
                  <Plus />
                </button>
                <button
                  className="icon"
                  aria-label="Reset CT camera"
                  title="Reset camera"
                  onClick={resetView}
                >
                  <RotateCcw />
                </button>
                <span className="rule" />
                <button
                  className="icon"
                  title="Gantry close-up"
                  aria-label="Gantry close-up"
                  onClick={() => inspect('Gantry')}
                >
                  <ScanLine />
                </button>
              </div>
            </div>
          )}
        </main>
        {panel && !expanded && (
          <button
            className="backdrop small-only"
            aria-label="Dismiss CT controls"
            onClick={() => setPanel(false)}
          />
        )}
        <aside className="controls ct-console" aria-label="CT scanner console">
          <div className="ct-title ct-row">
            <h1>
              <ScanLine size={20} />
              CT console
            </h1>
            <button className="reset" disabled={busy} onClick={reset}>
              <RotateCcw size={15} />
              Reset
            </button>
            <button
              aria-label="Close controls"
              className="icon small-only"
              onClick={() => setPanel(false)}
            >
              <X />
            </button>
          </div>
          <div className="ct-steps">
            {steps.map((v, i) => (
              <span key={v} aria-current={activeStep === i ? 'step' : undefined}>
                <b>{i + 1}</b>
                {v}
              </span>
            ))}
          </div>
          <div className="scroller" ref={scroller}>
            {busy ? (
              <div className="ct-block">
                <h2>{phaseNames[stage]}</h2>
                <div className="ct-readout">
                  <div>
                    Table travel<strong>{Math.round(parkZ - z)} mm</strong>
                  </div>
                  <div>
                    Progress<strong>{Math.round(progress * 100)}%</strong>
                  </div>
                </div>
                <progress max={1} value={progress} />
                <p>
                  {protocol.name} · {feet ? 'Feet first' : 'Head first'} · Supine
                </p>
              </div>
            ) : review ? (
              results
            ) : planning ? (
              plan
            ) : (
              devices
            )}
          </div>
          <div className="ct-actions">
            {planning && (
              <button className="ct-link" onClick={() => returnTo(false)}>
                <ArrowLeft size={15} />
                Reposition
              </button>
            )}
            {review && (
              <button
                className="ct-link"
                onClick={() => {
                  setStage('plan')
                  setShowImages(true)
                }}
              >
                <ArrowLeft size={15} />
                Edit range
              </button>
            )}
            {action}
          </div>
        </aside>
      </div>
      <footer className="flex items-center justify-between">
        <div className="flex items-center">
          <ShieldCheck size={16} />
          Simulation only
          <span className="notice">· No radiation or clinical data</span>
        </div>
        <div className="flex items-center">
          <Cpu size={16} />
          Low graphics
          <Toggle label="Low graphics" on={prefs.low} change={() => prefs.toggle('low')} />
        </div>
      </footer>
      {modal === 'Room guide' ? (
        <Guide close={() => setModal(null)} />
      ) : (
        modal && <Dialogs name={modal} open={setModal} close={() => setModal(null)} />
      )}
    </div>
  )
}
