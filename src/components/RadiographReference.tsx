import { useEffect, useState, type ReactNode } from 'react'
import type { Exam } from '../data/exams'

type Entry = {
  id: string
  examination: string
  projection: string
  side: string
  expectedFileName: string
  contributor: string
  source: string
}

export function RadiographReference({ e, warning, fallback }: { e: Exam; warning?: string; fallback?: ReactNode }) {
  const [entry, setEntry] = useState<Entry | null>(null)
  const [src, setSrc] = useState<string | null>(null)
  const [index, setIndex] = useState(0)
  const [missing, setMissing] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [brightness, setBrightness] = useState(100)
  const [contrast, setContrast] = useState(100)
  useEffect(() => {
    let active = true
    setSrc(null)
    setIndex(0)
    setMissing(false)
    setZoom(1)
    fetch('/radiographs/manifest.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((items: Entry[]) => {
        if (!active) return
        const found = items.find((item) => item.id === e.id) ?? null
        setEntry(found)
        if (!found) setMissing(true)
      })
      .catch(() => { if (active) { setEntry(null); setMissing(true) } })
    return () => { active = false }
  }, [e.id])
  const extensions = ['jpg', 'jpeg', 'png']
  const stem = entry?.expectedFileName.replace(/\.(jpg|jpeg|png)$/i, '')
  const candidates = stem ? extensions.map((ext) => `/radiographs/${stem}.${ext}`) : []
  if (!entry || missing) return fallback ?? <div className="radiograph-missing">No radiograph added for this projection yet</div>
  return (
    <section className="radiograph-reference" aria-label="Provided radiograph">
      {warning && <div className="motion-warning" role="alert">{warning}</div>}
      {src ? (
        <>
          <div className="radiograph-frame">
            <img
              src={src}
              alt={`${entry.examination} ${entry.projection} radiograph`}
              style={{ transform: `scale(${zoom})`, filter: `brightness(${brightness}%) contrast(${contrast}%)` }}
            />
          </div>
          <div className="radiograph-controls">
            <label>Zoom <input aria-label="Radiograph zoom" type="range" min="0.5" max="3" step="0.1" value={zoom} onChange={(ev) => setZoom(+ev.target.value)} /></label>
            <label>Brightness <input aria-label="Radiograph brightness" type="range" min="50" max="180" value={brightness} onChange={(ev) => setBrightness(+ev.target.value)} /></label>
            <label>Contrast <input aria-label="Radiograph contrast" type="range" min="50" max="200" value={contrast} onChange={(ev) => setContrast(+ev.target.value)} /></label>
          </div>
        </>
      ) : (
        <div className="radiograph-missing">
          No radiograph added for this projection yet
          {candidates[index] && <img src={candidates[index]} alt="" onLoad={(ev) => setSrc(ev.currentTarget.src)} onError={() => index + 1 < candidates.length ? setIndex(index + 1) : setMissing(true)} />}
        </div>
      )}
      <div className="radiograph-credit">
        <b>{entry.examination} · {entry.projection}{entry.side ? ` · ${entry.side}` : ''}</b>
        {entry.contributor && <span>Contributor: {entry.contributor}</span>}
        {entry.source && <a href={entry.source} target="_blank" rel="noreferrer">Source</a>}
      </div>
    </section>
  )
}
