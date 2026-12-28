import * as T from "three";
import { createPortal, useLoader } from "@react-three/fiber";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { useMemo } from "react";
import { patientPoseController, usePatientPose } from "../store/patientPose";

const ids = [
  "FJ3290",
  "FJ3178",
  "FJ3153",
  "FJ3334",
  "FJ3336",
  "FJ3338",
  "FJ3340",
  "FJ3342",
  "FJ3344",
  "FJ3346",
  "FJ3347",
  "FJ3348",
  "FJ3330",
  "FJ3331",
  "FJ3332",
  "FJ3228",
  "FJ3229",
  "FJ3230",
  "FJ3231",
  "FJ3232",
  "FJ3233",
  "FJ3234",
  "FJ3235",
  "FJ3236",
  "FJ3225",
  "FJ3226",
  "FJ3227",
];
const names = [
  "Manubrium",
  "Sternum body",
  "Xiphoid process",
  ...Array.from({ length: 12 }, (_, i) => `Right rib ${i + 1}`),
  ...Array.from({ length: 12 }, (_, i) => `Left rib ${i + 1}`),
];

export function ThoraxBones() {
  const visible = usePatientPose((s) => s.appearance.inside);
  const objects = useLoader(
    OBJLoader,
    ids.map((id) => `/anatomy/bodyparts3d/thorax/${id}.obj`),
  );
  const group = useMemo(() => {
    const root = new T.Group();
    const material = new T.MeshStandardMaterial({
      color: "#d9dfdf",
      roughness: 0.72,
    });
    objects.forEach((source, i) => {
      const bone = source.clone(true);
      bone.name = names[i];
      // Bring each rib's medial end into contact with the sternum. The
      // imported rib set has a small anterior gap, so nudge each rib inward
      // toward the midline while leaving the sternum and posterior heads in
      // their established thoracic alignment.
      if (i >= 3) {
        const ribCenter = new T.Box3().setFromObject(bone).getCenter(new T.Vector3());
        bone.position.x += ribCenter.x >= 0 ? -12 : 12;
      }
      bone.traverse((node) => {
        if (node instanceof T.Mesh) {
          node.material = material;
          node.castShadow = true;
          node.userData.anatomyBone = bone.name;
        }
      });
      root.add(bone);
    });
    // Experimental costal-cartilage reconstruction. This is deliberately kept
    // inside the same reversible group as the bones, so removing this block
    // restores the original BodyParts3D fallback without touching the spine.
    const sternumBox = new T.Box3();
    [0, 1, 2].forEach((i) => sternumBox.expandByObject(root.children[i]));
    const sternumCenter = sternumBox.getCenter(new T.Vector3());
    const cartilageMaterial = new T.MeshStandardMaterial({
      color: "#d9b84a",
      emissive: "#493800",
      emissiveIntensity: 0.22,
      roughness: 0.55,
      transparent: true,
      opacity: 0.82,
      depthTest: false,
    });
    // Ribs 1–7 attach directly to the sternum; ribs 8–10 are represented as
    // an experimental interchondral costal-margin continuation. Ribs 11–12
    // intentionally remain bone-only (floating ribs have no sternal cartilage).
    const cartilageRibs = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24];
    cartilageRibs.forEach((i) => {
      const rib = root.children[i];
      const box = new T.Box3().setFromObject(rib);
      const c = box.getCenter(new T.Vector3());
      const right = c.x >= sternumCenter.x;
      const ribEnd = new T.Vector3(right ? box.min.x : box.max.x, c.y, sternumCenter.z + 5);
      const sternumEnd = new T.Vector3(right ? sternumBox.max.x : sternumBox.min.x, c.y, sternumCenter.z + 5);
      const span = sternumEnd.x - ribEnd.x;
      const curve = new T.CatmullRomCurve3([
        ribEnd,
        ribEnd.clone().add(new T.Vector3(span * 0.36, 0, 2.5)),
        sternumEnd.clone().add(new T.Vector3(-span * 0.18, 0, 1.4)),
        sternumEnd,
      ]);
      const mesh = new T.Mesh(new T.TubeGeometry(curve, 18, 5.5, 10, false), cartilageMaterial);
      mesh.name = `Experimental costal cartilage ${i}`;
      mesh.renderOrder = 20;
      mesh.frustumCulled = false;
      root.add(mesh);
    });
    const center = new T.Box3().setFromObject(root).getCenter(new T.Vector3());
    root.position.copy(center).negate();
    return root;
  }, [objects]);
  const thoracic = patientPoseController.rig.joints.get("thoracic")!;
  return createPortal(
    <group
      visible={visible}
      // Match the thoracic vertebral assembly's vertical anchor so the
      // posterior rib heads sit directly on T1–T12.
      position={[0, 0.11, 0]}
      rotation-x={-Math.PI / 2}
      scale={[0.00108, 0.00086, 0.00094]}
    >
      <primitive object={group} />
    </group>,
    thoracic,
  );
}
