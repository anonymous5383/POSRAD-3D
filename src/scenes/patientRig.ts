import * as T from 'three'
import { patientJointConfig } from '../data/patient-rig-config'
import type { PatientJointId } from './patientPoseController'
import { fitAnatomy, parentJoint, type AnatomySource, type Layer } from './anatomyFit'
import { skinBinding } from './skinBinding'
import { lapCover } from './patientClothing'
export type { Outfit } from './skinBinding'
export type PatientRig = ReturnType<typeof createPatientRig>

// Without a loaded asset this is only the controller's joint tree. No second
// body or regional overlays are created while the GLB is loading.
export function createPatientRig(source?: AnatomySource) {
  const root = new T.Group(),
    joints = new Map<PatientJointId, T.Bone>(),
    markers = new Map<PatientJointId, T.Mesh>(),
    bones = new Map<string, T.Bone>()
  // Keep a loaded model visible even if an optional teaching-joint mapping is
  // malformed. Previously that exception aborted the entire patient switch,
  // leaving an empty viewport for the female model.
  let fit: ReturnType<typeof fitAnatomy> | undefined
  const attachRaw = (model: AnatomySource['scene']) => {
    model.traverse((node) => { if (node.name === 'Envelope') node.visible = false })
    model.updateMatrixWorld(true)
    const box = new T.Box3().setFromObject(model)
    const height = Math.max(0.001, box.max.y - box.min.y)
    model.scale.multiplyScalar(1.7 / height)
    model.position.y -= box.min.y * model.scale.y
    root.add(model)
  }
  if (source && source.profile === 'Girl') {
    // The new female GLB is already a complete, posed-ready scene. Keep its
    // Skin/Skeleton/Organs meshes intact rather than rebuilding them through
    // the legacy male-derived skin binder.
    attachRaw(source.scene)
  } else if (source) {
    try { fit = fitAnatomy(source) } catch (error) {
      console.warn('Using direct anatomy fallback:', error)
      attachRaw(source.scene)
    }
  }
  const points = fit?.points ?? new Map<string, T.Vector3>()
  function bone(id: string, parent: string | null, pos: T.Vector3) {
    const node = new T.Bone()
    node.name = id
    node.userData.poseJointId = parentJoint(id)
    node.position.copy(pos)
    if (parent) node.position.sub(points.get(parent)!)
    node.userData.rest = node.position.clone()
    ;(parent ? bones.get(parent)! : root).add(node)
    bones.set(id, node)
    return node
  }
  for (const [key, def] of Object.entries(patientJointConfig)) {
    const id = key as PatientJointId
    if (!fit)
      points.set(
        key,
        new T.Vector3(...def.position).add(points.get(def.parent ?? '') ?? new T.Vector3()),
      )
    const node = bone(id, def.parent, points.get(id)!)
    joints.set(id, node)
    const marker = new T.Mesh(
      new T.SphereGeometry(0.009, 8, 6),
      new T.MeshStandardMaterial({ color: 0xffca70 }),
    )
    marker.visible = false
    marker.raycast = () => {}
    node.add(marker)
    markers.set(id, marker)
  }
  const chest = bone('chest', 'thoracic', points.get('thoracic')!)
  const digits = new Map<string, T.Bone[]>()
  if (fit) {
    for (const side of ['Left', 'Right'])
      for (const name of [
        'thumb',
        'index',
        'middle',
        'ring',
        'little',
        'toe1',
        'toe2',
        'toe3',
        'toe4',
        'toe5',
      ]) {
        let parent = (name.startsWith('toe') ? 'foot' : 'fingers') + side
        const segments: T.Bone[] = []
        for (const step of ['proximal', 'middle', 'distal']) {
          const id = name + '_' + step + side
          if (!points.has(id)) continue
          segments.push(bone(id, parent, points.get(id)!))
          parent = id
        }
        digits.set(name + side, segments)
      }
  }
  root.updateMatrixWorld(true)
  const skin =
    fit &&
    skinBinding(
      fit.parts.find((part) => part.layer === 'Skin')!,
      bones,
      points,
      fit.female,
    )
  const cloth = skin && lapCover(skin.body.skeleton, !!fit?.female, points.get('hipLeft')!.y)
  if (skin && cloth) root.add(skin.body, cloth)
  const internal: T.Mesh[] = []
  for (const part of fit?.parts ?? []) {
    if (part.layer === 'Skin') continue
    // A downloaded rig can contain an occasional extra structure that is not
    // represented in the teaching joint map. Keep that structure visible and
    // attached to the nearest stable trunk joint instead of failing the whole
    // patient scene during a sex switch.
    const parent = bones.get(part.binding) ?? bones.get(part.layer === 'Skeleton' ? 'chest' : 'pelvis')!
    const material = part.mesh.material.clone()
    if (part.layer === 'Skeleton') {
      material.metalness = 0
      material.roughness = 0.73
      material.color.set('#dfd4ba')
      material.onBeforeCompile = (shader) => {
        shader.vertexShader =
          'varying vec3 boneLocal;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nboneLocal = position * vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));',
          )
        shader.fragmentShader =
          'varying vec3 boneLocal;\n' +
          shader.fragmentShader.replace(
            '#include <color_fragment>',
            `
          #include <color_fragment>
          float fleck = fract(sin(dot(floor(boneLocal*820.), vec3(13.1,53.7,31.9)))*4375.);
          float grain = sin(boneLocal.x*360.+sin(boneLocal.z*127.))*cos(boneLocal.y*215.);
          diffuseColor.rgb *= 1. + .045*grain + .075*(fleck-.5)/(1.+length(fwidth(boneLocal))*1100.);
        `,
          )
      }
    }
    if (/costal cartilage|intervertebral disk/i.test(part.name)) material.color.set('#adbcb6')
    // Preserve the source mesh, its original label and its quantization transform.
    const mesh = new T.Mesh(part.mesh.geometry, material)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.name = part.name
    mesh.userData = { internal: true, layer: part.layer, poseJointId: parentJoint(part.binding) }
    mesh.raycast = function (ray, hits) {
      if (this.visible) T.Mesh.prototype.raycast.call(this, ray, hits)
    }
    mesh.matrix.copy(parent.matrixWorld).invert().multiply(part.transform)
    mesh.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale)
    parent.add(mesh)
    internal.push(mesh)
  }
  function display(
    layer: Layer,
    opacity: number,
    overrides: Record<string, { visible?: boolean }> = {},
  ) {
    for (const m of internal) {
      const label = m.name.replace(/\s*\(adapted from male\)$/i, '')
      m.visible =
        m.userData.layer === layer && (overrides[m.name] ?? overrides[label])?.visible !== false
    }
    if (!skin) return
    if (cloth) cloth.visible = layer === 'Skin' && opacity === 1
    const mat = skin.body.material
    skin.body.visible = opacity > 0
    if (mat.transparent !== opacity < 1) mat.needsUpdate = true
    mat.transparent = opacity < 1
    mat.opacity = opacity
    mat.depthWrite = opacity === 1
  }
  function breathe(phase: number) {
    chest.scale.set(1 + phase, 1, 1 + phase * 0.7)
  }
  function dispose() {
    skin?.body.geometry.dispose()
    skin?.body.material.dispose()
    skin?.body.skeleton.dispose()
    cloth?.geometry.dispose()
    cloth?.material.dispose()
    for (const marker of markers.values()) {
      marker.geometry.dispose()
      ;(marker.material as T.Material).dispose()
    }
    for (const m of internal) (m.material as T.Material).dispose()
  }
  display('Skin', 1)
  function dress(outfit: import('./skinBinding').Outfit, tone: number, color: string) {
    skin?.dress(outfit, tone, color)
    if (cloth) {
      cloth.material.color.set(outfit === 'Gown' ? '#399f9d' : '#394763')
      cloth.scale.y = outfit === 'Gown' ? 1 : 0.993
    }
  }
  return {
    root,
    joints,
    markers,
    points,
    digits,
    body: skin?.body,
    internal,
    display,
    breathe,
    dispose,
    dress,
    profile: source?.profile,
  }
}
