import * as T from 'three'
import { createPortal, useLoader } from '@react-three/fiber'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { useMemo } from 'react'
import { patientPoseController, usePatientPose } from '../store/patientPose'

const files = ['left-hip', 'right-hip']
const names = ['Left hip bone', 'Right hip bone']

export function PelvisBones() {
  const visible = usePatientPose(s => s.appearance.inside)
  const sources = useLoader(OBJLoader, files.map(id => `/anatomy/bodyparts3d/pelvis/${id}.obj`))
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
    <group visible={visible} position={[0, -0.12, 0]} rotation-x={-Math.PI / 2} scale={0.0009}>
      <primitive object={group} />
    </group>, lumbar,
  )
}
