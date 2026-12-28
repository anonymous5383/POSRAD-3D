import { Layers3 } from 'lucide-react'
import { useRoom } from '../store/room'
import { usePatientPose } from '../store/patientPose'
import { patientFiles } from '../scenes/anatomyFit'
import { Toggle } from './Toggle'

export function AnatomySettings() {
  const view = useRoom((s) => s.anatomyView)
  const change = useRoom((s) => s.setAnatomyView)
  const opacity = useRoom((s) => s.study?.opacity ?? s.skinOpacity)
  const profile = useRoom((s) => s.patientType)
  const part = usePatientPose((s) => s.selectedPart)
  return (
    <section>
      <div className="section-head">
        <h2>
          <Layers3 /> Anatomy visibility
        </h2>
      </div>
      <div className="grid grid-cols-3" role="group" aria-label="Anatomy visibility">
        {(['Skin', 'Skeleton', 'Organs'] as const).map((layer) => (
          <button
            className="tile"
            key={layer}
            aria-pressed={view === layer}
            onClick={() => change(layer)}
          >
            {layer}
          </button>
        ))}
      </div>
      <div className="setting">
        <span>Show internal anatomy</span>
        <Toggle
          label="Show internal anatomy"
          on={view !== 'Skin'}
          change={() => change(view === 'Skin' ? 'Skeleton' : 'Skin')}
        />
      </div>
      <div className="rotation">
        <div className="flex items-center justify-between">
          <label htmlFor="patient-opacity">Skin opacity</label>
          <output>{Math.round(opacity * 100)}%</output>
        </div>
        <input
          id="patient-opacity"
          type="range"
          min={view === 'Skin' ? 10 : 0}
          max="100"
          value={Math.round(opacity * 100)}
          onChange={(e) => useRoom.getState().setSkinOpacity(+e.target.value / 100)}
        />
      </div>
      <p className="subtext" role="status">
        {part || 'Select a part on the patient to see its name and joint controls.'}
      </p>
      <details className="pose-region">
        <summary>Model credits and downloads</summary>
        <p className="subtext">
          BodyParts3D © The Database Center for Life Science. Human Reference Atlas v1.5, Kristen
          Browne and Heidi Schlehlein, HuBMAP.{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Assembled, adapted,
          compressed and rigged for teaching.
        </p>
        <p className="subtext">
          Joint centres are approximate. Some female bones are adapted from male anatomy. Do not use
          for measurements.
        </p>
        <p>
          <a className="small-action" download href={patientFiles[profile]}>
            Download {profile === 'Girl' ? 'female' : 'male'} GLB
          </a>{' '}
          <a
            className="small-action"
            href="/models/MODELS_README.txt"
            target="_blank"
            rel="noreferrer"
          >
            Source notes
          </a>
        </p>
      </details>
    </section>
  )
}
