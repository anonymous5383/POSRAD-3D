import * as T from 'three'
import { createPortal, useLoader } from '@react-three/fiber'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { useMemo } from 'react'
import { patientPoseController, usePatientPose } from '../store/patientPose'

const files = ['frontal', 'occipital', 'sphenoid', 'ethmoid', 'mandible', 'parietal-left', 'parietal-right', 'temporal-left', 'temporal-right', 'maxilla-left', 'maxilla-right']

export function SkullBones() {
  const visible = usePatientPose(s => s.appearance.inside)
  const sources = useLoader(OBJLoader, files.map(name => `/anatomy/bodyparts3d/skull/${name}.obj`))
  const skull = useMemo(() => {
    const group = new T.Group()
    const material = new T.MeshStandardMaterial({ color: '#d9dfdf', roughness: 0.7 })
    sources.forEach((source, index) => {
      const bone = source.clone(true)
      bone.name = files[index]
      bone.traverse(node => {
        if (node instanceof T.Mesh) {
          node.material = material
          node.castShadow = true
          node.userData.anatomyBone = bone.name
        }
      })
      group.add(bone)
    })
    // Recenter the assembled OBJ in its native coordinates before scaling.
    const center = new T.Box3().setFromObject(group).getCenter(new T.Vector3())
    group.position.copy(center).negate()
    return group
  }, [sources])
  const head = patientPoseController.rig.joints.get('head')!
  // Head-weighted skin bounds center in bind space minus the head pivot (1.533 m).
  return createPortal(
    <group visible={visible} position={[0, 0.04782, 0.012455]} rotation-x={-Math.PI / 2} scale={[0.0009, 0.0009, 0.00094]}>
      <primitive object={skull} />
    </group>, head,
  )
}
