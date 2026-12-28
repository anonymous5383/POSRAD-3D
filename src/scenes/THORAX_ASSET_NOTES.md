# Thorax asset review

The current reversible fallback uses the BodyParts3D OBJ archive for the sternum
and 24 ribs. Source: <https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html>.
The archive is licensed under Creative Commons Attribution-ShareAlike 2.1 Japan.

This asset set is suitable for the bone portion and is already parented to the
thoracic joint. It does **not** include verified costal-cartilage geometry. The
project therefore does not claim a complete anatomically validated rib cage until
cartilage is supplied as a mesh or constructed against explicit anatomical
landmarks and reviewed visually.

## NIH 3D candidate review (3DPX-016836)

The NIH 3D entry titled **“Rib Cage_Human Skeleton”** was checked directly at
<https://3d.nih.gov/entries/3DPX-016836>. Its embedded metadata identifies the
source as `3DPX`, creator/software as **My Segmenter**, taxonomy as
`Homo-sapiens`, and license as **CC-BY** (the page links to
<https://creativecommons.org/licenses/by/4.0/>). The downloadable output list
contains individual rib/sternum meshes and explicitly includes a file named
`floating_rib-10_1`; it does not contain a file or metadata entry identifying
costal cartilage. Therefore it is a useful, permissively licensed bone
reference, but not verified as a complete rib cage with ribs 8–10 cartilage.

For this revision the simulator keeps the BodyParts3D bones as the reversible
fallback and adds clearly labelled experimental cartilage tubes for ribs 1–7
and an approximate 8–10 costal-margin continuation. Ribs 11–12 remain
bone-only, consistent with floating ribs having no sternal cartilage. The
constructed tubes are aligned to the imported rib boxes and sternum, but their
fit and anatomical proportions remain unverified until a clinician/anatomist
reviews the model. No NIH mesh was copied into the build.
