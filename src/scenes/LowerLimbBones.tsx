import * as T from 'three'
import { useLoader, useFrame } from '@react-three/fiber'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { useMemo, useRef } from 'react'
import { patientPoseController, usePatientPose } from '../store/patientPose'

const files = [
  ['FJ3259', 'Left femur'], ['FJ3282', 'Left tibia'], ['FJ3260', 'Left fibula'], ['FJ3275', 'Left patella'], ['FJ3280', 'Left talus'], ['FJ3256', 'Left calcaneus'],
  ['FJ3365', 'Right femur'], ['FJ3387', 'Right tibia'], ['FJ3366', 'Right fibula'], ['FJ3381', 'Right patella'], ['FJ3385', 'Right talus'], ['FJ3360', 'Right calcaneus'],
] as const

export function LowerLimbBones() {
  const visible = usePatientPose((s) => s.appearance.inside)
  const objects = useLoader(OBJLoader, files.map(([id]) => `/anatomy/bodyparts3d/lower-limb/${id}.obj`))
  const prepared = useMemo(() => objects.map((source, index) => {
    const object = source.clone(true)
    object.name = files[index][1]
    object.traverse((node) => {
      if (!(node instanceof T.Mesh)) return
      node.material = new T.MeshStandardMaterial({ color: '#e1e6e6', roughness: 0.72, metalness: 0.04 })
      node.castShadow = true
      node.receiveShadow = true
      node.userData.anatomyBone = files[index][1]
    })
    return object
  }), [objects])
  const roots = [useRef<T.Group>(null), useRef<T.Group>(null)]
  useFrame(() => {
    for (let sideIndex = 0; sideIndex < 2; sideIndex++) {
      const root = roots[sideIndex].current
      const hip = patientPoseController.rig.joints.get(sideIndex ? 'hipRight' : 'hipLeft')
      const parent = root?.parent
      if (!root || !hip || !parent) continue
      const hipWorld = hip.getWorldPosition(new T.Vector3())
      const hipLocal = parent.worldToLocal(hipWorld)
      // Source femur heads are at the superior end of each source model.
      const anchor = new T.Vector3(sideIndex ? 0.032 : -0.032, 0.834, 0.112)
      root.position.copy(hipLocal).sub(anchor)
    }
  })
  if (!visible) return null
  return <>
    <group ref={roots[0]} rotation-x={-Math.PI / 2} scale={[-0.001, 0.001, 0.001]}>
      {prepared.slice(0, 6).map((object) => <primitive key={object.uuid} object={object} />)}
    </group>
    <group ref={roots[1]} rotation-x={-Math.PI / 2} scale={[0.001, 0.001, 0.001]}>
      {prepared.slice(6).map((object) => <primitive key={object.uuid} object={object} />)}
    </group>
  </>
}
