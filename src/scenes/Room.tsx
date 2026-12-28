import type { CameraAction } from "../store/camera";
import { useLayoutEffect, useMemo, useRef, useEffect } from "react";
import {
  Canvas,
  useFrame,
  useThree,
  type ThreeEvent,
} from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as Controller } from "three-stdlib";
import * as T from "three";
import { equipment, shot, type CameraShot } from "../data/room";
import EquipmentRig, {
  useLightField,
  headAnchor,
  metres,
} from "./EquipmentRig";
import { useRoom, usePrefs } from "../store/room";
import * as items from "./equipment";
import * as arch from "./architecture";
import { disposeObject, half } from "./model";
import {
  minimumPatientDistance,
  standingPoint,
  tabletop,
  supineOrigin,
  patientView,
} from "./placement";
import { patientPose, patientRotationRadians } from "./patientPose";
import { RoomFallback } from "../components/RoomFallback";
import { usePatientPose, patientPoseController } from "../store/patientPose";
import { asPatientPosition } from "../data/patient-rig-config";
import { SkullBones } from "./SkullBones";
import { CervicalBones } from "./CervicalBones";
import { ThoracicBones } from "./ThoracicBones";
import { ThoraxBones } from "./ThoraxBones";
import { LumbarBones } from "./LumbarBones";
import { PelvisBones } from "./PelvisBones";
import { SacrumBones } from "./SacrumBones";
import { WholeBodyAnatomy } from "./WholeBodyAnatomy";

// Reversible skeleton removal: keep all bone components and assets in source,
// but hide them from the patient until a replacement anatomy set is ready.
const SHOW_BONE_OVERLAYS = true;

function PatientPlacement({ low }: { low: boolean }) {
  const plane = useRoom((s) => s.data.plane);
  const attempt = useRoom((s) => s.study?.a);
  const delta = plane.right
    .clone()
    .multiplyScalar((attempt?.x ?? 0) / 100)
    .addScaledVector(plane.up, (attempt?.y ?? 0) / 100);
  return (
    <group position={delta}>
      <PatientBody low={low} />
    </group>
  );
}

function PatientBody({ low }: { low: boolean }) {
  const roomPose = useRoom((s) => s.pose);
  const study = useRoom((s) => s.study);
  const attempt = study?.a;
  const gap = useRoom((s) => s.study?.a.lift ?? s.freeGap);
  const posture = attempt?.position;
  const appearance = usePatientPose((s) => s.appearance);
  const age = study ? "Adult" : appearance.age;
  const surfaceOpacity = useRoom((s) =>
    Math.min(
      s.study?.opacity ?? 1,
      age === "Adult" && appearance.inside ? 0.2 : 1,
    ),
  );
  const { pose } = patientPose(posture, roomPose);
  const yaw = useRoom((s) => s.yaw);
  // The exam's rotation belongs to the patient. Keep the free-room rotation
  // available when there is no active exam, but apply the exam value while
  // positioning so the visible surface and the radiographic anatomy move together.
  const obliquity =
    study?.e.parameter === "Obliquity" ? (attempt?.part ?? 0) : 0;
  const patientRotation = patientRotationRadians(attempt, yaw, obliquity);
  const reversed = useRoom((s) => s.reversed);
  const patientType = useRoom((s) => s.patientType);
  const position = usePatientPose((s) => s.pose.position);
  const revision = usePatientPose((s) => s.revision);
  const selectJoint = usePatientPose((s) => s.selectJoint);
  const { invalidate, camera, size } = useThree();
  const patientDrag = useRef<{
    pointerId: number;
    x: number;
    y: number;
  } | null>(null);
  const transition = useRef(0);
  const transitionPosition = useRef(position);
  const transitionGroup = useRef<T.Group>(null!);
  useEffect(() => {
    if (transitionPosition.current !== position) {
      transitionPosition.current = position;
      transition.current = 1;
    }
  }, [position]);
  useFrame((_, delta) => {
    if (!transitionGroup.current) return;
    transition.current = Math.max(0, transition.current - delta * 1.8);
    const eased = 1 - transition.current;
    const settle = 0.965 + 0.035 * (eased * eased * (3 - 2 * eased));
    transitionGroup.current.scale.setScalar(settle);
  });
  useLayoutEffect(() => {
    if (!study) {
      const rig = usePatientPose.getState();
      const current = rig.pose.position;
      if (roomPose === "Supine") {
        if (current === "Erect" || current === "Seated")
          rig.syncPatientPosition("Supine");
      } else
        rig.syncPatientPosition(roomPose === "Standing" ? "Erect" : "Seated");
      return;
    }
    if (!posture) return;
    // An unanswered exam prompt is not a lateral position. Keep it unanswered
    // for assessment while placing the rig at the active station.
    if (posture === "Choose posture") {
      usePatientPose
        .getState()
        .syncPatientPosition(roomPose === "Standing" ? "Erect" : roomPose);
      return;
    }
    const mapped =
      posture === "Side-lying" && position.startsWith("Lateral")
        ? position
        : asPatientPosition(posture);
    usePatientPose.getState().syncPatientPosition(mapped);
  }, [posture, study?.e, roomPose]);
  useEffect(() => {
    const poseStore = usePatientPose.getState();
    patientPoseController.rig.dress(
      age === "Adult" ? appearance.outfit : "Gown",
      appearance.tone,
      appearance.color,
      age === "Adult" && appearance.inside,
    );
    poseStore.setProfile(patientType);
    poseStore.setSurfaceOpacity(surfaceOpacity);
    poseStore.setShoulderForward(
      study?.e.parameter === "Shoulders forward" ? (attempt?.part ?? 0) : 0,
    );
    invalidate();
  }, [
    age,
    appearance,
    patientType,
    surfaceOpacity,
    study?.e.parameter,
    attempt?.part,
    invalidate,
  ]);
  useEffect(() => {
    invalidate();
  }, [revision, invalidate]);
  const model = patientPoseController.rig.root;
  const factor = age === "Child" ? 0.74 : age === "Older adult" ? 0.97 : 1;
  const detector = useRoom((s) => s.data.plane);
  // Reuse patient-local contact points when only the camera, detector or yaw changes.
  const contactCache = useMemo(
    () => new WeakMap<T.SkinnedMesh, Float32Array>(),
    [revision, age, appearance],
  );
  useFrame(({ clock }) => {
    const breathing =
      !study ||
      !attempt?.breath ||
      attempt.breath === "Normal breathing" ||
      attempt.breath === "Gentle shallow breathing";
    const thoracic = patientPoseController.rig.joints.get("thoracic");
    if (!thoracic) return;
    const amplitude =
      attempt?.breath === "Gentle shallow breathing" ? 0.012 : 0.022;
    const phase = breathing
      ? Math.sin(clock.getElapsedTime() * 2.2) * amplitude
      : 0;
    thoracic.scale.x = 1 + phase;
    thoracic.scale.z = 1 + phase * 0.7;
    invalidate();
  });
  useLayoutEffect(() => {
    const group = transitionGroup.current;
    if (!group) return;
    const lying = position !== "Erect" && position !== "Seated";
    group.scale.setScalar(factor);
    const joints = patientPoseController.rig.joints;
    joints.get("head")!.scale.setScalar(age === "Child" ? 1.12 : 1);
    joints.get("thoracic")!.scale.y = age === "Older adult" ? 0.94 : 1;
    if (lying) group.position.y = 0;
    else group.position.z = standingPoint[2];
    group.updateWorldMatrix(true, true);
    let nearest = Infinity;
    const point = new T.Vector3();
    const plane = useRoom.getState().data.plane;
    for (const mesh of model.children) {
      if (!(mesh instanceof T.SkinnedMesh) || !mesh.visible) continue;
      mesh.updateMatrixWorld(true);
      const vertices = mesh.geometry.index?.array;
      if (!vertices) continue;
      // Garments share body vertices, but only their indexed faces are visible.
      let indices = mesh.userData.contactIndices as number[] | undefined;
      if (!indices)
        indices = mesh.userData.contactIndices = Array.from(
          new Set<number>(vertices),
        );
      let points = contactCache.get(mesh);
      if (!points) {
        points = new Float32Array(indices.length * 3);
        for (let j = 0; j < indices.length; j++)
          mesh.getVertexPosition(indices[j], point).toArray(points, 3 * j);
        contactCache.set(mesh, points);
      }
      for (let i = 0; i < points.length; i += 3) {
        point.fromArray(points, i).applyMatrix4(mesh.matrixWorld);
        if (lying) {
          if (
            Math.abs(point.x - tabletop[0]) <= 1.16 &&
            Math.abs(point.z - tabletop[2]) <= 0.409
          )
            nearest = Math.min(nearest, point.y);
        } else if (
          Math.abs(point.y - plane.origin.y / 100) < 0.354 &&
          Math.abs(point.x - plane.origin.x / 100) < 0.334
        ) {
          nearest = Math.min(nearest, point.z);
        }
      }
    }
    if (Number.isFinite(nearest)) {
      const distance =
        minimumPatientDistance(lying ? "table" : "wall", plane.origin.y) + gap;
      if (lying) group.position.y = (plane.origin.y + distance) / 100 - nearest;
      else group.position.z += (plane.origin.z + distance) / 100 - nearest;
    }
    invalidate();
  }, [
    position,
    revision,
    appearance,
    patientRotation,
    model,
    invalidate,
    attempt?.x,
    attempt?.y,
    reversed,
    detector,
    factor,
    contactCache,
    gap,
  ]);
  useLightField(model);
  const stool = useMemo(() => items.stool(low), [low]);
  useEffect(() => () => disposeObject(stool), [stool]);
  const contact = useMemo(arch.contact, []);
  useEffect(() => () => contact.dispose(), [contact]);
  const shadow = (
    x: number,
    z: number,
    w: number,
    h: number,
    opacity: number,
  ) => (
    <mesh rotation-x={-half} position={[x, 0.003, z]}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial
        map={contact}
        transparent
        opacity={opacity}
        depthWrite={false}
      />
    </mesh>
  );
  const onPatientPointer = (event: ThreeEvent<PointerEvent>) => {
    let node: T.Object3D | null = event.object;
    if (node instanceof T.SkinnedMesh && event.face) {
      const index = node.geometry.getAttribute("skinIndex").getX(event.face.a);
      node = node.skeleton.bones[index];
    }
    while (node && !node.userData.poseJointId) node = node.parent;
    if (node?.userData.poseJointId) {
      event.stopPropagation();
      selectJoint(node.userData.poseJointId);
      if (useRoom.getState().study) {
        event.nativeEvent.stopImmediatePropagation();
        (
          event.target as unknown as { setPointerCapture: (id: number) => void }
        ).setPointerCapture(event.pointerId);
        patientDrag.current = {
          pointerId: event.pointerId,
          x: event.nativeEvent.clientX,
          y: event.nativeEvent.clientY,
        };
      }
    }
  };
  const onPatientMove = (event: ThreeEvent<PointerEvent>) => {
    const drag = patientDrag.current;
    const current = useRoom.getState().study;
    if (!drag || drag.pointerId !== event.pointerId || !current) return;
    event.stopPropagation();
    event.nativeEvent.stopImmediatePropagation();
    const dx = event.nativeEvent.clientX - drag.x;
    const dy = event.nativeEvent.clientY - drag.y;
    patientDrag.current = {
      pointerId: event.pointerId,
      x: event.nativeEvent.clientX,
      y: event.nativeEvent.clientY,
    };
    if (event.nativeEvent.shiftKey) {
      useRoom.getState().update({
        rotation: T.MathUtils.clamp(current.a.rotation + dx * 0.5, -180, 180),
      });
      invalidate();
      return;
    }
    const distance = camera.position.distanceTo(
      new T.Vector3(...standingPoint),
    );
    const fov = camera instanceof T.PerspectiveCamera ? camera.fov : 37;
    const worldPerPixel =
      (2 * distance * Math.tan(T.MathUtils.degToRad(fov / 2))) /
      Math.max(1, size.height);
    const screenRight = new T.Vector3(1, 0, 0).applyQuaternion(
      camera.quaternion,
    );
    const screenUp = new T.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const movement = screenRight
      .multiplyScalar(dx * worldPerPixel)
      .addScaledVector(screenUp, -dy * worldPerPixel);
    const geometry = useRoom.getState().data;
    const across = movement.dot(geometry.plane.right) * 100;
    const along = movement.dot(geometry.plane.up) * 100;
    useRoom
      .getState()
      .update({ x: current.a.x + across, y: current.a.y + along });
    invalidate();
  };
  const endPatientMove = (event: ThreeEvent<PointerEvent>) => {
    if (patientDrag.current?.pointerId !== event.pointerId) return;
    event.stopPropagation();
    (
      event.target as unknown as { releasePointerCapture: (id: number) => void }
    ).releasePointerCapture(event.pointerId);
    patientDrag.current = null;
  };
  // Keep the feet at the same end. Prone is a roll about the long axis.
  const roll =
    position === "Prone"
      ? Math.PI
      : position === "Lateral decubitus left"
        ? half
        : position === "Lateral decubitus right"
          ? -half
          : 0;
  if (
    position === "Supine" ||
    position === "Prone" ||
    position.startsWith("Lateral")
  )
    return (
      <group ref={transitionGroup} position={tabletop}>
        {gap > 0 && (
          <mesh position={[0, gap / 200, 0]}>
            <boxGeometry args={[2.08, gap / 100, 0.63]} />
            <meshStandardMaterial color="#80a6b4" roughness={0.85} />
          </mesh>
        )}
        <group position-y={gap / 100}>{shadow(0, 0, 2.32, 0.64, 0.89)}</group>
        <group rotation-y={reversed ? half : -half}>
          <group
            position={[
              supineOrigin[0],
              (position === "Prone" ? 0.132 : supineOrigin[1] + 0.037) *
                model.scale.z,
              supineOrigin[2] * model.scale.y * factor,
            ]}
            rotation-x={-half}
          >
            <group rotation-y={roll + patientRotation}>
              <primitive
                object={model}
                onPointerDown={onPatientPointer}
                onPointerMove={onPatientMove}
                onPointerUp={endPatientMove}
                onPointerCancel={endPatientMove}
              />
              {SHOW_BONE_OVERLAYS && <>
                <SkullBones />
                <CervicalBones />
                <ThoracicBones />
                <ThoraxBones />
                <LumbarBones />
                <PelvisBones />
                <SacrumBones />
              </>}
            </group>
          </group>
        </group>
      </group>
    );
  return (
    <group
      ref={transitionGroup}
      position={standingPoint}
      rotation-y={patientRotation}
    >
      <group>
        {position === "Seated" && <primitive object={stool} />}
        {shadow(0, 0, 1.04, 0.77, 0.49)}
        {[-1, 1].map((s) => (
          <group key={s}>
            {shadow(
              s * 0.109,
              pose === "Seated" ? 0.465 : 0.053,
              0.271,
              0.425,
              0.95,
            )}
          </group>
        ))}
        <primitive
          object={model}
          onPointerDown={onPatientPointer}
          onPointerMove={onPatientMove}
          onPointerUp={endPatientMove}
          onPointerCancel={endPatientMove}
        />
        {SHOW_BONE_OVERLAYS && <>
          <SkullBones />
          <CervicalBones />
          <ThoracicBones />
          <ThoraxBones />
          <LumbarBones />
          <PelvisBones />
          <SacrumBones />
        </>}
      </group>
    </group>
  );
}

function RoomModels({ low }: { low: boolean }) {
  const walls = useRoom((s) => s.walls);
  const patient = useRoom((s) => s.patient);
  const grid = useRoom((s) => s.grid);
  const focus = useRoom((s) => s.focus);
  const parts = useMemo(
    () => ({
      floor: arch.floor(low),
      left: arch.sideWall("left", low),
      right: arch.sideWall("right", low),
      rear: arch.sideWall("rear", low),
      front: arch.sideWall("front", low),
      ceiling: arch.ceiling(low),
      booth: arch.booth(low),
      desk: arch.consoleDesk(low),
      partition: arch.partition(low),
      table: items.table(low),
      rails: items.rails(low),

      bucky: items.bucky(low),
      mobile: items.mobile(low),
      cart: items.trolley(low),
      aprons: items.aprons(low),
    }),
    [low],
  );
  useLightField(parts.table);
  useEffect(() => () => Object.values(parts).forEach(disposeObject), [parts]);
  useFrame(({ camera }) => {
    const { x, y, z } = camera.position;
    // Cut away near walls and the overhead assembly when outside the room.
    parts.ceiling.visible = walls && y < 2.95;
    parts.left.visible = walls && x > -3.02;
    parts.right.visible = walls && x < 2.94;
    parts.front.visible = walls && z < 3.02;
    parts.booth.visible = walls && z > -1.389;
    parts.rear.visible = parts.desk.visible = walls && z > -3.08 && z < -1.39;
    parts.partition.visible = parts.desk.visible && y < 2.89;
    parts.mobile.visible = focus === "mobile" || x > -2.02 || y > 2.24;
    parts.cart.visible = parts.aprons.visible =
      focus === "cart" || focus === "aprons" || x < 2.51 || y > 2.24;
    parts.rails.visible = y < 3.8;
  });
  return (
    <>
      {Object.entries(parts).map(([name, obj]) => (
        <primitive key={name} name={name} object={obj} />
      ))}
      <EquipmentRig low={low} />
      {patient && (
        <>
          <PatientPlacement low={low} />
        </>
      )}
      {grid && (
        <gridHelper
          position={[0, 0.004, 0]}
          args={[6.4, 32, "#136a76", "#527985"]}
        />
      )}
    </>
  );
}
function Rig() {
  const controls = useRef<Controller>(null!);
  const { camera, size, invalidate } = useThree();
  const revision = useRoom((s) => s.revision);
  const tool = useRoom((s) => s.tool);
  const free = useRoom((s) => s.free);
  const reduced = usePrefs((s) => s.reduced);
  const tween = useRef<((now: number) => boolean) | null>(null);
  const previous = useRef(-1);
  const custom = useRef(false);
  const aspect = size.width / size.height;
  useLayoutEffect(() => {
    const c = controls.current;
    const { view, focus, framed, pose, setup, data, other, study } =
      useRoom.getState();
    if (previous.current === revision && custom.current) return;
    custom.current = false;
    let dest: CameraShot = framed
      ? patientView(pose, aspect)
      : shot(view, focus, aspect);
    const wall = setup.station === "wall";
    if (study && !focus && (framed || view === "Free orbit")) {
      // Keep the complete patient in view when changing procedures or stations.
      dest = patientView(pose, aspect);
      if (wall) {
        // Look past the tube housing instead of straight down the beam.
        const d = Math.max(1, 0.63 / aspect);
        const height = pose === "Seated" ? 0.69 : 0.91;
        dest = {
          eye: [
            standingPoint[0] - 1.82 * d,
            height + 0.36,
            standingPoint[2] + 2.54 * d,
          ],
          look: [standingPoint[0], height, standingPoint[2]],
        };
      }
    } else if (!framed && focus === "tube") {
      const origin = metres(data.source),
        facing = data.right.clone();
      const pos = origin
        .clone()
        .addScaledVector(facing, 1.62)
        .addScaledVector(data.up, 0.57);
      pos.y = Math.min(pos.y, 2.43);
      dest = { eye: pos.toArray(), look: origin.toArray() };
    } else if (!framed && focus === "bucky") {
      const shift = (wall ? setup : other).shift / 100;
      dest = {
        eye: [2.48, 1.51 + shift, 0.19],
        look: [1.41, 1.25 + shift, -1.07],
      };
    } else if (!framed && wall && !focus) {
      if (view === "Free orbit") {
        const k = Math.max(1, Math.min(2.4, 1.23 / aspect));
        dest = {
          eye: [1.07 + 3.44 * k, 1.16 + 0.83 * k, -0.135 + 2.8 * k],
          look: [1.07, 1.16, -0.135],
        };
      } else if (view === "Tube side") {
        dest = { eye: [2.66, 1.64, 0.22], look: [1.35, 1.2, -0.24] };
      } else if (view === "Top") {
        dest = { eye: [1.28, 6.8, -0.19], look: [1.28, 0, -0.191] };
      }
    }
    const start = performance.now();
    const fromTarget = c.target.clone();
    const target = new T.Vector3(...dest.look);
    const from = new T.Spherical().setFromVector3(
      camera.position.clone().sub(fromTarget),
    );
    const to = new T.Spherical().setFromVector3(
      new T.Vector3(...dest.eye).sub(target),
    );
    const change = to.theta - from.theta;
    const shortest = Math.atan2(Math.sin(change), Math.cos(change));
    const animate =
      previous.current !== -1 &&
      revision !== previous.current &&
      !reduced &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches;
    previous.current = revision;
    tween.current = (now) => {
      const t = animate ? T.MathUtils.clamp((now - start) / 580, 0, 1) : 1;
      const k = T.MathUtils.smootherstep(t, 0, 1);
      c.target.lerpVectors(fromTarget, target, k);
      camera.position
        .setFromSphericalCoords(
          T.MathUtils.lerp(from.radius, to.radius, k),
          T.MathUtils.lerp(from.phi, to.phi, k),
          from.theta + shortest * k,
        )
        .add(c.target);
      c.update();
      return t < 1;
    };
    invalidate();
  }, [aspect, revision, invalidate, camera, reduced]);
  useFrame(() => {
    if (tween.current) {
      if (tween.current(performance.now())) invalidate();
      else tween.current = null;
    }
  }, -0.8);
  useEffect(() => {
    const move = (event: Event) => {
      tween.current = null;
      const c = controls.current;
      custom.current = true;
      const action = (event as CustomEvent<CameraAction>).detail;
      if (action === "region") {
        const { study, setup } = useRoom.getState();
        if (!study) return;
        const { region, side, asset } = study.e;
        const suffix = side === "L" ? "Left" : "Right";
        const limb: Record<string, string> = {
          knee: "knee",
          patella: "knee",
          ankle: "ankle",
          foot: "foot",
          toes: "foot",
          calcaneus: "foot",
          "tibia/fibula": "knee",
          femur: "hip",
          hip: "hip",
          acetabulum: "hip",
          shoulder: "shoulder",
          clavicle: "clavicle",
          scapula: "scapula",
          humerus: "shoulder",
          elbow: "elbow",
          forearm: "forearm",
          wrist: "wrist",
          hand: "fingers",
          fingers: "fingers",
          thumb: "fingers",
        };
        const axial: Record<string, string> = {
          "cervical spine": "cervical",
          cervicothoracic: "cervical",
          lumbar: "lumbar",
          pelvis: "pelvis",
          sacrum: "pelvis",
          coccyx: "pelvis",
          "sacrum and coccyx": "pelvis",
          "sacroiliac joints": "pelvis",
        };
        const key = limb[region]
          ? limb[region] + suffix
          : (axial[region] ?? (asset === "head" ? "head" : "thoracic"));
        const joints = patientPoseController.rig.joints;
        const joint = joints.get(
          key as import("./patientPoseController").PatientJointId,
        );
        if (!joint) return;
        const target = joint.getWorldPosition(new T.Vector3());
        const distal: Record<string, string> = {
          femur: "knee",
          humerus: "elbow",
          forearm: "wrist",
          "tibia/fibula": "ankle",
        };
        if (distal[region]) {
          const end = joints.get(
            (distal[region] +
              suffix) as import("./patientPoseController").PatientJointId,
          );
          if (end) target.lerp(end.getWorldPosition(new T.Vector3()), 0.5);
        }
        if (key === "thoracic")
          target.lerp(
            joints.get("cervical")!.getWorldPosition(new T.Vector3()),
            0.5,
          );
        const distance =
          (limb[region] && !distal[region] ? 0.84 : 1.28) *
          Math.max(1, 0.85 / aspect);
        const direction =
          setup.station === "wall"
            ? new T.Vector3(-0.54, 0.22, 1)
            : new T.Vector3(-0.22, 0.92, 0.78);
        c.target.copy(target);
        camera.position
          .copy(target)
          .addScaledVector(direction.normalize(), distance);
        free();
      } else if (action === "+" || action === "-") {
        const delta = camera.position.clone().sub(c.target);
        camera.position
          .copy(c.target)
          .addScaledVector(delta, action === "+" ? 0.83 : 1 / 0.83);
      } else {
        if (action === "up" || action === "down")
          c.setPolarAngle(c.getPolarAngle() + (action === "up" ? -0.14 : 0.14));
        else
          c.setAzimuthalAngle(
            c.getAzimuthalAngle() + (action === "left" ? -0.17 : 0.17),
          );
        free();
      }
      c.update();
      invalidate();
    };
    window.addEventListener("posirad:camera", move);
    return () => window.removeEventListener("posirad:camera", move);
  }, [camera, invalidate, free, aspect]);
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping={!reduced}
      dampingFactor={0.18}
      mouseButtons={{
        LEFT: tool === "Orbit" ? T.MOUSE.ROTATE : T.MOUSE.PAN,
        MIDDLE: T.MOUSE.DOLLY,
        RIGHT: T.MOUSE.PAN,
      }}
      touches={{
        ONE: tool === "Pan" ? T.TOUCH.PAN : T.TOUCH.ROTATE,
        TWO: T.TOUCH.DOLLY_PAN,
      }}
      minDistance={0.32}
      maxDistance={18}
      maxPolarAngle={Math.PI * 0.508}
      rotateSpeed={0.69}
      panSpeed={0.78}
      onStart={() => {
        tween.current = null;
        custom.current = true;
        free();
      }}
    />
  );
}

function Annotations() {
  const labels = useRoom((s) => s.labels);
  const focus = useRoom((s) => s.focus);
  const framed = useRoom((s) => s.framed);
  const view = useRoom((s) => s.view);
  const axes = useMemo(
    () => [
      new T.Vector3(1, 0, 0),
      new T.Vector3(0, 1, 0),
      new T.Vector3(0, 0, 1),
    ],
    [],
  );
  useFrame(({ camera, size }) => {
    const inv = camera.quaternion.clone().invert();
    axes.forEach((axis, i) => {
      const p = axis.clone().applyQuaternion(inv);
      const el = document.getElementById("axis-" + i);
      if (!el) return;
      el.setAttribute(
        "transform",
        "translate(" + p.x * 29 + " " + -p.y * 29 + ")",
      );
      document
        .getElementById("line-" + i)
        ?.setAttribute(
          "d",
          "M" + -p.x * 18 + " " + p.y * 18 + " L" + p.x * 29 + " " + -p.y * 29,
        );
    });
    if (!labels || focus) return;
    camera.updateMatrixWorld();
    const used: number[][] = [];
    for (const { id, anchor, offset } of equipment.slice(0, 3)) {
      const tag = document.getElementById("tag-" + id);
      if (!tag) continue;
      const { data, setup, other, pip } = useRoom.getState();
      const point = id === "tube" ? headAnchor(data) : new T.Vector3(...anchor);
      if (id === "bucky")
        point.y += (setup.station === "wall" ? setup : other).shift / 100;
      const v = point.project(camera);
      const x = ((v.x + 1) * size.width) / 2,
        y = ((1 - v.y) * size.height) / 2;
      const scale = size.width < 530 ? 0.52 : 1;
      const left =
          x + offset[0] * scale - (offset[0] < 0 ? tag.offsetWidth : 0),
        top = y + offset[1] * scale - 16;
      tag.style.setProperty("--leader-scale", String(scale));
      const right = left + tag.offsetWidth;
      const fits =
        !framed &&
        !(pip && right > size.width - 245 && top < 320) &&
        x > 8 &&
        x < size.width - 8 &&
        y > 8 &&
        y < size.height - 40 &&
        left > 10 &&
        top > 69 &&
        right < size.width - 12 &&
        top < size.height - (size.width < 530 ? 90 : 136) &&
        Math.abs(v.z) < 1 &&
        view !== "Operator" &&
        !(id === "tube" && camera.position.y >= 5.55) &&
        !used.some(
          ([l, r, t]) =>
            left < r + 8 && right > l - 8 && Math.abs(top - t) < 38,
        );
      tag.style.visibility = fits ? "visible" : "hidden";
      if (fits) {
        used.push([left, right, top]);
        tag.style.transform = "translate3d(" + left + "px," + top + "px,0)";
      }
    }
  });
  return null;
}

export default function Room({ ready }: { ready: () => void }) {
  const low = usePrefs((p) => p.low);
  return (
    <Canvas
      flat
      shadows={low ? false : "percentage"}
      frameloop="demand"
      dpr={low ? 0.8 : [1, 1.8]}
      gl={{
        antialias: !low,
        alpha: false,
        powerPreference: "high-performance",
      }}
      camera={{ position: [2.19, 2.12, 4.79], near: 0.035, far: 40, fov: 37 }}
      onCreated={() => ready()}
      fallback={<RoomFallback />}
    >
      <color attach="background" args={["#6f899f"]} />
      <hemisphereLight args={["#ecf7ff", "#a9c5dc", 1.77]} />
      <directionalLight
        color="#ffffff"
        position={[2.1, 5.35, 2.57]}
        intensity={1.85}
        castShadow={!low}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-top={3.6}
        shadow-camera-right={3.6}
        shadow-camera-left={-3.6}
        shadow-camera-bottom={-3.6}
        shadow-camera-far={15}
        shadow-bias={-0.00023}
        shadow-normalBias={0.005}
        shadow-radius={4}
      />
      <directionalLight
        color="#d9f2ff"
        position={[-3, 2, -2]}
        intensity={0.82}
      />
      <Rig />
      <RoomModels low={low} />
      <group position={standingPoint}>
        <WholeBodyAnatomy />
      </group>
      <Annotations />
    </Canvas>
  );
}
