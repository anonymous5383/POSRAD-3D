import { PlaneGeometry, Shape, ExtrudeGeometry, Group } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Model, half, pi, pearl, shadow, seam, ink, metal, rubber, aqua, screen, painted } from './model'

export function table(low: boolean) {
  const m = new Model(low)
  m.box([0, 0.054, 0], [1.49, 0.108, 0.648], ink, 0.048)
  m.box([0, 0.12, 0], [1.44, 0.12, 0.636], shadow, 0.039)
  m.box([0, 0.193, 0], [1.34, 0.08, 0.6], pearl, 0.028)
  for (const x of [-0.55, 0.55]) {
    m.box([x, 0.04, 0.392], [0.236, 0.067, 0.145], metal, 0.023)
    for (const dx of [-0.05, 0.05])
      m.box([x + dx, 0.073, 0.4], [0.082, 0.03, 0.095], rubber, 0.01, [0.17, 0, 0])
  }
  for (const side of [-1, 1]) {
    m.box([side * 0.49, 0.186, 0.304], [0.281, 0.064, 0.012], seam, 0.006)
    for (let i = -7; i <= 7; i++)
      m.box([side * 0.49 + i * 0.016, 0.186, 0.311], [0.007, 0.035, 0.003], ink, 0.001)
    m.box([side * 0.688, 0.104, 0.32], [0.055, 0.069, 0.014], metal, 0.006)
    for (const y of [0.088, 0.12])
      m.cylinder([side * 0.688, y, 0.33], 0.004, 0.005, rubber, [half, 0, 0])
  }
  return m.finish([-0.61, 0, 0.51])
}
export function bellows(low: boolean) {
  const m = new Model(low)
  m.box([0, 0.338, 0], [1.16, 0.25, 0.52], shadow, 0.045)
  for (let i = 0; i < 6; i++)
    m.box([0, 0.24 + i * 0.034, 0], [1.18, 0.027, 0.537], i % 2 ? '#c5d3de' : '#bacbd7', 0.01)
  return m.finish([-0.61, 0, 0.51])
}
export function liftFrame(low: boolean) {
  const m = new Model(low)
  m.box([0, 0.479, 0], [1.46, 0.139, 0.649], pearl, 0.043)
  m.box([0, 0.568, 0], [1.68, 0.117, 0.667], shadow, 0.016)
  m.box([0, 0.61, 0], [1.92, 0.115, 0.72], pearl, 0.026)
  m.box([0, 0.629, 0.356], [1.81, 0.08, 0.025], seam, 0.01)
  m.box([-0.625, 0.623, 0.378], [0.28, 0.079, 0.032], ink, 0.01)
  for (let i = 0; i < 5; i++)
    m.cylinder(
      [-0.7 + i * 0.041, 0.624, 0.398],
      0.012,
      0.01,
      i === 4 ? '#ff6756' : i === 0 ? aqua : pearl,
      [half, 0, 0],
    )
  for (const s of [-1, 1]) {
    m.box([0, 0.583, s * 0.361], [1.84, 0.032, 0.022], metal, 0.005)
    for (let i = -8; i <= 8; i++)
      m.cylinder([i * 0.106, 0.582, s * 0.374], 0.004, 0.003, ink, [half, 0, 0])
  }
  return m.finish([-0.61, 0, 0.51])
}

// The patient support surface is a separate moving component. The couch frame
// remains fixed while this surface follows the couch controls.
export function tabletop(low: boolean) {
  const m = new Model(low)
  m.box([0, 0.692, 0], [1.96, 0.049, 0.753], ink, 0.015)
  m.box([0, 0.732, 0], [2.31, 0.057, 0.807], rubber, 0.019)
  m.box([0, 0.756, 0], [2.32, 0.058, 0.818], pearl, 0.019)
  for (const side of [-1, 1]) {
    m.box([0, 0.72, side * 0.403], [2.17, 0.018, 0.009], metal, 0.004)
    for (let i = -10; i <= 10; i++) m.box([i * 0.1, 0.756, side * 0.41], [0.002, 0.015, 0.001], ink)
  }
  const pad = new RoundedBoxGeometry(2.266, 0.021, 0.789, low ? 1 : 10, 0.009)
  const vertices = pad.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      z = vertices.getZ(i)
    vertices.setY(
      i,
      vertices.getY(i) + 0.0012 * Math.sin(57 * x + 9 * z) * Math.pow(Math.abs(z) / 0.395, 6),
    )
  }
  pad.computeVertexNormals()
  m.add(pad, [0, 0.78, 0], '#9aaeb1')
  for (const side of [-1, 1]) m.box([side * 1.126, 0.741, 0], [0.07, 0.081, 0.825], seam, 0.016)
  m.box([0, 0.736, 0.408], [2.253, 0.006, 0.004], aqua)
  return m.finish([-0.61, 0, 0.51])
}
export function tray(low: boolean) {
  const m = new Model(low)
  m.box([0.04, 0.637, 0.379], [0.617, 0.092, 0.055], shadow, 0.01)
  m.box([0.04, 0.64, 0.407], [0.6, 0.083, 0.022], pearl, 0.01)
  m.box([0.04, 0.646, 0.421], [0.22, 0.048, 0.015], ink, 0.007)
  m.box([0.04, 0.641, 0.427], [0.182, 0.015, 0.015], metal, 0.004)

  return m.finish([-0.65, 0, 0.51])
}

export function rails(low: boolean) {
  const m = new Model(low)
  for (const x of [-2, 2.1]) {
    m.box([x, 2.944, 0.39], [0.146, 0.126, 4.17], shadow, 0.019)
    m.box([x, 2.88, 0.39], [0.167, 0.06, 4.17], pearl, 0.011)
    m.box([x, 2.846, 0.39], [0.052, 0.018, 4.12], ink)
  }
  return m.finish([0, 0, 0], 0, false)
}

export function bridge(low: boolean) {
  const m = new Model(low)
  for (const x of [-2, 2.1]) {
    m.box([x, 2.789, 0], [0.21, 0.126, 0.532], pearl, 0.023)
    for (const z of [-0.228, 0.239]) m.box([x, 2.763, z], [0.212, 0.058, 0.042], seam, 0.008)
  }
  for (const dz of [-0.177, 0.177]) {
    m.box([0.05, 2.768, dz], [4.39, 0.148, 0.147], pearl, 0.018)
    m.box([0.05, 2.7, dz], [4.28, 0.012, 0.065], seam)
    m.box([0.05, 2.762, dz + 0.074], [4.28, 0.019, 0.004], metal)
    for (const x of [-2.15, 2.25]) m.box([x, 2.768, dz], [0.036, 0.147, 0.15], ink, 0.009)
  }
  return m.finish([0, 0, 0], 0, false)
}

export function carriage(low: boolean) {
  const m = new Model(low)
  m.box([0, 2.66, 0], [0.53, 0.104, 0.538], shadow, 0.03)
  m.box([0, 2.615, 0], [0.488, 0.126, 0.509], pearl, 0.027)
  return m.finish()
}
export function column(low: boolean) {
  const m = new Model(low)
  for (let i = 0; i < 4; i++) {
    const w = 0.325 - 0.039 * i
    m.box([0, 2.5 - 0.103 * i, 0], [w, 0.124, w], i % 2 ? metal : '#c5d1df', 0.016)
    m.box([0, 2.44 - 0.103 * i, 0], [w + 0.003, 0.021, w + 0.003], seam, 0.006)
  }
  for (const s of [-1, 1]) {
    m.pipe(
      [
        [s * 0.27, 2.07, -0.07],
        [s * 0.371, 2.22, -0.193],
        [s * 0.33, 2.36, -0.285],
        [s * 0.211, 2.63, -0.221],
      ],
      0.022,
      rubber,
    )
  }
  m.pipe(
    [
      [-0.245, 2.607, -0.16],
      [-0.469, 2.47, -0.17],
      [-0.424, 2.255, -0.19],
      [-0.21, 2.035, -0.15],
    ],
    0.013,
    seam,
  )
  for (const sign of [-1, 1]) {
    m.cylinder([sign * 0.092, 2.342, 0.101], 0.011, 0.446, metal)
    for (let i = 0; i < 4; i++)
      m.box([sign * 0.092, 2.43 - i * 0.103, 0.118], [0.034, 0.017, 0.019], ink, 0.005)
  }
  for (let j = 0; j < 12; j++) {
    const u = j / 11
    m.box([-0.126, 2.17 + 0.37 * u, 0.067], [0.031, 0.028, 0.051], ink, 0.004)
    m.cylinder([-0.126, 2.17 + 0.37 * u, 0.094], 0.006, 0.003, metal, [half, 0, 0])
  }
  m.cylinder([0, 2.125, 0], 0.155, 0.107, pearl)
  m.cylinder([0, 2.096, 0], 0.159, 0.025, aqua)
  return m.finish([0, -2.56, 0])
}
export function tube(low: boolean) {
  const m = new Model(low)
  m.box([0, 2.004, -0.118], [0.349, 0.22, 0.352], pearl, 0.045)
  m.cylinder([0, 1.935, -0.017], 0.187, 0.558, pearl, [0, 0, half])
  for (const s of [-1, 1]) {
    m.cylinder([s * 0.251, 1.935, -0.017], 0.19, 0.045, shadow, [0, 0, half])
    m.cylinder([s * 0.294, 1.935, -0.017], 0.165, 0.063, pearl, [0, 0, half])
    m.cylinder([s * 0.328, 1.935, -0.017], 0.127, 0.016, seam, [0, 0, half])
    m.cylinder([s * 0.339, 1.935, -0.017], 0.113, 0.022, metal, [0, 0, half])
    m.cylinder([s * 0.351, 1.935, -0.017], 0.089, 0.015, pearl, [0, 0, half])
    for (let i = 0; i < 7; i++)
      m.box([s * 0.359, 1.933 + (i - 3) * 0.015, -0.016], [0.003, 0.006, 0.089], seam)
    m.pipe(
      [
        [s * 0.16, 2.024, 0.157],
        [s * 0.281, 2.04, 0.206],
        [s * 0.295, 1.95, 0.235],
        [s * 0.295, 1.816, 0.235],
        [s * 0.271, 1.78, 0.203],
        [s * 0.17, 1.82, 0.159],
      ],
      0.025,
      pearl,
    )
    m.cylinder([s * 0.296, 1.907, 0.235], 0.027, 0.157, ink)
    m.cylinder([s * 0.296, 1.984, 0.235], 0.028, 0.021, aqua)
  }
  m.box([0, 1.941, 0.152], [0.44, 0.325, 0.168], shadow, 0.045)
  m.box([0, 1.941, 0.196], [0.431, 0.32, 0.123], pearl, 0.037)
  m.box([0, 1.952, 0.26], [0.361, 0.254, 0.028], ink, 0.018)
  for (const side of [-1, 1]) {
    for (let i = -3; i <= 3; i++)
      m.cylinder([side * 0.295, 1.907 + i * 0.018, 0.235], 0.028, 0.002, rubber)
    for (let i = -1; i <= 1; i++) {
      m.cylinder([side * 0.194, 1.95 + i * 0.054, 0.261], 0.018, 0.009, metal, [half, 0, 0])
      m.cylinder([side * 0.194, 1.95 + i * 0.054, 0.267], 0.014, 0.006, rubber, [half, 0, 0])
      m.box([side * 0.194, 1.95 + i * 0.054, 0.271], [0.012, 0.002, 0.002], pearl)
    }
  }
  for (const side of [-1, 1])
    for (let j = 0; j < 8; j++) {
      const a = (j * pi) / 4
      m.cylinder(
        [side * 0.353, 1.935 + 0.102 * Math.cos(a), -0.017 + 0.102 * Math.sin(a)],
        0.006,
        0.006,
        ink,
        [0, 0, half],
      )
    }
  m.panel([0, 1.955, 0.275], [0.318, 0.206], screen())
  m.glow([0, 1.808, 0.253], [0.132, 0.006, 0.01])
  return m.finish([0, -1.935, -0.021])
}
export function collimator(low: boolean) {
  const m = new Model(low)
  m.box([0, 1.739, 0.022], [0.251, 0.083, 0.239], seam, 0.019)
  m.box([0, 1.661, 0.022], [0.323, 0.141, 0.293], pearl, 0.024)
  m.box([0, 1.656, 0.17], [0.273, 0.087, 0.021], ink, 0.009)
  for (const s of [-1, 1]) {
    m.cylinder([s * 0.09, 1.657, 0.193], 0.031, 0.035, seam, [half, 0, 0])
    m.cylinder([s * 0.09, 1.657, 0.211], 0.021, 0.003, pearl, [half, 0, 0])
  }
  for (const sign of [-1, 1]) {
    m.cylinder([sign * 0.042, 1.656, 0.185], 0.012, 0.012, metal, [half, 0, 0])
    m.glow([sign * 0.042, 1.656, 0.192], [0.01, 0.005, 0.002], '#baf6df')
    for (let i = -4; i <= 4; i++) m.box([sign * 0.161, 1.68, i * 0.016], [0.003, 0.043, 0.006], seam)
  }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 24; k++) {
      const a = (k * pi) / 12
      m.cylinder(
        [side * 0.09 + 0.031 * Math.sin(a), 1.657 + 0.031 * Math.cos(a), 0.193],
        0.0016,
        0.028,
        ink,
        [half, 0, 0],
      )
    }
    m.box([side * 0.09, 1.669, 0.215], [0.003, 0.014, 0.002], ink)
    m.box([side * 0.109, 1.535, 0.021], [0.018, 0.017, 0.092], rubber, 0.003)
    m.cylinder([side * 0.109, 1.526, 0.021], 0.006, 0.004, '#713132')
  }
  m.box([0, 1.58, 0.021], [0.303, 0.046, 0.269], ink, 0.01)
  m.box([0, 1.552, 0.021], [0.241, 0.022, 0.201], metal, 0.005)
  m.box([0, 1.537, 0.021], [0.196, 0.008, 0.165], rubber)
  return m.finish([0, -1.935, -0.021])
}
export function bucky(low: boolean) {
  const m = new Model(low)
  m.box([0, 0.045, 0], [0.45, 0.09, 0.425], seam, 0.019)
  m.box([0, 0.084, 0], [0.391, 0.114, 0.404], pearl, 0.03)
  m.box([0, 1.161, -0.046], [0.248, 2.28, 0.209], pearl, 0.034)
  m.box([0, 1.17, 0.052], [0.149, 2.195, 0.023], seam, 0.006)
  m.box([0, 1.16, 0.069], [0.05, 2.165, 0.025], shadow)
  for (let i = 0; i <= 95; i++) {
    const w = i % 5 === 0 ? 0.027 : 0.013
    m.box([-0.057 + w / 2, 0.256 + i * 0.02, 0.063], [w, 0.0015, 0.002], ink)
  }
  m.box([0, 2.297, -0.048], [0.248, 0.064, 0.208], ink, 0.023)
  m.glow([0, 2.297, 0.059], [0.12, 0.011, 0.005])
  for (const s of [-1, 1]) {
    m.cylinder([s * 0.086, 1.144, 0.065], 0.011, 2.11, metal)
  }
  return m.finish([1.41, 0, -1.338])
}
export function wallCarriage(low: boolean) {
  const m = new Model(low)
  for (const s of [-1, 1]) {
    m.pipe(
      [
        [s * 0.261, 1.441, 0.193],
        [s * 0.358, 1.459, 0.189],
        [s * 0.374, 1.37, 0.178],
        [s * 0.374, 1.159, 0.178],
        [s * 0.356, 1.109, 0.198],
        [s * 0.279, 1.101, 0.192],
      ],
      0.017,
      ink,
    )
  }
  for (const side of [-1, 1]) {
    m.glow([side * 0.295, 1.29, 0.29], [0.005, 0.646, 0.003])
    m.glow([0, 1.29 + side * 0.32, 0.29], [0.59, 0.005, 0.003])
  }
  for (const sign of [-1, 1]) {
    m.cylinder([sign * 0.375, 1.26, 0.176], 0.021, 0.166, rubber)
    m.box([sign * 0.311, 1.29, 0.28], [0.013, 0.604, 0.008], metal, 0.003)
  }
  m.box([0, 1.279, 0.124], [0.37, 0.48, 0.123], shadow, 0.046)
  m.box([0, 1.29, 0.189], [0.662, 0.706, 0.143], pearl, 0.056)
  m.box([0, 1.29, 0.242], [0.634, 0.681, 0.067], ink, 0.032)
  m.box([0, 1.29, 0.263], [0.613, 0.657, 0.049], pearl, 0.024)
  m.panel(
    [0, 1.29, 0.2885],
    [0.582, 0.628],
    painted(480, 520, (c, w, h) => {
      c.fillStyle = '#dee9ef'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#31445614'
      for (let j = 0; j < w; j += 3) c.fillRect(j, 0, 1, h)
      c.strokeStyle = '#778e9e'
      c.lineWidth = 2.5
      c.strokeRect(67, 49, w - 134, h - 98)
      c.setLineDash([7, 6])
      c.strokeRect(95, 87, w - 190, h - 174)
      c.fillStyle = '#405f73'
      c.fillRect(49, 259, 382, 2)
      c.fillRect(239, 27, 2, 467)
      c.fillStyle = '#17858d'
      c.fillRect(215, 9, 50, 7)
      for (let i = 0; i < 41; i++) c.fillRect(26, i * 10 + 58, i % 5 ? 6 : 15, 2)
    }),
    [0, 0, 0],
    1,
    true,
  )
  m.box([0, 0.921, 0.265], [0.301, 0.044, 0.096], shadow, 0.011)
  return m.finish([1.41, 0, -1.338])
}
function wheels(m: Model, x: number, z: number, r = 0.058) {
  for (const a of [-x, x])
    for (const b of [-z, z]) {
      m.cylinder([a, r * 2, b], r * 0.39, r * 1.4, metal)
      m.cylinder([a, r, b], r, r * 0.79, rubber, [0, 0, half])
      m.cylinder([a, r, b], r * 0.61, r * 0.82, shadow, [0, 0, half])
      m.cylinder([a, r, b], r * 0.27, r * 0.89, ink, [0, 0, half])
    }
}
export function mobile(low: boolean, bedside = false) {
  const m = new Model(low)
  wheels(m, 0.233, 0.347, 0.087)
  m.box([0, 0.195, 0], [0.548, 0.153, 0.947], seam, 0.049)
  m.box([0, 0.262, 0], [0.573, 0.148, 0.931], pearl, 0.067)
  m.box([0, 0.557, -0.144], [0.53, 0.626, 0.562], pearl, 0.069)
  m.box([0, 0.601, 0.104], [0.424, 0.447, 0.1], shadow, 0.024)
  m.box([0, 0.826, -0.123], [0.547, 0.172, 0.561], seam, 0.054)
  m.box([0, 0.933, -0.182], [0.486, 0.086, 0.356], pearl, 0.032, [0.21, 0, 0])
  m.panel([0, 0.982, -0.169], [0.353, 0.219], screen(), [-1.36, 0, 0])
  m.pipe(
    [
      [-0.24, 0.747, -0.312],
      [-0.23, 0.916, -0.498],
      [-0.18, 0.932, -0.52],
      [0.18, 0.932, -0.52],
      [0.23, 0.916, -0.498],
      [0.24, 0.747, -0.312],
    ],
    0.023,
    ink,
  )
  m.box([0, 0.918, 0.239], [0.149, 1.254, 0.163], pearl, 0.029)
  m.box([0, 1.017, 0.322], [0.077, 0.915, 0.012], seam)
  // The deployed cart carries the live tube assembly on a telescoping boom.
  if (bedside) return m.finish([0, 0, 0], Math.PI)
  m.box([0, 1.467, 0.438], [0.171, 0.133, 0.671], shadow, 0.025)
  m.box([0, 1.478, 0.44], [0.178, 0.106, 0.684], pearl, 0.019)
  m.cylinder([0, 1.47, 0.238], 0.108, 0.218, seam, [0, 0, half])
  m.cylinder([0, 1.47, 0.238], 0.086, 0.234, aqua, [0, 0, half])
  m.cylinder([0, 1.377, 0.715], 0.134, 0.36, pearl, [0, 0, half])
  m.cylinder([0, 1.377, 0.715], 0.106, 0.37, seam, [0, 0, half])
  m.box([0, 1.216, 0.719], [0.229, 0.13, 0.215], pearl, 0.016)
  m.box([0, 1.141, 0.719], [0.22, 0.048, 0.21], ink, 0.01)
  m.pipe(
    [
      [0.06, 1.386, 0.719],
      [0.173, 1.584, 0.606],
      [0.116, 1.329, 0.333],
      [0.128, 0.984, 0.213],
      [0.113, 0.862, 0.013],
    ],
    0.015,
    ink,
  )
  return m.finish([-2.372, 0, -0.561], 0.62)
}
export function trolley(low: boolean) {
  const m = new Model(low)
  const blue = '#297b86',
    liner = '#b2c9c8'
  wheels(m, 0.306, 0.19)
  for (const s of [-1, 1]) {
    for (const z of [-0.19, 0.19]) {
      const x = s * 0.306
      m.box([x, 0.517, z], [0.037, 0.78, 0.038], metal, 0.009)
      m.box([x, 0.15, z], [0.048, 0.06, 0.055], seam, 0.009)
      m.box([x, 0.107, z + 0.045], [0.047, 0.012, 0.048], rubber, 0.004, [0.25, 0, 0])
      for (const y of [0.2, 0.51, 0.872]) m.cylinder([x, y, z], 0.033, 0.047, ink)
    }
    m.pipe(
      [
        [s * 0.31, 0.87, -0.18],
        [s * 0.388, 0.928, -0.165],
        [s * 0.39, 0.93, 0],
        [s * 0.388, 0.928, 0.165],
        [s * 0.31, 0.87, 0.18],
      ],
      0.011,
      metal,
    )
    m.cylinder([s * 0.39, 0.93, 0], 0.016, 0.238, rubber, [half, 0, 0])
  }
  for (const y of [0.2, 0.51, 0.872]) {
    m.box([0, y, 0], [0.714, 0.045, 0.486], metal, 0.013)
    m.box([0, y + 0.022, 0], [0.7, 0.012, 0.474], pearl, 0.005)
    m.box([0, y + 0.029, 0], [0.649, 0.004, 0.417], liner)
    m.box([0, y + 0.046, -0.229], [0.68, 0.04, 0.012], pearl, 0.005)
    for (const s of [-1, 1]) m.box([s * 0.344, y + 0.046, 0], [0.012, 0.04, 0.464], pearl, 0.005)
  }
  m.box([0, 0.695, 0], [0.597, 0.307, 0.411], seam, 0.014)
  for (let i = 0; i < 3; i++) {
    const y = 0.595 + i * 0.101
    m.box([0, y, 0.212], [0.588, 0.095, 0.036], i === 2 ? blue : pearl, 0.009)
    m.box([0, y, 0.232], [0.244, 0.042, 0.007], ink, 0.004)
    m.pipe(
      [
        [-0.109, y, 0.232],
        [-0.1, y, 0.26],
        [0, y, 0.262],
        [0.1, y, 0.26],
        [0.109, y, 0.232],
      ],
      0.008,
      metal,
    )
    m.box([-0.21, y, 0.233], [0.105, 0.039, 0.007], shadow, 0.003)
    m.box([-0.21, y, 0.238], [0.096, 0.029, 0.002], pearl)
    if (!low)
      for (let k = 0; k < 12; k++)
        m.box([-0.247 + k * 0.004, y, 0.24], [k % 3 === 0 ? 0.003 : 0.001, 0.018, 0.001], ink)
    m.cylinder([0.247, y, 0.235], 0.012, 0.011, metal, [half, 0, 0])
    m.box([0.247, y, 0.242], [0.003, 0.012, 0.002], ink)
  }
  // Stitched vinyl positioning bags and rolled towels on the open shelf.
  for (let i = 0; i < 3; i++) {
    const y = 0.266 + i * 0.066
    m.box([-0.12, y, 0], [0.321, 0.067, 0.324], i === 1 ? '#42677d' : '#273f53', 0.03)
    m.box([-0.12, y, 0.16], [0.28, 0.005, 0.006], shadow, 0.002)
    m.pipe(
      [
        [-0.18, y, 0.16],
        [-0.12, y - 0.015, 0.199],
        [-0.06, y, 0.16],
      ],
      0.007,
      rubber,
    )
    m.cylinder([0.113 + (i % 2) * 0.112, 0.288 + Math.floor(i / 2) * 0.103, 0], 0.055, 0.311, pearl, [
      half,
      0,
      0,
    ])
    m.cylinder(
      [0.113 + (i % 2) * 0.112, 0.288 + Math.floor(i / 2) * 0.103, 0.157],
      0.023,
      0.004,
      shadow,
      [half, 0, 0],
    )
  }
  const wedge = new Shape()
  wedge.moveTo(0, 0)
  wedge.lineTo(0.279, 0)
  wedge.lineTo(0, 0.15)
  wedge.closePath()
  m.add(
    new ExtrudeGeometry(wedge, {
      depth: 0.29,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 3,
    }),
    [-0.29, 0.91, -0.14],
    '#518592',
  )
  for (let i = 0; i < 2; i++) {
    m.box([0.155, 0.927 + i * 0.048, 0.09], [0.238, 0.047, 0.169], i ? blue : '#7daab0', 0.012)
    m.box([0.155, 0.927 + i * 0.048, 0.175], [0.209, 0.003, 0.003], liner)
  }
  for (const x of [0.076, 0.181, 0.264]) {
    m.cylinder([x, 0.963, -0.122], 0.038, 0.12, pearl)
    m.cylinder([x, 1.031, -0.122], 0.026, 0.019, blue)
    m.cylinder([x, 0.964, -0.122], 0.0385, 0.041, '#97c5cb')
  }
  // Sliding caliper and radiopaque markers on the folded pads.
  m.box([0.152, 1.003, 0.096], [0.218, 0.005, 0.014], metal, 0.002)
  for (const x of [0.061, 0.204]) {
    m.box([x, 1.009, 0.078], [0.012, 0.011, 0.073], metal, 0.002)
    m.box([x, 1.009, 0.043], [0.035, 0.009, 0.009], metal, 0.002)
  }
  for (let i = 0; i < 2; i++) {
    const x = 0.112 + i * 0.06
    m.box([x, 1.003, 0.141], [0.045, 0.006, 0.042], i ? '#236294' : '#ad3f3b', 0.003)
    m.box([x - 0.01, 1.007, 0.141], [0.004, 0.002, 0.028], pearl)
    m.box([x, 1.007, i ? 0.153 : 0.129], [0.022, 0.002, 0.004], pearl)
    if (!i) {
      m.box([x, 1.007, 0.141], [0.022, 0.002, 0.004], pearl)
      m.box([x + 0.01, 1.007, 0.135], [0.004, 0.002, 0.013], pearl)
      m.box([x + 0.005, 1.007, 0.148], [0.004, 0.002, 0.018], pearl, 0, [0, 0.65, 0])
    }
  }
  return m.finish([2.568, 0, 0.859], -1.26)
}

// A curved bib with a scooped neckline, cutaway armholes and a weighted hem.
// Seams, belt and pocket all follow the same surface in hanger coordinates.
function garment(low: boolean, index: number) {
  const m = new Model(low)
  const color = ['#166575', '#345078', '#277e78'][index]
  const trim = ['#92cbca', '#9cb8da', '#a6d6c8'][index]
  const point = (u: number, t: number, d = 0): [number, number, number] => {
    const neck = Math.max(0, 1 - (u / 0.51) ** 2)
    const w = 0.183 + 0.032 * t - 0.046 * Math.exp(-(((t - 0.139) / 0.084) ** 2))
    const y =
      -0.05 -
      t * 0.993 -
      0.14 * neck ** 1.6 * (1 - t) ** 5 -
      0.044 * u * u * (1 - t) ** 6 +
      0.026 * u ** 8 * t ** 8
    const z =
      0.033 +
      0.019 * (1 - u * u) +
      (0.005 + 0.009 * t) * Math.cos(10 * u + index + t * 2) +
      0.005 * Math.sin(18 * u - 3 * t) +
      0.006 * Math.cos(36 * t + 3 * u) * Math.exp(-(((t - 0.48) / 0.16) ** 2))
    return [u * w, y, z + d]
  }
  const nx = low ? 24 : 56,
    ny = low ? 28 : 64
  const field = new PlaneGeometry(1, 1, nx, ny)
  const attr = field.attributes.position
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) attr.setXYZ(j * (nx + 1) + i, ...point((i * 2) / nx - 1, j / ny))
  field.computeVertexNormals()
  m.add(field, [0, 0, 0], color)
  const path = (u: number, t: number, a: number, b: number, d: number, r: number, c: string) => {
    const points = Array.from({ length: 33 }, (_, i) =>
      point(u + ((a - u) * i) / 32, t + ((b - t) * i) / 32, d),
    )
    m.pipe(points, r, c)
  }
  for (const s of [-1, 1]) {
    path(s, 0, s, 1, 0, 0.007, ink)
    path(s * 0.953, 0, s * 0.953, 1, 0.001, 0.0016, trim)
    const strap = point(0.72 * s, 0)
    m.pipe(
      [strap, [s * 0.133, -0.056, 0], [s * 0.13, -0.08, -0.023], [s * 0.13, -0.21, -0.018]],
      0.022,
      color,
    )
    m.cylinder(point(0.735 * s, 0.038, 0.003), 0.006, 0.004, metal, [half, 0, 0])
  }
  for (const t of [0, 1]) {
    path(-1, t, 1, t, 0, 0.007, ink)
    path(-1, t ? 0.989 : 0.012, 1, t ? 0.989 : 0.012, 0.002, 0.0017, trim)
  }
  // Curved thyroid shield hangs forward of the bib.
  for (let j = 0; j < 17; j++) {
    const u = (j - 8) / 8
    m.box(
      [u * 0.101, -0.087 + 0.043 * u * u, 0.1 - 0.052 * u * u],
      [0.021, 0.093 - 0.027 * u * u, 0.017],
      color,
      0.006,
      [0, 0.82 * u, 0],
    )
  }
  for (const dy of [-0.045, 0.045])
    m.pipe(
      Array.from({ length: 17 }, (_, j): [number, number, number] => {
        const u = (j - 8) / 8
        return [u * 0.101, -0.087 + 0.043 * u * u + dy * (1 - 0.29 * u * u), 0.109 - 0.052 * u * u]
      }),
      0.004,
      trim,
    )
  for (let i = 0; i < 7; i++) path(-1, 0.45 + i * 0.009, 1, 0.45 + i * 0.009, 0.01, 0.0055, ink)
  for (const t of [0.45, 0.504]) path(-1, t, 1, t, 0.016, 0.0013, trim)
  m.box(point(0.18, 0.476, 0.023), [0.079, 0.063, 0.026], rubber, 0.007)
  m.box(point(0.18, 0.476, 0.039), [0.044, 0.042, 0.009], seam, 0.003)
  m.box(point(0.18, 0.476, 0.045), [0.025, 0.005, 0.002], metal)
  for (const u of [0.2, 0.81]) path(u, 0.237, u, 0.363, 0.004, 0.002, trim)
  for (const t of [0.237, 0.363]) path(0.2, t, 0.81, t, 0.004, t === 0.237 ? 0.005 : 0.002, trim)
  m.box(point(0.5, 0.277, 0.012), [0.061, 0.023, 0.005], pearl, 0.002)
  m.box(point(0.5, 0.277, 0.016), [0.045, 0.004, 0.002], color)
  const g = m.finish()
  g.name = 'apron-' + index
  return g
}

export function aprons(low: boolean) {
  const rack = new Model(low)
  rack.box([0, 1.76, 0], [1.45, 0.087, 0.108], metal, 0.012)
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.455
    rack.cylinder([x, 1.731, 0.12], 0.017, 0.224, metal, [half, 0, 0])
    rack.cylinder([x, 1.731, 0.231], 0.023, 0.012, ink, [half, 0, 0])
    const pivot = new Model(low)
    pivot.pipe(
      [
        [-0.19, -0.092, 0],
        [-0.13, -0.06, 0],
        [0, -0.019, 0],
        [0.13, -0.06, 0],
        [0.19, -0.092, 0],
      ],
      0.013,
      metal,
    )
    pivot.cylinder([0, -0.013, 0], 0.008, 0.033, metal)
    const hanger = pivot.finish([x, 1.731, 0.19])
    hanger.add(garment(low, i))
    hanger.name = 'hanger-' + i
    rack.group.add(hanger)
  }
  return rack.finish([3.055, 0, -0.557], -half)
}

// Offset from the overhead tube track, directly above the apron rail.
export function ceilingFan(low: boolean) {
  const mount = new Model(low),
    motor = new Model(low)
  mount.cylinder([0, 0.361, 0], 0.085, 0.067, pearl, undefined, 0.052)
  mount.cylinder([0, 0.224, 0], 0.017, 0.236, metal)
  mount.cylinder([0, 0.092, 0], 0.056, 0.055, ink, undefined, 0.105)
  mount.cylinder([0, 0.055, 0], 0.114, 0.036, metal)
  motor.cylinder([0, 0, 0], 0.109, 0.08, pearl, undefined, 0.088)
  motor.cylinder([0, -0.037, 0], 0.092, 0.009, aqua)
  motor.cylinder([0, -0.05, 0], 0.087, 0.02, ink, undefined, 0.059)
  for (let i = 0; i < 16; i++) {
    const a = (i * pi) / 8
    motor.box([0.064 * Math.sin(a), -0.057, 0.064 * Math.cos(a)], [0.006, 0.006, 0.025], rubber, 0.002, [
      0,
      a,
      0,
    ])
  }
  const blade = new Shape()
  blade.moveTo(0.076, -0.021)
  blade.bezierCurveTo(0.19, -0.024, 0.365, -0.112, 0.426, -0.058)
  blade.quadraticCurveTo(0.448, 0.007, 0.388, 0.021)
  blade.quadraticCurveTo(0.23, 0.054, 0.076, 0.023)
  blade.closePath()
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * pi) / 3
    const geo = new ExtrudeGeometry(blade, {
      depth: 0.008,
      bevelSize: 0.003,
      bevelThickness: 0.003,
      bevelSegments: 2,
      curveSegments: low ? 5 : 12,
    })
    geo.rotateX(-half + 0.17).rotateY(a)
    motor.add(geo, [0, 0.004, 0], '#c4d8dc')
    motor.box([0.11 * Math.cos(a), -0.002, -0.11 * Math.sin(a)], [0.09, 0.014, 0.033], metal, 0.005, [
      0,
      a,
      0,
    ])
  }
  const rotor = motor.finish()
  rotor.name = 'rotor'
  mount.group.add(rotor)
  return mount.finish([2.665, 2.6, -0.42])
}

// Keep the entire swept disks outside the moving bridge and inside the wall trim.
export function fanBank(low: boolean) {
  const bank = new Group()
  const original = ceilingFan(low)
  bank.add(original)
  for (const [x, z] of [
    [-2.625, -0.42],
    [-2.625, 2.14],
    [2.665, 2.14],
  ]) {
    const fan = original.clone()
    fan.position.set(x, original.position.y, z)
    bank.add(fan)
  }
  return bank
}

// Four fixed wall-mounted split AC units for the clinical room. These replace
// the ceiling fan presentation while remaining non-interactive room finish.
export function wallAirConditioners(low: boolean) {
  const bank = new Group()
  const make = (position: [number, number, number], rotation = 0) => {
    const unit = new Model(low)
    unit.box([0, 0, 0], [0.72, 0.18, 0.28], pearl, 0.025, [0, rotation, 0])
    unit.box([0, -0.1, 0], [0.56, 0.025, 0.18], aqua, 0.006, [0, rotation, 0])
    unit.box([0.42, 0.02, 0], [0.08, 0.025, 0.08], ink, 0.004, [0, rotation, 0])
    const group = unit.finish(position)
    group.name = 'wall-ac'
    bank.add(group)
  }
  make([-2.62, 2.55, 2.82])
  make([1.25, 2.55, 2.82])
  make([-2.96, 2.55, -1.85], Math.PI / 2)
  make([2.93, 2.55, 1.45], -Math.PI / 2)
  return bank
}

export function ventilate(bank: Group, rack: Group, time: number) {
  circulate(bank.children[0] as Group, rack, time)
  for (let i = 1; i < bank.children.length; i++) {
    bank.children[i].getObjectByName('rotor')!.rotation.y = i * 0.83 - time * (4.05 + i * 0.14)
  }
}

export function circulate(fan: Group, rack: Group, time: number) {
  const angle = time * 4.3
  fan.getObjectByName('rotor')!.rotation.y = -angle
  for (let i = 0; i < 3; i++) {
    const hanger = rack.getObjectByName('hanger-' + i)!
    const phase = angle * (0.39 + i * 0.018) + i * 1.3
    hanger.rotation.x = -0.014 + 0.019 * Math.sin(phase) + 0.005 * Math.sin(0.53 * phase)
    hanger.rotation.y = 0.014 * Math.cos(0.82 * phase)
  }
}
export function stool(low: boolean) {
  const m = new Model(low)
  m.cylinder([0, 0.031, 0], 0.201, 0.062, seam)
  m.cylinder([0, 0.179, 0], 0.05, 0.29, metal)
  m.cylinder([0, 0.309, 0], 0.222, 0.061, ink)
  m.cylinder([0, 0.351, 0], 0.219, 0.045, '#37627b')
  return m.finish()
}

export function standingStep(low: boolean) {
  const m = new Model(low)
  // Unit height, scaled to the posed patient's support level.
  m.box([0, .91, 0], [.72, .13, .64], pearl, .025)
  m.box([0, .98, 0], [.70, .04, .62], rubber, .008)
  for (let i = -13; i <= 13; i++)
    m.box([0, .999, i * .021], [.66, .002, .005], shadow)
  for (const x of [-.30, .30]) {
    for (const z of [-.25, .25]) {
      m.box([x, .46, z], [.05, .84, .05], metal, .008)
      m.box([x, .045, z], [.075, .09, .075], rubber, .009)
    }
    m.box([x, .35, 0], [.04, .085, .52], seam)
  }
  m.box([0, .89, .32], [.65, .046, .004], '#e9b749')
  return m.finish()
}
