import { useAnatomy } from '../store/anatomy'

export function AnatomyPanel() {
  const s = useAnatomy()
  return <section className="anatomy-panel" aria-label="Anatomy model controls">
    <div className="anatomy-row"><strong>Whole-body anatomy</strong><span className="anatomy-credit">BodyParts3D / Human Reference Atlas · CC BY 4.0</span></div>
    <div className="anatomy-row"><span>Model</span><button className="small-action" aria-pressed={s.sex === 'male'} onClick={() => s.setSex('male')}>Male</button><button className="small-action" aria-pressed={s.sex === 'female'} onClick={() => s.setSex('female')}>Female</button></div>
    <div className="anatomy-row"><span>Groups</span>{(['skin','skeleton','organs'] as const).map((g) => <button key={g} className="small-action" aria-pressed={s[g]} onClick={() => s.toggle(g)}>{g[0].toUpperCase()+g.slice(1)}</button>)}</div>
    <div className="anatomy-selected">{s.selected ? `Selected: ${s.selected}` : 'Click a model part to identify it.'}</div>
  </section>
}
