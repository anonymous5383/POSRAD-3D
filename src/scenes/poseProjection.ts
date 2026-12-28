import * as T from 'three'
import type { Part } from '../utils/imaging/model'
import type { Plane } from '../utils/physics'
import { patientPoseController } from '../store/patientPose'

// Snapshot after the scene updates. Project in detector centimetres so moving
// the beam or patient uses exactly the same axes as the light field.
export function poseProjection(plane: Plane) {
  const { root, body } = patientPoseController.rig
  if (!body || !root.parent) return []
  root.updateWorldMatrix(true, true)
  body.updateMatrixWorld(true)
  const parts: Part[] = [],
    point = new T.Vector3()
  root.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || (!mesh.userData.internal && mesh !== body)) return
    const geo = mesh.geometry
    const organ = mesh.userData.layer === 'Organs'
    if (organ && !/lung|heart|trachea|bronch/i.test(mesh.name)) return
    const vertices = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < vertices.length / 3; i++) {
      mesh
        .getVertexPosition(i, point)
        .applyMatrix4(mesh.matrixWorld)
        .multiplyScalar(100)
        .sub(plane.origin)
      vertices.set([point.dot(plane.right), point.dot(plane.up), point.dot(plane.normal)], 3 * i)
    }
    parts.push({
      label: mesh.name,
      group: 'posed',
      kind:
        mesh === body
          ? 'skin'
          : !organ
            ? 'bone'
            : /heart/i.test(mesh.name)
              ? 'heart'
              : /bronch|trachea/i.test(mesh.name)
                ? 'airway'
                : 'lung',
      vertices,
      indices:
        geo.attributes.position.count > 65535
          ? new Uint32Array(geo.index!.array)
          : new Uint16Array(geo.index!.array),
    })
  })
  return parts
}
