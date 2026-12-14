import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { isRunMode, RATED_MODES, type PuzzleMode } from '../constants'
import type { Puzzle } from '../data/catalog'
import { INITIAL_RATING, updateRating, type Glicko } from '../utils/glicko'

/** One finished (or failed) puzzle. */
export type Attempt = {
  id: string
  mode: PuzzleMode
  solved: boolean
  /** Time from the setup move to the result (ms). */
  ms: number
  puzzleRating: number
  /** Player rating before / after; equal when the puzzle was not rated. */
  before: number
  after: number
  tags: string[]
  /** Timestamp (ms). */
  at: number
  /** Daily mode: the day of the daily puzzle (it may be decided after midnight). */
  day?: string
}

/** Variants of a run, each with its own best score. */
export type RunVariant = 'rush3' | 'rush5' | 'survival'

/** A finished Rush / Survival run. */
export type RunRecord = { variant: RunVariant; score: number; at: number }

/** Oldest entries are dropped beyond these, to keep localStorage small. */
const MAX_ATTEMPTS = 3000
const MAX_RUNS = 500

type ProfileState = {
  rating: Glicko
  attempts: Attempt[]
  runs: RunRecord[]
  /** Puzzles solved in a row (without a mistake, hint or solution); runs are not counted. */
  streak: number
  bestStreak: number
  /** Save the result of a puzzle; returns the rating change (0 when not rated). */
  record: (puzzle: Puzzle, result: { mode: PuzzleMode; solved: boolean; ms: number; day?: string }) => number
  recordRun: (run: RunRecord) => void
  resetProfile: () => void
  /** Starting rating from the level the player picked; ignored once a puzzle has been rated. */
  seedRating: (rating: number) => void
}

/** Puzzle rating and history, saved in localStorage. */
export const usePuzzleProfile = create<ProfileState>()(
  persist(
    (set, get) => ({
      rating: INITIAL_RATING,
      attempts: [],
      runs: [],
      streak: 0,
      bestStreak: 0,

      record: (puzzle, { mode, solved, ms, day }) => {
        const { rating, attempts, streak, bestStreak } = get()
        const next = RATED_MODES.has(mode) ? updateRating(rating, puzzle.rating, solved ? 1 : 0) : rating
        const attempt: Attempt = {
          id: puzzle.id,
          mode,
          solved,
          ms: Math.round(ms),
          puzzleRating: puzzle.rating,
          before: Math.round(rating.rating),
          after: Math.round(next.rating),
          tags: puzzle.tags,
          at: Date.now(),
          ...(day && { day }),
        }
        const newStreak = isRunMode(mode) ? streak : solved ? streak + 1 : 0
        set({
          rating: next,
          attempts: [...attempts, attempt].slice(-MAX_ATTEMPTS),
          streak: newStreak,
          bestStreak: Math.max(bestStreak, newStreak),
        })
        return attempt.after - attempt.before
      },

      recordRun: (run) => set((s) => ({ runs: [...s.runs, run].slice(-MAX_RUNS) })),

      seedRating: (rating) => {
        if (get().attempts.some((a) => a.before !== a.after)) return
        set({ rating: { ...INITIAL_RATING, rating } })
      },
      resetProfile: () => set({ rating: INITIAL_RATING, attempts: [], runs: [], streak: 0, bestStreak: 0 }),
    }),
    { name: 'chessmaster-puzzles', version: 1 },
  ),
)

/** Best score of a run variant (0 when never played). */
export const bestRun = (runs: RunRecord[], variant: RunVariant) =>
  runs.reduce((best, r) => (r.variant === variant ? Math.max(best, r.score) : best), 0)
