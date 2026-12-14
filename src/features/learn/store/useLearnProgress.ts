import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type LearnProgress = {
  /** Completed lessons: id → completion time (ms). */
  done: Record<string, number>
  complete: (lessonId: string) => void
}

/** Lessons finished, persisted in localStorage. */
export const useLearnProgress = create<LearnProgress>()(
  persist(
    (set) => ({
      done: {},
      complete: (id) => set((s) => (s.done[id] ? s : { done: { ...s.done, [id]: Date.now() } })),
    }),
    { name: 'chessmaster-learn', version: 0 },
  ),
)
