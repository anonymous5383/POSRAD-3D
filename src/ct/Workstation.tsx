import { useEffect, useMemo, useRef } from 'react'
import { axial, resolution, scout, type WindowMode } from './images'
import { protocols, lastSlice, sliceLevel, type Range, type Setup } from './exam'
import type { Part } from '../utils/imaging/model'

function ImagePanel({
  data,
  label,
  markers,
}: {
  data: Uint8ClampedArray
  label: string
  markers: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!.getContext('2d')!,
      im = c.createImageData(resolution, resolution)
    for (let i = 0; i < data.length; i++) {
      im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = data[i]
      im.data[i * 4 + 3] = 255
    }
    c.putImageData(im, 0, 0)
  }, [data])
  return (
    <>
      <canvas ref={ref} width={resolution} height={resolution} aria-label={label} />
      <span className="ct-marker ct-r">R</span>
      <span className="ct-marker ct-l">L</span>
      {markers && (
        <>
          <span className="ct-marker ct-a">A</span>
          <span className="ct-marker ct-p">P</span>
        </>
      )}
    </>
  )
}
export function Workstation({
  parts,
  setup,
  range,
  index,
  mode,
  review,
  seek,
}: {
  parts: Part[]
  setup: Setup
  range: Range
  index: number
  mode: WindowMode
  review: boolean
  seek: (index: number) => void
}) {
  const projection = useMemo(() => scout(parts, setup), [parts, setup])
  const level = sliceLevel(range, index)
  const slice = useMemo(
    () => (review ? axial(parts, setup, level, mode) : null),
    [parts, setup, level, mode, review],
  )
  const { field, name } = protocols[setup.region]
  const top = (mm: number) => 50 - (mm * 100) / field + '%'
  const total = lastSlice(range)
  return (
    <div className={'ct-workstation' + (review ? ' reviewing' : '')}>
      {slice && (
        <div
          className="ct-film"
          onWheel={(e) => seek(Math.max(0, Math.min(total, index + Math.sign(e.deltaY))))}
        >
          <ImagePanel data={slice} label={name + ' simulated axial slice'} markers />
          <div className="ct-label">
            {name.toUpperCase()} · AXIAL
            <br />
            {mode} · {index + 1} / {total + 1}
          </div>
          <div className="ct-caption">{level} mm</div>
        </div>
      )}
      <div className="ct-film ct-scout">
        <ImagePanel data={projection} label={name + ' simulated AP scout'} markers={false} />
        <div className="ct-label">AP SCOUT</div>
        <div className="ct-zone" style={{ top: top(range.upper), bottom: top(-range.lower) }} />
        {review && <div className="ct-slice-line" style={{ top: top(level) }} />}
        {!review && <div className="ct-caption">{range.upper - range.lower} mm</div>}
      </div>
      <p>Simulated anatomy · Educational use only</p>
    </div>
  )
}
