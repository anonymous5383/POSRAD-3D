# Posable patient module

The patient rig is created by `createPatientRig()` in `patientRig.ts`. Its mesh is a replaceable, primitive teaching surface; the hierarchy and pose logic are separate. `PatientPoseController` owns the pose and clamps edits using `src/data/patient-rig-config.ts`. `usePatientPose` exposes those operations to React UI.

## Add a joint

1. Add a joint definition in `patientJointConfig` with a unique key, anatomical label, region, parent key, pivot position in metres, and a `motions` object. The parent must appear earlier in the object so it is constructed first.
2. Add the joint key to `PatientJointId` by deriving it from the config (the type updates automatically).
3. Add its surface segment to `bodyParts` in `patientRig.ts`, if the joint needs visible geometry. The geometry should be centered around the local pivot.
4. Add bilateral pairs to `sidePairs` when it has a counterpart, so mirror editing and copy-side controls include it.
5. Add a test for hierarchy, movement limits, and any custom geometry behavior.

## Add a movement

Add a movement entry to the joint's `motions` map with its anatomical label, axis (`x`, `y`, or `z`), signed minimum and maximum in degrees, and optional `sign` / `sideSign`. `testRange` defines the expanded range available when limits are disabled. The panel automatically creates the slider and calls `setJointAngle(joint, movement, degrees)`; `getPose()` returns a JSON-safe snapshot. Add or adjust a preset in `patientPosePresets` when the movement is useful as a starting position.

The range values are editable adult teaching defaults. They should be reviewed against local clinical guidance before use as clinical limits. The current primitive surface is not a validated anatomical model.
