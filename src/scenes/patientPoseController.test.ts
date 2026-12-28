import { describe, expect, it } from 'vitest'
import { createPatientRig } from './patientRig'
import { PatientPoseController } from './patientPoseController'
import { patientJointConfig } from '../data/patient-rig-config'
import * as T from 'three'

describe('PatientPoseController', () => {
  it('creates a parented joint for every configured patient joint', () => {
    const controller = new PatientPoseController(createPatientRig())
    expect(controller.rig.joints.size).toBe(Object.keys(patientJointConfig).length)
    expect(controller.rig.joints.get('elbowLeft')!.parent).toBe(controller.rig.joints.get('shoulderLeft'))
    expect(controller.rig.joints.get('wristRight')!.parent).toBe(controller.rig.joints.get('forearmRight'))
  })

  it('clamps anatomical ranges and expands them when limits are disabled', () => {
    const controller = new PatientPoseController(createPatientRig())
    controller.setJointAngle('kneeLeft', 'flexion', 170)
    expect(controller.getPose().joints.kneeLeft.flexion).toBe(135)
    controller.setLimitsEnabled(false)
    controller.setJointAngle('kneeLeft', 'flexion', 170)
    expect(controller.getPose().joints.kneeLeft.flexion).toBe(170)
  })

  it('keeps left and right independent unless mirroring is enabled', () => {
    const controller = new PatientPoseController(createPatientRig())
    controller.setJointAngle('shoulderLeft', 'abduction', 45)
    expect(controller.getPose().joints.shoulderRight.abduction).toBe(0)
    controller.setMirrorEdits(true)
    controller.setJointAngle('shoulderLeft', 'abduction', 80)
    expect(controller.getPose().joints.shoulderRight.abduction).toBe(80)
  })

  it('preserves joint angles across positions, supports presets and JSON round trips', () => {
    const controller = new PatientPoseController(createPatientRig())
    controller.setJointAngle('elbowRight', 'flexion', 90)
    controller.setPatientPosition('Prone')
    expect(controller.getPose().joints.elbowRight.flexion).toBe(90)
    controller.applyPreset('AP pelvis')
    expect(controller.getPose().position).toBe('Supine')
    expect(controller.getPose().joints.hipLeft.internalRotation).toBe(15)
    const copy = new PatientPoseController(createPatientRig())
    copy.loadPose(controller.getPose())
    expect(copy.getPose()).toEqual(controller.getPose())
  })

  it('moves descendants through the hierarchy and scales for patient size', () => {
    const controller = new PatientPoseController(createPatientRig())
    const forearm = controller.rig.joints.get('forearmLeft')!
    const before = forearm.getWorldPosition(new T.Vector3())
    controller.setJointAngle('shoulderLeft', 'flexion', 90)
    const after = forearm.getWorldPosition(new T.Vector3())
    expect(after.distanceTo(before)).toBeGreaterThan(0.1)
    controller.setBodySize(180, 'Large')
    expect(controller.rig.root.scale.y).toBeCloseTo(180 / 170)
    expect(controller.rig.root.scale.x).toBeGreaterThan(1)
  })
})
