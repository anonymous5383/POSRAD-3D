import * as T from 'three'
import { Model, painted, half, pi, ink, shadow, seam, metal, pearl, screen } from './model'
import type { Point } from '../data/room'

type Ctx = CanvasRenderingContext2D
function soft(c: Ctx, x: number, y: number, w: number, h: number, rgba: string) {
  c.save()
  c.translate(x, y)
  c.scale(w, h)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, rgba)
  g.addColorStop(1, 'transparent')
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}
function gradient(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  colors: string[],
  vertical = true,
) {
  const grad = c.createLinearGradient(x, y, x + (vertical ? 0 : w), y + (vertical ? h : 0))
  colors.forEach((col, i) => grad.addColorStop(i / (colors.length - 1), col))
  c.fillStyle = grad
  c.fillRect(x, y, w, h)
}
function noise(c: Ctx, w: number, h: number, amount: number) {
  const pixels = c.getImageData(0, 0, w, h)
  let seed = 23
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647
    const k = (seed / 2147483647 - 0.5) * amount
    for (let j = 0; j < 3; j++) pixels.data[i + j] += k
  }
  c.putImageData(pixels, 0, 0)
}
export function floor(low: boolean) {
  const n = low ? 512 : 1536
  const map = painted(n, n, (c, w, h) => {
    c.save()
    c.scale(w / 640, h / 640)
    gradient(c, 0, 0, 640, 640, ['#8196a4', '#a2b4be', '#9eb1bc', '#7b94a4'])
    c.translate(320, 320)
    for (const x of [-246, -31, 207]) {
      for (const y of [-102, 162]) soft(c, x, y, 171, 143, '#efffff50')
    }
    for (let j = -320; j <= 320; j += 80) {
      c.fillStyle = '#40536332'
      c.fillRect(-320, j, 640, 0.36)
      c.fillRect(j, -320, 0.36, 640)
      c.fillStyle = '#edfaff38'
      c.fillRect(-320, j + 0.36, 640, 0.31)
      c.fillRect(j + 0.36, -320, 0.31, 640)
    }
    for (let i = 0; i < 4; i++) {
      c.rotate(half)
      gradient(c, -320, -320, 640, 76, ['#1b3147a9', '#334a6319', '#334a6300'])
    }
    // Contact shadows from the fixed assemblies and reflected light from the room
    gradient(c, -320, -160, 640, 42, ['#172e43a0', '#24364927', '#24364900'])
    soft(c, -61, 56, 166, 83, '#14293ede')
    soft(c, -56, 59, 135, 69, '#34485c79')
    c.shadowBlur = 12
    c.shadowColor = '#0e1e36'
    c.fillStyle = '#1d3346'
    c.fillRect(-134, 18, 146, 66)
    c.shadowBlur = 0
    soft(c, -229, -35, 68, 98, '#101e34dc')
    soft(c, 141, -130, 64, 48, '#12273dec')
    soft(c, 258, 86, 62, 78, '#23364ddb')
    soft(c, 263, -90, 48, 152, '#24365896')
    for (const x of [-243, 159]) {
      soft(c, x, 162, 43, 228, '#e3faff38')
      gradient(c, x - 18, 102, 36, 165, ['#dffcff00', '#f5fffe1d', '#dffcff00'])
    }
    c.restore()
    noise(c, w, h, 13)
  })
  const floor = new T.Mesh(
    new T.PlaneGeometry(6.4, 6.4),
    new T.MeshStandardMaterial({ map, roughness: 0.54 }),
  )
  floor.rotation.x = -half
  floor.receiveShadow = true
  return floor
}
export function contact() {
  return painted(128, 128, (c) => soft(c, 64, 64, 64, 64, '#0f233ee0'))
}
const backZ = -1.59
function wallFinish(length: number, low: boolean) {
  return painted(low ? 512 : 1024, low ? 256 : 512, (c, w, h) => {
    c.save()
    c.scale(w / (length * 100), h / 300)
    const l = length * 100
    gradient(c, 0, 0, l, 300, ['#7992aa', '#c1d6e2', '#c8dbe3', '#a3becd', '#92a8b9'])
    gradient(c, 0, 184, l, 116, ['#6c889b', '#7999ab', '#638399', '#536b81'])
    for (let x = 0; x < l; x += 94) {
      c.fillStyle = '#192f443b'
      c.fillRect(x, 0, 0.39, 300)
      c.fillStyle = '#eff8ff54'
      c.fillRect(x + 0.39, 0, 0.36, 300)
    }
    for (let x = 78; x < l; x += 175) soft(c, x, 5, 103, 216, '#efffff7e')
    gradient(c, 0, 0, l, 15, ['#4a697db0', '#d1ecff40', '#ffffff00'])
    gradient(c, 0, 0, l, 300, ['#20395155', '#20395100', '#20395100', '#20395100', '#20395155'], false)
    gradient(c, 0, 182, l, 12, ['#335062bb', '#35506a55', '#35506a00'])
    gradient(c, 0, 283, l, 17, ['#35455900', '#20395162'])
    c.restore()
    noise(c, w, h, 3)
  })
}
function trefoil() {
  return painted(240, 252, (c, w, h) => {
    c.fillStyle = '#f9fbf7'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#273846'
    c.fillRect(0, 0, w, 50)
    c.fillStyle = '#ffffff'
    c.font = 'bold 28px sans-serif'
    c.textAlign = 'center'
    c.fillText('CAUTION', 120, 35)
    c.beginPath()
    c.moveTo(120, 62)
    c.lineTo(198, 196)
    c.lineTo(42, 196)
    c.closePath()
    c.lineWidth = 7
    c.lineJoin = 'round'
    c.strokeStyle = '#222629'
    c.fillStyle = '#ffd041'
    c.fill()
    c.stroke()
    c.fillStyle = '#1d2328'
    c.beginPath()
    c.arc(120, 150, 8, 0, pi * 2)
    c.fill()
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      c.arc(120, 150, 37, (i * 2 * pi) / 3 + pi / 3, (i * 2 * pi) / 3 + (2 * pi) / 3)
      c.arc(120, 150, 12, (i * 2 * pi) / 3 + (2 * pi) / 3, (i * 2 * pi) / 3 + pi / 3, true)
      c.fill()
    }
    c.font = 'bold 23px sans-serif'
    c.fillText('X-RAY AREA', 120, 233)
  })
}
function wall(m: Model, length: number) {
  m.panel([0, 1.5, 0], [length, 3], wallFinish(length, m.low))
  m.box([0, 0.064, 0.012], [length, 0.128, 0.024], '#435969', 0.005)
  m.box([0, 1.169, 0.026], [length, 0.092, 0.052], shadow, 0.01)
  m.box([0, 1.179, 0.052], [length, 0.064, 0.016], '#427b8d', 0.005)
  m.box([0, 2.859, 0.047], [length, 0.086, 0.097], metal, 0.011)
  m.glow([0, 2.81, 0.07], [length, 0.02, 0.042], '#e1fffc')
}
function door(m: Model, x: number) {
  m.box([x, 1.106, 0.052], [1.226, 2.217, 0.105], ink, 0.022)
  m.box([x, 1.086, 0.108], [1.156, 2.173, 0.046], '#668399', 0.013)
  m.box([x, 0.203, 0.134], [1.142, 0.322, 0.012], metal)
  m.box([x - 0.206, 1.563, 0.134], [0.342, 0.48, 0.031], shadow, 0.009)
  m.box([x - 0.206, 1.563, 0.155], [0.28, 0.42, 0.015], '#213e4e')
  m.panel([x + 0.24, 1.56, 0.138], [0.246, 0.259], trefoil())
  m.box([x + 0.462, 1.078, 0.162], [0.065, 0.252, 0.049], metal, 0.019)
  m.box([x + 0.386, 1.108, 0.199], [0.184, 0.031, 0.047], pearl, 0.012)
  m.box([x, 2.339, 0.028], [0.348, 0.092, 0.078], ink, 0.009)
  m.glow([x, 2.339, 0.071], [0.292, 0.058, 0.017], '#6df6cd')
}
export function booth(low: boolean) {
  const m = new Model(low)
  wall(m, 6.4)
  // Set into the rear partition, with a separate console behind the cutaway.
  m.box([-1.52, 1.568, 0.059], [2.134, 1.206, 0.141], metal, 0.029)
  m.box([-1.52, 1.568, 0.13], [2.013, 1.111, 0.025], ink, 0.009)
  m.panel(
    [-1.52, 1.568, 0.148],
    [1.936, 1.041],
    painted(768, 412, (c, w, h) => {
      gradient(c, 0, 0, w, h, ['#1e3c51', '#3e6277', '#2f5966', '#1f3948'])
      for (let x = 0; x < 800; x += 169) {
        c.fillStyle = '#0c2a3a55'
        c.fillRect(x, 0, 3, h)
      }
      gradient(c, 0, 0, w, 79, ['#051b2db0', '#051b2d00'])
      c.fillStyle = '#8cb5c3'
      c.fillRect(57, 47, 276, 9)
      c.fillRect(438, 47, 236, 9)
      for (let i = 0; i < 2; i++) {
        const x = 274 + i * 197
        c.fillStyle = '#182f40'
        c.fillRect(x, 254, 184, 129)
        c.fillStyle = '#25404b'
        c.fillRect(x + 7, 261, 170, 113)
        c.fillStyle = '#6da5ba'
        c.fillRect(x + 19, 278, 90, 6)
        for (let y = 300; y < 363; y += 10) c.fillRect(x + 19, y, 48, 3)
        c.fillStyle = '#5a8394'
        c.fillRect(x + 89, 301, 69, 56)
      }
      c.save()
      c.transform(1, 0, -0.5, 1, 0, 0)
      c.fillStyle = '#bdfff81c'
      c.fillRect(192, 0, 139, h)
      c.fillRect(349, 0, 36, h)
      c.fillRect(799, 0, 70, h)
      c.restore()
      gradient(c, 0, 0, w, h, ['#152e454d', '#7bbbe01c', '#22405540'], false)
    }),
  )
  m.box([-1.52, 1.003, 0.156], [2.15, 0.062, 0.199], pearl, 0.009)
  m.panel([-0.177, 1.542, 0.01], [0.24, 0.252], trefoil())
  m.box([1.41, 1.51, 0.026], [1.284, 2.984, 0.052], '#317586')
  m.box([1.41, 0.064, 0.058], [1.284, 0.128, 0.019], ink)
  m.panel(
    [0.359, 2.073, 0.012],
    [0.596, 0.55],
    painted(460, 420, (c) => {
      c.fillStyle = '#33566c'
      c.font = 'bold 54px Arial'
      c.fillText('X - R A Y', 19, 57)
      c.font = 'bold 323px Arial'
      c.fillText('01', 0, 339)
      c.fillStyle = '#148a97'
      c.fillRect(19, 383, 127, 13)
    }),
    [0, 0, 0],
    0.99,
  )
  m.box([2.479, 1.345, 0.026], [0.173, 0.29, 0.054], pearl, 0.017)
  m.box([2.479, 1.393, 0.055], [0.122, 0.119, 0.036], ink, 0.01)
  m.glow([2.479, 1.393, 0.076], [0.085, 0.043, 0.016])
  return m.finish([0, 0, backZ], 0, false)
}
export function sideWall(side: 'left' | 'right' | 'front' | 'rear', low: boolean) {
  const m = new Model(low)
  wall(m, 6.4)
  if (side === 'left') door(m, 0.905)
  if (side === 'front') {
    door(m, -1.823)
    for (let i = 0; i < 4; i++) {
      const x = 0.508 * i + 0.458
      m.box([x, 0.477, 0.234], [0.505, 0.954, 0.468], pearl, 0.01)
      m.box([x, 0.497, 0.466], [0.472, 0.839, 0.036], shadow, 0.014)
      m.box([x, 0.816, 0.494], [0.211, 0.029, 0.037], metal, 0.005)
    }
    m.box([1.22, 0.967, 0.248], [2.113, 0.065, 0.533], seam, 0.01)
  }
  if (side === 'right') {
    m.box([1.975, 1.506, 0.04], [0.663, 0.843, 0.031], ink)
    m.panel(
      [1.975, 1.506, 0.058],
      [0.633, 0.813],
      painted(300, 386, (c, w, h) => {
        c.fillStyle = '#dcecf1'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#166479'
        c.fillRect(0, 0, w, 66)
        c.fillStyle = 'white'
        c.font = 'bold 29px sans-serif'
        c.fillText('Hand hygiene', 18, 44)
        for (let i = 0; i < 6; i++) {
          const x = 77 + (i % 2) * 146,
            y = 135 + 87 * Math.floor(i / 2)
          c.fillStyle = '#60b7bb'
          c.beginPath()
          c.arc(x, y, 27, 0, 2 * pi)
          c.fill()
          c.fillStyle = 'white'
          c.fillText(String(i + 1), x - 9, y + 10)
          c.fillStyle = '#6b8995'
          c.fillRect(x - 43, y + 36, 86, 5)
        }
      }),
    )
  }
  const transforms: Record<typeof side, [Point, number]> = {
    left: [[-3.2, 0, 0], half],
    right: [[3.2, 0, 0], -half],
    front: [[0, 0, 3.2], pi],
    rear: [[0, 0, -3.2], 0],
  }
  return m.finish(...transforms[side], false)
}
export function consoleDesk(low: boolean) {
  const m = new Model(low)
  m.box([0, 0.753, 0], [1.941, 0.062, 0.614], shadow, 0.009)
  for (const x of [-0.799, 0.799]) m.box([x, 0.36, 0], [0.231, 0.72, 0.502], metal, 0.031)
  for (const x of [-0.299, 0.299]) {
    m.box([x, 0.931, 0.054], [0.087, 0.3, 0.082], ink)
    m.box([x, 1.119, 0.04], [0.57, 0.367, 0.046], ink, 0.008)
    m.panel([x, 1.119, 0.015], [0.521, 0.329], screen(), [0, pi, 0])
    m.box([x, 0.804, -0.201], [0.374, 0.036, 0.136], ink, 0.009)
    for (let i = -2; i <= 2; i++) m.box([x, 0.821, -0.201 + i * 0.019], [0.337, 0.006, 0.012], seam)
  }
  return m.finish([-1.522, 0, -1.951], 0, false)
}
export function ceiling(low: boolean) {
  const m = new Model(low)
  m.box([0, 3.045, 0], [6.4, 0.09, 6.4], '#cedce6')
  for (let j = -4; j <= 4; j++) {
    m.box([0, 2.998, j * 0.64], [6.4, 0.01, 0.008], shadow)
    m.box([j * 0.64, 2.998, 0], [0.008, 0.01, 6.4], shadow)
  }
  for (const x of [-2.24, 0.96, 2.24])
    for (const z of [-1.28, 1.28]) {
      m.box([x, 2.989, z], [0.588, 0.026, 1.23], shadow, 0.01)
      m.glow([x, 2.969, z], [0.553, 0.016, 1.179], '#f6ffff')
    }
  return m.finish([0, 0, 0], 0, false)
}
export function partition(low: boolean) {
  const m = new Model(low)
  for (const [x, y, w, h] of [
    [0, 0.5, 6.4, 1],
    [0, 2.55, 6.4, 0.9],
    [-2.86, 1.55, 0.68, 1.1],
    [1.34, 1.55, 3.72, 1.1],
  ]) {
    m.box([x, y, 0], [w, h, 0.085], shadow)
  }
  m.box([-1.52, 0.997, 0], [2.197, 0.073, 0.167], ink)
  m.box([-1.52, 2.105, 0], [2.197, 0.073, 0.167], ink)
  for (const x of [-2.532, -0.508]) m.box([x, 1.55, 0], [0.069, 1.18, 0.167], ink)
  return m.finish([0, 0, -1.596], 0, false)
}
