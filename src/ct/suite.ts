import * as T from 'three'
import { Model, painted, half, pi, metal, rubber, ink, seam, pearl } from '../scenes/model'
import { contact } from '../scenes/architecture'
import type { Point } from '../data/room'

const teal = '#177485',
  cyan = '#5dd3dc',
  wood = '#bf9475',
  white = '#f9fbff'
const floorRot: Point = [-half, 0, 0]

function landscape() {
  return painted(1400, 560, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#638aa9')
    g.addColorStop(0.58, '#ffe3c5')
    g.addColorStop(1, '#83c4c5')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#fff3ce'
    c.beginPath()
    c.arc(884, 167, 61, 0, 2 * pi)
    c.fill()
    ;['#a2b7c1', '#7c9eac', '#588694', '#327786', '#215767', '#123e54'].forEach((color, i) => {
      c.fillStyle = color
      c.beginPath()
      c.moveTo(0, h)
      for (let x = 0; x <= w; x += 3) {
        const j = x + i * 423
        c.lineTo(
          x,
          201 +
            i * 58 +
            35 * Math.sin(j * 0.014) +
            56 * Math.cos(j * 0.006) +
            8 * Math.cos(0.058 * j) +
            4 * Math.sin(0.213 * j),
        )
      }
      c.lineTo(w, h)
      c.fill()
    })
  })
}
function sign(text: string, sub: string, warning = false) {
  return painted(800, 240, (c, w, h) => {
    c.fillStyle = warning ? '#fbca55' : '#12394c'
    c.fillRect(0, 0, w, h)
    c.fillStyle = warning ? '#231e1a' : '#74ebd6'
    c.font = 'bold 85px sans-serif'
    c.fillText(text, 39, 121, 730)
    c.fillStyle = warning ? '#231e1a' : white
    c.font = 'bold 43px sans-serif'
    c.fillText(sub, 43, 193, 720)
  })
}
function floor(low: boolean) {
  const m = new Model(low)
  m.box([0, -0.043, 0.25], [7.5, 0.08, 8.5], seam)
  const texture = painted(1024, 1024, (c, w, h) => {
    c.fillStyle = '#a8bac7'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < w; i += 128)
      for (let j = 0; j < h; j += 128) {
        c.fillStyle = (i + j) % 256 === 0 ? '#bacbd3' : '#b7c9d1'
        c.fillRect(i + 1, j + 1, 127, 127)
      }
    c.fillStyle = '#88a8b7'
    c.beginPath()
    c.roundRect(255, 258, 514, 622, 114)
    c.fill()
    c.strokeStyle = '#d8f1ed'
    c.lineWidth = 3
    c.beginPath()
    c.roundRect(271, 274, 482, 590, 98)
    c.stroke()
    for (const x of [277, 715]) {
      const g = c.createRadialGradient(x, 423, 0, x, 423, 285)
      g.addColorStop(0, '#e8feff75')
      g.addColorStop(1, '#d8ffff00')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
    }
    for (let i = 0; i < 45000; i++) {
      c.fillStyle = i % 2 ? '#ffffff25' : '#20456d19'
      c.fillRect((i * 633.43) % w, (Math.cos(i * 4) * 5413 + 5700) % h, 1.4, 0.88)
    }
  })
  m.panel([0, 0, 0.25], [7.5, 8.5], texture, floorRot, 1, true)
  const shade = contact()
  for (const [x, z, w, d] of [
    [0, 0.04, 3.9, 2.24],
    [0, 1.67, 1.72, 3.27],
    [-1.43, 0.84, 1.3, 1.1],
    [-3.3, -0.65, 1.5, 4.36],
    [2.2, -3.22, 3.88, 1.96],
  ])
    m.panel([x, 0.002, z], [w, d], shade, floorRot, 0.77)
  return m.finish([0, 0, 0], 0, false)
}
function wall(low: boolean, len: number, at: Point, rot: number, type: string) {
  const m = new Model(low)
  if (type === 'console') {
    m.box([0, 0.485, -0.065], [len, 0.97, 0.13], metal)
    m.box([0, 2.9, -0.065], [len, 0.8, 0.13], '#c6d6de')
    m.box([-3.045, 1.735, -0.065], [2.41, 1.53, 0.13], '#c6d6de')
    m.box([2.895, 1.735, -0.065], [2.71, 1.53, 0.13], '#c6d6de')
  } else {
    m.box([0, 1.65, -0.065], [len, 3.3, 0.13], '#c6d6de')
    m.box([0, 0.557, 0.009], [len, 1.11, 0.02], type === 'back' ? teal : '#779baa')
    m.box([0, 1.12, 0.026], [len, 0.045, 0.04], pearl)
    for (let i = 0.7; i < len; i += 1.02)
      m.box([i - len / 2, 2.102, 0.003], [0.008, 1.904, 0.006], metal)
  }
  m.box([0, 0.082, 0.038], [len, 0.164, 0.055], ink, 0.01)
  m.box([0, 3.164, 0.026], [len, 0.125, 0.12], metal)
  m.glow([0, 3.098, 0.064], [len, 0.026, 0.026], '#e0ffff')
  if (type === 'back') {
    m.box([-0.94, 1.991, 0.04], [4.989, 1.935, 0.089], ink, 0.042)
    m.panel([-0.94, 1.991, 0.087], [4.921, 1.871], landscape())
    for (let i = 0; i < 3; i++) m.box([-2.17 + i * 1.23, 1.991, 0.09], [0.013, 1.91, 0.015], metal)
    for (let i = 0; i < 28; i++)
      m.box([1.711 + i * 0.069, 2.074, 0.045], [0.047, 1.981, 0.085], wood, 0.007)
    m.box([2.633, 2.161, 0.091], [1.555, 0.492, 0.05], ink, 0.02)
    m.panel([2.633, 2.161, 0.118], [1.522, 0.461], sign('02   /   CT', 'COMPUTED TOMOGRAPHY'))
    for (let i = 0; i < 4; i++) {
      const x = 1.531 + i * 0.547
      m.box([x, 0.48, 0.319], [0.539, 0.843, 0.613], pearl, 0.017)
      for (let j = 0; j < 3; j++) {
        m.box([x, 0.221 + j * 0.269, 0.633], [0.511, 0.253, 0.02], '#b9d0da', 0.008)
        m.box([x, 0.293 + j * 0.269, 0.657], [0.221, 0.018, 0.024], seam, 0.006)
      }
    }
    m.box([2.352, 0.922, 0.358], [2.253, 0.071, 0.719], white, 0.015)
    for (let i = 0; i < 5; i++) {
      m.cylinder([1.585 + i * 0.133, 1.048, 0.286], 0.053, 0.183, white)
      m.cylinder([1.585 + i * 0.133, 1.152, 0.286], 0.038, 0.028, i % 2 ? teal : seam)
    }
    m.box([2.929, 1.082, 0.361], [0.324, 0.247, 0.27], '#e7bf48', 0.017)
    m.box([2.929, 1.213, 0.361], [0.338, 0.031, 0.28], '#ad4531', 0.012)
  }
  if (type === 'console') {
    // Open observation aperture, with the operator desk in the adjoining bay.
    for (const x of [-1.84, 1.54]) m.box([x, 1.735, -0.041], [0.08, 1.62, 0.224], ink, 0.017)
    for (const y of [0.963, 2.507]) m.box([-0.15, y, -0.041], [3.44, 0.084, 0.224], ink, 0.018)
    m.box([-0.15, 0.914, 0.052], [3.535, 0.047, 0.362], pearl, 0.014)
    m.panel(
      [-0.15, 1.735, 0.018],
      [3.3, 1.46],
      painted(48, 48, (c) => {
        c.fillStyle = '#1a6282'
        c.fillRect(0, 0, 48, 48)
      }),
      [0, 0, 0],
      0.16,
    )
    m.panel([-0.15, 2.87, 0.015], [1.85, 0.49], sign('02   /   CT', 'CONTROL ROOM'))
    m.box([-2.47, 1.17, 0.047], [1.56, 2.34, 0.098], ink, 0.02)
    m.box([-2.47, 1.132, 0.11], [1.44, 2.26, 0.036], wood)
    m.panel([-2.47, 1.614, 0.134], [0.673, 0.202], sign('☢   X-RAY', 'RESTRICTED AREA', true))
    m.box([-1.923, 1.046, 0.173], [0.048, 0.436, 0.081], metal, 0.018)
    m.box([-2.47, 2.47, 0.065], [0.649, 0.123, 0.102], seam, 0.016)
  }
  if (type === 'side') {
    m.panel([0, 2.324, 0.015], [1.46, 0.443], sign('02   /   CT', 'IMAGING SUITE'))
    for (let i = 0; i < 3; i++) {
      const x = 0.902 + i * 0.77
      m.box([x, 0.685, 0.233], [0.736, 1.22, 0.466], white, 0.04)
      m.box([x, 1.42, 0.228], [0.736, 0.238, 0.458], wood, 0.018)
      m.box([x, 1.42, 0.462], [0.205, 0.017, 0.033], ink)
    }
  }
  return m.finish(at, rot, false)
}

function injector(low: boolean) {
  const m = new Model(low)
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * pi) / 5,
      x = 0.267 * Math.cos(a),
      z = 0.267 * Math.sin(a)
    m.box([x / 2, 0.112, z / 2], [0.28, 0.058, 0.066], pearl, 0.018, [0, -a, 0])
    m.cylinder([x, 0.07, z], 0.017, 0.082, seam)
    m.cylinder([x, 0.041, z], 0.041, 0.034, rubber, [0, 0, half])
  }
  m.cylinder([0, 0.371, 0], 0.061, 0.622, pearl)
  m.cylinder([0, 0.654, 0], 0.066, 0.074, teal)
  m.cylinder([0, 1.105, 0], 0.031, 0.888, metal)
  m.box([0, 1.14, 0.083], [0.319, 0.219, 0.085], pearl, 0.025, [-0.24, 0, 0])
  m.box([0, 1.148, 0.122], [0.293, 0.189, 0.028], ink, 0.012, [-0.24, 0, 0])
  m.panel(
    [0, 1.155, 0.138],
    [0.266, 0.157],
    painted(400, 240, (c, w, h) => {
      c.fillStyle = '#0c283e'
      c.fillRect(0, 0, w, h)
      c.font = 'bold 26px sans-serif'
      c.fillStyle = white
      c.fillText('INJECTOR    •    IDLE', 24, 47)
      for (let i = 0; i < 2; i++) {
        c.fillStyle = i === 0 ? cyan : '#ffa864'
        c.fillRect(24, 77 + i * 79, 352, 53)
        c.fillStyle = ink
        c.fillText(i === 0 ? 'A    CONTRAST' : 'B    SALINE', 41, 112 + i * 79)
      }
    }),
    [-0.24, 0, 0],
  )
  m.box([0, 1.533, 0.017], [0.327, 0.208, 0.233], pearl, 0.049)
  for (const s of [-1, 1]) {
    const x = s * 0.072
    m.cylinder([x, 1.565, 0.152], 0.068, 0.092, seam, [half, 0, 0])
    m.cylinder([x, 1.565, 0.266], 0.05, 0.174, s === 1 ? '#f1d9a4' : '#abdef0', [half, 0, 0])
    m.cylinder([x, 1.565, 0.35], 0.055, 0.032, s === 1 ? '#ffb44e' : teal, [half, 0, 0])
    m.cylinder([x, 1.565, 0.389], 0.009, 0.047, pearl, [half, 0, 0], 0.046)
    for (let j = 0; j < 7; j++) m.box([x, 1.615, 0.216 + j * 0.017], [0.028, 0.003, 0.003], ink)
    m.pipe(
      [
        [x, 1.565, 0.411],
        [x, 1.536, 0.441],
        [s * 0.176, 1.17, 0.331],
        [s * 0.228, 0.776, 0.113],
        [s * 0.149, 1.422, 0.016],
      ],
      0.005,
      '#abd3db',
    )
  }
  m.pipe(
    [
      [0, 0.179, 0],
      [-0.41, 0.014, 0],
      [-0.74, 0.012, -0.19],
      [-0.845, 0.011, -0.733],
      [-0.654, 0.064, -1.42],
    ],
    0.011,
    rubber,
  )
  return m.finish([-1.44, 0, 0.865], 0.48)
}
function ceiling(low: boolean) {
  const m = new Model(low)
  m.box([0, 3.334, 0.25], [7.5, 0.068, 8.5], pearl)
  for (const x of [-2.29, 0, 2.29])
    for (const z of [-2.14, 0.25, 2.64]) {
      m.box([x, 3.275, z], [1.534, 0.065, 0.691], metal, 0.023)
      m.glow([x, 3.237, z], [1.449, 0.024, 0.607], '#f4feff')
    }
  return m.finish([0, 0, 0], 0, false)
}
function controlBay(low: boolean) {
  const m = new Model(low)
  // Local +Z points toward the operator.
  m.box([0, -0.04, 1.52], [8.5, 0.08, 3.14], seam)
  m.box([0, 1.6, 3.02], [8.5, 3.2, 0.1], ink)
  m.box([0, 2.89, 2.961], [8.5, 0.07, 0.087], metal)
  m.glow([0, 2.83, 2.94], [8.5, 0.028, 0.046], '#d6fcff')
  m.box([0, 0.723, 0.398], [2.156, 0.049, 0.793], wood, 0.017)
  m.box([0, 0.69, 0.398], [2.124, 0.025, 0.772], metal, 0.01)
  for (const s of [-1, 1]) {
    const x = s * 0.319
    m.box([s * 0.882, 0.346, 0.365], [0.292, 0.659, 0.65], seam, 0.015)
    m.box([x, 0.761, 0.211], [0.226, 0.022, 0.179], rubber, 0.009)
    m.box([x, 0.903, 0.176], [0.068, 0.3, 0.042], seam, 0.008)
    m.box([x, 1.009, 0.215], [0.621, 0.36, 0.061], rubber, 0.018)
    m.box([x, 0.829, 0.241], [0.604, 0.018, 0.015], ink)
    m.glow([x + 0.265, 0.829, 0.251], [0.021, 0.004, 0.003], '#4affb4')
    m.pipe(
      [
        [x, 0.967, 0.184],
        [x - 0.062, 0.81, 0.132],
        [x - 0.096, 0.75, 0.053],
        [x - 0.169, 0.724, 0.043],
      ],
      0.006,
      rubber,
    )
  }
  m.box([0, 0.759, 0.533], [0.455, 0.018, 0.173], rubber, 0.006)
  for (let i = 0; i < 15; i++)
    for (let j = 0; j < 5; j++)
      m.box(
        [-0.202 + i * 0.028, 0.771, 0.479 + j * 0.027],
        [0.024, 0.009, 0.022],
        j === 0 ? metal : seam,
      )
  m.box([0.333, 0.751, 0.534], [0.16, 0.005, 0.189], ink)
  m.box([0.333, 0.77, 0.523], [0.062, 0.035, 0.113], metal, 0.017)
  m.box([-0.504, 0.772, 0.526], [0.299, 0.053, 0.15], pearl, 0.014)
  for (let i = 0; i < 4; i++)
    m.cylinder(
      [-0.604 + 0.067 * i, 0.808, 0.529],
      0.023,
      0.024,
      [teal, seam, '#c74436', '#f8c033'][i],
    )
  return m.finish([-3.884, 0, 0.4], -half, false)
}
export function suite(low: boolean) {
  const group = new T.Group()
  const surfaces = [
    wall(low, 7.5, [0, 0, -4], 0, 'back'),
    wall(low, 8.5, [-3.75, 0, 0.25], half, 'console'),
    wall(low, 8.5, [3.75, 0, 0.25], -half, 'side'),
    wall(low, 7.5, [0, 0, 4.5], pi, 'side'),
    ceiling(low),
  ]
  const bay = controlBay(low)
  group.add(floor(low), injector(low), bay, ...surfaces)
  return {
    group,
    clip(p: T.Vector3, operator = false) {
      const visible = [p.z > -3.84, p.x > -3.55 || operator, p.x < 3.55, p.z < 4.35, p.y < 3.16]
      bay.visible = visible[1] && p.y < 3.16
      surfaces.forEach((o, i) => {
        o.visible = visible[i]
      })
    },
  }
}
