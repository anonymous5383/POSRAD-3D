import { Sync } from './Sync'
import { createPortal } from 'react-dom'
import { useEffect, useMemo, useState } from 'react'
import {
  BookOpen,
  GraduationCap,
  Timer,
  Eye,
  Scan,
  MessagesSquare,
  Layers,
  Target,
  ChevronRight,
  Printer,
} from 'lucide-react'
import { exams, stations, beamText, example, variant, type Exam } from '../data/exams'
import { useRoom } from '../store/room'
import {
  learn,
  useLearn,
  modes,
  launch,
  finish,
  coaching,
  pick,
  nameOf,
  csv,
  type Mode,
} from '../store/learn'
import { Sheet } from './Exam'
import { Rendered } from './Review'
const icons = [BookOpen, Target, Timer, Eye, Scan, MessagesSquare, Layers]
const blurbs = [
  'Six steps with explanations',
  'Set up independently',
  'Random timed station',
  'Find the error and correction',
  'Match 3D and image landmarks',
  'Communication and view selection',
  'Review cards when due',
]
const download = () => {
  const url = URL.createObjectURL(new Blob([csv(useLearn.getState().log)], { type: 'text/csv' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'PosiRad-learning-log.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
function Log() {
  const { log, warning } = useLearn()
  const [detail, show] = useState('')
  const d = log.find((r) => r.id === detail)
  const avg = (values: number[]) =>
    values.length ? Math.round(values.reduce((n, v) => n + v, 0) / values.length) + '%' : '—'
  const days = new Set(log.map((r) => new Date(r.when).toDateString()))
  const day = new Date()
  if (!days.has(day.toDateString())) day.setDate(day.getDate() - 1)
  let streak = 0
  while (days.has(day.toDateString())) {
    streak++
    day.setDate(day.getDate() - 1)
  }
  return (
    <>
      <div className="stats">
        <span>
          <b>{log.length}</b>Activities
        </span>
        <span>
          <b>{avg(log.filter((r) => r.rows.length).map((r) => r.result))}</b>Mean score
        </span>
        <span>
          <b>{streak} d</b>Streak
        </span>
      </div>
      <p>
        {warning
          ? 'Storage unavailable. Export before leaving.'
          : 'Stored locally by default · Up to 1,000 activities. Share a device only if you are comfortable sharing this log.'}
      </p>
      {d ? (
        <>
          <button className="action" onClick={() => show('')}>
            Back to log
          </button>
          <h3>
            {nameOf(d.exam)} · {d.result}/100
          </h3>
          <p>{d.summary}</p>
          {d.rows.map((r) => (
            <div key={r.name}>
              <b>
                {r.name} · {r.points}/{r.max}
              </b>
              <p>{r.note}</p>
            </div>
          ))}
        </>
      ) : (
        <>
          <h3>Positioning progress</h3>
          {log.some((r) => r.rows.length) && (
            <p>
              Milestones earned · First exposure{' '}
              {exams.every((e) => log.some((r) => r.exam === e.id && r.rows.length))
                ? ' · All views'
                : ''}
              {log.some((r) => r.mode === 'OSCE') ? ' · Station complete' : ''}
            </p>
          )}
          {Array.from(new Set(exams.map((e) => e.region))).map((region) => {
            const group = exams.filter((e) => e.region === region)
            const marks = group.map((e) => log.find((r) => r.exam === e.id && r.rows.length)?.result)
            const lowest = Math.min(...marks.map((m) => m ?? 0))
            return (
              <span className="region" key={region}>
                {region} ·{' '}
                {marks.every((m) => m === undefined)
                  ? 'New'
                  : lowest >= 90
                    ? 'Proficient'
                    : lowest >= 75
                      ? 'Competent'
                      : 'Novice'}
              </span>
            )
          })}
          <p>
            Practice levels use the lowest latest score in each region. Complete all its views with 75+
            for Competent or 90+ for Proficient. These levels cannot establish clinical competence.
          </p>
          {exams.map((e) => {
            const a = log.filter((r) => r.exam === e.id && r.rows.length)
            return (
              <div className="track-row" key={e.id}>
                <span>{e.name}</span>
                <progress max="100" value={a[0]?.result ?? 0} />
                <small>{a.length ? a[0].result + '/100' : 'New'}</small>
              </div>
            )
          })}
          <p>Latest practice marks for each view. These are educational results only.</p>
          <button className="action" onClick={download} disabled={!log.length}>
            Export learning log (.csv)
          </button>
          <Sync />
          <h3>Activity history</h3>
          {!log.length && <p>Complete a learning activity or expose an image to start your log.</p>}
          {log.map((r) => (
            <button className="history" key={r.id} onClick={() => show(r.id)}>
              <span>
                {nameOf(r.exam)} · {r.mode}
                <small>
                  {new Date(r.when).toLocaleString()} · {r.seconds}s
                </small>
              </span>
              <b>{r.result}/100</b>
              <ChevronRight size={15} />
            </button>
          ))}
        </>
      )}
    </>
  )
}
function Hub({ close, begin }: { close: () => void; begin: () => void }) {
  const [tab, set] = useState('Learn'),
    [id, choose] = useState(exams[0].id),
    [minutes, time] = useState(5)
  const { mode, finished } = useLearn()
  const active = mode === 'OSCE' && !finished
  return (
    <Sheet title="Learning centre" close={close} kind="study-sheet hub">
      <div className="sheet-body">
        {active ? (
          <>
            <p>
              The station clock is running. Submit your current setup for marking before changing
              activities.
            </p>
            <button className="solid" onClick={close}>
              Resume station
            </button>
          </>
        ) : (
          <>
            <div className="segment">
              {['Learn', 'Progress'].map((t) => (
                <button key={t} aria-pressed={tab === t} onClick={() => set(t)}>
                  {t}
                </button>
              ))}
            </div>
            {tab === 'Progress' ? (
              <Log />
            ) : (
              <>
                <div className="learn-select">
                  <label>
                    Examination
                    <select
                      value={id}
                      aria-label="Learning examination"
                      onChange={(ev) => choose(ev.target.value)}
                    >
                      {exams.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    OSCE timer
                    <select value={minutes} onChange={(ev) => time(+ev.target.value)}>
                      {[1, 3, 5, 10].map((n) => (
                        <option key={n} value={n}>
                          {n} min
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="mode-grid">
                  {modes.map((m, i) => {
                    const Icon = icons[i]
                    return (
                      <button
                        key={m}
                        aria-label={m}
                        onClick={() => {
                          launch(
                            m,
                            m === 'OSCE'
                              ? stations[pick(stations.length)]
                              : exams.find((e) => e.id === id)!,
                            minutes,
                          )
                          begin()
                          close()
                        }}
                      >
                        <Icon size={21} />
                        <span>
                          <b>{m}</b>
                          <small>{blurbs[i]}</small>
                        </span>
                        <ChevronRight size={15} />
                      </button>
                    )
                  })}
                </div>
                <p>
                  Random OSCE stations use routine views only. Starting an activity replaces the current
                  setup. Adult examples are provisional. OSCE timing and marks are for rehearsal only.
                </p>
              </>
            )}
            {mode && (
              <button
                className="action"
                onClick={() => {
                  useRoom.getState().start(null)
                  close()
                  begin()
                }}
              >
                End activity and return to free room
              </button>
            )}
          </>
        )}
      </div>
    </Sheet>
  )
}
export function LearnButton({ begin }: { begin: () => void }) {
  const { opened, mode, until, finished } = useLearn()
  const [now, tick] = useState(Date.now())
  const timed = mode === 'OSCE' && !finished
  useEffect(() => {
    if (!timed) return
    const update = () => {
      tick(Date.now())
      if (Date.now() >= until) {
        learn({ opened: false })
        finish(true)
      }
    }
    update()
    const t = setInterval(update, 400)
    return () => clearInterval(t)
  }, [timed, until])
  const s = Math.max(0, Math.ceil((until - now) / 1000))
  return (
    <>
      <button
        className="learn-main"
        aria-label="Learning centre"
        onClick={() => learn({ opened: true })}
      >
        <GraduationCap size={19} />
        <span>{timed ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : 'Learn'}</span>
      </button>
      {opened && <Hub begin={begin} close={() => learn({ opened: false })} />}
    </>
  )
}
export function Coach({ move }: { move: (tab: string) => void }) {
  const { step } = useLearn()
  const [paused, pause] = useState(false),
    [why, ask] = useState(false)
  const [title, text, reason] = coaching()[step]
  const go = (n: number) => {
    learn({ step: n })
    ask(false)
    move(n === 3 ? 'Prepare' : n === 5 ? 'Exposure' : 'Position')
    if (n === 4) useRoom.getState().open('Equipment', 'Tube')
  }
  return (
    <div className="coach">
      <div>
        <b>
          {step + 1}/6 · {title}
        </b>
        <button onClick={() => pause(!paused)}>{paused ? 'Resume' : 'Pause'}</button>
      </div>
      {!paused && (
        <>
          <p>{text}</p>
          {why && <p>{reason}</p>}
          <div>
            <button onClick={() => ask(!why)}>{why ? 'Hide reason' : 'Why?'}</button>
            <button disabled={!step} onClick={() => go(step - 1)}>
              Previous
            </button>
            {step < 5 && <button onClick={() => go(step + 1)}>Next →</button>}
          </div>
        </>
      )}
    </div>
  )
}
const shuffle = (list: string[]) => {
  const items = [...list]
  for (let i = items.length - 1; i > 0; i--) {
    const j = pick(i + 1)
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}
const errors = ['Rotation', 'Field cut-off', 'Motion']
const fixes = [
  'Correct patient rotation',
  'Re-centre and adjust the shutters',
  'Stabilise the part and review time',
]
function Question({
  options,
  answer,
  respond,
}: {
  options: string[]
  answer: string
  respond: (v: boolean) => void
}) {
  const list = useMemo(() => shuffle(options), [answer])
  return (
    <div className="answers">
      {list.map((x) => (
        <button key={x} onClick={() => respond(x === answer)}>
          {x}
        </button>
      ))}
    </div>
  )
}
function Challenge({ e, mode }: { e: Exam; mode: Mode }) {
  const { a, chart } = useRoom().study!
  const { problem, pin, record } = useLearn()
  const [answers, set] = useState<boolean[]>([])
  const critique = mode === 'Image critique',
    anatomy = mode === 'Anatomy quiz'
  const second = answers.length > 0,
    done = answers.length === 2
  const film = critique || (anatomy && second)
  const source = useMemo(
    () => (critique ? variant(e, chart, problem) : example(e, chart)),
    [chart, e, problem, critique],
  )
  const names = e.landmarks.map((x) => String(x[0]))
  const goal = anatomy
    ? names[pin]
    : critique
      ? errors[problem - 1]
      : 'Explain the view, check comfort and ask for consent.'
  const knee = e.id === 'knee-ap' || e.id === 'knee-lat'
  const next = anatomy
    ? names[(pin + 1) % 3]
    : critique
      ? fixes[problem - 1]
      : knee
        ? 'AP knee → Lateral knee'
        : e.name
  const options = anatomy
    ? names
    : critique
      ? second
        ? fixes
        : errors
      : second
        ? knee
          ? ['AP knee → Lateral knee', 'Lateral knee → AP knee', 'PA wrist → AP knee']
          : [
              e.name,
              ...shuffle(
                exams.filter((x) => x.id !== e.id && x.region === e.region).map((x) => x.name),
              ).slice(0, 3),
              ...exams.filter((x) => x.region !== e.region).map((x) => x.name),
            ].slice(0, 4)
        : [
            goal,
            'Begin positioning without checking consent.',
            'Promise that the position cannot hurt.',
          ]
  const hint = critique
    ? [
        e.errors[0],
        'The restricted field removes part of the anatomy.',
        'Movement softens cortical detail.',
      ][problem - 1]
    : anatomy
      ? 'Compare the marked locations with the anatomy overlay.'
      : e.alternative
  const reply = (v: boolean) => {
    set([...answers, v])
    if (second) record((Number(v) + Number(answers[0])) * 50, goal + ' · ' + next + ' ' + hint)
  }
  return (
    <div className="challenge">
      <div className="kicker">
        {mode} · {done ? 'Review' : second ? '2 of 2' : '1 of 2'}
      </div>
      <h2>
        {anatomy
          ? second
            ? 'Radiograph landmark'
            : '3D landmark'
          : critique
            ? 'Review the exposure'
            : 'Adult referral'}
      </h2>
      {film && (
        <div className="challenge-film">
          <Rendered e={e} a={source} c={chart} quiz={anatomy ? (pin + 1) % 3 : -1} />
        </div>
      )}
      {!anatomy && !critique && (
        <p>
          {e.indications} The patient asks, “Can we stop if it hurts?” The training request specifies{' '}
          {knee
            ? 'a frontal knee view followed by a side view'
            : (e.batch ? e.alias + ' · ' + beamText(e) + ' · ' : '') +
              e.ray.toLowerCase() +
              ' imaging of the ' +
              (e.region === 'fingers' ? e.alias : e.region)}
          .
        </p>
      )}
      {done ? (
        <>
          <h3>{answers.filter(Boolean).length} of 2 correct</h3>
          <p>
            {answers[0] ? '✓' : '✗'} {goal}
          </p>
          <p>
            {answers[1] ? '✓' : '✗'} {next}
          </p>
          <p>{hint}</p>
          <button className="solid" onClick={() => learn({ opened: true })}>
            Choose another activity
          </button>
        </>
      ) : (
        <>
          <p>
            {anatomy
              ? 'Identify the point marked with a question mark.'
              : critique
                ? second
                  ? 'Which change addresses the main error?'
                  : 'What is the main error?'
                : second
                  ? 'Which view or sequence matches this request?'
                  : 'How would you respond?'}
          </p>
          <Question
            key={answers.length}
            options={options}
            answer={second ? next : goal}
            respond={reply}
          />
        </>
      )}
      {a && <small>Provisional teaching exercise · No patient data</small>}
    </div>
  )
}
function Cards({ e }: { e: Exam }) {
  const { deck, record } = useLearn()
  const cards = [
    ['Where is the central ray directed?', e.entry],
    ['What beam angle is used?', beamText(e)],
    ['What is the exercise SID?', e.sid + ' cm'],
    ['Which target landmark is marked?', String(e.landmarks[0][0])],
  ]
  const [shown, show] = useState(false),
    [now, time] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => time(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])
  const id = (i: number) => e.id + '-' + i
  const due = cards.map((_, i) => deck[id(i)]?.due ?? 0)
  const i = due.findIndex((t) => t <= now)
  function rate(ok: boolean) {
    record(ok ? 100 : 0, cards[i].join(' '), [], id(i))
    show(false)
    time(Date.now())
  }
  return (
    <div className="challenge">
      <span className="kicker">Flashcards · {e.name}</span>
      {i < 0 ? (
        <>
          <h2>Review complete</h2>
          <p>Next card due {new Date(Math.min(...due)).toLocaleString()}.</p>
          <button className="action" onClick={() => learn({ opened: true })}>
            Choose another activity
          </button>
        </>
      ) : (
        <>
          <h2>{cards[i][0]}</h2>
          <p>{due.filter((t) => t <= now).length} due · Provisional reference</p>
          {shown ? (
            <>
              <p className="coach">{cards[i][1]}</p>
              <div className="answers">
                <button onClick={() => rate(false)}>Again · 10 min</button>
                <button onClick={() => rate(true)}>Remembered</button>
              </div>
            </>
          ) : (
            <button className="solid" onClick={() => show(true)}>
              Reveal answer
            </button>
          )}
        </>
      )}
    </div>
  )
}
export function Activity() {
  const { e } = useRoom().study!
  const { mode } = useLearn()
  return mode === 'Flashcards' ? (
    <Cards key={e.id} e={e} />
  ) : (
    <Challenge key={mode! + e.id} e={e} mode={mode!} />
  )
}
export function ResultTools() {
  const last = useLearn((s) => s.log[0])
  const { mode, expired } = useLearn()
  return (
    <>
      {last &&
        createPortal(
          <article className="print-result">
            <h1>PosiRad 3D · {last.mode}</h1>
            <h2>
              {nameOf(last.exam)} · {last.result}/100
            </h2>
            <p>
              {new Date(last.when).toLocaleString()} · {last.seconds} s
            </p>
            <p>{last.summary}</p>
            {last.rows.map((r) => (
              <section key={r.name}>
                <b>
                  {r.name} · {r.points}/{r.max}
                </b>
                {r.points < r.max && <div>{r.note}</div>}
              </section>
            ))}
            <p>Synthetic training exercise · Provisional rubric · For supervised learning only</p>
          </article>,
          document.body,
        )}
      <div className="results-tools">
        <span>
          {mode ?? 'Open lab'} {expired ? '· Time elapsed' : ''}
        </span>
        <button onClick={() => window.print()}>
          <Printer size={15} /> Print my result
        </button>
      </div>
    </>
  )
}
