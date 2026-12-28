import * as T from 'three'
import type { Part } from '../utils/imaging/model'
import type { Plane } from '../utils/physics'
import { patientPoseController } from '../store/patientPose'

// Snapshot after the scene updates. Project in detector centimetres so moving
// the beam or patient uses exactly the same axes as the light field.
export function poseProjection(plane: Plane) {
  const { root, body } = patientPoseController.rig
  root.updateWorldMatrix(true, true)
  body.updateMatrixWorld(true)
  const parts: Part[] = [],
    point = new T.Vector3()
  root.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || (!mesh.userData.internal && mesh !== body))
      return
    const geo = mesh.geometry
    const vertices = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < vertices.length / 3; i++) {
      mesh
        .getVertexPosition(i, point)
        .applyMatrix4(mesh.matrixWorld)
        .multiplyScalar(100)
        .sub(plane.origin)
      vertices.set(
        [point.dot(plane.right), point.dot(plane.up), point.dot(plane.normal)],
        3 * i,
      )
    }
    parts.push({
      label: mesh.name,
      group: 'posed',
      kind:
        mesh === body ? 'skin' : mesh.name.endsWith('lung') ? 'lung' : 'bone',
      vertices,
      indices: new Uint16Array(geo.index!.array),
    })
  })
  return parts
}
