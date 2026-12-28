import * as T from 'three'
import data from './adult.json'
import { patientJointConfig } from '../data/patient-rig-config'
import type { PatientJointId } from './patientPoseController'

export const tones = [
  '#f1ccb7',
  '#e1af8b',
  '#c98c69',
  '#a76a49',
  '#805038',
  '#553329',
]
export type Outfit = 'Gown' | 'Top' | 'Uncovered'
export type PatientRig = ReturnType<typeof createPatientRig>
export function createPatientRig() {
  const root = new T.Group(),
    joints = new Map<PatientJointId, T.Bone>(),
    markers = new Map<PatientJointId, T.Mesh>()
  for (const [key, def] of Object.entries(patientJointConfig)) {
    const id = key as PatientJointId,
      node = new T.Bone()
    node.name = id
    node.userData.poseJointId = id
    node.position.set(...def.position)
    const parent = def.parent ? joints.get(def.parent as PatientJointId)! : root
    parent.add(node)
    joints.set(id, node)
    const marker = new T.Mesh(
      new T.SphereGeometry(0.009, 8, 6),
      new T.MeshStandardMaterial({ color: 0xffca70 }),
    )
    marker.visible = false
    node.add(marker)
    markers.set(id, marker)
  }
  root.updateMatrixWorld(true)
  const bones = data.names.map((name, index) => {
    if (!name.startsWith('digit')) return joints.get(name as PatientJointId)!
    const id = name.includes('Left') ? 'fingersLeft' : 'fingersRight'
    const digit = new T.Bone(),
      parent = joints.get(id)!
    digit.name = name
    digit.userData.poseJointId = id
    digit.position.copy(
      parent.worldToLocal(new T.Vector3().fromArray(data.digits[index - 23])),
    )
    parent.add(digit)
    return digit
  })
  root.updateMatrixWorld(true)
  const skeleton = new T.Skeleton(bones)
  const skin = new T.MeshStandardMaterial({ color: tones[2], roughness: 0.69 })
  const teal = new T.MeshStandardMaterial({
    color: '#399f9d',
    side: T.DoubleSide,
    roughness: 0.96,
  })
  const pink = teal.clone()
  pink.color.set('#d75b92')
  const shorts = teal.clone()
  shorts.color.set('#394763')
  function surface(
    name: string,
    p: number[],
    i: number[],
    b: number[],
    w: number[],
    mat: T.Material,
  ) {
    const geo = new T.BufferGeometry()
    geo.setIndex(i)
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(b, 4))
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(w, 4))
    geo.computeVertexNormals()
    const mesh = new T.SkinnedMesh(geo, mat)
    mesh.bind(skeleton, new T.Matrix4())
    mesh.name = name
    mesh.frustumCulled = false
    mesh.userData.poseSurface = true
    mesh.castShadow = true
    mesh.receiveShadow = true
    root.add(mesh)
    return mesh
  }
  const body = surface('Adult skin', data.p, data.i, data.b, data.w, skin)
  // Duplicate only covered triangles. Shared weights keep fabric attached during movement.
  function garment(
    name: string,
    mat: T.Material,
    keep: (y: number, x: number, arm: boolean) => boolean,
  ) {
    const geo = body.geometry,
      normal = geo.getAttribute('normal'),
      p = data.p.map((v, i) => v + 0.002 * normal.array[i])
    const indices: number[] = []
    for (let k = 0; k < data.i.length; k += 3) {
      const tri = data.i.slice(k, k + 3)
      if (
        tri.some((i) =>
          keep(
            p[i * 3 + 1],
            Math.abs(p[i * 3]),
            /shoulder|elbow|forearm|wrist|fingers/.test(
              data.names[data.b[i * 4]],
            ),
          ),
        )
      )
        indices.push(...tri)
    }
    if (name === 'Gown bodice') {
      // Snap only boundary vertices to the cuff and neckline planes.
      const edges = new Set<number>()
      for (let k = 0; k < indices.length; k += 3)
        for (let j = 0; j < 3; j++) {
          const a = indices[k + j],
            b = indices[k + ((j + 1) % 3)]
          if (!edges.delete(b * 20000 + a)) edges.add(a * 20000 + b)
        }
      for (const edge of edges) {
        const v = Math.floor(edge / 20000) * 3,
          y = p[v + 1]
        if (y > 1.38) p[v + 1] = 1.416
        else if (y > 1.12 && y < 1.26) p[v + 1] = 1.19
      }
    }
    return surface(name, p, indices, data.b, data.w, mat)
  }
  const trousers = garment(
    'Shorts',
    shorts,
    (y, _, arm) => !arm && y > 0.71 && y < 1.005,
  )
  const top = garment(
    'Support top',
    pink,
    (y, x, arm) =>
      !arm && y > 1.19 && (y < 1.323 || (y < 1.42 && x > 0.078 && x < 0.109)),
  )
  const gown = garment(
    'Gown bodice',
    teal,
    (y, _, arm) => y > (arm ? 1.19 : 0.965) && y < 1.416,
  )
  const p: number[] = [],
    i: number[] = [],
    b: number[] = [],
    w: number[] = []
  for (let row = 0; row <= 16; row++)
    for (let col = 0; col < 80; col++) {
      const a = (col * Math.PI) / 40,
        t = row / 16,
        r = 1 + 0.025 * Math.sin(10 * a + t) + 0.014 * Math.cos(17 * a)
      p.push(
        (0.211 - 0.021 * t - 0.033 * t ** 9) * Math.sin(a) * r,
        0.63 + 0.38 * t,
        0.007 + (0.154 - 0.011 * t - 0.02 * t ** 9) * Math.cos(a) * r,
      )
      const left = (1 - Math.tanh(4 * Math.sin(a))) / 2,
        leg = Math.min(1, (1 - t) * 2)
      b.push(0, 10, 19, 0)
      w.push(1 - leg, leg * left, leg * (1 - left), 0)
      const n = row * 80 + col,
        m = row * 80 + ((col + 1) % 80)
      if (row) i.push(n - 80, m - 80, n, n, m - 80, m)
    }
  const skirt = surface('Pleated gown skirt', p, i, b, w, teal)
  for (const s of [-1, 1])
    for (const [z, r, c] of [
      [0.074, 0.014, 0xe9dbcc],
      [0.085, 0.005, 0x392b23],
    ]) {
      const eye = new T.Mesh(
        new T.SphereGeometry(r, 16, 12),
        new T.MeshStandardMaterial({ color: c }),
      )
      eye.position.set(0.0306 * s, 0.043, z)
      eye.userData.poseSurface = true
      joints.get('head')!.add(eye)
    }
  function dress(outfit: Outfit, tone: number, color: string, _inside: boolean) {
    trousers.visible = outfit !== 'Gown'
    gown.visible = skirt.visible = outfit === 'Gown'
    top.visible = outfit === 'Top'
    skin.color.set(tones[tone])
    pink.color.set(color)
  }
  const originals = new WeakMap<T.BufferGeometry, ArrayLike<number>>()
  function profile(male: boolean, muscular: boolean) {
    for (const mesh of [body, top, gown, trousers]) {
      const geo = mesh.geometry,
        attr = geo.getAttribute('position')
      const original = originals.get(geo) ?? attr.array.slice()
      originals.set(geo, original)
      for (let i = 0; i < attr.count; i++) {
        const x = original[3 * i],
          y = original[3 * i + 1],
          z = original[3 * i + 2]
        const chest = Math.exp(-(((y - 1.28) / 0.082) ** 2))
        const bust = Math.exp(-(((Math.abs(x) - 0.075) / 0.055) ** 2)) * chest
        const hip = Math.exp(-(((y - 0.92) / 0.12) ** 2))
        const arm = Math.abs(x) > 0.166 && y > 1.08 && y < 1.39
        attr.setXYZ(
          i,
          x * (1 + (male ? 0.045 * chest - 0.065 * hip : 0)),
          y,
          z * (muscular && arm ? 1.28 : 1) -
            (male && z > 0.045 ? 0.036 * bust : 0),
        )
      }
      attr.needsUpdate = true
      geo.computeVertexNormals()
      geo.computeBoundingSphere()
    }
  }
  dress('Gown', 2, '#d75b92', false)
  return { root, joints, markers, dress, body, profile }
}
