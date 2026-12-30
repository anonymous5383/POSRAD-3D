import { useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { beamText, type Chart, type Exam } from '../data/exams'

export function PositioningCard({ exam, chart }: { exam: Exam; chart: Chart }) {
  const [print, setPrint] = useState(false)
  function printCard() {
    flushSync(() => setPrint(true))
    window.print()
    setPrint(false)
  }
  return (
    <>
      <button className="action" onClick={printCard}>
        Print positioning card
      </button>
      {print &&
        createPortal(
          <article className="print-result">
            <h1>{exam.name}</h1>
            <p>RadPos Simulator · A virtual radiography positioning lab</p>
            <section>
              <h2>Position</h2>
              <p>
                {exam.posture} · {exam.position}
              </p>
              <p>
                {exam.support}. {exam.breath}.
              </p>
            </section>
            <section>
              <h2>Beam and coverage</h2>
              <p>
                {exam.ray} · {beamText(exam)} · {exam.sid} cm SID
              </p>
              <p>
                {exam.entry} {exam.borders} Use the {exam.side} marker.
              </p>
            </section>
            <section>
              <h2>Image review</h2>
              <ul>
                {exam.criteria.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
            <section>
              <h2>Teaching settings</h2>
              <p>
                {exam.positioningOnly
                  ? exam.tech
                  : `${chart.source} · ${chart.kv} kVp · ${chart.mas} mAs`}
              </p>
              <p>{exam.precaution}</p>
            </section>
            <p>Positioning source · {exam.source}</p>
          </article>,
          document.body,
        )}
    </>
  )
}

const terms = [
  [
    'AEC',
    'Automatic exposure control. The simulator approximates the selected chambers against field coverage.',
  ],
  ['AP', 'Anteroposterior. The beam enters anteriorly and exits posteriorly.'],
  [
    'Central ray',
    'The central axis of the beam. Evaluate both its direction and its anatomical centring.',
  ],
  ['Collimation', 'Restricting the X-ray field to the required anatomy.'],
  [
    'Decubitus',
    'A lying position. In a horizontal-beam view, the named side is generally the side down.',
  ],
  ['DI', 'Deviation index. The simulator derives a relative teaching index from its synthetic signal.'],
  ['EI', 'Exposure index. In this simulator it is normalised to an example signal.'],
  ['Grid', 'A device that reduces scatter reaching the detector. Alignment affects its transmission.'],
  ['IR', 'Image receptor, the detector or cassette used for the projection.'],
  ['kVp', 'Peak tube potential. It affects beam energy and penetration.'],
  ['mAs', 'Tube current multiplied by exposure time.'],
  ['OID', 'Object-to-image distance. It influences magnification and sharpness.'],
  ['PA', 'Posteroanterior. The beam enters posteriorly and exits anteriorly.'],
  ['SID', 'Source-to-image distance, measured from the focal spot to the detector plane.'],
  ['SOD', 'Source-to-object distance, measured from the focal spot to the anatomy.'],
]
export function Glossary() {
  const [query, search] = useState('')
  const matches = terms.filter(([term, meaning]) =>
    (term + ' ' + meaning).toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <div className="classroom">
      <label>
        Search glossary{' '}
        <input type="search" value={query} onChange={(event) => search(event.target.value)} />
      </label>
      {!matches.length && <p role="status">No matching terms.</p>}
      <dl>
        {matches.map(([term, meaning]) => (
          <div key={term}>
            <dt>
              <strong>{term}</strong>
            </dt>
            <dd>{meaning}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
