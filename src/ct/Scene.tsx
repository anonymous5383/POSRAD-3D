import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as Controller } from 'three-stdlib'
import * as T from 'three'
import { disposeObject, half, painted } from '../scenes/model'
import {usePatientModel} from '../scenes/usePatientModel'
import { createPatientRig } from '../scenes/patientRig'
import { PatientPoseController } from '../scenes/patientPoseController'
import { usePrefs } from '../store/room'
import { gantry, pedestal, tabletop, lift, supports } from './scanner'
import { suite } from './suite'
import { isocenter, laserZ, parkZ, type Setup } from './exam'
import { Console } from './Console'
import type { Point } from '../data/room'

const views: Record<string, { target: Point; eye: Point; fit: number }> = {
  Overview: { target: [-0.18, 0.79, 0.945], eye: [3.015, 2.426, 4.83], fit: 1.16 },
  'Bore view': { target: [0, 1.065, 0.1], eye: [0, 1.54, 3.97], fit: 1.03 },
  Lateral: { target: [0, 0.928, 0.928], eye: [4.66, 1.69, 0.928], fit: 1.38 },
  Overhead: { target: [0, 0.937, 0.965], eye: [0, 7.06, 1.01], fit: 0.79 },
  Gantry: { target: [0, 1.183, 0.29], eye: [1.059, 1.589, 2.586], fit: 1.28 },
  'Control room': { target: [-3.68, 1.237, 0.4], eye: [-5.69, 1.73, 0.4], fit: 1.24 },
  Injector: {
    target: [-1.44, 1.195, 0.94],
    eye: [-0.738, 1.616, 2.691],
    fit: 0.84,
  },
  'Room tour': {
    target: [-0.32, 1.06, 0.128],
    eye: [-3.08, 2.95, 4.012],
    fit: 1.4,
  },
}
export const cameras = Object.keys(views)
export type CameraRequest = { view: string; zoom: number }
export function framing(view: string, aspect: number) {
  const preset = views[view] || views.Overview
  const target = new T.Vector3(...preset.target)
  const eye = new T.Vector3(...preset.eye)
    .sub(target)
    .multiplyScalar(Math.min(view === 'Control room' ? 1.44 : 4, Math.max(1, preset.fit / aspect)))
    .add(target)
  return { eye, target }
}
function Navigation({ request, pan }: { request: CameraRequest; pan: boolean }) {
  const ref = useRef<Controller>(null)
  const { camera, size, invalidate } = useThree()
  const reduced = usePrefs((p) => p.reduced)
  const aspect = size.width / size.height
  const last = useRef<CameraRequest | null>(null)
  useLayoutEffect(() => {
    const c = ref.current
    if (!c) return
    if (request.zoom && request !== last.current) {
      camera.position
        .sub(c.target)
        .multiplyScalar(request.zoom > 0 ? 0.79 : 1.26)
        .add(c.target)
    } else {
      const f = framing(request.view, aspect)
      c.target.copy(f.target)
      camera.position.copy(f.eye)
    }
    last.current = request
    c.update()
    invalidate()
  }, [request, aspect, camera, invalidate])
  return (
    <OrbitControls
      ref={ref}
      makeDefault
      enableDamping={!reduced}
      dampingFactor={0.18}
      minDistance={0.35}
      maxDistance={17}
      maxPolarAngle={Math.PI * 0.508}
      mouseButtons={{
        LEFT: pan ? T.MOUSE.PAN : T.MOUSE.ROTATE,
        MIDDLE: T.MOUSE.DOLLY,
        RIGHT: T.MOUSE.PAN,
      }}
      touches={{
        ONE: pan ? T.TOUCH.PAN : T.TOUCH.ROTATE,
        TWO: T.TOUCH.DOLLY_PAN,
      }}
    />
  )
}

// Project the laser in scanner coordinates after skinning, so its stripes follow
// the patient's surface and stay fixed in space as the table translates.
function crosshair(root: T.Object3D, enabled: { value: number }, shared: boolean) {
  root.traverse((obj) => {
    if (!(obj instanceof T.Mesh) || !(obj.material instanceof T.MeshStandardMaterial)) return
    if (shared) obj.material = obj.material.clone()
    obj.material.customProgramCacheKey = () => 'ct-alignment'
    obj.material.onBeforeCompile = (shader: Parameters<T.Material['onBeforeCompile']>[0]) => {
      shader.uniforms.laserOn = enabled
      shader.vertexShader =
        'varying vec3 scannerPosition;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n scannerPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;',
        )
      shader.fragmentShader =
        'uniform float laserOn; varying vec3 scannerPosition;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        float plane = abs(scannerPosition.z - ${laserZ / 1000});
        float sagittal = abs(scannerPosition.x);
        float level = abs(scannerPosition.y - ${isocenter / 1000});
        float d = min(plane, min(sagittal, level));
        float laser = 1.0-smoothstep(0.001,0.002+min(0.003, fwidth(d)),d);
        if(scannerPosition.z>0.29 && scannerPosition.z<1.22)
          outgoingLight=mix(outgoingLight,vec3(1.8,0.006,0.008),laserOn*laser);
        #include <opaque_fragment>
      `,
        )
    }
  })
}
function build(low: boolean,source:ReturnType<typeof usePatientModel>) {
  const room = suite(low)
  const shell = gantry(low),
    base = pedestal(low),
    tower = lift(low),
    bed = tabletop(low),
    pads = supports(low)
  const rig = createPatientRig(source),
    patient = new PatientPoseController(rig)
  patient.setPatientPosition('Supine')
  patient.setBodySize(170, 'Average')
  const laser = { value: 1 }
  crosshair(rig.root, laser, false)
  crosshair(bed, laser, true)
  crosshair(pads, laser, true)
  const lcd = painted(640, 64, () => {})
  return {
    room,
    shell,
    base,
    tower,
    bed,
    pads,
    patient,
    laser,
    lcd,
    dispose() {
      for (const item of [room.group, shell, base, tower, bed, pads]) disposeObject(item)
      rig.dispose()
      lcd.dispose()
    },
  }
}
export type SceneProps = {
  setup: Setup
  z: number
  profile: 'Girl' | 'Boy'
  laser: boolean
  active: boolean
  progress: number
  phase: string
  request: CameraRequest
  pan: boolean
  inspect: (view: string) => void
  stop: () => void
}
function Equipment({
  setup,
  z,
  profile,
  laser,
  active,
  progress,
  inspect,
  stop,
  phase,
  request,
}: SceneProps) {
  const low = usePrefs((s) => s.low)
  const source=usePatientModel(profile)
  const model = useMemo(() => build(low,source), [low,source])
  const { room, base, shell, tower, bed, pads, patient, lcd } = model
  const { feet, height, x, arms } = setup
  const { invalidate } = useThree()
  useEffect(() => () => model.dispose(), [model])
  useLayoutEffect(() => {
    patient.setProfile(profile)
    for (const joint of ['shoulderLeft', 'shoulderRight'] as const)
      patient.setJointAngle(joint, 'flexion', arms ? 176 : 0)
    invalidate()
  }, [patient, profile, arms, invalidate])
  useLayoutEffect(() => {
    model.laser.value = laser ? 1 : 0
    const c = (lcd.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#082337'
    c.fillRect(0, 0, 640, 64)
    c.fillStyle = active ? '#ffcd71' : '#73f7dc'
    c.font = 'bold 41px monospace'
    c.textAlign = 'center'
    c.fillText(
      active
        ? 'SCAN     ' + Math.round(progress * 100) + ' %'
        : (feet ? 'FFS' : 'HFS') + '    ' + Math.round(parkZ - z) + ' mm',
      320,
      47,
    )
    lcd.needsUpdate = true
    invalidate()
  }, [laser, z, active, progress, feet, lcd, invalidate, model])
  useFrame(({ camera }) => room.clip(camera.position, request.view === 'Control room'))
  const y = (isocenter - 140 + height) / 1000
  return (
    <>
      <primitive object={room.group} />
      <Console setup={setup} z={z} active={active} progress={progress} phase={phase} />
      <primitive object={shell} onDoubleClick={() => inspect('Gantry')} />
      <primitive object={base} />
      <primitive object={tower} position-y={y} />
      <group position={[x / 1000, y, z / 1000]}>
        <primitive object={bed} />
        <group rotation-y={feet ? Math.PI : 0}>
          <primitive object={pads} />
          <primitive object={patient.rig.root} rotation-x={-half} position={[0, 0.14, 0.85]} />
        </group>
      </group>
      <mesh position={[0, 1.798, 0.463]}>
        <planeGeometry args={[0.362, 0.039]} />
        <meshBasicMaterial map={lcd} />
      </mesh>
      <group position-y={isocenter / 1000}>
        <mesh position-z={0.444}>
          <ringGeometry args={[0.559, 0.589, low ? 80 : 180]} />
          <meshBasicMaterial color={active ? '#ffb32d' : '#46f1e0'} />
        </mesh>
        <mesh position-z={0.443}>
          <ringGeometry args={[0.598, 0.602, low ? 80 : 180]} />
          <meshBasicMaterial color={active ? '#ffe29c' : '#97f7ff'} />
        </mesh>
        <mesh position-z={0.202} rotation-x={half}>
          <cylinderGeometry args={[0.424, 0.424, 0.014, 84, 1, true]} />
          <meshBasicMaterial color="#b6ffff" side={T.DoubleSide} />
        </mesh>
        {active && (
          <group rotation-z={-progress * Math.PI * 12}>
            <mesh position-z={0.446}>
              <ringGeometry args={[0.557, 0.591, 48, 1, 0, Math.PI / 4]} />
              <meshBasicMaterial color="#fff8e5" />
            </mesh>
          </group>
        )}
        {[-1, 1].map((s) => (
          <mesh
            key={s}
            position={[s * 0.842, -0.189, 0.5]}
            rotation-x={half}
            onClick={(e) => {
              e.stopPropagation()
              stop()
            }}
          >
            <cylinderGeometry args={[0.034, 0.034, 0.011, 28]} />
            <meshStandardMaterial color="#e02c3a" roughness={0.32} />
          </mesh>
        ))}
        <pointLight
          position={[0, 0.24, 0.168]}
          color={active ? '#fff0cf' : '#c5faff'}
          intensity={0.24}
          distance={1.28}
        />
      </group>
    </>
  )
}
export default function Scene(props: SceneProps) {
  const low = usePrefs((p) => p.low)
  return (
    <Canvas
      flat
      shadows={low ? false : 'percentage'}
      frameloop="demand"
      dpr={low ? 0.8 : [1, 1.8]}
      gl={{ antialias: !low, alpha: false }}
      camera={{ position: views.Overview.eye, near: 0.024, far: 42, fov: 38 }}
    >
      <color attach="background" args={['#849eaf']} />
      <hemisphereLight args={['#f2f9ff', '#a4bdd5', 1.67]} />
      <directionalLight
        position={[2.28, 5.47, 2.46]}
        intensity={1.72}
        castShadow={!low}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-top={3.9}
        shadow-camera-right={3.9}
        shadow-camera-left={-3.9}
        shadow-camera-bottom={-3.9}
        shadow-camera-far={16}
        shadow-bias={-0.00021}
        shadow-normalBias={0.004}
      />
      <directionalLight position={[-3, 2.85, -2.59]} intensity={0.83} color="#cfecff" />
      <Equipment {...props} />
      <Navigation request={props.request} pan={props.pan} />
    </Canvas>
  )
}
