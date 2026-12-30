import * as T from 'three'
import type { PartSource } from './anatomyFit'

export const tones = ['#f1ccb7', '#e1af8b', '#c98c69', '#a76a49', '#805038', '#553329']
export type Outfit = 'Gown' | 'Top' | 'Uncovered'
const smooth = T.MathUtils.smoothstep

// Preserve the original indexed surface. Blend weights across the joints in
// bind space, then diffuse across adjacent triangles, never across an air gap.
export function skinBinding(
  source: PartSource,
  bones: Map<string, T.Bone>,
  points: Map<string, T.Vector3>,
  female: boolean,
) {
  const geo = new T.BufferGeometry()
  const pos = source.mesh.geometry.getAttribute('position')
  const p = new T.Vector3(),
    n = new T.Vector3()
  const position = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
  const links = new Uint16Array(pos.count * 4),
    weights = new Float32Array(pos.count * 4)
  const zone = new Uint8Array(pos.count)
  const keys = [...bones.keys()]
  const ids = Object.fromEntries(keys.map((key, i) => [key, i]))
  const limbs = ['Left', 'Right'].map((side) => {
    const joint = (id: string) => points.get(id + side)!
    const digits = (foot: boolean) =>
      keys
        .filter((k) => k.includes('_') && k.endsWith(side) && k.startsWith('toe') === foot)
        .map((key) => {
          const a = points.get(key)!
          const next = key.replace('middle' + side, 'distal' + side).replace('proximal', 'middle')
          const b =
            (next !== key ? points.get(next) : undefined) ??
            points.get(key.replace('proximal', 'distal')) ??
            a.clone().add(foot ? new T.Vector3(0, 0, 0.017) : new T.Vector3(0, -0.016, 0.009))
          return { line: new T.Line3(a, b), id: ids[key] }
        })
    return {
      side,
      shoulder: joint('shoulder'),
      elbow: joint('elbow'),
      wrist: joint('wrist'),
      hip: joint('hip'),
      knee: joint('knee'),
      ankle: joint('ankle'),
      toes: digits(true),
      fingers: digits(false),
    }
  })
  const lumbar = points.get('lumbar')!,
    thorax = points.get('thoracic')!,
    neck = points.get('cervical')!,
    head = points.get('head')!
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).applyMatrix4(source.transform)
    position.setXYZ(i, p.x, p.y, p.z)
  }
  const index = source.mesh.geometry.index ?? new T.BufferAttribute(
    Uint32Array.from({ length: pos.count }, (_, i) => i), 1,
  )
  const topology = neighbours(pos.count, index.array)
  const armMask = traceArms(position, topology, female)
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(position, i)
    const x = Math.abs(p.x),
      y = p.y,
      z = p.z
    const { side, shoulder, elbow, wrist, hip, knee, ankle, toes, fingers } =
      limbs[p.x >= 0 ? 0 : 1]
    const arm = armMask[i] === 1
    let a = ids.pelvis,
      b = a,
      mix = 0
    function blend(from: string, to: string, t: number) {
      a = ids[from]
      b = ids[to]
      mix = t
    }
    function digit(list: typeof toes, parent: string, foot: boolean) {
      let best = Infinity
      for (const d of list) {
        d.line.closestPointToPoint(p, true, n)
        const dist = p.distanceToSquared(n)
        if (dist < best) {
          best = dist
          a = ids[parent + side]
          b = d.id
          const start = points.get(keys[b].split('_')[0] + '_proximal' + side)!
          mix = foot
            ? smooth(z, start.z - 0.018, start.z + 0.008)
            : smooth(start.y - y, -0.017, 0.012)
        }
      }
    }
    if (y > 1.14 && y < 1.475 && x > 0.077) {
      const axis = Math.abs(shoulder.x)
      const along = smooth(y, 1.14, 1.216)
      const center = axis + Math.max(0, 1.32 - y) * (female ? 0.23 : 0.077)
      const lateral = smooth(
        x,
        center - 0.039 + Math.abs(z) * 0.29,
        center + 0.048 + Math.abs(z) * 0.34,
      )
      const influence = (1 - along) * Number(arm) + along * lateral
      blend(
        y < 1.27 ? 'chest' : x < 0.12 ? 'clavicle' + side : 'scapula' + side,
        'shoulder' + side,
        influence,
      )
    } else if (arm) {
      if (y > elbow.y - 0.045)
        blend('shoulder' + side, 'elbow' + side, smooth(elbow.y - y, -0.066, 0.045))
      else if (y > wrist.y + 0.04)
        blend('elbow' + side, 'forearm' + side, smooth(elbow.y - y, 0.045, Math.max(.09, elbow.y - wrist.y - .04)))
      else if (y > wrist.y - 0.025)
        blend('forearm' + side, 'wrist' + side, smooth(wrist.y - y, -0.04, 0.025))
      else digit(fingers, 'wrist', false)
    } else if (y > head.y - 0.047) {
      blend('cervical', 'head', smooth(y, head.y - 0.047, head.y + 0.018))
      if (z > head.z + 0.05 && y < head.y + 0.021)
        blend(
          'head',
          'jaw',
          smooth(z, head.z + 0.05, head.z + 0.09) * smooth(head.y - y, -0.021, 0.025),
        )
    } else if (y > neck.y - 0.052)
      blend('chest', 'cervical', smooth(y, neck.y - 0.052, neck.y + 0.043))
    else if (y > shoulder.y - 0.083 && x > 0.04)
      blend(
        'chest',
        (x < 0.114 ? 'clavicle' : 'scapula') + side,
        smooth(x, 0.04, 0.138) * smooth(y, shoulder.y - 0.083, shoulder.y + 0.017),
      )
    else if (y > thorax.y - 0.085)
      blend('lumbar', 'chest', smooth(y, thorax.y - 0.075, thorax.y + 0.115))
    else if (y > lumbar.y - 0.065)
      blend('pelvis', 'lumbar', smooth(y, lumbar.y - 0.065, lumbar.y + 0.077))
    else if (y > hip.y - 0.105)
      blend(
        'pelvis',
        'hip' + side,
        smooth(hip.y - y, -0.076, 0.105) * smooth(x + Math.max(0, hip.y - y), 0, 0.072),
      )
    else if (y > knee.y - 0.065)
      blend('hip' + side, 'knee' + side, smooth(knee.y - y, -0.065, 0.065))
    else if (y > ankle.y + 0.05 || z < 0.057)
      blend('knee' + side, 'ankle' + side, smooth(ankle.y - y, -0.05, 0.035))
    else digit(toes, 'ankle', true)
    if (mix > 0.5) {
      const temp = a
      a = b
      b = temp
      mix = 1 - mix
    }
    links[i * 4] = a
    links[i * 4 + 1] = b
    weights[i * 4] = 1 - mix
    weights[i * 4 + 1] = mix
    const sleeve = arm
    const shorts = !sleeve && y > 0.695 && y < 1.002
    const top = !sleeve && y > 1.157 && (y < 1.332 || (y < 1.431 && x > 0.071 && x < 0.112))
    const gown = y > (sleeve ? 1.158 : 0.644) && y < 1.434
    zone[i] = Number(shorts) + Number(top) * 2 + Number(gown) * 4
  }
  smoothWeights(links, weights, topology, keys.length)
  geo.setIndex(index.clone())
  geo.setAttribute('position', position)
  geo.setAttribute('skinIndex', new T.BufferAttribute(links, 4))
  geo.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
  geo.computeVertexNormals()
  const colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
  geo.setAttribute('color', colors)
  let last = ''
  function dress(outfit: Outfit, tone: number, color: string) {
    const key = outfit + tone + color
    if (key === last) return
    last = key
    const skin = new T.Color(tones[tone]),
      gown = new T.Color('#399f9d'),
      top = new T.Color(color),
      shorts = new T.Color('#394763')
    for (let i = 0; i < zone.length; i++) {
      const c =
        outfit === 'Gown'
          ? zone[i] & 4
            ? gown
            : skin
          : zone[i] & 1
            ? shorts
            : outfit === 'Top' && zone[i] & 2
              ? top
              : skin
      colors.setXYZ(i, c.r, c.g, c.b)
    }
    colors.needsUpdate = true
  }
  dress('Gown', 2, '#d75b92')
  const body = new T.SkinnedMesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74 }),
  )
  body.bind(new T.Skeleton([...bones.values()]), new T.Matrix4())
  body.frustumCulled = false
  body.raycast = function (ray, hits) {
    if (this.visible) T.SkinnedMesh.prototype.raycast.call(this, ray, hits)
  }
  body.name = source.name
  body.userData.poseSurface = true
  body.castShadow = body.receiveShadow = true
  return { body, dress }
}

function neighbours(size: number, triangles: ArrayLike<number>) {
  const offsets = new Uint32Array(size + 1)
  for (let i = 0; i < triangles.length; i++) offsets[triangles[i] + 1] += 2
  for (let i = 1; i <= size; i++) offsets[i] += offsets[i - 1]
  const cursor = offsets.slice(),
    adjacent = new Uint32Array(triangles.length * 2)
  for (let i = 0; i < triangles.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const v = triangles[i + k]
      adjacent[cursor[v]++] = triangles[i + ((k + 1) % 3)]
      adjacent[cursor[v]++] = triangles[i + ((k + 2) % 3)]
    }
  return { offsets, adjacent }
}

// Propagate the arm/torso split along the surface from the separate forearms
// toward the axilla. A straight plane catches the flank and breast.
function traceArms(
  position: T.BufferAttribute,
  { offsets, adjacent }: ReturnType<typeof neighbours>,
  female: boolean,
) {
  const labels = new Uint8Array(position.count),
    queue = new Uint32Array(position.count)
  let end = 0
  for (let i = 0; i < position.count; i++) {
    const x = Math.abs(position.getX(i)),
      y = position.getY(i),
      z = position.getZ(i)
    if (y < 1.055) {
      labels[i] =
        y > (female ? 0.69 : 0.64) && x > (female ? 0.24 : 0.194) - (y - 0.85) * 0.14 ? 1 : 2
      if (y > 0.99) queue[end++] = i
    } else if (y > 1.306) {
      labels[i] = x > 0.167 + Math.abs(z + 0.012) * 0.24 && y < 1.46 ? 1 : 2
    } else if (x > 0.193 + Math.max(0, 1.23 - y) * (female ? 0.45 : 0.16)) {
      labels[i] = 1
      queue[end++] = i
    } else if (x < 0.115 || z > 0.087 || z < -0.104) {
      labels[i] = 2
      queue[end++] = i
    }
  }
  for (let k = 0; k < end; k++) {
    const i = queue[k]
    for (let j = offsets[i]; j < offsets[i + 1]; j++) {
      const next = adjacent[j]
      if (labels[next]) continue
      labels[next] = labels[i]
      queue[end++] = next
    }
  }
  return labels
}
function smoothWeights(
  ids: Uint16Array,
  values: Float32Array,
  { offsets, adjacent }: ReturnType<typeof neighbours>,
  boneCount: number,
) {
  const size = ids.length / 4
  const scores = new Float32Array(boneCount),
    used = new Uint16Array(boneCount)
  let count = 0
  function add(v: number, scale: number) {
    for (let j = v * 4; j < v * 4 + 4 && values[j] > 0; j++) {
      const bone = ids[j]
      if (!scores[bone]) used[count++] = bone
      scores[bone] += values[j] * scale
    }
  }
  const nextIds = ids.slice(),
    nextValues = values.slice()
  for (let pass = 0; pass < 7; pass++) {
    for (let i = 0; i < size; i++) {
      if (values[i * 4] === 1) {
        let same = true
        for (let k = offsets[i]; k < offsets[i + 1]; k++)
          if (ids[adjacent[k] * 4] !== ids[i * 4] || values[adjacent[k] * 4] !== 1) {
            same = false
            break
          }
        if (same) continue
      }
      count = 0
      add(i, Math.max(1, (offsets[i + 1] - offsets[i]) * 0.5))
      for (let k = offsets[i]; k < offsets[i + 1]; k++) add(adjacent[k], 1)
      let total = 0
      for (let j = 0; j < 4; j++) {
        let largest = 0,
          bone = 0
        for (let k = 0; k < count; k++)
          if (scores[used[k]] > largest) {
            largest = scores[used[k]]
            bone = used[k]
          }
        nextIds[i * 4 + j] = bone
        nextValues[i * 4 + j] = largest
        total += largest
        scores[bone] = 0
      }
      for (let j = 0; j < 4; j++) nextValues[i * 4 + j] /= total
      for (let k = 0; k < count; k++) scores[used[k]] = 0
    }
    ids.set(nextIds)
    values.set(nextValues)
  }
}
