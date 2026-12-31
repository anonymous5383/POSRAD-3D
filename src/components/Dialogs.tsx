import {
  BookOpen,
  ChevronRight,
  CircleHelp,
  Settings2,
  Keyboard,
  X,
  ExternalLink,
  Download,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react'
import { equipment } from '../data/room'
import { useRoom, usePrefs } from '../store/room'
import { Toggle } from './Toggle'
import { Offline } from './Offline'

import { Glossary } from './PositioningCard'

const Instructor = lazy(() => import('./Instructor').then((module) => ({ default: module.Instructor })))
const SpecialStudies = lazy(() =>
  import('./SpecialStudies').then((module) => ({ default: module.SpecialStudies })),
)

export const modalIcons = {
  'Room guide': BookOpen,
  'Keyboard shortcuts': Keyboard,
  Settings: Settings2,
  'Help & about': CircleHelp,
  'Instructor portal': BookOpen,
  'Special studies': BookOpen,
  Glossary: BookOpen,
}
export type ModalName = keyof typeof modalIcons
function Modal({ name, children, close }: { name: ModalName; children: ReactNode; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const Icon = modalIcons[name]
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-labelledby="modal-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="dialog-content">
        <div className="flex justify-between items-center mb-4">
          <h2 id="modal-title">
            <Icon />
            {name}
          </h2>
          <button className="icon" aria-label="Close dialog" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Dialogs({
  name,
  close,
  open,
}: {
  name: ModalName
  close: () => void
  open?: (name: ModalName) => void
}) {
  const { select } = useRoom()
  const prefs = usePrefs()
  return (
    <Modal name={name} close={close}>
      {name === 'Room guide' && (
        <>
          <p>Choose a piece of equipment to see it up close and learn its purpose.</p>
          <div className="guide-list">
            {equipment.map(({ name, id }, i) => (
              <button
                key={id}
                onClick={() => {
                  select('Free orbit', id)
                  close()
                }}
              >
                <span>0{i + 1}</span>
                {name}
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
        </>
      )}
      {name === 'Keyboard shortcuts' && (
        <>
          {[
            ['Equipment or room controls', 'E'],
            ['Toggle tube view', 'T'],
            ['Geometry details', 'D'],
            ['Reset camera', '0'],
            ['Front, back, left, right, top', '1 – 5'],
            ['Tube side, operator', '6 / 7'],
            ['Rotate camera', 'Arrow keys'],
            ['Orbit, pan tools', 'O / P'],
            ['Zoom in and out', '+ / −'],
            ['Toggle equipment labels', 'L'],
            ['Toggle floor grid', 'G'],
            ['Expand viewport', 'F'],
            ['Reset entire scene', 'R'],
            ['Keyboard shortcuts', '?'],
            ['Close overlay', 'Esc'],
          ].map(([key, value]) => (
            <div key={key} className="setting">
              {key}
              <kbd>{value}</kbd>
            </div>
          ))}
        </>
      )}
      {name === 'Settings' && (
        <>
          <p>These preferences are saved on this device.</p>
          {(
            [
              ['light', 'Light theme'],
              ['large', 'Larger text'],
              ['reduced', 'Reduce camera motion'],
              ['low', 'Low graphics'],
            ] as const
          ).map(([id, label]) => (
            <div className="setting" key={id}>
              {label}
              <Toggle label={label} on={prefs[id]} change={() => prefs.toggle(id)} />
            </div>
          ))}
          <p>Low graphics reduces render resolution and model detail and turns off dynamic shadows.</p>
        </>
      )}
      {name === 'Instructor portal' && (
        <Suspense fallback={<p role="status">Opening classroom…</p>}>
          <Instructor close={close} />
        </Suspense>
      )}
      {name === 'Special studies' && (
        <Suspense fallback={<p role="status">Opening study cards…</p>}>
          <SpecialStudies close={close} />
        </Suspense>
      )}
      {name === 'Glossary' && <Glossary />}
      {name === 'Help & about' && (
        <>
          <div className="batch-tabs">
            <button onClick={() => open?.('Special studies')}>Special studies</button>
            <button onClick={() => open?.('Instructor portal')}>Instructor portal</button>
            <button onClick={() => open?.('Glossary')}>Glossary</button>
          </div>
          <Offline />
          <p>
            Select Learn to practise, take a timed station, review images, study landmarks or work
            through flashcards. Open Progress to revisit feedback and export a CSV log. Learning records
            and chart changes stay in this browser. Use separate browser profiles for different
            learners.
          </p>
          <h3>Adult examination library</h3>
          <p>
            Choose Exams → Stage 5L for skull and sinus exercises. Open Reference to compare projections
            within a series. Neck motion, weight-bearing, cross-table and ankle stress examples use
            synthetic poses only. No force is prescribed. Specialist views require instructor review and
            stay out of random OSCE stations. Reference includes linked images for scaphoid, Jones and
            AC studies. The AC stress illustration is synthetic. No patient load is specified.
          </p>
          <p>
            Choose Exams, select a view, then use Position, Prepare and Exposure. Return to Equipment
            for the beam and receptor. In Detector, scroll down to place a side marker. Expose generates
            a synthetic image for review.
          </p>
          <p>
            Use View to compare your exposure with the reference and error examples. Pan, zoom or adjust
            window width and level. Measurements are at the detector plane. Show reference overlay adds
            the target bones to your setup. Load reference setup restores the exercise values and
            preserves your own checklist.
          </p>
          <p>
            Open Reference in each exam for sources and limitations. The examples are provisional. The
            clinical text of Clark’s 14th edition has not been verified. Exposure → Edit chart changes
            the adult chart for this browser. Grades use practice tolerances and approximate anatomical
            landmarks.
          </p>
          <h3>Explore the room</h3>
          <p>
            Drag to orbit. Use two fingers to pan or pinch to zoom. On a computer, right-drag to pan and
            scroll to zoom. Select a label or open the room guide to inspect equipment.
          </p>
          <h3>Practise equipment alignment</h3>
          <p>
            Choose Table or Wall Bucky in Equipment. Move the tube with a slider or type a value and
            press Enter. SID follows the central ray to the image plane. Editing SID changes focal spot
            height at the table or distance from the wall.
          </p>
          <p>
            The amber field and dot show the beam and central ray. Mint marks the active detector.
            Offset is the distance between ray and detector centre. Field dimensions are the full
            projected spans along the detector axes, before clipping.
          </p>
          <p>
            Shutter values are measured at 100 cm from the focal spot. Fit field maximises a rectangle
            of detector proportions within the current setup. Use Tube view to check visible surfaces
            and Details to explore magnification. Light outlines remain visible through objects as
            teaching guides.
          </p>
          <p>
            In Tube, positive angulation points towards the head. In Details, tilt is relative to the
            detector map. Reversing the supine patient changes the sign convention. A positive
            transverse adjustment points towards the right of the detector map. At the table, map up is
            room +X and map right is +Z. At the wall, map up is +Y and right is +X.
          </p>
          <p>
            Grid warnings use an ideal linear grid with illustrative focus distances. The strips run
            along the vertical axis of the map. A moving grid uses the same alignment geometry. This
            exercise does not predict dose or actual cut-off severity.
          </p>
          <h3>Try a posture</h3>
          <p>
            Choose standing, seated or supine under Room. The upright rotation slider turns the whole
            model around its vertical axis. This setting describes room orientation only.
          </p>
          <h3>Educational use only</h3>
          <p>
            RadPos Simulator is a teaching aid. It does not replace supervised clinical training, local
            protocols or exposure charts. This room is illustrative. The patient, poses and equipment
            have no clinical calibration. No real patient information or radiographs are used.
          </p>
          <h3>About RadPos Simulator</h3>
          <p>
            A virtual radiography positioning lab for practising room setup, patient positioning and
            exposure workflow. This beta is intended for education and review, not diagnosis or clinical
            decision-making.
          </p>
          <h3>Privacy notice</h3>
          <p>
            RadPos does not require names, patient identifiers or medical records. Preferences and
            learning progress may be stored locally in this browser. Nothing is sent to a server by the
            simulator unless you explicitly export or share it. Do not enter real patient information.
          </p>
          <h3>Model credits</h3>
          <p>
            <a
              href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html"
              target="_blank"
              rel="noreferrer"
            >
              BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0
              International
            </a>
            . Adapted PART-OF 4.0 meshes were aligned, smoothed and combined with synthetic tissue
            shapes.{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
              Licence
            </a>
            .
          </p>
          <p>
            The simulator generates digital projections of regional models. Anatomy, motion, grid
            effects and detector response are simplified. Clinical validation is pending. The synthetic
            exposure index uses a demonstration target of 100.
          </p>
          <p>
            Adapted from{' '}
            <a
              href="https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj"
              target="_blank"
              rel="noreferrer"
            >
              MakeHuman hm08 <ExternalLink size={12} />
            </a>{' '}
            (CC0 1.0). Clothing, poses and room geometry were created for RadPos Simulator.
          </p>
          {import.meta.env.MODE === 'review' && (
            <a className="source" href="./posirad-source.zip" download="PosiRad-Teaching-Release.zip">
              <Download size={16} />
              Download RadPos project (.zip)
            </a>
          )}
        </>
      )}
    </Modal>
  )
}
