import * as T from 'three'
import { useLoader } from '@react-three/fiber'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { patientPoseController, usePatientPose } from '../store/patientPose'

const bones = [
  ['FJ3277', 'Left radius'], ['FJ3286', 'Left ulna'],
  ['FJ3257', 'Left capitate'], ['FJ3261', 'Left hamate'], ['FJ3268', 'Left lunate'],
  ['FJ3276', 'Left pisiform'], ['FJ3278', 'Left scaphoid'], ['FJ3283', 'Left trapezium'],
  ['FJ3284', 'Left trapezoid'], ['FJ3285', 'Left carpal (source label pending)'],
  ['FJ3240', 'Left metacarpal I'], ['FJ3243', 'Left metacarpal II'],
  ['FJ3246', 'Left metacarpal III'], ['FJ3249', 'Left metacarpal IV'], ['FJ3252', 'Left metacarpal V'],
  ['FJ3318', 'Left proximal phalanx thumb'], ['FJ3313', 'Left proximal phalanx index'],
  ['FJ3316', 'Left proximal phalanx middle'], ['FJ3317', 'Left proximal phalanx ring'], ['FJ3314', 'Left proximal phalanx little'],
  ['FJ3296', 'Left middle phalanx index'], ['FJ3299', 'Left middle phalanx middle'],
  ['FJ3291', 'Left middle phalanx ring'], ['FJ3297', 'Left middle phalanx little'],
  ['FJ3188', 'Left distal phalanx thumb'], ['FJ3183', 'Left distal phalanx index'],
  ['FJ3186', 'Left distal phalanx middle'], ['FJ3187', 'Left distal phalanx ring'], ['FJ3184', 'Left distal phalanx little'],
] as const

/** Real BodyParts3D meshes, shown with the existing internal-anatomy toggle. */
export function LeftHandBones() {
  const visible = usePatientPose((s) => s.appearance.inside)
  const objects = useLoader(OBJLoader, bones.map(([id]) => `/anatomy/bodyparts3d/hand-left/${id}.obj`))
  const prepared = useMemo(() => objects.map((source, index) => {
    const object = source.clone(true)
    object.name = bones[index][1]
    object.traverse((node) => {
      if (!(node instanceof T.Mesh)) return
      node.material = new T.MeshStandardMaterial({ color: '#d9e0e2', roughness: 0.72, metalness: 0.05 })
      node.castShadow = true
      node.receiveShadow = true
      node.userData.anatomyBone = bones[index][1]
    })
    return object
  }), [objects])
  const group = useRef<T.Group>(null)
  useFrame(() => {
    const target = group.current
    const wrist = patientPoseController.rig.joints.get('wristLeft')
    const parent = target?.parent
    if (!target || !wrist || !parent) return
    // The source wrist centre in converted patient coordinates. Re-anchor the
    // imported source as the rig moves so it cannot drift to the pelvis.
    const wristWorld = wrist.getWorldPosition(new T.Vector3())
    const wristInParent = parent.worldToLocal(wristWorld)
    const parentWorldQ = parent.getWorldQuaternion(new T.Quaternion())
    const wristWorldQ = wrist.getWorldQuaternion(new T.Quaternion())
    const wristLocalQ = parentWorldQ.invert().multiply(wristWorldQ)
    const sourceBaseQ = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0))
    // BodyParts3D's left-hand reference is palm-up. The simulator's supine
    // patient is palm-down, so flip about the forearm's long axis while
    // preserving the wrist-to-fingers direction.
    const palmFlip = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI)
    sourceBaseQ.multiply(palmFlip)
    target.quaternion.copy(wristLocalQ).multiply(sourceBaseQ)
    // The converted source wrist centre is rotated with the forearm, not left
    // at a fixed world orientation when the patient rolls or pronates.
    const anchor = new T.Vector3(-0.25, 0.82, 0.12).applyQuaternion(palmFlip).applyQuaternion(wristLocalQ)
    target.position.copy(wristInParent).sub(anchor)
  })
  if (!visible) return null
  // BodyParts3D is millimetres with Z as vertical; this converts to the patient metres.
  return <group ref={group} rotation-x={-Math.PI / 2} scale={[-0.001, 0.001, 0.001]}>
    {prepared.map((object) => <primitive key={object.uuid} object={object} />)}
  </group>
}
