import { Matrix4, Vector3 } from 'three'
import { clamp, geometry, objectGeometry } from '../physics'
import type { Exam, Attempt, Chart } from '../../data/exams'
import { layer, sign, transform, sourceLocal, project, onField, type AnatomyOverride, type Part } from './model'
export interface Film {
  w: number
  h: number
  cm: number
  pixels: Float32Array
  mask: Uint8Array
  edge: Float32Array
  ratio: number
  di: number
  ei: number
  mas: number
  flip: boolean
}
export function exposure(e: Exam, a: Attempt, c: Chart) {
  const g = geometry(a.setup)
  if (e.positioningOnly) return { ratio: 1, mas: 0, di: 0, ei: 100, active: false }
  const auto = a.aec !== 'Manual'
  // Relative classroom response, anchored to the selected chart. The power law
  // approximates beam output and penetration, not detector calibration or dose.
  const k = (a.kv / c.kv) ** 4 * (e.sid / g.sid) ** 2
  const chambers =
    a.aec === 'Outer pair' ? [-0.24, 0.24] : [a.aec === 'Left' ? -0.24 : a.aec === 'Right' ? 0.24 : 0]
  const active = chambers.every((x) => onField(g, a.setup, { x: x * g.w, y: 0 }))
  const mas = auto ? clamp((c.mas / k) * (active ? 1 : 3), 0.1, 100) : a.mas
  const transmission = 1 - Math.min(0.98, g.gridShift * 0.65)
  const ratio = (mas / c.mas) * k * transmission
  // Unitless demonstration index, arbitrarily normalised to 100. DI is logarithmic.
  return { ratio, mas, di: 10 * Math.log10(ratio), ei: 100 * ratio, active }
}
// Two separable passes approximate detector blur. Horizontal movement is independent.
function filter(buf: Float32Array, w: number, h: number, rx: number, ry: number) {
  const temp = new Float32Array(buf.length),
    out = new Float32Array(buf.length)
  function pass(
    src: Float32Array,
    dst: Float32Array,
    n: number,
    lines: number,
    step: number,
    offset: number,
    r: number,
  ) {
    for (let y = 0; y < lines; y++) {
      const base = y * offset
      let sum = 0
      for (let i = -r; i < n; i++) {
        if (i + r < n) sum += src[base + (i + r) * step]
        if (i > r) sum -= src[base + (i - r - 1) * step]
        if (i >= 0) dst[base + i * step] = sum / (Math.min(n - 1, i + r) - Math.max(i - r, 0) + 1)
      }
    }
  }
  pass(buf, temp, w, h, 1, w, rx)
  pass(temp, out, h, w, w, 1, ry)
  return out
}
// Direct digitally reconstructed projection of a synthetic, multi-material surface patient.
// Rasterise perspective-correct entry and exit depths for every triangle. For a closed
// surface, the signed sum of depths is the ray path inside that structure, including
// disconnected intervals. There is no photograph, image library or 2D image warp.
export function render(e: Exam, a: Attempt, c: Chart, parts: Part[], resolution = 680, anatomy: Record<string, AnatomyOverride> = {}, includeNoise = true): Film {
  const s = a.setup,
    g = geometry(s),
    src = sourceLocal(g)
  const scale = resolution / Math.max(g.w, g.h)
  const w = Math.round(g.w * scale),
    h = Math.round(g.h * scale),
    N = w * h
  const posed = parts.some(p => p.group === 'posed')
  const tissue = new Float32Array(N),
    bone = new Float32Array(N),
    organs = new Float32Array(N)
  const work = new Float32Array(N),
    rim = new Float32Array(N)
  const pos = new Vector3(),
    u = new Vector3(),
    v = new Vector3(),
    normal = new Vector3()
  for (const p of parts) {
    const setting = anatomy[p.label]
    if (setting?.visibleXRay === false) continue
    const defaultHU = p.kind === 'bone' ? 700 : p.kind === 'skin' ? -900 : p.kind === 'air' || p.kind === 'airway' || p.kind === 'gas' ? -1000 : -700
    const huScale = setting?.density === undefined ? 1 : clamp((setting.density + 1000) / Math.max(100, defaultHU + 1000), 0.05, 3)
    const m = p.group === 'posed' ? new Matrix4() : transform(e, a, layer(p), sign(p)),
      f = p.indices
    const pts = new Float32Array(p.vertices.length)
    let left = w,
      right = 0,
      top = h,
      bottom = 0
    const os = p.kind === 'bone'
    for (let i = 0; i < pts.length; i += 3) {
      pos.fromArray(p.vertices, i).applyMatrix4(m)
      const q = project(src, pos)
      pts[i] = w / 2 + scale * q.x
      pts[i + 1] = h / 2 - scale * q.y
      pts[i + 2] = 1 / (src.z - pos.z)
      left = Math.min(left, pts[i])
      right = Math.max(right, pts[i])
      top = Math.min(top, pts[i + 1])
      bottom = Math.max(bottom, pts[i + 1])
    }
    if (right < 0 || left >= w || bottom < 0 || top >= h) continue
    left = Math.max(0, Math.floor(left))
    right = Math.min(w - 1, Math.ceil(right))
    top = Math.max(0, Math.floor(top))
    bottom = Math.min(h - 1, Math.ceil(bottom))
    if (p.kind === 'lung' && bottom > top) {
      const centre = w / 2
      for (let i = 0; i < pts.length; i += 3) {
        const t = clamp((pts[i + 1] - top) / Math.max(1, bottom - top), 0, 1)
        const taper = 0.72 + 0.28 * Math.sin(Math.PI * t)
        pts[i] = centre + (pts[i] - centre) * taper
      }
    }
    for (let t = 0; t < f.length; t += 3) {
      const i = f[t] * 3,
        j = f[t + 1] * 3,
        k = f[t + 2] * 3
      const ax = pts[i],
        ay = pts[i + 1],
        bx = pts[j],
        by = pts[j + 1],
        cx = pts[k],
        cy = pts[k + 1]
      const minX = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)),
        maxX = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5))
      const minY = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)),
        maxY = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5))
      if (minX > maxX || minY > maxY) continue
      const ux = bx - ax,
        uy = by - ay,
        vx = cx - ax,
        vy = cy - ay
      const det = ux * vy - uy * vx
      if (Math.abs(det) < 1e-8) continue
      const parity = det < 0 ? 1 : -1
      const za = pts[i + 2],
        dz1 = pts[j + 2] - za,
        dz2 = pts[k + 2] - za
      let wall = 0
      if (os) {
        pos.fromArray(p.vertices, i)
        u.fromArray(p.vertices, j).sub(pos)
        v.fromArray(p.vertices, k).sub(pos)
        normal.crossVectors(u, v).transformDirection(m)
        // Thin cortical shell appears wider where the beam grazes a surface.
        wall = 1 / Math.max(0.16, Math.abs(normal.dot(pos.applyMatrix4(m).sub(src).normalize())))
      }
      for (let y = minY; y <= maxY; y++)
        for (let x = minX; x <= maxX; x++) {
          const dx = x + 0.500067 - ax,
            dy = y + 0.500043 - ay
          const b = (dx * vy - dy * vx) / det,
            d = (dy * ux - dx * uy) / det
          if (b < 0 || d < 0 || b + d > 1) continue
          const idx = y * w + x
          const depth = src.z - 1 / (za + b * dz1 + d * dz2)
          work[idx] += parity * (posed ? clamp(depth, 0, src.z) : depth)
          if (os) rim[idx] += wall
        }
    }
    for (let y = top; y <= bottom; y++)
      for (let x = left; x <= right; x++) {
        const id = y * w + x
        const length =
          Math.abs(work[id]) *
          Math.hypot(
            1,
            ((x + 0.5 - w / 2) / scale - src.x) / src.z,
            ((h / 2 - y - 0.5) / scale - src.y) / src.z,
          )
        work[id] = 0
        if (os) {
          if (posed) {
            bone[id] += huScale * Math.min(length, 10) * 0.55 + huScale * Math.min(length, rim[id] * .075)
            rim[id] = 0
            continue
          }
          const limb = e.region === 'knee' || e.region === 'wrist' || !!e.asset
          const shaft = clamp((Math.abs((y - h / 2) / scale) - 3) / 6, 0, 1)
          const thick =
            e.region === 'wrist' || !!e.asset ? 0.12 : e.region === 'knee' ? 0.18 + shaft * 0.48 : 0.1
          // A smaller attenuation increment for cancellous bone than for the cortex.
          const attenuation =
            Math.min(length, 9) * (limb ? 0.32 : 0.43) +
            Math.min(length * 3.4, Math.pow(rim[id] * 0.58, 1.32) * thick * 1.4, limb ? 2.6 : 1.15)
          bone[id] +=
            attenuation *
            huScale *
            (e.asset === 'girdle' && /rib|vertebra|sternum|manubrium/i.test(p.label) ? 0.45 : 1) *
            ((e.region === 'chest' || (e.asset === 'chest' && e.region !== 'sternum')) &&
            /vertebra|sternum|manubrium/i.test(p.label)
              ? 0.27
              : 1)
          rim[id] = 0
        } else if (p.kind === 'skin') tissue[id] = Math.max(tissue[id], Math.min(28, length) * huScale)
        else {
          const coeff = p.density === undefined ?
            // Lung parenchyma is low attenuation, but not a negative absorber:
            // keeping it near zero prevents patchy black fields and lets the
            // detector tone curve provide the normal dark-lung appearance.
            p.kind === 'lung' ? -0.12 : p.kind === 'organ' ? 0.04 : p.kind === 'cartilage' ? 0.16 :
            p.kind === 'air'
              ? -0.83
              : p.kind === 'airway'
                ? -0.67
                : p.kind === 'gas'
                  ? -0.62
                  : p.kind === 'heart'
                    ? 0.62
                    : p.kind === 'vessel'
                      ? 1.1
                      : 0.21 : (p.density - 1) * 0.38
          organs[id] += coeff * Math.min(length, p.kind === 'vessel' ? 0.85 : 18) * huScale
        }
      }
  }
  const exp = exposure(e, a, c)
  const mask = new Uint8Array(N),
    values = new Float32Array(N)
  // Deterministic pseudo-random grain makes repeated image comparisons reproducible.
  let seed = 43265
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296
  const [soft, hard] =
    posed ? [0.041, 0.18] : e.batch === '5G' || e.batch === '5H'
      ? [0.012, 0.17]
      : e.asset === 'neck'
        ? [0.014, 0.18]
        : e.asset === 'pelvis'
          ? [0.021, 0.18]
          : e.asset === 'girdle'
            ? [0.012, 0.21]
            : e.batch && e.region === 'wrist'
              ? [0.023, 0.29]
              : e.region === 'knee'
                ? [0.018, 0.14]
                  : e.asset === 'chest'
                  ? [0.018, 0.145]
                  : e.region === 'wrist' || !!e.asset
                    ? [0.045, 0.29]
                      : e.region === 'chest'
                      ? [0.018, 0.145]
                      : [0.012, 0.1]
  const gain = e.positioningOnly ? 1 : (c.kv / a.kv) ** 1.4
  const blur = filter(bone, w, h, 1, 1)
  const grid = s.grid === 'None' ? 0 : s.ratio,
    focus = s.gridFocus ?? e.sid
  const shift = (x: number) => grid * Math.abs((s.across - x) / s.gap + x / focus)
  const orient = !posed && e.region === 'chest' ? -1 : 1
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        X = (x + 0.5 - w / 2) / scale,
        Y = (h / 2 - y - 0.5) / scale
      if (!onField(g, s, { x: X, y: Y })) continue
      mask[i] = 1
      // Incorporate grid transmission, a weak heel gradient, and photon statistics.
      const ratio = e.positioningOnly
        ? 1
        : Math.max(
            0.001,
            (exp.mas / c.mas) *
              (a.kv / c.kv) ** 4 *
              (e.sid / g.sid) ** 2 *
              Math.max(0.015, 1 - shift(X)) *
              (1 - (0.14 * Y) / g.h),
          )
      // The ray rasteriser above produces a material line integral. Apply a
      // relative energy dependence before converting it to detector signal with
      // a Beer–Lambert-style response rather than a
      // purely linear brightness sum. This is still an educational surrogate:
      // coefficients are relative and are not a calibrated patient/detector
      // model.
      const energy = clamp((a.kv - 45) / 75, 0, 1)
      const softMu = 1.08 - energy * 0.16
      const boneMu = 1.22 - energy * 0.28
      const lineIntegral =
        softMu * soft * (tissue[i] + organs[i]) +
        boneMu * hard * (blur[i] * 0.56 + bone[i] * 0.44) * (1 + (random() - 0.5) * 0.12)
      // Two relative spectral bands approximate preferential absorption of softer photons.
      const tau = Math.max(0, lineIntegral)
      const transmission = posed ? (0.65 - .4 * energy) * Math.exp(-1.55 * tau)
        + (.35 + .4 * energy) * Math.exp(-.79 * tau) : Math.exp(-Math.max(0, lineIntegral) * 1.1)
      // Compress dense superimposed anatomy while preserving the thin cortical
      // edges. The batch curve remains available for the existing exercises.
      // Detector response: a soft scatter floor, logarithmic latitude and
      // exposure-dependent quantum mottle. This avoids the flat, vector-like
      // appearance of a clean synthetic mask while keeping the projection
      // deterministic for teaching comparisons.
      const scatter = 0.055 + 0.035 * (1 - Math.min(1, Math.max(0, ratio)))
      const attenuation = Math.max(0, 1 - Math.exp(-1.18 * tau))
      const density = !posed && e.batch ? 0.96 * (1 - transmission ** 1.27) : attenuation
      const heel = (0.5 - X / Math.max(1, g.w)) * 0.035
      const broadTexture = (Math.sin(X * 0.19 + Y * 0.07) + Math.sin(X * 0.043 - Y * 0.13)) * 0.004
      const quantum = ((random() + random() + random() - 1.5) * (0.018 + 0.018 / Math.sqrt(Math.max(0.12, ratio))))
      const noise = includeNoise ? quantum + broadTexture + heel : 0
      // Keep enough latitude for small phalangeal changes to remain visible
      // after projection, while retaining a film-like shoulder in the curve.
      const latitude = 0.27 + 0.82 * Math.pow(Math.max(0, density), 0.72)
      values[i] = clamp(scatter + (1 - scatter) * (0.045 + (latitude - 0.38) * gain + 0.36 - 0.12 * Math.log2(Math.max(0.25, ratio))) + noise, 0, 1)
    }
  const oid = posed ? s.oid : e.depth + a.lift
  const pen = objectGeometry(g.sid, oid, s.focalSpot, 0).penumbra
  const radius = Math.min(10, Math.round(((pen / 10) * scale) / 2))
  const motion = a.moving ? Math.min(45, Math.round(0.0038 * a.ms * scale)) : 0
  const pixels = filter(values, w, h, radius + motion, radius)
  if (posed) for (let i = 0; i < N; i++) if (!mask[i]) pixels[i] = 0
  const broad = filter(pixels, w, h, 6, 6),
    edge = new Float32Array(N)
  for (let i = 0; i < N; i++) edge[i] = pixels[i] - broad[i]
  return {
    w,
    h,
    cm: 1 / scale,
    mask,
    pixels,
    edge,
    ratio: exp.ratio,
    di: exp.di,
    ei: exp.ei,
    mas: exp.mas,
    flip: orient === -1,
  }
}
