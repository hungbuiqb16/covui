import { useMemo } from 'react'
import { DAILY_PUZZLE_GOAL } from '../constants'
import { usePuzzleProfile } from '../store/usePuzzleProfile'
import { useToday } from './useToday'
import { activity } from '../utils/stats'

/** Puzzle practice of today and this week (used by the home page). */
export function usePuzzleActivity() {
  const attempts = usePuzzleProfile((s) => s.attempts)
  // Recomputed at midnight too, so "today" and the week strip move on with the date.
  const today = useToday()
  return useMemo(() => ({ ...activity(attempts), goal: DAILY_PUZZLE_GOAL, today }), [attempts, today])
}
