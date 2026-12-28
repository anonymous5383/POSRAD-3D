import { useState } from 'react'
import { studyGroups } from '../data/studies'
import { exams } from '../data/exams'
import { useRoom } from '../store/room'

export function SpecialStudies({ close }: { close: () => void }) {
  const [groupName, selectGroup] = useState(studyGroups[0].title)
  const [query, search] = useState('')
  const group = studyGroups.find((item) => item.title === groupName) ?? studyGroups[0]
  const filtered = group.studies.filter((item) =>
    item.title.toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <div className="classroom">
      <p>
        Use these simulation-only cards to rehearse the workflow and discuss the review question with an
        instructor.
      </p>
      <label>
        Study group{' '}
        <select
          value={groupName}
          onChange={(event) => {
            selectGroup(event.target.value)
            search('')
          }}
        >
          {studyGroups.map((item) => (
            <option key={item.title}>{item.title}</option>
          ))}
        </select>
      </label>
      <label>
        Find a study{' '}
        <input type="search" value={query} onChange={(event) => search(event.target.value)} />
      </label>
      <p>{group.context}</p>
      {filtered.length === 0 && <p role="status">No studies in this group match your search.</p>}
      {filtered.map((item) => {
        const comparison = exams.find((exam) => exam.id === item.related)
        return (
          <details key={item.title}>
            <summary>{item.title}</summary>
            <p>{item.setup}</p>
            <details>
              <summary>Review the setup</summary>
              <p>{item.review}</p>
            </details>
            {comparison && (
              <button
                className="action"
                onClick={() => {
                  close()
                  useRoom.getState().start(comparison)
                }}
              >
                Open comparison · {comparison.name}
              </button>
            )}
          </details>
        )
      })}
      <p>
        <a href={group.source} target="_blank" rel="noreferrer">
          {group.sourceLabel}
        </a>
      </p>
    </div>
  )
}
