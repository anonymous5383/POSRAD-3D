import * as T from 'three'
import { Line } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useRoom } from '../store/room'
import { planePoint, type Geometry, rad } from '../utils/physics'
import * as items from './equipment'
import { disposeObject, painted } from './model'

export const metres = (point: T.Vector3) => point.clone().multiplyScalar(0.01)
export function headOrientation(g: Geometry) {
  // The local -Y axis is the tube exit. +Z points out through the control face.
  return new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(g.up, g.ray.clone().negate(), g.right),
  )
}
export function headAnchor(g: Geometry) {
  return new T.Vector3(-0.28, 0.01, 0.214).applyQuaternion(headOrientation(g)).add(metres(g.source))
}
function detectorRotation(g: Geometry) {
  const { right, up, normal } = g.plane
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right, up, normal))
}

// Draw on the actual receiver, table and clothed patient triangles. At each visible
// surface fragment, project back onto a virtual square one metre from the focus.
// This is a positioning light. It has no tissue attenuation or X-ray image formation.
export function useLightField(root: T.Object3D, anatomy = false) {
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    const uniforms = {
      source: { value: new T.Vector3() },
      beam: { value: new T.Vector3() },
      horizontal: { value: new T.Vector3() },
      vertical: { value: new T.Vector3() },
      span: { value: new T.Vector2() },
      edges: { value: true },
      fill: { value: true },
      normal: { value: new T.Vector3() },
      gap: { value: 1 },
    }
    const mat = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      vertexShader: `
       varying vec3 world;
       #include <common>
       #include <skinning_pars_vertex>
       void main(){
         #include <skinbase_vertex>
         #include <begin_vertex>
         #include <skinning_vertex>
         vec4 p=modelMatrix*vec4(transformed,1.);
         world=p.xyz;
         gl_Position=projectionMatrix*viewMatrix*p;
       }`,
      fragmentShader: `
       varying vec3 world;
       uniform vec3 source,beam,horizontal,vertical,normal;
       uniform float gap;
       uniform vec2 span;
       uniform bool edges,fill;
       void main(){
         vec3 p=world-source;
         float depth=dot(p,beam);
         if(depth<=0. || -dot(p,normal)>gap+.003)discard;
         vec2 uv=abs(vec2(dot(p,horizontal),dot(p,vertical)) / depth);
         vec2 edge=span-uv;
         if(min(edge.x,edge.y)<-.002)discard;
         vec2 aa=max(fwidth(uv),vec2(.0004));
         float boundary=1.-smoothstep(.5,2.,min(edge.x/aa.x,edge.y/aa.y));
         float crosshair=1.-smoothstep(.00045,.001+max(aa.x,aa.y),min(uv.x,uv.y));
         float optical= smoothstep(-.002,.003,min(edge.x,edge.y))/((1.+.28*dot(uv,uv))*(1.+.26*depth*depth));
        vec4 light=vec4(1.,.965,.86,fill? ${anatomy ? '0.15' : '0.36'} :0.);
         if(edges)light=mix(light,vec4(1.,.98,.88,.66),boundary);
         if(fill)light=mix(light,vec4(1.,.09,.035,${anatomy ? '0.45' : '0.91'}),crosshair);
         light.a*=optical; gl_FragColor=light;
       }`,
    })
    const targets: T.Mesh[] = []
    root.traverse((obj) => {
      if (obj instanceof T.Mesh && !obj.userData.internal) targets.push(obj)
    })
    const layers = targets.map((parent) => {
      const mesh =
        parent instanceof T.SkinnedMesh
          ? new T.SkinnedMesh(parent.geometry, mat)
          : new T.Mesh(parent.geometry, mat)
      if (mesh instanceof T.SkinnedMesh && parent instanceof T.SkinnedMesh) {
        mesh.bind(parent.skeleton, parent.bindMatrix)
        mesh.frustumCulled = false
      }
      mesh.renderOrder = 2
      mesh.raycast = () => {}
      parent.add(mesh)
      return mesh
    })
    const update = (s: ReturnType<typeof useRoom.getState>) => {
      const { data: g, setup } = s
      mat.visible = s.machineOn && (s.light || s.borders) && !g.closed
      uniforms.source.value.copy(metres(g.source))
      uniforms.normal.value.copy(g.plane.normal)
      uniforms.gap.value = setup.gap * 0.01
      uniforms.beam.value.copy(g.ray)
      uniforms.horizontal.value.copy(g.fieldRight)
      uniforms.vertical.value.copy(g.fieldUp)
      uniforms.span.value.set(setup.width / 200, setup.height / 200)
      uniforms.edges.value = s.borders
      uniforms.fill.value = s.light
      invalidate()
    }
    update(useRoom.getState())
    const stop = useRoom.subscribe(update)
    return () => {
      stop()
      layers.forEach((mesh) => mesh.removeFromParent())
      mat.dispose()
    }
  }, [root, invalidate, anatomy])
}

function Beam() {
  const g = useRoom((s) => s.data)
  const light = useRoom((s) => s.light)
  const powered = useRoom((s) => s.machineOn)
  const frame = g.hits ? (g.spill ? '#f6b94a' : '#49d7b3') : '#ff6259'
  const borders = useRoom((s) => s.borders)
  const central = useRoom((s) => s.central)
  const source = metres(g.source)
  const corners = g.corners.map(metres)
  const hit = metres(g.hit)
  // Truncate the display at the exit port. Surface and detector intersections
  // still use the true focal spot at the pivot.
  // Each corner reaches the exit plane at a different distance on a tilted detector.
  const exit = (p: T.Vector3) => source.clone().lerp(p, 0.405 / p.clone().sub(source).dot(g.ray))
  const sides = useMemo(() => {
    const positions: number[] = []
    corners.forEach((p, i) => {
      const next = corners[(i + 1) % 4]
      for (const x of [exit(p), p, next, exit(p), next, exit(next)]) positions.push(...x.toArray())
    })
    return new Float32Array(positions)
  }, [g])
  return (
    <group name="teaching-lines" visible={powered && !g.closed}>
      {central && (
        <>
          <Line
            points={[exit(hit), hit]}
            color="#ff6551"
            lineWidth={2}
            transparent
            opacity={0.34}
            depthWrite={false}
            renderOrder={4}
          />
          <mesh position={hit} renderOrder={10}>
            <sphereGeometry args={[0.009, 12, 12]} />
            <meshBasicMaterial color="#ff5243" transparent depthTest={false} depthWrite={false} />
          </mesh>
        </>
      )}
      {light && !g.closed && (
        <mesh frustumCulled={false} renderOrder={1}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[sides, 3]} />
          </bufferGeometry>
          <meshBasicMaterial
            color="#fff6dc"
            transparent
            opacity={0.012}
            side={T.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
      {borders && !g.closed && (
        <>
          <Line
            points={[...corners, corners[0]]}
            color={frame}
            lineWidth={1.6}
            transparent
            opacity={0.7}
            depthTest={false}
            depthWrite={false}
            renderOrder={7}
          />
        </>
      )}
    </group>
  )
}
function Receptor() {
  const setup = useRoom((s) => s.setup)
  const g = useRoom((s) => s.data)
  const outline = useRoom((s) => s.outline)
  const label = setup.marker?.side
  const mark = useMemo(
    () =>
      painted(128, 192, (c, w, h) => {
        c.fillStyle = '#0c1821'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#fff'
        c.font = 'bold 132px sans-serif'
        c.textAlign = 'center'
        c.fillText(label ?? '', 64, 145)
      }),
    [label],
  )
  useEffect(() => () => mark.dispose(), [mark])
  const frame = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1],
  ].map(([a, b]) => metres(planePoint(g.plane, { x: (a * g.w) / 2, y: (b * g.h) / 2 })))
  const alignment =
    !g.hits || g.closed
      ? '#ff6961'
      : g.spill || Math.hypot(g.offset.x, g.offset.y) > 1
        ? '#ffbf5c'
        : '#48e4aa'
  const rotation = detectorRotation(g)
  return (
    <>
      <group position={metres(g.plane.origin)} quaternion={rotation}>
        <mesh position-z={-0.006}>
          <boxGeometry args={[g.w / 100 + 0.012, g.h / 100 + 0.012, 0.012]} />
          <meshStandardMaterial
            color={
              setup.receptor === 'DR panel'
                ? '#244b60'
                : setup.receptor === 'CR plate'
                  ? '#238e90'
                  : '#596373'
            }
          />
        </mesh>
        {outline && (
          <mesh renderOrder={5}>
            <planeGeometry args={[g.w / 100, g.h / 100]} />
            <meshBasicMaterial
              color={alignment}
              side={T.DoubleSide}
              transparent
              opacity={0.105}
              depthTest={false}
              depthWrite={false}
            />
          </mesh>
        )}
        {setup.marker && (
          <mesh renderOrder={11} position={[setup.marker.x / 100, setup.marker.y / 100, 0.001]}>
            <planeGeometry args={[0.02, 0.03]} />
            <meshBasicMaterial
              map={mark}
              transparent
              depthWrite={false}
              depthTest={false}
              side={T.DoubleSide}
            />
          </mesh>
        )}
      </group>
      {outline && (
        <>
          <Line
            points={frame}
            color={alignment}
            lineWidth={2.3}
            transparent
            depthWrite={false}
            depthTest={false}
            renderOrder={6}
          />
          {[
            [1, 0],
            [0, 1],
          ].map(([x, y]) => (
            <Line
              key={x}
              points={[-1, 1].map((k) =>
                metres(planePoint(g.plane, { x: k * x * 2.2, y: k * y * 2.2 })),
              )}
              color="#42ffe1"
              lineWidth={2}
              transparent
              depthWrite={false}
              depthTest={false}
              renderOrder={8}
            />
          ))}
        </>
      )}
    </>
  )
}

function TubeAssembly({ low }: { low: boolean }) {
  const s = useRoom((r) => r.setup)
  const g = useRoom((r) => r.data)
  const source = metres(g.source)
  const mobile = useRoom((r) => r.mobileUnit)
  const mobilePosition = useRoom((r) => r.mobilePosition)
  const mobileYaw = useRoom((r) => r.mobileYaw)
  const mobileArmYaw = useRoom((r) => r.mobileArmYaw)
  const mobileArmExtension = useRoom((r) => r.mobileArmExtension)
  const mobileWirelessDetector = useRoom((r) => r.mobileWirelessDetector)
  const cart = useRef<T.Group>(null!)
  const mast = useRef<T.Mesh>(null!)
  const boom = useRef<T.Mesh>(null!)
  const pivot = useRef<T.Mesh>(null!)
  const column = useRef<T.Group>(null!),
    head = useRef<T.Group>(null!),
    bridge = useRef<T.Group>(null!),
    carriage = useRef<T.Group>(null!),
    extension = useRef<T.Group>(null!),
    visualSource = useRef(source.clone()),
    visualRotation = useRef(headOrientation(g))
  const parts = useMemo(
    () => ({
      bedside: items.mobile(low, true),
      bridge: items.bridge(low),
      carriage: items.carriage(low),
      extension: items.column(low),
      tube: items.tube(low),
      collimator: items.collimator(low),
      tray: items.tray(low),
      bucky: items.wallCarriage(low),
    }),
    [low],
  )
  useLightField(parts.bucky)
  useEffect(() => () => Object.values(parts).forEach(disposeObject), [parts])
  const powered = useRoom((r) => r.machineOn)
  const lamp = useRoom((r) => r.light)
  const technique = useRoom((r) => r.study?.a)
  const buckyRef = useRef<T.Group>(null!)
  const other = useRoom((r) => r.other)
  const wall = s.station === 'wall' ? s : other
  const table = s.station === 'table' ? s : other
  useLayoutEffect(() => {
    // The head display reads the same SID and shutter settings as the panel.
    const panel = parts.tube.children.find((m) => m instanceof T.Mesh && m.material.map) as T.Mesh<
      T.PlaneGeometry,
      T.MeshBasicMaterial
    >
    const map = panel.material.map!
    const c = (map.image as HTMLCanvasElement).getContext('2d') as CanvasRenderingContext2D
    const upright = s.station === 'wall'
    const width = upright ? 210 : 320,
      height = upright ? 320 : 210
    c.save()
    if (upright) {
      c.translate(320, 0)
      c.rotate(Math.PI / 2)
    }
    c.fillStyle = '#112638'
    c.fillRect(0, 0, width, height)
    c.fillStyle = '#126273'
    c.fillRect(0, 0, width, 31)
    c.fillStyle = '#94fbf6'
    c.font = 'bold 16px sans-serif'
    c.fillText('POSIRAD   /   SIMULATION', 9, 22)
    ;['SID', 'WIDTH', 'HEIGHT'].forEach((text, i) => {
      const x = upright ? 8 : 8 + i * 104,
        y = upright ? 42 + 82 * i : 44
      c.fillStyle = '#244258'
      c.fillRect(x, y, upright ? 194 : 95, upright ? 73 : 112)
      c.font = 'bold 16px sans-serif'
      c.fillStyle = '#dbeff7'
      c.fillText(text, x + 9, y + 24)
      c.font = 'bold 26px monospace'
      c.fillStyle = '#59ffcf'
      c.fillText([g.sid, s.width, s.height][i].toFixed(1), x + 6, y + (upright ? 57 : 76))
    })
    c.fillStyle = '#95d5df'
    c.font = '15px sans-serif'
    c.font = 'bold 13px monospace'
    c.fillText('cm @ 100   /   ' + g.incidence.toFixed(1) + '°', 10, upright ? 306 : 175)
    if (technique) {
      c.fillStyle = '#d5fff7'
      c.font = 'bold 17px monospace'
      c.fillText(technique.kv + ' kVp     ' + technique.mas + ' mAs', 12, upright ? 286 : 200)
    }
    if (!powered) {
      c.fillStyle = '#101a21'
      c.fillRect(0, 0, width, height)
    }
    c.fillStyle = 'rgba(0,0,0,.09)'
    for (let i = 0; i < height; i++) c.fillRect(0, i, width, 0.25)
    c.restore()
    map.needsUpdate = true
    if (mobile) {
      const display = parts.bedside.children.find(m => m instanceof T.Mesh && m.material.map) as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>
      const texture = display.material.map!
      const ctx = (texture.image as HTMLCanvasElement).getContext('2d')!
      ctx.drawImage(map.image as HTMLCanvasElement, 0, 0, 320, 210)
      texture.needsUpdate = true
    }
  }, [parts, g, s, technique, powered, mobile])
  useLayoutEffect(() => {
    // Switching stations must not drag a mobile arm through the room.
    visualSource.current.copy(source)
    visualRotation.current.copy(headOrientation(g))
  }, [mobile, s.station])
  useFrame(({ camera, invalidate }, delta) => {
    const target = source
    const carriageY = wall.shift * 0.01
    const b = buckyRef.current.position
    b.y = T.MathUtils.damp(b.y, carriageY, 10, Math.min(delta, 0.06))
    if (
      Math.abs(b.y - carriageY) > 0.0001 ||
      visualSource.current.distanceToSquared(target) > 1e-8 ||
      visualRotation.current.angleTo(headOrientation(g)) > 0.0001
    )
      invalidate()
    else {
      b.y = carriageY
      visualSource.current.copy(target)
      visualRotation.current.copy(headOrientation(g))
    }
    visualSource.current.lerp(target, 1 - Math.exp(-delta * 7))
    const current = visualSource.current
    if (bridge.current) bridge.current.position.z = current.z
    if (carriage.current) carriage.current.position.set(current.x, 0, current.z)
    if (extension.current) extension.current.scale.y = (2.56 - current.y - 0.165) / 0.46
    if (head.current) head.current.position.copy(current)
    if (head.current)
      head.current.quaternion.copy(
        visualRotation.current.slerp(headOrientation(g), 1 - Math.exp(-delta * 9)),
      )
    const high = camera.position.y
    column.current.visible = !mobile && high < 3.8
    if (mobile) {
      // Cart faces -Z. The fixed column is 239 mm forward of the wheelbase centre.
      const postZ = 1.85 - 0.239
      const y = current.y + 0.23
      cart.current.position.set(mobilePosition.x, 0, mobilePosition.z)
      cart.current.rotation.y = mobileYaw
      mast.current.scale.y = y - 1.36
      mast.current.position.set(0, (y + 1.36) / 2, postZ)
      boom.current.rotation.y = mobileArmYaw
      boom.current.scale.z = (postZ - current.z) * mobileArmExtension
      boom.current.position.set(0, y, (postZ + current.z) / 2)
      pivot.current.position.set(0, y - 0.085, current.z)
    }
    head.current.visible = high < 5.55
  })
  return (
    <>
      <group name="tube-support" ref={column}>
        <group ref={bridge} position-z={source.z}>
          <primitive object={parts.bridge} />
        </group>
        <group ref={carriage} position={[source.x, 0, source.z]}>
          <primitive object={parts.carriage} />
          <group ref={extension} position-y={2.56} scale-y={(2.56 - source.y - 0.165) / 0.46}>
            <primitive object={parts.extension} />
          </group>
        </group>
      </group>
      {mobile && (
        <group name="mobile-support" ref={cart} onClick={(event) => {
          if (event.delta > 5 || !powered) return
          event.stopPropagation()
          useRoom.getState().open('Equipment', 'Tube')
        }}>
          <group position-z={1.85}><primitive object={parts.bedside} /></group>
          <mesh ref={mast} castShadow>
            <boxGeometry args={[0.105, 1, 0.115]} />
            <meshStandardMaterial color="#80929c" metalness={0.55} roughness={0.34} />
          </mesh>
          <mesh ref={boom} castShadow>
            <boxGeometry args={[0.15, 0.12, 1]} />
            <meshStandardMaterial color="#d5dfe3" roughness={0.4} />
          </mesh>
          <mesh ref={pivot} castShadow>
            <cylinderGeometry args={[0.087, 0.087, 0.23, 20]} />
            <meshStandardMaterial color="#296673" metalness={0.3} roughness={0.42} />
          </mesh>
          <mesh name="wireless-detector" visible={mobileWirelessDetector} position={[0, 1.04, -0.42]} castShadow>
            <boxGeometry args={[0.52, 0.78, 0.055]} />
            <meshStandardMaterial color="#1b343e" metalness={0.28} roughness={0.28} emissive="#09232a" emissiveIntensity={0.2} />
          </mesh>
          <mesh name="wheel-brake-indicator" position={[0.32, 0.08, 1.2]}>
            <cylinderGeometry args={[0.035, 0.035, 0.012, 16]} />
            <meshStandardMaterial color={useRoom.getState().mobileWheelLocked ? '#df5a56' : '#54d6a2'} emissive={useRoom.getState().mobileWheelLocked ? '#571b1b' : '#123f2e'} emissiveIntensity={0.6} />
          </mesh>
        </group>
      )}
      <group name="tube-head" ref={head}>
        {powered && !low && (
          <pointLight position={[0, -0.126, 0.265]} intensity={0.004} distance={0.16} color="#71f6df" />
        )}
        {powered && lamp && !low && !g.closed && (
          <pointLight position={[0, -0.41, 0]} distance={0.35} intensity={0.014} color="#fff1d4" />
        )}
        <primitive object={parts.tube} />
        <group rotation-y={-rad(s.roll)}>
          <primitive object={parts.collimator} />
          {[-1, 1].map((sign) => (
            <group key={sign}>
              <mesh position={[sign * (0.047 + Math.min(0.047, s.width * 0.00095)), -0.405, 0]}>
                <boxGeometry args={[0.094, 0.002, 0.16]} />
                <meshStandardMaterial color="#424c55" metalness={0.74} roughness={0.38} />
              </mesh>
              <mesh position={[0, -0.408, sign * (0.04 + Math.min(0.04, s.height * 0.0008))]}>
                <boxGeometry args={[0.19, 0.002, 0.08]} />
                <meshStandardMaterial color="#313944" metalness={0.72} roughness={0.35} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
      <group name="table-tray" position-x={table.shift * 0.01}>
        <primitive object={parts.tray} />
      </group>
      <group ref={buckyRef}>
        {powered && !low && (
          <pointLight position={[1.41, 1.61, -1.01]} color="#7cffe3" intensity={0.006} distance={0.19} />
        )}
        <primitive object={parts.bucky} />
      </group>
    </>
  )
}

// Use a second projection of the same scene. A scissor keeps it in the PiP window.
// Hide the source hardware and construction rays in this view only.
function TubeEye() {
  const eye = useMemo(() => new T.PerspectiveCamera(40, 1, 0.01, 10), [])
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    invalidate()
    return () => invalidate()
  }, [invalidate])
  useFrame(({ gl, camera, scene }) => {
    gl.render(scene, camera)
    const inset = document.getElementById('tube-inset')
    if (!inset) return
    const bounds = inset.getBoundingClientRect(),
      canvas = gl.domElement.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    const { data: g, setup } = useRoom.getState()
    eye.position.copy(metres(g.source))
    eye.up.copy(g.fieldUp)
    eye.aspect = bounds.width / bounds.height
    const halfHeight = Math.max(
      0.245,
      setup.height / 155,
      setup.width / (155 * eye.aspect),
      g.h / (1.45 * g.sid),
    )
    eye.fov = (2 * Math.atan(halfHeight) * 180) / Math.PI
    eye.lookAt(eye.position.clone().add(g.ray))
    eye.updateProjectionMatrix()
    const hidden = ['tube-support', 'mobile-support', 'tube-head', 'teaching-lines']
      .map((name) => scene.getObjectByName(name))
      .filter((x) => x?.visible)
    hidden.forEach((x) => (x!.visible = false))
    const x = bounds.left - canvas.left,
      y = canvas.bottom - bounds.bottom
    const old = gl.shadowMap.autoUpdate
    gl.shadowMap.autoUpdate = false
    gl.setScissorTest(true)
    try {
      gl.setViewport(x, y, bounds.width, bounds.height)
      gl.setScissor(x, y, bounds.width, bounds.height)
      gl.render(scene, eye)
    } finally {
      gl.setScissorTest(false)
      gl.setViewport(0, 0, canvas.width, canvas.height)
      gl.shadowMap.autoUpdate = old
      hidden.forEach((x) => (x!.visible = true))
    }
  }, 1)
  return null
}
export default function EquipmentRig({ low }: { low: boolean }) {
  const pip = useRoom((s) => s.pip)
  const inspecting = useRoom((s) => s.focus)
  return (
    <>
      <TubeAssembly low={low} />
      <Beam />
      <Receptor />
      {pip && !inspecting && <TubeEye />}
    </>
  )
}
