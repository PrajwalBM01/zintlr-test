import { create } from "zustand"

type AllocationState = {
  accessDraft: boolean | null
  setAccessDraft: (access: boolean | null) => void
  enabledDraft: boolean | null
  setEnabledDraft: (enabled: boolean | null) => void
}

export const useAllocationStore = create<AllocationState>((set) => ({
  accessDraft: null,
  setAccessDraft: (accessDraft) => set({ accessDraft }),
  enabledDraft: null,
  setEnabledDraft: (enabledDraft) => set({ enabledDraft }),
}))
