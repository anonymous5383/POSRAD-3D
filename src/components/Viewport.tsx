import { DebugOverlay } from './Equipment'
import { Component, Suspense, lazy, useState, type ReactNode } from 'react'
import {
  Crosshair,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Hand,
  Maximize,
  Minimize,
  Minus,
  Mouse,
  Orbit,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
  Scan,
  Move3d,
  PictureInPicture2,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { equipment, views } from '../data/room'
import { useRoom } from '../store/room'
import { moveCamera } from '../store/camera'
import { RoomFallback } from './RoomFallback'
import { RoomSwitch } from './RoomSwitch'

const Room = lazy(() => import('../scenes/Room'))
class WebGLBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return <RoomFallback />
  }
}
function SceneLabels() {
  const labels = useRoom((s) => s.labels)
  const focus = useRoom((s) => s.focus)
  const select = useRoom((s) => s.select)
  return (
    labels &&
    !focus &&
    equipment.slice(0, 3).map(({ id, name, offset: [dx, dy] }) => (
      <button
        key={id}
        id={'tag-' + id}
        className="tag"
        aria-label={'Inspect ' + name}
        onClick={() => select('Free orbit', id)}
      >
        <svg
          width="1"
          height="1"
          className="leader"
          style={{ left: dx < 0 ? '100%' : '0' }}
          aria-hidden="true"
        >
          <path
            d={'M 0 0 L ' + -dx * 0.39 + ' 0 ' + -dx + ' ' + -dy}
            stroke="#dcfffb"
            fill="none"
            strokeWidth="1.4"
          />
          <circle cx={-dx} cy={-dy} r="9" fill="#0ba69a66" stroke="#a2fff5" strokeWidth="1" />
          <circle cx={-dx} cy={-dy} r="4.5" fill="#5af5dc" stroke="#244d56" strokeWidth="1.25" />
        </svg>
        {name}
      </button>
    ))
  )
}
function Orientation() {
  return (
    <svg className="orientation" width="88" height="88" viewBox="-44 -44 88 88" aria-hidden="true">
      {['#ff8c83', '#7eefc1', '#81bbff'].map((color, i) => (
        <path key={color} id={'line-' + i} stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      ))}
      <circle r="3.3" fill="white" />
      {['X', 'Y', 'Z'].map((letter, i) => (
        <g key={letter} id={'axis-' + i}>
          <circle r="9.3" fill={['#ff9188', '#7defbf', '#80b9ff'][i]} />
          <text fontSize="10" fontWeight="700" fill="#102433" y="3.5" textAnchor="middle">
            {letter}
          </text>
        </g>
      ))}
    </svg>
  )
}
export default function Viewport({
  expanded,
  expand,
  panel,
}: {
  expanded: boolean
  expand: () => void
  panel: () => void
}) {
  const pip = useRoom((s) => s.pip)
  const toggle = useRoom((s) => s.toggle)
  const [menu, setMenu] = useState(false)
  const [ready, setReady] = useState(false)
  const view = useRoom((s) => s.view)
  const tool = useRoom((s) => s.tool)
  const focus = useRoom((s) => s.focus)
  const examRegion = useRoom((s) => s.patient && s.study?.e.region)
  const framed = useRoom((s) => s.framed)
  const { setTool, select, frame } = useRoom.getState()
  const index = equipment.findIndex((item) => item.id === focus)
  const item = equipment[index]
  function step(n: number) {
    select('Free orbit', equipment[(index + n + equipment.length) % equipment.length].id)
  }
  const buttons = [
    ['Orbit', Orbit, 'Orbit (O)'],
    ['Pan', Hand, 'Pan (P)'],
  ] as const
  return (
    <main aria-label="Interactive X-ray room" className={'viewport ' + tool.toLowerCase()}>
      <WebGLBoundary>
        <Suspense fallback={null}>
          <Room ready={() => setReady(true)} />
        </Suspense>
        {!ready && (
          <div className="loading">
            <img src="/mark.svg" alt="" />
            Loading room…
          </div>
        )}
      </WebGLBoundary>
      <div className="shade" />
      {ready && <SceneLabels />}
      <div className="viewport-top">
        <div className="flex gap-2 room-views">
          <RoomSwitch />
          <div className="relative">
            <button
              className="glass picker"
              onClick={() => setMenu(!menu)}
              aria-expanded={menu}
              title="Choose view"
            >
              <span className="view-name" aria-live="polite">
                {item ? 'Inspection' : framed ? 'Patient' : view}
              </span>
              <ChevronDown size={15} />
            </button>
            {menu && (
              <>
                <button
                  aria-label="Dismiss view menu"
                  className="menu-dismiss"
                  onClick={() => setMenu(false)}
                  tabIndex={-1}
                />
                <div
                  className="dropdown glass"
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setMenu(false)
                  }}
                >
                  {views.map((v, i) => (
                    <button
                      key={v}
                      aria-pressed={!focus && v === view}
                      onClick={() => {
                        select(v)
                        setMenu(false)
                      }}
                    >
                      {v}
                      <kbd>{i}</kbd>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {!item && (
            <button
              className="glass eye-button"
              title="Toggle tube’s eye view (T)"
              aria-label="Tube eye view"
              aria-pressed={pip}
              onClick={() => toggle('pip')}
            >
              <PictureInPicture2 size={18} />
              <span>Tube view</span>
            </button>
          )}
          {!expanded && (
            <button className="icon glass small-only" aria-label="Open scene controls" title="Open controls" onClick={panel}>
              <SlidersHorizontal />
            </button>
          )}
          <button
            className="icon glass"
            aria-label={expanded ? 'Show panels' : 'Expand viewport'}
            title={expanded ? 'Show panels (F)' : 'Expand viewport (F)'}
            onClick={expand}
          >
            {expanded ? <Minimize /> : <Maximize />}
          </button>
        </div>
      </div>
      {pip && !item && (
        <div className="eye-box">
          <div id="tube-inset" />
          <div>
            <span>Tube’s eye view</span>
            <button className="icon" aria-label="Close tube view" onClick={() => toggle('pip')}>
              <X />
            </button>
          </div>
        </div>
      )}
      <DebugOverlay />
      <AnimatePresence>
        {item && (
          <motion.div
            className="inspect glass"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            key="inspection"
            aria-live="polite"
          >
            <div className="flex items-center gap-3">
              <h2 className="grow">{item.name}</h2>
              <span className="count">
                {index + 1} / {equipment.length}
              </span>
              <button className="icon" aria-label="Previous equipment" onClick={() => step(-1)}>
                <ChevronLeft />
              </button>
              <button className="icon" aria-label="Next equipment" onClick={() => step(1)}>
                <ChevronRight />
              </button>
              <button
                className="icon"
                aria-label="Close inspection"
                onClick={() => select('Free orbit')}
              >
                <X />
              </button>
            </div>
            <p>{item.text}</p>
          </motion.div>
        )}
      </AnimatePresence>
      {ready && <Orientation />}
      <div className="viewport-bottom">
        <div className="toolbar glass" role="group" aria-label="Camera tools">
          {buttons.map(([action, Icon, title]) => (
            <button
              key={action}
              className="icon"
              title={title}
              aria-label={action}
              aria-pressed={tool === action}
              onClick={() => setTool(action)}
            >
              <Icon />
            </button>
          ))}
          <span className="rule" />
          <button
            className="icon"
            aria-label="Zoom out"
            title="Zoom out (−)"
            onClick={() => moveCamera('-')}
          >
            <Minus />
          </button>
          <button
            className="icon"
            aria-label="Zoom in"
            title="Zoom in (+)"
            onClick={() => moveCamera('+')}
          >
            <Plus />
          </button>
          <span className="rule" />
          {examRegion && (
            <button
              className="icon"
              aria-label="Focus exam region"
              title={'Focus exam region · ' + examRegion}
              onClick={() => moveCamera('region')}
            >
              <Crosshair />
            </button>
          )}
          <button className="icon" aria-label="Frame patient" title="Frame patient" onClick={frame}>
            <Scan />
          </button>
          <button
            className="icon"
            aria-label="Reset camera"
            title="Reset camera (0)"
            onClick={() => select('Free orbit')}
          >
            <RotateCcw />
          </button>
        </div>
        <div className="hints">
          <Mouse size={15} />
          <span>Drag to {tool.toLowerCase()}</span>
          <i />
          Right-drag to pan
          <i />
          Scroll to zoom
        </div>
        <div className="touch-hints">
          <Move3d size={15} />
          Drag to {tool.toLowerCase()}
          <i />
          Pinch to zoom
        </div>
      </div>
    </main>
  )
}
