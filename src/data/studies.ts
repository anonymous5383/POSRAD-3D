type Study = { title: string; setup: string; review: string; related?: string }
type Group = { title: string; context: string; source: string; sourceLabel: string; studies: Study[] }
const head = 'https://doi.org/10.1201/9781003652113-9'
const study = (title: string, setup: string, review: string, related?: string): Study => ({
  title,
  setup,
  review,
  related,
})

export const studyGroups: Group[] = [
  {
    title: 'Facial bones, nose and orbits',
    context:
      'Compare projection geometry on the adult head model. Clinical orbital foreign-body assessment follows the local safety pathway.',
    source: head,
    sourceLabel: 'Clark’s · Skull and facial bones',
    studies: [
      study(
        'Waters facial bones',
        'Orient the head for a parietoacanthial projection.',
        'Compare petrous ridge overlap with the maxillary and orbital floor regions.',
        'sinus-waters',
      ),
      study(
        'Reverse Waters',
        'Compare the AP relationship for a supported setup with the PA Waters relationship.',
        'Explain how reversing source and detector changes magnification and superimposition.',
        'sinus-waters',
      ),
      study(
        'Caldwell facial bones',
        'Use the frontal axial relationship as the comparison.',
        'Locate the orbital margins and note petrous ridge position.',
        'skull-caldwell',
      ),
      study(
        'Lateral facial bones',
        'Set the head in a true lateral relationship.',
        'Inspect superimposition of the orbital roofs and facial margins.',
        'skull-lateral',
      ),
      study(
        'Nasal bones',
        'Compare bilateral lateral profiles and restrict the intended field to the nose.',
        'Identify the nasal bridge and assess facial rotation.',
        'skull-lateral',
      ),
      study(
        'Caldwell orbits',
        'Centre the comparison on both orbits.',
        'Compare orbital symmetry and overlap at the lower rims.',
        'skull-caldwell',
      ),
      study(
        'Rhese orbit and optic foramen',
        'Use a parieto-orbital oblique relationship. Review the prescribed positioning baseline with an instructor.',
        'Locate the optic canal in the projected orbital outline. A dedicated optic canal model is required for assessment.',
        'skull-caldwell',
      ),
      study(
        'Orbital foreign-body pathway',
        'Confirm the local protocol and the history with the responsible clinician before any imaging or MRI safety decision.',
        'Work through referral, side and projection verification. The model contains no foreign body.',
        'skull-caldwell',
      ),
    ],
  },
  {
    title: 'Zygomatic arches, mandible and skull base',
    context:
      'Use the provided skull comparisons to identify landmarks before practising dedicated projections under supervision.',
    source: head,
    sourceLabel: 'Clark’s · Skull and facial bones',
    studies: [
      study(
        'SMV zygomatic arches',
        'Compare both arches in the submentovertex relationship.',
        'Inspect whether each arch is separated from the rest of the skull.',
        'skull-smv',
      ),
      study(
        'Tangential zygomatic arch',
        'Compare the affected arch along its tangential profile.',
        'Describe what rotation and tilt change in arch overlap.',
        'skull-smv',
      ),
      study(
        'PA mandible',
        'Review the posterior-to-anterior relationship with the head centred.',
        'Identify the rami and body. Compare left and right symmetry.',
        'skull-pa',
      ),
      study(
        'Axiolateral oblique mandible',
        'Choose the side and segment before setting the oblique relationship.',
        'Distinguish the intended body, ramus or symphysis from the opposite side.',
        'skull-lateral',
      ),
      study(
        'Towne mandible',
        'Review the AP axial relationship as a starting comparison for the condylar region.',
        'Trace the two condylar areas and check symmetry. Verify dedicated mandible centring locally.',
        'skull-towne',
      ),
      study(
        'Panorex-type setup',
        'Discuss a rotating source and detector and the need to place the dental arch in the focal trough.',
        'Explain how anterior or posterior placement changes apparent tooth width. Uses a workflow card instead of a panoramic reconstruction.',
      ),
      study(
        'Law mastoid',
        'Compare a lateral oblique relationship and identify the side of interest.',
        'Locate the external auditory meatus before discussing mastoid overlap.',
        'skull-lateral',
      ),
      study(
        'Stenvers petrous temporal bone',
        'Review a posterior-to-anterior oblique relationship.',
        'Identify the petrous ridge and discuss how obliquity changes its projected length.',
        'skull-caldwell',
      ),
      study(
        'Mayer mastoid',
        'Compare an axiolateral relationship aimed at the temporal bone.',
        'Discuss overlap of the mastoid and mandibular regions.',
        'skull-lateral',
      ),
      study(
        'Schüller mastoid',
        'Compare a lateral axial relationship with the selected side against the receptor.',
        'Review how axial tilt separates temporal bone structures.',
        'skull-lateral',
      ),
      study(
        'Sella turcica',
        'Use the lateral skull as a landmark comparison.',
        'Identify the sphenoid and discuss the pituitary fossa profile. Fine sellar anatomy is outside this model.',
        'skull-lateral',
      ),
    ],
  },
  {
    title: 'Abdomen, cardiac and neonatal',
    context:
      'These workflow comparisons cover the request and imaging geometry. The adult models provide positioning context for the linked examples.',
    source: 'https://www.radtechonduty.com/2011/12/acute-abdominal-series-acute-abdomen.html',
    sourceLabel: 'Acute abdominal series positioning',
    studies: [
      study(
        'Acute abdomen series',
        'Verify the referral and whether upright positioning is safe. Compare the supine abdominal field with an erect or decubitus horizontal-beam field and the indicated chest projection.',
        'Identify which field includes the diaphragm and which includes the lower abdomen.',
        'abdomen-supine',
      ),
      study(
        'Cardiac series',
        'Compare the erect PA and left lateral chest. Review any additional oblique projection requested by the instructor.',
        'Explain the effect of receptor distance and projection on the cardiac silhouette.',
        'adult-chest-lateral',
      ),
      study(
        'Neonatal chest',
        'Review identification, temperature support, device handling and field selection with a neonatal instructor.',
        'Discuss how rotation and field inclusion would be checked on an age-appropriate image. The adult comparison only illustrates beam orientation.',
        'adult-chest-mobile',
      ),
      study(
        'Neonatal abdomen',
        'Review bedside receptor placement, team coordination and the requested anatomical coverage.',
        'Distinguish abdomen coverage from a combined chest and abdomen request. Confirm the neonatal exposure chart locally.',
        'abdomen-supine',
      ),
    ],
  },
  {
    title: 'Contrast and fluoroscopy',
    context:
      'Preparation, contrast selection, administration and timing depend on the examination and local protocol. Use the steps to rehearse verification and communication.',
    source: 'https://www.radiologyinfo.org/en/info/safety-contrast',
    sourceLabel: 'RadiologyInfo · Contrast materials',
    studies: [
      study(
        'Barium swallow',
        'Verify the swallowing indication and aspiration precautions. Review the choice of oral contrast with the team.',
        'Follow the bolus through the pharynx and oesophagus in the prescribed projections.',
      ),
      study(
        'Barium meal',
        'Confirm fasting instructions and the requested upper gastrointestinal study.',
        'Sequence images of the stomach and duodenum as directed by the fluoroscopy team.',
      ),
      study(
        'Small bowel follow-through',
        'Confirm oral contrast, baseline coverage and how elapsed time will be documented.',
        'Compare sequential abdominal fields as contrast progresses to the terminal ileum.',
      ),
      study(
        'Barium enema',
        'Review bowel preparation, consent and the possibility of contraindications before contrast selection.',
        'Discuss patient turning and how each view demonstrates a different portion of the colon.',
      ),
      study(
        'IVU',
        'Verify the order, renal and contrast checks, and the local image timing schedule.',
        'Identify the baseline, renal and delayed phases. Record elapsed time and verify the next acquisition.',
      ),
      study(
        'Hysterosalpingogram',
        'Confirm cycle and pregnancy screening, consent, and sterile preparation with the clinical team.',
        'Review the sequence demonstrating the uterine cavity, tubes and contrast passage as directed.',
      ),
      study(
        'Cystogram',
        'Review catheter handling and contrast documentation with authorised staff.',
        'Discuss filling and post-drainage imaging as prescribed by the protocol.',
      ),
      study(
        'Retrograde urethrogram',
        'Confirm indication and side orientation with the supervising clinician. Review sterile setup and the oblique relationship.',
        'Explain why the urethra must be separated from superimposed pelvic structures.',
      ),
      study(
        'Arthrogram',
        'Verify joint, side, consent and sterile setup before clinician-managed administration.',
        'Rehearse baseline imaging, confirmation and the requested follow-up acquisition.',
      ),
      study(
        'Myelogram',
        'Verify consent and the neuraxial contrast protocol with the supervising team.',
        'Review the workflow from baseline and clinician-led access through supervised imaging and aftercare.',
      ),
      study(
        'T-tube cholangiogram',
        'Confirm tube identity, order and sterile handling with the procedure team.',
        'Review how images document biliary anatomy and contrast passage.',
      ),
      study(
        'Sialogram',
        'Verify the gland and side, clinical suitability, and local contrast protocol.',
        'Discuss how baseline and post-contrast views separate the ductal region from overlying bones.',
      ),
    ],
  },
  {
    title: 'Mammography',
    context:
      'Compare coverage and detector relationships. Compression, exposure and assessment require a dedicated mammography system and instructor review.',
    source: 'https://www.radiologyinfo.org/en/info/mammo',
    sourceLabel: 'RadiologyInfo · Mammography',
    studies: [
      study(
        'CC',
        'Review the craniocaudal detector relationship and breast support.',
        'Discuss medial and lateral coverage and posterior tissue inclusion.',
      ),
      study(
        'MLO',
        'Discuss aligning the receptor with the pectoral muscle and including the inframammary fold.',
        'Explain how detector angle and positioning affect posterior coverage.',
      ),
      study(
        'Extended CC',
        'Review how the selected extension brings more medial or lateral tissue into the field.',
        'Compare the planned extension with the routine CC coverage.',
      ),
      study(
        'ML',
        'Identify the medial-to-lateral ray direction.',
        'Compare the localisation relationship with LM and check which side is nearer the detector.',
      ),
      study(
        'LM',
        'Identify the lateral-to-medial ray direction.',
        'Explain how the receptor side changes magnification relative to ML.',
      ),
      study(
        'Cleopatra',
        'Discuss the exaggerated lateral tissue coverage requested by the instructor.',
        'Compare the axillary-tail coverage objective with routine CC and MLO.',
      ),
      study(
        'Eklund implant displacement',
        'Confirm history and the implant protocol with a trained mammographer.',
        'Compare the goal of implant displacement with standard implant views. This exercise uses a discussion card.',
      ),
      study(
        'Magnification',
        'Review the relationship between object–detector distance, magnification and unsharpness.',
        'Explain why a dedicated magnification configuration and exposure protocol are required.',
      ),
    ],
  },
  {
    title: 'Paediatric positioning and trauma',
    context:
      'Practise team communication and equipment placement. The exercises omit restraint application and patient handling instructions.',
    source: 'https://www.imagegently.org/',
    sourceLabel: 'Image Gently Alliance',
    studies: [
      study(
        'Pigg-O-Stat concept',
        'Review device suitability, caregiver communication and locally authorised positioning support.',
        'Explain how stable positioning can help reduce motion and repeats.',
      ),
      study(
        'Papoose board',
        'Discuss local policy, trained supervision and authorised use before selecting any support.',
        'Identify what must be monitored and documented by the clinical team.',
      ),
      study(
        'Sheet wrap',
        'Review age-appropriate supportive positioning with trained staff.',
        'Discuss breathing, comfort and observation during imaging.',
      ),
      study(
        'Non-accidental injury skeletal survey',
        'Verify the referral pathway and specialist safeguarding protocol.',
        'Compare a documented series of region-specific views with the required checklist. Do not infer findings from the teaching models.',
      ),
      study(
        'Cross-table lateral C-spine',
        'Plan detector and horizontal beam access while the team maintains spinal precautions.',
        'Discuss cervical coverage and the clinical escalation pathway if the view is inadequate.',
        'neck-lateral',
      ),
      study(
        'Trauma AP chest',
        'Plan AP receptor placement with the trauma team and maintain existing support.',
        'Compare the projected mediastinum and device visibility with the erect PA view.',
        'adult-chest-supine',
      ),
      study(
        'Trauma AP pelvis',
        'Discuss detector access and required field coverage while maintaining trauma precautions.',
        'Compare the target landmarks with the linked standard pelvis model. Trauma positioning requires a separate protocol.',
        'pelvis-ap',
      ),
      study(
        'Cross-table and horizontal beam',
        'Compare how an upright receptor can be placed next to a recumbent patient.',
        'Identify the beam direction relative to gravity and the detector. Review what the linked model does and does not represent.',
        'abdomen-cross-table',
      ),
    ],
  },
]
