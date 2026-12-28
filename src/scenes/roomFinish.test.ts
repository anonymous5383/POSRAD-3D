import { it, expect } from 'vitest'
import { Box3, Mesh, ShaderLib } from 'three'
import { table, tabletop, bellows, liftFrame, aprons, column, collimator } from './equipment'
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
