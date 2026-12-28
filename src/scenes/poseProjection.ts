import * as T from 'three'
import type { Part } from '../utils/imaging/model'
import type { Plane } from '../utils/physics'
import { patientPoseController } from '../store/patientPose'

// Snapshot after the scene updates. Project in detector centimetres so moving
// the beam or patient uses exactly the same axes as the light field.
export function poseProjection(plane: Plane, rig = patientPoseController.rig) {
  const { root, body } = rig
  if (!body || !root.parent) return []
  root.updateWorldMatrix(true, true)
  body.updateMatrixWorld(true)
  const parts: Part[] = [],
    point = new T.Vector3()
  root.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || (!mesh.userData.internal && mesh !== body)) return
    const geo = mesh.geometry
    const organ = mesh.userData.layer === 'Organs'

    const vertices = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < vertices.length / 3; i++) {
      mesh
        .getVertexPosition(i, point)
        .applyMatrix4(mesh.matrixWorld)
        .multiplyScalar(100)
        .sub(plane.origin)
      vertices[3*i] = point.dot(plane.right)
      vertices[3*i+1] = point.dot(plane.up)
      vertices[3*i+2] = point.dot(plane.normal)
    }
    parts.push({
      label: mesh.name,
      group: 'posed',
      kind:
        mesh === body
          ? 'skin'
          : !organ
            ? (/cartilage|intervertebral disk/i.test(mesh.name) ? 'cartilage' : 'bone')
            : /heart/i.test(mesh.name)
              ? 'heart'
              : /bronch|trachea/i.test(mesh.name)
                ? 'airway'
                : /lung|pulmonary lobe/i.test(mesh.name) ? 'lung' : 'organ',
      vertices,
      indices: geo.index ? geo.index.array.slice() as Uint16Array | Uint32Array
        : Uint32Array.from({ length: geo.attributes.position.count }, (_, i) => i),
    })
  })
  return parts
}
