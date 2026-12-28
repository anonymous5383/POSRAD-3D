import type { Part } from '../utils/imaging/model'
import { protocols, offset, type Setup } from './exam'

// These are mesh illustrations for positioning practice, with arbitrary grayscale
// values. They are neither reconstructed CT measurements nor calibrated HU.
export const resolution = 432
export type WindowMode = 'Standard' | 'Bone' | 'Lung'
const N = resolution
function mapping(s: Setup) {
  const p = protocols[s.region]
  const scale = N / p.field
  return {
    scale: scale * 10,
    cx: N / 2 + scale * s.x * (s.feet ? -1 : 1),
    cy: N / 2 + scale * (p.origin + offset(s)),
    cz: N / 2 - scale * s.height,
  }
}
export function scout(parts: Part[], s: Setup) {
  const { scale, cx, cy } = mapping(s)
  const density = new Float32Array(N * N)
  const depth = new Float32Array(N * N)
  // Integrating the signed depth of projected triangles gives approximate
  // thickness without displaying the triangulation of the anatomy meshes.
  for (const { vertices: v, indices: t, kind } of parts) {
    const weight =
      kind === 'bone'
        ? 2.5
        : kind === 'skin'
          ? 0.27
          : kind === 'air'
            ? -0.26
            : kind === 'vessel'
              ? 0.24
              : 0.12
    let first = N,
      last = -1
    for (let k = 0; k < t.length; k += 3) {
      const a = t[k] * 3,
        b = t[k + 1] * 3,
        c = t[k + 2] * 3
      const x = cx + v[a] * scale,
        y = cy - v[a + 1] * scale
      const u = (v[b] - v[a]) * scale,
        w = (v[a + 1] - v[b + 1]) * scale
      const q = (v[c] - v[a]) * scale,
        r = (v[a + 1] - v[c + 1]) * scale
      const det = u * r - w * q
      if (Math.abs(det) < 0.00001) continue
      const xmin = Math.max(0, Math.ceil(x + Math.min(0, u, q))),
        xmax = Math.min(N - 1, Math.floor(x + Math.max(0, u, q)))
      const ymin = Math.max(0, Math.ceil(y + Math.min(0, w, r))),
        ymax = Math.min(N - 1, Math.floor(y + Math.max(0, w, r)))
      if (ymin > ymax || xmin > xmax) continue
      first = Math.min(first, ymin)
      last = Math.max(last, ymax)
      const z = v[a + 2],
        dz1 = v[b + 2] - z,
        dz2 = v[c + 2] - z,
        sign = Math.sign(det)
      for (let j = ymin; j <= ymax; j++)
        for (let i = xmin; i <= xmax; i++) {
          const e = ((i - x) * r - (j - y) * q) / det,
            f = ((j - y) * u - (i - x) * w) / det
          if (e >= 0 && f >= 0 && e + f < 1) depth[j * N + i] += sign * (z + dz1 * e + dz2 * f)
        }
    }
    for (let i = first * N; i < (last + 1) * N; i++) {
      density[i] += Math.abs(depth[i]) * weight
      depth[i] = 0
    }
  }
  const out = new Uint8ClampedArray(N * N)
  for (let i = 0; i < out.length; i++)
    out[i] = 6 + 243 * (1 - Math.exp(-Math.max(0, density[i]) * 0.108))
  return out
}
const layer = ['skin', 'air', 'gas', 'organ', 'heart', 'vessel', 'airway', 'bone']
const grays = {
  Standard: [81, 20, 12, 110, 123, 147, 16, 202],
  Bone: [44, 18, 15, 65, 74, 85, 12, 153],
  Lung: [156, 55, 11, 175, 170, 202, 23, 234],
}
export function axial(parts: Part[], s: Setup, level: number, window: WindowMode) {
  const { scale, cx, cz } = mapping(s)
  const plane = (level + protocols[s.region].origin + offset(s)) / 10
  const out = new Uint8ClampedArray(N * N).fill(5)
  const rows = Array.from({ length: N }, () => [] as number[])
  const sorted = parts.slice().sort((a, b) => layer.indexOf(a.kind) - layer.indexOf(b.kind))
  for (const { vertices: v, indices: t, kind } of sorted) {
    const val = grays[window][layer.indexOf(kind)] ?? 99
    let first = N,
      last = -1
    // Intersect all triangles with this transverse plane and fill contour
    // spans using even/odd crossings. Preserve openings in each separate part.
    for (let k = 0; k < t.length; k += 3) {
      const a = t[k] * 3,
        b = t[k + 1] * 3,
        c = t[k + 2] * 3
      const i = v[a + 1] >= plane,
        j = v[b + 1] >= plane,
        l = v[c + 1] >= plane
      if (i === j && j === l) continue
      const p = i === j ? c : i === l ? b : a,
        q = p === a ? b : a,
        r = p === c ? b : c
      const f = (plane - v[p + 1]) / (v[q + 1] - v[p + 1]),
        g = (plane - v[p + 1]) / (v[r + 1] - v[p + 1])
      const x = cx + scale * (v[p] + f * (v[q] - v[p])),
        y = cz - scale * (v[p + 2] + f * (v[q + 2] - v[p + 2]))
      const x2 = cx + scale * (v[p] + g * (v[r] - v[p])),
        y2 = cz - scale * (v[p + 2] + g * (v[r + 2] - v[p + 2]))
      const start = Math.max(0, Math.ceil(Math.min(y, y2))),
        end = Math.min(N, Math.ceil(Math.max(y, y2)))
      if (end <= start) continue
      first = Math.min(first, start)
      last = Math.max(last, end - 1)
      for (let row = start; row < end; row++) rows[row].push(x + ((x2 - x) * (row - y)) / (y2 - y))
    }
    for (let y = first; y <= last; y++) {
      const cuts = rows[y].sort((a, b) => a - b)
      for (let k = 1; k < cuts.length; k += 2) {
        const x0 = Math.max(0, Math.ceil(cuts[k - 1])),
          x1 = Math.min(N - 1, Math.floor(cuts[k]))
        if (x1 < x0) continue
        out.fill(val, y * N + x0, y * N + x1 + 1)
        if (kind === 'bone') {
          const edge = window === 'Bone' ? 238 : 255
          out[y * N + x0] = edge
          out[y * N + x1] = edge
        }
      }
      cuts.length = 0
    }
  }
  const image = out.slice()
  for (let i = N + 1; i < out.length - N - 1; i++) {
    const v = out[i]
    image[i] = (v * 4 + out[i - 1] + out[i + 1] + out[i - N] + out[i + N]) / 8
    if (v === grays[window][7] && (out[i - N] < v || out[i + N] < v)) image[i] = 237
  }
  return image
}
