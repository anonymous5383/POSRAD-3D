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
  value === 'Seated'

/** Pose logic is separate from the visible mesh; each joint binds to its own parented group. */
export class PatientPoseController {
  readonly rig: PatientRig
  private pose: PatientPoseData
  private surfaceOpacity = 1

  constructor(rig: PatientRig) {
    this.rig = rig
    this.pose = {
      version: 1,
      position: 'Erect',
      heightCm: 165,
      build: 'Average',
      profile: 'Girl',
      shoulderForward: 0,
      limitsEnabled: true,
      mirrorEdits: false,
      joints: freshJointValues(),
    }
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
    // Point neutral feet along the couch so toes clear its surface.
    for (const id of ['ankleLeft', 'ankleRight'] as const) {
      const ankle = this.pose.joints[id]
      if (
        position === 'Prone' &&
        this.pose.position !== 'Prone' &&
        !ankle.plantarflexion &&
        !ankle.dorsiflexion
      )
        ankle.plantarflexion = 45
      else if (
        position !== 'Prone' &&
        this.pose.position === 'Prone' &&
        ankle.plantarflexion === 45
      )
        ankle.plantarflexion = 0
    }
    const wasSeated = this.pose.position === 'Seated'
    this.pose.position = position
    const seated = position === 'Seated'
    this.rig.joints.get('pelvis')!.position.y = seated
      ? 0.46
      : patientJointConfig.pelvis.position[1]
    if (seated) {
      for (const [hip, knee] of [
        ['hipLeft', 'kneeLeft'],
        ['hipRight', 'kneeRight'],
      ] as const) {
        if (!this.pose.joints[hip].flexion) this.pose.joints[hip].flexion = 90
        if (!this.pose.joints[knee].flexion) this.pose.joints[knee].flexion = 90
      }
    } else if (wasSeated) {
      for (const [hip, knee] of [
        ['hipLeft', 'kneeLeft'],
        ['hipRight', 'kneeRight'],
      ] as const) {
        if (this.pose.joints[hip].flexion === 90)
          this.pose.joints[hip].flexion = 0
        if (this.pose.joints[knee].flexion === 90)
          this.pose.joints[knee].flexion = 0
      }
    }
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
      const joint = this.rig.joints.get(id)!
      const base = patientJointConfig[id].position
      joint.position.z = base[2] + this.pose.shoulderForward * 0.0003
    }
    return this.getPose()
  }

  setSurfaceOpacity(opacity: number) {
    this.surfaceOpacity = T.MathUtils.clamp(opacity, 0, 1)
    this.rig.root.traverse((object) => {
      if (!(object instanceof T.Mesh) || !object.userData.poseSurface) return
      const material = object.material as T.MeshStandardMaterial
      material.transparent = this.surfaceOpacity < 1
      material.opacity = this.surfaceOpacity
      material.depthWrite = this.surfaceOpacity === 1
      material.needsUpdate = true
    })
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
    this.rig.joints.get('pelvis')!.position.y =
      patientJointConfig.pelvis.position[1]
    this.setProfile(profile)
    this.setShoulderForward(0)
    this.selectJoint(null)
    this.applyAll()
    return this.getPose()
  }

  // Two-link reach in the shoulder plane, with a small forward offset for the hand.
  reachHip(side: 'Left' | 'Right', drop = 0.39) {
    const upper = 0.285,
      lower = 0.305,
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
    this.pose.joints = freshJointValues()
    this.setPatientPosition(preset.position)
    if (name === 'Hands on hips') {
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
    this.rig.joints.get('pelvis')!.position.y =
      this.pose.position === 'Seated'
        ? 0.46
        : patientJointConfig.pelvis.position[1]
    this.setBodySize(this.pose.heightCm, this.pose.build)
    this.setProfile(this.pose.profile)
    this.setShoulderForward(this.pose.shoulderForward)
    this.applyAll()
    return this.getPose()
  }

  private applySize() {
    this.rig.profile(
      this.pose.profile === 'Boy',
      this.pose.build === 'Muscular',
    )
    const build = buildScale[this.pose.build]
    const profileWidth = this.pose.profile === 'Girl' ? 1.025 : 1
    this.rig.root.scale.set(
      build[0] * profileWidth,
      this.pose.heightCm / 170,
      build[1],
    )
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
      const side = definition.side === 'left' && motion.sideSign ? -1 : 1
      angles[motion.axis] += value * (motion.sign ?? 1) * side
    }
    node.rotation.set(
      T.MathUtils.degToRad(angles.x),
      T.MathUtils.degToRad(angles.y),
      T.MathUtils.degToRad(angles.z),
      joint.startsWith('shoulder') ? 'ZXY' : 'XYZ',
    )
    if (joint === 'fingersLeft' || joint === 'fingersRight') {
      node.rotation.set(0, 0, 0)
      const curl = this.pose.joints[joint].curl ?? 0
      const open = this.pose.joints[joint].open ?? 0
      for (const digit of node.children) {
        if (digit.name.startsWith('digit')) {
          const key = ['thumb', 'index', 'middle', 'ring', 'little'][
            Number(digit.name.slice(-1)) - 1
          ]
          digit.rotation.z =
            (joint === 'fingersLeft' ? 1 : -1) *
            T.MathUtils.degToRad(
              T.MathUtils.clamp(
                curl - open + this.pose.joints[joint][key],
                -20,
                90,
              ),
            )
        }
      }
    }
  }
}
