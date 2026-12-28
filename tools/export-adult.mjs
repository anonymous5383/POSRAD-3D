import { createServer } from 'vite'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { writeFileSync, mkdirSync } from 'node:fs'
import * as T from 'three'
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
})
const { createPatientRig } = await vite.ssrLoadModule(
  '/src/scenes/patientRig.ts',
)
const { patientPosePresets, patientJointConfig } = await vite.ssrLoadModule(
  '/src/data/patient-rig-config.ts',
)
const dir = 'public/patient'
mkdirSync(dir, { recursive: true })
// Split each triangle into four, sharing edge samples and merging bone weights.
function refine(geo) {
  const p = Array.from(geo.attributes.position.array),
    b = Array.from(geo.attributes.skinIndex.array),
    w = Array.from(geo.attributes.skinWeight.array)
  const edges = new Map(),
    indices = []
  function midpoint(a, c) {
    const key = Math.min(a, c) * 65536 + Math.max(a, c)
    if (edges.has(key)) return edges.get(key)
    const m = p.length / 3
    edges.set(key, m)
    for (let k = 0; k < 3; k++) p.push((p[3 * a + k] + p[3 * c + k]) / 2)
    const weights = new Map()
    for (const v of [a, c])
      for (let k = 4 * v; k < 4 * v + 4; k++)
        weights.set(b[k], (weights.get(b[k]) || 0) + w[k])
    const top = [...weights].sort((x, y) => y[1] - x[1]).slice(0, 4)
    const total = top.reduce((s, x) => s + x[1], 0)
    for (let k = 0; k < 4; k++) {
      b.push(top[k]?.[0] ?? 0)
      w.push((top[k]?.[1] ?? 0) / total)
    }
    return m
  }
  for (let k = 0; k < geo.index.count; k += 3) {
    const [a, c, d] = geo.index.array.slice(k, k + 3),
      u = midpoint(a, c),
      v = midpoint(c, d),
      z = midpoint(d, a)
    indices.push(a, u, z, u, c, v, z, v, d, u, v, z)
  }
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(b, 4))
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(w, 4))
  geo.computeVertexNormals()
}
try {
  for (const male of [false, true])
    for (const low of [true, false]) {
      const { root, body, markers, profile } = createPatientRig()
      profile(male, false)
      markers.forEach((m) => m.removeFromParent())
      root.scale.y = 165 / 170
      if (!low) refine(body.geometry)
      root.updateMatrixWorld(true)
      const file = (male ? 'male' : 'female') + (low ? '-lod' : '') + '.glb'
      const buf = await new GLTFExporter().parseAsync(root, {
        binary: true,
        onlyVisible: false,
        trs: true,
      })
      writeFileSync(dir + '/' + file, Buffer.from(buf))
      console.log(file, body.geometry.attributes.position.count, buf.byteLength)
    }
  writeFileSync(
    dir + '/guide.txt',
    [
      'POSIRAD 3D | Adult teaching models | metres | 165 cm',
      'MakeHuman hm08 base mesh, CC0. Procedural clothing and schematic anatomy by POSIRAD.',
      'Choose Gown bodice + Pleated gown skirt OR Shorts + optional Support top. Hide unused layers after import.',
      'Internal meshes follow joint nodes. Internal geometry, fit and landmarks are approximate and unvalidated.',
      'GLBs store the neutral pose. Presets and IK run in POSIRAD. Digit nodes 1–5 run from thumb to little finger.',
      'Joint nodes: ' + Object.keys(patientJointConfig).join(', '),
      'Landmarks: coracoid, acromion, glenoid, sternal notch, xiphoid, iliac crest, ASIS, olecranon, patella, lateral malleolus.',
      'Presets: ' + Object.keys(patientPosePresets).join(', '),
      'The 2K PNGs are optional tiling material samples. The GLB uses constant PBR base colours and roughness.',
      'Pose projection is an approximate learning aid. Formal scoring uses regional exam models.',
    ].join('\n'),
  )
} finally {
  await vite.close()
}
