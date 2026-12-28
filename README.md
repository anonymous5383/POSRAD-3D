# PosiRad 3D: Radiographic Positioning Simulator

## Final teaching release

This is an educational simulator. It does not replace supervised clinical training, local protocols or equipment-specific exposure charts. The images are synthetic. Do not use the images, practice targets, exposure factors or scores to plan an examination, estimate dose or certify clinical competence.

The free room retains the interactive equipment and the full-body teaching patient. A Boy/Girl selector stays available during every session. **Exams** opens 184 exercises. No sign-in, patient information, CT files or third-party services are needed by the app itself. The private deployment requires the owner's ChatGPT account. The browser stores display settings and optional chart overrides locally. The current attempt is held in memory. Offline practice is available under Help & about.

## Final release

- **Exams → Stage 5M** offers four adult abdomen positioning exercises. The lumbar patient model illustrates beam and receptor geometry and lacks validated diaphragm contours and bowel anatomy.
- **Help & about → Special studies** opens guided study cards for abdomen, specialised head, cardiac, neonatal, contrast, mammography, paediatric positioning and trauma. Some cards link to an existing 3D comparison. The study cards omit clinical exposure values and diagnostic scores.
- **Help & about → Instructor portal** creates local class assignments with deadlines, exchanges assignment and report JSON, and prints a report for PDF or exports CSV. Use learner codes and share files through the classroom channel. The browser does not authenticate report authors. A validated student account system is outside the local release.
- Position authoring exports a draft JSON and optional assets. Verify the references, landmarks, collimation and models before including any new drafts in a build.
- **Help & about → Save for offline use** downloads the simulator and projection assets to the current browser. Approve this on a personal or classroom-managed device. Remove the offline copy from the same panel. Install shortcuts are offered by compatible browsers.
- The searchable glossary and printable positioning card are available under Help & about and each exercise's Reference respectively.

## Adult skull and sinus exercises

Choose **Exams → Stage 5L**. The skull series links PA, Caldwell, Towne, left lateral, SMV and Haas. The sinus series links Waters, Caldwell, left lateral and SMV. Compare centring, baseline alignment, skull-base overlap and field coverage in **Reference**. Each view links its positioning source.

The isolated adult head uses BodyParts3D bone meshes with schematic cavities and simplified soft tissue. The projection shows geometric superimposition. Anatomy and signal are illustrative. Check local imaging, exposure and patient support protocols. Both skull-base variants and all sinus views are excluded from random OSCE selection.

## Adult rib and sternum exercises

Choose **Exams → Stage 5K**. Six rib exercises cover AP and PA fields above and below the diaphragm and two oblique comparisons of the right ribs. The sternum series links a shallow RAO illustration to a recumbent lateral. The upper rib examples use inspiration, and the lower examples use expiration.

Each view uses the existing regional thorax model with a fixed synthetic image signal. The fields, shallow sternum angle, and breathing response are teaching approximations. See [Thorax positioning](https://radiologykey.com/radiographic-positioning/) and [lateral sternum](https://www.radtechonduty.com/2015/02/lateral-decubitus-sternum.html). Check local adult positioning and exposure protocols. The oblique rib and both sternum views are excluded from random OSCE selection.

## Stage 5J · Adult chest

Choose **Exams → Stage 5J**. The existing PA chest is linked to 11 new exercises covering left lateral, AP supine, AP mobile, bilateral decubitus, apical lordotic, four obliques and PA expiration.

Sources appear in each reference panel. These views use a fixed synthetic image signal pending local exposure charts. The mobile setup uses an upright receptor as a proxy. The decubitus pose demonstrates horizontal-beam geometry without fluid movement. Expiration uses a simplified lung-volume change. The model has regional shoulders and no fully articulating arms. Specialist projections stay outside random OSCE stations.

## Paediatric hip exercises

Choose **Exams → Stage 5I**. Von Rosen and Andrén–von Rosen refer to the same historical AP projection. The first exercise teaches setup. The second asks learners to trace the femoral shaft axes. See [Developmental Dysplasia of the Hip](https://radiologykey.com/developmental-dysplasia-of-the-hip/) and the [original report](https://doi.org/10.3109/00016925809171489).

The schematic infant pelvis depicts unfused pelvic ossification centres and illustrative femoral head centres. Anatomy and imaging choice vary by age and indication. Discuss the role of ultrasound and radiography with the paediatric team. Both exercises are specialist simulations and are excluded from random OSCE selection. Exposure targets require a validated local paediatric chart.

## Stage 5H

Choose **Exams → Stage 5H**. Open **Reference** to compare all five images and try the coverage question. Compare the tilt signs in the two frontal exercises. The combined lateral should include both L5–S1 and the coccygeal tip.

| Exercise | Provisional example |
| --- | --- |
| AP axial sacrum | 15° cephalad |
| AP axial coccyx | 10° caudad |
| Lateral sacrum | Perpendicular, focused field |
| Lateral coccyx | Synthetic centre, field and exposure |
| Combined lateral | Perpendicular with wider coverage |

Each exercise links to the relevant RadTechOnDuty article. The lateral article describes a combined projection with sacral centring. Both dedicated fields are teaching adaptations. The source archive labels one continuous sacral mesh. This batch shortens the lower taper and adds four schematic segments. The segment count, curvature, apparent joint spaces and soft tissue are illustrative. Do not assess pathology, fusion or clinical adequacy from these projections. Both coccyx exercises and the combined lateral stay outside random OSCEs. Local clinical review is pending.

## Stage 5G

Choose **Exams → Stage 5G** to access 17 exercises. Fourteen are new. AP lumbar and both swimmer’s projections remain available in their original series. **Reference** opens linked synthetic images and the method for each view.

| Series | New exercises | Review focus |
| --- | --- | --- |
| Thoracic | AP and lateral | T1–T12 coverage, upper junction and rotation |
| Lumbar | Lateral, RPO, LPO, RAO, LAO and L5–S1 lateral spot | Posterior obliques show the lower facets. Anterior obliques show the upper facets. Compare the pedicle with the vertebral body. |
| Lumbar motion | Simulated lateral flexion and extension | Compare illustrative curves with neutral. The neutral example is recumbent and the presets are upright. |
| Scoliosis | Standing PA and lateral, each split into upper and lower fields | Find T12 in both images. Trace C7 through the sacrum and check both iliac crests. |

**Limitations.** The BodyParts3D spine has simplified tissue and no arms. Motion uses preset upper lumbar rotations. No patient movement is prescribed. The two motion examples and four scoliosis fields are excluded from random OSCE stations. The artificial coronal curve has no measured pathology. The linked images are separate detector fields with independent magnification. Do not join them for Cobb measurements or infer instability.

**Sources.** [Radiographic Positioning](https://radiologykey.com/radiographic-positioning/) supplies the two thoracic examples. Each new lumbar record links to its RadTechOnDuty method. These 10 exposure examples are provisional. All four split fields use synthetic exposures. The [scoliosis imaging review](https://pmc.ncbi.nlm.nih.gov/articles/PMC5759132/) describes standing coverage in adolescents. Only the coverage concept is adapted to this adult patient model. Check local charts and Clark’s chapter 6 with an instructor.

## Stage 5F

Choose **Exams → Stage 5F** for 12 adult views. Use **Reference** to compare the images, marker side, beam direction and cited technique. The AP comparison, two motion comparisons and two junction views stay out of random OSCE selection.

| Series | Views | Review focus |
| --- | --- | --- |
| Frontal | Straight AP, AP axial, open-mouth odontoid | Disc spaces, C1 lateral masses and dens |
| Oblique | RPO and LPO, RAO and LAO | Posterior obliques show opposite foramina. Anterior obliques show same-side foramina. The teaching marker follows the side nearest the detector. |
| Lateral | Neutral, flexion, extension | Compare the preset curves with neutral and check C7–T1 coverage |
| Cervicothoracic | Horizontal swimmer’s lateral and 5° caudal alternative | Lower cervical and upper thoracic levels between shoulder shadows |

[Radiographic Positioning](https://radiologykey.com/radiographic-positioning/) supplies provisional example ranges for 11 views. The simulator rounds 40 and 72 inch distances to 102 and 183 cm. The swimmer’s series uses the T1–T2 centring variant described there. [CE4RT](https://ce4rt.com/positioning-radiography/radiographic-positioning-of-the-cervical-spine/) describes a seated frontal view. The straight AP geometry and exposure are a synthetic comparison only. Clark’s chapter 6 and local charts still require instructor review.

BodyParts3D supplies C1–C7, T1–T4, selected skull, jaw and shoulder bones. Tissue, head pitch, jaw opening and shoulder offsets are approximations. Individual teeth are omitted. Flexion and extension are illustrative upper cervical rotations. They neither prescribe movement nor measure instability. Never reproduce these poses on a suspected unstable spine.

## Stage 5E

**Exams → Stage 5E** opens 11 adult exercises. Select **Reference** for the positioning source, exposure provenance and linked views. Only AP hip and AP pelvis enter the random OSCE pool.

| Region | Views |
| --- | --- |
| Hip | Right AP, bilateral frog-leg, unilateral Lauenstein (Löwenstein), cross-table lateral and Clements-Nakayama |
| Acetabulum | Right Judet obturator and iliac obliques |
| Pelvis | AP, inlet and outlet |
| Sacroiliac joints | Bilateral AP axial |

The synthetic BodyParts3D model uses both hip bones, femora, sacrum and L5 with simplified soft tissue. Hip rotation centres and collimation are estimates. Trauma views rotate the receptor frame while preserving the affected femur relative to the pelvis. The upright receptor represents the aligned detector. Zero tilt is relative to that detector. Physical trauma handling, knee supports and joint mechanics require supervised instruction.

Kalondo (2010), Appendix J p. 121 supplies historical grid examples for AP hip and pelvis. The AP hip review describes 120 cm while this classroom chart uses 100 cm. RadTechOnDuty supplies the bilateral frog, inlet, outlet and SI examples. The remaining five exposures are synthetic. The links include PMC4972716, PMC4799328 and AO Surgery Reference for variants and Judet criteria. Clark’s 14th edition chapter 5, pp. 199–223 is for later verification. Replace provisional factors with validated local values. The four routine femur notes now explicitly match the grid already selected in Stage 5D.

## Stage 5D

**Exams → Stage 5D** includes the existing AP and lateral knee and 14 additions. Use **Reference** for the published method and linked views. The 10 specialist simulations are excluded from random OSCE selection.

| Study | Additions |
| --- | --- |
| Intercondylar notch | Béclère, Holmblad, Camp-Coventry |
| Weight-bearing PA | Bilateral Rosenberg and unilateral flexed PA |
| Patella | Inferosuperior skyline, bilateral Merchant, Settegast and Hughston |
| Femur | Overlapping proximal and distal AP and lateral pairs, distal horizontal beam lateral |

The virtual detector is the reference for tilt. For skyline and Merchant, the patient model rotates into the receptor frame so zero tilt represents a beam normal to the receptor. A wall receptor represents the horizontal beam for cross-table practice. No patient loading, trauma manipulation or forced flexion is simulated. The knee pairs mirror one side. Joint motion, tissue, supports and patellar tracking are illustrative. The synthetic images cannot establish joint-space width or diagnostic adequacy. The Hughston exercise follows the 55° positioning paragraph despite a 45° heading. Confirm this variant locally.

Provisional RadTechOnDuty methods are linked in each record. Exposure examples use Kalondo Appendix J page 121 for the four routine femur fields and the linked articles for Holmblad, Camp-Coventry, the two standing views and Merchant. The remaining five use synthetic settings. Check local charts and Clark’s 14th edition chapter 4 before clinical teaching. Software tests verify full projected femur coverage across each image pair.

## Stage 5C

Select **Exams → Stage 5C** for 29 adult exercises. Filter by body region, then open **Reference** to compare the linked synthetic projections and check each source. **Open view** starts a fresh attempt. Right-sided anatomy is used except in the bilateral comparison.

| Region | Views |
| --- | --- |
| Toes (15) | AP, oblique and lateral for each of the five digits |
| Foot (5) | AP, oblique, lateral, simulated bilateral standing AP and standing lateral |
| Calcaneus (2) | Axial and lateral |
| Ankle (5) | AP, mortise, lateral and simulated inversion and eversion comparisons |
| Tibia and fibula (2) | AP and lateral with the leg diagonal on the detector |

The two standing and two ankle stress comparisons are for instructor review and excluded from random OSCE stations. The bilateral model mirrors one foot. Stress comparisons use illustrative offsets. Neither models actual forces, instability or load response. No patient loading or physical stress manoeuvre is prescribed. Lateral toe models isolate the digit and use simplified soft tissue. The regional patient models do not simulate whole-body movement.

Positioning variants are provisional. Each record links to its teaching reference. Clark’s 14th edition chapter 4 is a cross-check for future review. The exposure examples come from Kalondo (2010), Appendix J (7 views), and RadTechOnDuty (15 views). The five AP toe and two standing foot settings are synthetic. Replace these examples with validated local charts when available. Geometry tests check that the target bones fit the reference fields. This cannot establish clinical image quality.

## Stage 5B

Select **Exams → Stage 5B** to see this batch. Filter by region or search an eponym. This batch includes 23 specialist exercises requiring instructor review. Random OSCE selection includes routine exercises only. Use **Reference** for the specific source, signed angles and practice settings. Use the linked previews to switch between series members. Switching resets the current setup.

| Region | Added exercises |
| --- | --- |
| Humerus | AP, lateral and transthoracic lateral |
| Shoulder | AP internal and external, Grashey, scapular Y, Clements axial, West Point, Stryker notch, Garth and outlet |
| Clavicle | AP, AP axial and PA |
| AC joints | Bilateral non-weight-bearing and simulated weight-bearing comparison |
| Scapula | AP and lateral |
| SC joints | Bilateral Serendipity |
| Wrist | Four Rafert–Long angles, flat-receptor Stecher, Marshall and Gaynor–Hart |
| Elbow | Two Jones and two Coyle views, PA axial olecranon |

Two humerus views use Kalondo Appendix J. Seven shoulder exercises use the linked RadTechOnDuty articles for provisional kVp and mAs. The other 23 new techniques use synthetic values only. Clark’s chapter links identify material for clinical cross-checking. No local charts or textbook tables have been imported. Each JSON file stores its own parameters and reference links. No real patient data are used.

Only the new exercises extend virtual travel to accommodate 45° tilts, shorter perpendicular tube gaps and compound angles. Positive tilt points along the detector's up axis. For wrist images the elbow is toward detector bottom. The two West Point components use the simulator’s local axes. The room approximates specialised receptor supports, including a tabletop receptor plane for recumbent shoulder exercises. Region-specific rotations pivot the upper arm, forearm or hand, with simplified soft tissue and fixed joint spacing. Hand contact, supports, breathing and pain are verbal or checklist items. The AC comparison uses an illustrative offset without load, diagnostic thresholds or actual tissue mechanics. The specialist models require clinician verification of centring, anatomy, angles and expected overlap. Scores reflect agreement with simulator targets only.

## First regional batch

**Exams** filters by body region, name and digit. The original five exercises remain available. 27 new simulated adult right-side tabletop exercises use seated positioning.

| Region | New views |
| --- | --- |
| Fingers | PA, oblique and lateral for each digit from index to little finger |
| Thumb | AP, oblique and lateral |
| Hand | PA, PA oblique, lateral in extension and fan lateral |
| Wrist | PA oblique and lateral |
| Forearm | AP and lateral |
| Elbow | AP, lateral, medial oblique and lateral oblique |

Each record links to its positioning article under Reference. Use Clark’s 14th edition chapter 2 to verify the clinical details when available. Nine added views use Kalondo’s Appendix J film-screen chart for the hand, lateral wrist, forearm and elbow. Both lateral hand exercises share its generic lateral value. The other 18 use simulator-only exposure values. The AP elbow exercise uses the chart’s 100 cm distance and exposure instead of the linked article’s 48-inch technique. No technique has been validated for local equipment.

The control for part rotation uses signed simulator angles around the model axis. The synthetic setup and grading bands are provisional. Digit models isolate the selected ray, so neighbouring finger clearance is discussed but cannot be assessed. Thumb and finger models simplify joint spacing. Hand fanning, elbow flexion and tissue contours are preset approximations. Review anatomical relationships, projection directions and criteria with a radiographer before teaching. Non-routine and trauma cases are excluded from this batch.

## Learn and review

Choose **Learn** in the header. Starting an activity replaces the current setup.

- Guided offers six steps with text prompts, landmark labels, a pause and a Why button. Switch between Exam and Equipment as needed.
- Practice hides coaching. Expose for a scored image, inspect the errors and compare against the reference. Replay redraws the submitted exposure, without a recording of earlier control movements.
- OSCE selects a random starter case. Select 1, 3, 5 or 10 minutes, submit early or wait for automatic marking. Print result includes the full rubric for your submission. Keep the tab open. Refreshing abandons the station. This is an informal rehearsal.
- Image critique asks for the error and its correction. Anatomy quiz links patient model landmarks to a simulated radiograph.
- Scenario pairs patient communication with view selection. Only the knee has two approved views for sequencing. The sequence is a practice prompt, subject to local review.
- Flashcards use self-rating. Missed cards return after ten minutes. Recalled cards return after 1, 3, 7, 14 and then 30 days.

**Learn → Progress** shows the latest positioning score per view, streak, practice levels and individual feedback. The mean includes scored exposures only. Regional levels are provisional learning indicators. Export CSV before clearing browser data. The latest 1,000 activities and flashcard schedule use local storage, shared by anyone using that browser profile on the same origin.

### Optional Supabase history sync

The private review build runs locally in the browser with no backend configured. To enable manual sync on your own deployment, run progress.sql once in a Supabase project, create learner accounts in Supabase Auth with email and password, and supply VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY at build time. Use only the public publishable key. Never include an administrator key. Rebuild and allow HTTPS connections to that project. Test row isolation with separate test accounts and separate browser profiles before rollout.

Use **Progress → Sync learning log** on a personal device. This uploads the local log and fetches up to 1,000 most recent activities under row-level security. Each sync requires authentication. The app requests sign-out afterwards. It retains no tokens in storage. The flashcard schedule and settings stay local. Never mix learner profiles on one browser. Deleting local data does not erase server records. The local instructor portal uses assignment and report files.

## Run locally

Use Node.js 22.12+ or 24 LTS and npm. The development build was tested with Node 24.22.3. Extract the project and open a terminal in the folder containing package.json.

```sh
npm ci
npm run dev
```

Open http://localhost:3000 in a WebGL 2 browser with hardware acceleration enabled. For the production bundle, stop the development server, then run the following commands.

```sh
npm run build
npm run preview
```

Vite preview serves the build locally for testing. For deployment, serve the contents of dist from a static HTTPS host at its root. Use npm run build:review only when you intend to include a downloadable copy of the source files in Help & about. The normal build omits the archive.

## Run an examination

1. Select **Exams** in the top bar. Filter by region or search by projection, digit or alias. Use the same menu to return to the free room. Starting another examination or resetting clears the current attempt.
2. Open **Reference** for the posture, indication, beam direction, landmark, detector, breathing instructions, review criteria, limitations and sources. These are routine adult exercises. Extremity views use the right side. Each exercise requests an R marker for consistency.
3. Under **Position**, choose the posture plan. Supported plans change the room model between standing, seated and recumbent positions; prone and side-lying roll the recumbent model. Select **Skin**, **Skeleton** or **Organs** to inspect the chosen region. Optional surface landmark pins identify approximate teaching locations for the sternal notch, xiphoid, iliac crests, ASIS, patellae, malleoli and olecrana. Adjust surface opacity to see regional anatomy through the body. The exposed image changes with an incorrect posture plan as well as with centring, rotation, beam angle and collimation.
4. Under **Prepare**, record the six checks, choose the breathing instruction and, if desired, simulate movement. The checklist is a rehearsal. Only the simulated exposure can proceed with incomplete checks.
5. Under **Equipment**, review tube geometry, shutters and receptor. In **Detector**, choose R, then move the marker onto a free margin using the map or sliders. Return to **Exam** and open **Exposure** to set kVp and mAs, exposure time, focal spot and the optional AEC model.
6. Select **Expose**. The image is calculated in a worker from the current geometry. Switch **View** between the captured attempt, a reference and examples with rotation, field cut-off or motion. The examples have their own scores. Choose **Your exposure** to restore the captured result. Replay recalculates that snapshot. It does not store a video or history.
7. Drag to pan or use the zoom buttons. Adjust window width and level, invert, flip, toggle processing, or display projected landmark labels. For distance tap two points. For angle tap an endpoint, the vertex and the other endpoint. For a note, type text and tap the image. Distances are on the detector plane and include magnification. Annotations are temporary and reset when the view changes.
8. Review the individual marks and compare the result with the visual criteria. **Show reference overlay** superimposes the reference bones on the current setup. **Load reference setup** applies the exercise values while preserving the student's checklist. Use **Back to setup** for another attempt. This is simulation only. Clinical repeats require justification and supervision.

## Provisional sources and future chart updates

The selected textbook is [Martin et al., Clark’s Positioning in Radiography, 14th edition, CRC Press, 2026](https://doi.org/10.1201/9781003652113). The DOI records confirm chapter titles and page ranges. The full text and any exposure tables were unavailable. No values below are attributed to Clark’s. The following public teaching pages and academic chart provide provisional examples. They may reflect older technology. Clinical review against the book and current departmental policies is outstanding.

| Exercise | Provisional source | Textbook chapter for later verification |
| --- | --- | --- |
| PA chest, erect | [RadTechOnDuty, PA chest](https://www.radtechonduty.com/2011/12/pa-projection-chest.html) · the exercise selects values inside the published ranges | [Upper airways and chest, pp. 265–296](https://doi.org/10.1201/9781003652113-7) |
| AP knee, supine | [RadTechOnDuty, AP knee](https://www.radtechonduty.com/2012/09/ap-projection-knee.html) · 19–24 cm ASIS-to-tabletop example with a grid | [Lower limb, pp. 139–197](https://doi.org/10.1201/9781003652113-4) |
| Mediolateral knee, side-lying | [RadTechOnDuty, lateral knee](https://www.radtechonduty.com/2012/09/lateral-mediolateral-projection-knee.html) · routine example with a grid | [Lower limb, pp. 139–197](https://doi.org/10.1201/9781003652113-4) |
| AP lumbar spine, supine | [RadTechOnDuty, AP lumbar spine](https://www.radtechonduty.com/2014/09/ap-or-pa-projection-in-lumbar-spine-x.html) · larger receptor example | [Spine, pp. 225–264](https://doi.org/10.1201/9781003652113-6) |
| PA wrist, seated | [RadTechOnDuty, wrist positioning](https://www.radtechonduty.com/2011/12/pa-ap-projection-wrist.html) and [Kalondo, Effect of Exposure Charts on Reject Rate of Extremity Radiographs, 2010, Appendix J, p. 120](https://dspacecris-nc1.mandela.ac.za/bitstreams/6e3ee49a-c729-4342-9385-d26ea7363f89/download#page=135) · C2 film-screen example for a 2.5 cm wrist, without grid | [Upper limb, pp. 47–107](https://doi.org/10.1201/9781003652113-2) |

The cited sources are access points for checking facts. Their images and text are not packaged. Follow current local policy for screening and protection. The exercise does not encode a universal pregnancy timing or shielding rule.

To replace a technique, open that exam, then **Exposure → Edit chart**. Enter the adult kVp and mAs from the approved chart with its source or revision. This updates the selected example, scoring and relative detector response on that browser. Open Practice scoring tolerances in the editor to adjust the full and partial credit limits for that projection. Restore the provisional entry from the same panel. Device storage is local to each site origin. For a shared curriculum update, revise the JSON values and sources in src/data/positions and rebuild. The other stations retain their settings. Clearing browser storage removes overrides. Do not enter patient data.

## Projection and marking model

The room and the renderer use the same patient transforms, source, receptor axes and detector height. The wrist cassette sits on the tabletop. The table Bucky holds the knee and spine receptors. The wall stand is used for the upright chest. The image is a direct digital reconstruction through closed 3D surfaces. Perspective-correct triangle depths accumulate entry and exit distances through the synthetic patient model. Bone and surrounding material use different approximate attenuation weights. A cortical shell increases edge contrast. The film applies detector clipping, shutter boundaries, simulated marker attenuation, relative signal, motion, penumbra, heel shading, grid alignment loss, grain and unsharp masking. The illustrated PA chest is oriented as if facing the patient. No photographs are transformed or interpolated.

The AEC exercise checks chamber coverage, with exposure estimated from the chart, tube potential and distance. Time affects motion at fixed mAs. Relative signal uses an inverse-square distance term and a teaching power law for kVp. The DR demonstration index is scaled to 100 at the reference and DI is ten times the base-10 logarithm of the relative signal. These indices are uncalibrated. Tissue shapes, cardiac and lung outlines, joint motion, grid focus, scatter, noise and blur are approximations. Projected labels are illustrative. There is no patient-specific dosimetry, pathology simulation or quantitative assessment of clinical image quality.

Practice points total 100. The eleven categories cover communication, preparation and protection, posture and breathing, alignment, central ray, centring, collimation, receptor and grid, marker, exposure and image quality. The rubric checks setup parameters, a nine-point regional coverage model, marker bounds and signal estimates. It does not recognise anatomical structures in images. The posture plan and checklist reflect student choices. The notes in each JSON record distinguish the published examples from the simulator choices. Distances to the patient model anchors, field dimensions, detector technology, support geometry, fixed right-side task, timing, focal spot, grading weights and tolerance bands need instructor review. The tolerance pairs in each record specify maximum error for full and partial practice credit. Size-specific and paediatric adjustments remain unset.

## Try the equipment in the free room

1. Start at the **Table** and select **Tube view**. The amber field shows the light reaching visible surfaces. A mint outline shows the active area of the detector, including where it is hidden inside the table. The dot marks the central ray intercept.
2. In **Tube**, move the focal spot, change its angulation or rotate the tube transversely. Drag a slider or type a value in its box and press Enter. SID updates along the ray. Edit SID to change the perpendicular gap while keeping the current angles. **Centre ray on detector** moves the tube parallel to the image plane. If the tube reaches a travel limit, check the remaining offset.
3. In **Collimator**, adjust the width and height of the light field or rotate the shutters. Closing either dimension closes the field. The source settings specify the field on a plane perpendicular to the beam at 100 cm. **Fit field inside detector** enlarges or shrinks a rectangle of detector proportions until its projected corners fit. The option is unavailable for rays outside or at the very edge of the receptor.
4. In **Detector**, try a DR flat panel, CR plate or cassette. Select one of five sizes and portrait or landscape orientation. Move the tray along the table. Choose a stationary or moving linear grid and adjust its ratio. Select an L or R marker, then tap or drag on the map or adjust its coordinates. The coverage check tests all four corners of the marker. The free room remains unscored.
5. Switch to **Wall Bucky**. Move the wall detector vertically or vary the distance from the source to the wall plane. Each station remembers its equipment until you reset the room or refresh. The Room panel also switches the station when you move between supine and upright postures.
6. Choose **Details** to view the ray vector, detector normal and angles. Adjust the distance of an abstract reference object from the image plane and its focal spot size. At 120 cm SID and 20 cm OID, the source-to-object distance is 100 cm and the magnification factor is 1.2. A 1 mm focal spot gives 0.2 mm geometric unsharpness. These values are a geometry example only.

On narrow screens, tap a section tab to bring its controls into view. Tap the compact readings above the sliders to return to the alignment map. On short landscape screens, open the controls using the sliders icon.

## Read the geometry

- The engine uses centimetres, degrees and a right-handed world with Y up. Three.js renders in metres. Map right and up are room +Z and +X at the table, and +X and +Y at the wall. Marker coordinates refer to the centre of the active rectangle. They do not label patient anatomy.
- Positive angulation is towards the head. Reversing the supine patient reverses the displayed cranial and caudal signs. The debug overlay reports mechanical tilt relative to the map, transverse swing, and collimator roll around the central ray. Incidence is measured from perpendicular.
- SID is the distance along the central ray to the image plane, extended beyond the active receptor if the ray misses. Offset is the distance in that plane from the intercept to the detector centre. A centred ray alone says nothing about anatomical centring.
- The engine intersects four boundary rays with the plane to calculate the field footprint. The live width and height are its full spans along the detector axes, before clipping. For oblique beams, the footprint can be a trapezoid. The map crops its drawing to the window.
- The reference object is a point on the central ray. OID is measured along that ray, independently of the patient mesh. SOD = SID − OID. Magnification = SID / SOD. Penumbra in mm = focal spot in mm × OID / SOD. The physics module includes a parallel-ray cosine example and projects individual 3D points for perspective calculations.
- The optional grid has ideal focused strips parallel to map up. Across the strips, the worst edge mismatch in channel widths is the grid ratio times the larger absolute value of (source offset − edge coordinate) / perpendicular gap + edge coordinate / focus over the two side edges. This checks the focal spot position and distance. Transverse rotation prompts a separate alignment check because central ray direction alone cannot determine grid cut-off. Moving and stationary grids share the same ideal alignment model. There is no simulation of grid motion or X-ray attenuation.
- The in-scene panel on the ceiling tube shows live SID and shutter values. Other equipment displays are decorative. The light projector and tube camera aid visual alignment. They do not model collision interlocks, tissue penetration, dose or clinical performance.

## Explore the room

1. Drag to orbit, right-drag to pan, and scroll to zoom. Touch users can drag, use a two-finger pan or pinch. The toolbar also provides zoom, framing and camera reset.
2. Select a floating equipment label or use Room guide to inspect the tube, table, wall Bucky, mobile unit, control booth, apron rack or accessory trolley. Use the arrows to move through the guide.
3. Switch between Standing, Seated and Supine. Set rotation for upright models or reverse head and feet on the table. The eye icon hides the patient. The frame icon centres the view on the patient.
4. Try the camera presets. Near walls and obstructing objects are hidden for some angles. The overhead view cuts away the tube and rails to reveal the table. Operator uses a fixed viewpoint behind the console. Front, back, left and right refer to room axes.
5. Toggle the floor grid, walls and labels. The grid gives a visual orientation reference. Low graphics reduces mesh detail and resolution and disables dynamic shadows. The settings panel also offers a light theme, larger text and reduced camera motion.

| Keys | Action |
| --- | --- |
| E | Switch between Equipment and Room |
| T | Toggle the tube’s eye view |
| D | Toggle geometry details |
| 0 | Return to the initial camera |
| 1 through 5 | Front, back, left, right, top |
| 6 and 7 | Tube side and operator |
| Arrow keys | Orbit the view or adjust a focused slider |
| O and P | Select orbit or pan |
| + and − | Zoom in and out |
| L and G | Toggle labels and grid |
| F | Expand or restore the viewport |
| R | Reset the room |
| ? and Esc | Show shortcuts and close overlays |

## Verification

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser suite serves dist on 127.0.0.1 port 4117. After npm run build:review, set REVIEW_BUILD=1 when running the browser tests to also verify the project download. To use an installed Chromium build, set CHROMIUM_PATH to its executable path. The automated checks use software WebGL. They test layout and interactions, without certifying device-specific frame rates. Run the app on representative lab laptops and tablets to assess the 60/30 fps goals.

The additional tests load the included patient model assets and check all 184 reference scores, marker and shutter coverage, distance and angle measurements, motion, rotation, projection changes and replacement charts. Browser tests exercise the exam workflow, image review tools, phone layout, local chart storage and return to free room. The unit tests load both levels of the actual glTF meshes. They check table fit in both orientations, floor contact, camera targets, settings and posture transitions. The geometry tests also exercise compound angles, detector edges, shutter fitting, marker coverage, grid alignment, extreme travel, point projection and distance calculations. The browser tests check rendered state restoration, camera presets, preferences, the guide, shortcuts, small-screen layouts, station changes, controls, warnings and geometry readouts.

## Project map

| Path | Contents |
| --- | --- |
| src/components | Scene controls, SVG illustrations, room guide, dialogs and viewport |
| src/scenes | Procedural Three.js room, patient placement, camera rig and projected labels |
| src/store | Zustand session state, saved preferences and camera events |
| src/data/room.ts | Equipment identifiers, educational text and camera targets |
| src/data/teaching-unit.json | Generic travel limits, starting geometry, grid focus, ratios and detector inventory |
| src/utils/physics | Ray and plane calculations, grid model, coverage tests and unit tests |
| src/scenes/EquipmentRig.tsx | Dynamic tube assembly, field shader, detector and tube camera |
| src/assets/models | Clothed synthetic full-body source poses at two resolutions, shaped for the selected Boy/Girl profile |
| tools | Optional mesh generation, optimisation and review archive scripts |
| tests | Playwright browser checks |
| src/data/positions, src/data/exams.ts | 184 structured records, chart selection and exercise setup |
| src/utils/scoring | Practice rubric and end-to-end patient model calculation tests |
| src/utils/imaging | Mesh decoding, articulation transforms, worker and projection engine |
| src/assets/radiographs, public/examples | Synthetic mesh data and thumbnails generated from the same mathematical projections |

The camera and equipment coordinates are illustrative scene geometry. The rotation slider sets the model's yaw in this room. A zero reading is its starting direction. Free-room controls are independent of examination scoring.

## Modelling and credits

The patient uses modified portions of the CC0 1.0 [MakeHuman hm08 base mesh](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj). Copyright at the time of dedication was held by Data Collection AB, Joel Palmius and Jonas Hauquier. The source file includes its CC0 notice. PosiRad adds synthetic clothing, hair, eyes, pose changes and accessories. The Boy/Girl silhouette differences are simplified profile adjustments; they do not encode age-specific anatomy. Existing skin, skeleton and organ geometry remains regional to the selected exercise. Surface landmark pins are approximate. Clinically reviewed full-body skeleton and organ models, age-specific anatomy and a weighted full-body joint rig are still needed for anatomical completeness.

Prebuilt meshes ship with the project. Rebuilding them is optional and requires Python 3 with NumPy. Download the linked base.obj into a separate working directory, then run the following commands from the project root.

```sh
python3 tools/patient.py /path/to/base.obj
npm run models
```

The generator checks the source SHA-256 digest. The optimisation step uses gltfpack and EXT_meshopt_compression. The room meshes, materials, display graphics and wall finishes are generated in code. Inter and IBM Plex Mono are distributed through Fontsource under the SIL Open Font License. The interface uses Lucide icons.

### Anatomical data

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. See the [archive terms](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html), [CC BY 4.0 licence](https://creativecommons.org/licenses/by/4.0/) and [data download](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html). PART-OF 4.0 meshes were selected, centred, oriented, welded, smoothed and quantised for the knee, wrist, chest and lumbar region. The derived assets and preview projections include synthetic soft tissue and organ outlines. Keep this attribution with redistributions. No patient CT or clinical reference radiographs are included.

The binary models ship ready to use. To regenerate them, use Python 3 with NumPy and SciPy and download partof_BP3D_4.0_obj_99.zip from the archive. The source archive used for this build has SHA-256 1fba9424c85fafa28ccebf939fd4a6b36cce216f51ae5936f790b0419cccee11.

```sh
python3 tools/patient models.py /path/to/partof_BP3D_4.0_obj_99.zip
python3 tools/digits.py
python3 tools/knees.py
npm test
npm run build
```

### Possible CT resource for later validation

- [TCIA Lung patient model, version 2](https://www.cancerimagingarchive.net/collection/lung-patient model/) by B. Zhao (2015) supplies physical thorax patient model CT data under CC BY 3.0. DOI [10.7937/K9/TCIA.2015.08A1IXOO](https://doi.org/10.7937/K9/TCIA.2015.08A1IXOO). The patient model includes simulated lesions. It could support projection experiments but cannot serve as a normal reference radiograph. No CT data are bundled.

## Review checkpoint

No additional files are required for the Stage 5H practice build. For clinical validation, supply only approved non-identifying protocol and exposure data. Review the positioning variants, patient and equipment selection, landmarks, scoring tolerances and image appearance. Cross-check the cited textbook chapters when available. Stage 5 continues with further regions, including separate paediatric hips. Specialist, trauma and paediatric protocols await clinical validation.
