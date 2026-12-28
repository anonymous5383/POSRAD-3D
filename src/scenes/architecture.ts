import * as T from 'three'
import {
  Model,
  painted,
  half,
  pi,
  ink,
  shadow,
  seam,
  metal,
  pearl,
  rubber,
  microFinish,
  screen,
} from './model'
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
// Bake short cosine-weighted rays against stationary equipment envelopes.
// Canvas +Y follows room +Z. Leave the floating top out of this static pass.
export function floorOcclusion(size: number, samples: number) {
  const pixels = new Uint8ClampedArray(size * size * 4)
  const boxes = [
    [-1.355, -0.037, 0.22, 0.186, 0.834],
    [-1.19, -0.26, 0.51, 0.35, 0.77],
    [1.185, 1.635, 0.09, -1.55, -1.125],
    [1.28, 1.54, 2.29, -1.5, -1.27],
    [-3.2, 3.2, 3, -1.61, -1.57],
    [-3.2, 3.2, 3, 3.17, 3.2],
    [-3.2, -3.17, 3, -3.2, 3.2],
    [3.17, 3.2, 3, -3.2, 3.2],
    [-2.25, -0.18, 0.97, 2.72, 3.2],
  ]
  const dirs = Array.from({ length: samples }, (_, i) => {
    const t = (i + 0.5) / samples,
      angle = i * 2.39996323 + 0.35
    return [1 / (Math.sqrt(t) * Math.cos(angle)), 1 / (Math.sqrt(t) * Math.sin(angle)), Math.sqrt(1 - t)]
  })
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = 6.4 * ((i + 0.5) / size - 0.5),
        z = 6.4 * ((j + 0.5) / size - 0.5)
      let shade = 0
      for (const b of boxes) {
        if (x < b[0] - 0.66 || x > b[1] + 0.66 || z < b[3] - 0.66 || z > b[4] + 0.66) continue
        for (const d of dirs) {
          const a = (b[0] - x) * d[0],
            c = (b[1] - x) * d[0],
            e = (b[3] - z) * d[1],
            f = (b[4] - z) * d[1]
          const near = Math.max(0, Math.min(a, c), Math.min(e, f))
          if (near < Math.min(0.66, Math.max(a, c), Math.max(e, f), b[2] / d[2]))
            shade += (1 - near / 0.66) ** 2
        }
      }
      pixels[4 * (j * size + i) + 3] = Math.min(99, (shade * 130) / samples)
    }
  return pixels
}
export function floor(low: boolean) {
  const n = low ? 768 : 2048
  const map = painted(n, n, (c, w, h) => {
    c.save()
    c.scale(w / 640, h / 640)
    gradient(c, 0, 0, 640, 640, ['#889695', '#adb6b1', '#acb5b3', '#919f9e'])
    c.translate(320, 320)
    for (const x of [-246, -31, 207]) {
      for (const y of [-102, 162]) soft(c, x, y, 171, 143, '#efffff50')
    }
    // Seamless stippled vinyl with faint scuffs in the walking lanes.
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = i % 2 ? '#fffdf632' : '#30414424'
      c.fillRect(Math.random() * 640 - 320, Math.random() * 640 - 320, 0.48, 0.32)
    }
    c.lineWidth = 0.28
    for (let i = 0; i < 125; i++) {
      c.beginPath()
      c.strokeStyle = i % 2 ? '#ffffff26' : '#24343920'
      c.arc(Math.random() * 400 - 220, 100 + Math.random() * 87, 8 + Math.random() * 40, i, i + 0.32)
      c.stroke()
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
    const side = low ? 96 : 224
    const ao = document.createElement('canvas')
    ao.width = ao.height = side
    const ctx = ao.getContext('2d')!
    const data = ctx.createImageData(side, side)
    data.data.set(floorOcclusion(side, low ? 24 : 80))
    ctx.putImageData(data, 0, 0)
    c.drawImage(ao, 0, 0, w, h)
    noise(c, w, h, 13)
  })
  const wear = painted(n, n, (c, w, h) => {
    c.fillStyle = '#ebebeb'
    c.fillRect(0, 0, w, h)
    c.scale(w / 640, h / 640)
    soft(c, 342, 432, 244, 106, '#757575b0')
    soft(c, 423, 230, 84, 215, '#909090a0')
    for (let i = 0; i < 580; i++) {
      c.beginPath()
      c.strokeStyle = i % 2 ? '#ffffff42' : '#36363632'
      c.lineWidth = 0.25
      c.arc(110 + Math.random() * 430, 190 + Math.random() * 289, 20 + Math.random() * 70, i, i + 0.26)
      c.stroke()
    }
  })
  wear.colorSpace = T.NoColorSpace
  const floor = new T.Mesh(
    new T.PlaneGeometry(6.4, 6.4),
    new T.MeshStandardMaterial({ map, roughness: 0.43, roughnessMap: wear }),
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
  return painted(low ? 640 : 2048, low ? 320 : 1024, (c, w, h) => {
    c.save()
    c.scale(w / (length * 100), h / 300)
    const l = length * 100
    gradient(c, 0, 0, l, 300, ['#acb7b9', '#e1e7e6', '#dce2e0', '#d3dcde', '#bbc5c6'])
    gradient(c, 0, 184, l, 116, ['#95a8ae', '#afc2c4', '#9fb3b6', '#829a9f'])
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
    noise(c, w, h, 8)
    for (let i = 0; i < 95; i++) {
      const x = Math.random() * w,
        y = h * (0.81 + 0.14 * Math.random())
      c.fillStyle = i % 3 ? '#42546022' : '#ffffff44'
      c.fillRect(x, y, Math.random() * w * 0.007, 1)
    }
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
  const map = wallFinish(length, m.low)
  if (length === 6.4 && m.group.name === 'control') {
    const canvas = map.image as HTMLCanvasElement
    canvas
      .getContext('2d')!
      .clearRect(
        (0.68 / length) * canvas.width,
        (0.9 / 3) * canvas.height,
        (2 / length) * canvas.width,
        (1.1 / 3) * canvas.height,
      )
  }
  m.panel([0, 1.5, 0], [length, 3], map, [0, 0, 0], 1, true)
  const paint = (m.group.children[0] as T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>).material
  paint.alphaTest = 0.5
  if (!m.low) {
    paint.bumpMap = microFinish()
    paint.bumpScale = 0.001
  }
  for (const x of [-0.17, 2.18]) {
    m.box([x, 0.48, 0.015], [0.235, 0.09, 0.026], pearl, 0.005)
    for (const dx of [-0.074, 0, 0.074]) {
      m.box([x + dx, 0.48, 0.03], [0.064, 0.061, 0.007], shadow, 0.003)
      if (dx > 0) m.box([x + dx, 0.48, 0.035], [0.024, 0.016, 0.006], ink)
      else
        for (const d of [-0.012, 0.012])
          m.cylinder([x + dx + d, 0.48, 0.035], 0.004, 0.004, ink, [half, 0, 0])
    }
    m.box([x, 0.28, 0.009], [0.027, 0.31, 0.016], pearl)
  }
  m.box([0, 0.064, 0.012], [length, 0.128, 0.024], '#435969', 0.005)
  for (const [x, w] of m.group.name === 'control'
    ? [
        [-2.9, 0.6],
        [1.4, 3.6],
      ]
    : [[0, length]]) {
    m.box([x, 1.169, 0.026], [w, 0.092, 0.052], shadow, 0.01)
    m.box([x, 1.179, 0.052], [w, 0.064, 0.016], '#516f78', 0.005)
  }
  m.box([0, 2.859, 0.047], [length, 0.086, 0.097], metal, 0.011)
  m.glow([0, 2.81, 0.07], [length, 0.02, 0.042], '#e1fffc')
}
function door(m: Model, x: number) {
  for (const y of [0.26, 1.07, 1.94]) {
    m.box([x - 0.555, y, 0.135], [0.055, 0.13, 0.005], metal, 0.002)
    for (const dy of [-0.047, 0.047])
      m.cylinder([x - 0.545, y + dy, 0.14], 0.004, 0.004, ink, [half, 0, 0])
  }
  m.box([x, 2.081, 0.163], [0.33, 0.062, 0.064], metal, 0.006)
  m.pipe(
    [
      [x - 0.097, 2.112, 0.18],
      [x - 0.31, 2.15, 0.237],
      [x - 0.36, 2.19, 0.115],
    ],
    0.009,
    ink,
  )
  m.box([x, 1.106, 0.052], [1.226, 2.217, 0.105], ink, 0.022)
  m.box([x, 1.086, 0.108], [1.156, 2.173, 0.046], '#668399', 0.013)
  m.box([x, 0.203, 0.134], [1.142, 0.322, 0.012], metal)
  m.box([x - 0.206, 1.563, 0.134], [0.342, 0.48, 0.031], shadow, 0.009)
  m.box([x - 0.206, 1.563, 0.155], [0.28, 0.42, 0.015], '#213e4e')
  m.panel([x + 0.24, 1.56, 0.138], [0.246, 0.259], trefoil())
  m.box([x + 0.462, 1.078, 0.162], [0.065, 0.252, 0.049], metal, 0.019)
  m.box([x + 0.386, 1.108, 0.199], [0.184, 0.031, 0.047], pearl, 0.012)
  for (const y of [0.26, 1.07, 1.94]) m.cylinder([x - 0.58, y, 0.133], 0.012, 0.135, metal)
  m.box([x + 0.465, 1.08, 0.191], [0.055, 0.225, 0.015], metal, 0.006)
  m.cylinder([x + 0.46, 1.106, 0.207], 0.022, 0.044, metal, [half, 0, 0])
  m.box([x, 2.339, 0.028], [0.348, 0.092, 0.078], ink, 0.009)
  m.panel(
    [x, 2.339, 0.07],
    [0.325, 0.073],
    painted(640, 144, (c) => {
      c.fillStyle = '#a72825'
      c.fillRect(0, 0, 640, 144)
      c.fillStyle = '#fff4d5'
      c.font = 'bold 68px sans-serif'
      c.textAlign = 'center'
      c.fillText('X-RAY ROOM', 320, 98)
    }),
  )
}
// Three backlit teaching films on the examination side of the control wall.
export function filmViewer(m: Model, load: (file: string) => T.Texture) {
  const x = 2.51,
    y = 1.89
  m.box([x, y, 0.067], [1.21, 0.61, 0.053], ink, 0.019)
  m.box([x, y, 0.096], [1.236, 0.616, 0.062], pearl, 0.018)
  m.box([x, y, 0.127], [1.19, 0.513, 0.012], rubber, 0.006)
  m.glow([x, y, 0.135], [1.165, 0.49, 0.005], '#ecfaff')
  const films = [
    ['chest-pa', 187 / 230, 'CHEST   PA'],
    ['skull-lateral', 378 / 450, 'SKULL   LAT'],
    ['lumbar-ap', 187 / 230, 'LUMBAR   AP'],
  ] as const
  for (const [i, [id, aspect, label]] of films.entries()) {
    const cx = x + (i - 1) * 0.385
    const film = load('/examples/' + id + '.webp')
    film.colorSpace = T.SRGBColorSpace
    film.anisotropy = m.low ? 2 : 8
    m.box([cx, y, 0.14], [0.374, 0.468, 0.004], '#101b25')
    m.panel([cx, y, 0.144], [0.43 * aspect, 0.43], film)
    m.box([cx, y + 0.237, 0.148], [0.145, 0.023, 0.021], metal, 0.004)
    m.box([cx, y + 0.232, 0.16], [0.113, 0.012, 0.005], ink, 0.002)
    m.panel(
      [cx, y - 0.281, 0.129],
      [0.181, 0.031],
      painted(350, 60, (c) => {
        c.fillStyle = '#254256'
        c.fillRect(0, 0, 350, 60)
        c.fillStyle = 'white'
        c.font = 'bold 35px monospace'
        c.textAlign = 'center'
        c.fillText(label, 175, 42)
      }),
    )
  }
  m.box([x, y + 0.26, 0.143], [1.19, 0.025, 0.029], metal, 0.005)
  m.box([x + 0.526, y - 0.281, 0.131], [0.069, 0.034, 0.018], ink, 0.005)
  m.glow([x + 0.526, y - 0.28, 0.142], [0.039, 0.009, 0.004], '#53ffd0')
  // Cord clears the wall bumper before looping back to the existing outlet.
  m.cylinder([2.145, 1.574, 0.095], 0.015, 0.04, rubber)
  m.pipe(
    [
      [2.145, 1.565, 0.095],
      [2.144, 1.39, 0.112],
      [2.155, 1.16, 0.101],
      [2.128, 0.82, 0.067],
      [2.065, 0.488, 0.088],
      [2.073, 0.371, 0.114],
      [2.156, 0.35, 0.132],
      [2.18, 0.406, 0.127],
      [2.18, 0.455, 0.079],
    ],
    0.0075,
    rubber,
  )
  m.box([2.18, 0.48, 0.059], [0.053, 0.053, 0.051], ink, 0.008)
  m.cylinder([2.18, 0.452, 0.076], 0.011, 0.032, rubber)
  m.glow([2.254, 0.502, 0.037], [0.017, 0.005, 0.003], '#91ffc9')
}

export function booth(low: boolean, refresh: () => void = () => {}) {
  const m = new Model(low)
  m.group.name = 'control'
  wall(m, 6.4)
  // Set into the rear partition, with a separate console behind the cutaway.
  for (const side of [-1, 1]) {
    m.box([-1.52 + side * 1.016, 1.55, 0.06], [0.088, 1.18, 0.148], metal, 0.009)
    m.box([-1.52, 1.55 + side * 0.55, 0.06], [2.1, 0.075, 0.148], metal, 0.009)
    m.box([-1.52 + side * 0.974, 1.55, 0.103], [0.015, 1.065, 0.03], rubber)
  }
  const glassWear = painted(low ? 256 : 1024, low ? 128 : 512, (c, w, h) => {
    c.fillStyle = '#727272'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 48; i++)
      soft(
        c,
        w * (0.82 + 0.12 * Math.random()),
        h * (0.63 + 0.26 * Math.random()),
        w * 0.012,
        h * 0.038,
        '#ffffff22',
      )
    noise(c, w, h, 15)
  })
  glassWear.colorSpace = T.NoColorSpace
  const glass = new T.Mesh(
    new T.BoxGeometry(1.96, 1.04, 0.035),
    new T.MeshPhysicalMaterial({
      color: '#a4c9c5',
      ior: 1.72,
      roughnessMap: glassWear,
      roughness: 0.12,
      transmission: low ? 0 : 0.86,
      thickness: 0.035,
      attenuationDistance: 0.4,
      attenuationColor: new T.Color('#80c2ad'),
      transparent: low,
      opacity: low ? 0.28 : 1,
      depthWrite: !low,
    }),
  )
  glass.position.set(-1.52, 1.55, 0.083)
  m.group.add(glass)
  m.box([-1.52, 1.003, 0.156], [2.15, 0.062, 0.199], pearl, 0.009)
  m.panel([-0.177, 1.542, 0.01], [0.24, 0.252], trefoil())
  m.box([1.41, 1.51, 0.026], [1.284, 2.984, 0.052], '#317586')
  m.box([1.41, 0.064, 0.058], [1.284, 0.128, 0.019], ink)
  m.box([0.359, 2.073, 0.005], [0.611, 0.565, 0.01], pearl, 0.004)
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
  const loader = new T.TextureLoader()
  filmViewer(m, (file) => loader.load(file, () => refresh()))
  // Wall-mounted sanitizer and drip tray.
  m.box([2.48, 1.052, 0.068], [0.149, 0.229, 0.128], pearl, 0.021)
  m.box([2.48, 1.054, 0.13], [0.035, 0.132, 0.012], '#628a93', 0.006)
  m.box([2.48, 0.93, 0.096], [0.124, 0.031, 0.086], ink, 0.008)
  m.box([2.48, 0.802, 0.08], [0.173, 0.018, 0.166], metal, 0.007)
  m.box([2.479, 1.345, 0.026], [0.173, 0.29, 0.054], pearl, 0.017)
  m.box([2.479, 1.393, 0.055], [0.122, 0.119, 0.036], ink, 0.01)
  m.glow([2.479, 1.393, 0.076], [0.085, 0.043, 0.016])
  return m.finish([0, 0, backZ], 0, false)
}
export function sideWall(side: 'left' | 'right' | 'front' | 'rear', low: boolean) {
  const m = new Model(low)
  wall(m, 6.4)
  if (side === 'left') {
    door(m, 0.905)
    // Bedhead services on the clear wall between the entry and control partition.
    m.box([-0.59, 1.435, 0.041], [1.23, 0.172, 0.078], pearl, 0.012)
    for (const dy of [-0.072, 0.072]) m.box([-0.59, 1.435 + dy, 0.083], [1.205, 0.004, 0.005], metal)
    for (const [i, name] of ['O₂', 'AIR', 'VAC'].entries()) {
      const x = -1 + i * 0.167
      m.cylinder([x, 1.42, 0.093], 0.044, 0.03, metal, [half, 0, 0])
      m.cylinder([x, 1.42, 0.112], 0.035, 0.012, [pearl, ink, '#deba48'][i], [half, 0, 0])
      m.cylinder([x, 1.42, 0.12], 0.019, 0.012, metal, [half, 0, 0])
      m.cylinder([x, 1.42, 0.127], 0.01, 0.004, rubber, [half, 0, 0])
      m.panel(
        [x, 1.48, 0.082],
        [0.066, 0.021],
        painted(192, 64, (c) => {
          c.fillStyle = '#263945'
          c.font = 'bold 52px sans-serif'
          c.textAlign = 'center'
          c.fillText(name, 96, 52)
        }),
        [0, 0, 0],
        1,
        true,
      )
    }
    for (const x of [-0.44, -0.33, -0.22, -0.11]) {
      m.box([x, 1.43, 0.084], [0.087, 0.087, 0.013], shadow, 0.004)
      m.box([x, 1.43, 0.092], [0.078, 0.078, 0.008], pearl, 0.003)
      if (x < -0.3) m.box([x, 1.43, 0.097], [0.029, 0.02, 0.004], ink)
      else
        for (const dx of [-0.011, 0.011])
          m.cylinder([x + dx, 1.43, 0.097], 0.004, 0.004, ink, [half, 0, 0])
    }
    m.box([-0.144, 2.188, 0.015], [0.056, 1.33, 0.029], pearl, 0.003)
  }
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
  for (const x of [-1.36, 1.61]) {
    m.box([x, 2.987, 0.32], [0.604, 0.012, 0.602], seam)
    m.box([x, 2.978, 0.32], [0.586, 0.012, 0.585], pearl)
    for (const a of [-0.262, 0.262])
      for (const b of [-0.262, 0.262]) m.cylinder([x + a, 2.97, 0.32 + b], 0.006, 0.005, metal)
  }
  for (const x of [-1.79, 1.85]) {
    m.box([x, 2.94, 0.429], [0.114, 0.075, 3.53], shadow, 0.007)
    for (let i = 0; i < 17; i++) m.box([x, 2.898, -1.19 + i * 0.2], [0.119, 0.014, 0.024], metal)
  }
  for (const z of [-0.64, 1.92]) {
    m.box([-0.64, 2.984, z], [0.59, 0.022, 0.55], metal)
    m.box([-0.64, 2.968, z], [0.53, 0.012, 0.49], ink)
    for (let i = -11; i <= 11; i++) m.box([-0.64, 2.959, z + i * 0.02], [0.52, 0.012, 0.012], pearl)
  }
  m.box([0, 2.941, -1.36], [4.28, 0.082, 0.112], metal, 0.008)
  for (let i = -32; i <= 32; i++) m.box([i * 0.061, 2.937, -1.302], [0.034, 0.028, 0.004], seam)
  for (const x of [-2.24, 0.96, 2.24])
    for (const z of [-1.28, 1.28]) {
      m.box([x, 2.989, z], [0.588, 0.026, 1.23], shadow, 0.01)
      m.glow([x, 2.969, z], [0.553, 0.016, 1.179], '#fff9ed')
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
