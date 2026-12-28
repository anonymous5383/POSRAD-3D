import { useLearn } from '../store/learn'
import { use, useEffect, useMemo, useLayoutEffect, useRef } from 'react'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useRoom } from '../store/room'
import { type Attempt, example, type Exam } from '../data/exams'
import { type AnatomyOverride, type Part, loadParts, layer, sign, transform, landmarks } from '../utils/imaging/model'
import { metres, useLightField } from './EquipmentRig'
import { patientPoseController } from '../store/patientPose'

function patientAlignedAttempt(e: Exam, a: Attempt, origin: T.Vector3, right: T.Vector3, up: T.Vector3) {
  const side = e.side === 'L' ? 'Left' : 'Right'
  const ids: Record<string, string> = {
    knee: `knee${side}`, patella: `knee${side}`, 'tibia/fibula': `knee${side}`,
    ankle: `ankle${side}`, foot: `foot${side}`, toes: `foot${side}`,
    wrist: `wrist${side}`, hand: `fingers${side}`, fingers: `fingers${side}`,
    thumb: `fingers${side}`, elbow: `elbow${side}`, forearm: `wrist${side}`,
    shoulder: `shoulder${side}`, humerus: `shoulder${side}`, hip: `hip${side}`,
    femur: `knee${side}`, pelvis: 'pelvis', acetabulum: `hip${side}`,
  }
  const joint = patientPoseController.rig.joints.get(ids[e.region] as never)
  if (!joint) return a
  const p = joint.getWorldPosition(new T.Vector3()).multiplyScalar(100).sub(origin)
  return { ...a, x: a.x + p.dot(right), y: a.y + p.dot(up) }
}

function build(parts: Part[], ghost: boolean, mode: 'Skin' | 'Skeleton' | 'Organs', overrides: Record<string, AnatomyOverride>) {
  const chunks = new Map<string, T.BufferGeometry[]>(),
    root = new T.Group()
  for (const p of parts) {
    if (overrides[p.label]?.visible === false) continue
    if (mode === 'Skin' || (mode === 'Skeleton' ? p.kind !== 'bone' : p.kind === 'bone' || p.kind === 'skin')) continue
    if (ghost && p.kind !== 'bone') continue
    const key = [p.label, layer(p), p.kind, p.group === 'shoulder' ? sign(p) : 1].join('|')
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(p.vertices, 3))
    geo.setIndex(new T.BufferAttribute(p.indices, 1))
    geo.computeVertexNormals()
    if (!chunks.has(key)) chunks.set(key, [])
    chunks.get(key)!.push(geo)
  }
  for (const [key, items] of chunks) {
    const geo = mergeGeometries(items)
    items.forEach((g) => g.dispose())
    const [label, group, kind, side] = key.split('|')
    const surface = kind === 'skin',
      bone = kind === 'bone'
    const color = ghost
      ? '#5effca'
      : bone
        ? '#f4e6cc'
        : surface
          ? '#4ed4d5'
          : kind === 'heart'
            ? '#ac575b'
            : kind === 'air'
              ? '#9e525a'
              : kind === 'vessel'
                ? '#ab6261'
                : '#9d625a'
    const mat = ghost
      ? new T.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.3,
          depthWrite: false,
          depthTest: false,
        })
      : new T.MeshStandardMaterial({
          color,
          roughness: 0.57,
          transparent: !bone,
          opacity: bone ? 1 : surface ? 0.2 : 0.62,
          depthWrite: bone,
          side: bone ? T.DoubleSide : T.FrontSide,
        })
    const obj = new T.Mesh(geo, mat)
    obj.matrixAutoUpdate = false
    obj.userData = { label, group, side: +side, surface }
    obj.renderOrder = ghost ? 12 : surface ? 1 : 0
    root.add(obj)
  }
  return root
}
function Assembly({
  e,
  a,
  parts,
  ghost = false,
  opacity,
  mode,
  overrides,
}: {
  e: Exam
  a: Attempt
  parts: Part[]
  ghost?: boolean
  opacity: number
  mode: 'Skin' | 'Skeleton' | 'Organs'
  overrides: Record<string, AnatomyOverride>
}) {
  const body = useMemo(() => build(parts, ghost, mode, overrides), [parts, ghost, mode, overrides])
  const empty = useMemo(() => new T.Group(), [])
  useLightField(ghost ? empty : body, true)
  const ref = useRef<T.Group>(null!)
  useLayoutEffect(() => {
    for (const mesh of body.children as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[]) {
      mesh.matrix.copy(transform(e, a, mesh.userData.group, mesh.userData.side))
      mesh.matrixWorldNeedsUpdate = true
      if (mesh.userData.surface) mesh.material.opacity = opacity
    }
    body.updateMatrixWorld(true)
  }, [body, e, a, opacity])
  useEffect(
    () => () =>
      body.children.forEach((obj) => {
        const m = obj as T.Mesh<T.BufferGeometry, T.Material>
        m.geometry.dispose()
        m.material.dispose()
      }),
    [body],
  )
  const progress = useRef(0)
  useFrame((state, dt) => {
    if (!ghost || progress.current === 1) return
    progress.current = Math.min(1, progress.current + dt * 2)
    ref.current.position.y = (1 - progress.current) ** 2 * 4
    state.invalidate()
  })
  return (
    <group ref={ref}>
      <primitive object={body} />
    </group>
  )
}
export function StudyAnatomy() {
  const { study, data: g, debug, focus } = useRoom()
  const point = useLearn((s) => (s.mode === 'Anatomy quiz' ? s.pin : -1))
  const { e, a, showLabels, opacity, ghost } = study!
  const mode = useRoom((s) => s.anatomyView)
  const overrides = useRoom((s) => s.anatomyOverrides)
  const parts = use(loadParts(e.asset ?? e.region))
  const { right, up, normal, origin } = g.plane
  const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right, up, normal))
  const ideal = useMemo(() => example(e), [e])
  const aligned = useMemo(
    () => patientAlignedAttempt(e, a, origin, right, up),
    [e, a, origin, right, up],
  )
  return (
    <group position={metres(origin)} quaternion={q} scale={0.01}>
      {mode !== 'Skin' && <Assembly e={e} a={aligned} parts={parts} opacity={opacity} mode={mode} overrides={overrides} />}
      {ghost && mode === 'Skeleton' && (
        <Assembly
          e={e}
          a={{ ...patientAlignedAttempt(e, ideal, origin, right, up), setup: { ...ideal.setup, shift: a.setup.shift } }}
          parts={parts}
          ghost
          opacity={0}
          mode="Skeleton"
          overrides={overrides}
        />
      )}
      {showLabels &&
        !debug &&
        !focus &&
        landmarks(e, aligned)
          .slice(0, e.region === 'ribs' ? 6 : 3)
          .map(({ label, p }, i) =>
            point >= 0 && i !== point ? null : (
              <Html
                key={label}
                position={p}
                center
                zIndexRange={[1, 0]}
                style={{ pointerEvents: 'none' }}
              >
                <div
                  data-region={e.region}
                  data-view={e.id}
                  className={'pin pin' + (e.region === 'chest' && i ? 3 - i : i)}
                >
                  <span>{point >= 0 ? "?" : "Reference · " + label}</span>
                </div>
              </Html>
            ),
          )}
    </group>
  )
}
