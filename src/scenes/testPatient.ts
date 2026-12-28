import { readFileSync } from 'node:fs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { patientFiles, jointMapFile } from './anatomyFit'
import { createPatientRig } from './patientRig'
import type { PatientProfile } from '../data/patient-rig-config'

export async function testPatient(profile: PatientProfile) {
  const bytes = readFileSync('public' + patientFiles[profile])
  const csv = readFileSync('public' + jointMapFile, 'utf8')
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(bytes.buffer as ArrayBuffer, '')
  return createPatientRig({ profile, csv, scene })
}
