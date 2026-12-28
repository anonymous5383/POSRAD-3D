import { ResultTools } from './Learn'
import { useLearn } from '../store/learn'
import { useEffect, useRef, useState, useMemo, type PointerEvent } from 'react'
import {
  ZoomIn,
  ZoomOut,
  FlipHorizontal,
  Contrast,
  RotateCcw,
  Hand,
  PenLine,
  Ruler,
  Triangle,
  Layers,
  Check,
  ChevronDown,
  ArrowLeft,
  Eye,
  LoaderCircle,
} from 'lucide-react'
import { useRoom } from '../store/room'
import { example, variant, type Attempt, type Exam, type Chart } from '../data/exams'
import { Sheet } from './Exam'
import { score } from '../utils/scoring'
import { geometry, objectGeometry, clamp, type XY } from '../utils/physics'
import { exposure, type Film } from '../utils/imaging/render'
import { landmarks, sourceLocal, project } from '../utils/imaging/model'
import { Toggle } from './Toggle'
import { RadiographReference } from './RadiographReference'
type Mark = { mode: string; points: XY[]; text: string }
const tools = [
  ['Pan', Hand],
  ['Distance', Ruler],
  ['Angle', Triangle],
  ['Note', PenLine],
] as const
function length(a: XY, b: XY) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}
export function measurement(mode: string, p: XY[], cm: number) {
  if (mode === 'Distance') return (length(p[0], p[1]) * cm * 10).toFixed(1) + ' mm'
  const [a, b, c] = p
  const d = length(a, b) * length(b, c)
  if (!d) return '—'
  // Dot product at the middle point gives the included planar angle.
  const cosine = ((a.x - b.x) * (c.x - b.x) + (a.y - b.y) * (c.y - b.y)) / d
  return ((Math.acos(clamp(cosine, -1, 1)) * 180) / Math.PI).toFixed(1) + '°'
}
export function makePixels(f: Film, wl: number, ww: number, invert: boolean, processed: boolean) {
  const out = new Uint8ClampedArray(f.pixels.length * 4)
  // Use a robust detector histogram for the initial display so regional
  // projections do not appear washed out or nearly black. Slider changes still
  // use the exact values supplied by the reviewer.
  let level = wl
  let width = ww
  if (wl === 0.5 && ww === 1) {
    const hist = new Uint32Array(256)
    let count = 0
    for (let i = 0; i < f.pixels.length; i++) if (f.mask[i]) {
      hist[Math.max(0, Math.min(255, Math.floor(f.pixels[i] * 255)))]++
      count++
    }
    const percentile = (q: number) => {
      let sum = 0
      const target = count * q
      for (let i = 0; i < hist.length; i++) {
        sum += hist[i]
        if (sum >= target) return i / 255
      }
      return 0.5
    }
    const low = percentile(0.03)
    const high = percentile(0.97)
    level = (low + high) / 2
    width = Math.max(0.22, high - low)
  }
  for (let i = 0; i < f.pixels.length; i++) {
    const v = (f.pixels[i] + (processed ? f.edge[i] * 0.48 : 0) - level) / width + 0.5
    out[4 * i] = out[4 * i + 1] = out[4 * i + 2] = f.mask[i] ? (invert ? 1 - v : v) * 255 : 0
    out[4 * i + 3] = 255
  }
  return out
}
function Viewer({ e, a, f, quiz }: { quiz?: number; e: Exam; a: Attempt; f: Film }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [ww, width] = useState(1),
    [wl, level] = useState(0.5),
    [invert, inversion] = useState(false),
    [flip, mirror] = useState(false),
    [process, post] = useState(true)
  const [zoom, mag] = useState(1),
    [x, panX] = useState(0),
    [y, panY] = useState(0),
    [mode, tool] = useState('Pan'),
    [pins, show] = useState(false)
  const [marks, put] = useState<Mark[]>([]),
    [points, add] = useState<XY[]>([]),
    [text, label] = useState('')
  const drag = useRef<XY | null>(null),
    g = useMemo(() => geometry(a.setup), [a])
  const flipped = f.flip !== flip
  const magnification = objectGeometry(g.sid, e.depth + a.lift, a.setup.focalSpot, 0).magnification
  const px = (v: number) => f.w / 2 + ((flipped ? -1 : 1) * v) / f.cm
  const py = (v: number) => f.h / 2 - v / f.cm
  function reset() {
    width(1)
    level(0.5)
    inversion(false)
    mirror(false)
    post(true)
    mag(1)
    panX(0)
    panY(0)
    add([])
    tool('Pan')
  }
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    const pixels = makePixels(f, wl, ww, invert, process)
    // Display PA chest as if facing the patient. Flip the scene and marker coordinates together.
    const im = ctx.createImageData(f.w, f.h)
    for (let y = 0; y < f.h; y++)
      for (let x = 0; x < f.w; x++) {
        const i = y * f.w + x,
          j = y * f.w + (flipped ? f.w - 1 - x : x)
        im.data[4 * i] = im.data[4 * i + 1] = im.data[4 * i + 2] = pixels[4 * j]
        im.data[4 * i + 3] = 255
      }
    ctx.putImageData(im, 0, 0)
    const m = a.setup.marker
    if (m) {
      const tmp = document.createElement('canvas')
      tmp.width = f.w
      tmp.height = f.h
      const c = tmp.getContext('2d')!
      c.fillStyle = invert ? '#fff' : '#060606'
      c.fillRect(px(m.x) - 1 / f.cm, py(m.y) - 1.5 / f.cm, 2 / f.cm, 3 / f.cm)
      c.fillStyle = invert ? 'black' : 'white'
      c.font = 'bold ' + 2.05 / f.cm + 'px sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(m.side, px(m.x), py(m.y) + 0.08 / f.cm)
      const stamp = c.getImageData(0, 0, f.w, f.h)
      for (let i = 0; i < f.mask.length; i++) {
        const col = i % f.w
        if (!f.mask[flipped ? i + f.w - 1 - 2 * col : i]) stamp.data[4 * i + 3] = 0
      }
      c.putImageData(stamp, 0, 0)
      ctx.drawImage(tmp, 0, 0)
    }
  }, [ww, wl, invert, flipped, process, f, a])
  function down(ev: PointerEvent<HTMLDivElement>) {
    if (mode === 'Pan') {
      drag.current = { x: ev.clientX - x, y: ev.clientY - y }
      ev.currentTarget.setPointerCapture(ev.pointerId)
      return
    }
    const b = canvas.current!.getBoundingClientRect()
    const pt = {
      x: ((ev.clientX - b.left) * f.w) / b.width,
      y: ((ev.clientY - b.top) * f.h) / b.height,
    }
    if (pt.x < 0 || pt.y < 0 || pt.x > f.w || pt.y > f.h) return
    const list = [...points, pt],
      n = mode === 'Angle' ? 3 : mode === 'Distance' ? 2 : 1
    if (list.length === n) {
      put([
        ...marks,
        {
          mode,
          points: list,
          text: mode === 'Note' ? text.trim() || 'Note' : measurement(mode, list, f.cm),
        },
      ])
      add([])
    } else add(list)
  }
  const nodes = landmarks(e, a).map(({ label, p }) => ({ label, ...project(sourceLocal(g), p) }))
  return (
    <div className="film">
      {a.moving && <div className="motion-warning" role="alert">Motion detected · edge blur applied to this exposure</div>}
      <div className="film-tools">
        {tools.map(([name, Icon]) => (
          <button
            key={name}
            title={name}
            aria-label={name + ' tool'}
            aria-pressed={mode === name}
            onClick={() => {
              tool(name)
              add([])
            }}
          >
            <Icon />
          </button>
        ))}
        <span />
        <button onClick={() => mag(Math.max(0.5, zoom / 1.25))} aria-label="Zoom image out">
          <ZoomOut />
        </button>
        <b>{Math.round(zoom * 100)}%</b>
        <button onClick={() => mag(Math.min(5, zoom * 1.25))} aria-label="Zoom image in">
          <ZoomIn />
        </button>
        <span />
        <button
          aria-label="Invert image"
          title="Invert"
          aria-pressed={invert}
          onClick={() => inversion(!invert)}
        >
          <Contrast />
        </button>
        <button
          aria-label="Flip image"
          title="Flip horizontally"
          aria-pressed={flip}
          onClick={() => {
            mirror(!flip)
            add([])
            put(marks.map((m) => ({ ...m, points: m.points.map((t) => ({ ...t, x: f.w - t.x })) })))
          }}
        >
          <FlipHorizontal />
        </button>
        <button
          disabled={quiz !== undefined}
          hidden={e.id==="free-room"}
          title="Anatomy overlay"
          aria-label="Anatomy overlay"
          aria-pressed={pins}
          onClick={() => show(!pins)}
        >
          <Layers />
        </button>
        <button
          aria-label="Reset image"
          title="Reset image"
          onClick={() => {
            reset()
            put([])
          }}
        >
          <RotateCcw />
        </button>
      </div>
      <div
        className={'lightbox ' + (mode === 'Pan' ? 'drag' : '')}
        onPointerDown={down}
        onPointerMove={(ev) => {
          if (drag.current && ev.currentTarget.hasPointerCapture(ev.pointerId)) {
            panX(ev.clientX - drag.current.x)
            panY(ev.clientY - drag.current.y)
          }
        }}
        onLostPointerCapture={() => (drag.current = null)}
        onWheel={(ev) => mag(clamp(zoom * Math.exp(-ev.deltaY * 0.0015), 0.5, 5))}
      >
        <div
          className="film-area"
          style={{
            aspectRatio: f.w + '/' + f.h,
            width: 'min(100%, ' + (100 * f.w) / f.h + 'cqh)',
            transform: 'translate(' + x + 'px,' + y + 'px) scale(' + zoom + ')',
          }}
        >
          <canvas aria-label={e.name + ' synthetic radiograph'} width={f.w} height={f.h} ref={canvas} />
          <svg viewBox={'0 0 ' + f.w + ' ' + f.h}>
            {(pins || quiz !== undefined) &&
              nodes
                .filter((_, i) => quiz === undefined || i === quiz)
                .map((n) => (
                  <g
                    key={quiz !== undefined ? '?' : n.label}
                    transform={'translate(' + px(n.x) + ' ' + py(n.y) + ')'}
                  >
                    <circle r="4" fill="#58ffe1" />
                    <text
                      x={px(n.x) > f.w * 0.65 ? -10 : 10}
                      y="-7"
                      textAnchor={px(n.x) > f.w * 0.65 ? 'end' : 'start'}
                    >
                      {n.label}
                    </text>
                  </g>
                ))}
            {[...marks, { points, text: '', mode }].map((m, i) => (
              <g key={i}>
                <polyline
                  fill="none"
                  points={m.points.map((p) => p.x + ',' + p.y).join(' ')}
                  stroke="#ffc666"
                  strokeWidth="2"
                />
                {m.points.map((p, i) => (
                  <circle fill="#ffc666" key={i} cx={p.x} cy={p.y} r="4" />
                ))}
                {m.points.length > 0 && (
                  <text x={Math.min(f.w - 94, m.points[0].x + 6)} y={Math.max(20, m.points[0].y - 7)}>
                    {m.text}
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>
        <div className="film-caption">
          {e.name} · Synthetic · M {magnification.toFixed(2)}× {flip ? '· FLIPPED' : ''}
        </div>
        <div className="film-scale">
          {g.w} × {g.h} cm · Detector plane · OID {(e.depth + a.lift).toFixed(1)} cm
        </div>
      </div>
      <div className="image-settings">
        {mode !== 'Pan' && (
          <div className="measurement">
            {mode === 'Note' ? (
              <input
                aria-label="Annotation text"
                maxLength={40}
                value={text}
                onChange={(ev) => label(ev.target.value)}
                placeholder="Type note, then tap image"
              />
            ) : mode === 'Angle' ? (
              'Tap endpoint, vertex and endpoint'
            ) : (
              'Tap two points · Detector distance'
            )}{' '}
            <button
              onClick={() => {
                add([])
                put(marks.slice(0, -1))
              }}
            >
              Undo
            </button>
          </div>
        )}
        <label>
          Width{' '}
          <input
            aria-label="Window width"
            type="range"
            min={0.1}
            max={2}
            step=".01"
            value={ww}
            onChange={(ev) => width(+ev.target.value)}
          />
        </label>
        <label>
          Level{' '}
          <input
            aria-label="Window level"
            type="range"
            min={0}
            max={1}
            step=".01"
            value={wl}
            onChange={(ev) => level(+ev.target.value)}
          />
        </label>
        <div>
          Process
          <Toggle label="Post-processing" on={process} change={() => post(!process)} />
        </div>
      </div>
    </div>
  )
}
export function Rendered({ a, e, c, quiz, parts }: { parts?:import("../utils/imaging/model").Part[]; quiz?: number; a: Attempt; e: Exam; c: Chart }) {
  const anatomy = useRoom((s) => s.anatomyOverrides)
  const [film, set] = useState<Film | null>(null),
    [error, fail] = useState(false)
  useEffect(() => {
    const worker = new Worker(new URL('../utils/imaging/film.worker.ts', import.meta.url), {
      type: 'module',
    })
    worker.onmessage = (ev) => (ev.data.error ? fail(true) : set(ev.data.f))
    worker.onerror = () => fail(true)
    worker.postMessage({ e, a, c, anatomy, parts, id: 1 })
    return () => worker.terminate()
  }, [a, c, e, anatomy,parts])
  return film ? (
    <Viewer quiz={quiz} f={film} a={a} e={e} />
  ) : (
    <div className="film-wait" role="status">
      {error ? (
        'Could not render the patient. Check the connection and reopen the exposure.'
      ) : (
        <>
          <LoaderCircle size={22} />
          Calculating projection…
        </>
      )}
    </div>
  )
}
export function Review() {
  const { study, display, update } = useRoom()
  const { e, chart: c, review } = study!
  const [showPose,setShowPose]=useState(true)
  const [ref, choose] = useState(-1)
  const a = useMemo(() => (ref < 0 ? review! : variant(e, c, ref)), [e, c, ref, review])
  const { rows, total } = score(e, a, c)
  const g = geometry(a.setup)
  const mode = useLearn((s) => s.mode)
  const close = () => {
    if (mode === 'OSCE') useRoom.getState().start(null)
    else display({ review: null, capture:undefined })
  }
  const trouble = rows.filter((r) => r.points < r.max)
  const [expanded, expand] = useState(false)
  const [repeat, replay] = useState(0)
  return (
    <Sheet title={e.name + ' · Image review'} kind="review-sheet" close={close}>
      <div className="review-layout">
        {showPose && ref < 0 && study!.capture?.length ?
          <Rendered parts={study!.capture} a={a} e={e} c={c} /> : <RadiographReference
          e={e}
          warning={trouble.length ? 'Positioning or exposure needs review.' : undefined}
          fallback={<Rendered parts={showPose && ref < 0 ? study!.capture : undefined} key={String(showPose) + ref + '-' + repeat} a={a} e={e} c={c} />}
        />}
        <aside className="feedback">
          <ResultTools />
          {ref<0&&study!.capture&&<><label><input type="checkbox" checked={showPose} onChange={e=>setShowPose(e.target.checked)}/> Show pose captured at exposure</label>
          <p className="subtext">{showPose?'Simulated attenuation through the captured 3D patient. Uncheck to see the regional image.':'Regional exam image.'} Scores use the existing positioning rubric.</p></>}
          <label>
            View
            <select aria-label="Review image" value={ref} onChange={(ev) => choose(+ev.target.value)}>
              <option value="-1">Your exposure</option>
              {e.examples.map((name, i) => (
                <option value={i} key={name}>
                  {name} example
                </option>
              ))}
            </select>
          </label>
          {ref > 0 && (
            <p>
              {
                [
                  '',
                  e.errors[0],
                  'The restricted, displaced field excludes anatomy. Recheck the four borders.',
                  'Movement during a long exposure blurs edges. Stabilise the part.',
                ][ref]
              }
            </p>
          )}
          <div className="score-title">
            <div>
              <small>
                {ref < 0 ? (mode === 'OSCE' ? 'OSCE score' : 'Practice score') : 'Example score'}
              </small>
              <strong>
                {total}
                <span>/100</span>
              </strong>
            </div>
            <div>
              <b>
                {e.positioningOnly
                  ? 'Positioning practice'
                  : `${a.kv} kVp · ${Number(exposure(e, a, c).mas.toFixed(1))} mAs`}
              </b>
              <span>{g.sid.toFixed(1)} cm SID</span>
              <span>{a.setup.receptor}</span>
              <span>{c.source}</span>
            </div>
          </div>
          <p className="index-note">
            {e.positioningOnly
              ? 'Exposure scoring is pending a validated local chart.'
              : g.closed || !g.hits
                ? 'Check the field and central ray.'
                : a.setup.receptor === 'DR panel'
                  ? 'Simulated EI ' +
                    exposure(e, a, c).ei.toFixed(0) +
                    ' · DI ' +
                    exposure(e, a, c).di.toFixed(1) +
                    ' · EI target 100'
                  : 'Relative signal ' + exposure(e, a, c).ratio.toFixed(2) + '×'}
          </p>
          <button className="breakdown" aria-expanded={expanded} onClick={() => expand(!expanded)}>
            {expanded
              ? 'All criteria'
              : trouble.length
                ? trouble.length + ' areas to review'
                : 'See scoring breakdown'}
            <ChevronDown size={16} />
          </button>
          {!trouble.length && !expanded && (
            <p>All practice targets met. Compare the image with the criteria below.</p>
          )}
          {(expanded ? rows : trouble).map((r) => (
            <div className="criterion" key={r.name}>
              <div>
                {r.points === r.max && <Check size={14} />}
                {r.name}
                <b>
                  {r.points}/{r.max}
                </b>
              </div>
              {r.points < r.max && <p>{r.note}</p>}
            </div>
          ))}
          <h3>Check the image</h3>
          <ul>
            {e.criteria.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p>
            ALARA · Justify any repeat and keep the field as small as the required anatomy allows.
            Synthetic images and practice scores cannot assess clinical competence.
          </p>
          <button
            className="action"
            onClick={() => {
              choose(-1)
              replay(repeat + 1)
            }}
          >
            <RotateCcw size={15} />
            Replay exposure
          </button>
          {mode !== 'OSCE' && (
            <>
              <button
                className="action"
                onClick={() => {
                  display({ ghost: true, review: null })
                }}
              >
                <Eye size={16} />
                Show reference overlay
              </button>
              <button
                className="action"
                onClick={() => {
                  const goal = example(e, c)
                  update({ ...goal, checked: review!.checked })
                  close()
                }}
              >
                Load reference setup
              </button>
            </>
          )}
          <button className="solid" onClick={close}>
            <ArrowLeft size={16} />
            {mode === 'OSCE' ? 'End station' : 'Back to setup'}
          </button>
        </aside>
      </div>
    </Sheet>
  )
}
