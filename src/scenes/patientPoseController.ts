import * as T from 'three'
import {
  movementRange,
  patientJointConfig,
  patientPosePresets,
  type PatientBuild,
  type PatientPosition,
  type PatientProfile,
  type Side,
  type JointConfig,
} from '../data/patient-rig-config'
import { buildScale } from '../data/patient-rig-config'
import type { PatientRig } from './patientRig'

export type PatientJointId = keyof typeof patientJointConfig
export type PatientPoseData = {
  version: 1
  position: PatientPosition
  heightCm: number
  build: PatientBuild
  profile: PatientProfile
  shoulderForward: number
  limitsEnabled: boolean
  mirrorEdits: boolean
  joints: Record<PatientJointId, Record<string, number>>
}

const sidePairs: Partial<Record<PatientJointId, PatientJointId>> = {
  clavicleLeft: 'clavicleRight',
  clavicleRight: 'clavicleLeft',
  scapulaLeft: 'scapulaRight',
  scapulaRight: 'scapulaLeft',
  shoulderLeft: 'shoulderRight',
  elbowLeft: 'elbowRight',
  forearmLeft: 'forearmRight',
  wristLeft: 'wristRight',
  fingersLeft: 'fingersRight',
  hipLeft: 'hipRight',
  kneeLeft: 'kneeRight',
  ankleLeft: 'ankleRight',
  footLeft: 'footRight',
  shoulderRight: 'shoulderLeft',
  elbowRight: 'elbowLeft',
  forearmRight: 'forearmLeft',
  wristRight: 'wristLeft',
  fingersRight: 'fingersLeft',
  hipRight: 'hipLeft',
  kneeRight: 'kneeLeft',
  ankleRight: 'ankleLeft',
  footRight: 'footLeft',
}

function freshJointValues() {
  return Object.fromEntries(
    Object.entries(patientJointConfig).map(([id, joint]) => [
      id,
      Object.fromEntries(
        Object.keys(joint.motions).map((movement) => [movement, 0]),
      ),
    ]),
  ) as PatientPoseData['joints']
}

const validPatientPosition = (value: unknown): value is PatientPosition =>
  value === 'Erect' ||
  value === 'Supine' ||
  value === 'Prone' ||
  value === 'Lateral decubitus left' ||
  value === 'Lateral decubitus right' ||
  value === 'Seated' ||
  value === 'Kneeling'

/** Pose logic is separate from the visible mesh; each joint binds to its own parented group. */
export class PatientPoseController {
  rig: PatientRig
  private pose: PatientPoseData

  constructor(rig: PatientRig) {
    this.rig = rig
    this.pose = {
      version: 1,
      position: 'Erect',
      heightCm: 165,
      build: 'Average',
      profile: rig.profile ?? 'Girl',
      shoulderForward: 0,
      limitsEnabled: true,
      mirrorEdits: false,
      joints: freshJointValues(),
    }
    this.applyAll()
  }

  bindRig(rig: PatientRig) {
    this.rig = rig
    this.pose.profile = rig.profile ?? this.pose.profile
    this.setShoulderForward(this.pose.shoulderForward)
    this.applyAll()
  }

  setJointAngle(joint: PatientJointId, movement: string, degrees: number) {
    const definition: JointConfig = patientJointConfig[joint]
    const motion = definition.motions[movement]
    if (!motion)
      throw new Error('Unknown movement "' + movement + '" for ' + joint)
    const [min, max] = movementRange(motion, this.pose.limitsEnabled)
    this.pose.joints[joint][movement] = T.MathUtils.clamp(degrees, min, max)
    this.applyJoint(joint)
    if (this.pose.mirrorEdits && definition.side) {
      const pair = sidePairs[joint]
      const paired: JointConfig | undefined = pair
        ? patientJointConfig[pair]
        : undefined
      if (pair && paired?.motions[movement]) {
        this.pose.joints[pair][movement] = this.pose.joints[joint][movement]
        this.applyJoint(pair)
      }
    }
    return this.getPose()
  }

  getPose(): PatientPoseData {
    return {
      ...this.pose,
      joints: Object.fromEntries(
        Object.entries(this.pose.joints).map(([joint, values]) => [
          joint,
          { ...values },
        ]),
      ) as PatientPoseData['joints'],
    }
  }

  setLimitsEnabled(enabled: boolean) {
    this.pose.limitsEnabled = enabled
    for (const joint of Object.keys(patientJointConfig) as PatientJointId[]) {
      const definition: JointConfig = patientJointConfig[joint]
      for (const [movement, value] of Object.entries(this.pose.joints[joint])) {
        const motion = definition.motions[movement]
        const [min, max] = movementRange(motion, enabled)
        this.pose.joints[joint][movement] = T.MathUtils.clamp(value, min, max)
      }
    }
    this.applyAll()
    return this.getPose()
  }

  setMirrorEdits(enabled: boolean) {
    this.pose.mirrorEdits = enabled
    return this.getPose()
  }

  mirrorFrom(side: Side) {
    const sourceSide = side
    for (const joint of Object.keys(patientJointConfig) as PatientJointId[]) {
      const definition: JointConfig = patientJointConfig[joint]
      if (definition.side !== sourceSide) continue
      const pair = sidePairs[joint]
      if (!pair) continue
      const paired: JointConfig = patientJointConfig[pair]
      for (const movement of Object.keys(definition.motions)) {
        if (paired.motions[movement])
          this.pose.joints[pair][movement] = this.pose.joints[joint][movement]
      }
      this.applyJoint(pair)
    }
    return this.getPose()
  }

  setPatientPosition(position: PatientPosition) {
    const previous = this.pose.position
    // Set the supporting joints together so a leftover asymmetric leg pose
    // cannot keep the patient off the stool. Preserve upper-body edits.
    for (const side of ['Left', 'Right']) {
      const hip = this.pose.joints[('hip' + side) as PatientJointId]
      const knee = this.pose.joints[('knee' + side) as PatientJointId]
      const ankle = this.pose.joints[('ankle' + side) as PatientJointId]
      if (previous === 'Seated' || previous === 'Kneeling') {
        if (previous === 'Seated' && hip.flexion === 90) hip.flexion = 0
        if (knee.flexion === (previous === 'Seated' ? 90 : 102))
          knee.flexion = 0
      }
      if (
        (previous === 'Prone' || previous === 'Kneeling') &&
        ankle.plantarflexion === 45
      )
        ankle.plantarflexion = 0
      if (position === 'Seated' || position === 'Kneeling') {
        for (const joint of [hip, knee, ankle])
          for (const key of Object.keys(joint)) joint[key] = 0
        hip.flexion = position === 'Seated' ? 90 : 0
        knee.flexion = position === 'Seated' ? 90 : 102
      }
      // A supine patient relaxes onto the tabletop. Keep the lower limbs
      // nearly extended with a small physiological bend so the heels, calves
      // and knees do not appear rigid or suspended above the couch.
      if (position === 'Supine' || position === 'Prone') {
        hip.flexion = Math.min(hip.flexion, 6)
        knee.flexion = Math.min(knee.flexion, 8)
        ankle.dorsiflexion = Math.max(ankle.dorsiflexion, 3)
        ankle.plantarflexion = position === 'Prone'
          ? Math.min(ankle.plantarflexion, 10)
          : Math.min(ankle.plantarflexion, 4)
      }
      if (
        position === 'Kneeling' &&
        !ankle.plantarflexion &&
        !ankle.dorsiflexion
      )
        ankle.plantarflexion = 45
    }
    if (position === 'Supine' || position === 'Prone') {
      for (const side of ['Left', 'Right']) {
        const shoulder = this.pose.joints[('shoulder' + side) as PatientJointId]
        const elbow = this.pose.joints[('elbow' + side) as PatientJointId]
        shoulder.flexion = Math.min(shoulder.flexion, position === 'Prone' ? 14 : 8)
        shoulder.abduction = Math.min(shoulder.abduction, position === 'Prone' ? 18 : 12)
        elbow.flexion = Math.min(elbow.flexion, 18)
      }
    }
    this.pose.position = position
    this.applyAll()
    return this.getPose()
  }

  setBodySize(heightCm: number, build: PatientBuild) {
    this.pose.heightCm = T.MathUtils.clamp(heightCm, 145, 200)
    this.pose.build = build
    this.applySize()
    return this.getPose()
  }

  setProfile(profile: PatientProfile) {
    this.pose.profile = profile
    this.applySize()
    return this.getPose()
  }

  setShoulderForward(value: number) {
    this.pose.shoulderForward = T.MathUtils.clamp(value, 0, 100)
    for (const id of ['shoulderLeft', 'shoulderRight'] as PatientJointId[]) {
      this.applyJoint(id)
    }
    return this.getPose()
  }

  selectJoint(joint: PatientJointId | null) {
    for (const [id, marker] of this.rig.markers) {
      const material = marker.material as T.MeshStandardMaterial
      marker.visible = id === joint
      material.color.set(id === joint ? '#ffca70' : '#55c9bc')
      material.emissive.set(id === joint ? '#755321' : '#134d49')
    }
  }

  resetJoint(joint: PatientJointId) {
    for (const movement of Object.keys(patientJointConfig[joint].motions))
      this.pose.joints[joint][movement] = 0
    this.applyJoint(joint)
    return this.getPose()
  }

  resetAll() {
    const { profile } = this.pose
    this.pose = {
      version: 1,
      position: 'Erect',
      heightCm: 165,
      build: 'Average',
      profile,
      shoulderForward: 0,
      limitsEnabled: true,
      mirrorEdits: false,
      joints: freshJointValues(),
    }
    this.setProfile(profile)
    this.setShoulderForward(0)
    this.selectJoint(null)
    this.applyAll()
    return this.getPose()
  }

  // Two-link reach in the shoulder plane, with a small forward offset for the hand.
  reachHip(side: 'Left' | 'Right', drop = 0.39) {
    const upper = this.rig.joints
        .get(('elbow' + side) as PatientJointId)!
        .position.length(),
      lower =
        this.rig.joints
          .get(('wrist' + side) as PatientJointId)!
          .position.length() + 0.073,
      twist = T.MathUtils.degToRad(70)
    const bend = Math.acos(
      T.MathUtils.clamp(
        (drop * drop - upper * upper - lower * lower) / (2 * upper * lower),
        -1,
        1,
      ),
    )
    const spread = Math.atan2(
      lower * Math.sin(bend) * Math.sin(twist),
      upper + lower * Math.cos(bend),
    )
    const shoulder = ('shoulder' + side) as PatientJointId
    this.setJointAngle(shoulder, 'abduction', T.MathUtils.radToDeg(spread) + 4)
    this.setJointAngle(shoulder, 'internalRotation', 70)
    this.setJointAngle(
      ('elbow' + side) as PatientJointId,
      'flexion',
      T.MathUtils.radToDeg(bend),
    )
  }

  applyPreset(name: keyof typeof patientPosePresets) {
    const preset = patientPosePresets[name]
    this.pose.shoulderForward = name === 'Standing PA' ? 100 : 0
    this.pose.joints = freshJointValues()
    this.setPatientPosition(preset.position)
    if (name === 'Hands on hips' || name === 'Standing PA') {
      this.reachHip('Left')
      this.reachHip('Right')
      return this.getPose()
    }
    for (const [joint, movements] of Object.entries(preset.joints)) {
      for (const [movement, value] of Object.entries(movements))
        this.setJointAngle(joint as PatientJointId, movement, Number(value))
    }
    return this.getPose()
  }

  loadPose(raw: unknown) {
    if (
      !raw ||
      typeof raw !== 'object' ||
      (raw as { version?: unknown }).version !== 1
    )
      throw new Error('Unsupported patient pose JSON')
    const value = raw as Partial<PatientPoseData>
    if (value.position && !validPatientPosition(value.position))
      throw new Error('Unknown patient position')
    this.pose = {
      ...this.pose,
      position: value.position ?? this.pose.position,
      heightCm: T.MathUtils.clamp(
        value.heightCm ?? this.pose.heightCm,
        145,
        200,
      ),
      build:
        value.build && value.build in buildScale
          ? value.build
          : this.pose.build,
      profile: value.profile === 'Girl' ? 'Girl' : 'Boy',
      shoulderForward: T.MathUtils.clamp(value.shoulderForward ?? 0, 0, 100),
      limitsEnabled: value.limitsEnabled ?? true,
      mirrorEdits: value.mirrorEdits ?? false,
      joints: freshJointValues(),
    }
    for (const [joint, movements] of Object.entries(value.joints ?? {})) {
      if (!(joint in patientJointConfig) || !movements) continue
      const definition: JointConfig =
        patientJointConfig[joint as PatientJointId]
      for (const [movement, degrees] of Object.entries(movements)) {
        if (
          definition.motions[movement] &&
          typeof degrees === 'number' &&
          Number.isFinite(degrees)
        )
          this.setJointAngle(joint as PatientJointId, movement, degrees)
      }
    }
    this.selectJoint(null)
    this.setBodySize(this.pose.heightCm, this.pose.build)
    this.setProfile(this.pose.profile)
    this.setShoulderForward(this.pose.shoulderForward)
    this.applyAll()
    return this.getPose()
  }

  private applySize() {
    const build = buildScale[this.pose.build]
    this.rig.root.scale.set(build[0], this.pose.heightCm / 170, build[1])
  }

  private applyAll() {
    for (const joint of Object.keys(patientJointConfig) as PatientJointId[])
      this.applyJoint(joint)
    this.applySize()
  }

  private applyJoint(joint: PatientJointId) {
    const node = this.rig.joints.get(joint)
    if (!node) return
    const definition: JointConfig = patientJointConfig[joint]
    const angles: Record<'x' | 'y' | 'z', number> = { x: 0, y: 0, z: 0 }
    for (const [movement, value] of Object.entries(this.pose.joints[joint])) {
      const motion = definition.motions[movement]
      if (!motion) continue
      const side = definition.side === 'right' && motion.sideSign ? -1 : 1
      angles[motion.axis] += value * (motion.sign ?? 1) * side
    }
    // Share arm elevation with the girdle after the initial setting phase.
    if (/^(shoulder|scapula|clavicle)/.test(joint)) {
      const side = definition.side === 'left' ? 'Left' : 'Right'
      const sign = side === 'Left' ? 1 : -1
      const arm = this.pose.joints[`shoulder${side}`]
      const elevation = Math.max(arm.abduction - arm.adduction, arm.flexion - arm.extension)
      const share = T.MathUtils.clamp((elevation - 30) / 3, 0, 50)
      const forward = this.pose.shoulderForward / 100
      if (joint.startsWith('clavicle')) {
        angles.y -= sign * forward * 14
        angles.z += sign * (share * .25 - forward * 3)
      } else if (joint.startsWith('scapula')) {
        angles.z += sign * share * .75
        angles.y -= sign * forward * 10
        angles.x -= share * .2
      } else {
        this.applyJoint(`clavicle${side}`)
        this.applyJoint(`scapula${side}`)
        angles.z -= sign * share
      }
    }
    node.rotation.set(
      T.MathUtils.degToRad(angles.x),
      T.MathUtils.degToRad(angles.y),
      T.MathUtils.degToRad(angles.z),
      joint.startsWith('shoulder') ? 'ZXY' : 'XYZ',
    )
    // Both meshes face +Z, with the patient's left at +X. Account for
    // their different arm spreads before applying the requested angles.
    if (joint.startsWith('shoulder') && this.rig.profile) {
      const spread = this.rig.profile === 'Girl' ? 18 : 2
      const sign = definition.side === 'left' ? 1 : -1
      node.rotateZ(-sign * T.MathUtils.degToRad(spread))
    }
    // Align flexion and deviation to the fitted forearm rather than world axes.
    if (joint.startsWith('wrist') || joint.startsWith('elbow')) {
      const side = definition.side === 'left' ? 'Left' : 'Right'
      const axis = this.rig.joints.get(`wrist${side}`)!.position.clone().normalize()
      const basis = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0), axis)
      if (joint.startsWith('wrist')) node.quaternion.premultiply(basis).multiply(basis.invert())
      else node.rotateZ((side === 'Left' ? 1 : -1) * .075 * Math.sin(Math.abs(node.rotation.x)))
    }
    if (joint.startsWith('forearm')) {
      const wrist = this.rig.joints.get(
        definition.side === 'left' ? 'wristLeft' : 'wristRight',
      )!
      node.quaternion.setFromAxisAngle(
        wrist.position.clone().normalize(),
        T.MathUtils.degToRad(-angles.y),
      )
    }
    const toes = joint.startsWith('foot')
    if (joint.startsWith('fingers') || toes) {
      node.rotation.set(0, 0, 0)
      const values = this.pose.joints[joint]
      const bend = toes
        ? values.flexion - values.extension
        : values.curl - values.open
      for (const key of toes
        ? ['toe1', 'toe2', 'toe3', 'toe4', 'toe5']
        : ['thumb', 'index', 'middle', 'ring', 'little']) {
        const segments =
          this.rig.digits.get(
            key + (definition.side === 'left' ? 'Left' : 'Right'),
          ) ?? []
        const angle = T.MathUtils.degToRad(
          T.MathUtils.clamp(
            bend + values[key],
            toes ? -60 : -35,
            toes ? 55 : 95,
          ),
        )
        segments.forEach((segment, index) => {
          segment.rotation.x =
            angle *
            (index === 0 ? 1 : index === 1 ? 0.72 : 0.42) *
            (toes ? 1 : -1)
        })
      }
    }
  }
}
