import { useState, type FormEvent } from 'react'
import { zipSync, strToU8 } from 'fflate'
import { exams } from '../data/exams'
import { downloadFile } from '../utils/download'

export function PositionAuthor() {
  const [status, setStatus] = useState('')
  async function author(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const id = String(data.get('id'))
    const title = String(data.get('title')).trim()
    const reference = String(data.get('reference')).trim()
    const positioning = String(data.get('position')).trim()
    const template = exams.find((exam) => exam.id === data.get('template'))
    const angle = Number(data.get('angle'))
    if (
      !template ||
      !title ||
      !positioning ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ||
      exams.some((exam) => exam.id === id) ||
      !Number.isFinite(angle) ||
      Math.abs(angle) > 45
    ) {
      setStatus('Enter a unique lowercase ID and the required positioning details.')
      return
    }
    try {
      if (new URL(reference).protocol !== 'https:') throw new Error()
    } catch {
      setStatus('Enter an HTTPS reference URL.')
      return
    }
    const draft = {
      ...template,
      id,
      name: title,
      alias: title,
      position: positioning,
      source: reference,
      angle,
      angleRange: [angle, angle],
      specialist: true,
      positioningOnly: true,
      sequence: undefined,
      tech: 'Draft positioning template. Exposure targets require clinical review.',
    }
    const bundle: Record<string, Uint8Array> = {
      [id + '.json']: strToU8(JSON.stringify(draft, null, 2)),
    }
    for (const [field, extension, limit] of [
      ['image', /\.(png|webp|jpe?g)$/i, 5_000_000],
      ['model', /\.(glb|bin)$/i, 12_000_000],
    ] as const) {
      const file = data.get(field)
      if (file instanceof File && file.size) {
        if (!extension.test(file.name) || file.size > limit) {
          setStatus('Choose a supported ' + field + ' file within the size limit.')
          return
        }
        bundle[field + file.name.slice(file.name.lastIndexOf('.')).toLowerCase()] = new Uint8Array(
          await file.arrayBuffer(),
        )
      }
    }
    const bytes = zipSync(bundle)
    downloadFile(id + '-draft.zip', new Uint8Array(bytes).buffer, 'application/zip')
    setStatus(
      'Draft downloaded for instructor review. Template landmarks, field and anatomy need verification before a build includes it.',
    )
  }

  return (
    <details>
      <summary>Author a position draft</summary>
      <form onSubmit={author}>
        <p>Use a template to export JSON and optional licensed assets for review.</p>
        <label>
          Template{' '}
          <select name="template">
            {exams.map((exam) => (
              <option key={exam.id} value={exam.id}>
                {exam.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Unique ID <input name="id" placeholder="example-view" required maxLength={70} />
        </label>
        <label>
          View name <input name="title" required maxLength={120} />
        </label>
        <label>
          Positioning instructions <textarea name="position" required maxLength={1200} />
        </label>
        <label>
          Central ray tilt in degrees{' '}
          <input name="angle" type="number" min="-45" max="45" step="0.1" defaultValue="0" required />
        </label>
        <label>
          Reference URL <input name="reference" type="url" required />
        </label>
        <label>
          Reference image, up to 5 MB <input name="image" type="file" accept=".png,.webp,.jpg,.jpeg" />
        </label>
        <label>
          Model, up to 12 MB <input name="model" type="file" accept=".glb,.bin" />
        </label>
        <button className="action">Download position draft</button>
        <p role="status">{status}</p>
      </form>
    </details>
  )
}
