import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { decode, layer, transform, project, sourceLocal, onField } from '../imaging/model'
import { exams, example, stations } from '../../data/exams'
import { geometry } from '../physics'
const lower = exams.filter((e) => e.batch === '5C')
const toeNames = ['big', 'second', 'third', 'fourth', 'little']
describe.each(lower)('$name', (e) => {
  it('includes the target bones on the reference projection', () => {
    const a = example(e),
      g = geometry(a.setup),
      src = sourceLocal(g)
    const parts = decode(readFileSync('src/assets/radiographs/' + e.asset + '.bin'))
    const names = toeNames[Number(e.id[3]) - 1]
    const targets = parts.filter(
      (p) =>
        p.kind === 'bone' &&
        (e.region === 'toes'
          ? p.label.includes('phalanx of right ' + names + ' toe')
          : e.region === 'calcaneus'
            ? p.label === 'Right calcaneus'
            : e.region === 'ankle'
              ? p.label === 'Right talus'
              : e.region === 'tibia/fibula'
                ? /Right (tibia|fibula|patella)$/.test(p.label)
                : !/(tibia|fibula|femur|patella)$/.test(p.label)),
    )
    expect(targets.length).toBeGreaterThan(0)
    for (const p of targets) {
      const m = transform(e, a, layer(p))
      let clipped = 0
      for (let i = 0; i < p.vertices.length; i += 3) {
        const q = project(src, new Vector3().fromArray(p.vertices, i).applyMatrix4(m))
        if (!onField(g, a.setup, q)) clipped++
      }
      expect(clipped, p.label).toBe(0)
    }
  })
})
it('offers all five linked digit series and excludes stress and standing comparisons from OSCE', () => {
  for (let i = 1; i <= 5; i++)
    expect(lower.find((e) => e.id === 'toe' + i + '-ap')?.sequence).toEqual(
      ['ap', 'oblique', 'lateral'].map((v) => 'toe' + i + '-' + v),
    )
  for (const id of ['foot-wb-ap', 'foot-wb-lat', 'ankle-inversion', 'ankle-eversion']) {
    expect(lower.find((e) => e.id === id)?.specialist).toBe(true)
    expect(stations.some((e) => e.id === id)).toBe(false)
  }
})

describe('Stage 5D', () => {
  const batch = exams.filter((e) => e.batch === '5D')
  it('keeps specialised views out of random stations', () => {
    expect(batch).toHaveLength(14)
    expect(
      batch
        .filter((e) => stations.includes(e))
        .map((e) => e.id)
        .sort(),
    ).toEqual(['femur-ap-distal', 'femur-ap-proximal', 'femur-lat-distal', 'femur-lat-proximal'])
  })
  for (const projection of ['ap', 'lat'])
    it('covers the entire femur with overlapping ' + projection + ' fields', () => {
      const bone = decode(readFileSync('src/assets/radiographs/femur.bin')).find(
        (p) => p.label === 'Right femur',
      )!
      const fields = ['distal', 'proximal'].map((s) => {
        const e = batch.find((e) => e.id === 'femur-' + projection + '-' + s)!
        const a = example(e),
          g = geometry(a.setup),
          m = transform(e, a),
          src = sourceLocal(g)
        return (v: Vector3) => onField(g, a.setup, project(src, v.clone().applyMatrix4(m)))
      })
      let missing = 0,
        shared = 0
      for (let i = 0; i < bone.vertices.length; i += 3) {
        const v = new Vector3().fromArray(bone.vertices, i)
        const count = fields.filter((inField) => inField(v)).length
        if (!count) missing++
        if (count === 2) shared++
      }
      expect(missing).toBe(0)
      expect(shared).toBeGreaterThan(0)
    })
})
describe('Stage 5E', () => {
  const batch = exams.filter((e) => e.batch === '5E')
  const parts = decode(readFileSync('src/assets/radiographs/pelvis.bin'))
  it('restricts random OSCEs to routine AP views', () => {
    expect(batch).toHaveLength(11)
    expect(
      batch
        .filter((e) => stations.includes(e))
        .map((e) => e.id)
        .sort(),
    ).toEqual(['hip-ap', 'pelvis-ap'])
  })
  it('matches grid descriptions to simulator selections', () => {
    for (const e of exams)
      if (/\bwith(out)? grid\b/i.test(e.tech)) expect(e.grid, e.id).toBe(!/without grid/i.test(e.tech))
  })
  for (const e of batch)
    it(e.name + ' covers the reference anatomy', () => {
      const a = example(e),
        g = geometry(a.setup),
        src = sourceLocal(g)
      const labels =
        e.region === 'acetabulum'
          ? ['Right hip bone']
          : e.region === 'hip'
            ? e.bilateral
              ? ['Right femur', 'Left femur']
              : ['Right femur']
            : e.id === 'si-axial'
              ? ['Sacrum', 'Fifth lumbar vertebra']
              : ['Right hip bone', 'Left hip bone', 'Sacrum']
      for (const label of labels) {
        const p = parts.find((x) => x.label === label)!
        const m = transform(e, a, layer(p))
        let missing = 0,
          total = 0
        for (let i = 0; i < p.vertices.length; i += 3) {
          const v = new Vector3().fromArray(p.vertices, i)
          if (label.includes('femur') && v.y < -6) continue
          if (e.id === 'pelvis-outlet' && v.y > 4) continue
          total++
          if (!onField(g, a.setup, project(src, v.applyMatrix4(m)))) missing++
        }
        expect(total).toBeGreaterThan(0)
        expect(missing, label).toBe(0)
      }
    })
  for (const e of batch.filter((e) => e.station === 'wall'))
    it(e.name + ' preserves the right hip relationship', () => {
      const a = example(e)
      for (const part of [0, e.part, e.max])
        expect(transform(e, { ...a, part }, 'right').equals(transform(e, { ...a, part }, 'hips'))).toBe(
          true,
        )
    })
})

describe('Stage 5F cervical series', () => {
  const batch = exams.filter((e) => e.batch === '5F')
  const parts = decode(readFileSync('src/assets/radiographs/neck.bin'))
  it('limits random stations to seven routine views', () => {
    expect(batch).toHaveLength(12)
    expect(
      batch
        .filter((e) => !stations.includes(e))
        .map((e) => e.id)
        .sort(),
    ).toEqual(['neck-ap', 'neck-extension', 'neck-flexion', 'neck-swimmer', 'neck-swimmer-tilt'])
  })
  it('separates marker side from the foramina shown', () => {
    for (const [id, side, target, angle] of [
      ['rpo', 'R', 'left', 15],
      ['lpo', 'L', 'right', 15],
      ['rao', 'R', 'right', -15],
      ['lao', 'L', 'left', -15],
    ] as const) {
      const e = batch.find((e) => e.id === 'neck-' + id)!
      expect(e.side).toBe(side)
      expect(e.alias).toBe(target + ' foramina')
      expect(e.angle).toBe(angle)
    }
  })
  for (const e of batch)
    it(e.name + ' includes target vertebrae', () => {
      const a = example(e),
        g = geometry(a.setup),
        src = sourceLocal(g)
      const levels =
        e.id === 'neck-dens'
          ? ['c1', 'c2']
          : e.region === 'cervicothoracic'
            ? ['c6', 'c7', 'First thoracic vertebra', 'Second thoracic vertebra']
            : [
                'c3',
                'c4',
                'c5',
                'c6',
                'c7',
                'First thoracic vertebra',
                ...(e.ray === 'Right lateral' ? ['c1', 'c2'] : []),
              ]
      for (const level of levels) {
        const p = parts.find((x) => x.group === level || x.label === level)!
        const m = transform(e, a, layer(p))
        let clipped = 0
        for (let i = 0; i < p.vertices.length; i += 3) {
          const v = new Vector3().fromArray(p.vertices, i).applyMatrix4(m)
          if (!onField(g, a.setup, project(src, v))) clipped++
        }
        expect(clipped, p.label).toBe(0)
      }
    })
})

describe('Stage 5G spine coverage', () => {
  const batch = exams.filter((e) => e.batch === '5G')
  const assets = ['spine', 'curve'].map((k) =>
    decode(readFileSync('src/assets/radiographs/' + k + '.bin')),
  )
  it('reserves motion and split fields for instructor review', () => {
    expect(batch).toHaveLength(14)
    for (const e of batch)
      expect(stations.includes(e), e.id).toBe(!/curve|flexion|extension/.test(e.id))
  })
  it('shows the lower facets for posterior obliques and upper facets for anterior obliques', () => {
    for (const [v, side] of [
      ['rpo', 'right'],
      ['lpo', 'left'],
      ['rao', 'left'],
      ['lao', 'right'],
    ]) {
      const e = batch.find((x) => x.id === 'lumbar-' + v)!
      expect(e.alias.startsWith(side)).toBe(true)
      expect(e.side).toBe(v[0].toUpperCase())
    }
  })
  for (const e of batch)
    it(e.name + ' covers its vertebrae', () => {
      const a = example(e),
        g = geometry(a.setup),
        src = sourceLocal(g)
      const upper = e.region === 'thoracic' || e.id.endsWith('upper'),
        split = e.asset === 'curve'
      const targets = assets[split ? 1 : 0].filter((p) => {
        if (upper)
          return (
            p.label.endsWith('thoracic vertebra') || (split && p.label === 'Seventh cervical vertebra')
          )
        if (e.id === 'lumbar-spot') return ['l4', 'l5'].includes(p.group)
        return (
          /^l[1-5]$/.test(p.group) ||
          (split &&
            ['Twelfth thoracic vertebra', 'Sacrum', 'Right hip bone', 'Left hip bone'].includes(
              p.label,
            ))
        )
      })
      expect(targets.length).toBe(
        upper ? (split ? 13 : 12) : split ? 9 : e.id === 'lumbar-spot' ? 2 : 5,
      )
      for (const p of targets) {
        const m = transform(e, a, layer(p))
        let missing = 0
        for (let i = 0; i < p.vertices.length; i += 3) {
          const v = new Vector3().fromArray(p.vertices, i)
          if (p.label.endsWith('hip bone') && v.y < -19) continue
          if (!onField(g, a.setup, project(src, v.applyMatrix4(m)))) missing++
        }
        expect(missing, p.label).toBe(0)
      }
    })
})

describe('Stage 5H sacrum and coccyx', () => {
  const batch = exams.filter((e) => e.batch === '5H')
  const parts = decode(readFileSync('src/assets/radiographs/sacral.bin'))
  it('links all five views and reserves the schematic coccyx for review', () => {
    expect(batch).toHaveLength(5)
    for (const e of batch) {
      expect(new Set(e.sequence)).toEqual(new Set(batch.map((x) => x.id)))
      expect(stations.includes(e)).toBe(e.region === 'sacrum')
    }
    expect(batch.find((e) => e.id === 'sacrum-ap')?.angle).toBe(15)
    expect(batch.find((e) => e.id === 'coccyx-ap')?.angle).toBe(-10)
  })
  for (const e of batch)
    it(e.name + ' includes the intended bones', () => {
      const a = example(e),
        g = geometry(a.setup),
        src = sourceLocal(g)
      const targets = parts.filter((p) =>
        p.label === 'Sacrum'
          ? e.region !== 'coccyx'
          : p.label.startsWith('Schematic coccyx')
            ? e.region !== 'sacrum'
            : e.id === 'combined-lateral' && p.label === 'Fifth lumbar vertebra',
      )
      expect(targets).toHaveLength(e.region === 'sacrum' ? 1 : e.region === 'coccyx' ? 4 : 6)
      for (const p of targets) {
        const m = transform(e, a, layer(p))
        let clipped = 0
        for (let i = 0; i < p.vertices.length; i += 3) {
          const v = new Vector3().fromArray(p.vertices, i).applyMatrix4(m)
          if (!onField(g, a.setup, project(src, v))) clipped++
        }
        expect(clipped, p.label).toBe(0)
      }
    })
})

describe('Stage 5L head coverage', () => {
  const parts = decode(readFileSync('src/assets/radiographs/head.bin'))
  const views = exams.filter((e) => e.batch === '5L')
  for (const exam of views)
    it(exam.name + ' includes the intended anatomy', () => {
      const a = example(exam)
      const g = geometry(a.setup)
      const src = sourceLocal(g)
      const targets = parts.filter((part) => part.kind === (exam.region === 'skull' ? 'bone' : 'air'))
      expect(targets.length).toBeGreaterThan(0)
      for (const part of targets) {
        const m = transform(exam, a, layer(part))
        for (let i = 0; i < part.vertices.length; i += 3) {
          const point = new Vector3().fromArray(part.vertices, i).applyMatrix4(m)
          expect(onField(g, a.setup, project(src, point)), part.label).toBe(true)
        }
      }
    })
})
