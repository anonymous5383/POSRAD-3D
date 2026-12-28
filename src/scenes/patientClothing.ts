import * as T from 'three'

// A separate cloth layer spans the lap. It uses the patient's own hip,
// pelvis and waist bones, so changing posture doesn't leave the gown behind.
export function lapCover(skeleton: T.Skeleton, female: boolean, hipHeight: number) {
  const names = skeleton.bones.map((b) => b.name)
  const pelvis = names.indexOf('pelvis'),
    lumbar = names.indexOf('lumbar')
  const left = names.indexOf('hipLeft'),
    right = names.indexOf('hipRight')
  const vertices: number[] = [],
    triangles: number[] = [],
    indices: number[] = [],
    weights: number[] = []
  const rows = female
    ? [
        [0.605, 0.228, 0.139, 0.104],
        [0.695, 0.23, 0.14, 0.113],
        [0.79, 0.224, 0.137, 0.137],
        [0.87, 0.21, 0.15, 0.143],
        [0.96, 0.189, 0.168, 0.12],
        [1.035, 0.162, 0.175, 0.1],
      ]
    : [
        [0.605, 0.188, 0.12, 0.093],
        [0.695, 0.19, 0.131, 0.1],
        [0.79, 0.192, 0.14, 0.122],
        [0.87, 0.179, 0.144, 0.126],
        [0.96, 0.158, 0.146, 0.096],
        [1.035, 0.142, 0.133, 0.074],
      ]
  const segments = 72
  for (let k = 0; k <= 30; k++) {
    const row = Math.min(4, Math.floor(k / 6))
    const [y, width, front, back] = rows[row].map((v, i) =>
      T.MathUtils.lerp(v, rows[row + 1][i], k / 6 - row),
    )
    for (let j = 0; j < segments; j++) {
      const a = (j * Math.PI * 2) / segments
      const fold = 1 + (0.014 * Math.cos(11 * a) + 0.008 * Math.sin(17 * a)) * (1 - k / 30)
      const x = width * Math.sin(a) * fold
      const z =
        (Math.cos(a) > 0 ? front : back) * Math.cos(a) * fold * (1 + 0.42 * Math.sin(a) ** 2)
      vertices.push(x, y, z)
      const leg = T.MathUtils.smoothstep(hipHeight - y, -0.076, 0.105)
      const side = 0.5 + 0.5 * Math.tanh(16 * x)
      const waist = T.MathUtils.smoothstep(y, female ? 0.893 : 0.891, 1.045)
      indices.push(pelvis, left, right, lumbar)
      weights.push((1 - leg) * (1 - waist), leg * side, leg * (1 - side), (1 - leg) * waist)
      if (k) {
        const cur = k * segments + j,
          next = k * segments + ((j + 1) % segments)
        triangles.push(cur - segments, next - segments, cur, cur, next - segments, next)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  geo.setIndex(triangles)
  geo.computeVertexNormals()
  const mesh = new T.SkinnedMesh(
    geo,
    new T.MeshStandardMaterial({ color: '#399f9d', roughness: 0.93, side: T.DoubleSide }),
  )
  mesh.name = 'Patient gown'
  mesh.bind(skeleton, new T.Matrix4())
  mesh.frustumCulled = false
  mesh.raycast = () => {}
  return mesh
}
