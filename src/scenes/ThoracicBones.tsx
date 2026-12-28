import * as T from 'three'
import { createPortal, useLoader } from '@react-three/fiber'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { useMemo } from 'react'
import { patientPoseController, usePatientPose } from '../store/patientPose'

const files = ['FJ3158', 'FJ3160', 'FJ3163', 'FJ3166', 'FJ3169', 'FJ3171', 'FJ3173', 'FJ3174', 'FJ3175', 'FJ3154', 'FJ3155', 'FJ3156']
const names = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12']

export function ThoracicBones() {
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
  const thoracic = patientPoseController.rig.joints.get('thoracic')!
  return createPortal(
    <group visible={visible} position={[0, 0.212, 0]} rotation-x={-Math.PI / 2} scale={[0.00078, 0.00078, 0.00112]}>
      <primitive object={group} />
    </group>, thoracic,
  )
}
