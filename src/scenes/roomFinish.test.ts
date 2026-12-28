import { fanBank, ventilate } from './equipment'
import { filmViewer, floorOcclusion } from './architecture'
import { Model } from './model'
import { Texture } from 'three'
import { readFileSync } from 'node:fs'
import { it, expect, vi } from 'vitest'
import { Box3, Mesh, ShaderLib } from 'three'
import {
  ceilingFan,
  trolley,
  circulate,
  table,
  tabletop,
  bellows,
  liftFrame,
  aprons,
  column,
  collimator,
} from './equipment'
import { disposeObject } from './model'

it.each([false, true])('assembles the lift and material channels in low mode %s', (low) => {
  const parts = [table, tabletop, bellows, liftFrame, aprons, column, collimator].map((create) =>
    create(low),
  )
  for (const group of parts) {
    const mesh = group.children[group.children.length - 1] as Mesh
    const a = mesh.geometry.attributes
    expect(a.uv.count).toBe(a.position.count)
    expect(a.finishRM.count).toBe(a.position.count)
    const program = { ...ShaderLib.standard }
    if (!Array.isArray(mesh.material))
      mesh.material.onBeforeCompile(program as never, undefined as never)
    expect(program.fragmentShader).toContain('float metalnessFactor = surfaceRM.y')
    expect(new Box3().setFromObject(group).isEmpty()).toBe(false)
  }
  const [base, top, spring, frame] = parts
  for (const y of [-0.14, 0, 0.14]) {
    frame.position.y = top.position.y = y
    spring.scale.y = 1 + y / 0.2
    spring.position.y = 0.22 * (1 - spring.scale.y)
    const bounds = parts.map((group) => new Box3().setFromObject(group))
    expect(bounds[0].min.y).toBeCloseTo(0)
    expect(bounds[2].min.y).toBeLessThanOrEqual(bounds[0].max.y)
    expect(bounds[2].max.y).toBeGreaterThanOrEqual(bounds[3].min.y)
    expect(bounds[1].max.y).toBeCloseTo(0.791 + y, 2)
    expect(base.position.y).toBe(0)
  }
  parts.forEach(disposeObject)
})

it.each([false, true])('keeps the fan clear and swings only the suspended garments, low %s', (low) => {
  const fan = ceilingFan(low),
    rack = aprons(low),
    cart = trolley(low)
  const base = new Box3().setFromObject(cart, true)
  const pivots = rack.children.slice(0, 3).map((h) => h.position.clone())
  const rotor = fan.getObjectByName('rotor')!
  for (let i = 1; i <= 24; i++) {
    const t = i * 0.25
    circulate(fan, rack, t)
    expect(rotor.rotation.y).toBeCloseTo(-4.3 * t)
    const bounds = new Box3().setFromObject(fan, true)
    expect(bounds.min.x).toBeGreaterThan(2.18)
    expect(bounds.max.x).toBeLessThan(3.2)
    expect(bounds.max.y).toBeLessThanOrEqual(3)
    pivots.forEach((p, j) => {
      const h = rack.children[j]
      expect(h.position.equals(p)).toBe(true)
      expect(Math.abs(h.rotation.x)).toBeLessThan(0.04)
    })
  }
  expect(rack.children[0].rotation.x).not.toEqual(rack.children[1].rotation.x)
  expect(new Box3().setFromObject(cart, true).equals(base)).toBe(true)
  ;[fan, rack, cart].forEach(disposeObject)
})

it.each([false, true])('spins four fans outside the tube bridge travel in low mode %s', (low) => {
  const bank = fanBank(low),
    rack = aprons(low)
  expect(bank.children).toHaveLength(4)
  const previous = bank.children.map(() => 0)
  for (let i = 0; i < 24; i++) {
    ventilate(bank, rack, i * 0.15)
    bank.children.forEach((fan, j) => {
      const a = fan.getObjectByName('rotor')!.rotation.y
      if (i) expect(a).toBeLessThan(previous[j])
      previous[j] = a
      const b = new Box3().setFromObject(fan, true)
      expect(b.max.x < -2.105 || b.min.x > 2.205).toBe(true)
      expect(b.min.x).toBeGreaterThan(-3.2)
      expect(b.max.x).toBeLessThan(3.2)
      expect(b.min.z).toBeGreaterThan(-1.59)
      expect(b.max.z).toBeLessThan(3.2)
      for (const other of bank.children.slice(0, j))
        expect(b.intersectsBox(new Box3().setFromObject(other, true))).toBe(false)
    })
  }
  disposeObject(bank)
  disposeObject(rack)
})
it('mounts three bundled WebP films above the dispenser and powers the viewer from the wall socket', () => {
  vi.stubGlobal('document', {
    createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }),
  })
  try {
    const m = new Model(false)
    const urls: string[] = []
    filmViewer(m, (url) => {
      urls.push(url)
      expect(readFileSync('public' + url).toString('ascii', 8, 12)).toBe('WEBP')
      return new Texture()
    })
    expect(urls).toEqual([
      '/examples/chest-pa.webp',
      '/examples/skull-lateral.webp',
      '/examples/lumbar-ap.webp',
    ])
    const viewer = m.finish()
    const films = viewer.children.filter((o) => o.position.z === 0.144)
    expect(films.length).toBe(3)
    for (const f of films) expect(new Box3().setFromObject(f).min.y).toBeGreaterThan(1.49)
    const bounds = new Box3().setFromObject(viewer, true)
    expect(bounds.max.x).toBeLessThan(3.2)
    expect(bounds.min.y).toBeLessThan(0.48)
    disposeObject(viewer)
  } finally {
    vi.unstubAllGlobals()
  }
})

it('bakes stronger contact at the base than on open vinyl', () => {
  const occlusion = floorOcclusion(128, 64)
  const at = (x: number, z: number) =>
    occlusion[4 * (Math.floor(64 + z * 20) * 128 + Math.floor(64 + x * 20)) + 3]
  expect(at(-0.61, 0.51)).toBeGreaterThan(at(1, 1))
  expect(at(3.14, 1)).toBeGreaterThan(at(1, 1))
})
