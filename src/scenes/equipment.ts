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
export function mobile(low: boolean) {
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
  wheels(m, 0.311, 0.196)
  for (const x of [-0.322, 0.322])
    for (const z of [-0.198, 0.198]) {
      m.cylinder([x, 0.517, z], 0.018, 0.777, metal)
      m.cylinder([x, 0.897, z], 0.024, 0.046, ink)
    }
  for (const y of [0.2, 0.554, 0.863]) {
    m.box([0, y, 0], [0.71, 0.059, 0.469], shadow, 0.018)
    m.box([0, y + 0.031, 0], [0.695, 0.021, 0.449], pearl, 0.01)
  }
  for (let i = 0; i < 3; i++)
    m.box([-0.224 + i * 0.215, 0.349, 0], [0.193, 0.19, 0.38], i === 1 ? seam : '#77b9c1', 0.024)
  for (let i = 0; i < 3; i++)
    m.box([0, 0.64 + i * 0.069, 0], [0.464, 0.072, 0.279], i === 1 ? '#43628a' : '#304a6b', 0.029)
  m.box([-0.184, 0.99, 0.01], [0.225, 0.159, 0.31], '#7cc4cc', 0.019)
  m.box([0.114, 1.003, 0.013], [0.283, 0.183, 0.308], '#5988b1', 0.011, [0, 0, pi / 4])
  return m.finish([2.568, 0, 0.859], -1.26)
}
export function aprons(low: boolean) {
  const m = new Model(low)
  m.box([0, 1.76, 0], [1.457, 0.085, 0.112], shadow, 0.015)
  for (let i = 0; i < 3; i++) {
    const x = -0.449 + i * 0.45
    m.cylinder([x, 1.731, 0.12], 0.019, 0.223, ink, [half, 0, 0])
    m.pipe(
      [
        [x - 0.206, 1.595, 0.19],
        [x, 1.712, 0.19],
        [x + 0.206, 1.595, 0.19],
      ],
      0.016,
      metal,
    )
    const color = ['#196b82', '#3b5e99', '#13877e'][i]
    const apron = new RoundedBoxGeometry(0.436, 0.855, 0.046, low ? 3 : 12, 0.021)
    const p = apron.attributes.position
    for (let j = 0; j < p.count; j++) {
      const u = p.getX(j),
        v = p.getY(j)
      p.setZ(
        j,
        p.getZ(j) + (0.011 * Math.cos(u * 49 + v * 2) + 0.005 * Math.sin(u * 83 - v * 5)) * (0.74 - v),
      )
      p.setY(j, v + 0.017 * Math.pow(u / 0.218, 2))
    }
    apron.computeVertexNormals()
    m.add(apron, [x, 1.065, 0.205], color)
    for (const s of [-1, 1])
      m.box([x + s * 0.136, 1.544, 0.19], [0.136, 0.258, 0.082], color, 0.034, [0, 0, -s * 0.174])
    m.pipe(
      [
        [x - 0.15, 1.51, 0.17],
        [x, 1.46, 0.206],
        [x + 0.15, 1.51, 0.17],
      ],
      0.037,
      color,
    )
    m.pipe(
      [
        [x - 0.15, 1.48, 0.17],
        [x, 1.43, 0.206],
        [x + 0.15, 1.48, 0.17],
      ],
      0.004,
      ink,
    )
    m.box([x, 1.166, 0.238], [0.443, 0.068, 0.04], ink, 0.012)
    m.box([x + 0.081, 1.373, 0.238], [0.094, 0.045, 0.009], pearl, 0.002)
  }
  return m.finish([3.055, 0, -0.557], -half)
}
export function stool(low: boolean) {
  const m = new Model(low)
  m.cylinder([0, 0.031, 0], 0.201, 0.062, seam)
  m.cylinder([0, 0.179, 0], 0.05, 0.29, metal)
  m.cylinder([0, 0.309, 0], 0.222, 0.061, ink)
  m.cylinder([0, 0.351, 0], 0.219, 0.045, '#37627b')
  return m.finish()
}
