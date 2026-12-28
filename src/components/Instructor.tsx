import { createPortal, flushSync } from 'react-dom'
import { downloadFile } from '../utils/download'
import { PositionAuthor } from './PositionAuthor'
import { useState, type FormEvent } from 'react'
import { exams } from '../data/exams'
import { launch, nameOf, useLearn, type Entry } from '../store/learn'

type Assignment = { version: 1; id: string; classroom: string; exam: string; deadline: string }
type Report = { version: 1; assignment: string; learner: string; attempts: Entry[] }
const key = 'posirad-classroom-1'
const knownExam = (id: string) => exams.some((e) => e.id === id)
const validText = (s: unknown): s is string => typeof s === 'string' && s.length > 0 && s.length < 150
function isAssignment(x: unknown): x is Assignment {
  if (!x || typeof x !== 'object') return false
  const a = x as Assignment
  return (
    a.version === 1 &&
    validText(a.id) &&
    validText(a.classroom) &&
    validText(a.exam) &&
    knownExam(a.exam) &&
    typeof a.deadline === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(a.deadline) &&
    Number.isFinite(Date.parse(a.deadline))
  )
}
function isEntry(x: unknown): x is Entry {
  if (!x || typeof x !== 'object') return false
  const e = x as Entry
  return (
    validText(e.id) &&
    validText(e.exam) &&
    knownExam(e.exam) &&
    validText(e.mode) &&
    typeof e.summary === 'string' &&
    e.summary.length <= 1200 &&
    Number.isFinite(e.when) &&
    Math.abs(e.when) < 8.64e15 &&
    Number.isFinite(e.seconds) &&
    e.seconds >= 0 &&
    Number.isFinite(e.result) &&
    e.result >= 0 &&
    e.result <= 100 &&
    Array.isArray(e.rows) &&
    e.rows.length <= 30 &&
    e.rows.every(
      (r) =>
        r &&
        validText(r.name) &&
        Number.isFinite(r.points) &&
        Number.isFinite(r.max) &&
        r.max >= r.points &&
        r.points >= 0,
    )
  )
}
function isReport(x: unknown): x is Report {
  if (!x || typeof x !== 'object') return false
  const r = x as Report
  return (
    r.version === 1 &&
    validText(r.assignment) &&
    validText(r.learner) &&
    Array.isArray(r.attempts) &&
    r.attempts.length > 0 &&
    r.attempts.length <= 1000 &&
    r.attempts.every(isEntry)
  )
}
function load(): { assignments: Assignment[]; reports: Report[] } {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}')
    return {
      assignments: Array.isArray(saved.assignments) ? saved.assignments.filter(isAssignment) : [],
      reports: Array.isArray(saved.reports) ? saved.reports.filter(isReport) : [],
    }
  } catch {
    return { assignments: [], reports: [] }
  }
}

function readLearnerAssignment(): Assignment | undefined {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('posirad-current-assignment') ?? 'null')
    if (isAssignment(value)) return value
  } catch {}
}

export function Instructor({ close }: { close: () => void }) {
  const [data, setData] = useState(load)
  const [selected, select] = useState('')
  const [incoming, setIncoming] = useState<Assignment | undefined>(readLearnerAssignment)
  const [learner, setLearner] = useState('')
  const [message, setMessage] = useState('')
  const [print, setPrint] = useState(false)
  const [ranked, setRanked] = useState(false)
  const log = useLearn((s) => s.log)
  const assignment = data.assignments.find((a) => a.id === selected) ?? data.assignments[0]
  const reports = data.reports.filter((r) => r.assignment === assignment?.id)
  const attempts = reports.flatMap((r) => r.attempts)
  const errors = new Map<string, number>()
  for (const attempt of attempts)
    for (const row of attempt.rows) {
      if (row.points < row.max) errors.set(row.name, (errors.get(row.name) ?? 0) + 1)
    }
  const mostCommon = [...errors].sort((a, b) => b[1] - a[1])[0]
  const average = attempts.length
    ? Math.round(attempts.reduce((sum, a) => sum + a.result, 0) / attempts.length)
    : null
  const minutes = Math.round(attempts.reduce((sum, a) => sum + a.seconds, 0) / 60)

  function save(next: typeof data) {
    localStorage.setItem(key, JSON.stringify(next))
    setData(next)
  }

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const next = {
      version: 1 as const,
      id: crypto.randomUUID(),
      classroom: String(form.get('classroom')).trim(),
      exam: String(form.get('exam')),
      deadline: String(form.get('deadline')),
    }
    try {
      if (!isAssignment(next)) throw new Error('Enter a class name, examination and deadline.')
      save({ ...data, assignments: [next, ...data.assignments] })
      select(next.id)
      setMessage('Assignment saved. Download its file to share with learners.')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not save the assignment.')
    }
  }

  async function importFile(file?: File) {
    if (!file) return
    try {
      if (file.size > 2_000_000) throw new Error('Select a file smaller than 2 MB.')
      const value: unknown = JSON.parse(await file.text())
      if (isAssignment(value)) {
        localStorage.setItem('posirad-current-assignment', JSON.stringify(value))
        setIncoming(value)
        setMessage('Assignment opened. Complete the exercise in Learn, then export a report.')
      } else if (isReport(value)) {
        const match = data.assignments.find((a) => a.id === value.assignment)
        if (!match || value.attempts.some((a) => a.exam !== match.exam))
          throw new Error('This report does not match a local assignment.')
        save({
          ...data,
          reports: [
            ...data.reports.filter(
              (r) => r.assignment !== value.assignment || r.learner !== value.learner,
            ),
            value,
          ],
        })
        select(match.id)
        setMessage('Report imported.')
      } else throw new Error('Choose a PosiRad assignment or report file.')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not open the file.')
    }
  }
  function exportReport() {
    if (!incoming || !validText(learner.trim())) return setMessage('Enter the agreed learner code.')
    const records = log.filter((a) => a.exam === incoming.exam && a.rows.length)
    if (!records.length)
      return setMessage('Complete an assessed exposure for the assigned exercise first.')
    const report: Report = {
      version: 1,
      assignment: incoming.id,
      learner: learner.trim(),
      attempts: records,
    }
    downloadFile('posirad-report.json', JSON.stringify(report), 'application/json')
    setMessage('Report downloaded. Share the file with your instructor.')
  }

  function exportClassCsv() {
    const fields = [['Learner code', 'Date', 'Examination', 'Score', 'Seconds']]
    for (const report of reports)
      for (const entry of report.attempts) {
        fields.push([
          report.learner,
          new Date(entry.when).toISOString(),
          nameOf(entry.exam),
          String(entry.result),
          String(entry.seconds),
        ])
      }
    const quote = (value: string) => {
      const safe = /^[\s]*[=+@-]/.test(value) ? "'" + value : value
      return '"' + safe.replaceAll('"', '""') + '"'
    }
    downloadFile(
      'posirad-class-progress.csv',
      fields.map((row) => row.map(quote).join(',')).join('\r\n'),
      'text/csv',
    )
  }

  function printClass() {
    flushSync(() => setPrint(true))
    window.print()
    setPrint(false)
  }

  return (
    <div className="classroom">
      <p>
        Use a learner code with no patient information. Class lists and reports are saved in this
        browser. Share assignment and report files through your usual classroom channel.
      </p>
      <form onSubmit={create}>
        <h3>Create a class assignment</h3>
        <label>
          Class name <input name="classroom" required maxLength={120} />
        </label>
        <label>
          Examination{' '}
          <select name="exam">
            {exams.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Deadline <input name="deadline" type="date" required />
        </label>
        <button className="action" type="submit">
          Save assignment
        </button>
      </form>
      <label>
        Open assignment or report file{' '}
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            void importFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </label>
      {incoming && (
        <section>
          <h3>{incoming.classroom}</h3>
          <p>
            {nameOf(incoming.exam)} · Due {incoming.deadline}
          </p>
          <label>
            Learner code{' '}
            <input value={learner} onChange={(e) => setLearner(e.target.value)} maxLength={80} />
          </label>
          <button
            className="action"
            onClick={() => {
              const exam = exams.find((item) => item.id === incoming.exam)
              if (exam) {
                close()
                launch('Practice', exam)
              }
            }}
          >
            Open assigned exercise
          </button>
          <button className="action" onClick={exportReport}>
            Export learner report
          </button>
        </section>
      )}
      {assignment && (
        <section>
          <h3>Class progress</h3>
          <label>
            Assignment{' '}
            <select value={assignment.id} onChange={(e) => select(e.target.value)}>
              {data.assignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.classroom} · {nameOf(a.exam)} · {a.deadline}
                </option>
              ))}
            </select>
          </label>
          <button
            className="action"
            onClick={() =>
              downloadFile('posirad-assignment.json', JSON.stringify(assignment), 'application/json')
            }
          >
            Download assignment
          </button>
          <p>
            {reports.length} submitted · {attempts.length} attempts · {minutes} minutes
            {average === null ? '' : ' · Mean ' + average + '%'}
          </p>
          {mostCommon && (
            <p>
              Most common error · {mostCommon[0]} ({mostCommon[1]})
            </p>
          )}
          <button className="action" disabled={!attempts.length} onClick={exportClassCsv}>
            Download progress CSV
          </button>
          <button className="action" disabled={!attempts.length} onClick={printClass}>
            Print or save report PDF
          </button>
          {print &&
            createPortal(
              <article className="print-result">
                <h1>{assignment.classroom}</h1>
                <p>
                  {nameOf(assignment.exam)} · Due {assignment.deadline}
                </p>
                <p>
                  {reports.length} submitted · {attempts.length} attempts · Mean {average}% · {minutes}{' '}
                  minutes
                </p>
                {reports.length > 0 && (
                  <label className="rank-control">
                    <input
                      type="checkbox"
                      checked={ranked}
                      onChange={(event) => setRanked(event.target.checked)}
                    />
                    Show class leaderboard
                  </label>
                )}
                {ranked && (
                  <ol>
                    {reports
                      .map((report) => ({
                        code: report.learner,
                        mean: Math.round(
                          report.attempts.reduce((total, a) => total + a.result, 0) /
                            report.attempts.length,
                        ),
                      }))
                      .sort((a, b) => b.mean - a.mean)
                      .map((item) => (
                        <li key={item.code}>
                          {item.code} · {item.mean}%
                        </li>
                      ))}
                  </ol>
                )}
                {mostCommon && <p>Most common error · {mostCommon[0]}</p>}
                <table>
                  <thead>
                    <tr>
                      <th>Learner code</th>
                      <th>Attempts</th>
                      <th>Mean score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((report) => (
                      <tr key={report.learner}>
                        <td>{report.learner}</td>
                        <td>{report.attempts.length}</td>
                        <td>
                          {Math.round(
                            report.attempts.reduce((sum, entry) => sum + entry.result, 0) /
                              report.attempts.length,
                          )}
                          %
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </article>,
              document.body,
            )}
        </section>
      )}
      <PositionAuthor />
      <p role="status">{message}</p>
    </div>
  )
}
