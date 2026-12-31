import { standingBalance, lowerLegCentre } from "./patientSupport";
import type { CameraAction } from "../store/camera";
import { Suspense, useLayoutEffect, useMemo, useRef, useEffect } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as Controller } from "three-stdlib";
import * as T from "three";
import { equipment, shot, type CameraShot } from "../data/room";
import EquipmentRig, { useLightField, headAnchor, metres } from "./EquipmentRig";
import { useRoom, usePrefs } from "../store/room";
import * as items from "./equipment";
import * as arch from "./architecture";
import { disposeObject, half } from "./model";
import { standingPoint, tabletop, supineOrigin, patientView } from "./placement";
import { patientPose, patientRotationRadians } from "./patientPose";
import { RoomFallback } from "../components/RoomFallback";
import { usePatientPose, patientPoseController } from "../store/patientPose";
import { asPatientPosition } from "../data/patient-rig-config";
import { createPatientRig } from "./patientRig";
import { usePatientModel } from "./usePatientModel";
import { breathExpansion, placePatient, supportPoints } from "./patientSupport";

// Share one demand-render clock for ambient animation. Input, camera and
// equipment continue to invalidate immediately at the display refresh rate.
function AmbientFrames({ low }: { low: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  const scene = useThree((s) => s.scene);
  useFrame(() => { scene.userData.ambientMotion = false; }, -100);
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (scene.userData.ambientMotion && !document.hidden) invalidate();
    }, low ? 100 : 40);
    return () => window.clearInterval(timer);
  }, [invalidate, low, scene]);
  return null;
}

function PatientPlacement({ low }: { low: boolean }) {
  const plane = useRoom((s) => s.data.plane);
  const attempt = useRoom((s) => s.study?.a ?? s.freeOffset);
  const lift = useRoom(s => s.platformCm);
  const erect = usePatientPose(s => s.pose.position === "Erect");
  const step = useMemo(() => items.standingStep(low), [low]);
  useEffect(() => () => disposeObject(step), [step]);
  const delta = plane.right
    .clone()
    .multiplyScalar((attempt?.x ?? 0) / 100)
    .addScaledVector(plane.up, (attempt?.y ?? 0) / 100);
  const raised = erect && lift > 0;
  if (raised) delta.y += lift / 100;
  return (
    <group position={delta}>
      {raised && <primitive object={step} name="standing-platform"
        position={[standingPoint[0], -delta.y, -.72]} scale={[1, Math.max(.01, delta.y), 1]} />}
      <PatientBody low={low} />
    </group>
  );
}

function PatientBody({ low }: { low: boolean }) {
  const roomPose = useRoom((s) => s.pose);
  const study = useRoom((s) => s.study);
  const attempt = study?.a;
  const offset = useRoom((s) => s.study?.a ?? s.freeOffset);
  const platformCm = useRoom(s => s.platformCm);
  const gap = useRoom((s) => s.study?.a.lift ?? s.freeGap);
  const posture = attempt?.position;
  const appearance = usePatientPose((s) => s.appearance);
  const age = study ? "Adult" : appearance.age;
  const layer = useRoom((s) => s.anatomyView);
  const overrides = useRoom((s) => s.anatomyOverrides);
  const surfaceOpacity = useRoom((s) => s.study?.opacity ?? s.skinOpacity);
  const { pose } = patientPose(posture, roomPose);
  const yaw = useRoom((s) => s.yaw);
  // The exam's rotation belongs to the patient. Keep the free-room rotation
  // available when there is no active exam, but apply the exam value while
  // positioning so the visible surface and the radiographic anatomy move together.
  const obliquity = study?.e.parameter === "Obliquity" ? (attempt?.part ?? 0) : 0;
  const patientRotation = patientRotationRadians(attempt, yaw,
    posture === "Erect" && study?.e.id === "leg-lateral" ? -90 : obliquity);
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
  const transitionGroup = useRef<T.Group>(null!);
  const source = usePatientModel(patientType);
  const rig = useMemo(() => createPatientRig(source), [source]);
  const model = rig.root;
  const stool = useMemo(() => items.stool(low), [low]);
  useEffect(() => () => rig.dispose(), [rig]);
  useLayoutEffect(() => {
    patientPoseController.bindRig(rig);
    patientPoseController.selectJoint(usePatientPose.getState().selectedJoint);
    usePatientPose.setState((s) => ({
      pose: patientPoseController.getPose(),
      selectedPart: "",
      revision: s.revision + 1,
    }));
  }, [rig]);
  useLayoutEffect(() => {
    if (!study) {
      const rig = usePatientPose.getState();
      const current = rig.pose.position;
      if (roomPose === "Supine") {
        if (current === "Erect" || current === "Seated" || current === "Kneeling")
          rig.syncPatientPosition("Supine");
      } else if (roomPose !== "Standing" || current !== "Kneeling")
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
  const factor = age === "Child" ? 0.74 : age === "Older adult" ? 0.97 : 1;
  const detector = useRoom((s) => s.data.plane);
  const shoulderForward =
    study?.e.parameter === "Shoulders forward" ? (attempt?.part ?? 0) : 0;
  useLayoutEffect(() => {
    usePatientPose.getState().setShoulderForward(shoulderForward);
  }, [shoulderForward]);
  useLayoutEffect(() => {
    rig.dress?.(
      age === "Adult" ? appearance.outfit : "Gown",
      appearance.tone,
      appearance.color,
    );
    rig.display(layer, surfaceOpacity, overrides);
    invalidate();
  }, [rig, appearance, age, layer, surfaceOpacity, overrides, invalidate]);
  const instruction = study ? attempt?.breath : appearance.breath;
  useFrame(({ clock, scene }) => {
    rig.breathe(breathExpansion(instruction, clock.elapsedTime));
    if (breathExpansion(instruction, 0) !== breathExpansion(instruction, 0.5)) scene.userData.ambientMotion = true;
  });
  const contactCache = useRef<Float32Array | null>(null);
  useLayoutEffect(() => {
    rig.joints.get("head")!.scale.setScalar(age === "Child" ? 1.08 : 1);
    rig.joints.get("thoracic")!.scale.y = age === "Older adult" ? 0.97 : 1;
    rig.breathe(breathExpansion(instruction, 0));
    contactCache.current = supportPoints(rig);
  }, [rig, revision, age, instruction, position]);
  useLayoutEffect(() => {
    const group = transitionGroup.current;
    if (!group || !contactCache.current) return;
    const upright = position === "Erect" || position === "Seated" || position === "Kneeling";
    group.position.set(...(upright ? standingPoint : tabletop));
    placePatient(
      group,
      rig,
      contactCache.current,
      position,
      detector.origin,
      gap,
      stool,
      upright ? undefined : group.parent?.parent?.position,
    );
    const balance = position === "Erect" ? {...standingBalance(rig, group.userData.support), feet: Number(group.userData.support.left) + Number(group.userData.support.right), overlaps: group.userData.support.overlaps} : null;
    const previous = usePatientPose.getState().balance;
    if (JSON.stringify(balance) !== JSON.stringify(previous))
      usePatientPose.setState({balance});
    if (position === "Erect") {
      const mid = lowerLegCentre(rig, group.parent?.matrixWorld.elements[13] ?? 0, attempt?.side === "L");
      useRoom.getState().setPlatform(platformCm > 0, mid);
    }
    invalidate();
  }, [
    platformCm,
    attempt?.side,
    position,
    revision,
    age,
    rig,
    instruction,
    patientRotation,
    invalidate,
    offset.x,
    offset.y,
    reversed,
    detector,
    gap,
    stool,
  ]);
  useEffect(
    () =>
      usePatientPose.subscribe((s, old) => {
        if (s.selectedJoint !== old.selectedJoint) invalidate();
      }),
    [invalidate],
  );
  useLightField(model);
  useEffect(() => () => disposeObject(stool), [stool]);
  const contact = useMemo(arch.contact, []);
  useEffect(() => () => contact.dispose(), [contact]);
  const shadow = (x: number, z: number, w: number, h: number, opacity: number) => (
    <mesh rotation-x={-half} position={[x, 0.003, z]}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={contact} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
  const onPatientPointer = (event: ThreeEvent<PointerEvent>) => {
    const hit =
      surfaceOpacity < 1
        ? event.intersections.find((hit) => hit.object.visible && hit.object.userData.internal)
        : undefined;
    let node: T.Object3D | null = hit?.object ?? event.object;
    if (!node.visible) return;
    const name = node.name;
    if (node instanceof T.SkinnedMesh && event.face) {
      const index = node.geometry.getAttribute("skinIndex").getX(event.face.a);
      node = node.skeleton.bones[index];
    }
    while (node && !node.userData.poseJointId) node = node.parent;
    if (node?.userData.poseJointId) {
      event.stopPropagation();
      selectJoint(node.userData.poseJointId);
      usePatientPose.setState({ selectedPart: name });
      invalidate();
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
    const distance = camera.position.distanceTo(new T.Vector3(...standingPoint));
    const fov = camera instanceof T.PerspectiveCamera ? camera.fov : 37;
    const worldPerPixel =
      (2 * distance * Math.tan(T.MathUtils.degToRad(fov / 2))) / Math.max(1, size.height);
    const screenRight = new T.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const screenUp = new T.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const movement = screenRight
      .multiplyScalar(dx * worldPerPixel)
      .addScaledVector(screenUp, -dy * worldPerPixel);
    const geometry = useRoom.getState().data;
    const across = movement.dot(geometry.plane.right) * 100;
    const along = movement.dot(geometry.plane.up) * 100;
    useRoom.getState().update({ x: current.a.x + across, y: current.a.y + along });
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
  const roll =
    position === "Prone"
      ? Math.PI
      : position === "Lateral decubitus left"
        ? half
        : position === "Lateral decubitus right"
          ? -half
          : 0;
  // In recumbent positions local Z becomes world vertical after the supine
  // rotation; a small compression settles the body onto the tabletop.
  const patient = (
    <group scale={[factor, factor, factor * (position === "Supine" || position === "Prone" ? 0.9 : 1)]}>
      <primitive
        object={model}
        onPointerDown={onPatientPointer}
        onPointerMove={study ? onPatientMove : undefined}
        onPointerUp={study ? endPatientMove : undefined}
        onPointerCancel={study ? endPatientMove : undefined}
      />
    </group>
  );
  if (position !== "Erect" && position !== "Seated" && position !== "Kneeling")
    return (
      <>
        <group position={tabletop}>
          {gap > 0 && (
            <mesh position={[0, gap / 200, 0]}>
              <boxGeometry args={[2.08, gap / 100, 0.63]} />
              <meshStandardMaterial color="#80a6b4" roughness={0.85} />
            </mesh>
          )}
          <group position-y={gap / 100}>{shadow(0, 0, 2.32, 0.64, 0.89)}</group>
        </group>
        <group ref={transitionGroup} position={tabletop} rotation-y={reversed ? half : -half}>
          <group
            position={[
              supineOrigin[0],
              supineOrigin[1],
              0.85 * (usePatientPose.getState().pose.heightCm / 170) * factor,
            ]}
            rotation-x={-half}
          >
            <group rotation-y={roll + patientRotation}>{patient}</group>
          </group>
        </group>
      </>
    );
  return (
    <group ref={transitionGroup} position={standingPoint} rotation-y={patientRotation}>
      {position === "Seated" && <primitive object={stool} />}
      {shadow(0, 0, 1.04, 0.77, 0.49)}
      {[-1, 1].map((s) => (
        <group key={s}>
          {shadow(s * 0.109, pose === "Seated" ? 0.465 : 0.053, 0.271, 0.425, 0.95)}
        </group>
      ))}
      {patient}
    </group>
  );
}

function RoomModels({ low }: { low: boolean }) {
  const walls = useRoom((s) => s.walls);
  const patient = useRoom((s) => s.patient);
  const grid = useRoom((s) => s.grid);
  const focus = useRoom((s) => s.focus);
  const mobileUnit = useRoom((s) => s.mobileUnit);
  const moving = useRef<T.Group>(null!);
  const reduced = usePrefs((p) => p.reduced);
  const lying = usePatientPose(
    (s) => !["Erect", "Seated", "Kneeling"].includes(s.pose.position),
  );
  const invalidate = useThree((s) => s.invalidate);
  const couchX = useRoom((s) => s.couchX);
  const couchY = useRoom((s) => s.couchY);
  const couchZ = useRoom((s) => s.couchZ);
  const parts = useMemo(
    () => ({
      floor: arch.floor(low),
      left: arch.sideWall("left", low),
      right: arch.sideWall("right", low),
      rear: arch.sideWall("rear", low),
      front: arch.sideWall("front", low),
      ceiling: arch.ceiling(low),
      booth: arch.booth(low, invalidate),
      desk: arch.consoleDesk(low),
      partition: arch.partition(low),
      table: items.table(low),
      tabletop: items.tabletop(low),
      bellows: items.bellows(low),
      lift: items.liftFrame(low),
      rails: items.rails(low),

      bucky: items.bucky(low),
      mobile: items.mobile(low),
      cart: items.trolley(low),
      airConditioners: items.wallAirConditioners(low),
      aprons: items.aprons(low),
    }),
    [low, invalidate],
  );
  useLightField(parts.table);
  useLightField(parts.tabletop);
  const travel = useMemo(
    () => new T.Vector3(couchX, couchY, couchZ),
    [couchX, couchY, couchZ],
  );
  useLayoutEffect(() => {
    if (!lying) moving.current.position.setScalar(0);
    invalidate();
  }, [travel, lying, invalidate]);
  useFrame(({ scene }, dt) => {
    const p = moving.current.position;
    if (lying) p.lerp(travel, reduced ? 1 : 1 - Math.exp(-9 * Math.min(dt, 0.05)));
    if (lying && p.distanceToSquared(travel) > 1e-9) invalidate();
    else if (lying) p.copy(travel);
    const height = lying ? p.y : travel.y;
    parts.bellows.scale.y = 1 + height / 0.2;
    parts.bellows.position.y = 0.22 * (1 - parts.bellows.scale.y);
    parts.lift.position.y = height;
    const tray = scene.getObjectByName("table-tray");
    if (tray) tray.position.y = height;
    parts.tabletop.position.set(-0.61, 0, 0.51);
    if (!lying) parts.tabletop.position.add(travel);
  }, -1);
  useEffect(() => () => Object.values(parts).forEach(disposeObject), [parts]);
  useFrame(({ camera }) => {
    const { x, y, z } = camera.position;
    // Cut away near walls and the overhead assembly when outside the room.
    parts.ceiling.visible = walls && y < 2.95;
    parts.left.visible = walls && x > -3.02;
    parts.right.visible = walls && x < 2.94;
    parts.front.visible = walls && z < 3.02;
    parts.booth.visible = walls && z > -1.389;
    parts.rear.visible = parts.desk.visible = walls && z > -3.08;
    parts.partition.visible = parts.desk.visible && y < 2.89 && z < -1.389;
    parts.mobile.visible = !mobileUnit && (focus === "mobile" || x > -2.02 || y > 2.24);
    parts.cart.visible = parts.aprons.visible =
      focus === "cart" || focus === "aprons" || x < 2.51 || y > 2.24;
    parts.rails.visible = y < 3.8;
    parts.airConditioners.visible = parts.ceiling.visible;
  });
  return (
    <>
      {Object.entries(parts).map(([name, obj]) => {
        if (name === "tabletop") return null;
        if (name === "mobile") return mobileUnit ? null : (
          <primitive key={name} name={name} object={obj} onClick={(e: ThreeEvent<MouseEvent>) => {
            if (e.delta > 5) return;
            e.stopPropagation();
            useRoom.getState().setMobileUnit(true);
          }} />
        );
        return <primitive key={name} name={name} object={obj} />;
      })}
      <EquipmentRig low={low} />
      <group ref={moving} name="patient-support">
        <primitive name="tabletop" object={parts.tabletop} />
        {patient && (
          <Suspense fallback={null}>
            <PatientPlacement low={low} />
          </Suspense>
        )}
      </group>
      {grid && <gridHelper position={[0, 0.004, 0]} args={[6.4, 32, "#136a76", "#527985"]} />}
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
    const { view, focus, framed, pose, setup, data, other, study } = useRoom.getState();
    if (previous.current === revision && custom.current) return;
    custom.current = false;
    let dest: CameraShot = framed ? patientView(pose, aspect) : shot(view, focus, aspect);
    const wall = setup.station === "wall";
    if (useRoom.getState().mobileUnit && (focus === "mobile" || (!focus && !framed && view === "Free orbit"))) {
      const d = Math.max(1, 1.15 / aspect);
      dest = { eye: [-0.61 + 3.2*d, 1.15 + 1.32*d, 1 + 2.1*d], look: [-0.61, 1.12, 1] };
    } else if (study && !focus && (framed || view === "Free orbit")) {
      // Keep the complete patient in view when changing procedures or stations.
      dest = patientView(pose, aspect);
      if (wall) {
        // Look past the tube housing instead of straight down the beam.
        const d = Math.max(1, 0.63 / aspect);
        const height = pose === "Seated" ? 0.69 : 0.91;
        dest = {
          eye: [standingPoint[0] - 1.82 * d, height + 0.36, standingPoint[2] + 2.54 * d],
          look: [standingPoint[0], height, standingPoint[2]],
        };
      }
    } else if (!framed && focus === "tube") {
      const origin = metres(data.source),
        facing = data.right.clone();
      const pos = origin.clone().addScaledVector(facing, 1.62).addScaledVector(data.up, 0.57);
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
    const from = new T.Spherical().setFromVector3(camera.position.clone().sub(fromTarget));
    const to = new T.Spherical().setFromVector3(new T.Vector3(...dest.eye).sub(target));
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
        const joint = joints.get(key as import("./patientPoseController").PatientJointId);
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
            (distal[region] + suffix) as import("./patientPoseController").PatientJointId,
          );
          if (end) target.lerp(end.getWorldPosition(new T.Vector3()), 0.5);
        }
        if (key === "thoracic")
          target.lerp(joints.get("cervical")!.getWorldPosition(new T.Vector3()), 0.5);
        const distance =
          (limb[region] && !distal[region] ? 0.84 : 1.28) * Math.max(1, 0.85 / aspect);
        const direction =
          setup.station === "wall"
            ? new T.Vector3(-0.54, 0.22, 1)
            : new T.Vector3(-0.22, 0.92, 0.78);
        c.target.copy(target);
        camera.position.copy(target).addScaledVector(direction.normalize(), distance);
        free();
      } else if (action === "+" || action === "-") {
        const delta = camera.position.clone().sub(c.target);
        camera.position
          .copy(c.target)
          .addScaledVector(delta, action === "+" ? 0.83 : 1 / 0.83);
      } else {
        if (action === "up" || action === "down")
          c.setPolarAngle(c.getPolarAngle() + (action === "up" ? -0.14 : 0.14));
        else c.setAzimuthalAngle(c.getAzimuthalAngle() + (action === "left" ? -0.17 : 0.17));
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
      // A stronger damping response makes camera drags settle quickly on touch
      // devices without sacrificing smoothness.
      dampingFactor={0.28}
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
      rotateSpeed={1.05}
      panSpeed={1.08}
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
    () => [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1)],
    [],
  );
  useFrame(({ camera, size }) => {
    const inv = camera.quaternion.clone().invert();
    axes.forEach((axis, i) => {
      const p = axis.clone().applyQuaternion(inv);
      const el = document.getElementById("axis-" + i);
      if (!el) return;
      el.setAttribute("transform", "translate(" + p.x * 29 + " " + -p.y * 29 + ")");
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
      if (id === "table") {
        const s = useRoom.getState();
        point.add(new T.Vector3(s.couchX, s.couchY, s.couchZ));
      }
      if (id === "bucky") point.y += (setup.station === "wall" ? setup : other).shift / 100;
      const v = point.project(camera);
      const x = ((v.x + 1) * size.width) / 2,
        y = ((1 - v.y) * size.height) / 2;
      const scale = size.width < 530 ? 0.52 : 1;
      const left = x + offset[0] * scale - (offset[0] < 0 ? tag.offsetWidth : 0),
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
        !used.some(([l, r, t]) => left < r + 8 && right > l - 8 && Math.abs(top - t) < 38);
      tag.style.visibility = fits ? "visible" : "hidden";
      if (fits) {
        used.push([left, right, top]);
        tag.style.transform = "translate3d(" + left + "px," + top + "px,0)";
      }
    }
  });
  return null;
}

function SuiteLighting({ low }: { low: boolean }) {
  const { gl, scene, invalidate } = useThree();
  useLayoutEffect(() => {
    if (low) return;
    const studio = new RoomEnvironment();
    const generator = new T.PMREMGenerator(gl);
    const probe = generator.fromScene(studio, 0.06);
    studio.dispose();
    generator.dispose();
    scene.environment = probe.texture;
    scene.environmentIntensity = 0.42;
    invalidate();
    return () => {
      scene.environment = null;
      probe.dispose();
    };
  }, [gl, scene, low, invalidate]);
  return (
    <>
      <hemisphereLight args={["#f7faff", "#bcb5aa", low ? 1.72 : 1.38]} />
      {!low && <pointLight position={[-1.1, 2.9, 0]} color="#fff2df" intensity={2.2} distance={5} />}
    </>
  );
}
export default function Room({ ready }: { ready: () => void }) {
  const lowPreference = usePrefs((p) => p.low);
  // Keep the manual preference, but protect low-end phones automatically. A
  // demanding room should remain usable even before the user opens settings.
  const deviceTier = useMemo(() => {
    if (typeof window === "undefined" || typeof navigator === "undefined") return "high" as const;
    const cores = navigator.hardwareConcurrency || 8;
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8;
    const phone = navigator.maxTouchPoints > 0 && window.innerWidth < 760;
    if (cores <= 2 || memory <= 2) return "very-low" as const;
    if (cores <= 4 || memory <= 4 || phone) return "low" as const;
    return "high" as const;
  }, []);
  const low = lowPreference || deviceTier !== "high";
  const veryLow = deviceTier === "very-low";
  return (
    <Canvas
      flat={false}
      shadows={low ? false : "percentage"}
      frameloop="demand"
      // Avoid the visibly soft 0.8 DPR path on phones. Cap high-DPI displays
      // so clarity improves without allowing a 3x/4x device pixel ratio to
      // overwhelm the GPU.
      dpr={veryLow ? 0.8 : low ? 0.95 : [1, 1.25]}
      gl={{
        antialias: !low,
        alpha: false,
        powerPreference: "high-performance",
        stencil: false,
      }}
      camera={{ position: [2.19, 2.12, 4.79], near: 0.035, far: 40, fov: 37 }}
      onCreated={({ gl }) => {
        gl.toneMapping = T.NeutralToneMapping;
        gl.toneMappingExposure = 0.97;
        ready();
      }}
      fallback={<RoomFallback />}
    >
      <color attach="background" args={["#859296"]} />
      <SuiteLighting low={low} />
      <AmbientFrames low={low} />
      {!low && <pointLight position={[1.98, 2.35, .35]} color="#fff4df" intensity={1.25} distance={2.65} />}
      <directionalLight
        color="#ffffff"
        position={[2.1, 5.35, 2.57]}
        intensity={low ? 1.48 : 0.88}
        castShadow={!low}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-top={3.6}
        shadow-camera-right={3.6}
        shadow-camera-left={-3.6}
        shadow-camera-bottom={-3.6}
        shadow-camera-far={15}
        shadow-bias={-0.00023}
        shadow-normalBias={0.005}
        shadow-radius={4}
      />
      <directionalLight color="#d9f2ff" position={[-3, 2, -2]} intensity={0.36} />
      <Rig />
      <RoomModels low={low} />
      <Annotations />
    </Canvas>
  );
}
