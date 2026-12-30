import { useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { FileLoader } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import type { PatientProfile } from '../data/patient-rig-config'
import { jointMapFile, patientFiles } from './anatomyFit'

export const configureAnatomy = (loader: GLTFLoader) => loader.setMeshoptDecoder(MeshoptDecoder)
export function usePatientModel(profile: PatientProfile) {
  const { scene } = useLoader(GLTFLoader, patientFiles[profile], configureAnatomy)
  const csv = useLoader(FileLoader, jointMapFile) as string
  return useMemo(() => {
    scene.traverse((node) => {
      // Envelope is a sealed calculation-only shell. It must never be part
      // of any teaching view (Skin, Skeleton or Organs).
      if (node.name === 'Envelope' || node.parent?.name === 'Envelope') node.visible = false
      if ((node as { isSkinnedMesh?: boolean }).isSkinnedMesh) {
        ;(node as { frustumCulled: boolean }).frustumCulled = false
      }
    })
    return { scene, profile, csv }
  }, [scene, profile, csv])
}
