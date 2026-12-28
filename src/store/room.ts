import {
  type Exam,
  type Attempt,
  type Chart,
  getChart,
  initialExam,
} from "../data/exams";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { EquipmentId, Pose, Tool, View } from "../data/room";
import {
  adjust,
  geometry,
  newSetup,
  type Setup,
  type Station,
  type Geometry,
} from "../utils/physics";

export type Panel = "Equipment" | "Room" | "Pose" | "Workflow";
export type Section = "Tube" | "Collimator" | "Detector";
export interface CollisionState {
  tubePatient: boolean;
  detectorPatient: boolean;
  tableEquipment: boolean;
  mobileWall: boolean;
  feetSupport: boolean;
  messages: string[];
}
export function collisions(state: Pick<LabState, "setup" | "data" | "mobileUnit" | "couchY" | "platformCm">): CollisionState {
  const s = state.setup, g = state.data, messages: string[] = [];
  const detectorPatient = s.gap < (s.station === "wall" ? 2.5 : 0.2);
  const tubePatient = s.gap < (s.station === "wall" ? 28 : 8);
  const tableEquipment = Math.abs(state.couchY) > 0.135 || (s.station === "table" && s.shift < -60);
  const mobileWall = state.mobileUnit && (g.source.x < -245 || g.source.x > 245 || g.source.z < -255 || g.source.z > 255);
  const feetSupport = state.platformCm > 0 && state.couchY < -0.13;
  if (tubePatient) messages.push("Tube head is inside the patient clearance zone.");
  if (detectorPatient) messages.push("Detector is penetrating the patient clearance zone.");
  if (tableEquipment) messages.push("Tabletop travel would intersect the couch base or equipment.");
  if (mobileWall) messages.push("Mobile unit is outside the room clearance boundary.");
  if (feetSupport) messages.push("Patient platform is below the supporting surface.");
  return { tubePatient, detectorPatient, tableEquipment, mobileWall, feetSupport, messages };
}
interface Study {
  e: Exam;
  a: Attempt;
  chart: Chart;
  ghost: boolean;
  showLabels: boolean;
  opacity: number;
  capture?: import("../utils/imaging/model").Part[];
  review: Attempt | null;
}
type Layer =
  | "walls"
  | "grid"
  | "labels"
  | "patient"
  | "reversed"
  | "light"
  | "borders"
  | "central"
  | "outline"
  | "pip"
  | "debug"
  | "surfaceLandmarks";
export interface AnatomyOverride {
  visible?: boolean;
  visibleXRay?: boolean;
  density?: number;
}
interface LabState extends Record<Layer, boolean> {
  collision: CollisionState | null;
  freeOffset: {x:number;y:number};
  freeGap: number;
  platformCm: number;
  midLegCm: number;
  setPlatform: (enabled: boolean, measuredMidLeg?: number) => void;
  mobileUnit: boolean;
  setMobileUnit: (active: boolean) => void;
  mobilePosition: { x: number; z: number };
  mobileYaw: number;
  mobileWheelLocked: boolean;
  mobileArmYaw: number;
  mobileArmExtension: number;
  mobileWirelessDetector: boolean;
  mobileEnvironment: "Room" | "Ward" | "Emergency" | "ICU";
  setMobilePosition: (axis: "x" | "z", value: number) => void;
  setMobileYaw: (value: number) => void;
  setMobileWheelLocked: (locked: boolean) => void;
  setMobileArm: (axis: "yaw" | "extension", value: number) => void;
  setMobileWirelessDetector: (active: boolean) => void;
  setMobileEnvironment: (environment: LabState["mobileEnvironment"]) => void;
  procedure: Exam[];
  toggleProcedureExam: (exam: Exam) => void;
  machineOn: boolean;
  toggleMachine: () => void;
  couchX: number;
  couchY: number;
  couchZ: number;
  setCouch: (axis: 'x' | 'y' | 'z', value: number) => void;
  setGap: (cm: number) => void;
  patientType: "Boy" | "Girl";
  skinOpacity: number;
  setSkinOpacity: (opacity: number) => void;
  anatomyView: "Skin" | "Skeleton" | "Organs";
  surfaceLandmarks: boolean;
  setPatientType: (patient: "Boy" | "Girl") => void;
  setAnatomyView: (view: "Skin" | "Skeleton" | "Organs") => void;
  anatomyOverrides: Record<string, AnatomyOverride>;
  setAnatomyOverride: (part: string, patch: Partial<AnatomyOverride>) => void;
  study: Study | null;
  /** Last selected examination, used by free-room exposure after leaving a study. */
  lastExamId: string | null;
  start: (e: Exam | null) => void;
  update: (a: Partial<Attempt>) => void;
  display: (x: Partial<Omit<Study, "e" | "a">>) => void;
  pose: Pose;
  yaw: number;
  view: View;
  focus: EquipmentId | null;
  framed: boolean;
  frame: () => void;
  tool: Tool;
  revision: number;
  setPose: (pose: Pose) => void;
  turn: (degrees: number) => void;
  toggle: (layer: Layer) => void;
  select: (view: View, focus?: EquipmentId) => void;
  free: () => void;
  setTool: (tool: Tool) => void;
  reset: () => void;
  panel: Panel;
  section: Section;
  open: (panel: Panel, section?: Section) => void;
  setup: Setup;
  other: Setup;
  data: Geometry;
  change: (patch: Partial<Omit<Setup, "station">>) => void;
  station: (station: Station) => void;
}
export const couchTravel = {x:.58, y:.14, z:.16}
// Aim for the lowest available horizontal ray at the midpoint of the lower leg.
export const stepHeight = (midLegCm: number) => Math.min(40, Math.max(10, 60 - midLegCm));
const table = newSetup("table");
const initial = {
  freeOffset: {x:0,y:0},
  freeGap: 0,
  platformCm: 0,
  midLegCm: 26,
  mobileUnit: false,
  mobilePosition: { x: -2.0, z: 1.3 },
  mobileYaw: 0,
  mobileWheelLocked: false,
  mobileArmYaw: 0,
  mobileArmExtension: 0.85,
  mobileWirelessDetector: false,
  mobileEnvironment: "Room" as const,
  collision: null,
  machineOn: false,
  couchX: 0,
  couchY: 0,
  couchZ: 0,
  patientType: "Girl" as const,
  anatomyView: "Skeleton" as const,
  skinOpacity: 0.18,
  anatomyOverrides: {} as Record<string, AnatomyOverride>,
  surfaceLandmarks: false,
  study: null,
  lastExamId: null,
  pose: "Supine" as const,
  yaw: 0,
  reversed: false,
  patient: true,
  walls: true,
  grid: false,
  labels: false,
  view: "Free orbit" as const,
  focus: null,
  framed: false,
  tool: "Orbit" as const,
  setup: table,
  other: newSetup("wall"),
  data: geometry(table),
  central: false,
  light: true,
  borders: true,
  outline: true,
  pip: false,
  debug: false,
};
export const useRoom = create<LabState>((set, get) => ({
  ...initial,
  setPlatform: (enabled, measuredMidLeg) => set((s) => {
    const midLegCm = measuredMidLeg ?? s.midLegCm;
    const platformCm = enabled && s.pose === "Standing" && s.setup.station === "wall"
      ? stepHeight(midLegCm) : 0;
    if (midLegCm === s.midLegCm && platformCm === s.platformCm) return s;
    return {
      platformCm, midLegCm,
      ...(s.study ? { study: { ...s.study, a: { ...s.study.a, platformCm, midLegCm } } } : {}),
    };
  }),
  setMobileUnit: (active) => {
    const room = get();
    if (!room.machineOn || (active && room.study && room.setup.station !== "table")) return;
    if (active) room.station("table");
    set((s) => ({
      mobileUnit: active, panel: "Equipment", section: "Tube",
      view: "Free orbit", focus: null, framed: false, tool: "Orbit",
      revision: s.revision + 1,
    }));
  },
  setMobilePosition: (axis, value) => set((s) => {
    if (s.mobileWheelLocked) return s;
    const next = Math.max(axis === "x" ? -2.45 : -2.55, Math.min(axis === "x" ? 2.45 : 2.55, Number(value) || 0));
    return { mobilePosition: { ...s.mobilePosition, [axis]: next }, revision: s.revision + 1 };
  }),
  setMobileYaw: (value) => set((s) => s.mobileWheelLocked ? s : ({ mobileYaw: Number(value) || 0, revision: s.revision + 1 })),
  setMobileWheelLocked: (locked) => set((s) => ({ mobileWheelLocked: locked, revision: s.revision + 1 })),
  setMobileArm: (axis, value) => set((s) => ({
    [axis === "yaw" ? "mobileArmYaw" : "mobileArmExtension"]: axis === "yaw"
      ? Math.max(-Math.PI, Math.min(Math.PI, Number(value) || 0))
      : Math.max(0.45, Math.min(1.4, Number(value) || 0.85)),
    revision: s.revision + 1,
  })),
  setMobileWirelessDetector: (active) => set((s) => ({ mobileWirelessDetector: active, revision: s.revision + 1 })),
  setMobileEnvironment: (mobileEnvironment) => set((s) => ({ mobileEnvironment, revision: s.revision + 1 })),
  procedure: [],
  toggleProcedureExam: (exam) => set(({ procedure }) => ({
    procedure: procedure.some(item => item.id === exam.id)
      ? procedure.filter(item => item.id !== exam.id)
      : [...procedure, exam],
  })),
  toggleMachine: () => set((s) => ({ machineOn: !s.machineOn })),
  setCouch: (axis, value) => set((s) => {
    const next = { ...s, [axis === 'x' ? 'couchX' : axis === 'y' ? 'couchY' : 'couchZ']: Math.max(-couchTravel[axis], Math.min(couchTravel[axis], Number(value) || 0)) };
    const collision = collisions(next);
    return collision.messages.length ? { collision } : { ...next, collision: null };
  }),
  setGap: (cm) => {
    if (!Number.isFinite(cm)) return;
    const lift = Math.max(0, Math.min(10, Math.round(cm * 100) / 100));
    if (get().study) get().update({ lift });
    else set({ freeGap: lift });
  },
  setPatientType: (patientType) =>
    set((s) => ({
      patientType,
      revision: s.revision + 1,
      ...(s.study
        ? { study: { ...s.study, a: { ...s.study.a, patientType } } }
        : {}),
    })),
  setSkinOpacity: (opacity) =>
    set((s) => ({
      skinOpacity: opacity,
      ...(s.study ? { study: { ...s.study, opacity } } : {}),
    })),
  setAnatomyView: (anatomyView) =>
    set((s) => ({
      anatomyView,
      skinOpacity: anatomyView === "Skin" ? 1 : 0.18,
      ...(s.study
        ? { study: { ...s.study, opacity: anatomyView === "Skin" ? 1 : 0.18 } }
        : {}),
    })),
  setAnatomyOverride: (part, patch) =>
    set((s) => ({
      anatomyOverrides: {
        ...s.anatomyOverrides,
        [part]: { ...s.anatomyOverrides[part], ...patch },
      },
    })),
  start: (e) => {
    if (!e) {
      set((s) => ({
        ...initial,
        machineOn: s.machineOn,
        lastExamId: s.lastExamId,
        patientType: s.patientType,
        anatomyView: s.anatomyView,
        skinOpacity: s.skinOpacity,
        panel: "Equipment",
        section: "Tube",
        revision: s.revision + 1,
      }));
      return;
    }
    const chart = getChart(e),
      a = { ...initialExam(e, chart), patientType: get().patientType };
    set((s) => ({
      ...initial,
      machineOn: s.machineOn,
      lastExamId: e.id,
      patientType: s.patientType,
      anatomyView: s.anatomyView,
      skinOpacity: s.skinOpacity,
      panel: "Room",
      section: "Tube",
      study: {
        e,
        a,
        chart,
        ghost: false,
        showLabels: true,
        opacity: s.skinOpacity,
        review: null,
      },
      labels: false,
      pose: e.station === "wall" ? "Standing" : "Supine",
      setup: a.setup,
      other: newSetup(e.station === "wall" ? "table" : "wall"),
      data: geometry(a.setup),
      revision: s.revision + 1,
    }));
  },
  update: (patch) =>
    set((s) => {
      if (!s.study) return s;
      let pose = s.pose,
        setup = patch.setup ?? s.setup,
        other = s.other;
      const planned = typeof patch.position === "string" ? patch.position : "";
      const requestedPose =
        planned === "Erect"
          ? "Standing"
          : planned === "Seated"
            ? "Seated"
            : planned === "Kneeling"
              ? "Standing"
              : ["Supine", "Prone", "Side-lying"].includes(planned)
                ? "Supine"
                : null;
      if (requestedPose) {
        pose = requestedPose;
        const station: Station = requestedPose === "Supine" ? "table" : "wall";
        if (setup.station !== station) {
          other = setup;
          setup = { ...s.other };
        }
      }
      const erectLegStart = planned === "Erect" && s.study.e.region === "tibia/fibula"
        && s.study.a.position !== "Erect";
      const platformCm = erectLegStart ? stepHeight(s.midLegCm)
        : (planned && planned !== "Erect") || setup.station !== "wall" ? 0 : s.platformCm;
      if (erectLegStart) {
        // Use a full portrait panel with the ray at 60 cm. Keep technique and side.
        setup = adjust(setup, { along: -69, shift: -69, across: 0, tilt: 0, swing: 0,
          roll: 0, size: 4, landscape: false, tabletop: false, oid: s.study.e.depth,
          extended: true, gap: s.study.e.sid,
          width: 3400 / s.study.e.sid, height: 4200 / s.study.e.sid });
      }
      const a = {
        ...s.study.a,
        ...patch,
        platformCm, midLegCm: s.midLegCm,
        ...(patch.position && requestedPose ? { setup } : {}),
      };
      return {
        platformCm,
        study: { ...s.study, a },
        ...(patch.setup || (patch.position && requestedPose)
          ? {
              mobileUnit: s.mobileUnit && a.setup.station === "table",
              setup: a.setup,
              data: geometry(a.setup),
              other,
              pose,
              revision: s.revision + 1,
            }
          : {}),
      };
    }),
  display: (x) => set((s) => (s.study ? { study: { ...s.study, ...x } } : s)),
  panel: "Equipment",
  section: "Tube",
  open: (panel, section) =>
    set((s) => ({ panel, section: section ?? s.section })),
  change: (patch) =>
    set((s) => {
      const setup = adjust(s.setup, patch);
      const next = { ...s, setup, data: geometry(setup) };
      if (collisions(next).messages.length) return { collision: collisions(next) };
      return {
        setup,
        data: geometry(setup),
        ...(s.study
          ? { study: { ...s.study, a: { ...s.study.a, setup } } }
          : {}),
        collision: null,
      };
    }),
  station: (station) => {
    if (!get().study && get().setup.station !== station)
      get().setPose(station === "table" ? "Supine" : "Standing");
  },
  revision: 0,
  setPose: (pose) =>
    set((s) => {
      const moved = (pose === "Supine") !== (s.setup.station === "table");
      const setup = moved ? s.other : s.setup;
      return {
        pose,
        platformCm: pose === "Standing" ? s.platformCm : 0,
        mobileUnit: s.mobileUnit && setup.station === "table",
        patient: true,
        freeOffset: {x:0,y:0},
        yaw: 0,
        reversed: false,
        setup,
        data: geometry(setup),
        other: moved ? s.setup : s.other,
        revision: s.revision + Number(moved || s.framed),
        ...(moved ? { focus: null, view: "Free orbit" as const } : {}),
      };
    }),
  turn: (degrees) =>
    set({ yaw: Math.min(180, Math.max(-180, Math.round(degrees))) }),
  toggle: (layer) => set((s) => ({ [layer]: !s[layer] })),
  select: (view, focus) =>
    set((s) => ({
      view,
      framed: false,
      focus: focus ?? null,
      revision: s.revision + 1,
      tool: "Orbit",
      ...((view === "Operator" || focus === "booth") && { walls: true }),
    })),
  frame: () =>
    set((s) => ({
      patient: true,
      view: "Free orbit",
      tool: "Orbit",
      framed: true,
      focus: null,
      revision: s.revision + 1,
    })),
  free: () => set({ view: "Free orbit", framed: false }),
  setTool: (tool) => set({ tool }),
  reset: () =>
    get().study
      ? get().start(get().study!.e)
      : set((s) => ({ ...initial, machineOn: s.machineOn, revision: s.revision + 1 })),
}));

interface Preferences {
  light: boolean;
  low: boolean;
  large: boolean;
  reduced: boolean;
  toggle: (key: "light" | "low" | "large" | "reduced") => void;
}
export const usePrefs = create<Preferences>()(
  persist(
    (set) => ({
      light: false,
      low: false,
      large: false,
      reduced: false,
      toggle: (key) => set((s) => ({ [key]: !s[key] })),
    }),
    { name: "posirad-preferences-v1" },
  ),
);
