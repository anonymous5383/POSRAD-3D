import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Point } from '../data/room'

export const pi = Math.PI,
  half = pi / 2
export const pearl = '#e0e3e2',
  shadow = '#969fa3',
  ink = '#263339',
  metal = '#bcc4c6',
  seam = '#576568',
  aqua = '#298987',
  rubber = '#233541'
type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void
export function painted(w: number, h: number, draw: Draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!, w, h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// Keep a single draw per assembly. The two extra attributes describe the
// finish and a local, metre-scaled planar projection on each face.
const base = new T.MeshStandardMaterial({ vertexColors: true })
base.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'attribute vec2 finishRM; varying vec2 surfaceRM;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nsurfaceRM = finishRM;',
    )
  shader.fragmentShader =
    'varying vec2 surfaceRM;\n' +
    shader.fragmentShader
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor = surfaceRM.x;\n#ifdef USE_ROUGHNESSMAP\n roughnessFactor *= 0.61 + 0.49 * texture2D(roughnessMap,vRoughnessMapUv).g;\n#endif\n',
      )
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = surfaceRM.y;')
}
// Tileable fine grain and hairline abrasion, shared by the rigid assemblies.
let grain: T.DataTexture | undefined
export function microFinish() {
  if (grain) return grain
  const n = 1024,
    bytes = new Uint8Array(n * n * 4)
  let seed = 71
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < bytes.length; i += 4) {
    const v = 163 + Math.floor(random() * 80)
    bytes.set([v, v, v, 255], i)
  }
  for (let k = 0; k < 160; k++) {
    const x = random() * n,
      y = random() * n,
      slope = random() - 0.5,
      length = 6 + random() * 54
    for (let j = 0; j < length; j++) {
      const i = ((Math.floor(x + j) % n) + n * (Math.floor(y + slope * j + n) % n)) * 4
      bytes.set([113, 113, 113, 255], i)
    }
  }
  grain = new T.DataTexture(bytes, n, n)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.generateMipmaps = true
  grain.minFilter = T.LinearMipMapLinearFilter
  grain.magFilter = T.LinearFilter
  grain.needsUpdate = true
  return grain
}
const satin = base.clone()
satin.bumpMap = microFinish()
satin.bumpScale = 0.00019
satin.roughnessMap = microFinish()
satin.onBeforeCompile = base.onBeforeCompile
// Each rigid assembly becomes one draw call, plus any decals and lights.
export class Model {
  private parts: T.BufferGeometry[] = []
  readonly group = new T.Group()
  constructor(public low = false) {}
  add(g: T.BufferGeometry, at: Point, color: string, rot: Point = [0, 0, 0]) {
    const geo = g.index ? g.toNonIndexed() : g
    if (geo !== g) g.dispose()
    const normal = geo.getAttribute('normal'),
      pos = geo.getAttribute('position')
    const uv = new Float32Array(pos.count * 2),
      rm = new Float32Array(pos.count * 2)
    const finish =
      color === metal
        ? [0.265, 0.91]
        : color === rubber || color === ink
          ? [0.76, 0.01]
          : color === pearl || color === shadow
            ? [0.36, 0.045]
            : [0.55, 0.055]
    for (let i = 0; i < pos.count; i++) {
      rm.set(finish, 2 * i)
      const face = i - (i % 3)
      uv[2 * i] = 2 * (Math.abs(normal.getX(face)) > 0.7 ? pos.getZ(i) : pos.getX(i))
      uv[2 * i + 1] = 2 * (Math.abs(normal.getY(face)) > 0.7 ? pos.getZ(i) : pos.getY(i))
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
    geo.setAttribute('finishRM', new T.BufferAttribute(rm, 2))
    const c = new T.Color(color),
      n = geo.getAttribute('position').count
    const colors = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3)
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    geo.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rot))).translate(...at)
    this.parts.push(geo)
  }
  box(at: Point, size: Point, color = pearl, r = 0, rot: Point = [0, 0, 0]) {
    const rounded = r > 0 && (!this.low || r > 0.012)
    this.add(
      rounded ? new RoundedBoxGeometry(...size, this.low ? 1 : 2, r) : new T.BoxGeometry(...size),
      at,
      color,
      rot,
    )
  }
  cylinder(at: Point, rad: number, h: number, color = metal, rot: Point = [0, 0, 0], r2 = rad) {
    this.add(new T.CylinderGeometry(rad, r2, h, this.low ? 12 : rad > 0.04 ? 40 : 18), at, color, rot)
  }
  pipe(points: Point[], radius: number, color = ink) {
    this.add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        this.low ? 12 : 32,
        radius,
        this.low ? 5 : 10,
        false,
      ),
      [0, 0, 0],
      color,
    )
  }
  panel(
    at: Point,
    size: [number, number],
    map: T.Texture,
    rot: Point = [0, 0, 0],
    opacity = 1,
    lit = false,
  ) {
    const opts = { map, transparent: opacity < 1, opacity, depthWrite: opacity === 1 }
    const panel = new T.Mesh(
      new T.PlaneGeometry(...size),
      lit
        ? new T.MeshStandardMaterial({ ...opts, roughness: 0.85 })
        : new T.MeshBasicMaterial({ ...opts, toneMapped: false }),
    )
    panel.position.set(...at)
    panel.rotation.set(...rot)
    panel.receiveShadow = lit
    this.group.add(panel)
  }
  glow(at: Point, size: Point, color = '#83fffb', rot: Point = [0, 0, 0]) {
    const mesh = new T.Mesh(new T.BoxGeometry(...size), new T.MeshBasicMaterial({ color }))
    mesh.position.set(...at)
    mesh.rotation.set(...rot)
    this.group.add(mesh)
  }
  finish(at: Point = [0, 0, 0], yaw = 0, shadows = true) {
    const geo = mergeGeometries(this.parts)
    this.parts.forEach((g) => g.dispose())
    this.parts = []
    const mesh = new T.Mesh(geo, this.low ? base : satin)
    mesh.castShadow = shadows
    mesh.receiveShadow = true
    this.group.add(mesh)
    this.group.position.set(...at)
    this.group.rotation.y = yaw
    return this.group
  }
}
export function disposeObject(root: T.Object3D) {
  root.traverse((m) => {
    if (m instanceof T.Mesh) {
      m.geometry.dispose()
      if (m.material !== base && m.material !== satin) {
        m.material.map?.dispose()
        if (m.material.roughnessMap !== grain) m.material.roughnessMap?.dispose()
        m.material.dispose()
      }
    }
  })
}
export function screen() {
  return painted(1280, 840, (c) => {
    const w = 320,
      h = 210
    c.scale(4, 4)
    c.fillStyle = '#112638'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#126273'
    c.fillRect(0, 0, w, 31)
    c.fillStyle = '#94fbf6'
    c.font = 'bold 16px sans-serif'
    c.fillText('POSIRAD   /   SIMULATION', 12, 22)
    for (let i = 0; i < 3; i++) {
      c.fillStyle = '#203f53'
      c.fillRect(10 + i * 104, 46, 92, 80)
      c.fillStyle = '#afced8'
      c.font = 'bold 14px sans-serif'
      c.fillText(['kV', 'mAs', 'SID'][i], 18 + i * 104, 68)
      c.fillStyle = '#68f3e0'
      c.font = '26px monospace'
      c.fillText('– –', 26 + i * 104, 107)
      c.fillStyle = '#355a6c'
      c.fillRect(10 + i * 104, 136, 92, 24)
    }
    c.fillStyle = '#389f9d'
    c.fillRect(12, 176, 298, 20)
  })
}
