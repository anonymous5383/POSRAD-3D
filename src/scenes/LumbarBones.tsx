import * as T from 'three'
import { createPortal, useLoader } from '@react-three/fiber'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { useMemo } from 'react'
import { patientPoseController, usePatientPose } from '../store/patientPose'

const files = ['FJ3157', 'FJ3159', 'FJ3162', 'FJ3165', 'FJ3168']
const names = ['L1', 'L2', 'L3', 'L4', 'L5']

export function LumbarBones() {
  const visible = usePatientPose(s => s.appearance.inside)
  const sources = useLoader(OBJLoader, files.map(id => `/anatomy/bodyparts3d/spine/${id}.obj`))
  const group = useMemo(() => {
    const root = new T.Group()
    const material = new T.MeshStandardMaterial({ color: '#d9dfdf', roughness: 0.72 })
    sources.forEach((source, index) => {
      const bone = source.clone(true)
      bone.name = names[index]
      bone.traverse(node => {
        if (node instanceof T.Mesh) {
          node.material = material
          node.castShadow = true
          node.userData.anatomyBone = names[index]
        }
      })
      root.add(bone)
    })
    const center = new T.Box3().setFromObject(root).getCenter(new T.Vector3())
    root.position.copy(center).negate()
    return root
  }, [sources])
  const lumbar = patientPoseController.rig.joints.get('lumbar')!
  return createPortal(
    <group visible={visible} position={[0, 0.02, 0]} rotation-x={-Math.PI / 2} scale={[0.00084, 0.00084, 0.00105]}>
      <primitive object={group} />
    </group>, lumbar,
  )
}
