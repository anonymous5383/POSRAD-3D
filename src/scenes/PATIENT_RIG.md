# PosiRad patient

The simulator renders one whole-body GLB at a time. The Pose panel, exam workflow and Explore controls share the patient selected in the room store. A profile change rebinds the current pose to the incoming model. The controller can hold a pose before loading finishes without drawing any substitute patient.

## Assets

The application uses the named Meshopt copies in `public/models` and reads `skeleton_parts_list.csv` at runtime. See `MODELS_README.txt` for attribution and omissions. The bundled `skeleton_light.glb` is a reference for the landmarks, never an additional visible skeleton. To recreate both copies, run `npm run models -- /path/to/originals` with the two original GLBs outside the public directory. Keep named nodes and extras. The part bindings require them.

## Movement and positioning

- `anatomyFit.ts` converts the source frame into metres, Y up and +Z anterior. It maps bone names to joint IDs and assigns organ motion by region. The original display labels remain intact.
- `skinBinding.ts` weights the supplied skin vertices to the joint hierarchy. `patientClothing.ts` adds a weighted lap covering. The chest node drives breathing.
- `patient-rig-config.ts` defines joint limits and presets. `patientPoseController.ts` applies edits, symmetry and profile-specific alignment. The spine uses regions and the digits use linked phalanges.
- `patientSupport.ts` measures the posed skin even when hidden. It places the patient against the detector cover or table with the requested gap, or adjusts the stool for seated positions. Deliberate exam offsets are preserved.

## Verification and limits

Run `npm test -- src/scenes/anatomyRig.test.ts` for checks on both supplied bodies. In the simulator check the Pose tab, change profile mid-pose, turn the patient, test breathing and inspect the skeleton at zero skin opacity. Check seated posture, couch reversal and both sides. Joint centres, skin weights, breathing, garment fit and contact are teaching approximations. Extreme combined edits can stretch skin or cause intersections. The scaled practice profiles use adult geometry. Standard regional films remain separate teaching data. The optional posed projection uses the current surface, skeleton and selected thoracic organs.
