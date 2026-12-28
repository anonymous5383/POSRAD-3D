import { useGLTF } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import * as T from 'three'
import { useAnatomy } from '../store/anatomy'

// The original source models remain in public/models; the web copies are
// Draco/meshopt-compressed for faster loading in the simulator.
const files = { male: '/models/male_body.web.glb', female: '/models/female_body.web.glb' }
const normalized = (name: string) => name.replace(/\s+/g, '_').toLowerCase()

export function WholeBodyAnatomy() {
  const sex = useAnatomy((s) => s.sex)
  const skin = useAnatomy((s) => s.skin)
  const skeleton = useAnatomy((s) => s.skeleton)
  const organs = useAnatomy((s) => s.organs)
  const select = useAnatomy((s) => s.select)
  const { scene } = useGLTF(files[sex])
  const root = useMemo(() => scene.clone(true), [scene])
  useEffect(() => {
    root.traverse((obj) => {
      if (!(obj instanceof T.Object3D)) return
      const n = normalized(obj.name)
      if (n === 'skin') obj.visible = skin
      if (n === 'skeleton') obj.visible = skeleton
      if (n === 'organs') obj.visible = organs
      if (obj instanceof T.Mesh) {
        obj.castShadow = true
        obj.receiveShadow = true
        obj.userData.anatomyName = obj.name.replace(/_/g, ' ')
      }
    })
  }, [root, skin, skeleton, organs])
  return <primitive object={root} scale={1} onClick={(e: any) => { e.stopPropagation(); select(e.object.userData.anatomyName || e.object.name) }} />
}

useGLTF.preload(files.male)
useGLTF.preload(files.female)
