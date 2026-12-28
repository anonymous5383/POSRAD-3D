import * as T from 'three'
import { useLoader, useFrame } from '@react-three/fiber'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { useMemo, useRef } from 'react'
import { patientPoseController, usePatientPose } from '../store/patientPose'

const files = [
  ['FJ3237', 'Left clavicle'], ['FJ3279', 'Left scapula'],
  ['FJ3362', 'Right clavicle'], ['FJ3384', 'Right scapula'],
] as const

export function ShoulderGirdleBones() {
  const visible = usePatientPose((s) => s.appearance.inside)
  const objects = useLoader(OBJLoader, files.map(([id]) => `/anatomy/bodyparts3d/shoulder-girdle/${id === 'FJ3237' ? 'clavicle-left' : id === 'FJ3279' ? 'scapula-left' : id === 'FJ3362' ? 'clavicle-right' : 'scapula-right'}.obj`))
  const prepared = useMemo(() => objects.map((source, i) => {
    const object = source.clone(true); object.name = files[i][1]
    object.traverse((node) => { if (node instanceof T.Mesh) { node.material = new T.MeshStandardMaterial({ color: '#d8dfdf', roughness: 0.7 }); node.castShadow = true; node.userData.anatomyBone = files[i][1] } })
    return object
  }), [objects])
  const roots = [useRef<T.Group>(null), useRef<T.Group>(null)]
  useFrame(() => {
    for (let side = 0; side < 2; side++) {
      const root = roots[side].current, joint = patientPoseController.rig.joints.get(side ? 'shoulderRight' : 'shoulderLeft'), parent = root?.parent
      if (!root || !joint || !parent) continue
      const p = parent.worldToLocal(joint.getWorldPosition(new T.Vector3()))
      root.position.copy(p).sub(new T.Vector3(side ? 0.14 : -0.14, 1.337, 0.103))
    }
  })
  if (!visible) return null
  return <>
    <group ref={roots[0]} rotation-x={-Math.PI / 2} scale={[-0.001, 0.001, 0.001]}>{prepared.slice(0, 2).map((o) => <primitive key={o.uuid} object={o} />)}</group>
    <group ref={roots[1]} rotation-x={-Math.PI / 2} scale={[0.001, 0.001, 0.001]}>{prepared.slice(2).map((o) => <primitive key={o.uuid} object={o} />)}</group>
  </>
}
