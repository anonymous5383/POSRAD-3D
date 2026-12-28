import { create } from "zustand";
import type {
  PatientBuild,
  PatientPosition,
  PatientProfile,
  Side,
} from "../data/patient-rig-config";
import { createPatientRig } from "../scenes/patientRig";
import {
  PatientPoseController,
  type PatientJointId,
  type PatientPoseData,
} from "../scenes/patientPoseController";

export const patientPoseController = new PatientPoseController(
  createPatientRig(),
);

type Appearance = {
  age: "Adult" | "Child" | "Older adult";
  outfit: import("../scenes/patientRig").Outfit;
  tone: number;
  color: string;
  breath: string;
};
interface PatientPoseState {
  appearance: Appearance;
  style: (patch: Partial<Appearance>) => void;
  pose: PatientPoseData;
  selectedJoint: PatientJointId | null;
  selectedPart: string;
  balance: {left:number; unstable:boolean; feet:number; overlaps:boolean} | null;
  revision: number;
  response: string;
  respond: (message: string) => void;
  setJointAngle: (
    joint: PatientJointId,
    movement: string,
    degrees: number,
  ) => void;
  setPatientPosition: (position: PatientPosition) => void;
  syncPatientPosition: (position: PatientPosition) => void;
  setBodySize: (heightCm: number, build: PatientBuild) => void;
  setProfile: (profile: PatientProfile) => void;
  setShoulderForward: (value: number) => void;
  setLimitsEnabled: (enabled: boolean) => void;
  setMirrorEdits: (enabled: boolean) => void;
  mirrorFrom: (side: Side) => void;
  selectJoint: (joint: PatientJointId | null) => void;
  resetJoint: (joint: PatientJointId) => void;
  resetAll: () => void;
  applyPreset: (
    name: Parameters<PatientPoseController["applyPreset"]>[0],
  ) => void;
  loadPose: (value: unknown) => void;
}

export const usePatientPose = create<PatientPoseState>((set) => {
  const update = (action: () => PatientPoseData) => {
    const pose = action();
    set((state) => ({ pose, revision: state.revision + 1 }));
  };
  return {
    appearance: {
      age: "Adult",
      outfit: "Gown",
      tone: 2,
      color: "#d75b92",
      breath: "Normal breathing",
    },
    style: (patch) =>
      set((state) => ({ appearance: { ...state.appearance, ...patch } })),
    pose: patientPoseController.getPose(),
    selectedJoint: null,
    selectedPart: "",
    balance: null,
    revision: 0,
    response: '',
    respond: (message) => set({ response: message }),
    setJointAngle: (joint, movement, degrees) =>
      update(() =>
        patientPoseController.setJointAngle(joint, movement, degrees),
      ),
    setPatientPosition: (position) =>
      update(() => patientPoseController.setPatientPosition(position)),
    syncPatientPosition: (position) => {
      if (patientPoseController.getPose().position === position) return;
      update(() => patientPoseController.setPatientPosition(position));
    },
    setBodySize: (heightCm, build) =>
      update(() => patientPoseController.setBodySize(heightCm, build)),
    setProfile: (profile) =>
      update(() => patientPoseController.setProfile(profile)),
    setShoulderForward: (value) =>
      update(() => patientPoseController.setShoulderForward(value)),
    setLimitsEnabled: (enabled) =>
      update(() => patientPoseController.setLimitsEnabled(enabled)),
    setMirrorEdits: (enabled) =>
      update(() => patientPoseController.setMirrorEdits(enabled)),
    mirrorFrom: (side) => update(() => patientPoseController.mirrorFrom(side)),
    selectJoint: (joint) => {
      patientPoseController.selectJoint(joint);
      set({ selectedJoint: joint, selectedPart: "" });
    },
    resetJoint: (joint) =>
      update(() => patientPoseController.resetJoint(joint)),
    resetAll: () => {
      update(() => patientPoseController.resetAll());
      set({ selectedJoint: null, selectedPart: "" });
    },
    applyPreset: (name) =>
      update(() => patientPoseController.applyPreset(name)),
    loadPose: (value) => {
      update(() => patientPoseController.loadPose(value));
      set({ selectedJoint: null, selectedPart: "" });
    },
  };
});
