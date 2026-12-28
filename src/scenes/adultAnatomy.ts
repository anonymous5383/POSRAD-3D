import * as T from 'three'
import type { PatientJointId } from './patientPoseController'

type P = [number, number, number]
// Schematic teaching inserts. Local coordinates in metres relative to each pivot.
export function anatomy(joints: Map<PatientJointId, T.Bone>) {
  const pieces: T.Mesh[] = []
  const bone = new T.MeshStandardMaterial({ color: 0xffefd1, roughness: 0.75 })
  const lung = new T.MeshStandardMaterial({
    color: 0xb86e78,
    transparent: true,
    opacity: 0.6,
  })
  const sphere = new T.SphereGeometry(1, 16, 12)
  function add(
    id: PatientJointId,
    name: string,
    geometry: T.BufferGeometry,
    material = bone,
  ) {
    const mesh = new T.Mesh(geometry, material)
    mesh.name = name
    mesh.visible = false
    mesh.userData.internal = true
    joints.get(id)!.add(mesh)
    pieces.push(mesh)
    return mesh
  }
  function oval(id: PatientJointId, name: string, p: P, r: P, material = bone) {
    const mesh = add(id, name, sphere, material)
    mesh.position.set(...p)
    mesh.scale.set(...r)
  }
  function rod(id: PatientJointId, name: string, r: number, ...points: P[]) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    add(id, name, new T.TubeGeometry(path, points.length * 4, r, 8))
  }
  oval('head', 'Skull', [0, 0.045, 0], [0.072, 0.095, 0.085])
  for (const [id, n, len] of [
    ['lumbar', 5, 0.1],
    ['thoracic', 12, 0.29],
    ['cervical', 7, 0.08],
  ] as const)
    for (let i = 0; i < n; i++)
      oval(
        id,
        id + ' vertebra ' + (n - i),
        [0, (i * len) / n, -0.045],
        [0.019, (0.45 * len) / n, 0.018],
      )
  // Lower-limb landmarks are attached to the same joints as the skin. The
  // tibia is medial; the fibula is explicitly lateral on both sides.
  for (const side of ['Left', 'Right'] as const) {
    const s = side === 'Left' ? -1 : 1
    rod(`knee${side}`, `${side} fibula`, 0.008, [s * 0.026, 0.008, 0], [s * 0.026, -0.385, 0])
    oval(`knee${side}`, `${side} patella`, [0, -0.012, 0.045], [0.026, 0.035, 0.012])
    rod(`ankle${side}`, `${side} talus`, 0.012, [0, 0, 0.01], [0, -0.045, 0.01])
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.012
      rod(`foot${side}`, `${side} metatarsal ${i + 3}`, 0.004, [x, 0, 0.01], [x, -0.105, 0.01])
      rod(`foot${side}`, `${side} toe ${i + 3}`, 0.003, [x, -0.105, 0.01], [x, -0.15, 0.01])
    }
  }
  rod('thoracic', 'Sternum', 0.012, [0, 0.22, 0.088], [0, 0.057, 0.102])
  for (const side of ['Left', 'Right'] as const) {
    const s = side === 'Left' ? -1 : 1
    oval(
      'thoracic',
      side + ' lung',
      [s * 0.068, 0.12, 0.009],
      [0.057, 0.121, 0.069],
      lung,
    )
    for (let i = 0; i < 12; i++) {
      const y = 0.245 - i * 0.019,
        w = s * (0.136 - 0.0016 * (i - 6) ** 2)
      rod(
        'thoracic',
        side + ' rib ' + (i + 1),
        0.004,
        [s * 0.012, y, -0.045],
        [w * 0.8, y, -0.061],
        [w, y - 0.024, 0.005],
        [w * 0.67, y - 0.05, 0.078],
        [i < 7 ? s * 0.014 : w * 0.58, y - 0.054, 0.089],
      )
    }
    const first = pieces.length
    rod(
      'thoracic',
      side + ' clavicle',
      0.008,
      [0, 0.219, 0.088],
      [s * 0.09, 0.236, 0.067],
      [s * 0.174, 0.238, 0.018],
    )
    oval(
      'thoracic',
      side + ' scapula',
      [s * 0.108, 0.169, -0.069],
      [0.048, 0.079, 0.009],
    )
    oval(
      'thoracic',
      side + ' glenoid',
      [s * 0.155, 0.224, -0.01],
      [0.011, 0.023, 0.016],
    )
    rod(
      'thoracic',
      side + ' acromion',
      0.009,
      [s * 0.115, 0.202, -0.074],
      [s * 0.181, 0.247, -0.024],
      [s * 0.183, 0.244, 0.012],
    )
    rod(
      'thoracic',
      side + ' coracoid',
      0.006,
      [s * 0.139, 0.223, -0.021],
      [s * 0.137, 0.237, 0.018],
      [s * 0.141, 0.225, 0.04],
    )
    for (const [i, mesh] of pieces.slice(first).entries()) {
      joints.get(i === 0 ? `clavicle${side}` : `scapula${side}`)!.attach(mesh)
    }
    oval(
      'pelvis',
      side + ' ilium',
      [s * 0.083, 0.018, -0.012],
      [0.071, 0.096, 0.06],
    )
    for (const [id, name, len, r] of [
      [`shoulder${side}`, 'Humerus', 0.285, 0.013],
      [`hip${side}`, 'Femur', 0.421, 0.017],
      [`knee${side}`, 'Tibia', 0.389, 0.014],
    ] as const) {
      rod(id, side + ' ' + name, r, [0, 0, 0], [0, -len, 0])
      for (const y of [0, -len])
        oval(id, name + ' end', [0, y, 0], [0.024, 0.022, 0.022])
    }
    for (const x of [-0.012, 0.012])
      rod(
        `forearm${side}`,
        x < 0 ? 'Radius' : 'Ulna',
        0.007,
        [x, 0, 0],
        [x, -0.232, 0],
      )
    for (let i = -2; i <= 2; i++)
      rod(
        `wrist${side}`,
        'Metacarpal',
        0.004,
        [0, 0, 0],
        [i * 0.006, -0.074, i * 0.012],
      )
  }
  return pieces
}
