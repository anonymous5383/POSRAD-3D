import { create } from 'zustand'

export type AnatomySex = 'male' | 'female'
type AnatomyState = {
  sex: AnatomySex
  skin: boolean
  skeleton: boolean
  organs: boolean
  selected: string
  setSex: (sex: AnatomySex) => void
  toggle: (group: 'skin' | 'skeleton' | 'organs') => void
  select: (name: string) => void
}

export const useAnatomy = create<AnatomyState>((set) => ({
  sex: 'male', skin: true, skeleton: true, organs: true, selected: '',
  setSex: (sex) => set({ sex }),
  toggle: (group) => set((s) => ({ [group]: !s[group] })),
  select: (selected) => set({ selected }),
}))
