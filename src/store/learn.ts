import { create } from 'zustand'
import { useRoom } from './room'
import { exams, beamText, example, getChart, type Exam } from '../data/exams'
import { score, type Row } from '../utils/scoring'
import { alignment } from '../utils/imaging/model'
export const modes = [
  'Guided',
  'Practice',
  'OSCE',
  'Image critique',
  'Anatomy quiz',
  'Scenario',
  'Flashcards',
] as const
export type Mode = (typeof modes)[number]
export type Entry = {
  id: string
  when: number
  exam: string
  mode: Mode | 'Open lab'
  result: number
  seconds: number
  rows: Row[]
  summary: string
}
type Deck = Record<string, { due: number; level: number }>
type Saved = { log: Entry[]; deck: Deck }
const key = 'posirad-learning-1'
function read(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (Array.isArray(s?.log) && s.deck) return s
  } catch {}
  return { log: [], deck: {} }
}
export const interval = (level: number, known: boolean, now: number) => {
  const next = known ? Math.min(level + 1, 5) : 0
  return {
    level: next,
    due: now + [600000, 86400000, 259200000, 604800000, 1209600000, 2592000000][next],
  }
}
export const pick = (n: number) => Math.floor(Math.random() * n)
interface State extends Saved {
  mode: Mode | null
  opened: boolean
  started: number
  until: number
  finished: boolean
  expired: boolean
  step: number
  session: number
  pin: number
  problem: number
  warning: boolean
  record: (result: number, summary: string, rows?: Row[], card?: string) => void
}
export const useLearn = create<State>((set, get) => ({
  ...read(),
  mode: null,
  opened: false,
  started: Date.now(),
  until: 0,
  finished: false,
  expired: false,
  step: 0,
  session: 0,
  pin: 0,
  problem: 0,
  warning: false,
  record: (result, summary, rows = [], card) => {
    const { study } = useRoom.getState(),
      { log, mode, deck, started } = get()
    if (!study) return
    const when = Date.now(),
      entry: Entry = {
        when,
        id: crypto.randomUUID(),
        mode: mode ?? 'Open lab',
        exam: study.e.id,
        result,
        seconds: Math.max(0, Math.round((when - started) / 1000)),
        rows,
        summary,
      }
    const saved = {
      log: [entry, ...log].slice(0, 1000),
      deck: card ? { ...deck, [card]: interval(deck[card]?.level ?? 0, result === 100, when) } : deck,
    }
    let warning = false
    try {
      localStorage.setItem(key, JSON.stringify(saved))
    } catch {
      warning = true
    }
    set({ ...saved, warning, started: when })
  },
}))
export const learn = useLearn.setState
export const noHints = (mode: Mode | null) => mode === 'Practice' || mode === 'OSCE'
export function launch(mode: Mode, e: Exam, minutes = 5) {
  const room = useRoom.getState()
  room.start(e)
  const t = Date.now()
  learn({
    mode,
    opened: false,
    started: t,
    until: mode === 'OSCE' ? t + minutes * 60000 : 0,
    finished: false,
    expired: false,
    step: 0,
    session: t,
    pin: pick(3),
    problem: 1 + pick(3),
  })
  if (noHints(mode)) {
    room.display({ showLabels: false })
    room.change({
      tilt: 0,
      swing: 0,
      across: 0,
      along: 0,
      width: 22,
      height: 26,
      size: 4,
      landscape: false,
      grid: 'None',
      marker: null,
    })
    room.update({ part: 0, kv: 75, mas: 6, x: 0, rotation: 0 })
  } else if (mode !== 'Guided') {
    room.update(example(e, getChart(e)))
    room.display({ showLabels: mode === 'Anatomy quiz' })
  }
}
import {poseProjection} from '../scenes/poseProjection'
import {patientPoseController} from './patientPose'
export function finish(expired = false) {
  const room = useRoom.getState(),
    s = room.study,
    l = useLearn.getState()
  if (!s || s.review || l.finished) return
  const r = score(s.e, s.a, s.chart)
  const miss = r.rows
    .filter((v) => v.points < v.max)
    .sort((a, b) => b.max - b.points - (a.max - a.points))
  const message = (expired ? 'Time elapsed. ' : '') + (miss[0]?.note ?? 'All practice targets met.')
  l.record(r.total, message, r.rows)
  learn({ expired, finished: l.mode === 'OSCE' })
  const capture=room.patient && patientPoseController.rig.root.parent ? poseProjection(room.data.plane) : undefined
  room.display({ review: s.a, capture })
}
useRoom.subscribe((s, prev) => {
  if (
    s.study?.e !== prev.study?.e ||
    (s.revision !== prev.revision &&
      s.study &&
      s.study.chart !== prev.study?.chart &&
      s.study.a !== prev.study?.a)
  ) {
    learn({ mode: null, started: Date.now(), finished: false, expired: false, step: 0 })
  }
})
export function coaching() {
  const { study } = useRoom.getState()
  const { e, a, chart } = study!
  const { dx, dy, error, g } = alignment(e, a)
  const move = (n: number, neg: string, pos: string) =>
    Math.abs(n) < 0.1 ? '' : (n > 0 ? neg : pos) + ' ' + Math.abs(n).toFixed(1) + ' cm'
  return [
    [
      'Posture',
      e.posture + ' · ' + e.position,
      'The projection depends on which surface faces the detector.',
    ],
    [
      'Align the part',
      e.parameter + ' ' + e.part + e.units + '. Set patient rotation and added gap to zero.',
      e.errors[0],
    ],
    [
      'Centre the ray',
      e.entry +
        ' ' +
        (error < 0.1
          ? 'On target.'
          : 'Move the patient on the map ' + move(dx, '←', '→') + ' ' + move(dy, '↓', '↑')),
      'Tube and detector centres can coincide while the anatomical target remains off axis.',
    ],
    [
      'Prepare',
      e.support + '. Complete the safety checks. ' + e.breath + '.',
      'Preparation reduces avoidable motion and repeat exposures.',
    ],
    [
      'Equipment',
      e.sid +
        ' cm SID · ' +
        beamText(e) +
        ' · ' +
        e.receptor +
        ' · ' +
        (e.grid ? 'grid' : 'no grid') +
        '. Place the ' +
        e.side +
        ' marker inside the field. ' +
        e.borders,
      'A tight field helps limit unnecessary exposure. Current field ' +
        g.spanX.toFixed(1) +
        ' × ' +
        g.spanY.toFixed(1) +
        ' cm.',
    ],
    [
      'Expose and review',
      e.positioningOnly
        ? e.tech
        : chart.source +
          ' · ' +
          chart.kv +
          ' kVp · ' +
          chart.mas +
          ' mAs. Check the chart source, then expose.',
      e.criteria.join('. '),
    ],
  ]
}
export function nameOf(id: string) {
  return exams.find((e) => e.id === id)?.name ?? id
}
export function csv(log: Entry[]) {
  return [
    ['Date', 'Examination', 'Mode', 'Score', 'Seconds', 'Feedback'],
    ...log.map((r) => [
      new Date(r.when).toISOString(),
      nameOf(r.exam),
      r.mode,
      r.result,
      r.seconds,
      r.summary,
    ]),
  ]
    .map((row) => row.map((s) => '"' + String(s).replaceAll('"', '""') + '"').join(','))
    .join('\r\n')
}
