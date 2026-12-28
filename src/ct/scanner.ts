import * as T from 'three'
import { Model, painted, pearl, seam, rubber, metal, half, pi } from '../scenes/model'
import { isocenter } from './exam'
import type { Point } from '../data/room'

const blue = '#0e3d54',
  petrol = '#007d8d',
  white = '#f6f9fa',
  slate = '#607688',
  silver = '#c0ced7'
const axis = isocenter / 1000
const forward: Point = [half, 0, 0]

function display() {
  return painted(432, 310, (c, w, h) => {
    c.fillStyle = '#071c2a'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#164258'
    c.fillRect(0, 0, w, 52)
    c.fillStyle = '#6bffda'
    c.font = 'bold 23px sans-serif'
    c.fillText('CT    /    TABLE', 22, 34)
    c.fillStyle = '#8df6e0'
    c.fillText('●', 385, 34)
    c.strokeStyle = '#71ead9'
    c.lineWidth = 7
    c.beginPath()
    c.arc(110, 162, 72, 0, 2 * pi)
    c.stroke()
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(110, 76)
    c.lineTo(110, 248)
    c.moveTo(23, 162)
    c.lineTo(198, 162)
    c.stroke()
    c.fillStyle = '#e0f6fb'
    c.fillRect(52, 192, 116, 8)
    c.font = 'bold 22px monospace'
    c.fillText('TILT    0.0°', 235, 125)
    c.fillText('BORE  850 mm', 235, 181)
    c.fillStyle = '#17afaa'
    c.fillRect(237, 214, 165, 8)
    for (let k = 0; k < 5; k++) {
      c.fillStyle = k === 0 ? '#0e837c' : '#204457'
      c.fillRect(16 + k * 82, 260, 73, 35)
      c.fillStyle = '#efffff'
      c.fillText(['◀', '−', '◎', '+', '▶'][k], 45 + k * 82, 284)
    }
  })
}
export function gantry(low: boolean) {
  const m = new Model(low)
  function revolve(profile: number[][], color: string) {
    const g = new T.LatheGeometry(
      profile.map(([r, z]) => new T.Vector2(r, z)),
      low ? 72 : 144,
    )
    m.add(g, [0, axis, 0], color, forward)
  }
  // Cross sections run from the rear cover to the front, then back along the bore.
  revolve(
    [
      [0.425, -0.29],
      [0.438, -0.36],
      [0.46, -0.39],
      [0.51, -0.402],
      [0.84, -0.402],
      [0.914, -0.386],
      [0.95, -0.336],
      [0.966, -0.26],
      [0.966, -0.105],
      [0.96, -0.095],
    ],
    silver,
  )
  revolve(
    [
      [0.96, -0.097],
      [0.963, -0.096],
      [0.967, 0.057],
      [0.962, 0.068],
    ],
    slate,
  )
  revolve(
    [
      [0.958, 0.062],
      [0.972, 0.068],
      [0.984, 0.097],
      [0.984, 0.227],
      [0.977, 0.313],
      [0.957, 0.371],
      [0.931, 0.404],
      [0.891, 0.426],
      [0.845, 0.436],
      [0.759, 0.442],
      [0.707, 0.446],
      [0.684, 0.438],
      [0.669, 0.419],
      [0.665, 0.391],
    ],
    white,
  )
  revolve(
    [
      [0.666, 0.386],
      [0.671, 0.42],
      [0.651, 0.433],
      [0.614, 0.442],
      [0.55, 0.442],
      [0.523, 0.432],
      [0.509, 0.408],
    ],
    blue,
  )
  revolve(
    [
      [0.518, 0.412],
      [0.519, 0.443],
      [0.511, 0.464],
      [0.494, 0.474],
      [0.474, 0.473],
      [0.451, 0.459],
      [0.437, 0.431],
      [0.427, 0.388],
      [0.425, 0.315],
      [0.425, 0.217],
    ],
    pearl,
  )
  revolve(
    [
      [0.425, 0.219],
      [0.425, 0.025],
      [0.426, 0],
      [0.425, -0.023],
      [0.425, -0.303],
    ],
    '#d3e0e5',
  )
  for (const [r, z, t, color] of [
    [0.963, -0.081, 0.005, rubber],
    [0.965, 0.04, 0.007, metal],
    [0.666, 0.426, 0.005, slate],
    [0.526, 0.432, 0.007, metal],
    [0.425, 0.012, 0.002, seam],
    [0.425, -0.264, 0.004, slate],
    [0.425, 0.218, 0.003, slate],
  ] as const) {
    m.add(new T.TorusGeometry(r, t, 6, low ? 72 : 144), [0, axis, z], color)
  }
  // Engraved alignment scale and embedded laser apertures.
  for (let i = 0; i < 120; i++) {
    const a = (i * pi) / 60
    m.box(
      [0.633 * Math.sin(a), axis + 0.633 * Math.cos(a), 0.441],
      [i % 10 === 0 ? 0.008 : 0.003, i % 10 === 0 ? 0.033 : 0.012, 0.003],
      i % 10 === 0 ? white : slate,
      0,
      [0, 0, -a],
    )
  }
  for (const a of [0, half, -half]) {
    m.box(
      [0.48 * Math.sin(a), axis + 0.48 * Math.cos(a), 0.473],
      [0.036, 0.021, 0.008],
      rubber,
      0.004,
      [0, 0, -a],
    )
    m.box(
      [0.48 * Math.sin(a), axis + 0.48 * Math.cos(a), 0.479],
      [0.018, 0.004, 0.004],
      '#ee4637',
      0,
      [0, 0, -a],
    )
  }
  m.box([0, 0.075, 0], [1.88, 0.15, 0.74], rubber, 0.052)
  m.box([0, 0.246, -0.003], [1.96, 0.31, 0.766], silver, 0.082)
  m.box([0, 0.281, 0.118], [1.98, 0.368, 0.58], pearl, 0.076)
  m.box([0, 0.331, 0.414], [1.74, 0.092, 0.024], slate, 0.012)
  const screenMap = display()
  for (const s of [-1, 1]) {
    m.box([s * 0.822, 0.709, 0], [0.446, 1.307, 0.767], silver, 0.16)
    m.box([s * 0.821, 0.807, 0.184], [0.456, 1.25, 0.478], white, 0.149)
    m.box([s * 0.798, 0.638, 0.404], [0.259, 0.195, 0.077], pearl, 0.028)
    for (let j = 0; j < 9; j++)
      m.box([s * 0.798, 0.581 + j * 0.014, 0.443], [0.164, 0.005, 0.005], slate)
    for (let j = 0; j < 14; j++)
      m.box([s * 1.046, 0.454 + j * 0.017, -0.075], [0.005, 0.008, 0.246], seam, 0.002)
    m.box([s * 0.827, 1.152, 0.435], [0.303, 0.364, 0.075], silver, 0.035)
    m.box([s * 0.827, 1.152, 0.463], [0.285, 0.352, 0.054], blue, 0.028)
    m.panel([s * 0.827, 1.208, 0.492], [0.243, 0.174], screenMap)
    for (const n of [-1, 1]) {
      m.cylinder([s * 0.827 + n * 0.09, 1.045, 0.497], 0.031, 0.021, slate, forward)
      m.cylinder(
        [s * 0.827 + n * 0.09, 1.045, 0.511],
        0.026,
        0.012,
        n === 1 ? petrol : white,
        forward,
      )
      m.box([s * 0.827 + n * 0.09, 1.045, 0.519], [0.022, 0.004, 0.002], n === 1 ? white : rubber)
      if (n > 0) m.box([s * 0.827 + n * 0.09, 1.045, 0.519], [0.004, 0.022, 0.002], white)
    }
    for (let i = 0; i < 3; i++)
      m.box(
        [s * 0.827, 1.018 + i * 0.028, 0.496],
        [0.084, 0.016, 0.012],
        i === 1 ? petrol : slate,
        0.005,
      )
    m.cylinder([s * 0.842, 0.891, 0.438], 0.048, 0.034, '#e7ac20', forward)
    m.cylinder([s * 0.842, 0.891, 0.466], 0.028, 0.033, '#91242e', forward)
    m.cylinder([s * 0.842, 0.891, 0.489], 0.035, 0.021, '#ec3138', forward)
    m.pipe(
      [
        [s * 1.024, 0.853, 0.183],
        [s * 1.099, 0.888, 0.183],
        [s * 1.099, 1.115, 0.183],
        [s * 1.029, 1.16, 0.183],
      ],
      0.019,
      metal,
    )
  }
  m.panel(
    [0, 1.88, 0.448],
    [0.412, 0.099],
    painted(640, 146, (c) => {
      c.fillStyle = blue
      c.font = 'bold 92px sans-serif'
      c.fillText('PosiRad', 16, 106)
      c.fillStyle = petrol
      c.fillText('CT', 452, 106)
      c.fillRect(411, 33, 5, 80)
    }),
    [0, 0, 0],
    0.999,
  )
  m.box([0, 1.798, 0.451], [0.379, 0.047, 0.02], blue, 0.01)
  // Rear access panel and warning strip.
  m.box([0, 1.814, -0.4], [0.475, 0.106, 0.028], seam, 0.018)
  for (let i = 0; i < 25; i++)
    m.box([-0.192 + 0.016 * i, 1.814, -0.416], [0.008, 0.062, 0.006], rubber)
  return m.finish()
}

export function pedestal(low: boolean) {
  const m = new Model(low)
  m.box([0, 0.063, 1.611], [0.744, 0.126, 1.647], rubber, 0.055)
  m.box([0, 0.143, 1.611], [0.768, 0.169, 1.646], silver, 0.068)
  m.box([0, 0.29, 1.573], [0.629, 0.333, 1.308], pearl, 0.088)
  m.box([0, 0.461, 1.573], [0.584, 0.041, 1.201], seam, 0.02)
  m.box([0, 0.477, 1.573], [0.53, 0.091, 1.167], metal, 0.022)
  for (const s of [-1, 1]) {
    m.box([s * 0.384, 0.103, 1.36], [0.12, 0.083, 0.51], seam, 0.026)
    for (let j = 0; j < 3; j++) {
      m.box(
        [s * 0.401, 0.15, 1.2 + 0.16 * j],
        [0.113, 0.047, 0.135],
        j === 0 ? petrol : rubber,
        0.015,
        [0, 0, -s * 0.09],
      )
      for (let k = 0; k < 5; k++)
        m.box([s * 0.402, 0.174, 1.16 + 0.02 * k + 0.16 * j], [0.085, 0.003, 0.006], metal, 0, [
          0,
          0,
          -s * 0.09,
        ])
    }
    m.box([s * 0.315, 0.32, 1.57], [0.008, 0.043, 0.923], petrol)
  }
  return m.finish()
}
export function lift(low: boolean) {
  const m = new Model(low)
  // Local zero is the upper surface of the mattress.
  m.box([0, -0.417, 1.57], [0.48, 0.425, 1.103], slate, 0.044)
  m.box([0, -0.299, 1.551], [0.551, 0.179, 1.168], silver, 0.051)
  m.box([0, -0.217, 1.471], [0.608, 0.139, 1.962], white, 0.037)
  m.box([0, -0.165, 1.471], [0.619, 0.043, 1.937], blue, 0.018)
  m.box([0, -0.128, 1.471], [0.531, 0.043, 1.885], metal, 0.012)
  m.box([0, -0.13, -0.19], [0.35, 0.043, 1.78], slate, 0.014)
  for (let i = 0; i < 8; i++)
    m.cylinder([0, -0.126, -0.98 + i * 0.192], 0.018, 0.388, metal, [0, 0, half])
  for (const s of [-1, 1]) {
    m.box([s * 0.305, -0.225, 1.354], [0.007, 0.027, 1.57], petrol)
    m.pipe(
      [
        [s * 0.294, -0.225, 2.068],
        [s * 0.364, -0.225, 2.085],
        [s * 0.36, -0.225, 2.287],
        [s * 0.294, -0.225, 2.309],
      ],
      0.014,
      metal,
    )
  }
  m.box([0, -0.23, 2.455], [0.235, 0.057, 0.013], blue, 0.009)
  m.glow([0, -0.23, 2.463], [0.181, 0.011, 0.003], '#62fdeb')
  return m.finish()
}
export function tabletop(low: boolean) {
  const m = new Model(low)
  m.box([0, -0.079, 0], [0.534, 0.061, 2.63], rubber, 0.027)
  m.box([0, -0.05, 0], [0.539, 0.021, 2.628], slate, 0.01)
  m.box([0, -0.024, 0], [0.505, 0.048, 2.596], '#49657b', 0.021)
  for (const s of [-1, 1]) {
    m.box([s * 0.267, -0.078, 0], [0.004, 0.009, 2.521], metal)
    for (let i = -12; i <= 12; i++)
      m.box([s * 0.269, -0.063, 0.1 * i], [0.002, 0.014, i % 5 === 0 ? 0.009 : 0.004], white)
  }
  return m.finish()
}
export function supports(low: boolean) {
  const m = new Model(low)
  m.box([0, 0.025, -0.727], [0.309, 0.056, 0.341], '#c1d5df', 0.027)
  m.box([0, 0.027, -0.383], [0.411, 0.056, 0.366], '#799bad', 0.027)
  m.box([0, 0.011, -0.07], [0.427, 0.022, 0.323], '#799bad', 0.01)
  for (const s of [-1, 1])
    m.box([s * 0.124, 0.063, -0.734], [0.066, 0.108, 0.288], '#abc5d1', 0.031, [0, 0, -s * 0.144])
  m.box([0, 0.033, 0.628], [0.383, 0.07, 0.245], '#799bad', 0.034)
  return m.finish()
}
