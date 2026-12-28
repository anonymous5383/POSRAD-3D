import { erectLeg } from '../data/exams'
import { PositioningCard } from './PositioningCard'
import { Coach } from './Learn'
import { useLearn, learn, noHints, finish } from '../store/learn'
import { useRef, useState, useEffect, type ReactNode } from 'react'
import {
  X,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ScanLine,
  SlidersHorizontal,
  Scan,
  Focus,
  ClipboardList,
  Settings2,
  CircleDot,
  RotateCcw,
  Crosshair,
  Layers,
  Move3D,
  Zap,
} from 'lucide-react'
import { useRoom } from '../store/room'
import { Range, Options, PatientDistance } from './Equipment'
import { Toggle } from './Toggle'
import {
  exams,
  example,
  beamText,
  tabletop,
  checkItems,
  originalChart,
  keys,
  bandLabels,
  validBands,
  type Bands,
  type Exam,
  type Chart,
} from '../data/exams'
import unit from '../data/teaching-unit.json'
import { alignment, landmarks, project, sourceLocal } from '../utils/imaging/model'
import { exposure } from '../utils/imaging/render'
import { loadParts, type Part } from '../utils/imaging/model'

const clinicalWorkflowSteps = [
  ['request', 'Receive and confirm the examination request'],
  ['identity', 'Confirm patient identity using three identifiers'],
  ['history', 'Check clinical history, pregnancy status and precautions'],
  ['explain', 'Explain the procedure and answer questions'],
  ['position', 'Prepare and position the patient'],
  ['factors', 'Select exposure factors and receptor'],
  ['collimate', 'Collimate and place the anatomical marker'],
  ['breath', 'Give breathing or stillness instructions'],
  ['expose', 'Prepare the room and expose'],
  ['review', 'Review the radiograph for coverage and quality'],
  ['decision', 'Accept the image or reject and repeat safely'],
  ['document', 'Document the examination and complete the workflow'],
] as const

function AnatomyVisibility({ e }: { e: Exam }) {
  const [parts, setParts] = useState<Part[]>([])
  const overrides = useRoom((s) => s.anatomyOverrides)
  const setOverride = useRoom((s) => s.setAnatomyOverride)
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    let active = true
    loadParts(e.asset ?? e.region).then((items) => { if (active) setParts(items) }).catch(() => setParts([]))
    try {
      const stored = JSON.parse(localStorage.getItem('posirad-hounsfield-values') ?? '{}') as Record<string, number>
      for (const [label, density] of Object.entries(stored)) if (Number.isFinite(density)) setOverride(label, { density })
    } catch { /* Ignore a malformed local teaching value file. */ }
    return () => { active = false }
  }, [e.asset, e.region, setOverride])
  const unique = [...new Map(parts.map((part) => [part.label, part])).values()]
  const hu = (part: Part) => overrides[part.label]?.density ?? (part.kind === 'bone' ? 700 : part.kind === 'skin' ? -900 : part.kind === 'air' || part.kind === 'airway' || part.kind === 'gas' ? -1000 : -700)
  const save = () => {
    const values = Object.fromEntries(unique.map((part) => [part.label, hu(part)]))
    localStorage.setItem('posirad-hounsfield-values', JSON.stringify(values))
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1800)
  }
  return <details className="anatomy-layers">
    <summary>Model visibility and HU values</summary>
    <div className="anatomy-layer-head"><span>Structure</span><span>Visible</span><span>X-ray</span><span>HU</span></div>
    <div className="anatomy-layer-list">
      {unique.map((part) => {
        const setting = overrides[part.label]
        return <div className="anatomy-layer-row" key={part.label}>
          <span title={part.label}>{part.label}</span>
          <input aria-label={part.label + ' visible'} type="checkbox" checked={setting?.visible !== false} onChange={(ev) => setOverride(part.label, { visible: ev.target.checked })} />
          <input aria-label={part.label + ' visible in X-ray'} type="checkbox" checked={setting?.visibleXRay !== false} onChange={(ev) => setOverride(part.label, { visibleXRay: ev.target.checked })} />
          <input aria-label={part.label + ' Hounsfield value'} type="number" min="-1000" max="3000" step="50" value={hu(part)} onChange={(ev) => { const value = Number(ev.target.value); if (Number.isFinite(value)) setOverride(part.label, { density: Math.max(-1000, Math.min(3000, value)) }) }} />
        </div>
      })}
      {!unique.length && <p className="subtext">Loading anatomy structures…</p>}
    </div>
    <button className="small-action" onClick={save}>Save Hounsfield values</button>
    {saved && <span role="status" className="subtext">Saved for this browser.</span>}
  </details>
}

function anatomicalThumbnail(region: string) {
  const value = region.toLowerCase()
  if (value.includes('abdomen') || value.includes('gastro') || value.includes('bowel')) return 'abdomen'
  if (value.includes('ac joint')) return 'ac'
  if (value.includes('sc joint')) return 'sc'
  if (value.includes('acetabulum') || value.includes('paediatric hip')) return 'acetabulum'
  if (value === 'adult chest' || value === 'chest' || value === 'ribs' || value === 'sternum') return 'chest'
  if (value === 'ankle') return 'ankle'
  if (value === 'calcaneus') return 'calcaneus'
  if (value === 'elbow') return 'elbow'
  if (value === 'forearm') return 'forearm'
  if (value === 'femur') return 'femur'
  if (value === 'knee' || value === 'patella') return 'knee'
  if (value === 'fingers' || value === 'thumb') return 'fingers'
  if (value === 'hand' || value === 'wrist') return 'hand'
  if (value === 'foot' || value === 'toes') return 'foot'
  if (value === 'coccyx' || value.includes('sacrum')) return 'sacrum'
  if (value === 'clavicle') return 'clavicle'
  if (value === 'cervical spine' || value === 'cervicothoracic') return 'neck'
  if (value === 'thoracic' || value === 'scoliosis' || value === 'lumbar') return 'spine'
  if (value.includes('chest') || value.includes('thoracic') || value.includes('rib') || value.includes('sternum')) return 'chest'
  if (value.includes('head') || value.includes('skull') || value.includes('cervical')) return 'head'
  if (value.includes('neck')) return 'neck'
  if (value.includes('hand') || value.includes('finger') || value.includes('wrist')) return 'hand'
  if (value.includes('foot') || value.includes('toe') || value.includes('ankle') || value.includes('calcaneus')) return 'foot'
  if (value.includes('leg') || value.includes('knee') || value.includes('femur') || value.includes('tibia')) return 'leg'
  if (value.includes('pelvis') || value.includes('hip') || value.includes('sacrum') || value.includes('coccyx')) return 'pelvis'
  if (value.includes('arm') || value.includes('shoulder') || value.includes('elbow') || value.includes('humerus') || value.includes('clavicle')) return 'arm'
  if (value.includes('lumbar') || value.includes('spine')) return 'torso'
  return 'default'
}

export function Sheet({
  children,
  close,
  kind = 'study-sheet',
  title,
}: {
  children: ReactNode
  close: () => void
  kind?: string
  title: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={kind}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <section>
        <div className="sheet-top">
          <h2>{title}</h2>
          <button className="icon" onClick={close} aria-label="Close panel">
            <X size={20} />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  )
}
export function ExamMenu({ choose }: { choose: () => void }) {
  const [open, set] = useState(false)
  const [query, search] = useState(''),
    [region, filter] = useState('')
  const regionNames = [...new Set(exams.map((e) => e.region))].sort()
  const results = exams.filter(
    (e) =>
      (!region || e.region === region) &&
      query
        .toLowerCase()
        .trim()
        .split(/\s+/)
        .every((q) => (e.name + ' ' + e.alias + ' ' + e.region).toLowerCase().includes(q)),
  )
  const { study, start, procedure, toggleProcedureExam } = useRoom()
  const active = procedure.findIndex(item => item.id === study?.e.id)
  const next = procedure[active + 1]
  const select = (e: Exam | null) => {
    if (e && study?.e.id === e.id) { set(false); return }
    learn({ mode: null, finished: false, expired: false })
    start(e)
    choose()
    set(false)
  }
  return (
    <>
      <button
        className="exams-button"
        onClick={() => {
          set(true)
          search('')
          filter('')
        }}
        aria-label="Examinations"
      >
        <ScanLine size={18} />
        <span>Exams</span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <Sheet close={() => set(false)} title="Choose an examination" kind="study-sheet library">
          <div className="sheet-body">
            {study && <p>Current exam · <strong>{study.e.name}</strong></p>}
            <p>Open an exam to start it now, or use + Add to group views into one procedure. Switching exams resets the current positioning.</p>
            {procedure.length > 0 && <section className="procedure-list" aria-label="Current procedure">
              <div><strong>Procedure · {procedure.length}</strong>
                <button onClick={() => useRoom.setState({procedure: []})}>Clear list</button>
              </div>
              <ol>{procedure.map((item, index) => <li key={item.id}>
                <button aria-current={active === index ? 'step' : undefined} onClick={() => select(item)}>
                  {index+1}. {item.name}{active === index ? ' · Current' : ''}
                </button>
                <button aria-label={'Remove ' + item.name} onClick={() => toggleProcedureExam(item)}>Remove</button>
              </li>)}</ol>
              {next && <button className="action" onClick={() => select(next)}>
                {active < 0 ? 'Start' : 'Next'} · {next.name}
              </button>}
            </section>}
            <div className="exam-filters">
              <input
                type="search"
                placeholder="Search views or digits"
                aria-label="Search views"
                value={query}
                onChange={(ev) => search(ev.target.value)}
              />
              <select
                aria-label="Body region"
                value={region}
                onChange={(ev) => filter(ev.target.value)}
              >
                <option value="">Choose an anatomical region</option>
                {regionNames.map((r) => (
                  <option key={r} value={r}>
                    {r[0].toUpperCase() + r.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            {!region && !query && (
              <div className="region-groups" aria-label="Anatomical regions">
                {regionNames.map((r) => (
                  <button key={r} className="region-card" onClick={() => filter(r)}>
                    <img src={'/anatomy-thumbnails-real/' + anatomicalThumbnail(r) + '.png'} alt="" />
                    <span><strong>{r[0].toUpperCase() + r.slice(1)}</strong><small>{exams.filter((e) => e.region === r).length} procedures</small></span>
                    <ChevronRight size={18} />
                  </button>
                ))}
              </div>
            )}
            {(region || query) && <p aria-live="polite">{results.length + ' procedures in ' + (region || 'all regions')}</p>}
            {(region || query) && <div className="catalogue">
              {results.map((e) => (
                <div className="procedure-row" key={e.id}>
                <button onClick={() => select(e)}>
                  <img loading="lazy" src={'/anatomy-thumbnails-real/' + anatomicalThumbnail(e.region) + '.png'} alt={e.region + ' anatomy reference'} />
                  <span>
                    <strong>{e.name}</strong>
                    <small>
                      {e.posture} ·{' '}
                      {e.station === 'wall' ? 'Wall Bucky' : tabletop(e) ? 'Tabletop' : 'Table Bucky'}
                      {e.batch && ' · Stage ' + e.batch}
                      {e.specialist && <em> · Specialist</em>}
                      {e.synthetic && ' · Synthetic exposure'}
                    </small>
                  </span>
                  <ChevronRight size={18} />
                </button>
                <button className="procedure-add" aria-label={'Include ' + e.name + ' in procedure'}
                  aria-pressed={procedure.some(item => item.id === e.id)}
                  onClick={() => toggleProcedureExam(e)}>
                  {procedure.some(item => item.id === e.id) ? '✓ Added' : '+ Add'}
                </button>
                </div>
              ))}
            </div>}
            <p>
              Choose an anatomical region first, then select a procedure. Cards use real
              anatomy rendered from the supplied patient model. They are teaching references,
              not pediatric-specific or diagnostic images.
            </p>
            {study && (
              <button className="action" onClick={() => select(null)}>
                <RotateCcw size={16} />
                Return to free room
              </button>
            )}
          </div>
        </Sheet>
      )}
    </>
  )
}
function receptor(e: Exam) {
  const [w, h] = unit.sizes[e.size]
  return (
    w +
    ' × ' +
    h +
    ' cm · ' +
    ('landscape' in e && e.landscape ? 'Landscape' : 'Portrait') +
    ' · ' +
    (e.grid ? 'Grid' : 'No grid')
  )
}
function SacralComparison() {
  const [answer, choose] = useState('')
  return (
    <section aria-label="Sacrum and coccyx comparison">
      <h3>Compare the projections</h3>
      <p>Which view shows both L5–S1 and the coccygeal tip in profile?</p>
      <div className="batch-tabs">
        {['AP axial sacrum', 'Lateral coccyx', 'Combined lateral'].map((label) => (
          <button key={label} aria-pressed={answer === label} onClick={() => choose(label)}>
            {label}
          </button>
        ))}
      </div>
      <p role="status">
        {answer === 'Combined lateral'
          ? 'Correct. Trace the contour from L5–S1 to the tip, then check the paired pelvic margins for rotation.'
          : answer === 'Lateral coccyx'
            ? 'The focused lateral shows the tip but excludes L5–S1. Look for the wider lateral field.'
            : answer
              ? 'The AP axial view shows the sacrum frontally. Find the projection that shows the entire profile.'
              : 'Compare the upper and lower borders of the three lateral images.'}
      </p>
    </section>
  )
}
export function Reference({ e, chart, close }: { e: Exam; chart: Chart; close: () => void }) {
  const [alignmentAnswer, setAlignmentAnswer] = useState('')
  return (
    <Sheet
      title={e.name + ' reference'}
      close={close}
      kind={
        e.batch === '5H' || e.batch === '5J' || e.batch === '5K' || e.batch === '5L'
          ? 'study-sheet sacral-reference'
          : undefined
      }
    >
      <div className="sheet-body textbook">
        <span className="kicker">
          {e.alias} · {e.category}
        </span>
        <p className="advice">
          Provisional training example. Verify with a supervising radiographer and your local protocol
          before clinical use.
        </p>
        {e.precaution && <p className="review-caution">{e.precaution}</p>}
        {(e.sequence || e.comparison) && (
          <>
            <h3>{e.comparison ? 'Simulated comparison' : 'Series overview'}</h3>
            <div
              className={
                e.batch === '5H' || e.batch === '5J' || e.batch === '5K' || e.batch === '5L'
                  ? 'series-gallery sacral-series'
                  : 'series-gallery'
              }
            >
              {(e.sequence ?? [e.id, e.comparison!].sort()).map((id) => {
                const item = exams.find((x) => x.id === id)!
                return (
                  <figure
                    key={id}
                    aria-current={
                      (e.batch === '5H' || e.batch === '5J' || e.batch === '5K' || e.batch === '5L') &&
                      id === e.id
                        ? 'true'
                        : undefined
                    }
                  >
                    <img src={'/examples/' + id + '.webp'} alt={item.name + ' synthetic projection'} />
                    <figcaption>
                      {item.name}
                      {item.batch === '5H' && (
                        <div>
                          {item.direction} · {item.field.join(' × ')} cm
                        </div>
                      )}
                      {id !== e.id && (
                        <button
                          className="action"
                          onClick={() => {
                            close()
                            useRoom.getState().start(item)
                          }}
                        >
                          Open view
                        </button>
                      )}
                    </figcaption>
                  </figure>
                )
              })}
            </div>
          </>
        )}
        {e.batch === '5H' && <SacralComparison />}
        {e.id === 'infant-andren-von-rosen' && (
          <section aria-label="Femoral alignment review">
            <h3>Trace the projected alignment</h3>
            <p>Which structures provide the long axes to extend towards the iliac wings?</p>
            <div className="batch-tabs">
              {['Femoral shafts', 'Ossification centres'].map((answer) => (
                <button
                  key={answer}
                  aria-pressed={alignmentAnswer === answer}
                  onClick={() => setAlignmentAnswer(answer)}
                >
                  {answer}
                </button>
              ))}
            </div>
            <p role="status">
              {alignmentAnswer === 'Femoral shafts'
                ? 'Correct. Follow each shaft along its length, then compare the two sides for symmetry.'
                : alignmentAnswer
                  ? 'The centres are landmarks. Follow each shaft to establish its long axis.'
                  : 'Use the historical alignment exercise with the teaching image.'}
            </p>
          </section>
        )}
        <PositioningCard exam={e} chart={chart} />
        <h3>Indications and limits</h3>
        <p>
          {e.indications} {e.contraindications}
        </p>
        <h3>Preparation and positioning</h3>
        <p>{e.preparation}</p>
        <p>
          {e.position} {e.asset ? e.parameter + ' ' + e.part + '° on the simulator. ' : ''}
          {e.support}. {e.breath}.
        </p>
        <h3>Central ray and detector</h3>
        <p>
          {e.ray} · {beamText(e)} · {e.sid} cm SID
        </p>
        <p>
          {e.entry} Exit region — {e.exit}
        </p>
        <p>
          {receptor(e)}. {e.borders}
        </p>
        {e.positioningOnly ? (
          <p>{e.tech}</p>
        ) : (
          <>
            <h3>Exposure chart</h3>
            <p>
              {chart.source} · {chart.kv} kVp · {chart.mas} mAs
            </p>
            <p>Provisional source · {e.tech}</p>
            <p>
              The simulated field spans {e.field.join(' × ')} cm at the image plane. The field, grid
              ratio, time, focal spot, marker location and grading bands are simulator choices. Body
              size adjustments require a local chart.
            </p>
          </>
        )}
        <details className="bounds">
          <summary>Practice scoring tolerances</summary>
          <p>
            The two values give the largest allowed error for full and partial credit. They are
            educational settings. {!e.positioningOnly && 'Adjust them in Exposure → Edit chart.'}
          </p>
          {keys.map((k) => (
            <p key={k}>
              {bandLabels[k]} · {(chart.bands ?? e.tolerance)[k].join(' / ')}
            </p>
          ))}
        </details>
        <h3>Image review</h3>
        <ul>
          {e.criteria.map((t) => (
            <li key={t}>{t}</li>
          ))}
          <li>Check side marker, exposure and sharpness.</li>
        </ul>
        {e.errors.map((t) => (
          <p key={t}>{t}</p>
        ))}
        <h3>Safety and alternatives</h3>
        <p>
          {e.alternative} {e.protection}
        </p>
        <h3>Sources</h3>
        <p>
          <a href={e.source} target="_blank" rel="noreferrer">
            {e.sourceTitle ?? 'RadTechOnDuty'} · {e.name}
          </a>{' '}
          {e.batch
            ? ' · Positioning reference. See the exposure note for the source of the technique.'
            : e.region === 'wrist' || !!e.asset
              ? ' supplies provisional positioning and collimation guidance.'
              : ' supplies provisional positioning and the exposure example.'}{' '}
          {'chartUrl' in e && (
            <a href={String(e.chartUrl)} target="_blank" rel="noreferrer">
              Kalondo, 2010 · Appendix J, p. {String(e.chartUrl).endsWith('#page=136') ? 121 : 120}{' '}
              (exposure chart)
            </a>
          )}
        </p>
        <p>
          For later verification, see{' '}
          <a href={e.clark} target="_blank" rel="noreferrer">
            Clark’s Positioning in Radiography, 14th ed., chapter {e.chapter}, pp. {e.pages}
          </a>
          . Only the chapter citation was verified. None of these numerical settings are attributed to
          Clark’s.
        </p>
        <p>
          These exercises use regional patients and simplified tissue attenuation. The score describes
          this simulation only. The checklist follows local policy for protection and screening.
        </p>
      </div>
    </Sheet>
  )
}
function EditChart({ e, chart, close }: { e: Exam; chart: Chart; close: () => void }) {
  const { display, update } = useRoom()
  const [error, setError] = useState('')
  const save = (c: Chart | null) => {
    try {
      const key = 'posirad-chart-v1-' + e.id
      if (c) localStorage.setItem(key, JSON.stringify(c))
      else localStorage.removeItem(key)
      const current = c ?? originalChart(e)
      display({ chart: current })
      update({ kv: current.kv, mas: current.mas })
      close()
    } catch {
      setError('This browser cannot save local settings. Check storage permissions.')
    }
  }
  return (
    <Sheet title={'Edit chart · ' + e.name} close={close}>
      <form
        className="sheet-body chart-form"
        onSubmit={(ev) => {
          ev.preventDefault()
          const data = new FormData(ev.currentTarget)
          const source = String(data.get('source')).trim()
          if (!source) {
            setError('Give the chart a source or version.')
            return
          }
          const bands = Object.fromEntries(
            keys.map((k) => [k, [Number(data.get(k + '0')), Number(data.get(k + '1'))]]),
          ) as Bands
          if (!validBands(bands)) {
            setError(
              'Check the practice tolerances. The full credit error must be no larger than the partial credit error.',
            )
            return
          }
          save({ source, kv: Number(data.get('kv')), mas: Number(data.get('mas')), bands })
        }}
      >
        <p>
          Enter an approved adult chart for this projection. Saving replaces its exposure defaults and
          score targets in this browser only. Do not enter patient information.
        </p>
        <label>
          Chart name or version
          <input
            required
            name="source"
            placeholder="Department and revision"
            maxLength={68}
            defaultValue={chart.source === originalChart(e).source ? '' : chart.source}
          />
        </label>
        <label>
          Tube potential (kVp)
          <input
            type="number"
            name="kv"
            min={40}
            max={150}
            step=".1"
            defaultValue={chart.kv}
            required
          />
        </label>
        <label>
          Tube load (mAs)
          <input
            type="number"
            name="mas"
            min=".1"
            max={100}
            step=".1"
            defaultValue={chart.mas}
            required
          />
        </label>
        <details className="bounds">
          <summary>Practice scoring tolerances</summary>
          <p>
            Enter the maximum error for full credit and then partial credit. Values are for training
            only.
          </p>
          {keys.map((k) => (
            <div className="band-row" key={k}>
              <span>{bandLabels[k]}</span>
              {[0, 1].map((i) => (
                <input
                  type="number"
                  key={i}
                  required
                  min={0}
                  max={100}
                  step=".1"
                  name={k + i}
                  aria-label={bandLabels[k] + (i ? ' partial credit' : ' full credit')}
                  defaultValue={(chart.bands ?? e.tolerance)[k][i]}
                />
              ))}
            </div>
          ))}
        </details>
        {error && <p role="alert">{error}</p>}
        <button type="submit" className="solid">
          Save local chart
        </button>
        <button type="button" className="action" onClick={() => save(null)}>
          Restore provisional chart
        </button>
      </form>
    </Sheet>
  )
}
export function ExamPanel({ workflowOnly = false }: { workflowOnly?: boolean }) {
  const state = useRoom(),
    { study, update, display, open, change, setup: s, clinicalSteps: completedSteps, setClinicalStep } = state
  const { mode, finished } = useLearn()
  const blind = noHints(mode)
  const { e, a, ghost, opacity, showLabels, chart } = study!
  const [station, setStation] = useState(0)
  const current = a.aec==='Manual' && Math.abs(station*a.ms/1000-a.mas)<0.00001 ? station : 0
  function setCurrent(ma:number){
    setStation(ma)
    if (!ma) return
    const ms=Math.max(Math.ceil(100/ma),Math.min(a.ms,Math.floor(100000/ma)))
    update({ms,mas:ma*ms/1000})
  }
  const [section, sectionTo] = useState('Position')
  const [panel, show] = useState('')
  const { error, g } = alignment(e, a),
    exp = exposure(e, a, chart)
  const landmarkReadout = landmarks(e, a)
    .slice(0, 3)
    .map(({ label, p }) => ({ label, ...project(sourceLocal(g), p) }))
  const centringWarning = !blind && error > (chart.bands?.offset?.[1] ?? e.tolerance.offset[1])
  const postureWarning = !blind && a.position !== 'Choose posture' && a.position !== e.posture && !erectLeg(e, a)
  const area = useRef<HTMLDivElement>(null)
  const move = (label: string) => {
    sectionTo(label)
    area.current?.scrollTo(0, 0)
    area.current?.parentElement?.scrollTo(0, 0)
  }
  const hasLocal = chart.source !== originalChart(e).source
  return (
    <div className={'exam-panel' + (blind ? ' blind' : '')}>
      {!workflowOnly && <div className="case-header">
        <div className="case-name">
          <h2>{e.name}</h2>
          {!blind && (
            <button onClick={() => show('reference')}>
              <BookOpen size={15} />
              Reference
            </button>
          )}
        </div>
        <div className="case-sub">
          {e.batch === '5F' || e.batch === '5G' || e.batch === '5H'
            ? e.side + ' marker'
            : e.bilateral || e.region.endsWith('joints')
              ? 'Bilateral'
              : e.region === 'knee' || e.region === 'wrist' || !!e.asset
                ? 'Right side'
                : 'R marker exercise'}{' '}
          ·{' '}
          {e.positioningOnly
            ? 'Positioning practice'
            : hasLocal
              ? 'Local chart'
              : e.synthetic
                ? 'Synthetic exposure'
                : 'Provisional chart'}
        </div>
        {e.specialist && (
          <div className="special-note">Specialist · Simulation only · Instructor review</div>
        )}
        <div className="case-numbers">
          <span>
            SID <b>{g.sid.toFixed(1)} cm</b>
          </span>
          {!blind && (
            <span>
              Target error <b className={error > 0.9 ? 'caution' : ''}>{error.toFixed(1)} cm</b>
            </span>
          )}
        </div>
        {!blind && (centringWarning || postureWarning) && (
          <div className="review-caution" role="alert">
            {centringWarning
              ? `Positioning warning: target is ${error.toFixed(1)} cm from the detector centre.`
              : `Positioning warning: selected posture is ${a.position.toLowerCase()}, expected ${e.posture.toLowerCase()}.`}
          </div>
        )}
        {!blind && landmarkReadout.length > 0 && (
          <div className="landmark-readout" aria-label="Measured positioning landmarks">
            <span>Measured landmarks</span>
            {landmarkReadout.map((point) => (
              <b key={point.label} title="Projected detector-plane coordinate">
                {point.label}: {point.x.toFixed(1)} × {point.y.toFixed(1)} cm
              </b>
            ))}
          </div>
        )}
      </div>}
      <div className="exam-tabs" role="tablist" aria-label="Examination workflow">
        {['Position', 'Prepare', 'Exposure'].map((label) => (
          <button
            type="button"
            role="tab"
            aria-label={label}
            aria-selected={section === label}
            aria-controls={'exam-' + label.toLowerCase()}
            key={label}
            onClick={() => move(label)}
            aria-pressed={section === label}
          >
            {label}
            {label === 'Prepare' && <i>{a.checked.length}/6</i>}
          </button>
        ))}
      </div>
      <div id={'exam-' + section.toLowerCase()} className="settings-area case-settings" ref={area}>
        {mode === 'Guided' && <Coach move={move} />}
        {mode === 'OSCE' && (
          <p className="advice">
            Adult referral · {e.indications} Complete the requested view. The timer continues while you
            change equipment.
          </p>
        )}
        {section === 'Position' ? (
          <>
            <h3>
              <Move3D />
              {blind ? 'Plan the position' : (erectLeg(e, a) ? 'Erect' : e.posture) + ' · ' + e.ray}
            </h3>
            {e.specialist && <p className="review-caution">{e.precaution}</p>}
            <p className="subtext">{!blind && (erectLeg(e, a)
              ? 'Stand on the platform. Centre midway between knee and ankle and check both joints. Use Pose to remove or restore the platform.'
              : e.position)}</p>
            {!mode && <button className="action" onClick={()=>{setStation(0);update({...example(e,chart),checked:a.checked})}}>Demonstrate setup</button>}
            <Options
              label="Posture plan"
              value={a.position}
              options={[
                'Choose posture',
                'Supine',
                'Erect',
                'Side-lying',
                'Seated',
                'Prone',
                'Kneeling',
              ]}
              onSelect={(position) => update({ position })}
            />
            <Range
              label={e.parameter}
              value={a.part}
              units={e.units}
              range={['min' in e ? Number(e.min) : 0, e.max]}
              change={(part) => update({ part })}
            />
            <Range
              label="Patient rotation"
              value={a.rotation}
              units="°"
              range={[-180, 180]}
              change={(rotation) => update({ rotation })}
            />
            <h3>
              <Crosshair />
              {blind ? 'Patient position' : 'Centre on ' + e.landmarks[0][0]}
            </h3>
            <p className="subtext">{!blind && e.entry}</p>
            <Range
              label="Across detector"
              value={a.x}
              range={[-12, 12]}
              change={(x) => update({ x })}
            />
            <Range label="Along detector" value={a.y} range={[-16, 16]} change={(y) => update({ y })} />
            <PatientDistance />
            <h3>
              <Layers />
              Anatomy
            </h3>
            <Options
              label="Patient anatomy"
              value={state.anatomyView}
              options={['Skin', 'Skeleton', 'Organs']}
              onSelect={(view) => state.setAnatomyView(view as 'Skin' | 'Skeleton' | 'Organs')}
            />
            <AnatomyVisibility e={e} />
            <div className="setting">
              Surface positioning landmarks
              <Toggle
                label="Surface positioning landmarks"
                on={state.surfaceLandmarks}
                change={() => state.toggle('surfaceLandmarks')}
              />
            </div>
            <Range
              label="Surface opacity"
              units="%"
              value={opacity * 100}
              range={[0, 100]}
              change={(v) => state.setSkinOpacity(v / 100)}
            />
            {!blind && (
              <>
                <div className="setting">
                  Regional anatomy labels
                  <Toggle
                    label="Regional anatomy labels"
                    on={showLabels}
                    change={() => display({ showLabels: !showLabels })}
                  />
                </div>
                <div className="setting">
                  Reference overlay
                  <Toggle
                    label="Reference overlay"
                    on={ghost}
                    change={() => display({ ghost: !ghost })}
                  />
                </div>
                <p className="subtext">
                  The full patient remains in the room. Skeleton and organ views show the selected
                  examination region; they do not represent a complete diagnostic anatomy model.
                </p>
              </>
            )}
            <button className="action" onClick={() => move('Prepare')}>
              Continue to preparation <ChevronRight size={15} />
            </button>
          </>
        ) : section === 'Prepare' ? (
          <>
            <h3>
              <ClipboardList />
              Clinical workflow
            </h3>
            <p className="subtext">Complete the sequence in order. This is a training checklist; local policy and supervision always take priority.</p>
            <div className="workflow-checklist" aria-label="Clinical examination sequence">
              {clinicalWorkflowSteps.map(([id, text], index) => {
                const priorDone = index === 0 || !!completedSteps[clinicalWorkflowSteps[index - 1][0]]
                return <label key={id} className="task-row">
                  <input type="checkbox" checked={!!completedSteps[id]} disabled={!priorDone && !completedSteps[id]} onChange={ev => setClinicalStep(id, ev.target.checked)} />
                  <span>{index + 1}. {text}</span>
                </label>
              })}
            </div>
            <h4>Preparation checks</h4>
            <p className="subtext">{!blind && e.support + '. ' + e.alternative}</p>
            {checkItems.map(([id, text]) => (
              <label key={id} className="task-row">
                <input
                  type="checkbox"
                  checked={a.checked.includes(id)}
                  onChange={(ev) =>
                    update({
                      checked: ev.target.checked
                        ? [...a.checked, id]
                        : a.checked.filter((v) => v !== id),
                    })
                  }
                />
                {text}
              </label>
            ))}
            <Options
              label="Breathing"
              options={[
                'Choose instruction',
                'Hold still',
                'Suspend breathing',
                'Gentle shallow breathing',
                'Suspend after inhalation',
                'Second full inspiration',
                'Suspend on expiration',
                'Normal breathing',
              ]}
              value={a.breath}
              onSelect={(breath) => update({ breath })}
            />
            <div className="setting">
              Simulate movement
              <Toggle
                label="Simulate movement"
                on={a.moving}
                change={() => update({ moving: !a.moving })}
              />
            </div>
            <button className="action" onClick={() => move('Exposure')}>
              Review exposure <ChevronRight size={15} />
            </button>
          </>
        ) : (
          <>
            {e.positioningOnly ? (
              <p>{e.tech}</p>
            ) : (
              <>
                <h3>
                  <Zap />
                  Exposure factors
                </h3>
                {!blind && (
                  <>
                    <div className="chart-head">
                      <span>
                        {hasLocal
                          ? 'Local chart'
                          : e.synthetic
                            ? 'Synthetic exposure'
                            : 'Provisional example'}
                      </span>
                      <button onClick={() => show('chart')}>
                        <Settings2 size={14} />
                        Edit chart
                      </button>
                    </div>
                    <p className="subtext">
                      {hasLocal ? chart.source : e.tech} Target {chart.kv} kVp · {chart.mas} mAs.
                    </p>
                  </>
                )}
                <Range
                  label="Tube potential"
                  units="kVp"
                  value={a.kv}
                  range={[40, 150]}
                  change={(kv) => update({ kv })}
                />
                <Options
                  label="AEC"
                  options={['Manual', 'Left', 'Centre', 'Right', 'Outer pair']}
                  value={a.aec}
                  onSelect={(aec) => update({ aec })}
                />
                {a.aec==='Manual' && <Options label="Generator" options={['Digital','Analogue']} value={current?'Analogue':'Digital'} onSelect={v=>setCurrent(v==='Digital'?0:100)} />}
                {current ? <Options label="Current (mA)" options={['50','100','200','300','400','500']} value={String(current)} onSelect={v=>setCurrent(Number(v))}/> : a.aec === 'Manual' ? (
                  <Range
                    label="Tube load"
                    units="mAs"
                    value={a.mas}
                    range={[0.1, 100]}
                    change={(mas) => update({ mas })}
                  />
                ) : (
                  <p className={exp.active ? 'subtext' : 'advice'}>
                    Simulated AEC · {exp.mas.toFixed(1)} mAs.{' '}
                    {exp.active ? 'Chamber within field.' : 'Chamber outside beam. Check collimation.'}
                  </p>
                )}
                <Range
                  label="Exposure time"
                  units="ms"
                  value={a.ms}
                  range={current?[Math.ceil(100/current),Math.min(400,Math.floor(100000/current))]:[1,400]}
                  change={(ms) => update(current?{ms,mas:current*ms/1000}:{ms})}
                />
                <Options
                  label="Focal spot"
                  options={['0.6 mm', '1 mm', '1.2 mm']}
                  value={s.focalSpot + ' mm'}
                  onSelect={(v) => change({ focalSpot: parseFloat(v) })}
                />
                {!blind && s.receptor !== e.receptor && (
                  <p className="advice">
                    The selected receptor differs from the {e.receptor} used in this exercise. Check the
                    chart before interpreting the signal.
                  </p>
                )}
                <p className="subtext">
                  Time controls simulated motion at constant mAs. AEC estimates exposure using chamber
                  coverage only. The signal index is relative to this exercise.
                </p>
              </>
            )}
            <h3>
              <Focus />
              Detector and field
            </h3>
            <p className="subtext">
              {!blind && e.receptor + ' · ' + receptor(e) + ' · ' + e.sid + ' cm SID. ' + e.borders}
            </p>
            <button className="action" onClick={() => open('Equipment', 'Detector')}>
              <CircleDot size={16} />
              Place {e.side} marker
            </button>
          </>
        )}
      </div>
      <div className="exam-actions">
        <div className="shot-summary">
          <span>
            {e.positioningOnly
              ? 'Positioning practice'
              : `${a.kv} kVp · ${Number(exp.mas.toFixed(1))} mAs`}
          </span>
          <button onClick={() => open('Equipment', 'Detector')}>
            {s.marker ? (g.markerCovered ? s.marker.side + ' marker' : 'Marker clipped') : 'Add marker'}{' '}
            <ChevronRight size={13} />
          </button>
        </div>
        <div className="shot-buttons">
          <button className="action" onClick={() => open('Equipment', 'Tube')}>
            <SlidersHorizontal size={16} />
            Equipment
          </button>
          <button className="solid" onClick={() => (finished ? learn({ opened: true }) : finish())}>
            <Scan size={18} />
            {finished ? 'Finish' : mode === 'OSCE' ? 'Submit' : 'Expose'}
          </button>
        </div>
      </div>
      {panel === 'reference' && <Reference e={e} chart={chart} close={() => show('')} />}
      {panel === 'chart' && <EditChart e={e} chart={chart} close={() => show('')} />}
    </div>
  )
}
