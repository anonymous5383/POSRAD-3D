ANATOMY MODELS

assets/models/  what your app needs
extras/         high detail skeleton, STL files, viewer and preview pictures

FILES
skeleton_light.glb        About 258,000 triangles. Use for apps, games, web and slides.
extras/skeleton_high_detail.glb  About 2.3 million triangles. Use for close-up renders.
extras/stl/               One STL per part, in millimetres, Z up, not simplified here. For 3D printing or CAD.
skeleton_parts_list.csv   Every part with its FMA ID and the joint that moves it.

OPENING IT
Blender: File > Import > glTF 2.0. You can export FBX or OBJ from there.
Godot and Unreal 5: import the GLB.
Unity: add the glTFast package first.
PowerPoint: Insert > 3D Models (use the light file).

SCALE AND DIRECTION (GLB)
Metres, Y up, facing +Z, the skeleton's left is +X, feet on the floor, about 1.64 m tall.

POSING
Rotate the nodes whose names start with joint_. Everything below a joint moves with it.
For pronation and supination, rotate joint_L_forearm_rotation or joint_R_forearm_rotation
about the axis from the radial head to the ulnar head:
  left  (0.032, -0.981, 0.192)
  right (-0.033, -0.981, 0.192)
There are no joint limits, and there is no skinning or armature.

WHAT IT DOES NOT HAVE
The coccyx and the six ear ossicles are not included. The sternum is in three parts, so the
201 bone objects cover 199 of the usual 206 adult bones. Teeth, discs and costal cartilages
are separate objects.
The meshes are outer surfaces only. There is no cortex, trabeculae or marrow, so they cannot
produce a realistic radiograph on their own.
It is one adult male reference body. Joint centres were estimated from bone shape by script
and have not been checked clinically.

CREDIT (keep this with anything you publish)
BodyParts3D, (c) The Database Center for Life Science licensed under CC Attribution 4.0 International.
Changes made: assembled, renamed, converted to GLB, joint hierarchy added, light version simplified.
Licence: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html
Meshes are BodyParts3D release 3.0, taken from
https://github.com/Kevin-Mattheus-Moerman/BodyParts3D
That copy still shows the older CC BY-SA 2.1 Japan notice. The official page (updated
27 February 2025) gives CC BY 4.0. Check it before any commercial release.

WHOLE BODY FILES (male_body.glb, female_body.glb)
Each has three groups, Skin, Skeleton and Organs. Hide or show a group to switch views.
They are not rigged. Use the skeleton_*.glb files if you need joints.
Male: BodyParts3D 3.0, meshes reduced for file size.
Female: Human Reference Atlas 3D Reference Organ Set v1.5 and its pelvis model (Kristen Browne and
Heidi Schlehlein, HuBMAP, CC BY 4.0), via https://github.com/ashemag/human-atlas and
https://github.com/hubmapconsortium/ccf-releases.
Female bones named "(adapted from male)" are male bones scaled and moved to fit. Do not use them
to study female anatomy or to take measurements.
Organs not included: female has no stomach or adrenal glands; male has no thyroid or adrenal glands.
