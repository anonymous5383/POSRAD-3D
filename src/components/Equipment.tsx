import {minimumPatientDistance} from '../scenes/placement'
import {useLearn,noHints} from '../store/learn'
import { JointCheck } from './JointCheck'
import { useState, useRef, type PointerEvent } from 'react'
import {
  BedSingle,
  PanelTop,
  ArrowUpDown,
  Target,
  ArrowLeftRight,
  ScanLine,
  Scan,
  Focus,
  Axis3d,
  TriangleAlert,
  ChevronDown,
  Move,
  Check,
  Sun,
  RectangleVertical,
  RectangleHorizontal,
  X,
} from 'lucide-react'
import unit from '../data/teaching-unit.json'
import { useRoom } from '../store/room'
import {
  angleCosine,
  centreTube,
  fitField,
  limits,
  geometry,
  clamp,
  type Setup,
} from '../utils/physics'
import { Toggle } from './Toggle'

const fmt = (n: number, precision = 1) => Number(n.toFixed(precision)).toString()
const signed = (n: number) => (n >= 0.005 ? '+' : '') + fmt(n, 2)
type NumericProps = {
  label: string
  value: number
  change: (v: number) => void
  range: number[]
  units?: string
}
function Entry({ label, value, change, range: [min, max], units = 'cm' }: NumericProps) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <label
      className="number-box"
      title={label + ' (' + fmt(min) + ' to ' + fmt(max) + ' ' + units + ')'}
    >
      <input
        type="number"
        step="any"
        min={+min.toFixed(2)}
        max={+max.toFixed(2)}
        aria-label={label + ' value'}
        value={draft ?? fmt(value, 2)}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') setDraft(null)
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault()
            const v = draft !== null && draft !== '' ? +draft : value
            change(clamp(v + (e.key === 'ArrowUp' ? 1 : -1), min, max))
            setDraft(null)
          }
        }}
        onBlur={() => {
          if (draft !== null && draft !== '' && Number.isFinite(+draft)) change(clamp(+draft, min, max))
          setDraft(null)
        }}
      />
      <span>{units}</span>
    </label>
  )
}
export function Range({ note, ...props }: NumericProps & { note?: string }) {
  const {
    label,
    value,
    change,
    range: [min, max],
    units = 'cm',
  } = props
  return (
    <div className="tune">
      <div>
        <span>
          {label}
          {note && <small>{note}</small>}
        </span>
        <Entry {...props} />
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={0.1}
        value={value}
        aria-valuetext={fmt(value, 2) + ' ' + units}
        style={{
          background:
            'linear-gradient(to right,var(--mint) ' +
            (100 * (value - min)) / (max - min) +
            '%,var(--track) 0)',
        }}
        onChange={(e) => change(e.target.valueAsNumber)}
      />
    </div>
  )
}
function MapView({ editable = false }: { editable?: boolean }) {
  const { setup: s, data: g, change } = useRoom()
  const ref = useRef<SVGSVGElement>(null)
  const active = editable && s.marker
  const half = Math.max(g.w, g.h) / 2
  const scale = 52 / (half * 1.24)
  function place(e: PointerEvent<SVGSVGElement>) {
    if (!active || !ref.current) return
    const box = ref.current.getBoundingClientRect()
    const x = (104 * ((e.clientX - box.left) / box.width - 0.5)) / scale
    const y = (104 * (0.5 - (e.clientY - box.top) / box.height)) / scale
    change({ marker: { ...active, x, y } })
  }
  return (
    <svg
      viewBox="-52 -52 104 104"
      className={'detector-map' + (active ? ' editable' : '')}
      ref={ref}
      aria-label={
        active ? 'Select or drag a marker position on the detector' : 'Detector and field alignment'
      }
      role="img"
      onPointerDown={(e) => {
        if (active) {
          e.currentTarget.setPointerCapture(e.pointerId)
          place(e)
        }
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) place(e)
      }}
    >
      <g transform={'scale(' + scale + ' ' + -scale + ')'}>
        <rect
          x={-g.w / 2}
          y={-g.h / 2}
          width={g.w}
          height={g.h}
          stroke="#54ecdb"
          strokeWidth={1.2 / scale}
          fill="#17434c"
        />
        <path
          d="M-60 0H60M0 -60V60"
          stroke="#b9cdd9"
          strokeWidth={0.6 / scale}
          opacity=".6"
          strokeDasharray={2 / scale}
        />
        {!g.closed && (
          <polygon
            points={g.footprint.map((p) => p.x + ',' + p.y).join(' ')}
            fill="#ffc356"
            fillOpacity=".26"
            stroke="#ffd175"
            strokeWidth={1.2 / scale}
          />
        )}
        <circle
          cx={g.offset.x}
          cy={g.offset.y}
          r={2.6 / scale}
          fill="#ffce73"
          stroke="#172531"
          strokeWidth={0.5 / scale}
        />
        {s.marker && (
          <g transform={'translate(' + s.marker.x + ',' + s.marker.y + ') scale(1 -1)'}>
            <rect x={-1} y={-1.5} width={2} height={3} fill="#050b0f" />
            <text fontWeight="700" y=".76" textAnchor="middle" fill="white" fontSize="2.25">
              {s.marker.side}
            </text>
          </g>
        )}
      </g>
    </svg>
  )
}
function Telemetry() {
  const { setup: s, data: g, toggle, debug, change, open } = useRoom()
  const c = angleCosine(s)
  const alert = g.closed
    ? 'Shutters closed'
    : !g.hits
      ? 'Ray misses detector'
      : g.spill
        ? 'Field exceeds detector'
        : !g.centred
          ? 'Ray off centre'
          : 'Ray centred'
  const ok = alert === 'Ray centred'
  return (
    <div className="telemetry">
      <div className="instrument-title">
        <span className={ok ? 'aligned' : 'caution'} role="status">
          {ok ? <Check size={16} /> : <TriangleAlert size={15} />}
          {alert}
        </span>
        <button
          className="detail"
          aria-pressed={debug}
          onClick={() => toggle('debug')}
          title="Geometry and debug overlay (D)"
          aria-label="Geometry details"
        >
          <Axis3d size={17} />
          Details
        </button>
      </div>
      <div className="telemetry-grid">
        <div className="numbers">
          <div title="Distance from the focal spot to the detector plane along the central ray">
            <span>SID / FRD</span>
            <Entry
              label="SID"
              value={g.sid}
              range={limits(s).gap.map((x) => x / c)}
              change={(v) => change({ gap: v * c })}
            />
          </div>
          <div title="Width and height of the projected field along the detector axes">
            <span>Field</span>
            <b>
              {g.closed ? 'Closed' : fmt(g.spanX) + ' × ' + fmt(g.spanY)}
              {!g.closed && <small> cm</small>}
            </b>
          </div>
          <div title="Distance from the central ray intercept to detector centre">
            <span>Offset</span>
            <b>
              {fmt(Math.hypot(g.offset.x, g.offset.y), 2)}
              <small> cm</small>
            </b>
          </div>
        </div>
        <MapView />
      </div>
      <div className="keyrow">
        <span>Detector</span>
        <span>Light field</span>
        <span>
          {g.w} × {g.h} cm
        </span>
      </div>
      {(g.gridDistance || g.gridAngled || g.gridOffAxis) && (
        <button
          className="grid-notice"
          onClick={() => {
            open('Equipment', 'Detector')
            requestAnimationFrame(() =>
              document.getElementById('grid-check')?.scrollIntoView({ block: 'center' }),
            )
          }}
        >
          <TriangleAlert size={14} />
          Review grid alignment
        </button>
      )}
    </div>
  )
}
function Tube() {
  const blind=useLearn(s=>noHints(s.mode))
  const visible=useRoom(s=>s.patient)
  const { setup: s, change, reversed, data: g, mobileUnit } = useRoom()
  const wall = s.station === 'wall',
    model = unit[s.station]
  const headSign = reversed ? -1 : 1
  const tilt = s.tilt * headSign
  return (
    <>
      <h3>
        <Move />
        {mobileUnit ? "Mobile unit · bedside" : "Tube position"}
      </h3>
      <Range
        label="Focal spot height"
        value={g.source.y}
        range={(wall ? model.tubeAlong : limits(s).gap).map(
          (x) => x + (s.tabletop ? 80.5 : model.centre[1]),
        )}
        change={(v) =>
          change(
            wall
              ? { along: v - (s.tabletop ? 80.5 : model.centre[1]) }
              : { gap: v - (s.tabletop ? 80.5 : model.centre[1]) },
          )
        }
      />
      {wall ? (
        <Range
          label="Distance to wall plane"
          value={s.gap}
          range={limits(s).gap}
          change={(gap) => change({ gap })}
        />
      ) : (
        <Range
          label={mobileUnit ? 'Roll cart along table' : 'Longitudinal travel'}
          value={s.along}
          range={model.tubeAlong}
          change={(along) => change({ along })}
        />
      )}
      <Range
        label={mobileUnit ? 'Arm travel across table' : 'Transverse travel'}
        value={s.across}
        range={limits(s).across}
        change={(across) => change({ across })}
      />
      <h3>
        <ScanLine />
        Beam direction
      </h3>
      <Range
        label="Angulation"
        note={
          s.extended
            ? 'Signed detector tilt'
            : tilt > 0
              ? 'Cranial'
              : tilt < 0
                ? 'Caudal'
                : '− Caudal / + Cranial'
        }
        units="°"
        value={tilt}
        range={limits(s).tilt}
        change={(v) => change({ tilt: v * headSign })}
      />
      <Range
        label={wall ? 'Tube swivel' : 'Transverse tilt'}
        note="Tube rotation"
        value={s.swing}
        range={unit.swing}
        units="°"
        change={(swing) => change({ swing })}
      />
      <button className="action" onClick={() => change(centreTube(s))}>
        <Target size={17} />
        Centre ray on detector
      </button>
      {visible && !blind && <JointCheck />}
      {g.centred
        ? null
        : !canCentre(s) && (
            <p className="advice">
              Centring would exceed tube travel. Reduce angulation or move the detector.
            </p>
          )}
      <p className="footnote">Generic teaching unit · Illustrative travel limits</p>
    </>
  )
}
function canCentre(s: Setup) {
  return geometry(centreTube(s)).centred
}
function Collimator() {
  const { setup: s, data: g, change, toggle, ...state } = useRoom()
  return (
    <>
      <h3>
        <Focus />
        Shutters
      </h3>
      <p className="subtext">
        Field dimensions at 100 cm from the focal spot. The map shows the projection at the current SID.
      </p>
      <Range
        label="Width"
        value={s.width}
        range={unit.shutterAt100}
        change={(width) => change({ width })}
      />
      <Range
        label="Height"
        value={s.height}
        range={unit.shutterAt100}
        change={(height) => change({ height })}
      />
      <Range
        label="Collimator rotation"
        value={s.roll}
        range={unit.roll}
        units="°"
        change={(roll) => change({ roll })}
      />
      <button className="action" onClick={() => change(fitField(s))} disabled={!g.canFit}>
        <Scan size={16} />
        Fit field inside detector
      </button>
      {!g.canFit && (
        <p className="advice">Move the ray away from the detector edge before fitting the field.</p>
      )}
      <h3>
        <Sun />
        Beam display
      </h3>
      {(
        [
          ['light', 'Light field & crosshair'],
          ['central', 'Central ray'],
          ['borders', 'Collimation borders'],
          ['outline', 'Detector outline'],
        ] as const
      ).map(([key, title]) => (
        <div className="setting" key={key}>
          {title}
          <Toggle label={title} on={state[key]} change={() => toggle(key)} />
        </div>
      ))}
      <p className="footnote">The field map stays visible when display layers are off.</p>
    </>
  )
}
export function Options({
  label,
  options,
  value,
  onSelect,
}: {
  label: string
  options: readonly string[]
  value: string
  onSelect: (v: string) => void
}) {
  return (
    <label className="choice">
      <span>{label}</span>
      <span className="pick">
        <select value={value} onChange={(e) => onSelect(e.target.value)} aria-label={label}>
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
        <ChevronDown size={15} />
      </span>
    </label>
  )
}
export function PatientDistance() {
  const {study,freeGap,setup,data,setGap,collision}=useRoom()
  const min=minimumPatientDistance(setup.station,data.plane.origin.y)
  const lift=study?.a.lift ?? freeGap
  return <>
    {collision?.messages.length ? <div className="review-caution" role="alert"><TriangleAlert size={15}/>{collision.messages[0]} Movement was blocked.</div> : null}
    <Range label="Patient to detector" note="Nearest surface to image plane"
      value={min+lift} range={[min,min+10]} change={cm=>setGap(cm-min)} />
    <button className="action" disabled={!lift} onClick={()=>setGap(0)}>
      Return to contact · {min} cm
    </button>
  </>
}
function Detector() {
  const { setup: s, data: g, change } = useRoom()
  const wall = s.station === 'wall',
    model = unit[s.station],
    m = s.marker
  const sizes = unit.sizes.map(([w, h]) => w + ' × ' + h + ' cm')
  return (
    <>
      <h3>
        <PanelTop />
        Image receptor
      </h3>
      <PatientDistance />
      <Options
        label="Type"
        value={s.receptor}
        options={['DR panel', 'CR plate', 'Cassette']}
        onSelect={(v) => change({ receptor: v as Setup['receptor'] })}
      />
      <Options
        label="Size"
        value={sizes[s.size]}
        options={sizes}
        onSelect={(v) => change({ size: sizes.indexOf(v) })}
      />
      <div className="segment orientation-options">
        <button aria-pressed={!s.landscape} onClick={() => change({ landscape: false })}>
          <RectangleVertical />
          Portrait
        </button>
        <button aria-pressed={s.landscape} onClick={() => change({ landscape: true })}>
          <RectangleHorizontal />
          Landscape
        </button>
      </div>
      <Range
        label={wall ? 'Wall Bucky height' : s.tabletop ? 'Cassette travel' : 'Tray position'}
        value={s.shift + (wall ? (s.tabletop ? 80.5 : model.centre[1]) : 0)}
        range={model.detectorAlong.map((x) => x + (wall ? (s.tabletop ? 80.5 : model.centre[1]) : 0))}
        change={(v) => change({ shift: v - (wall ? (s.tabletop ? 80.5 : model.centre[1]) : 0) })}
      />
      <h3 id="grid-check">
        <ArrowUpDown />
        Anti-scatter grid
      </h3>
      <Options
        label="Grid"
        value={s.grid}
        options={['None', 'Stationary', 'Moving']}
        onSelect={(v) => change({ grid: v as Setup['grid'] })}
      />
      {s.grid !== 'None' && (
        <>
          <Options
            label="Grid ratio"
            value={s.ratio + ':1'}
            options={unit.gridRatios.map((n) => n + ':1')}
            onSelect={(v) => change({ ratio: parseInt(v) })}
          />
          <p className="subtext">
            Linear grid · {fmt(s.gridFocus ?? model.gridFocus)} cm focus · Strips along the long axis of
            the {wall ? 'stand' : 'table'}.
          </p>
          {(g.gridDistance || g.gridAngled || g.gridOffAxis) && (
            <div className="advice" role="status">
              <b>Check for grid cut-off</b>
              {g.gridDistance && (
                <p>
                  Restore the perpendicular distance to {fmt(s.gridFocus ?? model.gridFocus)} cm for
                  this grid.
                </p>
              )}
              {g.gridAngled && (
                <p>
                  The central ray is angled across the strips. Check source alignment. Swivel alone does
                  not shift the focal spot.
                </p>
              )}
              {g.gridOffAxis && (
                <p>The focal spot is off the grid axis. Return transverse travel to zero.</p>
              )}
              <p>
                Maximum edge mismatch is {fmt(g.gridShift, 2)} channel widths in this simplified model.
              </p>
            </div>
          )}
        </>
      )}
      <h3>
        <ArrowLeftRight />
        Lead marker
      </h3>
      <div className="segment">
        {(['None', 'L', 'R'] as const).map((side) => (
          <button
            key={side}
            aria-pressed={(m?.side ?? 'None') === side}
            aria-label={side === 'None' ? 'Remove marker' : side + ' marker'}
            onClick={() =>
              change({ marker: side === 'None' ? null : { side, x: m?.x ?? 0, y: m?.y ?? 0 } })
            }
          >
            {side}
          </button>
        ))}
      </div>
      {m && (
        <>
          <p className="subtext">
            Tap or drag on the map. Coordinates are relative to detector centre, with positive values
            right and up.
          </p>
          <div className="marker-pad">
            <MapView editable />
          </div>
          <Range
            label="Marker horizontal"
            value={m.x}
            range={[-g.w / 2 + 1, g.w / 2 - 1]}
            change={(x) => change({ marker: { ...m, x } })}
          />
          <Range
            label="Marker vertical"
            value={m.y}
            range={[-g.h / 2 + 1.5, g.h / 2 - 1.5]}
            change={(y) => change({ marker: { ...m, y } })}
          />
          <p role="status" className={g.markerCovered ? 'subtext' : 'advice'}>
            {g.markerCovered
              ? 'Marker inside field.'
              : 'Part or all of the marker is outside the light field.'}{' '}
            Laterality and anatomical overlap are unscored.
          </p>
        </>
      )}
    </>
  )
}
export function EquipmentPanel() {
  const { setup: s, station, open, section, data: g, study, mobileUnit, setMobileUnit,
    mobilePosition, mobileYaw, mobileWheelLocked, mobileArmYaw, mobileArmExtension,
    mobileWirelessDetector, mobileEnvironment, setMobilePosition, setMobileYaw,
    setMobileWheelLocked, setMobileArm, setMobileWirelessDetector, setMobileEnvironment } = useRoom()
  const [compact, setCompact] = useState(false)
  return (
    <div className="equipment-body" onScroll={(e) => setCompact(e.currentTarget.scrollTop > 118)}>
      <div className="overview-block">
        {study ? (
          <button className="case-back" onClick={() => open('Room')}>
            ‹ {study.e.name} ·{' '}
            {s.tabletop ? 'Tabletop' : s.station === 'wall' ? 'Wall Bucky' : 'Table Bucky'}
          </button>
        ) : (
          <div className="segment station" role="group" aria-label="Equipment station">
            <button onClick={() => mobileUnit ? setMobileUnit(false) : station('table')} aria-pressed={s.station === 'table' && !mobileUnit}>
              <BedSingle />
              Table
            </button>
            <button onClick={() => station('wall')} aria-pressed={s.station === 'wall'}>
              <PanelTop />
              Wall Bucky
            </button>
          </div>
        )}
        {(!study || s.station === 'table') && (
          <button className="action" aria-pressed={mobileUnit}
            onClick={() => setMobileUnit(!mobileUnit)}>
            <Move />{mobileUnit ? 'Park mobile unit · use ceiling tube' : 'Mobile X-ray · bring to table'}
          </button>
        )}
        {mobileUnit && (
          <div className="review-caution" style={{ marginTop: 10 }}>
            <strong>Mobile radiography</strong>
            <div className="segment" role="group" aria-label="Mobile unit controls" style={{ marginTop: 8 }}>
              <button onClick={() => setMobileWheelLocked(!mobileWheelLocked)} aria-pressed={mobileWheelLocked}>
                {mobileWheelLocked ? 'Release wheels' : 'Lock wheels'}
              </button>
              <button onClick={() => setMobileWirelessDetector(!mobileWirelessDetector)} aria-pressed={mobileWirelessDetector}>
                {mobileWirelessDetector ? 'Detector: wireless' : 'Detector: docked'}
              </button>
            </div>
            <label className="field-label">Environment</label>
            <select value={mobileEnvironment} onChange={e => setMobileEnvironment(e.target.value as typeof mobileEnvironment)}>
              {(['Room','Ward','Emergency','ICU'] as const).map(name => <option key={name}>{name}</option>)}
            </select>
            <Range label="Cart left / right" value={mobilePosition.x} change={v => setMobilePosition('x', v)} range={[-2.45, 2.45]} units="m" />
            <Range label="Cart forward / back" value={mobilePosition.z} change={v => setMobilePosition('z', v)} range={[-2.55, 2.55]} units="m" />
            <Range label="Cart rotation" value={mobileYaw} change={setMobileYaw} range={[-3.14, 3.14]} units="rad" />
            <Range label="Arm rotation" value={mobileArmYaw} change={v => setMobileArm('yaw', v)} range={[-3.14, 3.14]} units="rad" />
            <Range label="Arm extension" value={mobileArmExtension} change={v => setMobileArm('extension', v)} range={[0.45, 1.4]} units="m" />
            <p className="field-note">{mobileEnvironment} bedside AP mode · {mobileWheelLocked ? 'brakes locked' : 'brakes released'}</p>
          </div>
        )}
        <Telemetry />
      </div>
      <div className="equipment-fields">
        <div className="section-headings">
          {compact && (
            <button
              className="mini-readings"
              aria-label="Return to alignment map"
              onClick={(e) => e.currentTarget.closest('.equipment-body')?.scrollTo(0, 0)}
            >
              <span>SID {fmt(g.sid)} cm</span>
              <span className={g.closed || g.spill || !g.hits ? 'caution' : ''}>
                {g.closed ? 'Closed' : fmt(g.spanX) + ' × ' + fmt(g.spanY) + ' cm'}
              </span>
              <span>Offset {fmt(Math.hypot(g.offset.x, g.offset.y))} cm</span>
              <ChevronDown size={14} />
            </button>
          )}
          <div className="section-tabs">
            {(['Tube', 'Collimator', 'Detector'] as const).map((label) => (
              <button
                key={label}
                aria-pressed={section === label}
                onClick={(e) => {
                  open('Equipment', label)
                  const fields = e.currentTarget.closest('.equipment-fields')
                  fields?.scrollTo(0, 0)
                  const parent = fields?.parentElement
                  if (parent && parent.scrollHeight > parent.clientHeight)
                    parent.scrollTo(0, parent.querySelector('.overview-block')?.clientHeight ?? 0)
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="settings-area" key={section}>
          {section === 'Tube' ? <Tube /> : section === 'Detector' ? <Detector /> : <Collimator />}
        </div>
      </div>
    </div>
  )
}
export function DebugOverlay() {
  const { setup: s, data: g, debug, toggle, change } = useRoom()
  if (!debug) return null
  const vector = (axis: typeof g.ray) =>
    axis
      .toArray()
      .map((v) => v.toFixed(3))
      .join('  ')
  const r = g.reference
  return (
    <aside className="geometry glass" aria-label="Geometry debug overlay">
      <div className="flex items-center justify-between">
        <h2>
          <Axis3d />
          Geometry details
        </h2>
        <button className="icon" aria-label="Close geometry" onClick={() => toggle('debug')}>
          <X />
        </button>
      </div>
      <p className="subtext">World axes X, Y, Z · Y points up</p>
      <dl>
        <dt>Central ray</dt>
        <dd>{vector(g.ray)}</dd>
        <dt>Detector normal</dt>
        <dd>{vector(g.plane.normal)}</dd>
        <dt>Incidence</dt>
        <dd>{fmt(g.incidence, 2)}° from normal</dd>
        <dt>Tilt / swing / jaw roll</dt>
        <dd>
          {fmt(s.tilt)}° / {fmt(s.swing)}° / {fmt(s.roll)}°
        </dd>
        <dt>Offset X / Y</dt>
        <dd>
          {signed(g.offset.x)} / {signed(g.offset.y)} cm
        </dd>
        <dt>SID</dt>
        <dd>{fmt(g.sid, 2)} cm</dd>
      </dl>
      <h3>Reference object on central ray</h3>
      <p className="subtext">
        Set its distance from the image plane. This is an independent geometry exercise.
      </p>
      <Range
        label="Source to object (SOD)"
        range={[g.sid - 60, g.sid]}
        value={r.sod}
        change={(sod) => change({ oid: g.sid - sod })}
      />
      <Range
        label="Object distance (OID)"
        range={[0, 60]}
        value={s.oid}
        change={(oid) => change({ oid })}
      />
      <Options
        label="Focal spot"
        value={s.focalSpot + ' mm'}
        options={['0.6 mm', '1 mm', '1.2 mm']}
        onSelect={(v) => change({ focalSpot: parseFloat(v) })}
      />
      <dl>
        <dt>Source to object</dt>
        <dd>{fmt(r.sod, 2)} cm</dd>
        <dt>Magnification</dt>
        <dd>{r.magnification.toFixed(3)}×</dd>
        <dt>Penumbra</dt>
        <dd>{r.penumbra.toFixed(3)} mm</dd>
      </dl>
    </aside>
  )
}
