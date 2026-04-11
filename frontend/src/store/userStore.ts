"use client"
import { create } from "zustand"
import { persist } from "zustand/middleware"

interface UserStore {
  profile:      Record<string, unknown> | null
  targets:      Record<string, unknown> | null
  workout:      Record<string, unknown> | null
  weeklySplit:  unknown[]
  isOnboarded:  boolean
  formData:     Record<string, unknown>
  setFormData:  (data: Record<string, unknown>) => void
  setOnboardResult: (result: Record<string, unknown>) => void
  setTargets:   (targets: Record<string, unknown>) => void
  reset:        () => void
}

export const useUserStore = create<UserStore>()(
  persist(
    (set) => ({
      profile:     null,
      targets:     null,
      workout:     null,
      weeklySplit: [],
      isOnboarded: false,
      formData:    {},

      setFormData: (data) =>
        set((state) => ({ formData: { ...state.formData, ...data } })),

      setOnboardResult: (result) =>
        set({
          profile:     result.profile as Record<string, unknown>,
          targets:     result.targets as Record<string, unknown>,
          workout:     result.workout as Record<string, unknown>,
          weeklySplit: (result.workout as Record<string, unknown[]>)?.weekly_split ?? [],
          isOnboarded: true,
        }),

      setTargets: (targets) => set({ targets }),

      reset: () =>
        set({
          profile: null, targets: null, workout: null,
          weeklySplit: [], isOnboarded: false, formData: {}
        }),
    }),
    { name: "pulseai-store" }
  )
)
