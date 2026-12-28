import * as T from 'three'
import { createPortal, useLoader } from '@react-three/fiber'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { useMemo } from 'react'
import { patientPoseController, usePatientPose } from '../store/patientPose'

export function SacrumBones() {
  const visible = usePatientPose(s => s.appearance.inside)
  const source = useLoader(OBJLoader, '/anatomy/bodyparts3d/spine/FJ3393.obj')
  const bone = useMemo(() => {
    const root = source.clone(true)
    const material = new T.MeshStandardMaterial({ color: '#d9dfdf', roughness: 0.72 })
    root.name = 'Sacrum'
    root.traverse(node => {
      if (node instanceof T.Mesh) {
        node.material = material
        node.castShadow = true
        node.userData.anatomyBone = 'Sacrum'
      }
    })
    const center = new T.Box3().setFromObject(root).getCenter(new T.Vector3())
    root.position.copy(center).negate()
    return root
  }, [source])
  const lumbar = patientPoseController.rig.joints.get('lumbar')!
  return createPortal(
    <group visible={visible} position={[0, -0.12, -0.03]} rotation-x={-Math.PI / 2 - 0.08} scale={[0.00084, 0.00084, 0.0009]}>
      <primitive object={bone} />
    </group>, lumbar,
  )
}
