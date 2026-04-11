"use client"
import { create } from "zustand"
import { persist } from "zustand/middleware"

interface RecalibrationResult {
  detected_changes: string[];
  trigger_workout_rebuild: boolean;
  trigger_diet_rebuild: boolean;
  system_recalculation_notes: string;
  user_notification_message: string;
}

interface UserStore {
  profile:      Record<string, unknown> | null
  targets:      Record<string, unknown> | null
  workout:      Record<string, unknown> | null
  weeklySplit:  unknown[]
  aiWorkoutPlan: Record<string, unknown> | null
  isOnboarded:  boolean
  formData:     Record<string, unknown>
  lastRecalibration: RecalibrationResult | null
  setFormData:  (data: Record<string, unknown>) => void
  setOnboardResult: (result: Record<string, unknown>) => void
  setTargets:   (targets: Record<string, unknown>) => void
  setProfile:   (profile: Record<string, unknown>) => void
  setAiWorkoutPlan: (plan: Record<string, unknown>) => void
  setRecalibration: (result: RecalibrationResult) => void
  clearRecalibration: () => void
  reset:        () => void
}

export const useUserStore = create<UserStore>()(
  persist(
    (set) => ({
      profile:     null,
      targets:     null,
      workout:     null,
      weeklySplit: [],
      aiWorkoutPlan: null,
      isOnboarded: false,
      formData:    {},
      lastRecalibration: null,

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

      setProfile: (profile) =>
        set((state) => ({
          profile: { ...(state.profile || {}), ...profile },
          formData: { ...(state.formData || {}), ...profile },
        })),

      setAiWorkoutPlan: (plan) => set({ aiWorkoutPlan: plan }),

      setRecalibration: (result) => set({ lastRecalibration: result }),
      clearRecalibration: () => set({ lastRecalibration: null }),

      reset: () =>
        set({
          profile: null, targets: null, workout: null,
          weeklySplit: [], aiWorkoutPlan: null, isOnboarded: false, formData: {},
          lastRecalibration: null,
        }),
    }),
    { name: "pulseai-store" }
  )
)
